// Harbour enamel, hand-painted café boards and the signal hoists on Red Span.
import {pen,letters,cylinder,gauges} from './kit.js';
import {merge} from './runs.js';

function finish(s,d,tag){
 const runs=gauges(d.take(),'prop');
 for(const a of runs){
  if(a[8]!=null)continue;
  if(a[6]===29||a[6]===55)a[8]=.16;
  else if(a[6]===35||a[6]===33||a[6]===32)a[8]=.075;
 }
 // Join the long strokes of the lettering. The letters are still
 // cuttable, down to a single cell of paint.
 s.add('prop',merge(runs),null,0,{tag});
}
function finger(d,word,y,dir,paint){
 const w=.15*word.length+.125;
 d(-w,y,-.0375,w,y+.525,.0375,paint)[8]=.045;
 for(let j=0;j<6;j++){
  const a=dir*(w+.025+j*.05);
  d(a-.025,y+.0375*j,-.0375,a+.025,y+.525-.0375*j,.0375,paint)[8]=.045;
 }
 // The same arrow points along the street from either side. Only the
 // lettering reverses in local space. Leave the middles clear of the mast.
 const faces=(a,b,z,c,t,f,m)=>{
  d(a,b,z,c,t,f,m);
  d(a,b,-f,c,t,-z,m);
 };
 for(const b of [y+.025,y+.475])faces(-w+.025,b,.0375,w-.025,b+.025,.05,55);
 const bolt=-dir*(w-.075);
 for(const b of [y+.1,y+.375])faces(bolt-.025,b,.0375,bolt+.025,b+.05,.0625,55);
 for(let j=0;j<4;j++){
  const a=dir*(w+.05*j),r=.15-.0375*j;
  faces(a-.025,y+.2625-r,.0375,a+.025,y+.2625+r,.05,41);
 }
 letters((a,b,z,c,t,f,m)=>{
  d(a,b,z,c,t,f,m);
  d(-c,b,-f,-a,t,-z,m);
 },word,0,y+.0875,.0375,.05,41,1,.0125);
}
function wayfinder(s,x,z,side,name,dir,colour,y0=.175){
 const d=pen(x,y0,z,side);
 for(const [y,t,r,m] of [[0,.075,.1875,29],[.075,.1375,.1375,35],[.1375,.4,.1,35],
  [.4,.4625,.1125,55],[.4625,1.975,.05,35],[1.975,2.025,.075,55],
  [2.55,2.6375,.0625,55],[3.1625,3.225,.0875,55],[3.225,3.3,.05,35],[3.3,3.3875,.075,55]])
  d(-r,y,-r,r,t,r,m);
 finger(d,name,2.6375,dir,colour);
 finger(d,side===1?'MERCATO':'PORTO',2.025,-dir,35);
 finish(s,d,'Harbour directions');
}

function menu(s,x,z,word){
 const d=pen(x,.15,z,3);
 for(const a of [-.35,.35]){
  d(a-.0375,0,-.05,a+.0375,1.1375,.05,9);
  d(a-.025,0,-.3875,a+.025,.8125,-.325,8);
  d(a-.025,.75,-.325,a+.025,.8125,-.05,55);
  d(a-.01875,1.025,.05,a+.01875,1.0625,.075,55);
 }
 d(-.3125,.2375,-.025,.3125,1.075,.025,56)[8]=.08;
 for(const y of [.175,1.075])d(-.3125,y,-.05,.3125,y+.0625,.0625,9);
 letters(d,word,0,.8375,.025,.025,39,1,.0125);
 d(-.25,.7625,.025,.25,.7875,.0375,31);
 for(let i=0;i<3;i++){
  const y=.3125+i*.15;
  const item=['PANINO','VINO','CAFFE'][i];
  letters(d,item,-.275+(.075*item.length-.0125)/2,y,.025,.0125,41,1,.0125);
  letters(d,String(7-i*2),.23125,y,.025,.0125,23,1,.0125);
 }
 finish(s,d,'Chalk menu');
}
function bistro(s,x,z,m){
 const d=pen(x,.15,z,3);
 cylinder(d,0,0,0,.24,.05,29,7);
 d(-.0625,.05,-.0625,.0625,.1375,.0625,35);
 d(-.0375,.1375,-.0375,.0375,.6625,.0375,29);
 d(-.125,.6625,-.125,.125,.725,.125,35);
 cylinder(d,0,.725,0,.425,.05,28,11);
 // Mineral water with a porcelain stopper, a label and two short blacks.
 d(-.05,.775,-.2125,.05,1.0125,-.1125,35);
 d(-.05,.85,-.1125,.05,.9375,-.1,39);
 d(-.025,1.0125,-.1875,.025,1.1,-.1375,35);
 d(-.025,1.1,-.1875,.025,1.125,-.1375,34);
 for(const e of [-1,1]){
  const c=e*.75;
  for(const a of [-.1625,.1625])for(const b of [-.1625,.1625])
   d(c+a-.025,0,b-.025,c+a+.025,.45,b+.025,29);
  d(c-.2125,.45,-.2125,c+.2125,.5,.2125,m);
  for(const b of [-.1875,.1875])d(c+e*.1875-.025,.5,b-.025,c+e*.1875+.025,.925,b+.025,29);
  for(const y of [.6875,.825])d(c+e*.1875-.025,y,-.1625,c+e*.1875+.025,y+.0875,.1625,9);
  const u=e*.225;
  d(u-.0875,.775,-.0875,u+.0875,.8,.0875,34);
  d(u-.05,.8,-.05,u+.05,.8625,.05,34);
  d(u-.0375,.8625,-.0375,u+.0375,.875,.0375,40);
  d(u-.0125,.8125,.05,u+.0125,.85,.0875,34);
 }
 finish(s,d,'Espresso terrace');
}

// The hoists spell R I P in maritime signal flags. The cross, roundel
// and blue peter are pieces of cloth, visible from both bridge approaches.
function regatta(s,x,z,signal){
 const d=pen(x,.15,z),h=signal===1?6.38:5.66;
 for(const [y,t,r,m] of [[0,.1,.2,28],[.1,.35,.125,35],[.35,.4125,.1375,55],
  [.4125,h,.05,35],[h,h+.075,.0875,55],[h+.075,h+.15,.05,55]])
  d(-r,y,-r,r,t,r,m);
 d(-.15,.8,-.0125,-.125,h,.0125,39);
 for(const y of [.8,h-.05])d(-.125,y,-.025,-.05,y+.05,.025,55);
 const field=[38,23,33][signal],mark=[23,56,39][signal];
 let u=.05;
 for(let i=0;i<9;i++){
  const v=[0,.0375,.0625,.05,.0125,-.025,-.05,-.025,.0125][i];
  const mid=h-.7-.0125*i+.5*v,r=.575-.0125*i;
  // Narrower panels through the centre resolve the edge of the roundel.
  const step=Math.abs(i-4),width=signal!==1?.175:step<=2?.125:.2375;
  const cut=signal===0?(step===0?r:.0875):signal===1?([.3125,.2875,.1875][step]||0):step<2?.225:0;
  function panel(a,b,m){
   if(b<=a)return;
   // The colour is enamel on the fingerposts but thin dyed bunting here.
   d(u,mid+a,v-.03125,u+width,mid+b,v+.03125,m)[8]=m===39||m===38?.04:.004;
  }
  panel(-r,-cut,field);
  panel(-cut,cut,mark);
  panel(cut,r,field);
  u+=width;
 }
 finish(s,d,'Regatta pennant');
}
export function baySigns(s){
 for(const bank of [-1,1])for(const z of [27.45,44.55])for(let i=0;i<3;i++)
  regatta(s,bank*(21.84+i*3.35),z,bank>0?i:2-i);
 for(let i=0;i<7;i++){
  const x=24.1+(i%3)*.26,z=-74.7+8.9*i;
  bistro(s,x-1.06,z+1.79,[38,35,38,62,38,35,38][i]);
  if(i%2===0)menu(s,x-1.29,z-3.13,['BAR','VINO','CAFE','RIVA'][i/2]);
 }
 wayfinder(s,23.31,24.98,3,'MARE',1,33);
 wayfinder(s,31.52,-12.57,3,'PIAZZA',1,33);
 wayfinder(s,-24.72,7.25,1,'PONTE',-1,32,.15);
}
