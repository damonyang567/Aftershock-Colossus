import {caninePose,solveCanine} from './canineMotion.js';
import {hip,loin,chest,head,jaw,ears,tail,tip,legs} from '../visual/canineMesh.js';

const {sin,cos,atan2,min,max}=Math;
const pose=caninePose();
// One existing street slot = one world frame and 24 local pivots. Each
// pivot takes two columns: position, then pitch and bank as unit pairs.
// The fourth row of the world frame carries the clip plane and lighting.
function pivot(m,j,id,x,y,z,pitch=0,bank=0){
 const i=j+16+8*id;
 m[i]=x;m[i+1]=y;m[i+2]=z;m[i+3]=0;
 m[i+4]=cos(pitch);m[i+5]=sin(pitch);m[i+6]=cos(bank);m[i+7]=sin(bank);
}
function limb(m,j,p,i,load,air,dy,dz){
 const b=legs+4*i,fore=i>=2;
 // Hold the pads through the gather. Extend past the shoulders and
 // trail the hocks in flight, folding the elbows on landing.
 const lift=(fore?.145:.134)*air,reach=(fore?.135:-.083)*air;
 const sy=p.sy+dy,sz=p.sz+dz;
 const ky=p.ky+.5*(dy+lift),kz=p.kz+.5*(dz+reach)+(fore?-.04:.05)*load;
 const wy=p.wy+lift,wz=p.wz+reach;
 const upper=atan2(sz-kz,sy-ky),lower=atan2(kz-wz,ky-wy);
 const foot=atan2(p.wz-p.z,p.wy-p.y);
 pivot(m,j,b,p.sx,sy,sz,upper);
 pivot(m,j,b+1,p.kx,ky,kz,.5*(upper+lower));
 pivot(m,j,b+2,p.x,wy,wz,.5*(lower+foot));
 pivot(m,j,b+3,p.x,p.y+lift,p.z+reach,.37*p.lift+(fore?-.32:.57)*air);
}
export function canineLunge(m,j,g,flinch=0){
 const a=g.fallActor,q=solveCanine(pose,a,flinch);
 const s=sin(a.yaw),c=cos(a.yaw),r=a.scale;
 const hole=a.entry?.rubble?a.entry:null,f=hole?hole.blend:0;
 const dead=g.sink||hole?0:g.dead;
 const roll=min(1,dead/.32),angle=roll*(a.style>.5?1:-1)*1.37;
 const u=cos(angle),v=sin(angle);
 const x=hole?f*r*(hole.head.x-q.headX):0;
 const z=.42*roll+(hole?f*r*(hole.head.z-q.headZ):0);
 const y=hole?f*((hole.head.y-q.headY)*r-.13):.155*roll;
 const calm=typeof me!=='undefined'&&me?.reduceFlashing;
 const air=q.launch+.8*q.land,load=q.coil,bank=-.21*q.bank;
 const flare=load+.75*q.launch+.48*q.land;
 m[j]=r*c*u;m[j+1]=r*v;m[j+2]=-r*s*u;m[j+3]=hole?g.y+1024:0;
 m[j+4]=-r*c*v;m[j+5]=r*u;m[j+6]=r*s*v;
 m[j+7]=g.dead||a.dead?0:1+(calm?.32:2.1)*flare;
 m[j+8]=r*s;m[j+9]=0;m[j+10]=r*c;
 m[j+11]=(calm?.25:1)*(dead?.34*max(0,1-Math.abs(dead-.15)*7):flinch);
 m[j+12]=g.x+(a.viewX||0)+c*x+s*z;m[j+13]=g.y+.13+y;m[j+14]=g.z+(a.viewZ||0)+c*z-s*x;
 m[j+15]=1-min(1,max(0,(dead-.13)/.42));

 const cy=q.chestY+.14*air-.066*load,cz=q.chestZ+.058*air-.072*load;
 const hy=q.hipY+.14*air-.047*load,hz=q.hipZ+.016*air-.072*load;
 pivot(m,j,hip,q.hipX,hy,hz,-.1,bank);
 pivot(m,j,loin,.5*(q.hipX+q.chestX),q.loinY+.14*air-.036*load,.5*(cz+hz),.08*q.flex,bank);
 pivot(m,j,chest,q.chestX,cy,cz,.075*q.flex+.085*load-.11*air,bank);
 pivot(m,j,tail,q.tailX,q.tailY+hy-q.hipY,hz-.325);
 pivot(m,j,tip,q.tipX,q.tipY+hy-q.hipY,hz-.548,-.24-.26*air);

 // Counter-pitch the skull as the forequarters rise. The ear roots
 // and hinge stay fixed in the skull's frame through the entire snap.
 const X=q.headX,Y=q.headY+.145*air-.068*load,Z=q.headZ+.04*(q.launch+q.strike)-.06*load;
 const pitch=q.pitch-.16*load;
 const up=cos(pitch),dip=sin(pitch);
 pivot(m,j,head,X,Y,Z,pitch);
 pivot(m,j,jaw,X,Y-.086*up-.053*dip,Z-.086*dip+.053*up,pitch+1.21*q.jaw);
 pivot(m,j,ears,X,Y+.092*up+.068*dip,Z+.092*dip-.068*up,pitch-.31-1.02*q.pin);
 for(let i=0;i<4;i++)limb(m,j,q.legs[i],i,load,air,
  i<2?hy-q.hipY:cy-q.chestY,i<2?hz-q.hipZ:cz-q.chestZ);
}
