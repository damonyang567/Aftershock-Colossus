import {metro,streets,squares,newIslands,links} from './metroPlan.js';
import {bin,seat,junction,streetlamp,shelter,feature,meter} from './streets.js';
import {palm} from './palms.js';
import {pen,gauges,cylinder} from '../solid/kit.js';
import {sequence} from '../solid/matter.js';
import {sine as sin,cosine as cos} from '../solid/scalar.js';
import {type} from './craft.js';
import {parasol} from './beach.js';
import {cafeChair,roundtop} from './furniture.js';
import {hydrant} from '../solid/streetworks.js';

function tree(s,x,z,h,key,sign=0){
 const r=sequence(key);
 palm(s,{x,z,h,coast:false,wall:sign,bed:false,wind:sign?-sign*(1.62+.63*r()):r()*2.44-1.22,side:(r()-.5)*1.91,seed:key});
}
function post(s,d,tag,body='prop'){
 const runs=gauges(d.take(),body);
 for(const a of runs)if(a[6]===18||a[6]===53||a[6]===52||a[6]===55)a[8]=.088;
 return s.add(body,runs,null,0,{tag});
}
function planter(s,x,z,half,seed,face=0){
 const d=pen(x,.15,z,face),r=sequence(seed);
 d(-half,0,-.65,half,.293,.65,28);
 d(-half-.0375,.293,-.675,half+.0375,.406,.675,34);
 d(.088-half,.406,-.57,half-.088,.444,.57,40);
 const n=Math.ceil(half*3.67);
 for(let j=0;j<n;j++){
  const u=(j+.5)*2*half/n-half,w=(r()-.5)*.64,h=.69+r()*.42;
  d(u-.183,.444,w-.146,u+.183,h,w+.146,j%3?42:14);
  for(const k of [-1,1]){
   const a=u+.116*k,b=w+.21*k;
   d(a-.185,h-.294,b-.168,a+.185,h+r()*.31,b+.168,k===1?14:58);
  }
 }
 post(s,d,'Sea grape planter');
}

// Relief cut into a separate coloured panel. As a wall comes apart,
// the large arcs, the moon and the horizon break at the actual impact.
function relief(s,x,z,side,i){
 const d=pen(x,.15,z,side),q=i%3,ground=[35,12,46][q];
 d(-4.71,0,-.32,4.71,.32,.36,28);
 d(-4.5,.32,-.193,4.5,4.83,.088,ground);
 const tones=[[38,27,55,12,62,51],[46,35,55,27,38,63],[12,51,27,38,55,35]][q];
 for(let j=0;j<70;j++){
  const a=(j+.5)/70,u=-4.375+j*.125;
  const wave=.81+.72*a+.39*sin(5.6*a+i)+.17*sin(9.81*a);
  const y=1.31+wave;
  d(u,.42,.088,u+.125,y-.47,.126,tones[5]);
  d(u,y-.47,.088,u+.125,y,.126,tones[4]);
  const edge=(u+(q===2?1.35:-1.7))/1.21;
  if(Math.abs(edge)<1){
   const r=Math.sqrt(1-edge*edge);
   d(u,3.21-r*1.21,.127,u+.125,3.21+r*1.21,.164,tones[0]);
  }
 }
 for(let j=0;j<6;j++){
  const x=-4.29+j*.395;
  d(x,.47,.127,x+.221,2.23+cos(j*.85)*.69,.161,tones[(j%3)+1]);
 }
 for(const e of [-1,1]){
  const a=e*4.53;
  d(a-.03,.32,-.207,a+.03,4.875,.129,55);
 }
 d(-4.5,4.83,-.207,4.5,4.875,.129,55);
 post(s,d,'Wynwood mural');
}
// The little tables share the colour of a shop, not its supports.
// A chair, a shade or a loaded table is its own movable object.
function terrace(s,p,sign,side){
 const x=p.x+sign*(p.b+2.07),z=p.z+side*4.29;
 const dye=[38,46,35,38,35,46,38,46][(p.idx+p.zone)%8];
 parasol(s,pen(x,.15,z,3),dye,p.idx%5===0?1:0,x,z);
 const u=x+.718*sign;
 const d=pen(u,.15,z);
 roundtop(d,0,0,28,p.idx%3===1);
 post(s,d,'Espresso and sparkling water','furniture');
 for(const k of [-1,1]){
  const q=pen(u,.15,z+k*.813,k===1?2:0);
  cafeChair(q,0,0,k===1?dye:39);
  post(s,q,'Bentwood chair','furniture');
 }
}
function court(s,q,n){
 const {zone,x,z,key,side}=q;
 const d=pen(x,.15,z,side),r=sequence(key+159);
 // Limestone paving and the grass beds stop short of the entry axis.
 for(const e of [-1,1]){
  const a=4.76*e;
  d(a-2.91,0,-6.195,a+2.91,.044,5.81,3);
  d(a-2.91,0,5.81,a+2.91,.084,6.08,28);
 }
 d(-1.09,0,-6.18,1.09,.024,6.08,28);
 post(s,d,'Public garden','road');
 for(const sign of [-1,1]){
  const u=sign*5.45;
  tree(s,x+1.9,z+u,6.23+3.85*r(),key+sign*127);
  tree(s,x-2.58,z+u,7.61+4.12*r(),key+sign*237);
  seat(s,x+(side===1?4.715:-4.715),z+sign*3.39,side);
  planter(s,x+(side===1?-.317:.317),z+sign*2.946,1.55,key+sign,0);
 }
 if(zone===0||n%3===1){
  relief(s,x+(side===1?-3.85:3.85),z,side,n);
 }else{
  // A bronze sculpture at the meeting point of the paths. The stiff
  // plinth and the smaller stacked ribs take different amounts of force.
  const a=pen(x,.175,z,side);
  cylinder(a,0,0,0,1.651,.22,34,11);
  cylinder(a,0,.22,0,1.196,.465,35,9);
  const m=zone===1?55:zone===2?38:62;
  for(let j=0;j<38;j++){
   const h=.685+.124*j,x=.71*sin(j*.127+n),k=.72*cos(j*.159);
   const l=.96*cos(.051*j),w=.92*sin(.109*j);
   a(x-Math.abs(l)-.19,h,k-Math.abs(w)-.116,x+Math.abs(l)+.19,h+.124,k+Math.abs(w)+.116,j%10===9?55:m);
  }
  post(s,a,'Public sculpture');
 }
}

// A public quay at the ends of streets facing the bay. Both lengths
// have their own anchor, cantilevered end caps and recessed markers.
// Leave room at each end for the steps from the water. Never place
// a railing in a bridge mouth, even after the bridge has broken.
function overlook(s,x,z,dir){
 for(const e of [-1,1]){
  const d=pen(x,0,z,dir),u=2.26*e;
  d(u-2.22,0,-.24,u+2.22,.13,.24,1);
  d(u-2.22,.13,-.213,u+2.22,.177,.213,28);
  for(const a of [u-1.996,u,u+1.996]){
   d(a-.131,.177,-.124,a+.131,.224,.124,29);
   d(a-.052,.224,-.064,a+.052,1.106,.039,36);
   d(a-.124,.819,.078,a+.124,1.003,.128,29);
   d(a-.081,.858,.128,a+.081,.964,.155,31);
  }
  for(let j=0;j<3;j++){
   const h=.387+j*.25;
   d(u-2.156,h,.039,u+2.156,h+.043,.078,54);
  }
  d(u-2.19,1.106,-.087,u+2.19,1.172,.071,29);
  d(u-2.19,1.172,-.077,u+2.19,1.191,.061,54);
  post(s,d,'Quay guardrail');
 }
}
function waterside(s){
 for(let i=0;i<streets.length;i++){
  const [l,t,r,b]=newIslands[i], [xs,zs]=streets[i];
  const land=(x,z,dir)=>{
   for(const [,u,v,len,w,turn] of links){
    if(Math.abs(x-u)<(turn?w:len)*.5+1&&Math.abs(z-v)<(turn?len:w)*.5+1)return;
   }
   const dx=[0,1,0,-1][dir],dz=[1,0,-1,0][dir];
   overlook(s,x+dx*.61,z+dz*.61,dir);
  };
  for(const x of xs){land(x,t,0);land(x,b,2);}
  for(const z of zs){land(l,z,1);land(r,z,3);}
 }
}
// The Key has a broad, planted esplanade on either side of the
// approach. Its shade changes direction at every break for traffic.
function palmWalk(s){
 const xList=[119,127,135,156,163,171,179,189,214,223,231,239,260,269];
 for(const z of [250,312]){
  for(const e of [-1,1])for(const x of xList){
   const key=x*11939+z*2137+e*23751,r=sequence(key);
   const t=z+e*(6.46+.52*r());
   palm(s,{x,z:t,h:6.9+4.71*r(),coast:false,wall:0,bed:false,
     wind:r()*1.78-.89,side:-e*(1.2+.81*r()),seed:key});
   if(x%3===0||x===127||x===156){
    planter(s,x+3.23,z+e*6.48,1.98,key*7);
   }else if(x===163||x===223||x===260){
    seat(s,x+3,z+e*6.72,e<0?0:2);
   }else if(x===135||x===214){
    meter(s,x-2.11,z+e*5.73,e<0?0:2);
   }
  }
 }
 feature(s,114.875,240.33,'KEY','BISCAYNE',3);
 feature(s,114.875,321.59,'CRANDON','PARK',3);
 feature(s,-271.81,26.23,'BRICKELL','AVENUE',1);
 feature(s,-322.7,-217.73,'WYNWOOD','ARTS',0);
 feature(s,55.45,-252.25,'SURFSIDE','BEACH',0);
 feature(s,-37.65,217.93,'GROVE','SOUTH',2);
}
const names=[
 [['BAY RD','MIAMI AVE','BRICKELL'],['WYNWOOD','ARTS WAY','FLAGLER','BANK ST','FIFTH ST','RIVER RD']],
 [['BAY RD','NORTH','PALM RD','SURF RD','HARDING','COLLINS','OCEAN DR','ATLANTIC'],['SURF RD','REEF RD']],
 [['CORAL WAY','GROVE','BAYSHORE','PORT RD','AVIATION','CITRUS','COLLINS','OCEAN DR'],['GRAND AVE','MAIN HWY']],
 [['HARBOR','CRANDON','LIGHT RD'],['THE KEY','PARK RD']]
];
// Position every item from its own curb. Avoid the pedestrian route from
// the two doors, the projecting corners and every pedestrian crossing.
export function ward(s){
 for(let n=0;n<squares.length;n++)court(s,squares[n],n);
 waterside(s);palmWalk(s);
 for(const p of metro){
  const {x,z,key,zone,side}=p;
  const r=sequence(key),sign=side===1?1:-1;
  const xs=streets[zone][0];
  let axis=xs[0];
  for(const a of xs)if(Math.abs(x-a)<Math.abs(x-axis))axis=a;
  // On a deep lot the main doors, palms and tables all face the
  // same boulevard even if the service lane behind it is nearer.
  const toward=xs.find(a=>(a-x)*sign>0&&Math.abs(a-x)<22);
  if(toward!=null)axis=toward;
  const dir=x<axis?1:3,k=x<axis?-1:1;
  const sx=axis+5.86*k,sz=z+(p.idx%2?1:-1)*5.14;
  // The crown bends away from the wall. At a shallow frontage the
  // root sits nearer the curb, clearing the first slab and the awning.
  const room=Math.abs(x-axis)-p.b;
  const root=axis+k*Math.min(5.86,Math.max(5.32,room-1.39));
  if(room<5.82)continue;
  tree(s,root,sz,7.69+r()*4.31,key*73,k);
  if(p.idx%3!==1)streetlamp(s,sx,z+(z-sz),dir);
  if(p.idx%4===0)hydrant(s,sx,z+(z-sz)*.521);
  else if(p.idx%3===1)bin(s,sx,z+(z-sz)*.633,dir);
  // Deep setbacks get a double allée. On shallower blocks a single
  // row stands next to the traffic and a bench sits under the canopy.
  const space=Math.abs(sx-x)-p.b;
  const cafe=space>4.28&&k===-sign&&p.floors<12&&
    (p.use==='cafe'||p.use==='bar'||zone===0&&p.z< -44||zone===2&&p.idx%3===0||zone===3&&p.idx%3!==1);
  if(cafe){
   terrace(s,p,sign,sz>z?1:-1);
   const u=x+sign*(p.b+2.12);
   planter(s,u,z+(z-sz),1.54,key,side);
  }else if(space>4.85){
   const u=x+sign*(p.b+2.25);
   tree(s,u,z-(z-sz)*.94,6.51+2.45*r(),key*17,-sign);
   planter(s,u,z+(z-sz),1.84,key,side);
   if(space>6.45&&p.idx%4===1)shelter(s,sx-k*1.77,z-3.73,dir,zone===1?62:38);
  }else if(space>2.61&&p.idx%3===0){
   seat(s,sx+k*.71,z+3.66,dir);
  }
 }
 // On these long through-streets there are service bays toward the
 // avenue as well as guest doors. Continue the canopy past their backs.
 for(const [x,rows] of [[-331,[-208,-172,-151,-112,-88,-63,-22,-2,36,55,95,119,159,180]],
    [145,[228,270,292,333,354]],[202,[228,270,292,333,354]],
    [249,[228,270,292,333,354]],[-28,[231,270,292,333,354]],[46,[-375,-335,-313,-270]]]){
  for(const z of rows)for(const e of [-1,1]){
   const front=metro.find(f=>(f.x-x)*e>0&&Math.abs(f.x-x)<22&&Math.abs(f.z-z)<3);
   if(!front)continue;
   const back=(front.side===1?1:-1)===e;
   if(!back&&front.idx%3!==0)continue;
   const other=front.z+(back||front.idx%2===0?6.03:-6.03);
   const u=x+e*6.07;
   if(Math.abs(front.x-u)<front.b+.82||streets[front.zone][1].some(p=>Math.abs(other-p)<7.4))continue;
   tree(s,u,other,7.73+.57*(front.idx%6),front.key*373,e);
   if(back)planter(s,u,front.z-5.39,1.54,front.key*39,front.side);
  }
 }
 // The two perpendicular circuits share the city's daytime and night
 // signals. Every lens, bracket and mast can be hit independently.
 for(let i=0;i<streets.length;i++){
  const [xs,zs]=streets[i];
  for(const x of xs)for(const z of zs){
   junction(s,x-5.56,z-5.61,0,7.55,(i&1)===0,names[i][1][zs.indexOf(z)]);
   junction(s,x+5.64,z-5.6,3,7.53,(i&1)!==0,names[i][0][xs.indexOf(x)]);
  }
 }
}
