// Outbreak handheld.js, walking branch of advanceBody and present.
// Feed local swept travel and actual contact instead of the donor street floor.
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const follow=(rate,dt)=>1-Math.exp(-rate*dt);
function smoothstep(x,min,max){
 x=clamp((x-min)/(max-min));
 return x*x*(3-2*x);
}

// Original thresholds from motion.js. The standing movement solver
// supplies actual metres travelled, including the blocked part of a step.
export const cameraRunStart=6.3;
const streetSprint=11.2*.9;
const runAmount=speed=>clamp((speed-cameraRunStart)/(streetSprint-cameraRunStart));
const plantSin=Math.sin(.45),plantCos=Math.cos(.45);
export const cameraWalk={valid:false,cut:0,speed:0};

// Last Ride Out simulation.js 9953, 11397–11410. One stride is one
// footfall. The hands are drawn before sample() consumes the step, so
// evaluate that exact step without advancing the camera or foot twice.
function advanceStride(w,stride,still){
 if(!w.ground||!(w.dt>0))return stride;
 if(w.speed>1e-9)return stride+w.speed*w.dt/(.78+.19*w.speed);
 if(stride%1<.48&&still+w.dt>.24)
  return Math.min(Math.floor(stride)+.48,stride+2*Math.min(w.dt,still+w.dt-.24));
 return stride;
}
export function walkingMotion(){
 let time,cut,ready;
 let speed,travelX,travelZ,hip,lean,nod,pace,run,lensRun,stride,shift,drive,plant,bounce;
 let bank,torso,yaw,lastTurn,pendingTurn,shownAt,landAt,loadFactor;
 let ground,lift,baseGap,still,braceAt,braceLoad;
 const view={};
 function reset(){
  ready=false;
 }
 function restart(w,now){return !ready||cut!==w.cut||now<time||now-time>.15;}
 function nextStride(w,now){
  const start=restart(w,now),n=start?1:stride;
  if(!start&&time===now)return n;
  if(w.landingSpeed>0)return Math.floor(n)+1;
  return advanceStride(w,n,start?-Infinity:still);
 }
 // The forearm trails the shoulder by one movement sample. Bank into
 // a sprint, counter the leading foot and catch a sideways weight shift.
 function carry(w,now){
  if(restart(w,now))return 0;
  return -.061*run+(.011+.022*run)*shift-.82*hip+.43*lean;
 }
 reset();
 function sample(w,now,turn,ads,steady,touch){
  const dt=w.dt,free=(1-ads)**2;
  const start=restart(w,now),next=nextStride(w,now);
  if(!start&&(!(dt>0)||now===time))return;
  if(start){
   cut=w.cut;ready=true;shownAt=now;yaw=turn;lastTurn=-Infinity;
   speed=w.speed;travelX=w.vx;travelZ=w.vz;
   hip=lean=nod=pace=run=lensRun=shift=drive=plant=bounce=bank=torso=pendingTurn=0;
   stride=next;still=landAt=braceAt=-Infinity;loadFactor=lift=baseGap=0;
  }else{
   const vx=w.vx,vz=w.vz,c=Math.cos(turn),s=Math.sin(turn);
   let surge=w.speed-speed;
   if(w.ground)surge+=free*((travelX-vx)*s+(travelZ-vz)*c-surge);
   travelX=vx;travelZ=vz;speed=w.speed;
   const side=w.ground?clamp(vx*c-vz*s,-8,8)*.0038:0;
   hip+=(side-hip)*follow(25,dt);
   lean+=(side-lean)*follow(8,dt);
   if(w.wallStop&&!steady&&!touch&&now-braceAt>=.45){
    braceAt=now-dt;
    braceLoad=smoothstep(w.wallStop,cameraRunStart,streetSprint);
   }
   if(steady)braceAt=-Infinity;
   const caught=now-braceAt<.16&&speed<4;
   const accel=caught?0:clamp(surge/dt,-32,32);
   nod+=(accel*.00048-nod)*follow(12,dt);
   pace+=((w.ground?clamp(speed/5.2):0)-pace)*follow(14,dt);
   const sprint=runAmount(speed),groundRun=w.ground?sprint:0;
   run+=(groundRun-run)*follow(groundRun>run?6:9,dt);
   // Last Ride Out motion.js, advanceBody. A brief reversal should
   // not zoom the camera in, and braking recovers over the final plant.
   const held=w.sprintTarget>cameraRunStart?Math.min(lensRun,runAmount(w.sprintTarget)):0;
   const lensPace=sprint+.84*Math.max(0,held-sprint);
   const change=(lensPace-lensRun)*follow(lensPace>lensRun?6:9,dt);
   lensRun+=w.coast&&!touch&&!steady?Math.max(change,-3.6*dt):change;
   const travelled=w.landingSpeed>0?0:next-stride;
   stride=next;
   const fast=smoothstep(Math.abs(travelled)/dt,3.9,8.8);
   // Reuse the donor floor spring's velocity for the compression blend.
   // Keep the mover's actual rise and stance offsets on their own clocks.
   if(ground&&w.ground&&Math.abs(w.floorDelta)<.75){
    const rate=33,decay=Math.exp(-rate*dt),slope=w.floorDelta/dt;
    const offset=baseGap+2*slope/rate,impulse=lift-slope+rate*offset;
    baseGap=-2*slope/rate+(offset+impulse*dt)*decay;
    lift=slope+(lift-slope-rate*impulse*dt)*decay;
   }else lift=baseGap=0;
   const absorb=Math.max(fast,smoothstep(Math.abs(lift),.35,1.25));
   // A sharp curb reaches the shoe before the floor spring has speed.
   // Absorb that step immediately, without adding a second floor offset.
   const knees=Math.max(fast,smoothstep(Math.abs(lift),.14,1.10),smoothstep(Math.abs(baseGap),.025,.15));
   const gaitWeight=pace*(.17+.83*free);
   const weight=gaitWeight*(1-.87*absorb),rate=31-23*absorb,give=follow(rate,dt);
   // Sample the load near the exponentially weighted centre of this
   // step. Sampling its endpoint leads the hands on slower displays.
   // Keep the exact distance clock for handStep and the next footfall.
   const step=(stride-travelled*(.5-rate*dt/12))*Math.PI,load=2*step-.82-.21*run;
   const push=Math.sin(load),heel=Math.cos(load);
   shift+=(Math.sin(step-.55)*weight-shift)*give;
   drive+=(push*weight-drive)*give;
   plant+=((push*plantCos-heel*plantSin)*weight-plant)*give;
   // Short heel compression followed by the longer toe-off. Keep the
   // extra harmonic on the same slope, cadence and sight attenuation.
   const compression=-heel-(.19+(steady?0:.11*run*free))*(2*heel*heel-1)+.09*Math.sin(step);
   const settleY=knees===absorb?give:follow(31-23*knees,dt);
   bounce+=(gaitWeight*(1-.87*knees)*(.033+.021*run)*compression-bounce)*settleY;
  }
  if(w.landingSpeed>0){
   landAt=now-w.landingAge;
   loadFactor=clamp(w.landingSpeed/5,.36,1.32);
   still=-Infinity;
  }else if(w.ground&&speed>1e-9)still=0;
  else if(w.ground&&stride%1<.48)still+=dt;
  time=now;ground=w.ground;
 }
 function present(now,turn,ads,steady,mouse){
  if(!ready||now<time||now-time>.15)return null;
  const dt=Math.max(0,now-shownAt),spin=Math.atan2(Math.sin(turn-yaw),Math.cos(turn-yaw));
  let rate=dt?clamp(spin/dt,-5,5):0;
  // Distribute only the shoulder response to a mouse packet.
  if(!mouse&&spin){
   lastTurn=-Infinity;pendingTurn=0;
  }else if(mouse||pendingTurn){
   if(mouse&&spin){
    const span=dt?Math.min(1/30,now-lastTurn):1/30;
    const limit=5*Math.max(dt,span);
    if(spin*pendingTurn<0)pendingTurn=0;
    pendingTurn=clamp(pendingTurn+spin,-limit,limit);
    lastTurn=now;
   }
   const used=clamp(pendingTurn,-5*dt,5*dt);
   pendingTurn-=used;
   if(dt)rate=used/dt;
  }
  bank+=(rate*.0068-bank)*follow(12,dt);
  torso+=(bank-torso)*follow(6.8,dt);
  yaw=turn;shownAt=now;

  const t=now,free=(1-ads)**2,gait=steady?.16:1,sway=.4+.6*free;
  const impact=t-landAt,land=impact>=0&&impact<1?gait*sway*loadFactor*Math.sin(impact*16)*Math.exp(-9*impact):0;
  const u=(t-braceAt)*20;
  const brace=!steady&&u<9?braceLoad*u*Math.exp(1-u)*free:0;
  const breath=t*1.81+.27*Math.sin(t*.71)+.102*Math.sin(t*1.13);
  const rest=1-.74*pace,breathing=Math.sin(breath)+.21*Math.sin(2*breath-.8);
  const balance=Math.sin(.89*t+.52*Math.sin(t*.53))+.31*Math.sin(2.13*t);
  const loading=steady?0:free,transfer=loading*(hip-lean);
  const lateral=gait*(.034*shift+rest*free*.027*balance-.49*lean*sway-.72*transfer+1.48*torso*free);
  const forward=gait*(.015*drive+(.013*rest*breathing-.76*nod)*sway)+.042*land;
  view.x=lateral*Math.cos(yaw)-forward*Math.sin(yaw);
  view.z=-lateral*Math.sin(yaw)-forward*Math.cos(yaw);
  view.y=gait*bounce-.221*land-.025*brace+gait*.012*rest*breathing*sway-gait*.57*Math.abs(torso)*free;

  // Hand over from breathing to the planted foot as the pace builds.
  // A shouldered sight still absorbs a landing through translation.
  const tilt=gait*free*rest*(.0042*breathing+.0014*Math.sin(3.19*t));
  const pan=gait*free*(rest*(.0031*Math.sin(t*1.26+.7)+.0014*Math.sin(2.77*t)-.0017*balance)-.0023*shift);
  const roll=(.011+(steady?0:.008*free*run))*shift+rest*free*(.0061*balance+.0018*Math.sin(2.41*t));
  const motion=1-smoothstep(ads,0,1);
  const headPitch=gait*(.006*plant-nod-.42*Math.abs(bank))-.008*brace;
  const headRoll=gait*(roll-lean*(1-.38*loading)+(1.6*bank-.73*torso)*(.35+.65*free));
  view.pitch=tilt+motion*(headPitch-.049*land);
  view.yaw=pan+gait*.31*(torso-bank)*free;
  view.roll=steady?0:motion*headRoll;
  return view;
 }
 return {sample,present,reset,nextStride,carry,widen:()=>ready&&lensRun>=.001?lensRun:0};
}

// Use only the interior of the mover's head capsule. A stance transition or
// another view owner can already put the baseline outside it.
export function insideHead(x,y,z,w){
 const radius=.238,margin=.025;
 const dy=y-w.y-(w.height-radius);
 return (x-w.x)**2+dy*dy+(z-w.z)**2<=(radius-margin)**2;
}

export const walking=walkingMotion();
// Reuse the same sample for the loaded and loading hands. Water, slides
// and moving supports outside the walking path retain the mover's pose.
const hand={};
export function handStep(s,now){
 const w=cameraWalk;
 if(w.valid&&s.zombies&&!s.zExit&&!s.syncing&&!s.loading&&!s.pendingReset){
  hand.stride=walking.nextStride(w,now);
  hand.cant=walking.carry(w,now);
  hand.bob=2*Math.PI*(hand.stride-1);
  hand.speed=w.speed;hand.walk=w.ground?clamp(w.speed/5.2):0;
 }else{
  hand.bob=s.bob||0;hand.stride=hand.bob/Math.PI;hand.cant=0;
  hand.speed=s.walkSpeed||0;hand.walk=clamp(s.step||0);
 }
 return hand;
}
const applied={t:null},sight={at:-Infinity},shot={};
export function sampleWalk(w,now,turn,ads,steady,touch){
 walking.sample(w,now,turn,ads,steady,touch);
}
export function stopWalk(){
 walking.reset();sight.at=-Infinity;
}
export function releaseWalk(t){
 if(!applied.t)return;
 const a=t.at;
 if(applied.t===t&&a.x===applied.tx&&a.y===applied.ty&&a.z===applied.tz){
  a.x=applied.x;a.y=applied.y;a.z=applied.z;
 }
 applied.t=null;
}
export function presentWalk(t,w,now,turn,ads,steady,mouse,surface,water){
 sight.at=-Infinity;
 if(!w.valid)return false;
 const view=walking.present(now,turn,ads,steady,mouse);
 if(!view)return false;
 const a=t.at,x=a.x,y=a.y,z=a.z;
 const tx=x+view.x,ty=y+view.y-(steady?0:w.legacyY),tz=z+view.z;
 sight.y=null;
 if(insideHead(x,y,z,w)&&insideHead(tx,ty,tz,w)&&
    (!water||(surface>y)===(water(tx,ty,tz)>ty))){
  a.x=tx;a.y=ty;a.z=tz;
  sight.y=view.y;
  applied.t=t;applied.x=x;applied.y=y;applied.z=z;
  applied.tx=a.x;applied.ty=a.y;applied.tz=a.z;
 }
 // Aftershock permits a steeper look than the donor. Fade the additive
 // pitch at the poles without clamping the base look or other effects.
 sight.at=now;sight.cut=w.cut;sight.steady=steady;
 sight.pitch=view.pitch*smoothstep(Math.cos(t.rotation.x),.025,.135);
 sight.yaw=view.yaw;
 t.rotation.x+=sight.pitch;
 t.rotation.y+=view.yaw;t.rotation.z+=view.roll;
 return true;
}

// actorRay.js adds the last displayed offsets to current input, not the
// next animation sample. Crew packets have a separate eye height but put
// X/Z over the physical feet. Keep the body, reticle inputs and packet
// format intact. The existing shoulder spring adds its kick exactly once.
export function walkRay(w,now,input,turn,tilt,c,dir,steady){
 if(!w.valid||sight.cut!==w.cut||steady!==sight.steady||
    now<sight.at||now-sight.at>.15||!(input.fire||input.pressed)||input.swap||
    input.slot>=0||input.knife||input.use||input.reload||input.grenade)return null;
 shot.x=c.x;shot.y=c.y;shot.z=c.z;
 if(sight.y!==null){
  const y=c.y+sight.y-(steady?0:w.legacyY);
  if(insideHead(c.x,c.y,c.z,w)&&insideHead(c.x,y,c.z,w))shot.y=y;
 }
 shot.turn=turn+sight.yaw;shot.tilt=tilt+sight.pitch;
 const flat=Math.cos(shot.tilt);
 dir.dx=-Math.sin(shot.turn)*flat;dir.dy=Math.sin(shot.tilt);dir.dz=-Math.cos(shot.turn)*flat;
 return shot;
}
