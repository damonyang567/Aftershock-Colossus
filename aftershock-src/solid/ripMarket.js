import {pen,cylinder,letters,stock} from './kit.js';
import {merge} from './runs.js';

// A pair of stalls per stop on the market walk. Canvas, produce and the
// enamel counter signs give each vendor a different colour from the quay.
const vendors=[
 ['MELE',38,32,58],['PERE',60,58,23],['FICHI',38,35,58],['MIELE',23,31,23],
 ['LIMONI',60,23,31],['UVA',38,35,58],['OLIVE',33,58,35],['PESCA',38,31,38]
];
function counter(d,name,tint,fruit,ripe){
 d(-1.32,0,.27,1.32,.79,.91,8);
 d(-1.36,.79,.19,1.36,.88,.98,9);
 for(let i=0;i<13;i++){
  const u=-1.3+i*.2;
  d(u,.06,.91,u+.1875,.79,.935,i%2?9:8);
 }
 // Lettering is recessed between the two bronze rails.
 const half=.115+.15*name.length;
 d(-half,.175,.935,half,.68,.985,tint===60?33:60);
 for(const h of [.175,.635])d(-half,h,.985,half,h+.045,1.01,55);
 letters(d,name,0,.25,.985,.05,39);
 for(let j=0;j<3;j++){
  const a=(j-1)*.86;
  for(const e of [-1,1]){
   d(a-.41,.88,.57+e*.29-.025,a+.41,1.01,.57+e*.29+.025,40);
   d(a+e*.38-.025,.88,.31,a+e*.38+.025,1.01,.83,40);
  }
  for(let k=0;k<15;k++){
   const u=a+(k%5-2)*.14,b=.57+(Math.floor(k/5)-1)*.165;
   const h=1.025+.038*((j+2*k+name.length)%3)+(k>4&&k<10?.043:0),m=(k+2*j+name.length)%4?fruit:ripe;
   if(name==='MIELE'){
    d(u-.062,.88,b-.07,u+.062,1.17,b+.07,m);
    d(u-.05,1.17,b-.055,u+.05,1.21,b+.055,j%2?38:39);
   }else{
    d(u-.062,.88,b-.07,u+.062,h,b+.07,m);
    if((k+name.length)%5===j)d(u-.04,h,b-.025,u+.025,h+.05,b+.025,14);
   }
  }
 }
}
// The sunward face has olive highlights. Darker leaves under each clump
// give the narrow silhouettes depth against the limestone promenade.
function crown(p,base,height,width,n){
 // Stagger the taper and the direction of the lean between pots.
 const profile=n%2?[.63,.93,1,.92,.81,.65,.45,.23,.09]:[.72,1,.97,.85,.72,.62,.47,.28,.12];
 for(let k=0;k<profile.length;k++){
  const r=width*profile[k],a=.024*((k+n)%4-1.5)+(n%3-1)*k*.018,b=.03*((2*k+n)%5-2);
  const lo=base+height*k/profile.length,hi=base+height*(k+1)/profile.length;
  p(a-r*.69,lo,b-r,a+r*.69,hi,b-r*.48,42);
  p(a-r,lo,b-r*.48,a+r,hi,b+r*.48,k<4?42:14);
  p(a-r*.76,lo,b+r*.48,a+r*.76,hi,b+r,(k+n)%3?14:58);
 }
}
function planter(s,x,z,n){
 const p=pen(x,.15,z);
 cylinder(p,0,0,0,.54,.10,51,10);
 cylinder(p,0,.1,0,.58,.55,28,10);
 cylinder(p,0,.65,0,.65,.11,51,10);
 p(-.1,.76,-.1,.1,1.13,.1,15);
 // Break up the outline of each cypress and put flowering vines on
 // the sunny lip of its pot. Keep the top below the cable car route.
 crown(p,1.13,3.65+.37*(n%4),.81+.035*(n%3),n);
 for(const e of [-1,1])for(let j=-2;j<=2;j++){
  const a=e*(.45-.045*Math.abs(j)),b=j*.1875;
  p(a-.125,.76,b-.0875,a+.125,.94,b+.0875,j%2?58:14);
  p(a-.065,.94,b-.055,a+.065,1.04,b+.055,(n+j)%2?38:39);
 }
 s.add('tree',merge(p.take()));
}
export function market(s){
 let n=0;
 for(const z of [-63,-57,-42,-36,-24,-18,-2,4]){
  const x=n%2?-24.6:-29.5,[name,tint,fruit,ripe]=vendors[n];
  const d=pen(x,.15,z,n%2?3:1);
  for(const a of [-1.43,1.43])for(const b of [-.89,.89]){
   d(a-.05,.17,b-.05,a+.05,2.28,b+.05,40);
   d(a-.08,0,b-.08,a+.08,.17,b+.08,55);
  }
  // Broad dyed panels with narrower linen lines remain visible from
  // across the bay. The deep scallops cast a shadow on the counter.
  for(let j=0;j<7;j++){
   const a=-1.85+.975*Math.floor(j/2)+(j%2)*.775,w=j%2?.2:.775,m=j%2?39:tint;
   const rise=.125+.015*(n%3);
   for(let k=0;k<7;k++){
    const y=2.28+rise*(3-Math.abs(k-3)),b=(k-3.5)*(2.34/7);
    d(a,y,b,a+w,y+rise+.0125,b+2.34/7,m);
   }
   for(const side of [-1,1]){
    const b=side*1.14;
    d(a,2.11,b-.03,a+w,2.28,b+.03,m);
    d(a+.032,2.025,b-.03,a+w-.032,2.11,b+.03,m);
   }
  }
  // Short swallowtail pennants on the ridge face down the valley.
  const u=n%2?1.43:-1.43;
  d(u-.04,2.28,-.04,u+.04,4.27,.04,55);
  d(u-.075,4.27,-.075,u+.075,4.42,.075,23);
  for(let i=0;i<9;i++){
   const a=u+[0,.025,.05,.05,.025,0,-.025,-.025,0][i],b=n%2?-.04-(i+1)*.145:.04+i*.145;
   const gap=Math.max(0,i-4)*.077;
   d(a-.04,3.45,b,a+.04,3.825-gap,b+.145,tint);
   d(a-.04,3.825+gap,b,a+.04,4.2,b+.145,i<2?39:tint);
  }
  for(const a of [-1.08,1.08]){
   d(a-.025,1.915,.985,a+.025,2.28,1.035,29);
   d(a-.125,1.865,.91,a+.125,1.915,1.11,55);
   d(a-.09,1.67,.935,a+.09,1.865,1.085,18);
   d(a-.11,1.63,.91,a+.11,1.67,1.11,55);
  }
  // A narrow prep shelf faces the road. The crates leave space for a
  // vendor to walk down the centre of the booth.
  d(-1.38,.9,-1.015,1.38,.975,-.69,9);
  d(-1.38,.975,-1.015,1.38,1.105,-.955,40);
  for(const a of [-1.24,1.24])d(a-.05,0,-.905,a+.05,.9,-.805,8);
  for(let j=0;j<3;j++){
   const a=(j-1)*.885;
   d(a-.41,.975,-.955,a+.41,1.125,-.695,8);
   for(let k=0;k<4;k++){
    const u=a-.295+.2*k;
    d(u-.09,1.125,-.925,u+.09,1.28+.06*((n+j+k)%3),-.725,(j+k)%3?fruit:ripe);
   }
  }
  for(const side of [-1,1]){
   const a=side*1.43;
   d(a-.05,2.19,-.84,a+.05,2.28,.84,8);
  }
  counter(d,name,tint,fruit,ripe);
  s.add('prop',merge(stock(d.take())),null,0,{tag:'Mercato • '+name});
  planter(s,n%2?-30.4:-23.6,z===-63?-54:z,n);
  n++;
 }
 // Small groups beside the gaps between vendors keep the central
 // footpath unobstructed while framing the view from the bridge.
 for(const [x,z,id] of [[-30.4,-46,1],[-23.7,-29,2],[-30.4,-13,3],[-23.7,-5,0]]){
  const p=pen(x,.15,z);
  p(-.75,0,-.77,.75,.37,.77,51);
  p(-.8,.37,-.82,.8,.47,.82,28);
  p(-.68,.47,-.7,.68,.72,.7,42);
  p(-.13,.72,-.13,.13,1.24,.13,15);
  crown(p,1.24,4.51+id*.41,.96,id);
  s.add('tree',merge(p.take()));
  const q=pen(x+.23,.15,z+(id===3?1.91:-1.91));
  q(-.61,0,-.61,.61,.29,.61,51);
  q(-.67,.29,-.67,.67,.38,.67,28);
  q(-.6,.38,-.6,.6,.58,.6,42);
  q(-.105,.58,-.105,.105,.98,.105,15);
  for(let j=-2;j<=2;j++){
   const v=j*.225;
   q(.33,.58,v-.105,.59,.79,v+.105,58);
   q(.38,.79,v-.08,.54,.91,v+.08,j%2?38:39);
  }
  crown(q,.98,3.95-id*.33,.71,id+2);
  s.add('tree',merge(q.take()));
 }
}
