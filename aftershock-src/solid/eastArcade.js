// East Arcade, just south of the elevated. Local +X runs in from the
// avenue. The two shops open both to the street and to the central hall.
import {pen,stock,gauges,sash,letters,cylinder,bench} from './kit.js';
import {merge,S} from './runs.js';
import {hash} from './matter.js';
import {pendant,readingLamp,herbs} from './suites.js';
import {registerFruit,streetTray} from './harvest.js';
import {venetianBlinds} from './windowKit.js';
import {slateProfile} from './slate.js';
import {stairStock,fitRails} from './stairRails.js';
import {raised} from './signmaker.js';
import {mountTitle} from './clockwork.js';

const west=43.4,north=-25.8,W=9.1,D=10.9;
const xs=[0,3.6,W],zs=[0,3.55,7.35,D],levels=[.2,4.325,7.9,11.475,15.05];
const at=(x,y,z,side=0)=>pen(west+x,y,north+z,side);
const start=3.875,turn=7.175,end=8.85,left=3.8,right=7.1,mid=5.45;

// Effective bearing strengths (MPa) by storey and pier line. Keep
// the same 400 mm sockets throughout. The top bearings are sized
// individually for the north-west cistern and the open stair well.
const bearing=[
 [6.9,7.25,7.45],
 [5.1,5.5,5.4],
 [3.45,3.8,3.65]
];
const roofBearing=[
 [1.6,1.9,1.7,1],
 [2.05,1.8,1.65,1.7],
 [1.35,1.65,1.6,1.25]
];

// Only the applied profiles need mitring. The frame, decks and furniture
// meet on whole lattice planes, without stocking a room against itself.
function joined(s,f,d,kind,l,bay,tag){
 return s.add(kind,stock(gauges(d.take(),kind)),f,l,{bay,tag});
}
function inscription(s,f,d,l,bay,name,y,z,pitch){
 letters(d,name,0,y,z,pitch,55,1,.025);
 const runs=merge(d.take());
 for(const a of runs)a[10]=5;
 s.add('trim',gauges(runs,'trim'),f,l,{bay,tag:name});
}
function base(s,f){
 // The pavement changes from asphalt to a rounded kerb part way
 // across the site. Fit the plinth under the tile, even on an empty site.
 const d=at(0,0,0),paving=[];
 const pad=d(-.2,0,-.2,W+.2,.15,D+.2,5);
 for(const n of s.nodes){
  const b=n.bounds;
  if(n.kind!=='road'||b[4]<=0||b[0]>=pad[3]||b[3]<=pad[0]||b[2]>=pad[5]||b[5]<=pad[2])continue;
  for(const a of n.peek())if(a[4]>0&&a[0]<pad[3]&&a[3]>pad[0]&&a[2]<pad[5]&&a[5]>pad[2])paving.push(a.slice());
 }
 s.add('road',merge(stock(d.take(),paving)),null,0,{pinned:true,tag:'Arcade plinth'});
 d(-1.375,0,-.2,-.2,.15,D+.2,21);
 d(-1.4,0,-.2,-1.375,.15,D+.2,20);
 d.send(s,'road',null,0,-1,{pinned:true,tag:'Arcade pavement'});
 for(let j=0;j<3;j++){
  const a=j?zs[j]:-.2,b=j===2?D+.2:zs[j+1];
  if(j===1){
   // The vestibule's bronze and slate inlay replaces the tile.
   // Nothing projects above the walking surface.
   const ring=(r,t,m)=>{
    const x=1.8-r,z=mid-r,X=x+2*r,Z=z+2*r;
    d(x,.15,z,X,.2,z+t,m);d(x,.15,Z-t,X,.2,Z,m);
    d(x,.15,z+t,x+t,.2,Z-t,m);d(X-t,.15,z+t,X,.2,Z-t,m);
   };
   d(-.2,.15,a,3.8,.2,b,28);
   const floor=d.take();
   ring(1.4375,.0875,43);ring(1.2875,.025,55);ring(.6125,.0625,43);
   for(const x of [.675,2.775])for(const z of [4.325,6.425])d(x,.15,z,x+.15,.2,z+.15,43);
   const inlay=gauges(d.take(),'trim');
   d(3.8,.15,a,W+.2,.2,b,28);
   s.add('slab',inlay.concat(merge(stock(floor,inlay)),d.take()),f,0,{bay:2,tag:'Arcade mosaic'});
   continue;
  }
  d(-.2,.15,a,W+.2,.2,b,j===0?9:45);
  d.send(s,'slab',f,0,j*2,{tag:'Shop floor'});
 }
}
function frame(s,f,l,h){
 const d=at(0,levels[l],0),top=h-.25;
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  const x=xs[i],z=zs[j];
  d(x-.2,0,z-.2,x+.2,top,z+.2,6);
  const mpa=l===3?roofBearing[i][j]:bearing[l][i];
  d.send(s,'post',f,l,Math.min(i,1)+2*Math.min(j,2),{strength:mpa*1e6,tag:'Arcade bearing pier'});
 }
 // One diaphragm per structural bay. The trimmers sit outside the
 // opening, which includes the entire turn, all the way to the roof.
 for(let i=0;i<2;i++)for(let j=0;j<3;j++){
  const a=i?xs[i]:-.2,b=j?zs[j]:-.2,A=i?W+.2:xs[i+1],B=j===2?D+.2:zs[j+1];
  const bay=i+2*j;
  function panel(x,z,X,Z){
   d(x,top,z,X,top+.025,Z,12);
   d(x,top+.025,z,X,h-.0375,Z,6);
   d(x,h-.0375,z,X,h,Z,l===3?43:j===1?45:9);
  }
  if(bay===3){
   panel(a,b,A,left);panel(a,right,A,B);
   panel(a,left,start,right);panel(end,left,A,right);
  }else panel(a,b,A,B);
  d.send(s,'slab',f,l+1,bay,{tag:bay===3?'Stair opening':'Arcade deck'});
 }
}

function stair(s,f,l,h){
 const d=at(0,levels[l],0),rise=h/22,rails=[];
 // The first flight rises away from the door. The return finishes
 // flush against the hall. The centre rails never cross the turn.
 for(let flight=0;flight<2;flight++){
  const a=flight?mid+.05:left,b=flight?right:mid-.05;
  const base=flight*h*.5+.875+rise*.5;
  for(const z of [a+.05,b-.05])
   rails.push([flight?turn:start,base,z,flight?start:turn,base+h*.5,z,.0625,55,.19]);
  for(let i=0;i<11;i++){
   const x=start+.3*(flight?10-i:i),y=(i+1+11*flight)*rise;
   d(x,Math.max(0,y-rise-.075),a,x+.3,y-.05,b,8);
   d(x,y-.05,a,x+.3,y,b,9);
   // Balusters and wall brackets fit into the sloping brass cap.
   for(const z of [a+.05,b-.05]){
    // Recess the wide foot newel into the low end of the cap.
    const cap=y+(i?.875:.85);
    const outer=flight?z>mid+.5:z<mid-.5;
    if(outer){
     // The outer rails fasten to the plaster lining.
     if(i%4===1)d(x+.1125,cap-.125,flight?z-.025:a,x+.1875,cap,flight?b:z+.025,29);
    }else if(!(i%2)){
     const newel=i===0||i===10,half=newel?.0375:.01875;
     d(x+.15-half,newel?y+.0875:y,z-half,x+.15+half,cap,z+half,29)[8]=newel?.21:.36;
     if(newel)d(x+.1,y,z-.05,x+.2,y+.0875,z+.05,55)[8]=.18;
    }
   }
  }
 }
 d(turn,h/2-.225,left,end,h/2-.05,right,6);
 d(turn,h/2-.05,left,end,h/2,right,9);
 const runs=stairStock(d,rails,'trim');
 fitRails(s.add('stair',runs,f,l,{bay:3,tag:'Oak switchback'}),rails.length);
}

function partitions(s,f,l,h){
 const d=at(0,levels[l],0),top=h-.25;
 for(const z of [3.55,7.35]){
  const bay=z<mid?0:4,wood=l?41:40;
  // Clear width between linings is 2.05 m. There is no sill.
  for(const [a,b] of [[.2,.7],[2.9,3.4],[3.8,8.9]]){
   d(a,0,z-.15,b,top,z+.15,49);
   for(const v of [z-.2,z+.15]){
    d(a,0,v,b,.15,v+.05,wood);
    d(a,top-.1125,v,b,top,v+.05,41);
   }
  }
  d(.7,2.575,z-.15,2.9,top,z+.15,49);
  for(const x of [.7,2.825])d(x,0,z-.2125,x+.075,2.5,z+.2125,wood);
  d(.7,2.5,z-.2125,2.9,2.575,z+.2125,wood);
  for(const v of [z-.2375,z+.15])d(.55,2.575,v,3.05,2.6875,v+.0875,wood);
  d.send(s,'wall',f,l,bay,{tag:'Cased opening'});
 }
 // The closed string walls stop at the edge of the well. The skirting
 // and the two coats of plaster are outside the swept path as well.
 for(const z of [3.75,7.1])d(start,0,z,end,top,z+.05,12);
 d.send(s,'wall',f,l,3,{tag:'Stair lining'});
 const number=at(3.6,levels[l],3.75);
 number(-.175,1.3,0,.175,1.75,.0375,35);
 number(-.175,1.3,.0375,.175,1.3375,.05,55);
 number.send(s,'trim',f,l,2,{tag:'Landing plaque'});
 inscription(s,f,number,l,2,String(l+1),1.4,.0375,.0375);
}

// Draw from the centre of a bay, positive depth towards the street.
// Blind ladders and blades are behind the actual recess, independently
// cuttable from each lite. A partially raised blind admits a view out.
function blinds(s,f,d,l,bay,a,b,top,key){
 // Leave the shop transoms high, the stair stool flush with its
 // trimmer and a different amount of daylight in each apartment.
 const lift=l?.31+.58*hash(key,l,17):.58+.19*hash(key,l,31);
 const tilt=l&&key>=20?(hash(key,l,24)<.5?-.43:.36):0;
 const wood=l===2&&key%3===0?9:41;
 venetianBlinds(d,a,top-(l?2:.5),b,top,-.15,.0625,{lift,tilt},wood,46);
 d.send(s,'trim',f,l,bay,{tag:'Venetian blind'});
}
function windowBay(s,f,d,w,h,l,bay,key,door=false,sign=''){
 const shop=!l,top=shop?3.05:2.825,low=shop?.375:.7;
 const r=w/2,b=r-(shop?.175:w<2.7?.35:.4875);
 const trim=shop?35:l===3?41:29,brick=l===2?25:28;
 for(const a of [-r,b]){
  const u=a<0?-b:r;
  d(a,0,-.2,u,h-.25,.2,brick);
  if(door)d(a,0,-.2375,u,.1375,-.2,40);
 }
 d(-b,top,-.2,b,h-.25,.2,brick);
 d(-r+.05,h-.3625,-.25,r-.05,h-.25,-.2,41);
 if(door){
  for(const a of [-b,.875]){
   const u=a<0?-.875:b;
   d(a,0,-.2,u,low,.2,20);
   d(a,low-.0875,.2,u,low,.3375,28);
  }
 }else{
  d(-b,0,-.2,b,low,.2,shop?35:brick);
  d(-r+.0375,0,-.2375,r-.0375,.1375,-.2,40);
  d(-b-.125,low-.1125,.2,b+.125,low,.4,28);
  // The stair light has a shallow stool flush with the trimmer.
  d(-b,low-.0875,bay===3?-.25:-.3375,b,low,-.2,41);
  d(-b,low-.2,.2,b,low-.1125,.2875,shop?55:51);
 }
 for(const x of [-b-.1,b])d(x,door?0:low,.2,x+.1,top,.2875,shop?55:51);
 // The deep return ends at the face of the recessed stile. A narrow
 // bead catches the light on the inside edge of the stone arris.
 for(const x of [-b,b-.05]){
  d(x,low,-.0125,x+.05,top,.175,shop?40:28);
  d(x,low,.175,x+.05,top,.25,trim)[8]=.14;
 }
 d(-b+.05,top-.05,-.0125,b-.05,top,.2375,trim)[8]=.14;
 if(shop){
  d(-r,top,.2,r,top+.675,.325,bay>=4?40:35);
  for(const y of [top,top+.625])d(-r,y,.325,r,y+.05,.375,55);
  d(-r,top+.675,.2,r,h-.25,.4125,28);
 }else{
  d(-b-.15,top,.2,b+.15,top+.125,.3125,28);
  d(-b-.2125,top+.125,.2,b+.2125,top+.2125,l===1?.475:.375,28);
  d(-.125,top,.3125,.125,top+.125,.3875,51);
  if(l===1&&(key<10||key>=30))
   for(const x of [-b,-b+.1125,b-.1125,b])d(x,top+.2125,.2,x+.0875,top+.3375,.3,51);
 }
 const reveal=d.send(s,'wall',f,l,bay,{tag:shop?'Shopfront':'Limestone reveal'});
 const rail=shop?2.5125:2.2625;
 // Three lights at the shopfront and paired casements above. A shop
 // doorway replaces the centre light up to the underside of its transom.
 const bars=door?[-b,-.875,.8,b-.075]:shop?[-b,-.52,.445,b-.075]:[-b,-.0375,b-.075];
 d(-b,top-.075,-.15,b,top,-.0125,trim);
 if(!door)d(-b,low,-.15,b,low+.075,-.0125,trim);
 for(const x of bars){
  const foot=door?(Math.abs(x)<1?0:low):low+.075;
  d(x,foot,-.15,x+.075,top-.075,-.0125,trim);
  if(door&&foot===0)d(x,0,-.0125,x+.075,2.5125,.075,55);
 }
 for(let i=0;i<bars.length-1;i++){
  const x=bars[i]+.075,X=bars[i+1];
  d(x,rail,-.15,X,rail+.0625,.0125,shop?55:trim);
  d(x,rail+.0625,-.1,X,top-.075,-.075,10);
  if(!door||i!==1){
   if(door)d(x,low,-.15,X,low+.075,-.0125,trim);
   d(x,low+.075,-.1,X,rail,-.075,10);
  }
 }
 if(!shop){
  d(-.025,1.175,-.175,.025,1.3625,-.15,55)[10]=6;
  d(-.025,1.2625,-.2,.125,1.3,-.175,55)[10]=6;
 }
 sash(s,d,f,l,bay,reveal);
 blinds(s,f,d,l,bay,-b+.025,b-.025,top,key);
 if(sign&&key>=30){
  const title=raised(d,sign,0,top+.15,.325,.3625,.12,sign==='BOOKSHOP');
  const name=d.send(s,'trim',f,l,bay,{tag:sign});
  mountTitle(s,name,3,title);
 }else if(sign)inscription(s,f,d,l,bay,sign,top+.175,.325,.05);
}

function arch(s,f,d){
 // The intrados is open from the granite feet to the keystone. Fit
 // the stepped voussoirs to an ellipse.
 const spring=2.425,r=1.2875;
 d(-1.7,3.65,-.2,1.7,3.875,.2,28);
 for(const side of [-1,1]){
  const strip=(a,y,z,b,Y,Z,m)=>d(side<0?-b:a,y,z,side<0?-a:b,Y,Z,m);
  strip(r,0,-.2,1.7,spring,.2,28);
  strip(r,0,.2,1.7,.425,.475,20);
  strip(r,.425,.2,1.7,.55,.425,51);
  strip(r,.55,.2,1.7,2.275,.3,28);
  strip(r,2.275,.2,1.7,spring,.475,28);
  strip(r,.55,.3,r+.0625,2.275,.3625,55);
  for(let i=0;i<20;i++){
   const t=(i+.5)/20,u=r*Math.sqrt(1-t*t),y=spring+1.225*i/20,Y=spring+1.225*(i+1)/20;
   const T=t*1.225/1.45,v=1.5625*Math.sqrt(1-T*T);
   strip(u,y,-.2,1.7,Y,.2,28);
   strip(u,y,.2,u+.0625,Y,.4125,51);
   strip(u+.0625,y,.2,v,Y,i%5===4?.3:.3375,28);
  }
  // Caged wall lanterns and a projecting cap.
  strip(1.4325,1.5,.3,1.645,2.075,.4125,29);
  strip(1.4325,1.55,.4125,1.645,2.025,.5875,18)[10]=4;
  for(const y of [1.5,2.025])strip(1.4,y,.4125,1.675,y+.05,.625,55);
  strip(1.525,1.55,.5875,1.55,2.025,.6,29);
 }
 d(-.675,3.65,.2,.675,3.775,.3375,28);
 d(-.1625,3.55,.3375,.1625,3.75,.525,51);
 d(-.225,3.75,.2,.225,3.875,.575,28);
 joined(s,f,d,'wall',0,2,'Grand arch');
}
// Each strip is a separate pitch. Fit its snapped end rectangles to
// the uncut courses only, so a blast opens the canopy at the cut.
function pitched(d){
 const bands=[],rows=[];
 function strip(x,X,y,Y,z,Z,width,steps,m,fill){
  const first=rows.length,h=(Y-y)/steps;
  for(let j=0;j<steps;j++){
   const v=z+(Z-z)*j/(steps-1);
   d(x,y+h*j,v,X,y+h*(j+1),v+width,m)[8]=fill;
  }
  rows.push(...d.take());
  const edge=(q,k)=>[q[0]*S,q[k]*S,q[2]*S,q[3]*S,q[5]*S];
  bands.push({first,end:rows.length,low:edge(rows[first],1),high:edge(rows[rows.length-1],4)});
 }
 function send(s,f,kind,l,bay,tag){
  const n=s.add(kind,rows,f,l,{bay,tag});
  n.stock=true;n.surface=slateProfile(n,{bands});
 }
 return {strip,send};
}

// The two blocks share a canvas maker. The iron arms sit below the
// cloth and the welt follows the scallops, including on the torn edge.
export function stripedAwning(s,f,d,bay,width,count,edge,cloth,tag,wall=.2875){
 const r=width/2,canvas=pitched(d),step=width/count;
 for(let k=0;k<count;k++){
  const x=k*step-r;
  canvas.strip(x,x+step,2.6,3.025,edge-.125,.375,.125,12,k%2?39:cloth,.036);
 }
 canvas.send(s,f,'awning',0,bay,tag);
 d(-r-.0375,2.95,.35,r+.0375,3.025,.375,29);
 d(-r,2.5375,edge-.0625,r,2.6,edge,55)[10]=6;
 for(const x of [-r+.05,r-.05]){
  d(x-.05,3.025,.375,x+.05,3.1125,.45,29);
  d(x-.05,3.025,.35,x+.05,3.0375,.375,29);
  d(x-.025,2.4875,.3,x+.025,2.55,edge-.0625,29);
  d(x-.0875,2.45,wall,x+.0875,2.625,.325,55);
  d(x-.0625,2.4875,edge-.125,x+.0625,2.5375,edge,55);
 }
 for(let k=0;k<count;k++){
  const x=k*step-r,m=k%2?39:cloth;
  for(let j=0;j<5;j++){
   const a=x+j*step/5,b=x+(j+1)*step/5;
   const hem=2.4125-.1125*Math.sqrt(1-((j-2)/2.5)**2);
   d(a,hem,edge,b,2.6,edge+.0375,m)[8]=.06;
   d(a,hem-.025,edge,b,hem,edge+.0375,k%2?cloth:39)[8]=.08;
  }
 }
 s.add('awning',merge(stock(gauges(d.take(),'awning'))),f,0,{bay,tag:tag+' • piped valance and roller'});
}

// A hollow cast knee bedded under the drip, with a bronze boss
// and a pair of flanges. Recess the web behind the lip of the cap.
export function castBracket(d,x,top,back,nose){
 d(x-.1,0,back,x+.1,top-.05,back+.05,29);
 d(x-.1375,top-.05,back,x+.1375,top,nose,29);
 d(x-.1125,0,back+.05,x+.1125,.0625,back+.125,29);
 for(let j=0;j<4;j++){
  const u=j/4,v=(j+1)/4,z=back+.125+(nose-back-.1375)*v*v;
  d(x-.0625,.0625+u*(top-.1125),back+.05,x+.0625,.0625+v*(top-.1125),z,29);
 }
 d(x-.05,.0125,back+.125,x+.05,.05,back+.15,55)[10]=6;
}

function pilaster(s,f,d,l,h,bay,rear,corner){
 const top=h-.25;
 d(-.2,0,.2,.2,.275,.4,l?51:20);
 d(-.2,.275,.2,.2,.3625,.45,28);
 d(-.2,.3625,.2,.2,top-.325,.3125,28);
 if(l&&!rear){
  for(const x of [-.15,-.025,.1])d(x,.3625,.3125,x+.05,top-.325,.3625,51);
 }else if(!l&&!rear){
  for(let i=0;i<8;i++){
   const y=.3625+i*.4;
   d(-.2,y,.3125,.2,y+.375,.3875,28);
  }
 }
 d(-.2,top-.325,.2,.2,top-.2375,.375,51);
 d(-.2,top-.2375,.2,.2,top-.1,.4125,28);
 d(-.2,top-.1,.2,.2,top,.475,28);
 if(corner)d(-.05,0,.475,.05,h,.5625,24)[8]=.078;
 d.send(s,'trim',f,l,bay,{tag:corner?'Copper rain leader':'Engaged pilaster'});
}
function course(s,f,d,side,len,l,bay){
 // Project each course around a corner once. Its back is flush with
 // the concrete slab, including where a cornice turns the corner.
 function ring(y,Y,k,v,m){
  const span=len/2+(side%2?k:v);
  const piece=d(-span,y,k,span,Y,v,m);
  if(m===24)piece[8]=.025;
 }
 ring(-.25,-.175,.2,.4125,51);
 ring(-.175,-.0625,.2,.35,28);
 ring(-.0625,0,.2,l===0?.475:.4125,28);
 if(l===3){
  ring(0,.15,-.15,.375,28);
  ring(.15,.25,-.15,.425,51);
  ring(.25,.35,-.15,.675,28);
  ring(.35,.4125,-.15,.75,28);
  ring(.4125,.475,-.15,.7,24);
  ring(.475,.55,.6625,.7,24);
  ring(.475,.975,-.15,.175,28);
  ring(.975,1.0625,-.175,.25,51);
  ring(1.0625,1.1125,-.175,.275,28);
  const n=Math.round(len/.4375);
  for(let i=0;i<n;i++){
   const x=len*((i+.5)/n-.5);
   if(side!==1&&i%4===0){
    d(x-.1,0,.375,x+.1,.15,.425,29);
    castBracket(d,x,.25,.425,.6625);
   }else{
    d(x-.075,0,.375,x+.075,.15,.525,28);
    d(x-.1,.15,.425,x+.1,.25,.6125,28);
   }
  }
  for(const x of [-len/2+.5,len/2-.5]){
   d(x-.25,1.1125,-.125,x+.25,1.3375,.175,28);
   d(x-.275,1.3375,-.1875,x+.275,1.425,.25,51);
  }
 }
 d.send(s,'trim',f,l+1,bay,{tag:l===3?'Modillion cornice and parapet':'String course'});
}
function balcony(s,f,d){
 // Shallow iron Juliet balcony above the arch. Three stone consoles
 // leave the full spring of the arch visible from the pavement.
 for(const x of [-1.175,0,1.175]){
  d(x-.1,-.25,.4125,x+.1,-.175,.575,51);
  d(x-.125,-.175,.35,x+.125,-.0625,.7375,28);
 }
 d(-1.3875,-.0625,.475,1.3875,.0375,.9,28);
 for(const x of [-1.3125,1.2625]){
  d(x,.0375,.5,x+.05,.9875,.55,29);
  d(x,.9875,.2875,x+.05,1.0375,.8,29);
  d(x,.1375,.3125,x+.05,.1875,.8,29);
 }
 for(let i=-8;i<=8;i++){
  const x=i*.16;
  d(x-.01875,.0375,.8,x+.01875,.9875,.85,29);
  if(!(i%2))d(x-.04375,.475,.85,x+.04375,.5875,.8875,55);
 }
 d(-1.3375,.1375,.85,1.3375,.1875,.9,29);
 d(-1.3375,.9875,.775,1.3375,1.05,.875,55)[10]=6;
 joined(s,f,d,'trim',1,2,'Juliet balcony');
}
function exterior(s,f,l,h){
 const y=levels[l];
 for(let side=0;side<4;side++){
  const along=side%2?zs:xs,len=side%2?D:W;
  const face=(u,Y=y)=>side%2?at(side===1?W:0,Y,u,side):at(u,Y,side===0?D:0,side);
  const seat=i=>side%2?i*2+(side===1?1:0):i+(side===0?4:0);
  for(let j=0;j<along.length;j++){
   const bay=seat(Math.min(j,along.length-2));
   pilaster(s,f,face(along[j]),l,h,bay,side===1,side===1&&(j===0||j===3));
   if(j===along.length-1)continue;
   const a=along[j]+.2,b=along[j+1]-.2,u=(a+b)/2;
   if(!l&&side===3&&j===1){
    arch(s,f,face(u));continue;
   }
   const pair=b-a>4,count=pair?2:1,w=(b-a)/count;
   const door=!l&&!(side%2)&&!j;
   const sign=door?(side?'BOOKS':'CAFE'):!l&&side===3?(j?'BISTRO':'BOOKSHOP'):'';
   for(let k=0;k<count;k++)windowBay(s,f,face(a+(k+.5)*w),w,h,l,bay,side*10+j*2+k,door,sign);
   if(sign==='BISTRO')stripedAwning(s,f,face(u),4,2.8,13,1.3,38,'Striped bistro awning');
   if(sign==='BOOKSHOP')stripedAwning(s,f,face(u),0,2.8,11,1.15,60,'Bookshop awning');
  }
  course(s,f,face(len/2,y+h),side,len,l,seat(0));
 }
 if(!l)balcony(s,f,at(0,levels[1],mid,3));
}

function roof(s,f){
 const y=levels[4],d=at(0,y,0);
 // Glazed stair lantern. The west end opens onto the terrace, with a
 // guard across only the empty half of the well at the roof landing.
 for(const z of [3.6,7.15]){
  d(3.55,0,z,8.925,.35,z+.15,28);
  d(3.55,.35,z,8.925,.425,z+.15,35);
  for(let j=0;j<=4;j++){
   const x=3.55+j*1.325;
   d(x,.425,z,x+.075,2.475,z+.15,35);
   if(j<4){
    d(x+.075,.425,z+.0625,x+1.325,2.0625,z+.0875,10);
    d(x+.075,2.0625,z+.025,x+1.325,2.1125,z+.125,55);
    d(x+.075,2.1125,z+.0625,x+1.325,2.475,z+.0875,47);
   }
  }
 }
 d(end,0,3.75,8.925,.425,7.15,28);
 d(end,.425,5.4,8.925,2.475,5.5,35);
 for(const z of [3.75,5.5])d(8.875,.425,z,8.9,2.475,z+1.65,10);
 d(3.5,2.475,3.5625,8.95,2.5875,7.3375,35);
 const curb=gauges(d.take(),'sash');
 for(const a of curb)if(a[6]===35)a[8]=.072;
 // Hollow out the roof curb. No slab or hidden ceiling sits under glass.
 const hole=at(0,y,0);
 hole(3.65,2.475,3.725,8.8,2.5875,7.175,10);
 s.add('sash',stock(curb,hole.take()),f,4,{bay:3,tag:'Stair lantern'});
 // Fit the copper glazing bars alone. Glass stays in the transparent
 // pass, on its own stepped laps, and shatters clear of the rafters.
 const bars=pitched(d),steps=14,eave=2.5875,ridge=3.2;
 for(let i=0;i<=4;i++){
  const x=3.55+i*1.325;
  bars.strip(x,x+.075,eave,ridge,mid-1.75,mid-.225,.225,steps,24,.071);
  bars.strip(x,x+.075,eave,ridge,mid+1.525,mid,.225,steps,24,.071);
 }
 bars.send(s,f,'trim',4,3,'Copper lantern rafters');
 for(let j=0;j<steps;j++){
  const t=j/(steps-1),a=eave+(ridge-eave)*j/steps,b=eave+(ridge-eave)*(j+1)/steps;
  const w=1.75-1.5875*t;
  for(const z of [mid-w,mid+w-.1625])for(let i=0;i<4;i++){
   const x=3.625+i*1.325;
   d(x,a,z,x+1.25,b,z+.1625,10)[8]=.19;
  }
  // Each triangular end pane stops against the inner edges of the ribs.
  if(j<steps-1)for(const x of [3.575,end+.025]){
   const r=1.525*(1-t);
   d(x,a,mid-r,x+.025,b,mid+r,10);
  }
 }
 d.send(s,'sash',f,4,3,{tag:'Ridge skylight'});
 for(const z of [3.5,7.3375])d(3.5,2.5,z,8.95,2.5625,z+.0625,24)[8]=.07;
 d(3.5,ridge,mid-.15,8.975,3.2625,mid+.15,35)[8]=.085;
 d(3.4625,3.2625,mid-.0875,9.0125,3.325,mid+.0875,24)[8]=.08;
 for(const x of [3.5875,end+.0375]){
  d(x-.075,3.325,mid-.075,x+.075,3.375,mid+.075,55);
  d(x-.025,3.375,mid-.025,x+.025,3.55,mid+.025,29);
  cylinder(d,x,3.55,mid,.075,.1,55,6);
  d(x-.025,3.65,mid-.025,x+.025,3.725,mid+.025,55);
 }
 d.send(s,'trim',f,4,3,{tag:'Rolled ridge, eaves and finials'});
 for(let i=0;i<=8;i++){
  const z=left+i*.2;
  d(3.7875,0,z,3.825,.9875,z+.0375,29);
 }
 d(3.7625,.9875,3.775,3.85,1.05,5.45,55)[10]=6;
 d.send(s,'trim',f,4,3,{tag:'Roof guard'});
 // Leaded parapet tablet over the central bay.
 const ped=at(0,y,mid,3);
 ped(-1.275,1.1125,-.15,1.275,1.5875,.2,28);
 ped(-.825,1.1125,.2,.825,1.5875,.275,35);
 for(let i=0;i<9;i++){
  const w=1.5125-i*.1625;
  ped(-w,1.5875+i*.0625,-.2,w,1.65+i*.0625,.275,i%3===0?51:28);
 }
 ped.send(s,'trim',f,4,2,{tag:'Crowning pediment'});
 inscription(s,f,ped,4,2,'1894',1.2,.275,.0375);
 // A removable condenser on two runners, with a flanged duct, a
 // shrouded fan, a louvred intake and a separate service panel.
 for(const x of [5.15,7.05])d(x,0,.925,x+.175,.15,2.35,11);
 d(4.975,.15,.95,7.4,1.1875,2.325,36);
 d(4.9375,1.1875,.925,7.4375,1.25,2.35,54);
 d(5.05,.225,2.325,6.6375,1.1125,2.35,29);
 for(let j=0;j<10;j++)d(5.075,.25+j*.0875,2.35,6.6125,.2875+j*.0875,2.4125,54);
 d(6.75,.225,2.325,7.3,1.1125,2.375,54);
 d(6.8,.875,2.375,6.975,.95,2.4,23);
 cylinder(d,5.85,1.25,1.65,.525,.0625,29,14);
 for(let j=-4;j<=4;j++){
  const r=Math.sqrt(.25-j*j*.01);
  d(5.85-r,1.3125,1.6375+j*.1,5.85+r,1.3375,1.6625+j*.1,54);
 }
 d(7.4,.25,1.2,8.25,.775,1.825,36);
 d(7.775,0,1.2,8.25,.25,1.825,36);
 d(7.625,.225,1.175,7.6875,.8,1.85,54);
 joined(s,f,d,'prop',4,1,'Arcade HVAC');

 // The south terrace keeps a clear way around the roof stair.
 const seat=at(6.075,y,10.2375,2);
 bench(seat,0,0,0,2.2);
 joined(s,f,seat,'furniture',4,5,'Roof bench');
 for(const x of [4.35,7.8]){
  d(x-.25,0,9.9875,x+.25,.425,10.4875,13)[8]=.19;
  d(x-.2875,.425,9.95,x+.2875,.5,10.525,51);
  d(x-.05,.5,10.1875,x+.05,.8875,10.2875,15);
  for(let j=0;j<5;j++){
   const r=[.175,.275,.325,.25,.125][j];
   d(x-r,.825+j*.125,10.2375-r,x+r,.95+j*.125,10.2375+r,j%2?58:14);
  }
  joined(s,f,d,'prop',4,5,'Potted bay laurel');
 }
}

// The rooms on opposite sides of the hall are handed. Use the same
// furniture drawings with depth measured inwards from the outer wall.
function room(y,south){
 const p=at(0,y,0);
 if(!south)return p;
 const d=(a,b,c,A,B,C,m)=>p(a,b,D-C,A,B,D-c,m);
 d.send=p.send;d.take=p.take;
 return d;
}
function rug(d,x,z,w,h,m){
 const X=x+w,Z=z+h;
 d(x,0,z,X,.0125,z+.075,m);d(x,0,Z-.075,X,.0125,Z,m);
 d(x,0,z+.075,x+.075,.0125,Z-.075,m);d(X-.075,0,z+.075,X,.0125,Z-.075,m);
 d(x+.075,0,z+.075,X-.075,.0125,Z-.075,48);
}
function settee(d,x,z,w,m,accent){
 // A recessed plinth, welted seat cushions and a pair of loose pillows.
 d(x+.1,0,z+.0875,x+w-.1,.2,z+.75,40);
 d(x,.2,z,x+w,.3125,z+.8375,8);
 d(x,.3125,z+.65,x+w,.975,z+.8375,m);
 for(const a of [x,x+w-.15])d(a,.3125,z,a+.15,.7125,z+.65,m);
 for(let i=0;i<3;i++){
  const a=x+.15+i*(w-.3)/3;
  d(a,.3125,z,a+(w-.3)/3-.0125,.5125,z+.65,m);
 }
 for(const a of [x+.175,x+w-.5125])d(a,.5125,z+.45,a+.3375,.8375,z+.65,accent)[8]=.115;
}
function bookcase(d,x,w,rows,seed){
 const h=.175+rows*.3375;
 d(x,0,3,x+w,.1375,3.3375,40);
 d(x,.1375,3.3,x+w,h,3.3375,8);
 for(const u of [x,x+w-.0625])d(u,.1375,3,u+.0625,h,3.3,40);
 d(x-.025,h,2.975,x+w+.025,h+.075,3.35,9);
 const cloth=[35,40,33,38,63,8,57,33,35,46,26,9];
 for(let i=0;i<rows;i++){
  const y=.1375+i*.3375;
  d(x+.0625,y,3,x+w-.0625,y+.0375,3.3,9);
  let u=x+.075;
  for(let j=0;u<x+w-.1375;j++){
   const r=hash(i,seed,j),v=Math.min(u+.055+r*.082,x+w-.075);
   const z=3.035+.04*hash(j,i,seed),height=.185+.1*hash(seed,j,i);
   const m=cloth[(seed+3*i+j+Math.floor(r*3))%cloth.length];
   d(u,y+.0375,z,v,y+.0375+height,3.3,m)[8]=m===57?1:.12;
   if(j%5===1)d(u,y+.175,z-.0125,v,y+.2,z,57);
   u=v;
  }
 }
 d(x+.0625,h-.0375,3,x+w-.0625,h,3.3,9);
}
function openBook(d,x,y,z){
 d(x,y,z,x+.4125,y+.025,z+.3,35);
 for(const a of [x+.0125,x+.2125]){
  d(a,y+.025,z+.0125,a+.1875,y+.05,z+.2875,57);
  for(let j=0;j<3;j++)d(a+.025,y+.05,z+.075+j*.0375,a+.1625,y+.0625,z+.0875+j*.0375,46);
 }
}
function bookshop(s,f){
 const d=at(0,levels[0],0);
 for(let j=0;j<2;j++){
  const x=3.975+j*1.375;
  bookcase(d,x,1.325,6,j+8);
  d.send(s,'furniture',f,0,1,{tag:'Bookshop stacks'});
  // Shelf guides face the aisle. Brass picture lights wash the
  // spines below the pelmet, leaving the room above the books open.
  const guide=at(x+.6625,levels[0],3.35,2);
  guide(-.6625,2.275,.2375,.6625,2.65,.35,40);
  guide(-.625,2.3125,.35,.625,2.6125,.375,35)[8]=.11;
  letters(guide,j?'TRAVEL':'FICTION',0,2.375,.375,.025,39,1,.0125);
  for(const u of [-.425,.3875])guide(u,2.65,.275,u+.0375,2.6875,.5875,55);
  guide(-.55,2.6375,.5125,.55,2.65,.6375,55);
  guide(-.5375,2.6125,.525,.5375,2.6375,.6125,18)[10]=4;
  s.add('fixture',merge(gauges(guide.take(),'fixture')),f,0,{bay:1,tag:'Illuminated shelf guide'});
 }
 // A low table of new releases under the windows, below the sightline
 // from the street. Jackets and pages have independent cut faces.
 for(const x of [4.175,6.35])d(x,0,.4625,x+.1,.625,.975,40);
 d(4.05,.625,.4,6.575,.7,1.0375,9);
 for(let i=0;i<5;i++){
  const x=4.15+i*.4875,colour=[35,38,33,63,40][i];
  for(let k=0;k<=i%3;k++){
   const y=.7+k*.0625;
   d(x,y,.55,x+.325,y+.05,.925,57);
   d(x,y+.05,.5375,x+.325,y+.0625,.9375,colour);
  }
  // A face-out edition in front of each stack. Wrap the boards
  // around a pale page block and foil the jackets towards the street.
  const h=1.1+.0375*((3*i)%4);
  d(x,.7,.45,x+.325,h,.475,colour)[8]=.15;
  d(x,.7,.475,x+.3125,h-.0125,.525,57);
  d(x,.7,.525,x+.325,h,.5375,colour)[8]=.15;
  d(x,.7,.4,x+.325,.7375,.45,55)[8]=.06;
  for(const y of [h-.1,h-.15])d(x+.05,y,.4375,x+.275,y+.025,.45,39);
  d(x+.05,.775,.4375,x+.275,.8875,.45,i%2?35:63)[8]=.1;
  d(x+.1,.8375,.425,x+.175,.9125,.4375,i%2?23:38)[8]=.095;
 }
 rug(d,3.7,1.225,2.925,1.55,39);
 d.send(s,'furniture',f,0,1,{tag:'New releases'});
 // Cash wrap with a fluted face, receipt roll, till and customer display.
 d(7.075,0,.5,7.625,.125,1.975,40)[8]=.09;
 d(7,.125,.475,7.675,1,2,8)[8]=.085;
 for(let j=0;j<9;j++)d(6.95,.125,.525+j*.1625,7,1,.5875+j*.1625,40);
 d(6.875,1,.4125,7.7375,1.0875,2.0625,9);
 d(7.05,1.0875,1.025,7.525,1.2375,1.625,29);
 d(7.15,1.2375,1.125,7.225,1.375,1.525,54);
 d(7.1,1.375,1.075,7.225,1.65,1.575,56);
 d(7.075,1.4125,1.1125,7.1,1.6125,1.5375,62);
 d(7.35,1.2375,1.1375,7.4,1.35,1.2875,57);
 openBook(d,7.075,1.0875,1.6875);
 d.send(s,'furniture',f,0,1,{tag:'Bookshop checkout'});
 const nook=at(.35,levels[0],.525,1);
 // Face the aisle, with the back below the picture window.
 const seat=(a,b,c,A,B,C,m)=>nook(-A,b,(.8375-C)*.875,-a,B,(.8375-c)*.875,m);
 settee(seat,0,0,1.9,46,38);
 nook.send(s,'furniture',f,0,0,{tag:'Reading nook'});
 d(.4,0,2.6125,.9125,.55,3.1125,40);
 d(.375,.55,2.5875,.9375,.6125,3.1375,9);
 readingLamp(d,.6625,.6125,2.8625,1,2);
 d.send(s,'furniture',f,0,0,{tag:'Reading lamp'});
}
function chair(d,x,z,dir,m){
 for(const u of [-.2,.15])for(const v of [-.2,.15])d(x+u,0,z+v,x+u+.05,.425,z+v+.05,40);
 d(x-.2375,.425,z-.225,x+.2375,.4875,z+.225,m);
 const v=z+.1875*dir;
 for(const u of [x-.2,x+.15])d(u,.4875,v-.025,u+.05,.8,v+.025,40);
 d(x-.225,.8,v-.0375,x+.225,.925,v+.0375,9);
}
function bistro(s,f){
 // Turn the second pair of seats along the window, leaving the aisle
 // from the arcade to the service side of the bar open.
 for(const [x,z,side] of [[.75,9.125,0],[3.575,9.875,1]]){
  const d=at(x,levels[0],z,side);
  d(-.225,0,-.2,.225,.0625,.2,29)[8]=.16;
  d(-.0625,.0625,-.0625,.0625,.725,.0625,55);
  cylinder(d,0,.725,0,.425,.0625,28,10);
  for(const dir of [-1,1]){
   chair(d,0,dir*.7375,dir,35);
   const v=dir*.2375;
   cylinder(d,0,.7875,v,.125,.025,34,6);
   d(-.0875,.8125,v-.0375,.0875,.825,v+.0375,dir>0?38:60);
   d(-.0125,.825,v-.0375,.0125,.8375,v+.0375,55)[8]=.12;
   d(.15,.7875,v-.0875,.175,.8,v+.0875,54);
  }
  d(-.0625,.7875,-.0625,.0625,.9625,.0625,35);
  d(-.025,.9625,-.025,.025,1.1375,.025,14);
  d(-.0875,1.1375,-.0875,.0875,1.2375,.0875,38);
  d.send(s,'furniture',f,0,4,{tag:'Cafe table'});
 }
 const d=at(0,levels[0],7.35);
 // Dado panels run behind the service aisle. The stool, foot rail
 // and worktop leave a clear return to the chalkboard and back bar.
 d(3.875,.15,.15,8.825,1.05,.2,40);
 for(let i=0;i<6;i++){
  const x=3.925+i*.8125;
  d(x,.225,.2,x+.775,.9875,.225,9);
  d(x+.05,.275,.225,x+.725,.9375,.2375,35)[8]=.16;
 }
 d(3.875,1.05,.15,8.825,1.125,.2875,9);
 d(3.875,1.075,.2875,8.825,1.1,.3,55)[10]=6;
 d.send(s,'trim',f,0,5,{tag:'Bistro panelling and chair rail'});
 // Panelled bar, polished pale stone, brass footrest and turned stools.
 d(5.05,0,1.525,8.425,.1625,2.0625,29)[8]=.023;
 d(5,.1625,1.475,8.475,1.0375,2.1125,40)[8]=.088;
 for(let i=0;i<4;i++){
  const a=5.075+i*.85;
  d(a,.2625,2.1125,a+.775,.9625,2.1375,35);
 }
 d(4.9375,1.0375,1.4,8.5375,1.0875,2.2125,55)[8]=.026;
 // Build the marble from the pale stone stock with a polished skin.
 // Trace two mineral seams through the skin before fitting the top,
 // so even the veins are flush and a chip exposes the stone core.
 d(4.9125,1.0875,1.375,8.5625,1.1625,2.2375,28)[8]=.38;
 for(const x of [5.4375,6.975]){
  let u=x;
  for(let i=0;i<8;i++){
   const v=x+i*.0375+.0625*hash(i,x*80,12);
   d(Math.min(u,v),1.1625,1.375+i*.1078125,Math.max(u,v)+.0125,1.175,1.375+(i+1)*.1078125,i%3?28:45);
   u=v;
  }
 }
 d(4.9125,1.1625,1.375,8.5625,1.175,2.2375,34);
 for(const x of [5.0625,8.3375])d(x,.1875,2.1125,x+.0625,.25,2.3125,55);
 d(5,.1875,2.3125,8.475,.25,2.3625,55)[10]=6;
 for(const x of [5.4625,6.675,7.8875]){
  d(x-.2,0,2.5,x+.2,.0625,2.9,29)[8]=.125;
  d(x-.0625,.0625,2.6375,x+.0625,.625,2.7625,55)[8]=.08;
  d(x-.125,.625,2.575,x+.125,.7125,2.825,29)[8]=.125;
  cylinder(d,x,.7125,2.7,.2625,.1,38,7);
 }
 joined(s,f,d,'furniture',0,5,'Marble bar and stools');
 // Fresh citrus on a rimmed tray. Every orange has its own stock
 // and loses its rounded skin when the fruit is cut.
 d(4.975,1.175,1.45,5.8625,1.2125,2.05,40);
 d(4.975,1.2125,2.0125,5.8625,1.275,2.05,55);
 streetTray(d,5.425,1.2125,2,31,32,2);
 registerFruit(s,joined(s,f,d,'furniture',0,5,'Fresh citrus tray'));
 // Twin china beer pulls on a polished brass crossbar.
 cylinder(d,6.5875,1.175,1.675,.125,.05,55,8);
 d(6.5375,1.225,1.625,6.6375,1.625,1.725,55)[8]=.12;
 d(6.3625,1.625,1.6,6.8125,1.725,1.75,55)[8]=.1;
 for(const x of [6.425,6.75]){
  d(x-.0375,1.625,1.75,x+.0375,1.7,1.9,54);
  d(x-.025,1.5625,1.85,x+.025,1.625,1.9,55);
  d(x-.025,1.7,1.8,x+.025,1.7875,1.85,29);
  d(x-.05,1.7875,1.775,x+.05,1.95,1.875,x<6.5?32:35)[8]=.16;
  d(x-.0375,1.825,1.875,x+.0375,1.9,1.8875,34);
 }
 d.send(s,'furniture',f,0,5,{tag:'Brass draught taps'});
 // A demitasse and saucer at the end of the bar.
 cylinder(d,6.0625,1.175,1.9625,.15,.025,34,6);
 cylinder(d,6.0625,1.2,1.9625,.0875,.1125,34,6);
 d(6.15,1.225,1.9375,6.2125,1.2875,1.9875,34);
 d(6.0125,1.3125,1.9125,6.1125,1.325,2.0125,40);
 d.send(s,'furniture',f,0,5,{tag:'Demitasse'});
 // Twin-group espresso machine. Leave an open recess for cups below
 // the plated head, with the portafilters projecting towards the room.
 d(7.1,1.175,1.45,8.1875,1.25,2.075,54);
 d(7.1,1.25,1.45,8.1875,1.625,1.675,35);
 d(7.1,1.625,1.45,8.1875,1.8125,2,35);
 d(7.075,1.8125,1.425,8.2125,1.8625,2.025,54);
 for(const x of [7.3625,7.8875]){
  d(x-.125,1.5375,1.7375,x+.125,1.625,1.95,54);
  d(x-.025,1.5625,1.95,x+.025,1.6125,2.1875,29);
  d(x-.0625,1.675,2,x+.0625,1.775,2.025,34);
  d(x-.0875,1.25,1.7625,x+.0875,1.3875,1.9375,34);
  d(x-.075,1.8625,1.6125,x+.075,1.975,1.7625,34);
 }
 d.send(s,'furniture',f,0,5,{tag:'Espresso machine'});
 d(5.075,1.35,.15,6.95,2.9375,.2125,9);
 d(5.15,1.425,.2125,6.875,2.8625,.2375,56);
 letters(d,'MENU',6.0125,2.45,.2375,.0375,39,1,.0125);
 d(5.35,2.35,.2375,6.675,2.375,.25,39);
 for(let i=0;i<3;i++){
  const y=2.1125-i*.275;
  letters(d,['SOUP','CAFE','TART'][i],5.7375,y,.2375,.025,41,1,.0125);
  letters(d,String(5-i),6.5125,y,.2375,.025,41,1,.0125);
 }
 s.add('trim',merge(gauges(d.take(),'trim')),f,0,{bay:5,tag:'Chalkboard menu'});
 for(const y of [1.425,2.15]){
  d(7.25,y,.15,8.625,y+.0625,.425,9);
  for(let j=0;j<5;j++){
   const x=7.35+j*.25,m=[35,33,40,35,34][j];
   d(x,y+.0625,.225,x+.1375,y+.35,.3625,m);
   d(x+.0375,y+.35,.2625,x+.1,y+.4875,.325,m);
   d(x,y+.15,.3625,x+.1375,y+.2625,.375,57);
  }
 }
 d(4.075,1.425,.15,4.8625,1.4875,.4625,9);
 for(const x of [4.2625,4.6375])herbs(d,x,1.4875,.3);
 d.send(s,'trim',f,0,5,{tag:'Back bar'});
}

function painting(s,f,d,x,l,bay,tone){
 // A matted harbour print. The cut-paper skyline stands off the sea.
 d(x-.6375,1.2625,3.35,x+.6375,2.25,3.4,55);
 d(x-.575,1.325,3.325,x+.575,2.1875,3.35,57);
 d(x-.4875,1.4125,3.3,x+.4875,1.6875,3.325,33);
 d(x-.4875,1.6875,3.3,x+.4875,2.1,3.325,45);
 d(x+.2125,1.8375,3.275,x+.35,1.975,3.3,tone);
 for(let j=0;j<5;j++){
  const a=x-.4875+j*.125;
  d(a,1.65,3.275,a+.125,1.725+.25*hash(l,j,bay),3.3,j%2?35:40);
 }
 d.send(s,'trim',f,l,bay,{tag:'Framed harbour print'});
}
function desk(d,x,studio){
 for(const a of [x+.0625,x+1.4875])d(a,0,2.55,a+.075,.7375,3.2,40);
 d(x,.7375,2.425,x+1.625,.8125,3.3125,9);
 d(x+.1375,.5375,2.6,x+.575,.7375,3.125,8);
 d(x+.275,.625,2.55,x+.425,.6625,2.6,55);
 chair(d,x+.85,2.05,-1,studio?35:46);
 if(studio){
  // Print, rolled tracing stock, plan lines and a sliding T-square.
  d(x+.175,.8125,2.6,x+1.4,.825,3.225,33);
  for(const v of [2.6875,3.075])d(x+.375,.825,v,x+1.25,.8375,v+.025,57);
  for(const u of [.375,.85,1.225])d(x+u,.825,2.7125,x+u+.025,.8375,3.075,57);
  d(x+.25,.8375,2.8,x+1.4875,.8625,2.8625,9);
  d(x+1.4875,.8125,2.5875,x+1.5625,.8625,3.1875,40);
  d(x+.0625,.8125,2.4875,x+.1375,.8875,3.2,57);
 }else openBook(d,x+.6,.8125,2.65);
 // Library lamp with a cantilevered green shade.
 d(x+.2,studio?.825:.8125,3.0625,x+.375,.85,3.225,55);
 d(x+.2625,.85,3.125,x+.3125,1.35,3.175,55);
 d(x+.2625,1.35,2.8125,x+.3125,1.4,3.175,55);
 d(x+.1125,1.2375,2.7375,x+.4625,1.35,2.9,35);
 d(x+.15,1.2125,2.7625,x+.425,1.2375,2.875,18)[10]=4;
}
function kitchen(d){
 d(8.2125,0,.425,8.7625,.1125,3.175,40);
 d(8.175,.1125,.4,8.75,.9,3.2,8)[8]=.085;
 for(let i=0;i<4;i++){
  const z=.4125+i*.7;
  d(8.125,.1375,z,8.175,.875,z+.675,41);
  d(8.075,.7625,z+.2125,8.125,.8,z+.4625,55);
 }
 d(8.0375,.9,.375,8.75,.975,3.225,28)[8]=.46;
 d(8.1375,.975,.6125,8.625,1,1.3375,29);
 for(const z of [.8,1.15])d(8.2625,1,z-.1,8.5,1.025,z+.1,37);
 d(8.125,.975,2.2375,8.575,1,2.8875,54);
 d(8.6125,.975,2.5375,8.675,1.325,2.6,54);
 d(8.3625,1.325,2.5375,8.675,1.3875,2.6,54);
 d(8.3625,1.25,2.5375,8.425,1.325,2.6,54);
}
function apartment(s,f,l){
 const warm=l===1,bed=room(levels[l],!warm),living=room(levels[l],warm);
 const night=warm?1:5,day=warm?5:1;
 // A full-floor flat. The second tenant has exchanged the bedroom
 // and sitting room, with the wet wall still on the rear elevation.
 bed(6.475,0,1.1125,8.35,.3,3.1875,40)[8]=.068;
 bed(6.4125,.3,1.025,8.4125,.5625,3.1875,39)[8]=.16;
 bed(6.35,0,3.1875,8.475,1.1125,3.325,8);
 for(const x of [6.525,7.475])bed(x,.5625,2.5625,x+.825,.725,3.1,41);
 bed(6.375,.5625,1,8.45,.675,2.475,39);
 bed(6.35,.675,1.225,8.475,.7375,1.725,warm?35:33)[8]=.08;
 bed(5.65,0,2.7375,6.2125,.6,3.2875,40);
 bed(5.6125,.6,2.7,6.25,.6625,3.325,9);
 readingLamp(bed,5.925,.6625,3,night,l);
 rug(bed,5.125,1.025,1.1625,1.4,warm?38:39);
 desk(bed,3.9,false);
 bed.send(s,'furniture',f,l,night,{tag:'Bedroom and writing desk'});
 painting(s,f,bed,7.375,l,night,38);
 // A low bookcase at the west window and an upholstered window seat.
 const books=at(.35,levels[l],warm?2.6625:D-.8875,1);
 bookcase((a,b,c,A,B,C,m)=>books(a,b,3.35-C,A,B,3.35-c,m),0,1.75,2,l);
 books.send(s,'furniture',f,l,night-1,{tag:'Window library'});
 bed(3.8125,0,.3875,5.5,.4625,.85,40);
 bed(3.775,.4625,.35,5.5375,.5375,.8875,9);
 for(const x of [3.85,4.425,5])bed(x,.5375,.4125,x+.45,.675,.775,46);
 bed.send(s,'furniture',f,l,night,{tag:'Window seat'});
 settee(living,4,2.4625,2.3375,warm?46:39,warm?38:35);
 rug(living,3.775,.55,2.8,1.7875,warm?39:38);
 for(const u of [4.525,5.7375])living(u,.0125,1.0875,u+.075,.4125,1.8125,29);
 living(4.375,.4125,1.05,5.95,.475,1.85,9);
 openBook(living,4.65,.475,1.275);
 bookcase(living,6.625,1.1,5,l+18);
 kitchen(living);
 living.send(s,'furniture',f,l,day,{tag:'Sitting room and kitchen'});
 painting(s,f,living,5.175,l,day,warm?63:38);
 breakfast(s,f,l,living,day-1);
}
function breakfast(s,f,l,d,bay){
 // Maintain a straight sightline and walking lane through both doors.
 const x=.9375;
 d(x-.2375,0,1.4625,x+.2375,.075,1.9375,40);
 d(x-.075,.075,1.625,x+.075,.7375,1.775,8);
 cylinder(d,x,.7375,1.7,.4875,.0625,9,10);
 for(const dir of [-1,1])chair(d,x,1.7+dir*.85,dir,46);
 d(x-.05,.8,1.625,x+.0875,.925,1.7625,34);
 d(x+.0875,.825,1.65,x+.15,.9,1.7375,34);
 d.send(s,'furniture',f,l,bay,{tag:'Breakfast table'});
}
function studio(s,f){
 const d=room(levels[3],false);
 for(const x of [3.975,6.075]){
  desk(d,x,true);
  d(x,1.5125,3.3625,x+1.625,2.6375,3.4,40);
  d(x+.05,1.5625,3.3375,x+1.575,2.5875,3.3625,57);
  // A pinned elevation of the arcade, including the centre bay.
  for(let i=0;i<3;i++){
   const a=x+.25+i*.3875;
   d(a,1.75,3.3125,a+.2625,2.2875,3.3375,33);
   for(const y of [1.875,2.0875])d(a,y,3.3,a+.2625,y+.025,3.3125,57);
  }
  d(x+.15,2.2875,3.3125,x+1.4,2.35,3.3375,51);
  d.send(s,'furniture',f,3,1,{tag:'Architect drafting station'});
 }
 const meeting=room(levels[3],true);
 settee(meeting,4.05,2.4625,2.2,46,35);
 bookcase(meeting,7.075,1.375,5,32);
 meeting.send(s,'furniture',f,3,5,{tag:'Studio library'});
 painting(s,f,meeting,5.1,3,5,63);
 // A basswood site model: plinth, brick massing, ribbon windows,
 // roof monitor and miniature street trees, on a trestle table.
 for(const x of [4.3875,6.0375])meeting(x,0,.7375,x+.1125,.75,1.675,40);
 meeting(4.15,.75,.65,6.4125,.825,1.7625,9);
 meeting(4.3,.825,.75,6.2625,.875,1.675,57);
 for(let j=0;j<3;j++){
  const x=4.5875+j*.4625,h=j===1?4:3;
  for(let k=0;k<h;k++){
   const y=.875+k*.1375;
   meeting(x,y,.95,x+.4375,y+.075,1.4375,28);
   meeting(x+.0375,y+.075,.975,x+.4,y+.1375,1.4125,33);
  }
  meeting(x-.025,.875+h*.1375,.9375,x+.4625,.925+h*.1375,1.45,41);
 }
 meeting(5.1375,1.475,1.0375,5.4125,1.5625,1.3375,36);
 for(const x of [4.425,6.0875]){
  meeting(x,.875,1.1,x+.0375,1.05,1.1375,8);
  meeting(x-.0625,1.05,1.0375,x+.1,1.2125,1.2,14);
 }
 // Foamed model board has the colours of the full-size materials.
 const model=gauges(meeting.take(),'furniture');
 for(const a of model)if(a[1]>=(levels[3]+.875)*80)a[8]=.065;
 s.add('furniture',model,f,3,{bay:5,tag:'Design review and scale model'});
 breakfast(s,f,3,meeting,4);
}
function lighting(s,f,l,h){
 // Keep all luminaires over the finished deck, clear of the well.
 for(const [x,z,bay] of [[1.8,1.775,0],[5.375,1.775,1],[1.8,mid,2],[1.8,9.125,4],[6.25,9.125,5]]){
  const d=at(x,levels[l],z);
  if(!l||bay===2){
   pendant(d,0,h);
  }else{
   const w=l===3?.8375:.425;
   d(-w,h-.35,-.1375,w,h-.25,.1375,55);
   d(-w+.0625,h-.4,-.1125,w-.0625,h-.35,.1125,l===3?50:18)[10]=4;
  }
  d.send(s,'trim',f,l+1,bay,{tag:l&&bay!==2?'Ceiling light':'Opal pendant'});
 }
}

export function eastArcade(s){
 const f=s.frame('East Arcade');
 f.fitted=true;f.x=west+W/2;f.z=north+mid;
 base(s,f);
 for(let l=0;l<4;l++){
  const h=levels[l+1]-levels[l];
  frame(s,f,l,h);
  partitions(s,f,l,h);
  stair(s,f,l,h);
  exterior(s,f,l,h);
  lighting(s,f,l,h);
  if(l===1||l===2)apartment(s,f,l);
 }
 bookshop(s,f);
 bistro(s,f);
 studio(s,f);
 roof(s,f);
 return f;
}
