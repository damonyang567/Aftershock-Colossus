// node runtime/test_campus_rubble.mjs
import assert from 'node:assert/strict';
import {Space} from '../aftershock-src/solid/space.js';
import {BedView} from '../aftershock-src/solid/cover.js';
import {writeRun,box} from '../aftershock-src/solid/runs.js';
import {surfaceY} from './colossus/districtGrains.mjs';
import {LooseGround} from './campus/looseGround.mjs';
import {campusFooting} from './campus/rubbleWalk.mjs';
import {walkDistrict} from './colossus/humanMotion.mjs';

let checks=0;
const check=(name,ok,data={})=>{assert.ok(ok,name+' '+JSON.stringify(data));checks++;console.log('[PASS]',name,JSON.stringify(data));};
const state={parts:new Map(),bounds:new Float32Array(16)};
const stage={poses:new Float32Array(64),deposits:new BedView(true)};
stage.deposits.piles.wide=2;
const q=new LooseGround(state,stage);
const ground=new Space();ground.insert([box(-30,-4,-30,30,0,30,1)],1);
const scene=campusFooting(ground,q);
const g={x:0,y:0,z:0,yaw:0},bounds=[-30,30,-30,30];
function pose(id,x,y,z,angle=0){
 const c=Math.cos(angle),s=Math.sin(angle);
 stage.poses.set([c,s,0,0,-s,c,0,0,0,0,1,0,x*.5,y*.5,z*.5,1],id*16);
 state.bounds.set([x*.5,y*.5,z*.5,8],id*4);
}
function part(id,w,h,d){
 const raw=new Uint32Array(4);
 writeRun(raw,0,box(-w/4,-h/4,-d/4,w/4,h/4,d/4,6));
 state.parts.set(id,{id,raw});
}
function bed(x,z,low,top){
 const i=Math.floor(2*x)+2048,j=Math.floor(2*z)+2048;
 const a=(i>>2)|((j>>2)<<10)|(6<<20)|((i&3)<<26)|((j&3)<<28);
 return [a,surfaceY(low/2)|(surfaceY(top/2)<<16),0];
}
function body(x,y,z){
 return {at:[x,y+1.75,z],vel:[0,0,0],yaw:0,stepLift:0};
}
function step(c,dx=0,dz=0){
 const grid=scene.walk(c,Math.hypot(dx,dz),1/60);
 walkDistrict(c,grid,dx,dz,1/60,false,false,103);
}
const start=scene.leave(bounds,g);
check('Undamaged streets keep the static position',start.x===0&&start.z===0&&start.y===0);
part(1,3,.4,5);pose(1,0,1.73,0,-.075);q.locate(0,0,0);
check('A tilted plate at eye level is occupied',!q.free(0,0,.08,1.71,1.79));
check('Indoor visits reject an occupied spot and allow another one',!scene.room(0,0,0,0)&&scene.room(4,0,0,0));
const high=scene.touchDown([0,1.75,0],[0,8,0]);
check('Flight lands on a tipped slab before the road below',high[1]>3.65&&high[1]<3.71,high);
q.locate(0,0,0);
check('Open ground inside its broad-phase sphere remains free',q.free(1.84,0,.15,.3,2));
const safe=scene.leave(bounds,g);
check('Leaving the giant clears the live plate',q.free(safe.x,safe.z,.22,safe.y+.013,safe.y+1.91)&&Math.hypot(safe.x,safe.z)<4.5,safe);
pose(1,0,2.74,0,-.075);
check('Walkable space beneath a hanging piece remains available',scene.leave(bounds,g).y===0);
pose(1,0,.196,0,.017);
const c=body(0,0,0);
step(c);
check('A plank settling at the feet raises the sole',Math.abs(c.at[1]-2.15)<.02,c.at);
pose(1,0,.236,0,.017);step(c);
check('A moving surface can rise without clipping',Math.abs(c.at[1]-2.19)<.02,c.at);
pose(1,0,1.732,0,.021);
step(c);
check('A new overhead obstruction displaces an idle walker',q.free(c.at[0],c.at[2],.188,c.at[1]-.146,c.at[1]+.15),c.at);
part(1,8,3,.225);pose(1,0,1.5,1.08,0);
const wall=body(0,0,0);
for(let i=0;i<15;i++)step(wall,0,.13);
check('The next object to reuse an id has its own geometry',wall.at[2]>.32&&wall.at[2]<.76,wall.at);
state.parts.clear();
for(let i=0;i<12;i++)step(wall,0,.13);
check('A deleted body leaves no invisible barrier',wall.at[2]>1.86,wall.at);
const bank=[];
for(let i=-1;i<=1;i+=.5)for(let j=-1;j<=1;j+=.5)bank.push(...bed(i,j,0,.311));
bank.push(...bed(-4.25,2.75,-17.68,-16.4),...bed(3.25,-9.25,0,.04));
stage.deposits.set(Uint32Array.from(bank));
const walker=body(0,0,-1.6);
for(let i=0;i<13;i++)step(walker,0,.13);
check('A walk can rise onto real settled debris',Math.abs(walker.at[1]-2.061)<.012,walker.at);
check('Wrapped negative bank levels stay inside the crater',!q.free(-4.25,2.75,.12,-17.35,-17.1)&&q.free(-4.25,2.75,.12,-15.96,1.08));
check('Decorative dust is passable',q.free(3.25,-9.25,.12,-.18,1.05));
stage.deposits.set(new Uint32Array());
for(let i=0;i<18;i++)step(walker);
check('Gravity resumes once a pile disappears',Math.abs(walker.at[1]-1.75)<.001,walker.at);
console.log('Campus loose surfaces passed:',checks);
