// The public geometry interface is in metres. Internally one unit is
// 12.5 mm. An eighth is exact through CSG, mass, aiming and transfers.
import {merge,subtract,dims,properties,U,V} from './runs.js';
import {matter} from './matter.js';
export const precision=1/(8*U);
const quantize=x=>Math.round(x*(8*U))/8;
export function point(v){
 if(!v||v.length!==3||!Number.isFinite(v[0])||!Number.isFinite(v[1])||!Number.isFinite(v[2]))throw new TypeError('Expected three finite coordinates');
 return v;
}
export function modelBounds(lo,hi){
 const a=[...Array.from(point(lo),quantize),...Array.from(point(hi),quantize)];
 for(let i=0;i<3;i++){
  if(a[i]<(i===1?-16384:-32768)||a[i+3]>32767||a[i]>=a[i+3])throw new RangeError('Empty or out-of-range solid');
 }
 return a;
}
export function material(m){
 if(!Number.isInteger(m)||m<1||m>=matter.length)throw new RangeError('Unknown material '+m);
 return m;
}
function apart(a,b){
 return a[0]>=b[3]||a[3]<=b[0]||a[1]>=b[4]||a[4]<=b[1]||a[2]>=b[5]||a[5]<=b[2];
}
// Keep overlap out of the mass and contact solver. Existing material
// wins on union. A cutter removes material of any type.
// On a densely carved surface, subtracting each chip from every
// temporary strip can produce quadratic work. Recursively split the
// *new* stock with the local cutter list, discarding covered regions
// without enumerating their individual voxels.
function exclude(run,cuts,out){
 const active=[];
 const lo=[1e6,1e6,1e6],hi=[-1e6,-1e6,-1e6];
 for(const a of cuts){
  if(apart(run,a))continue;
  let covered=true;
  for(let j=0;j<3;j++){
   if(a[j]>run[j]){lo[j]=Math.min(lo[j],a[j]);hi[j]=Math.max(hi[j],a[j]);covered=false;}
   if(a[j+3]<run[j+3]){lo[j]=Math.min(lo[j],a[j+3]);hi[j]=Math.max(hi[j],a[j+3]);covered=false;}
  }
  if(covered)return;
  active.push(a);
 }
 if(!active.length){out.push(run);return;}
 if(active.length===1){subtract(run,active[0],out,[]);return;}
 let k=0;
 for(let j=1;j<3;j++)if(hi[j]-lo[j]>hi[k]-lo[k])k=j;
 const pivot=Math.round((lo[k]+hi[k])*4)/8;
 const low=run.slice(),high=run.slice();
 low[k+3]=pivot;high[k]=pivot;
 exclude(low,active,out);exclude(high,active,out);
}
export function difference(parts,cuts){
 if(!parts.length||!cuts.length||apart(dims(parts),dims(cuts)))return parts;
 const out=[],scratch=[];
 if(cuts.length>48){
  for(const run of parts)exclude(run,cuts,out);
  return merge(out);
 }
 let a=[],b=[];
 for(const run of parts){
  a.push(run);
  for(const cut of cuts){
   if(apart(run,cut))continue;
   for(const v of a)subtract(v,cut,b,scratch);
   scratch.length=0;a.length=0;
   const t=a;a=b;b=t;
   if(!a.length)break;
  }
  for(const v of a)out.push(v);
  a.length=0;
 }
 return out;
}
export class Model{
 constructor(){this.runs=[];}
 // An imported model can be stamped repeatedly. Instances do not
 // retain mutable spans from their template.
 stamp(model,offset=[0,0,0]){
  const [x,y,z]=Array.from(point(offset),quantize),parts=[];
  for(const a of model.runs){
   const v=a.slice();v[0]+=x;v[1]+=y;v[2]+=z;v[3]+=x;v[4]+=y;v[5]+=z;
   if(v[0]<-32768||v[1]<-16384||v[2]<-32768||v[3]>32767||v[4]>32767||v[5]>32767)throw new RangeError('Instance outside lattice');
   parts.push(v);
  }
  return this.union(parts);
 }
 union(parts){
  const add=difference(parts,this.runs);
  for(const v of add)this.runs.push(v);
  return this;
 }
 remove(cutter){
  this.runs=merge(difference(this.runs,cutter.runs));
  return this;
 }
 box(lo,hi,m){
  const a=modelBounds(lo,hi);a.push(material(m));
  return this.union([a]);
 }
 // A field returns a material id at the centre of each cell, or
 // zero for air. Emit a row immediately, without a dense volume.
 field(lo,hi,pitch,sample){
  const [x,y,z,X,Y,Z]=modelBounds(lo,hi);
  const h=quantize(pitch);
  if(!Number.isFinite(h)||h<=0)throw new RangeError('Invalid sample spacing');
  const runs=[];
  for(let k=z;k<Z;k+=h)for(let j=y;j<Y;j+=h){
   const H=Math.min(Y,j+h),D=Math.min(Z,k+h);
   const vy=(j+H)/(2*U),vz=(k+D)/(2*U);
   let last=0,start=x;
   for(let i=x;i<X;i+=h){
    const m=sample((i+Math.min(X,i+h))/(2*U),vy,vz);
    if(m===last)continue;
    if(last)runs.push([start,j,k,i,H,D,last]);
    last=m===0?0:material(m);start=i;
   }
   if(last)runs.push([start,j,k,X,H,D,last]);
  }
  return this.union(merge(runs));
 }
 // Author terrain or layered objects without visiting empty space.
 // Columns run from low to high. Each triple is [bottom, top, material].
 layers(lo,hi,pitch,heights){
  const [x,,z,X,,Z]=modelBounds([lo[0],0,lo[1]],[hi[0],1,hi[1]]);
  const h=quantize(pitch),runs=[];
  if(!(h>0&&Number.isFinite(h)))throw new RangeError('Invalid layer spacing');
  for(let k=z;k<Z;k+=h)for(let i=x;i<X;i+=h){
   const u=Math.min(i+h,X),v=Math.min(k+h,Z);
   const strata=heights((i+u)/(2*U),(k+v)/(2*U));
   if(!strata)continue;
   if(strata.length%3)throw new RangeError('Expected layer triples');
   let at=-16384;
   for(let j=0;j<strata.length;j+=3){
    const a=quantize(strata[j]),b=quantize(strata[j+1]);
    if(!(a>=at&&b>=a&&b<=32767))throw new RangeError('Invalid or overlapping layers');
    if(b>a)runs.push([i,a,k,u,b,v,material(strata[j+2])]);
    at=b;
   }
  }
  return this.union(merge(runs));
 }
 ellipsoid(center,radii,m,pitch=1/U){
  const [x,y,z]=point(center),[a,b,c]=point(radii);
  material(m);
  if(a<=0||b<=0||c<=0)throw new RangeError('Invalid radius');
  return this.field([x-a,y-b,z-c],[x+a,y+b,z+c],pitch,
   (i,j,k)=>((i-x)/a)**2+((j-y)/b)**2+((k-z)/c)**2<=1?m:0);
 }
 measure(){
  const v=properties(this.runs);
  return {kg:v.kg,volume:v.cells*V,center:[v.x,v.y,v.z],spans:this.runs.length};
 }
}
export const model=()=>new Model();
