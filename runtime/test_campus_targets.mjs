// Map 103. Match seats and fixtures against the exact cells used by both grids.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {map} from './campus/build.mjs';
import {Standing} from '../aftershock-src/standing.js';
import {record} from '../aftershock-src/solid/packet.js';
import {metricGrid} from './campus/metres.mjs';
import {insideView} from './campus/indoorView.mjs';
import {releasedFixtures} from './campus/interior.mjs';
import {count} from '../aftershock-src/solid/runs.js';
import {byKey,features} from './campus/records.mjs';
import {kit} from './campus/roomKits.mjs';
import {baseY,ceilingY} from './campus/spaces.mjs';
import {fixtureStock} from './campus/roomStock.mjs';
import {targetPart,titles,aimInfo} from './campus/target.mjs';
const kinds=new Map(),fails=[],chairs=[],tags=new Set();
let tested=0,seats=0;
for(const f of features.filter(a=>a.district&&!a.collar))for(let j=0;j<f.floors;j++){
  const items=kit(f,j);
  for(const [i,a] of items.entries()){
    if(!a.core)continue;
    const runs=fixtureStock(a,baseY(f,j),ceilingY(f,j));
    tags.add(a.tag);
    if(a.seat){
      seats++;
      if(runs.length!==4||runs[2][4]!==runs[3][1]||runs[0][1]!==Math.round(40*baseY(f,j)))chairs.push([f.id,j,i,a.tag]);
    }
    for(const part of runs){
      const p=targetPart(part);tested++;
      if(!p||p.f!==f||p.j!==j||p.i!==i||!titles[a.tag]){
        fails.push([f.id,j,i,a.tag,p?.f.id,p?.j,p?.i,part.slice(0,7)]);
        kinds.set(a.tag,1+(kinds.get(a.tag)||0));
      }
    }
  }
}

function check(title,ok,stats){
 assert.ok(ok,title+' '+JSON.stringify(stats));
 console.log('[PASS]',title,JSON.stringify(stats));
}
check('Each visible chair has a floor support, seat and connected back',seats===45521&&!chairs.length,{seats,errors:chairs.slice(0,2)});
check('Each stock span resolves to its actual original item and storey',
 tested===317647&&!kinds.size&&!fails.length&&tags.size===48,{tested,kinds:tags.size,failures:fails.slice(0,2)});
const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,q=w.state.colossus;
const packed=new Standing();
for(const n of s.nodes)if(!n.loose)packed.edit(n.id,record(n.id,n.peek(),0,n.surface,n.blend).data);
const f=byKey.get('348'),j=2,all=kit(f,j);
const [,,x,y,z]=insideView(f,j,metricGrid(packed));
const dx=-169.6625-x,dy=8.05-y,dz=-215.8-z,d=Math.hypot(dx,dy,dz);
const ray=[x/2,y/2,z/2,dx/d,dy/d,dz/d,50];
const a=packed.ray(...ray),b=s.field.ray(...ray);
assert.ok(a&&b&&Math.abs(a.d-b.d)<1e-5);
const hit=targetPart(a.a),item=all[hit.i],aim={hit:true,d:a.d,part:a.a};
assert.equal(hit.i,targetPart(b.a).i);
assert.equal(hit.a,item);
const title=aimInfo(aim,12,false);
assert.deepEqual(title,['1.4 m','课椅','右键拿起']);
assert.deepEqual(aimInfo(aim,12,true),['','已抓取','右键放下 · 左键抛出']);
assert.equal(aimInfo(aim,1,false)[2],'左键切割');
assert.equal(aimInfo({hit:true,d:30,part:a.a},12,false)[1],'');
assert.equal(aimInfo({hit:false},12,false)[1],'');
const clipped=a.a.slice();clipped[0]+=.25;
assert.equal(targetPart(clipped).i,hit.i);
const wrong=a.a.slice();wrong[6]=1;
assert.equal(targetPart(wrong),null);
check('Browser and solver agree on the chair back and the distance in campus metres',
  item.tag==='classChair'&&Math.abs(a.d*2-1.4)<.02,{name:title[1],metres:a.d*2,index:hit.i});
const frame=s.frames[f.index];
const signature=run=>run.slice(0,7).join(',');
const rows=()=>new Set(frame.nodes.filter(n=>!n.loose&&n.roomLevel===j&&n.kind==='furniture').flatMap(n=>n.runs.map(signature)));
const before=rows(),stock=fixtureStock(item,baseY(f,j),ceilingY(f,j));
const action={owner:1,tick:1,seed:784,tool:10,mat:81,x:5,y:y/2,z:z/2+b.d,ox:x/2,oy:y/2,oz:z/2,dx:dx/d,dy:dy/d,dz:dz/d};
w.act(action);w.step();
const data=q.campusState(),after=rows(),missing=releasedFixtures(data.freed).get(f.roomSlot+j);
const held=w.state.hands?.get(1)?.body;
assert.ok(held&&held.cells===stock.reduce((v,a)=>v+count(a),0));
for(const r of stock)assert.ok(before.delete(signature(r)));
assert.deepEqual(after,before);
check('Picking up this chair leaves every nearby desktop and other seat in place',
 missing.size===1&&missing.has(hit.i)&&q.stats.handProps===1&&q.stats.itemOwners===1&&
 data.objects[2]===hit.i&&w.stats().diff===0,{remaining:after.size,heldCells:held.cells});
w.act({...action,tool:12,alt:true,tick:2});
for(let i=0;i<72;i++){w.step();assert.equal(w.stats().diff,0);}
assert.equal(w.state.hands.size,0);
