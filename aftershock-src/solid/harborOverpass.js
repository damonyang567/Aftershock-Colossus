// East avenue, north of King Street. The kerbs are at 39.6375 and
// 48.55. Both stair landings stop 50 mm short of the suspended span.
import {box} from './runs.js';
import {gauges,cylinder,stock} from './kit.js';
import {raised} from './signmaker.js';
import {slateProfile} from './slate.js';

const axis=-12.25,deck=9.15,centre=43.65,west=37.45,east=49.85;
const station=i=>centre+(i-3)*2;
const steel=11,iron=29,blue=33,green=35,brass=55,oak=9;

// A local elevation can face either street or turn with the stairs.
// Loft the very same courses that take hits. slateProfile fits only the
// surviving intervals, so a severed tie cannot draw across the opening.
function shop(s,f,point){
 let rows=[],bands=[];
 function ring(y,[x,z,X,Z]){
  const [a,h,b]=point(x,y,z),[A,,B]=point(X,y,Z);
  return [Math.min(a,A),h,Math.min(b,B),Math.max(a,A),Math.max(b,B)];
 }
 function d(x,y,z,X,Y,Z,m,gauge){
  const [a,h,b,A,B]=ring(y,[x,z,X,Z]);
  const r=box(a,h,b,A,h+Y-y,B,m);
  if(gauge!=null)r[8]=gauge;
  rows.push(r);return r;
 }
 d.band=(y,Y,foot,head,n,m,gauge)=>{
  const first=rows.length,low=ring(y,foot),high=ring(Y,head);
  for(let i=0;i<n;i++){
   const t=(i+.5)/n;
   const [x,z,X,Z]=foot.map((v,k)=>v+(head[k]-v)*t);
   d(x,y+(Y-y)*i/n,z,X,y+(Y-y)*(i+1)/n,Z,m,gauge);
  }
  bands.push({first,end:rows.length,low,high});
 };
 d.level=0;
 d.send=(kind,bay,tag,strength)=>{
  const pieces=gauges(rows,kind);
  const part=s.add(kind,kind==='trim'&&!bands.length?stock(pieces):pieces,
   f,d.level+(kind==='post'?0:1),{bay,tag,strength});
  if(bands.length){
   part.surface=slateProfile(part,{bands});part.stock=true;
  }
  rows=[];bands=[];
  return part;
 };
 return d;
}

// The shoe, web, cover plates and the severable foot are one post.
// The crosshead belongs to the bridge. Its bottom flange seats directly
// on the cap plate, leaving the overhang free to rotate off the far pier.
function pier(s,f,x,bay){
 const d=shop(s,f,(u,y,v)=>[x+u,y,axis+v]);
 const plate=(y,Y,w,r,m,g)=>d(-w,y,-r,w,Y,r,m,g);
 plate(.15,.325,.475,.525,20);
 plate(.325,.55,.4,.45,20);
 plate(.55,.6,.4125,.4625,iron,.58);
 plate(.6,.6625,.375,.425,steel,.55);
 for(const k of [-1,1])for(const j of [-1,1]){
  const a=k*.2875,b=j*.325;
  d(a-.05,.6625,b-.05,a+.05,.6875,b+.05,iron,.7);
  d(a-.0375,.6875,b-.0375,a+.0375,.75,b+.0375,54,.8);
 }
 // Built-up H section. The open channels remain open for projectiles.
 plate(.6625,8.125,.15,.01875,steel,.68);
 for(const k of [-1,1]){
  const u=k*.1625;
  d(u-.0125,.6625,-.225,u+.0125,8.125,.225,steel,.8);
  for(const z of [-.1625,.1625]){
   const a=k*.1875;
   d(a-.0125,.6625,z-.025,a+.0125,8.125,z+.025,blue,.6);
  }
  // Flared base stiffeners and riveted splice straps.
  const rib=(a,b)=>[-.025,k<0?-b:a,.025,k<0?-a:b];
  d.band(.6625,1.2,rib(.025,.35),rib(.025,.0625),13,steel,.41);
  for(const y of [1.35,4.5,7.65]){
   d(-.15,y,k*.0375-.01875,.15,y+.275,k*.0375+.01875,blue,.4);
   for(const u of [-.1,0,.1])for(const h of [.0625,.2125]){
    d(u-.025,y+h-.025,k*.06875-.0125,u+.025,y+h+.025,k*.06875+.0125,54,.65);
   }
  }
 }
 plate(8.125,8.1875,.275,.3375,steel,.46);
 plate(8.1875,8.225,.2375,.3,iron,.6);
 d.send('post',bay,'Harbor Walk • riveted steel pier',6.5e6);
 plate(8.225,8.275,.2875,.45,steel,.51);
 d.band(8.275,8.5625,[-.0875,-.45,.0875,.45],[-.0875,-1.6,.0875,1.6],18,steel,.14);
 plate(8.5625,8.625,.2625,1.6375,steel,.42);
 for(const k of [-1,1]){
  const u=k*.1125;
  for(const v of [-.325,0,.325])d(u-.025,8.275,v-.0375,u+.025,8.5625,v+.0375,blue,.26);
 }
 d.send('beam',bay,'Splayed bearing saddle');
}

function floorBay(s,f,i,a,b){
 const d=shop(s,f,(x,h,z)=>[x,deck+h,axis+z]);
 // Cross-laid boards sit on five longitudinal sleepers. A recessed
 // tongue under each seam leaves small dark lines, never a second deck.
 for(const z of [-1.2,-.6,0,.6,1.2])d(a,-.225,z-.0625,b,-.0875,z+.0625,8);
 const count=i===0||i===5?12:11;
 for(let j=0;j<count;j++){
  const x=a+(b-a)*j/count,X=a+(b-a)*(j+1)/count;
  d(x,-.0875,-1.325,X-.0125,0,1.325,(i*3+j)%7?oak:8);
  d(X-.0125,-.0875,-1.325,X,-.0125,1.325,40);
 }
 // Rolled longitudinal girders, open below the walkway. End plates
 // collect the reactions from the two crossheads under the outboard bays.
 for(const k of [-1,1]){
  const girder=(y,Y,z,Z,m,g)=>d(a,y,k<0?-Z:z,b,Y,k<0?-z:Z,m,g);
  girder(-.525,-.475,1.325,1.65,steel,.37);
  girder(-.475,.05,1.45,1.5,steel,.28);
  girder(.05,.1125,1.325,1.65,steel,.32);
  girder(-.0875,.05,1.325,1.45,blue,.2);
  girder(-.4625,-.425,1.5,1.5375,30,.38);
  girder(-.05,-.025,1.5,1.5375,brass,.24);
 }
 // Each transverse floor beam belongs to just one bay.
 for(const u of i===5?[a+.0875,station(6)]:[station(i)+(i?.0875:0)]){
  d(u-.0875,-.525,-1.325,u+.0875,-.4875,1.325,steel,.4);
  d(u-.025,-.4875,-1.325,u+.025,-.2625,1.325,steel,.26);
  d(u-.0875,-.2625,-1.325,u+.0875,-.225,1.325,steel,.4);
 }
 d.send('slab',i,'Harbor Walk • oak deck and plate girders');
}

// Clip the corners of each raised head. At street scale the opposing
// highlights read as rows of fasteners even in the shadow of a flange.
function rivet(d,x,h){
 d(x-.025,h-.0125,1.6875,x+.025,h+.0125,1.7125,54,.85);
 for(const y of [h-.025,h+.0125])d(x-.0125,y,1.6875,x+.0125,y+.0125,1.7125,54,.72);
}

function joint(d,i){
 const x=station(i),bay=Math.min(i,5);
 d(x-.1,.1125,1.325,x+.1,2.975,1.375,steel,.26);
 d(x-.025,.1125,1.375,x+.025,2.975,1.5,steel,.28);
 d(x-.1,.1125,1.5,x+.1,2.975,1.525,blue,.63);
 // Cast sockets bridge the rail joints on the pedestrian side.
 d(x-.1,.9625,1.2125,x+.1,1.075,1.325,brass,.16);
 d(x-.0625,.9875,1.2,x+.0625,1.05,1.2125,iron,.3);
 for(const u of [x-.0375,x+.0375])d(u-.0125,1,1.1875,u+.0125,1.025,1.2,54,.6);
 d.send('beam',bay,'Pratt vertical');
 for(const upper of [false,true]){
  const half=i===0?.1375:.3625,other=i===6?.1375:.3625;
  const wide=[x-half,1.65,x+other,1.6875],tip=[x-.1,1.65,x+.1,1.6875];
  if(upper){
   d.band(2.55,2.975,tip,wide,10,blue,.42);
   d(x-half,2.975,1.65,x+other,3.225,1.6875,blue,.42);
  }else{
   d(x-half,-.475,1.65,x+other,.1125,1.6875,blue,.42);
   d.band(.1125,.5375,wide,tip,10,blue,.42);
  }
  for(const u of [-.275,-.0875,.0875,.275]){
   if(u< -half||u>other)continue;
   for(const h of upper?[3.0375,3.1625]:[-.3875,.0125])rivet(d,x+u,h);
  }
  for(const u of [-.0625,.0625])rivet(d,x+u,upper?2.75:.3375);
  d.send('trim',bay,'Clipped gusset and rivet heads');
 }
}

function truss(s,f,side){
 const d=shop(s,f,(x,h,z)=>[x,deck+h,axis+side*z]);
 for(let i=0;i<=6;i++)joint(d,i);
 for(let i=0;i<6;i++){
  const x=station(i),X=station(i+1),a=i?x:west,b=i===5?east:X;
  d(a,2.975,1.325,b,3.025,1.65,steel,.32);
  d(a,3.025,1.45,b,3.2,1.5,steel,.25);
  d(a,3.2,1.325,b,3.25,1.65,steel,.32);
  d(a,3.25,1.3125,b,3.2875,1.6625,36,.15);
  d.send('beam',i,'Capped compression chord');
  // On both halves the tension members slope down towards midspan.
  // A raised centre rib leaves two steel reveals the full length.
  const toe=i<3?X-.1125:x+.1125,head=i<3?x:X;
  const tie=(u,r,z,Z)=>[u-r,z,u+r,Z];
  d.band(.1125,2.975,tie(toe,.1125,1.525,1.625),tie(head,.1125,1.525,1.625),44,steel,.21);
  d.band(.1125,2.975,tie(toe,.05,1.625,1.65),tie(head,.05,1.625,1.65),44,blue,.5);
  d.send('beam',i,'Pratt diagonal tie');
  // The glazing sits inboard of the web. Individual lights end on
  // bronze beads, clear of the steel and of the timber handrail.
  const l=x+.1,r=X-.1,mid=(x+X)/2;
  for(const h of [.1125,.975,2.6875])d(l,h,1.325,r,h+.075,1.4,iron,.19);
  d(l,.975,1.225,r,1.05,1.325,oak);
  d(l,1.05,1.25,r,1.075,1.325,brass,.21);
  for(const [lo,hi] of [[.1875,.975],[1.05,2.6875]]){
   d(mid-.025,lo,1.3375,mid+.025,hi,1.3875,brass,.19);
  }
  d.send('trim',i,'Bronze glazing bars and oak rail');
  for(const [u,v] of [[l,mid-.025],[mid+.025,r]]){
   d(u,.1875,1.35,v,.975,1.375,47);
   d.send('glass',i,'Harbor Walk • tinted lower pane');
   d(u,1.05,1.35,v,2.6875,1.375,10);
   d.send('glass',i,'Harbor Walk • laminated windscreen');
  }
 }
}

function portal(s,f,i){
 const d=shop(s,f,(u,y,v)=>[station(i)+u,deck+y,axis+v]),bay=Math.min(5,i);
 d(-.1125,2.975,-1.325,.1125,3.0125,1.325,steel,.34);
 d(-.025,3.0125,-1.325,.025,3.1625,1.325,steel,.24);
 d(-.1125,3.1625,-1.325,.1125,3.2,1.325,steel,.34);
 for(const k of [-1,1]){
  const knee=r=>[-.075,k<0?-1.325:r,.075,k<0?-r:1.325];
  d.band(2.475,2.975,knee(1.25),knee(.775),12,blue,.15);
 }
 d.send('beam',bay,'Portal and knee plates');
 if(!(i%2))return;
 // A spun copper gallery, an opal drop and four cage ribs. The warm
 // finish on the opal is the same one used by the hotel pendants.
 const layer=(y,h,r,m,n=8)=>cylinder(d,0,y,0,r,h,m,n);
 layer(2.9125,.0625,.1125,iron);
 layer(2.775,.1375,.0375,brass,4);
 layer(2.725,.05,.1125,brass);
 layer(2.675,.05,.1875,green);
 layer(2.6375,.0375,.2875,24,12);
 layer(2.6125,.025,.3,brass,12);
 const opal=(...args)=>{const r=d(...args);r[8]=.065;r[10]=4;};
 cylinder(opal,0,2.3875,0,.1875,.225,18,10);
 layer(2.35,.0375,.2125,brass,10);
 cylinder(opal,0,2.3125,0,.1375,.0375,18,8);
 layer(2.275,.0375,.05,brass,4);
 for(const k of [-1,1]){
  const v=k*.2;
  d(v-.0125,2.3875,-.0125,v+.0125,2.6125,.0125,iron,.35);
  d(-.0125,2.3875,v-.0125,.0125,2.6125,v+.0125,iron,.35);
 }
 d.send('fixture',bay,'Caged opal pendant');
}

// The bronze edge and raised lettering face the approaching traffic on
// both elevations. The box stops above the sweep of the lower rivets.
function nameplate(s,f,side){
 const d=shop(s,f,(x,h,z)=>[centre+side*x,deck+h,axis+side*z]);
 d(-1.8,2.9125,1.7125,1.8,3.4875,1.775,green,.12);
 for(const h of [2.9125,3.4625])d(-1.8,h,1.775,1.8,h+.025,1.8,brass,.28);
 for(const x of [-1.8,1.775])d(x,2.9375,1.775,x+.025,3.4625,1.8,brass,.28);
 for(const k of [-1,1]){
  const x=k*1.5125;
  d(x-.075,3.2,1.65,x+.075,3.25,1.7125,steel,.2);
  for(const y of [3.1375,3.225])d(x-.1125,y,1.775,x+.1125,y+.0375,1.8,brass,.3);
 }
 raised(d,'HARBOR WALK',0,3.0625,1.775,.2625,.12,true);
 d.send('trim',3,'Harbor Walk • enamel nameboard');
}

// Stair u runs across the flights, v points away from the bridge.
// The half landing is independently supported at the far end. Neither
// stair frame contributes a reaction to the two bridge bearings.
const rise=.1875;
function landing(d,h,a,b,v,legs,strength,exit){
 const [l,r]=legs,bay=a<0?1:0,left=exit==='west'?-.45:-1.8;
 const base=d.level?h-4.5:.15;
 for(const u of legs){
  if(!d.level)d(u-.2125,base,v-.2125,u+.2125,base+.1625,v+.2125,20);
  const y=d.level?base:base+.1625;
  d(u-.175,y,v-.175,u+.175,y+.0625,v+.175,iron,.38);
  d(u-.1,y+.0625,v-.1,u+.1,h-.5125,v+.1,steel,.15);
  for(const H of [y+.0625,y+.4875,h-.625])d(u-.125,H,v-.1375,u+.125,H+.075,v-.1,blue,.26);
  d(u-.175,h-.5125,v-.175,u+.175,h-.45,v+.175,steel,.4);
  d.send('post',bay,'Stair trestle',strength);
 }
 d(left,h-.45,v-.1875,1.8,h-.4,v+.1875,steel,.33);
 d(left,h-.4,v-.0375,1.8,h-.25,v+.0375,steel,.15);
 d(left,h-.25,v-.1875,1.8,h-.2125,v+.1875,steel,.39);
 for(const k of [-1,1]){
  const u=k<0?l:r;
  d(u-k*.1,h-1.25,v-.0625,u-k*.175,h-.5125,v+.0625,steel,.16);
  const knee=w=>[u-k*.175,v-.0625,u-k*w,v+.0625];
  d.band(h-1.25,h-.45,knee(.275),knee(Math.min(.975,(r-l)*.47)),16,blue,.11);
 }
 d.send('beam',bay,'Braced stair headstock');
 const beams=Math.ceil((1.65-left)/.9);
 for(let j=0;j<=beams;j++){
  const u=left+(1.65-left)*j/beams;
  d(u,h-.2125,a,u+.15,h-.0875,b,steel,.16);
 }
 const depth=b-a,n=Math.round(depth/.2125);
 for(let j=0;j<n;j++){
  const z=a+depth*j/n,Z=a+depth*(j+1)/n;
  d(left,h-.0875,z,1.8,h,Z-.0125,j===0||j===n-1?8:oak);
  d(left,h-.0875,Z-.0125,1.8,h-.0125,Z,40);
 }
 d.send('slab',bay,exit?'Skybridge landing':'Stair return landing');

 function guard(u,z,U,Z){
  const n=Math.ceil((U-u+Z-z)/.8);
  for(let j=0;j<=n;j++){
   const x=u+(U-u)*j/n,y=z+(Z-z)*j/n;
   d(x-.03125,h,y-.03125,x+.03125,h+1.025,y+.03125,steel,.26);
  }
  for(const y of [.4,.7375,1.025]){
   const cap=y>1,w=cap?.0375:.01875;
   d(u-w,h+y,z-w,U+w,h+y+2*w,Z+w,cap?brass:steel,.23);
  }
 }
 // The return is open all the way across. At the top, fence the
 // drop over the first flight but leave the full second flight open.
 const edge=a<0?a+.05:b-.05;
 guard(left+.05,edge,1.75,edge);
 if(exit!=='west')guard(-1.75,a+.05,-1.75,b-.05);
 if(exit!=='east')guard(1.75,a+.05,1.75,b-.05);
 // The short rail above the lower arcade flight stands on its own.
 if(exit==='west')d.send('trim',bay,'Landing balustrade');
 if(exit)guard(left+.05,-.05,0,-.05);
 d.send('trim',bay,'Landing balustrade');
}

function flight(d,base,back,steps,tread){
 const run=steps*tread,bay=back?1:0,u=back?.925:-.925;
 const left=u-.7875,right=u+.7875;
 for(let i=0;i<steps;i++){
  const z=(back?steps-1-i:i)*tread,Z=z+tread,y=base+(i+1)*rise;
  const toe=back?Z-.025:z;
  d(left,i||base>.15?y-rise-.0875:base,toe,right,y-.0875,toe+.025,blue,.26);
  d(left,y-.0875,z,right,y-.0625,Z,steel,.22);
  d(left,y-.0625,z,right,y-.0125,Z,oak);
  d(left,y-.0125,back?z:z+.05,right,y,back?Z-.05:Z,oak);
  d(left,y-.0125,back?Z-.05:z,right,y,back?Z:z+.05,i%6===0?brass:iron,.35);
  // The inside of each raking rail touches every baluster, including
  // the narrower intermediates on the shorter arcade flights.
  const top=base+1.025+((i+.5)*tread-.06875)*steps*rise/(run-.1375);
  for(const k of [-1,1]){
   const r=i===0||i===steps-1?.0375:.01875,x=u+k*(.7875-r);
   d(x-r,y,z+tread/2-r,x+r,top,z+tread/2+r,steel,.32);
  }
 }
 // A continuous channel and a bronze handrail follow each pitch.
 // The stepped tread, riser and nosing remain the actual walking stock.
 for(const k of [-1,1]){
  const x=u+k*.825;
  const strip=(a,b)=>[x-.0375,back?run-b:a,x+.0375,back?run-a:b];
  const high=base+steps*rise;
  d.band(base,high-.1,strip(0,.55),strip(run-.55,run),2*steps,steel,.17);
  d.band(base+1.025,high+1.025,strip(0,.1375),strip(run-.1375,run),4*steps,brass,.19);
 }
 d.send('stair',bay,back?'Upper flight • oak and bronze':'Lower flight • oak and bronze');
}

function entry(d,v,flip){
 // Fitted between the trestle legs. The stair symbol is above the
 // first flight and can be seen from the pavement below the bridge.
 d(-1.4,2.575,v-.0625,1.4,3.1625,v+.0625,green,.12);
 d(-1.4,3.1625,v-.1625,1.4,3.225,v+.1375,steel,.14);
 d(-1.3625,2.6,v-.0875,1.3625,2.625,v-.0625,brass,.32);
 const front=(u,h,z,U,H,Z,m)=>d(flip?-U:u,h,v-Z,flip?-u:U,H,v-z,m);
 raised(front,'SKYWALK',flip?-.2125:.2125,2.725,.0625,.2875,.12);
 for(let i=0;i<4;i++){
  const x=(flip?.825:-1.225)+i*.1;
  front(x,2.725,.0625,x+.1,2.825+.075*i,.0875,63);
 }
 const back=(u,h,z,U,H,Z,m)=>front(-U,h,-Z,-u,H,-z,m);
 raised(back,flip?'EAST ARCADE':'KING STREET',0,2.75,.0625,.25,.12);
 d(-1.3625,2.6,v+.0625,1.3625,2.625,v+.0875,brass,.32);
 d(-1.1375,2.5375,v-.0375,1.1375,2.575,v+.0375,18,.08)[10]=4;
 d.send('trim',1,'Skywalk entrance');
}

function direction(s,f,eastEnd){
 // Read from the deck. At either end the first descending flight
 // turns to the walker's right, along the outside of the landing.
 const sign=eastEnd?1:-1;
 const d=shop(s,f,(u,h,v)=>[f.x+sign*(1.75-v),deck+h,axis+sign*u]);
 d.level=eastEnd?1:0;
 d(-.9,.55,.0375,.9,1.075,.0875,green,.12);
 for(const y of [.55,1.05])d(-.9,y,.0875,.9,y+.025,.1125,brass,.22);
 raised(d,eastEnd?'ARCADE':'KING ST',-.1875,.7125,.0875,.2,.12);
 d(.45,.7875,.0875,.675,.8375,.125,41);
 for(let j=0;j<5;j++){
  const u=.675+j*.025,v=.125-j*.025;
  d(u,.8125-v,.0875,u+.025,.8125+v,.125,41);
 }
 d.send('trim',1,'Wayfinding • '+(eastEnd?'East Arcade':'King Street'));
}

function stairs(s,eastEnd){
 const f=s.frame(eastEnd?'Harbor Walk • arcade stairs':'Harbor Walk • west stairs');
 f.fitted=true;
 if(eastEnd){
  // The walker stops at x=52 on this block. Fold four flights into
  // the pavement, outside the arcade and the lowered corner apron.
  f.x=50.35;f.z=-9.55;
  const d=shop(s,f,(u,y,v)=>[f.x+u,y,-10.3+v]);
  // The lower bents carry both pairs of flights. Size each pair of
  // legs for its share of the reactions, including the offset landing.
  landing(d,2.4,3.3,4.9,4.35,[-1,1.6],1.25e6);
  landing(d,4.65,-1.675,0,-.85,[-1.5,1.5],1.5e6);
  flight(d,.15,false,12,.275);flight(d,2.4,true,12,.275);entry(d,-.85,true);
  d.level=1;
  landing(d,6.9,3.3,4.9,4.625,[-1.4,1.4],.57e6);
  landing(d,deck,-3.6,0,-1.375,[-.2,1.5],.7e6,'west');
  flight(d,4.65,false,12,.275);flight(d,6.9,true,12,.275);
 }else{
  // The upper return leaves the pedestrian route at x=36.1 clear.
  f.x=35.6;f.z=axis-4.55;
  const d=shop(s,f,(u,y,v)=>[f.x+u,y,axis-1.55-v]);
  landing(d,4.65,7.2,9.1,8.15,[-1.5,1.5],1.1e6);
  landing(d,deck,-3.1,0,-1.55,[-1.5,1.5],1.1e6,'east');
  flight(d,.15,false,24,.3);flight(d,4.65,true,24,.3);entry(d,-1.55,false);
 }
 direction(s,f,eastEnd);
}

export function harborOverpass(s){
 const f=s.frame('Harbor Walk');
 f.fitted=true;f.x=centre;f.z=axis;
 pier(s,f,39.025,0);pier(s,f,49.175,5);
 for(let i=0;i<6;i++)floorBay(s,f,i,i?station(i):west,i===5?east:station(i+1));
 for(const side of [-1,1]){
  truss(s,f,side);
  nameplate(s,f,side);
 }
 for(let i=0;i<=6;i++)portal(s,f,i);
 stairs(s,false);stairs(s,true);
 return f;
}
