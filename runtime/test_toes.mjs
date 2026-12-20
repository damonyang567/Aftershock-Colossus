import assert from 'node:assert/strict';
import {buildColossus} from './colossus/model.mjs';
import {newPose,makeRig,legMotion,stompAt,STOMP_END} from './colossus/rig.mjs';
import {TOE_TAG} from './colossus/foot.mjs';
import {SOLE_Z} from './colossus/soleSlope.mjs';
import {TOES,solePressure} from './colossus/imprint.mjs';
const q=buildColossus();
let checks=0;
function check(label,value,detail){
 assert.ok(value,label+' '+JSON.stringify(detail));checks++;
 console.log('[PASS]',label,JSON.stringify(detail));
}
for(const s of [-1,1])for(const [j,[x,z]] of TOES.entries()){
 let nearest=Infinity,low=Infinity;
 for(let k=0;k<q.length;k+=16){
  if(q[k+15]!==TOE_TAG+j||q[k+9]!== (s<0?6:12))continue;
  const d=Math.hypot(q[k]-s*(4.15+x),q[k+1],q[k+2]-SOLE_Z-z);
  nearest=Math.min(nearest,d);low=Math.min(low,q[k+1]);
 }
 check('Toe pad and pressure centre agree '+s+'/'+j,nearest<.0001&&low>=0&&solePressure(s,x*s,z,0)>.86,{nearest,low});
}
for(const side of [-1,1]){
 let lift=0,low=0,planted=0;
 for(let n=0;n<=120;n++){
   const g=newPose(0,0,0);stompAt(g,n/120*STOMP_END,side);
   const r=makeRig(g);
   for(const [i,foot] of r.feet.entries()){
     const h=legMotion(g,i).y;
     if(h<.16){planted++;low=Math.max(low,foot.flex);}
     if(h>9)lift=Math.max(lift,foot.flex);
   }
 }
 check('Release flex before contact '+side,planted>120&&low===0&&lift>.95,{planted,low,lift});
}
console.log('Toe checks passed:',checks);
