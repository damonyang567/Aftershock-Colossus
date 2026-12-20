import {garageAmmoNear} from './garageAmmo.js';
// Ready is a separate held action, never a button edge for a station or
// a perk. An old client's empty field is a non-vote.
import {keepChain} from './roundChain.js';
import {wallNear} from './wall.js';
import {supplyNear} from './supplies.js';
import {powerNear} from './power.js';
import {garageNear} from './workshop.js';
import {finaleReturning,finaleAvailable} from './finale.js';
export function teamOpen(nav,w,p){
 if(w?.phase==='break'&&(finaleReturning(w)||finaleAvailable(w,p,nav)))return false;
 if(!nav?.crewVotes||nav.solo||w?.players?.length<2||w?.phase!=='break'||!p?.hp||p.away||p.flightOwner||
     p.gear.cycle||p.gear.post||w.nextWave-w.time<=1.0001)return false;
 for(const a of w.stations){
  const dx=p.x-a.x,dy=p.y-a.y,dz=p.z-a.z;
  const squared=dx*dx+dy*dy+dz*dz;
  if(a.kind==='gale'?squared<2.85*2.85:squared<=6.76)return false;
 }
 return !wallNear(nav,p)&&!supplyNear(nav,p)&&!garageNear(nav,p)&&!garageAmmoNear(nav,p)&&(!!w.powerOn||!powerNear(nav,w,p));
}
export function submitVote(nav,w,p,down,allowed){
 if(!down){nav.voteHeld=false;nav.voteBlocked=false;return false;}
 if(!allowed||!teamOpen(nav,w,p))nav.voteBlocked=true;
 nav.voteHeld=!nav.voteBlocked;
 return nav.voteHeld;
}
// A rescue in progress takes priority. Only players whose full rescue
// window has ended can sit out a vote. All other seats hold together.
// Use the same last 20 Hz step for the beacon, roster and Ready count.
export function bleedSteps(w,p){
 return p.hp>0||p.away||p.flightOwner||p.bloomTicks?0:Math.max(0,Math.round((p.downUntil||0)*20)-w.frame);
}
export function voters(w){
 let count=0;
 for(const p of w.players)if(!p.away&&!p.flightOwner&&(p.hp>0||bleedSteps(w,p)))count++;
 return count;
}
export function tally(w,nav,hands){
 if(!nav.crewVotes||nav.solo)return;
 if(w.phase!=='break'||w.nextWave-w.time<=1.0001){
  w.readyVotes=w.readySince=0;
  return;
 }
 const count=voters(w);
 let votes=0,marks=0;
 for(const h of hands){
  if(h.aid!==1||h.stale||h.unconfirmed||h.buttons&2)continue;
  const p=w.players.find(p=>p.id===h.id&&p.seat===h.seat);
  if(p&&!(marks&p.mark)&&(h.respawn||0)===p.respawn&&teamOpen(nav,w,p)){
   marks|=p.mark;votes++;
  }
 }
 if(!votes||votes!==count||votes!==w.readyVotes)w.readySince=0;
 w.readyVotes=votes;
 if(!votes||votes!==count)return;
 if(!w.readySince)w.readySince=w.frame;
 if(w.frame-w.readySince>=12){
  for(const p of w.players)if(!p.away&&!p.flightOwner&&p.hp>0)keepChain(p.roundChain,w.time);
  w.nextWave=w.time+1;
  w.readySince=w.readyVotes=0;
 }
}
