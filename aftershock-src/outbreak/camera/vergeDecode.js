function decode(s){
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
function* unpack(source,dst,length){
 let pause=4096;
 let cursor=0,written=0;
 while(cursor<source.length){
  if(written>=pause){pause=written+4096;yield;}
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
// The caller can point directly at an immutable mesh's final storage.
// Only the byte planes need scratch space, shared across blocks.
export function* expandInto(count,encoded,step,store,offset,scratch){
  const part=new Uint8Array(encoded.length/4*3-(encoded.endsWith('==')?2:encoded.endsWith('=')?1:0));
  for(let start=0;start<encoded.length;start+=16384){
   part.set(decode(encoded.slice(start,start+16384)),start/4*3);yield;
  }
  const size=part.length;
  if(offset<0||offset+count*step>store.length||count*step>scratch.length)throw Error("Model range");
  const mode=part[0],bytes=new DataView(part.buffer,part.byteOffset,5).getUint32(1,true);
  if(mode>2||bytes+5!==size)throw Error("Invalid static data channel");
  const data=yield* unpack(part.subarray(5),scratch,count*step);
  // Four adjacent channels share a destination cache line. Recover them
  // together with independent sums, leaving truncation to the byte stores.
  // Keep the scalar order for narrow rows and overlapping views. Scratch
  // that starts after the destination is disjoint even in one allocation.
  if(mode===2&&step%4===0&&(data.buffer!==store.buffer||
     data.byteOffset>=store.byteOffset+offset+count*step)){
   const twice=count*2,thrice=count*3;
   for(let i=0;i<step;i+=4){yield;
    let a=0,b=0,c=0,d=0,k=offset+i;
    const end=(i+1)*count;
    for(let j=i*count;j<end;j++,k+=step){
     a+=data[j];b+=data[j+count];c+=data[j+twice];d+=data[j+thrice];
     store[k]=a;store[k+1]=b;store[k+2]=c;store[k+3]=d;
    }
   }
   return;
  }
  // Select the byte predictor once per plane. Typed writes keep the low
  // eight bits of running sums without a branch for each channel byte.
  for(let i=0;i<step;i++){yield;
   let prior=0,k=offset+i;
   const end=(i+1)*count;
   if(mode===1){
    for(let j=i*count;j<end;j++,k+=step){prior^=data[j];store[k]=prior}
   }else if(mode===2){
    for(let j=i*count;j<end;j++,k+=step){prior+=data[j];store[k]=prior}
   }else{
    for(let j=i*count;j<end;j++,k+=step)store[k]=data[j];
   }
  }
}

