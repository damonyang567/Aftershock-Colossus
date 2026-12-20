// One physical prize, one pickup, and one crew. The mission can join the
// shared command history at any turn, including after a partial collapse.
import {vaultArt,vaultRoom,vaultDesk,vaultSite} from './strongbox.js';
import {recoveryTruck} from './recovery.js';
import {dockCables} from './cables.js';
import {U} from '../solid/runs.js';
import {length,limit} from '../solid/matter.js';
import {wake,local,world,rhs,impulse} from '../solid/motion.js';
import {scorch} from '../solid/wear.js';

const trim=n=>Math.round(n*100)/100;
const intact=j=>j.phase!=='won'&&j.phase!=='lost';
const PAY=1800000;
function alarm(j,w){
 if(!j.alarm){j.alarm=true;j.opened=w.tick;}
}
// A reinforced shell sends the strike into the mass of the whole safe.
// A split lock exposes the contents to the ordinary fracture path again.
function shell(w,j){
 function dent(s,b,p,work){
  if(!intact(j))return false;
  if(work<.15)return true;
  alarm(j,w);
  if(j.lastBlow===s.f&&work<3)return true;
  j.lastBlow=s.f;j.lastLoss=trim(work);
  j.condition=Math.max(0,j.condition-work);
  const q=local(b,p[0],p[1],p[2]);
  if(work>1.2){
   scorch(b.runs,q[0],q[1],q[2],Math.min(.64,.11+work*.015));
   s.moves.edits.set(b.id,b);
  }
  s.emit(3,p[0],p[1],p[2],Math.min(2.4,.27+work*.099),11);
  if(j.condition>0)return true;
  b.armour=null;j.phase='lost';j.reason='lock';j.finish=w.tick;
  return false;
 }
 return {
  strike(s,b,h){
   const relative=h.speed*Math.sqrt(Math.min(1,4/(1+b.kg/(h.other??Infinity))));
   return dent(s,b,[h.x,h.y,h.z],Math.min(35,Math.max(0,relative-5.4)**2*.092));
  },
  breach(s,b,p,radius,mode,line){
   const d=length(b.x-p[0],b.y-p[1],b.z-p[2]);
   // The broad phase has already kept only projectiles near this body.
   const reach=radius+(line?line.depth:0);
   const falloff=Math.min(1,Math.max(0,1-Math.max(0,d-.94)/Math.max(.01,reach)));
   const work=(line?4.6:mode===1?2.7:mode===4?1.8:Math.min(33,4.7+radius*9.5))*falloff;
   return dent(s,b,p,work);
  }
 };
}
function stock(s,kind,runs,opt){
 const n=s.admit(kind,runs,null,0,opt);s.built+=n.data.cells;return n;
}
export function openJob(w,e){
 const a=w.state,s=w.solver;
 if(a.job)return;
 const d=s.nodes.find(vaultDesk);
 const original=d&&!d.loose&&!d.stamp&&d.frame?.name===vaultSite.frame;
 const truck=recoveryTruck(),art=vaultArt();
 // After the guest suite is gone the job becomes a wreck recovery.
 // Release from above the original floor, with the same physical case.
 const broken=!original;
 if(broken){
  const h=Math.round(4.5*U);
  for(const r of art){r[1]+=h;r[4]+=h;}
 }
 const unit={kind:'safe',runs:art,object:'Meridian safe',bay:-1,seat:0};
 if(s.moves.bodies.size>=8190)return;
 const b=s.add([unit]);
 if(!b)return;
 s.built+=b.cells;
 b.strongbox=true;
 if(original){
  // Exchange the desk for the wall of the strongroom in that bay.
  // The room remains carried by the floor and goes down with it.
  const room=vaultRoom();
  s.collected+=d.data.cells;s.edit(d,room);s.built+=d.data.cells;
  d.tag='Meridian vault';d.frame.dirty=true;
 }
 const car=stock(s,'recovery',truck.runs,{tag:'Recovery truck',pinned:true});
 car.recovery=true;
 const j=a.job={serial:e.seed||1,owner:e.owner,safe:b,truck:car,phase:broken?'escape':'breach',
  condition:100,score:0,alarm:false,started:w.tick,opened:-1,finish:-1,lastBlow:-500,lastLoss:0,
  base:s.detachedKg,x:b.x,y:b.y,z:b.z,first:[b.x,b.y,b.z],pickup:truck.pickup,centre:truck.pickup,deckStamp:car.stamp,bed:truck.bed,ramp:truck.ramp,
  blink:truck.blink,ready:0,progress:0,caught:false,held:false,speed:0,fall:0,reason:'',broken,penalty:0};
 b.armour=shell(w,j);
 if(broken)alarm(j,w);
}
// The loading drum catches a case on the ramp. Apply acceleration and
// damping through the ordinary solver. A wall or wreck can still block it.
function footOf(b){
 // The low corner of a rotated bounding box can sit in empty space.
 // Scan the steel itself only inside the truck's collection volume.
 const r=b.r,u=r[1],v=r[4],w=r[7],i=u<0?3:0,k=v<0?4:1,l=w<0?5:2;
 let bottom=Infinity;
 for(const a of b.runs){
  const q=a[i]*u+a[k]*v+a[l]*w;
  if(q<bottom)bottom=q;
 }
 return b.y+bottom/U-b.cx*u-b.cy*v-b.cz*w;
}
// The thin flatbed can pass completely between two probes on a
// tumbling safe. Choose the extremal point of the solid, including
// the handwheel, and solve its unilateral contact against the real
// steel under it. The ramp is a different surface, with its own rise.
function deckContact(s,j,b){
 const [X,Y,Z]=j.pickup,bed=j.bed;
 if(Math.abs(b.x-j.centre[0])>1.88||b.z<bed[2]-1.05||b.z>bed[5]+1.04||b.y>3||b.y<.28)return null;
 const r=b.r,u=r[1],v=r[4],w=r[7],i=u<0?3:0,k=v<0?4:1,l=w<0?5:2;
 const atX=b.x-r[0]*b.cx-r[3]*b.cy-r[6]*b.cz;
 const atY=b.y-u*b.cx-v*b.cy-w*b.cz;
 const atZ=b.z-r[2]*b.cx-r[5]*b.cy-r[8]*b.cz;
 let low=Y+.09,px=0,pz=0,found=false;
 for(const a of b.runs){
  const A=a[i]/U,B=a[k]/U,C=a[l]/U;
  const y=atY+u*A+v*B+w*C;
  if(y>=low)continue;
  const x=atX+r[0]*A+r[3]*B+r[6]*C,z=atZ+r[2]*A+r[5]*B+r[8]*C;
  if(x<bed[0]||x>=bed[3]||z<bed[2]||z>=bed[5])continue;
  if(s.field.at(x,Y-.016,z)?.owner!==j.truck)continue;
  low=y;px=x;pz=z;found=true;
 }
 if(!found)return null;
 const penetration=Y-low;
 if(penetration>.002){
  // Resolve penetration like a normal constraint, without feeding
  // positional error back into the kinetic energy of the case.
  const x=px-b.x,y=low-b.y,z=pz-b.z;
  const normal=b.vy+b.wz*x-b.wx*z;
  if(normal<0){
   const rel=rhs(b,x,y,z,0,1,0);
   if(rel>0)impulse(b,x,y,z,0,-normal*(normal< -4?1.06:1)/rel,0);
  }
  b.y+=Math.min(.22,penetration-.001);
  b.asleepPose=false;
  if(b.sleep){wake(b);s.moves.awake++;}
 }
 return low+Math.max(0,Math.min(.22,penetration-.001));
}
// Only resurvey the receiver when a cutter changes the truck itself.
// A crater in the middle moves the winch target to the nearest usable
// patch of deck. Neither the cab nor a surviving wheel can take delivery.
function receiver(s,j){
 const t=j.truck;
 if(t.loose||!t.runs.length)return false;
 if(j.deckStamp===t.stamp)return true;
 j.deckStamp=t.stamp;
 const [x,y,z]=j.centre;
 let best=Infinity,landing=null;
 for(let i=-6;i<=6;i++)for(let k=-10;k<=10;k++){
  const d=i*i+k*k;
  if(d>=best)continue;
  const px=x+i*.15,pz=z+k*.15;
  if(s.field.at(px,y-.016,pz)?.owner!==t)continue;
  let support=0;
  for(const ox of [-.19,.19])for(const oz of [-.19,.19])
   if(s.field.at(px+ox,y-.016,pz+oz)?.owner===t)support++;
  if(support<2)continue;
  best=d;landing=[px,y,pz];
 }
 if(!landing)return false;
 j.pickup=landing;
 return true;
}
function recover(s,j,b,support){
 const [X,Y,Z]=j.pickup,ramp=j.ramp,bed=j.bed;
 const dx=X-b.x,dz=Z-b.z;
 if(!j.caught&&(Math.abs(dx)>2.3||b.z<ramp[2]-1.4||b.z>bed[5]+1.1||b.y>6.2))return;
 const foot=support??footOf(b);
 const over=b.x>bed[0]-.18&&b.x<bed[3]+.18&&b.z>bed[2]-.26&&b.z<bed[5]+.17;
 const onRamp=Math.abs(dx)<1.36&&b.z>ramp[2]-.68&&b.z<bed[2]+.09;
 if(j.held||b.z<ramp[2]-1.2||b.z>bed[5]+.84||Math.abs(dx)>2.25||foot>2.86||foot<-.85){
  j.caught=false;j.ready=0;j.progress=0;return;
 }
 if((onRamp||over)&&foot<1.54&&j.speed<17.5)j.caught=true;
 if(!j.caught)return;
 const load=over&&Math.abs(dx)<1.04&&Math.abs(dz)<1.63&&support!==null&&foot>Y-.042&&foot<Y+.088;
 if(load&&j.speed<1.16){
  // A target marker by itself is never a receiving surface. Require
  // a surviving piece of the real metal deck under the case.
  const q=s.field.at(b.x,Y-.016,b.z);
  if(q?.owner===j.truck)j.ready++;
  else j.ready=0;
 }else j.ready=Math.max(0,j.ready-2);
 j.progress=Math.min(1,j.ready/24);
 if(b.sleep&&load&&j.ready)return;
 if(b.sleep){wake(b);s.moves.awake++;}
 const scale=over?1:Math.min(1,Math.max(.12,(b.z-ramp[2]+.42)/(ramp[5]-ramp[2])));
 const rise=Y*scale+(over?.015:.155)-foot;
 const force=(v,d)=>limit(d*25-v*8,-32,32)/60;
 b.vx+=force(b.vx,dx);b.vz+=force(b.vz,dz);
 b.vy+=limit(rise*57-b.vy*9+(over&&rise<.044?0:9.81),-18,33)/60;
 const damp=over?.935:.975;
 b.wx*=damp;b.wy*=damp;b.wz*=damp;
}
export function jobStep(w){
 const j=w.state.job;if(!j||j.phase==='lost')return;
 const s=w.solver,b=j.safe;
 if(j.phase==='won'){
  if(!b.sleep&&s.moves.byID[b.id]===b&&!j.truck.loose&&b.fieldOwner==null)deckContact(s,j,b);
  return;
 }
 const truckOK=receiver(s,j);
 if(s.moves.byID[b.id]!==b||b.y< -8||!truckOK){
  j.phase='lost';j.reason=truckOK?'buried':'truck';j.finish=w.tick;
  j.caught=false;j.progress=0;return;
 }
 const support=b.fieldOwner==null?deckContact(s,j,b):null;
 const at=j.first;
 j.x=b.x;j.y=b.y;j.z=b.z;j.speed=length(b.vx,b.vy,b.vz);
 j.held=b.fieldOwner!=null;
 const moved=length(b.x-at[0],b.y-at[1],b.z-at[2]);
 j.fall=Math.max(j.fall,at[1]-b.y);
 if(moved>.19||j.held||j.speed>2.72)alarm(j,w);
 if(j.alarm||moved>.52)j.phase='escape';
 recover(s,j,b,support);
 if(j.caught){
  j.phase='loading';
  // Only unhook once the load is over the receiving surface. Let
  // the steel guides centre it while it settles under gravity.
  if(b.z>=j.bed[2]-.12&&Math.abs(b.x-j.pickup[0])<1.14&&j.speed<10)dockCables(w,b,j.truck);
 }
 j.penalty=Math.min(340000,Math.floor(Math.max(0,s.detachedKg-j.base-6000)/100)*30);
 if(j.progress>=1){
  j.phase='won';j.finish=w.tick;
  // Fast getaway is a bonus. There is no expiry and no hard time limit.
  const seconds=Math.max(0,(j.finish-(j.opened>=0?j.opened:j.started))/60);
  j.bonus=Math.max(0,Math.round((75-seconds)*30)*100);
  j.score=Math.max(50000,Math.round((PAY*(.3+.007*j.condition)+j.bonus-j.penalty)/100)*100);
 }
}
export function jobBusy(w){
 const j=w.state.job;
 return !!j&&intact(j)&&j.caught;
}
export function jobStatus(w){
 const j=w.state.job;if(!j)return null;
 const b=j.safe;
 const at=world(b,...vaultSite.aim);
 const blink=j.truck.loose?[]:j.truck.stamp?j.blink.filter(p=>w.solver.field.at(...p)?.owner===j.truck):j.blink;
 return {phase:j.phase,serial:j.serial,owner:j.owner,id:b.id,kg:Math.round(b.kg),
  x:j.x,y:j.y,z:j.z,speed:trim(j.speed),alarm:j.alarm,broken:j.broken,
  aim:j.broken?[b.x,b.y,b.z]:at,breach:vaultSite.breach.slice(),pickup:j.pickup.slice(),
  blink,held:j.held,progress:j.progress,fall:trim(j.fall),lastBlow:j.lastBlow,
  age:Math.max(0,(j.finish>=0?j.finish:w.tick)-j.started),reason:j.reason,
  condition:Math.ceil(j.condition),penalty:j.penalty,score:j.score,bonus:j.bonus||0};
}
