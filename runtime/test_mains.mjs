// Check exposed main elevation, finite water inventory and repeated cuts.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {withColossus} from './colossus/physics.mjs';
import {roadLevel,excavate} from './colossus/terrain.mjs';
import {ACT} from './colossus/rig.mjs';
const make=()=>new World(withColossus(aftershock));
let n=0;
function pass(name,value,info={}){
 assert.ok(value,name+' '+JSON.stringify(info));console.log('[PASS]',name,JSON.stringify(info));n++;
}
const send=(w,a)=>w.act({tick:w.tick+1,owner:1,seed:77713,...a});
function repeated(){
 const w=make(),s=w.solver,q=w.state.colossus;
 const source=s.water.sources.find(n=>n.pipe),p=source.pipe;
 const {x,z}=p,before=p.litres;
 const original=roadLevel(q.roads,x,z);
 const across=excavate(s,q.roads,{x:x+5,z,rx:2,depth:2});
 pass('A nearby pit leaves an intact main closed',across>0&&!p.open&&!source.loose&&roadLevel(q.roads,x,z)===original);
 const traces=[];
 for(let i=0;i<6;i++){
   const level=Math.min(0,roadLevel(q.roads,x,z)),v=excavate(s,q.roads,{x,z,rx:2.4,depth:1.51,level});
   const h=roadLevel(q.roads,x,z);
   assert.ok(v>0&&Math.abs(p.y-h-.16)<1e-6);
   traces.push([p.y,h]);q.stats.groundCells+=v;
 }
 pass('Undermining detaches one hydrant, preserving its full reservoir until the next tick',
  source.loose&&p.open&&p.litres===before&&p.age===0&&p.y<-8&&w.stats().diff===0,{traces});
 for(let i=0;i<15;i++)w.step();
 pass('Fresh liquid is emitted at the bottom of the trench',p.age>0&&p.litres<before&&s.water.air.some(v=>Math.abs(x-v.x)+Math.abs(z-v.z)<2&&v.y<-4.8));
}
function street(){
 const w=make(),s=w.solver,q=w.state.colossus,water=s.water;
 w.snapshot();const pipes=water.sources.filter(v=>v.pipe);
 send(w,{x:13,y:0,z:26,tool:ACT.BIRTH});
 let delta=0,air=0,tracked=0,unseated=0,rays=0,deep=0;
 for(let i=1;i<=920;i++){
   w.step();if(i%6===0){w.snapshot();s.effects.length=0;}
   if(i%30!==0)continue;
   const a=water.stats();
   delta=Math.max(delta,Math.abs(a.delta));
   air=Math.max(air,a.airborne);
   for(const n of pipes){
     const p=n.pipe;if(!n.loose||!p.open||p.litres<=0)continue;
     const h=roadLevel(q.roads,p.x,p.z);tracked++;
     if(Math.abs(p.y-Math.min(.16,h+.16))>.0001)unseated++;
     if(h<-4){
       const r=s.field.ray(p.x,h+.283,p.z,0,-1,0,.4);
       deep++;
       if(r?.owner?.kind==='road'&&Math.abs(.283-r.d)<.03)rays++;
     }
   }
 }
 pass('No floating active outlet after a complete pressure wave',!unseated&&tracked>80&&deep>20&&rays===deep,{unseated,tracked,deep,rays});
 pass('Water in reservoirs, droplets, pools and outflow balances',air>100&&delta<.01&&w.stats().diff===0,{maxDeltaLitres:delta,air,solidDiff:w.stats().diff});
 pass('Opening a hydrant cannot create an unlimited supply',pipes.some(n=>n.pipe.open&&n.pipe.litres<.1)&&pipes.every(n=>n.pipe.litres>=0&&n.pipe.litres<=n.pipe.full));
}
repeated();street();console.log('Mains checks passed:',n);
