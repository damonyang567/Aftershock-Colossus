import {openingRush,beginRush,bowl,bowledStep} from './brute.js';
import {garageAmmoChoice,garageAmmoSale} from './garageAmmo.js';
import {boardRoom,boardArrival,reserveWindow,windowStep,repairBoards,breakFrames} from './boards.js';
import {wingIndex,arrivalSize} from './encounters.js';
import {firstRunner,streetDelay,breakLength} from './roundOpening.js';
import {planPack,confirmWing,callWing} from './packHunt.js';
import {finishChain,chainStep,paidFirst} from './roundChain.js';
import {vergeWalk,vergeActive,vergeLighting,vergeNear,buyVerge} from './verge.js';
import {moveLift} from './hitch.js';
import {serviceNear,serviceOffer,serviceRequest} from './gale.js';
import {stepWash} from './wash.js';
import {gateRoom} from './garden.js';
import {gateStops} from './gardenCollision.js';
import {fieldChoice,fieldRequest,useField} from './fieldChoice.js';
import {wing} from './sourcePursuit.js';
import {stepStride,noteGoal,openPursuit} from './pursuit.js';
import {standard,interrupt,touching,melee,noteRateChange} from './melee.js';
import {repelTown} from './combat/bladeContact.js';
import {tideFeet,tideLiving} from './combat/tideStep.js';
import {claimCall,claimSite} from './collect.js';
import {launchCourse,stepCourse} from './course.js';
import {stepPaper} from './mail/paper.js';
import {skipArrived,tickSkip} from './skip.js';
import {callSite,callLeap,tickLastCall} from './lastCall.js';
import {usePower} from './power.js';
import {readFields,pendingGrenade,tickFields,useFields} from './combat/fieldItems.js';
// Last Ride Out's creator curve, in metres and seconds. Each additional
// survivor brings more arrivals, but only a bounded crowd is simulated.
import {pursuitRate,sprint,tailPressure,closeDistance,entry,exitAim,entryAction,recoverEntry,stairAim,chipBarrier} from './entry.js';
import {drift,onDeck,knock,seaHeight,unsupported,stepDown} from './ocean.js';
import {income,rebound,creditWindfallHit,rewardFinish,drop,tickWindfalls,checkDrops,take,sale,wavePay,lure,repel,slow,primeSnap} from './windfalls.js';
import {advanceCrewFlights,recoverBlast} from './combat/flight.js';
import {protect,townGlass,dueBlast,contactTime,contactSeal} from './cover.js';
import {contact} from './combat/contacts.js';
import {rescueDeparture,claim,rescueStep,crawl,lastChance,bloomStep,openLane,rescueTarget} from './rescue.js';
import {advanceStand,joinStand} from './lastStand.js';
import {rainStep,useRain} from './rain.js';
import {finaleStep} from './finale.js';
import {paradeStep,paradeClear,paradeLure} from './parade.js';
import {tally} from './crewReady.js';
import {knifeInput} from './combat/knife.js';
import {recoverImpact} from './combat/surfaceQueue.js';
import {tickPowerLights} from './powerLights.js';
import {stepLamps,useLamp,remapLamps} from './afterglow.js';
import {shotNumber} from '../games/shifts.js';
import {zombiePace,plan,entrant,chargeSpeed,entranceGap,laneAngle,clockRate} from './encounters.js';
import {tickLines,clearLines,lineGoal,threatSpawn,threatGap,arrivalPressure} from './deadline.js';
import {guardAct,guardTraffic,guardDamage,clearGuard,guardPause,guardSample,guardReset,guardFinish,guardEscort,assignEscort} from './guard.js';
export {plan};
import {tickBells,bellPlant} from './carillon.js';
import {wallChoice,wallSale} from './wall.js';
import {garageChoice,garageSale,buyBeat,beatStep} from './workshop.js';
import {supplyChoice,supplySale} from './supplies.js';
import {crushZombies} from './crush.js';
export const stepSeconds=.05;
// A crew hand can still describe the old life for its 105-tick lease
// (network.js). Leave 1.8 s to move even at the end of that interval.
const crewReviveGuard=105/60+1.8;
const meleeInterval=.6;
// Checkpoints store seconds as float32. Compare absolute deadlines at
// that precision, including fractional windups. For elapsed durations,
// recover the exact frame of the original event before subtracting.
// Display deadlines and confirmed contact times also lie on the tick grid.
// Round their difference before a countdown can ceil it to an extra second.
export const remaining=(at,now)=>Math.round((at-now)/stepSeconds)*stepSeconds;
const before=(now,deadline)=>Math.fround(now)<Math.fround(deadline);
const age=(w,at)=>(w.frame-Math.round(at/stepSeconds))*stepSeconds;
// Resume progress from a whole number of steps. Adding fractions to a
// restored float can put a blocked walker over the threshold a tick early.
const increment=(value,step)=>(Math.round(value/step)+1)*step;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const close=(a,b,r,nav)=>distance(a,b)<=r&&nav.clear(a,b);
function stations(nav){
 return nav.stations().map((at,i)=>at&&({...at,kind:['gale','vesper','armor','ammo'][i]})).filter(Boolean);
}
export function newRun(seed,nav){
 return {seed,powerOn:0,garageOpen:0,frame:0,time:0,phase:'playing',wave:1,nextWave:0,left:0,total:0,spawnAt:0,
  stranded:0,splashes:[],serial:0,roll:0,event:0,events:[],players:[],enemies:[],stations:stations(nav),landing:nav.landing,pickups:[],lostAt:0};
}
function startWave(w,n){
 const q=plan(w.wave,n);
 w.total=w.left=q.total;w.phase='playing';w.spawnAt=w.time;w.nextWave=0;
}
function placeFoe(w,p,at,{kind,hp,speed}){
 w.enemies.push({id:++w.serial,x:Math.fround(at.x),y:Math.fround(at.y),z:Math.fround(at.z),hp,maxHp:hp,kind,speed:Math.fround(speed),
  yaw:Math.fround(Math.atan2(at.x-p.x,at.z-p.z)),credit:0,hitAt:-10,attackAt:-10,windup:0,target:0,
  action:at.rise?10:at.group?12:0,actionAt:at.group?w.time:0,actionArg:at.exit||(at.rise&&at.ship?1:0),crawl:0,best:999,progress:w.time,stuck:0,vx:0,vy:0,vz:0,falling:0,lastOwner:0,helpers:0});
 return w.enemies[w.enemies.length-1];
}
// Last Ride Out opens with a runner and two flanking walkers. Keep the
// protected preview to one runner, then admit its companions on input.
function addEnemy(w,nav,alive,q,active,group,index){
 const slot=w.total-w.left,seed=shotNumber(w.seed,++w.roll),p=alive[slot%alive.length];
 // During a paid spin, use the survivor's replicated look direction
 // for new arrivals. The normal lanes remain available on broken decks.
 const h=active.find(pair=>pair[0]===p)[1];
 const introduction=w.wave<=4&&slot>0&&slot<3&&!h.shopping;
 const aim=h.dx*h.dx+h.dz*h.dz>.04?Math.atan2(-h.dx,-h.dz):null;
 let facing=aim===null?null:h.shopping?aim:introduction?aim+(slot===1?.61:-.61):laneAngle(w,slot,aim);
 // After the opening trio, alternate both ends of the Court and the
 // opposite lawn. Use the wave slot, even if the last attacker died.
 // Preserve the director's special formations and paid draws.
 if(nav.map===101&&facing===null&&!h.shopping&&slot>=3&&Math.abs(p.z)<6&&Math.abs(p.y)<.4){
  const side=((w.seed+w.wave+slot)&1)?1:-1;
  facing=slot%3===2?Math.PI:side*Math.PI/2;
 }
 const spec=entrant(w,slot,seed);
 const second=group&&index===group.size-1&&confirmWing(w,nav,group);
 const lead=second||slot===0&&firstRunner(w,nav,p,aim);
 const escort=w.wave===6&&spec.kind<=1&&laneAngle(w,slot,0)===null&&!h.shopping&&guardEscort(w,p,h,nav);
 const opening=!lead&&!escort&&!h.shopping&&boardArrival(w,nav,p,slot,spec.kind);
 const lane=lead||escort||opening||(h.shopping?nav.spawn(p,seed,alive,w.enemies,facing):threatSpawn(w,nav,p,seed,alive,aim,facing,q));
 const at=lead||escort||opening||entry(w,nav,p,alive,seed,lane,spec.kind);
 if(!at){w.stranded=w.stranded||w.time;w.spawnAt=w.time+.24;return;}
 w.stranded=0;
 const site=group&&!index&&!opening&&!h.shopping&&planPack(w,nav,p,at,slot,aim,group)||at;
 const e=placeFoe(w,p,site,spec);
 if(group&&!index)group.actor=e;
 if(second)callWing(w,group);
 if(escort)assignEscort(w,e);
 if(e.kind<=1)wing(e,wingIndex(w,slot));
 if(opening)reserveWindow(w,e,opening.board);
 else nav.adoptApproach?.(site,e);
 w.left--;
 const gap=streetDelay(w,nav,p,slot,q.gap,entranceGap(w,slot));
 w.spawnAt=Math.fround(w.time+threatGap(w,nav,p,q,gap));
}
function wound(w,p,e,amount,combat,contact=false){
 if(p.hp<=0||before(w.time,p.guardUntil))return;
 const hit=combat.incoming(p.gear,vergeActive(p)?Math.ceil(amount*.6):amount);
 if(!hit&&amount>0&&p.beatThrough>=w.wave&&w.powerOn&&w.players.length===1&&w.phase==='playing')
  p.beatTicks=32;
 // Keep the general damage guard, including on a Shell block.
 p.guardUntil=w.time+.42;p.hurtAt=w.time;p.attacker=hit?e.id:-e.id;
 const beforeHit=p.hp;
 p.hp=Math.max(0,p.hp-hit);
 if(!p.hp){
  rebound(w,p);
  // Rose clears hurtAt and can leave the survivor healthier than before
  // the hit. Use one owner-only cue for the injury and the rescue chord.
  if(p.hp){
   const at=contact?e:p;
   w.events.push({kind:141,owner:p.id,weapon:0,tier:Number(contact),x:at.x,y:at.y,z:at.z,
    mat:beforeHit,at:w.time,seq:++w.event});
   if(w.events.length>32)w.events.shift();
  }
 }
 if(!p.hp){p.downUntil=w.time+18;p.revive=0;}
}
// All swipes share the victim's checkpointed hit clock. A blocked swing
// spends the interval too. Blasts and special attacks keep their own timing.
function swipe(w,p,e,amount,combat){
 if(age(w,p.hurtAt)<meleeInterval)return;
 wound(w,p,e,amount,combat,true);
}
// A replacement writer can lose the walker's target one step before
// an already posted glass blast. Test just that step against the saved
// contact. A second receipt or another victim needs ordinary pursuit.
function lastStride(w,nav,e,reach,h){
 if(h.frame!==w.frame+1||!(h.code&64)||!(h.mask&1)||
    !h.mask3||h.seal2||h.seal3||e.stuck||!e.target||age(w,e.progress)>10||nav.routes?.has(e))return false;
 const prior=w.players.find(p=>p.id===e.target&&p.away===w.time&&p.hp>0);
 if(!prior||!nav.supported(prior,true))return false;
 const copy={...e},enemies=[copy];
 if(!e.windup&&distance(e,prior)>reach){
  if(!nav.move(copy,prior,e.speed*stepSeconds,enemies,true)||nav.routes?.has(copy))return false;
  copy.yaw=Math.fround(Math.atan2(e.x-copy.x,e.z-copy.z));
  copy.x=Math.fround(copy.x);copy.y=Math.fround(copy.y);copy.z=Math.fround(copy.z);
  if(copy.y!==e.y||!nav.supported(copy,true))return false;
 }else if(e.windup&&!before(w.time,e.windup)||!nav.clear(e,prior))return false;
 const shot=dueBlast({...w,enemies},h,5);
 if(!shot?.proof||!contactTime(shot,shot.seal,shot.clock))return false;
 // Never replay a hand, attack a departed survivor or redirect a bite.
 e.x=copy.x;e.z=copy.z;e.yaw=copy.yaw;e.target=e.windup=0;
 return true;
}
// A fully cut-off crew must find a playable landing. Silently deleting
// the last unreachable walker awards the wave without a single kill.
function noPursuit(w){
 return w.enemies.every(e=>e.hp<=0||age(w,e.progress)>15&&e.stuck>2.4);
}
// Contact feedback reaches peers via the same bounded event ring as a
// muzzle flash. A non-player owner cannot trigger a local hit marker.
function report(w,e,kind){
 w.events.push({kind,owner:0,weapon:0,tier:0,x:e.x,y:e.y+.95,z:e.z,mat:e.id,at:w.time,seq:++w.event});
 if(w.events.length>32)w.events.shift();
}
function signal(w,e,action,arg=0){
 e.action=action;e.actionAt=w.time;e.actionArg=Math.fround(arg);
 e.windup=e.stuck=0;e.best=999;e.progress=w.time;
}
// Hold the same heading through a charge. Split a step into short hull
// checks so stair lips, a new crater and moving pieces of steel all count.
function rush(nav,e,dx,dz,size){
 const x=e.x,z=e.z,to={x:x+dx*size,y:e.y,z:z+dz*size};
 nav.routes?.delete(e);
 if(nav.advance){
  for(let left=size;left>.00001;left-=.16){
   if(!nav.advance(e,to,Math.min(.16,left),null))break;
  }
 }else nav.move(e,to,size,null);
 e.x=Math.fround(e.x);e.y=Math.fround(e.y);e.z=Math.fround(e.z);
 return Math.hypot(x-e.x,z-e.z)>=.85*size;
}
// The source hunter gives a .78 s warning, then bursts. Killing it also
// sets off the burst. Mark it dead before recursively crediting kills,
// so every member of a chain can ignite once, even on the same frame.
function burst(w,e,p,nav,combat,strike){
 const q=plan(w.wave,1);
 report(w,e,121);
 // Bloater detonation blows a real crater in Aftershock's destructible world.
 if(strike&&nav.grid){
  strike({tool:71,mat:0,owner:p?.id||0,seed:shotNumber(w.seed^e.id,w.frame),
   x:e.x,y:e.y+1,z:e.z,ox:e.x,oy:e.y+1.1,oz:e.z,dx:0,dy:-1,dz:0});
 }
 for(const peer of w.players){
  if(!peer.hp||peer.away||peer.flightOwner)continue;
  const r=distance(e,peer);
  if(r<3.6&&nav.clear(e,peer))wound(w,peer,e,Math.ceil(q.damage*1.85*(1-r/3.6)),combat,true);
 }
 for(const other of w.enemies){
  if(other.hp<=0||other===e)continue;
  const r=distance(e,other);
  if(r>=4.2||!nav.clear(e,other))continue;
  const amount=q.hp*1.85*(1-r/4.2)*(other.kind===2?2.55:1);
  deal(w,p,other,amount,false,null,nav,true,0,combat,strike);
 }
}
// Last Ride Out teamMatch.score, using the room's 3D distance so a
// survivor on another deck does not draw an attack through the floor.
function specialTargetScore(nav,e,p,r,best){
 const square=r*r;
 return !nav.solo&&square<36&&square<best&&!nav.clear(e,p)?(36+square)*.5:square;
}
function pauseSpecial(e){
 if((e.kind===2||e.kind===4)&&e.action>0&&e.action<5)
  e.actionAt=Math.fround(e.actionAt+stepSeconds);
}
function special(w,nav,e,goal,d,q,combat,rate,hand,strike){
 if(e.crawl)return Math.fround(w.time)<Math.fround(e.actionAt+.6);
 if(e.kind!==2&&e.kind!==4)return false;
 // hunt.act spends enemyDt on the first visible step too. Reconstruct
 // a whole number of 2 ms units after a handoff, including the .24 rate.
 const dt=stepSeconds*rate;
 const elapsed=e.action?Math.round((w.time-stepSeconds-e.actionAt)*500)/500+dt:dt;
 if(e.action&&rate<1)e.actionAt=Math.fround(w.time-elapsed);
 if(e.kind===4){
  if(!e.action){
   if(d>2.25||!nav.clear(e,goal))return false;
   signal(w,e,1);e.actionAt=Math.fround(w.time-dt);
  }else if(elapsed>=.78){
   const p=w.players.find(t=>t.id===e.lastOwner&&!t.flightOwner)||goal;
   finish(w,p,e,false,false,nav);
   burst(w,e,p,nav,combat,strike);
  }
  return true;
 }
 // Keep the charge heading through sidesteps and handoffs. The source
 // allows pursuit in the last 1.65 s, but no second charge until expiry.
 if(e.action===4){
  const left=Math.round(e.actionArg*500)-Math.round(elapsed*500);
  if(left<=0)signal(w,e,0);
  return left>825;
 }
 if(!e.action){
  if(nav.solo&&w.wave===4&&d<13)e.heard=true;
  const first=d>12&&openingRush(w,nav,e,goal,d,hand);
  if(Math.fround(d)<Math.fround(3.8)||d>12&&!first||e.meleeClock>0||!nav.clear(e,goal))return false;
  beginRush(e);
  if(first)e.heard=true;
  e.yaw=Math.fround(Math.atan2(e.x-goal.x,e.z-goal.z));
  // Negative run time identifies the safe opening feint across a save.
  signal(w,e,2,(first?10-d:d+1.16)/chargeSpeed);e.actionAt=Math.fround(w.time-dt);e.target=goal.id;
  return true;
 }
 let done=elapsed;
 if(e.action===2){
  if(elapsed<.67)return true;
  done=elapsed-.67;
  signal(w,e,3,e.actionArg);e.actionAt=Math.fround(w.time-done);
 }
 if(e.action!==3)return false;
 const feint=e.actionArg<0,duration=Math.abs(e.actionArg),x=e.x,z=e.z;
 const run=feint?Math.max(0,Math.min(done,duration)-Math.max(0,done-dt)):dt;
 const size=feint?Math.min(chargeSpeed*run,Math.max(0,d-7)):chargeSpeed*run;
 const room=rush(nav,e,-Math.sin(e.yaw),-Math.cos(e.yaw),size);
 // Choose once after moving, as in teamMatch.chooseTarget. The nearest
 // exposed survivor stops the charge even when their Shell absorbs it.
 let target=null,best=Infinity,range=Infinity;
 for(const p of w.players){
  if(p.away||p.flightOwner||p.hp<=0)continue;
  const r=distance(e,p),score=specialTargetScore(nav,e,p,r,best);
  if(score<best){best=score;target=p;range=r;}
 }
 const hit=!feint&&target&&Math.fround(range)<Math.fround(1.53)&&nav.clear(e,target)?target:null;
 if(hit)wound(w,hit,e,Math.round(q.damage*1.65),combat,true);
 if(!feint&&!hit)bowl(w,nav,e,goal,x,z,duration,done);
 if(!room||hit||feint&&d-size<=7||Math.fround(done)>=duration){
  // Charging Brute slamming into a wall smashes a breach through Aftershock's voxels.
  if(!room&&!hit&&!feint&&strike&&nav.trace){
   const fx=-Math.sin(e.yaw),fz=-Math.cos(e.yaw),oy=e.y+1.1;
   const wall=nav.trace(e.x,oy,e.z,fx,0,fz,1.8);
   if(wall&&wall.mat!==1&&!wall.dynamic&&Math.abs(wall.ny)<=.5){
    strike({tool:70,mat:5,owner:0,seed:shotNumber(w.seed^e.id,w.frame),
     ox:e.x,oy,oz:e.z,dx:fx,dy:0,dz:fz,x:wall.x,y:wall.y,z:wall.z});
   }
  }
  signal(w,e,4,2.45);e.attackAt=w.time;e.meleeClock=1.24;report(w,e,122);
 }
 return true;
}
// Compare full 3D squared ranges. Only a clear winner can skip the
// ordered hypot scan. Retain the original roster order for near ties,
// tiny inputs and squares at risk of overflowing.
function nearestSurvivor(e,alive){
 let goal=null,best=Infinity,next=Infinity;
 const x=e.x,y=e.y,z=e.z;
 for(let i=0;i<alive.length;i++){
  const p=alive[i];
  if(p.hp<=0)continue;
  const u=p.x-x,v=p.y-y,w=p.z-z,r=u*u+v*v+w*w;
  if(r<best){next=best;best=r;goal=p;}
  else if(r<next)next=r;
 }
 if(best<Number.MAX_VALUE/2&&next-best>Math.max(1,best)*1e-12)return goal;
 let d=Infinity;
 goal=null;
 for(const p of alive){
  if(p.hp<=0)continue;
  const r=distance(p,e);
  if(r<d){d=r;goal=p;}
 }
 return goal;
}
function hunt(w,nav,alive,q,combat,arrival,strike,priorRate,hand){
 // A missing span can strand every walker on the same tick. Finding
 // a new approach can search all ten survivors. Share that work with
 // normal arrivals, rotating priority even if every search fails.
 let retry=null,target=null,rank=Infinity,lastSurvivor=null;
 const count=w.enemies.length,rate=slow(w),entrance={searched:!!arrival};
 for(let i=0;i<count;i++){
  const e=w.enemies[i];
  if(e.hp<=0)continue;
  if(e.action===13&&(e.crawl||e.vy>0||e.falling))windowStep(w,nav,e,0);
  if(e.bowled&&bowledStep(w,nav,e,stepSeconds,rate,rush))continue;
  if(nav.map===2&&e.vy>0){pauseSpecial(e);repelTown(e,nav,stepSeconds);e.meleeRange=0;continue;}
  // Invalidate the prior range on any skipped, canceled or retargeted step.
  let previous=e.meleeRange;
  if(previous)e.meleeRange=0;
  // advanceWorld uses a direct strike for natural low actors, the
  // brute, and the Guard between signals. A shot-off leg uses a lunge.
  const direct=!e.crawl&&(e.kind===2||e.kind===3||e.kind===5||e.kind===6);
  if(direct){
   // Never follow a superseded warning through a wall or across a gap.
   e.windup=0;
   if(!(e.iceTicks>0)&&e.meleeClock>0)
    e.meleeClock=Math.max(0,Math.round(e.meleeClock*500)-Math.round(stepSeconds*rate*500))/500;
  }
  if(e.iceTicks>0||e.action>=10)interrupt(e);
  // Frozen actions keep their unspent warning time through a save.
  // Slowing the body alone would make a thawed bloater burst instantly.
  if(e.iceTicks>0&&e.action){
   // Last Ride Out checks the freeze before advancing a climb. Keep
   // entry phases on exact bank steps, including a reversed retreat.
   if(e.action>=10&&e.action<=12)e.actionAt=Math.fround((Math.round(e.actionAt*20)+1)*stepSeconds);
   else if(e.action<10)e.actionAt=Math.fround(e.actionAt+stepSeconds);
  }
  let goal=null,d=Infinity,score=Infinity,supported=false;
  const specialTarget=!nav.solo&&!e.crawl&&(e.kind===2||e.kind===4||e.kind===6);
  // Keep the original weighted sight checks for specials, including
  // their call order. A landing below still performs a fresh 3D scan.
  if(!specialTarget&&alive.length>=3){
   goal=nearestSurvivor(e,alive);
   if(goal)d=distance(goal,e);
  }else for(const p of alive){
   if(p.hp<=0)continue;
   const r=distance(p,e),candidate=specialTarget?specialTargetScore(nav,e,p,r,score):r;
   if(candidate<score){d=r;score=candidate;goal=p;}
  }
  if(!goal&&nav.map!==5)break;
  if(nav.map===5){
   // A lethal swipe earlier in this same tick must not erase a group
   // crossing the waterline. Keep the last survivor for lure credit,
   // without giving the remaining walkers a new target after defeat.
   if(goal)lastSurvivor=goal;
   const moving=e.falling||e.vx||e.vy||e.vz;
   const status=drift(nav,e,stepSeconds,goal,onDeck);
   supported=status===onDeck;
   if(status===2){
    const killer=w.players.find(p=>p.id===e.lastOwner)||w.players.find(p=>p.id===e.target)||lastSurvivor;
    if(killer)finish(w,killer,e,false,true,nav);
    else e.hp=0;
    w.splashes.push({id:e.id,x:e.x,y:Math.min(e.y+1.8,seaHeight(nav,e.x,e.z)),z:e.z,at:w.time,kind:e.kind,yaw:e.yaw});
    if(w.splashes.length>24)w.splashes.shift();
    continue;
   }
   // Use the wire precision between simulation steps. A few micrometres
   // at a dock lip can change a landing or the next shooter's credit.
   if(moving||status===1||e.falling===3){
    e.x=Math.fround(e.x);e.y=Math.fround(e.y);e.z=Math.fround(e.z);
    e.vx=Math.fround(e.vx||0);e.vy=Math.fround(e.vy||0);e.vz=Math.fround(e.vz||0);
   }
   if(!goal)continue;
   if(status===1){
    interrupt(e);
    // A small-arms shove slides a planted foot without making the
    // actor airborne. Keep its warning, vulnerability and earned bonus.
    if(e.action>=10&&e.action<=13){
     // A real launch detaches the body from the opening. A bullet
     // nudge on supported feet keeps the same emergence clock.
     if(e.falling===1)e.action=e.actionAt=e.actionArg=0;
     e.progress=w.time;e.windup=e.stuck=0;continue;
    }
    if(e.falling===1||e.iceTicks>0){
     if(e.kind===6)guardReset(w);
     if(e.falling===1&&(e.action===2||e.action===3))signal(w,e,4,2.1);
     else if(!e.iceTicks)pauseSpecial(e);
    }else if(e.kind===6)guardAct(w,e,goal,distance(e,goal),nav,q.damage,(p,n)=>wound(w,p,e,n,combat),rate);
    else if(e.action)special(w,nav,e,goal,distance(e,goal),q,combat,rate);
    e.windup=e.stuck=0;e.progress=w.time;continue;
   }
   // The last gravity step can cross a storey. Test reach and choose
   // the closest survivor from the landing, before a trailing foot
   // on a broken lip can trigger the stranded-walker recovery.
   if(!supported&&nav.grid){
    d=score=Infinity;
    for(const p of alive)if(p.hp>0){
     const r=distance(p,e),candidate=specialTarget?specialTargetScore(nav,e,p,r,score):r;
     if(candidate<score){d=r;score=candidate;goal=p;}
    }
    lastSurvivor=goal;
   }
  }
  if(e.action===13&&windowStep(w,nav,e,rate))continue;
  const entering=e.action>=10&&e.action<=12;
  if(entering&&!(e.iceTicks>0)){
   stepStride(w,e,stepSeconds*rate);
   if(entryAction(w,nav,e,goal,alive,i,entrance))continue;
  }
  if(e.kind!==6&&w.wave>=6)guardTraffic(w,e,nav);
  if(e.iceTicks>0){
   e.progress=w.time;e.windup=0;
   if(e.kind===6)guardReset(w);
   continue;
  }
  const away=repel(w,e,nav,alive,goal);
  if(away){
   if(direct)e.meleeClock=.35;
   interrupt(e);
   if(e.kind===6)guardReset(w);
   if(e.action)signal(w,e,0);
   e.windup=0;e.progress=w.time;e.attackAt=w.time-(e.kind===2?1.2:.7);
   if(e.kind<=1&&!e.crawl)e.meleeClock=Math.fround(.35);
   const x=e.x-away.x,z=e.z-away.z,r=Math.hypot(x,z);
   const dx=r?x/r:1,dz=r?z/r:0;
   e.yaw=Math.fround(Math.atan2(-dx,-dz));
   const size=stepSeconds*zombiePace*Math.min(6,(4.2-r)*5);
   if(size>0)rush(nav,e,dx,dz,size);
   continue;
  }
  if(!entering)stepStride(w,e,stepSeconds*rate);
  if(w.carillon?.pulse&&bellPlant(w,e,goal))continue;
  if(e.kind===6){
   if(guardAct(w,e,goal,d,nav,q.damage,(p,n)=>wound(w,p,e,n,combat),rate)){
    e.progress=w.time;e.stuck=e.windup=0;continue;
   }
  }
  if(special(w,nav,e,goal,d,q,combat,rate,hand,strike)){e.progress=w.time;continue;}
  const radio=(w.paradePass&&paradeLure(w,e,d,nav))||lure(w,e,nav)||(w.wave>=7&&lineGoal(w,nav,goal,e,d));
  if(radio){
   const x=e.x,z=e.z,r=distance(e,radio);
   const pursued=(radio===w.gifts||radio===nav.paradeHead)&&!e.crawl?openPursuit(w,nav,e,radio,Math.hypot(e.x-radio.x,e.z-radio.z),0,stepSeconds,rate,supported):undefined;
   if(pursued===undefined&&r>.5&&nav.move(e,radio,e.speed*stepSeconds*rate,w.enemies,supported)){
    e.yaw=Math.fround(Math.atan2(x-e.x,z-e.z));
    e.x=Math.fround(e.x);e.y=Math.fround(e.y);e.z=Math.fround(e.z);
   }
   e.progress=w.time;e.stuck=e.windup=0;continue;
  }
  const ordinary=standard(e);
  const heavy=e.kind===2,reach=direct||e.crawl||e.kind>=3?1.21:heavy?1.65:1.36;
  if(w.deferred&&count===1&&w.deferred.length===1&&supported&&nav.map===5&&
     d>reach+.27&&e.target!==goal.id&&lastStride(w,nav,e,reach,w.deferred[0]))continue;
  if(nav.bloom?.caught.has(e)){e.progress=w.time;e.windup=0;continue;}
  // Two friends crossing paths should not cancel every swing. Finish
  // the telegraphed attack only while its survivor is still exposed
  // and within follow-through range. Never transfer it to a new target.
  let exposed;
  // At contact range teamMatch chooses an exposed survivor over a
  // closer one behind cover. Keep the original roster order on ties.
  if(direct&&alive.length>1&&Math.fround(d)<=Math.fround(reach)&&!(exposed=nav.clear(e,goal))){
   let best=Infinity;
   for(const p of alive){
    if(p===goal||p.hp<=0)continue;
    const r=distance(e,p);
    if(r<best&&Math.fround(r)<=Math.fround(reach)&&nav.clear(e,p)){
     best=d=r;goal=p;exposed=true;
    }
   }
  }
  if(e.windup&&e.target!==goal.id){
   const prior=alive.find(p=>p.id===e.target&&p.hp>0);
   if(prior){
    const r=distance(prior,e);
    if(ordinary){goal=prior;d=r;}
    else if(r<reach+.27&&nav.clear(e,prior)){goal=prior;d=r;exposed=true;}
   }
  }
  if(e.target!==goal.id){previous=0;e.target=goal.id;e.best=d;e.progress=w.time;e.windup=0;}
  // Taking the dry path around the pool can initially move a walker
  // farther from the survivor. Only use that path to measure progress.
  const guard=nav.map===5&&nav.poolGuard?.(goal,e,i);
  const stairs=!guard&&nav.map===5&&nav.grid&&stairAim(w,nav,e,goal);
  const turn=stairs||!guard&&nav.map===5&&nav.poolTurn?.(goal,e);
  const chaseDistance=guard?distance(e,guard):turn?distance(e,turn)+distance(turn,goal):d;
  if(chaseDistance<e.best-.35||(turn||guard)&&chaseDistance>e.best+3){e.best=chaseDistance;e.progress=w.time;}
  // A survivor can retreat at the same speed for a whole corridor.
  // An unobstructed stride is still a chase, even at a constant gap.
  if(!e.stuck&&age(w,e.progress)>10&&nav.routes&&!nav.routes.has(e))e.progress=w.time;
  // A motionless, screened walker retains its existing stuck clock
  // through room handover. Still probe a fresh route every 56 ticks.
  const blocked=Math.fround(e.stuck)>2.75?Math.round(e.stuck*20)%56===0:
   age(w,e.progress)>10&&d>2&&(!w.stranded||(w.frame+e.id)%8===0);
  let retryFloor=false;
  if(!blocked&&!supported&&e.falling!==3&&(w.frame+e.id)%8===0){
   supported=nav.supported(e);
   // A trailing foot can hold the dock while the centre ray misses.
   // Let a reachable swipe finish there. An unreachable survivor still
   // triggers recovery, and drift checks the real footing every step.
   retryFloor=!supported&&!(nav.map===5&&nav.grid&&
    (d<=reach||e.windup&&d<reach+.27)&&(exposed??=nav.clear(e,goal)));
  }
  if(blocked||retryFloor){
   const order=(i+count-w.frame%count)%count;
   if(!entrance.searched&&order<rank){rank=order;retry=e;target=goal;}
   continue;
  }
  // A wounded attacker must climb within reach before winding up.
  // Check again at impact in case the survivor moved to another tread.
  const swipeHeight=!e.crawl||Math.abs(goal.y-e.y)<.52;
  if(!ordinary&&e.windup){
   if(before(w.time,e.windup))continue;
   e.windup=0;
   if(d<reach+.27&&swipeHeight&&(exposed??=nav.clear(e,goal)))
    swipe(w,goal,e,q.damage,combat);
  }
  // A dry low seat can put the survivor's feet slightly above
  // a planted walker. Its arms can still reach the survivor's legs.
  const lip=nav.map===5&&!guard&&!e.crawl&&e.stuck>0&&goal.y>e.y&&goal.y-e.y<=.8&&
   Math.hypot(e.x-goal.x,e.z-goal.z)<=reach&&nav.supported(goal);
  const planar=ordinary?Math.hypot(e.x-goal.x,e.z-goal.z):0;
  if(ordinary){
   if(previous&&priorRate!==rate)noteRateChange(w,e,goal,previous,stepSeconds*priorRate);
   if(!lip&&!guard&&!turn){
    const x=e.x,z=e.z;
    const caught=openPursuit(w,nav,e,goal,planar,previous,stepSeconds,rate,supported);
    if(caught!==undefined){
     if(caught||e.windup)e.progress=w.time;
     e.stuck=caught||e.windup||x!==e.x||z!==e.z?0:increment(e.stuck,stepSeconds);
     if(melee(w,nav,e,goal,planar,caught,previous,stepSeconds,rate))
      swipe(w,goal,e,q.damage,combat);
     continue;
    }
   }
   e.pressing=0;
   if(e.kind===1)e.leadSide=undefined;
   const contact=touching(w,nav,e,goal,planar,lip);
   if(contact||e.windup){
    if(!e.windup)e.yaw=Math.fround(Math.atan2(e.x-goal.x,e.z-goal.z));
    // Keep the posted heading and the ordinary collision sweep through
    // the windup. A sideways dodge cannot turn an arm behind its owner.
    else if(!contact&&!guard)rush(nav,e,-Math.sin(e.yaw),-Math.cos(e.yaw),e.speed*stepSeconds*rate);
    // A supported low ledge already counts as contact with the legs.
    // Feed that contact to the source reach test as well as its impact.
    const range=lip&&contact?Math.min(planar,1.21):planar;
    if(melee(w,nav,e,goal,range,contact,previous,stepSeconds,rate))
     swipe(w,goal,e,q.damage,combat);
    e.progress=w.time;e.stuck=lip?stepSeconds:0;continue;
   }
  }else if(direct){
   // Preserve Aftershock's 3D cover and deck separation. No delayed
   // follow-through or extra .27 m of reach for these contact attacks.
   if(Math.fround(d)<=Math.fround(reach)&&(exposed??nav.clear(e,goal))){
    e.yaw=Math.fround(Math.atan2(e.x-goal.x,e.z-goal.z));e.progress=w.time;e.stuck=0;
    if(!(e.meleeClock>0)){
     e.attackAt=w.time;e.meleeClock=1.17;
     swipe(w,goal,e,q.damage,combat);
    }
    continue;
   }
  }else if((d<=reach||lip)&&swipeHeight&&(exposed??nav.clear(e,goal))){
   e.yaw=Math.fround(Math.atan2(e.x-goal.x,e.z-goal.z));e.progress=w.time;e.stuck=0;
   if(age(w,e.attackAt)>(heavy?1.55:1.05)){
    e.attackAt=w.time;e.windup=w.time+(heavy?.46:.24);
   }
   continue;
  }
  // At a dry lip face the swimmer without teleporting or reaching
  // across the pool. Resume ordinary pursuit as soon as they emerge.
  if(guard&&chaseDistance<.15&&supported){
   e.yaw=Math.fround(Math.atan2(e.x-goal.x,e.z-goal.z));
   e.best=999;e.progress=w.time;e.stuck=0;
   continue;
  }
  if(nav.grid)chipBarrier(w,nav,e,goal,strike);
  const x=e.x,z=e.z;
  // Drift can stop a trailing foot on a lip with the centre beyond
  // the deck. A route needs a supported start, but a single ordinary
  // step can still reach dry footing. Never do this during a fall.
  const edge=nav.map===5&&!supported&&e.falling!==1&&nav.grid&&nav.advance&&!nav.supported(e);
  const exit=exitAim(nav,e),aim=exit||guard||turn||goal,stride=(d>3.5&&nav.map===5?closeDistance(w,nav,e,d):e.speed)*stepSeconds*rate;
  const moved=edge?nav.advance(e,aim,Math.min(.19,stride),w.enemies,!e.falling):nav.move(e,aim,stride,exit?null:w.enemies,supported);
  if(edge&&moved)nav.routes?.delete(e);
  if(moved){
   e.yaw=Math.fround(Math.atan2(x-e.x,z-e.z));e.stuck=0;
   e.x=Math.fround(e.x);e.y=Math.fround(e.y);e.z=Math.fround(e.z);
  }
  else e.stuck=increment(e.stuck,stepSeconds);
  if(ordinary)melee(w,nav,e,goal,planar,false,previous,stepSeconds,rate);
 }
 if(!retry&&!entrance.searched)tailPressure(w,nav,alive);
 if(retry&&!entrance.searched){
  const e=retry,goal=target.hp>0?target:alive.find(p=>p.hp>0);
  if(!goal)return;
  if(stepDown(nav,e,goal,stepSeconds)||age(w,e.hitAt)<.8){
   nav.routes?.delete(e);
   e.best=999;e.progress=w.time;e.stuck=0;
   return;
  }
  recoverEntry(w,nav,e,goal,alive,strike);
 }
}
function deal(w,p,e,amount,head,impulse,nav,blast=false,leg=0,combat,strike){
 if(!(amount>0&&Number.isFinite(amount)&&e.hp>0))return false;
 if(e.kind===6&&(amount=guardDamage(w,e,amount))<=0)return false;
 if(e.kind===2&&(e.action===2||e.action===3)&&(blast||head===true&&e.action===2)){
  signal(w,e,4,2.1);
 }
 // Match the snapshot after each contact, including fractional tier
 // damage. A numerical remainder must not take another round to kill.
 if(w.gifts?.thorn&&e.kind!==6)amount=Math.max(e.hp,amount);
 const hp=Math.fround(e.hp-amount);
 e.hp=hp>.00025?hp:0;
 // Exact ties, including multiple guns fired at the step boundary,
 // must give the same ocean credit regardless of the hand order.
 // Only the winner crosses a checkpoint, never the within-step fraction.
 if(nav.map===5&&e.hp>0){
  const fraction=impulse?.fraction??1;
  if(e.hitAt!==w.time||fraction>e.hitFraction||fraction===e.hitFraction&&p.id>e.lastOwner){
   e.lastOwner=p.id;e.hitFraction=fraction;
  }
 }else e.lastOwner=p.id;
 e.hitAt=p.hitAt=w.time;e.helpers=(e.helpers||0)|p.mark;
 if(!e.crawl){
  if(e.kind<=1||e.kind===3||e.kind===4||e.kind===5)e.hurtMs=head?220:155;
  else if(e.kind===2&&head)e.hurtMs=110;
 }
 if(e.hp>0){
  if(leg&&!(e.action>=10)&&!e.crawl&&e.kind!==5&&e.kind!==6&&e.kind!==3){
   signal(w,e,0);
   e.crawl=leg<0?-1:1;e.attackAt=w.time-.45;if(e.kind===2)e.meleeClock=0;
   e.speed=Math.fround(Math.min(.99,e.speed*.41));
  }
  if(impulse){
   if(nav.map===5)knock(e,impulse);
   else if(!(e.action>=10)&&e.kind!==6&&nav.move){
    // Apply ground-safe knockback shove on Meridian & Sweet Hollow so every
    // shot, shotgun blast, katana slash, and rocket physically punches foes back.
    const mag=Math.hypot(impulse.x,impulse.z);
    if(mag>.25){
     const shove=Math.min(blast?.68:head?.44:.28,mag*(blast?.12:head?.16:.11));
     rush(nav,e,impulse.x/mag,impulse.z/mag,shove);
    }
   }
  }
  if(p.roundChain?.chainLead)p.roundChain.chainLead=0;
  creditWindfallHit(w,p,e);
  return false;
 }
 const result=finish(w,p,e,head,false,nav);
 if(e.kind===4)burst(w,e,p,nav,combat,strike);
 return result;
}
function finish(w,p,e,head,sea,nav){
 e.hp=0;p.kills++;p.killAt=w.time;rewardFinish(w,p,e,head,nav);
 finishChain(w,p);
 guardFinish(w,p,nav);
 if(e.kind===6)clearGuard(w);
 if(sea){p.oceanAt=w.time;p.oceanKills++;return true;}
 drop(w,p,e,nav);
 return true;
}
// The high three bits travel with the Use counter. A late Take must
// never pay for a new draw, and an interrupted revive must not buy gear.
// Zero is an older page without a contextual request.
export function shopChoice(w,p,nav,site=serviceNear(w,p,nav)){
 if(rescueTarget(w,p,nav))return 7;
 // A charging gun can finish before this guest's press reaches
 // the host. The visible countdown offers no new draw or upgrade.
 if(!site){
  const rack=wallChoice(nav,p,w);
  return rack||garageChoice(w,p,nav)||garageAmmoChoice(w,p,nav)||(vergeNear(w,p,nav)?29:supplyChoice(w,p,nav));
 }
 if(p.gear.cycle&&(site.kind==='vesper'||site.kind==='gale'))return 7;
 if(site.kind==='gale')return p.gear.post===2?2:p.gear.post?7:1;
 if(site.kind==='vesper')return 3;
 if(site.kind==='armor')return p.gear.armor?5:4;
 return site.kind==='ammo'?6:7;
}
const offers=['','gale','gale','vesper','armor','shell','ammo',''];
// Last Ride Out / windfalls.update: all current hands have moved, but
// no flight, field or new shot has scored yet. The first eligible hand
// gets the receipt and the effect applies to everyone in this step.
function collectWindfalls(w,active,nav,commit,hands){
 for(let i=w.pickups.length-1;i>=0;i--){
  const a=w.pickups[i];
  if(a.kind<4)continue;
  if(a.lift)moveLift(w,active[0]?.[0],a,nav);
  for(const [p,,placed] of active){
   if(!placed||p.hp<=0)continue;
   const landing=a.call?claimSite(w,p,a,nav):a;
   if(!take(w,p,landing,nav))continue;
   if(w.skip?.joined)skipArrived(w,p,a,nav);
   if(a.call)claimCall(w,p,a,nav,landing);
   else launchCourse(w,p,a,nav,hands);
   w.pickups.splice(i,1);commit?.();break;
  }
 }
}
function collect(w,p,nav,combat,commit,ammoOnly=false){
 for(let i=w.pickups.length-1;i>=0;i--){
  const a=w.pickups[i];
  if(a.kind>=4||ammoOnly&&a.kind!==1||!close(a,p,1.45,nav))continue;
  if(a.kind===1&&!combat.collectAmmo(p.gear))continue;
  if(a.kind===2&&p.hp>=p.maxHp)continue;
  if(a.kind===2)p.hp=Math.min(p.maxHp,p.hp+45);
  if(a.kind===3)income(p,150);
  w.pickups.splice(i,1);commit?.();
 }
}
function join(w,h,combat,ids,nav){
 let mark=1;
 while(w.players.some(p=>p.mark===mark))mark*=2;
 if(w.players.length>=10){
  // Keep a departed shooter's slot through the last impact. On a full
  // ship also let a fall in progress settle before recycling assist bits.
  // A long flight may hit several seconds after departure. Start the
  // bounded fall allowance from that last hit if it happened later.
  const index=w.players.findIndex(p=>!ids.has(p.id)&&!p.gear.flights&&!pendingGrenade(p)&&!w.recovered?.some(a=>a.owner===p.id)&&!w.deferred?.some(a=>a.owner===p.id)&&
   !w.players.some(q=>q.flightOwner===p.id)&&
   (age(w,Math.max(p.away,p.hitAt))>=7||!w.enemies.some(e=>
    ((e.lastOwner||e.target)===p.id||e.helpers&p.mark)&&
    (e.falling||e.vx||e.vy||e.vz||unsupported(nav,e)))));
  if(index<0)return null;
  mark=w.players[index].mark;
  remapLamps(w,mark);
  if(w.lastCall?.stage==='record'){
   w.lastCall.tried&=~mark;w.lastCall.hit&=~mark;
  }
  for(const e of w.enemies){
   e.helpers&=~mark;
   if(e.stasisMark&mark){
    e.stasisMark&=~mark;if(!e.stasisMark)e.stasisTicks=0;
   }
  }
  w.players.splice(index,1);
 }
 const p={id:h.id,mark,assists:0,oceanAt:-10,oceanKills:0,rescueAt:0,x:h.x,y:h.y,z:h.z,hp:100,maxHp:100,points:0,earned:0,teamPoints:0,kills:0,
  gear:combat.createGear(shotNumber(w.seed,h.id)),guardUntil:w.time+2.4,hitAt:-10,hurtAt:-10,killAt:-10,
  nextHeal:0,downUntil:0,revive:0,attacker:0,away:0,seat:0,edges:0,respawn:0};
 w.players.push(p);return p;
}
// Four independent edge counters survive a tap between host reads and
// can be acknowledged in the same snapshot as the resulting shot.
export function intent(p,h,sampleTick){
 const prior=p.seat===h.seat?p.edges:h.startEdges||0;
 const fieldKit=readFields(p,h);
 const tossAim=fieldKit&2&&(h.tossAim>>>27)===(16+(h.fields>>>4))?h.tossAim:0;
 const knife=knifeInput(p,h);
 // Reserve the latest hold for its own substep. If the same hand also
 // tapped earlier in this frame, acknowledge just that tap now. A blade
 // can then release between the two presses instead of charging through.
 const age=h.slot>>>4,delta=(h.edges-prior)&255;
 const two=delta===2&&p.seat===h.seat&&p.handAt>0&&h.stamp>p.handAt&&h.stamp-p.handAt<=14&&!h.stale;
 const beforeChange=sampleTick!==undefined&&age&&age<15&&sampleTick<h.stamp-age+1;
 // The first neutral row of a short gun tap can be the only row
 // received. Defer just that unacknowledged press to its own step.
 // Leave queued taps, blade releases and simultaneous actions alone.
 // Older peers stamp the release. Using it as the press can delay
 // a shot for a full step, so leave untagged neutral rows immediate.
 const short=beforeChange&&h.sight>0&&!(h.buttons&3)&&age>=2&&delta===1&&
  p.seat===h.seat&&!h.stale&&!((prior^h.edges)>>>8)&&p.gear?.['a'+p.gear.slot]>0;
 const early=short||beforeChange&&(h.buttons&1)&&(delta===1||two);
 // A slow writer may owe the last charging step before a release.
 // Only extend an existing charge on the same fresh, acknowledged hand.
 const charging=beforeChange&&!(h.buttons&1)&&!delta&&!h.stale&&p.seat===h.seat&&
  p.handAt>0&&h.stamp>=p.handAt&&h.stamp-p.handAt<=14&&p.gear?.charge>0;
 const edges=early?((h.edges&~255)|((h.edges-1)&255))>>>0:h.edges;
 const changed=prior^edges;
 // Two completed taps can fit inside a single 200 ms host frame. Only
 // count a pair from consecutive samples of the same seated camera.
 // A neutral heartbeat can precede the last sample by two room ticks.
 const pair=two&&!(h.buttons&1);
 if(h.stamp)p.handAt=Math.max(p.handAt||0,h.stamp);
 p.seat=h.seat;p.edges=edges;
 const fire=!early&&!!(h.buttons&1),pressed=!!(changed&255),usePressed=!!(changed&65280);
 // Only the local solo fast path can supply a newer or tapped sight.
 // Keep the current feet for all movement and for the obstruction guard.
 const ray=h.view||h;
 return {fieldKit,fieldEye:h.eye,tossAim,knife,service:h.service,fire:fire||pressed||!!charging,pressed,pair,use:!h.service&&(!!(h.buttons&2)||usePressed),usePressed,aim:!!(h.buttons&4),keep:!!(h.buttons&16),choice:h.buttons>>>5,
  reload:!!(changed&0xff0000),swap:!!(changed&0xff000000)&&!(h.slot&3),viewed:((h.slot>>2)&3)-1,
  slot:changed&0xff000000?(h.slot&3)-1:-1,ox:ray.x,oy:ray.y+ray.eye,oz:ray.z,dx:ray.dx,dy:ray.dy,dz:ray.dz};
}
// Reuse the physical contact when it still agrees with the journal.
// A target shielding that point can be killed by an earlier shot.
function locateBlast(shot){
 const {ctx,b,hit,dir,j,stride,length}=shot;
 const pick=contact(ctx,[b.x,b.y,b.z],dir,hit.distance+.00006,b.kind?.09:.043);
 // A moving sheet can replace the original glass at the same rounded
 // point. Resolve the checked pane before substituting today's surface.
 // A walker screening this ray is still rechecked on its death.
 if(shot.proof&&shot.clock&&!pick?.enemy&&!shot.blocked){
  const exact=contactTime(shot,shot.seal,shot.clock,true);
  if(exact){
   shot.elapsed=exact;
   if((pick?.mat===10||pick?.mat===47)&&Math.abs(pick.distance-hit.distance)<.00005)hit.mat=pick.mat;
   return;
  }
 }
 if(pick&&!(b.kind&&pick.enemy)&&Math.abs(pick.distance-hit.distance)<.00005){
  shot.hit=pick;
  shot.elapsed=j+stride*Math.min(1,pick.distance/length);
 }else if(pick&&pick.distance<hit.distance){
  if(pick.enemy)shot.occluder=pick.enemy;
  else if(!shot.proof)shot.blocked=true;
 }
}

export function advance(w,hands,nav,combat,strike,commit,taps,sampleTick,previousShot,posted=new Set()){
 if(!hands.length||w.phase==='lost')return;
 if(nav.soloPaused&&nav.solo&&hands.length===1&&w.players.length===1&&
    w.players[0].id===hands[0].id&&w.players[0].seat===hands[0].seat)return;
 if(w.players[0]?.bloomTicks&&bloomStep(w,hands,nav,commit))return;
 // Draw the opening runner and animate it on the deck. Let the writer
 // continue its normal heartbeats without spending the player's protection
 // or advancing the wave while the browser is still acquiring focus.
 if(nav.awaitingStart&&w.frame){
  const p=w.players[0],h=hands[0];
  if(w.frame===1&&w.wave===1&&w.players.length===1&&hands.length===1&&p.hp>0&&
     p.id===h.id&&p.seat===h.seat&&!h.buttons&&p.edges===h.edges)return;
  nav.awaitingStart=false;
 }
 w.time=++w.frame*stepSeconds;
 gateRoom(w,nav);boardRoom(w,nav,true);
 if(w.phase==='break')guardPause(w);
 for(const p of w.players)if(p.roundChain)chainStep(w,p);
 if(w.landing)nav.landing=w.landing;
 const ids=new Set(hands.map(h=>h.id)),active=[],assisted=new Map();
 w.pickups=w.pickups.filter(a=>before(w.time,a.until));
 const priorRate=slow(w);
 tickWindfalls(w,nav);if(w.pickups.length)checkDrops(w,nav);
 if(w.afterglow)stepLamps(w,nav);
 w.splashes=w.splashes.filter(a=>age(w,a.at)<1.8);
 if(nav.powerLights)tickPowerLights(w,nav);
 if(w.frame%40===0){
  const ready=w.stations.length===4&&(nav.validStations?nav.validStations(w.stations):w.stations.every(a=>nav.supported(a)));
  if(!ready){w.stations=stations(nav);w.landing=nav.landing;}
 }
 let lostSurvivor=false,downed=0;
 for(const p of w.players)if(!ids.has(p.id)&&!p.away){
  if(p.hp>0&&!p.flightOwner)lostSurvivor=true;
  remapLamps(w,p.mark);
  p.line=null;p.away=w.time;p.revive=0;p.knifeUntil=0;combat.cancelSwing(p.gear);
 }
 for(const h of hands){
  const p=w.players.find(a=>a.id===h.id)||join(w,h,combat,ids,nav);
  if(!p||p.flightOwner)continue;
  // An evicted shot is dated by its recoil. Restore only that spring
  // over missing hands, with the same rounding as uninterrupted fire.
  // It settles within 16 steps. Purchases and reloads remain paused.
  if(p.away&&(p.gear.kick||p.gear.recoil)){
   const g=p.gear,missed=w.frame-Math.round(p.away/stepSeconds);
   for(let i=0;i<Math.min(16,missed)&&(g.kick||g.recoil);i++){
    combat.spring(g,stepSeconds);
    g.kick=Math.fround(g.kick);g.recoil=Math.fround(g.recoil);
   }
  }
  // A blade follows the original hand. A new landing must not finish
  // its swing or release a charge against a different target.
  if(p.away||p.seat&&p.seat!==h.seat){p.knifeUntil=0;combat.cancelSwing(p.gear);}
  p.away=0;
  // Coordinates, sights and taps all describe the same placement.
  // Keep advancing timers and flights, but never fire or buy from the
  // rescue point using a sample still aimed at the previous deck.
  const placed=(h.respawn||0)===p.respawn;
  noteGoal(p,w.frame);
  const gliding=placed&&p.hp>0&&p.gear.edgeMaskHi&&!tideFeet(p,h);
  const reply=placed&&!gliding&&w.lastCall?.stage==='record'&&callLeap(w,p,h,nav);
  if(p.hp>0&&placed&&!gliding){
   if(w.wave>=6)guardSample(w,p,h,nav);
   if(!h.stale&&(Math.abs(h.x-p.x)+Math.abs(h.y-p.y)+Math.abs(h.z-p.z)>.0025||h.buttons&2))
    p.movedUntil=Math.fround(w.time+5);
   if(nav.map===5)sprint(w,p,h);
   if(Math.abs(h.x-p.x)>3||Math.abs(h.z-p.z)>3||!gateStops(nav,p.x,p.y,p.z,h.x,h.y,h.z)){
    p.x=h.x;p.y=h.y;p.z=h.z;
   }
   if(!h.stale){p.dropX=h.dx;p.dropZ=h.dz;}
   if(p.vergeOrder>=15)vergeWalk(w,p,nav);
  }
  if(!p.hp){
   downed|=p.mark;
   if(placed&&before(w.time,p.downUntil))crawl(p,h,nav);
  }
  const input=placed?intent(p,h,sampleTick):{};
  if(h.stale||h.unconfirmed)input.stale=true;
  // A delayed crew can still submit a numbered service edge on a
  // verified advancing stream. Do not revive a stale hold or board.
  if(h.stale&&h.fieldStream&&!h.unconfirmed&&input.service)input.delayedService=true;
  if(reply)input.callLeap=true;
  if(gliding){
   // Retain the donor's buffered sword tap but discard the old sight.
   // The next stroke still needs the real landing and a fresh ray.
   const g=p.gear;
   if(input.knife&&g['g'+g.slot]===12&&!g.locked&&!g.draw&&!g.cycle)g.locked=2;
   input.use=input.usePressed=input.swap=input.knife=input.fieldKit=false;
   input.slot=-1;
  }
  // Pre-power knock and live receiver are different actions at Line 4.
  if(input.usePressed&&input.choice===2&&!input.keep&&input.viewed===-1){
   input.knock=h.aid>2?h.aid:0;
   if(h.stale||h.unconfirmed||!!input.knock===!!w.powerOn)input.usePressed=false;
  }
  // A pending power tap cannot become a finale vote once another
  // survivor turns the supply on. Preserve the ordinary rescue hold.
  if(input.usePressed&&input.choice===7&&!input.keep&&input.viewed===-1){
   input.powerRequest=h.aid>2?h.aid:0;
   if(h.stale&&!(h.fieldStream&&input.powerRequest)||h.unconfirmed||w.powerOn&&input.powerRequest)input.usePressed=false;
  }
  // Afterglow is the no-slot, unmodified zero with a tagged edge.
  // A stale request must not fall into the legacy zero-price selector.
  if(input.usePressed&&input.choice===0&&!input.keep&&input.viewed===-1){
   if(h.aid>2)input.lampRequest=h.aid;
   if(h.stale||h.unconfirmed)input.usePressed=false;
  }
  if(input.choice===4&&!input.keep&&input.viewed===-1&&h.aid>2){
   input.use=false;
   if(input.usePressed&&!h.stale&&!h.unconfirmed)input.paradeTag=h.aid;
  }
  active.push([p,input,placed&&!gliding&&!h.unconfirmed]);
 }
 if(w.pinwheel?.points)stepCourse(w,nav,hands,commit);
 if(w.pickups.length)collectWindfalls(w,active,nav,commit,hands);
 // The old shot may land immediately before the next trigger. Keep
 // its key reserved after the flight slot itself has been cleared.
 function post(e){
  const glass=this?.glass&&(nav.map===2||nav.map===101);
  // Only a detonation sets the victim count, including zero. A runner
  // can have been inside the radius at the last surviving checkpoint
  // but outside it at contact. Keep that miss through an election.
  if(glass||this?.victims!==undefined&&w.enemies.length)protect(w,e,this,glass);
  if(e.tool===70||e.tool===71)posted.add(2*(e.seed>>>0)+(e.tool===71?1:0));
  if(nav.map===5&&this?.glass&&this.victims&&e.tool===70&&e.mat>=3&&e.shield)
   e.shield.clock=contactSeal(e.shield.seal,this.blastAt,this.survivors);
  if(e.tool===71)breakFrames(w,nav,e);
  strike(e);
 }
 const context=(p,credit=p.flightOwner?w.players.find(q=>q.id===p.flightOwner):undefined)=>({
   stationWorld:w,
   tideNav:nav,time:w.time,wave:w.wave,seed:w.seed,enemies:w.enemies,players:w.players,survivors:active.length,flightsAdvanced:true,credit,
   shipHits:nav.ship?.()?.hits?.length||0,cuts:nav.cuts?.()||0,
   hasLoose:nav.hasLoose?.(),clearBand:nav.clearBand?(...args)=>nav.clearBand(...args):undefined,
   trace:(...args)=>nav.trace(...args),damage(e,n,head,blast,leg,impulse){
    if(blast&&nav.map===5)this.blastAt=impulse?.fraction;
    return deal(w,credit||p,e,n,head,impulse,nav,blast,leg,combat,strike&&post);
   },
   strike:strike&&post,posted,
   emit:event=>{
    // Keep the launch confirmation even if a crowded volley evicts
    // this cue before the writer publishes its next snapshot.
    if(event.kind===101&&(event.weapon===2||event.weapon===11||event.weapon===15))commit?.('launch');
    w.events.push({...event,seq:++w.event,at:w.time});if(w.events.length>32)w.events.shift();
   }});
 // Resolve earlier launches together before this step's fire. A
 // departure must not move a shot ahead of another player's round.
 // Only active survivors run weapon timers and actions below.
 if(w.deferred){
  for(let i=w.deferred.length-1;i>=0;i--){
   const h=w.deferred[i];
   if(h.frame>w.frame||h.code===8192)continue;
   w.deferred.splice(i,1);
   const shot=dueBlast(w,h,nav.map);
   if(shot)(w.recovered??=[]).push(shot);
   commit?.('receipt');
  }
  if(!w.deferred.length)w.deferred=null;
 }
 if(w.recovered){
  // The old writer already posted these impacts. Resolve the missing
  // health and impulse once, before any new input, in contact order.
  // No new flash or sound for a blast from an expired writer.
  const shots=w.recovered;
  w.recovered=null;
  for(let i=shots.length-1;i>=0;i--){
   const h=shots[i].held;
   if(!h)continue;
   shots.splice(i,1);
   (w.deferred??=[]).push(h);
   commit?.('receipt');
  }
  // Sweep before ordering, just as for live shots. Both ends of the
  // logged leg are rounded, enough to break an otherwise exact tie.
  for(const shot of shots){
   const p=w.players.find(q=>q.id===shot.owner);
   if(!p)continue;
   shot.p=p;shot.ctx=context(p);
   shot.ctx.emit=()=>{};
   if(shot.proof){
    shot.ctx.verifiedBlast=true;
    shot.ctx.victims=shot.proof&0xffffff;
    shot.ctx.direct=(shot.proof>>>24)&31;
   }
   locateBlast(shot);
  }
  advanceCrewFlights(w.players,context,stepSeconds,shots,shot=>{
   if(!shot.ctx)return;
   const {p,ctx,b,hit,dir,elapsed,blocked}=shot;
   if(b.kind){
    const surface=hit.mat!==undefined?hit:{...hit,map:nav.map,mat:shot.proof&townGlass?10:undefined};
    // A confirmed Comet can land several steps after the saved pose.
    // Its motor advances three ticks per step. Start the next cut's
    // cooldown on the contact frame, even if the room paused meanwhile.
    recoverImpact(p,(w.frame+shot.j/3)*stepSeconds,surface,shot.crew||ctx.survivors);
   }
   if(!blocked&&w.enemies.length)recoverBlast(ctx,p,b,hit,dir,Math.min(1,elapsed/3));
  },locateBlast);
 }else advanceCrewFlights(w.players,context,stepSeconds);
 tickFields(w,context,commit);
 for(let i=w.players.length-1;i>=0;i--){
  const p=w.players[i];
  if(p.flightOwner&&!p.gear.flights&&!pendingGrenade(p))w.players.splice(i,1);
 }
 // Even if the entire crew changes at once, the old rounds above must
 // keep moving to release the bounded slots for the waiting players.
 if(!active.length){
  // The last blast may have locked every slot until its victims land.
  // Continue gravity without choosing targets or spawning a new wave.
  if(nav.map===5&&w.phase==='playing'&&w.enemies.length){
   w.enemies=tideLiving(w);
   hunt(w,nav,[],null,combat,false);
   w.enemies=tideLiving(w);
   if(!w.left&&!w.enemies.length)endWave(w,nav,combat);
  }
  return;
 }
 if(lostSurvivor&&!nav.solo)rescueDeparture(w,active,nav,combat,commit);
 if(!w.total)startWave(w,active.length);
 if(nav.solo)rainStep(w,active[0][0],nav,commit);
 if(nav.solo&&w.cuts===3)stepWash(w,active[0][0],nav,hands[0]);
 const alive=[];
 let reserves;
 for(const [p,input] of active){
  const ctx=context(p);
  if(p.beatThrough)beatStep(w,p,nav);
  if(p.hp<=0){
   combat.stepCombat(ctx,p,{},stepSeconds);
   continue;
  }
  if(!input.knife&&!before(w.time,p.knifeUntil||0)&&!claim(w,p,input,nav,assisted)&&input.usePressed){
   const balance=p.points;
   const site=serviceNear(w,p,nav),choice=shopChoice(w,p,nav,site);
   const offer=serviceOffer(w,p,site,choice);
   const field=fieldRequest(input);
   // A Use edge and a later selection can reach the host together.
   // Never trade or upgrade the gun that replaced the displayed one.
   const slot=p.gear.slot;
   const changing=input.swap||input.slot>=0&&input.slot!==slot||input.viewed>=0&&input.viewed!==slot;
   if(input.service||offer&&(input.service!==undefined||input.stale)){
    // An addressed edge cannot become a board, revive, a different shop
    // or a dearer offer after movement, handoff or destruction. All normal
    // price, power and active-inventory checks still run in sale().
    const freeOnly=input.keep&&input.choice===2&&input.viewed===-1;
    const action=(input.keep?16:0)|(input.choice<<5);
    if(offer&&(!input.stale||input.delayedService)&&!changing&&
       (freeOnly?choice===1:input.choice===choice&&input.viewed===slot&&(!input.keep||choice===2))&&
       input.service===serviceRequest(offer,p.edges,action)&&
       sale(w,ctx,p,input,choice,offers[choice],combat))commit?.();
   }else if(input.lampRequest){
    if(choice===7&&!fieldChoice(w,p,nav)&&useLamp(w,p,nav,input,ctx))commit?.();
   }else if(field){
    // A stale field request may never buy anything at the new position.
    if(choice===7&&(usePower(w,p,nav,input)||!input.powerRequest&&useField(w,p,nav,input,ctx)))commit?.();
   }else if(choice===7&&nav.solo&&input.viewed>=0){
    // A single Use edge belongs to at most one nearby activity.
    if(!useRain(w,p,nav,input,commit))joinStand(w,p,nav,input);
   }else if(choice>8&&choice<24){
    if(wallSale(choice,input,ctx,p,combat))commit?.();
   }else{
    // Modified zero is a one-magazine request. Never let a late press
    // turn into a perk or a weapon transfer at a different terminal.
    // A garage action is marked by the otherwise unused slot code.
    // Require the writer to be at this station, on this offer and slot.
    // Keep + 6 without a viewed slot is a garage crate. A stale
    // crate press must never buy Gum, even after a room handoff.
    if(input.keep&&input.viewed===-1&&input.choice===6){
     if(choice===30&&!before(w.time,p.knifeUntil)&&garageAmmoSale(w,p,ctx))commit?.();
    }else if(input.keep&&input.viewed===-1&&input.choice===5){
     if(choice===29&&!before(w.time,p.knifeUntil)&&buyVerge(w,p,nav))commit?.();
    }else if(input.keep&&input.viewed===-1&&(input.choice===0||input.choice===1||input.choice===3||input.choice===4)){
     if(choice>=24&&input.choice===(choice&7)&&!changing&&garageSale(w,ctx,p,choice,combat))commit?.();
    }else if(!input.keep&&input.choice===5&&input.viewed===-1){
     if(choice===5&&buyBeat(w,ctx,p,nav))commit?.();
    }else if(input.keep&&input.choice===2&&input.viewed===-1){
     // A free-only roll cannot purchase a tier, a new spin or another service.
     if(choice===1&&!changing&&!before(w.time,p.knifeUntil)&&sale(w,ctx,p,input,choice,'gale',combat))commit?.();
    }else if(input.keep&&input.choice===0){
     if(choice===8&&!changing&&!input.reload&&input.viewed===slot&&supplySale(w,p,ctx))commit?.();
    }else if(input.keep&&input.choice===7&&(choice===4||choice===5)){
     if(!before(w.time,p.knifeUntil)&&w.phase==='break'&&p.hp<p.maxHp&&p.points>=150){
      p.hp=p.maxHp;p.points-=150;
      ctx.emit({kind:113,owner:p.id,weapon:p.gear['g'+slot],tier:p.gear['t'+slot],x:p.x,y:p.y,z:p.z,mat:150});
      commit?.();
     }
    }else if(offers[choice]&&!before(w.time,p.knifeUntil)&&!(choice<=3&&changing)&&
       (!input.choice||choice===input.choice)&&(!input.keep||choice===2||choice===6)){
     if(sale(w,ctx,p,input,choice,offers[choice],combat))commit?.();
    }
   }
   input.spent=p.points<balance;
   if(w.wave===1&&(input.spent||p.gear.post))paidFirst(w,p);
  }
  input.shopping=p.gear.post===1||p.gear.cycle>0;
  if(input.fieldKit)useFields(w,ctx,p,input,commit);
  // A press and release can arrive together while a slow writer owes
  // several steps. Use the first legal substep on this same sight only.
  // Never carry a trigger across a frame, relocation or weapon action.
  const g=p.gear,pending=taps?.get(p);
  if(pending){
   taps.delete(p);
   if(input.ox!==undefined)input.pressed=input.fire=true;
  }
  if(vergeLighting(p))input.fire=input.pressed=false;
  const count=pending||(input.pair?2:1);
  const retry=taps&&input.pressed&&(count===2||g.cooldown>stepSeconds)&&g['a'+g.slot]>0&&
   !g.reload&&!g.cycle&&!input.reload&&!input.swap&&input.slot<0&&!input.use;
  const serial=g.serial;
  if(previousShot&&!pending&&input.pressed&&!input.pair)ctx.previousShot=previousShot;
  combat.stepCombat(ctx,p,input,stepSeconds,true);
  if(retry&&g.cooldown>0&&g['a'+g.slot]>0){
   const left=count-Number(g.serial!==serial);
   if(left)taps.set(p,left);
  }
  if(nav.solo&&hands.length===1)stepPaper(w,p,hands[0],nav,commit);
  const ceiling=p.maxHp||100;
  if(p.hp<ceiling&&age(w,p.hurtAt)>=3.5&&!before(w.time,p.nextHeal)){
   p.hp=Math.min(ceiling,p.hp+6);p.nextHeal=w.time+.3;
  }
  if(w.pickups.length)collect(w,p,nav,combat,commit);
  // A later shooter can drop ammo on an empty teammate this step.
  // Preserve first claim on existing items and check only leftover
  // ammo before the emergency sidearm forces a change of weapon.
  if(g.emptyDelay&&active.length>1)(reserves??=[]).push({p,ctx});
  else combat.finishReserve(ctx,p,stepSeconds);
 }
 if(reserves)for(const {p,ctx} of reserves){
  if(w.pickups.length)collect(w,p,nav,combat,commit,true);
  combat.finishReserve(ctx,p,stepSeconds);
 }
 if(nav.breach&&w.boards)repairBoards(w,nav,active,commit,p=>shopChoice(w,p,nav)!==7||!!rescueTarget(w,p,nav,true));
 if(w.lastCall)tickLastCall(w,nav,active,hands,commit);
 if(w.skip||nav.solo&&w.lastCall)
  tickSkip(w,nav,hands[0],w.lastCall?.stage==='tape'?callSite(w,nav):null,commit);
 // If every survivor has been cut off, choose one new rally point for
 // the whole group. Check the anchors once, even for a ten-person crew.
 // An old stranded clock can outlive the blockage after a blast or
 // a rejoin. Leave failed ordinary arrivals on their own retry timer.
 if(w.stranded&&(!w.left||w.enemies.length>=plan(w.wave,active.length).cap)&&
    w.enemies.some(e=>e.hp>0&&age(w,e.progress)<1))w.stranded=0;
 const trapped=w.stranded&&age(w,w.stranded)>=3;
 let searched=false,relocated=false;
 for(const [p] of active){
  // Commit together after every hand has been read, before any new bite.
  rescueStep(w,p,assisted.get(p),commit);
  if(p.hp<=0)continue;
  // Both a helper and a departing teammate can trigger a rise this tick.
  // Grant once at that transition. Stale hands cannot renew the deadline.
  if(downed&p.mark)p.guardUntil=Math.max(p.guardUntil,w.time+crewReviveGuard);
  if(w.frame%10===0){
   // Wet feet are expected in the pool. Preserve the separate rescue
   // for crews genuinely cut off from every surviving approach.
   if(trapped||!nav.supported(p)&&!nav.inPool?.(p)){
    if(!p.rescueAt)p.rescueAt=w.time+(trapped?5:8);
    if(!before(w.time,p.rescueAt)){
     const occupied=w.players.filter(q=>q!==p&&!q.away);
     let escape=null;
     if(trapped&&!searched&&nav.escape){
      searched=true;
      escape=nav.escape(p,occupied,w.enemies);
      if(escape){
       w.stations=stations(nav);w.landing=nav.landing;relocated=true;
      }else if(age(w,w.stranded)>=16&&noPursuit(w)){
       // Repeated searches found neither an approach nor an alternate
       // landing. Offer a fresh map instead of looping an empty wave.
       w.phase='lost';w.cutOff=1;w.lostAt=w.time;return;
      }
     }
     const at=escape||nav.rescue(p,occupied,w.enemies);
     if(!at){p.hp=0;p.downUntil=0;continue;}
     combat.cancelSwing(p.gear);p.knifeUntil=0;
     p.x=at.x;p.y=at.y;p.z=at.z;p.respawn++;p.guardUntil=Math.max(p.guardUntil,w.time+2);p.rescueAt=0;commit?.();
     if(!trapped||relocated)w.stranded=0;
    }
   }else p.rescueAt=0;
  }
  alive.push(p);
 }
 w.enemies=tideLiving(w);
 let primed=false;
 if(w.phase==='break'){
  tally(w,nav,hands);
  if(!before(w.time,w.nextWave)){
   for(const [p] of active)if(!p.hp&&p.downUntil&&!before(w.time,p.downUntil)){
    const occupied=w.players.filter(q=>q!==p&&!q.away&&q.hp>0);
    const at=nav.start(w.players.indexOf(p),occupied)||nav.rescue(p,occupied);
    if(!at)continue;
    combat.cancelSwing(p.gear);p.knifeUntil=0;
    p.x=at.x;p.y=at.y;p.z=at.z;p.hp=100;p.guardUntil=w.time+3;
    p.downUntil=p.revive=p.rescuer=p.rescueAt=0;p.respawn++;alive.push(p);commit?.();
   }
   startWave(w,active.length);primed=w.gifts?.snap===300;
  }
 }
 if(w.parade)paradeStep(w,nav,active,hands,commit);
 // When the last upright survivor disconnects, downed teammates still
 // submit hands. Settle this tick's ocean crossings before saving defeat.
 if(w.phase==='playing'&&(alive.length||nav.map===5)){
  if(w.wave>=5)tickLines(w,nav,hands,(p,n)=>{
   wound(w,p,{id:0},n,combat);
   if(!p.hp){const i=alive.indexOf(p);if(i>=0)alive.splice(i,1);}
  });
  const q=alive.length&&plan(w.wave,active.length);
  if(q&&w.left&&!w.stranded&&before(w.time-stepSeconds,w.spawnAt)){
   const tempo=slow(w);
   const rate=pursuitRate(w,nav,alive,clockRate(w,alive,tempo<1))*tempo*(w.wave>=12?arrivalPressure(w,alive[0]):1);
   if(rate!==1)w.spawnAt=Math.fround(w.spawnAt+(1-rate)*stepSeconds);
  }
  let arrival=false;
  if(q&&w.left&&w.enemies.length<q.cap&&!before(w.time,w.spawnAt)){
   const size=arrivalSize(w,q.cap,nav.awaitingStart);
   if(w.enemies.length+size<=q.cap){
    arrival=true;
    const group=w.wave===5&&size>1&&!w.packSplit&&w.total-w.left>=6&&w.left>2?{size}:null;
    for(let i=0;i<size;i++){
     addEnemy(w,nav,alive,q,active,group,i);
     // Damaged terrain can invalidate one member. Keep their slot
     // pending and use the normal retry instead of spawning in air.
     if(w.stranded)break;
    }
   }
  }
  if(primed)primeSnap(w,nav);
  if(nav.bloom&&alive.length)openLane(w,alive[0],nav);
  if((w.wave%10===8||w.wave>=12)&&(nav.solo||w.carillon))tickBells(w,nav,active,wound,combat);
  hunt(w,nav,alive,q,combat,arrival,strike,priorRate,nav.solo?active[0]?.[1]:null);
  crushZombies(w,nav,alive,(p,e)=>{
   e.hp=0;p.kills++;p.killAt=w.time;
   finishChain(w,p);guardFinish(w,p,nav);
   if(e.kind===6)clearGuard(w);
   drop(w,p,e,nav);
  });
  w.enemies=tideLiving(w);
 }
 if(!alive.some(p=>p.hp>0)){
  clearLines(w);
  if(w.carillon)w.carillon=null;
  if(lastChance(w,nav,active,combat,commit))return;
  w.phase='lost';w.lostAt=w.time;return;
 }
 if(nav.solo||nav.lastStandSite)advanceStand(w,nav,active,placeFoe);
 if(w.phase==='playing'&&!w.left&&!w.enemies.length)endWave(w,nav,combat);
 finaleStep(w,nav,active,hands,commit);
}
function endWave(w,nav,combat){
  if(w.packSplit)delete w.packSplit;
  clearLines(w);
  if(w.carillon)w.carillon=null;
  w.phase='break';w.nextWave=w.time+breakLength(w,nav);w.stranded=0;
  for(const p of w.players){
   if(p.flightOwner)continue;
   if(!p.away)wavePay(w,p);
  }
  w.wave++;
  if(nav.solo&&w.wave>=12)paradeClear(w,nav);
}
