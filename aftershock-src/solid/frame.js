import {environment} from './conditions.js';
import {norm} from './scalar.js';
// Reactions of a rigid diaphragm on a bed of compression springs.
// Solve sum F, sum Mx and sum Mz. A post with negative reaction has
// lifted clear of its seat and cannot be counted on the next iteration.
import {islands,touches} from './lattice.js';
import {properties,S,U} from './runs.js';
import {plate} from './plate.js';
import {Part,Stock} from './part.js';
import {Refill} from './refill.js';
export const gravity=9.81;
const bearers=new Refill();
export function reactions(posts,kg,cx,cz,out={}){
 const f=kg*environment.book.gravity,list=bearers.begin(),{at}=list;
 for(let i=0;i<posts.length;i++){
  const p=posts[i];p.force=0;p.ratio=0;
  if(p.area>.0008&&!p.failed&&!p.loose)list.push(p);
 }
 const count=list.n;
 balance(posts,list,f,cx,cz,out);
 // balance can discard lifted posts. Release the original range too.
 at.fill(null,0,count);return out;
}
function balance(posts,list,f,cx,cz,out){
 const {at}=list;
 out.stable=false;out.dx=0;out.dz=0;out.load=f;
 for(let j=0;j<=posts.length;j++){
  let w=0,ax=0,az=0;
  for(let i=0;i<list.n;i++){const p=at[i];w+=p.area;ax+=p.x*p.area;az+=p.z*p.area;}
  if(!w)return;
  ax/=w;az/=w;
  let xx=0,zz=0,xz=0;
  for(let i=0;i<list.n;i++){
   const p=at[i],x=p.x-ax,z=p.z-az;
   xx+=x*x*p.area;zz+=z*z*p.area;xz+=x*z*p.area;
  }
  const dx=cx-ax,dz=cz-az,det=xx*zz-xz*xz;
  let rx=0,rz=0;
  if(det>1e-10){rx=(dx*zz-dz*xz)/det;rz=(dz*xx-dx*xz)/det;}
  else if(xx+zz>1e-9){
   rx=(dx*xx+dz*xz)/((xx+zz)**2);rz=(dx*xz+dz*zz)/((xx+zz)**2);
  }
  let negative=false;
  for(let i=0;i<list.n;i++){
   const p=at[i];
   p.force=f*p.area*(1/w+rx*(p.x-ax)+rz*(p.z-az));
   if(p.force< -.001)negative=true;
  }
  if(negative){
   let n=0;
   for(let i=0;i<list.n;i++)if(at[i].force>= -.001)at[n++]=at[i];
   list.n=n;
   for(let i=0;i<posts.length;i++)if(posts[i].force<0)posts[i].force=0;
   continue;
  }
  let px=0,pz=0;
  for(let i=0;i<list.n;i++){
   const p=at[i];
   p.force=Math.max(0,p.force);
   p.ratio=p.force/Math.max(1,p.area*p.strength);
   px+=p.force*p.x;pz+=p.force*p.z;
  }
  out.dx=cx-px/Math.max(.01,f);out.dz=cz-pz/Math.max(.01,f);
  out.stable=norm(out.dx,out.dz)<.11;
  return;
 }
}
// Integrate the actual remaining cross-section along a column. A deep
// notch, a through cut and two shallow cuts at different heights differ.
// Most new shafts are one box. For cut shafts, reuse numeric endpoints
// and sort their indices stably so equal heights still add in run order.
const heights=[],deltas=[],order=[],merged=[];
function heightOrder(n){
 // Merge just the live prefix. A short column after a large fracture
 // never shrinks the scratch arrays or reallocates the sorting buffer.
 let src=order,dst=merged;
 for(let step=1;step<n;step*=2){
  for(let start=0;start<n;start+=2*step){
   const mid=Math.min(n,start+step),end=Math.min(n,mid+step);
   let l=start,r=mid;
   for(let i=start;i<end;i++){
    if(r===end||l<mid&&heights[src[l]]<=heights[src[r]])dst[i]=src[l++];
    else dst[i]=src[r++];
   }
  }
  const swap=src;src=dst;dst=swap;
 }
 return src;
}
const sectionAt={area:0,y:0};
function singleArea(a,lo,hi){
 return hi>lo&&a[1]<=lo&&a[4]>=hi?(a[3]-a[0])*(a[5]-a[2])*S*S:0;
}
export function throat(runs,bottom,top,out={}){
 const lo=Math.round(bottom*U),hi=Math.round(top*U);
 if(runs.length===1){out.area=singleArea(runs[0],lo,hi);out.y=lo*S;return out;}
 let n=0;
 for(let i=0;i<runs.length;i++){
  const a=runs[i];
  const l=Math.max(a[1],lo),h=Math.min(a[4],hi);if(h<=l)continue;
  const area=(a[3]-a[0])*(a[5]-a[2]);
  heights[n]=l;deltas[n]=area;order[n]=n;n++;
  heights[n]=h;deltas[n]=-area;order[n]=n;n++;
 }
 const index=heightOrder(n);
 let section=0,least=Infinity,at=lo,y=lo;
 for(let i=0;i<n;){
  const j=heights[index[i]];if(j>y&&section<least){least=section;at=y;}
  while(i<n&&heights[index[i]]===j)section+=deltas[index[i++]];
  y=j;
 }
 if(y<hi||!n)least=0;
 out.area=least*S*S;out.y=at*S;return out;
}
// Can the live posts carry *any* distribution of vertical reaction
// that balances this weight and both its moments? Each column can
// supply a force from zero to its compressive capacity. The boundary
// of their sum in (force, Mx, Mz) has faces normal to pairs of those
// column vectors. Testing moments about the line through each pair
// catches an impossible eccentric load before the last post snaps.
export function reserve(posts,weight,x,z){
 const list=bearers.begin();let total=0;
 for(let i=0;i<posts.length;i++){
  const p=posts[i];
  if(!p.loose&&!p.failed&&p.area>.0008){list.push(p);total+=p.area*p.strength;}
 }
 const held=total+.01>=weight&&carries(list,weight,x,z);
 list.clear();return held;
}
function carries({at:live,n},weight,x,z){
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
  const a=live[i],b=live[j],u=b.z-a.z,v=a.x-b.x;
  let min=0,max=0;
  for(let k=0;k<n;k++){
   const p=live[k],m=((p.x-a.x)*u+(p.z-a.z)*v)*p.area*p.strength;
   if(m>0)max+=m;else min+=m;
  }
  const moment=weight*((x-a.x)*u+(z-a.z)*v);
  if(moment<min-.1||moment>max+.1)return false;
 }
 return true;
}
// What stands on each storey and what it weighs, one frame at a time.
class Storey{
 constructor(){this.parts=new Refill();this.kg=this.mx=this.mz=0;}
 add(n,kg,mx,mz){this.parts.push(n);this.kg+=kg;this.mx+=mx;this.mz+=mz;}
}
const storeys=[];
const storey=k=>storeys[k]||(storeys[k]=new Storey());
function includeSocket(group,a){
 const b=group.sockets;
 if(!b){group.sockets=a.slice();return;}
 for(let k=0;k<3;k++){
  if(b[k]>a[k])b[k]=a[k];
  if(b[k+3]<a[k+3])b[k+3]=a[k+3];
 }
}
// A single concrete run overrides timber. Packed slabs need only their
// material numbers, never a borrowed copy of every span in the floor.
function floorMaterial(n){
 let timber=false;
 if(!n.own&&n.table){
  const {rest,kinds}=n.table;
  for(let i=n.from,end=i+n.size;i<end;i++){
   const m=kinds[rest[i]][0];
   if(m===6)return 6;
   if(m===8)timber=true;
  }
 }else{
  const runs=n.peek();
  for(let i=0;i<runs.length;i++){
   const m=runs[i][6];
   if(m===6)return 6;
   if(m===8)timber=true;
  }
 }
 return timber?8:6;
}
const slabs=new Refill();
function floorPlate(posts,parts){
 for(let i=0;i<parts.n;i++){
  const n=parts.at[i];if(n.kind!=='slab')continue;
  n.floorMat=floorMaterial(n);slabs.push(n);
 }
 if(!slabs.n)return null;
 const sheet=plate(posts,slabs.end());
 slabs.clear();return sheet;
}
const overloaded=p=>p.ratio>1;
const punching=b=>b&&b.ratio>1&&!b.slab.loose;
export class Frame{
 constructor(name){
  this.name=name;this.nodes=[];this.levels=[];this.base=0;this.cargo=new Map();
  this.dirty=true;this.pending=false;this.failed=0;this.punched=0;this.revision=0;
 }
 add(n,runs=null){
  n.frame=this;
  this.nodes.push(n);
  if(n.kind==='post'){
   const a=n.bounds;
   n.x=(a[0]+a[3])*.5*S;n.z=(a[2]+a[5])*.5*S;
   n.socket=a.slice();n.low=a[1]*S;n.high=a[4]*S;n.damage=0;n.force=0;n.ratio=0;
   n.area=n.count===1?singleArea(a,Math.round(n.low*U),Math.round(n.high*U)):
    throat(runs||n.peek(),n.low,n.high,sectionAt).area;
   n.initial=n.section=n.area;n.bearing=n.area;n.deflection=0;
   let l=this.levels[n.seat];if(!l)this.levels[n.seat]=l={posts:[],mass:0};
   l.posts.push(n);
   // Post sockets are fixed even when the shafts are carved. The
   // envelopes can grow on new construction and stay conservative
   // as posts fail, without an index rebuild during a collapse.
   includeSocket(this,a);includeSocket(l,a);
  }
 }
 edited(n){
  if(n.kind==='post'){
   const q=throat(n.peek(),n.low,n.high,sectionAt);n.section=q.area;n.area=Math.min(n.bearing,q.area);n.notch=q.y;
   if(!n.area)n.failed=true;
  }
  this.dirty=true;this.revision++;
 }
 recompute(){
  this.pending=false;this.dirty=false;
  let groundMass=0;
  for(let i=0;i<this.nodes.length;i++){
   const n=this.nodes[i];
   // Match Part.count for opened and packed members without dispatching
   // a getter across all the different shapes of a furnished building.
   if(n.loose||!(n.own?n.own.length:n.size??n.count))continue;
   if(!n.data)n.data=properties(n.runs);
   const a=n.data;
   // Ground loads count towards mass but have no plate below them.
   // Keep the same summation order without enqueuing their parts.
   if(n.seat===0){groundMass+=a.kg;if(n.vessel)groundMass+=n.vessel.litres;continue;}
   if(!(n.seat>0))continue;
   const b=storey(n.seat);
   b.add(n,a.kg,a.x*a.kg,a.z*a.kg);
   if(n.vessel){const v=n.vessel;b.kg+=v.litres;b.mx+=v.litres*v.x;b.mz+=v.litres*v.z;}
  }
  let live=0;
  if(this.cargo.size)for(const r of this.cargo.values()){
   const {n}=r;
   if(n.loose||n.failed)continue;
   const a=r.data;
   if(n.seat===0)groundMass+=a.kg;
   else if(n.seat>0)storey(n.seat).add(r,a.kg,a.x*a.kg,a.z*a.kg);
   live+=a.kg;
  }
  let kg=0,x=0,z=0;
  for(let i=Math.max(storeys.length-1,this.levels.length);i>=0;i--){
   const floor=this.levels[i];
   if(floor){
    floor.mass=kg;
    if(kg>1){
     floor.cx=x/kg;floor.cz=z/kg;
     floor.support=reactions(floor.posts,kg,floor.cx,floor.cz,floor.support??undefined);
     if(floor.sheet===undefined)floor.sheet=floorPlate(floor.posts,storey(i+1).parts);
     floor.elastic=false;
     if(!floor.support.stable)this.pending=true;
     else if(floor.sheet){
      const upper=this.levels[i+1];
      floor.elastic=floor.sheet.solve(storey(i+1).parts,upper&&upper.support?upper.posts:null,kg*environment.book.gravity);
      if(floor.elastic&&floor.sheet.bays.some(punching))this.pending=true;
     }
     if(floor.posts.some(overloaded)){
      this.pending=true;
      if(floor.support.stable&&!reserve(floor.posts,kg*environment.book.gravity,floor.cx,floor.cz))floor.support.stable=false;
     }
    }else{
     floor.support=null;floor.elastic=false;
     for(const p of floor.posts)p.ratio=p.force=p.deflection=0;
    }
   }
   const own=storeys[i];
   if(own?.parts.n){kg+=own.kg;x+=own.mx;z+=own.mz;}
  }
  this.mass=kg+groundMass-live;
  for(const own of storeys)if(own?.parts.n){own.parts.clear();own.kg=own.mx=own.mz=0;}
 }
 step(dt,breakPost,release,punch=null,warn=null){
  if(this.dirty)this.recompute();
  if(!this.pending)return;
  for(let j=0;j<this.levels.length;j++){
   const l=this.levels[j];if(!l||!l.support)continue;
   if(!l.support.stable){
    // The elastic solution has no static equilibrium. Hand the grid
    // and the live bearings to the moving frame before removing nodes.
    const upper=this.nodes.filter(n=>n.seat>j&&!n.loose&&n.count);
    if(upper.length){
     release(upper,j,l.support,l);
     this.failed++;this.dirty=true;return;
    }
   }
   if(l.elastic&&punch){
    for(const b of l.sheet.bays){
     if(!b||b.slab.loose||b.ratio<=1)continue;
     const excess=b.ratio-1;
     b.damage+=dt*(1.33*excess+3.7*excess*excess);
     if(warn&&b.damage<1)warn(b.slab,b.damage);
     if(b.damage>=1){b.damage=1;punch(b.slab,b);this.dirty=true;return;}
    }
   }
   for(const p of l.posts){
    if(p.loose||p.failed||p.ratio<=1)continue;
    const pressure=p.ratio-1;
    p.damage+=dt*(2.1*pressure+7.7*pressure*pressure);
    if(warn&&p.damage<1)warn(p,p.damage);
    if(p.damage>=1){
     p.damage=1;p.failed=true;p.area=0;this.dirty=true;
     breakPost(p);return;
    }
   }
  }
 }
}
// Small fittings are usually one connected piece. Flood their faces in
// scratch space and allocate group lists only for actual splits. Visit
// the seeds and emit the runs in drawing order to preserve part IDs.
const labels=new Uint8Array(64),stack=new Uint8Array(64);
function fittings(runs){
 const n=runs.length;
 if(n>=64)return islands(runs,1);
 labels.fill(0,0,n);
 let left=n,count=0;
 for(let i=0;left;i++){
  if(labels[i])continue;
  labels[i]=++count;stack[0]=i;left--;
  for(let top=1;top&&left;){
   const a=runs[stack[--top]];
   for(let j=i+1;j<n;j++){
    if(labels[j]||!touches(a,runs[j],1))continue;
    labels[j]=count;stack[top++]=j;left--;
   }
  }
 }
 if(count===1)return null;
 const groups=[];
 for(let i=0;i<count;i++)groups.push([]);
 for(let i=0;i<n;i++)groups[labels[i]-1].push(runs[i]);
 return groups;
}
// A site is assembled from material runs. Only load-carrying members
// supply reactions. A bookshelf or a pane never props up a storey.
export class Builder{
 constructor(){this.frames=[];this.nodes=[];this.bounds=null;this.origins=[];this.stock=new Stock();}
 frame(name){const f=new Frame(name);this.frames.push(f);return f;}
 add(kind,runs,frame=null,seat=0,opt={}){
  if(!runs.length)return;
  if(!this.complete&&!opt.solid&&kind==='furniture'&&runs.length>1){
   // The draughting pen may submit a whole room at once. It confers no
   // weld between two desks, or between a seat and the dresser behind it.
   const groups=fittings(runs);
   if(groups&&groups.length>1){
    const solid={...opt,solid:true};
    let first=null;
    for(const part of groups){
     const n=this.add(kind,part,frame,seat,solid);
     if(!first)first=n;
    }
    return first;
   }
  }
  const data=properties(runs);
  const n=new Part(this.nodes.length,kind,runs,seat,data,opt,data.bounds[1]*S);
  this.stock.add(n);this.nodes.push(n);if(frame)frame.add(n,runs);
  return n;
 }
 // Reuse static drawings only. Every round still gets new parts, inertia,
 // bounds, post sockets and its own cutting table. Never keep a live part.
 storeys(f,draw){
  const plans=this.floorPlans;
  if(!plans||this.complete||f.nodes.length)return draw();
  const plan=plans.get(f.name);
  if(plan){
   const start=this.stock.stamp(plan.table);
   if(start<0)return draw();
   for(const a of plan.parts){
    const data={...a.data,bounds:a.data.bounds.slice()};
    const n=new Part(this.nodes.length,a.kind,null,a.seat,data,a,a.base);
    n.table=this.stock;n.from=start+a.from;n.size=a.size;
    this.nodes.push(n);f.add(n);
   }
   return;
  }
  const start=this.stock.used,first=this.nodes.length;
  draw();
  // Special fittings, sub-cell work and separately anchored structures
  // stay on the normal path, as do drawings spanning multiple frames.
  if(f.nodes.length!==this.nodes.length-first||f.nodes.some(n=>
   n.table!==this.stock||n.own||n.anchor||n.pinned||n.role||n.vessel||n.surface||n.shoes))return;
  const parts=f.nodes.map(({from,size,kind,seat,bay,tag,strength,base,data})=>({
   from:from-start,size,kind,seat,bay,tag,strength,base,data:{...data,bounds:data.bounds.slice()}
  }));
  plans.set(f.name,{parts,table:this.stock.drawing(start)});
 }
 ready(){
  this.complete=true;
  for(const f of this.frames)f.recompute();
  return this;
 }
}
