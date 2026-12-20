// The vacant ground on this block turns the corner at Garden Market.
// The existing walk is at .15. Leave both lowered crossings, the avenue
// (x >= 8.65) and the cross street (z < 34.525) in their original stock.
import {pen,stock,gauges,letters} from './kit.js';
import {S,U} from './runs.js';
import {sequence} from './matter.js';
import {azimuth,cosine,sine} from './scalar.js';
import {valve} from './reservoir.js';

const walk=.1875,fx=6.25,fz=43.25;
const stone=28,granite=20,slate=43,iron=29,bronze=55,aqua=62;

function paving(s,d,tag){
 // The accelerated roadbed cutter only indexes soil, asphalt, aggregate,
 // granite and paving. Keep the slate, bronze and tile on the general cut.
 s.add('road',d.take(),null,0,{pinned:true,tag});
}

// Full-depth joints over a continuous mortar bed. Vary the split lengths
// in whole cells and absorb a short closer into the preceding stone.
function setts(s,x,z,w,h,side){
 const d=pen(x,.15,z,side),r=sequence(Math.round((x+8*z)*U));
 const rows=Math.round(h/.2),length=Math.round(w*U),pitch=h*U/rows;
 d(0,0,0,w,S,h,16);
 for(let j=0;j<rows;j++){
  const edge=!j||j===rows-1;
  let a=Math.round(j*pitch),b=Math.round((j+1)*pitch)-1;
  // The slate border turns with the walk. A pale pair of headers
  // straddles a flush bronze key every eight stones.
  if(edge){
   const v=j?a:b-2;
   d(0,S,v*S,w,3*S,(v+2)*S,slate);
   if(j)a+=2;else b-=2;
  }
  for(let i=0,u=0;u<length;i++){
   const size=edge?19:!i&&j%2?16:28+Math.floor(r()*10);
   const v=length-u-size<12?length:u+size;
   const key=edge&&i%8===3,t=r();
   const m=edge?(key||i%8===4?stone:i%4?granite:slate):t<.13?45:t<.44?granite:t<.5?51:21;
   const end=v-(key?3:1);
   if(key)d(end*S,S,a*S,(v-1)*S,3*S,b*S,bronze);
   // Chipped corners reveal aggregate. The walking surface stays
   // on a single plane, including at the lowered crossing returns.
   if(!edge&&r()<.09){
    d(u*S,S,a*S,(end-3)*S,3*S,(a+2)*S,m);
    d(u*S,S,(a+2)*S,end*S,3*S,b*S,m);
   }else d(u*S,S,a*S,end*S,3*S,b*S,m);
   u=v;
  }
 }
 paving(s,d,'Meridian • granite setts');
}

// Read the inlay at 25 mm centres. Extend a run only when both ends
// and the material agree. Zero is an opening, including the pool.
function mosaic(d,left,right,half,y,top,colour){
 const prior=[];
 for(let j=-half;j<half;j++){
  let first=left,m=colour(left+.5,j+.5);
  for(let i=left+1;i<=right;i++){
   const next=i===right?0:colour(i+.5,j+.5);
   if(next===m)continue;
   if(m){
    const last=prior[first-left];
    if(last&&last[3]===fx*U+2*i&&last[5]===fz*U+2*j&&last[6]===m)last[5]+=2;
    else prior[first-left]=d(first/40,y,j/40,i/40,top,(j+1)/40,m);
   }
   first=i;m=next;
  }
 }
}

// A radial fan of voussoirs with a compass in the outer band. Lay down
// one horizontal run per change of stone, including the clipped west edge.
// The inlay replaces the paving here, so a cut never uncovers a second face.
function compass(s){
 const d=pen(fx,.15,fz);
 function colour(i,j){
  const x=Math.abs(i),z=Math.abs(j),a=Math.max(x,z),b=Math.min(x,z);
  const r=x*x+z*z;
  if(r<20*20)return granite;
  if(r<22*22||r>=38*38&&r<40*40)return slate;
  if(r<23*23||r>=37*37&&r<38*38)return bronze;
  if(r>=40*40)return (Math.floor(i/5)+Math.floor(j/5))%2?granite:21;
  // Alternate the dark and light halves of each compass point.
  const left=(i*j<0)!==(x<z);
  if(b*3+a<37||(a-b)*2.5+(a+b)*.7071<35)return left?stone:slate;
  if(r>35*35)return b<1||a-b<1.5?bronze:granite;
  const sector=b<.199*a?0:b<.414*a?1:b<.668*a?2:3;
  return (sector+(r<28*28?0:r<32*32?1:2))%2?45:21;
 }
 mosaic(d,-40,88,80,0,.0375,(i,j)=>colour(i*.5,j*.5));
 paving(s,d,'Meridian • bronze compass and granite fan');
}

// A course is cut across the flats of two concentric octagons. Sample
// both arrises on the same 25 mm grid, even where the centre is water.
function course(d,y,top,r,m,hole=0){
 const n=Math.round(r*40),q=Math.round(hole*40);
 const width=(radius,j)=>Math.max(0,Math.min(radius,Math.floor(Math.SQRT2*radius)-j));
 for(let k=-n;k<n;){
  const j=Math.abs(k+.5)-.5;
  const a=width(n,j),b=j<q?width(q,j):0;
  let end=k+1;
  if(a===n&&(!q||b===q))end=-k;
  if(b){
   d(-a/40,y,k/40,-b/40,top,end/40,m);
   d(b/40,y,k/40,a/40,top,end/40,m);
  }else d(-a/40,y,k/40,a/40,top,end/40,m);
  k=end;
 }
}

// The ordinary surface-net pass rounds the mouldings and globes. The
// solver keeps the exact courses, including the inside of each bowl.
function carved(s,runs,tag,pitch,kind='prop'){
 const n=s.add(kind,runs,null,0,{tag});
 n.surface=pitch;n.stock=true;n.blend=true;
 return n;
}

// Rotate the same compass lozenge onto all eight flats of the coping.
// Use the basin cutter's integer diagonals so the inner bronze lip ends
// exactly over the waterline. The inlay replaces the top stone course.
function coping(d){
 mosaic(d,-37,37,37,.475,.5,(x,z)=>{
  const a=Math.max(Math.abs(x),Math.abs(z)),b=Math.min(Math.abs(x),Math.abs(z));
  if(a>37||a+b>52||a<24&&a+b<=33)return 0;
  const diag=(a+b)*Math.SQRT1_2,r=Math.max(a,diag);
  const u=diag>a?(a-b)*Math.SQRT1_2:b;
  if(r<25.5)return bronze;
  if(r<27||r>35.75)return granite;
  const point=Math.abs(r-31)+u*.73;
  if(point<4)return point<1.65?granite:bronze;
  // Radial joints mark the mitres and the two shoulder stones.
  if(Math.abs(u-r*.4142)<.65||Math.abs(u-r*.253)<.55)return granite;
  return stone;
 });
}

function fountain(s){
 const d=pen(fx,walk,fz);
 // Granite shoe, water table, a recessed ogee and a 35 cm sitting ledge.
 for(const c of [[0,.075,1,granite],[.075,.1375,.95,stone],[.1375,.2,.9,51],
  [.2,.2375,.875,stone,.6],[.2375,.35,.825,stone,.6],
  [.35,.3875,.875,bronze,.6],[.3875,.475,.95,stone,.6]])course(d,...c);
 coping(d);
 carved(s,d.take(),'Meridian • octagonal limestone basin',.025);
 // The cast nameplate faces the avenue. Its individual gilded strokes
 // stay sharp beside the rounded stone and leave real holes when hit.
 const plate=pen(fx,walk,fz,1);
 plate(-.35,.2375,.825,.35,.35,.85,35);
 letters(plate,'MERIDIAN',0,.25,.85,.0125,bronze,1,.025);
 for(const u of [-.325,.325])plate(u-.0125,.275,.85,u+.0125,.3,.875,bronze);
 plate.send(s,'prop',null,0,-1,{tag:'Meridian • bronze dedication'});
 // The recessed pool and the two spill bowls each have a turquoise
 // liner under a thin reflective skin, cut out around the central shaft.
 for(const [low,high,r,hub] of [[.2,.4,.6,.2],[1,1.05,.325,.125],[1.55,1.6,.175,.075]]){
  course(d,low,high-.0125,r,aqua,hub);
  course(d,high-.0125,high,r,10,hub);
  s.add('prop',gauges(d.take(),'prop'),null,0,{tag:'Meridian • fountain pool'});
 }
 // A turned baluster with two undercut tazzas and a bronze acorn.
 for(const c of [[.2,.45,.2,granite],[.45,.5,.225,stone],[.5,.55,.2,bronze],
  [.55,.625,.15,stone],[.625,.725,.125,stone],[.725,.8,.15,stone],
  [.8,.85,.2,bronze],[.85,.9,.25,stone],[.9,.95,.325,stone],
  [.95,1,.375,stone],[1,1.075,.4,stone,.325],[1.075,1.1,.375,bronze,.325],
  [1,1.15,.125,stone],[1.15,1.2,.15,bronze],[1.2,1.35,.1,stone],
  [1.35,1.425,.125,stone],[1.425,1.475,.15,bronze],[1.475,1.525,.2,stone],
  [1.525,1.55,.225,stone],[1.55,1.625,.25,stone,.175],[1.625,1.65,.225,bronze,.175],
  [1.55,1.7,.075,bronze],[1.7,1.75,.1,bronze],[1.75,1.825,.075,bronze],
  [1.825,1.875,.05,bronze]])course(d,...c);
 const shaft=d.take();
 for(let side=0;side<4;side++){
  // Flutes and projecting drip lips belong to the turned column. Keep
  // the water separate so it neither props up nor joins the two bowls.
  const p=pen(fx,walk,fz,side);
  for(const u of [-.05,.05])p(u-.0125,.625,.125,u+.0125,.725,.15,stone);
  p(-.0625,.95,.375,.0625,1,.4375,bronze);
  p(-.0625,1,.4,.0625,1.075,.4375,bronze);
  p(-.0375,.9625,.4375,.0375,1.0375,.475,bronze);
  p(-.05,.9375,.45,.05,.9625,.5,bronze);
  p(-.0375,1.55,.25,.0375,1.6125,.2875,bronze);
  shaft.push(...p.take());
  // Short stepped lengths follow the drop parabola. The last one meets
  // the water exactly. The jets can be severed independently of the lip.
  for(const [start,reach,y,drop,w] of [[.475,.075,.9375,.4,.025],[.275,.0375,1.55,1.05,.0125]]){
   for(let j=0;j<8;j++){
    const a=j/8,b=(j+1)/8,v=start+reach*a;
    p(-w,y-(y-drop)*b*b,v-w,w,y-(y-drop)*a*a,v+w,10);
   }
   // Flare the jet into a low broken crown at its contact with the pool.
   const v=start+reach*.875;
   for(const k of [-1,1]){
    const u=k*(w+.0125);
    p(u-.0125,drop,v-.025,u+.0125,drop+.025,v+.0125,10);
    p(u-.0125,drop+.025,v-.0125,u+.0125,drop+(k<0?.05:.0375),v+.0125,10);
    p(u+k*.025-.0125,drop,v-.0125,u+k*.025+.0125,drop+.0125,v+.0125,aqua);
   }
   s.add('prop',gauges(p.take(),'fixture'),null,0,{tag:'Meridian • falling jet'});
  }
 }
 const column=carved(s,shaft,'Meridian • carved limestone and bronze spouts',.025);
 valve(column,fx,walk+1.875,fz,685);
}

function pier(s,x,z,lit=false){
 const d=pen(x,walk,z);
 for(const [a,b,r,m] of [[0,.1,.1625,granite],[.1,.175,.15,stone],
  [.175,.825,.125,stone],[.825,.8625,.1375,51],[.8625,.925,.1625,stone],
  [.925,.975,.1375,stone],[.975,1,.1,bronze]]){
  d(-r,a,-r,r,b,r,m);
 }
 // Bronze lozenges on the street and park faces.
 for(const k of [-1,1])for(let j=-3;j<=3;j++){
  const r=(4-Math.abs(j))*.0125,y=.55+j*.025;
  d(-r,y,k*.13125-.00625,r,y+.025,k*.13125+.00625,bronze);
  d(k*.13125-.00625,y,-r,k*.13125+.00625,y+.025,r,bronze);
 }
 if(!lit){
  d(-.0625,1,-.0625,.0625,1.075,.0625,iron);
  d(-.0375,1.075,-.0375,.0375,1.1125,.0375,bronze);
 }
 d.send(s,'trim',null,0,-1,{tag:'Meridian • limestone gate pier'});
}

// Wrought panels are independent from their piers. Seat each pair of
// horizontal rails between the posts and the pickets between the rails.
function fence(s,x,z,length,side){
 const bays=Math.ceil(length/2.1),pitch=length/bays;
 for(let i=0;i<bays;i++){
  const d=pen(x,walk,z,side),a=i*pitch,b=a+pitch;
  for(const u of [a+.0375,b-.0375]){
   d(u-.0375,0,-.0375,u+.0375,.875,.0375,iron);
   d(u-.0375,.875,-.0375,u+.0375,.9375,.0375,bronze);
   d(u-.025,.9375,-.025,u+.025,.975,.025,iron);
  }
  const l=a+.075,h=b-.075,n=Math.round((h-l)/.145);
  d(l,.1125,-.025,h,.1625,.025,iron);
  d(l,.7,-.025,h,.7375,.025,iron);
  d(l,.8,-.0375,h,.85,.0375,iron);
  for(let j=0;j<n;j++){
   const u=l+(h-l)*(j+.5)/n;
   d(u-.0125,.1625,-.0125,u+.0125,.7,.0125,iron);
   if(j%2===0){
    d(u-.025,.7375,-.025,u+.025,.8,.025,bronze);
    d(u-.025,.85,-.025,u+.025,.9,.025,iron);
    d(u-.0125,.9,-.0125,u+.0125,.9375,.0125,iron);
   }
  }
  s.add('prop',gauges(d.take(),'trim'),null,0,{tag:'Meridian • wrought-iron fence'});
 }
}

function lamp(s,x,z,side){
 const d=pen(x,walk+1,z,side);
 // Reeding, cast collars, a pair of rising arms and a central spear.
 for(const [a,b,r,m] of [[0,.1,.1,iron],[.1,.15,.0875,bronze],[.15,.4,.075,iron],
  [.4,.45,.0875,bronze],[.45,1.7,.05,bronze],[1.7,1.8,.075,iron],
  [1.8,1.875,.0875,bronze],[1.875,2.25,.05,iron],[2.25,2.325,.075,bronze],
  [2.325,2.425,.05,bronze],[2.425,2.525,.025,bronze]])d(-r,a,-r,r,b,r,m);
 for(const k of [-1,1]){
  const bar=(a,y,b,Y,w,m)=>d(k<0?-b:a,y,-w,k<0?-a:b,Y,w,m);
  bar(.05,.45,.0625,1.7,.025,iron);
  for(let j=0;j<8;j++){
   const a=.05+j*.05,h=1.875+.225*(j/8)**2;
   bar(a,h,a+.05,h+.1,.0375,bronze);
  }
  // A second, blackened brace curves up into each bronze arm.
  for(const [a,b,h,H] of [[.075,.15,1.7,1.7625],[.15,.2,1.725,1.8125],
   [.2,.25,1.775,1.8625],[.25,.3,1.825,1.925],[.3,.35,1.875,1.9625],
   [.35,.4,1.9375,2]])bar(a,h,b,H,.0375,iron);
  bar(.375,2.15,.475,2.225,.0625,iron);
  bar(.325,2.225,.525,2.275,.1,bronze);
 }
 carved(s,gauges(d.take(),'trim'),'Meridian • twin-globe bronze standard',.0375,'mast');
 // Daylight chooses one emitter per part. Give each opal globe its
 // own seat and lamp so shooting one out leaves its twin illuminated.
 for(const k of [-1,1]){
  const u=k*.425;
  for(let j=-5;j<5;j++)for(let t=-5;t<5;t++){
   const r2=25-(j+.5)**2-(t+.5)**2;
   if(r2<=0)continue;
   const r=.0375*Math.sqrt(r2);
   d(u-r,2.4625+j*.0375,t*.0375,u+r,2.4625+(j+1)*.0375,(t+1)*.0375,18);
  }
  d(u-.05,2.65,-.05,u+.05,2.6875,.05,bronze);
  carved(s,gauges(d.take(),'fixture'),'Meridian • opal globe',.0375);
 }
}

function bench(s,x,z,side){
 const d=pen(x,walk,z,side);
 for(const k of [-1,1]){
  const u=.7*k;
  for(const f of [-.1625,.1625]){
   d(u-.0625,0,f-.0625,u+.0625,.05,f+.0625,iron);
   d(u-.0375,.05,f-.0375,u+.0375,.4,f+.0375,iron);
  }
  d(u-.0375,.4,-.25,u+.0375,.45,.2625,iron);
  d(u-.0375,.45,-.2625,u+.0375,.925,-.2125,iron);
  d(u-.0375,.45,.1875,u+.0375,.6375,.2375,iron);
  d(u-.05,.6375,-.2375,u+.05,.6875,.25,iron);
  d(u-.05,.6875,-.15,u+.05,.7125,.25,bronze);
 }
 // Long honey-coloured heartwood slats, with open joints for rain.
 for(let j=0;j<5;j++){
  const v=-.2+j*.1;
  d(-.9,.45,v,.9,.5,v+.0875,j===1?8:9);
 }
 for(let j=0;j<3;j++){
  const y=.5625+j*.125;
  d(-.9,y,-.2125,.9,y+.1,-.1625,j===0?8:9);
  for(const u of [-.7,.7])d(u-.0125,y+.0375,-.1625,u+.0125,y+.0625,-.15,bronze);
 }
 d(-.9,.9125,-.25,.9,.9625,-.1625,9);
 d(-.7,.2125,-.025,.7,.25,.025,iron);
 for(const k of [-1,1])d(k*.7-.025,.2125,-.125,k*.7+.025,.25,.125,iron);
 s.add('prop',stock(gauges(d.take(),'trim')),null,0,{tag:'Meridian • teak and iron bench'});
}

// Narrow root beds occupy the strip between the market and the setts.
// The vine screens stand on their own feet, clear of the brick facade
// and the bench backs. Each spray starts on the front of a trellis bar.
function espalier(s,z,seed){
 const d=pen(5.15,.15,z,1),r=sequence(seed);
 d(-.95,0,-.0875,.95,.2625,.0875,7);
 d(-.975,.2625,-.1,.975,.325,.1,stone);
 for(const y of [.55,1.125,1.7])d(-.925,y,-.05,.925,y+.025,-.025,iron);
 for(let i=-5;i<=5;i++){
  const u=i*.175,h=1.8+.35*(1-(i/5)**2);
  d(u-.0125,.325,-.025,u+.0125,h,.025,iron);
  d(u-.0375,h,-.0375,u+.0375,h+.05,.0375,bronze);
  const crest=h-r()*.6+.12*sine(i+seed);
  for(let j=0;j<10;j++){
   const a=.325+j*.175;
   if(a+.15>crest||j>1&&r()<.15)continue;
   const w=.05+.025*r(),v=u+.02*(r()-.5);
   const tone=.6*r()+j*.065;
   d(v-w,a,.025,v+w,Math.min(h,a+.15),.1+.075*r(),tone<.45?42:tone<.94?14:58);
  }
 }
 s.add('prop',gauges(d.take(),'trim'),null,0,{tag:'Meridian • wrought-iron ivy trellis'});
}

function planter(s,x,z,side,seed){
 const d=pen(x,walk,z,side),r=sequence(seed);
 d(-.4125,0,-.25,.4125,.075,.25,26);
 d(-.3875,.075,-.225,.3875,.35,.225,7);
 d(-.3125,.35,-.15,.3125,.3875,.15,2);
 for(const k of [-1,1]){
  d(-.4125,.35,k*.2-.05,.4125,.425,k*.2+.05,26);
  d(k*.3625-.05,.35,-.15,k*.3625+.05,.425,.15,26);
 }
 // Two rows of open flowers, with darker leaves down in the soil and
 // individual raised centres above the four lobes of each corolla.
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  const u=(i-1.5)*.15,v=(j-.5)*.15,h=.55+.18*r();
  const m=[38,39,23,38,39][Math.floor(r()*5)];
  d(u-.0625,.3875,v-.0625,u+.0625,h-.0875,v+.0625,j?14:42);
  d(u-.025,h-.0875,v-.025,u+.025,h,v+.025,58);
  d(u-.0375,h,v-.0375,u+.0375,h+.0375,v+.0375,m);
  for(const k of [-1,1]){
   d(u+k*.05-.0125,h,v-.025,u+k*.05+.0125,h+.05,v+.025,m);
   d(u-.025,h,v+k*.05-.0125,u+.025,h+.05,v+k*.05+.0125,m);
  }
  d(u-.0125,h+.0375,v-.0125,u+.0125,h+.0625,v+.0125,m===23?40:23);
 }
 d.send(s,'prop',null,0,-1,{tag:'Meridian • brick flower box'});
}

function chess(s,x,z,endgame){
 const d=pen(x,walk,z);
 for(const [b,t,w,m] of [[0,.075,.25,granite],[.075,.15,.2,stone],[.15,.625,.1125,granite],
  [.625,.6875,.2,stone],[.6875,.775,.4,granite]])d(-w,b,-w,w,t,w,m);
 for(const k of [-1,1]){
  d(-.4,.775,k*.35-.05,.4,.8,k*.35+.05,stone);
  d(k*.35-.05,.775,-.3,k*.35+.05,.8,.3,stone);
 }
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const a=(i-4)*.075,b=(j-4)*.075;
  d(a,.775,b,a+.075,.8,b+.075,(i+j)%2?34:slate);
 }
 // Two positions in a rook ending. Feet fit their squares, the kings
 // have a cross and the castellated rooks have an open central notch.
 const game=endgame?[[4,4,34,2],[0,3,34,1],[6,6,29,2],[3,5,29,0]]:
  [[2,2,34,2],[6,0,34,1],[3,3,34,0],[1,3,34,0],[4,5,29,2],[5,7,29,1],[5,4,29,0]];
 for(const [i,j,m,type] of game){
  const a=(i-3.5)*.075,b=(j-3.5)*.075,h=.8375+.0125*type;
  d(a-.025,.8,b-.025,a+.025,.8125,b+.025,m);
  d(a-.0125,.8125,b-.0125,a+.0125,h,b+.0125,m);
  d(a-.025,h,b-.025,a+.025,h+.0125,b+.025,m);
  if(type===2){
   d(a-.0125,h+.0125,b-.0125,a+.0125,h+.05,b+.0125,m);
   d(a-.025,h+.025,b-.0125,a+.025,h+.0375,b+.0125,m);
  }else if(type)for(const u of [-.025,.0125])d(a+u,h+.0125,b-.025,a+u+.0125,h+.025,b+.025,m);
 }
 s.add('prop',stock(d.take()),null,0,{tag:'Meridian • inlaid chess table'});
 for(const k of [-1,1]){
  const seat=pen(x,walk,z+k*.75);
  for(const c of [[0,.075,.175,granite],[.075,.35,.1,stone],
   [.35,.3875,.175,granite],[.3875,.45,.2,stone]])course(seat,...c);
  carved(s,seat.take(),'Meridian • chess stool',.025);
 }
}

function grate(s,x,z,side){
 const d=pen(x,walk,z,side);
 d(-.45,0,-.35,.45,.025,.35,2);
 for(const k of [-1,1]){
  d(-.45,.025,k*.325-.025,.45,.05,k*.325+.025,iron);
  d(k*.425-.025,.025,-.3,k*.425+.025,.05,.3,iron);
  d(-.2,.025,k*.1875-.0125,.2,.05,k*.1875+.0125,iron);
  d(k*.1875-.0125,.025,-.175,k*.1875+.0125,.05,.175,iron);
  for(const sign of [-1,1]){
   const u=sign*.4125,v=k*.325;
   d(u-.0125,.05,v-.0125,u+.0125,.0625,v+.0125,bronze);
  }
 }
 for(let i=-5;i<=5;i++){
  const u=i*.075;
  if(Math.abs(i)>2)d(u-.0125,.025,-.3,u+.0125,.05,.3,iron);
  else for(const k of [-1,1])d(u-.0125,.025,k*.25-.05,u+.0125,.05,k*.25+.05,iron);
 }
 d.send(s,'prop',null,0,-1,{tag:'Meridian • cast-iron root grate'});
}

function shadeTree(s,x,z,seed,side){
 grate(s,x,z,side);
 const d=pen(x,walk+.025,z,side),rand=sequence(seed);
 const h=2.4+rand()*.4,rise=2.3+rand()*.55;
 const lean=side?.7:.225,tilt=rand()*.25-.125;
 // Train the leaders along the walk and away from the shop and ramp.
 // All bark, including every taper above the fork, is cuttable wood.
 course(d,0,.15,.15,15);
 course(d,.15,.325,.125,15);
 function limb(a,b,r,R,steps,bow){
  let [u,v,w]=a;
  for(let i=1;i<=steps;i++){
   const t=i/steps,rad=r+(R-r)*t;
   const l=a[0]+(b[0]-a[0])*t+4*bow*t*(1-t);
   const y=a[1]+(b[1]-a[1])*t,k=a[2]+(b[2]-a[2])*t;
   const q=d(Math.min(l,u)-rad,v,Math.min(k,w)-rad,Math.max(l,u)+rad,y,Math.max(k,w)+rad,15);
   // The bark shader uses the two transverse offsets of the rising
   // segment. Rotate them with the pen on the avenue side.
   const dx=l-u,dz=k-w;
   const key=n=>8+Math.max(-7,Math.min(7,Math.round(n*80)));
   q[10]=2304+key(side?dx:dz)+16*key(side?-dz:dx);
   u=l;v=y;w=k;
  }
 }
 const root=[0,.325,0],fork=[tilt,h,lean*.48],tip=[tilt*.5,h+rise,lean];
 limb(root,fork,.1125,.075,13,-tilt*.55);
 limb(fork,tip,.075,.025,18,tilt*.6);
 const turn=rand()*6.28;
 for(let k=0;k<10;k++){
  const angle=k*2.399963+turn,t=k*.073,l=(.95+.24*rand())*(1-.55*t);
  const p=[tilt*(1-.5*t),h+t*rise,lean*(.48+.52*t)];
  const q=[p[0]+l*cosine(angle),p[1]+.83+rand()*.45,p[2]+l*sine(angle)*(side?.85:.44)];
  limb(p,q,.055-t*.025,.01875,10,rand()*.14-.07);
 }
 const wood=stock(d.take());
 // One jittered spray per occupied cell. Age, heading and inclination
 // share the native arbor finish bits, so these catch light and wind
 // like the mature trees on King Street. Keep air between outer sprays.
 const depth=side?1.26:.775,wide=side?1.48:1.35;
 for(let j=0;j<10;j++)for(let i=-4;i<=4;i++)for(let k=-4;k<=4;k++){
  const u=i*.3125,v=k*.3125,b=(j-4.5)/5;
  const radial=(u/wide)**2+(v/depth)**2+b*b;
  if(radial>.8+.38*rand()+.12*sine(i+seed+k*3))continue;
  const a=tilt+u+(rand()-.5)*.05,c=lean+v+(rand()-.5)*.05;
  const y=h+.3+j*.3125+(rand()-.5)*.05,tone=rand()+.58*b+.13*v;
  const r=.1+.025*rand(),mat=tone<.27?42:tone<.84?14:58;
  const spray=d(a-r,y-r,c-r,a+r,y+r,c+r,mat);
  const bearing=azimuth(side?a-tilt:c-lean,side?lean-c:a-tilt);
  const age=radial>.79?2:radial>.48?1:0;
  spray[10]=2048+256*age+32*Math.round(3+3*b)+(Math.round(bearing*5.093)&31);
 }
 const leaves=d.take().filter(a=>!wood.some(b=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&
  a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2]));
 s.add('tree',wood.concat(leaves),null,0,{tag:'Meridian • pleached linden'});
}

export function meridianPlaza(s){
 // Follow the market's two elevations. Stop the return short of both
 // sloping fans at the crossing and keep the existing landings level.
 setts(s,-13.25,34.725,18.5,1.9,0);
 setts(s,5.25,35.95,1.975,1.8,0);
 setts(s,8.45,37.75,3.5,3.2,3);
 compass(s);
 setts(s,8.45,45.25,4.625,3.2,3);
 fountain(s);

 // West, north (on the market door axis), east and south openings.
 for(const v of [34.8875,36.4625])pier(s,-13,v);
 for(const u of [-2.675,-.075]){
  pier(s,u,34.8875,true);lamp(s,u,34.8875,0);
 }
 for(const v of [41.125,45.375]){
  pier(s,8.25,v,true);lamp(s,8.25,v,3);
 }
 for(const u of [5.45,8.25])pier(s,u,49.625);
 fence(s,-12.825,34.8125,5.075,0);
 fence(s,8.25,37.875,3.075,3);
 fence(s,8.25,45.55,3.9,3);

 for(const u of [-5.5,2.725]){
  bench(s,u,36.3125,2);
  for(const k of [-1,1])planter(s,u+k*1.475,36.3125,0,Math.round(u*80)+k);
 }
 for(const k of [-1,1]){
  espalier(s,fz+k*2.15,201+k);
  bench(s,5.625,fz+k*2.15,1);
  planter(s,7.9,fz+k*2.85,3,941+k);
  chess(s,5.75,fz+k*4.125,k>0);
 }
 shadeTree(s,-11.45,35.2375,471,0);
 shadeTree(s,-8.325,35.2375,828,0);
 shadeTree(s,7.725,39,163,3);
 shadeTree(s,7.725,47.5,573,3);
}
