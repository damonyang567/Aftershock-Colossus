import {notice,directories,destinations} from './wayfinding.js';
// Meridian's projecting signs. All dimensions are in metres, with local
// +z out of the shop and +x to the reader's right. The building pass owns
// the piers, the existing shop names, and the Lyric's main reader board.
import {pen,letters,gauges,stock} from './kit.js';
import {merge} from './runs.js';
import {raised} from './signmaker.js';
import {mountTitle} from './clockwork.js';

const iron=29,brass=55,ink=56,green=35,blue=33,red=32,ivory=41;
const amber=18,neon=52,ice=50;
const hands=[-1,1];

// Gauge the folded metal before mitring it. Keep each sign as one
// connected, cuttable part, including its lamps, lettering and brackets.
function install(s,d,kind,f,seat,bay,tag){
 const rows=gauges(d.take(),'fixture');
 // Polished rolled edges, with gold leaf reserved for the fine relief.
 for(const a of rows)if(a[6]===brass&&a[10]==null)a[10]=6;
 return s.add(kind,merge(stock(rows)),f,seat,{bay,tag});
}
function tube(d,x,y,z,X,Y,Z,m){
 const a=d(x,y,z,X,Y,Z,m);
 a[10]=m===amber?4:3;
 return a;
}
function gilt(d,text,y,z,spacing=1,x=0){
 // Keep one-cell strokes on whole grid lines, even for odd-width words.
 const width=(5+spacing)*text.length-spacing;
 letters((...args)=>{d(...args)[10]=5;},text,x+(width%2)*.00625,y,z,.0125,brass,spacing,.025);
}
function bolt(x,y,z,side,u,v,strength){
 const c=[1,0,-1,0][side],t=[0,1,0,-1][side];
 return {point:[x+c*u+t*v,y,z+c*v-t*u],strength};
}

// Project a face across the depth of a blade or the end of a canopy.
// Both sides are typeset from the street, including the counters.
function endFace(d,mid,hand){
 return (x,y,z,X,Y,Z,m)=>hand>0?d(z,y,mid-X,Z,Y,mid-x,m):d(-Z,y,mid+x,-z,Y,mid+X,m);
}
function bulbRow(d,r,y,z){
 const n=Math.max(2,Math.round(2*r/.225));
 for(let i=0;i<=n;i++){
  const x=r*(2*i/n-1);
  // Clipped shoulders and a proud opal lens, seated in the brass strip.
  for(const k of [-1,0,1]){
   const w=k?.025:.0375;
   tube(d,x-w,y+k*.025-.0125,z,x+w,y+k*.025+.0125,z+(k?.025:.05),amber);
  }
 }
}
function star(d,x,y,z){
 for(let j=-3;j<=3;j++){
  const w=[.1,.05,.025,.0125][Math.abs(j)];
  d(x-w,y+j*.025-.0125,z,x+w,y+j*.025+.0125,z+.025,brass);
 }
 tube(d,x-.025,y-.025,z+.025,x+.025,y+.025,z+.05,amber);
}

// Folded fascia with two incandescent chases and a stepped drip mould.
// The original cast type can lose a single letter without replacing
// the other outlines, even when the cabinet itself has been breached.
function fascia(d,r,z,name,paint,cap,serif){
 d(-r,0,z,r,.875,z+.0625,paint);
 for(const y of [0,.7375]){
  d(-r-.025,y,z,r+.025,y+.1375,z+.0875,iron);
  d(-r,y+.0125,z+.0875,r,y+.125,z+.1,brass);
  bulbRow(d,r-.1125,y+.0625,z+.1);
 }
 for(const y of [.1625,.6875])d(-r,y,z+.0625,r,y+.025,z+.0875,brass);
 for(const hand of hands){
  const x=hand*(r-.0375);
  d(x-.0375,.1375,z+.0625,x+.0375,.7375,z+.1125,brass);
  star(d,hand*(r-.225),.4375,z+.0625);
 }
 return raised(d,name,0,.4375-cap/2,z+.0625,cap,.135,serif);
}

// A shallow hollow roof with a ribbed soffit and inset threshold lights.
// The market canopy spans both open arches below the existing nameboard.
function marquee(s,f,x,y,z,side,bay,name,paint,cap,market=false){
 const d=pen(x,y,z,side),r=market?3.05:1.575,edge=market?1.1375:1.4125;
 const back=.425,mid=(edge+back)/2,span=(edge-back)/2;
 const legs=market?[-3,0,3]:[-1.275,1.275];
 const shoes=[];
 for(const u of legs){
  const depth=market?.25:.325;
  d(u-.075,.3125,depth,u+.075,.65,back,iron);
  d(u-.05,.1,back,u+.05,.7875,edge,iron);
  for(const h of [.3625,.6])shoes.push(bolt(x,y+h,z,side,u,depth,6200));
 }
 d(-r,0,back,r,.0625,edge,iron);
 d(-r,.7875,back,r,.8375,edge,36);
 d(-r,.0625,back,r,.7875,back+.0375,iron);
 for(const hand of hands){
  const p=endFace(d,mid,hand);
  p(-span,0,r-.0625,span,.8375,r,paint);
  for(const h of [.0125,.75]){
   p(-span,h,r,span,h+.075,r+.0375,brass);
   bulbRow(p,span-.1,h+.0375,r+.0375);
  }
  for(const h of [.325,.525])p(-span,h,r,span,h+.025,r+.025,brass);
  star(p,0,.4375,r);
 }
 const n=market?6:3;
 for(let j=0;j<n;j++){
  const u=(j-(n-1)/2)*(2*r/n);
  d(u-.1375,-.0375,mid-.125,u+.1375,0,mid+.125,brass);
  tube(d,u-.1,-.0625,mid-.0875,u+.1,-.0375,mid+.0875,amber);
  if(j){
   const v=u-r/n;
   d(v-.0125,-.025,back,v+.0125,0,edge,brass);
  }
 }
 const title=fascia(d,r,edge,name,paint,cap,name==='BOOKSHOP');
 const panel=install(s,d,'awning',f,0,bay,name+' marquee');
 if(f)panel.shoes=shoes;
 mountTitle(s,panel,side,title);
}

// The Lyric already has a lit movie title facing east. Its bare brass
// returns run between x=-40.7 and -38.475. Stop before the front tubes.
function theatre(s){
 for(const hand of hands){
  const side=hand>0?0:2,d=pen(-39.625,3.525,44+hand*6.3125,side);
  const title=fascia(d,.9875,0,'LYRIC',red,.3,false);
  const panel=install(s,d,'trim',null,0,-1,'Lyric marquee return');
  mountTitle(s,panel,side,title);
 }
}

// The shop emblems are cut through the thickness of the crown, so the
// silhouettes and their illuminated edges read on either approach.
function crown(d,mid,h,name,paint){
 if(name==='BOOKS'){
  // Two splayed stacks of pages above the binding and a ribbon marker.
  d(-.1,h,mid-.45,.1,h+.05,mid+.45,brass);
  for(const hand of hands)for(let j=0;j<8;j++){
   const v=mid+hand*(.05*j+.05),y=h+.05+[0,.0375,.0625,.075,.075,.0625,.05,.025][j];
   d(-.0625,y,v-.025,.0625,y+.2125,v+.025,ivory);
   d(-.075,y,v-.025,.075,y+.0375,v+.025,red);
   tube(d,-.075,y+.2125,v-.025,.075,y+.25,v+.025,amber);
  }
  d(-.0875,h+.05,mid-.025,.0875,h+.3125,mid+.025,brass);
  d(-.0875,h+.075,mid+.15,.0875,h+.325,mid+.2,red);
  return;
 }
 if(name==='LYRIC'){
  // Stepped theatre wings and an eight-ray star, with an opal centre.
  for(let j=0;j<3;j++){
   const w=.4625-j*.1125;
   d(-.0875,h+j*.0625,mid-w,.0875,h+(j+1)*.0625,mid+w,j===1?red:brass);
  }
  for(let j=-7;j<=7;j++){
   const k=Math.abs(j),w=[.45,.2125,.15,.1375,.0625,.05,.0375,.025][k];
   const y=h+.1875+(j+7)*.05;
   d(-.075,y,mid-w,.075,y+.05,mid+w,brass);
   if(k>=2&&k<=5)for(const hand of hands){
    const u=mid+hand*k*.05,r=k===5?.025:.05;
    d(-.0625,y,u-r,.0625,y+.05,u+r,brass);
   }
   if(k>3)continue;
   for(const hand of hands){
    const v=hand*.0875,r=[.1875,.1,.05,.025][k];
    tube(d,v-.0125,y,mid-r,v+.0125,y+.05,mid+r,amber);
   }
  }
  return;
 }
 if(name==='MARKET'){
  // Enamel apple with a brass rim, turned stem and green leaf.
  const radii=[.15,.1875,.2125,.2375,.25,.25,.2375,.2125,.15];
  for(let j=0;j<radii.length;j++){
   const r=radii[j],y=h+j*.05;
   d(-.0625,y,mid-r,.0625,y+.05,mid+r,brass);
   for(const hand of hands){
    const v=hand*.075;
    d(v-.0125,y,mid-r+.0375,v+.0125,y+.05,mid+r-.0375,red);
   }
  }
  d(-.0375,h+.45,mid-.025,.0375,h+.575,mid+.025,brass);
  for(let j=0;j<3;j++){
   const v=mid+.025+j*.0625,y=h+.475+j*.025;
   d(-.05,y,v,.05,y+(j===1?.1:.075),v+.0625,green);
  }
  return;
 }
 // The gallery's low stepped finial fits below the railway.
 for(let j=0;j<3;j++){
  const w=.4125-j*.0875;
  d(-.1,h+.0625*j,mid-w,.1,h+.0625*(j+1),mid+w,j===1?brass:paint);
 }
 for(let j=-2;j<=2;j++){
  const v=mid+j*.1,top=h+.425-.075*Math.abs(j);
  d(-.0375,h+.1875,v-.025,.0375,top,v+.025,brass);
  if(!j)tube(d,-.0375,top,v-.025,.0375,top+.075,v+.025,amber);
 }
}

// A double-faced neon cabinet, with a hollow air space between the two
// enamel pans. The narrow edge reads as a continuous line from head on.
// Each pair of bolts seats in the actual pier behind the applied trim.
function blade(s,f,x,y,z,side,bay,name,step,paint,light,edge,brackets){
 const d=pen(x,y,z,side),r=name==='MARKET'?.35:.525,mid=name==='MARKET'?.925:1.15;
 const h=name.length*step+.3;
 const shoes=[];
 for(const [height,face] of brackets){
  const b=height-y;
  d(-.1125,b-.125,face,.1125,b+.125,face+.05,iron);
  d(-.0625,b-.05,face+.05,.0625,b+.05,mid-r,iron);
  d(-.0875,b-.075,mid-r-.0625,.0875,b+.075,mid-r,brass);
  for(const u of [-.075,.075]){
   d(u-.0125,b-.025,face+.05,u+.0125,b+.025,face+.075,brass);
   shoes.push(bolt(x,height,z,side,u,face,4800));
  }
 }
 for(const hand of hands){
  const p=endFace(d,mid,hand);
  p(-r,.1,.0875,r,h-.1,.125,paint);
  for(const a of [-r,r-.0625]){
   p(a,.1,.125,a+.0625,h-.1,.15,brass);
   tube(p,a+.0125,.1625,.15,a+.05,h-.1625,.175,edge);
  }
  const lamp=(l,b,k,u,t,v)=>tube(p,l,b,k,u,t,v,light);
  const cap=Math.round(step*.765*80)/80;
  for(let i=0;i<name.length;i++){
   const cy=h-.15-step*(i+.5);
   raised(lamp,name[i],0,Math.round((cy-cap/2)*80)/80,.125,cap,0,name==='BOOKS');
  }
 }
 for(const v of [mid-r,mid+r-.0375])d(-.0875,.1,v,.0875,h-.1,v+.0375,iron);
 tube(d,-.0375,.125,mid+r,.0375,h-.125,mid+r+.025,edge);
 for(const b of [0,h-.1]){
  d(-.15,b,mid-r-.025,.15,b+.1,mid+r+.025,brass);
  d(-.175,b+.025,mid-r-.05,.175,b+.075,mid+r+.05,iron);
 }
 crown(d,mid,h,name,paint);
 if(name==='LYRIC'){
  // A second bearing on top of the original, separately breakable canopy.
  d(-.1375,4.4875-y,mid-.375,.1375,0,mid+.375,iron);
 }
 const panel=install(s,d,'fixture',f,f&&name!=='MARKET'?1:0,bay,name+' blade');
 if(f)panel.shoes=shoes;
}

function plaque(s,f,x,y,z,side,bay,top,bottom){
 const d=pen(x,y,z,side);
 // Clipped tablet with a blackened recess, polished rim and four
 // bolt heads. A shadow gap separates the rim from the raised type.
 for(const [a,b,r] of [[-.25,-.225,.325],[-.225,-.2,.35],[-.2,.2,.375],[.2,.225,.35],[.225,.25,.325]])
  d(-r,a,0,r,b,.0375,brass);
 d(-.3375,-.2,.0375,.3375,.2,.05,ink);
 for(const hand of hands){
  const u=hand*.3;
  for(const y of [-.15,.15])d(u-.01875,y-.01875,.05,u+.01875,y+.01875,.075,brass);
  d(u-.0125,-.0125,.05,u+.0125,.0125,.0625,brass);
 }
 d(-.2375,-.0125,.05,.2375,.0125,.0625,brass);
 gilt(d,top,.05,.05,2);
 gilt(d,bottom,-.15,.05);
 install(s,d,'trim',f,0,bay,top+' '+bottom+' brass plaque');
}

// Each sign points along its avenue to the cross street or entrance.
// Name the district too: Harbor Market and Garden Market are separate
// buildings, as are East Arcade and the arcade beside the Lyric.
function arrow(d,x,y,hand){
 d(x-.0875,y-.025,.1375,x+.0875,y+.025,.1625,amber);
 for(let j=0;j<5;j++){
  const u=x+hand*j*.025,r=.1125-j*.025;
  d(u-.0125,y-r,.1375,u+.0125,y+r,.1625,amber);
 }
}
function kiosk(s,index){
 const [x,z,location,stops]=directories[index];
 const d=pen(x,.15,z,1);
 for(const hand of hands){
  const u=hand*.55;
  d(u-.1375,0,-.2,u+.1375,.1125,.2,20)[8]=1;
  d(u-.1,.1125,-.1375,u+.1,.1875,.1375,brass);
  d(u-.075,.1875,-.0875,u+.075,.5375,.0875,iron);
 }
 d(-.825,.5375,-.1,.825,2.425,.1,iron);
 for(const h of [.5375,2.375])d(-.875,h,-.1625,.875,h+.05,.1625,brass);
 for(const hand of hands){
  const p=hand===1?d:(l,b,k,r,t,v,m)=>d(-r,b,-v,-l,t,-k,m);
  p(-.7875,.6375,.1,.7875,2.325,.1375,green);
  p(-.7875,1.975,.1375,.7875,2.325,.15,blue);
  letters(p,'MERIDIAN',0,2.0625,.15,.025,ivory,2,.025);
  // A visitor looking east has south on the right. Reverse both the
  // arrow and the typesetting on the other side of the cabinet.
  for(let j=0;j<3;j++){
   const [area,word,targetZ]=destinations[stops[j]],y=1.7625-j*.375;
   const dir=targetZ>z?-hand:hand;
   p(-.75,y-.175,.1375,.75,y-.1625,.15,brass);
   gilt(p,area,y+.075,.1375,2,-dir*.1375);
   letters(p,word,-dir*.1375,y-.125,.1375,.025,ivory,1,.025);
   arrow(p,dir*.6125,y,dir);
  }
  // The local name stays readable beneath the direction panels.
  for(const u of [-.8,.775])p(u,.6125,.1,u+.025,2.35,.175,brass);
  tube(p,-.7125,2.325,.1,.7125,2.3625,.1625,amber);
  gilt(p,location.toUpperCase(),.7,.1375,2);
  const begin=location.length*.04375+.05;
  for(const side of hands){
   const u=side*(begin+.7)/2,r=(.7-begin)/2;
   p(u-r,.7375,.1375,u+r,.7625,.15,brass);
  }
 }
 for(let j=0;j<3;j++){
  const w=.9-.05*j,r=.2125-.0375*j;
  d(-w,2.425+.05*j,-r,w,2.475+.05*j,r,j===1?green:iron);
 }
 // The same small skyline tops both faces of every city directory.
 for(let j=-4;j<=4;j++){
  const u=j*.0875;
  d(u-.0375,2.575,-.05,u+.0375,2.575+[.225,.125,.1625,.0875,.05][Math.abs(j)],.05,brass);
 }
 tube(d,-.0125,2.8,-.025,.0125,2.875,.025,amber);
 const node=install(s,d,'prop',null,0,-1,location+' wayfinding kiosk');
 notice(s,node,a=>{
  // Record only the plate, its copy and arrows. Leave the exposed
  // corner trims, lamps and brass row dividers as actual hardware.
  const front=a[0]>=x*80,depth=front?a[0]-x*80:x*80-a[3];
  if(a[1]<63||a[4]>198||a[2]<z*80-63||a[5]>z*80+63)return 0;
  const key=1+index+(front?0:7);
  if(depth===8&&a[6]===green||depth===11&&a[6]===blue)return key;
  if(depth<11||a[2]<z*80-60||a[5]>z*80+60)return 0;
  if(a[6]===brass&&a[5]-a[2]===120)return 0;
  return -key;
 });
}

export function citySignage(s){
 const frame=name=>s.frames.find(f=>f.name===name);
 const east=frame('East Arcade'),west=frame('West Lofts');
 const market=frame('Harbor Market'),library=frame('Meridian Civic Library');

 // East Arcade's west arch stays open. Its north and south shop doors
 // are both centred on x=43.4+1.8, clear of the striped avenue awning.
 marquee(s,east,45.2,3.025,-25.8,2,0,'BOOKSHOP',green,.325);
 marquee(s,east,45.2,3.025,-14.9,0,4,'BISTRO',red,.425);
 blade(s,east,43.4,4.65,-22.25,3,2,'BOOKS',.8,green,amber,ice,[[5.3,.3625],[8.5,.3625]]);
 plaque(s,east,43.0125,1.85,-14.9,3,4,'EAST','ARCADE');

 // The gallery faces the elevated. Its sign must stop below the 6.5 m
 // track girders, between the rail piers at x=-58 and -48.
 blade(s,west,-55.3,3.175,-32.25,0,2,'ART',.775,ink,neon,amber,[[3.45,.35],[5.5,.35]]);
 plaque(s,west,-43.75,1.825,-31.9,0,4,'WEST','LOFTS');
 for(const hand of hands)
  plaque(s,library,48.425,2.875,29.9+hand*4.8,3,hand<0?0:4,'CIVIC','LIBRARY');

 // The first two 3.125 m market bays open to the street. The third
 // contains the apothecary and retains its own window and entrance.
 marquee(s,market,-58.875,2.975,35.875,2,1,'FRESH PRODUCE',green,.425,true);
 blade(s,market,-52,2.975,35.875,2,3,'MARKET',.45,blue,amber,neon,[[3.4,.25],[5.625,.3]]);
 plaque(s,market,-52,1.875,35.575,2,3,'HARBOR','MARKET');
 theatre(s);
 blade(s,null,-40.7,4.8,38.075,1,-1,'LYRIC',.8,ink,neon,amber,[[5.25,.2875],[8.25,0]]);

 // The end houses are handed. Put the address on the solid masonry
 // between the parlour windows, away from the lanterns and stoop rails.
 for(let i=0;i<4;i++){
  const number=String(12+2*i),x=-28.75+9*i+(i<2?3.3:5.7);
  plaque(s,frame('South Brownstone '+number),x,2.525,70.125,0,1,'GARDEN',number);
 }

 // These pads sit on the full-height pavement beyond the lowered kerbs.
 for(let i=0;i<directories.length;i++)kiosk(s,i);
}
