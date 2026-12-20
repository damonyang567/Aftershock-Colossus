import {departure,hoistAssist,trigger,cancelHoist} from './longline.js';
import {retireSeatFire} from './bindings.js';
import {pilotSeat,dismissSeat} from './triggers.js';
import {pad,fence,waitForSeat} from './pad.js';
import {say,state as s} from '../state.js';
import {aim,restart} from '../mover.js';
import {grid} from '../stage.js';
let next=-1,prior=null,fuse=0,aircraftId;
export function idlePilot(issue){
 if(!prior||!(prior.x||prior.y||prior.z||prior.alt))return;
 prior={...prior,x:0,y:0,z:0,alt:false};
 issue(prior);
}
export function leavePilot(issue,until=time.now){
 s.jumping=until+.56;s.boarding=0;
 dismissSeat(s,'padAirExit',pilotSeat(s)?s.status.bird.id:s.onboard?aircraftId:undefined);
 issue({tool:19});
}
function bail(p,c,h,look){
 s.airTracking=false;s.onboard=false;s.boarding=0;s.fly=true;s.recoil=.64;s.surge=.99;
 p.x=c.x;p.y=Math.max(.18,c.y-1.67);p.z=c.z;
 s.tool=0;s.wait=.218;s.ignition=-1;s.zoom=0;
 s.cinema=0;s.station=-1;s.north=-1;s.rail=-1;restart();
 say(h?.dead?"Mayday   ·   Ejected":"Ejected   ·   Hold to fire");
}
export function flyship(t,a,touch,p,c,look,issue,restore,dt){
 const h=s.status?.bird,now=time.now;
 const ask=a.hijack.pressed||touch.hijack;touch.hijack=false;
 if(s.playing)return false;
 // Returning from the directory to a granted seat isn't an Eject.
 const exit=ask&&(s.onboard||a.stunt!=='hijack'&&a.kitAction!=='hijack')||a.det.pressed||touch.use;
 // A missing report says nothing about the pilot. Keep the camera,
 // stop manual flight once and let the player eject while waiting.
 // On return retire the last waiting-frame inputs before applying them.
 if(s.onboard&&(s.padFlightLost||!h)){
  retireSeatFire(a,touch);
  cancelHoist();
  if(pad.active){fence();a.move.right=a.move.forward=0;}
  if(!h){
   idlePilot(issue);
   s.padFlightLost=!exit;
   if(exit){touch.use=false;leavePilot(issue);bail(p,c,h,look);}
   return true;
  }
 }
 s.padFlightLost=false;
 if(s.onboard&&(h?.dead||h?.pilot!==s.owner)){
  bail(p,c,h,look);return true;
 }
 const changed=s.onboard&&h.id!==aircraftId;
 if(changed)retireSeatFire(a,touch);
 if((!s.onboard||changed)&&pilotSeat(s)&&!(s.jumping>now)){
  // A late grant can bypass the boarding prompt. A jump on foot
  // must not become a climb, nor a held bumper a cable cast.
  if(pad.active){fence(true);a.move.right=a.move.forward=0;}
  aircraftId=h.id;
  s.padBoard=null;
  s.onboard=true;s.boarding=0;s.until=0;s.rail=-1;s.station=-1;s.north=-1;
  s.cinema=0;s.fly=false;s.zoom=0;s.fieldForce=0;s.carrying=false;
  s.surge=1;s.wait=0;s.ignition=-10;s.breech=false;s.scan=false;s.tool=9;
  look.turn=-1.387+(pad.active?pad.yaw:0);look.tilt=-.209+(pad.active?pad.pitch:0);
  next=-1;prior=null;fuse=0;restart();departure(h,look);
 }
 if(!s.onboard){
  if(!ask)return false;
  if(s.syncing||!h){
   // A controller selection is a single request. Do not leave a
   // simulated touch queued for a future pilot or another round.
   if(pad.active||a.kitAction==='hijack'||a.stunt==='hijack')say("Rescue 41 unavailable   ·   Try again");
   else touch.hijack=true;
   return true;
  }
  if(h.dead){say("Rescue 41 down   ·   Back next round");return true;}
  if(h.pilot&&h.pilot!==s.owner){say("Crew flying Rescue 41");return true;}
  if(s.carrying){say("Release your load first");return true;}
  if(s.boarding>now)return true;
  s.padAirExit=null;
  issue({tool:16,mat:1});s.boarding=now+.87;
  if(pad.active)s.jumping=0;
  waitForSeat(s,'Rescue 41',.87,true);say("Boarding Rescue 41");return true;
 }
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.resetSent=true;s.reset=0;time.scale=1;s.onboard=false;
  restore();return true;
 }
 if(exit){
  touch.use=false;leavePilot(issue);bail(p,c,h,look);return true;
 }
 if(s.jumping>now){s.onboard=false;return false;}
 const assist=hoistAssist(h,a,touch,look,dt);
 const angle=look.turn,tilt=look.tilt=Math.max(-1.48,Math.min(.819,look.tilt));
 const f=-Math.sin(angle),g=-Math.cos(angle),dx=f*Math.cos(tilt),dy=Math.sin(tilt),dz=g*Math.cos(tilt);
 const slip=a.move.right,thrust=a.move.forward,scale=1/Math.max(1,Math.hypot(slip,thrust));
 const x=(f*thrust-g*slip)*scale,z=(g*thrust+f*slip)*scale;
 const y=(a.jump.held||touch.jump?1:0)-(a.lower.held||touch.lower?1:0);
 const alt=!!a.run.held;
 const follow=15.7+assist.dolly+Math.min(1.84,h.speed*.061);
 const sx=h.x+assist.u,sy=h.y+assist.height,sz=h.z+assist.v;
 // The optical axis starts inside the falling payload. It must not
 // mask obstructions beyond it. Check the near plane against the
 // street too, including while following a car under the railway.
 const body=s.airTracking?(s.status?.rig?.lift?.body||s.status?.fall?.body||s.status?.freight?.wreck?.body||-1):-1;
 let ux=dx,uy=dy,uz=dz,room=follow;
 if(s.airTracking){
  // Keep the full arc of a falling car in frame. When a roof cuts
  // across the boom look down over its edge instead of punching in
  // on the car or travelling through a parapet. Release gently.
  let score=-1e3,chosen=0;
  const base=Math.max(0,assist.dive-dt*.87);
  for(let i=0;i<7;i++){
   const dip=base+.117*i,pitch=Math.max(-1.29,tilt-dip);
   const x=-f*Math.cos(pitch),y=-Math.sin(pitch),z=-g*Math.cos(pitch);
   let range=follow;
   for(let k=-1;k<=1;k++){
    const hit=grid.ray(sx,sy+k*.58,sz,x,y,z,follow+1.19,false);
    if(hit&&hit.d>1.32)range=Math.min(range,Math.max(2.42,hit.d-.77));
   }
   const quality=range-3.54*dip;
   if(quality>score){
    chosen=tilt-pitch;room=range;score=quality;
   }
   if(range>=follow-.15||pitch<=-1.29)break;
  }
  assist.dive=chosen;
  const pitch=assist.pitch=look.tilt=tilt-chosen;
  ux=f*Math.cos(pitch);uy=Math.sin(pitch);uz=g*Math.cos(pitch);
 }else assist.dive=0;
 const block=aim(sx,sy,sz,-ux,-uy,-uz,room,h.id,body);
 let length=block&&block.d>1.7?Math.min(room,Math.max(s.airTracking?2.8:9.21,block.d-.323)):room;
 if(s.airTracking){
  const old=assist.boom??follow;
  assist.boom=length=Math.min(length,old+dt*15);
 }else assist.boom=null;
 c.x=sx-length*ux;c.y=Math.max(.346,sy-uy*length);c.z=sz-length*uz;
 s.waterfront=h.z< -56;
 t.at.x=h.x;t.at.y=h.y-.58;t.at.z=h.z;t.rotation.y=look.turn;
 if(t.suit!==undefined){t.suit.mode=0;t.suit.weapon=9;}
 s.step=0;s.walkSpeed=h.speed*.539;
 const forward=assist.auto?{tool:17,mat:1,x:0,y:0,z:0,dx:0,dy:0,dz:0,alt:false}:{tool:17,x,y,z,dx,dy,dz,alt};
 if(!assist.auto&&s.airTracking&&assist.course===null){
  // Orbiting the sling must not turn the helicopter underneath it.
  forward.dx=-Math.sin(assist.az)*Math.cos(assist.el);forward.dy=Math.sin(assist.el);forward.dz=-Math.cos(assist.az)*Math.cos(assist.el);
 }
 const refresh=forward.mat===1?1.05:!x&&!y&&!z?.84:.27;
 // A short lift, boost or stop can fit entirely between two course
 // updates. Send those transitions immediately, still rate-limit aim.
 const edge=prior&&(pad.active||pad.interrupted)&&(forward.y!==prior.y||forward.alt!==prior.alt||
  !!(forward.x||forward.z)!==!!(prior.x||prior.z));
 if(!prior||edge||prior.mat!==forward.mat||now>=next&&(Math.abs(forward.x-prior.x)+Math.abs(forward.y-prior.y)+Math.abs(forward.z-prior.z)>.007||
    ((forward.x===0&&forward.y===0&&forward.z===0)&&!!(prior.x||prior.y||prior.z))||alt!==prior.alt||
    Math.abs(forward.dx-prior.dx)+Math.abs(forward.dz-prior.dz)>.024||now-next>refresh)){
  issue(forward);prior=forward;next=now+.063;
 }
 fuse=Math.max(0,fuse-dt);
 const ray=aim(sx,sy,sz,dx,dy,dz,142,h.id);
 s.hit=ray;
 trigger(h,ray,issue,sx,sy,sz,dx,dy,dz);
 if((a.fire.held||a.fire.pressed||touch.fire)&&fuse<=0){
  const d=ray&&ray.d>4?ray.d:117;
  const seed=issue({tool:18,x:sx+dx*d,y:sy+dy*d,z:sz+dz*d,dx,dy,dz});
  s.effects.push({k:20,m:0,p:1,x:h.x-.9*g*h.pod,y:h.y-.342,z:h.z+.9*f*h.pod,dx,dy,dz,owner:s.owner,seed});
  s.kick=.016;s.recoil=.81;s.surge=.58;fuse=.345;
 }
 return true;
}
