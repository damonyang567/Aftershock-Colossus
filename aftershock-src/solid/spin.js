// Complete mass tensor and torque-free rotation for irregular solids.
// Positions and velocities remain in the world frame. The constant
// inertia and its inverse are stored in the original material frame.
export function inertia(b,m){
 const a=m.Ix,d=m.Iy,f=m.Iz,c=m.Ixz,e=m.Iyz,v=m.Ixy;
 const A=d*f-e*e,B=c*e-v*f,C=v*e-c*d,D=a*f-c*c,E=c*v-a*e,F=a*d-v*v;
 const inv=1/(a*A+v*B+c*C);
 b.i=A*inv;b.j=D*inv;b.k=F*inv;
 b.ib=B*inv;b.ic=C*inv;b.ie=E*inv;
 b.a=a;b.d=d;b.f=f;b.v=v;b.c=c;b.e=e;
 // The radii of gyration imply three effective spans. Bound the
 // resulting silhouette by the available material on each axis.
 const X=Math.min(2*b.hx,Math.sqrt(Math.max(0,6*(d+f-a)/m.kg)));
 const Y=Math.min(2*b.hy,Math.sqrt(Math.max(0,6*(a+f-d)/m.kg)));
 const Z=Math.min(2*b.hz,Math.sqrt(Math.max(0,6*(a+d-f)/m.kg)));
 let x=0,y=0,z=0;
 for(const q of b.runs){
  const w=q[3]-q[0],h=q[4]-q[1],l=q[5]-q[2];
  x+=h*l;y+=w*l;z+=w*h;
 }
 const drag=.68/m.kg;
 b.airX=drag*Math.min(Y*Z,x/6400);
 b.airY=drag*Math.min(X*Z,y/6400);
 b.airZ=drag*Math.min(X*Y,z/6400);
 // A rotating plate sweeps air even with a stationary centre.
 b.wind=(X*(b.airY+b.airZ)+Y*(b.airX+b.airZ)+Z*(b.airX+b.airY))*.106;
}
// R I^-1 Rᵀ for contact and joint impulses at the current pose.
export function tensor(b){
 const r=b.r,i=b.i,j=b.j,k=b.k,p=b.ib,q=b.ic,t=b.ie;
 const a=i*r[0]+p*r[3]+q*r[6],d=p*r[0]+j*r[3]+t*r[6],g=q*r[0]+t*r[3]+k*r[6];
 const c=i*r[1]+p*r[4]+q*r[7],f=p*r[1]+j*r[4]+t*r[7],h=q*r[1]+t*r[4]+k*r[7];
 b.xx=r[0]*a+r[3]*d+r[6]*g;
 b.xy=r[1]*a+r[4]*d+r[7]*g;
 b.xz=r[2]*a+r[5]*d+r[8]*g;
 b.yy=r[1]*c+r[4]*f+r[7]*h;
 b.yz=r[2]*c+r[5]*f+r[8]*h;
 b.zz=i*r[2]*r[2]+j*r[5]*r[5]+k*r[8]*r[8]+2*(p*r[2]*r[5]+q*r[2]*r[8]+t*r[5]*r[8]);
}
export function axes(b){
 const r=b.r,w=b.qw,x=b.qx,y=b.qy,z=b.qz;
 r[0]=1-2*(y*y+z*z);r[1]=2*(x*y+w*z);r[2]=2*(x*z-w*y);
 r[3]=2*(x*y-w*z);r[4]=1-2*(x*x+z*z);r[5]=2*(y*z+w*x);
 r[6]=2*(x*z+w*y);r[7]=2*(y*z-w*x);r[8]=1-2*(x*x+y*y);
}
// Implicit midpoint for the Euler equations, followed by the matching
// Cayley rotation. The two updates conserve both angular momentum in
// space and kinetic energy. A uniform panel can tumble about its long
// axis even as its angular velocity changes direction.
export function spin(b,dt){
 advance(b,dt,0);
}
function advance(b,dt,depth){
 const r=b.r;
 const x=r[0]*b.wx+r[1]*b.wy+r[2]*b.wz;
 const y=r[3]*b.wx+r[4]*b.wy+r[5]*b.wz;
 const z=r[6]*b.wx+r[7]*b.wy+r[8]*b.wz;
 if(x*x+y*y+z*z<1e-22)return;
 const h=dt*.5;
 let u=x,v=y,w=z,err=0;
 for(let iter=0;iter<13;iter++){
  const ax=b.a*u+b.v*v+b.c*w,ay=b.v*u+b.d*v+b.e*w,az=b.c*u+b.e*v+b.f*w;
  const i=(ay*w-az*v)*h,j=(az*u-ax*w)*h,k=(ax*v-ay*u)*h;
  const X=x+b.i*i+b.ib*j+b.ic*k;
  const Y=y+b.ib*i+b.j*j+b.ie*k;
  const Z=z+b.ic*i+b.ie*j+b.k*k;
  err=Math.abs(X-u)+Math.abs(Y-v)+Math.abs(Z-w);
  u=X;v=Y;w=Z;
  if(err<2e-12)break;
 }
 // The midpoint iteration is not a contraction for every impact.
 // A slender strip can rotate several radians in the first half of
 // a contact solve. Discard an unconverged iterate before writing any
 // state. Two shorter solutions carry the same physical momentum.
 if(!(err<=2e-12)&&!(err<=1e-10*(1+Math.abs(x)+Math.abs(y)+Math.abs(z)))){
  if(depth<10){
   advance(b,dt*.5,depth+1);
   axes(b);
   advance(b,dt*.5,depth+1);
   return;
  }
  // In the singular limit rotate about the incoming axis. Never use
  // an unbounded residual as a new angular velocity.
  u=x;v=y;w=z;
 }
 const A=b.qx,B=b.qy,C=b.qz,D=b.qw;
 const X=A+h*(D*u+B*w-C*v),Y=B+h*(D*v+C*u-A*w),Z=C+h*(D*w+A*v-B*u);
 const W=D-h*(A*u+B*v+C*w);
 const scale=1/Math.sqrt(X*X+Y*Y+Z*Z+W*W);
 b.qx=X*scale;b.qy=Y*scale;b.qz=Z*scale;b.qw=W*scale;
 // Express omega at the new time in the old frame before changing R.
 // Rotation by the increment uses v' = v + 2 q × (w v + q × v).
 const xo=2*u-x,yo=2*v-y,zo=2*w-z;
 const a=xo+h*(v*zo-w*yo),c=yo+h*(w*xo-u*zo),d=zo+h*(u*yo-v*xo);
 const t=2*h/(1+h*h*(u*u+v*v+w*w));
 const f=xo+t*(v*d-w*c),g=yo+t*(w*a-u*d),k=zo+t*(u*c-v*a);
 b.wx=r[0]*f+r[3]*g+r[6]*k;
 b.wy=r[1]*f+r[4]*g+r[7]*k;
 b.wz=r[2]*f+r[5]*g+r[8]*k;
}


// Normal drag over the projected area, integrated with an implicit
// quadratic decay. A sheet edge-on and the same sheet falling flat
// have different terminal speeds. Neither component can reverse sign.
export function drag(b,dt){
 const r=b.r;
 const x=r[0]*b.vx+r[1]*b.vy+r[2]*b.vz;
 const y=r[3]*b.vx+r[4]*b.vy+r[5]*b.vz;
 const z=r[6]*b.vx+r[7]*b.vy+r[8]*b.vz;
 const a=x/(1+dt*b.airX*Math.abs(x)),c=y/(1+dt*b.airY*Math.abs(y)),d=z/(1+dt*b.airZ*Math.abs(z));
 b.vx=r[0]*a+r[3]*c+r[6]*d;
 b.vy=r[1]*a+r[4]*c+r[7]*d;
 b.vz=r[2]*a+r[5]*c+r[8]*d;
 const angular=1/(1+dt*b.wind*Math.sqrt(b.wx*b.wx+b.wy*b.wy+b.wz*b.wz));
 b.wx*=angular;b.wy*=angular;b.wz*=angular;
}
