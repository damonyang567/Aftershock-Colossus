// Meridian curbside fleet. As in coach.js the nose is +X, curb side +Z.
// The four saloons use the city's door, glass, medallion and lighting dies.
// The larger bodies and the vendor cart supply their own dies to coachFit.
import {car} from './vehicle.js';
import {works,register} from './coach.js';
import {discWheel,truckFrame,cabDoor,glazing,fascia,pressShop} from './boxVan.js';
import {section,sheet,compact} from './saloon.js';
import {letters,stock} from './kit.js';
import {merge} from './runs.js';
import {azimuth,cosine,sine} from './scalar.js';

const hands=[-1,1],tau=Math.PI*2;
const flank=(d,k)=>(x,y,z,X,Y,Z,...args)=>d(x,y,k>0?z:-Z,X,Y,k>0?Z:-z,...args);
const endOn=(d,k)=>(x,y,z,X,Y,Z,...args)=>k>0?d(z,y,-X,Z,Y,-x,...args):d(-Z,y,x,-z,Y,X,...args);
const label=(d,k)=>(x,y,z,X,Y,Z,m)=>k>0?d(x,y,z,X,Y,Z,m,1.7):d(-X,y,-Z,-x,Y,-z,m,1.7);
const round=x=>Math.round(80*x)/80;
const panel=(grid,inset,m)=>sheet(grid,inset,10,typeof m==='function'?m:()=>m,null,{rolled:true});

// Extra trim is part of the original vehicle. Its registration survives a
// drive, a magnetic pickup or a cut, without occupying the patrol car slot.
function saloon(s,x,z,side,paint,name){
 const taxi=paint===31,police=paint===34;
 const d=works(x,0,z,side),finishes=s.finishes??=[];
 const slot=finishes.length<512?2048+32*(finishes.length/16):0;
 for(const k of hands){
  const p=flank(d,k);
  if(taxi){
   // Two rows of checks on the rocker, below the city's printed door seal.
   for(let i=0;i<26;i++){
    const a=-.975+.075*i,y=i%2?.35:.3875;
    p(a,y,.93125,a+.075,y+.0375,.94375,56,1.2);
   }
   p(-.975,.325,.925,.975,.35,.94375,56,2);
  }else if(police){
   // Blue belt, white knockout lettering and a stepped precinct shield.
   p(-1.025,.4875,.875,1.0125,.7,.9,33,2.3);
   p(-1.025,.7125,.875,1.0125,.7375,.9,33,1.3);
   p(-1.025,.4,.875,1.0125,.425,.9,33,1.3);
   const print=label(d,k);
   letters(print,'NYPD',k*.3625,.5125,.9,.025,34,1,.0125);
   letters(print,'911',-k*.65,.525,.9,.01875,34,1,.0125);
   for(let j=0;j<5;j++){
    const w=[.025,.0625,.0875,.0875,.075][j];
    p(-.25-w,.5125+j*.0375,.9,-.25+w,.55+j*.0375,.9125,55,1.6);
   }
   p(-.2875,.575,.9125,-.2125,.6625,.925,33,1.4);
   p(2.45,.2625,.35,2.5875,.7875,.4,29,26);
   p(2.5875,.3375,.35,2.6125,.675,.4,37,9);
   p(-.4375,1.3625,.4125,-.2125,1.4625,.525,56,5);
   d(-.45,1.475,k*.45-.225,-.225,1.5625,k*.45+.225,k<0?52:50,4)[10]=slot;
  }else{
   // Polished waist reveal, sill moulding, flush rear quarter shade.
   p(-1.0625,.75,.85,1.0375,.7625,.9,54,2.6);
   p(-1.0125,.2875,.85,1.0125,.325,.875,54,5);
   p(-1.0125,.9625,.6125,-.25,1.2125,.625,37,1.4);
   p(-1.0125,1.2125,.6125,-.25,1.2375,.65,54,3.2);
   p(-2.3375,.55,.675,-1.9,.575,.8875,54,3.8);
  }
 }
 if(police){
  for(const y of [.3875,.6625])d(2.525,y,-.35,2.575,y+.05,.35,11,28);
  d(-.45,1.45,-.6875,-.225,1.475,.6875,11,9);
  d(-.4375,1.475,-.225,-.2375,1.55,.225,56,6);
  d(-.45,1.5625,-.6625,-.225,1.575,.6625,56,3);
  d(-1.9,.925,-.025,-1.8375,.9875,.025,56,6);
  d(-1.8875,.9875,-.0125,-1.875,1.4375,.0125,11,2.1);
  // Radio partition, screen and keypad behind the windscreen.
  d(-.346,.3625,-.725,-.3125,.9,.725,56,6);
  d(-.346,.9,-.65,-.3125,1.3125,.65,47,7);
  d(.6,.4875,-.05,.775,.7375,.05,11,9);
  d(.55,.6875,-.15,.6375,.8875,.15,56,5);
  d(.5375,.725,-.125,.55,.8625,.125,33,2.4);
 }else if(!taxi){
  for(let j=-7;j<=7;j++){
   const z=j*.045,x=2.4375-.025*(z/.8)**2;
   d(x-.025,.55,z-.007,x+.0125,.6875,z+.007,54,4.6);
  }
  d(2.2,.7625,-.0125,2.225,.925,.0125,54,5.4);
  d(2.2,.8875,-.0375,2.225,.9,.0375,54,4.8);
 }else{
  d(.6875,.8375,-.1125,.7875,.975,.1125,56,5);
  d(.675,.8625,-.0875,.6875,.95,.0875,53,1.1);
  d(-.3875,.475,-.6875,-.3625,.875,.6875,56,5);
  d(-.3875,.875,-.6125,-.3625,1.35,.6125,10,5.7);
 }
 // Fit trim before Builder packs the stock. Reopening four stored cars
 // here would keep a second copy of all their pressed sheets in memory.
 car({finishes,add(kind,runs,frame,seat,opt){
  runs.push(...merge(stock(d.take(),runs)));
  return s.add(kind,runs,frame,seat,{...opt,tag:name});
 }},x,z,side,paint,taxi);
}

// writeRun sends the low ten finish bits. Above the formed-stock flag
// keep a local integrity group for coachFit, independent of wheel bundles
// (which the dent solver treats as unsprung mass). Only whole, original
// pieces get a die. Punctured pieces reveal their actual remaining runs.
const group=a=>a[10]>>>12;
function coach(s,x,y,z,side,model){
 const table=s.finishes??=[],slot=table.length/16;
 const {w,L,h,front,rear}=model,draw=works(x,y,z,side);
 const key=slot<32?2048+slot*32:0;
 if(key)table.push(x,z,...[[1,0],[0,-1],[-1,0],[0,1]][side],w,L,-L,y+h,front,rear,
  L-.3,-L+.3,y+h*.4,y+h-.1,-L+.15,L-.15);
 const fit=(a,id,tag=10)=>{
  if(a&&key)a[10]=key+tag+(id<<12);
  return a;
 };
 draw.part=(id,tag)=>(...args)=>fit(draw(...args),id,tag);
 const take=draw.take;
 draw.take=()=>{
  const raw=take();
  for(const a of raw)if(a[9]&&a[6]!==29)fit(a,a[9]);
  // Trim intersecting joints before measuring mass. Settle all three
  // axes so merging after a local hit can't unfit an untouched panel.
  let rows=stock(raw),size;
  do{size=rows.length;rows=merge(rows);}while(rows.length<size);
  return rows;
 };
 draw.park=()=>{
  const n=register(s,draw,side,model.name,true);
  if(key)n.coach={model,make:model.dies,group};
  return n;
 };
 return draw;
}

// Revolve a meridian of [radius, station, radial normal, axial normal].
// Closed paths make real bores through the rubber and the rolled beads.
function turn(q,x,y,z,k,profile,m,steps=24,vertical=false){
 const rings=profile.map(([r,h,a,b])=>{
  const row=[];
  for(let i=0;i<steps;i++){
   const t=tau*i/steps,u=cosine(t),v=sine(t);
   row.push(vertical?q.point([x+r*u,y+h,z+r*v],[a*u,b,a*v]):
    q.point([x+r*u,y+r*v,z+k*h],[a*u,a*v,k*b]));
  }
  return row;
 });
 for(let j=0;j<rings.length;j++){
  const a=rings[j],b=rings[(j+1)%rings.length];
  for(let i=0;i<steps;i++){
   const next=(i+1)%steps;
   q.face(a[i],a[next],b[next],b[i],m,10);
  }
 }
}
function disc(x,k,z,r=.446){
 const q=section(),f=r/.446;
 const lathe=(profile,m,n)=>turn(q,x,r,k*z,k,profile.map(([u,v,a,b])=>[u*f,v*f,a,b]),m,n);
 lathe([[.255,-.12,-.8,-1],[.364,-.135,.18,-1],[.421,-.123,.72,-.61],
  [.446,-.09,1,0],[.446,.09,1,0],[.421,.123,.72,.61],[.387,.135,.19,1],
  [.32,.14,0,1],[.265,.13,-.3,1],[.255,.109,-1,0]],37,32);
 lathe([[.226,-.054,-1,-.2],[.26,-.054,1,0],[.26,.118,.8,.6],[.249,.134,.18,1],
  [.233,.128,-.8,.5],[.218,.089,-.9,.23],[.105,.094,0,1],[.07,.122,.7,.47],
  [.059,.14,.3,1],[.002,.14,0,1],[.002,-.028,0,-1],[.226,-.028,0,-1]],54,32);
 for(let i=0;i<8;i++){
  const t=tau*i/8,u=cosine(t),v=sine(t);
  for(const [s,b,m] of [[.17,.033,56],[.095,.013,11]]){
   const h=s>.12?.094:.116;
   turn(q,x+s*u*f,r+s*v*f,k*z,k,[[b*f,h*f,1,0],[b*f,(h+.009)*f,.3,1],
    [.001,(h+.009)*f,0,1],[.001,h*f,0,-1]],m,8);
  }
 }
 return q;
}
function wheels(c){
 const forms=[];
 for(const x of [c.rear,c.front])for(const k of hands)forms.push(disc(x,k,c.track));
 return forms;
}
function runningGear(d,c){
 let index=0;
 for(const x of [c.rear,c.front])for(const k of hands)discWheel(d,x,k*c.track,index++);
}

// The arch is an opening in the stock as well as in the smooth skin.
// Narrow horizontal courses follow the lip to its crown. Each corner
// has its own die so a missing fender cannot consume the opposite one.
const axleHeight=.446;
function archBlank(p,x,w,b,t,r,reach,m,belt=t){
 const course=(lo,hi,a,out)=>{
  for(const k of hands){
   const edge=x+k*a,lip=x+k*out,end=x+k*reach;
   p(Math.min(edge,end),lo,w-.0875,Math.max(edge,end),hi,w,m,17);
   p(Math.min(edge,lip),lo,w,Math.max(edge,lip),hi,w+.025,37,6);
  }
 };
 if(b<axleHeight)course(b,axleHeight,r,r+.0625);
 let low=Math.max(b,axleHeight);
 for(let i=1;i<=14;i++){
  const top=round(axleHeight+r*sine(i*Math.PI/28));
  if(top<=low)continue;
  const dy=(low+top)*.5-axleHeight;
  course(low,top,Math.sqrt(Math.max(0,r*r-dy*dy)),Math.sqrt((r+.0625)**2-dy*dy));
  low=top;
 }
 p(x-reach,low,w-.0875,x+reach,belt,w,m,17);
 if(belt<t)p(x-reach,belt,w-.0875,x+reach,t,w,33,17);
 p(x-.2375,low,w,x+.2375,low+.0625,w+.025,37,6);
}
function archDie(x,k,w,b,t,r,reach,m,belt=t){
 const rows=[],limit=Math.asin(Math.max(0,b-axleHeight)/r);
 function add(a,foot){
  const co=cosine(a),si=sine(a),u=x-(r+.0625)*co;
  const y=foot?b:axleHeight+r*si;
  const row=[[0,.004],[.014,.026],[.049,.024],[.0625,0]].map(([d,z])=>
   [x-(r+d)*co,y+(foot?0:d*si),k*(w+z)]);
  const topX=u-(foot?.0375*co:0);
  if(belt<t)row.push([topX,belt,k*w]);
  row.push([topX,t,k*w]);rows.push(row);
 }
 const edge=sign=>[[b,-.01],[b+.012,0],[b+.035,0],[b+.0625,0],...(belt<t?[[belt,0]]:[]),[t,0]]
  .map(([y,z])=>[x+sign*reach,y,k*(w+z)]);
 rows.push(edge(-1));
 if(b<axleHeight)add(0,true);
 for(let j=0;j<=24;j++)add(limit+(Math.PI-2*limit)*j/24,false);
 if(b<axleHeight)add(Math.PI,true);
 rows.push(edge(1));
 return panel(rows,[0,0,-k*.0875],(i,j)=>j<3&&i&&i<rows.length-2?37:j===4?33:m);
}

// A roof is a rolled sheet with a shallow transverse crown. The sampling
// stations are shared by its physical courses and the continuous die.
function roofLine(w,h,roll){
 const half=[[0,h],[w*.54,h-.0125],[w-roll,h-.0375]];
 for(let j=1;j<=6;j++){
  const t=j*Math.PI/12;
  half.push([w-roll+roll*sine(t),h-.0375-roll*(1-cosine(t))]);
 }
 return [...half.slice(1).reverse().map(([z,y])=>[-z,y]),...half];
}
function roofStock(p,a,b,profile,m){
 for(let j=1;j<profile.length;j++){
  const [z,y]=profile[j-1],[Z,Y]=profile[j];
  p(a,Math.min(y,Y)-.0375,z,b,Math.max(y,Y),Z,m,11);
 }
}
function roofDie(a,b,profile,m){
 return panel([a,b].map(x=>profile.map(([z,y])=>[x,y,z])),[0,-.0375,0],m);
}
function header(d,a,b,base,profile){
 for(let i=1;i<profile.length;i++){
  const [z,y]=profile[i-1],[Z,Y]=profile[i];
  d(a,base,z,b,Math.min(y,Y),Z,34,12);
 }
}
function cornerStock(d,k,j,L,w,r,b,t,m){
 const p=flank(d,k);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/16,c=a+Math.PI/16;
  const x=L-r+r*cosine(a),u=L-r+(r-.0875)*cosine(c);
  p(j>0?u:-x,b,w-r+r*sine(a),j>0?x:-u,t,w-r+r*sine(c),m,16);
 }
}
function cornerDie(k,j,L,w,r,levels,colours){
 const grid=[];
 for(let i=0;i<=10;i++){
  const u=i*Math.PI/20;
  grid.push(levels.map(y=>[j*(L-r+r*cosine(u)),y,k*(w-r+r*sine(u))]));
 }
 return panel(grid,[-j*.0625,0,-k*.0625],(i,l)=>colours[l]);
}

const bus={name:'M4 NYC city bus',paint:34,w:1.25,L:5.575,h:3.0625,track:1.075,
 rear:-3.425,front:2.775,dies:busDies};
const bays=[[-5.375,-4.075],[-2.775,2.125],[3.425,5.375]];
const curbBays=[[-5.375,-4.075],[-2.775,-1.9],[-.35,2.125],[3.425,3.55],[5.1,5.375]];
const doors=[[-1.9,-.35],[3.55,5.1]];
const busRoof=[-5.375,-2.125,2.125,5.375];
const busProfile=roofLine(bus.w,bus.h,.15);
// Roll the crown down to the destination board. At the eaves these
// same sections meet the quarter-circle of the upright corner post.
function brow(j){
 const rows=[];
 for(let i=0;i<=10;i++){
  const a=i*Math.PI/20,x=j*(bus.L-.2+.2*sine(a)),c=cosine(a);
  rows.push(busProfile.map(([z,y])=>[x,2.875+(y-2.875)*c,z*(1.05+.2*c)/bus.w]));
 }
 return rows;
}
function browStock(p,j){
 const rows=brow(j);
 for(let i=1;i<rows.length;i++)for(let l=1;l<busProfile.length;l++){
  const a=rows[i-1][l-1],b=rows[i-1][l],c=rows[i][l-1],v=rows[i][l];
  const x=a[0]-j*.025;
  p(Math.min(x,c[0]),Math.min(c[1],v[1])-.025,Math.min(a[2],c[2]),
   Math.max(x,c[0]),Math.max(a[1],b[1]),Math.max(b[2],v[2]),34,12);
 }
}
const edgeY=[.25,.375,1.0125,1.0625,1.325,2.6375,2.875];
const edgeM=[37,34,33,33,56,34];
const swage=[[.25,1.2125],[.275,1.2375],[.35,1.25],[.375,1.25],[.4625,1.25],
 [.475,1.256],[.5,1.25],[.825,1.25],[1.0125,1.25],[1.025,1.25],[1.0625,1.25]];
function busDies(c){
 const forms=wheels(c);
 for(const x of [c.rear,c.front])for(const k of hands)forms.push(archDie(x,k,c.w,.25,1.0625,.5,.65,34,1.0125));
 for(let i=0;i<3;i++)forms.push(roofDie(busRoof[i],busRoof[i+1],busProfile,34));
 for(const j of hands)for(const k of hands)forms.push(cornerDie(k,j,c.L,c.w,.2,edgeY,edgeM));
 for(const k of hands)for(const [a,b] of k<0?bays:curbBays){
  forms.push(panel([a,b].map(x=>swage.map(([y,z])=>[x,y,k*z])),[0,0,-k*.0875],
   (i,j)=>j<3?37:j>=8?33:34));
 }
 for(const j of hands){
  const stations=[-1.2375,-1.2125,-1.15,-1.05,-.8125,0,.8125,1.05,1.15,1.2125,1.2375];
  const rows=stations.map(z=>{
   const arc=.205*Math.max(0,(Math.abs(z)-1.0125)/.225)**2;
   return [[.25,.015],[.275,.092],[.3375,.128],[.4625,.128],[.5,.086],[.5125,.025]]
    .map(([y,lip])=>[j*(c.L+lip-arc),y,z]);
  });
  forms.push(panel(rows,[-j*.11,0,0],(i,l)=>l===2?56:37));
 }
 for(const j of hands)forms.push(panel(brow(j),[-j*.025,-.025,0],34));
 return forms.map(compact);
}
function busChassis(d,c){
 runningGear(d,c);
 // Low boarding floor between real wheel wells. Axles drop below the
 // aisle, with spinner shafts outboard of each portal box.
 d(-5.45,.2625,-.8125,5.45,.3375,.8125,11,138);
 d(-5.45,.3375,-.8125,5.45,.35,.8125,37,9);
 for(const k of hands){
  const p=flank(d,k);
  p(-5.45,.1375,.5125,5.45,.2625,.675,11,397);
  for(const [a,b] of bays){
   p(a,.2625,.8125,b,.3375,1.175,11,49);
   p(a,.3375,.8125,b,.35,1.175,37,9);
  }
  for(const x of [c.rear,c.front]){
   p(x-.65,.2625,.8125,x+.65,.9625,.85,11,23);
   p(x-.65,.9375,.85,x+.65,.9875,1.1625,37,11);
   p(x-.15,.15,.625,x+.15,.525,.8125,29,343);
   p(x-.1,.1625,0,x+.1,.2625,.55,11,162);
   for(const u of [x-.65,x+.6])p(u,.2625,.85,u+.05,.9625,1.1625,11,24);
  }
 }
 for(const x of [-5.375,-2.725,-.125,2.0125,5.225])d(x,.15,-1.1125,x+.1,.2625,1.1125,11,117);
 // Rear engine, heat exchangers, fuel, fire bulkhead and inspection deck.
 d(-5.35,.35,-1.15,-4.35,1.1875,1.15,29,610);
 d(-5.35,1.1875,-1.15,-4.325,1.2875,1.15,11,44);
 d(-4.35,.35,-1.15,-4.3,1.1875,1.15,36,22);
 d(-2.48,.125,-.4875,-1.075,.2625,.4875,17,96);
}
function busWindows(d,a,b,k){
 const p=flank(d,k);
 p(a,1.0625,1.1625,b,1.325,1.25,33,21);
 p(a,1.325,1.175,b,1.4,1.25,56,11);
 p(a,2.5625,1.175,b,2.6375,1.25,56,11);
 const count=Math.max(1,Math.round((b-a)/1.38));
 for(let i=0;i<count;i++){
  const l=a+(b-a)*i/count,u=a+(b-a)*(i+1)/count;
  if(u-l<.4){p(l,1.4,1.15,u,2.5625,1.25,56,26);continue;}
  p(l,1.4,1.15,l+.0625,2.5625,1.25,56,22);
  p(u-.05,1.4,1.15,u,2.5625,1.25,56,22);
  p(l+.0625,1.4,1.2125,u-.05,2.25,1.2375,47,13);
  p(l+.0625,2.25,1.175,u-.05,2.3,1.25,56,9);
  p(l+.0625,2.3,1.2125,u-.05,2.5625,1.2375,47,13);
  for(const x of [l+.0625,u-.0875]){
   p(x,1.4,1.2375,x+.0375,1.45,1.25,56,5);
   p(x,2.5125,1.2375,x+.0375,2.5625,1.25,56,5);
  }
 }
}
function doorsOpen(d,a,b){
 // Fold the leaves against the jambs, with a level, yellow-edged bridge
 // to the 150 mm sidewalk. Keep 1.35 m between the inside door seals.
 d(a,.2875,1.175,b,.35,1.5375,11,36);
 d(a,.35,1.4625,b,.3625,1.5375,23,3.1);
 d(a,2.5625,1.025,b,2.6375,1.25,56,15);
 for(const x of [a,b-.1]){
  d(x,.35,.8625,x+.1,2.5625,.9375,56,14);
  d(x,.35,1.1625,x+.1,2.5625,1.25,56,14);
  for(const [y,Y] of [[.35,.5],[1.2625,1.35],[2.4625,2.5625]])d(x,y,.9375,x+.1,Y,1.1625,56,11);
  for(const [y,Y] of [[.5,1.2625],[1.35,2.4625]])d(x+.0375,y,.9375,x+.0625,Y,1.1625,47,11);
  d(x+.025,.35,.8,x+.0625,2.5625,.8625,23,5.5);
 }
}
function busSides(d,c){
 let id=5;
 for(const x of [c.rear,c.front])for(const k of hands)archBlank(flank(d.part(id++),k),x,c.w,.25,1.0625,.5,.65,34,1.0125);
 for(let i=0;i<3;i++)roofStock(d.part(id++,4),busRoof[i],busRoof[i+1],busProfile,34);
 for(const j of hands)for(const k of hands){
  const p=d.part(id++);
  for(let l=0;l<edgeM.length;l++)cornerStock(p,k,j,c.L,c.w,.2,edgeY[l],edgeY[l+1],edgeM[l]);
 }
 for(const k of hands){
  const side=flank(d,k);
  for(const [a,b] of k<0?bays:curbBays){
   const p=flank(d.part(id++),k);
   p(a,.25,1.15,b,.375,1.2375,37,9);
   p(a,.375,1.1625,b,1.0125,1.25,34,22);
   p(a,1.0125,1.1625,b,1.0625,1.25,33,19);
   for(const x of [a+.0125,b-.025])side(x,.3875,1.25,x+.0125,.8375,1.2625,36,3);
  }
  for(const [a,b] of k<0?[[-5.375,5.375]]:[[-5.375,-1.9],[-.35,3.55],[5.1,5.375]])busWindows(d,a,b,k);
  side(-5.375,2.6375,1.15,5.375,2.875,1.25,34,17);
  side(-5.375,2.6625,1.25,5.375,2.7,1.2625,33,4.8);
  for(const x of [-5.1625,-2.55,1.875,5.15]){
   side(x,1.1125,1.25,x+.1625,1.1875,1.275,56,3.5);
   side(x+.025,1.125,1.275,x+.1375,1.175,1.2875,x< -4?52:23,3);
  }
  letters(label(d,k),'NYC BUS',k*.8,1.1125,1.25,.025,34,1,.0125);
  letters(label(d,k),'4726',-k*4.725,2.725,1.25,.01875,33,1,.0125);
  for(let j=0;j<6;j++)side(-5.2375,.425+j*.0625,1.25,-4.2625,.4625+j*.0625,1.275,11,8);
  for(const x of [-5.275,5.125])side(x,2.7625,1.25,x+.15,2.8375,1.275,x<0?52:23,4);
 }
 for(const [a,b] of doors)doorsOpen(d,a,b);
 for(const j of hands){
  const paint=endOn(d.part(id++),j);
  for(const k of hands){
   for(const [a,b,lip] of [[0,1.05,.125],[1.05,1.15,.1],[1.15,1.2125,.0375],[1.2125,1.2375,-.0375]]){
    paint(k<0?-b:a,.25,c.L+lip-.1625,k<0?-a:b,.5125,c.L+lip,37,24);
   }
  }
 }
 for(const j of hands)browStock(d.part(id++),j);
}
function busEnds(d,c){
 for(const j of hands){
  const p=endOn(d,j);
  p(-1.0625,.25,5.35,1.0625,.5125,5.5125,11,83);
  p(-1.0625,.5125,5.45,1.0625,.85,c.L,34,24);
  p(-1.0625,.85,5.45,1.0625,1.0625,c.L,33,19);
  p(-1.075,2.5625,5.375,1.075,2.875,c.L,56,19);
  for(const z of [-.95,-.1375,0,.1375,.95])p(z-.05,2.9125,5.5125,z+.05,2.9625,5.5875,j>0?23:52,4);
  p(-.2125,.3125,5.7,.2125,.4625,5.725,23,3);
  letters(p,'4726',0,.3375,5.725,.0125,56,1,.0125);
  letters(p,j>0?'M4 HARBOR':'M4',0,2.6,c.L,.033,31,1,.0125);
  for(const k of hands){
   const lamp=.7875*k;
   p(lamp-.2125,.5625,c.L,lamp+.2125,.8,5.6125,56,7);
   for(const z of [lamp-.0875,lamp+.0875]){
    p(z-.075,.6,5.6125,z+.075,.7625,5.625,54,5);
    p(z-.0625,.625,5.625,z+.0625,.7375,5.6375,j>0?50:52,3);
   }
   p(lamp-.1375,.85,c.L,lamp+.1375,.9125,5.6125,23,4);
  }
 }
 // A split, raked windshield. Each chord is real laminate. Metal posts
 // take the impact outside the lights, and the wiper blades are separate.
 for(let i=0;i<12;i++){
  const x=c.L-i*.0125,b=1.0625+i*.125;
  for(const k of hands){
   const p=flank(d,k);
   p(x-.0375,b,.025,x,b+.125,1.025,47,12.2);
   p(x-.0875,b,1.025,c.L,b+.125,1.075,56,15);
   // The blade follows the rake, outside the glass. Its physical
   // courses meet both their neighbours and the rubber underneath.
   if(i<7)for(let r=0;r<5;r++){
    const a=i*5+r,z=.2+.019*a;
    p(x,b+r*.025,z,x+.025,b+(r+1)*.025,z+.0375,37,3.5);
   }
  }
  d(x-.0625,b,-.025,x+.0125,b+.125,.025,56,18);
 }
 for(const k of hands){
  const p=flank(d,k);
  p(5.55,1.025,.1625,5.6125,1.1,.2625,56,7);
  p(5.125,2.425,1.225,5.225,2.475,1.4875,11,17);
  p(5.15,2.175,1.45,5.2,2.475,1.4875,11,12);
  p(5.0875,1.9375,1.375,5.1875,2.325,1.5625,56,7);
  p(5.075,1.975,1.4,5.0875,2.3,1.5375,54,5);
  p(-5.575,1.0625,.8625,-5.4,2.5625,1.075,34,21);
  for(const [y,m] of [[1.175,52],[1.4,23],[1.625,52],[1.85,34]]){
   p(-5.6,y,.8875,-5.575,y+.175,1.05,56,5);
   p(-5.6125,y+.025,.9,-5.6,y+.15,1.025,m,4);
  }
 }
 d(-5.55,1.0625,-.8625,-5.35,2.5625,.8625,11,29);
 for(let i=0;i<14;i++){
  const y=1.1375+i*.1;
  d(-5.5875,y,-.825,-5.55,y+.05,.825,36,8);
 }
 d(-5.6,1.125,-.025,-5.55,2.5,.025,54,9);
 // Compressor pack, recessed condenser channels and two roof hatches.
 d(-4.95,3,-.9,-2.25,3.2125,.9,36,34);
 d(-4.875,3.2125,-.825,-2.325,3.2875,.825,34,13);
 for(const k of hands){
  const p=flank(d,k);
  p(-4.7,3.2875,.0875,-2.5,3.3,.7125,56,5);
  for(let j=0;j<15;j++)p(-4.6625+.145*j,3.3,.0875,-4.625+.145*j,3.325,.7125,54,7);
 }
 for(const x of [-.75,2.85]){
  d(x-.5,3.025,-.5,x+.5,3.1125,.5,56,12);
  d(x-.4625,3.1125,-.4625,x+.4625,3.1625,.4625,34,9);
 }
}
function busInterior(d){
 for(const k of hands){
  const p=flank(d,k);
  // Side-facing shells keep the middle of the low floor clear. Raised
  // pairs above the axles fasten to the tubs, not to the side glazing.
  for(const x of [-3.7,-3.125,-2.4625,-.025,.55,1.125,1.7,2.5,3.075]){
   const high=x< -2.9||x>2,base=high?.9875:.35,y=high?1.0125:.7625;
   p(x-.175,base,.8,x+.175,y,.9875,11,21);
   p(x-.25,y,.65,x+.25,y+.0875,1.1125,33,13);
   p(x-.2375,y+.0875,.675,x+.2375,y+.1125,1.025,46,4);
   p(x-.25,y+.0875,1.025,x+.25,y+.5,1.1125,33,9);
   p(x-.2125,y+.1375,1.0125,x+.2125,y+.4375,1.025,46,3);
   p(x-.1875,y+.5,1.05,x+.1875,y+.55,1.1,54,7);
  }
  for(const [a,b] of k>0?[[-4.25,-2.1125],[-.4125,3.525]]:[[-4.25,3.525]])
   p(a,2.4125,.6125,b,2.45,.65,23,5);
  for(const x of [-4.1875,-2.125,-.4,2.0375,3.475]){
   p(x-.01875,.35,.6125,x+.01875,2.975,.65,23,7);
  }
  for(let j=0;j<11;j++){
   const x=-3.85+.675*j;
   if(k>0&&x> -2.2&&x< -.325)continue;
   for(const u of [x-.075,x+.05])p(u,2.2125,.6125,u+.025,2.4125,.6375,37,2.4);
   p(x-.075,2.1875,.6125,x+.075,2.2125,.6375,23,3.2);
  }
  for(const x of [-4,-1.5,1])p(x,2.925,.7125,x+2.3,3.0375,.8375,50,4.5);
 }
 // Driving position, instrument binnacle and contactless fare reader.
 d(3.775,.35,-1.05,4.25,.8,-.6375,11,24);
 d(3.65,.8,-1.1,4.275,.95,-.6125,37,19);
 d(3.6,.95,-1.1,3.75,1.6,-.6125,37,15);
 d(4.975,.35,-1.1,5.45,1.075,-.15,56,21);
 d(5,1.075,-1.025,5.375,1.2,-.3125,37,9);
 d(4.65,.6125,-.825,5.025,1.0875,-.75,11,20);
 for(let i=0;i<20;i++){
  const t=i*tau/20,x=4.7+.17*cosine(t),y=1.1125+(x-4.7)*.6,z=-.8625+.2*sine(t);
  d(x-.035,y-.031,z-.035,x+.035,y+.031,z+.035,37,6);
 }
 d(4.65,1.0625,-.975,4.725,1.125,-.6625,56,8);
 d(5.0625,.35,.225,5.3,1.2125,.5125,11,32);
 d(5,1.2125,.1875,5.35,1.35,.55,56,11);
 d(5.0375,1.35,.225,5.25,1.3625,.5125,62,3);
}
function transit(s){
 const d=coach(s,70,0,15.9875,3,bus);
 busChassis(d,bus);busSides(d,bus);busEnds(d,bus);busInterior(d);
 d.park();
}

// A short cab-over on the parcel chassis, with a higher refrigerated
// floor to clear the rear tread. The roller door has individual slats.
const van={name:'Harbor Express delivery truck',paint:34,w:1.1125,L:3.25,h:3.375,
 track:.884,rear:-1.994,front:1.989,dies:vanDies};
const cabProfile=roofLine(.9875,2.4625,.125);
const boxProfile=roofLine(van.w,van.h,.0875);
function vanDies(c){
 const forms=wheels(c);
 forms.push(roofDie(1.0875,2.775,cabProfile,34));
 for(const k of hands)forms.push(archDie(c.front,k,1.0375,.6375,1.475,.525,.89,34));
 for(const k of hands)forms.push(archDie(c.rear,k,1.075,.375,1.0125,.4875,.6125,36));
 for(const j of hands)for(const k of hands){
  forms.push(cornerDie(k,j,j<0?3.25:1.0125,c.w,.1125,[.975,1.1125,3.1625,3.25],[54,34,54]));
 }
 forms.push(roofDie(-3.1875,.95,boxProfile,34));
 return forms.map(compact);
}
function delivery(s){
 const x=-70,z=45.75,side=1,d=coach(s,x,0,z,side,van);
 runningGear(d,van);truckFrame(d,x,z,side);
 // Keep the standard mirrors, glazing channels, lamp buckets and grille.
 // The white door blank below the drop glass is rolled around our arch.
 const white=(a,b,l,A,B,L,m,g)=>d(a,b,l,A,B,L,m===35?34:m,g);
 const pane=pressShop(white,x,z,side);
 glazing(d,pane);pane.finish();fascia(white);
 roofStock(d.part(5,4),1.0875,2.775,cabProfile,34);
 header(d,1.0875,1.175,2.325,cabProfile);
 header(d,2.7,2.775,2.3,cabProfile);
 d(1.0875,.8875,-.9625,1.175,2.325,.9625,34,22);
 d(1.125,.9,-.95,2.9,1.0125,.95,11,55);
 d(2.5625,1.0125,-.8875,2.9,1.5125,.8875,37,28);
 d(2.05,.4875,-.425,2.7625,.9,.425,29,630);
 d(1.7375,1.0125,-.15,2.2125,1.2875,.15,56,29);
 d(2.35,1.3625,-.5125,2.65,1.475,-.4,11,17);
 d(2.3125,1.45,-.625,2.3875,1.5375,-.325,37,8);
 d(2.75,2.275,-.875,2.8,2.3375,.875,56,11);
 d(2.625,2.3,-.9125,2.775,2.425,.9125,34,14);
 for(const u of [-.8,-.1625,0,.1625,.8])d(2.775,2.3125,u-.05,2.8125,2.375,u+.05,23,5);
 let id=6;
 for(const k of hands){
  cabDoor((a,b,l,A,B,L,m,g)=>{
   if(m===35&&B<=1.475||m===37&&b>=.644&&B<=1.013)return;
   return white(a,b,l,A,B,L,m,g);
  },k,side);
  archBlank(flank(d.part(id++),k),van.front,1.0375,.6375,1.475,.525,.89,34);
  const p=flank(d,k);
  p(1.3375,1.0125,.225,1.9,1.175,.675,11,24);
  p(1.325,1.175,.2,1.975,1.3125,.7125,46,16);
  p(1.3,1.3125,.2125,1.4625,1.8875,.7125,46,19);
  p(1.3125,1.8875,.3125,1.4375,2.0625,.6125,37,11);
  p(1.175,.5125,.775,1.5125,.65,1.05,54,22);
  p(1.175,.6625,.675,1.3375,1.0125,.95,11,76);
  p(1.1,1.025,1.0375,2.8625,1.1125,1.05,33,4);
  p(1.1,1.1125,1.0375,2.8625,1.1375,1.05,31,4);
  p(1.1625,1.4625,.925,2.8625,1.5125,.9875,34,12);
  p(1.175,2.275,.875,2.75,2.3375,.9875,34,11);
  p(van.rear-.6,.7,.6375,van.rear+.6,.95,.7375,11,29);
  p(-3.1,.525,.7,-2.6625,.975,.775,11,28);
  p(-1.3125,.4375,.725,.8,.55,.8,36,23);
  p(-1.0875,.3625,.65,-.125,.7375,.7,36,14);
  for(const a of [-.95,-.2875])p(a,.35,.7,a+.05,.775,.7125,11,14);
  for(const u of [-1.2875,.675])p(u,.55,.725,u+.075,.975,.8,11,28);
 }
 for(const k of hands)archBlank(flank(d.part(id++),k),van.rear,1.075,.375,1.0125,.4875,.6125,36);
 for(const j of hands)for(const k of hands){
  const p=d.part(id++);
  for(const [y,t,m] of [[.975,1.1125,54],[1.1125,3.1625,34],[3.1625,3.25,54]])
   cornerStock(p,k,j,j<0?3.25:1.0125,van.w,.1125,y,t,m);
 }
 roofStock(d.part(14),-3.1875,.95,boxProfile,34);
 header(d,-3.1875,-3.125,3.2375,boxProfile);
 header(d,.8875,.95,3.2375,boxProfile);
 d(-3.2,.775,-.7375,1.0125,.95,.7375,11,62);
 d(-3.1875,.95,-1.05,.9375,1.0125,1.05,11,35);
 d(-3.1875,1.0125,-1.0375,.9375,1.0625,1.0375,8,25);
 d(.95,1.0125,-1.025,1.0125,3.2625,1.025,34,19);
 // Front-mounted refrigeration unit above the cab.
 d(1.0125,2.625,-.7375,1.375,3.1125,.7375,34,36);
 d(1.375,2.675,-.675,1.3875,3.0625,.675,56,6);
 for(let i=0;i<6;i++)d(1.3875,2.7+.0625*i,-.625,1.4125,2.725+.0625*i,.625,54,5);
 d(-1.075,.3875,-.675,-.15,.7625,-.3125,17,136);
 for(const k of hands){
  const p=flank(d,k);
  p(-3.1375,.975,1.0125,.9,3.25,1.1125,34,16);
  for(const y of [1.025,3.1625])p(-3.15,y,1.1125,.9125,y+.075,1.1375,54,8);
  for(const y of [1.2125,2.85])p(-3.1375,y,1.1125,.9,y+.0375,1.125,31,2);
  p(-3.1375,1.25,1.1125,.9,1.4375,1.125,33,2);
  for(let j=0;j<12;j++){
   const a=-3.075+.35*j;
   for(const [b,t] of [[1.45,1.7625],[2.7125,2.85],[2.9,3.1625]])p(a,b,1.1125,a+.025,t,1.125,36,3.8);
   if(!(j%2))p(a,1.05,1.1375,a+.1375,1.0875,1.15,j?23:52,3);
  }
  // The lettering is bonded to the cargo wall. Both sides read forwards.
  const print=label(d,k);
  letters(print,'HARBOR',-k*1.1125,2.1375,1.1125,.075,33,1,.0125);
  letters(print,'EXPRESS',-k*1.1125,1.8125,1.1125,.03125,56,3,.0125);
  p(-3.2625,1.0125,.9125,-3.15,3.25,1.025,54,13);
  p(-3.275,.65,.6875,-3.125,1.025,.9625,11,48);
  p(-3.3,.7,.7125,-3.275,.875,.825,52,5);
  p(-3.3,.7,.825,-3.275,.875,.9375,23,5);
  p(-3.15,.3625,.6375,-3.05,.775,.7375,11,59);
  p(-2.6625,.2375,.75,-2.625,.9625,1.05,37,9);
  p(-2.675,.275,.775,-2.6625,.3125,1.025,54,6);
 }
 d(-3.3625,.325,-1.075,-3.075,.425,1.075,11,74);
 d(-3.375,.3625,-.975,-3.3625,.4,.975,54,5);
 d(-3.2375,.875,-1.025,-3.1125,1.0125,1.025,36,31);
 for(let j=0;j<15;j++){
  const y=1.0125+j*.15;
  d(-3.2375,y,-.9125,-3.1875,y+.1375,.9125,34,11);
  d(-3.225,y+.1375,-.9125,-3.1875,y+.15,.9125,36,7);
 }
 // Recessed latch, edge straps, rear reflectors and cargo serial.
 for(const k of hands){
  const p=flank(d,k);
  for(const y of [1.375,2.125,2.875]){
   p(-3.2625,y,.7125,-3.2375,y+.05,.925,54,6);
   p(-3.275,y-.025,.875,-3.25,y+.075,.9125,11,12);
  }
  p(-3.275,3.05,.925,-3.2625,3.1625,1.0125,52,5);
  for(let i=0;i<5;i++)p(-3.2625,.925,.1+i*.1625,-3.2375,.975,.2625+i*.1625,i%2?34:32,2.5);
 }
 d(-3.2625,.7,-.2375,-3.2125,.925,.2375,11,14);
 d(-3.275,.725,-.2125,-3.2625,.875,.2125,23,3);
 letters(endOn(d,-1),'HX72',0,.75,3.275,.0125,56,1,.0125);
 d(-3.275,1.0875,-.2875,-3.2375,1.15,.2875,11,16);
 d(-3.2875,1.0625,-.0625,-3.275,1.2,.0625,54,9);
 // Timber pallet and taped cartons inside the hollow box.
 for(const u of [-1.15,-.325,.525])d(u,1.0625,-.7875,u+.125,1.1875,.7875,8);
 d(-1.2125,1.1875,-.825,.675,1.225,.825,9);
 for(let j=0;j<3;j++)for(const k of hands){
  const u=-1.15+j*.6,v=k*.3875,h=1.6875+.0875*((j+k+1)%3);
  d(u,1.225,v-.35,u+.5625,h,v+.35,63,21);
  d(u+.25,h,v-.35,u+.3125,h+.0125,v+.35,57,1.3);
 }
 d.park();
}

// The cart rides on a single spoked axle and rests on two rubber shoes.
// Its fabric gores, rolled fenders, counter and spun lids tear separately.
const cart={name:'Hot-dog pushcart',paint:54,w:1.15,L:1.15,h:2.7,front:.575,rear:-.3625,dies:cartDies};
const ribs=12,radius=1.15,peak=2.675;
const cloth=(r,t)=>peak-.175*r-.2375*r*r-.035*r*sine(Math.PI*t);
const scallop=t=>2.2-.0875*sine(Math.PI*t);
function gore(i){
 const q=section(),m=i%2?39:38,rows=[];
 // Tension from pole to tip, and a little sag between each pair of
 // seams. Carry the folded edge into a two-sided scalloped valance.
 for(let j=0;j<=8;j++){
  const u=j/8,a=(i+u)*tau/ribs,x=cosine(a),z=sine(a),row=[];
  const slope=.035*Math.PI*cosine(Math.PI*u)*ribs/(tau*radius);
  for(const r of [.015,.17,.38,.6,.8,.935,1]){
   const g=(.175+.475*r+.035*sine(Math.PI*u))/radius;
   const y=cloth(r,u),n=[g*x-slope*z,1,g*z+slope*x];
   row.push([q.point([radius*r*x,y,radius*r*z],n),
    q.point([radius*r*x,y-.017,radius*r*z],n.map(v=>-v))]);
  }
  for(const y of [cloth(1,u),scallop(u)]){
   row.push([q.point([radius*x,y,radius*z],[x,0,z]),q.point([(radius-.02)*x,y,(radius-.02)*z],[-x,0,-z])]);
  }
  rows.push(row);
 }
 for(let j=0;j<8;j++){
  const a=rows[j],b=rows[j+1];
  for(let l=0;l<8;l++)for(const h of [0,1]){
   if(l===6&&!h)continue;
   q.face(a[l][h],b[l][h],b[l+1][h],a[l+1][h],m,10);
  }
  for(const l of [0,8])q.face(a[l][0],b[l][0],b[l][1],a[l][1],m,10);
 }
 return q;
}
function umbrella(d){
 // Run-length encode the same radial field into a thin physical skin.
 // Extra gauge at a steep course maintains contact along the seam.
 const pitch=.0375,n=Math.ceil(radius/pitch);
 const gores=Array.from({length:ribs},(_,i)=>d.part(5+i));
 for(let j=-n;j<n;j++){
  const z=(j+.5)*pitch;
  let start,last,low,high;
  for(let i=-n;i<=n;i++){
   const x=(i+.5)*pitch,r=Math.sqrt(x*x+z*z)/radius;
   const a=azimuth(z,x)*ribs/tau+ribs,index=r<1?Math.floor(a)%ribs:-1;
   const t=a-Math.floor(a),y=round(cloth(r,t)),b=r>.96?round(scallop(t)):y-.0375;
   if(index===last&&b===low&&y===high)continue;
   if(last>=0)gores[last](start,low,j*pitch,i*pitch,high,(j+1)*pitch,last%2?39:38,.47);
   start=i*pitch;last=index;low=b;high=y;
  }
 }
 d.part(22)(-.025,.9625,-.025,.025,2.7,.025,54,6);
 d(-.0625,2.575,-.0625,.0625,2.65,.0625,55,4);
 d(-.0375,2.675,-.0375,.0375,2.725,.0375,55,4);
}
function cartWheel(k){
 const q=section(),x=cart.rear,z=k*.425;
 turn(q,x,.25,z,k,[[.202,-.025,-1,-.4],[.231,-.034,.34,-1],[.249,-.02,.88,-.37],
  [.25,.013,1,.21],[.244,.026,.63,.84],[.228,.035,.13,1],[.202,.031,-1,.27]],37,32);
 turn(q,x,.25,z,k,[[.185,-.022,-1,-.3],[.208,-.022,1,-.3],[.208,.027,.64,.8],
  [.195,.03,0,1],[.185,.022,-1,.3]],54,32);
 turn(q,x,.25,z,k,[[.001,-.05,0,-1],[.048,-.04,1,-.4],[.048,.038,1,.2],
  [.037,.057,.41,1],[.001,.057,0,1]],54,16);
 for(let i=0;i<12;i++){
  const a=i*tau/12,u=cosine(a),v=sine(a);
  const bars=[.0375,.195].map(r=>[-1,1].map(side=>
   [x+r*u-side*.0075*v,.25+r*v+side*.0075*u,z+k*.01]));
  const spoke=panel(bars,[0,0,-k*.0125],54),base=q.points.length;
  q.points.push(...spoke.points);
  for(const [a,b,c,e,m,t] of spoke.quads)q.quads.push([a+base,b+base,c+base,e+base,m,t]);
 }
 return q;
}
function fender(k){
 const rows=[];
 for(let i=0;i<=24;i++){
  const a=i*Math.PI/24;
  rows.push([[.272,.35],[.286,.37],[.288,.457],[.28,.4875],[.263,.498]].map(([r,z])=>
   [cart.rear+r*cosine(a),.25+r*sine(a),k*z]));
 }
 // A sideways inset would slide off the arc at its feet. Build the
 // concentric inner surface and both returns directly in the wheel plane.
 const q=section(),rings=rows.map((row,i)=>{
  const t=i*Math.PI/24,u=cosine(t),v=sine(t);
  return row.map(([x,y,z],j)=>{
   const a=[.35,.92,1,.8,.25][j],b=[-.94,-.39,0,.6,.97][j];
   return [q.point([x,y,z],[a*u,a*v,b*k]),q.point([x-.018*u,y-.018*v,z],[-a*u,-a*v,-b*k])];
  });
 });
 for(let i=0;i<24;i++){
  const a=rings[i],b=rings[i+1];
  for(let j=0;j<4;j++)for(const h of [0,1])q.face(a[j][h],b[j][h],b[j+1][h],a[j+1][h],54,10);
  for(const j of [0,4])q.face(a[j][0],b[j][0],b[j][1],a[j][1],54,10);
 }
 return q;
}
function underCart(d){
 const x=cart.rear;
 d(x-.025,.225,-.4625,x+.025,.275,.4625,11,15);
 for(const k of hands){
  const p=flank(d,k);
  p(x-.0875,.2,.2125,x+.0875,.35,.3375,11,18);
  p(.475,.0125,.2125,.525,.3625,.2625,54,8);
  p(.45,0,.1875,.55,.05,.2875,37,5);
  p(-.675,.2875,.225,.6125,.35,.2875,11,24);
  d.bundle(k<0?1:2);
  // Hollow wheel. A hit can pass through the spaces between spokes.
  for(let j=0;j<40;j++){
   const y=(j+.5)/80-.25,span=r=>Math.sqrt(Math.max(0,r*r-y*y));
   const w=span(.25),r=span(.206),h=span(.1875);
   for(const a of hands){
    const band=(u,v,l,b,m)=>{if(u>v+.003)p(x+(a<0?-u:v),j/80,l,x+(a<0?-v:u),(j+1)/80,b,m,12);};
    band(w,r,.3875,.4625,37);band(r,h,.4,.45,54);
   }
  }
  for(let j=0;j<12;j++){
   const t=j*tau/12;
   for(let v=3;v<15;v++){
    const r=(v+.5)/80,u=x+r*cosine(t),y=.25+r*sine(t);
    p(u-.0125,y-.0125,.425,u+.0125,y+.0125,.4375,54,2.3);
   }
  }
  p(x-.05,.2,.375,x+.05,.3,.475,54,16);
  d.bundle(0);
  const wing=flank(d.part(k<0?3:4),k);
  for(let j=0;j<23;j++){
   const h=j/80,y=.25+h,span=r=>Math.sqrt(Math.max(0,r*r-h*h));
   const a=span(.2875),b=span(.2625);
   for(const sign of hands)wing(x+(sign<0?-a:b),y,.35,x+(sign<0?-b:a),y+.0125,.5,54,4.2);
  }
 }
}
function counter(){
 const q=section(),rings=[];
 // Rolled stainless drip edge around a flat work surface.
 for(const [h,r,n] of [[.9,.05,-1],[.91,.0625,-.2],[.956,.0625,.12],[.975,.045,1]]){
  const row=[];
  for(let j=0;j<4;j++)for(let l=0;l<=4;l++){
   const t=(j+l/4)*Math.PI/2,u=cosine(t),v=sine(t);
   row.push(q.point([(j===0||j===3?.675:-.675)+r*u,h,(j<2?.3375:-.3375)+r*v],[u,n,v]));
  }
  rings.push(row);
 }
 for(let i=0;i<20;i++){
  const j=(i+1)%20;
  for(let a=0;a<3;a++){
   const p=rings[a],r=rings[a+1];q.face(p[i],p[j],r[j],r[i],54,10);
  }
 }
 for(const j of [0,3]){
  const cap=rings[j].map(id=>q.point(q.points[id],[0,j?1:-1,0]));
  for(let i=1;i<18;i+=2)q.face(cap[0],cap[i],cap[i+1],cap[i+2],54,10);
 }
 return q;
}
const pots=[[-.525,-.15],[-.2375,-.15]];
const sauces=[[.1625,-.2375,32],[.2875,-.2375,31]];
const lid=[[.003,.975,0,-1],[.1375,.975,1,-.5],[.1375,1.0125,.9,.4],[.1175,1.038,.48,.83],
 [.072,1.054,.22,.96],[.019,1.0625,.12,1],[.003,1.0625,0,1]];
const bottle=[[.001,.975,0,-1],[.045,.975,.7,-.7],[.05,.985,1,0],[.05,1.15,1,0],
 [.046,1.177,.75,.68],[.019,1.209,.32,.94],[.013,1.25,1,0],[.005,1.275,.5,.85],[.001,1.275,0,1]];
function cartDies(){
 const forms=[cartWheel(-1),cartWheel(1),fender(-1),fender(1)];
 for(let i=0;i<ribs;i++)forms.push(gore(i));
 forms.push(counter());
 for(const [x,z,m] of [...pots,...sauces]){
  const q=section();turn(q,x,0,z,1,m?bottle:lid,m||54,m?12:24,true);
  forms.push(q);
 }
 const mast=section();
 turn(mast,0,0,0,1,[[.001,.975,0,-1],[.023,.975,1,0],[.023,2.7,1,0],[.001,2.7,0,1]],54,12,true);
 forms.push(mast);
 return forms.map(compact);
}
function vendor(s){
 // Library corner, on the flat inboard paving south of the return fan.
 const d=coach(s,67.025,.15,38.625,3,cart);
 underCart(d);
 d(-.6875,.35,-.35,.6875,.4,.35,11,16);
 d(-.6875,.4,-.35,.6875,.9,-.3125,36,6);
 for(const k of hands){
  const p=flank(d,k);
  p(-.7375,.775,.2375,-.675,.9,.3,11,9);
  p(-1.0125,.8125,.25,-.7375,.8625,.3,54,5);
  p(.6875,.8,.2375,.875,.85,.2875,54,6);
  p(-.6875,.875,.3125,.6875,.9125,.35,54,6);
  d(k*.6625-.025,.4,-.3125,k*.6625+.025,.9,.35,54,9);
 }
 d(-1.0625,.8125,-.3,-1.0125,.8625,.3,37,5);
 d(.8375,.7625,-.3125,.9,.9,.3125,54,6);
 d(-.6375,.4,.3125,.6375,.6125,.35,54,8);
 d(-.65,.5625,.3125,.65,.9,.3625,32,7);
 d(-.6125,.5875,.3625,.6125,.875,.375,31,3);
 letters(d,'HOT DOGS',0,.6375,.375,.025,32,1,.0125);
 for(const x of [-.6125,.0125]){
  d(x,.425,-.375,x+.6,.8625,-.35,54,5);
  d(x+.1875,.775,-.4125,x+.4125,.8125,-.375,56,4);
  for(let j=0;j<3;j++)d(x+.075,.4875+.0625*j,-.3875,x+.525,.5125+.0625*j,-.375,11,4);
 }
 d.part(17,4)(-.7375,.9,-.4,.7375,.975,.4,54,11);
 // Spun steam wells, knobs and a pair of tapered squeeze bottles.
 let id=18;
 for(const [x,z,m] of [...pots,...sauces]){
  const p=d.part(id++);
  for(const [b,t,r] of m?[[.975,1.175,.05],[1.175,1.2,.0375],[1.2,1.275,.0125]]:
   [[.975,1.0125,.1375],[1.0125,1.0375,.1125],[1.0375,1.0625,.075]]){
   for(let j=0;j<6;j++){
    const a=(j-3)*r/3,w=Math.sqrt(r*r-(a+r/6)**2);
    p(x-w,b,z+a,x+w,t,z+a+r/3,m||54,m?1.2:3);
   }
  }
  if(!m)d(x-.025,1.0625,z-.025,x+.025,1.1,z+.025,56,5);
 }
 d(.075,.975,.0125,.675,1.0375,.325,11,9);
 for(let j=0;j<7;j++){
  const x=.1125+.08125*j;
  d(x-.025,1.0375,.025,x+.025,1.0875,.3125,54,4);
  if(j===3||j===5)continue;
  d(x-.025,1.0875,.0625,x+.025,1.1375,.275,32,4);
  d(x-.0125,1.1375,.075,x+.0125,1.15,.2625,23,1);
 }
 // Glass sneeze guard with an open serving side, bread and wrapped stock.
 for(const x of [-.65,.625])for(const z of [-.05,.3])d(x,.975,z,x+.025,1.4,z+.025,54,4);
 d(-.625,.975,.3,.625,1.375,.325,10,6);
 d(-.675,1.375,-.1,.675,1.4,.35,10,6);
 for(let i=0;i<5;i++){
  const x=-.5625+.1125*i;
  d(x-.05,.975,.0625,x+.05,1.05,.275,9,4);
  d(x-.0375,1.05,.075,x+.0375,1.075,.2625,63,3);
 }
 d(.425,.975,-.325,.6375,1.15,-.1125,54,6);
 d(.4625,1.15,-.2875,.6,1.2,-.15,57,2);
 umbrella(d);
 // coachFit uses the original vehicle pose. Exclude the vendor from
 // Aftershock's parked-car list for driving and helicopter targeting.
 const n=d.park();n.kind='prop';n.stream=true;
}

export function cityParkedFleet(s){
 // Preserve the crosswalks and all the 150 mm footways. The west car
 // sits between the elevated's -58 and -48 m piers. The east bus lines
 // up with the two openings beside the existing M4 shelter.
 saloon(s,47.25,-10.875,1,31,'Yellow cab');   // East Arcade
 saloon(s,-53,-29.4,2,56,'Black town car');  // West Lofts
 saloon(s,9.95,60.625,3,31,'Yellow cab');    // South Brownstones
 saloon(s,47.225,44.675,1,34,'NYPD cruiser'); // South end of Library plaza
 transit(s);delivery(s);vendor(s);
}
