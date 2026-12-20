import {state as s,say} from '../state.js';
import {pad,steadyAxis,blockTriggers,fence} from './pad.js';
import {retireClick,retireSeatFire} from './bindings.js';
import {leaveDriver} from './driver.js';
import {aim,restart,clearance} from '../mover.js';
import {resetHook} from '../hook.js';

const clamp=v=>v<0?0:v>1?1:v;
const waitForCar=1.85;
function ease(v){const a=clamp(v);return a*a*(3-2*a);}
function turnGap(d){return d-2*Math.PI*Math.round(d/(2*Math.PI));}
// Fill the frames between solver reports, with at most 50 ms of
// prediction. Input windows always use the unmodified race report.
function viewTick(tick,previous,dt){
 if(tick<0||previous<0)return tick;
 return Math.min(tick+3,Math.max(tick,previous+60*dt));
}
let deck=null;
// The car continues behind Pause. Read the current report there too,
// without borrowing a pending launch from a different car or driver.
export function raceStage(q){
 if(!q)return 'waiting';
 if(q.owner!==s.owner)return 'watch';
 const same=deck&&deck.car===q.id&&deck.owner===q.owner;
 if(q.done>=0)return !q.ready?'end':same&&time.now<deck.fireAt?'firing':'tower';
 if(q.crossed&&q.z< -81)return same&&time.now<deck.relayUntil?'queued':'queue';
 if(q.burn>=0)return 'air';
 if(q.stage==='rolling')return same&&time.now<deck.launchUntil?'launching':'rolling';
 return q.stage==='ready'?'ready':'air';
}
// The world can post a newer picture between walk and the HUD. Use
// its cue for the next press. A different seat needs its camera first.
export function pictureRace(q){
 const same=q&&deck&&deck.car===q.id&&deck.owner===q.owner;
 const action=same?raceStage(q):'waiting';
 if(deck&&deck.action!==action){
  if(!same)cancelRelay();
  else if(action!=='tower')deck.relayUntil=0;
  if(deck.action!=='queue'||action!=='tower'){
   blockTriggers(true);retireClick(pointer.buttons&1);s.touch.seatChange=true;
  }
  deck.action=action;
 }
 return action;
}
// The short relay buffer belongs to this press. A pause or handoff
// must not carry it over to the tower's detonation window.
export function cancelRelay(){
 if(deck){deck.relayUntil=0;deck.throttle=false;}
}
export function idleRace(issue){
 const q=s.status?.road?.run||s.racing;
 if(!deck||q?.owner!==s.owner||q.done>=0||q.id!==s.racing?.id)return;
 const {x,y,z}=deck.sent;
 if(!x&&!y&&!z)return;
 deck.sent={tool:22,x:0,y:0,z:0,alt:false,dx:0,dz:0};
 issue(deck.sent);
}
export function standDown(){
 if(deck)s.touch.fly=false;
 deck=null;s.racing=null;s.racePending=false;s.roll=0;
}
export function cancelRaceRequest(issue){
 if(!deck)return;
 // Respawn runs before the race camera. A spectator can become the
 // driver on this frame, or the previous driver can lose the car.
 const race=s.status?.road?.run||s.racing;
 if(!race&&s.racePending)leaveDriver(issue,deck.began+waitForCar);
 else if(race?.owner===s.owner)leaveDriver(issue,time.now,race);
 standDown();
}
function open(now){
 deck={stamp:s.resetTick,began:now,throttle:false,pressed:false,camera:0,
  sent:{x:0,y:0,z:0},active:false,launchUntil:0,relayUntil:0,fireAt:0};
}
function leave(p,c,look){
 p.x=c.x;p.y=Math.max(.14,c.y-1.65);p.z=c.z;
 s.driving=false;s.driveVehicle=null;s.cinema=0;s.fly=false;s.tool=0;
 s.wait=.25;s.zoom=0;s.ignition=-10;s.surge=.31;s.step=s.walkSpeed=0;
 standDown();restart();clearance(p,look,true);
}
// Hold the crossing in view whichever way the train breaks.
function crossing(x,c,look,hold){
 const east=15.14,high=13.84,south=-10.37;
 if(hold===1){
  c.x=east;c.y=high;c.z=south;s.cinema=.971;s.roll=0;
 }else{
  c.x+=(east-c.x)*hold;c.y+=(high-c.y)*hold;c.z+=(south-c.z)*hold;
  s.cinema+=(.971-s.cinema)*hold;
 }
 const dx=c.x-x,dz=c.z+29.125;
 const turn=Math.atan2(dx,dz),tilt=Math.atan2(7.36-c.y,Math.sqrt(dx*dx+dz*dz));
 if(hold===1){look.turn=turn;look.tilt=tilt;}
 else{look.turn+=turnGap(turn-look.turn)*hold;look.tilt+=(tilt-look.tilt)*hold;}
}
// Follow the measured roof, including the side that started to fall.
function tower(q,c,look,dt,bank,pull,off,dx,dz){
 const follow=1-Math.exp(-dt*4.3);
 deck.roof+=(q.roof-deck.roof)*follow;
 deck.roofX+=(q.roofX-deck.roofX)*follow;
 deck.roofZ+=(q.roofZ-deck.roofZ)*follow;
 deck.wide+=(deck.camera-deck.wide)*follow;
 const fall=ease((57-deck.roof)/49),wide=deck.wide;
 const arc=bank*ease(deck.demo/540),eye=(q.x<13.25?-1:1)*(.582-arc*.77-wide*.464);
 const distance=72.5+5*fall+4*wide,above=15+9.3*arc+12.7*fall+wide*18;
 const x=Math.sin(eye)*distance,z=Math.cos(eye)*distance;
 const eyeX=13.25+Math.max(-34,Math.min(34,deck.roofX-13.25))*.61+x;
 const eyeZ=-103.15+Math.max(-34,Math.min(34,deck.roofZ+103.15))*.55+z;
 const rise=Math.max(7.4,deck.roof*.47+1.04)-above,fov=1.103-.311*fall;
 if(pull===1){
  c.x=eyeX;c.y=above;c.z=eyeZ;
  look.turn=eye;look.tilt=Math.atan2(rise,distance);
  s.cinema=fov;s.roll=0;return;
 }
 // Blend the two sightlines along with the camera. A relay queued
 // from the dash must never aim straight down at the car's centre.
 const focus=Math.max(4.89,off)*(1-pull);
 const ax=dx*focus+x*pull,az=dz*focus+z*pull;
 const ay=Math.tan(look.tilt)*focus+rise*pull;
 c.x+=(eyeX-c.x)*pull;c.y+=(above-c.y)*pull;c.z+=(eyeZ-c.z)*pull;
 look.turn=Math.atan2(ax,az);look.tilt=Math.atan2(ay,Math.sqrt(ax*ax+az*az));
 s.cinema+=(fov-s.cinema)*pull;s.roll*=1-pull;
}
function beam(q,v,c,look,dt){
 // Use the same body pose as the car on the screen, including
 // intermediate pictures between two complete rig updates.
 const i=q.id*4,live=q.done<0&&s.bounds[i+3]>.1;
 const x=live?s.bounds[i]:q.x,y=live?s.bounds[i+1]:q.y,z=live?s.bounds[i+2]:q.z;
 const now=time.now,hit=q.done>=0,bank=me.reduceMotion?0:1;
 s.step=0;s.waterfront=z< -57;
 if(hit&&deck.hit==null){
  deck.hit=now-q.done/60;
  if(q.done<6){s.surge=.75;s.kick=.022;s.shake=Math.max(s.shake,.009);}
 }
 const elapsed=hit?now-deck.hit:0,rail=hit&&q.reason==='rail';
 if(rail&&elapsed>=1.84){s.walkSpeed=0;return crossing(x,c,look,1);}
 deck.demo=viewTick(q.demo,deck.demo,dt);
 const pull=deck.demo>=0?(bank?ease(deck.demo/(60*1.87)):1):0;
 if(pull===1){s.walkSpeed=0;return tower(q,c,look,dt,bank,pull);}
 // Smooth the speed report and heading only. Filtering the chassis
 // position again would leave the car ahead of the lens on launch.
 const follow=1-Math.exp(-dt*11);
 deck.speed+=(clamp(q.speed/27)-deck.speed)*follow;
 const speed=deck.speed;
 s.walkSpeed=hit?0:8.27*speed;
 if(v&&!hit&&v.dx*v.dx+v.dz*v.dz>.001){
  const head=Math.atan2(-v.dx,-v.dz);
  deck.heading+=turnGap(head-deck.heading)*follow;
 }
 deck.burn=viewTick(q.burn,deck.burn,dt);
 const burst=deck.burn<0?0:ease(deck.burn/22),impact=hit?ease(elapsed/1.3):0;
 // A low launch can strike the locomotive instead of clearing it.
 // Keep that camera in the open street. A high pass clears the corner
 // of Survey House on the swing to the right of the elevated line.
 const pass=bank*burst*ease((-z-13)/16)*(1-ease((-z-42)/27));
 const sweep=pass*ease((y-11.24)/3.49)*(1-impact);
 // Run the same short move in reverse when leaving the dash, including
 // a collision during a switch. Reduced motion keeps the direct cut.
 const dash=deck.camera===1&&!hit;
 deck.dash=bank?clamp(deck.dash+(dash?dt:-dt)/.24):+dash;
 let chase=1-ease(deck.dash);
 // A late burn can carry the car *under* the crossing. Tuck in
 // before the rising arm catches the two girders in quick succession.
 if(deck.burn>0&&z< -18&&z> -44&&y<11.24){
  const approach=ease(Math.min((-z-18)/10,deck.burn/16));
  const low=approach*(1-ease((-z-33)/11))*(1-ease((y-6.3)/4.94));
  chase*=1-.94*low*(1-impact);
 }
 const yaw=deck.heading+(rail?turnGap(-deck.heading)*impact:0)+chase*sweep*1.025;
 const dx=Math.sin(yaw),dz=Math.cos(yaw);
 const retreat=hit?ease(elapsed/2.1):0;
 const back=4.89+speed*1.46+burst*1.24+sweep*2.43+impact*4.34+retreat*4.6;
 const height=1.07+speed*.89+burst*.93+sweep*2.16+impact*2.27+retreat*.97;
 // Trace the actual arm from the dash, including close walls. Fold
 // immediately on contact, then ease out as debris clears the view.
 const reach=back-.05,rise=height-1.13;
 let clear=1;
 if(chase>0&&(!hit||q.reason!=='tower'&&!rail)){
  const l=Math.sqrt(reach*reach+rise*rise),travel=l*chase;
  const obstacle=aim(x+dx*.05,y+1.13,z+dz*.05,dx*reach/l,rise/l,dz*reach/l,travel+.2,q.id);
  // A zero distance means the pivot itself is inside the wreck.
  // Folding onto that point would bury the lens in the same solid.
  if(obstacle)clear=obstacle.d>0?clamp((obstacle.d-.2)/travel):deck.arm;
 }
 // A clearing wall must not pull against a move into the dash.
 if(!chase||clear<deck.arm)deck.arm=clear;
 else if(!dash)deck.arm+=(clear-deck.arm)*follow;
 const arm=chase*deck.arm,off=.05+reach*arm;
 c.x=x+dx*off;c.y=y+1.13+rise*arm;c.z=z+dz*off;
 const tip=burst*(1-ease((-z-45)/35));
 const driver=-.035+.155*tip;
 const aimY=Math.atan2(.39-height,back)+.049+.044*tip-.041*sweep-impact*.135;
 look.turn=yaw;look.tilt=driver+(aimY-driver)*arm;
 s.cinema=1.03+(.855+.092*speed+.052*burst-.159*sweep-1.03)*arm;
 s.roll=bank*(sweep*.044+burst*.019*(1-impact)*Math.sin(now*2.1));
 if(rail)crossing(x,c,look,ease(elapsed/1.84));
 if(pull>0)tower(q,c,look,dt,bank,pull,off,dx,dz);
}
export function chase(t,a,touch,p,c,look,dt,issue,restore){
 const now=time.now;
 if(deck&&deck.stamp!==s.resetTick){
  // A race can outlast its car. Release its camera before street
  // traffic tries to dismount us from a vehicle that no longer exists.
  if(s.racing){retireSeatFire(a,touch);leave(p,c,look);return true;}
  standDown();
 }
 const request=a.train.pressed&&a.run.held||touch.race||s.retryCar;
 touch.race=false;
 if(request&&!s.playing&&!s.syncing&&!s.carrying&&!s.onboard&&(!s.driving||deck)){
  s.retryCar=false;
  if(!deck){
   open(now);s.station=s.rail=s.north=-1;s.scan=false;
   resetHook();restart();
   if(!s.status?.road?.run){s.racePending=true;issue({tool:33});}
  }
 }
 if(!deck)return false;
 if(s.playing||s.syncing||s.pendingReset)return true;
 const q=s.status?.road?.run;
 const exit=a.det.pressed||touch.use||a.hijack.pressed||touch.hijack;
 if(!q){
  // A mouse or thumb can take over from a pad while waiting. A hold
  // seen here is not a fresh Start, Launch or Detonate on assignment.
  if(a.fire.pressed||a.fire.held||touch.fire||pointer.buttons&1)retireSeatFire(a,touch);
  if(exit&&s.racePending){
   touch.use=touch.hijack=false;
   cancelRaceRequest(issue);say('Left Redline');return true;
  }
  if(s.racing){
   // Keep the last view, but never a latched throttle or relay, even
   // after a mouse or thumb takes over. Spectators just leave.
   cancelRelay();idleRace(issue);
   deck.action='waiting';touch.fly=false;touch.seatChange=true;
   if(exit){
    touch.use=touch.hijack=false;
    if(s.racing.owner===s.owner)leaveDriver(issue);
    leave(p,c,look);
   }
   return true;
  }
  if(now-deck.began>waitForCar){
   if(s.racePending)s.padLateSeat={name:'Redline',until:deck.began+waitForCar};
   standDown();s.driving=false;s.cinema=0;say('Car unavailable   ·   Back on foot');
  }
  return true;
 }
 const arrival=s.racePending&&!pad.active;
 s.racePending=false;
 const mine=q.owner===s.owner,v=s.status.road.vehicles?.find(r=>r.id===q.id);
 if(!deck.active){
  deck.active=true;s.ignition=-10;s.carrying=false;s.breech=false;s.squeezed=false;
  s.north=s.station=s.rail=-1;s.fly=false;s.zoom=0;s.scan=false;
  s.tool=9;s.map=0;s.cycle=0;
 }
 s.driving=true;s.racing=q;s.driveVehicle=v||null;s.tool=9;
 const changed=deck.car!==q.id||deck.owner!==q.owner;
 if(changed){
  cancelRelay();deck.launchUntil=deck.fireAt=0;
  deck.sent={x:0,y:0,z:0};deck.hit=null;deck.burn=deck.demo=-1;
  deck.heading=v&&v.dx*v.dx+v.dz*v.dz>.001?Math.atan2(-v.dx,-v.dz):0;
  deck.speed=clamp(q.speed/27);deck.arm=1;deck.dash=q.done<0?deck.camera:0;
  deck.roof=q.demo>=0?q.roof:61;deck.roofX=q.roofX??13.25;deck.roofZ=q.roofZ??-103.15;
  deck.wide=deck.camera;
 }
 const action=raceStage(q),recovering=deck.action==='waiting';
 if(action!=='queued'&&action!=='tower')deck.relayUntil=0;
 // Queue and Detonate share one target. A tap on the last approach
 // frame can still land at impact. Never carry it into another car.
 const sameTarget=deck.action==='queue'&&action==='tower';
 const newAction=changed||deck.action!==action&&!sameTarget;
 deck.car=q.id;deck.owner=q.owner;
 const trigger=!!(a.fire.held||a.fire.pressed||touch.fire);
 // Preserve a fresh desktop or thumb press on the initial grant.
 // A held-only binding, including a late Mouse0, is never a press.
 const tap=(!newAction||arrival)&&!deck.pressed&&(a.fire.pressed||touch.fire);
 deck.pressed=trigger;
 if(newAction){
  blockTriggers(true);touch.seatChange=true;
  if(!arrival)retireClick(pointer.buttons&1);
 }
 if((changed||recovering)&&!arrival){
  if(pad.active)fence(true);
  a.move.right=a.move.forward=0;
 }
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.resetSent=true;s.reset=0;s.retryCar=mine;time.scale=1;
  standDown();s.driving=false;s.cinema=0;restore();return true;
 }
 if(exit){
  touch.use=touch.hijack=false;
  // The same vehicle also appears in street traffic. Ignore its old
  // owner record while the exit is in transit.
  if(mine)leaveDriver(issue);
  leave(p,c,look);return true;
 }
 if(a.fly.pressed||touch.fly){deck.camera=1-deck.camera;touch.fly=false;}
 if(tap&&action==='queue')deck.relayUntil=now+.62;
 if(action==='tower'&&(tap||now<deck.relayUntil)){
  issue({tool:35});deck.fireAt=now+.45;deck.relayUntil=0;
 }
 if(mine&&q.done<0){
  // The course has a hard stop. Send each change once and retain
  // it until the driver brakes or steers. There is no stream of
  // identical heartbeats for the other players to wait on.
  const gas=a.move.forward,airborne=q.burn>=0||action==='launching';
  if(!airborne&&(gas>.1||tap&&q.stage==='ready'))deck.throttle=true;
  if(gas<-.1)deck.throttle=false;
  const prior=deck.sent,z=steadyAxis(a.move.right,prior.z);
  const x=airborne?prior.x:deck.throttle?1:gas<-.1?steadyAxis(gas,prior.x):0;
  const y=airborne?prior.y:a.jump.held||touch.jump?1:0;
  if(x!==prior.x||y!==prior.y||z!==prior.z){
   deck.sent={tool:22,x,y,z,alt:false,dx:0,dz:0};
   issue(deck.sent);
  }
  if(tap&&action==='rolling'){
   // A rejected burn can leave the car rolling. Offer a new pull
   // after the reply window. Never resend on the driver's behalf.
   deck.launchUntil=now+.45;issue({tool:34});
   s.surge=1.08;s.shake=Math.max(s.shake,.006);s.kick=.017;
  }
 }
 deck.action=raceStage(q);
 if(deck.action!==action||action==='launching'||action==='firing'||action==='queued'){
  blockTriggers(true);touch.seatChange=true;retireClick(pointer.buttons&1);
 }
 beam(q,v,c,look,dt);
 t.at.x=q.x;t.at.y=q.y;t.at.z=q.z;t.rotation.y=look.turn;
 if(t.suit!==undefined){t.suit.mode=0;t.suit.weapon=9;}
 return true;
}
