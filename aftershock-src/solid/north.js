// Reclaimed wharf on the other side of the block. Everything inside
// the yard is built out of the same removable materials as the street.
import {sign,hang} from './signFittings.js';
import {pen,cylinder} from './kit.js';
import {relay} from './relay.js';
import {truck,car} from './vehicle.js';
import {kingHydrant} from './foundry.js';
import {hydrant} from './streetworks.js';
import {lamp} from './standards.js';
import {tree} from './arbor.js';
import {sequence,hash} from './matter.js';
import {merge} from './runs.js';

function pier(s){
 const d=pen();
 for(let i=-4;i<4;i++)for(let j=-10;j<-4;j++){
  const x=i*16,z=j*16;
  d(x,-1.87,z,x+16,-1.54,z+16,1);
  d(x,-1.54,z,x+16,-.269,z+16,2);
  d(x,-.269,z,x+16,-.087,z+16,16);
  if(j===-5){
   d(x,-.087,z,x+16,0,z+16,4);
   for(let n=0;n<4;n++)d(x+4*n+.59,0,-73.09,x+4*n+2.81,.0125,-72.98,22);
   d(x,0,-79.47,x+16,.0125,-79.36,23);
   d(x,0,-65.43,x+16,.0125,-65.32,23);
  }else{
   d(x,-.087,z,x+16,0,z+16,44);
   for(let v=0;v<4;v++)for(let u=0;u<4;u++){
    const a=x+4*u,b=z+4*v;
    const cut=hash(a,b,784);
    // The yard is poured concrete. Repairs expose aggregate under
    // hairline joints. A change in mix is subtle across each pour.
    d(a,0,b,a+3.986,.15,b+3.986,cut>.958?6:5)[10]=6;
   }
  }
  s.add('road',d.take(),null,0,{pinned:true});
 }
}
function jersey(s,x,z,side,i){
 const d=pen(x,0,z,side);
 d(-1.559,0,-.301,1.559,.159,.302,5);
 for(let j=0;j<12;j++){
  const w=.286-j*.0149;
  d(-1.559,.157+j*.028,-w,1.559,.186+j*.028,w,5);
 }
 d(-1.559,.493,-.109,1.559,.872,.112,5);
 for(const a of [-1.04,1.04]){
  d(a-.102,.871,-.037,a+.102,.969,.037,29);
  d(a-.141,.586,.111,a+.142,.814,.127,i%3?23:38);
 }
 d.send(s,'prop');
}
function fence(s,x,z,side,k){
 for(let i=0;i<k;i++){
  const d=pen(x,.15,z,side),u=i*3.13,t=i%11===4;
  d(u-.39,0,-.239,u+.39,.139,.256,5);
  const post=d(u-.046,.139,-.042,u+.047,2.281,.066,11);
  for(const y of [.28,1.96])d(u,y,-.062,u+3.13,y+.074,-.018,11);
  // Keep the post one cell proud of the sheet and first fold after rotation.
  function proud(run,face){
   if(post[face]!==run[face])return;
   const axis=face%3,step=face<3?-1:1;
   post[axis]+=step;post[axis+3]+=step;
  }
  proud(d(u,.169,.025,u+3.13,2.156,.063,t?35:36),[5,3,2][side]);
  for(let j=0;j<25;j++){
   const a=u+.1252*j;
   const rib=d(a,.169,.063,a+.044,2.156,.091,t?35:36);
   if(!j)proud(rib,[3,2,0][side]);
  }
  const title=[];
  if(t){
   d(u+.104,.61,.092,u+3.011,1.741,.124,41);
   title.push(...sign(d,'NORTH',u+1.55,1.183,.125,.064,29,1,.0125));
   title.push(...sign(d,'PIER',u+1.554,.697,.125,.059,35,1,.0125));
  }
  const runs=d.take();for(const a of runs)if(a[6]!==5)a[8]=a[6]===11?.147:.038;
  const fence=s.add('prop',runs);
  if(t)hang(s,fence,side,title);
 }
}
// Stockpiles with irregular toes. Columns are fused only across equal
// heights so an arbitrary drill or crater still exposes the strata.
function fill(s,x,z,rx,rz,h,seed){
 const d=pen(x,.15,z),rnd=sequence(seed);
 for(let j=-rz;j<rz;j+=.227)for(let i=-rx;i<rx;i+=.216){
  const t=Math.sqrt(i*i/(rx*rx)+j*j/(rz*rz));
  const depth=(1-t)*h+(.23*rnd()-.099)+.18*hash(Math.floor(i),Math.floor(j),seed);
  if(depth<.043)continue;
  const level=Math.round(depth*16)/16;
  d(i,0,j,i+.216,level,j+.227,rnd()<.78?16:rnd()<.65?44:5);
 }
 s.add('road',merge(d.take()),null,0,{pinned:true});
}
function cabins(s,x,z,side,c){
 const d=pen(x,.15,z,side);
 for(const h of [0,2.39]){
  d(-5.87,h,-1.448,5.87,h+.139,1.448,11);
  d(-5.87,h+2.252,-1.448,5.87,h+2.39,1.448,54);
 }
 // Lap the end skins over the floor bands and tuck the rear sheet behind them.
 d(-5.845,.139,-1.395,5.845,4.64,-1.332,c);
 for(const j of [-1,1]){
  const u=j*5.8225;d(u-.065,.139,-1.343,u+.066,4.673,1.413,c);
 }
 for(let k=0;k<2;k++){
  const b=k*2.39;
  for(let j=0;j<6;j++){
   const u=-5.841+j*1.948;
   d(u,b+.139,1.304,u+1.948,b+.82,1.402,c);
   d(u,b+1.866,1.304,u+1.948,b+2.252,1.402,c);
   d(u,b+.82,1.304,u+.27,b+1.866,1.402,c);
   d(u+.27,b+.82,1.304,u+1.948,b+1.866,1.337,47);
   d(u+1.042,b+.82,1.337,u+1.136,b+1.866,1.392,54);
   d(u+.27,b+.793,1.383,u+1.948,b+.855,1.496,11);
  }
 }
 const runs=d.take();for(const a of runs)if(a[6]!==47)a[8]=.091;
 s.add('prop',runs);
}
function cones(s,x,z,k,dir){
 for(let i=0;i<k;i++){
  const d=pen(x+dir*i*2.16,0,z);
  d(-.196,0,-.192,.196,.038,.192,37);
  for(let j=0;j<14;j++)cylinder(d,0,.038+j*.045,0,.146-j*.009,.046,j===6||j===7||j===11?41:38,6);
  const runs=d.take();for(const a of runs)a[8]=a[6]===37?.47:.064;
  s.add('prop',runs);
 }
}
export function north(s){
 pier(s);
 const station=relay(s);
 for(let j=0;j<36;j++)if((j<10||j>13)&&(j<25||j>27)){
  jersey(s,-56+j*3.195,-79.12,0,j);
 }
 for(const x of [-50,-24,4,38,54])lamp(s,x,-80.81,0);
 // Set the first tree back from Ladder 17's painted turnout.
 for(const x of [-48,-41,-26.5,-21,-15,-9,37,54])tree(s,x,x===-48?-59.25:-60.7,7804+Math.round(x),1.09);
 cones(s,-7.12,-78.18,6,1);cones(s,36.47,-78.049,5,-1);
 for(const x of [-55.16,-36.14,-17.15])cabins(s,x,-106.18,0,x< -41?33:34);
 cabins(s,-22.19,-88.13,1,35);
 cabins(s,42.61,-135.17,3,34);
 fence(s,-61.82,-81.181,1,20);
 fence(s,-56.1,-81.07,0,13);
 fence(s,55.66,-151.04,2,35);
 fill(s,-4.21,-82.46,6.232,2.29,1.48,412);
 fill(s,42.68,-93.66,6.18,4.12,2.291,346);
 fill(s,-9.97,-129.04,5.72,4.19,2.77,742);
 fill(s,-27.35,-116.42,4.63,4.95,2.32,974);
 truck(s,28.62,-75.11,0);
 // The curbside row is staggered, leaving the full through lane
 // open for trucks. The cab sits beyond the last driveway.
 car(s,-36.185,-40.27,3,36,false,true);
 car(s,-36.215,-45.995,3,33);
 car(s,-30.14,-58.77,1,31,true);
 tree(s,-38.62,-40.36,7809,1.22,0,1.72);
 tree(s,-38.27,-49.02,589,1.17,0,1.81);
 tree(s,-38.14,-55.91,4026,1.09,0,1.33);
 tree(s,-28.20,-46.77,4012,1.07,1,1.54);
 lamp(s,-38.07,-44.74,1);
 hydrant(s,...kingHydrant,true);
 lotFence(s);
 return station;
}


// Cast railings between brick piers separate the public walk from
// the freight lot. Each panel can give way on its own.
function lotFence(s){
 for(let j=0;j<7;j++){
  const d=pen(-41.31,.15,-35.37-j*3.25,1);
  d(-.17,0,-.17,.17,1.66,.17,7);
  d(-.205,1.66,-.205,.205,1.76,.205,28);
  d(-.16,1.76,-.16,.16,1.805,.16,28);
  if(j!==2){
   d(.17,.0,-.115,3.08,.285,.115,7);
   d(.17,.285,-.152,3.08,.35,.152,28);
   for(const h of [.456,1.251,1.429])d(.17,h,-.022,3.08,h+.047,.022,29);
   for(let k=0;k<20;k++){
    const a=.25+k*.145;
    d(a-.0125,.35,.022,a+.0125,1.556,.047,29);
   }
  }
  d.send(s,'prop');
 }
 const edge=pen(-41.31,.15,-58.12);
 edge(-.17,0,-.17,.17,1.66,.17,7);
 edge(-.205,1.66,-.205,.205,1.76,.205,28);
 edge(-.16,1.76,-.16,.16,1.805,.16,28);
 edge.send(s,'prop');
}
