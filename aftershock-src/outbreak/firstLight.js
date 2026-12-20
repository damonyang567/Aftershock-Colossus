// Last Light v3, src/firstLight.js. At 20 fixed updates
// per second, 20 units of charge are .05 s. Bleeding 13 per step keeps
// the original .65 slope exact, including through a checkpoint.
import {lightRoute,storyWave,finaleVictory} from './lightRoute.js';
import {powerNear} from './power.js';
import {gateCell,gateStops} from './gardenCollision.js';

const limit=30*20,lastLantern=12,wick=5*20,rest=9*20,read=33;
const full=4*400,gold='#ffd077',mint='#85ffdf',red='#ff936c';
const sq=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const near=(p,q,r=q.radius)=>Math.abs(p.y-q.y)<=.58&&sq(p,q)<=r*r;
const alive=a=>a.hp>0&&!a.dead&&!a.entry&&!(a.action>=10&&a.action<=13);
const chasing=a=>!a.repulse&&!a.falling&&!a.vx&&!a.vy&&!a.vz&&!(a.iceTicks>0);
const standing=p=>p&&p.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&!p.gear?.edgeMaskHi;
// A walkable step below the survivor is not a landing. This also rules
// out charging from the water or flying through the last few centimetres.
const grounded=(nav,p)=>standing(p)&&!nav.inPool?.(p)&&nav.supported(p,true);
// A shoulder ray can see the lantern over a fresh trench. The final
// stride to a pickup or a shifted ring needs a continuous floor too.
export const atLight=(nav,p,q,walk=false)=>q&&near(p,q)&&grounded(nav,p)&&
 ((q.rim||walk)&&nav.connected?approach(nav,p,q):nav.clear(p,q));
const comesNext=w=>storyWave(w)+1;

// Once confirmed, only the map and the paid cuts set the course. Don't
// resurvey the distant power switch just to count down a ring or a sprint.
function course(w,nav,s){
 let a=nav.lightRun;
 if(!a||a.map!==nav.map||a.gates!==s.gates||a.seed!==w.seed)
  a=nav.lightRun={map:nav.map,gates:s.gates,seed:w.seed,r:lightRoute(w,nav,s.gates)};
 return a.r;
}
const dry=(nav,q)=>nav.onFloor(q)&&!nav.inPool?.(q)&&!gateCell(nav,q.x,q.y,q.z);
const edges=[[1,0],[0,1],[0,-1],[-1,0],[.7,.7],[.7,-.7],[-.7,.7],[-.7,-.7]];
function approach(nav,a,b){
 return !gateStops(nav,a.x,a.y,a.z,b.x,b.y,b.z)&&nav.connected(a,b)&&
  (!nav.clearLoose||nav.clearLoose(a.x,a.y+.34,a.z,b.x,b.y+.34,b.z,1.48));
}
// A blast can take the centre out of a live objective. Try the edge
// facing the next walk first, then the other sides in a fixed order.
// Shrink the circle by the shift so the entire catch stays inside the
// original ring. A lone scrap without a walk up to it doesn't count.
function footing(nav,r,q){
 if(!nav.onFloor||dry(nav,q))return q;
 if(!nav.connected)return null;
 const u=q===r.home||q===r.lantern?0:Math.sign(r.home.x);
 const v=u?0:q===r.home?1:-1;
 for(const [along,side] of edges){
  const dx=u*along-v*side,dz=v*along+u*side;
  const a={x:q.x+dx,y:q.y,z:q.z+dz,name:q.name,radius:q.radius-1,rim:true};
  if(!dry(nav,a))continue;
  const b={x:a.x+dx,y:a.y,z:a.z+dz};
  if(approach(nav,a,b))return a;
 }
 return null;
}
// Share one probe between the writer, prompt, radar and world marker.
// Recheck moving debris on contact even without a new grid revision.
function site(w,nav,r,q,contact=false){
 const a=nav.lightFoot,rev=nav.grid?.revision;
 if(a&&a.q===q&&a.rev===rev&&a.frame<=w.frame&&
    (a.frame===w.frame||!contact&&w.frame-a.frame<6))return a.point;
 const point=footing(nav,r,q);
 nav.lightFoot={q,rev,frame:w.frame,point};
 return point;
}
// Keep lightReady's story gates. Solo can also start after an earlier
// round took out a centre, provided every required ring has a dry catch.
function ready(w,nav){
 if(!w.powerOn||!(w.guardPrize>0)||!(w.wave>=7)||w.lastCall?.stage!=='done'||!(w.lastCall.age>=12)||
    w.rain?.left||w.phase!=='playing'&&w.phase!=='break')return false;
 const r=lightRoute(w,nav);
 if(!r?.board)return false;
 const a=nav.lightSurvey,late=comesNext(w)>=lastLantern,rev=nav.grid?.revision;
 if(a&&a.r===r&&a.rev===rev&&a.late===late&&a.frame<=w.frame&&w.frame-a.frame<8)return a.valid;
 const valid=!!(footing(nav,r,r.south)&&footing(nav,r,r.north)&&footing(nav,r,r.home)&&
  (!late||footing(nav,r,r.lantern)));
 nav.lightSurvey={r,rev,late,frame:w.frame,valid};
 return valid;
}
function idle(){
 return {stage:'idle',round:0,charge:0,rate:0,ticks:0,gates:0,party:0,note:0,notice:0};
}
const captions=[
 '',
 '30s TO LIGHT BOTH CUTS   /   CLEAR THE WAVE   /   RUN HOME\nWALK AWAY TO DECLINE',
 'LIGHT BOTH CUTS IN 30s   /   CLEAR THE WAVE\n9s TO THE SOUTH MEDIAN LANTERN   /   5s TO SPRINT HOME',
 'CANCEL HERE BEFORE IT STARTS',
 'FIRST LIGHT CANCELLED   /   ENDLESS',
 'HOLD BOTH RINGS BEFORE CLEAR\nNEARBY PURSUER   ·   2× CHARGE',
 'LINE 4   /   “SOUTH’S LIT. NOW NORTH!”',
 'BOTH CUTS LIT   /   CLEAR THE STREET, THEN RUN HOME',
 'LINE 4   /   “I LEFT YOU ONE ON THE SOUTH MEDIAN.”\nCLEAR THE STREET, THEN TAKE THE LANTERN',
 'CLEAR THE WAVE → SOUTH MEDIAN LANTERN\nBONUS   ·   LEAD 3 TOGETHER THROUGH EACH LIGHT',
 'NORTH LIGHT LIT   /   BONUS   ·   LEAD 3 THROUGH SOUTH LIGHT',
 'SOUTH LIGHT LIT   /   BONUS   ·   LEAD 3 THROUGH NORTH LIGHT',
 'BLOCK PARTY   /   THE WHOLE BLOCK IS LIT',
 'RUN THROUGH THE LANTERN   /   SOUTH MEDIAN',
 'LINE 4   /   “RUN TO YOUR FRONT STEP!”',
 'LINE 4   /   “NOW BRING IT HOME!”\n5s TO SPRINT TO THE STEP',
 'STREET CLEARED TOO SOON','LIGHTS OUT','MISSED THE LANTERN',
 'MISSED THE PORCH','LANTERN DROPPED','LANTERN WENT OUT',
 'LINE 4   /   “THREE MORE ON THE LINE.”',
 'KEEP ONE ALIVE UNTIL BOTH RINGS LIGHT',
 'LINE 4   /   “DON’T STOP!”',
 'THROUGH THE LIGHT!',
 'FRONT STEP   ·   NOW!'
];
const cues=['','open','open','take','expire','open','take','rare','rare','rare','on','on','on','take','take','rare'];
// Both the encounter mixer and HUD read the same stable message. Keep
// countdown digits out of the cue identity so it only sounds once.
const notices=captions.map((line,n)=>{
 const failed=n>=16&&n<=21;
 return {text:failed?line+'   ·   RETRY AT THE SWITCH':line,
  tone:n>=24?'tick':n>=22?'open':cues[n]||'expire',color:failed||n===4||n>=24?red:n>=22?gold:mint};
});
function tell(s,n,d){s.note=n;s.notice=Math.round(20*d);}
function miss(w,n){
 const s=w.firstLight=idle();
 tell(s,n,3);
}
export function soloNotice(w){
 const s=w.firstLight;
 if((s?.stage==='south'||s?.stage==='north')&&!w.left&&w.enemies.length>0&&w.enemies.length<=3)return notices[23];
 return s?.notice&&s.note?notices[s.note]||null:null;
}
// The last three arrivals answer the three jumps at the receiver. Reuse
// the saved radio cue as the director's window, even on a writer change.
export function finalCall(s){
 if(s.notice)return false;
 tell(s,22,3.5);
 return true;
}
export const answeringCall=s=>s?.note===22&&s.notice>0;
export const needsLantern=s=>s?.stage==='lit'&&s.round>=lastLantern;
export function soloTarget(w,p,nav){
 const s=w.firstLight,stage=s?.stage||'idle';
 if(stage!=='idle'&&stage!=='preview'&&stage!=='queued')return null;
 // A blast can remove a ring after confirmation. A surviving or
 // relocated switch must still let the player cancel before the wave.
 if(!w.powerOn||!nav.solo||w.players.length!==1||!standing(p)||p.gear.cycle||p.gear.post||
    p.knifeUntil>w.time||stage!=='queued'&&!ready(w,nav)||!powerNear(nav,w,p)||nav.inPool?.(p))return null;
 const round=comesNext(w),late=round>=lastLantern;
 const choice=stage==='queued'?3:stage==='preview'?2:1;
 const label=choice===3?'CANCEL FIRST LIGHT · KEEP PLAYING':choice===2?
  late?'CONFIRM R'+round+' · 9s TO LANTERN / 5s HOME · VICTORY ENDS RUN':'CONFIRM ROUND '+round+' FINALE · VICTORY ENDS RUN':
  late?'PREVIEW FIRST LIGHT · LAST LANTERN FINALE':'PREVIEW FIRST LIGHT · OPTIONAL FINALE';
 return {choice,label,late,round,color:choice===3?red:gold};
}
export function soloUse(w,target){
 if(!target||target.round!==comesNext(w)||target.late!==(target.round>=lastLantern))return false;
 const s=w.firstLight||idle(),{choice,late,round}=target;
 if(choice===1){
  if(s.stage!=='idle')return false;
  w.firstLight=s;s.stage='preview';s.round=round;s.ticks=read;
  tell(s,late?2:1,1.65);
 }else if(choice===2){
  if(s.stage!=='preview'||s.ticks||s.round!==round)return false;
  s.stage='queued';s.round=round;s.gates=w.cuts||0;
  tell(s,3,1.8);
 }else if(choice===3&&s.stage==='queued'&&s.round===round){
  w.firstLight=idle();tell(w.firstLight,4,2);
 }else return false;
 return true;
}
// Only consecutive real motion counts. History stays on the writer. A
// reconnection must show 2.5m of actual travel before earning the bonus.
function partyStep(w,s,nav,p,pools,ok){
 let a=nav.lightChase;
 if(!a||a.frame!==w.frame-1||a.round!==s.round||a.seed!==w.seed||a.life!==p.respawn)
  a=nav.lightChase={tracks:new Map(),round:s.round,seed:w.seed,life:p.respawn,next:0};
 let i=-1;
 if(ok)for(let k=0;k<pools.length;k++){
  const q=pools[k];
  if(!(s.party&1<<k)&&near(p,q,q.radius+3)&&grounded(nav,p)){i=k;break;}
 }
 const stride=a.frame?sq(a,p):0;
 a.x=p.x;a.z=p.z;a.frame=w.frame;
 if(a.here!==i){a.here=i;a.count=0;a.start=null;a.tracks.clear();}
 if(i<0)return;
 const q=pools[i];
 if(stride<.075**2||stride>1.5**2)a.start=null;
 else if(!a.start&&near(p,q))a.start={x:p.x,z:p.z};
 if(w.frame<a.next)return;
 a.next=w.frame+2;
 let count=0;
 for(const e of w.enemies){
  if(!alive(e)||e.kind===6||!chasing(e)||!near(e,q,q.radius+2)){
   a.tracks.delete(e.id);continue;
  }
  let old=a.tracks.get(e.id);
  if(count<3&&old&&w.frame-old.at<4&&near(e,q)){
   const dx=e.x-old.x,dz=e.z-old.z;
   if(dx*dx+dz*dz>1e-3&&(p.x-e.x)*dx+(p.z-e.z)*dz>0&&nav.clear(p,e))count++;
  }
  if(!old){old={};a.tracks.set(e.id,old);}
  old.x=e.x;old.z=e.z;old.at=w.frame;
 }
 a.count=count;
 if(count<3||!a.start||sq(a.start,p)<=6.25)return;
 s.party|=1<<i;
 tell(s,s.party===7?12:10+i,2.8);
}
function light(w,s,p,nav,r,ok){
 const q=s.stage==='south'?r.south:r.north;
 const inside=ok&&near(p,q)&&atLight(nav,p,site(w,nav,r,q,s.charge>=full-40));
 s.rate=0;
 if(inside)for(const e of w.enemies){
  if(!alive(e))continue;
  s.rate=1;
  if(chasing(e)&&sq(p,e)+(p.y-e.y)**2<=25&&nav.clear(p,e)){s.rate=2;break;}
 }
 s.charge=Math.max(0,s.charge+(inside?s.rate*20:-13));
 s.ticks--;
 if(s.charge>=full){
  s.charge=s.rate=0;
  if(s.stage==='south'){
   s.stage='north';tell(s,6,2.25);
  }else{
   s.stage='lit';s.ticks=0;
   if(s.round<lastLantern)tell(s,7,2.25);
   else if(w.left+w.enemies.length>=3){s.party=4;tell(s,9,4);}
   else tell(s,8,3.3);
   return;
  }
 }
 if(!s.ticks)miss(w,17);
}
export function soloStep(w,nav,p,h){
 const s=w.firstLight;
 if(!s||w.phase==='lost')return;
 if(s.notice>0&&--s.notice===0)s.note=0;
 if(s.stage==='idle')return;
 const wave=storyWave(w),ok=h&&!h.stale&&!h.unconfirmed&&h.id===p?.id&&h.seat===p.seat&&(h.respawn||0)===p.respawn;
 if(s.stage==='preview'){
  if(!ok||wave+1!==s.round||!grounded(nav,p)||!powerNear(nav,w,p)){
   w.firstLight=idle();return;
  }
  if(s.ticks)s.ticks--;
  return;
 }
 if(s.stage==='queued'){
  if(wave<s.round)return;
  s.stage='south';s.ticks=limit;
  w.firstLightAttempted=true;tell(s,5,3);
 }
 const collect=needsLantern(s);
 if(wave!==s.round){miss(w,collect?18:s.stage==='carry'?21:19);return;}
 const r=course(w,nav,s);
 if(!r){miss(w,s.stage==='carry'?20:17);return;}
 if(w.phase==='break'){
  if(s.stage==='north'||s.stage==='south'){miss(w,16);return;}
  if(w.left||w.enemies.length)return;
  const carrying=s.stage==='carry',left=homeTime(w,s);
  if(!left){miss(w,carrying?21:collect?18:19);return;}
  if(carrying){
   if(p.gear?.edgeMaskHi||nav.inPool?.(p)){miss(w,20);return;}
   s.ticks--;
  }
  const q=collect?r.lantern:r.home;
  if(!ok||!near(p,q)||!atLight(nav,p,site(w,nav,r,q,true),true)){
   // Between the last two whole-second ticks, double the pulse. Use
   // saved notices so a checkpoint can't restart a separate timer.
   const remaining=carrying?s.ticks:left;
   if(carrying&&!s.ticks)miss(w,21);
   else if(!carrying&&left===rest)tell(s,collect?13:14,2.25);
   else if(remaining===30||remaining===10)tell(s,remaining===30?24:collect?25:26,.4);
   return;
  }
  if(collect){
   // The round driver runs before this tick. Reserve the hand on the
   // exact five-second boundary, even on a last-frame lantern pickup.
   s.stage='carry';s.ticks=wick;
   w.nextWave=Math.max(w.nextWave,(w.frame+wick+1)/20);
   tell(s,15,2.2);return;
  }
  s.stage='won';s.ticks=s.note=s.notice=0;
  finaleVictory(w,s.party===7?3:carrying?2:1,s.round);return;
 }
 if(s.stage==='lit'){
  if(s.party&&s.party!==7){
   if(w.left+w.enemies.length<3){
    s.party=0;
    if(s.note>=9&&s.note<=11)s.note=s.notice=0;
   }
   else partyStep(w,s,nav,p,r.pools,ok);
  }
  return;
 }
 light(w,s,p,nav,r,ok);
}
function homeTime(w,s){
 const left=Math.max(0,Math.round(w.nextWave*20)-w.frame);
 return s.stage==='carry'?Math.min(left,s.ticks):left;
}
export function soloProgress(w){
 const s=w.firstLight;
 if(!s)return 0;
 if(w.phase==='break'&&(s.stage==='lit'||s.stage==='carry'))
  return Math.min(1,homeTime(w,s)/(s.stage==='carry'?wick:rest));
 return s.charge/full;
}
const tenth=t=>(Math.ceil(t/2)/10).toFixed(1);
export function soloObjective(w,nav,p){
 const s=w.firstLight,stage=s?.stage||'idle';
 const invite=stage==='idle'&&w.phase==='break'&&w.wave<=6&&nav.ediInvite&&nav.ediInvite.seed===w.seed&&
  w.frame>=nav.ediInvite.frame&&w.frame-nav.ediInvite.frame<48;
 if(stage==='idle'&&!invite&&(!ready(w,nav)||w.phase!=='break'&&!powerNear(nav,w,p)))return null;
 const r=stage==='idle'||stage==='preview'?lightRoute(w,nav,w.cuts):course(w,nav,s);
 if(!r)return null;
 const goal=(p,text,color=gold)=>p?{p,text,color,firstLight:stage!=='idle'&&stage!=='preview'}:null;
 if(invite)return goal(r.board,'Line 4 · Meet at base after R6',mint);
 if(stage==='idle')return goal(r.board,'First Light · Optional finale');
 if(stage==='preview')return goal(r.board,'Walk away to decline',red);
 const collect=needsLantern(s),home=stage==='lit'||stage==='carry';
 const base=collect?r.lantern:home?r.home:stage==='north'?r.north:r.south;
 const q=site(w,nav,r,base);
 const cleared=w.phase==='break',t=cleared?homeTime(w,s):s.ticks;
 const clock=t&&stage!=='queued'?' · '+(t<=wick?tenth(t):Math.ceil(t/20))+'s':'';
 const color=t<=wick?red:mint;
 if(!q)return {p:null,text:base.name+' blocked'+clock,color:red,firstLight:true,blocked:true};
 if(stage==='queued')return goal(q,'Finale R'+s.round+' · South Cut');
 if(home&&cleared){
  const action=collect?'Take lantern':stage==='carry'?'Sprint home!':'Run home!';
  const mark=goal(q,action+clock,color);
  // Street pace is 5.2 m/s. The finish is the near edge of the catch.
  mark.walkReach=q.radius+t*(5.2/20);
  return mark;
 }
 if(collect){
  // South Light overlaps the lantern. Keep the pickup bearing while
  // standing there and retire the bonus bearing as soon as a pool lights.
  if(atLight(nav,p,q,true))return goal(q,'Clear wave · Lantern here');
  const a=nav.lightChase;
  if(s.party&&a?.frame===w.frame&&a.here>=0&&!(s.party&1<<a.here)&&a.start&&a.count)
   return goal(r.pools[a.here],a.count===3?'Bonus · Run through!':'Bonus · Lead '+a.count+'/3 through');
  return goal(q,'Clear wave → S. median');
 }
 if(home)return goal(q,'Clear wave → front step',mint);
 const hold=s.rate?(s.rate===2?'2× ':'')+'Hold '+tenth((full-s.charge)/(20*s.rate))+'s':
  near(p,q)?p.y>q.y+.08||p.gear?.edgeMaskHi?'Land in ring':'Await crowd':
  s.charge?'Return · '+Math.ceil(s.charge*100/full)+'%':'Hold '+q.name;
 const mark=goal(q,hold+clock+(s.rate?' left':''),s.rate||t<=wick?color:gold);
 // At 1× there are twenty charge units per hand. Count the unlit
 // north ring as well, before the first hold spends the whole clock.
 mark.needBoost=s.charge+t*20<full*(stage==='south'?2:1);
 return mark;
}
export function soloMarker(w,nav){
 const s=w.firstLight;
 if(!s||s.stage==='idle'||s.stage==='preview'||s.stage==='won')return null;
 const r=course(w,nav,s);
 if(!r)return null;
 const index=needsLantern(s)?3:s.stage==='lit'||s.stage==='carry'?2:s.stage==='north'?1:0;
 const point=site(w,nav,r,index===3?r.lantern:index===2?r.home:index===1?r.north:r.south);
 if(!point)return null;
 let pools=null;
 if(index===3&&s.party&&w.phase==='playing'){
  const a=nav.lightChase;
  // These are display rows, not motion history. The paint loop can
  // poll several times per stamp, including during a slow frame.
  pools=nav.lightPools;
  if(!pools||pools[0].site!==r.pools[0])pools=nav.lightPools=r.pools.map(site=>({site,lit:false,count:0}));
  for(let i=0;i<pools.length;i++){
   const row=pools[i];
   row.lit=!!(s.party&1<<i);
   row.count=!row.lit&&a?.frame===w.frame&&a.here===i?a.count:0;
  }
 }
 return {point,index,progress:index===3?+(w.phase==='break'):s.charge/full,boost:s.rate===2,pools};
}
