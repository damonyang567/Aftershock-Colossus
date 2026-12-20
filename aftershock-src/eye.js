import {brassMotion} from './outbreak/camera/lensPulse.js';
import {vergeSway} from './outbreak/verge.js';
import {xr} from './games/headset.js';
import {soleContact,lensWords} from './games/soleContact.js';
import {localLevel} from './games/tideTable.js';
import {miamiID,tide as miamiTide} from './miami/card.js';
import {grid} from './stage.js';
import {cameraWalk,presentWalk,releaseWalk,stopWalk,walking} from './outbreak/camera/walking.js';
import {zombies} from './outbreak/enter.js';
import {dressCrew} from './suit.js';
import {state as s,positions} from './state.js';
import {stops,marinaOpen,openSea} from './od/stops.js';
export const schema={look:"aim"};
export const local=true;
const deck=stops[0];
const p=s.game===5?[deck.x,deck.y,deck.z,deck.yaw,deck.tilt]:positions[0];
export const lens=spawn({eye:{},at:[1,p[0],p[1]+1.65,p[2]],rotation:[p[4],p[3],0],camera:1.014});
s.streetLens=lens;
// Distribute the lens samples across the pixel, avoiding a hole
// through its centre. Each adjacent pair balances exactly.
// Aiming and firing still use the player's exact turn and pitch.
const samples=[
 .234375,-.3828125,-.234375,.3828125,-.046875,-.1953125,.046875,.1953125,
 .3984375,-.0625,-.3984375,.0625,-.296875,-.328125,.296875,.328125
];
// With two ticks between pictures a repeating eight-step pattern
// sees only four positions, missing some thin rails entirely. Once the
// camera settles, cover every 1/128 interval in both axes. The order
// spreads the samples even when only every second or fourth is drawn.
// Keep opposite pairs, and the short sequence for turns and recoil.
const ranks=[
 -47,-71,77,41,67,15,-85,-127,-27,91,-5,73,-109,33,-69,113,
 45,-35,-25,-89,123,11,83,-61,-117,-37,1,95,43,-99,-63,3,
 55,119,-81,93,23,-75,-17,-39,111,-79,-29,87,49,9,-121,-115,
 -13,53,101,59,-65,31,97,-57,-51,-107,19,7,-105,125,103,-21
];
const careful=new Float32Array(256);
for(let k=0;k<ranks.length;k++){
 const u=ranks[k],v=((111*u+128)&255)-128;
 careful[4*k]=u/256;careful[4*k+1]=v/256;
 careful[4*k+2]=-u/256;careful[4*k+3]=-v/256;
}
const shift=new Float32Array(lensWords+8);
export const buffers={rayShift:shift};
let index=0,set=false,study=0,zSprint=0;
let poseTicket=0,editor=false;
let wasImmersive=false,returnsFromVR=0;
let lastX=0,lastY=0,lastZ=0,lastTurn=0,lastTilt=0,lastRoll=0,lastFov=0;
let glassX=0,glassY=0,lastWidth=0,lastHeight=0,lastScale=0,lastScene=-1;
function samePose(t,fov){
 const a=t.at,r=t.rotation;
 // Shadows can stay put on a camera pan. Reflection cameras need
 // the new view, except for subpixel tremors in the supported lens.
 // Each reflection is read through the camera that produced it.
 // With a fixed eye a turn only exposes new rays around the border.
 // Accumulate the change since that view, even during a slow pan.
 // The eye rotates around the lens during an impact. The reflected
 // directions are unchanged, so keep the mirror centred on the aim.
 const angle=Math.abs(s.mirrorYaw-glassY)+Math.abs(s.mirrorTilt-glassX);
 s.cameraShift=a.x!==lastX||a.y!==lastY||a.z!==lastZ||Math.abs(fov-lastFov)>1e-6||
  angle>fov*.0021;
 if(s.cameraShift){glassY=s.mirrorYaw;glassX=s.mirrorTilt;}
 // Moving traffic does not move the lens. Surface ownership in the
 // film pass distinguishes a passing cab from the wall behind it.
 const outside=!!me?.god;
 const resting=!outside&&outside===editor&&canvas.width===lastWidth&&canvas.height===lastHeight&&detail===lastScale&&shift[2]===lastScene&&
  a.x===lastX&&a.y===lastY&&a.z===lastZ&&
  Math.abs(fov-lastFov)<1e-7&&Math.abs(r.y-lastTurn)+Math.abs(r.x-lastTilt)+Math.abs(r.z-lastRoll)<1e-7;
 lastWidth=canvas.width;lastHeight=canvas.height;lastScale=detail;lastScene=shift[2];
 lastX=a.x;lastY=a.y;lastZ=a.z;
 lastFov=fov;lastTurn=r.y;lastTilt=r.x;lastRoll=r.z;
 // Simulation can run many steps between two pictures. Keep a ticket
 // for each uninterrupted pose, before subpixel jitter. An editor can
 // fly an independent camera, so let those pictures reproject normally.
 editor=outside;
 if(!resting)poseTicket=(poseTicket+1)&1048575;
 shift[12]=poseTicket>>>10;shift[13]=poseTicket&1023;
 study=resting?Math.min(80,study+1):0;
 return study;
}
// The view and the sole test use the same free surface at their own positions.
function localSurface(s,x,y,z){
 if(s.game===4)return localLevel(x,z,s.status?.tide?.age??-1);
 if(s.game===miamiID)return miamiTide(x,y,z,s.status?.resort);
 if(s.game!==5)return -Infinity;
 const ship=s.status?.ship;
 if(!ship)return Infinity;
 const sink=ship.sink||0,roll=ship.roll||0,pitch=ship.pitch||0;
 // Use unrounded trim for the strict 9 m cutoff, as in the mover.
 const outside=openSea(x,y,z)||marinaOpen(x,z,sink-roll*x+pitch*z,s.zombies?grid:null);
 const sea=shift[8]-shift[9]*x+shift[10]*z;
 let surface=outside?sea:ship.flood>0?Math.max(-12,sea-12*(1-ship.flood)):-10000;
 if(ship.lounge>=0&&x>4&&x<29&&z> -85&&z< -50)surface=Math.max(surface,Math.min(sea,-4+(ship.loungeDepth??ship.lounge*.44)));
 if(y>42.7&&Math.hypot(Math.max(0,Math.abs(x-2)-7.1),Math.max(0,Math.abs(z-3.5)-18.6))<3.9){
  const elapsed=Math.max(0,(ship.breach??-1)-.12);
  surface=Math.max(surface,45.25-1.21*(1-Math.exp(-elapsed*.63)));
 }
 return surface;
}
const walkWater=(x,y,z)=>localSurface(s,x,y,z);
export function step(t,dt){
 releaseWalk(t);
 zombies()?.releaseShoulder(t);
 const a=t.eye.look;
 // The ship can arrive several frames before the round admits the player.
 // Show the deck during that gap, including a join from the main menu.
 if(s.game===5&&!s.admitted&&(!s.ready||s.lobby?.waiting||s.respawn)){
  t.at.x=deck.x;t.at.y=deck.y+1.65;t.at.z=deck.z;
  a.tilt=deck.tilt;a.turn=deck.yaw;
 }else if(!set){a.tilt=p[4];a.turn=p[3];}
 set=true;
 if(!Number.isFinite(a.turn))a.turn=Number.isFinite(lastTurn)?lastTurn:p[3];
 if(!Number.isFinite(a.tilt))a.tilt=Number.isFinite(lastTilt)?lastTilt:p[4];
 a.tilt=Math.min(1.548,Math.max(-1.548,a.tilt));
 // A page kept open across an edit may still have the earlier
 // effect record. Reject incomplete motion before it reaches the lens.
 if(!Number.isFinite(s.shake))s.shake=0;
 if(!Number.isFinite(s.kick))s.kick=0;
 if(!Number.isFinite(s.ignition))s.ignition=-10;
 if(!Number.isFinite(s.rocketYaw))s.rocketYaw=1;
 if(!Number.isFinite(s.zoom))s.zoom=0;
 const mild=me?.reduceMotion||xr.active?0:1;
 // Long lenses sit on a support. They transmit the low component of
 // a ground shock without magnifying all of the hand-held vibration.
 const mount=s.cinema?Math.min(1,.47*s.cinema):1;
 const rumble=s.shake*mount;
 const u=Math.max(0,time.now-s.ignition);
 // Separate the short shoulder impact from the much slower return to
 // the original sight picture. Neither rotates the player's actual aim.
 const blow=u<.5?Math.exp(-13*u):0;
 const slam=blow?(1-.48*Math.exp(-126*u))*blow:0;
 const shoulder=mild*(1.-.48*s.zoom)*Math.min(1,(s.cinema||1)*1.52);
 const kick=(rumble*(Math.sin(39*time.now)+.39*Math.sin(73*time.now))+s.kick)*mild;
 t.rotation.y=a.turn+rumble*Math.cos(32*time.now)*.61*mild;t.rotation.x=a.tilt+kick;
 t.rotation.z=mild*(rumble*.4*Math.sin(time.now*28)+Math.sin(s.bob)*s.step*.0021);
 if(u<.5){
  t.rotation.x+=shoulder*(slam*.067*Math.cos(18*u)-.005*Math.sin(40*u)*blow);
  t.rotation.y+=shoulder*s.rocketYaw*(.0092*Math.sin(26*u)+.0023)*blow;
  t.rotation.z+=shoulder*(.026*Math.cos(18*u)+.005*Math.sin(91*u))*slam;
 }
 if(s.racing||s.wing||s.airshow||s.oilRun||s.runaway)t.rotation.z+=mild*(s.roll||0);
 if(s.zombies&&s.zSlideLean&&mild&&!s.zExit&&!s.loading&&!s.syncing&&!s.hidden&&!s.cinema&&
    s.outbreak?.phase!=='lost'&&s.outbreak?.players?.some(q=>q.id===s.outbreak.localId&&q.hp>0)){
  t.rotation.z+=s.zSlideLean;
 }
 if(s.zombies&&mild&&!s.zExit&&!s.loading&&!s.syncing&&!s.hidden&&!s.cinema&&s.outbreak?.phase!=='lost'){
  const w=s.outbreak,p=w?.players?.find(q=>q.id===w.localId);
  if(p?.hp>0&&p.vergeTicks>0)vergeSway(t,p,w.time);
 }
 if(s.guiding&&s.dash&&!xr.active){
  t.rotation.y+=s.dartNudge;t.rotation.x+=s.dartPitch;t.rotation.z+=s.dartBank;
 }
 if(!xr.active){
  zombies()?.attackResponse(t,s,a,time.now);
  zombies()?.moveShoulder(t,s,a,time.now);
 }
 // Rotate about the optical axis only. The centre ray of every weapon
 // still agrees with the aim while the player watches the deck heel.
 const ship=s.game===5?s.status?.ship:null;
 const sink=ship?.sink||0,roll=ship?.roll||0,pitch=ship?.pitch||0;
 shift[8]=sink;shift[9]=roll;shift[10]=pitch;shift[11]=s.game===5?1:0;
 let surface;
 if(ship){
  // The ocean surrounds the watertight shell. Interior rooms, the broken
  // viewing gallery and the glass lido each have their own free surface.
  const {x,y,z}=t.at;
  surface=localSurface(s,x,y,z);
  shift[11]=1+Math.max(0,surface-y)/Math.hypot(shift[9],1,shift[10]);
 }else if(s.game===miamiID){
  // Negative depth keeps the city sky and its lighting rig active.
  const {x,y,z}=t.at;
  surface=localSurface(s,x,y,z);
  shift[11]=Math.min(0,y-surface);
 }
 if(ship&&mild&&(shift[9]||shift[10])){
  const yaw=t.rotation.y,tilt=t.rotation.x;
  const ux=shift[9]*Math.cos(yaw)+shift[10]*Math.sin(yaw);
  const uy=Math.cos(tilt)+Math.sin(tilt)*(shift[9]*Math.sin(yaw)-shift[10]*Math.cos(yaw));
  const nearPole=Math.min(1,Math.max(0,(Math.cos(tilt)-.16)*3));
  t.rotation.z+=Math.atan2(-ux,Math.max(.08,uy))*nearPole;
 }
 let walkingView=false;
 if(cameraWalk.valid&&s.zombies&&s.outbreak&&s.admitted&&s.ready&&!xr.active&&!s.zExit&&!s.loading&&!s.syncing&&!s.hidden&&
    !s.cinema&&!s.playing&&!s.respawn&&!s.pendingReset&&!s.entering&&!s.zNoLanding&&!s.lobby?.waiting&&
    s.outbreak?.phase!=='lost'){
  if(presentWalk(t,cameraWalk,time.now,a.turn,s.zoom,!mild,!!(!pointer.touch&&pointer.dx&&!s.zPad),
    surface,ship?walkWater:null)){
   walkingView=true;
   t.rotation.z-=mild*Math.sin(s.bob)*s.step*.0021;
  }
 }else stopWalk();
 const aspect=canvas.width/canvas.height;
 const vfov=s.cinema?Math.min(1.38,2*Math.atan(Math.tan(s.cinema*.5)*Math.max(1,.918/aspect))):(me?.fov||(aspect<1?1.32:s.zombies?68*Math.PI/180:1.014));
 s.fieldForce+=(Math.min(1,s.carrying?.82:0)-s.fieldForce)*(1-Math.exp(-dt*7.5));
 s.surge*=Math.exp(-dt*7.34);
 let fov=vfov*(1-s.zoom*.43+s.walkSpeed*.0025+mild*(s.surge*.077-s.fieldForce*.049)+shoulder*slam*.113);
 if(s.zombies&&s.outbreak&&s.tool===9&&!s.cinema&&!s.loading&&!s.syncing&&!s.hidden&&!s.zExit&&s.outbreak.phase!=='lost'){
  // The world and the sight close on the same eased curve. Preserve the
  // player's chosen base angle, even if it's narrower than the donor's.
  const aim=s.zoom,focus=aim*aim*(3-2*aim);
  const pace=Math.max(0,Math.min(1,(s.walkSpeed-5.5)/1.98))*s.step;
  zSprint=mild&&dt<=.25?(walkingView?walking.widen():zSprint+(pace-zSprint)*(1-Math.exp(-dt*(pace>zSprint?6:9)))):0;
  const widen=7.1*Math.PI/180*zSprint*zSprint*(3-2*zSprint)*(1-aim)*(1-aim);
  fov=vfov*(1+mild*(s.surge*.077-s.fieldForce*.049)+shoulder*slam*.113)
      -Math.min(19*Math.PI/180,vfov*.43)*focus+widen;
 }else zSprint=0;
 if(xr.active)fov=vfov;
 t.camera=fov;
 s.mirrorYaw=a.turn;s.mirrorTilt=a.tilt;
 s.viewerX=t.at.x;s.viewerY=t.at.y;s.viewerZ=t.at.z;
 const footprint=2*Math.tan(fov*.5)/Math.max(240,canvas.height*Math.min(1.75,Math.max(.62,detail)));
 s.footprint=footprint;
 if(s.company)dressCrew(s.liveGuests,t.at,footprint);
 soleContact(shift,s,t.at,grid,localSurface);
 const zoom=Math.abs(Math.cos(t.rotation.x));
 const sampling=!xr.active&&zoom>.15&&s.ready?footprint:0;
 // Discard the loading sketch when the finished street takes over.
 // The half step is separate from every weather and lighting change.
 // In the headset Spawn rotates each eye after the body camera is set.
 // A stationary player can still be turning. Start fresh when the flat
 // camera returns, even if its position and the world never changed.
 if(wasImmersive&&!xr.active)returnsFromVR++;
 wasImmersive=xr.active;
 shift[2]=(s.flashReset+returnsFromVR)*8+(+s.night)*4+(s.storm?3:s.brokenSky?2:+s.overcast)+(s.streetPainted ? .5 : 0);
 shift[3]=samePose(t,fov);
 // Match the resolve pass to the very same sample as the shader flag.
 // A missing or stale pose must never turn off the flat film.
 s.vrDirect=!!(s.vrStreet&&xr.active&&(s.game===2||s.game===4||s.game>=100));
 if(xr.active)shift[3]=s.vrDirect?-2:-1;
 const settled=study>=24&&s.game===2&&!s.zombies;
 const taps=settled?careful:samples,slot=settled?index:index&15;
 shift[0]=taps[slot]*sampling;
 shift[1]=taps[slot+1]*sampling/Math.max(.15,zoom);
 shift[4]=s.moving||s.playing?1:0;
 shift[5]=mild;
 // A roughly 1/120 s shutter. Slow replay and slow time already
 // supply smaller displacements. Never increase the exposure there.
 shift[6]=Math.min(.5,.0083/Math.max(.016,dt));
 // The survival hands occupy the same near-depth band as the launcher.
 // Keep old frames off sliding parts and newly ejected shells.
 const hands=s.zombies&&s.tool===9&&s.outbreak&&!s.cinema&&!s.hidden&&!s.zExit;
 brassMotion(shift,lensWords,hands);
 shift[7]=hands||s.tool===0&&s.game!==3?3:Math.max(0,shift[7]-1);
 index=(index+2)&255;
 t.rotation.x+=shift[0];t.rotation.y+=shift[1];
 gpu.writeBuffer(shift);
 s.shake*=Math.exp(-dt*8.3);s.kick*=Math.exp(-dt*16);s.recoil*=Math.exp(-dt*9);
}
