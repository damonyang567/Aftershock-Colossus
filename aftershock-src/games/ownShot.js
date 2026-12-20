import {barrel,thrust} from '../solid/rocket.js';
import {roundMap} from './rounds.js';
// The shooter's own rocket leaves the tube on the display after the
// trigger. The room confirms it a few steps later, at the same muzzle,
// on the same course. Until then the course is already known: it is
// the shot's own, up to the surface under the sights. Travel it a
// little slower than the motor, so this rocket and the confirmed one
// are at the same point by the impact or by the end of the burn.
// Nothing here reaches the room, the solver or a replay.
export const list=[];
const meet=48,led=[],sooted=new Map();
// Ticks from the trigger to the room's copy, as the last shots had it.
let at=-1,epoch=-1,lag=9,map,landing;
function syncRound(s){
 // Fresh maps can share the same reset tick. Clear the old prediction
 // before recording a first launch, even if the clock has not advanced.
 const moved=map!==s.game||landing!==s.landingRoom;
 if(!moved&&epoch===s.resetTick)return;
 led.length=0;sooted.clear();epoch=s.resetTick;at=-1;
 if(moved){map=s.game;landing=s.landingRoom;lag=9;}
}
export function leave(s,a,seed,tip,aim){
 syncRound(s);
 const b={...barrel(a),age:0};
 let blocked=false,far=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 // The sights can clear a corner while the tube passes through it.
 // Follow the solver's shorter launch from the eye to that obstruction.
 if(aim){
  const x=b.x-a.ox,y=b.y-a.oy,z=b.z-a.oz,d=Math.hypot(x,y,z);
  const h=d>.001&&aim(a.ox,a.oy,a.oz,x/d,y/d,z/d,d);
  // Inside solid material only the confirmed hit has a direction.
  if(h&&h.d<=.001)return;
  if(h&&h.d<=d){
   b.x=a.ox;b.y=a.oy;b.z=a.oz;b.dx=x/d;b.dy=y/d;b.dz=z/d;
   far=h.d;tip=null;blocked=true;
  }
 }
 const path=[b.x,b.y,b.z];
 const ox=tip?tip.x-b.x:0,oy=tip?tip.y-b.y:0,oz=tip?tip.z-b.z:0;
 for(let gone=0;b.age<meet&&(gone<far||!b.age);){
  thrust(b);
  const d=Math.hypot(b.vx,b.vy,b.vz)/60,t=Math.min(1,Math.max(.02,(far-gone)/d))/60;
  b.x+=b.vx*t;b.y+=b.vy*t;b.z+=b.vz*t;gone+=d;b.age++;
  if(blocked&&gone>=far)path.push(a.ox+b.dx*far,a.oy+b.dy*far,a.oz+b.dz*far);
  else path.push(b.x,b.y,b.z);
 }
 const q={kind:0,owner:s.owner,seed,born:time.now*60,last:b.age,path,ox,oy,oz,age:0,rate:1,seen:false,room:null,x:0,y:0,z:0,vx:0,vy:0,vz:0};
 // On the first shot a long wait can leave the motor hanging
 // just short of the target. Keep some travel for the room's copy.
 if(s.company&&s.crewWait>15&&s.crewWait<=39&&!s.zombies&&!s.slow&&
    roundMap(s.game))q.wait=s.crewWait;
 along(q,0,q);led.push(q);
}
// The tube is drawn through a lens of its own. Leave from the mouth
// that is on the glass and join the bore line over the first metres.
export function along(q,age,out){
 const i=Math.min(q.last-1,Math.floor(age)),f=age-i,p=q.path,j=i*3;
 const side=Math.max(0,1-age/Math.min(q.last,14)),k=side*side;
 out.vx=(p[j+3]-p[j])*60;out.vy=(p[j+4]-p[j+1])*60;out.vz=(p[j+5]-p[j+2])*60;
 out.x=p[j]+out.vx*f/60+q.ox*k;out.y=p[j+1]+out.vy*f/60+q.oy*k;out.z=p[j+2]+out.vz*f/60+q.oz*k;
 return out;
}
// Every rocket to draw on this display: the room's, with the
// shooter's own in the place of its late copy. One list a display.
export function rockets(s){
 syncRound(s);
 if(at===time.now)return list;
 const dt=at<0?0:Math.min(.1,Math.max(0,time.now-at))*60;
 at=time.now;list.length=0;
 if(s.playing||s.syncing){led.length=0;sooted.clear();}
 for(const q of led)q.room=null;
 for(const b of s.rounds){
  const q=b.kind===0&&b.owner===s.owner?led.find(a=>a.seed===b.seed):null;
  if(q){q.seen=true;q.room=b;}else list.push(b);
 }
 for(let i=led.length-1;i>=0;i--){
  const q=led[i],since=at*60-q.born;
  if(q.room)lag+=(Math.max(0,Math.min(39,since-q.room.age))-lag)*.1;
  // An idle city has no running clock to read. Go by the usual delay.
  // Drop the extra delay once the agreed clock starts catching up.
  // A three-tick report cycle can vary by two without any recovery.
  if(q.wait>s.crewWait+2)q.wait=0;
  const delay=q.wait>lag?lag+(q.wait-lag)*Math.min(1,Math.max(0,(since-7)/6)):lag;
  const now=q.room?q.room.age:Math.min(0,since-delay);
  if(q.room?.foldAge!=null||now>=q.last||q.over||q.seen&&!q.room||since>lag+q.last+60){
   led.splice(i,1);if(q.room)list.push(q.room);
   continue;
  }
  const x=q.x,y=q.y,z=q.z;
  q.rate=Math.min(1,Math.max(0,(q.last-q.age)/(q.last-now)));
  q.age=Math.min(q.last,q.age+dt*q.rate);along(q,q.age,q);list.push(q);
  const p=Math.hypot(q.x-x,q.y-y,q.z-z);
  if(p>.001){
   // The smoke starts where this rocket was drawn, not at its copy.
   s.effects.push({k:15,x:q.x,y:q.y,z:q.z,p,m:q.age,dx:(q.x-x)/p,dy:(q.y-y)/p,dz:(q.z-z)/p,owner:q.owner,seed:q.seed,led:true});
   if(sooted.size>15&&!sooted.has(q.seed))sooted.delete(sooted.keys().next().value);
   sooted.set(q.seed,Math.ceil(q.age));
  }
 }
 // Add only after prediction. These flights already belong to the
 // survivor checkpoint and are never fed back to worker prediction.
 if(s.outbreakRounds?.length)list.push(...s.outbreakRounds);
 return list;
}
// The room's own step of a flight this page drew. Its last one ends
// the drawing too: a short flight can land between two displays.
export function smoked(e){
 if(e.led)return false;
 if(e.stop)for(const q of led)if(q.seed===e.seed)q.over=true;
 return e.m<=(sooted.get(e.seed)||0);
}
export function leading(seed){return led.some(q=>q.seed===seed);}
