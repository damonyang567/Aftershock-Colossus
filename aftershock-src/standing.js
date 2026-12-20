// The player only needs decoded spans along a sightline or underfoot.
// A patch is kept as its packed spans and the box around them, filed by
// the eight-metre blocks that box touches. Its spans are sorted into
// metres the first time somebody looks or walks there, so a street that
// nobody has reached costs its boxes and nothing else.
import {Space,bucket} from './solid/space.js';
import {decodeRun,U,S} from './solid/runs.js';
import {plant} from './solid/matter.js';
import {changeLight} from './weather.js';
const blockOf=(x,y,z)=>bucket(x>>3,y>>3,z>>3);
// A road or a long wall crosses more metres than it is worth listing.
const broad=48;
// Both encodings share the 80-unit grid. The finer one splits each
// unit eight ways. All decoded samples are bounded integers.
const fine=S/8;
// Sorted metres and decoded spans are let go together past this many, and
// made again where somebody still looks.
const most=300000;
class Block{
 constructor(){this.ids=new Set();this.lists=new Map();}
}
// Dense local pieces (a vehicle, bay or panel) fit a small rectangular
// array. A link packs the run and the previous head into one word.
// Index zero terminates the chain. Oversize and sparse patches keep
// the original sparse lookup and its full range of indices.
function metres(p){
 const nx=p.maxX+1-p.minX,nz=p.maxZ+1-p.minZ,h=nx*nz,num=h*(p.maxY+1-p.minY);
 const raw=p.raw,n=raw.length/4;
 if(n<8||n>65536||num>8192||num>n*6+32||num<=0)return sparseMetres(p);
 try{return panelMetres(p,n,nx,h,num)||sparseMetres(p);}
 catch(error){if(!(error instanceof RangeError))throw error;return sparseMetres(p);}
}
function panelMetres(p,n,nx,h,num){
 const raw=p.raw,wide=[],heads=new Uint16Array(num);
 const offset=-p.minX-p.minZ*nx-p.minY*h;
 let runs=new Uint32Array(Math.min(65535,(n>=512&&num<n?n+n/2:n*3)+24)),count=0;
 for(let j=n-1;j>=0;j--){
  // Work in the packed unit. The last occupied cell is the one
  // containing the final sample before the exclusive end of the run.
  const i=j*4,a=raw[i],b=raw[i+1],c=raw[i+2];
  let x0,x1,y0,y1,z0,z1;
  if(b<1073741824){
   const x=(a&524287)-262144,y=(b&131071)-65536,z=(c&524287)-262144;
   x0=Math.floor(x*fine);x1=Math.floor((x+(a>>>19))*fine);
   y0=Math.floor(y*fine);y1=Math.floor((y+(b>>>17))*fine);
   z0=Math.floor(z*fine);z1=Math.floor((z+(c>>>19))*fine);
  }else{
   x0=Math.floor(((a&65535)-32768)*S);x1=Math.floor(((a>>>16)-32769)*S);
   y0=Math.floor(((b&65535)-32768)*S);y1=Math.floor(((b>>>16)-32769)*S);
   z0=Math.floor(((c&65535)-32768)*S);z1=Math.floor(((c>>>16)-32769)*S);
  }
  const cells=(x1-x0+1)*(y1-y0+1)*(z1-z0+1);
  if(cells>broad){wide.push(j,x0,y0,z0,x1,y1,z1);continue;}
  if(count+cells>runs.length){
   if(count+cells>65535)return null;
   const more=new Uint32Array(Math.min(65535,Math.max(count+cells,runs.length*2)));
   more.set(runs);runs=more;
  }
  let low=x0+z0*nx+y0*h+offset;
  if(cells===1){
   runs[count]=j|(heads[low]<<16);heads[low]=++count;
  }else{
   for(let y=y0;y<=y1;y++,low+=h){
    let row=low;
    for(let z=z0;z<=z1;z++,row+=nx)for(let k=row;k<=row+x1-x0;k++){
     runs[count]=j|(heads[k]<<16);heads[k]=++count;
    }
   }
  }
 }
 return {heads,wide,runs:runs.subarray(0,count),next:null,nx,h,offset,items:new Array(n)};
}
function sparseMetres(p){
 const raw=p.raw,n=raw.length/4,heads=new Map(),wide=[];
 // Most cuts touch at least one cell per run. Reserve their first
 // links together, keeping the temporary allocation bounded.
 const reserve=n>=512?Math.min(n,32768):0;
 let runs=[],next=[];
 if(reserve)try{runs=new Array(reserve);next=new Array(reserve);}
 catch(error){if(!(error instanceof RangeError))throw error;}
 let count=0,pending=-1;
 for(let j=n-1;j>=0;j--){
  // Work in the packed unit. The last occupied cell is the one
  // containing the final sample before the exclusive end of the run.
  const i=j*4,a=raw[i],b=raw[i+1],c=raw[i+2];
  let x0,x1,y0,y1,z0,z1;
  if(b<1073741824){
   const x=(a&524287)-262144,y=(b&131071)-65536,z=(c&524287)-262144;
   x0=Math.floor(x*fine);x1=Math.floor((x+(a>>>19))*fine);
   y0=Math.floor(y*fine);y1=Math.floor((y+(b>>>17))*fine);
   z0=Math.floor(z*fine);z1=Math.floor((z+(c>>>19))*fine);
  }else{
   x0=Math.floor(((a&65535)-32768)*S);x1=Math.floor(((a>>>16)-32769)*S);
   y0=Math.floor(((b&65535)-32768)*S);y1=Math.floor(((b>>>16)-32769)*S);
   z0=Math.floor(((c&65535)-32768)*S);z1=Math.floor(((c>>>16)-32769)*S);
  }
  // Most detailed trim fits one metre. Keep its one link in the
  // same order without walking all three axis loops.
  if(x0===x1&&y0===y1&&z0===z1){
   const k=bucket(x0,y0,z0);
   // Adjacent details in one cell form a single chain. Publish its
   // head only when the cell changes, preserving every earlier link.
   if(k===pending)next[count]=count-1;
   else{
    if(pending>=0)heads.set(pending,count-1);
    pending=k;next[count]=heads.get(k)??-1;
   }
   runs[count++]=j;continue;
  }
  if((x1-x0+1)*(y1-y0+1)*(z1-z0+1)>broad){wide.push(j,x0,y0,z0,x1,y1,z1);continue;}
  if(pending>=0){heads.set(pending,count-1);pending=-1;}
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const k=bucket(x,y,z);
   next[count]=heads.get(k)??-1;heads.set(k,count);runs[count++]=j;
  }
 }
 if(pending>=0)heads.set(pending,count-1);
 // Each link points back to an earlier entry, with -1 for the end.
 // Keep the temporary lists if even the packed copy will not fit.
 runs.length=next.length=count;
 const index={heads,wide,runs,next,items:new Map()};
 try{
  index.runs=n<=65536?Uint16Array.from(runs):Uint32Array.from(runs);
  index.next=next.length<=32768?Int16Array.from(next):Int32Array.from(next);
 }catch(error){if(!(error instanceof RangeError))throw error;}
 return index;
}
export class Standing extends Space{
 constructor(){
  super();
  this.parts=new Map();this.blocks=new Map();this.sorted=0;this.saved=0;
  // Feet, sights and nearby walkers keep asking for the same few
  // metres. Cache empty columns too, always checking the full key.
  // A batch of edits drops every old list on its first change.
  const keys=new Int32Array(512),lists=new Array(512);
  let used=false;
  this.forgetMetres=()=>{
   if(used){keys.fill(0);lists.fill(null);used=false;}
  };
  this.table={get:k=>{
   const slot=Math.imul(k,2654435761)>>>23;
   if(keys[slot]===k&&k!==0)return lists[slot];
   const list=this.list(k);
   keys[slot]=k;lists[slot]=list;used=true;
   return list;
  }};
 }
 clear(){
  this.forgetMetres();
  this.parts.clear();this.blocks.clear();this.sorted=0;this.saved=0;this.revision++;
  this.x0=this.y0=this.z0=Infinity;this.x1=this.y1=this.z1=-Infinity;
 }
 list(k){
  const x=(k&1023)-512,y=(k>>>20)-512,z=((k>>>10)&1023)-512;
  const block=this.blocks.get(blockOf(x,y,z));
  if(!block)return;
  let list=block.lists.get(k);
  if(list!==undefined)return list||undefined;
  for(const id of block.ids){
   const p=this.parts.get(id);
   // A block can still name a removed patch. Keep testing its neighbours.
   if(!p)continue;
   if(x<p.minX||x>p.maxX||y<p.minY||y>p.maxY||z<p.minZ||z>p.maxZ)continue;
   const m=p.metres||this.sort(p),w=m.wide;
   for(let i=0;i<w.length;i+=7)if(x>=w[i+1]&&x<=w[i+4]&&y>=w[i+2]&&y<=w[i+5]&&z>=w[i+3]&&z<=w[i+6])list=this.hold(list,p,m,id,w[i]);
   if(m.next){
    for(let i=m.heads.get(k)??-1;i>=0;i=m.next[i])list=this.hold(list,p,m,id,m.runs[i]);
   }else{
    let j=m.heads[x+z*m.nx+y*m.h+m.offset];
    while(j){
     const link=m.runs[j-1];j=link>>>16;
     list=this.hold(list,p,m,id,link&65535);
    }
   }
  }
  block.lists.set(k,list||null);
  return list;
 }
 sort(p){
  if(this.sorted>most){
   this.sorted=0;this.forgetMetres();
   // Evict decoded spans first. Compact links depend only on the
   // immutable patch, so revisiting a block need not build them again.
   const drop=this.saved>4194304;
   if(drop)this.saved=0;
   for(const q of this.parts.values()){
    const m=q.metres;q.metres=null;
    if(drop)q.index=null;
    else if(m&&!m.next){m.items=null;q.index=m;}
   }
   for(const b of this.blocks.values())b.lists.clear();
  }
  if(p.index){
   p.metres=p.index;p.index=null;p.metres.items=new Array(p.raw.length/4);
  }else{
   const m=p.metres=metres(p);
   if(!m.next)this.saved+=m.runs.buffer.byteLength+m.heads.byteLength+m.wide.length*8;
  }
  this.sorted+=p.metres.runs.length;
  return p.metres;
 }
 // One span is the same item in every metre it crosses: a ray that has
 // tested it once passes it by in the next.
 hold(list,p,m,owner,j){
  let item=m.next?m.items.get(j):m.items[j];
  if(!item){
   item={a:decodeRun(p.raw,j*4),owner,last:0};
   if(m.next)m.items.set(j,item);else m.items[j]=item;
  }
  if(!list){list=[];list.fine=null;list.tight=null;list.lo=32768;list.hi=-32768;}
  const a=item.a;
  if(!plant(a[6])){if(a[1]<list.lo)list.lo=a[1];if(a[4]>list.hi)list.hi=a[4];}
  list.push(item);return list;
 }
 file(id,p,here){
  this.forgetMetres();
  for(let y=p.minY>>3;y<=p.maxY>>3;y++)for(let z=p.minZ>>3;z<=p.maxZ>>3;z++)for(let x=p.minX>>3;x<=p.maxX>>3;x++){
   const k=bucket(x,y,z);
   let block=this.blocks.get(k);
   if(!block){if(!here)continue;this.blocks.set(k,block=new Block());}
   block.lists.clear();
   if(here)block.ids.add(id);
   else{block.ids.delete(id);if(!block.ids.size)this.blocks.delete(k);}
  }
 }
 edit(id,raw){
  const old=this.parts.get(id);
  if(old){
   this.revision++;this.file(id,old,false);
   // Recutting the same plate retires its old links. Only resident
   // links count toward the limit that clears the whole street.
   const oldIndex=old.metres||old.index;
   if(oldIndex&&!oldIndex.next)this.saved-=oldIndex.runs.buffer.byteLength+oldIndex.heads.byteLength+oldIndex.wide.length*8;
   if(old.metres){this.sorted-=old.metres.runs.length;old.metres=null;}
   if(!raw)this.parts.delete(id);
  }
  changeLight(id,raw);
  if(!raw)return;
  this.revision++;
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(let i=0;i<raw.length;i+=4){
   const b=raw[i+1],a=raw[i],c=raw[i+2];
   let x0,y0,z0,x1,y1,z1;
   if(b<1073741824){
    x0=((a&524287)-262144)*.125;y0=((b&131071)-65536)*.125;z0=((c&524287)-262144)*.125;
    x1=x0+((a>>>19)+1)*.125;y1=y0+((b>>>17)+1)*.125;z1=z0+((c>>>19)+1)*.125;
   }else{
    x0=(a&65535)-32768;x1=(a>>>16)-32768;
    y0=(b&65535)-32768;y1=(b>>>16)-32768;
    z0=(c&65535)-32768;z1=(c>>>16)-32768;
   }
   if(x0<minX)minX=x0;if(x1>maxX)maxX=x1;
   if(y0<minY)minY=y0;if(y1>maxY)maxY=y1;
   if(z0<minZ)minZ=z0;if(z1>maxZ)maxZ=z1;
  }
  minX=Math.floor(minX/U);minY=Math.floor(minY/U);minZ=Math.floor(minZ/U);
  maxX=Math.ceil(maxX/U)-1;maxY=Math.ceil(maxY/U)-1;maxZ=Math.ceil(maxZ/U)-1;
  const p={raw,metres:null,index:null,minX,minY,minZ,maxX,maxY,maxZ};
  this.parts.set(id,p);
  if(raw.length)this.file(id,p,true);
  this.x0=Math.min(this.x0,minX);this.x1=Math.max(this.x1,maxX);
  this.y0=Math.min(this.y0,minY);this.y1=Math.max(this.y1,maxY);
  this.z0=Math.min(this.z0,minZ);this.z1=Math.max(this.z1,maxZ);
 }
}
