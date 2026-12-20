// CMU poses are in the player's locomotion space. Read them once per
// person, independent of mesh detail, stereo views, shadows and reflections.
import {walk,run,jump} from './crewSamples.js';
export const tracks=new Float32Array(16*32);
const states=new WeakMap(),sample=new Float32Array(22);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const mix=(a,b,x)=>a+(b-a)*x;
function ramp(a,b,x){
 const t=clamp((x-a)/(b-a));return t*t*(3-2*t);
}
function gait(phase,blend){
 const f=phase*48,frame=Math.floor(f),i=frame*22,j=frame===47?0:i+22,w=f-frame;
 // At a steady walk or run only one recording contributes.
 if(blend===0||blend===1){
  const frames=blend?run:walk;
  for(let t=0;t<22;t++)sample[t]=.0001*mix(frames[i+t],frames[j+t],w);
 }else for(let t=0;t<22;t++){
  const a=mix(walk[i+t],walk[j+t],w),b=mix(run[i+t],run[j+t],w);
  sample[t]=.0001*mix(a,b,blend);
 }
}
function leap(time,air){
 const y=time*23,frame=Math.min(22,Math.floor(y)),h=frame*22,z=y-frame;
 for(let t=0;t<22;t++){
  const c=.0001*mix(jump[h+t],jump[h+t+22],z);
  sample[t]=air===1?c:mix(sample[t],c,air);
 }
}
export function capture(guest,now,slot){
 const q=guest?.suit;if(!q)return;
 const a=guest.at;
 if(!a){q.capture=0;return;}
 const raw=q.stride??0,s=raw+(q.phaseLead??0),y=a.y,pace=clamp(q.pace??0);
 if(!(Number.isInteger(slot)&&slot>0&&slot<16&&Number.isFinite(s+now+pace+y))){
  if(q.capture!==0)q.capture=0;
  return;
 }
 const roof=q.weapon===11,low=q.crouch>.84;
 let h=states.get(guest);
 const dt=h?now-h.t:0,delta=h?(s-h.s)/1.856:0;
 let advance=0;
 if(!h||dt<0||dt>.4||Math.abs(y-h.y)>2.1||delta>2.25||delta<-.37||h.id!==q.radioID||h.mode!==q.mode||h.roof!==roof){
  // Reuse the same record through respawns, clock cuts and mode changes.
  if(!h){h={};states.set(guest,h);}
  h.id=q.radioID;h.mode=q.mode;h.roof=roof;h.s=s;h.y=y;h.pace=pace;
  h.t=h.rawTime=h.lastMove=h.verticalAt=now;h.raw=h.riseStride=raw;
  h.lift=h.riseAt=h.released=h.landed=-100;h.riseFrom=h.launch=y;
  h.velocity=pace*4.7;h.weight=low?0:ramp(.005,.185,pace);
  h.phase=h.flight=h.air=h.start=h.compression=h.vy=h.takeoff=0;
  h.length=h.settle=0;h.dropping=false;h.pelvis=Infinity;
 }else if(dt>0){
  // Integrate actual ground distance, including the local interpolation of
  // network steps. A backwards correction cannot make a boot step back.
  advance=clamp(delta,0,dt*10.5);
  const speed=advance/dt,dy=y-h.y;
  // A stair lifts the capsule by a full riser in one draw. Only jump
  // when the replicated ground-contact gait is also winding down.
  // Keep the signal briefly if position and pace land on separate draws.
  if(pace<h.pace*.988)h.released=now;
  const vy=dy/dt,airborne=pace<.005||now-h.released<.11;
  if(vy>3.35&&now-h.riseAt>.135){
   h.riseAt=now;h.riseFrom=h.y;h.riseStride=h.raw;
  }
  // Use transmitted distance, before local stride interpolation.
  // A packet can contain several risers. Allow one leading step and
  // the stair gradient before classifying sustained upward travel.
  const rise=y-h.riseFrom,travel=Math.max((now-h.riseAt)*4.7*pace,(raw-h.riseStride)/1.856);
  const steep=rise>.32+.80*travel||dy>.32+.80*Math.max(0,raw-h.raw)/1.856;
  const fromRest=pace<.005&&h.pace<.005&&raw===h.raw;
  if(pace<.52&&pace<h.pace*.988&&raw-h.raw>1.856*(now-h.rawTime)*12.0*pace)h.lift=now;
  if(raw!==h.raw){h.raw=raw;h.rawTime=now;}
  if((vy>=-.2||h.vy>=-.2)&&pace>.0001&&pace<h.pace*.988&&h.pace>.005){
   // Match mover.walk's contact gain on takeoff, then its air gain.
   // A network sample may contain several such frames.
   const d=Math.log(h.pace/pace)/dt,flight=d/11.5,first=(d-28)/11.5;
   if(Math.abs(flight-Math.round(flight))<.00005||
      first>=-.00005&&Math.abs(first-Math.round(first))<.00005)h.lift=now;
  }else if(vy<-.2&&h.vy<-.2||pace>h.pace+.004)h.lift=-100;
  const up=roof?q.kick>.0001:airborne&&vy>3.35&&(steep||now-h.lift<.11||fromRest)&&!q.grapple;
  if(!h.flight&&up&&!low){
   // A whole packet of rise can arrive in one draw. Estimate the missing
   // time from takeoff speed instead of treating that as a faster jump.
   const span=!roof&&vy>9?clamp(dy/5.8,dt,.11):dt;
   h.start=now-Math.min(.11,span);h.flight=1;h.launch=h.y;h.takeoff=h.weight;
   h.length=roof?.855:Math.max(.57,Math.min(.88,(dy/span+8*span)/8));
   h.verticalAt=now;h.settle=.032;h.dropping=false;
  }
  if(h.flight){
   const age=now-h.start;
   h.air=Math.min(1,age/h.length);
   // Repeated snapshots on descent are not a landing. On a higher
   // ledge wait for contact pace or a pause longer than a packet.
   if(Math.abs(dy)>=.001){
    // A short packet after a long one must not shrink the grace period.
    h.settle=Math.max(h.settle,Math.min(.16,1.5*(now-h.verticalAt)));
    h.verticalAt=now;h.dropping=vy< -1;
   }
   const settled=h.dropping&&(pace>h.pace+.004||now-h.verticalAt>=h.settle);
   const landed=age>.15&&(roof?q.kick<=.0001:vy<=.1&&(y<=h.launch+.008||settled));
   if(landed||age>h.length+.13||q.grapple||low){
    h.flight=0;if(landed)h.landed=now;
   }
  }
  h.vy=vy;h.pace=pace;
  if(advance>.001)h.lastMove=now;
  if(!h.flight&&speed!==h.velocity&&(speed||now-h.lastMove>.084)){
   h.velocity+=clamp(speed-h.velocity,-4,4)*(1-Math.exp(-dt*11));
  }
  const ground=ramp(.003,.185,pace);
  // The locomotion input decays while airborne. Preserve running stride
  // through landing even when the ground-speed sample arrives a frame late.
  const rolling=(h.flight||now-h.landed<.095)&&now-h.lastMove<.072;
  const w=low?0:rolling?Math.max(ground,h.takeoff):ground;
  if(w!==h.weight)h.weight+=(w-h.weight)*(1-Math.exp(-dt*(w>h.weight?17:13)));
  if(!w&&h.weight<.0001)h.weight=0;
  const age=now-h.landed;
  if(age<.263){
   // One smooth curve in each direction, with a faster compression.
   const flex=age<.060?age/.060:(.263-age)/.203;
   h.compression=flex*flex*(3-2*flex)*(roof?.39:1);
  }else h.compression=0;
  h.t=now;h.s=Math.max(h.s,s);h.y=y;
 }
 const index=slot*32,v=clamp(h.velocity,0,8.6);
 const length=.887+.378*v+.244*ramp(1.4,3.7,v);
 if(advance){
  const cycle=h.phase+advance/length;
  h.phase=cycle-Math.floor(cycle);
 }
 const jumpTime=h.air,air=h.flight?ramp(0,.21,jumpTime)*(1-ramp(.69,1.03,jumpTime)):0;
 const weight=clamp(h.weight*(1-air)+air),compress=h.compression;
 const squat=low?0:clamp((q.crouch||0)/.76);
 const heel=q.grapple?.147:.098;
 if(q.capture!==slot)q.capture=slot;
 // A stationary guest can move to a different row when someone leaves.
 // Write the neutral pose directly, without sampling or solving a stride.
 if(!weight&&!compress&&h.pelvis>=0){
  h.pelvis=0;
  tracks.fill(0,index,index+28);
  tracks[index+8]=-(tracks[index+12]=.142+.056*squat);
  tracks[index+9]=tracks[index+13]=heel;
  tracks[index+10]=-(tracks[index+14]=.113-.043*squat);
  tracks[index+16]=-.268;tracks[index+20]=.268;
  tracks[index+17]=tracks[index+21]=.907;
  tracks[index+18]=tracks[index+22]=-.147;
  tracks[index+19]=tracks[index+23]=-1.04;
  return;
 }
 const phase=h.phase,jog=ramp(1.62,3.44,v);
 if(air<1)gait(phase,jog);
 if(air>0)leap(jumpTime,air);
 const sideStep=clamp(q.crossStep||0,-1,1),forward=clamp(1-(q.backStep||0),-1,1);
 const x=sample[0]*weight,z=sample[2]*weight*.5;
 let pelvis=(sample[1]-.01-.021*jog)*weight-.059*compress;
 tracks[index]=x;tracks[index+2]=z;tracks[index+3]=weight;
 tracks[index+4]=clamp(sample[3]-(.096-.034*jog),-.23,.13)*weight-.07*compress;
 tracks[index+5]=sample[4]*weight;
 tracks[index+6]=sample[5]*weight;
 tracks[index+7]=air;
 const turn=Math.abs(sideStep),width=mix(.142,.119,weight)+.056*squat+.073*turn*weight;
 const half=mix(.202,.072,jog)*Math.min(1,3.14/length),swing=half+mix(.094,.111,jog);
 const reach=1+.11*jog+.075*ramp(3.3,7,v),runLift=.035*ramp(4.7,7.16,v);
 for(let leg=0;leg<2;leg++){
  const side=2*leg-1,p=6+8*leg,b=index+8+leg*4,k=index+16+leg*4;
  // Keep the original heel-to-toe roll. During the contact interval
  // the ankle travels by exactly the distance traversed by the capsule.
  const t=leg?phase-.5:phase<.5?phase:phase-1;
  const planted=(1-ramp(half,swing,Math.abs(t)))*(1-air);
  const excursion=sample[p+2]*reach;
  const travel=mix(excursion,t*length,planted)*(1-.23*squat)*weight;
  const across=clamp(-sideStep*travel*.82,-.334,.334);
  const shift=across/(1+Math.max(0,-side*across)/Math.max(.025,width-.092));
  const fx=side*width+shift+(sample[p]-.052*side)*weight*.34*(1-planted);
  const fz=side*(.113-.043*squat)*(1-weight)+mix(forward,1,air)*travel;
  const toe=sample[p+3]*weight*(1-.53*planted)*(1-.55*turn);
  const sine=Math.sin(toe);
  const roll=Math.max(-.185*sine,.093*sine)-.097*(1-Math.cos(toe));
  // The recorded bare foot is shorter than the boot. Clear the longer
  // toe box on push-off and the padded heel during the last forward swing.
  const phaseToHeel=1-ramp(.018,.101,Math.abs(t+.303));
  const phaseToToe=1-ramp(.018,.103,Math.abs(t-.398));
  const extra=(.029*phaseToHeel+.017*phaseToToe)*(1-jog)
   +runLift*ramp(.055,.114,t)*(1-ramp(.212,.29,t));
  const fy=heel+Math.max(0,roll,sample[p+1]*weight*(1-.84*planted))+extra*weight*(1-air);
  tracks[b]=fx;tracks[b+1]=fy;tracks[b+2]=fz;tracks[b+3]=toe;
  // Keep each leg inside its reach. This moves only the visual hips,
  // never the camera, authoritative hit volumes or the player's feet.
  const dx=fx-(x+.101*side),dz=fz-z;
  const room=Math.sqrt(Math.max(.18,.764*.764-dx*dx-dz*dz));
  pelvis=Math.min(pelvis,Math.max(-.095,fy+room-.811));
  const depth=sample[p+7];
  tracks[k]=mix(side*.268,side*.117+sample[p+5]*.73,weight);
  tracks[k+2]=mix(-.147,depth*1.16-.105-.04*jog,weight);
  tracks[k+3]=mix(-1.04,clamp(-1.04-depth*1.63+jog*.41,-1.31,.27),weight);
  tracks[index+24+leg]=sample[p+4]*weight*4.2;
 }
 // Reach can force the root down immediately. Recover through the hips
 // over a short spring rather than snapping up as the toe leaves the floor.
 if(pelvis>h.pelvis)pelvis=mix(h.pelvis,pelvis,1-Math.exp(-dt/.039));
 if(!weight&&!compress&&pelvis>-.00001)pelvis=0;
 h.pelvis=pelvis;tracks[index+1]=pelvis;
 // Both free hands follow the same constrained, spring-smoothed root.
 tracks[index+17]=mix(.907,.859+sample[12]*1.14+.077*jog,weight)+pelvis;
 tracks[index+21]=mix(.907,.859+sample[20]*1.14+.077*jog,weight)+pelvis;
 tracks[index+26]=Math.sin(phase*6.2831853)*weight;
 tracks[index+27]=Math.cos(phase*6.2831853)*weight;
}
