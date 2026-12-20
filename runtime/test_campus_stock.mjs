// node runtime/test_campus_stock.mjs
// Compare rendered groups with the actual post-build solid packets.
// Check every storey, not just the first instance of a repeated layout.
import assert from 'node:assert/strict';
import {features} from './campus/records.mjs';
import {build} from './campus/build.mjs';
import {kit} from './campus/roomKits.mjs';
import {baseY,ceilingY} from './campus/spaces.mjs';
import {fixtureStock} from './campus/roomStock.mjs';
import {record} from '../aftershock-src/solid/packet.js';
import {touches} from '../aftershock-src/solid/lattice.js';
import {budget} from './campus/spanBudget.mjs';
import {maxLoose,maxTouch,standingRows,spanLimit} from '../aftershock-src/spans.js';

const city=build(),load=city.nodes.reduce((t,n)=>t+n.count,0);
const campus=budget('?map=103');
const test=(label,ok,note)=>{
 assert.ok(ok,label+' '+JSON.stringify(note));console.log('[PASS]',label,JSON.stringify(note));
};
test('Only the campus reallocates a slice of loose address space',load<campus.standingRows&&
  campus.standingRows+campus.maxLoose===spanLimit&&campus.standingRows+campus.maxTouch===standingRows+maxTouch&&
  ['','?map=2','?map=100','?map=102','?entry=103'].every(t=>{
    const b=budget(t);
    return b.standingRows===standingRows&&b.maxLoose===maxLoose&&b.maxTouch===maxTouch;
  }),{load,limit:campus.standingRows});
let raw=0,panes=0,pages=0,leaves=0;
for(const n of city.nodes){
 const a=record(n.id,n.peek(),0,n.surface,n.blend);
 const glass=a.data.length/4-a.n-a.foliage;
 raw+=a.n;panes+=glass;leaves+=a.foliage;
 if(glass)pages+=Math.ceil(glass/4)*4;
}
test('Standing and glass streams account for every initial span, padding excluded',
 raw+panes+leaves===load&&raw<campus.standingRows&&pages<131072&&panes>0,{raw,panes,pages,leaves});
const overlap=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
const signature=a=>a.slice(0,7).join(',');
const kinds=new Map(),unsupported=[],hits=[],missing=[],stray=[],blank=[];
let netPosts=0,floors=0,objects=0,runs=0,carried=0,legs=0;
for(const f of features.filter(f=>f.district&&!f.collar)){
 const frame=city.frames[f.index],obstacles=[];
 const inventory=Array.from({length:f.floors},()=>new Set());
 for(const n of frame.nodes){
    const gym=n.kind==='furniture'&&n.inside===8;
    if(gym){assert.equal(f.id,'369');netPosts+=n.count;}
    const room=n.kind==='furniture'&&!gym;
    for(const a of n.peek()){
       if(room){
          const row=inventory[n.roomLevel],key=signature(a);
          assert.ok(!row.has(key),f.id+' duplicated furniture core');
          row.add(key);
       }else if(n.kind!=='roof')obstacles.push(a.slice());
    }
 }
 for(let j=0;j<f.floors;j++){
   floors++;
   const y=baseY(f,j),Y=ceilingY(f,j),bottom=Math.round(40*y);
   const structure=obstacles.filter(a=>a[1]<Y*40&&a[4]>bottom);
   const items=kit(f,j),prior=[];
   const stages=items.filter(a=>a.tag==='stage').flatMap(a=>fixtureStock(a,y,Y));
   for(let i=0;i<items.length;i++){
      const a=items[i],name=f.id+'/'+j+'/'+a.tag+'/'+i;
      if(!a.core){
        if(a.tag!=='tank'&&a.tag!=='court')blank.push(name);
        continue;
      }
      objects++;kinds.set(a.tag,1+(kinds.get(a.tag)||0));
      const parts=fixtureStock(a,y,Y);
      assert.ok(parts.length,name);
      const feet=new Set(parts.filter(r=>r[1]===bottom));
      if(!feet.size&&a.tag==='lectern'){
         for(const r of parts)if(stages.some(b=>b[4]===r[1]&&touches(b,r)))feet.add(r);
         carried++;
      }
      if(['board','desk','computer','meal','pupil','bench'].includes(a.tag)){
        assert.ok(feet.size===2,name+' base contacts');legs++;
      }
      for(let k=0;k<parts.length;k++)for(const b of parts){
        if(!feet.has(b)&&[...feet].some(c=>touches(c,b,1)))feet.add(b);
      }
      if(feet.size!==parts.length)unsupported.push(name);
      for(const b of parts){
        assert.ok(b[1]>=bottom&&b[4]<=Math.round(40*Y)&&b[4]>b[1]&&b[3]>b[0]&&b[5]>b[2],name+' bounds');
        if(!inventory[j].delete(signature(b)))missing.push(name);
        if(structure.some(other=>overlap(b,other))||prior.some(other=>overlap(b,other)))hits.push(name);
        prior.push(b);runs++;
      }
   }
   if(inventory[j].size)stray.push(f.id+'/'+j);
 }
}
test('Every campus furniture group has its own modeled stock',!blank.length&&!missing.length&&!stray.length&&floors===792&&
    objects>=57580&&kinds.size>=45&&netPosts===64,{objects,runs,floors,netPosts,kinds:kinds.size,missing:missing.length,stray:stray.length});
test('No double volumes or collisions with columns, stairs, partitions and exterior masonry at rest',
   !hits.length,{hits:hits.length,first:hits.slice(0,6)});
test('Each group connects to the floor or an actual raised dais',!unsupported.length&&legs>11000&&carried===3,
  {twoSupports:legs,onStage:carried,unsupported:unsupported.length,first:unsupported.slice(0,6)});
