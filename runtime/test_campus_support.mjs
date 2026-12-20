// Controlled removal isolates gravity. The cutter and grab tests below
// use normal player actions against the live spatial index.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {map} from './campus/build.mjs';
import {kit} from './campus/roomKits.mjs';
import {baseY,ceilingY} from './campus/spaces.mjs';
import {count,subtract} from '../aftershock-src/solid/runs.js';
import {fixtureStock} from './campus/roomStock.mjs';
import {byKey} from './campus/records.mjs';
import {releasedFixtures} from './campus/interior.mjs';
import {makeFloor} from './campus/roomArt.mjs';
const check=(label,ok,stats)=>{
 assert.ok(ok,label+' '+JSON.stringify(stats));console.log('[PASS]',label,JSON.stringify(stats));
};
let w,s,q;
function fresh(){
 w=new World(withColossus(asGame({id:103,map})));s=w.solver;q=w.state.colossus;
}

function aim(id,j,tag){
 const f=byKey.get(id),y=baseY(f,j),Y=ceilingY(f,j),a=kit(f,j);
 const i=a.findIndex(t=>t.tag===tag&&t.width>1.33);
 const t=a[i],frame=s.frames[f.index];
 const chairs=frame.nodes.find(n=>!n.loose&&n.inside===(2<<(t.k&1))&&n.roomLevel===j);
 const r=fixtureStock(t,y,Y),lo=Math.round(y*40);
 const slab=frame.nodes.find(n=>!n.loose&&n.kind==='slab'&&n.bounds[4]===lo);
 const hole=[Math.min(...r.map(t=>t[0]))-7,lo-42,Math.min(...r.map(t=>t[2]))-7,
     Math.max(...r.map(t=>t[3]))+7,lo,Math.max(...r.map(t=>t[5]))+7];
 return {id,i,j,tag,t,y,r,lo,frame,chairs,slab,hole};
}
function removeSupport({slab,hole}){
 const keep=[],removed=[];
 for(const a of slab.runs)subtract(a,hole,keep,removed);
 const cells=removed.reduce((t,r)=>t+count(r),0);
 const kg=slab.data.kg;
 s.edit(slab,keep);
 s.burnt+=cells;s.total+=cells;s.fallen+=cells;s.detachedKg+=kg-slab.data.kg;
}
function held(t){
 const sig=t.r.map(r=>r.slice(0,7).join(','));
 return t.frame.nodes.filter(n=>!n.loose&&n.kind==='furniture'&&n.roomLevel===t.j)
 .reduce((v,n)=>v+n.runs.filter(r=>sig.includes(r.slice(0,7).join(','))).length,0);
}

function frame(){
 w.step();const state=q.campusState();
 assert.equal(w.stats().diff,0);
 if(w.tick%9===0){w.snapshot();s.effects.length=0;}
 return state;
}
fresh();
const cases=[aim('348',1,'pupil'),aim('103',2,'loft'),aim('335',1,'shelf')];
for(const t of cases){
 assert.equal(t.r.length,held(t));
 removeSupport(t);
}
const pick=t=>q.fracture.fittings.slots.find(e=>e?.f===t.frame.feature&&e.j===t.j&&e.i===t.i);
const start=frame();
for(const t of cases){
 assert.equal(held(t),0);
 assert.ok(pick(t));
 assert.ok(releasedFixtures(start.freed).get(byKey.get(t.id).roomSlot+t.j)?.has(t.i));
 t.initial=pick(t).b.y*2;
}
for(let i=1;i<16;i++)frame();
const travelled=cases.map(t=>t.initial-pick(t).b.y*2);
check('Removing the floor releases only the three fully unsupported assemblies',
 travelled.every(v=>v>.5&&v<.92)&&q.stats.freeFurniture===3&&start.objects.length===24,
 {metres:travelled.map(x=>+x.toFixed(3))});
for(let k=0;k<100;k++)frame();
check('No duplicate, restored or lost stock after landing',
  q.stats.freeFurniture===3&&cases.every(t=>!held(t))&&!q.fracture.support.pending.size&&!w.stats().diff,
  {awake:s.moves.awake,stillTracked:q.fracture.fittings.count});

function tip(swap){
 fresh();
 const samples=['394.pupil','391.desk','586.pupil','583.desk','386.board','359.meal','571.bench','345.pupil','565.bench','342.board','109.meal','503.pupil','498.pupil','274.pupil','471.bench','408.bench','348.pupil'];
const list=samples.map((v,i)=>{const [id,tag]=v.split('.');let t=aim(id,1,tag);
 const feet=t.r.filter(r=>r[1]===t.lo),a=feet[(i+swap)%2];t.hole=[a[0]-3,t.lo-32,a[2]-3,a[3]+3,t.lo,a[5]+3];
 t.min=1;t.low=12;t.n=0;t.last=[];return t;
});
for(const t of list)removeSupport(t);
for(let k=0;k<175;k++){
 w.step();
 const v=q.campusState();
 if(w.stats().diff)throw Error('Bad volume '+w.stats().diff);
 for(const t of list){
   const p=q.fracture.fittings.slots.find(e=>e?.f===t.frame.feature&&e.j===t.j&&e.i===t.i);
   const b=p?.b;if(!b)continue;
   t.n++;t.min=Math.min(t.min,b.r[4]);t.low=Math.min(t.low,b.y*2-t.y);
   t.last=[b.y*2-t.y,b.r[4],b.sleep?1:0,b.samples.length/3];
 }
}

 const bad=list.filter(t=>t.low<=0||t.n<150||t.min>.999||!t.last[2]||held(t)!==0||t.last[3]>239);
 check('Narrow holes under one end tip whole objects without swallowing them, side '+swap,
   q.stats.freeFurniture===17&&q.stats.tippedFurniture===17&&!bad.length&&!q.fracture.support.pending.size,
   {total:list.length,failures:bad.map(t=>t.id),leastHeight:+Math.min(...list.map(t=>t.low)).toFixed(4)});
}
tip(0);tip(1);

function shot(tool){
 fresh();
 const t=aim('348',2,'pupil'),p=t.r[0],f=byKey.get(t.id);
 const ox=(p[0]+p[3])/160,oy=t.lo/80+.149,oz=(p[2]+p[5])/160-.412;
 const ray=s.field.ray(ox,oy,oz,0,0,1,31,true);
 assert.ok(ray&&ray.owner===t.chairs);
 const action={tool,owner:1,tick:1,mat:tool===10?81:0,seed:784,x:ox,y:oy,z:oz+ray.d,ox,oy,oz,dx:0,dy:0,dz:1};
 if(tool===10)action.x=5;
 w.act(action);const state=frame();
 const stock=new Set(),sig=a=>a.slice(0,7).join(',');
 for(const n of t.frame.nodes)if(!n.loose&&n.roomLevel===t.j&&n.inside===t.chairs.inside)
   for(const a of n.runs)stock.add(sig(a));
 const items=kit(f,t.j),unswept=[],missing=[],partial=[],intact=[];
 for(let i=0;i<items.length;i++){
   const a=items[i];
   if(!a.core||(2<<(a.k&1))!==t.chairs.inside)continue;
   const parts=fixtureStock(a,t.y,ceilingY(f,t.j));
   const remaining=parts.filter(a=>stock.has(sig(a))).length;
   if(remaining===parts.length)intact.push(i);
   else if(remaining===0)missing.push(i);
   else partial.push(i);
   if(remaining<parts.length){
     const o=action.z-.14;
     const hit=parts.some(b=>{
       const dx=Math.max(0,b[0]/80-ox,ox-b[3]/80),dy=Math.max(0,b[1]/80-oy,oy-b[4]/80);
       return Math.hypot(dx,dy)<.085&&b[5]/80>=o-.085&&b[2]/80<=o+4.765;
     });
     if(!hit)unswept.push(i);
   }
 }
 const slot=f.roomSlot+t.j,mask=2<<(t.t.k&1);
 assert.ok(state.visible[slot]&mask);
 const seats=items.filter(a=>a.seat&&a.core&&(2<<(a.k&1))===mask);
 const still=intact.filter(i=>!items[i].seat);
 const stats={intact:still.length,seats:seats.length,partial:partial.length,missing:missing.length,unswept:unswept.length};
 // Keep the pre-chair desk assertions separate from the new chair group.
 assert.equal(seats.length,195);
 assert.equal(intact.length-still.length,seats.length);
 if(tool===1){
   check('A normal cutter only changes the desk legs reached by its beam',
    !unswept.length&&!missing.length&&still.length===70&&partial.length===7&&state.openings>0,stats);
 }else{
   assert.equal(q.stats.handProps,1);
   const released=releasedFixtures(state.freed).get(slot);
   const body=w.state.hands.get(1).body;
   assert.equal(body.cells,t.r.reduce((v,r)=>v+count(r),0));
   assert.ok(released.size===1&&released.has(t.i));
   assert.equal(state.objects[2],t.i);
   assert.ok(makeFloor(f,t.j,0,{},released).count<makeFloor(f,t.j,0).count);
   check('The gravity gun carries one desk and leaves 76 other groups and 195 separate chairs in place',
    !unswept.length&&missing[0]===t.i&&missing.length===1&&still.length===76&&partial.length===0,stats);
   w.act({...action,tool:12,alt:true,tick:w.tick+1});
 }
 for(let i=0;i<92;i++)frame();
 assert.equal(w.state.hands.size,0);
 if(tool===1){
   const active=q.fracture.fittings.slots.filter(x=>x?.f===f.index&&x.j===t.j);
   const v=q.campusState(),freed=releasedFixtures(v.freed).get(slot);
   assert.equal(active.length,6);
   for(const e of active){
     const b=e.b,word=v.visible[e.slot],cuts=(word>>>8)&31,at=(word>>>16)*4;
     assert.ok(cuts>0&&cuts===e.cuts.length&&v.damage[at+3]===1);
     assert.ok(((word>>>13)&7)===1&&v.damage[at+8*cuts]===1);
     assert.ok(partial.includes(e.i)&&freed.has(e.i)&&b.sleep);
     const p=fixtureStock(items[e.i],t.y,ceilingY(f,t.j));
     const gap=p.reduce((sum,r)=>sum+count(r),0)-b.cells;
     assert.ok(gap>0&&e.runs.every(r=>r[6]===9));
     const cut=e.cuts[0],leg=p[0];
     assert.ok(leg[0]/40>=cut[0]&&leg[3]/40<=cut[3]&&leg[2]/40>=cut[2]&&leg[5]/40<=cut[5]);
     assert.ok(b.r[4]<.999&&b.y*2>t.y&&b.y<b.cy);
   }
   check('Six severed end supports give way and carry the clipped stock. A glancing hit stays up',
     q.stats.sawnFurniture===6&&freed.size===6&&q.stats.itemOwners===7&&q.stats.tornBanks===0,
     {tipped:active.length,lowestTilt:Math.max(...active.map(e=>e.b.r[4])),separated:q.stats.itemOwners});
 }else{
   assert.equal(q.stats.itemOwners,1);
   const n=t.frame.nodes.find(o=>!o.loose&&o.inside===mask&&o.roomLevel===t.j&&!o.unpacked);
   assert.ok(n&&n.runs.length>130);
   const idx=still.at(-1),piece=fixtureStock(items[idx],t.y,ceilingY(f,t.j)).at(-1);
   const u=(piece[0]+piece[3])/160,v=(piece[2]+piece[5])/160;
   const h=s.field.ray(u,(piece[4]+22)/80,v,0,-1,0,.5,true);
   assert.equal(h?.owner?.id,n.id);
   w.act({...action,tick:w.tick+1,ox:u,oy:(piece[4]+22)/80,oz:v,dx:0,dy:-1,dz:0});
   const packet=frame(),released=releasedFixtures(packet.freed).get(slot);
   check('The untouched remainder can yield a different target on the next grab',
     q.stats.handProps===2&&q.stats.itemOwners===2&&released.size===2&&released.has(idx)&&released.has(t.i),
     {first:t.i,second:idx,owners:q.stats.itemOwners,handProps:q.stats.handProps});
   w.act({...action,tool:12,alt:true,tick:w.tick+1});
   frame();
 }
}
shot(1);shot(10);
