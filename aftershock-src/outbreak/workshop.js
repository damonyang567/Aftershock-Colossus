// Last Ride Out's garage, Backbeat and solo Gale early pass. The original reward
// lives in each map’s working machinery, away from the first landing.
import {passPost,upgradePrice} from './combat/arsenal.js';
import {wallNear} from './wall.js';
import {streetNear,supplyNear} from './supplies.js';
import {garageAmmoNear} from './garageAmmo.js';
import {boardChoice} from './boards.js';
export const garagePrice=1500;
// Exact clear approach samples on the original walking routes. The
// housing is bolted to the port riser of the B2 engine room or to the
// Imports depot sill in Meridian's freight yard. Sampling its real backing
// makes a breached building or flooded deck retire the panel.
const engine={x:-14.25,y:-5,z:70.25,mx:-14.36,mz:70.975,nx:0,nz:-1,name:'Engine room'};
const imports={x:-46.5,y:.15,z:-117.5,mx:-47.975,mz:-117.5,nx:1,nz:0,name:'Freight yard'};
// East wall of the Cape Cod carriage house, past the traffic island.
const cape={x:64.525,y:.15,z:-24.25,mx:63.325,mz:-24.25,nx:1,nz:0,name:'Cape Cod garage'};
// Sight ends on the sliding leaves at 1.095 m, not on the approach
// tile. On the depot sill that tile is almost 1.5 m from the backing.
for(const s of [engine,imports,cape])s.face={x:s.mx+s.nx*.44,y:s.y+.035,z:s.mz+s.nz*.44};
export function garagePosition(nav){
 if(!nav?.grid?.ray||!nav.floor)return null;
 return nav.map===5?engine:nav.map===2?imports:nav.map===101?cape:null;
}
function bolted(grid,s){
 const d=.625;
 let n=0;
 for(let i=-1;i<=1;i++){
  const x=s.mx+s.nx*d+s.nz*i*.28,z=s.mz+s.nz*d-s.nx*i*.28;
  const h=grid.ray(x,s.y+.63,z,-s.nx,0,-s.nz,d+.17,false);
  if(h&&h.nx===s.nx&&h.nz===s.nz&&Math.abs(h.d-d)<.17&&++n===2)return true;
 }
 return false;
}
function anchored(nav,s){
 const level=nav.floor(s.x,s.y,s.z,true);
 if(!Number.isFinite(level)||Math.abs(level-s.y)>.04)return false;
 // Only the wall is static between lattice edits. The floor can flood
 // and a loose body can still move across the player's sightline.
 const grid=nav.grid;
 if(grid.revision==null)return bolted(grid,s);
 if(nav.boltSite!==s||nav.boltGrid!==grid||nav.boltRevision!==grid.revision){
  nav.boltSite=s;nav.boltGrid=grid;nav.boltRevision=grid.revision;
  nav.bolted=bolted(grid,s);
 }
 return nav.bolted;
}
export function guideGarage(nav,w,p){
 if(!nav)return;
 const s=garagePosition(nav);
 if(!s||!p||!w){nav.garageSite=null;nav.garageFrame=undefined;return;}
 if(nav.garageGrid!==nav.grid||nav.garageRev!==nav.grid.revision||nav.garageFrame===undefined||nav.garageMount!==s||
    w.frame<nav.garageFrame||w.frame-nav.garageFrame>=10){
  nav.garageGrid=nav.grid;nav.garageRev=nav.grid.revision;nav.garageFrame=w.frame;nav.garageMount=s;
  if(!anchored(nav,s))nav.garageSite=null;
  else if(nav.garageSite?.face!==s.face)nav.garageSite={...s,name:s.name+' · Coil'};
 }
 if(nav.garageSite)nav.garageSite.price=!w.powerOn?'POWER':!w.garageOpen?garagePrice:p.coilClaimed?'TAKEN':
  p.gear?.cycle?'CHARGING':p.gear&&!upgradePrice(p.gear)?'MAX TIER':'FREE';
}
export function garageNear(nav,p){
 const s=garagePosition(nav);
 if(!s||!p||!(p.hp>0)||p.away||p.flightOwner||p.bloomTicks||p.gear?.edgeMaskHi)return null;
 const x=p.x-s.mx,z=p.z-s.mz;
 if(!(x*x+z*z<=2.75**2&&Math.abs(p.y-s.y)<=.86&&x*s.nx+z*s.nz>=.06))return null;
 return anchored(nav,s)&&nav.clear(p,s.face)?s:null;
}
// The writer checks reach in shopChoice immediately before sale. Requote
// the transaction here as well so a changed slot or door cannot spend it.
function garageOffer(w,p){
 const g=p.gear;
 if(!w.powerOn||p.coilClaimed||!g||g.cycle||g.edgeMaskHi||w.phase!=='playing'&&w.phase!=='break'||
    !Number.isInteger(g.slot)||g.slot<0||g.slot>2)return 7;
 if(!w.garageOpen)return Number.isSafeInteger(p.points)&&p.points>=garagePrice?24:7;
 if(!upgradePrice(g))return 7;
 return g.slot===0?25:g.slot===1?27:28;
}
export function garageChoice(w,p,nav){
 return garageNear(nav,p)?garageOffer(w,p):0;
}

function receipt(ctx,p,price){
 const g=p.gear;
 g.points=p.points-=price;
 ctx.emit({kind:113,owner:p.id,weapon:g['g'+g.slot],tier:g['t'+g.slot],
   x:p.x,y:p.y,z:p.z,mat:price});
}
// A door request is never an implicit claim. Two guests may press at once
// and a late door request must not consume a teammate's one-use reward.
export function garageSale(w,ctx,p,choice,combat){
 if(!(p.hp>0)||p.away||p.flightOwner||p.bloomTicks||choice===7||choice!==garageOffer(w,p))return false;
 if(choice===24){
  w.garageOpen=1;
  receipt(ctx,p,garagePrice);
  return true;
 }
 return combat.takeCoil(ctx,p);
}
// The Aftershock wave counter has already advanced during a break.
export function beatPrice(w,p,nav){
 if(!nav?.solo||w.players.length!==1||w.wave<12||!w.powerOn||w.phase!=='playing'&&w.phase!=='break'||
    p.gear.shell!==3||p.beatThrough>=w.wave)return 0;
 return 450*Math.min(40,w.wave);
}
export function buyBeat(w,ctx,p,nav){
 const price=beatPrice(w,p,nav);
 if(!price||!Number.isSafeInteger(p.points)||p.points<price||p.gear.cycle||p.gear.edgeMaskHi||
    !(p.hp>0)||p.away||p.flightOwner||p.bloomTicks)return false;
 receipt(ctx,p,price);
 p.beatThrough=Math.min(16383,w.wave+2);
 p.beatTicks=0;p.beatUp=nav.beatAir?1:0;
 return true;
}
export function beatStep(w,p,nav){
 if(!p.beatThrough)return;
 if(!nav.solo||!w.powerOn||w.players.length!==1||w.phase!=='playing'||
    p.hp<=0||p.away||p.flightOwner||p.bloomTicks||p.gear.shell!==3||p.beatThrough<w.wave){
  p.beatTicks=p.beatUp=0;return;
 }
 const up=nav.beatAir?1:0,jump=up&&!p.beatUp;
 p.beatUp=up;
 if(!(p.beatTicks>0))return;
 p.beatTicks--;
 if(!jump)return;
 // Keep only the first candidate until a second confirms the combo.
 // A lone walker must leave both the ice and the block window intact.
 let first,count=0;
 for(const e of w.enemies){
  // Outbreak badgeMoves.threat excludes a body still coming through
  // the window or already being thrown back by the player's last hit.
  if(e.hp<=0||e.dead||e.falling||e.action>=10||e.repulse||e.bowled?.repulse||e.vx||e.vz||
     e.kind===2||e.kind>=6||e.iceTicks>0||
     (e.x-p.x)**2+(e.z-p.z)**2>25||Math.abs(e.y-p.y)>3||!nav.clear(p,e))continue;
  if(++count===1)first=e;
  else e.iceTicks=44;
 }
 if(count<2)return;
 first.iceTicks=44;
 const heal=Math.max(0,Math.min(20,(p.maxHp??100)-p.hp));
 p.hp+=heal;p.beatTicks=0;
 nav.beatFlash={at:w.time,count,heal,seed:w.seed};
}
// Only the sole local writer may discard an offer early. Crossing a
// service boundary while holding its key never starts a pass.
function passSite(w,p,nav){
 if(!nav?.solo||!p?.gear||p.gear.post!==2||p.gear.cycle||p.gear.edgeMaskHi||p.hp<=0||p.away||
    p.bloomTicks||p.flightOwner||p.knifeUntil>w.time||nav.soloPaused||nav.awaitingStart||nav.bellBlocked||
    w.players.length!==1||w.phase!=='playing'&&w.phase!=='break')return false;
 let post;
 for(const a of w.stations){
  const d=(p.x-a.x)**2+(p.y-a.y)**2+(p.z-a.z)**2;
  if(a.kind==='gale'){if(!(d>=16&&d<144))return false;post=a;}
  else if(d<=6.76||a.kind==='vesper'&&(nav.map===2||nav.map===101)&&d<2.9**2)return false;
 }
 return post&&!wallNear(nav,p)?post:null;
}
export function mayPass(w,p,nav){
 return !!passSite(w,p,nav);
}
export function passStep(nav,w,p,down,live){
 const edge=down&&!nav.passDown;
 nav.passDown=!!down;
 // The HUD already gives these prompts priority. Repeat their checks
 // only while attempting the hold, never on every frame of an offer.
 const site=live&&down&&(edge||nav.passing)&&passSite(w,p,nav);
 if(!site||streetNear(nav,p)||
    supplyNear(nav,p)||boardChoice(w,p,nav)||garageNear(nav,p)||garageAmmoNear(nav,p)){
  nav.passStart=0;nav.passing=false;return;
 }
 if(edge){
  nav.passing=true;nav.passStart=w.frame;nav.passSeed=p.gear.seed;
  nav.passPrize=p.gear.prize;nav.passLife=p.respawn;nav.passRun=w.seed;
  nav.passX=site.x;nav.passY=site.y;nav.passZ=site.z;nav.passOwner=p.id;
 }
 if(nav.passSeed!==p.gear.seed||nav.passPrize!==p.gear.prize||nav.passLife!==p.respawn||
    nav.passRun!==w.seed||nav.passOwner!==p.id||w.frame<nav.passStart||
    site.x!==nav.passX||site.y!==nav.passY||site.z!==nav.passZ){
  nav.passStart=0;nav.passing=false;return;
 }
 if(w.frame-nav.passStart<11)return;
 passPost(p.gear);
 nav.passStart=0;nav.passing=false;
}
