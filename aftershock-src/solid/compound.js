// Tight two-pass index in the rest frame of a compound. Subdivision is
// proportional to the number of spans, and never paid for empty city
// blocks. Cells store contiguous offsets rather than linked objects.
// Lookups keep insertion order so that shared edges resolve identically
// before and after a rebuild or a multiplayer replay.
import {U,rayBox} from './runs.js';
import {plant} from './matter.js';
// Builders are synchronous. Share the temporary cell limits for
// ordinary fragments without retaining an exceptionally large one.
let scratch=new Int32Array(1024);
function work(runs){
 if(runs>=65536)return new Int32Array(runs*6);
 if(scratch.length<runs*6)scratch=new Int32Array(runs*8);
 return scratch;
}
export class CompoundIndex{
 constructor(shape,bounds){
  const {runs}=shape;
  const nx=bounds[3]-bounds[0],ny=bounds[4]-bounds[1],nz=bounds[5]-bounds[2];
  const cap=Math.max(224,Math.min(43168,runs.length*20));
  let size=runs.length>56?10:17;
  while(Math.ceil(nx/size)*Math.ceil(ny/size)*Math.ceil(nz/size)>cap)size+=3;
  this.x=bounds[0];this.y=bounds[1];this.z=bounds[2];this.scale=1/size;
  const w=Math.ceil(nx/size),h=Math.ceil(ny/size),d=Math.ceil(nz/size),row=w*d;
  this.w=w;this.h=h;this.d=d;this.row=row;
  // A run can enter a cell only once. Small compounds can count
  // in 16 bits even if their final number of entries is larger.
  const small=runs.length<65536;
  const counts=small?new Uint16Array(row*h+1):new Uint32Array(row*h+1);
  let entries=0;
  // Keep original rank, including gaps for non-bearing vegetation.
  const cuts=work(runs.length);
  this.shape=shape;
  // Six floats per run. Eighth-cell coordinates in the signed world
  // range are exact. Check Y first for the many flat floor sections.
  // Only chase the original span after the point has actually hit it.
  const spans=this.spans=new Float32Array(runs.length*6);
  for(let n=0;n<runs.length;n++){
   const a=runs[n],k=n*6;
   // Invert the Y interval, so the second pass ignores this run.
   if(plant(a[6])){this.leafy=true;cuts[k+1]=1;cuts[k+4]=0;continue;}
   const loX=Math.floor((a[0]-this.x)/size),loY=Math.floor((a[1]-this.y)/size),loZ=Math.floor((a[2]-this.z)/size);
   const hiX=Math.ceil((a[3]-this.x)/size)-1,hiY=Math.ceil((a[4]-this.y)/size)-1,hiZ=Math.ceil((a[5]-this.z)/size)-1;
   spans[k]=a[1];spans[k+1]=a[4];spans[k+2]=a[0];spans[k+3]=a[3];spans[k+4]=a[2];spans[k+5]=a[5];
   cuts[k]=loX;cuts[k+1]=loY;cuts[k+2]=loZ;cuts[k+3]=hiX;cuts[k+4]=hiY;cuts[k+5]=hiZ;
   for(let j=loY;j<=hiY;j++)for(let z=loZ;z<=hiZ;z++){
    const off=j*row+z*w;
    entries+=hiX-loX+1;
    for(let i=loX;i<=hiX;i++)counts[off+i]++;
   }
  }
  const start=this.start=small&&entries>65535?new Uint32Array(counts):counts;
  let total=0;
  for(let j=0;j<start.length;j++){total+=start[j];start[j]=total;}
  const ids=this.ids=runs.length<65536?new Uint16Array(total):new Uint32Array(total);
  for(let n=runs.length-1;n>=0;n--){
   const k=n*6,x=cuts[k],X=cuts[k+3],Y=cuts[k+4],Z=cuts[k+5];
   for(let j=cuts[k+1];j<=Y;j++)for(let z=cuts[k+2];z<=Z;z++){
    const off=j*row+z*w;
    for(let i=x;i<=X;i++)ids[--start[off+i]]=n;
   }
  }
 }
 // A short blade stroke intersects only a thin portion of a pressed
 // body. Walk the intersected grid rows along the longest ray axis.
 // Test the original spans, including ties along both sides of seams.
 stroke(x,y,z,ix,iy,iz,far){
  const k=this.scale*U;
  const px=x*k-this.x*this.scale,py=y*k-this.y*this.scale,pz=z*k-this.z*this.scale;
  const dx=k*far/ix,dy=k*far/iy,dz=k*far/iz;
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))));
  const ex=dx/count,ey=dy/count,ez=dz/count;
  const lx=px+Math.min(0,ex)-1e-7,ly=py+Math.min(0,ey)-1e-7,lz=pz+Math.min(0,ez)-1e-7;
  const hx=px+Math.max(0,ex)+1e-7,hy=py+Math.max(0,ey)+1e-7,hz=pz+Math.max(0,ez)+1e-7;
  let hit=null,rank=-1;
  const {w,h,d,row,start,ids,shape}=this;
  for(let step=0;step<count;step++){
   const X=Math.min(w-1,Math.floor(hx+step*ex)),Y=Math.min(h-1,Math.floor(hy+step*ey)),Z=Math.min(d-1,Math.floor(hz+step*ez));
   const i=Math.max(0,Math.floor(lx+step*ex)),j=Math.max(0,Math.floor(ly+step*ey)),l=Math.max(0,Math.floor(lz+step*ez));
   if(i>X||j>Y||l>Z)continue;
   for(let b=j;b<=Y;b++)for(let c=l;c<=Z;c++){
    const base=b*row+c*w;
    for(let u=start[base+i],end=start[base+X+1];u<end;u++){
     const index=ids[u];
     const q=rayBox(shape.span(index),x,y,z,ix,iy,iz,far);
     if(q&&(q.d<far||index>rank)){rank=index;hit=q;far=q.d;}
    }
   }
  }
  return hit;
 }
 span(x,y,z){
  const n=this.lookup(x,y,z);
  return n<0?null:this.shape.span(n);
 }
 lookup(x,y,z){
  const u=x*U,v=y*U,w=z*U;
  const i=Math.floor((u-this.x)*this.scale),j=Math.floor((v-this.y)*this.scale),k=Math.floor((w-this.z)*this.scale);
  if(i<0||j<0||k<0||i>=this.w||j>=this.h||k>=this.d)return -1;
  const cell=i+j*this.row+k*this.w,stop=this.start[cell+1];
  const f=this.spans,ids=this.ids;
  for(let p=this.start[cell];p<stop;p++){
   const n=ids[p],a=n*6;
   if(v>=f[a]&&v<f[a+1]&&u>=f[a+2]&&u<f[a+3]&&w>=f[a+4]&&w<f[a+5])return n;
  }
  return -1;
 }
}
