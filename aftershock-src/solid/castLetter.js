// A letter and its counters are machined from one blank. The rear face
// sits just clear of the fascia so a hole in the board reveals the casting
// without coplanar fragments. One die per size, shared by every shop.
import {outlines} from './castOutlines.js';
const dies=new Map();
export function castLetter({key,w,h,width,m=41,depth=3},pressed=false){
 const id=key+':'+width+':'+h+':'+w+':'+m+':'+depth+(pressed?':p':'');
 const cached=dies.get(id);if(cached)return cached;
 const die=outlines[key],cap=die.at(-1),points=[],faces=[],fronts=[],backs=[];
 const point=(x,y,z,u,v,d,tone)=>{
  const k=127/Math.sqrt(u*u+v*v+d*d);
  return points.push([x,y,z,Math.round(k*u),Math.round(k*v),Math.round(k*d),tone])-1;
 };
 // The existing skinTone byte selects a second metal by XOR. Its top
 // two bits weight the lower material ID. Darken the sockets of the opal
 // faces and rub through to a brighter alloy on the metal shoulders.
 const lamp=m===18||m===50||m===53||m===52&&pressed;
 let bed=0,rub=0;
 if(m===29){bed=(m^30)|192;rub=(m^11)|64;}
 else if(m===55){bed=(m^29)|128;rub=m^54;}
 else if(lamp)bed=(m^29)|(m<29?0:192);
 else if(m===33||m===34||m===35)bed=(m^29)|64;
 const sheet=pressed&&(depth<=2||depth===3&&h<=40);
 const face=depth/80,heel=.00065,edge=Math.min(depth>3?.013:.0058,.00012*h,face*.25);
 const sx=w/(width*80),sy=h/8000,crown=lamp?.15:sheet?.075:.108;
 for(let j=0;j<die.length-1;j++){
  const path=die[j],n=path.length/2,ring=[];
  for(let i=0;i<n;i++){
   const k=2*((i+1)%n),x=path[2*i]*sx,y=path[2*i+1]*sy;
   const dx=path[k]*sx-x,dy=path[k+1]*sy-y,len=Math.sqrt(dx*dx+dy*dy);
   ring.push({x,y,u:dy/len,v:-dx/len,len});
  }
  for(let i=0;i<n;i++){
   const p=ring[i],q=ring[(i+n-1)%n];
   const cos=p.u*q.u+p.v*q.v,du=p.u+q.u,dv=p.v+q.v;
   const k=edge/Math.max(.68,1+cos),dx=du*k,dy=dv*k;
   const x=p.x+dx,y=p.y+dy,smooth=cos>.71;
   // On a bowl the shorter chord lies closer to the true tangent.
   // At a cut terminal the long side carries the crown of the stroke.
   // This also turns the highlight inward around closed counters.
   const a=smooth?q.len:p.len,b=smooth?p.len:q.len;
   let u=a*p.u+b*q.u,v=a*p.v+b*q.v;
   const inv=1/Math.sqrt(u*u+v*v);u*=inv;v*=inv;
   // Ease the cap back inside the outline, leaving the original heel
   // and side bearings intact. A flat terminal takes less roll than a bowl.
   const roll=smooth?crown:crown*.49,inset=sheet?0:.42;
   const top=point(p.x-inset*dx,p.y-inset*dy,face,u*roll,v*roll,1,0);
   fronts.push(top);
   backs.push(point(x,y,heel,0,0,-1,bed));
   // A pressed shell bends in one sweep. Its lip rounds the corner
   // while the flange keeps its crease. A deeper casting has a drafted
   // wall and a rolled edge that shares its last station with the cap.
   const lip=sheet?point(p.x,p.y,face,du,dv,1.07*Math.sqrt(du*du+dv*dv),rub):top;
   const ridges=(i,j)=>sheet?[
    point(x,y,heel,i,j,-.035,bed),lip
   ]:[
    point(x,y,heel,i,j,-.09,bed),point(p.x+.88*dx,p.y+.88*dy,face-edge*1.12,i,j,.27,rub),lip
   ];
   if(smooth)p.in=p.out=ridges(u,v);
   else{p.in=ridges(q.u,q.v);p.out=ridges(p.u,p.v);}
  }
  for(let i=0;i<n;i++){
   const a=ring[i].out,b=ring[(i+1)%n].in;
   faces.push([a[0],b[0],b[1],a[1],m]);
   if(!sheet)faces.push([a[1],b[1],b[2],a[2],m]);
  }
 }
 for(let i=0;i<cap.length;i+=4){
  const a=cap[i],b=cap[i+1],c=cap[i+2],d=cap[i+3];
  faces.push([fronts[a],fronts[b],fronts[c],fronts[d],m],
   [backs[c],backs[b],backs[a],backs[d],m]);
 }
 // A replacement die has to fit the exact old blank, including at
 // the widest mitre. Ease the face inward by the width of its return.
 if(pressed){
  let l=0,b=0,r=w/80,t=h/80;
  for(const p of points){l=Math.min(l,p[0]);r=Math.max(r,p[0]);b=Math.min(b,p[1]);t=Math.max(t,p[1]);}
  const sx=w/(80*(r-l)),sy=h/(80*(t-b));
  for(const p of points){p[0]=(p[0]-l)*sx;p[1]=(p[1]-b)*sy;}
 }
 const result={points,faces};dies.set(id,result);return result;
}
