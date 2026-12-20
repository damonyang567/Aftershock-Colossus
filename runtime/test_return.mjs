// node runtime/test_return.mjs
import assert from 'node:assert/strict';
import {rayBox,U} from '../aftershock-src/solid/runs.js';
import {humanLanding,walkEye,climbOffset} from './colossus/returnWalk.mjs';
import {createCameraController} from './src/camera.mjs';
let n=0;
function pass(name,ok,info={}){
 assert.ok(ok,name+' '+JSON.stringify(info));n++;console.log('[PASS]',name,JSON.stringify(info));
}
function scene(...stock){
 const boxes=stock.map(b=>[...b.map(v=>Math.round(v*U)),1]);
 const row=boxes.map(a=>({a}));
 return {table:{get:()=>row},ray(x,y,z,a,b,c,d){
   let hit=null;
   for(const r of boxes){
     const h=rayBox(r,x,y,z,1/(a||1e-12),1/(b||1e-12),1/(c||1e-12),d);
     if(h&&h.d<d){d=h.d;hit=h;}
   }
   return hit;
 }};
}
const road=[-20,-20,-20,20,0,20],g={x:0,z:0,yaw:0},bounds=[-15,15,-15,15];
const where=(...parts)=>humanLanding(scene(road,...parts),bounds,g);
const atCentre=where();
pass('Flat pavement keeps the original location',!atCentre.x&&!atCentre.y&&!atCentre.z);
const slot=where([.14,.04,-.37,.34,1.9,.37]);
pass('A pillar clipping the shoulder changes the spawn point',Math.hypot(slot.x,slot.z)>.56);
const lid=where([-2,1.81,-2,2,2.3,2]);
pass('A low ceiling forces a nearby outdoor landing',Math.max(Math.abs(lid.x),Math.abs(lid.z))>2&&lid.y===0);
const sealed=where([-20,1.28,-20,20,3.5,20]);
pass('No clearance in the whole disk returns the player above the roof',sealed.y===3.5);
const barrier=where([-3,0,.77,3,1.2,1.03]);
pass('A knee-high barrier does not get chosen as the first stride',barrier.z>1.03||barrier.z<-.32);
const narrow=humanLanding(scene([-.08,-20,-.08,.08,0,.08],[1,-20,-15,15,0,15]),bounds,g);
pass('A narrow isolated column is not accepted as a path',narrow.x>1);
const below=humanLanding(scene([-20,-20,-20,20,-17.7,20]),bounds,g);
pass('The real bottom of a repeated crater is usable',Math.abs(below.y+17.7)<1e-6);
const rim=humanLanding(scene(road),bounds,{x:-15,z:15,yaw:1});
pass('The restored player remains inside city limits',rim.x>=-14.6&&rim.z<=14.6);
const wall=where([-20,.1,1.2,20,3,1.31]);
pass('A thin wall cannot slip between body samples or be crossed',wall.z< -2.59,wall);
globalThis.time={now:0};
const walk=scene(road,[-8,0,0,8,1.125,12]);
const driver=ease=>{
 const ctrl=createCameraController({initialMapId:2,stageMod:{grid:walk},canvas:{width:800,height:600}});
 const c=ctrl.camState;Object.assign(c,{at:[0,1.75,-.06],easeClimb:ease,stepLift:0,fly:false,yaw:0});
 const frame=(dt=1/60)=>ctrl.stepMovement({now:1,rawDt:dt,dt,s:{status:{}}});
 return {c,frame,eye:()=>ctrl.buildCamera().at};
};
const a=driver(true),b=driver(false);
for(const q of [a,b]){q.c.keys.add('KeyW');q.frame();q.c.keys.clear();}
const rise=a.eye()[1]-1.75;
pass('The physics step is unchanged while the rendered lift is split across frames',a.c.at[1]===2.875&&a.c.at[1]===b.c.at[1]&&rise>0&&rise<.3,{rise});
pass('Default camera behaviour is unchanged without giant mode',b.eye()[1]===2.875);
a.c.paused=true;const hold=a.eye()[1];a.frame();a.c.paused=false;
pass('Pause holds the view exactly',a.eye()[1]===hold);
for(let j=0;j<49;j++)a.frame();
pass('The view settles exactly on the eye height',a.eye()[1]===a.c.at[1]&&a.c.stepLift===0);
for(const q of [a,b]){q.c.keys.add('Space');q.frame();q.c.keys.clear();q.frame();}
pass('Normal jump impulses bypass the climb filter',a.eye()[1]>2.9&&a.eye()[1]===b.eye()[1]);
const resting=walkEye({at:[1,2,3],stepLift:.7,fly:true});
pass('Flying ignores previous foot motion',resting[1]===2);
const results=[];
for(const hz of [20,30,60,90,120]){
 let carry=0;
 for(let j=0;j<hz/10;j++)carry=climbOffset(carry,1/hz,j===0?.83:0,true);
 results.push(carry);
}
pass('The response is independent of frame rate',Math.max(...results)-Math.min(...results)<1e-10,{results});
pass('Repeated close steps retain head clearance',climbOffset(.78,1/60,1.1,true)<=.93);
console.log('Return checks passed:',n);
