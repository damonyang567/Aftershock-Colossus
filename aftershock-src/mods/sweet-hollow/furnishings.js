// Metres, at the middle of the back wall, with +Z into the room. Turns
// match kit.pen (0..3). With 4.2 m clear inside, the right-hand doorway
// spans x = .85..2.05 at z = 4.2. Reserve the adjoining bay for stairs.
//
// Pass a pen to compose in an existing bay, then d.send(site,'furniture',
// frame,level,bay) as usual. Use 'trim' for blinds. A bare Builder places
// independent items directly. A caller's pen is never flushed here.
import {pen,cylinder,stock,gauges} from '../../solid/kit.js';
import {S,U,cell} from '../../solid/runs.js';
import {limit} from '../../solid/matter.js';
import {coffeeCup,teaTowel,dishRim,bedRug} from './interiorDetails.js';

// At half-cell origins, two ways of reaching the same joint can round
// in opposite directions. Break ties once for the entire layout, before
// composing its local turns. No individual profile is rounded twice.
function layout(d,x,y,z,rot){
 const bias=1e-9;
 x+=bias;y+=bias;z+=bias;
 return typeof d==='function'?at(d,x,y,z,rot):pen(x,y,z,rot&3);
}
function at(d,x,y,z,rot){
 const side=rot&3;
 if(side===1)return (a,b,c,A,B,C,m)=>d(x+c,y+b,z-A,x+C,y+B,z-a,m);
 if(side===2)return (a,b,c,A,B,C,m)=>d(x-A,y+b,z-C,x-a,y+B,z-c,m);
 if(side===3)return (a,b,c,A,B,C,m)=>d(x-C,y+b,z+a,x-c,y+B,z+A,m);
 return (a,b,c,A,B,C,m)=>d(x+a,y+b,z+c,x+A,y+B,z+C,m);
}
function finish(target,p,tag,kind='furniture'){
 if(p.take)return target.add(kind,stock(gauges(p.take(),kind)),null,0,{tag});
}
function light(d,x,y,z,X,Y,Z){
 const a=d(x,y,z,X,Y,Z,18);
 a[8]=.055;a[10]=4; // Warm opal diffuser, as on the Meridian pendants.
}
function brass(d,x,y,z,X,Y,Z,fill){
 const a=d(x,y,z,X,Y,Z,55);
 a[8]=fill;a[10]=6; // Polished edges on the original cuttable stock.
}
function feet(d,x,X,z,Z,b,t,w,m){
 for(const u of [x,X-w])for(const v of [z,Z-w])d(u,b,v,u+w,t,v+w,m);
}
function shell(d,fill){
 return (x,y,z,X,Y,Z,m)=>{
  const a=d(x,y,z,X,Y,Z,m);a[8]=fill;return a;
 };
}
function planter(d,x,y,z,glaze){
 const p=at(d,x,y,z,0);
 p(-.075,0,-.075,.075,.1375,.075,glaze)[8]=.11;
 p(-.0875,.1375,-.0875,.0875,.1625,.0875,glaze)[8]=.17;
 p(-.0625,.1625,-.0625,.0625,.1875,.0625,2);
 p(-.05,.1875,-.0375,.0375,.325,.05,42);
 p(-.1375,.225,-.0125,-.05,.275,.075,14);
 p(.0375,.25,-.075,.1125,.3125,.025,58);
 p(-.0375,.3125,-.1125,.0125,.3625,-.0375,14);
}

// The case itself is the recessed panel. The pulls sit on opposite
// sides of the centre reveal, high on the bases and low on the uppers.
function shaker(d,x,X,y,Y,z,upper,right){
 const front=z+.025,h=upper?y+.15:Y-.15,u=right?x+.0375:X-.0375;
 // Oak rails run across the grain of the stiles. Keep the uppers pale
 // so the task lighting reads against the darker base cabinets.
 d(x,y,z,x+.0625,Y,front,upper?41:8);
 d(X-.0625,y,z,X,Y,front,upper?41:8);
 for(const v of [y,Y-.0625])d(x+.0625,v,z,X-.0625,v+.0625,front,upper?41:9);
 brass(d,u-.0125,h-.075,front,u+.0125,h+.075,front+.0375,.19);
}
function cabinets(d,x,X,pair){
 d(x+.0375,0,.0375,X-.0375,.1,.5125,40)[8]=.16;
 d(x,.1,0,X,.875,.575,8)[8]=.115;
 d(x,.875,0,X,.9125,.65,28);
 d(x,1.45,0,X,2.2125,.325,41)[8]=.14;
 d(x,2.2125,0,X,2.2625,.375,41);
 light(d,x+.05,1.425,.2375,X-.05,1.45,.3);
 for(const upper of [false,true]){
  const y=upper?1.4625:.1125,Y=upper?2.2:.8625,z=upper?.325:.575;
  const mid=(x+X)*.5;
  shaker(d,x+.0125,pair?mid-.0125:X-.0125,y,Y,z,upper,!pair);
  if(pair)shaker(d,mid+.0125,X-.0125,y,Y,z,upper,true);
 }
}
function fridge(d){
 d(-1.7625,0,.05,-.9875,.0875,.6375,37)[8]=.12;
 d(-1.8,.0875,0,-.95,1.875,.625,36)[8]=.021;
 // French doors, bottom freezer and an ice dispenser with drip tray.
 for(const x of [-1.8,-1.3625]){
  const door=d(x,.6625,.625,x+.4125,1.8625,.7,54);
  door[8]=.072;door[10]=6;
 }
 for(const x of [-1.45,-1.325])d(x,.8,.7,x+.025,1.45,.7625,11)[8]=.087;
 const freezer=d(-1.8,.1,.625,-.95,.6375,.7,54);
 freezer[8]=.072;freezer[10]=6;
 d(-1.6875,.5375,.7,-1.0625,.575,.7625,11)[8]=.087;
 d(-1.725,.925,.7,-1.5125,1.225,.7125,56)[8]=.12;
 d(-1.7,1.15,.7125,-1.5375,1.175,.725,62);
 d(-1.7375,.9,.7,-1.5,.925,.7625,36)[8]=.12;
}
function range(d){
 d(.45,0,.05,1.15,.1,.5625,37)[8]=.14;
 d(.425,.1,0,1.175,.875,.6125,54)[8]=.042;
 d(.4375,.225,.6125,1.1625,.7375,.6375,56)[8]=.105;
 d(.4875,.275,.6375,1.1125,.625,.65,47);
 d(.4625,.6625,.6375,1.1375,.7,.7125,54)[8]=.13;
 d(.7125,.775,.6125,.8875,.85,.625,11)[8]=.05;
 d(.75,.8,.625,.85,.825,.6375,62);
 for(const x of [.5,.625,.975,1.1])d(x-.025,.7875,.6125,x+.025,.8375,.6625,29)[8]=.18;
 d(.425,.875,0,1.175,.9125,.65,56)[8]=.08;
 const burner=shell(d,.13);
 for(const x of [.6125,.9875])for(const z of [.175,.475]){
  const r=(x<.8)===(z<.3)?.1:.125;
  cylinder(burner,x,.9125,z,r,.0125,36,z>.3?5:3);
  d(x-.0625,.925,z-.0625,x+.0625,.9375,z+.0625,29)[8]=.14;
 }
 // The rear hob carries a covered enamel stockpot. Its handles clear
 // the lid and the cap of the adjacent burner.
 const pot=shell(d,.035);
 cylinder(pot,.9875,.9375,.2,.1375,.15,33,5);
 cylinder(pot,.9875,1.0875,.2,.1375,.025,54,5);
 brass(d,.9625,1.1125,.175,1.0125,1.15,.225,.09);
 for(const u of [.7875,1.125])pot(u,1.025,.175,u+.0625,1.05,.225,29);
 // A returned stainless hood, with a task light under the leading edge.
 d(.6125,1.8125,.025,.9875,2.25,.2875,36)[8]=.025;
 d(.5,1.7375,.025,1.1,1.8125,.4,54)[8]=.06;
 d(.425,1.65,.025,1.175,1.7375,.5125,54)[8]=.06;
 light(d,.5125,1.625,.4125,1.0875,1.65,.475);
}
function island(d){
 const a=-.6875,b=.0125;
 d(-1.15,0,2.15,.525,.1,2.625,40)[8]=.11;
 d(-1.2,.1,2.1,.575,.7125,2.675,8)[8]=.105;
 d(-1.2,.7125,2.1,a,.875,2.675,8)[8]=.12;
 d(b,.7125,2.1,.575,.875,2.675,8)[8]=.12;
 d(a,.7125,2.1,b,.875,2.225,8)[8]=.28;
 d(a,.7125,2.6125,b,.875,2.675,8)[8]=.28;
 for(const [l,r] of [[-1.175,a],[a+.025,b],[b+.025,.55]]){
  const mid=cell((l+r)*.5)*S;
  d(l,.125,2.075,r,.85,2.1,40);
  brass(d,mid-.1,.725,2.0375,mid+.1,.75,2.075,.18);
 }
 for(const x of [-1.2,-.35,.5])d(x,.1,2.675,x+.075,.875,2.7125,40);
 d(-1.2,.1,2.7125,.575,.1625,2.7375,40);
 // An undermount sink with a real well. Four stones meet around the
 // opening. The cabinet doors and back rail hide the sides of the bowl.
 const stone=shell(d,.55),bowl=shell(d,.065);
 stone(-1.25,.875,2.075,a,.925,2.9375,20);
 stone(b,.875,2.075,.625,.925,2.9375,20);
 stone(a,.875,2.075,b,.925,2.225,20);
 stone(a,.875,2.6125,b,.925,2.9375,20);
 bowl(a,.7125,2.225,b,.725,2.6125,54);
 for(const u of [a,b-.0125])bowl(u,.725,2.225,u+.0125,.875,2.6125,54);
 for(const v of [2.225,2.6])bowl(a+.0125,.725,v,b-.0125,.875,v+.0125,54);
 d(-.3875,.725,2.375,-.2875,.7375,2.475,29)[8]=.08;
 d(-.3625,.925,2.675,-.3125,1.2125,2.725,54)[8]=.11;
 d(-.3625,1.2125,2.45,-.3125,1.2625,2.725,54)[8]=.11;
 d(-.3625,1.15,2.45,-.3125,1.2125,2.5,54)[8]=.11;
 brass(d,-.3,.925,2.675,-.2625,1.0125,2.7125,.16);
 // The drying cloth turns down the end of the stone, away from both
 // stools. A blue-rimmed plate rests on the horizontal fold.
 teaTowel(at(d,.625,.925,2.65,1),60);
 d(.1625,.925,2.35,.5625,.95,2.65,39)[8]=.055;
 const dish=shell(d,.21);
 cylinder(dish,.3625,.95,2.5,.1375,.025,34,5);
 dishRim(at(d,.3625,.975,2.5,0),.15,.0125,33,.21);
}
function stool(d,x){
 const z=3.0625;
 cylinder(shell(d,.115),x,0,z,.2,.0375,11,3);
 d(x-.025,.0375,z-.025,x+.025,.625,z+.025,11)[8]=.16;
 d(x-.15,.2375,z-.1375,x+.15,.2625,z-.025,55)[8]=.17;
 cylinder(d,x,.625,z,.2125,.05,9,5);
 cylinder(shell(d,.26),x,.675,z,.1875,.05,60,5);
}

// x -1.8..1.8, z 0..3.275. Clear work aisle from .7625 to 2.0375.
export function kitchenSet(d,x,y,z,rot=0){
 const p=layout(d,x,y,z,rot);
 fridge(p);finish(d,p,'French-door refrigerator');
 cabinets(p,-.925,.425,true);cabinets(p,1.175,1.8,false);
 p(-.925,.9125,0,1.8,1.45,.025,45);
 p(.425,1.45,0,1.175,2.25,.025,45);
 // Running bond ceramic behind the range. Each reveal stops at the
 // mortar bed and the top row ends just below the extractor.
 for(let j=0;j<4;j++){
  const h=.9125+j*.1825;
  for(let u=.425-(j%2)*.1875;u<1.175;u+=.375){
   p(Math.max(u,.425),h,.025,Math.min(u+.375,1.175)-.0125,h+.17,.0375,34)[8]=.58;
  }
 }
 // A breadboard racked on edge behind the knife block.
 p(-.875,.9125,.0625,-.5,1.275,.1,9);
 p(-.7375,1.275,.0625,-.6375,1.375,.1,8);
 // Oak knife block with three different lengths of ebony handle.
 p(-.775,.9125,.15,-.5375,1.1125,.325,9);
 for(let j=0;j<3;j++){
  const u=-.7375+j*.0625;
  p(u,1.1125,.2125,u+.0375,1.25-.025*j,.2625,56)[8]=.19;
 }
 planter(p,1.55,.9125,.2375,33);
 finish(d,p,'Shaker cabinets');
 range(p);finish(d,p,'Range and extractor');
 island(p);finish(d,p,'Granite sink island');
 for(const u of [-.775,.15]){stool(p,u);finish(d,p,'Counter stool');}
}

// A weighted foot, spun brass neck and separate shade. The reading
// lamps sit on glazed pedestals. The standard has a wider drum shade.
function lamp(d,x,y,z,tall){
 const h=y+(tall?1.325:.2625),r=tall?.175:.1;
 cylinder(shell(d,.14),x,y,z,r,.0375,55,tall?5:3);
 let stem=y+.0375;
 if(!tall){
  d(x-.075,stem,z-.075,x+.075,y+.1375,z+.075,35)[8]=.07;
  d(x-.05,y+.1375,z-.05,x+.05,y+.175,z+.05,35)[8]=.07;
  stem=y+.175;
 }
 brass(d,x-.0125,stem,z-.0125,x+.0125,tall?h-.075:h,z+.0125,.27);
 if(tall){
  // A spun collar under a two-stage opal shade. The warm skirt casts
  // the widest silhouette, with a narrower shoulder above the seam.
  brass(d,x-.0375,h-.075,z-.0375,x+.0375,h,z+.0375,.085);
  const shade=(a,b,c,A,B,C)=>light(d,a,b,c,A,B,C);
  cylinder(shade,x,h,z,.2375,.2,18,5);
  cylinder(shade,x,h+.2,z,.2,.0875,18,5);
 }else{
  for(let i=0;i<3;i++){
   const a=.1625-i*.025;
   light(d,x-a,h+i*.075,z-a,x+a,h+(i+1)*.075,z+a);
  }
 }
 const top=h+(tall?.2875:.225);
 brass(d,x-.0375,top,z-.0375,x+.0375,top+.0375,z+.0375,.085);
}

function sectional(d){
 // The chaise reaches onto the rug. Its toe sits one cell higher.
 for(const x of [-1.2,1.1])d(x,0,.1,x+.1,.15,.85,40);
 d(.5125,.0125,1.5375,1.05,.15,1.625,40)[8]=.34;
 const foam=shell(d,.21);
 foam(-1.3,.15,.025,1.3,.325,.925,46);
 foam(.375,.15,.925,1.1375,.325,1.725,46);
 foam(-1.3,.325,.025,1.3,.775,.1625,46);
 for(const x of [-1.3,1.125]){
  foam(x,.325,.1625,x+.175,.6625,.9625,46);
  foam(x+.0125,.6625,.175,x+.1625,.7,.9375,39);
 }
 // Boxed seat cushions with inset crowns and backs raked away
 // from the knees. Keep the three seams all the way to the deck.
 for(const u of [-.75,0,.75]){
  const end=u>0?1.775:u===0?.9625:.975;
  const crown=u===0?.4875:.5,top=u>0?.925:u<0?.9375:.9125;
  foam(u-.3625,.325,.1625,u+.3625,.4625,end,39);
  foam(u-.3375,.4625,.2,u+.3375,crown,end-.0375,39);
  foam(u-.35,.425,end,u+.35,.4375,end+.0125,48);
  foam(u-.3625,crown,.1625,u+.3625,.775,.3625,39)[10]=7;
  foam(u-.35,.775,.1,u+.35,top,.3125,39);
  foam(u-.325,top,.125,u+.325,top+.025,.2875,39);
 }
 // A buttoned canvas cushion and a lower, striped lumbar pillow.
 for(const u of [-.875,.775]){
  const m=u<0?38:60,r=u<0?.1875:.25,t=u<0?.8125:.725;
  foam(u-r,.5,.3625,u+r,t,.5,m);
  foam(u-r+.025,.525,.5,u+r-.025,t-.025,.55,m);
  foam(u-r+.0375,t,.3625,u+r-.0375,t+.05,.475,m);
  if(u<0)foam(u-.025,.6375,.55,u+.025,.6875,.5625,46);
  else for(const x of [u-.175,u+.15])foam(x,.525,.55,x+.025,t-.025,.5625,39);
 }
 // The throw turns over both edges of the arm. Its inside leaf lands
 // on the seat and the outside hem hangs just above the timber feet.
 d(-1.325,.7,.5125,-1.0625,.725,.85,46);
 d(-1.125,.5,.5125,-1.0625,.7,.85,46);
 d(-1.325,.275,.5125,-1.3,.7,.85,46)[10]=7;
 for(const h of [.3,.35])d(-1.3375,h,.5125,-1.325,h+.025,.85,39);
 // Rubber remote with a separate red key and silver rocker.
 d(1.175,.7,.5375,1.25,.725,.7625,37)[8]=.24;
 d(1.1875,.725,.7125,1.2125,.7375,.7375,32)[8]=.08;
 d(1.1875,.725,.6125,1.2375,.7375,.6625,36)[8]=.08;
}
function books(d,x,y,z){
 d(x,y,z,x+.225,y+.05,z+.3,38);
 d(x+.025,y+.0125,z+.3,x+.2125,y+.0375,z+.3125,57);
 d(x-.0375,y+.05,z+.05,x+.25,y+.1,z+.2375,35)[8]=.065;
 d(x-.025,y+.0625,z+.2375,x+.225,y+.0875,z+.25,57);
}
function coffeeTable(d){
 for(const x of [-.5375,.3875]){
  for(const v of [1.8125,2.3125])d(x,.0375,v,x+.0375,.3875,v+.0375,11)[8]=.13;
  d(x,.0125,1.8125,x+.0375,.0375,2.35,11)[8]=.15;
 }
 d(-.5,.1625,1.825,.3875,.2,2.3375,40);
 d(-.6375,.3875,1.775,.525,.45,2.3875,9);
 books(d,-.4375,.45,1.8875);
 coffeeCup(d,.2625,.45,2.1125,34);
}
function media(d){
 feet(d,-1.5125,.5375,.075,.4,0,.125,.0625,40);
 d(-1.5875,.125,.025,.6125,.175,.45,40);
 d(-1.5875,.175,.025,.6125,.5125,.0625,40);
 d(-1.6125,.5125,0,.6375,.5625,.4625,9);
 for(const x of [-1.5875,-.025]){
  d(x,.175,.0625,x+.6375,.5125,.425,40)[8]=.13;
  d(x+.025,.2,.425,x+.6125,.4875,.45,8);
  brass(d,x+.2375,.425,.45,x+.4,.45,.475,.24);
 }
 // Recessed AV bay, receiver with pilot lamp and standing disc cases.
 d(-.95,.325,.0625,-.025,.35,.4125,40);
 d(-.85,.175,.1,-.325,.3,.4,56)[8]=.045;
 d(-.7875,.2375,.4,-.6875,.25,.4125,62);
 d(-.4375,.2125,.4,-.3875,.2625,.425,54)[8]=.1;
 // Silver disc deck with a black tray in the upper bay.
 d(-.825,.35,.0875,-.3375,.425,.3875,54)[8]=.05;
 d(-.775,.3875,.3875,-.5375,.4,.4,56)[8]=.08;
 const cases=[57,38,46,39,60];
 for(let i=0;i<cases.length;i++){
  const u=-.3125+i*.05;
  d(u,.175,.175,u+.05,.325,.375+(i%2)*.025,cases[i]);
 }
 // 60-inch 16:9 panel. Smoked glass has an opaque backing and a
 // one-cell bezel, so it reflects the room without exposing the wall.
 for(const u of [-1.0125,.0375]){
  d(u-.05,.5625,.0625,u+.05,.5875,.35,11)[8]=.14;
  d(u-.025,.5875,.1625,u+.025,.6875,.2125,11)[8]=.12;
 }
 // A stepped electronics pack behind the thin panel, a brushed chin
 // below the glass, and a standby eye at the right-hand corner.
 d(-.9625,.7125,.125,-.0125,1.1,.175,37)[8]=.085;
 d(-1.1625,.6875,.175,.1875,1.4625,.2125,56)[8]=.064;
 d(-1.15,.7125,.2125,.175,1.45,.225,47)[8]=.14;
 d(-1.15,.6875,.2125,.175,.7125,.225,11)[8]=.061;
 d(.1125,.6875,.225,.15,.7,.2375,32)[8]=.045;
 // Matte soundbar between the feet, with two metal end caps.
 d(-.9125,.5625,.3,-.0625,.65,.4,37)[8]=.085;
 for(const x of [-.925,-.0625])d(x,.5625,.3,x+.0125,.65,.4,54)[8]=.12;
 d(-.5375,.6,.4,-.4375,.6125,.4125,36)[8]=.035;
 planter(d,-1.3875,.5625,.2375,34);
}

// x -1.8375..1.3875, z 0..3.975. A 1.2 m aisle across the front and
// a .625 m gap behind the coffee table let a standing player reach the seats.
export function livingRoomSet(d,x,y,z,rot=0){
 const p=layout(d,x,y,z,rot);
 media(p);finish(d,p,'Walnut media console');
 lamp(p,1.15,0,.2375,true);finish(d,p,'Brass floor lamp');
 bedRug(p,-1.8,1.675,.7375,3.025,38,.0125);finish(d,p,'Bound kilim');
 coffeeTable(p);finish(d,p,'Oak coffee table');
 sectional(at(p,-.5375,0,4,2));finish(d,p,'Chaise sectional');
}

// Queen bed. The side rails run into the headboard below the upholstered
// inset. The folded runner turns down over both edges of the duvet.
function bed(d){
 const soft=shell(d,.18);
 d(-.8375,0,0,.8375,1.1125,.075,40)[8]=.34;
 d(-.8625,1.1125,0,.8625,1.175,.1125,9);
 for(const u of [-.775,-.25,.275])soft(u,.6125,.075,u+.5,1.05,.125,46);
 for(const u of [-.8,.725])d(u,0,1.9875,u+.075,.2,2.0625,40);
 d(-.825,.2,.075,.825,.325,2.15,40)[8]=.22;
 d(-.8375,.325,.075,.8375,.3625,2.1625,9)[8]=.42;
 soft(-.8,.3625,.075,.8,.5875,2.125,39);
 soft(-.7875,.5875,.125,.7875,.625,2.1125,41);
 for(const x of [-.725,.05]){
  soft(x,.625,.15,x+.675,.7375,.55,39);
  soft(x+.05,.7375,.175,x+.625,.775,.5125,39);
  soft(x+.05,.625,.55,x+.1,.7375,.5625,46);
 }
 soft(-.825,.625,.5875,.825,.725,2.1375,39);
 soft(-.7875,.725,.6125,.7875,.7625,2.1125,39);
 soft(-.825,.7625,.5875,.825,.8125,.8125,46);
 for(const u of [-.825,.8])soft(u,.4,.5875,u+.025,.625,2.1375,39)[10]=7;
 soft(-.825,.4125,2.1375,.825,.725,2.1625,39)[10]=7;
 d(-.85,.7625,1.5625,.85,.8,1.975,60);
 for(const u of [-.85,.825])d(u,.3625,1.5625,u+.025,.7625,1.975,60);
 for(const v of [1.6125,1.9])d(-.85,.8,v,.85,.8125,v+.025,39);
}

// A shared carcass in two sizes. The drawers are thin faces over a
// hollow case, with a dark reveal between the flush oak fronts.
function chest(d,w,h,columns,rows){
 d(.0375,0,.05,w-.0375,.0875,.4,40)[8]=.19;
 d(0,.0875,0,w,h-.05,.4125,40)[8]=.115;
 d(-.025,h-.05,-.0125,w+.025,h,.4625,9);
 const width=w/columns,rise=(h-.1625)/rows;
 for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
  const x=width*i,u=x+cell(width*.5)*S,y=.1+j*rise;
  d(x+.0125,y,.4125,x+width-.0125,y+rise-.0125,.4375,8);
  brass(d,u-.075,y+rise*.5,.4375,u+.075,y+rise*.5+.025,.475,.23);
 }
}
function writingDesk(d){
 feet(d,.0375,1.2625,.0375,.55,0,.7375,.05,40);
 d(0,.7375,0,1.3,.7875,.5875,9);
 d(.0875,.55,.05,1.2125,.7375,.0875,40);
 d(.0875,.6125,.0875,.4375,.7375,.55,8)[8]=.21;
 d(.2,.65,.55,.325,.675,.5875,55)[8]=.22;
 // A blotter with an open notebook, centre gutter and a pencil.
 d(.4875,.7875,.1625,1.1375,.8,.5375,60);
 for(const x of [.6125,.8125])d(x,.8,.225,x+.1875,.825,.475,57);
 d(1.0625,.8,.2375,1.075,.8125,.425,63);
 books(d,.125,.7875,.15);
}
function deskChair(d){
 feet(d,.5875,1.0125,.4125,.8125,0,.4125,.05,40);
 d(.5625,.4125,.3875,1.0375,.475,.8375,46);
 for(const x of [.5875,.9625])d(x,.475,.7875,x+.05,.9,.8375,40);
 for(const y of [.6125,.725,.8375])d(.6375,y,.7875,.9625,y+.0625,.8375,9);
}

// x -1.975.. .925, z 0..4.175. Tucking the chair under the desk leaves
// a 1.2375 m cross aisle between the chair back and the foot of the bed.
export function bedroomSet(d,x,y,z,rot=0){
 const p=layout(d,x,y,z,rot);
 bed(at(p,-.525,0,0,0));finish(d,p,'Queen bed');
 for(const u of [-1.95,.4]){
  const t=at(p,u,0,.0375,0);
  chest(t,.5,.6,1,2);lamp(t,.25,.6,.2125,false);
  finish(d,p,'Bedside chest and reading lamp');
 }
 const dresser=at(p,-.7,0,4.1625,2);
 chest(dresser,1.225,.8875,2,3);
 dresser(.1375,.8875,.0375,1.0875,1.65,.1,40)[8]=.28;
 dresser(.1875,.9375,.1,1.0375,1.6,.1125,10)[8]=.25;
 dresser(.1625,.8875,.2125,.4375,.925,.3875,55)[8]=.12;
 dresser(.225,.925,.25,.375,1.0125,.35,35)[8]=.075;
 finish(d,p,'Double dresser and mirror');
 const study=at(p,.7625,0,4.175,2);
 writingDesk(study);finish(d,p,'Writing desk');
 deskChair(at(study,0,0,-.0625,0));finish(d,p,'Ladder-back chair');
}

// z is the inside face of the reveal. The rail bears on the header
// at y1 and projects towards -Z, clear of the glazing. 0 = down, 1 = up.
// Each blade has a high rear edge and a low nose joined over one cell.
// The gathered blades compress into one bundle above the moving rail.
export function windowBlinds(d,x0,y0,x1,y1,z,openRatio=.25){
 const w=x1-x0,h=Math.floor((y1-y0)*U+1e-7);
 if(w<.2||h<12)return;
 const p=layout(d,x0,y1,z,0),open=limit(openRatio,0,1);
 const travel=h-8,stack=Math.min(5,Math.floor(travel/6));
 const gathered=Math.round(open*stack),lift=Math.round(open*(travel-stack));
 const free=travel-lift-gathered,top=-(5+gathered)*S,bottom=top-free*S;
 p(0,-5*S,-.1,w,0,0,41)[8]=.18;
 p(0,-2*S,-.1125,w,0,-.1,9);
 if(gathered)p(S,top,-.075,w-S,-5*S,-S,54)[8]=.025;
 const blades=Math.floor((free+1)/5);
 for(let i=0;i<blades;i++){
  const y=top-Math.round((i+.5)*free/blades-1.5)*S;
  p(S,y-S,-.05,w-S,y,-S,41)[8]=.065;
  p(S,y-3*S,-.075,w-S,y-S,-.0375,41)[8]=.033;
 }
 p(0,bottom-3*S,-.0875,w,bottom,-S,41)[8]=.25;
 const inset=Math.min(.175,w*.2);
 if(free||gathered)for(const u of [inset,w-inset]){
  p(u-S,bottom,-.0875,u+S,-5*S,-.075,39)[8]=.07;
 }
 // The longer cord lifts the rail, the shorter one tilts the blades.
 for(let i=0;i<2;i++){
  const x=w-.05-i*.05,tip=-limit(Math.round(h*(.34+i*.1+open*.24)),6,h-3)*S;
  p(x-S,tip,-.1,x,-5*S,-.0875,46)[8]=.12;
  p(x-.025,tip-.0375,-.1125,x+S,tip,-.0875,55)[8]=.085;
 }
 finish(d,p,'Venetian blind','trim');
}

function mailbox(d){
 // Cedar post, cantilever, knee and a copper post cap.
 d(-.075,0,0,.075,1.3875,.15,8);
 d(-.0875,1.3875,-.0125,.0875,1.425,.1625,24)[8]=.052;
 d(-.0625,.925,.15,.0625,1.025,.6375,9);
 d(-.05,.8,.15,.05,.925,.3,8);
 d(-.05,.875,.3,.05,.925,.3875,8);
 // Rolled shoulders, contrasting door, latch and raised signal flag.
 d(-.15,1.025,.175,.15,1.2375,.7,8)[8]=.18;
 d(-.125,1.2375,.175,.125,1.3,.7,9)[8]=.19;
 d(-.0875,1.3,.175,.0875,1.3375,.7,9)[8]=.22;
 d(-.1375,1.0375,.7,.1375,1.2375,.725,40);
 d(-.1,1.2375,.7,.1,1.2875,.725,40);
 d(-.0375,1.2375,.725,.0375,1.275,.775,55)[8]=.11;
 d(.15,1.1375,.5,.175,1.4125,.5375,32)[8]=.12;
 d(.15,1.3375,.5375,.175,1.4125,.6625,32)[8]=.12;
}
function fence(d,privacy){
 const h=privacy?1.875:1.075,w=privacy?2.575:2.325,m=privacy?8:41;
 for(const x of [0,w]){
  d(x-.0625,0,0,x+.0625,h,.125,m);
  d(x-.0875,h,-.025,x+.0875,h+.05,.15,privacy?9:41);
  d(x-.05,h+.05,.0125,x+.05,h+.0875,.1125,m);
 }
 for(const y of [.2,h-.3625])d(.0625,y,.025,w-.0625,y+.0875,.0875,m);
 if(privacy){
  // Tongue-and-groove boards share their edges but alternate the
  // proud face by one cell. There are no sight lines between them.
  for(let i=0;i<14;i++){
   const u=.0625+i*.175;
   d(u,.0625,.0875,u+.175,1.75,i%2?.125:.1125,i%5===2?9:8);
  }
  d(.0625,1.75,.0125,w-.0625,1.8125,.15,9);
 }else for(let i=-5;i<=5;i++){
  const u=w*.5+i*.2,y=.75+.125*(i/5)**2;
  d(u-.0625,.075,.0875,u+.0625,y,.125,41);
  d(u-.0375,y,.0875,u+.0375,y+.0625,.125,41);
  d(u-.0125,y+.0625,.0875,u+.0125,y+.1,.125,41);
 }
}
function hoop(d){
 const steel=shell(d,.089);
 steel(-.225,0,0,.225,.0625,.4375,11);
 steel(-.075,.0625,.1375,.075,3.4625,.2875,11);
 steel(-.075,3.0875,.2875,.075,3.2625,.7,11);
 steel(-.2125,2.95,.625,.2125,3.0875,.7,11);
 // Transparent regulation board with a contrasting shooter's square.
 for(const x of [-.9,.85])steel(x,2.75,.675,x+.05,3.8125,.75,56);
 for(const y of [2.75,3.7625])steel(-.85,y,.675,.85,y+.05,.75,56);
 d(-.85,2.8,.7,.85,3.7625,.725,10)[8]=.3;
 for(const y of [3.05,3.4625])d(-.3,y,.725,.3,y+.0375,.7375,41);
 for(const x of [-.3,.2625])d(x,3.0875,.725,x+.0375,3.4625,.7375,41);
 steel(-.1125,2.95,.725,.1125,3.05,.9,32);
 // Open hoop, 45 cm bore. All four sections of net hang from the
 // ring itself. The drawcord and the centre of the net stay open.
 cylinder(shell(d,.23),0,3.0125,1.1625,.2625,.0375,32,15,.225);
 for(let side=0;side<4;side++){
  const lace=shell(at(d,0,0,1.1625,side),.035);
  lace(-.0125,2.8125,.225,.0125,3.0125,.25,39);
  lace(-.0125,2.7875,.1625,.0125,2.8125,.25,39);
  lace(-.0125,2.625,.1625,.0125,2.7875,.1875,39);
  lace(.1625,2.625,.1625,.1875,3.0125,.1875,39);
  lace(-.1875,2.6,.1625,.1625,2.625,.1875,39);
 }
}

// Turn the kit's vertical cylinder onto a horizontal axle.
function wheel(d,x,y,z,r,w){
 const axle=(a,b,c,A,B,C,m)=>d(b,a,c,B,A,C,m);
 cylinder(shell(axle,.31),y,x,z,r,w,37,r<.1?3:5);
}
function cart(d,body,lid){
 const resin=shell(d,body===11?.007:.018);
 resin(-.2125,.075,.075,.2125,.475,.5625,body);
 resin(-.2625,.475,.0375,.2625,.95,.6125,body);
 resin(-.2875,.95,.0125,.2875,1.0125,.65,lid);
 resin(-.2375,1.0125,.075,.2375,1.05,.5875,lid);
 resin(-.125,.9,.6125,.125,.95,.6625,37);
 for(const x of [-.225,.175])resin(x,.875,-.05,x+.05,.95,.0375,body);
 d(-.225,.875,-.0875,.225,.925,-.05,37)[8]=.1;
 d(-.1125,.6875,.6125,.1125,.775,.625,41)[8]=.07;
 d(-.1875,0,.5125,.1875,.075,.5625,37)[8]=.18;
 for(const x of [-.2875,.2125])wheel(d,x,.1125,.1125,.1125,.075);
}
function grill(d){
 const enamel=shell(d,.045);
 for(const x of [-.3875,.325])for(const z of [.0875,.5375]){
  wheel(d,x,.075,z,.075,.0625);
 }
 enamel(-.425,.15,.025,.425,.225,.6,11);
 enamel(-.3875,.225,.05,.3875,.7125,.5625,56);
 for(const x of [-.375,.0125]){
  enamel(x,.2375,.5625,x+.3625,.7,.5875,54);
  enamel(x+.1375,.6,.5875,x+.2375,.625,.625,11);
 }
 enamel(-.45,.7125,0,.45,.875,.625,54);
 for(const x of [-.3125,-.1,.1,.3125])enamel(x-.0375,.75,.625,x+.0375,.825,.675,29);
 for(const x of [-.775,.45]){
  enamel(x,.8,.025,x+.325,.8625,.5875,11);
  enamel(x,.8625,.025,x+.325,.8875,.5875,54);
 }
 // Barrel lid, lid thermometer and a stand-off handle with daylight
 // behind the grip. The work shelves stop outside the firebox.
 enamel(-.4375,.875,.0125,.4375,1.075,.6125,56);
 enamel(-.4375,1.075,.0625,.4375,1.175,.5625,56);
 enamel(-.4375,1.175,.1375,.4375,1.2375,.4875,56);
 enamel(-.05,1.0875,.5625,.05,1.1625,.5875,54);
 enamel(-.025,1.1,.5875,.025,1.15,.6,41);
 for(const x of [-.3,.2625])enamel(x,1,.6125,x+.0375,1.0375,.7125,54);
 enamel(-.3625,1,.7125,.3625,1.0375,.7625,54);
}

// Street at +Z. Envelope x -3.84..3.52, z 0..4.15. The two fence
// sections bound the patio, leaving the central walk and driveway open.
export function suburbanYardProps(d,x,y,z,rot=0){
 const p=layout(d,x,y,z,rot);
 fence(at(p,-3.75,0,.025,0),true);finish(d,p,'Cedar privacy fence','prop');
 fence(at(p,-3.75,0,3.8,0),false);finish(d,p,'Scalloped pickets','prop');
 mailbox(at(p,-1.075,0,3.375,0));finish(d,p,'Cedar mailbox','prop');
 grill(at(p,-2.4375,0,.475,0));finish(d,p,'Patio gas grill','prop');
 hoop(at(p,1.925,0,.125,0));finish(d,p,'Driveway basketball hoop','prop');
 cart(at(p,3.425,0,2.15,3),11,35);finish(d,p,'Refuse cart','prop');
 cart(at(p,3.425,0,2.8875,3),33,33);finish(d,p,'Recycling cart','prop');
}
