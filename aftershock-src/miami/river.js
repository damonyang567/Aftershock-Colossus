// Brickell's tidal reach runs between the two downtown quays. A pier
// section is independent of the road deck next to it. Take out its
// piles and that part of the boardwalk, including the lamps, can drop.
import {pen,gauges,stock,letters} from '../solid/kit.js';
import {sloop} from '../solid/marinaSails.js';
import {riverFuel,shipwright} from './marina.js';
import {lowTide} from './card.js';
const both=[-1,1];
const quays=[
 [-110,4,1.064,35,62,33,'Seabird'],
 [-13,3,0,0,0,0,'Bank Street'],
 [45,4,.947,33,38,31,'Spray'],
 [111,4,.886,34,31,38,'Alba']
];
function attached(s,d,f,tag){
 const bars=stock(gauges(d.take(),'trim'));
 for(const a of bars){
  const m=a[6];
  if(m===18||m===33||m===34||m===35||m===53){
   a[8]=Math.min(a[8]??1,.7/Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2]));
  }
 }
 return s.add('trim',bars,f,1,{bay:0,tag});
}
function section(s,z,name,i,n){
 const f=s.frame(name+' landing '+(i+1));
 const d=pen(-247.5625,-.175,z);
 for(const e of both)for(const g of both){
  const u=1.094*e,v=2.985*g;
  d(u-.154,-3.635,v-.154,u+.154,-.275,v+.154,40);
  d.send(s,'post',f,0,0,{tag:'River piling',strength:11e6});
 }
 // Edge planks are separate cuts and the strips have a common top.
 d(-1.5625,-.275,-4,1.5625,-.0875,4,6);
 for(let j=0;j<5;j++){
  const u=-1.5625+j*.625;
  d(u,-.0875,-4,u+.625,0,4,j===0||j===4?9:8);
 }
 const deck=d.send(s,'slab',f,1,0,{tag:'Riverwalk deck'});deck.girder=1.08;
 d(-1.678,-.275,-4,-1.5625,-.058,4,37);
 for(const h of both){
  const t=h*2.84;
  // Each rubber fender sits outboard, beneath the berth cleat.
  d(-1.839,-.924,t-.178,-1.678,-.106,t+.178,56);
  d(-1.853,-.624,t-.19,-1.839,-.512,t+.19,34);
  d(-1.406,0,t-.071,-1.223,.14,t+.071,54);
  d(-1.451,.14,t-.232,-1.18,.209,t+.232,55);
 }
 // Recess the scale lights into a bronze bollard on the outer edge.
 for(const k of [-1,1]){
  const v=k*1.745;
  d(-1.488,0,v-.107,-1.27,.115,v+.107,55);
  d(-1.458,.115,v-.081,-1.298,.562,v+.081,35);
  d(-1.451,.562,v-.074,-1.306,.715,v+.074,18);
  d(-1.469,.715,v-.091,-1.289,.771,v+.091,55);
 }
 attached(s,d,f,'River cleats and quay lights');
 if((i===0||i===n-1)&&!(name==='Alba'&&i===n-1)){
  const t=i===0?-2.29:2.29;
  d(.871,0,t-.225,1.315,.289,t+.225,28);
  d(.963,.289,t-.124,1.226,.581,t+.124,55);
  d(1.03,.581,t-.063,1.157,3.26,t+.063,35);
  d(.841,3.26,t-.234,1.342,3.337,t+.234,55);
  d(.91,3.337,t-.176,1.273,3.815,t+.176,18);
  d(.814,3.815,t-.25,1.366,3.922,t+.25,35);
  d(1.01,3.922,t-.089,1.171,4.058,t+.089,55);
  for(const e of both){
   const v=t+e*.178;
   d(1.066,.968,v-.029,1.121,2.94,v+.029,55);
  }
  d(1.052,.915,t-.24,1.139,1.012,t+.24,55);
  d(1.052,2.914,t-.24,1.139,3.025,t+.24,55);
  attached(s,d,f,'Riverwalk lantern');
 }
 if(name==='Alba'&&i===n-1)riverFuel(s,f,-247.49,z);
 // Two light steel ladders at the ends of each landing. Keep the
 // rung tops below the deck and the front clear of the boat and chocks.
 if(i===0||i===n-1){
  const sign=i===0?-1:1;
  for(const x of [-.81,-.18]){
   d(x-.043,-1.853,sign*4.146-.043,x+.043,.611,sign*4.146+.043,54);
   d(x-.043,.537,sign*3.86-.25,x+.043,.611,sign*3.86+.25,54);
   d(x-.043,0,sign*3.673-.041,x+.043,.537,sign*3.673+.041,54);
  }
  for(let k=0;k<6;k++){
   const h=-.165-.31*k;
   d(-.79,h-.026,sign*4.146-.051,-.2,h+.026,sign*4.146+.051,54);
  }
  attached(s,d,f,'Swimming ladder');
 }
}
export function riverwalk(s){
 for(const [z,n,scale,hull,cloth,trim,name] of quays){
  for(let i=0;i<n;i++)section(s,z+8*(i-(n-1)*.5),name,i,n);
  if(scale)sloop(shipwright(s),-252.24,z,name==='Spray'?2:0,scale,hull,cloth,trim,name,lowTide);
 }
}
// The lights and letters are part of the span. The opening stays clear
// for a high cab, even when the road passes under the stepped haunches.
export function greeting(name,j,spans){
 if(name==='Brickell'&&j===0)return 'BRICKELL';
 if(name==='Ocean South'&&j===spans-2)return 'MIAMI';
 if(name==='Rickenbacker'&&j===0)return 'KEY';
 return '';
}
export function portal(s,d,f,title,half){
 const reach=half-.48,cap=title==='KEY'?33:35;
 const seam=title==='MIAMI'?52:53;
 for(const e of both){
  const t=e*reach;
  // The pier is founded on the slab in a break in the coping.
  d(-.85,0,t-.466,.85,.285,t+.466,28);
  d(-.768,.285,t-.428,.768,.81,t+.428,6);
  d(-.78,.81,t-.438,.78,.923,t+.438,55);
  d(-.649,.923,t-.359,.649,7.93,t+.359,34);
  for(const side of both){
   const lo=side===1?.649:-.722,hi=side===1?.722:-.649;
   d(lo,1.204,t-.218,hi,7.541,t+.218,cap);
   for(const k of [-1,0,1]){
    const u=t+k*.133;
    d(side*.743-.021,1.41,u-.033,side*.743+.021,7.29,u+.033,k?55:18);
   }
  }
  for(let j=0;j<3;j++){
   const a=.775-j*.136,b=.467-j*.08,y=7.93+j*.43;
   d(-a,y,t-b,a,y+.329,t+b,28);
   d(-a-.044,y+.329,t-b-.044,a+.044,y+.43,t+b+.044,j===0?55:cap);
  }
  d(-.19,9.22,t-.139,.19,10.065,t+.139,18);
  d(-.251,10.065,t-.19,.251,10.166,t+.19,55);
  d(-.047,10.166,t-.047,.047,10.844,t+.047,55);
  // Fan-folded springers. The abutment faces the water.
  for(let k=0;k<5;k++){
   const a=reach-.359-k*.272,b=a-.272;
   const y=5.3+.772*(1-Math.pow((4-k)*.25,1.88));
   d(-.46,y-.085,Math.min(e*a,e*b),.46,y,Math.max(e*a,e*b),55);
   d(-.414,y,Math.min(e*a,e*b),.414,6.16,Math.max(e*a,e*b),28);
  }
 }
 const a=reach-.359;
 d(-.529,6.16,-a,.529,6.313,a,55);
 d(-.44,6.313,-a,.44,7.54,a,cap);
 d(-.53,7.54,-a,.53,7.703,a,28);
 for(const e of both){
  const face=(l,b,n,r,t,h,m)=>d(Math.min(e*n,e*h),b,Math.min(-e*l,-e*r),
    Math.max(e*n,e*h),t,Math.max(-e*l,-e*r),m);
  for(let i=0;i<3;i++)for(const g of both){
   const l=.326+.35*title.length+i*.26;
   face(Math.min(g*l,g*(a-.145)),6.633+.224*i,.44,Math.max(g*l,g*(a-.145)),6.692+.224*i,.487,55);
  }
  letters(face,title,0,6.567,.44,.1,seam,2,.055);
 }
 attached(s,d,f,title+' causeway lanterns');
}
