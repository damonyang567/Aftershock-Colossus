// Install after the houses, terrain and street furniture, on every build
// (including a restored scenery plan). All live references belong to this site.
import {pen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {S,U,cell,count,distance2,merge,mass} from '../../solid/runs.js';
import {hydrant} from '../../solid/streetworks.js';
import {impulse,wake} from '../../solid/motion.js';
import {streetDetails} from './streetDetails.js';
import {primePump} from './cornerStation.js';

// Offsets from the house origin in world axes. The actual raised bay on
// the split-level is east of its entry, well away from driveX.
// Each flash point is in the free air under the joists between bays.
const plans={
 1:{grill:[4.15,-6.15],boiler:[8.05,-3.425],cans:[11.7,-2.8],flash:[10.2,0],floor:.15,height:3.1,bays:[0,1]},
 2:{grill:[-5.75,-6.7],boiler:[6.275,.125],cans:[4.65,.125],flash:[5.925,2.05],floor:.325,height:2.6,bays:[3,2]},
 3:{grill:[3.4,7.45],boiler:[8.825,1.975],cans:[6.6,1.975],flash:[7.725,-.5],floor:.3,height:3.125,bays:[2,2]},
 4:{grill:[6.8,7.375],boiler:[5.25,-.55],cans:[7.05,-.55],flash:[7.9,-2.7],floor:.3,height:2.7,bays:[4,4]}
};

// Gauge the hollow shells before cutting their mitres. A bottle or a
// wheeled grill can fall with its deck, but can never support a floor.
function appliance(s,d,tag,kg,frame,seat,bay){
 const runs=merge(stock(gauges(d.take(),'furniture')));
 const scale=Math.min(1,kg/runs.reduce((sum,a)=>sum+mass(a),0));
 for(const a of runs)a[8]=(a[8]??1)*scale;
 return s.add('furniture',runs,frame,seat,{bay,tag});
}

// Low cedar platforms on sleepers sit a single step above the lawn.
function platform(s,x,z,side){
 const d=pen(x,.15,z,side);
 for(const u of [-1.425,-.5,.5,1.425])d(u-.0625,0,-.775,u+.0625,.1,1.175,8);
 for(let j=0;j<10;j++){
  const v=-.8+.2*j;
  d(-1.55,.1,v,1.55,.15,v+.1875,j%3?9:8);
 }
 d(-1.55,0,1.175,1.55,.1,1.225,8);
 d.send(s,'furniture',null,0,-1,{tag:'Backyard cedar grill deck'});
}

function barbecue(s,x,y,z,side,frame,seat,bay,paint){
 const d=pen(x,y,z,side);
 for(const a of [-.4,.3375])for(const b of [-.2375,.175]){
  d(a,.025,b-.025,a+.0625,.1125,b+.1125,37);
  d(a,0,b,a+.0625,.1375,b+.0875,37);
  d(a-.0125,.05,b+.025,a+.075,.0875,b+.0625,54);
  d(a,.1375,b,a+.0625,.7625,b+.0625,11);
 }
 d(-.4375,.1375,-.2625,.4375,.2,.2625,54);
 d(-.4,.2,-.2375,.4,.7125,-.2,56);
 d(-.4125,.2,.225,.4125,.7125,.2375,29);
 for(const a of [-.4125,.0125]){
  d(a,.2,.2375,a+.4,.7125,.2625,paint);
  d(a+.1125,.6,.2625,a+.2875,.6375,.3125,54);
 }
 d(-.4625,.7125,-.2875,.4625,.8875,.2875,54);
 for(const a of [-.3125,-.1,.1,.3125]){
  d(a-.05,.75,.2875,a+.05,.85,.325,29);
  d(a-.0125,.8,.325,a+.0125,.85,.3375,32);
 }
 for(const a of [-.775,.4625]){
  d(a,.825,-.25,a+.3125,.875,.2625,54);
  d(a,.775,.2375,a+.3125,.825,.2625,11);
 }
 // Rolled enamel hood with a thermometer and a stand-off grab rail.
 for(let i=0;i<8;i++){
  const half=.2875*Math.sqrt(1-((i+.5)/8)**2);
  d(-.45,.8875+i*.0375,-half,.45,.925+i*.0375,half,paint);
 }
 for(const a of [-.3625,.3125])d(a,.9625,.2625,a+.05,1,.35,11);
 d(-.3875,.9625,.35,.3875,1,.3875,54);
 d(-.05,1.0625,.1625,.05,1.15,.2375,29);
 d(-.0375,1.075,.2375,.0375,1.1375,.25,34);
 d(0,1.0875,.25,.0125,1.125,.2625,32);
 return appliance(s,d,'Gas grill',74,frame,seat,bay);
}

function propane(s,x,y,z,side,frame,seat,bay,reach){
 const d=pen(x,y,z,side);
 // The fuel is enclosed by the shell, with a red waist band, a brass
 // shutoff inside the handle guard and a rubber hose to the burner.
 d(-.125,.1125,-.1125,.125,.5,.1125,17);
 for(const [lo,hi,r,m] of [
  [0,.0625,.15,29],[.0625,.1125,.175,36],[.1125,.1625,.2,32],
  [.1625,.2875,.2125,34],[.2875,.425,.2125,32],[.425,.5125,.2125,34],
  [.5125,.5625,.2,34],[.5625,.6,.1625,34],[.6,.625,.1125,36]
 ])cylinder(d,0,lo,0,r,hi-lo,m,12);
 letters(d,'LP',0,.3125,.2125,.0125,41,1,.0125);
 for(const u of [-.1125,.0875])d(u,.6125,-.0625,u+.025,.7875,.0625,32);
 d(-.1125,.7625,-.0625,.1125,.7875,.0625,32);
 cylinder(d,0,.625,0,.0375,.1,55,6);
 d(-.0625,.7125,-.0375,.0625,.7375,.0375,32);
 d(.0375,.65,-.025,.15,.7,.025,55);
 // A slack loop below the valve clears the cart wheel and side tray.
 for(let i=0;i<10;i++){
  const a=.15+(reach-.15)*i/10,b=.15+(reach-.15)*(i+1)/10;
  const h=.65-.00375*i*(10-i),H=.65-.00375*(i+1)*(9-i);
  d(a,Math.min(h,H),-.025,b,Math.max(h,H)+.0375,.0125,37);
 }
 d(reach-.0375,.6875,-.025,reach,.825,.0125,37);
 return appliance(s,d,'Propane tank',27,frame,seat,bay);
}

function backyard(s,lot,plan,house,devices){
 const {id,side}=lot,back=side===0?-1:1,turn=side===0?2:0;
 const x=lot.x+plan.grill[0],z=lot.z+plan.grill[1];
 const deck=id===2&&house?.nodes.find(n=>n.tag==='Raised cedar deck');
 const y=deck?deck.bounds[4]*S:.3;
 const frame=deck?.frame,seat=deck?.seat??0,bay=deck?.bay??-1;
 const existing=id===4&&s.nodes.find(n=>n.tag==='Stainless four-burner barbecue');
 if(!deck&&!existing)platform(s,x,z,turn);
 const grill=existing||barbecue(s,x,y,z,turn,frame,seat,bay,[0,35,33,56,11][id]);
 const offset=existing?1.275:1.025,u=x-back*offset;
 const bottle=propane(s,u,y,z,turn,frame,seat,bay,offset-(existing ? .6375 : .55));
 devices.push({parts:[bottle,grill],propane:true,bounds:bottle.bounds,x:u+back*.125,y:y+.675,z,cloud:[x,y+1.1,z-back*.8],garage:false});
}

function boiler(s,x,y,z,side,frame,bay,height){
 const d=pen(x,y,z,side);
 for(const [lo,hi,r,m] of [
  [0,.1,.35,29],[.1,.35,.3125,11],[.35,.4,.35,54],[.4,1.35,.3375,34],
  [1.35,1.55,.3375,32],[1.55,1.75,.3375,34],[1.75,1.8125,.35,54],
  [1.8125,1.875,.3,36],[1.875,1.95,.1875,11],[1.95,height-.0625,.0875,36],
  [height-.0625,height,.1375,11]
 ])cylinder(d,0,lo,0,r,hi-lo,m,14);
 // Copper supply and relief, drain tap, burner louvers and pilot light.
 for(const a of [-.225,.1875]){
  d(a,1.8125,-.0375,a+.0375,2.15,0,24);
  d(a,2.1125,-.225,a+.0375,2.15,-.0375,24);
  d(a,2.15,-.225,a+.0375,height,-.1875,24);
  d(a-.0375,1.9875,-.075,a+.075,2.025,.0375,a<0?33:32);
 }
 d(-.15,.125,.275,.15,.35,.3375,56);
 for(let i=0;i<4;i++)d(-.1125,.15+i*.05,.3375,.1125,.175+i*.05,.35,36);
 d(-.1125,.525,.3125,.1125,.775,.375,11);
 d(-.0625,.625,.375,.0625,.725,.4,54);
 d(-.0375,.55,.375,.0375,.5875,.4,52);
 d(.125,.425,.2875,.25,.4875,.3625,55);
 d(.2,.3625,.325,.25,.425,.3625,24);
 d(.2,.2,.3125,.2375,.3625,.35,37);
 d(.15,.2,.3125,.2,.2375,.35,37);
 d(-.15,1.35,.3,.15,1.55,.35,32);
 letters(d,'GAS',0,1.3875,.35,.01875,41,1,.0125);
 return appliance(s,d,'Garage gas boiler',165,frame,0,bay);
}

function fuelCans(s,x,y,z,side,frame,bay){
 const d=pen(x,y,z,side),cans=[];
 for(const a of [-.2125,.2125]){
  d(a-.15,.05,-.1,a+.15,.3875,.1,17);
  d(a-.1625,0,-.1125,a+.1625,.4125,.1125,32);
  d(a-.1375,.4125,-.1,a+.1625,.4375,.1,32);
  for(const h of [.025,.3625])d(a-.175,h,-.125,a+.175,h+.0375,.125,29);
  for(const k of [-.0875,.05])d(a+k,.4375,-.0375,a+k+.0375,.55,.0375,32);
  d(a-.0875,.5125,-.0375,a+.0875,.55,.0375,32);
  cylinder(d,a+.1125,.4375,0,.05,.0625,31,6);
  d(a-.0875,.15,.1125,a+.0875,.3,.125,23);
  d(a-.0125,.1875,.125,a+.0125,.2875,.1375,29);
  d(a-.0125,.1625,.125,a+.0125,.175,.1375,29);
  const can=appliance(s,d,'Garage fuel can',19.5,frame,0,bay);
  can.spout=[x+(side===2?-1:1)*(a+.1125),y+.5,z];
  cans.push(can);
 }
 return cans;
}

function garage(s,lot,plan,house,devices){
 const {x,z,id,side}=lot,y=plan.floor;
 const frame=id===1?s.frames.find(f=>f.name==='Sweet Hollow carriage wing'):house;
 const u=x+plan.boiler[0],v=z+plan.boiler[1];
 const tank=boiler(s,u,y,v,side,frame,plan.bays[0],plan.height);
 const cans=fuelCans(s,x+plan.cans[0],y,z+plan.cans[1],side,frame,plan.bays[1]);
 // The single can under each house's workbench shares the vapour space.
 // A shot into its exposed fuel already has a fuse from the solver.
 for(const n of frame?.nodes||[]){
  if(n.tag!=='Garage petrol can'&&n.tag!=='Workshop petrol can'&&n.tag!=='Carriage house fuel can')continue;
  n.spout=[n.data.x,n.bounds[4]*S,n.data.z];
  cans.push(n);
 }
 devices.push({parts:[tank,...cans],x:u,y:y+1.35,z:v,cloud:[x+plan.flash[0],y+2.25,z+plan.flash[1]],garage:true});
}

// Enamel danger plate bolted to the street-facing rib of the oil can.
// Both the bolt pictogram and pilot lens leave with the damaged housing.
function warningPlate(s,x){
 const d=pen(x,7.85,6.3875,2);
 d(-.1625,-.2,0,.1625,.2,.025,29);
 d(-.15,-.1875,.025,.15,.1875,.0375,23);
 for(let j=0;j<8;j++){
  const u=.025-j*.0125,v=.1375-j*.01875;
  d(u-.05,v-.01875,.0375,u+.05,v,.05,56);
  d(-u-.05,-v,.0375,-u+.05,-v+.01875,.05,56);
 }
 d(-.1,-.025,.0375,.1,.025,.05,56);
 d(-.0375,-.1875,.0375,.0375,-.15,.05,52);
 for(const u of [-.1375,.1125])d(u,.15,.0375,u+.025,.175,.05,54);
 return s.add('trim',merge(stock(gauges(d.take(),'fixture'))),null,0,{tag:'Transformer high voltage plate'});
}

// Count only the tank end of a larger assembly. A nick in a climbing
// iron or the reflector of a patio heater cannot open the fuel jacket.
function jacketCells(n,bottom,top,back=Infinity){
 if(n.loose)return 0;
 let cells=0;
 for(const a of n.peek()){
  if(a[2]>=back||a[4]<=bottom||a[1]>=top)continue;
  cells+=(a[3]-a[0])*(Math.min(top,a[4])-Math.max(bottom,a[1]))*(Math.min(back,a[5])-a[2]);
 }
 return cells;
}

const centre=a=>[(a[0]+a[3])*S/2,(a[1]+a[4])*S/2,(a[2]+a[5])*S/2];

// Borrow the drawing only for this measurement. Part.peek() reuses its
// rows. Pick the largest fill at build time, the one nearest the breach
// on a live rack where several cylinders share a carrier.
function fuelPoint(n,hit){
 let best=null,score=Infinity;
 for(const a of n.peek())if(a[6]===17){
  const d=hit?distance2(a,hit.x*U,hit.y*U,hit.z*U):-count(a);
  if(d<score){best=a;score=d;}
 }
 return best&&centre(best);
}

function distribution(s,devices){
 // Standalone builds use the same pole and wire drawings as the court.
 if(!s.nodes.some(n=>n.tag==='Utility pole • transformer'))streetDetails(s,[]);
 const street=[],lines=[],bank=new Map(),bars=[],poles=[],wire=[];
 for(const n of s.nodes){
  const tag=n.tag,propane=tag==='Forklift propane tank • LP'||tag==='Propane terrace heater';
  if(tag==='Utility pole'||tag==='Utility pole • transformer'){
   const x=(n.bounds[0]+n.bounds[3])*S/2,p={x,links:[]};
   street.push(p);
   if(tag==='Utility pole')continue;
   Object.assign(p,{n,y:7.9,z:6.725,oil:jacketCells(n,cell(7.4),cell(8.375),cell(7.0625)),stamp:0});
   poles.push(p);
  }else if(tag==='Power line'&&n.bounds[2]===cell(6.2625))lines.push(n);
  else if(tag.startsWith('Transformer T')&&n.kind!=='slab'){
   const name=tag.split(' • ')[0];
   let p=bank.get(name);
   if(!p)bank.set(name,p={bank:true,links:[],parts:[]});
   if(n.kind==='tank')p.n=n;
   p.parts.push(n);
  }else if(tag==='Phase 2 • steel busbar and copper splice')bars.push(n);
  else if(n.dispenser||propane||tag==='Shed • explosive gasoline can'||
          tag==='Diner • six-burner commercial gas range'||tag==='Diner • twin-basket gas fryer'){
   const fill=fuelPoint(n);
   if(!fill)continue;
   const [x,y,z]=fill,q={parts:[n],x,y,z,local:true,bounds:n.bounds,pump:n.dispenser,propane};
   if(tag==='Propane terrace heater'){
    q.top=n.bounds[1]+cell(.875);
    q.jacket=jacketCells(n,0,q.top);
   }
   devices.push(q);
  }
 }
 for(const p of poles)p.parts=[warningPlate(s,p.x)];
 function link(n,a,b,points){
  if(!a||!b||a===b||!points.length)return;
  const span={n,a,b,points,cut:false};
  a.links.push(span);b.links.push(span);wire.push(span);
 }
 // Each pulse follows the actual sag of the street-side phase. Plain
 // masts pass it on, but have no charge of their own.
 for(const n of lines){
  const points=[];
  for(const [i,a] of n.peek().entries())if(i%6===3)points.push(centre(a));
  const clamp=x=>street.find(p=>Math.abs(p.x-x*S)<.1);
  link(n,clamp(n.bounds[0]),clamp(n.bounds[3]),points);
 }
 // The middle phase crosses the switchyard on three porcelain stacks.
 // Connect only neighbouring tanks whose bushings meet the same bar.
 const stations=[];
 for(const p of bank.values()){
  const fill=p.n&&fuelPoint(p.n);
  if(!fill)continue;
  [p.x,p.y,p.z]=fill;
  // The arc enters below the bushings. The lower oil charge breaks
  // separately, at the centre of the stock actually torn out.
  p.y+=.475;
  stations.push(p);poles.push(p);
 }
 for(const n of bars){
  const bar=n.peek().find(a=>a[6]===11);
  if(!bar)continue;
  const [x,y]=centre(bar),lo=bar[2]*S+.075,hi=bar[5]*S-.075;
  const at=z=>stations.find(p=>Math.abs(p.z-z)<1.5&&Math.abs(p.x-x)<.5);
  link(n,at(lo),at(hi),[[x,y,lo],[x,y,(lo+hi)/2],[x,y,hi]]);
 }
 return {poles,wire,arcs:[],active:[],total:0,fires:0};
}

export function hazards(s,lots){
 const devices=[];
 for(const lot of lots){
  const plan=plans[lot.id];
  if(!plan)continue;
  const house=s.frames.find(f=>cell(f.x)===cell(lot.x)&&cell(f.z)===cell(lot.z));
  backyard(s,lot,plan,house,devices);
  garage(s,lot,plan,house,devices);
 }
 // The streetworks casting installs reservoir.valve. Water.damage opens
 // the finite pressure main on a real cut and aims it from the torn cap.
 for(const [x,z] of [[-32,-7.125],[-2,-6.95],[29,-7.125],[-33,7.125],[3,7.125]]){
  let n=s.nodes.find(n=>n.pipe?.x===x&&n.pipe.z===z);
  if(!n){hydrant(s,x,z);n=s.nodes[s.nodes.length-1];}
  n.tag='Fire hydrant';
 }
 s.courtHazards={devices,...distribution(s,devices)};
}

function charge(s,x,y,z,r,at,id,owner){
 const a={x,y,z,r,at,type:0,ignite:true,seed:(Math.imul(id+1,31337)^at)>>>0,owner};
 s.bombs.push(a);
 return a;
}

// Cutting fuel and lighting it already install real charges. Use their
// detonation tick for the flame front without duplicating either blast.
// reaction() has no ignition flag. A traffic spill has the same radius
// but is a separate supply even if a wreck stops against a dispenser.
const fuelCharge=a=>a.type===0&&(a.r===2.45&&!a.ignite||a.r===2.66||a.r===2.85);
function fuelFuse(s,x,y,z,r,bounds){
 let first;
 for(const a of s.bombs){
  if(!fuelCharge(a)||first&&a.at>=first.at)continue;
  // Use the pre-cut shell for adjacent cans, even after it has vanished.
  if(bounds?distance2(bounds,a.x*U,a.y*U,a.z*U)===0:(a.x-x)**2+(a.y-y)**2+(a.z-z)**2<r*r)first=a;
 }
 return first;
}

// A second round can hit exposed liquid before the first fuse expires.
// The solver records each puncture. One vessel can only empty once.
function singleSupply(s,q){
 const n=q.parts[0];
 if(q.stamp===n.stamp)return;
 q.stamp=n.stamp;
 for(let i=s.bombs.length-1;i>=0;i--){
  const a=s.bombs[i];
  if(a===q.fuse||!fuelCharge(a)||distance2(q.bounds,a.x*U,a.y*U,a.z*U)>0)continue;
  if(a.owner&&!q.fuse.owner)q.fuse.owner=a.owner;
  s.bombs.splice(i,1);
 }
}

function surge(s,grid,p){
 if(p.spent)return;
 p.spent=true;
 if(p.n){
  const fuse=fuelFuse(s,p.x,p.y,p.z,p.bank?2.45:.64);
  p.at=fuse?.at??s.f+(p.bank?13:8);
  if(!fuse)charge(s,p.x,p.y,p.z,p.bank?2.5:2.65,p.at,p.n.id);
  s.emit(48,p.x,p.y,p.z,1.2,0);
  grid.active.push(p);
 }
 // Launch only onto live conductors. At the next clamp we test the
 // outgoing span again, so shooting it ahead of the arc stops the fault.
 let delay=2;
 for(const span of p.links){
  if(span.sent||span.cut)continue;
  span.sent=true;
  grid.arcs.push({span,forward:p===span.a,k:0,at:s.f+delay,stamp:span.n.loose?-1:span.n.stamp});
  if(p.bank)delay+=7;
 }
}

function conduct(s,grid){
 for(let i=grid.arcs.length-1;i>=0;i--){
  const arc=grid.arcs[i];
  if(arc.at>s.f)continue;
  const {span,forward,k}=arc,points=span.points;
  if(k===points.length){
   grid.arcs.splice(i,1);
   surge(s,grid,forward?span.b:span.a);
  }else{
   const point=points[forward?k:points.length-1-k];
   // A flash already past a blown clamp keeps going. A gap in front
   // of it stops the pulse on this span, before it reaches the relay.
   const stamp=span.n.loose?-1:span.n.stamp;
   if(span.cut&&stamp!==arc.stamp&&s.field.at(...point)?.owner!==span.n){
    grid.arcs.splice(i,1);
    continue;
   }
   s.emit(48,...point,.78,0);
   arc.at+=span.a.bank?5:3;
   arc.k++;
  }
 }
}

// Pressure in a closed garage vents upwards through the newly opened
// ceiling. Only loose stock in the plume receives the impulse. Intact
// joists, piers and upper storeys keep their normal bearing reactions.
function vent(s,x,y,z){
 for(const b of s.moves.bodies.values()){
  const dx=b.x-x,dz=b.z-z,dy=b.y-y;
  if(dy<.25||dy>5||b.kg>5000)continue;
  const pressure=1-(dx*dx+dz*dz+dy*dy*.45)/39;
  if(pressure<=0)continue;
  const push=Math.min(b.kg*18,19000)*Math.sqrt(pressure);
  if(b.sleep){wake(b);s.moves.awake++;}
  impulse(b,0,0,0,dx*.12*push,push,dz*.12*push);
 }
}

function pumpFuse(s,grid,q,n,fuse){
 if(!fuse){
  primePump(s,n,n.id*31337+s.f);
  fuse=fuelFuse(s,q.x,q.y,q.z,.55,q.bounds);
 }
 if(!fuse)return;
 n.lit=true;
 // The metered charge reaches this island's valve and steel throat.
 // Separate simultaneous sparks on the same return by a few ticks.
 if(fuse.r===2.66){
  fuse.r=2.03;
  let other;
  while((other=grid.active.find(a=>a.pump&&a.parts[0].frame===n.frame&&Math.abs(fuse.at-a.at)<5)))fuse.at=other.at+5;
 }
 return fuse;
}

// The cut is smaller than the ignition front. The next cylinder in
// the exchange rack can then light on its own fuse.
const bottleRadius=1.82;
function rupture(s,grid,q,n){
 if(n.spout)[q.x,q.y,q.z]=n.spout;
 const bottle=q.propane&&n===q.parts[0];
 let fuse=fuelFuse(s,q.x,q.y,q.z,.55,n===q.parts[0]?q.bounds:null);
 // A Zombies round opens just the outside sheet. Let the surviving
 // liquid catch at that breach, using the solver's wetness and fire rules.
 if(q.pump)fuse=pumpFuse(s,grid,q,n,fuse);
 else if(!fuse&&!n.loose&&!n.lit&&(q.local||n.spout||bottle)){
  const fill=fuelPoint(n,s.scars[s.scars.length-1]);
  if(fill){
   if(n.spout&&!q.garage)[q.x,q.y,q.z]=fill;
   s.ignite(...fill,.035,n.id*31337+s.f);
   fuse=fuelFuse(s,...fill,.1);
   if(bottle&&!fuse){q.stamp=n.stamp;return;}
  }
 }
 // A deep Zombies crater can take the entire LPG fill through the
 // painted shell. Only flash the released gas if the cut reached the
 // original fill centre. A loose cradle alone supplies no ignition.
 if(bottle&&q.local&&!fuse&&!n.lit&&n.stamp){
  const hit=s.scars[s.scars.length-1],{x,y,z}=q;
  if(hit&&hit.r>0&&hit.r<=.5&&(hit.x-x)**2+(hit.y-y)**2+(hit.z-z)**2<=hit.r**2&&
     (!s.water.surface.tiles.size||!s.water.surface.wet(x,y,z)))fuse=charge(s,x,y,z,bottleRadius,s.f+11,n.id);
 }
 // Keep the flash on the actual cut, including the lower end of a
 // propane cylinder and the riser behind a dispenser's display.
 if(fuse&&(bottle||q.pump)){
  if(bottle&&fuse.r===2.66)fuse.r=bottleRadius;
  q.fuse=fuse;q.x=fuse.x;q.y=fuse.y;q.z=fuse.z;
 }
 const {x,y,z}=q;
 q.start=s.f;
 if(q.local){
  // Loose cans have no piped supply. A blast that already consumed
  // them can throw burning spray but cannot feed another full charge.
  if(!fuse){
   if(n.loose||n.lit)q.at=-1;
   else q.stamp=n.stamp; // Wet stock can still catch on a later hit.
   if(n.loose)s.emit(44,x,y,z,.51,4,0,1,0);
   return;
  }
  q.at=fuse.at;
  q.dx=1.4;q.dy=5;q.dz=-.8;
  if(q.pump){
   const from=q.pump.from;
   const dx=from?x-from.x:n.frame.x-x,dz=from?z-from.z:n.frame.z-z;
   const scale=9/Math.max(1,Math.hypot(dx,dz));
   q.dx=dx*scale;q.dz=dz*scale;
  }
 }else{
  // One finite pocket of vapour per supply. The first blast is at the
  // vessel, the second lifts the roof or vents past the grill's hood.
  const [u,v,w]=q.cloud,dx=u-x,dy=v-y,dz=w-z;
  const scale=Math.min(4,11/Math.max(.1,Math.sqrt(dx*dx+dy*dy+dz*dz)));
  q.dx=dx*scale;q.dy=dy*scale;q.dz=dz*scale;
  q.hot=fuse?.at??s.f+7;
  // Allow the native eleven-tick fuel reaction to clear before the
  // cloud. A multi-bottle rack can still have liquid after the first pop.
  q.at=Math.max(s.f+(q.garage?36:28),q.hot+15);
  // Simultaneous strikes still have independent supplies. Space the
  // expensive roof cuts and full fireballs across solver steps.
  let other;
  while((other=grid.active.find(a=>a.cloud&&Math.abs(q.at-a.at)<6)))q.at=other.at+6;
  // A can that already blew out the lower bay vents some pressure.
  // Keep the full ceiling cut, without recutting as much of the floor.
  q.radius=q.garage?(fuse?4.45:4.8):bottle&&fuse?3.25:3.85;
  charge(s,u,v,w,q.radius,q.at,n.id,fuse?.owner);
 }
 s.emit(43,x,y,z,.74,0);
 grid.active.push(q);
}

function jet(s,x,y,z,dx,dy,dz){
 const e=s.emit(43,x,y,z,.78,2,dx,dy,dz);
 // The emitter is fixed. The renderer adds its velocity to each bead.
 if(e)e.vx=e.vy=e.vz=0;
}

function flash(s,grid,q){
 const {x,y,z,dx,dy,dz}=q,t=s.f-q.at;
 if(q.fuse&&s.f<=q.fuse.at)singleSupply(s,q);
 if(q.n){
  // Porcelain flash, downward jet of dielectric oil, then a rolling
  // flame over the split can. The ordinary blast supplies the shrapnel.
  if(t===-4)jet(s,x,y,z,1.2,-5.6,-3);
  if(t===0)s.emit(44,x,y,z,1.27,3,0,4,-2);
  if(t===11)s.emit(44,x,y+.35,z,.93,6,0,3,-1);
  return t>=11;
 }
 if(s.f===q.start+3)s.emit(43,x,y,z,.87,1,dx,dy,dz);
 if(q.local){
  // Follow a real flashback across the apron. Roll two low pockets
  // towards the next lit pump during its fuse, without further blasts.
  if(q.pump?.from&&(t===-12||t===-6)){
   const {x:u,z:w}=q.pump.from,a=t===-12?1/3:2/3;
   s.emit(44,u+(x-u)*a,.58,w+(z-w)*a,.76,4,dx,2,dz);
  }
  if(t===-4)jet(s,x,y,z,dx,dy,dz);
  if(t===0){
   // One pressure wave when the steel deck actually loses its bearings.
   const frame=q.pump&&q.parts[0].frame;
   if(frame?.failed&&!frame.flashed){
    frame.flashed=true;
    s.emit(45,x,y,z,.66,17,dx*.5,3,dz*.5);
   }else s.emit(44,x,y,z,.96,3,dx,dy,dz);
  }
  if(t===14)s.emit(44,x,y+.18,z,.57,4,0,2,0);
  return t>=14;
 }
 const [u,v,w]=q.cloud;
 if(s.f===q.hot)s.emit(44,x,y,z,.85,1,dx,dy,dz);
 if(s.f===q.hot+2)jet(s,x,y,z,dx,dy,dz);
 if(t===-6)jet(s,(x+u)/2,(y+v)/2,(z+w)/2,dx*.65,dy*.65,dz*.65);
 if(t===0){
  s.emit(45,u,v,w,q.garage ? .82 : .56,17,dx*.38,3,dz*.38);
  if(q.garage)vent(s,u,v,w);
  // A rack can pull a regulator off its hangers before the flash cuts
  // it. The exposed feed stays at the header. It needs a real flame
  // within reach, so losing a remote hanger alone cannot light the shop.
  for(const next of grid.devices){
   const n=next.parts[0];
   if(next.at||!n.loose||n.tag!=='Gas regulator • pressure dial and red shutoff')continue;
   if((next.x-u)**2+(next.y-v)**2+(next.z-w)**2<q.radius*q.radius)rupture(s,grid,next,n);
  }
 }
 if(t===16)s.emit(44,u,v+.38,w,q.garage ? .95 : .67,6,dx*.27,4,dz*.27);
 return t>=16;
}

function inspect(s,grid){
 for(const q of grid.devices){
  if(q.at)continue;
  for(const n of q.parts){
   if(!n.stamp&&!n.lit&&!s.fires.has(n.id))continue;
   if((q.local||q.propane&&n===q.parts[0])&&!n.lit&&q.stamp===n.stamp)continue;
   if(q.top&&!n.lit){
    q.stamp=n.stamp;
    if(jacketCells(n,0,q.top)>=q.jacket)continue;
   }
   rupture(s,grid,q,n);
   break;
  }
 }
 for(const p of grid.poles){
  if(p.spent)continue;
  if(p.n.lit||p.parts.some(n=>n.stamp)){
   surge(s,grid,p);
  }else if(!p.bank&&(p.n.loose||p.stamp!==p.n.stamp)){
   p.stamp=p.n.stamp;
   if(jacketCells(p.n,cell(7.4),cell(8.375),cell(7.0625))<p.oil)surge(s,grid,p);
  }
 }
 // The initiating hit can unseat its own clamp in the same tick.
 for(const span of grid.wire)if(span.n.loose||span.n.stamp)span.cut=true;
}

export function stepHazards({solver:s}){
 const grid=s.site.courtHazards;
 if(!grid)return;
 const active=grid.active??=[]; // Main Street also builds independently.
 // Fires spread during the six-tick burn pass. Between passes only a
 // new ignition or a physical edit needs to wake dormant appliances.
 if(s.total!==grid.total||s.changes.size||s.fires.size!==grid.fires||s.fires.size&&s.f%6===0){
  grid.total=s.total;
  inspect(s,grid);
  grid.fires=s.fires.size;
 }
 if(grid.arcs.length)conduct(s,grid);
 for(let i=active.length-1;i>=0;i--)if(flash(s,grid,active[i]))active.splice(i,1);
}
