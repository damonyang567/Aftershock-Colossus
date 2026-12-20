import {boardStops,boardRay} from './boardBody.js';
// The slab test pads a rectangular leaf on both axes. At a tip that
// square can close a real escape lane beside a broken wall. Within the
// clipped interval only the first corner can be missed by a round foot.
function missesTip(a,b,u,v,l,m,r,low,high){
 const x=a+u*low,z=b+v*low;
 if(Math.abs(x)<=l||Math.abs(z)<=m)return false;
 const p=a-Math.sign(x)*l,q=b-Math.sign(z)*m;
 const speed=u*u+v*v;
 const t=speed?Math.max(low,Math.min(high,-(p*u+q*v)/speed)):low;
 return (p+u*t)**2+(q+v*t)**2>r*r;
}
// A swinging panel can start a step inside the shoulder. Let the
// walker slide along the nearest face or back out, never push deeper
// just because the far endpoint is beyond the end of the panel.
function leaving(a,b,u,v,l,m,r){
 const x=Math.abs(a)-l,z=Math.abs(b)-m;
 if(x<=0&&z<=0)return x>z?a*u>=-1e-12:b*v>=-1e-12;
 const p=Math.max(x,0)*Math.sign(a),q=Math.max(z,0)*Math.sign(b);
 return p*p+q*q<=r*r&&p*u+q*v>=-1e-12;
}
// Test the same rotated, double-hinged leaves the source artwork uses.
// Return the nearest fraction along the sweep. No extra floor or wall
// ever enters the structural solver. A lost footing removes its collision.
function span(s,x,y,z,dx,dy,dz,r,body){
 const h=s.y;
 const base=body?h-1.65:h+.036;
 if(y>h+1.98&&y+dy>h+1.98||y<base&&y+dy<base||
    z>s.z+s.hinge+r+.25&&z+dz>s.z+s.hinge+r+.25||
    z<s.z-s.hinge-r-.25&&z+dz<s.z-s.hinge-r-.25)return Infinity;
 let first=Infinity;
 for(const q of s.solids){
  const px=x-q.x,pz=z-q.z;
  const a=px*q.s+pz*q.c,b=-px*q.c+pz*q.s;
  const u=dx*q.s+dz*q.c,v=-dx*q.c+dz*q.s;
  const length=q.length+.01,depth=q.depth||.071;
  const l=length+r,m=depth+r,top=h+(q.top||1.83);
  let low=0,high=1;
  if(Math.abs(u)<1e-10){if(Math.abs(a)>l)continue;}
  else{const A=(-l-a)/u,B=(l-a)/u;low=Math.max(low,Math.min(A,B));high=Math.min(high,Math.max(A,B));}
  if(Math.abs(v)<1e-10){if(Math.abs(b)>m)continue;}
  else{const A=(-m-b)/v,B=(m-b)/v;low=Math.max(low,Math.min(A,B));high=Math.min(high,Math.max(A,B));}
  if(low>high)continue;
  if(Math.abs(dy)<1e-10){if(y<base||y>top)continue;}
  else{const A=(base-y)/dy,B=(top-y)/dy;low=Math.max(low,Math.min(A,B));high=Math.min(high,Math.max(A,B));}
  if(low>high||low>=first)continue;
  if(body){
   if(low===0&&(dx||dz)&&leaving(a,b,u,v,length,depth,r))continue;
   if(missesTip(a,b,u,v,length,depth,r,low,high))continue;
   return low;
  }
  first=low;s.hit=q;
 }
 return first;
}
export function gateStops(nav,x,y,z,X,Y,Z,r=.265){
 if(nav.breach&&boardStops(nav.breach,x,y,z,X,Y,Z,r))return true;
 if(nav.solo&&nav.rainCourse&&counter(nav,x,y,z,X-x,Y-y,Z-z,1,r,true))return true;
 if(!nav.garden||x>2.3&&X>2.3||x< -2.3&&X< -2.3)return false;
 for(const s of nav.garden.gardenGates)if(s.mounted&&span(s,x,y,z,X-x,Y-y,Z-z,r,true)<=1)return true;
 return false;
}
export function gateCell(nav,x,y,z){
 // A step up or down can put the chest ray over or under a leaf
 // while the feet or shoulders still meet it. Plan with the whole body.
 return gateStops(nav,x,y,z,x,y,z,.268);
}
export function gateRay(nav,x,y,z,dx,dy,dz,range){
 let kiosk=nav.solo&&nav.rainCourse?counter(nav,x,y,z,dx,dy,dz,range,0,false):null;
 if(nav.breach){
  const board=boardRay(nav.breach,x,y,z,dx,dy,dz,kiosk?kiosk.distance:range);
  if(board)kiosk=board;
 }
 if(kiosk)range=kiosk.distance;
 if(!nav.garden||x>2.1&&x+dx*range>2.1||x< -2.1&&x+dx*range< -2.1)return kiosk;
 let q,first=Infinity;
 for(const s of nav.garden.gardenGates)if(s.mounted){
  const t=span(s,x,y,z,dx*range,dy*range,dz*range,0,false);
  if(t<first){first=t;q=s.hit;}
 }
 if(!q)return kiosk;
 const sign=dx*q.c-dz*q.s>0?1:-1,d=range*first;
 return {x:x+dx*d,y:y+dy*d,z:z+dz*d,distance:d,mat:11,dynamic:true,nx:-q.c*sign,ny:0,nz:q.s*sign};
}
// Rain Check gets the donor streetContacts footprint. Both map-specific
// kiosks face along X. Keep its glass, shots and movement on the same
// side of the counter. A broken or flooded mounting retires the body.
function counter(nav,x,y,z,dx,dy,dz,reach,r,body){
 const c=nav.rainCourse,a=c.stations[0],px=x-a.x-.066*c.sign,pz=z-a.z;
 const w=.32+r,h=.4465+r;
 if(px>w&&px+dx*reach>w||px< -w&&px+dx*reach< -w||
    pz>h&&pz+dz*reach>h||pz< -h&&pz+dz*reach< -h)return null;
 const py=y-a.y,base=body?-1.65:.042,top=2.619;
 if(py<base&&py+dy*reach<base||py>top&&py+dy*reach>top)return null;
 // A restored player already against a corner or inside a newly visible
 // counter can always walk out. A stationary placement cannot enter it.
 if(body&&Math.abs(px)<=w&&Math.abs(pz)<=h&&py>=base&&py<=top&&(dx||dy||dz)){
  if(Math.max(Math.abs(px+dx)/w,Math.abs(pz+dz)/h)>=Math.max(Math.abs(px)/w,Math.abs(pz)/h))return null;
 }
 let near=0,far=reach,face=0;
 if(dx){
  const u=(-w-px)/dx,v=(w-px)/dx,t=Math.min(u,v);
  if(t>=near){near=t;face=1;}
  far=Math.min(far,Math.max(u,v));
 }
 if(dz){
  const u=(-h-pz)/dz,v=(h-pz)/dz,t=Math.min(u,v);
  if(t>=near){near=t;face=3;}
  far=Math.min(far,Math.max(u,v));
 }
 if(dy){
  const u=(base-py)/dy,v=(top-py)/dy,t=Math.min(u,v);
  if(t>=near){near=t;face=2;}
  far=Math.min(far,Math.max(u,v));
 }
 if(near>far)return null;
 if(body)return true;
 // A shot fired while a checkpoint is resolving inside the fixture
 // still needs a well-defined surface normal for recoil and fragments.
 if(!face)face=Math.abs(dx)>=Math.max(Math.abs(dy),Math.abs(dz))?1:Math.abs(dy)>Math.abs(dz)?2:3;
 return {x:x+dx*near,y:y+dy*near,z:z+dz*near,distance:near,mat:11,dynamic:true,
  nx:face===1?-Math.sign(dx):0,ny:face===2?-Math.sign(dy):0,nz:face===3?-Math.sign(dz):0};
}
