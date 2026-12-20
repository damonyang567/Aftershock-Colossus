// CPU regressions. Run with node runtime/test_sky.mjs
import assert from 'node:assert/strict';
import {Outbox,TILES,DROPS} from '../aftershock-src/solid/wire.js';
import {maxLoose} from '../aftershock-src/spans.js';
import {trackWater,waterDrawCount} from './colossus/waterRows.mjs';
import {activeDelta,resolutionBudget} from './colossus/performance.mjs';
import {createLooseStorage} from './colossus/looseStorage.mjs';
let passed=0;
const pass=(test,ok,more)=>{assert.ok(ok,test);passed++;console.log('[PASS]',test,more??'')};
const block=(id)=>({x:id%256,y:0,z:Math.floor(id/256),h:.05+id%15/1000});
function source(){
 const cells=Array.from({length:9840},(_,i)=>block(i));
 return {revision:1,cells,shown:fn=>cells.forEach(fn),tile(c,out){out.set([c.x,c.y,c.z,-.25,c.h,c.h,c.h,c.h])}};
}
function swap(s,n,start){s.cells.splice(0,n,...Array.from({length:n},(_,i)=>block(start+i)));s.revision++;}
const before=new Outbox(),stock=source();
before.puddles(stock,true);swap(stock,435,10000);
const width=before.puddles(stock,false)[0]/8;
pass('Trigger the old sparse tile overrun',width===10275&&width>TILES,{width,limit:TILES});
const rows=new Outbox(),s=source();
trackWater(s);
const image=new Float32Array(TILES*8);
function verify(whole=false){
 const msg=rows.puddles(s,whole);assert.ok(msg&&msg[0]<=image.length);
 if(whole)image.fill(0);
 for(let i=1;i<msg.length;i+=9){
   const j=msg[i]*8;assert.ok(j+8<=msg[0]);
   image.set(msg.subarray(i+1,i+9),j);
 }
 const actual=new Set();
 for(let j=0;j<msg[0];j+=8)if(image[j+3]){
   assert.ok(image[j+3]<0);
   const id=image[j]+256*image[j+2];
   assert.equal(image[j+4],Math.fround(block(id).h));
   actual.add(id);
 }
 assert.equal(actual.size,s.cells.length);for(const c of s.cells)assert.ok(actual.has(c.x+c.z*256));
 return msg[0]/8;
}
verify(true);swap(s,435,10000);const after=verify();
pass('All live pool tiles survive the overflow without reading adjacency data',after===9840,{after});
let max=0;
for(let i=0;i<20;i++){swap(s,218+137*(i%5),20000+i*1100);max=Math.max(max,verify())}
pass('Repeated pool swaps decode to the original volumes and locations',max<=TILES,{max});
pass('Stationary water causes no packet',rows.puddles(s,false)===null);
s.cells.length=0;s.revision++;verify();swap(s,122,50000);verify(true);
pass('A fresh map clears the pool slots',rows.owner.length===122);
const drops=5708,full=7*drops+10275;
pass('Guard limits only surplus tiles, leaving all spray lanes active',waterDrawCount({count:full,front:drops})===full-35);
pass('Rain, spray and unsaturated pools retain their rows',waterDrawCount({count:201+7*DROPS+234,front:DROPS},201)===201+7*DROPS+234);
pass('Empty flow is safe',waterDrawCount(null,0)===0);
for(const n of [12,24,60,120])pass('Active control clock at '+n+' fps',Math.abs(activeDelta(1/n,1)*n-1)<1e-8);
pass('Manual slow motion and long stalls are bounded',activeDelta(.08,.25)===.02&&activeDelta(1,1)===.135);
const budget=resolutionBudget(),fullRes=budget.pixels();
budget.update(.7,true,false);
pass('A lone shader hitch keeps full detail',budget.pixels()===fullRes);
for(let k=0;k<8;k++)budget.update(.386,true,false);
pass('A sustained stall also reduces the render target',budget.pixels()<fullRes);
budget.update(.02,true,true);
for(let t=0;t<47;t++)budget.update(1/13,true,false);
pass('Sustained slow frames reduce 3D workload',budget.pixels()<fullRes&&budget.pixels()>=960000);
for(let k=0;k<2000;k++)budget.update(1/60,true,false);
pass('Resolution returns after recovery',budget.pixels()===fullRes);
for(let k=0;k<30;k++)budget.update(1/15,true,false);budget.update(.1,true,true);
pass('Reset returns to full detail',budget.pixels()===fullRes);
const maxBytes=maxLoose*16;
const cmds=[],d={limits:{maxStorageBufferBindingSize:134217728,maxBufferSize:268435456},
 createBuffer(opts){return {...opts,destroy(){this.gone=true}}},
 createCommandEncoder(){return {copyBufferToBuffer(a,i,b,j,n){cmds.push([a,i,b,j,n])},finish(){return 1}}},
 queue:{submit(){}}};
const old=d.createBuffer({size:1048576*16,usage:140});
const bufs=[null,old],map=new Map([['cityFxLoose',old]]);
const store=createLooseStorage(d,bufs,map);
let a,b;store.bind(v=>a=v);store.bind(v=>b=v);
pass('Initial loose table remains allocated within bounds',store.reserve(old.size)===old&&!old.gone);
const first=store.reserve(1090000*16);
pass('Moving material, shadow and compute views grow together',a===b&&b===first&&first===bufs[1]&&first===map.get('cityFxLoose')&&first.size>=1090000*16);
pass('Old rows are copied before the previous buffer retires',cmds[0][0]===old&&cmds[0][2]===first&&cmds[0][4]===old.size&&old.gone);
store.reserve(maxBytes);
pass('The engine native loose row maximum is supported',bufs[1].size===maxBytes&&store.stats(0).truncated===0);
console.log('Sky regressions passed:',passed);
