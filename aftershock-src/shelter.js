import {decodeRun} from './solid/runs.js';
// An intact patch can screen its own glass. Use only ordinary opaque
// boxes from its actual draw. A cut removes the patch from fixed on
// the same display and the old record can never vote for its successor.
const index=new WeakMap();
function blockers(row){
 let walls=index.get(row);
 if(walls)return walls;
 const data=row.src;
 walls=[];
 for(let i=0;i<data.length;i+=4){
  // No pressed, bent, posed or specially profiled material.
  if(!data[i+3]||data[i+3]>=64)continue;
  const b=decodeRun(data,i);
  const a=b[3]-b[0],h=b[4]-b[1],d=b[5]-b[2];
  const area=a*h+h*d+d*a;
  if(area<820||Math.min(a,h,d)<1)continue;
  const p=b.map((x,k)=>x*.0125+(k<3?.004:-.004));
  walls.push({x:p[0],y:p[1],z:p[2],X:p[3],Y:p[4],Z:p[5],area});
 }
 walls.sort((a,b)=>b.area-a.area);
 if(walls.length>24)walls.length=24;
 index.set(row,walls);
 return walls;
}
function inv(d){return 1/(d||1e-16);}
function hit(x,y,z,ix,iy,iz,b){
 const l=(b.x-x)*ix,h=(b.X-x)*ix;
 const a=(b.y-y)*iy,d=(b.Y-y)*iy;
 const u=(b.z-z)*iz,v=(b.Z-z)*iz;
 // Test the strict interior before the glass. The entry must clear
 // the eye's near plane as well as every border of the occluder.
 const enter=Math.max(Math.min(l,h),Math.min(a,d),Math.min(u,v));
 return enter>.047&&enter<Math.min(.99986,Math.max(l,h),Math.max(a,d),Math.max(u,v));
}
export function sheltered(row,eye,axis,face,u,h,r,w){
 if(!row?.src||row.src.length>16384||r+w>4.5)return false;
 const x=eye.x,y=eye.y,z=eye.z;
 if(Math.abs((axis?z:x)-face)<6)return false;
 const list=blockers(row);
 if(!list.length)return false;
 const across=inv(face-(axis?z:x));
 let visits=0;
 function covers(a,l,b,t){
  if(++visits>112)return false;
  const U=inv(a-(axis?x:z)),V=inv(b-(axis?x:z)),P=inv(l-y),Q=inv(t-y);
  const i=axis?U:across,j=axis?V:across,k=axis?across:U,m=axis?across:V;
  let union=0;
  for(let q=0;q<list.length;q++){
   const block=list[q];
   const bits=hit(x,y,z,i,P,k,block)|hit(x,y,z,i,Q,k,block)<<1|
       hit(x,y,z,j,P,m,block)<<2|hit(x,y,z,j,Q,m,block)<<3;
   // The cone through a convex box is convex. A single box must
   // cover all four corners of a tile. Four different hits are
   // insufficient, even when the gap between them is subpixel.
   if(bits===15)return true;
   union|=bits;
  }
  if(union!==15||Math.max(b-a,t-l)<.024)return false;
  if(b-a>t-l){
   const c=(a+b)*.5;
   return covers(a,l,c,t)&&covers(c,l,b,t);
  }
  const c=(l+t)*.5;
  return covers(a,l,b,c)&&covers(a,c,b,t);
 }
 return covers(u-r-.003,h-w-.003,u+r+.003,h+w+.003);
}
