// node runtime/test_campus_fronts.mjs
import assert from 'node:assert/strict';
import {byKey,features,inBlock,courtsAndWater,pointIn} from './campus/records.mjs';
import {catalogue,lookup,closeup,overview,clearOfEaves,buildingAt} from './campus/locator.mjs';
import {arrival} from './campus/tour.mjs';
import {trees} from './campus/groves.mjs';
import {fixtures} from './campus/fixtures.mjs';
import {entrances,walks} from './campus/approaches.mjs';
import {localNames} from './campus/localNames.mjs';
import {architecture,profile} from './campus/architecture.mjs';
import {Mesh,P} from './campus/mesh.mjs';
import {inscriptions} from './campus/signs.mjs';
import {build} from './campus/build.mjs';
import {frontOf,sides} from './campus/fronts.mjs';
import {projectedFlight} from './campus/steps.mjs';

const pass=(label,data='')=>console.log('[PASS]',label,data);
assert.equal(catalogue.length,197);
for(const f of catalogue){
 const shot=closeup(f),[,,x,y,z]=shot;
 assert.equal(shot,arrival(new URLSearchParams({front:f.id})));
 assert.notEqual(shot,overview(f),f.id);
 assert.ok(shot.slice(2).every(Number.isFinite)&&y>0&&y<101&&Math.abs(x)<448&&Math.abs(z)<720);
 assert.ok(!buildingAt(x,y,z)&&clearOfEaves(x,y,z),'camera envelope '+f.id);
 assert.ok(!trees.some(t=>Math.hypot(Math.hypot(x-t.x,z-t.z)/t.r,
   (y-t.y-t.h*(t.k===2?.86:.69))/(t.h*(t.k===2?.236:.39)))<=1.12),'canopy '+f.id);
}
assert.ok(!arrival(new URLSearchParams({front:'constructor'})));
assert.ok(!arrival(new URLSearchParams({front:'99999'})));
pass('All catalogue IDs have distinct, unobstructed close-up origins',catalogue.length);
for(const [key,name] of Object.entries(localNames)){
 assert.ok(lookup(name).includes(byKey.get(key)),name);
 assert.ok(lookup(key).includes(byKey.get(key)),key);
}
for(const [word,id] of [['陆佑堂','565'],['孖屋','312'],['旧女学','378'],['马岗顶礼拜堂','338'],['陈序经故居','319'],['保卫处','303']])assert.ok(lookup(word).includes(byKey.get(id)),word);
pass('Historical names and original searches',Object.keys(localNames).length);
const site=build(),seen=new Set();
for(const f of catalogue){
 const walk=walks([f]);
 const plans=entrances(f);
 assert.equal(walk.length,plans.length);
 if(!plans.length)continue;
 const stairs=site.frames[f.index].nodes.filter(n=>n.kind==='stair'&&!n.inside);
 assert.equal(site.frames[f.index].nodes.filter(n=>n.kind==='stair'&&n.inside===8).length,f.floors-1,'indoor flights '+f.id);
 assert.equal(stairs.length,plans.length,f.id);
 seen.add(f.id);
 walk.forEach(([X,Z,u,v,d,w],index)=>{
   const {plan:[a,x,z,W,n,rise,run]}=projectedFlight(f,plans[index]);
   const D=d-run*.5;
   const xx=f.x+Math.cos(a)*x-Math.sin(a)*z,zz=f.z+Math.sin(a)*x+Math.cos(a)*z;
   assert.ok(Math.hypot(xx-X-D*u,zz-Z-D*v)<.001,'step origin '+f.id);
   assert.ok(Math.abs(W-2*w)<1e-6);
   const front=stairs[index].runs[0];
   assert.ok(Math.abs(front[4]/40-f.top-rise)<.06,'step height '+f.id);
   assert.ok(stairs[index].runs.length>=n);
   for(const t of [...trees,...fixtures]){
    const depth=(t.x-X)*u+(t.z-Z)*v;
    if(depth<0||depth>d+.48)continue;
    assert.ok(Math.abs((t.x-X)*v-(t.z-Z)*u)>w+.426,'forecourt '+f.id+' '+(t.type||'tree'));
   }
   for(let j=-w;j<=w;j+=.42)for(let k=.25;k<d;k+=.51){
    const x=X+k*u+j*v,z=Z+k*v-j*u;
    assert.ok(Math.abs(x)<=448&&Math.abs(z)<=720);
    assert.ok(!features.some(g=>inBlock(g,x,z))&&!courtsAndWater.some(([,r])=>pointIn(r,x,z)),f.id+' entrance overlaps a floor or water');
   }
 });
}
for(const k of ['241','278','312'])assert.equal(walks([byKey.get(k)]).length,2);
pass('Landing dimensions, step stock, paired doors and clear aprons',{sites:seen.size,flights:walks(catalogue).length});
assert.equal(byKey.get('338').floors,1);
assert.equal(byKey.get('371').floors,1);
assert.equal(byKey.get('486').floors,4);
assert.equal(byKey.get('104').floors,7);
assert.equal(profile(byKey.get('338'))[3],0x574964);
for(const [id,h] of [['333',6],['474',6],['492',6],['306',2.69]]){
 const f=byKey.get(id),roof=site.frames[f.index].nodes.find(n=>n.kind==='roof');
 const high=roof.runs.reduce((b,r)=>Math.max(b,r[4]/40),0);
 assert.ok(high>f.height+f.top+h,'crest stock '+id+' '+(high-f.height-f.top));
}
pass('Storeys and physical ridges on distinctive roofs');
const ink=inscriptions(),m=Mesh();architecture(m,ink);
const {vertices,data}=m.finish(),u=new Uint32Array(data.buffer);
const table=[],materials=new Set(),total=new Uint32Array(features.length);
for(const f of features){
 for(let j=0;j<f.levels;j++)table[f.slot+j]=f;
 if(f.collar)for(let j=0;j<36;j++)table[f.collar+j]=f;
}
for(let i=0;i<vertices*8;i+=8){
 const f=table[u[i+7]>>>8];assert.ok(f);
 if(!f.district)continue;
 total[f.index]++;materials.add(u[i+6]>>>24);
 assert.ok(Math.abs(data[i])<=448.003&&Math.abs(data[i+2])<=720.003,'edge '+f.id+' '+data[i]+','+data[i+2]);
}
for(const f of catalogue)assert.ok(total[f.index]>36,f.id);
for(let k=P.sash;k<=P.fanlight;k++)assert.ok(materials.has(k),'missing shader material '+k);
assert.ok(ink.words.size<256);
pass('Every campus façade clipped to the frame with visible trim',{triangles:vertices/3,labels:ink.words.size});
