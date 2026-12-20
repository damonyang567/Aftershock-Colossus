import {code} from './pilesCode.js';
export function piles(layout,chunk,ranks){
 if(chunk!==12288||ranks!==8192||layout.data.length!==3*524288||
    typeof WebAssembly!=='object'||typeof atob!=='function')return null;
 try{
  const raw=atob(code),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const core=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  const words=(key,n)=>new Uint32Array(core.memory.buffer,core[key].value,n);
  const state={core,input:words('INPUT',chunk*3),output:words('OUTPUT',chunk*3)};
  layout.reverse=words('MAP',524288);
  layout.count=words('COUNT',ranks);
  layout.head=words('HEAD',ranks);
  layout.ceiling=words('TOP',ranks);
  return state;
 }catch{return null;}
}
