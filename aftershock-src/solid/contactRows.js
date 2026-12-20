// Fast path for dense collapse. Local to the worker and synchronous. Sparse
// scenes, older engines and outsize inputs use the ordinary manifold.
import {encoded} from './contactCode.js';
import {mounted} from './manifold.js';
import {shapeKey} from './domains.js';

// Keep the packed views and the admission check in lockstep with
// contactSweep.rs.txt. Only the occupied prefix is touched each turn.
export const maxVolumes=24576,maxCompounds=4096;
function install(){
 if(typeof WebAssembly==="undefined"||typeof atob!=="function")return null;
 const binary=atob(encoded),bytes=new Uint8Array(binary.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
 const core=new WebAssembly.Instance(new WebAssembly.Module(bytes),{env:{apply}}).exports;
 const memory=core.memory.buffer;
 // The source beside this module describes each row. Indices and flags
 // share the same memory as the double-precision geometry.
 const contacts=new Float64Array(memory,core.BUFFER.value,256*10);
 const pair=new Uint32Array(memory,core.BUFFER.value,256*20);
 const poses=new Float64Array(memory,core.BODIES.value,maxCompounds*27);
 const flags=new Uint32Array(memory,core.BODIES.value,maxCompounds*54);
 const spans=new Float64Array(memory,core.SHAPES.value,maxVolumes*7);
 const owners=new Uint32Array(memory,core.SHAPES.value,maxVolumes*14);
 let current=null,emit=null;
 // The contact solver can wake a neighbour and make more pairs eligible
 // in this very pass. In that case the sweep always flushes before moving
 // on and asks us whether the actual solver woke that body.
 function apply(count,check){
  const c=contacts,bodies=current;
  for(let k=0;k<count*10;k+=10){
   const id=pair[k*2],a=bodies[id&0x7fffffff],b=bodies[pair[k*2+1]];
   if(a.fixings&&mounted(a,b)||b.fixings&&mounted(b,a))continue;
   emit(a,b,c[k+1],c[k+2],c[k+3],c[k+4],c[k+5],c[k+6],c[k+7],!!(id>>>31),c[k+8],c[k+9]);
  }
  return check&&!bodies[check-1].sleep?1:0;
 }
 // Identity is needed only for connected frames and bolted seats.
 // Preserve the difference between a missing seat and a null group.
 let serial=2,identity=new WeakMap();
 const labels=new Map();
 function tag(a){
  if(a===null)return 1;
  if(a===undefined)return 2;
  // Games can also name a seat with a number or a string. Match the
  // original strict equality comparison, including NaN and signed zero.
  if(a!==a)return ++serial;
  const index=typeof a==="object"||typeof a==="function"?identity:labels;
  let k=index.get(a);
  if(!k){k=++serial;index.set(a,k);}
  return k;
 }
 // The last word of each packed body is padding. Keep the key there
 // instead of holding onto a previous body, its joints or its world.
 // Only a completed pass owns rows, including when a shorter list or
 // an exception invalidates the old tail.
 const version=new Uint32Array(maxCompounds);
 let valid=0;
 return function sweep(rows,wasSleeping,junction){
  const previous=valid;valid=0;
  if(labels.size)labels.clear();
  if(serial>0x70000000){serial=2;identity=new WeakMap();}
  const r=poses,g=flags,p=spans;
  let n=0;
  for(let j=0;j<rows.length;j++){
   const b=rows[j],list=b.parts,at=j*27,head=at*2+48;
   const tracked=b.tracked&&!wasSleeping[j],key=list[shapeKey]||0;
   const same=j<previous&&key!==0&&key===g[head+5]&&g[head]===n&&g[head+1]===n+list.length;
   // The broad phase advances volumePose whenever the pose is rebuilt.
   // A wake after broad phase may change sleep but never the transform.
   if(!same||tracked||!wasSleeping[j]||version[j]!==b.volumePose){
    r.set(b.r,at);r[at+9]=b.x;r[at+10]=b.y;r[at+11]=b.z;
    version[j]=b.volumePose;
   }
   if(tracked){
    r.set(b.old,at+12);r[at+21]=b.prevX;r[at+22]=b.prevY;r[at+23]=b.prevZ;
   }

   g[head+2]=b.part?tag(b.part.group):0;g[head+3]=b.part?tag(b.part.root):0;
   g[head+4]=(b.stack?1:0)|(b.sleep?2:0)|(tracked?4:0);
   if(same){n+=list.length;continue;}
   g[head]=n;g[head+1]=n+list.length;g[head+5]=key;
   for(const q of list){
    const k=n*7;
    p[k]=q.u;p[k+1]=q.v;p[k+2]=q.w;
    p[k+3]=q.h[0];p[k+4]=q.h[1];p[k+5]=q.h[2];
    owners[k*2+12]=j;owners[k*2+13]=q.cap?tag(q.cap.activeSeat):2;
    n++;
   }
  }
  current=rows;emit=junction;
  try{core.sweep(n,rows.length);valid=rows.length;}finally{current=null;emit=null;}
 };
}

let initialized=false,engine=null;
export function contactEngine(){
 if(!initialized){
  initialized=true;
  // Optional on devices without WebAssembly, SIMD or permission to
  // load compiled modules. Never suppress an error in an active solve.
  try{engine=install();}catch{}
 }
 return engine;
}
