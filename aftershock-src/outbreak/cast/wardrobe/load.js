import {compactStreet} from "../deviceLayout.js";
import {compact} from "./compact.js";
import {delivery,begin,arrived,failed} from "../delivery.js";
// The same byte stream feeds each backend. Each local device owns one mesh.
// Validate every stored segment before handing any of it to a draw.
import {layout,channels} from "./layout.js";
import {parcels,byteSize,sharedBytes} from "./atlas.js";
import {figureBytes,layFar} from "./far.js";
// The shared figures, both caps and the two shoe outlines come first.
// Keep the two GPU providers stable and independent. The compact file
// never asks for the close-up stream. Desktop and an archive fallback
// still decode both pieces directly into their final GPU source buffers.
let common,near,stayCompact=false;
// Late-bound like the rest of Aftershock's streamed scene buffers.
// Phones never allocate the optional 19 MB of desktop geometry.
export const nearTable=new Uint8Array(0);
export function sharedGeometry(){if(!common)layFar(common=new Uint8Array(figureBytes));return common}
export function nearGeometry(){return near||(near=new Uint8Array(byteSize-sharedBytes))}
const AUTO=1,FULL=2;
let ready=0,target=0,jobs=null,uploads=null,fullFallback=false,edition=0;
export function wardrobeEdition(){return edition}
export function fitted(){return ready>0}
export function compactActors(){return ready===AUTO||compactStreet()}
function clearJobs(){
 if(jobs)for(const job of jobs){job.request=null;job.bytes=null}
 jobs=uploads=scratch=null;
 target=0;
}
function schedule(next){
 clearJobs();
 target=next;
 const files=target===AUTO?[compact]:parcels;
 jobs=files.map(meta=>{
  const rows=meta.rows;
  return {meta,rows,next:0,attempt:0,request:null,bytes:null,checked:0,hash:2166136261,block:0,done:!rows.length};
 });
}
function publish(){
 // A new base archive replaces both cap slots. Filling the additional
 // Max channels leaves those slots untouched and keeps their fitter.
 if(!ready)edition++;
 ready=target;
 clearJobs();
 if(me?.builds)console.log("TOWN geometry ready "+(ready===AUTO?"Auto":"Max"));
}
// Both profile archives share an identical dense prefix. Upload one
// contiguous 512 KiB slice per frame, with the end of the GPU-only
// buffer first so that it reaches its final capacity in a single grow.
function queueUploads(){
 scratch=null;
 uploads=[];
 if(!ready)uploads.push([0,figureBytes]);
 if(target===FULL)uploads.push([sharedBytes,byteSize]);
}
function sendBlock(range){
 const count=Math.min(524288,range[1]-range[0]);
 if(range[0]<sharedBytes)gpu.writeBuffer(sharedGeometry(),range[0],count);
 else {
  const first=range[1]-sharedBytes-count;
  gpu.writeBuffer(nearTable,first,count,nearGeometry().slice(first,first+count));
  range[1]-=count;return;
 }
 range[0]+=count;
}
// The pose and ray readers must not bind extensions before the final
// upload. A cancelled download can leave a partially filled buffer.
export function detailBuffer(){return ready===FULL?near.buffer:null}
let shoes;
export function wardrobe(){
 const mesh=sharedGeometry();
 // The two outlines live in the stable shared buffer, even after a Max upgrade.
 shoes??=[2,3].map(i=>{
  const [offset,type,width,,length]=channels[i].position;
  if(type!=="Float32Array"||width!==3)throw Error("Invalid shoe");
  return new Float32Array(mesh.buffer,offset,length);
 });
 return {layout,mesh,shoes,detail:detailBuffer()};
}
function again(job,t,reason){
 job.request=null;job.bytes=null;job.checked=0;job.hash=2166136261;
 job.next=t+Math.min(30,.25*2**Math.min(job.attempt++,7));
 if(me?.builds&&job.attempt<4)console.log("TOWN geometry retry "+job.meta.index+" "+reason);
}
async function read(job,t){
 const token=job.request||(job.request=delivery());
 begin(token,t);
 const m=job.meta;
 try{
  const raw=await files.bytes("cdn/"+m.name);
  if(job.request!==token)return;
  const a=raw instanceof Uint8Array?raw:new Uint8Array(raw);
  if(a.length!==m.stored||m.offset+m.length>a.length){
   if(failed(token))again(job,t,"length");
   return;
  }
  if(!arrived(token))return;
  job.request=null;
  job.bytes=a.subarray(m.offset,m.offset+m.length);
 }catch{if(job.request===token&&failed(token))again(job,t,"read")}
}
function check(job,t,budget){
 const a=job.bytes,stop=Math.min(a.length,job.checked+budget);
 let h=job.hash;
 for(let i=job.checked;i<stop;i++)h=Math.imul(h^a[i],16777619);
 const count=stop-job.checked;job.checked=stop;job.hash=h>>>0;
 if(stop===a.length&&job.hash!==job.meta.hash)again(job,t,"checksum");
 return count;
}
function expand(job,budget){
 let size=0;
 while(job.block<job.rows.length&&size<budget){
  const row=job.rows[job.block++];
  // Auto already populated the entire shared prefix, including both
  // shoe outlines. A full fallback from cold still decodes every row.
  if(ready===AUTO&&row[0]<sharedBytes)continue;
  loadChannel(job.bytes,row);
  size+=row[1]*row[2];
 }
 if(job.block===job.rows.length){job.bytes=null;job.done=true}
 return size;
}
let streamTime=0,clockOffset=0;
export function assemble(t){
 // With no download in flight a settled profile has no retry clock to
 // advance. Auto still checks for a switch to desktop on each tick.
 if(stayCompact||ready===FULL)return;
 if(ready===AUTO&&!target&&compactStreet())return;
 // A fresh room starts its clock at zero but keeps local downloads.
 // A pending retry must not wait out the previous room's entire age.
 if(t+clockOffset<streamTime)clockOffset=streamTime-t;
 streamTime=t+clockOffset;
 try{advance(streamTime);}
 catch(error){
  // A desktop under memory pressure can still draw and shoot the
  // original Auto models. Never expose an incomplete close-up stream.
  if(!(error instanceof RangeError)||ready!==AUTO||target!==FULL)throw error;
  clearJobs();near=null;stayCompact=true;
 }
}
function advance(t){
 if(!me)return;
 if(!ready&&typeof canvas!=="undefined"&&(canvas.width<=1||canvas.height<=1))return;
 // Missing or damaged compact files cannot keep the game on its
 // loading screen if both original archives are still available.
 if(target===AUTO&&jobs[0].attempt>=2)fullFallback=true;
 // Warm the small original cast first so the action can start while
 // the separate close-up shapes are still downloading. The shared
 // silhouettes, UVs and slot layout are byte-identical in both profiles.
 const wanted=(!ready||compactStreet())&&!fullFallback?AUTO:FULL;
 if(ready>=wanted){if(target)clearJobs();return}
 if(wanted!==target)schedule(wanted);
 if(uploads){
  if(!uploads.length){publish();return}
  const range=uploads[0];
  sendBlock(range);
  if(range[0]===range[1])uploads.shift();
  return;
 }
 let hashBudget=524288,decodeBudget=524288;
 for(const job of jobs){
  if(job.done)continue;
  if(!job.bytes&&t>=(job.request?job.request.next:job.next))read(job,t);
  if(!job.bytes)continue;
  if(hashBudget>0&&job.checked<job.bytes.length)hashBudget-=check(job,t,hashBudget);
  if(job.bytes&&job.checked===job.bytes.length&&decodeBudget>0)decodeBudget-=expand(job,decodeBudget);
 }
 if(jobs.every(job=>job.done))queueUploads();
}
function unpack(source,dst,length,cursor,end){
 let written=0;
 while(cursor<end){
  const token=source[cursor];cursor+=1;
  let literals=token>>>4;
  if(literals===15){
   let n=255;
   while(n===255){
    if(cursor>=end)throw Error("Missing literal length");
    n=source[cursor];cursor+=1;literals+=n;
   }
  }
  const stop=cursor+literals;
  if(stop>end||written+literals>length)throw Error("Invalid model literal");
  if(literals>=64){
   dst.set(source.subarray(cursor,stop),written);
   written+=literals;cursor=stop;
  }else while(cursor<stop)dst[written++]=source[cursor++];
  if(cursor===end)break;
  if(cursor+2>end)throw Error("Missing model distance");
  const gap=source[cursor]+256*source[cursor+1];cursor+=2;
  let match=token&15;
  if(match===15){
   let extension=255;
   while(extension===255){
    if(cursor>=end)throw Error("Missing match length");
    extension=source[cursor];cursor+=1;match+=extension;
   }
  }
  const limit=written+match+4;
  if(gap===0||gap>written||limit>length)throw Error("Model reference");
  // LZ4 matches may overlap. Copy only from the prefix already decoded.
  if(gap===1&&limit-written>=24){
   dst.fill(dst[written-1],written,limit);written=limit;
  }else if(limit-written>=64){
   // For a repeated run each copy doubles the usable prefix.
   const from=written-gap;
   while(written<limit){
    const n=Math.min(limit-written,written-from);
    dst.copyWithin(written,from,from+n);
    written+=n;
   }
  }else while(written<limit){dst[written]=dst[written-gap];written++}
 }
 if(written!==length)throw Error("Truncated model");
 return dst;
}
let scratch=null;
function loadChannel(source,[offset,count,step,base,size]){
  const store=offset<sharedBytes?sharedGeometry():nearGeometry();
  if(offset>=sharedBytes)offset-=sharedBytes;
  if(!scratch||scratch.length<count*step){
   // Each parcel starts with its largest channel. Size the shared scratch
   // for both downloads even if the smaller one completes first.
   let capacity=count*step;
   if(jobs)for(const job of jobs){
    const first=job.rows[0];
    if(first)capacity=Math.max(capacity,first[1]*first[2]);
   }
   scratch=new Uint8Array(capacity);
  }
  // Read the little-endian header in place. Bound LZ4 to this channel
  // without allocating two subarrays and a DataView for every plane.
  if(base<0||size<5||base+size>source.length)throw Error("Invalid character channel");
  const mode=source[base],bytes=source[base+1]|source[base+2]<<8|source[base+3]<<16|source[base+4]<<24;
  if(mode>2||bytes+5!==size)throw Error("Invalid character channel");
  const data=unpack(source,scratch,count*step,base+5,base+size);
  // Reconstruct neighbouring byte planes together while the destination
  // cache line is hot. Each byte still has its own running predictor.
  let i=0;
  if(mode===2)for(;i+3<step;i+=4){
   let a=0,b=0,c=0,d=0,k=offset+i;
   const end=(i+1)*count;
   for(let j=i*count;j<end;j++,k+=step){
    a+=data[j];b+=data[j+count];c+=data[j+2*count];d+=data[j+3*count];
    store[k]=a;store[k+1]=b;store[k+2]=c;store[k+3]=d;
   }
  }
  for(;i+1<step;i+=2){
   let a=0,b=0,k=offset+i;
   const end=(i+1)*count;
   if(mode===1){
    for(let j=i*count;j<end;j++,k+=step){
     a^=data[j];b^=data[j+count];store[k]=a;store[k+1]=b;
    }
   }else if(mode===2){
    for(let j=i*count;j<end;j++,k+=step){
     a+=data[j];b+=data[j+count];store[k]=a;store[k+1]=b;
    }
   }else{
    for(let j=i*count;j<end;j++,k+=step){store[k]=data[j];store[k+1]=data[j+count]}
   }
  }
  if(i<step){
   let prior=0;
   for(let j=i*count,k=offset+i;j<count*step;j++,k+=step){
    prior=mode===2?prior+data[j]:mode===1?prior^data[j]:data[j];
    store[k]=prior;
   }
  }
 }
