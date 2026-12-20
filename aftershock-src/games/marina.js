import {localLevel as level,localBack as crestDistance} from './tideTable.js';
import {state as s,say} from '../state.js';
import {aim,restart} from '../mover.js';
import {ride} from './seaTrial.js';
import {boardRide} from './pad.js';
function smooth(v){
 const f=Math.max(0,Math.min(1,v));
 return f*f*(3-2*f);
}
// The safe channel widens west of the yacht piers, then curves into
// the anchorage between the sailboats and the lighthouse.
function clearWater(x,z,b,age){
 const clearBeacon=(x-34)**2+(z-136)**2>11.3**2;
 const entrance=x>0&&x<50.5&&z>122.2&&z<126.75;
 const channel=z> -79&&z<144&&x>-13-13*smooth((z-89)/9)&&x<13+13*smooth((z-118)/10);
 if(!clearBeacon||!(entrance||channel))return false;
 // The bridge can be intact, flooded, partly severed or lying in the
 // channel. Sweep the approaching shoulders against real moving debris.
 if(z<47&&z>25&&Math.abs(x)>8.34)return false;
 if(z>48||z<24&&z> -59)return true;
 const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz);
 if(d<.0001)return true;
 const nx=dx/d,nz=dz/d,h=Math.max(b.y,level(x,z,age));
 for(let j=-1;j<=1;j++){
  const px=b.x+nz*j*.89,pz=b.z-nx*j*.89;
  if(aim(px,h+.59,pz,nx,0,nz,d+3.3)||aim(px,h+1.36,pz,nx,0,nz,d+2.25))return false;
 }
 return true;
}
function helmView(b,look,dt){
 // Track deliberate mouse movement separately from rudder input. Allow
 // a glance across the berths before settling back on the heading.
 const yaw=look.turn-b.lastTurn,pitch=look.tilt-b.lastTilt;
 if(Math.abs(yaw)+Math.abs(pitch)>.0001)b.glance=1.18;
 b.glance=Math.max(0,b.glance-dt);
 b.pan=Math.max(-2.3,Math.min(2.3,b.pan+yaw));
 b.pitch=Math.max(-.76,Math.min(.96,b.pitch+pitch));
 if(!b.glance){
  const decay=Math.exp(-dt*3.4);
  b.pan*=decay;b.pitch*=decay;
 }
 const speed=Math.abs(b.speed)/23;
 s.cinema=1.24+.045*speed*speed;
 b.lastTurn=look.turn=b.yaw+b.pan;
 b.lastTilt=look.tilt=-.18+b.pitch+.017*speed+.49*b.trim-.032*b.shock;
}
export function resetBoat(){
 const b=s.marinaRide;
 if(!b)return;
 // A view change can retire the boat before its EXIT tap is delivered.
 // Never hand that tap to the charge detonator on shore.
 s.touch.use=false;
 s.marinaRide=null;
 s.tool=b.back.tool;s.fly=b.back.fly;s.cinema=b.back.cinema;s.walkSpeed=0;
 restart();
}
export function boat(t,a,p,c,look,dt,dropLoad){
 let b=s.marinaRide;
 const use=a.hijack?.pressed||s.touch.hijack||b&&s.touch.use;
 if(use)s.touch.hijack=s.touch.use=false;
 if(b&&(use||s.playing||s.syncing||a.reset.pressed||s.touch.restore)){
  const q=b.back;resetBoat();
  p.x=c.x=q.x;p.y=q.y;c.y=p.y+s.eye;p.z=c.z=q.z;look.turn=q.turn;look.tilt=q.tilt;
  if(use)say('Back ashore');
  return !!use;
 }
 if(!b){
  if(!use||s.playing||s.syncing||s.carrying)return false;
  // Drop at the quay, before the helm replaces both the tool and
  // the lens. Pause or Replay may take the entire following step.
  if(s.tractor)dropLoad();
  boardRide(a);
  b=s.marinaRide={x:3,y:-1.2,z:124,yaw:0,speed:0,age:0,rudder:0,pan:0,pitch:0,glance:0,lastTurn:0,lastTilt:-.18,back:{x:p.x,y:p.y,z:p.z,turn:look.turn,tilt:look.tilt,fly:s.fly,tool:s.tool,cinema:s.cinema}};
  restart();look.turn=0;look.tilt=-.18;s.zoom=0;s.cinema=1.24;
  say('Speedboat   ·   WASD steer   ·   Shift boost   ·   J ashore');
 }
 dt=Math.min(dt,.1);b.age+=dt;
 const v=a.move.forward*(a.run.held?23:14);
 b.speed+=(Math.max(-7,v)-b.speed)*(1-Math.exp(-dt*1.65));
 b.rudder+=(a.move.right-b.rudder)*(1-Math.exp(-dt*9));
 b.yaw-=b.rudder*dt*(1.75-.032*Math.abs(b.speed))*(b.flying?.16:1);
 const age=s.status?.tide?.age??-1;
 const front=crestDistance(b.x,b.z,age);
 const push=age<0?0:5.8*smooth((front+1)/3.75)*(1-smooth((front-3)/20))*smooth((112-b.z)/18);
 const x=b.x-Math.sin(b.yaw)*b.speed*dt,z=b.z+(push-Math.cos(b.yaw)*b.speed)*dt;
 if(clearWater(x,z,b,age)){b.x=x;b.z=z;}
 else if(Math.abs(x-b.x)>.002&&clearWater(x,b.z,b,age)){b.x=x;b.speed*=Math.exp(-dt*5);}
 else if(Math.abs(z-b.z)>.002&&clearWater(b.x,z,b,age)){b.z=z;b.speed*=Math.exp(-dt*5);}
 else{
  if(Math.abs(b.speed)>5)b.splash={x:b.x,y:b.y,z:b.z,h:b.y,p:Math.min(1,Math.abs(b.speed)/18)};
  b.speed*=-.22;
 }
 const aerial=b.flying;
 ride(b,dt,age,time.now);
 if(aerial&&!b.flying)haptic('heavy',b.shock,.47);
 s.tool=9;s.fly=false;s.waterfront=true;s.walkSpeed=s.step=0;
 helmView(b,look,dt);
 t.at.x=c.x=b.x;t.at.z=c.z=b.z;t.at.y=b.y+.2;c.y=b.y+1.68;t.rotation.y=look.turn;
 return true;
}
