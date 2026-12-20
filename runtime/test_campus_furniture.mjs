// Colossus map 103. Check actual moving material against the instance
// records uploaded to the campus pass. No synthesized poses or mesh edits.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {count} from '../aftershock-src/solid/runs.js';
import {withColossus} from './colossus/physics.mjs';
import {newPose,encodePose,ACT} from './colossus/rig.mjs';
import {map} from './campus/build.mjs';
import {features,byKey,FITTING_START,FITTING_LIMIT} from './campus/records.mjs';
import {kit} from './campus/roomKits.mjs';
import {releasedFixtures} from './campus/interior.mjs';
import {makeFloor,singleFixture} from './campus/roomArt.mjs';
import {baseY,ceilingY} from './campus/spaces.mjs';
import {fixtureStock} from './campus/roomStock.mjs';
import {closeup} from './campus/locator.mjs';

let passed=0;
function check(label,ok,data){
 assert.ok(ok,label+' '+JSON.stringify(data));passed++;console.log('[PASS]',label,JSON.stringify(data));
}
const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,q=w.state.colossus;
const act=e=>w.act({owner:1,tick:w.tick+1,seed:37643,...e});
const volume=runs=>runs.reduce((t,a)=>t+count(a),0);
const seen=new Set(),kinds=new Set();
let samples=0,peak=0,tip=false,fall=0,reused=0,original=0;
const prior=new Map();
function frame(){
 const state=q.campusState(),track=q.fracture.fittings;
 const slots=new Set(),n=state.objects?.length/8||0;
 assert.equal(n,track.count);assert.ok(n<=FITTING_LIMIT);
 peak=Math.max(peak,n);
 for(let j=0;j<n;j++){
   const [index,level,id,slot,x,y,z,bodyId]=state.objects.subarray(8*j,8*j+8);
   const f=features[index],a=kit(f,level)[id],item=track.slots[slot-FITTING_START];
   const b=s.moves.byID[bodyId];
   assert.ok(b&&item.b===b&&b.units.some(u=>u.runs===item.runs));
   assert.ok(Math.hypot(2*b.x-x,2*b.y-y,2*b.z-z)<.000061);
   assert.ok(!slots.has(slot));slots.add(slot);
   if(prior.has(slot)&&prior.get(slot)!==b)reused++;
   prior.set(slot,b);
   const word=state.visible[slot],offset=(word>>>16)*4;
   assert.ok((word&1)===1&&((word>>13)&7)===1&&state.damage[offset]===1);
   const rot=state.damage;
   // Applying the published matrix to the original centroid must recover
   // the current position, all three coordinates in world metres.
   const d0=[x,y,z];
   for(let t=0;t<3;t++){
     const k=offset+4+t*4;
     assert.ok(Math.abs(rot[k]*b.cx*2+rot[k+1]*b.cy*2+rot[k+2]*b.cz*2+rot[k+3]-d0[t])<.000158);
   }
   if(rot[offset+9]<.88)tip=true;
   fall=Math.max(fall,b.cy*2-y);
   if(!seen.has(b)){
     seen.add(b);
     kinds.add(a.tag);
     const props=singleFixture(f,level,id,slot);
     assert.ok(props.count>0&&props.groups.every(g=>g.bit===1&&g.slot===slot));
     const expected=fixtureStock(a,baseY(f,level),ceilingY(f,level));
     assert.equal(volume(expected),volume(item.runs));
     const group=state.visible[f.roomSlot+level],mask=2<<(a.k&1);
     if(group&mask){
       const start=(group>>>16)*4;
       let clear=false;
       const hidden=releasedFixtures(state.freed).get(f.roomSlot+level);
       if(hidden?.has(id)){
          // For a whole item the exact floor instance range is removed.
          // Verify both the object and any contact shadow disappeared.
          const before=new Set(hidden);before.delete(id);
          const shadow=Number(!['board','exhibit','curtain','menu','tank','rim','court'].includes(a.tag));
          for(let lod=0;lod<=2;lod++){
            const reference=makeFloor(f,level,lod,{},before);
            const shown=makeFloor(f,level,lod,{},hidden);
            const whole=singleFixture(f,level,id,slot,lod);
            assert.equal(reference.count-shown.count,whole.count+(lod?0:shadow));
          }
          clear=true;
       }
       for(let l=0;l<((group>>>8)&31);l++){
         const k=start+l*8,t=rot;
         if(!(t[k+3]&mask))continue;
         const pos=[a.x,2*b.cy,a.z];
         if(pos.every((v,i)=>v>=t[k+i]-.053&&v<=t[k+4+i]+.053)){clear=true;break;}
       }
       if(!clear)original++;
     }
   }
   samples++;
 }
 assert.equal(w.stats().diff,0);
}
function tick(n){for(let i=0;i<n;i++){w.step();if(w.tick%6===0){w.snapshot();s.effects.length=0;}frame();}}
const f=byKey.get('103'),[,,x,,z,yaw]=closeup(f),dx=Math.sin(yaw),dz=Math.cos(yaw);
for(let d=0;d<42;d+=1.52){
 const g=newPose(x+d*dx,-.4,z+d*dz,yaw);g.run=true;g.pace=1;g.phase=(d*.025)%1;
 act(encodePose(g));tick(4);
}
act({tool:ACT.STEP,x:x+38*dx,z:z+38*dz,y:-.4,dx:yaw,dy:1,mat:1,alt:true});
tick(105);
check('Whole furniture is debited once and has live poses',seen.size>=3&&samples>60&&peak>2,
 {items:seen.size,kinds:[...kinds],samples,peak});
check('Original furniture disappears in the same frame',!original,{stale:original});
check('Falling pieces rotate, lose height and retire when their carrier breaks',
 fall>1.1&&tip&&q.stats.fittingRetired>0&&q.stats.fittings-q.stats.fittingRetired===q.fracture.fittings.count,
 {fallMetres:+fall.toFixed(2),reused,retired:q.stats.fittingRetired,diff:w.stats().diff});
console.log('Campus fitting checks passed:',passed);
