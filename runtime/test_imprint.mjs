// node runtime/test_imprint.mjs. Metres, actual downward collision rays.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {ACT,MAPS} from './colossus/rig.mjs';
import {solePressure,TOES,PRINTS} from './colossus/imprint.mjs';
import {cityLighting,CITY_LIGHT_FLOATS} from './colossus/ash.mjs';
import {ImpactField} from './colossus/impactField.mjs';
let checks=0;
const test=(name,pass,detail={})=>{assert.ok(pass,name+' '+JSON.stringify(detail));checks++;console.log('[PASS]',name,JSON.stringify(detail))};
const w=new World(withColossus(communityGames.find(g=>g.id===100))),q=w.state.colossus;
const h=(x,z)=>.38-w.solver.field.ray(x,.38,z,0,-1,0,24).d;
function step(x,z,side,yaw,run=false,heavy=false){
 w.act({tick:w.tick+1,owner:1,seed:553,x,y:h(x,z),z,tool:ACT.STEP,dy:side,dx:yaw,mat:run?1:0,alt:heavy});
}
for(const [sign,z,yaw,run] of [[1,22,0,false],[-1,-22,Math.PI/2,true]]){
 const sample=(a,b)=>-h(a*Math.cos(yaw)+b*Math.sin(yaw),z-a*Math.sin(yaw)+b*Math.cos(yaw));
 const label=sign>0?'Right':'Left';
 step(0,z,sign,yaw,run);
 const toes=TOES.map(([x,y])=>sample(x*sign,y));
 const inner=sample(-2.37*sign,-.93),outer=sample(2.37*sign,-.93);
 test(label+' sole leaves five depressed toe centres',toes.every(t=>t>.83),{toes});
 test(label+' sole has a higher arch on the medial side',outer>inner+.47&&outer>.7,{inner,outer});
 test(label+' heel and outside edge respect orientation',sample(0,-3.56)>.72&&sample(4.31,0)<.08);
 test(label+' stance matches gait depth',Math.abs(sample(0,0)-(run?1.85:1.24))<.17,{depth:sample(0,0)});
}
step(0,45,-1,.1,false,true);
test('Heavy step creates a deep pad plus softer wide rim',h(0,45)<-3.27&&h(5,45)<-.4&&h(5,45)>-2.05&&w.stats().diff===0,{pad:h(0,45),rim:h(5,45)});
let mismatch=0;
for(let i=-35;i<=35;i++)for(let j=-54;j<=54;j++){
 const a=solePressure(1,i/10,j/10,.219);
 if(a!==solePressure(-1,-i/10,j/10,.219)||a<0||a>1)mismatch++;
}
test('Full contact surface mirrors exactly',!mismatch,{samples:71*109});
const fx=new ImpactField();
for(let i=0;i<24;i++)fx.foot(i*22,{x:7*i,z:0,level:-1,depth:1.24,yaw:.73,side:i%2?1:-1,heavy:false});
const frame=cityLighting({elapsed:2},fx.snapshot(539),MAPS[100]);
test('Small track cache uses correct yaw and mirrored side',frame.length===CITY_LIGHT_FLOATS&&frame[56]===PRINTS&&
 frame[60]===161&&Math.abs(frame[63]-Math.sin(.73))<1e-6&&frame[66]===1&&frame[74]===-1&&frame.every(Number.isFinite));
fx.crater(540,{x:161,z:0,rx:38});
test('New crater retires the covered marks and leaves distant tracks',fx.prints.length>0&&fx.prints.every(p=>p.x<128));
const old=h(0,22);
for(let i=0;i<16;i++)step(0,66+6.5*i,i%2?1:-1,0);
test('Older physical cuts persist beyond the cosmetic cache',q.fx.prints.length===PRINTS&&q.fx.prints.every(s=>s.z>50)&&Math.abs(h(0,22)-old)<1e-6&&w.stats().diff===0,{still:h(0,22),diff:w.stats().diff});
console.log('Imprint checks passed:',checks);
