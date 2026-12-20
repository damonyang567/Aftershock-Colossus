// Meridian time service, on the paved island at the end of the north quay.
// Local +X is up the first flight. The public entrance faces west, so the
// entire stair and the bell gallery lie inside the walkable bank of the quay.
import {pen,stock,gauges,letters,cylinder,bench,sash} from './kit.js';
import {merge} from './runs.js';
import {venetianBlinds} from './windowKit.js';
import {slateProfile} from './slate.js';
import {raised} from './signmaker.js';
import {mountTitle} from './clockwork.js';
import {sine,cosine} from './scalar.js';

const X=56,Z=-68.4;
const floor=[.35,5.95,10.35,14.75,19.15,23.55,27.95,32.35,39.55];
const edge=[4.75,4.25,4.25,3.95,3.95,3.8,3.8,3.35];
const width=[1,.8,.8,.7,.7,.65,.65,.6];
// A transfer ring above the four street arches bridges one lost corner.
// Two adjacent losses leave a real hinge along the surviving pier line.
const drop=[1.125,.475,.55,.475,.55,.475,.55,.55];
// Effective compressive strengths in MPa, reduced with the tributary load.
const strength=[6.8,8.9,7.6,8.2,6.6,5.1,2.9,1.7];
const foot=-1.75,north=-2.05,split=-.45,south=1.15,overlook=.65;
const signs=[-1,1];
const at=(y,side=0)=>pen(X,y,Z,side);
const mirror=(d,k)=>k>0?d:(x,y,z,u,v,w,m)=>d(-u,y,z,-x,v,w,m);
function put(s,f,d,kind,l,tag,gauge=kind){
 return s.add(kind,stock(gauges(d.take(),gauge)),f,l,{bay:0,tag});
}
function gilt(a){
 a[10]=5;
 return a;
}

// Bound the step normal to the chord. A long, nearly horizontal cut
// at the crown needs fewer courses than the same run on a steep jamb.
function courses(travel,height){
 return Math.max(1,Math.ceil(travel*height/(.0875*Math.hypot(travel,height))));
}

// A sloping band joins two horizontal rectangles. Every cross section also
// exists as cuttable stock. If a course disappears, slateSkin stops at the
// cut instead of stretching the original bevel or arch across empty air.
function profile(y,side=0){
 const d=at(y,side),runs=[],bands=[];
 function ring([x,b,z,u,w]){
  const a=[X+x,y+b,Z+z,X+u,Z+w];
  for(let i=0;i<side;i++){
   const [l,,k,r,t]=a;
   a[0]=X+k-Z;a[2]=Z-r+X;a[3]=X+t-Z;a[4]=Z-l+X;
  }
  return a;
 }
 function band(low,high,m,fill=1,steps=0){
  const first=runs.length;
  const count=Math.max(1,Math.min(Math.round((high[1]-low[1])*80),
   steps||Math.ceil(Math.max(...low.map((v,i)=>i===1?0:Math.abs(v-high[i])))/.0875)));
  for(let i=0;i<count;i++){
   const t=(i+.5)/count,dy=(high[1]-low[1])/count;
   const [x,,z,u,w]=low.map((v,j)=>v+(high[j]-v)*t);
   const a=d(x,low[1]+i*dy,z,u,low[1]+(i+1)*dy,w,m);
   if(fill!==1)a[8]=fill;
   runs.push(a);
  }
  bands.push({first,end:runs.length,low:ring(low),high:ring(high)});
 }
 function send(s,f,l,kind,tag,straight){
  if(straight)runs.push(...straight);
  const n=s.add(kind,runs,f,l,{bay:0,tag});
  n.surface=slateProfile(n,{bands});
  n.stock=true;
  return n;
 }
 return {band,send};
}

function podium(s,f){
 // The city has a raised pavement along the south edge and paint on the
 // roadway. Pour only the missing portion of the footway, never over them.
 const d=at(0),road=d(-6.8,0,-5.6,6.8,.15,5.975,21),existing=[];
 for(const n of s.nodes){
  const b=n.bounds;
  if(n.kind!=='road'||b[4]<=0||b[0]>=road[3]||b[3]<=road[0]||b[2]>=road[5]||b[5]<=road[2])continue;
  for(const a of n.peek())if(a[4]>0&&a[1]<road[4]&&a[0]<road[3]&&a[3]>road[0]&&a[2]<road[5]&&a[5]>road[2])existing.push(a.slice());
 }
 s.add('road',merge(stock(d.take(),existing)),null,0,{pinned:true,tag:'Clock square paving'});
 // A flush dark border and brass tracks turn inwards toward the stair.
 // The inlays replace the stone at the walking surface.
 d(-5.075,.15,-5.075,5.075,.3,5.075,20);
 for(const [r,m] of [[5.075,28],[4.8625,43],[4.75,55],[4.7,28],[4.45,43],[4.4,45]]){
  d(-r,.3,-r,r,.35,r,m);
 }
 const field=d.take(),bed=field.shift(),draw=at(.3);
 for(const k of signs){
  const p=mirror(draw,k);
  for(let i=0;i<3;i++){
   const a=1.15+.1375*i;
   p(a,0,-4.4,a+.05,.05,4.4,i===1?55:43);
   p(0,0,a,a,.05,a+.05,i===1?55:43);
   p(0,0,-a-.05,a,.05,-a,i===1?55:43);
  }
 }
 // Two-tone wind rose in front of the first riser.
 const rose=pen(X-3.25,.3,Z);
 for(let j=-15;j<15;j++){
  const z=j*.075,r=Math.abs(z+.0375),w=Math.max(0,1.125-r*3.6);
  const v=(1.125-r)/3.6,a=Math.max(v,w);
  rose(-a,0,z,0,.05,z+.075,j<0?55:43);rose(0,0,z,a,.05,z+.075,j<0?43:55);
 }
 const top=stock(gauges(rose.take().concat(draw.take(),field.reverse()),'trim'));
 s.add('slab',[bed,...merge(top)],f,0,{bay:0,tag:'Compass terrazzo and granite plinth'});
}

function structure(s,f,l){
 const y=floor[l],h=floor[l+1]-y,r=edge[l],a=r-width[l],t=drop[l];
 const d=at(y);
 for(const i of signs)for(const j of signs){
  const u=i>0?a:-r,v=j>0?a:-r;
  d(u,0,v,u+width[l],h-t,v+width[l],l?6:28);
  d.send(s,'post',f,l,0,{strength:strength[l]*1e6,tag:l?'Tower pier':'Portland limestone pier'});
 }
 // Each diaphragm has one real well. The downstand ring is part of the
 // slab, including all four bearing blocks and the webs between them.
 const deck=at(floor[l+1]),end=l?3:3.7;
 function panel(x,z,u,w){
  deck(x,-.25,z,u,-.05,w,6);
  deck(x,-.05,z,u,0,w,l>=6?43:l>=4?9:45);
 }
 if(l===7)panel(-r,-r,r,r);
 else{
  panel(-r,-r,r,north);panel(-r,south,r,r);
  panel(-r,north,foot,south);panel(end,north,r,south);
  // No flight leaves the bell gallery. Extend its floor out over the
  // first eight low treads, leaving 2.55 m from the last to the soffit.
  if(l===6){
   // The bronze plumb mark sits flush under the clapper.
   cylinder(deck,0,-.05,0,.0625,.05,55,6);
   cylinder(deck,0,-.05,0,.2875,.05,55,18,.2375);
   panel(foot,split,overlook,south);
  }
 }
 for(const k of signs){
  const b=k>0?a:-r;
  deck(-r,-t,b,r,-.25,b+width[l],6);
  deck(b,-t,-a,b+width[l],-.25,a,6);
 }
 const runs=deck.take();
 const n=s.add('slab',l===6?stock(gauges(runs,'trim')):runs,f,l+1,
  {bay:0,tag:l===7?'Belfry roof diaphragm':'Ring beam and stairwell'});
 n.girder=t;
}

// Wrought-iron guards sit on the landings, outside the walking line.
function guard(d,x,z,len){
 d(x,0,z-.0375,x+len,.075,z+.0375,29);
 d(x,.95,z-.05,x+len,1.025,z+.05,55)[10]=6;
 const count=Math.ceil(len/.275);
 for(let j=0;j<=count;j++){
  const u=x+.05+(len-.1)*j/count,r=j%4&&j<count&&j*2!==count?.01875:.0375;
  d(u-r,.075,z-r,u+r,.95,z+r,29);
  if(r>.025)gilt(d(u-.05,.8,z-.05,u+.05,.875,z+.05,55));
 }
}

function staircase(s,f,l){
 const y=floor[l],n=l?11:14,tread=l?.3:.2875,turn=foot+n*tread,end=l?3:3.7;
 const rise=(floor[l+1]-y)/(2*n);
 for(const back of [false,true]){
  const d=at(y),z=back?north:split;
  for(let i=0;i<n;i++){
   const x=foot+(back?n-1-i:i)*tread,t=(i+1+(back?n:0))*rise;
   const b=i||back||l?t-rise-.075:0;
   d(x,b,z,x+tread,t-.05,z+1.6,6);
   d(x+(back?0:.0375),t-.05,z,x+tread-(back?.0375:0),t,z+1.6,28);
   const u=back?x+tread-.0375:x;
   d(u,t-.05,z,u+.0375,t,z+1.6,55)[10]=6;
   for(const v of [z+.075,z+1.525]){
    const first=i===0||i===n-1,w=first?.04375:.025;
    const a=back?x+tread-w:x+w;
    d(a-w,t,v-w,a+w,t+.875,v+w,first?55:29);
    const rail=d(x,t+.875,v-.0375,x+tread,t+.95+rise,v+.0375,29);
    rail[10]=back?6:5;rail[8]=.055;
   }
  }
  d.send(s,'stair',f,l,0,{tag:back?'West return flight':'East rising flight'});
 }
 const middle=y+n*rise,d=at(middle);
 d(turn,-.2125,north,end,-.05,south,6);
 d(turn,-.05,north,end,0,south,28);
 d.send(s,'stair',f,l,0,{tag:'Stair half landing'});
 for(const z of [north+.075,south-.075])guard(d,turn,z,end-turn-.125);
 put(s,f,d,'trim',l,'Turn balustrades');
 const across=at(middle,1);
 guard(across,-south,end-.0625,south-north);
 put(s,f,across,'trim',l,'Landing handrail');
 const plate=pen(X+end-.1,middle,Z+split,3);
 plate(-.475,.2,0,.475,.775,.0375,35);
 for(const b of [.2,.7375])gilt(plate(-.475,b,.0375,.475,b+.0375,.0625,55));
 letters(plate,'0'+(l+2),0,.3125,.0375,.05,41,2,.025);
 put(s,f,plate,'trim',l,'Enamel landing number');
 const above=at(floor[l+1]);
 guard(above,foot,north-.075,end-foot);
 const start=l===6?overlook:foot;
 guard(above,start,south+.075,end-start);
 if(l===6)guard(above,foot,split+.075,overlook-foot-.125);
 put(s,f,above,'trim',l+1,'Well balustrades');
 const rail=at(floor[l+1],1);
 guard(rail,-south,end+.0625,south-north);
 put(s,f,rail,'trim',l+1,'Well end rail');
}

function lobby(s,f){
 for(const k of signs){
  const d=pen(X-3,floor[0],Z+k*4.2,k>0?2:0);
  bench(d,0,0,.2875,1.425);
  put(s,f,d,'furniture',0,'Oak waiting bench');
  d(-.65,1.2125,0,.65,2.1625,.05,40);
  d(-.6,1.2625,.05,.6,2.1125,.075,35);
  for(const b of [1.3,1.675,2.025])gilt(d(-.55,b,.075,.55,b+.025,.1,55));
  letters(d,'BELLS 8',0,1.775,.075,.025,41);
  letters(d,'CLOCK 6',0,1.4125,.075,.025,41);
  put(s,f,d,'trim',0,'Bell gallery directory');
 }
 // Under the high end of the first flight, the caretaker's lockers
 // close the narrowing space. The aisle under the half landing stays open.
 const d=at(floor[0]);
 for(let j=0;j<3;j++){
  const x=.4+j*.575,h=1.125+j*.4;
  d(x,0,-.4375,x+.575,h,1.025,40);
  d(x+.025,.125,1.025,x+.55,h-.0375,1.075,8);
  d(x+.0625,.175,1.075,x+.5125,h-.075,1.1,9);
  for(let i=0;i<3;i++)d(x+.15,h-.175-i*.075,1.1,x+.425,h-.1375-i*.075,1.125,40);
  d(x+.4,.525,1.1,x+.45,.725,1.15,55);
 }
 put(s,f,d,'furniture',0,'Caretaker lockers');
}

function lights(s,f,l){
 const h=floor[l+1]-.25;
 for(const z of [-1.25,1.85]){
  const d=pen(X-2.55,h,Z+z);
  d(-.225,-.0625,-.225,.225,0,.225,35);
  d(-.0375,-.45,-.0375,.0375,-.0625,.0375,55);
  for(const [r,b,t,m] of [[.3125,-.525,-.45,55],[.275,-.8375,-.525,18],
   [.3125,-.9,-.8375,55],[.2,-.9875,-.9,18],[.075,-1.05,-.9875,55]]){
   d(-r,b,-r,r,t,r,m);
  }
  for(const i of signs)for(const j of signs){
   const a=i*.275,b=j*.275;
   d(a-.025,-.8375,b-.025,a+.025,-.525,b+.025,55);
  }
  put(s,f,d,'trim',l+1,'Tiered opaline pendant','fixture');
 }
}

// Four working floors share a clear west landing and a south work bay.
// Its contents change from public records to the clockmaker's tools.
function workshop(s,f,l){
 const d=pen(X,floor[l],Z+edge[l]-.425,2);
 if(l===1||l===3){
  // Walnut pedestal desk with a green leather writing surface.
  for(const k of signs){
   const p=mirror(d,k);
   p(.825,0,.075,1.3875,.075,.725,40);
   p(.875,.075,.1,1.3375,.775,.675,8);
   for(let j=0;j<3;j++){
    const b=.1+j*.225;
    p(.8875,b,.675,1.325,b+.2125,.7125,9);
    p(1.0375,b+.1,.7125,1.175,b+.1375,.7625,55);
   }
  }
  d(-1.45,.775,0,1.45,.85,.7875,40);
  d(-.725,.85,.1375,.725,.875,.7375,35);
  for(const x of [-.35,-.0125]){
   d(x,.875,.3125,x+.325,.9125,.6875,57);
   d(x,.9125,.3625,x+.2625,.925,.3875,33);
  }
  d(.45,.875,.25,.475,.9,.5875,55);
  if(l===1){
   // Hooded reading lamp, brass foot and a pair of upright ledgers.
   d(-1.275,.85,.175,-.9875,.9125,.475,55);
   d(-1.15,.9125,.2875,-1.1125,1.325,.3375,55);
   d(-1.3625,1.325,.2,-.9,1.375,.45,18);
   d(-1.4,1.375,.175,-.8625,1.4875,.475,35);
   for(let j=0;j<4;j++){
    const x=.825+.125*j,t=1.2+.0375*(j%3);
    d(x,.85,.1375,x+.1125,t,.4625,[40,33,35,26][j]);
    d(x,t-.1125,.4625,x+.1125,t-.0875,.475,55);
   }
  }else{
   // Machinist's vise with open jaws and a sliding tommy bar.
   d(.8875,.85,.3,1.35,.95,.7,29);
   d(1,.95,.3375,1.2375,1.2125,.75,33);
   for(const z of [.3375,.65])d(.925,1.2125,z,1.3125,1.325,z+.1,11);
   d(1.075,1,.75,1.1625,1.0875,.875,54);
   d(.9,1.025,.875,1.3375,1.0625,.9125,55);
   for(const x of [-1.3,-1.125,-.95]){
    d(x,.85,.2,x+.075,.9,.4375,8);
    d(x+.025,.85,.4375,x+.05,.8875,.675,54);
   }
  }
  put(s,f,d,'furniture',l,l===1?'Timekeeper desk and ledgers':'Watchmaker bench and tools');
  for(const x of [-.225,.175])for(const z of [.7,1.0625])d(x,0,z,x+.05,.45,z+.05,40);
  d(-.2625,.45,.6625,.2625,.525,1.15,8);
  d(-.2375,.525,.6875,.2375,.6,1.0375,46);
  for(const x of [-.2375,.175])d(x,.525,1.0625,x+.0625,.975,1.125,40);
  d(-.2375,.975,1.0625,.2375,1.1375,1.125,8);
  put(s,f,d,'furniture',l,'Upholstered oak chair');
 }else{
  d(-1.825,0,0,1.825,.1125,.475,40);
  d(-1.775,.1125,0,1.775,.8,.45,8);
  d(-1.85,.8,0,1.85,.875,.5375,40);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
   const x=-1.725+i*.575,b=.1375+j*.2125;
   d(x,b,.45,x+.55,b+.2,.475,9);
   d(x+.175,b+.05,.475,x+.375,b+.15,.5,55);
   d(x+.2125,b+.0875,.5,x+.3375,b+.1375,.5125,57);
  }
  if(l===2){
   for(let j=0;j<14;j++){
    const u=-1.625+j*.1125,h=1.1875+(j*5%7)*.025;
    d(u,.875,.1,u+.1,h,.425,[33,40,26,35][j%4]);
    d(u,h-.1125,.425,u+.1,h-.0875,.4375,55);
   }
   for(let j=0;j<4;j++){
    const x=.675+.025*j,b=.875+.1*j;
    d(x,b,.1,x+.5875,b+.1,.475,40);
    d(x+.0125,b+.0125,.475,x+.575,b+.0875,.4875,57);
   }
  }else{
   // Glazed parts case with graded brass winding weights.
   for(const x of [-1.425,1.3625])d(x,.875,.0375,x+.0625,1.4625,.4875,55);
   for(const z of [.0375,.4625])d(-1.3625,.875,z,1.3625,1.4625,z+.025,10);
   d(-1.425,1.4625,.0375,1.425,1.5,.4875,10);
   for(let j=-3;j<=3;j++){
    const t=1.3-.075*Math.abs(j);
    cylinder(d,j*.375,.875,.2625,.1125,t-.875,55,8);
    d(j*.375-.0375,t,.225,j*.375+.0375,t+.05,.3,29);
   }
  }
  put(s,f,d,'furniture',l,l===2?'Archive drawers and logbooks':'Winding weight vitrine');
 }
}

// The intrados and projecting archivolt follow the same elliptical opening.
// Both sides end on full-height jambs, leaving four open street portals.
function portal(s,f,side){
 const y=floor[0],d=at(y,side),arch=profile(y,side);
 const spring=2.55,radius=2.275,rise=1.6,head=floor[1]-y-drop[0];
 const chord=(r,h,t)=>r*Math.sqrt(Math.max(0,1-(t/h)**2));
 const rings=[[radius,rise],[2.375,1.7],[2.625,1.95]];
 const cuts=[0,.25,.5,.75,1,1.2,1.35,1.475,1.55,1.5875,1.6,1.65,1.6875,1.7,1.8,1.875,1.925,1.95];
 for(const k of signs){
  const p=mirror(d,k);
  p(radius,0,4.2,3.75,spring,4.75,28);
  p(radius,0,4.75,2.375,spring,4.8375,35);
  p(2.375,0,4.75,2.625,spring,4.925,51);
  // Rusticated jambs, an impost shelf and paired fluted lanterns.
  for(const [b,t,r,m] of [[0,.25,5,20],[.25,.55,4.9375,51],[.55,.65,4.9875,28],
   [2.425,2.5,4.9625,28],[2.5,2.55,4.9875,55]])p(2.625,b,4.75,b<.65?4.75:3.75,t,r,m);
  for(let i=0;i<5;i++)p(2.65,.675+i*.35,4.75,3.725,1+i*.35,4.8,28);
  p(2.975,1.0875,4.8,3.4,2.3625,4.85,35);
  p(3.025,1.2625,4.85,3.35,2.1875,5,18);
  for(const a of [3.025,3.175,3.325])p(a,1.2625,5,a+.025,2.1875,5.025,55);
  for(const b of [1.175,2.1875])gilt(p(2.975,b,4.85,3.4,b+.0875,5.05,55));
  // Use identical horizontal courses on both sides of every joint.
  const row=(t,j)=>{
   const inner=chord(radius,rise,t),middle=chord(2.375,1.7,t);
   const a=[inner,middle,inner][j],b=[middle,chord(2.625,1.95,t),3.75][j];
   return [k<0?-b:a,spring+t,j===2?4.2:4.75,k<0?-a:b,[4.8375,4.925,4.75][j]];
  };
  for(let i=1;i<cuts.length;i++){
   const b=cuts[i-1],t=cuts[i];
   const steps=courses(Math.max(...rings.map(([r,h])=>chord(r,h,b)-chord(r,h,t))),t-b);
   for(let j=0;j<3;j++)if(b<[1.7,1.95,rise][j])
    arch.band(row(b,j),row(t,j),[35,51,28][j],j?1:.12,steps);
  }
 }
 d(-3.75,spring+rise,4.2,3.75,head,4.75,28);
 // The voussoirs frame a keystone with a gilt central reed.
 for(let i=-2;i<=2;i++){
  const x=.125*i,b=4.025+Math.abs(i)*.1;
  d(x-.0625,b,4.925,x+.0625,4.575,5.0125,28);
  gilt(d(x-.025,b+.05,5.0125,x+.025,4.575,5.0375,55));
 }
 arch.send(s,f,0,'wall','Elliptical limestone archivolt');
 put(s,f,d,'wall',0,'Rusticated portal and opal lamps');
 const name=at(y,side);
 name(-3.75,4.575,4.75,3.75,5.1875,4.9125,35);
 for(const b of [4.575,5.125])gilt(name(-3.75,b,4.9125,3.75,b+.05,4.9625,55));
 for(const k of signs){
  const p=mirror(name,k);
  for(let i=0;i<3;i++)gilt(p(1.925,4.7375+i*.1125,4.9125,2.8+i*.3375,4.7875+i*.1125,4.975,55));
 }
 const text=raised(name,'MERIDIAN',0,4.675,4.9125,.3875,.3);
 const n=name.send(s,'trim',f,1,0,{tag:'Cast Meridian name frieze'});
 mountTitle(s,n,side,text);
}

function cornice(s,f,l){
 if(l===5)return; // the two-height dial case crosses this seam
 const r=edge[l],y=floor[l+1],d=at(y);
 const ledge=l===0||l===2||l===4||l>=6;
 const courses=l===0?[[-.4125,-.325,.2125,51],[-.325,-.125,.325,28],[-.125,-.075,.35,55],[-.075,0,.35,43]]:
  ledge?[[-.45,-.35,.125,51],[-.35,-.2625,.175,55],[-.2625,-.1,.2625,28],[-.1,0,.3,35]]:
  [[-.2,-.1375,.0625,51],[-.1375,-.0875,.1125,55],[-.0875,0,.1125,28]];
 for(const [b,t,out,m] of courses){
  const e=r+out;
  for(const k of signs){
   const a=k<0?-e:r;
   const p=d(-e,b,a,e,t,a+out,m),q=d(a,b,-r,a+out,t,r,m);
   if(m===55){gilt(p);gilt(q);}
  }
 }
 d.send(s,'trim',f,l+1,0,{tag:'Stepped cornice and gold drip'});
}

function fins(s,f,l,side){
 const r=edge[l],a=r-width[l],h=floor[l+1]-floor[l]-drop[l],d=at(floor[l],side);
 const caps=profile(floor[l],side),base=l?0:.65;
 for(const k of signs){
  const p=mirror(d,k),c=(a+r)*.5;
  // Deep green chases throw the gold leaf into relief. The flanking
  // blades end lower than the central spear, with a pitched return
  // from each arris all the way back to the stone.
  p(a,base,r,r,h,r+.075,28);
  for(const j of [-1,1]){
   const x=c+width[l]*.14*j,w=width[l]*.0525;
   p(x-w,base,r+.075,x+w,h-.425,r+.1,35)[8]=.12;
  }
  for(let j=-1;j<=1;j++){
   const u=c+j*width[l]*.28,w=width[l]*.0875,reach=j?.2:.3125;
   const t=h-(j?.65:.35),tip=t+(j?.275:.35);
   p(u-w,base,r+.075,u+w,t,r+reach,51);
   gilt(p(u-w,base,r+reach,u+w,t,r+reach+.05,55));
   const ring=(b,v,z)=>[k*u-v,b,r+.075,k*u+v,r+z];
   caps.band(ring(t,w,reach+.05),ring(tip,.0125,.1),55,.065);
   p(u-w-.0125,t-.1125,r+reach+.05,u+w+.0125,t-.05,r+reach+.0875,55)[10]=6;
  }
  if(!l)p(a,h,r,r,5.1875,r+.075,28);
 }
 caps.send(s,f,l,'trim','Gilded fluted corner fins',gauges(d.take(),'trim'));
}

function windows(s,f,l,side){
 const r=edge[l],a=r-width[l],h=floor[l+1]-floor[l]-drop[l];
 const d=at(floor[l],side),sill=.825,head=h-.2625;
 const w=l<3?2.7:2.475;
 d(-a,0,r-.325,a,sill-.125,r,28);
 d(-a,sill-.125,r-.375,a,sill,r+.125,51);
 d(-a,head,r-.325,a,h,r,28);
 d(-a,0,r-.375,a,.15,r-.325,40);
 for(const k of signs){
  const p=mirror(d,k);
  p(w,sill,r-.325,a,head,r,28);
  p(w,.825,r,a-.125,h,r+.1375,28);
  gilt(p(w,.825,r+.1375,w+.0625,h,r+.175,55));
  // Arrowheads in the spandrel repeat the stepped crown above.
  p(0,.1125,r,w,.675,r+.05,35);
  for(let i=0;i<5;i++){
   const b=.5625-i*.0875,x=.15+.3125*i;
   gilt(p(x,b,r+.05,x+.325,b+.0625,r+.1,55));
  }
  for(const x of [w/3,w-.1])p(x-.0875,.1,r+.05,x+.0875,.675,r+.1375,55);
 }
 const wall=put(s,f,d,'wall',l,'Fluted window reveals and enamel spandrel');
 const q=at(floor[l],side);
 // Recessed tripartite bronze lights, independent panes and a separate
 // Venetian blind behind each high transom. No glass behind the piers.
 for(let j=0;j<3;j++){
  const x=-w+2*w*j/3,u=-w+2*w*(j+1)/3;
  const b=sill+.075,t=head-.075,v=t-.625;
  for(const k of [x,u-.0625])q(k,sill,r-.225,k+.0625,head,r-.05,55);
  for(const k of [sill,v,head-.075])q(x+.0625,k,r-.225,u-.0625,k+.075,r-.05,29);
  q(x+.0625,b,r-.175,u-.0625,v,r-.15,10);
  q(x+.0625,v+.075,r-.175,u-.0625,t,r-.15,47);
  const c=(x+u)/2;
  q(c-.025,v+.075,r-.15,c+.025,t,r-.0875,55);
  venetianBlinds(q,x+.075,b,u-.075,v,r-.2125,.075,
   {lift:.42+((l*3+side*2+j*5)%7)*.08,tilt:j===1?0:.36},l%2?41:34);
 }
 sash(s,q,f,l,0,wall);
}

// Cut a flat, convex casting into trapezoids at the heights of its
// vertices. The hands and the applied indices get true diagonal edges.
function casting(p,points,b,t,m){
 const heights=[...new Set(points.map(q=>q[1]))].sort((a,b)=>a-b);
 for(let i=1;i<heights.length;i++){
  const low=heights[i-1],high=heights[i],mid=(low+high)*.5;
  if(Math.round(low*80)===Math.round(high*80))continue;
  const edges=[];
  for(let j=0;j<points.length;j++){
   const [x,y]=points[j],[u,v]=points[(j+1)%points.length];
   if((y>mid)!==(v>mid))edges.push(h=>x+(u-x)*(h-y)/(v-y));
  }
  const row=h=>[Math.min(...edges.map(e=>e(h))),h,b,Math.max(...edges.map(e=>e(h))),t];
  p.band(row(low),row(high),m,.24);
 }
}
function radial(p,theta,low,high,w,W,b,t,m){
 const c=cosine(theta),v=sine(theta);
 const point=(x,y)=>[c*x+v*y,c*y-v*x];
 casting(p,[point(-w,low),point(w,low),point(W,high),point(-W,high)],b,t,m);
}

// Concentric lead came around the inner opal. Both edges follow the
// same chords, with a closing strip where the inner circle runs out.
function chapterRing(p){
 const r=1.85,R=1.9;
 const cuts=[0,.3625,.7125,1.025,1.3125,1.5375,1.7125,1.8125,r,R];
 for(const k of signs)for(let j=1;j<cuts.length;j++){
  const a=cuts[j-1],b=cuts[j];
  for(const hand of a<r?signs:[0]){
   const row=h=>{
    const x=Math.sqrt(Math.max(0,R*R-h*h)),v=Math.sqrt(Math.max(0,r*r-h*h));
    return [hand>0?v:-x,h,3.975,hand<0?-v:x,4.0125];
   };
   p.band(row(k<0?-b:a),row(k<0?-a:b),55,.09,a<r?3:2);
  }
 }
 // Slim bronze mullions divide the glass. Leave the lower sector
 // uninterrupted around the winged maker's mark.
 for(let j=-5;j<=5;j++){
  const a=j*Math.PI/6;
  radial(p,a,Math.abs(j)===5?1.6:.35,1.7875,.0125,.01875,3.975,4,55);
  radial(p,a,1.625,1.7875,.0125,.075,4,4.025,35);
 }
}

// One common chord schedule keeps the three concentric castings in
// contact, including the thin black reveal around the luminous glass.
function bezel(p){
 const cuts=[0,.375,.75,1.125,1.5,1.8,2.075,2.325,2.525,2.7,2.825,2.925,
  2.9875,3.025,3.05,3.125,3.1875,3.225,3.275,3.35,3.4,3.425];
 const chord=(r,v)=>Math.sqrt(Math.max(0,r*r-v*v));
 for(const [r,R,depth,m] of [[0,3.05,3.975,18],[3.05,3.225,4.0625,29],[3.225,3.425,4.15,55]]){
  for(let i=1;i<cuts.length&&cuts[i]<=R;i++)for(const k of signs){
   const a=cuts[i-1],b=cuts[i],l=k<0?-b:a,h=k<0?-a:b;
   const steps=courses(Math.max(...[3.05,3.225,3.425].map(q=>chord(q,a)-chord(q,b))),b-a);
   const row=(v,hand)=>{
    const x=chord(R,v),u=chord(r,v);
    return [hand>0?u:-x,v,3.875,hand<0?-u:x,depth];
   };
   if(a>=r)p.band(row(l,0),row(h,0),m,.085,steps);
   else for(const hand of signs)p.band(row(l,hand),row(h,hand),m,.085,steps);
  }
 }
}

function dial(s,f,side){
 const y=floor[6]-.275;
 const p=profile(y,side),d=at(y,side);
 // Bond the studs, hands and raised numerals to their actual backing.
 // An isolated cut should release only the fittings that lost contact.
 bezel(p);chapterRing(p);
 for(let i=0;i<60;i++){
  const theta=i*Math.PI/30,c=cosine(theta),v=sine(theta);
  if(i%5){
   const x=2.875*v,h=2.875*c,w=.025+.0375*v*v,t=.025+.0375*c*c;
   d(x-w,h-t,3.975,x+w,h+t,4.025,29);
  }else{
   const major=i%15===0;
   radial(p,theta,major?2.725:2.375,2.975,.075,major?.1625:.1125,3.975,4.05,29);
   radial(p,theta,major?2.775:2.5,2.925,.025,.05,4.05,4.0875,55);
   const x=3.325*v,h=3.325*c,r=major?.125:.0875;
   casting(p,[[x-r,h],[x,h+r],[x+r,h],[x,h-r]],4.15,4.1875,35);
   gilt(d(x-.0375,h-.0375,4.1875,x+.0375,h+.0375,4.225,55));
  }
 }
 // Roman quarters, with splayed terminals on the six and twelve.
 for(const [word,x,y] of [['XII',0,2.3],['III',2.3,0],['VI',0,-2.3],['IX',-2.2875,0]]){
  const widths=[...word].map(c=>c==='I'?.1625:.3875);
  let u=x-(widths.reduce((a,b)=>a+b)+.0875*(word.length-1))*.5;
  for(let j=0;j<word.length;j++){
   const w=widths[j],a=y-.275,h=y+.275;
   if(word[j]==='I'){
    d(u+.0375,a,3.975,u+w-.0375,h,4.05,29);
    for(const t of [a,h-.05])d(u,t,3.975,u+w,t+.05,4.05,29);
   }else{
    const mid=u+w*.5;
    for(const k of signs){
     const l=k<0?u:u+w-.1,r=k<0?mid-.0625:mid;
     const stroke=(b,t)=>casting(p,[[r,b],[r+.0625,b],[l+.1,t],[l,t]],3.975,4.05,29);
     stroke(word[j]==='V'?a:y,h);
     if(word[j]==='X')stroke(y,a);
    }
   }
   u+=w+.0875;
  }
 }
 // Winged lozenge below the pivot, echoing the entrance frieze.
 for(const k of signs){
  const q=mirror(d,k);
  for(let j=0;j<3;j++){
   const b=-1.4+j*.1125;
   q(.225,b,3.975,.55+j*.1875,b+.0625,4.0125,35);
  }
 }
 casting(p,[[0,-1.55],[.2125,-1.2625],[0,-.975],[-.2125,-1.2625]],3.975,4.0125,35);
 casting(p,[[0,-1.4625],[.1375,-1.2625],[0,-1.0625],[-.1375,-1.2625]],4.0125,4.05,55);
 // 10:10. The hour hand advances five degrees past ten. A narrow
 // polished spine leaves a dark silhouette against the backlit glass.
 for(const [a,len,w,b] of [[-55,1.95,.16,4.05],[60,2.625,.115,4.1375]]){
  const t=a*Math.PI/180,c=cosine(t),v=sine(t);
  const point=(u,h)=>[c*u+v*h,c*h-v*u];
  for(const [m,k,z] of [[29,1,b],[55,.42,b+.0375]]){
   const r=w*k;
   casting(p,[point(-r*.68,-.475),point(r*.68,-.475),point(r*1.27,len*.72),
    point(.0375,len),point(-.0375,len),point(-r*1.27,len*.72)],z,z+.0375,m);
  }
 }
 d(-.125,-.125,4.125,.125,.125,4.1375,55);
 for(const [r,b,t,m] of [[.35,3.975,4.05,35],[.2625,4.2125,4.275,29],
  [.2,4.275,4.3375,55],[.1125,4.3375,4.375,35],[.05,4.375,4.4,55]]){
  for(let j=-5;j<5;j++){
   const u=r*Math.sqrt(1-((j+.5)/5)**2);
   const a=d(-u,j*r/5,b,u,(j+1)*r/5,t,m);
   if(m===55)gilt(a);
  }
 }
 p.send(s,f,6,'trim','Illuminated opal clock and rolled bronze bezel',stock(gauges(d.take(),'trim')));
}

function clockCase(s,f,l,side){
 const h=floor[l+1]-floor[l],d=at(floor[l],side);
 d(-3.15,0,3.55,3.15,h-drop[l],3.8,28);
 // The teal cladding continues past the edge of the intermediate slab.
 d(-3.8,0,3.8,3.8,l===6?h-.45:h,3.875,35);
 for(const k of signs){
  const p=mirror(d,k);
  const top=l===5?h:h-.55;
  p(3.5,0,3.875,3.8,top,4,28);
  gilt(p(3.5875,0,4,3.725,top,4.125,55));
  for(let j=0;j<8;j++){
   const a=.825+j*.3375,b=.3+j*.1875;
   gilt(p(a,l===5?0:h-.55-b,3.875,a+.1375,l===5?b:h-.55,4.0125,55));
  }
 }
 put(s,f,d,'wall',l,'Enamel dial case and gilt sunburst');
 if(l===6)dial(s,f,side);
}

// Face-on gear stock, with a real opening between rim, spokes and arbor.
function wheel(d,x,y,z,r,teeth){
 const pitch=r/14;
 for(let i=-14;i<14;i++){
  const h=(i+.5)*pitch,w=Math.sqrt(r*r-h*h);
  const a=Math.sqrt(Math.max(0,(r-.1125)**2-h*h));
  d(x-w,y+i*pitch,z,x-a,y+(i+1)*pitch,z+.075,55);
  d(x+a,y+i*pitch,z,x+w,y+(i+1)*pitch,z+.075,55);
 }
 for(let j=0;j<teeth;j++){
  const a=j*2*Math.PI/teeth,u=x+r*sine(a),v=y+r*cosine(a);
  d(u-.0625,v-.0625,z,u+.0625,v+.0625,z+.075,55);
 }
 d(x-.05,y-r,z,x+.05,y+r,z+.075,55);
 d(x-r,y-.05,z,x+r,y+.05,z+.075,55);
 d(x-.1,y-.1,0,x+.1,y+.1,z+.125,29);
 gilt(d(x-.0625,y-.0625,z+.125,x+.0625,y+.0625,z+.1875,55));
}

function movement(s,f,l){
 const d=pen(X,floor[l],Z+3.55,2);
 for(const k of signs){
  const p=mirror(d,k);
  p(2.025,0,0,2.3,3.825,.275,40);
  p(1.975,0,0,2.35,.2125,.325,55);
  p(2.1,.2125,.275,2.225,3.6,.3125,9);
 }
 d(-2.025,.15,0,2.025,3.6125,.0625,35);
 for(const b of [.15,3.4625])d(-2.025,b,.0625,2.025,b+.15,.2875,40);
 if(l===5){
  // Long pendulum between the two descending weight lines. Each cable
  // is seated in the upper lintel, clear of the open stair beside it.
  for(const k of signs){
   const t=k>0?2.15:1.475,x=k*1.35;
   d(x-.025,t,.15,x+.025,3.4625,.2,29);
   cylinder(d,x,t-.9,.2,.1375,.9,55,10);
   cylinder(d,x,t-.975,.2,.175,.075,29,12);
  }
  d(-.075,.575,.125,.075,3.4625,.2125,55);
  for(let i=-12;i<12;i++){
   const w=.5*Math.sqrt(1-((i+.5)/12)**2);
   d(-w,1.175+i/24,.2125,w,1.175+(i+1)/24,.35,55)[10]=6;
  }
  d(-.1,1.075,.35,.1,1.275,.4,35);
  for(let j=-7;j<=7;j++){
   const a=j*.125,b=.45+j*j*.004;
   gilt(d(a-.025,b,.0625,a+.025,b+(j%2?.075:.1375),.1125,55));
  }
 }else{
  wheel(d,-.5625,1.95,.1375,.9625,32);
  wheel(d,1.05,1.95,.2625,.6,20);
  wheel(d,.5125,.9,.1375,.4875,16);
  d(1,1.9,.45,1.1,2,.55,55);
  d(1,1.375,.55,1.1,2,.6125,29);
  d(1,1.375,.6125,1.1,1.475,.7875,8);
 }
 put(s,f,d,'trim',l,l===5?'Pendulum and winding weights':'Going train and winding crank');
 // Waist-high oak lining and vertical strip lights in the dial chamber.
 for(const side of [1,2,3]){
  const p=at(floor[l],side);
  p(-3.15,0,3.5,3.15,.9375,3.55,40);
  p(-3.15,.9375,3.475,3.15,1.025,3.55,55);
  for(const x of [-2.475,2.475]){
   p(x-.2,1.4,3.475,x+.2,2.875,3.55,35);
   p(x-.125,1.525,3.4,x+.125,2.75,3.475,18);
   for(const b of [1.45,2.75])p(x-.175,b,3.3625,x+.175,b+.075,3.475,55);
  }
  put(s,f,p,'trim',l,'Clock chamber dado and lights');
 }
}

function belfry(s,f){
 const y=floor[7];
 for(let side=0;side<4;side++){
  const d=at(y,side);
  // Open acoustic bays. Stepped, corbelled heads shelter the bell
  // without filling the view from the rim of the observation deck.
  guard(d,-2.75,3.175,5.5);
  for(const k of signs){
   const p=mirror(d,k);
   for(let j=0;j<4;j++){
    const x=2.55-.275*j,b=5.525+.25*j;
    p(x,b,3,2.75,b+.25,3.35,28);
    gilt(p(x,b,3.35,x+.125,b+.25,3.425,55));
   }
  }
  d(-2.75,6.525,3,2.75,6.65,3.35,51);
  d(-2.75,6.525,3.35,2.75,6.65,3.4375,55);
  put(s,f,d,'trim',7,'Open bell gallery and parapet');
 }
 const rail=at(y,1);
 guard(rail,-south,overlook-.0625,south-split);
 put(s,f,rail,'trim',7,'Head of stair guard');
 const d=at(y);
 // The bell hangs from the roof level. Should a blast sever its hangers
 // it has a hollow mouth and an independent iron clapper to fall with it.
 d(-3,6.125,-.25,3,6.65,.25,8);
 d(-1.525,5.65,-.2,1.525,6.125,.2,40);
 for(const k of signs){
  const p=mirror(d,k);
  p(.8375,5.5875,-.25,1.025,6.65,.25,29);
  p(.775,5.525,-.2875,1.0875,5.5875,.2875,55);
  // Paired open canons cast into the shoulder and pinned to the yoke.
  for(const x of [.1375,.425])p(x,5.3125,-.1,x+.1,5.575,.1,55);
  p(.1375,5.575,-.125,.525,5.65,.125,55);
  p(.2375,5.4125,-.2,.425,5.525,.2,29);
  for(const z of [-.2375,.2])p(.2625,5.4,z,.4,5.5375,z+.0375,55)[10]=6;
  for(const z of [-.2875,.25])p(.875,5.825,z,.9875,5.9375,z+.0375,55);
 }
 put(s,f,d,'trim',8,'Oak bell headstock and iron straps');
 // A separate striking hammer hangs beside the sound bow. Leave an
 // air gap at the striking face so it cannot hold up a severed bell.
 d(1.525,5.7375,-.125,2.3875,6,.125,29);
 d(2.075,5.5625,-.1875,2.3625,5.7375,.1875,55);
 d(2.1625,2.85,-.0625,2.275,5.5625,.0625,29);
 d(1.95,2.525,-.1625,2.4125,2.85,.1625,29);
 d(1.8625,2.575,-.1125,1.95,2.8,.1125,24);
 d(2.4125,2.6,-.0875,2.6,2.775,.0875,55);
 d(2.4875,2.775,-.025,2.5375,6.125,.025,11);
 for(const z of [-.225,.1875])gilt(d(2.1625,5.6,z,2.275,5.7,z+.0375,55));
 put(s,f,d,'trim',8,'Hour hammer and pull rod');
 // The two bright wires above the sound bow and below the shoulder
 // stand proud of the darker cast skirt. The third dimension is wall
 // thickness, including a closed crown for the canons and clapper.
 const shape=[
  [2.55,1.75,.2125,55,6],[2.65,1.825,.3,55,6],[2.75,1.775,.275,24],
  [2.85,1.675,.25],[2.975,1.5625,.225],[3.075,1.525,.25,55,6],
  [3.1625,1.425,.2,24],[3.25,1.3875,.2125,55,6],[3.3375,1.3125,.175],
  [3.45,1.25,.1625],[3.575,1.1875,.1625],[3.725,1.1375,.1625],
  [3.9,1.0875,.1625],[4.075,1.05,.1625],[4.25,1.0125,.1625],
  [4.4125,1.0625,.225,55,6],[4.5,1,.175,24],[4.675,1.0375,.225,55,6],
  [4.7625,.975,.1875],[4.875,.95,.1875],[4.9875,.9,.2],[5.075,.8,.2375],
  [5.1625,.7,.7],[5.25,.55,.55],[5.3125,0,0]
 ];
 for(let j=0;j<shape.length-1;j++){
  const [b,r,w,m=55,finish]=shape[j];
  const cast=(...args)=>{const a=d(...args);if(finish)a[10]=finish;};
  cylinder(cast,0,b,0,r,shape[j+1][0]-b,m,Math.round(r*24),r-w);
 }
 const bell=s.add('trim',merge(d.take()),f,8,{bay:0,tag:'Great Meridian bell • hollow bronze casting'});
 bell.surface=.0875;bell.blend=true;bell.stock=true;
 // Raised foundry seals follow the taper of the waist. Clip the backs
 // into the real casting so neither the seal nor the hollow is doubled.
 for(let side=0;side<4;side++){
  const mark=at(y,side);
  const face=j=>1.1875-j*.0125;
  for(let j=-7;j<=7;j++){
   const b=3.9+j*.05,w=.05*(8-Math.abs(j)),z=face(j);
   gilt(mark(-w,b,z-.175,w,b+.05,z,55));
   if(w>.05)mark(.05-w,b,z,w-.05,b+.05,z+.025,35);
  }
  const stamp=(x,b,z,u,t,v,m)=>{
   const a=face(Math.round((b-3.9)/.05))+.025;
   gilt(mark(x,b,a,u,t,a+.0375,m));
  };
  letters(stamp,'M',0,3.75,0,.05,55);
  const relief=stock(gauges(mark.take(),'trim'),bell.peek());
  s.add('trim',merge(relief),f,8,{bay:0,tag:'Gilt foundry seal and verdigris lozenge'});
 }
 cylinder(d,0,2.75,0,.0875,2.4125,29,8);
 for(let j=0;j<10;j++){
  const r=.275*Math.sqrt(1-((j-4.5)/5)**2);
  cylinder(d,0,2.275+j*.055,0,r,.055,29,12);
 }
 cylinder(d,0,2.2,0,.075,.1,29,8);
 cylinder(d,0,2.175,0,.1125,.05,55,8);
 for(const b of [2.85,4.95])cylinder(d,0,b,0,.1375,.0875,55,10);
 const clapper=s.add('trim',merge(stock(d.take())),f,8,{bay:0,tag:'Forged bell clapper'});
 clapper.surface=.05;clapper.blend=true;clapper.stock=true;
}

function crown(s,f){
 const y=floor[8],d=at(y),roof=profile(y);
 // Four hollow hips. Mitred returns and raised ribs follow the pitch;
 // the roof closes to an open-sided lantern instead of a solid pyramid.
 for(const k of signs){
  const front=(r,b)=>[-r,b,k<0?-r:r-.175,r,k<0?.175-r:r];
  const side=(r,b)=>[k<0?-r:r-.175,b,.175-r,k<0?.175-r:r,r-.175];
  roof.band(front(3.5,0),front(1.2,2.875),35,.085);
  roof.band(side(3.5,0),side(1.2,2.875),35,.085);
  for(const j of [-1,0,1]){
   const rib=(r,b)=>{
    const u=j*(r-.1);
    return [u-.075,b,k<0?-r-.1:r,u+.075,k<0?-r:r+.1];
   };
   const across=([x,b,z,u,w])=>[z,b,x,w,u];
   roof.band(rib(3.5,0),rib(1.2,2.875),55,.12);
   roof.band(across(rib(3.5,0)),across(rib(1.2,2.875)),55,.12);
  }
 }
 roof.send(s,f,8,'roof','Seamed verdigris hipped roof');
 for(const [r,b,t,m] of [[1.375,2.875,3,55],[1.25,3,3.175,35],[1.1,3.175,3.25,55],
  [1.1,4.625,4.75,55],[1.2,4.75,4.875,35],[1.05,4.875,4.975,55]]){
  const a=d(-r,b,-r,r,t,r,m);if(m===55)gilt(a);
 }
 for(const i of signs)for(const j of signs){
  const x=.8375*i,z=.8375*j;
  d(x-.1375,3.25,z-.1375,x+.1375,4.625,z+.1375,35);
  gilt(d(x-.1625,3.25,z-.1625,x+.1625,3.4375,z+.1625,55));
  gilt(d(x-.1625,4.4375,z-.1625,x+.1625,4.625,z+.1625,55));
 }
 cylinder(d,0,3.25,0,.5625,1.375,18,16);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6,x=.6125*cosine(a),z=.6125*sine(a);
  d(x-.0375,3.25,z-.0375,x+.0375,4.625,z+.0375,55);
 }
 put(s,f,d,'trim',8,'Caged opal crown lantern');
 const spire=profile(y),square=(r,h)=>[-r,h,-r,r,r];
 spire.band(square(1,4.975),square(.3375,6.825),55,.025);
 spire.band(square(.3375,6.825),square(.1125,9.5125),55,.05);
 spire.band(square(.1125,9.5125),square(0,10.825),55,.13);
 const needle=spire.send(s,f,8,'roof','Gilded needle spire');
 // Gold leaf on the ferrules catches the light above the lantern.
 for(const [b,t,r] of [[6.725,6.825,.45],[6.825,6.975,.4],[7.075,7.15,.375],[8.8,8.9,.225]]){
  gilt(d(-r,b,-r,r,t,r,55));
 }
 s.add('trim',stock(gauges(d.take(),'trim'),needle.peek()),f,8,{bay:0,tag:'Gilded spire ferrules'});
 for(let j=0;j<12;j++){
  const r=.4*Math.sqrt(1-((j-5.5)/6)**2);
  cylinder(d,0,8.9375+j*.0625,0,r,.0625,55,12);
 }
 const orb=s.add('trim',stock(gauges(d.take(),'trim'),needle.peek()),f,8,{bay:0,tag:'Gilt finial orb'});
 orb.surface=.0625;orb.stock=true;orb.blend=true;
}

export function clockTower(s){
 const f=s.frame('Meridian Clock & Bell Tower');
 f.fitted=true;f.x=X;f.z=Z;
 podium(s,f);
 lobby(s,f);
 for(let l=0;l<8;l++){
  structure(s,f,l);
  if(l<7){
   staircase(s,f,l);lights(s,f,l);
   if(l===5||l===6)movement(s,f,l);
   else if(l)workshop(s,f,l);
  }
  cornice(s,f,l);
  for(let side=0;side<4;side++){
   if(l===5||l===6)clockCase(s,f,l,side);
   else{
    fins(s,f,l,side);
    if(!l)portal(s,f,side);
    else if(l<5)windows(s,f,l,side);
   }
  }
 }
 belfry(s,f);crown(s,f);
 return f;
}
