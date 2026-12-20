// The loose grains as the display mixes them between two packets, and a
// pass over them that finds those which moved, in memory of their own.
import {code} from './displayCode.js';
export function displayStream(n){
 const text=atob(code),bytes=new Uint8Array(text.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i);
 const program=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
 const at=(Type,key,count)=>new Type(program.memory.buffer,program[key].value,count);
 return {mix:program.mix,sweep:program.sweep,grit:at(Uint32Array,'SOURCE',n*3),dust:at(Uint32Array,'PREVIOUS',n*3),
  arrivals:program.arrivals,tally:program.tally,scatter:program.scatter,
  rows:at(Uint32Array,'ROWS',n*6),moving:at(Int32Array,'MOVING',n),seat:at(Int32Array,'SEAT',n),
  plot:at(Uint8Array,'PLOT',256),live:at(Int32Array,'LIVE',256),stir:at(Int32Array,'STIR',256),
  next:at(Int32Array,'NEXT',256),
  rests:at(Uint8Array,'RESTS',n),found:at(Uint32Array,'FOUND',n)};
}
