// A firing lead names the actual charge objects in one world. Only
// numeric input rows travel to the helper. Replies can be abandoned
// without spending a single tick waiting, or editing any material.
import {sliceData,item,row,link} from './sliceBank.js';
import {sliceHost,sliceKernel} from './slices.js';

export function cutDelivery(post){
 let active=null,serial=0,completed=null;
 const route={};
 // The front of a quiet room shouldn't allocate a slab of scratch.
 route.start=(s,group)=>{
  if(!active){
   const queue={ready:true,dispatch};
   active=sliceHost(sliceData(),queue);
  }
  return active.start(s,group);
 };
 function dispatch(){
  const p=active,stamp=++serial;
  p.ready=false;completed=null;
  const slice={
   owners:p.owners.slice(0,p.ownersCount*item),stock:p.stock.slice(0,p.inputs*row),
   shots:p.shots.slice(),links:p.links.slice(0,p.linkCount*link),space:p.space.slice(),
   hardness:p.hardness.slice(),fuel:p.fuel.slice()
  };
  return post(slice,result=>{
   if(stamp!==serial||!result||result.links.length!==p.linkCount*link||
      result.amount.length!==p.linkCount)return;
   p.links.set(result.links);p.amount.set(result.amount);
   p.table=result.table;p.f=new Float32Array(p.table.buffer);p.short=new Int16Array(p.table.buffer);
   p.ready=true;
  });
 }
 // A missed deadline, changed support, or intervening tool takes the
 // regular exact fracture path. Don't expose a partially received wave.
 // Once the last fuse has fired there is no reason to retain
 // several blocks of material records for the rest of a play session.
 route.finish=s=>{
  if(active&&s.f>=active.last){
   serial++;completed=active.ready?active.counters:null;active=null;
  }
 };
 route.prime=s=>active.prime(s);
 route.accept=(s,a,n)=>active?.ready?active.accept(s,a,n):null;
 Object.defineProperties(route,{
  warm:{get:()=>active?.ready&&active.warm},
  counters:{get:()=>active?.counters||completed},
  returned:{get:()=>!!(active?.ready||completed)}
 });
 return route;
}
// A transferable result is published whole.
export function calculateCuts(batch){
 const table=new Int32Array(40*262144);
 const links=batch.links,amount=new Float64Array(links.length/link);
 const data={...batch,table,amount};
 sliceKernel(data);
 const n=Math.min(data.space[0],table.length);
 const buffer=table.buffer;
 const packed=typeof buffer.transferToFixedLength==='function'?
  new Int32Array(buffer.transferToFixedLength(n*4)):table.slice(0,n);
 return {table:packed,amount,links};
}
