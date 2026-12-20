// The north walk ends at the street. Dimensions below are metres from the
// centre of the house and garage, with Y measured from the finished oak.
import {pen,stock,gauges,sash,cylinder} from '../../solid/kit.js';
import {U} from '../../solid/runs.js';
import {pitchedRoof} from './pitchedRoof.js';
import {readingLamp,pendant} from '../../solid/suites.js';

const floor=.30,storey=3.375,ceiling=3.125,upstairs=2.8,eaves=6.4;
const xs=[-9.6,-3.6,1.25,5.55],zs=[-5,.6,6.2];
const stairX=-1,stairZ=-2.35,treads=18,going=.2875,rise=storey/treads;
const landing=stairZ+treads*going;

// Only use stock at actual joints. A cut through an applied moulding
// should not uncover a duplicate rail or a second layer of masonry.
function join(s,f,d,kind,l,bay,tag,against){
 return s.add(kind,stock(gauges(d.take(),kind),against),f,l,{bay,tag});
}

function shell({s,f,at}){
 const d=at();
 // Flush walks over the site's 15 cm grade and a single broad stone step.
 for(const [a,b,z] of [[-1.28,.98,-6.8],[5.93,9.37,-4.55]]){
  d(a,-.15,-18,b,-.125,z,21);
  for(const x of [a-.1,b])d(x,-.15,-18,x+.1,-.125,z,26);
 }
 d(-1.65,-.15,-6.8,1.35,0,-5.15,28);
 d(-1.35,-.15,6.35,1.35,0,7.35,21);
 d.send(s,'slab',f,0,1,{tag:'Flagstone walks'});
 for(let i=0;i<3;i++){
  const a=i?xs[i]:-9.75,b=i===2?5.7:xs[i+1],z=i?-5.15:-6.35;
  d(a,-.15,z,b,-.05,6.35,5);
  d(a,-.05,z,b,0,6.35,i===2?45:9);
  d.send(s,'slab',f,0,i,{tag:'Ground floor'});
 }
 d(-3.6,-.15,-6.35,-3.45,0,-5.15,20);
 d(5.7,-.15,-4.55,9.75,0,3.65,5);
 d.send(s,'slab',f,0,2,{tag:'Carriage house footing'});

 for(let l=0;l<2;l++){
  const p=at(0,0,l),h=l?upstairs:ceiling;
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   const x=xs[i],z=zs[j],bay=Math.min(i,2)+3*Math.min(j,1);
   p(x-.15,0,z-.15,x+.15,h,z+.15,l?40:j===1&&(i===1||i===2)?8:51);
   p.send(s,'post',f,l,bay,{strength:l?1.5e6:2.6e6});
  }
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const a=i?xs[i]:-9.75,b=i===2?5.7:xs[i+1],z=j?.6:i?-5.15:-6.35,Z=j?6.35:.6;
   const bay=i+3*j;
   function layer(x0,z0,x1,z1,wear=9){
    p(x0,h,z0,x1,h+.0375,z1,12);
    p(x0,h+.0375,z0,x1,l?eaves-storey:h+.2,z1,8)[8]=.41;
    if(!l)p(x0,h+.2,z0,x1,storey,z1,wear);
   }
   if(!bay){
    // A ring beam around the double-height great room.
    p(a,h,z,b+.15,h+(l?.225:.25),z+.3,40);
    p(a,h,z+.3,a+.3,h+(l?.225:.25),Z,40);
    p(b-.15,h,z+.3,b+.15,h+(l?.225:.25),-5.15,40);
    p(b-.15,h,-5.15,b,h+(l?.225:.25),Z-.15,40);
    p(a+.3,h,Z-.15,b,h+(l?.225:.25),Z,40);
   }else if(!l&&i===1){
    // The well is open over every tread. Its trimmers run outside both
    // strings and end flush with the first and last risers.
    const near=j?z:stairZ,far=j?landing:Z;
    layer(a,near,stairX,far);
    layer(1.1,near,b,far);
    if(!j)layer(a,z,b,near);
    else{
     layer(a,far,b,4.30);
     layer(a,4.30,-.8,Z,45);
     layer(-.8,4.30,b,Z);
    }
   }else layer(a,z,b,Z);
   // Carry the garage ceiling on the adjoining joists. The rear bay
   // supplies the garage casement's head track in the glazing solver.
   if(!l&&i===2)p(5.7,h,j?.6:-4.55,9.75,3.25,j?3.65:.6,8)[8]=.43;
   p.send(s,'slab',f,l+1,bay,{tag:!bay?'Great room tie beam':l?'Attic joists':'Oak floor'});
  }
 }
}

// Facade pens face out. From outside to inside: a projecting drip, masonry
// reveal, a separate glazed sash, blind, then gathered fabric on a pole.
function casement({s,f},d,l,bay,wall,c,w,low,top,lights,drop,curtains){
 const a=c-w/2,b=c+w/2,u=a+.05,v=b-.05,y=low+.05,Y=top-.05;
 for(const x of [a,v])d(x,low,-.05,x+.05,top,.0625,40);
 for(const h of [low,Y])d(u,h,-.05,v,h+.05,.0625,40);
 // A solid oak mullion divides the casements. The much finer lead
 // lattice lies on the glass, set back from the face of the wood.
 const mullion=.05,pitch=(v-u+mullion)/lights;
 const edge=j=>Math.round((u+j*pitch)*U)/U;
 for(let j=0;j<lights;j++){
  const x=edge(j),X=edge(j+1)-mullion,mid=Math.round((x+X)*U/2)/U;
  if(j)d(x-mullion,y,-.05,x,Y,.0625,40);
  d(x,y,0,X,Y,.025,10);
  d(mid,y,.025,mid+.0125,Y,.0375,29);
 }
 for(let i=1;i<3;i++){
  const h=Math.round((y+i*(Y-y)/3)*U)/U;
  d(u,h,.0375,v,h+.0125,.05,29);
 }
 sash(s,d,f,l,bay,wall);
 const hem=top-drop*(top-low);
 d(a,top-.025,-.15,b,top,-.05,40);
 // Finish 6 on fabric is the engine's slatted Venetian weave, including
 // ladder tapes. The bottom rail and pull cord have their own stock.
 const blind=d(u,hem,-.1125,v,top-.025,-.0875,46);
 blind[8]=.085;blind[10]=6;
 d(u,hem-.0375,-.125,v,hem,-.075,41);
 d(v,Math.max(low+.13,hem-.38),-.125,v+.025,top-.025,-.10,55);
 if(curtains){
  d(a-.23,top,-.35,b+.23,top+.0625,-.15,40);
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const x=side<0?a-.185+j*.15:b+.035-j*.15,k=j===1?-.3375:-.30;
   const line=d(x,.15+j*.025,k,x+.15,top,k+.05,curtains);
   line[8]=.052;line[10]=7;
  }
 }
 d.send(s,'trim',f,l,bay,{tag:'Venetian blind and linings'});
}

// Each span stops at a real post. Cut the inside plaster and the outside
// masonry to the very same openings, so neither can cover a passage.
function facade(house,x,z,side,l,bay,a,b,openings,mat=l?27:7){
 const {s,f,at}=house,d=at(x,z,l,side),height=l?upstairs:ceiling;
 function panel(from,to,y,Y){
  if(to<=from||Y<=y)return;
  if(l)d(from,y,-.15,to,Y,.15,mat)[8]=.33; // Render on lath and studs.
  else{
   d(from,y,-.1125,to,Y,.15,mat);
   d(from,y,-.15,to,Y,-.1125,12);
  }
 }
 let last=a;
 const lower=(x,X)=>{
  if(!l&&(side%2===0||side===3&&bay===3||mat===51))d(x,0,.15,X,.325,.215,51);
  d(side%2&&x===a?x+.0625:x,0,-.2,side%2&&X===b?X-.0625:X,.1375,-.15,40);
 };
 let skirting=a;
 for(const [c,w,low,top] of openings){
  const left=c-w/2,right=c+w/2;
  panel(last,left,0,height);panel(left,right,top,height);
  if(low){
   panel(left,right,0,low);
   const casing=l?40:51;
   d(left-.0875,low-.075,.15,right+.0875,low,.325,l?40:28);
   d(left-.05,low-.05,-.25,right+.05,low,-.15,9);
   d(left-.075,top,.15,right+.075,top+.075,.225,l?40:28);
   d(left-.1,top+.075,.15,right+.1,top+.1,.2625,casing);
   for(const q of [left-.05,right])d(q,low,.15,q+.05,top,.2,casing);
  }else{
   const jamb=side===2?.25:.10;
   lower(skirting,left-jamb);skirting=right+jamb;
  }
  last=right;
 }
 panel(last,b,0,height);lower(skirting,b);
 const cut=side%2?.0625:0;
 d(a+cut,height-.11,-.2125,b-cut,height,-.15,40);
 const wall=d.send(s,'wall',f,l,bay,{tag:l?'Pargeted wall':'Masonry and plaster'});
 for(const op of openings)if(op[2])casement(house,d,l,bay,wall,...op);
}

function elevations(house){
 const {s,f,at}=house;
 // Local horizontal coordinates reverse on the north and east elevations.
 for(let l=0;l<2;l++){
  const d=at(0,0,l),h=l?upstairs:ceiling;
  for(const x of [-9.6,-3.6]){
   d(x-.15,0,-6.35,x+.15,h,-6.05,l?40:51);
   d(x-.15,0,-6.05,x+.15,h,-5.15,l?27:7);
  }
  d.send(s,'wall',f,l,0,{tag:'Projecting gable returns'});
  facade(house,-6.6,-6.2,2,l,0,-2.85,2.85,
   [l?[0,2.8,.44,2.36,4,.16,0]:[0,3.6,.59,2.64,4,.21,39]]);
  facade(house,0,-5,2,l,1,-1.1,3.45,
   l?[[1.175,2.35,.72,2.31,3,.34,39]]:[[.15,1.95,0,3.0],[2.39,1.08,.79,2.55,2,.32,0]]);
  facade(house,3.4,-5,2,l,2,-2,2,
   [[0,2.38,l?.72:.91,l?2.31:2.59,3,l?.44:.25,l?46:0]]);
  facade(house,-6.6,6.2,0,l,3,-2.85,2.85,[[0,2.85,.77,l?2.32:2.56,3,l?.5:.23,39]]);
  facade(house,0,6.2,0,l,4,-3.45,1.1,l?
   [[-2.72,.98,1.24,2.31,2,.88,0],[.20,1.15,.74,2.31,2,.29,0]]:
   [[-2.36,1.24,.81,2.56,2,.39,0],[0,1.8,0,2.54]]);
  facade(house,3.4,6.2,0,l,5,-2,2,[[0,2.17,l?.78:1.08,l?2.32:2.52,3,.37,l?39:0]]);
  facade(house,-9.6,0,3,l,0,-4.85,.45,[[-.70,1.34,l?.64:.84,l?2.35:2.57,2,.3,0]]);
  facade(house,-9.6,0,3,l,3,.75,6.05,[[3.55,2.18,.76,l?2.32:2.56,3,l?.36:.24,39]]);
  facade(house,5.55,0,1,l,2,-.45,4.85,l?[[2.32,1.92,.83,2.31,3,.37,0]]:[[1.72,1.65,0,2.45]]);
  facade(house,5.55,0,1,l,5,-6.05,-.75,l?[[-3.77,2,.8,2.33,3,.55,39]]:[]);
 }
}

// A shallow arched head. The spring is above the full clear height,
// even at the two outermost voussoirs.
function arch(d,c,w,top,depth,mat,fill){
 const n=5,r=w/2,span=r/n,curve=.36;
 for(let j=0;j<n;j++){
  const t=1-j/(n-1),h=top-curve*t*t;
  for(const side of [-1,1]){
   const x=side<0?c-r+j*span:c+r-(j+1)*span;
   d(x,h,-depth,x+span,h+.15,depth,mat);
   if(j<n-1)d(x,h+.15,-depth,x+span,top+.15,depth,fill);
  }
 }
}

function lantern(d,x,y,z){
 d(x-.085,y+.08,z-.055,x+.085,y+.38,z,29);
 d(x-.14,y,z-.31,x+.14,y+.075,z-.055,29);
 d(x-.103,y+.075,z-.28,x+.103,y+.415,z-.055,18);
 d(x-.157,y+.415,z-.33,x+.157,y+.48,z-.03,29);
 d(x-.076,y+.48,z-.244,x+.076,y+.55,z-.114,55);
 for(const u of [x-.112,x+.087])d(u,y+.075,z-.303,u+.025,y+.415,z-.28,29);
}

function entrance(house){
 const {s,f,at}=house,d=at(-.15,-5);
 // The street arch has the same 2.25 m spring line all the way through
 // the reveal. The brick follows the outside of the dressed stone.
 const {band,send}=pitchedRoof(house,floor);
 const radius=i=>.975*Math.sqrt(Math.max(0,Math.min(1,1-i/12)));
 for(const side of [-1,1]){
  const span=(a,b,z)=>side<0?[-.15-b,z,-.15-a,-4.85]:[-.15+a,z,-.15+b,-4.85];
  const stone=i=>span(radius(i),radius(i-3),-5.275);
  const brick=i=>span(radius(i-3),.975,-5.15);
  for(let i=0;i<15;i++){
   const y=2.25+i*.05;
   band(y,y+.05,1,stone(i),stone(i+1),51,1);
   if(i>=3)band(y,y+.05,1,brick(i),brick(i+1),7,1);
  }
 }
 send('wall',0,1,'Dressed arch and spandrels');
 d(-.1125,2.85,-.325,.1125,3,-.275,28);
 d(-.1125,3,-.325,.1125,3.1,-.15,28);
 for(const side of [-1,1]){
  const x=side*.975;
  for(let j=0;j<6;j++){
   const a=j%2?.19:.24;
   d(side<0?x-a:x,j*.375,-.305,side<0?x:x+a,(j+1)*.375,-.15,j%2?28:51);
  }
  d(side<0?x-.25:x,2.25,-.32,side<0?x:x+.25,2.53,-.15,28);
 }
 d.send(s,'wall',f,0,1,{tag:'Limestone portal'});
 // Both oak leaves are parked open. The high ends of the paired arch
 // are at their free edges. Iron straps face the hall, pulls face in.
 for(const side of [-1,1]){
  const leaf=(a,y,z,b,Y,Z,m)=>d(side<0?-b:a,y,z,side<0?-a:b,Y,Z,m);
  leaf(.89,.025,.15,.975,2.25,1.1,8);
  for(const y of [.29,1.93])leaf(.89,y,.10,.975,y+.075,.15,29);
  for(let k=0;k<5;k++){
   const z=.15+k*.19;
   leaf(.89,2.25,z,.975,2.25+.55*Math.sqrt(1-(1-k/5)**2),z+.19,8);
   leaf(.865,.11,z+.0125,.89,2.18,z+.1775,9);
  }
  for(const y of [.29,1.93]){
   leaf(.8375,y,.15,.865,y+.075,.82,29);
   leaf(.8375,y-.05,.82,.865,y+.125,.91,29);
  }
  leaf(.835,.89,.96,.865,1.19,1.05,29);
  leaf(.775,1,.97,.835,1.09,1.045,55);
  d.send(s,'wall',f,0,1,{tag:'Open arched oak leaf'});
 }
 lantern(d,-1.42,1.39,-.15);
 d.send(s,'fixture',f,0,1,{tag:'Porch lantern'});
 const back=at(0,6.2);
 for(const x of [-.99,.9])back(x,0,.15,x+.09,2.54,.235,40);
 back(-1.05,2.54,.15,1.05,2.67,.26,40);
 back(-1.21,2.67,.15,1.21,2.76,.76,43);
 back.send(s,'trim',f,0,4,{tag:'Garden door'});
}

// Interior walls run along local X. Openings are specified jamb to jamb,
// so base shoes, dado rails and architraves all stop outside the passage.
function partition(house,x,z,side,l,bay,a,b,doors,mat=12){
 const {s,f,at}=house,d=at(x,z,l,side),h=l?upstairs:ceiling;
 function piece(u,v){
  d(u,0,-.1,v,h,.1,mat);
  for(const k of [-.15,.1])d(u,0,k,v,.14,k+.05,40);
 }
 let pos=a;
 for(const [c,w,vault] of doors){
  const left=c-w/2,right=c+w/2,top=vault?2.65:2.4;
  piece(pos,left-.09);pos=right+.09;
  for(const u of [left-.09,right])d(u,0,-.165,u+.09,top+.15,.165,40);
  if(vault)arch(d,c,w,top,.15,40,12);
  else d(left,top,-.16,right,top+.15,.16,40);
  d(left-.09,top+.15,-.1,right+.09,h,.1,mat);
 }
 piece(pos,b);
 for(const k of [-.15,.1])d(a,h-.10,k,b,h,k+.05,40);
 d.send(s,'wall',f,l,bay,{tag:doors.length?'Cased passage':'Partition'});
}

function rooms(house){
 for(let l=0;l<2;l++){
  if(!l)partition(house,-3.6,0,3,0,0,-4.85,.45,[[-3.12,2.24,true]]);
  partition(house,-3.6,0,3,l,3,.75,6.05,[[l?1.96:3.22,l?1.74:2,!l]]);
  partition(house,1.25,0,3,l,2,-4.85,.45,[[-3.41,1.9,!l]],l?8:12);
  partition(house,1.25,0,3,l,5,.75,6.05,[[4.73,1.8]]);
  partition(house,0,.6,0,l,3,-9.45,-3.75,l?[]:[[-5.12,2.1,true]]);
 }
 partition(house,0,.6,0,1,5,1.4,5.4,[],8);
 partition(house,-.8,0,3,1,4,4.2,5.9875,[]);
 partition(house,0,4.30,0,1,4,-3.45,-.95,[[-1.89,1.52]]);
 const {s,f,at}=house,d=at(0,0,1);
 // Stop the plaster at the faces of the trim at the three T-junctions.
 d(-.90,.1375,5.9875,-.70,2.6875,6.05,12);
 d(-.90,0,5.9875,-.70,.1375,6,40);
 for(const x of [-3.5,-.95])d(x,.1375,4.20,x+.05,2.7,4.40,12);
 d.send(s,'wall',f,1,4,{tag:'Bathroom returns'});
 // An oak gallery overlooking the hearth, protected on the open side.
 for(const z of [-4.85,-2.25,.30])d(-3.725,0,z,-3.475,upstairs,z+.15,40);
 d(-3.72,0,-4.85,-3.48,.165,.45,40);
 d(-3.725,.98,-4.85,-3.475,1.065,.45,9);
 d(-3.75,2.55,-4.85,-3.45,upstairs,.45,40);
 for(let j=1;j<25;j++){
  const z=-4.78+j*.206;
  d(-3.63,.165,z,-3.57,.98,z+.05,8);
 }
 join(s,f,d,'trim',1,1,'Minstrels gallery');
}

function stairs({s,f,at}){
 const d=at();
 for(let j=0;j<treads;j++){
  const z=stairZ+j*going,y=(j+1)*rise;
  // Closed riser, oak cap and outer cut string. Keep the whole rise
  // under its tread, with no projecting nose in the player's sweep.
  d(stairX,Math.max(0,y-.275),z,1.1,y-.05,z+going,8)[8]=.42;
  d(stairX,y-.05,z,1.1,y,z+going,9);
  d(stairX-.05,0,z,stairX,Math.min(y,ceiling),z+going,40);
  d(-.96,y+.82,z,-.86,y+1.025,z+going-(j===treads-1?.125:0),40);
  if(j+1<treads)d(-.9375,y,z+.11,-.8825,y+.82,z+.165,9);
 }
 // Enclose an actual void behind the under-stair cupboards.
 d(stairX,0,landing-.075,1.1,storey-.275,landing,8);
 d(-.995,0,stairZ-.15,-.825,1.065,stairZ,40);
 d(-1.02,1.065,stairZ-.175,-.8,1.14,stairZ,9);
 d(-.96,1.14,stairZ-.115,-.86,1.205,stairZ-.035,55);
 d(-1,storey,landing-.125,-.825,storey+1.08,landing,40);
 d(-1.01,storey+1.08,landing-.15,-.80,storey+1.15,landing,9);
 d.send(s,'stair',f,0,1,{tag:'Oak stair'});
 // Raised cupboard fronts follow the cut string on the hall side.
 for(let i=1;i<6;i++){
  const z=stairZ+i*3*going,h=Math.min(2.25,(3*i+1)*rise-.14);
  d(-1.082,.125,z+.04,-1.05,h,z+3*going-.04,8);
  d(-1.10,.20,z+.105,-1.082,h-.075,z+3*going-.105,40);
  if(i>=3)d(-1.15,.93,z+.17,-1.10,.995,z+.235,55);
 }
 d.send(s,'trim',f,0,1,{tag:'Stair panelling'});
 const p=at(0,0,1);
 // Return across the low end only. Leave the south landing open.
 for(const y of [0,.95]){
  p(-1.10,y,stairZ-.1,-1,y+.09,landing,40);
  p(-1,y,stairZ-.1,1.0875,y+.09,stairZ,40);
 }
 for(let j=0;j<26;j++){
  const z=stairZ+j*.20;
  p(-1.075,.09,z,-1.025,.95,z+.05,8);
 }
 for(let j=0;j<11;j++){
  const x=-1+j*.195;
  p(x,.09,stairZ-.075,x+.05,.95,stairZ-.025,8);
 }
 p.send(s,'trim',f,1,1,{tag:'Stairwell balustrade'});
}

function chimney({s,f,at}){
 const d=at(-9.75,-2.7);
 d(-1.04,-.15,-1.21,0,.42,1.21,20);
 d(-.93,.42,-1.11,0,2.65,1.11,7);
 for(let j=0;j<5;j++){
  const r=1.11-.0875*j;
  d(-.93+.0375*j,2.65+j*.15,-r,0,2.8+j*.15,r,j%2?7:51);
 }
 d.send(s,'wall',f,0,0,{tag:'Chimney breast'});
 d(-.775,3.4,-.675,0,10.52,.675,7);
 for(const z of [-.645,-.165,.315])d(-.85,3.4,z,-.775,10.52,z+.33,26);
 d(-.85,10.52,-.75,.075,10.65,.75,26);
 d(-.91,10.65,-.81,.10,10.76,.81,7);
 d(-.82,10.76,-.71,.05,10.98,.71,7);
 d(-.91,10.98,-.8,.10,11.10,.8,28);
 for(const z of [-.44,0,.44]){
  cylinder(d,-.4,11.1,z,.163,.53,13,6);
  cylinder(d,-.4,11.63,z,.19,.10,26,6,.096);
  d(-.475,11.63,z-.075,-.325,11.655,z+.075,19);
 }
 const stack=join(s,f,d,'wall',1,0,'Corbelled stack and clay pots');
 return stack.peek().map(a=>a.slice());
}

// Terminate each exposed stud with a bevel cut from the same course as
// the roof. A square end either stops short or pokes through the soffit.
function gableStuds(d,band,foot,peak,steps,run,c,stations,depth,turn=false){
 const dx=run/steps,dy=(peak-foot)/steps;
 const rect=(a,b)=>turn?[depth,c+a,depth+.1,c+b]:[c+a,depth,c+b,depth+.1];
 for(const j of stations){
  const u=j*dx,h=peak-(Math.abs(j)+1)*dy;
  const a=rect(j<0?u-dx:j?u:-.075,j>0?u+dx:j?u:.075);
  d(a[0],foot,a[1],a[2],h,a[3],40);
  band(h,h+dy,1,a,rect(u,u),40,1);
 }
}

function roof(house,stack){
 const {s,f,at}=house,d=at(),vent=at(3.4,0);
 const {band,send}=pitchedRoof(house,floor);
 const peak=eaves+4.5,n=30,c=-6.6,tail=6.675;
 // At a given height the two roofs share a single inside corner. The
 // outer corner travels along the valley. Both ridges close at the same
 // height, with the last course fully covered by the ridge tiles.
 const cross=y=>3.15*(peak-y)/(peak-eaves);
 const main=y=>5.7125*(peak-y)/(peak-eaves);
 const north=y=>.6-main(y)-.2875,south=y=>.6+main(y)+.2875;
 const west=(y,z,Z)=>[c-cross(y)-.225,z,c-cross(y),Z];
 for(const [z,Z] of [[-6.6,-3.375],[-2.025,tail]])
  band(eaves,peak,n,west(eaves,z,Z),west(peak,z,Z),43,.20);
 // Inside the chimney's width, start the flashing exactly at its face.
 const shoulder=eaves+.225/.7,notch=y=>west(y,-3.375,-2.025);
 band(eaves,shoulder,2,[-9.75,-3.375,-9.75,-2.025],notch(shoulder),43,.20);
 band(shoulder,peak,n-2,notch(shoulder),notch(peak),43,.20);
 for(const front of [true,false]){
  const wing=y=>[c+cross(y),front?-6.6:south(y),c+cross(y)+.225,front?north(y):tail];
  band(eaves,peak,n,wing(eaves),wing(peak),43,.20);
 }
 send('roof',2,0,'Cross gable slate');

 const rear=y=>[c+cross(y),.6+main(y),5.95,south(y)];
 band(eaves,peak,n,rear(eaves),rear(peak),43,.17);
 // The dormer borrows the north pitch's inside edge as its back. Split
 // the field of slate at its sill and ridge so the throat stays open.
 const sill=7,crown=9.1,centre=3.4;
 const light=y=>1.15*(crown-y)/(crown-sill);
 const front=(y,a=c+cross(y),b=5.95)=>[a,north(y),b,north(y)+.2875];
 band(eaves,sill,4,front(eaves),front(sill),43,.17);
 for(const side of [-1,1]){
  const cheek=y=>centre+side*(light(y)+.1625);
  const field=y=>side<0?front(y,c+cross(y),cheek(y)):front(y,cheek(y));
  band(sill,crown,14,field(sill),field(crown),43,.17);
 }
 band(crown,peak,12,front(crown),front(peak),43,.17);
 send('roof',2,2,'Main slate and valleys');

 for(const side of [-1,1]){
  const plane=(y,z,Z)=>{
   const x=centre+side*light(y);
   return [side<0?x-.1625:x,z,side<0?x:x+.1625,Z];
  };
  band(sill,crown,14,plane(sill,-4.84,north(sill)+.2875),plane(crown,-4.84,north(crown)+.2875),43,.20);
  band(sill,crown,14,plane(sill,-4.915,-4.84),plane(crown,-4.915,-4.84),40,.54);
  const jamb=y=>[centre+(side<0?-light(y):.475),-4.60,centre+(side<0?-.475:light(y)),-4.46];
  band(sill,7.9,6,jamb(sill),jamb(7.9),27,.38);
 }
 band(7.9,crown,8,[centre-light(7.9),-4.60,centre+light(7.9),-4.46],[centre,-4.60,centre,-4.46],27,.38);
 send('roof',2,2,'Louvred attic gable');
 vent(-.1625,crown,-4.915,.1625,crown+.075,north(crown),43);
 vent(-.0875,crown+.075,-4.915,.0875,crown+.1125,north(crown),43);
 vent(-1.075,7,-4.7,1.075,7.1,-4.60,40);
 for(const x of [-.5375,.475])vent(x,7.1,-4.69,x+.0625,7.9,-4.60,40);
 for(let j=0;j<7;j++){
  const y=7.1+j*.1125;
  vent(-.475,y,-4.70,.475,y+.0625,-4.51,8);
 }
 vent(-.5375,7.9,-4.72,.5375,8,-4.6,40);
 vent(-.05,8,-4.70,.05,8.74,-4.60,40);
 join(s,f,vent,'trim',2,2,'Attic vent and ridge');

 for(const z of [-6.35,6.05])
  band(eaves,peak,n,[c-3.15,z,c+3.15,z+.30],[c,z,c,z+.30],27,.29);
 band(eaves,peak,n,[5.4,-5.1125,5.70,6.3125],[5.4,.6,5.70,.6],27,.29);
 send('wall',2,0,'Gable infill');
 // Project the oak verge boards past the slate at all three gable ends.
 for(const [z,Z] of [[-6.6875,-6.6],[tail,tail+.0875]])for(const side of [-1,1]){
  const rake=y=>side<0?west(y,z,Z):[c+cross(y),z,c+cross(y)+.225,Z];
  band(eaves,peak,n,rake(eaves),rake(peak),40,.48);
 }
 for(const side of [-1,1]){
  const rake=y=>[5.95,side<0?north(y):south(y)-.2875,6.0375,side<0?north(y)+.2875:south(y)];
  band(eaves,peak,n,rake(eaves),rake(peak),40,.48);
 }
 send('trim',2,0,'Oak bargeboards');
 d(c-.225,peak,-6.6875,c+.225,peak+.075,tail+.0875,43);
 d(c+.225,peak,.3125,6.0375,peak+.075,.8875,43);
 d(c-.1,peak+.075,-6.6875,c+.1,peak+.125,tail+.0875,43);
 d(c+.1,peak+.075,.475,6.0375,peak+.125,.725,43);
 for(const v of [-6.45,6.35]){
  gableStuds(d,band,eaves,peak,n,3.15,c,[-22,-14,-7,0,7,14,22],v);
  d(-8.57,eaves+1.35,v,-4.63,eaves+1.475,v+.1,40);
 }
 gableStuds(d,band,eaves,peak,n,5.7125,.6,[-22,-15,-7,0,7,15,22],5.7,true);
 send('trim',2,0,'Scribed gable heads');
 join(s,f,d,'trim',2,0,'Gable studs and ridge tiles');
 // Close the overhangs with soffits. Each leader cranks back under the
 // gutter and follows the corner timber down to grade.
 for(const [z,a,b] of [[-5.4,-3.225,5.95],[6.60,-3.225,5.95]]){
  const side=z<0?-1:1;
  d(a,eaves-.20,z-.125,b,eaves,z+.125,40);
  d(a,eaves-.13,z+side*.18-.055,b,eaves,z+side*.18+.055,29);
  const line=z-side*.0875,lip=z+side*.18;
  d(a,eaves-.075,Math.min(z-side*.25,z-side*.125),b,eaves,Math.max(z-side*.25,z-side*.125),40);
  d(5.48,eaves-.31,lip-.05,5.58,eaves-.13,lip+.05,29);
  d(5.48,eaves-.41,Math.min(lip,line)-.05,5.58,eaves-.31,Math.max(lip,line)+.05,29);
  d(5.48,-.15,line-.05,5.58,eaves-.41,line+.05,29);
 }
 for(const x of [-9.975,-3.225]){
  const end=x<-5?6.60:-5.525;
  d(x-.11,eaves-.20,-6.6,x+.11,eaves,end,40);
  const u=x+(x<-5?-.18:.18);
  d(u-.07,eaves-.13,-6.6,u+.07,eaves,end,29);
  const line=x< -5?-9.8875:-3.3125;
  d(u-.05,eaves-.31,-6.25,u+.05,eaves-.13,-6.15,29);
  d(Math.min(u,line)-.05,eaves-.41,-6.25,Math.max(u,line)+.05,eaves-.31,-6.15,29);
  d(line-.05,-.15,-6.25,line+.05,eaves-.41,-6.15,29);
 }
 d(-9.8625,eaves-.075,-6.35,-9.75,eaves,6.35,40);
 d(-9.75,eaves-.2,-6.45,-3.45,eaves,-6.35,40);
 d(-9.75,eaves-.2,6.35,-3.45,eaves,6.45,40);
 d(5.7,eaves-.2,-5.15,5.80,eaves,6.35,40);
 join(s,f,d,'trim',2,2,'Oak eaves and iron rainwater goods',stack);
}

// The inner pitch springs off the tie beams. A plaster-lined vault keeps
// the great room open to the ridge but closes the attic above the suites.
function vault(house){
 const {s,f,at}=house,d=at(-6.6,0);
 const {band,send}=pitchedRoof(house,floor),peak=eaves+3.8,c=-6.6;
 band(eaves,peak,19,[c-2.85,-6.05,c-2.625,.45],[c-.225,-6.05,c,.45],12,.135);
 band(eaves,peak,19,[c+2.625,-6.05,c+2.85,.45],[c,-6.05,c+.225,.45],12,.135);
 band(eaves,peak,19,[c-2.625,.45,c+2.625,.6],[c,.45,c,.6],12,.21);
 send('beam',2,0,'Plaster vault');
 for(const z of [-4.65,-1.02]){
  d(-2.7875,5.88,z,2.85,6.175,z+.225,40);
  d(-.105,6.175,z,.105,9.95,z+.225,40);
  d(-1.52,7.83,z,1.52,8.0,z+.225,40);
 }
 for(const x of [-1.68,1.68])d(x-.095,7.34,-6.05,x+.095,7.54,.45,40);
 join(s,f,d,'beam',2,0,'King-post trusses');
}

function timbering(house){
 const {s,f,at}=house;
 const d=at();
 // The jettied sill band wraps the projecting bay and returns into the
 // porch. Uprights sit between the window hoods, never across a lite.
 for(const [z,a,b,studs] of [
  [-6.35,-9.75,-3.45,[-9.53,-8.48,-4.72,-3.67]],
  [-5.15,-3.45,5.7,[-3.29,-2.68,.37,1.25,1.93,4.87,5.53]],
  [6.35,-9.75,5.7,[-9.6,-8.38,-4.82,-3.60,-1.14,1.25,1.91,4.89,5.55]]
 ]){
  const v=z>0?z:z-.11;
  d(a,ceiling,v,b,storey,v+.11,40);
  d(a,storey+2.61,v,b,storey+2.8,v+.11,40);
  for(const x of studs)d(x-.075,storey,v,x+.075,storey+2.61,v+.11,40);
 }
 for(const [x,z,Z] of [[-9.84,-6.35,6.35],[5.70,-5.15,6.35],[-3.45,-6.35,-5.15]]){
  if(x< -5){
   d(x,ceiling,z,x+.09,storey,-3.575,40);
   d(x,ceiling,-1.825,x+.09,storey,Z,40);
  }else if(x>0){
   d(x,ceiling,z,x+.09,storey,-4.9875,40);
   d(x,ceiling,4.0375,x+.09,storey,Z,40);
  }else d(x,ceiling,z,x+.09,storey,Z,40);
  if(x< -5){
   d(x,storey+2.61,z,x+.09,storey+2.8,-3.375,40);
   d(x,storey+2.61,-2.025,x+.09,storey+2.8,Z,40);
  }else d(x,storey+2.61,z,x+.09,storey+2.8,Z,40);
  for(let j=0;j<=6;j++){
   const v=z+.1+j*(Z-z-.2)/6;
   if(Z<0&&j!==0&&j!==6||x< -5&&(v> -3.8&&v<.21||v>2.15&&v<4.9)||x>0&&(v> -3.5&&v< -1||v>2.45&&v<5))continue;
   d(x,x>0&&v<3.95?3.625:storey,v-.075,x+.09,storey+2.61,v+.075,40);
  }
 }
 // The braces sit between the same uprights as the window hoods. Each
 // one has two straight edges from the sill band to the wall plate.
 const {band,send}=pitchedRoof(house,floor);
 for(const [z,l,r,up] of [[-6.35,-9.53,-8.48,true],[-6.35,-4.72,-3.67,false],
  [-5.15,-3.29,-2.68,true],[-5.15,.37,1.25,true],[-5.15,4.87,5.53,false],
  [6.35,-9.6,-8.38,true],[6.35,-4.82,-3.6,false]]){
  const v=z<0?z-.1:z;
  const left=[l+.075,v,l+.2,v+.1],right=[r-.2,v,r-.075,v+.1];
  band(storey,storey+2.61,12,up?left:right,up?right:left,40,1);
 }
 send('trim',1,0,'Raking oak braces');
 for(const z of [-6.35,-5.15]){
  const x=z< -6?-9.6:-3.29,N=z< -6?6:8;
  for(let k=0;k<=N;k++){
   const a=x+k*.98;
   if(z===-5.15&&Math.abs(a)<.6)continue;
   d(a-.083,ceiling-.21,z-.155,a+.083,ceiling,z,40);
  }
 }
 join(s,f,d,'trim',1,0,'Half timber and carved jetty brackets');
}

function garage(house){
 const {s,f,at}=house,d=at();
 facade(house,9.6,0,1,0,5,-3.35,4.25,[[-1.36,1.91,1.04,2.4,3,.19,0]],51);
 d(5.7,0,3.35,9.75,ceiling,3.65,51);
 for(const x of [5.7,9.25]){
  d(x,0,-4.55,x+.5,ceiling,-4.25,51);
  d(x,0,-4.65,x+.5,.4,-4.55,20);
  d(x+.125,.4,-4.625,x+.375,ceiling,-4.55,40);
  lantern(d,x+.25,1.56,-4.625);
 }
 d(6.2,2.58,-4.55,9.25,ceiling,-4.25,51);
 d(6.18,2.52,-4.66,9.27,2.72,-4.55,40);
 join(s,f,d,'wall',0,2,'Stone carriage house');
 // Sectional oak door in its raised position, with tracks and punched
 // steel straps. Nothing hangs below the 2.52 m clear vehicle opening.
 for(const x of [6.14,9.25]){
  d(x,2.53,-4.25,x+.06,2.62,-1.45,11);
  d(x,2.62,-1.55,x+.06,ceiling,-1.45,11);
 }
 for(let j=0;j<5;j++){
  const z=-4.25+j*.51;
  d(6.20,2.55,z,9.25,2.625,z+.51,8);
  for(let k=0;k<4;k++)d(6.25+k*.75,2.525,z+.05,6.945+k*.75,2.55,z+.46,j===4?47:9);
 }
 d(7.15,ceiling-.09,.35,8.3,ceiling,.54,50);
 d.send(s,'trim',f,0,2,{tag:'Raised carriage door'});
 const roof=at(7.725,0),{band,send}=pitchedRoof(house,floor);
 // The carriage wing dies into the east wall. Its first two courses
 // taper against that wall instead of continuing inside the bedroom.
 const c=7.725,heel=3.25,top=5.5;
 for(const [z,Z,mat] of [[-4.9,3.95,43],[-4.9875,-4.9,40],[3.95,4.0375,40]]){
  const gauge=mat===43?.18:.48;
  band(heel,top,18,[9.75,z,9.975,Z],[c,z,c+.225,Z],mat,gauge);
  band(heel,3.5,2,[5.7,z,5.7,Z],[5.7,z,5.925,Z],mat,gauge);
  band(3.5,top,16,[5.7,z,5.925,Z],[c-.225,z,c,Z],mat,gauge);
 }
 for(const z of [-4.55,3.35])
  band(heel,top,18,[5.7,z,9.75,z+.3],[c,z,c,z+.3],27,.29);
 send('roof',1,2,'Vented garage gable');
 roof(-.225,top,-4.9875,.225,top+.075,4.0375,43);
 roof(-.1,top+.075,-4.9875,.1,top+.125,4.0375,43);
 roof(-2.025,ceiling,-4.72,2.025,heel,-4.55,40);
 gableStuds(d,band,heel,top,18,2.025,c,[-11,-5,0,5,11],-4.65);
 send('trim',1,2,'Scribed carriage gable heads');
 d.send(s,'trim',f,1,2,{tag:'Carriage gable studs'});
 roof(-.39,3.65,-4.7,.39,4.46,-4.65,29);
 for(let j=0;j<6;j++)roof(-.35,3.71+j*.12,-4.76,.35,3.77+j*.12,-4.7,9);
 roof(2.025,3.1,-4.9875,2.25,heel,4.0375,40);
 roof(2.25,3.13,-4.9,2.38,heel,3.95,29);
 roof(2.26,3.04,3.49,2.36,3.13,3.59,29);
 roof(2.025,2.94,3.49,2.36,3.04,3.59,29);
 roof(2.025,-.15,3.49,2.125,2.94,3.59,29);
 join(s,f,roof,'trim',1,2,'Garage ridge, vent and rainwater goods');
 for(const x of [6.17,9.02])d(x,0,2.58,x+.13,.83,3.28,8);
 d(6.1,.83,2.52,9.28,.92,3.34,9);
 d(6.23,.92,2.5,6.59,1.16,2.87,11)[8]=.125;
 d(6.31,1.16,2.46,6.54,1.27,2.63,54);
 d(7.96,.92,2.64,8.79,1.21,3.13,32)[8]=.042;
 d(8.27,1.21,2.85,8.48,1.29,2.92,29);
 d.send(s,'furniture',f,0,2,{tag:'Garage bench and vise'});
 d(6.45,0,2.72,6.82,.39,3.02,17);
 d(6.58,.39,2.82,6.7,.46,2.92,23);
 d.send(s,'prop',f,0,2,{tag:'Carriage house fuel can'});
}

// Cabinetmaking. Local +Z is the working side of a desk or seat.
function table(d,w,depth,h,top=9,base=0){
 for(const x of [-w/2+.06,w/2-.145])for(const z of [-depth/2+.06,depth/2-.145])
  d(x,base,z,x+.085,h-.08,z+.085,40);
 d(-w/2+.15,h-.20,-depth/2+.10,w/2-.15,h-.08,depth/2-.10,8);
 d(-w/2,h-.08,-depth/2,w/2,h,depth/2,top);
}

function chair(d,velvet=46){
 for(const x of [-.222,.17])for(const z of [-.205,.16])
  d(x,0,z,x+.052,.435,z+.052,40);
 d(-.25,.435,-.235,.25,.51,.235,velvet);
 d(-.231,.51,-.23,.231,.946,-.157,40);
 d(-.18,.565,-.157,.18,.89,-.126,velvet);
 d(-.245,.946,-.24,.245,1.012,-.15,9);
}

function club(d,seats){
 const w=.175+.385*seats;
 for(const x of [-w+.08,w-.18])for(const z of [-.39,.27])d(x,0,z,x+.10,.135,z+.1,40);
 d(-w,.135,-.46,w,.31,.46,40);
 d(-w,.31,-.46,w,.94,-.265,46);
 for(const x of [-w,w-.175]){
  // Roll the arm over the end panel and pick out the brass nail head.
  d(x,.31,-.265,x+.175,.655,.46,46);
  d(x-.022,.655,-.265,x+.197,.745,.475,46);
  d(x+.008,.745,-.265,x+.167,.794,.436,46);
  d(x+.026,.343,.46,x+.149,.615,.473,40);
  d(x+.061,.46,.473,x+.114,.514,.493,55);
 }
 for(let j=0;j<seats;j++){
  const x=.77*(j-seats/2);
  d(x+.0125,.31,-.265,x+.7575,.492,.47,46);
  d(x+.03,.331,.47,x+.74,.352,.485,40);
  d(x+.025,.492,-.265,x+.745,.952,-.1375,46);
  d(x+.07,.952,-.254,x+.70,.982,-.161,46);
  if(seats>1&&j!==1)d(x+.155,.492,-.1375,x+.59,.85,.045,j?39:35);
  else for(const u of [.238,.498])for(const y of [.632,.811])
   d(x+u,y,-.1375,x+u+.035,y+.033,-.118,40);
 }
}

function rug(d){
 // A Bokhara-style field, stepped medallions, ivory guard stripes and
 // woven selvedges. Every colour is a thin, cuttable piece of the rug.
 d(-1.15,0,-1.55,1.15,.0125,1.55,38);
 for(const side of [-1,1]){
  const a=side<0?-1.11:.98,b=side<0?-1.51:1.38;
  d(a,.0125,-1.51,a+.13,.025,1.51,33);
  d(-.98,.0125,b,.98,.025,b+.13,33);
  d(side*.94-.0125,.0125,-1.35,side*.94+.0125,.025,1.35,39);
  d(-.95,.0125,side*1.34-.0125,.95,.025,side*1.34+.0125,39);
  for(let j=-3;j<=3;j++){
   const x=j*.22;
   d(x-.056,.0125,side*1.17-.04,x+.056,.025,side*1.17+.04,39);
  }
 }
 for(const x of [-.68,.68])for(const z of [-.84,0,.84]){
  d(x-.165,.0125,z-.075,x+.165,.025,z+.075,35);
  d(x-.072,.0125,z-.18,x+.072,.025,z+.18,39);
 }
}

function fireplace({s,f,at}){
 const d=at(-9.45,-2.7,0,1);
 d(-1.145,0,.05,1.145,.14,1,20);
 d(-1.04,.14,0,1.04,.25,.82,28);
 d(-.675,.25,0,.675,1.23,.122,19);
 for(const x of [-1.04,.675]){
  d(x,.25,0,x+.365,1.23,.615,51);
  d(x-.035,.25,.615,x+.4,.43,.67,28);
  d(x+.065,.43,.615,x+.30,1.07,.65,28);
  d(x-.035,1.07,.615,x+.4,1.23,.71,28);
 }
 d(-1.04,1.23,0,1.04,1.46,.65,28);
 d(-1.16,1.46,0,1.16,1.57,.77,40);
 d(-.94,1.57,0,.94,2.52,.41,51);
 for(let j=0;j<4;j++){
  const r=.93-j*.085;d(-r,2.52+j*.12,0,r,2.64+j*.12,.40-j*.035,28);
 }
 d(-.59,3,.0625,.59,6.175,.25,51);
 // Dogs, ash bed, split logs and the small brass clock on the mantel.
 for(const x of [-.43,.37])d(x,.25,.19,x+.06,.405,.62,29);
 d(-.51,.405,.20,.51,.50,.56,19);
 for(const x of [-.4,-.13,.16])d(x,.5,.26,x+.214,.562,.45,18)[8]=.026;
 d(-.46,.562,.28,.44,.672,.43,15);
 d(-.37,1.57,.445,.37,1.635,.723,40);
 d(-.26,1.635,.49,.26,2.12,.672,8);
 d(-.186,1.69,.672,.186,2.062,.70,55);
 d(-.0125,1.855,.7,.0125,2.02,.725,29);
 d(.0125,1.855,.7,.131,1.88,.725,29);
 d.send(s,'wall',f,0,0,{tag:'Great room stone hearth'});
}

function living(house){
 const {s,f,at}=house;
 fireplace(house);
 const d=at(-7.15,-2.70);
 rug(d);
 join(s,f,d,'furniture',0,0,'Bokhara rug');
 table(d,.86,1.57,.45,9,.0125);
 d(-.21,.45,-.55,.105,.495,-.15,35);
 d(-.18,.495,-.51,.08,.54,-.19,57);
 d(-.17,.54,-.51,.09,.553,-.19,38);
 d.send(s,'furniture',f,0,0,{tag:'Library table'});
 for(const [x,z,side,n] of [[-5.47,-2.70,3,3],[-7.3,-4.92,0,1],[-7.3,-.57,2,1]]){
  const seat=at(x,z,0,side);club(seat,n);
  seat.send(s,'furniture',f,0,0,{tag:n===3?'Chestnut leather sofa':'Club armchair'});
 }
 const lamp=at(-6.6,-2.7);
 lamp(-.025,3.42,-.025,.025,10,.025,29);
 lamp(-.7,3.35,-.04,.7,3.42,.04,55);
 lamp(-.04,3.35,-.7,.04,3.42,.7,55);
 for(const [x,z] of [[-.63,0],[.63,0],[0,-.63],[0,.63]]){
  lamp(x-.13,3.42,z-.13,x+.13,3.47,z+.13,55);
  lamp(x-.092,3.47,z-.092,x+.092,3.68,z+.092,18);
 }
 join(s,f,lamp,'fixture',1,0,'Brass great room chandelier');
}

function buffet(d,w,h){
 d(-w/2+.07,0,-.2,w/2-.07,.115,.2,40);
 d(-w/2,.115,-.25,w/2,h-.06,.21,8);
 for(let j=0;j<3;j++){
  const x=w*(j/3-.5);
  d(x+.026,.15,.21,x+w/3-.026,h-.096,.25,40);
  d(x+w/6-.066,h-.23,.25,x+w/6+.066,h-.192,.286,55);
 }
 d(-w/2-.043,h-.06,-.27,w/2+.043,h,.295,9);
}

function dining({s,f,at}){
 const d=at(-7,3.35);
 table(d,1.20,2.82,.79);
 d(-.205,.79,-1.39,.205,.815,1.39,39);
 for(const z of [-.77,.77]){
  d(-.102,.815,z-.102,.102,.845,z+.102,55);
  d(-.025,.845,z-.025,.025,1.024,z+.025,55);
  d(-.071,1.024,z-.071,.071,1.065,z+.071,55);
  d(-.033,1.065,z-.033,.033,1.24,z+.033,39);
 }
 d.send(s,'furniture',f,0,3,{tag:'Oak refectory table'});
 for(const side of [-1,1]){
  for(const j of [-1,0,1]){
   const q=at(-7+side*.945,3.35+j*.935,0,side<0?1:3);
   chair(q);q.send(s,'furniture',f,0,3,{tag:'Dining chair'});
  }
  const q=at(-7,3.35+side*1.75,0,side<0?0:2);
  chair(q);q.send(s,'furniture',f,0,3,{tag:'Dining chair'});
 }
 const b=at(-7.96,1.035);
 buffet(b,2.34,.88);
 b(-.85,.88,-.14,-.63,1.12,.09,35);
 b(-.79,1.12,-.10,-.69,1.25,.016,35);
 b(.12,.88,-.11,.82,.936,.109,34);
 b.send(s,'furniture',f,0,3,{tag:'Dining sideboard'});
 const light=at(-9,3.35-4*.632);
 pendant(light,4,storey);
 light.send(s,'trim',f,1,3,{tag:'Opal pendant'});
}

function light(house,x,z,l,bay,drop=.20){
 const {s,f,at}=house,d=at(x,z,l),h=l?upstairs:ceiling;
 d(-.12,h-.05,-.12,.12,h,.12,55);
 d(-.016,h-drop,-.016,.016,h-.05,.016,55);
 d(-.205,h-drop-.06,-.205,.205,h-drop,.205,55);
 d(-.17,h-drop-.18,-.17,.17,h-drop-.06,.17,18);
 d.send(s,'fixture',f,l+1,bay,{tag:'Bronze ceiling light'});
}

function cabinets(d,x,X,n,high=false){
 const y=high?1.46:.105,Y=high?2.38:.875,back=high?.29:0,width=(X-x)/n;
 if(!high)d(x,0,0,X,y,.47,40);
 d(x,y,0,X,Y,.55-back,8)[8]=.13;
 for(let i=0;i<n;i++){
  const a=x+i*width;
  d(a+.025,y+.03,.55-back,a+width-.025,Y-.03,.59-back,9);
  const u=i%2?a+.076:a+width-.103;
  d(u,high?y+.12:Y-.25,.59-back,u+.033,high?y+.257:Y-.113,.64-back,55);
 }
 if(high)d(x,Y,0,X,Y+.07,.33,40);
 else d(x,Y,0,X,.93,.682,28);
}

function kitchen(house){
 const {s,f,at}=house;
 // The range faces west. Leave a continuous working aisle on both long
 // sides of the island and a straight route across to the garage.
 const d=at(5.35,0,0,3);
 for(const [a,b,n] of [[.80,2.11,2],[3.06,5.98,4]]){
  cabinets(d,a,b,n);cabinets(d,a,b,n,true);
 }
 d(2.11,0,.02,3.06,.89,.61,11)[8]=.025;
 d(2.16,.17,.61,3.01,.645,.65,54);
 d(2.23,.235,.65,2.94,.57,.675,47);
 d(2.21,.65,.61,2.96,.70,.716,54);
 for(let j=0;j<4;j++)d(2.22+j*.218,.756,.61,2.286+j*.218,.82,.66,55);
 d(2.11,.89,0,3.06,.935,.67,54)[8]=.14;
 for(const x of [2.23,2.675])for(const z of [.086,.389])d(x,.935,z,x+.25,.966,z+.216,29);
 d(2.11,1.76,0,3.06,1.86,.566,54);
 d(2.23,1.86,0,2.94,2.02,.41,11)[8]=.018;
 d(2.38,2.02,.0125,2.79,ceiling,.275,54)[8]=.014;
 d(2.25,1.727,.426,2.92,1.76,.49,18);
 d.send(s,'furniture',f,0,5,{tag:'Range and oak pantry'});
 d(-.66,0,.06,.35,.095,.70,29)[8]=.036;
 d(-.66,.095,0,.35,2.04,.676,54)[8]=.024;
 for(const [y,Y] of [[.105,.71],[.74,2.025]]){
  d(-.65,y,.676,.34,Y,.762,34)[8]=.055;
  d(-.575,Y-.43,.762,-.524,Y-.09,.838,54);
 }
 d.send(s,'furniture',f,0,2,{tag:'Icebox'});
 const sink=at(0,6,0,2);
 cabinets(sink,-4.665,-2.23,4);
 sink(-3.97,.93,.08,-2.98,.954,.61,54);
 sink(-3.895,.954,.135,-3.055,.965,.55,11);
 sink(-3.485,.954,.085,-3.44,1.25,.13,54);
 sink(-3.485,1.25,.085,-3.44,1.30,.345,54);
 sink(-3.485,1.185,.295,-3.44,1.25,.345,54);
 sink.send(s,'furniture',f,0,5,{tag:'Kitchen sink'});
 const island=at(3.0125,1.97);
 island(-.28,0,-1.03,.28,.12,1.03,40);
 island(-.33,.12,-1.085,.33,.89,1.085,8)[8]=.089;
 for(let j=0;j<3;j++){
  const z=-1.05+j*.71;
  island(.33,.165,z,.36,.853,z+.67,40);
  island(.36,.718,z+.23,.40,.759,z+.44,55);
 }
 island(-.4,.89,-1.165,.4,.985,1.165,9);
 island(-.27,.985,-.78,.18,1.025,-.20,8);
 island(-.23,1.025,-.54,.06,1.044,-.215,57);
 island.send(s,'furniture',f,0,5,{tag:'Butcher block island'});
 const nook=at(3.86,-3.80);
 nook(-1.33,0,-.968,1.43,.38,-.46,8);
 nook(-1.33,.38,-.968,1.43,.81,-.83,35);
 nook(-1.33,.38,-.83,1.43,.493,-.449,46);
 nook(.96,0,-.46,1.43,.38,.83,8);
 nook(1.285,.38,-.449,1.43,.86,.83,35);
 nook(.96,.38,-.449,1.285,.493,.83,46);
 nook.send(s,'furniture',f,0,2,{tag:'Breakfast banquette'});
 nook(-.32,0,-.22,.32,.075,.25,40);
 nook(-.128,.075,-.085,.128,.707,.13,8);
 nook(-.76,.707,-.407,.76,.782,.472,9);
 nook(-.45,.782,-.21,-.23,.803,.1,34);
 nook(-.116,.782,.10,-.01,.918,.212,34);
 nook.send(s,'furniture',f,0,2,{tag:'Breakfast table'});
 light(house,3.82,-3.64,0,2,.61);
 for(const z of [1.32,2.62])light(house,3.04,z,0,5,.69);
}

function bed(house,x,z,master){
 const {s,f,at}=house,d=at(x,z,1),w=master?1.02:.79,bay=master?3:5;
 d(-w,.16,0,w,.34,2.21,40)[8]=.115;
 d(-w+.065,.34,.08,w-.065,.59,2.145,39)[8]=.17;
 d(-w+.065,.34,0,w-.065,1.16,.08,8);
 d(-w+.11,.68,.08,w-.11,1.10,.107,40);
 d(-w+.065,.34,2.145,w-.065,.66,2.21,8);
 for(const a of [-w+.175,.05])d(a,.59,.17,a+w-.225,.747,.604,41);
 d(-w+.065,.59,.71,w-.065,.682,2.145,master?35:33)[8]=.018;
 d(-w+.065,.682,.71,w-.065,.72,.982,39)[8]=.12;
 d(-w+.065,.682,1.76,w-.065,.742,2.045,46);
 for(const u of [-w,w-.065])for(const v of [0,2.125]){
  d(u,0,v,u+.065,.16,v+.085,40);
  d(u,.34,v,u+.065,master?2.19:v?.73:1.23,v+.085,40);
  if(master){
   d(u-.018,2.19,v-.0125,u+.083,2.31,v+.0975,9);
   d(u+.008,2.31,v+.01,u+.057,2.39,v+.075,55);
  }
 }
 if(master){
  for(const u of [-w,w-.065])d(u,2.11,.085,u+.065,2.19,2.125,40);
  for(const v of [0,2.125])d(-w+.065,2.11,v,w-.065,2.19,v+.085,40);
  d(-w+.065,1.975,.05,w-.065,2.11,.085,39)[10]=7;
 }
 d.send(s,'furniture',f,1,bay,{tag:master?'Four-poster':'Guest bed'});
 for(const side of master?[-1,1]:[1]){
  const q=at(x+side*(w+.465),z+.29,1);
  q(-.29,0,-.22,.29,.51,.22,40);
  for(const y of [.09,.30]){
   q(-.26,y,.22,.26,y+.18,.25,8);
   q(-.05,y+.063,.25,.05,y+.107,.286,55);
  }
  q(-.32,.51,-.25,.32,.569,.29,9);
  readingLamp(q,0,.569,0,master?side<0?2:3:6,1);
  q.send(s,'furniture',f,1,bay,{tag:'Bedside cabinet and reading lamp'});
 }
}

function bedrooms(house){
 const {s,f,at}=house;
 bed(house,-6.83,.88,true);
 bed(house,3.42,.88,false);
 const chair=at(-8.77,4.95,1,1);club(chair,1);
 chair.send(s,'furniture',f,1,3,{tag:'Bedroom armchair'});
 const chest=at(-4.08,4.49,1,3);
 buffet(chest,1.91,.84);
 chest(-.61,.84,-.134,.28,.911,.15,39);
 chest(-.55,.911,-.134,.33,.973,.15,46);
 chest.send(s,'furniture',f,1,3,{tag:'Linen press'});
 const closet=at(1.44,1.64,1,1);
 closet(-.76,0,0,.76,2.05,.532,40)[8]=.094;
 closet(-.8,2.05,-.03,.8,2.14,.59,9);
 for(const a of [-.73,.0175]){
  closet(a,.106,.532,a+.712,1.98,.575,8);
  closet(a+.063,.21,.575,a+.649,1.87,.60,40);
 }
 for(const u of [-.067,.042])closet(u,.89,.575,u+.025,1.08,.65,55);
 closet.send(s,'furniture',f,1,5,{tag:'Guest wardrobe'});
 const runner=at(0,0,1);
 for(const [x,z,w,col] of [[-6.83,3.44,2.94,48],[3.45,3.39,2.37,46]]){
  runner(x-w/2,0,z,x+w/2,.025,z+1.12,col);
  for(const u of [x-w/2+.08,x+w/2-.14])runner(u,.025,z+.06,u+.06,.0375,z+1.06,39);
 }
 runner.send(s,'furniture',f,1,3,{tag:'Wool bedside rugs'});
 light(house,-6.65,4.05,1,3);light(house,3.46,3.78,1,5);
}

function study(house){
 const {s,f,at}=house,d=at(3.4,.44,1,2);
 // Two book bays sharing a stile, with varying rows of bound volumes.
 d(-1.83,0,0,1.83,.255,.384,40);
 for(const x of [-1.83,-.0375,1.755])d(x,.255,0,x+.075,2.29,.3125,40);
 d(-1.9,2.29,-.04,1.9,2.405,.39,9);
 const binding=[35,40,33,8,57,38,46,63];
 for(let j=0;j<5;j++){
  const y=.255+j*.407;
  for(const a of [-1.755,.0375]){
   if(j)d(a,y-.04,0,a+1.7175,y,.36,9);
   const start=a+(j%2?.10:.61);
   if((j===1&&a>0)||(j===3&&a<0)){
    d(a+.4,y,.025,a+.82,y+.18,.27,35);
    d(a+.51,y+.18,.089,a+.72,y+.29,.224,35);
   }else for(let k=0;k<5;k++){
    const x=start+k*.163,idx=(3*j+k+(a>0?3:0))%8;
    d(x,y,.042,x+.158,y+.236+.015*idx,.267+.015*(k%3),binding[idx])[8]=idx===0||idx===2?.101:.54;
   }
  }
 }
 d.send(s,'furniture',f,1,2,{tag:'Built-in bookcases'});
 const desk=at(3.51,-2.1,1);
 table(desk,2.03,.87,.765,40);
 desk(-.76,.48,.3375,.76,.628,.394,9);
 desk(-.105,.534,.394,.105,.574,.433,55);
 desk(-.46,.765,-.33,.43,.786,.31,35);
 desk(-.26,.786,-.19,.027,.816,.22,57);
 desk(.103,.786,.11,.324,.81,.139,55);
 desk(.63,.765,-.11,.906,.844,.246,8);
 desk(.637,.844,-.105,.90,.907,.244,57);
 // Banker's lamp with a green shade over a warm diffuser.
 desk(-.88,.765,-.28,-.55,.804,-.064,55);
 desk(-.73,.804,-.255,-.684,1.296,-.208,55);
 desk(-.73,1.25,-.208,-.684,1.296,.065,55);
 desk(-.951,1.136,-.12,-.46,1.25,.104,35);
 desk(-.91,1.105,-.086,-.503,1.136,.073,18);
 desk.send(s,'furniture',f,1,2,{tag:'Writing desk and banker lamp'});
 const q=at(3.51,-1.28,1,2);chair(q,35);
 q.send(s,'furniture',f,1,2,{tag:'Desk chair'});
 // Rails sit below the stools of both study windows.
 for(const [x,z,side,a,b] of [[5.4,0,3,-4.78,.39],[0,-4.85,0,1.4,5.34]]){
  const w=at(x,z,1,side);
  w(a,.1375,0,b,.59,.035,8);
  w(a,.59,0,b,.65,.06,40);
  for(let u=a;u<b-.08;u+=.69)w(u,.1375,.035,u+.05,.59,.06,40);
  w.send(s,'trim',f,1,2,{tag:'Study wainscot'});
 }
 light(house,3.47,-2.07,1,2);
}

function bathroom(house){
 const {s,f,at}=house,d=at(0,0,1);
 // Short soaking tub under the privacy casement, with a wall shower.
 d(-3.375,0,4.47,-2.69,.18,5.985,34);
 for(const x of [-3.375,-2.765])d(x,.18,4.47,x+.075,.555,5.985,34);
 for(const z of [4.47,5.91])d(-3.30,.18,z,-2.765,.555,z+.075,34);
 d(-3.30,.18,4.545,-2.765,.20,5.91,36);
 d(-3.06,.555,4.48,-3.01,2.17,4.53,54);
 d(-3.06,2.17,4.48,-3.01,2.216,4.81,54);
 d(-3.14,2.115,4.69,-2.93,2.17,4.89,54);
 for(const x of [-3.21,-2.94])d(x,.555,4.49,x+.08,.632,4.57,55);
 d.send(s,'furniture',f,1,4,{tag:'Enamel bath and shower'});
 d(-2.52,0,5.39,-2.18,.347,5.91,34);
 d(-2.59,.347,5.28,-2.11,.455,5.946,34);
 d(-2.56,.455,5.31,-2.14,.5,5.71,41);
 d(-2.59,.455,5.72,-2.11,.858,5.976,34);
 d(-2.40,.858,5.79,-2.30,.883,5.87,54);
 d.send(s,'furniture',f,1,4,{tag:'Water closet'});
 d(-1.97,0,5.58,-1.075,.783,5.99,40);
 d(-2,.783,5.53,-1.042,.866,6,34);
 d(-1.82,.866,5.575,-1.23,.882,5.85,36);
 d(-1.55,.866,5.91,-1.51,1.031,5.95,54);
 d(-1.55,1.031,5.74,-1.51,1.08,5.95,54);
 d.send(s,'furniture',f,1,4,{tag:'Washstand'});
 d(-1.93,1.15,5.985,-1.12,2.13,6.05,55);
 d(-1.89,1.19,5.96,-1.16,2.09,5.985,47);
 d(-1.82,2.18,5.91,-1.23,2.26,6.05,18);
 d(-.97,1.16,4.61,-.90,1.21,5.35,55);
 d(-.985,.56,4.72,-.97,1.19,5.23,39)[10]=7;
 d.send(s,'trim',f,1,4,{tag:'Vanity mirror and towel rail'});
 light(house,-2.28,5.14,1,4);
}

function hall(house){
 const {s,f,at}=house,d=at(-2.24,0);
 d(-.56,0,-1.95,.56,.025,4.83,48);
 for(const x of [-.49,.445])d(x,.025,-1.90,x+.045,.0375,4.77,39);
 d.send(s,'furniture',f,0,1,{tag:'Hall runner'});
 light(house,-.24,-3.49,0,1,.44);
 light(house,-2.25,1.07,0,4);
 light(house,.06,4.62,0,4);
 light(house,.08,4.65,1,4);
 light(house,-.87,-3.39,1,1);
}

// Ivy and geraniums spill over the copper-edged window boxes. Only the
// stems and blooms stand up past the stones, clear of the casements.
function finishing({s,f,at}){
 for(const [x,z,y,bay] of [[-6.6,-6.2,.59,0],[3.4,-5,.91,2]]){
  const d=at(x,z,0,2);
  d(-1.01,y-.22,.325,1.01,y-.052,.62,40);
  d(-1.05,y-.052,.325,1.05,y,.65,24)[8]=.032;
  for(const a of [-.78,.70])d(a,y-.22,.15,a+.08,y-.1375,.325,29)[8]=.1;
  for(let j=0;j<7;j++){
   const a=-.98+j*.28,h=y+.08+.035*((3*j+bay)%4);
   d(a,y,.38,a+.28,h,j%3?.654:.708,j%2?58:42);
   if(j%3===0)d(a+.06,h,.43,a+.19,h+.089,.56,j===3?39:38);
  }
  d.send(s,'trim',f,0,bay,{tag:'Copper window box'});
 }
 // Framed coastal prints above the buffet and the guest bed.
 for(const [x,z,l] of [[-7.97,.7,0],[3.42,.7,1]]){
  const d=at(x,z,l);
  d(-.765,1.34,0,.765,2.27,.06,40);
  d(-.715,1.39,.06,.715,2.22,.085,57);
  d(-.60,1.52,.085,.60,2.09,.10,36)[8]=.018;
  d(-.6,1.52,.10,.6,1.78,.1125,33)[8]=.018;
  d(-.60,1.78,.1,-.12,1.86,.1125,35)[8]=.018;
  d(.16,1.90,.1,.31,2.025,.1125,l?39:63);
  d.send(s,'trim',f,l,l?5:3,{tag:'Sound landscape'});
 }
}

export function tudorHouse(s,ox=-26,oz=24){
 // Snap once so a non-grid placement preserves every mitre.
 ox=Math.round(ox*U)/U;oz=Math.round(oz*U)/U;
 const f=s.frame('Tudor House');
 f.fitted=true;f.x=ox;f.z=oz;
 const at=(x=0,z=0,l=0,side=0)=>pen(ox+x,floor+l*storey,oz+z,side);
 const house={s,f,at};
 shell(house);elevations(house);entrance(house);rooms(house);stairs(house);
 roof(house,chimney(house));vault(house);timbering(house);garage(house);
 living(house);dining(house);kitchen(house);
 bedrooms(house);study(house);bathroom(house);hall(house);finishing(house);
 return f;
}
