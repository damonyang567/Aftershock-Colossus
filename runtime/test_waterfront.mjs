// Draw records stay out of the building solver, but must survive a full
// packet round trip, and the orbit camera needs to see those same towers.
import assert from 'node:assert/strict';
import {record,SKYLINE} from '../aftershock-src/solid/packet.js';
import {decodeRun} from '../aftershock-src/solid/runs.js';
import {perimeter} from './colossus/perimeter.mjs';
import {MAPS} from './colossus/grid.mjs';
import {skylineFor} from './colossus/occlusion.mjs';
let passed=0;
function check(label,b,data={}){
  assert.ok(b,label+' '+JSON.stringify(data));
  console.log('[PASS]',label,JSON.stringify(data));passed++;
}
for(const id of [2,100]){
  const plan=MAPS[id],name=plan.name+' / ',rows=perimeter(id);
  const x=plan.width*.5,z=plan.depth*.5;
  check(name+'all waterfront stock uses in-range lattice coordinates',
    rows.every(r=>r.slice(0,6).every(k=>Number.isInteger(k)&&k>=-32768&&k<32768)&&
      r[0]<r[3]&&r[1]<r[4]&&r[2]<r[5]&&r[6]>=64&&r[6]<=89),{rows:rows.length});
  check(name+'each span stays outside playable land by at least 10 metres',
    rows.every(r=>Math.max(-r[3]/80-x,r[0]/80-x,-r[5]/80-z,r[2]/80-z)>=10));
  const heights=rows.filter(a=>a[6]>=64&&a[6]<=75);
  check(name+'west brick lofts and eastern glass skyline',
    heights.some(a=>a[6]>=68&&a[6]<72&&a[3]<0)&&heights.some(a=>a[6]>=72&&a[0]>0&&a[4]/80>40));
  check(name+'ferry channel and bridge remain clear',
    rows.every(a=>a[2]/80>=-z||a[0]/80>=303||a[3]/80<=-303||a[2]/80>=-z-16&&Math.abs(a[0]/80)>x));
  check(name+'new skyline has lamps, trees, planted squares and continuous roads',
    [79,80,81,82,83,84,85,86,87,88,89].every(m=>rows.some(a=>a[6]===m)));
  const packed=record(SKYLINE,rows);
  check(name+'wire data preserves every coordinate and shade',
    packed.n===rows.length&&rows.every((a,i)=>decodeRun(packed.data,4*i).every((v,j)=>v===a[j])));
  const again=perimeter(id);
  check(name+'the worker and the camera rebuild identical banks',
    rows.length===again.length&&rows.every((r,i)=>r.every((v,j)=>v===again[i][j])));
  const test=skylineFor(id);
  let inside=0,blocked=0,above=0;
  for(let i=0;i<901;i++){
    const zz=(i/450-1)*(z-5);
    for(const s of [-1,1]){
      const dir=[s,0,0];
      if(test([s*(x-18),3,zz],dir,18))inside++;
      if(test([s*(x-18),17,zz],dir,117))blocked++;
      if(test([s*(x-18),109,zz],dir,117))above++;
    }
  }
  check(name+'camera remains free in the city and above, blocked on the bank',
    !inside&&!above&&blocked>500,{inside,blocked,above});
}
console.log('Waterfront checks passed:',passed);
