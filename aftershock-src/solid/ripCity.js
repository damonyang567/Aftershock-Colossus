import {pen,stock,gauges} from './kit.js';
import {sequence} from './matter.js';
import {sine,cosine} from './scalar.js';
import {port} from './ripPort.js';
import {church} from './ripChurch.js';
import {plaza} from './ripPlaza.js';
import {spires} from './ripSpires.js';
import {marina} from './ripMarina.js';
import {villas} from './ripVillas.js';
import {gondola} from './ripGondola.js';
import {resort} from './ripResort.js';
import {market} from './ripMarket.js';

// Two river boulevards flank the channel. Keep the east-west crossing clear for Red Span.
export function architecture(s){
  port(s);
  church(s);
  plaza(s);
  spires(s);
  marina(s);
  villas(s);
  gondola(s);
  resort(s);
  market(s);
  loggia(s);
  gardens(s);
  // Umbrella pines frame the bridge approach without blocking the crossings.
  for(const [x,z,h] of [[-44,26.42,4.8],[-50.2,26.35,6.2],[-58.3,26.6,5.4],
                         [43.9,26.5,5.4],[51.85,26.23,4.9],[57.7,26.08,6.7],
                         [61.3,60.5,5.7],[61.2,65.7,6.4]]){
    stonePine(s,x,z,h);
  }
}

// Clipped cypresses flank two walks. Keep the breaks in the planting
// aligned with the paths into the tower arcade and the gondola stairs.
function cypress(s,x,z,h,seed){
  const d=pen(x,.15,z);
  d(-.12,0,-.12,.12,1.14,.12,15);
  const profile=[.39,.63,.81,.89,.82,.74,.66,.55,.46,.32,.21,.10];
  const step=(h-1.14)/profile.length;
  for(let i=0;i<profile.length;i++){
    const r=profile[i]*(.88+.026*seed),y=1.14+i*step;
    const a=((seed+i*7)%5-2)*.032,b=((seed+i*5)%7-3)*.023;
    d(a-r,y,b-r*.80,a+r,y+step,b+r*.80,i<4?42:i>9?59:14);
    // Catch the sun along occasional tufts without swelling the entire crown.
    if(i>0&&i<10){
      const u=(i+seed)%2?a-r-.075:a+r;
      d(u,y+.04,b-r*.47,u+.075,y+step-.03,b+r*.26,i%3===0?59:42);
    }
  }
  d.send(s,'tree');
}

function gardens(s){
  for(const [x,z,heights] of [
    [42.05,11.55,[6.6,9.1,7.8]], [46.6,11.55,[8.4,6.3,7.4]],
    [42.05,22.1,[8.3,6.7,8.8]], [46.6,22.1,[7.6,8.7,6.2]],
    [-30.4,25.15,[5.7,7.3,6.2]],
    [59,-10.35,[9.5,8.6,6.3]], [58.3,-3.7,[6.2,7.7,5.2]],
    [60.55,51.3,[7.6,8.3,6.3]], [61.1,74.1,[8.3,9,6.1]]
  ]){
    const d=pen(x,.15,z);
    for(const side of [-1,1]){
      d(side*.91-.085,0,-2.65,side*.91+.085,.32,2.65,28);
      d(side*.91-.12,.32,-2.68,side*.91+.12,.4,2.68,51);
      d(-.79,0,side*2.55-.08,.79,.4,side*2.55+.08,28);
    }
    for(let i=0;i<3;i++){
      const offset=(i-1)*1.65;
      for(const side of [-1,1]){
        d(side*.46-.29,0,offset-.8,side*.46+.29,.65+(i%2)*.14,offset+.8,side===1?58:42);
      }
      cypress(s,x,z+offset,heights[i],i*3);
    }
    d.send(s,'prop',null,0,-1,{tag:'Cypress walk'});
  }
}

// The public walk passes under the hotel terrace. Its columns carry one
// continuous deck, so the parapets and garden go with it if it fails.
function loggia(s){
  const f=s.frame('Galleria del Porto'),d=pen(51.5,.15,5);
  f.x=51.5;f.z=5;f.fitted=true;
  for(const sign of [-1,1]){
    const z=sign*1.86;
    for(let j=-2;j<=2;j++){
      const x=j*4.1;
      d(x-.32,0,z-.32,x+.32,.28,z+.32,51);
      d(x-.235,.28,z-.235,x+.235,2.2,z+.235,28);
      d(x-.31,2.2,z-.31,x+.31,2.36,z+.31,51);
      d(x-.235,2.36,z-.235,x+.235,4.14,z+.235,28);
      d.send(s,'post',f,0,0,{strength:13e6});
    }
    for(let j=-2;j<2;j++){
      const mid=(j+.5)*4.1;
      for(let k=0;k<20;k++){
        const a=mid-1.815+k*.1815,t=(k+.5)/10-1;
        const h=2.36+1.45*Math.sqrt(1-t*t);
        d(a,h,z-.235,a+.1815,4.14,z+.235,28);
      }
      const b=z+sign*.29;
      d(mid-.13,3.63,b-.055,mid+.13,4.14,b+.055,51);
      d(mid-.19,3.54,z-.15,mid+.19,3.77,z+.15,18);
    }
    d.send(s,'trim',f,1,0,{tag:'Terrace arches'});
  }
  d(-8.63,4.14,-2.26,8.63,4.36,2.26,6);
  d(-8.68,4.36,-2.31,8.68,4.48,2.31,28);
  d(1.4,4.14,-3.74,3.2,4.48,-2.31,28);
  d.send(s,'slab',f,1,0);
  for(let k=0;k<25;k++){
    const x=1.4-(25-k)*.29;
    d(x,Math.max(0,4.48*k/25-.12),-3.74,x+.29,4.48*(k+1)/25,-2.31,28);
    d(x,4.48*(k+1)/25,-3.78,x+.29,4.48*(k+1)/25+.75,-3.74,10);
    d(x,4.48*(k+1)/25+.75,-3.8,x+.29,4.48*(k+1)/25+.81,-3.72,55);
  }
  d.send(s,'trim',f,1,0,{tag:'Terrace stairs'});
  for(const [l,r,z] of [[-8.5,8.5,2.16],[-8.5,1.4,-2.16],[3.2,8.5,-2.16],[1.4,3.2,-3.61]]){
    d(l,4.48,z-.07,r,5.31,z+.07,10);
    d(l,5.31,z-.095,r,5.39,z+.095,55);
    for(let u=l;u<r;u+=1.7)d(u-.045,4.48,z-.11,u+.045,5.31,z+.11,55);
  }
  for(const sign of [-1,1]){
    const x=sign*8.5;
    d(x-.07,4.48,-2.09,x+.07,5.31,2.09,10);
    d(x-.095,5.31,-2.08,x+.095,5.39,2.08,55);
    for(let i=0;i<8;i++){
      const u=sign*7.97,z=(i-3.5)*.48;
      d(u-.32,4.48,z-.24,u+.32,4.99,z+.24,28);
      d(u-.28,4.99,z-.22,u+.28,5.51+.19*(i%3),z+.22,i%2?14:42);
    }
    const u=sign*4.98;
    d(u-.055,4.48,-.055,u+.055,6.65,.055,55);
    for(let j=0;j<7;j++){
      const w=1.58-.21*j;
      d(u-w,6.65+j*.09,-w,u+w,6.74+j*.09,w,sign===1?60:39);
    }
    d(u-.48,5.2,-.41,u+.48,5.28,.41,9);
    for(const k of [-1,1]){
      const a=u+k*1.04;
      d(a-.27,4.48,-.28,a+.27,4.91,.28,9);
      d(a-.27+.23*k,4.91,-.28,a+.27+.23*k,5.35,.28,8);
    }
  }
  s.add('trim',stock(gauges(d.take(),'trim')),f,1,{bay:0,tag:'Rooftop café'});
}

// Branches sweep outward from short, scaly trunks into the flat, lobed
// silhouettes of coastal stone pines. The leaves sit above the walkway.
function stonePine(s,x,z,h){
  const rnd=sequence(Math.round(100*x)),d=pen(x,.15,z);
  const lean=rnd()-.5;
  d(-1.04,0,-.83,1.04,.08,.83,51);
  d(-.89,.08,-.68,.89,.1,.68,2);
  for(const side of [-1,1]){
    const v=side*.75,u=side*.96;
    d(-1.04,.08,v-.07,1.04,.28,v+.07,28);
    d(u-.07,.08,-.68,u+.07,.28,.68,28);
    for(let k=0;k<4;k++){
      const a=(k-1.5)*.43,b=.475*side,y=.39+rnd()*.26;
      d(a-.207,.1,b-.192,a+.207,y,b+.192,k%2?14:42);
      d(a-.196,y,b-.18,a+.18,y+.14,b+.18,k===1?58:14);
      d(a-.13,y+.14,b-.11,a+.08,y+.235,b+.07,k%3?38:39);
    }
  }
  for(let k=0;k<7;k++){
    const t=k/7,r=.24-.105*t,a=lean*t*t;
    d(a-r,.1+(h-1.1)*t,-r,a+r,.1+(h-1.1)*(t+1/7),r,15);
  }
  for(let i=0;i<6;i++){
    const angle=2.39996*i+x;
    const reach=i<5?1.35+rnd()*.48:.34;
    const a=cosine(angle)*reach,b=sine(angle)*reach*.62;
    const y=h-.58+i*.145;
    for(let k=0;k<3;k++){
      const u=lean+a*k/3,v=b*k/3;
      d(Math.min(u,u+a/3)-.077,h-1.2+(y-h+1.2)*k/3,Math.min(v,v+b/3)-.077,
        Math.max(u,u+a/3)+.077,h-1.2+(y-h+1.2)*(k+1)/3,Math.max(v,v+b/3)+.077,15);
    }
    const u=lean+a,v=b,w=.63+.32*rnd();
    d(u-w*.74,y,v-.45,u+w*.74,y+.45,v+.45,42);
    d(u-w,y+.45,v-.65,u+w,y+.92,v+.65,14);
    d(u-w*.73,y+.92,v-.43,u+w*.73,y+1.27,v+.43,i%2?58:14);
    d(u-w*.41,y+1.27,v-.21,u+w*.5,y+1.46,v+.21,58);
  }
  d.send(s,'tree');
}
