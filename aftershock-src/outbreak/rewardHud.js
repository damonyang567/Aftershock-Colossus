import {vergeLabel} from './verge.js';
import {currentCourse} from './course.js';
// The big countdown stays in the corner with the wave, never over the
// weapon sight. Team effects are visible to all. Purchased gum is private.
import {dress,write} from '../games/kept.js';
import {paintMedal} from './visual/dropPrint.js';
import {rewards,keepsakes,treats} from './visual/rewards.js';
const off='display:none;pointer-events:none;';
const compactNames=['','','','','2× Pts','1 Hit','Frost','Heal','Slide','Lure'];
// The instant prize and its running timer aren't always the same thing.
// Match the six street captions, even when only the short name fits.
const grabs={
 fare:['SURGE PAY','2× PTS'],thorn:['SHATTER','1 HIT'],
 snap:['FULL RESTOCK','AMMO','Frost pulses'],supper:['FORTIFY','REPAIR','+8 HP/kill'],
 surf:['OVERDRIVE','SLIDES','Long slides'],radio:['SHOCKWAVE','BLAST','Radio lure']
};
const countdown=t=>Math.ceil(t/20)+'s';
// Keep one immutable dial per effect. Discard unfinished conversions after
// leaving the game so no late completion can attach to a different session.
const medals=new Map(),waiting=new Set();
let diameter=0,turn=0;
function clearDials(){
 for(const item of medals.values())if(item.url)URL.revokeObjectURL(item.url);
 medals.clear();waiting.clear();diameter=turn=0;
}
export function releaseRewards(view){
 // A hidden room can stop rendering before the last windfall expires.
 // Retire pending prints too, and force a fresh reading on re-entry.
 clearDials();
 if(view){view.at=undefined;view.seed=undefined;view.lead=view.front=null;}
}
function printMedal(kind,entry){
 function missed(){
  if(medals.get(kind)!==entry)return;
  entry.next=turn+entry.delay;
  entry.delay=Math.min(60,entry.delay*2);
  waiting.add(kind);
 }
 try{
  const sheet=new OffscreenCanvas(72,72),c=sheet.getContext("2d");
  if(!c||c.isContextLost?.()||typeof sheet.convertToBlob!=="function")return missed();
  c.translate(36,36);c.scale(.275,.275);paintMedal(c,kind);
  if(c.isContextLost?.())return missed();
  // A CSS background normally uses an extra mip level for small PNGs.
  // Scale the original canvas once, with its own bilinear filter, instead.
  const dial=new OffscreenCanvas(diameter,diameter),pen=dial.getContext("2d");
  if(!pen||pen.isContextLost?.())return missed();
  pen.drawImage(sheet,0,0,diameter,diameter);
  if(c.isContextLost?.()||pen.isContextLost?.())return missed();
  dial.convertToBlob().then(blob=>{
   if(medals.get(kind)!==entry)return;
   if(!blob||blob.size===0)return missed();
   entry.url=URL.createObjectURL(blob);
   if(!entry.url)missed();
  }).catch(missed);
 }catch{missed()}
}
function medal(kind){
 const known=medals.get(kind);
 if(known)return known.url;
 const entry={url:"",delay:1};
 medals.set(kind,entry);
 printMedal(kind,entry);
 return "";
}
// Recover at most one print per update, with the visible effect first.
// A device that keeps refusing a brush gets a longer break on each retry.
function retryMedal(kind){
 if(!waiting.has(kind))return false;
 const entry=medals.get(kind);
 if(turn<entry.next)return false;
 waiting.delete(kind);
 printMedal(kind,entry);
 return true;
}
// Use the same short heading as the source. When a prize is on a
// different deck, do not tell a player to walk through the floor.
const arrows="↑↗→↘↓↙←↖";
function bearing(q,p,a){
 const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz);
 if(!Number.isFinite(d))return '—';
 const angle=Math.atan2(dx,-dz)+(q.yaw||0);
 return (d<.25?'':arrows[Math.round(angle*4/Math.PI)&7]+' ')+Math.ceil(d)+' M';
}
function dialStyle(key,compact){
 if(!key||typeof OffscreenCanvas==='undefined')return off;
 const size=compact?20:26,scale=typeof devicePixelRatio==='number'&&Number.isFinite(devicePixelRatio)?devicePixelRatio:1;
 const dots=Math.round(size*Math.max(1,Math.min(scale,3)));
 if(dots!==diameter){clearDials();diameter=dots;}
 turn++;
 if(waiting.size)retryMedal(key);
 const url=medal(key);
 return url?'width:'+size+'px;height:'+size+'px;flex:none;background:url('+url+') center/contain no-repeat;':off;
}
export const freeDraw=p=>p.treat===2&&p.treatTicks>0&&!p.gear.post;
export function rewardPlate(box){
 const title=box(' '),note=box(' '),rest=box(' '),dial=box();
 const body=box('','display:flex;flex-direction:column;gap:2px;min-width:0;',[title,note,rest]);
 return {root:box('',off,[dial,body]),dial,title,note,rest};
}
function latest(view,q,p){
 const restart=view.at==null||view.seed!==q.seed||view.user!==p.id||view.spawn!==p.respawn||
  q.frame<=1&&view.at>q.time;
 if(restart||p.hp<=0||view.at>q.time||view.event>q.event||q.phase==='lost'){
  view.lead=null;view.leadAt=-10;view.shieldEnd=0;
 }else if(q.event>view.seen){
  // A transaction is announced once, even if a guest receives several
  // identical samples. A resumed room inherits timers, never old toasts.
  const list=q.events||[];
  for(let i=list.length-1;i>=0;i--){
   const e=list[i];
   if(e.seq<=view.seen)break;
   if(e.seq>q.event||e.predicted||e.stowed)continue;
   if(e.kind!==131&&e.kind!==132||e.kind===132&&e.owner!==p.id)continue;
   if(!(e.at<=q.time+.0001&&q.time-e.at<1.9)||Math.round(e.at*20)<(q.eventFloor||0))continue;
   const entry=e.kind===131?keepsakes[rewards[e.mat]]:e.mat===8?vergeLabel(p):treats[e.mat];
   if(!entry)continue;
   view.lead=entry;view.leadAt=e.at;view.until=e.at+2.4;break;
  }
 }
 // Keep the highest accepted receipt through an older crew snapshot.
 view.seen=restart?q.event:Math.max(view.seen||0,q.event||0);
 view.at=q.time;view.user=p.id;view.seed=q.seed;view.event=q.event;
 view.spawn=p.respawn;view.state=q.phase;
}
const shieldEffect={name:'Shield',tint:'#85f8ea'};
const shieldTicks=[0,40,80,160];
// The folded paper lasts 1.4 seconds. Show the remaining protection until
// this survivor's actual deadline, even after newer combat cues fill the ring.
// Ordinary bite grace, spawning and rescue protection are separate effects.
function earnedShield(view,q,p){
 const end=Math.round((p.guardUntil||0)*20),track=q.pinwheel;
 if(!track?.id||end<=q.frame||p.hp<=0||q.phase==='lost'){view.shieldEnd=0;return 0;}
 if(view.shieldEnd!==end){
  if(track.leg>0&&track.at+shieldTicks[track.leg]===end)view.shieldEnd=end;
  else if(q.events?.some(e=>e.kind===134&&e.mat>=1&&e.mat<=3&&Math.round(e.at*20)+shieldTicks[e.mat]===end))view.shieldEnd=end;
  else return 0;
 }
 return end-q.frame;
}
export function rewardStatus(view,q,p,mobile,compact,pw,x,top,height,roundHeight){
 if(!view)return;
 const short=mobile&&height<510,small=pw<142,crew=q.players?.length>1;
 const reduce=typeof me!=='undefined'&&!!(me?.reduceMotion||me?.reduceFlashing);

 // The countdown only changes on an accepted simulation tick. Resizes
 // and split-screen safe-area changes still reflow the existing labels.
 const sameLayout=view.mobile===mobile&&view.compact===compact&&view.crew===crew&&view.reduce===reduce&&
  view.pw===pw&&view.x===x&&view.top===top&&view.height===height&&view.roundHeight===roundHeight;
 if(sameLayout&&view.at===q.time&&view.state===q.phase&&view.wave===q.wave&&view.event===q.event&&view.user===p.id&&view.seed===q.seed&&
    view.spawn===p.respawn&&view.hp===p.hp)return;
 view.reduce=reduce;
 view.mobile=mobile;view.compact=compact;view.crew=crew;view.pw=pw;view.x=x;view.top=top;view.height=height;view.hp=p.hp;view.roundHeight=roundHeight;
 if(q.phase==='break'&&(view.state!=='break'||view.wave!==q.wave||view.seed!==q.seed||view.user!==p.id||view.at>q.time)){
  // A personal multiplier can end after the payment, even before a
  // guest's next frame. The award cue belongs to this break and owner.
  let multiple=(q.gifts?.fare?2:1)*(p.treat===4&&p.treatTicks>0?2:1);
  const history=q.events||[];
  for(let i=history.length-1;i>=0;i--){
   const e=history[i];
   if(e.kind===133&&e.owner===p.id&&e.at>=q.nextWave-9.001&&(e.mat===2||e.mat===4)){
    multiple=e.mat;break;
   }
  }
  view.paid=(q.wave-1)*50*multiple;
 }
 view.wave=q.wave;
 latest(view,q,p);
 const run=currentCourse(q),protection=earnedShield(view,q,p);
 const active=q.gifts,personal=p.treatTicks>0&&treats[p.treat];
 // The donor gives an unclaimed windfall priority over the receipt.
 const drop=q.pickups?.find(a=>rewards[a.kind]&&a.until>q.time&&Number.isFinite(a.x+a.y+a.z+a.until));
 if((!active&&!personal&&!drop&&!run&&!protection&&!(p.vergeTicks>0))||p.hp<=0){
  view.front=null;
  if(medals.size)clearDials();
  dress(view.root,off);return;
 }
 const lead=view.lead&&q.time<view.until?view.lead:null;
 let front=null,timer=0,count=0,summary='',medalKey=null;
 function status(what,shortName,ticks,key=null){
  if(!what||!(ticks>0)||!Number.isFinite(ticks))return;
  if(!front||what===lead){
   if(front)summary=summary+(summary?'  ':'')+frontAlias+' '+countdown(timer);
   front=what;timer=ticks;frontAlias=shortName;medalKey=key;
  }else summary=summary+(summary?'  ':'')+shortName+' '+countdown(ticks);
  count++;
 }
 let frontAlias='';
 if(protection&&!run)status(shieldEffect,'Shield',protection);
 if(p.vergeTicks>0)status(vergeLabel(p),'Verge',p.vergeTicks>900?p.vergeTicks-900:p.vergeTicks);
 if(personal)status(personal,personal.short,p.treatTicks);
 if(active)for(let i=4;i<=9;i++){
  const key=rewards[i],amount=active[key];
  if(amount>0)status(keepsakes[key],compactNames[i],amount,key);
 }
 if(!front&&!drop&&!run){view.front=null;if(medals.size)clearDials();dress(view.root,off);return;}
 const key=run?null:drop?rewards[drop.kind]:medalKey;
 const icon=pw<116?off:dialStyle(key,compact);
 const boss=key==='thorn'&&!drop&&q.enemies?.some(a=>a.kind===6&&a.hp>0&&!a.dead);
 const grabbed=!run&&!drop&&front===lead;
 const flashAge=grabbed&&!reduce?q.time-view.leadAt:9;
 const flash=flashAge>=0&&flashAge<.65?1-flashAge/.65:0;
 // On an ordinary clock tick the text and ink rarely change. Still
 // service asynchronous dials and never cache a moving target's bearing.
 const seconds=Math.ceil(timer/20);
 if(!run&&!drop&&sameLayout&&view.front===front&&view.seconds===seconds&&view.summary===summary&&
    view.grabbed===grabbed&&view.flash===flash&&view.icon===icon&&view.boss===boss)return;
 view.front=run||drop?null:front;view.seconds=seconds;view.summary=summary;
 view.grabbed=grabbed;view.flash=flash;view.icon=icon;view.boss=boss;
 dress(view.dial,icon);
 const size=compact?10:12;
 const limit=Math.floor((pw-(compact?15:20)-(icon===off?0:compact?24:32))/(size*.62));
 if(run){
  if(front)summary=frontAlias+' '+countdown(timer)+(summary?'  '+summary:'');
  front={name:'Pinwheel',tint:'#68ffdf'};frontAlias='Run';timer=49-q.frame+run.at;count++;
 }else if(drop){
  if(front)summary=frontAlias+' '+countdown(timer)+(summary?'  '+summary:'');
  front=keepsakes[key];timer=Math.max(1,Math.ceil((drop.until-q.time)*20-.001));
  frontAlias=compactNames[drop.kind];count++;
 }
 const name=front.name.toUpperCase().replace(/!$/,'');
 const clock=countdown(timer),headline=(name.length+clock.length+2<=limit?name:frontAlias.toUpperCase())+'  '+clock;
 let detail=front===lead?front.effect:'';
 if(detail&&small&&detail.length>limit)detail='';
 // With several effects, prioritize the newest and keep the total
 // visible even in the narrowest phone layout.
 const remaining=count<=1?'':count===2||summary.length<=limit?summary:summary.split('  ')[0]+'  +'+(count-2);
 if(short&&remaining)detail='';
 const under=roundHeight===undefined?(compact?52:70):roundHeight+10;
 const rail=mobile?'':'position:absolute;left:'+x+'px;top:'+(top+under)+'px;';
 // Reserve the crew's Ping row, which starts immediately below this
 // strip on short phones and just under the round on large desktops.
 const ping=pw<=148?166:Math.max(161,Math.min(215,Math.round(height*.18)));
 const tight=short&&height<380||crew&&(mobile||ping-height*.046-under<(compact?46:53));
 const shortHead=frontAlias.toUpperCase()+' '+clock;
 let title=tight&&count>1?shortHead+'  +'+(count-1):headline;
 if(drop&&!run){
  const [full,brief]=grabs[key];
  title='✦ '+(full.length+2<=limit?full:brief);
  const levels=Math.abs(drop.y-p.y)>=1.65;
  const travel=levels?(drop.y>p.y?'ABOVE':'BELOW'):bearing(q,p,drop);
  detail=travel+'  ·  '+clock;
  if(!compact&&!levels&&count===1&&pw>=194)detail+='  ·  Collect';
 }
 if(tight&&count>1&&!drop)detail='';
 if(grabbed&&key){
  const [full,brief,benefit]=grabs[key];
  const suffix='!'+(benefit?'':' '+clock)+(tight&&count>1?' +'+(count-1):'');
  title=(full.length+suffix.length<=limit?full:brief)+suffix;
  detail=!benefit?'':benefit.length+clock.length+3<=limit?benefit+' · '+clock:frontAlias+' '+clock;
 }
 if(boss)detail=limit<13?'BOSS IMMUNE':'BOSSES IMMUNE';
 if(run){
  const won=run.leg===3,goal=run.points[run.leg+1];
  const span=(Math.max(1,Math.ceil(timer/2))*.1).toFixed(1)+'s';
  const prize=[2,4,8][Math.min(2,run.leg)];
  const team=pw>=(won?120:185)&&q.players?.some(a=>a.id!==p.id&&!a.away&&!a.flightOwner);
  const shield=prize+'s '+(team?'TEAM ':'')+'SHIELD';
  title=won?'PINWHEEL  3/3':'CATCH '+(run.leg+1)+'/3  '+span;
  if(won)detail=shield;
  else{
   const travel=Math.abs(goal.y-p.y)>=1.65?(goal.y>p.y?'ABOVE':'BELOW'):bearing(q,p,goal);
   detail=pw<119?(travel==='ABOVE'?'↑':travel==='BELOW'?'↓':travel[0])+'  '+shield:travel+'  ·  '+shield;
  }
 }
 const tone=run?(run.leg===3?'#fff2c0':timer<=11?'#ff875a':'#68ffdf'):timer<=80?'#ff9773':front.tint;
 const flashGlow=flash>0?'box-shadow:0 0 '+Math.round(10+14*flash)+'px '+tone+'cc;transform-origin:left center;transform:scale('+(1+.09*flash*flash).toFixed(3)+');':'box-shadow:0 0 8px '+tone+'44;';
 const titleTone=flash>.45?'#fff9df':tone;
 dress(view.root,rail+'display:flex;align-items:center;pointer-events:none;gap:'+(compact?4:6)+'px;max-width:'+pw+'px;'+
  'background:linear-gradient(95deg,'+(flash>0?'#152530f8':'#0a151bf2')+',#0a151bc8);border-radius:3px;padding:'+(tight||crew?'2px 5px':compact?'4px 5px':'6px 8px')+';border-left:'+(flash>0?3:2)+'px solid '+tone+';'+flashGlow);
 const font='font:900 '+size+'px/1.18 Arial,Helvetica,sans-serif;letter-spacing:.025em;font-variant-numeric:tabular-nums;white-space:pre;overflow:hidden;text-overflow:ellipsis;';
 write(view.title,title);dress(view.title,font+'color:'+titleTone+';text-shadow:0 0 8px '+tone+'88,0 1px 3px #050a0e;');
 if(detail)write(view.note,detail);
 dress(view.note,detail?'font:600 '+(compact?11:13)+'px/1.1 sans-serif;color:#fff5df;font-variant-numeric:tabular-nums;'+
  (mobile||crew?'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;':''):off);
 if(remaining&&!tight)write(view.rest,remaining);
 dress(view.rest,remaining&&!tight?font+'color:#fff5df;':off);
}
