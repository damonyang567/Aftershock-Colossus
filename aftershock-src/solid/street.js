import {sidewalks} from './curbs.js';
import {lamp} from './standards.js';
import {tree} from './arbor.js';
import {pen,cylinder,bench,stock} from './kit.js';
import {merge,properties} from './runs.js';
import {hash} from './matter.js';
import {hydrants} from './foundry.js';
import {legend,grating,accessCover,hydrant} from './streetworks.js';
import {car,truck} from './vehicle.js';
import {cartOrigin} from './porterFinish.js';
import {porterCart} from './porter.js';
function add(s,runs,kind='road'){return s.add(kind,runs,null,0,{pinned:kind==='road'});}
function streets(s){
 const d=pen();
 // Granular subgrade, base course, wearing course. A crater in a road
 // does not punch a hole through the world, or erase a whole city block.
 for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){
  const x=16*i,z=16*j;
  d(x,-1.87,z,x+16,-1.54,z+16,1);
  d(x,-1.54,z,x+16,-.269,z+16,2);
  d(x,-.269,z,x+16,-.087,z+16,16);
  d(x,-.087,z,x+16,0,z+16,4);
  add(s,d.take()).paving=true;
 }
 sidewalks(s);
 for(const [x,z] of [[3.52,-5.11],[-12.33,-5.11],[20,5.12],[7,5.12],[-13,5.1],[27,-5.11],[29,5.11]]){
  grating(s,x,z);
 }
 for(const [x,z] of [[10.3,2.61],[-4.78,-1.111],[17.35,-13.953],[24.24,1.02]]){
  accessCover(s,x,z);
 }
}
function bin(s,x,z){
 const d=pen(x,.15,z);
 cylinder(d,0,0,0,.257,.751,35,12,.192);
 cylinder(d,0,.746,0,.286,.071,29,13,.175);
 d(-.28,.758,-.115,-.23,.968,.115,29);d(.23,.758,-.115,.28,.968,.115,29);
 d(-.274,.965,-.208,.274,1.011,.208,29);
 d.send(s,'prop');
}
// A separate breakaway blade on the same mast as the traffic lights.
// The arrow points down the avenue. Keep the crossing display clear.
function oneWay(n){
 const {x,z,side}=n.pole,d=pen(x,3.0625,z,side);
 for(const h of [-.1,.1]){
  d(-.025,h-.025,.05,.675,h+.025,.0875,54);
 }
 d(.0875,-.2,.0875,1.5125,.2,.1125,41);
 d(.1,-.1875,.1125,1.5,.1875,.125,56);
 // Raised black letters within a stamped arrow. The arrow stops
 // short of the rim; both mounting holes stay outside the legend.
 d(.175,-.1125,.125,1.225,.1125,.1375,41);
 for(let i=0;i<13;i++){
  const h=(13-i)*.0125;
  d(1.225+i*.0168,-h,.125,1.225+(i+1)*.0168,h,.1375,41);
 }
 legend(d,'ONE',18,-7,.1375,9,14,56,3);
 legend(d,'W',58,-7,.1375,12,14,56,3);
 legend(d,'AY',73,-7,.1375,9,14,56,3);
 for(const x of [.125,1.46])d(x-.0125,-.0125,.125,x+.0125,.0125,.1375,54);
 const plate=merge(d.take()),fraction=3.2/properties(plate).kg;
 for(const a of plate){a[7]=0;a[8]=fraction;a[9]=26;n.runs.push(a);}
 n.data=properties(n.runs);n.bounds=n.data.bounds;
}
// A bell cart parked to the side of the hotel doors. The four casters,
// carpeted deck, brass bows and strapped cases can all be cut away.
function bellCart(s){
 const d=pen(...cartOrigin);
 d(-.5875,.15,-.325,.5875,.1875,.325,37);
 d(-.5625,.1875,-.3,.5625,.225,.3,55);
 d(-.55,.225,-.2875,.55,.25,.2875,38);
 for(const z of [-.225,.225]){
  for(const k of [-1,1]){
   const x=k*.4875;
   d(x-.0375,0,z-.025,x+.0375,.025,z+.025,37);
   d(x-.0625,.025,z-.025,x+.0625,.1,z+.025,37);
   d(x-.0375,.1,z-.025,x+.0375,.125,z+.025,37);
   for(const u of [-.0375,.025])d(x-.025,.0375,z+u,x+.025,.0875,z+u+.0125,54);
   d(x-.025,.125,z-.025,x+.025,.15,z+.025,11);
   d(x-.0375,.25,z-.0375,x+.0375,.35,z+.0375,55);
   d(x-.025,.35,z-.025,x+.025,1.325,z+.025,55);
   // Successive shoulders of the arch share a face at each rise.
   let u=.4875,y=1.325;
   for(let j=1;j<=10;j++){
    const v=.4875-.004*j*j,h=1.325+.055*j-.002*j*j;
    d((k>0?v:-u)-.025,y,z-.025,(k>0?u:-v)+.025,h,z+.025,55);
    u=v;y=h;
   }
  }
  d(-.1125,1.675,z-.025,.1125,1.725,z+.025,55);
 }
 d(-.05,1.675,-.2,.05,1.725,.2,55);
 d(-.025,1.725,-.025,.025,1.7875,.025,55);
 cylinder(d,0,1.7875,0,.0625,.0875,55,6);
 d(-.0375,1.875,-.0375,.0375,1.9,.0375,55);
 for(const [x,h,m] of [[-.2125,.925,33],[.2125,1.0875,38]]){
  d(x-.1875,.25,-.15,x+.1875,h,.15,m);
  for(const sign of [-1,1]){
   const u=x+sign*.125;
   d(u-.01875,.25,.15,u+.01875,h,.1625,40);
   d(u-.025,h-.125,.1625,u+.025,h-.075,.175,55);
   d(u-.01875,h,-.15,u+.01875,h+.0125,.1625,40);
   const v=x+sign*.075;
   d(v-.0125,h,-.0125,v+.0125,h+.0625,.0125,55);
  }
  d(x-.0875,h+.0625,-.0125,x+.0875,h+.0875,.0125,40);
  d(x+.0375,h-.1375,.15,x+.1,h-.025,.1625,57);
 }
 const runs=merge(d.take()),fraction=54/properties(runs).kg;
 for(const a of runs)a[8]=fraction;
 s.porter=porterCart(s.add('prop',runs,null,0,{tag:'Bell cart'}));
}
function fuel(s,x,z){
 const d=pen(x,.15,z);
 cylinder(d,0,0,0,.281,.874,17,10);
 // Fit each rolled hoop around the drum, outside its filled profile.
 const drum=d.take();
 for(const a of [.025,.319,.568,.831])cylinder(d,0,a,0,.315,.035,30,12,.274);
 const hoops=merge(stock(d.take(),drum));
 d(-.184,.356,.269,.184,.546,.288,22);d(-.021,.393,.287,.021,.521,.304,37);
 s.add('prop',drum.concat(hoops,d.take()));
}
function garden(s){
 const d=pen(-25.82,.15,-6.55);
 for(const [l,h] of [[-.08,5.075],[7.45,12.58]]){
  d(l+.169,0,-.197,h-.169,.747,.197,7);d(l+.169,.747,-.24,h-.169,.829,.24,28);
  for(const x of [l,h]){
   d(x-.169,0,-.209,x+.169,1.11,.209,26);
   d(x-.21,1.11,-.26,x+.21,1.219,.26,28);
  }
  d.send(s,'wall');
  for(let j=0;j<25;j++){
   const u=l+(h-l)*j/25;
   d(u,.829,-.151,u+(h-l)/25,.97+.168*hash(j,h|0,1),.167,j%5?14:58);
  }
  d.send(s,'trim');
 }
}
export function street(s,entrance){
 streets(s);garden(s);
 for(const [x,z,side,traffic,name] of [[8.08,-5.91,0,true,'KING ST'],[19.53,5.89,2,true,'KING ST'],[19.58,-5.93,3,true,'8 AVE'],[8.12,6.17,1,true,'8 AVE'],[-13,-5.96,0,false],[-27.94,-5.96,0,false],[-8.4,5.87,2,false],[31.2,-5.97,0,false],[8,-21.58,1,false],[19.57,-21.62,3,false],[8,21.33,1,false],[19.69,20.64,3,false]]){
  // On the practice corner the arm faces up the sidewalk. A lamp
  // projecting over this lane catches the roof of the airborne cab.
  const toward=entrance&&x===19.57&&z===-21.62?2:side;
  const n=lamp(s,x,z,toward,traffic,name);
  if(traffic&&side===1)oneWay(n);
 }
 // Boulevard crowns are pruned for clearance above transit. The two trees
 // in the deep western recess grow out and up toward the opening.
 for(const [x,z,v,wall,leader] of [[-9.53,-6.21,1.04],[-27.44,-10.6,.97],[-14.38,-19.98,1.2],[7.638,-16.47,1.05,-1],[19.84,-10.53,.89,1],[19.86,-20.18,1.11,1],[-1.52,6.137,1.15,0,2.63],[-16.38,6.15,1.21],[26,6.18,.971],[6.72,13.49,1.12],[8,-24.1,1.09],[-27.42,13.52,1.22],[35.79,-6.11,1.15],[21.19,23.72,.99]])tree(s,x,z,Math.floor(31*x+136*z),v,wall,leader,x>-27);
 for(const [x,z] of hydrants)hydrant(s,x,z);
 for(const [x,z] of [[4.145,-6.057],[-7.212,-6.21],[20.12,-13.02],[-10.87,7.26]])bin(s,x,z);
 for(const x of [-5.9,-16.34,27.6]){
  const d=pen(x,.15,x===-16.34?-6.045:-6.612);bench(d,0,0,0);d.send(s,'prop');
 }
 for(let j=0;j<4;j++)fuel(s,23.42+j*.698,8.612);
 car(s,-3.51,-3.83,0,31,true);
 // Face up one-way Eighth. Keep the cab behind the stop bar and the
 // west ramp clear, with the saloon in the next bay down the curb.
 car(s,9.85,12.8125,1,31,true);car(s,-15.16,-3.844,0,33,false,true);
 if(typeof entrance==="function")entrance(s);else car(s,10.034,-13.46,3,34);
 car(s,17.711,-19.89,1,32);
 car(s,2.21,3.971,2,35);car(s,-7.37,3.91,2,32);
 car(s,25.362,3.613,2,34,true);car(s,9.85,19.15,1,56);
 truck(s,26.93,-3.809,0);truck(s,17.625,19.675,1);
 bellCart(s);
}
