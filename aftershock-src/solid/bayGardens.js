// Windswept stone pines and flowering ground cover on the two quays.
import {pen} from './kit.js';
import {cosine,sine} from './scalar.js';
import {sequence} from './matter.js';

const courses=[[0,.225,.5625,1.075,28],[.225,.2625,.5625,1.075,35],[.2625,.325,.5875,1.1,51]];

// A low skirt of petals, a second floret leaning towards the light
// and a small central bud. Give adjacent heads different silhouettes.
function flower(d,x,y,z,side,paint,bud){
 const w=paint===39?.0625:.075;
 d(x-w,y-.05,z-.05,x+w,y,z+.0375,paint);
 const a=x+side*(w-.025);
 d(a-.05,y,z-.025,a+.05,y+.0375,z+.0625,paint);
 const b=x-side*.025;
 d(b-.025,y,z-.05,b+.025,y+.05,z-.025,bud);
}

function garden(s,x,z,seed){
 const rand=sequence(seed),d=pen(x,.15,z),phase=rand()*6.28;
 const height=3.03+rand()*2.27,lean=(rand()-.5)*.61;
 // Return each course across the ends. The green glazed band and
 // overhanging coping share a joint, never a second layer of stone.
 for(const e of [-1,1]){
  const foot=.5125*e;
  d(foot-.0625,0,-.9625,foot+.0625,.0625,.9625,20);
  for(const [lo,hi,r,end,m] of courses){
   d(Math.min(.45*e,r*e),Math.max(lo,.0625),-.9625,Math.max(.45*e,r*e),hi,.9625,m);
   d(-r,lo,Math.min(.9625*e,end*e),r,hi,Math.max(.9625*e,end*e),m);
  }
  // Leave exactly the footprint of the cuttable root collar.
  d(-.45,0,.5875*e-.375,.45,.25,.5875*e+.375,2);
  d(.33125*e-.11875,0,-.2125,.33125*e+.11875,.25,.2125,2);
  const bloom=seed%3?38:39;
  for(let j=-1;j<=1;j++){
   const k=j*.29+.048*(rand()-.5),v=e*(.48+.29*rand()),t=.475+.23*rand();
   d(k-.156,.25,v-.203,k+.156,t,v+.203,j===0?58:14);
   flower(d,k,t-.0125,v,j<0?-e:e,bloom,j===0?31:bloom);
  }
  // An older runner spills over opposite corners of the planter.
  const u=e*.48,v=e*.67;
  d(u-.17,.196,v-.204,u+.17,.442,v+.204,42);
 }
 d.send(s,'prop',null,0,-1,{tag:'Pine garden'});

 // Use the longest grid axis as the length of the sheared bark.
 // A low spreading bough can be nearly horizontal at its elbow.
 function limb(u,y,v,U,Y,V,r){
  const delta=[Math.round((x+U)*80)-Math.round((x+u)*80),Math.round(Y*80)-Math.round(y*80),
               Math.round((z+V)*80)-Math.round((z+v)*80)];
  const dx=Math.abs(delta[0]),dz=Math.abs(delta[2]);
  const axis=Math.abs(delta[1])>=Math.max(dx,dz)?1:dx>dz?0:2;
  const sign=delta[axis]<0?-1:1;
  const slope=i=>8+Math.max(-7,Math.min(7,sign*delta[(axis+i)%3]));
  const rx=axis===0?.3*r:r,ry=axis===1?.3*r:r,rz=axis===2?.3*r:r;
  const a=d(Math.min(u,U)-rx,Math.min(y,Y)-ry,Math.min(v,V)-rz,
            Math.max(u,U)+rx,Math.max(y,Y)+ry,Math.max(v,V)+rz,15);
  a[10]=2048+axis*256+slope(1)+16*slope(2);
 }
 // A sea breeze bends the leader landward. Start every lateral on
 // that same curve and turn its lighter outer wood back up into the sun.
 const wind=(x<0?-1:1)*(.12+.5*Math.abs(lean));
 d(-.2125,0,-.2125,.2125,.25,.2125,15)[10]=2048+256+136;
 for(let i=0;i<9;i++){
  const t=i/9,f=(i+1)/9;
  limb(wind*t*t,.3+(height-.3)*t,lean*t*t,wind*f*f,.3+(height-.3)*f,lean*f*f,.142-.072*t+.065*(1-t)**8);
 }
 for(let i=0;i<8;i++){
  const angle=phase+2.399963*i,h=i/7,reach=1.05+.19*rand()-.86*h*h;
  const u=cosine(angle),v=sine(angle),base=height-.65+.62*h;
  const start=((base-.3)/(height-.3))**2,sweep=(rand()-.5)*.29;
  const lift=.94+.035*h+.16*rand();
  let X=wind*start,Y=base,Z=lean*start;
  for(let j=1;j<=5;j++){
   const t=j/5,bow=4*t*(1-t)*sweep;
   const p=wind*(start+.52*t)+u*reach*t-v*bow,q=lean*start+v*reach*t+u*bow;
   const y=base+lift*t*(.39+.61*t);
   limb(X,Y,Z,p,y,q,.066-.042*t);
   X=p;Y=y;Z=q;
  }
  // Spread the two side fans back into the gaps between laterals.
  // The outer shoots carry heading, pitch and age in the leaf word.
  for(let fan=-1;fan<=1;fan++){
   const a=angle+fan*(1.83+.44*rand()),ux=cosine(a),uz=sine(a);
   const length=.435+.104*rand(),rise=fan===0?.255+.17*rand():.115+.14*rand();
   const heading=Math.round(a*5.092958)&31;
   for(let j=0;j<3;j++){
    const t=.13+.425*j,r=t*length,back=fan===0?0:.185*(1-t);
    const dx=X+ux*r-u*back,dz=Z+uz*r-v*back;
    const y=Y+.08+rise*t+.43*t*(1-t),w=.265+.058*rand()-.024*j;
    const green=j===0?42:j===2&&(fan===0||rise>.18)?58:14;
    const tip=d(dx-w,y-.2,dz-w,dx+w,y+.2,dz+w,green);
    if(j===2||j===1&&fan===0)tip[10]=2048+heading+32*(j===1?5:fan===0?4:2)+256*j;
   }
  }
 }
 d.send(s,'tree',null,0,-1,{tag:'Stone pine'});
}

// Trailing geraniums sweep around the bridge approach. Keep the stone
// below knee level and the runners on the outside of the walking line.
function ribbon(s,e,z,seed){
 const d=pen(e*20.28,.15,z),rand=sequence(seed),phase=.72*rand();
 for(let i=0;i<9;i++){
  const t=i/8,k=i*.325,u=e*(.32*sine(t*4.6+phase)-.07);
  const r=.29+.12*sine(3.14*t),h=.465+.12*rand()+.075*sine(5.7*t+phase);
  const m=(i+seed)%7<2?39:38;
  d(u-r,0,k,u+r,.2375,k+.325,i===3||i===7?51:28);
  d(u-r-.025,.2375,k,u+r+.025,.275,k+.325,51);
  d(u-r+.05,.275,k+.025,u+r-.05,.2875,k+.3,2);
  const a=u+.13*sine(i*1.86+phase),v=k+.115+.09*rand();
  d(u-r,.2875,k-.035,a+.067,h,k+.32,42);
  d(a-.074,.2875,k+.013,u+r+.05,h+.058,k+.352,i%3?14:58);
  flower(d,a,h+.0125,v,i%2?e:-e,m,i%3?m:31);
  if(i%2===0){
   const b=u+e*r;
   d(b-.12,.121,k+.04,b+.12,h-.025,k+.265,42);
  }
 }
 d.send(s,'prop',null,0,-1,{tag:'Geranium walk'});
}

export function bayGardens(s){
 let seed=397;
 for(const e of [-1,1]){
  for(const z of [-66.6,-40.3,-26.6,-10.8,58.3,e<0?71.9:1.38]){
   garden(s,e*20+.28*sine(seed),z+.19*e,seed+=8797);
  }
  ribbon(s,e,22.85,seed+2);
  ribbon(s,e,45.22,seed+5);
 }
}
