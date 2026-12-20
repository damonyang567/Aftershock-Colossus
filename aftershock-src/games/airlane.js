// A target line is one order in the room. Each pylon, trail and impact
// comes from the same flight solution on both sides of the network.
import {sine,cosine,norm} from '../solid/scalar.js';
import {limit} from '../solid/matter.js';
export const rounds=6,exitTick=578,salvoTime=i=>65+i*17;
const smooth=x=>{x=limit(x,0,1);return x*x*(3-2*x);};
export function passLine(a){
 const u=norm(a.dx,a.dz);
 if(!a.owner||!(u>.009&&u<1.02)||![a.ox,a.oy,a.oz,a.x,a.y,a.z,a.seed].every(Number.isFinite))return null;
 const dx=a.dx/u,dz=a.dz/u,ox=limit(a.ox,-60,61),oy=limit(a.oy,.28,69),oz=limit(a.oz,-154,100);
 let vx=limit(a.x,-60,61)-ox,vy=limit(a.y,.28,69)-oy,vz=limit(a.z,-154,100)-oz;
 let len=norm(vx,vy,vz),ratio=Math.min(1,62/Math.max(.001,len));
 if(len<3.2){
  const width=oz< -75?29.55:14.68;
  vx=-dz*width;vy=0;vz=dx*width;ratio=1;
  return {x:ox,y:oy,z:oz,dx,dz,vx,vy,vz};
 }
 vx*=ratio;vy*=ratio;vz*=ratio;
 return {x:ox+.5*vx,y:oy+.5*vy,z:oz+.5*vz,dx,dz,vx,vy,vz};
}
export function rack(i){
 const pair=i>>1,hand=i&1?1:-1;
 return [hand*[4.02,3.141,2.231][pair],[-.628,-.69,-.775][pair],[1.688,1.155,.533][pair]];
}
export function target(q,i){
 const k=i/5-.5;
 return [q.x+q.vx*k,q.y+q.vy*k,q.z+q.vz*k];
}
export function hull(q,frame){
 const t=frame/60,dt=t-2.53833,turn=Math.max(0,dt);
 const curve=Math.min(1.38,.514*turn);
 const right=53/.514*(1-cosine(curve))+53*Math.max(0,turn-1.38/.514)*sine(curve);
 const along=-233.91649+53*(t-turn)+53/.514*sine(curve)+53*Math.max(0,turn-1.38/.514)*cosine(curve);
 const climb=Math.max(0,Math.min(1.55,dt+.46));
 const y=80.31165-9.38*t+climb*climb*10.13+Math.max(0,dt+.46-1.55)*1.55*20.26;
 const dy=-9.38+climb*20.26,mag=norm(53,dy);
 const u=cosine(curve),v=sine(curve);
 const dx=53*(q.dx*u-q.dz*v)/mag,dz=53*(q.dz*u+q.dx*v)/mag;
 const bank=.232*(1.-smooth(t/.97))-1.053*smooth((dt+.397)*1.48)+.918*smooth((turn-2.06)*1.5);
 return {x:q.x+q.dx*along-q.dz*right,y,z:q.z+q.dz*along+q.dx*right,dx,dy:dy/mag,dz,bank,age:frame};
}
export function onWing(p,x,y,z){
 const a=norm(p.dx,p.dz),rx=-p.dz/a,rz=p.dx/a;
 const u=x*cosine(p.bank)-y*sine(p.bank),v=y*cosine(p.bank)+x*sine(p.bank);
 return [p.x+rx*u-rz*p.dy*v-p.dx*z,p.y+a*v-p.dy*z,p.z+rz*u+rx*p.dy*v-p.dz*z];
}
const run=92;
// Starts with the velocity of the aircraft. Each motor lights below its
// rail, and each rocket keeps going along its tangent if the target moved.
export function rocketPoint(d,t){
 const u=t/run,p=Math.min(1,u),k=1-p;
 const lead=p*k*run*.8833333333;
 const a=p*p;
 const X=d.from[0],Y=d.from[1],Z=d.from[2];
 const tail=Math.max(0,u-1);
 const speed=run*.8833333333;
 return [X+d.sx*lead+(d.to[0]-X)*a+tail*(2*(d.to[0]-X)-speed*d.sx),
  Y+d.sy*lead+(d.to[1]-Y)*a+tail*(2*(d.to[1]-Y)-speed*d.sy),
  Z+d.sz*lead+(d.to[2]-Z)*a+tail*(2*(d.to[2]-Z)-speed*d.sz)];
}
export const throttle=frame=>.54+.42*smooth((frame-65)/47)+.032*cosine(frame*1.71);
export function flightTime(s,q){
 const p=s.airshow;
 return p?.id===q.id&&q.owner===s.owner&&p.frame>=0?limit(p.frame,q.age-3,q.age+2.25):q.age;
}
// The missiles and the chase lens sample the same point on the same
// arc. No later than the next simulation tick, never past a contact.
export function glide(d,frame){
 const t=limit(frame-salvoTime(d.i)+1,0,d.age+1.6);
 const [x,y,z]=rocketPoint(d,t);
 const [u,v,w]=rocketPoint(d,t+.2);
 const l=norm(u-x,v-y,w-z)||1;
 return {x,y,z,dx:(u-x)/l,dy:(v-y)/l,dz:(w-z)/l,bank:d.bank};
}
