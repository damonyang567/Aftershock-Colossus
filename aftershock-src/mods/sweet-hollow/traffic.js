// Map hooks: start: createTraffic, update(w) { updateLines(w); stepTraffic(w); }
// Local +X is the nose, +Z the passenger kerb. All drawings enter the
// solver as moving stock. Nothing is left behind in the street index.
import {Builder} from '../../solid/frame.js';
import {works,register} from '../../solid/coach.js';
import {vanPress,truckFrame,discWheel,pressShop,cabDoor,glazing,cabRoof,fascia} from '../../solid/boxVan.js';
import {truck} from '../../solid/vehicle.js';
import {letters,stock,cylinder} from '../../solid/kit.js';
import {merge,properties,count,distance2,U} from '../../solid/runs.js';
import {limit} from '../../solid/matter.js';
import {sine,cosine,azimuth,norm,cubeRoot} from '../../solid/scalar.js';
import {orient} from '../../solid/mechanics.js';
import {impulse,local,world} from '../../solid/motion.js';
import {crumple} from '../../solid/failure.js';
import {environment} from '../../solid/conditions.js';

const sides=[-1,1];
const busAxles=[-2.25,3.025],truckAxles=[-1.994,1.989];
const tandem=[...truckAxles,-.998];
const flank=(d,k)=>(x,y,z,X,Y,Z,m,g)=>d(x,y,k>0?z:-Z,X,Y,k>0?Z:-z,m,g);
// Face the reader on either side of the street.
function name(d,k,label,x,y,z,pitch,m){
 const print=k>0?d:(a,b,c,A,B,C,n)=>d(-A,b,-C,-a,B,-c,n);
 letters(print,label,k*x,y,z,pitch,m,1,.0125);
}
function end(d,k){
 return (a,y,x,A,Y,X,m,g)=>d(k>0?x:-X,y,k>0?-A:a,k>0?X:-x,Y,k>0?-a:A,m,g);
}
function plate(f,x,y,id){
 f(-.194,y,x,.194,y+.15,x+.025,56);
 f(-.18,y+.0125,x+.025,.18,y+.1375,x+.0375,23);
 letters(f,id,0,y+.03125,x+.0375,.0125,56,1,.0125);
}
function body(s,d,label){
 // Trim the fittings against one another before registration. A cutter
 // must be able to sever a hinge without finding a second sheet inside.
 const take=d.take;
 d.take=()=>merge(stock(take()));
 return register(s,d,0,label,true);
}
function seat(d,x,y,z,w){
 d(x-.16,y,z-.13,x+.12,y+.27,z+.13,11,24);
 d(x-.26,y+.27,z-w,x+.23,y+.39,z+w,46,11);
 d(x-.27,y+.39,z-w,x-.15,y+.94,z+w,37,14);
 d(x-.265,y+.94,z-w+.0375,x-.1625,y+1,z+w-.0375,46);
}
function motor(d,x,kg){
 const parts=[d(x-.4,.48,-.39,x+.4,1,.39,29)];
 for(const k of sides){
  const f=flank(d,k);
  parts.push(f(x-.36,1,.095,x+.34,1.13,.36,54));
  for(let i=-2;i<=2;i++)parts.push(f(x+i*.14-.046,.65,.39,x+i*.14+.046,.92,.46,11));
 }
 d.weigh(parts,kg);
}
function wheelhouse(f,x,y,paint){
 // Leave the arch open, with a separate rubber return at its edge.
 for(const k of sides)for(const [b,t,w] of [[.47,.64,.5],[.64,.78,.45],[.78,.875,.36],[.875,.95,.25],[.95,.99,.14]]){
  const a=x+k*w;
  f(k<0?x-.56:a,b,y-.075,k<0?a:x+.56,t,y,paint,21);
  f(k<0?a-.05:a,b,y,k<0?a:a+.05,t,y+.0375,37);
 }
 f(x-.56,.99,y-.075,x+.56,1.08,y,paint,23);
 f(x-.17,.99,y,x+.17,1.04,y+.0375,37);
}

function schoolBus(s){
 const d=works(0,0,0,0),yellow=31;
 let j=0;
 for(const x of busAxles){
  for(const k of sides){
   discWheel(d,x,k*.94,j++);
   const f=flank(d,k);
   for(let n=0;n<8;n++){
    const u=x+.165*cosine(n*Math.PI/4),v=.446+.165*sine(n*Math.PI/4);
    f(u-.026,v-.026,1.029,u+.026,v+.026,1.05,56);
   }
   f(x-.078,.36,.53,x+.078,.53,.745,29,210);
   f(x-.43,.2625,.48,x+.43,.35,.58,11,95);
   f(x-.51,.2,.775,x-.475,.57,1.065,37,16);
   wheelhouse(f,x,1.1125,yellow);
  }
  d(x-.105,.325,-.55,x+.105,.53,.55,29,296);
 }
 for(const k of sides){
  const f=flank(d,k);
  f(-3.975,.35,.425,3.9,.725,.59,11,315);
  f(-3.96,.725,.422,3.925,.7875,.6,11,75);
  f(-3.99,.47,1.0375,-2.81,1.08,1.1125,yellow,24);
  f(-1.69,.47,1.0375,1.425,1.08,1.1125,yellow,24);
  f(2.38,.47,1.0375,2.465,1.08,1.1125,yellow,24);
  f(3.585,.47,1.0375,3.86,1.08,1.1125,yellow,24);
  f(-3.98,1.08,1.0375,1.425,1.865,1.1125,yellow,21);
  f(-4,.77,1.1125,-2.81,.855,1.1375,56);
  f(-1.69,.77,1.1125,1.425,.855,1.1375,56);
  for(const y of [1.095,1.577,1.775]){
   f(-4,y,1.1125,1.425,y+.0675,1.15,56);
   f(-4,y+.024,1.15,1.425,y+.041,1.1625,11);
  }
  name(d,k,'SWEET HOLLOW',-1.15,1.2375,1.1125,.0375,56);
  // A two-piece sash in each bay, with an uninterrupted sight line
  // across the aisle above the padded bench backs.
  for(let i=0;i<7;i++){
   const x=-3.975+i*.7625;
   f(x,1.865,1.025,x+.0625,2.682,1.1125,yellow,22);
   f(x+.0625,1.865,1.05,x+.7625,1.913,1.102,56);
   f(x+.0625,1.913,1.05,x+.7625,2.639,1.075,47)[10]=7;
   f(x+.0625,2.24,1.075,x+.7625,2.29,1.11,54);
   f(x+.0625,2.639,1.05,x+.7625,2.682,1.102,56);
   seat(d,x+.36,1.025,k*.648,.352);
  }
  f(1.36,1.865,1.025,1.425,2.682,1.1125,yellow);
  f(-4,2.682,1.0375,2.45,2.875,1.1125,yellow,22);
  f(-4,2.867,1.1125,2.475,2.905,1.15,56);
  for(const x of [-3.9,-1.32,1.26,2.29])f(x,2.75,1.1125,x+.1125,2.813,1.1375,23);
  // The bonnet narrows between the raised front fenders.
  f(2.43,1.08,.76,3.875,1.19,1.1125,yellow);
  f(2.43,1.19,.76,3.875,1.29,1.0375,yellow);
  f(2.43,1.29,.76,3.875,1.35,.955,yellow);
  f(2.4,.79,.71,3.9,1.59,.76,yellow,20);
  for(let a=0;a<6;a++)f(2.65+a*.091,1.365,.76,2.69+a*.091,1.534,.78,56);
  f(2.38,1.08,1.025,2.475,2.682,1.1125,yellow);
  f(2.295,2.54,1.075,2.37,2.59,1.332,11);
  f(2.315,1.85,1.28,2.365,2.55,1.318,11);
  f(2.263,1.85,1.17,2.35,2.25,1.368,56);
  f(2.25,1.885,1.186,2.263,2.223,1.35,54);
 }
 d(-3.99,.7875,-.78,1.425,1,.78,11,67);
 d(1.425,.7875,-.78,2.45,1,.44,11,67);
 d(-3.99,1,-1.038,1.425,1.025,1.038,37,15);
 d(1.425,1,-1.038,2.45,1.025,.44,37,15);
 d(-3.67,.416,-.414,-2.82,.755,.414,17,176);
 for(const x of [-3.55,-3.025])d(x,.39,-.475,x+.07,.422,.475,11,42);
 d(-2.81,.472,-.078,2.9,.596,.078,29,83);
 motor(d,3.225,514);
 d(2.4,1.59,-.76,3.91,1.664,.76,yellow,19);
 d(2.42,1.664,-.68,3.9,1.7,.68,yellow);
 d(2.38,1.025,-1.025,2.46,1.79,1.025,yellow);
 d(2.16,1.46,-1.018,2.38,1.736,.45,56);
 seat(d,1.82,1.025,-.555,.275);
 d(1.425,.47,-1.1125,2.38,1.865,-1.0375,yellow);
 d(1.425,1.865,-1.075,2.38,2.682,-1.05,47)[10]=7;
 // Folding glazed door over a recessed stairwell.
 for(let i=0;i<3;i++){
  const y=.31+i*.23,z=.87-i*.22;
  d(1.425,y,z,2.38,y+.07,z+.25,11,24);
  d(1.425,y+.07,z,2.38,y+.23,z+.038,11,19);
 }
 for(const x of [1.425,1.9]){
  d(x,.355,1.038,x+.05,2.682,1.1,56);
  for(const y of [.355,1.42,2.589])d(x+.05,y,1.038,x+.475,y+.093,1.1,56);
  d(x+.05,.448,1.05,x+.475,2.589,1.075,47)[10]=7;
 }
 d(-4,.7875,-1.038,-3.9375,1.865,1.038,yellow);
 d(-4,.6,-1.038,-3.9375,.7875,1.038,56,29);
 d(-4,1.865,-1.038,-3.9625,2.682,1.038,47);
 for(const z of [-1.05,-.435,.375,.99])d(-4.025,.8,z,-4,2.682,z+.061,56);
 d(-4.025,1.782,-1.038,-4,1.865,1.038,56);
 d(2.4,1.79,-1.025,2.45,2.682,1.025,47)[10]=1;
 d(2.45,1.79,-.0375,2.475,2.682,.0375,56);
 d(-4,2.875,-1.1125,2.475,2.95,1.1125,yellow,24);
 d(-3.975,2.95,-1.025,2.463,3.03,1.025,yellow,17);
 d(-3.86,3.03,-.906,2.4,3.0625,.906,34,12);
 for(const x of [-3,-.61])d(x,3.0625,-.39,x+.68,3.126,.39,54);
 for(const k of sides){
  const f=end(d,k),x=k>0?2.475:4;
  f(-1.06,2.682,x-.088,1.06,2.894,x,yellow);
  f(-.68,2.682,x,.68,2.913,x+.0375,yellow);
  letters(f,'SCHOOL BUS',0,2.72,x+.0375,.0225,56,1,.0125);
  for(const sign of sides){
   for(const z of [.781,.968]){
    const a=z*sign;
    f(a-.0875,2.683,x,a+.0875,2.877,x+.0625,56);
    f(a-.0625,2.718,x+.0625,a+.0625,2.842,x+.0875,z>.9?52:23);
   }
   const a=.915*sign;
   f(a-.153,.836,3.847,a+.153,1.125,4,56);
   f(a-.123,.908,4,a+.123,1.05,4.025,k>0?50:52);
   f(a-.123,.85,4,a+.123,.896,4.025,23);
  }
  f(-1.11,.383,3.85,1.11,.605,4.0875,56,68);
  plate(f,4.0875,.418,'LI27');
 }
 const rear=end(d,-1);
 rear(-.373,1.432,4,.373,1.763,4.025,23);
 letters(rear,'EMERGENCY',0,1.6125,4.025,.0125,56,1,.0125);
 letters(rear,'EXIT',0,1.4875,4.025,.0125,56,1,.0125);
 rear(.15,1.23,4,.33,1.271,4.052,11);
 for(const k of sides){
  const z=k*.727;
  for(const y of [1.265,1.57]){
   rear(z-.115,y-.114,4,z+.115,y+.114,4.025,56);
   rear(z-.0875,y-.081,4.025,z+.0875,y+.081,4.05,y>1.5?23:52);
  }
 }
 d(3.86,.605,-.779,3.9375,1.59,.779,yellow,22);
 d(3.9375,.683,-.625,3.975,1.497,.625,54);
 d(3.975,.72,-.588,4,1.46,.588,56);
 for(let i=0;i<11;i++)d(4,.776,-.54+i*.1,4.025,1.416,-.505+i*.1,36);
 d(4.025,1.22,-.081,4.042,1.297,.081,31);
 // Folded stop paddle on the driver's side, with a white inset rim.
 d(.79,1.28,-1.205,.89,1.83,-1.1125,11);
 for(const [z,m,r] of [[1.205,32,.32],[1.218,22,.3],[1.231,32,.268]]){
  d(.49-r*.42,1.55-r,-z-.013,.49+r*.42,1.55+r,-z,m);
  d(.49-r,1.55-r*.42,-z-.013,.49+r,1.55+r*.42,-z,m);
  d(.49-r*.82,1.55-r*.82,-z-.013,.49+r*.82,1.55+r*.82,-z,m);
 }
 name(d,-1,'STOP',.49,1.488,1.244,.01875,22);
 return body(s,d,'Sweet Hollow School Bus');
}

// The two trades share a pressed cab, drive train and glazed doors. The
// rear bodies have their own stock, clear of the parcel van's vinyl die.
function cab(s,paint){
 const chassis=vanPress(s,0,0,0),d=works(0,0,0,0);
 const enamel=(x,y,z,X,Y,Z,m,g)=>chassis(x,y,z,X,Y,Z,m===35?paint:m,g);
 let j=0;
 for(const x of truckAxles)for(const k of sides)discWheel(chassis,x,k*.884,j++);
 truckFrame(chassis,0,0,0);
 for(const k of sides){
  cabDoor(enamel,k,0);
  seat(d,1.72,.99,k*.48,.263);
  const f=flank(d,k);
  f(1.19,.547,.75,1.51,.645,1.073,54,35);
  f(1.21,.62,.6,1.356,.97,.913,11,78);
  f(-2.537,.195,.75,-2.49,.98,1.05,37);
  f(-2.45,.909,.67,-1.537,.97,1.078,56);
  f(-1.47,.494,.65,.72,.585,.852,54,52);
  for(const x of [-1.418,.61])f(x,.51,.61,x+.08,.935,.714,11,37);
 }
 const windshield=pressShop(enamel,0,0,0);
 glazing(chassis,windshield);windshield.finish();
 fascia(enamel);cabRoof(enamel);
 plate(end(d,1),3.162,.55,paint===35?'PW07':'IC62');
 enamel(1.106,.913,-.971,2.893,.99,.971,11,56);
 enamel(1.106,.99,-.967,1.18,2.3,.967,35,24);
 d(2.575,1.26,-.9,2.89,1.56,.9,37,28);
 d(2.31,1.37,-.487,2.58,1.6,-.42,11);
 d(2.29,1.56,-.637,2.35,1.609,-.27,56);
 motor(d,2.382,475);
 d(-1.38,.394,-.485,-.449,.733,-.035,17,225);
 d(-3.198,.777,-.68,1.115,.911,.68,11,63);
 d(-3.135,.911,-1.065,1.046,.984,1.065,11,48);
 d(-3.268,.367,-.981,-3.119,.493,.981,54,87);
 for(const k of sides){
  const f=flank(d,k);
  f(-3.19,.457,.46,-3.085,.887,.64,11,136);
  f(-3.189,.708,.69,-3.107,.945,1.047,56);
  for(let j=0;j<3;j++)f(-3.213,.751,.71+.11*j,-3.189,.896,.799+.11*j,[22,52,23][j]);
 }
 const take=d.take;
 d.take=()=>chassis.take().concat(take());
 return d;
}

// The handles gather the top of each bag above its sloping shoulders.
// Form the folds from the weight of the original load in the hopper.
function sack(d,z,y,m){
 const bag=pressShop(d,0,0,0);
 cylinder(bag.sheet,-3.135,1.095,z,.278,y-1.095,m,8);
 cylinder(bag.sheet,-3.135,y,z,.183,.088,m,6);
 bag.sheet(-3.18,y+.088,z-.045,-3.09,y+.143,z+.045,22);
 const h=y-1.095+.088,lean=z<0?1:-1;
 let bottom=1.095;
 for(const [t,r] of [[.13,.235],[.32,.265],[.58,.275],[.73,.25],[.83,.2125],[.91,.1625],[.97,.1125],[1,.06]]){
  const top=1.095+t*h;
  cylinder(bag,-3.135+.045*t*t,bottom,z+lean*.05*t*t,r,top-bottom,m,10);
  bottom=top;
 }
 const k=z+lean*.05;
 bag(-3.145,bottom,k-.05,-3.035,bottom+.025,k+.05,22);
 bag(-3.1375,bottom+.025,k-.0875,-3.05,bottom+.05,k+.0875,m);
 bag.finish();
}

function refuse(s){
 const d=cab(s,35);
 // A tandem rear bogie carries a ribbed compactor and open loading
 // hopper. Its rams pin into the cheek plates either side of the mouth.
 for(const k of sides){
  discWheel(d,tandem[2],k*.884,k<0?4:5);
  const f=flank(d,k);
  f(-1.09,.344,.53,-.9,.56,.697,29,207);
  f(-1.45,.909,.666,-.533,.975,1.07,56);
  f(-2.57,.984,.975,.99,3.155,1.0625,35,62);
  f(-2.57,3.155,.918,.99,3.314,1.013,35,40);
  f(-2.57,1.015,1.0625,.99,1.169,1.1375,35,43);
  f(-2.57,2.956,1.0625,.99,3.081,1.1375,35,43);
  for(const x of [-2.55,-1.94,-1.33,-.72,-.11,.5,.907]){
   f(x,1.169,1.063,x+.079,2.956,1.119,35,43);
   f(x+.015,1.169,1.119,x+.065,2.956,1.15,35,23);
  }
  f(-2.416,1.806,1.149,.832,2.545,1.175,34);
  name(d,k,'SANITATION',-.794,2.025,1.175,.048,35);
  f(-2.56,1.268,1.15,.99,1.35,1.175,22);
  for(let j=0;j<6;j++)f(-2.51+j*.59,1.269,1.175,-2.26+j*.59,1.35,1.19,32);
  f(1.43,1.069,1.036,2.608,1.144,1.058,22);
  f(1.845,.988,1.036,2.306,1.256,1.058,22);
  name(d,k,'07',2.076,1.014,1.059,.03125,56);
  // Form the gate, safety stripe and ram from the same sheet stock.
  // Shorter courses smooth the taper without adding layers of steel.
  const gate=pressShop(f,0,0,0);
  function course(draw,t,step){
   const x=-3.606+t*.0675,y=.986+t*.181,Y=.986+(t+step)*.181;
   draw(x,y,.923,-2.55,Y,1.056,35,46);
   draw(x-.045,y,1.056,x+.083,Y,1.115,23,29);
   draw(x+.27,y,1.056,x+.368,Y,1.147,t<8?11:54,68);
  }
  for(let j=0;j<13;j++)course(gate.sheet,j,1);
  for(let j=0;j<13;j+=.25)course(gate,j,.25);
  gate.finish();
  // Turned hinge pins pass through the eyes of the ram.
  const pin=(u,v,w,U,V,W,m)=>gate(u,w,v,U,W,V,m,m===29?56:7.35);
  for(const [x,y] of [[-3.253,1.084],[-2.426,3.245]]){
   gate.sheet(x-.114,y-.114,.914,x+.114,y+.114,1.155,29,56);
   gate.sheet(x-.064,y-.064,1.155,x+.064,y+.064,1.193,54);
   cylinder(pin,x,.914,y,.114,.241,29,10);
   cylinder(pin,x,1.155,y,.065,.038,54,8);
   cylinder(pin,x,1.193,y,.025,.0125,11,4);
   gate.finish();
  }
  f(-3.604,.804,.63,-2.934,.986,1.058,11,88);
  // Recessed tread between the folded edges of the riding step.
  f(-3.861,.54,.697,-3.392,.58,1.1,54,31);
  for(let i=0;i<7;i++){
   const x=-3.85+i*.06875;
   f(x,.58,.7125,x+.0375,.605,1.0875,37,5);
  }
  f(-3.615,.605,.811,-3.523,.821,.91,11,34);
  f(-2.858,2.873,.635,-2.745,3.087,.905,56);
  // Rolled bright bezel, red lens and inset stop light.
  const lamp=(u,v,w,U,V,W,m)=>gate(-V,w,u,-v,W,U,m);
  gate.sheet(-2.885,2.897,.678,-2.858,3.063,.858,52);
  cylinder(lamp,.77,2.858,2.98,.1,.0125,54,12);
  cylinder(lamp,.77,2.8705,2.98,.0875,.0125,32,12);
  cylinder(lamp,.77,2.883,2.98,.065,.0125,52,10);
  gate.finish();
 }
 d(-1.09,.364,-.54,-.9,.52,.54,29,278);
 d(.911,.984,-.975,1.006,3.327,.975,35,64);
 d(-2.564,3.2,-.975,.911,3.314,.975,35,53);
 // Folded channels stiffen the exposed face of the compactor.
 const packer=pressShop(d,0,0,0),fold=end(packer,-1);
 packer.sheet(-2.607,.984,-.977,-2.508,3.292,.977,11,93);
 packer(-2.607,.984,-.977,-2.508,3.292,.977,11,93);
 for(let j=-2;j<=2;j++){
  const u=j*.3375;
  fold(u-.0625,1.497,2.607,u+.0625,2.428,2.645,29,14);
  fold(u-.0375,1.497,2.645,u+.0375,2.428,2.67,11,9);
 }
 fold(-.875,2.365,2.67,.875,2.428,2.728,36,12);
 packer.finish();
 d(-2.793,2.428,-.946,-2.607,3.243,.946,35,52);
 const rear=end(d,-1);
 rear(-.833,2.49,2.793,.833,2.808,2.811,23);
 letters(rear,'KEEP BACK',0,2.541,2.811,.03,56,1,.0125);
 for(const k of sides){
  const f=flank(d,k);
  f(-3.72,1.82,.955,-3.257,1.897,1.016,11);
  f(-3.72,1.193,.955,-3.665,1.82,1.016,54);
  f(-3.731,1.36,.948,-3.654,1.65,1.023,23);
 }
 d(-3.641,.933,-.96,-2.607,1.095,.96,29,94);
 d(-3.717,.944,-1.066,-3.604,1.235,1.066,35,56);
 d(-3.736,1.1,-1.048,-3.717,1.194,1.048,23);
 for(let j=0;j<6;j++)for(let i=0;i<8;i++){
  const z=(j-2.5)*.35+(j<3?1:-1)*(i-3.5)*.0125;
  d(-3.75,1.1+i*.0125,z-.0875,-3.736,1.1125+i*.0125,z+.0875,56);
 }
 // Packer blade and a few tied sacks riding in the hopper.
 d(-2.827,1.08,-.849,-2.607,1.497,.849,36,76);
 sack(d,-.57,1.49,56);
 sack(d,.07,1.65,37);
 sack(d,.615,1.398,56);
 for(const z of [-.72,.72]){
  cylinder(d,.75,3.314,z,.139,.055,56,8);
  cylinder(d,.75,3.369,z,.109,.136,23,8);
 }
 return body(s,d,'Municipal Garbage Truck');
}

// A hollow, flared loudspeaker. Both the throat and the rolled rim
// come off with their bracket when a shot shears through the roof.
function speaker(d){
 d(.118,2.99,-.19,.536,3.063,.19,54);
 for(const z of [-.124,.089])d(.246,3.063,z,.382,3.35,z+.035,56);
 const bell=(x,r,w,depth,m)=>cylinder((a,b,c,A,B,C,n)=>d(b,3.356+a,c,B,3.356+A,C,n),0,x,0,r,depth,m,12,r-w);
 bell(.046,.119,.119,.355,56);
 for(let j=0;j<8;j++)bell(.401+j*.064,.106+.0034*j*j,.052,.064,54);
 bell(.913,.299,.062,.05,62);
 bell(.387,.082,.082,.231,29);
}
function cone(f,x,y,z,scale){
 for(let i=0;i<7;i++){
  const w=(.015+.021*i)*scale;
  f(x-w,y+i*.059*scale,z,x+w,y+(i+1)*.059*scale,z+.025,i%2?23:63);
 }
 for(const [a,b,r,m] of [[-.1,.474,.125,62],[.1,.474,.125,39],[0,.632,.148,38],[.036,.815,.053,32]]){
  const c=x+a*scale,h=y+b*scale,w=r*scale;
  f(c-w,h-w*.65,z,c+w,h+w*.65,z+.038,m);
  f(c-w*.65,h-w,z,c+w*.65,h+w,z+.038,m);
 }
}
function iceCream(s){
 const d=cab(s,34);
 // White walk-in body, mint and vanilla waist bands, and a genuine
 // opening on the passenger side with a stainless counter and freezers.
 for(const k of sides){
  const f=flank(d,k);
  f(-3.19,.984,1.01,1.036,1.537,1.069,34,19);
  f(-3.19,2.396,1.01,1.036,2.898,1.069,34,19);
  f(-3.19,1.537,1.01,k<0?1.036:-2.18,2.396,1.069,34,19);
  if(k>0)f(.455,1.537,1.01,1.036,2.396,1.069,34,19);
  f(-3.202,1.083,1.069,1.046,1.284,1.094,62);
  f(-3.202,1.284,1.069,1.046,1.379,1.094,39);
  f(-3.202,1.379,1.069,1.046,1.414,1.094,23);
  f(1.101,1.083,1.036,2.874,1.284,1.05,62);
  f(1.101,1.284,1.036,2.874,1.379,1.05,39);
  f(-3.209,2.853,1.069,1.05,2.917,1.094,62);
  f(-3.18,2.436,1.069,1.037,2.827,1.094,62);
  name(d,k,'ICE CREAM',-1.031,2.473,1.094,.04375,22);
  for(const x of [-3.19,.961])f(x,.946,1.068,x+.076,2.436,1.1,54);
  cone(f,-2.675,1.531,1.069,.976);
  for(let i=0;i<11;i++)f(-3.02+i*.362,.984,1.069,-2.833+i*.362,1.084,1.082,62);
 }
 d(-3.193,.984,-1.012,-3.126,2.906,1.012,34,27);
 d(.961,.984,-1.012,1.036,2.906,1.012,34,23);
 d(-3.209,2.898,-1.075,1.06,2.993,1.075,34,21);
 d(-3.204,1.092,-1.012,-3.192,1.287,1.012,62);
 const rear=end(d,-1);
 rear(-.837,1.493,3.19,.837,2.419,3.217,62);
 letters(rear,'SLOW',0,1.73,3.217,.06875,22);
 for(const z of [-.86,.86])d(-3.234,2.648,z-.107,-3.188,2.784,z+.107,52);
 // Condenser grille, sunshade, menu, and three flavours on display.
 d(-2.837,2.993,-.742,-1.803,3.236,.742,34,27);
 for(let i=0;i<8;i++)d(-2.761+.119*i,3.236,-.609,-2.702+.119*i,3.26,.609,11);
 d(-2.244,1.472,.854,.525,1.558,1.304,54,28);
 for(const x of [-2.219,.423])d(x,1.558,1.014,x+.07,2.419,1.097,54);
 d(-2.15,1.558,1.026,-1.26,2.396,1.054,47)[10]=7;
 d(-1.265,1.558,1.013,-1.223,2.396,1.081,54);
 for(let i=0;i<12;i++){
  const x=-2.258+.232*i,m=i%2?62:39;
  d(x,2.354,1.069,x+.232,2.411,1.365,m);
  d(x,2.244,1.326,x+.232,2.354,1.365,m);
  d(x+.031,2.206,1.326,x+.201,2.244,1.365,m);
 }
 d(-2.992,.984,-.98,.839,1.659,-.372,54,21);
 for(const x of [-2.875,-1.675,-.475])d(x,1.659,-.927,x+1.111,1.711,-.406,34);
 d(-2.158,1.558,.651,-.794,1.643,.996,34);
 for(let i=0;i<3;i++)cylinder(d,-1.791+i*.282,1.643,.817,.094,.169,[39,62,38][i],7);
 d(.568,1.589,1.069,.93,2.313,1.085,33);
 for(let i=0;i<5;i++)d(.611,1.673+i*.124,1.085,.864,1.706+i*.124,1.106,i%2?39:62);
 name(d,-1,'SWEET HOLLOW',-.612,1.859,1.069,.041,33);
 speaker(d);
 return body(s,d,'Neighborhood Ice Cream Truck');
}

function delivery(s){
 const van=truck(s,0,0,0),d=works(0,0,0,0);
 // Leave a narrow aisle between the two rows. Each taped carton
 // bears on the plywood floor and comes away if its patch is torn out.
 for(const k of sides){
  const f=flank(d,k);
  for(let i=0;i<5;i++){
   const x=-2.685+.79*i,w=i%2?.275:.344,y=1.286+.106*((i+2*k+4)%4);
   f(x-w,.95,.253,x+w,y,.889,i%3===1?57:63,25);
   f(x-.0375,y,.253,x+.0375,y+.0125,.889,39,1);
   f(x-.0375,.95,.889,x+.0375,y+.0125,.902,39,1);
   f(x+.084,y-.218,.889,x+.239,y-.081,.902,57,1);
   for(let j=0;j<4;j++)f(x+.096+j*.0375,y-.196,.902,x+.108+j*.0375,y-.139,.915,56,1);
  }
 }
 return {tag:'Parcel Delivery Van',runs:merge(stock(van.runs.concat(d.take())))};
}

// Tick, x, z, east and south velocity in m/s. A continuous Hermite
// curve lets the drivers brake before a bend. At the throat they pass
// the parked postal van on its left and straighten between its nose
// and the 4.5 m island. Finish the west turn before the water-main
// curb at x=-54.375, allowing for the swing of the bus overhang.
const route=[
 [0,-40,3.625,7.8,0],
 [420,19,2.875,8.6,0],
 [615,39,-1.75,3.73333,0],
 [750,45,.85,3.2,4],
 [808,48,4.6,3.2,4],
 [943,54,8.65,3.6,0],
 [1123,61.25,0,0,-5],
 [1303,52,-9.25,-5.2,0],
 [1498,34,-4.1,-6.5,0],
 [1618,19,-2.875,-8.6,0],
 [2038,-40,-2.875,-7.8,0],
 [2220,-50,-2.5,-2.6,0],
 [2325,-52.9,.4,0,2.6],
 [2430,-50,3.3,2.6,0],
 [2604,-40,2.875,7.8,0]
];
const lap=route[route.length-1][0];
function point(t){
 let j=1;
 while(t>=route[j][0])j++;
 const [a,x,z,u,v]=route[j-1],[b,X,Z,U,V]=route[j];
 const q=(t-a)/(b-a),h=(b-a)/60,p=1-q;
 const blend=q*q*(1+2*p);
 return {x:x+(X-x)*blend+h*p*q*(p*u-q*U),z:z+(Z-z)*blend+h*p*q*(p*v-q*V)};
}
function station(t){
 // Ease the steering over 0.4 seconds. A tangent taken on just one side
 // of a curve join makes a long tail flick as the turning radius changes.
 const a=point((t+lap-12)%lap),b=point((t+12)%lap),p=point(t);
 const dx=b.x-a.x,dz=b.z-a.z,length=norm(dx,dz);
 p.u=dx/length;p.v=dz/length;
 return p;
}
function drive(b,p,q){
 // The curve is for the coach centre. A heavy engine or packer moves
 // the centre of mass off it, especially noticeable on the tight turn.
 const x=p.x+p.u*b.cx-p.v*b.cz,z=p.z+p.v*b.cx+p.u*b.cz;
 const du=q.u-p.u,dv=q.v-p.v;
 b.vx=60*(q.x-p.x+du*b.cx-dv*b.cz)+4*(x-b.x);
 b.vz=60*(q.z-p.z+dv*b.cx+du*b.cz)+4*(z-b.z);
 b.wy=60*(p.v*q.u-p.u*q.v)+6*(b.r[2]*p.u-b.r[0]*p.v);
 // Suspension is only powered over real road. Hold just clear of the
 // 25 mm iron covers, using the solver's two gravity substeps.
 b.vy=environment.book.gravity/80+6*(b.cy+.027-b.y);
 b.wx=b.wx*.36-5*b.r[5];
 b.wz=b.wz*.36+5*b.r[3];
}
function supported(s,b,axles){
 const track=axles===busAxles?.94:.884;
 for(const x of axles)for(const k of sides){
  const u=x-b.cx,v=k*track-b.cz;
  const ground=s.field.at(b.x+u*b.r[0]+v*b.r[6],-.0375,b.z+u*b.r[2]+v*b.r[8]);
  if(ground?.owner.kind!=='road')return false;
 }
 return true;
}
// The generic rigid body prioritises corners and ground contact. A
// narrow mailbox can fit between those points on a broadside skid.
// Add contact points on the surviving skin, never across a cut or an
// open window. They follow the normal swept contact and impulse solve.
function bumpers(b){
 const extra=[],a=b.bounds;
 for(const axis of [0,2]){
  const k=2-axis,step=32;
  for(let i=a[axis]+step/2;i<a[axis+3];i+=step)for(const y of [43,87,145,215]){
   let lo=Infinity,hi=-Infinity;
   for(const q of b.runs){
    if(i<q[axis]||i>=q[axis+3]||y<q[1]||y>=q[4])continue;
    lo=Math.min(lo,q[k]);hi=Math.max(hi,q[k+3]);
   }
   if(lo>=hi)continue;
   for(const t of [lo+.05,hi-.05]){
    extra.push((axis?t:i)/U-b.cx,y/U-b.cy,(axis?i:t)/U-b.cz);
   }
  }
 }
 const points=new Float32Array(b.samples.length+extra.length);
 points.set(b.samples);points.set(extra,b.samples.length);
 b.samples=points;
 const probes=new Uint32Array(points.length/3);
 probes.set(b.probes);b.probes=probes;
}
export function createTraffic(w){
 if(w.state.traffic)return w.state.traffic;
 const s=w.solver,fleet=w.state.traffic=[],yard=new Builder();
 w.state.trafficWrecks=[];
 yard.vanForms=s.site.vanForms??=[];
 const van=delivery(yard);
 // Start the parcel van behind the player on the west turn. Keep the
 // fleet's spacing so opposing mirrors clear at the parked postal van.
 const departures=[[schoolBus(yard),264,busAxles],[refuse(yard),1715,tandem],[iceCream(yard),619],[van,2220]];
 for(const [n,t,axles=truckAxles] of departures){
  const b=s.moves.add([{kind:'vehicle',object:n.tag,runs:n.runs,seat:0,bay:-1}]);
  if(!b)continue;
  s.built+=b.cells;b.vehicle=b.street=true;b.driveSide=0;
  bumpers(b);
  const p=station(t),angle=-.5*azimuth(p.v,p.u);
  b.qy=sine(angle);b.qw=cosine(angle);orient(b);
  b.x=p.x+p.u*b.cx-p.v*b.cz;b.y+=.027;b.z=p.z+p.v*b.cx+p.u*b.cz;
  const next=station(t+1);
  drive(b,p,next);
  const tank=properties(b.runs.filter(a=>a[6]===17));
  fleet.push({b,t:t+1,p:next,axles,tank,last:s.effects[s.effects.length-1]});
 }
 return fleet;
}

// A cutter or rocket recasts the remaining shell. Its slot may already
// belong to a flying panel. Find the actual survivor by its source unit
// and never give a damaged vehicle (or a recycled id) autopilot again.
function survivor(s,old){
 const label=old.units[0].object;
 for(const b of s.moves.bodies.values())if(b.units[0].object===label&&b.kg>=80&&b.fieldOwner==null){
  bumpers(b);
  return b;
 }
}
function deflect(s,r,b){
 const old=r.b;
 let blast,near=Infinity;
 // Include tools applied between ticks. The session may have flushed
 // the event array since the last update, so use the event itself.
 for(let i=s.effects.length-1;i>=0;i--){
  const e=s.effects[i];
  if(e===r.last)break;
  if(e.k!==1&&e.k!==21)continue;
  const distance=norm(e.x-old.x,e.y-old.y,e.z-old.z);
  if(distance<old.radius+e.p&&distance<near){blast=e;near=distance;}
 }
 if(!blast){
  // A torn wheel or sudden steering correction redirects some of the
  // existing road speed. The contact solver handles the ensuing skid.
  const side=old.cz>b.cz?1:-1;
  const force=side*b.kg*Math.min(2.1,norm(b.vx,b.vz)*.28);
  impulse(b,r.axles[1]*b.r[0],-b.cy,r.axles[1]*b.r[2],-b.r[2]*force,0,b.r[0]*force);
  return;
 }
 // The engine transfers the previous rigid velocity to cut stock.
 // Couple the blast to the surviving shell at the torn face, including
 // the moment about the chassis. A hit low on one side can roll it.
 const x=blast.x-b.x,y=blast.y-b.y,z=blast.z-b.z;
 const dx=2*blast.dx-x,dz=2*blast.dz-z,span=Math.max(.5,norm(dx,dz));
 const push=b.kg*limit(blast.p*Math.sqrt(10500/b.kg),1,9);
 impulse(b,x*.7,y*.65,z*.7,dx/span*push,push*.68,dz/span*push);
 // Dynamic cuts don't visit the fixed-stock fuel fuse. Ignite only
 // a ruptured tank, where the fuel spilled in world space.
 const tank=r.tank,[u,v,t]=local(old,blast.x,blast.y,blast.z);
 if(distance2(tank.bounds,u*U,v*U,t*U)>(blast.p*.78*U)**2)return;
 let left=0;
 for(const a of b.runs)if(a[6]===17)left+=count(a);
 if(left>=tank.cells*.75)return;
 const spill=world(old,tank.x,tank.y,tank.z);
 s.bombs.push({at:s.f+11,x:spill[0],y:spill[1],z:spill[2],r:2.45,type:0,ignite:true,seed:s.f*31+old.id});
}
function driving(s,r){
 const b=r.b,h=b.hit;
 if(s.moves.byID[b.id]!==b)return false;
 if(b.fieldOwner!=null||b.sleep||b.r[4]<.96||Math.abs(b.y-b.cy)>.16)return false;
 if(h&&h.owner?.kind!=='road'&&h.speed>2.1&&h.pressure>b.kg*.14)return false;
 // A shove out of the lane mustn't become a burst of catch-up speed.
 const p=r.p,dx=p.x+p.u*b.cx-p.v*b.cz-b.x,dz=p.z+p.v*b.cx+p.u*b.cz-b.z;
 return dx*dx+dz*dz<.35*.35&&supported(s,b,r.axles);
}
// The solver already throws loose props and light fittings. For a
// heavier facade, spend the measured impact work on the contact face.
// A percussion head chips just that part, with no new blast impulse.
function strike(s,b){
 const h=b.hit,n=h?.owner;
 if(!n||n.pinned||n.loose||h.speed<4||(!n.frame&&n.kind!=='tree'))return;
 if(n.kind!=='wall'&&n.kind!=='sash'&&n.kind!=='glass'&&n.kind!=='trim'&&n.kind!=='tree')return;
 const work=.5*h.speed*Math.min(h.pressure,b.kg*h.speed);
 if(work<4300||s.press.some(c=>c.n===n))return;
 const radius=Math.min(.46,cubeRoot((work-3500)/185000));
 s.blast(h.x,h.y,h.z,radius,4,s.f+b.id*31,null,[-h.nx,-h.ny,-h.nz],{owner:n});
}
function release(s,r){
 const b=r.b,h=b.hit;
 s.fallen+=b.cells;s.detachedKg+=b.kg;
 if(s.moves.byID[b.id]!==b){
  const q=survivor(s,b);
  if(q)deflect(s,r,q);
  return q;
 }
 if(b.sleep||b.fieldOwner!=null)return;
 if(h&&h.owner?.kind!=='road'){
  strike(s,b);
  const q=crumple(s,b,h,.5*h.speed*h.pressure);
  if(q){bumpers(q);return q;}
 }
 return b;
}
export function stepTraffic(w){
 const s=w.solver,fleet=w.state.traffic,wrecks=w.state.trafficWrecks;
 if(!fleet)return;
 // Follow the shell for its initial tumble only. It remains a normal
 // rigid body for the rest of the round, including after another cut.
 for(let i=wrecks.length-1;i>=0;i--){
  const q=wrecks[i];
  if(s.moves.byID[q.b.id]!==q.b)q.b=survivor(s,q.b);
  if(!q.b||q.b.sleep||q.b.fieldOwner!=null||s.f>=q.until)wrecks.splice(i,1);
  else strike(s,q.b);
 }
 for(let i=fleet.length-1;i>=0;i--){
  const r=fleet[i],b=r.b;
  if(driving(s,r)){
   r.t=(r.t+1)%lap;
   const next=station(r.t);
   drive(b,r.p,next);
   r.p=next;r.last=s.effects[s.effects.length-1];
   continue;
  }
  const shell=release(s,r);
  if(shell)wrecks.push({b:shell,until:s.f+240});
  fleet.splice(i,1);
 }
}
