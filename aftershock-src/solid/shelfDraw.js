// The simulation edits these arrays directly. The compiled pass walks
// them in draw order and only rechecks changed neighbours. No per-row
// marshalling and no second copy of the pile geometry.
import {code} from './shelfCode.js';
let program,programSource;
function mount(image,dirty){
 if(typeof WebAssembly==='undefined'||typeof atob!=='function')return false;
 // The packet limit only applies to visible rows. Hidden layers,
 // open holes and old column slots need independent address space.
 const need=Math.max(image.data.length/5,image.height.length/2);
 if(need>2097152||image.order.length>4194304)return false;
 if(!program||programSource!==code){
  const raw=atob(code),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  program=new WebAssembly.Module(bytes);programSource=code;
 }
 const {memory,draw,layout}=new WebAssembly.Instance(program).exports;
 if(layout?.()!==4)return false;
 let rows=16384;while(rows<need)rows*=2;
 const pages=image.tiles?.length||0;
 const slots=image.top.length,columns=Math.max(16384,image.order.length);
 const visible=Math.min(rows,524288);
 let cursor=memory.buffer.byteLength;
 // Pile order, two heights, five row words, three output words,
 // page heads, sparse tail and dirty flags. All double views start aligned.
 memory.grow(Math.ceil((36*rows+4*columns+12*visible+4+4*slots+4*pages+dirty.length)/65536));
 const block=(Type,size,prior)=>{
  const view=new Type(memory.buffer,cursor,size);
  if(prior)view.set(prior);
  cursor+=view.byteLength;
  return view;
 };
 const height=block(Float64Array,2*rows,image.height);
 const order=block(Int32Array,columns,image.order);
 const top=block(Int32Array,slots,image.top);
 const tiles=pages?block(Int32Array,pages,image.tiles):null;
 const data=block(Int32Array,5*rows,image.data);
 const output=block(Uint32Array,3*visible);
 const outside=block(Uint32Array,1);
 const flags=block(Uint8Array,dirty.length);
 image.height=height;image.order=order;image.top=top;image.data=data;
 if(tiles)image.tiles=tiles;
 return {height,order,top,data,output,outside,flags,draw,clips:true,tiles};
}
export function drawShelves(image,g,a,rim,pack){
 const dirty=g.rimDirty;
 let m=image.raster;
 if(!m||m.order!==image.order||m.data!==image.data||m.height!==image.height||m.top!==image.top||m.flags.length!==dirty.length||!m.clips||m.tiles!==(image.tiles||null)){
  // The ordinary JS path handles unsupported runtimes, allocation
  // failure and unusually large worlds. Resize only between passes.
  try{m=image.raster=mount(image,dirty);}
  catch{image.raster=false;return -1;}
  if(!m)return -1;
 }
 m.flags.set(dirty);
 const n=m.draw(m.order.byteOffset,m.top.byteOffset,m.height.byteOffset,
  m.data.byteOffset,m.flags.byteOffset,m.output.byteOffset,m.outside.byteOffset,image.used,
  Math.min(a.length,m.output.length),m.tiles?.byteOffset||0);
 // A far-flung fragment should cost one sparse lookup, not
 // another walk through every shelf in the city.
 const {outside,output}=m;
 // The first possible output slope is word two. Zero ends
 // the chain, even if the buffer was clipped to only one row.
 for(let word=outside[0];word;){
  const id=output[word],at=id*5+2,next=m.data[at];
  const r=m.data[at]=rim(g,image.items[id]),info=m.data[at+2];
  output[word]=(info&0x10000000)?pack(r,info):r;
  word=next;
 }
 a.set(output.subarray(0,n));
 return n;
}
