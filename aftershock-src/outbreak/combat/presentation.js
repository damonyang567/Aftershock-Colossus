import {showVerge} from '../camera/vergePose.js';
import {rocketLead} from './rocketLead.js';
import {listenPost,clearPostCall} from '../gale.js';
import {clearPulses,pulseStart,pulseOrigin,pulseLead,pulseEnd,drawPulses} from '../../phaseJet.js';
import {plasmaImpact,plasmaTracer,vesperSurge} from './plasmaRadiance.js';
import {showLineDial} from '../visual/lineDial.js';
import {showEquipment} from '../visual/fieldGear.js';
import {fieldFrame,fieldHeard} from '../visual/fieldEcho.js';
// Called from the active Zombies display only. Worker blast events and the
// normal launcher's ignition still drive Aftershock lighting and destruction.
import {encounterVoices} from '../encounterVoices.js';
import {state as s} from '../../state.js';
import {weapon,stats} from './arsenal.js';
import {chip,spray,drawTrails,clearTrails,shotLines,nextLine} from './trails.js';
import {alternatingAmmo} from './airshot.js';
import {resolveGuestFire,clearGuestFire,guestHeard} from './instant.js';
import {forecastLine} from './trails.js';
import {muzzleOffset} from '../camera/rig.js';
import {projectile,ignitionCode,ignitionDirection,matchesLaunch} from './flight.js';
import {contact,scaleOf} from './contacts.js';
import {thrust} from '../../solid/rocket.js';
import {presentWeapon,hideWeapon} from './view.js';
import {combatSound,stopCombatSound,syncCombatSound} from './sound.js';
import {heardKnife} from './guestKnife.js';
import {resolveTide} from './guestTide.js';
import {aimStep,spring} from './index.js';

const cues={108:'draw',110:'take',112:'dry',113:'buy'};
const trails=new Map(), rounds=[], bolts=[], recoil={kick:0,recoil:0};
const forecasts=[];
let clickAt=-10,shotAt=-10,held=-1,alive=false,roundSeed=-1,phase='',lastFrame=-1,seenTime=-1;
let recoilFrame=0,recoilAge=0,second=null;
let warnAt=0,repeatAt=0,lastThreat=0;
const screened=new Set();
let reloadLeft=0,rollLeft=0,cycleLeft=0;
let magazine=null,reel=null,charge=null,returnNote=null;
let postView=null,lowerLeft=2.8,offer=null;
let lastPlayer=0,lastPlacement=0,lastSerial=0,lastAmmo=0,lastTier=0,lastEvent=0;
let focus=0,focusLens=null,heldAim=0,raiseUntil=0,raised=-1;
let priorSeat=0,priorSlot=0,priorEdges=0,priorCharge=0,priorCooldown=0,priorReload=0,priorReserve=0,priorCycle=0;
const priorGuns=[0,0,0],priorTiers=[0,0,0],priorAmmo=[0,0,0];

let bladeHit=null,tossPose=null;
function throwAt(snapshot,player){
  const early=s.zFieldEcho?.toss;
  if (me?.reduceMotion || !(player.fieldY&16384)) tossPose=null;
  if (me?.reduceMotion) return;
  if (early) return early.show?early.at:undefined;
  if (!(player.fieldY&16384)) return;
  const ticks=240-(player.fields>>>8&255),born=(snapshot.frame||0)-ticks;
  if (!tossPose || tossPose.born!==born || tossPose.id!==player.id || tossPose.life!==player.respawn)
    tossPose={born,id:player.id,life:player.respawn,at:time.now-ticks*.05};
  return tossPose.at;
}
function reset() {
  bladeHit=tossPose=null;
  s.zDischarge=second=null;
  s.zContact=null;
  if (focusLens) s.zoom=0;
  focusLens=null;focus=heldAim=raiseUntil=0;raised=-1;
  priorSeat=priorSlot=priorEdges=priorCharge=priorCooldown=priorReload=priorReserve=priorCycle=0;
  clearPostCall();
  hideWeapon();
  stopCombatSound();
  clearPulses();clearTrails();trails.clear();forecasts.length=0;rounds.length=0;bolts.length=0;s.outbreakRounds=null;
  s.ignition=clickAt=shotAt=-10;held=-1;alive=false;roundSeed=-1;phase='';lastFrame=seenTime=-1;
  warnAt=repeatAt=lastThreat=0;
  screened.clear();
  recoilFrame=recoilAge=0;
  recoil.kick=recoil.recoil=0;
  reloadLeft=rollLeft=cycleLeft=0;
  magazine=reel=charge=returnNote=null;
  postView=offer=null;lowerLeft=2.8;
  lastPlayer=lastPlacement=lastSerial=lastAmmo=lastTier=lastEvent=0;
}
// A suspended device may miss the start. Retry only on fresh snapshots,
// without asking the browser to resume again. A zero timer cancels it.
function timedBeat(left,previous,cue,gun,tier,fresh,score) {
  if (!left || left<=previous+.00001) return left;
  const waiting=previous===-1;
  if (waiting && !fresh) return previous;
  return combatSound(s,cue,gun,tier,null,left,!waiting,false,score)===false?-1:left;
}

function retryBeats() {
  if (reloadLeft>0) reloadLeft=-1;
  if (rollLeft>0) rollLeft=-1;
  if (cycleLeft>0) cycleLeft=-1;
}

// A device can be interrupted on the exact bank that confirms a prize.
// Retry only a still-owned reward, on fresh banks within both clocks.
function confirm(score,cue,now,fresh) {
  if (score.wall!==undefined && (time.now-score.wall>.25001 || now-score.at>.25001)) return null;
  if (!fresh) return score;
  if (combatSound(s,cue,score.gun,score.tier,null,null,false)!==false) return null;
  score.wall??=time.now;score.at??=now;
  return score;
}

// Only the local owner hears Gale's final three ticks. Use confirmed
// timer crossings so a stalled display cannot sell or close a prize.
function offerAudio(q,p,w) {
  const g=p?.gear;
  if (!w || s.hidden || !s.sound || s.loading || s.syncing || s.zExit ||
      (q.localId??p.id)!==p.id) {offer=null;return;}
  if (offer && (offer.owner!==p.id || offer.seat!==p.seat || offer.seed!==g.seed)) offer=null;
  let left=0;
  if (g.post===2) {
    left=Math.ceil(g.postTime);
    if (!offer || offer.prize!==g.prize) {
      offer={owner:p.id,seat:p.seat,seed:g.seed,prize:g.prize,left};
      return;
    }
    if (left>=offer.left) return;
    offer.left=left;
    if (left<1 || left>3 || left-g.postTime>.25001) return;
  } else {
    const prior=offer;
    offer=null;
    if (g.post!==3 || !prior || g.declined!==prior.prize || g.postTime<.22999) return;
  }
  // A delayed bank can carry a new timer for an already retired
  // cue. Date the crossing itself, including the .48 s close.
  const age=Math.round(((left||.48)-g.postTime)*20);
  if (q.frame-age<q.eventFloor) return;
  const site=q.stations?.find(a=>a.kind==='gale');
  if (site && Math.hypot(p.x-site.x,p.y-site.y,p.z-site.z)<18)
    combatSound(s,left?'tick':'expire',null,0,null,null,false,false,offer);
}

// A phase can outlive its event in the shared ring. Keep the score through
// a downed player's frozen timer, but never transfer it to another seat.
function timedAudio(q,p,w,shared) {
  const g=p?.gear,fresh=q.time!==seenTime,expired=shared && q.frame<q.eventFloor;
  if (!shared || !g || p.away || q.phase==='lost' || !s.sound || s.loading || s.syncing) {
    magazine=reel=charge=returnNote=null;
  } else {
    if (magazine && (!g.reload || p.id!==magazine.owner || g.slot!==magazine.slot ||
        g['g'+g.slot]!==magazine.gun || g['t'+g.slot]!==magazine.tier ||
        g.serial!==magazine.serial || g.reload>magazine.left+.00001)) magazine=null;
    if (reel && (p.id!==reel.owner || g.seed!==reel.seed || g.prize!==reel.gun)) reel=null;
    if (charge && (p.id!==charge.owner || g['g'+charge.slot]!==charge.gun)) charge=null;
    if (reel && g.post!==1) {
      // A delayed guest can first see the prize after its reveal
      // has expired from the event ring. Date it from the offer clock.
      const stale=q.frame-Math.round((10-g.postTime)*20)<q.eventFloor;
      reel=w && g.post===2 && !stale?confirm(reel,'reveal',q.time,fresh):null;
    }
    // A second paid print can begin between two guest snapshots. The
    // prior tier proves its return even without a visible idle frame.
    if (charge && g['t'+charge.slot]===charge.tier) {
      returnNote=charge;charge=null;
    }
    if (!g.cycle) charge=null;
    if (returnNote) {
      const r=returnNote;
      returnNote=w && !expired && p.id===r.owner && g['g'+r.slot]===r.gun && g['t'+r.slot]===r.tier
        ?confirm(r,'return',q.time,fresh):null;
    }
    if (w && g.reload) {
      if (!magazine) {
        magazine={owner:p.id,slot:g.slot,gun:w.id,tier:w.tier,serial:g.serial,
          heard:s.zGuestHand?.loaded&&s.zGuestHand.reached?1:0};
        reloadLeft=0;
      }
      magazine.left=g.reload;
    }
    if (w && g.post===1 && !reel) {
      reel={owner:p.id,seed:g.seed,gun:g.prize,tier:0,heard:0};
      rollLeft=0;
    }
    if (w && g.cycle && (!charge || charge.slot!==g.slot || charge.tier!==w.tier+1)) {
      charge={owner:p.id,slot:g.slot,gun:w.id,tier:w.tier+1,heard:0};
      cycleLeft=0;
    }
  }
  if (!w || !s.sound || s.loading || s.syncing) {
    reloadLeft=rollLeft=cycleLeft=0;
    return;
  }
  const roll=g.post===1?g.postTime:0;
  // Snap can close a partially filled magazine or fire in this same
  // step. Neither case should leave the insertion and bolt scheduled.
  if (!g.reload && reloadLeft>0 && (p.treat===1&&p.treatTicks>0 || reloadLeft>.05&&w.ammo===w.size)) {
    combatSound(s,'cancelReload',0);
    reloadLeft=0;
  }
  // A cold guest can see a whole expired bank just before catching up.
  // Keep the pending timers, but only start sounds from a current bank.
  if (expired) return;
  // A solo reach can also precede the simulation step by a display
  // frame. Leave the four magazine contacts to the accepted reload.
  const score=magazine||(!shared&&s.zGuestHand?.loaded&&s.zGuestHand.reached?{heard:1}:null);
  reloadLeft=timedBeat(s.zKnifeLeft>0?0:g.reload,reloadLeft,'reload',w,w.tier,fresh,score);
  rollLeft=timedBeat(roll,rollLeft,shared?'reel':'box',g.prize,0,fresh,reel);
  cycleLeft=timedBeat(g.cycle,cycleLeft,shared?'charge':'upgrade',w.id,w.tier+1,fresh,charge);
}
// Two upgraded rockets can launch during the same delayed checkpoint.
// Match their 60 Hz ages to the original cue times. A spent round must
// never borrow a later motor's direction or ignition seed.
function launchedRocket(g,age,event) {
  let latest=null;
  for (let i=0;g && i<8;i++) if (g.flights&(1<<i)) {
    if (g['b'+i]%12>=6 || age!==undefined && Math.floor(g['f'+i])!==age) continue;
    const r=projectile(g,i);
    if (event?.launchKey!==undefined && !matchesLaunch(g,i,r.seed,event.launchKey)) continue;
    if (event?.mat && ignitionCode(event.owner,r.seed,r.dx,r.dy,r.dz)!==event.mat) continue;
    if (age!==undefined) {
      if (event) return r;
      // A merged visitor can have two launches of the same age.
      // Without the original event tag neither is a safe choice.
      if (latest) return null;
      r.slot=i;
    }
    if (!latest || r.age<latest.age) latest=r;
  }
  return latest || (event?.mat ? ignitionDirection(event.mat) : null);
}
// A visitor's round can survive a merge after ours detonates.
// Verify both parts of the launch key written by handleWeapon.
function launchKey(q,p) {
  const serial=Math.imul(p.gear.serial,0x9e3779b1);
  const low=(serial^q.seed^(Math.imul(p.id,1664525)>>>18))&16383;
  const high=(serial^0x9e3779b1)&~16383;
  return (high|low)>>>0;
}
// Rewind only a copy of a confirmed motor, never a spent round.
function muzzle(e,b) {
  while (b.age>0) {
    b.age--;thrust(b);
    b.x-=b.vx/60;b.y-=b.vy/60;b.z-=b.vz/60;
  }
  e.x=b.x;e.y=b.y;e.z=b.z;
}
function endGesture() {
  s.zDischarge=second=null;
  clickAt=shotAt=s.ignition=-10;
  recoil.kick=recoil.recoil=0;
}
function easeRecoil(dt) {
  spring(recoil,dt);
  recoilAge+=dt;
}
// Sample times in the room are multiples of 50 ms. Independent float32
// round-off crosses the 250 ms boundary after a few minutes of co-op.
function recentShot(age) {
  const step=Math.round(age*20);
  return Math.abs(step*.05-age)<.002 ? step>=0 && step<=5 : age>=0 && age<=.25001;
}
function effects(e,p,q,previous,relocated=false,newest=0,first=0) {
  if(e.kind>=138&&e.kind<=140){
    if(!relocated&&q.time-e.at<=.25001&&!fieldHeard(s,e)){
      const cue=e.kind===138?'stasis':e.kind===139?'throw':'grenade';
      combatSound(s,cue,null,0,e.owner===q.localId?null:e);
    }
    return;
  }
  if (e.kind===121 || e.kind===122 || e.kind===124) {
    // Reuse the bounded actor and chip buffers. These are not bullets,
    // so they must never set a player's hit confirmation or muzzle beat.
    const age=Math.max(0,q.time-e.at);
    if (e.kind===121) {
      spray({...e,kind:104,mat:0x7fcbff},age);
      spray({...e,kind:104,mat:0x7fcb01,seq:e.seq+1},age);
    } else if (e.kind===124) {
      spray({...e,kind:105,mat:0},age);
      chip({...e,mat:0},null,age,{x:e.x,y:e.y+1.4,z:e.z});
      if(!relocated&&age<=.25001)combatSound(s,'crush',null,e.tier||1,e);
    } else chip({...e,mat:0},null,age,{x:e.x,y:e.y+1,z:e.z});
    return;
  }
  const own=e.owner===(q.localId??p?.id);
  const shooter=own?p:q.players.find(a=>a.id===e.owner);
  // One delivered snapshot can contain the shot, a swap and a down.
  // Keep the report at the original gun but animate only the held one.
  const equipped=own && !relocated && !e.stowed && alive && e.weapon===held && !p.gear.cycle;
  // A new magazine can start on the very step a bite downs its owner.
  // Retire the old score then, even though the hand is already hidden.
  if (own && magazine && e.owner===magazine.owner && e.weapon===magazine.gun &&
      e.tier===magazine.tier && (e.kind===107 || e.kind===108)) magazine=null;
  // The writer emits a ballistic contact immediately after its report.
  // A ring prefix, blast or old motor cannot borrow that report's beat.
  const paired=previous?.kind===101 && previous.seq+1===e.seq && previous.at===e.at &&
    previous.owner===e.owner && previous.weapon===e.weapon && previous.tier===e.tier;
  const localBeat=paired && own && !relocated && e.weapon!==2 && (e.weapon<11 || e.weapon===13 || e.weapon===14 || e.weapon===16);
  if (e.kind===119 && e.weapon===17) {
    if (own && alive && !relocated && q.time-e.at<=.25001 && !heardKnife(s,e)) {
      combatSound(s,'cancelReload',0);
      combatSound(s,'knife',0);
    }
    return;
  }
  if (e.kind===101) {
    if(e.weapon===11||e.weapon===15)pulseStart(e,equipped?muzzleOffset(e.weapon):null,own);
    if(own&&e.predicted)return;
    if (own && relocated && e.weapon===12) return;
    if (equipped) {
      clickAt=-10;shotAt=time.now;
      if (e.weapon!==12) {
        // Two reports can arrive on adjacent draws after a network gap.
        // Age the old spring up to the newest writer step, subtracting
        // only the time already integrated by the view. Never rewind it.
        const frame=priorSeat && e.weapon!==2?Math.round((newest||e.at||0)*20):0;
        if (frame && recoilFrame && (recoil.kick || recoil.recoil)) {
          const missing=(frame-recoilFrame)*.05-recoilAge;
          if (missing>.00001) spring(recoil,Math.min(.75,missing));
        }
        recoilFrame=frame;recoilAge=0;
        // A delayed bank can contain multiple trigger pulls. Age each
        // earlier impulse separately and keep the latest one immediate.
        const ticks=Math.round((newest-(e.at??newest))*20);
        if (ticks===1 && e.at===first && recentShot(q.time-e.at) &&
            p.gear.serial>1 && !stats(e.weapon,e.tier)?.energy) {
          // Two adjacent receipts share one network bank. Play the first
          // now and keep exactly one visual beat for the next writer step.
          // Hit, ammo, tracing and the independently timed reports stay put.
          second={at:time.now,owner:p.id,life:p.respawn,serial:p.gear.serial,gun:e.weapon};
        } else if (ticks>0) {
          const pulse={kick:58,recoil:0};
          spring(pulse,ticks*.05);
          recoil.kick+=pulse.kick;recoil.recoil+=pulse.recoil;
        } else recoil.kick+=58;
      }
    }
    if (e.weapon===2) {
      const dir=launchedRocket(shooter?.gear,e.at===undefined?undefined:Math.round((q.time-e.at)*60),e);
      const seed=dir?.seed??e.seq??0;
      if (equipped) {
        s.ignition=time.now;s.rocketSeed=seed;s.rocketYaw=seed&1?1:-1;
      }
      s.effects.push({k:own?20:36,m:0,p:1,owner:e.owner,seed,
        x:e.x,y:e.y,z:e.z,dx:dir?.dx??0,dy:dir?.dy??0,dz:dir?.dz??-1});
    } else {
      let gun=e.weapon;
      if (own && gun===7) {
        if (e.mat>0) gun={...stats(7,e.tier),ammo:alternatingAmmo(e.mat)};
        else if (equipped) gun=weapon(p.gear);
      }
      // A slow writer can deliver two distinct presses in the same
      // bank. Keep the first report immediate and fit the rest into
      // one host step (or Loomswift's original double beat).
      if (e.stowed && e.beatDelay || equipped && newest>first && e.at>first && e.weapon!==12) {
        if (typeof gun==='number') gun={...stats(gun,e.tier)};
        gun.beatDelay=e.stowed?e.beatDelay:(gun.pairGap||.05)*(e.at-first)/(newest-first);
      }
      combatSound(s,e.weapon===12 && e.mat?'heavy':'fire',gun,e.tier,own&&!relocated?null:e);
    }
  } else if (e.kind===106) {
    // A hitscan wall cue immediately follows its muzzle on the host.
    // At the leading edge of a wrapped ring the muzzle can be missing.
    // The hand displays its newest shot on receipt. Keep the matching
    // contact on that frame too, even if a slow display batched steps.
    // Do not restart older bursts or stale effects after a suspension.
    const age=Math.max(0,q.time-(e.at??q.time));
    const fresh=paired && equipped && e.at===newest && recentShot(age);
    const drawAge=fresh?0:age;
    chip(e,shooter,drawAge,paired?previous:null);
    if(e.tier>0&&s.zombies&&!s.hidden&&!s.loading&&!s.syncing&&!s.zExit&&!s.pendingReset){
      // Keep the ejection plane on the original shot, even if the
      // shooter has turned or left before this bank reaches us.
      plasmaImpact(e,q,paired?previous:null,fresh);
      if(paired)plasmaTracer(previous,e,e.tier,e.weapon,drawAge);
    }
    combatSound(s,'surface',e.weapon,e.tier,e,null,true,localBeat);
  }
  else if (e.kind===114) {
    if (e.mat) {
      const {dx,dy,dz}=ignitionDirection(e.mat);
      chip({...e,mat:(e.mat-1)>>>17},shooter,Math.max(0,q.time-(e.at??q.time)),
        {x:e.x-dx,y:e.y-dy,z:e.z-dz});
    }
    pulseEnd(e,q.time,e.mat?ignitionDirection(e.mat):null,shooter,q);
    combatSound(s,'pop',e.weapon,e.tier,e);
  } else if (e.kind>=102 && e.kind<=105) {
    // The newest confirmed local bullet can arrive in the same crew
    // packet as its muzzle flash. Show both on the same draw, just as
    // for a wall. An older shot, rocket or peer retains its original age.
    const age=Math.max(0,q.time-(e.at??q.time));
    const fresh=localBeat && equipped && e.at===newest && recentShot(age);
    const drawAge=fresh?0:age;
    spray(e,drawAge);
    if(s.zombies&&!s.hidden&&!s.loading&&!s.syncing&&!s.zExit&&!s.pendingReset){
      if((e.kind===104&&(e.weapon===11||e.weapon===15))||e.weapon===12||
          (e.tier>0&&(e.kind>=103||e.tier>=3)))plasmaImpact(e,q,paired?previous:null,fresh);
      if(paired&&previous&&e.tier>0&&e.weapon!==12&&e.weapon!==11&&e.weapon!==15&&e.weapon!==2)
        plasmaTracer(previous,e,e.tier,e.weapon,drawAge);
    }
    if (own && alive && !relocated && drawAge<.24) {
      const mark=s.zContact||(s.zContact={});
      mark.owner=e.owner;mark.seed=q.seed;mark.kind=e.kind;mark.at=e.at;
      mark.shown=time.now-drawAge;mark.start=q.time-drawAge;
      // A later pellet can wound another target in this same bank.
      // Keep the finish on the same lifetime as the local contact.
      if(e.kind>=104&&Math.round(e.at*20)===Math.round(p.killAt*20)){
        mark.finish={owner:e.owner,seed:q.seed,kind:e.kind,at:e.at,
          shown:mark.shown,start:mark.start};
      }
    }
    // One contact stop and slice per stroke, even when a charged
    // sweep catches more targets on later steps. Older confirmations
    // cannot arrest the next cut. The world keeps running in co-op.
    if(own&&e.weapon===12){
      const same=equipped&&shotAt>-10&&drawAge<.24&&e.at+.001>=p.gear.comboUntil-.76;
      if(!same||bladeHit?.shot!==shotAt){
        combatSound(s,'slice',12,e.tier);
        if(same)bladeHit={shot:shotAt,at:time.now};
      }
    }else if(own)combatSound(s,e.weapon===17?'knifeHit':e.kind&1?'head':'hit',e.weapon,e.tier,null,null,true,localBeat);
  } else if (e.kind===107) {
    if (equipped && e.mat===1 && p.gear.reload && e.tier===p.gear['t'+p.gear.slot] &&
        q.time-e.at<=.25001){clickAt=time.now;combatSound(s,'dry',e.weapon,e.tier);}
  } else if (own && cues[e.kind]) {
    if ((e.kind===108 || e.kind===112) && !equipped) return;
    // Both swaps may arrive with the original shot. A fresh draw ends
    // its foreground gesture, without cancelling its report or flight.
    if (e.kind===108 && e.tier===p.gear['t'+p.gear.slot]) endGesture();
    if (e.kind===108 && s.zGuestHand?.drawn && (s.zGuestHand.swap||s.zGuestHand.arrived)) return;
    if (e.kind===112) clickAt=time.now;
    combatSound(s,cues[e.kind],e.weapon,e.tier);
  }
}
// The ring can retain just the last report of a burst. The writer adds
// 58 to kick per shot. At 20 Hz the combined residual velocity from all
// older impulses is below half that, even with a shot on every step.
// Rewind at most six local spring samples to recover exact beat times.
function missingBeats(q,p,w,events,count,steps,prize=false) {
  const ammo=prize?w.size:lastAmmo;
  const kept=events.filter(e=>e.kind===101 && e.owner===p.id);
  if (count>steps || kept.length>=count || ammo-w.ammo!==count) return;
  const pulse={kick:p.gear.kick,recoil:p.gear.recoil},prefix=[];
  let fired=0;
  for (let i=0;i<steps && count;i++) {
    if (pulse.kick>29) {
      fired|=1<<i;
      pulse.kick-=58;
      const frame=q.frame-i;
      if (kept.length) {
        const e=kept.pop();
        if (e.weapon!==w.id || e.tier!==w.tier || Math.round(e.at*20)!==frame) return;
      } else if (frame>=(q.eventFloor??0)) {
        if (frame>Math.round(events[0].at*20)) return;
        prefix.unshift({kind:101,owner:p.id,weapon:w.id,tier:w.tier,at:frame*.05,
          mat:w.pairGap?ammo-count+1:0});
      }
      count--;
    }
    if (count) spring(pulse,-.05);
  }
  if (count || !prefix.length) return;
  if (prize) {
    // A Take clears the spring. Replay at most three samples from rest
    // and require both impulses to match the writer's rounded values.
    pulse.kick=pulse.recoil=0;
    for (let i=steps-1;i>=0;i--) {
      spring(pulse,.05);
      if (fired&(1<<i)) pulse.kick+=58;
      pulse.kick=Math.fround(pulse.kick);pulse.recoil=Math.fround(pulse.recoil);
    }
    if (pulse.kick!==p.gear.kick || pulse.recoil!==p.gear.recoil) return;
  }
  return prefix.concat(events);
}
// Checked impacts can shorten the event ring. Restore one ordinary
// shot only when the complete retained bank AND the entire gap are
// fresh. An older writer can freeze recoil while a hand is missing.
function freshRound(q,p,w,events) {
  if (!q.deferred?.length || !events.length || events.length!==q.events?.length) return false;
  const g=p.gear;
  return !s.zExit && priorSeat && priorSeat===p.seat && (q.localId??p.id)===p.id &&
    priorSlot===g.slot && w.id!==12 && !priorCycle && !priorReload && !g.reload &&
    !((priorEdges^p.edges)>>>8) && g.serial===lastSerial+1 &&
    w.ammo===lastAmmo-1 && w.reserve===priorReserve &&
    q.frame-Math.round((q.time-seenTime)*20)+1>=(q.eventFloor??0);
}
// A busy crew can wrap the event ring between two complete snapshots.
// Recover only the local report, never damage, impact or a remote shot.
// The serial, ammunition and unchanged weapon must confirm the gesture.
function recoverReport(q,p,w,events) {
  const g=p.gear,elapsed=q.time-seenTime;
  // Five steps between deliveries can span six writer steps when the
  // previous delivery fell on a quiet step without a published bank.
  if (lastPlayer!==p.id || held!==w.id || w.tier!==lastTier || g.cycle ||
      g.serial<=lastSerial || elapsed<=0 || elapsed>.30001 ||
      q.event-lastEvent<=events.length) return;
  if (w.id!==12 && w.ammo>=lastAmmo) return;
  // A slow delivery can expire an overwritten report while every
  // surviving event is still fresh. Apply the receiver's cutoff even
  // when there is only one missing shot.
  const steps=Math.round(elapsed*20),partial=q.eventFloor>q.frame-steps+1;
  if (w.id!==2 && w.id!==12 && (partial || g.serial-lastSerial>1)) {
    // Swapping cancels the spring, so it cannot date a stowed burst.
    // Only restore the sound when the entire gap is fresh, both draws
    // fit and every missing shot is confirmed by the same magazine.
    const count=g.serial-lastSerial;
    if (!partial && count>1 && count<=steps-2 && lastAmmo-w.ammo===count && returnedToSlot(p) &&
        !g.kick && !g.recoil) {
      const local=e=>e.owner===p.id && e.kind===101;
      const kept=events.filter(local),missing=count-kept.length;
      if (missing<=0 || kept.some(e=>e.weapon!==w.id || e.tier!==w.tier)) return;
      endGesture();
      const gap=(w.pairGap||.05)/(count-1);
      for (let i=0;i<missing;i++) {
        const gun={...stats(w.id,w.tier),beatDelay:gap*i};
        if (w.pairGap) gun.ammo=lastAmmo-i-1;
        if(!guestHeard(p,w,lastSerial+i+1))combatSound(s,'fire',gun,w.tier);
      }
      // A surviving report keeps its real position and paired contact.
      // Space it after the lost prefix without changing the shared bank.
      if (!kept.length) return;
      let i=missing;
      return events.map(e=>local(e)?{...e,stowed:true,beatDelay:gap*i++}:e);
    }
    const restored=missingBeats(q,p,w,events,count,steps);
    if (!restored) return;
    if (typeof pointer!=='undefined' && pointer.touch && !guestHeard(p,w,g.serial))
      s.recoil=Math.max(s.recoil||0,.25);
    return restored;
  }
  if (events.some(e=>e.owner===p.id && e.kind===101)) return;
  const e={kind:101,owner:p.id,weapon:w.id,tier:w.tier,mat:+(w.id===12 && !g.combo)};
  if (w.id===12) {
    // A missing hand pauses cooldown. The combo deadline dates both
    // cuts and rules out a pistol shot between two blade selections.
    const frame=Math.round((g.comboUntil-.76)*20);
    if (!(frame>q.frame-steps && frame>=(q.eventFloor??0) && frame<=q.frame)) return;
    if (!g.combo && g.serial===lastSerial+1 && returnedToSlot(p)) {
      // A swap clears the combo. A real heavy needs a full charge,
      // grants at least .31 s of guard and starts a .43 s recovery.
      const age=q.frame-frame;
      const light=priorCharge+(steps-age)*.05/.56<.99999 ||
        Math.fround(p.guardUntil)<Math.fround(frame*.05+.31);
      if (light || g.cooldown<.43-age*.05-.00001) {
        e.stowed=true;
        if (light) e.mat=0;
      }
    }
  } else if (!g.recoil && !g.kick && g.serial===lastSerial+1 && returnedToSlot(p)) {
    // No gun's spring settles to zero in six steps without a swap.
    e.stowed=true;
  }
  if (w.id===2) {
    // Backtrack the live motor by at most six host steps to recover
    // the original ignition point. Never relight a detonated rocket.
    // Keep the same identity for both the muzzle and its direction.
    e.launchKey=launchKey(q,p);
    const b=launchedRocket(g,undefined,e);
    if (!b || b.tier!==w.tier || b.age>=steps*3 || q.frame-Math.floor(b.age/3)<q.eventFloor) return;
    muzzle(e,b);
  }
  if (e.stowed) {
    if (w.pairGap && lastAmmo-w.ammo===1) e.mat=1+w.ammo;
    endGesture();
  }
  if(guestHeard(p,w,g.serial))return;
  effects(e,p,q);
  if (!e.stowed && typeof pointer!=='undefined' && pointer.touch) {
    s.recoil=Math.max(s.recoil||0,w.id===2?1:w.id===12?.36:.25);
  }
}
// Follow the writer's three 60 Hz motor segments for at most one bank.
// A tangent can miss the lip of a pane, and a chord can hit the same
// pane when the arc clears it. Comets keep a single constant-speed leg.
// Cache only the current ten seats x eight rounds, never a predicted hit
// event. A corrected bank can change a round without advancing time.
function projectFlight(b,lead,index,scene) {
  if (!lead) return;
  const nav=s.outbreakNav;
  // Settling or excavating rubble replaces the packed bed independently
  // of the fixed grid, even when the last moving part is already gone.
  // BodyExposure may show multiple positions under one street tick.
  // Each interpolated pose publishes its own view of the contact bounds.
  const loose=s.parts?.size,pose=loose?s.streetTick:0,shown=loose?s.bounds:null;
  const revision=nav?.grid?.revision,bed=nav?.deposits?.last;
  const count=b.kind?1:3;
  let f=forecasts[index];
  if (!f || f.time!==seenTime || f.pose!==pose || f.shown!==shown || f.revision!==revision || f.nav!==nav || f.bed!==bed ||
      f.enemies!==scene?.enemies || f.owner!==b.owner || f.seed!==b.seed || f.start!==b.age || f.kind!==b.kind ||
      f.x!==b.x || f.y!==b.y || f.z!==b.z || f.dx!==b.dx || f.dy!==b.dy || f.dz!==b.dz) {
    const path=f?.path||new Float64Array(12);
    path[0]=b.x;path[1]=b.y;path[2]=b.z;
    f=forecasts[index]={...b,time:seenTime,pose,shown,revision,nav,bed,enemies:scene?.enemies,start:b.age,path,legs:0,limit:count};
  }
  const path=f.path,progress=Math.min(count,lead*20*count);
  while (f.legs<Math.min(progress,f.limit)) {
    const j=f.legs*3,x=path[j],y=path[j+1],z=path[j+2];
    if (f.legs) {f.age++;thrust(f);}
    const stride=b.kind?3:1;
    let X=x+f.vx*stride/60,Y=y+f.vy*stride/60,Z=z+f.vz*stride/60;
    if (f.legs+1===count) {X=Math.fround(X);Y=Math.fround(Y);Z=Math.fround(Z);}
    path[j+3]=X;path[j+4]=Y;path[j+5]=Z;
    const u=X-x,v=Y-y,w=Z-z,d=Math.hypot(u,v,w);
    // Use only the last confirmed poses. The writer alone advances
    // actors, resolves simultaneous hits and emits the eventual impact.
    // Bound the whole crew's search once per draw, only on a new leg.
    // Include the highest head capsule, feet and the wider Comet radius.
    if (scene && scene.top===undefined) {
      scene.top=-Infinity;scene.bottom=Infinity;
      for (const a of scene.enemies) if (a.hp>0 && !a.dead) {
        scene.top=Math.max(scene.top,a.y+1.93*scaleOf(a)+.091);
        scene.bottom=Math.min(scene.bottom,a.y-.091);
      }
    }
    const near=scene && Math.min(y,Y)<=scene.top && Math.max(y,Y)>=scene.bottom;
    const hit=near?contact(scene,[x,y,z],[u/d,v/d,w/d],d+1e-9,b.kind?.09:.043,true)
      :scene?nav.trace(x,y,z,u/d,v/d,w/d,d+1e-9)
      :nav?.trace?.(x,y,z,u,v,w,d+1e-9);
    if (hit) f.limit=f.legs+Math.max(0,(hit.distance-.001)/d);
    f.legs++;
  }
  const t=Math.min(progress,f.limit),i=Math.min(Math.floor(t),f.legs-1),j=i*3;
  b.x=path[j]+(path[j+3]-path[j])*(t-i);
  b.y=path[j+1]+(path[j+4]-path[j+1])*(t-i);
  b.z=path[j+2]+(path[j+5]-path[j+2])*(t-i);
}
function projectFlights(q,localId,motor,lead) {
  const eye=s.streetLens?.at;
  let scene;
  for (const p of q.players) {
    // An already launched round outlives the shooter's control lease.
    if (!p.gear?.flights) continue;
    for (let i=0;i<8;i++) if (p.gear.flights&(1<<i)) {
      const b=projectile(p.gear,i);
      b.owner=p.id;
      const same=motor&&!b.kind&&p.id===localId&&b.seed===motor.shot.seed;
      if(same)motor.pending=false;
      const advance=!b.age&&same?Math.max(lead,motor.lead):
        !b.age&&b.kind&&p.id===localId?pulseLead(b,q.time,lead):lead;
      if (advance && !scene && (same||advance>lead||q.enemies?.length) && s.outbreakNav?.trace) {
        scene={enemies:q.enemies,time:q.time,trace:(...args)=>s.outbreakNav.trace(...args)};
      }
      if(b.kind)pulseOrigin(b);
      projectFlight(b,advance,rounds.length+bolts.length,scene);
      if (b.kind) {b.owner=p.flightOwner||p.id;bolts.push(b);continue;}
      b.key=p.id*8+i;
      // A retired page can still carry surplus motors for this survivor.
      // Prioritize their cases and wakes without changing the strike key.
      b.local=(p.flightOwner||p.id)===localId;
      b.range=eye?(b.x-eye.x)**2+(b.y-eye.y)**2+(b.z-eye.z)**2:0;
      rounds.push(b);
    }
  }
  if(motor?.pending&&rounds.length<32){
    const b={...motor.shot};
    scene??={enemies:q.enemies||[],time:q.time,trace:(...args)=>s.outbreakNav.trace(...args)};
    projectFlight(b,motor.lead,rounds.length+bolts.length,scene);
    rounds.push(b);
  }
}
function flightView(q,localId,shot) {
  rounds.length=0;bolts.length=0;
  const motor=rocketLead(q,localId);
  if (seenTime!==q.time) {seenTime=q.time;lastFrame=time.now;}
  const lead=Math.min(.05,Math.max(0,time.now-lastFrame));
  // The last bank freezes on defeat. Let impact particles finish but
  // don't leave a burning motor or a Comet suspended behind the score.
  if (q.phase!=='lost' && (motor?.pending || q.players.some(p=>p.gear?.flights))) {
    // A structural update can invalidate every live forecast on this draw.
    // The short sweeps share nearby bodies while the displayed poses are fixed.
    const nav=s.outbreakNav;
    const batch=s.parts?.size>=32 && nav?.beginStep && nav.endStep;
    if (batch) nav.beginStep();
    try {
      projectFlights(q,localId,motor,lead);
    } finally {
      if (batch) nav.endStep();
    }
  }
  forecasts.length=Math.min(forecasts.length,rounds.length+bolts.length);
  // Native ordnance draws 32 cases and the burst pass lights four motors.
  // Preserve the shooter's missiles even in the last seat. The nearest
  // other flights take the remaining slots. Every motor keeps its flame.
  if (rounds.length>4) rounds.sort((a,b)=>b.local-a.local||a.range-b.range);
  const budget=typeof detail==='number' && detail<1 || typeof pointer!=='undefined' && pointer.touch?12:24;
  for (let j=0;j<rounds.length;j++) {
    const b=rounds[j],old=trails.get(b.key);
    // Each metre of native wake creates five particles. Leave room for
    // impact debris, and never bridge gaps when a missile re-enters budget.
    if (j<budget && old && old.seed===b.seed) {
      const x=b.x-old.x,y=b.y-old.y,z=b.z-old.z,length=Math.hypot(x,y,z);
      if (length>.001 && length<7 && x*b.vx+y*b.vy+z*b.vz>0) {
        s.effects.push({k:15,x:b.x,y:b.y,z:b.z,p:length,dx:x/length,dy:y/length,dz:z/length,
          m:b.age,seed:b.seed,owner:b.owner,led:true});
      }
    }
    b.seen=true;trails.set(b.key,b);
  }
  // Two displays can share a timestamp. A missing slot must still break
  // the wake before the next appearance of the same owner and seed.
  for (const [key,b] of trails) {
    if (b.seen!==true) trails.delete(key);
    else b.seen=false;
  }
  s.outbreakRounds=rounds;
  const plasmaShot=rounds.length?(shot?{...shot,rockets:rounds}:{rockets:rounds}):shot;
  drawPulses(bolts,q.time,plasmaShot);
  bolts.length=0; // Chips and ordinary tracers share their original buffer.
  drawTrails(bolts);
}

// A nearby pursuer behind the listener can be hidden by a closer target
// ahead. Check two approaches per 150 ms, nearest first. If both are
// behind cover, continue through the crowd on the next snapshot. Only
// remember skipped IDs for this sweep, never reuse a visibility result.
function warnRear(q,p) {
  if (!s.sound || s.hidden || s.syncing || s.loading || s.zExit || !s.outbreakNav ||
      q.phase!=='playing' || q.time===seenTime || q.time<warnAt) return;
  warnAt=q.time+.149;
  const yaw=q.yaw??s.streetLens?.rotation?.y??0,sin=Math.sin(yaw),cos=Math.cos(yaw);
  let first,second,near=4.8**2,far=near,count=0;
  for (const e of q.enemies||[]) {
    // A walker standing on a detached deck (3) can still swing.
    if (!(e.hp>0) || (e.falling && e.falling!==3) || e.target!==p.id || (e.id===lastThreat && q.time<repeatAt)) continue;
    const x=e.x-p.x,z=e.z-p.z,d=x*x+z*z+(e.y-p.y)**2;
    if (d>=4.8**2 || x*sin+z*cos<=0 || screened.has(e.id)) continue;
    count++;
    if (d>=far) continue;
    if (d<near) {second=first;far=near;first=e;near=d;}
    else {second=e;far=d;}
  }
  const e=first && s.outbreakNav.clear(first,p)?first:second && s.outbreakNav.clear(second,p)?second:null;
  if (!e && count>2 && screened.size<22) {
    screened.add(first.id);screened.add(second.id);
  } else screened.clear();
  if (!e) return;
  // A suspended or saturated mixer can retry on the next scan.
  if (combatSound(s,'lunge',0,0,{x:e.x,y:e.y+1.23,z:e.z,id:e.id})===false) return;
  lastThreat=e.id;warnAt=q.time+1.05;repeatAt=q.time+2.2;
}

// The guest can see only two checkpoints during an entire sight raise.
// Drive lens and hands together from the local button every display step.
// The writer still uses the gear's ADS for muzzle placement and firing.
function displayAim(w,g,aim,dt,changed,resumeAge,drawAge) {
  if (aim===undefined) {
    focusLens=null;focus=heldAim=raiseUntil=0;raised=-1;
    return g?.ads||0;
  }
  if (!w || !s.streetLens?.at ||
      s.loading || s.syncing || s.hidden || s.zExit) {
    focusLens=null;focus=heldAim=raiseUntil=0;raised=-1;
  } else {
    if (changed || focusLens!==s.streetLens) focus=heldAim=0;
    focusLens=s.streetLens;
    // Match the original .19 s raise in the foreground rig. A late
    // acceptance of a local swap must never start the draw twice.
    if (drawAge!==undefined) raiseUntil=time.now+.19-drawAge;
    else if (raised!==w.id) raiseUntil=time.now+(raised<0?0:g.draw||.19);
    raised=w.id;
    const drawing=time.now+1e-6<raiseUntil;
    // The old magazine or blade can hide a held button for the entire
    // swap. Credit only time already held during the confirmed raise.
    if (heldAim && resumeAge!==undefined) focus=aimStep(0,w,true,Math.min(resumeAge,heldAim));
    const elapsed=Math.max(0,Math.min(.2,dt||0)),blade=w.energy==='blade';
    heldAim=aim && (blade || g.reload || g.cycle)?Math.min(.2,heldAim+elapsed):0;
    focus=blade || g.cycle || drawing?0:aimStep(focus,w,aim && !g.reload && !s.zVergeDraw,elapsed);
  }
  s.zoom=focus;
  return focus;
}

function returnedToSlot(p) {
  return priorSeat && priorSeat===p.seat && priorSlot===p.gear.slot &&
    (((p.edges>>>24)-(priorEdges>>>24))&255)===2;
}

// A busy crew can evict both draws and the reload from the event ring.
// The same slot needs two selection edges to leave and return. A rejected
// same-slot pair advances the counters too, but the original magazine
// would be older than the entire gap, not at least two steps younger.
function replacedReload(q,p,w) {
  const g=p.gear,steps=Math.round((q.time-seenTime)*20);
  return returnedToSlot(p) && p.id===lastPlayer &&
    held===w.id && lastTier===w.tier && lastSerial===g.serial && steps>=2 && steps<=6 &&
    (((p.edges>>>16)-(priorEdges>>>16))&255)===1 &&
    w.duration-g.reload<=(steps-2)*.05+.00001;
}

// A busy crew can push both the draw and the first shot out of the ring.
// The selection or paid Take clears the old spring. Only a confirmed new
// shot can leave this exact pulse on the new gun.
function missedFirstShot(q,p,w,events,limit,printed=false) {
  const g=p.gear;
  if (g.serial!==lastSerial+1 || w.ammo>=w.size || w.id===12 ||
      events.some(e=>e.owner===p.id && e.kind===101)) return;
  const pulse={kick:58,recoil:0};
  for (let i=0;i<=limit;i++) {
    const frame=q.frame-i;
    if (frame<(q.eventFloor??0)) return;
    if (frame<=Math.round(events[0].at*20) && g.kick===pulse.kick && g.recoil===pulse.recoil) {
      const e={owner:p.id,kind:101,weapon:w.id,tier:w.tier,at:frame*.05,mat:w.pairGap?1+w.ammo:0};
      if (w.id===2) {
        if (g.slot!==2 || !printed && (priorSlot===2 || priorAmmo[2]!==w.ammo+1 || priorTiers[2]!==w.tier)) return;
        const b=launchedRocket(g,i*3);
        if (!b || b.tier!==w.tier) return;
        if (!matchesLaunch(g,b.slot,b.seed,launchKey(q,p))) return;
        muzzle(e,b);
      }
      return e;
    }
    spring(pulse,.05);
    pulse.kick=Math.fround(pulse.kick);pulse.recoil=Math.fround(pulse.recoil);
  }
}

// One quiet, unpublished step can precede the six-step action. Only
// an exact first-shot pulse can bridge that gap, never a draw alone.
function lostDraw(q,p,w,events) {
  const g=p.gear,elapsed=q.time-seenTime;
  if (elapsed<=0 || elapsed>.35001 || q.event-lastEvent<=32 ||
      s.hidden || s.loading || s.syncing) return;
  const swaps=((p.edges>>>24)-(priorEdges>>>24))&255;
  const uses=((p.edges>>>8)-(priorEdges>>>8))&255;
  const take=priorSlot===g.slot;
  let age;
  if (take) {
    if (swaps || uses!==1 || g.post!==3 || g.declined) return;
    // The .48 s close timer has advanced one step on the Take bank.
    age=Math.round((.43-g.postTime)*20)*.05;
    if (Math.abs(.43-age-g.postTime)>.00001) return;
  } else if (swaps!==1 || uses) return;
  else if (g.serial===lastSerial) {
    age=Math.round((.18-g.cooldown)*20)*.05;
    if (Math.abs(Math.max(0,.18-age)-g.cooldown)>.00001) return;
  } else age=.2;
  // The first legal shot follows three steps after a Take or four
  // after a selection. Keep both original shot-age limits.
  const span=Math.min(elapsed,.3);
  if (!(age>=0 && age+.05<=span+.00001)) return;
  const limit=take?Math.round(age*20)-3:Math.round(span*20)-5;
  // A fast prize can fire twice before the first receipt. Both rounds
  // must come from its full magazine, never the previous weapon.
  if (take && limit>=1 && g.serial===lastSerial+2 && !w.energy) {
    const burst=missingBeats(q,p,w,events,2,limit+1,true);
    if (burst) return {age,burst};
  }
  const report=missedFirstShot(q,p,w,events,limit);
  if (report) return {age,burst:[report,...events]};
  if (elapsed>.30001) return;
  if (!take && g.serial!==lastSerial) {
    if (g.serial<lastSerial || !events.some(e=>e.owner===p.id && e.kind===101 &&
        e.weapon===w.id && e.tier===w.tier && e.at>=seenTime+.25-.00001)) return;
  }
  if (q.frame-Math.round(age*20)>=(q.eventFloor??0)) return {age};
}

export function present(snapshot,player,events,dt,aim,shared=false,camera,pitch) {
  s.zVergeDraw=showVerge(s,snapshot,player,time.now);
  showEquipment(snapshot,dt,fieldFrame(s,snapshot,player,combatSound));
  showLineDial(s,snapshot,player);
  encounterVoices(s,snapshot,player,events,camera,pitch);
  s.zLauncherDraw=undefined;
  if (!snapshot) {clearGuestFire(s);reset();return;}
  if (roundSeed!==snapshot.seed || snapshot.time<seenTime) {
    reset();roundSeed=snapshot.seed;
  }
  if (!s.sound || s.loading || s.syncing) stopCombatSound();
  else {
    // An election can hold the last bank for 1.75 s. Cancel future
    // contacts during the gap, then resume from the next fresh timer.
    const scheduled=reloadLeft>0 || rollLeft>0 || cycleLeft>0;
    if ((snapshot.time!==seenTime || scheduled && time.now-lastFrame>.25) &&
        syncCombatSound(snapshot.time,scheduled)) retryBeats();
  }
  if (phase!==snapshot.phase) {
    if (snapshot.phase==='playing') combatSound(s,'wave',0);
    if (snapshot.phase==='break') combatSound(s,'clear',0);
    phase=snapshot.phase;
  }
  const g=player?.gear;
  const active=!!(g && player.hp>0 && snapshot.phase!=='lost' && !player.away);
  // A slide belongs to the local input frame. Replaying the same host
  // checkpoint, even on a reconnect, must not echo the scuff.
  if (s.zSlideAt>=0 && s.zSlideAt!==s.zSlideHeard) {
    s.zSlideHeard=s.zSlideAt;
    if (active && !s.zExit && time.now===s.zSlideAt) combatSound(s,'slide',0);
  }
  const changedPlayer=active && lastPlayer && lastPlayer!==player.id;
  if (!active || changedPlayer) s.zDischarge=second=s.zContact=null;
  if ((!active && alive) || changedPlayer) combatSound(s,'cancel',0);
  if (changedPlayer) {
    // A newly resolved visitor can replace the local survivor without
    // changing the wave. Keep the world's running shots and trails.
    hideWeapon();held=-1;clickAt=shotAt=s.ignition=-10;
    recoil.kick=recoil.recoil=reloadLeft=rollLeft=cycleLeft=0;
    screened.clear();warnAt=repeatAt=lastThreat=0;
  }
  alive=active;
  const w=active?weapon(g):null;
  if (!active || changedPlayer || g.post!==1) postView=null;
  if (!active || changedPlayer || !g.cycle || held!==w.id || lastTier!==w.tier) lowerLeft=2.8;
  // A rescue and a shot at the old feet may share a bank. The new hand
  // has yet to acknowledge placement. Keep reports at the old muzzle
  // and clear only the foreground gesture, never the flight or the reel.
  const relocated=active && lastPlayer===player.id && (player.respawn||0)!==lastPlacement;
  // On a single swap the new gun may already have fired by receipt.
  // Its own draw event still dates the raise after cooldown runs out.
  // A return to the same gun needs the stronger cooldown evidence.
  let drawAge,refillAge;
  const newGun=shared && active && lastPlayer===player.id && held!==w.id &&
    priorSeat && priorSeat===player.seat;
  if (shared && active && !relocated && !changedPlayer && !g.cycle &&
      (newGun || g.cooldown>0 || events.length===32)) {
    for (let i=events.length-1;i>=0;i--) {
      const e=events[i];
      if (e.owner!==player.id || e.weapon!==w.id || e.tier!==w.tier) continue;
      const take=e.kind===110 && newGun;
      if (!take && e.kind!==108) continue;
      // Gale hands over the prize before the weapon tick. A normal
      // selection happens after it, leaving one more step to wait.
      const ready=take?.13:.18;
      const age=Math.round((snapshot.time-e.at)*20)*.05;
      if (age>=0 && (age<ready ? Math.abs(ready-age-g.cooldown)<.00001 :
          newGun && (take || priorSlot!==g.slot) && age<.8 && e.at>seenTime)) drawAge=age;
      break;
    }
    if (drawAge===undefined && newGun && events.length===32) {
      const draw=lostDraw(snapshot,player,w,events);
      drawAge=draw?.age;
      if (draw?.burst) {
        events=draw.burst;
        if (typeof pointer!=='undefined' && pointer.touch) s.recoil=Math.max(s.recoil||0,w.id===2?1:.25);
      }
    }
    // The previous report can outlive both draws in a wrapped ring.
    // A same-slot request alone cannot replace the running cooldown.
    if (drawAge===undefined && events.length===32 && snapshot.event-lastEvent>32 &&
        lastPlayer===player.id && held===w.id && lastTier===w.tier && g.serial===lastSerial &&
        returnedToSlot(player) && !s.hidden && !s.loading && !s.syncing) {
      const elapsed=snapshot.time-seenTime,age=Math.round((.18-g.cooldown)*20)*.05;
      // At six steps a returned draw can already be finished while
      // the original heavy swing would still have time left.
      if (age>=0 && age+.1<=elapsed+.00001 && elapsed<=.30001 &&
          Math.abs(Math.max(0,.18-age)-g.cooldown)<.00001 &&
          Math.abs(g.cooldown-Math.max(0,priorCooldown-elapsed))>.00001) {
        endGesture();
        drawAge=age;
      }
    }
  }
  if (shared && active && !g.cycle && !relocated && !changedPlayer &&
      priorSeat && priorSeat===player.seat && (snapshot.localId??player.id)===player.id &&
      !s.hidden && !s.loading && !s.syncing && !s.zExit) {
    // A draw can expire before the first shot. One switch, a matching
    // magazine and a fresh report after the raise prove it completed.
    // Compare writer steps because event times travel as float32.
    if (drawAge===undefined && newGun && priorSlot!==g.slot && w.id!==12 &&
        priorGuns[g.slot]===w.id && priorTiers[g.slot]===w.tier &&
        g.serial>lastSerial && priorAmmo[g.slot]-w.ammo===g.serial-lastSerial &&
        (g.slot!==2 || g.serial===lastSerial+1) &&
        (((player.edges>>>24)-(priorEdges>>>24))&255)===1 &&
        events.some(e=>e.kind===101 && e.owner===player.id && e.weapon===w.id && e.tier===w.tier &&
          Math.round(e.at*20)>=Math.max(Math.round(seenTime*20)+5,snapshot.eventFloor??snapshot.frame-15) &&
          Math.round(e.at*20)<=snapshot.frame)) drawAge=.2;
    // A late reload can arrive with the magazine already out while
    // the guest is still looking down the sights. Only lower the lens
    // for whole steps since this reload began. Automatic reloads can
    // spend part of the first step on the magazine before the cue.
    if (focus>0 && g.reload && !priorReload && held===w.id && lastTier===w.tier &&
        priorSlot===g.slot && !((priorEdges^player.edges)>>>24)) {
      for (let i=events.length-1;i>=0;i--) {
        const e=events[i];
        if (e.kind!==107 || e.owner!==player.id || e.weapon!==w.id || e.tier!==w.tier) continue;
        const frame=Math.round(e.at*20),age=(snapshot.frame-frame)*.05;
        const lead=w.duration-g.reload-age;
        if (frame>Math.round(seenTime*20) && frame>=(snapshot.eventFloor??0) &&
            age>0 && lead>=-.00001 && lead<=.05001) {
          // displayAim already integrates this draw, which can span
          // more than one writer step on a slow device.
          const missed=Math.max(0,age-Math.max(0,dt-.05));
          focus=Math.min(focus,aimStep(1,w,false,missed));
        }
        break;
      }
    }
    // A guest can hold the last reloading pose until the first shot
    // arrives. Credit only the completed steps after a real refill.
    // A pickup, another action or a different magazine breaks the link.
    if (aim && heldAim && priorReload>0 && !g.reload && drawAge===undefined &&
        held===w.id && lastTier===w.tier && priorSlot===g.slot &&
        !((priorEdges^player.edges)>>>8)) {
      const steps=Math.round((snapshot.time-seenTime)*20);
      const age=steps-Math.ceil(priorReload*20-.00001);
      const loaded=Math.min(priorReserve,w.size-lastAmmo),spent=g.serial-lastSerial;
      if (age>0 && steps<=6 && loaded>0 && spent>=0 && spent<=age+1 &&
          w.ammo===lastAmmo+loaded-spent && w.reserve===priorReserve-loaded &&
          g.ads+.00001>=aimStep(0,w,true,age*.05))
        refillAge=age*.05;
    }
    // Vesper returns a full print before the four-step raise. A guest
    // can receive that return and the first shot together. Only age the
    // same paid slot, with its next tier and matching ammunition.
    if (priorCycle>0 && !g.reload && drawAge===undefined && held===w.id &&
        w.id!==12 && lastTier+1===w.tier && priorSlot===g.slot &&
        !((priorEdges^player.edges)>>>8)) {
      const steps=Math.round((snapshot.time-seenTime)*20);
      const age=steps-Math.ceil(priorCycle*20-.00001),spent=g.serial-lastSerial;
      if (age>0 && steps<=6 && spent>=0 && spent<=Math.max(0,age-3) &&
          w.ammo===w.size-spent && w.reserve===3*w.size) {
        // The paid print starts with a settled spring. A full crew can
        // evict its first report in one step. Require the exact impulse
        // after the four-step raise, including a live matching rocket.
        // Pending impacts can take the oldest rows of the ring. Only
        // recover from a shorter bank if every retained cue is fresh.
        const kept=events.length;
        if (spent===1 && age>=4 && kept>0 && snapshot.event-lastEvent>kept &&
            (kept===32 || snapshot.deferred?.length && kept===snapshot.events?.length)) {
          const report=missedFirstShot(snapshot,player,w,events,age-4,true);
          if (report) {
            events=[report,...events];
            if (typeof pointer!=='undefined' && pointer.touch) s.recoil=Math.max(s.recoil||0,w.id===2?1:.25);
          }
        }
        drawAge=age*.05;
        if (aim && g.ads+.00001>=aimStep(0,w,true,drawAge)) refillAge=drawAge;
      }
    }
    if (g.slot===2) s.zLauncherDraw=drawAge;
  }
  // A draw limits how far the sight could have risen. A fresh local
  // press or release still gets only this display frame's input time.
  const local=active?s.zGuestHand:null;
  if(local?.swap||local?.arrived){
    drawAge=local.first?0:undefined;
    s.zLauncherDraw=local.slot===2?drawAge:undefined;
  }
  // A Vesper print can replace a tier without changing the weapon ID.
  if (!local && active && g.draw && !g.cycle && lastTier!==w.tier && drawAge===undefined)
    drawAge=Math.max(0,.19-g.draw);
  const sightAge=drawAge===undefined?undefined:Math.max(0,drawAge-.19);
  if (sightAge!==undefined) focus=Math.min(focus,aimStep(0,w,true,sightAge));
  // Aim held at the machine belongs only to the returned print.
  const resume=newGun && drawAge!==undefined && !g.reload && !priorCycle;
  const ads=local?displayAim(local.gun,local,aim,dt,local.first,undefined,drawAge):
    displayAim(w,g,aim,dt,relocated || changedPlayer || held!==w?.id && !resume,
    resume?sightAge:refillAge,drawAge);
  if (relocated) {
    s.zContact=null;
    endGesture();
    screened.clear();warnAt=repeatAt=lastThreat=0;
    // A whole revive can pass between banks. Only restart remaining
    // contacts if the authority paused a timer while the device played.
    const elapsed=snapshot.time-seenTime;
    const paused=(old,left)=>old>0 && left>0 && old-left<elapsed-.1;
    if (paused(reloadLeft,g.reload) || paused(cycleLeft,g.cycle) ||
        g.post===1 && paused(rollLeft,g.postTime)) {
      combatSound(s,'cancel',0);
      retryBeats();
    }
  }
  // A new report gets at most 50 ms of travel on its first draw.
  // Older impulses still need the rest of a slow frame to settle.
  if (dt>.05 && (recoil.kick || recoil.recoil)) easeRecoil(Math.min(.75,dt-.05));
  if (active && !relocated && !s.hidden && !s.loading && !s.syncing &&
      (events.length===32 || shared && !changedPlayer && freshRound(snapshot,player,w,events))) {
    events=recoverReport(snapshot,player,w,events)||events;
  }
  events=resolveTide(s,snapshot,player,events,dt,combatSound);
  const guest=resolveGuestFire(s,snapshot,player,w,events);
  if(guest)events=guest.events;
  const replaced=shared && active && !relocated && g.reload && events.length===32 &&
    snapshot.event-lastEvent>32 && replacedReload(snapshot,player,w);
  if (replaced) magazine=null;
  priorSeat=shared && active?player.seat:0;
  if (priorSeat) {
    priorEdges=player.edges;priorSlot=g.slot;priorCharge=g.charge;priorCooldown=g.cooldown;
    priorReload=g.reload;priorReserve=w.reserve;priorCycle=g.cycle;
    priorGuns[0]=g.g0;priorGuns[1]=g.g1;priorGuns[2]=g.g2;
    priorTiers[0]=g.t0;priorTiers[1]=g.t1;priorTiers[2]=g.t2;
    priorAmmo[0]=g.a0;priorAmmo[1]=g.a1;priorAmmo[2]=g.a2;
  }
  lastPlayer=active?player.id:0;lastSerial=g?.serial||0;lastEvent=snapshot.event||0;
  lastPlacement=player?.respawn||0;
  lastAmmo=w?.ammo||0;
  const sameGun=active&&held===w.id;
  if (held!==(w?.id??-1)) {
    if (reloadLeft && active) combatSound(s,'cancelReload',0);
    s.zDischarge=second=null;
    clickAt=shotAt=-10;held=w?.id??-1;recoil.kick=recoil.recoil=reloadLeft=0;
  }
  let newest=0,first=0;
  if (active && events.length>1) for (let i=events.length-1;i>=0;i--) {
    const e=events[i];
    if (e.kind!==101 || e.owner!==player.id || e.weapon!==held) continue;
    first=e.at||0;
    if (!newest) newest=first;
  }
  for (let i=0;i<events.length;i++) effects(events[i],player,snapshot,events[i-1],relocated,newest,first);
  if (events.length && !s.hidden && !s.syncing && !s.loading) {
    shotLines(events,snapshot,active&&!relocated?held:-1,muzzleOffset,second?.at===time.now?second:null,s.streetLens);
  }
  listenPost(s,snapshot,player,w,combatSound);
  timedAudio(snapshot,player,w,shared);
  if (offer || g?.post===2) offerAudio(snapshot,player,w);
  if(sameGun&&!relocated&&!changedPlayer&&!g.cycle&&w.tier>lastTier&&
      s.zombies&&!s.hidden&&!s.loading&&!s.syncing&&!s.zExit&&!s.pendingReset)
    vesperSurge(player.x,player.y+1.15,player.z,w.tier);
  lastTier=w?.tier||0;
  if (active) warnRear(snapshot,player);
  let visualSerial=guest?.visual??g?.serial;
  if(guest?.shot){
    const {serial,gun,dir}=guest.shot;
    second=null;clickAt=-10;
    if(gun.id===2){
      // The launch sound, shoulder and exhaust belong to this display.
      // The elected writer alone owns the motor, impact and blast.
      const number=Math.imul(serial,0x9e3779b1);
      const low=(number^snapshot.seed^(Math.imul(player.id,1664525)>>>18))&16383;
      const seed=dir.seed=((number^0x9e3779b1)&~16383|low)>>>0;
      const motor=forecastLine(snapshot,player,gun,dir,muzzleOffset,serial);
      const bore=motor?.x!==undefined?motor:{x:dir.ox,y:dir.oy,z:dir.oz,dx:dir.dx,dy:dir.dy,dz:dir.dz};
      s.ignition=time.now;s.rocketSeed=seed;s.rocketYaw=seed&1?1:-1;
      const {x,y,z,dx,dy,dz}=bore;
      s.effects.push({k:20,m:0,p:1,owner:player.id,seed,x,y,z,dx,dy,dz});
    }else{
      shotAt=time.now;recoilFrame=recoilAge=0;recoil.kick+=58;
      combatSound(s,'fire',gun,gun.tier);
      forecastLine(snapshot,player,gun,dir,muzzleOffset,serial);
    }
    if(typeof pointer!=='undefined'&&pointer.touch)s.recoil=Math.max(s.recoil||0,gun.id===2?1:.25);
  }else if(guest&&typeof pointer!=='undefined'&&pointer.touch){
    for(const e of events)if(e.owner===player.id&&e.kind===101&&!e.predicted&&!e.stowed&&e.weapon!==12)
      s.recoil=Math.max(s.recoil||0,e.weapon===2?1:.25);
  }
  if(second && active && !s.loading && !s.syncing && !s.hidden && !s.zExit){
    const elapsed=time.now-second.at;
    if(second.at!==shotAt || second.serial!==g.serial || second.gun!==w.id ||
        second.owner!==player.id || second.life!==player.respawn || g.cycle || player.knifeUntil>snapshot.time ||
        !(elapsed>=0 && elapsed<=.125))second=null;
    else if(elapsed>=.04999){
      nextLine(second,muzzleOffset,s.streetLens);
      shotAt=time.now;recoil.kick+=58;recoilAge=0;second=null;
    }else visualSerial--;
  }
  const isRocket=w?.id===2;
  const shotAge=isRocket?time.now-s.ignition:time.now-(shotAt-.005);
  const flashSpan=w?.energy==='comet'?.145:isRocket?.21:w?.energy==='blade'?.16:.095+(w?.tier||0)*.011;
  const yaw=s.streetLens?.eye?.look?.turn;
  const hasGlow=active&&w&&!g.cycle&&!(player.knifeUntil>snapshot.time)&&Number.isFinite(yaw)&&
    (w.tier>0||w.energy==='comet'||w.energy==='blade'||isRocket);
  const firing=hasGlow&&shotAge>=0&&shotAge<flashSpan;
  const aura=hasGlow&&(w.tier>0||w.energy==='comet'||w.energy==='blade');
  const floorFlash=firing||aura?{x:player.x,z:player.z,yaw,gun:w,age:firing?shotAge:undefined,aura}:null;
  flightView(snapshot,snapshot.localId??player?.id,floorFlash);
  if (!active || s.loading || s.syncing || s.hidden) {
    s.zDischarge=second=null;
    hideWeapon();return;
  }
  // The station score runs between quiet 10 Hz banks. Advance the
  // preview at most one interval and hold its furthest contact when
  // a late packet arrives. Only the writer can reveal or return a gun.
  if (g.post===1 || g.cycle) {
    const lead=Math.min(.1,Math.max(0,time.now-lastFrame));
    if (g.post===1) {
      if (!postView || postView.seed!==g.seed) {
        const {post,postTime,seed,g0,g1,declined,misses,prize}=g;
        postView={post,postTime,seed,g0,g1,declined,misses,prize};
      }
      postView.postTime=Math.min(postView.postTime,g.postTime-lead);
    }
    if (g.cycle) lowerLeft=Math.min(lowerLeft,g.cycle-lead);
  }
  // Last Ride Out has no launcher rig. Let its isolated blade show
  // during a launcher swipe, then restore Aftershock's own first-person tube.
  const knifeLeft=s.zKnifeLeft??Math.max(0,(player.knifeUntil||0)-snapshot.time);
  const knifeOnly=(s.zPendingSwap??g.slot)===2 && knifeLeft>0;
  if (s.zVergeDraw>=.19 || ((s.zPendingSwap??g.slot)===2 && !knifeOnly) || g.cycle>0 && lowerLeft<=2.8-.23) {
    hideWeapon(postView||g,snapshot);return;
  }
  easeRecoil(Math.min(.05,dt));
  // A swap away and back can replace the magazine without changing
  // the visible timer. The hand needs the start cue even when muted.
  const reloadStart=replaced || g.reload && events.length && events.some(e=>e.owner===player.id &&
    e.weapon===w.id && e.tier===w.tier && (e.kind===107 || e.kind===108));
  const hand=knifeOnly?{...w,...stats(0),energy:undefined,knifeOnly:true}:w;
  // Date the first visible packet inside the source's white-hot core,
  // independent of the writer rate, transport lag or a long local frame.
  // The contact and gun report still share their original receipt time.
  const tide=w.id===12?s.zTideHand:null;
  if(tide?.first){clickAt=-10;shotAt=tide.time-.024;}
  const bladeContact=w.id===12&&bladeHit?.shot===shotAt?bladeHit.at:undefined;
  const firstPerson=!knifeOnly&&w.id!==12&&shotAt>-10;
  const visualShot=firstPerson?shotAt-.005:shotAt;
  if(firstPerson&&shotAt===time.now&&s.zDischarge?.at!==visualShot){
    s.zDischarge={at:visualShot,serial:g.serial,visualSerial,guest:!!guest?.shot,owner:player.id,life:player.respawn,
      seed:snapshot.seed,gun:w.id,pistol:!!w.frame,ads};
  }
  // The original hand lowers through the normal 190 ms draw arc, then
  // rises again from the same pose. It owns no separate weapon state.
  // The original uses smoothstep(0, .19, g.draw). Treat this as
  // a pose only. A real equip still owns its one-shot draw receipt.
  const u=s.zVergeDraw/.19,handoff=u*u*(3-2*u);
  presentWeapon({...hand,handoff,tossAt:throwAt(snapshot,player),bladeContact,knifeUntil:knifeLeft?snapshot.time+knifeLeft:0,drawAge,reloadStart,clickAt,lift:s.zLift||0,landed:s.zLanded??-1,
    serial:visualSerial,shotAt:visualShot,charge:tide?.charge??g.charge,combo:tide?.combo??g.combo,heavy:tide?tide.combo===0:g.cut<0,recoil:recoil.recoil,ads,cycle:g.cycle?lowerLeft:0,
    upgraded:w.tier>0,reloading:!!g.reload,reload:g.reload && w.duration?1-g.reload/w.duration:0},dt,postView||g,snapshot);
}
