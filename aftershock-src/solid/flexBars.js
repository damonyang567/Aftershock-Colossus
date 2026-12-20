// Dowel rotation of the surviving steel in a cracked slab. Only the
// difference in *bar direction* can bend it. Twisting the slab around
// a straight bar or rotating the whole structure makes no demand.
// Allow the embedded ends to pull out instead of re-welding a fracture.
import {wake} from './motion.js';
import {S} from './runs.js';

export function flexBars(q,dt){
 const a=q.a,b=q.b,A=a.r,B=b.r,i=q.k*3;
 const x=B[i],y=B[i+1],z=B[i+2];
 const aligned=A[i]*x+A[i+1]*y+A[i+2]*z;
 // No new events from an exactly straight joint.
 if(aligned>.99999999999998&&!q.setU&&!q.setV)return true;
 if(aligned<-.22)return false;
 const j=i===0?3:0,k=i===0?6:3;
 // Half-angle form of cross(Ai, Bi), in the rotating frame of end A.
 // The length is the chord (the actual offset per unit embedment).
 const f=Math.sqrt(2/(1+aligned));
 let u=-(A[k]*x+A[k+1]*y+A[k+2]*z)*f-q.setU;
 let v=(A[j]*x+A[j+1]*y+A[j+2]*z)*f-q.setV;
 const th2=u*u+v*v;
 if(th2<4e-14)return true;
 const theta=Math.sqrt(th2),inv=1/theta;
 // Effective bending length through the two damaged concrete lips.
 // I=s^4/12, elastic yield moment = stress*s^3/6 for a square bar.
 const length=Math.min(.156,q.embed*.56)+Math.min(.051,q.slip*.38);
 const elastic=(2*362e6/200e9/S)*length;
 let fatigue=q.fatigue;
 if(theta>elastic){
  const plastic=theta-elastic;
  q.setU+=u*(plastic*inv);q.setV+=v*(plastic*inv);
  q.fatigue=fatigue+=plastic;
  // Stock remembers plastic strain even if one plate breaks again.
  // Pull-out and repeated reverse bending spend the same ductility.
  if(fatigue+.52*q.slip/q.reach>=.76)return false;
 }
 const nx=(A[j]*u+A[k]*v)*inv,ny=(A[j+1]*u+A[k+1]*v)*inv,nz=(A[j+2]*u+A[k+2]*v)*inv;
 const ax=nx*a.xx+ny*a.xy+nz*a.xz,ay=nx*a.xy+ny*a.yy+nz*a.yz,az=nx*a.xz+ny*a.yz+nz*a.zz;
 const bx=nx*b.xx+ny*b.xy+nz*b.xz,by=nx*b.xy+ny*b.yy+nz*b.yz,bz=nx*b.xz+ny*b.yz+nz*b.zz;
 const mass=(ax+bx)*nx+(ay+by)*ny+(az+bz)*nz;
 const speed=(b.wx-a.wx)*nx+(b.wy-a.wy)*ny+(b.wz-a.wz)*nz;
 const cap=q.force*(S/6)*Math.max(0,1-fatigue*.92)*(1-.81*(q.slip/q.reach)**2);
 const rate=dt+.012,kdt=dt*cap/elastic;
 const moment=kdt*(Math.min(theta,elastic)+speed*rate)/(1+rate*kdt*mass);
 const load=Math.max(-cap*dt,Math.min(cap*dt,moment));
 // Equal and opposite couples conserve both linear and angular momentum.
 // Avoid waking a resting plate when an impulse is sub-resolution.
 if(!load)return true;
 if(a.sleep||b.sleep){
  if(load*load*mass<.000013)return true;
  if(a.sleep)wake(a);
  if(b.sleep)wake(b);
 }
 a.wx+=load*ax;a.wy+=load*ay;a.wz+=load*az;
 b.wx-=load*bx;b.wy-=load*by;b.wz-=load*bz;
 return true;
}
