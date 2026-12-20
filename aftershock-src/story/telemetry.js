// DEAD AIR only. Observing a run never changes a save, starts a timer,
// makes gameplay wait on a job or sends a player's actions one by one.
// The SQL receiver and owner report use these stable, one-based event IDs.
const kinds=["menu","start","ready","action","objective","hint","stalled","pause","resume","retry","timeout","leave","win","choice","next","ending","rewind","assist","focus","return","board","remix",null,null,null,null,null,null,"frame","tapTarget","miss","dash"];
const edition=5; // Bump when the campaign rules or the interpretation of a metric change.
const runs=new WeakMap(),temporary=new WeakMap();
const bound=(x,top=4294967295)=>Number.isFinite(x)?Math.min(top,Math.max(0,Math.round(x))):0;
const ds=seconds=>bound(seconds*10,864000);
const bit=event=>1<<(event-1);
const sample=()=>+(!!room.build||!!me?.builds);
const touch=()=>+(typeof pointer!=="undefined"&&!!pointer.touch);
const privateRun=()=>typeof room!=="undefined"&&!!room?.name?.startsWith(".solo-da-");
function randomPair(){
 const id=crypto.getRandomValues(new Uint32Array(2));
 if(!id[0]&&!id[1])id[1]=1;
 return id;
}
// Zero is a valid half of a key, but unresolved saves can have two zeros.
// The fallback is local to this profile object and labelled in the report.
function identity(profile){
 const a=profile.keyA,b=profile.keyB;
 if(Number.isInteger(a)&&a>=0&&a<=4294967295&&Number.isInteger(b)&&b>=0&&b<=4294967295&&(a||b)){
  return {pa:a,pb:b,stable:profile.temporary||profile.ready===false?0:1};
 }
 let id=temporary.get(profile);
 if(!id){id=randomPair();temporary.set(profile,id);}
 return {pa:id[0],pb:id[1],stable:0};
}
// Views have only a time bucket, edition, test flag, touch flag and event.
// In particular, no campaign key is sent to the shared starting room.
let seenAt=-1,seenView=0;
function view(code){
 if(code!==1&&code!==2&&code!==20&&code!==21&&code!==22)return;
 const now=Date.now();
 if(seenView===code&&now>=seenAt&&now-seenAt<2000)return;
 spawn({storyPulse:{view:code,edition,test:sample(),touch:touch()},player:me,ends:time.now+30});
 seenAt=now;seenView=code;
}
function begin(q){
 if(!q?.profile||!privateRun())return;
 const mission=bound(q.mission?.id),steps=bound(q.mission?.steps?.length,16);
 if(mission<1||mission>120||!steps)return;
 const shiftId=q.shift?.id??0,leg=shiftId?q.leg+1:0;
 // A practice ticket can arrive before the save with its earned routes.
 const practice=+(!!q.practice||q.ticket?.mode===1||q.ticket?.mode===2);
 const remix=q.daily||q.remix>=2147483648?2:+(q.remix>0);
 if(!Number.isInteger(shiftId)||shiftId<0||shiftId>24||!Number.isInteger(leg)||
    shiftId&&(leg<1||leg>3||practice||remix)||practice&&remix)return;
 const id=randomPair(),now=Date.now();
 const data={
  view:0,edition,test:sample(),touch:touch(),hi:id[0],lo:id[1],...identity(q.profile),
  mission,site:bound(q.mission.map,65535),route:0,paused:0,remix,shiftId,leg,practice,tune:bound(q.tune?.rev),
  ordinal:Math.max(1,bound(q.attempt,65535)),steps,seq:0,
  events:bit(2),outcome:0,stage:bound(q.step,steps-1),entered:0,cleared:0,hinted:0,stalled:0,
  activeDs:0,playDs:0,clockDs:0,limitS:0,loadMs:0,firstDs:0,shots:0,stars:0,hints:0,pauses:0,rewinds:0,choice:0
 };
 if(q.assist)data.events|=bit(18);
 if(data.remix)data.events|=bit(22);
 const run={data,owner:me,roomName:room.name,profile:q.profile,started:now,paused:false,ready:false,
  active:0,play:0,activeStep:new Float64Array(16),playStep:new Float64Array(16),
  last:0,next:0,dirty:true,handle:null,inspect:0,failures:0};
 runs.set(q,run);
 return run;
}
function current(r,q){
 return r&&r.owner===me&&r.roomName===room.name&&!!q.profile&&privateRun()&&
  r.data.mission===q.mission?.id&&(!r.ready||r.data.ordinal===Math.max(1,bound(q.attempt,65535)));
}
function stage(r,q){
 const d=r.data;
 // A failed studio feed can replace the rest of 64 during play. Keep
 // earlier progress and let new goals use the full replacement route.
 if(d.mission===64&&q.flags?.backup){
  const steps=bound(q.mission.steps.length,16)||d.steps;
  if(!(d.events&bit(27))||steps!==d.steps)r.dirty=true;
  d.events|=bit(27);d.steps=steps;
 }
 const index=bound(q.step,d.steps-1);
 d.stage=index;
 if(r.ready)d.entered|=1<<index;
 return index;
}
// A newer snapshot contains all previous milestones. Retry the cumulative
// total only while the same private run is present, with bounded backoff.
function failed(r,now){
 r.handle=null;r.dirty=true;r.failures=Math.min(5,r.failures+1);
 r.next=now+Math.min(30000,1000*(1<<r.failures));
}
function check(r,now){
 if(!r.handle||now<r.inspect)return;
 r.inspect=now+2000;
 let job;
 try{job=r.handle.storyPulse;}catch{}
 if(!job?.done&&now-r.last<35000)return;
 const old=r.handle;r.handle=null;
 if(!job?.done||job.error)failed(r,now);
 else r.failures=0;
 try{destroy(old);}catch{}
}
function send(r,q,urgent=false){
 const now=Date.now(),d=r.data;
 if(!current(r,q)||d.test!==sample())return;
 if(!urgent&&now<r.next){r.dirty=true;return;}
 // The private save can finish loading after arrival. Resolve a provisional
 // key once, in place on this same attempt. Never exchange a settled key.
 if(!d.stable&&r.profile===q.profile&&q.profile.ready!==false&&r.ready){
  const resolved=identity(q.profile);
  if(resolved.stable){d.pa=resolved.pa;d.pb=resolved.pb;d.stable=1;}
 }
 d.route=+(q.route===1);d.paused=+r.paused;
 d.tune=bound(q.tune?.rev);d.limitS=bound(q.limit,65535);
 d.activeDs=ds(r.active);d.playDs=ds(r.play);d.clockDs=d.outcome===1?bound(Math.max(1,Math.ceil(q.elapsed*10-1e-6)),864000):ds(q.elapsed);
 d.shots=Math.max(d.shots,bound(q.shots,65535));
 if(d.outcome===1)d.stars=Math.max(d.stars,bound(q.stars,3));
 if(q.assist)d.events|=bit(18);
 if(q.intelFound)d.events|=bit(26);
 d.seq++;
 const row={...d,events:d.events>>>0};
 for(let i=0;i<16;i++){
  row["t"+i]=Math.min(65535,ds(r.activeStep[i]))+65536*Math.min(65535,ds(r.playStep[i]));
 }
 try{
  r.handle=spawn({storyPulse:row,player:me,ends:time.now+45});
  r.last=now;r.inspect=now+2000;r.next=now+2000;r.dirty=false;
 }catch{failed(r,now);}
}
function mark(q,event,detail){
 const code=kinds.indexOf(event)+1;
 if(!code||typeof me==="undefined"||!me||typeof room==="undefined")return;
 let r=q&&runs.get(q);
 if(!q){view(code);return;}
 if(!privateRun())return;
 if(code===2){
  if(current(r,q)&&!r.data.outcome)return;
  r=begin(q);if(r)send(r,q,true);
  return;
 }
 // At a title launch the account can restore earlier attempts
 // between the first visible scene and the first action.
 if(code===4&&q.provisional&&r?.ready&&r.owner===me&&r.profile===q.profile&&
    r.roomName===room.name&&r.data.mission===q.mission.id&&!(r.data.events&bit(4))){
  r.data.ordinal=Math.max(1,bound(q.attempt,65535));
 }
 if(!current(r,q)){
  if(code!==3){view(code);return;}
  r=begin(q);if(!r)return;
 }
 const d=r.data,flag=bit(code),first=!(d.events&flag);
 // Preserve the actual terminal result. Retry after a timeout, board after
 // a win, or a branch decision are useful separate facts about this run.
 if(d.outcome&&![10,12,14,15,16,17,18,20,21,22].includes(code))return;
 if(!first&&![5,6,7,8,9,17].includes(code))return;
 // The director can resolve a saved attempt ordinal and a different
 // route while the level is loading. Keep its original start and run ID.
 if(code===3&&!r.ready){
  d.ordinal=Math.max(1,bound(q.attempt,65535));
  d.steps=bound(q.mission?.steps?.length,16)||d.steps;
  d.practice=+!!q.practice;
  // Reopening a cleared mission from the board needs no Retry click.
  if(!d.shiftId&&!d.practice&&!d.remix&&q.profile.wins?.[d.mission])d.events|=bit(28);
  r.profile=q.profile;
 }
 const i=d.outcome?d.stage:stage(r,q),mask=1<<i;
 let urgent=false;
 if(code===3){
  r.ready=true;d.entered|=mask;d.loadMs=bound(Date.now()-r.started,86400000);
  urgent=true;
 }else if(code===4){
  d.firstDs=ds(r.play);urgent=true;
 }else if(code===5){
  // The caller may have advanced q.step already. Use the completed index.
  const done=1<<bound(detail,d.steps-1);
  if(d.cleared&done)return;
  d.entered|=done;d.cleared|=done;urgent=true;
 }else if(code===6){
  d.hints=bound(d.hints+1,65535);d.hinted|=mask;
 }else if(code===7){
  if(d.stalled&mask)return;
  d.stalled|=mask;
 }else if(code===8){
  if(r.paused)return;
  r.paused=true;d.pauses=bound(d.pauses+1,65535);urgent=first;
 }else if(code===9){
  if(!r.paused)return;
  r.paused=false;
 }else if(code>=10&&code<=13){
  // A completed chapter can reopen straight at its unanswered call.
  // Keep its choice and ending, without inventing a gameplay exit.
  const call=code===12&&!r.ready&&q.final&&d.mission%8===0&&q.profile.wins?.[d.mission]&&!q.profile.choices?.[d.mission];
  // Outcome 5 is a non-play transition. Next without a choice denotes
  // a restored title destination. Genuine opening exits remain exits.
  const home=code===12&&detail==='home'&&q.ticket?.home&&!q.started&&d.mission<=64;
  if(home)d.events|=bit(15);
  if(!d.outcome)d.outcome=call||home?5:code===13?1:code===11?2:code===12?3:4;
  urgent=true;
 }else if(code===14){
  d.choice=1+bound(detail,254);urgent=true;
 }else if(code===16){
  // Slots 23–25 disambiguate the three public endings, without recording
  // any text or personal narrative. Slot 26 means a field tape was found.
  const ending=bound(detail,3);
  if(ending)d.events|=bit(22+ending);
  urgent=true;
 }else if(code===17){
  d.rewinds=bound(d.rewinds+1,65535);
 }else if(code===15||code===21||code===22)urgent=true;
 d.events|=flag;
 send(r,q,urgent);
}
export function storyEvent(q,event,detail=0){
 try{mark(q,event,detail);}catch{} // A lost report must never cancel a play.
}
export function storyTick(q,dt,active){
 try{
  const r=runs.get(q);
  if(!r||typeof me==="undefined"||!me||typeof room==="undefined"||!current(r,q))return;
  const now=Date.now(),d=r.data;
  check(r,now);
  if(!d.outcome&&r.ready&&!r.paused){
   const last=d.stage,i=stage(r,q);
   if(i!==last)r.dirty=true;
   // Never turn a background gap, a missed frame or a pause into play.
   if(Number.isFinite(dt)&&dt>0&&dt<=1){
    r.play+=dt;r.playStep[i]+=dt;
    if(active){r.active+=dt;r.activeStep[i]+=dt;}
   }
  }
  // Heartbeats count incomplete runs even when a tab is closed without
  // an exit event. The owner can separate recent and possibly lost runs.
  if((r.dirty||(!d.outcome&&!r.paused&&now-r.last>=25000))&&now>=r.next)send(r,q);
 }catch{}
}
