// node runtime/test_campus_rooms.mjs
// Decode the wire representation for this test as well as running the
// physics world. The two hit.owner values have different shapes.
import assert from 'node:assert/strict';
import {byKey,inBlock} from './campus/records.mjs';
import {arrival} from './campus/tour.mjs';
import {clearBody} from './colossus/returnWalk.mjs';
import {roomTitles} from './campus/interior.mjs';
import {inscriptions} from './campus/signs.mjs';
import {usage} from './campus/spaces.mjs';
import {Standing} from '../aftershock-src/standing.js';
import {record} from '../aftershock-src/solid/packet.js';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {map} from './campus/build.mjs';
import {features} from './campus/records.mjs';
import {metricGrid} from './campus/metres.mjs';
import {insideView} from './campus/indoorView.mjs';
import {at,baseY,ceilingY,planFor,useOf,floorFor} from './campus/spaces.mjs';
import {kit} from './campus/roomKits.mjs';
import {makeFloor,deckSlot} from './campus/roomArt.mjs';
import {lining} from './campus/innerSkin.mjs';
import {walkDistrict} from './colossus/humanMotion.mjs';
const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,packed=new Standing(),grid=metricGrid(packed);
for(const n of s.nodes)if(!n.loose)packed.edit(n.id,record(n.id,n.peek(),0,n.surface,n.blend).data);

let passed=0;
function verify(label,ok,details={}){
 assert.ok(ok,label+' '+JSON.stringify(details));passed++;
 console.log('[PASS]',label,JSON.stringify(details));
}
const titles=roomTitles(inscriptions()),physical=metricGrid(s.field);
const badLinks=['inside=YXB','inside=none','inside=103&floor=+2','inside=103&floor=0','inside=103&floor=-2','inside=103&floor=21','inside=103&floor=1.5'];
verify('Interior URLs cannot teleport to a podium, unknown building or invalid floor',
 badLinks.every(q=>arrival(new URLSearchParams(q))===null));
let landings=0,detours=0;
for(const f of features.filter(t=>t.district&&!t.collar)){
 for(let j=0;j<f.floors;j++){
   const raw=arrival(new URLSearchParams('inside='+f.id+'&floor='+(j+1)));
   const a=insideView(f,j,grid),b=insideView(f,j,physical);
   const label=f.id+'/'+j;
   assert.ok(a&&b&&raw&&raw[7].j===j&&a[7].f===f,label);
   const [,,x,y,z,yaw,pitch]=a;
   assert.ok(Math.abs(y-baseY(f,j)-1.75)<.001&&ceilingY(f,j)-y>.235&&Number.isFinite(x+y+z+yaw+pitch),label);
   assert.ok(inBlock(f,x,z)&&clearBody(grid,x,y-1.75,z),label);
   assert.ok(Math.hypot(x-b[2],z-b[4])<.021,label);
   if(x!==raw[2]||z!==raw[4])detours++;
   landings++;
 }
}
verify('All interior stops are supported in both the worker and packed browser grid',landings===792,{landings,detours});
verify('A removed floor never accepts a walking teleport',!insideView(byKey.get('348'),1,{ray(){return null}}));
verify('Accommodation table distinguishes the single and four-person teaching examples',
 kit(byKey.get('161'),0).filter(a=>a.k===0&&a.tag==='bed').length===1&&
 kit(byKey.get('162'),0).filter(a=>a.k===0&&a.tag==='loft').length===4);
const sample={'335':['computer','shelf'],'103':['loft'],'492':['audience'],'348':['pupil'],'302':['court'],'216':['tank'],'262':['rack'],'109':['meal'],'333':['case'],'558':['bench']};
for(const [id,tags] of Object.entries(sample))for(let j=0;j<tags.length;j++)
 assert.ok(kit(byKey.get(id),j).some(o=>o.tag===tags[j]),id+' '+tags[j]);
verify('Different room programs have distinct contents',true,{examples:Object.keys(sample).length});
const all=new Set(s.site.campusParts.map(a=>a[1]*256+a[2]));
let suites=0,pieces=0,issues=new Set(),absent=0,overlaps=[],outside=0;
for(const f of features.filter(f=>!f.collar)){
 const p=planFor(f),shaft=p.stair?.space;
 for(let j=0;j<f.floors;j++){
  suites++;
  const items=kit(f,j);if(!items.length)absent++;
  for(let a of items){
   if(shaft&&Math.abs(shaft.x-a.x)<(shaft.w+a.w)*.5&&Math.abs(shaft.z-a.z)<(shaft.d+a.d)*.5)
     overlaps.push([f.id,j,a.tag]);
   const r=floorFor(f,j).rooms[a.k],X=r.spin?r.d:r.w,Z=r.spin?r.w:r.d;
   if(Math.abs(r.x-a.x)+a.w/2>X/2+.036||Math.abs(r.z-a.z)+a.d/2>Z/2+.036)outside++;
  }
  const mesh=makeFloor(f,j,0,titles);
  assert.ok(mesh.count&&mesh.count<=65536&&mesh.data.length===mesh.count*12&&mesh.data.every(Number.isFinite));
  const data=new Uint32Array(mesh.data.buffer);
  for(let {start,end,slot,bit} of mesh.groups){
   for(let k=start;k<end;k+=12){
      if(data[k+9]!==256*slot+bit||[4,5,6].some(i=>mesh.data[k+i]<=0))throw Error('Corrupt instance at '+f.id+'/'+j);
   }
  }
  assert.ok(makeFloor(f,j,2,titles).count<=mesh.count);
  if(j<f.floors-1&&p.stair)assert.ok(all.has(deckSlot(f,j+1)*256+16));
  assert.ok(lining(f).length===4&&usage[useOf(f,j)]);
  pieces+=mesh.count;
  for(let {start,end,slot,bit} of mesh.groups){
    if(!all.has(slot*256+bit))issues.add(f.id+'-'+slot+'-'+bit);
    if(start%12||end%12||start>=end)throw Error('Mesh grouping');
  }
 }
}

verify('Every simulated storey has finite geometry and an equipment schedule',suites===2035&&!absent,{suites,pieces,absent});
verify('All furniture fits its assigned room and avoids the stair void',!overlaps.length&&!outside,{outside,overlaps:overlaps.slice(0,10)});
verify('Every decorative batch is linked to a physical member',issues.size===0,{unlinked:[...issues].slice(0,10)});
const misses=[],byId={},stats={good:0,total:0};
for(const f of features.filter(f=>f.district&&!f.collar&&f.floors>1)){
 const t=planFor(f).stair;
 for(let j=0;j<f.floors-1;j++){
   const y=baseY(f,j),top=baseY(f,j+1);
   const P=t.entry-.56,E=t.entry+t.span+.456;
   const [x,z]=at(t.r,P,-.686);
   const c={at:[x,y+1.75,z],vel:[0,0,0]};
   const errors=[],deltas=[];
   for(const [u,v,h] of [[E,-.686,y+(top-y)/2],[E,.686,y+(top-y)/2],[P,.686,top],[E,.686,y+(top-y)/2],[E,-.686,y+(top-y)/2],[P,-.686,y]]){
      const [a,b]=at(t.r,u,v),dx=a-c.at[0],dz=b-c.at[2];
      const n=Math.ceil(Math.hypot(dx,dz)/.078);
      for(let i=0;i<n;i++)walkDistrict(c,grid,dx/n,dz/n,1/60,false,false,103);
      for(let k=0;k<18;k++)walkDistrict(c,grid,0,0,1/60,false,false,103);
      const miss=Math.hypot(c.at[0]-a,c.at[1]-1.75-h,c.at[2]-b);
      if(miss>.183)errors.push([u,v,h,...c.at].map(n=>+n.toFixed(2)));
      deltas.push(+miss.toFixed(3));
   }
   stats.total++;
   if(errors.length){if(!byId[f.id])misses.push([f.id,j,deltas,errors[0]]);byId[f.id]=(byId[f.id]||0)+1;}
   else stats.good++;
 }
}

verify('Walk up, turn, walk back down all flights via the actual player controller',
 stats.total===606&&stats.good===stats.total,{stats,misses:misses.slice(0,5)});
console.log('Campus interior checks passed:',passed);
