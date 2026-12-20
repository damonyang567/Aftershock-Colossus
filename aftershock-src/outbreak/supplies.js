// Last Ride Out retail/streetAmmo.js. Per-player deadline, shared across the
// field cases only. The landing's full restock is a separate terminal.
import {stats} from './combat/arsenal.js';
export const magPrice=150;
const restockTicks=18*20;
function sites(rows){
 return rows.map(([x,y,z],id)=>({x,y,z,id,kind:'streetAmmo'}));
}
const none=[];
const town=sites([
 [-51.5,.15,-126.5],[-2.5,.15,-132.5],[48.5,.15,-118.5],
 [-57.5,.15,-80.5],[-8.5,.15,-63.5],[51.5,.15,-61.5],
 [-43.25,.15,-37],[49.5,.15,-35.5],[-51.5,.15,6.5],[-16.5,.15,-7.5],
 [52.5,.15,6.5],[-39.5,.15,38.5],[49.5,.15,42.5],
 [-54.5,.15,63.5],[-6.5,.15,63.5],[52.5,.15,74.5],[-38.5,.15,95.5],[24.5,.15,97.5]
]);
const ship=sites([
 // Slide platform, jet ski dock, atrium, penthouse, bridge and bow.
 [10.75,61,99],[15.25,.65,100.5],[-2.75,44,-80.75],[8.25,37,-45.5],
 [-3.25,29.5,-134.5],[-1.25,27,-150],
 // Promenade, casino, garage, helipad, port pool walk, glass lounge, engine room.
 [-1.25,24,-25],[-16,16,12.75],[2.25,5,54],[5.25,44,144],[-12.5,44,-2.5],
 [22.25,-4,-77.25],[-13.25,-2.9625,63.5],
 // Along the longer routes from the landing to those stops.
 [13,44,45],[2.5,44,85.5],[-2.75,44,-44.75],[2.25,4.65,134.75],
 [-18.75,16,-12.5],[17.75,44,111.75]
]);
// Fuel forecourt, front paths and the two sides of the turnaround.
const court=sites([
 [-54,.175,-8.75],[-38,.15,-16],[-17,.175,15],[0,.15,8.7],
 [26,.15,-13],[37.5,.175,14.75],[44,.15,-14.75],[56,.15,15.5]
]);
// Outbreak's two door plates share a front step. One Use buys exactly
// the plate under the player's side of the doorway, including on touch.
const street={
 2:[[-.55,.15,-6.25],[.55,.15,-6.25],[7.75,.15,-10.5],[19.5,.15,-15.5]],
 101:[[-26.5,.175,-13.5],[-25.5,.175,-13.5],[-35,.15,10.5],[-16,.15,8.75]]
};
for(const key of [2,101])street[key]=street[key].map(([x,y,z],i)=>({
 x,y,z,kind:['ammo','health','shell','relay'][i],door:i<2
}));
export function streetSites(nav){
 return nav?.grid?.ray&&nav.floor?street[nav.map]||none:none;
}
export function streetNear(nav,p){
 let site=null,best=Infinity;
 for(const a of streetSites(nav)){
  const x=p.x-a.x,z=p.z-a.z,d=x*x+z*z;
  if(d>=best||d>(a.door?3.35:2.6)**2||Math.abs(p.y-a.y)>.58||a.door&&z<-.15)continue;
  if(!stockedSite(nav,a)||!nav.clear(p,a))continue;
  const dy=a.y+.83-p.y-1.42;
  if(nav.trace(p.x,p.y+1.42,p.z,-x,dy,-z,Math.hypot(x,dy,z)))continue;
  site=a;best=d;
 }
 return site;
}

// A straight stretch and the round end of the court have different
// setbacks. Check the whole footprint against the original grass/paving,
// not just the centre of a surviving tile at the edge of the asphalt.
export function courtPad(nav,a){
 if(Math.abs(a.z)<8.25||a.y<.1||a.y>.35||!nav.room?.(a.x,a.y,a.z,.72,.035))return false;
 for(const dx of [-.61,.61])for(const dz of [-.38,.38]){
  const h=nav.grid.ray(a.x+dx,a.y+.08,a.z+dz,0,-1,0,.145,false);
  if(!h||h.ny!==1||h.m!==21&&h.m!==3&&h.m!==16)return false;
 }
 return true;
}
const offsets=[-6.5,.25,-3,3],colonial=[-8.25,-1.75,-3.25,2.25],shoulders=[8.75,10.5,12,14.75,16];
const shifts=[0,-1.5,1.5,-3,3,-6,6,-9,9,-12,12,-15,15];
export function seatCourt(w,nav){
 const l=w.landing;
 if(nav.map!==101||!l||!nav.room||!nav.connected||w.stations?.length!==4)return;
 const old=nav.courtShops;
 if(old?.sites===w.stations&&old.revision===nav.grid.revision)return;
 const scan=nav.courtShops={sites:w.stations,revision:nav.grid.revision};
 if(w.stations.every(a=>courtPad(nav,a)&&nav.onFloor(a)))return;
 // Leave the Colonial's front path and both door prices in view from
 // the first seat. The emergency landings have no doorway down the middle.
 const set=[],layout=Math.abs(l.x+26)<1?colonial:offsets;
 for(let i=0;i<4;i++){
  let site;
  const side=i<2?-1:1;
  for(const shift of shifts){
   const x=Math.fround(l.x)+layout[i]+shift;
   for(const depth of shoulders){
    const z=depth*side,y=nav.floor(x,l.y,z,true);
    if(y===null||set.some(b=>(x-b.x)**2+(z-b.z)**2<30)||
       court.some(b=>(x-b.x)**2+(z-b.z)**2<24.51)||
       street[101].some(b=>(x-b.x)**2+(z-b.z)**2<20.25))continue;
    const a={x,y,z,kind:w.stations[i].kind};
    if(!courtPad(nav,a)||!nav.connected(l,a))continue;
    site=a;break;
   }
   if(site)break;
  }
  // Keep the last complete set if the entire verge is destroyed.
  if(!site)return;
  set.push(site);
 }
 scan.sites=w.stations=set;
}
export function supplySites(nav){
 if(!nav?.grid?.ray||!nav.floor)return none;
 return nav.map===2?town:nav.map===5?ship:nav.map===101?court:none;
}
// Use the original static supports, never a detached plate or a new floor
// far below the break. floor() also removes flooded and obstructed stops.
export function stockedSite(nav,a){
 const y=nav.floor(a.x,a.y,a.z);
 if(y===null||Math.abs(y-a.y)>.018)return false;
 let anchors=0;
 for(let i=0;i<4;i++){
  const hit=nav.grid.ray(a.x+(i&1?.274:-.274),a.y+.064,a.z+(i&2?.162:-.162),0,-1,0,.093,false);
  if(hit&&hit.ny===1&&Math.abs(hit.d-.064)<.018&&++anchors===3)return true;
 }
 return false;
}
export function supplyNear(nav,p){
 const g=p?.gear;
 if(!g||g.cycle)return null;
 const i=g.slot,size=stats(g['g'+i],g['t'+i])?.size;
 if(!size||!(g['r'+i]<size*3))return null;
 for(const a of supplySites(nav)){
  const dx=a.x-p.x,dz=a.z-p.z,dy=a.y-p.y;
  if(!(dx*dx+dz*dz<=2.35*2.35&&Math.abs(dy)<.65))continue;
  if(!stockedSite(nav,a)||!nav.clear(p,a))continue;
  // Sight to the lid catches railings and low walls below the waist ray.
  const h=dy+.25-1.42;
  if(!nav.trace(p.x,p.y+1.42,p.z,dx,h,dz,Math.hypot(dx,h,dz)))return a;
 }
 return null;
}
export function supplyWait(w,p){
 return Math.max(0,Math.ceil(((p.stockFrame||0)-w.frame)/20));
}
export function supplyChoice(w,p,nav){
 return !p.gear.reload&&!supplyWait(w,p)&&p.points>=magPrice&&supplyNear(nav,p)?8:7;
}
export function supplySale(w,p,ctx){
 const g=p.gear,i=g.slot,size=stats(g['g'+i],g['t'+i])?.size;
 const take=Math.min(size,3*size-g['r'+i]);
 if(!(take>0)||g.cycle||g.reload||p.points<magPrice||supplyWait(w,p))return false;
 g['r'+i]+=take;
 p.points-=magPrice;g.points=p.points;
 p.stockFrame=w.frame+restockTicks;
 ctx.emit({kind:113,owner:p.id,weapon:g['g'+i],tier:g['t'+i],x:p.x,y:p.y,z:p.z,mat:magPrice});
 return true;
}
