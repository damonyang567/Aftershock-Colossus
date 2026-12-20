import {notice} from './wayfinding.js';
// East of the ferry stairs, in the short block between King and the library.
// Install after streetLife, before ready(). Meridian clamps feet at -1.54 m.
// Keep the two existing 1.4 m descents and carry their landing through at
// grade. Only the rails and the bogies drop below the passenger level.
import {sign,hang} from './signFittings.js';
import {pen,stock,gauges,letters,bench,cylinder} from './kit.js';
import {box,merge,properties,subtract,S} from './runs.js';
import {islands} from './lattice.js';
import {density} from './matter.js';
import {venetianBlinds} from './windowKit.js';
import {slateProfile} from './slate.js';
import {raised} from './signmaker.js';
import {works} from './coach.js';
import {sheet,compact} from './saloon.js';

const floor=-1.25,track=44,mid=12.325,deck=-1.2;
const green=35,iron=29,bright=54,brass=55,cream=34,navy=33,black=56;
const at=(x=0,z=0,side=0)=>pen(x,floor,z,side);
const both=[-1,1];
function fit(s,d,tag,kind='trim',f=null,level=0,bay=-1,profile=kind){
 return s.add(kind,merge(stock(gauges(d.take(),profile))),f,level,{tag,bay});
}
function disk(d,x,y,z,r,m,depth=S){
 const n=Math.ceil(r/.025);
 for(let j=-n;j<n;j++){
  const v=(j+.5)/n,w=r*Math.sqrt(1-v*v);
  d(x-w,y+j*r/n,z,x+w,y+(j+1)*r/n,z+depth,m);
 }
}

// Only unformed road pours, plus the east cheek and its cast handrail, are
// opened. Keep the corner's fitted ramp and the civic plaza in their own
// stock. peek() is a borrowed page, so copy before visiting the next part.
function openCut(s){
 const well=box(36,-1.5375,11.025,38.45,.15,18.225);
 const gate=box(38.25,-1.5375,13.4375,38.475,1.5,15.8125);
 const overlaps=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
 const landing=s.nodes.find(n=>n.tag==='Subway tiled landing'&&overlaps(n.bounds,gate));
 const hole=[box(38.45,-1.5375,8.5,42.5,.15,18.9),box(39.6375,-1.5375,5.75,42.5,0,8.5),
  box(42.5,-1.8,5.75,45.85,0,18.9)];
 if(!landing)hole.push(well);
 let ground=false;
 for(const n of s.nodes){
  const portal=n===landing||n.tag==='Subway cast-iron balustrade'&&overlaps(n.bounds,gate);
  if(!portal&&(n.kind!=='road'||!n.paving||!n.pinned||n.surface||n.frame))continue;
  const cuts=portal?[gate]:hole.filter(h=>overlaps(h,n.bounds));
  if(!cuts.length)continue;
  const rows=n.peek().map(a=>a.slice());
  if(!portal&&!rows.every(a=>[1,2,4,16,20,21].includes(a[6])))continue;
  if(!rows.some(a=>cuts.some(h=>overlaps(a,h))))continue;
  let keep=rows;
  for(const cut of cuts){
   const next=[],offcuts=[];
   for(const a of keep)subtract(a,cut,next,offcuts);
   keep=next;
  }
  if(!keep.length)continue;
  n.runs=keep;n.data=properties(keep);n.bounds=n.data.bounds;
  if(!portal)ground=true;
 }
 // A bare Builder (asset preview / physics tests) has no district subgrade.
 if(!ground){
  const d=pen();
  d(35,-1.875,5.75,42.5,-1.5375,19.925,1);
  d(42.5,-1.875,5.75,45.85,-1.8,18.9,1);
  d(35,-1.5375,5.75,38.45,.15,11.025,21);
  d(35,-1.5375,11.025,36,.15,18.225,21);
  d(35,-1.5375,18.225,38.45,.15,19.925,21);
  d(38.45,-1.5375,5.75,39.6375,.15,8.5,21);
  d(38.45,-1.5375,18.9,42.5,.15,19.925,21);
  s.add('road',d.take(),null,0,{pinned:true,tag:'Meridian Square approaches'});
 }
 if(!landing)flights(s);
}

// The district supplies both flights, signs and handrails. Also allow the
// station to stand on its own, with the same landing and approach heights.
function flights(s){
 const x=37.225,z=14.625,d=at(x,z);
 d(-1.05,-.2875,-1.2,1.05,-.05,1.2,6);
 d(-1.05,-.05,-1.2,1.05,0,1.2,45);
 d(-1.225,-.2875,-3.6,-1.05,1.5,3.6,cream);
 fit(s,d,'Meridian Square tiled landing','wall');
 for(let i=-6;i<=6;i++){
  const v=i*.175;
  d(-1.1625,1.5,v-.025,-1.1125,2.4,v+.025,green);
 }
 d(-1.1875,2.4,-1.2,-1.0875,2.475,1.2,brass);
 fit(s,d,'Meridian Square • landing guardrail');
 for(const k of both){
  const p=at(x,z,k<0?2:0);
  for(let j=0;j<8;j++){
   const v=1.2+j*.3,y=j*.175;
   p(-1.05,-.2875,v,1.05,y-.05,v+.3,5);
   p(-1.05,y-.05,v,1.05,y,v+.05,23);
   p(-1.05,y-.05,v+.05,1.05,y,v+.3,20);
  }
  fit(s,p,'Meridian Square granite flight','stair');
  const u=1.1375*k;
  p(u-.0875,-.2875,1.1875,u+.0875,1.5,3.6,cream);
  fit(s,p,'Meridian Square • staircase cheek','wall');
  for(const side of both){
   const a=1.1375*side;
   p(a-.075,1.5,3.4,a+.075,4.3,3.55,green);
   p(a-.1125,4.3,3.3625,a+.1125,4.4,3.5875,brass);
   cylinder(p,a,4.4,3.475,.1625,.225,18,8);
   for(let i=0;i<13;i++){
    const v=1.2+.175*i;
    p(a-.025,1.5,v,a+.025,2.4,v+.0375,green);
   }
   p(a-.05,2.4,1.2,a+.05,2.475,3.475,brass);
   const rail=at(x,z,k<0?2:0);
   for(let i=0;i<8;i++){
    const h=.925+i*.175,v=1.2+.3*i,b=.975*side;
    rail(b-.025,h,v,b+.025,h+.05,v+.3,bright);
    rail(b-.025,h+.05,v+.25,b+.025,h+.225,v+.3,bright);
    if(i%3===0)rail(Math.min(b,side*1.05),h,v,Math.max(b,side*1.05),h+.05,v+.05,iron);
   }
   fit(s,rail,'Meridian Square • stair handrail');
  }
  p(-1.0625,3.725,3.4,1.0625,4.225,3.55,black);
  const name=sign(p,'SUBWAY',0,3.8,3.55,.05,cream,1,S);
  hang(s,fit(s,p,'Meridian Square • globe lights and stair rails','trim',null,0,-1,'fixture'),k<0?2:0,name);
 }
}

// Jointed porcelain, a flush terrazzo border and two long brass dividers.
// The 50 mm tile bed is solid right up to the gate, including under posts.
function platform(s,f){
 const d=at();
 for(const [x,z,Z] of [[39.6375,5.75,8.5],[38.45,8.5,13.4375],[38.275,13.4375,15.8125],[38.45,15.8125,18.9]]){
  d(x,-.2875,z,42.5,-.05,Z,6);
  const gate=z===13.4375;
  if(gate){
   for(const a of [z+.125,Z-.2375]){
    for(let i=0;i<13;i++){
     const u=38.5+i*.2625;
     d(u,-.05,a+.025,u+.0625,0,a+.0875,brass);
    }
    d(38.45,-.05,a,41.8,0,a+.1125,green);
   }
   for(let i=1;i<10;i++){
    const u=38.4+i*.3375;
    d(u,-.05,z+.2375,u+S,0,Z-.2375,20);
   }
   for(let j=-2;j<=2;j++){
    const v=14.625+j*.3375;
    d(38.4,-.05,v,41.8,0,v+S,20);
   }
  }
  // Bond the studs to the mat on their own bay, so a rocket can
  // peel back the edge without detaching studs along the entire line.
  for(let j=0;j<101;j++)for(let k=0;k<3;k++){
   const u=42.0625+.1375*k,v=6.0125+.125*j+.05*(k&1);
   if(v>=z&&v<Z)d(u-.025,0,v-.025,u+.025,S,v+.025,31);
  }
  for(const v of [9.925,14.725])if(v>z&&v<Z){
   for(const k of both)for(let j=0;j<5;j++){
    const u=41.625-j*.05,b=v+k*j*.05;
    d(u,0,b-.025,u+.1,S,b+.025,green);
   }
  }
  for(const [a,b,m] of [[x,x+.1,gate?45:43],[x+.1,x+.125,brass],[x+.125,41.8,gate?45:21],
   [41.8,41.8375,brass],[41.8375,41.95,43],[41.95,42.45,23],[42.45,42.5,20]]){
   d(a,-.05,z,b,0,Z,m);
  }
  fit(s,d,gate?'Meridian Square • tiled mezzanine':'Meridian Square • platform and yellow safety strip','slab',f);
 }
}

function railBed(s){
 const d=pen(track,0,mid);
 d(-1.5,-1.8,-6.575,1.85,-1.7625,6.575,44);
 d(-1.5,-1.7625,-6.375,1.65,-1.7375,6.375,16);
 s.add('road',d.take(),null,0,{pinned:true,tag:'Subway ballast'});
 for(let i=-10;i<=10;i++){
  const v=i*.6125;
  d(-1.175,-1.7375,v-.1125,1.175,-1.6875,v+.1125,8);
  for(const k of both){
   const u=k*.825;
   d(u-.125,-1.6875,v-.075,u+.125,-1.675,v+.075,iron);
  }
 }
 for(const k of both){
  const x=.825*k;
  d(x-.075,-1.675,-6.375,x+.075,-1.65,6.375,11);
  d(x-.025,-1.65,-6.375,x+.025,-1.6,6.375,30);
  d(x-.05,-1.6,-6.375,x+.05,-1.575,6.375,bright);
 }
 fit(s,d,'Subway • running rails, tie plates and sleepers','wall');
}

function parapet(s,x,z,side,length,base=0){
 const d=at(x,z,side);
 // Local Z points into the cut. A low granite cope carries open ironwork
 // so that the stainless end and route lights can be seen from the street.
 const lip=1.4125+base;
 if(side===0)d(length-3.35,-.5125,0,length,0,.2,20);
 if(side===2)d(0,-.5125,0,3.35,0,.2,20);
 d(0,side===3?-.5125:0,0,length,.125,.2,20);
 d(0,.125,0,length,1.0875+base,.2,cream);
 d(0,1.0875+base,0,length,1.1875+base,.2,green);
 d(0,1.1875+base,0,length,lip,.2,20);
 fit(s,d,'Subway • glazed retaining wall','wall');
 const n=Math.ceil(length/1.45);
 for(let j=0;j<=n;j++){
  const a=.0625+(length-.125)*j/n;
  d(a-.05,lip,.05,a+.05,lip+.8125,.15,green);
  d(a-.0625,lip,.0375,a+.0625,lip+.0875,.1625,iron);
  d(a-.0625,lip+.8125,.0375,a+.0625,lip+.875,.1625,brass);
 }
 for(const y of [.25,.525,.75])d(.0125,lip+y,.075,length-.0125,lip+y+.05,.125,green);
 fit(s,d,'Meridian Square • perimeter rail');
}

function walls(s){
 parapet(s,39.6375,5.75,0,6.2125);
 parapet(s,45.85,5.95,3,12.75);
 parapet(s,45.85,18.9,2,7.4,.15);
 parapet(s,39.6375,8.5,1,2.55,.15);
 const d=at();
 d(38.45,0,8.5,39.6375,1.525,8.7,cream);
 fit(s,d,'Mezzanine • north return','wall');
 d(38.4875,.85,15.8125,38.6875,.9625,18.7,green);
 d(38.4875,0,15.8125,38.675,2.55,18.7,cream);
 fit(s,d,'Mezzanine • porcelain returns','wall');
 // Cap off the ends of the original cut rail and both jambs of the portal.
 for(const z of [13.4875,15.7625]){
  d(38.275,0,z-.05,38.45,2.5375,z+.05,green);
  d(38.2625,2.5375,z-.05,38.4625,2.6125,z+.05,brass);
  fit(s,d,'Subway • portal newel');
 }
}

// A cut through the cartouche exposes a single mortar bed. The tablet
// replaces the running bond within its outline, right down to that bed.
function mosaic(s){
 const d=at(38.475,11,1);
 const w=2.3;
 d(-2.425,0,S,2.3,2.8,.15,6);
 d(-2.425,0,.15,2.3,.1875,.2125,43);
 d(-2.425,.1875,.15,2.3,.875,.2,45);
 d(-2.425,.875,.15,2.3,.95,.225,green);
 d(-2.425,.95,.15,2.3,.9875,.2125,brass);
 d(-2.425,.9875,.15,2.3,2.675,.2,cream);
 d(-2.425,2.675,.15,2.3,2.8,.225,green);
 for(let j=0;j<10;j++){
  const y=1.0125+j*.1625;
  d(-2.425,y,.2,2.3,y+S,.2125,45);
  for(let i=0;i<14;i++){
   const a=-2.3625+.3375*i+(j&1)*.1625;
   if(a<w-S)d(a,y+S,.2,a+S,y+.1625,.2125,45);
  }
 }
 const recess=box(38.675,floor+1.2625,11-2.225,38.6875,floor+2.2875,11+2.225);
 s.add('wall',merge(stock(gauges(d.take(),'wall'),[recess])),null,0,
  {tag:'Meridian Square • running bond tile wall'});
 const p=at(38.675,11,1);
 // Seven courses of jointed cobalt tesserae on charcoal grout. The
 // vitreous-white capitals sit a single lattice cell proud of the tile.
 p(-2.1375,1.4625,0,2.1375,2.0875,.0375,black)[8]=.38;
 for(let j=0;j<7;j++)for(let i=0;i<38;i++){
  const x=-2.1375+i*.1125,y=1.475+j*.0875;
  p(x,y,.0375,x+.1,y+.075,.05,navy);
 }
 const inlay=(x,y,z,u,t)=>p(x,y,z,u,t,z+S,cream);
 raised(inlay,'MERIDIAN SQ',0,1.5875,.05,.3625,.14,true);
 // A stepped fret returns around each corner. The opposing rosettes
 // echo the gold and green compass in the clock tower across the city.
 for(const k of both){
  const u=1.875*k;
  for(let j=-4;j<=4;j++){
   const a=(4.5-Math.abs(j))*.05,y=1.75+j*.05,b=Math.max(.025,a-.05);
   p(u-a,y,.05,u+a,y+.05,.0625,brass)[10]=6;
   if(j%2===0)p(u-b,y,.0625,u+b,y+.05,.075,j===0?cream:green);
   if(Math.abs(j)<=2)p(u-.025,y,j%2?.0625:.075,u+.025,y+.05,.0875,j?cream:brass);
  }
  for(const side of both){
   const x=2.1125*k,y=1.775+side*.425;
   p(x-.0875,y-.0875,0,x+.0875,y+.0875,.0625,green);
   p(x-.0625,y-.0625,.0625,x+.0625,y+.0625,.075,brass)[10]=6;
   p(x-.0375,y-.0375,.075,x+.0375,y+.0375,.0875,navy);
  }
 }
 for(const k of both){
  const y=1.775+k*.4;
  for(let j=-8;j<=8;j++){
   const x=j*.2375;
   p(x-.0875,y-.025,.05,x+.0875,y+.025,.0625,green);
   p(x-.0375,y-.05,.05,x+.0375,y+.05,.0625,green);
   p(x-.025,y-.025,.0625,x+.025,y+.025,.075,brass)[10]=6;
  }
  const x=k*2.18125;
  p(x-.04375,1.2625,0,x+.04375,2.2875,.05,green);
  p(x-.0125,1.4375,.05,x+.0125,2.1125,.0625,brass);
 }
 for(const [a,b,m] of [[1.2625,1.3125,green],[1.3125,1.325,brass],[1.325,1.425,cream],
  [1.425,1.4625,brass],[2.0875,2.125,brass],[2.125,2.225,cream],
  [2.225,2.2375,brass],[2.2375,2.2875,green]])p(-2.1375,a,0,2.1375,b,.05,m);
 fit(s,p,'MERIDIAN SQ • porcelain and gold mosaic','trim');
}

// Two rows of built-up I sections. The web, flanges and rivets are cuttable
// stock, as are both bearing plates. No cosmetic column inside a solid box.
const piers=[8.925,12.825,18.4],lines=[39.0125,41.675];
function column(s,f,x,z,index){
 const d=at(x,z);
 for(const [y,Y,r,m] of [[0,.075,.1875,iron],[.075,.1375,.1625,green],
  [.1375,.225,.1375,green],[2.85,2.925,.15,green],[2.925,3,.175,green],[3,3.05,.2,iron]])
  d(-r,y,-r,r,Y,r,m);
 d(-.1125,.225,-.0125,.1125,2.85,.0125,11);
 for(const k of both){
  const u=.1*k;
  d(u-.0125,.225,-.1125,u+.0125,2.85,.1125,green);
  for(const side of both){
   const v=side*.075;
   for(const h of [.3,.475,.675,2.4,2.6,2.775]){
    d(u+.025*k-.0125,h-.01875,v-.01875,u+.025*k+.0125,h+.01875,v+.01875,36);
   }
   d(.15*k-.0125,.075,.15*side-.0125,.15*k+.0125,.1125,.15*side+.0125,bright);
  }
  for(const h of [.25,2.75])d(u-.025,h,-.125,u+.025,h+.05,.125,green);
 }
 const rows=stock(d.take());
 // Painted iron is denser than the enamel palette entry. Two 12 mm
 // leaves per flange, one 12 mm steel web, and cast cap / base plates.
 for(const a of rows)a[8]=a[6]===green?1:a[6]===11?.48:.36;
 const bay=Math.min(index,1);
 // Effective section capacities include the riveted end connections.
 // The middle pair has the tributary load from both canopy bays.
 s.add('post',rows,f,0,{tag:'Meridian Square • riveted green steel column',bay,strength:[1.65e6,2.15e6,1.9e6][index]});
}

// A pair of shallow slate pitches flanks the daylight slot. Sample both
// arrises at the centre of each lattice course. The renderer can only
// extend a fitted face over those courses which still match the stock.
function roofBay(s,f,z,Z,bay){
 const runs=[],bands=[];
 for(const k of both){
  const eave=k<0?38.625:42.375,ridge=k<0?39.95:41.05;
  const edge=(x,y)=>[Math.min(x,ridge),floor+y,z,Math.max(x,ridge),Z];
  const first=runs.length;
  runs.push(box(Math.min(eave,ridge),floor+3.3,z,Math.max(eave,ridge),floor+3.375,Z,43));
  const low=edge(eave,3.375),high=edge(ridge,3.575);
  for(let j=0;j<16;j++){
   const t=(j+.5)/16,x=eave+(ridge-eave)*t,y=floor+3.375+j*S;
   runs.push(box(Math.min(x,ridge),y,z,Math.max(x,ridge),y+S,Z,43));
  }
  bands.push({first:first+1,end:runs.length,low,high});
 }
 // The supported tray and slate skin weigh 96 kg/m², independent of
 // the depth of the ventilated void shared by the tapered courses.
 for(const a of runs)a[8]=.284;
 const d=at();
 for(const x of [39.95,40.9875])d(x,3.3,z,x+.0625,3.625,Z,green);
 for(const x of [38.5875,42.375])d(x,3.275,z,x+.0375,3.4,Z,24)[8]=.048;
 const n=Math.round((Z-z)/1.3);
 for(let j=0;j<n;j++){
  const a=z+(Z-z)*j/n,b=z+(Z-z)*(j+1)/n;
  d(40.0125,3.525,a,40.9875,3.625,a+.05,green);
  const g=at();
  g(40.0125,3.5375,a+.05,40.9875,3.575,b,10);
  fit(s,g,'Platform canopy • individual roof light','glass',f,1,bay);
 }
 // The glazing bars bridge the two pitches, even after the roof lights
 // have shattered. Keep the separate metal profiles out of the loft.
 runs.push(...d.take());
 const panel=s.add('slab',runs,f,1,{tag:'Platform canopy • slate wings',bay});
 panel.surface=slateProfile(panel,{bands});panel.stock=true;
 for(const x of lines){
  d(x-.0875,3.175,z,x+.0875,3.3,Z,green);
  d(x-.1,3.15,z,x+.1,3.175,Z,brass);
 }
 // Cross-ties own the seats. Stop the longitudinal members at each
 // joint instead of laying duplicate stock through the tie.
 const ties=piers.map(v=>box(38.65,floor+3.05,v-.2,42.35,floor+3.3,v+.2));
 for(const piece of islands(stock(gauges(d.take(),'trim'),ties)))
  s.add('beam',piece,f,1,{bay,tag:'Platform canopy • longitudinal beam'});
 for(const k of both){
  const x=40.425+.85*k;
  for(let j=0;j<2;j++){
   const a=piers[bay]+.275+j*(piers[bay+1]-piers[bay])*.5,b=piers[bay]+(j+1)*(piers[bay+1]-piers[bay])*.5-.275;
   d(x-.0875,3.2,a,x+.0875,3.3,b,11);
   d(x-.0625,3.15,a+.05,x+.0625,3.2,b-.05,50);
   for(const v of [a,b-.05])d(x-.075,3.1375,v,x+.075,3.2,v+.05,bright);
   fit(s,d,'Platform canopy • fluorescent strip','trim',f,1,bay,'fixture');
  }
 }
}

function stationClock(s,f){
 const d=at(40.5,piers[0]),y=2.675;
 d(-.0375,2.925,-.0375,.0375,3.05,.0375,iron);
 d(-.1125,3.0125,-.075,.1125,3.05,.075,brass);
 disk(d,0,y,-.0625,.3,green,.125);
 for(const k of both){
  const p=k>0?d:(a,b,c,A,B,C,m)=>d(-A,b,-C,-a,B,-c,m);
  disk(p,0,y,.0625,.2875,brass,.025);
  disk(p,0,y,.0875,.25,cream);
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6,x=.2125*Math.sin(a),h=y+.2125*Math.cos(a);
   const u=j%3?S:.01875;
   p(x-u,h-u,.1,x+u,h+u,.1125,black);
  }
  for(const k of both)for(let i=1;i<=(k<0?6:8);i++){
   const x=k*i*.01875,h=y+i*.0125;
   p(x-.01875,h-.01875,.1,x+.01875,h+.01875,.1125,black);
  }
  p(-.025,y-.025,.1125,.025,y+.025,.125,32);
 }
 fit(s,d,'Meridian Square • brass station clock','trim',f,1,0,'fixture');
}

function canopy(s,f){
 for(let j=0;j<piers.length;j++){
  const z=piers[j],bay=Math.min(1,j);
  for(const x of lines)column(s,f,x,z,j);
  const d=at(0,z);
  d(38.65,3.05,-.2,42.35,3.1,.2,green);
  d(38.675,3.1,-.025,42.325,3.25,.025,11);
  d(38.65,3.25,-.2,42.35,3.3,.2,green);
  for(const x of lines)for(const k of both){
   const u=x+.15*k;
   d(u-.025,3.1,-.175,u+.025,3.25,.175,green);
  }
  fit(s,d,'Canopy • transverse plate girder','beam',f,1,bay);
 }
 roofBay(s,f,8.5,piers[1],0);
 roofBay(s,f,piers[1],18.7,1);
 stationClock(s,f);
 const d=at(38.875,14.625,1);
 for(const u of [-.8625,.8625])d(u-.025,2.7375,-.0375,u+.025,3.3,.0375,iron);
 d(-1.025,2.3125,-.075,1.025,2.75,.075,black);
 d(-1.0375,2.75,-.0875,1.0375,2.8,.0875,brass);
 letters(d,'EXIT',-.125,2.3875,.075,.0375,cream,1,S);
 for(const k of both){
  const u=k*.75;
  d(u-.025,2.3875,.075,u+.025,2.65,.1,cream);
  for(let j=1;j<4;j++)for(const a of both){
   const x=u+j*.0375*a,y=2.625-j*.0375;
   d(x-.025,y,.075,x+.025,y+.05,.1,cream);
  }
 }
 const rev=(a,b,c,A,B,C,m)=>d(-A,b,-C,-a,B,-c,m);
 disk(rev,-.725,2.525,.075,.1625,32);
 letters(rev,'8',-.725,2.4375,.0875,.025,cream,1,S);
 letters(rev,'TRAINS',.2125,2.4125,.075,.0375,cream,1,S);
 const exit=fit(s,d,'Meridian Square • exit and trains','trim',f,1,1,'fixture');
 notice(s,exit,a=>{
  if(a[6]===black)return a[0]===3104?17:a[3]===3116?16:0;
  if(a[6]===cream||a[6]===32)return a[3]<=3104?-17:-16;
  return 0;
 });
 // Enamel name board on the street elevation. Both fascia panels and
 // the underside of the roof travel with the diaphragm.
 for(const k of both){
  const p=at(40.5,k<0?8.45:18.75,k<0?2:0);
  p(-1.875,2.9125,-.0375,1.875,3.35,0,green);
  p(-1.8875,3.35,-.05,1.8875,3.4,.0375,brass);
  p(-1.875,2.8875,-.025,1.875,2.9125,.025,brass);
  letters(p,'MERIDIAN SQ',0,3,0,.0375,cream,1,S);
  for(const t of both){
   disk(p,t*1.575,3.125,0,.175,t<0?navy:32);
   letters(p,t<0?'A':'8',t*1.575,3.0375,S,.025,cream,1,S);
  }
  const fascia=fit(s,p,'Canopy • Meridian Square enamel fascia','trim',f,1,k<0?0:1,'fixture');
  notice(s,fascia,a=>a[6]===green?15:a[6]===brass?0:-15);
 }
}

function lineMap(s){
 const d=at(41.1125,5.95);
 d(-.75,.5375,0,.75,2.3,.0625,green);
 d(-.7,.5875,.0625,.7,2.25,.075,brass);
 d(-.675,.6125,.075,.675,1.825,.0875,57);
 d(-.675,1.825,.075,.675,2.225,.0875,black);
 disk(d,-.45,2.025,.0875,.15,32);
 letters(d,'8',-.45,1.9375,.1,.025,cream,1,S);
 letters(d,'LOCAL',.2,1.9375,.0875,.025,cream,1,S);
 d(-.4875,.8375,.0875,-.4125,1.6125,.1,32);
 for(const [y,name] of [[1.6,'KING ST'],[1.225,'MERIDIAN SQ'],[.85,'EAST FERRY']]){
  disk(d,-.45,y,.1,.0875,black);
  disk(d,-.45,y,.1125,.05,y===1.225?31:cream);
  letters(d,name,.15,y-.0375,.0875,S,black,1,S);
 }
 const map=fit(s,d,'Subway • 8 local route diagram','trim',null,0,-1,'fixture');
 notice(s,map,a=>a[2]===482?18:a[2]>=483?-18:0);
}

function seating(s){
 for(const [x,z,width] of [[39.05,10.8875,2.875],[40.175,7.225,1.825]]){
  const d=at(x,z,1);
  bench(d,0,0,0,width);
  for(const k of both){
   const u=k*(width*.5-.19);
   d(u-.075,0,-.225,u+.075,.0625,.2125,iron);
   d(u-.0375,.69,-.2,u+.0375,.725,.225,9);
   for(let j=0;j<3;j++)d(u-.0125,.6125+j*.119,-.1375,u+.0125,.6375+j*.119,-.125,brass);
  }
  d(-.0375,.475,-.1125,.0375,.65,-.05,iron);
  d(-.0375,.65,-.175,.0375,.7,.2375,iron);
  d(-.0375,.7,-.175,.0375,.725,.2375,9);
  const slats=gauges(d.take(),'furniture');
  for(const a of slats)if(a[6]===iron)a[8]=.16; // hollow castings
  s.add('furniture',merge(stock(slats)),null,0,{tag:'Platform • slatted oak and iron bench'});
  if(width>2){
   // Folded morning paper on the slats, free to fly off on impact.
   d(.4,.475,-.1125,.8625,.5,.2,57);
   d(.4125,.5,-.1,.85,.5125,-.05,navy);
   d(.4125,.5,-.0375,.85,.5125,-.025,32);
   d(.425,.5,0,.6,.5125,.125,36);
   for(const u of [.625,.7375])for(let j=0;j<5;j++)
    d(u,.5,j*.0375,u+.0875,.5125,j*.0375+S,43);
   fit(s,d,'Platform • folded newspaper','prop',null,0,-1,'fixture');
  }
 }
}

// Loft the three arms between the same stations as the cuttable tubes.
// At 30 degrees the horizontal slice through a tube is twice as wide
// as at the vertical. The ferrules sit on the hub, never in the aisle.
function tripod(s,d,k,x,z){
 const runs=merge(stock(gauges(d.take(),'fixture'))),bands=[];
 for(const dir of [-1,0,1]){
  const u=dir*Math.sqrt(.75),v=dir?.5:-1;
  for(const [a,b,r,m] of [[.075,.125,.03125,36],[.125,.325,.025,bright],[.325,.35,.025,iron]]){
   const first=runs.length,n=Math.round((b-a)/.025),w=r/Math.abs(v);
   const y=t=>.725+v*t,depth=t=>.225+.1125*(t-.075)/.275;
   const ring=t=>[x+k*u*t-w,floor+y(t),z+k*(depth(t)+.025)-.025,
    x+k*u*t+w,z+k*(depth(t)+.025)+.025];
   const low=v>0?a:b,high=v>0?b:a;
   for(let j=0;j<n;j++){
    const t=low+(high-low)*(j+.5)/n,h=(y(high)-y(low))/n;
    const arm=d(u*t-w,y(low)+h*j,depth(t),u*t+w,y(low)+h*(j+1),depth(t)+.05,m);
    arm[8]=.105;runs.push(arm);
   }
   bands.push({first,end:runs.length,low:ring(low),high:ring(high)});
  }
 }
 const gate=s.add('prop',runs,null,0,{tag:'Mezzanine • stainless turnstile and reader'});
 gate.surface=slateProfile(gate,{bands});gate.stock=true;
}

function fares(s){
 // Index both heads towards the centre. The two outermost end caps
 // are 1.225 m apart, at the narrowest point of the passage.
 for(const k of both){
  const x=38.9875,z=14.625-k,d=at(x,z,k>0?0:2);
  d(-.4875,0,-.1375,.4875,.0875,.1375,iron);
  d(-.375,.0875,-.05,.375,.2125,.05,11)[8]=.65; // ratchet and floor anchorage
  d(-.4625,.0875,-.1125,.4625,.975,.1125,bright);
  d(-.5,.975,-.1375,.5,1.05,.1375,36);
  d(-.525,1.05,-.125,.525,1.0875,.125,bright);
  // Reader and return throat face the stairs on both units. Reflect
  // only the long axis, leaving the two hubs opposite one another.
  const p=k>0?d:(a,b,c,A,B,C,m)=>d(-A,b,c,-a,B,C,m);
  p(-.4875,.6,-.1,-.4625,.9375,.1,iron);
  p(-.5,.7375,-.0875,-.4875,.925,.0875,black);
  p(-.5125,.8125,-.0625,-.5,.8375,.0625,53);
  for(let j=0;j<3;j++)for(const t of both){
   const v=-.0375+j*.025;
   p(-.5125,.8125+t*j*.025,v,-.5,.8375+t*j*.025,v+.025,53);
  }
  p(-.5,.625,-.0625,-.4875,.6875,.0625,36);
  p(-.5125,.65,-.05,-.5,.675,.05,black);
  p(-.4125,1.0875,-.1,-.1125,1.1125,.1,iron);
  p(-.4,1.1125,-.0875,-.125,1.125,.0875,black);
  p(-.3875,1.125,-.075,-.3625,1.1375,.075,53);
  // Gold contactless waves and a separate brass token slot.
  for(let j=0;j<3;j++){
   const a=-.2875+.0375*j,r=.025+j*.0125;
   p(a,1.125,-r,a+S,1.1375,r,brass)[10]=6;
   for(const t of both)p(a-S,1.125,t*r-S,a,1.1375,t*r+S,brass)[10]=6;
  }
  p(.125,1.0875,-.0625,.4125,1.1125,.0625,brass)[10]=6;
  p(.15,1.1125,-.025,.3875,1.125,.025,black);
  for(const side of both){
   const q=side>0?d:(a,b,c,A,B,C,m)=>d(-A,b,-C,-a,B,-c,m);
   q(-.4125,.125,.1125,.4125,.1875,.125,11);
   q(-.3625,.2375,.1125,.3625,.9,.125,iron);
   q(-.35,.25,.125,.35,.8875,.1375,36);
   for(const u of [-.3125,.2875])for(const h of [.2875,.825])
    q(u,h,.1375,u+.025,h+.025,.15,iron);
   for(let j=0;j<4;j++)q(-.225,.35+j*.05,.1375,.225,.375+j*.05,.15,11);
  }
  disk(d,0,.725,.1375,.15,iron,.05);
  disk(d,0,.725,.1875,.125,bright,.0375);
  disk(d,0,.725,.225,.0375,brass,.025);
  tripod(s,d,k,x,z);
 }
}

// Face the wicket towards the fare line. The agent can enter from the
// platform through a full-height side opening behind the deep counter.
function tokenBooth(s){
 const d=at(39.8125,17.075,2);
 d(-.925,0,-1.05,.925,2.475,-.975,green);
 d(.85,0,-.975,.925,2.475,.975,green);
 d(-.925,0,-.975,-.85,2.475,-.8875,green);
 d(-.925,0,.4625,-.85,2.475,.975,green);
 d(-.925,2.3,-.8875,-.85,2.475,.4625,green);
 d(-.925,0,.975,.925,.125,1.05,iron);
 d(-.925,.125,.975,.925,.975,1.05,green);
 for(let i=0;i<4;i++){
  const u=-.8625+i*.45;
  d(u,.2,1.05,u+.375,.875,1.075,brass);
  d(u+.025,.225,1.075,u+.35,.85,1.0875,green);
 }
 d(-.9625,.975,.5125,.9625,1.05,1.2125,9);
 d(-.975,1.0125,1.2125,.975,1.05,1.2375,brass);
 for(const u of [-.8875,-.325,.325,.8875])d(u-.0375,1.05,.975,u+.0375,2.15,1.05,brass);
 d(-.2875,1.1625,.975,.2875,1.2125,1.05,brass);
 // Brass speaking grille, dished pass-through and coin return.
 d(-.25,1.05,.8125,.25,1.075,1.1625,bright);
 d(-.2,1.075,.8875,.2,1.0875,1.1125,iron);
 d(-.925,2.15,.975,.925,2.475,1.05,black);
 letters(d,'TOKENS',0,2.225,1.05,.025,39,2,S);
 for(const k of both)disk(d,k*.7375,2.3125,1.05,.075,18);
 d(-.975,2.475,-1.1,.975,2.55,1.1125,green);
 d(-1,2.55,-1.125,1,2.6,1.1375,brass);
 d(-.5875,2.425,-.1875,.5875,2.475,-.0625,50);
 // A shallow map case, rack of coloured ticket rolls and validation press.
 d(-.675,1,-.975,.675,1.9125,-.925,brass);
 d(-.625,1.05,-.925,.625,1.8625,-.9125,57);
 for(let k=0;k<3;k++){
  const y=1.1875+.225*k;
  d(-.55,y,-.9125,.45-k*.1,y+.0375,-.9,[32,navy,green][k]);
  for(let i=0;i<5;i++){
   const x=-.475+i*.175;
   d(x,y-.0125,-.9,x+.0625,y+.05,-.8875,black);
  }
 }
 d(.375,1.05,.55,.7875,1.15,.95,iron);
 d(.4375,1.15,.625,.7375,1.375,.8125,36);
 d(.4875,1.2375,.8125,.6875,1.3375,.825,black);
 d(.5125,1.25,.825,.6375,1.275,.8375,53);
 for(let j=0;j<4;j++){
  const x=-.75+.1*j;
  cylinder(d,x,1.05,.7125,.045,.125+j*.025,[57,63,38,62][j],5);
 }
 // The shell bears the glass and headrails. Fixture stock alone cannot
 // carry a pane when the solver recomputes nearby joints after a blast.
 fit(s,d,'Meridian Square • token booth and register','wall',null,0,-1,'fixture');
 for(const [a,b,h] of [[-.85,-.3625,1.05],[-.2875,.2875,1.2125],[.3625,.85,1.05]]){
  d(a,h,1,b,2.15,1.025,10);
  fit(s,d,'Token booth • cuttable wicket glass','glass');
 }
 disk(d,0,1.625,1.025,.1125,brass,.025);
 for(let j=-2;j<=2;j++)d(-.0625,1.6125+j*.025,1.05,.0625,1.625+j*.025,1.0625,iron);
 fit(s,d,'Token booth • speaking grille');
 venetianBlinds(d,-.85,1.125,-.3625,2.15,.975,.075,{lift:.45,tilt:-.55},cream,46);
 fit(s,d,'Token booth • Venetian blinds');
 venetianBlinds(d,.3625,1.4125,.85,2.15,.975,.075,{lift:.67,tilt:.35},cream,46);
 fit(s,d,'Token booth • Venetian blinds');
}

// The coach points along -Z. Its local X measures distance towards the
// illuminated cab and its local -Z is the platform side. The same stations
// define the smooth press tools and the 12.5 mm collision / fracture stock.
const width=1.4125,half=6,corner=.25,shoulder=half-corner;
const bays=[[-shoulder,-3.2],[-1.6,1.6],[3.2,shoulder]];
const roofHeight=v=>2.5375+.2625*Math.sqrt(Math.max(0,1-(v/width)**4));
const flute=h=>1.39375+.01875*Math.cos((h-.1)*20*Math.PI);
const coach={paint:bright};
const coachGroup=a=>a[9];
const doors=[-2.4,2.4];
// Radius about the top corner, projection, material of the next band.
// Roll the seal, safety yellow and stainless bead around the same bend.
const jamb=[[.0625,S,37],[.075,.025,31],[.1,.0375,bright],[.1125,.03125,36],[.125,S]];
const jambX=.675,jambY=2.175;
function doorPress(x,k){
 const rows=[];
 for(const side of both){
  const leg=[jamb.map(([r,t])=>[x+side*(jambX+r),0,k*(width+t)])];
  for(let j=0;j<=8;j++){
   const a=j*Math.PI/16;
   leg.push(jamb.map(([r,t])=>[x+side*(jambX+r*Math.cos(a)),jambY+r*Math.sin(a),k*(width+t)]));
  }
  rows.push(...(side<0?leg:leg.reverse()));
 }
 return compact(sheet(rows,[0,0,-k*S],10,(_,j)=>jamb[j][2],null,{rolled:true}));
}

// The rubber blade beds against the glass. The silver arm reaches
// back to a pivot on the sill. Keep the two pressings independent.
const wipers=[
 [.7625,1.175,.9125,1.8875,-.0375,S,37],
 [.5375,1.075,.8375,1.525,S,.0375,36]
];
function sweep(k,side,[a,y,b,Y,v,V,m],p){
 if(!p){
  const rows=[[a,y],[b,Y]].map(([u,h])=>[-S,S].map(t=>[k*(half+V),h,side*(u+t)]));
  return compact(sheet(rows,[k*(v-V),0,0],10,()=>m));
 }
 const steps=Math.round((b-a)*80);
 for(let j=0;j<steps;j++){
  const u=side*(a+(b-a)*(j+.5)/steps);
  p(k<0?-half-V:half+v,y+(Y-y)*j/steps,u-S,
   k<0?-half-v:half+V,y+(Y-y)*(j+1)/steps,u+S,m,4);
 }
}

// Independently match each crown panel, fluted sheet, corner and jamb.
// coachFit exposes the raw stock of just the damaged pressing.
function coachPanels(){
 const forms=[];
 for(let i=0;i<4;i++){
  const rows=[-half+i*3,-half+(i+1)*3].map(x=>Array.from({length:43},(_,j)=>{
   const v=width*Math.sin((j-21)*Math.PI/42);
   return [x,roofHeight(v),v];
  }));
  forms.push(compact(sheet(rows,[0,-.1125,0],10)));
 }
 for(const k of both)for(const bay of bays){
  const rows=bay.map(x=>Array.from({length:65},(_,j)=>{
   const y=.1+j*S;
   return [x,y,k*flute(y)];
  }));
  forms.push(compact(sheet(rows,[0,0,-k*.0625],10)));
 }
 for(const dir of both)for(const k of both){
  const rows=[0,2.4375].map(y=>Array.from({length:13},(_,i)=>{
   const a=i*Math.PI/24;
   return [dir*(shoulder+corner*Math.sin(a)),y,k*(width-corner+corner*Math.cos(a))];
  }));
  forms.push(compact(sheet(rows,[-dir*.0625,0,-k*.0625],10)));
 }
 for(const k of both)for(const x of doors)forms.push(doorPress(x,k));
 for(const k of both)for(const side of both)for(const arm of wipers)forms.push(sweep(k,side,arm));
 return forms;
}

function pressCoach(d,key){
 let group=0;
 function panel(axis){
  d.bundle(++group);
  return (x,y,z,X,Y,Z,m,kg)=>{
   const a=d(x,y,z,X,Y,Z,m,kg);
   // A scan line is only one cell wide. Use the depth of the actual
   // pressing for kg/m², not the width of the sampling interval.
   if(axis!=null)a[8]=kg/((a[axis+3]-a[axis])*S*density[m]);
   // Tag 4 identifies the coach to the fitter. Its unmarked stainless
   // finish is tag 10. Under the brushed face is cuttable steel stock.
   if(key)a[10]=key+(axis===1&&m===bright&&z===0?4:10);
  };
 }
 for(let i=0;i<4;i++){
  const x=-half+i*3,p=panel(1);
  for(let j=-113;j<113;j++){
   const v=j*S,h=roofHeight(v+S*.5);
   p(x,h-.025,v,x+3,h,v+S,bright,14);
   p(x,Math.abs(j+.5)>112?2.425:h-.1125,v,x+3,h-.025,v+S,11,40);
  }
 }
 for(const k of both)for(const [a,b] of bays){
  const p=panel(0);
  for(let j=0;j<64;j++){
   const y=.1+j*S,w=flute(y+S*.5);
   p(a,y,k<0?-w:w-.025,b,y+S,k<0?.025-w:w,bright,12);
   p(a,y,k<0?.025-w:w-.0625,b,y+S,k<0?.0625-w:w-.025,11,28);
  }
 }
 for(const dir of both)for(const k of both){
  const p=panel();
  for(let j=0;j<20;j++){
   const x=shoulder+j*S,u=(j+.5)*S;
   const outer=width-corner+Math.sqrt(corner**2-u*u);
   const inner=width-corner+Math.sqrt(Math.max(0,(corner-.0875)**2-u*u));
   p(dir<0?-x-S:x,0,k<0?-outer:inner,dir<0?-x:x+S,2.4375,k<0?-inner:outer,bright,54);
  }
 }
 for(const k of both)for(const x of doors){
  const p=panel();
  for(let i=0;i<jamb.length-1;i++){
   const [r,t,m]=jamb[i],[R,T]=jamb[i+1],w=width+Math.max(t,T);
   const strip=(a,y,b,Y)=>p(x+a,y,k<0?-w:width,x+b,Y,k<0?-width:w,m,7);
   strip(-jambX,jambY+r,jambX,jambY+R);
   // Each chord ends at its neighbour's inner radius. The legs carry
   // the last few columns all the way down to the tread plate.
   for(let j=0;j*S<R;j++){
    const u=(j+.5)*S,a=jambX+j*S;
    const y=u<r?jambY+Math.sqrt(r*r-u*u):0,Y=jambY+Math.sqrt(R*R-u*u);
    strip(a,y,a+S,Y);strip(-a-S,y,-a,Y);
   }
  }
 }
 for(const k of both)for(const side of both)for(const arm of wipers)sweep(k,side,arm,panel());
 d.bundle(0);
}

// A rectangular rubber channel with radiused corners and a polished
// separator. One scanline contains glass only between the two seals.
function light(p,a,b,y,Y,w,tint=10){
 const r=.1125;
 for(let j=-6;j<=6;j++){
  const h=j<0?y+(6+j)*S:j?Y-(7-j)*S:y+6*S;
  const top=j?h+S:Y-6*S,v=Math.max(0,r-(6.5-Math.abs(j))*S);
  const e=j?r-Math.sqrt(r*r-v*v):0;
  p(a,h,w-.0875,a+.0625+e,top,w,37);
  p(b-.0625-e,h,w-.0875,b,top,w,37);
  p(a+.0625+e,h,w-.0625,b-.0625-e,top,w-.0375,tint);
 }
 for(const h of [y-.05,Y])p(a,h,w-.0875,b,h+.05,w,37);
}

function carSides(d){
 for(const k of both){
  // Local coordinates on the outside of each jamb, including a shallow
  // interior return. Reverse the lettering when viewed from the west.
  const p=(a,y,v,b,Y,V,m,g)=>d(a,y,k<0?-V:v,b,Y,k<0?-v:V,m,g);
  const face=(a,y,v,b,Y,V,m)=>p(k<0?-b:a,y,v,k<0?-a:b,Y,V,m,5);
  for(const [a,b] of bays){
   const c=(a+b)/2;
   p(a,0,1.2875,b,.1,width,11,76);
   p(a,.1,1.275,b,.9,1.3125,cream,7);
   p(a,.9,1.275,b,.95,width,navy,19);
   p(a,.95,1.275,b,.9875,width,32,8);
   p(a,.9875,1.275,b,1.0375,width,bright,23);
   // Pocket covers stop at each pane. No continuous backing sheet.
   for(const [l,r] of [[a,a+.1375],[c-.05,c+.05],[b-.1375,b]]){
    p(l,1.0375,1.275,r,2.0875,width,bright,24);
    p(l,1.075,width,r,2.05,width+S,36,5);
   }
   for(const [l,r] of [[a+.1375,c-.05],[c+.05,b-.1375]]){
    light(p,l,r,1.0875,2.0375,width);
    p(l,1.0375,1.275,r,1.0875,1.325,cream,8);
    p(l,2.0375,1.275,r,2.0875,1.325,cream,8);
    p(l,1.025,1.25,r,1.0625,1.275,bright,13);
   }
   p(a,2.0875,1.2875,b,2.4375,width,bright,17);
   p(a,2.1125,width,b,2.15,width+S,36,7);
   for(const h of [2.325,2.3875])p(a,h,width,b,h+.025,width+S,bright,5);
   // Pairs of tiny fasteners around the full-height door pocket covers.
   for(const x of [a+.0625,b-.0625])for(const y of [1.1375,1.9375,2.2375])
    p(x-S,y,y>2?width:width+S,x+S,y+.025,width+2*S,11,3);
  }
  for(const x of doors){
   p(x-.8,2.275,1.275,x+.8,2.4375,width,bright,35);
   p(x-.8,2.2375,1.2625,x+.8,2.275,width,37,10);
   for(const a of [x-.8,x+.7375])p(a,0,1.275,a+.0625,2.2375,width,36,23);
   p(x-.2125,2.3,width,x+.2125,2.4125,width+.0375,iron,7);
   p(x-.175,2.325,width+.0375,x+.175,2.3875,width+.05,k<0?53:52,4);
   for(const u of [-.0625,.05])p(x+u,2.325,width+.05,x+u+S,2.3875,width+.0625,11,4);
   if(k<0){
    p(x-.8,-.0625,1.2875,x+.8,0,1.475,bright,36);
    for(const t of [1.325,1.375,1.425])p(x-.7375,0,t,x+.7375,S,t+.025,37,7);
    p(x-.7375,-.05,1.475,x+.7375,0,1.4875,31,5);
   }else{
    // Closed opposing leaves have their own recessed glazing, dark
    // meeting stile and amber caution stickers. No exit onto live rail.
    for(const sign of both){
     const a=sign<0?x-.7375:x,b=a+.7375;
     p(a,0,1.3,b,.9125,1.3875,bright,22);
     p(a,1.9625,1.3,b,2.2375,1.3875,bright,22);
     p(a,.9125,1.3,a+.0875,1.9625,1.3875,bright,22);
     p(b-.0875,.9125,1.3,b,1.9625,1.3875,bright,22);
     light(p,a+.0875,b-.0875,.9625,1.9125,1.3875,47);
     p(a+.0625,.0875,1.2875,b-.0625,.6375,1.3,36,6);
     p(a+.0875,.1125,1.275,b-.0875,.6125,1.2875,bright,8);
     for(const h of [.175,.2375,.3])p(a+.125,h,1.2625,b-.125,h+.025,1.275,36,5);
     p(a+.1,.7,1.2875,b-.1,.8375,1.3,black,4);
     const u=x+sign*.3625;
     p(u-.175,.75,1.275,u+.175,.7875,1.2875,31,4);
     for(let j=0;j<3;j++){
      const v=u+sign*(.0875+j*.025);
      p(v-S,.7125+j*S,1.275,v+S,.825-j*S,1.2875,31,4);
     }
     for(const t of [a+.0875,b-.1125])p(t,.9875,1.2875,t+.025,1.8875,1.3,bright,6);
    }
    p(x-.025,.0125,1.275,x+.025,2.2125,1.3,37,8);
    p(x-.025,.0125,1.3875,x+.025,2.2125,1.4,37,8);
   }
  }
  face(-1,2.1375,width+S,1,2.425,width+.0375,black);
  disk(face,-.8125,2.275,width+.0375,.125,32);
  letters(face,'8',-.8125,2.1875,width+.05,.025,cream,1,S);
  letters(face,'MERIDIAN',.1375,2.1875,width+.0375,.025,18,1,S);
  for(const x of [-4.45,4.45]){
   face(x-.325,2.1625,width+S,x+.325,2.4125,width+.025,navy);
   letters(face,'807',x,2.2,width+.025,.025,cream,1,S);
  }
 }
}

function carEnds(d){
 for(const k of both){
  const p=(a,y,v,b,Y,V,m,g)=>d(k<0?-V:v,y,k<0?a:-b,k<0?-v:V,Y,k<0?b:-a,m,g);
  const w=width-corner;
  p(-w,0,5.85,w,.925,6,bright,42);
  p(-w,.925,5.85,w,1.0125,6,navy,22);
  p(-w,1.0125,5.85,w,1.05,6,32,7);
  p(-w,2.05,5.85,w,2.4375,6,black,23);
  for(const [a,b] of [[-w,-1.075],[-.4125,-.3875],[.3875,.4125],[1.075,w]]){
   p(a,1.05,5.85,b,2.05,6,bright,26);
  }
  for(const a of [-1.075,.4125])light(p,a,a+.6625,1.1,2,6,47);
  // A glazed storm door between two cab windows, with compression rails,
  // headlights and an anti-climber beneath the stainless skirt.
  p(-.3875,.05,6,.3875,1.05,6.025,37,9);
  p(-.35,.1,6.025,.35,1.05,6.05,36,14);
  p(-.3125,.1375,6.05,.3125,1.0125,6.0625,bright,9);
  p(-.3,.15,6.0625,.3,.4125,6.075,36,11);
  for(const y of [.1875,.2625,.3375])p(-.275,y,6.075,.275,y+.025,6.0875,bright,6);
  for(const h of [.225,.8125,1.725])p(.325,h,6.025,.4,h+.1375,6.0875,11,13);
  p(-.1875,.525,6.0625,.1875,.7,6.075,navy,5);
  letters(p,'807',0,.5625,6.075,S,cream,1,S);
  for(const a of [-.3875,.3375])p(a,1.05,5.875,a+.05,2.05,6.025,36,18);
  light(p,-.3375,.3375,1.1,2,6.025,47);
  for(const y of [.7375,.95])p(-.275,y,6.0625,-.225,y+.05,6.125,iron,9);
  p(-.275,.7375,6.125,-.225,1,6.1625,bright,12);
  p(-1.1625,2.4375,5.9625,1.1625,2.475,6.1,bright,16);
  p(-1.1625,2.4125,6.075,1.1625,2.4375,6.1125,11,9);
  for(const dir of both){
   const x=dir*.8125;
   disk(p,dir*.5375,1.075,6,.05,iron,.05);
   disk(p,dir*.5375,1.075,6.05,.025,bright,.025);
   disk(p,dir*.875,2.5625,5.9625,.075,iron,.05);
   disk(p,dir*.875,2.5625,6.0125,.05,k>0?18:52,.025);
   p(x-.3125,.2,6,x+.3125,.525,6.0125,iron,9);
   for(const h of [.225,.3125,.4,.4875]){
    p(x-.3,h,6.0125,x+.3,h+.025,6.0625,36,12);
    p(x-.3,h,6.0625,x+.3,h+S,6.075,bright,5);
   }
   disk(p,x,.7125,6,.15,iron,.0625);
   disk(p,x,.7125,6.0625,.1125,bright,.025);
   disk(p,x,.7125,6.0875,.0875,k>0?50:52,.025);
   p(x-.275,.05,6,x+.275,.175,6.075,iron,64);
   for(const h of [.05,.1,.15])p(x-.2875,h,6.075,x+.2875,h+.025,6.175,11,27);
  }
  disk(p,-.875,2.2375,6,.1625,32,.025);
  letters(p,'8',-.875,2.15,6.025,.025,cream,1,S);
  letters(p,k>0?'DOWNTOWN':'UPTOWN',.175,2.15,6,.025,18,1,.025);
  // Dot-matrix repeater above the end windows and an emergency call
  // panel. Reverse both axes on the saloon side of the same bulkhead.
  const inside=(a,y,v,b,Y,V,m)=>p(-b,y,5.85-V,-a,Y,5.85-v,m,5);
  letters(inside,'MERIDIAN',0,2.15,0,.025,18,1,S);
  inside(-.375,.075,0,.375,.8875,.025,36);
  inside(-.35,.1,.025,.35,.8625,.0375,bright);
  for(const u of [-.2625,.2125])inside(u,.725,.0375,u+.05,.7875,.1,11);
  inside(-.2625,.725,.1,.2625,.7875,.15,bright);
  inside(-.2625,.2125,.0375,.2625,.5125,.05,iron);
  for(let j=0;j<5;j++){
   const h=.25+.05*j;
   inside(-.225,h,.05,.225,h+.025,.0625,36);
  }
  inside(-.675,.475,0,-.4375,.8875,.0375,black);
  inside(-.65,.5,.0375,-.4625,.8625,.05,32);
  for(let j=0;j<4;j++){
   const h=.7375+j*.025;
   inside(-.625,h,.05,-.4875,h+S,.0625,iron);
  }
  disk(inside,-.55,.625,.05,.0625,cream,.025);
  disk(inside,-.55,.625,.075,.0375,52);
  inside(.425,.6125,0,.6875,.825,.025,navy);
  letters(inside,'807',.55,.675,.025,S,cream,1,S);
  p(-.2875,-.1,6,.2875,.05,6.1625,11,102);
  p(-.1375,-.125,6.1625,.1375,.075,6.2875,iron,186);
  // Full end rib up to the inside of the curved roof.
  for(let j=-28;j<28;j++){
   const v=j*.05;
   p(v,2.4375,5.875,v+.05,roofHeight(v+.025)-.0875,5.9625,36,19);
  }
 }
}

// The wheel boxes rise under the end benches of this low-floor shuttle.
// The pan is trimmed around them, with no buried sheet through an axle.
function bogies(d){
 for(const dir of both){
  const c=dir*4.5;
  for(const x of [c-.5375,c+.5375]){
   for(const k of both){
    const v=.825*k;
    for(let j=-11;j<11;j++){
     const y=(j+.5)*.025,w=Math.sqrt(.275**2-y*y);
     d(x-w,-.1+j*.025,v-.075,x+w,-.075+j*.025,v+.075,11,380);
    }
    d(x-.1,-.2,v-.1125,x+.1,0,v+.1125,iron,320);
   }
   d(x-.0625,-.1625,-.7125,x+.0625,-.0375,.7125,11,630);
   // Ribbed traction motor between the wheels, with clearance over
   // both rails. The axle and the suspension seats trim the casing.
   for(let j=-6;j<6;j++){
    const y=(j+.5)*.025,w=Math.sqrt(.15**2-y*y);
    d(x-w,-.225+j*.025,-.45,x+w,-.2+j*.025,.45,11)[8]=.74;
   }
   for(const k of both){
    const v=k*.475;
    d(x-.125,-.3375,v-.025,x+.125,-.1125,v+.025,iron,218);
   }
  }
  for(const k of both){
   const v=k*.825;
   d(c-.9,-.0625,v-.1625,c+.9,.2,v+.1625,11,115);
   d(c-.825,-.25,k*.575-.0875,c+.825,-.15,k*.575+.0875,iron,320);
  }
 }
 for(const k of both){
  d(-5.9125,-.2,.475*k-.0875,5.9125,-.1125,.475*k+.0875,11,310);
  d(-5.8875,-.1875,1.225*k-.1,5.8875,-.0875,1.225*k+.1,11,214);
 }
 for(const x of [-5.75,-3.4,-1.55,0,1.55,3.4,5.75]){
  d(x-.1,-.2125,-1.2,x+.1,-.0875,1.2,11,137);
 }
 d(-half,-.1125,-1.375,half,-.025,1.375,11,117);
 d(-half,-.025,-1.375,half,0,1.375,37,17);
}

function saloon(d){
 for(const k of both){
  const p=(a,y,v,b,Y,V,m,g)=>d(a,y,k<0?-V:v,b,Y,k<0?-v:V,m,g);
  for(const [a,b] of bays){
   const n=b-a>3?6:5,step=(b-a-.2)/n;
   p(a+.1,.225,.775,b-.1,.3375,1.275,11,18);
   for(const u of [a+.2125,b-.2125]){
    p(u-.0625,0,1.025,u+.0625,.225,1.2375,36,26);
    p(u-.025,.3375,1.1625,u+.025,.85,1.2375,11);
   }
   for(let j=0;j<n;j++){
    const x=a+.1+step*j,X=x+step-.0125,m=j===0||j===n-1?31:63;
    p(x,.3375,.75,X,.4375,1.1625,m,9);
    p(x,.35,.7125,X,.4,.75,m,7);
    for(let i=0;i<4;i++){
     const v=1.075+i*.025;
     p(x,.4375+i*.125,v,X,.5625+i*.125,v+.0625,m,8);
    }
    p(x+.025,.9125,1.1375,X-.025,.95,1.225,m,7);
   }
   for(const x of [a+.0375,b-.0375]){
    p(x-.025,0,.725,x+.025,2.675,.775,bright,12);
    p(x-.0625,0,.6875,x+.0625,.05,.8125,11,22);
    p(x-.025,.65,.775,x+.025,.7,1.275,bright,11);
   }
   // Strip maps over the seats. Dark transfer rings interrupt the line.
   p(a+.1875,2.125,1.25,b-.1875,2.35,1.2875,cream,5);
   p(a+.25,2.225,1.2375,b-.25,2.25,1.25,navy,3);
   for(let j=0;j<7;j++){
    const x=a+.2875+j*(b-a-.575)/6;
    p(x-.025,2.2,1.225,x+.025,2.275,1.2375,j===3?32:black,3);
   }
  }
  p(-5.75,2.2625,.725,5.75,2.3125,.775,bright,11);
  for(let j=-7;j<=7;j++){
   const x=j*.7375;
   if(Math.abs(Math.abs(x)-2.4)<.75)continue;
   p(x-.025,2.175,.7375,x+.025,2.2625,.7625,37,4);
   for(const a of [x-.075,x+.05])p(a,2.05,.7375,a+.025,2.175,.7625,31,4);
   for(const y of [2.025,2.15])p(x-.075,y,.7375,x+.075,y+.025,.7625,31,4);
  }
  for(const x of [-5.75,-2.875,0,2.875]){
   p(x,2.575,.4125,x+2.875,2.7125,.6375,36,11);
   p(x+.0875,2.5375,.45,x+2.7875,2.575,.6,50,4);
  }
 }
 // Roof ventilators with upturned seams and a real dark louvred face.
 for(const x of [-4.5,0,4.5]){
  d(x-.75,2.775,-.575,x+.75,2.8375,.575,11,15);
  d(x-.6875,2.8375,-.5125,x+.6875,2.95,.5125,36,22);
  d(x-.65,2.95,-.475,x+.65,2.9625,.475,iron,9);
  for(let j=-8;j<=8;j++){
   const u=x+j*.075;
   d(u-.0125,2.9625,-.475,u+.0125,2.9875,.475,bright,6);
  }
 }
}

function subwayCar(s){
 const table=s.finishes??=[],slot=table.length/16,key=slot<32?2048+slot*32:0;
 if(key)table.push(track,mid,0,-1,width,half,-half,deck+2.8,4.5,-4.5,5.75,-5.75,deck+1,deck+2.4375,-5.85,5.85);
 const d=works(track,deck,mid,1);
 pressCoach(d,key);carSides(d);carEnds(d);bogies(d);saloon(d);
 let rows=stock(d.take()),old;
 do{old=rows.length;rows=merge(rows);}while(rows.length<old);
 const car=s.add('vehicle',rows,null,0,{tag:'Meridian Square • stainless subway car 807'});
 // coachFit reads the station and die through drive. Heavy stock is
 // excluded from street driving, taxi alarms and ride prompts.
 if(key){
  car.drive={side:1,origin:d.pt(0,0,0),truck:true};
  car.coach={model:coach,group:coachGroup,make:coachPanels};
 }
}

export function subwayStation(s){
 openCut(s);
 const f=s.frame('Meridian Square Subway');
 f.fitted=true;f.x=40.5;f.z=13.6;f.base=floor;
 platform(s,f);railBed(s);walls(s);mosaic(s);
 canopy(s,f);lineMap(s);seating(s);fares(s);tokenBooth(s);subwayCar(s);
 return f;
}
