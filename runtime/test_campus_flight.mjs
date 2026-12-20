// node runtime/test_campus_flight.mjs
// The flight path here goes through every closed campus building. The
// initial floor, ceiling and chair heights come from an actual snapshot.
import assert from 'node:assert/strict';
import {Standing} from '../aftershock-src/standing.js';
import {record} from '../aftershock-src/solid/packet.js';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {map} from './campus/build.mjs';
import {features} from './campus/records.mjs';
import {metricGrid} from './campus/metres.mjs';
import {insideView} from './campus/indoorView.mjs';
import {atticFrame} from './campus/ridges.mjs';
import {campusFlight} from './campus/flight.mjs';
import {closeup,overview} from './campus/locator.mjs';
const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,packed=new Standing(),grid=metricGrid(packed);
for(const n of s.nodes)if(!n.loose)packed.edit(n.id,record(n.id,n.peek(),0,n.surface,n.blend).data);

let passed=0;
function check(label,ok,stats){
 assert.ok(ok,label+' '+JSON.stringify(stats));passed++;
 console.log('[PASS]',label,JSON.stringify(stats));
}
{
let overlap=[],over=0,roofs=0,max=0,n=0,posts=0,braces=0,empty=[];
for(const f of features.filter(f=>!f.collar)){
 const q=atticFrame(f);if(!q)continue;
 roofs++;
 posts+=q.posts.length;braces+=q.bridges.length;
 let weight=0;
 const sorted=q.runs.slice().sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<sorted.length;i++){
   const a=sorted[i];n++;
   weight+=(a[3]-a[0])*(a[4]-a[1])*(a[5]-a[2])*a[8];
   for(let j=i+1;j<sorted.length;j++){
     const b=sorted[j];if(b[0]>=a[3])break;
     if(a[1]<b[4]&&b[1]<a[4]&&a[2]<b[5]&&b[2]<a[5]){
        over++;
        if(overlap.length<2)overlap.push([f.id,a.slice(0,6),b.slice(0,6)]);
     }
   }
 }
 if(!q.supported||q.newVolume>q.oldVolume)empty.push(f.id);
 max=Math.max(max,Math.abs(weight/q.oldMass-1));
}

check('Roof volumes never overlap and conserve the old mass',!over&&roofs===89&&max<1e-10&&!empty.length&&braces>800,{roofs,n,max,over,posts,braces,empty});
}
{
let bad=[],falseStops=0,contact=0,count=0,clipped=[],under=[],underGround=[];
let total=0,worst=0;
for(const f of features.filter(f=>f.district&&!f.collar)){
 let update=campusFlight(packed);
 for(const v of [closeup(f),overview(f)]){
   const old=v.slice(2,5).map(v=>v*.5),a=old.slice();
   update(a,old);
   if(Math.hypot(...a.map((v,i)=>v-old[i]))>.001)clipped.push(f.id);
 }
 const raw=insideView(f,0,grid);
 const p=raw.slice(2,5).map(v=>v*.5);
 const y=p[1];
 for(let j=0;j<Math.ceil((f.height+f.ridge+1)/.174);j++){
    const old=p.slice();p[1]+=.087;
    update(p,old);count++;
    worst=Math.max(worst,Math.hypot(...p.map((v,i)=>v-old[i])));
    if(Math.abs(p[1]-y-(j+1)*.087)>.02)contact++;
    if(packed.ray(...p,0,1,0,.034,false)||packed.ray(...p,0,-1,0,.034,false)){
      bad.push([f.id,j,...p]);break;
    }
 }
 total++;
 if(p[1]*2<f.top+f.height)falseStops++;
 const a=raw.slice(2,5).map(v=>v*.5);
 update=campusFlight(packed);
 for(let j=0;j<102;j++){
   const old=a.slice();a[1]-=.149;
   update(a,old);
 }
 if(a[1]*2<f.top+.39)under.push([f.id,a[1]*2-f.top]);
 for(let j=0;j<18;j++){let old=a.slice();a[1]+=.17;update(a,old);}
 if(a[1]*2<f.top+3.8)underGround.push(f.id);
}

check('Front and overview placements remain unchanged',!clipped.length,{buildings:total,clipped});
check('No solid eye intersections or stuck ascents while crossing floors',
 !bad.length&&!falseStops&&contact>1200&&worst<1,{samples:count,adjusted:contact,bad:bad.slice(0,5),falseStops,maxStepMetres:2*worst});
check('Pressing down cannot accumulate movement below ground',!under.length&&!underGround.length,{under,stuck:underGround});
}
console.log('Campus flight checks passed:',passed);
