// The north shopfront looks back towards the court. The origin is in
// the checkout hall, three metres inside the open sliding doors.
import {pen,stock,gauges,letters,cylinder,bench} from '../../solid/kit.js';
import {cell,S,merge} from '../../solid/runs.js';
import {venetianBlinds} from '../../solid/windowKit.js';
import {pile,registerFruit} from '../../solid/harvest.js';
import {raised} from '../../solid/signmaker.js';
import {mountTitle} from '../../solid/clockwork.js';
import {tube} from '../../solid/tubework.js';
import {pitchedRoof} from './pitchedRoof.js';

const floor=.3,front=-3,rear=14,grid=[-14.25,-4.75,4.75,14.25];
const bearing=4.3,deck=5.45,roof=5.575;
const sides=[-1,1];
const at=(f,x=0,z=0,side=0,y=0)=>pen(f.x+x,floor+y,f.z+z,side);
const bayAt=x=>x<grid[1]?0:x<grid[2]?1:2;

function fit(s,f,d,kind,bay,tag,seat=0){
 const runs=gauges(d.take(),kind);
 const part=s.add(kind,merge(stock(runs)),f,seat,{bay,tag});
 // Cabinet doors shatter locally without tying a case to the roof.
 if(kind==='furniture'&&runs.some(a=>a[6]===10||a[6]===47))part.glazed=true;
 return part;
}

// Close the ground under the south extension, including on a bare site.
// The existing lawns end partway through the store. Only fill gaps in
// the road stock, so excavating the apron never uncovers a second lawn.
function plaza(s,f){
 const d=at(f),existing=[];
 const ground=d(-16.5,-2.175,-6.5,16.5,-.15,20,2);
 d(-16.5,-2.175,-9.05,.875,-.15,-6.5,2);
 for(const n of s.nodes){
  const b=n.bounds;
  if(n.kind!=='road'||b[0]>=ground[3]||b[3]<=ground[0]||b[2]>=ground[5]||b[5]<=cell(f.z-9.05)||b[1]>=ground[4])continue;
  for(const a of n.peek())if(a[1]<ground[4]&&a[4]>ground[1])existing.push(a.slice(0,6));
 }
 const fill=merge(stock(d.take(),existing));
 if(fill.length)s.add('road',fill,null,0,{pinned:true,tag:'Plaza subgrade'}).paving=true;
 // Keep the parking bays west of the cedar fence. A striped crossing
 // leads from the gap in the hedge to the flush central landing.
 d(-16.5,-.15,-9.05,-1.625,-.0875,-6.5,4);
 d(-1.625,-.15,-9.05,.875,-.0875,-6.5,21);
 d(-16.5,-.15,-6.5,16.5,-.0875,-5.4,4);
 for(let j=0;j<=4;j++){
  const x=-15.9+3.15*j;
  d(x,-.0875,-9,x+.1,-.075,-5.4,22);
  if(j<4)d(x+.675,-.0875,-5.95,x+2.575,.0375,-5.75,5);
 }
 for(let j=-3;j<=3;j++)d(j*.45-.125,-.0875,-6.475,j*.45+.125,-.075,-5.4,22);
 d(-16.5,-.15,-5.4,16.5,0,-3.2,21);
 for(const k of sides){
  const a=k<0?-16.5:14.45;
  d(a,-.15,-3.2,a+2.05,-.0875,14.2,4);
  for(let j=0;j<6;j++){
   const x=k*(2+j*2.5);
   d(x-.0125,0,-5.3,x+.0125,.0125,-3.2,20);
  }
  const x=k<0?-16.5:1.8;
  d(x,0,-5.4,x+14.7,.0125,-5.3,23);
 }
 d(-16.5,-.15,14.2,16.5,-.0875,20,4);
 for(const x of [-5.9,5.8])d(x,-.0875,17.5,x+.1,-.075,20,23);
 s.add('road',merge(d.take()),null,0,{pinned:true,tag:'Strip plaza • sidewalk and loading apron'}).paving=true;
 for(const k of sides){
  for(const x of [2.2,8.9]){
   const p=at(f,k*x,-4.975);
   for(const [y,h,m] of [[0,.1,29],[.1,.65,23],[.65,.75,29],[.75,.9125,23]])cylinder(p,0,y,0,.1,h-y,m,8);
   fit(s,f,p,'prop',bayAt(k*x),'Market bollard');
  }
  const p=at(f,k*6.85,-3.825,2);
  bench(p,0,0,0,2.25);
  fit(s,f,p,'furniture',bayAt(k*6.85),'Plaza oak bench');
 }
}

// The three roof pans share two full-width transfer girders. Only the
// four corner bearings take gravity load. The entrance and receiving
// jambs have slip heads so they can't prop up a falling girder.
function structure(s,f){
 const d=at(f);
 for(const z of [front,rear])for(const x of grid){
  const end=Math.abs(x)>10;
  if(!end){
   d(x-.175,0,z-.175,x+.175,.6,z+.175,26);
   d(x-.175,.6,z-.175,x+.175,.675,z+.175,28);
   d(x-.175,.675,z-.125,x+.175,bearing-.125,z+.125,35)[8]=.045;
   for(const u of [-.175,.125])d(x+u,.675,z-.1375,x+u+.05,bearing-.125,z+.1375,54)[8]=.085;
   d(x-.175,bearing-.125,z-.1625,x+.175,bearing-.05,z+.1625,11)[8]=.15;
   fit(s,f,d,'wall',bayAt(x),'Market • sliding head jamb');
   continue;
  }
  d(x-.175,0,z-.175,x+.175,.1,z+.175,11);
  d(x-.175,bearing-.1,z-.175,x+.175,bearing,z+.175,11);
  for(const u of [-.1375,.1125])d(x-.1375,.1,z+u,x+.1375,bearing-.1,z+u+.025,11);
  d(x-.0125,.1,z-.1125,x+.0125,bearing-.1,z+.1125,11);
  // Riveted stiffeners and a striped enamel shoe leave the 193.75 cm²
  // throat exposed. The sign side takes the larger reaction. Losing a
  // back bearing doubles its partner's load, exhausting the reserve.
  for(const [y,h,m] of [[.1,.6,35],[.6,.6875,23],[.6875,.75,35]])
   d(x-.15,y,z-.15,x+.15,h,z+.15,m)[8]=.045;
  for(const y of [.75,bearing-.4875]){
   d(x-.1375,y,z-.1125,x+.1375,y+.0375,z+.1125,11);
   for(const u of [-.1125,.075])for(const v of [-.1625,.1375])
    d(x+u,y,z+v,x+u+.0375,y+.0375,z+v+.025,54);
  }
  s.add('post',merge(stock(d.take())),f,0,{bay:bayAt(x),strength:z===front?44e6:28.7e6,tag:'Market perimeter steel column'});
 }
 for(let i=0;i<3;i++){
  const l=grid[i]-(i===0?.2:0),r=grid[i+1]+(i===2?.2:0),cx=(grid[i]+grid[i+1])/2;
  d(l,-.15,-3.2,r,-.025,14.2,5);
  // Terrazzo with flush green and ivory bands across the cross aisles.
  let z=-3.2;
  for(const [stop,m] of [[-1.5,45],[-1.4,35],[-1.15,34],[3.05,45],[3.2,35],[3.45,34],
   [7.5,45],[7.625,35],[8.25,34],[8.375,35],[12,45],[12.125,35],[14.2,34]]){
   d(l,-.025,z,r,0,stop,m);z=stop;
  }
  d.send(s,'slab',f,0,i,{tag:'Market • terrazzo on grade'});
  for(const z of [front,rear]){
   d(l,bearing,z-.2,r,bearing+.125,z+.2,11)[8]=.145;
   d(l,bearing+.125,z-.05,r,deck-.0625,z+.05,11)[8]=.072;
   d(l,deck-.0625,z-.2,r,deck,z+.2,11)[8]=.15;
   // Pair the web stiffeners with the ends of the Warren trusses.
   for(const x of [cx-2.375,cx+2.375]){
    const a=z===front?z+.05:z-.2;
    d(x-.025,bearing+.125,a,x+.025,deck-.0625,a+.15,11)[8]=.31;
   }
  }
  for(const x of [cx-2.375,cx+2.375]){
   for(const y of [bearing,deck-.125])d(x-.1125,y,-2.8,x+.1125,y+.125,13.8,11)[8]=.15;
   for(const z of [-2.8,13.675])d(x-.1,bearing+.125,z,x+.1,deck-.125,z+.125,11)[8]=.17;
  }
  d(l,deck,-3.2,r,deck+.025,14.2,11)[8]=.064;
  // The concrete topping ends over the outermost truss. Folded zinc
  // pans span the lighter eaves between the truss and brick return.
  const left=i===0?cx-2.375:l,right=i===2?cx+2.375:r;
  d(left,deck+.025,-3.2,right,deck+.1,14.2,6);
  if(i!==1)d(i===0?l:right,deck+.025,-3.2,i===0?left:r,deck+.1,14.2,36)[8]=.052;
  d(l,deck+.1,-3.2,r,roof,14.2,43)[8]=.2;
  const slab=d.send(s,'slab',f,1,i,{tag:'Market • 17 m steel truss and roof deck'});
  slab.girder=.55;
  // Each diagonal has its own physical courses. The same slateProfile
  // loft as the awnings keeps the web straight up to an actual cut.
  for(const x of [cx-2.375,cx+2.375]){
   const p=pitchedRoof({s,f},floor);
   for(let j=0;j<12;j++){
    const z=-2.6+1.35*j;
    const a=[x-.05,z,x+.05,z+.15],b=[x-.05,z+1.2,x+.05,z+1.35];
    p.band(bearing+.125,deck-.125,12,j%2?b:a,j%2?a:b,11,.13);
   }
   p.send('beam',1,i,'Market • Warren truss web');
   for(const z of [.15,5.6,10.925]){
    d(x-.15,bearing-.1,z-1.25,x+.15,bearing,z+1.25,54);
    for(const u of [-.1125,.0375])d(x+u,bearing-.1375,z-1.175,x+u+.075,bearing-.1,z+1.175,50);
    fit(s,f,d,'fixture',i,'Market • twin fluorescent strip',1);
   }
  }
  for(const z of [-3.2,14.05]){
   d(l,roof,z,r,roof+.35,z+.15,36)[8]=.028;
   d(l,roof+.35,z-.025,r,roof+.4,z+.175,54)[8]=.12;
  }
  if(i!==1){
   const x=i?14.3:-14.45;
   d(x,roof,-3.05,x+.15,roof+.35,14.05,36)[8]=.028;
   d(x-.025,roof+.35,-3.025,x+.175,roof+.4,14.025,54)[8]=.12;
  }
  for(let j=0;j<7;j++){
   const x=cx+(j-3)*1.25;
   d(x-.025,roof,-3.05,x+.025,roof+.0375,14.05,36)[8]=.09;
  }
  fit(s,f,d,'roof',i,'Market • parapet, seams and zinc coping',1);
  cooling(s,f,cx,i===1?8.75:3.5,i);
 }
}

function cooling(s,f,x,z,bay){
 const d=at(f,x,z,0,roof+.0375),vents=[];
 for(const u of [-1.1,.925])d(u,-.0375,-.925,u+.175,.2125,.925,11)[8]=.16;
 d(-1.525,.2125,-1.025,1.525,.325,1.025,11)[8]=.085;
 d(-1.475,.325,-.975,1.475,1.45,.975,36)[8]=.023;
 d(-1.525,1.45,-1.025,1.525,1.525,1.025,54)[8]=.08;
 for(const side of [0,2]){
  const v=at(f,x,z,side,roof+.0375);
  v(-1.35,.4,.975,1.375,1.35,1,56);
  for(let j=0;j<9;j++)v(-1.325,.45+j*.1,1,.6,.4875+j*.1,1.075,54);
  v(.725,.4,1,1.375,1.375,1.0125,54);
  v(.85,1.075,1.0125,1.15,1.2,1.025,23);
  vents.push(...gauges(v.take(),'fixture'));
 }
 for(const u of [-.725,.725]){
  cylinder(d,u,1.525,0,.6125,.0625,29,16);
  cylinder(d,u,1.5875,0,.6125,.075,54,16,.5625);
  cylinder(d,u,1.5875,0,.15,.05,36,8);
  for(let j=-4;j<=4;j++){
   const w=Math.sqrt(.55*.55-(j*.125)**2);
   d(u+j*.125-.0125,1.6375,-w,u+j*.125+.0125,1.6625,w,54);
  }
 }
 const unit=gauges(d.take(),'prop').concat(vents);
 s.add('prop',merge(stock(unit)),f,1,{bay,tag:'Market rooftop HVAC • twin fans'});
}

function light(s,f,d,l,r,bay,shade){
 d(l,0,-.1375,r,.275,.1375,26);
 d(l,.275,-.1625,r,.35,.1625,28);
 for(const y of [.35,2.825,3.775])d(l,y,-.075,r,y+.075,.075,54);
 const n=Math.ceil((r-l)/2.15);
 for(let i=0;i<=n;i++){
  const x=l+.0375+(r-l-.075)*i/n;
  d(x-.0375,.425,-.0625,x+.0375,3.775,.0625,11);
 }
 d(l,.425,-.0125,r,2.825,.0125,10);
 d(l,2.9,-.0125,r,3.775,.0125,47);
 fit(s,f,d,'sash',bay,'Plaza plate glass and tinted transom');
 if(shade){
  venetianBlinds(d,l+.0625,.45,r-.0625,2.825,-.075,.075,{lift:shade,tilt:.45},41,46);
  fit(s,f,d,'trim',bay,'Shop window • Venetian blind');
 }
}

function storefront(s,f){
 const d=at(f,0,front,2);
 // Local X on this elevation reads left-to-right from the street.
 for(const k of sides){
  const bay=k<0?2:0;
  const window=(a,b,shade)=>light(s,f,d,k<0?-b:a,k<0?-a:b,bay,shade);
  window(4.925,9.375,0);
  window(9.525,11.425,.76);window(13.225,14.075,.52);
  const u=k*12.325;
  for(const x of [u-.9,u+.825])d(x,0,-.125,x+.075,2.825,.125,54);
  d(u-.9,2.825,-.125,u+.9,2.925,.125,11);
  d(u-.9,2.925,-.0125,u+.9,3.775,.0125,47);
  d(u-.9,3.775,-.075,u+.9,3.85,.075,54);
  fit(s,f,d,'sash',bay,'Open strip shop entrance');
  d(k*9.45-.075,0,-.15,k*9.45+.075,3.85,.15,7);
  fit(s,f,d,'wall',bay,'Strip shop • brick jamb');
  // Fixed sidelight and the retracted leaf occupy different tracks.
  const a=k<0?-4.575:1.7,b=k<0?-1.7:4.575;
  for(const x of [a,b-.075])d(x,0,-.075,x+.075,2.8,.075,54);
  d(a,0,-.075,b,.2125,.075,11);
  d(a,.2125,-.0125,b,2.8,.0125,10);
  fit(s,f,d,'sash',1,'Market • fixed entrance sidelight');
  const x=k<0?-3.4:1.7;
  for(const u of [x,x+1.625])d(u,.025,.075,u+.075,2.8,.175,54);
  for(const y of [.025,1,2.7])d(x,y,.075,x+1.7,y+.1,.175,y===1?35:54);
  d(x,.025,.1125,x+1.7,2.8,.1375,10);
  for(let j=0;j<3;j++){
   const v=k*(2.125+j*.1375);
   d(v-.0375,1.025,.175,v+.0375,1.075,.1875,23);
  }
  fit(s,f,d,'sash',1,'Market • open sliding glass door');
 }
 d(-4.575,2.8,-.125,4.575,2.975,.2125,11);
 d(-4.575,2.975,-.0125,4.575,3.775,.0125,47);
 for(const x of [-1.7375,1.6625])d(x,2.975,-.075,x+.075,3.775,.075,54);
 d(-4.575,3.775,-.075,4.575,3.85,.075,54);
 d(-.225,2.75,.2125,.225,2.9375,.275,56);
 d(-.1,2.7875,.275,.1,2.825,.2875,53);
 fit(s,f,d,'sash',1,'Market • automatic door track and sensor');
 d(-1.65,0,-1.425,1.65,.025,-.2,35)[8]=.05;
 for(const y of [-1.35,-.3])d(-1.55,.025,y,1.55,.0375,y+.0375,39);
 fit(s,f,d,'furniture',1,'Market entry mat');
 for(let i=0;i<3;i++){
  d(grid[i]+.175,3.85,-.125,grid[i+1]-.175,bearing,.1375,27);
  fit(s,f,d,'wall',2-i,'Storefront lintel',1);
 }
 fascia(s,f);
}

// Red apple channel letters sit proud of the green enamel. Break the
// sign box between words so the three sections can go with their bays.
function fascia(s,f){
 const d=at(f,0,front,2);
 for(const [x,l,r,word] of [[-5.2,-9.45,-2.75,'SWEET'],[0,-2.75,2.75,'HOLLOW'],[5.275,2.75,9.45,'MARKET']]){
  const bay=bayAt(-x);
  d(l,3.85,.2,r,5.9,.45,35)[8]=.023;
  d(l,3.85,.1375,r,4.1,.2,11);
  d(l,5.9,.225,r,5.975,.5375,54);
  for(const y of [4.025,5.65])d(l,y,.45,r,y+.0625,.5,23);
  d(l,3.6875,.175,r,3.85,1.425,35)[8]=.04;
  d(l,3.6875,1.425,r,3.825,1.475,32)[8]=.08;
  for(let i=0;i<3;i++){
   const u=l+(i+.5)*(r-l)/3;
   d(u-.5125,3.65,.65,u+.5125,3.6875,.875,18);
  }
  const title=raised(d,word,x,4.4,.45,.9,.095);
  if(bay!==1){
   const u=Math.sign(x)*8.45;
   for(const [y,w] of [[0,.275],[.1375,.4125],[.275,.5],[.4125,.55],[.55,.55],[.6875,.4875],[.825,.3625]])
    d(u-w,4.2875+y,.45,u+w,4.425+y,.575,32)[8]=.14;
   d(u-.0375,5.25,.45,u+.0375,5.4875,.55,55);
   d(u+.0375,5.325,.45,u+.3125,5.4375,.5625,23);
   d(u+.225,5.4375,.45,u+.4125,5.525,.5625,23);
   d(u-.3875,4.8875,.575,u-.2875,5.0375,.5875,39);
  }
  const sign=fit(s,f,d,'trim',bay,'SWEET HOLLOW MARKET • '+word,1);
  mountTitle(s,sign,2,title);
 }
 for(const k of sides){
  const x=k*11.95,bay=bayAt(x),word=k>0?'PIZZA':'FLOWERS',m=k>0?38:60;
  const p=at(f,x,front,2);
  p(-2.5,3.85,.2,2.5,5.6,.425,k>0?32:33)[8]=.025;
  p(-2.5,3.85,.1375,2.5,4.1,.2,11);
  for(const y of [4.1,5.475])p(-2.5,y,.425,2.5,y+.075,.4875,41);
  const title=raised(p,word,0,4.5,.425,.625,.13);
  const sign=fit(s,f,p,'trim',bay,word+' • strip shop fascia',1);
  mountTitle(s,sign,2,title);
  const fly=pitchedRoof({s,f},floor);
  for(let j=0;j<13;j++){
   const a=-2.4375+j*.375,b=a+.375,cloth=j%2?39:m;
   fly.band(3.125,3.85,12,[x+a,-4.65,x+b,-4.45],[x+a,-3.4,x+b,-3.2],cloth,.046);
   p(a,2.9,1.45,b,3.125,1.65,cloth)[8]=.055;
   p(a+.05,2.8375,1.45,b-.05,2.9,1.65,cloth)[8]=.055;
  }
  fly.send('awning',1,bay,word+' • striped sloping awning');
  p(-2.4375,3.075,1.3875,2.4375,3.125,1.45,54);
  fit(s,f,p,'awning',bay,word+' • scalloped valance',1);
 }
}

function shell(s,f){
 // Clerestories bring daylight deep into the sales floor. The brick
 // returns stop at the steel posts and the roof skirt rides the deck.
 for(const k of sides){
  const d=at(f,k*14.25,5.5,k>0?1:3),bay=k>0?2:0;
  for(let j=0;j<4;j++){
   const a=-8.325+j*4.1625,b=a+4.1625,glass=k>0?j<2:j>1;
   const top=glass?2.625:bearing;
   d(a,0,-.1,b,.4,.1375,26);
   d(a,.4,-.125,b,.5,.175,28);
   d(a,.5,-.1,b,top,.1375,7);
   d(a,0,-.1375,b,top,-.1,12);
   if(glass){
    for(const x of [a,b-.225])d(x,top,-.1375,x+.225,3.9,.1375,7);
    d(a,3.9,-.1375,b,bearing,.1375,7);
    d(a+.225,top,-.125,b-.225,top+.1,.2,28);
   }
   fit(s,f,d,'wall',bay,'Market • brick return');
   if(glass){
    for(const x of [a+.225,(a+b)/2-.0375,b-.3])d(x,2.725,-.075,x+.075,3.9,.075,11);
    for(const y of [2.725,3.825])d(a+.225,y,-.075,b-.225,y+.075,.075,54);
    d(a+.225,2.8,-.0125,b-.225,3.825,.0125,10);
    fit(s,f,d,'sash',bay,'Market high window');
   }
  }
  // A hollow stucco skirt wraps the steel between flanges.
  d(-8.3,bearing,-.1,8.3,bearing+.125,.1375,27)[8]=.095;
  d(-8.45,bearing+.125,-.1,8.45,deck-.0625,.1375,27)[8]=.095;
  d(-8.3,deck-.0625,-.1,8.3,deck,.1375,27)[8]=.095;
  d(-8.45,deck-.225,.1375,8.45,deck-.1,.175,35);
  fit(s,f,d,'wall',bay,'Market • side parapet skirt',1);
  const p=at(f);
  const a=k<0?-14.1125:9.375,b=k<0?-9.375:14.1125;
  p(a,0,2.5,b,4.3,2.65,49);
  p(k*9.45-.075,0,-2.85,k*9.45+.075,4.3,2.5,49);
  p(a,0,2.65,b,.2,2.7,35);
  fit(s,f,p,'wall',bay,'Strip shop • partition');
 }
 const back=at(f,0,rear);
 for(const [a,b] of [[-14.075,-4.925],[-4.575,-2.25],[2.25,4.575],[4.925,14.075]]){
  const bay=bayAt((a+b)/2);
  back(a,0,-.1125,b,.45,.1375,26);
  back(a,.45,-.1125,b,.55,.175,28);
  back(a,.55,-.1125,b,bearing,.1375,7);
  back(a,0,-.15,b,bearing,-.1125,12);
  fit(s,f,back,'wall',bay,'Receiving • brick wall');
 }
 back(-2.25,3.7,-.15,2.25,bearing,.1375,25);
 for(const x of [-2.25,2.1])back(x,.6,-.15,x+.15,3.7,.175,11);
 for(let j=0;j<5;j++)back(-2.1,3.2+j*.1,0,2.1,3.3+j*.1,.0875,j%2?54:36);
 back(-2.1,3.15,-.025,2.1,3.2,.1125,37);
 back(-1.85,3.7375,.1375,1.85,4.275,.2,33);
 letters(back,'RECEIVING',0,3.825,.2,.05,41);
 fit(s,f,back,'wall',1,'Receiving • open roll-up door');
 for(let i=0;i<3;i++){
  const l=i===0?-14.45:grid[i],r=i===2?14.45:grid[i+1];
  for(const z of [front,rear]){
   const a=z===front?z-.2:z+.05;
   back(l,bearing+.125,a-rear,r,deck-.0625,a-rear+.15,27)[8]=.095;
   fit(s,f,back,'wall',i,'Market • header cladding',1);
  }
 }
}

// Four banks of double-sided shelving bound five numbered shopping
// aisles. The break between runs gives a second cross aisle at z = 8.
function groceries(s,f){
 const d=at(f);
 for(let i=0;i<3;i++){
  d(Math.max(-12,grid[i]),4.2125,4,Math.min(12,grid[i+1]),bearing,4.0875,54);
  fit(s,f,d,'fixture',i,'Aisle sign rail',1);
 }
 const labels=['PRODUCE','CEREAL','CANS','PASTA','DAIRY'];
 for(let i=0;i<5;i++){
  const x=(i-2)*4.75,p=at(f,x,4.05,2);
  for(const a of [-.975,.95])p(a,3.4625,-.0125,a+.025,4.2125,.0125,11);
  p(-1.375,2.675,-.05,1.375,3.4625,.05,35)[8]=.04;
  for(const y of [2.65,3.4625])p(-1.3875,y,-.0625,1.3875,y+.025,.0625,54)[8]=.09;
  p(-1.35,2.7,.05,-.6875,3.4375,.075,32);
  letters(p,String(5-i),-1.0125,2.8,.075,.075,41);
  const title=raised(p,labels[i],.3375,2.95,.05,.25,.12);
  const back=(a,b,c,A,B,C,m)=>p(-A,b,-C,-a,B,-c,m);
  back(-1.35,2.7,.05,-.6875,3.4375,.075,32);
  letters(back,String(5-i),-1.0125,2.8,.075,.075,41);
  letters(back,labels[i],.3375,2.925,.05,.0375,41);
  const sign=fit(s,f,p,'trim',bayAt(x),'Aisle '+(5-i)+' • '+labels[i],1);
  mountTitle(s,sign,2,title);
 }
 for(let i=0;i<4;i++)for(const z of [5.85,10.1])gondola(s,f,(i-1.5)*4.75,z,i);
 for(const z of [5.85,10.1])produce(s,f,z);
 for(const z of [5.4,8.175,10.95])dairy(s,f,z);
 departments(s,f);
}

// One sleeve, one span. The fitted round surface only survives while
// that exact sleeve remains intact, including on a detached shelf.
function tin(d,forms,x,y,z,m,jar){
 const band=(b,h,r,paint)=>{
  tube(d,forms,x,y+b,z,r,h,0,false,paint);
  forms[forms.length-1].stock[0][8]=paint===54?.045:.085;
 };
 if(jar){
  band(0,.075,.1,35);
  band(.075,.1625,.1,m===35?39:m);
  band(.2375,.0625,.075,55);
 }else{
  band(0,.15,.1,m);
  band(.15,.075,.1,m===41?32:41);
  band(.225,.025,.1,54);
 }
}

function gondola(s,f,x,z,index){
 const d=at(f,x,z,1),tins=index===1||index===2,forms=[];
 d(-1.25,0,-.4625,1.25,.1625,.4625,29)[8]=.035;
 d(-1.225,.1625,-.025,1.225,2.05,.025,41);
 for(const a of [-1.25,1.2])d(a,.1625,-.4625,a+.05,2.05,.4625,54)[8]=.045;
 d(-1.25,2.05,-.475,1.25,2.125,.475,35)[8]=.04;
 const brands=[32,23,33,35,38,31,41];
 // Specials face the registers. Keep the second run clear at both
 // ends for the cross aisle and the approach to the receiving steps.
 if(z<8){
  const frontFace=(a,b,c,A,B,C,m)=>d(1.25+c,b,-A,1.25+C,B,-a,m);
  frontFace(-.425,1.2875,0,.425,1.9625,.025,32)[8]=.065;
  letters(frontFace,'SALE',0,1.6375,.025,.025,39,1,.0125);
  letters(frontFace,['79','99','49','89'][index],0,1.325,.025,.0375,23,1,.0125);
  for(const y of [.2,.675]){
   frontFace(-.4625,y,0,.4625,y+.0625,.3125,35)[8]=.07;
   for(let j=0;j<4;j++){
    const u=-.4125+j*.2125;
    frontFace(u,y+.0625,.0625,u+.1875,y+.4125,.25,brands[(index+j)%6])[8]=.04;
    frontFace(u+.025,y+.175,.25,u+.1625,y+.2875,.2625,57);
   }
  }
 }
 for(let level=0;level<4;level++){
  const y=.2125+.4625*level;
  d(-1.2,y-.05,-.5,1.2,y,.5,41);
  for(const k of sides){
   const lip=k>0?.5:-.525;
   d(-1.2,y-.075,lip,1.2,y,lip+.025,35);
   for(let j=0;j<4;j++){
    const u=-1+j*.6;
    d(u,y-.0625,lip+(k>0?.025:-.0125),u+.2,y-.0125,lip+(k>0?.0375:0),j===2?23:57);
   }
   // Open cartons are pushed back against the spine. Merchandise is
   // blocked by brand with the odd last facing still deep on its shelf.
   const n=tins?9:8;
   for(const u of [-1.175,.025]){
    const m=brands[(index+level+(u<0?1:4))%7];
    const h=y+(tins?.15:.275);
    d(u,y,k>0?.0375:-.2,u+1.15,h,k>0?.2:-.0375,m)[8]=.026;
    d(u,h,k>0?.0375:-.2,u+1.15,h+.025,k>0?.2:-.0375,57)[8]=.12;
   }
   for(let j=0;j<n;j++){
    const a=-1.2+(j+.5)*2.4/n;
    const m=brands[(index+level*2+(j>>1)+(k>0?1:0)+(z>8?2:0))%brands.length];
    if((3*j+level*5+index*7+k+(z>8?3:0))%19===0)continue;
    if(tins){
     const v=k*(j%4===level?.325:.375);
     tin(d,forms,a,y,v,m,(level+index)%3===0);
    }else{
     const h=y+.35+.025*((level+(j>>1)+index)%3);
     const face=(l,b,v,r,t,V,paint)=>d(a+l,b,k>0?v:-V,a+r,t,k>0?V:-v,paint);
     face(-.125,y,.25,.125,h,.4625,m)[8]=.025;
     face(-.125,h,.25,.125,h+.0125,.4625,57);
     if(index===0){
      face(-.1,h-.1375,.4625,.1,h-.075,.475,m===41?32:57);
      face(-.0625,y+.05,.4625,.0625,y+.1625,.475,23);
     }else{
      face(-.075,y+.05,.4625,.075,h-.1125,.475,63);
      face(-.125,h-.1,.4625,.125,h-.05,.475,m===41?35:41);
     }
    }
   }
  }
 }
 const shelf=fit(s,f,d,'furniture',bayAt(x),tins?'Canned goods • steel shelving':index?'Pasta and boxed goods':'Cereal • stocked shelving');
 if(forms.length)mountTitle(s,shelf,1,[],forms);
}

function produce(s,f,z){
 const d=at(f,-11.925,z,1);
 for(const x of [-1.275,1.175])for(const u of [-.55,.45])d(x,0,u,x+.1,.8,u+.1,40);
 d(-1.325,.175,-.575,1.325,.2375,.575,8);
 d(-1.375,.8,-.65,1.375,.875,.65,9);
 for(const u of [-.65,.5875])d(-1.375,.875,u,1.375,1.025,u+.0625,8);
 for(let j=0;j<4;j++){
  const a=-1.35+j*.9;
  d(a-.025,.875,-.5875,a+.025,1.0875,.5875,9);
 }
 for(let j=0;j<3;j++){
  const x=(j-1)*.9,m=[32,31,23][z>8?2-j:j];
  pile(d,x,.875,.4625,m,j===1?23:38,77+j+Math.round(z*80),1);
  d(x-.15,.8875,.65,x+.15,.9875,.6625,57);
  d(x-.1875,.875,-.4625,x+.1875,1.3625,-.425,40);
  d(x-.325,1.25,-.425,x+.325,1.525,-.375,35);
  letters(d,['99','79','49'][j],x,1.3,-.375,.025,39,1,.0125);
 }
 const table=fit(s,f,d,'furniture',0,'Produce table • orchard fruit');
 registerFruit(s,table);
}

function carton(d,x,y,z,m){
 d(x-.1,y,z-.1,x+.1,y+.275,z+.1,57);
 d(x-.1,y+.1125,z+.1,x+.1,y+.2,z+.1125,m)[8]=.04;
 d(x-.0625,y+.0625,z+.1,x+.05,y+.075,z+.1125,33);
 d(x-.1,y+.275,z-.075,x+.1,y+.325,z+.075,41);
 d(x-.1,y+.325,z-.025,x+.1,y+.3625,z+.025,m)[8]=.06;
 d(x+.025,y+.325,z+.025,x+.075,y+.35,z+.075,34)[8]=.15;
}

function dairy(s,f,z){
 const d=at(f,13.55,z,3),forms=[],label=z<7?'MILK':z<10?'BUTTER':'CHEESE';
 d(-1.375,0,-.55,1.375,.275,.55,33)[8]=.032;
 // Compressor grille and a separate thermostatic display below the
 // glass. Keeping these on the plinth leaves both doors unobstructed.
 for(let j=0;j<3;j++)d(-1.275,.05+j*.0625,.55,.775,.0875+j*.0625,.575,29)[8]=.05;
 d(.8625,.05,.55,1.275,.225,.575,56);
 letters(d,'37',1.025,.0875,.575,.0125,53,1,.0125);
 d(1.1875,.15,.575,1.225,.1875,.5875,53);
 d(-1.375,.275,-.55,1.375,2.3,-.4625,34)[8]=.074;
 for(const u of [-1.375,1.3])d(u,.275,-.4625,u+.075,2.3,.55,54)[8]=.072;
 d(-1.375,2.3,-.55,1.375,2.725,.55,33)[8]=.021;
 d(-1.325,2.3,.55,1.325,2.3375,.575,50);
 const title=raised(d,label,0,2.3875,.55,.2625,.16);
 for(let j=0;j<4;j++){
  const y=.325+j*.4875;
  d(-1.3,y-.05,-.4625,1.3,y,.4,54)[8]=.075;
  d(-1.3,y-.05,.4,1.3,y,.425,50);
  for(const u of [-1.1,-.45,.2,.85])d(u,y-.0375,.425,u+.25,y+.025,.45,u===.2?23:57);
  for(let i=0;i<8;i++){
   const u=(i-3.5)*.3125,m=[33,35,32,23][(j+(i>>1))%4];
   if(label==='MILK'){
    carton(d,u,y,(i+2*j)%7?.225:-.025,m);
   }else if(label==='BUTTER'){
    // Stacks of foil-wrapped bricks, sold down at one end.
    const n=2+(i+j)%2;
    for(let k=0;k<n;k++){
     const h=y+k*.1;
     d(u-.1375,h,-.075,u+.1375,h+.1,.3125,k%2?39:57)[8]=.38;
     d(u-.0625,h,.3125,u+.0625,h+.1,.325,m)[8]=.04;
    }
   }else{
    const wax=(i+j)%3?31:32;
    for(let k=0;k<1+(i+j)%2;k++){
     const h=y+k*.1625;
     tube(d,forms,u,h,.2,.1375,.125,0,false,wax);
     tube(d,forms,u,h+.125,.2,.1375,.0375,0,false,39);
    }
   }
  }
 }
 for(const k of sides){
  const a=k<0?-1.3:0;
  for(const x of [a,a+1.2375])d(x,.275,.45,x+.0625,2.3,.55,54);
  for(const y of [.275,2.25])d(a+.0625,y,.4625,a+1.2375,y+.05,.5375,29);
  d(a+.0625,.325,.5,a+1.2375,2.25,.525,10);
  // Mount each pull on the centre stile so it stays behind if the
  // glazing breaks. The grip stands clear of the pane.
  const u=k*.1375;
  for(const h of [.85,1.475])d(Math.min(u,0),h,.55,Math.max(u,0),h+.05,.6375,54);
  tube(d,forms,u,.825,.675,.0375,.7375,0,false,11);
 }
 const unit=fit(s,f,d,'furniture',2,'Refrigerated dairy case');
 mountTitle(s,unit,3,title,forms);
}

function departments(s,f){
 // The two rear walls are landmarks when looking down an aisle. One
 // carries the farm mural, the other a bank of sliding-lid freezers.
 for(const k of sides){
  const d=at(f,k*9.5,13.85,2),bay=bayAt(k*9.5),m=k<0?35:33;
  d(-4.55,2.55,0,4.55,3.625,.05,m)[8]=.035;
  for(const y of [2.6,3.5])d(-4.55,y,.05,4.55,y+.05,.0625,k<0?23:50);
  letters(d,k<0?'SWEET HOLLOW':'FROZEN FOODS',0,2.8,.05,.075,41,1,.0375);
  fit(s,f,d,'trim',bay,'Market • department wall sign');
  if(k<0){
   // Barn, silo, brass sun and white rail fence in shallow relief.
   d(-4.55,.075,0,4.55,.525,.025,35)[8]=.03;
   d(-1.025,.525,0,1.025,1.6125,.025,38);
   for(let j=0;j<7;j++){
    const w=1.125-j*.15,h=1.6125+j*.1125;
    d(-w,h,0,w,h+.1125,.025,38);
    for(const u of [-w,w-.15])d(u,h,.025,u+.15,h+.1125,.0375,41);
   }
   d(-.45,.525,.025,.45,1.4125,.0375,41);
   for(const a of [-.3875,.025])d(a,.525,.0375,a+.3625,1.35,.05,40);
   d(-1.95,.525,0,-1.3,1.95,.025,36)[8]=.04;
   d(-1.8875,1.95,0,-1.3625,2.0875,.025,32)[8]=.06;
   for(let j=-4;j<=4;j++){
    const w=Math.sqrt(21-j*j)*.0875,y=1.825+j*.0875;
    d(2.65-w,y,0,2.65+w,y+.0875,.025,23);
   }
   for(const hand of sides){
    const a=hand<0?-4.55:1.025;
    for(const y of [.675,.95])d(a,y,.025,a+3.525,y+.0875,.05,41);
    for(let j=0;j<5;j++)d(a+.1+j*.8125,.375,.05,a+.2+j*.8125,1.1375,.075,41);
   }
   fit(s,f,d,'trim',bay,'Sweet Hollow • farm mural');
   continue;
  }
  for(const x of [-2.7,0,2.7]){
   d(x-1.3,0,0,x+1.3,.7,.8625,33)[8]=.024;
   d(x-1.3,.7,0,x+1.3,.775,.875,54)[8]=.07;
   for(let j=0;j<8;j++){
    const u=x-1.1875+j*.3;
    d(u,.775,.1,u+.2625,.9125,.75,[32,57,39,35][j%4])[8]=.04;
   }
   for(const a of [x-1.3,x-.0375,x+1.225])d(a,.775,0,a+.075,1,.875,34)[8]=.09;
   for(const v of [0,.8])d(x-1.3,.775,v,x+1.3,1,v+.075,34)[8]=.09;
   d(x-1.225,.9625,.075,x+1.225,1,.8,10);
   for(const a of [x-.2,x+.1375])d(a,1,.275,a+.0625,1.05,.575,54);
   for(let j=0;j<4;j++)d(x+.65,.2+j*.075,.8625,x+1.2,.2375+j*.075,.875,29)[8]=.08;
   fit(s,f,d,'furniture',bay,'Frozen food • sliding glass chest');
  }
 }
}

function checkout(s,f,x,number){
 const d=at(f,x,.5375),forms=[];
 // Recessed black belt, nose roller, alloy guides and glass scanner.
 d(-.475,0,-1.35,.475,.125,1.35,29)[8]=.046;
 d(-.45,.125,-1.325,.45,.8625,1.325,35)[8]=.019;
 d(-.525,.8625,-1.4,.525,.925,1.4,54)[8]=.065;
 d(-.425,.925,-.25,.425,.975,1.2875,37)[8]=.2;
 d(-.425,.925,1.2875,.425,.975,1.375,36);
 for(const a of [-.525,.425])d(a,.925,-1.4,a+.1,1.025,1.4,11)[8]=.085;
 d(-.3875,.925,-.825,.15,.95,-.275,56);
 d(-.35,.95,-.775,.1125,.9625,-.325,47);
 d(-.325,.9625,-.575,.1,.975,-.55,52);
 d(.15,.925,-.875,.425,1.2,-.3375,54)[8]=.095;
 d(.2375,1.2,-.6875,.3125,1.45,-.6125,11);
 d(-.0125,1.45,-.7,.5625,1.825,-.6,56)[8]=.055;
 d(.025,1.4875,-.7125,.525,1.7875,-.7,33);
 d(.025,1.4875,-.6,.525,1.7875,-.5875,29);
 // A till tape on the clerk's LCD, and the actual dollars and cents
 // on the customer side. The last lane is waiting for its first sale.
 const total=['649','429','899','000'][number-1];
 letters(d,total[0],.125,1.55,-.5875,.025,53,1,.0125);
 d(.2125,1.55,-.5875,.2375,1.575,-.575,53);
 letters(d,total.slice(1),.4,1.55,-.5875,.025,53,1,.0125);
 for(let j=0;j<3;j++){
  const h=1.5625+.0625*j;
  d(.325,h,-.725,.4875,h+.025,-.7125,57);
  d(.0625,h,-.725,.1375,h+.025,-.7125,j?62:53);
 }
 for(let j=0;j<4;j++)d(.175+j*.0625,1.2,-.5,.2125+j*.0625,1.225,-.375,j===3?32:56);
 // PIN terminal, receipt slot and a short paper tail at the scanner.
 d(-.5125,1.025,-.5125,-.45,1.1625,-.4375,54);
 d(-.575,1.1625,-.6375,-.375,1.2125,-.3125,56)[8]=.12;
 d(-.55,1.2125,-.6125,-.4,1.225,-.5,62);
 for(let j=0;j<3;j++){
  const a=-.55+j*.05;
  d(a,1.2125,-.475,a+.0375,1.225,-.4,54);
  d(a,1.2125,-.375,a+.0375,1.225,-.3375,[32,23,53][j]);
 }
 d(.1625,1.2,-.825,.3875,1.2125,-.775,29);
 d(.1875,1.2125,-.8125,.3625,1.35,-.8,57);
 for(const y of [1.25,1.3])d(.2125,y,-.825,.3375,y+.0125,-.8125,46);
 // A divider across the belt and a different order at each lane.
 d(-.375,.975,1.05,.375,1.025,1.1125,32)[8]=.09;
 d(-.2,1.025,1.05,.2,1.0375,1.1125,41);
 if(number<4){
  carton(d,-.15,.975,.075,number===1?33:32);
  tin(d,forms,.175,.975,.175,number===2?23:32,number===3);
  if(number!==2){
   d(-.3,.975,.4375,.0625,1.125,.8375,number===1?35:31)[8]=.036;
   d(-.2375,1.125,.4875,0,1.1375,.7875,57);
   for(const u of [-.2,-.1625,-.1375,-.0875])d(u,1.1375,.5125,u+.0125,1.15,.6125,56);
  }
  // Folded kraft bag in the well beyond the scanner, open at the top.
  for(const a of [-.2875,.0875])d(a,.925,-1.3375,a+.025,1.3375,-.9375,63)[8]=.014;
  for(const v of [-1.3375,-.9625]){
   d(-.2625,.925,v,.0875,1.3375,v+.025,63)[8]=.014;
   for(const a of [-.2,0])d(a,1.3375,v,a+.025,1.45,v+.025,57);
   d(-.2,1.45,v,.025,1.475,v+.025,57);
  }
  d(-.1875,1.0625,-1.35,.0125,1.2125,-1.3375,35);
 }
 d(-.475,1.025,-1.2375,-.4125,2.25,-1.175,54);
 d(-.75,2.25,-1.325,-.1375,2.875,-1.0875,32)[8]=.054;
 d(-.7625,2.875,-1.3375,-.125,2.925,-1.075,number===4?52:53);
 const face=(a,y,z,b,h,t,m)=>d(-.4375-b,y,-1.325-t,-.4375-a,h,-1.325-z,m);
 letters(face,String(number),0,2.35,0,.0625,50);
 letters(d,String(number),-.4375,2.35,-1.0875,.0625,50);
 const lane=fit(s,f,d,'furniture',bayAt(x),'Checkout '+number+' • conveyor, scanner and register');
 if(forms.length)mountTitle(s,lane,0,[],forms);
}

function shops(s,f){
 // The pizza shop and florist each have their own street door. Leave a
 // passage beside the counters, all the way to the back of each shop.
 const d=at(f,11.15,.65,2);
 d(-1.35,0,-.45,1.35,.1,.45,29)[8]=.065;
 d(-1.3,.1,-.425,1.3,.875,.425,38);
 for(let j=0;j<2;j++)for(let i=0;i<16;i++)
  d(-1.3+i*.1625,.35+j*.1625,.425,-1.1375+i*.1625,.5125+j*.1625,.45,(i+j)%2?34:32);
 d(-1.375,.875,-.4875,1.375,.95,.4875,54)[8]=.07;
 d(-1.35,.95,.425,1.35,1.45,.45,10);
 for(const x of [-1.35,1.3])d(x,.95,-.425,x+.05,1.45,.425,54);
 d(-1.35,1.45,-.425,1.35,1.5125,.45,32)[8]=.065;
 d(-1.25,1.4125,.325,1.25,1.45,.4,18);
 for(const x of [-.85,0,.85]){
  cylinder(d,x,.95,0,.3875,.025,29,12);
  cylinder(d,x,.975,0,.3625,.0625,9,12);
  cylinder(d,x,1.0375,0,.3125,.025,23,10);
  for(const [u,v] of [[.2,.05],[-.2,-.05],[0,.175],[.05,-.2],[-.15,.125]])
   cylinder(d,x+u,1.0625,v,.05,.025,x===0?35:32,6);
 }
 fit(s,f,d,'furniture',2,'Pizza • heated glass display and pies');
 const ovens=at(f,11.825,2.125,2);
 ovens(-1.55,0,-.375,1.55,1.95,.375,54)[8]=.027;
 for(const y of [.5,1.225]){
  ovens(-1.45,y,.375,1.45,y+.6125,.4125,29)[8]=.12;
  ovens(-1.375,y+.05,.4125,1.15,y+.35,.4375,47);
  ovens(-1.35,y+.4375,.4125,1.15,y+.5,.5125,54);
  ovens(1.25,y+.2625,.4125,1.3625,y+.375,.45,52);
 }
 fit(s,f,ovens,'furniture',2,'Pizza • stacked deck ovens');
 const flowers=at(f,-11.35,.7,2);
 for(const x of [-1.35,1.25])for(const z of [-.45,.35])flowers(x,0,z,x+.1,.75,z+.1,40);
 flowers(-1.45,.75,-.5,1.45,.8125,.5,9);
 for(let j=0;j<5;j++){
  const a=(j-2)*.55;
  cylinder(flowers,a,.8125,0,.2125,.3875,36,8);
  cylinder(flowers,a,1.2,0,.2375,.05,54,8);
  for(const k of [-1,0,1]){
   const x=a+k*.15,z=k===0?-.05:.1125,h=1.6125+.075*((k+j+1)%3);
   flowers(x-.025,1.25,z-.025,x+.025,h,z+.025,35);
   flowers(x-.075,h-.1625,z-.05,x+.075,h-.0625,z+.05,58);
   const m=[38,39,23,32,39][j];
   flowers(x-.1125,h,z-.05,x+.1125,h+.1125,z+.05,m);
   flowers(x-.05,h-.05,z-.075,x+.05,h+.1625,z+.075,m);
   flowers(x-.0375,h+.0125,z+.075,x+.0375,h+.1,z+.1,31);
  }
 }
 fit(s,f,flowers,'furniture',0,'Florist • cut flowers in zinc pails');
 for(const x of [-13.675,-10.025]){
  const p=at(f,x,-1.9375);
  cylinder(p,0,0,0,.325,.55,7,10);
  cylinder(p,0,.55,0,.3625,.1,25,10);
  p(-.0625,.65,-.0625,.0625,1.5,.0625,15);
  for(const [y,r,m] of [[.8,.325,42],[1.0125,.4,14],[1.3,.35,58],[1.55,.2125,14]])
   p(-r,y,-r,r,y+.3,r,m);
  fit(s,f,p,'prop',0,'Florist • potted topiary');
 }
}

function pallet(s,f,x,z,y,load){
 const d=at(f,x,z,0,y);
 for(const a of [-.55,-.0625,.425])d(a,0,-.6,a+.125,.1375,.6,8);
 for(let j=0;j<6;j++){
  const a=-.6+j*.2125;
  d(-.65,.1375,a,.65,.1875,a+.1375,9);
 }
 if(load)for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const a=-.575+i*.5875,b=-.5+j*.5125;
  d(a,.1875,b,a+.5625,.6875,b+.4875,9)[8]=.12;
  d(a+.2375,.6875,b,a+.325,.7,b+.4875,57);
  d(a+.0875,.3875,b+.4875,a+.3,.525,b+.5,57);
 }
 fit(s,f,d,'furniture',bayAt(x),load?'Receiving • pallet of cartons':'Receiving • wooden pallet');
}

// Cylinders lie crosswise on the truck and in the exchange cradle.
// Draw the liquid first. stock() cuts the pressure shell around it and
// the engine's usual material-17 reaction handles the delayed explosion.
function bottle(s,f,x,z,y){
 const d=at(f,x,z,0,y);
 const across=(a,b,c,A,B,C,m)=>{d(b,a,c,B,A,C,m)[8]=.041;};
 d(-.325,-.0875,-.0875,.325,.0875,.0875,17);
 // A wraparound warning stripe, rolled ends and a recessed brass tap.
 // The white stencil is inlaid so it follows the smoothed shell.
 d(-.175,-.0875,.15,.175,.1,.2,32)[8]=.06;
 letters(d,'LP',0,-.075,.2,.025,39,1,.025);
 for(const [a,b,r,m] of [[-.45,-.4,.15,36],[-.4,-.3,.1875,34],[-.3,-.225,.1875,32],
  [-.225,.225,.1875,34],[.225,.3,.1875,32],[.3,.4,.1875,34],[.4,.45,.15,36],[.45,.55,.05,55]]){
  cylinder(across,0,a,0,r,b-a,m,10);
 }
 d(.5,.05,-.0875,.5375,.0875,.0875,32)[8]=.08;
 for(const u of [-.125,.0875])d(.45,u,-.05,.575,u+.0375,.05,36)[8]=.06;
 d(.575,-.125,-.05,.6,.125,.05,36)[8]=.06;
 const tank=fit(s,f,d,'prop',bayAt(x),'Forklift propane tank • LP');
 tank.stock=true;tank.surface=.025;
}

function forklift(s,f){
 // Park on the apron beside the exchange rack. The lowered forks
 // slide between the stringers and underneath the first loaded pallet.
 const x=-6.825,z=17.125,d=at(f,x,z,0,-.0875),wheels=[];
 pallet(s,f,x,z-2,-.0875,true);
 // Fit each tyre and rim separately to the actual round collision
 // chords. A broken wheel loses its own finish without unseating a hub.
 function wheel(a,b,v,r,m){
  const rows=[];
  cylinder((l,y,w,L,Y,W,paint)=>{
   const row=d(y,l,w,Y,L,W,paint);
   row[8]=m===37?.52:.15;rows.push(row);
  },.3375,a,v,r,b-a,m,12);
  wheels.push({stock:rows,x:f.x+x+b,y:floor-.0875+.3375,z:f.z+z+v,r,h:b-a,lean:0,horizontal:true,m});
 }
 for(const k of sides){
  const u=k*.3;
  d(u-.075,.0625,-2.45,u+.075,.125,-1.05,11);
  d(u-.075,.125,-1.225,u+.075,1.075,-1.05,11);
  d(u-.075,.3,-1.05,u+.075,2.65,-.9,11);
  d(u-.0375,.4,-.9,u+.0375,2.35,-.8375,54);
  for(const v of [-.65,.725]){
   const a=k<0?-.7125:.475;
   wheel(a,a+.2375,v,.3375,37);
   wheel(k<0?-.7375:.7125,k<0?-.7125:.7375,v,.1875,31);
   wheel(k<0?-.7625:.7375,k<0?-.7375:.7625,v,.0875,29);
  }
  for(const v of [-.8,.55])d(k*.5-.05,.8125,v,k*.5+.05,2.225,v+.0875,11);
  d(k*.5-.1,2.075,-.875,k*.5+.1,2.225,-.8,29);
  d(k*.5-.075,2.1,-.9,k*.5+.075,2.2,-.875,18);
  d(k*.3-.075,.875,1.1125,k*.3+.075,.975,1.15,52);
  // A recessed tread between the wheel arches and a two-sided fleet ID.
  const side=(l,b,v,r,t,V,m)=>k<0?d(-V,b,l,-v,t,r,m):d(v,b,-r,V,t,-l,m);
  side(-.275,.3625,.55,.275,.7375,.575,29)[8]=.09;
  side(-.2875,.3375,.55,.2875,.3875,.725,54)[8]=.15;
  for(let i=-2;i<=2;i++)side(i*.1-.025,.3875,.575,i*.1+.025,.4,.7125,37);
  const centre=-k*.7125;
  side(centre-.175,.825,.55,centre+.175,1.0625,.575,56)[8]=.08;
  letters(side,'07',centre,.8625,.575,.025,23,1,.0125);
 }
 // The load backrest sits between the boxes and the hydraulic mast.
 for(const y of [.3625,1.2875])d(-.575,y,-1.275,.575,y+.0625,-1.225,11);
 for(let i=-2;i<=2;i++)d(i*.275-.025,.425,-1.275,i*.275+.025,1.2875,-1.225,11);
 for(const y of [.275,.95,2.475])d(-.55,y,-1.05,.55,y+.1125,-.9,11);
 cylinder(d,0,.3875,-.975,.075,.5625,29,8);
 cylinder(d,0,1.0625,-.975,.05,1.4125,54,8);
 // Wrap the counterweight around the rear wheels under the LP saddles.
 d(-.55,.2625,-.9,.55,.8125,.4625,31)[8]=.28;
 for(const [v,V,w] of [[.4625,.9,.55],[.9,.975,.5375],[.975,1.0375,.5125],[1.0375,1.0875,.4625],[1.0875,1.1125,.4]]){
  d(-w,.2625,v,w,.8125,V,31)[8]=.28;
  d(-w,.8125,v,w,1.1125,V,31)[8]=.22;
 }
 for(let i=0;i<4;i++)d(-.2625,.45+i*.075,1.1125,.2625,.4875+i*.075,1.1375,29)[8]=.08;
 d(-.475,.3,1.1125,.475,.4,1.175,37);
 d(-.55,.8125,-.8,.55,.875,.4625,56)[8]=.1;
 d(-.35,.875,.025,.35,1.075,.375,37);
 d(-.35,1.075,.3,.35,1.5875,.4,37);
 d(-.075,.875,-.55,.075,1.3125,-.425,11);
 cylinder(d,0,1.3125,-.4875,.2,.0625,29,10,.15);
 d(-.05,1.3125,-.6875,.05,1.375,-.2875,29);
 // Open slatted overhead guard, beacon and paired lift controls.
 for(const u of [-.625,.45])d(u,2.225,-.9125,u+.175,2.3375,.8,31)[8]=.15;
 for(let i=0;i<6;i++){
  const v=-.9125+i*.3125;
  d(-.45,2.2375,v,.45,2.325,v+.15,i===0||i===5?31:11)[8]=.12;
 }
 for(const u of [.2875,.375]){
  d(u,.875,-.4,u+.0375,1.25,-.3625,54);
  d(u-.0125,1.25,-.4125,u+.05,1.325,-.35,37);
 }
 cylinder(d,.4,2.325,.525,.125,.0125,29,8);
 cylinder(d,.4,2.3375,.525,.1,.1,23,8);
 cylinder(d,.4,2.4375,.525,.1,.0375,18,8);
 cylinder(d,.4,2.475,.525,.0875,.025,23,8);
 for(const x of [-.425,.25])d(x,1.1125,.675,x+.175,1.2,.95,11)[8]=.11;
 const truck=fit(s,f,d,'prop',bayAt(x),'Receiving • yellow forklift');
 mountTitle(s,truck,3,[],wheels);
 bottle(s,f,x,z+.8,-.0875+1.3875);
}

function receiving(s,f){
 const d=at(f);
 // Four steps from the store and five from the truck apron. No lip
 // in the open shutter and a clear run between the bumpers and stock.
 for(let i=0;i<4;i++){
  const z=12.425+i*.375,h=(i+1)*.15;
  d(-2.25,0,z,2.25,h,i===3?14.2:z+.375,5);
  d(-2.05,h,z,2.05,h+.0125,z+.05,23);
 }
 fit(s,f,d,'stair',1,'Receiving • inside steps');
 d(-5.5,-.0875,14.2,5.5,.6,17.5,5);
 for(const k of sides){
  for(const x of [2.25,4.85])d(k*x-.1625,-.025,17.5,k*x+.1625,.55,17.675,37);
  const x=k<0?-5.5:1.625;
  d(x,.6,17.325,x+3.875,.6125,17.5,23);
 }
 fit(s,f,d,'slab',1,'Receiving • loading dock');
 for(let i=0;i<4;i++){
  const h=.6-(i+1)*.1375,z=17.5+i*.375;
  d(-1.625,-.0875,z,1.625,h,z+.375,5);
  d(-1.625,h,z+.325,1.625,h+.0125,z+.375,23);
 }
 fit(s,f,d,'stair',1,'Receiving • apron steps');
 for(const [x,z,n] of [[3,15.15,2],[4.55,15.15,1],[3.775,16.6,1],[-2.6,15.2,2]]){
  for(let i=0;i<n;i++)pallet(s,f,x,z,.6+i*.1875,i===n-1&&n===1);
 }
 // Shielded lamps mark the dock from the yard. The warning plaque
 // immediately above the cradles is visible over the stacked pallets.
 for(const k of sides){
  const x=k*3.475;
  d(x-.375,3.125,14.1375,x+.375,3.45,14.3625,11);
  d(x-.3125,3.05,14.175,x+.3125,3.25,14.425,18);
  fit(s,f,d,'fixture',1,'Loading dock • wall pack');
 }
 d(-4.5,2.0125,14.1375,-2.425,2.75,14.1875,32)[8]=.055;
 letters(d,'PROPANE',-3.4625,2.225,14.1875,.0375,41,1,.025);
 fit(s,f,d,'trim',1,'Receiving • propane warning');
 // Two spare bottles in open saddles next to the west jamb.
 for(const z of [14.575,16.85]){
  for(const x of [-5,-4.375])d(x,.6,z-.15,x+.125,.825,z+.15,11)[8]=.16;
  d(-5.1,.825,z-.1375,-4.15,.875,z+.1375,23);
  for(const v of [z-.1875,z+.1375])d(-5.1,.825,v,-4.15,.925,v+.05,29)[8]=.08;
  fit(s,f,d,'furniture',1,'Receiving • LP cradle');
  bottle(s,f,-4.625,z,1.0625);
 }
 forklift(s,f);
}

export function supermarket(s,ox=-26,oz=58){
 const f=s.frame('Sweet Hollow Market & Strip Plaza');
 f.x=cell(ox)*S;f.z=cell(oz)*S;f.fitted=true;
 plaza(s,f);structure(s,f);storefront(s,f);shell(s,f);
 groceries(s,f);
 for(const [i,x] of [7.125,3.5,-3.5,-7.125].entries())checkout(s,f,x,i+1);
 shops(s,f);receiving(s,f);
 return f;
}
