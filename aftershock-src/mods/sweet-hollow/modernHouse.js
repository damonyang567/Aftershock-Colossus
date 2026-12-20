// Sweet Hollow 10 • A bridge house over the existing cedar garden.
// The arrival court faces -Z. Two stairs lead to the same level, one
// from the kitchen to the roof garden, the other from the pool loggia
// to the suite. All dimensions are in metres, including the two wells.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {cell,S,box,dims,merge,mass,properties,subtract} from '../../solid/runs.js';
import {venetianBlinds} from '../../solid/windowKit.js';
import {cistern} from '../../solid/reservoir.js';
import {pitchedRoof} from './pitchedRoof.js';
import {
 bedRug,closet,coffeeCup,coffeeMaker,coffeeTable,coastalPrint,fireLog,fruitBowl,
 houseplant,mirror,shoreStudy,teaTowel,toiletries,towelBar
} from './interiorDetails.js';

// Keep the full depth of the roof cassette just below the maple crown.
const grade=.15,apron=.325,floor=.5,soffit=3.9,upper=4.3,lid=7.175;
// The suite looks straight down the lane. The glass, slab and eave
// project successively farther than the line of the two steel shoes.
const poolAxis=-5.25,postLine=-4.7,glassLine=-6.7,nose=-7.325;
const balcony={left:poolAxis-1.575,right:poolAxis+1.575,edge:nose-2.125};
const intersects=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];

// Gauge a hollow section before cutting its returns. One voxel belongs
// to exactly one piece, including at the joint between the two frames.
// Keep the original spans here, never the scratch arrays lent by peek().
function workshop(s,x,z){
 const members=[];
 const at=(u=0,y=0,v=0,side=0)=>pen(x+u,y,z+v,side);
 function frame(name){
  const f=s.frame(name);
  f.fitted=true;f.x=x;f.z=z;
  function fit(d,kind,seat,tag,opts={},holes=[],kg=0){
   const raw=gauges(d.take(),kind),bounds=dims(raw),cuts=holes.slice();
   for(const m of members)if(intersects(m.bounds,bounds)){
    for(const a of m.runs)if(intersects(a,bounds))cuts.push(a);
   }
   const runs=merge(stock(raw,cuts));
   if(!runs.length)return;
   if(kg){
    const fill=Math.min(1,kg/runs.reduce((v,a)=>v+mass(a),0));
    for(const a of runs)a[8]=(a[8]??1)*fill;
   }
   members.push({runs,bounds:dims(runs)});
   return s.add(kind,runs,kind==='road'?null:f,seat,{bay:0,tag,...opts});
  }
  function furniture(d,seat,tag,kg){
   // Padded and hollow goods keep their full collision profile.
   return fit(d,'furniture',seat,tag,{},[],kg);
  }
  const ground=(d,tag)=>fit(d,'road',0,tag,{pinned:true});
  return {s,f,at,fit,furniture,ground};
 }
 return frame;
}

// Each exposed column is a hollow steel section between welded end
// plates. Its narrowest section limits the load. Strengths below are
// effective bearing limits, including the connections at either end.
function bearing(h,x,z,b,t,r,strength,tag,exposed=false){
 const d=h.at(x,b,z),height=t-b;
 if(exposed){
  for(const y of [0,height-.05])d(-.2,y,-.2,.2,y+.05,.2,11);
  const w=r-.025;
  for(const v of [-r,w])d(-r,.05,v,r,height-.05,v+.025,11);
  for(const u of [-r,w])d(u,.05,-w,u+.025,height-.05,w,11);
  for(const u of [-.15,.15])for(const v of [-.15,.15]){
   d(u-.025,.05,v-.025,u+.025,.075,v+.025,54);
   d(u-.0125,.075,v-.0125,u+.0125,.0875,v+.0125,11);
  }
  // Welded collars and the bronze edge of the shoe stop at the shaft.
  // No continuous decorative sleeve can bridge a cut in the tube.
  for(const [y,Y,a,m] of [[.05,.15,.1375,11],[.15,.175,.1375,55],
   [height-.2125,height-.1875,.1375,55],[height-.1875,height-.1,.1375,11],
   [height-.1,height-.05,.1625,11]]){
   for(const v of [-a,r])d(-a,y,v,a,Y,v+a-r,m)[8]=.19;
   for(const u of [-a,r])d(u,y,-r,u+a-r,Y,r,m)[8]=.19;
  }
 }else d(-r,0,-r,r,height,r,11)[8]=.18;
 h.fit(d,'post',b===upper?1:0,tag,{strength});
}

// A thin leading edge hides the depth of a joisted steel cassette.
// Continue the opening through the cedar lining, deck and finish alike.
function cassette(h,x,z,X,Z,b,t,well,finish,tag,extension){
 const d=h.at(),level=b===lid?2:1;
 if(well)d(well[0],b,well[1],well[2],t,well[3],1);
 const holes=d.take();
 // Welded head blocks and sole plates replace the finish directly at
 // the sockets. A slat joint must never reduce the bearing area.
 for(const i of [level-1,level])for(const p of h.f.levels[i]?.posts||[]){
  const u=p.x-h.f.x,v=p.z-h.f.z;
  const r=(p.socket[3]-p.socket[0])*S*.5;
  d(u-r,i===level?t-.075:b,v-r,u+r,i===level?t:t-.075,v+r,11)[8]=.17;
 }
 // Cedar slats on a continuous dark backer, with a 12.5 mm reveal.
 const n=Math.round((Z-z)/.1875),pitch=(Z-z)/n;
 for(let i=0;i<n;i++){
  const k=z+i*pitch;
  d(x,b,k,X,b+.025,k+pitch-.0125,i%7===2||i%13===0?8:9);
 }
 d(x,b+.025,z,X,b+.05,Z,40);
 // The beams sit inside the perimeter channel and stop at both headers.
 for(const k of [z,Z-.1])d(x,b+.05,k,X,t-.075,k+.1,11)[8]=.115;
 for(const u of [x,X-.1])d(u,b+.05,z+.1,u+.1,t-.075,Z-.1,11)[8]=.115;
 if(well){
  for(const u of [well[0]-.1,well[2]])d(u,b+.05,well[1]-.1,u+.1,t-.075,well[3]+.1,11)[8]=.12;
  for(const k of [well[1]-.1,well[3]])d(well[0],b+.05,k,well[2],t-.075,k+.1,11)[8]=.12;
 }
 const joists=Math.ceil((X-x)/.65);
 for(let i=1;i<joists;i++){
  const u=x+(X-x)*i/joists;
  d(u-.0375,b+.05,z+.1,u+.0375,t-.075,Z-.1,11)[8]=.094;
 }
 d(x,t-.075,z,X,t-.0375,Z,8);
 if(finish===8){
  const count=Math.round((X-x)/.175),w=(X-x)/count;
  d(x,t-.0375,z,X,t-.025,Z,40);
  for(let i=0;i<count;i++){
   const u=x+i*w;
   d(u,t-.025,z,u+w-.0125,t,Z,i%6===4?8:9);
  }
 }else d(x,t-.0375,z,X,t,Z,finish);
 if(extension){
  // Continue the transfer joists out over the middle of the lane. The
  // projecting floor is part of this very slab, including on release.
  const {left:a,right:c,edge:v}=extension;
  d(a,b,v,c,b+.0375,z,8);
  for(let j=0;j<=5;j++){
   const u=a+(c-a-.1)*j/5;
   d(u,b+.0375,v+.1,u+.1,t-.0625,z,11)[8]=.12;
  }
  d(a,b+.0375,v,c,t-.0625,v+.1,11)[8]=.14;
  d(a,t-.0625,v,c,t-.0375,z,40);
  const boards=Math.round((z-v)/.125),pitch=(z-v)/boards;
  for(let i=0;i<boards;i++){
   const k=v+i*pitch;
   d(a,t-.0375,k,c,t,k+pitch-.0125,i%5?9:8);
  }
 }
 const slab=h.fit(d,'slab',level,tag,{},holes);
 slab.girder=t-b;
 // Folded charcoal drip, a recessed bronze return and a honed cap.
 // A narrow open reglet separates the white panels at each joint.
 for(const side of [0,1,2,3]){
  const front=side===2,end=side%2;
  const e=h.at(end?(side===1?X:x):(x+X)/2,b,end?(z+Z)/2:(front?z:Z),side);
  const a=(end?Z-z:X-x)*.5+(end?0:.075),H=t-b;
  e(-a,0,0,a,.0625,.075,56)[8]=.075;
  e(-a,.0625,0,a,H-.05,.025,56)[8]=.055;
  const panels=Math.ceil(2*a/2.1),pitch=2*a/panels;
  for(let j=0;j<panels;j++){
   const u=-a+j*pitch;
   e(u,.1,.025,u+pitch-.0125,H-.05,.075,41);
  }
  e(-a,H-.05,0,a,H,.075,29);
  e(-a,.0625,.025,a,.0875,.05,55);
  if(extension&&front){
   const {left:a,right:c,edge:v}=extension;
   const cut=h.at();
   cut(a,b,v,c,t,z,1);
   h.fit(e,'trim',level,'Folded fascia • bronze shadow gap',{},cut.take());
   d(a-.05,b,v-.05,c+.05,t,v,56)[8]=.09;
   for(const u of [a-.05,c])d(u,b,v,u+.05,t,z-.075,56)[8]=.09;
   d(a-.05,b+.05,v-.0625,c+.05,b+.075,v-.05,55);
   h.fit(d,'trim',level,'Blackened balcony channel • bronze drip');
  }else h.fit(e,'trim',level,'Folded fascia • bronze shadow gap');
 }
}

function structure(wing,house){
 const d=house.at();
 // The hearth is three decimetres lower than the surrounding limestone.
 // One perimeter step returns to the floor along two sides.
 d(5.45,grade,-2.65,10.25,floor,2.05,1);
 const pit=d.take();
 d(2.8,grade,-7.95,10.65,.4375,2.5,6)[8]=.48;
 d(2.8,.4375,-7.95,10.65,floor,2.5,28);
 house.fit(d,'road',0,'Limestone plinth around the conversation pit',{pinned:true},pit);
 d(5.45,grade,-2.65,10.25,.2,2.05,43);
 d(5.45,.2,-2.65,5.85,.35,2.05,28);
 d(5.85,.2,-2.65,10.25,.35,-2.25,28);
 house.ground(d,'Honed slate • two steps down to the hearth');
 d(-9.45,grade,-2.65,-2.35,.425,2.5,6)[8]=.55;
 d(-9.45,.425,-2.65,-2.35,floor,2.5,45);
 d(2.275,grade,.025,2.8,floor,2.5,20);
 wing.ground(d,'Pool pavilion • washed stone sill and garden abutment');
 for(const x of [poolAxis-2.5,poolAxis+2.5]){
  d(x-.35,grade,postLine-.35,x+.35,apron,postLine+.35,20);
  wing.ground(d,'Granite shoe under pool colonnade');
  // 200 cm² net section, 390 kN effective capacity at each weld.
  bearing(wing,x,postLine,apron,soffit,.1125,19.5e6,'Cantilever • exposed steel column',true);
 }
 // The eastern abutment returns along the kitchen glass. With either
 // shoe cut the load still falls inside the three surviving bearings.
 // Lose both and the remaining line is entirely behind the centre of mass.
 for(const [x,z,strength] of [[-9.125,2.1,2.05],[2.525,.275,5.65]])
  bearing(wing,x,z,floor,soffit,.125,strength*1e6,'Suite • recessed rear bearing');
 // The roof has its own mullions. Stagger the west corner away from
 // the pool column so a direct hit can shear the shoe without also
 // punching through the only bearing under the west end of the roof.
 for(const [x,z,strength] of [[-9.125,-1.65,1.95],[-6.4,glassLine+.15,2.6],[-4.1,glassLine+.15,2.6],
   [2.425,-4.975,3.25],[-9.125,2.125,1.6],[-5.3,2.125,1.6],[2.425,2.125,1.9]])
  bearing(wing,x,z,upper,lid,.0875,strength*1e6,'Suite • roof mullion');
 for(const x of [3,10.425])for(const z of [-7.7,2.25])
  bearing(house,x,z,floor,soffit,.1,2.05e6,'Garden roof • steel corner pier');
 for(const x of [6.6,10.35])for(const z of [-2.65,2])
  bearing(house,x,z,upper,6.775,.0625,.345e6,'Roof garden • trellis steel upright');

 cassette(wing,-9.7,nose,2.7,2.525,soffit,upper,[-7.8,.325,-2.4,2.025],9,'Cantilever • oak suite deck and transfer beams',balcony);
 cassette(wing,-9.825,nose-.25,2.7,2.65,lid,lid+.275,null,43,'Suite • flat slate membrane roof');
 cassette(house,2.85,-8.45,10.95,2.625,soffit,upper,[3.175,-5.75,4.875,-.35],8,'Garden roof • open stair and cedar terrace');
 // A sliding expansion joint across the threshold belongs to the terrace.
 d(2.775,upper,-.275,3,upper+.025,1.925,54)[8]=.2;
 house.fit(d,'trim',1,'Flush threshold at the garden bridge');
}

// At each elevation local +Z points outdoors. Every panel has a real
// bite into the head and floor tracks. One round can take out one lite
// without taking the adjacent panes or leaving a second clear wall.
function glazing(h,x,z,side,width,count,seat=0,lifts=[],tint=false){
 const b=seat?upper:floor,height=seat?lid-upper:soffit-floor;
 const d=h.at(x,b,z,side),pitch=width/count;
 for(let i=0;i<count;i++){
  const u=-width/2+i*pitch,v=u+pitch;
  for(const k of [0,height-.075]){
   d(u,k,-.125,v,k+.075,0,29);
   d(u,k+.0125,0,v,k+.0375,.0125,55);
  }
  for(const a of [u,v-.025])d(a,.075,-.1125,a+.025,height-.075,-.0125,11);
  // The opening fanlight has its own tinted lite. The bronze pressure
  // cap stands proud of the glazing, leaving a dark gasket in shadow.
  const fan=seat&&!tint,head=height-(fan?.475:.075);
  if(fan){
   d(u+.025,head,-.1125,v-.025,head+.0375,0,11);
   d(u+.025,head+.0375,-.0625,v-.025,height-.075,-.0375,47);
   d(u+.025,head,0,v-.025,head+.0125,.0125,55);
   for(const a of [u+.0375,v-.1375])d(a,head+.0375,-.0875,a+.1,head+.075,-.0625,54);
  }
  d(u+.025,.075,-.0625,v-.025,head,-.0375,tint?47:10);
  if(lifts[i]!==undefined){
   d(u+.05,head-.05,-.2,v-.05,head,-.1125,40);
   venetianBlinds(d,u+.0625,.15,v-.0625,head-.05,-.1375,.075,
    {lift:lifts[i],tilt:i%2?-.5:.47},i%2?41:9,46);
  }
  h.fit(d,'sash',seat,lifts[i]===undefined?'Full-height structural glazing':'Full-height glazing • Venetian blind');
 }
}

// Rainscreen battens return around the end grain. The gaps expose a
// continuous walnut lining, never another pane or load-carrying wall.
function cedar(h,x,z,side,w,seat=0){
 const d=h.at(x,seat?upper:floor,z,side),t=seat?lid-upper:soffit-floor;
 d(-w/2,0,-.2,w/2,t,-.1625,12);
 d(-w/2,0,-.1625,w/2,t,-.0375,8)[8]=.26;
 d(-w/2,0,-.0375,w/2,t,0,40);
 const n=Math.round(w/.1375),step=w/n;
 for(let j=0;j<n;j++){
  const a=-w/2+j*step;
  d(a,.0625,0,a+step-.025,t-.05,j%6===3?.0625:.0375,(j*7%13)<5?8:9);
 }
 for(const y of [0,t-.05])d(-w/2,y,0,w/2,y+.05,.05,29);
 h.fit(d,'wall',seat,'Western red cedar • ventilated rainscreen');
}

function portal(h,x,z,side,w,seat,leaf){
 const d=h.at(x,seat?upper:floor,z,side),b=w/2,t=seat?lid-upper:soffit-floor;
 for(const a of [-b,b-.075])d(a,0,-.2,a+.075,2.6,.0125,29);
 d(-b,2.6,-.2,b,2.7,0,29);
 d(-b,2.7,-.075,b,t-.075,-.05,10);
 d(-b,t-.075,-.1375,b,t,0,29);
 d(-b,0,-.2125,b,.025,.0125,54);
 if(leaf){
  // Open pivot leaf parked inboard, with a full-height bronze pull.
  d(b-.175,.025,-1.6,b-.075,2.5875,-.2,40);
  for(let j=0;j<10;j++){
   const a=-1.59+.1375*j;
   d(b-.2,.05,a,b-.175,2.55,a+.125,j%4?9:8);
  }
  for(const y of [.65,1.65])d(b-.2625,y,-1.475,b-.2,y+.05,-1.425,55);
  d(b-.3,.625,-1.475,b-.2625,1.775,-1.425,55);
 }else{
  // Two parallel tracks and recessed D-pulls against the jambs.
  for(const v of [-.1625,-.0625])d(-b+.075,.025,v,b-.075,.0375,v+.025,29);
  for(const k of [-1,1]){
   const x=k*(b-.1125);
   for(const y of [.825,1.4125])d(x-.05,y,-.125,x+.05,y+.0375,-.075,55);
   d(x-.0125,.8625,-.125,x+.0125,1.4125,-.075,55);
  }
 }
 h.fit(d,'sash',seat,leaf?'Open cedar pivot • bronze pull':'Open pocket slider • clerestory');
}

function envelope(wing,house){
 // The pivot door lands in front of the stair. Running the pulls on
 // the hinge side preserves the straight approach up the centre.
 cedar(house,2.95,-7.95,2,.3);
 portal(house,4.3625,-7.95,2,2.525,0,true);
 glazing(house,8.025,-7.95,2,3.3,2,0,[.66,.85]);
 cedar(house,10.1625,-7.95,2,.975);
 cedar(house,10.65,-5.375,1,4.75);
 glazing(house,10.65,-.35,1,5.3,3,0,[.82,.55,.38]);
 glazing(house,2.8,-2.725,3,10.05,5,0,[.85,,,.63,.49]);
 cedar(house,8.3,2.5,0,4.7);
 glazing(house,4.375,2.5,0,3.15,2);
 // A recessed blade by the door gives the street number a lit edge.
 const d=house.at(6,floor,-8,2);
 d(-.375,0,-.175,.375,soffit-floor,.1,43)[8]=.28;
 d(-.375,apron-floor,-.05,.375,0,.1,20);
 d(-.275,.125,.1,-.2375,3.275,.125,18)[10]=4;
 letters(d,'10',.0375,1.325,.1,.0375,55,2,.025);
 d(-.0625,1.05,.1,.15,1.2,.1375,56);
 d(0,1.0875,.1375,.0875,1.1625,.15,54);
 house.fit(d,'wall',0,'Basalt address blade • No. 10');
 // A thin weather hood returns into the address blade. The overhang
 // shelters the pivot without a post in the approach to the stair.
 const hood=house.at(4.3625,floor,-7.95,2);
 hood(-1.2625,2.6875,0,1.5125,2.8,1.4875,11)[8]=.034;
 for(let i=0;i<11;i++){
  const v=i*.125;
  hood(-1.2625,2.65,v,1.5125,2.6875,v+.1125,i%4===1?8:9);
 }
 hood(-1.2625,2.625,1.375,1.5125,2.6875,1.4875,29);
 hood(-1.125,2.6125,1.4,1.375,2.625,1.4375,18)[10]=4;
 house.fit(hood,'trim',0,'Cedar-lined arrival canopy • recessed bronze light');
 // The garden room opens onto the lap lane and a dry side landing.
 // Keep the side facing the planted court glazed all the way round.
 glazing(wing,-8.025,-2.65,2,2.85,2,0,[.73]);
 portal(wing,-5.5,-2.65,2,2.2,0,false);
 glazing(wing,-3.375,-2.65,2,2.05,1);
 glazing(wing,-9.45,-1.1625,3,2.725,2,0,[.48,.72]);
 portal(wing,-9.45,1.1,3,1.8,0,false);
 cedar(wing,-9.45,2.15,3,.3);
 glazing(wing,-2.35,-.8125,1,3.425,2,0,[.9,.73]);
 cedar(wing,-2.35,1.6,1,1.4);
 cedar(wing,-5.9,2.5,0,7.1);
 cedar(wing,2.525,2.5,0,.55);
 cedar(wing,2.275,1.1625,3,2.275);
 // Deep eaves frame a long band of glass. Vertical fins shade the
 // bath end while the west corner stays clear above the water.
 glazing(wing,-7.8,glassLine,2,2.9,2,1,[.94,.65]);
 portal(wing,poolAxis,glassLine,2,2.2,1,false);
 glazing(wing,-2.75,glassLine,2,2.8,2,1,[.52,.87]);
 glazing(wing,-9.25,-5.475,3,2.2,1,1);
 cedar(wing,-1.35,-5.85,1,1.45,1);
 cedar(wing,-.4,-5.125,2,1.9,1);
 glazing(wing,1.55,-5.125,2,2,1,1,[.23],true);
 cedar(wing,-9.25,-1.125,3,6.5,1);
 cedar(wing,-3.35,2.25,0,11.8,1);
 cedar(wing,2.55,-2.65,1,4.75,1);
 cedar(wing,2.55,1.9875,1,.125,1);
 portal(wing,2.55,.825,1,2.2,1,false);
 // A recessed planting court screens the bath. The fins overlap the
 // bronze sill, with a slit of daylight between every pair of blades.
 const e=wing.at();
 for(const y of [upper,lid-.0875])e(-1.35,y,-6.775,2.55,y+.0875,-6.425,29)[8]=.053;
 for(let j=0;j<18;j++){
  const x=-1.325+j*.2225;
  e(x,upper+.0875,-6.7625,x+.075,lid-.0875,-6.45,j%4===2?8:9);
  e(x+.075,upper+.0875,-6.5875,x+.1,lid-.0875,-6.45,8);
 }
 wing.fit(e,'trim',1,'Deep cedar brise soleil • bronze sill and head');
 planter(wing,.6,upper,-7.0375,3.85,1);
 const {left,right,edge}=balcony;
 rail(wing,wing.at(0,upper),left+.05,right-.05,edge+.1);
 const returns=wing.at(0,upper,0,3);
 for(const u of [left+.1,right-.1])rail(wing,returns,edge+.15,glassLine,-u);
 // Recessed wash lights sit under the eave and the transfer girder,
 // with the strip interrupted at the ends of each length of diffuser.
 for(const [y,seat] of [[soffit,1],[lid,2]]){
  for(const [a,b] of [[-9.25,-5.325],[-5.275,-1.35],[-1.3,2.55]]){
   e(a,y-.0375,nose+.2,b,y,nose+.3,29);
   e(a+.0625,y-.05,nose+.225,b-.0625,y-.0375,nose+.275,18)[10]=4;
  }
  wing.fit(e,'fixture',seat,'Pool gallery • recessed linear light');
 }
}

// Laminated glass in a continuous shoe. Each clip and lite belongs to
// the floor it protects, so a departing terrace carries its rail with it.
function rail(h,d,a,b,z){
 const n=Math.ceil((b-a)/1.6),w=(b-a)/n;
 d(a,0,z-.05,b,.0875,z+.05,29);
 d(a,1,z-.0375,b,1.05,z+.0375,9);
 for(let i=0;i<n;i++){
  const x=a+i*w;
  d(x+.0125,.0875,z-.0125,x+w-.0125,1,z+.0125,10);
  for(const u of [x+.1125,x+w-.175])d(u,.0875,z-.025,u+.0625,.1625,z+.025,54);
 }
 h.fit(d,'sash',1,'Frameless guard • oak cap and brushed clips');
}

function stair(h,x,z,side){
 const d=h.at(x,floor,z,side),rise=.2,run=.3,n=18;
 // Machined oak treads float on individual saddles. The folded web
 // only occupies the middle 150 mm, with real air between nosings.
 for(let i=0;i<n;i++){
  const v=i*run,y=(i+1)*rise;
  d(-.8,y-.1,v,.8,y,v+run,9);
  d(-.725,y-.1125,v+.075,.725,y-.1,v+.275,29)[8]=.37;
  d(-.075,Math.max(0,y-.325),v,.075,y-.1125,v+run,11)[8]=.16;
  if(i%2===0)d(-.65,y-.0875,v-.0125,.65,y-.0625,v,18)[10]=4;
  for(const k of [-1,1]){
   const u=k*.7625;
   d(u-.0125,y,v+.15,u+.0125,y+.8875,v+.175,11)[8]=.36;
   d(u-.0375,y,v+.125,u+.0375,y+.0375,v+.2,55)[8]=.19;
  }
 }
 h.fit(d,'stair',0,'Floating oak • 19 rises at 200 mm, 300 mm going');
 // Fit one continuous slope over the cuttable saddles. Four courses
 // per tread replace the stepped top without rounding away its edges.
 const {band,send}=pitchedRoof(h,floor);
 for(const k of [-1,1]){
  const u=k*.7625;
  const section=v=>side?[x+v-.125,z-u-.0375,x+v,z-u+.0375]:
   [x+u-.0375,z+v-.125,x+u+.0375,z+v];
  band(.9875,.9875+n*rise,4*n,section(0),section(n*run),40,1);
  send('trim',0,0,'Raked walnut handrail');
 }
 // Guard the open sides and low end, with an uninterrupted exit above.
 const g=h.at(x,upper,z,side);
 rail(h,g,-.95,.95,-.0625);
 const r=h.at(x,upper,z,(side+3)%4);
 rail(h,r,0,5.4,-.9125);
 if(!side)rail(h,r,0,5.4,.9125); // The loggia stair backs onto the suite wall.
}

// Replace only terrain inside the excavation. The existing garden and
// street tiles retain their IDs, foundation stratum and all other spans.
function excavate(s,pit){
 let laid=false;
 for(const n of s.nodes){
  if(!n.paving||!n.pinned||!intersects(n.bounds,pit))continue;
  const keep=[],removed=[];
  for(const a of n.peek())subtract(a.slice(),pit,keep,removed);
  if(!removed.length)continue;
  laid=true;
  n.runs=keep;n.bounds=(n.data=properties(keep)).bounds;
  s.stock.add(n);
 }
 return laid;
}

function lapPool(h){
 const {s,f,ground,fit}=h;
 const x=f.x+poolAxis,z=f.z-10.75,d=pen(x,0,z);
 const w=1.8,l=7.25,bed=-1.075,line=.1125;
 const pit=box(x-2.05,-1.275,z-7.5,x+2.05,grade,z+7.5,2);
 const laid=excavate(s,pit);
 // The reservoir renderer draws a disc. Its waterline is below grade,
 // so the coping and earth crop it to the lane. On an isolated Builder
 // also supply the missing lawn around the cut. No glass over the water.
 const radius=Math.sqrt(w*w+l*l)+.025;
 if(!laid){
  d(-7.55,-1.275,-7.55,7.55,grade,7.55,3);
  fit(d,'road',0,'Garden subgrade',{pinned:true},[pit]);
 }
 d(-2.05,-1.275,-7.5,2.05,bed-.0375,7.5,6);
 // Porcelain inlay and a cobalt centreline with turn marks at both ends.
 d(-.1125,bed-.0375,-6.4,.1125,bed,6.4,33);
 for(const k of [-1,1]){
  const a=k*6.35;
  d(-.675,bed-.0375,a-.075,.675,bed,a+.075,33);
  const u=k*1.925;
  d(u-.125,bed,-7.5,u+.125,.2375,7.5,62);
  d(u-.125,.2375,-7.5,u+.125,.3,7.5,33);
  const v=k*7.375;
  d(-w,bed,v-.125,w,.2375,v+.125,62);
  d(-w,.2375,v-.125,w,.3,v+.125,33);
 }
 d(-w,bed-.0375,-l,w,bed,l,62);
 for(let i=0;i<20;i++){
  const v=-7.5+i*.75;
  for(const u of [-2.05,w]){
   d(u,.3,v,u+.25,apron,v+.75,20);
   d(u,apron,v,u+.25,.35,v+.7375,28);
  }
 }
 for(const k of [-1,1]){
  const v=k*7.375;
  d(-w,.3,v-.125,w,.35,v+.125,28);
 }
 const shell=ground(d,'Sunken lap pool • 14.5 m lane and limestone coping');
 const water=cistern(shell,x,bed,z,radius,line-bed);
 // Use the rectangular wetted volume, excluding the submerged steps.
 const step=.35,depth=(.35-bed)/7;
 let displaced=0;
 for(let j=0;j<6;j++){
  const y=cell(.35-depth*(j+1))*S,v=l-j*step;
  d(-.85,bed,v-step,.85,y-.05,v,62);
  d(-.85,y-.05,v-step,.85,y,v,34);
  d(-.85,y,v-step,.85,y+.0125,v-step+.05,33);
  displaced+=step*1.7*(Math.min(line,y)-bed);
 }
 water.area=4*w*l-displaced/(line-bed);
 water.full=water.last=water.litres=1000*water.area*water.level;
 for(const u of [-.925,.925]){
  d(u-.025,.35,7.325,u+.025,1.2,7.375,54);
  d(u-.025,1.15,6.25,u+.025,1.2,7.325,54);
  d(u-.025,bed,6.25,u+.025,1.15,6.3,54);
 }
 fit(d,'stair',0,'Pool • broad submerged walk-out and grab rails');
 // Underwater bezels face into the lane and stop short of the stair.
 for(const k of [-1,1])for(const v of [-5.85,-2.55,.75,4.05]){
  const u=k*(w-.025);
  d(u-.025,-.6,v-.125,u+.025,-.3625,v+.125,54)[8]=.11;
  const a=k*(w-.0625);
  d(a-.0125,-.5625,v-.0875,a+.0125,-.4,v+.0875,50)[10]=4;
 }
 fit(d,'fixture',0,'Pool • recessed underwater lights');
 // Flush stone flags drain to two recessed slots beside the coping.
 // Keep a continuous bed below every joint, even at the column shoes.
 for(const [a,b] of [[-4.2,-2.05],[2.05,3.925]]){
  const slot=a<0?b-.125:a+.075;
  d(a,grade,-7.5,b,apron-.0375,7.5,20);
  d(slot,apron-.0375,-7.5,slot+.05,apron,7.5,29)[8]=.04;
  for(let i=0;i<12;i++){
   const v=i*1.25-7.5;
   d(a,apron-.0375,v,b,apron,v+1.2375,21);
  }
 }
 // The removable teak cover at the turning end sits level with the
 // limestone surround. Edge returns keep the last board out of the water.
 d(-w,grade,-8.875,w,apron-.05,-7.625,40);
 for(let j=0;j<10;j++){
  const v=-8.875+j*.125;
  d(-w,apron-.05,v,w,apron,v+.1125,j%4===2?8:9);
 }
 for(const [a,b] of [[-4.2,-w],[w,3.925]])d(a,grade,-9,b,apron,-7.5,28);
 for(const v of [-9,-7.625])d(-w,grade,v,w,apron,v+.125,28);
 d(-4.2,grade,7.5,2.9,apron,8.1,28);
 d(-5.8,grade,6.5,-4.2,apron,13.25,28);
 ground(d,'Pool garden • dry walk and landing');
}

function grounds(h){
 const d=h.at();
 // Follow the line of the pivot door. Grass joints narrow into shadow
 // gaps as the garden flags reach the raised limestone court.
 for(let j=0;j<8;j++){
  const z=-19.725+j*.825;
  d(3.45,grade,z,5.675,.2,z+.725,j%3===2?21:28);
 }
 for(let i=0;i<5;i++){
  const z=-13.125+i*.8;
  d(3.15,grade,z,5.975,apron,z+.775,28);
  d(3.15,grade,z+.775,5.975,.3,z+.8,20);
 }
 d(2.8,grade,-9.125,10.65,apron,-7.95,28);
 // Cross the existing break in the garden fence to reach the pool.
 for(let j=0;j<6;j++){
  const x=-1.325+j*.745;
  d(x,grade,-13.375,x+.7375,apron,-12,21);
 }
 h.ground(d,'Limestone arrival court and garden crossing');
 for(const x of [3.025,6.1]){
  d(x-.125,grade,-11.65,x+.125,apron,-11.4,20);
  h.ground(d,'Granite path light footing');
  d(x-.1,apron,-11.625,x+.1,.675,-11.425,29)[8]=.1;
  d(x-.1,.675,-11.625,x+.1,.775,-11.425,18)[10]=4;
  d(x-.1125,.775,-11.6375,x+.1125,.8125,-11.4125,55);
  h.fit(d,'fixture',0,'Bronze path light');
 }
 // A dry garden below the kitchen glazing. The three glacial stones
 // lean at different angles, partly buried in the crushed granite.
 d(6.275,grade,-13.125,10.65,.2,-9.125,44);
 for(const x of [6.2375,10.65])d(x,grade,-13.125,x+.0375,.225,-9.125,29);
 d(6.2375,grade,-13.1625,10.6875,.225,-13.125,29);
 h.ground(d,'Crushed granite court • steel edging');
 for(const [x,z,w,l,height,lean,m] of [[8.925,-10.8,.875,.625,.825,.26,20],
   [7.7,-11.425,.525,.4125,.425,-.125,43],[9.525,-11.7,.4125,.325,.275,-.15,51]]){
  const rock=h.at(x,.2,z);
  for(let i=0;i<7;i++){
   const t=(i+.5)/7,r=Math.sqrt(1-(t*.78+.2)**2);
   for(let j=-4;j<=4;j++){
    const v=j/4.5,a=w*r*Math.sqrt(1-v*v);
    const u=lean*t+.15*v;
    rock(u-a,height*i/7,l*r*(j-.5)/4.5,u+a,height*(i+1)/7,l*r*(j+.5)/4.5,m);
   }
  }
  h.fit(rock,'prop',0,'Weathered glacial stone').surface=.0625;
 }
 for(const [x,z,w,side] of [[8.35,-9.525,3.65,0],[6.7,-11.25,2.725,1],[9.05,-12.55,2.4,0]]){
  const grass=h.at(x,.2,z,side);
  grass(-w/2,0,-.175,w/2,.05,.175,2);
  seaOats(grass,w,.05);
  h.fit(grass,'prop',0,'Dune grass • planted drifts');
 }
}

function kitchen(h){
 const {at,fit,furniture}=h;
 // Bookmatched walnut towers flank a recessed, softly lit stone niche.
 // The cooktop is flush with the counter, the oven has a glazed reveal.
 const d=at(10.45,floor,-5.375,3);
 d(-2.125,0,.075,2.125,.125,.6,29);
 d(-2.125,.125,0,2.125,.85,.65,40);
 for(const a of [-2.125,1.325]){
  d(a,.85,0,a+.8,2.625,.65,40);
  for(const y of [.125,2.2])d(a+.0125,y,.65,a+.7875,y===.125?2.18:2.6,.6875,8);
 }
 for(const y of [.15,.875,1.9])d(-2.1,y,.6875,-1.35,y+.025,.7125,29);
 for(const x of [-1.4625,1.4125])d(x,.95,.6875,x+.0375,1.775,.75,55);
 // Black-glass ice dispenser and a cropped blue display.
 d(-1.975,1.075,.6875,-1.6,1.5125,.7125,56);
 d(-1.925,1.1,.7125,-1.65,1.125,.7875,54);
 d(-1.85,1.45,.7125,-1.7125,1.475,.725,62);
 for(const a of [-1.325,.425])for(let j=0;j<3;j++){
  const y=.15+j*.2375;
  d(a+.0125,y,.65,a+.8875,y+.2,.6875,9);
 }
 d(-.4125,.15,.65,.4125,.8375,.6875,54);
 d(-.375,.2125,.6875,.375,.6625,.7125,56);
 d(-.3125,.2625,.7125,.3125,.6,.725,47);
 for(const u of [-.35,.3])d(u,.625,.7125,u+.05,.675,.775,54);
 d(-.375,.6375,.775,.375,.675,.825,54);
 for(let i=0;i<5;i++)d(i*.1375-.3125,.725,.6875,i*.1375-.2375,.8,.725,29);
 d(-1.325,.85,0,1.325,.925,.7125,28);
 d(-1.325,.925,0,1.325,1.8,.05,45);
 d(-1.325,1.8,0,1.325,2.625,.4,40);
 for(let j=0;j<4;j++){
  const u=-1.325+.6625*j;
  d(u+.0125,1.825,.4,u+.65,2.6,.4375,8);
 }
 d(-1.25,1.7625,.2875,1.25,1.8,.3375,18)[10]=4;
 d(-.525,1.7125,.075,.525,1.8,.625,54);
 for(let i=0;i<10;i++)d(-.45+.0875*i,1.7,.15,-.4125+.0875*i,1.7125,.5375,29);
 d(-.5125,.925,.0875,.5125,.95,.65,56);
 for(const u of [-.25,.25])for(const v of [.225,.5])
  cylinder(d,u,.95,v,v<.3?.1125:.125,.0125,36,8,v<.3?.0875:.1);
 teaTowel((x,y,z,X,Y,Z,m)=>d(x-.175,y+.675,z+.825,X-.175,Y+.675,Z+.825,m),35);
 furniture(d,0,'Walnut kitchen • fridge, induction range and integrated oven',478);
 const brewer=at(10.125,floor+.925,-6.325,3);
 coffeeMaker(brewer,56);coffeeCup(brewer,.275,0,.1,34);
 furniture(brewer,0,'Coffee machine • morning espresso',9);
 // The overhang is open above the stools. Waterfall end cheeks frame
 // a real cutout with an undermount basin, drain and high bridge tap.
 const e=at(7.6,floor,-5.3,3);
 e(-1.525,0,-.4125,1.525,.1125,.125,29);
 e(-1.625,.1125,-.4875,1.625,.7125,.225,40);
 for(const x of [-1.675,1.6125])e(x,0,-.575,x+.0625,.925,.575,34);
 for(let j=0;j<5;j++){
  const a=-1.6+j*.64;
  e(a,.1375,-.525,a+.625,.675,-.4875,9);
  e(a,.1375,.225,a+.625,.8625,.2625,8);
 }
 e(-.9,.675,-.425,-.15,.7125,.0625,54);
 for(const u of [-.9,-.1875])e(u,.7125,-.425,u+.0375,.925,.0625,54);
 for(const v of [-.425,.025])e(-.8625,.7125,v,-.1875,.925,v+.0375,54);
 e(-.8625,.7125,-.3875,-.1875,.725,.025,36);
 cylinder(e,-.525,.725,-.175,.0625,.0125,29,6);
 for(const [a,b] of [[-1.625,-.9],[-.15,1.625]])e(a,.7125,-.4875,b,.8625,.225,40);
 for(const [a,b] of [[-1.675,-.9],[-.15,1.675]])e(a,.8625,-.575,b,.95,.575,34);
 for(const [a,b] of [[-.575,-.425],[.0625,.575]])e(-.9,.8625,a,-.15,.95,b,34);
 e(-.55,.95,.125,-.5,1.35,.175,55);
 e(-.55,1.35,-.1625,-.5,1.4,.175,55);
 e(-.55,1.2625,-.1625,-.5,1.35,-.1125,55);
 e(-.4125,.975,.1375,-.325,1,.175,55);
 e(-.375,.95,.1375,-.35,.975,.175,55);
 furniture(e,0,'Porcelain waterfall island • inset sink and brass tap',293);
 const bowl=at(7.55,floor+.95,-4.375);
 fruitBowl(bowl,34);
 furniture(bowl,0,'Limes and apples in a footed bowl',2.8);
 for(const z of [-6.4,-5.3,-4.2]){
  const p=at(6.675,floor,z);
  for(const x of [-.2,.15])for(const v of [-.2,.15])p(x,0,v,x+.05,.625,v+.05,40);
  p(.15,.2,-.15,.2,.2375,.15,55);
  p(-.225,.625,-.225,.225,.6875,.225,9);
  p(-.2125,.6875,-.2125,.2125,.7375,.2125,46);
  p(-.225,.6875,-.225,-.175,.9125,.225,8);
  furniture(p,0,'Counter stool • saddle leather and oak',8.5);
  const q=at(7.6,soffit,z);
  q(-.075,-.0375,-.075,.075,0,.075,29);
  q(-.0125,-.975,-.0125,.0125,-.0375,.0125,55);
  for(const [r,y,t,m] of [[.05,-1.05,-.975,55],[.15,-1.1,-1.05,55],[.225,-1.1375,-1.1,55],[.1875,-1.175,-1.1375,18]])
   cylinder(q,0,y,0,r,t-y,m,10);
  fit(q,'fixture',1,'Spun brass saucer • opal diffuser');
 }
}

function hearth(h){
 const {at,fit,furniture}=h,d=at(8.125,.2,2.3,2);
 // The rear of the firebox is actually recessed into the chimney wall.
 // Open joints divide the vein-cut limestone into large, quiet panels.
 d(-1.825,0,0,1.825,.3375,.7375,43)[8]=.37;
 d(-1.9,.3375,0,1.9,.425,.875,28);
 d(-1.8125,.425,0,1.8125,1.2,.125,19);
 for(const u of [-1.825,1.2625])d(u,.425,.125,u+.5625,1.2,.575,20)[8]=.35;
 d(-1.825,1.2,0,1.825,3.7,.425,49);
 for(let j=0;j<3;j++)for(let k=0;k<2;k++){
  const u=-1.825+1.825*k,v=1.2125+.825*j;
  d(u,v,.425,u+1.8125,v+.8125,.4875,28);
 }
 d(-1.875,1.15,.125,1.875,1.225,.675,29)[8]=.15;
 d(-1.225,.425,.175,1.225,.5,.6,29);
 for(let i=0;i<21;i++){
  const u=-1.175+.1125*i;
  d(u,.5,.3125,u+.0875,.6+.0375*(i*5%4),.35,i%3?18:52)[10]=4;
 }
 fireLog(d,-.575,.5,.45,1.1,true);
 fireLog(d,.575,.5,.45,1.075);
 fireLog(d,.125,.625,.375,1.2,true);
 fit(d,'wall',0,'Sunken hearth • linear firebox, andirons and split logs');
 const art=at(8.125,1.8125,1.8125,2);
 coastalPrint(art,2.425,1.2875,false);
 fit(art,'trim',0,'Sailing the Sound • walnut frame');
 const t=at(0,.2);
 bedRug(t,6.275,-1.125,9,1.1625,60);
 furniture(t,0,'Sage and flax flatweave',13);
 // Low L-shaped sectional built from five separate seat modules.
 for(const [x,z,side] of [[9.175,-2.1125,2],[8.2,-2.1125,2],[7.225,-2.1125,2],
                          [10.1125,-.6875,1],[10.1125,.2875,1]]){
  const q=at(x,.2,z,(side+2)%4);
  q(-.425,0,.0875,.425,.125,.85,40);
  q(-.4875,.125,0,.4875,.2875,.9375,46);
  q(-.475,.2875,0,.475,.8125,.225,39);
  q(-.475,.2875,.225,.475,.475,.9375,39);
  q(-.4625,.475,.225,.4625,.8125,.3375,39);
  q(-.45,.4625,.9375,.45,.475,.95,46);
  if(side===1||x<7.5)q(-.3375,.475,.3375,.075,.8375,.5,x<7.5?60:46);
  furniture(q,0,'Sunken lounge • welted linen sectional',42);
 }
 const table=at(7.9,.225,0);
 table(-.2875,0,-.5,.2875,.3,.5,40);
 table(-.425,.3,-.675,.425,.3875,.675,28);
 coffeeTable(table,0,.3875,-.3375,60,35);
 furniture(table,0,'Travertine coffee table • open book and cup',78);
}

// The padded oak headboard faces east, towards the morning glass.
// Furniture and accessories are individually cuttable and move with
// their own storey, including the light fittings hung from the ceiling.
function suite(h){
 const {at,fit,furniture}=h,d=at(-9.05,upper,-2.5,1);
 d(-1.9,0,0,1.9,1.3375,.1,40);
 for(let j=0;j<19;j++){
  const u=-1.9+j*.2;
  d(u+.0125,.175,.1,u+.2,1.2625,.175,j<4||j>14?8:46);
 }
 d(-1.9,1.3375,.0375,1.9,1.375,.2,9);
 d(-1.825,1.375,.0875,1.825,1.3875,.1625,18)[10]=4;
 for(const x of [-1.5,1.5]){
  d(x-.275,.325,.175,x+.275,.6,.6375,40);
  d(x-.2875,.6,.175,x+.2875,.6375,.6625,9);
  d(x-.25,.35,.6375,x+.25,.5625,.6625,8);
  d(x-.075,.475,.6625,x+.075,.5,.6875,55);
  const light=at(-8.675,lid,-2.5-x);
  light(-.05,-.0625,-.05,.05,0,.05,29);
  light(-.0125,-1.6375,-.0125,.0125,-.0625,.0125,55);
  for(const [r,y,t,m] of [[.0625,-1.6875,-1.6375,55],[.1,-1.725,-1.6875,18],
   [.1375,-1.8375,-1.725,18],[.1,-1.875,-1.8375,18],[.05,-1.9,-1.875,55]])
   cylinder(light,0,y,0,r,t-y,m,7);
  fit(light,'fixture',2,'Suspended milk-glass bedside globe');
 }
 furniture(d,1,'Master suite • fluted headboard, nightstands and reading strip',123);
 const rug=at(0,upper);
 bedRug(rug,-8.775,-4.05,-5.475,-.925,46);
 furniture(rug,1,'Handwoven border rug',18);
 const bed=at(-9.05,upper+.025,-2.5);
 bed(.3875,0,-.875,2.2,.2125,.875,40);
 bed(.1875,.2125,-1.125,2.5125,.325,1.125,9);
 bed(.2375,.325,-1.0375,2.45,.575,1.0375,39);
 bed(.925,.575,-1.0625,2.475,.7375,1.0625,39);
 bed(.825,.575,-1.075,1.125,.7875,1.075,41);
 for(const k of [-1,1]){
  const v=k*.5;
  bed(.25,.575,v-.45,.825,.75,v+.45,39);
  bed(.3125,.75,v-.4,.7375,.8,v+.4,39);
  const a=k<0?-1.0875:1.05;
  bed(.925,.375,a,2.45,.7125,a+.0375,39)[10]=7;
 }
 // Fine welts and the overhanging ends of the folded indigo throw.
 bed(1.8625,.7375,-1.125,2.375,.7875,1.125,60)[10]=7;
 for(const k of [-1,1]){
  const v=k*1.10625;
  bed(1.8625,.225,v-.01875,2.375,.7375,v+.01875,60)[10]=7;
  for(const a of [1.9,2.2625])bed(a,.7875,-1.125,a+.0375,.8,1.125,39);
 }
 furniture(bed,1,'Floating king bed • duvet, linen pillows and woven throw',142);
 const art=at(-9.05,upper,-2.5,1);
 for(let j=0;j<3;j++)shoreStudy(art,-1.35+.9375*j,1.6375,.825,.8,[0,1,5][j]);
 fit(art,'trim',1,'Triptych • Atlantic shore studies');
 // A slatted partition conceals the descent to the loggia. Leave a
 // two-metre passage at the dressing end, in line with the roof garden.
 const p=at(0,upper);
 p(-9.05,0,-.0875,-3.5,lid-upper,.0375,49);
 for(let i=0;i<22;i++){
  const u=-6.25+.125*i;
  p(u,0,-.15,u+.075,lid-upper,-.0875,i%4?9:8);
 }
 p(-9.05,0,-.1375,-6.25,.075,-.0875,40);
 fit(p,'wall',1,'Slatted privacy screen along the stair');
 // Keep a full landing beyond the last riser, including the side
 // against the back rail, before the wardrobe starts.
 const wardrobe=at(.375,upper,2.05,2);
 closet(wardrobe,2.65,35);
 furniture(wardrobe,1,'Dressing gallery • sliding wardrobe and linen shelf',165);
 const bench=at(-5.95,upper,-2.5);
 for(const z of [-.75,.675]){
  bench(-.225,.025,z,.225,.4,z+.075,8);
  bench(-.1875,.4,z,.1875,.45,z+.075,55);
 }
 bench(-.2625,.4,-.8875,.2625,.45,.8875,40);
 bench(-.25,.45,-.875,.25,.5625,.875,46);
 furniture(bench,1,'End-of-bed bench • saddle leather',24);
 // The corner window has a low built-in daybed. Its ends stop short
 // of both the headboard and the clear path through the sliding doors.
 const seat=at(-7.85,upper,-6.025);
 seat(-1,0,-.2875,1,.175,.2875,40);
 seat(-1.1375,.175,-.4,1.1375,.25,.4,9);
 for(const x of [-1.1125,-.175]){
  seat(x,.25,-.375,x+.925,.4125,.375,39);
  seat(x,.4125,-.375,x+.925,.6,-.225,46);
 }
 seat(-1.1125,.4125,-.225,-.9,.6625,.3,60)[10]=7;
 seat(.75,.25,-.4,1.1375,.4375,.4,8);
 coffeeCup(seat,.95,.4375,.075,34);
 furniture(seat,1,'Window daybed • flax seat pads and oak cup ledge',54);
}

function bath(h){
 const {at,fit,furniture}=h,d=at(0,upper);
 // The pocket leaf is slid into the long cheek. The slot below the
 // transom remains open for 1.55 m across the full thickness.
 d(-1.475,0,-4.925,-1.325,lid-upper,-2.475,49);
 d(-1.475,0,-.925,-1.325,lid-upper,-.65,49);
 d(-1.475,2.4375,-2.475,-1.325,lid-upper,-.925,49);
 d(-1.325,0,-.8,2.35,lid-upper,-.65,49);
 for(const a of [-2.525,-.925])d(-1.5,0,a,-1.3,2.4875,a+.05,40);
 d(-1.5,2.4375,-2.475,-1.3,2.4875,-.925,40);
 d(-1.325,0,-4.975,2.35,.025,-.8,45);
 fit(d,'wall',1,'En suite • limestone floor and pocket doorway');
 const v=at(1.0875,upper+.025,-.8,2);
 v(-1.025,.2625,0,1.025,.775,.55,40);
 for(const u of [-1.0125,.0125])for(const y of [.2875,.5375])
  v(u,y,.55,u+1,y+.2125,.5875,9);
 v(-1.0625,.775,0,1.0625,.8375,.625,28);
 for(const x of [-.3875,.3875]){
  cylinder(v,x,.8375,.35,.2125,.0375,34,9);
  cylinder(v,x,.875,.35,.2125,.1125,34,9,.175);
  cylinder(v,x,.875,.35,.0375,.0125,55,4);
  v(x-.025,.8375,.0625,x+.025,1.1125,.1125,55);
  v(x-.025,1.1125,.0625,x+.025,1.15,.2875,55);
 }
 mirror(v,.9375,1.275,2.375,0,55);
 toiletries(v,.8375,35);
 for(const a of [-1.0125,.975])v(a,1.3125,0,a+.0375,2.325,.1375,18)[10]=4;
 fit(v,'trim',1,'Floating twin vanity • vessel basins, backlit mirror and toiletries',{},[],135);
 // Cast the tub from continuous elliptical chords. Its inner wall
 // follows a tighter ellipse all the way round the hollow bowl.
 const tub=at(.725,upper+.025,-3.875);
 for(let i=0;i<30;i++){
  const z=(i-15)*.0375,k=(z+.01875)/.5625;
  const out=1.225*Math.sqrt(1-k*k);
  const inside=Math.abs(k)<.84?1.0875*Math.sqrt(1-(k/.84)**2):0;
  tub(-out+.075,0,z,out-.075,.125,z+.0375,34);
  for(const [y,r,Y] of [[.125,out-.0375,.55],[.55,out,.6125]]){
   tub(-r,y,z,-inside,Y,z+.0375,34);
   tub(inside,y,z,r,Y,z+.0375,34);
  }
 }
 cylinder(tub,.8,.125,0,.05,.0125,54,6);
 furniture(tub,1,'Freestanding oval soaking tub • rolled porcelain rim',126).surface=.0375;
 tub(1.3125,0,-.025,1.3625,.925,.025,55);
 tub(.95,.925,-.025,1.3625,.975,.025,55);
 tub(.95,.85,-.025,1,.925,.025,55);
 fit(tub,'fixture',1,'Floor-mounted brass bath filler');
 const wc=at(2.35,upper+.025,-2.425,3);
 wc(-.55,0,0,.55,1.15,.175,45);
 wc(-.125,.775,.175,.125,.9375,.1875,54);
 for(const u of [-.1,.0125])wc(u,.8,.1875,u+.0875,.9125,.2,55);
 wc(-.575,1.15,0,.575,1.2125,.275,9);
 houseplant(wc,-.3375,1.2125,.175,35);
 fit(wc,'trim',1,'Concealed cistern • oak ledge and dual flush',{},[],58);
 // Wall-hung pan, with a narrow shadow line under the curved lid.
 for(const [y,Y,r,m] of [[.1375,.2625,.1375,34],[.2625,.4125,.2,34],
                         [.4125,.425,.175,46],[.425,.475,.2,41]]){
  wc(-r,y,.175,r,Y,.5125,m);
  cylinder(wc,0,y,.5125,r,Y-y,m,9);
 }
 fit(wc,'fixture',1,'Suspended porcelain WC',{},[],26).surface=.025;
 const mat=at(0,upper+.025);
 bedRug(mat,-.5375,-3.15,1.125,-2.325,39);
 furniture(mat,1,'Woven cotton bath mat',1.4);
 const towels=at(-1.325,upper+1.2625,-3.45,1);
 towelBar(towels,1.025,33);
 fit(towels,'trim',1,'Brushed towel bar • woven bath linens');
}

// An open cedar trellis shades one corner of the roof garden. Its
// uprights stand on the deck, its louvres ride the next structural seat.
function terrace(h){
 const {at,fit,furniture}=h,d=at(0,upper);
 rail(h,d,2.975,10.8125,-8.3125);
 rail(h,d,2.975,10.8125,2.4625);
 const end=at(0,upper,0,3);
 rail(h,end,-8.3125,2.4625,-10.8125);
 rail(h,end,-8.3125,-5.15,-2.975);
 for(const x of [6.6,10.35])d(x-.0875,2.475,-2.9,x+.0875,2.6375,2.225,40);
 for(let i=0;i<18;i++){
  const z=-2.85+i*.2875;
  d(6.225,2.6375,z,10.725,2.8125,z+.075,i%5?9:8);
 }
 fit(d,'slab',2,'Open cedar pergola • exposed tails');
 // Broad chaises are paired across a recessed drinks table.
 for(const x of [6.65,8.725]){
  const q=at(x,upper,-5.2);
  for(const u of [-.4375,.35])for(const v of [-1.1,.7])q(u,0,v,u+.0875,.2625,v+.0875,40);
  q(-.525,.2625,-1.225,.525,.3375,1.125,9);
  q(-.4875,.3375,-1.1875,.4875,.45,.325,39);
  for(let j=0;j<9;j++){
   const v=.325+.0875*j,y=.35+j*.0375;
   q(-.5,y,v,.5,y+.125,v+.0875,39);
  }
  q(-.45,.775,.8875,.45,.9125,1.1,46);
  q(-.5375,.45,-.925,.5375,.4875,-.5,60)[10]=7;
  for(const k of [-.5375,.5])q(k,.2125,-.925,k+.0375,.45,-.5,60);
  furniture(q,1,'Pool-view chaise • teak slats and rolled towel',28);
 }
 cylinder(d,7.6875,0,-5.025,.225,.05,40,9);
 cylinder(d,7.6875,.05,-5.025,.075,.425,55,5);
 cylinder(d,7.6875,.475,-5.025,.3625,.05,28,12);
 coffeeCup(d,7.6875,.525,-5,35);
 furniture(d,1,'Terrace • bronze pedestal drinks table',17);
 // A low banquette and table leave the route past the stair open.
 d(6.975,0,1.0125,10,.15,1.775,40);
 d(6.875,.15,.925,10.1,.325,1.875,9);
 for(let i=0;i<4;i++){
  const x=6.9+.8*i;
  d(x,.325,.95,x+.7625,.525,1.6375,39);
  d(x,.325,1.6375,x+.7625,.9375,1.8375,39);
  if(i%3===0)d(x+.1375,.525,1.425,x+.6,.9375,1.6375,i?60:46);
 }
 furniture(d,1,'Pergola • teak banquette and linen cushions',79);
 for(const u of [7.35,9.4])d(u,0,-.675,u+.1125,.4125,.1875,8);
 d(7.15,.4125,-.8125,9.7125,.475,.325,9);
 houseplant(d,9.225,.475,-.25,34);
 d(7.6,.475,-.45,7.975,.5125,-.1875,60);
 d(7.625,.5125,-.45,7.9625,.5625,-.1875,57);
 d(7.6,.5625,-.45,7.975,.575,-.1875,60);
 furniture(d,1,'Rooftop low table • monograph and succulent',43);
 planter(h,5.525,upper,-7.8875,4.825,1);
 planter(h,5.425,upper,2.075,1.825,1);
}

// Bent sprays of dune grass. Each blade is planted in an actual gravel
// bed and narrows towards its tip, with occasional oat seed heads.
function planter(h,x,y,z,w,seat,side=0){
 const d=h.at(x,y,z,side);
 d(-w/2+.0625,0,-.175,w/2-.0625,.075,.175,29)[8]=.055;
 d(-w/2,.075,-.2375,w/2,.45,.2375,43)[8]=.24;
 d(-w/2+.0375,.45,-.2,w/2-.0375,.475,.2,2);
 seaOats(d,w,.475);
 h.fit(d,'prop',seat,'Slate trough • sea oats and switchgrass');
}

function seaOats(d,w,y){
 const n=Math.floor(w/.175);
 for(let j=0;j<n;j++){
  const u=-w/2+w*(j+.5)/n,v=.125*((j*7)%5-2)/2;
  const h=y+.1625+.0375*(j*3%7);
  for(const k of [-1,1]){
   const l=k<0?u-.0625:u;
   d(l,y,v-.0375,l+.0625,h,v+.0375,j%3?14:42);
   const b=l+k*.05;
   d(b,h-.025,v-.025,b+.0625,h+.075,v+.025,j%2?58:14);
   d(b+k*.05,h+.0625,v-.0125,b+k*.05+.0625,h+.1875,v+.0125,58);
  }
  if(j%3===1){
   d(u,y,v,u+.0125,h+.3,v+.0125,8);
   d(u-.0125,h+.3,v-.0125,u+.025,h+.4125,v+.025,63)[8]=.04;
  }
 }
}

function loggia(h){
 const {at,fit,furniture}=h,d=at(-9.25,floor,-1.1125,1);
 // Recessed wet bar against the end glass with a brass bottle rail.
 d(-1.15,0,.0625,1.15,.125,.525,29);
 d(-1.2125,.125,0,1.2125,.85,.55,40);
 for(let i=0;i<4;i++){
  const x=-1.2+i*.6;
  d(x,.1625,.55,x+.575,.8125,.575,i===1?47:8);
  d(x+.2,.7375,.575,x+.3875,.7625,.6125,55);
 }
 d(-1.25,.85,0,1.25,.925,.6375,28);
 for(const u of [-1.175,1.1375])d(u,.925,.05,u+.0375,1.9125,.0875,55);
 d(-1.175,1.4125,.025,1.175,1.4625,.3375,9);
 d(-1.175,1.8625,.025,1.175,1.9125,.3375,9);
 for(let j=0;j<7;j++){
  const u=-.875+j*.2425,m=[35,54,47,33,35,34,47][j],b=1.625+.0375*(j%3);
  cylinder(d,u,1.4625,.175,.0625,b-1.4625,m,5);
  cylinder(d,u,b,.175,.0375,.1,m,4);
  d(u-.05,1.5,.2375,u+.05,1.6,.25,j%2?57:63);
 }
 houseplant(d,.7875,.925,.3375,35);
 furniture(d,0,'Pool bar • chilled drinks and brass bottle shelf',151);
 // The towels sit below the rising flight, clear of the landing.
 const e=at(-3.575,floor,.85,2);
 e(-.925,0,0,.925,.1125,.4875,40);
 e(-.9875,.1125,0,.9875,.6875,.525,8);
 for(let i=0;i<3;i++){
  const x=-.975+.65*i;
  e(x,.1375,.525,x+.625,.6625,.5625,9);
  e(x+.275,.5,.5625,x+.375,.5625,.5875,55);
  for(let j=0;j<3-(i%2);j++){
   const y=.75+.0875*j;
   e(x+.05,y,.0625,x+.575,y+.0875,.5,j%2?60:39)[10]=7;
  }
 }
 e(-1.0125,.6875,0,1.0125,.75,.5875,28);
 furniture(e,0,'Pool console • folded towels',67);
 const p=at(-3.25,floor,-1.925);
 cylinder(p,0,0,0,.3625,.0625,40,10);
 cylinder(p,0,.0625,0,.45,.3,46,12);
 cylinder(p,0,.3625,0,.425,.1125,39,12);
 furniture(p,0,'Round woven pouffe',16);
 // A low ribbon rather than a fence preserves the two rocket sightlines.
 planter(h,-9.1375,apron,-7.375,1.65,0,1);
 planter(h,-9.1375,apron,-15.55,1.225,0,1);
}

function lighting(h,seat,points){
 const y=seat===1?soffit:lid;
 for(const [x,z] of points){
  const d=h.at(x,y,z);
  cylinder(d,0,-.0375,0,.1125,.0375,29,7);
  cylinder(d,0,-.05,0,.0875,.0125,18,6);
  h.fit(d,'fixture',seat,'Recessed warm downlight');
 }
}

// Install after terrain(s), alongside the ranch, so the pool can
// excavate the existing turf before the site's collision grid is built.
export function modernHouse(s,ox=0,oz=48){
 const make=workshop(s,cell(ox)*S,cell(oz)*S);
 const wing=make('Sweet Hollow Modern • cantilever suite');
 const house=make('Sweet Hollow Modern • garden roof');
 structure(wing,house);
 envelope(wing,house);
 stair(house,4.025,-5.75,0);
 stair(wing,-7.8,1.175,1);
 lapPool(wing);
 grounds(house);
 kitchen(house);
 hearth(house);
 suite(wing);
 bath(wing);
 terrace(house);
 loggia(wing);
 lighting(house,1,[[4.5,-8.15],[5.7,-5.95],[5.7,-2.85],[7.425,.875],[9.425,.875]]);
 lighting(wing,1,[[-8.5,-4.975],[-5.4,-4.975],[-2.125,-4.975],[-7.15,-1.35],[-3.45,-1.35]]);
 lighting(wing,2,[[-5.1,-3.75],[-2.775,-1.65],[.625,-2.35],[1,.65]]);
 return wing.f;
}
