import {pen,cylinder,bench,gauges,stock} from './kit.js';
import {merge} from './runs.js';
import {sine,cosine} from './scalar.js';

function put(s,d,tag,f=null,seat=0,kind='prop'){
 return s.add(kind,merge(stock(gauges(d.take(),kind))),f,seat,{tag,bay:0});
}
// Barrel tile pitches, ridge cap, and a matching stepped gable at each end.
function pitch(d,w,l,h,n,tile=13){
 for(let i=0;i<n;i++){
  const v=i*w/n,y=h+(n-i-1)*.128;
  for(const k of [-1,1]){
   const u=k*v,b=k*(v+w/n),a=Math.min(u,b),c=Math.max(u,b);
   d(a,y,-l,c,y+.17,l,i%5?tile:7);
   for(const e of [-l+.35,l-.55])d(a,h,e,c,y,e+.2,27);
  }
 }
 d(-.14,h+n*.128+.04,-l-.08,.14,h+n*.128+.18,l+.08,tile);
}
function arch(d,x,y,z,r,h,m){
 for(let i=0;i<32;i++){
  const u=(i-16)*r/16,dy=Math.sqrt(Math.max(0,r*r-(u+r/32)**2));
  d(x+u,y+dy,z,x+u+r/16,y+h,z+.31,m);
  d(x+u,y+dy,z+.31,x+u+r/16,y+dy+.25,z+.46,28);
 }
}
function chapel(s){
 const x=52,z=-47,f=s.frame('Santa Lucia');
 f.x=x;f.z=z;f.fitted=true;
 const d=pen(x,.15,z,3);
 for(const a of [-4.6,4.6])for(const v of [-7,7]){
  d(a-.28,0,v-.28,a+.28,9.2,v+.28,28);
  d.send(s,'post',f,0,0,{strength:12e6});
 }
 d(-5.03,9.2,-7.5,5.03,9.42,7.5,6);
 d.send(s,'slab',f,1,0);
 pitch(d,5.25,7.77,9.42,22);
 d(-.093,12.38,7.12,.093,14.18,7.36,55);
 d(-.63,13.42,7.12,.63,13.62,7.36,55);
 put(s,d,'Nave roof',f,1,'trim');
 d(-4.32,0,-7.25,4.32,9.2,-6.94,27);
 d(-1.25,1.14,-6.94,1.25,7.36,-6.83,33);
 d(-.12,2.96,-6.83,.12,6.93,-6.69,55);
 d(-.9,5.56,-6.83,.9,5.76,-6.69,55);
 d(-1.43,0,-6.21,1.43,.97,-5.12,28);
 d(-1.51,.97,-6.29,1.51,1.1,-5.04,51);
 put(s,d,'Chancel',f,0,'wall');
 for(const side of [-1,1]){
  const a=4.60*side;
  for(let j=0;j<4;j++){
   const v=-6.72+j*3.36;
   d(a-.16,0,v,a+.16,2.14,v+3.36,27);
   d(a-.16,6.8,v,a+.16,9.2,v+3.36,27);
   for(const u of [0,2.53])d(a-.16,2.14,v+u,a+.16,6.8,v+u+.83,27);
   for(let k=0;k<5;k++){
    const h=v+.83+.34*k;
    d(a-.04,2.14,h,a+.04,6.8,h+.34,k%2?47:10);
    d(a-.1,2.14,h,a+.1,6.8,h+.061,55);
   }
   d(a-.25,0,v,a+.25,9.2,v+.24,28);
   d(a-.29,6.78,v,a+.29,6.97,v+3.36,28);
   put(s,d,'Nave arcade',f,0,'wall');
  }
  const b=side*2.94;
  d(b-1.38,0,6.94,b+1.38,9.2,7.25,27);
  for(const u of [side*1.79,side*3.97]){
   d(u-.22,0,7.25,u+.22,8.66,7.56,28);
   d(u-.29,0,7.25,u+.29,.69,7.64,51);
   d(u-.31,8.18,7.25,u+.31,8.48,7.65,51);
  }
  for(let j=0;j<6;j++){
   bench(d,side*2.38,0,-3.44+j*1.54,2.57);
  }
  put(s,d,'Chapel aisle',f,0,'wall');
 }
 arch(d,0,3.05,6.94,1.56,2.23,27);
 d(-1.56,5.28,6.94,1.56,9.2,7.25,27);
 for(let i=0;i<40;i++){
  const t=i*.15707963,a=cosine(t)*1.19,b=sine(t)*1.19;
  d(a-.119,6.89+b,7.25,a+.119,7.13+b,7.43,28);
  for(let j=1;j<=5;j++)if(i%5===0)d(a*j/6-.054,6.95+b*j/6,7.35,a*j/6+.054,7.07+b*j/6,7.45,55);
 }
 for(let j=0;j<24;j++){
  const y=(j-11.5)*.098,r=Math.sqrt(1.18**2-y*y);
  d(-r,6.96+y,7.25,r,7.06+y,7.35,47);
 }
 d(-4.93,8.55,7.28,4.93,8.81,7.67,28);
 put(s,d,'Rose window',f,0,'wall');
}
// Two dial faces overlook the bay and the quay. Separate stepped
// discs leave a bronze bezel around the enamel without any hidden mass.
function dial(p){
 for(const [r,v,m] of [[1.42,2.02,55],[1.28,2.13,41]]){
  for(let j=-8;j<=8;j++){
   const a=r/8.5,w=Math.sqrt(r*r-(a*j)**2);
   p(-w,2.24+(j-.5)*a,v,w,2.24+(j+.5)*a,v+.11,m);
  }
 }
 for(let i=0;i<12;i++){
  const t=i*.5235987756,u=1.08*sine(t),v=2.24+1.08*cosine(t);
  p(u-.07,v-.088,2.24,u+.07,v+.088,2.32,29);
 }
 p(-.057,2.19,2.24,.057,3.19,2.32,29);
 p(-.74,2.19,2.24,-.057,2.3,2.32,29);
 p(-.125,2.115,2.32,.125,2.365,2.42,55);
}
function belfry(s){
 const x=50,z=-39,f=s.frame('Lucia bells');
 f.x=x;f.z=z;f.fitted=true;
 for(let l=0;l<5;l++){
  const y=.15+l*4.7,d=pen(x,y,z);
  for(const a of [-1.8,1.8])for(const v of [-1.8,1.8]){
   d(a-.26,0,v-.26,a+.26,4.48,v+.26,28);
   d.send(s,'post',f,l,0,{strength:10e6});
  }
  d(-2.19,4.48,-2.19,2.19,4.7,2.19,6);
  d.send(s,'slab',f,l+1,0);
  for(let k=0;k<4;k++){
   const p=pen(x,y,z,k);
   const r=l===4?1.12:l?.39:.9;
   for(const e of [-1,1]){
    const b=e*(1.54+r)/2,w=(1.54-r)/2;
    p(b-w,0,1.71,b+w,4.48,2.02,51);
    p(e*1.86-.09,.32,2.06,e*1.86+.09,4.17,2.14,28);
   }
   if(l===3&&(k===0||k===3)){
    p(-r,0,1.71,r,4.48,2.02,51);
    dial(p);
   }else if(l>0&&l<4){
    p(-r,0,1.71,r,1.39,2.02,51);
    p(-r,1.39,1.79,r,3.15,1.83,47);
    p(-r,3.15,1.71,r,4.48,2.02,51);
    p(-r-.14,1.24,2.02,r+.14,1.42,2.16,28);
   }else arch(p,0,2.99,1.71,r,1.49,51);
   p(-2.05,4.22,2.06,2.05,4.48,2.27,28);
   put(s,p,'Campanile',f,l,'wall');
  }
 }
 const d=pen(x,23.65,z);
 d(-1.68,-.56,-.16,1.68,-.22,.16,8);
 for(let i=0;i<10;i++)cylinder(d,0,-2.41+i*.19,0,.44+.59*(1-i/10)**3,.19,55,16);
 cylinder(d,0,-2.83,0,.175,.42,29,10);
 d(-2.42,0,-2.42,2.42,.24,2.42,28);
 for(let j=0;j<30;j++){
  const a=2.26-j*.072,y=.24+j*.27;
  d(-a,y,-a,a,y+.27,a,j%8===0?55:35);
  for(const u of [-1,1])for(const v of [-1,1])d(u*a-.067,y,v*a-.067,u*a+.067,y+.27,v*a+.067,55);
 }
 for(const a of [-2.03,2.03])for(const b of [-2.03,2.03]){
  d(a-.25,.24,b-.25,a+.25,1.54,b+.25,28);
  d(a-.31,1.54,b-.31,a+.31,1.74,b+.31,55);
  for(let j=0;j<6;j++){
   const r=.29-j*.045;
   d(a-r,1.74+j*.22,b-r,a+r,1.96+j*.22,b+r,35);
  }
 }
 d(-.1,8.34,-.1,.1,10.65,.1,55);
 cylinder(d,0,8.51,0,.39,.53,55,9);
 d(-.75,9.82,-.085,.75,10.02,.085,55);
 const runs=merge(stock(d.take()));for(const a of runs)a[8]=.025;
 s.add('trim',runs,f,5,{bay:0,tag:'Bell and spire'});
}

export function church(s){
 chapel(s);belfry(s);
 let i=0;for(const z of [-75.5,-66.8,-57.9,-31.6,-22.45])for(const x of [46,57.6]){villa(s,x,z,(x<50?2:4)+i%3,[27,25,12,63,51][i%5],i);i++;}
 // The low sacristy fits between the nave and the southern terrace.
 const d=pen(58.15,.15,-38.9,3);
 for(const u of [-2.55,2.55])d(u-.11,0,-3.35,u+.11,4.12,3.35,51);
 d(-2.44,0,-3.35,2.44,4.12,-3.14,27);
 for(const u of [-2.44,.94])d(u,0,3.13,u+1.5,4.12,3.35,27);
 arch(d,0,2.26,3.04,.94,1.86,27);
 d(-2.73,4.12,-3.55,2.73,4.32,3.55,28);
 pitch(d,2.89,3.74,4.32,10);
 put(s,d,'Sacristy');
 for(const [x,z,h] of [[41.44,-78,7],[41.48,-70.9,9],[41.27,-62.65,5],[41.44,-53.2,8],[42.95,-52.4,6],[42.92,-41.41,7],[41.5,-40.8,9],[41.4,-35.9,6],[41.52,-27.15,8],[41.46,-18.21,7],[51.9,-76.8,9],[52.97,-62.08,8],[53,-35.7,9],[52.95,-18.35,7],[61.93,-50,10],[61.92,-44,8]]){
  const c=pen(x,.15,z);
  c(-.11,0,-.11,.11,h*.22,.11,15);
  for(let j=0;j<7;j++){
   const r=[.44,.63,.69,.61,.48,.35,.18][j],y=h*(.22+j*.11),t=y+h*.11;
   c(-r,y,-r*.59,r,t,r*.59,j===6?14:42);
   for(const a of [-1,1])c(-r*.59,y,a*r*.795-r*.205,r*.59,t,a*r*.795+r*.205,j%3===1?14:42);
  }
  put(s,c,'Cypress');
 }
}
function villa(s,x,z,floors,m,k){
 const d=pen(x,.15,z,3),shutter=[35,40,33,35,33,40,35][k%7];
 for(let l=0;l<floors;l++){
  const h=l*3.12;
  d(-3.64,h,-3.56,-3.4,h+2.94,3.56,m);
  // Twin casements on the sunny return, looking south toward the marina.
  for(const v of [-1.78,1.78]){
   d(3.4,h,v-1.78,3.64,h+.82,v+1.78,m);
   d(3.4,h+2.42,v-1.78,3.64,h+2.94,v+1.78,m);
   for(const a of [-1.2,1.2]){
    d(3.4,h+.82,v+a-.58,3.64,h+2.42,v+a+.58,m);
    d(3.64,h+.82,v+a*.78-.31,3.78,h+2.42,v+a*.78+.31,shutter);
   }
   d(3.53,h+.82,v-.62,3.59,h+2.42,v+.62,47);
   d(3.59,h+.82,v-.04,3.66,h+2.42,v+.04,41);
   d(3.64,h+.67,v-.8,3.83,h+.82,v+.8,28);
   d(3.64,h+2.42,v-.76,3.77,h+2.56,v+.76,28);
  }
  d(-3.4,h,-3.56,3.4,h+2.94,-3.35,m);
  for(const u of [-2.25,0,2.25]){
   const door=u===0&&!l;
   for(const a of [-.94,.94])d(u+a-.195,h,3.34,u+a+.195,h+2.94,3.56,m);
   d(u-.75,h+2.38,3.34,u+.75,h+2.94,3.56,m);
   if(door)continue;
   d(u-.75,h,3.34,u+.75,h+.75,3.56,m);
   d(u-.75,h+.75,3.39,u+.75,h+2.38,3.44,47);
   d(u-.043,h+.75,3.44,u+.043,h+2.38,3.51,41);
   d(u-.86,h+.64,3.56,u+.86,h+.79,3.72,28);
   for(const a of [-.94,.94])d(u+a-.18,h+.81,3.56,u+a+.18,h+2.38,3.63,shutter);
  }
  d(-3.74,h+2.94,-3.67,3.74,h+3.12,3.68,28);
  if(l){
   d(-1.55,h,3.56,1.55,h+.13,4.42,28);
   d(-1.55,h+1,4.35,1.55,h+1.06,4.42,29);
   for(let j=-7;j<=7;j++)d(j*.21-.02,h+.13,4.36,j*.21+.02,h+1,4.4,29);
  }
  if(!l&&x<50){
   for(let j=-4;j<=4;j++){
    const a=j*.27;
    d(a-.135,2.54,3.56,a+.135,2.67,4.53,j%2?39:k%3===0?35:38);
    d(a-.135,2.34,4.46,a+.135,2.54,4.53,j%2?39:k%3===0?35:38);
   }
  }
  if(l&&(k+l)%3!==0){
   d(-1.24,h+.79,4.42,1.24,h+1.03,4.7,13);
   for(let j=-2;j<=2;j++){
    const a=j*.48,t=h+1.13+((j+l+3)%3)*.085;
    d(a-.24,h+1.03,4.37,a+.24,t,4.79,j%2?14:42);
    d(a-.15,t,4.47,a+.15,t+.11,4.75,k%3===1?39:38);
   }
  }
  put(s,d,'Riviera terrace');
 }
 const roof=k%3===0?(a,b,c,e,f,g,m)=>d(c,b,-e,g,f,-a,m):d;
 const h=floors*3.12;
 pitch(roof,3.94,3.91,h,[13,14,17,15][k%4],k%4===1?7:13);
 // Small lozenge-shaped attic vents framed in pale moulded stone.
 for(let j=-3;j<=3;j++){
  const w=.56-.13*Math.abs(j),y=h+.61+j*.13;
  roof(-w,y,3.56,w,y+.13,3.69,28);
  if(j!==3&&j!==-3)roof(.19-w,y,3.69,w-.19,y+.13,3.73,40);
 }
 roof(-3.74,h-.13,k%3===0?3.74:3.68,3.74,h,3.92,41);

 d(1.83,floors*3.12,-2,2.43,floors*3.12+2.15,-1.38,7);
 d(1.73,floors*3.12+2.15,-2.1,2.53,floors*3.12+2.34,-1.28,28);
 put(s,d,'Cotto roof');
}
