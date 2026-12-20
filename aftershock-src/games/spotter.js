// Low Pass. The spotter sees the same wall the player can cut on
// foot. Network traffic is the two ends of a stroke, plus one trigger.
import {state as s,say} from '../state.js';
import {aim,restart} from '../mover.js';
import {cursorStep,blockTriggers,pulling} from './pad.js';
import {retireClick} from './bindings.js';
import {passStage} from './triggers.js';
import {glide,hull,onWing,passLine,flightTime} from './airlane.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
const views=[
 ['North Pier',13.25,30.16,-.94,13.25,15.24,-91.04,1.129],
 ['Meridian Hotel',-2.2,14.49,4.29,-2.2,6.15,-8.13,1.314],
 ['Exchange Bank',29.41,16.19,-24.75,29.41,6.67,-36.58,1.17],
 ['Southgate',13.8,15.8,61,4,11,80,1.23],
 ['West Side',-45.16,12.41,5.79,-45.16,6.07,-8.64,1.146]
];
const basis=(x,y,z,ax,ay,az)=>[Math.atan2(x-ax,z-az),Math.atan2(ay-y,Math.hypot(ax-x,az-z))];
function choose(p,j){
 const v=views[j],b=p.back;
 if(!v){
  p.spot={x:b[0],y:b[1],z:b[2],yaw:b[3],tilt:b[4],fov:b[7]||1.011};p.label='Your position';
 }else{
  const [name,x,y,z,X,Y,Z,fov]=v,[yaw,tilt]=basis(x,y,z,X,Y,Z);
  p.spot={x,y,z,yaw,tilt,fov};p.label=name;
 }
 p.index=j;p.cx=.5;p.cy=.5;p.focus=null;p.line=null;p.first=null;p.range=0;
 p.orderReady=false;p.lostAt=null;p.pending=false;
 p.held=true;p.guard=true;p.start=time.now;p.moved=false;
}
export function cancelPass(){
 if(!s.airshow)return;
 s.airshow=null;s.roll=0;s.walkSpeed=0;s.cinema=0;
}
function enter(c,look,q){
 const p=s.airshow={stamp:s.resetTick,back:[c.x,c.y,c.z,look.turn,look.tilt,s.fly,s.waterfront,s.cinema,s.tool,s.rail,s.north,s.station],
  id:q?.id||0,frame:-1,stage:q?'run':'ready',since:time.now,seen:!!q,guard:true,ground:!!me?.reduceMotion,clip:q||null};
 choose(p,s.retryPlace??0);s.retryPlace=null;
 s.scan=s.showStats=s.cityConfirm=s.squeezed=s.breech=s.slow=s.fly=false;
 s.until=s.zoom=s.roll=s.shake=s.step=s.walkSpeed=s.surge=s.kick=s.recoil=s.wait=s.cycle=0;
 s.ignition=-10;s.tool=9;s.rail=s.north=s.station=-1;time.scale=1;restart();return p;
}
function leave(feet,c,look,t){
 const p=s.airshow;
 const [x,y,z,yaw,pitch,fly,north,fov,tool,rail,map,place]=p.back;
 cancelPass();restart();
 feet.x=c.x=x;c.y=y;feet.y=y-1.65;feet.z=c.z=z;
 look.turn=yaw;look.tilt=pitch;s.fly=fly;s.waterfront=north;s.cinema=fov;
 s.rail=rail;s.north=map;s.station=place;
 s.wait=.352;s.onTrigger=true;s.tool=tool;s.lastShot=time.now;
 if(t.suit){t.suit.kick=t.suit.stride=t.suit.pace=0;t.suit.weapon=tool;t.suit.mode=2;}
}
function tripod(p,c,look){
 const v=p.spot;
 c.x=v.x;c.y=v.y;c.z=v.z;look.turn=v.yaw;look.tilt=v.tilt;
 s.roll=0;s.cinema=v.fov;s.waterfront=p.index===0||v.z< -53;
}
function pick(p,a,c,look,dt){
 const w=canvas.width,h=canvas.height;
 p.aspect=w/h;
 if(pointer.dx||pointer.dy||pointer.down){
  p.cx=pointer.x/w;p.cy=pointer.y/h;p.moved=true;
 }else{
  const move=cursorStep(a,dt);
  p.cx+=move.x*.306;p.cy+=move.y*.395;
 }
 p.cx=clamp(p.cx,.02,.98);p.cy=clamp(p.cy,.053,.949);
 const f=Math.min(Math.tan(.69),Math.tan(s.cinema*.5)*Math.max(1,.918*h/w));
 const u=(p.cx*2-1)*f*w/h,v=(1-p.cy*2)*f;
 const co=Math.cos(look.tilt),si=Math.sin(look.tilt),cx=Math.cos(look.turn),sx=Math.sin(look.turn);
 const r=1/Math.sqrt(1+u*u+v*v);
 const dx=(u*cx-(co-v*si)*sx)*r,dy=(si+co*v)*r,dz=(-u*sx-(co-v*si)*cx)*r;
 const h0=aim(c.x,c.y,c.z,dx,dy,dz,260);
 p.focus=null;p.line=null;
 if(!h0||h0.d<.33)return;
 const x=c.x+dx*h0.d,y=c.y+dy*h0.d,z=c.z+dz*h0.d;
 if(x< -60||x>61||y<.1||y>69||z>100||z< -154)return;
 // Fly a square approach to a broad facade for a tap. A long drag
 // preserves both world coordinates, even across two buildings.
 let ax=dx,az=dz;
 if(Math.abs(h0.nz)>.94){az=-Math.sign(h0.nz);ax=0;}
 else if(Math.abs(h0.nx)>.94){ax=-Math.sign(h0.nx);az=0;}
 const span=Math.hypot(ax,az);
 if(span<.021){ax=0;az=-1;}else{ax/=span;az/=span;}
 const mark=p.focus={x,y,z,dx:ax,dz:az};
 const st=p.first||mark;
 p.args={tool:41,ox:st.x,oy:st.y,oz:st.z,dx:st.dx,dy:0,dz:st.dz,x,y,z};
 p.line=passLine({...p.args,owner:1,seed:1});p.range=h0.d;
}
function at(c,look,eye,focus,f,bank){
 c.x=eye[0];c.y=eye[1];c.z=eye[2];
 const a=basis(...eye,...focus);
 look.turn=a[0];look.tilt=a[1];s.cinema=f;s.roll=bank;
 s.waterfront=c.z< -52;
}
// The chase lens, hard points, jet plumes and rocket models use a
// common clock. Smooth the gaps between room updates, never the hits.
function film(p,q,c,look,dt){
 if(p.frame<0)p.frame=q.age;
 else{
  p.frame+=dt*60;
  p.frame+=clamp(q.age-p.frame,-4,4)*(1-Math.exp(-dt*9.83));
  p.frame=clamp(p.frame,q.age-3,q.age+2.25);
 }
 const t=flightTime(s,q),r=q.route,portrait=canvas.width/canvas.height<.92;
 if(p.ground){tripod(p,c,look);return;}
 if(t>=58&&t<112){
  // This lens is carried by the outer pylon, looking across the
  // staggered release. The wing and its stores move around one pivot.
  const jet=hull(r,t),slide=smooth((t-58)/54);
  const pos=onWing(jet,-5.43-.453*slide,-1.342-.698*slide,5.26+.92*slide);
  const eye=onWing(jet,-2.811,-.832,-1.06-2.87*slide);
  at(c,look,pos,eye,.926+.116*slide,-jet.bank*.654);return;
 }
 if(t<177){
  const jet=hull(r,t),pan=smooth(t/166),widen=portrait?1.32:1;
  const pos=onWing(jet,(-7.667+10.09*pan)*widen,4.48-1.33*pan,(14.7-.84*pan)*widen);
  const target=onWing(jet,-.18,.87-.473*pan,-1.5-2.31*pan);
  at(c,look,pos,target,.732+.18*pan,-jet.bank*.491);return;
 }
 const d=q.flight[5];
 if(d&&!d.end&&t<222){
  const v=glide(d,t),fall=smooth((t-161)/64);
  const z=5.25-.76*fall;
  const pos=onWing(v,1.018-.335*fall,.831,z);
  const tip=onWing(v,-.31,.23,-1.51);
  at(c,look,pos,tip,.88+.141*fall,-.112*(1-fall));return;
 }
 const wall=smooth((t-220)/114);
 const lead=q.fired?smooth((t-q.fired)/131):q.dud?smooth((t-237)/118):0;
 const drop=q.fired?smooth((t-q.fired-100)/374):0;
 const range=r.z< -72?34.63+wall*13.76+lead*21.61+drop*4:23.32+wall*3.23+lead*8.31+drop*4;
 const wide=portrait?1.25:1;
 const b=range*wide,side=(.214+wall*.203+lead*.169+drop*.168)*b;
 const high=r.z< -72;
 const center=q.roofY?clamp(q.roofY*.5,6,32):high?29.17:11.3;
 const height=r.y+(center-r.y)*lead;
 const altitude=high?Math.max(8.4,r.y+6.1+wall*4.1+lead*3.3-drop*11.68):
  Math.max(26.72,r.y+18.52)+wall*5.45+lead*3.67-drop*5.27;
 const eye=[r.x-r.dx*b-r.dz*side,altitude,r.z-r.dz*b+r.dx*side];
 const distance=high?2+5*wall:1.43+2.083*wall;
 const aim=[r.x+r.dx*distance,height+wall*.68,r.z+r.dz*distance];
 at(c,look,eye,aim,.827+.071*wall-.113*drop,.021*(1.-wall));s.waterfront=high;
}
export function lowPass(t,a,touch,feet,c,look,dt,issue,restore){
 let p=s.airshow;
 if(p&&p.stamp!==s.resetTick){cancelPass();p=null;}
 // Enter chose this view. Only a later press can dismiss it.
 const taking=!!touch.raid;
 const request=a.run.held&&a.nine.pressed||taking||s.retryPass;
 touch.raid=false;
 if(!p&&!request)return false;
 const list=s.status?.sorties,own=list?.find(v=>v.owner===s.owner);
 const entering=!p;
 if(entering){
  if(s.loading||s.syncing||s.playing||s.guiding||s.driving||s.racing||s.breaker||s.carrying||s.wing||s.onboard||s.blockView)return false;
  s.retryPass=false;
  if(!own&&list?.length>=4){say('All four aircraft are in the air');return true;}
  p=enter(c,look,own);
 }
 if(s.playing||s.replay||s.syncing||a.det.pressed||touch.use||a.info.pressed||a.stunts.pressed&&!taking){
  touch.use=false;leave(feet,c,look,t);return true;
 }
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.retryPass=true;s.retryPlace=p.index;
  s.reset=0;s.resetSent=true;cancelPass();restore();return true;
 }
 if(a.fly.pressed||touch.fly){
  touch.fly=false;p.ground=!p.ground;
  if(p.stage==='done'&&p.clip)film(p,p.clip,c,look,0);
 }
 // A delayed Mouse0 sample extends a drag, never moves its origin.
 // A held binding alone after a handoff cannot start a new stroke.
 p.pulling=pulling('RT');
 const held=!!(!a.blockPointer&&pointer.down&&pointer.touch||touch.fire||a.fire.pressed||a.fire.held&&p.held);
 if(!held)p.guard=false;
 const tap=!p.guard&&held&&!p.held||a.jump.pressed&&!entering;
 const drop=!held&&p.held&&!p.guard;
 p.held=held;
 look.locked=false;
 // A corrected report can bring the same plane back even after
 // the grace period. Aiming a new line must not order that flight.
 if(own&&(p.stage==='ready'||p.stage==='done'&&own.id===p.id)){
  p.first=null;p.id=own.id;p.stage='run';p.orderReady=false;
 }
 if(p.stage==='done'){
  if(tap||a.next.pressed||touch.next){
   touch.next=false;choose(p,p.index);p.stage='ready';p.seen=false;p.frame=-1;p.id=0;p.clip=null;
  }else return true;
 }
 if(p.stage==='ready'){
  if(a.next.pressed||!entering&&pointer.wheel||touch.next){
   touch.next=false;choose(p,(p.index+(pointer.wheel<0?views.length:1))%(views.length+1));
  }
  tripod(p,c,look);
  // Rotating the display on release can move the end of the line to
  // another building. Send the last preview until a new one is shown.
  if(!drop||!p.first||p.aspect===canvas.width/canvas.height)pick(p,a,c,look,dt);
  if(tap&&!p.guard){
   p.first=p.focus;
   if(!p.first)p.missed=time.now;
  }
  if(a.alt.pressed){p.first=null;p.guard=true;blockTriggers(true);}
  // View and Cancel retire only a press already in progress. Allow
  // a fresh stroke on the first frame of fine aim or a new view.
  if(!held)p.held=p.guard=false;
  if((drop||a.jump.pressed)&&p.first){
   p.first=null;
   if(!p.focus){p.missed=time.now;return true;}
   const id=issue(p.args);
   if(id){
    p.id=id;p.stage='run';p.since=time.now;p.frame=-1;p.seen=false;
    s.lastShot=time.now;p.pending=false;
   }
  }
 }
 if(p.stage==='run'){
  const q=own?.id===p.id?own:null;
  if(!q){
   // One missing report is not a finished run. Keep the last view
   // briefly, without accepting an order for a missing aircraft.
   p.orderReady=false;
   blockTriggers(true);retireClick(pointer.buttons&1);
   if(p.seen){
    p.lostAt??=time.now;
    if(time.now-p.lostAt<.45)return true;
    p.lostAt=null;p.stage='done';p.guard=held;p.end=time.now;
   }else if(time.now-p.since>2.81){say('Flight unavailable');leave(feet,c,look,t);}
   return true;
  }
  p.seen=true;p.clip=q;p.lostAt=null;
  // A press during approach cannot pre-order a detonation when
  // the first rocket is released on that same step.
  const shown=p.orderReady;
  const stage=passStage(p,q);
  if(q.requested||stage!=='queued')p.pending=false;
  p.orderReady=stage==='queue'||stage==='fire';
  if(!p.orderReady||!shown){
   blockTriggers(true);retireClick(pointer.buttons&1);
  }else if(tap){
   issue({tool:41,alt:true,x:q.id&65535,y:q.id>>>16});
   // A lost order can be retried only after the cue comes back.
   p.pending=true;p.orderUntil=time.now+1.49;p.orderReady=false;
  }
  film(p,q,c,look,dt);
 }
 if(t.suit){t.suit.weapon=9;t.suit.grapple=0;t.suit.stride=t.suit.pace=t.suit.kick=0;}
 return true;
}
