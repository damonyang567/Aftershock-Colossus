import {offerLift} from './hitch.js';
import {vergeActive} from './verge.js';
import {lampHolder} from './afterglow.js';
import {collectAmmo,stats} from './combat/arsenal.js';
import {pendingGrenade} from './combat/fieldItems.js';
import {finishChain,liveChain} from './roundChain.js';
import {lostFrame} from './boardSave.js';
import {boardAction,openingOf} from './boardMotion.js';
import {skipArrived,skipView} from './skip.js';
// Keep the six room IDs and 20 Hz clocks in the order used by the HUD.
// Max Ammo carries frost, Carpenter carries healing and Nuke leaves a lure.
const effects=['fare','thorn','snap','supper','surf','radio'];
const duration=[360,240,300,360,400,240];
const doublePoints=4,instaKill=5,maxAmmo=6,carpenter=7,nuke=9;
const bit=kind=>1<<(kind-4);
const fullBag=(1<<effects.length)-1;
const flavors=[0,1200,1800,600,1200,1800,200,700];
const present=p=>p.hp>0&&!p.away&&!p.flightOwner;
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const within=(nav,a,b,r)=>Math.abs(a.y-b.y)<1.8&&dist2(a,b)<=r*r&&(!nav||nav.clear(a,b));
const treat=(p,i)=>p.treat===i&&p.treatTicks>0;
const expired=p=>{p.treat=p.treatTicks=0;};
export const payout=(w,p,amount)=>amount*(treat(p,4)?2:1)*(w.gifts?.fare?2:1);
export function slow(w){
 // The source multiplies effects on one player, then takes the team's
 // slowest individual rate. Two different buyers must not stack globally.
 let rate=1;
 for(const p of w.players)if(present(p))rate=Math.min(rate,(vergeActive(p)?.65:1)*(treat(p,6)?.24:1));
 return rate;
}
export function lure(w,e,nav){
 const g=w.gifts;
 return g?.radio&&e.kind<=1&&!e.windup&&!(e.action>=10)&&within(nav,e,g,18)?g:null;
}
export function repel(w,e,nav,alive,goal){
 // Last Ride Out only reads the chosen target's gum. A co-op partner
 // behind it must not cancel an attack on an unprotected survivor.
 if(!goal){
  let best=Infinity;
  for(const p of alive||w.players)if(present(p)){
   const d=dist2(p,e)+(e.y-p.y)**2;
   if(d<best){goal=p;best=d;}
  }
 }
 return goal&&treat(goal,3)&&present(goal)&&Math.abs(e.y-goal.y)<1.8&&
  dist2(e,goal)<4.2**2&&nav.clear(goal,e)?goal:null;
}
// Draws are owned by the same room as the kill. No audio, display frames,
// retries, or calls to the weapon reel can advance the windfall sequence.
function sample(n){
 n=Math.imul(n^(n>>>16),0x7feb352d);
 n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
// Last Light v3 windfalls.draw. One magazine left is urgent, three or
// fewer make a refill useful. Use upgraded sizes and ignore blades.
function stock(id,tier,rounds){
 const size=stats(id,tier)?.size;
 return !size?0:rounds<=size?2:rounds<=3*size?1:0;
}
function ammoNeed(w){
 let need=0;
 for(const p of w.players){
  const g=p.gear;
  if(!g||!present(p))continue;
  // The writer knows all three fixed slots. Vesper returns its own
  // slot full. Avoid constructing property names for every survivor.
  const held=g.cycle?g.slot:-1;
  if(held!==0)need=Math.max(need,stock(g.g0,g.t0,g.a0+g.r0));
  if(held!==1)need=Math.max(need,stock(g.g1,g.t1,g.a1+g.r1));
  if(held!==2)need=Math.max(need,stock(g.g2,g.t2,g.a2+g.r2));
  if(need===2)break;
 }
 return need;
}
function choose(g,available,ammo,roll){
 if(!(g.bag&available))g.bag=fullBag;
 const mask=g.bag&available;
 if(ammo===2&&(mask&bit(maxAmmo)))return maxAmmo;
 // Front-load the two score and combat boosts while the opening
 // weapons are still full. A dry teammate always has first call.
 if(!g.count||g.count===1){
  if(mask&bit(doublePoints))return doublePoints;
  if(mask&bit(instaKill))return instaKill;
 }
 let choices=0;
 for(let m=mask;m;m&=m-1)choices++;
 let slot=Math.floor(roll*choices);
 for(let kind=4;kind<=9;kind++)if((mask&bit(kind))&&!slot--)return kind;
}
function draw(w,g,a,nav,roll){
 let available=fullBag,ready=0;
 if(g.last)available&=~(1<<(g.last-1));
 for(let i=0;i<effects.length;i++)if(!g[effects[i]])ready|=1<<i;
 // Skip the inventory scan after a refill has left this bag. If only a
 // Nuke remains, a blocked sightline could still force a fresh bag.
 const pool=available&ready,remaining=g.bag&pool;
 const checkStock=(pool&bit(maxAmmo))&&((remaining&bit(maxAmmo))||!(remaining&~bit(nuke)));
 const ammo=checkStock?ammoNeed(w):0;
 if(!ammo)ready&=~bit(maxAmmo);
 let kind=choose(g,(available&ready)||available,ammo,roll);
 // A deferred Nuke stays in the bag. Only trace the crowd if we would
 // actually offer it, and reuse the same roll if the landing is empty.
 if(kind===nuke&&!canSweep(w,a,nav)){
  available&=~bit(nuke);
  kind=choose(g,(available&ready)||available,ammo,roll);
 }
 g.bag&=~bit(kind);g.last=kind-3;
 return kind;
}
function announce(w,p,a,kind,mat){
 w.events.push({kind,owner:p.id,weapon:0,tier:0,x:a.x,y:a.y,z:a.z,mat,seq:++w.event,at:w.time});
 if(w.events.length>32)w.events.shift();
}
function ice(w,nav){
 for(const p of w.players){
  if(!present(p))continue;
  for(const e of w.enemies){
   if(e.hp<=0||e.kind>1||e.action>=10||e.iceTicks>=23||!within(nav,p,e,7))continue;
   e.iceTicks=23;
  }
 }
}
// A Snap collected during a break is primed for the first active tick.
export function primeSnap(w,nav){
 if(w.gifts?.snap===300)ice(w,nav);
}
export function buyTreat(w,p){
 if(!present(p)||p.treatTicks>0||p.points<300)return false;
 const n=w.seed^Math.imul(p.id,0x9e3779b1)^Math.imul(w.frame,0x81e4bca7);
 p.points-=300;p.treat=1+Math.floor(sample(n)*7);p.treatTicks=flavors[p.treat];
 announce(w,p,p,132,p.treat);return true;
}
export function rebound(w,p){
 if(p.hp>0||!treat(p,5))return;
 expired(p);p.hp=75;p.guardUntil=w.time+3;p.downUntil=p.revive=0;
 p.attacker=0;p.hurtAt=-10;
}
export function sale(w,ctx,p,input,choice,offer,combat){
 if(choice===6){
  if(input.keep)return input.choice===6&&input.viewed!==-1&&buyTreat(w,p);
  if(input.choice!==6||w.phase!=='break'||input.reload)return false;
 }
 const free=choice===1&&treat(p,2);
 // Keep + 2 without a viewed slot is a free-only receipt. Transfer
 // requires power in Last Ride Out. Neither refusal takes the prize.
 if(input.keep&&input.choice===2&&input.viewed===-1&&!free)return false;
 if(choice===2&&input.keep&&!w.powerOn)return false;
 if(!combat.purchase(ctx,p,free?'freeGale':input.keep?'keep':offer))return false;
 if(free)expired(p);
 return true;
}
import {payment,awardLabels} from './scoreInk.js';
// Last Ride Out's encounters/scoring.js setBalance records positive
// differences independently of purchases. The authoritative survivor
// already owns every debit. Unknown balances from an older writer stay
// unknown, so a recap never fabricates the first half of a run.
export function income(p,amount){
 if(p.earned!=null)p.earned+=amount;
 p.points+=amount;
}
function award(w,p,amount,kind){
 if(!(amount>0))return;
 income(p,amount);
 if(kind>=4&&p.teamPoints!=null)p.teamPoints+=amount;
 p.awardKind=kind;p.awardAmount=amount;
 p.awardSerial=((p.awardSerial||0)+1)&15;
 payment(w,p,amount,awardLabels[kind]);
}
export function wavePay(w,p){
 const factor=payout(w,p,1);
 income(p,factor*50*w.wave);
 payment(w,p,factor*50*w.wave,'CLEAR');
 // The personal boost can expire while the payout is in transit.
 // Team Fare itself pauses for the whole break, so it needs no cue.
 if(treat(p,4))announce(w,p,p,133,factor);
 if(p.treat===1)expired(p);
}
export function tickWindfalls(w,nav){
 const play=w.phase==='playing',g=w.gifts;
 for(const p of w.players){
  if(p.vergeTicks>0)p.vergeTicks--;
  // teamMatch.js pauses only the seven seconds following a rescue.
  // Ordinary hit credit ages during a break on the same room clock.
  if(play&&p.rescueHelp>0)p.rescueHelp--;
  if(p.helpTicks>0)p.helpTicks=Math.max(p.helpTicks-1,p.rescueHelp||0);
  if(!p.treatTicks)continue;
  if(--p.treatTicks<=0)expired(p);
  else if(p.treat===7&&p.treatTicks%20===0&&present(p))p.hp=Math.min(p.maxHp,p.hp+6);
 }
 for(const e of w.enemies){
  if(play&&e.iceTicks>0)e.iceTicks--;
  if(!e.stasisMark)continue;
  if(!e.iceTicks||!--e.stasisTicks){e.stasisMark=e.stasisTicks=0;continue;}
  // Stasis is available once every 240 steps. For overlapping casts
  // each caster's existing cooldown identifies its independent 50-step
  // window. This runs just before tickFields decrements those clocks.
  for(const q of w.players)if((q.mark&e.stasisMark)&&(q.fields&255)<=191)e.stasisMark&=~q.mark;
  if(!e.stasisMark)e.stasisTicks=0;
 }
 if(play&&g){
  // Direct reads keep the six active clocks cheap on every room tick.
  if(g.fare>0)g.fare--;
  if(g.thorn>0)g.thorn--;
  if(g.snap>0&&--g.snap&&g.snap%60===0)ice(w,nav);
  if(g.supper>0)g.supper--;
  if(g.surf>0)g.surf--;
  if(g.radio>0)g.radio--;
 }
 if(g?.next>0)g.next--;
}
// Protect pickups from a severed slab or a sinking deck. Only query the
// neighbourhood on a drop or a lost support, never during ordinary motion.
function settle(a,nav){
 if(!nav?.floor)return true;
 const level=nav.floor(a.x,a.y,a.z);
 if(Number.isFinite(level)){a.y=Math.fround(level);return true;}
 for(let j=0;j<12;j++){
  const r=j<6?.55:1.15,dir=j*Math.PI/3;
  const x=Math.fround(a.x+Math.sin(dir)*r),z=Math.fround(a.z+Math.cos(dir)*r);
  const y=nav.floor(x,a.y,z);
  if(Number.isFinite(y)&&nav.clear(a,{x,y,z})){if(a.lift)a.lift=null;a.x=x;a.y=Math.fround(y);a.z=z;return true;}
 }
 return false;
}
function place(p,e,nav){
 // A vault kill can be behind a still-boarded sill. Use the same clear
 // landing the actor was heading for, as in Outbreak's entry.w.landing.
 const site=e.action===boardAction&&nav?.breach?.windows?.[openingOf(e)];
 const from=site?.mounted&&site.landing||e;
 const a={id:e.id,x:Math.fround(from.x),y:Math.fround(from.y),z:Math.fround(from.z)};
 if(!settle(a,nav))return null;
 // Use the same feet a replacement writer reads. Clamp the final step
 // so a float32 round trip cannot push the prize an extra 16 cm.
 const px=Math.fround(p.x),pz=Math.fround(p.z),dx=a.x-px,dz=a.z-pz;
 const d=Math.sqrt(dx*dx+dz*dz);
 if(d>=2.6||!nav?.floor)return a;
 const len=d||Math.hypot(p.dropX,p.dropZ);
 if(!(len>.00001))return a;
 const u=d?dx/d:p.dropX/len,v=d?dz/d:p.dropZ/len;
 const normal=site?.mounted&&site.n;
 for(let start=d;start<2.6;start+=.16){
  const r=Math.min(2.6,start+.16);
  const x=Math.fround(px+u*r),z=Math.fround(pz+v*r);
  // Don't push the newly landed medal back into the boards on a close kill.
  if(normal&&(x-site.x)*normal[0]+(z-site.z)*normal[1]<.55)break;
  const y=nav.floor(x,a.y,z);
  if(!Number.isFinite(y)||Math.abs(y-a.y)>.33||!nav.clear(a,{x,y,z}))break;
  a.x=x;a.y=Math.fround(y);a.z=z;
 }
 return a;
}
export function drop(w,p,e,nav){
 if(w.phase!=='playing')return;
 const g=w.gifts||(w.gifts={});
 if(g.supper){
  for(const q of w.players)if(present(q)&&q.hp<q.maxHp&&within(nav,q,e,12))q.hp=Math.min(q.maxHp,q.hp+8);
 }
 if(!g.count&&!g.need&&!g.bag){g.bag=fullBag;g.need=2;}
 // finishChain has already counted this kill. Spend streaks and special
 // strains against BOTH gates, even if their entire volley lands in one
 // tick. Bank the progress under a loose token instead of piling them up.
 const chain=liveChain(w,p),special=e.kind>=2,burst=chain>=3;
 const milestone=chain>=5&&chain%5===0;
 const credit=1+(special?2:0)+(burst?1:0)+(milestone?2:0);
 const haste=(special?60:0)+(burst?26:0)+(milestone?76:0);
 g.need=e.kind===6?0:Math.max(0,(g.need||0)-credit);
 g.next=e.kind===6?0:Math.max(0,(g.next||0)-haste);
 if(g.need||g.next||w.pickups.length>=8||w.pickups.some(a=>a.kind>=4)||dist2(p,e)>1600)return;
 const a=place(p,e,nav);
 if(!a)return;
 const n=(g.count||0)+1,key=w.seed^Math.imul(n,0x9e3779b1);
 a.kind=draw(w,g,a,nav,sample(key));
 g.count=n;
 a.until=Math.fround(w.time+18);offerLift(w,p,a,nav);w.pickups.push(a);
 // Five to eight ordinary kills and 7–10 seconds. Keep the four-way
 // interval roll intact so the same fraction still seeds Pinwheel.
 g.need=5+Math.floor(sample(key^0x695ae891)*4);
 g.next=140+Math.ceil(sample(key^0x33fb2d65)*60);
}
// A close kill is placed at 2.6 m, just outside the pull. Keep the real
// landing, beacon and claim point together, including on a guest's screen.
const reach=1.85,magnet=2.54;
const closeEnough=(p,a)=>dist2(a,p)<=reach*reach&&Math.abs(a.y-p.y)<=.92;
export function inReach(p,a,nav){
 return closeEnough(p,a)&&nav.clear(p,a);
}
// Last Light's .32 s landing grace is seven whole room steps. Recover the
// exact deadline from the float32 snapshot for catches and shield clocks.
export function landed(w,a){
 const left=Math.round(a.until*20)-w.frame;
 return left>0&&left<=353;
}
function approach(w,p,a,nav){
 const d2=dist2(a,p);
 if(!(d2<=magnet*magnet&&Math.abs(a.y-p.y)<=.92))return false;
 if(d2<=reach*reach)return nav.clear(p,a);
 if(a.call||a.lift||a.tugAt===w.frame||!nav.floor||!nav.clear(p,a))return false;
 if(w.skip?.joined&&skipView(w,nav)?.dog.delivering)return false;
 // A nearby hand already in reach gets first refusal. Never drag a drop
 // away from it or accelerate the magnet with the number of crew members.
 for(const q of w.players)if(q!==p&&present(q)&&dist2(a,q)<d2&&
    Math.abs(a.y-q.y)<=.92&&nav.clear(q,a))return false;
 const d=Math.sqrt(d2),step=(.23+.24*(magnet-d)/(magnet-reach))/d;
 const x=Math.fround(a.x+(p.x-a.x)*step),z=Math.fround(a.z+(p.z-a.z)*step);
 const y=nav.floor(x,a.y,z),to={x,y,z};
 if(!Number.isFinite(y)||Math.abs(y-a.y)>.33||!nav.clear(a,to)||!nav.clear(p,to))return false;
 a.x=x;a.z=z;a.y=Math.fround(y);a.tugAt=w.frame;
 return closeEnough(p,a);
}
function refillCrew(w){
 for(const q of w.players)if(present(q)&&q.gear){
  collectAmmo(q.gear);
  // The grenade's cooldown also drives its flight. Leave a live throw
  // alone, and preserve Stasis and both acknowledged input counters.
  if((q.fields&0xff00)&&!pendingGrenade(q))q.fields=(q.fields&0xffff00ff)>>>0;
 }
}
function rebuild(w,nav){
 for(const q of w.players)if(present(q)){
  q.hp=q.maxHp;
  if(q.gear?.shell)q.gear.recharge=0;
  // Even an intact street pays. Like a wave clear, a 4× payout can
  // exceed the compact kill receipt, so use the ordinary income ledger.
  const amount=payout(w,q,200);
  income(q,amount);payment(w,q,amount,'FORTIFY');
 }
 // Never rebuild a destroyed structural frame or brick up a vault in
 // progress. Reset any partial hand repair without awarding it twice.
 if(w.boards)for(const s of nav.breach?.windows||[]){
  if(!s.mounted||s.actor||w.boards[s.index]===lostFrame)continue;
  w.boards[s.index]=s.boards=3;s.rebuild=0;
 }
}
export function exposed(e,p,nav){
 return e.hp>0&&!e.dead&&e.kind!==6&&!(e.action>=10)&&!e.falling&&nav.clear(p,e);
}
export function canSweep(w,origin,nav){
 if(!nav?.clear)return false;
 for(const e of w.enemies)if(exposed(e,origin,nav))return true;
 return false;
}
// Outbreak windfalls.chime: pay each exposed death once. The normal
// end-of-step roster pass retires it, without a second explosion or draw.
function chime(w,p,nav){
 let count=0;
 for(const e of w.enemies){
  if(!exposed(e,p,nav))continue;
  e.hp=0;e.lastOwner=p.id;e.hitAt=w.time;
  p.kills++;p.killAt=w.time;
  rewardFinish(w,p,e,false,nav);finishChain(w,p);count++;
 }
 return count;
}
export function take(w,p,a,nav){
 const i=a.kind-4;
 if(!effects[i]||!present(p)||w.phase==='lost'||!landed(w,a)||!approach(w,p,a,nav))return false;
 // Skip finished his delivery even if the bell has to wait on the
 // ground for a target. Successful catches are handled by survival.
 if(a.kind===nuke&&!chime(w,p,nav)){
  if(w.skip?.joined)skipArrived(w,p,a,nav);
  return false;
 }
 if(a.kind===maxAmmo)refillCrew(w);
 if(a.kind===carpenter)rebuild(w,nav);
 const g=w.gifts||(w.gifts={});
 g[effects[i]]=Math.max(g[effects[i]]||0,duration[i]);
 if(a.kind===nuke){g.x=a.x;g.y=a.y;g.z=a.z;}
 if(a.kind===maxAmmo&&w.phase==='playing')ice(w,nav);
 announce(w,p,a,131,a.kind);return true;
}
export function checkDrops(w,nav){
 if(w.frame%6!==0)return;
 for(let i=w.pickups.length-1;i>=0;i--){
  const a=w.pickups[i];
  if(a.kind>=4&&!settle(a,nav))w.pickups.splice(i,1);
 }
}
export function creditWindfallHit(w,p,e){
 // Last Ride Out / scoring.score ends the extra opening grace on the
 // first confirmed hit, even after this target has paid its last ten.
 if(p.roundChain?.chainLead)p.roundChain.chainLead=0;
 p.helpTicks=Math.max(p.helpTicks||0,80);
 const paid=e.credit||0;
 if(paid+10>=100)return;
 e.credit=paid+10;
 award(w,p,payout(w,p,10),0);
}
// The first unexpired hold on this actor gets the Stasis assist.
// A later pulse extends the freeze, never the previous caster's claim.
function holder(w,e){
 if(!e.stasisMark||!e.stasisTicks||!e.iceTicks)return null;
 let first=null,remaining=Infinity;
 for(const q of w.players)if(q.mark&e.stasisMark){
  const n=q.fields&255;
  if(n<remaining){first=q;remaining=n;}
 }
 return first;
}
export function rewardFinish(w,p,e,head,nav){
 p.helpTicks=Math.max(p.helpTicks||0,80);
 const base=100-(e.credit||0),bonus=head==='close'?40:head?25:0;
 const amount=payout(w,p,base+bonus),kind=head==='close'?3:head?2:1;
 if(w.players.length<2){award(w,p,amount,kind);return;}
 // simulation.js teamwork splits only unpaid base, never personal
 // bonuses. The ship also measures height to avoid crossing decks.
 const stasis=holder(w,e),held=stasis||lampHolder(w,e,nav),helpers=[];
 for(const q of w.players){
  if(q===p)continue;
  if(q.mark&e.helpers||!stasis&&q===held)q.assists++;
  if(!present(q))continue;
  if(q===held||q.helpTicks>0&&dist2(p,q)+(nav?.map===5?(p.y-q.y)**2:0)<=324)helpers.push(q);
 }
 const pot=Math.min(36,Math.floor(base*.45));
 const each=helpers.length?Math.floor(pot/helpers.length)*(w.gifts?.fare?2:1):0;
 award(w,p,amount-each*helpers.length,kind);
 for(const q of helpers)award(w,q,each,q===held?(stasis?5:6):4);
}
