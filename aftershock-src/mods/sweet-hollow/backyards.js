// The four gardens use the same 12.5 mm lattice and .15 m lawn as terrain.
// Install once per build, outside the street scenery cache. Each frame and
// the pool's water inventory belong to this particular round.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,merge,mass,count} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {doubleHungWindow} from '../../solid/windowKit.js';
import {cistern} from '../../solid/reservoir.js';
import {sine,cosine,azimuth} from '../../solid/scalar.js';
import {sequence,plant} from '../../solid/matter.js';

const lawn=.15,signs=[-1,1],snap=x=>cell(x)*S;
function frame(s,name,x,z){
 const f=s.frame(name);
 f.x=x;f.z=z;f.fitted=true;
 return f;
}

function weigh(runs,kg){
 // Account for hollow or milled stock without changing hit envelopes.
 const fraction=Math.min(1,kg/runs.reduce((sum,a)=>sum+mass(a),0));
 for(const a of runs)a[8]=(a[8]??1)*fraction;
}

// Earlier pieces own each joint. In particular a glazed opening, a fuel
// charge or a deck socket must never share cells with the surrounding skin.
function drawing(s,x,z,side=0,f=null,base=lawn){
 const d=pen(x,base,z,side),used=[];
 d.part=(kind,tag,seat=0,{strength,source=d,group=f,kg}={})=>{
  const pieces=gauges(source.take(),kind);
  // A leaf cluster may surround a twig, never displace its wood.
  if(kind==='tree')pieces.sort((a,b)=>(b[6]===15)-(a[6]===15));
  let runs=merge(stock(pieces,used));
  // Each surviving leaf volume grows a whole spray. Discard thin
  // trimmings at the forks instead of seeding another ten leaves.
  if(kind==='tree')runs=runs.filter(a=>!plant(a[6])||count(a)>=4800);
  if(kg)weigh(runs,kg);
  for(const a of runs)used.push(a);
  return s.add(kind,runs,group,seat,{tag,bay:0,strength});
 };
 // A loft's two rectangles are the *finished* edges. Its cuttable
 // horizontal slices stay in course order for slateSkin, even on a
 // detached part. Also used for bent mower panels and raked chair slats.
 const profile=pen(x,base,z,side);
 let bands=[],courses=0;
 function edge(y,[l,b,r,t]){
  const [a,c,A,C]=side===0?[l,b,r,t]:side===1?[b,-r,t,-l]:side===2?[-r,-t,-l,-b]:[-t,l,-b,r];
  return [x+a,base+y,z+c,x+A,z+C];
 }
 d.band=(y,Y,lo,hi,n,m,gauge=1)=>{
  for(let i=0;i<n;i++){
   const v=(i+.5)/n,at=j=>lo[j]+(hi[j]-lo[j])*v;
   profile(at(0),y+(Y-y)*i/n,at(1),at(2),y+(Y-y)*(i+1)/n,at(3),m)[8]=gauge;
  }
  bands.push({first:courses,end:courses+n,low:edge(y,lo),high:edge(Y,hi)});
  courses+=n;
 };
 d.formed=(kind,tag,seat=0,kg)=>{
  const runs=profile.take(),detail=d.take();
  if(detail.length){
   const fittings=merge(stock(gauges(detail,kind),used.concat(runs)));
   for(const a of fittings)runs.push(a);
  }
  if(kg)weigh(runs,kg);
  const part=s.add(kind,runs,f,seat,{bay:0,tag});
  part.stock=true;part.surface=slateProfile(part,{bands});
  for(const a of runs)used.push(a);
  bands=[];courses=0;
  return part;
 };
 return d;
}

// Two girders support the joists and individually jointed boards.
// This leaves a real air gap between the soil and the raised structure.
// The outboard pair carries the projecting stair as well as the deck.
// Size each pair against that eccentric load at about 2.5x reserve.
function platform(d,w,b,t,h,px,pz,strength,name){
 const bottom=h-.25;
 for(const k of signs)for(const j of signs){
  const x=k*px,z=j*pz;
  d(x-.175,0,z-.175,x+.175,.125,z+.175,20);
  d(x-.125,.125,z-.125,x+.125,.175,z+.125,36)[8]=.15;
  d.part('slab',name+' • pier shoe');
  d(x-.1,.175,z-.1,x+.1,bottom,z+.1,8);
  d.part('post',name+' • cedar bearer',0,{strength:j<0?strength[0]:strength[1]});
 }
 for(const k of signs)d(-w,bottom,k*pz-.1,w,h-.0625,k*pz+.1,8);
 for(let i=-3;i<=3;i++){
  const x=i*(w-.075)/3;
  d(x-.05,bottom+.0375,b,x+.05,h-.0625,t,8);
 }
 for(const v of [b,t-.0625])d(-w,bottom,v,w,h-.0625,v+.0625,40);
 const n=Math.round((t-b)/.165);
 for(let j=0;j<n;j++){
  const z=b+(t-b)*j/n,Z=b+(t-b)*(j+1)/n;
  d(-w,h-.0625,z,w,h-.0125,Z,8);
  d(-w,h-.0125,z,w,h,Z-.0125,j%7===2?8:9);
  d(-w,h-.0125,Z-.0125,w,h,Z,40);
 }
 const deck=d.part('slab',name+' • plank deck',1);
 deck.girder=.25;
}

// A walkable open ladder. Side stringers lap beneath each full-width
// tread, with a continuous handhold and daylight between the rungs.
function flight(d,lip,h,n,seat,name,metal=false){
 const run=.3,rise=h/n,railMat=metal?54:40;
 for(let j=0;j<n;j++){
  const y=h-j*rise,z=lip+j*run;
  if(metal){
   d(-.7125,y-.0125,z+.0125,.7125,y,z+run-.0125,37)[8]=.22;
   d(-.8,y-.05,z,.8,y,z+run,36)[8]=.066;
  }else d(-.8,y-.05,z,.8,y,z+run,9);
  for(const k of signs){
   const x=.75*k;
   if(j%3===0||j===n-1)
    d(x-.0375,y,z+.225,x+.0375,y+.7,z+.3,metal?54:8)[8]=metal?.07:1;
  }
 }
 for(const k of signs){
  const x=.75*k,rail=z=>[x-.0375,z,x+.0375,z+.15];
  d.band(.8375,h+.8375,rail(lip+n*run-.025),rail(lip-.025),n*3,railMat,metal?.065:1);
  const stringer=z=>[x-.05,z,x+.05,z+.2625];
  d.band(0,h-.05,stringer(lip+n*run-.3),stringer(lip),n*3,metal?36:8,metal?.055:1);
 }
 d.formed('stair',name,seat);
}

function baluster(d,a,b,z,h){
 const count=Math.ceil((b-a)/.17);
 for(let j=0;j<=count;j++){
  const x=a+(b-a)*j/count,r=j%6&&j<count?.01875:.05;
  d(x-r,h,z-r,x+r,h+.925,z+r,j%6&&j<count?41:8);
 }
 d(a-.05,h+.1125,z-.0375,b+.05,h+.175,z+.0375,8);
 d(a-.075,h+.925,z-.075,b+.075,h+1,z+.075,9);
}

// Both small buildings have an open front and a pair of glazed side
// lights. The posts transfer load between real sill and eave stock.
function cabin(d,f,h,w,b,seat){
 const club=seat===1,top=h+2.4,eave=top+.15,peak=eave+(club?1.05:.875);
 const paint=club?9:35,trim=club?40:41;
 for(const k of signs)for(const j of signs){
  const x=k*(w-.075),z=j*(b-.075);
  d(x-.075,h,z-.075,x+.075,top,z+.075,8);
  d.part('post',club?'Treehouse • oak stud':'Shed • pine stud',seat,{strength:club?314000:380000});
 }
 for(const k of signs){
  const x=k*(w-.075),z=k*(b-.075);
  d(x-.075,top,-b-.15,x+.075,eave,b+.15,8);
  d(-w,top,z-.075,w,eave,z+.075,8);
 }
 d.part('beam',club?'Treehouse • tie beams':'Shed • wall plates',seat+1);
 // The rake and the triangular infill meet on exactly the same sample
 // at every height. There is no uncut slab or flat lid under the ridge.
 const r=w+.025,n=club?21:18;
 for(const k of signs){
  const verge=(x,z,Z)=>[x-(k<0?.25:0),z,x+(k>0?.25:0),Z];
  d.band(eave,peak,verge(k*r,-b-.25,b+.25),verge(0,-b-.25,b+.25),n,club?13:43,.19);
  for(const j of signs){
   const z=j*(b+.275);
   d.band(eave,peak,verge(k*r,z-.025,z+.025),verge(0,z-.025,z+.025),n,trim);
  }
  const z=k*(b-.05);
  d.band(eave,peak,[-r,z-.05,r,z+.05],[0,z-.05,0,z+.05],n,club?8:41,.52);
 }
 d.formed('roof',club?'Treehouse • clay tile gable':'Shed • slate gable',seat+1);
 d(-.2125,peak,-b-.3125,.2125,peak+.0625,b+.3125,club?13:36)[8]=.25;
 for(const k of signs){
  const x=k*(w+.15);
  d(x-.125,eave-.15,-b-.25,x+.125,eave,b+.25,trim);
  d(x-.125,eave-.1875,-b-.25,x+.125,eave-.15,b+.25,24)[8]=.06;
 }
 d.part('trim','Ridge roll and copper drip edges',seat+1);

 // A 1.60 m clear opening, with both door leaves parked off the path.
 const sill=h+.925,head=h+2.125;
 for(const k of signs){
  const window=pen(f.x,lawn,f.z,k===1?1:3);
  doubleHungWindow(window,-.6875,sill,.6875,head,w,1,{
   sillMat:trim,headerMat:trim,frameMat:41,casingMat:8,
   dressing:'blinds',openRatio:k>0?.42:.71,tilt:k*.46,slatMat:club?9:41
  });
  d.part('sash','Double-hung sash and Venetian blind',seat,{source:window});
 }
 for(let i=0;i<16;i++){
  const y=h+i*.15,Y=y+.15;
  const back=club&&i%5===1?8:paint;
  d(-w+.15,y,-b,w-.15,Y,-b+.0875,back);
  for(const k of signs){
   const x=k*(w-.05),offset=k*.0125;
   const board=(a,A,l,L)=>{
    d(x-.05+offset,l,a,x+.05+offset,L,A,back);
    const edge=k*(w+.025);
    d(edge-.0125,l,a,edge+.0125,l+.025,A,back);
   };
   board(-b+.15,-.6875,y,Y);board(.6875,b-.15,y,Y);
   if(y<sill)board(-.6875,.6875,y,Math.min(sill,Y));
   if(Y>head)board(-.6875,.6875,Math.max(y,head),Y);
   const l=k<0?-w+.15:.85,r=k<0?-.85:w-.15;
   if(!club||i<6||i>=14){
    d(l,y,b-.0875,r,Y,b,back);
    d(l,y,b,r,y+.025,b+.025,back);
   }
  }
 }
 d(-.85,h+2.275,b-.1125,.85,top,b,paint);
 d.part('wall',club?'Treehouse • weatherboards and lookouts':'Shed • green lap siding',seat);
 for(const k of signs){
  const x=k*(w-.075);
  d(x-.0875,h,b,x+.0875,top,b+.05,trim);
  d(x-.0875,h,-b-.05,x+.0875,top,-b,trim);
  d(k*.85-.05,h,b-.125,k*.85+.05,h+2.275,b+.0875,trim);
  if(club){
   const u=k*(w-.15+.85)/2,r=(w-.15-.85)/2;
   d(u-r,h+.85,b-.15,u+r,h+.925,b+.1125,40);
   d(u-r,h+2.05,b-.1125,u+r,h+2.125,b+.0875,40);
  }
 }
 d(-.95,h+2.275,b-.125,.95,top,b+.0875,trim);
 d.part('trim','Corner boards and open doorway',seat);
}

// Grow an old pollard through the rear edge of the platform. Its trunk
// owns the opening, but the live tree is not a hidden fifth building post.
// Pack the transverse offsets used by the bark shader on each short limb.
function oak(d){
 const random=sequence(73451),z=-2.175;
 function limb(p,q,r,R){
  const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.0875),Math.ceil(Math.abs(dy)/.6));
  for(let j=0;j<n;j++){
   const t=j/n,u=p[0]+dx*t,v=p[1]+dy*t,w=p[2]+dz*t;
   const a=u+dx/n,b=v+dy/n,c=w+dz/n,g=r+(R-r)*(j+.5)/n;
   const wood=d(Math.min(u,a)-g,v,Math.min(w,c)-g,Math.max(u,a)+g,b,Math.max(w,c)+g,15);
   wood[10]=2440+cell(dz/n)+16*cell(dx/n);
   wood[8]=.72;
  }
 }
 cylinder(d,0,0,z,.45,.15,15,12);
 limb([0,.15,z],[.0875,1.55,z-.025],.35,.275);
 limb([.0875,1.55,z-.025],[0,4.6,z],.275,.2375);
 limb([0,4.6,z],[.1,6.75,z-.1],.2375,.175);
 limb([.1,6.75,z-.1],[-.1,9.5,z],.175,.05);
 for(let j=0;j<13;j++){
  const a=j*2.39996,t=j/13,r=3.45-1.6*t+.6*random();
  const p=[.075,6.6+t*2.54,z-.075],v=cosine(a),w=sine(a);
  const q=[v*r*.56,p[1]+.81,z+w*r*.56];
  limb(p,q,.125-.06*t,.0725);
  for(const k of signs){
   const x=v*r+k*w*.52,y=q[1]+.6+.6*random(),b=z+w*r-k*v*.52;
   limb(q,[x,y,b],.069,.025);
   for(let i=0;i<10;i++){
    const angle=2.39996*i+a,rad=.98*Math.sqrt(i/10);
    const u=x+rad*cosine(angle),h=y+.39-.56*rad*rad+.36*random(),l=b+rad*sine(angle);
    const leaf=d(u-.25,h-.2,l-.2125,u+.25,h+.2,l+.2125,i<3?58:i<8?14:42);
    leaf[8]=.52;leaf[10]=2048+(Math.round(angle*5.093)&31)+32*(i<5?5:3)+512;
   }
  }
 }
 // Lower scaffold limbs wrap behind the roof. They leave the window
 // sills and the tall pennant free, even at the ends of the sprays.
 for(const k of signs){
  const fork=[k*1.5875,5.45,z-.45];
  limb([0,3.725,z],fork,.19,.125);
  for(const j of signs){
   const p=[k*(2.8+j*.35),6.05+j*.2125,z+.8*j];
   limb(fork,p,.1125,.0375);
   for(let i=0;i<12;i++){
    const a=i*2.4,r=.8*Math.sqrt(i/12);
    const u=p[0]+r*cosine(a),b=p[2]+r*sine(a),y=p[1]+random()*.4;
    d(u-.225,y-.175,b-.2,u+.225,y+.175,b+.2,i<3?58:i%2?14:42)[8]=.48;
   }
  }
 }
 d.part('tree','Clubhouse oak • forked crown',0,{group:null});
}

function treehouse(s,x,z){
 const f=frame(s,'Sweet Hollow • oak treehouse',x,z),d=drawing(s,x,z,0,f);
 oak(d);
 platform(d,2.25,-2.175,2.375,2.8,1.775,1.35,[550000,905000],'Treehouse');
 for(const k of signs)for(const j of signs){
  const knee=u=>[k*u-.1,j*1.35-.075,k*u+.1,j*1.35+.075];
  d.band(1.65,2.55,knee(1.575),knee(.675),12,8);
  const u=k*1.65,v=j*1.35;
  d(u-.075,1.6,v-.0875,u+.075,1.7625,v+.0875,29)[8]=.1;
 }
 d.formed('trim','Treehouse • knee braces and straps');
 cabin(d,f,2.8,1.8,1.25,1);
 // The projecting landing keeps the top rung clear of the door.
 flight(d,2.375,2.8,14,1,'Treehouse • oak ladder');
 for(const k of signs){
  const a=k<0?-2.15:.875,b=k<0?-.875:2.15;
  baluster(d,a,b,2.275,2.8);
  const side=pen(x,lawn,z,1);
  if(k<0){
   baluster(side,-2.125,-.525,-2.15,2.8);
   baluster(side,.525,2.025,-2.15,2.8);
  }else baluster(side,-2.125,2.025,2.15,2.8);
  baluster(d,k<0?-2.125:.375,k<0?-.375:2.125,-2.075,2.8);
  d.part('trim','Treehouse • balcony return',1,{source:side});
 }
 d.part('trim','Treehouse • balcony railing',1);
 // A second, vertical play ladder hangs off the western beam. Its rungs
 // return under the deck lip, clear of the walking flight and swing bed.
 for(const u of [-.4,.4]){
  d(-2.4,.175,u-.025,-2.35,3.55,u+.025,40);
  d(-2.35,2.65,u-.0375,-2.25,2.75,u+.0375,29);
 }
 for(let i=0;i<10;i++){
  const y=.25+i*.275;
  d(-2.4125,y,-.375,-2.3375,y+.0625,.375,9);
 }
 d.part('trim','Treehouse • hanging rung ladder',1);
 // Reclaimed boards with a hand-painted club sign and a pennant.
 d(-.8,5.575,1.25,.8,5.95,1.3125,35)[8]=.18;
 letters(d,'OAK CLUB',0,5.675,1.3125,.025,41,2,.0125);
 for(const u of [-.7375,.7125])d(u,5.7375,1.3125,u+.025,5.7625,1.3375,55);
 d.part('trim','Oak Club • painted sign',2);
 d(2.1,2.8,1.925,2.15,6.875,1.975,8);
 for(let i=0;i<9;i++)d(2.15+i*.1,6.225+.025*i,1.9375,2.25+i*.1,6.7-.025*i,1.9625,i===2?39:38);
 cylinder(d,2.125,6.875,1.95,.05,.075,55,6);
 d.part('trim','Club pennant',1);
 // Stripe-backed sleeping roll, stitched pillow and a reading lantern.
 d(-1.575,2.8,-.925,-.7625,2.9125,1,60);
 for(let j=0;j<8;j++){
  const b=-.3125+j*.1625;
  d(-1.55,2.9125,b,-.7875,2.975,b+.1625,j%3?38:39);
 }
 d(-1.5125,2.9125,-.8875,-.825,3.0375,-.4625,39);
 d.part('furniture','Striped camp bed and pillow',1);
 d(.85,2.8,-.925,1.475,3.225,-.425,8);
 for(const h of [2.825,3.1125])d(.825,h,-.95,1.5,h+.075,-.4,9);
 d(.95,3.225,-.85,1.1375,3.25,-.4875,57);
 cylinder(d,1.325,3.225,-.675,.1,.0625,29,8);
 cylinder(d,1.325,3.2875,-.675,.075,.175,18,8);
 cylinder(d,1.325,3.4625,-.675,.1,.05,35,8);
 for(const k of signs)d(1.325+k*.0875,3.2875,-.6875,1.35+k*.0875,3.6125,-.6625,29);
 d(1.2375,3.6125,-.6875,1.4375,3.6375,-.6625,29);
 d.part('furniture','Apple box, notebook and camping lantern',1);
 // A child's treasure map pinned above the bed. A dotted trail curls
 // from the little blue pond to the red X beside a pair of pine trees.
 d(-1.0875,3.45,-1.1625,.2375,4.3375,-1.15,57);
 for(const u of [-1.0375,.1625])for(const v of [3.5,4.2625])
  d(u,v,-1.15,u+.025,v+.025,-1.125,32);
 for(let j=0;j<6;j++){
  const w=.15-.025*Math.abs(j-2);
  d(-.825-w,3.6125+j*.0375,-1.15,-.825+w,3.65+j*.0375,-1.1375,62);
 }
 for(let j=0;j<13;j++){
  const u=-.675+.0625*j,v=3.8+.0875*sine(j*.55)+.025*j;
  d(u,v,-1.15,u+.025,v+.025,-1.1375,40);
 }
 for(let j=-2;j<=2;j++)for(const k of signs){
  const u=.1125+.025*j,v=4.15+.025*j*k;
  d(u,v,-1.15,u+.025,v+.025,-1.1375,38);
 }
 for(const u of [-.925,-.6875]){
  d(u-.0125,3.975,-1.15,u+.0125,4.075,-1.1375,8);
  for(let j=0;j<4;j++){
   const w=.0875-.025*j;
   d(u-w,4.0375+j*.0375,-1.15,u+w,4.075+j*.0375,-1.1375,35);
  }
 }
 d.part('trim','Oak Club • hand-drawn treasure map',1);
}

// Long and cross threads are a cell apart in depth, touching at every
// knot. The mesh has real openings, including a wide unzipped entry.
function trampoline(s,x,z){
 const d=drawing(s,x,z);
 for(const u of [-1.875,0,1.875]){
  d(u-.0375,0,-1.275,u+.0375,.0625,1.275,36)[8]=.11;
  for(const j of signs){
   const b=1.25*j;
   d(u-.0375,.0625,b-.0375,u+.0375,.75,b+.0375,54)[8]=.1;
   d(u-.0625,0,b-.1,u+.0625,.075,b+.1,37);
  }
 }
 for(const k of signs){
  const u=k*2,b=k*1.375;
  d(u-.05,.65,-1.325,u+.05,.7375,1.325,36)[8]=.09;
  d(-2.05,.65,b-.05,2.05,.7375,b+.05,36)[8]=.09;
  d(u-.1625,.7375,-1.4375,u+.1625,.825,1.4375,62)[8]=.17;
  d(-1.8375,.7375,b-.1375,1.8375,.825,b+.1375,62)[8]=.17;
 }
 // Registration cross and a double stitched border on black rubber.
 for(const k of signs){
  d(-1.8,.7625,k*1.15-.0125,1.8,.775,k*1.15+.0125,39);
  d(k*1.7875-.0125,.7625,-1.1375,k*1.7875+.0125,.775,1.1375,39);
 }
 d(-.2125,.7625,-.025,.2125,.775,.025,23);
 d(-.025,.7625,-.2125,.025,.775,.2125,23);
 d(-1.8375,.7375,-1.2375,1.8375,.775,1.2375,37)[8]=.085;
 d.part('prop','Trampoline • galvanized cradle and jump mat');
 // Leave 2.225 m from the padded threshold to the zip header.
 const header=3.05;
 for(const u of [-2,0,2])for(const j of signs){
  if(j===1&&u===0)continue;
  const b=j*1.3625;
  d(u-.0375,.825,b-.0375,u+.0375,header+.05,b+.0375,33)[8]=.075;
  cylinder(d,u,header+.05,b,.0625,.0875,62,8);
 }
 for(const u of [-.75,.75])d(u-.025,.825,1.325,u+.025,header+.05,1.375,23);
 d.part('trim','Trampoline • padded uprights and zipper tapes');
 function mesh(p,l,r,b){
  const n=Math.round((r-l)/.0875);
  for(let j=0;j<n;j++){
   const u=l+(j+.5)*(r-l)/n;
   p(u-.00625,.825,b,u+.00625,header,b+.0125,37)[8]=.055;
  }
  for(let j=0;j<25;j++){
   const y=.875+j*.0875;
   p(l,y,b+.0125,r,y+.0125,b+.025,37)[8]=.055;
  }
  p(l,header,b-.0125,r,header+.0625,b+.0375,33)[8]=.12;
 }
 mesh(d,-2,2,-1.3375);
 mesh(d,-2,-.75,1.3125);mesh(d,.75,2,1.3125);
 d(-.75,header,1.3,.75,header+.0625,1.35,33)[8]=.12;
 for(const k of signs){
  const side=pen(x,lawn,z,1);
  mesh(side,-1.3625,1.3625,k*1.95);
  d.part('trim','Trampoline • side safety net',0,{source:side});
 }
 d.part('trim','Trampoline • zip-open safety net');
 flight(d,1.5125,.825,4,0,'Trampoline • boarding steps',true);
}

// Push mower. Keep the stamped deck, folded collector, engine cowling,
// axle stock and rubber tyres together until a shot severs them.
function mower(s,x,z){
 const d=drawing(s,x,z,0,null,lawn+.15);
 d.band(.1125,.2,[-.2875,-.3625,.2875,.3625],[-.2875,-.3625,.2875,.3625],2,32,.064);
 d.band(.2,.2625,[-.2875,-.3625,.2875,.3625],[-.2125,-.3,.2125,.3],4,32,.065);
 d.band(.2625,.4125,[-.2,-.2125,.2,.2],[-.1875,-.2,.1875,.2],4,29,.05);
 d.band(.4125,.475,[-.1875,-.2,.1875,.2],[-.14,-.15,.14,.15],4,32,.066);
 d.band(.175,.4125,[-.2125,-.7875,.2125,-.3625],[-.1875,-.8625,.1875,-.4125],5,60,.07);
 for(const k of signs){
  const x=k*.2375,bar=b=>[x-.01875,b,x+.01875,b+.0875];
  d.band(.2625,1,bar(-.325),bar(-1.175),20,11,.11);
  for(const j of signs){
   const b=j*.275,r=j<0?.15:.1125;
   // Sidewall, light alloy wheel and an inset centre nut.
   const wheel=(lo,hi,radius,m)=>{
    for(let i=0;i<10;i++){
     const h=r-radius+2*radius*i/10;
     const v=Math.sqrt(radius*radius-((i-4.5)*radius/5)**2);
     d(k<0?-hi:lo,h,b-v,k<0?-lo:hi,h+radius*.2,b+v,m)[8]=.28;
    }
   };
   wheel(.3625,.375,.025,29);wheel(.3375,.3625,r*.52,54);wheel(.2875,.35,r,37);
   d(-.325,r-.025,b-.025,.325,r+.025,b+.025,11)[8]=.16;
  }
 }
 d(-.275,1,-1.1875,.275,1.05,-1.0625,37)[8]=.26;
 d(-.25,.95,-1.0625,.25,.9875,-1.025,32)[8]=.12;
 d(-.2625,.7,-.85,-.1875,.8,-.75,23);
 d(-.2,.4125,-.8625,.2,.45,-.4,56)[8]=.052;
 for(let i=-3;i<=3;i++)d(i*.03125-.00625,.475,-.1,i*.03125+.00625,.4875,.1,56)[8]=.15;
 cylinder(d,.1375,.4125,-.15,.04375,.075,23,7);
 d(-.0875,.125,.3625,.0875,.2,.375,41);
 d(-.0375,.1375,.375,.0375,.1875,.3875,32);
 d.formed('prop','Lawnmower • pressed deck, grass catcher and throttle');
}

function gasCan(d,x,z){
 // Draw the 18 L charge first. The pressed shell is cut around it,
 // so the solver sees actual material 17 even on a through shot.
 d(x-.15,.2,z-.1,x+.15,.5,z+.1,17);
 d(x-.175,.15,z-.125,x+.175,.55,z+.125,32)[8]=.055;
 for(const k of signs){
  const u=x+k*.0875;
  d(u-.025,.55,z-.0375,u+.025,.65,z+.0375,32)[8]=.1;
 }
 d(x-.1125,.65,z-.0375,x+.1125,.6875,z+.0375,32)[8]=.13;
 d(x+.1125,.55,z-.0375,x+.1625,.6125,z+.0375,23);
 d(x+.1125,.6125,z-.0375,x+.2,.65,z+.0375,29)[8]=.12;
 for(const y of [.175,.475])d(x-.1875,y,z-.1375,x+.1875,y+.025,z+.1375,32)[8]=.08;
 d(x-.075,.275,z+.125,x+.075,.4375,z+.1375,23);
 d(x-.0125,.3375,z+.1375,x+.0125,.4125,z+.15,56);
 d(x-.0125,.3,z+.1375,x+.0125,.325,z+.15,56);
 d.part('furniture','Shed • explosive gasoline can');
}

// Rolled terra-cotta rim, dark soil and a spray of basil.
function herb(d,x,y,z,r){
 cylinder(d,x,y,z,r*.8,r*1.22,13,9);
 cylinder(d,x,y+r*1.22,z,r,r*.25,7,9);
 cylinder(d,x,y+r*1.47,z,r*.83,.025,2,9);
 for(let j=0;j<7;j++){
  const a=j*2.4,u=x+r*.6*cosine(a),v=z+r*.6*sine(a),b=y+r*1.47+.025;
  d(u-.04,b,v-.04,u+.04,b+r*(.65+.1*j),v+.04,j%3?14:58)[8]=.28;
 }
}

function gardenShed(s,x,z){
 const f=frame(s,'Sweet Hollow • potting shed',x,z),d=drawing(s,x,z,0,f);
 d(-2.25,0,-1.7,2.25,.1125,2.325,5);
 d(-2.25,.1125,-1.7,2.25,.15,2.325,21);
 d.part('slab','Shed • garden threshold');
 cabin(d,f,.15,2.2,1.65,0);
 for(const k of signs){
  const x=k*1.35;
  const brace=u=>[u-.0625,1.7875,u+.0625,1.825];
  d.band(.4125,2.1875,brace(x+k*.3125),brace(x-k*.3125),12,41);
  for(let j=-3;j<=3;j++){
   const a=x+.125*j;
   d(a-.0625,.2,1.75,a+.0625,2.4,1.7875,j===-2?8:9);
  }
  for(const y of [.275,2.1875])d(x-.4375,y,1.7875,x+.4375,y+.1375,1.825,41);
  for(const y of [.3,2.225]){
   const u=x-k*.4125;
   d(u-.0375,y,1.675,u+.0375,y+.125,1.875,29)[8]=.06;
   d(x-.25,y,1.825,x+.25,y+.0375,1.85,29)[8]=.07;
  }
  d(x+k*.325-.025,1.0875,1.7875,x+k*.325+.025,1.3375,1.875,29)[8]=.075;
 }
 d.formed('trim','Shed • folded barn doors and strap hinges',0,61);
 for(let i=0;i<5;i++){
  const w=.45-i*.05,y=2.8625+i*.0875;
  d(-w,y,1.65,w,y+.05,1.7125,35);
 }
 d.part('trim','Shed • gable vent',1);
 // The open aisle runs all the way to a potting bench under the tools.
 for(const u of [-1.875,-.4125,.625])for(const v of [-1.45,-.9375])
  d(u,.15,v,u+.0875,1,v+.0875,8);
 for(const y of [.375,1])d(-1.925,y,-1.525,.775,y+.0625,-.8125,9);
 for(let i=0;i<3;i++){
  const u=-1.65+i*.425;
  d(u-.175,.4375,-1.375,u+.175,.6875,-.9,i===2?60:46);
  d(u-.1125,.4875,-.9,u+.1125,.6125,-.8875,57);
 }
 for(const u of [-1.6,-1.15,-.75])herb(d,u,1.0625,-1.2125,.1625);
 d(-.3375,1.0625,-1.3125,.4,1.1375,-.975,8);
 for(let i=0;i<6;i++){
  const u=-.2875+.11*i;
  d(u,1.1375,-1.25,u+.0875,1.175,-1.0375,2);
  d(u+.025,1.175,-1.2375,u+.0625,1.3,-1.2125,41);
 }
 d.part('furniture','Potting bench • compost, herbs and seed tray',0,{kg:122});
 // Two long tools hung from pegs. A forked D-grip, stamped spade and
 // individual teeth cast readable shadows on the rear clapboards.
 d(.825,1.5875,-1.5625,1.975,1.75,-1.475,8);
 for(const u of [1.1125,1.675]){
  d(u-.05,1.65,-1.475,u+.05,1.7,-1.2875,29);
  d(u-.025,.475,-1.3625,u+.025,1.95,-1.3125,9);
  for(const k of signs)d(u+k*.075-.01875,1.9125,-1.3625,u+k*.075+.01875,2.075,-1.3125,32);
  for(const y of [1.9125,2.05])d(u-.0875,y,-1.3625,u+.0875,y+.0375,-1.3125,32);
 }
 for(let i=0;i<4;i++){
  const w=.0625+.025*i;
  d(1.1125-w,.25+i*.05,-1.375,1.1125+w,.3+i*.05,-1.3,36)[8]=.074;
 }
 d(.975,.45,-1.375,1.25,.5875,-1.3,36)[8]=.074;
 d(1.4375,.45,-1.3875,1.9125,.5125,-1.3,35)[8]=.12;
 for(let i=0;i<10;i++)d(1.4375+i*.05,.2875,-1.3625,1.4625+i*.05,.45,-1.325,11)[8]=.15;
 d.part('fixture','Spade and steel garden rake');
 // Folded zinc rain leaders empty beside the slab. A hose on its
 // brass wall bracket hangs clear of the open mower bay.
 for(const k of signs){
  const u=k*2.3125;
  d(u-.05,.2,-1.65,u+.05,2.5125,-1.55,36)[8]=.052;
  d(u-.05,.1125,-1.875,u+.05,.2125,-1.55,36)[8]=.065;
  for(const y of [.5,1.85])d(u-.125,y,-1.675,u+.125,y+.05,-1.525,29)[8]=.065;
 }
 d.part('trim','Shed • zinc downpipes');
 d(-2.0875,1.2125,1.65,-1.8875,1.3,1.925,55)[8]=.055;
 for(let j=0;j<18;j++){
  const h=(j-9)*.0375,v=h+.01875,outer=Math.sqrt(.3375**2-v*v);
  const inner=Math.sqrt(Math.max(0,.2125**2-v*v));
  for(const k of signs){
   const a=k<0?-outer:inner,b=k<0?-inner:outer;
   d(-1.9875+a,1+h,1.8875,-1.9875+b,1+h+.0375,2,60)[8]=.3;
  }
 }
 d(-2.3,.3375,1.925,-2.2625,1,1.9625,60);
 d(-2.3125,.275,1.9125,-2.25,.375,1.975,55)[8]=.17;
 d.part('trim','Shed • hanging garden hose and nozzle');
 for(const u of [1.125,1.625])gasCan(d,u,2.05);
 mower(s,x-.9375,z+.7875);
}

// The short flat at the stair is tangent to the deck. Shared X stations
// give the liner, coping and hoop identical seams. Only the reservoir
// supplies the free surface. A shot below it opens a real discharge port.
function swimmingPool(s,x,z){
 const pool=drawing(s,x,z);
 for(let i=-40;i<40;i++){
  const u=i*.07,U=u+.07,mid=u+.035;
  const chord=r=>snap(Math.sqrt(Math.max(0,r*r-mid*mid)));
  const a=chord(2.625),b=chord(2.8),front=Math.min(b,2.675);
  pool(u,0,-b,U,.05,front,62)[8]=.23;
  for(const [v,V] of [[-b,-a],[Math.min(a,2.5),front]]){
   pool(u,.05,v,U,.15,V,36)[8]=.025;
   pool(u,.15,v,U,.975,V,33)[8]=.012;
   pool(u,.975,v,U,1.05,V,62)[8]=.05;
   pool(u,1.05,v,U,1.125,V,33)[8]=.012;
   pool(u,1.125,v,U,1.2,V,41)[8]=.31;
  }
 }
 for(let j=1;j<20;j++){
  const a=j*Math.PI/10,u=2.775*sine(a),v=2.775*cosine(a);
  pool(u-.075,0,v-.075,u+.075,1.125,Math.min(2.675,v+.075),54)[8]=.045;
  pool(u-.1125,0,v-.1125,u+.1125,.075,Math.min(2.675,v+.1125),36)[8]=.085;
  pool(u-.1,1.125,v-.1,u+.1,1.2,Math.min(2.675,v+.1),41)[8]=.28;
 }
 const shell=pool.part('tank','Above-ground pool • enamel wall, vinyl liner and coping');
 // Fair the corrugated wall and rolled coping on six-cell centres.
 // Shot contact and jet positions continue to use the original chords.
 shell.surface=6*S;
 cistern(shell,x,lawn+.05,z,2.65,1.025);
 // Five submerged treads, with the sixth rise onto the white coping.
 for(let i=0;i<5;i++){
  const h=1-i*.1875,b=2.5-i*.3125;
  pool(-.7875,.05,b-.3125,.7875,h-.0375,b,34)[8]=.018;
  pool(-.7875,h-.0375,b-.3125,.7875,h,b-.25,33)[8]=.075;
  pool(-.7875,h-.0375,b-.25,.7875,h,b,41);
 }
 for(const k of signs){
  const u=k*.7625;
  pool(u-.025,1,2.225,u+.025,2.0125,2.275,54)[8]=.12;
  pool(u-.025,1.9625,2.275,u+.025,2.0125,2.625,54)[8]=.12;
  pool(u-.025,1.2,2.575,u+.025,1.9625,2.625,54)[8]=.12;
 }
 pool.part('stair','Pool • submerged walk-out and stainless grab bars');
 const f=frame(s,'Sweet Hollow • pool deck',x,z+3.875),d=drawing(s,f.x,f.z,0,f);
 platform(d,2.4,-1.2,1.2,1.2,2.075,.975,[142000,249000],'Pool');
 flight(d,1.2,1.2,6,1,'Pool deck • garden stairs');
 for(const k of signs){
  const side=pen(x,lawn,f.z,1);
  baluster(side,-1.1,1.1,k*2.3,1.2);
  d.part('trim','Pool deck • painted balusters',1,{source:side});
  const a=k===1?.9:-2.25,b=k===1?2.25:-.9;
  baluster(d,a,b,1.1,1.2);baluster(d,a,b,-1.1,1.2);
 }
 d.part('trim','Pool deck • rails flanking the steps',1);
 // A striped beach towel folds over the near rail. The two tails have
 // different drops and a comb of loose fringe along the outer edge.
 for(let i=0;i<8;i++){
  const u=-1.975+i*.1,m=i%3===0?39:38;
  d(u,2.2,.9875,u+.1,2.225,1.2125,m);
  d(u,1.55,1.1875,u+.1,2.2,1.2125,m);
  d(u,1.825,.9875,u+.1,2.2,1.0125,m);
  for(const v of [u,u+.05])d(v,1.4875,1.1875,v+.025,1.55,1.2125,39);
 }
 d.part('furniture','Pool deck • striped towel',1);
 // Quartered life ring on the other return, with the centre left open.
 for(let i=-14;i<14;i++){
  const y=i*.025,mid=y+.0125;
  const r=Math.sqrt(.35**2-mid*mid),a=Math.sqrt(Math.max(0,.21**2-mid*mid));
  const m=Math.abs(mid)<.075||Math.abs(mid)>.25?39:38;
  for(const k of signs){
   const l=k<0?-r:a,h=k<0?-a:r;
   d(1.55+l,1.75+y,1.175,1.55+h,1.775+y,1.2875,m)[8]=.31;
  }
 }
 d(1.5125,2.075,1.175,1.5875,2.2,1.3125,40);
 d.part('trim','Pool deck • canvas life ring',1);
}

// Half-round refractory barrel with a second, projecting arch in buff
// brick. Both leave the same open throat. The stone hearth spans four
// brick bearings over a wood store and is free to fall into it.
function pizzaOven(s,x,z){
 const f=frame(s,'Sweet Hollow • brick pizza oven',x,z),d=drawing(s,x,z,2,f);
 d(-.975,.0625,-.775,.975,.175,.775,26);
 d.part('slab','Oven • clinker plinth');
 for(const k of signs)for(const j of signs){
  const u=.7625*k,b=.55*j;
  d(u-.125,.175,b-.125,u+.125,.9375,b+.125,7);
  d.part('post','Pizza oven • brick pier',0,{strength:348000});
 }
 for(const k of signs){
  const u=k*.7625;
  d(u-.1,.175,-.425,u+.1,.9375,.425,26);
 }
 d(-.6375,.175,-.65,.6375,.9375,-.475,7);
 d.part('wall','Oven • log store');
 for(let j=0;j<3;j++)for(let i=0;i<6-j;i++){
  const u=(i-(5-j)/2)*.1875,y=.175+j*.15,l=.45+.05*((i+3*j)%4);
  d(u-.0875,y,-.375,u+.0875,y+.15,l,15);
  d(u-.075,y+.0125,l,u+.075,y+.1375,l+.0125,(i+j)%3?9:8);
  d(u-.05,y+.0125,l+.0125,u-.0375,y+.075,l+.025,40);
 }
 d.part('furniture','Split applewood under the hearth');
 d(-1,.9375,-.8,1,1.0125,.8875,20);
 d(-.9625,1.0125,-.7625,.9625,1.075,.85,25);
 d.part('slab','Pizza oven • granite hearth',1);
 const arch=(i,n,w)=>w*Math.sqrt(Math.max(0,1-(i/n)**2));
 for(let i=0;i<11;i++){
  const y=1.275+i*.075,Y=y+.075;
  const span=(j,k,b,B,lip)=>{
   const a=arch(j,8,.625),r=arch(j,11,lip);
   return k<0?[-r,b,-a,B]:[a,b,r,B];
  };
  for(const k of signs){
   d.band(y,Y,span(i,k,-.575,.55,.9),span(i+1,k,-.575,.55,.9),3,7);
   d.band(y,Y,span(i,k,.55,.7,.95),span(i+1,k,.55,.7,.95),3,i===10?28:i%4?25:26);
  }
  const back=j=>[-arch(j,11,.9),-.7,arch(j,11,.9),-.575];
  d.band(y,Y,back(i),back(i+1),3,26);
 }
 d.formed('wall','Pizza oven • arched brick vault and keystone',1);
 d(-.9,1.075,-.7,.9,1.275,-.575,26);
 for(const k of signs){
  const u=k*.7625;
  d(u-.1375,1.075,-.575,u+.1375,1.275,.55,7);
  d(k*.7875-.1625,1.075,.55,k*.7875+.1625,1.275,.7,25);
 }
 // A metal throat gathers into a clay chimney between two pergola
 // rafters. Wide stone courses and a raised spark hood cap the stack.
 d(-.1875,2.025,-.1875,.1875,2.2125,.1875,29)[8]=.09;
 d(-.1625,2.2125,-.1625,.1625,3.625,.1625,7)[8]=.56;
 d(-.225,3.625,-.225,.225,3.7125,.225,28);
 for(const k of signs)for(const j of signs){
  const u=k*.15,b=j*.15;
  d(u-.025,3.7125,b-.025,u+.025,3.875,b+.025,29)[8]=.13;
 }
 d(-.2375,3.875,-.2375,.2375,3.925,.2375,24)[8]=.067;
 d.part('wall','Oven • cheeks, flue and copper spark hood',1);

 // At the back of the arch the coals have burnt almost to white.
 for(let j=0;j<4;j++){
  const b=-.5375+.1125*j;
  d(-.45,1.075,b,.45,1.15,b+.1,19);
  for(let i=0;i<5;i++){
   const u=-.4+.175*i,y=1.175+.025*((i+j*2)%4);
   d(u,1.15,b+.0125,u+.0875,y,b+.075,(i+j)%3===1?18:52);
  }
 }
 d.part('prop','Oven • charred logs and ember bed',1);
 // The peel projects out over the stone lip, with the handle below
 // the pizza. Its outline remains visible from the garden door.
 cylinder(d,0,1.075,.475,.325,.0375,9,18);
 d(-.04375,1.075,.725,.04375,1.1125,1.5,8);
 cylinder(d,0,1.1125,.475,.275,.05,9,18);
 cylinder(d,0,1.1625,.475,.2375,.0125,38,16);
 cylinder(d,0,1.175,.475,.2125,.0125,39,14);
 for(let i=0;i<7;i++){
  const a=i*2.4,r=.0675*Math.sqrt(i);
  cylinder(d,r*cosine(a),1.1875,.475+r*sine(a),.0375,.0125,38,5);
 }
 d.part('furniture','Pizza on an oak peel',1);
}

function prepTable(d){
 for(const u of [-2.25,-.65])for(const b of [-1.7375,-1.0875])
  d(u,.0625,b,u+.1,.9375,b+.1,40);
 d(-2.2875,.225,-1.75,-.5125,.3,-.975,9);
 d(-2.2875,.8125,-1.75,-.5125,.9375,-.975,8);
 d(-2.35,.9375,-1.825,-.45,1,-.9,28);
 for(let i=0;i<5;i++){
  const u=-2.2+.31*i;
  d(u,.3,-1.625,u+.25,.55,-1.0875,i%2?9:8);
  d(u+.05,.4375,-1.0875,u+.2,.4875,-1.075,40);
 }
 herb(d,-2.075,1,-1.45,.1875);
 for(let i=0;i<5;i++)cylinder(d,-1.62,1+i*.0375,-1.175,.2125,.0375,34,12);
 d(-1.35,1,-1.475,-.6375,1.05,-1.0125,9);
 d(-1.275,1.05,-1.3,-.7,1.1375,-1.2125,8);
 d(-1.3625,1.075,-1.275,-.6125,1.1125,-1.2375,40);
 for(const u of [-1.4,-1.1875]){
  cylinder(d,u,1,-1.65,.0625,.2375,35,7);
  cylinder(d,u,1.2375,-1.65,.0375,.1125,35,6);
  cylinder(d,u,1.35,-1.65,.0375,.0375,55,6);
  d(u-.05,1.0625,-1.6,u+.05,1.1625,-1.575,57);
 }
 d.part('furniture','Pizza station • basil, plates, rolling pin and oil',0,{kg:145});
}

function outdoorKitchen(s,x,z){
 const f=frame(s,'Sweet Hollow • Tudor pergola',x,z),d=drawing(s,x,z,2,f);
 // Staggered flagstones above a shallow gravel bed. The joints and
 // the low, offset stepping stones lead straight back to the garden door.
 d(-3.3,0,-2.55,3.3,.0375,2.55,44);
 for(let i=0;i<8;i++){
  const b=-2.55+5.1*i/8;
  for(let j=0;j<8;j++){
   const u=-3.3+(j-(i%2)*.5)*.95;
   d(Math.max(-3.3,u),.0375,b,Math.min(3.3,u+.9375),.0625,b+.625,(i*3+j)%5?51:21);
  }
 }
 for(let i=0;i<4;i++){
  const u=1.1+i*.15,b=2.775+i*.6;
  d(u-.4625,0,b,u+.4625,.0375,b+.4125,51);
 }
 d.part('slab','Pergola • running-bond terrace');
 for(const k of signs)for(const j of signs){
  const u=k*2.75,b=j*1.975;
  d(u-.2,.0625,b-.2,u+.2,.2125,b+.2,25);
  d(u-.225,.2125,b-.225,u+.225,.2875,b+.225,28);
  d.part('slab','Pergola • sandstone shoe');
  d(u-.1125,.2875,b-.1125,u+.1125,2.6875,b+.1125,8);
  d.part('post','Pergola • oak column',0,{strength:198000});
  const brace=v=>[k*v-.1,b-.075,k*v+.1,b+.075];
  d.band(2.0625,2.6875,brace(2.5375),brace(1.9125),10,8);
 }
 for(const k of signs)for(const j of signs){
  const u=2.6*k,b=1.975*j;
  d(u-.075,2.0125,b-.0875,u+.075,2.1625,b+.0875,29)[8]=.085;
 }
 d.formed('trim','Pergola • oak knee braces and straps',1);
 for(const j of signs){
  const b=j*1.975;
  d(-3.125,2.6875,b-.125,3.125,2.925,b+.125,8);
  for(const k of signs){
   for(let i=0;i<4;i++){
    const u=k*(3.15+i*.05);
    d(u-.025,2.725+.0375*i,b-.125,u+.025,2.925,b+.125,9);
   }
  }
 }
 d.part('beam','Pergola • double oak lintels',1);
 for(let i=-5;i<=5;i++){
  const u=i*.55;
  d(u-.0625,2.925,-2.325,u+.0625,3.1375,2.325,9);
  for(const k of signs)for(let j=0;j<3;j++){
   const b=k*(2.3625+j*.075);
   d(u-.0625,2.975+j*.05,b-.0375,u+.0625,3.1375,b+.0375,8);
  }
 }
 for(let j=-6;j<=6;j++){
  const b=j*.375;
  if(j===-3){
   d(-3.025,3.1375,b-.0375,.625,3.2125,b+.0375,8);
   d(1.025,3.1375,b-.0375,3.025,3.2125,b+.0375,8);
  }else d(-3.025,3.1375,b-.0375,3.025,3.2125,b+.0375,j%4?8:9);
 }
 d.part('beam','Pergola • scalloped rafters and open lattice',1);
 // Suspended festoons, hung outside the face of the front lintel.
 // Each pendant meets its own low point in the sagging cable.
 for(let i=0;i<45;i++){
  const u=(i-22)*.125,y=2.475+.3*((i-22)/22)**2;
  d(u-.0625,y,2.1,u+.0625,y+.0375,2.125,56)[8]=.032;
  if(i%4===2){
   d(u-.025,y-.075,2.0875,u+.025,y,2.1375,29)[8]=.085;
   cylinder(d,u,y-.1625,2.1125,.05,.0875,18,6);
   cylinder(d,u,y-.1875,2.1125,.025,.025,18,4);
  }
 }
 d.part('fixture','Pergola • warm festoon lights',1);
 // A climbing rose at one post trails across the high, sunny return.
 for(let i=0;i<25;i++){
  const u=2.75+.1375*sine(i*.6),y=.3+.1*i;
  d(u-.05,y,2.0875,u+.05,y+.1125,2.1375,15);
  if(i%2===0){
   if(i%6===0){
    d(u-.0125,y+.075,2.1375,u+.0125,y+.1375,2.3125,15);
    d(u-.0625,y+.1,2.3125,u+.05,y+.2,2.3625,38);
   }
   d(u-.125,y+.0375,2.1375,u+.125,y+.1875,2.3125,i%4?14:42);
  }
 }
 d.part('trim','Pergola • climbing rose');
 prepTable(d);
 pizzaOven(s,x-.825,z+1.125);
}

// The fan widens and reclines as it rises. Each stave keeps its own
// rounded-over height, with two skids continuing down to the gravel.
function adirondack(s,x,z,side,paint,drink){
 const d=drawing(s,x,z,side,null,lawn+.05);
 for(let i=-3;i<=3;i++){
  const y=1.1875-.0125*i*i;
  const bottom=[i*.0875-.0375,-.275,i*.0875+.0375,-.2125];
  const top=[i*.1125-.05,-.55+.0125*Math.abs(i),i*.1125+.05,-.4875+.0125*Math.abs(i)];
  d.band(.3,y,bottom,top,10,paint);
 }
 for(const k of signs){
  const u=.325*k,runner=b=>[u-.0375,b,u+.0375,b+.175];
  d.band(0,.4125,runner(-.5375),runner(.15),10,paint);
  d(u-.05,0,.2,u+.05,.6125,.3,paint);
  d(u-.05,.2,-.3625,u+.05,.6125,-.275,paint);
  d(u-.1,.6125,-.4,u+.1,.675,.4125,paint);
  d(u-.075,.675,-.3625,u+.075,.6875,.3625,paint);
  for(const v of [-.3375,.25])d(u-.0125,.6875,v-.0125,u+.0125,.7,v+.0125,55)[8]=.23;
 }
 for(let i=0;i<7;i++){
  const b=-.2125+.0875*i,h=.35+i*.01875;
  d(-.35,h-.05,b,.35,h,b+.075,paint);
  for(const k of signs){
   const u=.3*k;
   d(u-.0375,.225,b,u+.0375,h-.05,b+.0875,paint);
  }
 }
 d(-.3375,.2625,-.3375,.3375,.3375,-.1875,paint);
 d(-.3625,.675,-.45,.3625,.7625,-.375,paint);
 d(-.35,.325,.275,.35,.4,.35,paint);
 d.formed('prop','Adirondack chair • raked fan back and broad arms',0,21);
 if(side===1){
  // A folded wool throw draped over the outside arm, striped at the hem.
  for(let i=0;i<9;i++){
   const b=-.2+i*.05,m=i%4===1?39:38;
   d(-.4625,.6875,b,-.2,.725,b+.05,m);
   d(-.4625,.325,b,-.425,.6875,b+.05,m);
   d(-.4625,.275,b,-.425,.325,b+.05,39);
   d(-.4625,.2,b,-.425,.275,b+.05,m);
   d(-.45,.1625,b,-.4375,.2,b+.025,39);
  }
  d.part('furniture','Fire circle • striped wool throw');
 }
 if(drink){
  cylinder(d,.325,.6875,.075,.05,.15,drink,8);
  cylinder(d,.325,.8375,.075,.05,.0125,54,8);
  d(.3,.85,.075,.35,.8625,.0875,56);
  d.part('furniture','Cold drink on the chair arm');
 }
}

function firepit(s,x,z){
 const d=drawing(s,x,z);
 // Keep the intervening grass between flags. Only the last stone
 // disappears into the gravel at the end of the existing side walk.
 cylinder(d,0,0,0,3,.05,44,64);
 for(let j=0;j<4;j++){
  const u=3.7-j*.5625,b=-2.3+j*.35;
  d(u-.225,0,b-.2375,u+.225,.0375,b+.2375,20);
 }
 d.part('slab','Fire circle • pea gravel and path');
 // Real staggered stones: split each chord on a different angular joint
 // in each course, and vary both the set-back and the colour of the rock.
 const random=sequence(37239);
 cylinder(d,0,.05,0,.65,.0875,19,24);
 d.part('wall','Firepit • ash bed');
 for(let j=0;j<3;j++){
  const n=36,r=[.925,.9,.975][j],y=.05+.1375*j,offset=j%2?.75:.25;
  const stones=[20,51,16,20,51,28,20,16,51,20,51,16];
  for(let i=0;i<n;i++){
   const b=r*(2*i/n-1),B=b+2*r/n,mid=(b+B)/2;
   const out=snap(Math.sqrt(r*r-mid*mid)),inside=snap(Math.sqrt(Math.max(0,.65**2-mid*mid)));
   for(const k of signs){
    let start=k<0?-out:inside;
    const end=k<0?-inside:out;
    // Every sixth ray has a parallel opposite. Split only where the
    // joint passes through this side of the annulus.
    const cuts=[];
    for(let t=0;t<6;t++){
     const a=(t+offset)*Math.PI/6,cut=snap(mid*cosine(a)/sine(a));
     if(cut>start&&cut<end)cuts.push(cut);
    }
    cuts.sort((a,b)=>a-b);cuts.push(end);
    for(const stop of cuts){
     const u=(start+stop)*.5;
     const idx=(Math.floor(azimuth(mid,u)*6/Math.PI-offset)+12)%12;
     d(start,y,b,stop,y+.1375,B,stones[(idx+5*j)%12]);
     start=stop;
    }
   }
  }
  const ring=d.part('wall','Firepit • fieldstone course '+(j+1));
  ring.surface=4*S;
 }
 for(const b of [-.2375,.0875]){
  d(-.4125,.1375,b,.4125,.2875,b+.15,15);
  d(-.425,.15,b+.0125,-.4125,.275,b+.1375,8);
  d(.4125,.15,b+.0125,.425,.275,b+.1375,19);
 }
 for(const u of [-.2625,.1125]){
  d(u,.2875,-.4,u+.15,.425,.4,19);
  d(u+.0125,.3,.4,u+.1375,.4125,.4125,9);
  d(u+.025,.425,-.325,u+.1,.4375,.325,15);
 }
 for(let j=0;j<18;j++){
  const a=j*2.39996,r=.46*Math.sqrt(j/18),u=r*cosine(a),b=r*sine(a);
  d(u-.05,.1375,b-.05,u+.05,.2125+random()*.0375,b+.05,j%5?19:52);
 }
 d.part('prop','Firepit • charred birch logs and embers');
 // An open-sided firewood carrier in the gap between two seats.
 for(const u of [-1.925,-1.15]){
  for(const b of [-1.725,-1.2375])d(u,.05,b,u+.0375,.6,b+.0375,29)[8]=.18;
  d(u,.6,-1.725,u+.0375,.6375,-1.2,29)[8]=.18;
 }
 for(const b of [-1.725,-1.2375])d(-1.925,.1375,b,-1.1125,.1875,b+.0375,29)[8]=.19;
 for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
  const u=-1.8625+(i+.5*j)*.1375,y=.1875+j*.125,b=-1.1-.075*random();
  d(u,y,-1.8,u+.125,y+.125,b,15);
  d(u+.0125,y+.0125,b,u+.1125,y+.1125,b+.025,(i+j)%3?9:8);
 }
 d.part('furniture','Fire circle • loaded iron log carrier',0,{kg:63});
 adirondack(s,x-.1375,z-2.1,0,41,32);
 adirondack(s,x-2.075,z+.125,1,9,0);
 adirondack(s,x+.2,z+2,2,41,0);
 adirondack(s,x+1.9875,z+.2,3,9,35);
}

// Lot offsets are in world axes. Keep complete assemblies on grass,
// including the projecting stairs, pier shoes and the tree's rear trunk.
export function backyards(s,lots){
 for(const {id,x,z} of lots){
  if(id===1){
   // West of the Victorian walk, then south of the park promenade.
   treehouse(s,x-10.75,z-12.875);
   trampoline(s,x+1.125,z-10.125);
  }else if(id===2){
   // The half-court and its bleachers fill the middle of the rear lot.
   swimmingPool(s,x-18.125,z-8.75);
   gardenShed(s,x+12.5,z-15.5);
  }else if(id===3)outdoorKitchen(s,x+.25,z+14.25);
  // Keep the entire gravel circle west of the Hollow Lanes crosswalk.
  else if(id===4)firepit(s,x-5.25,z+22.625);
 }
}
