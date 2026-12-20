// Local accelerator for an unscheduled high-detail sphere. Coordinates
// stay in eighths; the noise and distance fields stay in doubles. Each
// result carries its source and changed bit. Only final, changed spans
// allocate JS records. Unchanged spans keep their actual identity.
import {binary} from './breachCode.js';
import {sameStock} from './seams.js';
import {distance2} from './runs.js';
const N=65536;
const INDEX=65535,CHANGED=65536,NEGATIVE=8257536,SHEET=16777216,BRICK=33554432;
function install(){
 if(typeof WebAssembly==='undefined'||typeof atob!=='function')return null;
 const bytes=atob(binary),data=new Uint8Array(bytes.length);
 for(let j=0;j<bytes.length;j++)data[j]=bytes.charCodeAt(j);
 let stock=null;
 // Compare virtual brick tags directly. A mortar joint commonly
 // rejects the join on sheet identity alone, without a template copy.
 function compatible(i,j){
  const a=stock[i&INDEX],b=stock[j&INDEX];
  if(!((i|j)&(SHEET|BRICK)))return +sameStock(a,b);
  const left=i&(SHEET|BRICK)?a[11]||a:a[11],right=j&(SHEET|BRICK)?b[11]||b:b[11];
  if(left!==right)return 0;
  for(let k=7;k<11;k++){
   const l=i&BRICK?a[k]||undefined:a[k],r=j&BRICK?b[k]||undefined:b[k];
   if(l!==r)return 0;
  }
  return 1;
 }
 const api=new WebAssembly.Instance(new WebAssembly.Module(data),{env:{compatible}}).exports;
 const memory=api.memory.buffer;
 // No name here is a property of the library's: a page whose files say
 // `.worn` is sent all that people wear, and the people with it.
 const table=(v,n)=>new Int32Array(memory,v.value,n);
 const input=table(api.stock,4*N),keep=table(api.retain,8*N),debris=table(api.eject,8*N);
 const order=table(api.order,N),shed=table(api.shed,N),sizes=table(api.sizes,2);
 const reach=new Float64Array(memory,api.reach.value,128);
 let share=new Uint32Array(256);
 function collect(source,ids,count,chaff=null){
  const out=new Array(count);
  for(let i=0;i<count;i++){
   const l=ids[i]*8,code=source[l+7],a=stock[code&INDEX];
   if(!(code&CHANGED)){out[i]=a;continue;}
   // What sets a drum off is read from its row.
   if(chaff&&a[6]!==17){
    const x=source[l]*.125,y=source[l+1]*.125,z=source[l+2]*.125,X=source[l+3]*.125,Y=source[l+4]*.125,Z=source[l+5]*.125;
    if(chaff.core.crushes(a[6],x,y,z,X,Y,Z)){
     out[i]=chaff.spray.n;
     if(code&BRICK)chaff.spray.part(a,x,y,z,X,Y,Z,a.length>8&&a[8]||1);else chaff.spray.part(a,x,y,z,X,Y,Z);
     continue;
    }
   }
   if(!(code&(NEGATIVE|SHEET|BRICK))&&a.length===7){
    out[i]=[source[l]*.125,source[l+1]*.125,source[l+2]*.125,
     source[l+3]*.125,source[l+4]*.125,source[l+5]*.125,a[6]];
    continue;
   }
   let b;
   if(code&BRICK){
    b=new Array(12);b[6]=a[6];
    for(let k=7;k<a.length&&k<11;k++)if(a[k])b[k]=a[k];
   }else b=a.slice();
   if(code&(SHEET|BRICK))b[11]=a[11]||a;
   b[0]=source[l]*.125;b[1]=source[l+1]*.125;b[2]=source[l+2]*.125;
   b[3]=source[l+3]*.125;b[4]=source[l+4]*.125;b[5]=source[l+5]*.125;
   if(code&NEGATIVE)for(let k=0;k<6;k++)if(code&(131072<<k))b[k]=-0;
   out[i]=b;
  }
  return out;
 }
 function run(runs,x,y,z,r,seed,drill,detail,hardness,publish,chaff){
  let last=NaN;
  for(let i=0;i<runs.length;i++){
   const a=runs[i];
   if(!Array.isArray(a))return null;
   const m=a[6];
   if(m!==last){
    if(m<0||m>=128||(m|0)!==m||!(hardness[m]>=0))return null;
    reach[m]=drill?r:r*Math.min(1.18,Math.max(.61,1.215-Math.sqrt(hardness[m])*.198));
    last=m;
   }
   const o=i*8;
   let code=i;
   for(let j=0;j<6;j++){
    const p=a[j]*8;
    if(p!==(p|0)||p< -8388608||p>8388608||j>=3&&p<=input[o+j-3])return null;
    if(p===0&&Object.is(p,-0))code|=131072<<j;
    input[o+j]=p;
   }
   if(a.length>7){
    code|=8388608;
    for(let k=7;k<a.length&&k<12;k++)if(Number.isNaN(a[k]))return null;
   }
   if(m===7||m===25||m===26){
    // The fine pitches of brickCut use the joint failure in cleave.
    // Decline before writing either output, including for mixed walls.
    // Drills, broad blasts and distant sheets keep the compiled walk.
    const R=reach[m];
    if(!drill&&detail===1&&R>=22&&R<180&&distance2(a,x,y,z)<(R*1.36+14)**2){
     // A whole course inside even the weakest pressure front never
     // reaches cleave. Allow the compiled walk to swallow it intact.
     const core=R*.668-Math.min(10.5,.16*R)-14;
     const dx=Math.max(x-a[0],a[3]-x),dy=Math.max(y-a[1],a[4]-y),dz=Math.max(z-a[2],a[5]-z);
     if(core<=0||dx*dx+dy*dy+dz*dz>=core*core)return null;
    }
    const sheet=a[11]||a;
    if(sheet[3]-sheet[0]>=sheet[5]-sheet[2])code|=67108864;
    if(a[11])code|=134217728;
   }
   input[o+6]=m;input[o+7]=code;
  }
  stock=runs;
  try{
   const cells=api.walk(runs.length,x,y,z,seed,+drill,detail);
   if(cells<0)return null;
   if(cells===0)return {keep:runs,cut:[],cells};
   if(publish){
    // The arrays are scratch. The recipient must finish both ranges
    // here, before another cut can overwrite either set of addresses.
    publish(keep,order,sizes[0],false);
    publish(debris,shed,sizes[1],true);
    return {cells};
   }
   return {keep:collect(keep,order,sizes[0]),cut:collect(debris,shed,sizes[1],chaff),cells};
  }finally{stock=null;}
 }
 function groups(a,gap){
  for(let i=0,k=0;i<a.length;i++,k+=8){
   const q=a[i];
   for(let j=0;j<6;j++){
    const d=q[j]*8;
    if(d!==(d|0)||d< -8388608||d>8388608||j>=3&&d<=input[k+j-3])return null;
    input[k+j]=d;
   }
  }
  const n=api.groups(a.length,gap);
  if(!n)return null;
  if(n===1)return [a];
  // Each island is made at its own size.
  if(share.length<n)share=new Uint32Array(n*2);
  share.fill(0,0,n);
  for(let i=0;i<a.length;i++)share[order[i]]++;
  const g=[];
  for(let j=0;j<n;j++){g.push(new Array(share[j]));share[j]=0;}
  for(let i=0;i<a.length;i++){const j=order[i];g[j][share[j]++]=a[i];}
  return g;
 }
 return {run,groups};
}
function lazyProgram(){
 // Scratch is an implementation detail. No world or player state
 // survives a call. Each worker compiles the program at most once.
 let checked=false,program=null;
 return ()=>{
  if(!checked){
   checked=true;
   try{program=install();}catch{}
  }
  return program;
 };
}
const load=lazyProgram();
export function blocks(runs,gap){
 const t=gap*8;
 if(runs.length>N/2||!Number.isInteger(t)||t<0||t>8192)return null;
 const fast=load();return fast&&fast.groups(runs,t);
}
export function breach(runs,x,y,z,r,seed,drill,detail,hardness,publish=null,chaff=null){
 if(!runs.length||runs.length>N/2||!Number.isSafeInteger(seed)||Math.abs(seed)>1099511627776||
    !Number.isFinite(x+y+z+r)||!(r>0&&r<=16384)||Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>1048576)return null;
 const fast=load();return fast&&fast.run(runs,x,y,z,r,seed,drill,detail,hardness,publish,chaff);
}
