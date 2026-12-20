// Last Ride Out 2, simulation.js garageShop. This is the 350-point crate
// behind the garage unlock. It fills both ordinary reserves and seats a
// magazine in a dry equipped gun. Rockets and street cases stay separate.
import {stats} from './combat/arsenal.js';
import {stockedSite} from './supplies.js';
export const garageAmmoPrice=350;
const town={x:-43,y:.15,z:-118},ship={x:-9.25,y:-5,z:70.75};
function location(nav){
 if(!nav?.grid?.ray||!nav.floor)return null;
 return nav.map===2?town:nav.map===5?ship:null;
}
export function rivetLocked(nav,w){
 return !!location(nav)&&!w?.garageOpen;
}
function inReach(a,p){
 const dx=a.x-p.x,dz=a.z-p.z,dy=a.y-p.y;
 // Give a running player the same reach as a street ammo case.
 return dx*dx+dz*dz<=2.35**2&&Math.abs(dy)<=.65;
}
function stocked(nav,a){
 // Only the three fixed anchor hits survive between checks. A flood
 // or a moving obstruction can still retire the crate without an edit.
 const grid=nav.grid;
 if(grid.revision!=null&&nav.ammoMount===a&&nav.ammoGrid===grid&&nav.ammoRevision===grid.revision){
  const y=nav.floor(a.x,a.y,a.z);
  return Number.isFinite(y)&&Math.abs(y-a.y)<=.018;
 }
 if(!stockedSite(nav,a))return false;
 nav.ammoMount=a;nav.ammoGrid=grid;nav.ammoRevision=grid.revision;
 return true;
}
function seeLid(nav,p,a){
 if(!nav.clear?.(p,a)||!nav.trace)return false;
 const dx=a.x-p.x,dz=a.z-p.z,h=a.y-p.y+.25-1.42;
 return !nav.trace(p.x,p.y+1.42,p.z,dx,h,dz,Math.hypot(dx,h,dz));
}
export function garageAmmoNear(nav,p){
 const a=location(nav);
 return a&&p&&inReach(a,p)&&stocked(nav,a)&&seeLid(nav,p,a)?a:null;
}
export function garageAmmoStatus(w,p){
 if(!w.garageOpen||!p?.gear)return 'LOCKED';
 const g=p.gear;
 if(g.cycle)return 'CHARGING';
 const first=stats(g.g0,g.t0),second=stats(g.g1,g.t1);
 if(!first||!second||!Number.isSafeInteger(g.r0)||!Number.isSafeInteger(g.r1)||g.r0<0||g.r1<0)return 'LOCKED';
 return g.r0<3*first.size||g.r1<3*second.size?'BUY':'FULL';
}
function canBuy(w,p){
 return p?.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&!p.gear?.edgeMaskHi&&
  (w.phase==='playing'||w.phase==='break')&&
  Number.isSafeInteger(p.points)&&p.points>=garageAmmoPrice&&garageAmmoStatus(w,p)==='BUY';
}
function drySlot(g){
 return g?.slot===0&&g.a0===0?0:g?.slot===1&&g.a1===0?1:-1;
}
export function garageAmmoChoice(w,p,nav){
 if(!garageAmmoNear(nav,p))return 0;
 return canBuy(w,p)?30:7;
}
export function garageAmmoSale(w,p,ctx){
 if(!canBuy(w,p))return false;
 const g=p.gear,first=stats(g.g0,g.t0).size,second=stats(g.g1,g.t1).size;
 // The sale runs before stepCombat. A held trigger can fire on this
 // very step, but still owes any remaining shot or draw cooldown.
 const dry=drySlot(g),size=dry===0?first:dry===1?second:0;
 if(size){
  g['a'+dry]=size;
  g.reload=g.dry=g.emptyDelay=0;
 }
 g.r0=Math.max(g.r0,3*first);
 g.r1=Math.max(g.r1,3*second);
 p.points-=garageAmmoPrice;g.points=p.points;
 const slot=g.slot<2?g.slot:0;
 ctx.emit({kind:113,owner:p.id,weapon:g['g'+slot],tier:g['t'+slot],x:p.x,y:p.y,z:p.z,mat:garageAmmoPrice});
 return true;
}

// Outbreak garage.js quotes both reserves. Show the actual gain for
// each gun on the map, omitting full weapons, blades and the launcher.
function quote(crate,w,p){
 const g=p.gear,need=Math.max(0,garageAmmoPrice-p.points);
 const dry=drySlot(g);
 const c=crate.stock??={};
 if(g&&c.open===w.garageOpen&&c.charging===!!g.cycle&&c.need===need&&c.dry===dry&&
    c.g0===g.g0&&c.t0===g.t0&&c.r0===g.r0&&c.g1===g.g1&&c.t1===g.t1&&c.r1===g.r1)return;
 c.open=w.garageOpen;c.charging=!!g?.cycle;c.need=need;c.dry=dry;
 c.g0=g?.g0;c.t0=g?.t0;c.r0=g?.r0;c.g1=g?.g1;c.t1=g?.t1;c.r1=g?.r1;
 const status=garageAmmoStatus(w,p);
 crate.locked=status==='LOCKED';
 crate.price=status==='FULL'||status==='CHARGING'?status:garageAmmoPrice;
 if(crate.locked)crate.hint='Release the Amber Coil';
 else if(status==='CHARGING')crate.hint='Vesper charging';
 else if(status==='FULL')crate.hint='Reserves full';
 else if(need)crate.hint='Need '+need+' more '+(need===1?'pt':'pts');
 else{
  const first=stats(g.g0,g.t0),second=stats(g.g1,g.t1);
  const a=Math.max(0,3*first.size-g.r0)+(dry===0?first.size:0);
  const b=Math.max(0,3*second.size-g.r1)+(dry===1?second.size:0);
  crate.hint=(a?first.baseName+' +'+a:'')+(a&&b?' · ':'')+(b?second.baseName+' +'+b:'');
 }
}
export function guideGarageAmmo(nav,w,p){
 if(!nav)return null;
 const a=location(nav);
 nav.rivetLocked=!!a&&!w?.garageOpen;
 if(!a||!p||!w){nav.garageAmmoFrame=undefined;return nav.garageAmmo=null;}
 // Match the guest's on-screen feet. At arm's reach, validate the actual
 // support once even on a moving deck. Never cache a line of sight.
 const view=nav.interaction?.player===p?nav.interaction:nav.chartStep;
 const here=view?.player===p?view.point:p;
 const close=inReach(a,here);
 if(close||nav.garageAmmoGrid!==nav.grid||nav.garageAmmoRev!==nav.grid.revision||nav.garageAmmoFrame===undefined||nav.garageAmmo&&nav.garageAmmo.x!==a.x||
    w.frame<nav.garageAmmoFrame||w.frame-nav.garageAmmoFrame>=10){
  nav.garageAmmoGrid=nav.grid;nav.garageAmmoRev=nav.grid.revision;nav.garageAmmoFrame=w.frame;
  if(!stocked(nav,a))nav.garageAmmo=null;
  else if(nav.garageAmmo?.x!==a.x)nav.garageAmmo={...a,kind:'garageAmmo'};
 }
 if(nav.garageAmmo){
  quote(nav.garageAmmo,w,p);
  nav.garageAmmo.near=close&&seeLid(nav,here,a);
 }
 return nav.garageAmmo;
}
