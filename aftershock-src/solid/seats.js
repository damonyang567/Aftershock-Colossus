// Intersect the surviving material on both sides of a joint. A thin
// air gap must break the contact even if it is only 1/8 of a cell.
// Overlapping finishes or two adjacent bays count only once.
import {S,U} from './runs.js';
import {bucket} from './space.js';
import {rank} from './rank.js';
const strips=new Int32Array(2*2048);
// The ends in X of the spans that reach the face, two a span: where it begins
// and where it ends, with the strips in Z that both of them cover.
let ends=new Float64Array(512),lows=new Float64Array(256),highs=new Float64Array(256),order=new Uint32Array(512),edges=0;
function grow(){
 const wide=a=>{const b=new a.constructor(a.length*2);b.set(a);return b;};
 ends=wide(ends);lows=wide(lows);highs=wide(highs);order=wide(order);
}
function edge(f,y,a,upper,side){
 if(upper?a[1]>y||a[4]<=y:a[1]>=y||a[4]<y)return;
 const l=Math.max(f[0],a[0]),r=Math.min(f[3],a[3]);
 const z=Math.max(f[2],a[2]),Z=Math.min(f[5],a[5]);
 if(l>=r||z>=Z)return;
 if(edges===ends.length)grow();
 lows[edges>>1]=16*(z-f[2])+side;highs[edges>>1]=16*(Z-f[2])+side;
 ends[edges++]=l;ends[edges++]=r;
}
function cover(f,y,runs,upper,side){for(let i=0;i<runs.length;i++)edge(f,y,runs[i],upper,side);}
const bears=(n,p)=>n!==p&&!n.loose&&(n.kind==='road'||n.kind==='slab'||n.kind==='beam'||n.kind==='patch'||n.pinned);
export function contactArea(space,p,top,patch=null){
 const f=p.socket,w=f[3]-f[0],d=f[5]-f[2];
 const y=top?f[4]:f[1];
 edges=0;cover(f,y,p.runs,!top,0);
 if(!edges)return 0;
 if(patch)cover(f,y,patch.runs,top,1);
 else{
  const x0=Math.floor(f[0]/U),x1=Math.ceil(f[3]/U)-1,z0=Math.floor(f[2]/U),z1=Math.ceil(f[5]/U)-1;
  const reach=Math.max(w,d)*S*.5+.027;
  if(space.table&&x0>=Math.floor(p.x-reach)&&x1<=p.x+reach&&z0>=Math.floor(p.z-reach)&&z1<=p.z+reach){
   // Only the layer immediately on the far side of this face can
   // carry a load. A span crossing several buckets is counted in
   // its first overlap with the socket. Keep exact fractional edges.
   const layer=top?Math.floor(y/U):Math.ceil(y/U)-1;
   for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    const list=space.table.get(bucket(x,layer,z));if(!list)continue;
    for(let i=0;i<list.length;i++){
     const {a,owner}=list[i];
     if(x>x0&&a[0]<x*U||z>z0&&a[2]<z*U||!bears(owner,p))continue;
     edge(f,y,a,top,1);
    }
   }
  }else{
   const nodes=new Set();space.gather(p.x,y*S,p.z,reach,nodes);
   for(const n of nodes)if(bears(n,p))cover(f,y,n.runs,top,1);
  }
 }
 // Sweep endpoints in X. Each strip holds a separate coverage count
 // for the post and the material that actually meets its end face.
 // Before sorting, each pair of X edges shares its Z endpoints.
 // Bit zero selects the side. The lowest other bit across all cuts
 // gives a common stride where every strip has identical coverage
 // within its block. Fall back to single strips for irregular cuts.
 let mask=0;
 if(d>.125&&16*d<=strips.length)for(let j=0;j<edges>>1;j++){
  const lo=lows[j],hi=highs[j];
  if(!Number.isInteger(lo)||!Number.isInteger(hi)||((lo^hi)&1)||lo<0||hi>strips.length+1){mask=0;break;}
  mask|=(lo|hi)&~1;
  if(mask&2)break;
 }
 const stride=(mask&-mask)||2,span=stride>>1;
 const count=16*d<=strips.length?strips:new Int32Array(16*d);
 for(let i=0;i<edges;i++)order[i]=i;
 rank(order,ends,edges);
 let width=0,area=0,x=0,lever=0,mx=0,mz=0;
 for(let k=0;k<edges;k++){
  const e=order[k],at=ends[e],w=at-x;
  if(patch){mx+=w*width*(x+at)*.5;mz+=w*lever;}
  area+=w*width;x=at;
  const step=e&1?-1:1,to=highs[e>>1];
  for(let i=lows[e>>1];i<to;i+=stride){
   count[i]+=step;
   if(count[i^1]&&count[i]===(step>0?1:0)){
    // Sum of the strip centers is the span times its midpoint.
    width+=step*span;if(patch)lever+=step*span*((i>>1)+span*.5);
   }
  }
 }
 if(patch&&area>0){patch.x=mx/area*S;patch.z=(f[2]+mz/area*.125)*S;}
 return area*.125*S*S;
}
export function seatPost(s,p){
 if(p.loose||p.failed||!p.section)return;
 // A departing deck still bears on its column while the joint is
 // closed, although its cells now live in the moving lattice.
 const low=contactArea(s.field,p,false),high=p.activeSeat?p.bearing:contactArea(s.field,p,true);
 const area=Math.min(p.initial,low,high);
 if(Math.abs(area-p.bearing)<.00001)return;
 s.wakeSeat(p);
 p.bearing=area;p.area=Math.min(area,p.section);p.frame.dirty=true;p.frame.revision++;
 if(low<.0008){
  // A hanging pier follows the floor on its head until that bond breaks.
  const runs=p.runs,frame=p.frame;
  if(high>.016&&frame.levels[p.seat]?.support){
   s.edit(p,[]);s.hangCapital(p,runs);
  }else{
   s.unpin(p);s.add([{runs,kind:'rubble',seat:p.seat,bay:p.bay}]);
  }
 }
}
