// South side of the cross street, one pedestrian lane west of the Lyric.
// Metres above the finished terrazzo. The east gallery is also the ceiling
// of the corner shop. Its west edge is the end of the last stair pan.
import {sign,hang} from './signFittings.js';
import {pen,letters,stock,gauges,sash,cylinder} from './kit.js';
import {mug} from './suites.js';
import {storefrontWindow,venetianBlinds} from './windowKit.js';
import {merge} from './runs.js';
import {hash} from './matter.js';
import {registerFruit} from './harvest.js';
import {slateProfile} from './slate.js';

// Keep a west approach inside the walking limit at x = -63.
const X=-57,Z=40.625,grade=.2,W=5,D=4.75,deck=3.15;
const grid=[-W,-1.875,1.25,W];
const at=(x=0,z=0,side=0,y=0)=>pen(X+x,grade+y,Z+z,side);
const signs=[-1,1],ties=[-1.5875,1.5875];

// Only the turned profiles, lettering and fitted joints need trimming.
// Gauging precedes the cut, so even a thin return keeps its sheet weight.
function fit(s,f,d,kind,seat,id,tag){
 const runs=d.take();
 for(const a of runs){
  if(a[8]!=null)continue;
  if(a[6]===24||a[6]===36||a[6]===18)gauges([a],'fixture');
  else if(a[6]===29||a[6]===11||a[6]===55)gauges([a],'trim');
 }
 gauges(runs,kind);
 return s.add(kind,merge(stock(runs)),f,seat,{bay:id,tag});
}
function legend(d,text,x,y,z,pitch,mat){
 letters(d,text,x,y,z,pitch,mat,1,.025);
}
function bulb(d,x,y,z,r,h){
 const a=d(x-r,y,z-r,x+r,y+h,z+r,18);
 a[8]=.053;a[10]=4;
}

function pavement(s,f){
 const d=at(),paving=[];
 // On the city site the 15 cm pavement is already present. Close only
 // uncovered portions of the plinth when building on an empty site.
 const base=d(-5.325,-grade,-5.075,5.325,-.05,5.075,21);
 for(const n of s.nodes){
  const b=n.bounds;
  if(n.kind!=='road'||b[4]<=0||b[0]>=base[3]||b[3]<=base[0]||b[2]>=base[5]||b[5]<=base[2])continue;
  for(const a of n.peek())if(a[4]>0&&a[0]<base[3]&&a[3]>base[0]&&a[2]<base[5]&&a[5]>base[2])paving.push(a.slice());
 }
 const pad=stock(d.take(),paving);
 if(pad.length)s.add('road',pad,null,0,{pinned:true,tag:'Market pavement'}).paving=true;
 // Flush slate borders follow the arcade. A two-colour encaustic panel
 // leads through the street door of the dispensary to its counter.
 for(const k of signs){
  d(-5.3,-.05,k*4.9875-.0625,5.3,0,k*4.9875+.0625,43);
  d(k*5.2375-.0625,-.05,-4.925,k*5.2375+.0625,0,4.925,43);
 }
 d(-5.175,-.05,-4.925,1.25,0,4.925,28);
 d(1.25,-.05,0,5.175,0,4.925,28);
 // A flush compass in slate and bronze centres the clock. Cut the
 // tile field around the inlay, including at the four compass points.
 const floor=d.take(),p=at(-.375,0);
 for(const k of signs){
  p(-.8,-.05,k*.7375-.0625,.8,0,k*.7375+.0625,43);
  p(k*.7375-.0625,-.05,-.675,k*.7375+.0625,0,.675,43);
  p(-.0625,-.05,k*.5-.175,.0625,0,k*.5+.175,55);
  p(k*.5-.175,-.05,-.0625,k*.5+.175,0,.0625,55);
 }
 const inset=gauges(p.take(),'trim');
 s.add('slab',inset.concat(merge(stock(floor,inset))),f,0,{bay:0,tag:'Market terrazzo'});
 d(1.25,-.05,-4.925,5.175,0,0,45);
 const field=d.take();
 for(let i=0;i<6;i++)for(let j=0;j<5;j++){
  const x=1.625+i*.475,z=-4.25+j*.475;
  d(x,-.05,z,x+.475,0,z+.475,(i+j)%2?35:34)[8]=.65;
 }
 const tiles=d.take();
 s.add('slab',tiles.concat(merge(stock(field,tiles))),f,0,{bay:2,tag:'Apothecary tile'});
}

// One shared bearing at each corner. All dressed stone is outside the
// brick shaft and the arches stop at its exact half-metre section.
function pier(s,f,x,z,id){
 const d=at(x,z);
 for(const [lo,hi,m] of [[0,.35,20],[.35,.475,28],[.475,2.3,7],[2.3,2.45,28],
  [2.45,3.725,7],[3.725,4,28],[4,5.925,7],[5.925,6.15,26]])d(-.25,lo,-.25,.25,hi,.25,m);
 // Working compression at the mortar beds, west to east. The café
 // and its contents load the two eastern lines more heavily.
 const strength=(x===-W?.4:x===W?.6:x<0?.47:.55)*1e6;
 d.send(s,'post',f,0,id,{strength,tag:'Arcade pier'});
 for(const side of [0,1,2,3]){
  if(side===0?z!==D:side===1?x!==W:side===2?z!==-D:x!==-W)continue;
  const p=at(x,z,side);
  for(const [a,b,r,t,m] of [[0,.35,.25,.3625,20],[.35,.475,.25,.3375,28],
   [.475,2.3,.175,.3,26],[2.3,2.45,.25,.3625,28],[4,5.85,.1125,.3,35],
   [5.85,5.975,.1875,.35,55],[5.975,6.15,.25,.4,28]])p(-r,a,.25,r,b,t,m);
  p.send(s,'trim',f,0,id,{tag:'Banded pilaster'});
 }
}

// A segmental arch in courses of equal angle. Each outer soldier course
// overlaps the end of its neighbour in elevation, never in occupied cells.
function arch(d,r,crown){
 const spring=2.45,rise=crown-spring,n=rise<.6?6:9;
 for(let j=0;j<n;j++){
  const a=j*Math.PI/(2*n),b=(j+1)*Math.PI/(2*n);
  const v=spring+rise*Math.sin(a),t=spring+rise*Math.sin(b);
  const edge=(r-.0875)*Math.cos((a+b)/2),outer=Math.min(r,(r-.0875)*Math.cos(a)+.195);
  for(const k of signs){
   d(k<0?-r:edge,v,-.1875,k<0?-edge:r,t,.2,7);
   d(k<0?-outer:edge,v,.2,k<0?-edge:outer,t,.3,j<2||j===n-3?51:28);
  }
 }
 d(-r,crown,-.1875,r,3.725,.2,7);
 d(-r*.29,crown,.2,r*.29,crown+.1375,.3,28);
 d(-.1375,crown-.0875,.3,.1375,crown+.15,.3625,51);
 d(-.1875,crown+.15,.2,.1875,crown+.2125,.375,28);
}

// Clear lights sit back between deep stops, with blue transoms above.
// Partly drawn shades have rolled heads and a bronze bottom rail.
function divided(s,f,d,r,low,top,n,id,level,shade){
 const rail=top-.425;
 for(const y of [low,top-.075])d(-r,y,-.125,r,y+.075,.0875,29);
 // A single tinted transom sits on a through rail. The tall lower
 // lights have individual mullions and independent cut edges.
 for(let j=0;j<=n;j++){
  const x=(r-.0375)*(2*j/n-1),edge=j===0||j===n,w=edge?.0375:.025;
  d(x-w,low+.075,-.1125,x+w,edge?top-.075:rail,.075,35)[8]=.11;
 }
 d(-r+.075,rail,-.1125,r-.075,rail+.05,.075,55);
 d(-r+.075,low+.075,-.025,r-.075,rail,0,10);
 d(-r+.075,rail+.05,-.025,r-.075,top-.075,0,47);
 if(shade){
  const hem=rail-shade;
  d(-r+.0625,rail,-.175,r-.0625,rail+.0625,-.1125,40);
  const cloth=d(-r+.075,hem,-.15,r-.075,rail,-.125,46);
  cloth[8]=.07;cloth[10]=6;
  d(-r+.0625,hem-.0375,-.1625,r-.0625,hem,-.1125,55);
 }
 const pane=sash(s,d,f,level,id);
 pane.tag=level?'Clerestory lights':'Stair window';
}

function frontage(s,f,x,z,side,id,type,span=D){
 const d=at(x,z,side),r=span*.5-.25;
 if(type==='shop'){
  shopFront(s,f,d,r,side,id);
  d(-r,3.2,-.1875,r,3.725,.2,7);
 }else if(type==='stair'){
  d(-r,0,-.1875,r,.625,.2,7);
  d(-r,0,-.225,r,.15,-.1875,40);
  d(-r,.625,-.2375,r,.775,.325,28);
  d(-r,3.475,-.1875,r,3.725,.25,7);
  d(-r,3.475,.25,r,3.55,.3125,28);
  d.send(s,'wall',f,0,id,{tag:'Stair spandrel'});
  divided(s,f,d,r,.775,3.475,4,id,0,id===6?.6:.325);
 }else arch(d,r,type==='low'?2.925:3.475);
 d(-r,3.725,-.2,r,3.825,.2625,26);
 d(-r,3.825,-.25,r,4,.325,28);
 d(-r,5.925,-.2,r,6.15,.2625,7);
 d(-r,6.05,.2625,r,6.15,.375,28);
 d.send(s,'wall',f,1,id,{tag:type==='low'||type==='open'?'Market arch':'Brick fascia'});
 // The bays overlooking the coffee tables have lowered sun blinds.
 divided(s,f,d,r,4,5.925,side%2?4:3,id,1,x>3?.275+.125*(id%3):0);
}

function arcades(s,f){
 let id=0;
 for(const z of [-D,D])for(const x of grid)pier(s,f,x,z,id++);
 for(const x of [-W,W])pier(s,f,x,0,id++);
 for(let i=0;i<3;i++){
  const x=(grid[i]+grid[i+1])/2,span=grid[i+1]-grid[i];
  frontage(s,f,x,-D,2,i,i===2?'shop':'open',span);
  frontage(s,f,x,D,0,6+i,i===2?'low':'stair',span);
 }
 for(const k of signs){
  frontage(s,f,-W,k*D/2,3,k<0?3:4,'open');
  frontage(s,f,W,k*D/2,1,k<0?5:9,k<0?'shop':'low');
 }
 const d=at(0,-D,2);
 d(-3.65,3.7,.325,3.65,4.4375,.4,35)[8]=.09;
 for(const y of [3.7,4.3875])d(-3.65,y,.4,3.65,y+.05,.45,55);
 for(const k of signs){
  d(k*3.5-.0375,3.75,.4,k*3.5+.0375,4.3875,.4375,55);
  d(k*3.275-.075,3.975,.4,k*3.275+.075,4.125,.45,55);
 }
 const name=sign(d,'HARBOR MARKET',0,3.7875,.4,.075,41,1,.025);
 hang(s,fit(s,f,d,'trim',1,1,'Harbor Market'),2,name);
}

// Cast-iron slope marks use the full cutting envelope and the mass of
// a hollow section. Adjacent lengths meet at a common lattice station.
function iron(d,x,y,u,v,z,t,reverse=false){
 const a=d(x,Math.min(y,v),z,u,Math.max(y,v)+t,z+t,29);
 a[8]=.014*(t-.0035)*Math.hypot(u-x,v-y)/((u-x)*t*(Math.abs(y-v)+t));
 if(y!==v)a[10]=(v>y)!==reverse?5:6;
}

// Short sections keep the cutting stock tight to the sloping brace.
// A shot between two rods can pass through to the pane behind them.
function brace(d,x,y,u,v){
 for(let j=0;j<10;j++){
  const a=j/10,b=(j+1)/10;
  iron(d,x+(u-x)*a,y+(v-y)*a,x+(u-x)*b,y+(v-y)*b,.075,.05);
 }
}

// Each bow sits on a pair of cast shoes. The narrow web between
// flanges is the compressive section, with a real plate on both faces.
// Cut the recesses out of the cornice instead of burying the bearings.
function springs(s,f,rail){
 for(const k of signs){
  const x=k*W,z=k*D,d=at(),pockets=[];
  d(-5.35,6.15,z-.2625,5.35,6.3375,z+.2625,35)[8]=.084;
  d(-5.35,6.3375,z-.325,5.35,rail,z+.325,55);
  s.add('beam',gauges(d.take(),'trim'),f,1,{bay:k+1,tag:'Gable bearing plate'});
  for(const t of ties){
   const p=at(k*4.875,t);
   p(-.125,6.225,-.15,.125,rail,.15,29);
   pockets.push(...p.take());
   p(-.125,6.225,-.15,.125,6.2625,.15,29)[8]=.37;
   p(-.075,6.2625,-.0625,.075,6.35,.0625,11)[8]=.27;
   p(-.125,6.35,-.15,.125,6.3875,.15,29)[8]=.37;
   for(const a of [-.1125,.0875])p(-.025,6.2625,a,.025,6.3,a+.025,55);
   p.send(s,'post',f,1,t<0?1:2,{strength:2.3e6,tag:'Cast truss shoe'});
   p(-.125,6.3875,-.15,.125,rail,.15,11)[8]=.39;
   p.send(s,'beam',f,2,t<0?1:2,{tag:'Bow sole plate'});
  }
  d(x-.25,6.15,-4.4875,x+.25,6.3375,4.4875,35)[8]=.084;
  d(x-.275,6.3375,-4.425,x+.275,rail,4.425,29);
  d(x+k*.125-.125,rail,-4.975,x+k*.125+.125,rail+.15,4.975,35)[8]=.085;
  s.add('beam',stock(gauges(d.take(),'trim'),pockets),f,1,{bay:k+1,tag:'Rebated spring beam'});
  d(k*5.4375-.0875,6.35,-4.925,k*5.4375+.0875,6.55,4.925,24)[8]=.047;
  for(const t of signs){
   const u=k*5.475,v=t*4.6875;
   for(const [a,b] of [[0,.3],[2.325,2.425],[5.925,6.025]])d(u-.075,a,v-.075,u+.075,b,v+.075,29);
   for(const [a,b] of [[.3,2.325],[2.425,5.925],[6.025,6.35]])d(u-.05,a,v-.05,u+.05,b,v+.05,24)[8]=.064;
  }
  fit(s,f,d,'trim',0,k+1,'Copper gutter and leaders');
 }
}

function vault(s,f){
 const d=at(),rail=6.425,spacing=.3125;
 const bow=u=>rail+Math.round(188*(1-u*u/(W*W)))/80;
 springs(s,f,rail);
 // End bows bear on the cornices. Two open-web trusses divide the
 // length into thirds and carry the pendants on their bottom chords.
 const stations=[-D,...ties,D];
 for(let j=0;j<stations.length;j++){
  const z=stations[j],p=at(0,z),tied=Math.abs(z)<D;
  if(tied){
   p(-4.75,6.2375,-.05,4.75,6.3375,.05,29);
   p(-4.725,6.3375,-.025,4.725,rail,.025,55);
  }
  for(const k of signs){
   for(let i=0;i<16;i++){
    const a=i*spacing,b=a+spacing,l=k<0?-b:a,r=k<0?-a:b;
    iron(p,l,bow(l),r,bow(r),-.075,.15);
   }
   // Rivet the rods to the near face, the diagonals to the far face.
   // That lets both meet the true curve, clear of its cutting envelope.
   if(tied)for(let i=1;i<5;i++){
    const x=k*i*.9375,a=x-k*.9375,b=bow(x)+.025;
    p(x-.025,rail+.1,-.125,x+.025,b+.025,-.075,11)[8]=.21;
    p(x-.05,rail,-.125,x+.05,rail+.1,.125,55);
    brace(p,Math.min(a,x),k<0?b:rail+.1,Math.max(a,x),k<0?rail+.1:b);
   }
  }
  if(tied){
   p(-.05,rail,-.125,.05,rail+.1,.125,55);
   p(-.0375,rail+.1,-.125,.0375,bow(0)+.05,-.075,29);
   // Cover plates straddle each tie joint. Rivet heads pick up the
   // warm light, with the dark web still visible between the flanges.
   for(let i=-4;i<=4;i++){
    const x=i*.9375;
    for(const k of signs){
     const face=k*.1375;
     p(x-.125,rail-.1,face-.0125,x+.125,rail+.1375,face+.0125,29)[8]=.3;
     for(const a of [-.075,.075]){
      const z=k*.1625;
      p(x+a-.01875,rail,z-.0125,x+a+.01875,rail+.0375,z+.0125,55)[10]=6;
     }
    }
    const crown=bow(x);
    p(x-.0875,crown-.075,-.15,x+.0875,crown+.075,-.125,29)[8]=.3;
    p(x-.025,crown-.025,-.175,x+.025,crown+.025,-.15,55)[10]=6;
   }
  }
  s.add('roof',gauges(p.take(),'trim'),f,tied?2:1,{bay:j,tag:tied?'Tied iron bow':'Gable bow'});
 }
 // Close the gables independently of the overhead lights. A missing
 // clerestory pane must not tear a ten-metre strip out of the barrel.
 for(const k of signs){
  const strip=(l,y,z,r,t,v,m)=>d(k<0?-r:l,y,z,k<0?-l:r,t,v,m);
  for(const t of signs){
   const z=t*4.8375;
   for(let i=0;i<16;i++){
    const a=i*spacing,b=a+spacing;
    strip(a,rail,z-.0125,b,bow(i<3?0:a)+.15,z+.0125,i<3?47:10);
    if(i%3===0)strip(a,rail,t*4.8875-.0375,a+.0625,bow(a+.0625)+.1,t*4.8875+.0375,35)[8]=.12;
   }
   d.send(s,'sash',f,1,k+1,{tag:'Divided gable fanlight'});
  }
  // Clear crown lights, blue edge lights and dark longitudinal bars.
  // Each short pane has its own cut edges at the truss stations.
  for(let j=0;j<3;j++){
   const z=j?ties[j-1]:-5,v=j===2?5:ties[j];
   for(let i=3;i<16;i++){
    const a=i*spacing,b=a+spacing,top=bow(a)+.15,low=bow(b)+.15;
    const glass=i===15||i===3?47:10;
    strip(a,top,z,b,top+.0375,v,glass);
    if(i<15)strip(b,low+.0375,z,b+.025,top+.0375,v,glass);
    else strip(b,low,z,b+.025,top+.0375,v,35)[8]=.09;
    if(i>3&&i%3===0)strip(a+.025,top+.0375,z,a+.0875,top+.1,v,29);
   }
   d.send(s,'sash',f,2,j,{tag:'Vault glazing and iron purlins'});
  }
 }
 const sill=bow(.9375)+.1875;
 for(const k of signs){
  roundel(s,f,k);
  const x=k*.9375;
  d(x+k*.05-.05,sill,-5,x+k*.05+.05,9.0125,5,35)[8]=.12;
  for(let j=-3;j<=3;j++){
   const z=j*4.9/3;
   d(x-.05,9.0125,z-.0375,x+.05,9.4625,z+.0375,29);
   if(j<3)d(x-.0125,9.0125,z+.0375,x+.0125,9.4625,z+4.9/3-.0375,47);
  }
  const z=k*4.9;
  d(-.8875,bow(0)+.15,z-.0125,.8875,9.4625,z+.0125,10);
 }
 d(-1.1375,9.4625,-5.075,1.1375,9.55,5.075,35)[8]=.09;
 d.send(s,'sash',f,2,1,{tag:'Divided ridge lantern'});
 ridge(s,f);
}

// A bronze anchor on a pair of dark enamel roundels. Each casting sits
// against the outside of the central mullion, clear of the glass stock.
function roundel(s,f,k){
 const d=at(0,k*4.925,k<0?2:0,7.575);
 for(let i=-10;i<=10;i++){
  const y=i*.075,r=Math.sqrt(.8**2-y*y);
  d(-r,y-.0375,0,r,y+.0375,.05,55)[8]=.036;
  if(Math.abs(i)<10){
   const w=Math.sqrt(.725**2-y*y);
   d(-w,y-.0375,.05,w,y+.0375,.075,35)[8]=.08;
  }
 }
 const cast=(x,y,u,v)=>{d(x,y,.075,u,v,.125,55)[10]=6;};
 cast(-.05,-.55,.05,.35);cast(-.325,.15,.325,.2375);
 for(const t of signs){
  const edge=(x,y,u,v)=>cast(t<0?-u:x,y,t<0?-x:u,v);
  edge(.0875,.35,.15,.5375);
  edge(.05,-.5,.2,-.4);edge(.2,-.4375,.325,-.3375);
  edge(.325,-.3625,.425,-.225);edge(.2625,-.25,.4875,-.15);
  edge(.4125,-.15,.4875,-.075);
 }
 cast(-.0875,.35,.0875,.4125);cast(-.0875,.475,.0875,.5375);
 fit(s,f,d,'trim',1,k+1,'Bronze anchor roundel');
}

function ridge(s,f){
 // The copper sheet and its standing seams share one shallow pitch.
 // Each course remains in the lattice for a local hole or a torn edge.
 const d=at(),bands=[],runs=[];
 function pitch(side,z,v){
  const first=runs.length;
  const ring=t=>{
   const r=1.025-.9625*t;
   if(!side)return [-r,r];
   return side<0?[-r-.1,-r]:[r,r+.1];
  };
  const edge=t=>{
   const [l,r]=ring(t);
   return [X+l,grade+9.55+.1875*t,Z+z,X+r,Z+v];
  };
  for(let i=0;i<15;i++){
   const [l,r]=ring((i+.5)/15);
   const a=d(l,9.55+i/80,z,r,9.55+(i+1)/80,v,side?55:24);
   a[8]=side?.12:.055;
  }
  runs.push(...d.take());
  bands.push({first,end:runs.length,low:edge(0),high:edge(1)});
 }
 pitch(0,-5.075,5.075);
 for(const k of signs)for(let i=-3;i<=3;i++)pitch(k,i*4.9/3-.025,i*4.9/3+.025);
 for(const k of signs){
  const z=k*4.9;
  d(-.0625,9.7375,z-.0625,.0625,10.025,z+.0625,55);
  d(-.1125,10.025,z-.1125,.1125,10.175,z+.1125,24)[8]=.06;
  d(-.025,10.175,z-.025,.025,10.425,z+.025,55);
 }
 d(-.0625,9.7375,-4.8375,.0625,9.85,4.8375,55);
 const cap=s.add('roof',runs.concat(gauges(d.take(),'sash')),f,2,{bay:1,tag:'Standing seam copper ridge'});
 cap.stock=true;cap.surface=slateProfile(cap,{bands});
}

function staircase(s,f){
 const d=at(),n=16,tread=.275,rise=deck/n;
 // The top pan butts into the deck at x=1.25. Both iron cheeks and
 // both handrails sit entirely outside the 1.65 m clear tread width.
 for(let i=0;i<n;i++){
  const x=1.25-(n-i)*tread,u=x+tread,h=(i+1)*rise;
  d(x,Math.max(0,h-rise-.0625),2.525,u,h-.05,4.175,11)[8]=.066;
  d(x,h-.05,2.525,u,h,4.175,9);
  for(const z of [2.45,4.175]){
   iron(d,x,h-rise,u,h,z,.075);
   iron(d,x,h+.825,u,h+.825+rise,z,.075);
   // Fix each upright to the outside of the pitched bars, at the
   // actual slope. This keeps their render and fracture spans intact.
   const post=i===0||i===n-1;
   if(post||i%2===0){
    const w=post?.025:.0125,a=x+(i===0?.0375:i===n-1?tread-.0375:tread*.5);
    const y=h-rise+rise*(a-x)/tread,b=z<3?z-.0375:z+.075;
    d(a-w,y+.025,b,a+w,y+rise+.875,b+.0375,29)[8]=.25;
    const t=b+(z<3?-.025:.0375);
    if(post)d(a-.0375,y+.45,t,a+.0375,y+.55,t+.025,55)[8]=.21;
   }
  }
 }
 d.send(s,'stair',f,0,4,{tag:'Iron and oak stair'});
}

function gallery(s,f){
 const d=at();
 d(1.15,0,-.1,1.35,2.7875,.1,29)[8]=.17;
 d(1.25,2.7875,-.1,1.35,2.925,.1,11)[8]=.25;
 d.send(s,'post',f,0,2,{tag:'Gallery stanchion',strength:.55e6});
 for(let i=0;i<2;i++){
  const a=i?0:-4.5,b=i?4.5:0;
  d(1.25,2.925,a,4.75,2.9625,b,12);
  d(1.25,2.9625,a,4.75,3.1,b,8);
  d(1.25,3.1,a,4.75,deck,b,9);
  d.send(s,'slab',f,1,2+i*3,{tag:'Oak café gallery'});
 }
 // The masonry is set 62.5 mm back from the pier faces. Rebate
 // the outer rim between piers and cap it with a walnut skirting.
 for(const k of signs){
  for(const [y,h,inset,m] of [[2.925,deck+.1375,0,40],[deck+.1375,deck+.175,.025,9]]){
   const end=k*(4.5-inset),wall=k*4.5625;
   d(1.5,y,Math.min(end,wall),4.75,h,Math.max(end,wall),m);
   d(4.75-inset,y,Math.min(k*.25,end),4.8125,h,Math.max(k*.25,end),m);
  }
 }
 d.send(s,'trim',f,1,2,{tag:'Gallery rim and skirting'});
 d(1.25,2.7875,.1,1.3875,2.925,4.5,11)[8]=.136;
 d(1.25,2.7875,-4.5,1.3875,2.925,-.1,11)[8]=.136;
 // A bronze knuckle at each newel, a continuous foot bar and a
 // polished walnut cap. Neither rail projects into the stair opening.
 for(const [a,b,n] of [[-4.5,2.525,30],[4.175,4.5,2]]){
  d(1.25,deck,a,1.3625,deck+.075,b,29);
  d(1.25,deck+1.025,a,1.3625,deck+1.1,b,40);
  for(let i=0;i<=n;i++){
   const z=a+.05+(b-a-.1)*i/n,w=i%6&&i!==n?.0125:.0375;
   d(1.3125-w,deck+.075,z-w,1.3125+w,deck+1.025,z+w,29);
   if(w>.02)d(1.25,deck+.7875,z-.05,1.275,deck+.9,z+.05,55);
  }
  d(1.25,deck+.2125,a,1.275,deck+.25,b,55);
 }
 fit(s,f,d,'trim',1,2,'Gallery balustrade');
 staircase(s,f);
}

// Both shop fronts use the same rebate, but the short street face gives
// half its width to the entrance. On the return the display runs right
// up to the pilaster alongside the walnut bottle rack.
function shopFront(s,f,d,r,side,id){
 const north=side===2,l=north?-r:-1.375,b=north?-.025:2.025;
 if(north){
  for(const x of [b,r-.0875]){
   d(x,0,-.1,x+.0875,2.575,.1875,35);
   d(x+.025,0,.1875,x+.0625,2.575,.225,55);
  }
  d(b+.0875,2.325,-.1,r-.0875,2.4125,.1875,35);
  d(b+.0875,2.4125,-.025,r-.0875,2.575,0,47);
  // Matching divided leaves held back against the jambs.
  for(const x of [.0625,1.4875]){
   d(x,.025,-.75,x+.05,.35,-.05,35);
   for(const z of [-.75,-.1])d(x,.35,z,x+.05,2.275,z+.05,35);
   d(x,2.275,-.7,x+.05,2.325,-.1,35);
   d(x+.0125,.35,-.7,x+.0375,2.275,-.1,10);
   d(x-.025,.975,-.65,x+.075,1.025,-.175,55);
  }
 }else{
  d(-r,0,-.2,l,2.575,.1875,7);
  d(b,0,-.2,r,2.575,.1875,35)[8]=.11;
  d(-r,0,-.25,l,.175,-.2,40);
  d(-r,.5,.1875,l,.5625,.2625,28);
 }
 d(-r,2.575,-.1875,r,3.2,.1875,7);
 d(-r,2.575,.1875,r,3.1125,.275,35)[8]=.088;
 for(const y of [2.575,3.075])d(-r,y,.275,r,y+.0375,.325,55);
 d(-r,3.1125,.1875,r,3.2,.4125,28);
 const name=sign(d,north?'APOTHECARY':'DELI',0,2.65,.275,.05,41,1,.025);
 if(!north){
  for(const k of signs){
   const x=k*1.5;
   d(x-.1625,2.7625,.275,x+.1625,2.8875,.3125,41);
   d(x-.0625,2.6625,.275,x+.0625,2.9875,.3125,41);
  }
 }
 hang(s,fit(s,f,d,'wall',0,id,north?'Apothecary entrance':'Deli fascia'),side,name);
 storefrontWindow(d,l,0,b,2.575,.1875,1,{brackets:false,shelfMat:40,frameMat:35});
 const n=north?1:2;
 for(let i=0;i<n;i++){
  const a=l+(b-l)*i/n,c=l+(b-l)*(i+1)/n;
  venetianBlinds(d,a+.075,.55,c-.075,2.4875,0,.075,
   {lift:north?.71:i?.81:.54,tilt:north?.45:i?-.47:.1},41,40);
 }
 const window=sash(s,d,f,0,id);
 window.tag='Recessed display and Venetian blinds';
 // Jewel-coloured show globes in the display, behind the clear lower
 // lights. Three waist diameters, gilt necks and a stopper on each.
 const sill=Math.round(2.575*.19*80)/80;
 for(let j=0;j<n*2;j++){
  const x=l+(b-l)*(j+.5)/(n*2),z=-.2125,h=j%2?.3625:.2375,m=[35,33,24,35][j];
  d(x-.125,sill,z-.0875,x+.125,sill+.05,z+.0875,55);
  d(x-.1125,sill+.05,z-.0875,x+.1125,sill+h,z+.0875,m)[8]=.094;
  d(x-.075,sill+h,z-.0625,x+.075,sill+h+.0625,z+.0625,m)[8]=.108;
  d(x-.05,sill+h+.0625,z-.0375,x+.05,sill+h+.125,z+.0375,55);
  d(x-.075,sill+.1,z+.0875,x+.075,sill+.1875,z+.1,57);
 }
 fit(s,f,d,'furniture',0,id,'Dispensary show jars');
}

function shop(s,f){
 const d=at();
 // A second, step-free opening into the hall, with rebated woodwork,
 // a coloured transom and a tall baseboard on the shop side.
 for(const [a,b] of [[-4.5,-3.675],[-1.75,-.1]]){
  d(1.15,0,a,1.35,2.7875,b,12);
  d(1.35,0,a,1.4125,.1625,b,40);
  d(1.35,.1625,a,1.3875,1.0125,b,8);
  d(1.35,1.0125,a,1.425,1.075,b,40);
  d(1.1125,0,a,1.15,.15,b,35);
 }
 for(const z of [-3.675,-1.8375])d(1.0875,0,z,1.4375,2.7875,z+.0875,40);
 d(1.0875,2.3625,-3.5875,1.4375,2.475,-1.8375,40);
 d(1.225,2.475,-3.5875,1.25,2.7875,-1.8375,47);
 d(1.15,2.475,-2.75,1.225,2.7875,-2.675,55);
 d(1.35,0,-.1,4.75,2.925,.1,7);
 d(1.4125,0,-.15,4.75,.175,-.1,40);
 d(1.4125,2.7625,-.175,4.75,2.925,-.1,28);
 d.send(s,'wall',f,0,2,{tag:'Dispensary passage'});
 const p=at(3.125,-.15,2);
 p(-1.525,0,0,1.525,.15,.55,40);
 p(-1.525,.15,0,1.525,.85,.5875,8);
 for(let i=0;i<6;i++){
  const x=(i-3)*.5;
  p(x+.0125,.1875,.5875,x+.4875,.8,.625,40);
  p(x+.175,.65,.625,x+.325,.6875,.675,55);
 }
 p(-1.55,.85,0,1.55,.9375,.8,28);
 // The till and the wall rack bear independently on the stone top.
 fit(s,f,p,'furniture',0,2,'Walnut medicine drawers and counter');
 p(-1.5,.9375,0,1.5,2.6875,.0625,40);
 for(const y of [.9375,1.375,1.8125,2.25,2.6875])p(-1.55,y,.0625,1.55,y+.05,.4125,9);
 for(const x of [-1.5,-.5,.5,1.5])p(x-.0375,.9875,.0625,x+.0375,2.6875,.4,40);
 // Bottles alternate with paper packets and tins. Leave a space on
 // the bottom shelf behind the till.
 for(let i=0;i<4;i++)for(let j=0;j<9;j++){
  if((i===0&&j>2&&j<6)||(i===3&&j===7))continue;
  const x=Math.floor(j/3)-1+(j%3-1)*.2875,y=.9875+i*.4375,h=.1625+.05*((i+j*3)%4);
  const m=[35,24,34,33,63,34][(j+2*i)%6];
  if((i*3+j)%4===1){
   p(x-.1125,y,.1,x+.1125,y+.1625,.375,57);
   p(x-.025,y,.375,x+.025,y+.1625,.3875,38);
  }else{
   const w=h>.25?.075:.1;
   p(x-w,y,.1375,x+w,y+h,.35,m)[8]=.115;
   if(h>.2)p(x-.0625,y+h,.175,x+.0625,y+h+.05,.3125,i%2?55:40);
   if(m!==34)p(x-.0625,y+.05,.35,x+.0625,y+.1375,.3625,57);
  }
 }
 fit(s,f,p,'furniture',0,2,'Dispensary bottle shelves');
 // The glazed cold case rests on a marble ledge. Cheese, fruit and
 // paper parcels sit behind the brass nosing, clear of the side door.
 const c=at(1.425,-1.3625,1);
 c(-.35,0,0,.35,.725,.5,40);
 c(-.375,.725,0,.375,.7875,.525,28);
 for(const x of [-.35,.3]){
  c(x,.7875,.45,x+.05,1.2125,.5,55)[8]=.22;
  c(x+.0125,.7875,0,x+.0375,1.2125,.45,10);
 }
 c(-.3,.7875,.4625,.3,1.2125,.4875,10);
 c(-.375,1.2125,0,.375,1.2625,.5125,35);
 for(let j=0;j<3;j++){
  const x=(j-1)*.2;
  c(x-.0875,.7875,.075,x+.0875,.925+.05*(j%2),.4,[23,57,38][j])[10]=5;
 }
 c.send(s,'furniture',f,0,2,{tag:'Deli case'});
 p(-.3,.9375,.45,.3,1.05,.7625,35);
 p(-.25,1.05,.45,.25,1.275,.625,29);
 p(-.0875,1.275,.4875,.0875,1.3875,.575,55);
 p(-.15,1.3875,.45,.15,1.45,.625,57);
 for(let k=0;k<6;k++)p(-.2375+k*.0875,1.05,.6625,-.1875+k*.0875,1.0875,.725,k%2?55:34);
 fit(s,f,p,'furniture',0,2,'Brass till');
}

// Keep each apple and citrus fruit as a separate run. Its two poles
// touch the stock below and the stalk above, even on a cutaway crate.
function orchard(d,x,i){
 const fruit=[[32,38],[31,23],[23,31]][i+1];
 for(let row=0;row<5;row++)for(let col=0;col<4;col++){
  const seed=hash(col,row,i+2);
  const crown=col>0&&col<3&&row>0&&row<4;
  const layers=crown?3:seed<.17?1:2;
  let y=.9125;
  for(let j=0;j<layers;j++){
   const n=hash(col+4*j,row+5,i),size=n<.4?9:10;
   const u=x+(-22+11*col+(row+j)%2)/80,z=(-18+11*row+(col+j)%2)/80;
   const top=y+(seed>.65?11:size)/80,m=fruit[n>.78?1:0];
   const a=d(u,y,z,u+size/80,top,z+10/80,m);
   a[8]=m===38?.58:.089;a[10]=5;
   if(j===layers-1&&seed>.68){
    d(u+.05,top,z+.05,u+.0625,top+.025,z+.0625,40);
    d(u+.0625,top+.0125,z+.0375,u+.1125,top+.025,z+.075,35)[8]=.018;
   }
   y=top;
  }
 }
}

function barrow(s,f,d,id,greens){
 // Boarded counter, mortised trestles and a low shelf. The posts
 // stop at both faces of the counter so its nosing stays continuous.
 d(-1.2,.7875,-.5875,1.2,.8625,.6375,9);
 d(-1.2,.7875,.6375,1.2,.825,.6625,55);
 for(const x of [-1.125,1.125])for(const z of [-.55,.55]){
  d(x-.0625,0,z-.0625,x+.0625,.125,z+.0625,55);
  d(x-.0375,.125,z-.0375,x+.0375,.7875,z+.0375,40);
  d(x-.0375,.8625,z-.0375,x+.0375,2.3125,z+.0375,40);
 }
 d(-1.15,.175,-.5125,1.15,.225,.5125,8);
 d(-1.0875,.225,.5,1.0875,.7875,.55,8);
 for(const y of [.225,.725])d(-1.0875,y,.55,1.0875,y+.0625,.5875,40);
 for(let j=-3;j<=3;j++)d(j*.275-.025,.2875,.55,j*.275+.025,.725,.575,9);
 for(const z of [-.55,.55])d(-1.2,2.3125,z-.0375,1.2,2.375,z+.0375,8);
 d.send(s,'furniture',f,0,id,{tag:'Timber barrow'});
 // A taut striped fly, rolled ridge and a deeper, scalloped front edge.
 // Its leading edge stays behind the aisle-facing chalkboard.
 const tint=greens?60:38;
 for(let i=0;i<7;i++){
  const x=(i-3.5)*.375,m=i%2?39:tint;
  for(let j=0;j<5;j++){
   const z=(j-2.5)*.3125,y=2.375+.1*Math.min(j,4-j);
   const panel=d(x,y,z,x+.375,y+.1125,z+.3125,m);
   panel[8]=.026;if(m===60)panel[10]=6;
  }
  d(x,2.2375,.7375,x+.375,2.375,.7875,m)[8]=.069;
  d(x+.0375,2.1875,.7375,x+.3375,2.2375,.7875,m)[8]=.069;
 }
 for(const x of [-.45,.45])d(x-.0125,2.075,.65,x+.0125,2.375,.675,55);
 d(-.675,1.725,.6125,.675,2.075,.675,40);
 d(-.6375,1.7625,.675,.6375,2.0375,.7,56)[8]=.116;
 legend(d,greens?'GREENS':'FRUIT',0,1.8,.7,.03,39);
 for(const x of [-.925,.925]){
  d(x-.025,2.3125,.5875,x+.025,2.375,.625,55);
  d(x-.0875,2.25,.4625,x+.0875,2.3125,.6375,35);
  bulb(d,x,2.0875,.55,.0625,.1625);
 }
 // The canopy has a fabric gauge but sits on movable furniture. Its
 // bottom rail bears on the barrow even when the hall is reconnected.
 const fly=merge(stock(gauges(d.take(),'awning')));
 s.add('furniture',fly,f,0,{bay:id,tag:greens?'Greengrocer canopy and chalk sign':'Fruit canopy and chalk sign'});
 for(let i=-1;i<=1;i++){
  const x=i*.7;
  d(x-.325,.8625,-.275,x+.325,.9125,.5,8);
  for(const u of [-.325,.2875])d(x+u,.9125,-.275,x+u+.0375,1.1,.5,9);
  for(const z of [-.275,.4625]){
   d(x-.2875,.9125,z,x+.2875,1.0125,z+.0375,9);
   d(x-.2875,1.05,z,x+.2875,1.1,z+.0375,8);
  }
  if(!greens)orchard(d,x,i);
  else for(let j=0;j<9;j++){
   const t=hash(id,i,j),row=Math.floor(j/3);
   const u=x+(j%3-1)*.1875+(row===1?.0125:-.0125);
   const z=-.1125+.225*row+.0375*(t-.5);
   const h=1.1+.0875*t+(j===4?.0625:0);
   const m=[t>.3?58:14,35,31][i+1];
   const w=i>0?.0625:t>.5?.0875:.075;
   const q=d(u-w,.9125,z-.0875,u+w,h,z+.0875,m);
   q[8]=m===58||m===14?1:.24;
   if(i===1)q[10]=5;
   if(i!==0){
    d(u-.0375,h,z-.0375,u+.025,h+.0625+t*.1125,z+.0375,t<.35?58:14);
   }else if((j+i)%3===0){
    d(u-.05,h,z-.05,u+.05,h+.0375,z+.05,m)[8]=q[8];
    d(u-.025,h+.0375,z-.0125,u+.0125,h+.075,z+.025,42);
   }
  }
  d(x-.1125,.925,.5,x+.1125,1.0625,.525,57)[10]=5;
  legend(d,greens?['1','4','7'][i+1]:['7','1','4'][i+1],x,.95,.525,.0125,56);
  const runs=gauges(d.take(),'furniture');
  const crate=s.add('furniture',greens?merge(runs):runs,f,0,{bay:id,tag:greens?'Vegetable crate':'Fruit crate'});
  if(!greens)registerFruit(s,crate);
 }
}

// The florist faces the north arch. Shorter blooms at the rim let
// the centre of each bunch show over the heads of the outer flowers.
function flowers(s,f){
 const d=at(-2.925,-2.6875,2);
 d(-.65,.3375,-.1875,.65,.4125,.1875,9);
 for(const k of signs){
  const x=k*.55;
  d(x-.0375,0,-.1625,x+.0375,.3375,.1625,40);
  d(x-.025,.2125,.2125,x+.025,.2625,.2375,55);
 }
 d(-.6,.125,.1625,.6,.3375,.2125,35);
 legend(d,'BLOOMS',0,.15,.2125,.025,39);
 fit(s,f,d,'furniture',0,0,'Florist stand');
 for(let i=-1;i<=1;i++){
  const x=i*.425,top=i===0?.975:.8;
  cylinder(d,x,.4125,0,.1375,.0625,36,6);
  cylinder(d,x,.475,0,.15,top-.55,36,8);
  cylinder(d,x,top-.075,0,.1625,.075,36,8);
  cylinder(d,x,top,0,.175,.0375,36,8,.15);
  cylinder(d,x,top,0,.15,.0375,60,8);
  // Rolled label on the front and a line of loose, fanning leaves.
  d(x-.0625,top-.25,.15,x+.0625,top-.1625,.1625,57);
  d(x-.0375,top-.2125,.1625,x+.0375,top-.2,.175,35)[8]=.04;
  for(let j=0;j<7;j++){
   const a=j*Math.PI/3+i*.35;
   const u=x+(j?.1375*Math.cos(a):0),z=j?.1375*Math.sin(a):0;
   const h=top+(j?.325+.15*hash(j,i,17):.55);
   const ink=[38,39,23][i+1],petal=j===4&&i!==1?32:ink;
   d(u-.0125,top+.0375,z-.0125,u+.0125,h,z+.0125,60);
   const k=u<x?-1:1;
   d(u+k*.05-.0375,h-.1625,z-.025,u+k*.05+.0375,h-.075,z+.025,j%2?58:14);
   const v=z+(z<0?-.05:.05);
   d(u-.0375,top+.0875,v-.0375,u+.0375,top+.1625,v+.0375,j%2?14:58);
   // A low calyx, crossed outer petals and a different raised centre
   // for the dark-eyed sunflowers, white daisies and double reds.
   d(u-.0375,h-.0375,z-.0375,u+.0375,h,z+.0375,60);
   d(u-.0375,h,z-.075,u+.0375,h+.05,z+.075,petal)[8]=.07;
   for(const t of signs){
    const v=u+.05625*t;
    d(v-.01875,h+.0125,z-.0375,v+.01875,h+.0625,z+.0375,petal)[8]=.07;
   }
   d(u-.0375,h+.05,z-.0375,u+.0375,h+.0875,z+.0375,i===1?40:i?32:23)[8]=.08;
  }
  fit(s,f,d,'furniture',0,0,'Zinc bucket and cut flowers');
 }
}

// The top wheel is sold by the quarter. Leave a real open quadrant
// and line both cut faces with pale curd inside the coloured rind.
function wheel(d,x,y,r,rind,top){
 const cut=top&&rind!==41,z=-.075,h=top?.1125:.1;
 for(let j=-5;j<5;j++){
  const v=j*r/5,w=Math.sqrt(r*r-(v+r/10)**2);
  d(x-w,y,z+v,cut&&j>=0?x:x+w,y+h,z+v+r/5,rind)[8]=rind===38?1:.47;
 }
 // Thin spacers leave a shadow line between the stacked wheels.
 if(!top)cylinder(d,x,y+.1,z,r-.0125,.0125,63,8);
 if(cut){
  d(x+.0125,y+.0125,z,x+r-.025,y+.1,z+.0125,39);
  d(x,y+.0125,z,x+.0125,y+.1,z+r-.025,39);
 }
 if(top){
  d(x-.1,y+.1125,z-.075,x-.025,y+.125,z+.025,57);
  d(x-.0875,y+.125,z-.05,x-.0375,y+.1375,z-.0375,35);
 }
}

function cheese(s,f){
 // Shallow end stall tucked below the return of the fruit awning.
 const d=at(-2.925,.475);
 for(const k of signs){
  const x=k*.575;
  for(const z of [-.275,.275])d(x-.0375,0,z-.0375,x+.0375,.8375,z+.0375,40);
  d(x-.025,.9,-.3125,x+.025,2.075,-.2625,35);
  d(x-.0375,1.7375,-.2625,x+.0375,1.8125,-.2375,55);
 }
 d(-.5375,.225,-.275,.5375,.2875,.275,9);
 d(-.6125,.2875,.3125,.6125,.8375,.3375,35);
 d(-.65,.8375,-.35,.65,.9,.35,28);
 d(-.65,.8375,.35,.65,.875,.375,55);
 d(-.525,.9,-.225,.525,.9125,.35,39);
 d(-.525,.4625,.35,.525,.9125,.3625,39);
 for(const x of [-.475,-.425,.4,.45])d(x,.4625,.3625,x+.025,.8375,.375,38);
 // The little dairy stamp is sewn into the hanging face of the cloth.
 legend(d,'DAIRY',0,.5625,.3625,.025,38);
 d(-.6125,1.8125,-.2625,.6125,2.1375,-.2125,40);
 d(-.575,1.85,-.2125,.575,2.1,-.2,56);
 legend(d,'CHEESE',0,1.8875,-.2,.025,39);
 fit(s,f,d,'furniture',0,0,'Cheese counter and striped linen');
 for(let i=-1;i<=1;i++){
  const x=i*.375,r=i===0?.1875:.1625,n=i===0?3:2,rind=[38,23,41][i+1];
  // A pair of sample wedges tapers towards each stack of wheels.
  d(x-.175,.9125,-.25,x+.175,.95,.3375,9);
  for(let j=0;j<n;j++)wheel(d,x,.95+j*.1125,r,rind,j===n-1);
  for(let j=0;j<2;j++){
   const u=x+(j-.5)*.1625;
   for(let k=0;k<5;k++){
    const w=.0125*(k+1),z=.1375+k*.0375;
    d(u-w,.95,z,u+w,1.05,z+.0375,k===4?rind:i===1?39:23);
   }
   d(u-.0375,.9875,.325,u+.0375,1.025,.3375,57);
  }
  fit(s,f,d,'furniture',0,0,'Cheese wheels and wedges');
 }
}

function marketClock(s,f){
 const p=at(-.375,0);
 // A fluted shaft on a granite plinth. The roundels share one bronze
 // drum. Each face gets its own enamel, hour batons and blued hands.
 for(const [y,h,r,m] of [[0,.175,.475,20],[.175,.25,.4,29],[.25,.6875,.3125,35],
  [.6875,.775,.35,55],[.775,.8625,.25,29],[2.55,2.65,.3375,29]]){
  cylinder(p,0,y,0,r,h-y,m,r>.36?7:5);
 }
 // The collar projects on the faces, leaving the inclined brackets
 // in one piece on the two sides of the shaft.
 p(-.1375,2.45,-.225,.1375,2.55,.225,55);
 p(-.1375,.8625,-.1375,.1375,2.45,.1375,29);
 for(const k of signs){
  for(const t of signs){
   const x=k*.1,z=t*.1625;
   p(x-.0375,.8625,z-.025,x+.0375,2.45,z+.025,35)[8]=.125;
  }
  p(-.025,.8625,k*.15-.0125,.025,2.45,k*.15+.0125,55);
 }
 const h=3.325;
 for(let i=-27;i<=27;i++){
  const y=i*.025,r=Math.sqrt(.6875**2-y*y);
  p(-r,h+y-.0125,-.15,r,h+y+.0125,.15,55)[8]=.042;
  if(Math.abs(y)<.5875){
   const u=Math.sqrt(.5875**2-y*y);
   for(const k of signs)p(-u,h+y-.0125,.175*k-.025,u,h+y+.0125,.175*k+.025,18)[10]=4;
  }
 }
 p(-.1125,4.0125,-.1125,.1125,4.1,.1125,29);
 p(-.05,4.1,-.05,.05,4.2375,.05,55);
 p(-.0875,4.2375,-.0875,.0875,4.3875,.0875,55);
 p(-.9,2.55,-.05,.9,2.6125,.05,29);
 for(const k of signs){
  iron(p,k<0?-.7625:.1375,k<0?2.475:2.25,k<0?-.1375:.7625,k<0?2.25:2.475,-.0375,.075);
  const x=k*.825;
  p(x-.0875,2.6125,-.0875,x+.0875,2.7,.0875,55);
  bulb(p,x,2.7,0,.125,.225);
  p(x-.1375,2.925,-.1375,x+.1375,2.975,.1375,29);
 }
 fit(s,f,p,'trim',0,1,'Wrought-iron market clock');
 for(const side of [0,2]){
  const d=at(-.375,0,side,h);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=.4875*Math.sin(a),y=.4875*Math.cos(a);
   const w=i%3?.01875:.0375;
   d(x-w,y-.04375,.2,x+w,y+.04375,.225,29);
  }
  iron(d,-.2875,.1625,.0125,-.0375,.2,.05,side===2);
  iron(d,0,-.025,.3625,.225,.25,.0375,side===2);
  d(-.05,-.05,.2875,.05,.05,.3375,55);
  d.send(s,'trim',f,0,1,{tag:'Clock hands and batons'});
 }
}

function cafeTable(s,f,z,cloth){
 const d=at(3.7125,z,0,deck);
 cylinder(d,0,0,0,.2875,.0625,29,6);
 d(-.0625,.0625,-.0625,.0625,.625,.0625,29);
 d(-.1375,.625,-.1375,.1375,.7,.1375,55);
 cylinder(d,0,.7,0,.425,.0625,28,10);
 d(-.1375,.7625,-.4125,.1375,.775,.4125,cloth);
 for(const k of signs){
  const x=k*.125,v=k*.2125;
  cylinder(d,x,.775,v,.0875,.0125,34,8);
  mug(d,x,.7875,v);
 }
 fit(s,f,d,'furniture',1,2,'Café table and demitasses');
 for(const k of signs){
  const v=k*.7875;
  for(const x of [-.175,.175])for(const t of signs){
   const u=v+t*.1625;
   d(x-.025,0,u-.025,x+.025,.425,u+.025,40);
  }
  d(-.2375,.425,v-.2125,.2375,.4875,v+.2125,9);
  d(-.2125,.4875,v-.175,.2125,.525,v+.175,cloth);
  const b=v+k*.1875;
  for(const x of [-.2,0,.2])d(x-.025,.4875,b-.0125,x+.025,.8625,b+.0125,40);
  d(-.2375,.8625,b-.025,.2375,.95,b+.0375,40);
  d.send(s,'furniture',f,1,2,{tag:'Spindle café chair'});
 }
}
function coffee(s,f){
 cafeTable(s,f,-2.9,60);cafeTable(s,f,-.225,38);
 const d=at(4.35,2.8875,3,deck);
 d(-1.15,0,-.325,1.15,.125,.2375,40);
 d(-1.175,.125,-.35,1.175,.875,.2875,8);
 for(let i=-2;i<=2;i++){
  const x=i*.45;
  d(x-.2,.1875,.2875,x+.2,.8125,.3125,40);
  d(x-.0625,.7,.3125,x+.0625,.7375,.35,55);
 }
 d(-1.225,.875,-.3625,1.225,.9625,.3625,28);
 // Ornate copper boiler, pressure gauge, twin group heads and drip pan.
 d(-1.025,.9625,-.225,-.075,1.0375,.275,35);
 d(-.9625,1.0375,-.2,-.1375,1.475,.0125,29);
 d(-1,1.375,0,-.1,1.575,.2,24)[8]=.113;
 for(const x of [-.7625,-.3375]){
  d(x-.0875,1.25,.05,x+.0875,1.375,.1875,55);
  d(x-.0375,1.1875,.1125,x+.0375,1.25,.1625,29);
  mug(d,x,1.0375,.1375);
 }
 cylinder(d,-.55,1.575,0,.175,.3,24,6);
 d(-.6375,1.625,.15,-.4625,1.8,.1875,34);
 for(const x of [-.6125,-.55,-.4875])d(x-.00625,1.7625,.1875,x+.00625,1.7875,.2,29);
 for(let i=0;i<4;i++)d(-.5625+i*.0125,1.6875+i*.0125,.1875,-.5375+i*.0125,1.7+i*.0125,.2,38);
 d(-.6,1.875,-.05,-.5,1.95,.05,55);
 // Round, hollow cups nest on the rim below. Leave the handles open
 // and a small shoulder between cups so a stack reads at counter height.
 for(let i=0;i<3;i++)for(let j=0;j<=i;j++){
  const x=.325+i*.2375,y=.9625+j*.1;
  cylinder(d,x,y,.05,.05,.0125,34,8);
  cylinder(d,x,y+.0125,.05,.0625,.0875,34,10,.0375);
  for(const h of [.025,.075])d(x+.0625,y+h,.0375,x+.1,y+h+.0125,.0625,55);
  d(x+.1,y+.025,.0375,x+.1125,y+.0875,.0625,55);
 }
 fit(s,f,d,'furniture',1,5,'Copper espresso bar');
 const p=at(1.25,1.35,3,deck);
 p(-.75,.2625,0,.75,.8625,.0625,35)[8]=.09;
 for(const y of [.2625,.8125])p(-.75,y,.0625,.75,y+.05,.1,55);
 const name=sign(p,'CAFE',0,.3875,.0625,.05,41,1,.025);
 hang(s,fit(s,f,p,'trim',1,5,'Gallery café sign'),3,name);
}

function lantern(s,f,x,z,hook,drop,seat){
 const d=at(x,z),y=hook-drop;
 d(-.035,hook-.0625,-.035,.035,hook,.035,29);
 d(-.0125,y+.35,-.0125,.0125,hook-.0625,.0125,55);
 d(-.1,y+.2875,-.1,.1,y+.35,.1,55);
 d(-.1875,y+.2375,-.1875,.1875,y+.2875,.1875,35);
 bulb(d,0,y,0,.1375,.2375);
 d(-.15,y-.0375,-.15,.15,y,.15,55);
 bulb(d,0,y-.075,0,.0875,.0375);
 for(const k of signs)d(k*.15-.0125,y,-.0125,k*.15+.0125,y+.2375,.0125,29);
 d.send(s,'fixture',f,seat,1,{tag:'Opaline pendant'});
}

export function harborMarket(s){
 const f=s.frame('Harbor Market');
 f.fitted=true;f.x=X;f.z=Z;
 pavement(s,f);
 arcades(s,f);
 vault(s,f);
 gallery(s,f);
 shop(s,f);
 barrow(s,f,at(-2.925,-1.125,1),0,false);
 barrow(s,f,at(3.025,1.05),5,true);
 flowers(s,f);
 cheese(s,f);
 marketClock(s,f);
 coffee(s,f);
 for(const z of ties){
  lantern(s,f,3.7125,z,6.2375,.675,2);
  lantern(s,f,-2.8125,z,6.2375,1.75,2);
 }
 lantern(s,f,2.95,-2.8,2.925,.6,0);
 return f;
}
