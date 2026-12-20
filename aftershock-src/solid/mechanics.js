import {Shape} from './part.js';
import {Refill,Loads} from './refill.js';
import {world,wake,impulse,rhs} from './motion.js';
import {contactEngine,maxVolumes,maxCompounds} from './contactRows.js';
import {environment} from './conditions.js';
import {footprint as rollingPatch,follow,roadSpan} from './silhouette.js';
import {balancedLoad,travelled,rebalance} from './equilibrium.js';
import {settleStack} from './settling.js';
import {prime,storeReaction} from './persistence.js';
import {domains,poseDomains} from './domains.js';
import {manifold,order as sortSweep} from './manifold.js';
import {project} from './projection.js';
import {inertia,tensor,axes,spin,drag} from './spin.js';
import {spend} from './folding.js';
// Dynamic compounds retain the lattice cells and the connections between
// members. Angles never enter the voxel data. A subsequent tool strike is
// taken back through the rigid transform to cut the same solid.
import {sustained,burden} from './crushing.js';
import {properties,rayBox,S,U,count} from './runs.js';
import {limit,length,hash,transparent,plant} from './matter.js';
import {carry} from './contents.js';
import {CompoundIndex} from './compound.js';
const EPS=.00001;
export function orient(b){
 b.asleepPose=false;
 axes(b);
 tensor(b);
}
export function pose(b,a,o){
 const r=b.r,x=b.cx,y=b.cy,z=b.cz;
 a[o]=r[0];a[o+1]=r[1];a[o+2]=r[2];
 a[o+4]=r[3];a[o+5]=r[4];a[o+6]=r[5];
 a[o+8]=r[6];a[o+9]=r[7];a[o+10]=r[8];
 a[o+12]=b.x-r[0]*x-r[3]*y-r[6]*z;
 a[o+13]=b.y-r[1]*x-r[4]*y-r[7]*z;
 a[o+14]=b.z-r[2]*x-r[5]*y-r[8]*z;
 a[o+15]=1;
}
export function inherit(b,a){
 const p=world(a,b.cx,b.cy,b.cz);b.x=p[0];b.y=p[1];b.z=p[2];
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
 b.vx=a.vx+a.wy*z-a.wz*y;b.vy=a.vy+a.wz*x-a.wx*z;b.vz=a.vz+a.wx*y-a.wy*x;
 b.wx=a.wx;b.wy=a.wy;b.wz=a.wz;
 b.qx=a.qx;b.qy=a.qy;b.qz=a.qz;b.qw=a.qw;
 b.generation=a.generation+1;
}
// Select the few largest spans actually touched by the support probes.
// Equal volumes follow the input order. The queue holds rest-frame
// indices only, so material and fracture ordering are unchanged.
let spanIDs=new Uint32Array(128),volume=new Float64Array(128);
function sift(i,n,x){
 const v=volume[x];
 while(true){
  let j=(i<<1)+1;
  if(j>=n)break;
  let k=spanIDs[j];
  if(j+1<n){
   const l=spanIDs[j+1];
   if(volume[l]>volume[k]||volume[l]===volume[k]&&l<k){j++;k=l;}
  }
  if(v>volume[k]||v===volume[k]&&x<k)break;
  spanIDs[i]=k;i=j;
 }
 spanIDs[i]=x;
}
function rankSpans(runs,low){
 const n=runs.length;
 if(spanIDs.length<n){spanIDs=new Uint32Array(n*2);volume=new Float64Array(n*2);}
 let k=0;
 for(let i=0;i<n;i++){
  const a=runs[i];
  if(low!==null&&a[1]>=low)continue;
  spanIDs[k++]=i;volume[i]=(a[3]-a[0])*(a[4]-a[1])*(a[5]-a[2]);
 }
 for(let i=(k>>1)-1;i>=0;i--)sift(i,k,spanIDs[i]);
 return k;
}
function nextSpan(runs,n){
 const p=runs[spanIDs[0]];
 sift(0,n-1,spanIDs[n-1]);
 return p;
}
// Temporary support directions are consumed inside one call to probes.
// The body keeps its own positions and contact flags.
const supportIDs=new Int32Array(26),supportFaces=new Int8Array(26),supportHigh=new Float64Array(26);
function probes(b){
 const runs=b.runs;
 // Reserve the highest density for a connected frame. A liberated
 // plate needs corner and edge coverage, not a grid of probes against
 // every strip of reinforcement embedded inside its face.
 const sheet=b.units.length===1&&b.units[0].kind==='plate';
 const cap=b.frameKg>2e6?(sheet?22:b.kg>60000?98:b.kg>18000?26:b.kg>5000?18:12):sheet?28:b.kg>35000?216:b.kg>12500?80:b.kg>5000?48:b.kg>500?22:b.kg>32?14:10;
 const q=[],corners=cap>28?new Set():null,small=corners?null:[];
 function point(a,i){
  const x=a[i&1?3:0],y=a[i&2?4:1],z=a[i&4?5:2],k=x+65536*z+4294967296*y;
  if(corners){if(corners.has(k))return;corners.add(k);}
  else{if(small.includes(k))return;small.push(k);}
  q.push((x+(i&1?-.08:.08))*S-b.cx,(y+(i&2?-.08:.08))*S-b.cy,(z+(i&4?-.08:.08))*S-b.cz);
 }
 let size=rankSpans(runs,null);
 // Prioritise the actual lower envelope. For a floor, a support may fit
 // between its corner samples; include a regular grid under long spans.
 while(size&&q.length<cap*1.5){
  const a=nextSpan(runs,size--);if(plant(a[6])&&runs.length>4)continue;
  for(let j=0;j<8;j++)point(a,j);
 }
 if(runs.length>1){
  const ids=supportIDs,faces=supportFaces,hi=supportHigh.fill(-1e20);
  const stride=Math.max(1,Math.floor(runs.length/2400));
  for(let n=0;n<runs.length;n+=stride){
   // A box supports a direction at the corresponding signed
   // extreme of each interval. Reuse the three X support values
   // across the nine rows in the YZ plane (ties keep the first run).
   const a=runs[n],lo=-a[0],hiX=a[3];let j=0;
   for(let z=-1;z<=1;z++){
    const hz=z<0?-a[2]:z>0?a[5]:0;
    for(let y=-1;y<=1;y++){
     const h=hz+(y<0?-a[1]:y>0?a[4]:0),f=2*(y>0)+4*(z>0);
     if(lo+h>hi[j]){hi[j]=lo+h;ids[j]=n;faces[j]=f;}j++;
     if(y||z){if(h>hi[j]){hi[j]=h;ids[j]=n;faces[j]=f;}j++;}
     if(hiX+h>hi[j]){hi[j]=hiX+h;ids[j]=n;faces[j]=f+1;}j++;
    }
   }
  }
  for(let i=0;i<26&&q.length<cap*3;i++)point(runs[ids[i]],faces[i]);
 }
 if(b.kg>450&&q.length<cap*3){
  size=rankSpans(runs,b.bounds[1]+50);
  const spread=b.kg>30000?.86:.49;
  while(size&&q.length<cap*3){
   const a=nextSpan(runs,size--);
   const nx=Math.max(1,Math.ceil((a[3]-a[0])*S/spread)),nz=Math.max(1,Math.ceil((a[5]-a[2])*S/spread));
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    if(q.length>=cap*3)break;
    q.push((a[0]+(i+.5)*(a[3]-a[0])/nx)*S-b.cx,(a[1]+.05)*S-b.cy,(a[2]+(j+.5)*(a[5]-a[2])/nz)*S-b.cz);
   }
  }
 }
 b.samples=new Float32Array(q);b.probes=new Uint32Array(q.length/3);
 if(runs.length>1&&cap<=28)rollingPatch(b,q.length);
}
// Keep the same named slots on every moving body. Contact iteration
// reads mass and velocity millions of times during a collapse.
class Rigid{
 get runs(){return this.shape.runs;}
 get count(){return this.shape.size;}
 constructor(id,units,runs,parent,m,ext,dx,dy,dz){
  this.x=m.x;this.y=m.y;this.z=m.z;this.vx=0;this.vy=0;this.vz=0;this.wx=0;this.wy=0;this.wz=0;
  this.xx=0;this.xy=0;this.xz=0;this.yy=0;this.yz=0;this.zz=0;this.inv=1/m.kg;this.kg=m.kg;
  this.r=new Float64Array(9);this.dx=0;this.dy=0;this.dz=0;this.du=0;this.dv=0;this.dw=0;
  this.cx=m.x;this.cy=m.y;this.cz=m.z;this.qx=0;this.qy=0;this.qz=0;this.qw=1;this.id=id;
  this.band=undefined;this.units=units;this.shape=new Shape(runs);this.parts=this.restParts=undefined;this.entry=0;this.sweepOffset=0;this.volumePose=0;this.prevX=0;this.prevY=0;this.prevZ=0;
  this.asleepPose=false;this.tracked=false;this.half=false;this.warm=new Refill();this.warmHead=0;this.base=new Refill();this.above=new Refill();this.level=0;this.sockets=null;
  this.print=null;this.frameKg=parent?.frameKg||units[0].frameKg||0;this.crimp=0;
  this.stack=false;this.refine=false;this.history=null;this.limit=0;this.peakFall=0;this.work=0;this.peakWork=0;this.crack=null;
  this.toughness=-1;this.dt=1/60;this.bolts=null;this.hinge=null;this.section=null;
  // Vehicles share all contact and integration code with every released
  // wall and shard. Keep the same layout when traffic or a rotor starts.
  this.street=false;this.chopper=false;
  this.part=null;this.vehicle=false;this.fieldOwner=null;this.onRail=false;this.trainHull=false;this.seats=new Loads();this.braces=null;this.seatFrame=0;this.fixedLoad=0;this.cargo=0;
  this.depth=0;this.support=null;this.rooted=false;this.footX=0;this.footZ=0;this.heelX=0;
  this.heelZ=0;this.sx=0;this.sy=0;this.sz=0;this.sqx=0;this.sqy=0;this.sqz=0;this.sqw=1;
  this.stamp=0;this.landed=0;this.held=0;this.incoming=0;this.crushed=null;this.supportPoint=null;
  this.supportForce=0;this.x0=0;this.x1=0;this.y0=0;this.y1=0;this.z0=0;this.z1=0;
  this.cells=m.cells;this.mat=m.mat;this.bounds=m.bounds;this.i=1/m.Ix;this.j=1/m.Iy;
  this.k=1/m.Iz;this.radius=length(dx,dy,dz);this.gyration=Math.sqrt((m.Ix+m.Iy+m.Iz)/(2*m.kg));
  this.wallLoad=0;this.wind=0;this.fixings=null;this.generation=0;this.age=0;this.sleep=false;this.rest=0;
  this.grounded=0;this.hits=0;this.impact=0;this.pressure=0;this.hit=null;this.blow=null;this.lastHit=-1000;
  this.probes=null;this.ties=0;this.mark=0;this.flags=0;this.hitFrame=0;this.forceBreak=false;
  this.index=null;this.minY=Infinity;this.cool=0;this.near=new Refill();this.swept=null;
  this.old=new Float64Array(9);this.ox=(ext[0]+ext[3])*.5*S-m.x;this.oy=(ext[1]+ext[4])*.5*S-m.y;
  this.oz=(ext[2]+ext[5])*.5*S-m.z;this.hx=(ext[3]-ext[0])*.5*S;this.hy=(ext[4]-ext[1])*.5*S;
  this.hz=(ext[5]-ext[2])*.5*S;this.a=0;this.d=0;this.f=0;this.v=0;this.c=0;this.e=0;this.ib=0;
  this.ic=0;this.ie=0;this.airX=0;this.airY=0;this.airZ=0;this.samples=null;this.sampleStart=0;this.rolling=false;this.groundSupport=null;
 }
}
// A torn section often splits again before a point ever reaches it.
// Keep its runs in the rest frame and allocate the grid on first use.
// Replacing the slot leaves subsequent lookups on the direct path.
class PendingIndex{
 constructor(body){this.body=body;}
 build(){
  const b=this.body;
  if(b.index===this)b.index=new CompoundIndex(b.shape,b.bounds);
  return b.index;
 }
 span(x,y,z){return this.build().span(x,y,z);}
}
export function createBody(id,units,parent=null){
 const runs=units.length===1?units[0].runs.slice():[].concat(...units.map(e=>e.runs));
 const m=properties(runs);if(!runs.length||m.kg<.00001)return null;
 for(const u of units)if(u.vessel)carry(m,u.vessel);
 const ext=m.bounds;
 const dx=Math.max(m.x-ext[0]*S,ext[3]*S-m.x),dy=Math.max(m.y-ext[1]*S,ext[4]*S-m.y),dz=Math.max(m.z-ext[2]*S,ext[5]*S-m.z);
 const b=new Rigid(id,units,runs,parent,m,ext,dx,dy,dz);
 inertia(b,m);
 if(parent)inherit(b,parent);
 for(const u of units)if(u.vessel)u.vessel.carrier=b;
 orient(b);probes(b);
 if(runs.length>18)b.index=new PendingIndex(b);
 return b;
}
// A draining load changes the centre of mass and both principal
// moments. Shift local probes the other way: material points must not
// jump in world coordinates when this origin moves.
export function reweigh(b){
 const m={...(b.dry||(b.dry=properties(b.runs)))};
 for(const n of b.units)if(n.vessel)carry(m,n.vessel);
 const q=world(b,m.x,m.y,m.z),x=q[0]-b.x,y=q[1]-b.y,z=q[2]-b.z;
 b.vx+=b.wy*z-b.wz*y;b.vy+=b.wz*x-b.wx*z;b.vz+=b.wx*y-b.wy*x;
 b.x=q[0];b.y=q[1];b.z=q[2];
 const dx=b.cx-m.x,dy=b.cy-m.y,dz=b.cz-m.z;
 b.ox+=dx;b.oy+=dy;b.oz+=dz;
 const p=b.samples;
 if(b.rolling?.corner)b.rolling.corner.fill(0);
 for(let i=0;i<p.length;i+=3){p[i]+=dx;p[i+1]+=dy;p[i+2]+=dz;}
 b.cx=m.x;b.cy=m.y;b.cz=m.z;
 b.kg=m.kg;b.inv=1/m.kg;inertia(b,m);
 b.radius=length(Math.abs(b.ox)+b.hx,Math.abs(b.oy)+b.hy,Math.abs(b.oz)+b.hz);
 b.gyration=Math.sqrt((m.Ix+m.Iy+m.Iz)/(2*m.kg));b.toughness=-1;
 orient(b);
}
// The pressure centre is a weighted combination of actual contacts.
// Ignore impulses exchanged across an internal joint. Count both the
// upward load on a group and loads delivered by a different group.
function weigh(root,frame,f,x,z){
 if(!root)return;
 if(root.measure!==frame){
  root.measure=frame;root.J=0;root.Jx=0;root.Jz=0;
  root.mass=0;root.mx=0;root.my=0;root.mz=0;
 }
 root.J+=f;root.Jx+=f*x;root.Jz+=f*z;
}
function balanced(r,frame,dt){
 if(!environment.book.gravity||r.runningAt===frame||r.measure!==frame||!r.mass)return false;
 if(r.slipAt===frame&&r.gripAt!==frame)return false;
 const w=dt*environment.book.gravity*r.mass;
 if(r.balance?.frame===frame)return balancedLoad(r.balance,r,w);
 if(r.J<.78*w||r.J>1.23*w)return false;
 const dx=r.Jx/r.J-r.mx/r.mass,dz=r.Jz/r.J-r.mz/r.mass;
 return dx*dx+dz*dz<.065*.065;
}
function brace(b,n){
 const extra=b.braces||(b.braces=[]);
 if(!extra.includes(n))extra.push(n);
}
function restBody(m,b){
 if(b.braces)for(const n of b.braces)m.bearings.add(n);
 b.sleep=true;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;
}
// Each probe is inside the mass-centred sphere at both poses. Its
// swept segment stays in their convex hull. Only reject the whole sweep
// if every touched metre bucket is provably empty. The margin covers
// float32 probe storage, grid boundaries and the millimetre inset.
// Long girders, shifting ballast and the sparse map keep the exact walk.
function clearFlight(field,b,x,y,z){
 const r=b.radius+.004;
 if(!(r<1.53)||b.dry||!field.page)return false;
 const x0=Math.floor(Math.min(x,b.x)-r)+64,x1=Math.floor(Math.max(x,b.x)+r)+64;
 const z0=Math.floor(Math.min(z,b.z)-r)+160,z1=Math.floor(Math.max(z,b.z)+r)+160;
 const low=Math.min(y,b.y)-r,y0=Math.floor(low),y1=Math.floor(Math.max(y,b.y)+r);
 if(x0<0||z0<0||x1>=128||z1>=224||y0< -4||y1>=68||
    (x1-x0+1)*(z1-z0+1)*(y1-y0+1)>72)return false;
 const page=field.page.place,top=field.ceiling,below=low*U;
 for(let k=z0;k<=z1;k++){
  const last=k*128+x1;
  for(let j=k*128+x0;j<=last;j++){
   if(top&&top[j]<below)continue;
   for(let v=y0;v<=y1;v++)if(page[j+(v+4)*28672])return false;
  }
 }
 return true;
}
// Trace the actual corner paths through the static lattice. A compact
// body can clear a one-cell sheet completely between two frames. Return
// to the earliest impact, with a millimetre of overlap for the manifold.
function sweep(b,field,X,Y,Z,Q,U,V,W){
 const a=b.old,r=b.r,s=b.samples;
 let cap=1,hit=null;
 const tx=b.x-X,ty=b.y-Y,tz=b.z-Z;
 for(let i=b.sampleStart;i<s.length;i+=3){
  const u=s[i],v=s[i+1],w=s[i+2];
  const x=X+u*a[0]+v*a[3]+w*a[6],y=Y+u*a[1]+v*a[4]+w*a[7],z=Z+u*a[2]+v*a[5]+w*a[8];
  const dx=b.x+u*r[0]+v*r[3]+w*r[6]-x,dy=b.y+u*r[1]+v*r[4]+w*r[7]-y,dz=b.z+u*r[2]+v*r[5]+w*r[8]-z;
  if(dx*dx+dy*dy+dz*dz<.000144)continue;
  const p=field.ray(x,y,z,dx,dy,dz,cap,false);
  if(!p||p.d<=.000001||b.bolts===p.owner&&b.bolts)continue;
  const approach=-p.nx*dx-p.ny*dy-p.nz*dz;
  if(approach<.003)continue;
  p.x=x+dx*p.d;p.y=y+dy*p.d;p.z=z+dz*p.d;
  cap=p.d;hit=p;p.into=.0014/approach;
 }
 if(!hit)return;
 const f=Math.min(1,cap+hit.into);
 b.x=X+tx*f;b.y=Y+ty*f;b.z=Z+tz*f;
 const q=Q+(b.qx-Q)*f,u=U+(b.qy-U)*f,v=V+(b.qz-V)*f,w=W+(b.qw-W)*f;
 const n=1/Math.sqrt(q*q+u*u+v*v+w*w);
 b.qx=q*n;b.qy=u*n;b.qz=v*n;b.qw=w*n;orient(b);
 b.swept=hit;
}
function integrate(b,dt,field){
 const X=b.x,Y=b.y,Z=b.z;
 b.swept=null;
 b.dt=dt;b.age+=dt;b.grounded=Math.max(0,b.grounded-1);b.minY=Infinity;
 b.vy-=environment.book.gravity*dt;
 drag(b,dt);
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
 const fast=!b.stack&&!b.grounded&&
  (b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)*dt*dt>(b.kg<28?.00017:b.kg<680?.0016:.0072);
 if(fast||b.parts!==null)b.old.set(b.r);
 b.prevX=X;b.prevY=Y;b.prevZ=Z;b.tracked=true;
 const x=b.qx,y=b.qy,z=b.qz,w=b.qw;
 spin(b,dt);orient(b);
 if(b.rolling)follow(b,fast);
 if(fast&&!clearFlight(field,b,X,Y,Z))sweep(b,field,X,Y,Z,x,y,z,w);
}
// The response along the normal may be very small while the same
// impulse across the contact spins a thin section violently. The trace
// of the point response minus its normal and one translational term
// bounds both tangential eigenvalues, including off-diagonal inertia.
function slipBound(b,x,y,z){
 return 2*b.inv+(b.yy+b.zz)*x*x+(b.xx+b.zz)*y*y+(b.xx+b.yy)*z*z
  -2*(b.xy*x*y+b.xz*x*z+b.yz*y*z);
}
// Work in the small part of the impulse that depends on rotation.
// Linear work is shared by the two bodies.
function rotationalWork(b,x,y,z,X,Y,Z){
 const u=y*Z-z*Y,v=z*X-x*Z,w=x*Y-y*X;
 return u*(u*b.xx+v*b.xy+w*b.xz)+v*(u*b.xy+v*b.yy+w*b.yz)+w*(u*b.xz+v*b.yz+w*b.zz);
}
// The hardest blow of a step, one record a body, written over by a harder
// one. Whoever keeps it past the step keeps a copy.
function blow(b,x,y,z,nx,ny,nz,owner,mat,speed,pressure,other){
 const h=b.blow||(b.blow={x,y,z,nx,ny,nz,owner:null,mat:0,speed,pressure,vy:speed,other});
 h.x=x;h.y=y;h.z=z;h.nx=nx;h.ny=ny;h.nz=nz;h.owner=owner;h.mat=mat;
 h.speed=speed;h.pressure=pressure;h.vy=b.vy;h.other=other;
 b.impact=speed;b.pressure=pressure;b.hit=h;
}
// A loose floor can come to rest directly on the street. Keep both
// ends of a possible steel tie on the full solve, even before the
// tie is matched. An edit to the seat always invalidates support.
function seatedPlate(m,b){
 const base=b.support;
 return base&&!base.r&&!base.frame&&!base.loose&&base.stamp===b.stamp&&
  b.fixedLoad>0&&!b.stack&&!b.part&&!b.hinge&&!b.bolts&&!b.fixings&&!b.sockets&&
  !b.vehicle&&!b.onRail&&b.fieldOwner==null&&b.units.length===1&&b.units[0].kind==='plate'&&
  !m.steel?.owners.has(b);
}
// A second slab already settling on the heap does not have to move
// the bottom slab again. Keep the full contact and vertical load path.
// Test the centre and the resultant of both weights against the last
// bearing patch. An edge load can still tip it, as can a hard blow.
function carriesSlab(m,a,b,ny,vn,x,z,vx,vy,vz){
 if(!a.grounded||a.vy< -1.65||vn<=-1.28||ny<.92||a.stack||a.part||a.kg>6*b.kg||
    a.units.length!==1||a.units[0].kind!=='plate'||a.vehicle||a.hinge||a.onRail||
    a.fieldOwner!=null||a.bolts||a.fixings||a.sockets||
    vx*vx+vy*vy+vz*vz-vn*vn>1.21||!seatedPlate(m,b)||m.steel?.owners.has(a))return false;
 if(b.footX>0||b.heelX<0||b.footZ>0||b.heelZ<0)return false;
 const w=a.kg/(a.kg+b.kg);
 return x*w>=b.footX&&x*w<=b.heelX&&z*w>=b.footZ&&z*w<=b.heelZ;
}
// The list of contacts is filled in place, 'found' of them so far. Its rows
// are the ones of the substep before the last.
function makeContact(m,a,b,x,y,z,nx,ny,nz,depth,owner,mat){
 const ax=x-a.x,ay=y-a.y,az=z-a.z;
 let vx=a.vx+a.wy*az-a.wz*ay,vy=a.vy+a.wz*ax-a.wx*az,vz=a.vz+a.wx*ay-a.wy*ax;
 let bx=0,by=0,bz=0;
 if(b){
  bx=x-b.x;by=y-b.y;bz=z-b.z;
  vx-=b.vx+b.wy*bz-b.wz*by;vy-=b.vy+b.wz*bx-b.wx*bz;vz-=b.vz+b.wx*by-b.wy*bx;
 }
 const vn=vx*nx+vy*ny+vz*nz;
 // A slow-moving slab still carries substantial momentum. Treating a
 // small resting object as fixed lets it brace a much heavier floor,
 // including the very floor supporting that object.
 if(b&&b.sleep&&(vn<-.83&&a.kg>.024*b.kg||a.stack&&vn<-.15||
    vn<-.001&&(a.kg*(-vn)>.58*b.kg||b.support===a||a.part?.root&&b.support?.part?.root===a.part.root))){
  if(!m.bedding||!carriesSlab(m,a,b,ny,vn,bx,bz,vx,vy,vz))wake(b);
 }
 const other=b;
 if(b&&b.sleep)b=null;
 const ia=rhs(a,ax,ay,az,nx,ny,nz),ib=b?rhs(b,bx,by,bz,nx,ny,nz):0;
 const inv=ia+ib;
 // A glancing contact has different leverage along the face than
 // through it. A long corner can add spin even in a gentle collision.
 // Bound the work of friction at both ends before applying the cone.
 const mass=1/inv;
 let frictionMass=.54*mass;
 const slip=slipBound(a,ax,ay,az)+(b?slipBound(b,bx,by,bz):0)-inv;
 if(vx*vx+vy*vy+vz*vz>96){
  if(frictionMass*slip>.935)frictionMass=.935/slip;
 }
 const work=frictionMass*slip>1.9?0:-Infinity;
 const impact=Math.max(0,-vn);
 const pressure=impact/Math.max(.0000001,inv);
 if(pressure>a.pressure)blow(a,x,y,z,nx,ny,nz,owner,mat,impact,pressure,other?other.kg:Infinity);
 if(b&&pressure>b.pressure)blow(b,x,y,z,-nx,-ny,-nz,null,a.mat,impact,pressure,a.kg);
 const pair=(a.mat<<6)|mat;
 const vt2=vx*vx+vy*vy+vz*vz-vn*vn;
 const mu=environment.book.friction[pair]*(vt2<.0256?1.127:1);
 // Recover interpenetration in position space in solve(). Adding a
 // penalty velocity to *every* overlap also does work on a resting
 // pile. It can drive a second impact without any incoming momentum.
 // Normal recovery is one impulse for the pair. A heavy member
 // can give back at most .028 of the closing speed at its own
 // contact point. Convert that bound to an impulse using the
 // point's inverse mass, including rotation about the centre.
 // A small fitting can still rebound from an almost fixed wall.
 let bounce=0;
 if(impact>1.6){
  let e=environment.book.elasticity[pair];
  const slab=a.kg>440;
  if(slab){
   e=!b||b.kg>440?Math.min(.028,e):Math.min(e,.028*inv/ia);
  }else if(b&&b.kg>440)e=Math.min(e,.028*inv/ib);
  bounce=impact*e;
 }
 const cap=owner?.pole&&!owner.pole.broken?a.dt*(39400+59800*Math.abs(ny)):Infinity;
 const quiet=depth>.01&&impact<1.18&&a.age>.52&&a.parts&&a.grounded;
 const list=m.contacts,index=m.found++,c=list[index];
 if(!c)return list[index]={a,b,other,quiet:!!quiet,crossing:false,shock:0,used:false,separate:0,ax,ay,az,bx,by,bz,nx,ny,nz,depth,owner,mat,impact,bed:false,cap,looseBed:null,inv:mass,frictionMass,work,bounce,mu,normal:0,tx:0,ty:0,tz:0};
 c.a=a;c.b=b;c.other=other;c.quiet=!!quiet;c.crossing=false;c.shock=0;c.used=false;c.separate=0;
 c.ax=ax;c.ay=ay;c.az=az;c.bx=bx;c.by=by;c.bz=bz;c.nx=nx;c.ny=ny;c.nz=nz;
 c.depth=depth;c.owner=owner;c.mat=mat;c.impact=impact;c.bed=false;c.cap=cap;c.looseBed=null;
 c.inv=mass;c.work=work;c.frictionMass=frictionMass;c.bounce=bounce;c.mu=mu;c.normal=c.tx=c.ty=c.tz=0;
 return c;
}
// Projected sequential impulses with a Coulomb cone. Separate position
// correction keeps overlap recovery out of the fall's kinetic energy.
// The four points of an impact act on the same moving pair. Keep the
// velocities between adjacent points and publish them when the pair
// changes. The contact order, cap, friction and per-point math are fixed.
function solve(list,reverse){
 const step=reverse?-1:1,end=reverse?-1:list.length;
 let i=reverse?list.length-1:0;
 while(i!==end){
  const a=list[i].a,b=list[i].b;
  let avx=a.vx,avy=a.vy,avz=a.vz,awx=a.wx,awy=a.wy,awz=a.wz;
  let bvx=b?b.vx:0,bvy=b?b.vy:0,bvz=b?b.vz:0,bwx=b?b.wx:0,bwy=b?b.wy:0,bwz=b?b.wz:0;
  do{
   const c=list[i];i+=step;
   const {ax,ay,az,bx,by,bz,nx,ny,nz}=c;
   let vx=avx+awy*az-awz*ay,vy=avy+awz*ax-awx*az,vz=avz+awx*ay-awy*ax;
   if(b){
    vx-=bvx+bwy*bz-bwz*by;vy-=bvy+bwz*bx-bwx*bz;vz-=bvz+bwx*by-bwy*bx;
   }
   const vn=vx*nx+vy*ny+vz*nz;
   let inc=(c.bounce-vn)*c.inv;
   if(inc< -c.normal)inc=-c.normal;
   if(inc>c.cap-c.normal)inc=c.cap-c.normal;
   c.normal+=inc;
   if(inc===0&&c.normal===0)continue;
   const f=-c.frictionMass;
   let x=c.tx+(vx-vn*nx)*f,y=c.ty+(vy-vn*ny)*f,z=c.tz+(vz-vn*nz)*f;
   // Strictly inside the cone, scale is exactly one. At its edge
   // retain the original square root, division and rounding.
   const square=x*x+y*y+z*z,cap=c.mu*c.normal;
   if(cap<.000001||!(square<cap*cap)){
    const m=c.normal===0?0:Math.min(1,cap/Math.max(.000001,Math.sqrt(square)));
    x*=m;y*=m;z*=m;
   }
   let ix=nx*inc+x-c.tx,iy=ny*inc+y-c.ty,iz=nz*inc+z-c.tz;
   // A small sideways push at the tip of a thin piece can supply
   // more spin than the closing motion can pay for. Check the work
   // over all solver sweeps, including the normal impulse. Keep any
   // correction that only reclaims energy already taken at this point.
   if(c.work!==-Infinity){
    const linear=vx*ix+vy*iy+vz*iz;
    const curve=.5*((a.inv+(b?b.inv:0))*(ix*ix+iy*iy+iz*iz)+rotationalWork(a,ax,ay,az,ix,iy,iz)+(b?rotationalWork(b,bx,by,bz,ix,iy,iz):0));
    if(c.work+linear+curve>0&&curve>0){
     const root=Math.sqrt(linear*linear-4*curve*c.work);
     const t=linear<0?(root-linear)/(2*curve):linear+root>0?(-2*c.work)/(linear+root):0;
     c.normal-=(1-t)*inc;
     x=c.tx+t*(x-c.tx);y=c.ty+t*(y-c.ty);z=c.tz+t*(z-c.tz);
     ix*=t;iy*=t;iz*=t;c.work=0;
    }else c.work+=linear+curve;
   }
   c.tx=x;c.ty=y;c.tz=z;
   {
    avx+=a.inv*ix;avy+=a.inv*iy;avz+=a.inv*iz;
    const u=ay*iz-az*iy,v=az*ix-ax*iz,w=ax*iy-ay*ix;
    awx+=u*a.xx+v*a.xy+w*a.xz;awy+=u*a.xy+v*a.yy+w*a.yz;awz+=u*a.xz+v*a.yz+w*a.zz;
   }
   if(b){
    const X=-ix,Y=-iy,Z=-iz;
    bvx+=b.inv*X;bvy+=b.inv*Y;bvz+=b.inv*Z;
    const u=by*Z-bz*Y,v=bz*X-bx*Z,w=bx*Y-by*X;
    bwx+=u*b.xx+v*b.xy+w*b.xz;bwy+=u*b.xy+v*b.yy+w*b.yz;bwz+=u*b.xz+v*b.yz+w*b.zz;
   }
  }while(i!==end&&list[i].a===a&&list[i].b===b);
  a.vx=avx;a.vy=avy;a.vz=avz;a.wx=awx;a.wy=awy;a.wz=awz;
  if(b){b.vx=bvx;b.vy=bvy;b.vz=bvz;b.wx=bwx;b.wy=bwy;b.wz=bwz;}
 }
}
function nearest(a,u,v,w,vx,vy,vz){
 // Prefer the face actually crossed, including lip and thickness tests.
 const dx=u-a[0],dy=v-a[1],dz=w-a[2],X=a[3]-u,Y=a[4]-v,Z=a[5]-w;
 if(Math.min(dx,dy,dz,X,Y,Z)<0)return -1;
 let side=3,best=Y;
 if(dx<best){side=0;best=dx;}if(X<best){side=1;best=X;}
 if(dy<best){side=2;best=dy;}if(dz<best){side=4;best=dz;}if(Z<best){side=5;best=Z;}
 // Follow the segment back to its entry face. This is important when
 // a fast contact point passed more than halfway through a floor.
 let time=1.08;
 if(vy<-.03&&Y/-vy<time){time=Y/-vy;side=3;best=Y;}
 if(vy>.03&&dy/vy<time){time=dy/vy;side=2;best=dy;}
 if(vx<-.03&&X/-vx<time){time=X/-vx;side=1;best=X;}
 if(vx>.03&&dx/vx<time){time=dx/vx;side=0;best=dx;}
 if(vz<-.03&&Z/-vz<time){time=Z/-vz;side=5;best=Z;}
 if(vz>.03&&dz/vz<time){side=4;best=dz;}
 return side+Math.min(.99999,best*.001);
}
function inspectPoint(m,a,b,r,x,y,z,u,v,w,owner=null){
 // A captive column cap already supplies a finite bearing force.
 // A second rigid contact at that cap would bypass its crush limit.
 if(b?.sockets&&a.part&&b.sockets.get(r)?.activeSeat===a.part.group)return true;
 if(u*U<r[0]||u*U>r[3]||v*U<r[1]||v*U>r[4]||w*U<r[2]||w*U>r[5])return false;
 const scale=U*a.dt;
 const sx=x-a.x,sy=y-a.y,sz=z-a.z;
 let vx=a.vx+a.wy*sz-a.wz*sy,vy=a.vy+a.wz*sx-a.wx*sz,vz=a.vz+a.wx*sy-a.wy*sx;
 if(b){
  const m=b.r,dx=x-b.x,dy=y-b.y,dz=z-b.z;
  const i=vx-b.vx-b.wy*dz+b.wz*dy,j=vy-b.vy-b.wz*dx+b.wx*dz,k=vz-b.vz-b.wx*dy+b.wy*dx;
  vx=i*m[0]+j*m[1]+k*m[2];vy=i*m[3]+j*m[4]+k*m[5];vz=i*m[6]+j*m[7]+k*m[8];
 }
 const face=nearest(r,u*U,v*U,w*U,vx*scale,vy*scale,vz*scale);if(face<0)return false;
 const j=face|0,d=(face-j)*1000*S+.001,axis=j>>1,k=j%2?1:-1;
 let nx=axis===0?k:0,ny=axis===1?k:0,nz=axis===2?k:0;
 if(b){const m=b.r;nx=m[3*axis]*k;ny=m[3*axis+1]*k;nz=m[3*axis+2]*k;}
 // Towers can put a bridge's centre of mass above a car on the
 // roadway. Require the same downward contact as a slab junction.
 // A tyre bearing on the upper face falls with the slab.
 if(b&&b.stack&&b.kg>50000&&a.kg<b.kg*.006&&a.y<b.y&&ny<-.488&&v<b.bounds[1]*S+1.18&&b.vy<-.34){
  // The load per square metre on a slender loose piece can greatly
  // exceed its bearing pressure. Resolve its crushing separately from
  // the rigid contact solve; the two surfaces cannot lock together.
  if(a.grounded||a.sleep||a.y<1.46||a.age>.74&&a.vy>b.vy+.19){
   if(!a.crushed)a.crushed={x,y,z,vy:b.vy};
   return true;
  }
 }
 makeContact(m,a,b,x,y,z,nx,ny,nz,d,owner,r[6]);
 if(b)b.hits++;a.hits++;return true;
}
// Complement the moving shape's tests on narrow fixed features. The
// middle of a wide plate can clip a pole without any one of the plate's
// corner samples entering it. Cached samples are drawn from actual spans,
// including any holes the player has already cut in the fitting.
function crossPoints(n){
 const out=[],seen=new Set();
 for(const a of n.runs){
  if(a[9]===21)continue;
  const u=a[3]-a[0],v=a[4]-a[1],w=a[5]-a[2];
  const size=Math.max(u,v,w),count=Math.ceil(size/6);
  for(let j=0;j<count;j++){
   const f=(.5+j)/count;
   const x=a[0]+u*(u===size?f:.5),y=a[1]+v*(u!==size&&v===size?f:.5),z=a[2]+w*(u!==size&&v!==size?f:.5);
   const key=Math.floor(x/6)+4096*(Math.floor(z/6)+4096*Math.floor(y/6));
   if(seen.has(key))continue;
   seen.add(key);out.push(x*S,y*S,z*S,a[6]);
  }
 }
 n.crossStamp=n.stamp;
 return n.crossPts=new Float32Array(out);
}
function againstPost(m,b,n){
 const lines=n.crossStamp===n.stamp&&n.crossPts||crossPoints(n),r=b.r;
 let rank=-1,best=-1,side=0,depth=0;
 for(let j=0;j<lines.length;j+=4){
  const x=lines[j],y=lines[j+1],z=lines[j+2];
  if(x<b.x0||x>b.x1||y<b.y0||y>b.y1||z<b.z0||z>b.z1)continue;
  const a=x-b.x,c=y-b.y,d=z-b.z;
  const u=b.cx+a*r[0]+c*r[1]+d*r[2],v=b.cy+a*r[3]+c*r[4]+d*r[5],w=b.cz+a*r[6]+c*r[7]+d*r[8];
  let span=null;
  if(b.index)span=b.index.span(u,v,w);
  else for(const q of b.runs){
   if(u*U>=q[0]&&u*U<q[3]&&v*U>=q[1]&&v*U<q[4]&&w*U>=q[2]&&w*U<q[5]){span=q;break;}
  }
  if(!span)continue;
  const vx=b.vx+b.wy*d-b.wz*c,vy=b.vy+b.wz*a-b.wx*d,vz=b.vz+b.wx*c-b.wy*a,t=-U*b.dt;
  const face=nearest(span,u*U,v*U,w*U,(vx*r[0]+vy*r[1]+vz*r[2])*t,(vx*r[3]+vy*r[4]+vz*r[5])*t,(vx*r[6]+vy*r[7]+vz*r[8])*t);
  if(face<0)continue;
  const k=face|0,axis=3*(k>>1),sgn=k%2?1:-1;
  const gap=(face-k)*1000*S;
  const score=Math.max(0,sgn*(r[axis]*vx+r[axis+1]*vy+r[axis+2]*vz))+gap*.53;
  if(score>rank){rank=score;best=j;side=k;depth=gap;}
 }
 if(best<0)return;
 const i=3*(side>>1),sign=side%2?-1:1;
 makeContact(m,b,null,lines[best],lines[best+1],lines[best+2],sign*r[i],sign*r[i+1],sign*r[i+2],depth+.0007,n,lines[best+3]);
 b.hits++;
}
// A plate's bearing domains may bridge a small opening. Before a
// smaller piece can take a reaction there, return its witness point
// to the unabridged lattice on the plate. A drilled hole stays open
// when both sides of the collision are moving.
function witness(b,x,y,z){
 const r=b.r,dx=x-b.x,dy=y-b.y,dz=z-b.z;
 const u=b.cx+dx*r[0]+dy*r[1]+dz*r[2],
  v=b.cy+dx*r[3]+dy*r[4]+dz*r[5],w=b.cz+dx*r[6]+dy*r[7]+dz*r[8];
 if(b.index)return !!b.index.span(u,v,w);
 for(const q of b.runs){
  if(v*U>=q[1]&&v*U<q[4]&&u*U>=q[0]&&u*U<q[3]&&w*U>=q[2]&&w*U<q[5])return true;
 }
 return false;
}
function fastened(a,b){
 const list=a.fixings;
 for(let i=0;i<list.length;i++)if(!list[i].broken&&list[i].b===b)return true;
 return false;
}
function contactBody(m,a,b,x,y,z){
 if(a.part&&b.part&&a.part.group===b.part.group&&a.part.root===b.part.root)return;
 if(a.fixings&&fastened(a,b)||b.fixings&&fastened(b,a))return;
 // A rotated wall's world bounds can contain several cubic metres of
 // empty space. Reject those points against its three local intervals
 // before touching any per-run data or building a contact.
 const dx=x-b.x,dy=y-b.y,dz=z-b.z,r=b.r;
 const Y=b.cy+dx*r[3]+dy*r[4]+dz*r[5];
 if(Math.abs(Y-b.cy-b.oy)>b.hy+1e-7)return;
 const X=b.cx+dx*r[0]+dy*r[1]+dz*r[2];
 if(Math.abs(X-b.cx-b.ox)>b.hx+1e-7)return;
 const Z=b.cz+dx*r[6]+dy*r[7]+dz*r[8];
 if(Math.abs(Z-b.cz-b.oz)>b.hz+1e-7)return;
 if(b.index){
  const p=b.index.span(X,Y,Z);if(p)inspectPoint(m,a,b,p,x,y,z,X,Y,Z);
 }else{
  const runs=b.runs,I=X*U,J=Y*U,K=Z*U;
  for(let i=0;i<runs.length;i++){
   const q=runs[i];
   if(J<q[1]||J>q[4]||I<q[0]||I>q[3]||K<q[2]||K>q[5])continue;
   if(inspectPoint(m,a,b,q,x,y,z,X,Y,Z))break;
  }
 }
}
// Irreversible normal work, integrating the impulse from approach to
// rebound. Slide correction and slow contact chatter do not count.
function absorb(b,c,work,x,y,z){
 if(b.kg<290||b.vehicle)return;
 // A strike across the face bends the floor. An oblique or
 // in-plane strike spends most of its energy on the local edge.
 if(!b.stack&&b.units.length===1&&b.units[0].kind==='plate'){
  const r=b.r,dot=c.nx*r[3]+c.ny*r[4]+c.nz*r[5];
  work*=.271+.729*dot*dot;
 }
 const specific=work/b.kg;
 if(b.stack&&b.section?.rows)spend(b,c,work,x,y,z);
 b.work+=specific;
 if(specific<=b.peakWork)return;
 b.peakWork=specific;
 // The weak point follows the material through later rotations.
 const r=b.r;
 b.crack={x:b.cx+x*r[0]+y*r[1]+z*r[2],y:b.cy+x*r[3]+y*r[4]+z*r[5],z:b.cz+x*r[6]+y*r[7]+z*r[8],
  pressure:c.normal};
}
function reaction(b,x,y,z,force,c){
 b.landed+=force;
 // Separate a resting reaction from the impact that preceded it.
 // Use the closing speed at the contact, even on a moving support.
 b.held+=force*limit((.864-c.impact)*1.78,0,1);
 if(!b.supportPoint||force>b.supportForce){
  b.supportPoint={x:x+b.x,y:y+b.y,z:z+b.z,owner:c.owner,mat:c.mat,ny:Math.abs(c.ny),pressure:force};
  b.supportForce=force;
 }
}
// The broad phase projects every tight bound onto three one-dimensional
// grids. Each bit stands for one body, in increasing X order. Intersect
// the three slices at a contact to get just the possible partners.
// The full bounds test below rejects any wraparound aliases.
const subsoil={stamp:0,loose:false};
function onSeat(b,a){
 const dot=Math.abs(b.sqx*a.qx+b.sqy*a.qy+b.sqz*a.qz+b.sqw*a.qw);
 return (b.sx-a.x)**2+(b.sy-a.y)**2+(b.sz-a.z)**2+Math.min(16,a.radius*a.radius)*8*Math.max(0,1-dot)<.0016;
}
// Upper bound over the entire footprint of a moving solid. Clamp
// nothing outside the direct-address district: those runs still
// participate through the sparse index.
function skyBound(field,b){
 const h=field.ceiling;
 if(!h||b.y0<=-4)return Infinity;
 const x=Math.floor(b.x0)+64,z=Math.floor(b.z0)+160;
 const X=Math.floor(b.x1)+64,Z=Math.floor(b.z1)+160;
 if(x<0||z<0||X>=128||Z>=224||(X-x+1)*(Z-z+1)>536)return Infinity;
 let top=-320;
 for(let j=z;j<=Z;j++){
  const end=128*j+X;
  for(let k=128*j+x;k<=end;k++)if(h[k]>top)top=h[k];
 }
 return top*S+.000001;
}
const binsPerMetre=6,size=512,mask=size-1;
// The native point grid wraps. Track the first and last possible
// words in each half-metre X strip across the built-up districts.
// Coarse Y and Z bins below cover a metre and two metres respectively.
const districtRadius=256,strips=2,stripOffset=districtRadius*strips;
const coarse=128,wrap=coarse-1,groupSize=2*coarse;
// A conservative occupancy mask for the resting solids. Fold X/Z
// into short rows and Y into bits. A wrapped bin or a recently woken
// body can only add work. The actual ray still intersects the same
// ordered local spans, so this mask never decides which body carries it.
const restWidth=64,restPitch=1,restHeight=2;
function markRest(grid,b){
 const x=Math.floor(b.x0*restPitch),X=Math.min(x+restWidth-1,Math.floor(b.x1*restPitch));
 const z=Math.floor(b.z0*restPitch),Z=Math.min(z+restWidth-1,Math.floor(b.z1*restPitch));
 const y=Math.floor(b.y0*restHeight),h=Math.floor(b.y1*restHeight)-y;
 // Rotate the inclusive vertical interval around bit zero.
 const mask=h>=31?-1:-1>>>(31-h);
 const bits=(mask<<y)|(mask>>>-y);
 for(let v=z;v<=Z;v++){
  const off=(v&(restWidth-1))*restWidth;
  for(let u=x;u<=X;u++)grid[off+(u&(restWidth-1))]|=bits;
 }
}
// The picture reserves 13 bits for a moving body. The first number
// is standing stock. Slots returned by old bodies are reusable.
const bodyLimit=8192;
export class Mechanics{
 get availableBodies(){return bodyLimit-this.slot+this.ids.length;}
 constructor(space){
  this.measureBed=false;this.bedding=false;
  this.supportGrid=null;this.aggregate=null;this.transfer=null;this.separation=null;this.space=space;this.liveWindows=null;this.bodies=new Map();this.joints=null;this.ids=[];this.edits=new Map();this.count=0;this.clock=0;
  this.loss={x:0,y:0,z:0,work:0};this.awake=0;this.frame=0;this.contacts=[];this.pairs=new Map();this.slot=1;this.maxID=0;this.sweep=new Float64Array(8192*8);this.sorted=new Refill();this.sourceBoxes=null;
  this.restMap=new Int32Array(restWidth*restWidth);this.restScan=127;
  this.slices=new Int32Array(3*size*256);this.resting=new Int32Array(256);
  this.strips=true;this.lo=new Uint16Array(2*stripOffset);this.hi=new Uint16Array(2*stripOffset);
  this.rankID=new Uint16Array(8192);this.stride=0;this.restTop=environment.book.floor;
  // One substep retains compressive reactions to seed the next. Alternate
  // banks per substep so those rows stay immutable until prime consumes them.
  this.previousContacts=[];this.found=0;
  // The bodies in the order they came. A walk over the Map itself makes an
  // object for each of them, and a step walks them twenty times.
  this.all=[];
  this.byID=[];this.anchors=new Refill();this.bearings=new WeakSet();
  this.minorStarts=new Uint16Array(2*districtRadius);this.minorEnds=new Uint16Array(2*districtRadius);
  this.smallGrid=new Int32Array((bodyLimit>>5)*groupSize);this.nearA=null;this.nearB=null;
  this.denseSweep=contactEngine();this.inBatch=false;this.solidRows=new Refill();this.wasSleeping=new Uint8Array(8192);
  this.boxes=new Refill();this.minors=new Refill();this.partial=new Int32Array(256);
  this.junction=(a,b,x,y,z,nx,ny,nz,d,fast=false,patch=0,thick=0.)=>{
   if(a.stack||b.stack){
    const slab=a.stack&&a.kg>b.kg?a:b,other=slab===a?b:a;
    const direction=a===slab?ny:-ny;
    if(slab.stack&&slab.kg>50000&&other.kg<slab.kg*.006&&direction>.488&&other.y<slab.y&&slab.vy<-.34&&
       (other.grounded||other.sleep||other.y<1.46||other.age>.74&&other.vy>slab.vy+.19)){
     if(!other.crushed)other.crushed={x,y,z,vy:slab.vy};
     return;
    }
   }
   const h=d*.5-.002;
   if(a.count>1&&a.kg>5*b.kg&&a.radius>1.35*b.radius&&!witness(a,x-h*nx,y-h*ny,z-h*nz))return;
   if(b.count>1&&b.kg>5*a.kg&&b.radius>1.35*a.radius&&!witness(b,x+h*nx,y+h*ny,z+h*nz))return;
   const c=makeContact(this,a,b,x,y,z,nx,ny,nz,d,null,b.mat);
   if((a.stack||b.stack)&&patch>0.){
    const pressure=10.8e6;
    const cap=Math.min(pressure*patch,pressure*.65*Math.sqrt(patch));
    // Compression on imperfect concrete edges is irreversible.
    // Once the crush zone is compacted, the remaining solid reacts
    // as a hard stop. A fast thin plate must never tunnel through a
    // second plate while waiting for the next fracture decision.
    const squeeze=d/Math.max(.001,Math.min(.17,thick*.44));
    if(squeeze<1)c.cap=a.dt*cap/(1-squeeze*squeeze);
    c.bounce=0;
   }
   c.crossing=fast;a.hits++;b.hits++;
  };
 }
 // The particle pass reads the same bounds and occupancy masks. Write
 // them directly into its reserved memory only on an untouched world.
 // A late attachment or replacement must retain the original backing.
 shareGround(g){
  if(this.frame||this.stride||this.bodies.size||this.supportGrid||!g)return;
  this.supportGrid=g;this.sweep=g.sweep;this.slices=g.slices;this.resting=g.resting;
  if(g.strips&&g.lo.length===2*stripOffset){this.lo=g.lo;this.hi=g.hi;}
  this.restMap=g.restMap;
 }
 // A body made while a fuse burns, and given its number as it falls.
 draft(units){return createBody(0,units);}
 // Slot zero belongs to the street. A released number can be used
 // immediately, even after the high-water mark reaches its limit.
 get openings(){return bodyLimit-this.slot+this.ids.length;}
 add(units,parent=null,draft=null){
  const id=this.ids.length?this.ids.pop():this.slot++;
  if(id>=bodyLimit){this.slot=bodyLimit;return null;}
  const b=draft||createBody(id,units,parent);
  if(draft){b.id=id;b.units=units;b.frameKg=units[0].frameKg||0;}
  if(!b){this.ids.push(id);return null;}
  for(const u of units)if(u.pier){
   u.pier.carrier=b;
   if(!b.sockets)b.sockets=new Map();
   for(const a of u.runs)b.sockets.set(a,u.pier);
  }
  for(const u of units){
   if(u.deck){u.deck.carrier=b;this.liveWindows=null;}
   if(u.window){u.window.body=b;u.window.unit=u;this.liveWindows=null;}
  }
  this.maxID=Math.max(this.maxID,id);
  if(this.steel)this.steel.add(b);
  this.sourceBoxes=null;this.all.push(b);this.bodies.set(id,b);this.byID[id]=b;this.edits.set(id,b);this.awake++;
  return b;
 }
 remove(b){
  const {all}=this;
  if(!this.bodies.delete(b.id))return;this.sourceBoxes=null;
  for(let i=all.indexOf(b)+1;i<all.length;i++)all[i-1]=all[i];
  all.pop();
  if(this.steel)this.steel.remove(b);
  if(b.sockets)for(const u of b.units)if(u.pier?.carrier===b)u.pier.carrier=null;
  for(const u of b.units){
   if(u.deck?.carrier===b){u.deck.carrier=null;this.liveWindows=null;}
   if(u.window?.body===b){u.window.body=null;u.window.unit=null;this.liveWindows=null;}
  }
  if(this.aggregate?.bearings.has(b))this.aggregate.dirty=true;
  b.seats.clear();b.braces=null;b.near.clear();b.support=null;this.ids.push(b.id);this.byID[b.id]=null;this.edits.set(b.id,null);
 }
 // Work grows with the three lengths of each rotating compound.
 // A slender plate at 45 degrees can span thousands of empty cubes.
 broadphase(useBatch=false){
  // In a mostly settled heap, the same few solids may move for
  // minutes. A change in the body list discards the saved order.
  // Once the stack has fragmented, a minority of those bodies can
  // still carry hundreds of active faces. Keep the full sweep until
  // there are few enough movers for the sparse index to pay off.
  const sparse=this.awake*3<this.bodies.size&&this.bodies.size>96&&
   (!useBatch||!this.denseSweep||this.awake<72);
  const source=sparse&&this.sourceBoxes;
  // Only defer bearing boxes while the complete dense pass is available.
  // The mass and point-contact index below remains valid independently.
  // Above the sparse cutoff, use the compiled sweep for the moving
  // heap too. A first blast can already have hundreds of contact faces.
  const batch=useBatch&&this.denseSweep&&!sparse&&this.bodies.size>96,refresh=this.inBatch&&!batch;
  const rows=this.solidRows.begin(),resting=this.wasSleeping;
  let volumes=0;
  const {sorted,boxes}=this,e=this.sweep;
  if(!source){sorted.begin();boxes.begin();}
  const minors=this.minors.begin();this.partial.fill(0);
  // Mark a bound once, when it first comes to rest. Stale bits left
  // after wake-up are harmless. Repaint periodically to retire them.
  const shelf=this.restMap,clear=++this.restScan===128;
  if(clear){shelf.fill(0);this.restScan=0;}
  this.restTop=environment.book.floor;
  for(let at=0,{all}=this;at<all.length;at++){const b=all[at];
   // Recompute once on entering sleep to discard any swept motion.
   // Later passes can reuse the stationary bounds until wake or orient.
   if(b.sleep&&b.asleepPose){
    if(clear)markRest(shelf,b);
    this.restTop=Math.max(this.restTop,b.y1);
    if(!source){
     if(b.parts){
      if(batch){resting[rows.n]=1;rows.push(b);volumes+=b.parts.length;}
      else if(refresh)poseDomains(b,boxes);
      else for(let i=0;i<b.parts.length;i++)boxes.push(b.parts[i]);
     }
     b.entry=sorted.n;sorted.push(b);
    }
    continue;
   }
   b.asleepPose=b.sleep;
   const r=b.r;
   const x=b.x+r[0]*b.ox+r[3]*b.oy+r[6]*b.oz,
    y=b.y+r[1]*b.ox+r[4]*b.oy+r[7]*b.oz,z=b.z+r[2]*b.ox+r[5]*b.oy+r[8]*b.oz;
   const a=Math.abs(r[0])*b.hx+Math.abs(r[3])*b.hy+Math.abs(r[6])*b.hz+.002,
    d=Math.abs(r[1])*b.hx+Math.abs(r[4])*b.hy+Math.abs(r[7])*b.hz+.002,
    c=Math.abs(r[2])*b.hx+Math.abs(r[5])*b.hy+Math.abs(r[8])*b.hz+.002;
   b.x0=x-a;b.x1=x+a;b.y0=y-d;b.y1=y+d;b.z0=z-c;b.z1=z+c;
   if(b.sleep){this.restTop=Math.max(this.restTop,b.y1);markRest(shelf,b);}
   if(b.parts===undefined){b.parts=b.stack&&b.restParts!==undefined?b.restParts:domains(b);b.restParts=undefined;}
   if(b.parts){
    b.volumePose++;
    if(batch){resting[rows.n]=b.sleep?1:0;rows.push(b);volumes+=b.parts.length;}
    else poseDomains(b,source?null:boxes);
   }
   if(!source){b.entry=sorted.n;sorted.push(b);}
  }
  const order=sorted.end(),solids=rows.end();
  // Snapshot sleep before point contacts. They can wake a neighbour,
  // but must not retroactively add a swept path to that neighbour.
  this.inBatch=!!batch&&solids.length<=maxCompounds&&volumes<=maxVolumes;
  if(batch&&!this.inBatch)for(const b of solids)poseDomains(b,boxes);
  boxes.end();
  if(source){
   // Restore the incoming part order before the next contact sweep.
   // An exact X tie must still follow insertion order, even after a swap.
   for(let i=0;i<source.length;i++)boxes.at[i]=source[i];
   for(let i=1;i<order.length;i++){
    const b=order[i];let j=i;
    while(j&&(order[j-1].x0>b.x0||order[j-1].x0===b.x0&&order[j-1].entry>b.entry)){order[j]=order[j-1];j--;}
    order[j]=b;
   }
  }else{
   sortSweep(order,order.length);
   this.sourceBoxes=sparse?boxes.at.slice():null;
  }
  const stride=this.stride=(order.length+31)>>5;
  const tab=this.slices,rest=this.resting;
  // Share the district ranges with the native grain sweep. Its old
  // wrapped range table is too short for an already running world.
  if(!this.strips){
   this.lo=new Uint16Array(2*stripOffset);this.hi=new Uint16Array(2*stripOffset);this.strips=true;
  }
  const left=this.lo,right=this.hi;
  let begin=0,end=0;
  rest.fill(0,0,stride);
  if(!source)tab.fill(0,0,stride*3*size);
  for(let i=0;i<order.length;i++){
   const b=order[i],id=b.id,bit=1<<(i&31),word=i>>5;
   if(!b.parts){b.sweepOffset=i<<3;minors.push(b);this.partial[word]|=bit;}
   // Walk the unwrapped half-metre strips once in left-edge order.
   // Extend both ends even if a sleeping piece kept its old rank.
   const last=Math.min(left.length,Math.floor(b.x1*strips)+stripOffset+1);
   while(begin<last)left[begin++]=word;
   const first=Math.min(right.length,Math.floor(b.x0*strips)+stripOffset);
   while(end<first)right[end++]=(i+31)>>5;
   const t=i<<3;
   e[t+6]=b.sleep?1:0;e[t+7]=b.sleep?Infinity:b.kg;
   if(b.sleep&&b.kg>=6)rest[word]|=bit;
   if(source){
    if(this.rankID[i]===id&&b.x0===e[t]&&b.x1===e[t+1]&&b.y0===e[t+2]&&b.y1===e[t+3]&&b.z0===e[t+4]&&b.z1===e[t+5])continue;
    // Erase only the previous occupant of this rank.
    for(let axis=0;axis<3;axis++){
     const k=t+axis*2,j0=Math.floor(e[k]*binsPerMetre),j1=Math.min(j0+mask,Math.floor(e[k+1]*binsPerMetre));
     for(let j=j0;j<=j1;j++)tab[((j&mask)+axis*size)*stride+word]&=~bit;
    }
   }
   this.rankID[i]=id;
   e[t]=b.x0;e[t+1]=b.x1;e[t+2]=b.y0;e[t+3]=b.y1;e[t+4]=b.z0;e[t+5]=b.z1;
   const x0=Math.floor(b.x0*binsPerMetre),x1=Math.min(x0+mask,Math.floor(b.x1*binsPerMetre));
   const y0=Math.floor(b.y0*binsPerMetre),y1=Math.min(y0+mask,Math.floor(b.y1*binsPerMetre));
   const z0=Math.floor(b.z0*binsPerMetre),z1=Math.min(z0+mask,Math.floor(b.z1*binsPerMetre));
   for(let j=x0;j<=x1;j++){
    const h=j&mask;
    tab[h*stride+word]|=bit;
   }
   for(let j=y0;j<=y1;j++)tab[((j&mask)+size)*stride+word]|=bit;
   for(let j=z0;j<=z1;j++)tab[((j&mask)+size*2)*stride+word]|=bit;
  }
  minors.end();this.indexSmall();
  left.fill(stride,begin);right.fill(stride,end);
 }
 // Give each group of 32 fragments one row of Y and Z masks. A
 // wrapped bin can only add candidates. The full bounds and recorded
 // masses decide contact in the same X order as the original sweep.
 indexSmall(){
  this.nearA=this.nearB=null;
  const a=this.minors.at,words=(a.length+31)>>5;
  if(!words)return;
  const grid=this.smallGrid,left=this.minorStarts,right=this.minorEnds;
  grid.fill(0,0,words*groupSize);
  let begin=0,end=0;
  for(let i=0;i<a.length;i++){
   const b=a[i],base=(i>>5)*groupSize,bit=1<<(i&31);
   const z0=Math.floor(b.z0*.5),z1=Math.min(z0+wrap,Math.floor(b.z1*.5));
   const y0=Math.floor(b.y0),y1=Math.min(y0+wrap,Math.floor(b.y1));
   for(let j=z0;j<=z1;j++)grid[base+(j&wrap)]|=bit;
   for(let j=y0;j<=y1;j++)grid[base+coarse+(j&wrap)]|=bit;
   const last=Math.min(left.length,Math.floor(b.x1)+districtRadius+1);
   while(begin<last)left[begin++]=i>>5;
   const first=Math.min(right.length,Math.floor(b.x0)+districtRadius);
   while(end<first)right[end++]=(i+31)>>5;
  }
  left.fill(words,begin);right.fill(words,end);
 }
 // Support a granule on the real top face of a resting compound. The
 // vertical ray is solved in the rotated local frame, not against its box.
 bed(x,y,z,hint=-1){
  const e=this.sweep;
  if(hint<0){
  if(y>this.restTop&&y>=environment.book.floor)return null;
  const col=(Math.floor(x*restPitch)&(restWidth-1))+(Math.floor(z*restPitch)&(restWidth-1))*restWidth;
  if(!(this.restMap[col]&(1<<Math.floor(y*restHeight))))return null;
  }
  const ix=Math.floor(x*binsPerMetre)&mask,stride=this.stride,tab=this.slices;
  const xx=ix*stride,yy=((Math.floor(y*binsPerMetre)&mask)+size)*stride;
  const zz=((Math.floor(z*binsPerMetre)&mask)+size*2)*stride;
  const bin=Math.floor(x*strips)+stripOffset,local=this.strips&&bin>=0&&bin<this.lo.length;
  const begin=hint>0?(hint-1)>>5:local?this.lo[bin]:0;
  for(let j=begin,end=local?this.hi[bin]:stride;j<end;j++){
   let bits=tab[xx+j]&tab[yy+j]&tab[zz+j]&this.resting[j];
   if(hint>0){bits&=-1<<((hint-1)&31);hint=-1;}
   while(bits){
    const group=32*j+31-Math.clz32(bits&-bits),off=group<<3;
    bits&=bits-1;
    if(!e[off+6]||x<e[off]||x>e[off+1]||y<e[off+2]||y>e[off+3]||z<e[off+4]||z>e[off+5])continue;
    const b=this.byID[this.rankID[group]];if(!b||!b.sleep||b.kg<6)continue;
    const r=b.r,dx=x-b.x,dy=y-b.y,dz=z-b.z;
    const u=b.cx+dx*r[0]+dy*r[1]+dz*r[2],v=b.cy+dx*r[3]+dy*r[4]+dz*r[5],w=b.cz+dx*r[6]+dy*r[7]+dz*r[8];
    let a=null;
    if(b.index){a=b.index.span(u,v,w);}
    else for(const h of b.runs)if(u*U>=h[0]&&v*U>=h[1]&&w*U>=h[2]&&u*U<h[3]&&v*U<h[4]&&w*U<h[5]){a=h;break;}
    if(!a)continue;
    const X=(a[r[1]>=0?3:0]*S-u)/(r[1]||1e-10),Y=(a[r[4]>=0?4:1]*S-v)/(r[4]||1e-10),Z=(a[r[7]>=0?5:2]*S-w)/(r[7]||1e-10);
    const d=Math.min(X,Y,Z);
    if(d<.29&&d>=-.001)return {y:y+d,owner:b};
   }
  }
  return null;
 }
 // The deepest vertex of an oriented compound need not be on its
 // original bottom face. A dense pile can fill the contact budget
 // with side constraints and let the end of a long girder sink. Find
 // its actual low corner in the current orientation before culling.
 streetContact(b){
  const m=b.r,ix=m[1]<0?3:0,iy=m[4]<0?4:1,iz=m[7]<0?5:2;
  const ox=ix?-.001:.001,oy=iy===4?-.001:.001,oz=iz===5?-.001:.001;
  const a=roadSpan(b,ix,iy,iz,ox,oy,oz);
  if(!a)return;
  const X=a[ix]*S+ox-b.cx,Y=a[iy]*S+oy-b.cy,Z=a[iz]*S+oz-b.cz;
  const height=b.y+X*m[1]+Y*m[4]+Z*m[7];
  const x=b.x+X*m[0]+Y*m[3]+Z*m[6],z=b.z+X*m[2]+Y*m[5]+Z*m[8];
  let q=this.space.at(x,Math.max(height,environment.book.floor),z);
  if(!q||q.owner?.kind!=='road')return;
  let top=q.a[4]*S;
  for(let j=0;j<7&&top<.16;j++){
   const p=this.space.at(x,top+.001,z);
   if(p?.owner?.kind!=='road'||p.a[4]*S>.172)break;
   q=p;top=q.a[4]*S;
  }
  if(top-height<.012)return;
  const c=makeContact(this,b,null,x,height,z,0,1,0,top-height,q.owner,q.a[6]);
  b.hits++;
  // Resolve deep interpenetration separately; its correction cannot
  // add to the collision velocity or be diluted by unrelated contacts.
  c.bed=true;
 }
 // Two complete bearing volumes are already handled by face
 // contact. Only spend points on the remaining class if its broad
 // bounds can actually overlap this solid.
 partialOverlap(b,least){
  const list=this.minors.at;
  this.nearA=this.nearB=null;
  if(!list.length)return 0;
  const e=this.sweep,grid=this.smallGrid;
  const lo=Math.floor(b.x0)+districtRadius,hi=Math.floor(b.x1)+districtRadius;
  const first=lo>=0&&lo<this.minorStarts.length?this.minorStarts[lo]:0;
  const after=hi>=0&&hi<this.minorEnds.length?this.minorEnds[hi]:(list.length+31)>>5;
  const z0=Math.floor(b.z0*.5),z1=Math.min(z0+wrap,Math.floor(b.z1*.5));
  const y0=Math.floor(b.y0),y1=Math.min(y0+wrap,Math.floor(b.y1));
  let overlap=0,p=null,q=null;
  words:for(let j=first;j<after;j++){
   const base=j*groupSize;
   let zz=grid[base+(z0&wrap)];
   for(let k=z0+1;k<=z1;k++)zz|=grid[base+(k&wrap)];
   if(!zz)continue;
   let yy=grid[base+coarse+(y0&wrap)];
   for(let k=y0+1;k<=y1;k++)yy|=grid[base+coarse+(k&wrap)];
   let bits=zz&yy;
   while(bits){
    const i=32*j+31-Math.clz32(bits&-bits);
    bits&=bits-1;
    const a=list[i];
    if(a.x0>b.x1)break words;
    if(a.x1<b.x0||a.y1<b.y0||a.y0>b.y1||a.z1<b.z0||a.z0>b.z1)continue;
    // A contact can wake this body during the pass. Match the mass
    // recorded when the point grid was built, including sleeping loads.
    if(e[a.sweepOffset+7]>=least){
     if(q)return 2;
     if(p)q=a;else p=a;
    }
    overlap=1;
   }
  }
  if(!p)return overlap;
  // Most solids have just one or two possible neighbours. These
  // are in sweep order and eligible at the recorded mass. Keep the
  // full slice query for denser overlaps and out-of-box probes.
  this.nearA=p;this.nearB=q;
  return 2;
 }
 collect(b,phase=-1){
  const m=b.r,v=b.samples,terrain=this.space;
  const least=b.kg*.013;
  const start=this.found,lim=b.kg>24000?18:b.kg>3600?9:b.kg>260?6:4;
  if(b.y0<-.013)this.streetContact(b);
  // Keep the manifold from the last few steps. On a slow, loaded
  // surface keep probing its corners and active contact points every
  // step. Spread only its idle interior samples over adjacent steps.
  const stable=this.bodies.size>210&&!!b.grounded&&!b.stack&&b.age>.18&&
   b.vx*b.vx+b.vy*b.vy+b.vz*b.vz<2.25&&(b.wx*b.wx+b.wy*b.wy+b.wz*b.wz)*b.gyration*b.gyration<1.59;
  const stamp=this.frame;
  b.crimp=-1;
  const overlap=b.parts?this.partialOverlap(b,least):2,moving=overlap===2;
  const sky=skyBound(terrain,b);
  // Preserve the same vertical samples, including the minimum height,
  // but only work out X and Z where something could touch the point.
  const floor=environment.book.floor;
  // One byte per interior quarter-metre cell. The outermost row
  // and column have no direct page slot and use the full lookup.
  const high=this.aggregate?.pileTop;
  const bedTop=this.aggregate&&b.kg>3?Math.min(8.2,this.aggregate.top??8.2):-Infinity;
  const finish=overlap||b.y0<8.2||b.y0<=sky?v.length:0;
  const outer=b.rolling?42:24,probes=b.probes;
  // Large plates can have hundreds of probes and no moving point
  // partners. Use the grain worker's terrain bands only for this case.
  // A late or replacement kernel, or an alternate map, uses the loop.
  const q=!moving&&finish-b.sampleStart>=90&&finish<=768?this.aggregate?.native:null;
  const g=q?.ground;
  if(g?.points&&g.local.length===768&&stamp<=4294967295&&terrain.page&&terrain.air===q.blocks&&
    this.aggregate.space===terrain&&(!high||high===g.high)){
   this.patchPoints(g,b,phase,stable,sky,floor,bedTop,high,start+lim+2,terrain.sieve===q.sieve&&q.sieve.live);
  }else{
  // Collect may wake a neighbour, but the transform is fixed
  // until the position solve. Read it once for the entire patch.
  const ox=b.x,oy=b.y,oz=b.z;
  const xx=m[0],xy=m[1],xz=m[2],yx=m[3],yy=m[4],yz=m[5],zx=m[6],zy=m[7],zz=m[8];
  for(let i=b.sampleStart,pi=i/3;i<finish;i+=3,pi++){
   if(i>=outer&&probes[pi]+3<stamp){
    if(stable){if((pi+stamp)&3)continue;}
    // Interleave only *idle* interior probes. Corners, narrow features
    // and a rolling three-frame contact patch stay at the refined rate.
    // Every probe still sees the entire solid and has a unique turn in
    // each full time step. Sweeps run before this pass at full frequency.
    else if(phase>=0&&((pi+phase)&1))continue;
   }
   const before=this.found;
   const dx=v[i],dy=v[i+1],dz=v[i+2];
   const y=oy+dx*xy+dy*yy+dz*zy;
   if(y<b.minY)b.minY=y;
   if(!moving&&y>sky&&y>=bedTop&&y>=floor)continue;
   const x=ox+dx*xx+dy*yx+dz*zx,z=oz+dx*xz+dy*yz+dz*zz;
   if(y<floor){
    makeContact(this,b,null,x,y,z,0,1,0,floor-y,null,1);b.hits++;
   }else{
    const p=y<=sky?terrain.at(x,y,z):null;
    if(p)this.fixedPoint(b,p,x,y,z);
    else if(y<bedTop&&(!high||x< -63.75||x>=63.75||z< -159.75||z>=63.75||
     y*16<high[Math.floor(x*4)+256+(Math.floor(z*4)+640)*512]-64)){
     const bed=this.aggregate.surface(x,y,z,b);
     if(bed)this.bedPoint(b,bed,x,y,z);
    }
   }
   if(this.found!==before)probes[pi]=stamp;
   if(this.found-start>=lim){if(this.found-start>=lim+2)break;continue;}
   if(!moving)continue;
   this.partners(b,x,y,z,least,start+lim);
   if(this.found!==before)probes[pi]=stamp;
   if(this.found-start>=lim+2)break;
  }
  }
  if(this.posts&&b.kg>19&&b.y0<7.25)this.postContacts(b,start);
  if(b.swept&&this.found===start){
   const p=b.swept;
   makeContact(this,b,null,p.x,p.y,p.z,p.nx,p.ny,p.nz,.0014,p.owner,p.m);b.hits++;
  }
 }
 // Test every possible hit in source order using the original live
 // contact callbacks. An early exit retains the exact prefix minimum.
 patchPoints(g,b,phase,stable,sky,floor,bedTop,high,stop,detail){
  const v=b.samples,stamp=this.frame,probes=b.probes;
  const mask=stable?3:phase>=0?1:0;
  g.local.set(v);g.axes.set(b.r);
  if(mask)g.seen.set(probes);
  const end=g.points(b.x,b.y,b.z,b.minY,sky,floor,bedTop,b.sampleStart/3,v.length/3,
   b.rolling?14:8,stamp,mask,stable?stamp:phase,high?1:0,detail?1:0);
  const a=g.near,f=g.flags;
  for(let j=0;j<end;j+=5){
   const x=a[j],y=a[j+1],z=a[j+2],flags=f[2*j+8],before=this.found;
   b.minY=a[j+3];
   if(y<floor){
    makeContact(this,b,null,x,y,z,0,1,0,floor-y,null,1);b.hits++;
   }else{
    const p=flags&256?this.space.at(x,y,z):null;
    if(p)this.fixedPoint(b,p,x,y,z);
    else if(flags&512){
     const bed=this.aggregate.surface(x,y,z,b);
     if(bed)this.bedPoint(b,bed,x,y,z);
    }
   }
   if(this.found!==before)probes[flags&255]=stamp;
   if(this.found>=stop)return;
  }
  b.minY=a[end+3];
 }
 // Keep the exceptional materials out of the per-sample loop.
 // The contacts still arrive in terrain, aggregate, then body order.
 fixedPoint(b,p,x,y,z){
  const terrain=this.space;
  if(p.owner!==b.bolts&&!(b.stack&&this.crush&&this.crush(b,p.owner,x,y,z))){
   // A tyre just below the rolling surface can enter the *end* of
   // the next bridge span. Treat the shallow tyre contact as a floor,
   // not a crash into the seam. Keep the deep sides, underside, rails,
   // holes and every loose slab on the ordinary contact path.
   const bridge=(b.vehicle||b.crawler)&&p.owner?.roadDeck&&y>=-.165&&b.y>.17&&b.r[4]>.76&&b.vy> -4;
   if((p.owner?.kind==='road'||bridge)&&p.a[1]<=0&&y<.067){
    // Road, subbase and soil are one continuous half-space. A corner
    // pressed through their interface must never hit the underside
    // of a buried layer. Follow only contiguous, surviving material,
    // leaving real craters and trenches open.
    let q=p,top=q.a[4]*S;
    if(top<=.001){
     for(let j=0;j<4;j++){
      const u=terrain.at(x,top+.002,z);
      if(!u||(u.owner?.kind!=='road'&&!(bridge&&u.owner?.roadDeck))||u.a[4]*S>.172)break;
      top=u.a[4]*S;q=u;
     }
    }
    makeContact(this,b,null,x,y,z,0,1,0,top-y+.0007,q.owner,q.a[6]);b.hits++;
   }else inspectPoint(this,b,null,p.a,x,y,z,x,y,z,p.owner);
  }
 }
 bedPoint(b,bed,x,y,z){
  if(!(b.stack&&this.crush&&!bed.owner.r&&this.crush(b,bed.owner,x,y,z))){
   const a=bed.owner,base=a.r?a:null;
   let h=bed.contact-y,nx=0,ny=1,nz=0;
   // A corner can enter a deep bank through its side. Resolve the
   // exposed face it actually met instead of lifting the plate to
   // the top of the bank on every pass.
   if(b.refine&&h>.012){
    const xx=x*4,zz=z*4,i=Math.floor(xx),j=Math.floor(zz);
    const sx=xx-i<.5?-1:1,sz=zz-j<.5?-1:1;
    const dx=Math.abs(xx-i-(sx>0?1:0))*.25,dz=Math.abs(zz-j-(sz>0?1:0))*.25;
    if(dx<h&&!this.aggregate.surface(x+sx*.25,y,z,b)){nx=sx;ny=0;h=dx;}
    if(dz<h&&!this.aggregate.surface(x,y,z+sz*.25,b)){nx=ny=0;nz=sz;h=dz;}
   }
   const c=makeContact(this,b,base,x,y,z,nx,ny,nz,h,base?null:a,bed.mat);
   // A single square of fines cannot arrest a fifty-tonne slab
   // in one step. Limit the reaction to a confined bearing stress.
   c.mu=Math.max(c.mu,.76);c.bounce=Math.min(.161,c.bounce);
   c.cap=b.dt*.0625*(445000+2870000*bed.packed);
   c.looseBed=bed;
   b.hits++;
  }
 }
 narrow(b,other,x,y,z){
  if(y<other.y0||y>other.y1||x<other.x0||x>other.x1||z<other.z0||z>other.z1)return;
  contactBody(this,b,other,x,y,z);
 }
 partners(b,x,y,z,least,endContact){
  const tab=this.slices,stride=this.stride,ids=this.rankID,e=this.sweep;
  if(b.parts&&this.nearA&&x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1&&z>=b.z0&&z<=b.z1){
   this.narrow(b,this.nearA,x,y,z);
   if(this.nearB&&this.found<endContact)this.narrow(b,this.nearB,x,y,z);
   return;
  }
  const ix=Math.floor(x*binsPerMetre)&mask;
  const xx=ix*stride,yy=((Math.floor(y*binsPerMetre)&mask)+size)*stride;
  const zz=((Math.floor(z*binsPerMetre)&mask)+size*2)*stride;
  const bin=Math.floor(x*strips)+stripOffset,local=this.strips&&bin>=0&&bin<this.lo.length;
  const begin=local?this.lo[bin]:0;
  partners:for(let j=begin,end=local?this.hi[bin]:stride;j<end;j++){
   let bits=tab[xx+j]&tab[yy+j]&tab[zz+j];if(b.parts)bits&=this.partial[j];
   while(bits){
    const group=32*j+31-Math.clz32(bits&-bits),id=ids[group],t=group<<3;
    bits&=bits-1;
    if(id===b.id||e[t+7]<least||y<e[t+2]||y>e[t+3]||x<e[t]||x>e[t+1]||z<e[t+4]||z>e[t+5])continue;
    const other=this.byID[id];
    contactBody(this,b,other,x,y,z);
    if(this.found>=endContact)break partners;
   }
  }
 }
 postContacts(b,start){
  const contacts=this.contacts;
  for(const n of this.posts){
   if(n.loose||n.pole.broken)continue;
   const a=n.bounds;
   if(a[3]*S<b.x0||a[0]*S>b.x1||a[5]*S<b.z0||a[2]*S>b.z1||a[4]*S<b.y0||a[1]*S>b.y1)continue;
   let found=false;
   for(let j=start;j<this.found;j++)if(contacts[j].owner===n){found=true;break;}
   if(!found)againstPost(this,b,n);
  }
 }
 // Derive the resting forest from actual upward impulses. A falling
 // bundle can exchange large internal forces but cannot put itself
 // to sleep. The queue walks out from solid terrain in increasing
 // support depth, so a body can never sit on one of its descendants.
 supported(b,a){
  if(b.rooted)return;
  b.rooted=true;b.depth=this.anchors.n;this.anchors.push(b);
  if(b.sleep&&b.support===a)return;
  b.support=a;
  if(a?.r){
   b.sx=a.x;b.sy=a.y;b.sz=a.z;
   b.sqx=a.qx;b.sqy=a.qy;b.sqz=a.qz;b.sqw=a.qw;
  }else if(a)b.stamp=a.stamp;
 }
 // The support tree has one parent per body. A plate may also rest
 // on a ledge at the far end. An edit to either bearing must wake it,
 // including when the entire world was resting before the edit.
 disturb(n){
  if(!this.bearings.delete(n))return;
  for(let at=0,{all}=this;at<all.length;at++){const b=all[at];if(!b.sleep||!b.braces?.includes(n))continue;
   wake(b);this.awake++;
  }
 }
 footprint(b,x,z){
  b.footX=Math.min(b.footX,x);b.heelX=Math.max(b.heelX,x);
  b.footZ=Math.min(b.footZ,z);b.heelZ=Math.max(b.heelZ,z);
 }
 bearing(b,base,owner,force,x,y,z,contact=null){
  const top=b.part?.root,bottom=base?.part?.root;
  if(top!==bottom){
   weigh(top,this.frame,force,x,z);
   // A body slipping slowly down a ramp can satisfy both the weight
   // and speed tests while every supporting point is out of grip.
   if(top&&contact){
    const c=contact,t=c.mu*c.normal;
    if(c.tx*c.tx+c.ty*c.ty+c.tz*c.tz<t*t*.999999)top.gripAt=this.frame;
    else top.slipAt=this.frame;
   }
   weigh(bottom,this.frame,-force,x,z);
  }
  b.grounded=6;
  if(b.seatFrame!==this.frame){
   b.seatFrame=this.frame;b.seats.clear();b.fixedLoad=0;
   if(b.braces)b.braces.length=0;
  }
  if(base){
   base.near.push(b);
   b.seats.add(base,force,x,y,z);
  }else{
   b.fixedLoad+=force;
   if(!b.rooted)this.supported(b,owner);
   else if(b.part&&owner&&owner!==b.support)brace(b,owner);
   if(owner?.frame&&this.transfer)this.transfer.measure(b,owner,force,x,z,this.frame);
  }
 }
 ground(){
  for(let at=0,{all}=this;at<all.length;at++){const b=all[at];
   // Preserve a cached constraint only for contacts resting on a
   // stationary surface. Even a small rotation can remove an edge.
   const a=b.support;
   if(b.rooted||!a||!b.grounded)continue;
   if(a.r){
    if(this.byID[a.id]===a&&onSeat(b,a))a.near.push(b);
   }else if(!a.loose&&a.stamp===b.stamp)this.supported(b,a);
  }
  for(let i=0,list=this.anchors;i<list.n;i++){
   const a=list.at[i],{at,n}=a.near;
   for(let k=0;k<n;k++)if(!at[k].rooted)this.supported(at[k],a);
  }
  for(let at=0,{all}=this;at<all.length;at++){const b=all[at];if(b.rooted)continue;
   b.support=null;b.rest=0;b.seats.clear();b.braces=null;b.fixedLoad=0;
   if(b.sleep)wake(b);
  }
 }
 // The support, integration and damage passes have very different
 // inputs. Keep each loop independent so the first broken floor or
 // first grounded assembly does not invalidate every other hot pass.
 readyBodies(){
  let active=0,held=null,steady=null;
  // Count only loose, untied floors that have reached the pile.
  // The lower exit threshold keeps one landing on the same path.
  const measure=this.measureBed,needed=this.bedding?12:28;
  let floors=0;
  for(let at=0,{all}=this;at<all.length;at++){const b=all[at];
   // Rest is conditional on a real support. If a blast removed it or
   // another collision moved it, this body participates again.
   if(b.sleep&&b.support){
    const a=b.support;
    if(a.r){
     if(this.byID[a.id]!==a||!onSeat(b,a))wake(b);
    }else if(a.loose||a.stamp!==b.stamp)wake(b);
   }
   if(b.near.n)b.near.clear();
   b.rooted=false;b.cargo=0;
   if(!b.sleep&&this.frame%9===0){b.footX=b.footZ=1e6;b.heelX=b.heelZ=-1e6;}
   b.wallLoad=0;b.hit=null;b.impact=b.pressure=0;b.incoming=b.vy;if(b.stack)b.peakFall=Math.max(b.peakFall||0,-b.vy);b.landed=0;b.held=0;b.supportPoint=null;b.supportForce=0;
   if(!b.sleep){
    active++;
    if(measure&&floors<needed&&b.grounded&&!b.stack&&!b.part&&
       b.units.length===1&&b.units[0].kind==='plate'&&!this.steel?.owners.has(b))floors++;
   }
   b.refine=false;
   const root=b.part?.root;
   if(!root)continue;
   // Revisit a supported assembly only after every member has been
   // quiet for twice the usual rest interval. Falling components and
   // newly woken sections stay on the ordinary impact path.
   if(b.sleep||!b.grounded||b.rest<.58||!b.support||b.hinge||
      length(b.vx,b.vy,b.vz)+b.gyration*length(b.wx,b.wy,b.wz)>.498)root.movingAt=this.frame;
   else{
    if(!steady)steady=[];
    steady.push(b);
   }
   if(b.sleep){
    if(!held)held=[];
    held.push(b);
   }else root.awakeAt=this.frame;
  }
  this.bedding=floors>=needed;
  if(!active){this.awake=0;return;}
  // A reaction through a continuous floor belongs to the whole
  // connected component. If one seat moves, integrate every member
  // before solving its first impulse. A torn wing has its own root.
  if(held)for(const b of held)if(b.part.root.awakeAt===this.frame){
   wake(b);active++;
  }
  let refine=false;
  if(steady)for(const b of steady)if(b.part.root.movingAt!==this.frame){
   b.refine=true;refine=true;
  }
  return {active,refine,steady};
 }
 sampleBodies(sub,active,j){
  for(let at=0,{all}=this;at<all.length;at++){const b=all[at];
   if(b.sleep)continue;
   // Fast coupled members and swept projectiles need every substep.
   // Ordinary fragments in a busy pile still touch once per 60 Hz
   // tick, with their turns distributed across the two half steps.
   let phase=-1;
   if(sub>1&&active>154){
    if(!b.stack&&!b.swept&&(b.kg<3200||b.frameKg>2e6)&&Math.abs(b.vy)<7.6){
     if((b.id+this.frame+j)&1)continue;
    }else if(!b.swept&&b.frameKg>2e6)phase=j+b.id+this.frame;
   }
   this.collect(b,phase);
  }
  if(this.inBatch)this.denseSweep(this.solidRows.at,this.wasSleeping,this.junction);
  else if(this.boxes.n)manifold(this.boxes.at,this.junction,this.sourceBoxes);
 }
 reactions(list,step){
  const lost=this.loss;
  for(const c of list){
   if(!c.normal)continue;
   storeReaction(c);
   if(c.owner?.pole&&!c.owner.pole.broken&&!c.looseBed&&this.hardpoint){
    const b=c.a;
    this.hardpoint(c.owner,b.x+c.ax,b.y+c.ay,b.z+c.az,-c.nx*c.normal-c.tx,-c.ny*c.normal-c.ty,-c.nz*c.normal-c.tz,c.normal*c.impact*.5);
   }
   if(c.looseBed&&c.normal>=.9999*c.cap){
    const fill=c.looseBed;fill.packed=Math.min(1,fill.packed+.34);
   }
   if(c.impact>.47&&c.impact>c.bounce&&!c.looseBed){
    let remaining=0;
    if(c.normal>=c.cap&&c.other&&(c.a.stack||c.other.stack)){
     const a=c.a,b=c.b;
     let x=a.vx+a.wy*c.az-a.wz*c.ay,y=a.vy+a.wz*c.ax-a.wx*c.az,z=a.vz+a.wx*c.ay-a.wy*c.ax;
     if(b){
      x-=b.vx+b.wy*c.bz-b.wz*c.by;y-=b.vy+b.wz*c.bx-b.wx*c.bz;z-=b.vz+b.wx*c.by-b.wy*c.bx;
     }
     remaining=Math.max(0,Math.min(c.impact,-(x*c.nx+y*c.ny+z*c.nz)));
    }
    const work=c.normal*(c.impact+remaining-c.bounce)*.5;
    // Locate the dissipated energy for the acoustic solver. Use the
    // same normal work that drives damage. Sliding and resting weight
    // cannot create an impact sound just by loading more contacts.
    if(work>4){
     if(this.dust&&c.impact>1.91&&work>23)this.dust.crush(c,work);
     lost.work+=work;
     lost.x+=(c.a.x+c.ax)*work;lost.y+=(c.a.y+c.ay)*work;lost.z+=(c.a.z+c.az)*work;
    }
    absorb(c.a,c,c.other?work*.5:work,c.ax,c.ay,c.az);
    if(c.b)absorb(c.b,c,work*.5,c.bx,c.by,c.bz);
   }
   if(Math.abs(c.ny)<.51){
    c.a.wallLoad+=c.normal;
    if(c.b)c.b.wallLoad+=c.normal;
   }
   const thrust=c.ny*c.normal+c.ty;
   if(c.ny>.28&&thrust>.0003*c.a.kg*step){this.bearing(c.a,c.other,c.owner||subsoil,thrust,c.a.x+c.ax,c.a.y+c.ay,c.a.z+c.az,c);this.footprint(c.a,c.ax,c.az);}
   if(c.b&&c.ny<-.28&&-thrust>.0003*c.b.kg*step){this.bearing(c.b,c.a,null,-thrust,c.b.x+c.bx,c.b.y+c.by,c.b.z+c.bz,c);this.footprint(c.b,c.bx,c.bz);}
   if(c.looseBed&&c.a.part){
    brace(c.a,c.looseBed);
    if(c.owner&&c.owner!==c.a.support)brace(c.a,c.owner);
   }
   if(c.a.stack&&c.ny>.25)reaction(c.a,c.ax,c.ay,c.az,c.normal*c.ny,c);
   if(c.b&&c.b.stack&&c.ny<-.25)reaction(c.b,c.bx,c.by,c.bz,-c.normal*c.ny,c);
  }
 }
 settleBodies(dt,onImpact){
  this.ground();
  burden(this.anchors,this.byID,dt);
  const damaged=[];
  let pending=null;
  for(let at=0,{all}=this;at<all.length;at++){const b=all[at];
   if(b.sleep)continue;
   const root=b.part?.root;
   const speed=length(b.vx,b.vy,b.vz),spin=length(b.wx,b.wy,b.wz);
   if(spin>20){b.wx*=20/spin;b.wy*=20/spin;b.wz*=20/spin;}
   if(speed>64){b.vx*=64/speed;b.vy*=64/speed;b.vz*=64/speed;}
   const ductile=b.stack&&b.section?.rows;
   if(ductile){
    const q=b.section.weak;
    if(q&&q.ratio>=1){
     const p=world(b,q.x,q.y,q.z);
     b.hit={x:p[0],y:p[1],z:p[2],floor:q.seat,owner:q.owner,pressure:q.reaction,speed:Math.max(.42,q.speed),vy:q.vy,other:Infinity,overload:true};
     b.impact=Math.max(1.51,q.speed);
    }
   }
   if(!ductile&&b.stack&&b.supportPoint&&(b.age>.031||b.incoming< -3.85)&&b.limit>0){
    // Stop a rigid diaphragm against a yielding bed. Integrate all
    // support impulses together, and exclude internal constraint forces
    // by checking the impulse against the change in vertical momentum.
    const actual=Math.min(b.landed,Math.max(0,b.vy-b.incoming+dt*environment.book.gravity)*b.kg);
    const pressure=actual/(dt*b.limit);
    if(pressure>1.04&&b.incoming<-.42&&b.peakFall>.8){
     b.hit={...b.supportPoint,speed:b.peakFall,vy:b.incoming,other:Infinity,overload:true};
     b.impact=Math.max(2.5,b.peakFall);
    }
   }
   if(b.stack&&sustained(b,dt)&&!b.hit?.overload){
    // An already stationary leaning frame can exhaust its shear
    // strength. It breaks from rest, without an invented launch speed.
    b.hit={...b.supportPoint,speed:Math.max(.28,Math.abs(b.incoming)),vy:b.incoming,other:Infinity,overload:true,staticFailure:true};
    b.impact=1.51;
   }
   if(!ductile&&b.crack&&b.work>1.12&&b.age>.064&&this.separation&&!b.hit?.overload){
    if(b.toughness<0)b.toughness=this.separation(b);
    if(b.work>b.toughness&&!(b.hit?.owner&&b.impact>1.45)){
     const p=b.crack,q=world(b,p.x,p.y,p.z);
     b.hit={x:q[0],y:q[1],z:q[2],pressure:p.pressure,speed:Math.sqrt(2*Math.min(b.work,26)),vy:b.incoming,other:Infinity,overload:true,fatigue:true};
     b.impact=Math.max(1.51,b.hit.speed);
    }
   }
   if(b.hit&&b.impact>1.45&&(b.age>.036||b.stack&&b.hit.overload)&&(b.stack||this.frame-b.lastHit>5)){
    b.lastHit=this.frame;damaged.push(b);
   }
   // A stationary free body needs no support in zero gravity.
   if(!environment.book.gravity&&!root&&speed+spin*b.gyration<1e-7){restBody(this,b);continue;}
   if(b.rooted&&b.grounded){
    const tall=(b.y1-b.y0)>Math.max(.82,1.16*Math.max(b.x1-b.x0,b.z1-b.z0));
    const eccentric=tall&&Math.max(b.footX,b.footZ,-b.heelX,-b.heelZ)>.07;
    const damp=eccentric||speed+spin*b.gyration>1.18?1:b.age>3.6?.795:.963;
    b.wx*=damp;b.wy*=damp;b.wz*=damp;
    // An eccentric foot by itself cannot balance a tall piece.
    // A lodged girder can also react through the wall at its side.
    const braced=b.wallLoad>.065*b.kg*environment.book.gravity*dt&&speed+spin*b.gyration<.085;
    if(!root&&eccentric&&!braced){b.rest=0;continue;}
    // A loose plate can stop earlier once it has real load on solid
    // ground. Confirm it over several solves. A slide, a hard impact
    // or a point support still uses the full settling interval.
    if(this.bedding&&b.seatFrame===this.frame&&b.hits>=2&&b.age>.32&&b.impact<1.2&&
       speed+spin*b.gyration<.49&&b.vx*b.vx+b.vz*b.vz<.0841&&Math.abs(b.y-b.prevY)<.014&&
       b.fixedLoad>.1*b.kg*environment.book.gravity*dt&&Math.max(b.footX,b.footZ,-b.heelX,-b.heelZ)<.035&&
       seatedPlate(this,b))b.rest+=dt*3;
    else if(speed+spin*b.gyration<.237||b.age>3.7&&speed+spin*b.gyration<.498)b.rest+=dt;
    else b.rest=Math.max(0,b.rest-.47*dt);
   }else b.rest=0;
   if(root&&b.refine&&travelled(b,this.frame))root.runningAt=this.frame;
   if(b.rooted&&(b.rest>.29||b.age>13&&b.grounded&&speed+spin*b.gyration<.96)){
    if(root){
     if(root.measure!==this.frame||speed+spin*b.gyration>.119){root.runningAt=this.frame;continue;}
     if(!pending)pending=[];
     root.mass+=b.kg;root.mx+=b.x*b.kg;root.my+=b.y*b.kg;root.mz+=b.z*b.kg;
     pending.push(b);
    }else restBody(this,b);
   }else if(root)root.runningAt=this.frame;
  }
  // Freezing one quiet bay removes its support force from the next
  // solve. Its neighbours sag, hit it and wake it again. Commit rest
  // only when the last member joined by load-bearing ties is ready.
  if(pending)for(const b of pending)if(balanced(b.part.root,this.frame,dt))restBody(this,b);
  damaged.sort((a,b)=>b.pressure-a.pressure);
  for(const b of damaged)if(this.byID[b.id]===b&&!b.crushed)onImpact(b);
  const {all}=this;
  let crushed=null;
  for(let i=0;i<all.length;i++)if(all[i].crushed)(crushed||(crushed=[])).push(all[i]);
  if(crushed&&this.collapse)for(const b of crushed)this.collapse(b,b.crushed);
  this.awake=0;
  for(let i=0;i<all.length;i++)if(!all[i].sleep)this.awake++;
 }
 step(dt,onImpact){
  this.clock+=dt;this.frame++;this.anchors.clear();
  const lost=this.loss;lost.x=lost.y=lost.z=lost.work=0;
  const state=this.readyBodies();
  if(!state)return;
  const {active,refine,steady}=state,{all}=this;
  let sub=active<52&&this.bodies.size<163?2:1;
  // Coupled column caps have a much shorter period than the incoming
  // floors. Resolve support and gravity twice while they transfer load.
  if(sub===1&&active<159)for(let i=0;i<all.length;i++)if(all[i].part?.group.refine&&!all[i].sleep){sub=2;break;}
  // For isolated high-speed collisions spend the second solve on
  // the entire assembly. Dense falls instead refine the connected
  // structure and use swept paths for all free plates and projectiles.
  if(sub===1&&active<159)for(let i=0;i<all.length;i++){
   const b=all[i];
   if(b.kg>2000&&b.vy< -9.45&&(b.stack||Math.min(b.y,b.y-b.cy+b.bounds[1]*S)<3.5)){sub=2;break;}
  }
  // Keep the two bearing solves on stressed columns, even inside
  // a dense cloud. Independent pieces already sweep their full path.
  let mid=false;
  if(sub===1&&active>=159&&this.solveJoints)for(let i=0;i<all.length;i++)if(all[i].part?.group.refine&&!all[i].sleep){mid=true;break;}
  if(mid){
   for(let at=0,{all}=this;at<all.length;at++){const b=all[at];
    b.half=!b.sleep&&!!(b.part||b.stack||b.sockets||b.fixings||this.steel?.owners.has(b));
    if(b.half)integrate(b,dt*.5,this.space);
   }
   this.solveJoints(dt*.5);
   if(this.advanceSeats)for(let i=0;i<4;i++)this.advanceSeats();
   if(refine)rebalance(this,steady,null);
   if(this.recordSeats)this.recordSeats();
  }
  const step=dt/sub;
  for(let j=0;j<sub;j++){
   const list=this.previousContacts;
   this.previousContacts=this.contacts;this.contacts=list;this.found=0;
   for(let at=0,{all}=this;at<all.length;at++){const b=all[at];b.hits=0;b.dx=b.dy=b.dz=b.du=b.dv=b.dw=0;if(!b.sleep)integrate(b,mid&&b.half?dt*.5:step,this.space);}
   if(this.solveJoints)this.solveJoints(mid?step*.5:step);
   this.broadphase(true);
   this.sampleBodies(sub,active,j);
   // Release references to vanished bodies when a collapse quiets down.
   if(list.length>this.found)list.length=this.found;
   prime(this,impulse);
   for(let k=0;k<(active>240?4:5);k++){
    solve(list,k%2);
    // Rebalance the load across the moving structure after each
    // sweep. A slab hitting a wall reacts against the upper mass
    // immediately rather than one frame after the contact has ended.
    if(k<4&&this.advanceSeats)this.advanceSeats();
   }
   if(refine)rebalance(this,steady,solve);
   project(this,orient,settleStack,impulse,rhs);
   if(this.recordSeats)this.recordSeats();
   this.reactions(list,step);
  }
  this.settleBodies(dt,onImpact);
 }
}
