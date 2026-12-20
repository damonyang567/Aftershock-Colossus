// Damage by a broad forged head. Resolve the spherical indentation
// on the contact plane. Only the surface is sampled. Both halves of
// every chord retain their real material, gauge and exact volume.
import {environment} from './conditions.js';
import {hash,limit} from './matter.js';
import {seams} from './seams.js';
const U=80,edge=1/8,pitch=3/8;
function block(a,u,v,l,h,b,t){
 const p=a.slice();p[u]=l;p[u+3]=h;p[v]=b;p[v+3]=t;return p;
}
export function press(n,point,dir,head,seed){
 const x=Math.abs(dir[0]),y=Math.abs(dir[1]),z=Math.abs(dir[2]);
 const s=x>=y&&x>=z?0:y>=z?1:2,u=(s+1)%3,v=(s+2)%3,forward=dir[s]>0;
 const Y=point[u]*U,Z=point[v]*U,A=point[s]*U,R=head.size*U;
 const work=head.work*dir[s]*dir[s],keep=[],cut=[];
 let cells=0,backing=n.runs.length===1;
 if(!(R>0&&work>0))return {keep:n.runs,cut,cells};
 // A single struck face sets the bearing depth, including a facade
 // made out of many separate strips. Do not start a new crater at
 // every successive layer of timber, glass or plaster.
 let plane=A,nearest=.248*U,material=0;
 for(const a of n.runs){
  const y=Math.max(a[u]-Y,Y-a[u+3],0),z=Math.max(a[v]-Z,Z-a[v+3],0);
  const face=forward?a[s]:a[s+3],d=Math.abs(face-A)+Math.hypot(y,z);
  if(d>=nearest)continue;
  nearest=d;plane=face;material=a[6];
 }
 if(!material)return {keep:n.runs,cut,cells};
 const hardness=environment.book.hardness[material];
 const stress=n.kind==='post'?n.strength:Math.max(n.strength,14.6e6*hardness);
 // Solve crushing work = cap volume times bearing pressure. Some
 // kinetic work remains in the rebound, shear and building vibration.
 const volume=.57*work*U*U*U/(Math.PI*stress);
 let depth=Math.sqrt(volume/R);
 for(let j=0;j<3;j++)depth=Math.sqrt(volume/Math.max(R*.5,R-depth/3));
 depth=limit(depth,edge,R*.48);
 const reach=Math.sqrt(depth*(2*R-depth)),core=R-depth;
 const extent=reach+1.375;
 const y0=Math.floor((Y-extent)/pitch)*pitch,y1=Math.ceil((Y+extent)/pitch)*pitch;
 const z0=Math.floor((Z-extent)/pitch)*pitch,z1=Math.ceil((Z+extent)/pitch)*pitch;
 for(const a of n.runs){
  const m=a[6],limitA=forward?plane+depth+1:plane-depth-1;
  if(m===1||m===11||m===29||m===30||m===24||environment.book.hardness[m]>3.8||
   (forward?(a[s]>=limitA||a[s+3]<=plane):(a[s+3]<=limitA||a[s]>=plane))||
   a[u]>=y1||a[u+3]<=y0||a[v]>=z1||a[v+3]<=z0){
   keep.push(a);continue;
  }
  const start=Math.max(a[u],y0),stop=Math.min(a[u+3],y1),low=Math.max(a[v],z0),end=Math.min(a[v+3],z1);
  const at=keep.length,before=cells;
  // The untouched perimeter stays in at most four rectangles.
  if(start>a[u])keep.push(block(a,u,v,a[u],start,a[v],a[v+3]));
  if(stop<a[u+3])keep.push(block(a,u,v,stop,a[u+3],a[v],a[v+3]));
  if(low>a[v])keep.push(block(a,u,v,start,stop,a[v],low));
  if(end<a[v+3])keep.push(block(a,u,v,start,stop,end,a[v+3]));
  const front=forward?a[s]:a[s+3],inner=forward?a[s+3]:a[s];
  const sign=forward?1:-1,wall=Math.abs(front-inner);
  for(let k=start;k<stop;){
   const h=Math.min(stop,(Math.floor(k/pitch)+1)*pitch);
   const yy=(h+k)*.5-Y,rr=R*R-yy*yy;
   const row=Math.floor(k/1.875),left=hash(row,seed,785)-.5;
   let prior=-1,b=low,p=low;
   while(p<end){
    const t=Math.min(end,(Math.floor(p/pitch)+1)*pitch);
    const zz=(p+t)*.5-Z;
    const depth=Math.sqrt(Math.max(0,rr-zz*zz))-core;
    let width=0;
    if(depth>-.34){
     const grit=.58*(hash(row,Math.floor(p/1.875),seed)-.5)+.058*left+
                .119*(hash(k*8,p*8,seed+341)-.5);
     width=limit(Math.round((sign*(plane-front)+Math.max(0,depth+grit))/edge)*edge,0,wall);
    }
    if(prior>=0&&prior!==width){emitChord(k,h,b,p,prior);b=p;}
    p=t;prior=width;
   }
   emitChord(k,h,b,end,prior);k=h;
  }
  if(cells===before){keep.length=at;keep.push(a);}
  function emitChord(k,h,b,p,d){
   const stop=front+sign*d;
   if(d<wall){
    const t=block(a,u,v,k,h,b,p);
    t[forward?s:s+3]=stop;keep.push(t);
   }else backing=false;
   if(d>0){
    const t=block(a,u,v,k,h,b,p);t[forward?s+3:s]=stop;cut.push(t);
    cells+=d*(h-k)*(p-b);
   }
  }
 }
 if(!cells)return {keep:n.runs,cut:[],cells:0};
 const fixed=seams(keep);
 return {keep:fixed,cut:seams(cut),cells,groups:backing?[fixed]:null};
}
