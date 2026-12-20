// The eastern mole turns around the yacht berths on an eighteen metre
// radius. The granite courses share their integer edges with the quay.
import {pen,bench,cylinder,stock,gauges} from './kit.js';
import {sine,cosine} from './scalar.js';
import {merge} from './runs.js';
import {sequence} from './matter.js';

// Wave armour. Each piece has a different fracture plane and an asymmetric
// broken crown. Carry the rubble apron around the round end of the pier.
function armour(s){
 const d=pen(),rand=sequence(35861),stone=[20,16,51,20,44,5,6,20,43,16];
 function rock(x,z,w,h){
  // Parallel fractures along each piece slope toward a single shoulder.
  // Smaller fragments below the spray line only need a few cut faces.
  const m=stone[Math.floor(rand()*stone.length)],r=w*(.44+.36*rand()),l=w*(.42+.38*rand());
  const count=h>1.05?8:h>.6?5:3,dx=rand()-.5,dz=rand()-.5;
  x=Math.max(x,27.81+r*1.35);
  // Vary the strike direction, facet width and ridge position independently.
  const cross=dz>0,peak=.5+dx*.65;
  let left=-1,bottom=-3;
  for(let k=0;k<count;k++){
   const u=(k+.5)/count,edge=k===count-1?1:2*(k+.82+.36*rand())/count-1;
   const slope=u<peak?u/peak:(1-u)/(1-peak);
   const y=h*(.26+.76*Math.sqrt(slope))-.03*rand()-1.2;
   const span=(.53+.43*slope)*(.85+.25*rand()),drift=dz*(u-.5)*1.3;
   if(dx<-.19){
    const a=x+u*r*dx,b=z+u*l*dz,rx=r*(1-.68*u),rz=l*(1-.76*u*u);
    const top=h*(edge+1)*.5-1.2;
    d(a-rx,bottom,b-rz,a+rx,top,b+rz,m);
    bottom=top;
   }else if(cross)d(x+r*left,-3,z+l*(drift-span),x+r*edge,y,z+l*(drift+span),m);
   else d(x+r*(drift-span),-3,z+l*left,x+r*(drift+span),y,z+l*edge,m);
   left=edge;
  }
 }
 function send(){s.add('road',d.take(),null,0,{pinned:true,tag:'Breakwater armour'});}
 for(let i=0;i<40;i++){
  const a=.23+(i+rand()*.55)*.034,r=20.68+rand()*.4;
  rock(43+r*cosine(a),118+r*sine(a),.77+rand()*.62,.63+rand()*1.21);
  if(i%2===1){
   const b=r+.61+rand()*1.15;
   rock(43+b*cosine(a),118+b*sine(a),.48+rand()*.64,.15+rand()*.82);
  }
  if(i%10===9)send();
 }
 for(let i=0;i<8;i++)rock(42.8-i*.79,138.65+rand()*.4,.8+rand()*.54,.67+rand()*1.03);
 send();
 for(let i=0;i<24;i++){
  const a=.93+(i+rand()*.5)*.135,r=4.43+rand()*.49;
  rock(34+r*cosine(a),136+r*sine(a),.81+rand()*.66,.56+rand()*1.28);
  if(i%2===0){
   const b=r+.55+rand()*1.05;
   rock(34+b*cosine(a),136+b*sine(a),.49+rand()*.59,.18+rand()*.87);
  }
  if(i%8===7)send();
 }
}

// Bronze handrail around the ocean side of the lookout. Leave the
// inside quay and the passage to the keeper's door completely open.
function lookout(s){
 const d=pen(34,.15,136);
 for(let i=0;i<48;i++){
  const a=.59+.066*i,b=a+.066;
  const x=3.73*cosine(a),z=3.73*sine(a),u=3.73*cosine(b),v=3.73*sine(b);
  for(const y of [.48,.94])d(Math.min(x,u)-.032,y,Math.min(z,v)-.032,Math.max(x,u)+.032,y+.055,Math.max(z,v)+.032,y>.5?55:29);
  if(i%4===0||i===47){
   d(x-.048,0,z-.048,x+.048,.94,z+.048,29);
   d(x-.091,0,z-.091,x+.091,.11,z+.091,55);
   if(i%12===0){
    d(x-.115,.995,z-.115,x+.115,1.29,z+.115,18);
    d(x-.15,1.29,z-.15,x+.15,1.36,z+.15,29);
    d(x-.06,1.36,z-.06,x+.06,1.43,z+.06,55);
   }
  }
  if(i%12===11)d.send(s,'prop',null,0,-1,{tag:'Lookout rail'});
 }
}

function mole(s){
 const d=pen();
 // Slice the inside and outside arcs on the same planes so there are
 // no seams on the walking surface, including the round light station.
 for(let row=0;row<416;row++){
  const z=88+row*.125,v=z+.0625,h=Math.max(0,v-118);
  let a=43+Math.sqrt(Math.max(0,15.75**2-h*h)),b=43+Math.sqrt(Math.max(0,20.25**2-h*h));
  const r=Math.sqrt(Math.max(0,16-(v-136)**2));
  const band=v>=133.75&&v<138.25;
  const pour=(l,u)=>{
   d(l,-3,z,u,-1.01,z+.125,20);
   d(l,-1.01,z,u,-.55,z+.125,51);
   d(l,-.55,z,u,-.13,z+.125,20);
   d(l,-.13,z,u,.15,z+.125,28);
  };
  if(h<20.25)pour(band?34-r:a,b);
  if(r&&!band)pour(34-r,34+r);
  if(row%32===31)s.add('road',merge(d.take()),null,0,{pinned:true,tag:'East breakwater'});
 }
 // Crown wall and a steel mooring post every four metres.
 const stations=[];
 for(let i=0;i<=7;i++)stations.push([61,88+i*4,1,0]);
 for(let i=0;i<=8;i++){
  const t=i*.19634954085,c=cosine(t),v=sine(t);
  stations.push([43+18*c,118+18*v,c,v]);
 }
 stations.push([39,136,0,1],[36.5,136,0,1]);
 for(let i=0;i<stations.length-1;i++){
  const [x,z,c,v]=stations[i],[X,Z,C,V]=stations[i+1];
  const a=x+1.9*c,b=z+1.9*v,u=X+1.9*C,w=Z+1.9*V;
  const n=c*v===0&&c===C?1:14;
  for(let j=0;j<n;j++){
   const p=a+(u-a)*j/n,q=b+(w-b)*j/n;
   d(p+(u-a)/n-.115,.15,q-.115,p+.115,.62,q+(w-b)/n+.115,51);
   d(p+(u-a)/n-.16,.62,q-.16,p+.16,.71,q+(w-b)/n+.16,28);
  }
  s.add('prop',merge(stock(d.take())),null,0,{tag:'Wave wall'});
  if(i===0)continue;
  const k=x-c*1.89,l=z-v*1.89;
  d(k-.18,.15,l-.18,k+.18,.22,l+.18,29);
  cylinder(d,k,.22,l,.12,.37,29,7);
  cylinder(d,k,.59,l,.18,.08,63,8);
  d.send(s,'prop');
  if(i%3===1){
   cylinder(d,a,.71,b,.17,.14,29,7);
   cylinder(d,a,.85,b,.075,2.3,29,6);
   cylinder(d,a,3.15,b,.23,.1,55,8);
   cylinder(d,a,3.25,b,.17,.42,18,8);
   cylinder(d,a,3.67,b,.24,.12,29,8);
   d.send(s,'prop');
  }
 }
 for(const z of [94,106,114]){
  const q=pen(62.18,.15,z,3);bench(q,0,0,0,2.1);
  s.add('prop',stock(gauges(q.take(),'prop')),null,0,{tag:'Harbour bench'});
 }
}
function keeper(s){
 const f=s.frame('East Light');f.x=34;f.z=136;
 const d=pen(34,.15,136);
 // The tapered white shaft is a hollow shell. Split its load between
 // four piers so cutting through a face unbalances the entire lantern.
 const legs=[[],[],[],[]];
 for(let j=0;j<30;j++){
  const y=.35*j,r=j<2?2.24:2.07-.021*j;
  const mat=j<2?20:j===2?28:j===29?32:41;
  cylinder(d,0,y,0,r,.35,mat,32,r-.32);
  for(const run of d.take()){
   const k=run[2]>=136*80?2:0,mid=34*80;
   if(run[0]<mid){const l=run.slice();l[3]=Math.min(mid,l[3]);legs[k].push(l);}
   if(run[3]>mid){run[0]=Math.max(mid,run[0]);legs[k+1].push(run);}
  }
 }
 for(const leg of legs)s.add('post',merge(leg),f,0,{bay:0,strength:7.2e6});
 // Deep blue door faces the marina. Narrow seaward windows step
 // around the tower at successive landings.
 for(let side=0;side<4;side++){
  const q=pen(34,.15,136,side);
  if(side===2){
   q(-.68,0,1.99,.68,2.41,2.27,28);
   q(-.51,0,2.27,.51,2.19,2.31,33);
   for(const y of [.17,1.1])q(-.41,y,2.31,.41,y+.8,2.34,47);
   q(.33,.91,2.31,.4,1.04,2.4,55);
   q(-.85,2.41,1.94,.85,2.54,2.48,29);
   q(-.2,2.54,2,.2,2.76,2.23,18);
   q(-.25,2.76,1.89,.25,2.83,2.28,55);
   for(const x of [-.58,.58])q(x-.045,.09,2.27,x+.045,2.32,2.33,41);
   q(-.78,0,2.27,.78,.09,2.63,20);
  }
  if(side===3){
   // A vermilion life ring in its brass wall cradle.
   q(-.28,1.47,1.9,.28,1.56,2.15,55);
   for(let i=0;i<24;i++){
    const a=i*.2617993878,x=.365*cosine(a),y=1.17+.365*sine(a);
    q(x-.079,y-.079,2.06,x+.079,y+.079,2.19,i%6===0||i%6===1?41:32);
   }
  }
  for(const y of [3.3,7.15]){
   const r=2.07-.06*y;
   // Shallow arched stone hood and contrasting central keystone.
   q(-.42,y+1.18,r-.17,.42,y+1.27,r+.14,28);
   q(-.32,y+1.27,r-.17,.32,y+1.34,r+.11,28);
   q(-.115,y+1.27,r+.11,.115,y+1.4,r+.17,55);
   q(-.36,y,r-.15,.36,y+1.18,r+.05,20);
   q(-.255,y+.09,r+.05,.255,y+1.1,r+.09,47);
   q(-.46,y-.1,r-.11,.46,y+.09,r+.22,28);
   q(-.022,y+.09,r+.09,.022,y+1.1,r+.13,29);
   q(-.255,y+.53,r+.09,.255,y+.59,r+.13,29);
  }
  s.add('trim',gauges(q.take(),'trim'),f,0,{bay:0});
 }
 for(let j=0;j<5;j++)cylinder(d,0,10.5+j*.1,0,1.59+.135*j,.1,j<3?28:32,36);
 cylinder(d,0,11,0,2.21,.15,29,42);
 d.send(s,'slab',f,1,0);
 for(let j=0;j<20;j++){
  const a=j*.31415926536,x=2.05*sine(a),z=2.05*cosine(a);
  d(x-.035,11.15,z-.035,x+.035,12.19,z+.035,32);
 }
 for(const y of [11.54,12.14])cylinder(d,0,y,0,2.09,.065,32,68,2.01);
 s.add('trim',gauges(d.take(),'trim'),f,1,{bay:0});
 cylinder(d,0,11.15,0,1.35,.76,32,32);
 cylinder(d,0,11.91,0,1.41,.11,55,32);
 cylinder(d,0,12.02,0,1.23,1.63,10,32,1.17);
 for(let j=0;j<12;j++){
  const a=j*.5235987756,x=1.27*sine(a),z=1.27*cosine(a);
  d(x-.06,12.02,z-.06,x+.06,13.65,z+.06,29);
 }
 s.add('trim',gauges(d.take(),'trim'),f,1,{bay:0});
 for(let j=0;j<11;j++){
  const r=.63-.008*(j-5)*(j-5);
  cylinder(d,0,12.02+j*.145,0,r,.145,j%2?18:50,14);
 }
 d.send(s,'fixture',f,1,0);
 cylinder(d,0,13.65,0,1.62,.18,32,38);
 for(let j=0;j<18;j++)cylinder(d,0,13.83+j*.068,0,1.53*Math.sqrt(1-(j/18)**2),.068,32,30);
 cylinder(d,0,15.05,0,.29,.24,55,12);
 cylinder(d,0,15.29,0,.046,1.33,29,7);
 cylinder(d,0,16.62,0,.12,.16,52,8);
 // Gilt swallowtail vane over the copper cap.
 d(-.86,16.01,-.035,.94,16.08,.035,55);
 for(let j=0;j<5;j++){
  const h=.05+j*.035;
  d(.94-j*.08,16.045-h,-.04,1.02-j*.08,16.045+h,.04,55);
  d(-.91+j*.065,15.81+j*.031,-.04,-.845+j*.065,15.96+j*.041,.04,55);
  d(-.91+j*.065,16.13-j*.041,-.04,-.845+j*.065,16.28-j*.031,.04,55);
 }
 const cap=d.take();for(const r of cap)r[8]=.054;
 s.add('trim',cap,f,1,{bay:0,tag:'East Light lantern'});
}
export function beacon(s){mole(s);armour(s);lookout(s);keeper(s);}
