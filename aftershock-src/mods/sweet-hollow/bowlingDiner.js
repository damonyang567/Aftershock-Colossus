// HOLLOW LANES & DINER. Looking in from the court, +Z runs downlane.
// Heights are measured from the finished foul line, including on a bare site.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,dims,merge} from '../../solid/runs.js';
import {raised} from '../../solid/signmaker.js';
import {mountTitle} from '../../solid/clockwork.js';
import {pitchedRoof} from './pitchedRoof.js';
import {coffeeMaker,coffeeCup,toaster} from './interiorDetails.js';

const floor=.325,west=-4.5,east=15,centre=5.25,front=-5.5,back=18.875;
const grid=[front,2.625,10.75,back],bearing=4.35,deck=5.625,roof=5.8;
const dinerFront=-3.625,dinerBack=11.875,dinerWest=-14.75,join=west-.25;
const signLegs=[7.15,10.85],signBase=10.075,signTop=signBase+.225;
const sides=[-1,1],snap=v=>cell(v)*S;
const overlaps=(a,b)=>a[3]>b[0]&&a[0]<b[3]&&a[4]>b[1]&&a[1]<b[4]&&a[5]>b[2]&&a[2]<b[5];

// Give a joint to the first piece fitted. Keep the offcuts out of the
// weight calculation as well as the drawing. peek() rows are borrowed.
function shop(s,f){
 const parts=[];
 const at=(x=0,z=0,side=0,y=0)=>pen(f.x+x,floor+y,f.z+z,side);
 function fit(d,kind,tag,bay=0,level=0,options={}){
  const blanks=gauges(Array.isArray(d)?d:d.take(),kind),bounds=dims(blanks),cuts=[];
  // The surface shader distinguishes cold cathode, opal and polished
  // metal from bare stock. Carry that finish into every cut fragment.
  for(const a of blanks){
   if(a[6]===52)a[10]=3;
   if(a[6]===18)a[10]=4;
   if(a[6]===55)a[10]=6;
  }
  for(const p of parts)if(overlaps(p.bounds,bounds)){
   for(const a of p.rows)if(overlaps(a,bounds))cuts.push(a);
  }
  const rows=merge(stock(blanks,cuts));
  if(!rows.length)return;
  parts.push({rows,bounds});
  return s.add(kind,rows,f,level,{bay,tag,...options});
 }
 return {s,f,at,fit};
}
function rounded(n,pitch){
 n.stock=true;n.surface=pitch;n.blend=true;
 return n;
}
function spun(d,x,y,z,r,h,m,n=8,gauge=.08){
 cylinder((...args)=>{d(...args)[8]=gauge;},x,y,z,r,h,m,n);
}
function channelLetters(h,d,text,x,y,z,height,tracking,tag){
 const title=raised(d,text,x,y,z,height,tracking);
 const board=h.fit(d,'trim',tag,0,1);
 mountTitle(h.s,board,2,title);
}

function forecourt({s,at}){
 // The rear half of the site is beyond the turf tiles. Infill down to
 // the map bed, leaving the ranch fence, maple and western walk clear.
 const d=at();d(-15.5,-2.2,-6.875,16,-.175,19.625,2);
 d(-.875,-2.2,-14.8,16,-.175,-6.875,2);
 const fill=d.take(),bounds=dims(fill),existing=[];
 for(const n of s.nodes)if(n.kind==='road'&&overlaps(bounds,n.bounds)){
  for(const a of n.peek())if(overlaps(bounds,a))existing.push(a.slice(0,6));
 }
 function pave(runs,tag){
  if(runs.length)s.add('road',merge(runs),null,0,{pinned:true,tag}).paving=true;
 }
 pave(stock(fill,existing),'Hollow Lanes • compacted subgrade');
 d(-.875,-.175,-12.875,16,-.1,-7.6,4);
 d(-.875,-.175,-7.6,16,-.0125,-6.875,21);
 d(-15.5,-.175,-6.875,16,0,-5.75,21);
 d(-15.5,-.175,-5.75,join,0,dinerFront,21);
 d(-15.5,-.175,dinerFront,dinerWest,-.1,dinerBack,4);
 d(-15.5,-.175,dinerBack,join,-.1,19.125,4);
 d(15.25,-.175,-5.75,16,-.1,19.125,4);
 d(-15.5,-.175,19.125,16,-.1,19.625,4);
 for(const x of [-.45,2.8,7.7,10.95,14.2])d(x-.05,-.1,-12.65,x+.05,-.0875,-7.6,22);
 for(const x of [1.175,9.325,12.575]){
  d(x-.95,-.1,-8.45,x+.95,.025,-8.2,5);
  for(const k of sides)d(x+k*.725-.075,.025,-8.45,x+k*.725+.075,.0375,-8.2,23);
 }
 for(let j=0;j<9;j++)d(4.05,-.1,-12.35+j*.55,6.45,-.0875,-12.075+j*.55,22);
 for(const [l,r] of [[-.875,3.875],[6.625,16]])d(l,-.0125,-7.6,r,0,-7.45,23);
 for(let j=-6;j<=6;j++)d(j*2.5,0,-6.875,j*2.5+.025,.0125,-5.975,20);
 // The maple's root ring is just north of the fence at z = -7.
 pave(stock(d.take()),'Hollow Lanes • striped parking lot and crosswalk');
}

// Measure the load at the narrow steel throat inside the stone jacket.
// Each of the three diaphragms has its own edge beams and legs.
function structure(h){
 const {at,fit}=h,d=at();
 for(let i=0;i<3;i++){
  const a=i?grid[i]:front-.25,b=i===2?back+.25:grid[i+1];
  d(join,-.175,a,east+.25,-.125,b,6);
  fit(d,'slab','Lanes • reinforced mat',i);
 }
 for(const [j,z] of grid.entries())for(const x of [west,east]){
  for(const y of [0,bearing-.1])d(x-.225,y,z-.225,x+.225,y+.1,z+.225,11);
  for(const u of [-.1625,.1375])d(x+u,.1,z-.15,x+u+.025,bearing-.1,z+.15,11);
  d(x-.1375,.1,z-.0125,x+.1375,bearing-.1,z+.0125,11);
  // Effective MPa from the fitted roof reactions. The sign loads
  // the east front pier more heavily than its west counterpart.
  const strength=[x===east?19.4:18.4,24.9,24.75,16.45][j]*1e6;
  fit(d,'post','Hollow Lanes • perimeter steel pier',Math.min(j,2),0,{strength});
 }
 for(let i=0;i<3;i++){
  const a=i?grid[i]:front-.25,b=i===2?back+.25:grid[i+1],mid=(grid[i]+grid[i+1])/2;
  for(const x of [west,east]){
   d(x-.225,bearing,a,x+.225,bearing+.15,b,11)[8]=.12;
   d(x-.05,bearing+.15,a,x+.05,deck,b,11)[8]=.06;
   d(x-.225,deck-.125,a,x+.225,deck,b,11)[8]=.12;
  }
  for(const z of [mid-2.025,mid+2.025]){
   for(const y of [bearing,deck-.125])d(west+.225,y,z-.1125,east-.225,y+.125,z+.1125,11)[8]=.16;
   for(const x of [west+.225,east-.4])d(x,bearing+.125,z-.1,x+.175,deck-.125,z+.1,11)[8]=.12;
  }
  d(join,deck,a,east+.25,deck+.0375,b,11)[8]=.06;
  d(join,deck+.0375,a,east+.25,deck+.1375,b,6);
  d(join,deck+.1375,a,east+.25,roof,b,43)[8]=.22;
  // Keep the seams in the deck stock so they break with the sheet.
  for(let k=0;k<13;k++){
   const x=centre+(k-6)*1.5;
   d(x-.025,roof,a,x+.025,roof+.0375,b,36)[8]=.14;
  }
  // The two projecting box girders are part of the front roof plate.
  if(!i)for(const x of signLegs){
   d(x-.2,deck,-8.625,x+.2,roof,a,11)[8]=.145;
   d(x-.0625,deck-.35,-8.625,x+.0625,deck,a,11)[8]=.085;
  }
  if(!i){
   const l=signLegs[0]-.2,r=signLegs[1]+.2;
   d(l,deck-.35,-8.625,r,roof,-8.375,11)[8]=.07;
   d(l-.1,deck-.2625,-8.6875,r+.1,deck,-8.625,32)[8]=.045;
   d(l-.1,deck-.175,-8.7375,r+.1,deck-.0875,-8.6875,52);
  }
  const slab=fit(d,'slab','Hollow Lanes • 19.5 m truss roof bay '+(i+1),i,1);
  slab.girder=.625;
  for(const z of [mid-2.025,mid+2.025]){
   const web=pitchedRoof(h,floor);
   for(let k=0;k<12;k++){
    const x=west+.4+k*1.55;
    const l=[x,z-.05,x+.125,z+.05],r=[x+1.425,z-.05,x+1.55,z+.05];
    web.band(bearing+.125,deck-.125,16,k%2?r:l,k%2?l:r,11,.13);
   }
   web.send('beam',1,i,'Warren truss • diagonal steel web');
   for(const x of [-2.15,1.25,5.25,9.25,12.65]){
    d(x-1.15,bearing-.0875,z-.15,x+1.15,bearing,z+.15,54);
    for(const k of sides)d(x-1.075,bearing-.125,z+k*.075-.025,x+1.075,bearing-.0875,z+k*.075+.025,50);
   }
   fit(d,'fixture','Lanes • paired fluorescent battens',i,1);
  }
  for(const x of [west-.25,east+.125]){
   d(x,roof,a,x+.125,roof+.275,b,36)[8]=.041;
   d(x-.025,roof+.275,a,x+.15,roof+.325,b,54);
   fit(d,'roof','Lanes • folded parapet and coping',i,1);
  }
 }
}

function shell({at,fit}){
 const d=at();
 // High ribbons of daylight on either side of the ball tracks. The
 // west return is solid behind the diner, except for the connecting arch.
 for(const [i,a] of grid.slice(0,3).entries()){
  const b=grid[i+1];
  for(const k of sides){
   const x=k<0?west:east,p=at(x,0,k<0?3:1);
   const u=k<0?a:-b,v=k<0?b:-a;
   const attached=k<0&&i!==2;
   const door=k<0&&i===0;
   // Side pens face out. Their negative depth is the wainscot.
   const wall=(l,r,top)=>{
    p(l,0,-.125,r,.3,.1625,20);
    p(l,.3,-.125,r,top,.1375,25);
    p(l,0,-.175,r,top,-.125,49);
    for(const [y,h,m] of [[0,.1125,29],[.1125,.95,40],[.95,1,55],[1.1,1.2,62],[1.25,1.3,32]])
     p(l,y,-.2,r,h,-.175,m)[8]=.14;
   };
   const l=u+.225,r=v-.225;
   if(door){
    wall(l,.125,bearing);
    p(.125,2.725,-.175,r,bearing,.1375,25);
    p(.025,0,-.225,.125,2.725,.1875,54);
    p(.125,2.65,-.225,r,2.725,.1875,54);
   }else wall(l,r,attached?bearing:3.2);
   fit(p,'wall',door?'Diner • open connecting passage':'Lanes • buff brick and walnut wainscot',i);
   if(!attached){
    for(let j=0;j<=5;j++){
     const z=l+(r-l-.075)*j/5;
     p(z,3.2,-.1,z+.075,bearing,.1,11);
    }
    for(const y of [3.2,bearing-.0875])p(l,y,-.15,r,y+.0875,.175,54);
    p(l,3.2875,-.0125,r,bearing-.0875,.0125,10);
    fit(p,'sash','Lanes • clerestory lights',i);
   }
   p(u,bearing,.05,v,deck,.175,27)[8]=.27;
   p(u,deck-.3125,.175,v,deck-.1875,.2,33)[8]=.13;
   fit(p,'wall','Lanes • fascia return',i,1);
  }
 }
 for(let j=0;j<3;j++){
  const x=west+.225+6.35*j;
  d(x,0,back-.075,x+6.35,bearing,back+.1375,25);
  d(x,0,back-.1375,x+6.35,bearing,back-.075,33)[8]=.037;
  fit(d,'wall','Lanes • rear pinsetter wall',2);
 }
 d(join,bearing,back-.125,east+.25,deck,back+.15,27)[8]=.31;
 d(join,roof,back,east+.25,roof+.3,back+.175,36)[8]=.049;
 fit(d,'wall','Lanes • rear spandrel',2,1);
}

// Lathe the outline into cuttable chords. Both the tenpin racks and the
// rooftop pin use the same neck, two red collars, belly and rolled foot.
const profile=[[0,.079],[.05,.097],[.16,.141],[.27,.159],[.36,.153],[.48,.121],
 [.59,.084],[.64,.075],[.685,.071],[.73,.07],[.775,.073],[.83,.086],
 [.89,.092],[.935,.084],[.973,.062],[1,.027]];
function tenpin(d,x,z,y,height,big){
 for(let i=1;i<profile.length;i++){
  const [a,r]=profile[i-1],[b,R]=profile[i],steps=big?Math.ceil((b-a)*34):1;
  const m=i===8||i===10?32:34;
  for(let j=0;j<steps;j++){
   const t=(j+.5)/steps,u=a+(b-a)*t,w=height*(r+(R-r)*t);
   spun(d,x+(big?1.55*u:0),y+height*(a+(b-a)*j/steps),z-(big?.65*u:0),
    w,height*(b-a)/steps,m,big?Math.ceil(w*17)+4:Math.max(2,Math.round(w*72)),big?.022:.32);
  }
 }
}
function bowlingBall(d,x,y,z,r,m,big){
 const n=big?30:8;
 for(let j=0;j<n;j++){
  const t=(2*j+1)/n-1,w=r*Math.sqrt(1-t*t);
  spun(d,x,y-r+2*r*j/n,z,w,2*r/n,m,big?Math.ceil(14*w)+3:6,big?.021:.87);
 }
}
function rooftop(h){
 const {at,fit}=h,d=at();
 // A rocket on one side can leave the opposite pair as a fulcrum.
 // Each foot bears on its own projecting girder. Leave enough height
 // above a low hit for the pin to tip before the shell fractures.
 for(const x of signLegs)for(const z of [-8.425,-7.375]){
  for(const y of [roof,signBase-.075])d(x-.175,y,z-.175,x+.175,y+.075,z+.175,11);
  d(x-.0875,roof+.075,z-.0875,x+.0875,signBase-.075,z+.0875,11)[8]=.16;
  const strength=z< -8 ? .35 : .27;
  fit(d,'post','Pin sign • roof stanchion',0,1,{strength:strength*1e6});
 }
 d(6.6,signBase,-8.675,11.65,signTop,-7.125,11)[8]=.063;
 d(6.525,signBase+.05,-8.75,11.725,signTop-.05,-8.675,62);
 for(const y of [signBase,signTop-.05])d(6.525,y,-8.8,11.725,y+.05,-8.675,52);
 // Scalloped footlights along the cradle throw alternating warm and
 // cool pools onto the enamel. The zinc housings go with the deck.
 for(let i=0;i<7;i++){
  const x=6.875+.75*i;
  d(x-.1875,signTop,-8.625,x+.1875,signTop+.0625,-8.4375,36)[8]=.07;
  d(x-.15,signTop+.0625,-8.6,x+.15,signTop+.1,-8.4625,i%2?18:50);
 }
 fit(d,'slab','Pin sign • cantilevered steel cradle',0,2);
 tenpin(d,9.9375,-7.8,signTop,5.45,true);
 rounded(fit(d,'fixture','Hollow Lanes • giant double-striped bowling pin',0,2),.1125);
 const x=8.0125,y=signTop+1.2875,z=-7.975;
 // Bore three finger holes into the enamel before adding their inset
 // black liners. The plugs stop short of the surface, even on the rim.
 const holes=at();
 for(const [u,v,r] of [[-.35,.36,.165],[.16,.55,.165],[.19,-.15,.215]]){
  const bore=(l,b,k,L,B,K,m)=>holes(l,k,b,L,K,B,m);
  cylinder(bore,x+u,z-1.45,y+v,r,.725,56,8);
  const liner=(l,b,k,L,B,K,m)=>d(l,k,b,L,K,B,m);
  cylinder(liner,x+u,z-.725,y+v,r,.0625,56,8);
 }
 bowlingBall(d,x,y,z,1.2875,33,true);
 const shell=stock(d.take(),holes.take());
 const ball=fit(shell,'fixture','Hollow Lanes • giant three-hole bowling ball',0,2);
 rounded(ball,.1);
}

function lanes(h){
 const {at,fit}=h,d=at();
 // Deep troughs sit between the maple beds. Every marking replaces
 // the top veneer so damage never reveals a duplicate playing surface.
 const line=1.125,end=18.5;
 d(join,-.125,front-.25,east+.25,0,-1.5,48);
 d(join,-.125,-1.5,-.75,0,end,48);
 d(11.25,-.125,-1.5,east+.25,0,end,48);
 d(join,-.125,end,east+.25,0,back+.25,37);
 fit(d,'slab','Hollow Lanes • carpeted concourse and perimeter footings');
 for(let lane=1;lane<=6;lane++){
  const x=centre+7-2*lane;
  for(const k of sides){
   const edge=x+k*.6625;
   for(const [a,b,y,m] of [[0,.05,-.025,54],[.05,.1,-.0625,11],[.1,.225,-.1,29],[.225,.275,-.0625,11],[.275,.3,-.0125,54],[.3,.3375,.0375,40]]){
    const l=edge+k*a,r=edge+k*b;
    d(Math.min(l,r),-.125,line,Math.max(l,r),y,end,m);
   }
  }
  fit(d,'slab','Lane '+lane+' • recessed twin gutters');
  for(let i=-3;i<=3;i++){
   const u=x+i*.1625,z=5.55-Math.abs(i)*.2375;
   for(let j=0;j<4;j++){
    const w=.05-j*.0125;
    d(u-w,-.0125,z+j*.0625,u+w,0,z+(j+1)*.0625,40);
   }
   for(const v of [-1.15,.35,2.8])d(u-.025,-.0125,v,u+.025,0,v+.05,40);
  }
  d(x-1,-.025,line-.075,x+1,0,line,56);
  for(const k of sides)d(x+k*.65-.0125,-.025,line,x+k*.65+.0125,0,end,8);
  for(let i=0;i<16;i++){
   const u=x-.65+i*1.3/16;
   let a=-1.5;
   for(let j=0;j<5;j++){
    const b=j===4?end:1.725+4.5*j+((lane*7+i*3+j*5)%11)*.15;
    d(u,-.0375,a,u+1.3/16,0,b,(i+lane+2*j)%5===0?63:9);
    a=b;
   }
  }
  d(x-1,-.125,-1.5,x+1,0,line,9);
  d(x-.6625,-.125,line,x+.6625,0,end,8);
  fit(d,'slab','Lane '+lane+' • polished maple, walnut arrows and foul line');
  // Each pin is an independent body, with a clear path to the pit.
  for(let row=0;row<4;row++)for(let k=0;k<=row;k++){
   const u=x+(k-row*.5)*.325,z=17.1875+.2875*row;
   tenpin(d,u,z,0,.425,false);
   rounded(fit(d,'prop','Lane '+lane+' • standing tenpin',2),.025);
  }
  const p=at(x,18.7375,2);
  p(-1,.025,0,1,.25,.2,37);
  p(-1,.25,0,1,1.275,.1,56)[8]=.036;
  p(-1,1.275,0,1,2.675,.45,33)[8]=.019;
  p(-1,1.275,.45,1,1.375,.55,50);
  p(-1,2.5375,.45,1,2.6,.55,52);
  p(-.9875,1.55,.45,-.95,2.3875,.475,62);
  for(const k of sides)for(let j=0;j<3;j++){
   const u=k*(.575+.05*j);
   p(u-.2125,1.85+.1125*j,.45,u+.2125,1.9+.1125*j,.4875,j===1?32:62);
  }
  letters(p,String(lane),0,1.65,.45,.1,18,1,.05);
  fit(p,'wall','Lane '+lane+' • illuminated pinsetter mask',2);
 }
}

// The aluminized reveals and the plate glass both rake out towards
// the street. A mullion is real stock, including the two swept V legs.
function entrance(h){
 const {at,fit}=h,d=at(centre,front,2);
 for(const k of sides){
  const l=k<0?-8.45:1.55,r=k<0?-1.55:8.45;
  d(l,0,-.15,r,.325,.175,51);
  d(l,.325,-.2,r,.425,.2375,28);
  for(let i=0;i<24;i++){
   const y=.425+i*.125,u=.0125+i*.0125;
   for(let j=0;j<=4;j++){
    const x=l+j*(r-l-.075)/4;
    d(x,y,u-.0625,x+.075,y+.125,u+.0875,54);
   }
   d(l,y,u,r,y+.125,u+.0375,i>=19?47:10);
  }
  d(l,2.7375,.1625,r,2.8,.3625,54);
  d(l,3.425,.2,r,3.5,.4625,11);
  fit(d,'sash','Hollow Lanes • raked storefront glazing');
  const fin=pitchedRoof(h,floor);
  const finX=centre+k*5;
  for(const j of sides){
   const x=finX+j*.15,X=finX+j*1.5;
   fin.band(.425,3.5,24,[x-.0875,front-.4375,x+.0875,front-.225],
    [X-.0875,front-.7375,X+.0875,front-.525],62,.32);
  }
  fin.send('trim',0,0,'Hollow Lanes • turquoise V mullion');
  // Random-length split-face stone courses wrap the two exposed legs.
  const x=k*9.15;
  d(x-.7,0,-.25,x+.7,3.5,.325,20);
  for(let j=0;j<16;j++){
   const y=j*.2125;
   let u=x-.7;
   for(let t=0;t<3;t++){
    const w=t===2?x+.7:u+.3+((5*j+3*t)%7)*.05;
    d(u,y,.325,w-.0125,y+.2,.3875+.025*((j+t)%3),[51,28,25,20,28][(j*3+t)%5]);
    u=w;
   }
  }
  d(x-.7625,3.4,-.25,x+.7625,3.5,.5125,28);
  fit(d,'wall','Lanes • coursed fieldstone abutment');
  const door=at(centre+k*1.5,front-.6625,k===1?3:1);
  for(const y of [.025,1,2.525])door(-.6625,y,-.0625,.6625,y+.1,.0625,y===1?62:54);
  for(const v of [-.6625,.5875])door(v,.025,-.0625,v+.075,2.625,.0625,54);
  door(-.5875,.125,-.0125,.5875,2.525,.0125,10);
  door(k*.425-.0375,.8,.0625,k*.425+.0375,1.35,.15,55);
  fit(door,'sash','Lanes • open double door with bronze push rail');
 }
 d(-1.55,2.625,-.125,1.55,2.725,.2375,54);
 d(-1.55,2.725,0,1.55,3.5,.0625,33)[8]=.08;
 letters(d,'WELCOME',0,2.875,.0625,.0625,18,1,.0375);
 fit(d,'sash','Lanes • entry transom');
 d(-1.325,0,-1.3,1.325,.025,-.075,35)[8]=.22;
 for(const x of [-1.275,1.2125])d(x,.025,-1.2625,x+.0625,.0375,-.125,62);
 fit(d,'furniture','Lanes • ribbed entrance mat');

 // Floating wedge canopy, with long porcelain letters in a deep blue
 // raceway. A cast outline is pegged to the very same strokes that cut.
 d(-9.95,3.5,-.2,9.95,3.6875,1.9,62)[8]=.058;
 d(-9.95,3.5,1.9,9.95,3.6875,1.975,54);
 d(-9.95,3.525,1.975,9.95,3.6,2.025,52);
 for(let i=-8;i<=8;i++)d(i*1.125-.1375,3.45,.975,i*1.125+.1375,3.5,1.275,18);
 fit(d,'awning','Hollow Lanes • flying entrance canopy',0,1);
 d(-9.95,3.6875,-.1625,9.95,deck,.3,33)[8]=.025;
 d(-9.95,3.6875,.3,9.95,5.475,.85,35)[8]=.017;
 for(const y of [3.7375,5.3625]){
  d(-9.95,y,.85,9.95,y+.0625,.9625,54);
  d(-9.95,y+.0125,.9625,9.95,y+.05,1,50)[10]=3;
 }
 for(const k of sides){
  const x=k*8.3625;
  for(let j=-8;j<=8;j++){
   const w=.0875+1.1/(1+j*j),y=4.5625+.075*j;
   d(x-w,y,.85,x+w,y+.075,.975,31)[8]=.105;
  }
  // A ruby socket, an opal centre and the four short diagonal rays.
  for(const a of sides)for(const b of sides)for(let j=1;j<=4;j++){
   const u=x+a*j*.1,v=4.6+b*j*.0875;
   d(u-.0625,v-.05,.975,u+.0625,v+.05,1.0125,31);
  }
  const face=(u,z,v,U,Z,V,m)=>d(u,v,z,U,V,Z,m);
  cylinder(face,x,.975,4.6,.2125,.05,32,10);
  cylinder(face,x,1.025,4.6,.1375,.05,18,8);
 }
 fit(d,'trim','Hollow Lanes • starburst fascia',0,1);
 channelLetters(h,d,'HOLLOW LANES',0,3.925,.85,1.25,.17,'HOLLOW LANES • cast channel letters');
 // Boomerang fins rise at the ends. The sloping undersides are
 // independent of the flat roof, not a solid triangular wall.
 for(const k of sides){
  const wing=pitchedRoof(h,floor);
  const x=centre+k*7.55,X=centre+k*10.375;
  for(const [y,Y,u,v,m] of [[5.475,6.6875,-1.2,-.325,62],[5.475,6.6875,-1.2875,-1.2,52]]){
   wing.band(y,Y,24,[x-.3,front+u,x+.3,front+v],[X-.3,front+u-.45,X+.3,front+v-.45],m,.052);
  }
  wing.send('awning',1,0,'Googie • upswept neon wing');
 }
 // A lit diamond seen between the legs of the rooftop advertisement.
 const p=at(9,-8.5125,2),mid=(roof+signBase)*.5;
 // Two enamel rails bind the diamond to the front legs. Leave open
 // sky between the rails so a shot can still reach the rear pair.
 for(const y of [mid-.4625,mid+.2875])for(const k of sides){
  const x=k*(signLegs[1]-9);
  p(Math.min(0,x)-.05,y,-.05,Math.max(0,x)+.05,y+.15,0,54)[8]=.054;
  p(k<0?x:-.05,y+.0375,0,k<0?.05:x,y+.1125,.0375,50)[10]=3;
 }
 for(let i=-10;i<=10;i++){
  const w=1.475-.1375*Math.abs(i),y=mid-.1+i*.125;
  p(-w,y,0,w,y+.125,.1,32)[8]=.061;
  for(const k of sides)p(k*w-.0625,y,.1,k*w+.0625,y+.125,.1375,18);
 }
 letters(p,'BOWL',0,mid-.3375,.1,.0875,39,1,.05);
 fit(p,'trim','Pin sign • illuminated diamond',0,1);
}
// Scoreboards hang from the second truss, with the display face
// looking back at the players. Keep the sightline to the pins open.
function scoring({at,fit}){
 for(let lane=1;lane<=6;lane++){
  const x=centre+7-2*lane,d=at(x,.5875,2);
  for(const u of [-.4875,.4875]){
   d(u-.0375,3.5375,-.05,u+.0375,bearing,.05,11);
   d(u-.075,3.5375,-.075,u+.075,3.6125,.075,54);
  }
  d(-.8125,2.575,-.1875,.8125,3.5375,.1875,56);
  d(-.7375,2.6625,.1875,.7375,3.45,.225,33);
  d(-.6875,2.7,.225,.6875,3.4,.2375,56);
  for(const y of [2.7125,2.9875,3.2375,3.375])d(-.675,y,.2375,.675,y+.0125,.25,62);
  for(let i=0;i<=5;i++){
   const u=-.4125+.1625*i;
   d(u,2.7125,.2375,u+.0125,3.3875,.25,62);
   if(i<5)letters(d,i%3===lane%3?'X':String((7+i+lane)%10),u+.0875,3.0625,.2375,.01875,18,1,.025);
  }
  for(let j=0;j<3;j++)letters(d,String((8+lane+j)%10),-.325+j*.1625,2.8,.2375,.01875,50,1,.025);
  for(const y of [2.8125,3.075])d(-.6375,y,.2375,-.4625,y+.05,.2625,y<3?52:53);
  letters(d,'L'+lane,-.5375,3.2625,.2375,.0125,50,1,.025);
  letters(d,String(102+lane*13),.525,3.0875,.2375,.0125,18,1,.025);
  letters(d,String(68+lane*4),.525,2.8125,.2375,.0125,50,1,.025);
  d(.65,2.6,.1875,.7125,2.625,.2,53);
  fit(d,'fixture','Lane '+lane+' • suspended scoring monitor',0,1);
 }
}

function returns({at,fit}){
 for(const [j,x] of [9.25,5.25,1.25].entries()){
  const d=at(x,.175,2);
  d(-.2375,0,-.875,.2375,.1,.9125,29);
  d(-.175,.1,-.85,.175,.3375,.85,56);
  for(const k of sides){
   const u=.1625*k;
   d(u-.0375,.3375,-.325,u+.0375,.425,.9125,54);
   d(u-.05,.425,-.325,u+.05,.4875,.9125,32);
  }
  d(-.2125,.3375,.8125,.2125,.525,.9125,37);
  for(const [y,w,z] of [[.3375,.275,-.2375],[.475,.2625,-.25],[.6125,.25,-.275],[.75,.2125,-.35],[.8375,.1625,-.45]]){
   d(-w,y,-.9,w,y+(y<.74?.1375:.0875),z,34)[8]=.064;
  }
  d(-.15,.4375,-.2375,.15,.7375,-.2125,56);
  d(-.0875,.7625,-.35,.0875,.8,-.325,62);
  fit(d,'furniture','Lanes • enamel ball return and chrome rack');
  for(let i=0;i<3;i++){
   const v=.025+i*.3125;
   bowlingBall(d,0,.4875,v,.1375,[32,35,33,31,62,56][(2*j+i)%6],false);
   rounded(fit(d,'prop','Lanes • house ball'),.025);
  }
 }
}

// One banquette pattern, with separate plinth, rolled welt, ribs and
// contrasting backrest insert. The diner sets pairs around a table.
function banquette(d,w,m,trim,high){
 const y=high?1.2125:.9625;
 d(-w+.1,0,-.225,w-.1,.1,.2125,29);
 d(-w+.0625,.1,-.25,w-.0625,.35,.225,high?32:33)[8]=.047;
 d(-w,.35,-.3,w,.4,.2875,54);
 d(-w+.025,.4,-.275,w-.025,.5125,.275,m)[8]=.095;
 d(-w+.025,.425,.275,w-.025,.45,.2875,trim);
 d(-w,.4,-.325,w,y,-.225,m)[8]=.1;
 d(-w+.0125,y,-.3,w-.0125,y+.0375,-.1875,trim);
 d(-w+.025,.5125,-.225,w-.025,y-.1,-.175,trim)[8]=.12;
 const n=Math.round(w/.09);
 for(let i=0;i<n;i++){
  const a=-w+.0375+(2*w-.075)*i/n,b=a+(2*w-.075)/n;
  d(a,.525,-.175,b-.0125,y-.125,-.1375,m)[8]=.16;
 }
 for(const k of sides){
  const x=k*(w-.025);
  d(x-.025,.4,-.275,x+.025,.6,.2375,54);
  d(x-.0375,.6,-.275,x+.0375,.65,.2625,m)[8]=.125;
 }
}

function concourse(h){
 const {at,fit}=h;
 for(const [x,w] of [[.45,1.175],[3.0125,.9625],[7.4875,.9625],[10.05,1.175]]){
  const d=at(x,-2.45);
  banquette(d,w,32,39,false);
  fit(d,'furniture','Lanes • pleated red vinyl bench');
 }
 // Twin banks of house shoes point toe first out of open pigeonholes.
 const p=at(-4,-2.6,1);
 p(-1.975,0,-.25,1.975,2.2875,-.1875,40);
 for(let i=0;i<=6;i++){
  const x=-1.975+i*.65;
  p(x,0,-.1875,x+.05,2.25,.25,8);
 }
 for(let j=0;j<=5;j++){
  const y=.15+j*.4125;
  p(-1.975,y,-.1875,1.975,y+.05,.25,9);
  if(j===5)break;
  for(let i=0;i<6;i++){
   if((i+3*j)%7===3)continue;
   for(const k of sides){
    const x=-1.625+i*.65+k*.1125,m=(i+j)%2?32:33;
    p(x-.08125,y+.05,-.1375,x+.08125,y+.0875,.2,39);
    p(x-.075,y+.0875,-.1375,x+.075,y+.225,.05,m)[8]=.027;
    p(x-.075,y+.0875,.05,x+.075,y+.1625,.1875,m)[8]=.035;
    p(x-.05,y+.1625,.05,x+.05,y+.1875,.1,41);
   }
  }
 }
 fit(p,'furniture','Shoe rental • two-tone shoes and oak cubbies');
 p(-1.975,2.2875,-.325,1.975,2.8625,.25,33)[8]=.03;
 letters(p,'SHOE RENTAL',0,2.4,.25,.05,18,1,.0375);
 fit(p,'trim','SHOE RENTAL • light box');
 const q=at(-2.225,-2.6,1);
 q(-1.9125,0,-.325,1.9125,.175,.325,29);
 q(-1.975,.175,-.35,1.975,.9875,.35,35)[8]=.028;
 for(let j=0;j<26;j++){
  const x=-1.9375+.15*j;
  q(x,.1875,.35,x+.05,.9625,.375,62);
 }
 q(-2.05,.9875,-.45,2.05,1.05,.45,54);
 q(-2.025,1.05,-.4375,2.025,1.0875,.4375,9);
 q(-1.325,1.0875,-.2625,-.75,1.275,.2375,56);
 q(-1.25,1.275,-.1,-.825,1.5375,.1375,36);
 q(-1.2,1.4,.1375,-.875,1.5,.15,53);
 for(let i=0;i<4;i++)q(.5+i*.2,1.0875,.05,.6625+i*.2,1.1125,.35,57);
 fit(q,'furniture','Lanes • fluted shoe rental counter and register');
 const door=at(-4.325,1.25,1);
 door(-1.125,2.85,0,1.125,3.4,.0875,32)[8]=.035;
 letters(door,'DINER',0,2.95,.0875,.05,39);
 fit(door,'trim','DINER • connecting door sign');
}

// The CRT is 28 by 23 phosphor cells. Draw runs from the foreground
// back to the glass bed so the sprite silhouettes cut into the scene.
function screen(d,title){
 const pixel=(x,y,w,h,m)=>{
  const a=d((x-14)*.025,1.0625+y*.025,.1375,(x+w-14)*.025,1.0625+(y+h)*.025,.15,m);
  if(m===50)a[10]=3;
 };
 const star=(x,y)=>{pixel(x-1,y,3,1,50);pixel(x,y-1,1,3,50);};
 if(title==='ORBIT'){
  // A tilted ring disappears behind the planet on its far side.
  for(let j=0;j<9;j++){
   pixel(1+2*j,4+j,3,1,18);
   pixel(25-2*j,18-j,2,1,18);
  }
  for(let j=-6;j<=6;j++){
   const w=Math.round(Math.sqrt(42-j*j));
   pixel(14-w,11+j,2*w,1,j===2||j===-3?53:50);
  }
  star(4,18);star(23,4);pixel(9,2,1,1,53);pixel(17,20,1,1,52);
 }else if(title==='RALLY'){
  // A red coupe on a switchback, racing the setting sun.
  pixel(9,4,6,2,50);pixel(7,2,2,2,18);pixel(15,2,2,2,18);
  pixel(7,0,2,1,37);pixel(15,0,2,1,37);
  pixel(6,1,12,3,52);pixel(8,4,8,3,52);
  for(let j=0;j<8;j++){
   const x=14+Math.round(j*j/14),w=12-j;
   for(const k of sides)pixel(x+k*w-1,2*j,2,2,j%2?52:50);
   if(j%2)pixel(x,2*j,1,2,18);
  }
  for(let j=0;j<4;j++)pixel(13+j,16+j*2,10-2*j,1,j<2?52:18);
  for(const x of [0,3,8,24,26])pixel(x,16,2,2+x%4,62);
 }else if(title==='NOVA'){
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   if(i===2&&j===0)continue;
   const x=3+i*8,y=10+j*4,m=[53,50,52][j];
   pixel(x,y,6,1,m);pixel(x+1,y+1,4,1,m);pixel(x+2,y+2,2,1,m);
  }
  pixel(17,1,7,1,53);pixel(19,2,3,1,53);pixel(20,3,1,2,50);
  for(const y of [7,11])pixel(20,y,1,2,18);
  pixel(6,6,1,2,52);
 }else if(title==='DUEL'){
  letters(d,'3',-.1,1.45,.1375,S,53,1,S);
  letters(d,'2',.1,1.45,.1375,S,52,1,S);
  for(let j=0;j<8;j++)pixel(13,3*j,1,1,62);
  pixel(1,4,1,7,53);pixel(26,12,1,7,52);
  pixel(20,12,2,2,18);pixel(18,11,1,1,34);pixel(16,10,1,1,36);
 }else{
  // A breaking wave rolls under a striped late-summer sky.
  for(let j=0;j<7;j++){
   const w=Math.round(Math.sqrt(12-(j-3)**2));
   pixel(7-w,14+j,2*w,1,j<3?52:18);
  }
  for(let j=0;j<14;j++){
   const h=2+Math.round(11*Math.exp(-.085*(j-10)**2));
   pixel(2*j,h,2,1,53);pixel(2*j,0,2,h,j%3?50:62);
  }
  pixel(14,13,7,1,53);pixel(13,11,2,2,53);pixel(14,10,2,1,53);
  star(22,19);pixel(24,15,1,1,18);
 }
}

function arcade({at,fit}){
 for(const [i,title] of ['ORBIT','RALLY','NOVA','DUEL','WAVE'].entries()){
  const d=at(14.2625,-3.9375+i*1.1625,3),m=[62,32,31,35,33][i];
  d(-.475,0,-.475,.475,.1,.4125,37)[8]=.09;
  d(-.4625,.1,-.475,.4625,.85,.3875,56)[8]=.034;
  d(-.4625,.85,-.475,.4625,1.95,.0875,56)[8]=.029;
  d(-.4875,.85,.0875,.4875,.9625,.55,m)[8]=.095;
  for(const k of sides){
   const u=.45*k;
   d(u-.025,.9625,.0875,u+.025,1.85,.2625,m);
   d(u-.025,.175,.3875,u+.025,.85,.425,m);
   d(u-.025,1.6125,.2625,u+.025,1.85,.4375,m);
  }
  d(-.475,1.75,.0875,.475,2.0125,.4625,m)[8]=.09;
  letters(d,title,0,1.8,.4625,.025,18,1,.025);
  for(const y of [1.7625,1.9875])d(-.45,y,.4625,.45,y+.0125,.475,54);
  d(-.4,1.0125,.0875,.4,1.6875,.125,33);
  d(-.3625,1.05,.125,.3625,1.65,.1375,56);
  screen(d,title);
  for(const y of [1.0125,1.65])d(-.4,y,.125,.4,y+.0375,.1875,29)[8]=.095;
  for(const x of [-.4,.3625])d(x,1.05,.125,x+.0375,1.65,.1875,29)[8]=.095;
  d(-.3625,1.05,.1625,.3625,1.65,.175,10);
  d(-.1625,.35,.3875,.1625,.6875,.4125,11)[8]=.12;
  for(const k of sides){
   const u=k*.075;
   d(u-.05,.525,.4125,u+.05,.6375,.425,54);
   d(u-.0375,.5375,.425,u+.0375,.625,.45,52);
   d(u-.0125,.55,.45,u+.0125,.6125,.4625,56);
   d(u-.05,.3875,.4125,u+.05,.4625,.425,56);
   d(u-.05,.3875,.425,u+.05,.4,.45,54);
  }
  d(-.475,.8625,.55,.475,.8875,.5625,54);
  spun(d,-.225,.9625,.3625,.0875,.025,37,6);
  d(-.2375,.9625,.3375,-.2,1.0875,.375,54);
  for(const [y,r,h] of [[1.0875,.0375,.025],[1.1125,.05,.05],[1.1625,.0375,.025]])
   spun(d,-.225,y,.3625,r,h,32,5);
  for(let j=0;j<3;j++)spun(d,.0875+.1125*j,.9625,.3625,.0375,.0375,[52,31,53][j],4);
  fit(d,'furniture','Arcade • '+title+' upright').glazed=true;
 }
}

// The diner has its own expansion joint and bearings. The walk-through
// is in the shared wall, so a falling lane roof need not pull it down.
const noseX=-12.5,noseZ=-1.375,radius=2.25;
const corner=i=>{
 const t=i*Math.PI/36;
 return [snap(noseX-radius*Math.sin(t)),snap(noseZ-radius*Math.cos(t))];
};
function dinerStructure({at,fit,s}){
 const d=at(),pave=at();
 // Use the same arc to trim the checkerboard, grade beam and roof.
 const mask=at();
 for(let j=0;j<18;j++){
  const [,z]=corner(j),[,Z]=corner(j+1),[x]=corner(j+.5);
  mask(dinerWest,-.2,z,x,4,Z,1);
  pave(dinerWest,-.175,z,x,0,Z,21);
 }
 const outside=mask.take();
 s.add('road',merge(pave.take()),null,0,{pinned:true,tag:'Diner • radiused doorstep'}).paving=true;
 const plate=(name,level)=>{
  const shaped=stock(d.take(),outside);
  return fit(shaped,'slab',name,0,level);
 };
 d(dinerWest,-.175,dinerFront,join,-.025,dinerBack,5);
 for(let j=0;j<31;j++)for(let i=0;i<20;i++){
  const x=dinerWest+i*.5,z=dinerFront+j*.5;
  d(x,-.025,z,x+.5,0,z+.5,(i+j)%2?34:56);
 }
 plate('Diner • black and white checkered porcelain floor',0);
 for(const x of [-14.475,-5.025])for(const z of [-.8125,11.5625]){
  for(const y of [0,3.3])d(x-.1875,y,z-.1875,x+.1875,y+.075,z+.1875,11);
  d(x-.1125,.075,z-.1125,x+.1125,3.3,z+.1125,11)[8]=.15;
  fit(d,'post','Diner • steel column',0,0,{strength:(z<0?7.2:4.7)*1e6});
 }
 d(dinerWest,3.375,dinerFront,join,3.4125,dinerBack,41);
 d(dinerWest,3.4125,dinerFront,join,3.5375,dinerBack,6);
 d(dinerWest,3.5375,dinerFront,join,3.6125,dinerBack,36)[8]=.045;
 for(let j=0;j<7;j++){
  const x=-13.65+j*1.25;
  d(x,3.6125,-3.15,x+.0375,3.675,11.6875,54);
 }
 plate('Diner • stainless roof and sound-deadening ceiling',1);
 d(dinerWest,0,11.7,join,3.375,dinerBack,49);
 d(dinerWest,0,dinerBack,join,3.375,dinerBack+.0375,36)[8]=.08;
 for(const z of [[dinerFront,.125],[2.4,11.7]])d(join,0,z[0],join+.025,3.375,z[1],34)[8]=.12;
 d(join,2.65,.125,join+.025,3.375,2.4,34)[8]=.1;
 for(const y of [.1,1.05,2.5,3.25])d(dinerWest,y,dinerBack+.0375,join,y+.05,dinerBack+.075,54);
 fit(d,'wall','Diner • glazed kitchen tile and rear stainless siding');
}

// Folded stainless channels, recessed rubber seals and two tubes of
// red neon return all the way round the glass-block bullnose.
const cornice=[
 [2.55,2.675,.1,54],[2.675,2.775,.225,32],[2.775,2.8375,.2875,52],
 [2.8375,2.9125,.275,54],[2.9125,3.1875,.225,36],[3.1875,3.225,.2625,54],
 [3.225,3.2875,.3,52],[3.2875,3.3625,.2875,32],[3.3625,3.4875,.225,54],
 [3.4875,3.575,.175,36],[3.575,3.65,.0875,54]
];
const skirt=[[0,.1,0,29],[.1,.7375,.025,36],[.7375,.8,.0875,32],[.8,.875,.1125,54]];
function chromeRun(h,d,l,r,count){
 for(const [y,Y,p,m] of skirt)d(l,y,-.1875,r,Y,p,m)[8]=.035;
 for(let i=0;i<6;i++){
  const y=.1375+i*.1;
  // A cool brushed recess under a bright rolled edge.
  const bead=d(l,y,.025,r,y+.05,.075,54);
  bead[8]=.076;bead[10]=6;
  d(l,y+.0375,.075,r,y+.05,.0875,54)[8]=.16;
 }
 for(let j=0;j<=count;j++){
  const a=l+(r-l-.075)*j/count;
  d(a,.875,-.1375,a+.075,2.55,.05,54);
  d(a+.025,.1,.075,a+.05,.7375,.0875,54);
 }
 for(const y of [.875,2.2375,2.5])d(l,y,-.125,r,y+.05,.0375,54);
 d(l,.925,-.05,r,2.2375,-.025,10);
 d(l,2.2875,-.05,r,2.5,-.025,47);
 h.fit(d,'sash','Diner • fluted chrome skirt and picture windows');
}
function corniceRun(h,d,l,r){
 for(const [y,Y,p,m] of cornice)d(l,y,-.175,r,Y,p,m)[8]=m===52?.38:.029;
 for(let j=0;j<3;j++)d(l,2.95+.0875*j,.225,r,2.9875+.0875*j,.2625,54);
 h.fit(d,'trim','Diner • double red neon and rolled chrome cornice',0,1);
}

function bullnose({at,fit}){
 const d=at();
 // Sweep each return in two octants. Sample the shorter axis so the
 // inner and outer edges turn by at most one course at the tangent.
 // The painted bands keep a constant radial depth through the turn.
 function roll(y,Y,inner,outer,m,gauge){
  const r=radius+inner,R=radius+outer,mid=R/Math.SQRT2,n=Math.ceil(mid/.05);
  for(let j=0;j<n;j++){
   const a=snap(mid*j/n),b=snap(mid*(j+1)/n),u=(a+b)*.5;
   const l=Math.max(a,snap(Math.sqrt(Math.max(0,r*r-u*u))));
   const h=snap(Math.sqrt(R*R-u*u));
   for(const q of [d(noseX-b,y,noseZ-h,noseX-a,Y,noseZ-l,m),
    d(noseX-h,y,noseZ-b,noseX-l,Y,noseZ-a,m)]){
    q[8]=gauge;
    if(m===54&&outer===.0875)q[10]=6;
   }
  }
 }
 for(const [y,Y,o,m] of skirt)roll(y,Y,-.1875,o,m,.035);
 for(let i=0;i<6;i++)roll(.1375+i*.1,.1875+i*.1,.025,.0875,54,.076);
 rounded(fit(d,'trim','Diner • spun stainless skirt and rolled beads'),.05);
 for(const [y,Y,o,m] of cornice)roll(y,Y,-.175,o,m,m===52?.38:.029);
 rounded(fit(d,'trim','Diner • neon bullnose return',0,1),.0625);
 // The glass stays in the pane pass. A shot can open just one column
 // of blocks without dropping the rest of the curved window.
 for(let j=0;j<18;j++){
  const [x,z]=corner(j),[X,Z]=corner(j+1),t=(j+.5)*Math.PI/36;
  const u=Math.sin(t),v=Math.cos(t);
  const band=(y,Y,out,m,thick=.15)=>{
   d(X-u*out,y,z-v*out,x+u*thick,Y,Z+v*thick,m)[8]=m===10||m===47?.13:m===52?.4:.045;
  };
  for(let row=0;row<6;row++){
   const y=.875+row*.275;
   band(y,y+.025,.0375,54);
   d(x-.025,y,z-.025,x+.025+u*.15,y+.275,z+.025+v*.15,54);
   band(y+.025,y+.275,0,(j+row)%5===0?47:10);
  }
  band(2.525,2.55,.0625,54);
  fit(d,'sash','Diner • curved glass-block corner');
 }
}

function dinerFacade(h){
 const {at,fit}=h,p=at(-8.5,dinerFront,2),q=at(dinerWest,0,3);
 chromeRun(h,p,-3.75,-1.0125,2);chromeRun(h,p,1.0125,4,2);
 corniceRun(h,p,-3.75,4);
 for(const [l,r] of [[noseZ,2.6],[2.6,5.55],[5.55,8.5],[8.5,dinerBack]])chromeRun(h,q,l,r,2);
 corniceRun(h,q,noseZ,dinerBack);
 bullnose(h);
 for(const x of [-1.0125,.925])p(x,0,-.1875,x+.0875,2.55,.075,54);
 p(-.925,2.375,-.1875,.925,2.55,.075,54);
 p(-1.275,2.4125,.075,1.275,2.55,1.1125,32)[8]=.063;
 p(-1.275,2.425,1.1125,1.275,2.4875,1.1625,52);
 p(-.8125,2.375,.4625,.8125,2.4125,.7375,18);
 fit(p,'trim','Diner • open chrome entry and cherry canopy');
 // The open leaf parks against the jamb. Leave the entire threshold
 // and the passage into the lanes clear for a player in either direction.
 const leaf=at(-9.425,dinerFront-.45,1);
 for(const y of [.05,.925,2.25])leaf(-.45,y,-.05,.45,y+.1,.05,54);
 for(const x of [-.45,.3875])leaf(x,.15,-.05,x+.0625,2.25,.05,54);
 leaf(-.3875,.15,-.0125,.3875,2.25,.0125,10);
 leaf(.275,.775,.05,.325,1.225,.125,32);
 fit(leaf,'sash','Diner • swung plate-glass door');
 // A porcelain sign with a chrome lip, soft corners and speed lines.
 const sign=at(-8.525,dinerFront,2);
 for(const x of [-1.925,1.925])sign(x-.0625,3.6125,-.3375,x+.0625,4.35,-.175,11);
 for(let j=0;j<20;j++){
  const y=3.675+j*.075,w=2.525+Math.sqrt(Math.max(0,.75**2-((j-9.5)*.075)**2));
  sign(-w,y,-.25,w,y+.075,.075,54)[8]=.027;
  sign(-w+.1125,y,.075,w-.1125,y+.075,.1375,32)[8]=.085;
 }
 for(const y of [3.775,5.0125])sign(-2.625,y,.1375,2.625,y+.0625,.2,52);
 for(const k of sides)for(let i=-1;i<=1;i++){
  const x=k*2.575,y=4.4+i*.15;
  sign(x-.35,y,.1375,x+.35,y+.0625,.175,18);
 }
 fit(sign,'trim','Diner • cherry-red roof medallion',0,1);
 channelLetters(h,sign,'DINER',0,3.925,.1375,.95,.225,'DINER • raised ivory letters');
 const side=at(dinerWest,4.75,3);
 side(-3,2.875,.2625,3,3.2,.3,32)[8]=.11;
 letters(side,'COFFEE  +  PIE',0,2.9125,.3,.0375,18,2);
 for(const y of [2.875,3.175])side(-3,y,.3,3,y+.025,.35,54);
 fit(side,'trim','Diner • coffee and pie blade',0,1);
}

function condiments(d,x,y,z){
 // Ketchup and mustard beside a weighted chrome napkin dispenser.
 d(x-.225,y,z-.1,x+.225,y+.025,z+.1,54);
 for(const k of [0,1]){
  const u=x-.1625+.1125*k;
  spun(d,u,y+.025,z,.05,.175,k?31:32,4,.12);
  spun(d,u,y+.2,z,.0375,.0375,34,4);
  d(u-.0125,y+.2375,z-.0125,u+.0125,y+.2875,z+.0125,34);
 }
 d(x+.05,y+.025,z-.075,x+.2,y+.225,z+.075,54)[8]=.047;
 for(const k of sides){
  const u=z+k*.0875;
  d(x+.075,y+.1125,u-.0125,x+.175,y+.1875,u+.0125,57);
 }
}
function pendant({at,fit},x,z,big){
 const d=at(x,z),r=big?.3375:.2125;
 // Keep the thin stem in exact stock. Sampling it with the shade
 // can miss the wire entirely at some positions along the counter.
 d(-.01875,2.55,-.01875,.01875,3.3125,.01875,54)[8]=.09;
 spun(d,0,3.3125,0,.1,.0625,54);
 spun(d,0,2.475,0,.075,.075,55);
 fit(d,'fixture','Diner • pendant stem and brass socket',0,1);
 for(const [y,w,m] of [[2.425,r*.42,32],[2.375,r*.65,32],[2.325,r*.82,32],
  [2.275,r,32],[2.225,r,54],[2.175,r*.86,18]])spun(d,0,y,0,w,.05,m,10);
 rounded(fit(d,'fixture','Diner • opal pendant in spun red shade',0,1),.05);
}
function booths(h){
 const {at,fit}=h,x=-13.2875;
 for(let j=0;j<4;j++){
  const z=1.125+2.95*j;
  for(const k of sides){
   const seat=at(x,z+k*.9,k<0?0:2);
   banquette(seat,1.1125,32,39,true);
   fit(seat,'furniture','Diner • red channel-stitched vinyl booth');
  }
  const d=at(x,z);
  for(const u of [-.675,.675]){
   spun(d,u,0,0,.175,.05,29);
   spun(d,u,.05,0,.0625,.6625,54,6);
  }
  d(-1.05,.7125,-.425,1.05,.7875,.425,54);
  d(-1.025,.7875,-.4,1.025,.8125,.4,34);
  for(const k of sides){
   const a=k*.425;
   d(-1.05,.7375,a-.0125,1.05,.7625,a+.0125,32)[8]=.13;
  }
  fit(d,'furniture','Diner • chrome-edged booth table');
  condiments(d,-.725,.8125,0);
  if(j!==2)coffeeCup(d,.4125,.8125,j%2?.2:-.2,34);
  if(j===1||j===2){
   for(const [y,r,t,m] of [[.8125,.0875,.025,54],[.8375,.0375,.075,54],[.9125,.075,.1,39],[1.0125,.1,.15,39],[1.1625,.1125,.0375,34],[1.2,.075,.05,39]])
    spun(d,-.1375,y,.15,r,t,m,6);
   d(-.1,1.2,.1375,-.075,1.3875,.1625,32);
   spun(d,-.1625,1.25,.15,.025,.0375,32,3);
  }
  if(j===0||j===3){
   spun(d,-.0625,.8125,.0875,.225,.025,34,9);
   for(const [y,r,t,m] of [[.8375,.1375,.05,9],[.8875,.15,.025,35],[.9125,.1375,.05,40],[.9625,.15,.0125,31],[.975,.1375,.05,9],[1.025,.0875,.025,63]])
    spun(d,-.0625,y,.0875,r,t,m,6,.18);
  }
  fit(d,'furniture','Diner • coffee, lunch plates and condiment caddy');
  pendant(h,x,z,true);
 }
}

function lunchCounter(h){
 const {at,fit}=h,d=at(-8.625,4.375,3);
 d(-4.8,0,-.3875,4.8,.15,.3625,29);
 d(-4.85,.15,-.4125,4.85,.925,.3875,36)[8]=.026;
 for(let j=0;j<8;j++){
  const y=.175+.0875*j;
  d(-4.85,y,.3875,4.85,y+.05,.45,54);
 }
 for(let j=-4;j<=4;j++){
  const u=j*1.075;
  d(u-.0375,.15,.45,u+.0375,.925,.4625,54);
  d(u-.025,.175,.45,u+.025,.225,.65,54);
 }
 d(-4.85,.175,.65,4.85,.2375,.7125,54);
 d(-4.95,.925,-.475,4.95,1.0125,.55,54);
 d(-4.95,.95,.55,4.95,.9875,.575,32);
 d(-4.925,1.0125,-.45,4.925,1.05,.525,34);
 for(const k of sides){
  const u=k*4.775;
  d(u-.025,.25,.3875,u+.025,.8125,.475,32);
  d(u-.1375,.8125,.4625,u+.1375,.875,.5,52);
 }
 fit(d,'furniture','Diner • fluted chrome lunch counter and foot rail');
 for(let i=0;i<9;i++){
  const z=.0125+i*1.0875,p=at(-9.8875,z);
  for(const [y,r,h,m] of [[0,.25,.05,29],[.05,.2,.05,54],[.1,.0875,.475,54],
   [.575,.1375,.0875,36],[.6625,.275,.0625,54],[.725,.2875,.1125,32],[.8375,.2625,.025,32]])
   spun(p,0,y,0,r,h,m,10,m===32?.083:.115);
  rounded(fit(p,'furniture','Diner • swivel stool '+(i+1)+' on chrome pedestal'),.04375);
  if(i%2===0)pendant(h,-8.675,z,false);
  if(i%3===0)condiments(d,z-4.375,1.05,-.175);
  if(i===1||i===4||i===8)coffeeCup(d,z-4.375,1.05,.2125,34);
 }
 fit(d,'furniture','Diner • counter service');
 // Framed pie safe with two glass shelves, vents and a pinstriped base.
 const p=at(-8.6375,6.1,3,1.05);
 p(-.6625,0,-.35,.6625,.0875,.35,54);
 p(-.6625,.0875,-.35,.6625,.125,.35,32)[8]=.1;
 for(const k of sides)for(const j of sides){
  const x=k*.6375,z=j*.325;
  p(x-.025,.125,z-.025,x+.025,.8125,z+.025,54);
 }
 p(-.6625,.8125,-.35,.6625,.8875,.35,54);
 p(-.625,.7375,-.2625,.625,.8125,-.1875,18);
 p(-.6125,.125,.3125,.6125,.8125,.3375,10);
 for(const k of sides)p(k*.6375-.0125,.125,-.3,k*.6375+.0125,.8125,.3,10);
 p(-.6125,.4375,-.3125,.6125,.4625,.3125,10);
 for(const u of [-.3,.3])for(const y of [.125,.4625]){
  spun(p,u,y,0,.2375,.025,34);
  spun(p,u,y+.025,0,.2125,.0875,u>0?9:40);
  spun(p,u,y+.1125,0,.2125,.0375,y>.2?39:63);
 }
 fit(p,'furniture','Diner • two-tier glass pie safe').glazed=true;
}

function jukebox({at,fit}){
 const d=at(-5.45,-2.075,3);
 d(-.5875,0,-.4125,.5875,.1375,.425,29);
 d(-.5625,.1375,-.3875,.5625,1.225,.3875,40);
 // A continuous arch of amber diffusers, red celluloid and brass.
 for(let j=0;j<22;j++){
  const y=1.225+j*.025,r=Math.sqrt(.5625**2-((j+.5)*.025)**2);
  d(-r,y,-.3875,r,y+.025,.3875,40);
 }
 for(const k of sides)for(const [u,w,m] of [[.5125,.05,54],[.4375,.075,18],[.4,.0375,32],[.3625,.0375,55]]){
  const a=k*u,b=k*(u+w);
  d(Math.min(a,b),.1375,.3875,Math.max(a,b),1.225,.475,m);
  for(let j=0;j<23;j++){
   const y=(j+.5)*.025,r=Math.sqrt(Math.max(0,(u+w)**2-y*y)),q=Math.sqrt(Math.max(0,u*u-y*y));
   if(r>q)d(k<0?-r:q,1.225+j*.025,.3875,k<0?-q:r,1.25+j*.025,.475,m);
  }
 }
 d(-.3625,.1625,.3875,.3625,.875,.4375,56);
 for(let j=-5;j<=5;j++){
  const u=j*.0625;
  d(u-.0125,.2125,.4375,u+.0125,.825,.4625,55);
 }
 for(let j=0;j<5;j++)d(-.35,.2625+j*.125,.4625,.35,.2875+j*.125,.4875,54);
 d(-.45,.8625,.3875,.45,1.0375,.5625,32)[8]=.065;
 for(let j=0;j<14;j++){
  const u=-.375+j*.055;
  d(u,.9125,.5625,u+.0375,.9875,.5875,j%4===0?31:34);
 }
 d(-.35,1.0375,.3875,.35,1.325,.4375,35);
 for(let j=0;j<4;j++)for(const k of sides){
  const x=k*.1625;
  d(x-.125,1.0625+.0625*j,.4375,x+.125,1.1+.0625*j,.45,j%2?39:62);
 }
 const disc=(x,y,z,X,Y,Z,m)=>d(x,z,y,X,Z,Y,m);
 cylinder(disc,0,.3875,1.4625,.125,.05,29,10);
 cylinder(disc,0,.4375,1.4625,.05,.025,52,6);
 fit(d,'furniture','Diner • illuminated arch jukebox and record selector');
}

// Each appliance is separately cuttable. Draw the charge first so the
// pressure shell cannot displace the reactive material in stock().
function cookline({at,fit},z,fryer){
 const w=fryer?.6625:.8625,d=at(-5.325,z,3);
 // Meter the fuel by the plenum charge. Each appliance has its own
 // exposed header and the fryer has two additional open targets.
 d(.1-w,.2125,-.3625,w-.1,.7,.2625,17)[8]=.055;
 d(.0625-w,1.1,-.425,w-.0625,1.1625,-.3625,17)[8]=.2;
 d(-.0375,.7,-.4,.0375,1.1,-.325,17)[8]=.2;
 for(const k of sides){
  const u=k*(w-.1375);
  d(u-.05,1.075,-.425,u+.05,1.1875,-.3375,55)[8]=.19;
  d(u-.025,1.1,-.3375,u+.025,1.1625,-.275,55);
  d(u-.1,1.1125,-.275,u+.1,1.15,-.2375,32);
 }
 d(-.225,1.0125,-.3625,.225,1.25,-.3375,29)[8]=.08;
 d(-.2125,1.025,-.3375,.2125,1.2375,-.325,23);
 letters(d,'GAS',0,1.0625,-.325,.01875,56,1,S);
 for(const k of sides)for(const j of sides){
  const x=k*(w-.1125),u=j*.3375;
  d(x-.05,0,u-.05,x+.05,.15,u+.05,11);
 }
 d(-w,.15,-.4875,w,.875,.4375,54)[8]=.039;
 d(-w,.875,-.5375,w,1.3,-.425,36)[8]=.044;
 d(-w,.7375,.4375,w,.8875,.5,11)[8]=.069;
 for(let i=0;i<(fryer?2:6);i++){
  const x=(i+.5)*2*w/(fryer?2:6)-w;
  const knob=(l,b,k,r,t,q,m)=>d(l,k,b,r,q,t,m);
  cylinder(knob,x,.5,.8125,.05625,.0625,32,6);
  d(x-.0125,.8125,.5625,x+.0125,.8625,.575,39);
  d(x+.0875,.8125,.5,x+.1125,.8375,.5125,i%3?52:18);
 }
 if(fryer){
  for(const k of sides){
   const x=k*.3125;
   d(x-.275,.875,-.35,x+.275,.925,.3375,17);
   for(const i of sides){
    const u=x+.275*i;
    d(u-.025,.875,-.375,u+.025,1.0125,.3625,54);
    d(x-.25,.925,i*.3125-.025,x+.25,1.0125,i*.3125+.025,54);
   }
   // Wire baskets sit in open wells. Twin shanks turn up to
   // insulated grips so neither basket floats over the controls.
   for(let j=-4;j<=4;j++){
    const u=x+j*.05;
    d(u-.0125,.925,-.2625,u+.0125,.95,.2625,36);
    for(const i of sides)d(u-.0125,.95,i*.2625-.0125,u+.0125,1.0625,i*.2625+.0125,54);
   }
   for(const i of sides){
    d(x-.225,1.0625,i*.2625-.0125,x+.225,1.0875,i*.2625+.0125,54);
    d(x+i*.225-.0125,1.0625,-.2625,x+i*.225+.0125,1.0875,.2625,54);
    d(x+i*.0625-.0125,1.0625,.275,x+i*.0625+.0125,1.0875,.55,54);
   }
   d(x-.075,1.05,.55,x+.075,1.1125,.775,37);
   // One basket is full, the other still draining over the oil.
   if(k>0)for(let i=0;i<7;i++){
    const u=x-.2+i*.0625;
    d(u,.95,-.2+(i%3)*.0375,u+.05,1.0125,.175+(i%2)*.0375,31)[8]=.12;
    d(x-.175,1.0125,u-x,x+.1375+(i%3)*.025,1.05,u-x+.0375,i%2?23:31)[8]=.12;
   }
   d(x-.275,.225,.4375,x+.275,.6875,.475,36)[8]=.054;
   d(x-.175,.5875,.475,x+.175,.625,.5125,54);
  }
 }else{
  d(-w,.875,-.425,w,.9125,.45,29)[8]=.16;
  for(const x of [-.55,0,.55])for(const v of [-.2,.225]){
   spun(d,x,.9125,v,.15,.0375,11,8,.24);
   if(x===0){
    // A blue annulus sits just inside the cast-iron supports. Its
    // dark centre is visible through the gap between the grate bars.
    cylinder((...args)=>{d(...args)[10]=3;},x,.95,v,.1125,.0375,50,8,.0625);
    spun(d,x,.95,v,.0625,.025,56,6);
   }else spun(d,x,.95,v,.1,.025,56,6);
   for(const k of sides){
    d(x-.225,.975,v+k*.0875-.0125,x+.225,1,v+k*.0875+.0125,29);
    d(x+k*.1125-.0125,.9125,v-.1875,x+k*.1125+.0125,1,v+.1875,29);
   }
  }
  for(const k of sides){
   const x=k*.4125;
   d(x-.4,.2125,.4375,x+.4,.7,.475,36)[8]=.08;
   d(x-.3125,.2875,.475,x+.3125,.5375,.5,56);
   for(const y of [.325,.3875])d(x-.25,y,.5,x+.25,y+.0125,.5125,18);
   d(x-.2875,.3125,.5,x+.2875,.5125,.5125,47);
   for(const i of sides)d(x+i*.3-.025,.5875,.475,x+i*.3+.025,.65,.5375,11);
   d(x-.325,.6,.5375,x+.325,.65,.575,54);
  }
 }
 const unit=fit(d,'prop',fryer?'Diner • twin-basket gas fryer':'Diner • six-burner commercial gas range');
 if(!fryer)unit.glazed=true;
}
function kitchen(h){
 const {at,fit}=h;
 cookline(h,4.75,false);cookline(h,6.4,true);
 const d=at(-5.325,5.5,3);
 d(-1.875,1.3,-.575,1.875,2.425,-.5,54)[8]=.036;
 d(-1.875,2.125,-.5,1.875,2.4125,.7875,54)[8]=.025;
 d(-1.775,2.075,-.4125,1.775,2.125,.575,29);
 for(let j=0;j<19;j++){
  const x=-1.75+.1875*j;
  d(x,2.025,-.4,x+.075,2.075,.575,54);
 }
 for(const k of sides){
  const x=k*.875;
  d(x-.65,2.05,.625,x+.65,2.125,.725,50);
 }
 for(let j=0;j<6;j++){
  const w=1.875-j*.2125,l=.7875-j*.1125;
  d(-w,2.4125+j*.0875,-.5,w,2.5+j*.0875,l,36)[8]=.033;
 }
 d(-.5375,2.9375,-.375,.5375,3.375,.1625,54)[8]=.043;
 fit(d,'fixture','Diner • stainless extractor and grease baffles',0,1);
 d(-.6125,3.6125,-.4625,.6125,3.775,.525,54)[8]=.055;
 for(const [y,r,t,m] of [[3.775,.4,.45,36],[4.225,.525,.075,54],[4.3,.3125,.175,29],[4.475,.575,.075,54],[4.55,.475,.075,36],[4.625,.35,.05,54]])
  spun(d,0,y,0,r,t,m,14,.041);
 rounded(fit(d,'prop','Diner • rooftop exhaust fan',0,1),.0625);
 // Stainless drainboard and prep station on the cold side of the line.
 const p=at(-5.325,8.45,3);
 p(-1.325,0,-.4625,1.325,.1375,.3875,29);
 p(-1.375,.1375,-.525,1.375,.675,.4375,36)[8]=.027;
 for(let i=0;i<4;i++){
  const x=-1.0125+i*.675;
  p(x-.325,.175,.4375,x+.325,.65,.4625,54);
  p(x-.15,.55,.4625,x+.15,.5875,.5,11);
 }
 p(-1.375,.675,-.525,.1,.9625,.5,54)[8]=.045;
 p(.1,.675,-.525,1.375,.9625,-.3,54)[8]=.05;
 p(.1,.675,.35,1.375,.9625,.5,54)[8]=.05;
 for(const x of [.1,1.2125])p(x,.675,-.3,x+.1625,.9625,.35,54);
 p(.2625,.675,-.3,1.2125,.725,.35,11);
 p(.6875,.9625,-.45,.7625,1.3375,-.375,54);
 p(.6875,1.3375,-.45,.7625,1.4125,.025,54);
 p(.6875,1.25,-.05,.7625,1.3375,.025,54);
 for(let j=0;j<8;j++)p(-.4375+j*.0625,.9625,-.3,-.4125+j*.0625,.975,.375,36);
 fit(p,'furniture','Diner • deep sink, gooseneck tap and prep station');
 const coffee=at(-5.375,7.3625,3,.9625);
 coffeeMaker(coffee,54);
 fit(coffee,'furniture','Diner • coffee pot on hot plate');
 const toast=at(-5.375,7.825,3,.9625);
 toaster(toast,32);
 fit(toast,'furniture','Diner • double-slot toaster');
 const fridge=at(-5.425,10.575,3);
 fridge(-.7,0,-.5,.7,.15,.45,29);
 fridge(-.7625,.15,-.55,.7625,2.2875,.5,36)[8]=.028;
 for(const k of sides){
  const x=k*.375;
  fridge(x-.3625,.2,.5,x+.3625,2.0125,.5625,54);
  fridge(k*.1-.025,.8,.5625,k*.1+.025,1.45,.65,11);
 }
 for(let j=0;j<5;j++)fridge(-.7,2.05+j*.05,.5,.7,2.075+j*.05,.5375,29);
 fit(fridge,'furniture','Diner • stainless reach-in refrigerator');
 // Red menu headers, brass rails and individual translucent price tiles.
 for(const [z,word,dollars,w] of [[3.025,'BURGERS','4',.5625],[8.4,'SHAKES','2',.9875]]){
  const m=at(-4.7625,z,3);
  m(-w,1.7125,-.0125,w,2.5875,.1,54);
  m(.05-w,1.7625,.1,w-.05,2.5375,.1375,35)[8]=.1;
  m(.05-w,2.175,.1375,w-.05,2.5375,.175,32)[8]=.11;
  letters(m,word,0,w<.6?2.275:2.225,.175,w<.6?.0225:.0375,39,1,.025);
  if(w>.6)for(const k of sides)m(k*.5625-.2125,1.9375,.1375,k*.5625+.2125,1.9625,.1625,55);
  letters(m,dollars,-.25,1.8375,.1375,.0375,18,1,.025);
  m(-.125,1.8375,.1375,-.0875,1.875,.1625,18);
  letters(m,'95',.15,1.8375,.1375,.0375,18,1,.025);
  fit(m,'trim','Diner • '+word+' price board');
 }
 const back=at(-9.775,11.7,2);
 back(-4.75,0,0,4.75,1.1375,.0625,35)[8]=.12;
 for(const y of [.125,1.125,2.8375])back(-4.75,y,.0625,4.75,y+.0625,.125,54);
 back(-2.4,1.5,0,2.4,2.625,.1625,33)[8]=.035;
 for(const y of [1.55,2.5125])back(-2.3,y,.1625,2.3,y+.05,.2,52);
 letters(back,'OPEN 24 HRS',0,1.8625,.1625,.0625,18,1,.05);
 fit(back,'trim','Diner • all-night sign and enamel dado');
 const way=at(-4.75,1.25,3);
 way(-1.1,2.7625,0,1.1,3.3125,.0875,35)[8]=.05;
 letters(way,'LANES',0,2.85,.0875,.05,18,1,.0375);
 fit(way,'trim','Lanes • diner passage marker');
}


// Enamel comets sweep towards the pins on both returns. The stars use
// the same gold and opal glass as the two ends of the street sign.
function laneArt({at,fit}){
 for(const k of sides)for(const i of [1,2]){
  const z=(grid[i]+grid[i+1])/2;
  const d=at(k<0?west+.175:east-.175,z,k<0?1:3);
  for(let j=-8;j<=8;j++){
   const y=2.1625+j*.0875,w=.0875+.925/(1+j*j),x=k*1.275;
   d(x-w,y,0,x+w,y+.0875,.05,31)[8]=.085;
  }
  for(let j=-1;j<=1;j++){
   const y=2.1375+j*.225,x=k*(-1.3375-j*.2);
   d(x-1.625,y,0,x+1.625,y+.1125,.0375,j===0?32:62);
  }
  for(const [u,y,r,m] of [[1.275,2.2,.1625,18],[2.45,1.9125,.2125,62],[2.9375,2.45,.125,32],[-.5125,2.7625,.1375,33]]){
   const disc=(l,b,v,r,t,V,m)=>d(l,v,b,r,V,t,m);
   cylinder(disc,k*u,u===1.275?.05:0,y,r,.0375,m,8);
  }
  fit(d,'trim','Lanes • atomic star and speed stripes',i);
 }
 const d=at(centre,back-.1375,2);
 for(const k of sides){
  for(let j=0;j<4;j++){
   const u=k*(3.4+j*.4125);
   d(u-1.15,3.1125+j*.175,0,u+1.15,3.1875+j*.175,.05,[62,34,32,62][j])[8]=.13;
  }
 }
 letters(d,'STRIKE',0,3.0125,0,.1125,18,1,.0625);
 fit(d,'trim','Pin deck • STRIKE and wing bars',2);
}

// A belt-driven roof unit. The louvres, fan wells, grille bars and
// supply elbow are sheet stock, carried with the central roof bay.
function airHandler({at,fit}){
 const d=at(centre,7.65,0,roof);
 for(const u of [-1.175,1.175])d(u-.0875,0,-.9,u+.0875,.1875,.9,11)[8]=.12;
 d(-1.6,.1875,-.8875,1.6,.275,.8875,11)[8]=.046;
 d(-1.55,.275,-.8375,1.55,1.425,.8375,36)[8]=.019;
 d(-1.6,1.425,-.8875,1.6,1.5,.8875,54)[8]=.076;
 for(const k of sides){
  const x=.75*k;
  spun(d,x,1.5,0,.65,.075,29,16,.045);
  spun(d,x,1.575,0,.1625,.0875,54,8);
  for(let j=-5;j<=5;j++){
   const r=Math.sqrt(.65**2-(j*.1125)**2);
   d(x+j*.1125-.0125,1.575,-r,x+j*.1125+.0125,1.6125,r,54)[8]=.12;
  }
  const z=k*.85;
  d(-1.4,.4,z-.0125,1.4,1.3,z+.0125,56)[8]=.04;
  for(let j=0;j<8;j++){
   const y=.4375+j*.1125;
   d(-1.4,y,z-.0625,1.4,y+.0375,z+.0625,54)[8]=.06;
  }
 }
 d(1.55,.35,-.4,3.0625,1.05,.4,54)[8]=.022;
 d(2.3875,0,-.4,3.0625,.35,.4,36)[8]=.026;
 for(const x of [1.65,2.3375,3])d(x,.325,-.425,x+.0625,1.075,.425,36)[8]=.046;
 fit(d,'prop','Lanes • rooftop air handler and galvanized duct',1,1);
}

export function bowlingDiner(s,ox=26,oz=58){
 const f=s.frame('HOLLOW LANES & DINER');
 f.x=snap(ox);f.z=snap(oz);f.fitted=true;
 const h=shop(s,f);
 forecourt(h);structure(h);shell(h);rooftop(h);lanes(h);entrance(h);
 scoring(h);returns(h);concourse(h);arcade(h);laneArt(h);airHandler(h);
 const diner=s.frame('Hollow Lanes • Retro chrome diner');
 diner.x=f.x;diner.z=f.z;diner.fitted=true;
 const cafe=shop(s,diner);
 dinerStructure(cafe);dinerFacade(cafe);
 booths(cafe);lunchCounter(cafe);jukebox(cafe);kitchen(cafe);
 return f;
}
