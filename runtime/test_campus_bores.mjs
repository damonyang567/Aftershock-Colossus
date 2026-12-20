// node runtime/test_campus_bores.mjs
// Same F3 camera, oblique line of fire and three incisions as the
// browser check. Also exercise address packing after many cuts on a deck.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {map} from './campus/build.mjs';
import {byKey} from './campus/records.mjs';
import {baseY} from './campus/spaces.mjs';
import {metricGrid} from './campus/metres.mjs';
import {insideView} from './campus/indoorView.mjs';
import {makeFloor,deckSlot} from './campus/roomArt.mjs';
import {MAX_RECORDS} from './campus/damage.mjs';
const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,q=w.state.colossus;
const f=byKey.get('348'),j=2,deck=deckSlot(f,j);
const [,,x,y,z]=insideView(f,j,metricGrid(s.field));
const step=(n=1)=>{
 for(let i=0;i<n;i++){
   w.step();assert.equal(w.stats().diff,0);
   if(w.tick%9===0){w.snapshot();s.effects.length=0;}
 }
 return q.campusState();
};
const check=(message,ok,stats)=>{
 assert.ok(ok,message+' '+JSON.stringify(stats));console.log('[PASS]',message,JSON.stringify(stats));
};
function cuts(v,slot){
 const word=v.visible[slot],start=(word>>>16)*4,n=(word>>>8)&31;
 assert.ok(start+n*8<=v.damage.length&&v.damage.length<=MAX_RECORDS*4);
 return Array.from({length:n},(_,i)=>Array.from(v.damage.subarray(start+8*i,start+8*i+8)));
}
function shoot(dx,dy,dz){
 const length=Math.hypot(dx,dy,dz);dx/=length;dy/=length;dz/=length;
 const h=s.field.ray(x*.5,y*.5,z*.5,dx,dy,dz,100);
 assert.ok(h);
 w.act({tool:1,owner:1,tick:w.tick+1,seed:784,mat:0,dx,dy,dz,ox:x/2,oy:y/2,oz:z/2,
   x:x*.5+dx*h.d,y:y*.5+dy*h.d,z:z*.5+dz*h.d});
 return step(15);
}
const aim=offset=>shoot(-170.0375-x,7.705-y,-216.5125+offset-z);
const v=aim(0),tunnels=cuts(v,deck).filter(a=>a[3]===16&&a[7]>0);
assert.equal(tunnels.length,1);
const [a,b,c,,d,e,g,r]=tunnels[0],h=baseY(f,j),t=(h-b)/(e-b);
const u=a+(d-a)*t,l=c+(g-c)*t;
const crossed=(X,Z)=>s.field.ray(X/2,(h+.08)/2,Z/2,0,-1,0,.096,false);
const mid=crossed(u,l),edge=crossed(u-.37,l);
check('The inclined bore crosses a small tile patch, with supporting material alongside',
 !mid&&edge?.owner?.kind==='slab'&&t>0&&t<1&&Math.abs(r-.188)<1e-6&&!q.stats.sawnFurniture,
 {centre:[u,h,l],radius:r,edge:edge?.owner?.kind});
const m=makeFloor(f,j,0),inks=new Uint32Array(m.data.buffer,m.data.byteOffset);
let shadows=0;
for(let k=0;k<m.data.length;k+=12)if(inks[k+8]>>>24===58){
 shadows++;assert.equal(m.data[k+10]>>1,deck);
}
check('The contact layer refers to the same slab as the tiles',shadows>20,{shadows});
aim(.145);const open=aim(-.145);
const tracks=q.fracture.fittings.slots.filter(o=>o?.f===f.index&&o?.j===j);
check('Completing the cut frees one damaged desk with a clipped moving surface',
 tracks.length===1&&tracks[0].cuts?.length>0&&q.stats.sawnFurniture===1&&
 cuts(open,tracks[0].slot).every(a=>a[3]===1&&a[7]===0)&&!q.fracture.bore,
 {props:q.stats.sawnFurniture,cuts:tracks[0]?.cuts?.length});
step(90);
assert.ok(tracks[0].b.sleep&&tracks[0].b.r[4]<.998);
let points=0;
for(let i=0;i<30;i++){
 const X=x+.39*Math.floor(i/6),Z=z+(i%6)*.353;
 if(s.field.ray(X/2,(h+.06)/2,Z/2,0,-1,0,.071,false)?.owner?.kind!=='slab')continue;
 w.drill([X/2,(h+.035)/2,Z/2],[0,-1,0],.25,.046,191+i);
 points++;
}
const sample=step(2),packed=cuts(sample,deck);
check('Dense cuts stay within the record budget and preserve material accounting',
 points>20&&packed.length<=18&&packed.some(a=>a[7]>0)&&packed.some(a=>a[7]===0)&&
 packed.every(a=>a.every(Number.isFinite))&&!q.fracture.bore&&w.stats().diff===0,
 {points,records:packed.length,diff:w.stats().diff});
