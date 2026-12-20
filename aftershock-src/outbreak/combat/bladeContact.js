// Melee has the same physical surface queue as shots, but only once
// at the instant the edge passes through the target. Never post a hit
// from a button, a predicted swing or a sweep already stopped by flesh.
import {queueImpact} from './surfaceQueue.js';
import {strikeOffset} from './flight.js';
import {cue} from './contacts.js';
import {zombiePace} from '../encounters.js';
import {stagger} from '../melee.js';
import {knock} from '../ocean.js';
import {gateStops} from '../gardenCollision.js';

// tideFeet's "arrived" value. Gun ammo slots remain untouched, so a
// guest gets this one display flag from the confirmed swing cue.
export const knifeLanding=131072;

export function bladeWall(ctx,p,w,origin,dir,reach,power){
 if(!ctx.strike||!ctx.trace)return;
 const h=ctx.trace(...origin,...dir,reach);
 const distance=h?.distance??h?.d;
 if(!(distance>0&&distance<=reach&&Number.isFinite(h.mat??h.m)))return;
 const x=origin[0]+dir[0]*distance,y=origin[1]+dir[1]*distance,z=origin[2]+dir[2]*distance;
 const hit={x,y,z,distance,mat:h.mat??h.m,windowFrame:!!h.windowFrame,dynamic:!!(h.dynamic||h.body||h.bed)};
 const seed=Math.imul(p.id,1664525)^Math.imul(Math.round(ctx.time*20),0x9e3779b1)^ctx.seed^0xb1ade;
 cue(ctx,p,106,w,hit,hit.mat);
 queueImpact(ctx,p,hit,origin,dir,power,seed,strikeOffset);
}

// Last Ride Out simulation.js, katana.strike and repel. In town the
// three otherwise unused velocity words carry x, remaining time and z.
// Capsize keeps Aftershock's actual ballistic knockback and sea entry.
export function bladeRepulse(nav,a,hit){
 if(a.action>=10||a.falling||!(a.hp>0))return;
 if(!a.crawl&&(a.kind<=1||a.kind===2||a.kind===3||a.kind===5||a.kind===6)){
  a.windup=0;
  a.meleeClock=Math.fround(Math.max(a.meleeClock||0,.48));
 }
 if(nav?.map!==2)return;
 a.vx=Math.fround(hit.dx);a.vz=Math.fround(hit.dz);a.vy=1;
}

// Outbreak katana.dash, shortened to a single planted step. Use the
// survivor footprint from tideStep, including support under both feet.
// Never pull the player off a ledge or out of a swim to finish a cut.
export function knifeStep(nav,p,dx,dz,distance){
 if(!(distance>0)||!nav?.floor||p.gear.edgeMaskHi||nav.inPool?.(p))return 0;
 const floor=nav.floor(p.x,p.y,p.z,true);
 if(!Number.isFinite(floor)||Math.abs(floor-p.y)>.06)return 0;
 const sx=p.x,sz=p.z;
 let travel=0;
 while(distance-travel>1e-6){
  const next=Math.min(distance,travel+.08);
  const x=Math.fround(sx+dx*next),z=Math.fround(sz+dz*next);
  const y=nav.floor(x,p.y,z,true);
  if(!Number.isFinite(y)||Math.abs(y-p.y)>.12||gateStops(nav,p.x,p.y,p.z,x,y,z))break;
  if(nav.clearLoose){
   const h=Math.max(p.y,y)+.006;
   let open=true;
   for(let side=-1;side<=1;side++){
    const u=dz*side*.23,v=-dx*side*.23,r=side?.16:.28;
    if(!nav.clearLoose(p.x+u,h,p.z+v,x+u+dx*r,h,z+v+dz*r,1.79)){open=false;break;}
   }
   if(!open)break;
  }
  p.x=x;p.y=Math.fround(y);p.z=z;travel=next;
 }
 return travel;
}

// The shove carries no damage, points or extra impact events. Keep
// Outbreak's decelerating repel on Meridian, the ship's swept physics
// on Capsize, and a ground-clipped step on maps without a repel clock.
export function knifeShove(nav,a,dx,dz,now,crowded){
 if(!(a.hp>0)||a.dead||a.falling||a.action>=10||a.bowled?.repulse||a.kind===6)return;
 const heavy=a.kind===2;
 if(heavy&&a.action===3)return;
 stagger(a,now,heavy?.48:crowded?.81:.59);
 const force=(crowded?2.1:1.15)*(heavy?.38:1);
 nav?.routes?.delete(a);
 if(nav?.map===5){
  const speed=force*2.35;
  knock(a,{x:dx*speed,y:heavy?0:.48,z:dz*speed});
 }else if(nav?.map===2){
  a.vx=Math.fround(dx*force);a.vz=Math.fround(dz*force);a.vy=1;
 }else if(nav?.advance){
  moveBack(a,nav,dx*force*zombiePace,dz*force*zombiePace);
 }
}
function moveBack(a,nav,x,z){
 const to={x:a.x+x,z:a.z+z,y:a.y};
 // Stay on the walkable surface. Do not route around cover during knockback.
 for(let left=Math.hypot(x,z);left>1e-6;left-=.08){
  if(!nav.advance(a,to,Math.min(.08,left)))break;
 }
 a.x=Math.fround(a.x);a.y=Math.fround(a.y);a.z=Math.fround(a.z);
}
export function repelTown(a,nav,dt){
 const before=a.vy;
 const left=Math.max(0,before-dt/.19);
 const step=(before*before-left*left)*zombiePace;
 if(step>0&&nav.advance&&(a.vx||a.vz))moveBack(a,nav,a.vx*step,a.vz*step);
 a.vy=Math.fround(left);
 if(!a.vy)a.vx=a.vz=0;
}
