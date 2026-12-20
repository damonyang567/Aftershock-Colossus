// The long shopfront faces the elevated line (+Z). A return behind
// the gallery fits between the steam plant and the end of the block.
// All elevations are taken from the finished floor, including the roof.
import {pen,stock,gauges,sash,letters,cylinder,bench} from './kit.js';
import {merge} from './runs.js';
import {stairStock,fitRails} from './stairRails.js';
import {venetianBlinds} from './windowKit.js';
import {raised} from './signmaker.js';
import {mountTitle} from './clockwork.js';
import {registerFruit} from './harvest.js';
import {castBracket,stripedAwning} from './eastArcade.js';

const X=-63,Z=-32.25,W=3.85,L=5*W,D=4,back=10.6;
const floors=[.2,4.325,8.175,12.025,15.875];
const hall=4.4,foot=5.05,turn=8.35,end=10.4;
const drops=[[.325,1.2,.775,1.75,.45],[1.4,.425,1.05,.3,1.6],[.65,1.65,.3125,.8,1.225]];
const at=(y,x=0,z=0,side=0)=>pen(X+x,y,Z+z,side);

// Effective masonry bearing strengths in MPa. The end walls take a
// half bay. The roof tank loads the middle two axes, and the stair
// wing has its own bearings on either side of the cut-out diaphragm.
// Each row runs west to east, in pairs of street and rear sockets.
const masonry=[
 [[4.1,3.1],[5.5,5],[6.35,6.35],[6.4,6.6],[5.9,6.2],[4.7,5.2]],
 [[3,2.1],[4.2,3.6],[4.9,4.7],[5,5],[4.4,4.6],[3.4,3.65]],
 [[1.9,1.2],[2.8,2.2],[3.25,3.1],[3.4,3.4],[2.9,2.95],[2.1,2.1]],
 [[.8,.36],[1.35,.9],[1.8,1.55],[1.95,1.925],[1.45,1.15],[.8,.6]]
];
const stairMasonry=[[4.5,6.25],[3.4,4.5],[2.15,2.85],[.95,1.15]];

// Use this for fitted joints, lettering and turned pieces. Straight
// stock, including all stair pans and deck panels, is disjoint by design.
function fit(s,f,d,kind,l,bay,tag){
 const parts=d.take();
 // Legs and appliance cases are folded sheet or tube. A solid iron
 // toe kick alone would otherwise outweigh the whole fitted kitchen.
 if(kind==='furniture')for(const a of parts){
  if(a[6]===11||a[6]===29)gauges([a],'trim');
  if(a[6]===24)gauges([a],'fixture');
 }
 const a=stock(gauges(parts,kind));
 return s.add(kind,a.length>32?merge(a):a,f,l,{bay,tag});
}

function paving(s){
 const d=at(0);
 // The existing paving ends at z = -34.275. Extend the footway up
 // to the rail piers, staying clear of their concrete shoes.
 d(-.4,0,-2.025,L+1.45,.15,1.2,21);
 d(-.4,0,1.2,L+1.45,.15,1.375,20);
 d(-.2,.15,-back-.2,W+.2,.2,-D-.2,20);
 d(-.2,.15,-D-.2,3*W,.2,.2,28);
 // An inset two-colour encaustic runner at the bakery doors.
 const x=4.5*W;
 d(3*W,.15,-D-.2,L+.2,.2,-1.7,45);
 d(3*W,.15,-1.7,x-.9,.2,-.2,45);
 d(x+.9,.15,-1.7,L+.2,.2,-.2,45);
 d(3*W,.15,-.2,L+.2,.2,.2,45);
 for(let i=-3;i<3;i++)for(let j=0;j<5;j++){
  const u=x+i*.3,v=-.2-j*.3;
  d(u,.15,v-.3,u+.3,.2,v,(i+j)%2?35:34);
 }
 d.send(s,'road',null,0,-1,{tag:'West Lofts pavement',pinned:true}).paving=true;
}

function frame(s,name,width,near,far){
 const f=s.frame(name);f.fitted=true;
 f.x=X+width*.5;f.z=Z-(near+far)*.5;
 return f;
}

function structure(s,f,l,wing){
 const y=floors[l],h=floors[l+1]-y,d=at(y);
 const n=wing?1:5,a=wing?hall:0,b=wing?back:D;
 for(let i=0;i<=n;i++)for(const v of [a,b]){
  const x=W*i;
  // Brick piers carry the exposed beams. The iron fronts and their
  // capitals are removable, and do not lend strength to the shaft.
  d(x-.2,0,-v-.2,x+.2,h-.25,-v+.2,7);
  const pair=wing?stairMasonry[l]:masonry[l][i];
  d.send(s,'post',f,l,Math.min(i,n-1),{strength:pair[v===a?0:1]*1e6,tag:wing?'Stair pier':'Mill pier'});
 }
 function pad(x,z,u,v){
  d(x,h-.25,z,u,h-.2125,v,12);
  d(x,h-.2125,z,u,h-.05,v,6);
  d(x,h-.05,z,u,h,v,l===3?43:9);
 }
 for(let i=0;i<n;i++){
  const left=i?i*W:-.2,right=i===n-1?n*W+.2:(i+1)*W;
  if(wing){
   // Four strips leave the whole switchback AND the half landing
   // open. The same cut continues through the roof diaphragm.
   pad(left,-b-.2,right,-end);
   pad(left,-end,.25,-foot);pad(W-.25,-end,right,-foot);
   pad(left,-foot,right,.2-a);
  }else{
   pad(left,-b-.2,right,.2);
   if(i){
    const x=i*W;
    for(const [r,t,w] of [[.4875,.45,.1125],[.45,.2875,.025],[.2875,.25,.1125]])
     d(x-w,h-r,.2-D,x+w,h-t,-.2,11);
   }
  }
  d.send(s,'slab',f,l+1,i).girder=wing?.25:.4875;
 }
}

// Recessed divided lights. The meeting rail and transom stop at the
// mullions. Gauging and cutting the panes separately keeps a broken
// light local. The slats have real gaps, even on the short stair lights.
function blinds(d,a,b,top,drop,travel=.55,tilt=0){
 const slat=travel<1?41:tilt<0?9:54;
 venetianBlinds(d,a,top-travel,b,top,-.15,.0625,{lift:1-drop/travel,tilt},slat,46);
}

function lights(d,r,sill,top,n,rail){
 const a=sill+.0625,b=top-.0625;
 d(-r,sill,-.15,r,a,-.0125,29);d(-r,b,-.15,r,top,-.0125,29);
 for(let j=0;j<=n;j++){
  const x=(2*j/n-1)*(r-.0375),w=j===0||j===n||2*j===n?.0375:.01875;
  d(x-w,a,-.1375,x+w,b,-.0125,j&&j<n?35:29);
 }
 for(const h of rail)d(-r+.075,h,-.125,r-.075,h+.05,-.0125,29);
 d(-r+.075,a,-.1,r-.075,b,-.075,10);
}

// Banded shoulders, a deep cap with a console on either side and
// alternating narrow beads on the projecting face of the shaft.
function colonnade(s,f,l,y,h){
 const top=h-.25;
 for(let i=0;i<=5;i++){
  const d=at(y,i*W);
  for(const [a,b,r,t,m] of [
   [0,.175,.2875,.425,20],[.175,.2375,.275,.4,29],[.2375,.45,.225,.35,35],
   [.45,.5125,.25,.3875,29],[.5125,.55,.2125,.3625,55],
   [.55,top-.425,.175,.2875,29],[top-.425,top-.375,.2,.35,55],
   [top-.375,top-.2875,.2375,.375,29],[top-.2875,top-.1375,.2625,.4,35],
   [top-.1375,top-.075,.3,.4375,29],[top-.075,top,.35,.475,35]
  ])d(-r,a,.2,r,b,t,m);
  for(let k=-2;k<=2;k++){
   const x=k*.075;
   d(x-.01875,.55,.2875,x+.01875,top-.425,Math.abs(k)===2?.325:.35,35);
  }
  for(const x of [-.175,0,.175])d(x-.0375,top-.275,.4,x+.0375,top-.15,.425,55);
  d.send(s,'trim',f,l,Math.min(i,4),{tag:'Fluted iron column'});
 }
}

function loftWindow(s,f,l,i,y,h){
 const d=at(y,(i+.5)*W),a=W*.5-.2,r=1.45,low=.5875,high=h-.65,top=h-.25;
 // Deep brick reveals, a projecting limestone stool and a recessed
 // enamel apron between the iron water tables.
 d(-a,0,-.15,a,low,.15,7);
 d(-a,0,-.2,a,.1375,-.15,40);
 d(-r-.1,.125,.15,r+.1,.4125,.1875,35);
 d(-r-.125,.4125,.15,r+.125,.4875,.2875,29);
 d(-r-.1625,.4875,.15,r+.1625,low,.375,28);
 d(-r-.1,.5,.375,r+.1,.5375,.4125,51);
 d(-r,low,-.0125,r,low+.0375,.325,36)[8]=.05;
 for(const sign of [-1,1]){
  const x=sign<0?-a:r;
  d(x,low,-.15,x+a-r,top,.2,7);
  const u=sign*r;
  d(u-.0625,low,.2,u+.0625,high,.275,35);
  const v=sign<0?-r:r-.05;
  d(v,low+.0375,-.0125,v+.05,high,.2,29)[8]=.095;
  d(u-.025,low,.275,u+.025,high,.3,55)[10]=6;
 }
 // Segmental heads on the piano nobile and crown. Each rib steps
 // inwards toward a centre key. The reveal is open through the arch.
 const arch=l!==2;
 if(arch){
  let edge=r;
  for(let j=1;j<6;j++){
   const w=Math.round(80*r*Math.sqrt(1-((j+.5)/6)**2))/80;
   const t=high+j*.0375;
   d(-edge,t,-.15,-w,high+.225,.2,7);
   d(w,t,-.15,edge,high+.225,.2,7);
   for(const u of [-edge,w])d(u,t,.2,u+edge-w,t+.1,.3125,35);
   edge=w;
  }
  d(-edge,high+.225,.2,edge,high+.325,.3125,35);
  d(-r,high+.225,-.15,r,top,.2,7);
 }else{
  d(-r,high,-.15,r,top,.2,7);
  d(-r-.125,high,.2,r+.125,high+.15,.325,35);
  d(-r-.175,high+.15,.2,r+.175,high+.2,.375,28);
 }
 d(-.1125,high+(arch?.2:-.0125),.3125,.1125,top,.375,55);
 const wall=fit(s,f,d,'wall',l,i,'Cast window surround');
 lights(d,r,low,high,4,[1.7125,2.55]);
 if(arch){
  d(-r,high,-.1,r,high+.225,-.075,47);
  for(const u of [-.7125,0,.7125])d(u-.025,high,-.125,u+.025,high+.225,-.0125,29);
 }
 const lengths=drops[l-1];
 blinds(d,-r+.05,-.0125,high,lengths[i],2.45,(l+i)%2?-.39:.27);
 blinds(d,.0125,r-.05,high,lengths[(i+3)%5]+.125,2.45,i%2?.32:0);
 sash(s,d,f,l,i,wall);
}

// Hinged leaves are parked against the returns. Both brass pulls are
// outside the centre passage. The transom runs over both open leaves.
function shopfront(s,f,y,h,i){
 const d=at(y,(i+.5)*W),a=W*.5-.2,r=1.55,door=i===1||i===4,baker=i>=3;
 const paint=baker?35:29,top=3.0375;
 for(const x of [-a,r])d(x,0,-.15,x+a-r,h-.25,.2,7);
 d(-r,top,-.15,r,h-.25,.2,7);
 d(-r,top,.2,r,h-.25,.3,paint);
 for(const t of [top,h-.325])d(-r,t,.3,r,t+.075,.375,55);
 if(!door){
  d(-r,0,-.15,r,.325,.15,paint);
  d(-r,.325,-.175,r,.425,.325,28);
  d(-r+.15,.075,.15,r-.15,.25,.2,40);
  d(-a,0,-.2,a,.1375,-.15,40);
  for(const x of [-r,r-.0625]){
   d(x,.425,-.0125,x+.0625,top,.2,paint)[8]=.12;
   d(x,.425,.2,x+.0625,top,.2375,55)[10]=6;
  }
 }else{
  // Continue the bronze stops onto the brick jambs, where the
  // bakery's outer awning shoe bolts to the surround.
  for(const x of [-r-.075,r])d(x,0,.2,x+.075,top,.2375,55)[10]=6;
  for(const x of [-r,r-.05])d(x,0,.075,x+.05,2.55,.2,paint)[8]=.12;
 }
 const wall=d.send(s,'wall',f,0,i,{tag:baker?'Bakery surround':'Gallery surround'});
 if(!door){
  lights(d,r,.425,top,3,[2.5125]);
  blinds(d,-r+.0625,r-.0625,top-.0125,baker?.425:.275);
 }else{
  lights(d,r,2.55,top,4,[]);
  // Keep the gallery doors on the clear side of the elevated's pier.
  // Combine the two sidelights on the west, keeping the full opening.
  const offset=baker?0:.45;
  for(const sign of [-1,1]){
   const wing=(x,b,z,u,t,v,m)=>d(offset+(sign<0?-u:x),b,z,offset+(sign<0?-x:u),t,v,m);
   const jamb=r-sign*offset;
   if(!baker&&sign>0)wing(1.05,0,-.15,jamb,2.55,.075,paint);
   else{
    wing(1.05,0,-.15,1.1625,2.55,.2,paint);
    wing(1.1625,0,-.075,jamb,.2,.075,55);
    wing(1.1625,.2,-.025,jamb,2.55,0,10);
    wing(jamb-.05,.2,0,jamb,2.55,.075,paint);
   }
   // Paired half leaves at the bakery fold back against each other
   // so the customer aisle can turn left immediately past the jamb.
   const edge=baker?-.625:-1.1625;
   for(let k=0;k<(baker?2:1);k++){
    const u=.9875-k*.075;
    wing(u,.025,edge,u+.0625,.3,-.125,paint);
    wing(u,2.425,edge,u+.0625,2.5125,-.125,paint);
    for(const z of [edge,-.2])wing(u,.3,z,u+.0625,2.425,z+.075,paint);
    wing(u+.025,.3,edge+.075,u+.05,2.425,-.2,10);
   }
   for(const y of [.85,1.3])wing(.9,y,edge+.025,.9875,y+.0375,edge+.0625,55);
   wing(.875,.85,edge+.0125,.9,1.3375,edge+.075,55);
  }
 }
 sash(s,d,f,0,i,wall);
 if(door){
  const title=raised(d,baker?'CORNER BAKERY':'ART GALLERY',0,3.3,.3,baker?.25:.3,.107,baker);
  const sign=d.send(s,'trim',f,0,i,{tag:baker?'Corner Bakery':'Art Gallery'});
  mountTitle(s,sign,0,title);
 }else{
  // The frieze carries a gilt rising sun between stepped wings.
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const y=3.35+j*.075,u=.8625+j*.225;
   d(side<0?-u:.3125,y,.3,side<0?-.3125:u,y+.025,.325,55)[10]=5;
  }
  d(-.2625,3.3,.3,.2625,3.3375,.3375,55);
  for(let j=0;j<6;j++){
   const w=.25*Math.sqrt(1-((j+.5)/6)**2);
   d(-w,3.35+j*.0375,.3,w,3.375+j*.0375,.3375,baker?55:63)[10]=5;
  }
  d.send(s,'trim',f,0,i,{tag:'Sunburst frieze'});
 }
}

// Factory windows high on the party side leave room for art and
// casework. The same section turns along the two stairwell walls.
function clerestory(s,f,d,l,i,width,h,low,brick){
 const r=width*.5-.2,a=r-.2875,t=h-.575;
 d(-r,0,-.15,r,low,.15,brick);
 d(-r,low,-.15,-a,t,.15,7);d(a,low,-.15,r,t,.15,7);
 d(-r,t,-.15,r,h-.25,.15,7);
 d(-a-.075,low-.1,.15,a+.075,low,.2375,28);
 d(-a-.1,t,.15,a+.1,t+.125,.2125,26);
 d(-r,0,-.2,r,.1375,-.15,40);
 const wall=d.send(s,'wall',f,l,i);
 lights(d,a,low,t,width>5?6:3,[]);
 blinds(d,-a+.0625,a-.0625,t-.0125,.2375+.075*((l+i)%3));
 sash(s,d,f,l,i,wall);
}

function stairHall(s,f,l,y,h){
 const middle=-(hall+back)*.5;
 // Clerestories on both sides light the turn above the half landing.
 for(const side of [1,3]){
  const wall=at(y,side===1?W:0,middle,side);
  clerestory(s,f,wall,l,0,back-hall,h,2.65,7);
 }
 const d=at(y,W*.5,-back,2),r=W*.5-.2;
 d(-r,0,-.2,r,h-.25,.15,7);
 // A landing number faces the rising flight.
 d(-.4125,h*.5+.55,-.25,.4125,h*.5+1.35,-.2,35);
 const inside=at(y,W*.5,-back+.25);
 letters(inside,l===3?'R':String(l+2),0,h*.5+.7375,0,.0625,41,1,.0125);
 d.send(s,'wall',f,l,0);
 s.add('trim',merge(inside.take()),f,l,{bay:0,tag:'Landing number'});
 const a=at(y),rise=h/22;
 for(let j=0;j<11;j++)for(const up of [false,true]){
  const x=up?2.025:.25,z=up?-turn+.3*j:-foot-.3*(j+1);
  const top=rise*(j+1+(up?11:0)),edge=up?x-.0625:x+1.575;
  // Folded steel pans, solid 50 mm oak and a steel cheek along the
  // open edge. The two railings fit entirely in the 200 mm well.
  a(x,Math.max(0,top-rise-.0375),z,x+1.575,top-.05,z+.3,11)[8]=.093;
  a(x,top-.05,z,x+1.575,top,z+.3,9);
  a(edge,Math.max(0,top-rise-.05),z,edge+.0625,top+.0375,z+.3,29)[8]=.185;
  if(j%2===0)a(edge+.0125,top+.0375,z+.125,edge+.05,top+.9125,z+.175,29)[8]=.27;
 }
 a(.2,h*.5-.2125,-end,W-.2,h*.5-.05,-turn,11)[8]=.092;
 a(.2,h*.5-.05,-end,W-.2,h*.5,-turn,9);
 a(1.8875,h*.5+.875,-turn,1.9625,h*.5+rise+.95,.15-turn,40);
 const base=.9125+rise*.5;
 const rails=[
  [1.85625,base,-foot,1.85625,base+h*.5,-turn,.0625,40,1],
  [1.99375,base+h*.5,-turn,1.99375,base+h,-foot,.0625,40,1]
 ];
 const runs=stairStock(a,rails);
 fitRails(s.add('stair',runs,f,l,{bay:0,tag:'West Lofts switchback'}),rails.length);
 // Wall lights are clear of the rising and descending heads.
 for(const x of [.15,W-.2125]){
  a(x,1.5625,-7.8,x+.0625,2.3625,-7.675,55);
  a(x,1.65,-7.675,x+.0625,2.275,-7.6125,18)[10]=4;
 }
 a.send(s,'fixture',f,l,0,{tag:'Landing sconces'});
}

function endBay(s,f,l,y,h){
 const d=at(y,L,-D*.5,1),a=D*.5-.2;
 if(!l){
  clerestory(s,f,d,0,4,D,h,.6,25);
  return;
 }
 // A cased egress opening on the east return leads onto the iron
 // grating. Its 1.6 m clear width does not depend on breaking a pane.
 d(-a,0,-.15,-1.45,h-.25,.15,7);d(.15,0,-.15,a,h-.25,.15,7);
 d(-1.45,2.475,-.15,.15,2.6125,.15,35);
 d(-1.45,3.2,-.15,.15,h-.25,.15,7);
 for(const x of [-1.5375,.15])d(x,0,.15,x+.0875,2.475,.2375,35);
 d(-1.5375,2.475,.15,.2375,2.6125,.25,28);
 d(-a,0,-.2,-1.45,.1375,-.15,40);d(.15,0,-.2,a,.1375,-.15,40);
 const wall=d.send(s,'wall',f,l,4);
 const fan=at(y,L,-1.35,1);
 lights(fan,.8,2.6125,3.2,2,[]);
 sash(s,fan,f,l,4,wall);
 // Sliding mill door parked on its inside track beside the opening.
 d(-1.525,2.375,-.275,1.775,2.4625,-.15,29);
 d(.15,.025,-.2625,1.75,2.375,-.2,35);
 d(.225,.2,-.2875,1.675,.9625,-.2625,40);
 d(.225,1.0375,-.2875,1.675,2.25,-.2625,40);
 d(.275,.875,-.3375,.3125,1.375,-.2875,55);
 d.send(s,'trim',f,l,4,{tag:'Sliding mill door'});
}

// A ladder is set into the outboard corner of each grate, with a
// full-width gap in the bars above it. The lowest ladder is pulled up
// above the pavement. The normal stair is the walking route.
function escape(s,f,l,y,h){
 const d=at(y,L,-D*.5,1);
 for(const x of [-1.7625,.675,1.6875]){
  d(x,-.175,.2,x+.075,-.05,1.4875,29);
  for(let j=0;j<6;j++)
   d(x,-.65+.075*j,j?.15+j*.15:.2125,x+.075,-.475+.075*j,.3+j*.15,29);
 }
 for(let j=0;j<11;j++){
  const v=.2+j*.1125;
  d(-1.7625,-.05,v,j<5?1.7625:.75,0,v+.075,11);
  if(j>=5)d(1.475,-.05,v,1.7625,0,v+.075,11);
 }
 d(-1.7625,-.15,1.4375,1.7625,0,1.5125,29);
 for(const x of [-1.7625,1.7125]){
  d(x,1,.2,x+.05,1.075,1.4375,29);
  for(let j=0;j<7;j++){
   const z=.2375+.175*j;
   d(x,0,z,x+.05,1,z+.0375,29);
  }
 }
 for(let j=0;j<=20;j++){
  const x=-1.7375+j*.1725;
  d(x,0,1.4625,x+.025,1,1.4875,29);
 }
 d(-1.775,1,1.4375,1.775,1.075,1.5125,29);
 d(-1.7625,.2,1.4875,1.7625,.2375,1.5125,29);
 const bottom=l===1?-1.6125:-h+1.075;
 for(const x of [.75,1.425])d(x,bottom,1.25,x+.05,1.075,1.3125,29);
 for(let j=0;j<(l===1?9:13);j++){
  const t=1-j*.3;
  d(.8,t,1.2625,1.425,t+.0375,1.3,29);
 }
 fit(s,f,d,'trim',l,4,'Iron fire escape and ladder');
}

function canopy(s,f){
 stripedAwning(s,f,at(floors[0],4*W),4,2*W-.75,21,1.5125,38,'Striped bakery awning',.2375);
 // Gilt sheaf on a projecting enamel blade, visible along the viaduct.
 const blade=at(floors[0],L,.9875,1);
 blade(-.525,3.625,-.05,.5625,3.7,.05,29);
 for(const x of [-.275,.275])blade(x,3.45,-.025,x+.0375,3.625,.025,55);
 blade(-.4125,2.375,-.05,.4125,3.45,.05,55);
 blade(-.375,2.4125,.05,.375,3.4125,.075,35);
 blade(-.025,2.525,.075,.025,3.275,.1,55);
 for(let j=0;j<4;j++){
  const y=2.6375+j*.1375;
  for(const x of [-.2,.025]){
   blade(x,y,.075,x+.175,y+.0625,.1,55);
   const a=x<0?x:x+.0875;
   blade(a,y+.0625,.075,a+.0875,y+.1125,.1,55);
  }
 }
 blade(-.05,3.2125,.075,.05,3.325,.1,55);
 fit(s,f,blade,'trim',0,4,'Gilt wheat blade');
}

function cornice(s,f,l,y){
 const top=l===3;
 for(let i=0;i<5;i++){
  const d=at(y,i*W),a=i?0:-.2,b=i===4?W+.2:W;
  d(a,-.25,.2,b,-.1875,.45,29);
  d(a,-.1875,.2,b,-.075,.35,35);
  d(a,-.075,.2,b,0,.475,top?28:35);
  d(a,-.175,.35,b,-.15,.3875,55);
  if(top){
   d(a,0,-.075,b,.95,.2,7);
   d(a,0,.2,b,.325,.3125,35);
   for(let j=0;j<10;j++){
    const x=(j+.5)*W/10;
    if(j===1||j===8)castBracket(d,x,.325,.3125,.5875);
    else d(x-.0625,.125,.3125,x+.0625,.325,.5125,28);
   }
   d(a,.325,.2,b,.425,.6,28);
   d(a,.425,.2,b,.4625,.625,36);
   d(a,.4625,.2,b,.5125,.35,29);
   d(a,.95,-.125,b,1.025,.25,28);
  }
  d.send(s,'trim',f,l+1,i,{tag:top?'Modillion cornice':'Iron string course'});
 }
}

// A glazed factory monitor with a zinc apron, a band of blue lights
// and clear overhead panes. The same opening goes through both skins
// of the stair roof. None of the standing stock spans those ten lights.
function monitor(s,g,y){
 const d=at(y),left=.475,right=W-left,far=-10.05,near=-foot;
 function ring(x,z,X,Z,b,t,m){
  d(x,b,z,X,t,far,m);d(x,b,near,X,t,Z,m);
  d(x,b,far,left,t,near,m);d(right,b,far,X,t,near,m);
 }
 ring(-.3,-back-.325,W+.3,-4.075,3.1875,3.3125,36);
 ring(-.35,-back-.35,W+.35,-4.025,3.3125,3.3625,43);
 ring(.3,far-.175,W-.3,near+.175,3.3625,3.45,35);
 ring(.35,far-.125,W-.35,near+.125,3.45,3.4875,55);
 ring(.3125,far-.1625,W-.3125,near+.1625,3.8625,3.95,29);
 ring(.2875,far-.1875,W-.2875,near+.1875,3.95,3.9875,36);
 const frame=gauges(d.take(),'trim');
 for(const a of frame)if(a[6]===36||a[6]===35)a[8]=.14;
 s.add('trim',frame,g,4,{bay:0,tag:'Zinc skylight curb and flashings'});
 const half=W/2;
 for(const x of [left-.0875,right]){
  for(let i=0;i<=5;i++){
   const z=far+i;
   d(x,3.4875,z-.0375,x+.0875,3.8625,z+.0375,35);
   if(i<5)d(x+.025,3.4875,z+.0375,x+.05,3.8625,z+.9625,47);
  }
 }
 for(const z of [far-.0875,near]){
  d(half-.0375,3.4875,z,half+.0375,3.8625,z+.0875,35);
  d(left,3.4875,z+.025,half-.0375,3.8625,z+.05,47);
  d(half+.0375,3.4875,z+.025,right,3.8625,z+.05,47);
 }
 d(half-.0375,3.8625,far,half+.0375,4.0125,near,29);
 d(half-.0625,4.0125,far,half+.0625,4.05,near,24)[8]=.09;
 for(const [x,X] of [[left,half-.0375],[half+.0375,right]]){
  for(let i=0;i<5;i++){
   const z=far+i;
   if(i)d(x,3.8875,z-.0375,X,3.9875,z+.0375,35)[8]=.145;
   d(x,3.925,i?z+.0375:z,X,3.95,i===4?near:z+.9625,10);
  }
 }
 d.send(s,'sash',g,4,0,{tag:'Factory lantern • divided skylight'});
}

function roof(s,f,g){
 const y=floors[4],d=at(y);
 // The string courses turn back at the parapet. A standing zinc lip
 // drains at the west end into the leader on the stair wing.
 for(const x of [-.2,L-.05]){
  d(x,0,-D-.2,x+.25,.95,-.075,7);
  d(x-.0375,.95,-D-.2,x+.2875,1.025,-.125,28);
 }
 d(W+.2,0,-D-.2,L-.05,.95,.05-D,7);
 d(W+.2,.95,-D-.25,L-.0875,1.025,.1-D,28);
 d.send(s,'trim',f,4,3,{tag:'Roof coping'});
 const p=at(y,2.5*W);
 for(const [b,t,r] of [[.5125,1.1,1.2],[1.1,1.25,1.05],[1.25,1.375,.8125],[1.375,1.45,.525]])
  p(-r,b,.25,r,t,.3875,35);
 p(-1.0275,.6125,.3875,1.0275,1.075,.4,29);
 letters(p,'1894',0,.675,.4,.05,55);
 fit(s,f,p,'trim',4,2,'Foundry date');
 // Lantern roof with a protected walkout. A guard across the unused
 // half of the opening keeps the last turn on the return flight.
 for(const x of [-.2,W+.025]){
  d(x,0,-back-.2,x+.175,2.95,-4.2,7);
  for(const v of [-back-.2,-8.7,-6.55,-4.4])
   d(x,2.95,v,x+.175,3.1875,v+.2,36);
 }
 d(-.025,0,-back-.2,W+.025,3.1875,-back,7);
 d(-.025,2.625,-4.4,W+.025,3.1875,-4.2,35);
 for(const x of [.05,W-.05])d(x-.05,0,-4.4,x+.05,2.625,-4.2,29);
 d(.05,1,-4.925,1.9625,1.075,-4.85,29);
 for(let j=0;j<11;j++){
  const x=.05+j*.1875;
  d(x,0,-4.9125,x+.0375,1,-4.875,29);
 }
 // Tie the guard straight to the last newel. Nothing bridges the
 // opening over the turn, where the half landing needs headroom.
 d(1.8875,0,-foot,2.025,1.075,-4.925,11)[8]=.14;
 d(.0375,1.075,-4.9375,2.025,1.125,-4.8375,9);
 // Above the turn the head has a band of frosted glass under the cap.
 for(const x of [-.1625,W+.0625]){
  d(x,2.95,-back,x+.1,3.1875,-4.4,47);
 }
 fit(s,g,d,'wall',4,0,'Stair head and guard');
 monitor(s,g,y);
 const q=at(floors[0]);
 q(-.35,0,-10.2,-.25,y-floors[0]+3.1875,-10.1,36)[8]=.068;
 for(const t of floors){
  const h=t-floors[0]+.55;
  q(-.3625,h,-10.225,t===y?-.2:-.15,h+.0625,-10.075,29);
 }
 q(-.3375,y-floors[0]+3.125,-back-.25,-.3,y-floors[0]+3.25,-4.125,36);
 fit(s,g,q,'trim',0,0,'Zinc gutter and downpipe');
 // Timber seating, paired potting troughs and brick chimney pots on
 // the terrace leave a through lane from the stair to the east parapet.
 for(const i of [1,3]){
  const u=(i+.5)*W;
  bench(d,u,0,-3.225,2.3);
  fit(s,f,d,'furniture',4,i,'Roof bench');
  d(u-1.425,0,-.8,u+1.425,.375,-.3,26);
  d(u-1.4625,.375,-.85,u+1.4625,.45,-.25,28);
  for(let j=0;j<8;j++){
   const x=u-1.35+j*.3375;
   d(x,.45,-.7875,x+.3375,.65+(j*7%5)*.125,-.3125,j%3?14:58);
  }
  d.send(s,'prop',f,4,i,{tag:'Roof garden'});
 }
 d(L-1.45,0,-3.7,L-.35,1.475,-3,26);
 d(L-1.5375,1.475,-3.775,L-.2625,1.575,-2.925,28);
 for(const x of [L-1.175,L-.625]){
  cylinder(d,x,1.575,-3.35,.175,.5,13,8,.1);
  cylinder(d,x,2.075,-3.35,.2125,.1125,13,8,.1);
 }
 fit(s,f,d,'trim',4,4,'Twin chimney pots');
}

// A series of relief prints on the gallery returns and above the sofas.
function print(s,f,l,i,u,base,width,height,style){
 const d=i?at(floors[l]+base,u,-D+.15):at(floors[l]+base,.15,u,1),r=width*.5;
 const [paper,ink,accent]=[[39,33,38],[35,55,39],[34,32,56],[63,35,41]][style];
 d(-r,0,0,r,height,.0375,style%2?40:29);
 d(.05-r,.05,.0375,r-.05,height-.05,.05,55);
 d(.0875-r,.0875,.05,r-.0875,height-.0875,.075,paper);
 if(style===1){
  for(let j=0;j<6;j++){
   const x=r*(-.7+j*.2375);
   d(x,height*(.16+.075*(j%3)),.075,x+r*.175,height*(.58+.075*((j+2)%4)),.1,j%3?ink:accent);
  }
 }else if(style===3){
  d(-r*.75,height*.175,.075,r*.22,height*.5625,.1,ink);
  d(-r*.75,height*.6,.075,-r*.025,height*.825,.1,accent);
  d(r*.275,height*.175,.075,r*.75,height*.4125,.1,38);
  d(r*.275,height*.45,.075,r*.75,height*.825,.1,29);
 }else{
  const radius=.275*Math.min(width,height),cx=r*(style===2?-.24:.24),cy=height*.61;
  // The large gallery print faces the doorway at arm's length.
  const rows=Math.floor(radius/.0125);
  for(let j=-rows;j<rows;j++){
   const w=radius*Math.sqrt(1-((j+.5)/rows)**2);
   d(cx-w,cy+radius*j/rows,.075,cx+w,cy+radius*(j+1)/rows,.0875,ink);
  }
  d(-r*.72,height*.205,.075,r*.72,height*.31,.1,accent);
  const x=style===2?r*.32:-r*.47;
  d(x,height*.31,.075,x+.1,height*.73,.0875,accent);
 }
 d(r+.0625,.15,0,r+.225,.25,.025,57);
 fit(s,f,d,'trim',l,i,'Framed relief print');
}

function track(s,f,l,i,front){
 const h=floors[l+1]-.25,d=at(h,(i+.5)*W,front?-.875:-2.9);
 d(-1.5,-.075,-.05,1.5,0,.05,29);
 const sign=front?1:-1;
 for(const x of [-.875,.875]){
  const z=sign*.0875;
  d(x-.0375,-.25,-.0375,x+.0375,-.075,.0375,11);
  d(x-.1,-.35,z-.15,x+.1,-.1875,z+.15,29);
  d(x-.075,-.375,2*z-.0625,x+.075,-.35,2*z+.0625,18)[10]=4;
 }
 fit(s,f,d,'fixture',l+1,i,'Gallery track lights');
}

function sculpture(s,f,i){
 const d=at(floors[0],(i+.5)*W,-.85);
 d(-.35,0,-.35,.35,.0875,.35,20);
 d(-.425,.0875,-.4,.425,.875,.4,34)[8]=.086;
 d(-.45,.875,-.425,.45,.925,.425,28);
 d(-.2625,.925,-.2125,.2625,.9875,.2125,29);
 if(!i){
  // Patinated bronze hoop, open in the middle even at grazing angles.
  d(-.075,.9875,-.0625,.075,1.2375,.0625,55);
  for(let j=-40;j<40;j++){
   const y=(j+.5)*.0125,r=Math.sqrt(.25-y*y),a=Math.sqrt(Math.max(0,.1024-y*y));
   const bottom=1.1875+j*.0125;
   d(-r,bottom,-.0875,-a,bottom+.0125,.0875,55);
   d(a,bottom,-.0875,r,bottom+.0125,.0875,55);
  }
  d(-.0375,1.325,-.0375,.0375,1.825,.0375,35);
 }else{
  // Offset blades balance on the black steel spine.
  d(-.0625,.9875,-.0875,.0625,2.325,.0875,29);
  for(let j=0;j<5;j++){
   const x=j%2?.2:-.2,y=1.1125+.2375*j,w=.5-j*.0375;
   d(x-w,y,-.175,x+w,y+.0875,.175,j===2?55:32);
   d(x-w,y+.0875,-.175,x-w+.0625,y+.2,.175,32);
  }
 }
 fit(s,f,d,'furniture',0,i,'Gallery sculpture and plinth');
}

function exhibition(s,f){
 // Suspended enamel discs staggered in depth over the entrance.
 // The low point of the installation is above the open door leaves.
 const d=at(floors[0],1.5*W,-1.6875);
 d(-.1375,3.8,-.125,.1375,3.875,.125,29);
 d(-.025,3.5375,-.025,.025,3.8,.025,55);
 d(-1.425,3.5,-.025,1.425,3.5375,.025,29);
 for(const [x,y,z,r,m] of [[-1.2875,2.95,.175,.2,63],[-.7375,3.15,-.2,.275,35],
  [-.075,2.875,0,.325,32],[.5875,3.2,.15,.2125,62],[1.175,3,-.1875,.2625,55]]){
  d(x-.025,3.5,Math.min(-.025,z-.025),x+.025,3.5375,Math.max(.025,z+.025),29);
  d(x-.0125,y+r,z-.0125,x+.0125,3.5,z+.0125,55);
  for(let j=-8;j<8;j++){
   const w=r*Math.sqrt(1-((j+.5)/8)**2);
   d(x-w,y+j*r/8,z-.025,x+w,y+(j+1)*r/8,z+.025,m)[8]=.041;
  }
 }
 fit(s,f,d,'fixture',1,1,'Gallery mobile • Five Suns');
 // A relief of the viaduct at sunset faces visitors walking towards
 // the bakery. The piers and streaks of reflected gold stand proud
 // of the skyline, so the picture has a readable edge from the side.
 const p=at(floors[0],3*W-.0875,-2.9875,3);
 p(-.6875,.75,0,.6875,2.675,.0375,40);
 p(-.65,.7875,.0375,.65,2.6375,.05,55);
 p(-.625,.8125,.05,.625,2.6125,.075,39);
 p(-.55,.9,.075,.55,1.4125,.0875,33);
 p(-.55,1.4125,.075,.55,2.525,.0875,63);
 for(let j=-9;j<9;j++){
  const w=.3375*Math.sqrt(1-((j+.5)/9)**2);
  p(.1125-w,2.1+j*.0375,.0875,.1125+w,2.1+(j+1)*.0375,.1,32);
 }
 for(let j=0;j<8;j++){
  const x=j*.1375-.55;
  p(x,1.4125,.0875,x+.1375,[1.85,2.0875,1.875,1.7125,1.5875,1.75,1.65,1.875][j],.1125,j%3?35:33);
  if(j%2)p(x,1.275,.1125,x+.0625,1.4875,.125,29);
 }
 p(-.55,1.4875,.1125,.55,1.55,.125,29);
 for(let j=0;j<5;j++){
  const x=j%2?.0125:-.1,y=.9625+.0625*j;
  p(x,y,.0875,x+.2625+.025*j,y+.025,.1,j%2?39:63);
 }
 fit(s,f,p,'trim',0,2,'Gallery relief • Last Train');
}

function gallery(s,f){
 exhibition(s,f);
 print(s,f,0,0,-2,.7,2.15,1.65,3);
 print(s,f,0,1,5.625,.625,2.375,1.85,0);
 print(s,f,0,2,8.7,.825,1.075,1.55,1);
 print(s,f,0,2,10.325,.825,1.075,1.55,2);
 for(const i of [0,1,2]){
  track(s,f,0,i,i===0);
  if(i!==1)sculpture(s,f,i);
 }
 const d=at(floors[0],3*W);
 // A generous cased passage joins the two shops in front of the
 // counter. It stops short of both the pier and gallery plinth.
 d(-.0875,0,-3.8,.0875,3.6375,-2.175,12);
 d(-.0875,2.65,-2.175,.0875,3.6375,-.2,12);
 d(-.125,0,-3.8,.125,.1375,-2.175,40);
 d(-.125,0,-2.175,.125,2.65,-2.075,35);
 d(-.125,2.55,-2.075,.125,2.65,-.2,35);
 fit(s,f,d,'wall',0,2,'Gallery passage');
 const sign=at(floors[1]-.25,W*.5,-3.9);
 sign(-1.65,-.55,-.1,1.65,0,.1,35);
 letters(sign,'LOFTS',0,-.425,.1,.0375,39,2,.025);
 fit(s,f,sign,'trim',1,0,'Loft stair sign');
}

function breadRack(s,f){
 const d=at(floors[0],13.475,-3.85);
 d(-1.55,.1375,0,1.55,2.35,.0625,40);
 for(const x of [-1.55,-.0375,1.475])d(x,0,.0625,x+.075,2.4125,.4625,8);
 for(let j=0;j<4;j++){
  const y=.25+.5375*j;
  d(-1.55,y,.0625,1.55,y+.05,.5,9);
  d(-1.55,y+.05,.475,1.55,y+.125,.5125,55);
  for(const x of [-1.425,.0875]){
   d(x,y+.0625,.5125,x+.25,y+.1625,.525,56);
   d(x+.025,y+.1,.525,x+.2,y+.125,.5375,57);
   const soffit=j===3?2.35:y+.5375;
   d(x,soffit-.0375,.375,x+1.3125,soffit,.4375,18)[10]=4;
  }
  for(let k=0;k<6;k++){
   const x=(k-2.5)*.475,t=y+.05;
   const r=(j+k)%3?.2:.1625,h=j%2?.1875:.15;
   d(x-r+.025,t,.1625,x+r-.025,t+.0375,.4125,8);
   d(x-r,t+.0375,.1375,x+r,t+h-.0375,.4375,j%2?9:63)[8]=.23;
   d(x-r+.025,t+h-.0375,.1625,x+r-.025,t+h,.4125,9);
   d(x-r+.075,t+h,.2,x+r-.075,t+h+.0375,.375,63)[8]=.15;
   for(const u of [x-.0625,x+.025])d(u,t+h+.0375,.225,u+.0375,t+h+.05,.35,39);
  }
 }
 d(-1.625,2.35,0,1.625,2.425,.55,40);
 fit(s,f,d,'furniture',0,3,'Oak bread racks');
}

function pastryCase(s,f){
 const d=at(floors[0],12.075,-2.5);
 d(.1125,0,.075,3.025,.1,.775,29)[8]=.06;
 d(0,.1,0,3.125,.675,.825,8);
 for(let j=0;j<20;j++){
  const u=.0625+.15*j;
  d(u,.15,.825,u+.075,.625,.8625,9);
 }
 d(0,.675,0,3.125,.7125,.8875,55);
 // Glass return panels, two tiers of trays and a slim case light.
 for(const u of [0,1.7]){
  d(u,.7125,0,u+.0375,1.3625,.8,10);
  d(u,.7125,.8,u+.0375,1.3625,.85,55);
 }
 d(.0375,.7125,.8125,1.7,1.3625,.8375,10);
 d(.0375,1,.075,1.7,1.025,.8125,10);
 d(0,1.3625,0,1.7375,1.4,.85,10);
 d(0,1.4,.775,1.7375,1.45,.8625,55);
 d(.0375,1.325,.65,1.7,1.3625,.7125,18)[10]=4;
 for(const y of [.7125,1.025]){
  for(let j=0;j<2;j++){
   const x=.1+.8*j;
   d(x,y,.1125,x+.7375,y+.025,.75,34);
   for(let k=0;k<3;k++){
    const u=x+.05+k*.225,z=k%2?.2:.425;
    d(u,y+.025,z,u+.175,y+.1125,z+.2,j===1?40:9);
    d(u+.025,y+.1125,z+.025,u+.15,y+.15,z+.175,y>1?63:39);
    d(u+.0625,y+.15,z+.0875,u+.125,y+.1875,z+.1375,j===1?8:38);
   }
  }
 }
 d(1.7375,.7125,0,3.125,.9875,.825,40);
 d(1.7375,.9875,-.05,3.175,1.0625,.8875,28);
 d(2.0625,1.0625,.15,2.65,1.175,.525,56);
 d(2.2875,1.175,.275,2.4,1.4125,.35,11);
 d(2.1,1.35,.35,2.5875,1.6,.4375,56);
 d(2.15,1.4,.4375,2.5375,1.5625,.45,33);
 fit(s,f,d,'furniture',0,3,'Glazed pastry case and till');
 // A chocolate layer cake on a footed porcelain stand, visible over
 // the case from the street. The glazed cherries detach with the icing.
 const cake=at(floors[0],12.65,-2.05);
 for(const [y,r,h,m] of [[1.4,.1375,.0375,34],[1.4375,.05,.1125,34],[1.55,.275,.0375,34],
  [1.5875,.225,.0625,40],[1.65,.225,.025,39],[1.675,.225,.0625,40],[1.7375,.2375,.0375,39]])
  cylinder(cake,0,y,0,r,h,m,10);
 for(const [x,z] of [[-.15,0],[-.075,.1375],[.075,.1375],[.15,0],[.075,-.1375],[-.075,-.1375]]){
  const cherry=cake(x-.0375,1.775,z-.0375,x+.0375,1.85,z+.0375,32);
  cherry[8]=.14;cherry[10]=5;
 }
 registerFruit(s,fit(s,f,cake,'furniture',0,3,'Black forest cake'));
 // Tied pastry boxes at the other end, clear of the register.
 for(let j=0;j<2;j++){
  const y=1.4+j*.15,x=1.0375+j*.0375;
  d(x,y,.2375,x+.4625,y+.1,.6,57);
  d(x-.0125,y+.1,.225,x+.475,y+.1375,.6125,39);
  d(x+.1875,y,.2,x+.2625,y+.15,.225,j?60:38);
  d(x+.1875,y+.1375,.225,x+.2625,y+.15,.6,j?60:38);
 }
 d.send(s,'furniture',f,0,3,{tag:'Ribboned pastry boxes'});
}

function bakery(s,f){
 breadRack(s,f);pastryCase(s,f);
 const d=at(floors[0],17.325,-3.85);
 d(-1.45,0,.05,1.45,.9125,.6625,40);
 d(-1.5,.9125,.025,1.5,.975,.725,28);
 // Deck oven and a traditional copper boiler with a steam wand.
 for(const y of [.1,.5]){
  d(-1.3,y,.6625,-.075,y+.3625,.7,54);
  d(-1.2375,y+.05,.7,-.1375,y+.2625,.725,56);
  d(-1.2,y+.2875,.7,-.175,y+.325,.775,29);
 }
 d(.1625,.975,.0625,1.325,1.0625,.6625,11);
 d(.1625,1.0625,.0625,1.325,1.5875,.2875,24);
 d(.1625,1.45,.2875,1.325,1.65,.55,24);
 for(const x of [.4,.7875]){
  d(x-.1125,1.375,.3375,x+.1125,1.45,.5,29);
  d(x-.025,1.375,.5,x+.025,1.425,.725,40);
  d(x-.0875,1.0625,.325,x+.0875,1.225,.5125,34);
 }
 d(1.15,1.1375,.4125,1.1875,1.45,.45,54);
 d(-1.3125,1.275,0,-.125,2.3375,.0625,8);
 d(-1.25,1.3375,.0625,-.1875,2.275,.075,56);
 for(let i=0;i<3;i++){
  const y=1.9875-.25*i;
  letters(d,['CAKE','ROLL','LATTE'][i],-.8375,y,.075,.025,39,1,.0125);
  letters(d,String([6,3,4][i]),-.3375,y,.075,.025,57,1,.0125);
 }
 // Lidded flour and cocoa crocks and a beech rolling pin.
 for(const x of [-1.1125,-.7625]){
  const h=x< -1?.2875:.2125;
  cylinder(d,x,.975,.225,.1375,h,34,8);
  cylinder(d,x,.975+h,.225,.15,.0375,24,8);
  d(x-.0375,1.0125+h,.1875,x+.0375,1.0625+h,.2625,40);
  d(x-.0625,1.05,.3625,x+.0625,1.125,.375,35);
 }
 d(-1.1,.975,.4625,-.55,1.075,.5625,9);
 for(const x of [-1.2375,-.55])d(x,1,.4875,x+.1375,1.05,.5375,40);
 fit(s,f,d,'furniture',0,4,'Bake ovens and coffee bar');
 for(const x of [12.625,13.675,14.725,17.325])pendant(s,f,0,x,-1.9,24);
}

function pendant(s,f,l,x,z,metal){
 const d=at(floors[l+1]-.25,x,z);
 d(-.1,-.05,-.1,.1,0,.1,29);
 d(-.0125,-.725,-.0125,.0125,-.05,.0125,29);
 for(let j=0;j<4;j++){
  const r=.075+j*.05,t=-.725-j*.0625;
  d(-r,t-.0625,-r,r,t,r,metal);
 }
 d(-.1875,-1.0125,-.1875,.1875,-.975,.1875,18)[10]=4;
 d.send(s,'fixture',f,l+1,Math.floor(x/W),{tag:'Warehouse pendant'});
}

function kitchen(s,f,l,i){
 const x=(i+.5)*W,d=at(floors[l],x,-3.8),paint=l===2?33:35;
 d(-1.55,0,0,-.85,2.075,.65,36)[8]=.028;
 for(const [a,b] of [[.05,.6625],[.6875,2.025]]){
  d(-1.55,a,.65,-.85,b,.7,54);
  d(-.95,a+.1375,.7,-.9125,b-.1375,.75,29);
 }
 d(-.8,0,.05,1.55,.075,.375,40);
 d(-.8125,.075,0,1.575,.8875,.4375,paint)[8]=.041;
 d(-.825,.8875,0,1.6125,.95,.4875,28);
 d(-.8125,.95,-.05,1.575,1.7125,0,45);
 d(-.1875,1.7125,-.05,.7625,1.85,.45,11);
 d(.075,1.85,-.05,.5,2.4625,.225,36);
 for(const u of [-.0875,.35]){
  d(u,.95,.075,u+.3125,.975,.4,29);
  d(u+.0625,.975,.1375,u+.25,.9875,.3375,11);
 }
 for(let j=0;j<3;j++){
  const u=-.8+j*.7875;
  d(u,.1,.4375,u+.75,.8625,.475,l===2?8:9);
  d(u+.2,.7375,.475,u+.55,.775,.5125,55);
 }
 fit(s,f,d,'furniture',l,i,'Loft range and icebox');
 // Stone worktop surrounds the sink. Its steel bottom is set down
 // below the rim and the spout projects over the opening.
 const a=at(floors[l],x,-2.45);
 a(-1.075,0,.1,1.075,.125,.7,40);
 a(-1.15,.125,.05,1.15,.875,.75,8);
 for(const u of [-1.125,-.375,.375]){
  a(u,.15,.75,u+.7125,.825,.8,paint);
  a(u+.2375,.725,.8,u+.475,.7625,.8375,55);
 }
 a(-1.2375,.875,-.05,.05,.9625,.85,28);
 a(.65,.875,-.05,1.2375,.9625,.85,28);
 a(.05,.875,-.05,.65,.9625,.175,28);
 a(.05,.875,.65,.65,.9625,.85,28);
 a(.05,.875,.175,.65,.9,.65,54);
 a(.35,.9625,.0625,.4,1.275,.1125,54);
 a(.35,1.275,.0625,.4,1.325,.3875,54);
 a(.35,1.2,.3375,.4,1.275,.3875,54);
 a(-1.0125,.9625,.15,-.5,1,.5875,9);
 a(-.8625,1,.2625,-.7125,1.175,.425,34);
 a(-.7125,1.0375,.3,-.65,1.1375,.375,34);
 fit(s,f,a,'furniture',l,i,'Island and inset sink');
 for(const dx of [-.7,.7])pendant(s,f,l,x+dx,-2.05,35);
}

function seat(d,x,z,side,cloth){
 for(const u of [-.175,.175])for(const v of [-.175,.175])
  d(x+u-.025,0,z+v-.025,x+u+.025,.425,z+v+.025,40);
 d(x-.2375,.425,z-.2375,x+.2375,.5,z+.2375,cloth);
 const a=x+.2*side;
 for(const v of [-.2125,.175])d(a-.025,.5,z+v,a+.025,.875,z+v+.0375,40);
 d(a-.0375,.725,z-.225,a+.0375,.8875,z+.225,8);
}

function dining(s,f,l,i){
 const x=(i+.5)*W,d=at(floors[l],x,-2.65),cloth=l===3?38:46;
 for(const u of [-.725,.725])for(const v of [-.3875,.3875])
  d(u-.05,0,v-.05,u+.05,.7125,v+.05,40);
 d(-.875,.7125,-.625,.875,.7875,.625,9);
 d(-.2,.7875,-.625,.2,.8,.625,cloth);
 d(-.125,.8,-.1,.125,1.025,.1,35);
 d(-.0625,1.025,-.05,.0625,1.175,.05,35);
 for(const t of [-1,1])for(const v of [-.3,.3]){
  const u=.5875*t;
  d(u-.15,.7875,v-.15,u+.15,.8125,v+.15,34);
  d(u-.1875,.7875,v+.175,u+.1375,.8,v+.2,54);
  seat(d,t*1.15,v,t,cloth);
 }
 fit(s,f,d,'furniture',l,i,'Oak dining set');
 pendant(s,f,l,x,-2.65,55);
}

function lounge(s,f,l,i){
 const x=(i+.5)*W,d=at(floors[l],x,-3.7),cloth=[0,46,39,48][l],accent=[0,38,35,33][l];
 // Low sprung sofa with split cushions, piping and loose pillows.
 for(const u of [-1.225,1.15])d(u,0,.125,u+.075,.1625,.875,40);
 d(-1.325,.1625,.05,1.325,.35,1,cloth);
 d(-1.325,.35,0,1.325,1.025,.25,cloth);
 for(const u of [-1.325,1.125])d(u,.35,.25,u+.2,.7375,1,cloth);
 for(const u of [-1.125,-.375,.375]){
  d(u+.0125,.35,.25,u+.7375,.5375,.9875,cloth);
  d(u+.0125,.5375,.25,u+.7375,.95,.425,cloth);
  d(u+.0125,.4625,.9875,u+.7375,.4875,1,39);
 }
 for(const u of [-1.075,.625])d(u,.5375,.425,u+.45,.8875,.6125,u<0?accent:63);
 d(-1.55,0,1.025,1.55,.0125,2.65,48);
 d(-1.4625,.0125,1.1375,1.4625,.025,2.5375,accent);
 d(-1.425,.025,1.1875,1.425,.0375,2.4875,46);
 for(const u of [-1.3375,-1.175,1.1125,1.275])d(u,.0375,1.1875,u+.0625,.05,2.4875,39);
 for(const u of [-.775,.7])d(u,.0375,1.35,u+.075,.4,1.9,29);
 d(-.875,.4,1.275,.875,.4625,1.975,40);
 d(-.55,.4625,1.3875,-.125,.5125,1.7875,57);
 d(-.575,.5125,1.425,-.15,.5375,1.8125,accent);
 d(.45,.4625,1.425,.6375,.6375,1.6125,34);
 fit(s,f,d,'furniture',l,i,'Sofa, kilim and coffee table');
 print(s,f,l,i,x,1.1875,2,1.075,l);
 track(s,f,l,i,false);
}

function drafting(s,f,l){
 // Put the drawing board in the window, with the stool on the room
 // side and a clear cross aisle behind it to both stair flights.
 const d=at(floors[l],W*.5,-.3625,2);
 for(const u of [-.85,.85]){
  d(u-.05,0,.0375,u+.05,.075,.9625,11);
  d(u-.0375,.075,.5125,u+.0375,.85,.5875,29);
  d(u-.0625,.775,.1,u+.0625,.85,.9,11);
 }
 d(-.8125,.325,.5125,.8125,.3875,.575,11);
 for(let j=0;j<8;j++){
  const t=1.05-j*.025,v=.1125*j;
  d(-1.075,t-.075,v,1.075,t,v+.1125,9);
  if(j>0&&j<7){
   d(-.7125,t,v,.6,t+.0125,v+.1125,57);
   d(-.5875,t+.0125,v,-.5375,t+.025,v+.1125,33);
   if(j%3===0)d(-.5375,t+.0125,v,.3625,t+.025,v+.025,33);
  }
 }
 d(-1.075,.8,.9,1.075,.9125,.95,40);
 d(.7375,.975,.0875,.9,1.55,.2375,35);
 d(.4625,1.55,.125,.875,1.6,.2,55);
 d(.3375,1.45,.05,.5875,1.55,.275,35);
 d(.375,1.4125,.0875,.55,1.45,.2375,18)[10]=4;
 d(-.9875,.975,.2,-.8,1.175,.4,36);
 for(let j=0;j<3;j++)d(-.9625+j*.05,1.175,.2875,-.9375+j*.05,1.2875+j*.0625,.3125,[33,38,40][j]);
 for(const x of [-.15,.15])for(const v of [1.1875,1.4875])d(x-.025,0,v-.025,x+.025,.6,v+.025,29);
 d(-.225,.6,1.1125,.225,.6875,1.5625,8);
 fit(s,f,d,'furniture',l,0,'Drafting board, task lamp and stool');
}

function studio(s,f,l){
 const d=at(floors[l],4.5*W,-3.8);
 // Flat files, a stack of mounted boards and sleeved drawing rolls.
 d(-1.4875,0,.05,.825,.125,.7375,29);
 d(-1.55,.125,0,.8875,1,.775,8);
 for(let j=0;j<5;j++){
  const t=.15+j*.1625;
  d(-1.525,t,.775,.8625,t+.1375,.8125,9);
  for(const u of [-1,.125])d(u,t+.05,.8125,u+.225,t+.0875,.8625,55);
 }
 d(-1.6,1,-.0125,.9375,1.075,.825,40);
 d(-1.4,1.075,.1375,-.525,1.15,.675,57);
 d(-1.3,1.15,.1875,-.5625,1.175,.7,33);
 d(1.1125,0,.125,1.55,.75,.575,35);
 for(let j=0;j<4;j++){
  const u=1.1375+(j%2)*.2,v=.15+(j>>1)*.2;
  d(u,.75,v,u+.15,1.05+(j*3%4)*.225,v+.15,j%3?57:8);
 }
 fit(s,f,d,'furniture',l,4,'Flat files and drawing rolls');
 print(s,f,l,4,4.5*W-.2625,1.25,1.55,1.025,(l+1)%4);
 track(s,f,l,4,false);
}

function loft(s,f,l){
 const [k,t,c]=[[1,2,3],[3,1,2],[2,3,1]][l-1];
 drafting(s,f,l);
 kitchen(s,f,l,k);dining(s,f,l,t);lounge(s,f,l,c);
 studio(s,f,l);
}

export function westLofts(s){
 paving(s);
 // Separate rectangular grids retain the engine's plate solver on
 // both legs of the L. The two deck edges meet, with no shared volume.
 const f=frame(s,'West Lofts',L,0,D),g=frame(s,'West Lofts stair hall',W,hall,back);
 for(let l=0;l<4;l++){
  const y=floors[l],h=floors[l+1]-y;
  structure(s,f,l,false);structure(s,g,l,true);
  stairHall(s,g,l,y,h);
  colonnade(s,f,l,y,h);
  for(let i=0;i<5;i++){
   if(l)loftWindow(s,f,l,i,y,h);else shopfront(s,f,y,h,i);
   if(i)clerestory(s,f,at(y,(i+.5)*W,-D,2),l,i,W,h,l?2.475:2.725,l?7:12);
  }
  clerestory(s,f,at(y,0,-D*.5,3),l,0,D,h,l?.7375:2.725,l?7:12);
  endBay(s,f,l,y,h);
  if(l){escape(s,f,l,y,h);loft(s,f,l);}
  cornice(s,f,l,floors[l+1]);
 }
 canopy(s,f);
 gallery(s,f);bakery(s,f);
 roof(s,f,g);
 return f;
}
