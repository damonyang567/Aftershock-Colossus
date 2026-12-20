import {slidePoint} from './slideRoute.js';

const runout=4.2;
function clamp(x,lo,hi){return Math.min(hi,Math.max(lo,x));}
function smooth(x){
 const t=clamp(x,0,1);
 return t*t*(3-2*t);
}
function angle(x){return Math.atan2(Math.sin(x),Math.cos(x));}

// slidePoint is parameterized by horizontal distance. The first metre is
// straight, so its derivative gives the exact length of either lane.
function sample(r,d){
 if(d<=r.length)return slidePoint(d/r.length,r.index);
 const q=slidePoint(1,r.index),u=d-r.length;
 q[1]-=.174*smooth(u/2.65)+.146*smooth((u-2.65)/1.35);
 q[2]-=u;
 return q;
}

export function slideRide(s,r,a,p,c,look,dt,issue){
 const soft=!!me?.reduceMotion;
 if(r.distance==null){
  r.length=1000*(slidePoint(0,r.index)[2]-slidePoint(.001,r.index)[2]);
  r.distance=r.progress=r.lean=r.pan=r.pitch=r.glance=r.coast=0;
  r.speed=3.4;r.yaw=0;r.view=0;r.viewSlope=null;
  r.lastTurn=look.turn;r.lastTilt=look.tilt;
 }
 dt=clamp(dt,0,.125);
 const side=a.move?.right||Number(!!a.rightKey?.held)-Number(!!a.leftKey?.held);
 const forward=a.move?.forward||Number(!!a.upKey?.held)-Number(!!a.downKey?.held);
 const tuck=forward<0?forward:a.run?.held?1:forward;
 // Integrate speed along the sloping water channel, then project it onto
 // the plan view. Bound the step so the short initial drop feels the same
 // on a phone and a fast desktop.
 const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps;
 for(let i=0;i<steps;i++){
  if(r.distance<r.length){
   const d=r.distance,dy=sample(r,d)[1]-sample(r,d+.22)[1];
   const ds=Math.hypot(.22,dy);
   const drag=.0058-.0022*tuck;
   const force=9.81*dy/ds+1.1+1.4*tuck-drag*r.speed*r.speed;
   r.speed=clamp(r.speed+force*h,4,soft?12.5:20);
   r.distance+=r.speed*h*.22/ds;
   if(r.distance>=r.length){
    r.entrySpeed=r.speed;
    r.coast=(r.distance-r.length)/(2*runout);
   }
  }else r.coast=Math.min(1,r.coast+h*r.entrySpeed/(2*runout));
  if(r.coast>0){
   r.distance=r.length+runout*r.coast*(2-r.coast);
   r.speed=r.entrySpeed*(1-r.coast);
  }
 }
 r.progress=r.distance/(r.length+runout);
 const here=sample(r,r.distance),ahead=sample(r,r.distance+3.8);
 const behind=sample(r,r.distance-.35),front=sample(r,r.distance+.35);
 const yaw=Math.atan2(behind[0]-front[0],behind[2]-front[2]);
 r.yaw+=angle(yaw-r.yaw);
 const dx=ahead[0]-here[0],dz=ahead[2]-here[2];
 const bend=angle(Math.atan2(-dx,-dz)-yaw);
 const seated=smooth(r.distance/2.6)*(1-smooth((r.coast-.13)/.87));
 // Centrifugal drift and steering share a single bounded offset so a
 // hard lean never lets the rider's head pass through the tube wall.
 const drift=soft?0:clamp(bend*r.speed*r.speed*.009,-.35,.35);
 r.lean+=(side*.4+drift-r.lean)*(1-Math.exp(-dt*7.8));
 const lean=seated*r.lean;
 p.x=r.x=here[0]+Math.cos(yaw)*lean;
 p.y=r.y=here[1]+.03+.27*lean*lean;
 p.z=r.z=here[2]-Math.sin(yaw)*lean;
 c.x=p.x;c.z=p.z;c.y=p.y+1.65-.64*seated;
 // Let the player look through the open spans. Follow the tangent around
 // the loop without snapping across the +/- pi boundary.
 const pan=angle(look.turn-r.lastTurn),pitch=look.tilt-r.lastTilt;
 if(Math.abs(pan)+Math.abs(pitch)>.0001)r.glance=.75;
 r.glance=Math.max(0,r.glance-dt);
 const decay=r.glance?1:Math.exp(-dt*3.2);
 r.pan=clamp(r.pan+pan,-1.35,1.35)*decay;
 r.pitch=clamp(r.pitch+pitch,-.62,.78)*decay;
 const slope=Math.atan2(ahead[1]-here[1],Math.hypot(dx,dz));
 // Preserve the rider's own look input, but ease the camera through
 // tight bends and over the changes in pitch at the mouth and apron.
 const gain=1-Math.exp(-dt*(soft?8:11.5));
 const step=(soft?1.86:2.72)*dt;
 r.view+=clamp(angle(r.yaw+bend-r.view)*gain,-step,step);
 if(r.viewSlope==null)r.viewSlope=slope;
 else r.viewSlope+=(slope-r.viewSlope)*gain;
 r.lastTurn=look.turn=r.view+r.pan;
 r.lastTilt=look.tilt=(soft?.66:1)*r.viewSlope-.058+r.pitch;
 s.cinema=soft?0:1.014+.18*seated*r.speed/20;
 s.walkSpeed=s.step=0;
 return r.coast>=1;
}
