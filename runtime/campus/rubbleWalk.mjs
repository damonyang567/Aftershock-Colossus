// Campus landing and walk tests include tipped slabs, solid released
// furniture and settled fragments. Loose visual particles do not block.
import {LooseGround} from './looseGround.mjs';
import {clearBody,humanLanding} from '../colossus/returnWalk.mjs';
import {metricGrid} from './metres.mjs';
import {S} from '../../aftershock-src/solid/runs.js';
const R=.238,eye=1.75;
const cache=new WeakMap();

function freeFloor(loose,x,y,z,r=R,clearance=1.938,maxLift=7.5){
 let next=y;
 // Sections of the same tilted beam can touch, and a broken floor
 // may rest on a lower one. Stop at a gap with real head clearance.
 for(let i=0;i<9;i++){
    const current=next;
    loose.survey(x,z,r,current+.00001,current+clearance,a=>{
      next=Math.max(next,a[4]*S);
    });
    if(next===current)return current;
    if(next>y+maxLift)return Infinity;
 }
 return Infinity;
}
function standingRoom(ground,x,y,z,target){
 return Number.isFinite(target)&&clearBody(ground,x,target,z)&&
    (target<=y+.01||!ground.ray(x,y+.32,z,0,1,0,target-y+1.66,false));
}
function firstStep(loose,x,y,z,dx,dz){
 for(let t=.25;t<=2.51;t+=.371){
   if(!loose.free(x+dx*t,z+dz*t,.252,y+(t>1.1?1.21:.53),y+1.97))return t;
 }
 return 3;
}
export function rubbleLanding(ground,bounds,g,loose){
 if(!loose)return humanLanding(ground,bounds,g);
 loose.locate(g.x,Math.max(0,g.y||0),g.z,15.25,19+Math.abs(g.y||0),13);
 if(!loose.used&&!loose.shelves)return humanLanding(ground,bounds,g);
 const dx=Math.sin(g.yaw),dz=Math.cos(g.yaw);
 let score=-Infinity,alternative=null;
 // Keep the old spot on clear ground. On a pile try to remain on the
 // same side of an intact wall, and favour a clear first step over a long
 // teleport. If debris covers the street allow the top of *that* pile.
 function offered(x,y,z){
   const target=freeFloor(loose,x,y,z,R,2.087,9);
   if(!standingRoom(ground,x,y,z,target))return false;
   const dist=Math.hypot(x-g.x,z-g.z),rise=target-y;
   const step=firstStep(loose,x,target,z,dx,dz);
   const wall=ground.ray(x,target+eye,z,dx,0,dz,3,false);
   if(!rise&&step>2&&!wall&&dist<=4.21)return true;
   const value=Math.min(step,wall?.d??3)*2-dist*.43-rise*.82;
   if(value>score){score=value;alternative={x,y:target,z};}
   return false;
 }
 const spot=humanLanding(ground,bounds,g,false,offered);
 if(spot)return spot;
 if(alternative)return alternative;
 const fallback=humanLanding(ground,bounds,g);
 const h=freeFloor(loose,fallback.x,fallback.y,fallback.z,R,2,18);
 if(standingRoom(ground,fallback.x,fallback.y,fallback.z,h))fallback.y=h;
 return fallback;
}
// A plank can edge into an otherwise stationary player after the spot
// was selected. Move only when a new face actually crosses their body.
function recover(c,ground,loose){
 const [x,y,z]=c.at,bottom=y-eye;
 const h=freeFloor(loose,x,bottom,z,R,1.916,3.12);
 if(h===bottom)return;
 if(h-bottom<=.52&&standingRoom(ground,x,bottom,z,h)){
   c.at[1]=h+eye;c.vel[1]=Math.max(0,c.vel[1]);
   return;
 }
 // Probe a short sideways escape before accepting a tall upward step.
 // Never project the camera directly through a remaining static wall.
 for(const d of [.235,.49,.82,1.18,1.63])for(let i=0;i<8;i++){
   const yaw=c.yaw+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/4;
   const a=Math.sin(yaw),b=Math.cos(yaw),u=x+a*d,v=z+b*d;
   if(ground.ray(x,bottom+.82,z,a,0,b,d,false)||ground.ray(x,y,z,a,0,b,d,false))continue;
   const top=freeFloor(loose,u,bottom,v,R,1.973,.475);
   if(!standingRoom(ground,u,bottom,v,top))continue;
   if(!ground.ray(u,top+.034,v,0,-1,0,1.12,false)&&loose.free(u,v,R,top-1.09,top+.018))continue;
   c.at=[u,top+eye,v];c.stepLift=0;
   return;
 }
 if(standingRoom(ground,x,bottom,z,h)){
   c.at[1]=h+eye;c.stepLift=0;c.vel[1]=Math.max(0,c.vel[1]);
 }
}
export function campusFooting(ground,loose){
 const grid=Object.create(ground);
 grid.loose=(x,z,r,lo,hi,read)=>loose.survey(x,z,r,lo,hi,read);
 return {
   leave:(bounds,g)=>rubbleLanding(ground,bounds,g,loose),
   room(x,y,z,yaw){
     loose.locate(x,y,z,2.5,1,3);
     if(!loose.used&&!loose.shelves)return true;
     return loose.free(x,z,.286,y+.021,y+1.994)&&
        firstStep(loose,x,y,z,Math.sin(yaw),Math.cos(yaw))>.969;
   },
   touchDown(at,from){
     const [x,,z]=at,low=at[1]-eye;
     const limit=Math.max(low+.03,from[1]+.36);
     loose.locate(x,low,z,.46,1,limit-low+2.1);
     let best=low;
     loose.survey(x,z,R,low,limit,a=>{
       const top=a[4]*S;
       if(top>best&&top<=limit)best=top;
     });
     if(best>low&&standingRoom(ground,x,low,z,best)&&loose.free(x,z,R,best+.0001,best+1.941))
       return [x,best+eye,z];
     return at;
   },
   walk(c,stride,dt){
     const [x,y,z]=c.at;
     loose.locate(x,y-eye,z,Math.max(2.12,stride+1.93),Math.max(3,1-dt*c.vel[1]),5.5);
     if(!loose.used&&!loose.shelves)return ground;
     recover(c,ground,loose);
     return grid;
   }
 };
}
export function rubbleWalk(s,stage){
 let v=cache.get(stage);
 if(!v||v.s!==s||v.original!==stage.grid){
    const loose=new LooseGround(s,stage);
    v={s,original:stage.grid,...campusFooting(metricGrid(stage.grid),loose)};
    cache.set(stage,v);
 }
 return v;
}
