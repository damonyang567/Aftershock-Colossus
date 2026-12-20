import {miamiID,valetX,valetZ} from '../miami/card.js';
import {roundMap} from './rounds.js';
// 5 plants ordinary remotes. Z carries a separately armed breach pack.
// Keep the two switches independent, even when the player changes tools.
export function planted(s,c){return c.owner==null||c.owner===s.owner&&!c.fuse;}
export function inFlight(s,c){return c.owner===s.owner&&(c.fuse===2||c.fuse===3);}
export function mine(s){
 let count=0;
 for(const c of s.charges)if(planted(s,c))count++;
 return count;
}
export function airborne(s){
 for(const c of s.charges)if(inFlight(s,c))return true;
 return false;
}
// Sling commands act on the owner's current hand. A delayed picture
// can still show a dropped load, even on the same recycled body.
// Keep the local pickup seeds for this round, including missed lifts.
const oldLifts=new Set();
let liftSeed;
export function resetLifts(){
 oldLifts.clear();liftSeed=undefined;
}
export function beginLift(seed){
 if(liftSeed!=null)oldLifts.add(liftSeed);
 liftSeed=seed;
}
function wrongLift(hand){return hand.gravity||oldLifts.has(hand.seed);}
export function slingLoad(s){
 if(s.carrying)return s.status?.hands?.find(h=>h.owner===s.owner&&!wrongLift(h));
}
export function replacedLift(s){
 return s.status?.hands?.some(h=>h.owner===s.owner&&wrongLift(h));
}
// A crew can open the vault while we're on the street. Keep Use with
// the gold through a missing report, then give it back when the last
// case is gone. An empty string reserves Use without offering an action.
// null means the street controls are available.
export function trainUse(s){
 if(s.game!==2)return null;
 const r=s.status?.rail;
 if(r?.gold){
  if(!r.cases)return '';
  if(r.cases.length)return 'Pull gold';
 }else if(s.rail>=0&&r?.gold===false&&(r.phase===1||r.phase===3))return 'Blast pier';
 if(s.rail>=0||r?.gold==null&&s.padGold)return '';
 return null;
}
// The train keeps moving behind Pause. The Guide can read the new
// action without advancing the camera or accepting a pending command.
export function flashStage(p,rail){
 const tank=rail?.tank;
 if(!tank)return rail?.phase||p.map||p.sawRail&&!rail?'waiting':'ready';
 if(tank.pop>=0)return tank.pop/60>3.53?'done':'rupture';
 if(tank.lit)return 'lit';
 if(tank.ended||tank.off||tank.ok===false||(tank.age??-1)<0&&rail.phase&&rail.phase!==1)return 'over';
 return tank.wet?'spill':'ready';
}
// Runaway shares the railway with two other stunts. A missing express
// report never grants a new dispatch. The Guide reads this during Pause.
export function roofStage(r,rail){
 const link=rail?.express;
 if(!link){
  if(r.seen||!rail&&r.sawRail)return 'waiting';
  if(rail?.phase||rail?.down||rail?.missing)return 'over';
  return r.sentUntil>time.now?'starting':'ready';
 }
 if(!rail.train?.length||!rail.train[0]&&link.stop<0)return 'waiting';
 if(link.stop>=0)return link.saved?'stopped':'wreck';
 if(link.brake>=0)return 'braking';
 if(r.lost)return 'fall';
 if(r.next<5)return 'jump';
 return r.sentUntil>time.now&&r.latched>=0?'pulling':'brake';
}
// Low Pass can keep flying during Pause. Only the pictured sortie can
// accept the second pull. Queue and Fire send the same order.
export function passStage(p,q){
 if(!q||p.stage!=='ready'&&q.id!==p.id)return p.stage==='run'?'waiting':p.stage;
 if(q.fired)return 'fired';
 if(q.dud)return 'dud';
 if(q.requested||p.pending&&time.now<=p.orderUntil)return 'queued';
 if(!q.released||q.age<=61)return 'approach';
 if(q.hits+q.failed===6)return q.armed?'fire':'dud';
 return 'queue';
}
function inReach(x,y,z,p,range){
 const dx=x-p.x,dz=z-p.z;
 return Math.abs(y-p.y)<5&&Math.abs(dx)<range&&Math.abs(dz)<range&&Math.hypot(dx,dz)<range;
}
export function nearVehicle(s,p,range=7.2){
 const road=s.status?.road;
 if(!road||!p)return false;
 if(road.vehicles)for(const v of road.vehicles){
  if(v.owner||v.dozer)continue;
  if(inReach(v.x,v.y,v.z,p,range))return true;
 }
 const parks=road.parks;
 // The valet hands over the keys on the approach from the crossing.
 // Once the car has left the bay, only regular door distances apply.
 const valet=s.game===miamiID&&range===7.2&&p.x>=43&&p.x<50&&
  p.z>=valetZ&&p.z<14.75&&p.y>=-.12&&p.y<2;
 if(parks)for(let i=0;i<parks.length;i+=3){
  if(Math.abs(parks[i+1]-p.y)>=5)continue;
  if(inReach(parks[i],parks[i+1],parks[i+2],p,range))return true;
  if(valet&&Math.abs(parks[i]-valetX)<.4&&Math.abs(parks[i+2]-valetZ)<.45)return true;
 }
 return false;
}
// Drive works with Sling (from up to 21 m) OR with any tool when standing near a vehicle.
export function canDrive(s,p=null){
 if(s.rail>=0||s.carrying||!s.status?.road?.vehicles||trainUse(s)!==null||airborne(s)||
    s.charges.some(q=>q.owner===s.owner&&q.fuse===1))return false;
 if(s.tool===9)return true;
 return !!p&&nearVehicle(s,p);
}
// A delayed owner record can outlast any exit timer. Remember the
// dismissed body until a real vacancy or a different assignment. An
// early cancellation may not have seen the first grant yet.
export function dismissSeat(s,key,id,dozer=false){
 s[key]={id,dozer,round:s.resetTick,room:s.landingRoom,owner:s.owner,tick:Math.round(time.now*60)+1};
}
function dismissed(s,key,body){
 const exit=s[key];
 if(!exit)return false;
 // Before the first grant the old picture is also vacant. Only a
 // vacant picture beyond the command's clock can confirm that cancel.
 const changed=body?!!body.dozer!==exit.dozer||exit.id!=null&&body.id!==exit.id:
  exit.id!=null||s.streetTick>exit.tick;
 if(changed||exit.round!==s.resetTick||exit.room!==s.landingRoom||exit.owner!==s.owner){
  s[key]=null;return false;
 }
 if(!body)return false;
 exit.id=body.id;
 return true;
}
// Absence of a snapshot isn't a vacancy. Check the same assignment for
// the weapon guard and camera. Film must never acknowledge an exit.
export function pilotSeat(s){
 const h=s.status?.bird;
 if(!h||s.playing)return false;
 const own=h.pilot&&h.pilot===s.owner&&!h.dead;
 return !dismissed(s,'padAirExit',own?h:null)&&!!own&&(!s.padBoard||s.padBoard.air);
}
export function streetCar(s){
 const cars=s.status?.road?.vehicles;
 if(!cars||s.playing)return;
 const v=cars.find(q=>q.owner&&q.owner===s.owner),exit=s.padRaceExit;
 if(dismissed(s,'padCarExit',v))return;
 // Traffic and the race can return a frame apart. Wait for the
 // stunt report rather than taking its car as an ordinary sedan.
 if(s.padLateSeat?.name==='Redline'&&v?.name==='Redline'&&!s.status.road.run)return;
 // A late grant for a different vehicle cannot consume this request.
 if(v&&s.padBoard&&(s.padBoard.air||!!v.dozer!==(s.padBoard.name==='Bulldozer')))return;
 // Redline lists its car in street traffic too, even after a retry.
 if(exit){
  const run=s.status.road.run;
  // A missing traffic row cannot acknowledge Exit while the run
  // still reports us. An explicit vacancy or new driver can.
  if(!v&&run?.id===exit.id&&run.owner===s.owner&&run.done<0&&
     !cars.some(car=>car.id===exit.id))return;
  if(v&&v.id===exit.id&&s.resetTick===exit.round&&s.landingRoom===exit.room){
   if(!exit.retry||run?.id===v.id&&run.done<0)return;
  }
  s.padRaceExit=null;
 }
 return v;
}
export function toggle(s,press,issue){
 if(!press||!roundMap(s.game)||s.tool!==9)return false;
 if(s.carrying){
  const hand=s.status?.hands?.find(h=>h.owner===s.owner);
  if(!hand?.armed&&s.charges.length>=18)return 'All 18 packs are in use';
  issue({tool:44});return true;
 }
 if(airborne(s)){issue({tool:44,alt:true});return true;}
 if(trainUse(s)!==null)return false;
 if(mine(s)){issue({tool:4,alt:true});return true;}
 return false;
}
