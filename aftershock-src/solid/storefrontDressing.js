// The storefronts use the finished .15 m walk. Each removable fitting has
// its own contact with the ground, a shelf or a bracket. Nothing in the
// displays bears a building load or changes a shop's existing frame.
import {pen,letters,cylinder,stock,gauges} from './kit.js';
import {merge,S} from './runs.js';
import {cosine,sine,azimuth} from './scalar.js';
import {raised} from './signmaker.js';
import {mountTitle} from './clockwork.js';
import {slateProfile} from './slate.js';
import {venetianBlinds} from './windowKit.js';

const walk=.15,iron=29,oak=9,walnut=40,brass=55,zinc=36,cream=39,red=38,green=35;
const signs=[-1,1];

// Cut the joints once, after weighing the original folded sheet and tube.
// Keep the turned fittings on the surface-net path, including loose pieces.
function fit(s,d,tag,kind='furniture',pitch=0){
 const rows=d.take();
 for(const a of rows){
  const m=a[6];
  if(m===iron||m===11||m===brass||m===54||m===zinc||m===24||m===18)gauges([a],'fixture');
 }
 const part=s.add(kind,merge(stock(gauges(rows,'furniture'))),null,0,{tag});
 if(pitch){part.stock=true;part.surface=pitch;part.blend=true;}
 return part;
}

// The enamel panels have real raised type. The casting only replaces
// complete letters, so a hole in the name shows the actual broken strokes.
function nameplate(s,d,side,name,w,y,z,h,paint){
 d(-w,y,z,w,y+h+.15,z+.0375,paint)[8]=.046;
 for(const v of [y,y+h+.125])d(-w,v,z+.0375,w,v+.025,z+.05,brass);
 const title=raised(d,name,0,y+.075,z+.0375,h,.14,true);
 const part=fit(s,d,name+' • enamel sign','trim');
 mountTitle(s,part,side,title);
}

// Two types of cut flower. A daisy has a spreading corolla and dark
// button. The roses cup a smaller, differently coloured centre. Keep
// foliage in its own material so the leaf pass can grow sprays from it.
function flower(d,x,y,z,base,m,seed,dir){
 const daisy=m===23||m===cream||m===62,r=daisy?.0625:.05;
 const leaf=seed%3?14:58;
 d(x-S,base,z-S,x+S,y,z+S,60)[8]=.22;
 const h=y-.1-(seed%3)*.025;
 d(x+(dir<0?-.0875:S),h,z-.0375,x+(dir<0?-S:.0875),h+.0625,z+.0375,leaf);
 const petal=(a,b,c,A,B,C,t)=>d(x+a,y+b,z+c,x+A,y+B,z+C,t)[8]=.023;
 if(daisy){
  petal(-r,0,-.025,r,.0375,.025,m);
  for(const k of signs)petal(-.025,0,k*.04375-.01875,.025,.0375,k*.04375+.01875,m);
  petal(-.0375,.0375,-.0375,.0375,.05,.0375,m);
  petal(-.025,.05,-.025,.025,.075,.025,m===23?walnut:23);
 }else{
  petal(-r,0,-.0375,r,.0625,.0375,m);
  petal(-.0375,.0625,-r,.0375,.075,r,m);
  petal(-.025,.075,-.025,.025,.1,.025,m===32?red:23);
 }
}

function bouquet(s,d,x,y,z,seed){
 // A seamed zinc pail with a rolled foot, flared shoulder, bale pivots
 // and an open lip. The stems meet the dark insert inside the rim.
 const rim=y+.3375;
 for(const [b,r,h,m] of [[0,.125,.025,iron],[.025,.1125,.1,zinc],
  [.125,.125,.1125,zinc],[.2375,.1375,.075,zinc],[.3125,.15,.025,54]]){
  cylinder(d,x,y+b,z,r,h,m,8);
 }
 cylinder(d,x,rim,z,.15,.025,54,8,.125);
 cylinder(d,x,rim,z,.125,.0125,60,8);
 // A split brass bail drops down the street side. The little labels
 // hang below the rim, clear of the leaves spilling over it.
 for(const k of signs){
  const u=x+k*.1375;
  d(u-.025,rim-.1125,z-.025,u+.025,rim-.0625,z+.025,brass);
  d(u-S,rim-.1125,z,u+S,rim-.0875,z+.15,brass);
 }
 d(x-.15,rim-.1125,z+.1375,x+.15,rim-.0875,z+.1625,brass);
 d(x-.075,rim-.2375,z+.1375,x+.075,rim-.1125,z+.15,57);
 d(x-.05,rim-.1625,z+.15,x+.05,rim-.15,z+.1625,green)[8]=.08;
 d(x-.025,rim-.2,z+.15,x+.025,rim-.1875,z+.1625,walnut);
 const palette=[32,cream,23,red,62,32,23];
 for(let i=0;i<7;i++){
  const t=i*Math.PI/3+seed*.71,r=i===6?0:.1125;
  const u=x+r*cosine(t),v=z+r*sine(t);
  const h=rim+(i===6?.4:.225+.0375*((i*3+seed)%5));
  flower(d,u,h,v,rim+.0125,palette[(seed+(i%4===0?1:0))%7],seed*7+i,u>x?-1:1);
 }
 // A skirt of salal and short sprigs between the tall flowers. Limit
 // its spread at the sides so neighbouring pails stay independent.
 for(const k of signs){
  const u=x+k*.1375,v=z+k*.1375;
  d(u-.025,rim+.025,z-.075,u+.025,rim+.2,z+.075,58);
  d(x-.0875,rim+.025,v-.025,x+.0875,rim+.1875,v+.025,14);
  d(x-.05,rim-.0375,v-.05,x+.05,rim+.075,v+.05,42);
  const b=x+k*.075;
  d(b-.0375,rim+.025,z+.075,b+.0375,rim+.175,z+.15,42);
  d(b-.0375,rim+.175,z+.0875,b+.0375,rim+.2375,z+.1625,seed%2?cream:red)[8]=.045;
  d(b-.025,rim+.2375,z+.1,b+.025,rim+.25,z+.15,23)[8]=.04;
 }
 fit(s,d,'Florist • zinc pail and cut blooms');
}

function florist(s,x,z,side,wide){
 const d=pen(x,walk,z,side),w=wide?.7625:.55;
 // The front and rear pairs of feet are joined by the open end frames.
 // Stagger the pails so the bottom flowers show between the upper ones.
 for(const k of signs){
  const u=k*(w-.075);
  for(const v of [-.3875,.3875]){
   d(u-.05,0,v-.05,u+.05,.05,v+.05,iron);
   d(u-.0375,.05,v-.0375,u+.0375,v<0?.5875:.2,v+.0375,walnut);
  }
  d(u-.0375,.125,-.35,u+.0375,.2,.35,walnut);
  d(u-.0375,.2,-.0875,u+.0375,.5875,-.0125,walnut);
  d(u-.0375,.525,-.35,u+.0375,.5875,-.0875,walnut);
 }
 for(const [v,y] of [[0,.2],[-.45,.5875]]){
  for(let j=0;j<3;j++)d(-w,y,v+j*.15,w,y+.05,v+j*.15+.1375,oak)[8]=.55;
  d(-w,y+.05,v+.4125,w,y+.1125,v+.4375,green);
  d(-w,y+.1125,v+.4125,w,y+.1375,v+.4375,brass);
 }
 d(-w,.1,.425,w,.2,.45,green);
 for(const u of [-w+.1,w-.1])d(u-.025,.6375,-.4375,u+.025,1.675,-.3875,iron);
 // The rack is load-bearing trim for the separate sign and pails.
 fit(s,d,'Florist • tiered oak bucket stand','trim');
 nameplate(s,d,side,wide?'BLOOMS':'ROSES',w,1.55,-.3875,wide?.1875:.1625,green);
 for(let j=0;j<2;j++){
  const n=wide?4-j:3-j;
  for(let i=0;i<n;i++)bouquet(s,d,(i-(n-1)/2)*.35,j?.6375:.25,j?-.2125:.2,(i+3*j+(wide?0:2))%7);
 }
}

// Suspended porcelain barrel. Lay the stripes along a helix on the
// perimeter of the *physical* cylinder. A cut through the enamel exposes
// the white core. Coalesce equal colours up each vertical strip.
function barberPole(s,d){
 const x=-1.325,z=.575,foot=1.2125,r=10;
 for(const [h,w,t,m] of [[0,.075,.05,brass],[.05,.1125,.05,iron],[.1,.1625,.05,54],
  [.15,.15,.05,brass],[1,.15,.05,brass],[1.05,.1625,.05,54],[1.1,.1125,.075,iron],
  [1.175,.0875,.0375,brass],[1.2125,.1125,.05,18],[1.2625,.1375,.1,18],
  [1.3625,.1125,.05,18],[1.4125,.075,.025,18]]){
  cylinder(d,x,foot+h,z,w,t,m,12);
 }
 const colours=[32,34,33,34];
 for(let j=-r;j<r;j++){
  const edge=Math.round(Math.sqrt(r*r-(j+.5)**2));
  for(let i=-edge;i<edge;i++){
   const a=i+.5,b=j+.5,core=a*a+b*b<=(r-1.5)**2;
   const phase=Math.floor(azimuth(b,a)*16/Math.PI)+32;
   for(let k=0;k<64;){
    const end=core?64:Math.min(64,k+8-(k+phase)%8);
    const m=core?34:colours[Math.floor((k+phase)/8)%4];
    d(x+i*S,foot+.2+k*S,z+j*S,x+(i+1)*S,foot+.2+end*S,z+(j+1)*S,m)[8]=.043;
    k=end;
   }
  }
 }
 fit(s,d,'Barber • helical enamel pole and opal globe','trim',S);
}

// The retractable canvas uses the same band fitter as a sloping roof.
// Record each coloured gore independently in bottom-to-top course order.
// Damage removes only the exact spans that no longer match the drawing.
function awning(s,d){
 const bands=[],rows=[];
 for(let i=0;i<13;i++){
  const u=-1.625+i*.25,m=i%2?cream:i%4?33:red;
  for(let j=0;j<16;j++){
   const y=2.625+j*.025,v=1.675-j*.1;
   d(u,y,v,u+.25,y+.025,v+.1375,m)[8]=m===33?.006:.065;
  }
  const strip=d.take(),a=strip[0],b=strip[strip.length-1],first=rows.length;
  rows.push(...strip);
  const edge=(q,k)=>[q[0]*S,q[k]*S,q[2]*S,q[3]*S,q[5]*S];
  bands.push({first,end:rows.length,low:edge(a,1),high:edge(b,4)});
 }
 const part=s.add('awning',rows,null,0,{tag:'Barber • striped canvas awning'});
 part.surface=slateProfile(part,{bands});
 // Rolled hem and a contrasting piped scallop on each stripe.
 d(-1.65,2.55,1.7125,1.65,2.625,1.7875,iron);
 for(let i=0;i<13;i++){
  const x=-1.625+i*.25,m=i%2?cream:i%4?33:red;
  for(let j=0;j<7;j++){
   const u=x+j*.25/7,h=2.475-.1*Math.sqrt(1-((j-3)/3.5)**2);
   d(u,h,1.7875,u+.25/7,2.625,1.8125,m)[8]=m===33?.005:.07;
   d(u,h-.025,1.7875,u+.25/7,h,1.8125,i%2?33:cream)[8]=.012;
  }
 }
 fit(s,d,'Barber • scalloped striped valance','awning');
}

function barber(s){
 // Open-air chair against a glazed dressing station on the west avenue.
 // The back, chair, sign, canvas, globe and glass can all break separately.
 const d=pen(-63.875,walk,15.5,3);
 for(const k of signs){
  const u=1.45*k;
  d(u-.0875,0,-.15,u+.0875,.075,.4375,iron);
  d(u-.0625,.075,-.0625,u+.0625,3.425,.0625,33)[8]=.071;
  d(u-.075,3.425,-.075,u+.075,3.4875,.075,brass);
  const arm=k<0?u-.05:u;
  d(arm-.025,2.55,.0625,arm+.025,2.6125,1.7125,iron);
  d(u-.025,2.6125,.0625,u+.025,2.9125,.125,iron);
  d(u-.05,2.4875,.0625,u+.05,2.55,.3,brass);
  d(u-.0375,2.55,1.675,u+.0375,2.625,1.7125,brass);
 }
 d(-1.3875,.0875,-.0875,1.3875,.1875,.35,walnut)[8]=.11;
 d(-1.3875,.1875,-.0625,1.3875,.9,.3625,walnut)[8]=.066;
 for(let i=0;i<5;i++){
  const u=-1.3625+i*.55;
  for(let j=0;j<3;j++){
   const y=.2125+j*.225;
   d(u,y,.3625,u+.525,y+.2,.3875,oak);
   d(u+.175,y+.1,.3875,u+.35,y+.1375,.425,brass);
  }
 }
 d(-1.4,.9,-.1,1.4,.975,.4625,34)[8]=.2;
 d(-1.4,.9,.4625,1.4,.95,.475,brass);
 d(-1.3875,2.35,-.0625,1.3875,3.425,.0625,33)[8]=.045;
 d(-1.625,2.925,.0625,1.625,3.025,.175,iron);
 d(-1.575,3.425,-.125,1.575,3.4875,.1375,walnut);
 // Brass-framed looking glass between two independently glazed sidelights.
 d(-.825,.975,-.0625,.825,2.35,.0125,56)[8]=.024;
 for(const y of [.975,2.275])d(-.825,y,.0125,.825,y+.075,.0875,brass);
 for(const k of signs){
  const u=.7875*k;
  d(u-.0375,1.05,.0125,u+.0375,2.275,.0875,brass);
  for(let i=0;i<4;i++){
   const y=1.1625+.3125*i;
   d(u-.0375,y,.0875,u+.0375,y+.075,.125,18)[10]=4;
  }
 }
 // Offset the twin wall brackets to meet the axis of the pole.
 for(const y of [1.3125,2.2625]){
  d(-1.4875,y,.0625,-1.4,y+.05,.4125,iron);
  d(-1.4875,y,.3625,-1.2875,y+.05,.4125,iron);
 }
 fit(s,d,'Barber • walnut station and iron brackets','wall');
 nameplate(s,d,3,'BARBER',1.3625,3.025,.0625,.2375,33);
 for(const u of [-1.3875,.825]){
  d(u,.975,-.0375,u+.5625,2.35,-.0125,10);
  fit(s,d,'Barber • sidelight','glass');
  venetianBlinds(d,u+.025,.9875,u+.5375,2.35,.0875,.075,{lift:u<0?.72:.47,tilt:.4});
  fit(s,d,'Barber • Venetian blind','trim');
 }
 d(-.75,1.05,.0125,.75,2.275,.0375,47);
 fit(s,d,'Barber • looking glass','glass');
 for(let i=0;i<5;i++){
  const u=-.9+i*.15,t=1.15+.0375*(i%3);
  d(u-.05,.975,.225,u+.05,t,.325,[green,62,34,33,green][i])[8]=.09;
  d(u-.05,1.0125,.325,u+.05,1.0875,.3375,57);
  d(u-.025,t,.25,u+.025,t+.05,.3,54);
  d(u-.0375,t+.05,.2625,u+.025,t+.075,.3,iron);
  fit(s,d,'Barber • tonic bottle');
 }
 for(let i=0;i<3;i++){
  const y=.975+i*.0625;
  d(.45,y,.125,.9,y+.0625,.4,cream);
  d(.5125,y,.4,.5625,y+.0625,.4125,red);
 }
 fit(s,d,'Barber • folded towels');
 barberPole(s,d);
 awning(s,d);
 // Hydraulic foot, treadle, red upholstery, head rest and chrome piping.
 const seat=pen(-65.0375,walk,15.5,1);
 for(const [y,r,h,m] of [[0,.375,.05,iron],[.05,.325,.05,54],[.1,.1625,.0875,iron],
  [.1875,.1,.2625,54],[.45,.2,.075,iron]])cylinder(seat,0,y,0,r,h,m,10);
 seat(-.35,.525,-.325,.35,.5875,.325,54)[8]=.04;
 seat(-.3375,.5875,-.325,.3375,.7125,.325,red);
 seat(-.3375,.7125,-.325,.3375,1.175,-.2,red);
 seat(-.3625,.5875,-.35,.3625,1.1875,-.325,walnut);
 // Chrome edging, leather ribs and an inset brass maker's plate on
 // the back facing the pavement. Leave the latches outside the pad.
 for(const y of [.6125,1.125])seat(-.3375,y,-.375,.3375,y+.0375,-.35,54);
 for(let j=-3;j<=3;j++){
  const a=j*.0875;
  seat(a-.0375,.65,-.3875,a+.0375,1.125,-.35,red);
  for(const y of [.7125,1.0375])seat(a-S,y,-.4,a+S,y+.025,-.3875,brass);
 }
 seat(-.1375,.825,-.4125,.1375,.95,-.3875,brass);
 seat(-.1125,.85,-.425,.1125,.925,-.4125,walnut);
 seat(-.075,.875,-.4375,.075,.9,-.425,cream);
 seat(.35,.6375,-.2875,.475,.6875,-.225,54);
 seat(.4375,.675,-.2625,.475,.925,-.225,54);
 seat(.425,.925,-.275,.4875,1,-.2125,walnut);
 for(const k of signs){
  const x=k*.375;
  for(const v of [-.225,.225])seat(x-.0375,.5375,v-.0375,x+.0375,.85,v+.0375,54);
  seat(x-.0625,.85,-.3125,x+.0625,.925,.3125,red);
  seat(x-.05,.925,-.2875,x+.05,.95,.2875,cream);
  seat(k*.1-.025,1.175,-.2875,k*.1+.025,1.2875,-.2375,54);
  seat(k*.2125-.025,.25,.25,k*.2125+.025,.525,.3125,54);
 }
 seat(-.2125,1.2875,-.325,.2125,1.425,-.1375,red);
 seat(-.275,.2,.2125,.275,.25,.6375,iron);
 for(let i=0;i<6;i++)seat(-.25,.25,.325+.05*i,.25,.2625,.35+.05*i,54);
 fit(s,seat,'Barber • hydraulic chair');
}

// Rubber casters with a through axle, fork, pivot and recessed hub.
function wheels(d,w,depth){
 for(const k of signs)for(const side of signs){
  const x=k*w,z=side*depth;
  const axle=(a,b,c,A,B,C,m)=>d(a,c,b,A,C,B,m);
  cylinder(axle,x,z-.025,.075,.075,.05,37,6);
  for(const t of signs){
   const v=z+t*.0375;
   d(x-.025,.0625,v-S,x+.025,.1625,v+S,54);
   d(x-.025,.05,v-S,x+.025,.1,v+S,iron);
  }
  d(x-.05,.1625,z-.05,x+.05,.1875,z+.05,iron);
  d(x-.025,.1875,z-.025,x+.025,.225,z+.025,brass);
 }
}

// Exposed page blocks sit between bookcloth covers. A few editions have
// a headband, a paper jacket or an illustrated cover turned to the street.
const cloth=[33,green,walnut,red,63,60,46,33,32,green,cream];
function spines(d,a,b,y,z,seed){
 for(let i=0;a<b-.025;i++){
  const k=(i*7+seed)%11,u=Math.min(b,a+.05+(k%4)*S);
  const top=y+.2+((seed*3+i*5)%7)*S,edge=z-(i%3)*S;
  d(a,y,edge-.175,u,top-S,edge-S,57);
  d(a,y,edge-S,u,top,edge,cloth[k])[8]=.052;
  if(i%3!==1)d(a,top-.075,edge,u,top-.05,edge+S,k%2?brass:57)[8]=.048;
  a=u;
 }
}
function cover(d,x,y,z,k){
 const m=cloth[k],ink=m===cream?walnut:57;
 d(x-.125,y,z-.0625,x+.125,y+.325,z-S,57);
 d(x-.125,y,z-S,x+.125,y+.3375,z,m)[8]=.07;
 d(x-.1,y+.275,z,x+.1,y+.3,z+S,ink);
 d(x-.075,y+.2375,z,x+.075,y+.25,z+S,ink);
 // A sun over a layered harbour skyline, all set in the jacket.
 d(x+.025,y+.1375,z,x+.075,y+.1875,z+S,23);
 for(let j=0;j<5;j++){
  const u=x-.09375+j*.0375;
  d(u,y+.05,z,u+.0375,y+.0875+((j+k*2)%4)*.025,z+S,j%2?62:ink);
 }
}
function maps(d){
 // A folded city plan: the bend in the river crosses two bridges,
 // with a red rail line and stations printed over the street grid.
 d(-.525,1.05,-.15,.1625,1.3875,-.1125,walnut);
 d(-.5125,1.0625,-.1125,.15,1.375,-.1,57);
 for(let i=0;i<6;i++){
  const u=-.475+i*.1125;
  d(u,1.0875,-.1,u+S,1.35,-.0875,63)[8]=.02;
 }
 for(let i=0;i<4;i++){
  const y=1.1+i*.075;
  d(-.5,y,-.1,.1375,y+S,-.0875,63)[8]=.02;
 }
 for(let i=0;i<12;i++){
  const u=-.4875+i*.05,y=1.225+.0625*sine(i*.65);
  d(u,y,-.0875,u+.05,y+.05,-.075,62)[8]=.025;
  if(i===3||i===9)d(u,y-S,-.075,u+.025,y+.0625,-.0625,walnut);
 }
 d(-.475,1.15,-.0875,.125,1.175,-.075,red);
 for(const u of [-.425,-.2,.05])d(u,1.1375,-.075,u+.0375,1.1875,-.0625,33)[8]=.02;
 // Tied charts, with a dark hollow at the top of each paper roll.
 for(let i=0;i<3;i++){
  const u=.2375+i*.125,h=1.375-(i%2)*.0625;
  cylinder(d,u,1.05,-.0875,.05,h-1.05,57,4);
  cylinder(d,u,1.175,-.0875,.0625,.0375,i===1?green:red,5);
  d(u-.025,h,-.1125,u+.025,h+S,-.0625,walnut);
 }
}
function books(s,z,atlas){
 const d=pen(53.3375,walk,z,1),paint=atlas?green:33;
 wheels(d,.4875,.1625);
 for(const k of signs){
  const u=.575*k;
  for(const v of [-.225,.2])d(u-.025,.225,v,u+.025,1.1125,v+.05,paint)[8]=.08;
  d(u-.025,1.1125,-.225,u+.025,1.1625,.25,oak);
  d(u-.025,.225,-.225,u+.025,1.1125,-.175,walnut);
 }
 // Push rail and two shelves with brass toe strips. Keep both carts
 // independent so a hit to a wheel can pitch just one into the lane.
 const h=atlas?1:-1;
 for(const v of [-.1875,.1875])d(h*.6375-.0875,.9125,v-.025,h*.6375+.0875,.9625,v+.025,brass);
 d(h*.725-.025,.9125,-.2125,h*.725+.025,.9625,.2125,walnut);
 for(let j=0;j<2;j++){
  const y=.225+.3875*j;
  d(-.5875,y,-.25,.5875,y+.05,.2625,oak)[8]=.46;
  d(-.55,y+.05,-.2375,.55,y+.3875,-.2125,walnut);
  d(-.55,y+.05,.2375,.55,y+.1,.2625,brass);
  if(j===0)spines(d,-.5375,.5375,y+.05,.2,atlas?2:0);
  else{
   spines(d,-.5375,.1625,y+.05,.2,atlas?3:5);
   for(let i=0;i<(atlas?5:3);i++){
    const a=.2+(i%2)*.025,t=y+.05+i*.0625;
    d(a,t,-.1,a+.2875,t+.05,.1875,57);
    d(a,t+.05,-.1125,a+.2875,t+.0625,.2,cloth[(i+2)%11])[8]=.085;
   }
  }
 }
 d(-.6125,1,-.25,.6125,1.05,.2625,oak)[8]=.46;
 for(const u of [-.4875,.4875])d(u-.025,1.05,-.2375,u+.025,1.675,-.1875,iron);
 d(-.55,1.05,-.1875,.55,1.1625,-.1625,paint)[8]=.12;
 if(atlas)maps(d);
 else for(let j=0;j<4;j++)cover(d,(j-1.5)*.275,1.05,-.1,j*3);
 // An open sample volume with a red ribbon, opposite two bound folios.
 for(let i=0;i<2;i++){
  const x=atlas?.05:-.4875,y=1.05+i*.0625;
  d(x,y,-.05,x+.425,y+.05,.2125,57);
  d(x-S,y+.05,-.0625,x+.4375,y+.0625,.225,i?walnut:green)[8]=.19;
 }
 const x=atlas?-.2625:.2625;
 d(x-.225,1.05,-.0625,x+.225,1.075,.25,red);
 for(const t of [-.2125,.0125]){
  d(x+t,1.075,-.05,x+t+.2,1.1125,.2375,57);
  for(let j=0;j<5;j++)d(x+t+.025,1.1125,j*.0375,x+t+(j===4?.125:.175),1.125,j*.0375+S,46);
 }
 d(x-S,1.075,.0375,x+S,1.1125,.2875,red);
 fit(s,d,atlas?'Bookshop • atlas cart':'Bookshop • fiction cart','trim');
 nameplate(s,d,1,atlas?'MAPS':'BOOKS',.5375,1.425,-.1875,.1625,paint);
}

function chalkboard(s,x,z,side,tarts){
 const d=pen(x,walk,z,side);
 // Open A-frame, folding stay and a chalk ledge. At the hinge the
 // diagonal leg ends flush with the back of the standing frame.
 for(const k of signs){
  const a=k*.4;
  d(a-.0375,0,.2,a+.0375,1.3375,.275,oak);
  for(let i=0;i<16;i++){
   const v=-.35+i*.03125;
   d(a-.0375,i*.075,v,a+.0375,(i+1)*.075,v+.075,walnut);
  }
  d(a-.05,1.2,.1125,a+.05,1.2875,.2,brass);
  d(a-.0125,.4375,-.15,a+.0125,.475,.2,iron);
  d(a-.025,1.2125,.275,a+.025,1.2625,.2875,brass);
 }
 d(-.3625,.2,.2125,.3625,1.2625,.25,56)[8]=.065;
 for(const y of [.125,1.2625])d(-.3625,y,.2,.3625,y+.075,.275,oak);
 d(-.425,.2,.25,.425,.2375,.3625,walnut);
 for(let i=0;i<2;i++)d(i*.125,.2375,.3,i*.125+.1,.2625,.325,i?23:41);
 letters(d,tarts?'FRESH':'DAILY',0,1.0625,.25,.021,cream,1,S);
 // Steam and three diagonal scores on the loaf in the chalk sketch.
 for(const u of [-.125,0,.125]){
  d(u,.9375,.25,u+.025,.975,.2625,cream);
  d(u+S,.975,.25,u+.0375,1.0125,.2625,cream);
 }
 for(let j=-7;j<=7;j++){
  const u=j*.025,h=.85+.075*Math.sqrt(1-(j/7.5)**2);
  d(u-S,.8125,.25,u+S,h,.2625,23);
  if((j+7)%4===2)d(u-S,h-.05,.2625,u+S,h,.275,walnut);
 }
 for(const u of [-.3125,.2375])d(u,.8625,.25,u+.075,.8875,.2625,cream);
 for(const y of [.3,.7125])d(-.3,y,.25,.3,y+.0125,.2625,cream);
 for(let j=0;j<2;j++){
  const y=.55-j*.175;
  letters(d,(tarts?['TART','BUN']:['LOAF','ROLL'])[j],-.1,y,.25,.0175,41,1,S);
  letters(d,String((tarts?4:6)-j*2),.225,y,.25,.0175,23,1,S);
 }
 fit(s,d,'Bakery • folding chalkboard easel');
}

// Bake the crescent in overlapping, tapering rolls. A dark fold shows
// where each lamination curls under. The end horns turn towards the glass.
function crescent(d,x,y,z){
 for(let j=-3;j<=3;j++){
  const a=Math.abs(j),u=x+j*.0375,v=z+a*a*S,h=y+.1125-a*.025;
  d(u-.01875,y,v-.05,u+.01875,h-.0125,v+.05,63)[8]=.085;
  d(u-.01875,h-.0125,v-.0375,u+.01875,h,v+.0375,23)[8]=.08;
 }
}
function pastries(s){
 // East avenue, outside the workshop row. Open service back, replaceable
 // front glass, lit shelves, cooling trays and a folded paper bag stack.
 const d=pen(64.525,walk,42.25,1),w=.9;
 wheels(d,.7625,.25);
 d(-w,.225,-.35,w,.3,.35,walnut)[8]=.4;
 d(-.8625,.3,-.325,.8625,.775,.325,green)[8]=.021;
 for(let i=-6;i<=6;i++){
  const u=i*.125;
  d(u-.05,.3125,.325,u+.05,.7625,.35,oak)[8]=.52;
 }
 d(-.9375,.775,-.375,.9375,.85,.375,34)[8]=.08;
 for(const u of [-.9,.85])for(const v of [-.325,.3])
  d(u,.85,v,u+.05,1.625,v+.05,brass);
 for(const y of [.85,1.2125,1.575]){
  d(-.85,y,-.325,.85,y+.05,.35,green)[8]=.078;
  d(-.85,y,.35,.85,y+.05,.375,brass);
  if(y>.85)d(-.7875,y-.025,-.25,.7875,y,-.1875,18)[10]=4;
 }
 d(-.9375,1.625,-.375,.9375,1.675,.3875,oak)[8]=.45;
 d(-.9375,1.675,-.375,.9375,1.7,.3875,brass);
 for(let j=0;j<4;j++){
  const x=-.7375+(j%2)*.0375,y=1.7+j*.0375;
  d(x,y,-.175,x+.3875,y+.0375,.15,57);
  d(x+.075,y,.15,x+.125,y+.0375,.1625,red);
 }
 // A case is the support for its glazing and both trays. Ordinary loose
 // furniture cannot hold a pane in the solver's contact graph.
 fit(s,d,'Bakery • oak and brass pastry counter','trim');
 nameplate(s,d,1,'BAKERY',.6875,.3375,.35,.225,green);
 for(const u of [-.8875,.8625]){
  d(u,.85,-.275,u+.025,1.625,.3,10);
  fit(s,d,'Bakery • glass return','glass');
 }
 for(let j=0;j<2;j++){
  const y=.9+j*.3625;
  d(-.85,y,.3125,.85,y+.3125,.3375,10);
  fit(s,d,'Bakery • glass display front','glass');
  for(const k of signs){
   const u=k*.4125;
   d(u-.3875,y,-.2375,u+.3875,y+.025,.2875,54);
   d(u-.3625,y+.025,-.225,u+.3625,y+.0375,.25,57);
   for(let i=-1;i<=1;i++)for(let row=0;row<2;row++){
    const a=u+i*.2375,v=-.1375+row*.225,t=y+.0375;
    if(j&&k<0){crescent(d,a,t,v);continue;}
    const dough=(...args)=>d(...args)[8]=.065;
    cylinder(dough,a,t,v,.1,.05,63,8);
    cylinder(dough,a,t+.05,v,.0875,.025,j?cream:k<0?walnut:23,7);
    if(j){
     for(const dir of signs)d(a+dir*.0375-.025,t+.075,v-.025,a+dir*.0375+.025,t+.1125,v+.025,32)[8]=.12;
     d(a-S,t+.075,v+.025,a+.025,t+.1,v+.0625,green)[8]=.04;
    }else{
     for(let p=-1;p<=1;p++)d(a+p*.0375-S,t+.075,v-.05,a+p*.0375+S,t+.0875,v+.05,cream);
    }
   }
   d(u-.125,y+.025,.2625,u+.125,y+.1625,.275,57);
   letters(d,j?'4':'2',u,y+.05,.275,S,walnut,1,S);
   fit(s,d,j?k<0?'Bakery • butter croissants':'Bakery • berry tartlets':'Bakery • iced buns');
  }
 }
}

// Paneled café troughs. Slats and soil stop at the inside of the rim.
// The taller bay trees alternate ends, leaving the table visible between
// them. Sprays get real branch volumes and move with the broken planter.
function planter(s,x,z,side,hand){
 const d=pen(x,walk,z,side);
 for(const k of signs)for(const j of signs){
  const u=k*.6625,v=j*.1875;
  d(u-.05,0,v-.05,u+.05,.0875,v+.05,iron);
  d(u-.0375,.0875,v-.0375,u+.0375,.525,v+.0375,green)[8]=.092;
  d(u-.05,.525,v-.05,u+.05,.6,v+.05,brass);
 }
 d(-.7,.0875,-.225,.7,.1375,.225,walnut)[8]=.49;
 for(const k of signs){
  const v=k*.2,u=k*.675;
  d(u-.025,.1375,-.1875,u+.025,.525,.1875,walnut);
  for(let i=0;i<11;i++){
   const a=-.6125+i*.1125;
   d(a,.2125,v-.025,a+.1,.45,v+.025,i%3===0?oak:8)[8]=.35;
  }
  for(const y of [.1375,.45]){
   d(-.7,y,v-.0375,.7,y+.075,v+.0375,green)[8]=.052;
   for(const t of [-.575,0,.575]){
    d(t-.025,y+.0125,k*.2375-S,t+.025,y+.0625,k*.2375+S,brass);
   }
  }
  d(-.725,.525,v-.05,.725,.575,v+.05,oak);
  d(u-.05,.525,-.15,u+.05,.575,.15,oak);
 }
 d(-.65,.1375,-.175,.65,.5125,.175,2)[8]=.19;
 const stem=.475*hand;
 d(stem-.0375,.5125,-.0375,stem+.0375,1.275,.0375,15);
 for(let j=0;j<5;j++){
  const r=[.1375,.2375,.2875,.225,.1375][j],y=1.025+j*.125;
  d(stem-r,y,-r*.75,stem+r,y+.125,r*.75,j===4?58:j<2?42:14);
  for(const k of signs){
   const a=k<0?-r:r*.75;
   d(stem-r*.625,y,a,stem+r*.625,y+.125,a+r*.25,k<0?14:58);
  }
 }
 for(let j=0;j<7;j++){
  const u=(j-3)*.175,h=.6875+((j+hand+1)%3)*.05;
  d(u-.0875,.5125,-.15,u+.0875,h,.15,j%3?14:58);
  for(const k of signs){
   const v=.2125*k;
   d(u-.075,.575,v-.0875,u+.075,h,v+.0875,j%2?58:42);
   if((j+k)%3===0)d(u-.0625,side===2?.4875:.35,v+k*.0875-.05,u+.0625,.65,v+k*.0875+.05,42);
  }
  if(Math.abs(u-stem)>.15){
   const v=j%2?.075:-.075;
   flower(d,u,h+.2125,v,.5125,j%3?red:cream,j,j%2?1:-1);
  }
 }
 if(side===2){
  // The lower rail takes the enamel name. Wrap the top vines around
  // the ends of the box rather than growing them through the sign.
  d(-.6,.2,.2375,.6,.4375,.25,green)[8]=.025;
 }else{
  // Brass cup and steam inlay on the end that faces the sidewalk.
  const face=(a,b,c,A,B,C,m)=>side===1?d(-.7-C,b,a,-.7-c,B,A,m):d(.7+c,b,-A,.7+C,B,-a,m);
  face(-.15,.1875,0,.15,.4625,.025,green)[8]=.08;
  face(-.1125,.225,.025,.1125,.25,.0375,brass);
  face(-.075,.25,.025,.05,.325,.0375,cream);
  face(.05,.275,.025,.0875,.3125,.0375,brass);
  for(const u of [-.05,0]){
   face(u,.35,.025,u+.025,.3875,.0375,cream);
   face(u+S,.3875,.025,u+.0375,.425,.0375,cream);
  }
 }
 fit(s,d,'Espresso • bay tree and trailing ivy planter','trim');
 if(side===2)nameplate(s,d,side,'ESPRESSO',.625,.175,.25,.125,green);
}

function cafeChair(s,x,z,side){
 const d=pen(x,walk,z,side);
 for(const u of [-.1875,.1875])for(const v of [-.175,.175]){
  d(u-.025,.05,v-.025,u+.025,.425,v+.025,walnut);
  d(u-.025,0,v-.025,u+.025,.05,v+.025,brass);
 }
 for(const v of [-.175,.175])d(-.175,.1875,v-.025,.175,.225,v+.025,walnut);
 for(const u of [-.1875,.1875])d(u-.025,.1875,-.175,u+.025,.225,.175,walnut);
 // Curved bentwood rail, cane seat with a contrasting woven border.
 cylinder(d,0,.425,0,.275,.05,walnut,10);
 for(let i=-5;i<=5;i++){
  const v=i*.0375,r=Math.sqrt(.225**2-v*v);
  d(-r,.475,v-S,r,.5,v+S,i%2?oak:63)[8]=.16;
 }
 for(const k of signs){
  const u=k*.1875;
  d(u-.025,.475,-.2,u+.025,.875,-.15,walnut);
  d(u-.025,.8,-.2125,u+.025,.875,-.2,brass);
 }
 for(let i=-4;i<=4;i++){
  const u=.05*i,v=-.2625+.005*i*i;
  d(u-.025,.825,v-.0375,u+.025,.925,v+.0375,walnut);
  if(i%2===0)d(u-.0125,.475,v-.0125,u+.0125,.825,v+.0125,oak);
 }
 fit(s,d,'Espresso • bentwood café chair');
}

function espresso(s){
 const x=54.5,z=-13.125,d=pen(x,walk,z);
 // The two end boxes are parallel to the short sides of the table bay.
 // Its street side opens onto the full width of the south walk.
 for(const k of signs){
  planter(s,x+1.625*k,z,k===1?1:3,k);
  cafeChair(s,x+.8125*k,z,k===1?3:1);
 }
 for(const [y,r,h,m] of [[0,.325,.05,iron],[.05,.225,.05,iron],[.1,.1,.075,brass],
  [.175,.0625,.45,iron],[.625,.125,.05,brass],[.675,.225,.05,iron],
  [.725,.45,.0375,brass],[.7625,.4375,.05,34]]){
  cylinder((...a)=>d(...a)[8]=m===34?.4:.046,0,y,0,r,h,m,14);
 }
 fit(s,d,'Espresso • marble pedestal table','prop',.025);
 for(const k of signs){
  const a=.225*k,v=k*.05;
  const china=(...args)=>d(...args)[8]=.16;
  cylinder(china,a,.8125,v,.125,.025,34,8);
  cylinder(china,a,.8375,v,.05,.025,34,6);
  cylinder(china,a,.8625,v,.0625,.075,34,8);
  cylinder(china,a,.9375,v,.0625,.0125,34,8,.05);
  cylinder(d,a,.9375,v,.05,.0125,walnut,8);
  d(a-S,.95,v-S,a+S,.9625,v+S,63);
  for(const h of [.875,.9125])d(a+.05,h,v-S,a+.1125,h+S,v+S,34);
  d(a+.1,.8875,v-S,a+.1125,.9125,v+S,34);
  d(a-.0875,.8375,v-.0875,a+.1125,.85,v-.075,54);
  d(a-.0875,.8375,v-.1,a-.0375,.85,v-.0625,54);
  fit(s,d,'Espresso • demitasse, saucer and spoon');
 }
 d(-.0875,.8125,-.2375,.0875,.925,-.1125,green)[8]=.08;
 for(let j=-2;j<=2;j++){
  const u=j*.025;
  d(u-S,.925,-.2125,u+S,.9875+(j%2)*S,-.1375,j%2?57:63)[8]=.14;
 }
 fit(s,d,'Espresso • sugar caddy');
}

export function storefrontDressing(s){
 // Harbour florist, centred between the two open western arches, and
 // the west window of FLOWERS on the south promenade (door at x=-23).
 florist(s,-64.5,40.625,3,true);
 florist(s,-26.15,53.9,2,false);
 barber(s);
 // East Arcade's bookshop return has a broad walk. Its three street
 // doors and the west-side arcade stay completely free of carts.
 books(s,-24.85,false);
 books(s,-23.2,true);
 pastries(s);
 chalkboard(s,64.525,40.625,1,true);
 chalkboard(s,21.45,53.75,2,false);
 espresso(s);
 // The coffee pavilion has a serving rail to the east of its entrance.
 // Run the box along the opposite window, clear of the stools and door.
 planter(s,31.5,54.625,2,-1);
}
