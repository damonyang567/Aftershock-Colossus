// The solver's packed bed describes the continuous fill. Separate,
// settled chunks can protrude above it or rest on a broken slab.
// Use the same material, orientation and model as the gravel draw.
import {atlas} from './solid/clasts.js';
import {skim} from './solid/cover.js';
import {plant} from './solid/matter.js';
let mesh=null;
const boxes=[];
let saved=null,version=-1,used=0,sx=0,sy=0,sz=0;
export function looseFooting(view,out,x,y,z){
 if(!view?.last)return;
 // Nearby step, shoulder and landing checks reuse one scratch list
 // until a chunk changes or the player leaves its safety margin.
 if(view===saved&&view.revision===version&&Math.abs(x-sx)<.18&&Math.abs(z-sz)<.18&&Math.abs(y-sy)<.18){
  for(let i=0;i<used;i++)out.push(boxes[i]);
  return;
 }
 saved=view;version=view.revision;used=0;sx=x;sy=y;sz=z;
 const data=view.data,shift=view.shiftZ||0,localZ=z-shift;
 // Only tiles touching the local walk sweep plus the largest fragment.
 const wide=view.wide,metro=wide===2,step=metro?4:wide?2:1,tile=step*16,ox=step*128,oz=wide?ox:176;
 const i0=Math.max(0,Math.floor((x+ox-2.25)/tile)),i1=Math.min(15,Math.floor((x+ox+2.25)/tile));
 const j0=Math.max(0,Math.floor((localZ+oz-2.25)/tile)),j1=Math.min(15,Math.floor((localZ+oz+2.25)/tile));
 const X=(x+ox)*256,Z=(localZ+oz)*256;
 function range(first,end){
  for(let i=3*first;i<3*end;i+=3){
   const c=data[i+2];
   if(!(c>>>31)||(c&65535)<600)continue;
   const a=data[i],px=step*(a&65535)+(wide?data[i+1]>>>22&1:0)+(metro?c>>>15&2:0);
   const pz=step*(a>>>16)+(wide?data[i+1]>>>23&1:0)+(metro?c>>>29&2:0);
   if(Math.abs(px-X)>576||Math.abs(pz-Z)>576)continue;
   const b=data[i+1],mat=(b>>>16)&63;
   if(!mat||plant(mat))continue;
   const cy=((b&65535)-4096)/256;
   if(cy<y-2||cy>y+4.6)continue;
   const table=mesh||(mesh=atlas()),m=mat*4,d=(c&65535)/16384;
   const scale=Math.min(table[m+2],d*table[m+3]),base=cy-table[m+1]*d;
   const id=(c>>>17)&(metro?8191:16383);
   const seed=Math.fround(id*Math.fround(.6180339887));
   const angle=(b>>>24)*.0245436926+2*Math.PI*(seed-Math.floor(seed));
   const u=Math.cos(angle)*scale,v=Math.sin(angle)*scale;
   const start=256+(table[m]*64+(id&63))*168;
   let l=Infinity,r=-Infinity,f=Infinity,h=-Infinity,lo=Infinity,hi=-Infinity;
   for(let j=start;j<start+168;j+=4){
    const dx=table[j]*u+table[j+2]*v,dz=table[j+2]*u-table[j]*v;
    l=Math.min(l,dx);r=Math.max(r,dx);f=Math.min(f,dz);h=Math.max(h,dz);
    lo=Math.min(lo,table[j+1]);hi=Math.max(hi,table[j+1]);
   }
   const top=base+hi*scale,bottom=base+lo*scale;
   if(top-bottom<skim||top<y-1.4||bottom>y+2.8)continue;
   const cx=px/256-ox,cz=pz/256-oz+shift;
   if(cx+r<x-1.15||cx+l>x+1.15||cz+h<z-1.15||cz+f>z+1.15)continue;
   const q=boxes[used]||(boxes[used]=new Float64Array(7));used++;
   q[0]=(cx+l)*80;q[1]=bottom*80;q[2]=(cz+f)*80;
   q[3]=(cx+r)*80;q[4]=top*80;q[5]=(cz+h)*80;q[6]=mat;
   out.push(q);
  }
 }
 const plots=new Set();
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(view.kept[i+j*16])plots.add(view.plot[i+j*16]);
 for(const r of plots)range(view.start[r],view.start[r]+view.rest[r]);
}
