import {state as s,say} from '../state.js';
import {restart} from '../mover.js';
import {pad,blockTriggers} from './pad.js';
import {retireClick} from './bindings.js';
import {flashStage} from './triggers.js';
const unit=x=>Math.max(0,Math.min(1,x));
function ease(x){const u=unit(x);return u*u*(3-2*u);}
const origin=-62.02,track=-29.125;
export function away(){
 if(!s.oilRun)return;
 s.oilRun=null;s.roll=0;s.cinema=0;
}
function leave(t,c,look){
 const [x,y,z,yaw,pitch,fly,north,fov,tool,rail,map,place]=s.oilRun.before;
 away();
 c.x=x;c.y=y;c.z=z;look.turn=yaw;look.tilt=pitch;
 s.fly=fly;s.waterfront=north;s.cinema=fov;s.tool=tool;s.rail=rail;s.north=map;s.station=place;
 s.wait=.35;s.onTrigger=true;s.lastShot=time.now;
 if(t.suit){t.suit.weapon=tool;t.suit.mode=2;}
 restart();
}
function enter(c,look){
 const p=s.oilRun={epoch:s.resetTick,before:[c.x,c.y,c.z,look.turn,look.tilt,s.fly,s.waterfront,s.cinema,s.tool,s.rail,s.north,s.station],
  start:time.now,trigger:-20,active:false,hold:true,guard:true,stage:'ready',high:!!me?.reduceMotion};
 s.breech=s.squeezed=s.slow=s.scan=s.showStats=s.cityConfirm=s.fly=s.waterfront=false;
 s.until=s.zoom=s.roll=s.shake=s.step=s.walkSpeed=s.surge=s.kick=s.recoil=s.wait=s.cycle=0;
 s.ignition=-10;s.tool=9;s.rail=s.north=s.station=-1;time.scale=1;
 restart();
 return p;
}
function follow(p,c,look,a,dt){
 const tank=a?.tank;
 const age=tank?.age??-1,pop=tank?.pop??-1;
 const end=pop<0?0:pop/60,t=age<0?0:age/60;
 const x=tank?.x??origin,y=tank?.y??11.135,z=tank?.z??track;
 const fired=pop>=0;
 // Allow for the travel of the flame plus the next control tick.
 const lead=(tank?.vx||0)*26/60;
 const rx=x+lead;
 p.map=tank;
 p.pred=rx;p.gap=2-rx;p.speed=Math.hypot(tank?.vx||0,tank?.vz||0);
 p.hot=Math.abs(p.gap)<2.71;
 p.time=t;p.pop=end;
 // Follow the actual vessel until the steel separates. A wider lens
 // then keeps the burst, both adjacent cars and the falling span in
 // one view. Never steer the camera by the speed of the replay.
 const blastX=fired?tank.at:x,follow=1-ease((end-.24)/2.72);
 const ground=me?.reduceMotion;
 const coordinate=blastX+(x-blastX)*(.13+.69*follow);
 const approach=ease((coordinate+54)/30),rise=ease((coordinate+34)/23);
 const turn=ground?0:ease((end-.26)/3.57);
 let ax=coordinate,ay=fired?11.135+(y-11.135)*.32:11.135,az=fired?track+(z-track)*.34:track;
 const burst=ease(((tank?.ignition??-1)/60+.076)/.74);
 if(p.high){
  c.x=(ground?-1.5:coordinate)+14.27;c.y=ground?55.46:38.77;c.z=ground?-37.63:-45.17;
  if(ground)ax=-6;
  s.cinema=ground?1.47:1.133;
 }else{
  // The lane beside the viaduct is less than seven metres wide.
  // Climb within that lane before easing back over the shop roofs.
  const side=-7.76+11.17*approach+5.42*rise+5.21*burst;
  c.x=coordinate+side+turn*3.27;
  const far=5.31+rise*2.06+burst*8.69+turn*3.66;
  c.z=track-far;
  c.y=9.97+4.41*approach+5.47*rise+burst*8.38+turn*4.12;
  ax+=.44+rise*.56+turn*1.54;
  ay+=-.12+burst*1.73-ease((end-.47)/1.81)*4.71;
  s.cinema=.796+.272*approach-.181*rise+burst*.073;
 }
 if(canvas.width/canvas.height<1.)s.cinema*=1.29;
 if(!ground&&p.previous!=null&&Math.abs(p.previous-c.x)<3.2&&p.form===p.high){
  // Retain a continuous eye at the release of the axle constraints.
  const g=1-Math.exp(-dt*27);
  c.x=p.previous+(c.x-p.previous)*g;
 }
 p.form=p.high;p.previous=c.x;
 look.turn=Math.atan2(c.x-ax,c.z-az);
 look.tilt=Math.atan2(ay-c.y,Math.hypot(c.x-ax,c.z-az));
 look.locked=false;
 s.roll=ground||p.high?0:.026*Math.sin(t*.88)-.059*burst*(1-turn);
}
export function flashRun(t,a,touch,c,look,dt,issue){
 let p=s.oilRun;
 if(p&&p.epoch!==s.resetTick){away();p=null;}
 const take=!!touch.flash,choose=a.run.held&&a.seven.pressed||take;
 touch.flash=false;
 if(!p&&!choose)return false;
 const train=s.status?.rail;
 if(!p){
  if(s.loading||s.syncing||s.playing||s.guiding||s.driving||s.racing||s.breaker||s.airshow||s.carrying||s.wing||s.onboard||s.blockView)return false;
  if(train?.down&&!train.tank?.wet&&!(train.tank?.pop>=0)){say('Viaduct down   ·   Back next round');return true;}
  p=enter(c,look);
 }
 if(s.playing||s.replay||s.syncing||a.det.pressed||touch.use||a.info.pressed||a.stunts.pressed&&!take){
  touch.use=false;leave(t,c,look);return true;
 }
 // A held binding can reappear on a handoff without a press. Only a
 // fresh edge or the pointer's own down sample can start a command.
 const hold=!!(a.fire.pressed||touch.fire||a.fire.held&&p.hold);
 if(!hold)p.guard=false;
 const tap=!p.guard&&(hold&&!p.hold||a.jump.pressed&&!choose);
 p.hold=hold;
 if(a.fly.pressed||touch.fly){touch.fly=false;p.high=!p.high;}
 // The same trigger pierces the tank and lights a spill. Do not
 // ignite on a press made against the Pierce cue, or start over on
 // a missing report. An idle railway has no tank until dispatch.
 const shown=p.stage,waiting=p.trainLost||p.active,source=p.source;
 const stage=flashStage(p,train);
 if(train)p.sawRail=true;
 p.trainLost=stage==='waiting';
 if(!p.trainLost){
  p.stage=stage;
  follow(p,c,look,train,dt);
  p.source=train?.tank?.source;
 }
 // The local button waits for its own acknowledgement. Allow a new
 // attempt after a lost request, never repeat on a held trigger.
 if(p.active&&(p.stage!==shown||source!==p.source||time.now-p.trigger>1.49))p.active=false;
 p.blockTap=!!(p.trainLost||waiting||shown!==p.stage||source!==p.source);
 if(p.blockTap){
  blockTriggers(true);
  // A primary down over WAIT can precede its mapped click.
  retireClick(pointer.buttons&1);
 }
 // A click can dismiss a spent train. There is no mid-round restart.
 if(tap&&!p.blockTap&&!pad.active&&!pointer.touch&&(shown==='done'||shown==='over')){
  leave(t,c,look);return true;
 }
 if(tap&&!p.blockTap&&(p.stage==='ready'||p.stage==='spill')){
  const ignite=p.stage==='spill';
  issue({tool:42,alt:ignite,x:0});
  p.trigger=time.now;p.active=true;s.lastShot=time.now;
  blockTriggers(true);
 }
 if(t.suit){t.suit.kick=t.suit.grapple=t.suit.stride=t.suit.pace=0;t.suit.weapon=9;}
 return true;
}
