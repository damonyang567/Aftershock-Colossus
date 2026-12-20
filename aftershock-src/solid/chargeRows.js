// Optional worker-local accelerator for integer-grid demolition charges.
// It writes only bounded scratch rows. Each call receives the current
// material strengths and can defer to the original walk before any edit.
import {encoded} from './chargeCode.js';
import {sameStock} from './seams.js';
const limit=32768;
function install(){
 if(typeof WebAssembly==='undefined'||typeof atob!=='function')return null;
 const raw=atob(encoded),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 let current=null;
 function compatible(i,j){return +sameStock(current[i],current[j]);}
 const core=new WebAssembly.Instance(new WebAssembly.Module(bytes),{env:{compatible}}).exports;
 const memory=core.memory.buffer;
 const rows=new Int32Array(memory,core.INPUT.value,7*limit);
 const debris=new Int32Array(memory,core.DEBRIS.value,6*limit);
 const ends=new Int32Array(memory,core.OUT.value,limit+1);
 const reach=new Float64Array(memory,core.REACH.value,64);
 const low=new Int32Array(memory,core.LOW.value,7),high=new Int32Array(memory,core.HIGH.value,7);
 function run(runs,x,y,z,seed,simple){
  current=runs;
  try{return core.cut(runs.length,x,y,z,seed,simple);}
  finally{current=null;}
 }
 return {rows,debris,ends,run,reach,low,high};
}
let attempted=false,program=null;
export function chargeProgram(){
 if(!attempted){
  attempted=true;
  try{program=install();}catch{}
 }
 return program;
}
