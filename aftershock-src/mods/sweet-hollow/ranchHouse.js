// Sweet Hollow • the Levittown split between a bedroom wing and a family room.
// One finished floor, 150 mm above the district paving. The front door, the
// opening in the garden glass and the path to the street share a sightline.
import {pen,stock,gauges,sash,cylinder,letters} from '../../solid/kit.js';
import {box,cell,mass,merge,properties,subtract,S} from '../../solid/runs.js';
import {
 coffeeMaker,toaster,coffeeCup,fruitBowl,backsplash,teaTowel,fridgeNotes,
 coastalPrint,shoreStudy,fireLog,pillow,library,houseplant,coffeeTable,
 closet,bedRug,mirror,toiletries,towelBar
} from './interiorDetails.js';
import {venetianBlinds} from '../../solid/windowKit.js';
import {cistern} from '../../solid/reservoir.js';

const floor=.3,ceiling=2.7;
const grid=[-11.4,-7.4,-3.3,.65,4.3,7.9,11.4];
const at=(f,x=0,z=0,side=0)=>pen(f.x+x,floor,f.z+z,side);

// Trim profiles before packing a part. Give the intersecting profiles their
// original gauges, even where a mitre leaves only a thin return.
function fit(s,d,kind,f,tag,bay=-1,seat=0,against=[]){
 return s.add(kind,merge(stock(gauges(d.take(),kind),against)),f,seat,{bay,tag});
}
// Keep the solver's full contact profiles on hollow appliances and padded
// furniture. Scale only the occupied fractions, as on the city's bell cart.
function furnish(s,d,f,bay,tag,kg,trim=false){
 const parts=gauges(d.take(),'furniture');
 const runs=trim?merge(stock(parts)):parts;
 let solid=0;
 for(const a of runs)solid+=mass(a);
 const ratio=Math.min(1,kg/solid);
 for(const a of runs)a[8]=(a[8]??1)*ratio;
 return s.add('furniture',runs,f,0,{bay,tag});
}
function paving(s,d,tag){
 return d.send(s,'road',null,0,-1,{pinned:true,tag});
}

function structure(s,f){
 const d=at(f);
 // The continuous sill sits on grade. Fit a different finish in the garage,
 // utility room, bath and kitchen without doubling the slab at a threshold.
 d(-11.5,-.15,-6.2,11.5,-.05,6.2,6);
 d(-11.5,-.05,-6.2,-7.4,0,6.2,9);
 d(-7.4,-.05,-6.2,-3.3,0,.95,9);
 d(-7.4,-.05,.95,-3.3,0,6.2,45);
 d(-3.3,-.05,-6.2,4.3,0,6.2,9);
 d(4.3,-.05,-6.2,11.5,0,.8,5);
 d(4.3,-.05,.8,11.5,0,6.2,45);
 paving(s,d,'Ranch • terrazzo and oak floors');

 // Keep every bearing inside the envelope. Clear-span timber trusses leave
 // the breakfast bar and the cross hall entirely free of intermediate piers.
 for(let i=0;i<grid.length;i++){
  const x=grid[i];
  for(const z of [-6.1,6.1]){
   d(x-.1,0,z-.1,x+.1,ceiling,z+.1,7);
   d.send(s,'post',f,0,Math.min(i,5),{tag:'Brick bearing',strength:1.45e6});
  }
  if(!i)continue;
  const a=i===1?-11.5:grid[i-1],b=i===6?11.5:x;
  d(a,ceiling,-6.2,b,2.7375,6.2,12);
  d(a,2.7375,-6.2,b,2.85,6.2,8)[8]=.22;
  d.send(s,'slab',f,1,i-1,{tag:'Truss and plaster ceiling'});
 }
}

function hipRoof(s,f){
 const d=at(f);
 // Exposed redwood soffits with a white fascia, dark drip edge and continuous
 // gutters. Downpipes run on the brick corner returns, outside the sashes.
 for(const side of [0,2,1,3]){
  const end=side%2,half=end?6.2:12.4;
  const e=at(f,side===1?11.5:side===3?-11.5:0,side===0?6.2:side===2?-6.2:0,side);
  e(-half,2.7,0,half,2.85,.9,8)[8]=.23;
  const l=end?7.1:12.475;
  e(-l,2.65,.9,l,2.9375,.975,41);
  e(-l,2.9,.975,l,2.95,1.025,43);
  e(-l,2.725,.975,l,2.8125,1.1,36);
  if(!end)for(const u of [-11.35,11.35]){
   e(u-.05,2.625,0,u+.05,2.65,1.1,36);
   e(u-.05,2.65,.9875,u+.05,2.725,1.1,36);
   e(u-.05,-.075,0,u+.05,2.625,.1,36)[8]=.065;
   e(u-.05,-.125,0,u+.05,-.075,.29,36);
  }
  e.send(s,'trim',f,1,end?side===1?5:0:2,{tag:'Redwood eave and gutter'});
 }

 // Four interlocking slopes, one shingle course per 20 cm. Only the roof
 // skin is solid. The chimney takes its own opening through the north pitch.
 d(-3.2,2.85,-4.35,-2.625,5.05,-2.9,7);
 d(-3.275,5.05,-4.425,-2.55,5.15,-2.825,28);
 for(const z of [-4.02,-3.28]){
  d(-3.06,5.15,z-.18,-2.76,5.37,z+.18,26);
  d(-3.12,5.37,z-.24,-2.7,5.425,z+.24,43);
 }
 const flue=d.send(s,'trim',f,1,2,{tag:'Twin chimney pots'});
 for(const side of [0,2,1,3]){
  const end=side%2;
  if(end){
   const e=at(f,0,0,side);
   for(let i=0;i<35;i++){
    const w=7.1-i*.2-.2,v=12.4-i*.2,y=2.85+i*.05;
    e(-w,y,v-.2,w,y+.1,v,43)[8]=.29;
   }
   e.send(s,'roof',f,1,side===1?5:0,{tag:'Slate hip'});
  }else{
   // Split the 24.8 m long hip slopes into 3 structural sections so roof dead
   // load distributes evenly across all 6 bays and wings can collapse independently.
   const cuts=side===0?[[-12.4,-3.3,0],[-3.3,4.3,2],[4.3,12.4,5]]:[[-12.4,-4.3,5],[-4.3,3.3,2],[3.3,12.4,0]];
   for(const [lo,hi,bay] of cuts){
    const e=at(f,0,0,side);
    for(let i=0;i<35;i++){
     const w=12.4-i*.2,v=7.1-i*.2,y=2.85+i*.05;
     const a=Math.max(-w,lo),b=Math.min(w,hi);
     if(b>a)e(a,y,v-.2,b,y+.1,v,43)[8]=.29;
    }
    if(side===2&&bay===2)fit(s,e,'roof',f,'North hip',2,1,flue.peek());
    else e.send(s,'roof',f,1,bay,{tag:side===2?'North hip':'Slate hip'});
   }
  }
 }
 d(-5.4,4.6,-.1,5.4,4.7,.1,43);
 d(-5.45,4.7,-.125,5.45,4.7375,.125,36);
 d.send(s,'roof',f,1,2,{tag:'Folded ridge cap'});
}

// Local +Z points outdoors. Draw the casing, apron, stool and two ladder
// tapes behind the sash. Each Venetian slat stands clear of the glass.
function windowBay(s,f,d,bay,w,width,low,lift,tilt,wood=false){
 const h=ceiling,a=-width/2,b=-a,l=-w/2,r=-l,top=2.375;
 const face=wood?8:7,lining=wood?low>1.45:bay<2;
 function panel(u,y,v,Y){
  if(lining)d(u,y,-.2,v,Y,-.1625,12);
  d(u,y,lining?-.1625:-.2,v,Y,0,face);
 }
 panel(l,0,a,h);panel(b,0,r,h);panel(a,0,b,low);
 d(l+.0375,0,-.225,r-.0375,.1125,-.2,41);
 panel(a,top,b,h);
 if(wood){
  for(let j=0;j<13;j++){
   const y=j*.2+.075,t=Math.min(h,y+.175);
   if(t<=low||y>=top)d(l,y,0,r,t,.0375,9);
   else for(const [u,v] of [[l,a],[b,r]])d(u,y,0,v,t,.0375,9);
  }
 }
 // The window surround covers the joint between masonry and shiplap.
 d(a-.0875,low-.1125,0,b+.0875,low,.1375,28);
 d(a-.0875,top,0,b+.0875,top+.1,.075,41);
 d(a-.05,low-.05,-.275,b+.05,low,-.2,41);
 d(l+.0375,h-.075,-.2375,r-.0375,h,-.2,41);
 const wall=fit(s,d,'wall',f,wood?'Cedar clapboard':'Brick veneer',bay);
 const picture=width>3;
 // Fixed central lite flanked by two narrow, separately glazed casements.
 const bars=picture?[a,a+.65,b-.7125,b-.0625]:[a,-.025,b-.0625];
 d(a,low,-.175,b,low+.0625,-.05,41);
 d(a,top-.0625,-.175,b,top,-.05,41);
 for(let i=0;i<bars.length;i++){
  const x=bars[i];
  d(x,low+.0625,-.175,x+.0625,top-.0625,-.05,41);
  if(i===0)continue;
  const u=bars[i-1]+.0625;
  d(u,low+.0625,-.1125,x,top-.0625,-.0875,low>1.45?47:10);
  if(picture&&i!==2)d(u,1.1,-.1375,x,1.15,-.05,41);
 }
 sash(s,d,f,0,bay,wall).tag=picture?'Picture window':'Casement';
 // Square-edged casing over the plaster, a fine walnut reveal and a
 // shallow apron below the stool. Nothing is painted over the glass.
 for(const u of [a-.075,b-.025]){
  d(u,low,-.2375,u+.1,top,-.2,41);
  const v=u+(u<0?.075:0);
  d(v,low,-.25,v+.025,top,-.2375,40);
 }
 d(a-.075,top,-.2375,b+.075,top+.0875,-.2,41);
 d(a-.1,top+.0875,-.2625,b+.1,top+.1125,-.2,wood?9:40);
 d(a,low-.125,-.225,b,low-.05,-.2,41);
 venetianBlinds(d,a+.025,low+.0625,b-.025,top,-.175,.075,{lift,tilt},41,39);
 d.send(s,'trim',f,0,bay,{tag:picture?'Picture window casing and Venetian blind':'Casement casing and Venetian blind'});
}

function envelope(s,f){
 // The table follows the structural bays west to east on each long wall.
 // Width, stool, lift, slat tilt, cedar. Filter the street view more
 // than the patio. The bath has the steepest, lowest privacy setting.
 const front=[[2.625,.975,.46,-.52,true],[2.625,.975,.31,.64],[3.375,.5625,.56,.32]];
 const rear=[[2.7,.875,.5,.4],[2.025,1.625,.14,-.78,true],[2.95,.8,.81,0],null,
             [1.45,1.125,.69,-.38],[2,.975,.64,.29]];
 for(let i=0;i<6;i++){
  const x=(grid[i]+grid[i+1])*.5,w=grid[i+1]-grid[i]-.2;
  if(front[i])windowBay(s,f,at(f,x,-6.2,2),i,w,...front[i]);
  if(rear[i])windowBay(s,f,at(f,x,6.2),i,w,...rear[i]);
 }
 for(const [z,w,...spec] of [[-3.5,5,2,.975,.67,.33],[0,2,1.2,1.1,.72,0,true],[3.5,5,2.15,1,.59,-.47]]){
  windowBay(s,f,at(f,-11.5,z,3),0,w,...spec);
 }
 windowBay(s,f,at(f,11.5,-2.6,1),5,6.8,2.95,1.65,.54,.46);
 windowBay(s,f,at(f,11.5,3.4,1),5,5.2,1.95,1.15,.6,-.56,true);
}

function porch(s,f){
 const d=at(f);
 d(.75,-.15,-8.5,4.2,0,-6.2,28);
 d(1.775,0,-7.175,3.225,.025,-6.375,48);
 paving(s,d,'Sheltered front stoop');
 // A full-height reeded sidelight on the latch side of the open door.
 d(.75,0,-6.2,1.075,ceiling,-6,8);
 d(1.575,0,-6.2,1.65,ceiling,-6,40);
 d(3.45,0,-6.2,4.2,ceiling,-6,8);
 d(1.075,2.425,-6.2,1.575,ceiling,-6,8);
 d(1.65,2.425,-6.2,3.45,ceiling,-6,8);
 for(let j=0;j<12;j++){
  const y=.0625+.2*j;
  d(3.45,y,-6.25,4.2,y+.175,-6.2,9);
  d(.75,y,-6.25,1.075,y+.175,-6.2,9);
 }
 d(1.65,2.3375,-6.25,3.45,2.425,-5.975,40);
 for(const x of [1.65,3.4])d(x,0,-6.25,x+.05,2.3375,-5.975,40);
 d(3.64,1.42,-6.325,3.88,1.89,-6.25,29);
 d(3.675,1.49,-6.4,3.845,1.825,-6.325,18);
 d(3.56,.95,-6.2875,3.63,1.1,-6.25,55);
 d.send(s,'wall',f,0,3,{tag:'Walnut entry jamb'});
 for(const y of [0,2.35])d(1.075,y,-6.175,1.575,y+.075,-6.025,40);
 for(let i=0;i<4;i++){
  const x=1.075+.125*i;
  d(x,.075,-6.125,x+.1,2.35,-6.1,10);
  d(x+.1,.075,-6.15,x+.125,2.35,-6.0625,55);
 }
 sash(s,d,f,0,3).tag='Reeded sidelight';
 for(const x of [1.0125,1.575])d(x,0,-6,x+.0625,2.425,-5.9625,40);
 for(const y of [0,2.35])d(1.075,y,-6.025,1.575,y+.075,-5.9375,40);
 venetianBlinds(d,1.075,.075,1.575,2.35,-6.025,-.075,{lift:.32,tilt:-.49});
 d.send(s,'trim',f,0,3,{tag:'Walnut sidelight casing and Venetian blind'});
 // Teal slab turned against the jamb, with three offset lites and brass pull.
 for(let i=0;i<3;i++){
  const y=1.2375+i*.3125;
  d(3.3,y,-5.95,3.375,y+.1625,-5.1,10);
 }
 d(3.3,.025,-6,3.375,2.3375,-4.875,35);
 for(const z of [-5.125,-4.975])d(3.225,.975,z,3.3,1.025,z+.0375,55);
 d(3.1875,.975,-5.125,3.225,1.025,-4.9375,55);
 fit(s,d,'wall',f,'Open door with brass lever',3);
 // Short integral privacy slats on the three door lites. Each sits in
 // its own bronze stop so there is no loose cord swinging into the entry.
 for(let i=0;i<3;i++){
  const y=1.2375+i*.3125;
  for(const z of [-5.975,-5.1])d(3.2625,y-.025,z,3.3,y+.1875,z+.025,55);
  for(const v of [y-.025,y+.1625])d(3.2625,v,-5.95,3.3,v+.025,-5.1,55);
  for(let j=0;j<(i===2?1:2);j++){
   const v=y+.1125-.05*j;
   d(3.2625,v,-5.95,3.275,v+.0125,-5.1,41)[8]=.14;
   d(3.275,v,-5.95,3.3,v+.025,-5.1,41)[8]=.07;
  }
 }
 d.send(s,'trim',f,0,3,{tag:'Bronze door lite casings and short Venetian blinds'});

 for(const x of [1.025,3.925]){
  d(x-.1375,0,-8.225,x+.1375,.375,-7.95,7);
  for(const a of [x-.1125,x+.0375])d(a,.375,-8.125,a+.075,2.4125,-8.05,29);
 }
 d(.675,2.4125,-8.25,4.275,2.5625,-8,40);
 d(.675,2.5625,-8.45,4.275,2.65,-6.25,8);
 d(.625,2.65,-8.5125,4.325,2.7,-7.3,36);
 d(.625,2.5625,-8.5125,4.325,2.65,-8.45,41);
 d(2.3,2.5125,-7.45,2.75,2.5625,-7.1,18);
 d.send(s,'awning',f,0,3,{tag:'Paired steel porch columns'});
 // A short slatted windscreen returns from the planter end of the porch.
 for(const y of [.175,2.275])d(.9625,y,-7.95,1.075,y+.1,-6.25,40);
 for(let j=0;j<7;j++){
  const z=-7.825+.2375*j;
  d(.975,.275,z,1.0625,2.275,z+.0875,9);
 }
 d.send(s,'trim',f,0,3,{tag:'Entry windscreen'});
 const number=at(f,7.9,-6.2,2);
 number(-.2,1.3625,0,.2,1.75,.05,40);
 letters(number,'26',0,1.4625,.05,.025,41,2,.025);
 number.send(s,'trim',f,0,4,{tag:'House number'});
 number(-.1125,1.8375,0,.1125,1.925,.15,29);
 number(-.075,1.8125,.0625,.075,1.8375,.125,18);
 number.send(s,'fixture',f,0,4,{tag:'Porch number light'});
}

function garageDoors(s,f){
 const d=at(f);
 for(const [i,a,b] of [[4,4.4,7.8],[5,8,11.3]]){
  const l=a+.1875,r=b-.1875;
  for(const [x,X] of [[a,l],[r,b]])d(x,0,-6.2,X,2.45,-6,7);
  d(a,2.45,-6.2,b,ceiling,-6,7);
  d(l,2.375,-6.2375,r,2.45,-5.975,41);
  for(const x of [l,r-.0625]){
   d(x,0,-6.2375,x+.0625,2.375,-5.975,41);
   d(x,2.3625,-5.975,x+.0625,2.475,-3.525,36);
   d(x,2.475,-3.575,x+.0625,ceiling,-3.525,11);
  }
  // Overhead sectional doors with galvanized tracks and suspended motors.
  d(l+.0625,2.4125,-5.975,r-.0625,2.4875,-3.575,41);
  for(let j=0;j<4;j++){
   const z=-5.975+j*.6;
   d(l+.0625,2.3875,z,r-.0625,2.4125,z+.05,36);
  }
  d((l+r)*.5-.04,2.4875,-5.9,(l+r)*.5+.04,2.55,-2.55,11);
  d((l+r)*.5-.175,2.45,-2.55,(l+r)*.5+.175,ceiling,-2.1,35);
  d.send(s,'wall',f,0,i,{tag:'Raised sectional garage door'});
 }
}

function gardenGlass(s,f){
 const d=at(f),a=.75,b=3.625;
 d(b,0,6,4.2,ceiling,6.2,7);
 d(a,2.45,6,b,ceiling,6.2,8);
 d.send(s,'wall',f,0,3,{tag:'Garden door header'});
 d(a,2.375,6.025,b,2.45,6.1875,54);
 d(a,0,6.05,b,.025,6.15,54);
 for(const [l,r] of [[a,1.45],[3.15,b]]){
  for(const x of [l,r-.05])d(x,.025,6.05,x+.05,2.375,6.15,40);
  d(l+.05,.025,6.0875,r-.05,2.375,6.1125,10);
  const x=l===a?r-.05:l;
  d(x,.825,5.9875,x+.05,1.2,6.05,55);
 }
 sash(s,d,f,0,3).tag='Open garden slider';
 // Walnut returns frame the fixed panels. Tie the two curtains back
 // inside the footprint of the panels, clear of the open track.
 for(const x of [.6875,3.575])d(x,0,5.95,x+.075,2.425,6,40);
 d(.65,2.425,5.825,3.65,2.4875,6,40);
 d(.625,2.4875,5.8,3.675,2.525,6,9);
 for(const x of [.775,3.225]){
  const pleat=(j,y,Y)=>{
   const z=j%2?5.8375:5.875;
   const cloth=d(x+j*.075,y,z,x+(j+1)*.075,Y,z+.0625,39);
   cloth[8]=.063;cloth[10]=7;
  };
  for(let j=0;j<5;j++)pleat(j,.0875,2.425);
  const edge=x<2?5:-1;
  pleat(edge,.0875,.625);pleat(edge,1.35,2.425);
  d(x,.925,5.8125,x+.375,.975,5.8375,60)[8]=.12;
 }
 d.send(s,'trim',f,0,3,{tag:'Walnut slider casing and tied linen curtains'});
}

// A cased opening has no swinging leaf in the circulation space. The
// jambs take 50 mm each out of the rough opening. Both faces get a skirting.
function partition(s,f,returns,x,z,side,length,bay,door=0,width=0){
 const d=at(f,x,z,side),l=door-width/2,r=door+width/2;
 for(const [a,b] of width?[[0,l],[r,length]]:[[0,length]]){
  d(a===r&&width?a+.05:a,0,-.075,b===l&&width?b-.05:b,ceiling,.075,49);
  for(const k of [-.1,.075]){
   d(a+.05,0,k,b-.05,.1125,k+.025,41);
   d(a+.05,2.6375,k,b-.05,ceiling,k+.025,41);
  }
 }
 if(width){
  d(l-.05,2.4,-.075,r+.05,ceiling,.075,49);
  for(const u of [l-.05,r-.05])d(u,0,-.1125,u+.1,2.325,.1125,41);
  d(l-.05,2.325,-.1125,r+.05,2.4,.1125,41);
 }
 const runs=stock(gauges(d.take(),'wall'),returns);
 returns.push(...runs);
 s.add('wall',runs,f,0,{bay,tag:width?'Cased opening':'Plaster partition'});
}

function partitions(s,f){
 // Butt each run of trim against the earlier outside and cross-wall returns.
 const returns=[];
 for(const n of f.nodes)if(n.kind==='wall')for(const a of n.peek()){
  if(a[6]===41)returns.push(a.slice());
 }
 // The short axis of each bedroom is the outside wall. Offset the doors
 // towards the free side of each bed, including the reversed garden room.
 partition(s,f,returns,-3.3,-6,3,12,2,6,2.15);
 for(const z of [-6,1.15])partition(s,f,returns,-7.4,z,3,4.85,1);
 for(const z of [-1.075,1.075]){
  partition(s,f,returns,-11.3,z,0,3.9,0,1.1375,1.7);
  partition(s,f,returns,-7.4,z,0,4.025,1,z<0?2.875:2.05,1.7);
 }
 partition(s,f,returns,4.3,-6,3,6.8,4);
 partition(s,f,returns,4.375,.8,0,6.925,5,5.225,1.85);
 partition(s,f,returns,7.9,.875,3,5.125,5,1.35,1.85);
}

function light(s,f,x,z,bay,strip=false){
 const d=at(f,x,z),u=strip?.7:.225,v=strip?.105:.225;
 d(-u,2.625,-v,u,ceiling,v,strip?54:55);
 d(.025-u,2.575,.025-v,u-.025,2.625,v-.025,strip?50:18);
 d.send(s,'fixture',f,1,bay,{tag:'Flush ceiling light'});
}
function legs(d,a,b,l,r,h,m=40,w=.0625,y=0){
 for(const x of [a,b-w])for(const z of [l,r-w])d(x,y,z,x+w,h,z+w,m);
}
function lamp(d,x,y,z,h=.58,glaze=35){
 const floorLamp=h>1;
 d(x-.125,y,z-.125,x+.125,y+.0375,z+.125,55)[8]=.16;
 if(!floorLamp){
  d(x-.075,y+.0375,z-.075,x+.075,y+.15,z+.075,glaze)[8]=.085;
  d(x-.05,y+.15,z-.05,x+.05,y+.2,z+.05,glaze)[8]=.07;
 }
 d(x-.0125,y+(floorLamp?.0375:.2),z-.0125,x+.0125,y+h-.25,z+.0125,55)[8]=.12;
 for(let i=0;i<4;i++){
  const r=(floorLamp?.2125:.175)-i*.0125,v=y+h-.25+i*.0625;
  const shade=d(x-r,v,z-r,x+r,v+.0625,z+r,18);
  shade[8]=.046;shade[10]=4;
 }
 d(x-.025,y+h,z-.025,x+.025,y+h+.025,z+.025,55)[8]=.12;
 d(x+.1,y+h-.35,z,x+.1125,y+h-.25,z+.0125,55)[8]=.11;
}
function seat(d,x,z,sign,m=35,y=0){
 legs(d,x-.2125,x+.2125,z-.2,z+.2,y+.425,40,.045,y);
 d(x-.2475,y+.425,z-.2375,x+.2475,y+.5,z+.2375,m);
 const b=z+sign*.2075;
 for(const a of [x-.2,x+.15])d(a,y+.5,b-.025,a+.05,y+.77,b+.025,40);
 d(x-.24,y+.77,b-.04,x+.24,y+.92,b+.04,8);
}

// A low platform with a striped throw, saddle-stitched cushions, a writing
// table in daylight and a separate three-drawer chest on the return wall.
function bedroom(s,f,x,bay,master,reverse,colour){
 const p=at(f,x,master?6:-6,master?2:0);
 const d=reverse?(a,y,b,A,Y,B,m)=>p(-A,y,b,-a,Y,B,m):p;
 const w=master?1.8:bay?1.3:1.5,b=2.525-w/2,t=b+w;
 legs(d,-.25,1.65,b+.1,t-.1,.175);
 d(-.4,.175,b-.0375,1.725,.3,t+.0375,40);
 d(1.725,.1,b-.1,1.8125,1.0625,t+.1,8);
 d(-.375,.3,b,1.725,.55,t,39);
 d(-.4,.55,b-.025,1.05,.65,t+.025,master?46:39);
 d(-.4,.65,b-.025,.05,.7,t+.025,colour);
 d(-.4,.3125,b-.05,.05,.7,b-.025,colour);
 d(-.4,.3125,t+.025,.05,.7,t+.05,colour);
 for(const a of [-.325,-.225,-.075]){
  d(a,.7,b-.025,a+.0375,.7125,t+.025,39);
  for(const u of [b-.0625,t+.05])d(a,.3125,u,a+.0375,.7,u+.0125,39);
 }
 d(.925,.65,b-.025,1.0875,.6875,t+.025,41);
 for(const u of [b+.075,b+w*.5+.0375])d(1.15,.55,u,1.6,.7125,u+w*.5-.1125,41);
 furnish(s,p,f,bay,master?'Garden suite • king bed':'Platform bed',master?112:87);
 for(const z of master?[b-.4125,t+.4125]:[b-.4125]){
  legs(d,1.15,1.675,z-.24,z+.24,.325,40,.05);
  d(1.1125,.325,z-.275,1.75,.525,z+.275,8);
  d(1.0625,.4125,z-.075,1.1125,.45,z+.075,55);
  lamp(d,1.425,.525,z,.55,colour);
 }
 p.send(s,'furniture',f,0,bay,{tag:'Reading lamp and nightstand'});
 d(.075,0,4.375,1.5625,.15,4.7125,40);
 d(.0125,.15,4.3125,1.625,.85,4.775,40);
 for(let i=0;i<3;i++){
  const y=.175+.225*i;
  d(.0375,y,4.275,1.6,y+.2,4.3125,9);
  for(const a of [.35,1.1])d(a,y+.1,4.225,a+.1875,y+.1375,4.275,55);
 }
 d(-.0125,.85,4.2375,1.65,.9,4.8,8);
 // The hanging bay sits over the dresser. On the reversed plan
 // only the pen turns, keeping the doors on the same clear aisle.
 const inward=(a,y,z,A,Y,Z,m)=>d(.825+a,y,4.8-Z,.825+A,Y,4.8-z,m);
 closet(inward,1.55,colour,.9);
 furnish(s,p,f,bay,'Walnut dresser and sliding closet',118);
 const wall=bay?1.975:1.9125;
 const overBed=(a,y,z,A,Y,Z,m)=>d(wall-Z,y,a,wall-z,Y,A,m);
 shoreStudy(overBed,1.8625,1.275,1.325,.9375,master?3:bay?1:2);
 p.send(s,'trim',f,0,bay,{tag:'Framed print above the bed'});
 bedRug(d,-1.7125,1.45,-.575,4,colour);
 furnish(s,p,f,bay,'Bound bedside rug',6);

 legs(d,-1.5625,-.0625,.1625,.725,.725,40,.05);
 d(-1.6375,.725,.1,.0125,.7875,.8,9);
 d(-1.5,.575,.2375,-.175,.725,.725,8);
 d(-.95,.625,.725,-.725,.65,.775,55);
 d(-.975,.7875,.35,-.625,.8125,.6625,57);
 d(-.975,.8125,.3625,-.825,.825,.6375,colour);
 for(let j=0;j<4;j++){
  const a=-.4375+j*.0625;
  d(a,.7875,.175,a+.0625,1.02+.035*(j%3),.375,[33,63,38,35][j]);
 }
 seat(d,-.9125,1.025,1,colour);
 furnish(s,p,f,bay,'Student desk and chair',55);
 light(s,f,x,master?3.15:-3.15,bay);
}

function bathroom(s,f){
 const d=at(f);
 // A tile upstand, glass splash return and separate shower riser surround
 // an open porcelain tub with a drain at the tap end.
 d(-7.125,0,4.775,-4.25,.1625,5.875,34);
 for(const z of [4.775,5.75])d(-7.125,.1625,z,-4.25,.575,z+.125,34);
 for(const x of [-7.125,-4.375])d(x,.1625,4.9,x+.125,.575,5.75,34);
 d(-6.875,.1625,5.25,-6.7375,.175,5.3875,54);
 d(-7.325,.125,4.5375,-7.2,2.5375,5.975,45);
 d(-7.2,.675,5.175,-7.1125,.825,5.45,54);
 d(-7.15,.825,5.2875,-7.1,2.175,5.3375,54);
 d(-7.15,2.175,5.2875,-6.725,2.225,5.3375,54);
 d(-6.85,2.1125,5.175,-6.6,2.175,5.45,54);
 d(-7.1125,.7,5.2875,-6.85,.75,5.3375,54);
 d(-7.125,.575,4.8,-6.125,2.2,4.8375,10);
 d(-6.125,.575,4.775,-6.0875,2.2,4.8625,54);
 furnish(s,d,f,1,'Garden bath and shower',285,true);
 // Wall-hung medicine chest, recessed basin and a pair of globe sconces.
 const v=at(f,-7.325,2.8,1);
 v(-.875,0,.15,.875,.175,.55,40);
 v(-.975,.175,.0625,.975,.8375,.6375,8);
 for(const x of [-.95,.0125]){
  v(x,.2,.6375,x+.9375,.8125,.675,9);
  v(x+.375,.7,.675,x+.575,.7375,.725,55);
 }
 v(-1,.8375,.0375,1,.9125,.7,28);
 v(-.35,.9125,.225,.35,.9375,.5875,36);
 for(const x of [-.425,.35])v(x,.9125,.225,x+.075,.9875,.5875,34);
 for(const z of [.15,.5875])v(-.425,.9125,z,.425,.9875,z+.075,34);
 v(-.0375,.9125,.075,.0375,1.2,.15,54);
 v(-.0375,1.2,.075,.0375,1.25,.3375,54);
 mirror(v,.6875,1.3,2.15,0,54);
 toiletries(v,.9125,62);
 for(const x of [-.875,.875]){
  v(x-.0625,1.575,0,x+.0625,1.9125,.125,55);
  v(x-.0875,1.6375,.125,x+.0875,1.85,.2375,18)[10]=4;
  for(const y of [1.6,1.85])v(x-.0625,y,.125,x+.0625,y+.0375,.2125,55);
 }
 furnish(s,v,f,1,'Basin and mirrored cabinet',172);
 d(-3.925,0,2.775,-3.4875,.325,3.25,34);
 d(-4.1625,.325,2.725,-3.5625,.4375,3.3,34);
 d(-4.125,.4375,2.7625,-3.6875,.4625,3.2625,41);
 d(-3.6875,.4375,2.7,-3.4625,.9,3.325,34);
 d(-3.725,.9,2.675,-3.425,.95,3.35,34);
 d(-3.65,.95,2.975,-3.55,.975,3.075,54);
 d.send(s,'furniture',f,0,1,{tag:'Water closet'});
 const towels=pen(f.x-3.375,floor+1.3125,f.z+4.7,3);
 towelBar(towels,1.2,62);
 towels.send(s,'trim',f,0,1,{tag:'Turquoise towels and chrome rail'});
 d(-6.0625,0,3.8625,-4.625,.0125,4.6,39);
 for(const x of [-6.175,-4.625])d(x,0,3.8625,x+.1125,.0125,4.6,62);
 furnish(s,d,f,1,'Cotton bath mat',1.7);
 light(s,f,-5.35,3.2,1);
}

function living(s,f){
 const d=at(f),fire=at(f,-3.225,-3.625,1);
 // The chimney breast has a real recess. Refractory brick backs the opening,
 // with a raised stone hearth, log irons and a cantilevered walnut mantel.
 fire(-1.3875,0,.0375,1.3875,.1625,.875,20);
 fire(-1.2,.1625,0,1.2,2.6375,.1375,7);
 for(const u of [-1.2,.8])fire(u,.1625,.1375,u+.4,1.025,.6,7);
 fire(-1.2,1.025,.1375,1.2,2.6375,.6,7);
 fire(-.8,.1625,.1375,.8,1.025,.1625,19);
 fire(-.8,.95,.1625,.8,1.025,.6,29);
 fire(-1.3,1.125,.6,1.3,1.225,.825,40);
 for(const u of [-.5,.4125]){
  fire(u,.1625,.2,u+.0875,.25,.5875,29);
  fire(u,.25,.525,u+.0875,.4125,.5875,29);
 }
 fireLog(fire,0,.25,.2875,1.25,true);
 fireLog(fire,-.05,.25,.4375,1.3);
 fireLog(fire,.025,.375,.3625,1.1);
 fire(-.675,.225,.5875,.675,.2625,.625,29);
 for(let i=-4;i<=4;i++)fire(i*.15-.0125,.2625,.5875,i*.15+.0125,.45,.625,29);
 fire(-.675,.45,.5875,.675,.4875,.625,29);
 fire.send(s,'wall',f,0,2,{tag:'Roman brick fireplace, grate and split logs'});
 // An inset dial with brass batons and a pair of walnut hands.
 for(let i=-4;i<=4;i++){
  const r=Math.sqrt(.36*.36-(.075*i)**2);
  fire(-r,1.875+i*.075-.0375,.6,r,1.875+i*.075+.0375,.6625,39);
 }
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,u=.28*Math.sin(a),y=1.875+.28*Math.cos(a);
  fire(u-.025,y-.025,.6625,u+.025,y+.025,.6875,55);
 }
 fire(-.025,1.85,.6625,.225,1.9,.6875,40);
 fire(-.025,1.9,.6625,.025,2.125,.6875,40);
 fire.send(s,'trim',f,0,2,{tag:'Brass mantel clock'});
 // Two small framed snapshots sit against the brick. A pair of turned
 // pottery vessels at the other end pick up the colours of the room.
 for(const [x,w,h,m] of [[-.975,.2375,.3125,33],[-.6875,.275,.225,63]]){
  fire(x,1.225,.6,x+w,1.225+h,.65,55)[8]=.037;
  fire(x+.025,1.25,.65,x+w-.025,1.2+h,.6625,57);
  fire(x+.0375,1.2625,.6625,x+w-.0375,1.1875+h,.675,m)[8]=.05;
  fire(x+.0625,1.2625,.675,x+.1125,1.35,.6875,39);
  fire(x+.1125,1.2625,.675,x+.1625,1.3375,.6875,40);
  fire(x+.075,1.35,.675,x+.1,1.3875,.6875,9);
  fire(x+.125,1.3375,.675,x+.15,1.375,.6875,39);
 }
 for(const [x,h,m] of [[.825,.2375,35],[1.0625,.1125,63]]){
  cylinder(fire,x,1.225,.7125,.0875,h,m,5);
  cylinder(fire,x,1.225+h,.7125,.05,.075,m,3);
  cylinder(fire,x,1.3+h,.7125,.0625,.025,m,3,.0375);
 }
 fire.send(s,'furniture',f,0,2,{tag:'Mantel photographs and glazed pottery'});

 d(-2.2375,0,-5.175,1.2,.025,-1.35,48);
 for(const x of [-2.125,.975])d(x,.025,-5.075,x+.0875,.0375,-1.45,63);
 for(const z of [-5.075,-1.5375])d(-2.0375,.025,z,.975,.0375,z+.0875,39);
 furnish(s,d,f,2,'Bound wool rug',22);
 // Four loose back cushions and one extended chaise on a recessed plinth.
 d(.275,.025,-4.775,.9375,.225,-1.775,40);
 d(-.7625,.025,-4.775,.275,.225,-4.175,40);
 d(.8,.225,-4.925,1.075,.825,-1.625,46);
 for(let i=0;i<4;i++){
  const z=-4.875+i*.8;
  const front=i?.0875:-.95;
  d(front,.225,z,.8,.4375,z+.7875,39);
  d(front+.025,.4375,z+.0125,.8,.475,z+.775,39);
  d(front-.0125,.3625,z,front,.375,z+.7875,46);
  d(.625,.475,z,.8,.875,z+.7875,39);
  d(.65,.875,z+.025,.8,.9125,z+.7625,39);
  if(i!==1)pillow(d,.625,.475,z+.3875,i===2?.4375:.5,[60,39,63,38][i],i!==2);
 }
 d(-.95,.225,-5.025,.8,.6875,-4.875,46);
 d(.0625,.225,-1.6875,.8,.6875,-1.5375,46);
 furnish(s,d,f,2,'Linen sectional and chaise',126);
 legs(d,-1.425,-.75,-3.625,-2.2875,.3625,40,.05,.025);
 d(-1.5125,.3625,-3.7625,-.6625,.4375,-2.15,9);
 coffeeTable(d,-1.1875,.4375,-3.3125,38,35);
 furnish(s,d,f,2,'Cocktail table and magazines',32);
 lamp(d,.65,0,-5.5,1.675);
 d.send(s,'furniture',f,0,2,{tag:'Brass floor lamp'});

 const books=at(f,4.2,-.4,3);
 library(books,1.5,3);
 furnish(s,books,f,3,'Walnut bookcase and bound volumes',132);
 const c=at(f,4.225,-2.825,3);
 legs(c,-1.325,1.325,.125,.5125,.2,40,.0625);
 c(-1.425,.2,.05,1.425,.7375,.55,40);
 for(const x of [-1.3875,.4625]){
  c(x,.2375,.55,x+.925,.7,.5875,8);
  for(let i=0;i<7;i++)c(x+.0625+i*.125,.25,.5875,x+.1+i*.125,.6875,.6125,9);
 }
 for(let i=0;i<3;i++){
  const y=.2375+i*.1625;
  c(-.4375,y,.55,.4375,y+.15,.5875,9);
  c(-.1,y+.075,.5875,.1,y+.1,.625,55);
 }
 c(-1.475,.7375,0,1.475,.8,.625,8);
 c(-1.175,.8,.1125,-.425,.8875,.5375,56);
 // A record on the turntable, the tonearm on its rest and a small fern.
 cylinder(c,-.9125,.8875,.325,.175,.025,37,9);
 cylinder(c,-.9125,.9125,.325,.05,.0125,38,3);
 c(-.925,.925,.3125,-.9,.95,.3375,54);
 c(-.65,.8875,.1625,-.5625,.9375,.25,54);
 c(-.625,.9375,.175,-.5875,.9625,.475,54);
 c(-.65,.925,.45,-.625,.975,.5,56);
 houseplant(c,.1125,.8,.3375,63);
 for(let i=0;i<5;i++){
  const x=.525+i*.0875;
  c(x,.8,.12,x+.0875,1.125+i%3*.05,.4375,[38,35,57,63,33][i]);
 }
 furnish(s,c,f,3,'Tambour stereo credenza',89);
 const printPen=pen(f.x+4.225,floor+1.275,f.z-2.825,3);
 coastalPrint(printPen,2.125,1.2,false);
 printPen.send(s,'trim',f,0,3,{tag:'Sound at dusk • framed regatta'});
 light(s,f,-.675,-3.15,2);
}

function dining(s,f){
 const d=at(f,-1.075,3.25);
 legs(d,-1.025,1.025,-.4125,.4125,.725);
 d(-1.125,.725,-.5,1.125,.8125,.5,9);
 d(-.275,.8125,-.5,.275,.825,.5,39);
 d(-.125,.825,-.125,.125,1.025,.125,35);
 d(-.0875,1.025,-.0875,.0875,1.125,.0875,55);
 for(const [x,z,y,m] of [[-.05,-.05,1.3125,38],[.0625,.0125,1.4,39],[-.0625,.0625,1.2125,63]]){
  d(x-.0125,1.125,z-.0125,x+.0125,y,z+.0125,42);
  d(x-.075,y,z-.0625,x+.075,y+.0875,z+.0625,m);
 }
 // The morning paper, a folded insert and a cup left by the garden seat.
 d(.425,.8125,.0125,.875,.8375,.3625,57)[8]=.16;
 d(.45,.8375,.0375,.85,.85,.0875,33)[8]=.027;
 d(.45,.8375,.1125,.625,.85,.2375,46)[8]=.027;
 for(let i=0;i<6;i++){
  const z=.1125+.0375*i;
  d(i<4?.65:.45,.8375,z,i===5?.7625:.85,.85,z+.0125,40)[8]=.027;
 }
 d(.425,.8125,.3625,.9,.8375,.4,38)[8]=.049;
 coffeeCup(d,.975,.8125,.075,35);
 for(const x of [-.6,.6])for(const k of [-1,1])seat(d,x,k*.79,k,35);
 d.send(s,'furniture',f,0,2,{tag:'Butterfly dining table'});
 d(-.0375,2.1625,-.0375,.0375,ceiling,.0375,55);
 for(let i=0;i<4;i++){
  const r=.19+.075*i,y=2.1625-.05*i;
  d(-r,y-.05,-r,r,y,r,i%2?39:55);
 }
 d(-.3,1.925,-.3,.3,1.9625,.3,18);
 d.send(s,'fixture',f,1,2,{tag:'Tiered dining pendant'});
 const gallery=at(f,-3.225,3.4125,1);
 for(let j=0;j<3;j++){
  shoreStudy(gallery,j*.9-1.275,1.075,.75,1.175,j+3);
  gallery.send(s,'trim',f,0,2,{tag:'Harbour triptych'});
 }
}

function kitchen(s,f){
 // Rear run, measured left to right while facing the patio window.
 const d=at(f);
 d(3.75,0,5.425,6.775,.1375,5.9625,40);
 d(3.65,.9375,5.975,6.85,1,6,62);
 const tile=at(f,3.675,6);
 backsplash((x,y,z,X,Y,Z,m)=>tile(x,1+y,-Z,X,1+Y,-z,m),1.375,.8,.575,.775,62);
 tile.send(s,'trim',f,0,4,{tag:'Turquoise banded kitchen tile'});
 d(3.7,.1375,5.325,6.8,.8625,5.9625,8);
 for(const x of [3.725,4.35,4.975,5.6,6.225]){
  d(x,.1625,5.2875,x+.55,.8375,5.325,x>6?54:9);
  d(x+.15,.7375,5.25,x+.4,.775,5.2875,55);
 }
 // Sink is let into the counter. Leave the window directly over the spout.
 d(5.225,.8625,5.425,6.225,.8875,5.8625,54);
 for(const [a,b] of [[3.65,5.225],[6.225,6.85]])d(a,.8625,5.225,b,.9375,5.975,28);
 for(const [a,b] of [[5.225,5.425],[5.8625,5.975]])d(5.225,.8625,a,6.225,.9375,b,28);
 d(5.6875,.8875,5.425,5.75,.9375,5.8625,54);
 d(5.6875,.9375,5.875,5.75,1.2125,5.925,54);
 d(5.6875,1.2125,5.65,5.75,1.2625,5.9375,54);
 // Enamel range, oven, four burners, control knobs and exhaust hood.
 d(3.725,.175,5.25,4.3,.65,5.2875,29);
 d(3.775,.2375,5.225,4.25,.55,5.25,47);
 d(3.7625,.575,5.1875,4.2625,.6125,5.25,54);
 const towel=pen(f.x+4.125,floor+.6125,f.z+5.1875,2);
 teaTowel(towel,38);
 towel.send(s,'trim',f,0,4,{tag:'Red-striped tea towel'});
 d(3.675,.9375,5.275,4.425,.975,5.925,34);
 for(const x of [3.7625,4.1])for(const z of [5.35,5.65])d(x,.975,z,x+.2125,1,z+.2125,29);
 for(const x of [3.7625,3.9,4.0375,4.175])d(x,.675,5.2,x+.0875,.7625,5.2875,54);
 d(3.675,1.775,5.3625,4.475,1.9125,5.9375,54);
 d(3.7625,1.7375,5.475,4.375,1.775,5.55,18);
 d(3.8125,1.9125,5.6125,4.325,2.55,5.9375,36);
 // A split freezer and its overhead storage bridge.
 d(6.85,0,5.25,7.7625,2.0375,5.9125,54)[8]=.024;
 for(const [a,b] of [[.1,1.4],[1.425,2.025]]){
  d(6.8625,a,5.1875,7.75,b,5.25,34);
  d(6.9625,b-.425,5.125,7.025,b-.05,5.1875,54);
 }
 for(const [a,b,y] of [[4.475,5.05,1.575],[6.925,7.725,2.075]]){
  d(a,y,5.625,b,2.55,6,8);
  d(a+.025,y+.025,5.575,b-.025,2.525,5.625,9);
  d(a+.0625,y+.1,5.5375,a+.1,y+.3,5.575,55);
 }
 const door=at(f,7.3,5.1875,2);
 fridgeNotes(door,-.225,1.55,0);
 door.send(s,'trim',f,0,4,{tag:'Snapshots and grocery list'});
 furnish(s,d,f,4,'Galley • sink, range and refrigerator',448,true);
 const brew=pen(f.x+4.75,floor+.9375,f.z+5.6125,2);
 coffeeMaker(brew,35);coffeeCup(brew,-.275,0,.125,34);
 brew.send(s,'furniture',f,0,4,{tag:'Green coffee maker and mug'});
 const toast=pen(f.x+6.5125,floor+.9375,f.z+5.6125,2);
 toaster(toast,38);
 toast.send(s,'furniture',f,0,4,{tag:'Red two-slice toaster'});
 // Connected peninsula, with a cantilever on the seating side and the
 // entire west end open. The pendants sit over the top, never in the aisle.
 d(4.775,0,3.275,7.775,.15,3.7125,40);
 d(4.675,.15,3.2,7.825,.925,3.75,35);
 d(4.55,.925,2.95,7.7875,1.0125,3.8125,28);
 for(let j=0;j<3;j++){
  const x=5.125+j*1.025;
  d(x-.425,.225,3.75,x+.4625,.9,3.775,8);
  d(x-.1,.8,3.775,x+.1,.8375,3.8125,55);
 }
 // Leave the final place setting clear for the turn into the laundry.
 for(const x of [4.975,5.825,6.675]){
  d(x-.2,0,2.425,x+.2,.05,2.85,29)[8]=.11;
  d(x-.0375,.05,2.6,x+.0375,.65,2.675,54);
  d(x-.1625,.275,2.475,x+.1625,.3125,2.6,55);
  d(x-.225,.65,2.4125,x+.225,.75,2.8625,63);
 }
 furnish(s,d,f,4,'Breakfast peninsula and stools',305);
 const fruit=pen(f.x+5.675,floor+1.0125,f.z+3.4125);
 fruitBowl(fruit,35);
 fruit.send(s,'furniture',f,0,4,{tag:'Glazed fruit bowl'});
 d(6.4375,1.0125,3.1875,6.9,1.025,3.6,60);
 d(6.5,1.025,3.25,6.8,1.05,3.55,34)[8]=.17;
 d(6.55,1.05,3.2875,6.75,1.075,3.5125,9)[8]=.28;
 coffeeCup(d,7.0875,1.0125,3.425,33);
 d.send(s,'furniture',f,0,4,{tag:'Toast, place mat and coffee'});
 for(const x of [5.4,6.95]){
  d(x-.1125,2.65,3.2625,x+.1125,ceiling,3.4875,55);
  d(x-.0125,2.3125,3.3625,x+.0125,2.65,3.3875,29);
  d(x-.0625,2.2625,3.3125,x+.0625,2.3125,3.4375,55);
  for(let i=0;i<4;i++){
   const r=.0875+.0375*i,y=2.2625-i*.05;
   cylinder(d,x,y-.05,3.375,r,.05,35,7);
  }
  cylinder(d,x,2.0375,3.375,.2125,.025,55,7);
  cylinder((...a)=>{d(...a)[10]=4;},x,2,3.375,.175,.0375,18,7);
  d.send(s,'fixture',f,1,4,{tag:'Enamel bar pendant'});
 }
 const rack=at(f,6,.875);
 rack(-1.25,1.425,0,1.25,1.475,.2125,9);
 for(const x of [-1,.925])rack(x,1.2125,0,x+.075,1.425,.175,55);
 for(let j=0;j<5;j++){
  const a=j*.0875-.975;
  rack(a,1.475,.0125,a+.0875,1.75+.0375*(j%3),.1875,[40,57,35,38,63][j]);
 }
 for(const x of [.425,.7375,1]){
  rack(x-.075,1.475,.0375,x+.075,1.7,.1875,34);
  rack(x-.0875,1.7,.025,x+.0875,1.7375,.2,40);
 }
 rack.send(s,'trim',f,0,4,{tag:'Cookbooks and spice jars'});
}

function utility(s,f){
 // Side-by-side front loaders, work surface, folded towels and a boot bench.
 const d=at(f,9.6,5.95,2);
 for(const x of [-.8875,0]){
  d(x,0,.05,x+.875,.925,.8625,34)[8]=.038;
  d(x+.05,.7625,.8625,x+.825,.875,.9,54);
  d(x+.59,.7875,.9,x+.775,.85,.9125,56);
  for(let i=-3;i<=3;i++){
   const w=Math.sqrt(.28*.28-(.075*i)**2),y=.4+i*.075;
   d(x+.4375-w,y-.0375,.8625,x+.4375+w,y+.0375,.9125,36);
   if(Math.abs(i)<3)d(x+.5-w,y-.0375,.9125,x+.375+w,y+.0375,.9375,47);
  }
 }
 d(-.9625,.925,.025,.9625,1,.9625,9);
 for(let j=0;j<3;j++)d(.225,1+j*.0875,.275,.7875,1.0875+j*.0875,.7125,j===1?62:39);
 furnish(s,d,f,5,'Laundry • washer and dryer',155);
 const b=at(f,8.025,4.6125,1);
 for(const u of [-1,0,.925])b(u,0,0,u+.075,.4,.4,40);
 b(-1.0375,.4,0,1.0375,.4625,.475,9);
 b(-1.025,1.6,-.05,1.025,1.7375,.025,40);
 for(const u of [-.75,-.25,.25,.75])b(u,1.6375,.025,u+.0625,1.7125,.1375,55);
 b(-.85,.775,.1375,-.475,1.675,.225,60);
 b.send(s,'furniture',f,0,5,{tag:'Mudroom bench and coat pegs'});
 light(s,f,9.55,3.325,5,true);
}

function garage(s,f){
 const d=at(f,6.275,.725,2);
 // Butcher block, rolling tool chest, bench vise and hanging wrenches.
 legs(d,-1.575,1.575,.0875,.7125,.875,11,.075);
 d(-1.65,.875,.05,1.65,.975,.775,9);
 d(-1.5,1.0875,0,1.5,2.125,.075,8);
 for(let i=0;i<6;i++){
  const u=-.5+i*.2,y=1.3+i*.05;
  d(u,y,.075,u+.05,1.925,.1125,54);
  d(u-.0375,1.925,.075,u+.0875,1.9875,.1125,54);
 }
 d(-1.2875,.975,.5,-.85,1.075,.7875,11);
 for(const x of [-1.25,-.975])d(x,1.075,.55,x+.1125,1.2,.8125,33);
 d(-1.15,1.025,.7875,-1.1,1.075,.9375,54);
 d(-1.15,.9,.9375,-1.1,1.2,.975,54);
 d(.4125,.075,.0625,1.4,.85,.7125,32)[8]=.049;
 for(const x of [.45,1.2375])d(x,0,.125,x+.125,.075,.675,37);
 for(let i=0;i<4;i++){
  const y=.15+i*.1625;
  d(.4625,y,.7125,1.35,y+.1375,.75,38);
  d(.5375,y+.0625,.75,1.275,y+.1,.7875,54);
 }
 furnish(s,d,f,4,'Garage workbench and vise',205);
 const fuel=at(f,5.2,.35);
 fuel(-.1875,0,-.15,.1875,.3875,.15,17);
 fuel(-.0625,.3875,-.05,.0625,.4625,.05,23);
 fuel.send(s,'prop',f,0,4,{tag:'Garage petrol can'});
 const shelf=at(f,11.2,-2.1,3);
 legs(shelf,-1.25,1.25,0,.475,1.9625,11,.05);
 for(let j=0;j<4;j++){
  const y=.15+.55*j;
  shelf(-1.2,y,0,1.2,y+.0625,.475,8);
  for(let i=0;i<3;i++){
   const x=-1.075+i*.775;
   shelf(x,y+.0625,.0625,x+.575,y+.4,.45,[33,36,8,35][(i+j)%4])[8]=.067;
   shelf(x+.15,y+.2125,.45,x+.425,y+.3125,.4625,57);
  }
 }
 furnish(s,shelf,f,5,'Garage storage rack',138);
 for(const x of [6.075,9.675])light(s,f,x,-1.55,x<8?4:5,true);
}

// Fit the subgrade under the concrete pool shell if the map has already
// laid its terrain tiles. Only the 8 m square excavation in pinned ground
// changes. Keep the original tile IDs, foundation and all stock outside it.
function excavate(s,x,z){
 const pit=box(x-4,-1.5375,z-4,x+4,.15,z+4,2);
 const base=pit[1],scale=(cell(-1.225)-base)/(pit[4]-base);
 const lower=y=>base+Math.round((y-base)*scale);
 for(const n of s.nodes){
  if(n.kind!=='road'||!n.pinned)continue;
  const b=n.bounds;
  if(b[3]<=pit[0]||b[0]>=pit[3]||b[5]<=pit[2]||b[2]>=pit[5]||b[1]>=pit[4])continue;
  const keep=[],bed=[];
  for(const a of n.peek()){
   if(a[4]>pit[4]||![2,3,4,5,16,21].includes(a[6]))keep.push(a.slice());
   else subtract(a.slice(),pit,keep,bed);
  }
  if(!bed.length)continue;
  for(const a of bed){
   a[1]=lower(a[1]);a[4]=lower(a[4]);
   if(a[4]>a[1])keep.push(a);
  }
  if(!keep.length)continue;
  n.runs=keep;n.data=properties(keep);n.bounds=n.data.bounds;
  s.stock.add(n);
 }
}

function pool(s,f){
 const x=f.x-.75,z=f.z+12.875,d=pen(x,0,z);
 excavate(s,x,z);
 // The symmetric chords lie just inside the water disc. A single reservoir
 // supplies the moving surface, with no glass or other solid across it.
 d(-4,-1.225,-4,4,-1.075,4,6);
 d(-4,-1.075,-4,4,-1.0375,4,62);
 const arc=[.8,1.125,1.425,1.7,1.95,2.2,2.45,2.675,2.9,3.075,3.2,3.3125,3.4];
 for(let i=0;i<arc.length;i++){
  const a=i?arc[i-1]:0,b=arc[i],r=arc[arc.length-1-i];
  const rim=Math.sqrt(3.8*3.8-(a+b)**2*.25);
  for(const [l,h] of [[a,b],[-b,-a]]){
   for(const sign of [-1,1]){
    const span=(u,y,v,Y,m)=>sign<0?d(-v,y,l,-u,Y,h,m):d(u,y,l,v,Y,h,m);
    span(r,-1.0375,4,.225,62);
    span(r,.225,rim,.3625,28);
    span(rim,.225,4,.3,21);
   }
  }
 }
 for(const [l,h] of [[-4,-3.4],[3.4,4]]){
  d(-4,-1.0375,l,4,.3,h,21);
  const a=l<0?-3.8:3.4;
  d(-1.55,.3,a,1.55,.3625,a+.4,28);
 }
 const shell=s.add('road',merge(d.take()),null,0,{tag:'Sunken swimming pool • limestone coping',pinned:true});
 cistern(shell,x,-1.0375,z,3.525,1.2375);
 // Six full-width treads plus the pool floor. The first is just below
 // water. The two rails sit outside the 1.40 m clear walking line.
 for(let j=0;j<6;j++){
  const u=3.4-j*.325,y=.1625-j*.2;
  d(u-.325,-1.0375,-.8,u,y-.0375,.8,34);
  d(u-.325,y-.0375,-.8,u-.2625,y,.8,33);
  d(u-.2625,y-.0375,-.8,u,y,.8,34);
 }
 for(const v of [-.7375,.7375]){
  d(3.55,.3625,v-.025,3.6,1.1875,v+.025,54);
  d(3.075,1.1375,v-.025,3.55,1.1875,v+.025,54);
  d(3.075,.1625,v-.025,3.125,1.1375,v+.025,54);
 }
 fit(s,d,'stair',null,'Pool walk-out');
 // Cantilevered diving board, spring block, non-slip strips and rear step.
 d(-5.2,.3,-.45,-4.0625,.45,.45,54)[8]=.07;
 d(-5.775,.3,-.35,-5.2,.45,.35,36)[8]=.045;
 d(-5.475,.45,-.35,-5.175,.6,.35,54)[8]=.06;
 d(-5.075,.45,-.325,-4.825,.6625,.325,36)[8]=.065;
 d(-4.3625,.45,-.325,-4.1375,.6625,.325,33)[8]=.062;
 d(-5.175,.6625,-.3125,-2.25,.75,.3125,41);
 d(-2.45,.75,-.3125,-2.325,.7625,.3125,62);
 for(const x of [-5.125,-5,-4.875])d(x,.75,-.3125,x+.05,.7625,.3125,33);
 fit(s,d,'prop',null,'Spring diving board');
}

function grounds(s,f){
 const d=at(f);
 // The walk and the twin-width driveway meet the north curb at z=6 on
 // the default lot. Everything, including the street end, translates.
 // Cast the control joints flush, then fill the gaps between paving,
 // driveway and porch with one course of turf.
 const porch=at(f);
 porch(.75,-.15,-8.5,4.2,0,-6.2,28);
 d(7.875,-.15,-18,7.9125,-.1,-6.2,20);
 for(let i=0;i<3;i++){
  const z=-15+i*3;
  d(4.35,-.15,z,11.2,-.1,z+.0375,20);
 }
 d(4.35,-.15,-18,11.2,-.1,-6.2,5);
 d(1.475,-.15,-18,3.525,-.1,-8.5,21);
 d(3.525,-.15,-10.6,4.35,-.1,-8.75,21);
 d(-13.5,-.15,-18,13.5,-.125,-6.2,3);
 s.add('road',merge(stock(d.take(),porch.take())),null,0,{pinned:true,tag:'Front garden and drive'});
 // A broad terrace with an unbroken path past both sides of the pool.
 d(-10,-.15,6.2,10,0,8.875,21);
 d(-10,-.15,8.875,-4.75,0,16.875,21);
 d(3.25,-.15,8.875,10,0,16.875,21);
 d(-10,-.15,16.875,10,0,17.5,21);
 for(const [a,b] of [[-13.5,-11.5],[11.5,13.5]])d(a,-.15,-6.2,b,-.125,6.2,3);
 for(const [a,b] of [[-13.5,-10],[10,13.5]])d(a,-.15,6.2,b,-.125,17.5,3);
 d(-13.5,-.15,17.5,13.5,-.125,18.75,3);
 paving(s,d,'Garden lawn and stone terrace');
}

function fence(s,f){
 // Tongue-and-groove panels enclosed by dark rails. Stop the side runs at
 // the house so the front elevation and driveway stay open to the street.
 function run(x,z,side,w,n){
  const d=at(f,x,z,side);
  d(0,-.125,-.0375,w,1.65,.0375,8);
  for(const h of [.1375,1.3875])d(0,h,.0375,w,h+.1,.0875,40);
  d(0,1.65,-.0875,w,1.725,.0875,9);
  for(let i=0;i<n;i++){
   const a=w*(i+.5)/n;
   d(a-.0625,-.125,.0875,a+.0625,1.7625,.2125,8);
   d(a-.1,1.7625,.05,a+.1,1.825,.25,40);
   for(const dx of [-.725,.725])d(a+dx-.025,-.1,-.0625,a+dx+.025,1.65,-.0375,9);
  }
  d.send(s,'wall',null,0,-1,{tag:'Cedar privacy fence'});
 }
 run(13.2125,18.5,2,26.425,12);
 run(-13.3,18.4,1,17.4,8);
 run(13.3,1,3,17.4,8);
 run(-13.2125,.9,0,1.675,1);
 run(11.5375,.9,0,1.675,1);
 const d=at(f);
 for(const x of [-13.3,13.3])for(const z of [.8125,18.4]){
  d(x-.0875,-.125,z,x+.0875,1.775,z+.1875,8);
  d(x-.1125,1.775,z-.025,x+.1125,1.8375,z+.2125,40);
  d.send(s,'wall',null,0,-1,{tag:'Fence corner post'});
 }
}

function planter(s,f,x,z,w,n){
 const d=at(f,x,z);
 d(-w/2,-.125,-.425,w/2,.225,.425,51);
 d(-w/2-.05,.225,-.475,w/2+.05,.3,.475,28);
 d(-w/2+.0875,.3,-.325,w/2-.0875,.3375,.325,2);
 for(let i=0;i<n;i++){
  const u=(i+.5)*w/n-w*.5,h=.5125+(i*7%5)*.0375,r=w/n*.46;
  d(u-r,.3375,-.275,u+r,h,.275,i%2?14:42);
  d(u-.175,h,-.175,u+.1625,h+.1125,.125,58);
  d(u-.1,h+.1125,-.1125,u+.025,h+.2,-.0125,i%3?39:38);
 }
 d.send(s,'prop',null,0,-1,{tag:'Sandstone flower box'});
}

function chaises(s,f){
 for(const x of [-8.125,-6.325]){
  const d=at(f,x,10.125);
  legs(d,-.3625,.3625,-.8875,.9625,.275,54,.055);
  d(-.425,.275,-1.075,.425,.3625,1.1,9);
  d(-.4,.3625,-.35,.4,.475,1.0875,39);
  for(let i=0;i<8;i++){
   const z=-.35-i*.0875,y=.3625+i*.075;
   d(-.4,y,z-.0875,.4,y+.1125,z,39);
  }
  d(-.4125,.475,.475,.4125,.5125,.9375,x<-7?35:38);
  for(const z of [.525,.825])d(-.4125,.5125,z,.4125,.525,z+.05,39);
  d(-.325,.8625,-.875,.325,.9875,-.775,46);
  furnish(s,d,null,-1,'Adjustable pool chaise',21,true);
 }
 const d=at(f,-7.225,10.375);
 d(-.2,0,-.2,.2,.05,.2,29);
 d(-.0375,.05,-.0375,.0375,.4625,.0375,55);
 cylinder(d,0,.4625,0,.3,.05,9,6);
 d(-.1375,.5125,-.0625,-.0125,.6875,.0625,10);
 d(-.0875,.6875,-.0125,-.0625,.8,.0125,38);
 furnish(s,d,null,-1,'Poolside drinks table',12,true);
}

function terraceTable(s,f){
 const d=at(f,6.6625,12.625);
 legs(d,-.9375,.9375,-.4125,.4125,.7125,54);
 d(-1.05,.7125,-.525,1.05,.7875,.525,8);
 for(const z of [-.425,-.25,-.075,.1,.275])d(-1.0375,.7875,z,1.0375,.8125,z+.15,9);
 for(const x of [-.625,.625])for(const k of [-1,1])seat(d,x,k*.8375,k,60);
 d(-.2375,0,-.2375,.2375,.0875,.2375,29);
 d(-.0375,.0875,-.0375,.0375,.7125,.0375,54);
 d(-.0375,.8125,-.0375,.0375,2.25,.0375,54);
 // A low scalloped hem and six radii of dark green and ivory canvas.
 // The tighter courses near the ferrule turn the roof up at its peak.
 for(let j=0;j<6;j++){
  const w=[1.775,1.475,1.175,.8875,.6,.3375][j],y=2.25+j*.075;
  cylinder(d,0,y,0,w,.075,j===1||j===4?39:60,12-j);
 }
 cylinder(d,0,2.15,0,1.775,.1,39,12,1.675);
 d(-.0875,2.7,-.0875,.0875,2.8125,.0875,55);
 furnish(s,d,null,-1,'Striped parasol and garden dining set',127,true);
}

function grill(s,f){
 const d=at(f,6.8,7.375);
 for(const x of [-.525,.45])for(const z of [-.25,.175])d(x,0,z,x+.075,.1375,z+.075,37);
 // Concealed propane cylinder inside the stainless barbecue cabinet.
 d(-.2,.1625,-.2,.2,.6625,.2,17);
 d(-.6,.1375,-.3125,.6,.775,.3125,11);
 for(const x of [-.575,.0125]){
  d(x,.175,.3125,x+.5625,.7375,.35,54);
  d(x+.1,.6125,.35,x+.4625,.65,.4,29);
 }
 d(-.6375,.775,-.3625,.6375,.95,.3625,54);
 for(const x of [-.5,-.225,.05,.325])d(x,.8125,.3625,x+.1,.9125,.4375,29);
 for(const x of [-1,.6375])d(x,.8625,-.3375,x+.3625,.9375,.3375,54);
 d(-.625,.95,-.35,.625,.9875,.35,29);
 for(let j=0;j<5;j++){
  const r=.35-.0125*j*j;
  d(-.6,.9875+j*.0625,-r,.6,1.05+j*.0625,r,54);
 }
 for(const x of [-.425,.375])d(x,1.05,.3375,x+.05,1.1125,.5125,29);
 d(-.475,1.05,.5125,.475,1.1125,.575,40);
 d(-.075,1.175,.2375,.075,1.25,.275,56);
 d(-.0375,1.1875,.275,.0375,1.2375,.2875,41);
 furnish(s,d,null,-1,'Stainless four-burner barbecue',79,true);
}

function garden(s,f){
 // Layered yews leave the glass, fence returns and pool apron clear.
 for(const [x,z,h] of [[-11.9,-8.25,2.2],[-10.675,-8.4,1.3],[12.35,-8,1.725],
    [-11.65,9.125,2.65],[-11.55,15.925,2.1],[11.65,15.65,2.45],[11.725,9.6,1.85]]){
  const d=at(f,x,z);
  d(-.09,-.125,-.09,.09,.15,.09,15);
  for(let j=0;j<6;j++){
   const r=[.425,.6,.55,.4625,.35,.1875][j],u=j%2?.075:0;
   const a=.15+h*j/6,b=.15+h*(j+1)/6,depth=cell(r*.75)*S;
   d(u-r,a,-depth,u+r,b,depth,j<2?42:j<5?14:58);
   d(u-r*.66,a,depth,u+r*.61,b,r,j%2?42:14);
   d(u-r*.62,a,-r,u+r*.55,b,-depth,j%2?14:58);
  }
  d.send(s,'tree',null,0,-1,{tag:'Clipped yew'});
 }
}

export function ranchHouse(s,ox=26,oz=24){
 const f=s.frame('Sweet Hollow Ranch');
 // Snap once so opposite faces of a joint agree even at a half-cell origin.
 f.x=cell(ox)*S;f.z=cell(oz)*S;f.fitted=true;
 structure(s,f);
 hipRoof(s,f);
 envelope(s,f);
 porch(s,f);
 garageDoors(s,f);
 gardenGlass(s,f);
 partitions(s,f);
 bedroom(s,f,-9.3875,0,false,false,38);
 bedroom(s,f,-5.35,1,false,true,33);
 bedroom(s,f,-9.3875,0,true,true,35);
 bathroom(s,f);
 light(s,f,-8.675,0,0);
 light(s,f,-4.975,0,1);
 living(s,f);
 dining(s,f);
 kitchen(s,f);
 utility(s,f);
 garage(s,f);
 pool(s,f);
 grounds(s,f);
 fence(s,f);
 planter(s,f,-1.325,-6.8625,3.75,7);
 planter(s,f,-7.4,-6.9,6.7,10);
 garden(s,f);
 chaises(s,f);
 terraceTable(s,f);
 grill(s,f);
 return f;
}
