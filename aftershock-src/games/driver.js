import {mine,canDrive,streetCar,dismissSeat} from './triggers.js';
import {retireSeatFire,currentLayout,keys} from './bindings.js';
import {pad,fence,steadyAxis,waitForSeat} from './pad.js';
import {state as s,say} from '../state.js';
import {aim,restart,clearance,quayStart} from '../mover.js';
let prior=null,due=0,hold=0,request=-1,ramAt=0;
const rampKey=keys.findIndex(k=>k[0]==='backquote');
export function leaveDriver(issue,until=time.now,race=s.racing){
 // Ignore the previous owner record while the exit travels to the sim.
 if(!race){
  // Respawn can precede the driver's first view of a replacement car.
  const grant=streetCar(s);
  const loader=grant?!!grant.dozer:s.driving?dozer:request>=0||s.padLateSeat?.name==='Bulldozer';
  dismissSeat(s,'padCarExit',grant?.id??(s.driving?seatId:undefined),loader);
 }
 // Redline publishes its car in ordinary traffic too. At low frame
 // rates the same driver can still be listed after the exit grace.
 s.padRaceExit=race?{id:race.id,round:s.resetTick,room:s.landingRoom}:null;
 // Impact already released the driver. Ignore a trailing traffic row
 // without sending another Exit or delaying a different assignment.
 if(race?.done>=0)return;
 hold=until+.56;request=-1;
 issue({tool:23});
}
export function idleDriver(issue){
 if(!prior||!(prior.x||prior.z||prior.alt||prior.dx||prior.y))return;
 prior={tool:22,x:0,y:0,z:0,alt:false,dx:0,dz:0};
 issue(prior);
}
let boom=0,rideY=0,rideSpeed=0,flightPitch=0,seatId,dozer;
let bodyYaw=0,orbit=0,glance=0,elevation=0,glancePitch=0,rest=0;
function chaseTurn(look,heading,dt,boarding,follow){
 // Follow the car independently of a local over-the-shoulder glance.
 // aimPad has already written this step's rotation to the lens.
 const base=boarding?heading:pad.active?bodyYaw:look.turn-orbit;
 const delta=heading-base;
 const turn=Math.abs(delta)<=Math.PI?delta:Math.atan2(Math.sin(delta),Math.cos(delta));
 bodyYaw=base+turn*follow;
 if(boarding)orbit=glance=elevation=glancePitch=rest=0;
 if(pad.active&&(pad.yaw||pad.pitch)){
  orbit=glance=Math.max(-Math.PI,Math.min(Math.PI,orbit+pad.yaw));
  elevation=glancePitch=Math.max(-.55,Math.min(.19,elevation+pad.pitch));
  rest=0;
 }else if(orbit||elevation){
  rest+=dt/(s.slow?.23:1);
  const t=Math.min(1,Math.max(0,(rest-.4)/(.28+.26*Math.max(Math.abs(glance),Math.abs(glancePitch)))));
  const blend=1-t*t*(3-2*t);
  orbit=glance*blend;elevation=glancePitch*blend;
 }
 look.turn=bodyYaw+orbit;
 return bodyYaw;
}
// Test the complete arm after pitching it around the vehicle. Retract
// immediately on contact and ease back out as the view clears.
function armScale(v,y,xArm,yArm,zArm,damp){
 const len=Math.sqrt(xArm*xArm+yArm*yArm+zArm*zArm);
 const block=aim(v.x,y,v.z,xArm/len,yArm/len,zArm/len,len+.27,v.id);
 const target=block?Math.max(v.dozer?.44:.01,Math.min(len,block.d-.27)):len;
 boom=boom?Math.min(target,boom+(target-boom)*damp):target;
 return boom/len;
}
function dismount(t,p,c,look){
 const rig=s.driveVehicle;
 // The driver steps out beside the door, on foot, also from a wreck.
 const side=rig.dozer?2.68:Math.max(1.94,(rig.halfW||1)+1.05);
 p.x=rig.x-rig.dz*side;p.z=rig.z+rig.dx*side;p.y=Math.max(.04,rig.y+(rig.dozer?.44:-Math.min(.75,(rig.halfH||.7)*.55)));
 s.driving=false;s.driveVehicle=null;s.fly=false;s.tool=0;s.wait=.17;s.ignition=-10;s.zoom=0;s.surge=.52;
 s.step=s.walkSpeed=0;look.tilt=-.07;
 hold=time.now+.56;restart();
 // The trapped-player search starts with a 32 cm lift. Only use it
 // when the door has no clear standing space with paving underfoot.
 const floor=rig.dozer?null:aim(p.x,p.y+.32,p.z,0,-1,0,.9,rig.id);
 const feet=floor&&p.y+.32-floor.d+.006;
 if(floor?.ny>.8&&quayStart(p.x,feet,p.z))p.y=feet;
 else clearance(p,look,true);
 // Walk resumes on the next step. Switch the lens and suit together
 // now, before the new foot pitch is applied to the old chase view.
 t.at.x=p.x;t.at.y=p.y;t.at.z=p.z;t.rotation.y=look.turn;
 c.x=p.x;c.y=p.y+s.eye;c.z=p.z;
}
export function motorist(t,a,touch,p,c,look,issue,restore,dt){
 const road=s.status?.road,now=time.now;
 if(s.playing||s.syncing)return false;
 // Backquote is an optional physical key, so mappedInputs only supplies
 // it when assigned to another action. Use the normal ramp request on
 // foot and at the wheel, leaving a player's explicit binding alone.
 if(t.walk?.backquote?.pressed&&!a.waitingSeat&&!a.kitAction&&!currentLayout().includes(rampKey))touch.ramp=true;
 if(!road?.vehicles){
  // A missing traffic snapshot isn't a dismount. The tool underneath
  // the driver camera is Sling, where a throttle release is a throw.
  if(!s.driving||!s.driveVehicle)return false;
  retireSeatFire(a,touch);
  s.padTrafficLost=true;
  idleDriver(issue);
  if(a.det.pressed||a.hijack.pressed||touch.use||touch.hijack){
   touch.use=touch.hijack=false;leaveDriver(issue);dismount(t,p,c,look);
   s.padTrafficLost=false;
  }
  if(pad.active)fence();
  return true;
 }
 const resuming=s.padTrafficLost&&s.driving;
 s.padTrafficLost=false;
 if(!road.started){
  if(s.startOf!==s.resetTick){s.startOf=s.resetTick;s.headlights=now+1.2;}
  if(now>=s.headlights+(s.reserveDriver?1.05:0)){issue({tool:20});s.headlights=now+3;}
 }
 if(s.onboard)return false;
 const v=streetCar(s);
 const canSummon=s.game===2||s.game===102;
 const summon=canSummon&&(a.bulldozer?.pressed||touch.bulldozer);
 if(canSummon)touch.bulldozer=false;
 if(a.acceptCar)touch.use=false;
 const use=!a.acceptCar&&(a.det.pressed||touch.use);
 if(!v&&summon&&!s.driving&&request<0){
  if(s.carrying||s.tractor){say("Drop your load first");return true;}
  hold=0;request=now;
  if(s.padCarExit?.dozer)s.padCarExit=null;
  issue({tool:46,ox:c.x,oy:c.y,oz:c.z});
  waitForSeat(s,'Bulldozer',2.6);
  say("Starting the bulldozer");return true;
 }
 if(request>=0&&(v||now-request>2.6||now<request)){
  request=-1;if(!v)say("No clear loading bay   ·   Try again");
 }
 if(!v||now<hold){
  if(s.driving){dismount(t,p,c,look);say('Bailed out');return true;}
  if(use&&canDrive(s,p)&&(!mine(s)||a.run.held)){
   touch.use=false;
   if(s.padRaceExit)s.padRaceExit.retry=true;
   // An observed vacancy acknowledges the previous exit. A new press
   // may board immediately, even within the old stale-packet grace.
   if(!v&&(pad.active||!s.padCarExit))hold=0;
   if(!s.padCarExit?.dozer)s.padCarExit=null;
   issue({tool:21,ox:c.x,oy:c.y,oz:c.z,dx:-Math.sin(look.turn),dy:0,dz:-Math.cos(look.turn)});
   waitForSeat(s,'Car',.87);
   return true;
  }
  return false;
 }
 // The horizontal nose has no reliable bearing during a vertical flip.
 const heading=v.dx*v.dx+v.dz*v.dz>.04?Math.atan2(-v.dx,-v.dz):bodyYaw;
 const speed=v.speed||0;
 const swapped=s.driving&&(seatId!==v.id||dozer!==!!v.dozer);
 if(swapped||resuming)retireSeatFire(a,touch);
 seatId=v.id;dozer=!!v.dozer;
 const boarding=!s.driving||swapped;
 if(pad.active&&(boarding||resuming)){
  // The input still belongs to the street, waiting screen or old
  // seat. Keep Exit and look, but wait for fresh steering and pedals.
  fence(true);a.move.right=a.move.forward=0;
 }
 if(boarding){
  s.padBoard=null;
  s.driving=true;s.cinema=0;s.north=s.station=s.rail=-1;s.fly=false;s.zoom=0;
  s.carrying=false;s.ignition=-10;s.breech=false;s.surge=.38;s.scan=false;
  look.turn=heading;prior=null;restart();
 }
 if(boarding||resuming){
  boom=flightPitch=0;rideY=v.y;rideSpeed=speed;
 }else if(!dozer){
  // Several display frames can share a worker snapshot. Only the edge
  // of an impact should kick the existing, motion-limited camera.
  const last=s.driveVehicle;
  if(v.breach&&v.breach!==last?.breach){
   s.kick=Math.max(s.kick,.019);s.surge=Math.max(s.surge,.46);
  }else if(last?.vy< -3&&v.vy>-.6){
   s.kick=Math.max(s.kick,.012);s.surge=Math.max(s.surge,.22);
  }
 }
 s.tool=9;s.driveVehicle=v;
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.resetSent=true;s.reset=0;time.scale=1;s.driving=false;restore();return true;
 }
 if(use||a.hijack.pressed||touch.hijack||summon&&v.dozer){
  touch.use=false;touch.hijack=false;leaveDriver(issue);dismount(t,p,c,look);return true;
 }
 const press=v.dozer&&!!(a.fire.held||a.fire.pressed||touch.fire);
 const x=steadyAxis(a.move.forward||(Number(!!a.upKey?.held)-Number(!!a.downKey?.held)),prior?.x);
 const z=steadyAxis(a.move.right||(Number(!!a.rightKey?.held)-Number(!!a.leftKey?.held)),prior?.z);
 const y=a.jump.held||touch.jump?1:0,alt=!!a.run.held||!!press;
 if(v.dozer&&v.ram>54&&now>ramAt){ramAt=now+.65;s.kick=.026;s.surge=.55;}
 const ram=press?1:0;
 if(!prior||now>=due||x!==prior.x||z!==prior.z||y!==prior.y||alt!==prior.alt||ram!==prior.dx){
  prior={tool:22,x,y,z,alt,dx:ram,dz:0};issue(prior);due=now+.49;
 }
 const damp=1-Math.exp(-Math.min(dt,.1)*(v.dozer?8.5:12+Math.min(5,speed*.15)));
 const follow=chaseTurn(look,heading,dt,boarding,v.dozer?1-Math.exp(-dt*9.8):damp);
 const dx=Math.sin(look.turn),dz=Math.cos(look.turn);
 const cos=elevation?Math.cos(elevation):1,sin=elevation?Math.sin(elevation):0;
 if(v.dozer){
  // The boom retracts immediately at masonry and eases out once clear.
  // Aim the actual camera segment, including its height and side offset.
  rideY+=Math.abs(v.y-rideY)>1?v.y-rideY:(v.y-rideY)*damp;
  const axleY=rideY+1.44;
  const offset=canvas.width>canvas.height?1.34:.57;
  const back=7.04+Math.min(1.16,speed*.081),rise=3.04+.13*(back-7.04);
  const reach=back*cos+rise*sin,armY=rise*cos-back*sin;
  const armX=dx*reach+dz*offset,armZ=dz*reach-dx*offset;
  const ratio=armScale(v,axleY,armX,armY,armZ,damp);
  c.x=v.x+armX*ratio;c.y=axleY+armY*ratio;c.z=v.z+armZ*ratio;
  // When backing against a wall, raise the lens over the cab
  // instead of passing it through the roof or a low ceiling.
  if(boom<4.4){
   const lift=Math.max(0.,v.y+3.26-c.y);
   if(lift>0){
    const roof=aim(c.x,c.y,c.z,0,1,0,lift+.19,v.id);
    c.y+=roof?Math.max(0,roof.d-.19):lift;
   }
  }
  look.tilt=-Math.atan2(c.y-axleY+.23,reach*ratio+1.87);
 }else{
  // Trace the same pitched arm on every input device. Start above
  // the roof so even a wall immediately behind the car leaves a view.
  const halfL=v.halfL||2.3,halfH=v.halfH||.7;
  const scale=Math.max(1,halfL/2.45);
  // Isolate tyre chatter and short speed impulses without letting the
  // pivot sink into the roof, even on the first step up a steep ramp.
  rideY=Math.max(v.y-.075,Math.min(v.y+.22,rideY+(v.y-rideY)*damp));
  rideSpeed+=(speed-rideSpeed)*damp;
  // Lower the arm on launch and lift it to see the landing. Fade out
  // the lead during a side glance and trace the resulting arm once.
  flightPitch+=(Math.max(-.11,Math.min(.075,(v.vy||0)*.008))-flightPitch)*damp;
  const lead=flightPitch*(-dx*v.dx-dz*v.dz);
  const back=7.13*scale+Math.min(1.63,rideSpeed*.045),rise=back*(.313-lead);
  const reach=back*cos+rise*sin,armY=rise*cos-back*sin;
  const y=rideY+Math.max(.81,(v.roof??halfH)+.12);
  const ratio=armScale(v,y,dx*reach,armY,dz*reach,damp);
  c.x=v.x+dx*reach*ratio;c.y=y+armY*ratio;c.z=v.z+dz*reach*ratio;
  // The rear axle drops below the centre on a climb. Leave it in
  // view, even on tall vans, without following a wreck through a flip.
  const drop=halfL*Math.min(.35,Math.max(0,v.dy||0));
  look.tilt=elevation+lead-Math.max(.199,Math.atan((back*.313+2*halfH+.12+drop)/(back-halfL))-.39);
 }
 s.waterfront=v.z< -56;s.step=0;s.walkSpeed=speed*.427;
 t.at.x=v.x;t.at.y=v.y+.12;t.at.z=v.z;t.rotation.y=follow;
 if(t.suit!==undefined){t.suit.mode=0;t.suit.weapon=9;}
 return true;
}
