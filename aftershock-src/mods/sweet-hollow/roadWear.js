// Sweet Hollow Court. Small work is dimensioned in the same 12.5 mm cells
// as the castings in terrain.js. All placements are in world metres.
import {pen,stock,gauges,letters,cylinder} from '../../solid/kit.js';
import {cell,S,dims,properties,merge,subtract} from '../../solid/runs.js';
import {sequence} from '../../solid/matter.js';
import {slateProfile} from '../../solid/slate.js';
import {valve} from '../../solid/reservoir.js';

function grid(x,y,z,side=0){
 const p=pen(x,y,z,side);
 const d=(a,b,c,A,B,C,m)=>p(a*S,b*S,c*S,A*S,B*S,C*S,m);
 d.take=p.take;
 return d;
}

// Mill one shallow rectangle per drawing, including across paving seams.
// Return the interstices as asphalt. Every tyre, ray and subsequent crater
// sees the same top at Y=0. Keep the original road and cover part IDs.
function repack(s,n,runs){
 n.runs=runs;n.data=properties(runs);n.bounds=n.data.bounds;n.base=n.bounds[1]*S;
 s.stock.add(n);
}
// All strokes on a patch share a depth. Split only the remaining blank
// areas at each stroke, stopping as soon as a rectangle is filled.
function fill(ink,patch,across){
 const runs=[],y=patch[1];
 const u=across?2:0,v=2-u;
 function span(x,z,X,Z,m,w){
  const a=new Array(8);
  a[u]=x;a[v]=z;a[1]=y;a[u+3]=X;a[v+3]=Z;a[4]=0;a[6]=m;a[7]=w;
  runs.push(a);
 }
 function area(x,z,X,Z,i){
  for(;i<ink.length;i++){
   const a=ink[i];
   if(a[u]>=X||a[v]>=Z||a[u+3]<=x||a[v+3]<=z)continue;
   if(x<a[u]){area(x,z,a[u],Z,i+1);x=a[u];}
   if(X>a[u+3]){area(a[u+3],z,X,Z,i+1);X=a[u+3];}
   if(z<a[v]){area(x,z,X,a[v],i+1);z=a[v];}
   if(Z>a[v+3]){area(x,a[v+3],X,Z,i+1);Z=a[v+3];}
   span(x,z,X,Z,a[6],a[7]);
   return;
  }
  span(x,z,X,Z,4,0);
 }
 area(patch[u],patch[v],patch[u+3],patch[v+3],0);
 return runs;
}
function streetPlan(){
 const plan=[],rand=sequence(64781);
 function print(x,z,tag,draw,cover=false,water=false){
  const u=cell(x),v=cell(z),bottom=cover||water?-2:-1;
  const ink=[];
  function mark(a,b,A,B,m,wear=0){
   if(a>=A||b>=B)return;
   ink.push([u+a,bottom,v+b,u+A,0,v+B,m,wear]);
  }
  draw(mark);
  const patch=dims(ink);
  // The first stroke owns its cells, even under a leaf or a worn edge.
  const runs=merge(fill(ink,patch,cover||water||patch[5]-patch[2]>patch[3]-patch[0]));
  plan.push({x,z,tag,runs,patch,cover,water});
 }
 // These three circles are the raised access covers in terrain.js.
 // Rust in the annulus, a dark joint, worn ribs and paired lifting eyes.
 for(const [x,z] of [[-19,2.4],[15,-2.3],[44,6.65]]){
  print(x,z,'Manhole • cast iron',d=>{
   for(const k of [-16,16])d(k-2,-3,k+2,3,56);
   for(let j=-4;j<=4;j++){
    const w=Math.floor(Math.sqrt(23*23-(5*Math.abs(j)+1)**2));
    d(-w,j*5-1,w,j*5+1,11);
   }
   for(let j=-27;j<28;j+=2){
    const r=Math.round(Math.sqrt(784-j*j)),a=Math.round(Math.sqrt(Math.max(0,625-j*j)));
    d(-a,j-1,a,j+1,29);
    d(-r,j-1,r,j+1,Math.abs(j)%6===1?11:30,13);
   }
  },true);
 }
 // Bronze square wrench socket in the dished centre of a cast water box.
 for(const [x,z] of [[-28,-4.875],[-16,4.85],[-2.25,-5.125],[20,-4.8],[32.5,4.625],[59,6]]){
  print(x,z,'Water valve cap',d=>{
   d(-2,-2,2,2,55);d(-3,-3,3,3,56);
   for(let j=-9;j<=9;j+=2){
    const h=Math.round(Math.sqrt(100-j*j)),r=Math.round(Math.sqrt(Math.max(0,49-j*j)));
    d(-r,j-1,r,j+1,11);d(-h,j-1,h,j+1,29);
   }
  },false,true);
 }

 // Paired four-inch stripes follow the parabolic approach. Break each
 // chord at a change of one cell, and retire the paint before the homes.
 for(let i=0;i<8;i++){
  const x=-63.5+i*6.5;
  print(x,0,'Weathered double yellow',d=>{
   const centre=t=>Math.round(.4*Math.max(0,-40-x-t*S)**2);
   for(const k of [-9,9]){
    let start=Math.floor(4*rand());
    while(start<243){
     const z=centre(start)+k;
     let end=start+1;
     while(end<243&&end-start<44&&centre(end)+k===z)end++;
     const edge=rand()<.14?2:0;
     d(start,z-4+edge,end,z+4,23,9+Math.floor(rand()*15));
     start=end;
    }
   }
  });
 }
 // The STOP blade at -35 faces arriving traffic. Let the two wheel paths
 // eat into the leading edge of the white thermoplastic.
 print(-35.85,0,'Faded stop bar',d=>{
  for(let z=19;z<454;){
   const tread=Math.min(Math.abs(z-157),Math.abs(z-293))<23;
   const end=Math.min(454,z+5+Math.floor(rand()*14));
   const loss=Math.floor(rand()*(tread?15:5));
   d(-15+loss,z,15-Math.floor(rand()*5),end,22,(tread?27:13)+Math.floor(rand()*12));
   z=end+(rand()<(tread?.32:.08)?1:0);
  }
 });

 // Meandering sealant, with a second finer pour where the split forks.
 // The condition travels with the bitumen if a blast lifts the patch.
 for(const [x,z,len,cross] of [
  [-60,4.2,234,0],[-48,-3,181,1],[-38.5,-3.6,133,0],[-31,2.6,181,1],
  [-25,-2.6,252,0],[-19.75,2.1,137,1],[-11,3.85,243,0],[-8,-4,221,1],
  [2,1.6,284,0],[8.5,-3.1,161,0],[16.2,-3.65,200,1],[23,3.2,296,0],
  [30,-2.9,238,0],[38.4,2,217,1],[43,5.75,207,0],[46,-8.5,270,0],
  [51,9,182,0],[57,-10,259,1],[61.55,-2.5,315,1]
 ]){
  print(x,z,'Tar repair',d=>{
   const line=cross?(a,b,A,B,m,w)=>d(b,a,B,A,m,w):d;
   const fork=len*(.27+.46*rand()),turn=rand()<.5?1:-1;
   let off=0,drift=turn;
   for(let i=0;i<len;){
    const end=Math.min(len,i+4+Math.floor(rand()*12));
    if(rand()<.19)drift=-drift;
    const v=off+drift+Math.floor(rand()*5)-2,w=end>len-18?1:2;
    line(i,Math.min(v,off)-w,end,Math.max(v,off)+w,4,26+Math.floor(rand()*9));
    if(i<fork&&end>=fork){
     const sign=rand()<.5?1:-1,n=3+Math.floor(rand()*6);
     for(let j=0;j<n;j++){
      const b=v+sign*(j*3+1),a=i+4*j;
      line(a,b-2,a+5,b+2,4,29-j);
     }
    }
    off=v;i=end;
   }
  });
 }

 // Two asymmetric tide marks run down to each real grate. The drifts
 // catch against the upstream cheek, leaving the drain slots open.
 for(const [x,side] of [[-35,-1],[-5,-1],[14,-1],[-14,1],[5,1],[14,1]]){
  for(const dir of [-1,1]){
   print(x,side*6,'Gutter leaves and runoff',d=>{
    const mark=(a,b,A,B,m,w)=>d(dir<0?-A:a,side<0?b:-B,dir<0?-a:A,side<0?B:-b,m,w);
    const run=dir<0?156:110;
    for(let j=0;j<(dir<0?10:5);j++){
     const u=43+Math.floor(rand()**2*(run-53)),v=4+Math.floor(rand()*19);
     // Use opaque ochre and moss here. Live foliage is passable and
     // would leave a one-cell hollow in the wheel contact surface.
     const m=[8,63,59,40,9][Math.floor(rand()*5)],k=j%2?1:-1;
     mark(u-3,v-1,u+3,v+1,m);mark(u-1,v-3,u+2,v+3,m);
     mark(u+2*k-1,v+1,u+2*k+1,v+3,m);
    }
    for(let j=0;j<7;j++){
     const a=40+Math.floor((run-40)*j/7),b=40+Math.floor((run-40)*(j+1)/7);
     mark(a,2,b,Math.floor(11-j+rand()*4),11,4);
     mark(a,0,b,Math.floor(26-3*j+rand()*5),4,20-j);
    }
   });
  }
  print(x,side*5.6,'Storm drain wash',d=>{
   for(let j=-4;j<4;j++){
    const a=j*9,h=Math.round(6+(1-Math.abs(j+.5)/4)*rand()*24);
    d(a,side<0?0:-h,a+9,side<0?h:0,4,17+Math.floor(rand()*12));
   }
  });
 }
 return plan;
}
// Fixed, uncut drawings only. Builder packs the spans into each new site.
// No cut, open valve or live Part is shared between rounds.
const street=streetPlan();
function pavement(s){
 const cuts=[];
 for(const {x,z,tag,runs,patch,cover,water} of street){
  if(cover){
   const n=s.nodes.find(n=>n.kind==='road'&&n.pinned&&!n.paving&&n.bounds[1]===0&&
    n.bounds[4]===2&&n.bounds[0]===cell(x)-28&&n.bounds[2]===cell(z)-28);
   if(n){repack(s,n,runs);n.tag=tag;}
   else s.add('road',runs,null,0,{tag});
  }else{
   const n=s.add('road',runs,null,0,{tag});
   if(water)valve(n,x,0,z,185);
  }
  cuts.push(patch);
 }
 const overlaps=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[2]<b[5]&&a[5]>b[2];
 for(const n of s.nodes){
  if(!n.paving||n.bounds[1]>=0||n.bounds[4]<0)continue;
  const local=cuts.filter(b=>overlaps(n.bounds,b));
  if(!local.length)continue;
  const keep=[],removed=[];
  for(const a of n.runs){
   if(a[6]!==4||a[4]!==0){keep.push(a);continue;}
   let spans=[a];
   for(const b of local){
    if(!overlaps(a,b))continue;
    const out=[];
    for(const v of spans)subtract(v,b,out,removed);
    spans=out;
   }
   keep.push(...spans);
  }
  if(removed.length)repack(s,n,keep);
 }
}

// A post is the solver's load-bearing pier. The tenons, seats and contents
// above each one live in the frame, so cutting its foot frees the load.
function frame(s,name,x,z){
 const f=s.frame(name);
 f.fitted=true;f.x=x;f.z=z;
 return f;
}
function library(s,x){
 const z=-7.45,f=frame(s,'Little Free Library',x,z),d=grid(x,.15,z);
 function part(kind,tag,seat=1){
  return s.add(kind,gauges(d.take(),kind),f,seat,{bay:0,tag});
 }
 d(-8,0,-8,8,5,8,20);
 d(-6,5,-6,6,66,6,8);
 d(-12,66,-9,12,69,9,9);
 d(-22,69,-12,22,72,12,8);
 part('post','Library • cedar post',0);
 d(-37,72,-19,37,76,20,9);
 part('slab','Library • oak base');

 // Tongue and groove back, two shelves, painted face frame and a brass
 // latch. The book spines, page blocks and shelf gaps are actual stock.
 d(-34,76,-17,34,129,-15,8);
 for(const a of [-34,31])d(a,76,-15,a+3,129,15,9);
 d(-31,101,-15,31,103,15,8);
 // The cap overhangs the cabinet and bears on both eave courses.
 d(-36,129,-22,36,132,22,9);
 for(const u of [-34,31])for(let j=0;j<4;j++){
  const w=20-j*5;
  d(u,132+3*j,-w,u+3,135+3*j,w,9);
 }
 for(const u of [-34,30])d(u,76,15,u+4,129,18,35);
 for(const [b,t] of [[76,80],[100,104],[118,129]])d(-30,b,15,30,t,18,35);
 for(const y of [84,111])d(-35,y,18,-29,y+3,19,55);
 d(31,93,18,33,104,20,55);d(30,97,20,34,100,23,55);
 letters(d,'FREE BOOKS',0,120,18,1,41,1,1);
 part('wall','Little Free Library • free books');
 for(const [y,h] of [[80,100],[104,118]]){
  d(-30,y,16,30,h,17,10);
  part('sash','Library • glazed door');
 }

 const cloth=[35,38,33,63,40,41,46,60];
 for(const y of [76,103]){
  let u=-30;
  for(let j=0;j<(y===76?12:9);j++){
   const w=3+(j*7+y)%3,h=15+(j*11+y)%9,b=11-j%3;
   d(u,y,-9,u+w,y+h,b,57);
   d(u,y,b,u+w,y+h,b+1,cloth[(y+j*3)%8])[8]=.12;
   d(u+1,y+h-5,b+1,u+w-1,y+h-3,b+2,j%3?57:55)[8]=.09;
   u+=w;
  }
  s.add('furniture',d.take(),f,1,{bay:0,tag:'Library • book exchange',solid:true});
  if(y===103)for(let j=0;j<3;j++){
   const h=y+j*4;
   d(10,h,-6,29,h+3,11,57);d(9,h+3,-6,30,h+4,12,cloth[j+1])[8]=.15;
  }
 }
 s.add('furniture',d.take(),f,1,{bay:0,tag:'Library • stacked paperbacks',solid:true});
 // Draw both pitches from the ridge outward. slateProfile needs the
 // original, unmerged pair of timber and tile runs at every station.
 for(const k of [-1,1]){
  for(let i=0;i<5;i++){
   const a=k<0?-5*(i+1):5*i,h=132+3*(4-i);
   d(-40,h,a,40,h+11,a+5,8)[8]=.13;
   d(-40,h+11,a,40,h+14,a+5,13)[8]=.26;
  }
  const roof=part('roof','Library • pitched tile roof');
  roof.surface=slateProfile(roof,5,.15+132*S,3*S,k);
 }
 d(-40,158,-3,40,161,3,24)[8]=.07;
 part('trim','Library • copper ridge');
}

function island(s){
 // Reserve the planted west face and the specimen tree. The stone seat
 // looks south across the turning circle, the inscription faces north.
 const x=52,z=3.825,f=frame(s,'Island stone bench',x,z);
 const seat=grid(x,.15,z);
 for(const a of [-47,47]){
  for(const [lo,hi,w,r] of [[0,4,13,17],[4,8,11,15],[8,23,8,13],[23,26,10,15],[26,29,12,17]])
   seat(a-w,lo,-r,a+w,hi,r,lo===4?16:20);
  s.add('post',seat.take(),f,0,{bay:0,tag:'Bench • granite trestle'});
 }
 seat(-72,29,-18,72,31,18,16);
 seat(-74,31,-19,74,37,19,20);
 for(const u of [-76,74])seat(u,31,-17,u+2,37,17,20);
 seat(-73,37,-18,73,38,18,20);
 s.add('slab',seat.take(),f,1,{bay:0,tag:'Stone bench • bullnose seat'});

 // A glacial erratic with one high shoulder. Round the rock itself at
 // 5 cm resolution, keeping the incised lettering on the finer lattice.
 const d=grid(52,.15,-3.8375,2);
 for(const [y,Y,l,r,b,t,m] of [
  [0,7,-89,85,-15,15,16],[7,13,-94,87,-18,18,20],
  [13,19,-93,90,-19,19,20],[19,25,-89,87,-19,18,20],
  [25,33,-88,85,-19,17,20],[33,42,-84,88,-19,17,20],
  [42,49,-80,86,-19,17,20],[49,54,-79,83,-18,17,20],
  [54,58,-75,81,-18,17,20],[58,62,-68,78,-17,16,20],
  [62,67,-48,76,-15,14,20],[67,71,-21,69,-14,13,20],
  [71,75,-8,65,-11,12,20],[75,79,12,55,-8,9,20],
  [79,82,27,49,-6,7,20]
 ]){
  d(l,y,b,r,Y,t,m);
  d(l-6,y,b+5,l,Y,t-4,m);d(r,y,b+4,r+5,Y,t-6,m);
 }
 const stone=s.add('patch',d.take(),null,0,{tag:'Island • glacial boulder'});
 stone.surface=4*S;
 // The dark bed shows only through the actual cuts in the limestone.
 letters(d,'SWEET HOLLOW',0,33,19,2,29,1,2);
 const cuts=merge(d.take());
 d(-76,25,19,76,54,21,28);
 const face=stock(d.take(),cuts);
 d(-76,25,17,76,54,19,29);
 s.add('trim',d.take().concat(merge(face)),null,0,{tag:'SWEET HOLLOW • carved stone plaque'});
}

// Mortised two-rail cedar. Each lift bears on the four posts below it.
// Break the runs at the woodland paths and step back with the bend.
function splitRail(s,x,z){
 const pitch=216,f=frame(s,'Cedar split-rail fence',x+pitch*1.5*S,z),d=grid(x,.15,z);
 for(let level=0;level<2;level++){
  const low=level?37:0,h=level?66:28;
  for(let j=0;j<=3;j++){
   const u=j*pitch;
   d(u-5,low,-6,u+5,h,6,8);
   for(const a of [u-6,u+5])d(a,low,-4,a+1,h,4,8);
   s.add('post',d.take(),f,level,{tag:'Split rail • cedar post',bay:Math.min(j,2)});
  }
  for(let j=0;j<=3;j++){
   const u=j*pitch;
   d(u-6,h,-5,u+6,h+9,5,8);
   if(level){
    const top=h+19+(j*5)%3;
    d(u-6,h+9,-5,u+6,top,5,8);
    d(u-5,top,-4,u+5,top+1,4,9);
   }
   if(j===3)break;
   const a=u+6,b=u+pitch-6;
   d(a,h+1,-3,b,h+8,3,j===level?9:8);
   d(a+9,h+8,-2,b-12,h+9,2,9);
   d(a+13,h,-1,b-10,h+1,2,8);
   d(a+21,h+3,3,b-8,h+6,4,8);
   // The thin end checks darken where the tenons enter the mortises.
   for(const v of [a,b-4])d(v,h+2,3,v+4,h+7,4,40);
  }
  s.add('slab',d.take(),f,level+1,{bay:0,tag:'Split rail • weathered cedar'});
 }
}

// A wall-mounted saddle and three turns of garden hose, with real air
// through the centre. Keep the leading tail and nozzle in front of the
// windings. The bronze stopcock is the origin of the finite water jet.
function hosePattern(){
 const d=grid(0,0,0),paint=35;
 const ring=(u,v,w,U,V,W,m)=>d(u,w,v,U,W,V,m);
 // Mounting plate, curved cradle and retaining strap.
 d(-5,-6,0,5,7,2,29);
 d(-3,1,2,3,6,8,11);
 d(-6,5,8,6,7,14,29);
 d(-3,7,8,3,18,9,11);
 d(-3,7,12,3,18,14,11);
 d(-3,18,8,3,20,14,29);
 for(const r of [12,15,18])cylinder(ring,0,9,0,r,3,paint,r*2,r-2);
 // A brass tap, red cross handle and short coupling on the feed end.
 d(-12,25,0,-6,31,2,55);d(-11,26,2,-7,30,12,55);
 d(-10,30,6,-8,32,8,55);d(-13,32,6,-5,34,8,32);
 d(-10,32,3,-8,34,6,32);d(-10,32,8,-8,34,11,32);
 d(-11,22,9,-7,26,12,55);d(-10,14,9,-8,22,12,paint);
 d(12,-24,12,14,-7,14,paint);d(11,-27,12,15,-24,15,55);
 d(11,-34,12,15,-27,15,37);d(12,-38,12,14,-34,15,55);
 d(15,-32,12,17,-26,14,11);
 const runs=merge(stock(d.take()));
 for(const a of runs)a[8]=a[6]===paint?.19:.32;
 return runs;
}
function stamp(d,pattern,from,to){
 for(const a of pattern)d(a[0],a[1],a[2],a[3],a[4],a[5],a[6]===from?to:a[6])[8]=a[8]??1;
 return d.take();
}
const coil=hosePattern();
function hose(s,x,z,side,paint){
 const runs=stamp(grid(x,.9,z,side),coil,35,paint);
 const n=s.add('trim',runs,null,0,{tag:'Garden hose • spigot and spray nozzle'});
 const k=side?-1:1;
 valve(n,x-k*9*S,1.225,z+k*11*S,42);
}

function fernPattern(){
 const d=grid(0,0,0),glaze=13;
 // A saucer, flared pot and rolled rim. The mass fraction allows for
 // the lightweight potting mix inside the ceramic shell.
 for(const [a,h,r,m] of [[0,2,14,glaze],[2,5,11,glaze],[7,6,12,glaze],
  [13,6,13,glaze],[19,3,14,glaze],[22,1,14,28],[23,3,14,glaze],[26,3,16,glaze],
  [29,1,14,2]])cylinder(d,0,a,0,r,h,m,12);
 const pot=d.take();
 for(const a of pot)a[8]=a[6]===glaze?.28:.55;
 // Upright new growth inside a whorl of longer, drooping fronds.
 d(-5,30,-5,5,51,5,42);
 for(let j=0;j<11;j++){
  const angle=.37+j*2.39996,c=Math.cos(angle),v=Math.sin(angle);
  const reach=j<4?14:22+j%4,high=j<4?58-j:46+j%5;
  let u=0,w=0,h=32;
  for(let i=1;i<=4;i++){
   const t=i/4,U=Math.round(reach*c*t),W=Math.round(reach*v*t);
   const H=Math.round(32+(high-32)*(2.9*t-2*t*t)-(j<4?0:7*t*t));
   const r=i===4?1:2;
   d(Math.min(u,U)-r,Math.min(h,H)-1,Math.min(w,W)-r,
     Math.max(u,U)+r,Math.max(h,H)+2,Math.max(w,W)+r,i===1?42:j%3?14:58);
   u=U;w=W;h=H;
  }
 }
 return merge(pot.concat(stock(d.take())));
}
const planter=fernPattern();
function fern(s,x,y,z,glaze,side){
 const runs=stamp(grid(x,y,z,side),planter,13,glaze);
 s.add('furniture',runs,null,0,{tag:'Porch planter • Boston fern',solid:true});
}

// Front steps and garage piers are offset from several of the drive
// centre lines, especially on the split-level. Use the actual house bays.
function frontage(s,lot){
 const {id,x,z,side}=lot;
 if(id===1)library(s,lot.walkX-2.8);
 if(!s.frames.some(f=>f.x===x&&f.z===z))return;
 if(id===1){
  hose(s,x+10.2,z+4.175,side,35);
  for(const k of [-1,1])fern(s,x+k*1.1,.6,z+6.45,28,1+k);
 }else if(id===2){
  hose(s,x+5.8375,z+5.6,side,60);
  fern(s,x-.25,.325,z+6.4,33,2);
 }else if(id===3){
  hose(s,x+9.5,z-4.625,side,35);
  for(const k of [-1,1])fern(s,x-.15+k*1.05,.3,z-6.2,13,2+k);
 }else if(id===4){
  hose(s,x+7.9,z-6.2,side,60);
  fern(s,x+3.625,.3,z-7.5,35,3);
 }
}

export function roadWear(s,lots){
 pavement(s);
 island(s);
 // Leave the station's turnout and striped crew walk clear all the way to the curb.
 for(const [x,z] of [[-63.5,-9.4],[-51.5,-10.65],[-63.5,13.4],[-45.75,11.45]])splitRail(s,x,z);
 for(const lot of lots)frontage(s,lot);
}
