import {cabinetFinish} from './cabinet.js';

// Bind finishes to the exact incoming block, including when a caller
// expands it into a shared atlas. Never keep a decoded model alive here.
const finishes=new WeakMap();
export function decode(s){
 const bytes=base64(s),finish=cabinetFinish(s);
 if(finish)finishes.set(bytes,finish);
 return bytes;
}
// Last Ride Out, readChannels.js and retail/model.js. Keep the same channel packing.
function base64(s){
 if(typeof Uint8Array.fromBase64==="function")return Uint8Array.fromBase64(s);
 const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
 const table=new Uint8Array(128);
 for(let i=0;i<64;i++)table[alphabet.charCodeAt(i)]=i;
 const bytes=new Uint8Array(s.length/4*3-(s.endsWith("==")?2:s.endsWith("=")?1:0));
 for(let i=0,j=0;i<s.length;i+=4){
  const a=table[s.charCodeAt(i)]<<18|table[s.charCodeAt(i+1)]<<12|table[s.charCodeAt(i+2)]<<6|table[s.charCodeAt(i+3)];
  bytes[j++]=a>>>16;bytes[j++]=a>>>8;bytes[j++]=a;
 }
 return bytes;
}
function unpack(source,dst,length){
 let cursor=0,written=0;
 while(cursor<source.length){
  const token=source[cursor];cursor+=1;
  let literals=token>>>4;
  if(literals===15){
   let n=255;
   while(n===255){
    if(cursor>=source.length)throw Error("Missing literal length");
    n=source[cursor];cursor+=1;literals+=n;
   }
  }
  const stop=cursor+literals;
  if(stop>source.length||written+literals>length)throw Error("Invalid model literal");
  if(literals>=64){
   dst.set(source.subarray(cursor,stop),written);
   written+=literals;cursor=stop;
  }else while(cursor<stop)dst[written++]=source[cursor++];
  if(cursor===source.length)break;
  if(cursor+2>source.length)throw Error("Missing model distance");
  const gap=source[cursor]+256*source[cursor+1];cursor+=2;
  let match=token&15;
  if(match===15){
   let extension=255;
   while(extension===255){
    if(cursor>=source.length)throw Error("Missing match length");
    extension=source[cursor];cursor+=1;match+=extension;
   }
  }
  const limit=written+match+4;
  if(gap===0||gap>written||limit>length)throw Error("Model reference");
  // LZ4 matches may overlap. Copy only from the prefix already decoded.
  if(gap===1&&limit-written>=24){
   dst.fill(dst[written-1],written,limit);written=limit;
  }else if(limit-written>=64&&limit-written<=gap){
   dst.copyWithin(written,written-gap,limit-gap);written=limit;
  }else while(written<limit){dst[written]=dst[written-gap];written++}
 }
 if(written!==length)throw Error("Truncated model");
 return dst;
}
export function expand(count,part,step=64){
 const store=new Uint8Array(count*step);
 expandInto(count,part,step,store,0,new Uint8Array(store.length));
 return new Float32Array(store.buffer);
}
// The caller can point directly at an immutable mesh's final storage.
// Only the byte planes need scratch space, shared across blocks. A distant
// mesh can stop before the detail rows while retaining the full plane pitch.
export function expandInto(count,part,step,store,offset,scratch,rows=count){
  readChannels(count,part,step,store,offset,scratch,rows);
  const finish=finishes.get(part);
  if(!finish)return;
  const start=store.byteOffset+offset,size=rows*step;
  if(start%4===0)finish(store.buffer,start,size);
  else{
   // Typed paint records need alignment even when the caller's atlas
   // starts on an odd byte. Production cabinet blocks are all aligned.
   const aligned=new Uint8Array(store.subarray(offset,offset+size));
   finish(aligned.buffer,0,size);
   store.set(aligned,offset);
  }
}
function readChannels(count,part,step,store,offset,scratch,rows){
  const size=part.length;
  if(offset<0||!Number.isInteger(rows)||rows<0||rows>count||
     offset+rows*step>store.length||count*step>scratch.length)throw Error("Model range");
  const mode=part[0],bytes=new DataView(part.buffer,part.byteOffset,5).getUint32(1,true);
  if(mode>2||bytes+5!==size)throw Error("Invalid static data channel");
  const data=unpack(part.subarray(5),scratch,count*step);
  // Recover four independent byte planes per store. DataView keeps byte
  // order explicit even for unaligned atlas windows. XOR stays in 8 bits,
  // while a running sum must drop its carry before the channels are joined.
  if(mode!==0&&step%4===0&&(data.buffer!==store.buffer||
     data.byteOffset>=store.byteOffset+offset+rows*step)){
   const words=new DataView(store.buffer,store.byteOffset,store.byteLength);
   const twice=count*2,thrice=count*3;
   for(let i=0;i<step;i+=4){
    let a=0,b=0,c=0,d=0,k=offset+i;
    const end=i*count+rows;
    if(mode===1){
     for(let j=i*count;j<end;j++,k+=step){
      a^=data[j];b^=data[j+count];c^=data[j+twice];d^=data[j+thrice];
      words.setUint32(k,a|(b<<8)|(c<<16)|(d<<24),true);
     }
    }else for(let j=i*count;j<end;j++,k+=step){
     a+=data[j];b+=data[j+count];c+=data[j+twice];d+=data[j+thrice];
     words.setUint32(k,(a&255)|((b&255)<<8)|((c&255)<<16)|(d<<24),true);
    }
   }
   return;
  }
  // Select the byte predictor once per plane. Typed writes keep the low
  // eight bits of running sums without a branch for each channel byte.
  for(let i=0;i<step;i++){
   let prior=0,k=offset+i;
   const end=i*count+rows;
   if(mode===1){
    for(let j=i*count;j<end;j++,k+=step){prior^=data[j];store[k]=prior}
   }else if(mode===2){
    for(let j=i*count;j<end;j++,k+=step){prior+=data[j];store[k]=prior}
   }else{
    for(let j=i*count;j<end;j++,k+=step)store[k]=data[j];
   }
  }
}


// These compact immutable blocks keep the original triangle order and full
// precision. Spawn calls this only to make or replace an individual mesh.

export function restore([width,count,source]){
 const bytes=new Uint8Array(width*count);
 expandInto(count,decode(source),width,bytes,0,new Uint8Array(bytes.length));
 return bytes.buffer;
}
export function draw(m,part,key=0,scale=8,reference=part){
 const table=new Float32Array(restore(reference[0]));
 const ids=new Uint16Array(restore(part[1]));
 if(part[0]?.[0]===12){
  for(let i=0;i<ids.length;i++){
   const j=3*ids[i];
   m.vertex(table[j]/scale,table[j+1]/scale,table[j+2]/scale);
  }
  return;
 }
 for(let i=0;i<ids.length;i++){
  const j=11*ids[i];
  m.vertex(table[j]/scale,table[j+1]/scale,table[j+2]/scale,
   table[j+3],table[j+4],table[j+5],table[j+6],table[j+7],table[j+8],table[j+9],table[j+10],key);
 }
}
