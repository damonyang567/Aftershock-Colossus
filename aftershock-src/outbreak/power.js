// A low sidewalk service box and the starboard pool-deck feeder. Both
// sit just beyond the landing shops, on a direct walk from the spawn.
import {startPowerLights} from './powerLights.js';
import {wallSites} from './wall.js';
import {supplySites,streetSites,courtPad} from './supplies.js';
import {garagePosition} from './workshop.js';
import {zombieMap} from '../games/entry.js';
const town={x:19.625,y:.15,z:-9.4,name:'Curb power',yaw:-.64};
const ship={x:26.82,y:44,z:-10.7,name:'Pool deck power',yaw:-.61};
const court={x:-20.5,y:.15,z:-10,name:'Yard power',yaw:-.39};
const spare=[[0,-10.25],[-5,-10],[8,0],[0,10],[-9,0],[0,-7.3],[-6.5,7.5],[7,7.5],[-4,-7.5],[4,-7.5]];
// The road bends around the island. Use absolute verge depths, with the
// longitudinal offset measured from the surviving crew landing.
const yards=[[5.5,-8.75],[-8.25,8.75],[8.25,8.75],[-10.25,-8.75],[-4,-13.5],
 [0,13.5],[-7,-8.75],[9.25,-14.75],[10.25,-8.75],[-.75,8.75]];
function free(nav,w,a){
 for(const s of streetSites(nav))if((s.x-a.x)**2+(s.z-a.z)**2<(s.door?5.75:5)**2)return false;
 for(const s of w.stations)if((s.x-a.x)**2+(s.y-a.y)**2+(s.z-a.z)**2<25.1)return false;
 for(const s of wallSites(nav))if((s.x-a.x)**2+(s.y-a.y)**2+(s.z-a.z)**2<24.51)return false;
 for(const s of supplySites(nav))if((s.x-a.x)**2+(s.y-a.y)**2+(s.z-a.z)**2<26.6)return false;
 const g=garagePosition(nav);
 if(g&&((g.mx-a.x)**2+(g.y-a.y)**2+(g.mz-a.z)**2<26.6||
        (g.x-a.x)**2+(g.y-a.y)**2+(g.z-a.z)**2<26.6))return false;
 return true;
}
function find(nav,w,l){
 if(!nav.onFloor(l))return null;
 const front=nav.map===5?ship:nav.map===101?court:town;
 if(Math.hypot(front.x-l.x,front.z-l.z)<15&&Math.abs(front.y-l.y)<.5&&free(nav,w,front)&&
    nav.onFloor(front)&&(nav.map!==101||courtPad(nav,front))&&nav.connected(l,front))return front;
 // A hole can leave a perfect patch of floor on the far side. Check the
 // walk, too. Use the same surviving landing as the shops and late joins.
 // No random placement or local-player position influences this result.
 const yard=nav.map===101,options=yard?yards:spare;
 for(let i=0;i<options.length;i++){
  const [u,v]=options[i];
  const x=Math.fround(l.x)+u,z=yard?v:Math.fround(l.z)+v,y=nav.floor(x,l.y,z,true);
  if(y===null)continue;
  const a={x,y,z,yaw:Math.atan2(-u,l.z-z),name:'Backup power',backup:true,mount:i+1,yard};
  if(yard&&!courtPad(nav,a))continue;
  if(!nav.inPool?.(a)&&free(nav,w,a)&&nav.onFloor(a)&&nav.connected(l,a))return a;
 }
 return null;
}
function sameStations(a,b){
 return a===b||a.length===b.length&&a.every((p,i)=>p.x===b[i].x&&p.y===b[i].y&&p.z===b[i].z);
}
export function powerSite(nav,w){
 if(!nav||!w||nav.map!==101&&!zombieMap(nav.map)||!nav.grid?.ray||!nav.connected||!nav.onFloor)return null;
 const l=w.landing;
 if(!l){nav.powerScan=null;return nav.powerSite=null;}
 let c=nav.powerScan;
 // Full site checks need a walk of ~40 floor samples. Share them
 // between the map, the drawing, nearby survivors and the writer.
 if(!c||c.seed!==w.seed||w.frame<c.frame||c.x!==l.x||c.y!==l.y||c.z!==l.z||
    c.revision!==nav.grid.revision||!sameStations(c.stations,w.stations)||w.frame-c.frame>=12){
  nav.powerScan={x:l.x,y:l.y,z:l.z,frame:w.frame,seed:w.seed,revision:nav.grid.revision,stations:w.stations};
  nav.powerSite=find(nav,w,l);
 }
 return nav.powerSite;
}
export function powerNear(nav,w,p){
 if(!p||p.away||p.bloomTicks||p.flightOwner||!(p.hp>0)||p.gear?.cycle||nav?.awaitingStart||(w.phase!=='playing'&&w.phase!=='break'))return null;
 const a=powerSite(nav,w);
 if(!a||Math.abs(p.y-a.y)>.58||(a.x-p.x)**2+(a.z-p.z)**2>5.76)return null;
 // Probe the actual low lever as well as shoulder level. A guardrail,
 // a new debris pile or a small hole in a wall is not a remote switch.
 if(!nav.onFloor(a)||!nav.clear(p,a))return null;
 const x=a.x-p.x,y=a.y+.24-p.y-1.06,z=a.z-p.z;
 return nav.trace(p.x,p.y+1.06,p.z,x,y,z,Math.hypot(x,y,z))?null:a;
}
// The original sends the expected quest stage with Use. The off-stage
// switch can relocate here, so the request also names its sampled position.
export function powerTarget(a){
 if(!a)return 0;
 if(!a.backup)return a===ship?2:a===court?3:1;
 // The ten offsets have disjoint ranges. Within each, the 25 possible
 // values separate all standard landing anchors on either map. No local
 // frame number or grid revision travels on the wire.
 const [u,v]=(a.yard?yards:spare)[a.mount-1];
 const x=Math.round((a.x-u)*16),z=Math.round((a.z-v)*16);
 const level=Math.round(a.y);
 return 4+25*(a.mount-1)+((Math.imul(x,35)^Math.imul(z,73)^level)>>>0)%25;
}
// The existing aid byte is idle at the cabinet. Values 0/1/2 remain
// release, vote and crawl. The host still checks the actual floor and ray.
export function powerRequest(target,edges){
 return !target?0:3+(target-1+31*((edges>>>8)&255))%253;
}
export function usePower(w,p,nav,input){
 if(w.powerOn||!input.usePressed||input.choice!==7||input.keep||input.viewed!==-1)return false;
 const site=powerNear(nav,w,p);
 if(!site)return false;
 if(input.powerRequest){
  if(powerRequest(powerTarget(site),p.edges)!==input.powerRequest)return false;
 }else if(site.backup){
  // An older page can address the permanent cabinet with the legacy
  // Use code. It never identified a newly relocated switch.
  return false;
 }
 // A moving obstruction can cut off the cabinet between site scans.
 if(!nav.onFloor(w.landing)||!nav.connected(w.landing,site))return false;
 w.powerOn=1;
 startPowerLights(w,p,nav,site);
 return true;
}
