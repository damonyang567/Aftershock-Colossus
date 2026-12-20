// Uses the same packed solid spans, Standing grid and key-controller as
// the desktop game. No display surface or timeouts are needed.
import assert from 'node:assert/strict';
import {Standing} from '../aftershock-src/standing.js';
import {record} from '../aftershock-src/solid/packet.js';
import {createCameraController} from './src/camera.mjs';
import {walkEye,flightLanding} from './colossus/returnWalk.mjs';
globalThis.time={now:0};
let count=0;
function pass(description,ok,detail={}){
  assert.ok(ok,description+' '+JSON.stringify(detail));count++;
  console.log('[PASS]',description,JSON.stringify(detail));
}
function build(x=0,z=0,y=0){
  const grid=new Standing();
  const ctrl=createCameraController({initialMapId:2,stageMod:{grid},canvas:{width:1200,height:745}});
  const c=ctrl.camState;
  Object.assign(c,{at:[x,1.75+y,z],easeClimb:true,stepLift:0,fly:false,yaw:0});
  const edit=(id,...parts)=>grid.edit(id,parts.length?record(id,parts.map(a=>[
    ...a.slice(0,6).map(v=>Math.round(v*80)),a[6]||1])).data:null);
  const floor=()=>edit(0,[-25,-8,-25,25,0,25,1]);
  const move=(duration,hz,keys,heading=0)=>{
    c.keys=new Set(keys);c.yaw=heading;
    const points=[];
    for(let n=0;n<Math.ceil(duration*hz);n++){
      ctrl.stepMovement({now:1000*n/hz,rawDt:1/hz,dt:1/hz,s:{game:2,status:{colossus:{}}}});
      points.push([...c.at,walkEye(c)[1],c.vel[1]]);
    }
    return {points,point:points.at(-1),peak:Math.max(...points.map(p=>p[1])),low:Math.min(...points.map(p=>p[1]))};
  };
  return {grid,c,edit,floor,move};
}
for(const rate of [20,30,60,90,120]){
  const w=build();w.floor();
  w.edit(1,[-14,0,1.1,14,13,1.1125,25]);
  const push=w.move(.5,rate,['KeyW','ShiftLeft']);
  pass('Sprint stops at a 12.5 mm wall at '+rate+' fps',
    push.point[2]<=.864&&push.point[2]>.67&&push.peak===1.75,{end:push.point.slice(0,3)});
  const slide=w.move(.6,rate,['KeyW','KeyD']);
  pass('Diagonal input slides without climbing the wall at '+rate+' fps',
    slide.point[0]<-3&&slide.peak===1.75&&slide.point[2]<.87);
  w.edit(1);
  const hole=w.move(.62,rate,['KeyW']);
  pass('Demolished wall stops blocking on the same grid at '+rate+' fps',hole.point[2]>5);
  const j=build();j.floor();j.edit(1,[-1,2.17,-1,1,2.32,1,1]);
  const leap=j.move(1.6,rate,['Space']);
  pass('Neither head nor camera crosses the ceiling at '+rate+' fps',
    leap.peak+.165<=Math.round(2.17*80)/80+1e-8&&leap.peak>1.93&&leap.low>=1.75,{peak:leap.peak});
  const a=build();a.floor();a.edit(1,[-4,0,.8,4,.15,11,21],[-4,.15,1.8,4,.44,11,21]);
  const climb=a.move(.5,rate,['KeyW']);
  pass('A stepped sidewalk and its eased camera height at '+rate+' fps',
    climb.point[2]>3.9&&Math.abs(climb.point[1]-2.1875)<.001&&climb.points.every(p=>p[3]<=p[1]+1e-6));
  const ramp=build(0,-.8,-2.45);
  ramp.edit(0,[-5,-18,-5,5,-2.45,0,1],[-5,-18,0,5,-1.5375,1.5,1],
    [-5,-1.5375,0,5,-.95,1.5,2],[-5,-18,1.5,5,-.1,3,1],[-5,-.1,1.5,5,.15,3,21],
    [-5,-18,3,5,0,10,1]);
  const up=ramp.move(.78,rate,['KeyW']);
  pass('A mixed-material crater lip remains traversable at '+rate+' fps',
    up.point[2]>5&&up.peak<=1.91&&up.point[1]===1.75,{end:up.point.slice(0,3)});
}
{
  const w=build();w.floor();
  w.edit(1,[-4,0,1,-.385,9,2,25],[.385,0,1,4,9,2,25],[-.39,2.07,1,.39,9,2,25]);
  pass('A human fits through the actual doorway',w.move(.56,60,['KeyW']).point[2]>4);
  const b=build();b.floor();
  b.edit(2,[-3,0,1,-.22,3,1.05,1],[.22,0,1,3,3,1.05,1]);
  pass('A slit too narrow for shoulders is not a doorway',b.move(.56,60,['KeyW']).point[2]<1);
  const low=build();low.floor();low.edit(3,[-3,1.8,1,3,2.0,3,1]);
  const limb=low.move(.8,60,['KeyW']);
  pass('A low overhang cannot become a free lift',limb.point[2]<1&&limb.peak===1.75);
}
{
  const w=build();w.floor();
  const free=w.move(1.14,60,['Space']);
  pass('Open jump rises above a low curb',free.peak>3.46&&free.peak<3.7);
  const fall=build(0,0,25);fall.floor();
  fall.edit(6,[-3,3.87,-4,3,3.8825,4,7]);
  const result=fall.move(2.23,20,[]);
  pass('Falling onto a thin floor at low frame rate does not tunnel',Math.abs(result.point[1]-5.6375)<.0001);
  fall.edit(6);const down=fall.move(1,20,[]);
  pass('Losing a floor settles on the pavement',down.point[1]===1.75);
}
{
  const w=build();w.floor();
  const land=(x,y,z)=>flightLanding(w.grid,[-23,23,-23,23],[x,y,z],0);
  w.edit(1,[-5,4,-4,5,4.3,4,1]);
  const top=land(2,65,2),under=land(2,1.75,2),within=land(-2,3.77,2);
  pass('Flight lands on the local roof without changing streets',top[0]===2&&top[2]===2&&Math.abs(top[1]-6.05)<.01);
  pass('Flying below a canopy lands beneath it',under[1]===1.75);
  pass('Ending flight inside a slab resolves to the top plane',Math.abs(within[1]-6.05)<.01);
  w.edit(2,[-4,0,10,4,18,10.3,1]);
  const middle=land(0,4,10.14),side=land(0,3,9.96);
  pass('An embedded camera is not a floor',middle[1]===1.75&&Math.abs(middle[2]-10.15)>.38,{middle});
  pass('A close landing nudges the shoulder back on the same side',side[1]===1.75&&side[2]<9.763&&
    Math.hypot(side[0],side[2]-9.96)<.34,{side});
  const clamp=land(43,20,45);
  pass('Flight outside the city returns inside the nearest ward',clamp[0]===22.5&&clamp[2]===22.5);
}
{
  const w=build();w.floor();w.edit(2,[-3,0,1,3,1.22,4,31]);
  const walk=w.move(.35,60,['KeyW']);
  pass('Walking cannot step directly onto a high obstacle',walk.peak===1.75&&walk.point[2]<.8);
  const over=w.move(.29,60,['ShiftLeft','KeyW']);
  pass('A sprint can vault a car-height hood',over.point[2]>4.2&&over.peak>2.9&&over.peak<=3);
  const n=build(248,2);n.c.at[1]=1.91;
  pass('No fall through the sea outside the playable land',n.move(1.05,60,[]).point[1]===1.75);
}
console.log('Human control checks passed:',count);
