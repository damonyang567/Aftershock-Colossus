// Moving air volumes between adjacent slabs. A floor is a set of
// communicating bays, with a pressure and an air velocity at each
// throat. A collapsing internal bay can discharge through another room
// or an open stair. Never prescribe which side of a building will vent.
import {world,local} from './motion.js';
import {aperture,egress,passage as well} from './airways.js';
import {S} from './runs.js';
import {limit} from './matter.js';
const speed2=343*343;
const passes=5,dt=1/(60*passes);
function section(walls,plane,axis,first,last,lo,hi){
 // Measure the free cross section at the shared plane. Sample at
 // several heights so doors, transoms and low fittings contribute.
 const k=2-axis,w=last-first,d=hi-lo;
 if(w<=0||d<=0)return 0;
 const mask=new Uint32Array(10),scale=32/w;
 for(const element of walls){
  const a=element.bounds;
  if(plane<a[axis]*S-.163||plane>a[axis+3]*S+.163)continue;
  for(const b of element.peek()){
   if(plane<b[axis]*S-.163||plane>b[axis+3]*S+.163)continue;
   const l=Math.max(0,Math.round((b[k]*S-first)*scale));
   const h=Math.min(32,Math.round((b[k+3]*S-first)*scale));
   if(l>=h)continue;
   const bit=(0xffffffff<<l)&(0xffffffff>>>(32-h));
   for(let j=0;j<10;j++){
    const y=lo+d*(j+.5)*.1;
    if(b[1]*S<=y&&b[4]*S>y)mask[j]|=bit;
   }
  }
 }
 let n=0;for(let q of mask)while(q){q&=q-1;n++;}
 return w*d*(1-n/320);
}
function passage(a,b,area,length,x,y,z,window=null){
 return {a,b,x,y,z,window,area,base:area,length,velocity:0,slot:null,dose:0,energy:0};
}
function roomDecks(f,ports){
 const all=[],links=[],vents=[],levels=[],walls=[];
 for(const n of f.nodes)if(n.kind==='wall'||n.kind==='stair'||n.kind==='post'){
  (walls[n.seat]||(walls[n.seat]=[])).push(n);
 }
 for(const n of f.nodes){
  if(n.kind!=='slab'||n.bay<0)continue;
  const l=n.seat-1;
  (levels[l]||(levels[l]=[]))[n.bay]=n;
 }
 const grid=levels.map(()=>[]);
 for(let l=0;l<levels.length;l++){
  const level=levels[l];
  if(!level)continue;
  for(const top of level){
   if(!top)continue;
   const b=top.bounds,base=levels[l-1]?.[top.bay];
   const x=(b[0]+b[3])*.5*S,z=(b[2]+b[5])*.5*S;
   // Take the tributary rectangle between post axes. Beam returns
   // overlap the column line, but the air on each side is distinct.
   const row=f.levels[l];let x0=-1e4,x1=1e4,z0=-1e4,z1=1e4;
   if(!row)continue;
   for(const p of row.posts){
    if(p.x<x)x0=Math.max(x0,p.x);else x1=Math.min(x1,p.x);
    if(p.z<z)z0=Math.max(z0,p.z);else z1=Math.min(z1,p.z);
   }
   if(x0===-1e4||z0===-1e4||x1===1e4||z1===1e4)continue;
   const w=x1-x0,d=z1-z0;
   const high=(b[4]-Math.min(19,b[4]-b[1]))*S;
   const low=base?base.bounds[4]*S:row.posts[0].low;
   const h=high-low;
   if(h<1.2||!w||!d)continue;
   const volume=w*d*h;
   const bay={top,base,x0,x1,z0,z1,w,d,high,low,h,volume,store:0,
    capacity:volume,head:0,prior:0,swept:0,push:0,pressure:0,leak:0,open:0,gone:false,
    x:(x0+x1)*.5,z:(z0+z1)*.5,y:(low+high)*.5};
   grid[l][top.bay]=bay;all.push(bay);
  }
 }
 if(all.length<4)return;
 for(const q of ports){
  const r=grid[q.fixed.seat]?.[q.head.bay];
  if(!r||r.top!==q.head||!q.edge)continue;
  const {x,y,z}=q.edge;
  const v=passage(r,null,0,Math.max(1.19,(q.wide?r.d:r.w)*.44),x,y,z,q);
  vents.push(v);q.room=r;
 }
 if(!vents.length)return;
 for(let l=0;l<grid.length;l++){
  const row=grid[l];if(!row)continue;
  for(const a of row){
   if(!a)continue;
   a.top.lintel=true;
   for(const b of row){
    if(!b||a===b)continue;
    let axis,mid,first,last,span;
    if(Math.abs(a.x1-b.x0)<.15){axis=0;mid=a.x1;first=Math.max(a.z0,b.z0);last=Math.min(a.z1,b.z1);span=(a.w+b.w)*.5;}
    else if(Math.abs(a.z1-b.z0)<.15){axis=2;mid=a.z1;first=Math.max(a.x0,b.x0);last=Math.min(a.x1,b.x1);span=(a.d+b.d)*.5;}
    else continue;
    if(last-first<.52)continue;
    const lo=Math.max(a.low,b.low),hi=Math.min(a.high,b.high);
    const area=section(walls[l]||[],mid,axis,first,last,lo,hi);
    if(area<.14)continue;
    links.push(passage(a,b,area*.684,span,axis===0?mid:(first+last)*.5,(lo+hi)*.5,axis===2?mid:(first+last)*.5));
   }
   // An unenclosed storey, such as an open lobby with no sashes,
   // exhausts directly into the outside, not up every stair.
   if(!ports.some(q=>q.fixed.seat===l)){
    // Only open edges of the perimeter can discharge into the street.
    // A central room still needs an actual route out.
    for(let axis=0;axis<3;axis+=2)for(const sign of [-1,1]){
     const mid=axis===0?(sign<0?a.x0:a.x1):(sign<0?a.z0:a.z1);
     const first=axis===0?a.z0:a.x0,last=axis===0?a.z1:a.x1;
     if(row.some(b=>b&&b!==a&&(axis===0?
      Math.abs((sign>0?b.x0:b.x1)-mid)<.14&&b.z0<last&&b.z1>first:
      Math.abs((sign>0?b.z0:b.z1)-mid)<.14&&b.x0<last&&b.x1>first)))continue;
     a.open+=section(walls[l]||[],mid+(sign*.45),axis,first,last,a.low,a.high);
    }
   }
  }
 }
 for(let l=0;l+1<grid.length;l++)for(const a of grid[l]||[]){
  if(!a)continue;
  const b=grid[l+1]?.[a.top.bay];
  if(!b)continue;
  const h=well(a.top);
  if(h)links.push(passage(a,b,h.area*.64,(a.h+b.h)*.5,h.x,h.y,h.z));
 }
 return {all,links,vents,warm:0,started:false,emitted:0,breath:0,lost:0,swept:0,peak:0,escaped:0};
}
export function connectRooms(frames,windows){
 const vents=new Map(),rooms=[];
 for(const q of windows)if(q.edge){
  const f=q.fixed.frame;
  if(!vents.has(f))vents.set(f,[]);
  vents.get(f).push(q);
 }
 for(const [f,q] of vents){
  const model=roomDecks(f,q);if(!model)continue;
  f.rooms=model;rooms.push(model);
 }
 return rooms;
}
function measure(a){
 const up=a.top.carrier,down=a.base?.carrier;
 a.push=0;
 if(a.gone)return;
 if(a.top.loose&&!up||a.base?.loose&&!down){a.gone=true;return;}
 let offset=0,covered=1;
 if(up!==down&&(up||down)){
  // The centre gives the area integral of the gap between two
  // inclined planes. Sample in the lower deck's own moving frame.
  let p=up?world(up,a.x,a.high,a.z):[a.x,a.high,a.z];
  if(down)p=local(down,...p);
  const u=Math.abs(a.x-p[0])/a.w,v=Math.abs(a.z-p[2])/a.d;
  offset=a.high-p[1];covered=Math.max(0,1-u)*Math.max(0,1-v);
  if(covered<.284||offset< -1.74||offset>=a.h+.36){a.gone=true;return;}
 }
 a.head=limit(offset,-.41*a.h,.96*a.h);
 a.push=(a.head-a.prior)*covered*a.w*a.d;
 a.prior=a.head;
 a.swept+=a.push;
 a.capacity=Math.max(.41*a.volume,(a.h-a.head)*a.w*a.d);
 const bypass=(1.-covered)*(a.w+a.d)*a.h;
 a.leak=.006*a.w*a.d+a.open+bypass;
}
function at(b,x,y,z){return b?world(b,x,y,z):[x,y,z];}
function free(link){
 const {a,b,x,y,z}=link;
 if(a.gone||b.gone){
  if(!a.gone)a.leak+=link.base;
  if(!b.gone)b.leak+=link.base;
  return 0;
 }
 let area=link.base*limit(1.-Math.max(a.head/a.h,b.head/b.h),0,1);
 const u=a.top.carrier,v=b.top.carrier;
 if(u!==v&&(u||v)){
  const p=at(u,x,y,z),q=at(v,x,y,z);
  const gap=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
  const fit=limit(1.-gap/(.71*a.h*b.h),0,1);
  const rupture=(1.-fit)*area;
  a.leak+=rupture;b.leak+=rupture;
  area*=fit;
 }
 return area;
}
function exchange(t){
 const a=t.a,b=t.b;
 if(t.area<=.0001){t.velocity=0;return;}
 const pressure=a.pressure-(b?b.pressure:0);
 // Integrate the mass of air along the passage. Pressure accelerates
 // it, and a turbulent loss opposing the velocity always removes
 // energy. Opposite signed fluxes preserve the total displaced volume.
 const k=dt/t.length;
 const u=t.velocity+k*pressure;
 const w=limit(u/(1+k*(10.+1.16*Math.abs(u))),-64,64);
 const q=t.area*w*dt;
 t.velocity=w;a.store-=q;
 if(b)b.store+=q;
 else if(q>0){t.dose+=q;t.energy+=q*w*w;}
 return q;
}
function vent(s,m,t){
 const d=t.dose;if(!d)return;
 const v=Math.sqrt(t.energy/d);
 if(s.f%3||d<.19&&s.f%6)return;
 t.dose=0;t.energy=0;
 const p=t.slot;
 if(!p||v<1.06||d<.046){m.escaped+=d;return;}
 const e=egress(t.window,p,Math.min(37,v),d);
 const q=s.emit(23,e.x,e.y,e.z,d,6,e.dx,e.dy,e.dz);
 if(!q){m.escaped+=d;return;}
 q.slot=e.slot;m.emitted+=d;
}
export function advanceRooms(s){
 for(const m of s.rooms){
  if(!m.warm){
   if(!m.started||!m.all.some(a=>!a.gone&&(a.top.carrier&&!a.top.carrier.sleep||a.base?.carrier&&!a.base.carrier.sleep)))continue;
   m.warm=90;
  }
  m.started=true;
  let moving=false;
  for(const a of m.all){
   measure(a);
   if(a.gone){
    if(a.store){m.lost+=a.store;a.store=0;}
    continue;
   }
   if(Math.abs(a.push)>.0006||a.top.carrier&&!a.top.carrier.sleep||a.base?.carrier&&!a.base.carrier.sleep)moving=true;
   m.swept+=a.push;
  }
  for(const e of m.links)e.area=free(e);
  for(const e of m.vents){
   const q=e.window;
   const p=e.slot=e.a.gone?null:aperture(q);
   e.area=p?p.span*p.height*.684:0;
   if(!p&&!e.a.gone&&q.fixed.loose&&!q.body)e.a.leak+=q.edge.span*q.edge.height;
  }
  for(let j=0;j<passes;j++){
   for(const a of m.all){
    if(a.gone)continue;
    a.store+=a.push/passes;
    a.pressure=limit(speed2*a.store/a.capacity,-12000,12000);
    m.peak=Math.max(m.peak,Math.abs(a.pressure));
    const relief=Math.min(Math.abs(a.store),a.leak*dt*Math.sqrt(2*Math.abs(a.pressure))*.63)*Math.sign(a.store);
    a.store-=relief;m.lost+=relief;
   }
   for(const e of m.links)exchange(e);
   for(const e of m.vents){
    const q=exchange(e);
    if(q)m.breath+=q;
   }
  }
  for(const e of m.vents)vent(s,m,e);
  if(moving)m.warm=90;else m.warm--;
 }
}
