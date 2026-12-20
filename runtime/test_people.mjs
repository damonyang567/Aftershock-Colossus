// Reproduce with node runtime/test_people.mjs. Uses the local solid solver.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {PERSON as P,PEOPLE_COUNT,PERSON_ROW} from './colossus/peopleState.mjs';
import {samplePerson,packPose,stride} from './colossus/peoplePose.mjs';
import {ACT,encodePose,newPose,MAPS,RANGE} from './colossus/rig.mjs';
const twin=communityGames.find(g=>g.id===100);
const make=(game=twin)=>new World(withColossus(game));
const crowd=w=>w.state.colossus.crowd;
let passed=0;
function check(name,value,details={}){
  assert.ok(value,name+' '+JSON.stringify(details));
  console.log('[PASS]',name,JSON.stringify(details));passed++;
}
function ticks(w,n){
  for(let i=0;i<n;i++){
    w.step();
    if(i%6===5){w.snapshot();w.solver.effects.length=0;}
  }
}
function action(w,data){w.act({owner:1,seed:(1003*2654435761)>>>0,tick:w.tick+1,...data});}
function locate(c,id,x,z,y=0){
  const p=c.people[id];
  Object.assign(p,{x,y,z,until:60,state:P.WAIT,immune:0,goal:-1,from:-1,hit:false,scared:0});
  c.reindex();return p;
}
function intro(game){
  const w=make(game),c=crowd(w),n=PEOPLE_COUNT[game.id],plan=MAPS[game.id],label=plan.name+' ';
  const people=c.people,first=c.summary(),loc=people.map(p=>[p.x,p.z]);
  check(label+'all nine wards populated',people.length===n&&first.initial.every(v=>v>=20),{count:n,distribution:first.initial});
  check(label+'unique sidewalk starting places',new Set(loc.map(p=>p.join('/'))).size===n&&people.every(p=>{
    const h=w.solver.field.ray(p.x,2.18,p.z,0,-1,0,2.6);
    return plan.contains(p.x,p.z)&&h?.owner?.kind==='road'&&Math.abs(p.y-2.18+h.d)<.01&&
      !w.solver.field.ray(p.x,p.y+.15,p.z,0,1,0,6.6);
  }));
  ticks(w,135);
  const moved=people.filter((p,i)=>Math.hypot(p.x-loc[i][0],p.z-loc[i][1])>1).length;
  check(label+'ordinary pedestrian flow without damage',moved>n*.72&&c.totalHit===0&&w.stats().diff===0,{moved});
  const [x,,z]=plan.entry;
  action(w,{tool:ACT.ALERT,x,y:0,z});const a=c.summary();
  check(label+'danger reaches only the nearby crowd',a.states[P.ALERT]>20&&a.fleeing<n&&a.hits.wave===0,{alert:a.fleeing});
  ticks(w,52);const b=c.summary();
  check(label+'reaction delay followed by escape',b.states[P.FLEE]>20&&b.warned===1&&b.evaded<n,{running:b.states[P.FLEE]});
  const frame=c.pack(),m=new Float32Array(n*stride);
  for(let i=0;i<n;i++)packPose(m,i*stride,samplePerson({},frame.data,i*PERSON_ROW,1,frame.tick,true),frame.tick/60);
  check(label+'finite articulated poses and distinct outfits',m.every(Number.isFinite)&&
    new Set(people.map(p=>m[p.id*stride+256])).size>9&&frame.data.length===n*PERSON_ROW);
  action(w,{tool:ACT.BIRTH,x,y:0,z});
  const early=c.summary();
  check(label+'outer wards do not fall before the pressure front',early.hits.wave>0&&early.hits.wave<n*.33&&
    people.filter(p=>p.lastWave).every(p=>Math.hypot(p.x-x,p.z-z)<28.1),{firstBand:early.hits.wave});
  ticks(w,36);const mid=c.summary();
  check(label+'pressure wave moves pedestrians away',mid.hits.wave>early.hits.wave&&mid.states[P.AIR]>18&&
    people.some(p=>p.y>1.9&&p.roll>1&&p.vx*(p.x-x)+p.vz*(p.z-z)>0),{hits:mid.hits.wave,air:mid.states[P.AIR]});
  ticks(w,420);const after=c.summary();
  check(label+'one impulse per walker per wave',after.hits.wave<=n&&people.every(p=>p.lastWave||p.offMap)&&
    w.state.colossus.stats.wave===RANGE,{hits:after.hits});
  check(label+'recovery and finite positions after collapse',after.recovered>0&&people.every(p=>[p.x,p.y,p.z,p.yaw,p.roll].every(Number.isFinite))&&
    w.stats().diff===0,{recovered:after.recovered,affected:after.affected,diff:w.stats().diff});
}
function shielding(){
  const w=make(),c=crowd(w);
  const closed=locate(c,0,0,35),clear=locate(c,1,0,5);
  const wall=w.place('screen',new Model().box([-2,.32,27],[2,4,27.45],1));
  assert.ok(wall);c.beginBlast(0,0,20);c.wave(18);
  check('Solid shield at equal radius',closed.shelter<clear.shelter&&closed.vy<clear.vy*.55,
    {behind:closed.vy,open:clear.vy});
  const old=c.hits.wave;c.wave(18);
  check('Repeated front is idempotent',c.hits.wave===old);
  const m=new Float32Array(stride),p={},r=c.pack();
  for(const state of [P.AIR,P.DOWN,P.RECOVER,P.SHELTER]){
    r.data[10]=state;r.data[11]=Math.PI*.5;r.data[12]=.34;
    samplePerson(p,r.data,0,1,r.tick,true);packPose(m,0,p,1);
    check('Rotated pose remains near pavement, state '+state,m.every(Number.isFinite)&&
      Math.abs(m[16+13]-m[4*16+13])<.45&&m[16+13]>=p.y&&m[4*16+13]>=p.y);
  }
}
function stamp(){
  const w=make(),c=crowd(w);
  const inside=locate(c,0,0,20),edge=locate(c,1,0,29),high=locate(c,2,0,20,8),beyond=locate(c,3,0,34);
  action(w,{tool:ACT.STEP,x:0,y:0,z:20,dx:0,alt:true});
  check('Heavy stomp has direct, peripheral and warning zones',inside.hit&&edge.hit&&inside.force>edge.force&&
    !high.hit&&!beyond.hit&&beyond.state===P.FLEE,{direct:inside.force,edge:edge.force,above:high.hit});
  ticks(w,115);
  check('Footprint and landing follow deformed ground',inside.state===P.DOWN&&Math.abs(inside.y-
    (.55-w.solver.field.ray(inside.x,.55,inside.z,0,-1,0,21).d))<.15&&w.stats().diff===0,{x:inside.x,y:inside.y,z:inside.z});
  const p=locate(c,4,4.37,48);
  action(w,encodePose(newPose(0,0,42)));action(w,encodePose({...newPose(0,0,54),run:true}));
  check('Swept leg contact between poses',p.hit&&c.hits.body>0,{body:c.hits.body});
  const near=locate(c,5,1,-26),far=locate(c,6,1,-42);
  w.impact([0,.1,-26],2.5);
  check('Stock explosive tools use their own radius',near.hit&&!far.hit&&c.hits.explosion>0);
}
function collapse(){
  const w=make(),s=w.solver,c=crowd(w);
  const f=s.frames.find(f=>f.extended&&f.floors>5),layer=f.levels[0];
  const upper=f.nodes.filter(n=>n.seat>0&&n.count),slab=upper.find(n=>n.seat===1&&n.kind==='slab');
  const {x,z}=slab.data;
  for(const n of f.nodes.filter(n=>n.seat<=0&&n.count)){
    const lost=n.data.cells,kg=n.data.kg;s.edit(n,[]);
    s.burnt+=lost;s.total+=lost;s.detachedKg+=kg;s.fallen+=lost;
  }
  const p=locate(c,0,x,z,.15),side=locate(c,1,x+15,z,.15),over=locate(c,2,x,z,slab.data.y+f.floors*5);
  const b=s.onRelease(upper,0,layer.support,layer),start=b.y;
  check('Intact floor released from rest',b.kg>50000&&!c.overlaps(p,b)&&!p.hit,{floor:f.name,kg:b.kg});
  const fx=w.state.colossus.fx,edge=fx.dust.find(v=>!v.landing);
  check('First dust originates on the actual lower slab',!!edge&&Math.abs(edge.y-slab.bounds[1]/80)<.02&&
    Math.abs(edge.x-x)+Math.abs(edge.z-z)<.05&&edge.rx>3&&edge.rz>3&&!fx.hits.floorHit,{edge});
  ticks(w,18);
  check('Air gap below falling slab does not count as contact',!p.hit&&b.y<start&&!c.overlaps(p,b));
  check('Only the person beneath the released slab looks up before contact',
    p.state===P.ALERT&&side.state===P.WAIT&&over.state===P.WAIT&&c.roofWarnings===1&&!c.hits.collapse,
    {tick:w.tick,alerts:c.roofWarnings,drop:start-b.y});
  for(let i=18;i<100&&!p.hit;i++)ticks(w,1);
  check('Contact follows actual falling structure',c.hits.collapse>0&&p.hit&&p.state===P.AIR&&
    !side.hit&&!over.hit&&w.stats().diff===0,{tick:w.tick,drop:start-b.y,side:side.hit,above:over.hit,diff:w.stats().diff});
  const contact=w.tick;
  for(let j=0;j<70&&!fx.hits.floorHit;j++)ticks(w,1);
  const landing=fx.dust.find(v=>v.landing);
  check('The landing plume follows a later physical contact',!!landing&&landing.t>contact&&landing.y<.4&&
    Math.abs(landing.x-x)<=edge.rx+.5&&Math.abs(landing.z-z)<=edge.rz+.5&&w.stats().diff===0,{contact,landing});
}
function fragment(){
  const w=make(),s=w.solver,c=crowd(w);
  const box=new Model().box([-2,9,18],[2,12,22],1);
  const piece=w.place('falling block',box,{mode:'free',velocity:[0,-7,0]});
  const p=locate(c,0,0,20),side=locate(c,1,7,20);
  assert.ok(piece);
  for(let i=0;i<100&&!p.hit;i++)ticks(w,1);
  check('Loose solid debris can strike a pedestrian',p.hit&&c.hits.debris>0&&!side.hit,{tick:w.tick,hit:c.lastHit});
  const car=w.place('vehicle contact',new Model().box([-1,.28,-27],[1,1.72,-24],2),{mode:'free',velocity:[0,0,17]});
  assert.ok(car);
  const b=[...s.moves.bodies.values()].find(b=>b.units.some(u=>u.object==='vehicle contact'));
  w.state.colossus.thrownCars.add(b);
  const right=locate(c,3,0,-23.75);
  c.moving();
  check('Vehicle contact distinguished from loose debris',right.hit&&c.hits.vehicle>0&&c.lastHit.cause==='vehicle');
}
collapse();fragment();stamp();shielding();intro(twin);intro(aftershock);
console.log('Passed '+passed+' street checks.');
