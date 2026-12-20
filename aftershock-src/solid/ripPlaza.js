import {pen,cylinder,bench,gauges,stock} from './kit.js';
import {sine,cosine} from './scalar.js';
import {sequence} from './matter.js';
import {valve} from './reservoir.js';

// The paired walks frame the view of the Spires from the sea. The
// promenade, fountain bowls, trees and benches can all be hit separately.
function palm(s,x,z,seed){
 const r=sequence(Math.imul(seed,2654435761)),d=pen(x,.175,z),h=4.95+r()*2.23+(x>27?.83:0),lean=(r()-.5)*.53;
 for(let i=0;i<21;i++){
  const t=i/21,dx=lean*t*t,w=.185-.084*t+.029*(i%2);
  d(dx-w,t*h,-w,dx+w,(i+1)/21*h,w,i%4===0?8:15);
 }
 // Dark fruit tucked into the crown and a lighter rim above the canopy.
 for(let i=0;i<3;i++){
  const u=lean+.2*cosine(i*2.095),v=.2*sine(i*2.095);
  d(u-.1,h-.38,v-.1,u+.1,h-.08,v+.1,i===1?9:40);
 }
 for(let j=0;j<17;j++){
  const a=j*2.39996+seed,c=cosine(a),v=sine(a),high=j%3;
  // The lower fronds hang in shade below a broad sun-facing crown.
  const len=1.98+.145*r()-.17*high,arch=2.15+.6*high+.32*r();
  const fall=3.53-.54*high+.38*r(),lit=c*.5+v*.866>0;
  // Keep extra segments along the long, drooping lower fronds.
  const steps=10-high;
  for(let k=0;k<steps;k++){
   const t=(k+.5)/steps,reach=t*len;
   const y=h-.1+arch*t-fall*t*t;
   const w=.102+.149*sine(t*3.14159);
   const u=lean+c*reach,b=v*reach;
   const dy=.048+Math.abs(arch-2*fall*t)/(2*steps);
   const green=k<2||high===0&&k>5?42:high===2||lit&&high===1&&k<9?58:14;
   d(u-w,y-dy,b-w,u+w,y+dy,b+w,green);
   // A drooping blade on each side breaks up the broad, sunlit spine.
   if(k===4||k===steps-3){
    const offset=k===4?.255:-.255,x=u+v*offset,z=b-c*offset;
    d(x-.13,y-dy-.218,z-.13,x+.13,y-dy+.054,z+.13,high===2?14:42);
   }
  }
 }
 d.send(s,'tree');
 const p=pen(x,.175,z);
 for(const e of [-1,1]){
  const a=e*.77;
  p(a-.09,0,-1.56,a+.09,.1,1.56,43);
  p(a-.09,.1,-1.56,a+.09,.4,1.56,28);
  p(a+.0975*e-.0075,.3375,-1.56,a+.0975*e+.0075,.375,1.56,55);
  p(a-.12,.4,-1.59,a+.12,.47,1.59,51);
  p(-.68,0,e*1.45-.11,.68,.1,e*1.45+.11,43);
  p(-.68,.1,e*1.45-.11,.68,.4,e*1.45+.11,28);
  p(-.65,.4,e*1.45-.11,.65,.47,e*1.45+.11,51);
  p(-.68,0,e*.82-.52,.68,.33,e*.82+.52,2);
  // Carry the flower colour over the rim where it can be seen from the bay.
  for(const side of [-1,1]){
   const u=side*.808;
   p(u-.227,.408,e*.76-.39,u+.227,.735,e*.76+.39,42);
   p(u-.164,.735,e*.76-.29,u+.164,.927,e*.76+.29,38);
  }
  for(let k=0;k<12;k++){
   const u=(k%4-1.5)*.31,b=e*(.46+.348*Math.floor(k/4)),y=.58+r()*.23+(k<4?.34:k<8?.14:0);
   p(u-.157,.33,b-.174,u+.157,y,b+.174,k<4?42:k<8?14:58);
   if(k%3!==1)p(u-.113,y,b-.107,u+.113,y+.13,b+.107,k%5?38:39);
  }
 }
 p.send(s,'prop',null,0,-1,{tag:'Palm parterre'});
}
function lantern(s,x,z){
 const d=pen(x,.175,z);
 // Stepped blackened iron, bronze collars and a frosted four-sided lamp.
 for(const [a,b,w,m] of [[0,.12,.20,43],[.12,.2,.145,55],[.2,.51,.114,29],
  [.51,.56,.125,55],[.56,2.49,.056,29],[2.49,2.6,.09,55],[2.6,2.68,.198,29],
  [2.68,3.09,.143,18],[3.09,3.16,.225,29],[3.16,3.23,.158,55],[3.23,3.3,.099,29],
  [3.3,3.44,.042,55]])d(-w,a,-w,w,b,w,m);
 d.send(s,'prop',null,0,-1,{tag:'Quay lantern'});
}
function basin(s){
 const d=pen(26.95,.175,6);
 // A slate and brass compass rose set into the paving around the fountain.
 cylinder(d,0,0,0,3.53,.0125,43,44,3.08);
 cylinder(d,0,.0125,0,3.45,.0125,55,36,3.37);
 for(let j=0;j<16;j++){
  const a=j*3.14159265/8,u=3.22*cosine(a),v=3.22*sine(a),w=j%4?.065:.12;
  d(u-w,.0125,v-w,u+w,.025,v+w,j%4?55:18);
 }
 s.add('road',d.take(),null,0,{pinned:true});
 cylinder(d,0,0,0,3.02,.12,20,48);
 cylinder(d,0,.12,0,2.83,.12,28,48);
 cylinder(d,0,.24,0,2.62,.29,35,48,2.36);
 cylinder(d,0,.53,0,2.68,.085,55,48,2.36);
 cylinder(d,0,.615,0,2.7,.065,28,48,2.3);
 cylinder(d,0,.24,0,2.35,.30,62,48,.68);
 cylinder(d,0,.54,0,2.35,.025,10,48,.68);
 cylinder(d,0,.24,0,.67,.49,20,20);
 cylinder(d,0,.73,0,.77,.085,55,20);
 valve(d.send(s,'prop',null,0,-1,{tag:'Tidal court'}),26.95,.75,7.15,845);
 // Twisted twin blades echo the asymmetrical bronze tower crowns.
 for(const e of [-1,1]){
  const p=pen(26.95,.99,6);
  for(let j=0;j<64;j++){
   const t=j/64,a=3.62*t-1.78,w=.215*(1-t)+.079;
   const r=.36+1.07*sine(3.14159*t);
   const u=e*r*cosine(a),v=e*r*sine(a),h=e===1?.109:.093;
   p(u-w,j*h,v-w,u+w,(j+1)*h,v+w,55)[8]=.063;
   // Sea-glass enamel along the face, framed by the exposed bronze edges.
   p(u-w*.7,j*h,v+w,u+w*.7,(j+1)*h,v+w+.05,62)[8]=.12;
   p(u-w,j*h,v+w,u-w*.7,(j+1)*h,v+w+.063,j%10===0?18:24)[8]=.12;
  }
  p.send(s,'prop',null,0,-1,{tag:'Twin tides'});
 }
}
export function plaza(s){
 const d=pen(26.95,.15,6);
 for(let j=0;j<20;j++){
  const v=j*2-20;
  d(-4.94,0,v,4.94,.025,v+1.9875,j%2?45:28);
  for(const e of [-1,1]){
   const a=e*4.04;
   d(a-.19,.025,v,a+.19,.0375,v+1.9875,20);
   d(a-.04,.0375,v,a+.04,.05,v+1.9875,55);
  }
  if(j%5===4)s.add('road',d.take(),null,0,{pinned:true});
 }
 basin(s);
 for(const e of [-1,1])for(let j=0;j<4;j++){
  const v=[-11,-3,15,23][j];
  palm(s,26.95+2.57*e,v,532+17*j+e);
  lantern(s,26.95+3.62*e,v+(j<2?3:-3));
  const b=pen(26.95+2.57*e,.175,v+(j<2?3:-3),e>0?3:1);
  bench(b,0,0,0,2.1);
  s.add('prop',stock(gauges(b.take(),'prop')),null,0,{tag:'Harbor bench'});
 }
}
