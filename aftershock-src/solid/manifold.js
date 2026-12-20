// Finite face contact for detached structural pieces. Intersect
// the two convex volumes first; when they meet at a face, clip the
// incident polygon to its actual support region. A pair of crossing
// edges contributes just the point of their common perpendicular.
import {limit} from './matter.js';
const m=new Float64Array(9),abs=new Float64Array(9);
const ca=new Float64Array(3);
const src=new Float64Array(36),dst=new Float64Array(36);
function clip(p,q,n,axis,sign,bound){
 let j=0;
 for(let i=0,prev=n-3;i<n;prev=i,i+=3){
  const u=sign*p[prev+axis]-bound,v=sign*p[i+axis]-bound;
  if((u>0)!==(v>0)){
   const f=u/(u-v);
   q[j++]=p[prev]+f*(p[i]-p[prev]);
   q[j++]=p[prev+1]+f*(p[i+1]-p[prev+1]);
   q[j++]=p[prev+2]+f*(p[i+2]-p[prev+2]);
  }
  if(v<=0){q[j++]=p[i];q[j++]=p[i+1];q[j++]=p[i+2];}
 }
 return j;
}
function face(a,b,i,sign,swap,emit,fast=false){
 const r=a.b.r,s=b.b.r,k=i*3;
 const nx=r[k]*sign,ny=r[k+1]*sign,nz=r[k+2]*sign;
 const j=(i+1)%3,l=(i+2)%3,u=3*j,v=3*l;
 const hx=a.h[j],hy=a.h[l],hz=a.h[i];
 // Select the most opposed face of the incident solid.
 let axis=0,best=-1,side=1;
 for(let t=0;t<9;t+=3){
  const c=nx*s[t]+ny*s[t+1]+nz*s[t+2];
  if(Math.abs(c)>best){best=Math.abs(c);side=c<0?1:-1;axis=t;}
 }
 const depth=b.h[axis/3]*side;
 const x=b.x-a.x+depth*s[axis],y=b.y-a.y+depth*s[axis+1],z=b.z-a.z+depth*s[axis+2];
 const w=(axis+3)%9,h=(axis+6)%9;
 for(let t=0;t<4;t++){
  const A=t===1||t===2?b.h[w/3]:-b.h[w/3],B=t<2?-b.h[h/3]:b.h[h/3];
  const dx=x+A*s[w]+B*s[h],dy=y+A*s[w+1]+B*s[h+1],dz=z+A*s[w+2]+B*s[h+2];
  src[3*t]=dx*r[u]+dy*r[u+1]+dz*r[u+2];
  src[3*t+1]=dx*r[v]+dy*r[v+1]+dz*r[v+2];
  src[3*t+2]=dx*nx+dy*ny+dz*nz;
 }
 let n=clip(src,dst,12,0,1,hx);
 n=clip(dst,src,n,0,-1,hx);
 n=clip(src,dst,n,1,1,hy);
 n=clip(dst,src,n,1,-1,hy);
 // Intersections with the supporting plane are real vertices, too.
 // At an oblique impact the incoming edge can drive the far side
 // down within one step. Keep the line of intersection to carry
 // that reaction even when both original far corners are still clear.
 if(fast){
  n=clip(src,dst,n,2,1,hz);
  for(let k=0;k<n;k+=3){
   src[k]=dst[k];src[k+1]=dst[k+1];src[k+2]=Math.min(hz,dst[k+2]);
  }
 }
 const sig=swap?1:-1;
 let first=-1,next=-1,third=-1,fourth=-1,low=hz+.0001,far=0,area=0,opposite=0;
 for(let k=0;k<n;k+=3){
  if(src[k+2]<low){low=src[k+2];first=k;}
 }
 if(first<0)return false;
 for(let k=0;k<n;k+=3){
  if(src[k+2]>hz)continue;
  const du=src[k]-src[first],dv=src[k+1]-src[first+1];
  const d=du*du+dv*dv;
  if(d>far){far=d;next=k;}
 }
 if(next>=0&&far>.0025)for(let k=0;k<n;k+=3){
  if(src[k+2]>hz)continue;
  const d=(src[k]-src[first])*(src[next+1]-src[first+1])-(src[k+1]-src[first+1])*(src[next]-src[first]);
  if(d>area){area=d;third=k;}
  if(-d>opposite){opposite=-d;fourth=k;}
 }
 // Integrate the projected overlap of the faces. A corner meeting
 // a thin lip cannot develop the capacity of the whole upper storey.
 let patch=0;
 if(a.b.stack||b.b.stack){
  const count=clip(src,dst,n,2,1,hz);
  let q=0;
  for(let i=0,j=count-3;i<count;j=i,i+=3)q+=dst[j]*dst[i+1]-dst[i]*dst[j+1];
  const points=1+(next>=0&&far>=.001?1:0)+(third>=0&&area>=.002?1:0)+(fourth>=0&&opposite>=.002?1:0);
  patch=Math.max(.008,Math.abs(q)*.5/points);
 }
 for(let t=0;t<4;t++){
  const o=t===0?first:t===1?next:t===2?third:fourth;
  if(o<0||t===1&&far<.001||t===2&&area<.002||t===3&&opposite<.002)continue;
  const U=src[o],V=src[o+1],D=src[o+2],W=.5*(hz+D);
  const x=a.x+r[u]*U+r[v]*V+nx*W,y=a.y+r[u+1]*U+r[v+1]*V+ny*W,z=a.z+r[u+2]*U+r[v+2]*V+nz*W;
  emit(swap?b.b:a.b,swap?a.b:b.b,x,y,z,sig*nx,sig*ny,sig*nz,hz-D,fast,patch,2*Math.min(hz,b.h[axis/3]));
 }
 return true;
}
function edge(a,b,i,j,sign,depth,emit,fast=false){
 const u=a.b.r,v=b.b.r,I=3*i,J=3*j;
 const k=1/Math.sqrt(Math.max(1e-12,1-m[I+j]**2));
 const nx=(u[I+1]*v[J+2]-u[I+2]*v[J+1])*sign*k,
 ny=(u[I+2]*v[J]-u[I]*v[J+2])*sign*k,nz=(u[I]*v[J+1]-u[I+1]*v[J])*sign*k;
 if(fast){
  // The very first touch may be edge against edge, but not by the
  // end of this step. Resolve the entire newly loaded area when
  // two faces have swept into each other behind that edge.
  let axis=-1,near=.923,dir=1;
  for(let t=0;t<3;t++){
   const k=3*t;
   const q=u[k]*nx+u[k+1]*ny+u[k+2]*nz;
   if(Math.abs(q)>near){near=Math.abs(q);axis=t;dir=q>0?1:-1;}
   const p=v[k]*nx+v[k+1]*ny+v[k+2]*nz;
   if(Math.abs(p)>near){near=Math.abs(p);axis=t+3;dir=p>0?1:-1;}
  }
  if(axis>=0&&(axis<3?face(a,b,axis,-dir,false,emit,true):face(b,a,axis-3,dir,true,emit,true)))return;
 }
 let x=a.x,y=a.y,z=a.z,X=b.x,Y=b.y,Z=b.z;
 for(let l=0;l<3;l++){
  const p=3*l;
  if(l!==i){
   const s=(u[p]*nx+u[p+1]*ny+u[p+2]*nz>0?-1:1)*a.h[l];
   x+=s*u[p];y+=s*u[p+1];z+=s*u[p+2];
  }
  if(l!==j){
   const s=(v[p]*nx+v[p+1]*ny+v[p+2]*nz>0?1:-1)*b.h[l];
   X+=s*v[p];Y+=s*v[p+1];Z+=s*v[p+2];
  }
 }
 const dx=X-x,dy=Y-y,dz=Z-z;
 const A=u[I]*dx+u[I+1]*dy+u[I+2]*dz,B=v[J]*dx+v[J+1]*dy+v[J+2]*dz,C=m[I+j];
 const t=limit((A-C*B)*k*k,-a.h[i],a.h[i]),f=limit(C*t-B,-b.h[j],b.h[j]);
 emit(a.b,b.b,.5*(x+t*u[I]+X+f*v[J]),.5*(y+t*u[I+1]+Y+f*v[J+1]),.5*(z+t*u[I+2]+Z+f*v[J+2]),nx,ny,nz,depth,fast,Math.min(.082,.009+depth*.315),2*Math.min(a.h[(i+1)%3],a.h[(i+2)%3],b.h[(j+1)%3],b.h[(j+2)%3]));
}
export function intersection(a,b,emit){
 const u=a.b.r,v=b.b.r,h=a.h,H=b.h;
 const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z;
 // Floor plates usually separate along local Y. Reject there first,
 // but rank all surviving axes in X,Y,Z order to preserve edge ties.
 const p1=u[3]*x+u[4]*y+u[5]*z;
 const r3=u[3]*v[0]+u[4]*v[1]+u[5]*v[2],a3=Math.abs(r3),
  r4=u[3]*v[3]+u[4]*v[4]+u[5]*v[5],a4=Math.abs(r4),
  r5=u[3]*v[6]+u[4]*v[7]+u[5]*v[8],a5=Math.abs(r5);
 const d1=h[1]+a3*H[0]+a4*H[1]+a5*H[2]-Math.abs(p1);if(d1<=0)return;
 const p0=u[0]*x+u[1]*y+u[2]*z;
 const r0=u[0]*v[0]+u[1]*v[1]+u[2]*v[2],a0=Math.abs(r0),
  r1=u[0]*v[3]+u[1]*v[4]+u[2]*v[5],a1=Math.abs(r1),
  r2=u[0]*v[6]+u[1]*v[7]+u[2]*v[8],a2=Math.abs(r2);
 const d0=h[0]+a0*H[0]+a1*H[1]+a2*H[2]-Math.abs(p0);if(d0<=0)return;
 const p2=u[6]*x+u[7]*y+u[8]*z;
 const r6=u[6]*v[0]+u[7]*v[1]+u[8]*v[2],a6=Math.abs(r6),
  r7=u[6]*v[3]+u[7]*v[4]+u[8]*v[5],a7=Math.abs(r7),
  r8=u[6]*v[6]+u[7]*v[7]+u[8]*v[8],a8=Math.abs(r8);
 const d2=h[2]+a6*H[0]+a7*H[1]+a8*H[2]-Math.abs(p2);if(d2<=0)return;
 const p3=x*v[0]+y*v[1]+z*v[2];
 const d3=H[0]+a0*h[0]+a3*h[1]+a6*h[2]-Math.abs(p3);if(d3<=0)return;
 const p4=x*v[3]+y*v[4]+z*v[5];
 const d4=H[1]+a1*h[0]+a4*h[1]+a7*h[2]-Math.abs(p4);if(d4<=0)return;
 const p5=x*v[6]+y*v[7]+z*v[8];
 const d5=H[2]+a2*h[0]+a5*h[1]+a8*h[2]-Math.abs(p5);if(d5<=0)return;
 let min=d0,key=0,sign=p0<0?-1:1;
 if(d1<min){min=d1;key=1;sign=p1<0?-1:1;}
 if(d2<min){min=d2;key=2;sign=p2<0?-1:1;}
 if(d3<min-.0005){min=d3;key=3;sign=p3<0?-1:1;}
 if(d4<min-.0005){min=d4;key=4;sign=p4<0?-1:1;}
 if(d5<min-.0005){min=d5;key=5;sign=p5<0?-1:1;}
 ca[0]=p0;m[0]=r0;abs[0]=a0;m[1]=r1;abs[1]=a1;m[2]=r2;abs[2]=a2;
 ca[1]=p1;m[3]=r3;abs[3]=a3;m[4]=r4;abs[4]=a4;m[5]=r5;abs[5]=a5;
 ca[2]=p2;m[6]=r6;abs[6]=a6;m[7]=r7;abs[7]=a7;m[8]=r8;abs[8]=a8;
 for(let i=0;i<3;i++){
  const l=(i+1)%3,k=(i+2)%3;
  for(let j=0;j<3;j++){
   const n=3*i+j,w=1-m[n]*m[n];
   if(w<1e-9)continue;
   const r=(j+1)%3,s=(j+2)%3;
   const t=ca[k]*m[3*l+j]-ca[l]*m[3*k+j];
   const d=h[l]*abs[3*k+j]+h[k]*abs[3*l+j]+H[r]*abs[3*i+s]+H[s]*abs[3*i+r]-Math.abs(t);
   if(d<=0)return;
   if(d*d<min*min*w*.96){
    const f=d/Math.sqrt(w);
    if(f<min-.002){min=f;key=n+6;sign=t<0?-1:1;}
   }
  }
 }
 if(key<3)face(a,b,key,-sign,false,emit);
 else if(key<6)face(b,a,key-3,sign,true,emit);
 else edge(a,b,(key-6)/3|0,key%3,sign,min,emit);
}
// Continuous separating-axis test. Intersect the time intervals of
// the six faces and nine edge axes. The last interval entered gives
// the impact normal even if a thin sheet has completely crossed its
// partner. Use the two actual centres and the terminal tangent frame.
let first=0,last=0,axis=0,side=0,travel=0;
function interval(k,start,end,radius,unit){
 const v=end-start;
 if(Math.abs(v)<1e-10)return Math.abs(start)<radius;
 const near=(v<0?radius:-radius),t=(near-start)/v,u=(-near-start)/v;
 if(t>first){
  // A face and the cross product of two almost parallel edges
  // often enter in the same instant. Keep the face's support area
  // in preference to its single, numerically indistinct edge.
  if(axis<0||t>first+(k>=6?.004:.00001)){
   axis=k;side=v<0?1:-1;travel=(radius-side*end)*unit;
  }
  first=t;
 }
 if(u<last)last=u;
 return first<=last;
}
const startA=new Float64Array(3);
function meet(a,b,emit){
 if(!a.fast&&!b.fast){intersection(a,b,emit);return;}
 const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z;
 const X=a.ox-b.ox,Y=a.oy-b.oy,Z=a.oz-b.oz;
 const h=a.h,H=b.h;
 const fast=Math.max(Math.abs(x-X),Math.abs(y-Y),Math.abs(z-Z));
 if(fast<.39*(Math.min(h[0],h[1],h[2])+Math.min(H[0],H[1],H[2]))){
  intersection(a,b,emit);return;
 }
 const u=a.b.r,v=b.b.r;
 first=-1e5;last=1;axis=-1;
 for(let i=0;i<3;i++){
  const j=3*i,l=u[j],p=u[j+1],q=u[j+2];
  const t=ca[i]=l*x+p*y+q*z,o=startA[i]=l*X+p*Y+q*Z;
  abs[j]=Math.abs(m[j]=l*v[0]+p*v[1]+q*v[2]);
  abs[j+1]=Math.abs(m[j+1]=l*v[3]+p*v[4]+q*v[5]);
  abs[j+2]=Math.abs(m[j+2]=l*v[6]+p*v[7]+q*v[8]);
  const d=h[i]+abs[j]*H[0]+abs[j+1]*H[1]+abs[j+2]*H[2];
  if(!interval(i,o,t,d,1))return;
 }
 for(let i=0;i<3;i++){
  const j=3*i,t=x*v[j]+y*v[j+1]+z*v[j+2],o=X*v[j]+Y*v[j+1]+Z*v[j+2];
  const d=H[i]+abs[i]*h[0]+abs[i+3]*h[1]+abs[i+6]*h[2];
  if(!interval(i+3,o,t,d,1))return;
 }
 for(let i=0;i<3;i++){
  const l=(i+1)%3,k=(i+2)%3;
  for(let j=0;j<3;j++){
   const n=3*i+j,w=1-m[n]*m[n];
   if(w<1e-8)continue;
   const r=(j+1)%3,s=(j+2)%3;
   const t=ca[k]*m[3*l+j]-ca[l]*m[3*k+j];
   const o=startA[k]*m[3*l+j]-startA[l]*m[3*k+j];
   const d=h[l]*abs[3*k+j]+h[k]*abs[3*l+j]+H[r]*abs[3*i+s]+H[s]*abs[3*i+r];
   if(!interval(n+6,o,t,d,1/Math.sqrt(w)))return;
  }
 }
 if(last<=0)return;
 if(axis>=6&&first<-.017){
  const i=(axis-6)/3|0,j=axis%3,k=3*i,l=3*j;
  const nx=u[k+1]*v[l+2]-u[k+2]*v[l+1],ny=u[k+2]*v[l]-u[k]*v[l+2],nz=u[k]*v[l+1]-u[k+1]*v[l];
  const from=side*(X*nx+Y*ny+Z*nz),to=side*(x*nx+y*ny+z*nz);
  if(from>0&&to<from*.79){
   edge(a,b,i,j,side,travel,emit,true);return;
  }
 }
 if(first<-.017||axis<0){
  if(axis>=0&&axis<6){
   const i=axis<3?axis:axis-3,k=3*i;
   const r=axis<3?u:v;
   const from=X*r[k]+Y*r[k+1]+Z*r[k+2],to=x*r[k]+y*r[k+1]+z*r[k+2];
   if(side*from>0&&side*to<side*from*.79){
    if(axis<3)face(a,b,i,-side,false,emit,true);
    else face(b,a,i,side,true,emit,true);
    return;
   }
  }
  intersection(a,b,emit);return;
 }
 if(axis<3)face(a,b,axis,-side,false,emit,true);
 else if(axis<6)face(b,a,axis-3,side,true,emit,true);
 else edge(a,b,(axis-6)/3|0,axis%3,side,travel,emit,true);
}

// The sweep is in X order. Within each word, prefix and suffix
// masks for the two other coordinates give the only solids that
// could overlap the interval on both axes. Quantisation only admits
// extra candidates. The subsequent test uses the exact extents.
let ranges=new Int32Array(8192),cells=new Int32Array(1024);
// Counting sort in coarse strips, then compare exact double bounds
// within each strip. A body translates through a strip continuously.
// A tie has the same ordering as in the incoming list, including after
// one of its neighbours has split and reused a contact slot.
const bucket=new Int32Array(32768);
let strip=new Uint16Array(4096);
const scratch=[];
export function order(solids,n){
 if(n<96){solids.sort((a,b)=>a.x0-b.x0);return;}
 if(n>strip.length)strip=new Uint16Array(n*2);
 let first=32767,last=0;
 for(let i=0;i<n;i++){
  // Use the same integer key in both passes, even on a damaged pose.
  const k=Math.min(32767,Math.max(0,Math.floor(solids[i].x0*32)+16384))|0;
  if(k<first)first=k;if(k>last)last=k;
  strip[i]=k;bucket[k]++;
 }
 for(let k=first,at=0;k<=last;k++){const m=bucket[k];bucket[k]=at;at+=m;}
 for(let i=0;i<n;i++)scratch[bucket[strip[i]]++]=solids[i];
 bucket.fill(0,first,last+1);
 for(let i=0;i<n;i++){
  const a=scratch[i],x=a.x0;let j=i;
  while(j&&solids[j-1].x0>x){solids[j]=solids[j-1];j--;}
  solids[j]=a;
  scratch[i]=null;
 }
}
export function mounted(a,b){
 for(let i=0;i<a.fixings.length;i++){const j=a.fixings[i];if(!j.broken&&j.b===b)return true;}
 return false;
}
// Contact impulses can wake a body midway through this ordered sweep.
// Make every piece of the body eligible for subsequent pairs immediately.
function activate(body,bits,live){
 for(const q of body.parts){const i=q.rank;if(i>=0)bits[live+(i>>>5)]|=1<<(i&31);}
}
// A pair already held by a joint or foot uses its own contact law.
function attached(a,b){
 const A=a.b,B=b.b;
 if(A.stack||B.stack){
  const l=A.part,r=B.part;
  if(l&&r&&l.group===r.group&&l.root===r.root)return true;
  if(l&&b.cap?.activeSeat===l.group||r&&a.cap?.activeSeat===r.group)return true;
 }
 if(A.fixings&&mounted(A,B)||B.fixings&&mounted(B,A))return true;
 return false;
}
// The identity of the array is stable only while the same bodies and
// parts are present in the same insertion order. Retiring it drops the
// whole cache. Keep any recently moving or disturbed body in the sweep,
// even if it is asleep at the beginning of this pass.
const held=new WeakMap();
function sparse(solids,emit,n,source){
 let c=held.get(source);
 if(!c){
  let awake=0;
  for(let i=0;i<n;i++)if(!source[i].b.sleep&&++awake>68)return 0;
  const bodies=[];
  for(let i=0;i<n;i++)if(!i||source[i-1].b!==source[i].b)bodies.push(source[i].b);
  c={bodies,pose:[],hot:new Set(),ordered:[],moving:[],cold:[],blocks:[],keys:new Uint32Array(n*4),redo:true};held.set(source,c);
 }
 const {ordered,cold,blocks,moving,keys,hot,bodies,pose}=c;
 let redo=c.redo,awake=0;
 for(let i=0;i<bodies.length;i++){
  const a=bodies[i];
  if(!a.sleep)awake+=a.parts.length;
  if((!a.sleep||pose.length&&a.volumePose!==pose[i])&&!hot.has(a)){hot.add(a);redo=true;}
 }
 if(!awake)return -1;
 if(awake>68){held.delete(source);return 0;}
 if(redo){
  moving.length=0;c.redo=false;
  for(let j=0;j<bodies.length;j++)pose[j]=bodies[j].volumePose;
  cold.length=blocks.length=0;
  for(let i=0;i<n;i++)ordered[i]=source[i];
  order(ordered,n);
  // Bounding boxes for groups of sixteen stationary parts in X order.
  let g=null;
  for(let i=0;i<n;i++){
   const a=ordered[i];
   if(hot.has(a.b)){moving.push({q:a,pad:[],near:[]});continue;}
   if(!(cold.length&15)){
    g={i:cold.length,x0:a.x0,x1:a.x1,y0:a.y0,y1:a.y1,z0:a.z0,z1:a.z1};
    blocks.push(g);
   }
   cold.push(a);
   g.x1=Math.max(g.x1,a.x1);g.y0=Math.min(g.y0,a.y0);g.y1=Math.max(g.y1,a.y1);
   g.z0=Math.min(g.z0,a.z0);g.z1=Math.max(g.z1,a.z1);
  }
  if(moving.length>124||hot.size>90){held.delete(source);return 0;}
 }else for(let i=1;i<n;i++){
  // A tie still follows the original body and part insertion order.
  const a=ordered[i];let j=i;
  while(j){
   const b=ordered[j-1];
   if(b.x0<a.x0||b.x0===a.x0&&(b.b.entry<a.b.entry||a.b===b.b&&b.slot<a.slot))break;
   ordered[j--]=b;
  }
  ordered[j]=a;
 }
 for(let i=0;i<n;i++){const a=ordered[i];solids[i]=a;a.rank=i;}
 let count=0,storage=0;
 for(let u=0;u<moving.length;u++){
  const {q:a,pad,near}=moving[u],r=a.rank;
  if(!pad.length||a.x0<pad[0]||a.x1>pad[1]||a.y0<pad[2]||a.y1>pad[3]||a.z0<pad[4]||a.z1>pad[5]){
   // The margin only controls how often we rebuild a neighbour list.
   // Use the actual swept bounds for the tests below.
   const m=.18;
   const x=pad[0]=a.x0-m,X=pad[1]=a.x1+m,y=pad[2]=a.y0-m,Y=pad[3]=a.y1+m,z=pad[4]=a.z0-m,Z=pad[5]=a.z1+m;
   near.length=0;
   for(let j=0;j<blocks.length;j++){
    const g=blocks[j];
    if(g.x0>=X)break;
    if(g.x1<=x||g.y0>=Y||g.y1<=y||g.z0>=Z||g.z1<=z)continue;
    for(let i=g.i,last=Math.min(cold.length,g.i+16);i<last;i++){
     const b=cold[i];if(b.x0>=X)break;
     if(b.x1>x&&b.y0<Y&&b.y1>y&&b.z0<Z&&b.z1>z)near.push(b);
    }
   }
  }
  storage+=near.length;
  if(storage>8*n){held.delete(source);return 0;}
  for(let k=0;k<near.length;k++){
   const b=near[k],s=b.rank;
   if(a.x1<=b.x0||a.x0>=b.x1||a.y1<=b.y0||a.y0>=b.y1||a.z1<=b.z0||a.z0>=b.z1)continue;
   if(count>=keys.length)return 0;
   keys[count++]=r<s?r*n+s:s*n+r;
  }
  for(let j=u+1;j<moving.length;j++){
   const b=moving[j].q,s=b.rank;
   if(a.b===b.b||a.x1<=b.x0||a.x0>=b.x1||a.y1<=b.y0||a.y0>=b.y1||a.z1<=b.z0||a.z0>=b.z1)continue;
   if(count>=keys.length)return 0;
   keys[count++]=r<s?r*n+s:s*n+r;
  }
 }
 // Recover the same (first rank, second rank) order as the dense
 // sweep. A newly awakened static body adds candidates immediately.
 // Continue the dense sweep just after that pair, never replaying it.
 keys.subarray(0,count).sort();
 for(let k=0;k<count;k++){
  const key=keys[k],i=key/n|0,j=key-i*n,a=solids[i],b=solids[j],A=a.b,B=b.b;
  if(A.sleep&&B.sleep)continue;
  if(attached(a,b))continue;
  if(A.sleep){meet(b,a,emit);if(!A.sleep&&!hot.has(A)){hot.add(A);c.redo=true;return key;}}
  else if(B.sleep){meet(a,b,emit);if(!B.sleep&&!hot.has(B)){hot.add(B);c.redo=true;return key;}}
  else if(a.fast||b.fast)meet(a,b,emit);else intersection(a,b,emit);
 }
 return -1;
}
const floors=new Float64Array(4*64);
// Internal contacts of one connected frame are resolved by its
// joints. At each height, bound all other solids, including sleeping
// pieces and the full swept extent. Frame faces outside that envelope
// cannot form any contact in this pass. Retain their original order
// wherever another piece could actually reach them.
function exposed(solids){
 const n=solids.length;
 if(n<256)return solids;
 const b=solids[n>>>2].b,p=b.stack&&b.part;
 if(!p||!p.root)return solids;
 const root=p.root,group=p.group;
 let low=Infinity,high=-Infinity,links=0;
 floors.fill(Infinity);
 for(let i=0;i<n;i++){
  const a=solids[i],B=a.b;
  if(B.stack&&B.part?.root===root&&B.part.group===group){links++;continue;}
  if(a.y0<low)low=a.y0;if(a.y1>high)high=a.y1;
  const lo=Math.floor(a.y0*.5),hi=Math.min(lo+63,Math.floor(a.y1*.5));
  for(let j=lo;j<=hi;j++){
   const k=(j&63)*4;
   floors[k]=Math.min(floors[k],a.x0);floors[k+1]=Math.min(floors[k+1],-a.x1);
   floors[k+2]=Math.min(floors[k+2],a.z0);floors[k+3]=Math.min(floors[k+3],-a.z1);
  }
 }
 if(links*4<n)return solids;
 const out=[];
 outer:for(let i=0;i<n;i++){
  const a=solids[i],B=a.b;
  if(!B.stack||B.part?.root!==root||B.part.group!==group){out.push(a);continue;}
  if(a.y0<high&&a.y1>low){
   const lo=Math.floor(a.y0*.5),hi=Math.min(lo+63,Math.floor(a.y1*.5));
   for(let j=lo;j<=hi;j++){
    const k=(j&63)*4;
    if(a.x1>floors[k]&&a.x0< -floors[k+1]&&a.z1>floors[k+2]&&a.z0< -floors[k+3]){
     out.push(a);continue outer;
    }
   }
  }
  a.rank=-1;
 }
 return out;
}
export function manifold(solids,emit,source=null){
 if(!source)solids=exposed(solids);
 const n=solids.length;
 if(n<2)return;
 const lastPair=source&&n>=256&&n<65536?sparse(solids,emit,n,source):0;
 if(lastPair<0)return;
 const firstRow=lastPair/n|0;
 let bottom=Infinity,top=-Infinity,startZ=Infinity,endZ=-Infinity,awake=0;
 for(let i=0;i<n;i++){
  const a=solids[i];
  if(!a.b.sleep)awake++;
  bottom=Math.min(bottom,a.y0);top=Math.max(top,a.y1);
  startZ=Math.min(startZ,a.z0);endZ=Math.max(endZ,a.z1);
 }
 if(!awake)return;
 order(solids,n);
 // Fit 112 Y bins and 144 Z bins to the current scene. Each axis
 // has a lower table and a reversed upper table, both scanned forwards.
 // The last row contains one live bit per solid in sweep order.
 const widthY=112/Math.max(.001,top-bottom),widthZ=144/Math.max(.001,endZ-startZ);
 const words=(n+31)>>>5,size=words*513;
 if(size>ranges.length)ranges=new Int32Array(size*2);else ranges.fill(0,0,size);
 if(n*4>cells.length)cells=new Int32Array(n*8);
 const bits=ranges,pos=cells,live=words*512;
 for(let i=0;i<n;i++){
  const a=solids[i],word=i>>>5,mask=1<<(i&31);
  const k=i<<2;
  const y=Math.min(111,(a.y0-bottom)*widthY|0),Y=Math.min(111,(a.y1-bottom)*widthY|0);
  const z=Math.min(143,(a.z0-startZ)*widthZ|0),Z=Math.min(143,(a.z1-startZ)*widthZ|0);
  bits[word+y*words]|=mask;bits[word+(223-Y)*words]|=mask;
  bits[word+(z+224)*words]|=mask;bits[word+(511-Z)*words]|=mask;
  pos[k]=Y*words;pos[k+1]=(223-y)*words;pos[k+2]=(Z+224)*words;pos[k+3]=(511-z)*words;
  if(!a.b.sleep)bits[live+word]|=mask;else a.rank=i;
 }
 for(let i=words;i<112*words;i++)bits[i]|=bits[i-words];
 for(let i=113*words;i<224*words;i++)bits[i]|=bits[i-words];
 for(let i=225*words;i<368*words;i++)bits[i]|=bits[i-words];
 for(let i=369*words;i<live;i++)bits[i]|=bits[i-words];
 for(let i=firstRow;i<n;i++){
  const a=solids[i],k=i<<2,y=pos[k],Y=pos[k+1],z=pos[k+2],Z=pos[k+3];
  const start=lastPair&&i===firstRow?lastPair-i*n+1:i+1,A=a.b,x1=a.x1,y0=a.y0,y1=a.y1,z0=a.z0,z1=a.z1;let moving=A.sleep?0:-1,gate=-1<<(start&31);
  sweep:for(let w=start>>>5;w<words;w++){
   if(solids[32*w].x0>=x1)break;
   const set=gate&bits[w+y]&bits[w+Y]&bits[w+z]&bits[w+Z];let f=set&(moving|bits[live+w]);gate=-1;
   while(f){
    const j=32*w+31-Math.clz32(f&-f),b=solids[j];f&=f-1;
    if(b.x0>=x1)break sweep;
    const B=b.b;
    if(A===B||b.y1<=y0||b.y0>=y1||b.z1<=z0||b.z0>=z1)continue;
    if(attached(a,b))continue;
    if(!moving){
     meet(b,a,emit);
     if(!A.sleep){
      activate(A,bits,live);moving=-1;
      // This solid may now strike sleeping neighbours. Resume after j.
      f=set&(-2<<(j&31));
     }
    }else if(B.sleep){
     meet(a,b,emit);if(!B.sleep)activate(B,bits,live);
    }else if(a.fast||b.fast)meet(a,b,emit);else intersection(a,b,emit);
   }
  }
 }
}
