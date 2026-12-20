// node runtime/test_street_stock.mjs
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {mass,count,U,subtract,merge} from '../aftershock-src/solid/runs.js';
import {withColossus} from './colossus/physics.mjs';
import {ACT} from './colossus/rig.mjs';
import {excavate} from './colossus/terrain.mjs';
import {plant} from '../aftershock-src/solid/matter.js';
import {limbs} from '../aftershock-src/solid/limbs.js';
import {canopyRows} from '../aftershock-src/spans.js';
import {parkedCar} from './colossus/streetscape.mjs';
import {ImpactField} from './colossus/impactField.mjs';
import {impactTrails} from './colossus/trails.mjs';
let n=0;
function test(name,value,details={}){
 assert.ok(value,name+' '+JSON.stringify(details));n++;console.log('[PASS]',name,JSON.stringify(details));
}
function separated(stock){
 for(let i=0;i<stock.length;i++){
   const a=stock[i];
   if(count(a)<=0||!Number.isFinite(mass(a))||mass(a)<=0)return false;
   for(let j=0;j<i;j++){
     const b=stock[j];
     if(a[0]<b[3]&&b[0]<a[3]&&a[1]<b[4]&&b[1]<a[4]&&a[2]<b[5]&&b[2]<a[5])return false;
   }
 }
 return true;
}
function vehicle(){
 let samples=0,peak=0,err=0;
 const site={add(kind,runs){return {kind,runs}}};
 const paints=[31,33,32,34,35,36,43,54,56];
 for(let turn=0;turn<4;turn++)for(let type=0;type<2;type++)for(const paint of paints){
   const car=parkedCar(site,-64.017,115.84,turn,paint,type),a=car.runs;
   assert.ok(car.parked&&car.extended&&a.every(r=>r[8]>0&&r[8]<=1));
   assert.ok(separated(a));peak=Math.max(peak,a.length);samples++;
   const actual=a.reduce((m,r)=>m+mass(r),0);
   err=Math.max(err,Math.abs(actual-(type?1860:1570)));
   // Shear away one corner of a car as a foot or blast would.
   const keep=[],chips=[];
   for(const r of a)subtract(r,[-65*U,0,115*U,-64*U,U,116*U],keep,chips);
   const cut=merge(chips),rest=merge(keep);
   assert.ok(cut.length&&rest.length);
   assert.equal(a.reduce((m,r)=>m+count(r),0),cut.concat(rest).reduce((m,r)=>m+count(r),0));
   err=Math.max(err,Math.abs(actual-cut.concat(rest).reduce((m,r)=>m+mass(r),0)));
 }
 test('All paint, chassis and orientation combinations are disjoint and light enough for the street',samples===72&&peak<64,{samples,peak});
 test('A change of paint or a contact cut preserves physical mass',err<1e-7,{worstKg:err});
}
vehicle();
function city(game){
 const w=new World(withColossus(game)),s=w.solver;
 const cars=s.nodes.filter(p=>p.parked);
 const styles=new Set(cars.map(p=>p.carClass));
 const label=s.site.gridPlan.name;
 test(label+' has both vehicle profiles in the outer blocks',cars.length>=60&&styles.size===2,{cars:cars.length});
 test(label+' solver receives the complete vehicle weights',cars.every(p=>Math.abs(p.data.kg-(p.carClass==='sedan'?1570:1860))<1e-6));
 test(label+' body panels exclude masonry materials',cars.every(p=>p.runs.every(a=>![7,25,26].includes(a[6]))));
 const gardens=s.site.gardens;
 const trees=s.nodes.filter(x=>x.botany),seats=s.nodes.filter(x=>x.parkBench);
 let leaves=0;
 for(const node of s.nodes)for(const a of node.runs)if(plant(a[6]))leaves++;
 test(label+' parks have separate seats, ground paths and trees',gardens.length>=30&&seats.length===2*gardens.length&&gardens.every(g=>s.nodes[g.path].kind==='road'&&s.nodes[g.path].pinned&&g.benches[0]!==g.benches[1]),{gardens:gardens.length,trees:trees.length});
 test(label+' foliage fits the native tree pages and trunks form one core each',leaves<.68*canopyRows&&trees.every(n=>limbs(n.runs).length===1),{leaves,limit:canopyRows});
 test(label+' no self-overlap in tree or bench stock',trees.concat(seats).every(p=>separated(p.runs)));
}
for(const game of [aftershock,communityGames.find(g=>g.id===100)])city(game);
function fragments(){
 const fx=new ImpactField();
 const cam={at:[0,1,10],forward:[0,0,-1]};
 const randoms=Array.from({length:90},(_,i)=>[i*.07%1,i*.13%1,i*.29%1,i*.48%1]);
 fx.burst(41,'metal',1,2,-3,2);
 const counts=[];
 for(const t of [46,83,194]){
   let sparks=0,particles=0;
   impactTrails(fx.snapshot(t),cam,randoms,(x,y,z,r,col,a)=>{
     assert.ok([x,y,z,r,...col,a].every(Number.isFinite));
     if(col[0]>2)sparks++;
     particles++;
   });
   counts.push({sparks,particles});
 }
 test('Short contact sparks decay before the dust, without lingering surfaces',counts[0].sparks>0&&!counts[1].sparks&&counts[1].particles>0&&!counts[2].particles,{counts});
}
fragments();
function supports(){
 const w=new World(withColossus(communityGames.find(g=>g.id===100))),s=w.solver,env=w.state.colossus;
 const gardens=s.site.gardens;
 const g=gardens[0],chair=s.nodes[g.benches[0]],other=s.nodes[g.benches[1]],base=chair.data.cells;
 const feet=chair.runs.filter(r=>r[1]===chair.bounds[1]).map(r=>[(r[0]+r[3])/(2*U),(r[2]+r[5])/(2*U)]);
 const end=[Math.min(...feet.map(p=>p[1])),Math.max(...feet.map(p=>p[1]))];
 const dent=(x,z,rx,depth)=>excavate(s,env.roads,{x,z,rx,depth});
 const pit=(x,z)=>.4-s.field.ray(x,.4,z,0,-1,0,20).d;
 const h=pit(g.x,g.z);
 dent(g.x,g.z,.73,.92);
 test('Path sinks as pavement and a nearby bench keeps all its stock',h>.2&&pit(g.x,g.z)<-.79&&!chair.loose&&chair.data.cells===base&&env.stats.streetDrops===0,{height:h,after:pit(g.x,g.z)});
 dent(chair.data.x,end[0],.61,1.28);
 test('A single damaged support leaves the other end standing',feet.length===4&&end[1]-end[0]>1.8&&!chair.loose&&!other.loose);
 const count=s.moves.bodies.size;
 dent(chair.data.x,end[1],.61,1.28);
 test('Two separated craters remove the final support exactly once',chair.loose&&!other.loose&&env.stats.streetDrops===1&&s.moves.bodies.size===count+1&&w.stats().diff===0,{dropped:env.stats.streetDrops,bodies:s.moves.bodies.size-count,diff:w.stats().diff});
 const tree=s.nodes[g.trees[0]],root=tree.runs[0],x=(root[0]+root[3])/(2*U),z=(root[2]+root[5])/(2*U);
 const b=s.moves.bodies.size;
 w.act({tick:1,owner:1,tool:ACT.STEP,seed:2469,x,y:-2.61,z,dx:0,alt:false});
 test('A low sweep releases a real crown instead of leaving a floating stem',tree.loose&&env.stats.severed>0&&s.moves.bodies.size>b&&w.stats().diff===0,{severed:env.stats.severed,diff:w.stats().diff});
 const car=s.nodes.find(n=>n.parked&&Math.abs(n.data.x)>100&&!n.loose);
 const point={x:car.data.x,z:car.data.z};
 dent(point.x,point.z,3.13,2.44);
 const body=[...s.moves.bodies.values()].find(b=>env.thrownCars.has(b)&&Math.hypot(b.x-point.x,b.z-point.z)<1);
 test('Undermined vehicle becomes a live independent body',car.loose&&!!body&&Math.abs(body.kg-car.data.kg)<1e-5&&w.stats().diff===0);
 const start=body.y;
 for(let i=0;i<58;i++)w.step();
 test('Dropped vehicle falls and collision inventory remains balanced',body.y<start-.41&&w.stats().diff===0,{start,end:body.y,diff:w.stats().diff});
}
supports();
console.log('Street stock checks passed:',n);
