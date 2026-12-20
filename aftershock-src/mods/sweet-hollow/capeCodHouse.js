// A centre-chimney Cape on the north side of the circle. The origin is
// the middle of the house proper. The recessed carriage wing faces +Z too.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,dims,merge,distance2} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {doubleHungWindow} from '../../solid/windowKit.js';
import {readingLamp} from '../../solid/suites.js';
import {hash} from '../../solid/matter.js';
import {pitchedRoof} from './pitchedRoof.js';

const grade=.15, floor=.5, upper=3.5, ceiling=3.25, collar=6.175;
const half=6.8, depth=4.375, peak=8.75, eaves=4.75;
const wingSeat=half+.0625;
const west=-1.25, east=.55, toe=2.625, going=.275, rise=.1875, head=toe-15*going;
const dormers=[-4.25,4.25], stackL=-2.125, stackR=-1.425;
const meets=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];

// Only the stock of this cottage participates in a joint. Keep references
// to the original arrays here, since Builder.peek() loans scratch memory.
// Gauge uncut pieces first so that a joint cannot change a sheet's mass.
function workshop(s,x,z){
 const f=s.frame('Sweet Hollow · Cape Cod');
 f.x=cell(x)*S;f.z=cell(z)*S;f.fitted=true;
 const at=(a=0,y=0,b=0,side=0)=>pen(f.x+a,y,f.z+b,side);
 const members=[];
 function add(runs,kind,l,bay,tag,frame=f,extra={}){
  members.push({bounds:dims(runs),runs});
  return s.add(kind,runs,frame,l,{bay,tag,...extra});
 }
 function fit(d,kind,l,bay,tag,cuts=[],frame=f,extra={}){
  const raw=gauges(d.take(),kind),b=dims(raw),against=cuts.slice();
  for(const m of members)if(meets(b,m.bounds))for(const a of m.runs)if(meets(b,a))against.push(a);
  const pieces=stock(raw,against);
  if(pieces.length)return add(merge(pieces),kind,l,bay,tag,frame,extra);
 }
 // The loft fitter needs its courses in construction order. Register
 // them before fitting the surrounding stock, without sorting or merging.
 function loft(frame=f){
  const roof=pitchedRoof({s,f:frame});
  function send(...args){
   const n=roof.send(...args);
   members.push({bounds:n.bounds,runs:n.peek().map(a=>a.slice())});
  }
  return {band:roof.band,send};
 }
 return {s,f,at,fit,add,loft};
}

function framing({f,s,at,fit}){
 const d=at(),g=s.frame('Cape Cod · Carriage house');
 g.x=f.x+9.05;g.z=f.z;g.fitted=true;
 // Effective joint strengths in MPa, west to east with [rear, front]
 // at each bent. Size the joints for the intact plate reactions (about
 // 2.35 times dead load). These capacities stay fixed as loads move
 // from a severed post to its neighbours under the stack or dormers.
 function posts(xs,zs,l,b,t,frame,r,joints){
  for(const [i,x] of xs.entries())for(const [j,z] of zs.entries()){
   d(x-r,b,z-r,x+r,t,z+r,41);
   fit(d,'post',l,Math.min(i,xs.length-2),'Painted timber column',[],frame,{strength:joints[i][j]*1e6});
  }
 }
 posts([-6.6875,-1.5,1.5,6.6875],[-4.2625,4.2625],0,floor,ceiling,f,.1125,
  [[1.65,2],[2.6,3],[2.5,2.9],[1.55,1.95]]);
 posts([-6.6875,-1.3375,2.8625,6.6875],[-1.15,2.1],1,upper,collar,f,.0875,
  [[1.5,1.1],[2.25,1.65],[2.2,1.25],[.7,.65]]);
 posts([6.9125,11.1875],[-3.3875,3.3875],0,.175,2.85,g,.1125,
  [[.45,.45],[.6,.6]]);
 // A framed stairwell through all three layers, including plaster. The
 // masonry stack also has its own well through both diaphragms.
 d(west,ceiling,head,east,upper,toe,1);
 const well=d.take();
 d(stackL,ceiling,-.5,stackR,peak,.5,1);
 const flue=d.take();
 for(let i=0;i<3;i++){
  const a=[-half,-1.5,1.5][i],b=[-1.5,1.5,half][i];
  d(a,grade,-depth,b,.45,depth,20)[8]=.32;
  d(a,.45,-depth,b,floor,depth,i===2?45:9);
  fit(d,'slab',0,i,'Granite underpinning and finished floor');
  d(a,ceiling,-depth,b,ceiling+.025,depth,12);
  // Real header and joist voids show through a breach. The plaster
  // and the oak skin still cover every post socket right up to the cut.
  const joist=(x,z,X,Z)=>d(x,ceiling+.025,z,X,upper-.05,Z,8);
  for(const z of [-depth,depth-.15])joist(a,z,b,z+.15);
  const n=Math.ceil((b-a)/.5);
  for(let j=0;j<=n;j++){
   const x=a+(b-a-.1)*j/n;
   joist(x,-depth+.15,x+.1,depth-.15);
  }
  if(i===1){
   for(const x of [west-.1125,east])joist(x,head-.125,x+.1125,toe+.125);
   for(const z of [head-.125,toe])joist(west,z,east,z+.125);
  }
  if(i<2)for(const z of [-.6125,.5])joist(Math.max(a,stackL-.1),z,Math.min(b,stackR+.1),z+.1125);
  d(a,upper-.05,-depth,b,upper,depth,9);
  fit(d,'slab',1,i,'Oak floor on joists around open stair',well.concat(flue)).girder=.175;
  const l=[-half,-1.3375,2.8625][i],r=[-1.3375,2.8625,half][i];
  d(l,collar,-2.25,r,collar+.025,2.25,12);
  d(l,collar+.025,-2.25,r,6.35,2.25,8)[8]=.24;
  // Carry each dormer ceiling out to its own window head. The sash
  // can now rack with its bay as the collar lifts away from the sill.
  if(i!==1){
   const x=dormers[i/2];
   d(x-1.25,collar,2.25,x+1.25,6.2,3.9,12);
   d(x-1.25,6.2,2.25,x+1.25,6.2375,3.9,8)[8]=.36;
  }
  fit(d,'slab',2,i,'Collar ties and plaster ceiling',flue).girder=.15;
 }
 d(6.8,grade,-3.5,11.3,.175,3.5,5);
 fit(d,'slab',0,0,'Trowelled garage floor',[],g);
 d(6.8,2.85,-3.5,11.3,2.875,3.5,12);
 d(6.8,2.875,-3.5,11.3,3,3.5,8)[8]=.29;
 fit(d,'slab',1,0,'Carriage house rafters',[],g).girder=.125;
 return g;
}

// Ridge to eave, two runs per course. Break the plane into rectangular
// bays at penetrations. Every span in a bay must have the SAME X limits
// since slateSkin joins contiguous courses into a single fitted prism.
function pitch(h,frame,l,bay,x,X,start,end,top,slope,tag){
 const d=h.at(),run=.125,sign=Math.sign(end-start),n=Math.round(Math.abs(end-start)/run),drop=slope*run;
 for(let i=0;i<n;i++){
  const z=start+sign*i*run,Z=z+sign*run,y=top-(i+.5)*drop;
  d(x,y,Math.min(z,Z),X,y+.125,Math.max(z,Z),8)[8]=.23;
  d(x,y+.125,Math.min(z,Z),X,y+.175,Math.max(z,Z),13)[8]=.48;
 }
 const p=h.add(d.take(),'roof',l,bay,tag,frame);
 p.stock=true;p.surface=slateProfile(p,n,top-(n-.5)*drop,drop,sign);
 // The fitted prism also supplies the ceiling on the sloping ends of
 // the bedrooms. Only the weather face should show terracotta.
 p.surface.verge=41;
}

// Horizontal courses meet the main slope at z = peak + tile depth - y.
// Set the heel on a course boundary so the two 12:12 pitches meet on
// exact cell faces. Each band ends at a missing course after a blast.
function crossGable(h,x,bay){
 const {band,send}=h.loft(),d=h.at(x);
 const heel=6.2375,crown=heel+1.25,back=y=>peak+.175-y;
 for(const side of [-1,1]){
  function strip(y,setback,end){
   const v=crown-y,a=x+side*v,b=x+side*(v+.175);
   return [Math.min(a,b),setback,Math.max(a,b),end];
  }
  const valley=y=>strip(y,back(y),back(y)+.1625);
  const tiles=y=>strip(y,back(y)+.1625,4.25);
  const rake=y=>strip(y,4.25,4.3875);
  band(heel,crown,10,valley(heel),valley(crown),24,.021);
  band(heel,crown,10,tiles(heel),tiles(crown),13,.19);
  band(heel,crown,10,rake(heel),rake(crown),41,.52);
 }
 band(crown,crown+.125,1,[x-.175,back(crown),x+.175,4.3875],
  [x-.05,back(crown+.125),x+.05,4.3875],26,.38);
 send('roof',2,bay,'Dormer cross gable, copper valleys and white rakes');
 // The pediment fills only the space above the flat alcove ceiling.
 band(heel,crown,10,[x-1.25,3.9,x+1.25,4.125],[x,3.9,x,4.125],41,.29);
 send('wall',2,bay,'Painted dormer pediment');
 // Returned cornice, a recessed attic vent and stepped drip moulding.
 d(-1.25,6.1875,3.9,1.25,heel,4.25,41);
 d(-1.325,6.1625,4.1875,1.325,6.1875,4.3,41);
 for(const a of [-1.425,1.25]){
  d(a,6.1125,2.625,a+.175,heel,4.3875,41)[8]=.42;
  d(a,6.0875,4.125,a+.175,6.1125,4.325,41);
 }
 h.fit(d,'trim',2,bay,'Returned dormer cornice');
 d(-.35,6.3875,4.125,.35,6.8625,4.15,29)[8]=.06;
 for(const a of [-.4,.35])d(a,6.3875,4.125,a+.05,6.8625,4.2125,41);
 for(let j=0;j<5;j++){
  const y=6.4+j*.0875;
  d(-.35,y,4.15,.35,y+.05,4.2125,41);
 }
 d(-.45,6.325,4.125,.45,6.3875,4.25,41);
 d(-.425,6.8625,4.125,.425,6.925,4.225,41);
 h.fit(d,'trim',2,bay,'Louvred attic vent');
}

// Lift the end fascia on the same half-course centres as the roof.
// The last triangular piece spans the ridge instead of pinching off
// into two loose, unsupported tips.
function verge(h,frame,l,bay,x,X){
 const {band,send}=h.loft(frame),wing=frame!==h.f;
 const foot=wing?3.0375:4.0625,rise=wing?.0625:.125,n=wing?28:36;
 const top=foot+rise*n,lip=wing?.3125:.1875,span=n*.125;
 for(const side of [-1,1]){
  const edge=z=>[x,side<0?-z-lip:z,X,side<0?-z:z+lip];
  band(foot,top,n,edge(span),edge(0),41,.49);
 }
 const steps=wing?2:1;
 band(top,top+rise*steps,steps,[x,-lip,X,lip],[x,0,X,0],41,.49,top+lip*rise/.125);
 send('trim',l,bay,wing?'Carriage house rake':'Continuous gable rake');
}

function roofs(h,g){
 const {f,at,fit}=h,d=at();
 // Leave a genuine well all the way down to each dormer desk. The lower
 // apron continues under the window, while the high slope stops behind it.
 for(const sign of [-1,1]){
  const cuts=sign<0?[-7.125,stackL,stackR,7.125]:
   [-7.125,-5.5,-3,stackL,stackR,3,5.5,7.125];
  for(let j=1;j<cuts.length;j++){
   const x=cuts[j-1],X=cuts[j],bay=x<stackL?0:x<3?1:2;
   const hole=sign>0&&(x===-5.5||x===3),start=x===stackL?.5:0;
   // Match both intersecting sets of courses in each 45-degree valley.
   pitch(h,f,2,bay,x,X,sign*start,sign*(hole?2.5:eaves),peak-start,1,'Steep fitted Cape roof');
   if(hole)pitch(h,f,2,bay,x,X,4.125,eaves,peak-4.125,1,'Dormer apron');
  }
  pitch(h,g,1,0,wingSeat,11.625,0,sign*3.875,4.9375,.5,'Carriage house slate');
 }
 pitch(h,f,1,1,-1.975,1.975,4.5,6.25,3.775,.3,'Stoop canopy');
 for(const [a,b,bay] of [[-7.125,stackL,0],[stackR,7.125,1]]){
  d(a,peak+.1125,-.1,b,peak+.2125,.1,26);
  fit(d,'trim',2,bay,'Bedded ridge tiles');
 }
 d(wingSeat,5.0875,-.125,11.625,5.175,.125,26);
 fit(d,'trim',1,0,'Garage ridge',[],g);
 for(const [i,x] of dormers.entries())crossGable(h,x,i*2);
}

// Hand-split shakes have a thin end grain shadow, varied exposure and
// staggered joints. At the sides the wood shader supplies the fine grain
// and we group several shakes across a common backing course.
function shingles(d,l,r,b,t,seed,face=true){
 const n=Math.ceil((t-b)/.1875);
 for(let i=0;i<n;i++){
  const y=b+i*.1875,Y=Math.min(y+.1875,t);
  if(Y-y<.012)continue;
  let a=l,j=0;
  while(a<r-.01){
   const u=hash(seed,i,j),v=hash(i,j,seed+17);
   const w=face?.225+.1875*u:.6375+.5*u;
   const end=a+w>r-.1125?r:a+w;
   const edge=face&&end<r?.0125:0;
   const thickness=(i%2?.0375:.025)+(v>.72?.0125:0);
   d(a,y,0,end-edge,Y-.0125,thickness,v<.105?9:8)[8]=.46;
   a=end;j++;
  }
 }
}

function light(d,x,y,z,r=.125){
 d(x-r,y-.05,z-r,x+r,y,z+r,55);
 d(x-r+.025,y-.1375,z-r+.025,x+r-.025,y-.05,z+r-.025,18)[10]=4;
}

// A leaf hangs by two pintles on the casing. The upper blades have an
// open throat and a projecting lower lip. Below the check rail a raised
// field sits in a deep rebate. A hit can take either leaf off on its own.
function shutters(h,d,bay,l,frame,a,b,sill,top){
 const waist=(sill+top)/2-.025;
 for(const side of [-1,1]){
  const x=side<0?a-.475:b+.0875,X=x+.3875;
  const left=x+.05,right=X-.05;
  for(const u of [x,right])d(u,sill,.05,u+.05,top,.1375,35)[8]=.15;
  for(const y of [sill,waist-.0375,top-.075])
   d(left,y,.05,right,y+.075,.1375,35)[8]=.15;
  d(left,sill+.075,.0625,right,waist-.0375,.0875,35)[8]=.27;
  d(left+.025,sill+.1,.0875,right-.025,waist-.0625,.1125,35)[8]=.21;
  const y0=waist+.0375,span=top-.075-y0,n=Math.round(span/.1);
  for(let j=0;j<n;j++){
   const y=y0+(j+.5)*span/n;
   d(left,y-.0125,.0625,right,y+.0375,.1,35)[8]=.16;
   d(left,y-.0375,.1,right,y+.0125,.125,35)[8]=.16;
  }
  const pin=side<0?X:x-.025;
  for(const y of [sill+.1,top-.2])d(pin,y,.0625,pin+.025,y+.1,.1375,29);
  const dog=x+.1875;
  d(dog-.025,sill-.0625,0,dog+.025,sill-.0125,.175,29);
  d(dog-.025,sill-.0125,.1375,dog+.025,sill+.075,.175,29);
  d(dog-.05,sill+.05,.125,dog+.05,sill+.0875,.1375,29);
  h.fit(d,'trim',l,bay,'Essex green shutter, iron pintles and holdback',[],frame);
 }
}

function sash(h,d,bay,l,[a,b,sill,top,lift,shutter],frame=h.f){
 const name=l&&shutter?'Dormer sash':l?'Gable sash':'Double-hung sash';
 // Windows in the same room share a fabric. Keep the Venetian blind
 // at the sink and leave the workshop glass clear above the bench.
 let dressing='blinds';
 if(frame!==h.f)dressing='none';
 else if(shutter&&(l||a>0))dressing='roman';
 else if(l||bay===0||shutter)dressing='curtains';
 const finish={curtains:'gathered linen',roman:'Roman shade',blinds:'Venetian blinds',none:'clear lights'};
 doubleHungWindow(d,a,sill,b,top,0,1,{openRatio:lift,tilt:.32,dressing,
  fabricMat:l&&bay===2?46:39,headerMat:41,casingMat:41,sillMat:41});
 // Projecting drip mould, corner returns and a two-step sill with
 // its own shadow line, proud of the thickest cedar butts.
 d(a-.0875,top,.05,b+.0875,top+.05,.1375,41);
 d(a-.1,top+.05,.05,b+.1,top+.075,.1625,41);
 d(a-.075,sill-.0625,.05,b+.075,sill,.1375,41);
 d(a-.0875,sill-.025,.1375,b+.0875,sill,.175,41);
 for(const x of [a-.0625,b])d(x,sill,.05,x+.0625,top,.1125,41);
 d(a,sill,0,a+.05,top,.0625,41);d(b-.05,sill,0,b,top,.0625,41);
 h.fit(d,'sash',l,bay,name+' · '+finish[dressing],[],frame);
 if(shutter)shutters(h,d,bay,l,frame,a,b,sill,top);
}

// Coordinates of openings are in the elevation pen. Each wall is cut
// through the entire assembly, including the inside baseboard and lap.
function elevation(h,d,a,b,height,holes,bay,seed,face=false,l=0,frame=h.f){
 for(const [x,X,y,Y] of holes)d(x,y,-.4,X,Y,.2,1);
 const openings=d.take();
 d(a,0,-.225,b,height,-.05,49);
 d(a,0,-.05,b,height,0,8)[8]=.32;
 d(a,0,-.25,b,.1375,-.225,41);
 d(a,height-.1,-.2625,b,height,-.225,41);
 // Below the dormer apron this face is inside the storage eaves.
 const foot=l?1.3:.15;
 shingles(d,a+.1375,b-.1375,foot,height,seed,face);
 if(!l)d(a,0,0,b,foot,.0625,41);
 for(const x of [a,b-.1375])d(x,foot,0,x+.1375,height,.075,41);
 h.fit(d,'wall',l,bay,face?'Weathered cedar shakes and corner boards':'Cedar returns and painted skirting',openings,frame);
 for(const hole of holes)if(hole[2]>0)sash(h,d,bay,l,hole,frame);
}

function exterior(h,g){
 const {at,fit}=h,d=at();
 const win=(x,w,low,high,lift,shutters=false)=>[x-w/2,x+w/2,low,high,lift,shutters];
 const front=[win(-5.375,1.3,.8,2.4125,.6,true),win(-2.875,1.3,.8,2.4125,.45,true),
  [-1.225,1.225,0,2.6375],win(2.875,1.3,.8,2.4125,.72,true),win(5.375,1.3,.8,2.4125,.52,true)];
 elevation(h,at(0,floor,depth),-half,half,2.75,front,1,53,true);
 elevation(h,at(0,floor,-depth,2),-half,half,2.75,[
  win(-3.85,1.875,1.125,2.4375,.62),[-.9,.9,0,2.4],win(4.75,1.85,.85,2.4375,.36)],1,71);
 elevation(h,at(-half,floor,0,3),-4.15,4.15,2.75,[
  win(-2.55,1.425,.8625,2.4125,.68),win(2.55,1.425,.8625,2.4125,.4)],0,13);
 // The shared kitchen wall has no exterior shakes inside the garage.
 d(6.575,floor,-4.15,6.8,ceiling,4.15,49);
 d(6.55,floor,-4.15,6.575,.625,4.15,41);
 for(const z of [-4.15,3.5])d(6.8,floor,z,wingSeat,ceiling,z+.65,8);
 d(6.8,3,-3.5,wingSeat,ceiling,3.5,8);
 const passage=at();
 passage(6.5,floor,-2.575,6.95,2.9,-.825,1);
 fit(d,'wall',0,2,'Kitchen and garage party wall',passage.take());
 for(const z of [-2.575,-.925])d(6.525,floor,z,6.875,2.9,z+.1,41);
 d(6.525,2.9,-2.575,6.875,3,-.825,41);
 fit(d,'trim',0,2,'Cased mudroom opening');
 // Rim boards, rafter seats and cornice. Fit the rakes to the same
 // integer course boundaries as the roof over their heads.
 for(const side of [-1,1]){
  const u=at(0,0,side*depth,side>0?0:2);
  u(-half,upper,-.225,half,4.3125,0,49);
  u(-half,ceiling,0,half,3.725,.075,41);
  u(-half,ceiling,0,half,ceiling+.0625,.125,41);
  u(-half,3.625,.075,half,3.725,.15,41);
  u(-7.125,3.775,.075,7.125,3.9375,.375,41);
  u(-7.125,3.725,.075,7.125,3.775,.275,41);
  u(-7.125,3.725,.325,7.125,4,.375,41);
  u(-7.125,3.8375,.375,7.125,3.9375,.4875,36);
  u(-7.125,3.9375,.45,7.125,3.9875,.5125,41);
  for(const x of [-6.675,6.675]){
   u(x-.05,.3,.075,x+.05,3.725,.175,36)[8]=.085;
   for(const y of [.55,2.85])u(x-.0625,y,.175,x+.0625,y+.05,.1875,54);
   u(x-.0625,.225,.075,x+.0625,.3,.3875,36)[8]=.12;
  }
  fit(u,'trim',1,1,'Boxed eaves, zinc gutters and rain leaders');
 }
 for(const side of [-1,1]){
  const w=at(side*half,upper,0,side<0?3:1);
  const a=side<0?1.18:1.775;
  const window=win(0,1.625,a,2.575,.57);
  w(window[0],a,-.4,window[1],window[3],.2,1);
  const gap=w.take();
  // Keep the posts and window within one uninterrupted sheet. Only
  // the triangular margins need to follow the individual tile courses.
  function board(u,y,U,Y){w(u,y,-.225,U,Y,0,49)[8]=.035/.225;}
  board(-2.625,0,2.625,2.6875);
  for(let i=0;i<14;i++){
   const z=2.625+i*.125,y=peak-upper-z-.0625;
   board(z,0,z+.125,y);
   board(-z-.125,0,-z,y);
  }
  for(let i=0;i<20;i++){
   const width=2.5-i*.125,y=peak-upper-width-.0625;
   board(-width,y,width,y+.125);
  }
  for(let i=0;i<28;i++){
   const y=i*.1875,width=Math.min(4.375,peak-upper-y-.0625);
   // The wing's fitted slate butts against a flush face. Stopping the
   // boards on the stepped collision stock would show teeth at the join.
   w(-width,y,0,width,y+.175,side>0?.0625:i%2?.025:.05,8)[8]=.46;
   if(side>0)w(-width,y+.175,0,width,y+.1875,.0625,40)[8]=.25;
  }
  w(-4.375,-.25,0,4.375,0,.0625,41);
  fit(w,'wall',1,side<0?0:2,'Shingled end gable',gap);
  sash(h,w,side<0?0:2,1,window);
  const end=side<0?-7.125:6.9375;
  verge(h,h.f,2,side<0?0:2,end,end+.1875);
 }
 // Shallow storage eaves follow the roof. The two front gaps continue
 // straight from the rooms to the sills, rather than ending at a wall.
 d(-6.575,upper,-3.275,6.575,5.5625,-3.125,49);
 d(-6.575,upper,-3.125,6.575,upper+.1375,-3.1,41);
 fit(d,'wall',1,1,'Rear eaves storage knee wall');
 for(const [x,X,bay] of [[-6.575,-5.5,0],[-3,3,1],[5.5,6.575,2]]){
  d(x,upper,3.125,X,5.5625,3.275,49);
  d(x,upper,3.1,X,upper+.1375,3.125,41);
  fit(d,'wall',1,bay,'Front eaves storage knee wall');
 }
 for(const [i,x] of dormers.entries()){
  for(const side of [-1,1]){
   const cheek=at(x+side*1.25,upper,3.2,side<0?3:1);
   cheek(-.7,0,-.175,.7,collar-upper,0,49);
   cheek(-.7,0,-.2,.7,.1375,-.175,41);
   // Step each lap back into the pitch. Clipping at the already fitted
   // tiles leaves a cedar return above the valley, never in the room.
   for(let j=0;j<6;j++){
    const y=1.55+j*.1875,z=peak-upper-y-3.2;
    cheek(side<0?z:-.7,y,0,side<0?.7:-z,y+.175,j%2?.025:.0375,8)[8]=.46;
   }
   fit(cheek,'wall',1,i*2,'Dormer cheek with cedar laps');
  }
  elevation(h,at(x,upper,4.125),-1.25,1.25,2.6875,[win(0,1.275,1.35,2.6,i?.58:.72,true)],i*2,341+i,true,1);
 }
 // The east end of the wing looks down the private drive.
 elevation(h,at(9.05,.175,3.5),-2.25,2.25,2.675,[[-1.6375,1.6375,0,2.575]],0,91,true,0,g);
 elevation(h,at(9.05,.175,-3.5,2),-2.25,2.25,2.675,[],0,99,false,0,g);
 elevation(h,at(11.3,.175,0,1),-3.275,3.275,2.675,[
  win(-1.5,1.15,1.125,2.3125,.78),win(1.5,1.15,1.125,2.3125,.84)],0,109,false,0,g);
}

function lantern(d,x,y,z){
 d(x-.075,y+.05,z-.05,x+.075,y+.375,z+.1,29);
 d(x-.1125,y,z+.075,x+.1125,y+.05,z+.3,29);
 d(x-.0875,y+.05,z+.1,x+.0875,y+.35,z+.275,18)[10]=4;
 for(const u of [x-.1,x+.075])d(u,y+.05,z+.275,u+.025,y+.35,z+.3,29);
 d(x-.1375,y+.35,z+.05,x+.1375,y+.4,z+.325,29);
 d(x-.0875,y+.4,z+.1,x+.0875,y+.45,z+.275,29);
 d(x-.025,y+.45,z+.1625,x+.025,y+.525,z+.2125,55);
}

// The map can operate the leaf through frame.frontDoor.setOpen(solver,
// open). Rotate the surviving stock in integer cells, not a fresh copy
// of the unbroken door. Solver.edit updates collision and the next draw
// together. A fallen leaf cannot be rehung by toggling the handle.
function hinge(leaf,x,z){
 let opened=true;
 return {
  leaf,
  get open(){return opened;},
  setOpen(solver,open){
   if(leaf.loose||!leaf.count||solver.nodes[leaf.id]!==leaf)return false;
   if(opened===open)return true;
   const turned=leaf.peek().map(a=>{
    const b=a.slice();
    if(open){
     b[0]=x+a[2]-z;b[3]=x+a[5]-z;b[2]=z+x-a[3];b[5]=z+x-a[0];
    }else{
     b[0]=x+z-a[5];b[3]=x+z-a[2];b[2]=z+a[0]-x;b[5]=z+a[3]-x;
    }
    return b;
   });
   const nearby=new Set(),bounds=dims(turned);
   solver.field.gather(x*S,floor+1.175,z*S,1.7,nearby);
   for(const p of nearby)if(p!==leaf&&meets(p.bounds,bounds)){
    for(const a of p.peek())if(meets(a,bounds)&&turned.some(b=>meets(a,b)))return false;
   }
   for(const b of solver.moves.bodies.values())
    if(distance2(bounds,b.x/S,b.y/S,b.z/S)<(b.radius/S)**2)return false;
   solver.edit(leaf,turned);opened=open;
   return true;
  }
 };
}

function entry(h){
 const {at,fit}=h,d=at(0,floor,depth);
 // The paneled leaf is swung out onto the stoop. Even the inside knob
 // clears a 1.4 m path. The sill and both floors meet without a lip.
 for(const x of [-1.225,-.875,.775,1.125])d(x,0,-.225,x+.1,2.3625,.0875,41);
 for(const x of [-1.125,.875]){
  d(x,0,-.2,x+.25,.4375,.0375,41);
  d(x,.4375,-.0875,x+.25,2.3625,-.0625,10);
  for(let j=1;j<5;j++)d(x,.425+j*.3875,-.0625,x+.25,.4625+j*.3875,.0125,41);
 }
 d(-1.225,2.3625,-.225,1.225,2.4375,.0875,41);
 d(-1.225,2.4375,-.0875,1.225,2.6375,-.0625,10);
 for(let j=-4;j<=4;j++)d(j*.3-.025,2.4375,-.0625,j*.3+.025,2.6375,.025,41);
 d(-1.35,2.6375,.05,1.35,2.725,.15,41);
 for(const k of [-1,1]){
  const x=k*1.275;
  d(x-.05,0,.05,x+.05,2.6375,.125,41);
  const lamp=at(0,floor,depth);
  lantern(lamp,k*1.4875,1.5,.05);
  fit(lamp,'fixture',0,1,'Bronze entry lantern');
 }
 for(const y of [.2375,1.1,2.025])d(.75,y,.0375,.8,y+.15,.0875,55);
 fit(d,'sash',0,1,'Front entry, brass hinges, glazed sidelights and divided transom');
 d(.775,.025,.0875,.85,2.35,1.625,35)[8]=.25;
 for(const x of [.75,.85])for(const z of [.1875,.9125])
  for(const [low,high] of [[.15,.8625],[1.0375,1.725],[1.85,2.225]]){
   d(x,low,z,x+.025,high,z+.6,35)[8]=.13;
   const u=x===.75?.7375:.875;
   d(u,low+.05,z+.05,u+.0125,high-.05,z+.55,33)[8]=.24;
  }
 d(.7375,.85,1.4875,.775,1.1125,1.575,55);
 d(.675,.9625,1.5,.7375,1.0125,1.55,55);
 d(.625,.9375,1.475,.675,1.0375,1.575,55);
 d(.85,.9375,1.475,.9375,1.0375,1.575,55);
 const leaf=fit(d,'wall',0,1,'Six-panel front door and brass knob');
 h.f.frontDoor=hinge(leaf,cell(h.f.x+.775),cell(h.f.z+depth+.0875));
 d(-1.875,-.35,0,1.875,-.075,1.625,7);
 d(-1.9125,-.075,0,1.9125,0,1.625,20);
 d(-1.325,-.35,1.625,1.325,-.2375,1.975,7);
 d(-1.375,-.2375,1.625,1.375,-.175,1.975,28);
 d(-.6375,0,.15,.5375,.025,.79,48);
 fit(d,'stair',0,1,'Brick stoop with bluestone nosings');
 for(const sign of [-1,1]){
  const x=sign*1.65,z=1.3625;
  const column=(r,y,Y,m=41)=>d(x-r,y,z-r,x+r,Y,z+r,m);
  column(.2125,0,.125,28);column(.175,.125,.6875);
  column(.1875,.6875,.75);column(.1375,.75,.825);
  column(.1,.825,2.5625);column(.1375,2.5625,2.65);
  column(.2,2.65,2.725);
  d(x-.0625,.1375,.075,x+.0625,.2125,z,41);
  d(x-.075,.8875,.075,x+.075,.9625,z,41);
  for(let j=0;j<7;j++){
   const v=.1625+j*.15;
   d(x-.025,.2125,v,x+.025,.8875,v+.05,41);
   d(x-.0375,.275,v-.0125,x+.0375,.3625,v+.0625,41);
  }
 }
 d(-1.875,2.725,.075,1.875,2.825,1.775,41);
 d(-1.975,2.825,.075,1.975,2.8875,1.875,41);
 d(-1.975,2.8875,1.775,1.975,2.95,1.875,36);
 d(-1.65,2.3375,1.4625,-1.25,2.6,1.5,35);
 letters(d,'5',-1.45,2.375,1.5,.025,41,1,.0125);
 light(d,0,2.725,.875,.1625);
 fit(d,'trim',1,1,'Turned porch rails, boxed columns and house number');
 const rear=at(0,floor,-depth,2);
 for(const x of [-.9,.8])rear(x,0,-.225,x+.1,2.4,.075,41);
 rear(-.8,2.325,-.225,.8,2.4,.075,41);
 rear(-1.225,-.35,0,1.225,-.0625,1.175,7);
 rear(-1.275,-.0625,0,1.275,0,1.175,28);
 rear(-1.15,-.35,1.175,1.15,-.175,1.525,20);
 for(const x of [-.8625,.8]){
  rear(x,0,.075,x+.0625,.4375,.875,41);
  rear(x,.4375,.075,x+.0625,2.325,.875,10);
  for(let i=1;i<=5;i++)rear(x-.0125,.3875+i*.375,.075,x+.075,.45+i*.375,.875,41);
  for(const z of [.075,.425,.8125])rear(x-.0125,.4375,z,x+.075,2.325,z+.0625,41);
 }
 fit(rear,'sash',0,1,'Open French doors and garden steps');
}

function hearth(h){
 const {at,fit}=h,d=at(stackR,floor,0,3);
 // The firebox, chimney breast and shaft share a centreline. The
 // hearth is laid around a deep graphite fireback and a real log grate.
 d(-1.2375,0,0,1.2375,.125,1.1125,20);
 d(-1.15,.125,0,1.15,.2,1,7);
 for(const x of [-1.05,.65])d(x,.2,0,x+.4,1,.7,7);
 d(-.65,.2,0,.65,1,.2,19);
 d(-1.05,1,0,1.05,1.225,.7,7);
 d(-1.1125,1.225,0,1.1125,1.3,.775,41);
 d(-1.2,1.3,0,1.2,1.3875,.8625,40);
 d(-.925,1.3875,0,.925,1.5625,.65,7);
 d(-.75,1.5625,0,.75,1.7125,.6375,7);
 d(-.5,1.7125,0,.5,2.75,.7,7);
 for(const x of [-.5,.375])d(x,.2,.225,x+.125,.3375,.6875,29);
 for(const z of [.2625,.4625])d(-.6,.3375,z,.6,.475,z+.15,15);
 for(let i=-3;i<=3;i++)d(i*.1625-.025,.2,.7,i*.1625+.025,.5875,.75,29);
 d(-.6,.5875,.6875,.6,.6375,.7625,29);
 // A brass carriage clock on the broad mantel, flanked by candle sticks.
 d(-.2375,1.3875,.65,.2375,1.4375,.8375,40);
 d(-.2,1.4375,.65,.2,1.825,.8,40);
 d(-.15,1.475,.8,.15,1.775,.8125,55);
 d(-.125,1.5,.8125,.125,1.75,.825,39);
 d(-.0125,1.6125,.825,.0125,1.725,.8375,29);
 d(0,1.6125,.825,.0875,1.6375,.8375,29);
 for(const x of [-.8,.8]){
  d(x-.075,1.3875,.65,x+.075,1.425,.8,55);
  d(x-.025,1.425,.7,x+.025,1.5625,.75,55);
  d(x-.0375,1.5625,.6875,x+.0375,1.78,.7625,39);
 }
 fit(d,'wall',0,0,'Brick fireplace, firedogs, walnut mantel and carriage clock');
 const shaft=at();
 shaft(stackL,ceiling,-.5,stackR,6.35,.5,7)[8]=.48;
 fit(shaft,'wall',1,0,'Exposed brick flue');
 shaft(stackL,6.35,-.5,stackR,9.625,.5,7)[8]=.48;
 shaft(stackL-.05,9.625,-.55,stackR+.05,9.725,.55,26);
 shaft(stackL-.1,9.725,-.6,stackR+.1,9.85,.6,7);
 shaft(stackL-.125,9.85,-.625,stackR+.125,9.9375,.625,28);
 for(const z of [-.275,.275]){
  const x=(stackL+stackR)/2;
  shaft(x-.1625,9.9375,z-.1625,x+.1625,10.175,z+.1625,13)[8]=.35;
  shaft(x-.2,10.175,z-.2,x+.2,10.25,z+.2,26);
  shaft(x-.125,10.25,z-.125,x+.125,10.2625,z+.125,19);
 }
 fit(shaft,'wall',2,0,'Corbelled red-brick chimney and twin clay pots');
}

// A built-in on the kitchen side of the stair. Its back is recessed
// between stringers so a shot through the case opens into the cavity.
function stormShelf(h){
 const d=h.at(east,floor,-.6375,1);
 d(-.575,.15,-.4,.575,1.65,-.3625,40);
 for(const u of [-.575,.5125])d(u,.15,-.3625,u+.0625,1.65,.025,41);
 for(const y of [.15,.6,1.05,1.5875])d(-.5125,y,-.3625,.5125,y+.0625,.0375,9);
 h.fit(d,'trim',0,1,'Recessed under-stair shelves');
 // Two canvas storage boxes, rolled blankets and a first-aid tin.
 for(const x of [-.475,.025]){
  d(x,.2125,-.3375,x+.45,.525,-.0375,46)[8]=.085;
  d(x-.0125,.525,-.35,x+.4625,.5625,-.025,39);
  d(x+.1375,.3875,-.0375,x+.3125,.4375,-.0125,55)[8]=.08;
 }
 for(let i=0;i<3;i++){
  const y=.6625+i*.1125,x=-.475+i*.025;
  d(x,y,-.3375,x+.425,y+.1125,-.0375,i===1?60:39)[10]=7;
 }
 d(.075,.6625,-.325,.4625,.95,-.0625,32)[8]=.035;
 d(.0625,.95,-.3375,.475,.9875,-.05,34)[8]=.12;
 d(.2375,.7,-.0625,.3,.9125,-.05,41);
 d(.1625,.775,-.0625,.375,.8375,-.05,41);
 h.fit(d,'furniture',0,1,'Blankets, canvas boxes and first-aid tin');
 // A portable shortwave receiver with a slotted grille, an amber
 // tuning scale, two knurled knobs and a folding handle.
 d(-.4125,1.1125,-.3,.2625,1.4375,-.075,40)[8]=.15;
 d(-.3875,1.1375,-.075,.2375,1.4125,-.05,29)[8]=.05;
 for(let i=0;i<7;i++){
  const x=-.3625+.05*i;
  d(x,1.1625,-.05,x+.025,1.3875,-.025,9);
 }
 d(.0125,1.3125,-.05,.2125,1.3875,-.0375,23);
 d(.075,1.3125,-.0375,.0875,1.3875,-.025,32);
 for(const x of [.025,.1375])d(x,1.1875,-.05,x+.0625,1.25,0,55)[8]=.09;
 for(const x of [-.3125,.1375])d(x,1.4375,-.2,x+.025,1.5125,-.1625,29)[8]=.08;
 d(-.3125,1.5125,-.2,.1625,1.5375,-.1625,29)[8]=.08;
 h.fit(d,'furniture',0,1,'Walnut shortwave receiver');
}

function stairHall(h){
 const {at,fit}=h,d=at(0,floor);
 // A rebated walnut cap over a narrow oak fillet. Both follow the
 // nosings, with five breakable courses per tread and a straight finish
 // between cuts. The wider cap meets the landing newel at its side.
 const {band,send}=h.loft(),heel=floor+1.025;
 const railHeight=z=>heel-floor+(toe-.125-z)*rise/going;
 function rail(width,z,Z,mat){
  const edge=v=>[east-.05-width,v+z,east-.05+width,v+Z];
  band(heel,heel+15*rise,75,edge(toe),edge(head),mat,1);
 }
 rail(.0375,-.125,-.05,9);
 rail(.05,-.05,.0375,40);
 send('trim',0,1,'Raked walnut handrail and oak fillet');
 // The deck edge is the sixteenth riser. Leave the volume under the
 // treads hollow, with a real opening through the kitchen-side panel.
 const recess=at(east,floor,-.6375,1);
 recess(-.575,.15,-.4,.575,1.65,.025,1);
 d(west+.1,0,head,east-.1,2.75,head+.075,41);
 for(let i=0;i<15;i++){
  const z=toe-(i+1)*going,y=rise*(i+1);
  for(const x of [west,east-.1])d(x,0,z,x+.1,y-.05,z+going,41)[8]=.31;
  d(west+.1,y-rise,z+going-.05,east-.1,y-.05,z+going,41);
  d(west,y-.05,z,east,y,z+going,9);
  for(const v of [z+.05,z+.1875]){
   // Fit the head of each spindle into the underside of the fillet.
   const top=Math.max(heel-floor,railHeight(v))+.0375;
   d(east-.0625,y,v,east-.025,top,v+.0375,41);
   d(east-.075,y+.0875,v-.0125,east-.0125,y+.2,v+.05,41);
  }
 }
 const post=(x,b,z)=>{
  d(x-.075,b,z-.075,x+.075,b+.975,z+.075,41);
  d(x-.1,b+.975,z-.1,x+.1,b+1.05,z+.1,9);
  d(x-.0625,b+1.05,z-.0625,x+.0625,b+1.125,z+.0625,40);
 };
 post(east-.05,0,toe+.075);
 fit(d,'stair',0,1,'Oak stair · 16 rises and painted spindles',recess.take());
 stormShelf(h);
 d(-1.425,0,head,west,2.75,toe,49);
 d(-1.475,0,head,-1.425,.1375,toe,41);
 d(-1.475,2.6375,head,-1.425,2.75,toe,41);
 d(west,2.75,toe,east,3,toe+.075,41);
 fit(d,'wall',0,1,'Stair cheek and return');
 // The west bedroom wall protects that side up to the top riser.
 const x=east+.075;
 post(x,3,head-.0375);
 d(east-.1,heel-floor+15*rise,head-.125,east,3.875,head+.05,40);
 d(x-.05,3.8875,head+.0375,x+.05,3.9625,-1.025,40);
 for(let j=0;j<3;j++){
  const z=head+.1+j*.1375;
  d(x-.025,3,z,x+.025,3.8875,z+.05,41);
 }
 fit(d,'trim',1,1,'Landing newel and return');
 d(west,3,toe,east,3.0875,toe+.0875,9);
 d(west,3.8875,toe,east,3.9625,toe+.0875,40);
 for(let i=0;i<10;i++)d(west+.0625+i*.175,3.0875,toe+.0125,west+.1125+i*.175,3.8875,toe+.0625,41);
 fit(d,'trim',1,1,'Stair guard');
 // The bedroom doors face one another across the full north landing.
 // The bathroom has its own entrance, outside both sleeping rooms.
 const t=at(0,upper);
 // Close the partitions at the underside of the rafters. A taller
 // rectangular partition would leave a fin *above* the cut roof.
 function divider(x,z){
  t(x,0,Math.max(z,-2.625),x+.175,collar-upper,2.625,49);
  for(let i=0;i<4;i++){
   const a=2.625+i/8,y=peak-upper-a-.0625;
   t(x,0,a,x+.175,y,a+.125,49);
   if(z< -2.625)t(x,0,-a-.125,x+.175,y,-a,49);
  }
 }
 for(const x of [-1.425,2.775]){
  // Cut through the skirting on both faces. The full 1.5 m opening
  // sits on the landing, clear of the last riser and its newel.
  t(x-.05,0,-3,x+.225,2.175,head,1);
  const gap=t.take();
  for(const z of [-3.075,head])t(x-.0375,0,z,x+.2125,2.175,z+.075,41);
  t(x-.0375,2.175,-3.075,x+.2125,2.275,head+.075,41);
  divider(x,-3.125);
  t(x-.025,0,-3.125,x+.2,.1375,3.125,41);
  fit(t,'wall',1,x<0?0:2,'Bedroom partition and wide casing',gap);
 }
 divider(east,-1.0875);
 t(.725,0,-1.0875,.9875,2.675,-.925,49);
 t(2.55,0,-1.0875,2.775,2.675,-.925,49);
 t(.9875,2.325,-1.0875,2.55,2.675,-.925,49);
 for(const x of [.9125,2.55])t(x,0,-1.125,x+.075,2.325,-.8875,41);
 t(.9125,2.325,-1.125,2.625,2.425,-.8875,41);
 fit(t,'wall',1,1,'Bathroom partition and cased entrance');
 // Three small harbour prints climb with the flight, above the rail.
 // The paired wall lights are visible from the entrance and the landing.
 for(const [i,z] of [1.875,.15,-.8625].entries()){
  const y=railHeight(z)+.55,p=at(west,floor+y,z,1);
  p(-.3375,-.2375,0,.3375,.2375,.05,40);
  p(-.3125,-.2125,.05,.3125,.2125,.0625,39);
  p(-.25,-.15,.0625,.25,-.025,.075,35);
  p(-.25,-.025,.0625,.25,.15,.075,i===1?63:33);
  const u=i===2?.025:-.075;
  p(u-.125,-.0625,.075,u+.125,-.0125,.0875,29);
  p(u,-.0125,.075,u+.0125,.125,.0875,40);
  p(u+.0125,0,.075,u+.0875,.0875,.0875,41);
  p(u-.075,.0125,.075,u,.0625,.0875,i===1?41:38);
  fit(p,'trim',i?1:0,1,'Walnut-framed harbour print');
 }
 for(const x of [-.975,.275]){
  const p=at(x,upper,-3.125);
  p(-.075,1.175,0,.075,1.475,.0375,55);
  p(-.025,1.225,.0375,.025,1.2625,.2125,55);
  p(-.0625,1.2625,.125,.0625,1.325,.25,55);
  p(-.1125,1.325,.075,.1125,1.55,.3,18)[10]=4;
  p(-.125,1.55,.0625,.125,1.575,.3125,55);
  fit(p,'fixture',1,1,'Opal landing sconce');
 }
 for(const [x,z] of [[0,3.525],[0,-3.1],[-4.175,-2.525],[-4.175,2.525],[3.85,-3.225]]){
  light(d,x,2.75,z,.175);
  fit(d,'fixture',1,x< -1.5?0:x>1.5?2:1,'Opal flush mount');
 }
}


// Keep the parked door overhead, with one glazed section still in the
// guides. Its weatherstrip leaves 2.25 m clear from the driveway.
function garage(h,g){
 const {at,fit}=h,d=at(9.05,.175);
 const send=(kind,tag,l=0)=>fit(d,kind,l,0,tag,[],g);
 for(const k of [-1,1]){
  const z=k*3.5;
  d(-2.25,2.675,z-.075,2.25,2.8375,z+.075,41);
  d(-2.25,2.725,Math.min(z,k*3.875),2.575,2.825,Math.max(z,k*3.875),41);
  d(-2.25,2.75,3.875*k-.0625,2.575,2.875,3.875*k+.0625,36)[8]=.083;
 }
 // East end, beneath a 6:12 roof. The two garage sashes face the lawn.
 d(2.25,2.675,-3.5,2.325,2.825,3.5,41);
 for(let j=0;j<28;j++){
  const w=3.5-j*.125,b=4.9375-w*.5+.03125-.175;
  d(2.025,j?b-.0625:2.825,-w,2.25,b,w,8)[8]=.21;
 }
 for(let j=0;j<10;j++){
  const y=2.825+j*.1875,w=Math.min(3.5,2*(4.9375-.175-y-.175));
  d(2.25,y,-w,2.25+(j%2?.025:.05),y+.175,w,8)[8]=.46;
 }
 d(2.25,3.225,-.4625,2.3125,4.025,.4625,41);
 d(2.3125,3.3125,-.375,2.35,3.9375,.375,35);
 for(let i=0;i<6;i++)d(2.35,3.3375+i*.1,-.375,2.4,3.375+i*.1,.375,41);
 send('wall','Carriage gable and attic vent',1);
 verge(h,g,1,0,2.3875,2.575);
 for(const x of [-1.7375,1.6375])d(x,0,3.55,x+.1,2.575,3.625,41);
 d(-1.8125,2.575,3.55,1.8125,2.6875,3.65,41);
 send('trim','Painted garage surround');
 d(-1.6375,2.25,3.325,1.6375,2.3125,3.425,37);
 d(-1.6375,2.3125,3.325,1.6375,2.3625,3.4625,41);
 d(-1.6375,2.5125,3.325,1.6375,2.575,3.4625,41);
 for(let i=0;i<6;i++){
  const x=-1.6375+i*.55;
  d(x,2.3625,3.325,x+.0375,2.5125,3.4625,41);
  d(x+.0375,2.3625,3.3625,x+.5125,2.5125,3.3875,47);
 }
 d(1.625,2.3625,3.325,1.6375,2.5125,3.4625,41);
 for(const x of [-1.675,1.625]){
  d(x,2.5,.475,x+.05,2.575,3.325,11);
  for(const z of [.5,2.625])d(x,2.575,z,x+.05,2.675,z+.05,11);
 }
 for(let i=0;i<4;i++){
  const a=1.075+i*.5625;
  d(-1.625,2.5375,a,1.625,2.6125,a+.55,41);
 }
 d(-.1625,2.375,.3875,.1625,2.675,.825,11);
 d(-.05,2.4875,.825,.05,2.5375,3.325,54);
 send('sash','Raised sectional door and tracks');
 for(const x of [-1.95,1.95]){
  lantern(d,x,1.55,3.55);
  send('fixture','Carriage light');
 }
 // Step down from the kitchen to a flat landing beside the open bay.
 d(-2.25,0,-2.6875,-1.55,.325,-.7125,5);
 d(-1.55,0,-2.6875,-1.2,.1625,-.7125,21);
 send('stair','Kitchen to garage steps');
 d(-.95,1.05,-3.275,.95,2.175,-3.2125,8);
 d(-.9125,1.9625,-3.2125,.9125,2.025,-3.1375,29);
 for(let i=0;i<6;i++){
  const x=-.7875+i*.2625,y=1.2625+(i%3)*.125;
  d(x,y,-3.1375,x+.05,2,-3.0875,54);
  d(x-.0125,y-.125,-3.15,x+.0625,y,-3.075,i%2?32:35);
 }
 send('trim','Wall-mounted tool rack and hanging tools');
 for(const x of [-.95,.8375])for(const z of [-3.1625,-2.65])d(x,0,z,x+.0875,.8375,z+.0875,11);
 d(-1,.8375,-3.225,1,.925,-2.5125,9);
 d(.375,.925,-3.0875,.8875,1.2,-2.7,32);
 d(.35,1.2,-3.1125,.9125,1.25,-2.675,29);
 d(.4625,1.25,-2.95,.8125,1.3125,-2.85,11);
 for(let i=0;i<3;i++){
  const x=-.8+.325*i;
  cylinder(d,x,.925,-2.8625,.125,.2375,i===1?33:41,6);
  cylinder(d,x,1.1625,-2.8625,.1375,.0375,54,6);
 }
 send('furniture','Maple workbench, paint tins and tool chest');
 for(const x of [-1.15,1.15]){
  d(x-.0875,2.6125,-2,x+.0875,2.675,-.3,54);
  d(x-.0625,2.575,-1.975,x+.0625,2.6125,-.325,50);
  send('fixture','Garage strip light',1);
 }
 // Meet the circular footway in short chords, leaving the public walk
 // completely level. Datum is the 17.625 m outside radius of the bend.
 for(let i=0;i<14;i++){
  const x=6.95+.3*i,end=24-Math.sqrt(17.625**2-(x+.15)**2);
  d(x-9.05,-.025,3.5,x-8.75,0,end,i===0||i===13?20:4);
 }
 send('slab','Granite-edged driveway apron');
}

function border(d,x,z,w,l,field,hem,stripe=39){
 let a=x-w/2,b=x+w/2,c=z-l/2,e=z+l/2;
 for(const [size,mat] of [[.075,hem],[.0375,stripe],[.0875,hem]]){
  d(a,0,c,b,.025,c+size,mat);d(a,0,e-size,b,.025,e,mat);
  d(a,0,c+size,a+size,.025,e-size,mat);d(b-size,0,c+size,b,.025,e-size,mat);
  a+=size;b-=size;c+=size;e-=size;
 }
 d(a,0,c,b,.025,e,field);
}

function chest(d,w,y,rows){
 const r=w/2;
 d(-r+.0375,0,.025,r-.0375,.1,.4625,40);
 d(-r,.1,0,r,y,.5,8);
 for(let j=0;j<rows;j++){
  const a=.1+j*(y-.1)/rows,b=.1+(j+1)*(y-.1)/rows;
  d(-r+.025,a+.0125,.5,r-.025,b-.0125,.5375,9);
  d(-.075,(a+b)/2-.025,.5375,.075,(a+b)/2+.025,.5875,55);
 }
 d(-r-.025,y,-.0125,r+.025,y+.0625,.575,40);
}

function chair(d,x,z,k){
 for(const a of [x-.2125,x+.1625])for(const b of [z-.2125,z+.1625])
  d(a,0,b,a+.05,.425,b+.05,40);
 d(x-.2375,.425,z-.2375,x+.2375,.5,z+.2375,9);
 d(x-.1875,.5,z-.175,x+.1875,.5375,z+.175,46);
 const v=z+k*.2125;
 for(let j=-2;j<=2;j++){
  const u=x+j*.1;
  d(u-.01875,.5,v-.025,u+.01875,.9125,v+.025,40);
 }
 d(x-.2375,.9125,v-.0375,x+.2375,.9875,v+.0375,9);
}

function flowers(d,x,y,z){
 d(x-.1,y,z-.1,x+.1,y+.175,z+.1,33)[8]=.11;
 d(x-.0625,y+.175,z-.0625,x+.0625,y+.25,z+.0625,33)[8]=.12;
 for(let i=-1;i<=1;i++){
  const u=x+i*.05,h=y+(i?.375:.475);
  d(u-.0125,y+.25,z-.0125,u+.0125,h,z+.0125,59);
  d(u-.05,h,z-.05,u+.05,h+.0625,z+.05,i?39:38);
  d(u-.025,h+.0625,z-.025,u+.025,h+.0875,z+.025,23);
 }
}

function living(h){
 const {at,fit}=h,d=at(0,floor);
 border(d,-3.75,0,2.425,3.85,48,60);
 fit(d,'furniture',0,0,'Sage and oatmeal rug');
 // The long settee faces the fire. A low plinth, welted cushions and
 // contrasting bolsters leave shadow lines between the upholstered parts.
 const sofa=at(-5.7375,floor,0,1);
 for(const x of [-1.3375,1.2375])for(const z of [.1,.8375])sofa(x,0,z,x+.1,.15,z+.1,40);
 sofa(-1.4375,.15,.025,1.4375,.3125,.975,46);
 sofa(-1.3375,.3125,0,1.3375,.925,.2,46);
 for(let i=0;i<3;i++){
  const x=-1.25+i*.8375;
  sofa(x,.3125,.2,x+.8125,.5,.9875,39);
  sofa(x,.5,.15,x+.8125,1,.3375,39);
  sofa(x,.45,.9875,x+.8125,.475,1,46);
 }
 for(const x of [-1.4625,1.25]){
  sofa(x,.3,.125,x+.2125,.7125,.975,39);
  sofa(x-.025,.7125,.0875,x+.2375,.7875,.9875,46);
 }
 for(const x of [-1.2125,.825])sofa(x,.5,.3375,x+.3875,.8875,.5375,60);
 fit(sofa,'furniture',0,0,'Three-seat linen sofa and bottle green cushions');
 // Stretchers and two oak shelves underneath the open book and tea tray.
 for(const x of [-4.0375,-3.525])for(const z of [-.725,.6375])d(x,.025,z,x+.0875,.425,z+.0875,40);
 d(-4.0375,.1625,-.725,-3.4375,.2125,.725,8);
 d(-4.1375,.425,-.8125,-3.3375,.4875,.8125,9);
 d(-3.9875,.4875,-.5875,-3.575,.5125,-.25,33);
 for(const x of [-3.975,-3.775])d(x,.5125,-.575,x+.1875,.5375,-.2625,57);
 d(-3.7875,.5125,-.5375,-3.775,.5375,-.1875,38);
 d(-4.0125,.4875,.1875,-3.5125,.525,.675,40);
 cylinder(d,-3.7625,.525,.4,.1125,.025,34,6);
 cylinder(d,-3.7625,.55,.4,.075,.1125,34,6);
 cylinder(d,-3.7625,.6625,.4,.0625,.0125,40,6);
 d(-3.7,.575,.375,-3.6375,.65,.425,34);
 fit(d,'furniture',0,0,'Oak coffee table, open book and teacup');
 const t=at(-5.3125,floor,1.8625);
 chest(t,.7125,.575,2);readingLamp(t,0,.6375,.2625,3,0);
 fit(t,'furniture',0,0,'Lamp table');
 const b=at(-2.625,floor,-4.1125);
 b(-.95,0,0,.95,2.325,.05,40);
 for(const x of [-.95,.875])b(x,0,.05,x+.075,2.325,.375,8);
 b(-1,2.325,-.0125,1,2.4,.425,9);
 for(let j=0;j<6;j++){
  const y=.075+j*.375;
  b(-.875,y,.05,.875,y+.05,.3875,9);
  for(let i=0;i<10;i++){
   const x=-.825+.1375*i+(j%2)*.2125;
   const height=.2+.0375*((i*7+j*5)%4);
   if(i>6&&j===3)continue;
   b(x,y+.05,.0875,x+.125,y+height+.05,.325,[33,40,35,46,38,39,8][(i+3*j)%7]);
   if((i+j)%3===0)b(x+.0125,y+.1,.325,x+.1125,y+.125,.3375,55);
  }
 }
 fit(b,'furniture',0,0,'Built-in shelf of clothbound books');
 // A low cedar chest and folded blankets under the front windows.
 d(-4.975,0,3.45,-3.175,.1125,3.975,40);
 d(-5.025,.1125,3.425,-3.125,.425,4,8);
 d(-5.075,.425,3.4,-3.075,.5,4.025,9);
 for(let i=0;i<3;i++)d(-4.8375,.5+i*.075,3.475,-4.15,.575+i*.075,3.925,i===1?60:39);
 flowers(d,-3.45,.5,3.7125);
 fit(d,'furniture',0,0,'Cedar blanket chest');
}

// A rail-and-stile door. The recessed field is the exposed cabinet
// finish, so a chipped panel still has the proper box directly behind it.
function shaker(d,x,X,y,Y,z,right,upper=false){
 const u=right?x+.05:X-.05,b=upper?y+.1:Y-.25;
 for(const a of [x,X-.075])d(a,y,z,a+.075,Y,z+.0375,41);
 for(const h of [y,Y-.075])d(x+.075,h,z,X-.075,h+.075,z+.0375,41);
 d(u-.0125,b,z+.0375,u+.0125,b+.15,z+.0875,55)[8]=.15;
}

function kitchen(h){
 const {at,fit}=h,d=at(3.85,floor,-4.1125);
 const send=tag=>fit(d,'furniture',0,2,tag);
 // Window centred on the porcelain apron. Run the stone around the
 // basin and fit both taps and the spout behind it, clear of the stool.
 d(-1.5125,0,.0375,1.5125,.1125,.525,40);
 d(-1.5375,.1125,0,1.5375,.7125,.5875,41)[8]=.12;
 for(const x of [-1.5375,.475])d(x,.7125,0,x+1.0625,.9,.5875,41)[8]=.15;
 for(let j=0;j<6;j++){
  const x=-1.5375+.5125*j;
  shaker(d,x+.0125,x+.5,.125,j===2||j===3?.7:.8875,.5875,j%2);
 }
 for(const x of [-1.5375,.475])d(x,.9,0,x+1.0625,.9625,.6875,28);
 d(-.475,.9,0,.475,.9625,.175,28);
 d(-.475,.7125,.175,.475,.75,.7,34);
 for(const x of [-.475,.425])d(x,.75,.175,x+.05,.9625,.7,34);
 for(const z of [.175,.6375])d(-.425,.75,z,.425,.9625,z+.0625,34);
 d(-.0625,.75,.3625,.0625,.7625,.4875,54);
 d(-.025,.9625,.1,.025,1.2875,.15,54)[8]=.18;
 d(-.025,1.2875,.1,.025,1.3375,.4625,54)[8]=.18;
 d(-.025,1.2125,.4125,.025,1.2875,.4625,54)[8]=.18;
 for(const x of [-.175,.175]){
  d(x-.0375,.9625,.075,x+.0375,1.0125,.15,54);
  d(x-.0625,1.0125,.0875,x+.0625,1.05,.125,55);
 }
 send('Shaker cabinetry, farmhouse sink and mixer under Venetian blind');
 for(const x of [-1.5375,.9875]){
  d(x,1.425,-.0375,x+.55,2.425,.35,41)[8]=.145;
  shaker(d,x+.0125,x+.5375,1.4375,2.4125,.35,x>0,true);
  d(x,2.425,0,x+.55,2.5,.425,41);
  d(x+.0375,1.3875,.2625,x+.5125,1.425,.325,18)[10]=4;
  fit(d,'trim',0,2,'Wall cupboard with brass pull and task light');
 }
 d(.8125,.9625,.175,1.3625,1.0125,.5625,9);
 for(let j=0;j<3;j++){
  const u=.9+.1625*j;
  cylinder(d,u,1.0125,.35,.0625,.15+.0375*j,34,4);
  cylinder(d,u,1.1625+.0375*j,.35,.075,.0375,40,4);
 }
 send('Oak breadboard and glazed storage jars');
 d(-2.4625,0,.05,-1.625,.0875,.65,37);
 d(-2.5125,.0875,0,-1.575,2.0875,.65,36)[8]=.027;
 for(const x of [-2.5125,-2.0375])d(x,.675,.65,x+.4625,2.075,.7125,54)[8]=.119;
 d(-2.5125,.1,.65,-1.575,.65,.7125,54)[8]=.12;
 for(const x of [-2.125,-1.9875])d(x,.8625,.7125,x+.0375,1.5,.775,29);
 d(-2.4125,.4875,.7125,-1.675,.5375,.775,29);
 d(-2.4375,1.05,.7125,-2.2375,1.4125,.7375,56);
 d(-2.4125,1.325,.7375,-2.2625,1.35,.75,62);
 send('Stainless French-door refrigerator and ice dispenser');
 d(1.575,0,.05,2.45,.9,.625,54)[8]=.043;
 d(1.65,.1875,.625,2.375,.6625,.65,29);
 d(1.7,.225,.65,2.325,.5875,.675,47);
 d(1.625,.6875,.625,2.4,.7375,.725,11);
 d(1.55,.9,0,2.475,.9625,.7,56)[8]=.13;
 for(const x of [1.7875,2.225])for(const z of [.1875,.5125]){
  cylinder(d,x,.9625,z,.1375,.025,11,6);
  cylinder(d,x,.9875,z,.0875,.0125,37,4);
 }
 for(let i=0;i<4;i++){
  const x=1.65+.2125*i;
  d(x,.775,.625,x+.0875,.8625,.6875,29);
  d(x+.0375,.825,.6875,x+.05,.8625,.7,41);
 }
 d(1.575,.9625,0,2.45,1.7625,.0375,45);
 d(1.5375,1.7625,0,2.4875,1.9,.5375,54)[8]=.064;
 d(1.6625,1.9,0,2.3625,2.0125,.45,54)[8]=.046;
 d(1.825,2.0125,0,2.2,2.75,.3,36)[8]=.025;
 d(1.7,1.725,.35,2.325,1.7625,.425,18)[10]=4;
 send('Four-burner range and brushed steel extractor');
 const island=at(3.325,floor,-1.275);
 island(-.875,0,-.3625,.875,.125,.375,40);
 island(-.9375,.125,-.4125,.9375,.9125,.425,35)[8]=.04;
 for(let j=0;j<3;j++){
  const x=-.9125+j*.6125;
  for(let i=0;i<3;i++){
   const y=.15+i*.25;
   island(x,y,-.45,x+.5875,y+.2375,-.4125,8);
   island(x+.2125,y+.125,-.4875,x+.3875,y+.1625,-.45,55);
  }
  island(x,.1375,.425,x+.0625,.9125,.4625,40);
 }
 island(-1.0875,.9125,-.55,1.0875,1,.6375,28);
 island(-.8125,1,-.325,-.1625,1.0375,.125,9);
 for(const x of [-.6875,-.5125,-.3375])cylinder(island,x,1.0375,-.1125,.075,.1375,x===-.5125?23:32,4);
 flowers(island,.6125,1,0);
 fit(island,'furniture',0,2,'Honed stone kitchen island, oak drawers and cutting board');
 for(const x of [2.8375,3.8125]){
  cylinder(island,x-3.325,0,.8125,.2,.05,11,6);
  island(x-3.3625,.05,.775,x-3.2875,.65,.85,55)[8]=.07;
  island(x-3.5,.25,.7,x-3.15,.2875,.8125,55);
  cylinder(island,x-3.325,.65,.8125,.2125,.0875,9,8);
  fit(island,'furniture',0,2,'Oak counter stool');
  pendant(h,x,-1.275,2);
 }
}

function pendant(h,x,z,bay){
 const d=h.at(x,floor,z);
 d(-.1125,2.7,-.1125,.1125,2.75,.1125,55);
 d(-.0125,2.15,-.0125,.0125,2.7,.0125,29);
 d(-.0625,2.0875,-.0625,.0625,2.15,.0625,55);
 for(let i=0;i<4;i++){
  const r=.0875+i*.0375;
  cylinder(d,0,2.025-i*.0625,0,r,.0625,18,6);
 }
 cylinder(d,0,1.8125,0,.2125,.025,55,8);
 h.fit(d,'fixture',1,bay,'Milk glass pendant');
}

function breakfast(h){
 const {at,fit}=h,d=at(4.8,floor,2.7);
 // Under-window banquette, with beaded drawer fronts and two bolsters.
 d(-1.6875,0,.7625,1.6,.4125,1.4125,41)[8]=.19;
 for(let i=0;i<4;i++){
  const x=-1.65+i*.8;
  d(x,.0625,.725,x+.75,.35,.7625,12);
  d(x+.3,.2125,.6875,x+.45,.25,.725,55);
  d(x,.4125,.7375,x+.7875,.5375,1.3625,60);
 }
 for(const x of [-1.5375,1.025])d(x,.5375,1.05,x+.425,.9375,1.3125,39);
 fit(d,'furniture',0,2,'Breakfast nook window seat');
 for(const x of [-.625,.525])for(const z of [-.325,.325])d(x,0,z,x+.1,.7375,z+.1,8);
 d(-.85,.7375,-.5,.85,.8125,.6125,9);
 for(const x of [-.475,.475]){
  for(const z of [-.225,.3375])cylinder(d,x,.8125,z,.145,.025,34,6);
  d(x+.1875,.8125,-.325,x+.2875,.925,-.225,33);
  chair(d,x,-.8375,-1);
 }
 flowers(d,0,.8125,.05);
 fit(d,'furniture',0,2,'Breakfast table, spindle chairs and morning china');
 pendant(h,4.8,2.7,2);
 // Framed lighthouse miniature, on the return between garage and nook.
 const art=at(6.575,floor,2.4,3);
 art(-.7625,1.0875,0,.7625,2.2,.05,40);
 art(-.7125,1.1375,.05,.7125,2.15,.0625,39);
 art(-.625,1.225,.0625,.625,1.5,.075,35);
 art(-.625,1.5,.0625,.625,2.0625,.075,33);
 art(-.4125,1.425,.075,.25,1.525,.0875,20);
 art(-.275,1.525,.075,-.1125,1.9,.0875,41);
 art(-.3,1.825,.0875,-.0875,1.875,.1,32);
 art(-.25,1.9,.075,-.1375,1.9875,.0875,23);
 art(-.3125,1.9875,.075,-.075,2.025,.0875,32);
 art(.2375,1.7375,.075,.4,1.9,.0875,63);
 fit(art,'trim',0,2,'Montauk Point print');
}

function bedroom(h,side){
 const {at,fit}=h,bay=side<0?0:2,x=side*4.25,rot=side<0?1:3;
 const d=at(side*6.475,upper,0,rot),r=side<0?.925:.775;
 const textile=side<0?60:38;
 // Mortised rails, inset upholstered head, two pillows and a striped
 // folded coverlet. The side hems turn down beyond the mattress.
 for(const u of [-r+.05,r-.15])for(const z of [.175,1.925])d(u,0,z,u+.1,.225,z+.1,40);
 d(-r,.225,.125,r,.4,2.175,8);
 d(-r-.05,0,0,r+.05,1.05,.125,40);
 d(-r+.05,.4,.125,r-.05,1,.175,46);
 d(-r-.1,1.05,-.025,r+.1,1.125,.1625,9);
 d(-r,.4,.175,r,.6375,2.175,39);
 for(const a of [-r,0]){
  d(a+.05,.6375,.2125,a+r-.05,.7875,.6375,39)[10]=7;
  d(a+.125,.6375,.6375,a+r-.125,.9125,.8,textile);
 }
 d(-r-.0375,.6375,.8,r+.0375,.75,2.2125,39);
 for(const u of [-r-.0375,r])d(u,.3375,.8,u+.0375,.6375,2.2125,39)[10]=7;
 d(-r-.0375,.75,.8125,r+.0375,.8,1.0125,46);
 d(-r-.0625,.75,1.4875,r+.0625,.8375,2.125,textile);
 for(const z of [1.55,1.65,1.975])
  d(-r-.0625,.8375,z,r+.0625,.85,z+.0375,39);
 fit(d,'furniture',1,bay,side<0?'West bedroom · oak queen and sage quilt':'East bedroom · cherry bed and red coverlet');
 for(const k of [-1,1]){
  const t=at(side*6.425,upper,k*(r+.475),rot);
  chest(t,.65,.575,2);
  readingLamp(t,0,.6375,.25,bay+(k>0?3:0),1);
  fit(t,'furniture',1,bay,'Oak nightstand and glazed reading lamp');
 }
 const carpet=at(0,upper);
 border(carpet,side*3.65,.1875,1.125,3.1875,side<0?46:48,textile);
 fit(carpet,'furniture',1,bay,'Wool bedside runner');
 // The desk faces the court, set right into the triangular roof opening.
 const p=at(x,upper,3.85,2);
 for(const a of [-.85,.7625])for(const z of [.0625,.525])p(a,0,z,a+.0875,.7625,z+.0875,40);
 p(-.9,.7625,0,.9,.8375,.675,9);
 p(-.8125,.625,.075,.8125,.7625,.5375,8);
 for(const a of [-.675,.375])p(a,.6625,.5375,a+.3,.7,.575,55);
 p(-.3125,.8375,.15,.3125,.875,.5875,33);
 for(const a of [-.3,.0125])p(a,.875,.1625,a+.2875,.8875,.575,57);
 for(let i=0;i<3;i++)p(.425,.8375+.0625*i,.1375,.75,.9+.0625*i,.5125,[40,39,35][i]);
 p(-.7625,.8375,.15,-.5125,.875,.4125,29);
 p(-.6625,.875,.25,-.6125,1.3875,.3,55);
 p(-.6625,1.3875,.25,-.35,1.4375,.3,55);
 p(-.4875,1.25,.1125,-.2375,1.3875,.4375,35)[8]=.075;
 p(-.45,1.2125,.15,-.275,1.25,.4,18)[10]=4;
 chair(p,0,1.0375,1);
 fit(p,'furniture',1,bay,'Dormer writing desk, brass task lamp and open journal');
 const lamp=at(x,upper);
 light(lamp,0,collar-upper,-1.875,.2);
 fit(lamp,'fixture',2,bay,'Porcelain bedroom light');
 if(side<0){
  const v=at(-1.475,upper,1.7875,3);
  chest(v,1.6125,.9,4);flowers(v,.575,.9625,.2);
  for(const x of [-.5,.4375])v(x,.9625,.025,x+.0625,1.0875,.05,40);
  v(-.6,1.0875,-.05,.6,2.2,.05,40);
  v(-.5375,1.15,.05,.5375,2.1375,.075,54);
  v(-.5125,1.175,.075,.5125,2.1125,.0875,47);
  fit(v,'furniture',1,0,'Dresser and inset mirror');
 }
}

function bathroom(h){
 const {at,fit}=h,d=at(0,upper);
 d(.725,0,-.925,2.775,.025,3.125,45);
 d(.725,.025,3.05,2.775,1.075,3.125,34)[8]=.12;
 d(.725,.025,2.95,2.775,.1375,3.05,41);
 fit(d,'trim',1,1,'Ceramic bathroom floor and wainscot');
 // Hollow tub and a low wet-end splash screen, below the sloped soffit.
 const t=at(0,upper+.025);
 t(.775,0,2.1,2.725,.1875,3.025,34)[8]=.16;
 for(const z of [2.1,2.925])t(.775,.1875,z,2.725,.6,z+.1,34)[8]=.115;
 for(const x of [.775,2.6125])t(x,.1875,2.2,x+.1125,.6,2.925,34)[8]=.115;
 t(2.35,.1875,2.5125,2.45,.2125,2.6125,54);
 t(2.625,.6,2.5625,2.7,2.0875,2.6375,54)[8]=.073;
 t(2.35,2.0875,2.5625,2.7,2.15,2.6375,54)[8]=.073;
 t(2.25,2.0375,2.4875,2.45,2.0875,2.7125,54);
 t(2.55,.7875,2.425,2.625,.8625,2.775,55);
 t(1.925,.6,2.125,2.725,.65,2.1875,54);
 t(1.95,.65,2.1375,2.725,2.05,2.1625,10);
 t(1.925,2.05,2.125,2.725,2.1,2.1875,54);
 fit(t,'furniture',1,1,'Porcelain bath with glass screen and rain shower');
 const v=at(2.75,upper+.025,.0375,3);
 chest(v,1.175,.7875,3);
 v(-.625,.85,0,.625,.9125,.6125,28);
 v(-.3625,.9125,.15,.3625,1,.525,34);
 v(-.3,1,.2,.3,1.0125,.475,54);
 v(-.025,.9125,.0375,.025,1.1875,.0875,55);
 v(-.025,1.1875,.0375,.025,1.2375,.3,55);
 fit(v,'furniture',1,1,'Vanity basin and brass taps');
 v(-.475,1.2625,-.025,.475,2.175,.0375,41);
 v(-.4125,1.325,.0375,.4125,2.1125,.0625,54);
 v(-.3875,1.35,.0625,.3875,2.0875,.075,47);
 fit(v,'trim',1,1,'Mirrored medicine cabinet');
 v(-.4125,2.225,-.025,.4125,2.2875,.1125,55);
 v(-.3625,2.2875,.0375,.3625,2.375,.1125,18)[10]=4;
 fit(v,'fixture',1,1,'Brass vanity light');
 const w=at(.725,upper+.025,1.2375,1);
 w(-.1875,0,.15,.1875,.3375,.6375,34)[8]=.18;
 w(-.275,.3375,.075,.275,.4375,.7625,34)[8]=.24;
 w(-.2375,.4375,.2375,.2375,.4875,.725,41);
 w(-.275,.4375,.0375,.275,.9125,.2375,34)[8]=.15;
 w(-.3,.9125,.025,.3,.95,.2625,41);
 w(-.05,.95,.1,.05,.975,.1875,54);
 fit(w,'furniture',1,1,'Porcelain WC');
 d(.725,1.225,-.6375,.85,1.275,.35,55);
 d(.85,.5625,-.5,.8875,1.275,.2125,39)[8]=.115;
 d(.8875,.65,-.5,.9,.7375,.2125,60)[8]=.11;
 fit(d,'trim',1,1,'Striped bath towel and bronze rail');
 light(d,1.75,collar-upper,.6125,.1875);
 fit(d,'fixture',2,1,'Opal bath light');
}

// One destructible section per pair of fence posts, with the rails let
// into the backs of the boards and a slight scallop between gateposts.
function garden(h){
 const {at,fit}=h;
 for(const side of [-1,1]){
  const d=at(side*4.4,grade,6.125);
  for(let j=0;j<2;j++){
   const a=-2.3+j*2.3;
   for(const x of j?[a+2.3]:[a,a+2.3]){
    d(x-.075,0,-.075,x+.075,1.0375,.075,41);
    d(x-.1,1.0375,-.1,x+.1,1.1,.1,41);
    d(x-.075,1.1,-.075,x+.075,1.15,.075,41);
    d(x-.0375,1.15,-.0375,x+.0375,1.2,.0375,41);
   }
   for(const y of [.1875,.6625])d(a+.075,y,-.0375,a+2.225,y+.0875,.025,41);
   for(let k=0;k<11;k++){
    const x=a+.175+k*.195,y=.775+.15*((k-5)/5)**2;
    d(x-.0625,.075,.025,x+.0625,y,.075,41);
    d(x-.0375,y,.025,x+.0375,y+.05,.075,41);
    d(x-.0125,y+.05,.025,x+.0125,y+.0875,.075,41);
   }
   fit(d,'prop',0,-1,'Scalloped white garden pickets',[],null);
  }
  // Summer hydrangeas and narrow beds, kept behind the public sidewalk.
  const bed=at(side*4.4,grade,5.2);
  bed(-2.1125,0,-.525,2.1125,.05,.55,2);
  for(let j=0;j<6;j++){
   const x=-1.7375+j*.6875,z=j%2?.1375:-.0875,r=.275+hash(j,51,side)*.1;
   bed(x-.025,.05,z-.025,x+.025,.6375,z+.025,15);
   for(let k=0;k<4;k++){
    const a=x+(k%2?.1375:-.1375),v=z+(k>1?.1375:-.1375);
    const b=.5625+hash(j,k,side)*.275;
    bed(a-r*.55,.0875,v-.1375,a+r*.55,b,v+.1375,k%3?14:42)[8]=.16;
    bed(a-.125,b,v-.1,a+.125,b+.1125,v+.1,58)[8]=.14;
    if((k+j)%3!==0){
     bed(a-.0875,b+.1125,v-.075,a+.0875,b+.1875,v+.075,k%2?39:41)[8]=.022;
     bed(a-.05,b+.1875,v-.05,a+.05,b+.225,v+.05,39)[8]=.021;
    }
   }
  }
  fit(bed,'prop',0,-1,'Hydrangea border',[],null);
 }
}

export function capeCodHouse(s,ox=52,oz=-24){
 const h=workshop(s,ox,oz),g=framing(h);
 roofs(h,g);exterior(h,g);entry(h);hearth(h);stairHall(h);garage(h,g);
 living(h);kitchen(h);breakfast(h);
 bedroom(h,-1);bedroom(h,1);bathroom(h);garden(h);
 return h.f;
}
