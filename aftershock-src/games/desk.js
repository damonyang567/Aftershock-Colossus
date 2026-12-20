// A stationary camera with a free cursor. Project the actual sight
// line into the same spatial index that a walking player uses.
import {pad,cursorStep} from './pad.js';
import {endStroke} from './bindings.js';
import {state as s} from '../state.js';
import {grid} from '../stage.js';
let prior=null;
let scale=1,started=0,hover=-1,lastW=0,lastH=0,padCursor=false;
const brush=[.021,.044,.064];
const interval=[.143,.068,.326];
export function desk(a,c,look,touch,dt,issue,restore){
 // A resize keeps the cursor's screen fraction but changes the point
 // beneath it. Never connect those two points with a live brush.
 const resize=lastW&&(lastW!==canvas.width||lastH!==canvas.height);
 const selecting=a.next.pressed||a.previous||a.one.pressed||a.two.pressed||a.three.pressed||touch.tool!=null;
 const restarting=!s.respawn&&a.reset.held&&(a.reset.pressed||s.reset);
 if(resize||selecting||a.other.pressed||restarting||touch.restore||
    a.replay.pressed||a.info.pressed||s.respawn||s.status?.result)endStroke(a);
 if(s.respawn){
  s.respawn=false;s.reset=0;s.fly=false;s.tool=1;s.scan=false;s.hidden=false;s.help=false;
  s.station=-1;s.north=-1;s.eye=0;s.shake=0;s.bob=0;s.step=0;s.zoom=0;
  scale=1;hover=-1;prior=null;s.recoil=0;started=time.now;lastW=lastH=0;padCursor=false;
 }
 // A result replaces Help. Never leave an invisible overlay between
 // the player and Restart or City. Help also brings a hidden tray back.
 const result=s.status?.result;
 if(result)s.help=false;
 if(a.replay.pressed&&!s.syncing&&!s.help&&!s.pendingReset)s.replay=true;
 if(a.info.pressed&&!s.playing){s.hidden=false;s.help=!result&&!s.help;}
 else if(a.quiet.pressed&&s.help){endStroke(a);s.help=s.hidden=false;prior=null;s.reset=0;return;}
 // Only the live specimen accepts tools or a restart. The return to
 // live play must also begin a new stroke, even with an empty film.
 if(s.help||a.info.pressed||s.playing||s.replay||s.syncing||s.pendingReset){
  prior=null;s.reset=0;return;
 }
 if(a.quiet.pressed)s.hidden=!s.hidden;
 if(a.stats.pressed)s.showStats=!s.showStats;
 if(a.one.pressed)s.tool=0;
 if(a.two.pressed)s.tool=1;
 if(a.three.pressed)s.tool=2;
 if(a.next.pressed||a.previous)s.tool=(s.tool+(a.previous?2:1))%3;
 if(pad.active)scale=Math.max(.684,Math.min(1.19,scale+dt*(+pad.Down.held-+pad.Up.held)*.51));
 if(touch.tool!=null){s.tool=touch.tool;touch.tool=null;}
 if(pointer.wheel)scale=Math.max(.684,Math.min(1.19,scale+pointer.wheel*.00091));
 const aspect=canvas.width/canvas.height;
 const pitch=-1.066-.305*Math.max(0,Math.min(1,(1-aspect)*1.8));
 const sn=Math.sin(pitch),co=Math.cos(pitch);
 const d=.957*Math.max(1,.794/aspect);
 const f=.362*scale*Math.max(1,1.205/Math.max(aspect,.794));
 s.cinema=2*Math.atan(f);
 s.zoom=0;s.walkSpeed=0;s.movingHand=false;
 look.locked=false;look.turn=0;look.tilt=pitch;
 c.x=0;c.y=.843-d*sn;c.z=.001+d*co;
 // Never resume a partial restart from another hand or a closed menu.
 s.reset=restarting?(a.reset.pressed?0:s.reset)+3*dt:0;
 if(!s.reset)s.resetSent=false;
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.resetSent=true;s.reset=0;restore();return;
 }
 s.wait=Math.max(0,s.wait-dt);
 const px=pointer.x,py=pointer.y;
 if(pointer.dx||pointer.dy||pointer.down){hover=time.now;padCursor=false;}
 const use=hover>=started||pointer.down;
 let x=use?px:canvas.width*.5,y=use?py:canvas.height*.5;
 // On unplug keep the last target until the pointer actually moves.
 if((pad.active||padCursor)&&lastW&&lastH){
  x=s.cursorX*canvas.width/lastW;y=s.cursorY*canvas.height/lastH;
 }
 if(pad.active){
  padCursor=true;
  const move=cursorStep(a,dt),step=canvas.height*.61;
  x=Math.min(canvas.width,Math.max(0,x+step*move.x));
  y=Math.min(canvas.height,Math.max(0,y+step*move.y));
 }
 lastW=canvas.width;lastH=canvas.height;
 const u=(2*x-canvas.width)*f/canvas.height,v=(1-2*y/canvas.height)*f;
 const n=1/Math.sqrt(1+u*u+v*v);
 const dx=u*n,dy=(sn+v*co)*n,dz=(-co+v*sn)*n;
 const h=grid.ray(c.x,c.y,c.z,dx,dy,dz,3.8);
 s.hit=h;
 const r=h?h.d:d;
 const X=c.x+dx*r,Y=c.y+dy*r,Z=c.z+dz*r;
 const valid=h&&Math.abs(X)<.41&&Math.abs(Z)<.315&&[20,21,28,45,51].includes(h.m);
 s.cursorX=x;s.cursorY=y;s.cursorR=canvas.height*brush[s.tool]/(2*f*r*n);
 s.cursorValid=!!valid;
 if(s.status?.result||!valid||
   !(a.fire.held||a.fire.pressed||pointer.down&&!a.blockPointer)||time.now<started+.205||
   // The mouse toolbar guard must not eat a trigger above the brush row.
   !pad.active&&!pointer.touch&&y>canvas.height-95&&!s.hidden){
  prior=null;return;
 }
 // A pointer drag can start without a mapped Fire edge. Its first
 // cut must not span the gap from the last controller stroke.
 if(pad.interrupted||pad.engaged||a.fire.pressed||s.tool!==1)prior=null;
 if(s.wait>0)return;
 const length=prior?Math.hypot(prior[0]-X,prior[1]-Y,prior[2]-Z):Infinity;
 if(length<.003&&time.now-s.lastShot<.19)return;
 const join=length<.24;
 const [ox,oy,oz]=join?prior:[X,Y,Z];
 s.wait=interval[s.tool];
 s.lastShot=time.now;
 prior=s.tool===1?[X,Y,Z]:null;
 issue({tool:s.tool,x:X,y:Y,z:Z,ox,oy,oz,alt:join,dx,dy,dz});
}
