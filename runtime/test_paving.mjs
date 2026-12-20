// Reproduce with node runtime/test_paving.mjs from the game directory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {World} from '../aftershock-src/solid/index.js';
import {U} from '../aftershock-src/solid/runs.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus,CRATER_DEPTH,CRATER_RADIUS} from './colossus/physics.mjs';
import {excavate,stampPitch} from './colossus/terrain.mjs';
import {ACT} from './colossus/rig.mjs';
const game=communityGames.find(g=>g.id===100);
let passes=0,seed=781361;
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function check(name,test,detail={}){
 assert.ok(test,name+' '+JSON.stringify(detail));passes++;console.log('[PASS]',name,JSON.stringify(detail));
}
function height(s,x,z){
 const a=s.field.ray(x,.5,z,0,-1,0,24);
 return a?.d!=null?.5-a.d:NaN;
}
const fresh=()=>new World(withColossus(game));
const rows=r=>r.reduce((n,p)=>n+p.count,0);
check('Pitch choices use exact integer cells and nested grids',
 [0.2,.9,1.7,3.6,15,60].every((r,i)=>stampPitch(r,r)===[5,10,20,40,80,120][i])&&stampPitch(3.72,5.78,true)===20);
function checkIndex(){
 const w=fresh(),roads=w.state.colossus.roads;
 let n=0,references=0,returned=0;
 for(let i=0;i<480;i++){
  const x=(rnd()-.5)*390*U,z=(rnd()-.5)*390*U,rx=(i%12?rnd()*8:77)*U,rz=(i%12?rnd()*8:77)*U;
  const less=roads.near(x-rx,x+rx,z-rz,z+rz);
  const intersect=p=>{
   const a=p.bounds;
   return a[0]<x+rx&&a[3]>x-rx&&a[2]<z+rz&&a[5]>z-rz;
  };
  const relevant=roads.filter(intersect).map(p=>p.id);
  assert.deepEqual(less.filter(intersect).map(p=>p.id),relevant);
  assert.equal(new Set(less).size,less.length);
  n+=relevant.length;references+=roads.length;returned+=less.length;
 }
 check('Ordered lookup matches a full scan including negative coordinates and oversized stamps',n>480&&returned<references*.25,{n,returned,references});
}
checkIndex();
const impacts=[];
for(let i=0;i<100;i++){
 const foot=i%7===0,across=(i%3===0?64:i%3===1?-64:0),base=i%4===0?-64:9.5;
 const rx=foot?3.72:.53+3.1*rnd();
 impacts.push({x:across+6*rnd()-3,z:base+7*rnd()-3.5,rx,rz:foot?5.78:rx,
  depth:foot?(i%2?1.24:1.85):rx*.32,yaw:6.28*rnd(),foot,level:-.01*i});
}
function drive(indexed){
 const world=fresh(),s=world.solver,parts=world.state.colossus.roads;
 const roads=indexed?parts:parts.slice(),history=[];
 for(const p of impacts){
  const n=excavate(s,roads,p);
  assert.ok(n>=0);history.push(n);
 }
 const h=createHash('sha256');
 for(const p of roads)h.update(JSON.stringify([p.id,p.loose,p.runs]));
 return {history,rows:rows(roads),hash:h.digest('hex'),diff:world.stats().diff};
}
const a=drive(true),b=drive(false);
check('One hundred overlapping stamps cut identical cells and materials on both paths',a.hash===b.hash&&a.rows===b.rows&&a.history.every((n,i)=>n===b.history[i]),{hash:a.hash,rows:a.rows});
check('No duplicate volume or drift across district boundaries',a.diff===0&&b.diff===0&&a.history.filter(n=>n>0).length>45);
function stack(){
 const world=fresh(),s=world.solver,roads=world.state.colossus.roads;
 const x=0,z=22,pit={x,z,rx:CRATER_RADIUS,depth:CRATER_DEPTH,blast:true};
 const start=height(s,x,z),cut=excavate(s,roads,pit),first=height(s,x,z),size=rows(roads);
 check('Real central crater reaches nominal depth',first<start-14&&first>start-15.7&&cut>0,{start,first});
 const again=excavate(s,roads,pit),more=rows(roads)-size;
 check('Identical repeated crater leaves the geometry and volume unchanged',again===0&&more===0,{again,more});
 let y=first;
 for(let i=0;i<20;i++){
  const p={x,z,rx:3.72,rz:5.78,level:y,depth:1.24,foot:true,yaw:i*.3};
  excavate(s,roads,p);
  const next=height(s,x,z);
  assert.ok(Number.isFinite(next)&&next<=y+1e-6&&next>=-17.701);
  y=next;
 }
 check('Repeated steps only deepen the floor, stop at bedrock and preserve volume',y<-17.68&&world.stats().diff===0,{first,y,diff:world.stats().diff});
}
stack();
function volley(){
 const w=fresh(),s=w.solver,q=w.state.colossus;
 w.snapshot();
 for(let i=0;i<6;i++)w.step();
 check('A quiet map starts with ordinary rigid contact',!s.barrage&&!s.volleyEnd);
 w.act({owner:1,seed:19413,tool:ACT.BIRTH,tick:w.tick+1,x:0,y:0,z:22});
 let full=0,awake=0;
 for(let i=0;i<580;i++){
  w.step();if(i%6===5){w.snapshot();s.effects.length=0;}
  if(s.barrage)full++;awake=Math.max(awake,s.moves.awake);
 }
 const h=q.crowd.summary().hits;
 check('Barrage only activates under physical load and the wave reaches all districts',full>0&&full<580&&s.volleyEnd===306&&q.stats.wave===1080&&q.stats.sectorHits.every(n=>n>0),{full,awake,quiet:!s.barrage});
 check('Vehicle crashes against structures or other rigid bodies produce contact sparks',q.stats.carsThrown>0&&q.stats.carCrashes>0&&q.fx.hits.metal>0,
  {cars:q.stats.carsThrown,crashes:q.stats.carCrashes,metal:q.fx.hits.metal});
 check('Launched stock hits people and ground while pressure reaches bystanders',q.fx.hits.landing>0&&h.wave>0&&h.debris+h.vehicle+h.collapse>0&&w.stats().diff===0,
  {dents:q.stats.carImpacts,landings:q.fx.hits.landing,people:h,diff:w.stats().diff});
}
volley();
console.log('Paving checks passed:',passes);
