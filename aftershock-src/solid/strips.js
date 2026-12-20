import {spalls,atlas} from './clasts.js';
import {pebbleSize,pebbleSlots,pebblePatterns,spallSize,spallSlots,spallPatterns} from './orders.js';
// The tessellation is a fixed set of shapes shared by all particles. Expand each order once, before the first draw.
// Projection plane and face tint live on the provoking vertex.
// A shape some pixels wide is drawn as four faces. They stand on four
// corners of its own, far apart, and are grown about their middle until
// the four have the area that the whole shape had. Five rows each: the
// corners with the plane and tint of the face they begin, and then the
// radius about the shape's origin, for the whole shape and for the four.
function chips(data,words,shapes,stride,out){
 const at=new Float32Array(3*stride),sub=(a,b)=>[at[3*a]-at[3*b],at[3*a+1]-at[3*b+1],at[3*a+2]-at[3*b+2]];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const area=(a,b,c)=>Math.hypot(...cross(sub(b,a),sub(c,a)));
 const farthest=f=>{let k=0,most=-1;for(let j=0;j<stride;j++){const d=f(j);if(d>most){most=d;k=j;}}return k;};
 for(let i=0;i<shapes;i++){
  const base=words+i*stride*4;let whole=0,reach=0;
  for(let j=0;j<stride;j++){
   for(let c=0;c<3;c++)at[3*j+c]=data[base+4*j+c];
   reach=Math.max(reach,Math.hypot(at[3*j],at[3*j+1],at[3*j+2]));
   if(j>1)whole+=area(j-2,j-1,j);
  }
  const length=(a,b)=>Math.hypot(...sub(a,b));
  const a=farthest(j=>length(j,0)),b=farthest(j=>length(j,a)),c=farthest(j=>area(a,b,j));
  const n=cross(sub(b,a),sub(c,a)),d=farthest(j=>{const e=sub(j,a);return Math.abs(e[0]*n[0]+e[1]*n[1]+e[2]*n[2]);});
  const four=[a,b,c,d],grow=Math.sqrt(whole/Math.max(1e-9,area(a,b,c)+area(b,c,d)+area(c,d,a)+area(d,a,b)));
  const mid=[0,1,2].map(k=>four.reduce((s,j)=>s+at[3*j+k]*.25,0));
  let p=out+i*20,wide=0;
  for(const j of four){
   const q=mid.map((m,k)=>m+(at[3*j+k]-m)*Math.min(grow,1.7));
   wide=Math.max(wide,Math.hypot(...q));
   data[p++]=q[0];data[p++]=q[1];data[p++]=q[2];data[p++]=data[base+4*j+3];
  }
  data[p]=reach;data[p+1]=wide;
 }
}
function strips(src,words,sourceSize,slots,patterns,stride){
 const index=new Uint8Array(128);
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
 for(let i=0;i<64;i++)index[chars.charCodeAt(i)]=i;
 const at=(s,j)=>(index[s.charCodeAt(j*2)]<<6)|index[s.charCodeAt(2*j+1)];
 const shapes=slots.length/2,data=new Float32Array(words+shapes*4*(stride+5));
 data.set(src.subarray(0,words));
 let p=words;
 for(let i=0;i<shapes;i++){
  const pattern=patterns[at(slots,i)],base=words+i*sourceSize*4;
  for(let j=0;j<stride;j++){
   const key=at(pattern,j);
   const vertex=base+(key>>4)*4;
   data[p++]=src[vertex];data[p++]=src[vertex+1];data[p++]=src[vertex+2];
   data[p++]=src[base+(key&15)*12+3];
  }
 }
 chips(data,words,shapes,stride,p);
 return data;
}
export function spallStrips(){return strips(spalls(),0,24,spallSlots,spallPatterns,spallSize);}
export function clastStrips(){return strips(atlas(),64*4,42,pebbleSlots,pebblePatterns,pebbleSize);}
