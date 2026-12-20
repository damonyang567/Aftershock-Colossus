// Bayfront, facing the water. A pair of triangulated rings runs outside
// the gondolas. The low cabin is at the platform with both sliding doors
// parked open. The wheel is stopped, but every member is live structure.
import {pen,stock,letters} from '../solid/kit.js';
import {raised} from '../solid/signmaker.js';
import {mountTitle} from '../solid/clockwork.js';
import {sine,cosine} from '../solid/scalar.js';

const X=-170.25,H=15.45,R=12.4,step=Math.PI/10;
const spoke=(a,r)=>[H-cosine(a)*r,sine(a)*r];
const rim=1.2125,leg=1.8375;

// Stock follows the centerline of the rolled tube. The separate spans
// stay available for cuts. Losing one member takes off its own casting,
// without flattening the profile of intact parts of the truss.
function girder(d,shapes,x,A,B,r,m,section=.16){
 const [[y,z],[Y,Z]]=A[0]<B[0]?[A,B]:[B,A];
 const dy=Y-y,dz=Z-z,w=Math.abs(dz),vertical=dy>=w;
 const n=Math.max(1,Math.ceil(Math.min(dy,w)/.175),Math.ceil(Math.max(dy,w)/.625));
 const stock=[];
 for(let j=0;j<n;j++){
  const l=y+j*dy/n,u=y+(j+1)*dy/n;
  const k=z+j*dz/n,v=z+(j+1)*dz/n;
  const a=Math.min(k,v),b=Math.max(k,v);
  const q=vertical?d(x-r,l,a-r,x+r,u,b+r,m):d(x-r,l-r,a,x+r,u+r,b,m);
  q[8]=section*2*r/(2*r+Math.min(dy,w)/n);
  stock.push(q);
 }
 // The rolling die cuts each end perpendicular to the bar. Account
 // for that allowance at both ends so consecutive chords share a joint.
 let lift=0;
 for(let j=0;j<5;j++)lift=r*w/Math.sqrt((dy+2*lift)**2+w*w);
 shapes.push({stock,x:X+x,y:y-lift,z,r,h:dy+2*lift,lean:dz,m,sides:r>.12?12:6});
}
function spindle(d,shapes,x,u,y,z,r,m){
 const q=d(x,y-r,z-r,u,y+r,z+r,m);q[8]=m===18||m===50?.036:.132;
 shapes.push({stock:[q],x:X+u,y,z,r,h:u-x,horizontal:true,lean:0,m,sides:r>.42?24:10});
}
function send(s,f,d,shapes,tag,kind='trim'){
 const n=d.send(s,kind,f,kind==='post'?0:1,0,{tag,strength:8.6e6});
 mountTitle(s,n,3,[],shapes);
}
function bearings(s,f){
 const d=pen(X);
 for(const side of [-1,1])for(const sign of [-1,1]){
  const x=side*leg,z=sign*6.25,t=[];
  d(x-.65,.15,z-.775,x+.65,.475,z+.775,6);
  d(x-.55,.475,z-.675,x+.55,.825,z+.675,28);
  d(x-.45,.825,z-.575,x+.45,.95,z+.575,35);
  for(const i of [-1,1])for(const k of [-1,1])
   d(x+.35*i-.04,.95,z+.45*k-.04,x+.35*i+.04,1.0125,z+.45*k+.04,55);
  girder(d,t,x,[.95,z],[H,.275*sign],.245,34,.225);
  send(s,f,d,t,'Wheel strut','post');
 }
 const t=[];
 spindle(d,t,-.98,.98,H,0,.485,11);
 for(const e of [-1,1]){
  const drum=(a,b,r,m)=>spindle(d,t,e<0?-b:a,e<0?-a:b,H,0,r,m);
  drum(.98,1.32,1.025,34);
  drum(1.32,1.415,.935,50);
  drum(1.415,1.58,.825,35);
  drum(1.58,2.12,.78,54);
  drum(2.12,2.195,.695,55);
  drum(2.195,2.27,.565,50);
  drum(2.27,2.325,.445,35);
  for(let i=0;i<12;i++){
   const [y,z]=spoke(i*step*5/3,.625);
   spindle(d,t,e>0?2.195:-2.26,e>0?2.26:-2.195,y,z,.035,11);
  }
 }
 send(s,f,d,t,'Wheel bearings','beam');
}
function circle(s,f,i){
 const d=pen(X),a=i*step,t=[];
 for(const e of [-1,1]){
  const x=e*rim;
  for(let j=0;j<4;j++){
   const low=a+j*step/4,high=low+step/4;
   for(const [r,g,m] of [[R,.102,34],[R-.69,.063,50]])
    girder(d,t,x,spoke(low,r),spoke(high,r),g,m);
   girder(d,t,x,spoke(low,j%2?R:R-.69),spoke(high,j%2?R-.69:R),.043,54);
  }
  // Spokes lace in opposite directions on the two sides of the axle.
  girder(d,t,x,spoke(a+e*.48,.9),spoke(a,R-.69),.0625,i%2?34:50);
  girder(d,t,x-e*.075,spoke(a-e*.82,.96),spoke(a+step*.5,R-.69),.03125,54,.34);
 }
 const [y,z]=spoke(a,R);
 spindle(d,t,-1.36,1.36,y,z,.106,11);
 for(const e of [-1,1]){
  spindle(d,t,e>0?1.29:-1.392,e>0?1.392:-1.29,y,z,.1875,35);
  spindle(d,t,e>0?1.392:-1.45,e>0?1.45:-1.392,y,z,.126,i%5===0?52:18);
 }
 send(s,f,d,t,'Wheel truss '+(i+1));
}
function cabin(s,f,i){
 const [y,z]=spoke(i*step,R),d=pen(X,y-2.55,z);
 const enamel=[62,34,51,34,27][i%5],details=[];
 function shell(lo,hi,w,h,m){
  d(-w,lo,-h+.2,w,hi,h-.2,m);
  for(const e of [-1,1])for(let j=0;j<2;j++){
   const u=w-(j===1?.1625:.05),v=e*(h-.15+.1*j);
   d(-u,lo,v-.05,u,hi,v+.05,m);
  }
 }
 shell(0,.10,.975,.925,35);
 shell(2.15,2.2125,1,.9625,enamel);
 // The two eye bolts can be clipped independently with a precise shot.
 for(const side of [-1,1]){
  const x=.1875*side;
  d(x-.0625,2.2125,-.1875,x+.0625,2.25,.1875,35);
  d(x-.03125,2.25,-.0625,x+.03125,2.45,.0625,54);
  const k=side*.825;
  d(-.75,2.2125,k-.05,.75,2.25,k+.05,34);
 }
 d(-.7625,2.1125,-.05,.7625,2.15,.05,18);
 for(const e of [-1,1]){
  const end=e*.8875;
  d(-.8125,.1,end-.0375,.8125,.555,end+.0375,enamel);
  d(-.8125,.555,end-.0375,.8125,.6125,end+.0375,55);
  d(-.8125,.6125,end-.0125,.8125,2.075,end+.0125,47);
  d(-.8125,2.075,end-.0375,.8125,2.15,end+.0375,35);
  for(const j of [-1,1]){
   const x=j*.8,u=e*.75;
   d(x-.0375,.1,u-.1,x+.0375,2.15,u+.1,34);
   d(x-.12,.1,u-.025,x+.12,2.15,u+.025,35);
  }
  // Two facing banquettes leave a through passage in the middle.
  const v=.6375*e;
  d(-.625,.1,v-.135,.625,.402,v+.135,35);
  d(-.675,.402,v-.2,.675,.492,v+.2,39);
  d(-.65,.492,e*.825-.025,.65,.84,e*.825+.025,39);
  const x=.9375*e;
  for(const j of [-1,1]){
   const b=.62*j;
   d(x-.0375,.1,b-.10,x+.0375,2.15,b+.10,34);
  }
  if(i===0)continue;
  d(x-.0375,.1,-.52,x+.0375,.48,.52,enamel);
  d(x-.0375,.48,-.52,x+.0375,.525,.52,55);
  for(const j of [-1,1]){
   const u=.275*j;
   d(x-.0125,.525,u-.2475,x+.0125,2.075,u+.2475,10);
   d(x-.04375,.925,j*.09375-.016,x+.04375,1.1875,j*.09375+.016,55);
  }
  d(x-.0375,2.075,-.52,x+.0375,2.15,.52,35);
  d(x-.0375,.525,-.025,x+.0375,2.075,.025,54);
  if(e>0){
   const badge=pen(X+.975,y-2.55,z,1);
   badge(-.245,.15,0,.245,.425,.01875,35);
   letters(badge,String(i+1).padStart(2,'0'),0,.20,.01875,.025,39,1,.0125);
   details.push(...badge.take());
  }
 }
 const runs=stock(d.take().concat(details).sort((a,b)=>+(a[6]===10)-+(b[6]===10)));
 for(const q of runs)q[8]=q[6]===10||q[6]===47?.36:q[6]===39?.58:.092;
 const n=s.add('trim',runs,f,1,{tag:'Observation cabin '+(i+1)});n.glazed=true;
}
function landing(s,f){
 const d=pen(X);
 for(const e of [-1,1]){
  const x=1.8125*e;
  d(x-.7625,.15,-4.45,x+.7625,.4875,4.45,6);
  for(let j=0;j<36;j++){
   const z=j*8.9/36-4.45;
   d(x-.7625,.4875,z,x+.7625,.60,z+.232,9);
  }
  const a=e*2.875;
  d(a-.30,.15,-1.8,a+.30,.30,1.8,28);
  d(2.725*e-.15,.30,-1.8,2.725*e+.15,.45,1.8,28);
  for(const sign of [-1,1]){
   const v=sign*4.39;
   d(x-.76,.60,v-.034,x+.76,1.54,v+.034,47);
   d(x-.76,1.54,v-.045,x+.76,1.625,v+.045,55);
   if(e>0&&sign>0)continue;
   const w=2.46*e;
   for(const z of [1.84,3.10,4.32])
    d(w-.04,.60,z*sign-.04,w+.04,1.545,z*sign+.04,35);
   const z=3.08*sign;
   d(w-.02,.60,z-1.20,w+.02,1.54,z+1.20,10);
   d(w-.05,1.54,z-1.24,w+.05,1.625,z+1.24,55);
  }
  if(e>0){
   d(2.575,.15,1.8,3.175,.30,4.45,28);
   d(2.575,.30,1.8,2.875,.45,4.45,28);
  }
  s.add('trim',stock(d.take()),f,0,{tag:'Boarding platform'});
 }
 const g=pen(X+2.16,0,0,1);
 for(const e of [-1,1]){
  const x=1.6*e;
  g(x-.075,1.51,-.13,x+.075,2.94,.13,35);
  g(x-.1375,.6,-.155,x+.1375,1.438,.155,54);
  g(x-.09,1.438,-.115,x+.09,1.51,.155,53);
  g(x-.045,1.6,.13,x+.045,2.92,.165,18);
 }
 g(-1.94,3,-.32,1.94,3.63,.32,35);
 g(-2,2.94,-.36,2,3,.36,55);
 g(-2,3.63,-.36,2,3.71,.36,34);
 g(-1.9,3.71,-.25,1.9,3.79,.25,62);
 const title=raised(g,'BAY EYE',0,3.1125,.32,.375,.20);
 for(const l of title)for(const q of l.stock){q[6]=50;q[8]=.036;}
 const n=g.send(s,'trim',f,0,0,{tag:'Bay Eye ticket gate'});
 mountTitle(s,n,1,title,[]);
}
// A walk-up ticket office at the head of the queue. A silk-lined
// valance sits just above the service opening, clear of the crossing.
function tickets(s,f){
 const g=pen(X+1.86,.6,3.215,1);
 g(-.975,0,-.5625,.975,.075,.5625,35);
 for(const e of [-1,1]){
  const x=.93*e;
  for(const j of [-1,1]){
   const z=.515*j;
   g(x-.045,.075,z-.045,x+.045,2.175,z+.045,34);
  }
  g(x-.0375,.075,-.47,x+.0375,.825,.47,62);
  g(x-.0125,.825,-.47,x+.0125,2.175,.47,10);
 }
 g(-.885,.075,-.535,.885,2.175,-.47,35);
 g(-.885,.075,.47,.885,.742,.54,62);
 for(let j=-8;j<=8;j++){
  const x=j*.10;
  g(x-.015,.115,.54,x+.015,.7,.575,34);
 }
 g(-.885,.742,.20,.885,.825,.65,55);
 g(-.885,.825,.475,-.555,2.175,.525,47);
 g(.555,.825,.475,.885,2.175,.525,47);
 g(-.555,1.85,.475,.555,2.175,.525,10);
 for(const e of [-1,1]){
  const x=e*.55;
  g(x-.023,.825,.46,x+.023,2.175,.54,55);
 }
 // Brass till, card terminal and a roll of orange tickets.
 g(-.5,.825,.245,-.11,.966,.528,35);
 g(-.425,.966,.374,-.188,1.11,.475,56);
 g(-.402,1.001,.475,-.201,1.084,.49,53);
 g(.088,.825,.425,.325,.872,.562,35);
 g(.113,.872,.443,.299,.885,.542,54);
 g(.405,.825,.288,.507,.977,.44,31);
 g(.412,.825,.44,.5,.842,.613,39);
 g(-.925,2.175,-.6,.925,2.2375,.7,39);
 g(-1.04,2.2375,-.65,1.04,2.625,.715,35);
 g(-1.075,2.625,-.675,1.075,2.675,.775,55);
 g(-.98,2.675,-.61,.98,2.75,.66,62);
 g(-.81,2.125,.66,.81,2.175,.70,18);
 const title=raised(g,'TICKETS',0,2.325,.715,.2125,.18);
 for(const l of title)for(const q of l.stock){q[6]=18;q[8]=.028;}
 const n=s.add('trim',stock(g.take()),f,0,{tag:'Wheel box office'});
 mountTitle(s,n,1,title,[]);
}
export function wheel(s){
 const f=s.frame('Bay Eye');f.fitted=true;f.x=X;f.z=0;
 bearings(s,f);
 for(let i=0;i<20;i++){circle(s,f,i);cabin(s,f,i);}
 landing(s,f);tickets(s,f);
}
