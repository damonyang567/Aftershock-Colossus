// A pair of point ties resists translation and twist but lets the
// diaphragm turn freely around the line through them. Give the beam
// section its own resisting couple. Integrate the spring implicitly,
// with a plastic set that persists even after the joint unloads.
import {limit} from './matter.js';
export function bend(j,a,b,dt){
 const A=a.r,B=b.r,offset=j.axis*3,n=6-offset;
 // Sine of the relative turn. A rigid rotation of both sides
 // produces zero demand regardless of the direction of gravity.
 const angle=.5*(A[offset]*B[3]+A[offset+1]*B[4]+A[offset+2]*B[5]-
                 B[offset]*A[3]-B[offset+1]*A[4]-B[offset+2]*A[5]);
 let x=A[n]+B[n],y=A[n+1]+B[n+1],z=A[n+2]+B[n+2];
 const k=(j.axis===2?-1:1)/Math.sqrt(x*x+y*y+z*z+1e-10);
 x*=k;y*=k;z*=k;
 const theta=angle-(j.setAngle||0);
 const ux=a.xx*x+a.xy*y+a.xz*z,uy=a.xy*x+a.yy*y+a.yz*z,uz=a.xz*x+a.yz*y+a.zz*z;
 const vx=b.xx*x+b.xy*y+b.xz*z,vy=b.xy*x+b.yy*y+b.yz*z,vz=b.xz*x+b.yz*y+b.zz*z;
 const effective=x*(ux+vx)+y*(uy+vy)+z*(uz+vz);
 const yieldTurn=.0057;
 const capacity=.32*j.a.group.depth*j.strength;
 const plastic=Math.max(0,Math.abs(theta)-yieldTurn);
 if(plastic>0){
  j.setAngle=angle-Math.sign(theta)*yieldTurn;
  j.spent=(j.spent||0)+plastic;
 }
 const remaining=capacity*Math.max(0,1-(j.spent||0)/.203)*(1-.65*j.damage);
 const rate=1/(dt+.022);
 const compliance=yieldTurn*rate/(dt*capacity);
 j.mx=x;j.my=y;j.mz=z;
 j.dux=ux;j.duy=uy;j.duz=uz;j.dvx=vx;j.dvy=vy;j.dvz=vz;
 j.mbias=limit(theta,-yieldTurn,yieldTurn)*rate;
 j.mc=compliance;j.mgam=.96/(effective+compliance);j.mcap=remaining*dt;j.moment=0;
}
export function torque(j,a,b){
 const w=j.mx*(a.wx-b.wx)+j.my*(a.wy-b.wy)+j.mz*(a.wz-b.wz);
 const sum=limit(j.moment-(w+j.mbias+j.mc*j.moment)*j.mgam,-j.mcap,j.mcap);
 // Equal and opposite angular impulses. A torn joint loses its
 // bending strength without launching either of the broken pieces.
 const q=sum-j.moment;
 a.wx+=q*j.dux;a.wy+=q*j.duy;a.wz+=q*j.duz;
 b.wx-=q*j.dvx;b.wy-=q*j.dvy;b.wz-=q*j.dvz;
 j.moment=sum;
}
