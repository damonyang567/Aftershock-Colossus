// West end of the court. The switchyard is on the extension of the
// playable road, with the district water connection on the public side.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {S,U,cell,box,merge,dims,distance2} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {cistern,valve} from '../../solid/reservoir.js';
import {doubleHungWindow} from '../../solid/windowKit.js';
import {coffeeCup} from './interiorDetails.js';
import {pitchedRoof} from './pitchedRoof.js';

const grade=.2,bankX=-2.625,bankZ=[-4.5,.25,5];
const snap=v=>cell(v)*S;
function frame(s,name,x,z){
 const f=s.frame(name);
 f.x=x;f.z=z;f.fitted=true;
 return f;
}
function fit(s,d,kind,tag,f=null,seat=0,bay=-1){
 const rows=gauges(d.take(),kind);
 for(const a of rows){
  if(a[6]===18||a[6]===52||a[6]===50)a[10]=3;
 }
 return s.add(kind,merge(stock(rows)),f,seat,{tag,bay});
}
// Net only the turned parts. The mould is rebuilt from the remaining
// chords after a hit. Keep the square bolt heads and sign lettering sharp.
function turned(s,d,kind,tag,pitch=.0375,f=null,seat=0){
 const n=fit(s,d,kind,tag,f,seat);
 n.stock=true;n.surface=pitch;n.blend=true;
 return n;
}
const alongX=d=>(z,x,y,Z,X,Y,m)=>d(x,y,z,X,Y,Z,m);
const alongZ=d=>(x,z,y,X,Z,Y,m)=>d(x,y,z,X,Y,Z,m);
const shellPen=(d,gauge)=>(...args)=>{
 const a=d(...args);a[8]=gauge;return a;
};

// The same course fitter used for gables also describes battered legs,
// angle braces and individual wire strands. An intact length draws as
// one prism. A cut stops the fitted faces at the last surviving course.
function steelwork(s,originX,originZ){
 const runs=[],bands=[];
 function bar(x,y,z,X,Y,Z,w,depth,m,gauge,step){
  const first=runs.length;
  const n=Math.max(1,Math.min(cell(Y)-cell(y),Math.ceil(Math.max(Math.abs(X-x),Math.abs(Z-z))/step)));
  const edge=(u,h,v)=>[originX+u-w/2,h,originZ+v-depth/2,originX+u+w/2,originZ+v+depth/2];
  const low=edge(x,y,z),high=edge(X,Y,Z);
  // Widen the physical section just enough to lap adjacent slices.
  // Keep the linear mass of the rolled section on that wider envelope.
  const a=Math.max(w,Math.abs(X-x)/n+S),b=Math.max(depth,Math.abs(Z-z)/n+S);
  for(let i=0;i<n;i++){
   // Resolve half-cell ties consistently at both ends of a wire joint.
   const t=(i+.5)/n,u=originX+x+(X-x)*t+1e-9,v=originZ+z+(Z-z)*t+1e-9;
   const run=box(u-a/2,y+(Y-y)*i/n,v-b/2,u+a/2,y+(Y-y)*(i+1)/n,v+b/2,m);
   run[8]=gauge*w*depth/(a*b);runs.push(run);
  }
  bands.push({first,end:runs.length,low,high});
 }
 function send(kind,tag,f,seat,strength){
  const n=s.add(kind,runs,f,seat,{bay:0,tag,strength});
  n.stock=true;n.surface=slateProfile(n,{bands});
  return n;
 }
 return {bar,send};
}

function foundation(s,x,z){
 // terrain.js stops at -65. Fill the gap to the western play limit.
 // Clip to earlier road stock as well, so the drawing works on a bare
 // Builder or on a site whose paved edge has already been extended.
 function pour(a,b,A,B,m,tag){
  const d=pen(x,0,z);
  d(a,-1.875,b,A,-1.5375,B,1);
  d(a,-1.5375,b,A,-.275,B,2);
  d(a,-.275,b,A,-.0875,B,16);
  d(a,-.0875,b,A,grade,B,m);
  const runs=d.take(),q=dims(runs),old=[];
  const overlaps=r=>r[0]<q[3]&&r[3]>q[0]&&r[1]<q[4]&&r[4]>q[1]&&r[2]<q[5]&&r[5]>q[2];
  for(const n of s.nodes)if(n.kind==='road'&&overlaps(n.bounds))
   for(const r of n.peek())if(overlaps(r))old.push(r.slice(0,6));
  const part=s.add('road',merge(stock(runs,old)),null,0,{tag,pinned:true});
  if(part)part.paving=true;
 }
 pour(-7,-14.25,3,14.25,44,'Switchyard • crushed basalt bed');
 pour(3,4.375,13.625,6.625,5,'Water district • service curb');
 // The public approach stops short of the yard in the street mover.
 // Bring the staff walk in from the open side of Hollow Fuel as well.
 pour(-7,-28.25,3,-14.25,3,'Switchyard • service easement');
 pour(3,-26.875,4.5,-25.125,21,'Switchyard • forecourt crossing');
 const d=pen(x,grade,z);
 // The return passes between the four tower chairs. Stop the kerbs
 // before the fence so the full width of the wicket stays walkable.
 for(let i=0;i<11;i++){
  const v=-26.875+1.75*i;
  d(-2.75,0,v,-1,.0375,v+1.7375,21);
 }
 d(-2.75,0,-7.625,-1,.0375,-6.4125,21);
 d(-1,0,-7.625,-.725,.0375,-6.4125,21);
 d(-1,0,-26.875,3,.0375,-25.125,21);
 for(const u of [-2.825,-1])d(u,0,-25.125,u+.075,.0625,-14.25,20);
 for(const u of [-2.675,-1.1375])for(let i=0;i<5;i++)
  d(u,.0375,-13.25+i*1.125,u+.0625,.05,-12.625+i*1.125,23);
 s.add('road',merge(d.take()),null,0,{pinned:true,tag:'Switchyard • staff walk'});
 // Flush-jointed precast walk. Leave clearance for the swing of both
 // leaves and carry the cable trench covers right to the control room.
 for(let i=0;i<10;i++){
  const v=-6.75+1.5*i;
  d(-.475,0,v,1.475,.0375,v+1.4875,21);
  d(-.725,0,v,-.475,.0375,v+1.4875,20);
  for(const u of [v+.175,v+1.325])d(-.65,.0375,u,-.55,.05,u+.025,29);
 }
 d(1.475,0,-.2375,3,.0375,4.1125,21);
 for(const u of [1.575,2.65])for(const v of [.05,3.675])d(u,.0375,v,u+.25,.05,v+.125,23);
 d(-2,0,7.25,-.725,.0375,8.25,21);
 d(-2,0,8.25,1.475,.075,8.375,5);
 s.add('road',d.take(),null,0,{pinned:true,tag:'Switchyard • cable trench and inspection walk'});
 // A shallow rolled lip up from the carriageway into the open gate.
 for(let i=0;i<4;i++)d(3+i*.3125,-grade,-.1875,3.3125+i*.3125,-i*.05,4.125,5);
 s.add('road',d.take(),null,0,{pinned:true,tag:'Switchyard • gate apron'});
}

// Low crash rail at the two outside edges of the turning strip. The
// rolled edges, zinc web and studs come away in individual repair bays.
function staffApproach(s,x,z){
 for(const side of [0,3]){
  const n=side?6:4,d=pen(x-4.25,grade,z-27.75,side);
  for(let j=0;j<n;j++){
   const a=j*2.25,start=side&&j===0?.0625:a;
   d(a+.125,0,-.1375,a+.25,1.075,-.025,11)[8]=.118;
   d(a+.0875,1.075,-.1625,a+.2875,1.1125,0,54);
   d(start,.575,-.025,a+2.25,.95,0,36)[8]=.123;
   for(const h of [.575,.75,.9125])d(start,h,0,a+2.25,h+.0375,.0625,54)[8]=.079;
   for(const h of [.65,.8375])d(a+.1375,h,0,a+.2375,h+.05,.0375,11);
   d(a+.075,.975,-.025,a+.3,1.05,0,23);
   fit(s,d,'trim','Service walk • galvanized guardrail');
  }
 }
 // Short hooded path lights pick out the right-angle turn at night.
 for(const [u,v] of [[-.475,-24.6],[-3.275,-20.05],[-.475,-15.5]]){
  const d=pen(x+u,grade,z+v);
  d(-.1625,0,-.1625,.1625,.0625,.1625,5);
  d(-.1125,.0625,-.1125,.1125,.725,.1125,35)[8]=.074;
  d(-.1,.725,-.1,.1,.9375,.1,18)[8]=.054;
  for(const h of [.75,.825,.9])d(-.125,h,-.125,.125,h+.025,.125,11);
  d(-.15,.9375,-.15,.15,.9875,.15,35)[8]=.105;
  fit(s,d,'mast','Service walk • shielded path light');
 }
}

// Both arrow signs face the arriving player. One points north to the
// deli forecourt, the other south at the bend in the service walk.
function direction(s,x,z,hand){
 const d=pen(x,grade,z,1),ink=shellPen(d,.085);
 if(hand>0){
  for(const u of [-.875,.825])ink(u,1.3625,.0375,u+.05,2.2625,.0875,11);
 }else{
  d(-.2,0,-.2,.2,.125,.2,5);
  d(-.075,.125,-.0625,.075,2.0625,.0875,11)[8]=.1;
 }
 ink(-1.1375,1.3,.0875,1.1375,2.1,.125,54);
 ink(-1.1125,1.325,.125,1.1125,2.075,.15,35);
 letters(ink,hand>0?'SERVICE':'PUMP 7',-hand*.2625,1.7875,.15,.025,34,3,.0125);
 letters(ink,hand>0?'VIA DELI':'ACCESS',-hand*.2625,1.4625,.15,.025,34,2,.0125);
 const arrow=(u,y,U,Y)=>ink(hand>0?u:-U,y,.15,hand>0?U:-u,Y,.1625,23);
 arrow(.55,1.65,.85,1.75);
 for(let i=0;i<6;i++)arrow(.775+i*.0375,1.475+i*.0375,.8125+i*.0375,1.925-i*.0375);
 fit(s,d,hand>0?'trim':'mast','Power + Water • service direction');
}

function boltSign(d,x,y,z,w){
 const u=w/16;
 d(x-8*u,y-8*u,z,x+8*u,y+8*u,z+.025,29);
 d(x-7*u,y-7*u,z+.025,x+7*u,y+7*u,z+.0375,23);
 for(let i=0;i<6;i++){
  const a=(i-3)*u*.75;
  d(x+a-1.375*u,y+i*u,z+.0375,x+a+1.375*u,y+(i+1)*u,z+.05,56);
  d(x-a-1.375*u,y-(i+1)*u,z+.0375,x-a+1.375*u,y-i*u,z+.05,56);
 }
 d(x-3.625*u,y-u,z+.0375,x+3.625*u,y+u,z+.05,56);
}

// Two plies, one lattice cell apart, knuckle together at every crossing.
// The diamonds are open in the shot grid. Rails stop at the post faces.
function meshPanel(s,x,z,along,width,gate=false){
 const mesh=steelwork(s,x,z),d=pen(x,grade,z,along?0:1);
 const l=.0625,r=width-.0625,base=.2,top=2.2;
 const count=Math.round((r-l)/.2875),pitch=(r-l-2*S)/count;
 const rise=(top-base)/5;
 for(const k of [-1,1]){
  for(let i=-4;i<count;i++){
   const a=Math.max(0,-i),b=Math.min(5,count-i);
   const u=j=>k>0?l+S+(i+j)*pitch:r-S-(i+j)*pitch;
   const y=grade+base+rise*a,Y=grade+base+rise*b,v=k*S/2;
   if(along)mesh.bar(u(a),y,v,u(b),Y,v,.015,S,36,.054,3*S);
   else mesh.bar(v,y,-u(a),v,Y,-u(b),S,.015,36,.054,3*S);
  }
 }
 mesh.send('trim',gate?'Open gate • chain-link mesh':'Chain-link mesh',null,0);
 for(const h of [base-.0625,top])d(l,h,-.0375,r,h+.0625,.0375,36);
 for(const a of [l,r-.025])d(a,base,-.0375,a+.025,top,-.0125,11);
 if(!gate){
  for(const h of [2.3375,2.475])d(l,h,-.0125,r,h+.0125,0,11);
 }else{
  for(const a of [0,r])d(a,base-.0625,-.0375,a+.0625,top+.0625,.0375,36);
  d(l,1.075,-.0375,r,1.1375,-.0125,11);
  d(l,.925,.0125,l+.2,1.2125,.075,29);
  d(l-.05,1.025,.075,l+.125,1.0875,.1125,55);
 }
 fit(s,d,'trim',gate?'Open gate • tubular frame and latch':'Chain-link • top rail and tension wires');
}
function perimeter(s,x,z){
 const seen=new Set();
 function line(a,b,along,len,n){
  const step=len/n;
  for(let i=0;i<=n;i++){
   const u=snap(x+a+(along?step*i:0)),v=snap(z+b-(along?0:step*i));
   const id=cell(u)+'/'+cell(v);
   if(!seen.has(id)){
    seen.add(id);
    const d=pen(u,grade,v);
    d(-.1375,0,-.1375,.1375,.1,.1375,5);
    for(const h of [.125,2.2,2.525])d(-.0625,h,-.0625,.0625,h+.05,.0625,54);
    d(-.0625,.1,-.0625,.0625,2.525,.0625,11)[8]=.108;
    d(-.0375,2.575,-.0375,.0375,2.6,.0375,36);
    fit(s,d,'mast','Chain-link • galvanized line post');
   }
   if(i<n){
    const length=along?snap(x+a+step*(i+1))-u:v-snap(z+b-step*(i+1));
    meshPanel(s,u,v,along,length);
   }
  }
 }
 line(-5.6,13.75,false,13.75,5);
 line(-5.6,0,true,.9,1);
 line(-4.7,0,false,13.75,5);
 line(-5.6,13.75,true,8.35,3);
 line(-4.7,-13.75,true,1.7,1);
 line(-.75,-13.75,true,3.5,1);
 line(2.75,13.75,false,9.5,3);
 line(2.75,-.375,false,13.375,5);
 for(const k of [-1,1]){
  const v=k<0?-.375:4.25;
  meshPanel(s,x+.4375,z+v,true,2.25,true);
  const d=pen(x+2.75,grade,z+v);
  for(const y of [.325,1.925]){
   d(-.175,y,.0375,-.0625,y+.1,.0875,29);
   d(-.15,y+.1,.0375,-.075,y+.1375,.0875,55);
  }
  d(-.1,2.6,-.1,.1,2.6875,.1,11);
  d(-.075,2.6875,-.075,.075,2.825,.075,18);
  d(-.1,2.825,-.1,.1,2.8625,.1,29);
  fit(s,d,'trim','Gate • bronze hinge pins and marker lamp');
 }
 const board=pen(x+2.75,grade,z-1.8,1),sign=shellPen(board,.085);
 for(const u of [-.6875,.65])sign(u,1.075,.0125,u+.0375,2.2,.0625,11);
 sign(-.975,.95,.0625,.975,2.0875,.1125,34);
 sign(-.9375,1.675,.1125,.9375,2.05,.1375,32);
 letters(sign,'DANGER',0,1.7375,.1375,.0375,34,2,.0125);
 boltSign(sign,-.6125,1.3125,.1125,.475);
 letters(sign,'HIGH',.25,1.375,.1125,.025,56,2,.0125);
 letters(sign,'VOLTAGE',.25,1.1,.1125,.025,56,1,.0125);
 fit(s,board,'trim','DANGER • high voltage');
 // A second enamel board identifies the utility on the side facing
 // oncoming traffic. The standoffs hook over the top rail.
 const plaque=pen(x+2.75,grade,z+5.8375,1),p=shellPen(plaque,.09);
 for(const u of [-1.175,1.125])p(u,1.375,.0375,u+.05,2.2625,.0875,11);
 p(-1.45,1.2375,.0875,1.45,2.1375,.125,55);
 p(-1.4125,1.275,.125,1.4125,2.1,.15,35);
 for(const h of [1.325,2.025])for(const u of [-1.375,1.3375])p(u,h,.15,u+.0375,h+.0375,.175,54);
 letters(p,'SWEET HOLLOW',0,1.7375,.15,.0375,34,1,.0125);
 p(-1.25,1.625,.15,1.25,1.65,.1625,55);
 letters(p,'POWER + WATER',0,1.3625,.15,.025,34,2,.0125);
 fit(s,plaque,'trim','Sweet Hollow • Power + Water');
 // The open personnel wicket faces the service path. Its overhead
 // marker bears on both post caps, completely clear of the player.
 const arch=pen(x-1.875,grade,z-13.75,2),marker=shellPen(arch,.076);
 marker(-1.2,2.6,-.075,1.2,2.675,.075,11);
 marker(-1.2,2.675,-.05,1.2,3.2375,.05,35);
 for(const h of [2.7125,3.175])marker(-1.15,h,.05,1.15,h+.025,.0625,55);
 letters(marker,'SERVICE',0,2.8,.05,.0375,34,2,.0125);
 fit(s,arch,'trim','Switchyard • service entrance');
 direction(s,x+2.75,z-7.0625,1);
 direction(s,x-3.875,z-26,-1);
}

// Cast pressure gauge with an enamel face, a red limit and a brass hub.
function gauge(d,x,y,z){
 const face=alongZ(d);
 cylinder(face,x,z,y,.1625,.0625,29,12);
 cylinder(face,x,z+.0625,y,.1375,.025,34,12);
 for(const k of [-1,0,1])d(x+k*.0875-.0125,y+(k?.0625:.0875),z+.0875,
  x+k*.0875+.0125,y+(k?.0875:.1125),z+.1,k>0?32:11);
 for(let i=0;i<5;i++)d(x-.0125-i*S,y+i*S,z+.0875,x+S-i*S,y+(i+1)*S,z+.1,11);
 d(x-.025,y-.025,z+.0875,x+.025,y+.025,z+.1125,55);
}

// Three phases in depth on each lid. Each shed overhangs a narrow neck.
// The moulded porcelain, flanges and copper takeoff are separate from
// the oil tank, so breaking a bushing alone cannot fire the oil charge.
function bushing(s,x,z,phase){
 const d=pen(x,0,z);
 cylinder(d,0,3.425,0,.25,.1,11,12);
 cylinder(d,0,3.525,0,.1875,.125,54,12);
 const n=8+phase;
 for(let j=0;j<n;j++){
  const y=3.65+.175*j,r=.2-j*.00625;
  cylinder(d,0,y,0,r,.0625,34,12);
  cylinder(d,0,y+.0625,0,r-.025,.0375,34,12);
  cylinder(d,0,y+.1,0,.08125,.075,34,8);
 }
 const h=3.65+.175*n;
 cylinder(d,0,h,0,.1375,.1,[32,31,33][phase],10);
 cylinder(d,0,h+.1,0,.1,.1125,24,8);
 return turned(s,d,'trim','Transformer • porcelain bushing '+(phase+1));
}

// Oil vapour collects under the lid. Centre the pressure pulse above
// the winding so the top blows out without drilling a second road crater.
function trip(s,oil,at,seed){
 const {x,y,z}=oil.data;
 oil.lit=true;
 s.bombs.push({x,y:y+1.1875,z,r:2.65,type:0,at,seed:seed>>>0});
}

// Only the liquid flashes over. Leave the jacket, fins, porcelain and
// buswork to the ordinary cutter, including on the first rocket impact.
// A bore or fire already set a native fuel fuse before this pressure wave.
function oilFlash(s,oil,point,radius,seed){
 const [x,y,z]=point,reach=radius*U;
 if(!oil.peek().some(a=>distance2(a,x*U,y*U,z*U)<reach*reach))return 0;
 const {cells,x:u,y:h,z:v}=oil.data;
 const delay=oil.lit||oil.stamp?0:11;
 if(delay)trip(s,oil,s.f+delay,seed);
 // Account for the vaporised oil once. It cannot become solid red
 // debris or keep supplying a new fuel charge on every pressure wave.
 s.burnt+=cells;
 s.edit(oil,[],cells);
 s.emit(48,u+.975,h,v,1.08,0);

 // A live phase must still span both porcelain terminals at the instant
 // of the fault. Each receiver passes it on only when its own tank goes.
 // Stagger the two breakers when the middle unit is the first to fail.
 let at=s.f+delay+17;
 for(const {other,phases} of oil.feeds){
  // Once both tanks have vented, blow the splice shoes free. The
  // flexible tower leads cannot cantilever an entire row of busbars.
  if(other.loose){
   for(const [,span] of phases)if(!span.loose){
    s.unpin(span);
    s.cast(span.runs,point,3.2,seed+span.id);
   }
   continue;
  }
  if(other.lit)continue;
  // A single bore can pierce the entire bank but primes just one native
  // fuel charge. A cut in the next tank does not mean it has a fuse.
  if(other.stamp&&s.bombs.some(b=>distance2(other.bounds,b.x*U,b.y*U,b.z*U)===0))continue;
  const live=phases.find(path=>path.every(n=>!n.loose&&!n.stamp));
  if(!live)continue;
  s.emit(48,live[1].data.x,live[1].bounds[4]*S,other.data.z-1.025,.84,0);
  trip(s,other,at,seed+other.id);
  at+=12;
 }
 return cells;
}

function transformer(s,x,z,id){
 const d=pen(x,0,z,1),name='Transformer T'+id;
 // The two rails bear on a concrete bund, behind a removable trench
 // grate. All six transformer faces are closed around one fuel volume.
 d(-1.875,grade,-1.65,1.875,.35,1.65,6);
 for(const u of [-1.875,1.775])d(u,.35,-1.65,u+.1,.475,1.65,5);
 d(-1.775,.35,-1.65,1.775,.475,-1.55,5);
 // Oil-darkened grate behind a striped concrete toe. The stripes are
 // cast into the curb, so blasting it apart leaves no floating decal.
 for(let j=0;j<13;j++){
  const u=-1.775+j*3.55/13;
  d(u,.35,1.5,u+3.55/13,.475,1.65,j%2?56:23)[7]=j%3*4;
 }
 d(-1.475,.35,1.225,1.475,.3625,1.475,29);
 for(let j=0;j<26;j++){
  const u=-1.4375+j*.1125;
  d(u,.3625,1.225,u+.0375,.3875,1.475,36)[7]=Math.max(2,22-4*Math.abs(j-8-id));
 }
 // A run of oil under each sampling cock falls into the existing grate.
 const tap=(id-2)*.1125;
 d(tap-.0625,.35,1.05,tap+.0875,.3625,1.225,44)[7]=25;
 d(tap-.125,.35,1.1,tap-.0625,.3625,1.1875,44)[7]=17;
 fit(s,d,'slab',name+' • oil catchment');
 for(const u of [-1.125,.975]){
  d(u,.35,-1.125,u+.15,.5375,1.125,11)[8]=.22;
  for(const v of [-1.0625,.9875])d(u+.0375,.5375,v,u+.1125,.575,v+.075,30);
 }
 d(-1.5375,.5375,-.975,1.5375,.6375,.975,11)[8]=.14;
 // Two laminated end packs flank the wet winding. The oil has its own
 // exact volume so a shallow dent in the casing cannot trip the bank.
 const wet=box(x-.8375,.7,z-1.15,x+.8375,3.175,z+1.15,17);
 const oil=s.add('tank',[wet],null,0,{tag:name+' • oil-filled core'});
 oil.peel=oilFlash;oil.feeds=[];
 for(const k of [-1,1]){
  const u=k*1.2875;
  for(let j=0;j<5;j++){
   const y=.7+.5*j;
   d(u-.1375,y,-.8375,u+.1375,Math.min(y+.5,3.175),.8375,j%2?11:24)[8]=.19;
  }
 }
 d(-1.4875,.6375,-.9,1.4875,3.2375,.9,35)[8]=.15;
 for(const y of [.6375,3.1625])d(-1.55,y,-.9625,1.55,y+.075,.9625,11)[8]=.14;
 d(-1.575,3.2375,-1,1.575,3.3,1,36)[8]=.16;
 d(-1.5125,3.3,-.925,1.5125,3.425,.925,35)[8]=.075;
 // The brass elbow and red quarter-turn lever belong to the jacket.
 d(tap-.0875,.775,.9,tap+.0875,.95,.975,11)[8]=.15;
 d(tap-.05,.8125,.975,tap+.05,.9125,1.2375,55)[8]=.16;
 d(tap-.05,.6625,1.1375,tap+.05,.8125,1.2375,55)[8]=.16;
 d(tap-.0625,.625,1.125,tap+.0625,.6625,1.25,30)[8]=.21;
 d(tap-.025,.9125,1.025,tap+.025,.975,1.075,24);
 d(tap-.05,.975,1.0125,tap+.1875,1.0125,1.0875,32)[8]=.14;
 for(const k of [-1,1]){
  for(let j=-5;j<=5;j++){
   const u=j*.275,v=k*.95625;
   d(u-.025,3.3,v-.03125,u+.025,3.3375,v+.03125,(j+id)%5?54:30);
  }
  const a=k*1.55;
  for(let j=0;j<12;j++){
   const v=-.8375+j*.15;
   d(a-.0625,.9375,v,a+.0625,2.9,v+.05,11)[8]=.113;
  }
  for(const y of [.8625,2.9])d(a-.0625,y,-.8625,a+.0625,y+.075,.8625,36)[8]=.19;
 }
 s.add('tank',merge(stock(gauges(d.take(),'tank'),[wet])),null,0,{tag:name+' • winding and steel jacket'});
 // Deep banks of pressed fins around an accessible relay cabinet.
 for(const k of [-1,1]){
  for(const hand of [-1,1]){
   const mid=.9375*hand;
   const panel=(l,y,b,r,Y,t,m)=>d(mid+l,y,k>0?b:-t,mid+r,Y,k>0?t:-b,m);
   for(const y of [.8375,2.8875]){
    for(const u of [-.4,.2875])panel(u,y,.9,u+.1125,y+.1375,1.2625,35)[8]=.22;
    panel(-.475,y,1.125,.475,y+.1375,1.2875,11)[8]=.095;
   }
   for(let j=0;j<10;j++){
    const u=-.425+j*.0875;
    // Sun-bleached zinc edges on the street face. The shaded bank
    // keeps its folded blue edge and darkens below the return pipes.
    const fin=panel(u,.975,.9875,u+.0375,2.8875,k>0?1.3875:1.4125,j%3===0?36:33);
    fin[8]=.088;fin[7]=3+(j*7+id*3+hand)%11;
    if(k>0){
     const edge=panel(u,1,1.3875,u+.0375,2.8625,1.4125,(j+id*hand)%7?54:30);
     edge[8]=.125;edge[7]=fin[7]>>1;
    }
   }
   panel(-.45,1.8875,1.4125,.45,1.9375,1.4375,11);
   fit(s,d,'trim',name+' • oil radiator');
  }
 }
 d(-.4125,1.0625,.9,.4125,2.775,1.2125,11)[8]=.026;
 d(-.375,1.1,1.2125,.375,2.7375,1.25,36)[8]=.082;
 d(-.45,2.775,.9,.45,2.825,1.3375,35)[8]=.045;
 d(-.325,2.225,1.25,.325,2.675,1.275,56);
 letters(d,'T'+id,0,2.3125,1.275,.0375,34,2,.025);
 boltSign(d,0,1.525,1.25,.475);
 gauge(d,-.1,1.975,1.25);
 // Hooded pilot and an oil sight glass. T2 is already running hot.
 d(.15,1.9,1.25,.2875,2.0375,1.275,29);
 d(.175,1.925,1.275,.2625,2.0125,1.3125,id===2?52:53);
 d(-.35,1.325,1.25,-.275,1.8,1.275,29);
 d(-.3375,1.35,1.275,-.2875,1.775,1.2875,34);
 d(-.3375,1.35,1.2875,-.2875,1.55+.05*id,1.3,31);
 for(let i=0;i<3;i++)d(-.25,1.1375+i*.05,1.25,.25,1.1625+i*.05,1.2875,29);
 d(.2875,1.575,1.25,.3375,1.825,1.325,11);
 fit(s,d,'trim',name+' • Buchholz relay and danger plate');
 // Oil expansion drum, straps, endcaps, level glass and return.
 for(const a of [-.8,.65])d(-1.15,3.425,a,-.75,3.75,a+.15,11)[8]=.145;
 const drum=shellPen(alongZ(d),.16);
 for(const k of [-1,1]){
  cylinder(drum,-.95,k>0?1.15:-1.2125,3.975,.275,.0625,35,16);
  cylinder(drum,-.95,k>0?.65:-.75,3.975,.3375,.1,11,16);
  cylinder(drum,-.95,k>0?1.2125:-1.25,3.975,.125,.0375,54,10);
 }
 cylinder(drum,-.95,-1.15,3.975,.3125,2.3,36,18);
 d(-1.0125,3.425,-.45,-.8875,3.7,-.325,24);
 cylinder(d,-.95,4.275,-.4,.075,.15,11,8);
 cylinder(d,-.95,4.425,-.4,.1,.0625,54,8);
 turned(s,d,'trim',name+' • conservator drum',.04375);
 return oil;
}

function transformers(s,x,z){
 const bank=bankZ.map((v,i)=>transformer(s,x+bankX,z+v,i+1));
 const links=[];
 for(let i=1;i<bank.length;i++){
  const phases=[];
  bank[i-1].feeds.push({other:bank[i],phases});
  bank[i].feeds.push({other:bank[i-1],phases});
  links.push(phases);
 }
 for(let phase=0;phase<3;phase++){
  const u=x+bankX-.625+phase*.625;
  let terminal,span;
  for(let i=0;i<bank.length;i++){
   const v=z+bankZ[i],next=bushing(s,u,v-1.025,phase);
   if(i)links[i-1].push([terminal,span,next]);
   terminal=next;
   const d=pen(u,terminal.bounds[4]*S,v-1.025);
   // Split the bus at each splice. The copper fishplates bear on the
   // terminal palms, with clearance between all three parallel phases.
   const l=i===0?-.35:0,r=i===2?.35:bankZ[i+1]-bankZ[i];
   // Phase sleeves face the inspection walk at each bolted splice.
   d(-.075,0,l,.075,.1,r,11)[8]=.31;
   d(.075,0,.2,.0875,.1,.3375,[32,31,33][phase]);
   d(-.125,0,0,.125,.15,.2,24)[8]=.23;
   d(-.0375,.15,.0625,.0375,.2,.1375,54);
   span=fit(s,d,'trim','Phase '+(phase+1)+' • steel busbar and copper splice');
  }
 }
}

// The open square belts are the diaphragms. The hole through each
// belt is real, including when the tower goes over onto the street.
function belt(s,f,seat,h,r){
 const d=pen(f.x,h,f.z);
 for(const k of [-1,1]){
  const u=k*r;
  d(-r-.1625,0,u-.1625,r+.1625,.2,u+.1625,11)[8]=.103;
  d(u-.1625,0,-r+.1625,u+.1625,.2,r-.1625,11)[8]=.103;
  for(const j of [-1,1]){
   const v=j*r;
   d(u-.1875,.025,v-.1875,u+.1875,.175,v+.1875,36)[8]=.087;
   for(const t of [-.1125,.1125])
    d(u+t-.025,.075,v+j*.1875-.025,u+t+.025,.125,v+j*.1875+.025,54);
  }
 }
 fit(s,d,'slab','Transmission tower • open splice belt',f,seat,0);
}

function crossarm(s,f,seat,y,r,reach){
 for(const k of [-1,1]){
  const d=pen(f.x,y,f.z,k>0?0:2),brace=steelwork(s,f.x,f.z);
  // Pair of cantilever chords, two backstays and a fork at the tip.
  // Pick up the face of the *next* tier, including its taper at the crown.
  const face=seat===6?.4875:seat===5?.8125:.825;
  const inner=face+.075,outer=reach-.125;
  d(-face,1.675,face,face,1.8,face+.15,11)[8]=.17;
  for(const j of [-1,1]){
   const u=j*.25;
   d(u-.0625,0,r+.1625,u+.0625,.2,reach,11)[8]=.18;
   brace.bar(u,y+.2,k*outer,u,y+1.675,k*inner,.1,.125,36,.33,.1);
   const a=j*.1625;
   brace.bar(a,y+.2,k*(r+.275),a,y+.9375,k*(inner+outer)*.5,.075,.1,11,.27,.08);
  }
  for(const v of [r+.225,(r+reach)*.5,reach-.2])
   d(-.1875,0,v,.1875,.2,v+.125,36)[8]=.134;
  fit(s,d,'trim','Transmission tower • cantilever crossarm',f,seat,0);
  brace.send('trim','Transmission tower • crossarm stays',f,seat);
  const string=pen(f.x,y,f.z+k*(reach-.1375));
  cylinder(string,0,-.275,0,.075,.275,11,8);
  for(let j=0;j<8;j++){
   const h=-.275-(j+1)*.15;
   cylinder(string,0,h,0,.075,.0875,34,8);
   cylinder(string,0,h+.0875,0,.1625,.0625,j%2?35:34,10);
  }
  cylinder(string,0,-1.65,0,.1,.175,55,8);
  cylinder(alongX(string),0,-.3125,-1.6,.0625,.625,24,8);
  turned(s,string,'trim','Transmission tower • suspension insulators',.05,f,seat);
 }
}

function transmission(s,x,z){
 const f=frame(s,'Sweet Hollow • transmission tower',x-1.875,z-10.25);
 const d=pen(f.x,0,f.z);
 // Each course starts on the previous belt. The four sockets at the
 // bottom sit on separate plinths, with no centre mast or hidden spine.
 const tiers=[
  // sole, head, lower and upper half-spans, leg width, effective strength
  [.55,3.25,2.125,1.925,.225,1.25e6],
  [3.45,7,1.925,1.425,.2,1.22e6],
  [7.2,10.7,1.425,1,.175,1.18e6],
  [10.9,14.25,1,.75,.15,1.4e6],
  [14.45,17.5,.75,.75,.15,1e6],
  [17.7,20.5,.75,.75,.125,.75e6],
  [20.7,22.875,.75,.25,.125,.8e6]
 ];
 for(let i=0;i<tiers.length;i++){
  const [h,H,r,R,w,strength]=tiers[i];
  for(const a of [-1,1])for(const b of [-1,1]){
   const u=a*r,v=b*r;
   if(!i){
    d(u-.475,grade,v-.475,u+.475,.425,v+.475,6);
    d(u-.3625,.425,v-.3625,u+.3625,.5,v+.3625,5);
    d(u-.325,.5,v-.325,u+.325,.55,v+.325,11);
    for(const p of [-.25,.25])for(const q of [-.25,.25])
     d(u+p-.0375,.55,v+q-.0375,u+p+.0375,.6375,v+q+.0375,30);
    fit(s,d,'slab','Transmission tower • anchor chair',f,0,0);
   }
   const leg=steelwork(s,f.x,f.z);
   leg.bar(u,h,v,a*R,H,b*R,w,w,11,.168,.075);
   leg.send('post',i?'Tower • tapered steel chord':'Tower • ground leg',f,i,strength);
  }
  // The lower arch stays open to a person walking between the feet.
  // Keep the opposing ties on different faces of the angle at the X.
  for(const a of [-1,1])for(const side of [0,1]){
   const ties=steelwork(s,f.x,f.z);
   for(const b of [-1,1]){
    const l=i?b*(r-.2125):b*(R-.025),t=i?-b*(R-.2125):b*(R-.875);
    const y=i?h:2.125,q=a*(i?r:r+(R-r)*(y-h)/(H-h))+b*.025,Q=a*R+b*.025;
    const step=i===6?.0375:.0875;
    if(side)ties.bar(q,y,l,Q,H,t,.05,.1125,36,.37,step);
    else ties.bar(l,y,q,t,H,Q,.1125,.05,36,.37,step);
   }
   ties.send('trim','Transmission tower • diagonal lacing',f,i||1);
  }
  belt(s,f,i+1,H,R);
  if(i>=3&&i<=5)crossarm(s,f,i+1,H,R,[4.125,3.125,3.625][i-3]);
 }
 d(-.225,23.075,-.225,.225,23.275,.225,11);
 d(-.1,23.275,-.1,.1,24.35,.1,36);
 cylinder(d,0,24.35,0,.2,.1,29,10);
 cylinder(d,0,24.45,0,.1375,.275,52,10);
 cylinder(d,0,24.725,0,.1625,.0625,11,10);
 cylinder(d,0,24.7875,0,.025,.6375,24,6);
 fit(s,d,'fixture','Transmission tower • obstruction beacon and air terminal',f,7,0);
 // The three downleads leave successive hot shoes on the yard side.
 // Each has its own path to the matching bus splice at T1.
 for(let i=0;i<3;i++){
  const wire=steelwork(s,x,z),u=bankX-.625+i*.625;
  const y=5.3625+.175*i,v=bankZ[0]-1.15;
  const h=[14.25,17.5,20.5][i]-1.6625,end=[-6.2625,-7.2625,-6.7625][i];
  const guide=[-2.6,-2.65,-1.05][i],tap=i===2?-1.675:-2.075;
  wire.bar(u,y,v,u,7.5,v+.0625,.05,.05,24,.19,.0375);
  wire.bar(u,7.5,v+.0625,guide,h-1.8,end+.3,.05,.05,24,.19,.0375);
  wire.bar(guide,h-1.8,end+.3,tap,h,end,.05,.05,24,.19,.0375);
  wire.send('trim','Transmission tower • phase drop '+(i+1),f,i+4);
 }
 return f;
}

const floor=.35,soffit=3.55,deck=3.75;
function pumpHouse(s,x,z){
 const f=frame(s,'Sweet Hollow • brick pump and relay house',x-1.875,z+10.65);
 const d=pen(f.x,0,f.z);
 for(const u of [-3,0,3])for(const v of [-2.125,2.125]){
  d(u-.15,floor,v-.15,u+.15,.725,v+.15,26);
  d(u-.15,.725,v-.15,u+.15,.825,v+.15,28);
  d(u-.15,.825,v-.15,u+.15,3.3375,v+.15,7);
  d(u-.15,3.3375,v-.15,u+.15,soffit,v+.15,26);
  d.send(s,'post',f,0,u>0?1:0,{tag:'Pump house • brick pier',strength:u===0?1.04e6:u>0?.925e6:.82e6});
 }
 for(let bay=0;bay<2;bay++){
  const l=bay?0:-3.225,r=bay?3.225:0;
  d(l,grade,-2.275,r,floor-.025,2.275,6);
  d(l,floor-.025,-2.275,r,floor,2.275,45);
  d.send(s,'slab',f,0,bay,{tag:'Pump house • porcelain quarry tile'});
  d(l,soffit,-2.275,r,soffit+.025,2.275,12);
  d(l,soffit+.025,-2.275,r,deck-.025,2.275,6);
  d(l,deck-.025,-2.275,r,deck,2.275,8);
  d.send(s,'slab',f,1,bay,{tag:'Pump house • roof diaphragm'});
  const u=bay?1.5:-1.5;
  d(u-.225,3.45,-.8,u+.225,soffit,.8,36);
  for(const a of [-.15,.05])d(u+a,3.4,-.725,u+a+.1,3.45,.725,50);
  fit(s,d,'fixture','Pump house • twin fluorescent tubes',f,1,bay);
 }

 // All wall pens look outwards. The casing, real divided lights and
 // Venetian blades fit between masonry reveals on the same integer grid.
 function wall(p,l,r,bay,window,lift){
  function panel(a,b,top){
   p(a,floor,-.1125,b,.725,.15,26);
   p(a,.725,-.1125,b,.825,.15,28);
   p(a,.825,-.1125,b,top,.15,7);
   p(a,floor,-.15,b,.5,-.1125,35);
   p(a,.5,-.15,b,top,-.1125,12);
  }
  if(!window)panel(l,r,soffit);
  else{
   const centre=(l+r)/2,a=centre-window/2,b=centre+window/2;
   panel(l,a,soffit);panel(a,b,1.175);panel(b,r,soffit);
   p(a,2.875,-.1125,b,soffit,.15,7);
   p(a,2.875,-.15,b,soffit,-.1125,12);
   p(a,2.875,.15,b,2.9625,.2,26);
  }
  p(l,3.3375,.15,r,3.425,.1875,28);
  fit(s,p,'wall','Pump house • common brick and clinker plinth',f,0,bay);
  if(!window)return;
  const u=(l+r)/2;
  doubleHungWindow(p,u-window/2,1.175,u+window/2,2.875,.15,1,
   {frameMat:35,casingMat:35,headerMat:26,dressing:'blinds',openRatio:lift,tilt:.38});
  fit(s,p,'sash','Pump house • divided sash and Venetian blinds',f,0,bay);
 }
 const front=pen(f.x,0,f.z-2.125,2),back=pen(f.x,0,f.z+2.125);
 wall(front,.15,2.85,0,1.925,.54);
 wall(back,-2.85,-.15,0,0);
 wall(back,.15,2.85,1,1.425,.3);
 for(const k of [-1,1])wall(pen(f.x+3*k,0,f.z,k>0?1:3),-1.975,1.975,k>0?1:0,k>0?1.95:0,.72);

 // Two open leaves against the inner reveals. Even between the brass
 // handles the clear passage is 1.575 m wide and 2.475 m tall.
 for(const u of [-2.85,-.5]){
  front(u,floor,-.15,u+.35,2.9,.15,7);
  fit(s,front,'wall','Pump house • door return',f,0,1);
 }
 front(-2.85,2.9,-.15,-.15,soffit,.15,7);
 front(-2.5,2.825,-.15,-.5,2.9,.175,11);
 for(const u of [-2.5,-.575])front(u,floor,-.15,u+.075,2.825,.175,35);
 front(-2.6875,2.925,.15,-.3125,3.4875,.25,35)[8]=.1;
 for(const y of [2.95,3.425])front(-2.65,y,.25,-.35,y+.025,.275,55);
 letters(front,'PUMP 7',-1.5,3.025,.25,.05,34,2,.025);
 front(-2.7875,3.4875,.15,-.2125,3.55,.775,36)[8]=.097;
 front(-2.7875,3.4,.7375,-.2125,3.4875,.775,35);
 front(-1.8625,3.45,.45,-1.1375,3.4875,.575,18);
 fit(s,front,'wall','Pump house • PUMP 7 entry hood',f,1,1);
 for(const a of [-2.425,-.65]){
  front(a,floor,-1.075,a+.075,2.8,-.15,35)[8]=.095;
  for(const u of [a-.025,a+.075]){
   front(u,.4125,-1.0125,u+.025,.65,-.2125,54);
   front(u,1.425,-.95,u+.025,2.575,-.275,33);
   for(let j=0;j<5;j++)front(u,.775+j*.075,-.9,u+.025,.8125+j*.075,-.325,29);
  }
  front(a-.0625,1.25,-1.025,a+.1375,1.325,-.9375,55);
  fit(s,front,'wall','Pump house • open steel door',f,0,1);
 }
 roof(s,f);controls(s,f);
 return f;
}

function roof(s,f){
 const {band,send}=pitchedRoof({s,f},deck);
 // Half gables are flush with the end walls. The narrow zinc ridge and
 // copper rainwater goods stay separate from the two fitted slate slopes.
 for(const k of [-1,1]){
  const l=k<0?-3.15:2.9;
  band(0,1.0875,32,[l,-2.275,l+.25,2.275],[l,0,l+.25,0],7,1);
  send('wall',1,k<0?0:1,'Pump house • brick gable');
 }
 for(let bay=0;bay<2;bay++){
  const l=bay?0:-3.425,r=bay?3.425:0;
  for(const k of [-1,1]){
   const edge=(a,b)=>[l,k>0?a:-b,r,k>0?b:-a];
   band(0,1.0875,32,edge(2.275,2.6625),edge(0,.125),43,.48);
   send('roof',1,bay,'Pump house • fitted slate pitch');
   const d=pen(f.x,0,f.z,k>0?0:2);
   const a=k>0?l:-r,b=k>0?r:-l;
   d(a,3.6125,2.275,b,deck,2.6375,41)[8]=.23;
   d(a,3.575,2.6375,b,3.7125,2.75,24)[8]=.064;
   if(k<0){
    const u=bay?-3.05:3.05;
    d(u-.05,floor,2.3125,u+.05,3.475,2.4125,24)[8]=.063;
    d(u-.05,3.475,2.3125,u+.05,3.575,2.725,24)[8]=.063;
    for(const h of [.725,2.975])d(u-.0875,h,2.275,u+.0875,h+.0625,2.425,11);
   }
   fit(s,d,'trim','Pump house • cornice and copper gutter',f,1,bay);
  }
  const d=pen(f.x,0,f.z);
  d(l,4.8375,-.175,r,4.9125,.175,36)[8]=.04;
  d(l,4.9125,-.0875,r,4.9625,.0875,36)[8]=.04;
  fit(s,d,'roof','Pump house • folded ridge cap',f,1,bay);
 }
 // Bronze weather louvres in the east gable.
 const e=pen(f.x+3.15,deck,f.z,1);
 e(-.725,.0375,0,.725,.525,.05,29);
 for(let j=0;j<6;j++)e(-.6875,.0625+j*.075,.05,.6875,.1+j*.075,.125,55);
 fit(s,e,'trim','Pump house • attic ventilation',f,1,1);
}

function controls(s,f){
 // Three individual switchboards, with mimic bus, meters, pilot lamps,
 // selector handles and louvred kick plates on a continuous plinth.
 const d=pen(f.x,floor,f.z);
 for(let j=0;j<3;j++){
  const x=-2.4125+j*.875;
  d(x-.4125,0,1.325,x+.4125,.15,1.9375,11)[8]=.12;
  d(x-.4375,.15,1.2875,x+.4375,2.3125,1.95,33)[8]=.022;
  d(x-.4,.2,1.2375,x+.4,2.275,1.2875,36)[8]=.08;
  const face=(u,y,v,U,Y,V,m)=>d(x-U,y,1.2375-V,x-u,Y,1.2375-v,m);
  gauge(face,0,1.9,0);
  face(-.4375,1.5875,0,.4375,1.625,.025,31);
  face(-.025,1.05,0,.025,1.5875,.025,31);
  for(const k of [-1,1]){
   face(k*.2125-.0625,1.3,0,k*.2125+.0625,1.425,.05,29);
   face(k*.2125-.0375,1.325,.05,k*.2125+.0375,1.4,.075,k>0&&j!==1?53:32);
  }
  face(-.15,.825,0,.15,1.1125,.0625,29);
  face(-.0625,.9375,.0625,.0625,1,.175,56);
  face(-.125,.925,.175,.125,1.0125,.225,32);
  for(let i=0;i<5;i++)face(-.275,.3125+.075*i,0,.275,.35+.075*i,.025,11);
  fit(s,d,'furniture','Relay board • feeder '+(3-j),f,0,0);
 }
 // Shift desk by the window. Open logbook, pen, enamel coffee cup
 // and a portable radio with a lit tuning dial.
 for(const u of [-2.65,-1.2])for(const v of [-1.675,-1.125])
  d(u,0,v,u+.075,.775,v+.075,11)[8]=.108;
 d(-2.7625,.775,-1.825,-.9875,.85,-.975,9);
 d(-2.6875,.85,-1.7375,-2.1,1.1625,-1.55,35)[8]=.08;
 for(let i=0;i<7;i++)d(-2.65+i*.05,.8875,-1.55,-2.625+i*.05,1.125,-1.525,11);
 d(-2.2625,1.0375,-1.55,-2.1375,1.1125,-1.525,18);
 d(-2.6875,1.1625,-1.7,-2.6625,1.5375,-1.675,54);
 d(-2.35,.85,-1.425,-1.65,.875,-1.025,40);
 for(const u of [-2.325,-2]){
  d(u,.875,-1.4125,u+.3125,.9,-1.0375,57);
  for(let i=0;i<5;i++)d(u+.0375,.9,-1.35+i*.0625,u+.225,.9125,-1.3375+i*.0625,46);
 }
 d(-1.575,.85,-1.4,-1.55,.875,-1.125,33);
 coffeeCup(d,-1.275,.85,-1.4375,34);
 fit(s,d,'furniture','Dispatcher • radio, shift log and coffee',f,0,0);
 for(const u of [-2.15,-1.725])for(const v of [-.725,-.3])d(u,0,v,u+.05,.45,v+.05,11);
 d(-2.1875,.45,-.7625,-1.6375,.525,-.2125,46);
 for(const u of [-2.15,-1.725])d(u,.525,-.3,u+.05,.975,-.25,11);
 d(-2.1875,.725,-.25,-1.6375,.9875,-.175,40);
 fit(s,d,'furniture','Dispatcher • padded chair',f,0,0);
 // A separate isolator and copper risers on the water side.
 const p=pen(f.x+1.65,floor,f.z+1.95,2);
 for(const a of [-.525,.4]){
  cylinder(shellPen(p,.09),a,0,.175,.0625,2.925,24,8);
  for(const h of [.25,1.125,1.8625])p(a-.1,h,0,a+.1,h+.0625,.2625,11);
 }
 p(-.65,.825,.25,.5375,1.75,.425,35)[8]=.052;
 p(-.575,.9125,.425,.4625,1.6625,.45,36);
 letters(p,'WATER',-.0625,1.4,.45,.025,33,1,.0125);
 p(-.1375,1,.45,.0125,1.3,.525,29);
 p(-.1125,1.175,.525,-.0125,1.25,.65,32);
 fit(s,p,'furniture','Water main • isolator cabinet',f,0,1);

 // Wall-mounted dry powder extinguisher, just beyond the open door.
 const rack=pen(f.x+2.85,floor,f.z-1.4,3),bottle=shellPen(rack,.15);
 bottle(-.1625,.3875,0,.1625,1.325,.05,11);
 for(const [lo,hi,r,m] of [[.4,.45,.125,29],[.45,.7,.1375,32],[.7,.875,.1375,34],
  [.875,1.075,.1375,32],[1.075,1.1375,.1,32],[1.1375,1.225,.0375,55]])
  cylinder(bottle,0,lo,.1875,r,hi-lo,m,10);
 bottle(-.0875,1.225,.15,.15,1.2625,.225,29);
 bottle(-.05,1.2625,.175,.1375,1.3,.2,32);
 bottle(-.2125,1.15,.1625,-.025,1.1875,.2,37);
 bottle(-.2125,.675,.1625,-.175,1.15,.2,37);
 bottle(-.2375,.575,.1375,-.15,.675,.225,29);
 letters(bottle,'ABC',0,.75,.325,.0125,32,1,.0125);
 fit(s,rack,'fixture','Pump house • dry powder extinguisher',f,0,1);
}

// Keep the pressurised connection close to the road. Water.track
// retires drops beyond x = -58, west of these two delivery points.
function delivery(s,x,z){
 const d=pen(x,0,z);
 // Surplus head goes into the accumulator. Only steel occupies its
 // wall. There is air above the free surface and no inner solid plug.
 for(const [y,h,r,m,inside] of [
  [grade,.3125,.975,29,0],[.3125,.425,.9125,33,0],
  [.425,.55,.925,36,.8],[.55,1.975,.9,33,.8],
  [1.975,2.05,.925,54,.8],[2.05,2.625,.9,34,.8],
  [2.625,2.7,.925,54,.8],[2.7,3.05,.9,33,.8],
  [3.05,3.15,.8875,33,.75],[3.15,3.25,.8,33,.65],
  [3.25,3.3375,.65,33,.475],[3.3375,3.4,.4875,33,0],
  [3.4,3.5,.3125,11,0],[3.5,3.55,.3625,54,0]
 ])cylinder(d,0,y,0,r,h-y,m,inside?48:24,inside);
 const shell=merge(stock(d.take()));
 for(const a of shell)a[8]=.11;
 const tank=s.add('tank',shell,null,0,{tag:'Water district • pressure cistern'});
 tank.stock=true;tank.surface=.0625;tank.blend=true;
 cistern(tank,x,.425,z,.8,2.5);
 const face=pen(x,0,z,1);
 face(-.5375,2.1125,.9,.5375,2.5625,.95,33)[8]=.084;
 letters(face,'WATER',0,2.2125,.95,.0375,34,1,.025);
 for(const u of [-.4375,.375])face(u,2.2,.75,u+.0625,2.5,.9,11);
 // Sight tube on the street side, with red high and low witness marks.
 for(const y of [.675,2.725])face(.825,y,-.0875,1.025,y+.1,.0875,55);
 face(.9375,.775,-.05,1.0125,2.725,.05,62)[8]=.18;
 for(let i=0;i<11;i++){
  const y=.8+i*.1875;
  face(.8875,y,.05,1.0125,y+.025,.1,i%5?54:32);
 }
 const details=stock(gauges(face.take(),'trim'),tank.peek());
 s.add('trim',merge(details),null,0,{tag:'Water district • sight tube and enamel nameplate'});

 // The municipal valve has its own finite high-pressure feed. Damage
 // to this branch can spray the street without breaching the vessel.
 const mainPen=pen(x+1.3,0,z),branch=shellPen(mainPen,.19);
 cylinder(branch,0,grade,0,.2625,.1,29,16);
 cylinder(branch,0,.3,0,.1625,.725,33,12);
 cylinder(alongX(branch),0,-.4,.85,.1375,.6875,33,12);
 for(const a of [-.35,.225])cylinder(alongX(branch),0,a,.85,.2,.0875,36,12);
 cylinder(branch,0,1.025,0,.2,.1125,54,12);
 cylinder(branch,0,1.1375,0,.0625,.3,55,8);
 wheel(branch,1.4375);
 const main=turned(s,mainPen,'prop','Water main • pressurised delivery valve',.0375);
 valve(main,x+1.3,1.05,z,1650);
}

function wheel(d,y){
 cylinder(d,0,y,0,.3,.0625,32,24,.2375);
 for(const k of [-1,1]){
  d(-.025,y,k>0?0:-.25,.025,y+.0625,k>0?.25:0,32);
  d(k>0?0:-.25,y,-.025,k>0?.25:0,y+.0625,.025,32);
 }
 cylinder(d,0,y+.0625,0,.075,.0625,55,8);
}

function pumps(s,x,z){
 const v=z+5.5,u=x+11.875;
 delivery(s,u,v);
 // Main from the yard to the accumulator. A pair of identical pumps
 // sit on separate vibration shoes with couplings into a common header.
 const tube=pen(x,0,v);
 const header=shellPen(alongX(tube),.14);
 for(const a of [3.275,4.375,6.5,8.625,10.775])
  cylinder(header,0,a,.85,.2125,.1,36,14);
 cylinder(header,0,3.15,.85,.15,7.825,33,12);
 for(const a of [3.15,6.5,8.625]){
  tube(a,grade,-.2,a+.125,.75,.2,11)[8]=.106;
  tube(a-.075,grade,-.2625,a+.2,.3,.2625,5);
 }
 cylinder(tube,3.3,grade,0,.15,.65,33,12);
 turned(s,tube,'trim','Pump manifold • flanged water header',.0625);
 for(const a of [5.375,7.5]){
  const motor=pen(x+a,0,v+.5625);
  motor(-.8,grade,-.3375,.8,.35,.3875,6);
  for(const p of [-.4125,.275]){
   motor(p,.35,-.2625,p+.1375,.5,.275,37);
   motor(p,.5,-.2875,p+.1375,.775,.2875,11)[8]=.126;
  }
  const casing=shellPen(alongX(motor),.27);
  for(let j=0;j<8;j++)cylinder(casing,0,-.6+j*.1,.85,.375,.0375,36,16);
  cylinder(casing,0,-.6625,.85,.3375,.8375,35,16);
  cylinder(casing,0,.175,.85,.1625,.2,31,10);
  cylinder(casing,0,.375,.85,.325,.35,33,14);
  cylinder(shellPen(alongZ(motor),.14),.55,-.4125,.85,.15,.4125,33,10);
  motor(-.4625,1.175,-.1375,-.0125,1.375,.1375,11)[8]=.125;
  turned(s,motor,'prop','Pump manifold • finned induction motor',.0375);
  const join=pen(x+a+.55,0,v);
  cylinder(join,0,1,0,.1375,.3125,33,10);
  cylinder(join,0,1.3125,0,.1875,.0875,54,12);
  cylinder(join,0,1.4,0,.05,.1875,55,8);
  wheel(join,1.5875);
  turned(s,join,'trim','Pump manifold • gate wheel',.0375);
 }
 const tap=pen(x+10.125,0,v,2),riser=shellPen(tap,.17);
 cylinder(riser,0,grade,0,.15,.5,33,12);
 cylinder(riser,0,1,0,.15,.45,33,12);
 cylinder(riser,0,1.175,0,.2375,.075,54,16);
 cylinder(riser,0,1.45,0,.0875,.45,55,8);
 gauge(riser,0,1.9,.025);
 wheel(riser,2.125);
 cylinder(riser,0,1.9,0,.0625,.225,55,8);
 const feed=fit(s,tap,'prop','Pump manifold • pressure gauge and bleed valve');
 valve(feed,x+10.125,1.225,v,900);
 // Impact protection flanks the service curb, clear of the open gate.
 for(const a of [3.325,8.625,10.625,13.375]){
  const d=pen(x+a,grade,v-.875);
  for(const [y,h,m] of [[0,.625,31],[.625,.125,29],[.75,.2,31],[.95,.05,54]])
   cylinder(d,0,y,0,.0875,h,m,8);
  fit(s,d,'prop','Water main • safety bollard');
 }
}

// Install once per build after terrain and street furniture, before ready().
export function substation(s,ox=-68,oz=0){
 const x=snap(ox),z=snap(oz);
 foundation(s,x,z);
 staffApproach(s,x,z);
 perimeter(s,x,z);
 transformers(s,x,z);
 const tower=transmission(s,x,z);
 pumpHouse(s,x,z);
 pumps(s,x,z);
 return tower;
}

// Client companion for the existing ambience clock. The map builder runs
// in a worker, so only the mixer calls this, with its own bus and grid.
// Sample standing oil stock so a replay, a rebuild and a lost transformer
// need neither a replicated sound flag nor a reference to a live Part.
let voices;
export function substationHum(ac,bus,lens,state,grid,ox=-68,oz=0){
 if(!ac||!bus)return;
 const t=ac.currentTime,ear=lens.at,yaw=lens.rotation.y;
 const on=state?.ready&&!state.playing&&!state.syncing&&!state.loading&&!state.entering&&
  state.sound!==0&&state.sound!==false;
 const x=snap(ox)+bankX,dx=x-ear.x;
 for(let i=0;i<bankZ.length;i++){
  const z=snap(oz)+bankZ[i],dz=z-ear.z,d=Math.hypot(dx,1.9375-ear.y,dz);
  let v=voices?.[i];
  if(v&&(v.bus!==bus||t>=v.end))v=voices[i]=null;
  if(!on||d>=32||grid.at(x,1.9375,z)?.a[6]!==17){
   if(v){
    v.level.cancelScheduledValues(t);v.level.setTargetAtTime(0,t,.024);
    v.core.stop(t+.15);v.ring.stop(t+.15);voices[i]=null;
   }
   continue;
  }
  if(!v){
   // Magnetostriction at twice mains frequency, with a weaker harmonic
   // from the tank walls. Slight differences give the bank a slow beat.
   const core=ac.createOscillator(),ring=ac.createOscillator(),mix=ac.createGain();
   const shell=ac.createGain(),stereo=ac.createStereoPanner(),hz=120+(i-1)*.09;
   core.type='triangle';core.frequency.value=hz;ring.frequency.value=2*hz;
   shell.gain.value=.21;mix.gain.value=0;
   core.connect(mix);ring.connect(shell);shell.connect(mix);mix.connect(stereo);stereo.connect(bus);
   core.start(t);ring.start(t);
   voices??=[];v=voices[i]={bus,core,ring,level:mix.gain,pan:stereo.pan};
  }
  v.pan.setTargetAtTime((dx*Math.cos(yaw)-dz*Math.sin(yaw))/(1+d),t,.07);
  v.level.cancelScheduledValues(t);
  v.level.setTargetAtTime(.061*Math.min(1,(32-d)/8)/(1+.026*d*d),t,.067);
  // Renew a short tail on each update. A map change that stops invoking
  // the mixer entirely must still silence and retire all sources.
  v.level.setTargetAtTime(0,t+.32,.052);v.end=t+.66;
  v.core.stop(v.end);v.ring.stop(v.end);
 }
}
