// Synchronise offline motion and birth with the next solo turn.
// A real browser probe checks delivery independently from these unit tests.
import assert from 'node:assert/strict';
import {StepClock} from './colossus/stepClock.mjs';
import {ACT} from './colossus/rig.mjs';
let count=0;
function check(test,a,b){
 assert.deepEqual(a,b,test);count++;console.log('[PASS]',test);
}
const initial=()=>({streetTick:101,stats:{spent:8300,behind:67,tick:55}});
const next=(p={},tool=ACT.POSE,frame=192)=>new StepClock().issue({...initial(),...p},frame,tool);
for(const tool of [ACT.ALERT,ACT.EXIT,0,1,250])check('Original command time '+tool,next({},tool),192);
for(const key of ['syncing','company','pendingReset','loading','zombies','playing'])check('Native during '+key,next({[key]:true}),192);
for(const t of [null,undefined,NaN,0,-1,Infinity,42.5])check('Invalid session time '+t,next({streetTick:t}),192);
check('No congestion estimate during cold boot',next({stats:{spent:135,behind:26}}),188);
check('No artificial alert offset',next({},ACT.ALERT),192);
check('Detonation on the solo turn even during a backlog',next({},ACT.BIRTH),188);
check('Slow motion birth uses the next turn when the last is displayed',next({streetTick:188},ACT.BIRTH),189);
check('Quiet status without engine counters',next({stats:null}),188);
check('Nearby frame uses solo horizon',next({streetTick:182}),188);
check('A lapse in the simulation counter does not imply input lag',next({stats:{spent:9555,tick:22,behind:0}}),188);
check('Schedule near the confirmed city, not the step counter',next({}),188);
const live=new StepClock(),c=initial();
check('Keep matching sole and pose together',[ACT.STEP,ACT.POSE].map(t=>live.issue(c,152,t)),[148,148]);
check('Pending command order with a frozen snapshot',live.issue(c,157,ACT.POSE),153);
check('No reordering after appearing',live.issue(c,170,ACT.BIRTH),166);
check('No earlier pose can pass the birth command',live.issue(c,177,ACT.POSE),173);
live.reset();check('Restart discards the old floor',live.issue(c,152,ACT.POSE),148);
let forward=true,paired=true,max=0,changed=0;
for(let fps of [12,24,60,144]){
  live.reset();let previous=0;
  for(let frame=1;frame<=600;frame++){
    const tick=120+Math.floor(frame*60/fps);
    c.streetTick=tick-Math.round(6+80*Math.sin(frame*.027)**2);c.stats.behind=tick-c.streetTick;
    const tool=frame%7===0?ACT.STEP:ACT.POSE;
    const due=live.issue(c,tick,tool);
    if(due<previous||due>tick||due<=c.streetTick)forward=false;
    if(tool===ACT.STEP&&live.issue(c,tick,ACT.POSE)!==due)paired=false;
    if(due<tick)changed++;max=Math.max(max,tick-due);
    previous=due;
  }
}
check('No reversal or future publication across 2400 input frames',forward,true);
check('Foot commands remain paired with matching poses',paired,true);
check('Retiming actually takes place under load',changed>200&&max===4,true);
console.log('Step ordering checks passed:',count);
