// Last Ride Out, crossing.js. Only one Guard can occupy a wave. The
// challenge clock belongs to the wave, never to a client's camera or
// local player. Marks identify seats, the Guard's target verifies which
// survivor owns that seat if a friend leaves during an instruction.
import {sheltered,timedObjective} from './carillon.js';
import {deferGuardRally} from './deadline.js';
import {gateStops} from './gardenCollision.js';
const visits=new WeakMap();
const names=['','stop','walk','duck','jump'];
const stop=1,walk=2,duck=3,jump=4;
const shifts=[
 [stop,walk],[duck,walk],[jump,duck],[stop,jump],
 [duck,jump],[walk,stop],[jump,stop],[walk,duck]
];
const otherFace=[0,duck,jump,stop,walk];
const active=8,second=16,turned=32,passed=64,opening=128,slow=256,repeat=512;
// Correcting a missed cue earns the full Double Points fare. On later
// visits the Guard can read any of the four poses for his one reversal.
const missed=1024,replied=2048,paid=4096,poseShift=13;
// The checkpoint stores this word as float32. Bit 13 is unused by
// poses (1..4), and actions 8/9 already say whether a side was picked.
// Use only bit 23 to choose right, so every command survives a handoff.
const stepCue=1<<13,wideRetry=1<<18,greenFirst=1<<19,answered=1<<20,lanesShift=21,rightSide=1<<23;
const base=second|turned|paid|answered;
const f=Math.fround,before=(now,at)=>f(now)<f(at);
const shift=wave=>shifts[Math.max(0,Math.floor((wave-1)/5)-1)%shifts.length];
const green=call=>call===walk||call===jump;
const span=code=>(!(code&repeat)&&(code&(opening|slow))?2.2:1.85)+((code&7)===jump?.24:0);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const standing=p=>p&&p.hp>0&&!p.away&&!p.flightOwner;
const stunned=w=>(w.guardCode&passed)&&before(w.time,w.guardUntil);
function player(w){
 return w.players.find(p=>p.mark===w.guardMark);
}

// HUD, pose and audio all read the same command, including on a late join.
export function guardStatus(w){
 if(!w||w.wave<6)return null;
 const boss=w.enemies.find(e=>e.kind===6&&e.hp>0)||null;
 const code=w.guardCode||0,calling=!!(code&active);
 const cut=calling&&boss?.action>=5?boss.action:0,sprung=cut===9;
 const feedback=!calling&&before(w.time,w.guardUntil)&&w.guardMark;
 const prize=!boss&&w.guardPrize>0&&before(w.time,w.guardUntil);
 if(!boss&&!prize)return null;
 const target=w.guardMark?player(w):null;
 return {name:'The Crossing Guard',boss,phase:code&second?2:1,
  signal:calling&&!sprung?names[code&7]:'',command:calling?names[code&7]:'',
  cut,cutPose:cut>=5?cutPose(w,boss,target,code,cut):null,target:target?.id||0,
  step:!!(calling&&(code&stepCue)&&!(code&missed)&&w.guardUntil-w.time>.9),
  fare:!!(w.gifts?.fare&&((code&paid)||prize)),
  until:w.guardUntil||0,duration:calling?span(code):0,retry:!!(code&repeat),
  result:prize?'clear':sprung?'safe':feedback?code&passed?'safe':'miss':'',prizeUntil:w.guardPrize||0};
}

function cutPose(w,boss,target,code,cut){
 const lanes=(code>>>lanesShift&3)||(cut<8?cut&3:0),side=cut<8?0:code&rightSide?1:-1;
 const v=visits.get(w),escort=v?.escortBoss===boss.id?v.escort:null;
 return {left:!!(lanes&1),right:!!(lanes&2),side,
  offset:cut<8&&target?(target.x*Math.cos(boss.actionAt)+target.z*Math.sin(boss.actionAt)-boss.actionArg)/2:0,
  opened:cut===9?(lanes?boss.actionAt:w.guardUntil-span(code)):0,wing:escort?v.wing:0,waved:v?.waved,escort:escort&&{dead:escort.hp<=0}};
}

// Timers are stored at checkpoint precision. No elapsed time is counted
// twice on a host change, even on the last 50 ms of the response window.
function call(w,code,p,nav){
 // A crouch tunnel or low beam can leave less than the .04 m needed
 // above the standing body. Pick the other green face before the whistle,
 // never halfway through a call. The lamp order stays the same.
 if((code&7)===jump&&nav.trace?.(p.x,p.y+.9,p.z,0,1,0,.94)?.ny<-.5)
  code=(code&~7)|walk;
 w.guardCode=code|active;
 w.guardMark=p.mark;w.guardMatch=0;
 // The first call consumes this tick. turnPaddle installs a retry
 // after the old signal runs out, with its entire countdown remaining.
 w.guardUntil=f(w.time+span(code)-(code&repeat?0:.05));
}
export function guardReset(w){
 if(w.guardCode&active){
  const e=w.enemies.find(q=>q.kind===6);
  if(e&&e.action>=4)e.action=e.actionAt=e.actionArg=0;
 }
 const code=w.guardCode||0;
 w.guardCode=(code&base)|(code&greenFirst?shift(w.wave)[0]:code&7);
 w.guardMatch=w.guardUntil=w.guardMark=0;
 w.guardNext=f(w.time+.75);
}
export function guardDamage(w,e,amount){
 if(stunned(w)||(w.guardCode&active)&&e.action===9)return amount*2;
 const limit=e.maxHp*.25;
 if(((w.guardCode&active)||!w.guardCode&&!w.guardNext)&&e.hp>=limit)
  return Math.min(amount,e.hp-limit);
 return amount;
}

// A solo player who pins the opening signal at its one-quarter gate
// may earn a six-second fare by cutting across a clear side and replying.
// Check the full 2.6 m lane against today's floors and cover. The slot is
// offered only once. The escort, when earned, uses a pending street slot.
function clearLane(w,e,p,nav,dx,dz){
 let y=p.y;
 const next={x:p.x,y,z:p.z};
 for(let n=1;n<=13;n++){
  next.x=p.x+dx*n*.2;next.z=p.z+dz*n*.2;
  const h=nav.floor(next.x,y,next.z);
  if(h==null||Math.abs(h-y)>.31)return false;
  next.y=y=h;
  if(nav.inPool?.(next)||sheltered(nav,next)||!nav.clear(e,next)||!nav.clear(p,next))return false;
 }
 // The far end may be on a different step from the player's feet.
 return !gateStops(nav,p.x,p.y,p.z,next.x,next.y,next.z)&&
  !w.enemies.some(q=>q!==e&&q.hp>0&&!(q.action>=10)&&distance(q,next)<3.2);
}
function cutSides(w,e,p,nav,axis){
 const dx=Math.cos(axis),dz=Math.sin(axis);
 return +clearLane(w,e,p,nav,-dx,-dz)+2*clearLane(w,e,p,nav,dx,dz);
}
export function guardFinish(w,killer,nav){
 if(!nav.solo)return;
 const v=visit(w,killer);
 // The early-round director already records the real kill chain. Carry
 // its high-water mark forward when that director releases the record.
 if(killer.roundChain||v.bestChain>=5)return;
 v.chain=w.time<=v.until?v.chain+1:1;
 v.until=w.time+2.4;v.bestChain=Math.max(v.bestChain||0,v.chain);
}
function visit(w,p){
 let v=visits.get(w);
 if(!v||v.id!==p.id){
  v={id:p.id,chain:0,until:0};visits.set(w,v);
 }
 if(p.roundChain&&p.roundChain.bestChain>=(v.bestChain||0)){
  v.bestChain=p.roundChain.bestChain;v.chain=p.roundChain.chain;v.until=p.roundChain.until;
 }
 return v;
}
function clean(w,p,nav){
 return w.players.length===1&&!timedObjective(w)&&!nav.bellBlocked&&!nav.bellChart&&!p.line&&!p.gear.cycle&&
   !p.bloomSpent&&p.hp===100&&!(p.guardUntil>w.time)&&w.time-p.hurtAt>=15;
}
function looking(p,e,h,cosine){
 const x=e.x-p.x,z=e.z-p.z;
 return x*h.dx+z*h.dz>cosine*Math.hypot(x,z)*Math.hypot(h.dx,h.dz);
}
// Last Ride Out: clearStart, greenFirst and the first STOP's step hint.
// Probe both lanes only at the first call and at the actual quarter gate.
function openingCue(w,e,p,nav,d,command){
 const v=visits.get(w),h=v?.hand;
 if(!h||!nav.floor||!clean(w,p,nav)||v.speed>=.8||d<12||
    w.enemies.some(q=>q!==e&&q.hp>0&&distance(q,p)<9)||sheltered(nav,p))return 0;
 let swap=v.bestChain>=5;
 if(command===walk)swap=swap&&looking(p,e,h,.8);
 else if(swap){
  const floor=nav.floor(p.x,p.y,p.z);
  swap=floor!=null&&h.eye>=1.65-.76*.48&&Math.abs(floor-p.y)<=.04;
 }
 const choice=swap?greenFirst:w.wave===6&&!w.gifts?.fare?stepCue:0;
 return choice&&cutSides(w,e,p,nav,Math.atan2(e.x-p.x,p.z-e.z))?choice:0;
}
export function guardEscort(w,p,h,nav){
 const code=w.guardCode||0;
 if(!nav.solo||w.wave!==6||!(code&active)||!(code&opening)||(code&paid)||w.guardUntil-w.time<.6||
    nav.map!==2&&nav.map!==5||!nav.floor||!clean(w,p,nav)||p.gear.reload||p.treat===6&&p.treatTicks>0)return;
 const v=visits.get(w),e=w.enemies.find(q=>q.kind===6&&q.hp>0);
 if(!(v?.bestChain>=5)||!e||e.action<5||e.action>7||v.escortBoss===e.id||!looking(p,e,h,.9))return;
 if(w.enemies.some(q=>q!==e&&q.hp>0&&(distance(p,q)<9||q.action<10&&nav.clear(p,q))))return;
 const dx=Math.cos(e.actionAt),dz=Math.sin(e.actionAt),r=Math.hypot(e.x-p.x,e.z-p.z);
 let best,cost=Infinity,wing;
 // Use live pavement or dry sun deck in place of the donor's street
 // node list. Sample both shoulders only while the opening is eligible.
 for(const d of [21.5,25,29,33])for(const angle of [-.49,-.38,-.25,-.15,.15,.25,.38,.49]){
  const a=d*(dz*Math.cos(angle)+dx*Math.sin(angle));
  const b=d*(-dx*Math.cos(angle)+dz*Math.sin(angle)),x=p.x+a,z=p.z+b;
  const across=(a*dx+b*dz)/d;
  if(a*dz-b*dx<.86*d||Math.abs(across)<.13||!(e.action&(across<0?1:2)))continue;
  const score=Math.abs(Math.abs(across)-.25)*20+Math.abs(d-r)*.2;
  if(score>=cost)continue;
  const y=nav.floor(x,p.y,z,true),q={x,y,z};
  if(y==null||Math.abs(y-p.y)>.75||nav.inPool?.(q)||!nav.clear(p,q)||distance(q,e)<3||
     w.enemies.some(other=>other.hp>0&&distance(other,q)<2.5))continue;
  best=q;cost=score;wing=Math.sign(across);
 }
 if(!best||nav.connected&&!nav.connected(best,p)||
    nav.clearLoose&&!nav.clearLoose(best.x,best.y+.35,best.z,p.x,p.y+.35,p.z,1.46))return;
 v.escortBoss=e.id;v.wing=wing;v.waved=w.time;
 return best;
}
export function assignEscort(w,e){
 visits.get(w).escort=e;
}
function earnFare(w,ticks){
 w.guardCode|=answered|paid;
 const gifts=w.gifts||(w.gifts={});
 gifts.fare=Math.max(gifts.fare||0,ticks);
}
function stepAcross(w,p,h,nav,speed,matching){
 const e=w.enemies.find(q=>q.kind===6&&q.hp>0);
 if(!e||e.target!==p.id||e.action===9)return;
 if(!e.action){
  if(e.hp!==e.maxHp/4||w.guardUntil-w.time<1.2499||speed>=.8)return;
  const x=e.x-h.x,z=e.z-h.z,d=Math.hypot(x,z);
  if(d<6||!looking(h,e,h,.8)||nav.bellBlocked||nav.bellChart||timedObjective(w)||sheltered(nav,h))return;
  const axis=f(Math.atan2(x,-z)),dx=Math.cos(axis),dz=Math.sin(axis);
  const sides=cutSides(w,e,h,nav,axis);
  // The Guard doesn't charge or explode. Reserve his two action words
  // for the original tangent and offset, without expanding the bank.
  e.action=4+sides;e.actionAt=axis;e.actionArg=f(h.x*dx+h.z*dz);
  w.guardCode|=sides<<lanesShift;
  return;
 }
 if(e.action<5)return;
 if(e.action<8){
  const offset=h.x*Math.cos(e.actionAt)+h.z*Math.sin(e.actionAt)-e.actionArg;
  const v=visits.get(w);
  let side=0;
  if((e.action&1)&&offset<=-1.99999)side=-1;
  else if((e.action&2)&&offset>=1.99999)side=1;
  else if((w.guardCode&missed)&&v?.escortBoss===e.id&&v.escort?.hp===0)side=v.wing;
  if(side){
   // The submitted position has not yet passed the room's movement
   // check. A newly shut gate cannot bank a step on its far side.
   if(gateStops(nav,p.x,p.y,p.z,h.x,h.y,h.z)||nav.inPool?.(h)||!nav.clear(e,h))return;
   e.action=8;if(side>0)w.guardCode|=rightSide;
  }
 }
 if(e.action===8&&matching&&before(w.time,w.guardUntil)&&!nav.inPool?.(h)&&nav.clear(e,h)){
  e.action=9;e.actionAt=f(w.time);
  if(!(w.guardCode&paid))earnFare(w,120);
 }
}

// Before the input is copied to the survivor, compare the two real
// positions. A repeated packet is not proof a running guest has stopped.
export function guardSample(w,p,h,nav){
 const calling=(w.guardCode&active)&&p.mark===w.guardMark;
 if(!calling&&(!nav.solo||w.wave%5!==1||(w.guardCode&7)))return;
 if(!standing(p)||h.stale||h.unconfirmed||p.seat&&h.seat!==p.seat||
   (h.respawn||0)!==(p.respawn||0)){if(calling)guardReset(w);return;}
 if(h.stamp&&p.handAt&&h.stamp<=p.handAt)return;
 // The last co-op tick may land just past the packet grace period.
 // Do not let that tick retroactively bank a reply after the HUD closes.
 if(calling&&!nav.solo&&before(w.guardUntil+.16,w.time))return;
 const delta=h.stamp&&p.handAt?(h.stamp-p.handAt)/60:.05;
 const speed=Math.hypot(h.x-p.x,h.z-p.z)/delta;
 if(nav.solo){
  const v=visit(w,p);
  v.hand=h;v.speed=speed;v.frame=w.frame;
 }
 if(calling)readPose(w,p,h,nav,speed);
}
function readPose(w,p,h,nav,speed){
 const command=w.guardCode&7;
 let match;
 const measuring=w.wave>=16&&nav.solo&&!(w.guardCode&turned);
 if(command===jump||measuring){
  // Include loose floors and railings. Testing the last step's height
  // alone would miss the entire top of the arc, when speed reaches zero.
  const surface=nav.trace?.(h.x,h.y+.06,h.z,0,-1,0,2.8);
  const y=surface?.y??nav.floor?.(h.x,h.y,h.z);
  match=y==null?h.y>p.y+.04:h.y>y+.04;
 }
 const crouching=h.eye<1.65-.76*.48;
 if(measuring){
  const pose=(speed<.8?1<<stop:0)|(speed>.45?1<<walk:0)|
   (crouching?1<<duck:0)|(match?1<<jump:0);
  w.guardCode=(w.guardCode&~(30<<poseShift))|(pose<<poseShift);
 }
 if(command!==jump)match=command===duck?crouching:command===stop?speed<.8:speed>.45;
 if(nav.solo&&(w.guardCode&opening)&&nav.floor)stepAcross(w,p,h,nav,speed,match);
 if(!match)w.guardCode|=missed;
 else{
  w.guardMatch=f(w.time);
  if(w.guardCode&missed)w.guardCode|=replied;
 }
}

// Red lights stop traffic. On green, ordinary pursuit continues, but the
// order owns the target's warning strip. Hold a live fuse or an incoming
// charge at the crossing until its warning can be seen again.
export function guardTraffic(w,e,nav){
 const code=w.guardCode||0;
 if(!(code&active)||e.kind===6||e.action>=10||e.hp<=0)return false;
 const moving=green(code&7);
 if(moving&&!(e.kind===4&&e.action===1||
    e.kind===2&&e.actionArg>0&&(e.action===2||e.action===3)))return false;
 const p=player(w);
 if(!standing(p)||distance(e,p)>5.5)return false;
 if(moving&&e.kind===2){
  const x=p.x-e.x,z=p.z-e.z,s=Math.sin(e.yaw),c=Math.cos(e.yaw);
  if(x*s+z*c>0||Math.abs(x*c-z*s)>1.65)return false;
 }
 if(!nav.clear(e,p))return false;
 // Last Ride Out refreshes frozenUntil to time + .52 on every red tick.
 // The normal freeze pass has already run this tick. Preserve the very
 // first 50 ms of a live fuse or charge too, exactly once.
 if(!e.iceTicks&&(e.kind===2||e.kind===4)&&e.action>0&&e.action<5)
  e.actionAt=f(e.actionAt+.05);
 e.iceTicks=Math.max(e.iceTicks||0,11);
 e.windup=e.stuck=0;e.progress=w.time;
 return true;
}

// Resolve before ordinary pursuit, after drift and any ocean crossing.
// A red signal holds its own target even if another player runs closer.
export function guardAct(w,e,goal,d,nav,damage,wound,rate=1){
 const pair=shift(w.wave),intro=w.wave===6;
 let code=w.guardCode||0;
 // The spawn gate ends on the first opportunity to act, even behind
 // cover. A distant Guard must never stay invulnerable at quarter health.
 if(!code&&!w.guardNext)w.guardNext=f(w.time);
 if(!(code&active)&&rate!==1&&before(w.time-.05,w.guardNext))w.guardNext=f(w.guardNext+.05*(1-rate));
 if(!(code&second)&&e.hp<=e.maxHp*.5){
  code|=second;
  // Keep both the displayed signal and the next lamp across the shift.
  w.guardCode=code;w.guardNext=f(Math.min(w.guardNext||0,w.time+.55-.05*rate));
  e.speed=f(e.speed*1.25);
 }
 if(!(code&active)){
  if(stunned(w)){e.progress=w.time;e.stuck=e.windup=0;return true;}
  const first=!(code&7);
  if(!standing(goal)||e.windup||e.meleeClock>0||before(w.time,w.guardNext)||d>(first?36:25)||
     !nav.clear(e,goal)||nav.inPool?.(goal))return false;
  e.target=goal.id;
  code=(code&base)|((code&7)||pair[0])|(first?opening:0)|(code&second?0:slow);
  if(first&&nav.solo&&pair[0]===stop&&(intro||pair[1]===jump)){
   const cue=openingCue(w,e,goal,nav,d,pair[1]);
   code=cue===greenFirst?(code&~7)|pair[1]|cue:code|cue;
  }
  call(w,code,goal,nav);
  // The writer samples feet before the enemy acts. On opening, read
  // the current sample as the source does, including an initial miss.
  const v=first&&nav.solo&&visits.get(w);
  if(v&&v.frame===w.frame&&v.hand.id===goal.id)readPose(w,goal,v.hand,nav,v.speed);
 }else{
  goal=player(w);
  if(!standing(goal)||goal.id!==e.target||distance(e,goal)>(code&(opening|wideRetry)?39:28)||
     !nav.clear(e,goal)||nav.inPool?.(goal)){guardReset(w);return false;}
 }
 e.yaw=f(Math.atan2(e.x-goal.x,e.z-goal.z));
 e.progress=w.time;e.stuck=e.windup=0;
 if(before(w.time,w.guardUntil))return true;
 const sprung=e.action===9;
 // Judge on the advertised deadline, exactly like the HUD's check.
 // JUMP's .24 s extension can straddle two 50 ms simulation ticks.
 const ok=sprung||w.guardMatch>0&&w.guardUntil-w.guardMatch<=.22001;
 // Preserve the original allowance for a late co-op hand without ever
 // extending an already successful command or delaying solo feedback.
 if(!ok&&!nav.solo&&before(w.time,w.guardUntil+.16))return true;
 if(e.action>=4)e.action=e.actionAt=e.actionArg=0;
 const command=code&7,firstLamp=green(command)===green(pair[0]);
 // Teach the full STOP / WALK rhythm on visit one, including to a
 // survivor who hasn't yet dealt half damage. Later visits mix poses.
 let next=firstLamp?pair[1]:pair[0];
 w.guardCode=(code&base)|next|(ok?passed:0);
 w.guardUntil=f(w.time+.95);
 w.guardMatch=0;
 w.guardNext=f(w.time+(code&second?code&slow?1.1:2.35:3.65));
 e.meleeClock=ok?1.30:.65;
 e.attackAt=f(w.time+(ok?.25:-.4));
 // A held correct pose earns two seconds, a deliberate response four,
 // and springing the gate already paid six. The confirmed squad clock
 // covers the shooter's teammates too, once per Guard across all phases.
 if(ok&&!(code&paid)&&!sprung)earnFare(w,code&replied?80:40);
 if(!ok){
  const penalty=Math.min(22,damage,goal.hp-1);
  if(penalty>0)wound(goal,penalty);
  if(!(code&turned)&&w.wave>=11&&w.left>0&&nav.solo){
   const poses=code>>>poseShift,other=otherFace[next];
   if(w.wave>=16&&(poses&(1<<next))&&!(poses&(1<<other)))next=other;
   call(w,(code&base)|turned|repeat|(code&second?0:slow)|(code&opening?wideRetry:0)|next,goal,nav);
  }
 }
 return true;
}
export function clearGuard(w){
 // A rocket that knocks the Guard into the sea earns the same prize.
 if(!w.guardCode&&w.guardPrize&&before(w.time,w.guardPrize))return;
 if((w.guardCode&answered)&&!(w.guardCode&turned))deferGuardRally(w,8);
 w.guardCode=w.guardMark=w.guardMatch=w.guardNext=0;
 w.guardUntil=f(w.time+2.9);w.guardPrize=f(w.time+8);
 for(const p of w.players)if(standing(p)){
  p.hp+=Math.max(0,Math.min(25,(p.maxHp||100)-p.hp));
  p.guardUntil=Math.max(p.guardUntil||0,w.guardPrize);
 }
}
// The original shield spends its eight seconds only in active combat.
// Keep the separate 2.9-second banner on the ordinary wave clock.
export function guardPause(w){
 if(!(w.guardPrize>0)||!before(w.time-.05,w.guardPrize))return;
 const last=w.guardPrize;
 w.guardPrize=f((Math.round(last*20)+1)*.05);
 for(const p of w.players)if(standing(p)&&!before(p.guardUntil,last)&&before(p.guardUntil,w.guardPrize))
  p.guardUntil=w.guardPrize;
}
