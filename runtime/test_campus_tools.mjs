// Consecutive real game actions with a fresh campus. Small cuts exercise
// both the renderer mask and the solver's native island splitting path.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {newPose,encodePose,ACT} from './colossus/rig.mjs';
import {map} from './campus/build.mjs';
import {features,byKey} from './campus/records.mjs';
import {level} from './campus/elevation.mjs';
import {insideView} from './campus/indoorView.mjs';
import {metricGrid} from './campus/metres.mjs';
import {closeup} from './campus/locator.mjs';
import {subtractStock} from './campus/removals.mjs';
import {count,subtract} from '../aftershock-src/solid/runs.js';

let passed=0;
function check(k,ok,stats){
 assert.ok(ok,k+' '+JSON.stringify(stats));console.log('[PASS]',k,JSON.stringify(stats));passed++;
}
const stock=[[0,0,0,79,122,399,7],[0,122,0,100,141,303,6]];
const keep=[],cut=[];
for(const a of stock)subtract(a,[9,11,35,78.625,139,194.5],keep,cut);
const cells=r=>r.reduce((t,a)=>t+count(a),0);
const diff=subtractStock(stock,keep,cells(cut));
check('Recover exact tool volume on the fine grid',diff&&cells(diff)===cells(cut)&&
  !subtractStock(stock,keep,1),{removed:cells(diff)});

const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,q=w.state.colossus;
const grid=metricGrid(s.field),initial=s.nodes.length;
const step=ticks=>{
 for(let k=0;k<ticks;k++){
   w.step();
   if(w.tick%12===0){w.snapshot();s.effects.length=0;}
 }
 assert.equal(w.stats().diff,0);
};
const act=e=>w.act({owner:1,tick:w.tick+1,seed:4171,...e});
function cutFrom(view,f){
 const [,,X,Y,Z,yaw,pitch]=view;
 const dx=Math.sin(yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=Math.cos(yaw)*Math.cos(pitch);
 const ox=X*.5,oy=Y*.5,oz=Z*.5;
 const hit=s.field.ray(ox,oy,oz,dx,dy,dz,350);
 assert.equal(hit?.owner?.frame?.feature,f.index,f.id+' target');
 const x=ox+hit.d*dx,y=oy+hit.d*dy,z=oz+hit.d*dz;
 const old=w.stats().removed;
 act({tool:1,mat:0,x,y,z,dx,dy,dz,ox,oy,oz});step(4);
 const state=q.campusState(),records=s.site.campusParts.filter(([n])=>n===hit.owner);
 assert.ok(w.stats().removed>old&&records.length,f.id+' loaded');
 for(const [,key,mask] of records){
    assert.ok(!(state.bits[key]&mask),f.id+' uncut flag');
    assert.ok((state.visible?.[key]&mask)>0,f.id+' remaining cladding');
    assert.ok(((state.visible[key]>>>8)&31)>0,f.id+' cut record');
 }
 return hit.owner;
}
const buildings=features.filter(f=>f.district&&!f.collar);
for(const f of buildings)cutFrom(closeup(f),f);
check('The centre of each of 186 guided facades hits and preserves its own visual remainder',
  buildings.length===186&&q.stats.stockFallbacks===0&&q.stats.splitSupports>0&&
  q.stats.itemOwners>0&&q.stats.itemOwners<buildings.length*3&&!q.stats.tornBanks,
  {count:buildings.length,cuts:q.stats.toolOpenings,splits:q.stats.splitSupports,furnitureOwners:q.stats.itemOwners});
let furniture=0;
for(const id of ['103','348','335','492','162','302']){
 const f=byKey.get(id);
 const n=cutFrom(insideView(f,0,grid),f);
 if(n.kind==='furniture')furniture++;
}
check('Room contents and floors keep their surviving groups',furniture>0&&w.stats().diff===0,
 {furniture,openings:q.campusState().openings,fallbacks:q.stats.stockFallbacks});
const touched=new Set(),seen=[];
const hit=q.fracture.hit.bind(q.fracture);
q.fracture.hit=(n,chips)=>{
 if(n.id>=initial&&n.frame&&chips.length)touched.add(n.id);
 hit(n,chips);
};
const target=byKey.get('335');
const [,,X,,Z,yaw]=closeup(target);
const dx=Math.sin(yaw),dz=Math.cos(yaw);
for(let j=0;j<18;j++){
 const u=X+2.56*j*dx,v=Z+2.56*j*dz;
 const g=newPose(u,level(u,v),v,yaw);g.run=true;g.phase=j*.081%1;g.pace=1;
 act(encodePose(g));step(3);seen.push([q.campusState().openings,q.campusState().moving]);
}
const x=X+37*dx,z=Z+37*dz;
act({tool:ACT.STEP,x,y:level(x,z),z,dx:yaw,dy:1,mat:1,alt:true});step(102);
check('Newly separated islands remain reachable by later bodies and feet',touched.size&&
 q.stats.bodyStructure>0&&q.stats.stompStructure>0&&q.stats.floorDrops>0&&w.stats().diff===0,
 {splitNodesHit:touched.size,drops:q.stats.floorDrops,remaining:q.campusState().openings,peakMoving:Math.max(...seen.map(a=>a[1]))});
console.log('Campus tool checks passed:',passed);
