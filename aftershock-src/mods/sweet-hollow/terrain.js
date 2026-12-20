// Sweet Hollow Court. Metres, +Z south. The lawns, paving and front
// landings all meet at the same .15 m datum as the city's building kit.
import {pen,stock,gauges,letters,cylinder} from '../../solid/kit.js';
import {box,cell,dims,merge,S,U} from '../../solid/runs.js';
import {sequence} from '../../solid/matter.js';
import {sine,cosine} from '../../solid/scalar.js';
import {islandTree} from './foliage.js';
import {suburbanHorizon} from './horizon.js';
import {accessCover,hydrant} from '../../solid/streetworks.js';

// Coordinates are world centres. side is the facade rotation for pen().
// frontZ is the drive landing. The Colonial has a deeper carriage wing
// and a wider apron aligned with its two garage bays.
export const lots=[
 {id:1,name:'Colonial',   x:-26,z:-22,side:0,walkX:-26,driveX:-15.8,driveWidth:6.4,frontZ:-17.85,edge:26},
 {id:2,name:'Split-Level',x: 26,z:-22,side:0,walkX:26.65,driveX:19,driveWidth:5.2,frontZ:-16,   edge:20},
 {id:3,name:'Tudor',      x:-26,z: 24,side:2,walkX:-26,driveX:-19,  driveWidth:5.2,frontZ: 18,   edge:7},
 {id:4,name:'Ranch',      x: 26,z: 24,side:2,walkX: 26,driveX: 32.5,driveWidth:5.2,frontZ: 18,   edge:25}
];
const base=-.0875,grade=.15,centre=52,radius=14,throat=36;
// Leave a path behind the stores, the tennis court and the loading bays.
// Its edges, .3 in, are card.js's walkBounds.
const town=box(-110,-1.875,-94,116,grade,80,3);
const walkIn=8,walkOut=9.625,islandRadius=4.5;
const baseCell=cell(base),gradeCell=cell(grade);

// Keep the site's stock and cuts private. Only the uncut, site-independent
// pours are reusable. A garage may occupy different cells in another build.
let pours;
function paving(s){
 const buried=[];
 for(const n of s.nodes)if(n.bounds[1]<gradeCell){
  for(const a of n.peek())if(a[1]<gradeCell)buried.push(a.slice(0,6));
 }
 if(!pours){
  const plan=[],pave=runs=>plan.push({bounds:dims(runs),runs});
  subgrade(pave);bends(pave);straight(pave);
  pours=plan;
 }
 for(const part of pours){
  const b=part.bounds;
  let cuts;
  for(const a of buried)if(a[0]<b[3]&&a[1]<b[4]&&a[2]<b[5]&&a[3]>b[0]&&a[4]>b[1]&&a[5]>b[2])
   (cuts??=[]).push(a);
  const runs=cuts?stock(part.runs,cuts):part.runs;
  if(runs.length)s.add('road',runs,null,0,{pinned:true}).paving=true;
 }
}

// Only the wearing course is shaped. Each surface replaces the full
// depth of the sod, so a crater never exposes a second road or lawn.
// Group adjoining tiles by depth. Keep the sod with its gravel bed so
// yardEdges can distinguish these lawns from the street-level verges.
function subgrade(pave){
 const d=pen();
 for(let z=-60;z<60;z+=30)for(let x=-65;x<75;x+=28){
  d(x,-1.875,z,x+28,-1.5375,z+30,1);pave(d.take());
  d(x,-1.5375,z,x+14,-.275,z+30,2);pave(d.take());
  d(x+14,-1.5375,z,x+28,-.275,z+30,2);pave(d.take());
  d(x,-.275,z,x+28,base,z+30,16);
  if(z+30>18)d(x,base,Math.max(18,z),x+28,grade,z+30,3);
  if(z< -18)d(x,base,z,x+28,grade,Math.min(-18,z+30),3);
  pave(d.take());
 }
}

// A 6 m reverse curve blends the two parallel kerbs into the 14 m
// turnaround. The centres form a 12-16-20 triangle. Offset both circles
// about the same centres, moving the tangent point for each new course.
function halfWidth(x,neck,head,offset){
 const r=6-offset;
 if(x<throat+.8*r)return 12-Math.sqrt(r*r-neck);
 return Math.sqrt(Math.max(0,(radius+offset)**2-head));
}
function chord(r,x){return Math.sqrt(Math.max(0,r*r-x*x));}

// The radial error of a stair-step edge depends on the change of x²,
// not on the length of the step. Spend chords at the tight shoulders and
// the nose. At an apex the same tolerance allows a much longer pour.
function bends(pave){
 const d=pen();
 function section(x,X,z,edge,gutter,curb,lawn,walk){
  if(x>=centre-islandRadius&&X<=centre+islandRadius){
   d(x,base,-edge,X,0,-islandRadius,4);
   d(x,base,islandRadius,X,0,edge,4);
  }else d(x,base,z-edge,X,0,z+edge,4);
  d(x,base,z+edge,X,.0125,z+gutter,20);
  d(x,base,z-gutter,X,.0125,z-edge,20);
  d(x,base,z+gutter,X,grade,z+curb,5);
  d(x,base,z-curb,X,grade,z-gutter,5);
  d(x,base,z+curb,X,grade,z+lawn,3);
  d(x,base,z-lawn,X,grade,z-curb,3);
  d(x,base,z+lawn,X,grade,z+walk,21);
  d(x,base,z-walk,X,grade,z-lawn,21);
  d(x,base,z+walk,X,grade,18,3);
  d(x,base,-18,X,grade,z-walk,3);
 }
 // The road entering the map is parabolic. Keep both end tangents.
 const entry=t=>-40-25*Math.sqrt(t/32);
 for(let i=0;i<=32;i++){
  const x=entry(Math.min(32,i+.5)),X=entry(Math.max(0,i-.5));
  section(x,X,i*3.125/32,6,6.175,6.4,walkIn,walkOut);
  if(i%8===0&&i)pave(d.take());
 }
 let start=throat;
 for(const [end,n,origin] of [[38,7,36],[41,19,0],[44,17,52],[47.5,12,52],
                              [56.5,12,52],[60,12,52],[63,16,52],[66,22,52],[69.625,29,52]]){
  const a=start-origin,b=end-origin,step=(b*Math.abs(b)-a*Math.abs(a))/n;
  let x=start;
  for(let i=1;i<=n;i++){
   const p=a*Math.abs(a)+i*step;
   const station=origin?origin+Math.sign(p)*Math.sqrt(Math.abs(p)):start+(end-start)*i/n;
   const X=i===n?end:cell(station)/U;
   const mid=(X+x)*.5,neck=((x-throat)**2+(X-throat)**2)*.5,head=((x-centre)**2+(X-centre)**2)*.5;
   section(x,X,0,halfWidth(mid,neck,head,0),halfWidth(mid,neck,head,.175),halfWidth(mid,neck,head,.4),
           halfWidth(mid,neck,head,walkIn-6),halfWidth(mid,neck,head,walkOut-6));
   x=X;
  }
  const runs=d.take();
  // Only the apex and the closing courses share full faces.
  pave(end===centre+islandRadius||start>=centre+radius?merge(runs):runs);
  start=end;
 }
 d(start,base,-18,75,grade,18,3);
 pave(d.take());

 // Mirror the island across the road. Keep each material boundary on
 // the lattice, sharing endpoints even where a course closes to a point.
 function strip(l,r,bed,grass,rim){
  if(bed){
   d(centre-bed,base,l,centre+bed,grade,r,2);
   d(centre-grass,base,l,centre-bed,grade,r,3);
   d(centre+bed,base,l,centre+grass,grade,r,3);
  }else if(grass)d(centre-grass,base,l,centre+grass,grade,r,3);
  if(grass){
   d(centre-rim,base,l,centre-grass,grade,r,5);
   d(centre+grass,base,l,centre+rim,grade,r,5);
  }else d(centre-rim,base,l,centre+rim,grade,r,5);
  d(centre-islandRadius,base,l,centre-rim,0,r,4);
  d(centre+rim,base,l,centre+islandRadius,0,r,4);
 }
 let z=0;
 for(const [end,n] of [[3.55,24],[4.25,9],[islandRadius,4]]){
  const start=z,step=(end*end-start*start)/n;
  for(let j=1;j<=n;j++){
   const Z=j===n?end:cell(Math.sqrt(start*start+j*step))/U,v=Math.sqrt((z*z+Z*Z)*.5);
   const bed=chord(3.55,v),grass=chord(4.25,v),rim=chord(islandRadius,v);
   if(z===0)strip(-Z,Z,bed,grass,rim);
   else{
    strip(-Z,-z,bed,grass,rim);
    strip(z,Z,bed,grass,rim);
   }
   z=Z;
  }
 }
 pave(d.take());
}

// A cast throat in the curb behind a slotted iron grate. The two
// rows of slots are open down to a recessed dark seat, not painted on.
function inlet(d,x){
 d(x-.5,base,5.6125,x+.5,0,6.175,29);
 for(const z of [5.6125,5.875,6.1375])d(x-.5,0,z,x+.5,.025,z+.0375,30);
 for(let j=0;j<=12;j++){
  const u=x-.475+j*.075;
  d(u,0,5.65,u+.05,.025,6.1375,11);
 }
 d(x-.5,base,6.175,x+.5,.125,6.4,29);
 d(x-.5,.125,6.175,x+.5,grade,6.4,20);
 for(const u of [-.5,-.025,.45])d(x+u,.025,6.1375,x+u+.05,.125,6.175,11);
}

// Six shallow lifts across the verge, with a splayed apron and
// lowered returns. The public walk always crosses on the level.
function approach(d,x,half,m,edge,flare){
 for(let j=0;j<6;j++){
  const lo=6+j/3,hi=6+(j+1)/3,h=(j+1)*.025,w=half+flare*((5-j)/5)**2;
  d(x-w,base,lo,x+w,h,hi,m);
  for(const k of [-1,1]){
   const u=x+k*w;
   d(k<0?u-.125:u,base,lo,k<0?u:u+.125,h,hi,edge);
  }
 }
 // Roll the ends of the concrete curb down to the apron lip.
 for(const k of [-1,1])for(let i=0;i<3;i++){
  const u=x+k*(half+flare+.125+i*.1);
  d(k<0?u-.1:u,base,6.175,k<0?u:u+.1,.05+i*.0375,6.4,5);
 }
}
function frontage(d,lot,sign){
 const x=sign*lot.walkX,g=sign*lot.driveX,end=Math.abs(lot.frontZ);
 const half=lot.driveWidth/2,porch=Math.abs(lot.z)-6,k=Math.sign(g-x);
 // The double apron widens on the inside of the turn. Its extra strip
 // returns to the garage line where the garden path meets the drive.
 const extra=lot.id===1?.75:0;
 approach(d,g-k*extra/2,half+extra/2,4,20,.45);
 approach(d,x,.9,21,lot.edge,.15);
 // A private path across the garden links the garage and front walk.
 // Form the connection before the soldier courses, to interrupt them.
 const a=x+k*.9,b=g-k*half,join=porch-3.8;
 d(Math.min(a,b),base,join,Math.max(a,b),grade,join+1.5,21);
 if(extra){
  const c=b-k*extra;
  d(Math.min(b,c),base,walkOut,Math.max(b,c),grade,join,4);
  d(Math.min(c,c-k*.125),base,walkOut,Math.max(c,c-k*.125),grade,join,20);
 }
 for(const k of [-1,1]){
  const edge=(c,w,b,m,z)=>d(c+k*w-b,base,walkOut,c+k*w+b,grade,z,m);
  edge(g,half+.0625,.0625,20,end);edge(x,.9625,.0625,lot.edge,porch);
 }
 for(let v=walkOut+1.6;v<porch-.3;v+=1.6)d(x-.9,base,v,x+.9,grade,v+.0125,16);
 d(x-.9,base,walkOut,x+.9,grade,porch,21);
 d(g-half,base,walkOut,g+half,grade,end,4);
}
function straight(pave){
 // Work outwards from the asphalt in local +Z on both sides. Draw
 // the cut-ins first. stock() assigns their cells before the long pours.
 for(const k of [-1,1])for(const [a,b,drain] of [[-40,-10,k<0?-35:-14],[-10,10,k*5],[10,throat,14]]){
  const d=pen(0,0,0,k<0?2:0),l=k<0?-b:a,r=k<0?-a:b;
  for(const lot of lots)if(k*lot.z>0&&lot.x>a&&lot.x<b)frontage(d,lot,k);
  for(let x=l+1;x<r;x+=2)d(x-.0125,base,walkIn,x,grade,walkOut,16);
  const inlays=stock(d.take());
  // Reserve the whole casting once. Its grate bars and open slots
  // need no separate cuts through the asphalt and curb under them.
  const footprints=inlays.map(a=>[a[0],baseCell,a[2],a[3],gradeCell,a[5]]);
  d(k*drain-.5,base,5.6125,k*drain+.5,grade,6.4,29);
  footprints.push(d.take()[0]);
  inlet(d,k*drain);
  inlays.push(...stock(d.take()));
  d(l,base,0,r,0,6,4);
  d(l,base,6,r,.0125,6.175,20);
  d(l,base,6.175,r,grade,6.4,5);
  d(l,base,6.4,r,grade,walkIn,3);
  d(l,base,walkIn,r,grade,walkOut,21);
  d(l,base,walkOut,r,grade,18,3);
  pave(merge(inlays.concat(stock(d.take(),footprints))));
 }
}

// A residential post-top lantern. Splayed cast base, bronze collars,
// four inset panes around a warm burner and a standing-seam copper cap.
function lanternStock(){
 const d=pen(0,grade,0);
 const square=(w,y,h,m)=>d(-w,y,-w,w,h,w,m);
 square(.2375,0,.0625,20);
 const shoe=d.take();
 square(.2,.0625,.125,29);
 for(const a of [-1,1])for(const b of [-1,1]){
  const u=.15*a,v=.15*b;
  d(u-.025,.125,v-.025,u+.025,.1625,v+.025,54);
 }
 for(const [w,y,h,m] of [[.125,.125,.2,29],[.1,.2,.6,29],[.1125,.6,.65,55],
  [.0875,.65,.725,29],[.0625,.725,2.1,29],[.05,2.1,3.475,29],
  [.075,3.475,3.55,55],[.1125,3.55,3.6375,29],[.175,3.6375,3.6875,29]])
  cylinder(d,0,y,0,w,h-y,m,6);
 square(.225,3.6875,3.75,29);
 square(.0875,3.75,3.8625,55);
 square(.075,3.8625,4.15,18);
 for(const a of [-1,1]){
  const u=a*.175;
  for(const b of [-1,1])d(u-.025,3.75,b*.175-.025,u+.025,4.2375,b*.175+.025,29);
  d(-.15,3.75,u-.0125,.15,4.2375,u+.0125,10);
  d(u-.0125,3.75,-.15,u+.0125,4.2375,.15,10);
 }
 square(.2625,4.2375,4.2875,29);
 for(let j=0;j<5;j++)square(.2375-.0375*j,4.2875+j*.0375,4.325+j*.0375,24);
 square(.0375,4.475,4.5625,29);square(.05,4.5625,4.625,55);
 return shoe.concat(merge(stock(gauges(d.take(),'fixture'))));
}
let lanternRuns;
function lantern(s,x,z){
 const u=cell(x),v=cell(z);
 const runs=(lanternRuns??=lanternStock()).map(row=>{
  const a=row.slice();a[0]+=u;a[3]+=u;a[2]+=v;a[5]+=v;
  return a;
 });
 s.add('prop',runs,null,0,{tag:'Court lantern'});
}

// The arrival sign is read looking east. Limestone caps overhang the
// brick piers, with a recessed green panel and raised ivory lettering.
function monument(s){
 const d=pen(centre-2.35,grade,0,3);
 for(const x of [-1.875,1.875]){
  d(x-.3125,0,-.325,x+.3125,.15,.325,20);
  d(x-.25,.15,-.2625,x+.25,1.45,.2625,7);
  d(x-.2875,1.45,-.3,x+.2875,1.525,.3,26);
  d(x-.325,1.525,-.3375,x+.325,1.625,.3375,28);
  d(x-.25,1.625,-.2625,x+.25,1.6875,.2625,28);
 }
 d(-1.625,0,-.2,1.625,.35,.2,26);
 d(-1.625,.35,-.2375,1.625,.425,.2375,28);
 d(-1.625,.425,-.15,1.625,1.3375,.15,7);
 d(-1.625,1.3375,-.2125,1.625,1.425,.2125,28);
 const masonry=stock(d.take());
 d(-1.575,.4875,.15,1.575,1.275,.2,35);
 for(const x of [-1.55,1.525])d(x,.5125,.2,x+.025,1.25,.2375,55);
 for(const y of [.5125,1.225])d(-1.525,y,.2,1.525,y+.025,.2375,55);
 letters(d,'SWEET HOLLOW',0,.875,.2,.0375,41,1,.025);
 letters(d,'COURT',0,.6125,.2,.025,41,4,.025);
 for(const k of [-1,1]){
  const x=k*.9875;
  d(x-.325,.6875,.2,x+.325,.7125,.225,55);
 }
 s.add('prop',masonry.concat(merge(stock(gauges(d.take(),'fixture')))),null,0,{tag:'Sweet Hollow Court'});
}

function green(s){
 islandTree(s,centre+.675,0);
 // Leave the centre open around the root flare, including the crossbars.
 const grate=pen(centre+.675,grade,0);
 cylinder(grate,0,0,0,.657,.025,29,13,.275);
 for(let k=0;k<12;k++){
  const a=-.469+k*.085,b=a+.023,clear=Math.abs(a+.0115)<.23?.2375:0;
  grate(a,.025,-.47,b,.05,clear?-clear:.47,11);
  if(clear)grate(a,.025,clear,b,.05,.47,11);
 }
 s.add('road',grate.take(),null,0,{pinned:true});
 monument(s);
 const rand=sequence(7301);
 // Drifts of clipped evergreens around the specimen tree. Leave the
 // centre of the west face low and the whole perimeter free of stems.
 for(let j=0;j<9;j++){
  const theta=(j-4)*.50,x=centre+2.85*cosine(theta),z=2.85*sine(theta);
  const d=pen(x,grade,z),h=.38+rand()*.43;
  d(-.0625,0,-.0625,.0625,h*.7,.0625,15);
  // A crown, four shoulders and six lower sprays share the same skirt.
  for(let i=0;i<11;i++){
   const a=theta+(i<5?i*1.571:(i-5)*1.047+.48),r=i===0?0:i<5?.54:.866;
   const u=.57*r*cosine(a),v=.59*r*sine(a);
   const y=.18+h*(1-r*r*.77);
   d(u-.232,y-.155,v-.221,u+.232,y+.17,v+.221,i<2?58:i<7?14:42)[8]=.97;
  }
  d.send(s,'tree',null,0,-1,{tag:'Island boxwood'});
 }
}

// The extensions have their own paving, including lower parking lots.
// Infill between their foundations without resurfacing them or the pools.
export function finishGround(s){
 const covered=[box(-65,-1.875,-60,75,grade,60)];
 for(const n of s.nodes)if(n.kind==='road'&&n.bounds[1]<=town[1]){
  for(const a of n.peek())if(a[1]<=town[1]&&a[4]>town[1])
   covered.push([a[0],town[1],a[2],a[3],town[4],a[5]]);
 }
 const d=pen();
 for(const a of merge(stock([town],covered))){
  for(let z=a[2]*S;z<a[5]*S;z+=15)for(let x=a[0]*S;x<a[3]*S;x+=14){
   const X=Math.min(x+14,a[3]*S),Z=Math.min(z+15,a[5]*S);
   d(x,-1.875,z,X,-1.5375,Z,1);
   d(x,-1.5375,z,X,base,Z,2);
   d(x,base,z,X,grade,Z,3);
   s.add('road',d.take(),null,0,{pinned:true,tag:'Town lawn'}).paving=true;
  }
 }
}

export function terrain(s){
 paving(s);
 // Set the two lights on the same grass verge, beside the Cape and Craftsman walks.
 for(const [x,z] of [[-42,-7],[-30,7.125],[-9,-7.125],[8,7.125],[31,-7.125],[49.5,14.95],[49.5,-14.95]])
  lantern(s,x,z);
 for(const [x,z] of [[-19,2.4],[15,-2.3],[44,6.65]])accessCover(s,x,z);
 hydrant(s,-2,-6.95);
 green(s);
 // map.build() supplies the final skyline after the outer lots. Only a
 // standalone terrain user would need it at this point.
 let far;
 Object.defineProperty(s,'far',{enumerable:true,configurable:true,
  get(){return far??=suburbanHorizon(town);},set(value){far=value;}
 });
}
