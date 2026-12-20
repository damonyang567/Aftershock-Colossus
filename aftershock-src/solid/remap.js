// Momentum of newly chipped material. All child solids still share their
// parent's orientation at the instant of separation. Granules have linear
// momentum and represent the broken material at their sample centres.
// Restore the first moment of that material, then apply the minimum-energy
// correction which restores all six components of the original momentum.
function project(r,x,y,z){
 return [x*r[0]+y*r[1]+z*r[2],x*r[3]+y*r[4]+z*r[5],x*r[6]+y*r[7]+z*r[8]];
}
export function balance(b,bodies,grains,from){
 const r=b.r,missing=grains.length-from;
 if(!missing)return;
 let mass=0,X=0,Y=0,Z=0,chips=0;
 const samples=bodies.slice();
 for(let j=from;j<grains.length;j++){const a=grains[j];chips+=a.kg;samples.push(a);}
 for(const a of samples){
  const m=a.kg;
  mass+=m;X+=m*(a.x-b.x);Y+=m*(a.y-b.y);Z+=m*(a.z-b.z);
 }
 if(chips<=0||Math.abs(mass-b.kg)>.000001*mass)return;
 X/=chips;Y/=chips;Z/=chips;
 let px=0,py=0,pz=0,lx=0,ly=0,lz=0;
 let A=0,D=0,F=0,B=0,C=0,E=0;
 for(const a of samples){
  if(!a.r){a.x-=X;a.y-=Y;a.z-=Z;}
  const [x,y,z]=project(r,a.x-b.x,a.y-b.y,a.z-b.z);
  const m=a.kg;
  const u=(a.vx-b.vx)*m,v=(a.vy-b.vy)*m,w=(a.vz-b.vz)*m;
  px+=u;py+=v;pz+=w;
  const [i,j,k]=project(r,u,v,w);
  lx+=y*k-z*j;ly+=z*i-x*k;lz+=x*j-y*i;
  A+=m*(y*y+z*z);D+=m*(x*x+z*z);F+=m*(x*x+y*y);
  B-=m*x*y;C-=m*x*z;E-=m*y*z;
  if(a.r){
   const [u,v,w]=project(r,a.wx,a.wy,a.wz);
   A+=a.a;D+=a.d;F+=a.f;B+=a.v;C+=a.c;E+=a.e;
   lx+=a.a*u+a.v*v+a.c*w;ly+=a.v*u+a.d*v+a.e*w;lz+=a.c*u+a.e*v+a.f*w;
  }
 }
 const [u,v,w]=project(r,b.wx,b.wy,b.wz);
 const l=b.a*u+b.v*v+b.c*w-lx,m=b.v*u+b.d*v+b.e*w-ly,n=b.c*u+b.e*v+b.f*w-lz;
 const xx=D*F-E*E,xy=C*E-B*F,xz=B*E-C*D;
 const yy=A*F-C*C,yz=B*C-A*E,zz=A*D-B*B;
 const det=A*xx+B*xy+C*xz;
 const inv=det>A*D*F*1e-12?1/det:0;
 const i=(l*xx+m*xy+n*xz)*inv,j=(l*xy+m*yy+n*yz)*inv,k=(l*xz+m*yz+n*zz)*inv;
 const dx=r[0]*i+r[3]*j+r[6]*k,dy=r[1]*i+r[4]*j+r[7]*k,dz=r[2]*i+r[5]*j+r[8]*k;
 px/=mass;py/=mass;pz/=mass;
 for(const a of samples){
  const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z;
  a.vx+=dy*z-dz*y-px;a.vy+=dz*x-dx*z-py;a.vz+=dx*y-dy*x-pz;
  if(a.r){a.wx+=dx;a.wy+=dy;a.wz+=dz;}
 }
}
