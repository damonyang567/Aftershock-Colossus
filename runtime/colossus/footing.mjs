// Animation state in the same metre and second units as the city worker.
// Feet are planted in WORLD space. Blend toward the nominal stride during
// lift-off and if a sudden command would pull a knee past its reach.
import {clamp,ease,legMotion,rotate,IMPACT,STOMP_END,stompAt} from './rig.mjs';
import {SOLE_Z} from './soleSlope.mjs';
const LOCK_LIMIT=5.6, RELEASE=.5;
const ramp=(v,goal,amount)=>v+clamp(goal-v,-amount,amount);
export const stepLength=g=>11.3+3.4*(g.sprint??+g.run);
export const footHeading=(g,i)=>g.yaw+(g.hipTurn||0)+(i===0?-.057:.057);
// A sprinting body has to shed its forward speed before moving in
// reverse. Clamp the change of the horizontal velocity vector, so the
// same limit applies to diagonal approaches to a corner.
export function motor(g,forward,strafe,run,speed,dt,braking=false){
  const mag=Math.hypot(forward,strafe);
  if(mag<.01){
    const v=ramp(speed,0,(braking?74:44)*dt);
    if(v<.1)g.run=false;
    return v;
  }
  g.run=run;
  // A side step can be made in reverse. Pick the nearest hip bearing so a
  // left-right change need not turn the pelvis through a half-circle.
  const facing=g.hipTurn||0;
  g.driveAim=forward===0&&Math.abs(facing)>.52?Math.sign(strafe*facing):(forward<0?-1:1);
  const f=forward/mag,s=strafe/mag,target=run?22:10.6;
  const dot=g.forward*f+g.strafe*s;
  if(speed<.01||dot>.9999){
    g.forward=f;g.strafe=s;
    return ramp(speed,target,27*dt);
  }
  const u=g.forward*speed,v=g.strafe*speed;
  const df=target*f-u,ds=target*s-v;
  const alpha=Math.min(1,(27+47*Math.min(1,(1-dot)*1.52))*dt/Math.hypot(df,ds));
  const z=u+df*alpha,x=v+ds*alpha;
  const next=Math.hypot(x,z);
  if(next>.001){g.forward=z/next;g.strafe=x/next;}
  return next;
}
export function updateFacing(g,moving,dt){
  const targetDrive=g.driveAim??(g.forward<0?-1:1);
  g.drive=g.pace<.002?targetDrive:ramp(g.drive??targetDrive,targetDrive,dt*3.5);
  const sign=g.forward===0&&Math.abs(g.hipTurn||0)>.52?Math.sign(g.strafe*g.hipTurn):(g.forward<0?-1:1);
  const bearing=Math.atan2(g.strafe*sign,Math.abs(g.forward));
  const target=moving?clamp(bearing,-Math.PI/2,Math.PI/2):0;
  g.hipTurn=ramp(g.hipTurn||0,target,dt*3.14);
  g.sprint=ramp(g.sprint||0,g.run&&moving?1:0,dt*2.92);
}
// Count the path of a turning pelvis in addition to the centre's travel.
// One pivot step rotates about 44 degrees. A quick turn shortens the
// forward stride while keeping its footprint under the moving centre.
export function advanceStride(g,travel,moved,yawChange,dt){
  const linear=moved/stepLength(g),angular=yawChange/.77;
  const steps=Math.hypot(linear,angular);
  const active=steps>.00003;
  if(active){
    const blend=1-Math.exp(-dt*16);
    const push=linear/steps,arc=yawChange/steps;
    g.push=g.pace<.08?push:(g.push??push)+(push-(g.push??push))*blend;
    g.arc=g.pace<.08?arc:(g.arc??arc)+(arc-(g.arc??arc))*blend;
    g.upperPush=g.pace<.08?push:ramp(g.upperPush??1,push,dt*3.15);
    travel+=steps;g.phase=(travel/2)%1;
  }
  g.pace=ramp(g.pace,active?1:0,dt*3.75);
  return {active,travel};
}
// Strike with the foot already in its swing. Capture the support centre
// in world coordinates so the other leg can absorb the stop.
export function beginStomp(g,preferred){
  const h={time:0,side:preferred,landed:false};
  if(g.pace<=.001)return h;
  h.side=g.phase>=.5?-1:1;
  const points=[0,1].map(i=>{
    const foot=legMotion(g,i),angle=footHeading(g,i);
    const [x,,z]=rotate([foot.x,0,foot.z],g.yaw);
    return [g.x+x+SOLE_Z*Math.sin(angle),g.z+z+SOLE_Z*Math.cos(angle)];
  });
  h.brace={phase:g.phase,pace:g.pace,heading:g.yaw+(g.hipTurn||0),turn:0,points};
  return h;
}
export function lockFeet(g,locks,moving,heavy=null){
  g.plants=null;
  const poses=[legMotion(g,0),legMotion(g,1)],plants=[];
  for(let i=0;i<2;i++){
    const a=poses[i],foot=locks[i];
    const resting=g.pace<.07||Math.abs(g.stomp)+Math.abs(g.reach||0)>.001;
    const flat=a.t<.5;
    const heading=footHeading(g,i);
    // Pin the sole's centre, not the ankle. Otherwise a pivot sweeps a
    // 2.25 m arc even though the ankle is standing completely still.
    const toeX=SOLE_Z*Math.sin(heading),toeZ=SOLE_Z*Math.cos(heading);
    let [x,,z]=rotate([a.x,0,a.z],g.yaw);
    x+=g.x+toeX;z+=g.z+toeZ;
    if(resting){
      foot.pinned=false;foot.active=false;
    }else if(moving&&flat&&!foot.pinned&&g.pace>=.6){
      foot.x=x;foot.z=z;foot.pinned=foot.active=true;
    }else if(!flat){
      foot.pinned=false;
      if(a.swing>=RELEASE)foot.active=false;
    }
    if(foot.active){
      const ex=foot.x-x,ez=foot.z-z,d=Math.hypot(ex,ez);
      const influence=(1-ease(a.swing/RELEASE))*ease((g.pace-.08)/.75)*Math.min(1,LOCK_LIMIT/Math.max(d,.01));
      x+=ex*influence;z+=ez*influence;
      // A low frame rate must not drag the foot back towards a stale
      // anchor once the safe correction radius has been exceeded.
      if(flat&&d>LOCK_LIMIT){foot.x=x;foot.z=z;}
    }
    if(heavy?.brace){
      const origin=heavy.brace.points[i],t=g.stompClock;
      const planted=(i===0?-1:1)!==heavy.side;
      const weight=planted?1-ease((t-.78)/.60):1-ease(t/.43);
      // A pivot can turn a former support into an impossible cross-step.
      // Release the anchor gradually as the hips turn away from it.
      const wt=weight*(1-ease((heavy.brace.turn-.06)/0.57));
      x+=(origin[0]-x)*wt;z+=(origin[1]-z)*wt;
      foot.pinned=foot.active=false;
    }
    const local=rotate([x-g.x-toeX,0,z-g.z-toeZ],-g.yaw);
    plants.push({x:local[0],z:local[2]});
  }
  // During a sharp change of bearing, keep room for both feet. Transfer
  // the correction continuously across the double-support interval.
  const cx=Math.cos(g.hipTurn||0),cz=-Math.sin(g.hipTurn||0);
  const width=(plants[1].x-plants[0].x)*cx+(plants[1].z-plants[0].z)*cz;
  const fore=(plants[1].z-plants[0].z)*cx-(plants[1].x-plants[0].x)*cz;
  const minimum=Math.sqrt(Math.max(0,6.55**2-.7*fore*fore));
  if(width<minimum){
    const bias=ease(.5+Math.sin(g.phase*2*Math.PI)/1.31);
    const d=minimum-width;
    plants[0].x-=d*(1-bias)*cx;plants[0].z-=d*(1-bias)*cz;
    plants[1].x+=d*bias*cx;plants[1].z+=d*bias*cz;
  }
  g.plants=plants;
}
export {IMPACT,STOMP_END};
export function heavyStep(g,h,dt,pressed){
  g.stompClock=g.stomp=g.reach=g.load=0;
  if(!h)return null;
  h.time+=dt;
  if(pressed)h.held=Math.max(h.held||0,clamp(h.time-.47,0,.82));
  const t=h.time-(h.held||0);
  if(h.brace){
    h.brace.turn=Math.max(h.brace.turn,Math.abs(g.yaw+(g.hipTurn||0)-h.brace.heading));
    g.phase=h.brace.phase;
    g.pace=h.brace.pace*(1-ease(t/.37));
  }
  g.stompClock=t;g.stompSide=h.side;
  stompAt(g,t,h.side);
  if(t>=IMPACT&&!h.landed)h.landed=true;
  return t>STOMP_END?null:h;
}
