import {splitSeats} from './studyChairs.mjs';
import {rect,planFor} from './spaces.mjs';
import {entryFor,entryPosition} from './entry.mjs';
import {roomPosts} from './interiorPosts.mjs';
const cache=new WeakMap();
const crosses=(a,b,gap)=>Math.abs(a.x-b.x)<(a.w+b.w)*.5+gap&&Math.abs(a.z-b.z)<(a.d+b.d)*.5+gap;
function envelope(f){
 if(cache.has(f))return cache.get(f);
 const solids=[],p=planFor(f),d=entryFor[f.index];
 const r=f.floors>12?19:14;
 for(let i=0;i<f.posts.length;i+=2)solids.push({x:f.posts[i]/40,z:f.posts[i+1]/40,w:r/20,d:r/20});
 for(const a of roomPosts(f,p))solids.push(a);
 for(let k=0;k<f.walls.length;k+=5){
   const [x,z,X,Z]=f.walls.slice(k,k+4);
   solids.push({x:(x+X)/80,z:(z+Z)/80,w:(X-x)/40,d:(Z-z)/40});
 }
 const walls=solids.length;
 if(d){
   const [x,z]=entryPosition(d,(d.leaf-d.inside)*.5);
   const length=(d.inside+d.leaf)/40,clear=Math.min(1.31,d.width*1.53);
   solids.push({x,z,w:d.nx?length:clear,d:d.nx?clear:length});
 }
 const env={solids,walls};cache.set(f,env);
 return env;
}
const fixed=new Set(['tank','court','rim','hoop','stage','lectern','audience','stands','curtain']);
const both=new Set(['closet','shelf','locker','bookcase','board','exhibit','menu','computer','desk','pupil','bench']);
function adjust(a,bounds,avoid){
 const rotated=Math.abs(Math.sin(a.angle))>.5;
 const min=a.tag==='loft'||a.tag==='bed'?1.85:a.tag==='desk'?1.01:.85;
 const ratios=both.has(a.tag)?[1,.96,.89,.81,.73,.66]:a.tag==='bed'||a.tag==='loft'?[1,.97,.92,.87]:[1];
 let best=null,score=Infinity;
 for(const ratio of ratios){
   const width=a.width*ratio;
   if(ratio<1&&width<min)break;
   const w=rotated?a.depth:width,d=rotated?width:a.depth;
   const halfX=(bounds.w-w)*.5-.016,halfZ=(bounds.d-d)*.5-.016;
   if(halfX<0||halfZ<0)continue;
   const X=[a.x,bounds.x-halfX,bounds.x+halfX],Z=[a.z,bounds.z-halfZ,bounds.z+halfZ];
   for(const v of avoid){
     const dx=(v.w+w)*.5+.058,dz=(v.d+d)*.5+.058;
     if(Math.abs(a.x-v.x)<dx+2&&Math.abs(a.z-v.z)<dz+2){
       X.push(v.x-dx,v.x+dx);
       Z.push(v.z-dz,v.z+dz);
     }
   }
   for(const x of X){
     if(Math.abs(x-bounds.x)>halfX+1e-6)continue;
     for(const z of Z){
       if(Math.abs(z-bounds.z)>halfZ+1e-6)continue;
       const dx=x-a.x,dz=z-a.z;
       const cost=dx*dx+dz*dz+5*(1-ratio)**2;
       if(cost>=score)continue;
       const pos={x,z,w,d,width};
       if(avoid.some(b=>crosses(pos,b,.034)))continue;
       best=pos;score=cost;
     }
   }
 }
 if(best)Object.assign(a,best);
}
export function fitAroundColumns(f,layer,items){
 const {solids,walls}=envelope(f);
 const spaces=layer.rooms.map(()=>[]);
 for(const a of items)spaces[a.k].push(a);
 for(let k=0;k<layer.rooms.length;k++){
   const r=layer.rooms[k],area=rect(r,0,0,r.w,r.d);
   const structure=solids.filter((v,i)=>i<walls&&crosses(area,v,.04));
   if(!structure.length)continue;
   const room=spaces[k];
   const walk=r.door?rect(r,0,-r.side*r.d*.24,Math.max(.945,r.door-.071),r.d*.54):null;
   for(const a of room){
     if(fixed.has(a.tag)||!structure.some(v=>crosses(a,v,.02)))continue;
     const avoid=room.filter(t=>t!==a).concat(structure,solids.slice(walls));
     if(walk)avoid.push(walk);
     adjust(a,area,avoid);
   }
 }
 // A chair must not catch the player just past the end of the entry
 // path, including a lateral approach close to either jamb.
 const chairs=solids.slice();
 if(chairs.length>walls){
    const portal=chairs[walls];
    chairs[walls]={...portal,w:portal.w+.72,d:portal.d+.72};
 }
 splitSeats(layer,items,chairs);
}
