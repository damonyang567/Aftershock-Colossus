import {say,state as s} from '../state.js';
import {restart} from '../mover.js';
import {resetHook} from '../hook.js';
import {pad,blockPartialTriggers} from './pad.js';
const clamp=t=>Math.min(1,Math.max(0,t));
const swing=t=>{const x=clamp(t);return x*x*(3-2*x);};
let view=null,stamp=-1,armedUntil=-1,locked=false,release=false,operator,hudHidden;
export function armingSeconds(){
 return Math.max(0,Math.ceil(armedUntil-time.now));
}
function end(){
 if(view){s.cinema=0;view=null;blockPartialTriggers();}
 s.blockView=false;
}
export function resetCircuit(){
 end();locked=false;release=false;s.holdCity=0;armedUntil=-1;s.cityConfirm=false;
}
// A report can replace the countdown between walk and the HUD, then
// disappear again. Keep the input reserved until walk retires the pull.
export function circuitLost(){
 if(!s.cityConfirm&&!s.holdCity)return false;
 if(s.owner!==operator||stamp!==s.resetTick||s.game!==2||s.status?.block||
    !!(s.hidden||s.showStats)!==hudHidden||s.reset||s.respawn||s.lobby||!s.ready||s.loading||s.entering||
    s.syncing||s.pendingReset||s.playing||s.armory||s.bindingOpen||s.help||s.padPanel){
  armedUntil=-1;
  if(s.holdCity){s.holdCity=0;locked=true;}
 }
 return s.cityConfirm&&armedUntil<=time.now;
}
// A cut to a clear vantage point, followed by one continuous flight.
// Only the person holding the enable switch opts in. Turning or moving
// releases it at the current position. All the other players keep
// their own sight lines, including a driver or a pilot at street level.
function survey(p,look,a,touch,now,dt){
 const q=s.status?.block;
 if(!view)return;
 // Both pad axes already passed their dead zones. A fixed angle per
 // frame made the same fine pan release at 30 Hz and stick at 120 Hz.
 const move=Math.abs(a.move.right)+Math.abs(a.move.forward)>(pad.active?.02:.05)||a.jump.held||a.lower.held||touch.lower||touch.jump;
 const changed=pad.active?Math.abs(pad.yaw)+Math.abs(pad.pitch)>(pad.standard?0:.008*dt):
  Math.abs(look.turn-view.yaw)+Math.abs(look.tilt-view.tilt)>.004;
 if(changed||move||a.fire.pressed&&!release||a.alt.pressed||a.det.pressed||touch.fire&&!release||touch.use||a.site.pressed||a.tower.pressed||a.train.pressed||
  s.onboard||s.driving||s.playing||s.slow&&s.reset>0||!s.fly||s.station>=0||s.north>=0||s.rail>=0||
  (q?q.seed!==view.seed||q.tick>808:now-view.start>2.1)){
  end();return;
 }
 // Track the time the structure has actually lived through. In a
 // crowded frame a fixed duration wall clock would outrun the fall.
 if(q){
  const target=q.tick/60;
  view.elapsed=Math.min(target+.025,Math.max(view.elapsed,view.elapsed+dt*(1+Math.max(-.7,Math.min(.53,4*(target-view.elapsed))))));
 }else view.elapsed=Math.min(-2.96,view.elapsed+dt);
 const t=view.elapsed,r=clamp((t+3.17)/16.7),u=r*r*(3-2*r);
 // Rise as the nearest building gives way. The moving wall of
 // fines can hide the larger, slower fall on the other side of the
 // elevated line. Follow the sightline through the opening above it.
 const climb=swing((t-1.46)/4.9),returning=swing((t-6.33)/6.9);
 const across=swing((t-1.37)/3.8)*(1-returning);
 const arc=.842-r*1.307;
 const radius=44.6+6.1*u-11.4*across;
 const x=1.9+radius*Math.sin(arc),z=-7+radius*Math.cos(arc);
 const height=25.9+18.6*climb-13.5*returning;
 const ax=-4.3+u*4.1+12.9*across,az=-14+u*9-45.6*across,ay=18.4-11.37*u-4.3*across;
 p.x=x;p.y=height-1.65;p.z=z;
 view.yaw=look.turn=Math.atan2(x-ax,z-az);
 const crown=(.048+.114*swing((t-.92)/2.14))*(1-swing((t-3.72)/2.41));
 view.tilt=look.tilt=Math.atan2(ay-height,Math.hypot(x-ax,z-az))+crown;
 s.cinema=1.06-.118*u-.262*across;
}
export function firing(a,touch,p,look,dt,issue){
 const now=time.now;
 if(stamp!==s.resetTick){stamp=s.resetTick;resetCircuit();}
 if(!touch.fire&&!a.fire.held)release=false;
 survey(p,look,a,touch,now,dt);
 if(release)return true;
 if(s.playing||s.syncing||s.carrying||s.onboard||s.driving){s.holdCity=0;armedUntil=-1;s.cityConfirm=false;return false;}
 if(touch.block){
  touch.block=false;
  if(s.status?.block){say('Circuit spent   ·   Back next round');return true;}
  // Opening the firing control is never the input that sets it off.
  // Only a fresh press after the menu click has been released counts.
  armedUntil=now+5;operator=s.owner;hudHidden=false;s.cityConfirm=true;locked=false;s.holdCity=0;
  release=!!(touch.fire||a.fire.held);
  return true;
 }
 const guard=a.run.held&&a.demo.held;
 if(!guard){s.holdCity=0;locked=false;}
 if(!guard&&!s.cityConfirm)return false;
 if(locked)return true;
 if(s.status?.block){
  if(!s.holdCity)say('Circuit spent   ·   Back next round');
  armedUntil=-1;s.cityConfirm=false;locked=true;s.holdCity=0;return true;
 }
 if(s.cityConfirm){
  if(circuitLost()){resetCircuit();return true;}
  if(!touch.fire&&!a.fire.pressed)return true;
  armedUntil=-1;s.cityConfirm=false;s.onTrigger=true;release=true;
 }else{
  // Either key may complete the chord. An inherited hold or a single
  // delayed sample cannot stand in for a continuous demolition hold.
  if(!s.holdCity){
   if(!a.demo.pressed&&!a.run.pressed)return true;
   operator=s.owner;hudHidden=!!(s.hidden||s.showStats);
  }else{
   circuitLost();
   if(locked)return true;
  }
  s.holdCity=clamp((s.holdCity||0)+Math.min(.075,dt/(s.slow?.23:1))/.62);
  if(s.holdCity<1)return true;
  locked=true;s.holdCity=0;
 }
 const seed=issue({tool:29});
 s.wait=.52;s.squeezed=false;s.breech=false;s.lastShot=now;s.zoom=0;
 s.ignition=-10;s.recoil=0;s.carrying=false;s.scan=false;
 // Gravity updates its target from the live camera. Keep that camera
 // in the player's hands instead of dragging the load across town.
 if(!me?.reduceMotion&&!s.tractor){
  resetHook();restart();s.fly=true;s.station=s.north=s.rail=-1;
  s.blockView=true;
  view={seed,start:now,yaw:look.turn,tilt:look.tilt,elapsed:-3.167};
  survey(p,look,a,{...touch,fire:false},now,0);
 }
 return true;
}
