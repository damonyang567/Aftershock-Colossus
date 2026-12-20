// Between the clock hall and the sail loft. The long axis runs east from
// the plaza. In plan x is a street coordinate, z is measured from the aisle.
import {sign,hang} from './signFittings.js';
import {pen,stock,gauges,sash,cylinder} from './kit.js';
import {merge} from './runs.js';
import {hash,density} from './matter.js';
import {raised} from './signmaker.js';
import {slateProfile} from './slate.js';

const axis=29.9,levels=[1.2,5.325,9.45,13.4];
const xs=[48.75,54.65,62.75],zs=[-4.8,-2.15,2.15,4.8];
const foot=57.15,turn=60.45,well=3.15,back=62.55;
const at=(x,y,z,side=0)=>pen(x,y,axis+z,side);
const mirror=(d,side)=>(x,y,z,X,Y,Z,m)=>side>0?d(x,y,z,X,Y,Z,m):d(-X,y,z,-x,Y,Z,m);
function fit(s,f,d,kind,l,bay,tag){
 return s.add(kind,stock(gauges(d.take(),kind)),f,l,{bay,tag});
}

// Only pour where the city's kerb and its lowered, rounded corners leave
// space. peek() lends its arrays until the next part is inspected.
function plinth(s,f){
 const d=at(0,0,0),existing=[];
 const pad=d(48.55,0,-5,62.95,.15,5,5);
 for(const n of s.nodes){
  const b=n.bounds;
  if(n.kind!=='road'||b[4]<=0||b[0]>=pad[3]||b[3]<=pad[0]||b[2]>=pad[5]||b[5]<=pad[2])continue;
  for(const a of n.peek())if(a[4]>0&&a[0]<pad[3]&&a[3]>pad[0]&&a[2]<pad[5]&&a[5]>pad[2])existing.push(a.slice());
 }
 s.add('road',merge(stock(d.take(),existing)),null,0,{pinned:true,tag:'Library footing'});
 // Strip footings run directly under the pier lines. The stone deck
 // spans the gaps, avoiding a buried, solid metre of masonry.
 for(const [x,X,r,mid,deck] of [[45.95,48.55,5.975,46.75,levels[0]],[48.55,62.95,5,54.65,1.15]]){
  for(const [b,t,m] of [[.15,.4,20],[.4,.95,51]]){
   for(const z of [-r,r-.4])d(x,b,z,X,t,z+.4,m);
   for(const u of [x,mid-.2,X-.4])d(u,b,.4-r,u+.4,t,r-.4,m);
  }
  d(x,.95,-r,X,deck,r,28);
 }
 d.send(s,'slab',f,0,2,{tag:'Rusticated podium'});
 // Flush border, matched stone field and a dark longitudinal band to
 // lead the eye from the double doors to the first flight.
 const band=at(48.55,1.15,0,3);
 for(const side of [-1,1]){
  const b=mirror(band,side);
  for(const [a,A,m] of [[1.1,1.2,43],[1.2,1.25,55],[1.25,1.4,28],[1.4,4.3,45],[4.3,4.425,43],[4.425,5,28]]){
   const strip=b(a,0,-14.4,A,.05,0,m);
   if(m===55)strip[8]=.06;
  }
 }
 band.send(s,'slab',f,0,2,{tag:'Reading room terrazzo'});
 // A flush compass rose below the overlook. Fit the field to the points
 // instead of laminating a second walking surface onto the floor.
 const rose=at(55.75,1.15,0);
 const edge=[0,.025,.075,.15,.25,.375,.525,.7,.9];
 for(let j=0;j<8;j++){
  const r=edge[8-j];
  for(const sign of [-1,1]){
   const a=sign>0?edge[j]:-edge[j+1],b=sign>0?edge[j+1]:-edge[j];
   rose(-r,0,a,0,.05,b,sign<0?43:63);
   rose(0,0,a,r,.05,b,sign<0?63:43);
  }
 }
 const points=merge(rose.take());
 d(48.55,1.15,-1.1,62.95,1.2,1.1,28);
 s.add('slab',points.concat(merge(stock(d.take(),points))),f,0,{bay:2,tag:'Meridian compass inlay'});
}
// Effective strengths in MPa at the bed joints. Outer and inner piers
// share each line, but the central girders carry the larger tributary.
const pierStrength=[
 [[4.8,5.5],[5.7,5.5],[5.5,5.1]],
 [[3.2,3.3],[4,3.6],[3.6,3.3]],
 [[.8,1.2],[1.5,1.7],[1.1,1.6]]
];
function structure(s,f){
 for(let l=0;l<3;l++){
  const h=levels[l+1]-levels[l],d=at(0,levels[l],0);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
   const x=xs[i],z=zs[j],bay=Math.min(i,1)+2*Math.min(j,2);
   const top=h-.25;
   d(x-.2,0,z-.2,x+.2,top,z+.2,6);
   const strength=pierStrength[l][i][j===0||j===3?0:1]*1e6;
   d.send(s,'post',f,l,bay,{strength,tag:'Library pier'});
   // Where the balcony stops short, the through pier has its own
   // bearing block. Both halves retain a physical seat after a cut.
   if(!l&&i!==1){
    d(x-.2,top,z-.2,x+.2,h,z+.2,6);
    d.send(s,'beam',f,1,bay,{tag:'End pier bearing block'});
   }
   if(i===1&&(j===1||j===2)){
    d(x-.2375,0,z-.2375,x+.2375,.275,z+.2375,40);
    d(x-.225,.275,z-.225,x+.225,1.025,z+.225,8);
    d(x-.2375,1.025,z-.2375,x+.2375,1.0875,z+.2375,55);
    d(x-.225,1.0875,z-.225,x+.225,top-.225,z+.225,28);
    d(x-.275,top-.225,z-.275,x+.275,top,z+.275,51);
    const core=at(x,levels[l],z);
    core(-.2,0,-.2,.2,top,.2,6);
    s.add('trim',stock(gauges(d.take(),'trim'),core.take()),f,l,{bay,tag:'Wainscoted pier'});
   }
  }
  // One diaphragm per structural bay. Leave the whole half-landing and
  // both returns open, with a second void over the reading tables.
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
   const x=i?54.65:48.55,X=i?62.95:54.65,z=j?zs[j]:-5,Z=j===2?5:zs[j+1];
   const panel=(a,b,A,B)=>{
    d(a,h-.25,b,A,h-.225,B,12);
    d(a,h-.225,b,A,h-.05,B,6);
    d(a,h-.05,b,A,h,B,l===2?43:9);
   };
   if(!i&&j===1&&l===2){
    panel(x,z,50.25,Z);panel(53.15,z,X,Z);
    panel(50.25,z,53.15,-1.5);panel(50.25,1.5,53.15,Z);
   }else if(!i&&!l){
    if(j!==1)panel(48.95,j?2.65:-4.6,54.45,j?4.6:-2.65);
    panel(54.45,z,X,Z);
   }else if(i&&l<2){
    panel(x,z,foot,Z);
    if(j!==1)panel(foot,j?well:z,back,j?Z:-well);
    if(l)panel(back,z,X,Z);
   }else panel(x,z,X,Z);
   d.send(s,'slab',f,l+1,i+2*j,{tag:l===2?'Slate roof deck':i?'Grand stair opening':l?'Archive floor':'Reading balcony'});
  }
 }
}

// Guards are set back from the walkable edge. Newels, intermediate bars
// and the continuous timber cap have separate cut faces.
function guard(d,x,z,len){
 d(x,0,z-.05,x+len,.095,z+.05,40);
 d(x,.945,z-.0375,x+len,1.0125,z+.0375,55);
 d(x,1.0125,z-.0625,x+len,1.075,z+.0625,8);
 const n=Math.ceil(len/.255);
 for(let j=0;j<=n;j++){
  const u=x+.05+(len-.1)*j/n,r=j%4&&j!==n?.01875:.0375;
  d(u-r,.095,z-r,u+r,.945,z+r,29);
 }
}
function galleries(s,f,l){
 const y=levels[l];
 for(const side of [-1,1]){
  const d=at(0,y,0);
  guard(d,foot,side*3.225,back-foot-.0625);
  d.send(s,'trim',f,l,side<0?1:5,{tag:'Gallery guard'});
  if(l!==1)continue;
  guard(d,48.95,side*2.725,5.5);
  const a=side>0?2.55:-2.65;
  d(48.95,-.275,a,54.45,0,a+.1,40);
  d(48.95,-.3125,side*2.65-.075,54.45,-.275,side*2.65+.075,55);
  fit(s,f,d,'trim',1,side<0?0:4,'Balcony fascia and balusters');
 }
 const d=at(l===1?54.325:57.075,y,0,3);
 if(l===1){
  guard(d,-1.9,-.2,3.8);
  d(-2.55,-.25,-.125,2.55,0,.025,40);
  d(-1.875,-.325,-.125,1.875,-.25,.05,55);
 }else guard(d,-1.375,0,2.75);
 d.send(s,'trim',f,l,2,{tag:l===1?'Reading room overlook':'Archive stair guard'});
}
function staircase(s,f,l){
 const y=levels[l],rise=(levels[l+1]-y)/22;
 // A broad central run and twin outward returns. The 1.95 m deep turn
 // is one continuous stone surface. No rails run across the turn.
 for(const flight of [0,-1,1]){
  const a=flight<0?-well:flight>0?1.4:-1.35,b=flight<0?-1.4:flight>0?well:1.35;
  const d=at(0,y,0);
  for(let i=0;i<11;i++){
   const x=foot+.3*(flight?10-i:i),t=(i+1+(flight?11:0))*rise;
   d(x,!l&&!flight?0:Math.max(0,t-rise-.075),a,x+.3,t-.05,b,6);
   const nose=flight?x+.2625:x;
   d(flight?x:x+.0375,t-.05,a,flight?x+.2625:x+.3,t,b,28);
   d(nose,t-.05,a,nose+.0375,t,b,55)[8]=.12;
   for(const z of [a+.0625,b-.0625]){
    // The renderer forms a continuous incline from each pressed iron
    // profile. The pickets meet its low end on the same lattice plane.
    if(!(i%2)){
     const h=t+.8375,n=i===10?1:2;
     const bar=d(flight?x+.3-n*.3:x,h,z-.0375,flight?x+.3:x+n*.3,h+rise*n+.075,z+.0375,29);
     bar[10]=flight?6:5;
     // A 3.5 mm wall around the tube, not a solid wedge of iron.
     bar[8]=4*.0035*(.075-.0035)*Math.hypot(.3,rise)/(.3*.075*(rise*n+.075));
     const end=i===0||i===10,r=end?.05:.025,u=flight?x+.3-r:x+r;
     d(u-r,t,z-r,u+r,h,z+r,end?55:29)[8]=end?.14:.28;
    }
   }
  }
  s.add('stair',gauges(d.take(),'trim'),f,l,{bay:3,tag:flight?'Marble return flight':'Grand central flight'});
 }
 const d=at(0,y+11*rise,0);
 d(turn,-.225,-well,62.4,-.05,well,6);
 d(turn,-.05,-well,62.4,0,well,28);
 d.send(s,'stair',f,l,3,{tag:'Half landing'});
 for(const side of [-1,1]){
  guard(d,turn,side*3.075,1.8125);
  d.send(s,'trim',f,l,3,{tag:'Landing balustrade'});
 }
 const rail=at(62.325,y+11*rise,0,3);
 guard(rail,-3.15,0,6.3);
 rail.send(s,'trim',f,l,3,{tag:'Landing rail'});
}

// A pair of panelled file cupboards carries the first landing. Their
// closed ends screen the low soffit without narrowing either side aisle.
function landingBase(s,f){
 const d=at(turn,levels[0],0,3),top=2.0625-.225;
 d(-well,0,-1.95,well,.15,0,20);
 d(-well,.15,-1.95,well,top-.1375,-1.875,8);
 d(-well,top-.1375,-1.95,well,top,0,28);
 for(const k of [-1,1]){
  const p=mirror(d,k);
  for(const a of [1.35,well-.15])p(a,.15,-1.875,a+.15,top-.1375,0,51);
  for(const a of [1.5,2.25]){
   p(a,.15,-.125,a+.75,top-.1375,0,40);
   p(a+.0625,.25,0,a+.6875,top-.2375,.0375,8);
   const u=a===1.5?2.1:2.3625;
   p(u,.775,.0375,u+.0375,1.075,.0875,55);
  }
 }
 d.send(s,'wall',f,0,3,{tag:'Under-stair file cupboards'});
}

// A true arched opening. Each course stops at the glass, and the projecting
// archivolt follows the same chord as the masonry behind it. The shade is
// behind the sash, inside the deep reveal, clear of the gallery floor.
function windowBay(s,f,d,l,bay,w,seed,tall=false,door=false){
 const h=levels[tall?2:l+1]-levels[l]-.25;
 const e=w/2,r=door?1.675:Math.min(e-.275,1.475);
 const sill=door?3.45:.9,head=h-.425-(tall?r:0);
 if(!door){
  d(-e,0,-.2,e,sill-.125,.2,51);
  d(-e,sill-.125,-.2,e,sill,.35,28);
  d(-e+.05,0,-.25,e-.05,.1875,-.2,40);
  d(-e+.05,.1875,-.225,e-.05,.2375,-.2,9);
  d(-r,.1875,.2,r,sill-.25,.225,28);
 }
 for(const sign of [-1,1]){
  const p=mirror(d,sign);
  p(r,door?0:sill,-.2,e,head,.2,28);
  p(r,door?0:sill,.2,r+.1375,head,.275,51);
  p(r+.0375,head-.1375,.275,e,head,.3375,28);
 }
 const crown=[];
 if(tall){
  const n=door?14:10;
  for(let j=0;j<n;j++){
   const a=head+r*j/n,b=head+r*(j+1)/n;
   const t=r*Math.sqrt(1-((j+.5)/n)**2);
   crown.push([t,a,b]);
   for(const sign of [-1,1]){
    const p=mirror(d,sign);
    p(t,a,-.2,e,b,.2,28);
    p(t,a,.2,Math.min(e,t+.1875),b,.3,j%3?51:28);
   }
  }
  d(-e,head+r,-.2,e,h,.2,28);
  d(-.15,head+r-.225,.2,.15,head+r+.2125,.375,28);
 }else{
  d(-e,head,-.2,e,h,.2,28);
  d(-e,head,.2,e,head+.125,.3,51);
 }
 const wall=d.send(s,'wall',f,l,bay,{tag:door?'Portal surround':tall?'Limestone arcade':'Recessed window bay'});
 // Dark perimeter channel, bronze meeting rails and separate panes.
 const panes=door?5:tall?3:2;
 d(-r,sill,-.0875,r,sill+.075,.0625,55);
 d(-r,head-.075,-.0875,r,head,.0625,55);
 for(let i=0;i<=panes;i++){
  const u=-r+(2*r-.075)*i/panes;
  d(u,sill+.075,-.0875,u+.075,head-.075,.0625,29);
  if(tall)d(u+.025,sill,.0625,u+.05,head,.0875,55);
 }
 const rails=tall&&!door?[3.95,2.475]:[head-.6375];
 for(const y of rails)d(-r,y,-.075,r,y+.075,.05,55);
 d(-r,sill+.075,-.025,r,head-.075,0,10);
 if(tall){
  for(const [t,a,b] of crown)d(-t,a,-.025,t,b,0,10);
  d(-.0375,head,0,.0375,head+r,.0625,55);
 }
 sash(s,d,f,l,bay,wall).tag=tall?'Arched bronze sash':'Bronze sash';
 if(door)return;
 // The big reading room lights have adjustable slats on paired tapes.
 // Shorter archive windows use lined roll shades with a weighted hem.
 d(-r,head-.075,-.2,r,head,-.0875,40);
 const n=tall?8+seed%6:3+seed%7,low=head-.075-n*.0875;
 if(tall){
  for(const a of [-r+.15,r-.1625])d(a,low,-.1625,a+.0125,head-.075,-.15,46)[8]=.11;
  for(let i=0;i<n;i++){
   const b=low+i*.0875;
   d(-r+.025,b,-.15,r-.025,b+.0625,-.1125,39)[8]=.05;
  }
 }else{
  d(-r+.0375,low,-.15,r-.0375,head-.075,-.125,39)[8]=.07;
  d(-r+.025,low+.05,-.175,r-.025,low+.075,-.15,46)[8]=.1;
 }
 d(-r+.025,low-.0375,-.1875,r-.025,low,-.1125,8);
 d.send(s,'trim',f,l,bay,{tag:tall?'Venetian blind':'Linen roller shade'});
}
function entrance(s,f){
 const d=at(48.75,levels[0],0,3);
 d(-1.675,2.975,-.2,1.675,3.45,.225,55)[8]=.055;
 d(-1.65,3.0125,.225,1.65,3.4,.275,35)[8]=.065;
 const name=sign(d,'MERIDIAN',0,3.0875,.275,.0375,41,2,.025);
 hang(s,s.add('trim',merge(gauges(d.take(),'trim')),f,0,{bay:2,tag:'Meridian transom'}),3,name);
 for(const side of [-1,1]){
  // Each leaf is swung ninety degrees out onto the portico. The pulls
  // and the three hinge straps sit outside the 2.85 m clear opening.
  const p=mirror(d,side);
  p(1.5875,0,-.2,1.675,2.975,.25,55);
  p(1.5,.0375,.25,1.5875,.5,1.8375,55);
  p(1.5,2.775,.25,1.5875,2.925,1.8375,55);
  for(const z of [.25,1.7375])p(1.5,.5,z,1.5875,2.775,z+.1,55);
  p(1.525,.5,.35,1.55,2.775,1.7375,10);
  p(1.475,.125,.35,1.5,.4125,1.7375,35)[8]=.1;
  for(const h of [.2,1.3625,2.65])p(1.5875,h,.175,1.625,h+.15,.3875,29);
  for(const y of [1,2.4125])p(1.4625,y,.35,1.6125,y+.0875,1.7375,55);
  p(1.425,.875,1.625,1.5,1.475,1.6875,55);
  p(1.425,1.4125,1.6875,1.5,1.475,1.7875,55);
  fit(s,f,d,'sash',0,2,'Open bronze entrance leaf');
  const x=2.15*side;
  d(x-.1375,1.55,.325,x+.1375,2.675,.4,29);
  d(x-.1125,1.675,.4,x+.1125,2.5625,.6,18)[10]=4;
  for(const y of [1.6,2.5625])d(x-.15,y,.4,x+.15,y+.075,.625,55);
  d(x-.0125,1.675,.6,x+.0125,2.5625,.625,55);
  s.add('trim',gauges(d.take(),'fixture'),f,0,{bay:2,tag:'Portal lantern'});
 }
}
function elevations(s,f){
 for(const sign of [-1,1]){
  const west=sign<0,end=(z,l)=>at(west?48.75:62.75,levels[l],z,west?3:1);
  const side=(x,l)=>at(x,levels[l],sign*4.8,west?2:0),k=west?0:4;
  for(let j=0;j<3;j++){
   const z=(zs[j]+zs[j+1])/2,w=zs[j+1]-zs[j]-.4,bay=2*j+(west?0:1);
   windowBay(s,f,end(z,0),0,bay,w,j+bay,true,west&&j===1);
   windowBay(s,f,end(z,2),2,bay,w,j+bay+3);
  }
  for(let i=0;i<5;i++){
   const first=i<2,w=first?2.75:7.7/3,x=first?50.325+i*w:54.85+(i-1.5)*w;
   const bay=first?k:k+1;
   windowBay(s,f,side(x,0),0,bay,w,i+k,first);
   if(!first)windowBay(s,f,side(x,1),1,bay,w,i+k+2);
   windowBay(s,f,side(x,2),2,bay,w,i+k+4);
  }
  for(const face of [...zs.map(z=>end(z,0)),...xs.map(x=>side(x,0))]){
   face(-.2,0,.2,.2,.65,.35,20);
   face(-.2,.65,.2,.2,7.75,.325,28);
   face(-.2,7.75,.2,.2,8,.35,51);
   face.send(s,'trim',f,0,k,{tag:'Giant order pilaster'});
   face(-.2,8.25,.2,.2,11.95,.325,28);
   face.send(s,'trim',f,2,k,{tag:'Archive pilaster'});
  }
 }
 entrance(s,f);
}

function column(s,f,z){
 const d=at(46.75,levels[0],z,3),outer=Math.abs(z)>3;
 const square=(r,y,Y,m)=>d(-r,y,-r,r,Y,r,m);
 // Keep the inboard plinth clear of the open bronze door leaves.
 square(outer?.6:.525,0,.1875,20);square(.5,.1875,.55,28);
 square(outer?.575:.525,.55,.6375,51);
 cylinder(d,0,.6375,0,.51,.1375,28,10);
 cylinder(d,0,.775,0,.4375,.1,51,8);
 // Match the flutes across the drum joint. The upper drum and capital
 // are keyed into the lintel so they fall with it when the foot fails.
 const joint=3.35;
 function drum(b,t){
  for(let i=-16;i<=16;i++){
   const u=i*.025,theta=Math.asin(u/.4125);
   const groove=.038*(.5+.5*Math.cos(16*theta));
   const r=Math.sqrt(.4125**2-u*u)-groove;
   d(u-.0125,b,-r,u+.0125,t,r,28);
  }
 }
 drum(.875,joint);
 s.add('post',merge(d.take()),f,0,{bay:outer?z<0?0:4:2,
  strength:outer?1.6e6:2e6,tag:'Fluted limestone column'});
 drum(joint,6.4375);
 cylinder(d,0,6.4375,0,.45,.075,51,10);
 cylinder(d,0,6.5125,0,.475,.0625,28,10);
 square(.3875,6.575,6.75,51);
 square(.4625,6.75,6.975,28);
 square(.525,6.975,7.0375,51);
 square(.5875,7.0375,7.125,28);
 square(.6375,7.125,7.275,28);
 // Splay the acanthus from the neck on all four faces. The paired
 // scrolls turn out over the leaves and cast a shadow below the abacus.
 for(const k of [-1,1]){
  const p=mirror(d,k);
  for(const i of [-1,0,1]){
   const u=.2125*i;
   for(const cross of [false,true]){
    const leaf=(a,b,r,A,B,R)=>cross?p(r,b,a,R,B,A,28):
     d(a,b,k<0?-R:r,A,B,k<0?-r:R,28);
    leaf(u-.05,6.575,.3875,u+.05,6.75,.4625);
    leaf(u-.0875,6.675,.4625,u+.0875,6.875,.5125);
    leaf(u-.0375,6.7375,.5125,u+.0375,6.9,.5625);
   }
  }
  for(const face of [-1,1]){
   const relief=(a,b,r,A,B,R,m)=>p(a,b,face<0?-R:r,A,B,face<0?-r:R,m);
   relief(.325,6.7625,.4625,.5875,6.975,.575,28);
   relief(.3625,6.725,.4625,.55,6.7625,.575,28);
   relief(.3625,6.8,.575,.55,6.95,.6,51);
   relief(.4125,6.8375,.6,.5,6.9125,.6375,28);
  }
 }
 return merge(stock(d.take()));
}

// Three lintels share the library's pier grid. Each owns the carved
// courses, lettering and slates directly above it, including after it
// punches off its seats. Split the stock at the two real bed joints.
function portico(s,f){
 const capitals=zs.flatMap(z=>column(s,f,z));
 const d=at(48.55,levels[0],0,3);
 d(-5.975,7.275,.2,5.975,7.475,2.525,28);
 d(-6.05,7.475,.2,6.05,7.575,2.625,51);
 d(-5.975,7.575,.2,5.975,8.35,2.5,28);
 d(-5.9,7.575,2.5,5.9,8.35,2.55,35)[8]=.09;
 for(const y of [7.6125,8.2625])d(-5.9,y,2.55,5.9,y+.05,2.5875,55);
 d(-6.025,8.35,.2,6.025,8.5125,2.6,28);
 for(let i=-20;i<=20;i++)d(i*.2875-.075,8.35,2.6,i*.2875+.075,8.5125,2.75,51);
 d(-6.1375,8.5125,.2,6.1375,8.7,2.8125,28);
 d(-6.2,8.7,.2,6.2,8.775,2.85,55)[8]=.045;
 raised(d,'CIVIC LIBRARY',0,7.7375,2.55,.45,.47,true);
 // Recessed sandstone tablets on either side of the inscription. The
 // carved meander breaks around a gilt, eight-point compass boss.
 for(const k of [-1,1]){
  const p=mirror(d,k);
  p(3.325,7.6875,2.55,5.8,8.2375,2.6,51);
  for(const y of [7.6875,8.1875])p(3.325,y,2.6,5.8,y+.05,2.7,28);
  for(const u of [3.325,3.775,4.9,5.35]){
   p(u,7.7375,2.6,u+.0625,8.125,2.675,28);
   p(u+.0625,8.0625,2.6,u+.3875,8.125,2.675,28);
   p(u+.325,7.8,2.6,u+.3875,8.0625,2.675,28);
   p(u+.125,7.8,2.6,u+.325,7.8625,2.675,28);
   p(u+.125,7.8625,2.6,u+.1875,8,2.675,28);
  }
  const mid=4.5625;
  for(const sign of [-1,1]){
   const x=mid+sign*.1125;
   for(const y of [7.8125,8.0125])p(x-.05,y,2.6,x+.05,y+.1,2.7,28);
  }
  p(mid-.05,7.7375,2.6,mid+.05,8.1875,2.725,28);
  for(const x of [mid-.2375,mid+.05])p(x,7.9125,2.6,x+.1875,8.0125,2.725,28);
  p(mid-.0625,7.9,2.725,mid+.0625,8.025,2.775,55)[10]=5;
 }
 // An open folio, chased page edges and a pair of laurel sprays.
 d(-.0625,9,2.55,.0625,9.8125,2.775,55);
 for(const k of [-1,1]){
  const p=mirror(d,k);
  for(let j=0;j<8;j++){
   const x=.0625+j*.1375,y=9.025+.15*Math.sin((j+.5)*.32);
   p(x,y,2.55,x+.1375,y+.075,2.7375,55);
   p(x,y+.075,2.55,x+.1375,y+.7125,2.6875,28);
   if(j>0&&j<7)for(const v of [.3,.45])p(x,y+v,2.6875,x+.1375,y+v+.025,2.7,51);
  }
  for(let j=0;j<7;j++){
   const u=1.275+j*.2625,h=9.025+.008*j*j;
   p(u,h,2.55,u+.275,h+.05,2.6375,55);
   p(u+.025,h+.05,2.55,u+.15,h+.2125,2.675,28);
   p(u+.15,h-.075,2.55,u+.275,h,2.675,28);
  }
 }
 const stone=capitals.concat(merge(stock(gauges(d.take(),'trim'))));
 const joints=[-6.25,zs[1],zs[2],6.25].map(z=>Math.round((axis+z)*80));
 for(const bay of [-1,0,1]){
  const left=joints[bay+1],right=joints[bay+2];
  const runs=[],bands=[];
  for(const a of stone){
   if(a[5]<=left||a[2]>=right)continue;
   const q=a.slice();q[2]=Math.max(q[2],left);q[5]=Math.min(q[5],right);
   runs.push(q);
  }
  // A continuous slate pitch over cuttable raking courses. Each
  // surviving band stops exactly at the first missing lattice row.
  const lo=bay?8.775:9.95,hi=bay?9.95:10.65,start=bay?5.725:2.15,end=bay?2.15:0;
  const ring=(a,b,y,l,r)=>[48.55-r,levels[0]+y,axis+a,48.55-l,axis+b];
  function incline(edge,l,r,m){
   const first=runs.length,n=bay?32:20;
   for(let j=0;j<n;j++){
    const [a,b]=edge(start+(end-start)*(j+.5)/n);
    d(a,lo+(hi-lo)*j/n,l,b,lo+(hi-lo)*(j+1)/n,r,m);
   }
   runs.push(...d.take());
   bands.push({first,end:runs.length,low:ring(...edge(start),lo,l,r),high:ring(...edge(end),hi,l,r)});
  }
  if(!bay){
   d(-2.15,8.775,.275,2.15,9.95,2.55,51);
   runs.push(...d.take());
  }
  incline(u=>bay<0?[-u,-2.15]:bay?[2.15,u]:[-u,u],.275,2.55,51);
  for(const k of bay?[bay]:[-1,1]){
   const side=(a,b)=>k<0?[-b,-a]:[a,b];
   incline(u=>side(u,u+.375),.275,2.8,28);
   incline(u=>side(u+.375,u+.5125),.2,2.825,43);
  }
  if(!bay){
   d(-.5125,10.65,.2,.5125,10.7375,2.825,43);
   runs.push(...d.take());
  }
  const slab=s.add('slab',runs,f,1,{bay:2+2*bay,tag:'Dentilled portico entablature and raking pediment'});
  slab.stock=true;slab.surface=slateProfile(slab,{bands});
  // Only the 96 mm continuous bed transfers bending across the joint.
  slab.girder=.096;
 }
}
function roof(s,f){
 // Continuous string course at the archive floor. Mitred returns meet
 // at the corners without a second mass of stone inside the joint.
 for(const [x,z,side,w] of [[48.75,0,3,4.8],[62.75,0,1,4.8],[55.75,-4.8,2,7],[55.75,4.8,0,7]]){
  const d=at(x,levels[2],z,side);
  const course=(b,t,r,m)=>{
   const a=w+(side%2?r:.2);
   const strip=d(-a,b,.2,a,t,r,m);
   if(m===24)strip[8]=.032;
  };
  course(-.25,-.175,.35,51);course(-.175,0,.4,28);
  d.send(s,'trim',f,2,2,{tag:'Archive string course'});
  const h=levels[3]-levels[2];
  course(h-.25,h-.15,.3875,51);
  course(h-.15,h,.525,28);
  course(h,h+.0625,.55,24);
  const e=w+(side%2?.2:-.0875);
  d(-e,h,-.0875,e,h+.4375,.2,28);
  const c=w+(side%2?.25:-.125);
  d(-c,h+.4375,-.125,c,h+.5125,.25,43);
  d.send(s,'trim',f,3,2,{tag:'Copper drip and coping'});
 }
 // The east eave discharges to two rain heads behind the pilasters.
 const gutter=at(62.75,levels[3],0,1);
 gutter(-5.25,-.075,.55,5.25,-.0375,.725,24)[8]=.06;
 gutter(-5.25,-.0375,.6875,5.25,.1,.725,24)[8]=.06;
 gutter(-5.25,-.0375,.55,5.25,.0625,.5875,24)[8]=.06;
 gutter.send(s,'trim',f,3,3,{tag:'Copper box gutter'});
 for(const k of [-1,1]){
  const pipe=at(62.75,0,k*4.8,1);
  pipe(-.1375,13.075,.525,.1375,13.325,.75,24)[8]=.043;
  pipe(-.0625,.4375,.5,.0625,13.075,.625,24)[8]=.054;
  pipe(-.075,.325,.5,.075,.4375,.8,24)[8]=.068;
  for(const y of [2,5.5,9.65,12.75])pipe(-.0875,y,.325,.0875,y+.0625,.5,55);
  pipe.send(s,'trim',f,0,k<0?1:5,{tag:'Rainwater leader'});
 }
 const d=at(51.7,levels[3],0);
 // Daylight reaches the maps through a hipped glass lantern. A clear
 // opening in the roof below follows the inside of the stone curb.
 for(const side of [-1,1]){
  const p=mirror(d,side);
  p(1.45,0,-1.65,1.6,.275,1.65,28);
  p(0,0,1.5,1.45,.275,1.65,28);
  p(0,0,-1.65,1.45,.275,-1.5,28);
 }
 for(let i=0;i<8;i++){
  const a=1.6-i*.15,b=a+.05,y=.275+i*.1;
  for(const sign of [-1,1]){
   const p=mirror(d,sign);
   p(a-.15,y-(i?.0375:0),-b,a,y+.1,b,10);
   p(0,y-(i?.0375:0),b-.15,a-.15,y+.1,b,10);
   p(0,y-(i?.0375:0),-b,a-.15,y+.1,-b+.15,10);
   for(const z of [b-.15,-b])p(a-.15,y+.1,z,a,y+.15,z+.15,55);
  }
 }
 d(-.4,1.025,-.45,.4,1.175,.45,35)[8]=.09;
 s.add('sash',merge(gauges(d.take(),'sash')),f,3,{bay:2,tag:'Map gallery lantern'});
}

function plazaLamp(s,x,z){
 const d=at(x,.15,z);
 function tier(r,b,t,m){d(-r,b,-r,r,t,r,m);}
 tier(.25,0,.1625,20);tier(.175,.1625,.5125,29);
 tier(.125,.5125,.6375,55);tier(.075,.6375,3.175,29);
 tier(.1125,3.175,3.3125,55);tier(.225,3.3125,3.4,29);
 tier(.1875,3.4,3.975,18);
 for(const i of [-1,1])for(const k of [-1,1]){
  const u=i*.2,v=k*.2;
  d(u-.0125,3.4,v-.0125,u+.0125,3.975,v+.0125,29);
 }
 tier(.2625,3.975,4.0625,29);tier(.175,4.0625,4.15,35);
 tier(.1125,4.15,4.2125,35);tier(.0375,4.2125,4.3625,55);
 const a=gauges(d.take(),'fixture');
 for(const q of a)if(q[6]===20)q[8]=1;
 s.add('prop',a,null,0,{tag:'Plaza standard'});
}
function garden(s,sign){
 const d=at(45.75,.15,sign*8.525,sign<0?0:2);
 // The granite bench faces the steps. A gap below the seat reveals its
 // two flared pedestals and the shadows of the cast armrests.
 for(const k of [-1,1]){
  const a=1.075*k;
  d(a-.2,0,-.2625,a+.2,.1,.2625,20);
  d(a-.125,.1,-.225,a+.125,.3625,.225,28);
  for(const u of [-.2,.2])d(a-.025,.5,u-.025,a+.025,.7125,u+.025,29);
  d(a-.0375,.7125,-.2375,a+.0375,.7625,.2375,55);
 }
 d(-1.4,.3625,-.3125,1.4,.475,.3125,28);
 d(-1.35,.475,-.2875,1.35,.5,.2875,20);
 s.add('furniture',gauges(d.take(),'trim'),null,0,{tag:'Carved stone bench'});
 d(-2,0,-1.65,2,.1125,-.6375,20);
 d(-1.9375,.1125,-1.6,1.9375,.475,-.6875,51);
 for(const v of [-1.65,-.7625])d(-2,.475,v,2,.575,v+.125,28);
 for(const u of [-2,1.875])d(u,.475,-1.525,u+.125,.575,-.7625,28);
 d(-1.875,.475,-1.525,1.875,.5375,-.7625,2);
 for(let j=0;j<13;j++){
  const u=-1.82+.28*j,r=.1875+.1*hash(j,sign,0),y=.75+.3*hash(j,sign,1);
  d(u,.5375,-1.15-r,u+.28,y,-1.15+r,j%3?58:14);
  d(u+.05,y,-1.1-r,u+.2375,y+.1,-1.2+r,j%3?14:58);
  if(j%2)d(u+.0875,y+.1,-1.25,u+.175,y+.175,-1.1375,j%3?38:39)[8]=.06;
 }
 d.send(s,'prop',null,0,-1,{tag:'Limestone rose bed'});
}
function flag(s){
 const d=at(47.35,.15,-6.85,3);
 d(-.4,0,-.4,.4,.1875,.4,20);d(-.2875,.1875,-.2875,.2875,.6375,.2875,28);
 d(-.1625,.6375,-.1625,.1625,.7625,.1625,55);
 d(-.0625,.7625,-.0625,.0625,7.525,.0625,54)[8]=.14;
 d(-.05,7.525,-.05,.05,9.425,.05,54)[8]=.14;
 d(-.0875,9.425,-.0875,.0875,9.55,.0875,55);
 d(-.025,1.35,.0875,.025,9.35,.1125,39);
 for(const h of [1.3,9.35])d(-.0375,h,.05,.0375,h+.05,.1375,55);
 // Stitched tricolour. Each fold shares a short return with the next,
 // so the flag can tear progressively from the free edge.
 let prev=0;
 for(let j=0;j<12;j++){
  const x=-.05-j*.1625,z=Math.round(8*Math.sin(j*.69))/80,y=8.025-j*.0125;
  for(const [b,t,m] of [[0,.325,35],[.325,.7,39],[.7,1.025,33]]){
   d(x-.1625,y+b,z,x,y+t,z+.025,m)[8]=.015;
   if(z!==prev)d(x,y+b,Math.min(prev,z),x+.0125,y+t,Math.max(prev,z)+.025,m)[8]=.015;
  }
  prev=z;
 }
 fit(s,null,d,'trim',0,-1,'Civic flag and halyard');
}
function plaza(s,f){
 const d=at(0,0,0);
 d(42,0,-11,48.55,.1,11,5);
 // Flush inlaid paving, including the two garden courts.
 for(const k of [-1,1]){
  const band=at(42,.1,0,3),p=mirror(band,k);
  for(const [a,b,m] of [[0,1.1,28],[1.1,1.2,43],[1.2,5.825,21],[5.825,5.975,20],[5.975,10.7,28],[10.7,11,20]]){
   p(a,0,-6.55,b,.05,0,m);
  }
  band.send(s,'road',null,0,-1,{pinned:true,tag:'Plaza paving'});
 }
 d.send(s,'road',null,0,-1,{pinned:true,tag:'Plaza bed'});
 for(let j=0;j<6;j++){
  const x=44+j*.325,h=.15+(j+1)*.175,r=5.975-j*.1,bottom=Math.max(.15,h-.2);
  d(x,bottom,-r,x+.0875,h-.0625,r,51);
  d(x,h-.0625,-r,x+.325,h,r,28);
  // Closed cheeks and sandstone stringers carry the nosings. A breach
  // exposes the voids under the treads and the next supporting rib.
  for(const z of [-r+.075,...zs,0,r-.075]){
   d(x+.0875,.15,z-.075,x+.325,h-.0625,z+.075,51);
   d(x,.15,z-.075,x+.0875,bottom,z+.075,51);
  }
 }
 d.send(s,'stair',f,0,2,{tag:'Great limestone steps'});
 for(const k of [-1,1]){
  garden(s,k);plazaLamp(s,42.75,k*5.9);
 }
 flag(s);
}

// Cloth, calf and marbled boards. Numbered sets use the same tooling
// on consecutive spines. Individual volumes keep their own cut faces.
const cloth=[35,26,33,63,8,38,40,57,33,32,35,30,48,62,56,23];
function stack(s,f,x,z,side,l,w,seed,rows=7){
 const d=at(x,levels[l],z,side),r=w/2,h=.15+rows*.35;
 d(-r,0,0,r,.15,.35,40);
 d(-r,.15,0,r,h,.0375,8);
 for(const a of [-r,r-.0625]){
  d(a,.15,.0375,a+.0625,h,.35,40);
  d(a+.0125,.15,.35,a+.05,h,.3625,9);
 }
 d(-r-.025,h,-.0125,r+.025,h+.0875,.3875,9);
 d(-r,h+.0875,0,r,h+.125,.35,40);
 for(let j=0;j<rows;j++){
  const y=.15+j*.35,flat=(seed+j)%4===0;
  d(-r+.0625,y,.0375,r-.0625,y+.0375,.35,9);
  const end=r-.075-(flat?.325:0);
  const set=cloth[(seed+j*3)%cloth.length];
  let u=-r+.075;
  for(let k=0;u<end-.006;k++){
   const t=hash(seed,j,k),bound=k>=2&&k<6;
   const m=bound?set:cloth[(seed+j*3+k+Math.floor(t*5))%cloth.length];
   let a=u+(bound?.075:(4+Math.floor((l===2?8:6)*t))/80);
   if(end-a<.0375)a=end;
   const v=bound?.3125:.2625+.0625*hash(j,k,seed);
   const b=y+(bound?.3125:.225+.1125*hash(j,seed,k));
   d(u,y+.0375,.0375,a,b,v,m)[8]=Math.min(1,430/density[m]);
   if(bound){
    d(u+.0125,b-.0875,v,a-.0125,b-.075,v+.0125,55)[10]=5;
    d(u+.0125,y+.075,v,a-.0125,y+.1,v+.0125,57);
   }else if((k+j)%4===2&&a-u>.0625){
    d(u+.0125,b-.125,v,a-.0125,b-.0875,v+.0125,j%2?57:55)[8]=.15;
   }
   u=a;
  }
  if(flat)for(let k=0;k<4;k++){
   const a=end+.0125+.0125*(k%2),b=y+.0375+.0625*k;
   d(a,b,.05,a+.2875,b+.05,.3,57);
   d(a,b,.3,a+.2875,b+.05,.325,cloth[(seed+j+k)%cloth.length])[8]=.1;
   d(a,b+.05,.05,a+.2875,b+.0625,.325,40);
  }
  if(j%3===1){
   d(-.15,y,.35,.15,y+.0375,.3625,55)[10]=6;
   d(-.1125,y+.0125,.3625,.1125,y+.025,.375,57);
  }
 }
 d.send(s,'furniture',f,l,z<0?0:4,{tag:l===2?'Archive bindings':'Walnut book stacks'});
}
function banker(s,f,d,x,y,z,bay){
 const brass=(a,b,c,A,B,C)=>{d(x+a,y+b,z+c,x+A,y+B,z+C,55)[10]=6;};
 cylinder(d,x,y,z,.1125,.025,55,7);
 cylinder(d,x,y+.025,z,.075,.025,55,5);
 brass(-.0375,.05,-.0375,.0375,.1125,.0375);
 brass(-.01875,.1125,-.01875,.01875,.3,.01875);
 brass(-.0375,.3,-.0375,.0375,.3375,.0375);
 brass(-.2125,.3375,-.025,.2125,.3625,.025);
 for(const k of [-1,1]){
  const a=k*.2;
  brass(a-.0125,.3625,-.025,a+.0125,.4625,.025);
  brass(a-.0125,.4625,-.0375,a+.0125,.4875,.0375);
 }
 // Keep the opal core, luminous emerald lip and darker rolled glass
 // separate. Unmarked green glass stays lit throughout the signal cycle.
 d(x-.1625,y+.3625,z-.0875,x+.1625,y+.3875,z+.0875,18)[10]=3;
 for(const [r,b,t,m] of [[.1125,.3875,.425,53],[.1125,.425,.4625,35],
  [.1,.4625,.4875,35],[.075,.4875,.5125,35],[.0375,.5125,.525,35]]){
  d(x-.1875,y+b,z-r,x+.1875,y+t,z+r,m)[8]=m===53?.17:.054;
 }
 for(const k of [-1,1]){
  const a=k*.125;
  brass(-.2,.3875,a-.0125,.2,.4,a+.0125);
 }
 brass(.1375,.2,.0625,.15,.3625,.075);
 brass(.125,.1625,.05,.1625,.2,.0875);
 // An independent fitting gives each reading position a light source.
 s.add('furniture',merge(gauges(d.take(),'fixture')),f,0,{bay,tag:'Emerald banker lamp and brass pull'});
}
function folio(d,x,y,z){
 d(x-.2375,y,z-.15,x+.2375,y+.025,z+.15,26);
 for(const a of [x-.225,x+.0125]){
  d(a,y+.025,z-.1375,a+.2125,y+.05,z+.1375,57);
  for(let j=0;j<3;j++)d(a+.0375,y+.05,z-.075+j*.05,a+.175,y+.0625,z-.0625+j*.05,46);
 }
}
function readingTable(s,f,z){
 // Leave a customer aisle at the circulation desk and room to pull a
 // chair away from the desk without backing into the shelves.
 const x0=51.4,d=at(x0,levels[0],z),bay=z<0?0:4;
 for(const k of [-1,1]){
  const a=k*.95;
  d(a-.1125,0,-.5,a+.1125,.1,.5,40);
  d(a-.075,.1,-.375,a+.075,.625,.375,8);
  d(a-.1375,.625,-.5125,a+.1375,.7125,.5125,9);
 }
 d(-.875,.15,-.05,.875,.25,.05,40);
 d(-1.2,.7125,-.6,1.2,.7875,.6,9);
 d(-1.15,.7875,-.575,1.15,.8,.575,8);
 for(const x of [-.6,.6]){
  for(const sign of [-1,1]){
   const v=sign*.3625;
   d(x-.425,.8,v-.2,x+.425,.8125,v+.2,35)[8]=.065;
   if(x*sign*z>0)folio(d,x,.8125,v);
   else{
    d(x-.175,.8125,v-.1125,x+.175,.85,v+.1125,57);
    d(x-.175,.85,v-.125,x+.175,.8625,v+.125,x<0?33:40);
    d(x-.25,.8125,v-.15,x-.2375,.825,v+.125,63);
   }
  }
 }
 d.send(s,'furniture',f,0,bay,{tag:'Oak readers’ table and folios'});
 for(const x of [-.6,.6])banker(s,f,d,x,.8,0,bay);
 for(const x of [-.6,.6])for(const k of [-1,1]){
  const c=at(x0+x,levels[0],z+k*.8,k>0?0:2);
  for(const a of [-.2125,.1625]){
   c(a,0,-.2,a+.05,.425,-.15,40);
   c(a,0,.1625,a+.05,.9375,.2125,40);
  }
  c(-.25,.425,-.2375,.25,.4875,.1625,9);
  c(-.225,.4875,-.2125,.225,.5125,.1625,46);
  c(-.1625,.7,.175,.1625,.9,.2125,8);
  c(-.2375,.9375,.15,.2375,1,.225,9);
  c.send(s,'furniture',f,0,bay,{tag:'Reading chair'});
 }
}
function circulation(s,f){
 const d=at(54.4,levels[0],2.9,3);
 d(-1.35,0,.075,1.35,.15,.725,40);
 d(-1.3875,.15,.0375,1.3875,.9875,.7625,28)[8]=.23;
 for(let i=0;i<5;i++){
  const a=-1.3375+i*.5375;
  d(a,.2375,.7625,a+.5125,.9,.8,34);
  d(a+.025,.2625,.8,a+.4875,.875,.8125,28);
 }
 d(-1.4125,.9875,.0125,1.4125,1.0375,.7875,55);
 d(-1.45,1.0375,0,1.45,1.125,.85,28);
 // Inlay the veins first. Stock removes exactly that volume from the
 // polished skin, including on the cut edge of the transaction ledge.
 for(const x of [-.975,.15,.8]){
  let u=x;
  for(let j=0;j<6;j++){
   const v=x+.0375*j+hash(6,j,x*80)*.0875;
   d(Math.min(u,v),1.125,j*.85/6,Math.max(u,v)+.0125,1.1375,(j+1)*.85/6,j%3?45:20);
   u=v;
  }
 }
 d(-1.45,1.125,0,1.45,1.1375,.85,34);
 folio(d,-.25,1.1375,.4125);
 for(let i=0;i<3;i++){
  const y=1.1375+i*.0625,x=.8125+i*.0375;
  d(x,y,.2,x+.3375,y+.05,.525,57);
  d(x,y+.05,.1875,x+.35,y+.0625,.5375,[33,26,35][i]);
 }
 d(.3,1.1375,.475,.55,1.175,.725,40);
 cylinder(d,.425,1.175,.6,.0875,.075,55,6);
 d(.4,1.25,.575,.45,1.2875,.625,55);
 fit(s,f,d,'furniture',0,4,'Veined marble circulation desk');
 banker(s,f,d,-1.1,1.1375,.425,4);
}

function lighting(s,f){
 const d=at(0,levels[2]-.25,0);
 // Three rows of recessed plaster coffers in an oak and walnut grid.
 // The cross beams stop at the primary beams on each moulding course.
 for(const [r,b,t,m] of [[.125,-.075,0,9],[.0875,-.2125,-.075,40],[.1125,-.25,-.2125,8]]){
  for(let j=0;j<=3;j++){
   const x=49.1+j*1.7,z=-2.475+j*1.65;
   d(x-r,b,-2.6,x+r,t,2.6,m);
   for(let i=0;i<3;i++){
    const u=49.1+i*1.7;
    d(u+r,b,z-r,u+1.7-r,t,z+r,m);
   }
  }
 }
 d.send(s,'trim',f,2,2,{tag:'Coffered reading room ceiling'});
 for(const x of [49.95,53.35]){
  d(x-.1625,-.075,-.1625,x+.1625,0,.1625,55);
  d(x-.025,-1.325,-.025,x+.025,-.075,.025,55);
  for(const [r,b,t,m] of [[.2,-1.425,-1.325,55],[.3625,-1.5,-1.425,35],[.3125,-1.825,-1.5,18],[.35,-1.875,-1.825,55],[.2375,-1.9625,-1.875,18],[.0625,-2.0625,-1.9625,55]]){
   d(x-r,b,-r,x+r,t,r,m);
  }
  for(const k of [-1,1])for(const j of [-1,1]){
   const u=x+k*.3125,v=j*.3125;
   d(u-.01875,-1.825,v-.01875,u+.01875,-1.5,v+.01875,55);
  }
  s.add('trim',stock(gauges(d.take(),'fixture')),f,2,{bay:2,tag:'Opal and bronze pendant'});
 }
 for(const l of [1,2,3])for(const side of [-1,1]){
  const p=at(0,levels[l]-.25,side*3.65);
  for(const x of [51.65,55.95,59.25]){
   p(x-.5625,-.075,-.1875,x+.5625,0,.1875,55);
   p(x-.525,-.1125,-.15,x+.525,-.075,.15,18)[10]=4;
   p.send(s,'trim',f,l,side<0?0:4,{tag:'Gallery light'});
  }
 }
 // A lantern over the centre of the well leaves more than three metres
 // clear above either return, even on the highest tread.
 const lamp=at(59.9,levels[3]-.25,0);
 lamp(-.025,-1.475,-.025,.025,0,.025,55);
 lamp(-.425,-1.575,-.425,.425,-1.475,.425,35);
 lamp(-.35,-1.975,-.35,.35,-1.575,.35,18);
 lamp(-.375,-2.05,-.375,.375,-1.975,.375,55);
 s.add('trim',gauges(lamp.take(),'fixture'),f,3,{bay:3,tag:'Stair lantern'});
}
function archive(s,f){
 const d=at(49.025,levels[2],0,1);
 // Card catalogue below the west window, with brass label holders.
 d(-1.3625,0,0,1.3625,.125,.6,40);
 d(-1.4,.125,0,1.4,1.3625,.5875,8);
 for(let j=0;j<6;j++)for(let i=0;i<7;i++){
  const x=-1.35+i*.3875,y=.15+j*.2;
  d(x,y,.5875,x+.375,y+.1875,.6125,(i+2*j)%5?9:8);
  d(x+.1125,y+.075,.6125,x+.2625,y+.1375,.6375,55);
 }
 d(-1.45,1.3625,-.0125,1.45,1.4375,.675,40);
 d.send(s,'furniture',f,2,2,{tag:'Card catalogue'});
 for(const k of [-1,1]){
  const q=at(51.825,levels[2],k*2.35,k>0?2:0);
  // Low, glazed map vitrines. Ink channels and the survey grid lie
  // below the cover glass, which is supported only at the four edges.
  for(const x of [-1.025,.9])q(x,0,-.3625,x+.125,.7875,.3625,40);
  q(-1.15,.7875,-.4625,1.15,.8875,.4625,9);
  q(-.9875,.8875,-.3625,.9875,.9,.3625,57);
  for(let i=-3;i<=3;i++){
   const x=i*.2625,a=.15*Math.sin(i+k);
   q(x-.1,.9,a-.1,x+.1,.9125,a+.0875,i%3?45:35);
   q(x-.125,.9,a+.1,x+.125,.9125,a+.125,33);
  }
  for(const x of [-1.15,1.1])q(x,.8875,-.4625,x+.05,1.1,.4625,55);
  for(const v of [-.4625,.4375])q(-1.1,.8875,v,1.1,1.075,v+.025,10);
  q(-1.1,1.075,-.4625,1.1,1.1,.4625,10);
  q.send(s,'furniture',f,2,k<0?0:4,{tag:'Glazed atlas vitrine'});
 }
}
function interior(s,f){
 for(const k of [-1,1]){
  const facing=k>0?2:0;
  readingTable(s,f,k*2.375);
  stack(s,f,51.7,k*4.5125,facing,0,2.05,7+k);
  stack(s,f,49.05,k*3.6375,1,1,1.375,13+k,5);
  stack(s,f,51.7,k*4.5125,facing,2,2.425,22+k);
 }
 stack(s,f,54.5,-3.4375,3,0,1.75,17);
 circulation(s,f);archive(s,f);lighting(s,f);
}

export function civicLibrary(s){
 const f=s.frame('Meridian Civic Library');
 f.fitted=true;f.x=55.75;f.z=axis;
 plinth(s,f);plaza(s,f);
 structure(s,f);landingBase(s,f);
 for(let l=0;l<2;l++){
  staircase(s,f,l);galleries(s,f,l+1);
 }
 elevations(s,f);portico(s,f);roof(s,f);
 interior(s,f);
 return f;
}
