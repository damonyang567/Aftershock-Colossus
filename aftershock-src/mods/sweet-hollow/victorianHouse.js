// Sweet Hollow • the Painted Lady. The front looks down +Z. The survey
// point is at the east stair hall, leaving the maple and the fence in the
// next garden intact. All heights in a room are above its finished floor.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,dims,merge,mass} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {doubleHungWindow,venetianBlinds} from '../../solid/windowKit.js';
import {floorLamp,readingLamp} from '../../solid/suites.js';
import {pitchedRoof} from './pitchedRoof.js';
import {kitchenSet} from './furnishings.js';
import {bedRug,closet,coastalPrint,coffeeMaker,coffeeTable,coffeeCup,fireLog,
 fridgeNotes,fruitBowl,houseplant,library,mirror,teaTowel,toiletries,towelBar} from './interiorDetails.js';

const grade=.15,oak=.675,storey=3.15,height=2.9;
const west=-11.5,east=.5,front=4.5,back=-6.5;
const xs=[-11.375,-6.25,-3.75,.375],zs=[-6.375,-1,4.375];
const bayX=-8.8125,bayHalf=1.75,bayFront=5.3;
const tx=2.75,tz=2.2,radius=2.25,flat=.9375;
const snap=x=>cell(x+1e-9)*S;
const ivory=41,marine=33,jade=35,honey=63,claret=38,slate=43;
const flights=[
 {a:-6.075,b:-3.925,toe:1.65,dir:-1,bay:1,steps:18,going:.2875},
 {a:-3.5,b:-1.6,toe:-2.525,dir:1,bay:2,steps:16,going:.275}
];
const rise=.175;
const end=q=>q.toe+q.dir*q.steps*q.going;

// The three frames meet at the porch plate and the tower jambs. Fit
// their joinery on the same grid so removing one piece never reveals
// a duplicate of its face in the adjacent building.
const overlaps=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
function shop(s,ox,oz,name,cx,cz,members){
 const f=s.frame(name);
 f.fitted=true;f.x=ox+cx;f.z=oz+cz;
 const at=(x=0,z=0,l=0,side=0,dy=0)=>pen(ox+x,oak+storey*l+dy,oz+z,side);
 function fit(d,kind,l,bay,tag,against=[]){
  const raw=gauges(d.take(),kind),bounds=dims(raw),cuts=against.slice();
  for(const m of members)if(overlaps(bounds,m.bounds)){
   for(const a of m.runs)if(overlaps(bounds,a))cuts.push(a);
  }
  const pieces=merge(stock(raw,cuts));
  const n=s.add(kind,pieces,f,l,{bay,tag});
  if(n)members.push({bounds:n.bounds,runs:pieces});
  return n;
 }
 // Hollow casework and upholstery keep their outside collision envelope.
 // Distribute the finished weight across the cuttable stock of each item.
 function furnish(d,l,bay,tag,kg){
  const runs=merge(stock(gauges(d.take(),'furniture')));
  if(kg){
   let sum=0;
   for(const a of runs)sum+=mass(a);
   if(sum>kg)for(const a of runs)a[8]=(a[8]??1)*kg/sum;
  }
  return s.add('furniture',runs,f,l,{bay,tag});
 }
 // pitchedRoof works in metres from the frame centre. Keep one survey
 // grid for the floor plans, roof intersections and attached wings.
 function pitch(){
  const profile=pitchedRoof({s,f},oak);
  const place=([x,z,X,Z])=>[x-cx,z-cz,X-cx,Z-cz];
  function send(...args){
   const n=profile.send(...args);
   members.push({bounds:n.bounds,runs:n.peek().map(a=>a.slice())});
   return n;
  }
  return {band:(y,Y,n,a,b,...rest)=>profile.band(y,Y,n,place(a),place(b),...rest),send};
 }
 return {s,f,at,fit,furnish,pitch,members};
}

function post(h,x,z,l,bay,half,strength,tag,top=height,mat=8){
 const d=h.at(x,z,l);
 d(-half,0,-half,half,top,half,mat);
 const runs=d.take(),p=h.s.add('post',runs,h.f,l,{bay,tag,strength});
 h.members.push({bounds:p.bounds,runs});
 return p;
}

function structure(h){
 const {at,fit}=h;
 // Effective crushing strengths (MPa) of the mortises, in plan order,
 // rear row first. The stack and cross gable load the west bents more
 // heavily than the open stair side. These are fixed joint capacities,
 // never re-scaled when a neighbouring support is lost.
 const strengths=[
  [1.52,1.52,1.35,.94, 2.6,2.1,1.72,1.2, 2.75,2.05,1.55,.90],
  [.60,.93,.67,.27, 1.62,1.52,1.04,.58, 1.50,1.21,.85,.325]
 ];
 for(let l=0;l<2;l++){
  for(const [j,z] of zs.entries())for(const [i,x] of xs.entries()){
   const bay=Math.min(2,i)+3*Math.min(1,j);
   post(h,x,z,l,bay,.125,strengths[l][4*j+i]*1e6,'Mortised oak frame');
  }
 }
 for(let l=0;l<3;l++){
  const d=at(0,0,l),cuts=[];
  if(l){
   const q=flights[l-1],z=end(q);
   d(q.a,-.25,Math.min(z,q.toe),q.b,0,Math.max(z,q.toe),8);
   cuts.push(...d.take());
  }
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
   const bay=i+3*j,a=i?xs[i]:west,b=i===2?east:xs[i+1];
   const z=j?zs[1]:back,Z=j?front:zs[1];
   function deck(x,k,X,K,m){
    if(!l){
     d(x,grade-oak,k,X,-.125,K,26)[8]=.26;
     d(x,-.125,k,X,-.05,K,8);
    }else{
     d(x,-.25,k,X,-.225,K,12);
     // Header and ceiling span the full post socket. Real voids
     // between the joists open when a shot lifts the boards.
     for(const v of [k,K-.1])d(x,-.225,v,X,-.05,v+.1,8);
     const n=Math.ceil((X-x-.1)/.65);
     for(let u=0;u<=n;u++){
      const v=x+(X-x-.1)*u/n;
      d(v,-.225,k+.1,v+.1,-.05,K-.1,8);
     }
    }
    d(x,-.05,k,X,0,K,m);
   }
   deck(a,z,b,Z,!l&&bay===2?45:9);
   if(bay===3)deck(bayX-bayHalf,front,bayX+bayHalf,bayFront,9);
   fit(d,'slab',l,bay,l?'Oak deck and plaster on sawn joists':'Clinker underpinning and oak boards',cuts);
  }
  if(l){
   const q=flights[l-1],z=end(q);
   for(const x of [q.a,q.b-.05])d(x,-.25,Math.min(q.toe,z),x+.05,0,Math.max(q.toe,z),40);
   fit(d,'beam',l,q.bay,'Walnut trimmers lining the stairwell');
  }
 }
}

// Queen Anne border lights. Cut the clear and blue stock around a
// garnet lozenge, with a raised lead came on both faces of each joint.
// The narrow enamel flashes have no second sheet behind them.
function jewels(d,a,b,y,Y,z){
 const c=(a+b)/2,edge=Math.min(.0875,(Y-y)*.2),lead=.0125;
 const k=y+edge+lead,K=Y-edge-lead,l=a+edge+lead,r=b-edge-lead;
 function pane(x,v,X,V,m){
  const reveal=m===29?.0125:0;
  const q=d(x,v,z-reveal,X,V,z+.025+reveal,m);
  if(q&&m!==10&&m!==47)q[8]=m===29?.09:.21;
 }
 for(const x of [a,b-edge]){
  pane(x,y,x+edge,y+edge,32);
  pane(x,Y-edge,x+edge,Y,31);
  pane(x,y+edge,x+edge,Y-edge,47);
 }
 for(const x of [l-lead,r])pane(x,y,x+lead,Y,29);
 const n=(b-a)>1.2?7:5,pitch=(r-l+lead)/n;
 for(const v of [y,Y-edge]){
  for(let j=0;j<n;j++){
   const x=l+j*pitch;
   pane(x,v,x+pitch-lead,v+edge,j===(n>>1)?32:j%2?jade:47);
   if(j)pane(x-lead,v,x,v+edge,29);
  }
 }
 for(const v of [k-lead,K])pane(l,v,r,v+lead,29);
 const half=Math.min(.225,(K-k)*.8,(r-l)/3);
 // A stepped ruby centre, amber bevel and blue shoulders. Draw the
 // adjacent clear pieces to the same stations so a shot opens daylight.
 for(let j=-3;j<=3;j++){
  const v=k+(j+3)*(K-k)/7,V=k+(j+4)*(K-k)/7;
  const w=half*(1-.25*Math.abs(j)),core=Math.max(0,w-half*.5);
  if(core)pane(c-core,v,c+core,V,32);
  for(const sign of [-1,1]){
   const strip=(u,U,m)=>pane(c+(sign<0?-U:u),v,c+(sign<0?-u:U),V,m);
   strip(core,w,31);strip(w,w+lead,29);
   strip(w+lead,half+.05,47);
  }
 }
 pane(l,k,c-half-.05,K,10);pane(c+half+.05,k,r,K,10);
}

// A facade pen faces out. Its origin is the weather face. The lath,
// clapboard butt, reveal and skirting all terminate at the same jamb.
function elevation(h,x,z,side,l,bay,a,b,openings,paint,tag='Painted clapboards'){
 const {at,fit}=h,d=at(x,z,l,side);
 const boards=(u,v,y,Y)=>{
  if(v<=u||Y<=y)return;
  d(u,y,-.25,v,Y,-.225,12);
  d(u,y,-.225,v,Y,-.025,8)[8]=.21;
  d(u,y,-.025,v,Y,0,paint)[8]=.18;
  for(let k=0;k<16;k++){
   const s=.125+k*.175,t=Math.min(s+.0375,Y);
   if(t>Math.max(y,s))d(u,Math.max(y,s),0,v,t,.025,paint)[8]=.11;
  }
  if(y===0){
   d(u,0,-.2875,v,.15,-.25,40);
   d(u,.15,-.275,v,.1875,-.25,9);
  }
 };
 let last=a;
 for(const [u,v,low,Y] of openings){
  boards(last,u,0,height);boards(u,v,0,low);boards(u,v,Y,height);
  last=v;
 }
 boards(last,b,0,height);
 fit(d,'wall',l,bay,tag);
 for(const [u,v,low,Y,style,lift] of openings){
  if(!low)continue;
  windowBay(h,d,l,bay,u,v,low,Y,style,lift);
 }
}

function windowBay(h,d,l,bay,a,b,y,Y,style,lift=.57){
 const {fit}=h;
 if(style==='sash'){
  doubleHungWindow(d,a,y,b,Y,0,1,{headerMat:41,sillMat:41,casingMat:35,
   frameMat:41,openRatio:lift,tilt:l?-.39:.32,slatMat:39,cordMat:40});
 }else{
  const w=b-a,bar=.0625,n=style==='triplet'?3:w>1.6?2:1;
  const pitch=(w-bar)/n,rail=Y-(style==='lantern'?.75:.6);
  d(a,y,-.3,b,y+.1,.1,ivory);
  d(a,Y-.0875,-.25,b,Y,.05,ivory);
  for(let j=0;j<=n;j++){
   const x=a+j*pitch;
   d(x,y+.1,-.2125,x+bar,Y-.0875,.025,j&&j<n?jade:ivory);
   if(j===n)continue;
   const u=x+bar,v=x+pitch;
   d(u,rail,-.1875,v,rail+.05,.0125,ivory);
   jewels(d,u,v,rail+.05,Y-.0875,-.1);
   const mid=y+(rail-y)*.57;
   d(u,y+.1,-.15,v,mid,-.125,10);
   d(u,mid,-.175,v,mid+.05,-.075,ivory);
   d(u,mid+.05,-.1125,v,rail,-.0875,10);
   const p=(u+v)/2;
   d(p-.0375,mid,-.2,p+.0375,mid+.0375,-.175,55);
  }
 }
 fit(d,'sash',l,bay,style==='sash'?'Six-over-one sash and Venetian blind':'Leaded jewel transom and clear lower lights');
 if(style!=='sash'){
  const head=Y-(style==='lantern'?.775:.625);
  // A pair of bronze clips carries the headrail off the transom.
  for(const x of [a+.125,b-.2])d(x,head-.025,-.2125,x+.075,head+.0625,-.1875,55);
  venetianBlinds(d,a+.0625,y+.1125,b-.0625,head,-.2125,.075,{lift,tilt:l?.4:-.28},39,40);
  fit(d,'trim',l,bay,'Ivory Venetian blades, ladder tapes and wand');
 }
 for(const u of [a-.075,b]){
  d(u,y,.025,u+.075,Y,.075,ivory);
  d(u+.025,y+.06,.075,u+.05,Y-.06,.0875,honey);
 }
 d(a-.125,y-.075,.025,b+.125,y,.15,ivory);
 d(a-.0875,Y,.025,b+.0875,Y+.0875,.1125,ivory);
 d(a-.1375,Y+.0875,.025,b+.1375,Y+.1375,.1625,jade);
 fit(d,'trim',l,bay,'Gilt fillets and drip cap');
}

function outside(h){
 for(let l=0;l<2;l++){
  // Run clapboards up to continuous corner boards. Fitting the boards
  // first avoids dicing every pilaster into a strip per clapboard.
  const d=h.at(0,0,l);
  for(const [z,face] of [[back-.05,back-.0625],[front,front+.05]]){
   for(const x of [west,east-.175]){
    d(x,0,z,x+.175,height,z+.05,ivory);
    d(x+.05,0,face,x+.125,height,face+.0125,jade)[8]=.20;
   }
   for(const x of [-6.25,-3.75]){
    d(x-.125,0,z,x+.125,height,z+.05,ivory);
    d(x-.0625,0,face,x+.0625,height,face+.0125,jade)[8]=.20;
   }
  }
  for(const x of [west-.05,east])for(const z of [back,front-.175])d(x,0,z,x+.05,height,z+.175,ivory);
  h.fit(d,'trim',l,4,'Corner boards and pilasters');
  const paint=l?honey:marine;
  const wall=(x,z,side,bay,a,b,ops,m=paint,tag)=>elevation(h,x,z,side,l,bay,a,b,ops,m,tag);
  const left=bayX-bayHalf,right=bayX+bayHalf;
  wall(0,front,0,3,west,-6.25,[[left,right,0,height]]);
  wall(bayX,bayFront,0,3,-bayHalf,bayHalf,[[-1.4375,1.4375,.55,2.575,'triplet',l?.48:.7]],jade,'Three-light projecting square bay');
  for(const sign of [-1,1]){
   const side=sign>0?1:3;
   wall(bayX+sign*bayHalf,4.775,side,3,-.275,.275,[[-.225,.225,.55,2.575,'sash',.75]],jade,'Glazed bay cheek');
  }
  wall(0,front,0,4,-6.25,-3.75,l?[[-5.85,-4.15,.7,2.5,'pair',.68]]:[[-5.975,-4.025,0,2.75]]);
  wall(0,front,0,5,-3.75,east,[[-2.875,-.575,.675,2.5,'pair',l?.48:.78]]);
  wall(0,back,2,0,6.25,11.5,[[7.05,8.375,.775,2.45,'sash',.63],[9.225,10.55,.775,2.45,'sash',.39]]);
  wall(0,back,2,1,3.75,6.25,l?[[4.3125,5.6875,.775,2.5,'sash',.72]]:[[4.15,5.85,0,2.45]]);
  wall(0,back,2,2,-.5,3.75,l?[[-.0625,1.05,1.25,2.45,'sash',.2],[1.85,3.2,.875,2.45,'sash',.6]]:[]);
  wall(west,0,3,0,-6.25,-1,[[-5.125,-3.175,.8,2.5,'pair',.54]]);
  wall(west,0,3,3,-1,4.25,[[-.675,.525,.725,2.45,'sash',.6],[2.55,3.85,.725,2.45,'sash',.7]]);
  wall(east,0,1,2,1,6.25,[[2,3.75,1,2.45,'pair',.68]]);
  wall(east,0,1,5,-4.25,1,[[-2.95,-1.45,0,2.4],[-.6875,.6125,.775,2.5,'sash',.75]]);
 }
}

// Carry the tower's stringcourse around the exposed ends of the joists.
// Fit it last so the porch flashing and the chimney own their returns.
function cornices(h){
 const left=bayX-bayHalf,right=bayX+bayHalf;
 for(let l=1;l<=2;l++){
  const d=h.at(0,0,l);
  function belt(x,z,side,a,b){
   const p=h.at(x,z,l,side);
   p(a,-.25,0,b,0,.05,ivory);
   p(a,-.1875,.05,b,-.1,.075,jade)[8]=.2;
   p(a,-.075,.05,b,-.025,.1,honey)[8]=.14;
   h.fit(p,'trim',l,side===2?1:side===1?2:3,'Painted stringcourse and stepped drip');
  }
  belt(0,back,2,-east-.1,-west+.1);
  belt(west,0,3,back,front);
  belt(east,0,1,-front,-back);
  belt(0,front,0,west-.1,left);
  belt(0,front,0,right,east+.1);
  belt(0,bayFront,0,left-.1,right+.1);
  belt(left,0,3,front,bayFront);
  belt(right,0,1,-bayFront,-front);
  if(l===2){
   // Continue the blue gable cladding to the frieze. Keep the passage
   // into the octagonal room clear across the full width of the jambs.
   for(const [a,b,z,Z] of [[west-.025,west,back,front],
    [east,east+.025,back,1.45],[east,east+.025,2.95,front]]){
    d(a,0,z,b,.6,Z,marine)[8]=.16;
    for(const y of [.125,.3,.475])d(a-.025,y,z,b+.025,y+.0375,Z,marine)[8]=.11;
   }
   h.fit(d,'trim',2,3,'Clapboard returns below the gables');
  }
 }
}

// Room partitions are centred on the oak bents. A pocket door disappears
// into the wall, so every cased opening is clear down to the floor.
function partition(h,l,x,z,side,bay,a,b,doors){
 const d=h.at(x,z,l,side);
 function panel(u,v){
  if(v<=u)return;
  d(u,0,-.075,v,height,.075,49)[8]=.32;
  for(const k of [-.1125,.075]){
   d(u,0,k,v,.15,k+.0375,40);
   d(u,height-.125,k,v,height,k+.0375,ivory);
   if(!l)d(u,.825,k,v,.8875,k+.0375,9);
  }
 }
 let p=a;
 for(const [u,v] of doors){
  panel(p,u);p=v;
  d(u,2.425,-.075,v,height,.075,49)[8]=.32;
  for(const k of [-.1375,.075]){
   d(u-.125,2.425,k,v+.125,2.55,k+.0625,40);
   for(const q of [u-.1,v]){
    d(q,0,k,q+.1,2.425,k+.0625,9);
    d(q-.0125,0,k-.0125,q+.1125,.2,k+.075,40);
    d(q-.0125,2.3,k-.0125,q+.1125,2.425,k+.075,40);
   }
  }
 }
 panel(p,b);h.fit(d,'wall',l,bay,doors.length?'Cased pocket doors':'Lath and plaster partition');
}

function rooms(h){
 for(let l=0;l<2;l++){
  for(const x of [-6.25,-3.75]){
   if(l&&x===-3.75)continue;
   partition(h,l,x,0,3,x===-6.25?0:2,-6.25,-1.125,[[-5.8,-4.1]]);
   partition(h,l,x,0,3,x===-6.25?3:5,-.875,4.25,[[2.025,3.925]]);
  }
  partition(h,l,0,-1,0,0,-11.25,-6.375,l?[]:[[-8.7,-6.75]]);
 }
 partition(h,0,0,-1,0,2,-3.625,.25,[[-3.25,-1.35]]);
 // The linen/bathroom wall ends before the second flight starts.
 partition(h,1,0,-4.025,0,2,-1.375,.25,[]);
 partition(h,1,-1.375,0,3,2,-6.25,-4.1,[[-5.85,-4.45]]);
}

function entrance(h){
 const d=h.at(-5,front);
 // Paired leaves are folded back against the jambs. Their brass plates
 // and knobs face into the open vestibule instead of crossing the walk.
 for(const k of [-1,1]){
  const a=k<0?-.975:.875;
  d(a,0,-.275,a+.1,2.75,.1125,ivory);
  d(a-.025,0,.1125,a+.125,.2875,.175,jade);
  d(a,2.15,.1125,a+.1,2.35,.175,honey);
  const u=k<0?-.875:.8125;
  d(u,0,-1.125,u+.0625,2.3,-.25,40);
  const face=k<0?u+.0625:u-.025;
  for(const [y,Y] of [[.13,.77],[.89,1.35],[1.46,2.15]]){
   d(face,y,-1.05,face+.025,Y,-.325,8);
   const v=k<0?face+.025:face-.0125;
   d(v,y+.065,-.9825,v+.0125,Y-.065,-.3875,40);
  }
  const p=k<0?face+.025:face-.075;
  d(p,.985,-1.02,p+.075,1.075,-.93,55);
  const x=k*1.13;
  d(x-.075,1.64,.025,x+.075,2.01,.1375,29);
  d(x-.14,1.575,.1375,x+.14,1.65,.3875,29);
  d(x-.1,1.65,.15,x+.1,1.9625,.3625,18)[10]=4;
  d(x-.1625,1.9625,.125,x+.1625,2.0375,.4125,29);
  d(x-.0725,2.0375,.2,x+.0725,2.125,.3375,55);
 }
 d(-.875,2.325,-.2375,.875,2.3875,.1125,jade);
 d(-.875,2.7,-.2375,.875,2.75,.1125,ivory);
 d(-1.125,2.75,.025,1.125,2.825,.2125,ivory);
 h.fit(d,'wall',0,4,'Open walnut double doors and carriage lights');
 jewels(d,-.875,.875,2.3875,2.7,-.075);
 h.fit(d,'sash',0,4,'Ruby and amber entrance fanlight');
 const p=h.at(-5,back,0,2);
 for(const x of [-.85,.75])p(x,0,-.25,x+.1,2.45,.1,ivory);
 p(-.75,2.1125,-.2375,.75,2.175,.1,jade);
 p(-.75,2.4,-.2375,.75,2.45,.1,ivory);
 jewels(p,-.75,.75,2.175,2.4,-.075);
 h.fit(p,'sash',0,1,'Garden door casing and stained-glass transom');
 p(-.9,2.45,.025,.9,2.5625,.125,jade)[8]=.24;
 p(-1,2.5625,0,1,2.6,.325,24)[8]=.054;
 for(let j=0;j<2;j++){
  const a=j*.35;
  p(-1.05,grade-oak,a,1.05,-(j+1)*rise-.05,a+.35,7);
  p(-1.075,-(j+1)*rise-.05,a,1.075,-(j+1)*rise,a+.35,28);
 }
 h.fit(p,'stair',0,1,'Rear garden stoop and copper hood');
}

function guard(d,a,b,z){
 d(a,0,z-.05,b,.1125,z+.05,40);
 d(a,.925,z-.0625,b,1.0125,z+.0625,9);
 const n=Math.ceil((b-a)/.2);
 for(let i=0;i<=n;i++){
  const x=a+i*(b-a)/n,r=i===0||i===n?.05:.025;
  d(x-r,.1125,z-r,x+r,.925,z+r,40);
 }
}

function stairs(h){
 for(const [l,q] of flights.entries()){
  const {a,b,toe,dir,bay,steps,going}=q,landing=end(q),d=h.at(0,0,l);
  const {band,send}=h.pitch();
  for(let i=0;i<steps;i++){
   const y=snap((i+1)*storey/steps),v=toe+dir*i*going,V=v+dir*going;
   const z=Math.min(v,V),Z=Math.max(v,V);
   d(a+.05,Math.max(0,y-.2625),z,b-.05,y-.05,Z,8)[8]=.36;
   // Cut both guard stripes and the runner flush into the oak tread.
   const x=(a+b)/2;
   for(const u of [x-.5,x+.4625])d(u,y-.0125,z,u+.0375,y,Z,honey)[8]=.1;
   d(x-.525,y-.0125,z,x+.525,y,Z,48);
   d(a+.05,y-.05,z,b-.05,y,Z,9);
   for(const u of [a+.1375,b-.1375]){
    const c=(v+V)/2;
    d(u-.03125,y,c-.03125,u+.03125,y+.875,c+.03125,40);
    d(u-.05,y+.14,c-.05,u+.05,y+.2225,c+.05,9);
   }
  }
  for(const x of [a+.1375,b-.1375]){
   for(const [v,y] of [[toe,0],[landing,storey]]){
    d(x-.075,y,v-.075,x+.075,y+1.0375,v+.075,40);
    d(x-.1,y+1.0375,v-.1,x+.1,y+1.1125,v+.1,9);
    d(x-.05,y+1.1125,v-.05,x+.05,y+1.2,v+.05,55);
   }
   // A continuous polished rail over individual physical balusters.
   const section=z=>[x-.05,z-.105,x+.05,z+.105];
   band(l*storey+.95,(l+1)*storey+.95,steps*2,section(toe),section(landing),40,.61);
  }
  send('stair',l,bay,'Raked walnut handrails');
  h.fit(d,'stair',l,bay,'Oak staircase, turned balusters and inlaid runner');
  const top=h.at(0,0,l+1);
  guard(top,a,b,toe-dir*.0875);
  h.fit(top,'trim',l+1,bay,'Return rail over the foot of the stair');
  for(const x of [a-.075,b+.075]){
   // A full-height hall partition guards the west side of flight one.
   if(!l&&x<a)continue;
   const p=h.at(x,0,l+1,3);
   guard(p,Math.min(toe,landing),Math.max(toe,landing),0);
   h.fit(p,'trim',l+1,bay,'Stairwell balustrade');
  }
 }
}

// The square inscribed in the four canted walls is the tower's own
// elastic plate. Neither the door to the house nor the porch supports it.
function octagon(d,y,Y,m,fill){
 const layer=(z,Z,w)=>{d(-w,y,z,w,Y,Z,m)[8]=fill;};
 layer(-flat,flat,radius);
 for(let i=0;i<21;i++){
  const v=flat+i/16,V=v+1/16,w=radius-(i+.5)/16;
  layer(v,V,w);layer(-V,-v,w);
 }
}

// Two lancets flank the load-bearing stile on each canted face. The
// narrow vertical strips share a positive glass edge around the turn.
// Keep the sash out of the opaque surface fitter so it stays transparent.
function facet(h,l,side){
 const d=h.at(tx,tz,l,side),sash=h.at(tx,tz,l,side);
 const paint=l===1?jade:marine;
 for(let j=0;j<21;j++){
  const x=flat+j/16,X=x+.0625,z=radius-(j+.5)/16;
  const inner=Math.max(flat,z-.3),i=Math.min(j,20-j);
  // The two pilasters against the house terminate at its wall line.
  const face=Math.min(z+.0375,side===3?radius:Infinity);
  function panel(y,Y){
   if(inner<z-.0375)d(x,y,inner,X,Y,z-.0375,8)[8]=.3;
   d(x,y,Math.max(inner,z-.0375),X,Y,face,paint)[8]=.1;
  }
  if(i>=2&&i<=5){
   const sill=l===2?.65:.8125,head=2.3625+(i===3||i===4?.1125:0);
   panel(0,sill);panel(head,height);
   const lite=(y,Y,m)=>{
    const a=sash(x,y,z-.15,X,Y,z-.0625,m);
    if(m!==10&&m!==47)a[8]=.065;
   };
   lite(sill,sill+.0625,31);
   lite(sill+.0625,1.9,10);
   lite(1.9,1.9375,29);
   lite(1.9375,head-.0875,47);
   lite(head-.0875,head,i===3||i===4?32:31);
   for(const v of [sill-.075,head])d(x,v,face,X,v+.075,z+.1375,ivory);
  }else{
   panel(0,height);
   if(i<2||i===6){
    d(x,0,face,X,height,Math.min(z+.1125,side===3?radius:Infinity),ivory);
   }else{
    const a=(i-6)*.1375;
    d(x,1.5-a,face,X,1.5+a,z+.1125,ivory);
    d(x,1.5375-a,z+.1125,X,1.4625+a,z+.1375,i===10?32:honey)[8]=.15;
   }
  }
 }
 const wall=h.fit(d,'wall',l,0,'Canted timber panel and lozenge');
 wall.stock=true;wall.surface=.0625;wall.blend=true;
 h.fit(sash,'sash',l,0,'Paired lancets • garnet crown and blue shoulders');
}

function turret(h){
 const {at,fit}=h;
 // Seat the octagonal plates before fitting the mitred belt to them.
 for(let l=0;l<=3;l++){
  const d=at(tx,tz,l);
  if(!l)octagon(d,grade-oak,-.125,26,.31);
  else octagon(d,-.25,-.125,ivory,.34);
  octagon(d,-.125,0,l===3?8:9,.66);
  fit(d,'slab',l,0,l===3?'Octagonal ring beam':'Octagonal parquet floor');
 }
 for(let l=0;l<3;l++){
  for(const a of [-1,1])for(const b of [-1,1]){
   post(h,tx+a*1.4375,tz+b*1.4375,l,0,.1125,[1.30e6,.84e6,.36e6][l],'Turret oak corner post');
  }
  for(let side=0;side<4;side++){
   if(side!==3){
    const x=tx+[0,radius,0,0][side],z=tz+[radius,0,-radius,0][side];
    elevation(h,x,z,side,l,0,-flat,flat,[[-.7125,.7125,l===2?.525:.65,2.575,'lantern',.87-.11*((side+l)%3)]],
     l===1?marine:jade,'Turret window apron');
   }else{
    // The main wall already provides the jambs on the other side.
    const p=at(tx-radius,tz,l,3);
    for(const x of [-flat,.75])p(x,0,-.225,x+.1875,height,0,40);
    p(-.75,l===2?2.225:2.4,-.225,.75,height,0,ivory);
    fit(p,'wall',l,0,'Tower portal');
   }
   facet(h,l,side);
   // Cut the stringcourse to the actual octagon. Each slope is
   // sampled on the same stations as the wall below it.
   const r=at(tx,tz,l,side);
   if(side!==3){
    r(-flat,height,radius,flat,storey,radius+.075,ivory);
    r(-flat,height+.075,radius+.075,flat,height+.1625,radius+.125,honey)[8]=.16;
   }
   for(let j=0;j<21;j++){
    const x=flat+j/16,z=radius-(j+.5)/16;
    const edge=side===3?Math.min(radius,z+.1875):z+.1875;
    r(x,height,z,x+.0625,storey,Math.min(edge,z+.1375),ivory);
    if(z+.1375<edge)r(x,height+.075,z+.1375,x+.0625,height+.1625,edge,honey)[8]=.16;
   }
   fit(r,'trim',l+1,0,'Tower belt course and ochre bead');
  }
 }
 spire(h);
}

// Loft the eight planes of the flared cap. A band is a horizontal
// rectangle, so each diagonal is laid as narrow tapered gores between
// the hips. The slate fitter joins courses up the pitch, never around
// the corner or across a blast. All its samples are real cuttable stock.
function spire({s,f,at}){
 const centreX=f.x,centreZ=f.z;
 const heel=oak+3*storey;
 // Horizontal stations from the projecting copper drip to the finial.
 // The skirt kicks out twice before it meets the long, steep pitch.
 const rings=[[0,2.425,1],[.0875,2.3625,.975],[.325,2.0625,.85],
              [.85,1.75,.725],[4.05,.425,.175]];
 const steps=[1,4,5,16],gores=14;
 for(let side=0;side<4;side++){
  const runs=[],bands=[];
  function edge(y,r,w,j){
   const a=(r-w)/gores;
   const x=j<0?-w:w+a*j,X=j<0?w:x+a,Z=j<0?r:r-a*j;
   const z=j<0?r-(y===0?.3:.1875):Math.max(w,Z-.3);
   // The outside two gores of every chamfer form raised copper hips.
   const A=X+(j===gores-1?.0375:0),B=Z+(j===0?.0375:0);
   const [u,v,U,V]=[[x,z,A,B],[z,-A,B,-x],[-A,-B,-x,-z],[-B,x,-z,A]][side];
   // Scribe the western return into the gable, clear of its slate.
   const westEnd=x=>x<0?x*Math.min(1,radius/(r+.0375)):x;
   return [centreX+westEnd(u),heel+y,centreZ+v,centreX+westEnd(U),centreZ+V];
  }
  function course(low,high,n,copper){
   const first=runs.length;
   for(let i=0;i<n;i++){
    // The drip is the full width of the plate, even at the corners.
    const t=i===0&&low[1]===heel?0:(i+.5)/n;
    const sample=k=>cell(low[k]+(high[k]-low[k])*t+1e-9),y=j=>cell(low[1]+(high[1]-low[1])*j/n+1e-9);
    const row=[sample(0),y(i),sample(2),sample(3),y(i+1),sample(4),copper?24:slate];
    row[8]=copper?.036:.16;runs.push(row);
   }
   bands.push({first,end:runs.length,low,high});
  }
  for(let j=-1;j<gores;j++){
   const sections=rings.map(([y,r,w])=>edge(y,r,w,j));
   for(let i=0;i<steps.length;i++)
    course(sections[i],sections[i+1],steps[i],!i||j===0||j===gores-1);
  }
  const p=s.add('roof',runs,f,3,{bay:0,tag:'Bell-cast octagonal slate spire'});
  p.stock=true;p.surface=slateProfile(p,{bands});
 }
 const d=at(tx,tz,3);
 cylinder(d,0,4.05,0,.4375,.1125,24,10);
 cylinder(d,0,4.1625,0,.2875,.1375,55,8);
 cylinder(d,0,4.3,0,.18,.175,24,8);
 d(-.0375,4.475,-.0375,.0375,5.625,.0375,29);
 for(const [y,r] of [[4.5,.1125],[4.5625,.1625],[4.6875,.1125]])cylinder(d,0,y,0,r,y===4.5625?.125:.0625,55,6);
 d(-.5,4.8125,-.025,.5,4.85,.025,29);
 d(-.025,4.8125,-.5,.025,4.85,.5,29);
 // Overlap the ends of diagonal strokes by a cell. Each openwork
 // letter has a continuous section right down to the compass arm.
 const cardinal=(p,x,ch)=>letters((a,y,z,b,Y,Z,m)=>p(a,y,z,b,Y+.0125,Z,m),ch,x,4.85,-.0125,.025,55,1,.025);
 cardinal(d,-.425,'W');cardinal(d,.425,'E');
 const ns=at(tx,tz,3,1);
 cardinal(ns,-.425,'S');cardinal(ns,.425,'N');
 d(-.6875,5.225,-.025,.7375,5.275,.025,55);
 for(let i=0;i<5;i++){
  const u=.5125+i*.0625,a=.175-.0375*i;
  d(u,5.25-a,-.0375,u+.0625,5.25+a,.0375,55);
  d(-u,5.25-a,-.0375,-u+.0625,5.25+a,.0375,24);
 }
 cylinder(d,0,5.625,0,.0875,.1,55,6);
 cylinder(d,0,5.725,0,.05,.05,55,5);
 const head=stock(gauges(d.take().concat(ns.take()),'trim'));
 for(const a of head)if(a[6]===24||a[6]===55)a[8]=.045;
 s.add('trim',head,f,3,{bay:0,tag:'Spun copper finial and brass weather vane'});
}

// Horizontal slices through both valleys. At rise t the main eave
// retreats by t and the cross gable narrows by t. They share each cut
// line, including the last course under the copper ridge.
function roofs(h){
 const {at,fit}=h,{band,send}=h.pitch();
 const foot=6.9,run=5.65,peak=foot+run,g=2.4,c=bayX;
 const dx=-3.2625,dw=1.225,base=1.25,spring=2.65,tip=spring+dw;
 // Share the course heights on both sides of every valley. Otherwise
 // the two midpoint samples can own the same cells under a smooth skin.
 const stations=[.225,base,1.325,1.65,g,2.5,spring,3.85,tip];
 const pitch=(a,b,rect,m=slate,fill=.17)=>{
  for(const t of [...stations,b]){
   if(t<=a||t>b)continue;
   band(foot+a,foot+t,Math.ceil((t-a)/.125),rect(a),rect(t),m,fill);
   a=t;
  }
 };
 const north=t=>[west,-6.85+t,east,-6.65+t];
 pitch(0,run,north);
 pitch(0,run,t=>[-11.925,-6.85+t,west,-6.65+t]);
 pitch(0,run,t=>[-12.025,-6.85+t,-11.925,-6.65+t],ivory,.52);
 send('roof',2,1,'North slate pitch and moulded bargeboard');
 const south=(a,b,t)=>[a,4.65-t,b,4.85-t];
 for(const [a,b] of [[0,2.5],[3.85,run]]){
  pitch(a,b,t=>south(-11.925,west,t));
  pitch(a,b,t=>south(-12.025,-11.925,t),ivory,.52);
 }
 pitch(0,g,t=>south(west,c-g-.2+t,t));
 // A second, smaller dormer starts part of the way up the roof.
 // Its window opens directly into the loft, with no slate behind it.
 pitch(0,base,t=>south(c+g+.2-t,east,t));
 pitch(base,g,t=>south(c+g+.2-t,dx-dw-.2,t));
 pitch(g,spring,t=>south(west,dx-dw-.2,t));
 pitch(base,spring,t=>south(dx+dw+.2,east,t));
 pitch(spring,tip,t=>south(west,dx-dw-.2+t-spring,t));
 pitch(spring,tip,t=>south(dx+dw+.2-t+spring,east,t));
 pitch(tip,run,t=>south(west,east,t));
 send('roof',2,4,'Main slate slopes scribed into the valleys');
 for(const sign of [-1,1]){
  const cheek=t=>{
   const x=dx+sign*(dw-Math.max(0,t-spring));
   return [sign<0?x-.2:x,4.65-t,sign<0?x:x+.2,3.6];
  };
  pitch(base,spring,cheek,marine,.065);
  pitch(spring,tip,t=>{const r=cheek(t);r[3]=r[1]+.3125;return r;},24,.025);
  pitch(spring,tip,t=>{const r=cheek(t);r[1]+=.3125;r[3]=3.7875;return r;});
  pitch(spring,tip,t=>{const r=cheek(t);r[1]=3.7875;r[3]=3.8875;return r;},ivory,.6);
 }
 pitch(spring,tip,t=>[dx-tip+t,3.4,dx+tip-t,3.6],honey,.105);
 send('roof',2,5,'Loft dormer cheeks and slate valleys');
 const hood=at(dx,3.6,2),sill=.6+base;
 hood(-dw,sill,-.2,dw,sill+.1,0,ivory);
 hood(-dw,sill+1.3,-.2,dw,sill+1.4,0,ivory);
 for(const u of [-dw,.9]){
  hood(u,sill+.1,-.2,u+.325,sill+1.3,0,jade)[8]=.056;
  hood(u+.075,sill+.1,0,u+.25,sill+1.3,.075,ivory);
 }
 hood(-1.425,sill-.075,0,1.425,sill+.0625,.1875,ivory);
 hood(-1.425,sill+1.4,0,1.425,sill+1.475,.175,ivory);
 hood(-.2,sill+1.65,0,.2,sill+2.075,.075,jade)[8]=.22;
 hood(-.1125,sill+1.7375,.075,.1125,sill+1.9875,.1125,ivory);
 hood(-.0625,sill+1.7875,.1125,.0625,sill+1.9375,.1375,claret);
 hood(-.2,.6+tip,4.7-tip-3.6,.2,.6875+tip,.2875,43);
 fit(hood,'wall',2,5,'Gilt and bottle-green dormer surround');
 windowBay(h,hood,2,5,-.9,.9,sill+.1,sill+1.3,'pair',.83);
 for(const sign of [-1,1]){
  function slope(t,z,Z,width=.2){
   const x=c+sign*(g-t);
   return [sign<0?x-width:x,z,sign<0?x:x+width,Z];
  }
  pitch(0,g,t=>slope(t,4.65-t,4.9625-t),24,.025);
  pitch(0,g,t=>slope(t,4.9625-t,5.575));
  pitch(0,g,t=>slope(t,5.575,5.7),ivory,.6);
  pitch(0,g,t=>slope(t,5.7,5.7625,.0625),jade,.22);
  send('roof',2,3,'Cross gable with swept valley and two-colour rake');
 }
 const d=at();
 d(-12.025,peak,-1.2125,east,peak+.0875,-.7875,43);
 d(-12.025,peak+.0875,-1.075,east,peak+.1625,-.925,24)[8]=.038;
 // Cast-iron ridge cresting, with taller gilt stops over the verges.
 for(let i=0;i<32;i++){
  const u=-11.8+i*.3875,v=i===0||i===31?.675:.325;
  d(u-.025,peak+.1625,-1.025,u+.025,peak+v,-.975,29);
  d(u-.05,peak+v,-1.05,u+.05,peak+v+.0625,-.95,i%31?29:55);
 }
 d(-11.8,peak+.2375,-1.025,.2125,peak+.275,-.975,29);
 d(c-.2,foot+g,4.7-g,c+.2,foot+g+.0875,5.7625,43);
 d(c-.0625,foot+g+.0875,4.7-g,c+.0625,foot+g+.15,5.7625,24)[8]=.06;
 fit(d,'trim',2,3,'Copper ridge rolls');
 // The side gables have different openings. The eastern one is the
 // full-height walk into the lantern room, directly off the top stair.
 for(const side of [-1,1]){
  const a=side<0?west:east-.25,b=a+.25;
  const z=side<0?-2.775:1.45,Z=side<0?-.325:2.95;
  const high=side<0?2.5:1.65;
  pitch(0,high,t=>[a,-6.65+t,b,z],marine,.058);
  pitch(0,high,t=>[a,Z,b,4.65-t],marine,.058);
  pitch(high,run,t=>[a,-6.65+t,b,4.65-t],marine,.058);
  send('wall',2,side<0?0:2,'Fitted blue gable end');
  d(a,6.3,back+.25,b,foot,z,8)[8]=.27;
  d(a,6.3,Z,b,foot,front-.25,8)[8]=.27;
  if(side<0)d(a,6.3,z,b,foot,Z,8)[8]=.27;
  fit(d,'wall',2,side<0?0:2,'Knee wall beside the gable');
  if(side<0){
   const sash=at(west,0,2,3);
   windowBay(h,sash,2,0,z,Z,.6,3.1,'triplet',.8);
  }
  const q=at(side<0?west:east,-1,2,side<0?3:1);
  q(-.525,3.8375,0,.525,4.7375,.0625,40);
  for(let j=0;j<6;j++)q(-.4625,3.9+j*.1375,.0625,.4625,3.9625+j*.1375,.1375,ivory);
  q(-.64,3.7375,0,.64,3.8375,.175,ivory);
  q(-.64,4.7375,0,.64,4.8375,.175,honey);
  fit(q,'trim',2,side<0?0:2,'Louvred loft vent');
 }
 // A small divided light and a fan of gingerbread below the finial.
 const half=.625,low=.225,high=1.325;
 const face=(a,b)=>[a,5.05,b,5.3];
 pitch(0,low,t=>face(c-g+t,c+g-t),jade,.065);
 pitch(low,high,t=>face(c-g+t,c-half),jade,.065);
 pitch(low,high,t=>face(c+half,c+g-t),jade,.065);
 pitch(high,g,t=>face(c-g+t,c+g-t),jade,.065);
 send('wall',2,3,'Triangular shingle tympanum');
 windowBay(h,at(c,5.3,2),2,3,-half,half,.6+low,.6+high,'jewel',.91);
 for(const k of [-3,-2,-1,0,1,2,3]){
  const edge=(x,w)=>[c+x-w,5.3,c+x+w,5.4];
  const H=.72-Math.abs(k)*.1375;
  band(foot+1.49,foot+1.49+H,Math.ceil(H/.05),edge(k*.045,.0225),edge(k*.1625,.0425),k%2?ivory:honey,.3);
 }
 send('trim',2,3,'Sunburst in the pediment');
 // Box out the projecting pediment over the square bay. The break
 // above the windows is a true hollow attic, open into the study.
 for(const [x,X] of [[west,c-g],[c+g,east]]){
  d(x,6.3,4.25,X,foot,front,8)[8]=.24;
  d(x,6.3,front,X,foot,front+.0375,jade)[8]=.12;
 }
 d(west,6.3,back,east,foot,back+.25,8)[8]=.24;
 d(west,6.3,back-.0375,east,foot,back,honey)[8]=.13;
 for(const x of [c-g,c+g-.2])d(x,6.3,front,x+.2,foot,bayFront,8)[8]=.21;
 d(c-g,6.3,5.05,c+g,foot,bayFront,8)[8]=.24;
 for(const [x,X] of [[c-g,c-bayHalf],[c+bayHalf,c+g]])d(x,6.175,front,X,6.3,bayFront,ivory);
 d(c-g,6.3,bayFront,c+g,foot,bayFront+.0375,marine)[8]=.12;
 fit(d,'wall',2,3,'Bay overhang and attic wall plates');
 for(const [a,b,z,side] of [[west,c-g,front,0],[c+g,east,front,0],[-east,-west,back,2],[c-g,c+g,bayFront,0]]){
  const p=at(0,z,2,side);
  p(a,.475,.0375,b,.6,.25,ivory);
  p(a,.3875,.0375,b,.475,.1125,honey)[8]=.2;
  p(a,0,.0375,b,.1125,.1375,ivory);
  const n=Math.ceil((b-a)/.41);
  for(let j=0;j<n;j++){
   const x=a+(b-a)*(j+.5)/n;
   p(x-.0625,.25,.0375,x+.0625,.3875,.175,ivory);
   p(x-.0375,.15,.0375,x+.0375,.25,.1125,ivory);
  }
  fit(p,'trim',2,3,'Bracketed frieze and boxed soffit');
 }
 const v=at(c,5.55,2);
 v(-.0625,3.15,-.0625,.0625,3.9,.0625,ivory);
 v(-.1,3.45,-.1,.1,3.55,.1,honey);
 cylinder(v,0,3.9,0,.1125,.1375,55,6);
 fit(v,'trim',2,3,'Gable pendant and finial');
}

function chimney(h){
 const {at,fit}=h;
 const d=at();
 // Step the corbels out above the porch flashing. Each lift of the
 // stack belongs to its own floor and can fall with that diaphragm.
 for(const [l,y,Y] of [[0,grade-oak,2.9],[1,2.9,6.05],[2,6.05,11.55]]){
  d(-12.05,y,.95,west,Y,2.15,7)[8]=.47;
  for(const z of [.95,1.975])d(-12.1125,y,z,-12.05,Y,z+.175,26);
  fit(d,'wall',l,3,'Flemish bond flue');
 }
 for(let j=0;j<4;j++){
  const w=j*.0375;
  d(-12.1125-w,11.55+j*.125,.95-w,west+w,11.675+j*.125,2.15+w,j%2?26:7);
 }
 d(-12.275,12.05,.8,-11.3375,12.175,2.3,28);
 for(const z of [1.2375,1.8625]){
  cylinder(d,-11.8,12.175,z,.175,.5,13,8);
  cylinder(d,-11.8,12.675,z,.2125,.125,26,8,.1125);
  d(-11.875,12.675,z-.075,-11.725,12.6875,z+.075,19);
 }
 fit(d,'wall',2,3,'Corbelled chimney and twin terracotta pots');
}

const porchX=[-13.55,-10.425,-7.25,-4.8,-2.575,-.35],porchZ=[-4,-1.2,1.625,4.475,7.3];

function spindleBay(h,x,z,side,width,gap,bay){
 const d=h.at(x,z,0,side),a=.1375,b=width-.1375;
 // A veranda bay is drawn either along +X or along +Z. Loft short
 // square sections through the turned necks and the pierced brackets.
 const section=(u,U,r)=>side?[x-r,z+u,x+r,z+U]:[x+u,z-r,x+U,z+r];
 const {band,send}=h.pitch();
 if(!gap){
  // Cut ventilating slots through the dark skirt between the masonry
  // piers. Both flights retain the full depth of the first deck board.
  d(.2,-.4875,-.075,width-.2,-.45,.025,jade)[8]=.17;
  d(.2,-.25,-.075,width-.2,-.1875,.025,jade)[8]=.17;
  const slots=Math.round((width-.4)/.15);
  for(let j=0;j<slots;j++){
   const u=.2+j*(width-.4)/slots;
   d(u,-.45,-.05,u+.1,-.25,0,ivory);
  }
  h.fit(d,'trim',0,bay,'Vented cedar lattice between brick piers');
  for(const [y,Y,r,m] of [[.15,.2375,.05,ivory],[.875,.95,.0625,ivory],
   [.95,.975,.0875,jade],[.975,1.0125,.0875,40]]){
   const inset=y===.15?.1125:a,edge=section(inset,width-inset,r);
   band(y,Y,1,edge,edge,m,m===jade?.15:1);
  }
  const n=Math.round((b-a)/.1875);
  const turns=[[.2375,.05],[.3375,.05],[.45,.01875],[.525,.05],
               [.5875,.05],[.6625,.01875],[.775,.05],[.875,.05]];
  for(let i=0;i<n;i++){
   const u=a+(i+.5)*(b-a)/n,ring=r=>section(u-r,u+r,r);
   for(let j=1;j<turns.length;j++){
    const [y,r]=turns[j-1],[Y,R]=turns[j];
    const bead=j===4;
    band(y,Y,1,ring(r),ring(R),bead?(i%2?jade:honey):ivory,bead?.19:.8);
   }
  }
  send('trim',0,bay,'Turned spindle balustrade');
 }
 const p=h.at(x,z,0,side);
 p(.1625,2.3625,-.0625,width-.1625,2.45,.0625,jade)[8]=.18;
 p(.1625,2.3875,.0625,width-.1625,2.4125,.0875,honey)[8]=.18;
 // Curved spandrels run from the shoulder to the cornice. The pierced
 // space inside each one is open all the way through, even at the entry.
 const sweep=[[1.8,.075,.1625],[2.0875,.125,.225],[2.25,.3,.425],[2.3625,.575,.725]];
 for(const sign of [-1,1]){
  const end=(l,r)=>sign<0?section(l,r,.05):section(width-r,width-l,.05);
  for(let j=1;j<sweep.length;j++){
   const [y,l,r]=sweep[j-1],[Y,L,R]=sweep[j];
   band(y,Y,j===1?3:5,end(l,r),end(L,R),ivory,.76);
  }
  const u=sign<0?.25:width-.25;
  p(u-.0375,2.1875,-.0375,u+.0375,2.3625,.0375,ivory);
  p(u-.0625,2.2375,-.05,u+.0625,2.3125,.05,honey)[8]=.15;
 }
 send('trim',1,bay,'Swept veranda spandrels');
 const n=Math.max(1,Math.round((width-1.45)/.1875));
 for(let j=0;j<n;j++){
  const u=.725+(width-1.45)*(j+.5)/n,y=gap?2.275:2.2125+.05*(j%2);
  p(u-.025,y+.0625,-.025,u+.025,2.3625,.025,ivory);
  p(u-.05,y,-.05,u+.05,y+.0625,.05,ivory);
  p(u-.025,y-.0375,-.025,u+.025,y,.025,honey)[8]=.19;
 }
 h.fit(p,'trim',1,bay,'Scroll brackets and pendant fretwork');
}

function porch(h){
 const {at,fit}=h,d=at();
 const left=-13.825,right=-.125,lip=7.525;
 // L-shaped tongue-and-groove deck. Stop at the real bay, chimney
 // and window stool instead of running another floor through the wall.
 function deck(a,z,b,Z){
  d(a,-.1875,z,b,-.0625,Z,8)[8]=.38;
  d(a,-.0625,z,b,0,Z,9);
 }
 deck(left,-4.25,west,front);
 deck(left,front,bayX-bayHalf,lip);
 deck(bayX-bayHalf,bayFront,bayX+bayHalf,lip);
 deck(bayX+bayHalf,front,right,lip);
 fit(d,'slab',0,0,'L-shaped fir porch deck');
 const frontRow=porchX.map(x=>[x,7.3]),sideRow=porchZ.slice(0,-1).map(z=>[-13.55,z]);
 const inside=[[-11.825,-4],[-11.825,-1.2],[-11.825,3.625],[-10.9,4.725],[-6.55,4.725],[-3.5,4.725],[-.35,4.725]];
 // The cap joints take only the skirt and cornice. The long hip
 // puts its highest reaction on the first (south-west) column.
 const joints=[.25,.23,.215,.2,.185,.175, .16,.18,.205,.23, .15,.17,.21,.215,.19,.17,.15];
 let joint=0;
 for(const [outer,row] of [[true,frontRow.concat(sideRow)],[false,inside]]){
  for(const [x,z] of row){
   const bay=z>4.5?0:1,t=outer?2.45:2.775;
   const q=at(x,z);
   q(-.175,grade-oak,-.175,.175,-.25,.175,26);
   q(-.2,-.25,-.2,.2,-.1875,.2,28);
   fit(q,'beam',0,bay,'Porch brick pier');
   post(h,x,z,0,bay,.075,joints[joint++]*1e6,'Painted cedar veranda column',t,ivory);
   for(const [y,Y,r,m] of [[0,.15,.1625,jade],[.15,.8625,.1125,ivory],[.8625,.975,.1375,honey],
    [.975,1.0625,.125,jade],[1.0625,1.225,.1,ivory],[t-.4,t-.3125,.1125,honey],
    [t-.3125,t-.225,.1,jade],[t-.225,t-.075,.1375,ivory],[t-.075,t,.1625,ivory]]){
    q(-r,y,-r,r,Y,r,m)[8]=m===ivory?.7:.18;
   }
   fit(q,'trim',0,bay,'Veranda plinth, collar and capital');
  }
 }
 for(let i=1;i<porchX.length;i++)spindleBay(h,porchX[i-1],7.3,0,porchX[i]-porchX[i-1],i===3,0);
 for(let i=1;i<porchZ.length;i++)spindleBay(h,-13.55,porchZ[i-1],3,porchZ[i]-porchZ[i-1],false,1);
 spindleBay(h,-.35,4.725,3,2.575,false,0);
 for(const [x,z,X,Z] of [[left,7.15,right,7.45],[-13.7,-4.25,-13.4,7.15]]){
  d(x,2.45,z,X,2.625,Z,ivory);
 }
 fit(d,'beam',1,0,'Veranda eave beam');
 // Folded copper rainwater goods. Leave the top of the channel open
 // and tuck the two leaders behind the outside corner posts.
 for(const [x,z,side,w] of [[left,7.675,0,right-left],[-13.975,-4.425,3,12.1]]){
  const gutter=at(x,z,0,side);
  gutter(0,2.5375,-.0375,w,2.625,0,24)[8]=.04;
  gutter(0,2.5125,-.0375,w,2.5375,.1,24)[8]=.06;
  gutter(0,2.5375,.075,w,2.6125,.1,24)[8]=.06;
  gutter(0,2.6125,.0625,w,2.6375,.1125,24)[8]=.045;
  const n=Math.ceil(w/.95);
  for(let j=0;j<n;j++){
   const u=(j+.5)*w/n;
   gutter(u-.025,2.4875,-.2375,u+.025,2.5125,.1125,29);
   gutter(u-.025,2.5125,.1,u+.025,2.6125,.125,29);
  }
  fit(gutter,'trim',1,side?1:0,'Rolled copper eaves gutter and iron straps');
 }
 for(const x of [-13.55,-.35]){
  const pipe=at(x,7.7);
  pipe(-.0625,2.4,-.0625,.0625,2.5125,.0625,24)[8]=.056;
  pipe(-.05,grade-oak+.125,-.05,.05,2.4,.05,24)[8]=.052;
  for(const y of [.25,1.95])pipe(-.025,y,-.325,.025,y+.05,-.05,29)[8]=.07;
  pipe(-.05,grade-oak+.025,-.05,.05,grade-oak+.125,.25,24)[8]=.052;
  fit(pipe,'trim',0,0,'Copper rain leader and shoe');
 }
 d(-11.95,2.775,-4.25,-11.7,3.075,4.5,8);
 d(west,2.775,4.6,bayX-bayHalf-.025,3.075,4.85,8);
 d(bayX+bayHalf+.025,2.825,4.6,right,3.075,4.85,8);
 for(const [x,X] of [[bayX+bayHalf+.025,-6.125],[-3.875,right]])d(x,2.775,4.6,X,2.825,4.85,8);
 const {band,send}=h.pitch();
 // The two roof planes change length along the shared mitred hip.
 const y=2.625,H=3.1125;
 const hip=(u,v)=>band(y,H,16,u,v,slate,.13);
 const a=bayX-bayHalf,b=bayX+bayHalf;
 hip([-13.975,7.225,a,7.675],[west-.375,4.5,a,4.95]);
 hip([b,7.225,right,7.675],[b,4.5,right,4.95]);
 const top=y+(H-y)*(7.225-bayFront)/(7.225-front);
 band(y,top,12,[a,7.225,b,7.675],[a,bayFront,b,bayFront+.45],slate,.13);
 send('roof',1,0,'Slate veranda skirt around the projecting bay');
 hip([-13.975,2.15,-13.6,7.225],[west-.375,2.15,west,4.5]);
 hip([-13.975,-4.425,-13.6,.95],[west-.375,-4.425,west,.95]);
 const mid=y+(H-y)*(13.6-12.1125)/(13.6+west);
 band(y,mid,12,[-13.975,.95,-13.6,2.15],[-12.4875,.95,-12.1125,2.15],slate,.13);
 send('roof',1,1,'Side veranda slate and chimney flashing');
 fit(d,'beam',1,1,'Veranda wall plate');
 // Two .35 m treads lead to the full-depth third step on the deck.
 for(let j=0;j<2;j++){
  const z=lip+.35*j,t=-(j+1)*rise;
  d(-7.15,grade-oak,z,-4.9,t-.05,z+.35,26);
  d(-7.1875,t-.05,z,-4.8625,t,z+.35,28);
  const v=-4.25-.35*j;
  d(-13.4125,grade-oak,v-.35,-11.875,t-.05,v,26);
  d(-13.45,t-.05,v-.35,-11.8375,t,v,28);
 }
 fit(d,'stair',0,0,'Bluestone porch steps');
 d(-7.15,grade-oak,lip+.7,-4.9,grade-oak+.025,11.9,21);
 for(const x of [-7.275,-4.9])d(x,grade-oak,lip+.7,x+.1125,grade-oak+.025,11.9,26);
 fit(d,'slab',0,0,'Garden path clear of the swings');
}

// Room pens face towards a person using the piece of furniture.
function table(d,w,depth,y,wood=40){
 const a=w/2,b=depth/2;
 for(const x of [.1125-a,a-.1125])for(const z of [.1125-b,b-.1125]){
  d(x-.0375,0,z-.0375,x+.0375,y-.18,z+.0375,40);
  d(x-.055,.075,z-.055,x+.055,.1375,z+.055,9);
 }
 d(.0625-a,y-.18,.0625-b,a-.0625,y-.075,b-.0625,40)[8]=.19;
 d(-a,y-.075,-b,a,y-.025,b,wood);
 d(.025-a,y-.025,.025-b,a-.025,y,b-.025,9);
}

function chair(d,cloth=claret){
 for(const x of [-.2125,.1625])for(const z of [-.2,.15])d(x,0,z,x+.05,.425,z+.05,40);
 d(-.2375,.425,-.225,.2375,.4625,.225,9);
 d(-.225,.4625,-.1625,.225,.525,.2125,cloth);
 for(const x of [-.2125,.1625])d(x,.4625,-.2125,x+.05,1.0375,-.1625,40);
 for(const x of [-.1,0,.1])d(x-.01875,.4625,-.2125,x+.01875,.925,-.175,9);
 d(-.2125,.925,-.2125,.2125,1.0375,-.15,40);
 d(-.1625,1.0375,-.2125,.1625,1.0875,-.15,9);
}

function settee(d,n,cloth){
 const a=.3375*n+.15;
 for(const x of [.1125-a,a-.1125])for(const z of [-.3,.3])d(x-.05,0,z-.05,x+.05,.175,z+.05,40);
 d(-a,.175,-.425,a,.2875,.425,40);
 d(-a,.2875,-.425,a,.8375,-.2625,cloth);
 for(const x of [-a,a-.15]){
  d(x,.2875,-.2625,x+.15,.6125,.425,cloth);
  d(x-.025,.6125,-.2625,x+.175,.7125,.4625,cloth);
  d(x+.025,.7125,-.2625,x+.125,.7625,.4125,cloth);
  d(x+.0125,.3125,.425,x+.1375,.6,.45,40);
  d(x+.05,.425,.45,x+.1,.475,.475,55);
 }
 for(let j=0;j<n;j++){
  const x=.15-a+j*.675;
  d(x,.2875,-.2625,x+.6625,.4875,.425,cloth);
  d(x+.025,.4875,-.2625,x+.6375,.9125,-.15,cloth);
  d(x+.05,.9125,-.375,x+.6125,.9625,-.1875,cloth);
  for(const u of [.175,.475])for(const y of [.5875,.7875])d(x+u,y,-.15,x+u+.0375,y+.0375,-.1375,40);
  d(x+.0375,.3125,.425,x+.625,.3375,.4375,39);
 }
 d(-a,.8375,-.425,a,.9,-.3875,40);
}

function drawers(d,w,H,n){
 const a=w/2;
 d(-a+.0625,0,-.1625,a-.0625,.1125,.1625,40);
 d(-a,.1125,-.2125,a,H-.05,.2125,8);
 const pitch=(H-.1875)/n;
 for(let i=0;i<n;i++){
  const y=.125+i*pitch;
  d(-a+.0375,y,.2125,a-.0375,y+pitch-.0125,.25,40);
  for(const x of w>.9?[-w*.26,w*.26]:[0])d(x-.05,y+pitch*.45,.25,x+.05,y+pitch*.45+.0375,.2875,55);
 }
 d(-a-.0375,H-.05,-.25,a+.0375,H,.2875,9);
}

function light(h,x,z,l,bay,arms=false){
 const d=h.at(x,z,l);
 cylinder(d,0,height-.05,0,.1625,.05,55,6);
 const y=arms?2.21:2.53;
 d(-.025,y,-.025,.025,height-.05,.025,55);
 if(arms){
  d(-.5125,y,-.025,.5125,y+.05,.025,55);
  d(-.025,y,-.5125,.025,y+.05,.5125,55);
  d(-.075,y-.125,-.075,.075,y,.075,55);
 }
 for(const [x,z] of arms?[[-.5,0],[.5,0],[0,-.5],[0,.5]]:[[0,0]]){
  const r=arms?.1:.1625;
  d(x-r,y+.05,z-r,x+r,y+.1,z+r,55);
  d(x-r,y+.1,z-r,x+r,y+.225,z+r,18)[10]=4;
  d(x-r+.025,y+.225,z-r+.025,x+r-.025,y+.2625,z+r-.025,18)[10]=4;
 }
 h.fit(d,'fixture',l+1,bay,arms?'Brass chandelier and opal tulips':'Opaline ceiling light');
}

function hearth(h){
 const d=h.at(-11.2125,1.55,0,1);
 d(-.9375,0,0,.9375,.0875,.85,20);
 d(-.6,.0875,0,.6,1.1125,.075,19);
 for(const x of [-.875,.6]){
  d(x,.0875,0,x+.275,1.1625,.475,26);
  d(x-.0375,.0875,.475,x+.3125,.2375,.575,40);
  d(x+.025,.2375,.475,x+.25,1.025,.525,9);
  d(x-.025,1.025,.475,x+.3,1.1625,.575,40);
 }
 d(-.875,1.1125,0,.875,1.325,.475,7);
 d(-.975,1.325,0,.975,1.4125,.6125,40);
 for(let j=0;j<9;j++){
  const x=-.5625+.125*j;
  d(x,1.15,.475,x+.1125,1.275,.5,j%2?jade:45);
 }
 for(const x of [-.3625,.3125])d(x,.0875,.0875,x+.05,.2125,.5875,29);
 fireLog(d,0,.2125,.25,1,true);fireLog(d,0,.2125,.4,.88);fireLog(d,0,.3375,.325,.7);
 h.fit(d,'wall',0,3,'Tiled parlor fireplace, mantel and split oak');
 const print=h.at(west+.25,1.55,0,1,1.5125);
 coastalPrint(print,1.475,1.025,true);
 h.fit(print,'trim',0,3,'Montauk Point over the mantel');
}

function parlor(h){
 const {at,furnish}=h;
 hearth(h);
 const rug=at(-8.875,1.3875);
 bedRug(rug,-1.175,-1.525,1.175,1.525,claret);
 furnish(rug,0,3,'Aubusson carpet',18);
 const couch=at(-6.975,.725,0,3);
 settee(couch,3,claret);furnish(couch,0,3,'Buttoned oxblood settee',82);
 const low=at(-8.825,1.375,0,0,.025);
 table(low,.85,1.6,.4875);coffeeTable(low,.025,.4875,-.25,35,34);
 furnish(low,0,3,'Open album and coffee on the parlor table',32);
 const seat=at(bayX,4.675,0,2);
 drawers(seat,2.75,.3875,1);
 for(let i=-1;i<=1;i++)seat(i*.9-.4375,.3875,-.2375,i*.9+.4375,.4875,.2875,46);
 furnish(seat,0,3,'Cushioned bay window seat',58);
 const arm=at(-10.375,3.4125,0,2);
 settee(arm,1,46);furnish(arm,0,3,'Parlor reading chair',32);
 const lamp=at(-10.9625,3.9875);
 floorLamp(lamp,0,0,13);furnish(lamp,0,3,'Pleated standard lamp',8);
 light(h,-8.825,1.35,0,3,true);
}

function musicRoom(h){
 const {at,furnish}=h,p=at(-9.8625,-1.15,0,2);
 // An upright with an exposed keyboard, brass pedals and sheet music
 // on a real ledge. The bench remains separate when the piano is hit.
 p(-.825,0,0,.825,.1125,.5,40);
 p(-.8,.1125,0,.8,1.325,.3,40);
 p(-.85,1.325,-.0125,.85,1.4,.3625,8);
 p(-.825,.6875,.3,.825,.7625,.6875,40);
 for(const x of [-.8,.7]){
  p(x,.1125,.3,x+.1,.6875,.6125,8);
  p(x,.7625,.3,x+.1,.8875,.6875,40);
 }
 for(let j=0;j<42;j++){
  const x=-.6875+1.375*j/42;
  p(x,.7625,.3,x+1.375/42,.8,.65,ivory);
  if(j%7!==2&&j%7!==6)p(x+.0125,.8,.3,x+.0375,.8375,.5125,29);
 }
 for(const x of [-.1125,0,.1125])p(x,.1125,.3,x+.0625,.1625,.525,55);
 p(-.4375,.9,.3,.4375,.9375,.4125,9);
 for(const x of [-.3375,.0125]){
  p(x,.9375,.3125,x+.325,1.225,.35,57);
  for(let j=0;j<4;j++)p(x+.0375,1.0125+.05*j,.35,x+.2875,1.025+.05*j,.3625,40);
 }
 furnish(p,0,0,'Walnut upright piano and open score',246);
 const bench=at(-9.8625,-2.2125);
 table(bench,.975,.45,.45);bench(-.45,.45,-.2,.45,.525,.2,46);
 furnish(bench,0,0,'Piano stool',17);
 const books=at(-6.425,-2.5125,0,3);
 library(books,2.225,12);furnish(books,0,0,'Bound scores and family library',168);
 const reading=at(-9.95,-5.2625);
 settee(reading,2,46);furnish(reading,0,0,'Library loveseat',62);
 const lamp=at(-10.9875,-5.4875);
 floorLamp(lamp,0,0,5);furnish(lamp,0,0,'Brass floor lamp',9);
 const stand=at(-8.3875,-5.2875);
 table(stand,.7625,.775,.6375);houseplant(stand,0,.6375,0,35);
 furnish(stand,0,0,'Fern on a walnut stand',20);
 light(h,-8.8125,-3.6,0,0);
}

function meals(h){
 const {at,furnish}=h;
 const kitchen=at(-1.6875,-6.2125);
 // Offset the free-standing island and its stools together so the
 // kitchen door has a clear 1.2 m aisle all the way to the range.
 kitchenSet((x,y,z,X,Y,Z,m)=>{
  const shift=z>1.75?.55:0;
  return kitchen(x+shift,y,z,X+shift,Y,Z,m);
 },0,0,0);
 fridgeNotes(kitchen,-1.675,1.4,.7);
 furnish(kitchen,0,2,'Shaker kitchen, range, refrigerator and sink island',684);
 const coffee=at(-1.55,-5.875,0,0,.9125);
 coffeeMaker(coffee,35);coffeeCup(coffee,.2875,0,.0875,34);
 furnish(coffee,0,2,'Glass coffeepot and breakfast cup',7);
 const towel=at(-1.0375,-5.5,0,0,.7);
 teaTowel(towel,claret);h.fit(towel,'trim',0,2,'Embroidered tea towel');
 for(const x of [-1.9,-.825])light(h,x,-3.775,0,2);
 const x=-1.6125,z=.6625,d=at(x,z);
 table(d,1.175,1.875,.775);
 d(-.1375,.775,-.9,.1375,.7875,.9,39);
 for(const k of [-1,1]){
  for(const v of [-.475,.475]){
   const u=k*.3625;
   cylinder(d,u,.775,v,.1625,.025,34,6);
   cylinder(d,u,.8,v,.1125,.0125,45,5);
   for(const a of [-.2,.2])d(u-.0125,.775,v+a-.0125,u+.125,.8,v+a+.0125,54);
   const q=at(x+k*.925,z+v,0,k<0?1:3);
   chair(q);furnish(q,0,5,'Dining chair with pierced back',10);
  }
  const v=k*.625;
  d(-.0875,.7875,v-.0875,.0875,.825,v+.0875,55);
  d(-.025,.825,v-.025,.025,1.05,v+.025,55);
  d(-.05,1.05,v-.05,.05,1.1,v+.05,55);
  d(-.025,1.1,v-.025,.025,1.275,v+.025,39);
 }
 furnish(d,0,5,'Dining table set for four with brass candlesticks',92);
 const bowl=at(x,z,0,0,.7875);
 fruitBowl(bowl,34);furnish(bowl,0,5,'Porcelain bowl of apples',3);
 const buffet=at(-1.625,3.9375,0,2);
 drawers(buffet,2.2,.6,2);houseplant(buffet,.725,.6,0,34);
 furnish(buffet,0,5,'Oak sideboard and potted ivy',71);
 light(h,x,z,0,5,true);
 light(h,-5,2.9,0,4);light(h,-5,-5.25,0,1);
}

function bedroom(h,main){
 const {at,furnish}=h,side=main?0:2,bay=main?3:0,z=main?-.85:-1.15;
 const x=bayX,w=main?1:.7875,cloth=main?claret:marine;
 const d=at(x,z,1,side);
 d(-w,.1875,0,w,.35,2.2125,40);
 d(-w+.0875,.35,.1,w-.0875,.575,2.1125,39);
 d(-w+.0875,.35,0,w-.0875,1.25,.1,8);
 d(-w+.15,.6625,.1,w-.15,1.1875,.1375,40);
 d(-w+.0875,.35,2.1125,w-.0875,.6875,2.2125,8);
 for(const u of [-w+.15,.0625]){
  d(u,.575,.1875,u+w-.2125,.7,.5875,ivory);
  d(u+.05,.7,.225,u+w-.2625,.7375,.55,39);
 }
 // Quilt blocks are laid alongside each other, with a contrasting
 // folded sheet at the head and a fringed throw at the foot.
 for(let j=0;j<4;j++)for(let i=0;i<6;i++){
  const dx=(w-.0875)/3,u=.0875-w+i*dx,v=.6625+j*.3625;
  d(u,.575,v,u+dx,.6625,v+.3625,(i+j)%3?cloth:46)[8]=.035;
 }
 d(-w+.0875,.6625,.6625,w-.0875,.7,.9,39);
 d(-w+.0875,.6625,1.7375,w-.0875,.725,2.025,main?46:39);
 for(const u of [-w,w-.0875])for(const v of [0,2.1125]){
  const y=main?2.175:v?.725:1.2875;
  d(u,0,v,u+.0875,y,v+.1,40);
  d(u-.025,y,v-.025,u+.1125,y+.1125,v+.125,9);
  d(u+.0125,y+.1125,v+.025,u+.075,y+.2,v+.0875,55);
 }
 if(main){
  for(const u of [-w,w-.0875])d(u,2.0875,.1,u+.0875,2.175,2.1125,40);
  for(const v of [0,2.1125]){
   d(-w+.0875,2.0875,v,w-.0875,2.175,v+.1,40);
   d(-w+.0875,1.925,v,w-.0875,2.0875,v+.05,39)[10]=7;
  }
 }
 furnish(d,1,bay,main?'Walnut four-poster and patchwork quilt':'Guest sleigh bed and blue quilt',main?141:90);
 for(const k of [-1,1]){
  const u=x+k*(w+.4125),p=at(u,z+(main?.3:-.3),1,side);
  drawers(p,.55,.575,2);readingLamp(p,0,.575,0,k<0?2:5,1);
  furnish(p,1,bay,'Bedside chest and reading lamp',26);
 }
 const carpet=at(x,z,1,side);
 bedRug(carpet,-1.4125,2.3125,1.4125,3.4375,cloth);
 furnish(carpet,1,bay,'Bound bedside rug',9);
 const press=at(-6.4125,main?.825:-2.7,1,3);
 closet(press,1.6,cloth);furnish(press,1,bay,'Linen press with shoes and hanging clothes',116);
 const chest=at(-10.9,main?1.525:-2.1,1,1);
 drawers(chest,1.35,.875,4);
 houseplant(chest,-.425,.875,0,34);
 chest(.1125,.875,-.1,.4625,.9375,.15,39);
 chest(.1375,.9375,-.0875,.475,1,.15,46);
 furnish(chest,1,bay,'Tallboy with folded linen',63);
 if(main){
  const glass=at(west+.25,1.525,1,1);
  mirror(glass,.5375,1.125,2.2125,0,55);
  h.fit(glass,'trim',1,3,'Gilt bedroom mirror');
  const q=at(x,4.675,1,2);
  drawers(q,2.6,.4,2);q(-1.3,.4,-.2375,1.3,.4875,.25,39);
  furnish(q,1,3,'Window seat and blanket chest',64);
 }
 light(h,x,main?2.3875:-4.4625,1,bay);
}

function powderRoom(h){
 const d=h.at(-.55,-4.4,1,2);
 drawers(d,.9125,.7625,2);
 d(-.5125,.7625,-.2375,.5125,.825,.3125,34);
 d(-.3375,.825,-.05,.3375,.8375,.25,36);
 d(-.0375,.825,-.175,.0375,1.0625,-.1125,54);
 d(-.0375,1.0625,-.175,.0375,1.1125,.075,54);
 h.furnish(d,1,2,'Porcelain washstand',50);
 const q=h.at(-.55,-4.1,1,2);
 mirror(q,.45,1.2125,2.125,0,55);
 h.fit(q,'trim',1,2,'Washstand mirror');
 const wc=h.at(-.525,-6.2,1);
 wc(-.1875,0,.1125,.1875,.35,.625,34);
 wc(-.2375,.35,.1,.2375,.425,.675,34);
 wc(-.2125,.425,.2,.2125,.475,.6375,ivory);
 wc(-.25,.425,0,.25,.8875,.2,34);
 wc(.1125,.8875,.075,.1875,.9125,.15,54);
 h.furnish(wc,1,2,'High tank water closet',48);
 const towel=h.at(.25,-5.1375,1,3,1.3625);
 towelBar(towel,.775,marine);h.fit(towel,'trim',1,2,'Guest towels');
 light(h,-.575,-5.075,1,2);
}

function atelier(h){
 const {at,furnish}=h;
 // The third floor is a usable artist's loft. Keep the line from the
 // stair head to the octagonal room entirely free of roof ties.
 const desk=at(-10.5375,-1.55,2,1);
 table(desk,2.275,.975,.8);
 desk(-.6125,.8,-.35,.6125,.825,.375,60);
 desk(-.4125,.825,-.2375,.2875,.8375,.25,57);
 for(let i=0;i<4;i++)desk(-.3625,.8375,-.125+.075*i,.15-.0625*i,.85,-.1+.075*i,46);
 desk(.6125,.8,-.1125,.8625,.9125,.1375,40);
 desk(.6625,.9125,-.0625,.8125,1.0375,.0875,47);
 readingLamp(desk,-.8375,.8,-.1375,3,2);
 furnish(desk,2,0,'Drafting table with ink bottle and letters',62);
 const q=at(-9.5,-1.55,2,3);chair(q,46);
 furnish(q,2,0,'Studio chair',12);
 const easel=at(-7.725,-3.9,2);
 for(const x of [-.5375,.4625])easel(x,0,-.25,x+.075,2.2,-.175,8);
 easel(-.8125,.8,-.25,.8125,.8875,.0125,9);
 easel(-.625,.2,-.25,.625,.2875,-.175,40);
 easel(-.6,1.675,-.25,.6,1.7625,-.175,8);
 h.furnish(easel,2,0,'Oak studio easel',21);
 const canvas=at(-7.725,-4.075,2,0,.8875);
 coastalPrint(canvas,1.4875,1.075,false);
 h.furnish(canvas,2,0,'Sailboats on Hollow Bay',4);
 const work=at(-5.7,-3.8625,2);
 drawers(work,1.3375,.8125,3);
 for(let j=0;j<6;j++){
  const x=-.5125+j*.2;
  work(x,.8125,0,x+.1125,.9625,.125,[35,33,38,63,34,40][j]);
  work(x-.0125,.9625,-.0125,x+.125,1,.1375,54);
 }
 furnish(work,2,1,'Paint jars and flat files',56);
 const trunk=at(-8.875,2.9625,2,2);
 drawers(trunk,1.375,.575,1);
 for(const x of [-.5125,.4625])trunk(x,.575,-.25,x+.05,.6,.2875,55);
 furnish(trunk,2,3,'Leather steamer trunk',45);
 const rug=at(-6.625,-.2,2);
 bedRug(rug,-1.425,-1.975,1.425,1.975,jade);furnish(rug,2,1,'Loft carpet',22);
}

function towerRooms(h){
 const {at,furnish}=h;
 const tablePen=at(tx+.65,tz);
 table(tablePen,.8875,.925,.7375);
 coffeeCup(tablePen,.1125,.7375,.2375,34);coffeeCup(tablePen,-.1125,.7375,-.2375,34);
 tablePen(-.2125,.7375,.0125,.0125,.7625,.1625,57);
 furnish(tablePen,0,0,'Tea table set for two',27);
 for(const side of [-1,1]){
  const q=at(tx+.65,tz+side*.9125,0,side>0?2:0);
  chair(q,46);furnish(q,0,0,'Tea room chair',11);
 }
 const vanity=at(tx,tz-1.6,1);
 drawers(vanity,1.6875,.8,3);
 const tray=at(tx,tz-1.8375,1);
 toiletries(tray,.8,35);
 furnish(tray,1,0,'Brushes and porcelain on the dressing table',3);
 furnish(vanity,1,0,'Dressing table',62);
 const seat=at(tx,tz-.7125,1,2);
 chair(seat,claret);furnish(seat,1,0,'Velvet dressing chair',12);
 const sofa=at(tx+.025,tz+1.425,1,2);
 settee(sofa,2,46);furnish(sofa,1,0,'Chaise in the tower',54);
 // A brass spotting scope looking east. The objective, dark glass,
 // draw tube and eyepiece are distinct pieces on a swivelling yoke.
 const scope=at(tx+.825,tz,2,1);
 for(const [x,z] of [[-.35,.2],[.35,.2],[0,-.4]]){
  for(let j=0;j<8;j++){
   const k=1-j/9;
   scope(x*k-.05,j*.1375,z*k-.05,x*k+.05,(j+1)*.1375,z*k+.05,8);
  }
 }
 scope(-.15,1.1,-.1,.15,1.2125,.1,55);
 for(const x of [-.125,.075])scope(x,1.2125,-.075,x+.05,1.425,.075,29);
 scope(-.075,1.3125,-.475,.075,1.4625,.45,55);
 scope(-.1,1.2875,.45,.1,1.4875,.5625,29);
 scope(-.075,1.3125,.5625,.075,1.4625,.5875,47);
 scope(-.0375,1.35,-.725,.0375,1.425,-.475,29);
 scope(-.0625,1.325,-.775,.0625,1.45,-.725,55);
 furnish(scope,2,0,'Brass telescope on oak tripod',23);
 const books=at(tx,tz+1.6,2,2);
 drawers(books,1.35,.575,2);
 for(let j=0;j<4;j++)books(-.35+j*.0375,.575+j*.0625,-.1375,.1625+j*.0375,.6375+j*.0625,.175,[40,39,35,57][j]);
 furnish(books,2,0,'Sea charts and star atlases',38);
 for(let l=0;l<3;l++)light(h,tx,tz,l,0);
}

function porchLife(h){
 const bench=h.at(-1.875,5.125,0);
 settee(bench,2,46);h.furnish(bench,0,0,'Veranda wicker loveseat',39);
 const stand=h.at(-11.125,5.2625);
 table(stand,.6375,.625,.6);
 houseplant(stand,0,.6,0,34);
 h.furnish(stand,0,0,'Potted ivy and porch table',16);
 const mat=h.at(-5,5.0125);
 mat(-.75,0,-.4,.75,.025,.4,46);
 for(const x of [-.6875,.625])mat(x,.025,-.35,x+.0625,.0375,.35,40);
 h.furnish(mat,0,0,'Woven coir mat',6);
}

// Small objects at eye height make the three approaches distinct.
function millwork(h){
 const {at,fit,furnish}=h;
 const runner=at(0,0,1);
 bedRug(runner,-5.7625,2.4,-.825,3.6875,claret);
 furnish(runner,1,4,'Gallery runner with ivory guard stripes',16);
 const clock=at(.15,1.0625,1,3);
 clock(-.275,0,0,.275,.2,.3625,40);
 clock(-.225,.2,0,.225,1.4875,.1125,8);
 for(const x of [-.225,.175])clock(x,.2,.1125,x+.05,1.4875,.325,40);
 clock(-.0125,.475,.1375,.0125,1.4875,.175,55);
 for(let i=0;i<7;i++){
  const w=Math.sqrt(12-(3-i)**2)*.0375;
  clock(-w,.3375+i*.0375,.175,w,.375+i*.0375,.2125,55);
 }
 clock(-.175,.2,.2875,.175,1.4875,.3125,10);
 clock(-.2875,1.4875,0,.2875,2.1125,.325,40);
 clock(-.25,1.5375,.325,.25,2.0375,.35,55);
 clock(-.2125,1.575,.35,.2125,2,.3625,39);
 for(let i=-1;i<=1;i++){
  for(const j of [-1,1])clock(.15*i-.0125,1.775+.175*j,.3625,.15*i+.0125,1.8+.175*j,.375,29);
 }
 clock(-.025,1.7625,.3625,.025,1.8125,.4,55);
 clock(-.0125,1.775,.375,.0125,1.9375,.3875,29);
 clock(-.1375,1.775,.375,-.0125,1.8,.3875,29);
 clock(-.325,2.1125,-.0125,.325,2.175,.3875,9);
 clock(-.2375,2.175,0,.2375,2.275,.325,40);
 furnish(clock,1,5,'Tall-case pendulum clock',48);
 for(let l=0;l<2;l++){
  const p=at(bayX,5.0125,l,2);
  p(-1.475,2.575,.0625,1.475,2.625,.1375,55);
  for(const k of [-1,1])for(let i=0;i<4;i++){
   const x=k*(1.1625+i*.0875),v=i%2?.1125:.15;
   p(x-.04375,.5625,v,x+.04375,2.575,v+.05,l?39:claret)[10]=7;
   p(x-.04375,1.1,v+.05,x+.04375,1.175,v+.075,55)[8]=.04;
  }
  fit(p,'trim',l,3,'Brocade side curtains and brass tiebacks');
 }
 const portrait=at(-6.175,-.125,1,1,1.3375);
 coastalPrint(portrait,1.375,.925,false);
 fit(portrait,'trim',1,4,'Hollow Bay above the stair');
 // Raised-panel dados below the music room and dining room openings.
 for(const [x,z,side,a,b,bay] of [[-6.325,0,3,-.75,1.875,3],[-3.675,0,1,-1.85,.75,5],[0,-.925,0,-11.125,-8.825,3]]){
  const d=at(x,z,0,side);
  d(a,.15,0,b,.7375,.0375,8)[8]=.22;
  d(a,.7375,0,b,.8,.075,40);
  const n=Math.round((b-a)/.56);
  for(let i=0;i<n;i++){
   const u=a+i*(b-a)/n;
   d(u+.05,.2125,.0375,u+(b-a)/n-.05,.6625,.0625,40);
  }
  fit(d,'trim',0,bay,'Raised walnut dados');
 }
}

function gardenDetails(h){
 const {at,fit}=h;
 const sign=at(-4.8,7.3);
 sign(-.1375,1.225,.075,.1375,1.5875,.125,40);
 sign(-.1125,1.25,.125,.1125,1.5625,.15,jade)[8]=.13;
 letters(sign,'9',0,1.325,.15,.025,55,1,.025);
 fit(sign,'trim',0,0,'Number nine in cast brass');
 for(const [x,z,side] of [[-11.975,7.3,0],[-1.4625,7.3,0],[-13.55,.2125,3]]){
  const d=at(x,z,0,side);
  d(-.025,.825,.05,.025,1.0125,.2125,29);
  d(-.925,.775,.175,.925,.975,.45,8)[8]=.19;
  d(-.9625,.975,.15,.9625,1.0375,.475,jade)[8]=.08;
  d(-.8875,1.0375,.1875,.8875,1.0625,.4375,2);
  for(const k of [-.6875,.6875]){
   d(k-.0625,.6875,.0625,k+.0625,.775,.4125,29)[8]=.047;
   d(k-.0625,.775,.0625,k+.0625,.95,.175,29)[8]=.047;
  }
  for(let j=0;j<11;j++){
   const u=-.875+.1625*j,y=1.1375+(j*3%5)*.025;
   d(u,1.0625,.2125,u+.1625,y,.5,j%2?42:58);
   if(j%3!==1){
    d(u+.0375,y,.3125,u+.125,y+.0875,.4125,j%4===0?39:claret);
    d(u+.0625,y+.0875,.35,u+.1,y+.1125,.3875,honey);
   }else d(u+.025,y-.25,.5,u+.125,y,.575,14);
  }
  fit(d,'trim',0,0,'Geraniums in a rail-mounted flower box');
 }
}

export function victorianHouse(s,ox=-26,oz=-48){
 ox=snap(ox);oz=snap(oz);
 // The town's original survey point now falls inside the picnic pavilion
 // and its beech. Set No. 9 in the clearing between the two mature trees.
 // The back stoop is just beyond the last turf tile, at world Z = -60.
 if(ox===-26&&oz===-48&&s.playArea){
  ox=-39;oz=-55.25;
  const lawn=pen(ox,0,-60);
  for(const [y,Y,m] of [[-1.875,-1.5375,1],[-1.5375,-.275,2],[-.275,-.0875,16],[-.0875,grade,3]])
   lawn(-17,y,-6,8,Y,0,m);
  lawn.send(s,'road',null,0,0,{pinned:true,tag:'Queen Anne • rear garden'}).paving=true;
 }
 const members=[];
 const house=shop(s,ox,oz,'Sweet Hollow • Queen Anne',-5.5,-1,members);
 const tower=shop(s,ox,oz,'Painted Lady • Octagonal tower',tx,tz,members);
 const veranda=shop(s,ox,oz,'Painted Lady • Veranda',-7.125,3,members);
 structure(house);outside(house);rooms(house);entrance(house);stairs(house);
 roofs(house);chimney(house);turret(tower);porch(veranda);cornices(house);
 parlor(house);musicRoom(house);meals(house);
 bedroom(house,true);bedroom(house,false);powderRoom(house);atelier(house);
 towerRooms(tower);porchLife(veranda);millwork(house);gardenDetails(veranda);
 return house.f;
}
