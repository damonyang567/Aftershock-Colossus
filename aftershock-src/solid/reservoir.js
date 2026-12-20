import {environment} from './conditions.js';
import {norm,sine,cosine} from './scalar.js';
// A breach below the level of the free surface discharges at
// Cd · area · sqrt(2 g head). The hole is recovered from the remaining
// geometry of the actual tank, including its steel hoops and underplate.
import {world,spot} from './motion.js';
const cd=.62;
export function cistern(node,x,y,z,r,level){
 const area=Math.PI*r*r,litres=1000*area*level;
 node.vessel={x,y,z,r,level,area,litres,full:litres,carrier:null,stamp:0,ports:[],broken:false,last:litres};
 return node.vessel;
}
export function openings(s,a){
 if(a.openings)return a.openings(s,a);
 const f=s.field,holes=[];
 let low=Infinity;
 const n=192,h=.05,twoPiOverN=2*Math.PI/n;
 const ringArea=h*(a.r*twoPiOverN);
 const r0=a.r-.093,r1=a.r+.285,rDiff=r1-r0;
 const ax=a.x,ay=a.y,az=a.z,level=a.level;
 for(let i=0;i<n;i++){
  const t=(i+.5)*twoPiOverN;
  const dx=cosine(t),dz=sine(t);
  const ox=ax+r0*dx,oz=az+r0*dz,ex=ax+r1*dx,ez=az+r1*dz;
  for(let j=0;(j+.5)*h<level;j++){
   const y=(j+.5)*h;
   if(f.ray(ox,ay+y,oz,dx,0,dz,rDiff,false))continue;
   holes.push({x:ex,y:ay+y,z:ez,dx,dy:0,dz,elevation:y,area:ringArea,speed:0,flow:0});
   if(y<low)low=y;
  }
 }
 // The underside is divided independently from the ring of staves.
 // Wide Miami baths opt into a larger pitch over the same 37 by 37 grid.
 const d=a.floorPitch??.079,cellArea=d*d,rLim2=(a.r-.036)*(a.r-.036);
 for(let i=-18;i<=18;i++){
  const u=i*d,u2=u*u;
  if(u2>rLim2)continue;
  for(let j=-18;j<=18;j++){
   const v=j*d;if(u2+v*v>rLim2)continue;
   if(f.ray(ax+u,ay+.026,az+v,0,-1,0,.37,false))continue;
   holes.push({x:ax+u,y:ay-.313,z:az+v,dx:0,dy:-1,dz:0,elevation:0,area:cellArea,speed:0,flow:0});low=0;
  }
 }
 a.ports=holes;a.low=low;
 return holes.length;
}
export function discharge(a,dt,r,emit){
 const ports=a.ports,nPorts=ports.length;
 if(a.level<=a.low||a.litres<.00001||!nPorts)return 0;
 let flux=0;
 const level=a.level,twoG=2*environment.book.gravity,kCd=1000*cd;
 for(let k=0;k<nPorts;k++){
  const port=ports[k];
  const h=level-port.elevation;
  const speed=h>0?Math.sqrt(twoG*h):0;
  port.speed=speed;flux+=kCd*speed*port.area;port.flow=flux;
 }
 const area1000=1000*a.area;
 const q=Math.min(flux*dt,Math.max(0,a.litres-area1000*a.low));
 if(q<.00004)return 0;
 const amount=Math.min(39,Math.ceil(1.36+q/2.04)),step=flux/amount,qPer=q/amount;
 const lastPort=nPorts-1,wide=nPorts>amount*24;
 let port=0;
 for(let i=0;i<amount;i++){
  const target=step*(i+r());
  // Skip whole blocks only when their cumulative flow is strictly
  // below the sample. Equal targets still take the first matching port.
  if(wide)while(port+15<lastPort&&target>ports[port+15].flow)port+=16;
  while(target>ports[port].flow&&port<lastPort)port++;
  const o=ports[port],v=o.speed*(.971+r()*.052);
  emit(o.x,o.y,o.z,o.dx*v+(r()-.5)*.175,o.dy*v+r()*.193-.084,o.dz*v+(r()-.5)*.175,qPer,1);
 }
 a.litres-=q;a.level=a.litres/area1000;return q;
}
// The water carried by a falling building keeps that body's motion.
// It leaves with the bits of the containing shell on impact. The
// additional velocity field is paired about the tank axis.
// Opposite streams share the same sample. This keeps the centre of
// mass and the total vector momentum of the expelled payload, even
// when the tower is already tilted and rotating.
const jetPoint=spot();
export function jet(b,x,y,z,u,v,w,l,k,emit){
 if(!b){emit(x,y,z,u,v,w,l,k);return;}
 const p=world(b,x,y,z,jetPoint),r=b.r,dx=p[0]-b.x,dy=p[1]-b.y,dz=p[2]-b.z;
 const vx=b.vx+b.wy*dz-b.wz*dy+u*r[0]+v*r[3]+w*r[6];
 const vy=b.vy+b.wz*dx-b.wx*dz+u*r[1]+v*r[4]+w*r[7];
 const vz=b.vz+b.wx*dy-b.wy*dx+u*r[2]+v*r[5]+w*r[8];
 emit(p[0],p[1],p[2],vx,vy,vz,l,k);
}
export function burst(a,r,emit){
 const n=Math.min(925,Math.max(8,Math.ceil(a.litres/23)));
 const q=a.litres/(2*n),mid=a.y+a.level*.5,speed=Math.sqrt(environment.book.gravity*a.level);
 for(let i=0;i<n;i++){
  const angle=(i+.5)*2.39996323,span=Math.sqrt(r())*a.r;
  const dx=cosine(angle)*span,dz=sine(angle)*span,dy=(r()-.5)*a.level;
  const head=speed*(.52+.48*r())/a.r;
  const rise=dy*head*.31;
  jet(a.carrier,a.x+dx,mid+dy,a.z+dz,dx*head,rise,dz*head,q,2,emit);
  jet(a.carrier,a.x-dx,mid-dy,a.z-dz,-dx*head,-rise,-dz*head,q,2,emit);
 }
 a.litres=a.level=0;a.broken=true;a.carrier=null;a.ports.length=0;
}
export function valve(n,x,y,z,litres=1070){
 n.pipe={x,y,z,litres,full:litres,age:0,hit:null,open:false};
}
export function fountain(p,dt,r,emit){
 // A pressure main is isolated after a finite supply has escaped.
 // A ruptured cap and a pipe sheared at the pavement aim differently.
 if(p.full===0)return 0;
 const age=p.age,litres=p.litres,tail=p.full*.24;
 // Between the initial ramp and the last 24% the main is at full pressure.
 let v=15.47;
 if(age*15<1||litres<tail)v*=Math.max(.153,Math.min(1,age*15,Math.sqrt(litres/tail)));
 const L=Math.min(litres,dt*v*5.11);
 const j=p.hit;
 let x=0,z=0,y=1;
 if(j){
  const dx=j.x-p.x,dz=j.z-p.z,d=Math.max(.03,norm(dx,dz)),lean=Math.min(.805,d*4.1);
  x=dx/d*lean;z=dz/d*lean;y=Math.sqrt(1-x*x-z*z);
 }
 const n=3;
 for(let i=0;i<n;i++){
  const off=dt*(i+r())/n,mist=i===0?.275:.035;
  const vx=v*(x+mist*(r()-.5)+.015*sine(23*age)),vy=v*(y+(r()-.5)*.119),vz=v*(z+mist*(r()-.5)+.014*cosine(21*age));
  emit(p.x+x*.145+vx*off,p.y+y*.216+vy*off,p.z+z*.145+vz*off,vx,vy,vz,L/n,3);
 }
 p.litres-=L;p.age+=dt;
 return L;
}
