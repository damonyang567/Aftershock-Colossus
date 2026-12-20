// Build a small set of bearing volumes for a piece of broken structure.
// A physical face runs across the concrete, steel mesh and finish. Internal
// boundaries between materials must not act as extra collision surfaces.
// A notch, downstand or shaft is located by a change in section area.
// Tools, rays and visible surfaces always use the unabridged runs.
import {bearingBand} from './deck.js';
import {S,count} from './runs.js';
import {plant,transparent} from './matter.js';
let bins=new Float64Array(2048);
// The spans of the body at hand, six numbers each. A section splits into
// two behind it, in the same order, so a tentative split makes no rows.
let bank=new Float64Array(6*2048),top=0;
function put(x,y,z,X,Y,Z){
 const k=top*6;
 if(k===bank.length){const wider=new Float64Array(k*2);wider.set(bank);bank=wider;}
 bank[k]=x;bank[k+1]=y;bank[k+2]=z;bank[k+3]=X;bank[k+4]=Y;bank[k+5]=Z;top++;
}
const regions=[];
const region=i=>regions[i]||(regions[i]={from:0,end:0,bounds:new Float64Array(6),mass:0,refined:0,fill:0,score:0});
function measure(q,from,end){
 // Size, lattice resolution and volume all use the same six endpoints.
 let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
 let mass=0,refined=0;
 for(let k=from*6,stop=end*6;k<stop;k+=6){
  const ax=bank[k],ay=bank[k+1],az=bank[k+2],ex=bank[k+3],ey=bank[k+4],ez=bank[k+5];
  if(ax<x)x=ax;if(ay<y)y=ay;if(az<z)z=az;
  if(ex>X)X=ex;if(ey>Y)Y=ey;if(ez>Z)Z=ez;
  mass+=(ex-ax)*(ey-ay)*(ez-az);
  if((ax*8|ex*8)&7)refined|=1;
  if((ay*8|ey*8)&7)refined|=2;
  if((az*8|ez*8)&7)refined|=4;
 }
 const t=q.bounds;t[0]=x;t[1]=y;t[2]=z;t[3]=X;t[4]=Y;t[5]=Z;
 const v=count(t);
 q.from=from;q.end=end;q.mass=mass;q.refined=refined;q.fill=mass/v;
 q.score=mass>1200&&mass<v*.878?mass*(1-mass/v):0;
 return q;
}
// Leaves the near half in the region it was given and the far one in 'far'.
function partition(part,far){
 const {from,end,bounds:b,mass:n}=part;
 // Maximise between-section variance on the three principal lattice axes.
 // On refined axes the interval histogram uses eighths. Express
 // both the cumulative and total volumes in the same units.
 let gain=0,axis=-1,where=0;
 for(let k=0;k<3;k++){
  const span=b[k+3]-b[k];if(span<6)continue;
  const scale=part.refined&(1<<k)?8:1,width=span*scale,total=n*scale;
  if(width>=bins.length)bins=new Float64Array(width+1);
  bins.fill(0,0,width+1);
  const u=(k+1)%3,v=(k+2)%3;
  for(let a=from*6,stop=end*6;a<stop;a+=6){
   const area=(bank[a+u+3]-bank[a+u])*(bank[a+v+3]-bank[a+v]);
   bins[(bank[a+k]-b[k])*scale]+=area;bins[(bank[a+k+3]-b[k])*scale]-=area;
  }
  let sum=0,level=0;
  for(let i=1;i<width;i++){
   level+=bins[i-1];sum+=level;
   if(!bins[i]||sum<total*.012||sum>total*.988)continue;
   const d=sum*width/total-i;
   const score=d*d/(i*(width-i));
   if(score>gain){axis=k;where=b[k]+i/scale;gain=score;}
  }
 }
 if(axis===-1||gain<.002)return false;
 const first=top;
 for(let a=from*6,stop=end*6;a<stop;a+=6)if(bank[a+axis]<where){
  put(bank[a],bank[a+1],bank[a+2],bank[a+3],bank[a+4],bank[a+5]);
  if(bank[a+axis+3]>where)bank[top*6-3+axis]=where;
 }
 const middle=top;
 for(let a=from*6,stop=end*6;a<stop;a+=6)if(bank[a+axis+3]>where||bank[a+axis]>=where){
  put(bank[a],bank[a+1],bank[a+2],bank[a+3],bank[a+4],bank[a+5]);
  if(bank[a+axis]<where)bank[top*6-6+axis]=where;
 }
 measure(part,first,middle);measure(far,middle,top);
 return true;
}
function fit(b,p,slot){
 const {bounds:t,mass,from,end,fill}=p;
 const c=[0,0,0],h=[0,0,0];
 // Accumulate the three moments together, preserving each axis's
 // summation order. Solid regions use their exact closed form below.
 let x=0,y=0,z=0,xx=0,yy=0,zz=0;
 if(fill<.995)for(let k=from*6,stop=end*6;k<stop;k+=6){
  const l=bank[k],n=bank[k+1],w=bank[k+2],dx=bank[k+3]-l,dy=bank[k+4]-n,dz=bank[k+5]-w,m=dx*dy*dz;
  const ax=l-t[0]+.5*dx,ay=n-t[1]+.5*dy,az=w-t[2]+.5*dz;
  x+=m*ax;xx+=m*(ax*ax+dx*dx/12);
  y+=m*ay;yy+=m*(ay*ay+dy*dy/12);
  z+=m*az;zz+=m*(az*az+dz*dz/12);
 }
 for(let j=0;j<3;j++){
  const l=t[j],u=t[j+3],d=u-l;
  const a=fill<.995?(j===0?x:j===1?y:z)/mass:d*.5;
  const aa=fill<.995?(j===0?xx:j===1?yy:zz)/mass:d*d/3;
  // Fit the equivalent solid to this interval's second moment. An
  // exposed bar or a stray tooth on a crack cannot hold up the body.
  const half=Math.min(d*.5,Math.sqrt(Math.max(.25,3*(aa-a*a))));
  h[j]=half;
  c[j]=l+Math.max(half,Math.min(d-half,a));
 }
 // A bounded shrink for diffuse fracture edges. Avoid eroding the
 // thickness of a thin, unbroken sheet at the edge of a diagonal cut.
 const ratio=mass/(8*h[0]*h[1]*h[2]);
 if(ratio<.87){
  const k=h[0]<h[1]&&h[0]<h[2]?0:h[1]<h[2]?1:2;
  const f=Math.max(.49,Math.sqrt(ratio/.87));
  for(let j=0;j<3;j++)if(j!==k)h[j]*=f;
 }
 return {b,slot,rank:0,cap:null,u:c[0]*S-b.cx,v:c[1]*S-b.cy,w:c[2]*S-b.cz,
  h:new Float64Array([h[0]*S,h[1]*S,h[2]*S]),mass,fill,
  fast:false,ox:0,oy:0,oz:0,x:0,y:0,z:0,x0:0,y0:0,z0:0,x1:0,y1:0,z1:0};
}
// Of the spans that stand in the bank, which is free again after it.
function shapes(b,limit,atoms){
 measure(region(0),0,top);
 let size=1;
 while(size<limit){
  let best=0,cut=-1;
  for(let i=0;i<size;i++)if(regions[i].score>best){best=regions[i].score;cut=i;}
  if(cut<0)break;
  if(partition(regions[cut],region(size)))size++;
  else regions[cut].score=0;
 }
 for(let i=0;i<size;i++){
  if(regions[i].mass<180&&size>1)continue;
  atoms.push(fit(b,regions[i],atoms.length));
 }
 top=0;
 // One whole tower must not keep its storage for the round.
 if(bank.length>6*32768)bank=new Float64Array(6*2048);
}
function load(runs){
 top=0;
 for(let i=0;i<runs.length;i++){const a=runs[i];put(a[0],a[1],a[2],a[3],a[4],a[5]);}
}
// A room's exterior box contains mostly air. Collide each floor, post
// and deep beam separately as it rotates. Preserve clearance for the
// lift shaft and a real breach in the floor. Neighbouring steel and
// concrete laminae share one bearing face, including at a cut edge.
function structural(b){
 const volumes=[];
 for(const n of b.units){
  if(n.kind==='post'||n.kind==='stub'||n.kind==='capital'||n.kind==='beam'){
   const first=volumes.length;
   load(n.runs);shapes(b,n.runs.length<2?1:3,volumes);
   if(n.pier)for(let i=first;i<volumes.length;i++)volumes[i].cap=n.pier;
  }else if(n.kind==='slab'){
   const all=n.runs,profile=bearingBand(all);
   if(!profile)continue;
   const cap=profile.y+profile.lo;
   top=0;
   for(const a of all)if(a[4]>cap||a[1]>=cap)put(a[0],a[1]>=cap?a[1]:cap,a[2],a[3],a[4],a[5]);
   if(top)shapes(b,5,volumes);
   // Downstands carry the first reactions at a sloping impact.
   for(const a of all)if(a[1]<cap){
    if(a[4]<=cap){if(a[4]-a[1]>=20&&a[6]===6)put(a[0],a[1],a[2],a[3],a[4],a[5]);}
    else if(cap-a[1]>=20)put(a[0],a[1],a[2],a[3],cap,a[5]);
   }
   const beams=top;
   if(beams>6)shapes(b,6,volumes);
   else for(let i=0;i<beams;i++){
    const beam=measure(region(0),i,i+1);
    if(count(beam.bounds)>=4200)volumes.push(fit(b,beam,volumes.length));
   }
  }
 }
 return volumes.length?volumes:null;
}

// The fitted local centre and half lengths belong to this list for
// its whole life. A cut constructs another list. Never cache an active
// seat, which can be reassigned while the centre and sizes stay fixed.
export const shapeKey=Symbol('bearing shape');
let serial=0;
function ready(list){
 if(list&&serial<4294967295&&!list.some(a=>a.cap))list[shapeKey]=++serial;
 return list;
}
export function domains(b){
 if(b.stack)return ready(structural(b));
 if(b.vehicle||b.bolts||b.fixings||b.kg<36||b.units.length!==1)return null;
 const n=b.units[0];
 if(n.vessel||n.window||!['plate','slab','beam','rubble','post','stub'].includes(n.kind))return null;
 top=0;
 for(const a of b.runs)if(!plant(a[6])&&!transparent(a[6]))put(a[0],a[1],a[2],a[3],a[4],a[5]);
 if(!top)return null;
 const atoms=[];
 shapes(b,b.kg>4000?6:b.kg>800?4:b.kg>180?3:2,atoms);
 return atoms.length?ready(atoms):null;
}
export function poseDomains(b,all){
 const r=b.r;
 for(const a of b.parts){
  const h=a.h,x=h[0],y=h[1],z=h[2];
  const dx=Math.abs(r[0])*x+Math.abs(r[3])*y+Math.abs(r[6])*z;
  const dy=Math.abs(r[1])*x+Math.abs(r[4])*y+Math.abs(r[7])*z;
  const dz=Math.abs(r[2])*x+Math.abs(r[5])*y+Math.abs(r[8])*z;
  a.x=b.x+r[0]*a.u+r[3]*a.v+r[6]*a.w;
  a.y=b.y+r[1]*a.u+r[4]*a.v+r[7]*a.w;
  a.z=b.z+r[2]*a.u+r[5]*a.v+r[8]*a.w;
  a.x0=a.x-dx;a.x1=a.x+dx;a.y0=a.y-dy;a.y1=a.y+dy;a.z0=a.z-dz;a.z1=a.z+dz;
  a.fast=false;a.ox=a.x;a.oy=a.y;a.oz=a.z;
  if(b.tracked&&!b.sleep){
   const q=b.old;
   a.ox=b.prevX+q[0]*a.u+q[3]*a.v+q[6]*a.w;
   a.oy=b.prevY+q[1]*a.u+q[4]*a.v+q[7]*a.w;
   a.oz=b.prevZ+q[2]*a.u+q[5]*a.v+q[8]*a.w;
   const motion=Math.max(Math.abs(a.ox-a.x),Math.abs(a.oy-a.y),Math.abs(a.oz-a.z));
   if(motion>.61*Math.min(x,y,z)){
    a.fast=true;
    const sx=Math.abs(q[0])*x+Math.abs(q[3])*y+Math.abs(q[6])*z;
    const sy=Math.abs(q[1])*x+Math.abs(q[4])*y+Math.abs(q[7])*z;
    const sz=Math.abs(q[2])*x+Math.abs(q[5])*y+Math.abs(q[8])*z;
    a.x0=Math.min(a.x0,a.ox-sx);a.x1=Math.max(a.x1,a.ox+sx);
    a.y0=Math.min(a.y0,a.oy-sy);a.y1=Math.max(a.y1,a.oy+sy);
    a.z0=Math.min(a.z0,a.oz-sz);a.z1=Math.max(a.z1,a.oz+sz);
   }
  }
  if(all)all.push(a);
 }
}
