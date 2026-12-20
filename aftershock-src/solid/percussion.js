import {environment} from './conditions.js';
// A blow starts a short compression cone under the head, then sheds
// material laterally along tensile cracks. The narrow end follows the
// strike. A slip into the next course has to overcome its own bond.
import {U,S,count,mass,distance2} from './runs.js';
import {hash,limit,sequence,transparent} from './matter.js';
import {grainField,cleave} from './cleave.js';
import {seams} from './seams.js';
import {world} from './motion.js';
const clay=m=>m===7||m===25||m===26;
export function radiusOf(m,point,scars){
 if(transparent(m))return .31;
 const base=clay(m)?.143:m===6?.087:m===5?.105:m===12||m===27?.19:.111;
 let fatigue=0;
 for(const a of scars)if(a.r<0){
  const x=point[0]-a.x,y=point[1]-a.y,z=point[2]-a.z;
  fatigue+=Math.max(0,1-(x*x+y*y+z*z)*1.61/(a.r*a.r));
 }
 return base*(1+.192*Math.min(1.63,fatigue));
}
export function indent(runs,point,dir,radius,seed){
 const keep=[],cut=[],stack=[],g=[0,0,0,0];
 let cells=0;
 const x=point[0]*U,y=point[1]*U,z=point[2]*U;
 const [ux,uy,uz]=dir;
 const inclination=(hash(seed,3,33)-.5)*.53;
 const lean=(hash(8,seed,22)-.5)*.46;
 for(const a of runs){
  const m=a[6],brick=clay(m),wood=m===8||m===9||m===40||m===41;
  if(m===1||m===11||m===29||m===30||m===24||environment.book.hardness[m]>3.8){keep.push(a);continue;}
  const R=radius*U*(brick?1:limit(1.17-.178*environment.book.hardness[m],.56,1.24));
  const band=R*1.81+1;
  if(distance2(a,x,y,z)>band*band){keep.push(a);continue;}
  const sheet=a[11]||a;
  const wide=sheet[3]-sheet[0]>=sheet[5]-sheet[2];
  const stock=a.slice();
  if(brick)stock[11]=sheet;
  stack.push(stock);
  while(stack.length){
   const b=stack.pop();
   if(distance2(b,x,y,z)>band*band){keep.push(b);continue;}
   const W=b[3]-b[0],H=b[4]-b[1],D=b[5]-b[2];
   const i=W>=H&&W>=D?0:H>=D?1:2,w=b[i+3]-b[i];
   const cx=(b[0]+b[3])*.5,cy=(b[1]+b[4])*.5,cz=(b[2]+b[5])*.5;
   const j=Math.floor(cy/6),lap=(j&1)*9;
   let split=-1,p=0;
   if(brick){
    // Clip against the actual bed joint before evaluating the head
    // joint. A kerf on a short remnant retains its original coursing.
    for(let r=0;r<3;r++){
     const k=r===0?1:r===1?(wide?0:2):(wide?2:0);
     const stride=r===0?6:r===1?18:9,off=r===1?lap:0;
     const t=Math.floor(((b[k]+b[k+3])*.5-off)/stride+.5)*stride+off;
     if(t>b[k]&&t<b[k+3]){split=k;p=t;break;}
    }
   }
   if(split<0&&w>3.489){
    split=i;p=Math.round((b[i]+b[i+3])*.25)*2;
    if(p<=b[i]||p>=b[i+3])p=b[i]+Math.floor(w*4)*.125;
   }
   // A valid joint can lie at the origin.
   if(split>=0&&p>b[split]&&p<b[split+3]){
    const l=b.slice();l[split+3]=p;b[split]=p;stack.push(b,l);continue;
   }
   const I=Math.floor(((wide?cx:cz)-lap)/18),K=Math.floor((wide?cz:cx)/9);
   const strength=brick?.76+.523*hash(I*59+237,j,K*43)+.129*hash(I+seed,j,K):1;
   const px=cx-x,py=cy-y,pz=cz-z;
   const t=ux*px+uy*py+uz*pz;
   const rx=px-t*ux,ry=py-t*uy,rz=pz-t*uz;
   const v=brick?1.546:wood?.766:1.17;
   const q=Math.sqrt(rx*rx+v*v*ry*ry+rz*rz+.049);
   // Offset the shoulders of the cone. Opposite sectors of one blow
   // need not lose equal amounts, even in a homogeneous solid.
   const kx=.77*rx/q+.205*Math.sign(rx)+inclination;
   const ky=.77*v*v*ry/q+.205*Math.sign(ry)+lean;
   const kz=.77*rz/q+.205*Math.sign(rz)-.41*inclination;
   const slope=brick?1.572:wood?1.07:1.93;
   const dt=slope*t/Math.sqrt(t*t+.36)-.24-ux*kx-uy*ky-uz*kz;
   g[0]=kx+dt*ux;g[1]=ky+dt*uy;g[2]=kz+dt*uz;
   g[3]=R*strength-(.77*q+.205*(Math.abs(rx)+Math.abs(ry)+Math.abs(rz))+
    incline(rx,ry,rz,inclination,lean)+slope*Math.sqrt(t*t+.36)-.24*t);
   const guard=2.4*w+R*.34+1.37;
   if(g[3]<-guard){keep.push(b);continue;}
   if(g[3]>guard){cut.push(b);cells+=W*H*D;continue;}
   grainField(g,cx,cy,cz,5.21,R*.409,seed+71);
   grainField(g,cx,cy,cz,2.29,R*.139,seed+899);
   cells+=cleave(b,g[3],seed,g[0],g[1],g[2],R<8?.25:.375,.125,.59,keep,cut);
  }
 }
 if(!cells)return {keep:runs,cut:[],cells:0};
 return {keep:seams(keep),cut:seams(cut),cells};
}
function incline(x,y,z,a,b){return (x-.41*z)*a+y*b;}

// Throw the fines back out through the opened face. Heavier chips
// leave more slowly. Each sample inherits the motion of its parent.
export function flakes(chips,runs,point,d,seed,parent){
 const r=sequence(seed),bins=new Map();
 for(const a of runs){
  let b=bins.get(a[6]);
  if(!b)bins.set(a[6],b={n:0,kg:0,parts:[]});
  b.n+=count(a);b.kg+=mass(a);b.parts.push(a);
 }
 for(const [m,g] of bins){
  const countMax=chips.active.length>6200?24:86;
  const num=Math.min(countMax,Math.ceil(g.kg/(.000031*environment.book.density[m])),Math.round(g.n*512));
  let remaining=g.n,kg=g.kg,pos=0,edge=count(g.parts[0]);
  for(let j=0;j<num;j++){
   const last=j===num-1;
   const mean=remaining/(num-j);
   const n=last?remaining:Math.max(.001953125,Math.min(remaining-(num-j-1)/512,Math.round(512*mean*(.12+2.68*r()*r()))/512));
   const sample=g.n-remaining+n*r();
   while(edge<sample&&pos+1<g.parts.length)edge+=count(g.parts[++pos]);
   const a=g.parts[pos],weight=last?kg:g.kg*(n/g.n);
   remaining-=n;kg-=weight;
   let x=(a[0]+r()*(a[3]-a[0]))*S,y=(a[1]+r()*(a[4]-a[1]))*S,z=(a[2]+r()*(a[5]-a[2]))*S;
   if(parent)[x,y,z]=world(parent,x,y,z);
   const speed=(.86+4.35*r())/Math.sqrt(1+weight*37);
   const sx=x-point[0],sy=y-point[1],sz=z-point[2];
   const lateral=1+3*r();
   let vx=(r()-.5)*lateral+sx*6-d[0]*speed;
   let vy=(r()-.31)*lateral+sy*6-d[1]*speed;
   let vz=(r()-.5)*lateral+sz*6-d[2]*speed;
   if(parent){
    vx+=parent.vx+parent.wy*(z-parent.z)-parent.wz*(y-parent.y);
    vy+=parent.vy+parent.wz*(x-parent.x)-parent.wx*(z-parent.z);
    vz+=parent.vz+parent.wx*(y-parent.y)-parent.wy*(x-parent.x);
   }
   chips.add(m,n,x,y,z,vx,vy,vz,transparent(m)?1:0,weight);
  }
 }
}
