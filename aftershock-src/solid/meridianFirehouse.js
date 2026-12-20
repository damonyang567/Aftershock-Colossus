// Ladder 17, Meridian. The apron faces east towards the avenue, clear of
// the Steam Works stacks. Local +x goes across the facade, +z goes out.
// All coordinates below are metres from the centre of the front pier.
import {pen,stock,gauges,letters,cylinder} from './kit.js';
import {merge,writeRun} from './runs.js';
import {doubleHungWindow,casementWindow} from './windowKit.js';
import {raised} from './signmaker.js';
import {floorLamp,rug,mug,herbs,framedPrint,bookshelf,readingLamp,pendant} from './suites.js';
import {slateProfile} from './slate.js';
import {works,register} from './coach.js';
import {sheet,wheel,compact} from './saloon.js';
import {hydrant} from './streetworks.js';

// The walking controller stops at world x = -63 on this block. The
// inside of the rear wall is at -63.125 and all aisles are east of it.
const east=-51.15,axis=-65.875,span=6.75,half=span/2,rear=-12.125;
const levels=[.2,5.6,9.8,13.8],hands=[-1,1];
const at=(x,y,z,side=0)=>pen(east+z,y,axis-x,(1+side)&3);
const bay=(x,z)=>(x<0?2:0)+(z<foot?0:1);
const mirror=(d,k)=>(a,b,c,A,B,C,...args)=>k>0?d(a,b,c,A,B,C,...args):d(-A,b,c,-a,B,C,...args);
const snap=x=>Math.round(x*80)/80;
const foot=-5.125,turn=-9.15,landing=-10.75,left=1.725,right=5.55;
const poleX=1.45,poleZ=-1.975,hatch=1.025;
const towerX=-half,towerZ=-5.75;

function fit(s,f,d,kind,l,id,tag,gauge=kind){
 const parts=d.take();
 for(const a of parts){
  if(a[8]!=null)continue;
  // Enamel is a finish over framed doors. Gauge each bed rail and
  // appliance before clipping its joints, so broken stock keeps its mass.
  const m=a[6];
  if(m===24)a[8]=.065;
  else if(kind==='sash'&&m===32)a[8]=.115;
  else if(kind==='sash'&&m===35)a[8]=.22;
  else if(kind==='furniture'){
   if(m===29||m===11)gauges([a],'fixture');
   else if(m===38)a[8]=.18;
   else if(m===39)a[8]=.27;
  }
 }
 return s.add(kind,merge(stock(gauges(parts,gauge))),f,l,{bay:id,tag});
}

// A piece of the lot is beyond the old quay. Fill only missing stock,
// including the curved kerb and the paint on the pier's existing asphalt.
function yard(s){
 const d=at(0,0,0),old=[];
 const lot=d(-7.625,-1.875,-13.25,7.625,-1.5375,3.15,1);
 const meets=a=>a[0]<lot[3]&&a[3]>lot[0]&&a[2]<lot[5]&&a[5]>lot[2]&&a[1]<12&&a[4]>lot[1];
 for(const n of s.nodes)if(n.kind==='road'&&meets(n.bounds)){
  for(const r of n.peek())if(meets(r))old.push(r.slice());
 }
 d(-7.625,-1.5375,-13.25,7.625,-.25,3.15,2);
 d(-7.625,-.25,-13.25,7.625,0,3.15,16);
 d(-7.625,0,-13.25,7.625,.15,3.15,21);
 s.add('road',merge(stock(d.take(),old)),null,0,{tag:'Firehouse • quay extension',pinned:true});
 // A flush trench grate between two stone nosings, with the slots cut
 // down to a dark bed. The tyre guides replace the concrete floor skin.
 for(const k of hands){
  const p=mirror(d,k);
  for(const x of [half-1.8,half+1.8])p(x-.05,.15,-11.3,x+.05,.2,2.4125,23);
  p(.875,.15,-11.4,5.875,.2,-11.3,23);
  p(0,.15,.65,7.05,.2,.75,20);
  p(0,.15,.75,7.05,.175,.975,29)[8]=.18;
  for(let j=0;j<47;j++)p(j*.15,.175,.75,j*.15+.0875,.2,.975,36)[8]=.2;
  p(0,.15,.975,7.05,.2,1.075,20);
 }
 d(-7.05,.15,rear-.3,7.05,.2,1.075,5);
 d(-7.05,.15,1.075,7.05,.2,2.4125,21);
 s.add('road',merge(stock(d.take())),null,0,{pinned:true,tag:'Apparatus floor, drains and bay stripes'});
 hydrant(s,east+2.8625,axis-6.925);
}

// Working strengths in MPa, grouped by storey, aisle and pier line.
// The right aisle has two open wells. The left carries the hose tower.
const masonry=[
 [[3,3,3],[2.8,2.8,2.8],[2.6,2.6,2.6]],
 [[2,2,2],[1.8,1.8,1.8],[1.6,1.6,1.6]],
 [[.95,1.25,.95],[.95,1.15,.95],[.7,.7,.7]]
];
function structure(s,f){
 for(let l=0;l<3;l++){
  const d=at(0,levels[l],0),h=levels[l+1]-levels[l];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const x=(i-1)*span,z=[rear,foot,0][j],id=bay(x,z);
   d(x-.3,0,z-.3,x+.3,h-.3,z+.3,7);
   d.send(s,'post',f,l,id,{strength:1e6*masonry[l][i][j],tag:'Load-bearing common-bond brick pier'});
   if(i===1&&j===1){
    // Split oak casing and a cast shoe. Keep the masonry core exposed
    // to the solver all the way from its socket to the underside above.
    for(const [b,t,r,m] of [[0,.2125,.375,29],[.2125,1.1,.3375,8],[1.1,1.175,.3625,9],
     [h-.55,h-.4125,.3625,51],[h-.4125,h-.3,.4125,28]]){
     for(const k of hands){
      const p=mirror(d,k);
      p(.3,b,z-r,r,t,z+r,m);
      p(0,b,z+.3,.3,t,z+r,m);p(0,b,z-r,.3,t,z-.3,m);
     }
    }
    fit(s,f,d,'trim',l,id,'Cast shoe and oak pier jacket');
   }
  }
  for(const k of hands)for(let j=0;j<2;j++){
   const x=k<0?-7.05:0,X=k<0?0:7.05,z=j?foot:rear-.3,Z=j?.3:foot;
   const id=bay(k*half,z+.5);
   // The through cuts go through the plaster, timber and finished
   // floor together. No invisible slab, bar or joist crosses either well.
   const deck=(a,b,A,B)=>{
    if(a>=A||b>=B)return;
    d(a,h-.3,b,A,h-.275,B,12);
    d(a,h-.275,b,A,h-.05,B,8)[8]=.53;
    d(a,h-.05,b,A,h,B,l===2?43:9);
   };
   if(k<0||l===2&&j)deck(x,z,X,Z);
   else{
    const a=j?poleX-hatch:left,b=j?poleZ-hatch:landing;
    const A=j?poleX+hatch:right,B=j?poleZ+hatch:foot;
    deck(x,z,X,b);deck(x,b,a,B);deck(A,b,X,B);deck(x,B,X,Z);
   }
   // Deep girders between the piers. Trim the stair-side bearer back
   // to the stringer, and stop both ends short of the post sockets.
   if(j){
    const beam=(a,b)=>d(a,h-.575,z-.1125,b,h-.3,z+.1125,8);
    if(k>0){beam(.4125,left);beam(right,span-.3);}
    else beam(k<0?-span+.3:.4125,k<0?-.4125:span-.3);
   }
   d.send(s,'slab',f,l+1,id,{tag:l===2?'Slate and timber roof diaphragm':'Oak floor and joisted diaphragm'}).girder=.575;
  }
 }
}

function guard(d,a,b,z){
 d(a,0,z-.05,b,.075,z+.05,40);
 d(a,.95,z-.05,b,1.025,z+.05,9);
 d(a,.9,z-.0375,b,.95,z+.0375,55);
 const n=Math.ceil((b-a)/.2);
 for(let i=0;i<=n;i++){
  const r=i%5&&i!==n?.01875:.0375,u=a+.05+(b-a-.1)*i/n;
  d(u-r,.075,z-r,u+r,.9,z+r,29);
 }
}
function stair(s,f,l){
 const y=levels[l],h=levels[l+1]-y,n=l?11:14,rise=h/(2*n),pitch=(foot-turn)/n;
 const d=at(0,y,0);
 for(const up of [false,true]){
  const a=up?3.5:left,b=up?right:3.4;
  for(let i=0;i<n;i++){
   const top=(i+1+(up?n:0))*rise,z=turn+(up?i:n-1-i)*pitch;
   const lo=Math.max(0,top-rise-.075);
   d(a,lo,z,b,top-.05,z+pitch,8)[8]=.35;
   const front=up?z:z+pitch-.0375;
   d(a,top-.05,front,b,top,front+.0375,55)[8]=.085;
   d(a,top-.05,up?z+.0375:z,b,top,up?z+pitch:z+pitch-.0375,9);
   // The cast handrail uses the engine's two inclined iron profiles.
   // The centre newel ends at the landing, leaving its full depth free.
   for(const x of [a+.075,b-.075]){
    const end=!i||i===n-1,r=end?.05:.025,u=up?z+r:z+pitch-r;
    d(x-r,top,u-r,x+r,top+.85,u+r,end?40:29);
    const rail=d(x-.0375,top+.85,z,x+.0375,top+.925+rise,z+pitch,29);
    rail[10]=up?5:6;rail[8]=.055;
    if(end)d(x-.0625,top+.775,u-.0625,x+.0625,top+.85,u+.0625,55);
   }
  }
  fit(s,f,d,'stair',l,0,up?'Oak return flight':'Oak rising flight','trim');
 }
 const t=h*.5;
 d(left,t-.225,landing,right,t-.05,turn,8)[8]=.42;
 d(left,t-.05,landing,right,t,turn,9);
 d.send(s,'stair',f,l,0,{tag:'Oak half landing'});
 const rail=at(0,y+t,0);
 guard(rail,left,right,landing+.0625);
 fit(s,f,rail,'trim',l,0,'Landing rail');
 for(const x of [left,right]){
  const dir=x===left?1:-1;
  const r=at(x+dir*.0625,y+t,0,1);
  guard(r,.025-turn,-landing-.125,0);
  r.send(s,'trim',f,l,0,{tag:'Landing return'});
  const edge=at(x-dir*.0625,y+h,0,1);
  guard(edge,-foot,-landing,0);
  edge.send(s,'trim',f,l+1,0,{tag:'Stairwell balustrade'});
 }
 const railTop=at(0,y+h,0);
 guard(railTop,left-.1125,right+.1125,landing-.0625);
 if(l===2)guard(railTop,left-.1125,3.45,foot+.0625);
 railTop.send(s,'trim',f,l+1,0,{tag:'Gallery edge'});
}

function firePole(s,f){
 const d=at(poleX,levels[0],poleZ);
 cylinder(d,0,0,0,.825,.0375,37,26);
 cylinder(d,0,.0375,0,.225,.05,55,12);
 cylinder(d,0,.0875,0,.1125,.1125,55,8);
 d.send(s,'trim',f,0,1,{tag:'Fire pole • rubber landing pad and brass socket'});
 for(let l=0;l<3;l++){
  const p=at(poleX,levels[l],poleZ),h=levels[l+1]-levels[l],start=l?0:.2;
  // Three millimetres of brass around a hollow core.
  const tubeWall=(...args)=>{p(...args)[8]=1-(.047/.05)**2;};
  cylinder(tubeWall,0,start,0,.05,h-start-(l===2?.425:0),55,8);
  if(l===2){
   cylinder(p,0,h-.425,0,.1,.075,55,8);
   cylinder(p,0,h-.35,0,.225,.05,55,12);
  }
  const tube=p.send(s,'trim',f,l,1,{tag:'Polished brass fire pole'});
  tube.surface=.025;tube.stock=true;tube.blend=true;
  // Only the two plain lengths have a constant section. The ceiling
  // flanges, pad, socket and a cut or released length keep the full die.
  if(l<2){
   const blank=new Uint32Array(4*tube.count);let i=0;
   for(const a of tube.peek()){writeRun(blank,i,a);i+=4;}
   (s.uprights??=new Map()).set(tube.id,blank);
  }
  if(!l)continue;
  const r=at(poleX,levels[l],poleZ);
  guard(r,-1.0875,1.0875,1.0875);
  r.send(s,'trim',f,l,1,{tag:'Pole well • oak cap rail'});
  for(const k of hands){
   const side=at(poleX+k*1.0875,levels[l],poleZ,1);
   guard(side,-1.025,1.025,0);
   side.send(s,'trim',f,l,1,{tag:'Pole well • iron balusters'});
  }
 }
}

// The ladder projects through the opening. The inner red bead follows
// a higher ellipse than the fly section, including at its two top rails.
// Build the fanlight and masonry from shared chords so the shot that
// clears a pane also sees daylight between the surviving glazing bars.
function fanlight(s,f,x,id){
 const r=2.525,rise=1.45,base=levels[0]+3.05;
 const d=at(x,base,0),glass=at(x,base,0),runs=[],bands=[];
 const cuts=[0,.2,.4,.6,.775,.9125,.9875,1.025,1.0375,1.1,1.125,1.2125,
  1.2875,1.325,1.3375,1.4125,1.45,1.5,1.5125,1.6,1.6875,1.7375,1.7625,1.775];
 const offsets=[-.4125,-.325,-.1125,0,.0625,.325];
 const chord=(y,dr)=>(r+dr)*Math.sqrt(Math.max(0,1-(y/(rise+dr))**2));
 const edge=y=>[...offsets.map(dr=>chord(y,dr)),half-.3];
 function band(k,b,t,l,u,L,U,z,Z,m,n){
  const draw=mirror(m===47?glass:d,k),first=runs.length;
  const rect=(h,a,A)=>[east+z,base+h,axis-x-(k>0?A:-a),east+Z,axis-x-(k>0?a:-A)];
  for(let i=0;i<n;i++){
   const v=(i+.5)/n;
   const a=draw(l+(L-l)*v,b+(t-b)*i/n,z,u+(U-u)*v,b+(t-b)*(i+1)/n,Z,m);
   if(!a||m===47)continue;
   if(m===32||m===55)a[8]=m===32?.115:.065;
   runs.push(a);
  }
  if(runs.length>first)bands.push({first,end:runs.length,low:rect(b,l,u),high:rect(t,L,U)});
 }
 for(let i=1;i<cuts.length;i++){
  const b=cuts[i-1],t=cuts[i],a=edge(b),A=edge(t);
  // Bound the step normal to the fastest moving chord. Apply its
  // course heights across the entire reveal, including the glass.
  const travel=Math.max(...a.map((v,j)=>v-A[j])),h=t-b;
  const steps=Math.max(1,Math.ceil(travel*h/(.0875*Math.hypot(travel,h))));
  // The alternating projection catches light at the bed joints.
  const stone=Math.floor(Math.asin((t+b)/3.55)*12/Math.PI)%2?.4125:.45;
  const shells=[[.075,.2625,32],[.2375,.2625,47],[-.0875,.2625,32],
   [-.225,.475,55],[-.225,stone,28],[-.225,.3,7]];
  for(let j=0;j<shells.length;j++)if(a[j+1]>a[j]){
   for(const k of hands)band(k,b,t,a[j],a[j+1],A[j],A[j+1],...shells[j],steps);
  }
 }
 // Radial glazing bars sit on the outward face of the glass. Their
 // feet tuck into the bottom rail, well above the pedestrian opening.
 for(let j=1;j<=8;j++){
  const angle=j*Math.PI/16,c=Math.cos(angle),v=Math.sin(angle);
  const l=(r-.35)*c,u=(r-.0875)*c,w=.03125/Math.max(.45,v);
  const steps=Math.min(Math.round(.2625*v*80),Math.max(1,Math.ceil(c*6)));
  for(const k of j===8?[1]:hands)band(k,1.1*v,1.3625*v,l-w,l+w,
   u-w,u+w,.2625,.325,32,steps);
 }
 const arch=s.add('wall',runs,f,0,{bay:id,tag:'Segmented limestone archivolt and bronze fanlight bead'});
 arch.surface=slateProfile(arch,{bands});arch.stock=true;
 fit(s,f,glass,'glass',0,id,'Radial fanlight • recessed blue glass');
}

function portal(s,f,x){
 const d=at(x,levels[0],0),id=bay(x,0),edge=half-.3;
 const r=2.525,spring=3.05;
 fanlight(s,f,x,id);
 for(const k of hands){
  const p=mirror(d,k);
  p(r,0,-.225,edge,spring,.3,28);
  p(r-.1125,0,-.0875,r,spring,.325,32);
  p(r,0,.3,edge,.475,.45,20);
  for(let j=0;j<7;j++){
   const y=.475+j*.35;
   p(r,y,.3,edge,y+.325,.3875,28);
  }
  p(r-.0375,2.925,.3,edge,spring,.475,51);
  p(2.1,2.975,.075,r-.1125,spring,.2625,32);
  p(2.0875,3.0125,.2625,r-.1125,spring,.325,55)[10]=6;
  p(0,4.825,-.225,edge,5.1,.3,7);
 }
 for(let i=0;i<6;i++){
  const a=.1875+i*.025,y=4.45+i*.0625;
  d(-a,y,.475,a,y+.0625,.5875,28);
 }
 d(-.1875,4.5125,.5875,.1875,4.7875,.6125,35);
 letters(d,x<0?'17':'31',0,4.5625,.6125,.025,55,1,.025);
 d(-.3375,4.825,.3,.3375,4.9,.6125,51);
 fit(s,f,d,'wall',0,id,'Rusticated jambs, numbered key and red door stop');
 for(const k of hands){
  const p=mirror(d,k);
  // One glazed folding leaf lies against the return, its partner faces
  // the street. Both are open. Narrow sight lights belong to each leaf.
  function leaf(draw,a,b,lights){
   const stile=lights>1?.1125:Math.min(.075,snap((b-a)/4)),L=a+stile,R=b-stile;
   draw(a,.0625,.2,b,.2625,.325,32);
   draw(a,.2625,.2,L,2.975,.325,32);
   draw(R,.2625,.2,b,2.975,.325,32);
   draw(L,.2625,.225,R,1.3125,.3,32);
   draw(L,1.3125,.2,R,1.45,.325,32);
   draw(L,2,.2,R,2.0625,.325,32);
   draw(L,2.625,.2,R,2.975,.325,32);
   const pitch=(R-L+.0625)/lights;
   for(let j=0;j<lights;j++){
    const l=L+j*pitch,u=l+pitch-.0625;
    if(j)draw(l-.0625,.2625,.2,l,2.625,.325,32);
    // Separate panes stop at each rail. The raised panels below have
    // a recessed walnut shadow line on all four sides.
    for(const [y,t] of [[1.45,2],[2.0625,2.625]])draw(l,y,.25,u,t,.275,10);
    draw(l+.0125,.3375,.3,u-.0125,1.2375,.3125,40);
    draw(l+.0375,.3625,.3125,u-.0375,1.2125,.3375,32);
   }
   draw(a,.1,.325,b,.2,.35,55)[10]=6;
   for(const h of [1.3625,2.7125])draw(a,h,.325,b,h+.0375,.35,55)[10]=6;
  }
  // Fold the occupied bay tight to the jamb. Both painted guides must
  // leave shoulder room between the door hardware and the parked cab.
  const hinge=x<0?2.25:1.85;
  leaf(p,hinge,r-.1125,1);
  const folded=(a,b,c,A,B,C,m)=>p(hinge+.325-C,b,a,hinge+.325-c,B,A,m);
  leaf(folded,.35,2.125,3);
  for(const y of [.3125,1.2375,2.7875]){
   p(hinge-.025,y,.325,hinge+.175,y+.0875,.4,29);
   p(hinge-.025,y-.025,.4,hinge+.05,y+.1125,.4375,55)[10]=6;
   p(hinge+.1,y+.025,.4,hinge+.1375,y+.0625,.425,55);
  }
  // Face the pulls out onto the apron, clear of the walk past the pump.
  for(const h of [.8625,1.2125]){
   p(hinge+.0125,h-.025,2.125,hinge+.1125,h+.075,2.15,29);
   p(hinge+.0375,h,2.15,hinge+.0875,h+.05,2.225,55);
  }
  p(hinge+.0375,.8625,2.225,hinge+.0875,1.2625,2.2625,55)[10]=6;
  fit(s,f,d,'sash',0,id,'Open signal-red folding apparatus door');
 }
}

function lantern(s,f,x){
 const d=at(x,levels[0],0);
 d(-.125,1.95,.4,.125,2.875,.525,29);
 d(-.0625,2.125,.525,.0625,2.25,.775,55);
 for(const [r,b,t,m] of [[.1125,2.25,2.3125,55],[.2,2.3125,2.3875,29],[.1625,2.3875,2.925,18],
  [.2125,2.925,3,29],[.175,3,3.05,55],[.1125,3.05,3.1,29],[.0375,3.1,3.2,55]])
  d(-r,b,.7375-r,r,t,.7375+r,m);
 for(const k of hands)for(const j of hands){
  const a=.1625*k,b=.7375+.1625*j;
  d(a-.0125,2.3875,b-.0125,a+.0125,2.925,b+.0125,29);
 }
 fit(s,f,d,'trim',0,bay(x,0),'Brass and opal gas lantern','fixture');
}

// Raised company badge. The four flared arms have a narrow brass reveal
// around the red enamel, with the company number on a second boss.
function badge(s,f){
 const d=at(0,levels[0]+3.975,0);
 for(const k of hands){
  const p=mirror(d,k);
  for(let i=0;i<6;i++){
   const a=.175+i*.05,r=.125+i*.025;
   p(a,-r,.4,a+.05,r,.4625,55);
   d(-r,k>0?a:-a-.05,.4,r,k>0?a+.05:-a,.4625,55);
   if(i===5)continue;
   p(a,.025-r,.4625,a+.05,r-.025,.4875,32);
   d(.025-r,k>0?a:-a-.05,.4625,r-.025,k>0?a+.05:-a,.4875,32);
  }
 }
 for(let j=-9;j<9;j++){
  const y=(j+.5)*.025,r=Math.sqrt(.225**2-y*y);
  d(-r,j*.025,.4,r,(j+1)*.025,.5125,55);
  if(Math.abs(y)<.1875){
   const w=Math.sqrt(.1875**2-y*y);
   d(-w,j*.025,.5125,w,(j+1)*.025,.5375,35);
  }
 }
 letters(d,'17',0,-.0875,.5375,.025,41,1,.025);
 fit(s,f,d,'trim',0,1,'Ladder company • brass and enamel Maltese cross','fixture');
}

function entrance(s,f){
 for(const k of hands)portal(s,f,k*half);
 for(const x of [-span,0,span]){
  const p=at(x,levels[0],0);
  p(-.3,0,.3,.3,.475,.475,20);
  for(let j=0;j<12;j++){
   const y=.475+.35*j;
   p(-.3,y,.3,.3,y+.325,.4,28);
   p(-.3,y+.325,.3,.3,y+.35,.3625,51);
  }
  p(-.3,4.675,.3,.3,4.875,.5,28);
  p.send(s,'trim',f,0,bay(x,0),{tag:'Rusticated granite and limestone pier'});
  lantern(s,f,x);
 }
 badge(s,f);
 const d=at(0,levels[0],0);
 d(-7.1,4.9,.3,7.1,4.9875,.525,51);
 d(-7.0625,4.9875,.3,7.0625,5.5,.45,35)[8]=.15;
 for(const y of [5,5.45])d(-7.05,y,.45,7.05,y+.025,.4875,55);
 for(const x of [-6.9875,-4.025,3.9875,6.95])d(x,5.025,.45,x+.0375,5.45,.4875,55);
 d(-7.15,5.5,.3,7.15,5.6125,.55,28);
 fit(s,f,d,'trim',1,3,'Enamel and bronze fire department frieze');
 const gilt=(...args)=>{
  const q=d(...args);q[6]=55;q[8]=.115;return q;
 };
 raised(gilt,'FIRE DEPARTMENT',0,5.0625,.45,.35,.42,true);
 letters(d,'LADDER 17',-5.5,5.125,.45,.0375,41,1,.025);
 letters(d,'ENGINE 31',5.5,5.125,.45,.0375,41,1,.025);
 d.send(s,'trim',f,1,3,{tag:'LADDER 17 • FIRE DEPARTMENT • ENGINE 31'});
}

// Lay a wall between two adjoining piers. The kit includes its own
// sill, check rails, separated lites, cords, slats and tilt wand.
function elevation(s,f,x,z,side,w,l,id){
 const d=at(x,levels[l],z,side),front=!side,h=levels[l+1]-levels[l]-.3;
 const service=!l&&side===3&&z>foot,base=l?.65:1.175,top=l===2?3.175:l?3.2625:3.975;
 const offsets=service?[0]:front?[-2,0,2]:[-w*.22,w*.22],r=service?1:front?.75:1.0125;
 let last=.3-w*.5;
 for(const u of offsets){
  const a=u-r,b=u+r;
  d(last,0,-.15,a,h,.175,7);
  if(!service)d(a,0,-.15,b,base,.175,7);
  d(a,service?2.75:top,-.15,b,h,.175,7);
  last=b;
 }
 d(last,0,-.15,w*.5-.3,h,.175,7);
 if(!service){
  d(.3-w*.5,0,.175,w*.5-.3,.1875,.25,l?26:20);
  d(.3-w*.5,.1875,.175,w*.5-.3,.2375,.2125,l?51:28);
  d(.3-w*.5,0,-.1875,w*.5-.3,.1375,-.15,l?40:29);
 }
 d.send(s,'wall',f,l,id,{tag:'Common-bond brickwork and clinker plinth'});
 if(service){
  for(const k of hands){
   const p=mirror(d,k);
   p(.8875,0,-.15,1,2.75,.2375,35);
   p(1,0,.175,1.1875,2.75,.25,28);
  }
  d(-.8875,2.525,-.1125,.8875,2.75,.2125,35);
  d(-1.25,2.75,.175,1.25,2.9375,.325,28);
  letters(d,'WATCH',0,2.575,.2125,.02,41);
  fit(s,f,d,'trim',0,id,'Open watch entrance','awning');
  return;
 }
 for(const [j,u] of offsets.entries()){
  const a=u-r,b=u+r,seed=j+id*5+side*3+l*7;
  const kit=front||l?doubleHungWindow:casementWindow;
  kit(d,a,base,b,top,.1375,1,{frameMat:front?35:40,casingMat:51,headerMat:28,
   dressing:'blinds',openRatio:.34+.09*(seed%7),tilt:[.31,-.46,.05][seed%3],slatMat:41});
  fit(s,f,d,'sash',l,id,'Divided lights and Venetian blinds');
  d(a-.1125,base-.1125,.175,b+.1125,base,.3625,28);
  d(a-.1,top,.175,b+.1,top+.125,.2875,51);
  if(front){
   for(const k of hands){
    const q=u+r*k;
    d(q-.05,base+.1,.175,q+.05,top-.1375,.275,28);
    d(q-.1125,base-.275,.175,q+.1125,base-.1125,.3,51);
   }
   if(l===1){
    // Segmental hoods spring from the lintel. A projecting centre
    // stone and two returns throw a deep shadow over the green sash.
    for(let j=0;j<18;j++){
     const v=j*.1-.9,y=top+.125+.2125*(1-((v+.05)/.9)**2);
     d(u+v,top+.125,.175,u+v+.1,y,.275,28);
     d(u+v,y,.175,u+v+.1,y+.0875,.3875,28);
    }
    d(u-.125,top+.1,.2875,u+.125,top+.4875,.425,51);
   }else{
    d(a-.1375,top+.125,.175,b+.1375,top+.2,.375,28);
    d(u-.15,top,.2875,u+.15,top+.125,.3375,28);
   }
  }
  fit(s,f,d,'trim',l,id,'Dressed window hood and sill');
 }
 if(front&&l===1){
  d(-2.925,.3,.25,2.925,.375,.8,28);
  for(let i=-15;i<=15;i++){
   const u=i*.1875,r=i%5?.01875:.0375;
   d(u-r,.375,.7-r,u+r,1.0375,.7+r,29);
   if(!(i%5))d(u-.0625,.8125,.6375,u+.0625,.9,.7625,55);
  }
  d(-2.875,1.0375,.6625,2.875,1.1125,.7375,29);
  d(-2.875,.5125,.6625,2.875,.55,.7375,29);
  for(const u of [-2.7,-1,1,2.7])d(u-.0875,.2375,.175,u+.0875,.3,.6125,51);
  fit(s,f,d,'trim',l,id,'Wrought-iron balconet');
 }
}

function exterior(s,f){
 entrance(s,f);
 for(let l=0;l<3;l++){
  for(const k of hands){
   const x=k*half;
   if(l)elevation(s,f,x,0,0,span,l,bay(x,0));
   elevation(s,f,x,rear,2,span,l,bay(x,rear));
   for(const [a,b] of [[rear,foot],[foot,0]]){
    const z=(a+b)*.5;
    elevation(s,f,k*span,z,k>0?1:3,b-a,l,bay(x,z));
   }
  }
  if(!l)continue;
  for(const x of [-span,0,span]){
   const d=at(x,levels[l],0),h=levels[l+1]-levels[l]-.3;
   d(-.3,.2125,.3,.3,.4125,.4375,51);
   d(-.3,.4125,.3,.3,h-.45,.375,28);
   for(const u of [-.2,0,.2])d(u-.05,.4125,.375,u+.05,h-.45,.4125,51);
   for(const [b,t,r,m] of [[.45,.35,.425,51],[.35,.125,.475,28],[.125,0,.525,51]]){
    d(-.3,h-b,.3,.3,h-t,r,m);
   }
   for(const u of [-.2,0,.2])d(u-.05,h-.325,.475,u+.05,h-.175,.5375,51);
   d.send(s,'trim',f,l,bay(x,0),{tag:'Fluted limestone pilaster'});
  }
 }
}

// Return every projecting course around one corner only. The cornice
// breaks at the bay lines so it cannot hold an entire frontage together.
function cornice(s,f){
 for(const [x,z,side,r,n] of [[0,0,0,span,2],[span,rear/2,1,-rear/2,2],[0,rear,2,span,2],[-span,rear/2,3,-rear/2,2]]){
  for(let j=0;j<n;j++){
   const a=-r+2*r*j/n,b=-r+2*r*(j+1)/n;
   const id=bay(side%2?x:(side===0?1:-1)*(a+b)/2,side%2?z+(side===1?-1:1)*(a+b)/2:z);
   const course=(d,y,t,back,out,m)=>{
    const e=side%2?back:out;
    d(a-(j?0:e),y,back,b+(j===n-1?e:0),t,out,m);
   };
   for(const l of [1,2,3]){
    if(l===1&&!side)continue;
    const d=at(x,levels[l],z,side);
    course(d,-.3,-.225,.3,.425,51);
    course(d,-.225,-.0625,.3,.4,28);
    course(d,-.0625,0,.3,.4875,28);
    if(l===3){
     course(d,0,.25,.0625,.4,51);
     course(d,.25,.3375,.0625,.725,28);
     course(d,.3375,.3875,.0625,.8125,51);
     course(d,.3875,.4875,.0625,.8625,28);
     course(d,.4875,.825,.0625,.3,7);
     course(d,.825,.9125,0,.425,28);
     course(d,.9125,.9375,0,.45,24);
     const num=side%2?8:9;
     for(let i=0;i<num;i++){
      const u=a+(b-a)*(i+.5)/num;
      d(u-.0875,0,.4,u+.0875,.125,.525,28);
      d(u-.1125,.125,.4,u+.1125,.2,.625,28);
      d(u-.15,.2,.4,u+.15,.25,.7,28);
      d(u+.3,.1125,.4,u+.425,.25,.475,28);
     }
    }
    fit(s,f,d,'trim',l,id,l===3?'Modillion cornice, parapet and copper drip':'Limestone water table');
   }
  }
 }
 const d=at(0,levels[3],0);
 // The raised centre of the parapet carries the date between two
 // scrolled shoulders. A double fillet picks out the edge at dusk.
 d(-2.3625,.9375,.05,2.3625,1.0875,.425,28);
 d(-1.25,1.0875,.0625,1.25,1.8375,.3875,28);
 d(-1,1.1625,.3875,1,1.75,.425,35)[8]=.1;
 letters(d,'1906',0,1.2375,.425,.0625,55,2,.0375);
 for(const k of hands){
  const p=mirror(d,k);
  for(let i=0;i<10;i++){
   const u=1.25+i*.1,t=1.6375-.475*Math.sin((i+.5)*Math.PI/20);
   p(u,1.0875,.075,u+.1,t,.325,51);
   p(u,t,.0625,u+.1,t+.0625,.4,28);
  }
  p(1.0625,1.1625,.3875,1.175,1.75,.45,51);
 }
 d(-1.3625,1.8375,0,1.3625,1.9625,.475,51);
 d(-1.425,1.9625,0,1.425,2.0375,.5125,28);
 fit(s,f,d,'trim',3,3,'1906 • carved date stone');
}

// Four hollow, mitred slate pitches. The rectangles are in world space,
// as required by slateProfile. Each step survives independently on a hit.
function hip(s,f,y){
 const x=east+towerZ,z=axis-towerX,d=pen(x,y,z);
 const runs=[],bands=[],n=32;
 for(const [side,k] of [[0,-1],[0,1],[1,-1],[1,1]]){
  const rect=r=>{
   const a=k<0?-r:r-.15,b=a+.15;
   return side?[a,.15-r,b,r-.15]:[-r,a,r,b];
  };
  const edge=(r,h)=>{
   const [a,b,A,B]=rect(r);return [x+a,y+h,z+b,x+A,z+B];
  };
  const first=runs.length;
  for(let j=0;j<n;j++){
   const [a,b,A,B]=rect(2.1-1.8*(j+.5)/n);
   const q=d(a,j/16,b,A,(j+1)/16,B,43);
   q[8]=.32;runs.push(q);
  }
  bands.push({first,end:runs.length,low:edge(2.1,0),high:edge(.3,2)});
 }
 const roof=s.add('roof',runs,f,4,{bay:2,tag:'Hose tower • hipped slate roof'});
 roof.stock=true;roof.surface=slateProfile(roof,{bands});
 const cap=pen(x,y+2,z);
 cap(-.3375,0,-.3375,.3375,.1125,.3375,24);
 cylinder(cap,0,.1125,0,.2375,.1,24,12);
 cylinder(cap,0,.2125,0,.0875,.325,55,8);
 for(let j=0;j<10;j++){
  const r=.1875*Math.sqrt(1-((j-4.5)/5)**2);
  cylinder(cap,0,.5375+j*.0375,0,r,.0375,55,8);
 }
 cap(-.025,.9125,-.025,.025,1.425,.025,24);
 cap(-.3375,1.1125,-.0125,.6375,1.15,.0125,55);
 for(let j=0;j<5;j++){
  const a=.1375-.025*j,x=.4375+j*.05;
  cap(x,1.125-a,-.0125,x+.05,1.125+a,.0125,55);
 }
 cap(-.5375,1,-.0125,-.3,1.25,.0125,24);
 fit(s,f,cap,'trim',4,2,'Copper ball and wind vane','fixture');
}

// A retracted roof light behind the stair. All six leaves are parked
// on the rear curb, leaving the opening the full length of the flight.
function roofLight(s,f){
 const d=at(0,levels[3],0),back=landing-1.3375;
 for(const x of [left-.1875,right+.125]){
  d(x,0,back,x+.0625,.0875,foot,36);
  d(x,.0875,back,x+.0625,.125,foot,29);
 }
 for(let i=0;i<6;i++){
  const a=back+.0375*i,b=i*.1;
  for(const z of [a,a+.925])d(left,b,z,right,b+.1,z+.075,35);
  for(let j=0;j<=4;j++){
   const x=left+j*(right-left-.075)/4;
   d(x,b,a+.075,x+.075,b+.1,a+.925,36);
   if(j<4)d(x+.075,b+.05,a+.075,x+(right-left-.075)/4,b+.075,a+.925,10);
  }
 }
 fit(s,f,d,'sash',3,0,'Retracted roof light • tracks and stacked panes');
}

// A hose reel and standpipe on the stair side of the drying room.
// The drum's outside cheek is open between the spokes.
function hoseReel(s,f){
 const d=at(towerX,levels[3],towerZ,1);
 const axial=(a,b,c,A,B,C,m)=>d(a,c,b,A,C,B,m);
 const ring=(r,z,h,m,inner=0)=>cylinder(axial,-.3625,z,1.375,r,h,m,24,inner);
 d(-.5875,1.1375,1.675,-.1375,1.6125,1.8625,29);
 ring(.55,1.8625,.05,32);
 ring(.425,1.9125,.3,39);
 ring(.55,2.2125,.05,32,.4875);
 for(const k of hands){
  const a=k*.3625;
  d(-.4,1.375+a-.1625,2.2125,-.325,1.375+a+.1625,2.2625,32);
  d(-.3625+a-.1625,1.3375,2.2125,-.3625+a+.1625,1.4125,2.2625,32);
 }
 ring(.2125,2.2125,.0625,32);
 ring(.0875,2.275,.05,55);
 d(-.4,1.7625,2.2625,-.325,1.8375,2.425,29);
 d(-.3875,.675,1.825,.8375,.775,1.925,32);
 d(-.4125,.775,1.825,-.3125,.95,1.925,55);
 cylinder(d,.8125,0,2,.1,1.45,32,12);
 for(const y of [0,.6,1.025,1.375])cylinder(d,.8125,y,2,.15,.075,y?55:29,12);
 cylinder(d,.8125,1.45,2,.0375,.15,55,8);
 cylinder(d,.8125,1.6,2,.2125,.0375,32,16,.175);
 d(.6125,1.6,1.975,1.0125,1.6375,2.025,32);
 d(.7875,1.6,1.8,.8375,1.6375,2.2,32);
 cylinder(axial,.8125,2,1.225,.0875,.2,32,8);
 cylinder(axial,.8125,2.2,1.225,.125,.1125,55,12);
 d(.7625,1.175,2.3125,.8625,1.275,2.3625,29);
 fit(s,f,d,'trim',3,2,'Rooftop standpipe, handwheel and canvas hose reel','fixture');
}

function hoseTower(s,f){
 const y=levels[3],d=at(towerX,y,towerZ),top=5.2;
 for(const i of hands)for(const j of hands){
  const x=i*1.525,z=j*1.525;
  d(x-.1875,0,z-.1875,x+.1875,top,z+.1875,7);
  d.send(s,'post',f,3,2,{strength:.17e6,tag:'Hose tower • masonry corner'});
 }
 for(let side=0;side<4;side++){
  const p=at(towerX,y,towerZ,side);
  if(!side){
   for(const k of hands){
    const e=mirror(p,k);
    e(1,0,1.4,1.3375,.5,1.675,26);
    e(1,.5,1.4,1.3375,2.85,1.675,7);
    e(.9,0,1.4,1,2.375,1.7125,35);
    e(1,0,1.675,1.1125,2.375,1.75,28);
   }
   p(-1,2.375,1.4,1,2.85,1.675,7);
   p(-1.1125,2.375,1.675,1.1125,2.6875,1.75,35);
   letters(p,'HOSE',0,2.425,1.75,.025,41,2,.025);
  }else{
   p(-1.3375,0,1.4,1.3375,.5,1.675,26);
   p(-1.3375,.5,1.4,1.3375,2.85,1.675,7);
  }
  for(const k of hands){
   const edge=mirror(p,k);
   edge(1,2.85,1.4,1.3375,top,1.675,7);
   edge(.9,2.85,1.4625,1,4.75,1.7,28);
   edge(.875,2.85,1.4625,.9,4.75,1.5,35);
  }
  p(-1,4.75,1.4,1,top,1.675,7);
  p(-1.1,4.75,1.675,1.1,4.8875,1.8125,28);
  for(const b of [.25,2.6875,5.05]){
   const r=side%2?1.7125:1.85;
   if(!side&&b===.25)continue;
   p(-r,b,1.7125,r,b+.1375,1.85,28);
   p(-1.3375,b,1.675,1.3375,b+.1375,1.7125,51);
  }
  // Ventilation slots cut right through the drying room. Air and
  // rounds can pass between the paired bronze-edged timber blades.
  for(let j=0;j<9;j++){
   const v=2.9+.2*j;
   p(-.875,v,1.525,.875,v+.075,1.6875,35)[8]=.16;
   p(-.875,v+.075,1.4,.875,v+.1375,1.575,8);
  }
  p(-.05,2.85,1.6875,.05,4.75,1.7375,55);
  fit(s,f,p,'wall',3,2,'Hose drying tower • louvres and stone bands');
 }
 d(-1.9,top,-1.9,1.9,top+.175,1.9,8);
 d(-2.05,top+.175,-2.05,2.05,top+.25,2.05,24)[8]=.055;
 d.send(s,'slab',f,4,2,{tag:'Hose tower • tied eaves'});
 d(-1.4,4.95,-.975,1.4,5.2,-.775,8);
 for(let i=-3;i<=3;i++){
  const x=i*.3375,b=.3+(i+3)%3*.275;
  d(x-.0875,b,-.9,x+.0875,4.95,-.85,i%2?39:46)[8]=.2;
  d(x-.1,b-.15,-.925,x+.1,b,-.825,55);
 }
 d.send(s,'trim',f,3,2,{tag:'Drying rack, hose jackets and brass couplings'});
 hoseReel(s,f);
 hip(s,f,y+top+.25);
}

// The aerial is parked as an ordinary cuttable truck. Like the fleet,
// its own +X is the nose, and its Y origin is the tyre contact patch.
const ladderModel={paint:32,axles:[-4.1,-2.75,3.85],radius:.525,track:1.0375};
const flank=(d,k)=>(a,b,c,A,B,C,...args)=>k>0?d(a,b,c,A,B,C,...args):d(a,b,-C,A,B,-c,...args);
function roofHeight(x,z){
 return 2.925-.0625*((x-3.775)/1.8)**8-.0625*(z/1.25)**8;
}
// Each wraparound beacon has its own die. The clear centre strip
// occupies a real opening between the two ruby lenses.
function beacon(x,k,d){
 const stations=[-1,-.925,-.75,-.45,-.16,.16,.45,.75,.925,1];
 const nose=t=>x+.3375-.0875*t**6;
 const colour=j=>j===4?50:52;
 if(d){
  const p=flank(d,k);
  p(x,2.825,.6,x+.325,2.9375,1.0875,29);
  p(x,2.9375,.6125,x+.3375,2.9625,1.075,54);
  for(let j=0;j<stations.length-1;j++){
   const a=stations[j],b=stations[j+1],u=nose((a+b)/2);
   p(u-.2375,2.9625,.84375+a*.21875,u,3.1375,.84375+b*.21875,colour(j),6,10);
  }
  p(x+.0125,3.1375,.625,x+.325,3.1625,1.0625,54);
  return;
 }
 const rows=stations.map(v=>[[-.025,2.9625],[0,2.9875],[.0125,3.05],
  [0,3.1125],[-.025,3.1375]].map(([a,y])=>[nose(v)+a,y,k*(.84375+v*.21875)]));
 return sheet(rows,[-.2375,0,0],10,colour,null,{rolled:true});
}
const lightBar=[2.1,5.075];
// coachFit checks the exact surviving stock of each of the six wheels,
// rolled arches, cab roof, bumper, ladder webs and emergency lights.
function pressings({axles,radius,track}){
 const shapes=[],arches=[];
 for(const axle of axles)for(const k of hands){
  const rim=wheel({W:.113},0,k,false,8);
  for(const p of rim.points){
   p[0]=axle+p[0]*radius/.327;p[1]*=radius/.327;
   p[2]=k*track+p[2]*radius/.327;
  }
  shapes.push(rim);
  const rows=[];
  for(let j=0;j<=24;j++){
   const t=Math.PI*j/24,a=Math.cos(t),b=Math.sin(t);
   rows.push([[.5875,1.26],[.605,1.2875],[.6375,1.275],[.65,1.25]].map(([r,z])=>
    [axle-r*a,radius+r*b,k*z]).concat([[axle-.65*a,1.225,k*1.25]]));
  }
  arches.push(sheet(rows,[0,0,-k*.0875],10,(i,j)=>j===1?54:32));
 }
 const stations=[-1,-.98,-.91,-.8,-.6,0,.6,.8,.91,.98,1];
 const cap=stations.map(u=>stations.map(v=>{
  const x=3.775+1.8*u,z=1.25*v;
  return [x,roofHeight(x,z),z];
 }));
 const bumper=stations.map(v=>[.3875,.4,.4375,.6125,.65,.6625].map(h=>
  [5.975-.1875*v**8-.05*((h-.525)/.1375)**6,h,v*1.3]));
 return [...shapes,...arches,sheet(cap,[0,-.1,0],4,()=>34),sheet(bumper,[-.2125,0,0],10,()=>54),
  ...hands.flatMap(k=>[truss(k,0),truss(k,10)]),
  ...hands.flatMap(k=>lightBar.map(x=>beacon(x,k)))].map(compact);
}
function fireGroup(a){
 const tag=a[10]&31;
 return tag===4?13:tag===5?14:a[9];
}

function runningGear(d){
 const {axles,radius:r,track}=ladderModel;
 let id=0;
 for(const x of axles){
  d(x-.0875,.45,-.9875,x+.0875,.6,.9875,29,675);
  d(x-.25,.35,-.25,x+.25,.7,.25,29,950);
  for(const k of hands){
   const p=flank(d,k),metal=[],tyre=[];
   d.bundle(++id);
   const ring=(a,b,c,A,B,C,m)=>{
    const q=p(x+a,b,track+c,x+A,B,track+C,m,0,m===37?12:28);
    (m===37?tyre:metal).push(q);
   };
   // Physical annulus, dished centre and bearing cap. Sample both
   // shoulders on the same grid so a missing wheel leaves an open arch.
   for(let j=0;j<42;j++){
    const b=j*.025,y=b+.0125-r,w=Math.sqrt(r*r-y*y);
    const h=Math.sqrt(Math.max(0,.3125**2-y*y)),t=Math.abs(y)>.475?.1375:.175;
    if(!h)ring(-w,b,-t,w,b+.025,t,37);
    else{
     ring(-w,b,-t,-h,b+.025,t,37);ring(h,b,-t,w,b+.025,t,37);
     const g=Math.sqrt(Math.max(0,.275**2-y*y));
     ring(-h,b,-.1125,-g,b+.025,.1875,54);ring(g,b,-.1125,h,b+.025,.1875,54);
     if(g)ring(-g,b,-.05,g,b+.025,.1125,11);
    }
   }
   ring(-.1125,.4125,.1125,.1125,.6375,.2125,54);
   d.weigh(tyre,62);d.weigh(metal,78);
   d.bundle(id+6);
   for(let j=0;j<26;j++){
    const a=-.65+j*.05,u=a+.025,w=Math.sqrt(Math.max(0,.5875**2-u*u));
    const b=r+w,t=r+Math.sqrt(.65**2-u*u);
    p(x+a,b,1.175,x+a+.05,t,1.275,32,14,10);
    p(x+a,t,1.1625,x+a+.05,1.225,1.25,32,14,10);
    p(x+a,b,1.275,x+a+.05,b+.025,1.2875,54,7,10);
   }
   d.bundle(0);
   p(x-.65,.525,.8,x+.65,1.2,.8375,37,5);
   p(x-.65,1.175,.8375,x+.65,1.225,1.1625,29,13);
   p(x-.425,.325,.4375,x+.425,.4375,.6375,11,176);
  }
 }
 for(const k of hands){
  const p=flank(d,k);
  p(-5.6,.4375,.425,5.75,.7625,.6125,11,325);
  for(const [a,b] of [[-5.625,-4.75],[-3.45,-3.4],[-2.1,3.2],[4.5,5.55]]){
   p(a,.525,1.125,b,1.225,1.25,32,22);
   p(a,.4625,1.05,b,.525,1.3,54,23);
  }
  for(const x of [-5.1,-1.68,1.65]){
   p(x-.1625,.3125,.5625,x+.1625,.6125,1.1875,11,320);
   p(x-.1875,.25,.95,x+.1875,.3125,1.25,29,184);
   p(x-.125,.3125,1.1875,x+.125,.95,1.2875,32,40);
  }
 }
 for(const x of [-5.2,-3.5,-1.5,.125,2,4.9])d(x-.1,.5625,-1.15,x+.1,.75,1.15,11,205);
 d(-5.625,.7625,-.8,5.575,.8375,.8,11,47);
 d(2.85,.775,-.45,5.325,1.3625,.45,29,568);
 d(-1.15,.775,-.6,.4,1.25,.6,17,240);
}

function cab(d){
 // The cap has a slight crown in both directions. The top rail is
 // a separate white return supporting the roof after a window breaks.
 for(let i=0;i<12;i++)for(let j=0;j<10;j++){
  const a=1.975+i*.3,b=-1.25+j*.25,t=snap(roofHeight(a+.15,b+.125));
  d(a,t-.1,b,a+.3,t,b+.25,34,14,4);
 }
 d(2,2.65,-1.2,5.525,2.825,1.2,34,14);
 d(2,.8375,-1.125,2.075,2.65,1.125,32,26);
 d(2.075,1.175,-1.125,5.525,1.2375,1.125,11,42);
 d(5.475,.6625,-1.2125,5.625,1.725,1.2125,32,24);
 d(5.15,1.425,-1.125,5.475,1.775,1.125,37,22);
 for(const k of hands){
  const p=flank(d,k);
  p(2,1.225,1.125,5.55,1.4,1.25,32,21);
  p(2,1.4,1.125,5.55,1.5625,1.25,34,18);
  p(2,1.5625,1.125,5.55,1.7375,1.25,32,17);
  for(const h of [1.35,1.5875])p(2,h,1.25,5.55,h+.025,1.2625,55,3);
  for(const [a,b] of [[2,2.1375],[3.45,3.625],[5.3375,5.525]]){
   p(a,1.7375,1.125,b,2.65,1.2125,32,18);
  }
  for(const [a,b] of [[2.1375,3.45],[3.625,5.3375]]){
   p(a,1.7375,1.125,b,1.8,1.2125,37);
   p(a,2.575,1.125,b,2.65,1.2125,37);
   p(a,1.8,1.15,b,2.575,1.1875,47);
   p(a+.05,1.6125,1.25,a+.275,1.6625,1.3125,54);
   p(a-.0375,1.225,1.25,a-.0125,1.7375,1.2625,56);
   // Paired crew seats, head restraints and a roll bar behind the cab.
   p(a+.25,1.2375,.375,a+.8,1.5,.95,56,88);
   p(a+.2,1.5,.35,a+.825,1.65,.975,46,23);
   p(a+.15,1.65,.3625,a+.2875,2.175,.9625,37,18);
   p(a+.175,2.175,.4875,a+.3,2.3625,.85,37,13);
  }
  p(2.0375,.5625,1.25,2.1,1.575,1.2875,54);
  p(2.1,.725,1.25,3.1375,.8,1.375,54,20);
  p(2.1,.975,1.25,3.1375,1.05,1.325,54,20);
  for(const x of [2.175,3.05])for(const h of [.8,1.05])
   p(x,h,1.25,x+.0375,h+.025,1.3125,37);
  // Brass-edged shield on the front crew door, clear of the grab rail.
  const face=(a,b,c,A,B,C,m)=>p(4.45+(k>0?a:-A),b,c,4.45+(k>0?A:-a),B,C,m,4);
  for(let j=0;j<6;j++){
   const y=1.1875+j*.075,w=[.075,.1625,.2125,.2375,.2375,.2][j];
   face(-w,y,1.25,w,y+.075,1.2875,55);
   if(j)face(.0375-w,y,1.2875,w-.0375,y+(j===5?.0375:.075),1.3,32);
  }
  letters(face,'17',0,1.35,1.3,.025,41,1,.0125);
  for(const h of [1.0875,1.6875])p(4.9875,h,1.25,5.0625,h+.05,1.3625,29);
  p(5,1.1375,1.3125,5.05,1.6875,1.3625,54);
  p(5.15,1.8625,1.2125,5.425,1.9375,1.5125,29);
  p(5.1,1.925,1.4,5.2375,2.375,1.6125,56);
  for(const [b,t] of [[1.95,2.075],[2.1,2.35]]){
   p(5.075,b,1.425,5.1,t,1.5875,54);
   p(5.2375,b,1.425,5.2625,t,1.5875,36);
  }
  p(5.2625,2.15,1.45,5.275,2.1875,1.5625,23);
  // Twin windscreens, canted back four lattice cells. A hit on one
  // pane cannot reveal an unbroken second sheet or a solid cab behind.
  for(let i=0;i<4;i++){
   const y=1.725+i*.23125,u=5.575-i*.025;
   p(u-.05,y,.0375,u,y+.23125,1.075,47,20);
   p(u-.0875,y,1.075,u+.025,y+.23125,1.1875,32,14);
   p(u-.075,y,0,u+.025,y+.23125,.0375,37);
  }
  // Wipers park on rubber gaskets with exposed pivots and steel arms.
  p(5.575,1.725,.0375,5.6,1.7625,1.075,37);
  p(5.5,2.6,.0375,5.5375,2.65,1.075,37);
  p(5.575,1.8125,.1125,5.6,1.85,.975,37);
  p(5.6,1.7375,.1625,5.65,1.8125,.2375,54);
  p(5.6,1.775,.2375,5.625,1.8125,.6125,29);
  p(5.6,1.8125,.5375,5.625,1.8375,.6125,54);
  for(let j=0;j<lightBar.length;j++){
   d.bundle((k<0?19:21)+j);beacon(lightBar[j],k,d);d.bundle(0);
  }
 }
 // Rub rail, deep grille with separate polished teeth, fire company
 // number, stacked headlamps and the two outboard warning lights.
 for(let j=0;j<26;j++){
  const z=-1.3+j*.1,t=5.975-.1875*((z+.05)/1.3)**8;
  d(t-.2125,.3875,z,t,.6625,z+.1,54,87,5);
 }
 d(5.625,.7875,-.65,5.675,1.45,.65,56);
 for(const h of [.7875,1.4])d(5.675,h,-.65,5.775,h+.05,.65,54);
 for(const z of [-.65,.6])d(5.675,.8375,z,5.775,1.4,z+.05,54);
 for(let j=0;j<5;j++)d(5.675,.875+j*.1125,-.6,5.725,.9+j*.1125,.6,11);
 for(let i=-8;i<=8;i++)d(5.725,.8375,i*.0675-.0125,5.7625,1.4,i*.0675+.0125,54);
 const front=(a,b,c,A,B,C,m)=>d(c,b,-A,C,B,-a,m,5);
 letters(front,'F D N Y',0,1.4875,5.625,.025,41,1,.025);
 front(-.15,1.0375,5.7625,.15,1.2,5.7875,55);
 front(-.125,1.0625,5.7875,.125,1.175,5.8,32);
 letters(front,'M',0,1.075,5.8,.0125,41,1,.0125);
 for(const k of hands)front(.075*k-.025,1.1125,5.8,.075*k+.025,1.125,5.8125,55);
 front(-.25,.425,5.975,.25,.625,6,32);
 letters(front,'17',0,.4375,6,.025,41,1,.025);
 for(const k of hands){
  const p=flank(d,k);
  p(5.625,.7875,.7,5.7,1.425,1.1375,54);
  for(const [y,m] of [[.825,50],[1.0375,50],[1.25,52]]){
   p(5.7,y-.025,.725,5.7375,y+.1625,1.1125,37);
   p(5.7375,y,.75,5.7625,y+.1375,1.0875,m);
   p(5.7625,y+.0125,.90625,5.775,y+.125,.93125,54);
  }
  p(5.625,1.475,.7875,5.675,1.6125,1.1,23);
  for(const h of [1.4625,1.65])p(5.625,h,.075,5.65,h+.025,1.1625,55,3);
  p(5.675,.6625,.75,5.9,.725,1.1625,29);
  p(5.675,.725,.9125,5.83,.8375,1.0125,54);
  // Recessed hose outlets and opposed ears on the chrome bumper.
  const socket=(a,b,c,A,B,C,m)=>p(b,c,a,B,C,A,m,12);
  cylinder(socket,.5125,5.975,.525,.1125,.0375,29,10);
  cylinder(socket,.5125,6.0125,.525,.0875,.05,55,10);
  cylinder(socket,.5125,6.0625,.525,.0625,.0125,37,8);
  for(const u of [.3875,.6])p(6.025,.5,u,6.0625,.55,u+.0375,54);
 }
 for(let i=-2;i<=2;i++)d(5.5,2.6875,i*.225-.0625,5.5625,2.7625,i*.225+.0625,23);
 // Steering column and the cuttable rim in front of the driver.
 d(4.725,1.75,-.7125,5.275,1.8375,-.625,29);
 for(let j=0;j<16;j++){
  const a=j*Math.PI/8,y=1.875+.175*Math.sin(a),z=-.675+.175*Math.cos(a);
  d(4.725,y-.0375,z-.0375,4.775,y+.0375,z+.0375,37);
 }
}

function equipment(d){
 // Compartment doors slide inside the red stiles. Dark reveals between
 // the aluminium ribs are open seams over a second recessed back pan.
 d(-5.625,.8375,-.8,2,1.225,.8,11,76);
 d(-5.625,1.225,-1.125,2,1.3125,1.125,11,71);
 d(-5.625,1.3125,-.875,2,2.0875,.875,32,53);
 d(-5.625,2.0875,-1.25,2,2.175,1.25,54,23);
 for(const k of hands){
  const p=flank(d,k);
  p(-5.625,1.225,1.125,2,1.4,1.25,32,22);
  p(-5.625,1.4,1.125,2,1.5625,1.25,34,14);
  p(-5.625,1.5625,1.125,2,2.0875,1.25,32,14);
  for(const h of [1.35,1.5875])p(-5.625,h,1.25,2,h+.025,1.2625,55,3);
  // Outrigger lockers have separate recessed pans and lift catches.
  for(const x of [-1.475,-.475,.525]){
   p(x,.5625,1.25,x+.925,1.275,1.2625,29);
   p(x+.025,.5875,1.2625,x+.9,1.25,1.275,32);
   p(x+.325,1.075,1.275,x+.6,1.175,1.2875,37);
   p(x+.35,1.125,1.2875,x+.575,1.1625,1.3125,54);
   for(const a of [.0875,.6875])p(x+a,.5625,1.2625,x+a+.15,.6125,1.3,54);
  }
  for(const x of [-5.525,-4.1875,-2.85,-1.5125,-.175]){
   p(x,1.6125,1.25,x+1.2,2.05,1.2875,29);
   for(let j=0;j<5;j++){
    const y=1.625+j*.0875;
    p(x+.0375,y,1.2875,x+1.1625,y+.075,1.3,54);
   }
   p(x+.475,1.65,1.3,x+.725,1.7,1.3375,29);
  }
  // Rails of folded canvas, accessible on both sides of the turntable.
  for(let j=0;j<4;j++){
   const a=-2.7+.05*(j%2),y=2.175+j*.0875;
   p(a,y,.55,1.725-.05*(j%2),y+.0875,.975,j%2?46:39,11);
  }
  for(const x of [-2.325,-.625,1.4])p(x,2.175,.9875,x+.075,2.6,1.05,29);
  p(-2.325,2.6,.9875,1.475,2.65,1.05,54);
  // Ball valves, intake couplings and gauges at the pump operator's panel.
  p(1.075,1.225,1.25,1.925,2.05,1.3,11,42);
  for(let i=0;i<3;i++){
   const x=1.25+i*.25;
   for(let j=0;j<2;j++){
    const y=1.425+.4*j,r=j?.0875:.1125;
    for(let t=0;t<8;t++){
     const v=r*(t/4-1),w=r*Math.sqrt(1-((t-3.5)/4)**2);
     p(x-w,y+v,1.3,x+w,y+v+r/4,j?1.3375:1.4125,j?34:55);
    }
    if(j){
     // A different reading on each discharge line, plus a red limit tick.
     for(let h=0;h<3;h++){
      const a=x+(i-1)*h*.0125;
      p(a-.0125,y+h*.0125,1.3375,a+.0125,y+(h+1)*.0125,1.35,29);
     }
     p(x+.025,y+.0375,1.3375,x+.05,y+.0625,1.35,32);
    }else{
     p(x-.05,y-.05,1.4125,x+.05,y+.05,1.425,37);
     p(x-.0875,y-.0125,1.425,x+.0875,y+.0125,1.45,32);
    }
   }
   p(x-.0625,1.6,1.3,x+.0625,1.65,1.35,[32,31,33][i]);
  }
  const print=(a,b,c,A,B,C,m)=>p(k>0?a:-A,b,c,k>0?A:-a,B,C,m,3);
  letters(print,'LADDER 17',k*(-2.225),1.4125,1.25,.01875,32,1,.0125);
  letters(print,'FDNY',k*2.65,1.4125,1.25,.01875,32,1,.0125);
 }
 d(-5.7,.525,-1.225,-5.625,2.175,1.225,32,21);
 d(-5.925,.425,-1.3,-5.6,.525,1.3,54,63);
 for(const k of hands){
  const p=flank(d,k);
  for(let j=0;j<7;j++){
   const y=.5875+.2125*j;
   for(let i=0;i<10;i++){
    const v=y+i*.05;
    p(-5.725,v,i*.0875,-5.7,Math.min(v+.1,2.1625),(i+1)*.0875,23,4);
   }
  }
  for(let j=0;j<3;j++)p(-5.775,.75+j*.25,.9625,-5.7,.9375+j*.25,1.15,j===1?23:52);
 }
}

// A pair of nested ladder rails with an open web. The same endpoints
// generate the physical diagonals and the smooth extruded side plates.
function truss(k,first,d){
 const q={points:[],quads:[]};
 for(let i=first;i<first+10;i++){
  const x=-4.1+.51*i,low=i%2?3.8375:3.3,high=i%2?3.3:3.8375;
  if(d){
   const p=flank(d,k);
   for(let j=0;j<8;j++){
    const a=low+(high-low)*j/8,b=low+(high-low)*(j+1)/8;
    p(x+j*.06375,Math.min(a,b)-.025,.4375,x+(j+1)*.06375,Math.max(a,b)+.025,.4875,54,14,10);
   }
  }else{
   const rows=[[x,low],[x+.51,high]].map(([u,y])=>[[u,y-.025,k*.4875],[u,y+.025,k*.4875]]);
   const panel=sheet(rows,[0,0,-k*.05],10,()=>54),base=q.points.length;
   q.points.push(...panel.points);
   for(const [a,b,c,e,m,t] of panel.quads)q.quads.push([a+base,b+base,c+base,e+base,m,t]);
  }
 }
 return q;
}
function aerial(d){
 // Turntable, hydraulic cradle, monitor and nested fly section.
 const ring=(a,b,r,m,g)=>cylinder((...args)=>d(...args,g),-4.1,a,0,r,b-a,m,18);
 ring(2.175,2.35,1.075,29,370);ring(2.35,2.45,1.025,54,75);
 ring(2.45,2.625,.8875,32,170);
 for(const k of hands){
  const p=flank(d,k);
  p(-4.65,2.625,.35,-3.625,3.225,.6875,32,155);
  p(-4.275,2.8625,.6875,-3.925,3.15,.7625,54,98);
  p(1.6375,2.175,.3875,1.8125,3.225,.525,11,72);
  p(-4.875,3.225,.4125,6.15,3.275,.525,32,25);
  p(-4.875,3.8625,.4125,6.15,3.9375,.525,54,23);
  for(const x of [-4.875,-4.175,6.1])p(x,3.275,.425,x+.05,3.8625,.5125,54,22);
  p(-3.775,3.325,.3125,6.175,3.3875,.375,54,12);
  for(const x of [-3.7,.85,5.525])p(x,3.275,.3125,x+.125,3.325,.45,29,16);
  p(5.725,3.3875,.325,6.175,3.6,.375,32,14);
  for(const first of [0,10]){
   d.bundle((k<0?15:17)+first/10);
   truss(k,first,d);d.bundle(0);
  }
 }
 for(let i=0;i<32;i++){
  const x=-4.8+i*.35;
  d(x,3.225,-.4125,x+.0625,3.275,.4125,54,16);
  if(i>=3)d(x+.0625,3.325,-.3125,x+.1125,3.375,.3125,54,11);
 }
 d(-4.75,3.1125,-.0875,5.975,3.225,.0875,36,24);
 d(5.925,3.025,-.1125,6.1125,3.25,.1125,32,23);
 // The deck gun has a turned coupling and a hollow, rolled outlet.
 const axial=(a,b,c,A,B,C,m)=>d(b,c,a,B,C,A,m,18);
 for(const [x,r,h,m] of [[6.1125,.1125,.05,54],[6.1625,.0875,.1,55],
  [6.2625,.1,.0625,29],[6.325,.1125,.0375,55]])
  cylinder(axial,0,x,3.1375,r,h,m,10,.05);
}
function ladderTruck(s){
 const x=east-5.575,z=axis+half,y=levels[0],table=s.finishes??=[],slot=table.length/16;
 const key=slot<32?2048+slot*32:0;
 if(key)table.push(x,z,1,0,1.25,5.975,-5.925,y+2.925,3.85,-4.1,5.5,2,y+1.7375,y+2.65,2,5.575);
 const draw=works(x,y,z,0);
 const d=(a,b,c,A,B,C,m,kg,mark)=>{
  const q=draw(a,b,c,A,B,C,m,kg);
  if(q&&mark&&key)q[10]=key+mark;
  return q;
 };
 d.pt=draw.pt;d.bundle=draw.bundle;d.weigh=draw.weigh;
 d.take=()=>merge(stock(draw.take()));
 runningGear(d);cab(d);equipment(d);aerial(d);
 const truck=register(s,d,0,'FDNY • Hook & Ladder 17',true);
 if(key)truck.coach={model:ladderModel,make:pressings,group:fireGroup};
}

// Room fittings use the same bay and level as the floor beneath them.
// Keep freestanding items independent, even when a chair is tucked in.
function furnishing(s,f,l,x,z,side,tag,draw,lift=0){
 const d=at(x,levels[l]+lift,z,side);
 draw(d);
 return fit(s,f,d,'furniture',l,bay(x,z),tag);
}
function chair(d,m=35){
 for(const k of hands)for(const j of hands){
  const x=k*.225,z=j*.2;
  d(x-.025,0,z-.025,x+.025,j>0?.925:.4375,z+.025,40);
 }
 d(-.275,.425,-.25,.275,.475,.25,9);
 d(-.25,.475,-.225,.25,.5375,.1625,m)[8]=.12;
 d(-.2125,.625,.175,.2125,.9,.225,m)[8]=.15;
 d(-.2625,.9,.15,.2625,.975,.25,40);
}
function table(d,w,r,h){
 for(const k of hands)for(const j of hands){
  const x=k*(w-.1125),z=j*(r-.1125);
  d(x-.05,0,z-.05,x+.05,h-.075,z+.05,40);
  d(x-.0625,.0625,z-.0625,x+.0625,.125,z+.0625,9);
 }
 d(.0875-w,h-.1625,.0875-r,w-.0875,h-.075,r-.0875,8)[8]=.105;
 d(-w,h-.075,-r,w,h,r,9)[8]=.45;
}
function stool(s,f,x,z,side,l,m){
 furnishing(s,f,l,x,z,side,'Bentwood chair',d=>chair(d,m));
}
function helmet(d,x,y,z,m){
 for(const [w,r,b,t] of [[.175,.2125,0,.0375],[.1375,.1625,.0375,.125],[.1125,.1375,.125,.175],[.0875,.1,.175,.2]])
  d(x-w,y+b,z-r,x+w,y+t,z+r,m)[8]=.095;
 d(x-.05,y+.0375,z+.1625,x+.05,y+.1625,z+.1875,55);
 d(x-.0125,y+.175,z-.125,x+.0125,y+.225,z+.125,29);
}
function lockers(s,f,l,x,z,side,n){
 for(let j=0;j<n;j++){
  const u=(j-(n-1)/2)*.7,d=at(x,levels[l],z,side),open=l===0&&(j%3!==1);
  d(u-.3375,0,0,u+.3375,.1125,.5875,29);
  d(u-.3375,.1125,0,u+.3375,2.1625,.0375,33);
  d(u-.3375,2.1625,0,u+.3375,2.225,.6,36);
  for(const a of [u-.3375,u+.2875])d(a,.1125,.0375,a+.05,2.1625,.5875,33);
  if(open){
   d(u-.2875,1.725,.0375,u+.2875,1.775,.5875,8);
   helmet(d,u,1.775,.325,j%2?31:32);
   d(u-.025,1.5125,.2625,u+.025,1.725,.3125,54);
   for(const k of hands){
    const a=u+.15*k;
    d(a-.0875,.1125,.1375,a+.0875,.3875,.4625,37);
    d(a-.0875,.1125,.4625,a+.0875,.2125,.5625,37);
    d(a-.1,.3875,.1375,a+.1,.4375,.4625,23)[8]=.09;
   }
   // Reflective turnout bands, front closure and a radio pocket.
   for(const [b,t,m] of [[.55,.6375,37],[.6375,.7,31],[.7,1.1875,37],[1.1875,1.25,23],[1.25,1.5625,37]])
    d(u-.2125,b,.1375,u+.2125,t,.425,m)[8]=.042;
   for(const k of hands){
    const a=u+k*.25;
    d(a-.0375,.825,.1625,a+.0375,1.5125,.4,37)[8]=.09;
   }
   d(u-.0125,.55,.425,u+.0125,1.5625,.45,55);
   d(u+.05,1.025,.425,u+.1625,1.175,.4625,29);
  }else{
   d(u-.2875,.1125,.5375,u+.2875,2.1625,.5875,l?35:33)[8]=.04;
   for(const t of [.225,1.775])for(let i=0;i<4;i++)
    d(u-.175,t+i*.0625,.5875,u+.175,t+i*.0625+.025,.6125,29);
   d(u-.1125,1.475,.5875,u+.1125,1.6125,.6125,55);
   d(u-.0875,1.5,.6125,u+.0875,1.5875,.625,57);
   d(u+.125,.85,.5875,u+.1875,1.0875,.65,54);
  }
  fit(s,f,d,'furniture',l,bay(x,z),open?'Turnout coat, boots and helmet':'Vented steel personal locker','fixture');
 }
}

function watch(s,f){
 lockers(s,f,0,6.55,-2.55,3,6);
 furnishing(s,f,0,5.25,-2.55,3,'Boot bench',d=>table(d,1.475,.2125,.475));
 // Two wall ladders on hooks beyond the changing bench. Keep the
 // aisle from the apparatus doors to the first oak tread uninterrupted.
 for(const y of [1.3,2.35]){
  const d=at(6.55,levels[0]+y,-8.625,3);
  for(const h of [0,.5375])d(-2.9,h,.1,2.9,h+.0875,.2,9);
  for(let i=-8;i<=8;i++)d(i*.3125-.0375,.0875,.125,i*.3125+.0375,.5375,.175,8);
  for(const x of [-2.75,2.75]){
   d(x-.0375,-.075,-.05,x+.0375,0,.275,29);
   d(x-.0375,0,.225,x+.0375,.125,.275,29);
  }
  fit(s,f,d,'trim',0,0,'Spare hook ladder on iron hangers');
 }
 furnishing(s,f,0,5,-6.975,0,'Watch desk • telegraph and run book',d=>{
  table(d,1.4875,.5,.8);
  d(-1.325,.8,-.3625,-.7375,.9125,.1625,40);
  d(-1.2875,.9125,-.325,-.775,1.2125,.125,55)[8]=.06;
  d(-1.25,.95,.125,-.8125,1.175,.1625,35);
  for(let i=0;i<4;i++){
   const a=-1.2125+i*.1;
   d(a,.9875,.1625,a+.0625,1.0625,.1875,i===2?52:34);
  }
  cylinder(d,-1.025,1.2125,-.0875,.15,.125,55,10);
  d(-.25,.8,-.35,.5125,.825,.2125,35);
  for(const x of [-.225,.15]){
   d(x,.825,-.3125,x+.35,.8625,.175,57);
   for(let i=0;i<5;i++)d(x+.05,.8625,i*.0625-.225,x+.275,.875,i*.0625-.2125,46);
  }
  mug(d,.775,.8,.225);readingLamp(d,1.15,.8,-.2125,1,1);
 });
 stool(s,f,4.85,-7.95,2,0,35);
 const d=at(4.875,levels[0]-.25,-8.725);
 for(const a of [-1.1875,1.1125]){
  d(a,.25,0,a+.075,1.375,.1,40);
  d(a-.0875,.25,-.1625,a+.1625,.3375,.2625,40);
 }
 d(-1.425,1.375,0,1.425,2.6,.1,40)[8]=0.21;
 d(-1.35,1.45,.1,1.35,2.525,.1375,35)[8]=.12;
 letters(d,'BOX ALARMS',0,2.2,.1375,.0375,41,1,.025);
 for(let j=0;j<3;j++)for(let i=0;i<8;i++){
  const x=-1.2+.3*i,y=1.55+j*.2;
  d(x,y,.1375,x+.225,y+.1375,.175,55);
  d(x+.0375,y+.0375,.175,x+.1875,y+.1,.1875,(j*8+i)%7?57:38);
 }
 fit(s,f,d,'trim',0,0,'Alarm box annunciator');
}

// A glazed partition with a 1.95 m clear doorway and a raised legend on
// the corridor side. Wall panels stop where the main piers take over.
function partition(s,f,l,z,side,label){
 const d=at(-half,levels[l],z,side),top=levels[l+1]-levels[l]-.3;
 const jamb=at(0,levels[l],z);
 jamb(-6.5625,0,-.075,-6.45,top,.075,40);
 jamb(-.3,0,-.0625,-.0875,top,.0625,40);
 if(l===2)jamb(-.0875,0,-.0625,.0875,top,foot-.4125-z,49);
 fit(s,f,jamb,'trim',l,bay(-half,z),'Oak partition returns');
 for(const k of hands){
  const p=mirror(d,k);
  p(1.0625,0,-.0625,3.075,1.075,.0625,8)[8]=.43;
  p(1.0625,1.075,-.0875,3.075,1.15,.0875,40);
  for(let i=0;i<4;i++){
   const a=1.1375+.475*i;
   p(a,.1375,.0625,a+.4125,.9625,.0875,9);
   p(a+.0375,.1875,.0875,a+.375,.9125,.1,8);
  }
  for(const x of [1.0625,2.025,2.975])p(x,1.15,-.0625,x+.1,2.525,.0625,40);
  for(const x of [1.1625,2.125]){
   p(x,1.15,-.0125,x+.85,2.525,.0125,10);
   p(x,2.125,-.0375,x+.85,2.175,.0375,9);
  }
  p(.975,0,-.0875,1.0625,2.525,.0875,40);
 }
 d(-3.075,2.525,-.0875,3.075,2.65,.0875,40);
 d(-3.075,2.65,-.0625,3.075,top,.0625,49);
 d(-1.0875,2.65,.0625,1.0875,3.025,.1125,35)[8]=.085;
 letters(d,label,0,2.7125,.1125,.0375,41,1,.025);
 fit(s,f,d,'wall',l,bay(-half,z),label+' • glazed oak partition');
}

function bunks(s,f){
 partition(s,f,1,-6.15,0,'BUNKS');
 const w=at(0,levels[1],0),a=rear+.3,b=-6.0875;
 w(-.0875,0,a,.0875,3.9,b,49);
 w(-.125,0,a,-.0875,.2,b-.125,40);
 w(-.125,1.05,a,-.0875,1.125,b-.125,9);
 w.send(s,'wall',f,1,2,{tag:'Bunkroom partition'});
 for(const k of hands)for(let j=0;j<2;j++){
  const z=-7.225-2.25*j,x=-half+k*1.875;
  furnishing(s,f,1,x,z,k>0?2:0,'Double berth • iron bedstead, wool blankets and pillows',d=>{
   for(const a of [-1.075,1.025])for(const b of [-.5,.45]){
    d(a,0,b,a+.05,2.05,b+.05,29);
    d(a-.0125,2.05,b-.0125,a+.0625,2.1125,b+.0625,55);
   }
   for(const y of [.35,1.48]){
    d(-1.075,y-.075,-.45,1.075,y,.45,29)[8]=0.012;
    d(-1.025,y,-.45,1.025,y+.15,.45,39);
    d(-.9625,y+.15,-.4,-.5625,y+.275,.4,41)[8]=.12;
    const blanket=j?46:38;
    d(-.4375,y+.15,-.4625,1.025,y+.2125,.4625,blanket);
    d(-.45,y+.2125,-.4625,-.25,y+.25,.4625,39);
    for(const u of [.6875,.8])d(u,y+.2125,-.4625,u+.0625,y+.225,.4625,39);
    for(const a of [-1.075,1.025])d(a,y+.375,-.45,a+.05,y+.425,.45,29);
   }
   d(-1.025,1.85,-.5,1.025,1.9,-.45,29);
   for(const a of [.45,.9125])d(a,0,.4625,a+.05,1.925,.525,29);
   for(let i=0;i<5;i++)d(.5,.25+i*.275,.4625,.9125,.2875+i*.275,.525,54);
  });
  furnishing(s,f,1,-half+k*2.45,z-1.1875,0,'Nightstand, reading light and book',d=>{
   table(d,.35,.3,.6125);
   readingLamp(d,-.1125,.6125,-.1,j+5,k+2);
   d(.025,.6125,.025,.3125,.6625,.2375,57);
   d(.025,.6625,.025,.3125,.675,.2375,35)[8]=.08;
  });
 }
 lockers(s,f,1,-half,rear+.325,0,7);
}

function kitchen(s,f){
 furnishing(s,f,1,6.45,-2.925,3,'Enamel kitchen • sink, range, icebox and oak cupboards',d=>{
  // An open, recessed sink between two worktops.
  d(-2.55,0,0,1.4125,.1375,.575,40)[8]=0.13;
  d(-2.55,.1375,0,1.4125,.875,.575,41)[8]=0.112;
  d(-2.5875,.875,0,-.7375,.95,.7,34);
  d(.1375,.875,0,1.45,.95,.7,34);
  d(-.7375,.875,0,.1375,.95,.15,34);
  d(-.7375,.875,.575,.1375,.95,.7,34);
  d(-.7375,.875,.15,.1375,.8875,.575,36);
  d(-.325,.95,.05,-.275,1.225,.1125,54);
  d(-.325,1.225,.05,-.275,1.275,.3625,54);
  d(-.325,1.175,.3125,-.275,1.225,.3625,54);
  for(let j=0;j<7;j++){
   const u=-2.5125+.55*j;
   d(u,.1625,.575,u+.5125,.85,.625,9);
   d(u+.0375,.2,.625,u+.475,.8125,.65,8);
   d(u+.175,.7,.65,u+.3375,.7375,.6875,55);
  }
  // A cast hob with a covered pot, oven door, loop handle and four knobs.
  d(-2.525,.95,.0375,-1.45,.9875,.65,29);
  for(const x of [-2.25,-1.725])for(const z of [.1875,.4875])
   cylinder(d,x,.9875,z,.125,.025,11,8);
  cylinder(d,-2.25,1.0125,.4875,.15,.1875,24,10);
  cylinder(d,-2.25,1.2,.4875,.1625,.025,54,10);
  d(-2.2875,1.225,.45,-2.2125,1.275,.525,37);
  d(-2.475,.2375,.6875,-1.525,.8375,.7375,34);
  d(-2.3625,.325,.7375,-1.6375,.6125,.7625,47);
  d(-2.3375,.65,.7375,-1.6625,.7,.8,29);
  for(let i=0;i<4;i++)d(-2.4+i*.225,.75,.7375,-2.325+i*.225,.825,.775,29);
  // Fridge with a handle, freezer seam and duty roster under a magnet.
  d(1.4875,0,0,2.5125,2.1,.7,34)[8]=.028;
  d(1.4875,1.425,.7,2.5125,1.475,.725,29);
  for(const y of [.875,1.55])d(1.6,y,.7,1.65,y+.375,.7875,54);
  d(1.875,1.025,.7,2.2625,1.35,.725,57);
  d(2,1.3,.725,2.1125,1.375,.75,32);
  for(const u of [.4875,.725,.9625])mug(d,u,.95,.3875,u>.8?35:34);
  herbs(d,1.2375,.95,.225);
 });
 // Tuck the chair seats under the top, leaving the full galley aisle
 // open from the stair landing past the oven to the icebox.
 const centre=3.675;
 furnishing(s,f,1,centre,-2.25,0,'Mess table • places set for the next watch',d=>{
  table(d,.6,1.1875,.775);
  for(const k of hands)for(const j of hands){
   const x=.3375*k,z=.575*j;
   cylinder(d,x,.775,z,.1875,.025,34,10);
   cylinder(d,x,.8,z,.1125,.0125,45,8);
   d(x-.15,.775,z+.225,x+.15,.7875,z+.25,54);
   mug(d,x,.775,z-.3,k===j?35:34);
  }
  herbs(d,0,.775,0);
 });
 for(const k of hands)for(const j of hands)stool(s,f,centre+k*.75,-2.25+j*.575,k>0?1:3,1,40);
}
function lounge(s,f){
 const make=(x,z,angle,tag,draw,y)=>furnishing(s,f,1,x,z,angle,tag,draw,y);
 make(-3.625,-3.2,0,'Woven lounge rug',d=>rug(d,-1.4875,-1.125,1.4875,1.125,21));
 for(const [x,z,side] of [[-3.475,-1,2],[-5.925,-3.325,1]]){
  make(x,z,side,'Club settee • piping and loose cushions',d=>{
   for(const k of hands)for(const j of hands){
    const a=k*1.175,b=j*.3375;
    d(a-.05,0,b-.05,a+.05,.175,b+.05,40);
   }
   d(-1.325,.175,-.475,1.325,.35,.475,40);
   d(-1.325,.35,-.475,1.325,.9375,-.2875,38);
   for(const a of [-1.325,1.125])d(a,.35,-.2875,a+.2,.6875,.475,38);
   for(let j=0;j<3;j++){
    const a=-1.1125+j*.75;
    d(a,.35,-.2875,a+.725,.5375,.475,38);
    d(a,.5375,-.2875,a+.725,.975,-.1125,38);
    d(a,.4875,.475,a+.725,.5125,.4875,46);
   }
   d(-1.0625,.5375,-.1125,-.625,.8625,.1,39);
  });
 }
 make(-3.475,-3.15,0,'Coffee table • newspapers, mugs and checkerboard',d=>{
  table(d,.95,.5125,.45);
  for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
   const x=i*.0875,z=j*.0875;
   d(x,.45,z,x+.0875,.475,z+.0875,(i+j)&1?40:41);
   if(((i+j)&1)&&(j< -1||j>0)&&(i+2*j)%3)
    d(x+.0125,.475,z+.0125,x+.075,.5,z+.075,j>0?32:29)[8]=.08;
  }
  d(-.875,.45,-.325,-.4875,.4875,.225,57);
  for(let i=0;i<5;i++)d(-.85,.4875,i*.0875-.2125,-.55,.5,i*.0875-.2,46);
  mug(d,.65,.45,.225,34);mug(d,.65,.45,-.225,35);
 },.025);
 make(-5.8,-1,0,'Reading standard',d=>floorLamp(d,0,0,8));
 make(-5.45,-5.675,0,'Walnut console radio',d=>{
  table(d,1,.325,.625);
  d(-.825,.625,-.275,.825,1.275,.25,40);
  d(-.75,.7,.25,.1375,1.2,.2625,46);
  for(let j=0;j<8;j++)d(-.7125+j*.1125,.7,.2625,-.675+j*.1125,1.2,.2875,9);
  d(.225,.975,.25,.725,1.15,.2875,18)[10]=4;
  for(const u of [.325,.625])d(u-.05,.7625,.25,u+.05,.8625,.325,55);
 });
}

function desk(d){
 // Twin drawer pedestals, brass label pulls and a green leather inset.
 for(const k of hands){
  const p=mirror(d,k);
  p(.6,0,-.475,1.25,.1,.475,40);
  p(.625,.1,-.45,1.225,.7375,.45,8);
  for(let i=0;i<3;i++){
   const y=.1125+i*.2;
   p(.65,y,.45,1.2,y+.175,.4875,9);
   p(.8375,y+.0625,.4875,1.0125,y+.1125,.525,55);
  }
 }
 d(-.625,.125,-.45,.625,.7375,-.4,40);
 d(-1.35,.7375,-.5625,1.35,.8125,.5625,40);
 d(-1.3,.8125,-.5125,1.3,.8375,.5125,9);
 d(-.65,.8375,-.4125,.65,.85,.4125,35)[8]=.06;
 d(-.325,.85,-.3125,.175,.8875,.3125,57);
 for(let j=0;j<6;j++){
  const z=-.2375+j*.075;
  d(-.2875,.8875,z,j===5?-.05:.1125,.9,z+.0125,46);
 }
 d(.3,.85,-.2,.325,.875,.1875,29);
 d(.3,.85,.1875,.325,.875,.25,55);
 // Oiled bronze telephone with a rotary dial and separate receiver.
 d(.775,.8375,-.325,1.1875,.9125,.025,56);
 cylinder(d,.9875,.9125,-.075,.125,.025,55,10);
 for(let j=0;j<10;j++){
  const u=.9875+.0875*Math.cos(.62832*j),v=-.075+.0875*Math.sin(.62832*j);
  d(u-.0125,.9375,v-.0125,u+.0125,.95,v+.0125,29);
 }
 for(const a of [.775,1.1125])d(a,.9125,-.3,a+.0875,1.0625,-.2125,29);
 d(.7875,1.0625,-.3,1.1875,1.125,-.2125,56);
 // Banker's lamp with rolled jade shade, opal strip and a pull chain.
 cylinder(d,-.9875,.8375,-.125,.1375,.0375,55,10);
 d(-1.0125,.875,-.15,-.9625,1.3125,-.1,55);
 d(-1.2375,1.3,-.15,-.7375,1.3375,-.1,55);
 for(const [r,b,t] of [[.1375,1.3375,1.3875],[.1125,1.3875,1.4375],[.075,1.4375,1.475]])
  d(-1.2125,b,-.125-r,-.7625,t,-.125+r,35)[8]=.047;
 d(-1.175,1.2875,-.05,-.8,1.3375,0,18);
 d(-.8125,1.075,-.05,-.8,1.2875,-.0375,55);
 mug(d,-.8875,.8375,.25);
}
function mapTable(d){
 table(d,1.0875,2.2,.8);
 d(-.925,.8,-1.9875,.925,.825,1.9875,57);
 // The river and street grid of the response district, with red pushpins.
 for(let i=0;i<8;i++){
  const z=-1.95+i*.4875,x=-.65+.0625*Math.sin(i);
  d(-.9125,.825,z,x,.8375,z+.4875,33)[8]=.035;
  for(let j=0;j<4;j++){
   const u=-.5+j*.35;
   d(u,.825,z+.05,u+.2875,.8375,z+.425,(i+j)%3?45:51)[8]=.085;
   if((i+3*j)%7===1)d(u+.1,.8375,z+.1,u+.15,.9375,z+.15,32)[8]=.1;
  }
 }
 for(const x of [-1,1]){
  d(x-.0375,.8,-1.8875,x+.0375,.8875,1.8875,57);
  for(const z of [-1.2,1.2])d(x-.05,.8,z-.025,x+.05,.9,z+.025,38);
 }
}
function chief(s,f){
 partition(s,f,2,-5.625,2,'CHIEF');
 const p=at(0,levels[2],0);
 p(-.075,0,foot+.4125,.075,3.7,-.3,49);
 p(-.1,0,foot+.375,.1,.175,-.3,40);
 p(-.1,1.025,foot+.375,.1,1.125,-.3,9);
 for(let i=0;i<6;i++){
  const z=foot+.45+i*.725;
  p(-.1125,.175,z,-.075,1.025,z+.6625,40);
  p(-.125,.25,z+.0625,-.1125,.95,z+.6,8);
 }
 fit(s,f,p,'wall',2,3,'Chief’s office • picture rail');
 const sign=at(.075,levels[2]+1.65,-3.55,1);
 sign(-.9375,-.225,0,.9375,.225,.0375,55);
 sign(-.9,-.1875,.0375,.9,.1875,.0625,35);
 letters(sign,'CHIEF',-.2375,-.125,.0625,.0375,41,1,.025);
 sign(.4125,-.025,.0625,.775,.025,.0875,55);
 for(let i=0;i<4;i++){
  const r=.125-i*.025;
  sign(.6375+i*.0375,-r,.0625,.675+i*.0375,r,.0875,55);
 }
 fit(s,f,sign,'trim',2,3,'Chief’s office • landing direction plate','fixture');
 const make=(x,z,side,tag,draw,y)=>furnishing(s,f,2,x,z,side,tag,draw,y);
 make(-half,-2.875,0,'Chief’s rug',d=>rug(d,-2,-2,2,1.625,3));
 make(-half,-2.925,0,'Chief’s walnut desk, incident report and telephone',desk,.025);
 make(-half,-1.875,0,'Chief’s leather armchair',d=>{
  chair(d,35);
  for(const a of [-.325,.275]){
   d(a,.4,-.15,a+.05,.7,-.1,40);
   d(a,.7,-.2,a+.05,.775,.2375,9);
   d(a,.4,.125,a+.05,.7,.175,40);
  }
 },.025);
 for(const k of hands)make(-half+k*.9625,-4.4,2,'Visitor chair',d=>chair(d,38),.025);
 const frames=at(-.075,levels[2],-2.525,2);
 for(const z of [-1.45,0,1.45])framedPrint(frames,0,z,z*80+126);
 frames.send(s,'trim',f,2,3,{tag:'Framed company photographs'});
 make(-6.5375,-3.15,0,'Company logbooks and the chief’s helmet',d=>{
  d(0,0,-1.2875,.4,.1375,1.2875,40);
  d(0,.1375,-1.2875,.075,1.5125,1.2875,40);
  for(const z of [-1.2875,-.025,1.2375])d(.075,.1375,z,.375,1.5125,z+.05,8);
  for(let j=0;j<3;j++)for(const k of [0,1])bookshelf(d,.075,.275+j*.425,-1.2+k*1.2375,3*j+k);
  d(0,1.5125,-1.325,.425,1.5875,1.325,9);
  helmet(d,.2,1.5875,0,41);
 });
 // The open room behind the office doubles as a drill and map room.
 make(-half,-8.725,1,'First-due district • briefing table',mapTable);
 for(const k of hands)for(const x of [-4.75,-half,-2])
  stool(s,f,x,-8.725+k*1.5,k>0?0:2,2,35);
 for(const x of [-half,half]){
  make(x,rear+.325,0,'Oak plan file • brass pulls',d=>{
   d(-1.975,0,0,1.975,.1375,.7,40);
   d(-1.95,.1375,0,1.95,1.3,.6625,8)[8]=.072;
   for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const a=-1.925+.975*i,b=.175+j*.2125;
    d(a,b,.6625,a+.925,b+.1875,.7,j%3?9:8);
    d(a+.35,b+.0625,.7,a+.575,b+.125,.7375,55);
   }
   d(-2,1.3,0,2,1.375,.7375,40);
   for(let j=0;j<3;j++){
    const a=.3875+j*.0875;
    d(-1.625,1.375,a-.0375,-.4375,1.4625,a+.0375,57);
   }
   herbs(d,1.55,1.375,.3875);
  });
 }
 make(6.05,-2.6125,3,'Battalion duty desk',d=>{table(d,1.75,.45,.825);readingLamp(d,1.375,.825,0,4,3);mug(d,-.425,.825,.025);});
 stool(s,f,5.05,-2.6125,3,2,40);
}
function lights(s,f){
 for(let l=1;l<=3;l++){
  for(const x of [-half,half])for(const z of [-8.625,-2.5625]){
   if(x>0&&z<foot)continue;
   const y=levels[l]-.3,d=at(x,y,z);
   if(l===1){
    for(const u of [-.7125,.7125])d(-.025,-.225,u-.025,.025,0,u+.025,29);
    d(-.225,-.325,-1,.225,-.225,1,54);
    for(const u of [-.125,.125])d(u-.0375,-.4,-.9375,u+.0375,-.325,.9375,50);
   }else pendant(d,0,.25);
   fit(s,f,d,'trim',l,bay(x,z),l===1?'Suspended apparatus light':'Opal schoolhouse pendant','fixture');
  }
 }
}

export function meridianFirehouse(s){
 const f=s.frame('Meridian Firehouse • Ladder 17');
 f.fitted=true;f.x=east+rear/2;f.z=axis;
 yard(s);structure(s,f);exterior(s,f);
 for(let l=0;l<3;l++)stair(s,f,l);
 firePole(s,f);cornice(s,f);roofLight(s,f);hoseTower(s,f);ladderTruck(s);
 watch(s,f);bunks(s,f);kitchen(s,f);lounge(s,f);chief(s,f);lights(s,f);
 return f;
}
