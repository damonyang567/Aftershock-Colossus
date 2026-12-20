// Last Light v3 hunt.js and bruteSweep.js, in the room's world coordinates.
// The hunter owns the .67 s plant, fixed heading, hit and wall breach.
import {chargeSpeed,zombiePace} from './encounters.js';
import {vergeLighting} from './verge.js';
import {sheltered,timedObjective} from './carillon.js';
import {stageRubble} from './packHunt.js';

function available(w,nav,p){
 return nav.solo&&w.players.length===1&&w.phase==='playing'&&p.hp>0&&!p.away&&
  !p.flightOwner&&!p.gear?.edgeMaskHi&&!p.bloomTicks&&!p.rescueAt&&!w.runStats?.rushHour&&
  !w.paradePass&&!w.pinwheel?.points&&!timedObjective(w)&&!nav.inPool?.(p);
}

// The first bellow is a harmless rehearsal. Reject cheap failures before
// probing the roof, live floor and route. No actor copies on approach.
function rehearsal(w,nav,p){
 if(w.wave!==4||p.hp<75||w.time-p.hurtAt<5||p.guardUntil>w.time||
    p.gear?.cycle||p.gear?.reload||p.gear?.post||nav.bellChart||nav.bellBlocked||
    p.treat===6&&p.treatTicks>0||vergeLighting(p)||!available(w,nav,p)||
    !w.stations?.some(s=>s.kind==='vesper'))return false;
 for(const b of w.enemies){
  if(b.hp>0&&!(b.action>=10)&&(b.x-p.x)**2+(b.z-p.z)**2<64&&Math.abs(b.y-p.y)<1.8)return false;
 }
 return !sheltered(nav,p);
}
export function openingRush(w,nav,e,p,d,h){
 if(!nav.solo||w.wave!==4||e.heard||e.attackAt>0||d<17||d>32||
    !h||h.stale||h.unconfirmed||h.shopping||Math.abs(e.y-p.y)>1.2)return false;
 const length=Math.hypot(h.dx,h.dz);
 if(!(length>=.2&&(e.x-p.x)*h.dx+(e.z-p.z)*h.dz>.89*d*length))return false;
 return rehearsal(w,nav,p)&&!sheltered(nav,e)&&(!nav.connected||nav.connected(e,p));
}

// Only a brand-new arrival can trade a close, blind doorway for a visible
// climb. stageRubble checks the entire buried silhouette and walk back.
// If the street is broken or occupied, keep the director's original site.
export function stageBrute(w,nav,p,e){
 if((e.action!==10&&e.action!==12)||e.actionAt!==w.time||e.falling||
    !nav.floor||!nav.connected||!nav.trace||Math.hypot(e.x-p.x,e.z-p.z)>=17)return;
 const dx=p.dropX,dz=p.dropZ,len=Math.hypot(dx,dz);
 if(!(len>.2)||!rehearsal(w,nav,p))return;
 const x=p.x+dx*21.8/len,z=p.z+dz*21.8/len,y=nav.floor(x,p.y,z,true);
 if(y==null||Math.abs(y-p.y)>1.2)return;
 const q={x,y,z};
 if(!nav.inPool?.(q)&&!sheltered(nav,q))stageRubble(w,nav,p,e,q);
}

export function beginRush(e){e.rushPins=e.rushFirst=0;}

// A sidestep that lines up two bodies buys the same four active seconds
// of Double Points as answering the Guard. One award per Brute, even if
// the first victim dies or the writer resumes halfway down the street.
function pin(w,e,t){
 e.rushPins=(e.rushPins||0)+1;
 // Ice can hold the Brute longer than the victim's stagger. Keep the
 // first identity until the pair is complete, even after that recoil.
 if(e.rushPins===1&&!e.rushPaid)e.rushFirst=t.id;
 if(e.rushPins!==2||e.rushPaid)return;
 e.rushFirst=0;e.rushPaid=true;
 const gifts=w.gifts||(w.gifts={});
 gifts.fare=Math.max(gifts.fare||0,80);
}

export function bowl(w,nav,e,p,x,z,duration,done){
 if(!nav.solo||w.enemies.length<2)return;
 const u=-Math.sin(e.yaw),v=-Math.cos(e.yaw);
 const lane=(p.x-x)*v-(p.z-z)*u,travel=(e.x-x)*u+(e.z-z)*v;
 if(Math.abs(lane)<1.53||travel<=0||!available(w,nav,p))return;
 // Test the swept shoulders, never a disc around the destination. Delay
 // all visibility rays and allocations until a body is actually in reach.
 let checked=false;
 for(const t of w.enemies){
  if(t.kind>1||t.crawl||t.standHeavy||t.action>=10||t.falling||t.hp<=0||t.iceTicks||
     t.vx||t.vy||t.vz||t.bowled?.repulse||Math.abs(t.y-e.y)>.6||t.id===w.carillon?.pulse?.actor)continue;
  const dx=t.x-x,dz=t.z-z,along=dx*u+dz*v,side=dx*v-dz*u;
  if(along<0||side*side+Math.max(0,along-travel)**2>.88**2||
     t.id===e.rushFirst||t.bowled?.brute===e.id)continue;
  if(!checked){
   if(sheltered(nav,p)||sheltered(nav,e))return;
   checked=true;
  }
  if(sheltered(nav,t)||!nav.clear(e,t))continue;
  // Split a central pair. Turn the near shoulder away from the player's
  // escape lane, so a successful dodge never throws a runner into them.
  const carry=.84-.54*Math.abs(side),width=1.92-.48*Math.abs(side);
  let out=Math.abs(side)<.19?(e.rushPins%2?1:-1)*Math.sign(lane):Math.sign(side);
  const ahead=(p.x-t.x)*u+(p.z-t.z)*v;
  if(out*lane>0&&Math.abs(lane-side)<width+2.1&&Math.abs(ahead-carry)<3.1)out=-out;
  const pushX=Math.fround(u*carry+v*out*width),pushZ=Math.fround(v*carry-u*out*width);
  const impact={at:Math.fround(w.time),shown:true,zone:'arm',
   side:Math.sign(pushZ*Math.sin(t.yaw)-pushX*Math.cos(t.yaw)),direction:{x:pushX,y:0,z:pushZ}};
  t.bowled={brute:e.id,repulse:{x:pushX,z:pushZ,left:1},impact,hurt:Math.fround(.38),
   staggerUntil:Math.fround(w.time+Math.max(0,duration-done)+1.24)};
  t.meleeClock=Math.fround(t.windup?.62:Math.max(.62,t.meleeClock||0));
  t.windup=t.meleeRange=0;t.progress=w.time;t.stuck=0;nav.routes?.delete(t);
  pin(w,e,t);
  if(!e.bump||w.time-e.bump.at>=.105)
   e.bump={at:w.time,speed:chargeSpeed/(1+.16*Math.hypot(p.x-x,p.z-z))};
 }
}

export function bowledStep(w,nav,e,dt,rate,rush){
 const a=e.bowled;
 if(!a)return false;
 if(e.hp<=0||e.action>=10||e.crawl){e.bowled=null;return false;}
 const r=a.repulse;
 if(r){
  // Gravity or a weapon impulse takes over immediately. Stop at the
  // first blocked substep instead of driving into a wall on every tick.
  if(e.vx||e.vy||e.vz||e.falling||nav.map===5&&!nav.supported(e,true))a.repulse=null;
  else{
   const before=r.left,length=Math.hypot(r.x,r.z);
   r.left=Math.fround(Math.max(0,before-dt/.19));
   const step=(before*before-r.left*r.left)*zombiePace*length;
   if(!step||rush(nav,e,r.x/length,r.z/length,step)===false||!r.left)a.repulse=null;
   e.progress=w.time;e.stuck=0;
   return true;
  }
 }
 if(a.hurt>0&&!e.iceTicks){
  e.hurtMs=Math.max(e.hurtMs||0,Math.min(155,Math.round(a.hurt*1000)));
  a.hurt=Math.fround(Math.max(0,a.hurt-dt*rate));
 }
 if(a.staggerUntil<=w.time&&a.hurt<=0)e.bowled=null;
 return false;
}
