import {card as miami,lowerLimit,upperLimit} from '../miami/card.js';
// Both sides use outward normals. Mirror the local horizontal coordinate
// as well as the normal so a crossing is a proper rotation, even on floors.
export function frame(x,y,z,nx,ny,nz,owner,slot,seed){
 return {x,y,z,nx,ny,nz,owner,slot,seed,rx:ny?1:nz,rz:ny?0:-nx,uy:ny?0:1,uz:-ny};
}
export function rotate(a,b,x,y,z){
 const u=-(x*a.rx+z*a.rz),v=y*a.uy+z*a.uz,n=-(x*a.nx+y*a.ny+z*a.nz);
 return [b.rx*u+b.nx*n,b.uy*v+b.ny*n,b.rz*u+b.uz*v+b.nz*n];
}
export function other(list,a){
 for(let i=0;i<list.length;i++){
  const b=list[i];
  if(b.owner===a.owner&&a.slot!==b.slot)return b;
 }
}
export function front(a,x,y,z){return (x-a.x)*a.nx+(y-a.y)*a.ny+(z-a.z)*a.nz;}
export function supported(field,a){
 const h=field.ray(a.x+.19*a.nx,a.y+.19*a.ny,a.z+.19*a.nz,-a.nx,-a.ny,-a.nz,.36,true);
 return h&&Math.abs(h.d-.19)<.135;
}
// Aim feedback and replayed placements must agree with the map's streets.
export function inFoldBounds(x,y,z,bounds){
 const coast=bounds===miami.walkBounds;
 return y>=(coast?lowerLimit:-1.6)&&y<(coast?upperLimit:78)&&(bounds?
  x>=bounds[0]&&z>=bounds[1]&&x<=bounds[2]&&z<=bounds[3]:
  Math.abs(x)<64&&z> -159&&z<104);
}
function removeOwner(list,owner){
 let keep=0;
 for(let i=0;i<list.length;i++)if(list[i].owner!==owner)list[keep++]=list[i];
 list.length=keep;
}
export function placeFold(s,e,bounds){
 if(!e.owner)return;
 const list=s.folds||(s.folds=[]),slot=+!!e.alt;
 if(e.mat===1){removeOwner(list,e.owner);return;}
 const {x,y,z,dx,dy,dz}=e;
 if(!(inFoldBounds(x,y,z,bounds)&&
   Number.isInteger(dx)&&Number.isInteger(dy)&&Number.isInteger(dz)&&Math.abs(dx)+Math.abs(dy)+Math.abs(dz)===1))return;
 let i=-1;
 for(let j=0;j<list.length;j++){
  const g=list[j];
  if(g.owner===e.owner&&g.slot===slot)i=j;
  else if(Math.hypot(x-g.x,y-g.y,z-g.z)<1.9)return;
 }
 const a=frame(x,y,z,dx,dy,dz,e.owner,slot,e.seed);
 if(!supported(s.field,a))return;
 if(i>=0)list[i]=a;
 else{
  if(list.length>=20){
   // At capacity the oldest entrance can be the very one we're
   // linking. Retire the oldest other owner's whole pair instead.
   removeOwner(list,list[0].owner===e.owner?list[1].owner:list[0].owner);
  }
  list.push(a);
 }
 if(list.length===1){s.foldRevision=s.field.revision;s.foldReview=0;}
 s.planned=null;
}
export function checkFolds(s,immediate=false){
 const list=s.folds;
 if(!list?.length)return;
 const field=s.field,prior=s.foldRevision,revision=field.revision;
 if(revision!=null&&revision===prior)return;
 // React to the first edit immediately. During a collapse, keep the
 // original six-tick budget for background rays, including off-page
 // decks where surfaceStamp cannot reject a distant edit.
 if(!immediate&&(s.f<s.foldReview||revision==null&&s.f%6))return;
 let keep=0;
 for(let i=0;i<list.length;i++){
  const a=list[i],stamp=field.surfaceStamp?.(a.x,a.z,.2);
  if(!(stamp>=0&&stamp<=prior)){
   s.foldReview=s.f+6;
   if(!supported(field,a))continue;
  }
  if(keep!==i)list[keep]=a;
  keep++;
 }
 if(keep!==list.length)list.length=keep;
 s.foldRevision=revision;
}
// Sweep to the entrance before spending the rest of this step on the
// far side. Keep the projectile's age, attribution and motor intact.
export function crossing(list,p,u,v,w,d,out){
 if(!list||list.length<2)return null;
 let hit=null,nearest=+d;
 for(let i=0;i<list.length;i++){
  const a=list[i];
  // Placement guarantees one signed axis. Project just that axis
  // before doing the more expensive aperture and pair tests.
  let dot,gap;
  if(a.nx){dot=a.nx*u;gap=(p.x-a.x)*a.nx;}
  else if(a.ny){dot=a.ny*v;gap=(p.y-a.y)*a.ny;}
  else{dot=a.nz*w;gap=(p.z-a.z)*a.nz;}
  if(!(dot<-.001))continue;
  const t=(gap-.055)/-dot;
  if(!(t>=-.06&&t<=nearest))continue;
  const x=p.x+t*u-a.x,y=p.y+t*v-a.y,z=p.z+t*w-a.z;
  const r=x*a.rx+z*a.rz,h=y*a.uy+z*a.uz;
  if(!((r/.96)**2+(h/1.44)**2<=1))continue;
  const b=other(list,a);
  if(!b)continue;
  hit=out||hit||{};
  hit.a=a;hit.b=b;hit.r=r;hit.h=h;hit.t=Math.max(0,t);nearest=t;
 }
 return hit;
}
// Only the synchronous flight step borrows this hit record.
const shotHit={a:null,b:null,r:0,h:0,t:0};
export function foldShot(s,p,u,v,w,d){
 // Zero means no crossing. A shot starting on the plane must still
 // spend the rest of this tick on the exit side.
 const hit=redirectShot(s,p,u,v,w,d);
 return hit?hit.t+.000001:0;
}
function redirectShot(s,p,u,v,w,d){
 let hit=crossing(s.folds,p,u,v,w,d,shotHit);
 // A tool or an earlier round can cut the backing before game.update.
 // Only an actual crossing needs to bypass the background ray budget.
 if(hit&&s.field&&s.field.revision!==s.foldRevision){
  const count=s.folds.length;
  checkFolds(s,true);
  if(s.folds.length!==count)hit=crossing(s.folds,p,u,v,w,d,shotHit);
 }
 if(!hit)return null;
 const {a,b,r,h}=hit;
 // Apply the same rotation as the camera without allocating a vector.
 const right=-(p.vx*a.rx+p.vz*a.rz),up=p.vy*a.uy+p.vz*a.uz,normal=-(p.vx*a.nx+p.vy*a.ny+p.vz*a.nz);
 const vx=b.rx*right+b.nx*normal,vy=b.uy*up+b.ny*normal,vz=b.rz*right+b.uz*up+b.nz*normal;
 const len=Math.sqrt(vx*vx+vy*vy+vz*vz);
 if(!(len>0&&Number.isFinite(len)))return null;
 p.x=b.x-r*b.rx+.105*b.nx;p.y=b.y+h*b.uy+.105*b.ny;p.z=b.z-r*b.rz+h*b.uz+.105*b.nz;
 p.vx=vx;p.vy=vy;p.vz=vz;
 if(!p.kind){
  p.dx=p.vx/len;p.dy=p.vy/len;p.dz=p.vz/len;p.foldAge=p.age;
 }
 s.planned=null;
 return hit;
}
