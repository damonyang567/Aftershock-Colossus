import {state as s,say} from '../state.js';
import {pad,steadyAxis,blockTriggers,fence} from './pad.js';
import {retireClick} from './bindings.js';
import {restart} from '../mover.js';
let seat=null;
// Contact and a late hit change the timing cue, not the charge.
// A missing reply permits a new press, never an automatic retry.
export function craneStage(q){
 if(!q)return 'waiting';
 if(!q.owner)return 'connecting';
 if(q.owner!==s.owner)return 'watch';
 if(!q.line||q.cut>=0)return 'end';
 if(seat&&seat.operator===q.owner&&seat.body===q.id&&time.now<seat.reply){
  return q.id?'firing':'starting';
 }
 return q.id?'swing':q.stage==='ready'?'ready':'waiting';
}
// The solver may post a hanging load between walk and the HUD.
// Remember scalar IDs even when the report is updated in place.
export function pictureCrane(q){
 // A returning operator needs a live camera sample before taking input.
 const grant=q?.owner===s.owner&&seat&&(seat.operator!==q.owner||seat.lostAt!=null);
 const action=grant?'waiting':craneStage(q);
 if(seat&&(seat.action!==action||seat.target!==q?.id||seat.shown!==q?.owner)){
  if(seat.target!==q?.id||seat.shown!==q?.owner)s.touch.craneChange=true;
  seat.action=action;seat.target=q?.id;seat.shown=q?.owner;
  blockTriggers(true);retireClick(pointer.buttons&1);s.touch.seatChange=true;
 }
 return action;
}
export function idleCrane(issue){
 const q=s.status?.derrick||s.breaker;
 if(!seat||!q?.line||q.owner!==s.owner||seat.body!==q.id||!(seat.x||seat.z))return;
 seat.x=seat.z=0;issue({tool:39,x:0,z:0});
}
export function releaseCrane(issue){
 const q=s.status?.derrick||s.breaker;
 if(!seat||!q?.line)return;
 // An unstarted swing reserves the crane for its operator. The
 // ordinary release also cancels a request still awaiting its echo.
 if(!q.id&&(q.owner===s.owner||!q.owner&&seat.request))issue({tool:40});
 else idleCrane(issue);
}
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const t=sat(x);return t*t*(3-2*t);};
export function offCrane(){
 if(seat){s.touch.fly=false;s.driving=false;s.cinema=0;s.driveVehicle=null;}
 seat=null;s.breaker=null;s.roll=0;
}
function frame(q,c,look,dt){
 const i=q.id*4,live=q.id&&q.line&&s.bounds?.[i+3]>.1;
 const x=live?s.bounds[i]:q.x,y=live?s.bounds[i+1]:q.y,z=live?s.bounds[i+2]:q.z;
 const a=ease((q.flight+1)/169);
 const swing=ease((50.55-x)/20.5);
 const boom=q.burst>=0||q.cut>=0;
 const recede=boom?ease((Math.max(q.cut,q.burst)-10)/129):0;
 const end=boom?ease((Math.max(q.cut,q.burst)-58)/171):0;
 const cockpit=seat.cam;
 const fall=1-ease((q.height-7)/52),lift=q.direct?1:0;
 const gain=1-Math.exp(-dt*4.2);
 seat.orbit+=((cockpit?1:0)-seat.orbit)*gain;
 seat.fall+=(fall-seat.fall)*gain;
 const alt=seat.orbit;
 let X=x+4.79+2.05*swing,Y=y+1.44+.51*swing,Z=z+8.96+1.4*swing;
 let dx=x-4.04+2.6*swing,dy=y-.56+.97*swing,dz=z-.37;
 let fov=.912+.213*a;
 const narrow=sat((1.18-canvas.width/Math.max(1,canvas.height))/.76);
 dx+=(x-dx)*narrow*.52;
 fov+=.047*narrow;
 if(cockpit){
  X=x+3.76;Y=y+1.71;Z=z+2.61;
  dx=x-2.74;dy=y-.55;dz=z-1.86;fov=1.229;
 }
 X+=(60+(10+17*alt)*end-X)*recede;Y+=(13.75+(10+17*alt+11*seat.fall)*end-Y)*recede;
 Z+=(-76.21+(24.5-22*alt+13*narrow)*end-Z)*recede;
 dx+=(24.562-8.3*end+(q.high?-16:14)*seat.fall*end-dx)*recede;
 dy+=(7.94+(6+15*lift*(1-seat.fall)-6*seat.fall)*end-dy)*recede;
 dz+=(-101.147-dz)*recede;fov+=(1.023+.047*end-.144*seat.fall*end-fov)*recede;
 c.x=X;c.y=Y;c.z=Z;
 look.turn=Math.atan2(X-dx,Z-dz);
 look.tilt=Math.atan2(dy-Y,Math.hypot(dx-X,dz-Z));
 s.cinema=fov;s.step=s.walkSpeed=0;s.waterfront=true;
 if(q.hit>=0&&!seat.impact){
  seat.impact=true;if(!me.reduceMotion){s.kick=.027;s.shake=Math.max(s.shake,.016);s.surge=.64;}
 }
 if(boom&&!seat.burst){
  seat.burst=true;if(!me.reduceMotion){s.kick=.03;s.shake=Math.max(s.shake,.036);s.surge=1.17;}
 }
}
export function derrickView(t,a,touch,p,c,look,dt,issue,restore){
 const q=s.status?.derrick;
 if(seat&&seat.reset!==s.resetTick)offCrane();
 const enter=touch.crane||a.tower.pressed&&a.run.held||s.retryCrane;
 touch.crane=false;
 if(enter&&!s.playing&&!s.syncing&&!s.driving&&!s.carrying&&!s.onboard&&!s.guiding){
  s.retryCrane=false;
  if(!q){say('Derrick out of action   ·   Back next round');return true;}
  if(!seat){
   seat={since:time.now,cam:0,orbit:0,fall:0,reset:s.resetTick,pressed:false,reply:0,burst:false,x:0,z:0};
   s.north=s.rail=s.station=-1;s.scan=false;s.tool=9;s.fly=false;s.ignition=-10;s.zoom=0;s.breech=s.squeezed=false;
   s.driving=true;s.driveVehicle=null;restart();
   if(!q.owner){seat.request=true;issue({tool:36});}
  }
 }
 if(!seat)return false;
 if(s.syncing||s.playing||s.pendingReset)return true;
 const mine=q?.owner===s.owner;
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.resetSent=true;s.reset=0;s.retryCrane=mine;time.scale=1;
  offCrane();restore();return true;
 }
 const exit=a.det.pressed||a.hijack.pressed||touch.hijack||touch.use;
 if(!q&&!exit){
  // A missing report need not mean the rope parted. Stop the
  // hoist once. The spectator guard fences the returning controls.
  idleCrane(issue);seat.action='waiting';touch.fly=false;
  seat.lostAt??=time.now;
  if(time.now-seat.lostAt<.45)return true;
 }
 const expired=q&&!q.owner&&time.now-seat.since>2.88;
 if(!q||exit||expired){
  touch.use=touch.hijack=false;
  releaseCrane(issue);
  if(expired)say('Rig unavailable   ·   Back next round');
  p.x=c.x;p.y=c.y-1.65;p.z=c.z;
  offCrane();s.tool=0;s.fly=true;s.wait=.28;restart();return true;
 }
 const reassigned=seat.operator!==q.owner||seat.body&&seat.body!==q.id||seat.lostAt!=null;
 // A brief gap stops motion but cannot shorten the reply deadline.
 if(seat.operator!==q.owner||seat.body!==q.id)seat.reply=0;
 seat.lostAt=null;
 if(q.owner)seat.request=false;
 seat.operator=q.owner;seat.body=q.id;
 s.breaker=q;s.driving=true;s.tool=9;
 if(a.fly.pressed||touch.fly){seat.cam=1-seat.cam;touch.fly=false;}
 const action=craneStage(q);
 const pictured=action===seat.action&&seat.target===q.id&&seat.shown===q.owner;
 // A held hoist arrow can also report Mouse0. Keep the other thumb's
 // BLAST box, a real keyboard press and a controller pull independent.
 const echo=pointer.touch&&(touch.jump||touch.lower)&&a.fire===t.walk.fireAux;
 const press=pictured&&!seat.pressed&&(touch.fire||!echo&&a.fire.pressed);
 seat.pressed=!!(touch.fire||!echo&&(a.fire.pressed||a.fire.held));
 if(reassigned){
  seat.x=seat.z=0;
  if(pad.active)fence(true);
  a.move.right=a.move.forward=0;
 }
 if(mine&&q.line){
  if(press&&(action==='ready'||action==='swing')){
   seat.reply=time.now+.45;issue({tool:q.id?38:37});
  }
  const hoist=!reassigned&&(+!!touch.jump-+!!touch.lower);
  const x=hoist||steadyAxis(a.move.forward,seat.x),z=steadyAxis(a.move.right,seat.z);
  // breaker.js releases a crane input after 220 simulation ticks.
  // Renew a steady hold before then, never an idle or paused stick.
  const renew=pad.active&&(x||z)&&time.now>=seat.refresh;
  if(q.id&&(seat.x!==x||seat.z!==z||renew)){
   seat.x=x;seat.z=z;seat.refresh=time.now+2.5;issue({tool:39,x,z});
  }
 }
 pictureCrane(q);
 frame(q,c,look,dt);
 t.at.x=q.x;t.at.y=q.y;t.at.z=q.z;t.rotation.y=look.turn;
 if(t.suit!==undefined){t.suit.mode=0;t.suit.weapon=9;}
 return true;
}
