// Adapt the room's 3D actors to the original hunter. Positions are stable
// arrays, including for the target: the source compares their identities.
import {sourceLunge,contactRange,slideSpeed} from './sourceLunge.js';

const records=new WeakMap();
export function record(body){
 let a=records.get(body);
 if(!a){
  const p=[body.x,body.z];p.body=body;
  a={p};records.set(body,a);
 }
 a.p[0]=body.x;a.p[1]=body.z;
 return a;
}
const rooms=new WeakMap();
function room(w,nav){
 let r=rooms.get(w);
 if(!r){
  r={energy:{safeUntil:0},jump:0,yaw:0,actors:[],
   H(x,z,p){return p.body.y;},
   visible(p,q){return this.nav.clear(p.body,q.body);}};
  // The existing room attack times already drive directional sound and
  // the original actor pose. Do not issue another audio event locally.
  r.lunge=sourceLunge(r,{});
  rooms.set(w,r);
 }
 r.time=w.time;r.nav=nav;
 return r;
}
export function standard(e){
 // Keep an old writer's already advertised strike on its old deadline.
 return e.kind<=1&&!e.crawl&&!e.action&&(!e.windup||e.meleeClock>0&&e.windup>e.attackAt);
}
export function interrupt(e){
 if(e.windup&&e.meleeClock>0)e.meleeClock=.46;
}
// A parry must retire the posted bite as well as its closing-speed
// sample. A leg-wounded walker uses attackAt instead of meleeClock.
export function stagger(e,now,hold){
 e.windup=e.meleeRange=0;
 if(e.crawl){
  e.attackAt=Math.fround(Math.max(e.attackAt??-10,now-(e.kind===2?1.55:1.05)+hold));
 }else if(e.kind!==4){
  e.meleeClock=Math.fround(Math.max(e.meleeClock||0,hold));
 }
}
export function touching(w,nav,e,goal,d2,lip){
 if(Math.abs(e.y-goal.y)>=1.12)return false;
 // Preserve the existing supported daybed reach. No reach through glass
 // or a punctured wall. Ordinary contact comes straight from pursue().
 if(lip)return nav.clear(e,goal);
 return contactRange(record(e),room(w,nav),record(goal).p,d2);
}
// The last stride used the previous enemy clock, but the survivor moved
// during the current tick. Reconstruct those two samples separately only
// when slow motion starts or ends. noteGoal saved the pre-input position.
export function noteRateChange(w,e,goal,previous,oldDt){
 const q=record(goal);
 if(q.prevFrame!==w.frame||!(oldDt>0))return;
 const a=record(e);
 a.sampleFrame=w.frame;
 a.postRange=Math.hypot(e.x-q.prevX,e.z-q.prevZ);
 a.lastSpeed=(previous-a.postRange)/oldDt;
}
export function melee(w,nav,e,goal,d2,contact,previous,step,rate){
 const dt=step*rate;
 const prior=e.meleeClock??Math.max(0,1.51-(w.time-step-e.attackAt));
 const attack=Math.max(0,prior-dt);
 // At a steady rate, strideSpeed + (range - d2) / dt equals the change
 // in pre-movement range over the last step. Save just that sample.
 // Exits own their route word until the actor rounds its last corner.
 // Any larger previous range produces exactly the same capped closing
 // speed for a new swing inside the original seven-metre decision radius.
 // Keep distant approaches constant across saves instead of sending motion twice.
 const far=Math.ceil(7+step*(e.speed+slideSpeed));
 e.meleeRange=e.actionArg?0:Math.fround(Math.min(far,d2));
 // A navigator blocked below a high berth must still take the stairs.
 // Only the pre-existing supported seat exception can extend a planted swipe.
 const perch=nav.map===5&&e.stuck>0&&goal.y-e.y>.8&&!contact;
 if(!e.windup&&(d2>7||attack>.34||Math.abs(e.y-goal.y)>=1.12||perch)){
  e.meleeClock=Math.fround(attack);return false;
 }
 const r=room(w,nav),a=record(e),target=record(goal).p;
 r.p=target;
 a.kind=e.kind?'sprinter':'walker';a.speed=e.speed;
 a.attack=attack;a.yaw=e.yaw+Math.PI;a.staggerUntil=e.bowled?.staggerUntil||0;
 // An actor placed on the same tick as a survivor still owes a complete
 // warning. First acquisition must never cause an instant spawn hit.
 a.rangeOrigin=a.p;a.rangeGoal=previous>0?target:null;
 a.rangeTime=w.time-step;
 const changed=a.sampleFrame===w.frame;
 a.range=changed?a.postRange:previous||0;
 a.strideSpeed=changed?a.lastSpeed:0;
 a.lunge=e.windup?{target,x:-Math.sin(e.yaw),z:-Math.cos(e.yaw)}:null;
 const cast=r.actors;
 cast.length=w.enemies.length;
 for(let i=0;i<cast.length;i++){
  const b=w.enemies[i],other=cast[i]=record(b);
  other.dead=b.hp<=0;other.entry=b.action>=10;
  other.low=!!b.crawl||b.kind===3||b.kind===5;
 }
 const hit=r.lunge(a,null,target,d2,dt,r,contact,cast,step);
 if(hit)a.attack=1.17;
 if(a.lunge){
  if(!e.windup)e.attackAt=w.time;
  // Once the contact window opens the first impact deadline is fixed,
  // even if time slows during a late side step.
  if(a.attack>1.17||!e.windup)e.windup=Math.fround(w.time+(a.attack-1.17)/rate);
 }else e.windup=0;
 e.meleeClock=Math.fround(Math.max(0,a.attack));
 return hit;
}
