import {state as s,say} from '../state.js';
import {aim} from '../mover.js';
import {limit} from '../solid/matter.js';
import {resetHook} from '../hook.js';
import {pad,fence} from './pad.js';

let view=null;
const smoothing=(dt,rate)=>1-Math.exp(-dt*rate);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function stow(look){
 if(view){
  look.turn=view.home[0];look.tilt=view.home[1];s.cinema=view.home[2];
  s.zoom=0;s.breech=false;s.squeezed=false;s.wait=.26;
 }
 view=null;s.guiding=null;s.dartBank=0;s.dash=null;
}
function mark(look,c,issue){
 const u=Math.cos(look.tilt),dx=-Math.sin(look.turn)*u,dz=-Math.cos(look.turn)*u,dy=Math.sin(look.tilt);
 const h=aim(c.x,c.y,c.z,dx,dy,dz,s.game===102?460:s.north===0?290:166);
 let x=-1.8,y=10.52,z=-12.59;
 if(h&&h.d>.36){
  x=c.x+dx*h.d;y=c.y+dy*h.d;z=c.z+dz*h.d;
 }else if(s.game===102){x=44;y=42.7;z=-65.8;}
 else if(s.north>=0){x=13.4;y=34;z=-102;}
 const id=issue({tool:30,x,y,z});
 if(!id)return;
 resetHook();
 view={id,home:[look.turn,look.tilt,s.cinema],turn:look.turn,pitch:look.tilt,
  start:time.now,live:false,nose:false,manual:false,pressed:false,wait:true,boost:false,brake:false,
  yaw:0,elev:0,clock:0,trigger:0,change:-1,age:-1,seen:-1,fade:0,last:0};
 s.scan=false;s.zoom=0;s.squeezed=false;s.breech=false;s.guiding={pending:true};
 s.kick=0;s.ignition=-10;s.until=0;s.walkSpeed=s.step=0;
}
function sendCourse(v,boost,brake,issue){
 const a=v.yaw,b=v.elev,f=v.manual?-Math.cos(b):0;
 issue({tool:31,ox:v.id&65535,dx:Math.sin(a)*f,dy:v.manual?Math.sin(b):0,dz:Math.cos(a)*f,mat:brake?1:0,alt:boost});
 v.change=time.now+.054;v.boost=boost;v.brake=brake;v.last=time.now;
 if(v.manual)v.sent=[a,b];
}
export function idleMissile(issue){
 const v=view;
 if(v)v.wait=true;
 if(v&&!v.trigger&&(v.boost||v.brake)&&s.guiding?.d?.id===v.id&&!s.guiding.d.end)
  sendCourse(v,false,false,issue);
}
function steer(d,a,touch,look,dt,issue){
 const v=view,now=time.now;
 const press=a.fire.pressed||touch.fire&&!v.pressed;
 v.pressed=!!touch.fire;
 if(press&&!v.trigger){
  issue({tool:32,ox:v.id&65535});v.trigger=now;return;
 }
 if(v.trigger||d.depth)return;
 const da=wrap(look.turn-v.turn),de=look.tilt-v.pitch;
 const right=a.move.right,forward=a.move.forward;
 // Shift can still be down from launching, a pause or a lost link.
 // A fresh stick click on the very first live frame is already valid.
 if(pad.active)v.wait=true;
 else if(!a.run.held||a.run.pressed)v.wait=false;
 const boost=pad.active?a.run===pad.L3&&a.run.held:!!(!v.wait&&a.run.held||touch.jump);
 const brake=pad.active?a.alt===pad.LT&&a.alt.held:!!(a.alt.held||touch.lower);
 // A deliberate stick turn has already cleared the radial dead zone.
 // At high frame rates it can be smaller than the mouse threshold.
 const moved=pad.active&&pad.standard&&!!(pad.yaw||pad.pitch)||
  Math.abs(da)+Math.abs(de)>.0009||Math.abs(right)+Math.abs(forward)>.064;
 if(moved&&!v.manual){
  v.manual=true;v.yaw=Math.atan2(-d.dx,-d.dz);
  v.elev=Math.asin(limit(d.dy,-1,1));
 }
 if(v.manual){
  v.yaw=wrap(v.yaw+da-right*dt*1.46);
  v.elev=limit(v.elev+de+forward*dt*1.08,-1.41,1.41);
 }
 const changed=boost!==v.boost||brake!==v.brake;
 if(now<v.change&&!changed)return;
 const rotation=v.manual&&(!v.sent||Math.abs(wrap(v.yaw-v.sent[0]))+Math.abs(v.elev-v.sent[1])>.003);
 if(changed||rotation||(boost||brake)&&now-v.last>.315){
  sendCourse(v,boost,brake,issue);
 }
}
function chase(d,c,look,dt){
 const v=view,now=time.now;
 const calm=!!me?.reduceMotion;
 if(d.age!==v.age){v.age=d.age;v.seen=now;}
 const t=d.end?0:Math.min(.042,Math.max(0,now-v.seen)),speed=d.speed;
 const x=d.x+d.dx*t*speed,y=d.y+d.dy*t*speed,z=d.z+d.dz*t*speed;
 if(!v.live){
  v.live=true;v.enter=now;v.cx=x;v.cy=y;v.cz=z;
  v.turn=Math.atan2(-d.dx,-d.dz);v.pitch=Math.asin(limit(d.dy,-1,1));v.bank=0;
 }
 const r=smoothing(dt,d.end?15:28);
 v.cx+=(x-v.cx)*r;v.cy+=(y-v.cy)*r;v.cz+=(z-v.cz)*r;
 const yaw=Math.atan2(-d.dx,-d.dz),pitch=Math.asin(limit(d.dy,-1,1));
 const free=smoothing(dt,17.5);
 v.turn+=wrap(yaw-v.turn)*free;v.pitch+=(pitch-v.pitch)*free;
 v.bank+=(d.bank-v.bank)*smoothing(dt,14);
 const elapsed=Math.max(0,now-v.enter),kick=calm?0:d.kick,run=calm?0:d.gas;
 const lift=calm?0:Math.max(0,1-elapsed/1.22)**3;
 const yaw0=v.turn,tilt0=v.pitch;
 const sn=Math.sin(yaw0),cs=Math.cos(yaw0),co=Math.cos(tilt0),up=Math.sin(tilt0);
 // The articulated surface and camera share the same presentation
 // pose. The simulation, sight line and other pilots use world poses.
 s.dash={id:d.id,x:v.cx,y:v.cy,z:v.cz,dx:-sn*co,dy:up,dz:-cs*co,bank:v.bank};
 const inside=d.first&&(d.depth||d.end||d.age-d.tap<32);
 if(inside||d.end)v.nose=false;
 if(v.nose){
  const p=s.dash;
  c.x=p.x+p.dx*.11;c.y=p.y+p.dy*.11;c.z=p.z+p.dz*.11;
  look.turn=yaw0;look.tilt=tilt0;
  s.dartNudge=s.dartPitch=0;s.dartBank=calm?0:v.bank*.705;
  s.cinema=1.013+.213*run;
  s.guiding={d,manual:v.manual,trigger:v.trigger,nose:true};
  return;
 }
 if(d.end&&!v.impact)v.impact=now;
 const end=v.impact?Math.max(0,now-v.impact):0;
 const open=1-Math.exp(-(calm?1.2:4.3)*end);
 const retract=(inside?.386:0)+open*(calm?2:8.8);
 const anchor=inside&&Math.hypot(d.first[0]-x,d.first[1]-y,d.first[2]-z)<10;
 const ax=anchor?d.first[0]:v.cx,ay=anchor?d.first[1]:v.cy,az=anchor?d.first[2]:v.cz;
 const aft=4.64+.385*run+2.97*lift+retract;
 const side=(calm?0:v.bank*.26)+2.27*lift+open*Math.min(4,end*2.76);
 const height=.79+.33*lift+open*.87;
 const back=aft*co+height*up;
 c.x=ax+back*sn+cs*side;c.z=az+back*cs-sn*side;c.y=Math.max(.49,ay-aft*up+height*co);
 look.turn=v.turn=yaw0;
 look.tilt=v.pitch=tilt0;
 s.dartNudge=Math.atan2(side,aft+3);
 s.dartPitch=-(.054+.016*run+.014*kick+open*.085);
 s.dartBank=calm?0:v.bank*.42+Math.cos(now*47)*kick*.041;
 s.cinema=1.015+run*.118+lift*.102-.09*open;
 s.guiding={d,manual:v.manual,trigger:v.trigger,ended:!!d.end};
}
export function flyShot(a,touch,c,look,dt,issue,restore){
 const ask=a.one.pressed&&a.run.held||touch.guided;
 touch.guided=false;
 if(!view){
  if(!ask||(s.game!==2&&s.game!==102)||s.syncing||s.playing||s.onboard||s.driving||s.blockView)return false;
  if(s.carrying){say("Release your load first");return true;}
  const pending=s.status?.guided?.find(d=>d.owner===s.owner&&d.end<30);
  if(pending){say("Longshot channel busy");return true;}
  mark(look,c,issue);
  return true;
 }
 if(s.replay||s.playing||s.syncing){stow(look);return false;}
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.resetSent=true;s.reset=0;stow(look);restore();return true;
 }
 const d=s.status?.guided?.find(q=>q.owner===s.owner&&q.id===view.id);
 const exit=a.det.pressed||touch.use||a.hijack.pressed||a.train.pressed;
 if(!d&&view.live&&!exit&&!s.guiding?.d?.end&&(pad.active||pad.interrupted||view.lostAt!=null)){
  // Hold the last camera briefly, without flying blind. Reuse the
  // initial link guard so even a half pull on recovery stays retired.
  if(view.lostAt==null){
   idleMissile(issue);view.lostAt=time.now;
   s.guiding={pending:true,reconnecting:true};
  }
  if(pad.active)fence();
  look.turn=view.turn;look.tilt=view.pitch;
  if(time.now-view.lostAt<.45)return true;
 }
 if(exit||!d&&(view.live||time.now-view.start>2.1)){
  idleMissile(issue);
  touch.use=false;stow(look);return true;
 }
 if(!d)return true;
 if(a.fly.pressed||touch.fly){
  touch.fly=false;
  if(!view.trigger&&!view.impact&&!d.end&&!d.depth)view.nose=!view.nose;
 }
 if(d.end>132||d.lost&&d.end>23){
  stow(look);say(d.lost?"Signal lost":"Longshot   ·   "+Math.round(d.span)+" m   ·   "+(d.loss/512000).toFixed(1)+" m³ cut");
  return true;
 }
 if(!d.end&&view.impact){
  // A revised impact can put this same rocket back in flight. Restore
  // the chase camera before taking input from the live strip again.
  view.impact=0;view.wait=true;
  if(!view.trigger&&(view.boost||view.brake))sendCourse(view,false,false,issue);
 }else if(!d.end&&view.live&&view.lostAt==null)steer(d,a,touch,look,dt,issue);
 view.lostAt=null;
 chase(d,c,look,dt);
 return true;
}
