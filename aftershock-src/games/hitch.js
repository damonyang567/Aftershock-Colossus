// A second cable attaches the player's harness to the load in the
// gravity sling. The real throw supplies its speed and direction. Only
// the walking controller can move the rider or carry them through a gap.
import {limit} from '../solid/matter.js';
import {slingLoad} from './triggers.js';

export function catchLoad(s,p){
 const hand=slingLoad(s);
 if(!hand||hand.seed==null||hand.kg<30)return null;
 return {id:hand.id,seed:hand.seed,owner:hand.owner,epoch:s.resetTick,live:false,
  ox:p.x,oy:p.y,oz:p.z,peak:0,age:0,kg:hand.kg};
}
function match(t,g){
 return g.id===t.id&&g.seed===t.seed&&g.owner===t.owner;
}
export function hitchStep(s,t,p,v,dt,aim,wx,wz){
 if(s.owner!==t.owner||s.resetTick!==t.epoch||s.rail>=0||s.driving||s.onboard)return 'cut';
 const shot=s.status?.tows?.find(q=>match(t,q));
 if(!shot&&(t.live||!s.status?.hands?.some(q=>match(t,q))))return 'cut';
 const i=t.id*4,b=s.bounds;
 if(!b||!(b[i+3]>0)||!s.parts?.has(t.id))return 'cut';
 const x=p.x,y=p.y+s.eye,z=p.z;
 const dx=b[i]-x,dy=b[i+1]-y,dz=b[i+2]-z,d=Math.hypot(dx,dy,dz);
 if(!(d>.36&&d<76))return 'cut';
 let u=dx/d,w=dy/d,q=dz/d;
 // Stop at the first real surface. A wall or another falling object
 // can cut the connection even while the car keeps flying.
 const h=aim(x,y,z,u,w,q,d);
 if(h&&h.id!==t.id&&h.d<d-.06)return 'snag';
 const line=s.hookLine||(s.hookLine={});
 const end=h?.id===t.id?Math.min(d,h.d+.023):d;
 Object.assign(line,{ax:x,ay:y,az:z,bx:x+u*end,by:y+w*end,bz:z+q*end,slack:0,tension:.3});
 if(!shot)return 'ready';
 const speed=Math.hypot(shot.vx,shot.vy,shot.vz);
 if(speed<3||!Number.isFinite(speed+shot.speed))return 'cut';
 const load=limit(t.kg/(t.kg+96),.24,.98);
 const top=Math.min(43,Math.min(shot.speed,speed)*(.55+.37*load));
 if(!(top>0))return 'cut';
 // A held car floats beside the sight. Route the tow through the
 // field's central bearing or the rider will be flung a lane sideways.
 // Aim at the same point the car was thrown toward. It can still miss,
 // be stopped or be deflected before it reaches that point.
 if(!t.live&&shot.socket){
  const dx=shot.socket[0]-x,dy=shot.socket[1]-y,dz=shot.socket[2]-z;
  const L=Math.hypot(dx,dy,dz);
  if(L>3&&dx*u+dy*w+dz*q>.45*L){
   t.bearing=[dx/L,dy/L,dz/L];t.span=L;
  }
 }
 if(t.bearing){
  const a=t.bearing;
  // A collision or sharp direction change can unload the cable. A
  // rider cannot stay under power once the load has swung behind.
  if(u*a[0]+w*a[1]+q*a[2]<.21)return 'cut';
  u=a[0];w=a[1];q=a[2];
 }
 if(!t.live){
  // Take up the last length of cable with a short, finite impulse.
  // A falling throw cannot accelerate the rider up through its path.
  const launch=Math.min(13.8,top*.34);
  const kick=Math.max(0,launch-(v.vx*u+v.vy*w+v.vz*q));
  v.vx+=u*kick;v.vz+=q*kick;v.vy+=w*kick;
  if(w>-.12){
   const arc=t.span?limit(.151*t.span,1.7,6.3):3;
   v.vy=Math.max(v.vy,Math.min(w*launch+arc,top*.33));
  }
  t.live=true;t.rope=Math.max(2.7,d-.54);
  t.ox=x;t.oy=p.y;t.oz=z;
 }
 t.age+=dt;
 // A slack line transmits no force. Lateral steering is perpendicular
 // to the cable, so turning cannot pump extra speed into the tow.
 const along=v.vx*u+v.vy*w+v.vz*q;
 const stretch=d-t.rope;
 const tension=limit(stretch*1.85+.4,0,1);
 const pull=Math.min(Math.max(0,top-along),(54+72*load)*dt)*tension;
 const steer=dt*24,radial=steer*(wx*u+wz*q);
 v.vx+=(pull-radial)*u+steer*wx;
 v.vz+=(pull-radial)*q+steer*wz;
 v.vy+=(pull-radial)*w+7.4*tension*dt;
 const gain=Math.min(1,45/Math.max(.01,Math.hypot(v.vx,v.vy,v.vz)));
 v.vx*=gain;v.vy*=gain;v.vz*=gain;
 t.peak=Math.max(t.peak,Math.hypot(v.vx,v.vy,v.vz));
 line.tension=tension;line.slack=Math.max(0,-stretch);
 return 'tow';
}

// The hand that is still on the brake feels the last sideways tug
// when the car comes to a stop. The last length pays out toward the
// actual contact, which can be at either corner of the car. Redirect
// existing momentum only. Releasing early leaves the rider in free flight.
export function whip(s,t,p,v,steer){
 const hit=s.status?.last;
 if(!t.live||!hit?.at||hit.owner!==t.owner||hit.seed!==t.seed||s.resetTick!==t.epoch||s.owner!==t.owner)return;
 const speed=Math.hypot(v.vx,v.vy,v.vz);
 if(!(speed>7.5))return;
 const dx=hit.at[0]-p.x,dz=hit.at[2]-p.z,dy=hit.at[1]-p.y-.91;
 const distance=Math.hypot(dx,dy,dz);
 if(!(distance>1.3&&distance<39))return;
 const air=distance/speed;
 const lift=dy+Math.min(4.5,8*air*air);
 const m=speed/Math.hypot(dx,lift,dz);
 const x=dx*m-v.vx,y=lift*m-v.vy,z=dz*m-v.vz;
 const f=Math.min(1,(3.6+speed*.31)/Math.max(.001,Math.hypot(x,y,z)))*(1-.94*limit(steer,0,1));
 v.vx+=f*x;v.vy+=f*y;v.vz+=f*z;
}
