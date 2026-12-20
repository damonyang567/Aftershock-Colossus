// Service crane on the west crest and the copper hoods of the two
// watch rooms. The rails follow the same surveyed bow as the roadway.
import {pen,stock,gauges} from './kit.js';
import {dims} from './runs.js';
function datum(x){
 const t=Math.max(0,Math.abs(x)-14);
 return -100+Math.round(t*t*.008*80)/80;
}
function crosses(a,b){
 return a[0]<b[3]&&b[0]<a[3]&&a[1]<b[4]&&b[1]<a[4]&&a[2]<b[5]&&b[2]<a[5];
}
function install(s,d,name){
 const pieces=gauges(d.take(),'prop'),bounds=dims(pieces),joins=[];
 for(const n of s.nodes){
  if(!crosses(bounds,n.bounds))continue;
  for(const a of n.runs)if(crosses(bounds,a))joins.push(a);
 }
 const r=stock(pieces,joins);
 for(const a of r){
  if(a[6]===32||a[6]===31)a[8]=.115;
  // A thin copper weather skin over a hollow, ribbed timber hood.
  if(a[6]===24)a[8]=.034;
  if(a[6]===13)a[8]=.119;
  if(a[6]===29)a[8]=.137;
 }
 s.add('prop',r,null,0,{tag:name});
}
// A light maintenance jib over the west gate can lift the rams out of
// their saddles. Two chords and a folded web cast a broken silhouette.
function jib(d){
 const z=-.12;
 d(-.82,6.21,z-.42,.82,6.4,z+.42,11);
 d(-.56,6.4,z-.37,.56,6.61,z+.37,31);
 d(-.31,6.61,z-.29,.31,7.04,z+.29,11);
 d(-.69,7.04,z-.41,.69,7.19,z+.41,30);
 d(-8.72,7.19,z-.32,2.95,7.34,z+.32,31);
 d(-8.72,7.91,z-.17,2.95,8.02,z+.17,63);
 for(let j=0;j<10;j++){
  const u=-8.62+j*1.14;
  d(u-.046,7.34,z-.13,u+.046,7.91,z+.13,63);
  for(let k=0;k<8;k++){
   const a=u+.046+k*.131,b=7.34+(j%2?7-k:k)*.066;
   d(a,b,z-.067,a+.132,b+.108,z+.067,31);
  }
 }
 // Concrete counterweights hang in a dark steel cradle.
 d(1.37,6.29,z-.49,2.94,6.41,z+.49,11);
 for(let j=0;j<4;j++){
  const a=1.41+j*.375;
  d(a,6.41,z-.44,a+.36,7.19,z+.44,20);
 }
 for(const k of [1.54,2.77]){
  for(const e of [-1,1])d(k-.061,6.41,z+e*.475-.035,k+.061,7.32,z+e*.475+.035,29);
 }
 d(-.135,8.02,z-.13,.135,8.65,z+.13,31);
 d(-.085,8.65,z-.081,.085,9.24,z+.081,11);
 d(-.116,9.24,z-.11,.116,9.41,z+.11,52);
 // A reeved line with a striped hook block over the upstream shoulder.
 d(-7.92,6.92,z-.34,-6.98,7.19,z+.34,11);
 for(const x of [-7.65,-7.24])d(x-.022,4.43,z-.025,x+.022,6.92,z+.025,29);
 d(-7.78,4.08,z-.162,-7.11,4.43,z+.162,31);
 for(const x of [-7.64,-7.36])d(x,4.08,z+.162,x+.127,4.43,z+.18,29);
 d(-7.49,3.83,z-.064,-7.4,4.08,z+.064,11);
 d(-7.49,3.74,z-.064,-7.2,3.83,z+.064,11);
 d(-7.29,3.83,z-.064,-7.2,3.94,z+.064,11);
}
function gantry(s){
 const d=pen(-18,44.2,datum(-18));
 for(const z of [-4.76,.64]){
  // Wheels sit on the parapet. Keep a clear span over both lanes.
  d(-2.48,0,z-.16,2.48,.16,z+.16,11);
  for(const k of [-1,1]){
   const x=1.66*k;
   d(x-.61,.16,z-.19,x+.61,.46,z+.19,29);
   d(x-.64,.46,z-.24,x+.64,.64,z+.24,31);
   d(x-.19,.64,z-.15,x+.19,4.32,z+.15,32);
   for(const h of [-1,1]){
    const a=x+h*.19;
    d(a-.035,.64,z-.2,a+.035,4.32,z+.2,30);
   }
   for(let i=0;i<5;i++){
    const y=3.56+i*.15,w=.2+i*.132;
    d(x-w,y,z-.14,x+w,y+.15,z+.14,32);
   }
  }
  d(-2.34,4.31,z-.29,2.34,4.47,z+.29,29);
  d(-2.48,4.47,z-.31,2.48,5.15,z+.31,32);
  d(-2.52,5.15,z-.35,2.52,5.25,z+.35,31);
  for(let i=-6;i<=6;i++){
   const x=i*.36;
   d(x-.035,4.47,z+.31,x+.035,5.15,z+.39,30);
  }
 }
 for(const k of [-1,1]){
  const x=k*1.66;
  d(x-.31,4.32,-6.45,x+.31,4.45,2.32,29);
  d(x-.225,4.45,-6.45,x+.225,5.15,2.32,32);
  d(x-.32,5.15,-6.45,x+.32,5.24,2.32,31);
  for(let j=0;j<10;j++){
   const z=j*.8-5.99;
   d(x-.27,4.45,z-.045,x+.27,5.15,z+.045,30);
  }
  d(x-.29,4.5,2.32,x+.29,5.08,2.45,29);
  d(x-.18,4.61,2.45,x+.18,4.96,2.49,18);
  d(x-.09,5.24,2.03,x+.09,5.53,2.21,11);
  d(x-.12,5.53,2,x+.12,5.78,2.24,52);
 }
 // Trolley, motor, cable drum with ridged flanges and suspended block.
 d(-2.05,5.25,-.9,2.05,5.44,.68,11);
 d(-1.16,5.44,-.76,1.16,5.57,.62,31);
 d(-.94,5.57,-.64,.94,6.16,.5,30);
 for(let i=-5;i<=5;i++){
  const x=i*.17;
  d(x-.052,5.57,-.68,x+.052,6.21,.54,11);
 }
 for(const k of [-1,1]){
  const x=k*1.02;
  d(x-.08,5.57,-.73,x+.08,6.32,.59,32);
  d(k*.46-.035,1.91,1.77,k*.46+.035,4.32,1.84,29);
 }
 d(-1.97,4.32,1.58,1.97,4.76,2.09,32);
 d(-.63,1.58,1.59,.63,1.91,2.01,31);
 for(let i=-2;i<=2;i++)d(.24*i-.055,1.58,2.01,.24*i+.055,1.91,2.045,56);
 d(-.14,1.31,1.7,.14,1.58,1.91,11);
 d(-.14,1.18,1.7,.32,1.31,1.91,11);
 d(.22,1.31,1.7,.32,1.42,1.91,11);
 // Glazed cab cantilevered on the upstream leg.
 d(-2.23,2.37,-6.45,-.42,2.67,-4.77,32);
 d(-2.15,2.67,-6.35,-.5,4.24,-4.85,47);
 d(-2.24,4.24,-6.47,-.41,4.32,-4.75,31);
 for(const x of [-2.19,-1.35,-.46])d(x-.04,2.67,-6.41,x+.04,4.24,-6.35,11);
 for(const x of [-2.19,-1.35,-.46])d(x-.04,2.67,-4.85,x+.04,4.24,-4.79,11);
 d(-2.22,3.11,-4.85,-.45,3.17,-4.79,11);
 for(const z of [-6.35,-5.61,-4.88])d(-2.21,2.67,z-.035,-2.15,4.24,z+.035,11);
 jib(d);
 install(s,d,'Crest hoist');
}
function watch(s,x){
 const d=pen(x,44.2,datum(x));
 // Stepped hipped roof with a dark soffit and rolled copper ridge.
 d(-2.01,6.51,-6.01,2.01,6.63,2.01,29);
 d(-2.08,6.63,-6.08,2.08,6.73,2.08,24);
 for(let j=0;j<18;j++){
  const r=2.01-.106*j,h=6.73+j*.0525;
  d(-r,h,-4-r,r,h+.0525,r,j%4===0?24:13);
 }
 d(-.115,7.675,-4.18,.115,7.81,.18,24);
 for(const k of [-1,1]){
  const a=k*1.43;
  d(a-.32,0,1.32,a+.32,.31,1.81,20);
  d(a-.27,.31,1.37,a+.27,.46,1.77,28);
  d(a-.205,.46,1.59,a+.205,3.18,1.73,28);
  d(a-.075,.46,1.73,a+.075,3.18,1.76,20);
  // Flared corbels carry the projecting sill across the tower opening.
  for(let j=0;j<10;j++){
   const u=.2+.088*j,v=2.51+.67*Math.sqrt(1-(1-j/10)**2);
   const edge=a-k*u;
   d(edge-.045,v,1.42,edge+.045,3.49,1.73,28);
  }
  d(a-.25,3.22,1.59,a+.25,6.22,1.81,28);
  d(a-.32,3.18,1.59,a+.32,3.54,1.93,20);
  d(a-.32,5.95,1.59,a+.32,6.22,1.93,20);
  d(a-.16,4.28,1.81,a+.16,5.44,1.92,11);
  d(a-.095,4.36,1.92,a+.095,5.35,1.98,18);
 }
 d(-1.64,3.92,1.59,1.64,4.08,1.97,24);
 d(-1.54,5.76,1.56,1.54,5.86,1.69,11);
 d(-1.83,6.12,1.69,1.83,6.22,1.95,30);
 for(let i=-4;i<=4;i++){
  const u=i*.39;
  d(u-.065,5.94,1.56,u+.065,6.12,1.91,24);
 }
 install(s,d,'Crest watch hood');
}
function wing(s,sign){
 const d=pen();
 // The exposed expansion joints step with the deck. A dark drip edge
 // and projecting stone nosing shade the white masonry directly below.
 for(let j=14;j<33;j++){
  const x=sign>0?j:-j-1,z=datum(x+.5);
  d(x,43.61,z+.68,x+1,43.77,z+.805,29);
  d(x,43.77,z+.68,x+1,43.92,z+.875,28);
  d(x,43.92,z+.68,x+1,43.97,z+.738,24);
  if(j%3===0){
   d(x+.31,43.61,z+.805,x+.69,43.77,z+.875,20);
   d(x+.39,43.71,z+.875,x+.61,43.86,z+.965,11);
   d(x+.42,43.71,z+.895,x+.58,43.82,z+.99,18);
  }
 }
 // Slender beacons alternate with the larger maintenance lamps.
 for(const j of [15.5,18.5,24.5,29.5,32.5]){
  const x=sign*j,z=datum(x)+.37;
  d(x-.09,44.2,z-.083,x+.09,44.49,z+.083,29);
  d(x-.042,44.49,z-.042,x+.042,47.13,z+.042,11);
  d(x-.15,47.13,z-.15,x+.15,47.23,z+.15,24);
  d(x-.11,47.23,z-.11,x+.11,47.48,z+.11,18);
  d(x-.16,47.48,z-.16,x+.16,47.55,z+.16,29);
 }
 install(s,d,'Crest cornice');
 for(const j of [21.5,26.5,31.5]){
  const x=sign*j,p=pen(x,44.2,datum(x));
  p(-.15,0,.335,.15,.28,.6625,29);
  p(-.076,.28,.44,.076,2.29,.59,11);
  p(-.121,1.07,.4,.121,1.17,.63,24);
  p(-.105,2.29,.4,.105,2.425,1.05,11);
  p(-.48,2.125,.79,.48,2.29,1.17,29);
  for(const k of [-1,1]){
   const a=k*.225;
   p(a-.175,1.945,.825,a+.175,2.125,1.125,54);
   p(a-.14,1.932,.875,a+.14,1.945,1.123,18);
  }
  p(-.1,2.425,.42,.1,2.55,.62,52);
  install(s,p,'Crest floodlight');
 }
}
export function crest(s){
 gantry(s);
 for(const sign of [-1,1]){watch(s,35*sign);wing(s,sign);}
}
