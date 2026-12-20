// Southgate occupies the next block beyond South Market. Keep the
// three through avenues open, with an east-west road on either side.
import {sign,hang} from './signFittings.js';
import {pen,bench,stock,gauges,cylinder} from './kit.js';
import {tree} from './arbor.js';
import {lamp} from './standards.js';
import {winterGarden,clockTower} from './winterGarden.js';
import {orbit} from './orbit.js';
import {car} from './vehicle.js';
import {commuter} from './bicycle.js';
import {mountTitle} from './clockwork.js';

function paving(s,d){
 const n=s.add('road',d.take(),null,0,{pinned:true});
 n.paving=true;
}
function boulevard(s){
 const d=pen();
 for(let z=64;z<104;z+=10)for(let x=-64;x<64;x+=16){
  for(const [lo,hi,m] of [[-1.875,-1.5375,1],[-1.5375,-.275,2],[-.275,-.0875,16],[-.0875,0,4]])
   d(x,lo,z,x+16,hi,z+10,m);
  paving(s,d);
 }
 for(const [a,b] of [[-64,-37.4],[-28.9,8.65],[18.95,39.64],[48.55,64]]){
  const t=pen(a,0,71),w=b-a;
  t(.2,0,.2,w-.2,.15,26.8,21);
  for(const u of [0,w-.2])t(u,0,.2,u+.2,.15,26.8,20);
  for(const v of [0,26.8])t(.2,0,v,w-.2,.15,v+.2,20);
  for(const u of [0,w-.2])for(const v of [0,26.8]){
   for(let j=0;j<8;j++){
    const r=Math.sqrt(64-(7.5-j)**2)*.025;
    t(u?u:u+.2-r,0,v?v+.175-j*.025:v+j*.025,u?u+r:u+.2,.15,v?v+.2-j*.025:v+.025+j*.025,20);
   }
  }
  paving(s,t);
  for(const x of [a+2,b-2]){
   for(let i=0;i<8;i++)d(x-.9,.0,64.36+i*.825,x+.9,.0125,64.78+i*.825,22);
  }
  for(let x=a+4;x<b-3;x+=4)for(const z of [67.5,101])d(x,0,z-.056,x+2.15,.0125,z+.056,22);
  paving(s,d);
 }
 for(const x of [-33.15,13.8,44.1]){
  for(let j=0;j<6;j++)d(x-.06,0,73+j*4,x+.06,.0125,75+j*4,23);
  for(const z of [71.9,96.1])for(let i=0;i<10;i++)d(x-3.875+.79*i,0,z,x-3.48+.79*i,.0125,z+1.41,22);
  paving(s,d);
 }
 for(const [x,side] of [[-38.2,1],[-28.1,3],[7.85,1],[19.75,3],[38.84,1],[49.35,3]]){
  lamp(s,x,72.05,side,false,'GARDEN');lamp(s,x,96.95,side);
 }
}
function streetSeat(s,x,z,side){
 const d=pen(x,.15,z,side);
 bench(d,0,0,0,2.18);
 s.add('prop',stock(gauges(d.take(),'prop')),null,0,{tag:'Promenade bench'});
}
function stand(s,x,z,side,caption,paint){
 const d=pen(x,.15,z,side);
 for(const u of [-1.45,1.45])for(const v of [-.85,.85]){
  d(u-.067,0,v-.067,u+.067,2.72,v+.067,35);
  d(u-.11,0,v-.11,u+.11,.21,v+.11,55);
 }
 d(-1.4,0,-.88,1.4,2.46,-.79,40);
 d(-1.4,0,.51,1.4,.89,.9,paint);
 d(-1.59,.89,.42,1.59,.98,1.08,9);
 d(-1.59,2.46,-1,1.59,2.7,1,35);
 for(let j=0;j<12;j++){
  const u=-1.8+j*.3,m=j%2?39:paint;
  for(let k=0;k<6;k++)d(u,2.72-k*.065,-1.1+k*.397,u+.3,2.8-k*.065,-.703+k*.397,m);
  d(u,2.17,1.282,u+.3,2.475,1.32,m);
 }
 d(-1.21,2.13,1.32,1.21,2.63,1.39,35);
 const name=sign(d,caption,0,2.23,1.39,.042,41,1,.025);
 for(let i=0;i<4;i++){
  const u=-1.23+i*.63;
  d(u,.98,.54,u+.58,1.06,.98,8);
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   const a=u+.04+j*.18,b=.58+k*.19;
   d(a,1.06,b,a+.15,1.22,b+.15,[32,23,58,63][i]);
  }
 }
 d(-1.08,2.295,.12,1.08,2.36,.23,18);
 d(-1.1,2.36,.1,1.1,2.46,.26,29);
 hang(s,s.add('prop',stock(gauges(d.take(),'prop')),null,0,{tag:caption}),side,name);
}
// A sheltered public walk. Separate timber bents can be cut away,
// and the two rows of garden beds leave an uninterrupted centre path.
function promenade(s,x,z,count){
 for(let i=0;i<count;i++){
  const v=z+i*3.4,d=pen(x,.15,v);
  for(const side of [-1,1]){
   const u=side*2.36;
   d(u-.115,0,-.115,u+.115,3.17,.115,8);
   d(u-.2,0,-.2,u+.2,.33,.2,20);
   for(let j=0;j<6;j++){
    const a=u-side*(.14+j*.1);
    d(a-.076,2.39+j*.11,-.08,a+.076,2.58+j*.11,.08,8);
   }
   if(i<count-1){
    d(u-.1,3.17,0,u+.1,3.39,3.4,35);
    d(u-.46,0,.47,u+.46,.49,2.93,7);
    d(u-.53,.49,.4,u+.53,.59,3,28);
    for(let j=0;j<9;j++){
     const b=.5+j*.265;
     d(u-.39,.59,b,u+.39,.82+.1*(j%3),b+.29,j%3?14:58);
     d(u-.13,.81,b+.09,u+.12,1.04,b+.19,j%2?38:39);
    }
   }
  }
  d(-2.91,2.98,-.115,2.91,3.17,.115,35);
  if(i<count-1)for(let j=0;j<8;j++){
   const b=j*.425;
   d(-2.78,3.39,b,2.78,3.53,b+.105,9);
   for(const side of [-1,1]){
    const a=side*2.36;
    d(a-.59,3.53,b,a+.58,3.74+(j%3)*.15,b+.4,j%2?42:14);
   }
  }
  s.add('prop',stock(gauges(d.take(),'prop')),null,0,{tag:'Rose walk'});
 }
}
export function southgate(s){
 boulevard(s);
 winterGarden(s,-11,86);clockTower(s,4,80);orbit(s,29.25,86);
 promenade(s,-48,76,6);promenade(s,55.5,79,5);
 for(const [x,z,side,name,paint] of [[-42,78,3,'LEMONADE',23],[-42,90,3,'ORANGES',38],[-55,83,1,'BLOOMS',38],[55.5,74,2,'POPCORN',38],[4,93,1,'GELATO',62]]){
  stand(s,x,z,side,name,paint);
 }
 for(const x of [-51.8,-44.2,-24.2,3.4,52,59])for(const z of [80.5,87.5])streetSeat(s,x,z,x===3.4||x===-51.8||x===52?1:3);
 for(const [x,z,k] of [[-26,74,1],[-25,93,2],[-19,72.8,3],[-3,72.8,4],[4,87,5],[-51.9,74,6],[-52.6,94.5,7],[-44,94.5,8],[51.6,83.5,9],[59.5,90,10],[21.75,73.65,11],[36.7,73.65,12]]){
  tree(s,x,z,53800+k,.81+(k%4)*.074);
 }
 // Park last so the existing body, brake and alarm registrations stay
 // unchanged. Leave the cinema crossing, cab stand and both turns open.
 // Each ordinary car owns one of the 32 sixteen-word body profiles.
 const spaces=[[17.675,78.875,1,34,false], // pearl saloon facing north
               [9.9,88.325,3,35,true],     // green estate by the garden
               [17.6375,90.45,1,32,false]]; // red saloon by the cinema
 for(const [x,z,side,paint,estate] of spaces){
  if((s.finishes?.length||0)+16>512)break;
  car(s,x,z,side,paint,false,estate);
 }
 // The two kerbside hoops go in after the vehicles and their fittings.
 // Face the market step-through down Eighth, the roadster up King.
 for(const [x,z,side,step,tag] of [[-19.4,-34.8625,0,false,'King Street roadster'],
                                  [7.85,55.675,3,true,'South Market step-through']]){
  const {runs,tubes}=commuter(x,z,side,step);
  const n=s.add('fixture',runs,null,0,{tag});
  mountTitle(s,n,side,[],tubes);
 }
}
