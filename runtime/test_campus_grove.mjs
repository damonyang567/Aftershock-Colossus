import assert from 'node:assert/strict';
import {features,inBlock} from './campus/records.mjs';
import {trees} from './campus/groves.mjs';
import {clearance,crownOffset} from './campus/branchClearance.mjs';
import {template,silhouette} from './campus/boughs.mjs';
let shape=0,maxRadius=0;
for(let j=0;j<9;j++)for(const t of [template(j,false),template(j,true),silhouette(j)]){
  for(let k=0;k<t.length;k+=8)maxRadius=Math.max(maxRadius,Math.hypot(t[k],t[k+2]));
  shape++;
}
assert.ok(maxRadius<1.287);
console.log('[PASS] Crown envelope bounds every detail level',JSON.stringify({shape,maxRadius}));
let points=0,trimmed=0,plain=0,shaped=0,plates=0,violations=[];
const sites=features.filter(f=>!f.collar).map(f=>{
  const p=f.rings[0],x=p.filter((_,i)=>!(i%2)),z=p.filter((_,i)=>i%2);
  return {f,x:Math.min(...x),z:Math.min(...z),X:Math.max(...x),Z:Math.max(...z)};
});
for(const tree of trees){
 const {x,z}=tree,c=clearance(tree);
 const r=tree.r*1.287;
 if(c.kept.length)trimmed++;
 const close=sites.filter(b=>x+r>=b.x&&x-r<=b.X&&z+r>=b.z&&z-r<=b.Z);
 if(!close.length)continue;
 for(let j=0;j<72;j++){
   const a=2*Math.PI*j/72,u=Math.sin(a)*r,v=Math.cos(a)*r;
   const [U,V]=crownOffset(tree,u,v);
   assert.ok(Number.isFinite(U+V)&&Math.hypot(U,V)<=r+.001);
   if(u===U&&v===V)plain++;else shaped++;
   for(const q of c.kept){
      assert.ok(q.u*U+q.v*V<=q.limit+.001);plates++;
   }
   for(const b of close)for(const t of [.33,.67,1]){
      points++;
      if(inBlock(b.f,x+t*U,z+t*V))violations.push([tree.slot,b.f.id,j,t]);
   }
 }
}
assert.ok(plain>shaped&&shaped>100&&violations.length===0,JSON.stringify({plain,shaped,plates,points,fail:violations.slice(0,5)}));
console.log('[PASS] Wall-facing branches clear the campus footprints',JSON.stringify({plain,shaped,trimmed,points,plates,violations:violations.length}));
