import {world,impulse} from './motion.js';
import {flexMast,bendStep,shoulder} from './bending.js';
import {mass} from './runs.js';
import {length,limit} from './matter.js';
// Sum each contact and its moment about the stud circle. Several small
// independent contacts on the same arm can overload one attachment.
export function loadStud(s,n,x,y,z,u,v,w,work){
 const p=n.pole;
 if(!p||n.loose||p.broken)return;
 let a=s.studs.get(n);
 if(!a){
  a={u:0,v:0,w:0,l:0,m:0,r:0,e:0};
  s.studs.set(n,a);
 }
 const X=x-p.x,Y=y-p.y,Z=z-p.z;
 a.u+=u;a.v+=v;a.w+=w;
 a.l+=Y*w-Z*v;a.m+=Z*u-X*w;a.r+=X*v-Y*u;a.e+=Math.max(0,work);
}
function freeMast(s,n,p,load,root){
 const fixed=[],shaft=[];
 let kg=0;
 for(const a of n.runs){
  if(root&&a[9]===21)fixed.push(a);
  else{shaft.push(a);kg+=mass(a);}
 }
 if(!shaft.length)return;
 p.broken=true;
 const sockets=n.data.cells;
 s.edit(n,fixed);s.fallen+=sockets-n.data.cells;s.detachedKg+=kg;
 const b=s.add([{runs:shaft,kind:'columnLight',seat:0,bay:-1}]);
 if(!b)return;
 const a=load,x=b.x-p.x,y=b.y-p.y,z=b.z-p.z;
 // Keep torque about the fixed shoe, including the lever arm of a
 // vertical hit on an overhanging lamp or on the side of the sign.
 const l=a.l-y*a.w+z*a.v,m=a.m-z*a.u+x*a.w,r=a.r-x*a.v+y*a.u;
 let u=b.xx*l+b.xy*m+b.xz*r,v=b.xy*l+b.yy*m+b.yz*r,w=b.xz*l+b.yz*m+b.zz*r;
 const energy=.5*((a.u*a.u+a.v*a.v+a.w*a.w)*b.inv+l*u+m*v+r*w);
 const f=Math.min(1,Math.sqrt(Math.max(0,Math.min(5300,a.e*.724))/Math.max(energy,.00001)));
 b.vx=a.u*b.inv*f;b.vy=a.v*b.inv*f;b.vz=a.w*b.inv*f;
 b.wx=u*f;b.wy=v*f;b.wz=w*f;
 if(root){b.bolts=n;s.pivots.push({b,p,n,stretch:0});}
 s.emit(3,p.x,p.y+.3,p.z,1.12,11);
 s.emit(7,p.x,p.y+.1,p.z,.176,11);
 return b;
}
export function inspectAnchors(s){
 for(const [n,a] of s.studs){
  const p=n.pole;
  if(!p||p.broken||n.loose)continue;
  const demand=Math.sqrt((a.l*a.l+a.r*a.r)/33856+a.m*a.m/19044+(a.u*a.u+a.w*a.w)/232324+a.v*a.v/1643524);
  // First bending yield, bolt shear and compression respectively.
  // A sideways hit above the bell can yield the thinner shaft without
  // pulling all four studs out. A heavy blow still shears the bolts.
  const h=shoulder(p)-p.y,tx=a.l-h*a.w,tz=a.r+h*a.u;
  if(demand<4.05&&a.u*a.u+a.w*a.w<482*482&&tx*tx+tz*tz>42*42&&a.e>1.3&&n.stamp===(p.primed||0)){
   if(flexMast(s,n,a))continue;
  }
  if(demand>1&&!p.broken)freeMast(s,n,p,a,true);
 }
 s.studs.clear();
 if(s.checkPoles){
  s.checkPoles=false;
  for(const n of s.poles){
   const p=n.pole;
   if(p.broken&&!p.flexing||n.loose)continue;
   let footing=0;
   for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
    if(s.field.at(p.x+i*.099,.144,p.z+j*.099)?.owner?.kind==='road')footing++;
   }
   if(footing<2)freeMast(s,n,p,{u:0,v:0,w:0,l:0,m:0,r:0,e:0},false);
  }
 }
}
// A yielding base is a point joint, not a rotation animation. Its
// remaining studs resist translation until pulled out. A passing slab
// can push it against a wall, lever the remaining studs out, or trap it.
export function anchors(s,dt){
 const pins=s.pivots;
 for(let j=pins.length-1;j>=0;j--){
  const pin=pins[j],{p,b,n}=pin;
  if(pin.h){if(!bendStep(s,pin,dt))pins.splice(j,1);continue;}
  if(s.moves.byID[b.id]!==b||b.sleep||n.loose||b.r[4]<.368){b.bolts=null;pins.splice(j,1);continue;}
  const q=world(b,p.x,p.y,p.z);
  const x=q[0]-b.x,y=q[1]-b.y,z=q[2]-b.z;
  const X=q[0]-p.x,Y=q[1]-p.y,Z=q[2]-p.z;
  const error=length(X,Y,Z);
  if(error>.102){b.bolts=null;pins.splice(j,1);continue;}
  const k=.32/dt,f=dt*35200;
  const ix=1/(b.inv+b.yy*z*z+b.zz*y*y-2*b.yz*y*z);
  const iy=1/(b.inv+b.xx*z*z+b.zz*x*x-2*b.xz*x*z);
  const iz=1/(b.inv+b.xx*y*y+b.yy*x*x-2*b.xy*x*y);
  let u=0,v=0,w=0;
  for(let pass=0;pass<3;pass++){
   const a=limit(u-(b.vx+b.wy*z-b.wz*y+k*X)*ix,-f,f);
   impulse(b,x,y,z,a-u,0,0);u=a;
   const c=limit(v-(b.vy+b.wz*x-b.wx*z+k*Y)*iy,-f,f);
   impulse(b,x,y,z,0,c-v,0);v=c;
   const d=limit(w-(b.vz+b.wx*y-b.wy*x+k*Z)*iz,-f,f);
   impulse(b,x,y,z,0,0,d-w);w=d;
  }
  const pull=length(u,v,w);
  if(pull>f*.89)pin.stretch+=dt;else pin.stretch=Math.max(0,pin.stretch-dt*.631);
  if(pin.stretch>.036){b.bolts=null;pins.splice(j,1);}
 }
}
export function breakFittings(s,b,h){
 if(h.speed<2.92||b.age<.122||b.bolts?.pole?.flexing)return;
 const pieces=new Map();
 for(const a of b.runs){
  const id=a[9]||22;
  let runs=pieces.get(id);
  if(!runs){runs=[];pieces.set(id,runs);}
  runs.push(a);
 }
 if(pieces.size<2)return;
 s.moves.remove(b);s.fractures++;
 for(const [id,runs] of pieces){
  if(id===24){
   const bezel=[],glass=[];
   for(const a of runs)(a[10]?glass:bezel).push(a);
   if(glass.length)s.chips.emit(glass,h.x,h.y,h.z,1.71,b.id+s.f,b,37);
   if(bezel.length)s.add([{runs:bezel,kind:'rubble'}],b);
  }else s.add([{runs,kind:'rubble'}],b);
 }
 s.emit(3,h.x,h.y,h.z,.892,54);
}

// The solid cut already handled a direct hit. Integrate the part of a
// pressure wave that runs over an intact tube outside the crater. A
// surviving wall or the far edge of a building screens the standard.
export function waveOnPoles(s,x,y,z,radius){
 const reach=radius*2.1,far=reach*reach;
 for(const n of s.poles){
  const p=n.pole;
  if(n.loose||p.broken||n.stamp!==(p.primed||0))continue;
  const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz;
  if(d2>=far||d2<.0001)continue;
  const half=Math.sqrt(far-d2);
  const low=Math.max(shoulder(p),y-half),high=Math.min(5.95,y+half);
  if(high<=low)continue;
  const h=(low+high)*.5,dy=h-y,span=Math.sqrt(d2+dy*dy);
  const exposure=(high-low)*(p.tube<60?.83:1)*(p.lights?1.28:1);
  const hit=98*exposure*(1-span/reach);
  if(hit*(h-p.y)<25)continue;
  const cover=s.field.ray(x,y,z,dx,dy,dz,1,false);
  if(cover&&cover.owner!==n)continue;
  const f=hit/span;
  loadStud(s,n,p.x,h,p.z,f*dx,f*dy,f*dz,hit*hit/(2*Math.max(8,n.data.kg*.27)));
 }
}
