import {gateStops} from './gardenCollision.js';
import {finishLanding} from './shipWalks.js';
import {marinaOpen} from '../od/stops.js';
import {bucket} from '../solid/space.js';
import {S,U} from '../solid/runs.js';
import {plant} from '../solid/matter.js';

const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(a,b,x){
 const t=clamp((x-a)/(b-a));
 return t*t*(3-2*t);
}
// Same mean surface that controls swimmer contact in mover.walk. Wind chop
// moves on each viewer's clock and must never affect a replicated kill.
function surface(q,x,z){
 return (q?.sink||0)-(q?.roll||0)*x+(q?.pitch||0)*z;
}
export function seaHeight(nav,x,z){
 return surface(nav.ship?.(),x,z);
}
// odSea.odHull, in ship coordinates. Sample the section actually reached
// by the feet so a cut through the bottom works even under the centreline.
// Flooded rooms and the glass lounge are separate bodies of water.
function outside(x,y,z){
 if(Math.abs(x)>29||Math.abs(z)>182||y< -12.5)return true;
 let beam=29;
 if(z< -101){
  const u=(-z-101)/81,b=z-9.13*(1-smooth(2,15,y))*u*u*(1+.29*u);
  if(b< -182)return true;
  beam=3.8*clamp((b+182)/4)+6*clamp((b+178)/7)+6.2*clamp((b+171)/9)
   +5.4*clamp((b+162)/10)+3.8*clamp((b+152)/11)+2.2*clamp((b+141)/11)
   +1.2*clamp((b+130)/14)+.4*clamp((b+116)/15);
 }else if(z>143){
  const shift=(14-8.32*smooth(-9,0,y))*(1-smooth(-1,11,y));
  const a=z+shift*clamp((z-143)/(39-shift));
  if(a>182)return true;
  beam-=.2*clamp((a-143)/15)+.7*clamp((a-158)/10)+1.6*clamp((a-168)/6)
   +2.5*clamp((a-174)/4)+4.5*clamp((a-178)/3)+4.5*clamp(a-181);
 }
 // The water shader blends the lower taper for foam. Its smooth curve
 // cuts inside the dry ledge where the two steel walls meet at -8.55 m.
 // Use the submerged strake widths from od/hull for physical entry.
 const scale=y>=-6 ? 1 : y>=-8.55 ? .962+.038*(y+8.55)/2.55 :
  y>=-10.4 ? .87+.092*(y+10.4)/1.85 : y>=-12 ? .72+.15*(y+12)/1.6 : .55+.17*(y+12.5)/.5;
 return Math.abs(x)>=beam*scale;
}
// Only older snapshots lack the separate, destructible ski stock. Once
// rideIds arrive, the live spans include mooring lift and every opening.
function ski(q,x,z,standing=false){
 if(q?.rideIds||x<=20.54||x>=25.36||z<=102.9||z>=121.1)return -Infinity;
 const u=x-23,side=Math.abs(z-104-8*Math.round((z-104)/8));
 if(side>=1.07-.26*Math.max(0,-u-1.4)-.35*Math.max(0,u-.95)-.48*Math.max(0,u-1.8))return -Infinity;
 const top=u< -2.1 ? .68 : u>=-.1&&u<=1.25 ? 1.62 : 1.26;
 const hits=q?.hits;
 if(hits)for(const a of hits){
  // A hole through the hull can still leave the survivor supported.
  // mover tests clearance for the standing body just below the roof.
  // Falling enemies still use the actual hull from keel to roof.
  const dy=standing?Math.abs(a.y-(top-.006)-.895)+.895:
   Math.max(Math.abs(a.y+.62),Math.abs(a.y-top));
  if((a.x-x)**2+dy*dy+(a.z-z)**2<.96*a.r*a.r)return -Infinity;
 }
 return top;
}
function openWell(nav,x,z,level){
 if(marinaOpen(x,z,level))return true;
 // od/bay's well continues under the two service wings, between the
 // end bulkheads. Only expose this part of the sea where the live deck
 // has a full foot-sized opening through its .025 to .65 m slab.
 return x>17.7&&x<29&&z>95.3&&z<131.7&&level<9&&nav.grid?.table&&
  spanFace(nav.grid,x,z,.02,.66,false)===-Infinity;
}
// A rising detached panel can overtake the start of a downward
// sweep between writer steps. Only extend a ray that starts inside
// the same rigid body. A second plate overhead is not a landing.
function footing(nav,x,y,z,depth){
 const hit=nav.aim(x,y+.03,z,0,-1,0,depth+.03);
 if(!hit||hit.d!==0||hit.ny>.2||!(hit.body||hit.id!==undefined))return hit;
 const top=nav.aim(x,y+.18,z,0,-1,0,.15);
 if(!top||top.ny<.8||(hit.body?top.body!==hit.body:top.id!==hit.id))return hit;
 return {ny:top.ny,d:top.d-.15,body:top.body,id:top.id};
}
// During a full-room handoff, the deck may already have departed
// before gravity has had its first tick. A fixed lip still counts.
export function unsupported(nav,e){
 return nav.map===5&&nav.grid?.table&&!nav.supported(e,true)&&
  spanFace(nav.grid,e.x,e.z,e.y-.03,e.y+.03,false)===-Infinity;
}
export function oceanAt(nav,x,y,z){
 return nav.map===5&&submerged(nav,nav.ship?.(),x,y,z);
}
function submerged(nav,q,x,y,z){
 const sea=surface(q,x,z);
 if(!(y<sea-.52))return false;
 const open=outside(x,y,z);
 // When the sea reaches the roof there is no free surface inside
 // the well, but the side opening below it is still fully submerged.
 if(!open&&(y< -2||!openWell(nav,x,z,y)||y>=-.62&&ski(q,x,z)!==-Infinity))return false;
 // A rolling ship can bring the mean plane above a pier or the outboard
 // waterslide. Test the same footprint that stopped the fall, including
 // the last few centimetres resting on the lip of a broken walkway.
 if(y>=0&&nav.grid?.table){
  if(spanFace(nav.grid,x,z,y-.38,y+.03,false)!==-Infinity)return false;
  // A severed piece leaves the fixed grid immediately. Until it drops
  // away, use the same upward-facing support as the vertical sweep.
  const hit=nav.aim&&footing(nav,x,y,z,.38);
  if(hit&&hit.ny>.2)return false;
 }
 return true;
}

export function knock(e,impulse){
 if(!impulse||!Number.isFinite(impulse.x+impulse.y+impulse.z))return;
 const x=(e.vx||0)+impulse.x,z=(e.vz||0)+impulse.z;
 const k=Math.min(1,26/(Math.hypot(x,z)||1));
 e.vx=x*k;e.vz=z*k;e.vy=Math.min(14,Math.max(-60,(e.vy||0)+impulse.y));
}

// A swept disc catches thin spans under the edge of a foot or the crown
// of the head, even on the fastest part of a fall. The live spatial index
// already includes every applied cut, so there is no hole history to replay.
const radius=.235,height=1.82;
function spanFace(grid,x,z,lo,hi,up,r=radius){
 let face=up?Infinity:-Infinity;
 const X=x*U,Z=z*U,rr=r*r*U*U,axis=up?1:4;
 // A span ending exactly on a metre boundary lives in the bucket below.
 const bottom=up?Math.floor(lo):Math.ceil(lo)-1;
 for(let i=Math.floor(x-r);i<=x+r;i++)for(let k=Math.floor(z-r);k<=z+r;k++){
  for(let j=bottom;j<=hi;j++){
   const list=grid.table.get(bucket(i,j,k));
   if(!list||list.hi<lo*U||list.lo>hi*U)continue;
   for(let n=0;n<list.length;n++){
    const a=list[n].a,v=a[axis]*S;
    if(v<lo||v>hi||plant(a[6]))continue;
    const dx=Math.max(a[0]-X,X-a[3],0),dz=Math.max(a[2]-Z,Z-a[5],0);
    if(dx*dx+dz*dz>=rr)continue;
    // Even a refined cut is quantized to eighths of a lattice unit.
    // On level ground the first supporting span is usually unbeatable.
    if(up?(a[axis]-.125)*S<lo:(a[axis]+.125)*S>hi)return v;
    face=up?Math.min(face,v):Math.max(face,v);
   }
  }
 }
 return face;
}
function vertical(nav,q,e,dy,fixed){
 const {x,y,z}=e,up=dy>0,start=up?y+height:y,end=start+dy;
 const lo=Math.min(start,end)-.001,hi=Math.max(start,end)+.001;
 let face=spanFace(nav.grid,x,z,lo,hi,up),loose=false;
 if(!up&&y>=-.62&&end<=1.621){
  const roof=ski(q,x,z);
  // A legacy ski, like a loose panel, is absent from the route grid.
  if(roof>=lo&&roof<=hi&&roof>face){face=roof;loose=true;}
 }
 if(nav.aim&&(!fixed||Math.abs(face-start)>.001)){
  // A detached deck can rise a few centimetres between two simulation
  // steps. Keep the padded ray for a restored foot just inside a fixed
  // span too. Only skip it when the sweep already found level contact.
  const sign=up?1:-1,pad=up?.005:.03;
  const hit=up?nav.aim(x,start-pad,z,0,1,0,dy+pad+.001):footing(nav,x,start,z,-dy+.001);
  if(hit&&hit.ny*sign<-.2){
   const v=start+sign*(hit.d-pad);
   loose=!up&&v>face&&(hit.body||hit.id!==undefined);
   face=up?Math.min(face,v):Math.max(face,v);
  }
 }
 if(!Number.isFinite(face)){e.y+=dy;return false;}
 e.y=up?face-height:face;e.vy=0;
 return up?0:loose?2:1;
}
function pass(nav,q,e,x,z,fixed=false){
 // Gunfire can push a charging brute across the deck between two
 // walking steps. Sweep each impulse along the same leaf and jamb as
 // the walker's first route cell, while leaving a high launch clear.
 if(gateStops(nav,e.x,e.y,e.z,x,e.y,z,.268))return false;
 if(!nav.room(x,e.y,z,radius,.003))return false;
 if(e.y<1.62&&e.y+height>-.62&&e.y<ski(q,x,z)-.001)return false;
 if(!nav.aim||fixed)return true;
 const d=Math.hypot(x-e.x,z-e.z);
 if(!d)return true;
 const u=(x-e.x)/d,v=(z-e.z)/d;
 if(nav.aim(e.x,e.y+.92,e.z,u,0,v,d+radius))return false;
 const low=e.y+.003;
 // A loose fragment can graze a rising foot while the torso is clear.
 // Reject this displacement, but let the launch continue above the lip.
 if(nav.clearLoose&&!nav.clearLoose(e.x,low,e.z,x+u*radius,low,z+v*radius,height-.003))return null;
 return true;
}
function blockedSpeed(clear,v,vy,dt){
 return clear===null&&vy>0?v*Math.exp(-9*dt):0;
}
// A chase can run off an unguarded edge towards a swimmer. Keep ordinary
// route finding for players on another storey and for obstructed approaches.
function lure(nav,q,e,goal,dt){
 // A sweep can leave the rear foot resting at the exact .65 m pier
 // height. Compare it at the same precision as the other player's feet.
 if(!goal||!(Math.fround(goal.y)<Math.fround(e.y)&&e.speed>0)||e.iceTicks>0||e.action>=10)return false;
 const sea=surface(q,goal.x,goal.z);
 if(goal.y>sea+1.8)return false;
 const dx=goal.x-e.x,dz=goal.z-e.z,d2=dx*dx+dz*dz;
 if(!(d2>.05*.05&&d2<24*24))return false;
 if(!outside(goal.x,sea,goal.z)&&!(goal.y>=-2&&openWell(nav,goal.x,goal.z,sea)))return false;
 const d=Math.sqrt(d2);
 const step=Math.max(.32,e.speed*dt),x=e.x+dx*step/d,z=e.z+dz*step/d;
 if(nav.floor(x,e.y,z)!==null||!pass(nav,q,e,x,z))return false;
 // A hole in the roof can look straight down onto a dry pier, a
 // moored ski or loose steel. The survivor's fixed-terrain footprint
 // in mover.blocked is wider than the walker's (21.4 lattice units).
 if(Math.abs(goal.y-ski(q,goal.x,goal.z,true))<.04||nav.grid.table&&
    spanFace(nav.grid,goal.x,goal.z,goal.y-.04,goal.y+.04,false,21.4*S)!==-Infinity)return false;
 const hit=nav.aim&&footing(nav,goal.x,goal.y,goal.z,.04);
 if(hit&&hit.ny>.2||nav.onPlate?.(goal.x,goal.y,goal.z,goal.y>=sea-.52))return false;
 // Remember the swimmer who drew this walker off the lip, even when
 // someone else reaches the dock before it hits the water.
 e.target=goal.id;
 e.vx=dx*e.speed/d;e.vz=dz*e.speed/d;
 return true;
}

// The same fan, arrival time and 26 m pressure tail as games/capsize.wash.
// The burst hits feet first. It can carry a walker through the broken
// rail, but never teleports one past a surviving post or cancels a blast.
function surge(q,e,dt){
 if(e.x<13||e.x>28.1||e.y<43.91||e.y>=44.88||e.falling||e.vy||
    e.iceTicks>0||e.action||e.kind===2||e.kind===6)return;
 const x=e.x-13,z=e.z-q.breachZ;
 if(Math.abs(e.z+10.5)>3.5+.12*x)return;
 const behind=(q.breach-.12)*q.breachSpeed-Math.hypot(x,z);
 if(!(behind>=0&&behind<26))return;
 const pulse=1-behind/26,wet=clamp((44+.88*pulse-e.y)/.88);
 const drag=Math.min(.55,dt*7.5*wet),flow=q.breachSpeed*.84*pulse;
 const vx=e.vx||0,vz=e.vz||0;
 // A spent trickle cannot keep restarting motion against deck friction.
 if(flow*drag<=9*dt||vx<0||vx*vx+vz*vz>=flow*flow)return;
 e.vx=vx+(flow-vx)*drag;
 e.vz=vz+(z*.27*pulse-vz)*drag;
}
// The low-side runoff in od/overwash only wets the exposed pool walks.
// Reduce braking for an existing outward shove, never ordinary pursuit.
function braking(q,e){
 if(!(q?.sink>3)||e.y<43.91||e.y>44.1||e.z<=-32||e.z>=27||
    e.x*e.vx<=0||Math.abs(e.x)>28.1||e.x>-8.98&&e.x<13.05)return 9;
 const heel=-q.roll*Math.sign(e.x);
 if(!(heel>.021))return 9;
 const wet=smooth(3,11,q.sink)*smooth(.021,.122,heel)*smooth(-32,-19,e.z)*(1-smooth(12,27,e.z));
 return 9-4*wet;
}

// A listing deck can wet both feet between steps. The normal heel
// probe then misses dry ground even when it is only one pace away.
// Allow a short uphill stride through shallow wash on intact steel.
function wade(nav,q,e,goal,dt){
 if(!goal||e.kind>1||e.action||e.actionArg<0||e.windup||e.iceTicks>0||e.crawl||!(e.speed>0&&dt>0)||
    Math.abs(goal.y-e.y)>.45||!nav.grid.ray)return false;
 const depth=surface(q,e.x,e.z)-12*(1-q.flood)-e.y;
 if(!(depth>.36&&depth<=.52)||nav.inPool?.(e)||nav.inPool?.(goal)||
    outside(e.x,e.y,e.z)||openWell(nav,e.x,e.z,e.y))return false;
 const dx=goal.x-e.x,dz=goal.z-e.z,d=Math.hypot(dx,dz);
 if(!(d>2&&dx*(q.roll||0)>dz*(q.pitch||0)))return false;
 const u=dx/d,v=dz/d,dry=nav.floor(e.x+.6*u,e.y,e.z+.6*v);
 if(!Number.isFinite(dry)||Math.abs(dry-e.y)>.001)return false;
 // The far probe only tells us the way out. Require real footing at
 // the next step and sweep the body again, including moving cover.
 const step=Math.min(.12,e.speed*dt),x=e.x+u*step,z=e.z+v*step;
 const floor=nav.grid.ray(x,e.y+.003,z,0,-1,0,.006,false);
 if(floor?.ny!==1||Math.abs(floor.d-.003)>.001||!pass(nav,q,e,x,z))return false;
 e.x=x;e.z=z;e.yaw=Math.fround(Math.atan2(-u,-v));
 nav.routes?.delete(e);
 return true;
}

// 0 returns control to navigation, 1 owns motion for this tick, 2 is a
// single ocean entry. The simulation owns death, scoring and retirement.
// The hunt can reuse a successful route-grid check until the first
// movement. A landing on a lip, ski or loose panel does not qualify.
export const onDeck=3;
export function drift(nav,e,dt,goal,standing=0){
 if(nav.map!==5||!nav.grid)return 0;
 // All substeps belong to one writer tick and share the same ship pose.
 const q=nav.ship?.();
 if(submerged(nav,q,e.x,e.y,e.z))return 2;
 if(q?.breach>=.12&&q.breach<=7.5)surge(q,e,dt);
 const resting=!e.vx&&!e.vy&&!e.vz&&!e.falling&&!lure(nav,q,e,goal,dt);
 if(resting&&nav.supported(e,true)){
  if(standing===onDeck&&goal)finishLanding(nav,e,goal);
  // Don't wait for the full 56-tick route recovery on deck furniture.
  // Try once after a few blocked strides. Stagger a group knocked onto
  // the same seats, and leave swimmers and attacks to the hunt.
  if(!e.stuck||!goal||e.kind>1||e.action||e.windup||e.crawl||
     e.y<44.39||e.y>45.16||Math.abs(goal.y-44)>.08||
     Math.round(e.stuck*20)!==6+(e.id&7)||nav.inPool?.(goal)||!stepDown(nav,e,goal,dt))return standing;
  nav.routes?.delete(e);
 }
 // A restored checkpoint gets the same speed limits as a fresh hit.
 e.vx=Math.max(-26,Math.min(26,e.vx||0));
 e.vz=Math.max(-26,Math.min(26,e.vz||0));
 e.vy=Math.max(-60,Math.min(14,e.vy||0));
 const brake=braking(q,e);
 // A .12 m substep is shorter than the foot radius. Its centre ray
 // is already inside the swept footprint tested by room and spanFace.
 // Keep the extra rays for long probes, loose steel and deposited chips.
 const fixed=nav.hasLoose?.()===false&&!nav.deposits?.last?.length;
 const count=Math.max(1,Math.ceil(Math.hypot(e.vx,e.vz)*dt/.12)),h=dt/count;
 let grounded=false;
 for(let i=0;i<count;i++){
  if(e.vx){
   const x=e.x+e.vx*h;
   const clear=pass(nav,q,e,x,e.z,fixed);
   if(clear)e.x=x;else e.vx=blockedSpeed(clear,e.vx,e.vy,h);
  }
  if(e.vz){
   const z=e.z+e.vz*h;
   const clear=pass(nav,q,e,e.x,z,fixed);
   if(clear)e.z=z;else e.vz=blockedSpeed(clear,e.vz,e.vy,h);
  }
  const y=e.y,dy=(e.vy-4.905*h)*h;
  e.vy=Math.max(-60,e.vy-9.81*h);
  grounded=vertical(nav,q,e,dy,fixed);
  // The existing motion word also retains temporary rigid support.
  // This is a standing pose, with the same credit lease as a fall.
  e.falling=grounded===2?3:grounded?0:1;
  // With the well floor breached, a long fall can cross all the water
  // above it in one tick and finish inside the next dry compartment.
  if(y>=-2&&e.y< -2&&submerged(nav,q,e.x,-2,e.z)){
   e.y=Math.max(-2,Math.min(y,surface(q,e.x,e.z)-.53));
   return 2;
  }
  if(submerged(nav,q,e.x,e.y,e.z))return 2;
  if(grounded){
   const speed=Math.hypot(e.vx,e.vz),k=speed>0?Math.max(0,1-brake*h/speed):0;
   // Keep the chase stride until the trailing foot clears the edge.
   if(!(speed>0&&speed<=e.speed+.001&&lure(nav,q,e,goal,dt))){
    e.vx*=k;e.vz*=k;
   }
  }
 }
 if(resting&&grounded===1&&q?.flood>0&&!e.vx&&!e.vz&&wade(nav,q,e,goal,dt))return 1;
 return grounded&&!e.vx&&!e.vz?0:1;
}

// A walker can land on a low planter or lounger after a blast. Its
// top is too high for the ordinary stride. Before moving it elsewhere,
// try a short step down onto a real, dry landing. Simulate a copy with
// the ordinary gravity and collision sweep. Only the starting velocity
// is committed, so the live walker still reacts to every subsequent cut.
export function stepDown(nav,e,goal,dt){
 if(nav.map!==5||!nav.grid?.table||!goal||e.falling||e.vx||e.vy||e.vz||e.iceTicks>0||e.action>=10||
    goal.y>e.y+.5||goal.y<e.y-1.5||!(e.speed>0))return false;
 const turn=Math.atan2(goal.z-e.z,goal.x-e.x),q=nav.ship?.();
 let tested=0;
 for(let i=0;i<8&&tested<3;i++){
  const a=turn+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/4;
  // A daybed or a garden planter can still be under the trailing
  // foot at .8 m. Extend the stride only over that high support,
  // never because the short probe fell into a hole.
  const u=Math.cos(a),v=Math.sin(a);
  const wide=spanFace(nav.grid,e.x+.8*u,e.z+.8*v,e.y-.03,e.y+.03,false)!==-Infinity;
  const reach=wide?1.42:.8,x=e.x+reach*u,z=e.z+reach*v;
  const y=nav.floor(x,e.y-.72,z);
  if(y===null||y>e.y-.4||y<e.y-1.15||!pass(nav,q,e,x,z))continue;
  // At 9 m/s² braking a 2.75 m/s push stops after just 42 cm.
  // Give the walker enough speed to leave the seat under its own
  // momentum. The live sweep still owns every centimetre of travel.
  const stride=Math.sqrt(18*reach),vx=Math.fround(u*stride),vz=Math.fround(v*stride);
  const test={x:e.x,y:e.y,z:e.z,kind:e.kind,speed:e.speed,action:e.action,vx,vy:0,vz};
  tested++;
  for(let j=0;j<20;j++){
   const state=drift(nav,test,dt,null,onDeck);
   if(state===2||test.y<e.y-1.16)break;
   // Match the writer between ticks, especially beside a cut lip.
   test.x=Math.fround(test.x);test.y=Math.fround(test.y);test.z=Math.fround(test.z);
   if(state===1){
    test.vx=Math.fround(test.vx);test.vy=Math.fround(test.vy);test.vz=Math.fround(test.vz);
    continue;
   }
   if(test.y<=e.y-.4&&nav.supported(test,true)){
    e.vx=vx;e.vy=0;e.vz=vz;e.yaw=Math.fround(Math.atan2(-vx,-vz));
    return true;
   }
   break;
  }
 }
 return false;
}

// Absolute age also drives a late viewer's sinking pose.
export function sinkDepth(age){
 const t=Math.max(0,age);
 return .52+1.25*t+.74*(1-Math.exp(-5*t));
}
