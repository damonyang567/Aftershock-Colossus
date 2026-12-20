// Frame and plank contacts in the same local basis and dimensions as
// graphBoardMotion. All seven mounts face cardinal axes. In broad phase
// reject whole floors and distant rooms before touching an individual row.
import {boardHeight,boardSlope} from './boardMotion.js';
const inf=Infinity;
function box(x,y,z,u,v,w,l,h,b,range){
 let near=0,far=range;
 if(u){
  const a=(-l-x)/u,c=(l-x)/u;near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c));
 }else if(Math.abs(x)>l)return inf;
 if(v){
  const a=(-h-y)/v,c=(h-y)/v;near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c));
 }else if(Math.abs(y)>h)return inf;
 if(w){
  const a=(-b-z)/w,c=(b-z)/w;near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c));
 }else if(Math.abs(z)>b)return inf;
 return near<=far?near:inf;
}
function plank(s,i,x,y,z,u,v,w,range){
 const e=s.actor?.entry,t=e?.row===i?e.heave??0:0,p=e?.row===i?e.shove??0:0;
 y-=.64+boardHeight(s,i);z-=.155-.046*t+.15*p;
 // Inverse YXZ transform. Only a plank under tension has pitch and yaw.
 if(t||p){
  const yaw=(i===1?-1:1)*.083*t,pitch=-.19*t+.26*p;
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
  const Z=b*x+a*z,W=b*u+a*w;
  x=a*x-b*z;u=a*u-b*w;z=c*Z-d*y;w=c*W-d*v;y=c*y+d*Z;v=c*v+d*W;
 }
 const roll=boardSlope(i)+.115*t,c=Math.cos(roll),a=Math.sin(roll);
 return box(c*x+a*y,c*y-a*x,z,c*u+a*v,c*v-a*u,w,(s.w+.24)/2,.088,.0275,range);
}
export function boardRay(r,x,y,z,dx,dy,dz,range){
 let best,first=inf;
 const X=x+dx*range,Y=y+dy*range,Z=z+dz*range;
 for(const s of r.windows){
  if(!s.mounted||s===r.pass||y>s.y+2.2&&Y>s.y+2.2||y<s.y&&Y<s.y||
     x>s.x+1&&X>s.x+1||x<s.x-1&&X<s.x-1||z>s.z+1&&Z>s.z+1||z<s.z-1&&Z<s.z-1)continue;
  const a=s.n[0],b=s.n[1],h=s.w*.5;
  const q=(x-s.x)*b-(z-s.z)*a,p=(x-s.x)*a+(z-s.z)*b,l=y-s.y;
  const u=dx*b-dz*a,v=dx*a+dz*b;
  if(!Number.isFinite(box(q,l-1.1,p-.18,u,dy,v,h+.14,1.1,.38,range)))continue;
  let t=Math.min(box(q-h-.045,l-1.1,p-.055,u,dy,v,.055,1.1,.09,range),
   box(q+h+.045,l-1.1,p-.055,u,dy,v,.055,1.1,.09,range),
   box(q,l-.32,p-.055,u,dy,v,h-.01,.32,.09,range),
   box(q,l-2.15,p-.055,u,dy,v,h-.01,.05,.09,range));
  // Only nailed rows carry load. A flying replacement or a pair of
  // tumbling offcuts must never stop a shot through the breach.
  for(let j=0;j<s.boards;j++)t=Math.min(t,plank(s,j,q,l,p,u,dy,v,range));
  if(t<first){first=t;best=s;}
 }
 if(!best)return null;
 const sign=dx*best.n[0]+dz*best.n[1]>0?-1:1;
 return {x:x+dx*first,y:y+dy*first,z:z+dz*first,distance:first,mat:8,dynamic:true,
  nx:sign*best.n[0],ny:0,nz:sign*best.n[1],windowFrame:true};
}
export function boardStops(r,x,y,z,X,Y,Z,radius){
 const padding=1+radius;
 for(const s of r.windows){
  if(!s.mounted||s===r.pass||y>s.y+2.2&&Y>s.y+2.2||y<s.y-1.65&&Y<s.y-1.65||
     x>s.x+padding&&X>s.x+padding||x<s.x-padding&&X<s.x-padding||
     z>s.z+padding&&Z>s.z+padding||z<s.z-padding&&Z<s.z-padding)continue;
  const a=s.n[0],b=s.n[1],h=s.w*.5+.1+radius,d=radius+.12;
  const q=(x-s.x)*b-(z-s.z)*a,p=(x-s.x)*a+(z-s.z)*b-.075;
  const u=(X-x)*b-(Z-z)*a,v=(X-x)*a+(Z-z)*b;
  // A late checkpoint can put the player just inside the mount. Let
  // them move back out, including along the face, never across it.
  if((u||v)&&Math.abs(q)<=h&&Math.abs(p)<=d&&
     (p*v>=0||Math.abs(q+u)>h))continue;
  if(Number.isFinite(box(q,y-s.y-.275,p,u,Y-y,v,h,1.925,d,1)))return true;
 }
 return false;
}
