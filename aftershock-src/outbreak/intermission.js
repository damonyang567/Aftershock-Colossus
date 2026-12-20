import {garageAmmoNear} from './garageAmmo.js';
// Last Ride Out's optional 650 ms ready hold. Only a solitary, active
// host may shorten the break. No new input or state crosses the network.
import {keepChain} from './roundChain.js';
import {rainNear} from './rain.js';
import {wallNear} from './wall.js';
import {supplyNear} from './supplies.js';
import {powerNear} from './power.js';
import {garageNear} from './workshop.js';
import {finaleReturning,finaleAvailable} from './finale.js';
export function readyOpen(nav,w,p){
 if(w?.phase==='break'&&(finaleReturning(w)||finaleAvailable(w,p,nav)))return false;
 if(!nav?.solo||w?.phase!=='break'||w.players.length!==1||!p?.hp||
    p.gear.cycle||p.gear.post||w.nextWave-w.time<=1.0001)return false;
 // A shopping prompt owns the controls. Never turn a held station button
 // into Ready, or Ready into an accidental purchase when walking up to it.
 for(const a of w.stations){
  const dx=p.x-a.x,dy=p.y-a.y,dz=p.z-a.z;
  const squared=dx*dx+dy*dy+dz*dz;
  if(a.kind==='gale'?squared<2.85*2.85:squared<=6.76)return false;
 }
 return !w.rain?.left&&!rainNear(w,p,nav)&&!wallNear(nav,p)&&!supplyNear(nav,p)&&!garageNear(nav,p)&&!garageAmmoNear(nav,p)&&(!!w.powerOn||!powerNear(nav,w,p));
}
export function readyStep(nav,w,p,down,live){
 const edge=!nav.readyDown&&down;
 nav.readyDown=!!down;
 if(!live||!down||!readyOpen(nav,w,p)){nav.readyFrame=0;return;}
 if(edge)nav.readyFrame=w.frame;
 if(!nav.readyFrame||w.frame-nav.readyFrame<13)return;
 keepChain(p.roundChain,w.time,w.wave<=4?2:0);
 w.nextWave=w.time+1;
 nav.readyFrame=0;
}
