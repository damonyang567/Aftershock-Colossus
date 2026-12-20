// The shops face the community park, clear of the western switchyard.
// Local +X runs along the block, +Z out from the face of the shop.
// Each party wall has two leaves, one belonging to each neighbour.
import {pen,stock,gauges,cylinder,letters,bench} from '../../solid/kit.js';
import {box,dims,merge,S,subtract} from '../../solid/runs.js';
import {venetianBlinds} from '../../solid/windowKit.js';
import {raised} from '../../solid/signmaker.js';
import {mountTitle} from '../../solid/clockwork.js';
import {pitchedRoof} from './pitchedRoof.js';
import {kitchenSet,livingRoomSet,bedroomSet} from './furnishings.js';
import {coffeeCup,houseplant,library,closet,shoreStudy,mirror,toiletries,towelBar} from './interiorDetails.js';

const front=-72,grade=.3,back=-19.5,alley=front+back-2.5,spine=-12.5,foot=-3.1,going=.325;
// The street extends north of the court only between the two corner returns.
const halfStreet=54;
// Its edges, .3 in, are the second of card.js's walkBounds.
const hands=[-1,1];
const shops=[
 {name:'Hollow Pizzeria & Ice Cream Parlor',x:-39,upper:4.5,top:8.25,steps:24,brick:7,metal:35,finish:45,room:pizzeria},
 {name:'Hollow Hardware & Paint',x:-13,upper:4.2,top:7.95,steps:24,brick:25,metal:33,finish:5,room:hardware},
 {name:'Hollow Cinema',x:13,upper:5.25,top:9.45,steps:28,brick:26,metal:29,finish:48,room:cinema},
 {name:'First Village Bank',x:39,upper:4.8,top:9,steps:26,brick:28,metal:55,finish:28,room:bank}
];
// Bearing stress in MPa, from the intact plate reactions at 1 g.
// Rear, spine and shopfront each have an outer and an inner section.
// These values stay fixed as the load redistributes after an impact.
const strengths=[
 [[1.90,2.2,2.5,2.7,2.85,3.25],[.87,1.36,1.71,2.91,1.53,2.48]],
 [[8.0,9.8,11.0,13.0,12.7,15.5],[2.4,3.55,4.65,6.8,5.5,8.55]],
 [[2.4,2.8,14.5,15.8,4.75,5.85],[1.6,2.35,9.6,14.2,3.1,4.65]],
 [[4.3,3.4,24,19.8,4.1,4.05],[1.875,2,11.4,13.05,3.4,5.05]]
];

function sitePlan(s,shop){
 const f=s.frame(shop.name);
 f.fitted=true;f.x=shop.x;f.z=front+back/2;
 const isBank=shop.room===bank;
 const line=isBank?[-10.75,-3.25,3.25,10.75]:[-12.5,-8.5,8.5,12.5];
 const stair=isBank?8.25:shop.room===cinema?11.15:10.5,landing=foot-going*shop.steps;
 const at=(u=0,y=0,v=0,turn=0)=>pen(f.x+u,grade+y,front+v,turn&3);
 // Gauge the original sections, then cut mitres and reveals only where
 // two bills of stock actually meet. No backing wall behind a window.
 function fit(d,kind,seat,tag,voids=[]){
  const runs=d.take(),b=dims(runs),cuts=voids.slice();
  const meet=a=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
  for(const n of f.nodes)if(meet(n.bounds)){
   for(const a of n.peek())if(meet(a))cuts.push(a.slice(0,6));
  }
  for(const a of runs){
   if(a[6]===52)a[10]=3;
   if(a[6]===18)a[10]=4;
   if(a[6]===55&&a[10]==null&&(kind==='sash'||kind==='trim'||kind==='awning'))a[10]=6;
   if(kind==='furniture'&&(a[6]===11||a[6]===29))gauges([a],'trim');
  }
  const u=(b[0]+b[3])*S/2-f.x,v=(b[2]+b[5])*S/2-front;
  const bay=(u<line[1]?0:u<line[2]?1:2)+(v<spine?0:3);
  return s.add(kind,merge(stock(gauges(runs,kind),cuts)),f,seat,{tag,bay});
 }
 // pitchedRoof passes the unsorted horizontal courses to slateProfile.
 // Transform both loft sections once, before the shared lattice snap.
 const roof=pitchedRoof({s,f},grade);
 const section=([u,v,U,V])=>[u,v-back/2,U,V-back/2];
 const pitch=(y,Y,n,a,b,m,gauge)=>roof.band(y,Y,n,section(a),section(b),m,gauge);
 const recess=isBank?.25:shop.room===cinema?.3125:.3875;
 return {...shop,s,f,at,fit,roof,pitch,line,stair,landing,isBank,recess,bearing:strengths[shops.indexOf(shop)]};
}

function street(s){
 // Continue the court's subgrade from its north edge. The walk, bank
 // colonnade and shop floors are flush. Only the public paving is pinned.
 const d=pen(),curb=front+4.5;
 function pave(tag){
  s.add('road',merge(stock(d.take())),null,0,{tag,pinned:true}).paving=true;
 }
 for(let x=-halfStreet;x<halfStreet;x+=9){
  for(const [z,Z] of [[alley,front-10.5],[front-10.5,front],[front,-60]]){
   d(x,-1.875,z,x+9,-1.5375,Z,1);
   d(x,-1.5375,z,x+9,-.25,Z,2);
   d(x,-.25,z,x+9,.025,Z,16);
   pave('Main Street • roadbed');
  }
  // The centre stripe breaks at both crosswalks. Each grate sits in
  // a cast throat with its iron bars proud of the recessed drain pan.
  if(x%27===0){
   const a=x+4;
   for(let j=0;j<=12;j++)d(a+.075*j,.15,curb+.25,a+.075*j+.05,.1875,curb+.7,11);
   d(a,.15,curb+.25,a+1,.1875,curb+.3,29);
   d(a,.15,curb+.65,a+1,.1875,curb+.7,29);
   d(a,.1375,curb+.25,a+1,.175,curb+.7,56);
   d(a,.15,curb,a+1,.2625,curb+.25,29);
  }
  d(x,.025,curb,x+9,grade,curb+.25,20);
  d(x,.025,curb+.25,x+9,.1875,curb+.5,5);
  d(x,.025,curb+.5,x+9,.175,-60,4);
  if(x===-18||x===9){
   for(let j=0;j<6;j++){
    const a=x+2.4375+j*.75;
    d(a,.175,curb+.8125,a+.375,.1875,-60.25,22);
   }
  }else{
   for(const z of [-63.65,-63.425])d(x,.175,z,x+9,.1875,z+.0875,23);
   for(const z of [curb+.875,-60.4])d(x,.175,z,x+9,.1875,z+.075,22);
  }
  pave('Main Street • crossing and granite curb');
 }
 for(const shop of shops){
  const a=shop.x-13,b=shop.x+13,z=front+(shop.room===bank?1.6:0);
  d(a,.025,alley,b,grade,front+back,5);
  for(let i=1;i<13;i++)d(a+i*2,grade-.025,z,a+i*2+.025,grade,curb-.475,16);
  d(a,grade-.025,curb-2.5,b,grade,curb-2.475,16);
  d(a,.025,z,b,grade,curb-.475,21);
  d(a,.025,curb-.475,b,grade,curb,26);
  pave('Main Street • service lane and scored sidewalk');
 }
 for(const x of [-halfStreet,halfStreet-2]){
  d(x,.025,alley,x+2,grade,front,5);
  d(x,.025,front,x+2,grade,curb,21);
  pave('Main Street • corner return');
 }
 // Keep the clusters at the party lines. Even under the marquee a
 // pair can walk abreast along the shopfronts or straight off the curb.
 for(const x of [-51,-26,0,26,51]){
  const p=pen(x,grade,curb-.85);
  for(const [y,Y,r,m] of [[0,.15,.225,20],[.15,.35,.15,29],[.35,.72,.1,29],[.72,.8,.125,55],
   [.8,3.55,.0625,29],[3.55,3.7,.1,55],[3.7,3.8,.225,29],[3.8,4.275,.16,18],
   [4.275,4.35,.25,29],[4.35,4.45,.175,29],[4.45,4.55,.0625,55]])
   cylinder(p,0,y,0,r,Y-y,m,8);
  for(const k of hands)for(const j of hands)p(.15*k-.025,3.8,.15*j-.025,.15*k+.025,4.275,.15*j+.025,29);
  if(!x)for(const k of hands){
   const face=k>0?p:atBack(p);
   face(-.9,2.775,.0625,.9,3.175,.1125,35);
   letters(face,'MAIN ST',0,2.8375,.1125,.0375,41,1,.025);
   for(const y of [2.775,3.1375])face(-.9,y,.1125,.9,y+.0375,.1375,41);
  }
  s.add('mast',merge(stock(gauges(p.take(),'fixture'))),null,0,{tag:'Village lantern'});
  const end=Math.abs(x)>50,dir=x>0?-1:1;
  const seat=pen(x+dir*2.125,grade,curb-.975,2);
  bench(seat,0,0,0,2);
  for(const u of [-.8125,.8125]){
   seat(u-.1,0,-.2125,u+.1,.0625,.225,29);
   seat(u-.0375,.48,.1375,u+.0375,.6625,.2125,29);
   seat(u-.05,.6875,-.175,u+.05,.7125,.2125,40);
  }
  seat(-.225,.7,-.1375,.225,.7875,-.1125,55);
  s.add('furniture',stock(gauges(seat.take(),'furniture')),null,0,{tag:'Sidewalk bench • oak and cast iron'});
  const bed=pen(x+dir*(end?4.5:-1.875),grade,curb-.95);
  bed(-.775,0,-.35,.775,.1,.35,20);
  bed(-.825,.1,-.4,.825,.475,.4,7)[8]=.27;
  bed(-.875,.475,-.45,.875,.55,.45,28);
  bed(-.8,.55,-.375,.8,.5875,.375,2);
  for(let i=0;i<7;i++){
   const u=i*.225-.675,h=.8+(i%3)*.0625,v=i%2?.1125:-.1125;
   bed(u-.15,.5875,-.3125,u+.15,h,.3125,i%2?42:14);
   bed(u-.1,h,-.2,u+.1,h+.1125,.2,58);
   bed(u-.1125,h+.1125,v-.0625,u+.1125,h+.2,v+.0625,i%3?38:39);
   bed(u-.05,h+.2,v-.05,u+.05,h+.2375,v+.05,23);
  }
  s.add('prop',stock(bed.take()),null,0,{tag:'Brick flower trough • geraniums and boxwood'});
 }
}

// Four socket lines straddle a clear sales floor and the two side aisles.
// The bank carries its first diaphragm out over a colonnade.
function structure(c){
 const {s,f,line,upper,top,finish,stair,landing,room,isBank,at}=c;
 const d=at(),heights=[0,upper,top],porch=isBank?1.6:0;
 const sides=[-13,line[1],line[2],13];
 const gap=at();
 gap(stair-1.075,upper-.75,landing,stair+1.075,upper,foot,1);
 // A real balcony, open to the auditorium all the way to the screen.
 if(room===cinema)gap(-7.4,upper-.75,-19.25,7.4,upper,-9.5,1);
 const openings=gap.take();
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  const bay=i+3*j,x=sides[i],X=sides[i+1],z=j?spine:back;
  const Z=j?porch:spine;
  d(x,-.275,z,X,-.0375,Z,5);
  if(room===cinema){
   // Tile the lobby up to the velvet runners. Stop the auditorium
   // carpet at granite strips over the rear and middle bearing lines.
   const edge=z+(j?.375:.75),threshold=j?-5.875:Z-.375;
   d(x,-.0375,z,X,0,edge,20);
   d(x,-.0375,edge,X,0,threshold,finish);
   d(x,-.0375,threshold,X,0,Z,j?45:20);
  }else d(x,-.0375,z,X,0,Z,finish);
  d.send(s,'slab',f,0,bay,{tag:'Shop foundation and finished floor'});
  for(const level of [1,2]){
   const y=heights[level],end=level===2&&j?0:Z;
   // A thin concrete topping on steel joists over the brick oven and
   // apartment. Gauge the hollow section separately from the heavy
   // reinforced floors next door. The oak boards remain underfoot.
   const lightDeck=room===pizzeria,timber=level===2&&room===hardware;
   d(x,y-.275,z,X,y-.25,end,12);
   d(x,y-.25,z,X,y-.0625,end,timber?8:6)[8]=timber?.46:lightDeck?.13:.64;
   d(x,y-.0625,z,X,y-.05,end,11)[8]=.065;
   // Seat each upstairs pier on a flush granite base. The finish
   // is cut around it so a carpet fire cannot unseat the column.
   if(level===1)for(const u of line)for(const v of [-19.125,spine,-.375])
    d(Math.max(x,u-.325),y-.05,Math.max(z,v-.325),Math.min(X,u+.325),y,Math.min(end,v+.325),20);
   d(x,y-.05,z,X,y,end,level===2?43:room===bank||room===cinema?48:9);
   // The deep flanges stop at the balcony and stair trimmers. The flat
   // bearing blocks on the cross girders cover the whole post head.
   const rows=j?[spine,level===1&&isBank?1.05:-.375]:[-19.125,spine];
   for(const v of rows){
    const l=Math.max(z,v-.375),r=Math.min(end,v+.375);
    d(x,y-.575,l,X,y-.525,r,timber?40:11)[8]=timber?.65:lightDeck?.055:.28;
    d(x,y-.525,l,X,y-.275,r,timber?8:11)[8]=timber?.4:lightDeck?.03:.055;
   }
   const part=s.add('slab',stock(d.take(),level===1?openings:[]),f,level,
    {bay,tag:level===2?'Roof diaphragm':i===2&&j?'Trimmed stairwell':room===cinema?'Balcony girders':'Second floor and girder'});
   part.girder=.575;
  }
 }
 for(let l=0;l<2;l++)for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const x=line[i],z=j===0?-19.125:j===1?spine:isBank&&!l?1.05:-.375;
  const b=heights[l],t=heights[l+1]-.575,bay=Math.min(i,2)+3*Math.min(j,1);
  const strength=c.bearing[l][j*2+Math.min(i,3-i)]*1e6;
  const r=l?.2:.25;
  let tag='Brick pier';
  if(isBank&&!l&&j===2){
   tag='Fluted limestone column';
   const shaft=at(x,b,z);
   const round=(y,Y,w,m)=>cylinder(shaft,0,y,0,w,Y-y,m,20);
   shaft(-.475,0,-.475,.475,.1875,.475,28);
   round(.1875,.275,.45,51);round(.275,.4125,.4125,28);round(.4125,.5,.3625,51);
   // Scallops are part of the load-bearing section, including after a cut.
   for(let k=-28;k<28;k++){
    const v=(k+.5)*S,a=Math.asin(v/.35);
    const w=Math.sqrt(.35*.35-v*v)*(.96-.04*Math.cos(16*a));
    shaft(-w,.5,k*S,w,t-.4375,(k+1)*S,28);
   }
   round(t-.4375,t-.3625,.3625,51);round(t-.3625,t-.25,.4,28);
   round(t-.25,t-.15,.45,51);
   shaft(-.475,t-.15,-.475,.475,t,.475,28);
   s.add('post',merge(shaft.take()),f,l,{bay,tag,strength});
   continue;
  }
  if(room===hardware||j===1&&room!==pizzeria){
   tag='Riveted steel column';
   for(const v of [z-r,z+r-.0375])d(x-r,b,v,x+r,t,v+.0375,11);
   d(x-.025,b,z-r+.0375,x+.025,t,z+r-.0375,11);
  }else d(x-r,b,z-r,x+r,t,z+r,isBank?28:7);
  d.send(s,'post',f,l,bay,{tag,strength});
 }
}

// Recessed transom lights share their jambs. Each lite ends at the
// mullion, so a round which misses a bar sees just one sheet of glass.
function windowUnit(c,d,l,r,sill,head,level,lights,blind=false,depth=0){
 const {fit,metal,isBank}=c;
 const m=level&&!isBank&&c.room!==cinema?41:metal;
 const rail=level?head-.625:head-.5;
 d(l,sill-.1125,-.3125,r,sill,depth+.125,level||isBank?28:20);
 d(l,head,-.25,r,head+.15,depth+.075,level?28:metal);
 if(level){
  d(l-.125,head+.15,-.025,r+.125,head+.2125,.15,28);
  d((l+r)*.5-.1,head,.075,(l+r)*.5+.1,head+.15,.1375,51);
  d(l-.075,sill-.15,.025,r+.075,sill-.1125,.1,51);
  for(const u of [l-.0625,r])d(u,sill,-.175,u+.0625,head,.0375,isBank?51:c.brick);
 }else if(depth){
  // The plate is set back behind a stone stool, with real returns
  // down to the plinth. The face of the reveal is open to the street.
  d(l,0,-.25,r,sill-.1125,depth-.05,isBank?51:c.brick);
  d(l,sill-.0625,depth+.125,r,sill,depth+.1625,54);
  for(const u of [l-.1,r]){
   d(u,0,-.25,u+.1,head,depth+.0375,metal);
   d(u+.025,.175,depth+.0375,u+.075,head,depth+.0625,55);
  }
  d(l,head-.075,-.325,r,head,-.2,metal);
  d(l+.05,head-.1,-.3125,r-.05,head-.075,-.2375,c.room===hardware?50:18);
 }
 fit(d,'wall',level,'Drip sill and lintel');
 const dx=(r-l-.075)/lights;
 for(let j=0;j<=lights;j++){
  const a=l+dx*j;
  d(a,sill,-.2,a+.075,head,-.0375,m);
  d(a+.0125,sill,-.0375,a+.0375,head,-.0125,level?54:55)[8]=.15;
  if(j===lights)continue;
  const b=a+.075,e=a+dx;
  for(const y of [sill,rail,head-.075])d(b,y,-.1875,e,y+.075,-.05,m);
  d(b,sill+.075,-.125,e,rail,-.1,10);
  d(b,rail+.075,-.125,e,head-.075,-.1,isBank||depth?47:10);
  if(depth){
   // Narrow brass glazing bars and a band of coloured transom lights.
   const m=(b+e)*.5;
   d(m-.01875,rail+.075,-.1,m+.01875,head-.075,-.05,55);
   d(b,rail+.125,-.1,e,rail+.15,-.0625,55);
   d(m-.075,rail+.175,-.05,m+.075,rail+.3125,-.025,c.room===cinema?32:metal);
  }
 }
 fit(d,'sash',level,level?'Divided upper sash':'Plate glass shop window');
 if(blind){
  const bay=Math.abs(Math.round((l+r)*40)+c.x*3)%7;
  const lift=depth?.68+.025*bay:.19+.0875*bay;
  venetianBlinds(d,l+.0625,sill+.075,r-.0625,head,-.2,.075,
   {lift,tilt:bay%2?-.48:.37},isBank?54:41,46);
  fit(d,'trim',level,'Venetian blinds • slats, tapes and lift wand');
 }
 // Reserve the reveal through the full wythe, including the air
 // between the recessed glass and the outer face of the building.
 d(l,sill,-.25,r,head,depth,1);
 return d.take()[0];
}

// The leaves park against the inside returns. Even the bronze pulls
// leave over 2.5 m between them. There is no threshold to jump.
function entrance(c,x,w){
 const {fit,metal}=c;
 const depth=c.recess+.475,d=c.at(0,0,-depth);
 for(const k of hands){
  const a=x+k*(w-.0625);
  d(a-.0625,0,-.2875,a+.0625,2.775,.0875,metal);
  // Recess the doors another step behind the display glass. The lit
  // side panels turn the corner without narrowing the open doorway.
  d(a-.0625,0,.0875,a+.0625,.2875,depth+.05,metal);
  d(a-.0625,.2875,depth-.0375,a+.0625,3.025,depth+.05,metal);
  d(a-.0125,.2875,.0875,a+.0125,2.6,depth-.0375,10);
  for(const h of [.2875,1.025,2.5375])d(a-.05,h,.0875,a+.05,h+.0625,depth-.0375,55);
  d(a-.05,2.6,.0875,a+.05,3.025,depth-.0375,metal);
  const u=x+k*(w-.175);
  for(const v of [-1.475,-.225])d(u-.0375,.2125,v,u+.0375,2.5,v+.0875,metal);
  for(const [b,t] of [[0,.2125],[.9625,1.05],[2.5,2.6]])d(u-.0375,b,-1.475,u+.0375,t,-.1375,metal);
  d(u-.0125,.2125,-1.3875,u+.0125,2.5,-.225,10);
  for(const y of [.8,1.2])d(u-.1375,y,-1.3375,u+.1375,y+.05,-1.2875,55);
  d(u-.1375,.8,-1.3375,u-.0875,1.25,-1.2875,55);
  d(u+.0875,.8,-1.3375,u+.1375,1.25,-1.2875,55);
 }
 d(x-w,2.6,-.25,x+w,2.7125,.0875,metal);
 d(x-w,2.7125,-.1375,x+w,3.025,-.1125,10);
 d(x-w,3.025,-.25,x+w,3.125,depth+.0875,metal);
 d(x-.55,3,depth*.5,x+.55,3.025,depth*.5+.125,18);
 d(x-.4125,2.7125,-.1125,x+.4125,3.025,-.075,metal);
 letters(d,String(104+c.x/13),x,2.775,-.075,.025,18,2,.025);
 fit(d,'sash',0,'Open double doors and glazed transom');
 const base=c.room===cinema?38:c.room===hardware?33:60;
 d(x-w+.25,0,-1.4375,x+w-.25,.0125,depth,base);
 for(const v of [-1.4,depth-.1125])d(x-w+.3,.0125,v,x+w-.3,.025,v+.0375,39);
 for(const a of [x-w+.3,x+w-.3375])d(a,.0125,-1.4,a+.0375,.025,depth-.075,39);
 for(let i=-4;i<=4;i++){
  const a=x+i*.25;
  d(a-.0875,.0125,depth-.275,a+.0875,.025,depth-.2125,55);
  d(a-.0375,.0125,depth-.325,a+.0375,.025,depth-.1625,55);
 }
 fit(d,'furniture',0,'Inlaid entrance mat');
}

// Corbelled courses leave a continuous dark reveal below the cap.
// Clock dentils and the cinema's central fins have their own cornices.
function brickwork(c,h){
 const {at,fit,upper,room,brick,isBank}=c;
 const d=at(0,upper);
 const panels=room===cinema?[[-12.875,-4.5],[4.5,12.875]]:[[-12.875,12.875]];
 for(const [l,r] of panels){
  const face=isBank?51:brick===25?7:26;
  d(l,h-.375,0,r,h-.325,.1,face);
  d(l,h-.325,0,r,h-.0875,.075,isBank?28:brick);
  d(l,h-.125,.075,r,h-.0875,.1875,isBank?51:26);
  const n=Math.round((r-l)/.5),pitch=(r-l)/n;
  for(let j=0;j<n;j++){
   const a=l+(j+.5)*pitch;
   d(a-.1125,h-.3,.075,a+.1125,h-.125,.1625,j%3||isBank?brick:face);
   if(j%3===1)d(a-.1625,h-.2125,.1625,a+.1625,h-.125,.2625,isBank?28:face);
  }
  fit(d,'wall',1,isBank?'Carved stone modillions':'Corbelled brick and soldier course');
 }
}

function envelope(c){
 const {at,fit,brick,upper,top,room,metal,isBank}=c;
 const film=room===cinema;
 for(const l of [0,1]){
  const y=l?upper:0,h=(l?top-upper:upper)-.275;
  // Party leaves are only one wythe deep. Returns have a durable
  // plinth, a plaster lining and a separate picture rail inside.
  for(const k of hands)for(const [a,b] of [[back+.25,spine],[spine,-6],[-6,-.25]]){
   const t=at(k*13,y,0,k);
   const u=k<0?a:-b,v=k<0?b:-a;
   t(u,0,-.2,v,h,0,brick);
   t(u,0,-.25,v,.1875,-.2,40);
   t(u,.1875,-.25,v,h,-.2,film?48:12);
   t(u,1.025,-.2875,v,1.1,-.25,isBank?55:40);
   fit(t,'wall',l,'Party wall and paneled return');
  }
  // At the back the open service entrance is on the opposite side
  // from the staircase. A screen wall replaces the cinema windows.
  const r=at(0,y,back,2),rear=[],exit=isBank?8.75:10.5;
  if(!l){
   r(exit-1,0,-.25,exit+1,2.55,0,1);
   rear.push(r.take()[0]);
   for(const x of [exit-1,exit+.9])r(x,0,-.25,x+.1,2.55,0,metal);
   r(exit-1,2.45,-.25,exit+1,2.55,0,metal);
   r(exit-1,2.55,-.3375,exit+1,2.95,-.25,35);
   letters(atBack(r),'EXIT',-exit,2.6,.3375,.0375,53);
   fit(r,'trim',0,'Service exit');
  }
  if(!film)for(const x of [-6.25,0,6.25]){
   if(isBank&&!l&&x<0)continue;
   rear.push(windowUnit(c,r,x-1.35,x+1.35,l?.9:1.425,l?2.825:2.975,l,2,!!l));
  }
  for(const [a,b] of [[-13,-8.5],[-8.5,-3],[-3,3],[3,8.5],[8.5,13]]){
   r(a,0,-.25,b,h,0,brick);
   fit(r,'wall',l,'Service elevation',rear);
  }
  const d=at(0,y),windows=[];
  if(!l){
   if(film)for(const k of hands)entrance(c,k*3.375,1.625);
   else entrance(c,0,1.65);
   const shopfront=at(0,0,-c.recess);
   for(const k of hands){
    const span=(a,b,n,sill=.35)=>windows.push(windowUnit(c,shopfront,k<0?-b:a,k<0?-a:b,sill,3.025,0,n,isBank,c.recess));
    if(isBank){span(4,9.5,4,.625);span(1.85,2.75,1,.625);}
    else if(film)span(5.375,7.975,2);
    else{span(1.9,8.075,room===hardware?3:4);span(9,12,2);}
   }
  }else{
   const centres=isBank?[-8,-5.125,-1.475,1.475,5.125,8]:
    film?[-10.5,-6.2,6.2,10.5]:[-10.5,-6.425,-3.225,0,3.225,6.425,10.5];
   for(const x of centres){
    const w=film?.875:isBank?1.1375:1.2;
    windows.push(windowUnit(c,d,x-w,x+w,.725,h-.625,1,room===hardware?3:2,true));
    if(room===pizzeria){
     for(const k of hands){
      const a=x+k*(w+.1875);
      d(a-.1375,.725,0,a+.1375,h-.625,.0625,35)[8]=.085;
      for(let i=0;i<11;i++)d(a-.1125,.8+i*.175,.0625,a+.1125,.85+i*.175,.1,60);
     }
     fit(d,'trim',1,'Louvered shutters');
    }
   }
  }
  // Fill the spaces between dressed openings, stopping the masonry
  // short of the two open leaves. Infill never contributes a reaction.
  const doors=l?[]:film?[[-5,-1.75],[1.75,5]]:[[-1.65,1.65]];
  const ends=l?[-13,-8.5,0,8.5,13]:film?[-13,-8.5,-5,-1.75,1.75,5,8.5,13]:[-13,-8.5,-1.65,1.65,8.5,13];
  for(let i=1;i<ends.length;i++){
   const a=ends[i-1],b=ends[i];
   const low=doors.some(([u,v])=>a>=u&&b<=v)?3.125:0;
   if(film&&!l&&a===-1.75){
    // The cashier enters from the lobby through the back of the kiosk.
    d(a,0,-.25,-.9,h,0,brick);d(.9,0,-.25,b,h,0,brick);
    d(-.9,2.425,-.25,.9,h,0,brick);
   }else d(a,low,-.25,b,h,0,brick);
   if(!l&&!low&&!(film&&a===-1.75)){
    d(a,0,0,b,.15,.1,20);
    d(a,.15,0,b,.2125,.125,isBank?51:metal)[8]=.28;
   }
   fit(d,'wall',l,'Street masonry',windows);
  }
  for(const x of isBank?[-12.575,-3.25,3.25,12.575]:[-12.575,-8.5,8.5,12.575]){
   const r=room===hardware?.225:.3;
   d(x-r,0,0,x+r,h,.1625,isBank?51:brick);
   for(const [b,t,w] of [[0,.35,.05],[.35,.4375,.075],[h-.325,h-.2125,.0625],[h-.2125,h,.1]])
    d(x-r-w,b,0,x+r+w,t,.25+w,28);
   fit(d,'wall',l,'Banded brick pilaster');
  }
  if(l)brickwork(c,h);
  const cornice=l||!isBank?.4:1.6;
  d(-13,h,0,13,h+.275,cornice,l?28:brick);
  d(-13,h-.0875,.125,13,h,cornice+.0625,l?51:28);
  d(-13,h+.275,0,13,h+.35,cornice+.1375,l?28:20);
  fit(d,'trim',l+1,'Projecting stone cornice');
 }
}

function atBack(d){
 return (a,b,z,A,B,Z,m)=>d(-A,b,-Z,-a,B,-z,m);
}

function stairway(c){
 const {at,fit,stair,steps,upper,landing,metal}=c;
 const d=at(stair),rise=upper/steps;
 for(let j=0;j<steps;j++){
  const v=foot-j*going,y=(j+1)*rise;
  d(-1,y-rise-.05,v-going,1,y-.05,v,8);
  d(-1,y-.05,v-going,1,y,v-.0375,9);
  d(-1,y-.05,v-.0375,1,y,v,55)[8]=.13;
  for(const k of hands){
   const a=k*.95;
   if(!(j%2)||j===steps-1)d(a-.025,y,v-.2125,a+.025,y+.925,v-.1625,29);
   d(a-.05,y+.9,v-going,a+.05,y+.9875,v,40);
   if(j+1<steps)d(a-.0375,y+.9875,v-going-.0375,a+.0375,y+rise+.9,v-going+.0375,40);
  }
 }
 fit(d,'stair',0,'Oak flight and brass nosings');
 // Close the void at the foot only on the upper level. A player
 // arriving at the last tread can continue straight onto the landing.
 for(const k of hands){
  const x=k*1.1;
  d(x-.0375,upper,landing,x+.0375,upper+.1,foot,40);
  for(let i=0;i<=steps;i++){
   const z=landing+i*going;
   d(x-.025,upper+.1,z-.025,x+.025,upper+1,z+.025,metal)[8]=.12;
  }
  d(x-.0625,upper+1,landing-.0625,x+.0625,upper+1.1,foot+.1125,40);
 }
 d(-1.075,upper,foot,1.075,upper+.1,foot+.1,40);
 for(let i=-4;i<=4;i++)d(i*.225-.025,upper+.1,foot,i*.225+.025,upper+1,foot+.05,29);
 d(-1.075,upper+1,foot,1.075,upper+1.1,foot+.1,40);
 fit(d,'trim',1,'Stairwell balustrade');
 d(-1.05,2.825,foot-.125,1.05,3.275,foot,metal)[8]=.07;
 letters(d,'UPSTAIRS',0,2.9125,foot,.0375,18);
 for(const k of hands)d(k*.9-.025,3.275,foot-.1,k*.9+.025,upper-.275,foot+.05,29);
 fit(d,'fixture',1,'Upstairs sign');
}

function lights(c){
 const {at,fit,room,top,upper}=c;
 for(const l of [0,1])for(const z of [-3.375,-9,-15.75])for(const x of [-9.5,-4.75,0,4.75,9.5]){
  if(!l&&x>6&&z>-13||room===cinema&&z<-5&&Math.abs(x)<8)continue;
  const p=at(x,(l?top:upper)-.275,z);
  if(room===hardware){
   p(-1.25,-.125,-.225,1.25,0,.225,36);
   for(const t of [-.15,.075])p(-1.15,-.175,t,1.15,-.125,t+.075,50);
  }else{
   p(-.0625,-.45,-.0625,.0625,0,.0625,55);
   cylinder(p,0,-.55,0,.35,.1,room===cinema?55:35,10);
   cylinder(p,0,-.6675,0,.275,.1175,18,10);
   cylinder(p,0,-.7,0,.2,.0325,39,8);
  }
  fit(p,'fixture',l+1,room===hardware?'Fluorescent strip':'Opal pendant');
 }
}

// The pizzeria still has its original hipped slate roof. Loft all four
// facets from the same rings so neither a valley nor a cut shows steps.
function roofline(c){
 const {at,fit,roof,pitch,room,brick,top}=c;
 const d=at(0,top);
 if(room===pizzeria){
  d(-13,0,-20,13,.075,0,40);
  d(-13,-.15,-20,13,0,back,41);
  fit(d,'roof',2,'Painted eaves and soffit');
  const y=top+.075,Y=y+3.375;
  pitch(y,Y,45,[-13,.15,13,.5],[-7,-9.75,7,-9.4],43,.17);
  pitch(y,Y,45,[-13,-20,13,-19.65],[-7,-10.1,7,-9.75],43,.17);
  for(const k of hands){
   const a=k<0?-13:12.65,b=k<0?-7:6.65;
   pitch(y,Y,45,[a,-19.65,a+.35,.15],[b,-9.75,b+.35,-9.75],43,.17);
  }
  roof.send('roof',2,1,'Fitted hip • four slate slopes');
  d(-7.125,3.45,-10.1,7.125,3.55,-9.4,24)[8]=.036;
  fit(d,'roof',2,'Copper ridge roll');
  d(-3.875,.075,-15.25,-2.875,4.175,-14.375,7)[8]=.51;
  d(-3.975,4.175,-15.35,-2.775,4.35,-14.275,28);
  for(const x of [-3.625,-3.125])cylinder(d,x,4.35,-14.8125,.2,.4,13,12,.1375);
  fit(d,'roof',2,'Twin terracotta chimney pots');
  return;
 }
 for(const k of hands){
  const u=k<0?-13:12.8;
  d(u,0,back,u+.2,.425,0,brick);
  d(u,.425,back,u+.2,.5,0,36)[8]=.067;
  fit(d,'roof',2,'Capped party parapet');
 }
 d(-12.8,0,back,12.8,.425,back+.2,brick);
 d(-12.8,.425,back,12.8,.5,back+.225,36)[8]=.075;
 const h=room===cinema?1.125:room===hardware?.725:.275;
 d(-12.8,0,-.325,12.8,h,0,brick);
 d(-13,h,-.3875,13,h+.125,.225,28);
 fit(d,'roof',2,'Street parapet and stone coping');
 // Duct, aluminium louvers, fan, removable wire guard and curb.
 for(const x of [-6.5,6.5]){
  const p=at(x,top,-14.75);
  p(-1.25,0,-.925,1.25,.2,.925,11)[8]=.05;
  p(-1.35,.2,-1,1.35,1.25,1,36)[8]=.035;
  p(-1.4,1.25,-1.05,1.4,1.325,1.05,54)[8]=.042;
  p(-1.225,.325,1,.625,1.125,1.0375,29)[8]=.08;
  for(let j=0;j<8;j++)p(-1.2,.375+j*.0875,1.0375,.6,.4125+j*.0875,1.1125,54);
  for(const u of [-.65,.65]){
   cylinder(p,u,1.325,0,.5125,.05,29,16);
   for(let k=-3;k<=3;k++){
    const v=Math.sqrt(.25-k*k*.015625);
    p(u+.125*k-.0125,1.375,-v,u+.125*k+.0125,1.4,v,54);
   }
  }
  fit(p,'prop',2,'Rooftop air handler');
 }
}

function sign(c,x,y,v,w,h,text,size,paint,ink,tag,level=1){
 const d=c.at(x,y,v);
 d(-w/2,0,0,w/2,h,.15,paint)[8]=.048;
 for(const b of [0,h-.0625])d(-w/2,b,.15,w/2,b+.0625,.2125,55)[8]=.11;
 for(const a of [-w/2,w/2-.0625])d(a,.0625,.15,a+.0625,h-.0625,.2125,55)[8]=.11;
 letters(d,text,0,(h-7*size)/2,.15,size,ink,1,.05);
 c.fit(d,'trim',level,tag);
}

// Cast type carries the same die outlines as the city signs. Each
// letter reverts to its own cut stock when a round chips its edge.
function fascia(c,x,y,w,h,text,cap,tracking){
 const pizza=c.room===pizzeria,paint=pizza?35:33;
 const d=c.at(x,y,.475),r=w*.5;
 d(-r,0,0,r,h,.15,paint)[8]=.048;
 for(const b of [0,h-.0625])d(-r,b,.15,r,b+.0625,.225,55);
 for(const a of [-r,r-.0625])d(a,.0625,.15,a+.0625,h-.0625,.225,55);
 for(const b of [.1,h-.125])d(.1-r,b,.15,r-.1,b+.025,.1625,pizza?39:31);
 const put=(word,u)=>raised(d,word,u,(h-cap)/2,.15,cap,tracking,pizza);
 let title;
 if(pizza){
  title=put(text,0);
  if(w>10)for(const k of hands){
   const u=6.75*k;
   for(let i=0;i<3;i++)d(u-.4125+i*.275,.3125,.15,u-.1375+i*.275,.6875,.175,[60,41,32][i]);
   for(const b of [.275,.6875])d(u-.45,b,.15,u+.45,b+.0375,.2,55)[10]=5;
  }
 }else{
  title=put('HOLLOW HARDWARE',-3.3875).concat(put('PAINT',7.8125));
  d(4.125,h/2-.0625,.15,4.8,h/2+.0625,.2,31);
  d(4.4,h/2-.3375,.15,4.525,h/2+.3375,.2,31);
 }
 // The fascia is carried on cleats spanning the gap to the brick.
 for(const u of [1-r,r-1])d(u-.0625,.15,-.475,u+.0625,h-.15,0,29);
 const panel=c.fit(d,'trim',1,text+' • cast letters and bronze edge');
 mountTitle(c.s,panel,0,title);
 if(w<10)return;
 for(const u of pizza?[-6.75,-2.25,2.25,6.75]:[-9,-4.5,0,4.5,9]){
  const p=c.at(u,y+h);
  p(-.1,.075,0,.1,.3,.1125,29);
  p(-.0375,.15,.1125,.0375,.225,.975,29);
  p(-.0625,.05,.9125,.0625,.15,1.0375,55);
  for(const [b,t,r,m] of [[0,.05,.1375,paint],[-.075,0,.225,paint],[-.1125,-.075,.25,55],[-.15,-.1125,.2,18]])
   cylinder(p,0,b,.975,r,t-b,m,8);
  c.fit(p,'fixture',1,'Enamel sign lamp and opal lens');
 }
}

// The displays sit inside the glass, with a gap to the sash. A broken
// pane exposes the goods and the floor behind them, never a backing wall.
function showcase(c,x,width,tag,arrange){
 const top=c.isBank?.875:.65,r=width/2;
 const d=c.at(x,top,-c.recess-.625),paint=c.room===cinema?32:c.metal;
 d(-r+.0875,-top,-.275,r-.0875,.1-top,.275,29)[8]=.048;
 d(-r,.1-top,-.3125,r,-.075,.3125,paint)[8]=.036;
 d(-r-.0375,-.075,-.35,r+.0375,0,.35,c.room===hardware?54:28)[8]=.32;
 d(-r,-.15,.3125,r,-.1125,.3375,55);
 if(c.room===pizzeria)for(let j=0;j<32;j++){
  const a=-r+j*width/32;
  d(a,-.2875,.3125,a+width/32,-.15,.325,j%2?41:32);
 }
 arrange(d);
 c.fit(d,'furniture',0,tag);
}

function parlorWindows(c){
 showcase(c,-5,5.625,'Hollow window • hot pies, takeout boxes and basil',d=>{
  for(const k of hands){
   // The little printed tabs on the boxes face the street.
   for(let j=0;j<(k<0?7:5);j++){
    const u=k*2.325+.025*(j%2),y=j*.1;
    d(u-.3,y,-.25,u+.3,y+.075,.325,57);
    d(u-.3125,y+.075,-.2625,u+.3125,y+.1,.3375,j%2?35:32);
    d(u-.1,y+.025,.325,u+.1,y+.05,.3375,32);
   }
   houseplant(d,k*1.625,0,.025,34);
  }
  for(let j=-1;j<=1;j++){
   const x=j*.85,y=j?.1875:.3125;
   cylinder(d,x,0,0,.15,.0625,54,6);
   cylinder(d,x,.0625,0,.0625,y-.0625,54,6);
   cylinder(d,x,y,0,.35,.0375,54,10);
   cylinder(d,x,y+.0375,0,.3125,.0625,9,10);
   cylinder(d,x,y+.1,0,.275,.025,23,10);
   for(let i=0;i<6;i++){
    const u=x+.175*Math.cos(i*Math.PI/3),v=.175*Math.sin(i*Math.PI/3);
    d(u-.05,y+.125,v-.05,u+.05,y+.15,v+.05,j<0&&i%2?35:32);
   }
  }
 });
 showcase(c,5,5.625,'Parlor window • waffle cones and cherry sundaes',d=>{
  for(let j=0;j<7;j++){
   const x=(j-3)*.725,m=[40,39,62,38,63,39,40][j];
   if(j%2){
    // Flared glass dessert coupe, whipped cream and a candy straw.
    for(const [y,Y,r,t] of [[0,.05,.15,54],[.05,.225,.05,54],[.225,.325,.15,62],
     [.325,.4125,.225,62],[.4125,.525,.2,m],[.525,.6,.1375,39],[.6,.6625,.0625,32]])
     cylinder(d,x,y,0,r,Y-y,t,6);
    for(let i=0;i<5;i++)d(x+.1,.5+i*.05,-.075,x+.1375,.55+i*.05,-.0375,i%2?32:41);
   }else{
    d(x-.2125,0,-.2,x+.2125,.0625,.2,54);
    for(let i=0;i<5;i++){
     const a=.05+i*.025,y=.0625+.075*i;
     d(x-a,y,-a,x+a,y+.075,a,63);
    }
    cylinder(d,x,.4375,0,.1875,.125,m,8);
    cylinder(d,x,.5625,0,.1375,.075,m,6);
    cylinder(d,x,.6375,0,.075,.025,m,4);
   }
  }
 });
}

function hardwareWindows(c){
 // These are water-based display paints. Only the marked red solvent
 // cans in the aisle and the bottled gas contain combustible stock.
 showcase(c,-5,5.625,'Hardware window • enamel colour pyramid and sample cards',d=>{
  for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
   const x=(i-2+j*.5)*.5,y=j*.3875,m=[33,62,35,31,32][i+j];
   cylinder(d,x,y,0,.2125,.3375,m,8);
   cylinder(d,x,y+.3375,0,.225,.05,54,8);
   d(x-.1125,y+.0625,.2125,x+.1125,y+.2875,.225,57);
   d(x-.0875,y+.1375,.225,x+.0875,y+.225,.2375,m);
  }
  for(const k of hands){
   const x=k*2;
   d(x-.4375,0,-.1,x+.4375,.9875,.025,41);
   for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const u=x-.375+i*.2625,y=.0625+j*.225;
    d(u,y,.025,u+.225,y+.1875,.05,[33,62,35,60,31,63,38,32,27,45,51,46][i*4+j]);
   }
   d(x-.45,.9875,-.125,x+.45,1.05,.0875,33);
  }
 });
 showcase(c,5,5.625,'Hardware window • rolling tool chest and bench vises',d=>{
  d(-1,0,-.2625,1,1.0875,.25,32)[8]=.035;
  for(let i=0;i<4;i++){
   const h=.05+i*.25;
   d(-.925,h,.25,.925,h+.2125,.2875,29);
   d(-.9,h+.0125,.2875,.9,h+.1875,.3125,32);
   d(-.725,h+.1375,.3125,.725,h+.1875,.35,54);
  }
  d(-1.05,1.0875,-.2875,1.05,1.1625,.325,56);
  for(const k of hands){
   const x=k*1.925;
   d(x-.4875,0,-.275,x+.4875,.1,.275,29);
   d(x-.3125,.1,-.225,x+.3125,.4,.225,33);
   d(x-.5625,.3125,-.1875,x+.5625,.4625,.1875,54);
   for(const a of [x-.425,x+.2]){
    d(a,.4625,-.25,a+.225,.75,.25,33);
    d(a-.025,.75,-.275,a+.25,.8,.275,54);
   }
   d(x-.65,.125,-.0375,x-.5875,.625,.0375,54);
   d(x-.625,.3375,-.075,x-.5625,.4375,.075,29);
  }
 });
 const p=c.at(-10.5,0,-.85);
 p(-1.1125,1.5125,0,1.1125,2.0125,.05,32);
 letters(p,'LP GAS',0,1.6125,.05,.0375,41,2,.025);
 for(const x of [-.975,.95]){
  p(x,2.0125,0,x+.025,3.025,.0375,11);
  p(x,3.025,0,x+.025,3.0625,.25,11);
 }
 c.fit(p,'fixture',0,'Bottled gas window placard');
}

function cinemaWindows(c){
 for(const k of hands)showcase(c,k*6.675,2.275,'Cinema window • film reel and striped popcorn cartons',d=>{
  const x=k*.4625;
  d(x-.375,0,-.1875,x+.375,.2,.1875,29);
  disk(d,x,.675,-.1375,.55,.175,29,22);
  disk(d,x,.675,.0375,.4875,.05,54,20);
  for(let j=0;j<5;j++){
   const a=j*Math.PI*.4;
   disk(d,x+.3*Math.sin(a),.675+.3*Math.cos(a),.0875,.1125,.0125,56,7);
  }
  disk(d,x,.675,.0875,.0875,.0375,55,8);
  for(let j=0;j<2;j++){
   const u=-k*(.325+.4875*j),h=j?.5:.65;
   d(u-.2,0,-.2125,u+.2,h,.1875,41);
   for(let i=-2;i<=2;i++)d(u+.0875*i-.025,0,.1875,u+.0875*i+.025,h,.2125,32);
   d(u-.225,h,-.225,u+.225,h+.05,.225,32);
   for(let i=-2;i<=2;i++)d(u+i*.0875-.05,h+.05,-.1625,u+i*.0875+.05,h+.15+.0375*(i%2),.175,i%2?39:23);
  }
 });
}

function bankWindows(c){
 for(const k of hands)showcase(c,k*6.75,5,'Bank window • framed harbor print, brass lettering and plants',d=>{
  const x=.675*k;
  shoreStudy(d,x-.65,.125,1.3,.8875,k<0?0:1);
  d(x-.575,0,-.125,x+.575,.125,.125,55);
  const u=-.675*k;
  d(u-.6125,0,-.15,u+.6125,.1125,.2,55);
  d(u-.575,.1125,-.0625,u+.575,1.025,.0125,35);
  for(const b of [.15,.9625])d(u-.5625,b,.0125,u+.5625,b+.025,.0375,55);
  for(const [i,text] of (k<0?['HOME','LOANS']:['SAVE','LOCAL']).entries())
   letters(d,text,u,.6375-.35*i,.0125,.03125,18,1,.025);
  for(const a of [-1.975,1.975]){
   d(a-.2875,0,-.2375,a+.2875,.2125,.2375,28);
   houseplant(d,a,.2125,0,35);
  }
 });
}

function partWall(c,x,z,w,turn,l,door,glass=false){
 const {at,fit,upper,top}=c,y=l?upper:0,h=(l?top-upper:upper)-.275;
 const p=at(x,y,z,turn);
 function panel(a,b){
  if(b<=a)return;
  p(a,0,-.075,b,.15,.075,40);
  p(a,.15,-.0625,b,glass?.875:h,.0625,glass?9:49);
  if(glass){
   p(a,.875,-.075,b,.95,.075,40);
   p(a,.95,-.0125,b,2.65,.0125,10);
   p(a,2.65,-.0625,b,h,.0625,49);
   for(let u=a;u<b-.13;u+=1.25)p(u,.95,-.0375,u+.0625,2.65,.0375,40);
  }
 }
 if(door==null)panel(-w/2,w/2);
 else{
  panel(-w/2,door-.975);panel(door+.975,w/2);
  for(const u of [door-.975,door+.875])p(u,0,-.1,u+.1,2.55,.1,40);
  p(door-.875,2.45,-.1,door+.875,2.55,.1,40);
  p(door-.975,2.55,-.0625,door+.975,h,.0625,49);
 }
 const n=fit(p,glass?'sash':'wall',l,glass?'Walnut and glass partition':'Plastered partition and casing');
 if(glass&&n)n.glazed=true;
}

function chair(d,x,y,z,facing,m){
 for(const u of [-.225,.175])for(const v of [-.225,.175])d(x+u,y,z+v,x+u+.05,y+.45,z+v+.05,40);
 d(x-.275,y+.45,z-.25,x+.275,y+.55,z+.25,m)[8]=.23;
 const b=z+facing*.225;
 d(x-.25,y+.55,b-.0375,x+.25,y+1,b+.0375,m)[8]=.24;
 d(x-.25,y+1,b-.05,x+.25,y+1.05,b+.05,40);
}

function table(c,x,z,l,w,n,cloth){
 const d=c.at(x,l?c.upper:0,z);
 d(-w/2,.7625,-.675,w/2,.85,.675,40);
 d(-w/2+.05,.85,-.625,w/2-.05,.875,.625,cloth);
 for(const k of hands){
  for(const a of [-w/2+.15,w/2-.25])d(a,0,k*.5-.05,a+.1,.7625,k*.5+.05,8);
  for(let i=0;i<n;i++){
   const u=w*((i+.5)/n-.5);
   chair(d,u,0,k*1.075,k,c.isBank?35:38);
   d(u-.2,.875,k*.4-.125,u+.2,.8875,k*.4+.125,l&&c.isBank?57:34);
  }
 }
 houseplant(d,0,.875,0,34);
 c.fit(d,'furniture',l,c.isBank?'Conference table and leather chairs':'Dining table, place settings and chairs');
}

function workstation(c,x,z,l,turn=0){
 const d=c.at(x,l?c.upper:0,z,turn);
 d(-1,.725,-.45,1,.8,.45,9);
 for(const u of [-.975,.6]){
  d(u,0,-.425,u+.375,.725,.4,40)[8]=.18;
  for(let i=0;i<3;i++){
   const y=.0625+.2125*i;
   d(u+.025,y,.4,u+.35,y+.1875,.425,8);
   d(u+.125,y+.075,.425,u+.2625,y+.1125,.4625,55);
  }
 }
 d(-.25,.8,-.325,.25,.8375,-.0625,29);
 d(-.05,.8375,-.225,.05,1.0625,-.15,29);
 d(-.3875,1,-.1875,.3875,1.4875,-.125,56);
 d(-.35,1.05,-.125,.35,1.45,-.1125,33);
 d(-.3,.8,.1,.2875,.8375,.3125,56);
 for(let j=0;j<3;j++)d(-.25,.8375,.125+.0625*j,.25,.85,.15+.0625*j,54);
 d(-.925,.8,-.3,-.6125,.8625,.05,57);
 coffeeCup(d,.7125,.8,.2125,35);
 chair(d,0,0,.9,1,35);
 c.fit(d,'furniture',l,'Writing desk, terminal and swivel chair');
}

function booths(c){
 // The chrome rim and ribbed red banquettes wrap the two long edges
 // of each Formica table. Leave the street windows and cross aisle open.
 for(const x of [-9.625,-5.625])for(let j=0;j<4;j++){
  const d=c.at(x,0,-3.975-j*3.35);
  for(const k of hands){
   const z=k*1.1125;
   d(-1.25,0,z-.3125,1.25,.375,z+.3125,40)[8]=.17;
   d(-1.3125,.375,z-.35,1.3125,.525,z+.35,38);
   d(-1.3,.525,z+k*.25-.1,1.3,1.15,z+k*.25+.1,38);
   for(let i=-4;i<=4;i++){
    const v=z+k*.1375;
    d(i*.275-.125,.55,v-.025,i*.275+.125,1.1,v+.025,38);
   }
   d(-1.3125,1.15,z+k*.25-.1125,1.3125,1.2125,z+k*.25+.1125,39);
   d(k*.75-.075,0,-.175,k*.75+.075,.725,.175,54);
  }
  d(-1.1875,.725,-.45,1.1875,.775,.45,54);
  d(-1.15,.775,-.425,1.15,.8125,.425,34);
  d(-1.025,.8125,-.125,-.7875,1.0375,.125,54);
  d(-1,1.0375,-.1,-.8,1.075,.1,57);
  for(const k of hands){
   cylinder(d,.9125,.8125,k*.0875,.05,.15,k===1?32:23,5);
   cylinder(d,.9125,.9625,k*.0875,.025,.05,34,4);
  }
  if(j%2===0)coffeeCup(d,.175,.8125,.2375,35);
  c.fit(d,'furniture',0,'Red vinyl booth • chrome and Formica');
  if(x< -9){
   const art=c.at(-12.75,0,-3.975-j*3.35,1);
   shoreStudy(art,-.9875,1.5375,1.975,1.3125,j);
   c.fit(art,'trim',0,'Framed Hollow Bay shore print');
  }
 }
}

function oven(c){
 const d=c.at(2,0,-17.75);
 d(-2,0,-1.15,2,.875,1.15,26)[8]=.47;
 d(-2.15,.875,-1.225,2.15,1.075,1.45,28);
 d(-1.925,1.075,-1,1.925,2.225,.55,7)[8]=.42;
 // A recessed firebox with an actual arched opening and brick voussoirs.
 d(-1.3,1.075,.55,1.3,2.025,.575,19);
 for(let j=-15;j<=15;j++){
  const u=j*.0875,y=1.475+.55*Math.sqrt(1-(j/16)**2);
  d(u-.04375,y,.55,u+.04375,y+.2375,1.1875,j%3?7:25);
  d(u-.04375,y+.2375,.55,u+.04375,2.275,1.1,7);
 }
 for(const k of hands){
  const x=k<0?-1.925:1.35625;
  d(x,1.075,.55,x+.56875,2.275,1.1,7);
  d(x,1.075,1.1,x+.56875,1.225,1.225,25);
 }
 for(let j=0;j<8;j++){
  const a=1.925-j*.175,y=2.225+j*.125;
  d(-a,y,-1+j*.0875,a,y+.125,1.1-j*.0875,7)[8]=.35;
 }
 d(-.475,3.225,-.3625,.475,c.upper-.275,.4875,26);
 for(let i=0;i<8;i++){
  const x=-1.175+i*.3125;
  d(x,1.075,.6,x+.2625,1.2,.825,19);
  d(x+.05,1.2,.6375,x+.2125,1.3125+(i%3)*.1,.7625,52);
  d(x+.0875,1.3125+(i%3)*.1,.675,x+.1625,1.425+(i%3)*.1,.725,18);
 }
 c.fit(d,'furniture',0,'Hollow • wood-fired brick pizza oven');
}

function bathroom(c){
 const {at,fit,upper}=c;
 const sink=at(-4.1875,upper,-16.375,1);
 sink(-.925,0,0,.925,.825,.625,35)[8]=.16;
 for(const x of [-.8625,.025]){
  sink(x,.0875,.625,x+.8375,.775,.65,60);
  sink(x+.375,.675,.65,x+.475,.7125,.7,54);
 }
 sink(-.975,.825,0,.975,.9,.725,28);
 sink(-.45,.9,.15,.45,.95,.625,34);
 sink(-.375,.95,.2,.375,.9625,.575,62);
 sink(-.0375,.9,.05,.0375,1.1125,.125,54);
 sink(-.0375,1.1125,.05,.0375,1.15,.3,54);
 toiletries(sink,.9,62);
 fit(sink,'furniture',1,'Apartment • vanity and basin');
 mirror(sink,.8625,1.175,2.325,0,54);
 fit(sink,'sash',1,'Bathroom mirror');
 const bath=at(1.65,upper,-19.25);
 bath(-1.525,0,0,1.525,.15,1.275,34);
 for(const x of [-1.525,1.4125])bath(x,.15,0,x+.1125,.6375,1.275,34);
 for(const v of [0,1.1625])bath(-1.4125,.15,v,1.4125,.6375,v+.1125,34);
 for(const v of [.375,.875])cylinder(bath,1.4625,.6375,v,.0625,.1,54,8);
 bath(1.4125,.6375,.6,1.4875,.825,.675,54);
 bath(1.225,.825,.6,1.4875,.875,.675,54);
 fit(bath,'furniture',1,'Enamel bath and taps');
 const towel=at(4.1875,upper+1.375,-16.625,3);
 towelBar(towel,1.5,62);
 fit(towel,'trim',1,'Bath towels');
}

function pizzeria(c){
 const {at,upper,fit,pitch,roof}=c;
 fascia(c,0,3.7125,16.25,1,'HOLLOW PIZZERIA',.675,.34);
 fascia(c,-10.5,3.7125,3.6,1,'SLICES',.525,.21);
 fascia(c,10.5,3.7125,3.6,1,'ICE CREAM',.375,.16);
 const d=at();
 // Individually fitted canvas panels alternate over a scalloped valance.
 for(let j=0;j<36;j++){
  const u=(j-18)*.675,m=j%2?39:38;
  pitch(2.9,3.7125,13,[u,1.95,u+.675,2.15],[u,.175,u+.675,.375],m,.057);
  d(u,2.7375,2,u+.675,2.9,2.0875,m);
  d(u+.05,2.675,2,u+.625,2.7375,2.0875,m);
  d(u+.1375,2.625,2,u+.5375,2.675,2.0875,m);
  if(j%6===5){
   const bay=j<6?3:j<30?4:5;
   roof.send('awning',1,bay,'Hollow • striped canvas awning');
   d(u-3.375,3.7125,0,u+.675,3.8,.475,35)[8]=.075;
   d(u-3.375,2.875,1.9125,u+.675,2.925,1.9875,29);
   fit(d,'awning',1,'Scalloped valance and iron rail');
  }
 }
 for(const k of hands){
  const p=at(k*5.075,0,-c.recess);
  p(-1.8375,1.4,-.35,1.8375,2.2,-.2375,56)[8]=.026;
  for(const x of [-1.5,1.5])p(x,2.2,-.325,x+.025,3.025,-.275,11);
  letters(p,k<0?'PIZZA':'SUNDAES',0,1.5375,-.2375,.075,k<0?52:53);
  fit(p,'trim',1,'Neon window sign');
 }
 parlorWindows(c);booths(c);oven(c);
 // Glazed case, nine different ice cream tubs, scoop rail, cake cones.
 const ice=at(5.15,0,-5.25);
 ice(-3,0,-.65,3,.15,.65,29);
 ice(-3,.15,-.625,3,.825,.625,62);
 ice(-3,.825,-.675,3,.925,.675,54);
 for(let j=0;j<9;j++){
  const a=-2.8625+j*.6375;
  ice(a,.925,-.475,a+.575,1.025,.475,34);
  ice(a+.0375,1.025,-.4375,a+.5375,1.075,.4375,[39,38,46,60,34,63,40,62,39][j]);
  ice(a+.125,.6625,.625,a+.45,.775,.6375,57);
 }
 for(const x of [-3,-1,1,2.9375])ice(x,.925,.575,x+.0625,1.5,.675,54);
 ice(-3,.925,.6,3,1.5,.625,10);
 ice(-3,1.5,-.275,3,1.5375,.675,10);
 for(let i=0;i<5;i++)cylinder(ice,2.65,1.5375+.0625*i,.25,.05+.015*i,.0625,25,7);
 letters(ice,'ICE CREAM',0,.275,.625,.05,41);
 fit(ice,'furniture',0,'Ice cream parlor • nine-flavor dipping case').glazed=true;
 const pizza=at(2,0,-12.25);
 pizza(-4.75,0,-.625,4.75,.975,.625,8)[8]=.16;
 pizza(-4.75,.075,.625,4.75,.9,.6625,39);
 for(let i=-19;i<19;i++)for(let j=0;j<3;j++)if((i+j)%2)
  pizza(i*.25,.1125+j*.25,.6625,i*.25+.25,.3625+j*.25,.675,38);
 pizza(-2.25,.2,.675,2.25,.8,.7125,35)[8]=.08;
 letters(pizza,'FRESH DAILY',0,.2875,.7125,.0625,39);
 pizza(-4.875,.975,-.725,4.875,1.075,.725,28);
 for(let i=-3;i<=3;i++){
  const x=1.175*i;
  cylinder(pizza,x,1.075,0,.475,.025,54,12);
  cylinder(pizza,x,1.1,0,.425,.0375,9,12);
  cylinder(pizza,x,1.1375,0,.375,.025,23,12);
  for(const a of [-.2,0,.2])for(const b of [-.125,.125])pizza(x+a-.05,1.1625,b-.05,x+a+.05,1.175,b+.05,i%2?32:35);
 }
 pizza(-4.75,1.075,.55,4.75,1.55,.575,10);
 pizza(-4.75,1.55,-.1,4.75,1.575,.6125,10);
 fit(pizza,'furniture',0,'Slice counter • hot pies behind glass').glazed=true;
 sign(c,2,2.55,-12.5,7.5,.65,'CHEESE   PEPPERONI',.05,56,41,'Menu board');
 for(const x of [-1,5])d(x,3.2,-12.475,x+.05,upper-.575,-12.4,29);
 fit(d,'trim',1,'Menu hangers');
 for(const x of [-7.75,-1.875])table(c,x,-16.95,0,3,2,35);
 // The rear bedrooms open onto a full-width hall at the top of the stair.
 for(const x of [-8.5,0,8.5]){
  partWall(c,x,-13.5,8.5,0,1,2.5);
  if(!x){bathroom(c);continue;}
  const p=at(x,upper,-19),wardrobe=at(x+2.2,upper,-19);
  bedroomSet(p,-.625,0,0);closet(wardrobe,2,35);
  fit(p,'furniture',1,'Apartment • bed, dresser and writing desk');
  fit(wardrobe,'furniture',1,'Sliding wardrobe');
 }
 for(const x of [-4.25,4.25])partWall(c,x,-16.375,5.75,1,1);
 const lounge=at(0,upper);
 livingRoomSet(lounge,-7.125,0,-8.975);
 kitchenSet(lounge,4.75,0,-9);
 fit(lounge,'furniture',1,'Apartment • sectional, kitchen and breakfast island');
 partWall(c,-1.5,-9.075,22.5,0,1,.75);
 table(c,4.5,-2.5,1,3.375,3,35);
 const books=at(-12.7,upper,-4.85,1);
 library(books,3.75,12);
 fit(books,'furniture',1,'Apartment bookshelves');
 workstation(c,-1.5,-2.75,1,2);
}


// Pegboard displays on both sides. The handle, head, jaws and price
// ticket of each tool are cut independently of the board behind it.
function toolRack(c,x,z,l){
 const d=c.at(x,l?c.upper:0,z,1);
 d(-2.5,0,-.5,2.5,.1625,.5,33);
 d(-2.475,.1625,-.05,2.475,2.05,.05,25)[8]=.095;
 for(const u of [-2.5,2.425])d(u,.1625,-.4,u+.075,2.1,.4,11);
 d(-2.55,2.05,-.425,2.55,2.15,.425,33);
 for(const p of [d,atBack(d)]){
  for(const y of [.675,1.35,2.0125])p(-2.425,y,.05,2.425,y+.0375,.125,54);
  for(let i=0;i<12;i++){
   const u=i*.4-2.2;
   for(const y of [.725,1.3875]){
    const m=(i+(y>1?1:0))%3;
    p(u-.0375,y,.0625,u+.0375,y+.4875,.15,m===1?31:32);
    p(u-.025,y+.4875,.075,u+.025,y+.625,.125,54);
    if(m===0){
     p(u-.15,y+.425,.05,u+.1375,y+.525,.175,11);
     p(u-.1625,y+.4125,.05,u-.1125,y+.5375,.175,54);
    }else if(m===1){
     for(const k of hands)p(u+k*.075-.025,y+.45,.05,u+k*.075+.025,y+.575,.15,54);
     p(u-.1,y+.425,.05,u+.1,y+.475,.15,54);
    }else p(u-.075,y,.05,u+.075,y+.2,.15,33);
    p(u-.075,y-.05,.125,u+.075,y,.1375,57);
   }
   p(u-.1625,.1625,.05,u+.1625,.5625,.45,i%2?35:33)[8]=.035;
   p(u-.1,.2875,.45,u+.1,.4375,.4625,23);
  }
 }
 c.fit(d,'furniture',l,'Tools • hammers, spanners and drivers');
}

function timberRack(c,x,z,l){
 const d=c.at(x,l?c.upper:0,z,1);
 for(const u of [-2.275,-.05,2.175]){
  d(u,0,-.55,u+.1,.1125,.55,11);
  d(u,.1125,-.0875,u+.1,2.475,.0875,33);
  for(let j=0;j<4;j++)d(u,.2+j*.6,-.575,u+.1,.2875+j*.6,.575,31);
 }
 for(let j=0;j<4;j++)for(const k of hands)for(let i=0;i<4;i++){
  const a=k>0?.1:-.5375,y=.2875+j*.6+i*.0875;
  const len=2.55-.05*((i+2*j)%3);
  d(-len,y,a,len,y+.0875,a+.2,i%2?8:9);
  d(-len+.125,y,a+.2125,len-.0625,y+.0875,a+.425,i%3?9:40);
 }
 c.fit(d,'furniture',l,'Cantilever rack • pine and oak boards');
}

function paintRack(c,x,z,l,thinner){
 const d=c.at(x,l?c.upper:0,z,1);
 for(const a of [-2.4,2.325])d(a,0,-.475,a+.075,2.275,.475,33);
 for(let i=0;i<5;i++){
  const y=.125+i*.525;
  d(-2.325,y,-.475,2.325,y+.0625,.475,54);
  for(const t of [-.475,.45])d(-2.325,y+.0625,t,2.325,y+.1,t+.025,31);
 }
 d(-2.325,.1875,-.025,2.325,2.225,.025,33);
 // A floor-mounted fixture can support merchandise below its centre
 // of mass as well as above it. It never supplies a frame reaction.
 c.fit(d,'fixture',l,'Paint sundries • steel rack');
 for(const k of hands)for(let j=0;j<4;j++){
  const y=.1875+j*.525,b=k*.2375;
  const solvent=thinner&&k>0&&j<2;
  // The folded spill tray links ten tins. One flash per tray instead
  // of ten coincident ignition events when a rocket grazes the shelf.
  if(solvent)d(-2.3,y,b-.175,2.3,y+.025,b+.175,32)[8]=.08;
  for(let i=0;i<10;i++){
   const a=-2.075+i*.4625,m=[35,33,32,63,41,62][(Math.floor(i/2)+j)%6];
   if(solvent){
    // Fuel owns the cells inside the tin, ahead of its thin red skin.
    d(a-.1375,y+.025,b-.125,a+.1375,y+.35,b+.125,17);
    d(a-.15,y,b-.1375,a+.15,y+.3625,b+.1375,32)[8]=.1;
    d(a-.1625,y+.1,b-.15,a+.1625,y+.2625,b+.15,57);
    d(a+.0375,y+.3625,b-.0625,a+.1375,y+.4125,b+.0625,56);
    d(a-.1125,y+.3625,b-.025,a+.0125,y+.4,b+.025,54);
   }else{
    // Folded seams and sample colors face both aisles.
    d(a-.175,y,b-.175,a+.175,y+.325,b+.175,m)[8]=.18;
    d(a-.1875,y+.325,b-.1875,a+.1875,y+.375,b+.1875,54)[8]=.06;
    const face=k<0?b-.1875:b+.175;
    d(a-.1125,y+.0875,face,a+.1125,y+.225,face+.0125,57);
    d(a-.0875,y+.1125,face+(k<0?-.0125:.0125),a+.0875,y+.1625,face+(k<0?0:.025),m);
   }
  }
  c.fit(d,'furniture',l,solvent?'Flammable paint thinner • mat 17':'Paint and color chips');
 }
}

function propane(c){
 const {at,fit}=c;
 const d=at(-10.5);
 for(let j=0;j<6;j++){
  const z=-1.375-j*1.875;
  d(-.625,0,z-.375,.625,.1125,z+.375,11)[8]=.085;
  for(const k of hands){
   const a=k*.3;
   d(a-.1375,.2375,z-.1375,a+.1375,.7875,z+.1375,17);
   const skin=(...args)=>{d(...args)[8]=.066;};
   for(const [b,t,r,m] of [[.1125,.2125,.1875,29],[.2125,.2875,.225,32],
    [.2875,.45,.25,34],[.45,.65,.25,32],[.65,.7875,.25,34],
    [.7875,.85,.225,34],[.85,.9,.175,34],[.9,.9375,.1,36]])
    cylinder(skin,a,b,z,r,t-b,m,8);
   for(const u of [a-.125,a+.1])d(u,.9,z-.0625,u+.025,1.125,z+.0625,32);
   d(a-.125,1.125,z-.075,a+.125,1.1625,z+.075,32);
   d(a-.0375,.9375,z-.0375,a+.0375,1.025,z+.0375,55);
   d(a-.075,1.025,z-.025,a+.075,1.0625,z+.025,29);
   letters(d,'LP',a,.4875,z+.25,.0125,41,1,.0125);
  }
  fit(d,'furniture',0,'Propane cylinders • mat 17');
 }
}

// Sweet Hollow's hazard pass watches actual cuts and ignitions. A breach
// vents the fill station, then each damaged regulator feeds the next bay.
// All three flashes originate inside this shop. Party walls, columns and
// glazing take the ordinary blast load, with no scripted frame failures.
function gasHeader(c,fuel){
 const {at,fit,s,upper}=c;
 const grid=s.courtHazards??={devices:[],wire:[],poles:[],arcs:[]};
 const point=(u,y,v)=>[c.x+u,grade+y,front+v];
 const v=-1.25,y=3.3;
 function vent(parts,u,cloud){
  const [x,h,w]=point(u,y,v);
  grid.devices.push({parts,x,y:h,z:w,cloud:point(cloud,1.75,-.9),garage:false});
 }
 // Yellow service pipe on copper saddles, below the joists and above
 // the transoms. Each section has hangers at both ends of its span.
 const pipe=at(0,0,v);
 for(const [a,b] of [[-10.5,-8.25],[-7.75,1.75],[2.25,10.5]]){
  pipe(a,y-.0625,-.0625,b,y+.0625,.0625,31)[8]=.075;
  for(const x of [a+.25,b-.25]){
   pipe(x-.05,y-.0875,-.0875,x+.05,y+.0875,.0875,24)[8]=.125;
   pipe(x-.025,y+.0875,-.025,x+.025,upper-.275,.025,11);
  }
  fit(pipe,'fixture',1,'Gas supply • suspended header');
 }
 for(const [x,cloud] of [[-8,0],[2,10]]){
  const valve=at(x,0,v);
  valve(-.25,y-.1,-.1,.25,y+.1,.1,55);
  valve(-.05,y+.1,-.05,.05,upper-.275,.05,11);
  valve(-.05,y-.2375,-.05,.05,y-.1,.05,55);
  valve(-.2,y-.2875,-.0625,.2,y-.2375,.0625,32);
  disk(valve,0,y,.1,.1,.05,29,8);
  disk(valve,0,y,.15,.075,.0125,41,6);
  valve(0,y,.1625,.05,y+.025,.175,32);
  vent([fit(valve,'fixture',1,'Gas regulator • pressure dial and red shutoff')],x,cloud);
 }
 const feed=at(-10.5);
 feed(-.0625,y-.0625,-11.125,.0625,y+.0625,v-.0625,31)[8]=.075;
 for(let i=0;i<6;i++){
  const a=-1.625-i*1.875;
  feed(-.0875,y-.0875,a-.0625,.0875,y+.0875,a+.0625,24)[8]=.125;
  feed(-.025,y+.0875,a-.025,.025,upper-.275,a+.025,11);
 }
 const line=fit(feed,'fixture',1,'Propane refill manifold');
 for(const n of fuel)n.spout=[n.data.x,n.data.y,n.data.z];
 vent([...fuel,line],-10.5,-10);
}

function stockLoft(c){
 const {at,fit,upper}=c;
 partWall(c,0,-13.65,25.5,0,1,1.5,true);
 for(const u of [-9,-4,5,9]){
  const d=at(u,upper,-16.375);
  for(const v of [-.85,0,.725])d(-1.325,0,v,1.325,.1375,v+.125,8);
  for(let j=0;j<8;j++)d(-1.325+.3375*j,.1375,-1,-1.0875+.3375*j,.2,1,9);
  for(let j=0;j<(u<0?3:2);j++)for(let i=0;i<3;i++)for(let k=0;k<2;k++){
   const a=-1.2375+i*.825,b=-.875+k*.875,y=.2+j*.6375;
   d(a,y,b,a+.8125,y+.6375,b+.8625,25)[8]=.077;
   d(a+.35,y,b+.8625,a+.45,y+.6375,b+.875,39);
   d(a+.125,y+.6375,b,a+.2,y+.65,b+.8625,57);
  }
  fit(d,'furniture',1,'Stock loft • pallet of cartons');
 }
 timberRack(c,-9,-6.5,1);toolRack(c,-4.25,-6.5,1);
 for(const z of [-4.25,-8.25]){
  const d=at(2,upper,z);
  d(-2.65,.875,-.825,2.65,1,.825,9);
  for(const x of [-2.4,2.275])for(const v of [-.7,.575])d(x,0,v,x+.125,.875,v+.125,8);
  for(let i=0;i<3;i++)d(-2.375,1,-.675+i*.225,1.25+i*.375,1.075,-.4625+i*.225,8);
  d(-1,1,.325,-.475,1.375,.75,33)[8]=.025;
  d(-1.05,1.375,.25,-.425,1.4375,.8,11);
  d(-.875,1.4375,.5,-.6,1.55,.55,29);
  fit(d,'furniture',1,'Joinery bench, cut stock and vise');
 }
 workstation(c,6.5,-2.25,1,2);
}

function hardware(c){
 const {at,fit}=c;
 fascia(c,0,3.225,21.5,1.175,'HOLLOW HARDWARE + PAINT',.825,.235);
 hardwareWindows(c);
 const d=at();
 for(const k of hands){
  const x=11.65*k;
  d(x-.8,3.225,0,x+.8,4.4,.625,31)[8]=.052;
  // A steel claw hammer against the yellow ends of the fascia.
  d(x-.0625,3.3375,.625,x+.0625,4.025,.7,40);
  d(x-.425,4.025,.625,x+.4,4.2375,.7,11);
  d(x-.475,4,.625,x-.375,4.2625,.7,54);
  d(x+.4,3.95,.625,x+.5,4.15,.7,11);
  fit(d,'trim',1,'Hardware • hammer crest');
 }
 for(const [x,text] of [[-10.5,'PROPANE'],[-6.75,'THINNER'],[-3,'PAINT'],[3,'TOOLS'],[6.75,'LUMBER']]){
  sign(c,x,2.425,-3.5,2.525,.55,text,.05,x< -4?32:33,41,text+' • aisle sign');
  for(const a of [x-1,x+1])d(a,2.975,-3.475,a+.025,3.925,-3.425,11);
  fit(d,'trim',1,'Aisle sign hangers');
 }
 const start=c.f.nodes.length;
 propane(c);
 paintRack(c,-6.75,-6.5,0,true);
 const fuel=c.f.nodes.slice(start).filter(n=>n.peek().some(a=>a[6]===17));
 gasHeader(c,fuel);
 paintRack(c,-3,-6.5,0,false);
 toolRack(c,3,-6.5,0);timberRack(c,6.75,-6.5,0);
 timberRack(c,-6.75,-14.875,0);toolRack(c,-3,-14.875,0);
 paintRack(c,6.75,-14.875,0,false);
 // Customers can go behind the register, cross the stockroom or use
 // the whole central aisle from the front doors to the cutting bench.
 workstation(c,5,-3.55,0,2);
 workstation(c,3,-14.5,0);
 const chart=at(0,0,-19.25);
 chart(-2,.5,0,2,3,.075,41);
 for(let i=0;i<8;i++)for(let j=0;j<4;j++){
  const u=-1.9+i*.475,y=.625+j*.4875;
  chart(u,y,.075,u+.425,y+.425,.1,[35,32,23,33,60,63,62,38,45,51,36,40][(i+2*j)%12]);
 }
 letters(chart,'COLOR LAB',0,2.65,.075,.0375,33);
 fit(chart,'trim',0,'Color-matching sample wall');
 stockLoft(c);
}

// Pressed brass edges, a dark socket strip and opal bulbs with a proud
// centre. The lens and the two shoulders share edges at the cell snap.
function footlights(d,r,z,count){
 for(const y of [3.3375,4.7]){
  d(-r,y-.1,z,r,y+.1,z+.1125,55);
  d(-r,y-.075,z+.1125,r,y+.075,z+.1375,29);
  for(let j=0;j<count;j++){
   const x=r*((2*j+1)/count-1);
   d(x-.0375,y-.0625,z+.1375,x+.0375,y-.025,z+.175,18);
   d(x-.0625,y-.025,z+.1375,x+.0625,y+.025,z+.2125,18);
   d(x-.0375,y+.025,z+.1375,x+.0375,y+.0625,z+.175,18);
  }
 }
}

function marquee(c){
 const {at,fit}=c;
 const d=at();
 // A quarter-ellipse wraps the canopy round to both return signs.
 // Gauge the hollow sign cabinet as folded sheet, including the lip.
 for(let j=0;j<=12;j++){
  const v=j?1.875+(j-1)*.125:0,V=j?1.875+j*.125:1.875;
  const w=6.9+1.35*Math.sqrt(1-(j/12)**2);
  d(-w,3.175,v,w,3.3375,V,29)[8]=.038;
  d(-w,3.3375,v,w,4.7,V,32)[8]=.0075;
  d(-w-.1,4.7,v,w+.1,4.85,V,55)[8]=.032;
  if(j)for(const k of hands){
   const x=k*w;
   for(const y of [3.3375,4.7]){
    d(x-.125,y-.0875,v,x+.125,y+.0875,V,55);
    if(j%2)d(x-.1875,y-.05,v+.0125,x+.1875,y+.05,V-.0125,18);
   }
   d(x-.05,3.8875,v,x+.05,3.9375,V,55);
  }
 }
 d(-6.9,3.4375,3.375,6.9,3.8875,3.475,39);
 d(-6.9,3.8875,3.375,6.9,3.9375,3.525,55);
 d(-6.9,3.9375,3.375,6.9,4.6,3.475,32)[8]=.032;
 footlights(d,6.9,3.375,55);
 const title=raised(d,'HOLLOW CINEMA',0,4,3.475,.5375,.45);
 letters(d,'MIDNIGHT TIDE    7 PM    9 PM',0,3.4875,3.475,.05,56,2,.0375);
 for(const k of hands){
  // Read the programme from either direction along the sidewalk.
  const side=(l,b,z,r,t,Z,m)=>k<0?d(-Z,b,.9375+l,-z,t,.9375+r,m):d(z,b,.9375-r,Z,t,.9375-l,m);
  footlights(side,.9375,8.25,8);
  side(-.9375,3.525,8.25,.9375,4.5125,8.3,39);
  letters(side,'TIDE',0,4.05,8.3,.05,56,2,.025);
  letters(side,'7 + 9',0,3.675,8.3,.0375,32,2,.025);
  for(let j=-1;j<=1;j++){
   const w=1.025-Math.abs(j)*.3125,y=4.25+.125*j;
   d(5.425*k-w,y,3.475,5.425*k+w,y+.05,3.5125,55)[10]=5;
  }
  for(let j=-3;j<=3;j++){
   const a=[.3125,.1375,.0625,.025][Math.abs(j)],y=4.225+j*.075;
   d(k*5.425-a,y,3.5125,k*5.425+a,y+.075,3.55,18);
  }
 }
 for(let i=-6;i<=6;i++){
  for(const z of [.675,1.725,2.775]){
   d(i-.15,3.1375,z-.15,i+.15,3.175,z+.15,55);
   d(i-.1,3.1,z-.1,i+.1,3.1375,z+.1,18);
  }
  d(i+.475,3.1375,.075,i+.525,3.175,3.3375,55);
 }
 mountTitle(c.s,fit(d,'awning',1,'HOLLOW CINEMA • illuminated marquee and showtimes'),0,title);
 const blade=at(0,4.85);
 blade(-.775,0,.5625,.775,10.9375,1.625,32)[8]=.012;
 blade(-.5875,.2,1.625,.5875,10.65,1.7,29)[8]=.084;
 for(const k of hands){
  for(let j=0;j<3;j++){
   const x=k*(.775+j*.2),h=10.5-j*.625;
   blade(x-.1,0,.625,x+.1,h,1.275,55)[8]=.046;
   blade(x-.0375,.175,1.275,x+.0375,h,1.35,j===0?52:18);
  }
  blade(k*.675-.0375,.15,1.625,k*.675+.0375,10.7,1.7375,52);
 }
 for(let i=0;i<3;i++){
  const r=.675-i*.15,y=10.9375+i*.175;
  blade(-r,y,.5625,r,y+.175,1.65,i%2?52:55)[8]=.0625;
 }
 for(const y of [.75,2.5,4.5,5.25])blade(-.45,y,0,.45,y+.225,.5625,11)[8]=.11;
 for(const [j,ch] of [...'HOLLOWCINEMA'].entries()){
  const y=9.8125-j*.825-(j>=6?.3:0);
  // Cut the diffuser itself to the letter outline. Both colours need
  // their luminous material on the face as well as the exposed sides.
  const lens=(l,b,z,r,t,Z)=>blade(l,b,z,r,t,Z+.0375,j<6?18:52);
  raised(lens,ch,0,y,1.7,.6375,0);
 }
 blade(-.375,5.4,1.7,.375,5.475,1.775,55);
 fit(blade,'trim',1,'HOLLOW CINEMA • vertical neon blade');
 // Ribbed masonry fins draw the eye to the sign from the ends of the block.
 for(const k of hands){
  const wall=at(k*3.275,5.25);
  for(let i=-2;i<=2;i++){
   const h=5.85-Math.abs(i)*.4,u=i*.4625;
   wall(u-.2125,0,0,u+.2125,h,.2875,7);
   wall(u-.2125,h,0,u+.2125,h+.175,.375,28);
   wall(u-.05,.35,.2875,u+.05,h-.175,.35,i?55:18)[8]=.075;
  }
  fit(wall,'trim',1,'Stepped Art Deco fin');
 }
}

function poster(c,x,y,v,turn,title,m,level){
 const d=c.at(x,y,v,turn);
 d(-1.1625,0,0,1.1625,2.75,.1,55)[8]=.083;
 d(-1.075,.0875,.1,1.075,2.6625,.15,56)[8]=.075;
 d(-.975,.1875,.15,.975,2.5625,.175,m);
 // Paper-cut moon over a silhouette of the Hollow Bay shoreline.
 for(let j=-8;j<=8;j++){
  const a=Math.sqrt(1-(j/9)**2)*.4125,b=1.7+.05*j;
  d(.35-a,b,.175,.35+a,b+.05,.1875,18);
 }
 for(let i=0;i<10;i++){
  const a=-.975+i*.195;
  d(a,.65,.175,a+.195,.775+.05*((i+1)%3),.2,33);
 }
 d(-.575,.725,.2,-.375,1.625,.2125,39);
 d(-.625,1.625,.2,-.325,1.7125,.2125,29);
 d(-.5375,1.7125,.2,-.4125,1.8625,.2125,18);
 d(-.6125,1.8625,.2,-.3375,1.925,.2125,29);
 letters(d,title,0,.325,.175,.0375,41,1,.025);
 d(-1,2.4375,.175,1,2.4875,.2,18);
 c.fit(d,'trim',level,'Now showing • '+title);
}

function boxOffice(c){
 const {at,fit}=c;
 const d=at();
 for(let i=0;i<5;i++){
  const v=i*.375,w=1.475-Math.max(0,i-1)*.1625;
  // Wrap the counter around a hollow kiosk with a staff door at the back.
  for(const [a,b] of i===4?[[-w,w]]:[[-w,.2-w],[w-.2,w]]){
   d(a,0,v,b,.15,v+.375,29)[8]=.17;
   d(a,.15,v,b,1.05,v+.375,32)[8]=.035;
   d(a-.0625,1.05,v,b+.0625,1.15,v+.375,55)[8]=.09;
  }
  d(-w,2.55,v,w,2.975,v+.375,35)[8]=.045;
  for(const k of hands){
   const x=k*w;
   d(x-.0375,1.15,v,x+.0375,2.55,v+.075,55);
   d(x-.0125,1.15,v+.075,x+.0125,2.55,v+.375,10);
  }
 }
 for(const k of hands){
  const x=k<0?-.9875:.3375;
  d(x,1.15,1.85,x+.65,2.55,1.875,10);
  d(k*.95-.0375,1.15,1.8125,k*.95+.0375,2.55,1.8875,55);
 }
 d(-.3375,1.4875,1.85,.3375,2.55,1.875,10);
 // A brass speaking grille above the ticket slot. The winged HC
 // medallion picks up the paired stripes on the reader board.
 disk(d,0,1.8875,1.875,.15,.0375,55,12);
 disk(d,0,1.8875,1.9125,.1125,.0125,29,10);
 for(let i=-2;i<=2;i++){
  const y=1.875+i*.0375,r=.1-.0125*Math.abs(i);
  d(-r,y,1.925,r,y+.0125,1.9375,55);
 }
 disk(d,0,.6,1.875,.3125,.0375,55,18);
 disk(d,0,.6,1.9125,.2625,.025,29,16);
 letters(d,'HC',0,.5125,1.9375,.025,18,1,.025);
 for(const k of hands){
  for(let j=-1;j<=1;j++){
   const w=.225-.0625*Math.abs(j),y=.575+.1*j;
   d(k*.6-w,y,1.875,k*.6+w,y+.05,1.9125,55)[10]=5;
  }
  d(k*.9125-.025,.15,1.875,k*.9125+.025,1.05,1.9125,55);
 }
 for(const y of [.1875,.95])d(-.8875,y,1.875,.8875,y+.05,1.9125,55);
 d(-1.0625,1.05,1.875,1.0625,1.15,2.05,55);
 d(-.275,1.15,1.775,.275,1.175,2.025,29);
 d(-.1875,1.175,1.8375,.1375,1.2,1.95,57);
 d(-1.05,2.55,1.875,1.05,3,1.95,32);
 letters(d,'TICKETS',0,2.6375,1.95,.0375,18);
 fit(d,'sash',0,'Brass ticket booth and pass-through');
 for(const k of hands){
  poster(c,k*10.5,.35,0,0,k<0?'MIDNIGHT':'THE TIDE',k<0?35:26,0);
  const carpet=at(k*3.375);
  carpet(-1.1125,0,-5.65,1.1125,.025,-1.15,38);
  for(const x of [-1.025,.975])carpet(x,.025,-5.65,x+.05,.0375,-1.15,23);
  fit(carpet,'furniture',0,'Velvet lobby runner');
  // Ropes sag between weighted brass stanchions along the two entries.
  const p=at(k*1.875);
  for(const v of [-2.1,-4.55]){
   cylinder(p,0,0,v,.2,.0625,55,10);
   cylinder(p,0,.0625,v,.0375,.925,55,6);
   cylinder(p,0,.9875,v,.0875,.1125,55,7);
  }
  for(let j=0;j<16;j++){
   const v=-4.55+2.45*j/16,y=.7+.27*((j-7.5)/7.5)**2;
   p(-.05,y,v,.05,y+.1125,v+2.45/16,38);
  }
  fit(p,'furniture',0,'Velvet rope and stanchions');
 }
 const pop=at(-8.8,0,-4.3);
 pop(-2.625,0,-.525,2.625,1,.525,40)[8]=.13;
 pop(-2.7,1,-.6375,2.7,1.1,.6375,28);
 pop(-1.8,.15,.525,1.8,.825,.6,32);
 letters(pop,'POPCORN',0,.3,.6,.05,18);
 pop(-2.125,1.1,-.4,-.425,1.325,.4,32);
 for(const a of [-2.125,-.5])for(const v of [-.4,.325])pop(a,1.325,v,a+.075,2.45,v+.075,55);
 pop(-2.05,1.325,.35,-.5,2.45,.375,10);
 for(let j=0;j<12;j++){
  const u=-2.025+j*.125;
  pop(u,1.325,-.275,u+.125,1.5625+.0375*(j%4),.325,j%3?39:23);
 }
 pop(-2.1875,2.45,-.45,-.3625,2.7,.45,32);
 for(let i=0;i<6;i++){
  const u=.2+i*.35;
  cylinder(pop,u,1.1,.1,.125,.2625,34,7);
  cylinder(pop,u,1.3625,.1,.1375,.075,32,7);
 }
 fit(pop,'furniture',0,'Lobby popcorn counter').glazed=true;
}

function seats(c,x,y,z,n,l){
 const d=c.at(x,y,z);
 // Seat backs point toward the lobby. Each row has a shared steel
 // fixing rail, two armrests per end and a clear aisle on both sides.
 const w=n*.8125;
 d(-w/2,0,-.075,w/2,.075,.075,11)[8]=.18;
 for(let j=0;j<n;j++){
  const a=(j+.5)*.8125-w/2;
  d(a-.0875,.075,-.075,a+.0875,.4125,.075,29);
  d(a-.35,.4125,-.325,a+.35,.55,.225,38);
  d(a-.35,.55,.15,a+.35,1.05,.3,38);
  d(a-.3125,1.05,.1875,a+.3125,1.15,.325,38);
  d(a-.0875,.8,.3,a+.0875,.8875,.3125,55)[8]=.125;
 }
 for(let j=0;j<=n;j++){
  const a=j*.8125-w/2;
  d(a-.0375,.075,-.025,a+.0375,.675,.1,11);
  d(a-.05,.675,-.275,a+.05,.75,.2625,40);
 }
 c.fit(d,'furniture',l,l?'Balcony velvet seats':'Orchestra velvet seats');
}

// The feature on the marquee, in three thin layers on the screen.
// The lighthouse, its reflection and the lettering all tear with it.
function midnightTide(c){
 const panel=c.at(0,0,-19.0125);
 const paint=(...a)=>{panel(...a)[8]=.027;};
 paint(-5.9375,1,0,5.9375,6.8125,.0125,56);
 paint(-5.9375,3.575,.0125,5.9375,6.5,.025,33);
 paint(-5.9375,2.9875,.0125,5.9375,3.575,.025,35);
 disk(paint,2.65,4.975,.025,1.0625,.0125,18,48);
 for(let i=0;i<8;i++){
  const x=2.65+.2*Math.sin(i*3),w=1.05-i*.1,y=3.5-i*.0625;
  paint(x-w,y,.025,x+w,y+.0375,.0375,i%3?23:39);
 }
 for(let i=0;i<18;i++){
  const x=-5.9375+i*.275,y=3.7+.4*Math.cos(i*.24);
  paint(x,3.1375,.025,x+.275,y,.0375,56);
 }
 paint(-4.375,3.5625,.025,-3.625,3.8125,.05,39);
 for(let j=0;j<6;j++){
  const w=.325-j*.025,y=3.8125+j*.25;
  paint(-4-w,y,.025,-4+w,y+.25,.05,j===3?38:39);
 }
 paint(-4.3875,5.3125,.025,-3.6125,5.425,.05,56);
 paint(-4.2375,5.425,.025,-3.7625,5.75,.05,18);
 paint(-4.375,5.75,.025,-3.625,5.8625,.05,56);
 paint(-4.1875,5.8625,.025,-3.8125,5.975,.05,56);
 paint(-3.7625,5.5625,.025,.6875,5.6125,.0375,39);
 for(const [x,y] of [[-2.5,4.8],[-1,6],[.2,4.25],[1.3,5.95],[4.375,5.25],[5.3,4]]){
  paint(x-.0875,y,.025,x+.0875,y+.025,.0375,50);
  paint(x-.0125,y-.075,.025,x+.0125,y+.1,.0375,50);
 }
 letters(panel,'MIDNIGHT TIDE',0,1.65,.0125,.125,18,1,.0125);
 for(const y of [1.35,2.7875])paint(-5.4125,y,.0125,5.4125,y+.0375,.025,23);
 c.fit(panel,'trim',0,'Midnight Tide • lighthouse title card');
}

function auditorium(c){
 const {at,fit,upper}=c;
 for(const k of hands){
  partWall(c,8.05*k,-12.5,13.5,1,0);
  partWall(c,4.025*k,-5.75,8.05,0,0,-k*.65);
  const p=at(k*3.375,0,-5.6875);
  p(-1.05,2.55,0,1.05,3.025,.0875,26);
  letters(p,'THEATER',0,2.6625,.0875,.0375,18);
  fit(p,'trim',0,'Theater entry');
  for(const v of [-16.375,-12.75,-9.125]){
   const q=at(k*7.9875,0,v,k<0?1:3);
   q(-1.475,1.325,0,1.475,4.45,.05,38);
   for(const x of [-1.425,1.375])q(x,1.325,.05,x+.05,4.45,.0875,55);
   q(-.2375,2.625,.05,.2375,3.8,.1125,29);
   q(-.15,2.75,.1125,.15,3.675,.2375,18);
   for(const y of [2.6875,3.675])q(-.2,y,.1125,.2,y+.0625,.2875,55);
   fit(q,'trim',0,'Velvet acoustic panel and wall sconce');
  }
 }
 poster(c,0,.525,-5.6875,0,'TONIGHT',35,0);
 // The lobby approach climbs to the back row. From there the rake
 // drops one 150 mm riser per row to the level crosswalk by the screen.
 for(let i=0;i<7;i++){
  const d=at(),v=-6-i*.3125,h=(i+1)*.15;
  d(-7.95,0,v-.3125,7.95,h-.0375,v,8)[8]=.11;
  d(-7.95,h-.0375,v-.3125,7.95,h,v,48);
  fit(d,'stair',0,'Lobby to orchestra');
 }
 for(let i=0;i<7;i++){
  const h=(7-i)*.15,v=-8.1875-i*1.225,p=at();
  p(-7.95,0,v-1.225,7.95,h-.0375,v,8)[8]=.12;
  p(-7.95,h-.0375,v-1.225,7.95,h,v,48);
  for(const k of hands){
   const u=k<0?-6.8125:.875;
   p(u,h-.075,v-1.2375,u+5.9375,h,v-1.225,40);
   p(k*7-.075,h-.0625,v-1.2375,k*7+.075,h,v-1.225,18);
  }
  fit(p,'stair',0,'Raked orchestra deck and aisle lights');
  for(const k of hands)seats(c,k*3.8,h,v-.5375,7,0);
 }
 const screen=at(0,0,-19.25);
 screen(-7.3,0,0,7.3,.375,1.35,40)[8]=.2;
 screen(-6.25,.625,0,6.25,7.175,.1875,29)[8]=.035;
 screen(-6.05,.85,.1875,6.05,6.95,.2375,39);
 for(const k of hands)for(let j=0;j<9;j++){
  const x=k*(6.175+.2*j);
  const fold=screen(x-.1,.375,.2375,x+.1,7.5,.575+(j%2)*.1625,38);
  fold[8]=.09;fold[10]=7;
 }
 for(let j=-17;j<=17;j++){
  const x=j*.4,y=7.075+.1*(j%4)**2/4;
  screen(x-.2,y,.2375,x+.2,7.725,.6125,38)[8]=.095;
 }
 fit(screen,'wall',0,'Wide cinema screen, stage and velvet curtains');
 midnightTide(c);
 // A three-sided brass guard leaves a sightline from the upper rows.
 const rail=at(0,upper);
 for(const k of hands){
  const x=k*7.4625;
  rail(x-.0625,0,-19.25,x+.0625,.15,-9.4375,40);
  rail(x-.0625,.925,-19.25,x+.0625,1,-9.4375,55);
  for(let i=0;i<=12;i++)rail(x-.025,.15,-19.25+.8*i,x+.025,.925,-19.2+.8*i,29);
 }
 rail(-7.4,0,-9.5,7.4,.325,-9.375,40);
 rail(-7.4,.9,-9.5,7.4,1,-9.375,55);
 for(let i=-14;i<=14;i++)rail(i*.5-.025,.325,-9.4875,i*.5+.025,.9,-9.4,29);
 fit(rail,'trim',1,'Dress circle rail');
 for(let i=0;i<3;i++){
  const p=at(0,upper),v=-8.875+i*1.325,h=.15*i;
  if(i){
   p(-6.875,0,v,6.875,h,v+1.325,48);
   fit(p,'stair',1,'Dress circle rake');
  }
  for(const k of hands)seats(c,k*3.8,upper+h,v+.525,7,1);
 }
 // A projection window above the back row, with a walk-in booth.
 partWall(c,-1,-3.575,15,0,1,5.75,true);
 for(const x of [-2.4,1.825]){
  const p=at(x,upper,-2.9);
  p(-.425,0,-.325,.425,.125,.45,29);
  p(-.175,.125,-.1875,.175,1.175,.3125,11);
  p(-.4125,1.175,-.325,.4125,1.75,.6125,29);
  p(-.15,1.4125,-.6125,.15,1.7125,-.325,54);
  p(-.125,1.4375,-.65,.125,1.6875,-.6125,50);
  for(const u of [-.3875,.3875]){
   const reel=(...a)=>p(a[0],a[2]+2.025,a[1],a[3],a[5]+2.025,a[4],a[6]);
   cylinder(reel,u,-.0875,0,.375,.1375,36,14);
   cylinder(reel,u,.05,0,.0875,.0625,56,8);
  }
  fit(p,'furniture',1,'35 mm projector • twin reels');
 }
 poster(c,-10.5,upper+.45,-.25,2,'MATINEE',33,1);
}

function cinema(c){
 marquee(c);cinemaWindows(c);boxOffice(c);auditorium(c);
}

// A turned disk normal to the shopfront. Cylinders in the kit are
// vertical, so exchange only the pen's height and depth axes here.
function disk(d,x,y,z,r,depth,m,n=24,inner=0){
 cylinder((a,b,v,A,B,V,mat)=>d(a,v,b,A,V,B,mat),x,z,y,r,depth,m,n,inner);
}

function portico(c){
 const {at,fit,top,pitch,roof}=c;
 const d=at();
 d(-12.375,3.5,1.5375,12.375,4.7,1.7875,28)[8]=.48;
 d(-12.5,3.425,1.525,12.5,3.5375,1.9,51);
 d(-12.5,4.7,1.525,12.5,4.825,1.925,51);
 d(-9.125,3.6125,1.7875,9.125,4.6125,1.825,35)[8]=.072;
 const title=raised(d,'FIRST VILLAGE BANK',0,3.7375,1.825,.7375,.43,true);
 for(const y of [3.65,4.5375])d(-9,y,1.825,9,y+.0375,1.875,55)[10]=5;
 for(const k of hands){
  const x=10.75*k;
  disk(d,x,4.0875,1.7875,.475,.05,55,20);
  disk(d,x,4.0875,1.8375,.3875,.05,35,18);
  letters(d,'FV',x,3.95,1.8875,.0375,18);
 }
 mountTitle(c.s,fit(d,'trim',1,'FIRST VILLAGE BANK • gilt frieze'),0,title);
 // Lantern brackets pick up the front flutes of the two inner columns.
 for(const k of hands){
  const p=at(k*3.25,0,1.35);
  p(-.1125,1.8875,0,.1125,2.55,.1125,55);
  p(-.0625,1.9875,.1125,.0625,2.0625,.4875,29);
  for(const [b,t,w,m] of [[2.0625,2.15,.1625,55],[2.15,2.2375,.2125,29],
   [2.2375,2.8875,.1625,18],[2.8875,2.95,.2375,29],[2.95,3.0125,.175,55],[3.0125,3.0875,.05,29]])
   p(-w,b,.45-w,w,t,.45+w,m);
  for(const a of [-.1875,.15])for(const v of [.2625,.6])p(a,2.2375,v,a+.0375,2.8875,v+.0375,55);
  fit(p,'fixture',0,'Portico • bronze and opal lantern');
 }
 const y=top+.4,Y=y+2.475;
 pitch(y,Y,33,[-11.625,-.325,11.625,.1875],[0,-.325,0,.1875],28,.35);
 for(const k of hands){
  const a=k<0?-12.125:11.625,b=k<0?-.5:0;
  pitch(y,Y,33,[a,-.5,a+.5,.475],[b,-.5,b+.5,.475],51,.4);
 }
 roof.send('roof',2,4,'Bank • fitted limestone pediment');
 d(-12.375,top+.075,0,12.375,y,.5,28);
 for(let j=-24;j<=24;j++)d(j*.5-.125,top-.0875,.475,j*.5+.125,top+.075,.6375,51);
 const h=y+1.025;
 disk(d,0,h,.1875,.8875,.15,55,40);
 disk(d,0,h,.3375,.8625,.0625,55,40,.8);
 disk(d,0,h,.3375,.8,.0375,39,36);
 for(let j=0;j<60;j++){
  const a=j*Math.PI/30,r=j%5?.7375:.6875,x=r*Math.sin(a),b=h+r*Math.cos(a);
  const w=j%5?.0125:.0375,H=j%5?.0125:.05;
  d(x-w,b-H,.375,x+w,b+H,.4,j%5?55:29);
 }
 for(let j=0;j<10;j++){
  d(-.0375-.035*j,h+.025*j,.4,.0375-.035*j,h+.075+.025*j,.45,29);
  d(-.0375+.0525*j,h+.03*j,.4,.0375+.0525*j,h+.075+.03*j,.45,29);
 }
 disk(d,0,h,.375,.0875,.1375,55,8);
 fit(d,'trim',2,'Village clock and limestone dentils');
}

function tellers(c){
 const {at,fit}=c;
 for(let i=0;i<5;i++){
  const x=-10.125+3*i,d=at(x,0,-8.5);
  d(-1.5,0,-.55,1.5,.15,.55,20);
  d(-1.5,.15,-.5,1.5,1,.5,40)[8]=.185;
  d(-1.4,.2375,.5,1.4,.9125,.55,9);
  d(-1.3,.325,.55,1.3,.825,.575,40);
  d(-1.5,1,-.6875,1.5,1.1,.6875,28);
  d(-1.5,1.1,-.05,-1.3875,2.875,.0625,55);
  if(i===4)d(1.3875,1.1,-.05,1.5,2.875,.0625,55);
  d(-1.5,2.65,-.0875,1.5,2.875,.1,40);
  for(const k of hands){
   const a=k<0?-1.3875:.5;
   d(a,1.1,0,a+.8875,2.65,.025,10);
   d(k*.5-.0375,1.1,-.0625,k*.5+.0375,2.65,.075,55);
  }
  d(-.4625,1.575,0,.4625,2.65,.025,10);
  d(-.3125,1.1,-.2375,.3125,1.1375,.375,55);
  d(-.225,1.1375,.1,.225,1.1625,.275,57);
  d(-.2375,2.3625,.025,.2375,2.75,.125,35);
  letters(d,String(i+1),0,2.425,.125,.0375,18);
  d(-1.1375,1.1,-.475,-.675,1.3875,-.175,56);
  d(-1.1,1.175,-.175,-.7125,1.35,-.1625,33);
  fit(d,'sash',0,'Teller '+(i+1)+' • walnut, brass and security glass');
  chair(d,0,0,-1.25,-1,35);
  fit(d,'furniture',0,'Teller chair');
 }
 // A dark runner turns from the colonnade to the gap beside the tills.
 const p=at();
 p(-2,0,-6.75,2,.025,-1.65,60);
 for(const x of [-1.9,1.85])p(x,.025,-6.625,x+.05,.0375,-1.75,39);
 fit(p,'furniture',0,'Woven lobby runner');
 for(const x of [-8.5,-4.5]){
  const d=at(x,0,-4.125);
  d(-1.375,.9875,-.4875,1.375,1.075,.4875,28);
  for(const a of [-1.125,.925])d(a,0,-.375,a+.2,.9875,.375,40);
  for(const u of [-.9375,0,.9375]){
   d(u-.175,1.075,-.4,u+.175,1.125,-.025,57);
   d(u-.2,1.075,.0625,u+.1875,1.0875,.3,60);
   d(u+.0625,1.0875,.075,u+.0875,1.1125,.2875,55);
  }
  fit(d,'furniture',0,'Deposit slips and chained pens');
 }
 // A cash machine faces the waiting bench across the side of the hall.
 const atm=at(12.75,0,-5.375,3);
 atm(-.7375,0,0,.7375,2.35,.575,11)[8]=.065;
 atm(-.675,.125,.575,.675,2.275,.625,35)[8]=.06;
 atm(-.5125,1.1375,.625,.5125,1.8,.6875,56);
 atm(-.45,1.2,.6875,.45,1.7375,.7,33);
 letters(atm,'FV',0,1.35,.7,.0375,50);
 letters(atm,'ATM',0,1.8875,.625,.05,18);
 atm(-.575,.85,.625,.575,.9625,.9375,54)[8]=.16;
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const x=-.2+i*.1125,z=.675+j*.075;
  atm(x,.9625,z,x+.0875,.9875,z+.05,i===3?35:29);
 }
 atm(-.45,.4875,.625,.45,.6125,.6875,29);
 atm(-.3125,.55,.6875,.3125,.575,.8125,57);
 fit(atm,'furniture',0,'Bank cash machine, keypad and receipt');
 const waiting=at(12.375,0,-9,3);
 bench(waiting,0,0,0,3.125);
 fit(waiting,'furniture',0,'Bank waiting bench');
 const print=at(12.75,0,-9,3);
 shoreStudy(print,-1.15,1.3125,2.3,1.475,0);
 fit(print,'trim',0,'Harbor print');
}

function vault(c){
 const {at,fit}=c;
 // The vault is a room. The open steel leaf parks on the right jamb,
 // clear of the 2.45 m throat, and a cut exposes the deposit boxes.
 const d=at(4.25,0,-13.875);
 for(const k of hands){
  const x=k<0?-5.75:5.45;
  d(x,0,-5.125,x+.3,3.525,0,11)[8]=.24;
  const a=k<0?-5.45:1.225;
  d(a,0,-.35,a+4.225,3.525,0,11)[8]=.31;
  d(k*1.325-.1,0,0,k*1.325+.1,2.825,.1875,54)[8]=.19;
 }
 d(-5.45,0,-5.125,5.45,3.525,-4.8,11)[8]=.29;
 d(-5.75,3.525,-5.125,5.75,3.775,0,11)[8]=.18;
 d(-1.225,2.725,-.35,1.225,3.525,0,11)[8]=.31;
 d(-1.425,2.725,0,1.425,2.9125,.1875,54);
 letters(d,'VAULT',0,3.025,0,.05,55);
 fit(d,'wall',0,'Steel vault • floor-to-ceiling shell');
 const door=at(7.45,1.675,-13.875);
 const leaf=(...args)=>{door(...args)[8]=.36;};
 for(const y of [-.875,.875])door(-1.825,y-.15,.05,-1.1,y+.15,.375,54);
 disk(leaf,0,0,0,1.5125,.35,36,48);
 disk(leaf,0,0,.35,1.3625,.1125,11,42);
 disk(leaf,0,0,.4625,1.2,.05,54,36);
 disk(door,0,0,.5125,.2375,.25,55,16);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  disk(door,Math.cos(a)*1.2875,Math.sin(a)*1.2875,.4625,.0625,.0625,55,7);
 }
 disk(door,0,0,.7625,.625,.075,55,32,.55);
 door(-.5875,-.05,.7625,.5875,.05,.8375,55);
 door(-.05,-.5875,.7625,.05,.5875,.8375,55);
 fit(door,'wall',0,'Open vault door, locking bolts and handwheel');
 for(const k of hands){
  const wall=at(4.25+2.6*k,0,-18.675);
  wall(-2.5,0,0,2.5,2.925,.4,29)[8]=.06;
  for(let j=0;j<7;j++)for(let i=0;i<8;i++){
   const u=-2.475+i*.625,y=.1125+j*.3875;
   wall(u,y,.4,u+.575,y+.35,.45,(j+i)%2?36:54);
   wall(u+.175,y+.125,.45,u+.4,y+.2,.475,55);
   wall(u+.4125,y+.1375,.45,u+.475,y+.2,.4875,29);
  }
  fit(wall,'furniture',0,'Safe deposit boxes and keyways');
 }
 for(const k of hands){
  const cash=at(4.25+3.375*k,0,-16.675);
  for(const a of [-1,.85])cash(a,0,-.375,a+.15,.75,.375,11);
  cash(-1.1,.75,-.55,1.1,.85,.55,36);
  for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
   const u=(i-(4-j)/2)*.325,y=.85+j*.15;
   cash(u-.15,y,-.275,u+.15,y+.15,.275,55);
   cash(u-.125,y+.15,-.2,u+.125,y+.1625,.2,23);
  }
  fit(cash,'furniture',0,'Bullion and counting bench');
 }
}

function bank(c){
 const {at,fit,upper}=c;
 portico(c);bankWindows(c);tellers(c);vault(c);
 // Meeting rooms face the street, across a full-width landing from the
 // three rear offices. Every inner door has the same 1.75 m clear width.
 for(const x of [-8.5,0,8.5]){
  partWall(c,x,-13.875,8.5,0,1,0,true);
  workstation(c,x,-16.5,1);
  const p=at(x-4.1625,upper,-16.625,1);
  library(p,2.075,9);
  fit(p,'furniture',1,'Office files and bound ledgers');
  const art=at(x+(x>5?4.25:4.1875),upper,-16.5,3);
  shoreStudy(art,-.675,1.175,1.35,.975,1);
  fit(art,'trim',1,'Hollow Bay shoreline print');
 }
 for(const x of [-4.25,4.25])partWall(c,x,-16.5625,5.375,1,1);
 partWall(c,-6.875,-8.875,11.75,0,1,2.625,true);
 partWall(c,-1,-4.5625,8.625,1,1);
 partWall(c,2.9375,-8.875,7.875,0,1,0,true);
 partWall(c,6.875,-4.5625,8.625,1,1);
 table(c,-7,-4.575,1,7,5,35);
 workstation(c,2.875,-4.5,1,2);
 const p=at(-12.725,upper,-4.5,1);
 library(p,3.5,2);
 fit(p,'furniture',1,'Boardroom library');
 workstation(c,-5.875,-15,0);
}

// Call after suburbanHorizon() and before ready(). Remove the distant
// scenery only where real streets and buildings now occupy the same land.
export function mainStreet(s){
 if(s.playArea)s.playArea[2]=Math.min(s.playArea[2],alley);
 if(s.far){
  const strip=box(-halfStreet,-2,alley,halfStreet,48,-60),far=[],removed=[];
  for(const a of s.far)subtract(a,strip,far,removed);
  s.far=far;
 }
 street(s);
 for(const shop of shops){
  const c=sitePlan(s,shop);
  structure(c);envelope(c);stairway(c);roofline(c);
  shop.room(c);
  lights(c);
 }
}
