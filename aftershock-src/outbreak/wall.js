import {rivetLocked} from './garageAmmo.js';
// Wall cases are anchored to the existing steel and masonry. They deliberately
// sit outside the four movable services at a landing. Every room knows these
// locations even before its first complete checkpoint, including a late join.
import {stats,wallOffer} from './combat/arsenal.js';
import {streetNear} from './supplies.js';
import {commas} from '../games/rounds.js';
const kinds=['zipline','quarry','sunspot','rivet'];
const inks=['#ffad4b','#74d7ff','#ff7fcf','#ffbd56'];
// Keep+2 already identifies the Gale transfer; Keep+6 buys a perk.
// The remaining four combinations cannot be mistaken for another shop
// by a previous host, which ignores Keep outside its own offers.
const codes=[1,3,4,5];
function mount(i,x,y,z,side,height){
 return {i,x:x+side*.084,y,z,side,height,kind:kinds[i],costInk:inks[i]};
}
const ship=[
 mount(0,13.0625,44,-.85,1,.795),
 mount(1,27.45,44,-15.75,-1,.765),
 mount(2,13.0625,44,15.85,1,.795),
 mount(3,27.45,44,19,-1,.765)
];
const town=[
 mount(0,23.7,0,-4,-1,1.615),
 mount(1,16.5625,0,20.75,-1,1.615),
 mount(2,21.1625,.15,-47,-1,1.615),
 mount(3,4.675,.15,40,-1,1.615)
];
// Real exterior returns on the Colonial, Tudor, Split-Level and Ranch.
const court=[
 mount(0,-33.6,.15,-22.25,-1,1.45),
 mount(1,-35.75,.15,19.375,-1,1.45),
 mount(2,15.825,.15,-19.75,-1,1.45),
 mount(3,37.5,.175,19.625,1,1.45)
];
const none=[];
export function wallSites(nav){
 if(!nav?.grid?.ray||!nav.floor)return none;
 return nav.map===2?town:nav.map===5?ship:nav.map===101?court:none;
}
// Do not leave a buy prompt on a blown-out wall or a flooded deck. Test
// the backing at its original plane rather than accepting loose debris.
export function mounted(nav,a){
 const x=a.x+.45*a.side,y=nav.floor(x,a.y,a.z);
 if(!Number.isFinite(y)||Math.abs(y-a.y)>.08)return false;
 // Only the original bolts are fixed between lattice edits. Water, the
 // supporting floor and both rays from the customer stay live on every use.
 const grid=nav.grid;
 if(grid.revision==null)return bolted(grid,a);
 let mounts=nav.wallMounts;
 if(!mounts||mounts.grid!==grid)mounts=nav.wallMounts={grid,plates:[]};
 let plate=mounts.plates[a.i];
 if(!plate||plate.site!==a)plate=mounts.plates[a.i]={site:a};
 if(plate.revision!==grid.revision){
  plate.fixed=bolted(grid,a);
  plate.revision=grid.revision;
 }
 return plate.fixed;
}
function bolted(grid,a){
 // One rifle bore should not retire a case. Treat the plate as gone
 // only after it loses most of its five original mounting points.
 const plane=.35+.084;
 let fixed=0;
 for(let j=0;j<5;j++){
  const z=j===0?0:j&1?-.48:.48,h=j===0?0:j<3?-.26:.26;
  const hit=grid.ray(a.x+.35*a.side,a.y+a.height+h,a.z+z,-a.side,0,0,plane+.019,false);
  if(hit&&hit.nx===a.side&&Math.abs(hit.d-plane)<=.018&&++fixed===3)return true;
  if(fixed+4-j<3)return false;
 }
 return false;
}
export function wallNear(nav,p){
 for(const a of wallSites(nav)){
  const x=(p.x-a.x)*a.side,y=p.y-a.y,z=p.z-a.z;
  // Match Last Ride Out retail/shops.js reach in the customer's
  // horizontal plane. Keep the ship's separate same-deck and sight tests.
  if(!(x>=.06&&x*x+z*z<=(a.kind==='rivet'?1.78:2.6)**2&&Math.abs(y)<.7))continue;
  if(!mounted(nav,a)||!nav.clear(p,a))continue;
  // The shoulder ray can clear cover that crosses the face of the case.
  const dx=a.x-p.x,dy=a.y+a.height-p.y-1.06,dz=a.z-p.z;
  if(!nav.trace(p.x,p.y+1.06,p.z,dx,dy,dz,Math.hypot(dx,dy,dz)))return a;
 }
 return null;
}
// A purchase and a refill have different receipts. The existing two-bit
// viewed-slot field carries 0/1 for a purchase or 2 for a refill. This
// slot can never be a purchase target since rockets stay permanently.
export function wallChoice(nav,p,w){
 const a=wallNear(nav,p);
 if(!a){
  const q=counterOffer(w,p,nav);
  return !q?0:q.enable?q.choice:7;
 }
 if(a.kind==='rivet'&&rivetLocked(nav,w))return 7;
 const offer=wallOffer(p.gear,a.kind);
 return !offer||offer.blocked||p.points<offer.price?7:(offer.refill?16:8)+codes[a.i];
}
export function wallSale(choice,input,ctx,p,combat){
 if(!input.keep||!input.usePressed||input.stale||input.choice!==(choice&7)||input.swap||
    input.slot>=0&&input.slot!==p.gear.slot||
    input.viewed!==(choice>=16?2:p.gear.slot))return false;
 if(choice===15||choice===18||choice===21){
  const q=counterOffer(ctx.stationWorld,p,ctx.tideNav);
  if(!q?.enable||q.choice!==choice)return false;
  const g=p.gear;
  if(q.kind==='health')p.hp=p.maxHp;
  else if(q.kind==='shell'&&!q.swap){
   // Use the combat bank's proportional cooldown adjustment on upgrades.
   if(!combat.purchase(ctx,p,'shell'))return false;
   if(q.relay)storeRanks(p,q.relay,0,false);
   return true;
  }else if(q.kind==='shell'){
   g.shell=q.rank;
   storeRanks(p,q.relay,0,false);
  }else{
   storeRanks(p,q.rank,q.shell,true);
   g.shell=0;
  }
  g.points=p.points-=q.price;
  ctx.emit({kind:113,owner:p.id,weapon:g['g'+g.slot],tier:g['t'+g.slot],x:p.x,y:p.y,z:p.z,mat:q.price});
  return true;
 }
 const kind=kinds[codes.indexOf(input.choice)];
 if(!kind||kind==='rivet'&&rivetLocked(ctx.tideNav,ctx.stationWorld))return false;
 // Recheck the actual quote at payment, including a gun now stowed in
 // the other slot. A refill tap must never become a replacement purchase.
 const offer=wallOffer(p.gear,kind);
 return !offer.blocked&&offer.refill===(choice>=16)&&combat.purchase(ctx,p,kind);
}

// Outbreak shops.js keeps the purchase on screen for 1.7 seconds.
// Match both the item and the till. A regular swap also emits 108, and
// the garage crate costs the same as a Quarry refill.
export function wallReceipt(e,g,nav){
 const a=wallSites(nav)[e.weapon-13];
 if(!a||e.kind!==108&&e.kind!==113)return;
 const slot=g.g0===e.weapon?0:g.g1===e.weapon?1:-1;
 if(slot<0||g['t'+slot]!==e.tier)return;
 const item=stats(e.weapon,e.tier);
 if(!item)return;
 if(e.kind===108){
  if(e.tier||e.mat!==item.price)return;
  return {ink:a.costInk,title:item.name+'  ·  EQUIPPED  ·  −'+commas(e.mat)+' PTS',
   note:item.type+'  ·  '+item.damage+' DMG  ·  '+item.size+' RDS'};
 }
 if(!item.refill||e.mat!==item.refill||!(Math.abs(e.y-a.y)<.71&&
    (e.x-a.x)**2+(e.z-a.z)**2<=2.601**2))return;
 return {ink:a.costInk,title:item.name+'  ·  REFILLED',note:3*item.size+' RESERVE  ·  −'+e.mat+' PTS'};
}

// Last Light shops.js. Paid ranks survive a change of badge. The dry maps
// never record a kill at sea. Reserve negative, exactly representable values
// of that checkpoint word for Relay rank, stowed Shell rank and worn badge.
// Older readers already treat every negative timestamp as "no sea kill".
const prices=[1500,4000,8000],ranks=['','I','II','III'];
const block=[0,20,12,7],recovery=[1,2,3,5];
function badgeBits(p){
 const bits=-64-p.oceanAt;
 return Number.isInteger(bits)&&bits>0&&bits<32?bits:0;
}
function storeRanks(p,relay,stowed,worn){
 p.oceanAt=-64-(relay|(stowed<<2)|(worn?16:0));
}
export function wearingRelay(p){return !!(badgeBits(p)&16);}
export function tickRelay(p){
 const ticks=p.fields&255;
 if(!ticks||!wearingRelay(p)||p.away||p.hp<=0)return;
 // Last Light's 2/3/5x recovery now feeds Stasis. Sprint is unlimited.
 // tickFields owns the normal tick and all grenade and edge-counter bits.
 const extra=recovery[badgeBits(p)&3]-1;
 p.fields=(p.fields-Math.min(ticks,extra))>>>0;
}
export function badgeOffer(w,p,kind){
 const bits=badgeBits(p),relay=bits&3,worn=!!(bits&16);
 const shell=worn?(bits>>2)&3:p.gear.shell;
 const isShell=kind==='shell',paid=isShell?shell:relay;
 const swap=paid>0&&isShell===worn,max=!swap&&paid>=3;
 const rank=max||swap?paid:paid+1,price=swap?750:max?0:prices[paid];
 const name=kind.toUpperCase()+' '+ranks[rank];
 const effect=isShell?'Block 1 hit every '+block[rank]+'s':'Stasis recharges '+recovery[rank]+'× faster';
 const label=(swap?'SWAP  ·  ':'')+name+'  ·  '+(!w.powerOn?'POWER OFF':max?'MAX':commas(price));
 const enable=!!w.powerOn&&!max&&!p.gear.cycle&&p.points>=price;
 return {kind,rank,price,swap,relay,shell,enable,label,choice:isShell?21:18,
  title:label,note:!w.powerOn?'Turn on the power':p.gear.cycle?'Vesper charging':effect+
   (price>p.points?'  ·  Need '+commas(price-p.points):''),caption:swap?'SWAP':paid?'UPGRADE':'BUY'};
}
// shops.js keeps the newly worn rank on screen for 2.3 seconds. Keep
// the next offer actionable above it. Read an acknowledged purchase,
// never an input edge, so a refused request cannot show a success note.
export function counterNote(w,p,q){
 const health=q.kind==='health',paid=q.kind==='shell'?q.shell:q.relay;
 if(health?p.hp<p.maxHp:!paid||q.swap)return q.note;
 for(let i=(w.events?.length||0)-1;i>=0;i--){
  const e=w.events[i],frame=Math.round(e.at*20),age=w.frame-frame;
  if(age>=(health?25:46)||frame<(w.eventFloor??0))break;
  if(e.kind!==113||e.owner!==p.id)continue;
  if(age<0||Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z)>3.35)break;
  if(health)return e.mat===150?'Health restored':q.note;
  if(e.mat!==750&&e.mat!==prices[paid-1])break;
  return q.kind.toUpperCase()+' '+ranks[paid]+' equipped  ·  '+
   (q.kind==='shell'?'Block every '+block[paid]+'s':recovery[paid]+'× Stasis recovery');
 }
 return q.note;
}
// Keep + 7 is the existing health receipt. Viewed slot 2 distinguishes
// badge purchases from a Gale transfer or a Rivet Sun (no refill).
export function counterOffer(w,p,nav){
 if(!p?.gear||!w||nav?.map!==2&&nav?.map!==101||p.away||p.flightOwner||p.bloomTicks||
    !(p.hp>0)||nav.awaitingStart||w.phase!=='playing'&&w.phase!=='break')return;
 let a=streetNear(nav,p);
 if(!a&&p.gear.armor&&(!w.powerOn||wearingRelay(p))){
  const armor=w.stations?.find(t=>t.kind==='armor');
  if(armor&&Math.hypot(p.x-armor.x,p.y-armor.y,p.z-armor.z)<=2.6&&
     nav.onFloor(armor)&&nav.clear(p,armor)){
   a={kind:w.phase==='break'&&p.hp<p.maxHp?'health':'shell'};
  }
 }
 if(!a||a.kind==='ammo')return;
 if(a.kind!=='health')return badgeOffer(w,p,a.kind);
 const note=w.phase!=='break'?'Available between waves':p.hp>=p.maxHp?'Health full':
  p.gear.cycle?'Vesper charging':p.points<150?'Need '+(150-p.points)+' more':'Restore to '+p.maxHp+' HP';
 return {kind:'health',choice:15,price:150,title:'FULL HEALTH  ·  150 PTS',note,caption:'HEAL',
  enable:w.phase==='break'&&p.hp<p.maxHp&&!p.gear.cycle&&p.points>=150};
}
