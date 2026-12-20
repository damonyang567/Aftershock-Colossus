import {pen,gauges,stock} from '../solid/kit.js';
import {raised} from '../solid/signmaker.js';
import {yAt,club} from './plan.js';

// A hotel can turn its lobby towards the water while keeping the same
// flight, glazing, bearings and art positions in its own coordinate system.
export function floorPen(f,i,side=0){
 return pen(f.x,yAt(i),f.z,(f.side+side)%4);
}
export function relative(f,x,z){
 return f.side===1?[f.x+z,f.z-x]:[f.x-z,f.z+x];
}
export const bay=x=>x< -2.55?0:x>2.55?2:1;
export const doorway=(f,i)=>f.style==='sail'&&i===club;
export function fit(s,f,d,i,kind,tag='',slot=1,cut=false){
 const raw=gauges(d.take(),kind);
 if(!raw.length)return;
 // The wood and plaster have their full section. Anodised covers, bulbs,
 // rolled brass and hollow fittings keep the mass of the folded sheet.
 for(const a of raw){
  const m=a[6];
  if((m===54||m===55||m===29||m===24||m===11)&&kind!=='post'&&a[8]==null)a[8]=.11;
  if((m===52||m===18||m===50||m===53)&&a[8]==null)a[8]=.055;
 }
 return s.add(kind,cut?stock(raw):raw,f,i,{tag,bay:slot});
}
// Radiused corners of the projecting brows, polished bars and tables.
// Shared endpoints partition the profile, so two faces never share pixels.
export function bullnose(d,x,y,z,w,h,b,r,m,steps=7){
 const a=w*.5,c=b*.5;
 if(r>c)r=c;
 d(x-a,y,z-c+r,x+a,y+h,z+c-r,m);
 for(let j=0;j<steps;j++){
  const near=j*r/steps,far=(j+1)*r/steps;
  const k=a-r+Math.sqrt(r*r-((near+far)*.5)**2);
  d(x-k,y,z+c-r+near,x+k,y+h,z+c-r+far,m);
  d(x-k,y,z-c+r-far,x+k,y+h,z-c+r-near,m);
 }
}
export function type(d,text,x,y,z,h,m,spacing=.12){
 const strokes=raised(d,text,x,y,z,h,spacing);
 for(const g of strokes)for(const a of g.stock){a[6]=m;a[8]=.085;}
}
export function pot(d,x,y,z,size=1){
 const w=size*.21;
 d(x-w,y,z-w,x+w,y+.41*size,z+w,34);
 d(x-w-.025,y+.41*size,z-w-.025,x+w+.025,y+.465*size,z+w+.025,55);
 d(x-.022,y+.465*size,z-.022,x+.022,y+size,z+.022,8);
 for(let i=0;i<6;i++){
  const a=i*2.4,X=Math.cos(a)*w,Z=Math.sin(a)*w,h=size*(.74+.097*i);
  d(x+X-w*.63,y+h-.17*size,z+Z-w*.66,x+X+w*.63,y+h+.22*size,z+Z+w*.66,i%2?42:14);
 }
}
export function luminaire(d,x,y,z,drop=.45,r=.19){
 d(x-.018,y-drop,z-.018,x+.018,y,z+.018,55);
 d(x-.07,y-drop-.05,z-.07,x+.07,y-drop,z+.07,55);
 for(let i=0;i<5;i++){
  const a=r*Math.sqrt(1-((i-2)/2.6)**2);
  d(x-a,y-drop-.05-r*(i+1)*.4,z-a,x+a,y-drop-.05-r*i*.4,z+a,18);
 }
}
export function screen(d,x,y,z,w,h){
 d(x-w/2,y,z-.065,x+w/2,y+h,z,56);
 d(x-w/2+.04,y+.04,z,x+w/2-.04,y+h-.04,z+.013,33);
 d(x+w/2-.08,y+.013,z,x+w/2-.04,y+.025,z+.0125,53);
}

// A hull is built from transverse stations. Run a fair curve through
// the same profiles for the unbroken laminate. The collision, weight,
// shadow, blast and cutting pass all continue to use the yard's stock.
// Each face uses the outward normals of its two ends, including the
// slight upward turn on a polished rail and the fall to the waterline.
export function marineLoft(stations,profile,deck,bottom,backCap=Infinity,foreCap=Infinity){
 const points=[],faces=[];
 function put(x,y,z,nx,ny,nz){
  const k=127/Math.hypot(nx,ny,nz);
  return points.push([x,y,z,Math.round(nx*k),Math.round(ny*k),Math.round(nz*k)])-1;
 }
 let prev=null;
 for(let j=0;j<stations.length;j++){
  const z=stations[j],p=profile(z),back=profile(z-.001),fore=profile(z+.001);
  const last=p.length-1,end=j===0?backCap:j===stations.length-1?foreCap:-1,sign=j===0?-1:1;
  const row=[];
  let left,right;
  for(let i=0;i<=last;i++){
   const [r,h]=p[i],a=p[Math.max(0,i-1)],b=p[Math.min(last,i+1)];
   // A shared tangent through both neighbouring courses smooths
   // the bronze shoulder without a second copy of every station.
   const u=b[1]-a[1],v=a[0]-b[0];
   const w=500*(u*(back[i][0]-fore[i][0])+v*(back[i][1]-fore[i][1]));
   const l=put(-r,h,z,-u,v,w),q=put(r,h,z,u,v,w);
   row.push(l,q);
   if(i&&prev){
    const k=2*i,m=a[2];
    faces.push([prev[k-1],prev[k+1],q,row[k-1],m],[row[k-2],l,prev[k],prev[k-2],m]);
   }
   if(i<=end){
    const L=put(-r,h,z,0,0,sign),R=put(r,h,z,0,0,sign);
    if(i)faces.push(sign>0?[left,right,R,L,a[2]]:[L,R,right,left,a[2]]);
    left=L;right=R;
   }
  }
  for(const i of [0,last]){
   const [r,h]=p[i],up=i?1:-1,k=row.length,o=(back[i][1]-fore[i][1])*500*up;
   // The edge of a teak deck or soffit curves into the lip. Both ends
   // already carry the camber, so the top gets them without a seam.
   const camber=i?deck===9:bottom===9;
   const l=camber?row[2*i]:put(-r,h,z,0,up,o),a=camber?row[2*i+1]:put(r,h,z,0,up,o);
   if(prev)faces.push(i?[prev[k+1],prev[k],l,a,deck]:[prev[k],prev[k+1],a,l,bottom]);
   row.push(l,a);
  }
  prev=row;
 }
 return {points,faces};
}


// A sailmaker's cut through a folded sheet. Both faces follow the
// same tangent. Sew the perimeter, leaving the swallowtail open.
export function bunting(stations,fold,paint){
 const points=[],faces=[],edges=new Map(),stride=stations.length*8;
 let prev;
 for(let i=0;i<stations.length;i++){
  const t=stations[i],{x,y,z,bands}=fold(t),row=[];
  const a=fold(t-.001),b=fold(t+.001),dx=b.x-a.x,dz=b.z-a.z,k=127/Math.hypot(dx,dz);
  for(const h of bands){
   const j=points.length;
   for(const sign of [1,-1])points.push([x+.008*sign,y+h,z,Math.round(-sign*dz*k),0,Math.round(sign*dx*k)]);
   row.push(j);
  }
  if(prev)for(let j=1;j<row.length;j++){
   const m=paint(stations[i-1],j-1);if(!m)continue;
   const l=prev[j-1],r=row[j-1],u=row[j],v=prev[j];
   faces.push([l,r,u,v,m],[v+1,u+1,r+1,l+1,m]);
   for(const [p,q] of [[l,r],[r,u],[u,v],[v,l]]){
    if(!edges.delete(q*stride+p))edges.set(p*stride+q,[p,q,m]);
   }
  }
  prev=row;
 }
 // Turn the two faces just over the folded edge. Sharing the hem
 // keeps the tips thin, even where the two tails separate.
 for(let pass=0;pass<3;pass++)for(const [p,q,m] of edges.values()){
  const a=points[p],b=points[q],u=b[1]-a[1],v=b[2]-a[2],k=1/Math.hypot(u,v);
  const y=v*k,z=-u*k;
  for(const i of [p,p+1,q+1,q]){
   const w=points[i],t=Math.max(0,16-y*w[4]-z*w[5]);
   w[4]+=t*y;w[5]+=t*z;
  }
  if(!pass)faces.push([p,p+1,q+1,q,m]);
 }
 for(const w of points){
  const k=127/Math.hypot(w[3],w[4],w[5]);
  for(let j=3;j<6;j++)w[j]=Math.round(k*w[j]);
 }
 return {points,faces};
}

// A round hawser, bent stainless railing or varnished handhold.
// The guide is the axis across the bend, so even the returns of the
// swim ladders keep a full round cross-section. No frame updates.
export function rail(path,r,paint,n=6,guide=0,square=false){
 const points=[],faces=[];
 const caps=[];
 for(let i=0;i<path.length;i++){
  const [x,y,z]=path[i],a=path[i?i-1:0],b=path[Math.min(i+1,path.length-1)];
  let u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
  const h=Math.hypot(u,v,w);u/=h;v/=h;w/=h;
  const inv=1/(guide?Math.hypot(u,v):Math.hypot(v,w));
  const A=guide?-v*inv:0,B=guide?u*inv:-w*inv,C=guide?0:v*inv;
  const D=v*C-w*B,E=w*A-u*C,F=u*B-v*A;
  for(let j=0;j<n;j++){
   const p=(j+(square?.5:0))*2*Math.PI/n,c=Math.cos(p),s=Math.sin(p);
   const l=c*A+s*D,t=c*B+s*E,d=c*C+s*F;
   const radius=square?r*Math.SQRT2:r;
   points.push([x+radius*l,y+radius*t,z+radius*d,Math.round(l*127),Math.round(t*127),Math.round(d*127)]);
   if(i){
    const o=i*n,k=(j+1)%n;
    faces.push([o-n+j,o-n+k,o+k,o+j,path[i-1][3]??paint]);
   }
  }
  if(!i||i===path.length-1)caps.push([i*n,u,v,w]);
 }
 for(const [start,u,v,w] of caps){
  const k=start?19:-19,ring=[];
  for(let i=0;i<n;i++){
   const j=start+i,p=points[j];
   p[3]=Math.round(p[3]*.988+k*u);p[4]=Math.round(p[4]*.988+k*v);p[5]=Math.round(p[5]*.988+k*w);
   ring.push(j);
  }
  if(!start)ring.reverse();
  for(let a=1;a<n-2;a+=2)faces.push([ring[0],ring[a],ring[a+1],ring[a+2],paint]);
 }
 return {points,faces};
}
