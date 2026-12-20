// Keep the original JavaScript walk available in runtimes where
// compiling a vectorized module is unavailable. Only indexed crowds
// use this path. Early flashes stay on the ordinary JS path.
import {ember} from './emberCode.js';
// Only the program is immutable. Each display owns its callbacks, slot
// lifetimes and linear memory, even when two displays overlap on reset.
const limit=10600;
let program;
function compile(){
 if(typeof Uint8Array.fromBase64==='function')return new WebAssembly.Module(Uint8Array.fromBase64(ember));
 const raw=atob(ember),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new WebAssembly.Module(bytes);
}
export function sparkDraw(flying,register){
 if(typeof WebAssembly!=='object')return null;
 try{
  if(!program)program=compile();
  const api=new WebAssembly.Instance(program,{env:{flying,register}}).exports;
  const b=api.memory.buffer;
  return {draw:api.draw,parts:new Float64Array(b,api.PARTS.value,14*limit),
   record:new Uint32Array(b,api.RECORD.value,limit),occupied:new Uint8Array(b,api.TAKEN.value,2*limit),
   rows:new Float32Array(b,api.ROWS.value,16*limit),order:new Float32Array(b,api.ORDER.value,2*limit),
   counts:new Uint32Array(b,api.COUNTS.value,4)};
 }catch{return null;}
}
