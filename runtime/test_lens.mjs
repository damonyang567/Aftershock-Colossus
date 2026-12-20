import assert from 'node:assert/strict';
import {StreetLens} from './colossus/streetLens.mjs';
import {movingSight} from './colossus/movingSight.mjs';
import {writeRun} from '../aftershock-src/solid/runs.js';
import {MAPS} from './colossus/grid.mjs';
let tests=0;
function test(label,value,detail={}){
 assert.ok(value,label+JSON.stringify(detail));console.log('[PASS]',label,JSON.stringify(detail));tests++;
}
const noSky=()=>false,bounds=MAPS[2].bounds;
let elevation=-14.8;
const road={ray(x,y,z,u,v,w,d){
  if(v===-1&&y>elevation&&y-elevation<d)return {d:y-elevation};
  return null;
}};
const lens=new StreetLens(),g={x:5,y:-14.8,z:12,yaw:2.95},cam={fov:1.05};
const view=(az=0,sky=noSky,dt=1/60)=>lens.frame(cam,g,road,sky,bounds,az,dt,.02);
test('The preset is dormant until chosen',!view()&&lens.info()===null);
lens.toggle();const saved={...g};
test('Initial lens at standing height on the crater floor',view()&&Math.abs(cam.at[1]-elevation-1.81)<.06);
assert.deepEqual(g,saved);
const first=lens.info();
g.x+=6;g.z-=9;view();
test('A short walk tracks the body from the same point',lens.info().cuts===1&&first.anchor.every((x,j)=>x===lens.info().anchor[j]));
const c=[...cam.at];
view(.41);
test('Orbit changes the seat without modifying the player',Math.abs(cam.at[0]-c[0])>1&&g.x===11);
elevation=-17.7;view(.41);
test('Road collapse beneath the camera triggers a new seat',Math.abs(cam.at[1]-elevation-1.81)<.06);
for(let j=0;j<50;j++)lens.zoom(-1);
test('Near limit',lens.distance===32);
for(let j=0;j<50;j++)lens.zoom(1);
test('Far limit',lens.distance===106);
lens.reset();lens.toggle();elevation=0;
let cases=0,heights=0;
for(const plan of Object.values(MAPS)){
 const [l,r,t,b]=plan.bounds;
 for(const x of [l+5,.5,r-5])for(const z of [t+5,.5,b-5]){
  for(let j=0;j<18;j++){
   Object.assign(g,{x,z,y:0,yaw:j*Math.PI/9});lens.reset();lens.toggle();
   assert.ok(lens.frame(cam,g,road,noSky,plan.bounds,0,1/60,0));
   assert.ok(plan.contains(cam.at[0],cam.at[2])&&cam.at[1]>=1.8);
   const d=Math.hypot(cam.at[0]-x,cam.at[2]-z);
   const high=Math.atan2(60-cam.at[1],d)-cam.pitch;
   const low=Math.atan2(-cam.at[1],d)-cam.pitch;
   if(high<=cam.giantFov/2&&low>=-cam.giantFov/2)heights++;
   cases++;
  }
 }
}
test('Every map and all sampled directions stay in bounds',
  [2,100,103].every(id=>MAPS[id])&&cases===Object.keys(MAPS).length*9*18,{cases});
test('Default distance fits the complete standing height',cases===heights,{heights});
// The next scenario uses the Meridian road fixture. Preserve the original
// southeast Twin Spires test point regardless of the last map iterated.
Object.assign(g,{x:MAPS[100].limits[1],y:0,z:MAPS[100].limits[3],yaw:17*Math.PI/9});
assert.ok(MAPS[2].contains(g.x,g.z));
lens.reset();lens.toggle();
test('A sealed street falls back to follow view',!view(0,()=>true)&&lens.info().anchor===null);
test('Recovery waits briefly and then selects a clear curb',!view()&&view(0,noSky,.4));
lens.toggle();
test('Leaving street view clears anchors',lens.info()===null&&lens.cuts===0);
const block=new Uint32Array(8);
writeRun(block,0,[-320,-260,-20,-32,260,20,1]);
writeRun(block,4,[32,-260,-20,320,260,20,1]);
const stage={poses:new Float32Array(32)};
const state={parts:new Map([[1,{id:1,raw:block}]]),bounds:new Float32Array([0,0,0,0,0,1.8,15,5.3])};
const sees=movingSight(state,stage),toward=[0,0,1];
stage.poses.set([1,0,0,0,0,1,0,0,0,0,1,0,0,1.8,15,1],16);
test('A gap between two moving panels stays visible',!sees([0,1.8,0],toward,50)&&sees([1.8,1.8,0],toward,50));
test('A panel behind the giant does not cover it',!sees([1.8,1.8,0],toward,12));
stage.poses.set([0,0,1,0,0,1,0,0,-1,0,0,0,0,1.8,15,1],16);
test('A rotated panel is tested in its local frame',!sees([1.8,1.8,0],toward,50)&&sees([0,1.8,0],toward,50));
state.parts.clear();
test('Retired bodies cannot obstruct the street',!sees([0,1.8,0],toward,50));
let busy=false;
const guard=new StreetLens(()=>busy);guard.toggle();
const frame=()=>guard.frame(cam,g,road,noSky,bounds,0,1/60,0);
frame();busy=true;
for(let j=0;j<6;j++)frame();
test('A fleeting obstruction does not force an instant cut',guard.info().cuts===1&&guard.info().anchor);
for(let j=0;j<6;j++)frame();
test('A persistent cover is not mistaken for clear sight',guard.info().interruptions===1&&guard.info().anchor===null);
busy=false;for(let j=0;j<24;j++)frame();
test('Camera returns as soon as another curb is clear',guard.info().cuts===2&&guard.info().anchor);
console.log('Street lens checks passed:',tests);
