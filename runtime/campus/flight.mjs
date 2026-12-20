// Free inspection flight still crosses walls. Accumulate input in the
// intended eye and resolve only the presented centre near solid surfaces.
// On release the safe centre becomes the position for aiming and landing.
// All positions in this module alone are native half-metres.
import {bucket} from '../../aftershock-src/solid/space.js';
import {S,U} from '../../aftershock-src/solid/runs.js';
import {plant} from '../../aftershock-src/solid/matter.js';
import {level} from './elevation.mjs';
import {GRID} from './records.mjs';

const groundParts=(GRID[0]/32)*(GRID[1]/32);
const margin=.164;
const same=(a,b)=>a&&a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2];
function support(grid,x,z,y){
 if(Math.abs(2*x)>=GRID[0]*.5||Math.abs(2*z)>=GRID[1]*.5)return -8.531;
 const cap=level(2*x,2*z)*.5;
 if(y>.436)return -8.531;
 // The first records are the pavement blocks. Trace just this column
 // through the live stock, including a newly stamped bowl or footprint.
 const X=x*U,Z=z*U;
 // A ground floor spans the slope from the highest entrance. Avoid the
 // sealed gap between its underside and the terrain, but allow entry to
 // an actual crater where the floor itself was removed.
 for(let j=0;j>=-9;j--){
   const row=grid.table.get(bucket(Math.floor(x),j,Math.floor(z)));
   if(!row)continue;
   let top=-Infinity,slab=-Infinity;
   for(const {a,owner} of row){
     if(X<a[0]||Z<a[2]||X>=a[3]||Z>=a[5])continue;
     if(a[6]===45&&a[4]*S<.091){slab=Math.max(slab,a[4]);continue;}
     if(typeof owner==='number'?owner>=groundParts:owner?.kind!=='road')continue;
     if(a[4]>top)top=a[4];
   }
   if(slab>-Infinity||top>-Infinity)return Math.max(slab,top)*S+.332;
 }
 // A tool that perforates every layer can leave the column completely
 // empty. Keep the lens in the excavation, above the underside of the map.
 return cap-.913;
}
function intrusion(grid,p,r){
 const [x,y,z]=p;
 let hit=null,best=0;
 const ix=Math.floor(x-r),iy=Math.floor(y-r),iz=Math.floor(z-r);
 for(let j=iy;j<=y+r;j++)for(let k=iz;k<=z+r;k++)for(let i=ix;i<=x+r;i++){
   const row=grid.table.get(bucket(i,j,k));
   if(!row)continue;
   for(const {a} of row){
     if(plant(a[6]))continue;
     const ax=x-a[0]*S+r,bx=a[3]*S-x+r,ay=y-a[1]*S+r,by=a[4]*S-y+r,az=z-a[2]*S+r,bz=a[5]*S-z+r;
     const d=Math.min(ax,ay,az,bx,by,bz);
     if(d<=best+1e-6)continue;
     best=d;
     hit=[a,ax,ay,az,bx,by,bz];
   }
 }
 return hit;
}
function nearest(grid,wish,prior,r){
 const start=intrusion(grid,wish,r);
 if(!start)return wish;
 const min=support(grid,wish[0],wish[2],wish[1]);
 // Visit the shortest projections first. When a shelf touches the next
 // deck, stepping slightly to its side should beat jumping over both.
 const tests=[{p:wish,hit:start,cost:0}],seen=[wish];
 for(let n=0;n<16&&tests.length;n++){
   let k=0;
   for(let i=1;i<tests.length;i++)if(tests[i].cost<tests[k].cost)k=i;
   const next=tests[k];tests[k]=tests.at(-1);tests.pop();
   const p=next.p,hit=next.hit||intrusion(grid,p,r);
   if(!hit)return p;
   for(let i=1;i<=6;i++){
     if(hit[i]>1.625)continue;
     const axis=(i-1)%3;
     const a=p.slice();a[axis]+=(i<4?-1:1)*(hit[i]+.002);
     if(a[1]<min-.001||seen.some(t=>same(a,t)))continue;
     const shift=Math.hypot(wish[0]-a[0],wish[1]-a[1],wish[2]-a[2]);
     const bias=Math.hypot(prior[0]-a[0],prior[1]-a[1],prior[2]-a[2]);
     tests.push({p:a,cost:shift+.072*Math.min(.97,bias)});
     seen.push(a);
   }
 }
 return null;
}
export function campusFlight(grid){
 let presented=null,target=null,revision=-1,last=[0,0,0],marginNow=margin;
 return function update(at,before){
   if(!grid?.table||at[1]>66)return;
   const moving=!same(before,at);
   if(!moving&&same(presented,at)&&grid.revision===revision){
      target=presented;marginNow=margin;return;
   }
   const desired=moving&&same(presented,before)?target.map((v,i)=>{
      const delta=at[i]-before[i];
      // Discard accumulated motion as soon as this axis stops or reverses.
      return (delta*last[i]>0?v:before[i])+delta;
   }):at.slice();
   const limit=support(grid,desired[0],desired[2],desired[1]);
   if(desired[1]<limit)desired[1]=limit;
   // If an inspection flight is held into the broad edge of a roof,
   // approach it with a tighter lens before crossing. Keep the tighter
   // clearance until free so it cannot alternate between two solutions.
   const lag=Math.hypot(desired[0]-at[0],desired[1]-at[1],desired[2]-at[2]);
   if(moving&&lag>.12)marginNow=Math.min(marginNow,Math.max(.071,margin-(lag-.12)*.68));
   const pt=nearest(grid,desired,before,marginNow)||nearest(grid,desired,before,.047)||
      (!intrusion(grid,before,.04)?before:[desired[0],desired[1]+.54,desired[2]]);
   if(same(pt,desired)||!moving)marginNow=margin;
   // Terrain cannot be traversed. A continued downward key must never
   // accumulate a large offset and make the controls feel unresponsive.
   if(pt[1]>desired[1]&&desired[1]===limit)desired[1]=pt[1];
   for(let i=0;i<3;i++){last[i]=at[i]-before[i];at[i]=pt[i];}
   presented=pt.slice();target=moving?desired:presented;revision=grid.revision;
 };
}
