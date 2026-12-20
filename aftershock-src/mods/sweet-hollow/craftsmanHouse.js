// Sweet Hollow Court, no. 6. Metres from the lot centre, north is -Z.
// The carriage wing steps back around the existing maple. Its open bay
// and the front stair both meet the curved public walk at grade.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,merge,mass} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {kitchenSet,windowBlinds} from './furnishings.js';

const grade=.15,oak=.6,upper=3.75,ceil=3.5,attic=6.35;
const west=-2.15,east=8.25,north=-4.15,south=6.85;
const toe=-.05,run=.3,rise=.175,count=17,landing=toe+run*count;
const string=-.05,farString=1.85;
const snap=v=>cell(v)*S;

// All profiles in a joint are gauged before the mitres are cut. A piece
// of glass or an inset panel never occupies the cells under its stiles.
function workshop(s,f,X,Z){
 function draw(x=0,y=0,z=0,side=0){return pen(X+x,y,Z+z,side);}
 function fit(d,kind,seat,bay,tag,voids=[],extra={}){
  const runs=merge(stock(gauges(d.take(),kind),voids));
  return s.add(kind,runs,f,seat,{bay,tag,...extra});
 }
 // Cased goods and upholstery are hollow. Keep the full contact envelope
 // and distribute the weight of plywood, springs and padding over it.
 function furnish(d,seat,bay,tag,kg){
  const pieces=merge(stock(gauges(d.take(),'furniture')));
  if(kg){
   let total=0;
   for(const r of pieces)total+=mass(r);
   const fill=Math.min(1,kg/total);
   for(const r of pieces)r[8]=(r[8]??1)*fill;
  }
  return s.add('furniture',pieces,f,seat,{bay,tag});
 }
 return {s,f,X,Z,draw,fit,furnish};
}

function frame({s,f,draw}){
 const d=draw(),axis=[-2.025,2,5,8.125];
 // Align the pier sockets on both levels. Floor bays stop at post axes.
 // The central flight has no plaster, joists or boards over any tread.
 for(let level=0;level<2;level++){
  const y=level?upper:oak,h=level?attic:ceil;
  for(const [i,x] of axis.entries())for(const z of [-4.025,6.725]){
   d(x-.125,y,z-.125,x+.125,h,z+.125,41);
   // The short east return takes less roof load than the two inner
   // bents. Grade the connections for their own tributary spans.
   const strength=level?(i===3?.86:1.06):i===3?1.82:2.12;
   d.send(s,'post',f,level,Math.min(i,2),{tag:'Painted timber bearing',strength:strength*1e6});
  }
 }
 for(let bay=0;bay<3;bay++){
  const a=bay?axis[bay]:west,b=bay===2?east:axis[bay+1];
  d(a,grade,north,b,.475,south,5)[8]=.38;
  d(a,.475,north,b,.5625,south,8);
  d(a,.5625,north,b,oak,south,9);
  d.send(s,'slab',f,0,bay,{tag:'Oak over raised foundation'});
  function deck(l,z,r,Z,tile=false){
   if(l>=r||z>=Z)return;
   d(l,ceil,z,r,ceil+.025,Z,12);
   // Boxed headers close the cut ends. Open the floor to expose the
   // empty cavities and the real lengths of the joists between them.
   for(const v of [z,Z-.1])d(l,ceil+.025,v,r,upper-.05,v+.1,8);
   const n=Math.ceil((r-l-.1)/.75);
   for(let i=0;i<=n;i++){
    const x=l+(r-l-.1)*i/n;
    d(x,ceil+.025,z+.1,x+.1,upper-.05,Z-.1,8);
   }
   d(l,upper-.05,z,r,upper,Z,tile?45:9);
  }
  if(!bay){
   deck(a,north,1.575,string,true);
   deck(1.575,north,b,string);
  }else deck(a,north,b,string);
  deck(a,string,Math.min(toe,b),farString);
  deck(Math.max(a,landing),string,b,farString);
  deck(a,farString,b,south);
  // Exclude the plaster from the joist depth. The long west span has
  // a doubled stair header. The attic ties can fail independently.
  const floor=d.send(s,'slab',f,1,bay,{tag:'Trimmed stairwell and bedroom floor'});
  floor.girder=bay?upper-ceil-.025:.275;
  d(a,attic,north,b,attic+.025,south,12);
  d(a,attic+.025,north,b,6.5,south,8)[8]=.32;
  d.send(s,'slab',f,2,bay,{tag:'Attic tie joists'}).girder=.175;
 }
}

// The porch is a single shed pitch. Its end wall is the third run in
// each course. Keep the course order for cuts through the flashing.
function porchPitch({s,f,draw},a,b,wall,bay){
 const d=draw();
 for(let j=0;j<8;j++){
  const r=north-.425*j,l=r-.425,h=3.375+(7-j)*.0875;
  d(a,h,l,b,h+.125,r,8)[8]=.33;
  d(a,h+.125,l,b,h+.175,r,13)[8]=.62;
  if(j<7)d(wall,3.375,l,wall+.2,h,r,7)[8]=.52;
 }
 d(Math.max(a,west),4.1625,-4.225,Math.min(b,east),4.25,north,24)[8]=.045;
 const part=d.send(s,'roof',f,1,bay,{tag:bay?'Porch east slope':'Porch west slope'});
 part.surface=slateProfile(part,8,3.375,.0875,-1);
 part.surface.verge=40;
}

// Both pitches of a bent share one fitted page. In each 100 mm lift
// the deck occupies the next tile's exact footprint. A ray from above
// therefore hits fired clay first, a ray from the attic hits timber.
// Snap each common station once, including the two half-lifts at the ends.
function gableBay({s,f,X,Z,draw},a,b,ridge,base,n,step,seat,bay,wall){
 const d=draw(),bands=[],reach=n*step,rise=(n-1)*.15;
 const lifts=Math.round(rise/.1),width=reach/(lifts+2);
 const edge=i=>snap(ridge+i*width);
 let cursor=0;
 function band(l,r,span,mat,fill){
  const ring=(h,[z,t])=>[X+l,base+h,Z+z,X+r,Z+t];
  const first=cursor;
  for(let i=0;i<=lifts;i++){
   const [z,t]=span(lifts-i);
   if(z===t)break;
   const y=Math.max(0,i*.1-.05),Y=Math.min(rise,i*.1+.05);
   d(l,base+y,z,r,base+Y,t,mat)[8]=fill;
   cursor++;
  }
  bands.push({first,end:cursor,low:ring(0,span(lifts)),high:ring(rise,span(0))});
 }
 for(const k of [-1,1]){
  const course=i=>k<0?[edge(-i-1),edge(-i)]:[edge(i),edge(i+1)];
  band(a,b,course,8,.44);
  band(a,b,i=>course(i+1),13,.335);
 }
 if(wall!=null)band(wall,wall+.2,i=>[edge(-i),edge(i)],7,.52);
 const y=base+rise;
 d(a,y,edge(-2),b,y+.0875,edge(2),13)[8]=.25;
 d(a,y+.0875,edge(-1),b,y+.175,edge(1),13)[8]=.25;
 bands.push({first:cursor,end:cursor+2,low:[X+a,y,Z+edge(-2),X+b,Z+edge(2)],
  high:[X+a,y+.175,Z+ridge-.1375,X+b,Z+ridge+.1375]});
 const part=d.send(s,'roof',f,seat,bay,{tag:bay?'East gable and tile':'West gable and tile'});
 part.stock=true;
 part.surface=slateProfile(part,{bands});
}

// Round the elbows back under the eaves. The front leader discharges
// onto the porch flashing, the other three onto granite splash blocks.
function rainwater(h,garage,sign,edge,base){
 const side=sign<0?2:0,x=garage?-9.525:8.125;
 const d=h.draw(x,0,edge,side),at=garage?-.4:-.45;
 const stop=!garage&&sign<0?4.25:.325;
 d(-.05,base-.4125,.0375,.05,base-.1625,.1375,24)[8]=.055;
 d(-.05,base-.5125,at-.05,.05,base-.4125,.1375,24)[8]=.055;
 d(-.05,stop,at-.05,.05,base-.5125,at+.05,24)[8]=.055;
 for(const y of [stop+.275,base-.825]){
  d(-.075,y,at-.05,.075,y+.05,at+.0625,55)[8]=.11;
 }
 if(stop<1){
  d(-.05,.225,at-.05,.05,.325,at+.3,24)[8]=.055;
  d(-.175,garage&&sign<0?.175:grade,at,.175,.225,at+.575,20);
 }
 h.fit(d,'trim',garage?0:1,garage?0:2,'Copper leader and strap collars');
}

function gable(h,garage){
 const {draw,fit}=h,d=draw(),seat=garage?1:2;
 const a=garage?-10.1:-2.65,b=garage?west:8.8,mid=garage?-5.9:3.05;
 const ridge=garage?3.85:1.35,base=garage?3.2:6.5,n=garage?7:11,step=garage?.5:.55;
 const top=base+n*.15,last=garage?1:2;
 gableBay(h,a,mid,ridge,base,n,step,seat,0,garage?-9.65:west);
 gableBay(h,mid,b,ridge,base,n,step,seat,last,garage?null:east-.2);
 for(const sign of [-1,1]){
  // A deep, dark fascia casts a continuous shadow above the pale frieze.
  // Each rafter projects past that fascia and carries a copper gutter.
  const edge=ridge+sign*n*step;
  const e=draw(0,base,edge,sign<0?2:0),l=sign<0?-b:a,r=sign<0?-a:b;
  e(l,-.1625,-step+.05,r,0,-.0875,8)[8]=.23;
  e(l,-.3,-step+.05,r,-.1625,-step+.1125,41);
  e(l,-.1625,-.0875,r,0,0,40);
  const tails=Math.floor((r-l)/.675);
  for(let j=0;j<=tails;j++){
   const u=l+.1125+(r-l-.3625)*j/tails;
   e(u,-.3125,-step+.1125,u+.1375,-.1625,.1125,8);
   e(u,-.275,.1125,u+.1375,-.175,.2,9);
  }
  e(l,-.1625,0,r,-.05,.175,24)[8]=.035;
  e(l,-.0875,.175,r,-.0375,.2,55)[8]=.075;
  fit(e,'trim',seat,0,'Rafter tails, fascia and copper eaves');
  rainwater(h,garage,sign,edge,base);
 }
 // The cap meets the two top courses on their common top plane.
 d(a,top+.025,ridge-.1375,b,top+.1125,ridge+.1375,26);
 d(a,top+.1125,ridge-.0625,b,top+.1375,ridge+.0625,24)[8]=.13;
 fit(d,'trim',seat,0,'Copper-seamed ridge');
 // Open louvres in deep painted frames; projecting ridge and purlin ends.
 for(const side of garage?[-1]:[-1,1]){
  const x=garage?-9.65:side<0?west:east;
  const e=draw(x,base,ridge,side<0?3:1),t=garage?.625:.8875;
  e(-.4875,.075,0,.4875,t,.075,41);
  e(-.4,.15,.075,.4,t-.075,.0875,29);
  for(let i=0;i<(garage?4:7);i++){
   const y=.175+i*.0875;
   e(-.4,y,.0875,.4,y+.05,.15,9);
  }
  for(const u of [-1,0,1]){
   const v=u*(garage?1.3:2.55),y=u?(garage?.225:.575):n*.15-.425;
   e(v-.1,y,0,v+.1,y+.175,.55,40);
   e(v-.075,y-.1125,0,v+.075,y,.325,8);
  }
  fit(e,'trim',seat,side<0?0:last,'Attic louvres and purlin ends');
 }
}

// Local +Z faces outside. Widths refer to the rough opening, measured
// between the jambs in the same pen as the window and its interior blind.
function sash(h,d,level,bay,[a,b,low,high,drop,lights=2],front){
 const left=a+.075,right=b-.075,bottom=low+.075,head=high-.075,rail=head-.4;
 d(a-.1,low-.1,0,b+.1,low,.1375,41);
 d(a-.1,high,0,b+.1,high+.0875,.075,41);
 d(a-.15,high+.0875,0,b+.15,high+.125,.1125,9);
 for(const u of [a-.0875,b])d(u,low,0,u+.0875,high,.0625,41);
 d(a,low,-.3375,b,bottom,.05,9);
 d(a,head,-.225,b,high,-.025,41);
 for(const x of [a,right])d(x,bottom,-.225,x+.075,head,-.025,41);
 // Craftsman three-over-one lights. Each upper pane stops at its own
 // muntins, with a wide uninterrupted view through the lower pane.
 for(let j=0;j<lights;j++){
  const w=(right-left+.0875)/lights;
  const x=snap(left+w*j),X=snap(left+w*(j+1))-.0875;
  if(j)d(x-.0875,bottom,-.1625,x,head,-.025,41);
  d(x,rail-.0625,-.15,X,rail,-.0375,41);
  d(x,bottom,-.1125,X,rail-.0625,-.0875,10);
  const inset=snap((X-x)*.24);
  for(const u of [x+inset-.025,X-inset-.0125])d(u,rail,-.1375,u+.0375,head,-.05,41);
  d(x,rail,-.1,X,head,-.075,10);
 }
 h.fit(d,'sash',level,bay,'Recessed three-over-one casements');
 // The close street windows have individual blades and lift cords.
 // Elsewhere use the material's slat-and-tape finish behind the glass.
 if(front)windowBlinds(d,left,bottom,right,head,-.175,1-drop/(head-bottom));
 else{
  const y=head-drop;
  d(left,head-.075,-.25,right,head,-.1625,9);
  const slats=d(left,y,-.2125,right,head-.075,-.1875,46);
  slats[8]=.08;slats[10]=6;
  d(left,y-.0375,-.25,right,y,-.175,41);
  d(right-.0625,y-.15,-.2375,right-.05,head-.075,-.225,39);
  d(right-.075,y-.2,-.25,right-.0375,y-.15,-.2125,55);
 }
 h.fit(d,'trim',level,bay,'Venetian blind and lift cord');
}

function wall(h,side,plane,y,height,a,b,openings,bay,cedar=false){
 const level=y===upper?1:0;
 const d=side%2?h.draw(plane,y,0,side):h.draw(0,y,plane,side);
 for(const [x,X,l,r] of openings)d(x,l,-.35,X,r,.15,1);
 const voids=d.take();
 d(a,0,-.25,b,height,-.2125,12);
 // Cut the common backing just once per opening. Only the projecting
 // lap needs a separate course. A hit on the sage paint now exposes
 // timber after 12–25 mm, with the same stepped silhouette outside.
 const face=cedar?-.05:-.025,m=cedar?9:59;
 d(a,0,-.2125,b,height,face,8)[8]=cedar?.29:.33;
 d(a,0,face,b,height,-S,m);
 const n=cedar&&side!==2?6:Math.round(height/.18);
 for(let i=0;i<n;i+=2)d(a,i*height/n,-S,b,(i+1)*height/n,0,m);
 const inset=side%2?.025:0;
 d(a+inset,0,-.275,b-inset,.1375,-.25,9);
 d(a+inset,height-.1,-.275,b-inset,height,-.25,41);
 h.fit(d,'wall',level,bay,cedar?'Cedar lap siding':'Sage clapboards',voids);
 for(const opening of openings)if(opening[4])sash(h,d,level,bay,opening,side===2&&y!==.3);
}

function elevations(h){
 const face=(side,plane,y,a,b,bay,windows)=>wall(h,side,plane,y,y===oak?2.9:2.6,a,b,windows,bay,y===upper);
 // Facing the Court the pen reads east to west. Keep an open sightline
 // from the steps through the foyer and past the lower newel.
 face(2,north,oak,-1.875,1.9,0,[[-1.75,.85,0,2.5]]);
 face(2,north,oak,-4.875,-2.125,1,[[-4.625,-2.375,.625,2.375,.425]]);
 face(2,north,oak,-8,-5.125,2,[[-7.75,-5.375,.625,2.375,.675]]);
 face(2,north,upper,-1.875,1.9,0,[[-1.1,1.1,1.225,2.275,.875]]);
 face(2,north,upper,-4.875,-2.125,1,[[-4.55,-2.45,.8,2.275,.625]]);
 face(2,north,upper,-8,-5.125,2,[[-7.675,-5.425,.8,2.275,.35]]);
 face(0,south,oak,-1.9,1.875,0,[[-1.475,1.475,.725,2.375,.475,3]]);
 face(0,south,oak,2.125,4.875,1,[[2.25,3.975,0,2.45]]);
 face(0,south,oak,5.125,8,2,[]);
 face(0,south,upper,-1.9,1.875,0,[[-1.425,.5,.825,2.275,.425]]);
 face(0,south,upper,2.125,4.875,1,[[2.45,4.55,.8,2.275,.675]]);
 face(0,south,upper,5.125,8,2,[[5.4,7.45,.8,2.275,.475]]);
 face(3,west,oak,-3.9,6.6,0,[[-3.425,-1.05,.9,2.375,.55],[2.15,4.1,0,2.45]]);
 face(3,west,upper,-3.9,6.6,0,[[.225,1.725,.8375,2.275,.4],[4.45,6.05,.95,2.275,.5]]);
 face(1,east,oak,-6.6,3.9,2,[[-5.825,-3.25,1.075,2.375,.375,3]]);
 face(1,east,upper,-6.6,3.9,2,[[-2.85,-.35,.8,2.275,.5]]);
 const d=h.draw();
 for(const [y,Y,m] of [[.45,oak,28],[ceil,upper,41],[attic,6.5,40]]){
  // The canopy and the garage abut the bare wall at their flashing.
  if(y!==ceil)d(west,y,north-.05,east,Y,north,m);
  d(west,y,south,east,Y,south+.05,m);
  d(east,y,north,east+.05,Y,south,m);
  d(west-.05,y,north,west,Y,.85,m);
 }
 h.fit(d,'trim',1,0,'Water table and painted floor bands');
}

// Random ashlar with staggered joints. Whole stones carry through the pier.
// The slightly recessed faces expose a continuous mortar bed in the joints.
function stone(d,x,z,w,depth,y,rows,seed){
 const colors=[20,51,16,20,28,44,51,20,16];
 for(let j=0;j<rows;j++){
  const h=y+.15*j,split=j%3===1?.625:j%3?.35:.5;
  const cuts=[x,snap(x+w*split),x+w];
  d(x+.025,h,z+.025,x+w-.025,h+.0125,z+depth-.025,5);
  for(let i=0;i<2;i++){
   const k=seed+i*5+7*j,a=cuts[i],b=cuts[i+1];
   d(a+(i?.0125:0),h+.0125,z+(k%3)*.0125,b,h+.15,z+depth-(k%2)*.0125,colors[k%9]);
  }
  d(cuts[1],h+.0125,z+.025,cuts[1]+.0125,h+.15,z+depth-.025,5);
 }
}

function lantern(h,x,z,y,bay){
 const d=h.draw(x,y,z-.05);
 d(-.0875,.1,0,.0875,.3875,.05,29);
 d(-.0625,.3875,-.2125,.0625,.45,.05,29);
 d(-.175,.325,-.3625,.175,.3875,-.0125,24);
 d(-.125,.3875,-.3125,.125,.425,-.0625,55);
 d(-.1375,.05,-.325,.1375,.325,-.05,18)[10]=4;
 for(const a of [-.15,.125])for(const b of [-.3375,-.0625])d(a,.05,b,a+.025,.325,b+.025,29);
 d(-.1375,.2375,-.3375,.1375,.2625,-.325,29);
 d(-.1625,0,-.35,.1625,.05,-.025,29);
 d(-.0375,-.05,-.225,.0375,0,-.15,55);
 h.fit(d,'fixture',0,bay,'Amber mica wall lantern');
}

// The fascia, tails and boxed beam are spliced over each bearing.
// Three timber diaphragms give the solver real end seats and two
// shear joints. The outside bay can roll away from the surviving side.
function porchBay({draw,fit},a,b,bay){
 const d=draw(),left=bay===0,right=bay===2;
 d(left?-2.375:a,3.275,-7.275,right?8.525:b,3.375,north,8)[8]=.35;
 d(left?-2.4:a,3,-6.6875,right?8.55:b,3.275,-6.3875,8);
 d(left?-2.4125:a,3.15,-6.7375,right?8.5625:b,3.2375,-6.6875,9);
 d(a,3.175,-7.55,b,3.375,-7.425,40);
 d(a,3.2375,-7.675,b,3.3375,-7.55,24)[8]=.04;
 for(let j=0;j<=16;j++){
  const x=-2.35+j*.6625;
  if(x<a||x>=b)continue;
  d(x,3.0875,-7.425,x+.15,3.275,-6.7375,8);
  d(x,3.1,-7.6125,x+.15,3.175,-7.425,9);
 }
 if(left||right){
  const x=left?-2.35:8.375;
  d(x,3.0875,-6.3875,x+.075,3.275,north,8);
 }
 const slab=fit(d,'slab',1,bay,'Spliced porch beam and cedar soffit');
 slab.girder=.275;
}

function porchColumn({s,f,X,Z,draw,fit},x,i){
 const z=-6.5375,q=draw(x,oak,z),bay=Math.max(0,i-1);
 // Keep these ten courses in order. The loft runs through the middle
 // of each one, within half a cell of the actual sawn section. A shot
 // breaks the fitted face at its own course and exposes the cut wood.
 for(let j=0;j<10;j++){
  const w=.25-.0125*j,y=1.1625+j*.1125;
  q(-w,y,-w,w,y+.1125,w,41);
 }
 q(-.35,0,-.35,.35,.1,.35,20);
 stone(q,-.325,-.325,.65,.65,.1,6,i*2);
 q(-.3625,1,-.3625,.3625,1.075,.3625,28);
 q(-.325,1.075,-.325,.325,1.1,.325,24)[8]=.06;
 q(-.2875,1.1,-.2875,.2875,1.1625,.2875,40);
 q(-.175,2.2875,-.175,.175,2.3125,.175,40);
 q(-.2125,2.3125,-.2125,.2125,2.35,.2125,9);
 q(-.25,2.35,-.25,.25,2.4,.25,40);
 const pier=q.send(s,'post',f,0,bay,{tag:'Tapered porch column on fieldstone pier',strength:.3e6});
 const ring=(y,w)=>[X+x-w,oak+y,Z+z-w,X+x+w,Z+z+w];
 const shaft={first:0,end:10,low:ring(1.1625,.25625),high:ring(2.2875,.13125)};
 pier.stock=true;
 pier.surface=slateProfile(pier,{bands:[shaft]});

 // Sawn ogee knees. The pegs and the concave edge are solid in the
 // aiming grid too. They travel with the header when its seats fail.
 for(const side of [-1,1]){
  if((side<0&&i===0)||(side>0&&i===3))continue;
  for(const [u,r,drop] of [[.15,.25,.5625],[.25,.3125,.45],[.3125,.375,.325],
    [.375,.45,.2375],[.45,.55,.175],[.55,.675,.1375],[.675,.825,.1]]){
   q(side<0?-r:u,2.4-drop,-.1,side<0?-u:r,2.4,.1,8);
  }
  for(const [u,y] of [[.225,1.95],[.5875,2.325]]){
   q(side*u-.025,y,-.125,side*u+.025,y+.05,-.1,40);
  }
 }
 fit(q,'trim',1,bay,'Pegged oak knee braces',pier.peek());
}

function porch(h){
 const {draw,fit}=h,d=draw(),columns=[-1.725,2.05,5,7.825];
 // Three 150 mm rises off the walk. A broad limestone nose meets a
 // tongue-and-groove porch floor carried by fieldstone foundation walls.
 d(-2.2,grade,-6.9,8.3,.4875,-4.2,20)[8]=.28;
 d(-2.2,.4875,-6.9,8.3,.5625,-4.2,8);
 d(-2.2,.5625,-6.9,8.3,oak,-4.2,9);
 // Set a louvred vent below each pier, under the oak drip edge.
 for(const [l,r] of [[-2.2,-.9375],[1.8375,8.3]]){
  d(l,.45,-6.9375,r,.525,-6.9,40);
  d(l,.525,-6.9625,r,.575,-6.9,9);
  for(const x of columns)if(x>l&&x<r){
   d(x-.2125,.225,-6.9125,x+.2125,.375,-6.9,29);
   for(const y of [.2625,.325])d(x-.2125,y,-6.9375,x+.2125,y+.025,-6.9125,40);
  }
 }
 for(let i=0;i<2;i++){
  const z=-7.65+i*.375,y=.3+.15*i;
  d(-.9,grade,z,1.8,y-.05,z+.375,20);
  d(-.9375,y-.05,z-.025,1.8375,y,z+.375,28);
 }
 fit(d,'slab',0,-1,'Porch deck and limestone steps');
 porchPitch(h,-2.5,3.05,-2.35,0);
 porchPitch(h,3.05,8.65,8.3,2);
 porchBay(h,-2.5,columns[1],0);
 porchBay(h,columns[1],columns[2],1);
 porchBay(h,columns[2],8.65,2);
 for(const [i,x] of columns.entries()){
  const bay=Math.max(0,i-1);
  d(x-.1,oak,-4.45,x+.1,3.275,-4.3,8);
  fit(d,'post',0,bay,'Porch ledger support',[],{strength:i===3?.23e6:.29e6});
  porchColumn(h,x,i);
 }
 // Square balusters on a deep shoe, with a continuous weathered handrail.
 for(let i=1;i<3;i++){
  const a=columns[i]+.325,b=columns[i+1]-.325;
  d(a,.8,-6.6,b,.875,-6.475,8);
  d(a,1.425,-6.625,b,1.5125,-6.45,9);
  const n=Math.floor((b-a)/.175);
  for(let j=0;j<n;j++){
   const x=a+(b-a)*(j+.5)/n;
   d(x-.03125,.875,-6.575,x+.03125,1.425,-6.5,41);
  }
 }
 fit(d,'trim',0,1,'Porch balustrade');
 // Street number in cast bronze on the beam over the walk.
 const number=draw(.45,2.775,-6.6875,2);
 number(-.1625,0,-.075,.1625,.225,.0625,40);
 letters(number,'6',0,.025,.0625,.025,55,1,.025);
 fit(number,'trim',1,0,'Number six');
 // The mat rests entirely on this frame's floor, below the driveway
 // crew's woven lettering. Keep it with the deck if the house falls.
 const mat=draw(0,oak,north);
 mat(-.525,.0125,-1.15,1.425,.025,-.275,46);
 mat(-.6,0,-1.225,1.5,.0125,-.2,40);
 fit(mat,'trim',0,0,'Bound coir mat');
 swing(h);
 flowerBox(h,3.5,1.25,-6.625,1);
}

// Cedar boxes suspended from the rail and garage sill. Keep the flowers
// on the outside so the front walk and porch remain clear.
function flowerBox(h,x,y,z,bay){
 const d=h.draw(x,y,z,2);
 for(const u of [-.7,.6])d(u,0,0,u+.1,.25,.2125,40);
 d(-.975,.075,.125,.975,.275,.4,8)[8]=.18;
 d(-1,.275,.1125,1,.325,.425,9);
 for(let j=0;j<9;j++){
  const u=(j-4)*.2,t=.425+(j*5%4)*.0375;
  d(u-.1,.325,.1625,u+.1,t,.4,j%2?14:42);
  d(u-.075,t,.225,u+.0625,t+.0625,.3625,j%3?39:38)[8]=.14;
  if(j%2)d(u-.0625,.25,.425,u+.025,.375,.5,14);
 }
 // The brackets take shear from the face of the rail or siding.
 h.fit(d,'fixture',0,bay,'Geranium box with trailing ivy');
}

function swing(h){
 const d=h.draw(6.2,oak,-4.9625,2);
 // Bolted overhead blocking and paired drop chains. They terminate on
 // the side bearers of the seat, not on the loose cushions.
 for(const x of [-1,1]){
  d(x-.0875,2.5125,-.55,x+.0875,2.675,.55,8);
  for(const z of [-.3,.3]){
   d(x-.0625,2.4375,z-.0625,x+.0625,2.5125,z+.0625,55);
   d(x-.01875,.3875,z-.01875,x+.01875,2.4375,z+.01875,29)[8]=.35;
  }
  d(x-.0875,.3125,-.4,x+.0875,.3875,.4,40);
  d(x-.0625,.3875,-.4,x+.0625,1.025,-.3375,8);
  d(x-.05,.3875,.1375,x+.05,.7,.225,8);
  d(x-.075,.7,-.2625,x+.075,.775,.2625,9);
 }
 for(let j=0;j<5;j++){
  const z=-.3375+j*.1375;
  d(-.95,.3875,z,.95,.45,z+.125,9);
 }
 for(const y of [.575,.725,.875])d(-.9375,y,-.3875,.9375,y+.125,-.325,9);
 d(-1.0875,1,-.4125,1.0875,1.075,-.3,40);
 for(const x of [-.9,.025])d(x,.45,-.275,x+.875,.5375,.325,39);
 d(.4125,.5375,-.325,.8375,.9,-.15,60);
 h.fit(d,'fixture',1,2,'Suspended slatted cedar porch swing');
}

function garage(h){
 const {s,f,draw,fit,furnish}=h,d=draw();
 for(const [i,x] of [-9.525,-5.9,-2.275].entries())for(const z of [.975,6.725]){
  d(x-.125,.3,z-.125,x+.125,3,z+.125,41);
  d.send(s,'post',f,0,Math.min(i,1),{tag:'Carriage wing bearing',strength:i===2?.4e6:.65e6});
 }
 for(let i=0;i<2;i++){
  const a=i?-5.9:-9.65,b=i?west:-5.9;
  d(a,grade,.85,b,.3,south,5);
  d.send(s,'slab',f,0,i,{tag:'Garage floor'});
  d(a,3,.85,b,3.025,south,12);
  d(a,3.025,.85,b,3.2,south,8)[8]=.32;
  d.send(s,'slab',f,1,i,{tag:'Carriage loft ties'}).girder=.2;
 }
 wall(h,2,.85,.3,2.7,6.025,9.4,[[6.1125,9.3125,0,2.5]],0,true);
 wall(h,2,.85,.3,2.7,2.4,5.775,[[2.975,5.2,1.025,2.325,.45]],1);
 wall(h,3,-9.65,.3,2.7,1.1,6.6,[[3.825,5.925,1.125,2.325,.35]],0);
 wall(h,0,south,.3,2.7,-9.4,-6.025,[],0);
 wall(h,0,south,.3,2.7,-5.775,-2.4,[],1);
 gable(h,true);
 // Return the granite edging around the maple's mulch bed. The clear
 // strip of asphalt lines up with the open bay, even at the inset.
 d(-9.55,grade,-8.35,-9.45,.175,.85,20);
 d(-9.45,grade,-8.35,-6.975,.175,.85,4);
 d(-6.975,grade,-3.25,-6.875,.175,-.825,20);
 for(const [a,b,z] of [[-8.35,-3.25,-3.35],[-.825,.85,-.825]]){
  d(-6.975,grade,z,-6.325,.175,z+.1,20);
  d(-6.325,grade,a,-6.225,.175,b,20);
  d(-6.975,grade,a,-6.325,.175,b,4);
 }
 fit(d,'slab',0,-1,'Drive with granite edges');
 // The raised sectional door has cedar panels and separate strap hinges.
 for(const x of [-9.3125,-6.1875]){
  d(x,.3,.8,x+.075,2.8,1.1,9);
  d(x,2.725,1.1,x+.075,2.8375,4,11);
  d(x,2.8375,3.9,x+.075,3,4,11);
 }
 d(-9.4,2.8,.8,-6.025,2.925,.85,9);
 for(let j=0;j<4;j++){
  const z=1.15+j*.6125;
  d(-9.2375,2.75,z,-6.1875,2.8375,z+.6,41)[8]=.2;
  for(let i=0;i<4;i++){
   const x=-9.1625+i*.75;
   d(x,2.725,z+.075,x+.65,2.75,z+.525,9);
   d(x+.2875,2.8375,z+.55,x+.3625,2.8625,z+.65,11);
  }
 }
 d(-7.8,2.9,1.125,-7.625,3,4.775,54);
 d(-7.95,2.675,4.425,-7.475,2.9,4.975,29);
 d(-7.875,2.65,4.775,-7.55,2.675,4.95,50);
 fit(d,'trim',1,0,'Raised sectional door, rails and opener');
 d(-2.575,.3,2.1,west,.45,4.15,21);
 fit(d,'stair',0,1,'Step to dining room');
 lantern(h,-5.625,.85,2.025,1);
 flowerBox(h,-4.075,.8625,.85,1);
 const bench=draw(-4.65,.3,6.5625,2);
 for(const x of [-1.775,.45,1.675])bench(x,0,.025,x+.1,.85,.6,8);
 bench(-1.875,.85,0,1.875,.9375,.7125,9);
 bench(-1.2,.9375,0,1.75,2.125,.0625,8);
 for(let j=0;j<6;j++){
  const x=-.875+j*.375,y=1.375+.05*(j%3);
  bench(x,y,.0625,x+.0625,1.975,.125,j%2?40:32);
  bench(x-.0875,1.975,.0625,x+.15,2.05,.1375,54);
 }
 bench(.7,0,.05,1.6,.85,.6,33);
 for(let j=0;j<4;j++)bench(.8,.2+j*.175,.6,1.5,.2375+j*.175,.65,54);
 for(const x of [-1.6875,-1.35]){
  cylinder(bench,x,.9375,.35,.1375,.275,36,5);
  cylinder(bench,x,1.2125,.35,.15,.025,x< -1.4?35:41,5);
 }
 furnish(bench,0,1,'Joiner’s bench and tool rack',144);
}

function entrances(h){
 const {draw,fit}=h,d=draw(0,oak,north);
 for(const x of [-.85,-.475,1.275,1.65])d(x,0,-.05,x+.1,2.5,.25,40);
 for(const x of [-.75,1.375]){
  d(x,0,.0375,x+.275,.6,.175,8);
  for(const y of [.6,1.225,1.9125])d(x,y,.0375,x+.275,y+.05,.175,9);
  d(x,.65,.1,x+.275,2.35,.125,10);
  // Prairie glass. The came sits on the street face of the pane,
  // with a fired amber square between the two narrow uprights.
  for(const u of [x+.075,x+.1875])d(u,1.9625,.0875,u+S,2.35,.1,55)[8]=.15;
  for(const y of [2.0875,2.2])d(x,y,.0875,x+.275,y+S,.1,55)[8]=.15;
  d(x+.0875,2.1,.0875,x+.1875,2.2,.1,63);
  d(x+.0375,.075,.0125,x+.2375,.525,.0375,9);
 }
 d(-.85,2.35,-.075,1.75,2.5,.275,40);
 d(-.95,2.5,-.125,1.85,2.5625,0,9);
 // Open, quarter-sawn oak door. The brass lever lies outside the through
 // path even at its furthest projection, leaving 1.45 m clear.
 d(-.375,.0125,.125,-.3,1.6125,1.725,8);
 for(const z of [.2125,.725,1.2375]){
  d(-.3,.1625,z,-.275,1.45,z+.4,9);
  d(-.3,1.6125,z,-.275,2.275,z+.05,40);
 }
 for(const z of [.125,1.625])d(-.375,1.6125,z,-.3,2.3375,z+.1,8);
 d(-.375,2.2375,.225,-.3,2.3375,1.625,8);
 d(-.35,1.6125,.225,-.325,2.2375,1.625,10);
 for(const z of [.65,1.1125])d(-.375,1.6125,z,-.3,2.2375,z+.05,8);
 d(-.275,.875,1.5125,-.2375,1.1375,1.6,29);
 d(-.2375,.975,1.5125,-.175,1.0375,1.6,55);
 d(-.2,.975,1.375,-.1625,1.0375,1.5125,55);
 fit(d,'sash',0,0,'Open oak door with leaded sidelights');
 lantern(h,-1.25,north,1.975,0);
 const back=draw(0,oak,south);
 for(const x of [2.25,3.875])back(x,0,-.25,x+.1,2.45,.05,41);
 back(2.35,2.35,-.25,3.875,2.45,.05,41);
 // The French leaves fold back over the outside faces of the wall.
 for(const x of [1.475,3.975]){
  for(const u of [x,x+.6875])back(u,.025,.15,u+.075,2.35,.225,41);
  for(const y of [.025,.55,1.1375,1.725,2.275])back(x+.075,y,.15,x+.6875,y+.075,.225,41);
  back(x+.075,.1,.175,x+.6875,.55,.2,9);
  back(x+.075,.625,.175,x+.6875,2.275,.2,10);
  for(const y of [.25,2.075]){
   const u=x<2?x+.7125:x-.05;
   back(u,y,.025,u+.1,y+.1,.15,29);
  }
 }
 fit(back,'sash',0,1,'Open French doors to the lawn');
 back(2.1,-.45,.05,4.125,0,.975,28);
 back(2.1,-.45,.975,4.125,-.15,1.35,20);
 back(2.1,-.45,1.35,4.125,-.3,1.725,28);
 fit(back,'stair',0,1,'Back garden steps');
 const link=draw(west,oak,0,3);
 for(const x of [2.15,4])link(x,0,-.3,x+.1,2.45,0,41);
 link(2.25,2.35,-.3,4,2.45,0,41);
 fit(link,'wall',0,0,'Cased garage passage');
}

function hallTree({draw,furnish}){
 // A quarter-sawn oak hall tree occupies the blank wall between the
 // west sash and the garage. Its seat leaves 1.35 m to the first tread.
 const d=draw(-1.875,oak,.45,1);
 for(const x of [-.95,.8625]){
  d(x,0,0,x+.0875,2.1375,.1125,40);
  d(x,0,.1125,x+.0875,.425,.4625,8);
 }
 d(-.8625,.075,.05,.8625,.125,.425,8);
 d(-.8625,.125,.0625,.8625,.3875,.1,40);
 d(-.8625,.3875,.0375,.8625,.4625,.4875,9);
 d(-.875,.4625,0,.875,1.9625,.05,8);
 for(const x of [-.4,.3375])d(x,.4625,.05,x+.0625,1.9625,.1,40);
 d(-.3375,.85,.05,.3375,1.85,.075,55)[8]=.09;
 d(-.3,.8875,.075,.3,1.8125,.0875,47);
 d(-.8625,1.9625,0,.8625,2.075,.15,8);
 d(-1,2.075,-.0125,1,2.1375,.2375,9);
 for(const x of [-.6375,.6375]){
  d(x-.05,1.725,.05,x+.05,1.8375,.0875,55);
  d(x-.025,1.7625,.0875,x+.025,1.8,.1875,55);
  d(x-.0375,1.8,.1625,x+.0375,1.8625,.2125,55);
 }
 // A scarf looped over one hook, unmatched ends and a pair of boots
 // in the open cubby. All belong to the same cuttable piece of joinery.
 d(.5375,.7875,.0875,.725,1.7625,.1375,38);
 d(.5625,1.0625,.1375,.7625,1.7625,.1625,38);
 for(const y of [.85,.9])d(.5375,y,.1375,.725,y+.025,.15,39);
 for(const x of [-.7125,-.4875]){
  d(x,.125,.0875,x+.1625,.35,.2375,40);
  d(x,.125,.2375,x+.1625,.225,.4,40);
  d(x,.35,.0875,x+.1625,.375,.2375,37);
 }
 d(-.7625,.4625,.125,.7625,.525,.45,60);
 furnish(d,0,0,'Mission hall tree, mirror and red scarf',86);
}

function stairs(h){
 const {draw,fit}=h,d=draw(toe,oak,string);
 const width=farString-string;
 // Seventeen oak treads plus the final 175 mm rise onto the landing.
 // The two stair cheeks close a hollow triangular cupboard, leaving the
 // leading edge of every tread clear across the entire walking surface.
 for(let i=0;i<count;i++){
  const x=i*run,y=(i+1)*rise;
  d(x,y-.05,0,x+run,y,width,9);
  d(x,Math.max(0,y-rise-.05),0,x+.05,y-.05,width,41);
  for(const z of [0,width-.075]){
   d(x,0,z,x+run,y-.05,z+.075,8)[8]=.48;
   // Finish 5 fits the long faces to the slope along +X. A thin
   // continuous iron cap is let into square, oak Mission balusters.
   for(let j=0;j<2;j++){
    const a=x+j*run/2,top=y+.8+j*rise/2;
    const cap=d(a,top,z,a+run/2,top+.075+rise/2,z+.075,29);
    cap[8]=.067;cap[10]=5;
    const w=j?.0375:!i||i===count-1?.075:.05;
    d(a,y,z,a+w,top,z+.075,j?9:40);
   }
  }
 }
 d(count*run-.075,0,0,count*run,rise*count-.05,width,8)[8]=.32;
 fit(d,'stair',0,1,'Oak stair with open Mission balustrades');
 // Stiles on every other riser hide the end grain of the closed
 // string. The recessed panels stop short of the tread nosings.
 d(0,0,-.05,count*run,.1125,0,40);
 for(let i=1;i<count;i+=2){
  const a=i*run,y=(i+1)*rise-.0625;
  d(a,.1125,-.05,a+.075,y,0,40);
  d(a+.075,y-.0625,-.05,a+2*run,y,0,9);
  d(a+.1125,.1125,-.025,a+2*run-.0375,y-.0625,0,9);
 }
 fit(d,'trim',0,1,'Panelled oak stair string');
 // Storage below the tall end of the stair opens onto the kitchen aisle.
 const pantry=draw(0,oak,farString);
 for(let i=0;i<4;i++){
  const x=2.45+i*.625,height=1.2625+.35*i;
  pantry(x,.1,0,x+.6,height,.025,9);
  pantry(x+.0625,.175,.025,x+.5375,height-.075,.05,8);
  const pull=x+(i%2?.0875:.475);
  pantry(pull,.8375,.05,pull+.05,.9875,.1,55);
 }
 fit(pantry,'trim',0,1,'Stepped oak pantry fronts');
 const q=draw(0,upper,0);
 // The guard on the south side of the void leaves the entire east
 // landing open. The north side terminates against the bedroom wall.
 for(const z of [string,farString]){
  const x=toe-.1;
  q(x,0,z-.025,x+.1,1.0125,z+.05,40);
 }
 q(toe-.1,.9,string+.05,toe,.9875,farString-.025,9);
 for(let i=1;i<=10;i++){
  const z=string+i*.17;
  q(toe-.075,0,z,toe-.025,.9,z+.05,41);
 }
 for(let i=0;i<=6;i++){
  const x=toe+i*.85;
  q(x,0,farString,x+.0875,.9375,farString+.0875,40);
  if(i<6)for(let j=1;j<=4;j++){
   const u=x+.17*j;
   q(u,0,farString+.025,u+.05,.9,farString+.075,41);
  }
 }
 q(toe,.9,farString,landing+.0875,.9875,farString+.1,9);
 fit(q,'trim',1,1,'Upper gallery guard and return');
}

// Upstairs: primary room and bath to the north. The south gallery
// reaches the guest room and the window desk without crossing the well.
function partitions({draw,fit}){
 function partition(d,a,b,doors,tag,bay){
  let start=a;
  function panel(x,X){
   d(x,0,0,X,2.6,.15,49);
   for(const z of [-.025,.15])d(x,.0125,z,X,.1375,z+.025,9);
  }
  for(const [l,r] of doors){
   panel(start,l-.0875);
   for(const x of [l-.0875,r])d(x,0,-.0375,x+.0875,2.425,.1875,8);
   d(l,2.325,-.0375,r,2.425,.1875,9);
   d(l-.0875,2.425,0,r+.0875,2.6,.15,49);
   start=r+.0875;
  }
  panel(start,b);
  fit(d,'wall',1,bay,tag);
 }
 partition(draw(0,upper,-.25),-1.875,7.975,[[-1.7,-.25],[5.725,7.375]],'Bathroom and primary doorways',1);
 partition(draw(0,upper,3.4),1.075,7.975,[[3,4.6]],'Guest room doorway',1);
 const d=draw(0,upper,0);
 // Fill between the existing base and crown mouldings at the returns.
 for(const x of [-1.9,7.975])d(x,.1375,-.25,x+.025,2.5,-.1,49);
 d(7.975,.1375,3.4,8,2.5,3.55,49);
 d(1.5,.1375,-3.9,1.65,2.5,-3.875,49);
 d(.925,.1375,6.575,1.075,2.5,6.6,49);
 d(1.5,0,-3.875,1.65,2.6,-.275,49);
 d(1.5,.1375,-.275,1.65,2.6,-.25,49);
 d(.925,0,3.4,1.075,2.6,6.575,49);
 fit(d,'wall',1,0,'Bedroom and bathroom returns');
}

// One continuous, recessed mortar bed behind hand-set stone. Alternate
// which face owns each quoin. Each exposed rock bonds directly to the
// core, including the short returns over the two front corners.
function chimneyBase(d){
 const colors=[20,16,20,51,44,20,16,28,51,20,16];
 d(8.3,grade,-2.975,9.4,3.1,-.975,16)[8]=.67;
 let y=grade;
 for(let j=0;j<16;j++){
  const top=y+[.1375,.225,.175,.2][j%4],end=j%2===0;
  const depth=j%3===1?.0625:.05;
  const split=8.3+[.4,.7125,.5125,.625,.4375][j%5];
  for(const z of [-2.975,-.975]){
   const l=z<-2?z-depth:z,r=l+depth,k=z<-2?j:3*j+1;
   d(8.3,y+S,l,split,top,r,colors[k%11]);
   d(split+S,y+S,l,end?9.4:9.4+depth,top,r,colors[(k+4)%11]);
  }
  const a=-2.975-(end?depth:0),b=-.975+(end?depth:0);
  const cuts=j%3?[a,-2.475+.1125*(j%4),-1.525-.075*(j%3),b]:[a,-2.05+.0875*(j%4),b];
  for(let i=1;i<cuts.length;i++)
   d(9.4,y+S,cuts[i-1]+(i>1?S:0),9.4+depth,top,cuts[i],colors[(3*i+7*j)%11]);
  y=top;
 }
}

// Flues corbel away from the wall below the rake. Neither the shaft nor
// the rain cap interrupts a run of tiles at the eaves.
function hearth(h){
 const {draw,fit}=h,d=draw();
 chimneyBase(d);
 for(const [y,Y] of [[grade,.45],[oak,ceil],[upper,5.55]])d(east,y,-2.675,8.3,Y,-1.275,20);
 d(8.275,3.1,-3.075,9.525,3.2375,-.875,28);
 d(8.3,3.2375,-2.725,9.4375,5.55,-1.225,7)[8]=.56;
 for(let j=0;j<4;j++){
  const y=5.55+j*.1625;
  d(8.3+.1375*j,y,-2.725+j*.0625,9.4375,y+.1625,-1.225-j*.0625,51);
 }
 // A hollow stack breaks at its webs. The lined throats end below
 // the rolled rims so the mouths stay dark from the roof and above.
 for(const x of [8.85,9.3125])d(x,6.2,-2.475,x+.125,8.175,-1.475,7);
 for(const z of [-2.475,-2.025,-1.6])d(8.975,6.2,z,9.3125,8.175,z+.125,7);
 d(8.8125,8.175,-2.5125,9.475,8.2625,-1.4375,26);
 d(8.775,8.2625,-2.55,9.5125,8.35,-1.4,28);
 for(const z of [-2.375,-1.9]){
  d(9.025,8.35,z+.05,9.2625,8.3625,z+.275,19);
  for(const [y,Y,e,m] of [[8.35,8.625,0,13],[8.625,8.7,.0375,26]]){
   d(8.975-e,y,z-e,9.025,Y,z+.325+e,m);
   d(9.2625,y,z-e,9.3125+e,Y,z+.325+e,m);
   d(9.025,y,z-e,9.2625,Y,z+.05,m);
   d(9.025,y,z+.275,9.2625,Y,z+.325+e,m);
  }
 }
 fit(d,'wall',0,2,'Corbelled stone chimney and clay pots');
 const e=draw(7.975,oak,-1.975,3);
 e(-1.1,0,0,1.1,.15,.75,20);
 e(-1.05,.15,0,1.05,.2125,.7125,28);
 for(const x of [-.9875,.55])stone(e,x,0,.4375,.4125,.2125,5,x<0?1:5);
 e(-.55,.2125,0,.55,.9625,.05,19);
 for(const x of [-.9875,0])stone(e,x,0,.9875,.4125,.9625,2,x<0?4:1);
 e(-1.05,1.2625,0,1.05,1.3125,.4375,40);
 e(-1.1,1.3125,0,1.1,1.4125,.525,9);
 // Cast grate, ash bed, split logs, and two pegged mantel corbels.
 for(const x of [-.85,.7])e(x,1.025,.4125,x+.15,1.2625,.4875,8);
 e(-.5125,.2125,.05,.5125,.25,.5375,19);
 for(const x of [-.3875,.3125])e(x,.25,.0625,x+.075,.3125,.525,29);
 for(const z of [.1,.3125])e(-.425,.3125,z,.425,.425,z+.15,15);
 e(-.35,.425,.1875,.3875,.55,.3375,8);
 for(const x of [-.45,-.15,.15,.45])e(x-.025,.25,.475,x+.025,.45,.525,29);
 fit(e,'wall',0,2,'Fieldstone hearth, log grate and oak mantel');
 shorePrint(h,draw(8,oak,-1.975,3),0,2,1.55,1.65);
 for(const side of [-1,1]){
  const c=side*1.4625;
  e(c-.3625,0,0,c+.3625,.6,.35,8)[8]=.23;
  for(const x of [c-.3375,c+.0125]){
   e(x,.05,.35,x+.325,.55,.3875,9);
   e(x+.125,.415,.3875,x+.2,.4525,.425,55);
  }
  for(const x of [c-.3625,c+.3])e(x,.6,0,x+.0625,2.325,.325,8);
  for(let i=0;i<5;i++){
   const y=.6+i*.425;
   e(c-.3,y,0,c+.3,y+.05,.325,9);
   if(i<4)books(e,c+(i%2?-.275:-.15),y+.05,.075,5+(i%2),i+side+3);
  }
  e(c-.3875,2.35,0,c+.3875,2.425,.3875,40);
  fit(e,'wall',0,2,'Built-in oak library');
 }
}

function books(d,x,y,z,n,seed){
 const colors=[33,40,38,46,60,9,39,35];
 for(let j=0;j<n;j++){
  const a=x+j*.075,k=(seed+j*3)%8;
  d(a,y,z,a+.075,y+.2125+.025*(k%6),z+.2+(k%2)*.025,colors[k])[8]=.17;
  if(k===1||k===4)d(a,y+.15,z+.2+(k%2)*.025,a+.075,y+.175,z+.2125+(k%2)*.025,55)[8]=.05;
 }
}

// Stained frame, linen mat and a small cut-paper Hollow Bay Sound study.
function shorePrint(h,d,seat,bay,y,w){
 const a=w/2;
 d(-a,y,0,a,y+.825,.0375,40);
 d(-a+.05,y+.05,.0375,a-.05,y+.775,.0625,39);
 d(-a+.1375,y+.125,.0625,a-.1375,y+.7,.075,36);
 d(-a+.1375,y+.125,.075,a-.1375,y+.35,.0875,33);
 d(-a+.1375,y+.35,.075,.1375,y+.425,.0875,60);
 d(-.425,y+.425,.075,-.35,y+.6125,.0875,41);
 d(-.45,y+.6125,.075,-.325,y+.65,.0875,38);
 d(.25,y+.475,.075,.3875,y+.6125,.0875,39);
 h.fit(d,'trim',seat,bay,'Framed Sound lighthouse print');
}

// Field, stripes and bound edges share a single carpet thickness.
function rug(d,w,l){
 let a=w/2,b=l/2;
 for(const [t,m] of [[.075,48],[.0375,39],[.1125,38],[.0375,9],[.075,60]]){
  d(-a,0,-b,a,.0125,-b+t,m);d(-a,0,b-t,a,.0125,b,m);
  d(-a,0,-b+t,-a+t,.0125,b-t,m);d(a-t,0,-b+t,a,.0125,b-t,m);
  a-=t;b-=t;
 }
 d(-a,0,-b,a,.0125,b,48);
}

function living(h){
 const {draw,fit,furnish}=h,sofa=draw(2.075,oak,-1.975,1);
 // The box beams frame the opal lamp and stop short of the stairwell.
 // Seat the joinery on the floor above so it falls with the joists.
 const beams=draw();
 for(const x of [3.125,6.725]){
  beams(x-.0875,3.3,-3.875,x+.0875,ceil,string,8)[8]=.32;
  beams(x-.1125,3.2625,-3.875,x+.1125,3.3,string,40);
 }
 for(const z of [-3.275,-.675]){
  beams(2,3.3375,z-.075,7.975,ceil,z+.075,8)[8]=.32;
  beams(2,3.3,z-.1,7.975,3.3375,z+.1,9);
 }
 fit(beams,'trim',1,1,'Oak and walnut coffered ceiling');
 // Three 550 mm seat bays leave a walking aisle past both arms, even
 // at the projecting window sill and the panelling under the stair.
 for(const x of [-.95,.85])for(const z of [.1,.775])sofa(x,0,z,x+.1,.15,z+.1,40);
 sofa(-1.0375,.15,0,1.0375,.3125,.925,40);
 sofa(-1.0125,.3125,0,1.0125,.85,.15,46);
 for(const x of [-1.0625,.8375]){
  sofa(x,.3125,.1,x+.225,.6625,.9625,46);
  sofa(x-.025,.6625,.0875,x+.25,.75,.975,46);
  sofa(x+.0125,.75,.1125,x+.2125,.7875,.9375,46);
  for(let i=0;i<4;i++)sofa(x+.0875,.35+i*.0875,.9625,x+.125,.3875+i*.0875,.975,55);
 }
 for(const x of [-.55,0,.55]){
  sofa(x-.2625,.3125,.15,x+.2625,.4875,.9625,46);
  sofa(x-.2375,.4875,.1875,x+.2375,.525,.9375,46);
  sofa(x-.25,.4125,.9625,x+.25,.425,.975,40);
  sofa(x-.2625,.525,.15,x+.2625,.9125,.3625,46);
  sofa(x-.2375,.9125,.1125,x+.2375,.95,.3375,46);
  for(const k of [-.125,.125])sofa(x+k-.025,.7,.3625,x+k+.025,.7375,.375,40);
 }
 for(const x of [-.7625,.3875])sofa(x,.525,.375,x+.375,.85,.525,x<0?39:60);
 furnish(sofa,0,1,'Buttoned saddle leather sofa',96);
 const d=draw(4.95,oak,-1.975,1);
 rug(d,3,3.25);
 for(const x of [-.625,.5375])for(const z of [-.3,.2125])d(x,.0125,z,x+.0875,.4125,z+.0875,40);
 d(-.5375,.1375,-.275,.5375,.1875,.275,8);
 d(-.7125,.4125,-.375,.7125,.4875,.375,9);
 d(-.55,.4875,-.25,-.0625,.5375,.125,33);
 d(-.525,.5375,-.225,-.1,.55,.1,57);
 d(-.475,.55,-.15,-.0875,.6,.1625,60);
 cylinder(d,.325,.4875,.125,.0875,.125,34,5);
 cylinder(d,.325,.6125,.125,.0625,.0125,40,4);
 d(.4,.525,.1125,.4625,.6,.1375,34);
 furnish(d,0,1,'Bound Arts and Crafts rug and coffee table',48);
}

function chair(d,x,z,side){
 for(const u of [x-.225,x+.1625]){
  for(const v of [z-.225,z+.1625])d(u,0,v,u+.0625,.4375,v+.0625,40);
  d(u,.4375,z+side*.2-.0375,u+.0625,.9875,z+side*.2+.0375,8);
 }
 d(x-.2375,.4375,z-.2,x+.2375,.5125,z+.2,60);
 for(const u of [-.1,0,.1])d(x+u-.025,.5125,z+side*.2-.025,x+u+.025,.95,z+side*.2+.025,9);
 d(x-.2375,.95,z+side*.2-.05,x+.2375,1.025,z+side*.2+.05,40);
}

function dining(h){
 const {draw,fit,furnish}=h,d=draw(.5,oak,4.9,1);
 // Through-tenoned trestle, breadboard ends and four high splat chairs.
 for(const x of [-.725,.575]){
  d(x-.0625,0,-.425,x+.2125,.1,.425,40);
  d(x,.1,-.2875,x+.15,.675,.2875,8);
  d(x-.1,.675,-.4625,x+.25,.7375,.4625,40);
 }
 d(-.825,.225,-.075,.825,.35,.075,40);
 d(-.9125,.7375,-.525,.9125,.8125,.525,9);
 for(const x of [-1.0375,.9125])d(x,.7375,-.525,x+.125,.8125,.525,8);
 d(-1,.8125,-.1375,1,.825,.1375,60);
 for(const x of [-.5,.5])for(const side of [-1,1]){
  chair(d,x,.8875*side,side);
  cylinder(d,x,.8125,.325*side,.14375,.025,34,6);
  d(x+.1875,.8125,.325*side-.1,x+.2625,.825,.325*side+.1,39);
 }
 d(-.1125,.825,-.1125,.1125,1.0125,.1125,35);
 d(-.075,1.0125,-.075,.075,1.0875,.075,55);
 for(let j=-1;j<=1;j++){
  const x=j*.0875;
  d(x-.0125,1.0875,-.0125,x+.0125,1.2625,.0125,14);
  d(x-.0625,1.2625,-.05,x+.0625,1.3625,.05,j?39:38);
 }
 furnish(d,0,0,'Mission trestle, place settings and slat-back chairs',113);
 // Two bronze chains support a central rail and three mica lanterns.
 const e=draw(.5,ceil,4.9,1);
 for(const x of [-.45,.45]){
  e(x-.1,-.0625,-.1,x+.1,0,.1,29);
  e(x-.025,-.55,-.025,x+.025,-.0625,.025,55);
 }
 e(-.775,-.625,-.075,.775,-.55,.075,40);
 for(const x of [-.575,0,.575]){
  e(x-.125,-.7,-.125,x+.125,-.625,.125,55);
  e(x-.2125,-.75,-.2125,x+.2125,-.7,.2125,29);
  e(x-.1625,-1,-.1625,x+.1625,-.75,.1625,18)[10]=4;
  for(const u of [-.175,.15])for(const v of [-.175,.15])e(x+u,-1,v,x+u+.025,-.75,v+.025,55);
  e(x-.1875,-1.0375,-.1875,x+.1875,-1,.1875,29);
 }
 fit(e,'fixture',1,0,'Three-light bronze pendant chandelier');
}

function kitchen(h){
 const {draw,fit,furnish}=h,d=draw(5.975,oak,6.5625,2);
 // Share the neighbourhood's fitted Shaker kitchen. Feed it a pen so
 // all of the separate furniture islands stay on this floor's frame.
 kitchenSet(d,0,0,0);
 furnish(d,0,2,'Kitchen, sink island, stools and appliances',574);
 const e=draw(0,ceil,0);
 for(const x of [5.825,6.75]){
  e(x-.1,-.0625,3.975,x+.1,0,4.175,55);
  e(x-.0125,-.525,4.0625,x+.0125,-.0625,4.0875,29);
  e(x-.0875,-.5875,3.9875,x+.0875,-.525,4.1625,55);
  e(x-.1375,-.8125,3.9375,x+.1375,-.5875,4.2125,18)[10]=4;
  e(x-.1625,-.85,3.9125,x+.1625,-.8125,4.2375,55);
 }
 fit(e,'fixture',1,2,'Island pendants');
}

function drawers(d,x,w,h,rows){
 d(x+.05,0,.0375,x+w-.05,.1,.4,40);
 d(x,.1,0,x+w,h-.05,.425,8);
 d(x-.025,h-.05,-.0125,x+w+.025,h,.475,9);
 const dy=(h-.15)/rows;
 for(let j=0;j<rows;j++){
  const y=.1+j*dy;
  d(x+.025,y+.0125,.425,x+w-.025,y+dy-.0125,.4625,9);
  d(x+w*.5-.0875,y+dy*.5,.4625,x+w*.5+.0875,y+dy*.5+.0375,.5125,55);
 }
}

function bed(h,d,bay,half,accent){
 // Panelled headboard and exposed frame. Mattress piping, pillows and
 // the turned-back coverlet continue over the two sides at the foot.
 for(const x of [-half,half-.0875]){
  d(x,0,0,x+.0875,1.1875,.1125,40);
  d(x,0,1.975,x+.0875,.25,2.0875,40);
 }
 d(-half+.0875,.225,0,half-.0875,1.125,.0875,8);
 for(let i=-1;i<=1;i++){
  const x=i*(half-.1)*2/3,r=(half-.1)/3-.025;
  d(x-r,.675,.0875,x+r,1.075,.1125,9);
 }
 d(-half-.05,1.125,-.0125,half+.05,1.2,.15,40);
 d(-half,.225,.1125,half,.35,2.15,40);
 d(-half-.025,.35,.1125,half+.025,.4,2.175,9);
 d(-half,.4,.1125,half,.625,2.1375,39);
 d(-half-.0125,.575,.1125,half+.0125,.6,2.15,41);
 for(const x of [-half+.0625,.05]){
  d(x,.625,.1875,x+half-.1125,.75,.625,39);
  d(x+.0375,.75,.225,x+half-.15,.7875,.5875,39);
  d(x+.075,.625,.625,x+.1125,.7375,.6375,accent);
 }
 d(-half-.0375,.625,.7125,half+.0375,.725,2.175,39);
 d(-half,.725,.75,half,.7625,2.1375,39);
 d(-half-.0375,.7625,.7125,half+.0375,.8,.975,46);
 d(-half-.075,.7625,1.575,half+.075,.8125,2.0375,accent);
 for(const z of [1.65,1.9375])d(-half-.075,.8125,z,half+.075,.825,z+.025,39);
 for(const x of [-half-.075,half+.0375])d(x,.35,1.575,x+.0375,.7625,2.0375,accent);
 for(const side of [-1,1]){
  const x=side*(half+.375);
  drawers(d,x-.2375,.475,.5875,2);
  d(x-.125,.5875,.1125,x+.125,.625,.3625,55);
  d(x-.075,.625,.1625,x+.075,.825,.3125,35);
  d(x-.025,.825,.2125,x+.025,1,.2625,55);
  d(x-.15,1,.0875,x+.15,1.225,.3875,18)[10]=4;
  d(x-.175,1.225,.0625,x+.175,1.2625,.4125,40);
 }
 h.furnish(d,1,bay,half>.9?'King bed, quilt and two lamp chests':'Guest bed and bedside lights',176);
}

function bedrooms(h){
 const {draw,furnish}=h;
 bed(h,draw(3.65,upper,-.3,2),1,1,60);
 bed(h,draw(7.9375,upper,5.075,3),2,.7875,33);
 shorePrint(h,draw(3.65,upper,-.25,2),1,1,1.4,1.875);
 shorePrint(h,draw(8,upper,5.075,3),1,2,1.3875,1.45);
 for(const [x,z,side,bay] of [[7.95,-2.275,3,2],[1.125,5.075,1,0]]){
  const d=draw(x,upper,z,side);
  drawers(d,-.75,.75,.9125,3);drawers(d,0,.75,.9125,3);
  d(-.625,.9125,0,.625,2,.0625,40);
  d(-.5625,.975,.0625,.5625,1.9375,.075,54);
  d(-.55,.9875,.075,.55,1.925,.1,47);
  d(-.525,.9125,.2,-.125,1.025,.425,8);
  d(-.5375,1.025,.1875,-.1125,1.0625,.4375,55);
  furnish(d,1,bay,'Oak dresser, mirror and keepsake box',72);
 }
 // The west end of the upstairs hall opens into a sunny writing nook.
 const d=draw(-.475,upper,6.5375,2);
 for(const u of [-.8,.7125])for(const v of [.05,.5])d(u,0,v,u+.0875,.75,v+.0875,40);
 d(-.8625,.75,0,.8625,.8125,.6375,9);
 d(-.6875,.55,.1,.6875,.75,.55,8);
 d(-.1375,.6375,.55,.1375,.675,.6,55);
 d(-.325,.8125,.125,.35,.825,.55,60);
 for(const x of [-.2375,.0125])d(x,.825,.1625,x+.2375,.85,.475,57);
 d(.2875,.825,.175,.3,.8375,.4625,63);
 books(d,-.7875,.8125,.075,5,2);chair(d,0,.9375,1);
 furnish(d,1,0,'Landing desk, open journal and chair',47);
}

function bath(h){
 const {draw,fit,furnish}=h,d=draw(0,upper,0);
 // Enamel tub under the high privacy sash. The basin is a void, with
 // a real rim, a glazed splash screen and a polished exposed riser.
 d(-1.8125,0,-3.7875,.35,.1625,-2.9,34);
 for(const x of [-1.8125,.2])d(x,.1625,-3.7875,x+.15,.575,-2.9,34);
 for(const z of [-3.7875,-3.0125])d(-1.6625,.1625,z,.2,.575,z+.1125,34);
 d(-1.8125,.575,-2.975,-.85,2.125,-2.9375,10);
 d(-1.8125,2.125,-2.9875,-.825,2.175,-2.925,54);
 d(-1.7625,.575,-3.4,-1.7,2.225,-3.3375,54);
 d(-1.7,2.1625,-3.4,-1.4125,2.225,-3.3375,54);
 d(-1.525,2.1,-3.475,-1.3125,2.1625,-3.2625,54);
 d(-1.7,.675,-3.425,-1.4625,.75,-3.3125,54);
 d(-1.4875,.1625,-3.4125,-1.3875,.175,-3.3125,54);
 furnish(d,1,0,'Screened enamel bath and shower',124);
 d(-1.9,1.2125,-2.4,-1.825,1.275,-1.4875,55);
 d(-1.825,.6875,-2.3125,-1.775,1.2875,-1.575,39);
 d(-1.775,.775,-2.3125,-1.7625,.825,-1.575,33);
 fit(d,'fixture',1,0,'Bronze towel rail and folded linen');
 const v=draw(1.45,upper,-1.5,3);
 drawers(v,-.75,1.5,.8,2);
 v(-.8,.8,0,.8,.875,.6125,28);
 v(-.35,.875,.1375,.35,.9125,.525,34);
 for(const x of [-.35,.3])v(x,.9125,.1375,x+.05,1,.525,34);
 for(const z of [.1375,.475])v(-.3,.9125,z,.3,1,z+.05,34);
 v(-.05,.9125,.275,.05,.925,.375,54);
 v(-.0375,.875,.0375,.0375,1.1875,.1125,54);
 v(-.0375,1.1875,.0375,.0375,1.25,.3375,54);
 v(-.6,1.275,-.05,.6,2.2,.05,40);
 v(-.55,1.325,.05,.55,2.15,.075,47);
 v(-.5,2.225,-.05,.5,2.3,.075,18)[10]=4;
 furnish(v,1,0,'Limestone vanity, washbowl and mirror',89);
 const wc=draw(.975,upper,-3.85);
 wc(-.175,0,.125,.175,.225,.5875,34);
 wc(-.225,.225,.125,.225,.3625,.65,34);
 wc(-.1875,.225,.65,.1875,.3625,.75,34);
 wc(-.275,.3625,0,.275,.9,.225,34)[8]=.25;
 wc(-.3,.9,-.0125,.3,.95,.25,34);
 wc(.1125,.7875,.225,.2125,.8375,.275,54);
 cylinder(wc,0,.3625,.4875,.2625,.0875,34,7,.15);
 cylinder(wc,0,.45,.4875,.2625,.05,41,7,.15);
 wc(-.1,.3625,.3875,.1,.375,.5875,36);
 fit(wc,'fixture',1,0,'Porcelain WC');
}

function ceilingLights({draw,fit}){
 for(const [x,y,z,bay] of [[.575,ceil,-2.375,0],[4.925,ceil,-1.975,1],[3.15,ceil,3,1],
  [-.25,attic,-1.65,0],[4.5,attic,-2,1],[6.6,attic,1,2],[.1,attic,2.675,0],[4,attic,5.125,1]]){
  const d=draw(x,y,z);
  d(-.2375,-.0625,-.2375,.2375,0,.2375,40);
  d(-.2,-.1625,-.2,.2,-.0625,.2,18)[10]=4;
  d(-.1375,-.2,-.1375,.1375,-.1625,.1375,18)[10]=4;
  d(-.05,-.225,-.05,.05,-.2,.05,55);
  fit(d,'fixture',y===ceil?1:2,bay,'Bronze and opal flush light');
 }
}

export function craftsmanHouse(s,ox=52,oz=24){
 const X=snap(ox),Z=snap(oz);
 function section(name,x,z){
  const f=s.frame(name);
  f.x=X+x;f.z=Z+z;f.fitted=true;
  return workshop(s,f,X,Z);
 }
 const main=section('Sweet Hollow Craftsman',0,0);
 frame(main);elevations(main);gable(main,false);
 entrances(main);hallTree(main);stairs(main);partitions(main);
 hearth(main);living(main);dining(main);kitchen(main);
 bedrooms(main);bath(main);ceilingLights(main);
 // Finish on the short column profiles so a standalone lot also fits
 // the end of the last surface page without growing the buffer.
 const veranda=section('Craftsman porch',3.05,-5.5);
 garage(section('Craftsman carriage wing',-5.9,3.85));
 porch(veranda);
 return main.f;
}
