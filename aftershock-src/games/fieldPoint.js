// A field has a wide lifting component and a point under the sight.
// Follow the same bit of stock through rotation and changes of mass.
import {local} from '../solid/motion.js';

export function grasp(b,e,d){
 const at=local(b,e.ox+d*e.dx,e.oy+d*e.dy,e.oz+d*e.dz);
 return {at,x:0,y:0,z:0,qx:b.qx,qy:b.qy,qz:b.qz,qw:b.qw};
}
export function lever(p,b){
 const r=b.r,u=p.at[0]-b.cx,v=p.at[1]-b.cy,w=p.at[2]-b.cz;
 p.x=u*r[0]+v*r[3]+w*r[6];
 p.y=u*r[1]+v*r[4]+w*r[7];
 p.z=u*r[2]+v*r[5]+w*r[8];
}
// The broad part of the field has a soft angular spring. An end grab
// still dips under weight, but a long load needn't keep turning until
// its other end is grinding into the pavement. Follow the shorter arc
// from the present pose back toward the one at acquisition.
export function cradle(p,b){
 const x=b.qx,y=b.qy,z=b.qz,w=b.qw;
 const k=p.qx*x+p.qy*y+p.qz*z+p.qw*w<0?-.16:.16;
 b.wx+=k*(p.qx*w-p.qw*x-p.qy*z+p.qz*y);
 b.wy+=k*(p.qy*w-p.qw*y-p.qz*x+p.qx*z);
 b.wz+=k*(p.qz*w-p.qw*z-p.qx*y+p.qy*x);
}
// Only the point load applies torque. Project the requested change
// of velocity through its effective mass, including the cross terms
// of a lopsided shape. The broad field keeps the throw on target.
export function turn(p,b,x,y,z,share,cap){
 const speed2=x*x+y*y+z*z;
 if(!(speed2>1e-12))return;
 const u=p.y*z-p.z*y,v=p.z*x-p.x*z,w=p.x*y-p.y*x;
 const a=u*b.xx+v*b.xy+w*b.xz,c=u*b.xy+v*b.yy+w*b.yz,d=u*b.xz+v*b.yz+w*b.zz;
 const j=share*speed2/(b.inv*speed2+Math.max(0,a*u+c*v+d*w));
 const wx=b.wx+j*a,wy=b.wy+j*c,wz=b.wz+j*d;
 // A splinter and a bus have very different angular responses.
 // Bound the field's rate, leaving collision impulses to the solver.
 const rate2=wx*wx+wy*wy+wz*wz;
 const k=rate2>cap*cap?cap/Math.sqrt(rate2):1;
 b.wx=wx*k;b.wy=wy*k;b.wz=wz*k;
}
