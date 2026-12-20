// node runtime/test_birth_eye.mjs
import assert from 'node:assert/strict';
import {firstFrame} from './colossus/birthEye.mjs';
import {FIRE,READY,birthTime,CONTROL_AT} from './colossus/timing.mjs';
import {newPose,makeRig,sub,length,ease,encodePose,decodePose} from './colossus/rig.mjs';
let passed=0;
const check=(name,ok)=>{assert.ok(ok,name);console.log('[PASS]',name);passed++;};
const sample=(elapsed,entry,ground,manual=false,look=-.32)=>{
 const g=newPose(entry.at[0],ground,entry.at[2],entry.yaw);
 const age=elapsed-FIRE;
 g.unfold=1-ease((age-1.59)/1.72);
 g.brace=ease((age-.16)/.56)*(1-ease((age-1.96)/1.27));
 const c={fov:1.08},rig=makeRig(g);
 const phase=age<0?'charge':elapsed<READY?'emerge':'active';
 const api={g,rig,elapsed,phase,growth:ease((age-.15)/1.84)};
 firstFrame(c,entry,api,phase==='active'&&!manual?-.57:look,manual,0);
 return {g,rig,c};
};
for(const [map,x,z,start,ground,yaw] of [
 ['campus',-293.5,152.5,1.75,-14.63,-.2],
 ['crater',33.7,67,-10.25,-17.6,2.1],
 ['waterfront',-73.1,-224.4,-.5,-8.6,-3.1],
 ['flight',187,-566,99,-4,0],
 ['tower',.5,3.1,62.35,-7,.972]]){
 const entry={at:[x,start,z],yaw,pitch:.173};
 const original=structuredClone(entry);
 const initial=sample(0,entry,ground),during=sample(FIRE,entry,ground);
 check(map+' starts at the previous eye and holds through charge',
   length(sub(initial.c.at,entry.at))<1e-9&&length(sub(during.c.at,entry.at))<1e-9
   &&initial.c.pitch===entry.pitch&&initial.c.yaw===yaw&&initial.c.giantFov===1.08);
 let prev=initial.c,distance=0,jump=0,high=0,err=0;
 for(let i=0;i<=Math.ceil((CONTROL_AT+.1)*60);i++){
    const {rig,c}=sample(birthTime(i/60),entry,ground);
    const dx=length(sub(c.at,prev.at));distance+=dx;
    jump=Math.max(jump,dx);high=Math.max(high,Math.abs(c.pitch-prev.pitch));prev=c;
    if(![...c.at,c.pitch,c.yaw,c.giantFov].every(Number.isFinite)||c.at[1]<ground+.8)err++;
    for(const k of [0,1]){
      const limb=rig.contacts.find(p=>p.id==='forearm'+k);
      if(Math.abs(length(sub(limb.a,limb.b))-10)>.01)err++;
    }
 }
 check(map+' continuous position, tilt and forearm lengths even inside the crater',!err&&jump<1.41&&high<.065&&distance>19);
 const almost=sample(READY-.0001,entry,ground),end=sample(READY,entry,ground);
 check(map+' handoff matches active eye and uses normal locomotion bones',
   length(sub(almost.c.at,end.c.at))<1e-6&&Math.abs(almost.c.pitch-end.c.pitch)<1e-6&&end.g.brace===0&&
   Math.abs(end.c.at[1]-ground-56.77)<.002);
 const manual=sample(FIRE+1.83,entry,ground,true,-.402);
 check(map+' deliberate input overrides the unfolding tilt',manual.c.pitch===-.402);
 const sim=makeRig(decodePose(encodePose(end.g)));
 check(map+' first control pose still agrees with worker',length(sub(sim.eye,end.rig.eye))<.025);
 assert.deepEqual(entry,original);
}
console.log(passed+' first-person transformation checks passed');
