import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {S} from '../aftershock-src/solid/runs.js';
import {withColossus} from './colossus/physics.mjs';
import {ACT,MAPS} from './colossus/rig.mjs';
import {CIRCUIT_FLOATS,CELL_WORDS,BASE_LOAD,wiring,Circuits} from './colossus/circuits.mjs';
import {CITY_LIGHT_FLOATS,cityLighting} from './colossus/ash.mjs';

let passed=0;
function test(name,ok,detail={}){
 assert.ok(ok,name);console.log('[PASS]',name,JSON.stringify(detail));passed++;
}
function room(a,p,x,z){
  const col=Math.floor((x/p.width+.5)*20),row=Math.floor((z/p.depth+.5)*30);
  const k=(row*20+col)*2;
  for(let i=0;i<6;i++){
    const id=(a[k+Math.floor(i/3)]>>>(8*(i%3)))&255;
    if(!id)return 0;
    const o=CELL_WORDS+4*id;
    if(x>=a[o]&&x<=a[o+2]&&z>=a[o+1]&&z<=a[o+3])return id;
  }
  return 0;
}
const bytes=(292+CITY_LIGHT_FLOATS)*4;
test('Light uniform stays aligned and under 16 KiB',bytes%16===0&&bytes<=16384,{bytes});
const blocked=new Float32Array(6*7);
for(let i=0;i<7;i++)blocked.set([-2,-2,2,2,12,.21],6*i);
test('Out-of-range layout falls back to intact lighting',
  wiring(MAPS[2],blocked)===null&&wiring(MAPS[2],new Float32Array(256*6))===null);
const one={blocks:new Float32Array([-4,-4,4,4,9,0, 20,20,28,28,10,0]),version:0},c=new Circuits(),p=MAPS[2];
test('Intact town needs no lighting override',!c.update(p,one,14));
one.blocks[5]=.38;one.version++;
const fade=c.update(p,one,15),first=fade[BASE_LOAD+1];
test('Only one damaged building starts to fade',first>0&&first<.18&&fade[BASE_LOAD+2]===0);
test('Pause freezes the fade',c.update(p,one,15)[BASE_LOAD+1]===first);
const d=c.update(p,one,87)[BASE_LOAD+1];
test('Power fades progressively without strobing',d>.99&&d>first);
test('Map borders do not darken neighbouring windows',
 room(fade,p,1,0)===1&&room(fade,p,21,22)===2&&room(fade,p,6,2)===0);
const u=cityLighting({elapsed:0},{tick:87,scars:[]},p,null,fade);
test('Upload preserves ownership and damage data',u[57]===1&&u.length===CITY_LIGHT_FLOATS&&u.slice(-CIRCUIT_FLOATS).every((v,i)=>v===fade[i]));
one.version=0;one.blocks[5]=0;
test('Rebuilding resets a blackout in one frame',!c.update(p,one,0));
test('Leaving the two giant maps clears the table',!c.update(null,null,0)&&c.plan===null);
for(const game of [aftershock,communityGames.find(q=>q.id===100)]){
  const w=new World(withColossus(game)),s=w.solver,plan=MAPS[game.id];
  const a=w.state.colossus.atlas,layout=wiring(plan,a.blocks),power=new Circuits();
  const check=(label,...v)=>test(plan.name+' / '+label,...v);
  check('All references are exactly representable',layout&&layout.slice(0,CELL_WORDS).every(n=>n>=0&&Number.isInteger(n)&&n<=16777215));
  let count=0,wrong=0,trace=[];
  for(let i=0;i<s.frames.length;i++){
    const f=s.frames[i];if(!f.extended)continue;
    for(const n of f.nodes)if(n.kind==='sash')for(const r of n.runs){
      if(r[6]!==10&&r[6]!==47)continue;
      for(const t of [.001,.25,.5,.75,.999]){
        const x=(r[0]+(r[3]-r[0])*t)*S,z=(r[2]+(r[5]-r[2])*t)*S;
        const owner=room(layout,plan,x,z);
        count++;
        if(owner!==i+1){wrong++;if(trace.length<2)trace.push({x,z,owner,expected:i+1});}
      }
    }
  }
  check('Every outer sash maps back to its own frame',count>10000&&!wrong,{count,wrong,trace});
  const initial=w.snapshot().status.town;
  check('Initial facades stay lit',!power.update(plan,initial,w.tick));
  const center=a.places[0];
  w.act({owner:1,tick:w.tick+1,seed:2841051,tool:ACT.BIRTH,x:center.x,y:0,z:center.z});
  let changed=0,intact=0,partial=0,complete=0;
  for(let t=0;t<135;t++){
    w.step(false);if(t%10!==0)continue;
    const status=w.snapshot().status,blocks=status.town.blocks;
    const data=power.update(plan,status.town,w.tick);
    if(!data)continue;
    for(let i=0;i<blocks.length;i+=6){
      const loss=blocks[i+5],value=data[BASE_LOAD+1+i/6];
      if(loss===0){intact++;if(value)changed++;}
      if(value>.1&&value<.95)partial++;
      if(value>.95)complete++;
    }
  }
  check('Only structural loss dims rooms, including partial outages',!changed&&intact>0&&partial>0&&complete>0,{changed,intact,partial,complete});
  check('No change to volume balance',w.stats().diff===0);
}
console.log('Circuit checks passed:',passed);
