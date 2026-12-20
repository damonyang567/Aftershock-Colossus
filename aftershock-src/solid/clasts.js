// Geometry for the fine end of a break. Each particle carries material,
// position, momentum and an aggregate volume. It can represent several
// close fragments. Keep the same facets, tips and grain through a bounce,
// replay, reflection and shadow pass. Distances are in particle diameters.
import {sequence} from './matter.js';

// Convex envelope of 4-9 distinct points on a stretched sphere. The
// small point count makes testing all planes cheaper than a hull library.
function hull(vertices,tri){
 const p=vertices;
 for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++)for(let k=j+1;k<p.length;k++){
  const a=p[i],b=p[j],c=p[k];
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
  const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x;
  let lo=false,hi=false;
  for(let q=0;q<p.length;q++){
   if(q===i||q===j||q===k)continue;
   const t=p[q],d=(t[0]-a[0])*nx+(t[1]-a[1])*ny+(t[2]-a[2])*nz;
   if(d<0)lo=true;else hi=true;
   if(lo&&hi)break;
  }
  if(!lo||!hi)tri(a,lo?b:c,lo?c:b);
 }
}
// A debris record keeps a stable shape while it rolls. Each material
// has its own section and 64 variations. Fourteen triangles per piece
// include the torn end or fold rather than a cloud of identical chips.
const vertices=42,kinds=10;
export function atlas(){
 const shapes=clasts(),out=new Float32Array(64*4+shapes.length);
 out.set(shapes,64*4);
 for(let m=0;m<64;m++){
  let kind=0,lift=.43,cap=.695,width=1;
  if(m===2||m===3||m===16||m===44)kind=1;
  else if(m===7||m===25||m===26){kind=2;cap=.171;}
  else if(m===8||m===9||m===15||m===40||m===41){kind=3;lift=.185;cap=.435;}
  else if(m===11||m===24||m===29||m===30||m===36||m===54||m===55){kind=4;lift=.185;cap=.435;}
  else if(m===10||m===47){kind=5;lift=.071;cap=.19;width=.86;}
  else if(m===14||m===42||m===58){kind=6;lift=.051;cap=.29;}
  else if(m===39||m===46||m===48||m===57||m===60){kind=7;lift=.094;cap=.34;width=.91;}
  else if(m===13||m===4||m===12||m===27||m===43||m===45||m===49||m===61)kind=8;
  else if(m===20||m===21||m===28||m===51)kind=9;
  out.set([kind,lift,cap,width],m*4);
 }
 return out;
}
export function clasts(){
 const r=sequence(84351),data=new Float32Array(kinds*64*vertices*4);
 let p=0;
 // Store the best projection plane with each facet. This choice is
 // fixed through rotation, close-up views and low precision far away.
 function tri(a,b,c,t){
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
  const ax=Math.abs(v*z-w*y),ay=Math.abs(w*x-u*z),az=Math.abs(u*y-v*x);
  const side=ay>=Math.max(ax,az)?2:az>ax?1:0;
  for(const x of [a,b,c]){
   data[p++]=x[0];data[p++]=x[1];data[p++]=x[2];data[p++]=side*4+t;
  }
 }
 // Fracture a stone through a skewed, nine-point shell. Every point
 // lies on an ellipsoid, so the hull stays closed. Three coplanar
 // bottom tips rest on the ground even when the main face is tilted.
 function rock(kind,t){
  const points=[],brick=kind===2;
  const x=.455+.348*r(),h=brick?.44+.28*r():.438+.649*r();
  const z=(.22+.37*r())*(kind===1?.78:1);
  const slope=(r()-.5)*.87,tilt=(r()-.5)*.5,cut=.56+.29*r();
  for(let face=0;face<3;face++){
   const phase=r()*6.283185307;
   const sides=face===0?3:face===1?4:2;
   for(let a=0;a<sides;a++){
    const angle=phase+(a+r()*.44)*6.283185307/sides;
    const y=face===0?-cut:face===1?r()*.62-.32:.59+.355*r();
    const extent=Math.sqrt(1-y*y);
    points.push([x*(Math.cos(angle)*extent+slope*y),h*(y+cut)*.59,z*(Math.sin(angle)*extent+tilt*y)]);
   }
  }
  hull(points,(a,b,c)=>tri(a,b,c,t*(.865+.32*r())));
 }
 // A coalesced grain can carry two or three unequal splinters.
 // Keep a common centre of motion and rest each on its own cut edge.
 function splinters(t,triple){
  function wedge(n,dx,dz,w,h,l){
   const points=[],phase=r()*6.283185307,skew=(r()-.5)*.64;
   const ca=Math.cos(phase),sa=Math.sin(phase);
   for(let i=0;i<n;i++){
    const bottom=i<3;
    const a=bottom?i*2.0943951+r()*.77:(i-3)*6.283185307/(n-3)+1.23+r()*.62;
    const rise=bottom?0:.67+.33*r(),k=bottom?1:.44+.32*r();
    const x=w*(Math.cos(a)*k+skew*rise),z=l*Math.sin(a)*k;
    points.push([dx+ca*x-sa*z,rise*h,dz+sa*x+ca*z]);
   }
   const hue=t*(.75+.49*r());
   hull(points,(a,b,c)=>tri(a,b,c,hue*(.82+.36*r())));
  }
  if(triple){
   wedge(5,-.24,-.12,.32+r()*.22,.27+r()*.24,.29);
   wedge(4,.34,.08,.22+r()*.18,.22+r()*.15,.28);
   wedge(4,-.22,.39,.18+r()*.10,.14+r()*.10,.19);
  }else{
   wedge(6,-.22,.06,.39+.24*r(),.41+.26*r(),.29+.14*r());
   wedge(5,.38,-.08,.29+.17*r(),.26+.14*r(),.22+.13*r());
  }
 }
 // One sawn side and a broken five-sided cap. Ring profiles differ
 // for a short course of brick, limestone facing and a gypsum sheet.
 function split(kind,i,t){
  const brick=kind===2,wood=kind===3,rubble=kind===1;
  const slab=kind===8,stone=kind===9;
  const torn=.18+.71*r(),face=wood||stone||brick;
  const factor=.69+.41*r();
  const x=wood?.74+.84*r():brick?.48+.30*r():factor*(.50+.30*r());
  const z=wood?.067+.116*r():brick?.26+.13*r():factor*(.31+.27*r());
  const h=wood?.09+.132*r():brick?.29+.14*r():slab?.074+.176*r():rubble?.23+.38*r():.30+.58*r();
  // Keep the compiled strip order and the random sequence of every
  // later shape. Shear the broken end across the bed as well as the cap.
  const bite=wood?0:.08+.57*torn;
  const u=face?(wood?.068:.12+.38*torn):.133+.287*r();
  const k=(r()-.5)*(wood?.12:face?.52:.72),a=r()*.42-.21;
  const shade=t*(.87+.23*r());
  // Bottom corners sit on the material's physical support plane.
  const b=[[-x,0,-z*(1-bite)],[x*(1-u*r()),0,-z],
   [x*(1-u*r()),h*(.19+.41*bite)*r(),z*(1-.74*bite)],[-x*(1-u*r()),0,z]];
  const top=(l,v,j)=>[x*(l+k),h*j,z*(v+a)];
  const q=top(-1+u*r(),-1+u*r(),1);
  const w=top(1-u*r(),-1+u*r(),1-.67*u*r());
  // Clip a free corner. Moving its two sides independently can
  // turn a very thin plaster flake inside out.
  const end=top(1-u*r(),1-u*r(),.66+.28*r());
  const g=top(-1+u*r(),1-u*r(),1-.67*u*r());
  const rim=(p,j)=>[p[0]+(end[0]-p[0])*j,p[1]+(end[1]-p[1])*j,p[2]+(end[2]-p[2])*j];
  const e=rim(w,.32+.49*r()),f=rim(g,.97-.58*torn);
  const pale=brick&&i%5===0?2.7:t;
  tri(b[0],b[1],b[2],shade);tri(b[2],b[3],b[0],shade);
  tri(q,g,f,pale);tri(q,f,w,pale);tri(w,f,e,t*.87);
  tri(b[0],q,w,t);tri(b[0],w,b[1],t);
  tri(b[1],w,e,shade);tri(b[1],e,b[2],t*.91);
  // Deeper breaks expose more pale, powdery material on the cut facet.
  tri(b[2],e,f,brick&&i%7===0?2.61:t*(1.18+.38*bite));
  tri(b[2],f,g,shade);tri(b[2],g,b[3],shade);
  tri(b[3],g,q,t);tri(b[3],q,b[0],t);
 }
 // Three folded blades, each with a stem, tapered tip and midrib.
 function leaves(t){
  const phase=r()*6.283185307;
  for(let j=0;j<3;j++){
   const angle=phase+j*2.094+(r()-.5)*.7,c=Math.cos(angle),s=Math.sin(angle);
   const w=.09+r()*.112,l=.267+.356*r(),y=.042+r()*.14;
   const at=(x,h,z)=>[(x*l+.012)*c-z*w*s,h,(x*l+.012)*s+z*w*c];
   const bulb=at(.414,y*.61,0),hue=t*(.71+.465*r());
   const edge=[at(-.18,.012,0),at(.33,0,-1)];
   if(j===2)edge.push(at(.67,y*.62,-.83));
   edge.push(at(1,y,.02));
   if(j===2)edge.push(at(.72,y*.43,.74));
   edge.push(at(.41,.023,1));
   for(let k=0;k<edge.length;k++)tri(bulb,edge[k],edge[(k+1)%edge.length],hue*(k<edge.length*.5?1.06:.81));
  }
 }
 // A piece of flashing can curl, taking a highlight round a fold.
 // Paired strips share each bend so the kinks remain readable edge-on.
 function curl(t,cloth){
  const n=cloth?3:1,phase=r()*5.89;
  for(let j=0;j<n;j++){
   const last=n===1?7:j===2?3:2;
   const rot=phase+j*2.09,c=Math.cos(rot),s=Math.sin(rot);
   const offset=n>1?r()*.36:0;
   const x=cloth?.31+.22*r():.63+1.14*r();
   const z=cloth?.21+.26*r():.068+.149*r();
   const bend=(cloth?.29:.115)+.094*r(),fold=r();
   let a,b;
   for(let k=0;k<=last;k++){
    const f=k/last,u=(f*2-1)*x;
    const h=bend*((f-fold)**2+.19*r());
    const width=z*(.74+.31*r())*(k===0||k===last?.32+r()*.46:1);
    const v=(r()-.5)*z*.29+offset;
    const y=h+.032*r(),jolt=(r()-.5)*x*.24;
    const left=[u*c-(v-width)*s,h,(v-width)*c+u*s];
    const right=[(u+jolt)*c-(v+width)*s,y,(v+width)*c+(u+jolt)*s];
    if(k){tri(a,b,left,t);tri(left,b,right,t);}
    a=left;b=right;
   }
  }
 }
 function glass(t){
  const w=.19+.39*r(),m=.24+.5*r();
  const h=(x,z,y)=>[x,y,z];
  // Sharp radial fracture, powder-green thin edge around the glass.
  const q=[h(-.92,.07*w,.01),h(-.11,-w,.006),h(.67,-.35*w,.017),h(m,.21*w,.082),h(.2,w,.061),h(-.41,w*.69,.032),h(-.74,.54*w,.047)];
  const a=[0,.048,0],b=[0,0,0];
  for(let i=0;i<7;i++){const j=(i+1)%7;tri(a,q[i],q[j],t);tri(b,q[j],q[i],t*.74);}
 }
 for(let kind=0;kind<kinds;kind++)for(let i=0;i<64;i++){
  const start=p,t=.61+.52*r();
  if(kind===4||kind===7)curl(t,kind===7);
  else if(kind===6)leaves(t);
  else if(kind===5)glass(t);
  else if((kind<2||kind===9)&&i%7<3)splinters(t,i%7===0);
  else if(kind<2||(kind===2&&i%4===0)||(kind===9&&i%2===0))rock(kind,t);
  else split(kind,i,t);
  if(kind===4||kind===6||kind===7){
   let floor=Infinity;
   for(let j=start+1;j<p;j+=4)floor=Math.min(floor,data[j]);
   for(let j=start+1;j<p;j+=4)data[j]-=floor;
  }
  if(p!==start+4*vertices)throw Error('Incomplete fragment');
 }
 return data;
}
// Irregular split faces for the exposed fraction of a granular layer.
// The lower tips are buried. Each group has the same vertex budget,
// whether it holds one large spall or a pair of smaller ones.
export function spalls(){
 const r=sequence(955910),out=new Float32Array(256*24*4);
 let tail=0;
 function piece(n,x,z,w,h,d,phase,shade){
  const points=[],k=n/2,lean=(r()-.5)*.52,shear=(r()-.5)*.47;
  const ca=Math.cos(phase),sa=Math.sin(phase),end=r()*.88-.44;
  for(let j=0;j<n;j++){
   const hi=j>=k;
   const a=(j%k+r()*.24)*6.283185307/k+(hi?end:0);
   const q=hi?.61+r()*.54:.77+r()*.57;
   const dx=(Math.cos(a)*q+(hi?lean:0))*w,dz=(Math.sin(a)*q+(hi?shear:0))*d;
   const y=hi?(.51+r()*.64)*h+dx*lean*.47:-.39-r()*.64;
   points.push([x+ca*dx+sa*dz,y,z+ca*dz-sa*dx]);
  }
  // Four sites have two staggered edges rather than a flat quad.
  if(n===4){points[2][2]+=d*.51;points[3][2]-=d*.56;}
  hull(points,(a,b,c)=>{
   const value=shade*(.922+.148*r());
   for(const p of [a,b,c]){
    out[tail++]=p[0];out[tail++]=p[1];out[tail++]=p[2];out[tail++]=value;
   }
  });
 }
 for(let j=0;j<256;j++){
  const f=24*4*j,tone=.63+.57*r();
  if(j%5<3){
   const w=.74+.46*r(),d=.47+.56*r(),h=.33+r()*.46;
   piece(6,0,0,w,h,d,r()*.36,tone);
  }else{
   piece(4,-.33,.1,.42+r()*.43,.32+r()*.51,.66,r()*.7,tone);
   piece(4,.54,-.14,.32+r()*.26,.22+r()*.29,.42,r()*2.,.76+.47*r());
  }
  if(tail>f+96)throw Error('excess spall vertices');
  tail=f+96;
 }
 return out;
}
