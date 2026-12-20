// The origin is between the islands. The court is to the south (+Z).
// Both structures stand on the town's .15 m grade, with independent
// bearings so a canopy strike can leave the shop open for a second shot.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,U,merge,distance2} from '../../solid/runs.js';
import {carve} from '../../solid/lattice.js';
import {reaction} from '../../solid/fuse.js';
import {raised} from '../../solid/signmaker.js';
import {mountTitle} from '../../solid/clockwork.js';
import {tube} from '../../solid/tubework.js';
import {coffeeCup} from './interiorDetails.js';

const apron=.2,island=.35,floor=.325,ceiling=3.65,deck=3.9;

function fit(s,f,d,kind,seat,bay,tag){
 const runs=gauges(d.take(),kind);
 for(const a of runs){
  if(a[6]===52)a[10]=3;
  if(a[6]===18)a[10]=4;
 }
 return s.add(kind,merge(stock(runs)),f,seat,{bay,tag});
}

function paving(s,f){
 const d=pen(f.x,0,f.z);
 // Stop the wearing course at the existing oak and its root flare.
 // Two drive mouths flank this little kerbed bed on the street side.
 d(-9.5,.15,-6.25,9.5,apron,7.875,4);
 d(-9.5,.15,7.875,-3.875,apron,12.5,4);
 d(-1.525,.15,7.875,9.5,apron,12.5,4);
 d(-3.875,.15,10.525,-1.525,apron,12.5,4);
 // Follow the same short chords as the west bend in terrain.js. Carry
 // the footpath through both drives, then step down over the gutter.
 const chord=t=>14-25*Math.sqrt(t/40);
 for(const [l,r] of [[-9,-4.6],[-.9,4.8]])for(let j=1;j<40;j++){
  const a=Math.max(l,chord(j+.5)),b=Math.min(r,chord(j-.5));
  if(b<=a)continue;
  const curb=16+cell(j*3.125/40)*S;
  d(a,.15,12.5,b,.175,curb-.175,21);
  d(a,.0125,curb-.175,b,.1375,curb,5);
  for(let i=0;i<3;i++)d(a,0,curb+i*.2,b,.1125-i*.0375,curb+(i+1)*.2,5);
 }
 for(const x of [-4,-1.525])d(x,apron,7.75,x+.125,.3125,10.65,21);
 for(const z of [7.75,10.525])d(-3.875,apron,z,-1.525,.3125,z+.125,21);
 // Direction arrows on the two clear lanes either side of the oak.
 for(const [x,k] of [[-6.8,1],[1.95,-1]]){
  const stripe=(w,z,Z)=>d(x-w,apron,8.75+(k>0?z:-Z),x+w,.2125,8.75+(k>0?Z:-z),22);
  stripe(.1375,-1.15,.175);
  for(let i=0;i<10;i++)stripe(.625-i*.0625,.175+i*.1,.275+i*.1);
 }
 for(const k of [-1,1]){
  const x=k*4.125;
  for(const a of [x-1.45,x+1.35]){
   d(a,apron,-3.625,a+.1,.2125,3.625,22);
   for(const z of [-3.625,3.525])d(a+.1,apron,z,a+.55,.2125,z+.1,22);
  }
 }
 // Expansion joints across the concrete walk, and a flush door landing.
 d(-9.5,apron,-6.25,9.5,.275,-4.825,21);
 for(let j=-4;j<=4;j++)if(j)d(j*2,.275,-6.25,j*2+.025,.2875,-4.825,20);
 d(-1.35,.275,-6.25,1.35,.2875,-4.825,21);
 d(-9.5,.15,-15.75,-7.45,.275,-6.25,21);
 s.add('road',merge(stock(d.take())),null,0,{pinned:true,tag:'Hollow Fuel forecourt'}).paving=true;
}

// A real decimal point between the price digits. The same illuminated
// price fits both the dispenser bezel and the larger roadside board.
function price(d,x,y,z,p,cents){
 letters(d,cents[0],x-7*p,y,z,p,53,1,.0125);
 d(x-4*p,y,z,x-3*p,y+p,z+.0125,53);
 letters(d,cents.slice(1),x+3.5*p,y,z,p,53,1,.0125);
}

function priceBoard(s,f){
 const d=pen(f.x+7.875,apron,f.z+9.875);
 d(-1.25,0,-.5,1.25,.15,.5,20);
 d(-1.15,.15,-.4,1.15,.64,.4,7);
 d(-1.2,.64,-.45,1.2,.725,.45,28);
 for(const x of [-.925,.775])d(x,.725,-.15,x+.15,3.975,.15,11)[8]=.12;
 d(-1.1,1,-.1875,1.1,3.775,.1875,34)[8]=.024;
 d(-1.2125,3.175,-.225,1.2125,3.975,.225,32)[8]=.033;
 // Drivers see the same octane numbers entering and leaving the court.
 const rear=(x,y,z,X,Y,Z,m)=>d(-X,y,-Z,-x,Y,-z,m);
 for(const face of [d,rear]){
  letters(face,'HOLLOW',0,3.3625,.225,.0625,50);
  for(let j=0;j<2;j++){
   const h=2.35-j*.775;
   face(-1,h,.1875,1,h+.7125,.225,56);
   face(-.975,h+.0625,.225,-.925,h+.65,.2375,j?32:23);
   letters(face,j?'93':'87',-.65,h+.225,.225,.0375,22);
   price(face,.325,h+.1375,.225,.0625,j?'389':'349');
  }
  face(-1,1.075,.1875,1,1.5125,.225,35);
  letters(face,'DELI',0,1.175,.225,.0375,18,3);
 }
 d(-1.2375,3.975,-.25,1.2375,4.05,.25,54)[8]=.12;
 fit(s,f,d,'mast',0,-1,'Hollow Fuel • street prices');
}

// A punctured jacket and a flash through the return both light the
// surviving product nearest the meter. A hole can split the riser.
// Pick a point inside live fuel so water and ignition limits still apply.
export function primePump(s,n,seed,from){
 if(n.loose||n.lit)return;
 const {x,y,z}=n.dispenser;
 let fuel,near=Infinity;
 for(const a of n.peek())if(a[6]===17){
  const d=distance2(a,x*U,y*U,z*U);
  if(d<near){fuel=a;near=d;}
 }
 if(!fuel)return;
 const inset=Math.min(.5,(fuel[4]-fuel[1])*.5);
 const h=Math.min((fuel[4]-inset)*S,Math.max((fuel[1]+inset)*S,y));
 s.ignite((fuel[0]+fuel[3])*S/2,h,(fuel[2]+fuel[5])*S/2,.035,seed);
 if(n.lit)n.dispenser.from=from;
}

// The common return can pass a flame only when a blast actually cuts
// bronze. Each following dispenser must rupture its own shear valve.
function rupture(s,part,point,radius,seed){
 const {keep,cut,cells}=carve(part.runs,point,radius,seed);
 if(!cells)return 0;
 const origin=part.data;
 s.edit(part,keep,cells);
 if(part.dispenser){
  // A shallow blast peels the sheet, leaving the bolted cabinet on
  // the island. Preserve the normal fuel reaction even on a total cut.
  if(!part.lit){
   const fuel=cut.find(a=>a[6]===17);
   if(fuel){part.lit=true;s.bombs.push(reaction(fuel,s.f,seed));}
   else primePump(s,part,seed);
  }
  s.chips.emit(cut,...point,14.2,seed,null,48);
  return cells;
 }
 s.chips.emit(cut,...point,6,seed,null,8);
 if(!part.feed||!cut.some(a=>a[6]===55))return cells;
 const next=part.feed;
 part.feed=null;
 primePump(s,next,seed,origin);
 return cells;
}

function pump(s,f,k,t,number){
 const sideIndex=t>0?0:2,d=pen(f.x+k*4.45,island,f.z+t*2,sideIndex),hoses=[];
 // Two bronze inlets share a steel mounting plate. A narrow bore
 // through the centre can miss both and still puncture the tank.
 for(const x of [-.375,.225])d(x,0,-.075,x+.15,.125,.075,55)[8]=.16;
 d(-.525,0,-.325,.525,.125,.325,11)[8]=.08;
 const valve=fit(s,f,d,'prop',0,0,'Fuel return • shear valve');
 valve.peel=rupture;
 // The filled lower cabinet is cuttable fuel. Carving it schedules the
 // engine's delayed reaction, even when the whole housing is torn off.
 d(-.4,.125,-.225,.4,.925,.225,17);
 // The product riser goes through the plinth of the metering head.
 // A centre shot through the display can puncture it from either side.
 d(-.075,.925,-.0625,.075,1.8125,.0625,17);
 d(-.475,.125,-.275,.475,.925,.275,32)[8]=.062;
 for(const x of [-.4625,.425]){
  d(x,.15,.275,x+.0375,.9,.2875,54);
  for(const y of [.2,.8375])d(x+.0125,y,.2875,x+.025,y+.025,.3,29);
 }
 d(-.475,.275,.275,.475,.3375,.2875,34);
 d(-.475,.375,.275,.475,.4,.2875,23);
 letters(d,'HF',0,.5125,.275,.0375,34,1,.0125);
 // The service face is visible across the island from the other pump.
 const back=(x,y,z,X,Y,Z,m)=>d(-X,y,-Z,-x,Y,-z,m);
 back(-.3,1.3,.25,.3,1.7375,.275,33)[8]=.15;
 letters(back,number%2?'87':'93',0,1.3875,.275,.0375,34,1,.0125);
 for(let i=0;i<4;i++)back(-.2875,.3+i*.0875,.275,.2875,.3375+i*.0875,.3,29)[8]=.06;
 d(-.5,.925,-.3,.5,1.0125,.3,54)[8]=.08;
 d(-.4625,1.0125,-.25,.4625,1.8875,.25,34)[8]=.035;
 d(-.5,1.8875,-.3125,.5,2.0375,.3125,32)[8]=.065;
 d(-.4,1.8875,.3125,.4,1.925,.325,50);
 d(-.475,1.8625,.25,.475,1.8875,.3625,54)[8]=.075;
 d(-.35,1.8375,.275,.35,1.8625,.325,18);
 d(-.3875,1.375,.25,.3875,1.8125,.2875,56)[8]=.12;
 price(d,0,1.4875,.2875,.0375,number%2?'349':'389');
 d(-.3125,1.4,.2875,-.1375,1.4375,.3,50);
 d(.2,1.4,.2875,.325,1.4375,.3,53);
 // Reader, receipt slot and three individually lit grade selectors.
 d(-.3875,1.0875,.25,-.1,1.3125,.2875,36);
 d(-.3625,1.225,.2875,-.125,1.2625,.3125,29);
 d(-.3375,1.15,.2875,-.15,1.175,.3125,56);
 for(let i=0;i<3;i++){
  const x=-.05+i*.1625;
  d(x,1.075,.25,x+.1375,1.325,.2875,56);
  d(x+.0125,1.1,.2875,x+.125,1.225,.3125,i===2?32:31);
  d(x+.025,1.25,.2875,x+.1125,1.2875,.3,18);
 }
 // Short curved returns join the vertical legs of a hanging hose.
 // Turn the holster outboard on either island, clear of the steelwork.
 const hand=k*t;
 const side=(x,y,z,X,Y,Z,m)=>hand===1?d(x,y,z,X,Y,Z,m):d(-X,y,z,-x,Y,Z,m);
 side(.4625,1.725,-.125,.8,1.8125,-.0375,54);
 tube(d,hoses,hand*.775,.3875,-.0875,.0375,1.3375,0,false,37);
 tube(d,hoses,hand*.575,.3875,.0875,.0375,.625,0,false,37);
 for(const y of [1.6,1.675])side(.725,y,-.1375,.825,y+.05,-.0375,55);
 for(let i=0;i<8;i++){
  const x=.55+i*.025,y=.275+.0125*Math.round((i-3.5)**2*.65);
  const z=.0625-i*.025;
  side(x,y,z,x+.075,y+.075,z+.0625,37);
 }
 side(.4625,1.025,-.0125,.525,1.55,.175,56);
 side(.525,1.0125,.05,.6125,1.325,.1375,32);
 side(.6125,1.1125,.075,.675,1.3,.1125,29);
 side(.525,1.3125,.025,.6125,1.425,.1625,32);
 side(.4875,1.425,.05,.575,1.5,.125,54);
 const cabinet=fit(s,f,d,'prop',0,0,'Hollow Fuel pump '+number);
 cabinet.dispenser={x:f.x+k*4.45,y:island+1.35,z:f.z+t*2};
 cabinet.peel=rupture;
 mountTitle(s,cabinet,sideIndex,[],hoses);
 return {valve,cabinet};
}

function canopyPier(s,f,k,t,number){
 const d=pen(f.x+k*3.8,island,f.z+t*1.15,t>0?0:2);
 d(-.275,0,-.275,.275,.0625,.275,11);
 // Four 12.5 mm steel webs form the load-bearing throat. Keep the
 // impact jacket and the number plate clear of the narrow section.
 for(const a of [-.125,.1125]){
  d(a,.0625,-.125,a+.0125,4.725,.125,11);
  d(-.1125,.0625,a,.1125,4.725,a+.0125,11);
 }
 d(-.325,4.725,-.325,.325,4.8,.325,11)[8]=.31;
 for(const x of [-.2,.15])for(const z of [-.2,.15])d(x,.0625,z,x+.05,.1,z+.05,54);
 for(const [lo,hi,m] of [[.0625,.625,34],[.625,.75,32],[.75,.8125,34],[4.575,4.725,32]])
  d(-.1625,lo,-.1625,.1625,hi,.1625,m)[8]=.095;
 d(-.3,3.3,.125,.3,4,.2125,32)[8]=.05;
 letters(d,String(number),0,3.425,.2125,.0625,50);
 s.add('post',merge(stock(d.take())),f,0,{bay:0,strength:6.4e6,tag:'Canopy steel pier '+number});
}

function forecourt(s,f){
 paving(s,f);
 const pumps=[];
 for(const k of [-1,1]){
  const d=pen(f.x+k*4.125,apron,f.z);
  // Clipped noses, a yellow safety lip and two sacrificial bollards.
  d(-1.0125,.1125,-2.85,1.0125,.15,2.85,21);
  for(const [a,b,w] of [[0,2.925,1.1],[2.925,3.1,.975],[3.1,3.225,.7875],[3.225,3.3,.55]]){
   for(const t of [-1,1]){
    const z=t<0?-b:a,Z=t<0?-a:b;
    d(-w,0,z,w,.1125,Z,5);d(-w,.1125,z,w,.15,Z,23);
   }
  }
  fit(s,f,d,'slab',0,-1,'Fuel island');
  for(const t of [1,-1]){
   const n=(k<0?1:3)+(t<0?1:0);
   canopyPier(s,f,k,t,n);
   pumps[n-1]=pump(s,f,k,t,n);
   const x=f.x+k*4.125,z=f.z+t*2.975,post=pen(x,island,z),rings=[];
   for(const [y,H,m] of [[0,.65,23],[.65,.725,29],[.725,.8625,23]]){
    const rows=[];
    cylinder((...a)=>rows.push(post(...a)),0,y,0,.0875,H-y,m,8);
    rings.push({stock:rows,x,y:island+y,z,r:.0875,h:H-y,m,lean:0,horizontal:false});
   }
   const guard=fit(s,f,post,'prop',0,0,'Island guard');
   mountTitle(s,guard,0,[],rings);
  }
 }
 // The circuit runs up one island and back down the other. Keep the
 // links local to this build so simultaneous sites never share a fuse.
 for(const [a,b] of [[0,1],[1,3],[3,2],[2,0]])pumps[a].valve.feed=pumps[b].cabinet;
 priceBoard(s,f);
}

function canopy(s,f){
 const d=pen(f.x,0,f.z);
 for(const x of [-7,-3.8,0,3.8,7]){
  d(x-.225,5.15,-4.5,x+.225,5.1875,4.5,11)[8]=.22;
  d(x-.025,5.1875,-4.5,x+.025,5.3625,4.5,11)[8]=.22;
  d(x-.225,5.3625,-4.5,x+.225,5.4,4.5,11)[8]=.22;
 }
 // Lateral ties land on the beam flanges. Leave the open coffers
 // between them deep enough to read the recessed lamps from the road.
 for(const z of [-3.95,0,3.95])for(const [l,r] of [[-6.775,-4.025],[-3.575,-.225],[.225,3.575],[4.025,6.775]]){
  d(l,5.1875,z-.075,r,5.225,z+.075,54)[8]=.12;
  d(l,5.225,z-.025,r,5.4,z+.025,11)[8]=.09;
 }
 d(-8.125,5.4,-4.5,8.125,5.525,4.5,11)[8]=.036;
 d.send(s,'slab',f,1,0,{tag:'Hollow Fuel • steel canopy deck'});
 d(-8.125,5.525,-4.5,8.125,5.6,4.5,36)[8]=.065;
 for(let i=-10;i<=10;i++)d(i*.75,5.6,-4.5,i*.75+.0375,5.65,4.5,54)[8]=.12;
 d.send(s,'roof',f,1,0,{tag:'Standing seam canopy roof'});
 for(const x of [-5.4,-1.9,1.9,5.4])for(const z of [-2.25,2.25]){
  d(x-.65,5.2875,z-.3,x+.65,5.4,z+.3,54);
  d(x-.6,5.25,z-.25,x+.6,5.2875,z+.25,29);
  for(const u of [-.55,.025])d(x+u,5.2375,z-.2,x+u+.525,5.25,z+.2,50);
  fit(s,f,d,'fixture',1,0,'Forecourt light');
 }
 for(let side=0;side<4;side++){
  const end=side%2===1,w=end?4.5:8.25;
  const a=pen(f.x,0,f.z,side),z=end?8.125:4.5;
  a(-w,5.05,z,w,6.175,z+.125,32)[8]=.056;
  a(-w,5.025,z,w,5.05,z+.125,54);
  a(-w,5.1,z+.125,w,5.1875,z+.15,50);
  a(-w,6.175,z,w,6.2375,z+.15,34)[8]=.12;
  // Offset the street legend into the gap between the oak and maple.
  const centre=side===0?2.825:0;
  const title=raised(a,end?'HF':'HOLLOW FUEL',centre,5.3375,z+.125,.7,.14);
  for(const k of [-1,1])for(let j=0;j<3;j++){
   const x=w-.4,l=(end?1.35:3.75)+j*.25+k*centre,y=5.4375+j*.1625;
   a(k<0?-x:l,y,z+.125,k<0?-l:x,y+.075,z+.15,j===1?23:34);
  }
  const board=fit(s,f,a,'trim',1,0,'HOLLOW FUEL • illuminated fascia');
  mountTitle(s,board,side,title);
 }
}

// Six independently cut roof bays. The checkerboard and its bed finish
// at the feet of the posts, the deck soffit bears on their heads.
function shopFrame(s,f){
 const d=pen(f.x,floor,f.z);
 const X=[-7.2,-2.4,2.4,7.2],Z=[-4.5,0,4.5];
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const x=X[i],z=Z[j],inner=j===1&&(i===1||i===2);
  const r=inner?.1:.15,bay=Math.min(i,2)+3*Math.min(j,1);
  d(x-r,0,z-r,x+r,.425,z+r,inner?11:26);
  d(x-r,.425,z-r,x+r,.5,z+r,inner?32:28);
  if(j!==1&&(i===0||i===3)){
   // The corner pilasters contain a square chase for the roof drains.
   for(const u of [-.15,.075]){
    d(x+u,.5,z-.15,x+u+.075,ceiling,z+.15,7);
    d(x-.075,.5,z+u,x+.075,ceiling,z+u+.075,7);
   }
  }else d(x-r,.5,z-r,x+r,ceiling,z+r,inner?54:7);
  // The heavier glazed frontage has reinforced jambs at its sign rail.
  d.send(s,'post',f,0,bay,{tag:inner?'Market column':'Deli brick pier',strength:inner?5.8e6:j===2?2.3e6:1.9e6});
 }
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  const bay=i+j*3,x=X[i],z=Z[j];
  const l=i?x:x-.25,r=i===2?7.45:X[i+1],b=j?0:-4.75,t=j?4.75:0;
  d(l,-.175,b,r,-.025,t,5);
  for(let u=0;u<8;u++)for(let v=0;v<8;v++){
   const a=x+u*.6,c=z+v*.5625;
   d(a,-.025,c,a+.6,0,c+.5625,(u+v)%2?34:43);
  }
  if(i!==1)d(i?7.2:l,-.025,z,i?r:-7.2,0,Z[j+1],35);
  d(l,-.025,j?4.5:b,r,0,j?t:-4.5,20);
  d.send(s,'slab',f,0,bay,{tag:'Deli • checkerboard tile'});
  d(l,ceiling,b,r,ceiling+.025,t,12);
  d(l,ceiling+.025,b,r,ceiling+.0375,t,11)[8]=.095;
  d(l,ceiling+.0375,b,r,deck-.025,t,6);
  d(l,deck-.025,b,r,deck,t,43);
  d.send(s,'slab',f,1,bay,{tag:'Deli • reinforced roof deck'});
  const u=x+2.4,v=z+2.25;
  d(u-.925,3.55,v-.275,u+.925,ceiling,v+.275,54);
  for(const w of [-.175,.025])d(u-.85,3.525,v+w,u+.85,3.55,v+w+.15,50);
  fit(s,f,d,'fixture',1,bay,'Market fluorescents');
  // Break the coping and parapet on the same bay lines as the slab.
  const edge=j?4.55:-4.75;
  d(l,deck,edge,r,deck+.325,edge+.2,7);
  d(l,deck+.325,edge-.025,r,deck+.375,edge+.225,54)[8]=.12;
  if(i!==1){
   const a=i?7.25:-7.45;
   d(a,deck,j?0:-4.55,a+.2,deck+.325,j?4.55:0,7);
   d(a-.025,deck+.325,j?0:-4.525,a+.225,deck+.375,j?4.525:0,54)[8]=.12;
  }
  d.send(s,'roof',f,1,bay,{tag:'Brick parapet and zinc coping'});
 }
}

function roofPlant(s,f,x,bay){
 const d=pen(f.x+x,floor+deck,f.z-1.95);
 for(const u of [-.9375,.8125])d(u,0,-.725,u+.125,.2,.725,11)[8]=.14;
 d(-1.1,.2,-.775,1.1,.275,.775,11)[8]=.086;
 d(-1.05,.275,-.725,1.05,1.15,.725,36)[8]=.036;
 d(-1.1,1.15,-.775,1.1,1.2125,.775,54)[8]=.09;
 d(-.9875,.35,.725,.4125,1.075,.75,29)[8]=.1;
 for(let j=0;j<8;j++){
  const y=.3875+j*.0875;
  d(-.9625,y,.75,.3875,y+.025,.8,54);
 }
 d(.5,.35,.725,.975,1.075,.75,54);
 d(.5625,.8375,.75,.8125,.9375,.7625,23);
 d(.6125,0,-.425,1.6125,.625,.425,54)[8]=.025;
 for(const u of [-.525,.525]){
  cylinder(d,u,1.2125,0,.45,.0375,29,16);
  cylinder(d,u,1.25,0,.45,.05,54,16,.4125);
  for(let j=-3;j<=3;j++){
   const w=Math.sqrt(.425*.425-j*j*.0121);
   d(u+j*.11-.0125,1.25,-w,u+j*.11+.0125,1.2875,w,36);
  }
 }
 fit(s,f,d,'prop',1,bay,'Deli rooftop HVAC');
}

// A continuous sill with separate lights, bronze stops and a transom.
// Each sash follows its own lintel when the adjacent bays start to rack.
function windowBay(s,f,d,l,r,bay){
 d(l,0,-.125,r,.35,.15,26);
 d(l,.35,-.15,r,.4375,.2125,28);
 d.send(s,'wall',f,0,bay,{tag:'Shopfront sill'});
 d(l,2.85,-.125,r,ceiling,.15,25);
 d(l,2.85,.15,r,2.925,.225,35);
 d.send(s,'wall',f,1,bay,{tag:'Shopfront head'});
 const mid=(l+r)*.5;
 for(const x of [l,mid-.0375,r-.075])d(x,.4375,-.0625,x+.075,2.85,.0875,35);
 for(const [a,b] of [[l+.075,mid-.0375],[mid+.0375,r-.075]]){
  for(const y of [.4375,2.325,2.7875])d(a,y,-.05,b,y+.0625,.075,35);
  d(a,.5,0,b,2.325,.025,10);
  d(a,2.3875,0,b,2.7875,.025,10);
  d(a,2.3375,.075,b,2.3625,.0875,55);
 }
 fit(s,f,d,'sash',0,bay,'Deli plate glass');
}

function storefront(s,f){
 const d=pen(f.x,floor,f.z+4.5);
 for(const k of [-1,1]){
  windowBay(s,f,d,k<0?-7.05:2.55,k<0?-2.55:7.05,k<0?3:5);
  const x=k<0?-2.25:1.45;
  d(x,0,-.1,x+.8,.2125,.1375,35);
  for(const u of [x,x+.725])d(u,.2125,-.1,u+.075,2.525,.1375,35);
  d(x+.075,.2125,0,x+.725,2.525,.025,10);
  fit(s,f,d,'sash',0,4,'Entry sidelight');
  // Both leaves are hung open at 90 degrees. Even the return on the
  // brass pull stays outside the central 2.5 m route into the shop.
  const door=pen(f.x+k*1.4125,floor,f.z+4.5,k>0?3:1);
  const a=k>0?.125:-1.525,b=k>0?1.525:-.125,handle=k>0?b-.15:a+.15;
  door(a,0,-.0375,b,.225,.0375,35);
  door(a,2.375,-.0375,b,2.45,.0375,35);
  for(const u of [a,b-.075])door(u,.225,-.0375,u+.075,2.375,.0375,35);
  door(a,1,-.0375,b,1.075,.0375,35);
  door(a+.075,.225,-.0125,b-.075,2.375,.0125,10);
  for(const y of [.8125,1.225])door(handle-.025,y,.0125,handle+.025,y+.05,.1375,55);
  door(handle-.025,.8125,.1375,handle+.025,1.275,.1625,55);
  fit(s,f,door,'sash',0,4,'Open glass double door');
 }
 d(-2.25,2.525,-.1,2.25,2.6,.1375,35);
 d(-2.25,2.6,0,2.25,2.85,.025,10);
 d(-1.225,2.6,.025,1.225,2.85,.0625,35);
 letters(d,'SWEET HOLLOW',0,2.6375,.0625,.025,39,3,.0125);
 fit(s,f,d,'sash',0,4,'Entry transom');
 d(-2.25,2.85,-.125,2.25,ceiling,.15,25);
 d.send(s,'wall',f,1,4,{tag:'Entry lintel'});
 // BAGELS · COFFEE · DELI, one removable sign box per lintel.
 for(let i=0;i<3;i++){
  const x=(i-1)*4.8,l=x-2.4,r=x+2.4;
  d(l,2.925,.25,r,4.075,.5,35)[8]=.03;
  for(const y of [2.925,4.0125])d(l,y,.5,r,y+.0625,.5375,55);
  d(l,2.875,.225,r,2.925,.6,35)[8]=.07;
  d(l,2.85,.35,r,2.875,.55,18);
  letters(d,['BAGELS','COFFEE','DELI'][i],x,3.15,.5,.1,52,1,.05);
  if(i===1)for(const u of [-2.4,2.4])d(u-.0875,3.4125,.5,u+.0875,3.5875,.5625,18);
  fit(s,f,d,'trim',1,3+i,'BAGELS · COFFEE · DELI');
 }
}

function walls(s,f){
 const rear=pen(f.x,floor,f.z-4.5,2);
 function brick(d,l,r,bay){
  d(l,0,-.1125,r,.425,.15,26);
  d(l,.425,-.1125,r,.5,.15,28);
  d(l,.5,-.1125,r,ceiling,.15,25);
  d(l,0,-.15,r,.15,-.1125,35);
  d(l,.15,-.15,r,ceiling,-.1125,12);
  d.send(s,'wall',f,0,bay,{tag:'Deli brickwork'});
 }
 for(let i=-1;i<=1;i++)brick(rear,i*4.8-2.25,i*4.8+2.25,1-i);
 for(const k of [-1,1]){
  const d=pen(f.x+k*7.2,floor,f.z,k>0?1:3);
  windowBay(s,f,d,k<0?.15:-4.35,k<0?4.35:-.15,k<0?3:5);
  if(k>0)brick(d,.15,4.35,2);
  else{
   brick(d,-4.35,-2.95,0);brick(d,-1.45,-.15,0);
   d(-2.95,2.4,-.15,-1.45,ceiling,.15,25);
   d(-2.95,2.325,-.15,-1.45,2.4,.15,35);
   d.send(s,'wall',f,0,0,{tag:'Delivery lintel'});
   d(-2.95,0,.15,-2.875,2.325,1.625,35)[8]=.083;
   d(-2.875,.925,1.4375,-2.8125,1.025,1.55,54);
   d.send(s,'wall',f,0,0,{tag:'Open delivery door'});
  }
 }
 storefront(s,f);
}

function bakery(s,f){
 const d=pen(f.x-4.2,floor,f.z+.7);
 // A deep green plinth, reeded oak kick board and vented brass rail.
 d(-1.4,0,-.425,1.4,.125,.425,35)[8]=.055;
 d(-1.45,.125,-.45,1.45,.55,.45,8)[8]=.12;
 for(let j=0;j<25;j++){
  const x=-1.4+j*.1125;
  d(x,.1375,.45,x+.0625,.5125,.475,9);
 }
 d(-1.475,.55,-.475,1.475,.6125,.4875,54)[8]=.07;
 for(const x of [-1.45,-.025,1.4]){
  for(const z of [-.45,.4])d(x,.6125,z,x+.05,1.4,z+.05,55)[8]=.095;
  d(x,.6125,-.4,x+.05,1.4,.4,10);
 }
 for(const x of [-1.4,.025]){
  d(x,.6125,.4125,x+1.375,1.4,.4375,10);
  d(x,.975,-.45,x+1.375,1,.4125,54)[8]=.08;
  d(x,1.35,.325,x+1.375,1.4,.4125,18);
  for(const y of [.6125,1]){
   d(x+.0375,y,-.3,x+1.3375,y+.025,.3375,34);
   d(x+.475,y+.025,.2875,x+.9,y+.1,.325,57);
   d(x+.525,y+.05,.325,x+.85,y+.075,.3375,40);
  }
 }
 d(-1.4875,1.4,-.475,1.4875,1.4625,.4875,35)[8]=.12;
 d(-1.5,1.4625,-.4875,1.5,1.5125,.5,28)[8]=.28;
 // Ring-shaped bagels standing in the upper rack, a second batch lying
 // flat below. Turning the chords into XY leaves each bore open to view.
 const upright=(x,z,y,X,Z,Y,m)=>d(x,y,z,X,Y,Z,m);
 for(let i=0;i<5;i++){
  const x=-1.225+i*.25;
  cylinder(upright,x,.075,1.1375,.1125,.1,i%2?9:63,10,.04375);
  for(const z of [-.1375,.1375])cylinder(d,x,.6375,z,.1125,.0875,i%2?63:9,8,.0375);
 }
 // Iced pastries and fluted paper muffin cups on the other two trays.
 for(let i=0;i<4;i++)for(const z of [-.125,.125]){
  const x=.2375+i*.3125;
  d(x-.0875,.6375,z-.0875,x+.0875,.725,z+.0875,57);
  d(x-.1,.725,z-.1,x+.1,.775,z+.1,8);
  d(x-.0625,.775,z-.0625,x+.0625,.8125,z+.0625,i%2?40:9);
  d(x-.125,1.025,z-.0875,x+.125,1.1,z+.0875,9);
  for(const a of [-.075,0,.075])d(x+a-.0125,1.1,z-.075,x+a+.0125,1.125,z+.075,39);
 }
 const box=fit(s,f,d,'furniture',0,3,'Bagels and pastries • glass deli case');
 box.glazed=true;
}

function checkout(s,f){
 const d=pen(f.x-1.95,floor,f.z+.7);
 d(-.65,0,-.4,.65,.125,.4,40)[8]=.1;
 d(-.7,.125,-.425,.7,.95,.425,35)[8]=.027;
 d(-.75,.95,-.475,.75,1.025,.475,28)[8]=.32;
 for(const y of [.175,.9])d(-.65,y,.425,.65,y+.025,.4375,55);
 // Cash drawer, till display, customer card reader and a receipt.
 d(-.575,1.025,-.35,.125,1.1625,.1375,56)[8]=.07;
 d(-.5,1.05,-.375,.05,1.125,-.35,54);
 d(-.3,1.1625,-.15,-.2,1.3875,-.05,11)[8]=.08;
 d(-.55,1.325,-.05,.05,1.7,.025,56)[8]=.11;
 d(-.525,1.35,-.0625,.025,1.675,-.05,62);
 d(-.4375,1.425,.025,-.0625,1.5625,.05,29);
 price(d,-.25,1.45,.05,.0125,'549');
 d(.3375,1.025,.1375,.5125,1.2125,.3,56)[8]=.15;
 d(.35,1.2125,.15,.5,1.225,.2375,62);
 for(let i=0;i<3;i++)d(.35+i*.05,1.2125,.25,.3875+i*.05,1.225,.2875,[32,23,35][i]);
 d(-.1375,1.025,.225,.075,1.0375,.4125,57);
 for(let i=0;i<3;i++)d(-.1125,1.0375,.25+.05*i,.025,1.05,.2625+.05*i,46);
 fit(s,f,d,'furniture',0,4,'Check-out • register and card reader');
}

function espresso(s,f){
 const d=pen(f.x-4.75,floor,f.z-3.825);
 d(-1.8125,0,-.375,1.8125,.15,.375,40)[8]=.05;
 d(-1.875,.15,-.425,1.875,.9125,.425,8)[8]=.08;
 for(let i=0;i<5;i++){
  const x=-1.8375+.75*i;
  d(x,.1875,.425,x+.675,.85,.4625,35)[8]=.075;
  d(x+.2375,.725,.4625,x+.4375,.775,.5,55)[8]=.09;
 }
 d(-1.925,.9125,-.475,1.925,1,.525,28)[8]=.275;
 // Twin group heads, steam wand and cups tucked into the working gap.
 d(-.6875,1,-.375,.6875,1.0875,.4125,54)[8]=.08;
 d(-.6625,1.0875,-.3625,.6625,1.475,-.1125,32)[8]=.105;
 d(-.7125,1.475,-.3875,.7125,1.725,.325,32)[8]=.085;
 d(-.675,1.5125,.325,.675,1.6875,.35,54);
 d(-.6875,1.725,-.375,.6875,1.7625,.3125,54)[8]=.15;
 for(const x of [-.3,.3]){
  cylinder(d,x,1.3875,.175,.125,.0875,29,8);
  d(x-.0875,1.3375,.125,x+.0875,1.3875,.225,54);
  d(x-.0375,1.4,.2625,x+.0375,1.4625,.5125,56);
  for(let i=-1;i<=1;i++)d(x+i*.125-.0375,1.5625,.35,x+i*.125+.0375,1.6375,.375,i?56:53);
  coffeeCup(d,x,1.0875,.1625,34);
 }
 d(.575,1.175,.2,.6125,1.475,.2375,54);
 d(.575,1.15,.2,.6125,1.175,.3875,54);
 d(-1.3875,1,-.25,-.925,1.075,.2625,29)[8]=.055;
 d(-1.325,1.075,-.225,-.9875,1.45,.1375,54)[8]=.1;
 cylinder(d,-1.15,1.45,-.025,.1875,.275,40,10);
 cylinder(d,-1.15,1.725,-.025,.2125,.0375,29,10);
 for(const x of [1.05,1.475]){
  cylinder(d,x,1,.1375,.125,.375,57,8);
  cylinder(d,x,1.375,.1375,.1375,.025,34,8);
 }
 fit(s,f,d,'furniture',0,0,'Espresso bar • twin group and grinder');
 // The chalkboard is fixed to the wall behind the bar.
 d(-1.85,2.0125,-.525,1.85,3.2375,-.45,40)[8]=.12;
 d(-1.775,2.0875,-.45,1.775,3.1625,-.425,35)[8]=.075;
 for(const [row,y] of [['BACON EGG  5',2.7375],['LOX BAGEL  8',2.2625]])
  letters(d,row,0,y,-.425,.0375,39,2,.0125);
 fit(s,f,d,'trim',0,0,'Breakfast menu');
}

function coolers(s,f){
 const labels=['SODA','JUICE','WATER','TEA','MILK'];
 const colours=[32,31,62,35,34];
 for(let i=0;i<5;i++){
  const x=-1.05+i*1.725,d=pen(f.x+x,floor,f.z-3.875);
  // Open carcass. The glass is in front of the stock with a real air
  // gap, so losing a door exposes bottles to the next round.
  d(-.85,0,-.45,.85,.275,.45,56)[8]=.045;
  d(-.85,.275,-.45,.85,2.15,-.3875,36)[8]=.12;
  for(const u of [-.85,.7875]){
   d(u,.275,-.3875,u+.0625,2.15,.45,56)[8]=.075;
   d(u+.0125,.275,.45,u+.05,2.15,.475,50);
  }
  for(let j=0;j<3;j++)d(-.725,.0625+.0625*j,.45,.725,.0875+.0625*j,.475,36);
  for(let j=0;j<4;j++){
   const y=.275+j*.4625;
   d(-.7875,y,-.3875,.7875,y+.05,.35,54)[8]=.056;
   const colour=colours[(i+(j===0?1:0))%5];
   for(let k=0;k<7;k++){
    const u=(k-3)*.2125,h=y+(i===0||i===3?.3:.35);
    // A few empty facings break up the display without dummy solids.
    if((k+2*j+5*i)%17===4)continue;
    d(u-.0875,y+.05,.075,u+.0875,h,.25,colour)[8]=.3;
    d(u-.0875,y+.125,.25,u+.0875,y+.2125,.2625,i===4?33:57);
    d(u-.05,h,.1125,u+.05,h+.05,.2125,colour)[8]=.25;
    d(u-.05,h+.05,.1125,u+.05,h+.075,.2125,i===4?32:54)[8]=.05;
   }
  }
  d(-.7875,.275,.4,.7875,2.15,.425,10);
  for(const y of [.7875,1.5625])d(.66,y,.425,.7125,y+.05,.5625,54);
  d(.66,.7875,.5625,.7125,1.6125,.6125,54)[8]=.12;
  d(-.85,2.15,-.45,.85,2.575,.475,33)[8]=.027;
  letters(d,labels[i],0,2.1875,.475,.05,50,1,.025);
  const unit=fit(s,f,d,'furniture',0,x<2.4?1:2,labels[i]+' • glass beverage cooler');
  unit.glazed=true;
 }
}

function snacks(s,f,x,index){
 const d=pen(f.x+x,floor,f.z),colours=[32,31,35,33,38,63,62];
 d(-.3875,0,-1.8125,.3875,.1875,1.8125,29)[8]=.009;
 d(-.0375,.1875,-1.8125,.0375,1.625,1.8125,34)[8]=.036;
 for(let j=0;j<3;j++){
  const y=.1875+j*.475;
  d(-.425,y,-1.8125,.425,y+.05,1.8125,54)[8]=.067;
  for(const k of [-1,1]){
   const face=(a,b,c,A,B,C,m)=>d(k>0?a:-A,b,c,k>0?A:-a,B,C,m);
   face(.4125,y+.05,-1.8125,.425,y+.0875,1.8125,32);
   for(let i=0;i<12;i++){
    const z=-1.65+i*.3,m=colours[(Math.floor(i/3)+j*2+index+(k>0?1:0))%7];
    const h=y+.3+((i+j+index)%3)*.0375;
    face(.1125,y+.05,z-.125,.3625,h,z+.125,m)[8]=.038;
    face(.3625,y+.1375,z-.0875,.375,y+.2125,z+.0875,57);
    if(j>0)face(.1625,h,z-.1125,.3125,h+.05,z+.1125,m)[8]=.05;
    if(i%3===1)face(.425,y+.0125,z-.1125,.4375,y+.075,z+.1125,23);
   }
  }
 }
 for(const z of [-1.85,1.8125])d(-.425,0,z,.425,1.625,z+.0375,35)[8]=.07;
 d(-.475,1.625,-1.875,.475,1.6875,1.875,9)[8]=.27;
 d(-.4125,1.225,1.85,.4125,1.6,1.8875,32);
 letters(d,index?'NUTS':'CHIPS',0,1.3375,1.8875,.025,39,1,.0125);
 for(let i=0;i<3;i++){
  const y=.175+i*.3375;
  d(-.3875,y,1.85,.3875,y+.05,2.025,54)[8]=.065;
  for(let j=0;j<4;j++){
   const u=-.35+j*.1875;
   d(u,y+.05,1.8625,u+.1375,y+.2875,2,colours[(j+i+index)%7])[8]=.05;
   d(u,y+.1125,2,u+.1375,y+.175,2.0125,57);
  }
 }
 fit(s,f,d,'furniture',0,5,index?'Snack aisle • nuts':'Snack aisle • chips');
}

function windowSeats(s,f){
 const d=pen(f.x,floor,f.z);
 for(const x of [-6.325,-3.275])d(x,0,3.8375,x+.1,1,4.2625,11)[8]=.083;
 d(-6.625,1,3.7625,-2.875,1.075,4.325,9);
 d(-6.625,1,3.725,-2.875,1.075,3.7625,55)[8]=.08;
 coffeeCup(d,-5.6125,1.075,4.075,32);
 d(-4.075,1.075,3.8125,-3.575,1.1125,4.1625,57);
 d(-4.075,1.1125,4.075,-3.575,1.125,4.1625,33);
 fit(s,f,d,'furniture',0,3,'Window breakfast bar');
 for(const x of [-5.725,-4.75,-3.775]){
  for(const [r,y,h,m] of [[.2375,0,.05,29],[.05,.05,.625,54],[.25,.675,.1125,38]]){
   const shell=(...args)=>{d(...args)[8]=m===38?.55:.15;};
   cylinder(shell,x,y,3.325,r,h,m,10);
  }
  fit(s,f,d,'furniture',0,3,'Counter stool');
 }
 // OPEN hangs from the upper glazing rail, leaving the window clear.
 for(const x of [5.275,6.425])d(x,2.15,4.4125,x+.025,2.325,4.475,11);
 d(5.075,1.5375,4.425,6.65,2.15,4.4875,56)[8]=.026;
 letters(d,'OPEN',5.8625,1.625,4.4875,.0625,52,1,.0125);
 fit(s,f,d,'trim',0,5,'OPEN • neon');
 d(-1.1125,0,3.075,1.1125,.0125,4.3625,35)[8]=.1;
 for(const z of [3.15,4.25])d(-1.0375,.0125,z,1.0375,.025,z+.0375,39);
 fit(s,f,d,'furniture',0,4,'Entry mat');
}

export function cornerStation(s,ox=-54,oz=-22){
 const fuel=s.frame('Hollow Fuel canopy');
 fuel.x=cell(ox)*S;fuel.z=cell(oz)*S;fuel.fitted=true;
 forecourt(s,fuel);canopy(s,fuel);
 const deli=s.frame('Sweet Hollow Bagel Deli');
 deli.x=fuel.x;deli.z=fuel.z-11;deli.fitted=true;
 shopFrame(s,deli);walls(s,deli);
 roofPlant(s,deli,-4.8,0);roofPlant(s,deli,4.8,2);
 bakery(s,deli);checkout(s,deli);espresso(s,deli);
 coolers(s,deli);snacks(s,deli,2.975,0);snacks(s,deli,5.275,1);
 windowSeats(s,deli);
 return fuel;
}
