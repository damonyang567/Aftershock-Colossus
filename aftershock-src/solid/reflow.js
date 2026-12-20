import {carve} from './lattice.js';
import {U,merge,distance2} from './runs.js';
import {seams} from './seams.js';
import {environment} from './conditions.js';
import {limit} from './matter.js';
import {compare} from './paving.js';
// Keep a conservative map of possible joining faces. Road stock and
// sidewalk slabs never share an owner. Several materials may share a
// mask channel: they still need equal material to pass the final weld.
const tile=U/5,chan=m=>m===16?0:m===4||m===20?1:2;
function frontier(n){
 const a=n.bounds,x=Math.floor(a[0]/tile),z=Math.floor(a[2]/tile);
 const dx=Math.floor(a[3]/tile)-x+1,dz=Math.floor(a[5]/tile)-z+1,sz=dx*dz;
 return {x,z,dz,bias:-x-z*dx,dx,sz,mask:new Uint32Array(sz*3),runs:null};
}
// Corners of a merged rectangular run always come from its constituents.
// A collision in either the horizontal grid or this height mask only
// includes an extra candidate. The lattice still checks exact faces.
function heights(a){
 const lo=a[1]*8|0,hi=a[4]*8|0;
 return 1<<(lo^(lo>>>5))|1<<(hi^(hi>>>5));
}
function pending(q,b,a){
 const x=Math.floor(a[0]/tile),X=Math.floor(a[3]/tile),d=q.dx;
 const z=Math.floor(a[2]/tile)*d,Z=Math.floor(a[5]/tile)*d;
 const k=q.bias+chan(a[6])*q.sz;
 const bits=heights(a);
 b[x+z+k]|=bits;b[X+z+k]|=bits;b[x+Z+k]|=bits;b[X+Z+k]|=bits;
}
// Before the first merge of a stable box, it meets a box containing
// at least one active constituent. Earlier passes extended only the
// transverse axes, so that constituent spans this joining axis in
// full. Their common face therefore contains one of its corners.
// For X and Z the two heights match. For Y one height is shared.
function covers(q,grid,a){
 const x=Math.floor(a[0]/tile),X=Math.floor(a[3]/tile);
 const d=q.dx,k=q.bias+chan(a[6])*q.sz+x;
 const z=Math.floor(a[2]/tile)*d+k,Z=Math.floor(a[5]/tile)*d+k,bits=heights(a);
 if(grid[z]&bits)return true;
 if(z===Z&&x===X)return false;
 for(let v=z;v<=Z;v+=d)
  for(let j=v+(v===z),end=v+X-x;j<=end;j++)if(grid[j]&bits)return true;
 return false;
}
function gather(cells,old,x,y,z,R,I,rr){
 const near=[];
 for(const c of cells){
  const dx=Math.max(0,Math.abs(x-((c.col&127)-63.5)*U)-U*.5);
  const dy=Math.max(0,Math.abs(y-(c.y+.5)*U)-U*.5);
  const dz=Math.max(0,Math.abs(z-((c.col>>7)-159.5)*U)-U*.5);
  if(dx*dx+dy*dy+dz*dz>rr+1e-5)continue;
  for(const item of c.old){
   const i=item.order;
   if(I[i])continue;
   const a=item.a;
   if(a[6]!==1&&distance2(a,x,y,z)<=R[a[6]])I[i]=1;
  }
 }
 for(let i=0;i<old.length;i++)if(I[i])near.push(old[i]);
 return near;
}
// A closed high face can occupy the first corner of the next metre.
// Search that corner too, even though the ray index is half-open.
function active(q,grid,col){
 const x=(col&127)*5-320-q.x,z=(col>>7)*5-800-q.z,d=q.dx,n=q.sz;
 const l=Math.max(x,0),h=Math.min(x+5,d-1),s=Math.min(z+5,q.dz-1);
 for(let v=Math.max(z,0);v<=s;v++)for(let j=v*d+l,k=v*d+h;j<=k;j++)
  if(grid[j]|grid[j+n]|grid[j+n+n])return true;
 return false;
}
function capture(i,cells,keep,cut){
 this.cells=cells;this.keep=keep;this.cut=cut;
}
// Match the cutter's outer limits for each exposed layer of the road.
function reach(r,mode,m){
 const R=mode===1?r:mode===2?r*.93:r*limit(1.215-Math.sqrt(environment.book.hardness[m])*.198,.61,1.18);
 if((m===7||m===25||m===26)&&mode!==1&&mode!==2&&R>=22)return Math.max((R*1.36+14)**2,(r*1.083)**2);
 const rough=mode===1?Math.min(1.2,R*.14):Math.min(39,R*.295);
 const band=mode===0||mode===1?rough*.678+Math.min(R*.04,1.97):rough*.5;
 return Math.max((R+band)**2,(r*1.083)**2);
}
export function firstMask(bounds,old,keep,p,r){
 const x=p[0]*U,y=p[1]*U,z=p[2]*U,smoke=(r*1.082*U)**2;
 const q=frontier({bounds});
 // The old avenue has five materials. Beaches, parkland, boardwalks
 // and promenade tiles have different resistances. Record the palette
 // during this one-time pass. A cut can remove layers but never add one.
 const palette=q.palette=[];
 let i=0,last=-1;
 for(const a of keep){
  const m=a[6];
  if(m!==last){last=m;if(m!==1&&!palette.includes(m))palette.push(m);}
  while(i<old.length&&compare(old[i],a)<0)i++;
  if(a!==old[i]||distance2(a,x,y,z)<=smoke)pending(q,q.mask,a);
 }
 return q;
}
export function resurface(n,p,r,seed,mode,forecast=null){
 const old=n.runs,N=old.length;
 if(N<3500||!n.pinned||!n.pavement)return forecast;
 const x=p[0]*U,y=p[1]*U,z=p[2]*U;
 const smoke=(r*1.082*U)**2;
 let q=n.frontier;
 if(!q||!q.palette||q.runs!==old){
  const res=forecast||carve(old,p,r,seed,mode,2);
  if(!res.cells||res.keep.length<3500)return res;
  q=res.frontier||firstMask(n.bounds,old,res.keep,p,r);
  n.frontier=q;q.runs=res.keep;
  return res;
 }
 const I=new Uint8Array(N),cells=n.pavement.used;
 const R=new Float64Array(64);
 let rr=0;
 for(const m of q.palette)rr=Math.max(rr,R[m]=reach(r*U,mode,m));
 const near=gather(cells,old,x,y,z,R,I,rr);
 if(!near.length)return {keep:old,cut:[],cells:0};
 // Stop the ordinary staged cut at the compression boundary. Since
 // the near inputs retain canonical order, detached stock has exactly
 // the same traversal, cells and seam connections as a full cut.
 const job={stack:[],index:0,cells:0,capture};
 const early=carve(near,p,r,seed,mode,2,job,0x7fffffff);
 if(early)return early.cells?null:{keep:old,cut:[],cells:0};
 if(!job.phase||job.keep.length+N-near.length<=28)return null;
 // Two unchanged, unscorched boxes surviving all three axes could
 // not join each other. Only prior pending stock, new stock and
 // neighbors whose faces might cover their corners need this pass.
 const raw=job.keep,grid=q.mask;
 for(const a of raw)pending(q,grid,a);
 let removed=near.length;
 for(const c of cells){
  if(!active(q,grid,c.col))continue;
  for(const item of c.old){
   const a=item.a,i=item.order;
   if(!I[i]&&a[6]!==1&&covers(q,grid,a)){I[i]=2;removed++;raw.push(a);}
  }
 }
 const local=merge(raw),keep=new Array(local.length+N-removed);
 let k=0,j=0;
 const next=new Uint32Array(grid.length);
 for(let i=0;i<N;i++){
  const a=old[i];
  while(j<local.length&&compare(local[j],a)<0){
   const b=local[j++];keep[k++]=b;pending(q,next,b);
  }
  if(!I[i]){keep[k++]=a;continue;}
  if(j<local.length&&local[j]===a){
   keep[k++]=a;j++;
   if(I[i]===1&&distance2(a,x,y,z)<=smoke)pending(q,next,a);
  }
 }
 while(j<local.length){const b=local[j++];keep[k++]=b;pending(q,next,b);}
 q.runs=keep;q.mask=next;
 return {keep,cut:job.connect?seams(job.cut):job.cut,cells:job.cells,local};
}
