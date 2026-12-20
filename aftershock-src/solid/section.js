// Joint faces are indexed in the slab's own lattice. Each bit is one
// cell through the structural thickness. Unlike the gross weight of a
// bay, these sections distinguish a cut at a seat from a hole in the
// centre, and a notch on the left from one on the right.
import {cell,S,fine} from './runs.js';
import {throat} from './frame.js';

const left=new Uint32Array(1024),right=new Uint32Array(1024);
function mask(out,runs,k,line,first,width,top,scale,words){
 const axis=2-k;
 out.fill(0,0,width*words);
 for(const r of runs){
  if(r[6]!==6&&r[6]!==8&&r[6]!==11)continue;
  if(r[k]>line||r[k+3]<=line)continue;
  const lo=Math.max(0,(top-r[4])*scale),hi=Math.min(19*scale,(top-r[1])*scale);
  if(hi<=lo)continue;
  const a=Math.max(0,(r[axis]-first)*scale),b=Math.min(width,(r[axis+3]-first)*scale);
  for(let j=lo>>>5;j*32<hi;j++){
   const bottom=Math.max(0,lo-32*j),end=Math.min(32,hi-32*j);
   const bits=(-1<<bottom)&(0xffffffff>>>(32-end));
   for(let z=a;z<b;z++)out[z*words+j]|=bits;
  }
 }
}
export function faceArea(e){
 // Only a cut through a joint needs the finer integration. Resolve
 // both faces at one pitch and only count their common material.
 const scale=e.a.runs.some(fine)||e.b.runs.some(fine)?8:1;
 const w=(e.end-e.first)*scale,words=scale===8?5:1;
 if(w<=0)return 0;
 const a=w*words<=1024?left:new Uint32Array(w*words),b=w*words<=1024?right:new Uint32Array(w*words);
 mask(a,e.a.runs,e.axis,e.line-1/scale,e.first,w,e.top,scale,words);
 mask(b,e.b.runs,e.axis,e.line,e.first,w,e.top,scale,words);
 let n=0,first=0;
 for(let i=0;i<w;i++){
  let union=0;
  for(let j=0;j<words;j++){
   const offset=i*words+j;
   let v=a[offset]&b[offset];union|=v;
   v-=(v>>>1)&0x55555555;
   v=(v&0x33333333)+((v>>>2)&0x33333333);
   const c=Math.imul((v+(v>>>4))&0x0f0f0f0f,0x01010101)>>>24;
   first+=c*(i+.5);n+=c;
  }
  a[i]=union;
 }
 if(n){
  // Shift the line of action to the surviving ligament. Keep the
  // uncut integration point while it is on solid material.
  const j=e.joint;
  if(j){
   const axis=e.axis===0?'z':'x',plane=e.axis===0?'x':'z';
   j[plane]=e.line*S;
   const k=Math.floor((j[axis]/S-e.first)*scale);
   if(!a[k]){
    const at=Math.floor(first/n);
    for(let i=0;i<w;i++){
     const u=at-i,v=at+i;
     if(u>=0&&a[u]){j[axis]=(e.first+(u+.5)/scale)*S;break;}
     if(v<w&&a[v]){j[axis]=(e.first+(v+.5)/scale)*S;break;}
    }
   }
  }
 }
 return n/(scale*scale);
}
export function crossSection(a,b,axis,plane,low,high,top){
 const e={a,b,axis,line:cell(plane),first:cell(low),end:cell(high),top:cell(top)};
 // The model may divide its plate away from the column centre.
 // Use the two actual faces. A wide slot must remain a through cut.
 let tail=-Infinity,head=Infinity;
 for(const r of a.runs)if(r[4]>e.top-19&&(r[6]===6||r[6]===8||r[6]===11))tail=Math.max(tail,r[axis+3]);
 for(const r of b.runs)if(r[4]>e.top-19&&(r[6]===6||r[6]===8||r[6]===11))head=Math.min(head,r[axis]);
 if(tail>=head)e.line=Math.min(tail,Math.max(head,e.line));
 e.full=(e.end-e.first)*15;
 return e;
}
export function retain(j,ratio){
 j.strength=Math.max(0,Math.min(j.strength,j.uncut*ratio));
 if(j.strength<1e-5&&!j.broken){j.broken=true;j.a.group.broken++;}
}
// A tool can hit a travelling bridge or column. Only revisit the
// fasteners whose material was changed. Their prior fatigue survives.
export function recut(unit,runs){
 if(unit.edge){
  unit.edge.runs=runs;
  for(const j of unit.edge.ties){
   if(!j.broken)retain(j,faceArea(j.face)/j.face.full);
  }
 }
 if(unit.cap){
  const c=unit.cap;
  const area=runs.length?throat(runs,c.bottom,c.top).area:0;
  for(const j of c.ties)if(!j.broken)retain(j,area/c.full);
 }
}
