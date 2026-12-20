// node runtime/test_grid.mjs · real native worlds and ray tests, no browser
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus,SHOCK_IMPULSE} from './colossus/physics.mjs';
import {MAPS,ACT,RANGE} from './colossus/rig.mjs';
import {FRONT_DURATION,waveRadius} from './colossus/timing.mjs';
import {perimeter} from './colossus/perimeter.mjs';
const twin=communityGames.find(g=>g.id===100);
let passes=0;
function check(test,result,details={}){
  assert.ok(result,test+' '+JSON.stringify(details));
  passes++;console.log('[PASS]',test,JSON.stringify(details));
}
const hit=(w,x,z)=>w.solver.field.ray(x,.5,z,0,-1,0,24);
function height(w,x,z){
  const q=hit(w,x,z);
  return q?.d!=null?.5-q.d:NaN;
}
function act(w,a){w.act({tick:w.tick+1,owner:1,seed:66103,...a});}
function run(w,n){
  for(let i=0;i<n;i++){
    w.step();
    if(i%8===7){w.snapshot();w.solver.effects.length=0;}
  }
}
function footprint(game){
  const p=MAPS[game.id],label=p.name+' / ';
  const w=new World(withColossus(game));
  const s=w.solver,site=s.site,stock=site.originalPlayArea;
  const old=[stock[0],stock[3],stock[2],stock[5]];
  const [x0,x1,z0,z1]=p.bounds;
  check(label+'nine equal cells cover exactly nine original play areas',
    p.sectors.length===9&&p.area===9*(old[1]-old[0])*(old[3]-old[2])&&
    p.width===3*(stock[3]-stock[0])&&p.depth===3*(stock[5]-stock[2])&&
    p.sectors.every(({i,box:[a,b,c,d],cx,cz})=>p.sector(cx,cz)===i&&(b-a)*(d-c)===p.area/9)&&
    site.playArea[0]===x0&&site.playArea[3]===x1&&site.playArea[2]===z0&&site.playArea[5]===z1,
    {original:old,width:p.width,depth:p.depth,area:p.area});
  check(label+'structural frames populate every district',site.districtCounts.every(c=>c>=4)&&
    site.districtCounts.reduce((a,b)=>a+b,0)===s.frames.length,{count:s.frames.length,distribution:site.districtCounts});
  check(label+'all scenery nodes outside the playable rectangle',perimeter(game.id).every(a=>
    a[3]/80<=x0||a[0]/80>=x1||a[5]/80<=z0||a[2]/80>=z1));
  check(label+'no 16-bit coordinate overflow in added buildings',
    s.nodes.slice(site.centralCount).every(n=>n.bounds.every(a=>Number.isFinite(a)&&a>=-32768&&a<32768)));
  run(w,40);
  check(label+'stable at rest',s.frames.every(f=>!f.pending)&&w.stats().kg===0&&w.stats().removed===0,{diff:w.stats().diff});
  let samples=0,voids=0,seams=0;
  function sample(x,z){samples++;if(!Number.isFinite(height(w,x,z)))voids++;}
  for(let x=x0+.53;x<x1;x+=2)for(let z=z0+.55;z<z1;z+=2)sample(x,z);
  check(label+'2 m coverage survey',voids===0,{samples,voids});
  for(const side of [-1,1])for(const offset of [-.025,0,.025]){
    for(let z=z0+.73;z<z1;z+=1){sample(side*p.w*.5+offset,z);seams++;}
    for(let x=x0+.73;x<x1;x+=1){sample(x,side*p.h*.5+offset);seams++;}
  }
  check(label+'rays on and immediately across all four seams',voids===0,{seams,voids});
  for(const a of [x0+.8,x1-.8])for(let z=z0+.71;z<z1;z+=.5)sample(a,z);
  for(const b of [z0+.8,z1-.8])for(let x=x0+.71;x<x1;x+=.5)sample(x,b);
  check(label+'solid waterfront at all four borders',voids===0,{voids});
  const sinks=[];
  for(const {cx:x,cz:z} of p.sectors){
    const y=height(w,x,z);
    act(w,{tool:ACT.STEP,x,y,z,dx:0,alt:true});
    sinks.push(+(y-height(w,x,z)).toFixed(3));
  }
  check(label+'every sector has deformable solid terrain',sinks.every(h=>h>3.15&&h<4.1),{sinks});
  check(label+'independent footprints balance',w.stats().diff===0&&w.state.colossus.stats.heavy===9);
}
function releaseWithoutFirstSlab(){
  const w=new World(withColossus(twin)),s=w.solver;
  const frame=s.frames.find(f=>f.extended&&f.floors>5),layer=frame.levels[0];
  const upper=frame.nodes.filter(n=>n.seat>0&&n.count&&!(n.kind==='slab'&&n.seat===1));
  const bottom=Math.min(...upper.map(n=>n.bounds[1]/80));
  const body=s.onRelease(upper,0,layer.support,layer),effect=s.effects.find(e=>e.k===4);
  check('Articulated collapse with lowest slab gone has a valid spatial sound source',
    body?.part?.group.parts.length>1&&effect&&[effect.x,effect.y,effect.z].every(Number.isFinite)&&
    Math.abs(effect.y-bottom)<.04,{y:effect?.y,bottom});
}
function overpressure(){
  const w=new World(withColossus(twin));
  const block=new Model().box([49.5,11.5,21.5],[50.5,12.5,22.5],1);
  const placed=w.place('test-weight',block,{mode:'free'});
  assert.ok(placed);
  const read=()=>w.bodies('test-weight')[0];
  act(w,{tool:ACT.BIRTH,x:0,y:0,z:22});
  check('Pressure waits until the front reaches a loose object',Math.abs(read().velocity[0])<.01);
  let tick=0;
  while(tick<=18&&read().velocity[0]===0){w.step();tick++;}
  const result=read(),v=result.velocity[0];
  check('Impulse launches a 2.6 t block once at 50 m horizontal offset',
    Math.abs(result.kg-2600)<.01&&v>60&&v<SHOCK_IMPULSE,{tick,v});
  w.step();
  const bounded=read(),expectedX=64*v/Math.hypot(...result.velocity);
  check('The native solver keeps its speed limit after the impulse',
    Math.abs(bounded.velocity[0]-expectedX)<.5&&bounded.velocity[0]>50&&Math.hypot(...bounded.velocity)<64.1,
    {v,x:bounded.velocity[0],expectedX});
  for(let i=0;i<3;i++)w.step();
  check('Pressure is not compounded per simulation step',Math.abs(read().velocity[0]-bounded.velocity[0])<.5,
    {v1:bounded.velocity[0],v4:read().velocity[0]});
}
function roadShock(seed){
  const w=new World(withColossus(twin)),s=w.solver;
  w.snapshot();
  run(w,24);
  const q=w.state.colossus;
  const before=s.nodes.filter(n=>n.parked&&!n.loose).length;
  act(w,{tool:ACT.BIRTH,x:0,y:height(w,0,22),z:22,seed});
  const receive=s.onImpact;
  let nonroad=0,road=0;
  s.onImpact=b=>{
    if(q.thrownCars.has(b)&&b.hit?.speed>4){
      if(b.hit.owner?.kind==='road')road++;
      else if(!b.hit.fatigue)nonroad++;
    }
    receive(b);
  };
  let airborne=0,invalid=0;
  for(let i=0;i<325;i++){
    w.step();
    for(const b of s.moves.bodies.values()){
      if(q.thrownCars.has(b)&&b.y>3&&b.vy>2)airborne=Math.max(airborne,b.y);
    }
    if(i%6===5){
      for(const e of s.effects){
        // Abrasion emits packed rows of seven values, not point events.
        if(e.k===24&&e.dust){
          if(e.dust.length%7||!e.dust.every(Number.isFinite))invalid++;
        }else if(![e.x,e.y,e.z,e.p].every(Number.isFinite))invalid++;
      }
      w.snapshot();s.effects.length=0;
    }
  }
  const st=q.stats,after=s.nodes.filter(n=>n.parked&&!n.loose).length;
  check('Pressure transfers parked vehicles to moving bodies without duplication',
    st.carsThrown>0&&before-after===st.carsThrown&&airborne>6,{before,after,thrown:st.carsThrown,peakWhileRising:airborne});
  check('Solid strikes stay separate from actual vehicle road contacts',
    st.carCrashes===nonroad&&st.carImpacts<=road&&nonroad+road>0&&w.stats().diff===0,
    {seed,road,other:nonroad,impacts:st.carImpacts,diff:w.stats().diff});
  check('Every sampled effect has finite position and intensity',!invalid,{invalid});
  const floating=s.nodes.filter(n=>n.count&&!n.loose&&!n.pinned&&n.bounds[1]<40&&
    ['prop','fixture','tree','awning'].includes(n.kind)&&Math.hypot(n.data.x,n.data.z-22)<72&&
    n.bounds[1]/80-height(w,n.data.x,n.data.z)>.6);
  check('Detached street objects do not hang above the crater rim',floating.length===0,{floating:floating.length});
  return st.carImpacts;
}
function vehicleDrop(){
  // A city-wide impulse can shatter every car against a building before
  // the first one reaches the road. Drop an intact, real vehicle in a
  // clear lane as an independent test of a hard road contact.
  const w=new World(withColossus(twin)),s=w.solver,q=w.state.colossus;
  const n=s.nodes.find(n=>n.parked&&n.carClass==='sedan'),stock=n.runs;
  const x=n.data.x,z=n.data.z;
  s.unpin(n);
  const car=s.add([{kind:'rubble',runs:stock,seat:0,bay:-1}]);
  q.thrownCars.add(car);
  car.y+=9;car.vy=-7;
  const start=car.y,stockImpact=s.onImpact;
  let hit=null;
  s.onImpact=b=>{
    if(b===car&&b.hit?.owner?.kind==='road'&&!hit){
      const h=b.hit;hit={x:h.x,z:h.z,v:h.speed,before:height(w,h.x,h.z)};
    }
    stockImpact(b);
  };
  for(let i=0;i<145&&!q.stats.carImpacts;i++)w.step();
  const sunk=hit?hit.before-height(w,hit.x,hit.z):0;
  check('Hard vehicle impacts excavate real road volume at the contact, with no duplicate mass',
    hit&&hit.v>7&&Math.hypot(hit.x-x,hit.z-z)<3.5&&sunk>.055&&q.stats.carImpacts===1&&
    q.fx.hits.vehicle>0&&w.stats().diff===0,{start,hit,sunk,impacts:q.stats.carImpacts,diff:w.stats().diff});
}
function airburst(){
  const w=new World(withColossus(twin)),s=w.solver;
  const x=0,z=22,level=height(w,x,z);
  act(w,{tool:ACT.BIRTH,x,y:96,z});
  run(w,11);
  check('High blast waits for the front to reach the street',Math.abs(level-height(w,x,z))<.1);
  check('No ground plume before excavation',w.state.colossus.fx.pressure?.soilAt==null);
  run(w,54);
  const depth=level-height(w,x,z);
  const aboveVoid=s.nodes.filter(n=>!n.loose&&n.count&&n.kind==='post'&&n.bounds[1]/80<.35&&
    Math.hypot(n.data.x-x,n.data.z-z)<41);
  check('High blast has a shallower crater and releases undermined supports',
    depth>4&&depth<7&&!aboveVoid.length&&w.stats().diff===0,{depth,unsupported:aboveVoid.length});
  const origin=w.state.colossus.fx.pressure;
  check('Ground plume is triggered by the first real crater tick',origin.soilAt>origin.start+11&&
    origin.soilAt===w.state.colossus.fx.scars[0].t&&origin.soilAt<=w.tick,{tick:origin.soilAt});
}
function edge(game,x,z,minimum){
  const p=MAPS[game.id],w=new World(withColossus(game));
  const y=height(w,x,z);
  const label=p.name+' / off-centre detonation / ';
  const before=height(w,-x,-z);
  act(w,{tool:ACT.BIRTH,x,y,z});
  run(w,24);
  const t=w.state.colossus.stats;
  const opposite=8-p.sector(x,z);
  check(label+'no early damage in opposite corner',t.sectorHits[opposite]===0&&t.wave===waveRadius(.4),{opposite,wave:t.wave});
  run(w,Math.ceil(60*FRONT_DURATION)-24+14);
  w.snapshot();
  const st=w.state.colossus.stats;
  check(label+'wave completes all 1080 m',RANGE===9*120&&st.wave===RANGE&&w.state.colossus.surge===null);
  check(label+'all sectors lose physical structure',st.sectorHits.every(h=>h>0)&&st.damage.every(n=>n>0&&n<=100)&&
    st.structuralReach>=minimum,{hits:st.sectorHits,damage:st.damage.map(v=>+v.toFixed(2)),farthest:st.structuralReach});
  check(label+'localised crater, distant road survives',y-height(w,x,z)>13&&Math.abs(height(w,-x,-z)-before)<.5,
    {depth:y-height(w,x,z)});
  check(label+'volume balance',w.stats().diff===0,{diff:w.stats().diff});
}
for(const game of [aftershock,twin])footprint(game);
releaseWithoutFirstSlab();
overpressure();
const landings=roadShock((1001*2654435761)>>>0)+roadShock(19413);
check('At least one naturally thrown parked vehicle makes a hard landing across the two blast trials',landings>0,{landings});
vehicleDrop();
airburst();
edge(aftershock,224,352,816);
edge(twin,-130,-150,387);
console.log('Nine-sector checks passed:',passes);
