// Visit actual room coordinates on the live campus. Reject a landing
// after an impact if its slab is missing or a new obstruction covers it.
import {inBlock} from './records.mjs';
import {at,baseY,ceilingY,floorFor,usage,useOf} from './spaces.mjs';
import {kit} from './roomKits.mjs';
import {clearBody} from '../colossus/returnWalk.mjs';
import {furnishedView} from './roomViews.mjs';

function standing(grid,x,y,z){
 if(!grid)return true;
 const hit=grid.ray(x,y+.21,z,0,-1,0,.29,false);
 // The packed browser grid keeps a numeric owner. The simulation grid
 // keeps the node. Both retain the slab material and height.
 if(!hit||Math.abs(hit.d-.21)>.023)return false;
 if(hit.owner?.kind?hit.owner.kind!=='slab':hit.a?.[6]!==6&&hit.a?.[6]!==45)return false;
 return clearBody(grid,x,y,z);
}
function direction(use,r,items){
 const W=r.w*.5,D=r.d*.5;
 if(use==='dorm'&&r.w>=3.6&&r.d>2.61){
   const t=r.side||-1;
   return [0,-t*(D-.61),-.352,t*(D-.78),-.147];
 }
 if(use==='pool'||use==='basin'){
   return [W-.48,D-.581,-W+.591,-D*.39,-.127];
 }
 if(use==='gym'&&r.w>84)return [26.311,11.426,-22.61,-5.245,.094];
 if(use==='gym')return [W*.773,D*.677,-W*.471,-D*.424,-.047];
 if(use==='library'||use==='server'){
    const run=items.length;
    return [run%2===0?.11:Math.min(W-.589,r.w/(2*run||2)),D-.691,0,-D+.314,-.132];
 }
 if(use==='dining')return [W-.613,D-.655,-W+1,-D*.406,-.117];
 if(use==='lecture'||use==='lab'||use==='study'||use==='hall'){
    const margin=use==='hall'?1.245:.464;
    return [Math.min(W-margin,14.9-W),0,-W+.48,-D*.077,use==='hall'?-.035:-.111];
 }
 return [W-.697,D-.72,-W+.895,-D*.573,-.183];
}
const deltas=[[0,0],[.346,0],[-.352,0],[0,-.47],[0,.49],[.58,-.36],[-.62,.392],
   [.124,-.915],[-.192,.874],[.119,-1.62],[0,1.62],[-1.01,0],[1.07,0]];
function blocked(items,x,z,margin){
 for(const a of items){
   if(['court','rim','tank'].includes(a.tag))continue;
   if(Math.abs(x-a.x)<a.w*.5+margin&&Math.abs(z-a.z)<a.d*.5+margin)return true;
 }
 return false;
}
export function insideView(f,j=0,grid,footing=null){
 if(!f||f.collar||!Number.isInteger(j)||j<0||j>=f.floors)return null;
 const q=floorFor(f,j),y=baseY(f,j),use=useOf(f,j),items=kit(f,j);
 if(ceilingY(f,j)-y<2.02)return null;
 const label=(j+1)+' 楼 · '+(q.venue?.upper?'二层楼座':usage[use])+'   [ / ] 换层';
 function trySpot(r,u,v,U,V,pitch,margin=.27){
   if(Math.abs(u)>r.w*.5-.286||Math.abs(v)>r.d*.5-.286)return null;
   const [x,z]=at(r,u,v),[a,b]=at(r,U,V);
   if(!inBlock(f,x,z)||blocked(items,x,z,margin)||!standing(grid,x,y,z))return null;
   const l=Math.hypot(a-x,b-z),yaw=Math.atan2(a-x,b-z);
   if(footing&&!footing.room(x,y,z,yaw))return null;
   if(grid&&grid.ray(x,y+1.75,z,Math.sin(yaw),0,Math.cos(yaw),Math.min(1.615,l*.73),false)&&margin>.071)return null;
   return [f.name,label,x,y+1.75,z,yaw,pitch,{f,j}];
 }
 for(let i=0;i<Math.min(8,q.rooms.length);i++){
    const r=q.rooms[i];
    const furnished=furnishedView(use,r,items,i,grid,trySpot);
    if(furnished)return furnished;
    const [u,v,U,V,pitch]=i===0&&q.venue?q.venue.view:direction(use,r,items.filter(a=>a.k===i&&(a.tag==='shelf'||a.tag==='rack')));
    for(const [s,t] of deltas){
       const a=trySpot(r,u+s,v+t,U,V,pitch);
       if(a)return a;
    }
    for(let k=0;k<7;k++)for(let l=0;l<7;l++){
       const a=trySpot(r,(3-k)*r.w*.139,(l-3)*r.d*.125,U,V,pitch,.227);
       if(a)return a;
    }
 }
 for(const hall of q.halls){
   const r={...hall},[X,Z]=at(hall,0,hall.v);r.x=X;r.z=Z;
   for(const a of [.329,0,-.223]){
     const v=trySpot(r,a*r.w,0,-.413*r.w,0,-.119,.18);if(v)return v;
   }
 }
 for(const r of q.rooms)for(let u of [0,.312,-.326])for(let v of [0,.32,-.32]){
   const a=trySpot(r,u*r.w,v*r.d,-.361*r.w,-.126*r.d,-.167,.032);
   if(a)return a;
 }
 return null;
}
