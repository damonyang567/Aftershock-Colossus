import {state as s,say} from '../state.js';
import {pad,blockTriggers,blockPartialTriggers,pulling} from './pad.js';
import {retireClick} from './bindings.js';
import {frame,front,other,rotate,inFoldBounds} from './folds.js';
import {communityMap} from './community.js';

function pulse(kind,power,at=null){
 s.fieldPulse={kind,at,t:time.now};
 s.recoil=power;s.kick=power*.023;s.surge=.56*power;s.lastShot=time.now;
}
export function foldControl(c,dir,h,shot,alt,clear,aim,issue){
 if(clear){
  issue({tool:45,mat:1});pulse('off',.12);return;
 }
 if(s.wait>0||!(shot||alt))return;
 s.wait=.17;
 if(!h||h.id>0||h.d<.45){say("Aim at a fixed wall, floor or ceiling");return;}
 const {dx,dy,dz}=dir;
 let x=c.x+dx*h.d,y=c.y+dy*h.d,z=c.z+dz*h.d;
 const nx=Math.round(h.nx),ny=Math.round(h.ny),nz=Math.round(h.nz);
 const bounds=s.game>=100?communityMap(s.game)?.map.walkBounds:null;
 if(Math.abs(nx)+Math.abs(ny)+Math.abs(nz)!==1||!inFoldBounds(x,y,z,bounds)){
  say("Outside the playable city");return;
 }
 const impactY=y;
 if(!ny){
  const ground=aim(x+.43*nx,y+.045,z+.43*nz,0,-1,0,2.15);
  if(ground&&Math.abs(ground.d-1.475)>.16)y+=1.475-ground.d;
 }
 // Snapping to boot height can put the centre into the slot below a
 // window. Keep the original contact if the adjusted point has no backing.
 const holds=level=>{
  const h=aim(x+.19*nx,level+.19*ny,z+.19*nz,-nx,-ny,-nz,.36);
  return h&&!(h.id>0)&&Math.abs(h.d-.19)<.135;
 };
 if(!inFoldBounds(x,y,z,bounds)||!holds(y)){
  if(y===impactY||!holds(impactY)){say("Find a broader surface");return;}
  y=impactY;
 }
 const a=frame(x,y,z,nx,ny,nz,s.owner,+alt,0);
 if(s.status?.folds?.some(g=>(g.owner!==s.owner||g.slot!==a.slot)&&Math.hypot(g.x-x,g.y-y,g.z-z)<1.9)){
  say("Leave a gap between portals");return;
 }
 issue({tool:45,x,y,z,dx:nx,dy:ny,dz:nz,alt:!!alt});
 pulse(alt?'coral':'cyan',.29,a);s.lastGate=+alt;
}

let gripSeed,gripShown=false,gripHeld=false;
// A hand report carries the Grab seed, even if the body ID was reused.
// A retry can overtake a timed-out pickup. Remember both local attempts
// and the hand shown on screen. Drop releases by owner, not by body.
const pickups=new Map();
let attempt=0;
function rememberPickup(seed){
 if(seed!=null&&!pickups.has(seed))pickups.set(seed,attempt);
}
export function resetGrip(newRound=true){
 // An unanswered Grab can time out before a fall. There was no
 // live load to Drop, but its reply still belongs to the old life.
 if(newRound){pickups.clear();attempt=0;s.dropped=undefined;}
 else attempt++;
 gripSeed=undefined;gripShown=gripHeld=false;
}
export function releasedGrip(hand){
 return hand?.gravity&&(pickups.get(hand.seed)??attempt)<attempt;
}
export function retireGrip(){
 const hand=s.status?.hands?.find(h=>h.owner===s.owner&&h.gravity);
 rememberPickup(hand?.seed);
 attempt++;s.tractor=null;s.dropped=time.now;
}
export function gravityReport(){
 const report=s.status?.hands?.find(h=>h.owner===s.owner&&h.gravity);
 return s.tractor&&releasedGrip(report)?null:report;
}
// Remember what was visible after the world update. A short gap hides
// Throw, but Drop still belongs to the last pickup on this grab.
export function rememberGrip(){
 const hand=gravityReport();
 // A thumb press arrives in the HUD after the world changed. Two
 // different pickups can both say THROW on the same recycled body.
 if(hand&&gripSeed!=null&&hand.seed!==gripSeed)s.touch.gripChange=true;
 if(s.tractor&&hand&&hand.seed!==gripSeed)rememberPickup(hand.seed);
 if(gripHeld!==!!s.tractor||gripShown!==!!hand||hand&&hand.seed!==gripSeed)blockPartialTriggers();
 if(hand||!s.tractor)gripSeed=hand?.seed;
 gripShown=!!hand;gripHeld=!!s.tractor;
 return hand;
}
export function gravityControl(c,dir,shot,grab,range,issue){
 const pose={ox:c.x,oy:c.y,oz:c.z,...dir};
 const load=s.status?.hands?.find(h=>h.owner===s.owner);
 const retired=releasedGrip(load);
 const hand=load?.gravity&&!retired?load:null;
 const now=time.now,held=!!s.tractor;
 // A deliberate Drop wins over Reach. A reach adjustment alone
 // must never blast or throw, even on a partially squeezed trigger.
 if(pad.active&&range){
  if(held&&grab)range=false;
  else{shot=grab=false;blockTriggers();}
 }
 if(range){s.reachStep=((s.reachStep||0)+1)%3;}
 pose.x=[4,7,11][s.reachStep||0];
 if(s.tractor&&s.tractor!==(s.resetTick||-1))s.tractor=null;
 if(s.tractor&&!hand&&now-s.picked>.85){
  s.tractor=null;say("No grip   ·   Aim at a car, debris or masonry");
 }
 if(!s.tractor&&hand&&now-(s.dropped??-10)>.6){
  rememberPickup(hand.seed);s.tractor=s.resetTick||-1;s.picked=now;s.targetUpdate=now;s.lastTarget=pose;
 }
 // Drop wins a trigger chord. Only throw a grip visible on both
 // frames, and never act on a stale post-drop or recycled body.
 if(pad.active&&(grab||shot&&pulling('LT'))){shot=false;blockTriggers(true);}
 // "Releasing" offers neither trigger. An acknowledgement on this
 // sample must not reinterpret a pull as a new Blast or Grab.
 const changed=gripHeld!==held||held!==!!s.tractor||!held&&(gripShown||retired)||hand&&!s.tractor||
  held&&(load&&!load.gravity||gripSeed!=null&&hand&&hand.seed!==gripSeed);
 const missing=held&&(!gripShown||!hand);
 if(!pad.active&&(changed||missing)){
  retireClick(shot||pointer.buttons&1,changed&&(grab||pointer.buttons&2));
 }
 if((shot||grab)&&(changed||shot&&missing)){
  shot=grab=false;blockTriggers();
 }
 // Drop stays available during the pickup cooldown, including when
 // switching to the phone or mouse before the first report arrives.
 if((s.wait<=0||grab&&!shot&&s.tractor)&&(shot||grab)){
  if(hand||s.tractor){
   issue({...pose,tool:12,alt:!shot});retireGrip();
   pulse(shot?'throw':'off',shot?.9:.1);s.wait=.24;
  }else{
   const seed=issue({...pose,tool:10,mat:shot?82:81});
   if(!shot){
    attempt++;rememberPickup(seed);
    s.tractor=s.resetTick||-1;s.picked=now;s.targetUpdate=now;s.lastTarget=pose;
   }
   pulse(shot?'push':'grab',shot?.72:.24,s.hit?{x:c.x+dir.dx*s.hit.d,y:c.y+dir.dy*s.hit.d,z:c.z+dir.dz*s.hit.d}:null);
   s.wait=shot?.37:.16;
  }
 }else if(s.tractor&&(range||now-s.targetUpdate>.074)){
  const e=s.lastTarget;
  if(!e||range||now-s.targetUpdate>.4||Math.hypot(e.dx-dir.dx,e.dy-dir.dy,e.dz-dir.dz)>.011||Math.hypot(e.ox-c.x,e.oy-c.y,e.oz-c.z)>.09){
   issue({...pose,tool:11});s.targetUpdate=now;s.lastTarget=pose;
  }
 }
}
export function passPlayer(list,p,height,vx,vy,vz,look,free){
 for(const a of list){
  const n=front(a,p.x,p.y+height*.5,p.z);
  const approach=vx*a.nx+vy*a.ny+vz*a.nz;
  const gap=n-(a.ny?height*.5:.24);
  if(gap<-.18||gap>.29||(!a.ny&&approach>-.15)||(a.ny<0&&approach>-.1)||(a.ny>0&&vy>1))continue;
  const r=(p.x-a.x)*a.rx+(p.z-a.z)*a.rz;
  const h=(p.y+height*.5-a.y)*a.uy+(p.z-a.z)*a.uz;
  if((r/.96)**2+(h/1.44)**2>1)continue;
  const b=other(list,a);if(!b)continue;
  const out=rotate(a,b,vx,vy,vz);
  const speed=Math.max(0,(b.ny?7.7:4.9)+approach);
  out[0]+=b.nx*speed;out[1]+=b.ny*speed;out[2]+=b.nz*speed;
  const ct=Math.cos(look.tilt);
  const f=rotate(a,b,-Math.sin(look.turn)*ct,Math.sin(look.tilt),-Math.cos(look.turn)*ct);
  const yaw=Math.hypot(f[0],f[2])<.05?(b.ny?look.turn:Math.atan2(-b.nx,-b.nz)):Math.atan2(-f[0],-f[2]);
  // First try the corresponding point, then the centre of the exit.
  // Never force a player through a blocked outlet or a pile of rubble.
  for(const side of [1,0]){
   const v=b.ny?h*side:Math.max(height*.5-1.39,h*side);
   const distance=b.ny?height*.5+.14:.49;
   const x=b.x-r*side*b.rx+b.nx*distance,y=b.y+v*b.uy+b.ny*distance-height*.5,z=b.z-r*side*b.rz+v*b.uz+b.nz*distance;
   if(!free(x,y,z))continue;
   p.x=x;p.y=y;p.z=z;
   look.turn=yaw;look.tilt=Math.max(-1.19,Math.min(1.19,Math.asin(Math.max(-1,Math.min(1,f[1])))));
   return out;
  }
  return false;
 }
 return null;
}
