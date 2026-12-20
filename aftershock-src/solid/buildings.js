import {sign,porteCochere} from './marquee.js';
import {pen,cylinder,gauges} from './kit.js';
import {seams} from './seams.js';
import {cistern} from './reservoir.js';
import {pier,exterior} from './envelope.js';
import {interior,slab} from './rooms.js';
import {fitRails} from './stairRails.js';
import {hash,sequence} from './matter.js';
import {cell,S} from './runs.js';
import {slateProfile} from './slate.js';
import {Part,Stock} from './part.js';
import {environment} from './conditions.js';
// Snap the origin once. The casing, louvres and fan guard share edges
// even on roofs whose survey coordinates fall between lattice cells.
function penthouse(s,f,u,y,v,bay,l){
 const d=pen(cell(u)*S,cell(y)*S,cell(v)*S);
 for(let k=-1;k<=1;k+=2){
  const x=k*.775;
  d(x-.0625,0,-.575,x+.0625,.1,.575,11);
 }
 d(-1,.1,-.625,1,.15,.625,11);
 d(-1,.15,-.625,1,1.225,-.575,36);
 for(let j=0;j<3;j++){
  const x=j===0?-1:j===1?.35:.95;
  d(x,.15,-.575,x+.05,1.225,.625,36);
 }
 // A recessed coil next to a latched service door. Each blade meets
 // both jambs, with a clear shadow gap between successive blades.
 d(-.95,.15,.4375,.35,1.225,.475,29)[8]=.05;
 d(.4,.15,.575,.95,1.225,.6125,36);
 d(.45,.6,.6125,.5,.8,.65,11);
 for(let j=0;j<11;j++){
  const h=.1625+j*.1;
  d(-.95,h,.5125,.35,h+.05,.65,54);
 }
 d(-1.0625,1.225,-.6875,1.0625,1.3,.6875,11);
 cylinder(d,0,1.3,0,.55,.15,54,12,.45);
 d(-.1,1.3,-.1,.1,1.4,.1,29)[8]=.2;
 d(-.4375,1.4,-.0625,.4375,1.4125,.0625,36);
 d(-.0625,1.4125,-.4375,.0625,1.425,.4375,36);
 for(let k=-3;k<=3;k++){
  const x=k*.125,z=Math.sqrt(.525*.525-x*x);
  d(x-.0125,1.45,-z,x+.0125,1.475,z,11);
 }
 d.send(s,'prop',f,l,bay);
}
// Use the same chord ends for the tank wall and its iron bands. A
// puncture then removes one layer at a time without duplicate mass.
const hoops=[.0625,.5375,1.1625,1.95,2.875];
function chord(r,z){return Math.sqrt(Math.max(0,r*r-z*z));}
function tankStock(s,f,x,y,z,l,bay){
 const d=pen(cell(x)*S,cell(y)*S,cell(z)*S),base=2.5625,top=base+3.05;
 // Shoes, hollow legs and two open channels. The underframe splits
 // at the same elevation as the vessel's bottom in cooper.trestle.
 for(let i=-1;i<=1;i+=2){
  const u=i*.95;
  for(let j=-1;j<=1;j+=2){
   const v=j*.95;
   d(u-.1625,0,v-.1625,u+.1625,.2,v+.1625,5);
   d(u-.125,.2,v-.125,u+.125,.25,v+.125,29)[8]=.3;
   d(u-.075,.25,v-.075,u+.075,2.2375,v+.075,30)[8]=.22;
  }
  d(-1.25,2.2375,u-.125,1.25,2.2625,u+.125,11);
  d(-1.25,2.2625,u-.025,1.25,2.4125,u+.025,30)[8]=.2;
  d(-1.25,2.4125,u-.125,1.25,2.45,u+.125,11);
 }
 // The diagonals pass on separate faces at the crossing. End cells
 // lap the posts without intruding into their load-bearing section.
 const courses=20;
 for(let side=0;side<4;side++)for(let k=0;k<courses;k++){
  const h=.25+k*1.9875/courses,H=.25+(k+1)*1.9875/courses;
  const end=k===0||k===courses-1,half=end?.1:.075;
  for(let j=0;j<2;j++){
   const u=(j?1:-1)*(.9-k*1.8/(courses-1));
   const inner=j&&!end?1.0625:1.025,outer=j?1.1:1.0625;
   const a=side<2?inner:-outer,b=side<2?outer:-inner;
   if(side&1)d(a,h,u-half,b,H,u+half,30)[8]=.15;
   else d(u-half,h,a,u+half,H,b,30)[8]=.15;
  }
 }
 for(let i=-33;i<33;i++){
  const a=i*.05,b=a+.05,v=a+.025;
  const inner=chord(1.475,v),outer=chord(1.6,v),rim=chord(1.65,v);
  if(outer)d(-outer,2.45,a,outer,base,b,8);
  for(let j=-1;j<=1;j+=2){
   const m=hash(Math.floor(i/3),j,17)<.16?40:8;
   if(outer)d(j<0?-outer:inner,base,a,j<0?-inner:outer,top,b,m);
   for(let k=0;k<hoops.length;k++){
    const h=base+hoops[k];
    d(j<0?-rim:outer,h,a,j<0?-outer:rim,h+.05,b,29)[8]=.12;
   }
  }
 }
 // Overlapping courses in plan only. The crown closes around a zinc
 // ventilator. Hoops are closer at the high-pressure end of the tank.
 for(let j=0;j<17;j++){
  const r=1.7-j*.09375;
  cylinder(d,0,top+j*.05,0,r,.05,43,42-j*2,Math.max(0,r-.1625));
 }
 d(-.125,top+.85,-.125,.125,top+.9,.125,36)[8]=.08;
 d(-.075,top+.9,-.075,.075,top+1.0625,.075,54)[8]=.1;
 d(-.125,top+1.0625,-.125,.125,top+1.1125,.125,36)[8]=.08;
 for(let j=-1;j<=1;j+=2){
  const a=j*.325;
  d(a-.025,.125,1.725,a+.025,5.85,1.775,11);
  for(let k=0;k<hoops.length;k+=2){
   const h=base+hoops[k];
   d(a-.025,h,1.6,a+.025,h+.05,1.725,11);
  }
 }
 for(let j=1;j<=18;j++)d(-.3,j*.3,1.7375,.3,j*.3+.0375,1.775,54);
 for(let k=0;k<hoops.length;k++){
  const h=base+hoops[k];
  d(-.125,h,1.65,.125,h+.05,1.6875,29)[8]=.24;
  for(let j=-1;j<=1;j+=2)d(j*.075-.0125,h+.0125,1.6875,j*.075+.0125,h+.0375,1.7125,55);
 }
 // Adjacent chords can snap to the same width near the centre.
 // Join only matching material and gauge, before packing the tower.
 return s.add('tank',seams(gauges(d.take(),'tank')),f,l,{bay});
}
// The sign's live fasteners precede the tank in part order. Stamp
// just the dry stock here, after those fasteners. A custom entrance
// can reuse it, but a new material book needs its own mass and inertia.
const tankPlans=new WeakMap();
function waterTank(s,f,x,y,z,l,bay){
 const book=!s.complete&&s.stock instanceof Stock&&environment.book;
 const saved=book&&tankPlans.get(book);
 let vessel;
 if(saved&&saved.x===x&&saved.y===y&&saved.z===z){
  const from=s.stock.stamp(saved.table);
  if(from>=0){
   const data={...saved.data,bounds:saved.data.bounds.slice()};
   vessel=new Part(s.nodes.length,'tank',null,l,data,{bay},data.bounds[1]*S);
   vessel.table=s.stock;vessel.from=from;vessel.size=saved.table.rest.length;
   s.nodes.push(vessel);f.add(vessel);
  }
 }
 if(!vessel){
  vessel=tankStock(s,f,x,y,z,l,bay);
  if(book&&vessel.table===s.stock&&!vessel.own){
   const data={...vessel.data,bounds:vessel.bounds.slice()};
   tankPlans.set(book,{x,y,z,data,table:s.stock.drawing(vessel.from)});
  }
 }
 cistern(vessel,x,y+2.57,z,1.466,2.74);
}
const steps=24,rise=.079;
function slateRoof(s,f,x,y,z,w,nx,nz,l){
 const D=nz*w,k=(D*.5+.46)/steps;
 const peak=(steps-1)*rise+.155,cap=2.0875,ridge=Math.min(.125,k);
 for(let i=0;i<nx;i++)for(let j=0;j<2;j++){
  const d=pen(x+w*i,y,z);
  const m=j?1:-1;
  const a=i?0:-.462,b=i===nx-1?w+.462:w;
  for(let t=0;t<steps;t++){
   const z0=D*.5+m*k*t,z1=z0+m*k;
   const h=(steps-t-1)*rise;
   d(a,h,Math.min(z0,z1),b,h+.13,Math.max(z0,z1),13);
   d(a,h+.13,Math.min(z0,z1),b,h+.155,Math.max(z0,z1),t%5?13:26);
   if((i===0||i===nx-1)&&h>.001){
    const end=i===0?-.111:w-.14;
    d(end,0,Math.min(z0,z1),end+.25,h,Math.max(z0,z1),7);
   }
  }
  if(!j)d(a,peak,D*.5-ridge,b,cap,D*.5+ridge,26);
  d.send(s,'roof',f,l,i+j*nx);
 }
 // Seat the flashing on the two actual courses either side of the
 // ridge. No concealed column of brick inside the roof after a cut.
 const d=pen(x+1.3125,y,z+D*.5);
 for(let j=-1;j<=1;j+=2){
  if(k>ridge)d(-.425,peak,j<0?-k:ridge,.425,cap,j<0?-ridge:k,36)[8]=.04;
  d(-.425,peak-rise,j<0?-2*k:k,.425,cap,j<0?-k:2*k,36)[8]=.04;
 }
 d(-.4,cap,-.35,.4,2.8,.35,7);
 d(-.4875,2.8,-.4375,.4875,2.925,.4375,28);
 for(let j=-1;j<=1;j+=2)cylinder(d,j*.2125,2.925,0,.15,.35,13,8,.0875);
 d.send(s,'trim',f,l,0);
}
// Pier details only read these side lists. Preserve the original
// clockwise drawing order, including the hotel's two-sided corners.
const pierSides=[[3,2],[3],[3,0],[2],[],[0],[1,2],[1],[1,0]];
function floors(s,f,x,z,nx,nz,w,h,storeys,style,seed){
 const rnd=sequence(seed);
 for(let l=0;l<storeys;l++){
  const y=.15+l*h,last=l===storeys-1;
  for(let i=0;i<=nx;i++){
   const row=!i?0:i===nx?6:3;
   for(let j=0;j<=nz;j++){
    const sides=pierSides[row+(!j?0:j===nz?2:1)];
    pier(s,f,x+w*i,y,z+w*j,h,Math.min(nx-1,i)+Math.min(nz-1,j)*nx,l,style,sides);
   }
  }
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const stairs=(!last||style!==2)&&i===0&&j===Math.floor(nz/2)&&w>=3.93&&storeys>1;
   slab(s,f,x+w*i,y,z+w*j,w,h,i,j,nx,nz,l,style,last,stairs);
   interior(s,f,x+w*i,y,z+w*j,w,h,i,j,nx,nz,l,style,stairs,rnd);
  }
  exterior(s,f,x,z,nx,nz,w,h,l,style,rnd,last);
 }
}
export function building(s,name,x,z,nx,nz,w,h,storeys,style,seed){
 const f=s.frame(name);f.fitted=true;f.x=x+nx*w*.5;f.z=z+nz*w*.5;
 const X=x+nx*w,Z=z+nz*w,roof=.15+h*storeys;
 const bay=(nx-1)+nx*(nz-1);
 // A live save can retain a floor-only plan. Its last two parts are
 // facade fittings, so it must be redrawn once to include the roof.
 if(style!==0&&s.floorPlans){
  const plan=s.floorPlans.get(name);
  if(plan){
   const tail=plan.parts.length-(style===2?2:1);
   if(plan.parts[tail]?.kind!==(style===2?'roof':'prop'))s.floorPlans.delete(name);
  }
 }
 // Stamp ordinary roof stock along with the floors. Fitted surfaces
 // and the hotel's live vessel and brackets belong to this round.
 s.storeys(f,()=>{
  floors(s,f,x,z,nx,nz,w,h,storeys,style,seed);
  if(style===2)slateRoof(s,f,x,roof,z,w,nx,nz,storeys);
  else if(style!==0)for(let j=0;j<Math.min(nx,2);j++)penthouse(s,f,X-w*(.5+j),roof,z+1.5,nx-1-j,storeys);
 });
 if(name==='Meridian Hotel')for(const n of f.nodes)if(n.kind==='stair')fitRails(n,2);
 if(style===0){
  const i=Math.floor(nx/2);
  porteCochere(s,f,x+w*(i+.5),.15,Z,w,nx*(nz-1)+i);
  sign(s,f,X,roof-7.75,Z+1.1,storeys-2,bay);
  waterTank(s,f,x+w*1.46,roof,z+w*1.274,storeys,nx+1);
  // These roof fittings are on the first row of bays. Keep them
  // with their own panel when a falling storey tears along a seam.
  for(let j=0;j<Math.min(nx,2);j++)penthouse(s,f,X-w*(.39+j),roof,z+2,nx-1-j,storeys);
  const d=pen(X-1.87,roof,z+1.04);
  d(-.0625,0,-.0625,.0625,3.7,.0625,54)[8]=.12;
  d(-.025,3.7,-.025,.025,5.1125,.025,11)[8]=.16;
  for(let j=0;j<4;j++){
   const a=.4-.05*j,h=3.8+j*.3;
   d(-a,h,-.05,a,h+.025,-.025,54)[8]=.21;
  }
  d(-.05,5.1125,-.05,.05,5.2125,.05,52);
  d.send(s,'mast',f,storeys,nx-1);
 }else if(style===2){
  for(const n of f.nodes)if(n.kind==='roof'){
   n.surface=slateProfile(n,steps,roof,rise,n.bay<nx?-1:1);
   n.surface.verge=41;
  }
 }
 return f;
}
