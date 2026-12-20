// The rigid motion of a body: its frame and the street's, and what a push does to it.
// Who asks again and again gives the three numbers a place of his own.
export const spot=()=>[.1,.1,.1];
export function world(b,x,y,z,p=spot()){
 const r=b.r;x-=b.cx;y-=b.cy;z-=b.cz;
 p[0]=b.x+x*r[0]+y*r[3]+z*r[6];p[1]=b.y+x*r[1]+y*r[4]+z*r[7];p[2]=b.z+x*r[2]+y*r[5]+z*r[8];
 return p;
}
export function local(b,x,y,z,p=spot()){
 const r=b.r;x-=b.x;y-=b.y;z-=b.z;
 p[0]=b.cx+x*r[0]+y*r[1]+z*r[2];p[1]=b.cy+x*r[3]+y*r[4]+z*r[5];p[2]=b.cz+x*r[6]+y*r[7]+z*r[8];
 return p;
}
// The same of a thing that may stand where it was built.
export function placed(b,x,y,z,p){
 if(b)return world(b,x,y,z,p);
 p[0]=x;p[1]=y;p[2]=z;return p;
}
export function wake(b){
 if(!b)return;
 b.sleep=false;b.asleepPose=false;b.rest=0;b.refine=false;
}
export function impulse(b,x,y,z,ix,iy,iz){
 b.vx+=b.inv*ix;b.vy+=b.inv*iy;b.vz+=b.inv*iz;
 const u=y*iz-z*iy,v=z*ix-x*iz,w=x*iy-y*ix;
 b.wx+=u*b.xx+v*b.xy+w*b.xz;b.wy+=u*b.xy+v*b.yy+w*b.yz;b.wz+=u*b.xz+v*b.yz+w*b.zz;
}
export function rhs(b,x,y,z,nx,ny,nz){
 const u=y*nz-z*ny,v=z*nx-x*nz,w=x*ny-y*nx;
 return b.inv+b.xx*u*u+b.yy*v*v+b.zz*w*w+2*(b.xy*u*v+b.xz*u*w+b.yz*v*w);
}
