// The east entrance faces Eighth Avenue. Keep the unobstructed sightline
// from the crosswalk past the car to the elevated roadbed.
import {pen,letters,stock,gauges} from '../solid/kit.js';
import {car} from '../solid/vehicle.js';
import {aftershock} from '../games/aftershock.js';
import {armColumns} from '../solid/tools.js';
import {watchRoof} from '../games/block.js';
import {testSplice,litSpans,warningLights} from './bridge.js';
import {install,wet} from './sprinklers.js';
import {cab,marquee} from './avenue.js';

// The Eighth Avenue transfer doors retract all the way into the jambs.
// Their full-height opening leaves headroom even with the broken marquee
// underfoot. The heavy bronze trim stays on the sides, outside the lane.
function doors(s,f,d,w,h,bay){
 for(const side of [-1,1]){
  const x=side<0?.2375:w-.55;
  d(x,0,-.1375,x+.3125,h-.25,.1625,28);
  d(x,.015,.1625,x+.3125,.4375,.30,20);
  for(let i=0;i<4;i++){
   const u=x+.0125+i*.075;
   d(u,.4375,.1625,u+.0375,h-.25,.2375,55);
   d(u+.0125,.65,.2375,u+.025,2.8,.25,18);
  }
  for(const y of [.425,2.86,3.0125])
   d(x-.025,y,.15,x+.3375,y+.0625,.275,55);
 }
 s.add('trim',stock(gauges(d.take(),'trim')),f,0,{bay,tag:'Valet entrance'});
}
function circuit(s,f){
 // Field boxes A and B stand proud of the reinforced concrete. They
 // can be blown off independently. The column behind still takes a pack.
 for(const [z,letter] of [[-12.65,'A'],[-16.85,'B']]){
  const d=pen(2.2375,1.49,z,1);
  for(const y of [-.35,.26])d(-.245,y,0,.245,y+.06,.04,11);
  d(-.2,-.275,0,.2,.25,.0875,35);
  d(-.175,-.25,.0875,.175,.225,.1125,23);
  d(-.1625,-.2375,.1125,.1625,.2125,.125,37);
  for(const x of [-.18,.15])d(x,-.25,.125,x+.03,.225,.15,55);
  letters(d,letter,0,-.115,.125,.0375,18,1,.025);
  d(-.1,.152,.125,.1,.18,.15,52);
  s.add('fixture',stock(gauges(d.take(),'fixture')),f,0,{bay:7,tag:'Circuit '+letter});
 }
 const r=pen(2.31,.15,-14.75);
 r(0,0,-.95,6,.0125,.95,38);
 for(const z of [-.9,.8625])r(.05,.0125,z,5.95,.025,z+.0375,55);
 r.send(s,'furniture',f,0,7,{tag:'Lobby runner'});
}
function lintel(site,frame){
 const draw=pen(marquee[0]-2.1,.15,marquee[2],1);
 // An Art Deco fanlight. Faceted laminated glass sits in individual
 // bronze channels. The brass returns and lamp lenses are separate stock.
 const send=(kind,bay,tag)=>site.add(kind,stock(gauges(draw.take(),kind)),frame,0,{bay,tag});
 const span=3.15;
 for(let i=-6;i<=6;i++){
  const x=i*.525;
  draw(x-.025,2.91,.415,x+.025,3.025,2.0125,29);
  draw(x-.0375,2.8875,.415,x+.0375,2.91,2.0125,55);
  if(i===6)continue;
  draw(x+.025,2.975,.45,x+.50,3,1.975,10);
  draw(x+.0375,3.025,1.9625,x+.4875,3.58,2,10);
  for(const h of [3.0625,3.5125])draw(x+.0375,h,2,x+.4875,h+.0125,2.025,55);
  draw(x-.0375,3.025,1.95,x+.0375,3.60,2.025,55);
  if(i%2===0){
   draw(x+.15,2.85,1.575,x+.375,2.925,1.775,55);
   draw(x+.1625,2.825,1.5875,x+.3625,2.85,1.7625,18);
  }
 }
 draw(span-.0375,3.025,1.95,span+.0375,3.6,2.025,55);
 for(const h of [2.925,3.5875]){
  draw(-3.25,h,1.85,3.25,h+.0625,2.0625,29);
  draw(-3.275,h+.0125,2.0625,3.275,h+.05,2.1,55);
 }
 draw(-2.1,3.08,2.0375,2.1,3.475,2.0875,35);
 letters(draw,'MERIDIAN',0,3.1125,2.0875,.045,18,3,.0375);
 for(const side of [-1,1]){
  const x=side*2.9125;
  draw(x-.075,2.74,-.50,x+.075,3.12,.4875,29);
  for(let j=0;j<11;j++){
   draw(x-.0375,3+j*.1,1.75-j*.125,x+.0375,3.125+j*.1,1.9-j*.125,55);
  }
 }
 return send('awning',7,'Eighth Avenue glass canopy');
}
function terrace(site,frame){
 // A projecting lip, with a broad clear landing. Seen from the lobby
 // the brass strip is above the line of cars, clear of the corner lamp.
 const d=pen(24,0,8.975,2);
 d(-3.15,7.6875,0,2.75,7.95,1.425,6);
 d(-3.15,7.95,0,2.75,7.9875,1.425,21);
 d(-3.15,7.7,1.425,2.75,7.925,1.5,35);
 d(-3.15,7.825,1.5,2.75,7.9,1.525,55);
 for(let i=-5;i<5;i++){
  const x=i*.55;
  d(x-.16,7.7375,1.5,x+.16,7.7875,1.525,18);
 }
 for(const x of [-2.9,-1.5,0,1.3,2.55]){
  d(x-.0625,7.17,-.05,x+.0625,7.6875,.1125,29);
  for(let j=0;j<7;j++)d(x-.0625,7.2+j*.0625,.1125+j*.175,x+.0625,7.3+j*.0625,.2875+j*.175,29);
 }
 d.send(site,'slab',frame,2,0,{tag:'Freight roof lookout'});
 // A high sign makes a real hook purchase. Reeling against the roof
 // lip itself would leave the player's feet below the parapet.
 const sign=pen(25.55,8,12.875,2);
 for(const x of [-2.75,0,2.75]){
  sign(x-.2,0,-.3125,x+.2,.175,.3125,6);
  sign(x-.09,.175,-.1625,x+.09,5.85,.05,29);
  for(const h of [.275,2.85,3.35,5.475])
   sign(x-.125,h,-.2,x+.125,h+.10,.10,55);
 }
 sign(-3.225,3.35,.1,3.225,5.60,.25,35);
 for(const h of [3.35,5.525]){
  sign(-3.3,h,.25,3.3,h+.075,.3125,55);
  sign(-3.25,h+.016,.3125,3.25,h+.05,.325,18);
 }
 for(const x of [-3.1875,3.1125])sign(x,3.425,.25,x+.075,5.525,.3125,55);
 letters(sign,'FREIGHT',0,4.1875,.25,.125,18,2,.075);
 letters(sign,'EIGHTH AVE',0,3.625,.25,.05,55,2,.0375);
 site.add('fixture',stock(gauges(sign.take(),'fixture')),frame,2,{bay:1,tag:'Freight sign'});
}
// The railway side is a transfer frame. Deeper beams sit under the
// lower-storey joists. They redistribute a lost corner long enough
// to wire the lobby. Every pier and beam can still be cut away.
function transfer(site,f){
 for(const l of f.levels.slice(0,3))for(const p of l.posts)p.strength=14.5e6;
 for(const n of f.nodes)if(n.kind==='slab'&&n.seat<=3)n.girder=.64;
 for(let level=1;level<=3;level++)for(let j=1;j<=2;j++){
  const y=.15+level*3.46;
  for(let i=0;i<4;i++){
   const d=pen(-10.6+i*4.2,y,-21.05+j*4.2);
   d(.2375,-.465,-.1375,3.9625,-.44,.1375,11);
   d(.2375,-.61,-.01875,3.9625,-.465,.01875,11);
   d(.2375,-.64,-.1375,3.9625,-.61,.1375,11);
   for(const x of [.25,3.9])d(x,-.61,-.125,x+.0375,-.465,.125,29);
   d.send(site,'beam',f,level,i+j*4,{tag:'Transfer beam'});
  }
 }
}
function build(){
 const site=aftershock.build({entrance(s){s.crossingLights=warningLights;s.eighthDoor=doors;s.cab=car(s,cab[0],cab[2]-.135,3,31,true);}});
 const hotel=site.frames.find(f=>f.name==='Meridian Hotel');
 const depot=site.frames.find(f=>f.name==='Freight Depot');
 delete site.eighthDoor;delete site.crossingLights;
 transfer(site,hotel);site.marquee=lintel(site,hotel);circuit(site,hotel);
 terrace(site,depot);install(site,hotel);
 return site.ready();
}
function start(w){
 aftershock.start(w);
 const s=w.solver,f=s.site.marquee.frame;
 const targets=new Map(),roof=watchRoof(f,0,targets);
 // Sleeping geometry may be packed and reopened between the two shots.
 // Keep the fixed bay and storey as the identity of each roof panel.
 const bays=[];for(const a of targets.values())bays[a.node.bay]=a;
 w.state.first={f,bent:s.site.line.pillars.find(p=>p.x===12),bays,panels:roof.roof,mass:roof.mass,kg:f.levels[0].mass,
  roof:1,fire:-1,direct:false,thrown:false,hit:0,release:-1};
}
// The two field packs close opposite ends of a demolition circuit.
// Only packs actually mounted at two different standing hotel piers
// can send the pulse. A remote on a train or across the road is unrelated.
function wiring(w,owner){
 const posts=w.state.first.f.levels[0].posts;
 let bits=0;
 for(const pack of w.state.packs){
  if(owner!=null&&pack.owner!==owner||pack.spent||pack.grip||pack.launch||pack.a?.node?.frame!==w.state.first.f||pack.a.body)continue;
  const p=pack.p;
  if(p[1]<.1||p[1]>3.55)continue;
  let best=.98,at=-1;
  for(let i=0;i<posts.length;i++){
   const n=posts[i];
   if(n.loose||n.failed||!n.count)continue;
   const d=Math.hypot(p[0]-n.x,p[2]-n.z);
   if(d<best){at=i;best=d;}
  }
  if(at>=0)bits|=1<<at;
 }
 return bits;
}
function action(w,e){
 const a=w.state.first,s=w.solver;
 const linked=e.tool===4&&e.alt&&a.fire<0&&e.owner?wiring(w,e.owner):0;
 if(e.tool===12&&!e.alt){
  const hand=w.state.hands.get(e.owner);
  if(hand?.body.vehicle){a.thrown=true;a.release=s.f;}
 }
 aftershock.action(w,e);
 if(e.tool===10||e.tool===11){
  const hand=w.state.hands.get(e.owner);
  if(hand?.body.vehicle)hand.sideScale=e.x>0?Math.min(1,Math.max(.57,e.x)):1;
 }
 if((linked&(linked-1))!==0){
  // Use the very same travelling cut as Meridian's column blast.
  const from=a.f.levels[0].posts.find((p,i)=>linked&(1<<i));
  const first=s.bombs.length;
  if(armColumns(s,a.f,from.x,from.z,e.seed,11,false)){
   a.fire=s.f;
   for(let j=first;j<s.bombs.length;j++)s.bombs[j].owner=e.owner;
  }
 }
}
function update(w){
 const a=w.state.first,s=w.solver,line=s.site.line;
 // Inspect the actual collision before the Sling consumes this shell.
 // The dynamic other-mass distinguishes a rail strike from a direct hit.
 // A bumper can start the derailment one step before the rest of
 // the car hits. Record the peak of that one continuous contact.
 if((!a.direct||s.f-a.contact<=3)&&line.phase===1){
  const lead=line.cars[0].body;
  if(lead&&(lead.onRail||a.direct))for(const g of w.state.shells){
   const h=g.body.hit;
   if(g.body.vehicle&&h&&h.speed>2.64&&Math.abs(h.other-lead.kg)<.01&&
      Math.abs(h.z+29.125)<2.65&&h.x>7&&h.x<22.5&&Math.abs(lead.x-h.x)<7){
    if(!a.direct)a.contact=s.f;
    a.direct=true;a.hit=Math.max(a.hit,Math.round(h.speed*3.6));break;
   }
  }
 }
 if(line.phase===1&&!a.bent.failed)testSplice(s,line,a.bent);
 aftershock.update(w);
 wet(s,a.f);
 // Once the roof has started to move, follow the real slab centres.
 // A single detached room or the firing switch cannot finish a run.
 if(a.roof>.46&&!(s.f%5)&&a.panels.some(n=>n.loose||!n.count)){
  let supported=0;
  for(const b of a.bays)if(b&&!b.node.loose&&b.node.count)supported+=b.mass;
  for(const piece of s.moves.bodies.values())for(const u of piece.units){
   if(u.kind!=='slab')continue;
   const b=a.bays[u.bay];
   if(!b||b.node.seat!==u.seat||!b.node.loose||b.counted===s.f||
      !(Math.abs(u.x-b.x)<.4&&Math.abs(u.z-b.z)<.4))continue;
   const y=piece.y+(b.x-piece.cx)*piece.r[1]+(b.y-piece.cy)*piece.r[4]+(b.z-piece.cz)*piece.r[7];
   if(y>b.y*.56){supported+=b.mass;b.counted=s.f;}
  }
  a.roof=a.mass?Math.min(1,supported/a.mass):0;
 }
}
function status(w){
 const all=aftershock.status(w),a=w.state.first,s=w.solver;
 const posts=a.f.levels[0].posts;
 let live=0;
 for(let i=0;i<posts.length;i++){
  const p=posts[i];
  if(!p.failed&&!p.loose&&p.count&&p.area>.0008)live|=1<<i;
 }
 const marquee=s.site.marquee;
 const cars=[];
 for(const n of w.state.cars)if(!n.loose&&n.count&&!n.drive.truck&&n.data.z<6&&n.data.z> -25&&n.data.x> -6&&n.data.x<22)
  cars.push(n.data.x,n.data.y+.14,n.data.z);
 const rail=s.site.line;
 all.first={live,lights:litSpans(s,rail),vehicle:[...w.state.hands.values()].some(g=>g.body.vehicle),linked:wiring(w),opened:!!(marquee.stamp||marquee.loose||live!==1048575),
  fired:a.fire<0?-1:s.f-a.fire,roof:a.roof,tonnes:Math.round(a.kg/1000),
  cars,head:rail.cars[0].body?.x??-37.34,direct:a.direct,hit:a.hit,thrown:a.thrown,
  since:a.release<0?-1:s.f-a.release};
 return all;
}
export const firstImpact={...aftershock,build,start,action,update,status};
