// Last Ride Out, simulation.js / carillon.js. The solo author owns this
// transient call. A restored checkpoint always warns from the beginning.
// Only ordinary wounds and the existing freeze timer survive a reload.
import {zombieMap} from '../games/entry.js';
import {formation} from './encounters.js';
// Outbreak's three 550 ms strikes, 16 m run and 650 ms decay at 20 Hz.
const tick=.05,beat=11,windup=3*beat,echo=13,reach=16,speed=10,advance=speed*tick;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const current=(a,b)=>Math.fround(a)<Math.fround(b);
const protectedNow=(w,p)=>current(w.time,p.guardUntil)||p.gear.safeUntil>w.time;

function floor(nav,q,depth=2.8){
 const hit=nav.trace?.(q.x,q.y+.06,q.z,0,-1,0,depth);
 if(hit&&Number.isFinite(hit.y)&&(hit.ny==null||hit.ny>.5))return hit.y;
 return nav.floor?.(q.x,q.y,q.z)??null;
}
// The old game had one outdoor height. In Aftershock a cabin, garage
// or promenade can be directly below the ringer. Use real feet and
// both waist and ankle visibility, accounting for new holes and debris.
export function bellOpen(nav,a,b){
 if(Math.abs(a.y-b.y)>.75||!nav.clear(a,b))return false;
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz);
 return d<.001||!nav.trace?.(a.x,a.y+.24,a.z,dx,dy,dz,d);
}
// Optional challenges stay quiet during the source's timed objectives.
// Previewing or walking away from a recording does not block the round.
export function timedObjective(w){
 const stage=w.firstLight?.stage;
 return !!(w.parade?.phase===2||w.rain?.left||w.lastCall?.stage==='record'&&w.lastCall.active||
  stage&&stage!=='idle'&&stage!=='preview');
}
export function sheltered(nav,p){
 // B2's double-height ceiling is 7.61 m above eye level. No other
 // outdoor query needs to reach that far.
 const hit=nav.trace?.(p.x,p.y+1.65,p.z,0,1,0,nav.map===5&&p.y<0?8:5);
 return hit?.ny<-.5;
}
function pulseOpen(nav,s,p){
 return bellOpen(nav,s,p)&&(s.bay||!sheltered(nav,p));
}
function singer(w,p,h,nav,ground,bay=false){
 let best=null,weight=-Infinity;
 const size=Math.hypot(h.dx,h.dz),dx=size>0?h.dx/size:-Math.sin(w.yaw||0),dz=size>0?h.dz/size:-Math.cos(w.yaw||0);
 for(const a of w.enemies){
  if((a.kind!==0&&a.kind!==1)||a.hp<=0||a.crawl||a.iceTicks>0||a.falling||a.action||a.windup)continue;
  const d=dist(a,p);
  if(d<(bay?3:4)||d>(bay?10:14)||Math.abs(ground.y-a.y)>.75)continue;
  const score=5*((a.x-p.x)*dx+(a.z-p.z)*dz)/d-.3*Math.abs(d-9);
  if(score<=weight||!bellOpen(nav,a,ground)||!bay&&sheltered(nav,a))continue;
  const level=floor(nav,a,.5);
  if(level==null||Math.abs(level-a.y)>.15||nav.inPool?.(a))continue;
  if(bay)return a;
  weight=score;best=a;
 }
 return best;
}
function cue(c,key,frame){
 // The device may draw only once across several simulation ticks.
 // At most six cues can belong to one performance, including the answer.
 c.cues.push({key,frame});
}
function start(c,w,a,p,bay=false){
 const distance=dist(a,p),duration=windup*tick+distance/speed;
 const pulse=c.pulse={x:a.x,y:a.y,z:a.z,actor:a.id,start:w.frame,phase:'count',
  bay,encore:c.plays>0,count:1,radius:0,age:0,leap:false,open:true,result:null,
  stunned:[],previous:{x:p.x,z:p.z},distance,duration,eta:duration};
 c.plays++;c.next=w.frame+240;
 c.cues=[];cue(c,'one',w.frame);
 return pulse;
}
function answer(w,nav,p,s,from){
 // First catch the train at the jumper's heels. Later ticks sweep only
 // the advancing shell, allowing one step for a runner crossing inward.
 const local=from==null,origin=local?p:s;
 const inner=from>0?from*from:0,outer=local?64:s.radius*s.radius;
 for(const e of w.enemies){
  if(e.hp<=0||e.kind===6||e.falling||e.action>=10)continue;
  const dx=e.x-origin.x,dz=e.z-origin.z,d2=dx*dx+dz*dz;
  if(d2<inner||d2>outer||s.stunned.includes(e.id))continue;
  if(!bellOpen(nav,origin,e)||!s.bay&&sheltered(nav,e))continue;
  e.iceTicks=Math.max(e.iceTicks||0,s.encore?56:48);
  s.stunned.push(e.id);
 }
}
function emerging(w,nav,s,p,eta){
 if(w.wave!==8||eta<=0||dist(s.previous,p)>.47+.00001)return false;
 const q={x:p.x+(p.x-s.previous.x)*eta/tick,y:p.y,z:p.z+(p.z-s.previous.z)*eta/tick};
 if(dist(s,q)>reach||!nav.clear(p,q))return false;
 const y=nav.floor?.(q.x,q.y,q.z);
 if(y==null||Math.abs(y-q.y)>.35)return false;
 q.y=y;return pulseOpen(nav,s,q);
}
function mute(c){c.pulse=null;c.cues=[];}
// The original ringer plants its feet only while counting. This runs
// AFTER buoyancy, knockback, stasis and repel, so a broken floor wins.
export function bellPlant(w,e,goal){
 const s=w.carillon?.pulse;
 if(!s||s.actor!==e.id||s.phase!=='count'||!goal)return false;
 e.yaw=Math.fround(Math.atan2(e.x-goal.x,e.z-goal.z));
 e.windup=e.stuck=0;e.progress=w.time;
 return true;
}
// Last Ride Out: workshop(). Both maps already have the shared
// 1,500-point garage. Gate the ambush to the sheltered work area itself:
// the Imports loading door and the clear side of the B2 port riser.
function workshopFootprint(map,p){
 return map===2?p.x>-50&&p.x<-48&&Math.abs(p.z+120)<1.38:
  map===5&&Math.abs(p.x+13.65)<1.18&&p.z>68.85&&p.z<70.94;
}
export function tickBells(w,nav,active,wound,combat){
 if(w.phase!=='playing'||!nav.solo||!zombieMap(nav.map)||
    active.length!==1||w.players.length!==1){
  if(w.carillon)w.carillon=null;
  return;
 }
 const regular=w.wave%10===8,[p,h]=active[0];
 let c=w.carillon;
 if(!regular){
  // Outside the two little bays the dormant path does no traces,
  // roster sweeps or allocation. Preserve a completed one-shot bell.
  if(w.wave<12||!w.garageOpen||!workshopFootprint(nav.map,p)){
   if(c&&c.wave!==w.wave)w.carillon=null;
   else if(c){c.stand=null;if(c.pulse)mute(c);}
   return;
  }
  const plan=formation(w.wave,w.seed);
  if(plan.pack||plan.heavy){if(c)w.carillon=null;return;}
 }
 if(!c||c.wave!==w.wave||c.owner!==p.id||c.seat!==p.seat||c.respawn!==p.respawn){
  c=w.carillon={wave:w.wave,owner:p.id,seat:p.seat,respawn:p.respawn,plays:0,next:w.frame+48,cues:[],pulse:null};
 }
 const s=c.pulse,bay=!regular;
 if(!s&&regular&&(c.plays>=(w.wave===8?1:2)||w.frame<c.next))return;
 if(!p.hp||p.away||p.line||p.bloomTicks||p.flightOwner||p.gear.cycle||nav.bellBlocked||nav.bellChart||timedObjective(w)||
    nav.inPool?.(p)||w.enemies.some(a=>a.kind===6&&a.hp>0)){
  c.stand=null;
  if(s)mute(c);
  return;
 }
 // A normal jump can momentarily arm the rescue countdown because its
 // apex is higher than a walking step. Keep active jumps eligible.
 if(!s&&(p.rescueAt||(bay?c.plays:protectedNow(w,p)||h.shopping||p.gear.post===1||p.gear.post===2)))return;
 if(bay&&(w.paradePass||s&&h.spent||w.pinwheel?.points||
    !s?.result&&(protectedNow(w,p)||p.hp<80||w.time-p.hurtAt<5))){
  c.stand=null;if(s)mute(c);return;
 }
 const y=floor(nav,p);
 if(y==null||p.y<y-.1||p.y-y>1.8){c.stand=null;if(s)mute(c);return;}
 const ground={x:p.x,y,z:p.z};
 if(bay){
  if(Math.abs(y-(nav.map===5?-5:.15))>=.04||!sheltered(nav,ground)){
   c.stand=null;if(s)mute(c);return;
  }
  if(!s){
   if(w.left<7){c.stand=null;return;}
   const stand=c.stand;
   if(!stand||dist(p,stand)>1){
    c.stand={x:p.x,z:p.z,at:w.frame,kills:p.kills};return;
   }
   if(p.kills-stand.kills<8||w.frame-stand.at<140||p.y-y>.04)return;
   const a=singer(w,p,h,nav,ground,true);
   if(a)start(c,w,a,p,true);
   return;
  }
 }else if(sheltered(nav,ground)){
  if(s)mute(c);
  return;
 }
 if(s?.phase==='echo'){
  s.age=(w.frame-s.echo)*tick;
  if(w.frame-s.echo>=(s.result==='cut'?24:echo))mute(c);
  else if(bay&&s.result==='jump')answer(w,nav,ground,s,0);
  return;
 }
 if(!s){
  const a=singer(w,p,h,nav,ground);
  if(a)start(c,w,a,p);
  return;
 }
 // Never leave a damaging or invisible bell hanging in space.
 const base=floor(nav,s,.5);
 if(base==null||Math.abs(base-s.y)>.15||nav.inPool?.(s)){mute(c);return;}
 const t=w.frame-s.start;
 if(s.phase==='count'){
  const a=w.enemies.find(e=>e.id===s.actor&&e.hp>0);
  if(c.plays>1&&!a){
   s.phase='echo';s.result='cut';s.echo=w.frame;s.age=0;cue(c,'cut',w.frame);return;
  }
  if(a&&(a.falling||Math.abs(a.y-s.y)>.4||dist(a,s)>.85)){mute(c);return;}
  if(t>=beat&&s.count===1){s.count++;cue(c,'two',w.frame);}
  if(t>=beat*2&&s.count===2){s.count++;cue(c,'three',w.frame);}
  if(t>=windup){s.phase='roll';cue(c,'roll',w.frame);}
 }
 const rolling=s.phase==='roll';
 s.age=(rolling?t-windup:t)*tick;
 if(rolling){
  const last=s.radius;
  s.radius=Math.min(reach,(t-windup)*advance);
  if(s.result==='jump')answer(w,nav,ground,s,bay?0:last-advance);
 }
 if(!s.result){
  const d=dist(ground,s),gap=d-s.radius,clear=bellOpen(nav,s,ground);
  const approach=clamp((s.distance-d)/tick,-9.4,9.4);
  const wait=rolling?0:(windup-t)*tick;
  const eta=wait+Math.max(0,gap-approach*wait)/(speed+approach);
  const crossing=rolling&&gap<=1e-8;
  s.open=clear;s.eta=eta;s.distance=d;
  // The double chime plays once. The live chevrons and HUD can stand
  // down if the player reverses course, then return on the real crossing.
  // One tick of hysteresis keeps a changing stride from blinking the cue.
  const warned=s.leapAt!=null,soon=eta<=(s.leap ? .55 : .5)+1e-8;
  s.escaping=eta>wait+(reach-s.radius)/speed+1e-8;
  s.leap=soon&&!s.escaping&&(!crossing||warned)&&
   (clear||s.leap||!warned&&emerging(w,nav,s,ground,eta));
  if(s.leap&&!warned){
   s.leapAt=w.frame;cue(c,'leap',w.frame);
  }
  s.previous.x=p.x;s.previous.z=p.z;
  if(s.leap&&clear)s.exposedAt??=w.frame;
  else s.exposedAt=null;
  if(crossing){
   if(!clear)s.result='cover';
   else if(p.y-y>=.16-1e-6){
    s.result='jump';answer(w,nav,ground,s);
   }else{
    const hp=p.hp,loss=Math.min(hp-1,w.wave===8?18:24);
    if(loss>0&&s.leap&&w.frame-s.exposedAt>=4&&(w.wave!==8||w.frame-s.leapAt>=9)&&!protectedNow(w,p))
     wound(w,p,{id:s.actor},loss,combat);
    s.result=p.hp<hp?'miss':'safe';
   }
   s.at=w.frame;if(s.result!=='safe')cue(c,s.result,w.frame);
  }
 }
 if(s.radius>=reach){
  if(!s.result)s.result='safe';
  s.phase='echo';s.echo=w.frame;s.age=0;
 }
}
