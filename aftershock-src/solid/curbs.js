// Crossings are aligned to actual lowered kerbs. The two ramp fans
// meet the quadrant tangentially. Each riser is a single lattice cell.
import {pen} from './kit.js';
import {merge} from './runs.js';
import {cornerProfile} from './streetshell.js';
const edge=.1875,radius=1.4125,reach=3.1875;
const blocksX=[[-64,-37.4],[-28.9,8.65],[18.95,39.64],[48.55,64]];
const blocksZ=[[-64,-34.28],[-25.69,-5.31],[5.31,25.73],[34.53,64]];
function returnFace(d){
 const n=37;
 for(let i=0;i<n;i++){
  const a=radius*i/n,b=radius*(i+1)/n,x=radius-(a+b)*.5;
  const z=radius-Math.sqrt(Math.max(0,radius*radius-x*x));
  const inner=radius-Math.sqrt(Math.max(0,(radius-edge)*(radius-edge)-x*x));
  const r=Math.round(z*80)/80,t=Math.round(inner*80)/80;
  if(t>r)d(a,r,b,t,.15,20);
  if(t<radius)d(a,t,b,radius,.15,21);
 }
}
function apron(d){
 for(let j=0;j<12;j++){
  const near=radius*j/12,far=radius*(j+1)/12,y=(j+1)/80;
  const low=1.74-(11-j)*.002,high=2.855+(11-j)*.002;
  const pad=j>=1&&j<6;
  const a=d(low,near,high,far,y,pad?22:j===0?20:21);
  if(pad&&a)a[10]=7;
  const steps=Math.ceil((12-j)/2);
  for(let k=0;k<steps;k++){
   const u=k/steps,v=(k+1)/steps;
   const rise=Math.round(j+1+(11-j)*v)/80,mat=j===0?20:21;
   d(low-(low-radius)*v,near,low-(low-radius)*u,far,rise,mat);
   d(high+(reach-high)*u,near,high+(reach-high)*v,far,rise,mat);
  }
 }
}
export function sidewalks(site){
 for(const [x,X] of blocksX)for(const [z,Z] of blocksZ){
  const d=pen();
  d(x+radius,0,z+radius,X-radius,.15,Z-radius,21);
  for(const e of [-1,1]){
   const u=e===1?x:X,v=e===1?z:Z;
   const side=(u,v,k,l)=>[Math.min(u,u+e*k),Math.max(u,u+e*k),Math.min(v,v+e*l),Math.max(v,v+e*l)];
   for(const [r,t,m] of [[0,edge,20],[edge,radius,21]]){
    const [a,b,c,f]=side(u+e*r,v+e*r,t-r,t-r);
    d(x+reach,0,c,X-reach,.15,f,m);
    d(a,0,z+reach,b,.15,Z-reach,m);
   }
  }
  const center=d.take();
  // Keep masks local. Excavating underneath a hydrant should neither
  // rebuild every street nor invalidate the rest of the district.
  site.add('road',center,null,0,{pinned:true}).paving=true;
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const ox=sx===1?x:X,oz=sz===1?z:Z;
   const face=(a,b,c,e,y,m)=>{
    const x1=ox+sx*a,x2=ox+sx*c,z1=oz+sz*b,z2=oz+sz*e;
    return d(Math.min(x1,x2),0,Math.min(z1,z2),Math.max(x1,x2),y,Math.max(z1,z2),m);
   };
   if(Math.abs(ox)>=63.99||Math.abs(oz)>=63.99){
    face(0,0,reach,edge,.15,20);face(0,edge,edge,reach,.15,20);
    face(edge,edge,reach,radius,.15,21);face(edge,radius,radius,reach,.15,21);
   }else{
    returnFace(face);apron(face);
    apron((a,b,c,e,y,m)=>face(b,a,e,c,y,m));
   }
   const runs=merge(d.take()),part=site.add('road',runs,null,0,{pinned:true});
   if(Math.abs(ox)<63.99&&Math.abs(oz)<63.99)part.surface=cornerProfile(runs,ox,oz,sx,sz);
  }
 }
}
