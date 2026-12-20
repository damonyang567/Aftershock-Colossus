// Sunrise Causeway, over the north cut. Each fan belongs to one of
// two balanced cantilevers. A collapsing span takes its own towers,
// railings and cables with it, leaving the opposite half intact.
import {pen,gauges,stock} from '../solid/kit.js';
import {mountTitle} from '../solid/clockwork.js';
import {rail} from './craft.js';
const both=[-1,1],blue=35,stone=28,steel=54,white=34,brass=55;
const radius=.076,post=4.5875,dock=[5.625,9.05,12.525,16.025,19.525];
const seats=[10.85,13.15,15.45,17.75,20.05];

function fan(site,frame,x,z,side,sign){
 const u=x+side*post;
 const bar=pen(u,0,z);
 for(let i=0;i<dock.length;i++){
  const y=seats[i],bottom=1.45,top=.75,foot=dock[i];
  const length=foot-top,rise=y-bottom;
  // Use the same shallow catenary for the physical cable and its
  // smooth stainless jacket. A bite into one line opens just that
  // fitting. Adjacent lines keep their polished circular profile.
  const curve=t=>bottom+rise*t-.048*length*t*(1.-t);
  const row=t=>sign*(foot-t*length);
  const n=Math.ceil(Math.max(length/.208,rise/.24));
  const path=[];
  for(let j=0;j<n;j++){
   const a=j/n,b=(j+1)/n,r=row(a),q=row(b);
   const strip=bar(-radius,curve(a)-radius,Math.min(r,q),radius,curve(b)+radius,Math.max(r,q),steel);
   strip[8]=.118;
  }
  for(let j=0;j<=8;j++)path.push([0,curve(j/8),row(j/8)]);
  const node=bar.send(site,'trim',frame,2,0,{tag:'Sunrise stay'});
  mountTitle(site,node,0,[],[{stock:node.peek(),x:u,y:0,z,marine:rail(path,radius,white,6)}]);
 }
}

function tower(site,frame,x,z,side){
 const u=x+side*post;
 const d=pen(u,0,z);
 // A centred web is continuous from its shoe to the upper transom.
 // The larger lower sections admit bearings at the rail and roadway.
 d(-.407,0,-.927,.407,.45,.927,6);
 d(-.395,.45,-.899,.395,.625,.899,brass);
 d(-.354,.625,-.806,.354,7.2,.806,stone);
 d(-.327,7.2,-.67,.327,8.05,.67,stone);
 for(let j=0;j<3;j++){
  const a=.313-.026*j,y=8.05+4.27*j;
  d(-a,y,-.593,a,y+4.27,.593,white);
 }
 for(const e of both){
  const face=e*(.806+.029);
  d(-.175,.88,face-.029,.175,6.98,face+.029,blue);
  for(let i=0;i<seats.length;i++){
   const y=seats[i];
   d(-.193,y-.212,e*.642-.049,.193,y+.212,e*.642+.049,steel);
   d(-.131,y-.127,e*.72-.029,.131,y+.127,e*.72+.029,brass);
  }
 }
 // Bands of indirect light on the outside only. Keep the inside of
 // the arch and over seven metres of vertical clearance unobstructed.
 for(const e of both){
  for(let j=0;j<3;j++){
   const q=.313-.026*j,y=8.05+4.27*j;
   d(e*q-.021+e*.021,y+.06,-.055,e*q+.021+e*.021,y+4.21,.055,18);
  }
 }
 const m=d.send(site,'post',frame,1,0,{tag:'Sunrise pylon',strength:19e6});
 m.girder=1.25;
}
function cap(site,frame,x,z){
 const d=pen(x,0,z);
 const a=post+.261;
 d(-a,20.86,-.563,a,21.035,.563,brass);
 d(-a,21.035,-.452,a,21.796,.452,blue);
 d(-a,21.796,-.508,a,21.93,.508,white);
 for(const e of both){
  const t=e*post;
  d(t-.26,21.93,-.43,t+.26,22.872,.43,stone);
  d(t-.147,22.872,-.26,t+.147,23.52,.26,18);
  d(t-.18,23.52,-.294,t+.18,23.63,.294,brass);
  d(t-.042,23.63,-.042,t+.042,24.56,.042,steel);
  d(t-.069,24.56,-.069,t+.069,24.746,.069,53);
  {
   const k=e*.482;
   for(let r=0;r<3;r++){
    const h=21.165+r*.194,wide=3.98-.571*r;
    d(-wide,h,k-.03,wide,h+.069,k+.03,r===1?18:brass);
   }
  }
 }
 const node=site.add('slab',stock(gauges(d.take(),'trim')),frame,2,{bay:0,tag:'Sunrise crown'});
 node.girder=1.22;
}
function coping(site,frame,x,z,side,half){
 const d=pen(x+side*post,0,z);
 for(const sign of both){
  const run=(x1,y1,a,x2,y2,b,m)=>d(x1,y1,sign>0?a:-b,x2,y2,sign>0?b:-a,m);
  run(-.24,0,.927,.24,.239,half,stone);
  run(-.118,.239,.927,.118,.55,half,white);
  run(-.088,.89,.927,.088,1.04,half,steel);
  for(let k=0;k<27;k++){
   const a=1.27+k*(half-1.64)/26;
   run(-.062,.55,a-.043,.062,.89,a+.043,blue);
  }
  for(const a of dock){
   run(-.247,1.04,a-.28,.247,1.254,a+.28,blue);
   run(-.157,1.254,a-.16,.157,1.377,a+.16,brass);
  }
 }
 d.send(site,'trim',frame,1,0,{tag:'Sunrise parapet'});
}
export function sunrise(site,name,x,z,length,width){
 const half=length/4,edge=width/2;
 for(const dir of both){
  const mid=z+dir*half,d=pen(x,0,mid);
  const frame=site.frame(name+(dir>0?' 1':' 2'));
  for(const side of both)for(const sign of both){
   const a=side*3.375,b=sign*5.475;
   d(a-.619,-3.81,b-.739,a+.619,-.84,b+.739,6);
   d(a-.798,-.84,b-.912,a+.798,-.56,b+.912,stone);
   d.send(site,'post',frame,0,0,{strength:19e6,tag:'Sea pier'});
  }
  d(-edge,-.56,-half,edge,-.097,half,6);
  d(-edge,-.097,-half,edge,0,half,4);
  const slab=d.send(site,'slab',frame,1,0,{tag:'Causeway deck'});
  slab.girder=1.2;slab.roadDeck=true;
  for(const side of both){
   tower(site,frame,x,mid,side);
   coping(site,frame,x,mid,side,half);
   for(const sign of both)fan(site,frame,x,mid,side,sign);
  }
  cap(site,frame,x,mid);
 }
}
