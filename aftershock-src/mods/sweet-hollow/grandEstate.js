// The west court is on the left of the plan. All dimensions below are
// metres from the centre of the house, before the one snap to the lattice.
import {pen,stock,gauges,cylinder} from '../../solid/kit.js';
import {cell,S,merge,dims} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {venetianBlinds} from '../../solid/windowKit.js';
import {hash} from '../../solid/matter.js';
import {readingLamp,floorLamp} from '../../solid/suites.js';
import {pitchedRoof} from './pitchedRoof.js';
import {kitchenSet,livingRoomSet} from './furnishings.js';
import {bedRug,closet,coastalPrint,coffeeCup,coffeeMaker,coffeeTable,fireLog,fruitBowl,
 houseplant,mirror,shoreStudy,toiletries,towelBar} from './interiorDetails.js';

const floors=[.75,4.75,8.75,12.5],sides=[-1,1];
const rows=[-13,-7.5,-4.5,-2.1,2.1,4.5,7.5,13];
const spine=-.6,porch=-9.5,front=-6.75,wing=-9.75,back=8.25,end=13.25;
const foot=1.575,turn=4.875,landing=6.45,well=2.875;
// Effective socket strengths in MPa. Each storey has portico, hall and
// garden lines, listed from the corner to the centre. Size the joints
// for the furnished dead load once, so a cut really redistributes it.
const bearing=[
 [[3.25,1.65,1.38,1.35],[4.45,3,2.38,2.28],[3.4,3.55,2.8,2.75]],
 [[1.82,1.15,1.22,1.22],[3.1,2.15,1.8,1.75],[2.25,2.45,2,2]],
 [[.72,1.04,.78,.96],[1.04,.9,.69,.76],[.7,1,.84,1.06]]
];
const at=(f,x,y,z,side=0)=>pen(f.x+x,y,f.z+z,side);
const bay=(x,z)=>{
 let j=0;
 while(j<6&&z>=rows[j+1])j++;
 return 2*j+(x>=spine?1:0);
};
// A returned moulding can meet both the previous bay and a corner
// pier. Trim only at intersecting faces, while the pen's gauge is known.
function fitted(f,runs,kind){
 const b=dims(runs),against=[];
 const meets=a=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
 for(const n of f.nodes)if(meets(n.bounds)){
  for(const a of n.peek())if(meets(a))against.push(a.slice(0,6));
 }
 return stock(gauges(runs,kind),against);
}
function fit(s,f,d,kind,l,id,tag){
 return s.add(kind,merge(fitted(f,d.take(),kind)),f,l,{bay:id,tag});
}
function furnishing(s,f,d,l,tag){
 const runs=merge(fitted(f,d.take(),'furniture'));
 // Keep a chair, a fallen book and the cabinet behind it independent.
 if(!runs.length)return;
 const a=dims(runs);
 return s.add('furniture',runs,f,l,{bay:bay((a[0]+a[3])*S/2-f.x,(a[2]+a[5])*S/2-f.z),tag});
}

// The site can already have a lawn. Complete only the missing ground
// under the steps, house and garden terrace, on either terrain build order.
function grounds(s,f){
 const d=at(f,0,0,0),cuts=[];
 const pad=d(-20,-1.875,-15,11,.15,15,3);
 d.take();
 for(const n of s.nodes){
  const b=n.bounds;
  if(n.kind!=='road'||b[3]<=pad[0]||b[0]>=pad[3]||b[2]>=pad[5]||b[5]<=pad[2])continue;
  for(const a of n.peek())if(a[3]>pad[0]&&a[0]<pad[3]&&a[2]<pad[5]&&a[5]>pad[2])cuts.push(a.slice());
 }
 for(const [y,Y,m] of [[-1.875,-1.5375,1],[-1.5375,-.0875,2],[-.0875,.15,3]])
  d(m===3?-17.6:-20,y,-15,11,Y,15,m);
 d(-20,-.0875,-15,-17.6,0,15,4);
 const turf=stock(d.take(),cuts);
 if(turf.length)s.add('road',merge(turf),null,0,{pinned:true,tag:'Estate grounds'}).paving=true;

 // A radial compass of porphyry and limestone set into the cobbles.
 // Each row shares its exact chord with both borders and the mortar bed.
 const court=at(f,-15.75,.15,0),r=4.25;
 for(let j=-34;j<34;j++){
  const z=j*.125,Z=z+.125,v=(z+Z)/2;
  const chord=radius=>Math.sqrt(Math.max(0,radius*radius-v*v));
  const outer=chord(r),edge=chord(4.1),rim=chord(3.975),a=chord(1.65),b=chord(1.5);
  court(-outer,-.15,z,Math.min(outer,-1.85),0,Z,44);
  court(-outer,0,z,outer,.025,Z,44);
  for(const k of sides){
   const slice=(l,h,m)=>court(k>0?l:-h,.025,z,k>0?h:-l,.0625,Z,m);
   slice(edge,outer,43);slice(rim,edge,28);slice(b,a,43);
   if(b){
    const t=Math.abs(v),point=Math.min(b,Math.max(0,1.475-t*4.5));
    const shaft=Math.min(b,.3125*(1-t/1.5));
    const u=Math.max(point,shaft);
    slice(0,u,(v>0)===(k>0)?55:43);slice(u,b,28);
   }
   for(let x=a,i=0;x<rim;i++){
    const X=Math.min(rim,x+(!i&&j%2?.175:.35));
    if(X-x>.025)slice(x,X-.0125,[20,5,21,20,16][Math.floor(hash(j,i,k)*5)]);
    x=X;
   }
  }
 }
 const setts=stock(court.take(),cuts);
 court(2.875,0,-2,4.25,.0625,2,20);
 s.add('road',merge(setts.concat(stock(court.take(),setts))),null,0,
  {pinned:true,tag:'Cobblestone arrival court'}).paving=true;
 // A broad, shallow fan of steps. The outer pairs return under the urns.
 for(let i=0;i<4;i++){
  const x=-11.5+i*.3125,z=4.65-i*.25,y=.3+i*.15;
  d(x,.15,-z,x+.3125,y-.05,z,51);
  d(x,y-.05,-z,x+.3125,y,z,28);
 }
 d.send(s,'stair',f,0,6,{tag:'Limestone entrance steps'});
 for(const k of sides){
  const z=10.625*k;
  for(let j=0;j<4;j++){
   const x=back+.3125*j;
   d(x,.15,z-1.5,x+.3125,.75-j*.15,z+1.5,28);
  }
  d.send(s,'stair',f,0,bay(8,z),{tag:'Garden steps'});
 }
 // Join the two garden stairs along their outside edges. A full-width
 // strip of paving remains clear on the lawn side of the tea tables.
 d(back,.15,-9.125,11,.25,9.125,21);
 for(const k of sides){
  const v=k<0?-12.125:9.125;
  d(9.5,.15,v,11,.275,v+3,28);
 }
 d(10.775,.25,-9.125,10.825,.275,9.125,43);
 d(10.825,.25,-9.125,11,.275,9.125,28);
 for(let i=0;i<3;i++){
  const x=back+i*.825;
  for(let z=-9.125;z<9.125;){
   const Z=Math.min(9.125,z+(z===-9.125&&i===1?.75:1.5));
   d(x,.25,z,x+.8125,.275,Z-.0125,28);
   z=Z;
  }
 }
 s.add('road',d.take(),null,0,{pinned:true,tag:'Limestone garden terrace'}).paving=true;
}

function gardenUrns(s,f){
 for(const k of sides){
  const d=at(f,-11.2875,.15,k*5.9);
  d(-.525,0,-.525,.525,.1125,.525,28);
  d(-.4375,.1125,-.4375,.4375,.4875,.4375,51);
  d(-.4875,.4875,-.4875,.4875,.575,.4875,28);
  for(const [y,r,t,m] of [[.575,.35,.075,28],[.65,.175,.2375,51],
   [.8875,.275,.075,28],[.9625,.375,.1,28],[1.0625,.45,.1125,28],
   [1.175,.475,.125,28],[1.3,.5125,.0625,55],[1.3625,.55,.075,28]])
   cylinder(d,0,y,0,r,t,m,12);
  cylinder(d,0,1.4375,0,.4625,.0375,2,10);
  d(-.075,1.475,-.075,.075,1.8875,.075,15);
  // Three overlapping shades of clipped boxwood share a single stem.
  for(let i=0;i<9;i++){
   const r=.6*Math.sqrt(1-((i-4)/4.5)**2);
   cylinder(d,0,1.775+i*.125,0,r,.125,i<2?42:i<7?14:58,10);
  }
  furnishing(s,f,d,0,'Boxwood and stone urn');
 }
}

// Carve the shaft in plan. The little radial scallops are continuous
// through a drum, so a hit in a flute removes exactly that much stone.
function shaft(d,b,t,r){
 const n=cell(2*r);
 for(let i=0;i<n;i++){
  const z=-r+i*S,v=z+S/2;
  let x=Math.sqrt(r*r-v*v);
  for(let j=0;j<3;j++){
   const angle=Math.atan2(v,x);
   const radius=r-.023*(1+Math.cos(16*angle))*.5;
   x=Math.sqrt(Math.max(0,radius*radius-v*v));
  }
  if(x>0)d(-x,b,z,x,t,z+S,28);
 }
}
function colonnade(s,f,l,j,strength){
 const z=rows[j],d=at(f,porch,floors[l],z),h=floors[l+1]-floors[l]-.25;
 const square=(r,y,Y,m)=>d(-r,y,-r,r,Y,r,m);
 const round=(r,y,Y,m=28)=>cylinder(d,0,y,0,r,Y-y,m,16);
 if(!l){
  square(.525,0,.1625,28);square(.475,.1625,.25,51);
  round(.4625,.25,.3375);round(.4125,.3375,.425,51);round(.4375,.425,.4875);
  round(.3875,.4875,.55);shaft(d,.55,h-.1,.3625);
  round(.375,h-.1,h-.0625,51);round(.4,h-.0625,h);
 }else{
  round(.3875,0,.0625);round(.35,.0625,.1125,51);shaft(d,.1125,h-.625,.3375);
  round(.375,h-.625,h-.55);round(.35,h-.55,h-.475,51);
  round(.4,h-.475,h-.3875);round(.425,h-.3875,h-.325,51);round(.45,h-.325,h-.2375);
  square(.475,h-.2375,h-.15,51);square(.5375,h-.15,h,28);
 }
 const id=bay(porch,z);
 s.add('post',merge(stock(d.take())),f,l,{bay:id,tag:l?'Fluted upper drum':'Portico column',strength});
 if(l){
  // Cut the eyes of the volutes in elevation, facing the court. The
  // ochre recess sits behind a projecting stone boss on each scroll.
  for(const k of sides){
   const v=k*.35;
   for(let i=-5;i<5;i++){
    const t=(i+.5)/5,r=.1625*Math.sqrt(1-t*t),y=h-.35+i*.0325;
    d(-.5125,y,v-r,-.275,y+.0325,v+r,28);
    if(Math.abs(t)<.7){
     const a=.1625*Math.sqrt(.49-t*t);
     d(-.525,y,v-a,-.5125,y+.0325,v+a,51);
    }
   }
   d(-.5625,h-.4,v-.05,-.525,h-.3,v+.05,28);
  }
  fit(s,f,d,'trim',l,id,'Ionic scrolls');
 }
}
function piers(s,f,l){
 const y=floors[l],h=floors[l+1]-y-.25;
 const xs=[l===2?-6.5:porch,spine,8];
 for(let j=0;j<rows.length;j++)for(let i=0;i<xs.length;i++){
  const fluted=!i&&j&&j<7&&l<2;
  const strength=bearing[l][i][Math.min(j,7-j)]*1e6;
  if(fluted){colonnade(s,f,l,j,strength);continue;}
  const x=xs[i],z=rows[j],d=at(f,x,y,z);
  const corner=i!==1&&(!j||j===7),inside=i===1&&j&&j<7;
  const r=corner?.25:i===1?.225:.2;
  d(-r,0,-r,r,h,r,inside?28:7);
  d.send(s,'post',f,l,bay(x,z),{tag:corner?'Corner pier':inside?'Hall pier':'Brick pier',strength});
 }
}

// One measured plate per four sockets. Saw the foyer and stair openings
// through the finish, joists AND plaster. The six narrow stone ties carry
// the gallery out to a waist drum, leaving daylight between the columns.
function decks(s,f,l){
 const d=at(f,0,floors[l],0),h=floors[l+1]-floors[l];
 for(let j=0;j<7;j++)for(let i=0;i<2;i++){
  const id=j*2+i,z=j?rows[j]:-end,Z=j<6?rows[j+1]:end;
  const x=i?spine:l===2?front:-10.25,X=i?back:spine;
  if(!l){
   const finish=i&&j>=5?45:j>=2&&j<=4?28:9;
   d(x,-.6,z,X,-.075,Z,20)[8]=.4;
   if(!i){
    d(x,-.075,z,j===0||j===6?wing:front,0,Z,28);
    d(j===0||j===6?wing:front,-.075,z,X,0,Z,finish);
   }else d(x,-.075,z,X,0,Z,finish);
   d.send(s,'slab',f,0,id,{tag:'Foundation and parquet'});
  }
  const slab=(a,b,A,B,m)=>{
   if(A<=a||B<=b)return;
   d(a,h-.25,b,A,h-.225,B,12);
   d(a,h-.225,b,A,h-.0375,B,8)[8]=.54;
   d(a,h-.0375,b,A,h,B,m);
  };
  function floor(a,b,A,B){
   const m=l===2?43:9;
   if(i&&l<2&&b<well&&B> -well){
    slab(a,b,foot,B,m);slab(landing,b,A,B,m);
    slab(foot,b,landing,-well,m);slab(foot,well,landing,B,m);
   }else if(!i&&!l&&b<well&&B> -well){
    slab(a,b,-4.8,B,m);slab(-.95,b,A,B,m);
    slab(-4.8,b,-.95,-well,m);slab(-4.8,well,-.95,B,m);
   }else slab(a,b,A,B,m);
  }
  if(!i&&!l){
   floor(front,z,X,Z);
   if(!j||j===6)slab(wing,z<0?z:8.375,front,z<0?-8.375:Z,9);
   for(const edge of [z,Z]){
    if(Math.abs(edge)>7.5)continue;
    const a=Math.max(z,edge-.375),b=Math.min(Z,edge+.375);
    d(porch-.375,h-.25,a,porch+.375,h,b,28);
    d(porch+.375,h-.25,Math.max(z,edge-.1375),front,h,Math.min(Z,edge+.1375),28);
   }
  }else if(!i&&l===1){
   slab(x,z,front,Z,28);floor(front,z,X,Z);
  }else floor(x,z,X,Z);
  const plate=d.send(s,'slab',f,l+1,id,{tag:l===2?'Attic joists':i&&j>=2&&j<=4?'Grand stair trimmers':
   !i&&!l&&j>=2&&j<=4?'Foyer gallery':'Oak floor and joists'});
  // The gallery's shallow stone returns have less bending depth than
  // the full stair trimmers. Losing both pairs can shear the wing bays.
  if(!l&&!i)plate.girder=.4;
 }
}

// One reveal works on all four elevations. Depth zero is the face of
// the brick. Stagger the half-brick headers by half a repeat on adjacent
// courses, cutting the bond off at the actual jambs and spring line.
function masonry(d,x,y,X,Y,bond){
 if(X<=x||Y<=y)return;
 d(x,y,-.35,X,Y,-.3125,12);
 d(x,y,-.3125,X,Y,0,7);
 if(!bond)return;
 for(let j=Math.ceil(y/.075);(j+1)*.075<=Y+.001;j++){
  const offset=(j%2)*.16875;
  for(let u=offset+Math.ceil((x-offset)/.3375)*.3375;u+.1125<=X;u+=.3375)
   d(u,j*.075,0,u+.1,j*.075+.0625,.0125,26);
 }
}
function curtains(d,r,low,spring,l,id){
 const cloth=l===1?35:l===2?46:39;
 const t=spring+.075;
 d(-r-.225,t,-.5,r+.225,t+.0375,-.4625,55);
 for(const k of sides){
  const fold=(a,y,z,A,Y,Z,m)=>k<0?d(-A,y,z,-a,Y,Z,m):d(a,y,z,A,Y,Z,m);
  fold(r+.1,t,-.4625,r+.15,t+.0375,-.35,55);
  fold(r+.2,t-.025,-.525,r+.275,t+.0625,-.4375,55);
  for(let j=0;j<4;j++){
   const u=r-.1+j*.075,v=-.5-(j%2)*.0375;
   const a=fold(u,.1375+j*.0125,v,u+.075,t,v+.05,cloth);
   a[8]=.035;a[10]=7;
  }
  for(let j=0;j<3;j++){
   const u=r-.175-j*.075;
   fold(u,spring-.7+j*.2125,-.5125,u+.075,t,-.475,cloth)[8]=.035;
   fold(u,.125,-.5125,u+.075,.95-j*.1875,-.475,cloth)[8]=.035;
  }
  fold(r-.125,1.025,-.55,r+.2,1.0875,-.5375,55);
 }
 venetianBlinds(d,-r+.075,low+.075,r-.075,spring-.075,-.2,.075,
  {lift:.34+.41*hash(l,id,9),tilt:id%3?.1:l===1?-.36:.42},41,46);
}
function lantern(d,x,y){
 d(x-.075,y-.275,.0125,x+.075,y+.275,.125,29);
 d(x-.0375,y+.2375,.125,x+.0375,y+.3,.35,55);
 d(x-.125,y-.1875,.1625,x+.125,y+.1875,.4125,18)[8]=.065;
 for(const y0 of [y-.2375,y+.1875])d(x-.15,y0,.1375,x+.15,y0+.05,.4375,29);
 for(const k of sides)for(const v of [.1625,.3875])
  d(x+k*.1125-.0125,y-.1875,v,x+k*.1125+.0125,y+.1875,v+.025,55);
 d(x-.0625,y-.325,.225,x+.0625,y-.2375,.35,55);
}
function panel(s,f,l,side,x,z,w,feature='window'){
 const id=bay(x,z),d=at(f,x,floors[l],z,side);
 const h=floors[l+1]-floors[l]-.25,half=w/2;
 const bond=side===3,door=feature==='door',balcony=feature==='terrace';
 const entry=door||balcony,blank=feature==='blind';
 const r=entry?Math.min(1.225,half-.275):Math.min(.85,half-.5);
 const low=entry?0:l===2?.625:.675,spring=l===2?2.3375:2.575;
 const rise=entry?.575:l===2?.5125:.6125,crown=spring+rise;
 const wall=(a,b,A,B)=>masonry(d,a,b,A,B,bond);
 if(blank)wall(-half,0,half,h);
 else{
  wall(-half,0,-r,h);wall(r,0,half,h);
  wall(-r,0,r,low);wall(-r,crown,r,h);
  if(!entry){
   d(-r-.15,low-.1375,.0125,r+.15,low-.0625,.1875,28);
   d(-r-.1,low-.0625,.0125,r+.1,low,.15,51);
   d(-r-.05,low,-.4125,r+.05,low+.075,.1375,28);
  }
  for(const k of sides){
   const u=k<0?-r-.1125:r;
   d(u,low+.075,.0125,u+.1125,spring,.0875,28);
   d(u-.0375,spring-.1125,.0875,u+.15,spring,.125,51);
  }
  // Horizontal chords close the spandrels against a real glazed arch.
  // Each stone returns into the jamb. There is no rectangular glass
  // sheet behind the masonry or opaque backing behind the fanlight.
  const n=10;
  for(let j=0;j<n;j++){
   const y=spring+rise*j/n,Y=spring+rise*(j+1)/n;
   const a=r*Math.sqrt(1-((j+.5)/n)**2),b=r*Math.sqrt(1-(j/n)**2)+.125;
   for(const k of sides){
    const left=k<0?-r:a,right=k<0?-a:r;
    d(left,y,-.35,right,Y,0,7);
    d(k<0?-b:a,y,0,k<0?-a:b,Y,.1,j%4===1?51:28);
   }
  }
  d(-r*.46,crown,.0125,r*.46,crown+.1125,.125,28);
  d(-.1125,crown-.0875,.125,.1125,crown+.1875,.2,51);
 }
 if(!entry){
  d(-half,0,.0125,half,.1375,.075,28);
  d(-half,0,-.4,half,.1625,-.35,40);
 }
 fit(s,f,d,'wall',l,id,blank?'Brick chimney bay':bond?'Flemish bond facade':'Brick window reveal');
 if(blank)return;
 const bars=entry?55:41;
 for(const k of sides){
  const u=k<0?-r:r-.075;
  d(u,low,-.3,u+.075,spring,-.0375,bars);
 }
 d(-r,spring-.0625,-.2875,r,spring,-.0375,bars);
 // An elliptical sunburst above the casements.
 for(let j=0;j<10;j++){
  const y=spring+rise*j/10,Y=spring+rise*(j+1)/10;
  const a=r*Math.sqrt(1-((j+.5)/10)**2);
  d(-a,y,-.175,a,Y,-.15,10);
  for(const k of sides){
   const u=k<0?-a:a-.05;
   d(u,y,-.2,u+.05,Y,-.0875,bars);
   for(const slope of [.5,1.3]){
    const v=(y-spring)*slope,V=Math.min(a,(Y-spring)*slope+.0375);
    if(V>v)d(k<0?-V:v,y,-.15,k<0?-v:V,Y,-.125,41);
   }
  }
  d(-.01875,y,-.15,.01875,Y,-.1125,41);
 }
 if(!entry){
  const pitch=(2*r-.15)/3;
  for(let i=0;i<3;i++){
   const a=-r+.075+pitch*i,b=a+pitch;
   d(a,low+.075,-.175,b,spring-.0625,-.15,10);
   if(i)d(a-.01875,low+.075,-.15,a+.01875,spring-.0625,-.075,41);
  }
  for(let i=1;i<4;i++){
   const y=low+(spring-low)*i/4;
   d(-r+.075,y-.0125,-.15,r-.075,y+(i===2?.05:.0125),-.1,41);
  }
 }else{
  // Seat the headrail on the room face, clear of the arched spandrels.
  venetianBlinds(d,-r,spring,r,crown+.0625,-.35,.075,{lift:.52,tilt:.1},41,35);
 }
 fit(s,f,d,'sash',l,id,entry?'Bronze fanlight':'Arched divided lights');
 if(!entry){
  curtains(d,r,low,spring,l,id);
  fit(s,f,d,'trim',l,id,'Venetian blinds and tied drapery');
 }else{
  // Both leaves fold into the room. Even the handles stay at the sides.
  for(const k of sides){
   const leaf=(a,y,b,A,Y,B,m)=>k<0?d(-A,y,b,-a,Y,B,m):d(a,y,b,A,Y,B,m);
   const u=r-.15;
   leaf(u,0,-r-.1,u+.075,spring-.075,-.175,40);
   for(let j=0;j<3;j++){
    const y=.1375+j*.75;
    leaf(u-.0375,y,-r,u,y+.6125,-.3,8);
    leaf(u-.05,y+.0625,-r+.0625,u-.0375,y+.55,-.3625,door?35:9);
   }
   leaf(u-.125,.94,-r-.0125,u,1.0375,-r+.0875,55);
   if(door)lantern(d,k*(r+.2375),1.8375);
  }
  fit(s,f,d,'wall',l,id,balcony?'Open terrace doors':'Open walnut double doors');
 }
}
function facade(s,f,l){
 const y=floors[l],h=floors[l+1]-y-.25;
 for(let j=0;j<7;j++){
  const u=j?rows[j]:-end,v=j===6?end:rows[j+1],z=(u+v)/2;
  panel(s,f,l,1,back,z,v-u,!l&&(!j||j===6)?'door':'window');
  if(j&&j<6){
   const a=j===1?-8.375:u,b=j===5?8.375:v;
   panel(s,f,l,3,front,(a+b)/2,b-a,j===3&&l===0?'door':j===3&&l===2?'blind':'window');
  }
 }
 for(const k of sides){
  const face=l===2?front:wing;
  if(l===2)panel(s,f,l,3,front,k*10.8125,4.875,'terrace');
  else{
   for(const z of [9.59375,12.03125])panel(s,f,l,3,wing,k*z,2.4375);
   const d=at(f,0,y,0);
   const z=k>0?8.375:-8.725;
   d(wing+.35,0,z,front+.35,h,z+.35,7);
   fit(s,f,d,'wall',l,bay(wing,z),'Returning wing');
  }
  const cuts=l===2?[-6.4,-3,-.6,2.15,5.125,7.9]:[-9.4,-6.4,-3,-.6,2.15,5.125,7.9];
  const side=k<0?2:0;
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],x=(a+b)/2;
   panel(s,f,l,side,x,k*end,b-a,b===-3||(!l&&k<0&&b===spine)?'blind':'window');
  }
  // Quoins change direction on every course. The belt wraps the
  // protruding corners even where the third floor steps back.
  for(const x of [face,back]){
   const d=at(f,x,y,k*end);
   for(let j=0;j<12;j++){
    const u=j%2?.325:.6125,v=j%2?.6125:.325,a=j*h/12,b=(j+1)*h/12-.025;
    d(x===face?-.1125:0,a,k<0?-.1125:0,x===face?0:.1125,b,k<0?0:.1125,28);
    d(x===face?-.1125:0,a,k<0?0:-u,x===face?0:.1125,b,k<0?u:0,28);
    d(x===face?0:-v,a,k<0?-.1125:0,x===face?v:0,b,k<0?0:.1125,28);
   }
   fit(s,f,d,'trim',l,bay(x,k*end),'Rusticated quoins');
  }
  const d=at(f,0,y,k*end,side);
  const a=k>0?face:-back,b=k>0?back:-face;
  d(a,h,0,b,h+.1625,.0875,28);d(a,h+.1625,0,b,h+.25,.1625,28);
  if(l===2)for(let u=a+.1;u<b-.15;u+=.3375)d(u,h-.15,.0125,u+.125,h,.15,28);
  fit(s,f,d,'trim',l+1,bay(0,k*end),'Limestone belt course');
 }
 for(const side of [1,3]){
  const x=side===1?back:l===2?front:wing;
  const d=at(f,x,y,0,side);
  for(let j=0;j<7;j++){
   const a=j?rows[j]:-end,b=j===6?end:rows[j+1];
   if(side===3&&l<2){
    if(l===1||j&&j<6)continue;
    d(j?8.375:a,h,0,j?b:-8.375,h+.25,.1,28);
   }else{
    d(a,h,0,b,h+.1625,.0875,28);d(a,h+.1625,0,b,h+.25,.1625,28);
    if(l===2)for(let u=a+.1;u<b-.15;u+=.3125)d(u,h-.15,.0125,u+.1125,h,.1625,28);
   }
   fit(s,f,d,'trim',l+1,bay(x,(a+b)/2),'Dressed cornice');
  }
 }
}

// A short newel at each end, regular square pickets and a continuous
// brass fillet under the rail. Stone balusters swell at the lower third.
function guard(d,a,b,stone=false){
 const m=stone?28:40,n=Math.ceil((b-a)/(stone?.32:.2125)),r=stone?.125:.075;
 d(a,0,-r,b,.1125,r,m);d(a,.9,-r,b,1,r,m);
 d(a,.8625,-r+.025,b,.9,r-.025,stone?51:55);
 for(let j=0;j<=n;j++){
  const x=a+r+j*(b-a-2*r)/n;
  const bar=(w,y,Y,M)=>d(x-w,y,-w,x+w,Y,w,M);
  if(!j||j===n){
   bar(r,.1125,.8625,m);bar(r,1,1.075,m);bar(r*.65,1.075,1.1375,stone?28:55);
  }else if(stone){
   bar(.0875,.1125,.225,28);bar(.0625,.225,.35,28);
   bar(.1,.35,.55,28);bar(.0625,.55,.7625,28);bar(.0875,.7625,.8625,28);
  }else{
   bar(.025,.1125,.8625,29);bar(.0375,.4,.5125,55);
  }
 }
}
function balustrade(s,f,l,x,z,side,a,b,stone=false){
 const d=at(f,x,floors[l],z,side);
 guard(d,a,b,stone);
 fit(s,f,d,'trim',l,bay(x,z),stone?'Limestone balustrade':'Gallery rail');
}
function stair(s,f,l){
 const rise=(floors[l+1]-floors[l])/22,y=floors[l];
 // Three continuous routes share an unrailed 1.575 m landing. The
 // returns finish on either side of the NEXT flight, not in front of it.
 for(const k of [0,-1,1]){
  const d=at(f,0,y,0),a=k<0?-well:k>0?1.4:-1.3375,b=k<0?-1.4:k>0?well:1.3375;
  for(let j=0;j<11;j++){
   const x=foot+.3*(k?10-j:j),t=(j+1+(k?11:0))*rise;
   const bottom=Math.max(0,t-rise-.075);
   d(x,bottom,a,x+.3,t-.05,b,8);
   d(x,t-.05,a,x+.3,t,b,9);
   // A runner, two woven borders and a carpet rod are all cuttable.
   const inset=k?.2625:.425;
   d(x,t,a+inset,x+.3,t+.0125,b-inset,38);
   for(const u of [a+inset,b-inset-.0375])d(x,t+.0125,u,x+.3,t+.025,u+.0375,39);
   const v=k?x:x+.275;
   d(v,t+.0125,a+inset+.0375,v+.025,t+.0375,b-inset-.0375,55)[8]=.12;
   for(const z of [a+.0625,b-.0625]){
    const u=x+(k?.25:.05),r=j===0||j===10?.05:.025;
    d(u-r,t,z-r,u+r,t+.85,z+r,r>.03?40:55);
    // The iron finish flag forms a sloping rail over the same stock.
    const rail=d(x,t+.85,z-.0375,x+.3,t+.925+rise,z+.0375,29);
    rail[10]=k?6:5;rail[8]=.1;
   }
  }
  fit(s,f,d,'stair',l,7,k?'Oak return staircase':'Grand oak staircase');
 }
 const t=11*rise,d=at(f,0,y,0);
 d(turn,t-.2,-well,landing,t-.05,well,8);
 d(turn,t-.05,-well,landing,t,well,9);
 for(const k of sides){
  const z=k*(well-.0875);
  d(landing-.15,0,z-.075,landing,t-.2,z+.075,40);
  d(turn,0,z-.075,turn+.15,t-.2,z+.075,40);
 }
 fit(s,f,d,'stair',l,7,'Half landing');
 const rail=at(f,landing-.075,y+t,0,3);
 guard(rail,-well,well);fit(s,f,rail,'trim',l,7,'Landing rail');
 for(const k of sides){
  const p=at(f,0,y+t,k*(well-.075));
  guard(p,turn,landing-.15);fit(s,f,p,'trim',l,7,'Landing rail');
  balustrade(s,f,l+1,0,k*(well+.075),0,foot,landing);
 }
 balustrade(s,f,l+1,landing+.075,0,3,-well-.15,well+.15);
 if(l)balustrade(s,f,2,foot-.075,0,3,-1.4,1.4);
}
function gallery(s,f){
 for(const k of sides){
  balustrade(s,f,1,0,k*(well+.075),0,-4.8,-.95);
  const x=k<0?-4.875:-.875;
  balustrade(s,f,1,x,0,3,-well-.15,well+.15);
  // Paired cased piers turn the gallery bridge into a proscenium.
  for(let l=0;l<3;l++){
   const p=at(f,spine,floors[l],k*rows[4]),h=floors[l+1]-floors[l]-.25;
   for(const [a,b,r,m] of [[0,.15,.3125,40],[.15,.95,.25,8],[.95,1.025,.275,55],
    [h-.3375,h-.225,.25,51],[h-.225,h-.1125,.3,28],[h-.1125,h,.3625,28]])
    p(-r,a,-r,r,b,r,m);
   fit(s,f,p,'trim',l,6,'Gilt pier casing');
  }
 }
 const d=at(f,0,floors[1],0);
 for(const k of sides){
  const x=k<0?-4.8:-1.025,z=k<0?-well:well-.075;
  for(const [a,b,m] of [[-.375,-.3,55],[-.3,0,40]]){
   d(x,a,-well,x+.075,b,well,m);d(-4.725,a,z,-1.025,b,z+.075,m);
  }
 }
 fit(s,f,d,'trim',1,6,'Overlook apron');
}
function hallDetails(s,f){
 // An inlaid pavement directly below the electrolier. The brass fillets
 // and little cabochons sit one cell proud of the limestone.
 const d=at(f,-3.375,floors[0],0);
 for(const k of sides){
  const u=k<0?-2.5625:2.5,v=k<0?-3.1875:3.125;
  d(u,0,-3.1875,u+.0625,.0125,3.1875,55)[8]=.18;
  d(-2.5,0,v,2.5,.0125,v+.0625,55)[8]=.18;
 }
 for(let i=0;i<8;i++)for(let j=0;j<10;j++){
  const x=-2.5+i*.625,z=-3.125+j*.625;
  if((i+j)%2===0)d(x,0,z,x+.625,.0125,z+.625,43);
  if(i&&j)d(x-.075,.0125,z-.075,x+.075,.025,z+.075,55)[8]=.11;
 }
 fit(s,f,d,'trim',0,6,'Marble and slate checkerboard');
 for(let l=0;l<3;l++)for(const k of sides){
  const z=k*4.4125,side=k<0?0:2;
  for(const x of [-1.6875,1.1375]){
   const p=at(f,x,floors[l]+1.425,z,side);
   if(!l&&x>0)coastalPrint(p,2.125,1.325,k<0);
   else shoreStudy(p,-.5625,0,1.125,.9375,(2*l+(k<0?0:1)+(x>0?3:0))%6);
   if(!l){
    const r=x>0?1.0625:.5625,t=x>0?1.325:.9375;
    for(const a of [-r-.05,r])p(a,-.05,0,a+.05,t+.05,.1,55);
    for(const b of [-.05,t])p(-r,b,0,r,b+.05,.1,55);
    p(-.15,-.1625,0,.15,-.0875,.0375,55);
    p(-.0375,t+.15,0,.0375,t+.2,.225,55);
    p(-r*.6,t+.125,.1875,r*.6,t+.2125,.275,55);
    p(-r*.55,t+.1,.2,r*.55,t+.125,.2625,18);
   }
   fit(s,f,p,'trim',l,bay(x,z),'Gallery watercolour');
  }
  for(const x of [-5.325,5.7375]){
   const p=at(f,x,floors[l]+2.1625,z,side);
   p(-.1,-.275,0,.1,.225,.05,55);
   p(-.0375,-.1875,.05,.0375,-.125,.25,55);
   cylinder(p,0,-.125,.1875,.1,.075,55,6);
   cylinder(p,0,-.05,.1875,.1,.2375,18,8);
   cylinder(p,0,.1875,.1875,.1125,.0375,55,6);
   fit(s,f,p,'fixture',l,bay(x,z),'Gilt wall sconce');
  }
 }
}
function partition(s,f,l,x,z,side,a,b,centre){
 const d=at(f,x,floors[l],z,side),h=floors[l+1]-floors[l]-.25;
 const u=centre-.975,v=centre+.975,t=2.55;
 for(const [left,right] of [[a,u],[v,b]]){
  d(left,0,-.0875,right,h,.0875,49);
  for(const k of sides){
   const face=(y,Y,r,m)=>d(left,y,k>0?.0875:-r,right,Y,k>0?r:-.0875,m);
   face(0,.1625,.15,40);face(.1625,.9375,.1125,8);face(.9375,1,.15,40);
   face(1,1.0375,.1375,55);face(h-.1625,h,.175,41);
   const n=Math.floor((right-left)/.75);
   for(let j=1;j<=n;j++){
    const w=(right-left)/n,p=left+(j-1)*w;
    d(p+.0875,.275,k>0?.1125:-.125,p+w-.0875,.825,k>0?.125:-.1125,40);
   }
  }
 }
 d(u,t,-.0875,v,h,.0875,49);
 for(const p of [u,v-.1125]){
  d(p,0,-.1625,p+.1125,t,.1625,41);
  d(p-.025,0,-.175,p+.1375,.25,.175,28);
 }
 d(u-.075,t-.15,-.175,v+.075,t,.175,41);
 d(u-.1375,t,-.2,v+.1375,t+.0875,.2,28);
 fit(s,f,d,'wall',l,bay(x,z),'Panelled passage');
}
function rooms(s,f,l){
 for(const k of sides){
  partition(s,f,l,0,4.5*k,0,-6.4,spine,-3.475);
  partition(s,f,l,0,4.5*k,0,spine,7.9,3.625);
  partition(s,f,l,spine,0,3,k<0?-12.9:4.5,k<0?-4.5:12.9,6.075*k);
 }
}

// A tiered electrolier hung directly from its own ceiling bay. Suspended
// prisms use actual glass and the candle sleeves carry the lamp emission.
function chandelier(s,f,l,x,z,large=false){
 const y=floors[l]-.25,d=at(f,x,y,z);
 const stem=large?3.475:.7375;
 if(large){
  cylinder(d,0,-.05,0,.95,.05,12,24);
  cylinder(d,0,-.0875,0,.875,.0375,55,24,.8125);
  cylinder(d,0,-.125,0,.5,.075,28,16);
  cylinder(d,0,-.2125,0,.2875,.0875,55,12);
  // Graduated glass balusters break up the long suspension rod.
  for(const b of [-1.225,-2.85]){
   cylinder(d,0,b,0,.1375,.075,55,8);
   cylinder(d,0,b+.075,0,.1,.2375,10,8);
   cylinder(d,0,b+.3125,0,.075,.0875,55,6);
  }
 }
 cylinder(d,0,-.075,0,.275,.075,55,8);
 d(-.0375,-stem-.575,-.0375,.0375,-.075,.0375,55);
 for(let j=0;j<(large?2:1);j++){
  const a=-stem-j*.5,r=large?(j?1.1625:.725):.625;
  cylinder(d,0,a-.1625,0,.2125,.175,55,8);
  for(let i=0;i<8;i++){
   const c=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4);
   const u=r*c,w=r*v,n=i%2?8:1;
   for(let m=0;m<n;m++){
    const p=m/n,q=(m+1)/n;
    d(Math.min(u*p,u*q)-.025,a-.075,Math.min(w*p,w*q)-.025,
     Math.max(u*p,u*q)+.025,a-.025,Math.max(w*p,w*q)+.025,55);
   }
   d(u-.075,a-.025,w-.075,u+.075,a+.05,w+.075,55);
   d(u-.0375,a+.05,w-.0375,u+.0375,a+.175,w+.0375,39);
   const light=d(u-.05,a+.175,w-.05,u+.05,a+.3,w+.05,18);
   light[10]=4;light[8]=.085;
   if(large){
    d(u-.025,a+.3,w-.025,u+.025,a+.3625,w+.025,18)[10]=4;
    // Faceted swags running from one bobeche to the next. The lower
    // basket dips further into the double-height void at mid-span.
    const point=t=>[r*Math.cos((i+t)*Math.PI/4),a-.05-(j?.25:.15)*4*t*(1-t),
     r*Math.sin((i+t)*Math.PI/4)];
    // Butt the facets along the longer axis of each arc.
    const dx=i%4===0||i%4===3?S:0,dz=S-dx;
    for(let t=0;t<6;t++){
     const [x0,y0,z0]=point(t/6),[x1,y1,z1]=point((t+1)/6);
     d(Math.min(x0,x1)-dx,Math.min(y0,y1)-S,Math.min(z0,z1)-dz,
      Math.max(x0,x1)+dx,Math.max(y0,y1)+S,Math.max(z0,z1)+dz,10)[8]=.04;
    }
    const [px,py,pz]=point(.5);
    d(px-.025,py-.1125,pz-.025,px+.025,py,pz+.025,55);
    d(px-.05,py-.2125,pz-.05,px+.05,py-.1125,pz+.05,10);
    d(px-.025,py-.275,pz-.025,px+.025,py-.2125,pz+.025,10);
   }
   for(const b of [.65,.975]){
    const t=a-.225-b*.125;
    d(u*b-.025,t,w*b-.025,u*b+.025,a-.075,w*b+.025,10);
    d(u*b-.05,t-.075,w*b-.05,u*b+.05,t,w*b+.05,55);
   }
  }
 }
 cylinder(d,0,-stem-.7,0,.125,.125,55,8);
 if(large){
  cylinder(d,0,-stem-.8375,0,.1875,.1375,10,10);
  cylinder(d,0,-stem-.925,0,.1125,.0875,55,8);
  cylinder(d,0,-stem-1.05,0,.0625,.125,10,6);
 }
 fit(s,f,d,'fixture',l,bay(x,z),large?'Crystal foyer chandelier':'Banquet chandelier');
}

// Each length of ridge has a constant width. A dormer or flue interrupts
// just that length. Keep deck, slate and optional gable in course order,
// ridge first, as required by slateProfile and by the fracture worker.
function pitch(s,f,l,x,X,y,z,k,n,run,rise,first,last,gable,tag){
 const d=at(f,0,y,z);
 for(let i=first;i<last;i++){
  const a=k<0?-(i+1)*run:i*run,b=a+run,h=(n-1-i)*rise;
  d(x,h,a,X,h+.1375,b,8)[8]=.42;
  d(x,h+.1375,a,X,h+.175,b,43);
  if(gable&&h>0)d(gable,0,a,gable+.225,h,b,7);
 }
 const part=d.send(s,'roof',f,l,bay((x+X)/2,z+k*run*(first+last)/2),{tag});
 part.stock=true;
 part.surface=slateProfile(part,last-first,y+(n-last)*rise,rise,k);
 part.surface.verge=gable?28:43;
}
// Match the midpoint of every stepped gable course. The narrow return
// meets the opposite rake at the centre of the crown.
function rake(s,f,x,y,z,k,n,run,rise,l){
 const {band,send}=pitchedRoof({s,f}),portico=l===2;
 const width=(n-.5)*run,top=y+(n-1)*rise,tip=run*.5;
 const edge=(a,b,r,w)=>[x-b,z+(k<0?-r:r-w),x-a,z+(k<0?w-r:r)];
 if(portico)band(y,top,n-1,edge(0,.0375,width,width),edge(0,.0375,tip,tip),28,1);
 const start=portico?.0375:0;
 for(const [a,b,m,courses] of [[start,.125,51,portico?4:2],[.125,.2125,28,portico?3:1]]){
  const w=courses*run,shoulder=top-courses*rise;
  band(y,shoulder,n-1-courses,edge(a,b,width,w),edge(a,b,w+tip,w),m,.65);
  band(shoulder,top,courses,edge(a,b,w+tip,w),edge(a,b,tip,tip),m,.65);
 }
 send('trim',l,bay(x,z+k*width*.5),portico?'Limestone pediment and rake':'Gable drip moulding');
}
function crest(s,f,x,X,y,z,l){
 const d=at(f,0,y,z);
 d(x,0,-.1125,X,.0625,.1125,43);
 d(x,.0625,-.0625,X,.1125,.0625,24)[8]=.11;
 d.send(s,'roof',f,l,bay((x+X)/2,z),{tag:'Copper ridge roll'});
}
// The clock, pavilion vents and bronze sunburst share the same carved
// surround. Chords keep the metalwork recessed behind the stone lip.
function roundel(s,f,x,y,z,l,r){
 const d=at(f,x,y,z,3),n=32,vent=z!==0,clock=l===3&&!vent;
 for(let i=0;i<n;i++){
  const a=r*(2*i/n-1),b=a+2*r/n,t=(a+b)/2;
  const radius=q=>Math.sqrt(Math.max(0,(r*q)**2-t*t));
  const u=radius(1),v=radius(.8),w=radius(.67),p=radius(.22);
  d(-u,a,0,u,b,.0875,28);
  if(v)d(-v,a,.0875,v,b,.1375,55);
  if(w)d(-w,a,.1375,w,b,.175,vent?29:clock?33:35);
  if(vent&&w&&i%3===0)d(-w,a,.175,w,b,.225,41);
  if(p&&!vent)d(-p,a,.175,p,b,.25,55);
  if(w)for(const k of sides){
   const t0=k>0?w:-v,t1=k>0?v:-w;
   d(t0,a,.1375,t1,b,.2,28);
  }
 }
 if(!vent)for(let j=0;j<12;j++){
  const u=Math.cos(j*Math.PI/6)*r,v=Math.sin(j*Math.PI/6)*r;
  for(let i=clock?5:2;i<6;i++){
   const a=i*.1,b=a+.1;
   d(Math.min(a*u,b*u)-.025,Math.min(a*v,b*v)-.025,.175,
    Math.max(a*u,b*u)+.025,Math.max(a*v,b*v)+.025,.2125,55);
  }
 }
 if(clock){
  d(-.0375,0,.2125,.0375,.425,.2625,39);
  for(let i=0;i<6;i++)d(.05*i,.025*i-.025,.2125,.05*i+.075,.025*i+.05,.2625,39);
 }
 fit(s,f,d,'trim',l,bay(x,z),vent?'Louvred oculus':clock?'Estate clock':'Bronze sunburst');
}
function portico(s,f){
 const y=floors[2];
 for(const k of sides){
  const d=at(f,0,y,0,3),a=k>0?0:-8.375,b=k>0?8.375:0;
  d(a,-.25,10.25,b,-.125,10.3625,51);
  d(a,-.125,10.25,b,0,10.4375,28);
  d(a,-.3125,9.9875,b,-.25,10.325,28);
  d(a,-.1875,10.3625,b,-.15,10.3875,55);
  d(a,-.05,10.4375,b,0,10.475,51);
  d(a,0,9.25,b,.2625,10.3125,28)[8]=.31;
  d(a,.025,10.3125,b,.0875,10.375,51);
  d(a,.2625,9.25,b,.375,10.4875,28);
  d(a,.375,9.25,b,.4375,10.5625,51);
  for(let j=0;j<26;j++){
   const u=a+j*.3125+.1875;
   d(u,.0875,10.3125,u+.1375,.2625,10.425,28);
  }
  fit(s,f,d,'trim',2,bay(porch,k*4),'Dentilled entablature');
  pitch(s,f,2,-10.6625,-7.3625,y+.4375,0,k,42,.2,.0625,0,42,-10.3125,'Portico pediment');
  rake(s,f,-10.3125,y+.4375,0,k,42,.2,.0625,2);
  // Shallow stone festoons hang from bronze pins beside the sunburst.
  const relief=at(f,-10.35,y+.4375,0,3);
  const drop=t=>1.05-.25*t-1.95*t*(1-t);
  for(let j=0;j<24;j++){
   const t=(j+.5)/24,u=k*(1+3*t),v=drop(t),r=.0625+.3*t*(1-t);
   relief(u-.0625,v-r,0,u+.0625,v+r,j%3?.1:.075,28);
  }
  for(const t of [0,1]){
   const u=k*(1+3*t),v=drop(t);
   relief(u-.075,v-.25,0,u+.075,v+.1,.1,51);
   relief(u-.1125,v-.1125,.1,u+.1125,v+.1125,.15,28);
   relief(u-.05,v-.05,.15,u+.05,v+.05,.175,55);
  }
  fit(s,f,relief,'trim',2,bay(porch,k*2.5),'Carved limestone festoon');
  // A recessed, stepped surround continues across the gallery joint.
  const p=at(f,front,floors[1],0,3);
  p(a,-.25,0,b,-.15,.0625,51);
  p(a,-.15,0,b,-.05,.1125,28);
  p(a,-.05,0,b,0,.1625,28);
  fit(s,f,p,'trim',1,bay(front,k*4),'Portico string course');
  balustrade(s,f,2,-10.075,k*10.8125,3,-2.375,2.375,true);
  balustrade(s,f,2,0,k*13.0875,0,-9.95,-6.875,true);
  balustrade(s,f,2,0,k*8.5625,0,-9.95,-6.875,true);
  balustrade(s,f,0,-10.075,k*10.8125,3,-2.375,2.375,true);
  balustrade(s,f,0,-10.075,k*5.975,3,-1.6875,1.6875,true);
 }
 crest(s,f,-10.6625,-7.3625,y+.4375+41*.0625+.175,0,2);
 roundel(s,f,-10.35,y+1.5625,0,2,.8375);
}
function dormer(s,f,x,X,k){
 // Flush lead apron passing between the two surviving strips of roof.
 const d=at(f,(x+X)/2,floors[3],k*12.8,k<0?2:0),r=(X-x)/2;
 const y=.575;
 d(-r,0,-1.925,r,y,0,24)[8]=.064;
 for(const u of [-r,r-.1125]){
  d(u,y,-1.925,u+.1125,1.6875,0,24)[8]=.066;
  d(u,y,0,u+.1125,1.6875,.0875,35)[8]=.054;
 }
 d(-r,y,-.15,r,y+.1,.125,28);
 d(-r,1.575,-.1375,r,1.6875,.0875,24)[8]=.09;
 d(-r-.125,1.6875,-2.075,r+.125,1.7625,.2,24)[8]=.09;
 d(-r-.1,1.7625,-2.1,r+.1,1.8375,.1625,35)[8]=.028;
 for(let i=-2;i<=2;i++)d(i*.3-.025,1.8375,-2.1,i*.3+.025,1.8875,.1625,24)[8]=.12;
 d(-r+.1125,y+.1,-.0875,r-.1125,1.575,-.0625,10);
 for(const u of [-.2,.2])d(u-.025,y+.1,-.0625,u+.025,1.575,.0125,41);
 d(-r+.1125,1.0875,.0125,r-.1125,1.1375,.05,41);
 venetianBlinds(d,-r+.1125,y+.1,r-.1125,1.575,-.0875,.075,
  {lift:k*x>0?.4:.62,tilt:-.34},41,35);
 fit(s,f,d,'sash',3,bay(x,k*12),'Standing-seam copper dormer');
}
function chimney(s,f,k){
 const d=at(f,-4.75,floors[3],k*10);
 // Two open clay liners share the breast, with through holes in the cap.
 for(const [a,b,r,t,m] of [[0,3.4,.4875,.525,7],[3.4,3.55,.55,.5875,26],
  [3.55,3.9375,.4875,.525,7],[3.9375,4.075,.5875,.625,28],[4.075,4.1875,.55,.5875,26]]){
  for(const z of [-t,.4])d(-r,a,z,r,b,z<0?-.4:t,m);
  for(const x of [-r,.1875])d(x,a,-.4,x<0?-.1875:r,b,.4,m);
  d(-.1875,a,-.075,.1875,b,.075,m);
 }
 for(const z of [-.2375,.2375]){
  cylinder(d,0,4.1875,z,.2125,.4125,7,10,.1375);
  cylinder(d,0,4.6,z,.2375,.1,26,12,.1375);
 }
 fit(s,f,d,'wall',3,bay(-4.75,k*10),'Twin-flue brick chimney');
}
function roof(s,f){
 const y=floors[3];
 // A wide centre gable and two lower, steeper pavilion roofs. Their
 // eaves meet on the valley lines. The stacks replace the ridge stock.
 for(const centre of [0,-10,10]){
  const n=centre?20:26,run=centre?.175:.25,rise=centre?.1:.125;
  const edges=centre?[-7.2,-5.2375,-4.2625,-2.75,-1.25,1.5,3,5.25,6.75,8.7]:
   [-7.2,-3.65,spine,3.875,8.7];
  for(let j=0;j+1<edges.length;j++){
   const x=edges[j],X=edges[j+1],stack=centre&&j===1;
   const gable=!j?front:X===8.7?back-.225:0;
   for(const k of sides){
    const copper=centre*k>0&&(j===3||j===5||j===7);
    pitch(s,f,3,x,X,y,centre,k,n,run,rise,stack?3:0,copper?5:n,gable,'Slate gable');
    if(copper){
     pitch(s,f,3,x,X,y,centre,k,n,run,rise,16,n,0,'Slate apron');
     dormer(s,f,x,X,k);
    }
   }
   if(!stack)crest(s,f,x,X,y+(n-1)*rise+.175,centre,3);
  }
  for(const k of sides)rake(s,f,front,y,centre,k,n,run,rise,3);
  if(centre)chimney(s,f,Math.sign(centre));
  roundel(s,f,front,y+(centre?.75:1.25),centre,3,centre?.525:.875);
 }
 for(const k of sides){
  const d=at(f,0,y,0);
  for(const z of [6.5*k,13.5*k]){
   d(-7.2,-.0625,z-.1375,8.7,0,z+.1375,43);
   if(Math.abs(z)>10){
    d(-7.2,-.1375,z-.1,8.7,-.0625,z+.1,24)[8]=.072;
    d(-7.2,-.1125,z+k*.1-.0375,8.7,.0625,z+k*.1+.0375,24)[8]=.084;
   }
  }
  fit(s,f,d,'trim',3,bay(0,k*13),'Copper gutter and valley');
 }
}

// Room fittings use the same small set of local, room-facing pens. A
// piece on a rug starts at the top of the pile, never inside the floor.
function rug(s,f,x,z,w,h,l){
 const d=at(f,x,floors[l],z);
 let a=w/2,b=h/2;
 for(const [t,m] of [[.05,40],[.075,39],[.1375,33],[.0375,63],[.0625,39]]){
  for(const k of sides){
   const u=k<0?-a:a-t,v=k<0?-b:b-t;
   d(-a,0,v,a,.025,v+t,m);
   d(u,0,-b+t,u+t,.025,b-t,m);
  }
  a-=t;b-=t;
 }
 d(-a,0,-b,a,.025,b,38);
 // Concentric lozenges and a stepped palmette at each corner.
 for(let i=-10;i<10;i++){
  const n=10-Math.abs(i+.5),r=a*n/15,t=b/15;
  d(-r,.025,t*i,r,.0375,t*(i+1),33);
  if(n>2.5)d(-r*.65,.0375,t*i,r*.65,.05,t*(i+1),n>7?38:39);
 }
 for(const k of sides)for(const v of sides){
  const u=k*(a-.2875),w=v*(b-.2875);
  d(u-.2125,.025,w-.075,u+.2125,.0375,w+.075,39);
  d(u-.075,.025,w-.2125,u+.075,.0375,w+.2125,39);
 }
 furnishing(s,f,d,l,'Persian medallion rug');
}
function chair(s,f,x,z,l,side,leather=false,lift=0){
 const d=at(f,x,floors[l]+lift,z,side),r=leather?.45:.2875;
 for(const k of sides)for(const v of sides){
  const a=k*(r-.075),b=v*(r-.075);
  d(a-.0375,0,b-.0375,a+.0375,leather?.225:.425,b+.0375,40);
 }
 if(leather){
  d(-r,.225,-r,r,.3125,r,40);
  d(-r,.3125,-r,r,1.1,-r+.1625,40)[8]=.185;
  d(-r+.0625,.55,-r+.1625,r-.0625,1.025,-r+.25,8)[8]=.12;
  d(-r+.125,.3125,-r+.1625,r-.125,.5375,r,40)[8]=.175;
  for(const k of sides){
   const u=k*(r-.0625);
   d(u-.0625,.3125,-r+.1625,u+.0625,.675,r-.025,40)[8]=.16;
   d(u-.075,.675,-r+.1625,u+.075,.7375,r,8);
   for(let j=0;j<5;j++)d(u-.025,.35+j*.075,r-.025,u+.025,.3875+j*.075,r,55);
  }
  for(let j=-1;j<=1;j++)for(const y of [.6625,.9])
   d(j*.2125-.025,y,-r+.25,j*.2125+.025,y+.0375,-r+.2625,40);
 }else{
  d(-r,.425,-r,r,.5125,r,46);
  for(const k of sides){
   const u=k*(r-.05);
   d(u-.0375,.5125,-r,u+.0375,1.125,-r+.075,40);
  }
  d(-r,.9875,-r,r,1.0875,-r+.075,9);
  for(let j=-1;j<=1;j++)d(j*.1-.025,.5125,-r+.0125,j*.1+.025,.9875,-r+.0625,40);
 }
 furnishing(s,f,d,l,leather?'Nailhead leather armchair':'Banquet chair');
}
function dresser(s,f,x,z,l,side,w,tag){
 const d=at(f,x,floors[l],z,side),r=w/2;
 d(.075-r,0,.05,r-.075,.1125,.4625,40);
 d(-r,.1125,0,r,.85,.525,8);
 const count=Math.ceil(w/.875);
 for(let j=0;j<count;j++)for(let i=0;i<3;i++){
  const u=-r+j*w/count,v=.1375+i*.2375;
  d(u+.025,v,.525,u+w/count-.025,v+.2,.5625,40);
  const a=u+w/(2*count);
  d(a-.1125,v+.1,.5625,a+.1125,v+.1375,.6125,55);
 }
 d(-r-.0375,.85,-.025,r+.0375,.925,.6125,l?9:28);
 furnishing(s,f,d,l,tag);
}
function shelves(s,f,x,z,l,side,seed){
 const d=at(f,x,floors[l],z,side),h=floors[l+1]-floors[l]-.25,w=.7625;
 d(-w,0,0,w,h,.0625,40);d(-w,0,.0625,w,.4125,.3875,40);
 for(const k of sides){
  const u=k<0?-w:w-.075;
  d(u,.4125,.0625,u+.075,h,.375,8);
  d(u,.4125,.375,u+.075,h,.4,9);
 }
 const pitch=(h-.525)/8,colors=[40,60,33,48,38,46,63,39];
 for(let i=0;i<8;i++){
  const y=.4125+pitch*i;
  d(.075-w,y,.0625,w-.075,y+.05,.3875,9);
  let a=.0875-w;
  for(let j=0;a<w-.16;j++){
   const b=Math.min(w-.075,a+.0625+.1*hash(seed,i,j));
   const t=y+.225+.3*pitch*hash(j,seed,i),m=colors[(seed+5*i+3*j)%colors.length];
   const face=.3+.05*hash(j,i,seed);
   d(a,y+.05,.0625,b,t,face,m)[8]=.22;
   if(j%3)d(a+.0125,t-.0875,face,b-.0125,t-.0625,face+.0125,j%2?55:57)[8]=.075;
   a=b;
  }
 }
 d(-w-.025,h-.1125,.0625,w+.025,h,.4375,40);
 furnishing(s,f,d,l,'Floor-to-ceiling library');
}
function fireplace(s,f,x,z,l,side){
 const d=at(f,x,floors[l],z,side),h=floors[l+1]-floors[l]-.25;
 d(-1.3,0,0,1.3,.1375,.975,43);
 d(-1.1,.1375,0,1.1,1.2875,.0875,19);
 for(const k of sides){
  const u=k<0?-1.0875:.725;
  d(u,.1375,.0875,u+.3625,1.2875,.5375,28);
  d(u-.0375,.1375,.5375,u+.4,.325,.625,51);
  for(let j=0;j<3;j++)d(u+.05+j*.1,.325,.5375,u+.1+j*.1,1.2,.5875,28);
  const t=k*.45;
  d(t-.0375,.1375,.1125,t+.0375,.25,.6625,29);
  d(t-.05,.25,.575,t+.05,.5125,.675,55);
 }
 d(-1.125,1.2,.0875,1.125,1.425,.6,28);
 d(-1.225,1.425,0,1.225,1.525,.6875,40);
 d(-.975,1.525,0,.975,h,.3125,7);
 fireLog(d,0,.25,.2625,1.125,true);fireLog(d,0,.25,.45,1.025);fireLog(d,0,.375,.3625,.975,true);
 for(let j=-3;j<=3;j++){
  const u=j*.1625;
  d(u-.05,.5,.2875,u+.05,.55+.1625*hash(j,2,3),.3875,18)[8]=.047;
 }
 fit(s,f,d,'wall',l,bay(x,z),'Carved limestone fireplace');
 const art=at(f,x,floors[l]+1.775,z+.3125);
 coastalPrint(art,1.675,1.275,true);
 fit(s,f,art,'trim',l,bay(x,z),'Montauk Point overmantel');
}
function library(s,f){
 for(let j=0;j<3;j++)shelves(s,f,-.775,-8.5-1.5625*j,0,3,8+j);
 shelves(s,f,-2.3,-12.9,0,0,17);
 fireplace(s,f,-4.7,-12.9,0,0);
 rug(s,f,-4.15,-9.625,4.35,4.375,0);
 for(const x of [-5.5,-2.825])chair(s,f,x,-8.55,0,2,true,.025);
 const d=at(f,-4.2,floors[0]+.05,-9.95);
 for(const x of [-.55,.55])for(const z of [-.45,.45])d(x-.0375,0,z-.0375,x+.0375,.425,z+.0375,40);
 d(-.6625,.425,-.5625,.6625,.5,.5625,9);
 coffeeTable(d,-.0875,.5,-.325,35,34);
 furnishing(s,f,d,0,'Open atlas and coffee');
 const p=at(f,-7.7375,floors[0],-10.65);
 // A brass meridian and an oak cradle carry the cartographer's globe.
 for(const [y,r,h,m] of [[0,.45,.0875,40],[.0875,.1125,.5375,8],[.625,.25,.1,55]])
  cylinder(p,0,y,0,r,h,m,8);
 for(let j=0;j<14;j++){
  const y=.725+j*.0625,t=(j+.5)/7-1,r=.4375*Math.sqrt(1-t*t);
  cylinder(p,0,y,0,r,.0625,j===6?55:j%5===1?35:33,10);
 }
 cylinder(p,0,1.1375,0,.525,.05,55,18,.45);
 for(const k of sides)p(-.025,.6375,k*.475-.025,.025,1.1375,k*.475+.025,55);
 p(-.025,.625,-.5,.025,.675,.5,55);
 furnishing(s,f,p,0,'Library globe');
 const lamp=at(f,-6.075,floors[0],-6.875);
 floorLamp(lamp,0,0,11);furnishing(s,f,lamp,0,'Brass reading lamp');
}
function dining(s,f){
 const x=-3.9875,z=9.375,d=at(f,x,floors[0],z);
 for(const k of sides){
  const u=1.65*k;
  d(-.575,0,u-.1875,.575,.125,u+.1875,40);
  d(-.1625,.125,u-.15,.1625,.625,u+.15,8);
  d(-.575,.625,u-.1875,.575,.725,u+.1875,40);
 }
 d(-.075,.225,-1.5,.075,.325,1.5,40);
 d(-.7125,.725,-2.2,.7125,.825,2.2,40);
 d(-.775,.825,-2.25,.775,.8875,2.25,9);
 d(-.2125,.8875,-2.225,.2125,.9,2.225,38);
 // Ten independent seats, with a service of blue-rimmed china.
 function place(u,v){
  cylinder(d,u,.9,v,.175,.025,34,7);
  cylinder(d,u,.925,v,.1625,.0125,33,7);
  cylinder(d,u,.9375,v,.1375,.0125,34,7);
  const t=u===0?1:0;
  for(const k of sides){
   const a=u+(t?k*.2125:0),b=v+(t?0:k*.2125);
   d(a-(t?.0125:.125),.8875,b-(t?.125:.0125),a+(t?.0125:.125),.9125,b+(t?.125:.0125),54);
  }
  const a=u+(t?.25:-Math.sign(u)*.175),b=v+(t?-.1875:.25);
  d(a-.0375,.8875,b-.0375,a+.0375,.9125,b+.0375,54);
  d(a-.0125,.9125,b-.0125,a+.0125,1.0125,b+.0125,54);
  d(a-.05,1.0125,b-.05,a+.05,1.125,b+.05,10);
 }
 for(const k of sides){
  for(const v of [-1.5,-.5,.5,1.5]){
   place(k*.5125,v);chair(s,f,x+k*1.0375,z+v,0,k<0?1:3);
  }
  place(0,1.975*k);chair(s,f,x,z+2.5375*k,0,k<0?0:2);
  const v=k*.95;
  cylinder(d,0,.9,v,.125,.0375,55,6);
  d(-.025,.9375,v-.025,.025,1.15,v+.025,55);
  d(-.05,1.15,v-.05,.05,1.35,v+.05,39);
  d(-.025,1.35,v-.025,.025,1.4125,v+.025,18);
 }
 houseplant(d,0,.9,0,34);
 furnishing(s,f,d,0,'Banquet table and place settings');
 dresser(s,f,-.775,10,0,3,3.625,'Dining sideboard');
 const art=at(f,-.6875,2.1,10,3);
 coastalPrint(art,2.55,1.375,false);fit(s,f,art,'trim',0,12,'Regatta painting');
}
function gardenDining(s,f){
 const {band,send}=pitchedRoof({s,f});
 for(const k of sides){
  const x=9.25,z=6*k,y=.275,id=bay(x,z),p=at(f,0,0,z);
  // Striped canvas springs from the masonry above each garden arch.
  // Each panel follows the same rake, down to its own scalloped hem.
  p(back,4.1,-1.875,8.65,4.2125,1.875,35)[8]=.075;
  p(10.4875,3.325,-1.85,10.5625,3.4,1.85,55);
  for(let j=0;j<9;j++){
   const a=-1.8+.4*j,b=a+.4,m=j%2?39:60;
   const edge=u=>[u,z+a,u+.15,z+b];
   band(3.4,4.1,16,edge(10.4125),edge(8.45),m,.035);
   p(10.5625,3.2,a,10.5875,3.4,b,m)[8]=.105;
   p(10.5625,3.1375,a+.05,10.5875,3.2,b-.05,m)[8]=.105;
   p(10.5625,3.1125,a+.1125,10.5875,3.1375,b-.1125,m)[8]=.105;
  }
  send('awning',1,id,'Green and ivory garden canopy');
  fit(s,f,p,'trim',1,id,'Scalloped valance and brass roller');
  const d=at(f,x,y,z);
  for(const [b,t,r,m] of [[0,.0625,.3,29],[.0625,.15,.1375,55],[.15,.675,.0625,29],
   [.675,.7375,.25,29],[.7375,.8,.5625,40],[.8,.8375,.575,28]])
   cylinder(d,0,b,0,r,t-b,m,r>.4?16:8);
  for(const side of sides){
   const v=side*.3625;
   cylinder(d,0,.8375,v,.1375,.025,34,8);
   coffeeCup(d,0,.8625,v,35);
   d(.1625,.8375,v-.1,.275,.8625,v+.1,39);
   d(.2,.8625,v-.1,.225,.875,v+.1,35);
   chair(s,f,x,z+side*.875,0,side<0?0:2,false,y-floors[0]);
  }
  const bowl=at(f,x,y+.8375,z);
  fruitBowl(bowl,34);
  furnishing(s,f,d,0,'Marble garden table and demitasses');
  furnishing(s,f,bowl,0,'Orchard fruit on porcelain');
 }
}
function kitchen(s,f){
 const y=floors[0],d=at(f,-.425,y,10.325,1);
 // The sink island, taps, extractor, range and French-door refrigerator
 // come from the court's residential kit. The prep island faces the sink.
 kitchenSet(d,0,0,0);
 furnishing(s,f,d,0,'Chef’s kitchen and sink island');
 const p=at(f,5.125,y,9.875,1);
 p(-1.65,0,-.425,1.65,.125,.425,40);
 p(-1.725,.125,-.475,1.725,.875,.475,35)[8]=.07;
 for(let j=0;j<5;j++){
  const a=-1.6875+.675*j;
  p(a,.15,-.525,a+.6375,.85,-.475,40);
  p(a+.0375,.1875,-.5375,a+.6,.8125,-.525,8);
  p(a+.1875,.7125,-.575,a+.45,.75,-.5375,55);
 }
 p(-1.8,.875,-.5875,1.8,.9625,.5875,28);
 p(-.525,.9625,-.3375,.45,1,.3375,9);
 p(-.375,1,-.025,.05,1.025,.075,54);
 p(.05,1,-.025,.3,1.05,.0375,40);
 furnishing(s,f,p,0,'Marble prep island');
 const bowl=at(f,5.125,y+.9625,11.0125);
 fruitBowl(bowl,34);furnishing(s,f,bowl,0,'Fruit compote');
 dresser(s,f,6.1,4.675,0,0,2.55,'Coffee bar');
 const coffee=at(f,6.1,y+.925,4.9875);
 coffeeMaker(coffee,54);furnishing(s,f,coffee,0,'Stainless coffee machine');
 const rack=at(f,5.125,floors[1]-.25,9.875,1);
 for(const u of [-1.125,1.125])rack(u-.025,-.6625,-.025,u+.025,0,.025,11);
 rack(-1.35,-.7625,-.0625,1.35,-.6625,.0625,29);
 for(let j=-2;j<=2;j++){
  const u=j*.55;
  rack(u-.025,-.9875,-.025,u+.025,-.7625,.025,55);
  cylinder(rack,u,-1.175,0,j%2?.1625:.2125,.1875,24,9);
  cylinder(rack,u,-1.2,0,j%2?.1625:.2125,.025,54,9);
 }
 fit(s,f,rack,'fixture',1,13,'Hanging copper pans');
}
function billiards(s,f){
 const d=at(f,3.825,floors[0],-9.5);
 for(const k of sides)for(const v of sides){
  const x=k*1.4,z=.7*v;
  d(x-.1125,0,z-.1125,x+.1125,.6125,z+.1125,40);
  d(x-.1375,.1,z-.1375,x+.1375,.175,z+.1375,55);
 }
 d(-1.825,.6125,-1,1.825,.75,1,40);
 d(-1.7,.75,-.8625,1.7,.8,.8625,60);
 for(const k of sides){
  d(-1.825,.75,k*.9375-.075,1.825,.9,k*.9375+.075,8);
  d(k*1.7625-.0625,.75,-.8625,k*1.7625+.0625,.9,.8625,8);
  for(const x of [-1.675,0,1.675])cylinder(d,x,.9,k*.9,.0875,.0125,37,6);
 }
 for(let j=0;j<5;j++)for(let i=0;i<=j;i++){
  const x=.55+.0875*j,z=(i-j*.5)*.0875;
  cylinder(d,x,.8,z,.0375,.075,[32,33,23,35,56][(i+j)%5],4);
 }
 cylinder(d,-1,.8,0,.0375,.075,34,4);
 furnishing(s,f,d,0,'Billiard table');
 const p=at(f,3.825,floors[1]-.25,-9.5);
 for(const x of [-1,1])p(x-.025,-.7,-.025,x+.025,0,.025,55);
 p(-1.2,-.7625,-.0375,1.2,-.7,.0375,55);
 for(const x of [-1,0,1]){
  for(let j=0;j<4;j++)cylinder(p,x,-.825-.0625*j,0,.125+j*.075,.0625,35,10);
  cylinder(p,x,-1.05,0,.3,.0375,18,10);
 }
 fit(s,f,p,'fixture',1,1,'Green billiard lights');
 dresser(s,f,-.425,-10.125,0,1,3,'Walnut drinks cabinet');
 for(const x of [1.5,5.875])chair(s,f,x,-6,0,2,true);
 const cues=at(f,6.475,floors[0],-4.5875,2);
 for(const y of [.35,1.6])cues(-.625,y,0,.625,y+.075,.175,40);
 for(let j=-3;j<=3;j++){
  const x=j*.15;
  cues(x-.025,.425,.075,x+.025,1.6,.125,9);
  cues(x-.025,1.675,.075,x+.025,1.925,.125,39);
 }
 fit(s,f,cues,'trim',0,3,'Cue rack');
}
function bed(s,f,l,x,z,side,master,accent){
 const d=at(f,x,floors[l],z,side),r=master?1.2:.975;
 for(const k of sides){
  const u=k*(r-.0625);
  for(const v of [.0875,2.325]){
   d(u-.0625,0,v-.0625,u+.0625,master?2.7125:.45,v+.0625,40);
   if(master){
    d(u-.0875,2.7125,v-.0875,u+.0875,2.825,v+.0875,55);
    d(u-.05,2.825,v-.05,u+.05,2.925,v+.05,9);
   }
  }
  if(master)d(u-.05,2.6,.15,u+.05,2.7125,2.2625,9);
 }
 if(master)for(const v of [.0875,2.325])d(.125-r,2.6,v-.05,r-.125,2.7125,v+.05,9);
 d(-r,.2125,0,r,1.3625,.1125,40);
 d(-r+.125,.6875,.1125,r-.125,1.2625,.1875,46);
 d(-r,.2125,.1125,r,.3875,2.3625,8);
 d(.125-r,.3875,.1875,r-.125,.6875,2.2625,39)[8]=.16;
 for(const k of sides){
  const u=k*r*.45,a=r*.36;
  d(u-a,.6875,.2,u+a,.825,.775,39)[8]=.085;
  d(u-a+.05,.825,.25,u+a-.05,.8875,.7,41)[8]=.085;
  d(u-.225,.8875,.25,u+.225,1.0625,.4375,accent)[8]=.07;
 }
 d(.1-r,.6875,.8,r-.1,.8,2.2875,39)[8]=.152;
 d(.1-r,.8,.8,r-.1,.8625,1.05,41)[8]=.14;
 d(.1125-r,.8,1.75,r-.1125,.85,2.225,accent)[8]=.09;
 for(const k of sides){
  const u=k*(r-.08125);
  d(u-.03125,.4375,.825,u+.03125,.8,2.2125,39)[8]=.071;
  d(u-.03125,.425,1.75,u+.03125,.85,2.225,accent)[8]=.058;
 }
 for(const v of [1.7875,2.15])d(.1125-r,.85,v,r-.1125,.8625,v+.0375,39);
 furnishing(s,f,d,l,master?'Master four-poster':'Guest suite bed');
 const a=at(f,x,floors[l],z,side);
 for(const k of sides){
  const u=k*(r+.525);
  a(u-.325,0,.05,u+.325,.65,.55,40);
  a(u-.3625,.65,0,u+.3625,.7125,.6,9);
  for(const y of [.1125,.3625]){
   a(u-.2875,y,.55,u+.2875,y+.2,.5875,8);
   a(u-.0625,y+.1,.5875,u+.0625,y+.1375,.6375,55);
  }
  readingLamp(a,u,.7125,.3125,k+3,l);
 }
 furnishing(s,f,a,l,'Bedside lamps');
 const p=at(f,x,floors[l],z,side);
 bedRug(p,-r-.4875,2.475,r+.4875,3.9625,accent);
 furnishing(s,f,p,l,'Bound bedside carpet');
}
function wardrobe(s,f,l,x,z,side,w,m){
 const d=at(f,x,floors[l],z,side);
 closet(d,w,m);
 furnishing(s,f,d,l,'Dressing cupboard');
}
function dressingRoom(s,f){
 const y=floors[1];
 for(const x of [1.125,6.425])wardrobe(s,f,1,x,-4.675,2,2,35);
 const p=at(f,-.425,y,-10.125,1);
 p(-1.9375,0,.0375,1.9375,.8375,.625,40);
 p(-2,.8375,0,2,.925,.7375,28);
 for(const x of [-1,1]){
  p(x-.55,.925,.1375,x+.55,1,.625,34);
  p(x-.0625,1,.175,x+.0625,1.2625,.25,54);
  p(x-.0625,1.2625,.175,x+.0625,1.325,.425,54);
  p(x-.625,.125,.625,x+.625,.7625,.675,9);
  p(x-.1125,.65,.675,x+.1125,.6875,.7125,55);
 }
 toiletries(p,.925,35);
 furnishing(s,f,p,1,'Double vanity');
 for(const z of [-9.125,-11.125]){
  const d=at(f,-.5125,y,z,1);mirror(d,.7375,1.4,2.8,0,55);
  fit(s,f,d,'trim',1,1,'Gilt vanity mirror');
 }
 const t=at(f,5.9,y,-10.6875,1);
 for(const k of sides)for(const v of sides){
  const u=k*.825,z=v*.375;
  t(u-.0625,0,z-.0625,u+.0625,.175,z+.0625,55);
 }
 for(let j=0;j<4;j++){
  const r=1.0125+.0375*j,b=.45+.0375*j,v=.175+.125*j;
  t(-r,v,-b,r,v+.125,-b+.1,34);
  t(-r,v,b-.1,r,v+.125,b,34);
  for(const u of [-r,r-.1])t(u,v,.1-b,u+.1,v+.125,b-.1,34);
 }
 t(-.9125,.175,-.35,.9125,.2625,.35,34);
 t(-.05,.2625,-.05,.05,.2875,.05,54);
 t(-.0375,0,.65,.0375,1.0875,.725,55);
 t(-.0375,1.0875,.225,.0375,1.1625,.725,55);
 furnishing(s,f,t,1,'Clawfoot bath');
 const rail=at(f,7.9,y+1.5,-8.3,3);towelBar(rail,.95,35);
 fit(s,f,rail,'trim',1,1,'Linen rail');
}
function suites(s,f){
 for(let l=1;l<=2;l++)for(const k of sides){
  const master=l===1&&k<0,m=master?35:l===1?33:k<0?38:46;
  const z=k*10.125;
  bed(s,f,l,-.775,z,3,master,m);
  wardrobe(s,f,l,-5.475,4.675*k,k<0?2:0,1.3875,m);
  if(l===1){
   chair(s,f,-8.05,z,l,1,true);
   const p=at(f,-8.25,floors[l],z+k*1.225);
   floorLamp(p,0,0,2);furnishing(s,f,p,l,'Suite floor lamp');
  }
  dresser(s,f,-4.7125,12.9*k,l,k<0?0:2,2.8,'Suite bureau');
  const art=at(f,-4.7125,floors[l]+1.3375,k*12.9,k<0?0:2);
  coastalPrint(art,2.125,1.4125,k<0);
  fit(s,f,art,'trim',l,bay(-4.7,z),'Coastal landscape');
  if(master){dressingRoom(s,f);continue;}
  if(k===1&&l===2){
   bed(s,f,l,-.425,z,1,false,35);
   wardrobe(s,f,l,6.175,4.675,0,2.375,35);
  }else{
   const d=at(f,1.275,floors[l],z,1);
   livingRoomSet(d,0,0,0);
   furnishing(s,f,d,l,'Suite sitting room');
   dresser(s,f,6.075,k*4.675,l,k<0?2:0,2.375,'Writing bureau');
   const pic=at(f,6.075,floors[l]+1.375,k*4.5875,k<0?2:0);
   coastalPrint(pic,1.8,1.125,true);
   fit(s,f,pic,'trim',l,bay(6,z),'Sound view');
  }
 }
}

// The upper landing opens out above the foyer. Keep the music room
// furniture well inside the ring of doors and away from both stairheads.
function musicRoom(s,f){
 const d=at(f,-3.075,floors[2],0,1);
 for(const [x,z] of [[-.675,-.2375],[.675,-.2375],[-.275,-1.825]]){
  cylinder(d,x,0,z,.0875,.075,55,6);
  d(x-.05,.075,z-.05,x+.05,.55,z+.05,56);
  d(x-.075,.55,z-.075,x+.075,.65,z+.075,56);
 }
 // Trace a grand's curved rim around the spruce soundboard. Brass
 // strings stop at the case, leaving the treble side visibly shorter.
 const curve=[.775,.775,.775,.775,.7625,.75,.7,.6125,.475,.325,.2375,.2,.175,.1125,.0125,-.1375];
 for(let j=0;j<curve.length;j++){
  const a=-.125*(j+1),b=a+.125,x=-.775+.025*Math.max(0,j-11)**1.5,X=curve[j];
  d(x,.65,a,X,.725,b,56);
  if(j<2)continue;
  d(x,.725,a,x+.0625,.975,b,56);d(X-.0625,.725,a,X,.975,b,56);
  d(x+.0625,.725,a,X-.0625,.7625,b,9);
  for(let i=0;i<15;i++){
   const u=-.675+.0875*i;
   if(u>x+.0625&&u+.0125<X-.0625)d(u,.7625,a,u+.0125,.775,b,55)[8]=.1;
  }
  if(j===15)d(x,.7625,a,X,.975,a+.0625,56);
  else{
   const next=-.775+.025*Math.max(0,j-10)**1.5;
   d(x,.725,a,next,.975,a+.0625,56);
   d(curve[j+1],.725,a,X,.975,a+.0625,56);
  }
 }
 for(const u of [-.775,.65])d(u,.725,-.25,u+.125,.85,0,56);
 d(-.7125,.725,-.325,.7125,.95,-.25,56);
 for(let i=0;i<52;i++){
  const x=-.65+i*.025;
  d(x,.725,-.25,x+.025,.7625,-.0125,34);
  if(i<51&&![1,4].includes(i%7))d(x+.0125,.7625,-.25,x+.025,.7875,-.125,56);
 }
 d(-.325,.95,-.3375,.325,1.225,-.2875,40);
 for(const u of [-.2875,.0125]){
  d(u,.9625,-.2875,u+.275,1.2125,-.275,57);
  for(let j=0;j<4;j++)d(u+.025,1+j*.05,-.275,u+.25,1.0125+j*.05,-.2625,29)[8]=.01;
 }
 d(-.0625,.125,-.375,.0625,.65,-.3125,56);
 for(const u of [-.05,0,.05])d(u-.0125,.1,-.375,u+.0125,.125,-.2,55);
 furnishing(s,f,d,2,'Ebony grand piano');
 for(const u of [-.3,.3])for(const v of [.3625,.6])
  d(u-.0375,0,v-.0375,u+.0375,.4375,v+.0375,40);
 d(-.375,.4375,.275,.375,.5375,.6875,46);
 furnishing(s,f,d,2,'Piano bench');
}

export function grandEstate(s,ox=84,oz=0){
 const f=s.frame('Sweet Hollow Grand Estate');
 f.x=cell(ox)*S;f.z=cell(oz)*S;f.fitted=true;
 // Include the new ground in an existing site's construction bounds.
 if(s.playArea){
  const b=s.playArea;
  b[0]=Math.min(b[0],f.x-20);b[3]=Math.max(b[3],f.x+11);
  b[2]=Math.min(b[2],f.z-15);b[5]=Math.max(b[5],f.z+15);
 }
 grounds(s,f);
 for(let l=0;l<3;l++){
  piers(s,f,l);
  decks(s,f,l);
  facade(s,f,l);
  rooms(s,f,l);
 }
 portico(s,f);roof(s,f);
 stair(s,f,0);stair(s,f,1);gallery(s,f);hallDetails(s,f);
 chandelier(s,f,2,-2.875,0,true);chandelier(s,f,1,-3.9875,9.375);
 library(s,f);dining(s,f);kitchen(s,f);billiards(s,f);suites(s,f);
 musicRoom(s,f);gardenUrns(s,f);gardenDining(s,f);
 return f;
}
