import {capture,tracks} from './crewCapture.js';
import {updateCrewMotion} from './crewMotion.js';
// The player uses the ordinary capsule on the actual train. Distances
// below are roof edges in carriage coordinates. They drive the cues
// and the short jump buffer, never the player's position in flight.
import {state as s,say} from '../state.js';
import {pad,fence,blockTriggers} from './pad.js';
import {retireClick} from './bindings.js';
import {roofStage} from './triggers.js';
import {poses} from '../stage.js';
import {walk,restart,aim} from '../mover.js';
import {railCentre as rail} from './runaway.js';
const bound=(x,l,h)=>Math.max(l,Math.min(h,x));
const marks=[-34.04,-27.76,-20.94,-9.16,-2.32];
const buttons={move:{forward:0,right:0},run:{held:true},jump:{pressed:false},lower:{held:false}};
export function dismount(t){
 if(t?.suit&&t.suit.capture===15){t.suit.capture=0;t.suit.mine=1;}
 s.runaway=null;s.walkDeck=0;s.cinema=0;s.roll=0;
}
function leave(t,p,c,look){
 const r=s.runaway;
 // Exit can remove the box before its Mouse0 binding arrives on foot.
 if(r.box)retireClick(true);
 const [x,y,z,turn,tilt,fly,sea,fov,tool,line,north,station]=r.back;
 dismount(t);restart();p.x=x;p.y=y;p.z=z;c.x=x;c.y=y+1.65;c.z=z;
 look.turn=turn;look.tilt=tilt;s.fly=fly;s.waterfront=sea;s.cinema=fov;s.tool=tool;
 s.north=north;s.station=station;s.rail=line;s.onTrigger=true;s.wait=.38;s.lastShot=time.now;
 t.at.x=x;t.at.y=y;t.at.z=z;t.rotation.y=turn;
 if(t.suit){
  t.suit.capture=0;t.suit.mine=1;t.suit.weapon=tool>=11?tool+2:tool;t.suit.pitch=tilt;
  t.suit.stride=t.suit.pace=t.suit.kick=t.suit.crouch=0;
 }
}
function enter(p,c,look){
 const r=s.runaway={epoch:s.resetTick,created:time.now,stage:'ready',held:true,block:true,seen:false,
  back:[p.x,p.y,p.z,look.turn,look.tilt,s.fly,s.waterfront,s.cinema,s.tool,s.rail,s.north,s.station],
  next:0,leaps:0,air:false,latched:-1,press:-20,queued:-1,side:false,sway:0,rest:0,down:0,loss:0,delta:0};
 s.breech=s.squeezed=s.slow=s.scan=s.showStats=s.cityConfirm=s.fly=s.waterfront=false;
 s.until=s.zoom=s.roll=s.shake=s.step=s.walkSpeed=s.surge=s.kick=s.recoil=s.wait=s.cycle=0;
 s.ignition=-10;s.tool=9;s.rail=s.north=s.station=-1;time.scale=1;
 p.x=-75.66;p.y=12.544;p.z=rail;
 restart();return r;
}
const footCam=(r,p,c,look,offset,dt)=>{
 const mild=me?.reduceMotion?0:1;
 const stride=Math.min(1,s.walkSpeed/7.48),drum=Math.sin(s.bob);
 let x=p.x,y=p.y+s.eye+offset*mild,z=p.z;
 if(r.side){
  const q=r.stage==='ready'?0:stride;
  const dx=-4.72,dy=1.87+.29*q,dz=4.05,dist=Math.hypot(dx,dy,dz);
  const h=aim(x,y,z,dx/dist,dy/dist,dz/dist,dist);
  const f=h?bound((h.d-.42)/dist,.1,1):1;
  c.x=x+dx*f;c.y=y+dy*f;c.z=z+dz*f;
  look.turn=Math.atan2(c.x-x-2.9,c.z-z);
  look.tilt=-.274;s.cinema=.84;
 }else{
  const hold=!!(r.stage==='braking'||r.stage==='stopped');
  const bob=.021*drum*s.step*mild;
  const tilt=me?.reduceMotion ? .27:1;
  const hand=r.grasp||0;
  const yaw=-Math.PI*.5+.011*bob-tilt*(.39*r.lean+.438*hand);
  const pitch=(hold?-.16:r.stage==='ready'?-.194:-.251)+.006*drum*s.step*mild;
  c.x=x+.132;c.y=y;c.z=z+bob;
  c.z+=.116*hand;c.x-=.129*hand;c.y-=.259*hand;
  look.turn=yaw;look.tilt=pitch-tilt*(.428*r.lean+.211*hand);
  s.cinema=1.032+stride*.067*mild;
 }
 s.roll=r.side?0:drum*.012*s.step;
};
function resultCam(r,p,c,look,t,dt){
 const x=t.x||0;
 // Keep the front axle and the surviving end of the bridge in shot.
 // A failed stop can pitch a cab through the deck. Follow its actual
 // centre through the fall instead of a countdown or a canned path.
 const j=s.status.rail.train[0]*4,b=s.bounds;
 const visible=j&&b[j+3]>0;
 const u=visible?b[j]:x,y=visible?b[j+1]:10,z=visible?b[j+2]:rail;
 const wide=r.stage==='wreck',side=r.side?-1:1;
 if(r.lost&&r.stage!=='wreck'&&r.stage!=='stopped'&&x<29.5){
  // A high truck shot runs down the line, clear of the arcades.
  c.x=x-8.24;c.y=15.09;c.z=rail+2.93*side;
  look.turn=Math.atan2(-10.34,c.z-rail);
  look.tilt=-.331;s.cinema=.924;s.roll=0;return;
 }
 const target=wide?u:Math.min(41,x+7.3);
 c.x=wide?53.86:50.93;c.z=rail+(wide?22.9:16.24)*side;
 c.y=wide?14.16:13.37;
 look.turn=Math.atan2(c.x-target,c.z-z);
 look.tilt=Math.atan2((wide?y:8.55)-c.y,Math.hypot(c.x-target,c.z-z));
 s.cinema=wide?.85:.784;s.roll=s.walkSpeed=0;
}
function jump(r,a,p,rel,tap,dt){
 // Allow a press on the approach, including just before the feet
 // touch down on the previous car. A missed edge is a real fall.
 const pictured=r.next;
 while(r.next<marks.length&&rel>marks[r.next]+2.08)r.next++;
 const target=marks[r.next];
 r.delta=target==null?0:target-rel;
 r.prompt=target!=null&&r.delta<=2.48&&r.delta>=-1.6;
 if(tap&&target!=null&&r.next===pictured){
  r.press=time.now;
  if(r.delta< -1.69||r.delta>4.03)r.queued=-2;
  else r.queued=r.next;
 }
 if(r.queued===-1)return false;
 if(r.queued===-2){r.queued=-1;return true;}
 if(r.queued!==r.next||time.now-r.press>.81){r.queued=-1;return false;}
 if(r.delta>.121||!s.walkDeck)return false;
 r.next++;r.leaps++;r.queued=-1;r.prompt=false;
 return true;
}
function act(r,t,a,p,c,look,dt,railway,hit,issue){
 const link=railway?.express||r.lastExpress;
 const id=railway?.train?.[0]||0;
 const nose=id&&poses[id*16+15]&&railway?.down===0?poses[id*16+12]-37.34:(link?.x??-37.34);
 r.speed=Math.abs(railway?.velocity||0);
 r.gap=link?.gap??74.81;
 if(link&&!r.seen){
  r.seen=true;r.sentUntil=0;
  if(link.stop<0&&link.brake<0){
   // Place a joining runner once, on the freight roof. The solver
   // and the moving contact, not this entry point, carry them onward.
   p.x=nose-38.32;p.y=12.532;p.z=rail;
   restart();r.stage='run';
  }
 }
 if(link?.stop>=0){
  r.stage=link.saved?'stopped':'wreck';
  r.rest=link.stop;r.winner=link.driver;
 }else if(link?.brake>=0)r.stage='braking';
 const finished=r.stage==='wreck'||r.stage==='stopped';
 const run=r.stage==='run';
 if(r.stage==='ready'&&hit&&time.now-r.press>.32){
  r.press=time.now;r.sentUntil=time.now+1.49;issue({tool:43});s.lastShot=time.now;
 }
 // Before walk() the shoe is still on the previous pose. Compare
 // it with the cab from that same pose so the takeoff line does not
 // slide backwards on a slow display or a catch-up physics packet.
 const rel=r.wagon>=0&&s.walkDeck&&railway?.train[r.wagon]===s.walkDeck&&Number.isFinite(r.pos)?r.pos:p.x-nose;
 // An input during the last part of the descent can reach for the
 // handle. The valve can only open once a foot is on its car.
 if(run&&hit&&r.next>=5&&rel>.355)r.reachAt=time.now;
 const pending=time.now-(r.reachAt??-6)<.42;
 r.reaching=pending;
 const close=!!id&&railway.handle===id&&s.walkDeck===id&&rel>=1.12&&rel<4.38&&p.y>12.51&&p.y<13.08&&Math.abs(p.z-rail)<1.64;
 r.close=close;r.open=!!link?.open;r.reach=Math.max(0,2.7-rel);
 if(run&&r.next>=5&&close&&(hit||pending)&&time.now-r.press>.131){
  r.reachAt=-6;r.reaching=false;
  issue({tool:43,alt:true,x:rel,y:p.y,z:p.z-rail});
  r.press=time.now;r.latched=link.t;r.sentUntil=time.now+.52;s.lastShot=time.now;
 }
 // A late pose can put the runner straight on the handle. Retire
 // the last Jump before advertising Brake on that landing.
 if(run&&close&&r.next<5){r.next=5;r.queued=-1;r.prompt=false;}
 const sprint=run&&rel<2.74&&!r.lost;
 const foot=link?.brake??-1;
 const head=bound((rel+1.8)/3.76,0,1);
 r.lean=(r.lean||0)+(head*bound((36-foot)/12,0,1)-(r.lean||0))*(1.-Math.exp(-dt*11));
 r.grasp=foot<0?0:bound((foot+1)/9,0,1)*bound((31-foot)/12,0,1);
 r.palm=foot<0?0:bound((foot+1)/8,0,1)*bound((28-foot)/10,0,1);
 buttons.move.forward=sprint?bound((2.73-rel)*(r.air?.816:2.04),0,1):0;
 buttons.move.right=sprint?bound(a.move.right,-1,1)*.74:0;
 buttons.jump.pressed=!!(sprint&&!close&&jump(r,a,p,rel,hit&&!pending,dt));
 if(buttons.jump.pressed){r.takeoff=time.now;s.surge=.277;}
 let offset=0;
 {
  offset=walk(t,buttons,p,dt,-Math.PI*.5,false,0);
  r.wagon=s.walkDeck&&railway?.train?railway.train.indexOf(s.walkDeck):-1;
  const air=!s.walkDeck;
  if(!air&&r.air&&r.takeoff!=null&&time.now-r.takeoff>.36)r.landed=time.now;
  r.air=air;r.pos=p.x-nose;r.height=p.y;
  const airborne=r.air&&r.takeoff!=null?bound((time.now-r.takeoff)/.855,0,1):0;
  const settle=r.landed==null?0:bound((time.now-r.landed)/.255,0,1);
  r.bound=Math.sin(airborne*Math.PI);r.sink=Math.sin(Math.PI*settle)*(1.-settle)*1.64;
  if(r.sink>0&&!me?.reduceMotion)offset-=.092*r.sink;
  if(r.wagon>=0)r.last=r.wagon;
  if(run&&(p.y<10.9||Math.abs(p.z-rail)>2.25)&&!r.lost){r.lost=true;r.loss=link.t;}
  r.outside=!!(finished||r.lost&&link.t-r.loss>=11||r.stage==='braking'&&link.brake>=51);
  if(r.outside)resultCam(r,p,c,look,link,dt);
  else footCam(r,p,c,look,offset,dt);
 }
 look.locked=false;
 t.at.x=p.x;t.at.y=p.y;t.at.z=p.z;t.rotation.y=-Math.PI*.5;
 if(t.suit){
  const kit=t.suit;
  kit.mine=+(!r.side&&!r.outside);kit.weapon=11;kit.grapple=0;
  // The local gloves and the whole-body pose use the same takeoff,
  // touchdown and valve travel. No extra room commands per stride.
  const grip=r.grasp||0,bend=r.sink||0,leap=r.bound||0;
  kit.stride=s.bob;kit.pace=finished?0:s.step;
  kit.pitch=-.096-.148*leap-.194*grip-.075*bend;
  kit.kick=leap-grip;kit.crouch=.126*bend+.294*grip;
  // The owner is intentionally absent from the guest list. A dedicated
  // local row keeps the side camera in lockstep with the actual runner.
  updateCrewMotion(t,time.now);capture(t,time.now,15);
  if(typeof gpu!=="undefined"&&gpu.writeBuffer)gpu.writeBuffer(tracks,480,32);
 }
}
export function roofRun(t,a,touch,p,c,look,dt,issue){
 let r=s.runaway;
 if(r&&r.epoch!==s.resetTick){dismount(t);r=null;}
 const request=touch.roofs||a.six.pressed&&a.run.held;
 const select=!!touch.roofs;
 touch.roofs=false;
 if(!r&&!request)return false;
 const rail=s.status?.rail;
 const entering=!r;
 if(!r){
  if(s.playing||s.loading||s.syncing||s.oilRun||s.guiding||s.driving||s.airshow||s.carrying||s.wing||s.onboard||s.racing||s.breaker||s.blockView)return false;
  if(rail?.down&&!rail.express||rail?.phase&&!rail.express||rail?.missing&&!rail.express||rail?.express?.stop>=0){say('Viaduct down   ·   Back next round');return true;}
  r=enter(p,c,look);
 }
 if(s.playing||s.replay||s.syncing||a.det.pressed||touch.use||a.info.pressed||a.stunts.pressed&&!select){
  touch.use=false;leave(t,p,c,look);return true;
 }
 // Once aboard, every jump and brake depends on the moving train.
 // A partial report is neither a new start nor a fall off the roof.
 const stage=roofStage(r,rail),missing=stage==='waiting',box=r.box;
 r.box=false;
 if(rail)r.sawRail=true;
 if(stage==='over'){leave(t,p,c,look);say('Train unavailable   ·   Back next round');return true;}
 const recovering=r.waiting!=null;
 if(missing||recovering){
  r.queued=-1;r.reachAt=-6;r.reaching=false;touch.roofTap=false;
  r.block=true;
  if(pad.active){fence();a.move.right=0;}
  retireClick(pointer.buttons&1);touch.fly=false;
  if(missing){
   r.waiting??=time.now;
   if(time.now-r.waiting>=.45){leave(t,p,c,look);say('Train unavailable');}
   // If only the express record dropped out, the steel underfoot
   // can still be moving. Follow the actual cab pose and finish a
   // jump in progress. Never synthesize a jump or a brake command.
   else if(r.lastExpress&&r.cab&&rail?.train?.[0]===r.cab&&rail.down===0&&poses[r.cab*16+15]){
    act(r,t,a,p,c,look,dt,rail,false,issue);
   }
   return true;
  }
  r.waiting=null;
 }
 const changed=entering||recovering||!r.seen&&!!rail?.express||
  r.seen&&(r.cab&&r.cab!==rail.train[0]||r.by!=null&&r.by!==rail.express.by)||
  (r.action==='starting'||r.action==='pulling')&&stage!==r.action;
 if(changed){r.queued=-1;r.reachAt=-6;r.reaching=false;}
 r.lastExpress=rail?.express;r.cab=rail?.train?.[0];r.by=rail?.express?.by;
 const down=!!(a.fire.pressed||a.fire.held||touch.fire);
 if(!down)r.block=false;
 // Preserve the keyboard shortcut by its actual edge. Spawn's shared
 // stick can still be forward on a mouse or touch handoff.
 const jumpKey=a.jump.pressed&&(a.jump!==pad.A||stage==='jump');
 const press=!r.held&&(a.fire.pressed||touch.fire)||jumpKey||
  stage==='ready'&&(a.upKey?.pressed||t.walk?.arrowU?.pressed);
 const tapped=touch.roofTap===stage&&(stage!=='jump'||touch.roofGap===r.next);
 const hit=!changed&&!r.block&&(tapped||!box&&press);
 r.held=down;touch.roofTap=false;
 // Catch the same running train. Never request a round reset or leave
 // a retry behind for a different train, replay or lobby.
 if(hit&&stage==='fall'){
  leave(t,p,c,look);r=enter(p,c,look);
  r.lastExpress=rail.express;r.cab=rail.train[0];r.by=rail.express.by;
 }else if(hit&&!pad.active&&!pointer.touch&&r.rest>=33){
  leave(t,p,c,look);return true;
 }
 if(a.fly.pressed||touch.fly){touch.fly=false;r.side=!r.side;}
 const active=stage==='ready'||stage==='jump'||stage==='brake';
 act(r,t,a,p,c,look,dt,rail,active&&hit,issue);
 // A partial squeeze or the late half of a click belongs to the
 // pictured action, including while dispatch or the brake is pending.
 r.action=roofStage(r,rail);
 r.blockTap=changed||stage!==r.action;
 if(r.blockTap||!active&&stage!=='fall'){
  blockTriggers(true);retireClick(pointer.buttons&1);
 }
 return true;
}
