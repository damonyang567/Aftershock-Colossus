import {upgradePrice} from './combat/arsenal.js';
import {serviceNear} from './gale.js';
// Last Light v3, coop/match.js. The first six indices are also read by
// older rooms. Only these fixed phrases (never free text) cross a seat.
export const bloater=6,brute=7,guard=8,ammo=9,vesper=10,restock=11;
export const phrases = [
  "Regroup on me",        // 0  ordinary call
  "Watch out!",           // 1  nearby danger
  "Need supplies",        // 2  low health
  "Heading to the door",  // 3  door
  "Help me up!",          // 4  down
  "I’m on my way",        // 5  near a teammate who needs help
  "Bloater! Back up!",
  "Brute! Sidestep!",
  "Crossing Guard! Watch signs",
  "Full Restock here!",
  "Vesper ready!",
  "Full Restock · 100 pts"
];

const distance=(p,a)=>Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z);
export function threat(e){
 if(!(e.hp>0)||e.dead||e.crawl||e.entry||e.action>=10||e.falling&&e.falling!==3||e.iceTicks>0)return 0;
 return e.kind===4?bloater:e.kind===2?brute:e.kind===6?guard:0;
}
// Read the sender's sight only on a deliberate ping. Give a lit fuse or
// a real charge priority over a closer idle special and a station.
export function tactical(w,p,nav){
 let code=0,best=Infinity;
 for(const e of w.enemies){
  const kind=threat(e);
  if(!kind)continue;
  const d=distance(p,e);
  if(d>(kind===guard?35:kind===brute?16:11))continue;
  const attacking=kind===bloater&&e.action===1||kind===brute&&!(e.actionArg<0)&&(e.action===2||e.action===3);
  const score=d-(attacking?40:0);
  if(score>=best||nav?.clear&&!nav.clear(p,e))continue;
  best=score;code=kind;
 }
 if(code)return code;
 for(const a of w.pickups||[])if(a.kind===1&&a.until>w.time&&distance(p,a)<9&&(!nav?.clear||nav.clear(p,a)))return ammo;
 // Use the shop's own deck, visibility and price checks. A broken
 // station or an unaffordable next tier is never a ready press.
 const site=w.stations?.length&&serviceNear(w,p,nav);
 if(site?.kind==='ammo'&&w.phase==='break')return restock;
 if(site?.kind==='vesper'&&p.gear&&!p.gear.cycle){
  const cost=upgradePrice(p.gear);
  if(cost&&p.points>=cost)return vesper;
 }
 return 0;
}
