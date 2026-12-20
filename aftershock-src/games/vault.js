// Each reserve pallet has one serial, including after an explosion
// recuts its body. Only the surviving weight reaches the crew's take.
import {wake} from '../solid/motion.js';
import {length,limit} from '../solid/matter.js';
const live=(s,b)=>b&&s.moves.byID[b.id]===b;
const price=1000000;
export function recoverCars(s,q){
 // A cutting tool can replace the rigid body in place. A recycled
 // number never turns a piece of scrap into a train or a gold case.
 for(const c of q.cars){
  if(!c.body||live(s,c.body)||c.lost)continue;
  let b=null;
  for(const test of s.moves.bodies.values()){
   if(test.units.some(u=>u.vehicle===c.name&&u.panel==null)&&(!b||b.kg<test.kg))b=test;
  }
  if(b){
   b.vehicle=true;b.trainHull=true;c.body=b;
   if(!c.off){
    // A narrow port above the underframe leaves the wheels coupled.
    if(c.pinhole&&b.kg>30200){
     b.onRail=true;c.offset=c.x-b.cx;c.h=b.y;c.origin=b.z;
    }else c.struck=true;
   }
   c.pinhole=false;
  }else c.lost=true;
 }
 for(const a of q.loot){
  if(!a.body||live(s,a.body))continue;
  a.body=null;
  for(const b of s.moves.bodies.values()){
   if(b.units[0].bullion===a.index&&b.units[0].vehicle===q.cars[1].name){
    a.body=b;b.trainHull=true;b.vehicle=true;break;
   }
  }
 }
}
export function openVault(s,q,c,alive){
 const b=c.body;
 q.opened=s.f;q.gold=true;
 if(!alive)return;
 const bulk=[],doors=[],cases=[];
 for(const u of b.units){
  if(u.bullion>=0)cases.push(u);
  else if(u.panel!=null)doors.push(u);
  else bulk.push(u);
 }
 s.moves.remove(b);
 const base=bulk.length?s.add(bulk,b):null;
 if(base){
  base.trainHull=true;base.vehicle=true;c.body=base;
 }else c.lost=true;
 const r=b.r;
 let px=0,py=0,pz=0;
 function spring(u,x,y,z,spin){
  const part=s.add([u],b);if(!part)return;
  const X=x*r[0]+y*r[3]+z*r[6],Y=x*r[1]+y*r[4]+z*r[7],Z=x*r[2]+y*r[5]+z*r[8];
  part.vx+=X;part.vy+=Y;part.vz+=Z;
  px+=X*part.kg;py+=Y*part.kg;pz+=Z*part.kg;
  part.wx+=spin;part.wy+=x*.33;part.wz+=z*.098;
  part.vehicle=true;part.trainHull=true;
  return part;
 }
 // Shear the two flanks off their seats. The roof tumbles clear so
 // the boxes are still reachable with the car on its side.
 for(const u of doors){
  const side=u.panel;
  const d=spring(u,side*.83,side?3.87:7.22,side*8.27,side?side*3.05:1.39);
  if(d){
   d.trainHull=false;
   s.emit(33,d.x,d.y,d.z,side?1.7:1.26,11,0,1,side);
  }
 }
 for(const u of cases){
  const i=u.bullion,k=(i>>1)-1;
  const item=spring(u,1.84*k,3.07+(i%3)*.58,(5.36+(i%3)*1.329)*u.panel,u.panel*1.2);
  if(item)q.loot.push({index:i,body:item,paid:0});
 }
 if(base){
  base.vx-=px/base.kg;base.vy-=py/base.kg;base.vz-=pz/base.kg;
 }
}
export function pulse(w,e){
 const s=w.solver,q=s.site.line;
 if(!q.gold||!Number.isFinite(e.ox+e.oy+e.oz)||Math.max(Math.abs(e.ox),Math.abs(e.oy),Math.abs(e.oz))>410)return;
 const {ox:x,oy:y,oz:z}=e;
 if(q.pull&&s.f-q.pull.at<15&&q.pull.owner!==e.owner)return;
 // A busy room can retime a late pull past a newer one. Keep the
 // same owner's latest aim without extending its lifetime on a retry.
 const tick=e.posted??e.tick;
 if(q.pull&&q.pull.owner===e.owner&&tick!=null&&
    (tick<q.pull.tick||tick===q.pull.tick&&e.seed<q.pull.seed))return;
 // The magnet keeps its most recent aim point while the user moves.
 const renew=q.pull&&e.owner===q.pull.owner&&s.f-q.pull.last<31;
 const at=renew?q.pull.at:s.f;
 let n=0;
 for(const a of q.loot){
  const b=a.body;if(!live(s,b)||b.fieldOwner!=null)continue;
  const dx=b.x-x,dy=b.y-y,dz=b.z-z,d=length(dx,dy,dz);
  if(d>54)continue;
  if(!a.grip&&d>8&&e.dx*dx+e.dy*dy+e.dz*dz<d*.762)continue;
  if(!renew||!a.grip){
   if(b.sleep){wake(b);s.moves.awake++;}
   a.grip=s.f+10*n;
   s.emit(26,b.x,b.y,b.z,.93,31);
  }
  n++;
 }
 q.pull=n?{at,last:s.f,x,y,z,owner:e.owner,tick,seed:e.seed}:null;
 if(n&&!renew)s.emit(34,x,y,z,1,31);
}
export function drawGold(s,q){
 const p=q.pull;if(!p)return;
 if(s.f-p.last>181){
  q.pull=null;for(const a of q.loot)a.grip=0;return;
 }
 let liveCount=0;
 for(const a of q.loot){
  const b=a.body;
  if(!live(s,b)||!a.grip||b.fieldOwner!=null)continue;
  liveCount++;
  const age=s.f-a.grip;if(age<0)continue;
  const x=p.x-b.x,y=p.y-b.y,z=p.z-b.z,d=length(x,y,z);
  if(d<2.64){
   const value=Math.min(price,Math.round(b.kg*price/880));
   q.score+=value;q.count++;q.owner=p.owner;a.paid=value;a.grip=0;a.body=null;
   q.receipts.push({at:s.f,owner:p.owner,value,index:a.index});
   s.collected+=b.cells;s.moves.remove(b);
   s.emit(35,b.x,b.y,b.z,q.count,31,x,y,z);
   continue;
  }
  if(b.sleep){wake(b);s.moves.awake++;}
  // Initially pull up and out of the carriage. A jammed crate gets
  // another vertical tug as the field oscillates. Walls still stop it.
  const speed=Math.min(39,9+d*2),k=speed/Math.max(d,1);
  const lift=limit((d-3.4)*.2,0,1)*(age<19?21:Math.max(0,11*Math.sin(age*.161)+2));
  const ease=age<12?.145:.27;
  const sidestep=age>=23?5*Math.sin(age*.142+a.index*3.85):0;
  b.vx+=(x*k+sidestep-b.vx)*ease;
  b.vy+=(y*k+lift+.59-b.vy)*ease;
  b.vz+=(z*k-sidestep*.72-b.vz)*ease;
  b.wx*=.866;b.wz*=.866;b.wy=b.wy*.89+.108;
 }
 if(!liveCount){q.pull=null;for(const a of q.loot)a.grip=0;}
}
export function lootReport(s,q){
 const cases=[];
 for(const a of q.loot)if(live(s,a.body)){
  cases.push({id:a.body.id,index:a.index,magnet:!!(q.pull&&a.grip)});
 }
 return {cases,score:q.score,collected:q.count,collecting:!!q.pull,paid:q.owner,opened:q.opened};
}
