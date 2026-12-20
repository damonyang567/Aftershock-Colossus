import {income,payout} from '../windfalls.js';
import {payment} from '../scoreInk.js';
import {cameraWalk} from '../camera/walking.js';
import {stats} from './arsenal.js';

// A hit carries an exact endpoint in the next event. Only open-air shots
// need a heading. Use the unused high bit of the existing 24-bit value.
// Loomswift still carries every round's alternating note and ammo count.
const air=1<<23;
export function openHeading(dir,pair,ammo){
 const bins=pair?512:4096,steps=pair?126:2046;
 const yaw=Math.round(Math.atan2(dir[0],-dir[2])*bins/(2*Math.PI))&(bins-1);
 const tilt=Math.round((.5+Math.atan2(dir[1],Math.hypot(dir[0],dir[2]))/Math.PI)*steps);
 return air|(pair?ammo<<16:0)|(tilt*bins+yaw);
}
export function openEnd(e){
 if(!(e.mat&air))return null;
 const pair=e.weapon===7,bins=pair?512:4096,steps=pair?126:2046;
 const yaw=(e.mat&(bins-1))*2*Math.PI/bins;
 const tilt=(Math.min(steps,Math.floor(e.mat/bins)&(steps+1))/steps-.5)*Math.PI;
 const flat=75*Math.cos(tilt);
 return {x:e.x+Math.sin(yaw)*flat,y:e.y+75*Math.sin(tilt),z:e.z-Math.cos(yaw)*flat};
}
export function alternatingAmmo(mat){return mat&air?(mat>>>16)&127:mat-1;}

// An airborne finish is a separate personal award. Leave the victim's
// credit, the ordinary precision bonus, the chain and the assist split
// alone. One trigger per writer step, even for a whole Rivet Sun fan.
const awarded=new WeakMap();
export function airFinish(s,w,hit){
 const nav=s.outbreakNav;
 // network.ageEffects stamps only the elected writer's live step. A
 // decoded guest bank never carries that stamp, even on a takeover.
 if(!nav||!w||!hit||s.outbreak!==w||!s.zombies||s.pendingReset||s.syncing||s.loading||
    nav.voiceGuest||nav.soloPaused||w.phase==='lost'||!w.events||
    w.cueStamp!==Math.floor(time.now*60)+1||hit.at!==w.time||
    hit.predicted||hit.stowed||!hit.victim||!(hit.seq>1)||
    (hit.kind!==104&&hit.kind!==105))return 0;
 const gun=stats(hit.weapon,hit.tier);
 if(!gun||gun.energy)return 0;
 const p=w.players.find(a=>a.id===hit.owner);
 if(!p||p.away||p.flightOwner||p.gear?.edgeMaskHi||!(p.hp>0)||p.killAt!==hit.at||p.hitAt!==hit.at||
    awarded.get(p)===hit.at)return 0;
 // Read the original event ring. A matched preview may have a copied
 // report in the presentation list, and a wrapped prefix may have none.
 const events=w.events,index=events.length-1-(w.event-hit.seq);
 if(events[index]!==hit)return 0;
 let i=index,head=hit.kind===105,victim=hit.victim,burst=0;
 while(i>0){
  const e=events[--i];
  if(e.at!==hit.at||e.seq!==hit.seq+i-index||e.predicted||e.stowed)return 0;
  // survival.burst emits the dying bloater and any chained detonations
  // before hurt emits the fatal pellet. The first blast in that run
  // must name this pellet's victim. Never bridge unrelated reports.
  if(e.kind===121&&e.owner===0&&e.weapon===0&&e.tier===0&&e.mat>0){
   burst=e.mat;
   continue;
  }
  if((burst&&burst!==victim)||e.owner!==p.id||e.weapon!==hit.weapon||e.tier!==hit.tier)return 0;
  if(e.kind===101)break;
  if(hit.weapon!==16||e.kind<102||e.kind>105)return 0;
  victim=e.kind>=104?e.victim:0;
  burst=0;
  // A head pellet may have landed before the final body pellet.
  if(e.kind===105&&e.victim)head=true;
 }
 const shot=events[i];
 if(shot.kind!==101||shot.weapon!==16&&(shot.mat&air)||
    !(shot.y-p.y>=.35&&shot.y-p.y<=2.35&&(shot.x-p.x)**2+(shot.z-p.z)**2<=.65**2))return 0;
 // Match Outbreak crossing.js and the Guard's 4 cm rule. Use the
 // actual deck below the feet, including loose panels at the jump apex.
 if(p.id===w.localId&&(s.fly||s.zExit||!s.zLift&&(!cameraWalk.valid||cameraWalk.ground)))return 0;
 if(nav.inPool?.(p))return 0;
 const deck=nav.trace?.(p.x,p.y+.06,p.z,0,-1,0,2.8);
 const floor=deck?.y??nav.floor?.(p.x,p.y,p.z);
 if(!Number.isFinite(floor)||!(p.y>floor+.04))return 0;
 const amount=payout(w,p,head?25:10);
 awarded.set(p,hit.at);
 income(p,amount);
 payment(w,p,amount,head?'AIR PRECISION':'AIR SHOT');
 return amount;
}
