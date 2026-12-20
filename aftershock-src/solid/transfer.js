import {environment} from './conditions.js';
import {Loads} from './refill.js';
// Reactions from the moving solver back into slabs which are still
// fixed. Loads are forces, never new material. Feed them into the same
// plate at the sum of the impulses and their first moment. After a body
// rests on two different supports, each retains only its own share.
export function bearsLoad(n){
 return !!n?.frame&&n.seat>0&&!n.loose&&
  (n.kind==='post'||n.kind==='slab'||n.kind==='beam'||n.kind==='capital');
}
export class Transfer{
 constructor(){
  this.bodies=new Set();this.loads=new Map();this.changed=new Set();
 }
 measure(b,n,p,x,z,t){
  if(b.kg<8||!bearsLoad(n))return;
  const q=b.print||(b.print={hits:new Loads(),tick:0});
  if(q.tick!==t){q.tick=t;q.hits.clear();this.bodies.add(b);}
  // A column channel acts at its foot. Contacts with a floor retain
  // their actual eccentricity within the supporting span.
  q.hits.add(n,p,n.kind==='post'?n.x:x,0,n.kind==='post'?n.z:z);
 }
 resolve(m,dt){
  if(!this.bodies.size&&!this.loads.size)return;
  for(const r of this.loads.values())r.p=r.px=r.pz=0;
  for(const b of this.bodies){
   // The striker may have split by the time this pass runs. Its
   // final impulse still reached the supporting floor. Consume it
   // once, even if a child has already taken the same body slot.
   const live=m.byID[b.id]===b;
   // A sleeper can change seats on its last active tick. Its last
   // frame contact then belongs to the old support set, even if the
   // new seat is stable. Never divide that reaction by the new load.
   const stale=live&&b.sleep?b.seatFrame>b.print.tick||!(b.fixedLoad>0):b.print.tick!==m.frame;
   if(!live||stale)this.bodies.delete(b);
   if(stale)continue;
   const hits=b.print.hits;
   let w=1/(Math.max(.00001,environment.book.gravity)*dt);
   if(live&&b.sleep){
    let total=b.fixedLoad;
    const {rows,n}=b.seats;
    for(let i=0;i<n;i++){
     const a=rows[i].on;if(m.byID[a.id]===a&&a.rooted&&a.depth<b.depth)total+=rows[i].force;
    }
    w=(b.kg+b.cargo)/Math.max(1e-8,total);
   }
   for(let j=0;j<hits.n;j++){
    const hit=hits.rows[j],n=hit.on;if(n.loose||n.failed)continue;
    let r=this.loads.get(n);
    if(!r){
     r={n,p:0,px:0,pz:0,kg:0,mx:0,mz:0,data:{x:0,z:0,kg:0}};
     this.loads.set(n,r);
    }
    const mass=hit.force*w;
    r.p+=mass;r.px+=mass*hit.x;r.pz+=mass*hit.z;
   }
  }
  for(const r of this.loads.values()){
   const {n}=r,f=n.frame;
   // Bearing pressures vary at contact frequency. A short, unit-area
   // response spreads an impact over the flexure of the receiving bay.
   const gain=.28;
   r.kg+=gain*(r.p-r.kg);r.mx+=gain*(r.px-r.mx);r.mz+=gain*(r.pz-r.mz);
   if(n.loose||n.failed||r.kg<.2&&r.p<.2){
    this.loads.delete(n);
    if(f.cargo.delete(n))this.changed.add(f);
    continue;
   }
   const q=r.data,x=r.mx/r.kg,z=r.mz/r.kg;
   if(Math.abs(r.kg-q.kg)<Math.max(.05,r.kg*.002)&&Math.abs(x-q.x)+Math.abs(z-q.z)<.005)continue;
   q.x=x;q.z=z;q.kg=r.kg;
   f.cargo.set(n,r);this.changed.add(f);
  }
  for(const f of this.changed){f.revision++;f.dirty=true;}
  this.changed.clear();
 }
}
