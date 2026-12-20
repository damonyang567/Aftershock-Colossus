// Standalone test for the walking rig and the actual f32/u8 strike packet.
import assert from 'node:assert/strict';
import {makeRig,encodePose,decodePose,newPose,rotate,legMotion} from './colossus/rig.mjs';
import {lockFeet,updateFacing,advanceStride,heavyStep} from './colossus/footing.mjs';
const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
let n=0;
function check(label,value,info={}){
  assert.ok(value,label+' '+JSON.stringify(info));
  console.log('[PASS]',label,JSON.stringify(info));n++;
}
function roundtrip(g,rig){
  const b=encodePose(g);
  for(const k of ['x','y','z','dx','dy','dz','ox','oy','oz'])b[k]=Math.fround(b[k]);
  b.mat&=255;const sim=makeRig(decodePose(b));
  let error=0;
  for(const [i,c] of rig.contacts.entries())for(const k of ['a','b'])error=Math.max(error,length(c[k],sim.contacts[i][k]));
  return error;
}
function sweep(rate,turn,stationary=false){
  let drift=0,gap=Infinity,maxError=0,low=0,samples=0,cases=0,peak=0;
  const dt=1/rate;
  for(const direction of [0,1,.25,.5,-.25,-.5,.75,-.75])for(const run of [false,true]){
    if(stationary&&(direction!==0||run))continue;
    cases++;
    const a=direction*Math.PI,locks=[{},{}],g=newPose(91,0,177,3.07);
    let travel=0,last=null;
    for(let i=0;i<rate*4;i++){
      const t=i*dt,dist=stationary?0:Math.min(27*t,run?22:10.6)*dt;
      g.run=run;g.yaw+=turn*dt;g.forward=Math.abs(Math.cos(a))<1e-5?0:Math.cos(a);g.strafe=Math.sin(a);
      const [x,,z]=rotate([g.strafe,0,g.forward],g.yaw);g.x+=x*dist;g.z+=z*dist;
      updateFacing(g,!stationary,dt);
      travel=advanceStride(g,travel,dist,turn*dt,dt).travel;
      lockFeet(g,locks,true);
      const view=makeRig(g),feet=view.feet.map(f=>f.center),flat=[0,1].map(j=>legMotion(g,j).t<.5);
      maxError=Math.max(maxError,roundtrip(g,view));
      if(t>1.25&&last){
        gap=Math.min(gap,length(feet[0],feet[1]));
        for(let j=0;j<2;j++){
          if(flat[j]&&last.flat[j]){drift=Math.max(drift,length(feet[j],last.feet[j]));samples++;}
          low=Math.min(low,feet[j][1]);peak=Math.max(peak,feet[j][1]);
        }
      }
      last={feet,flat};
    }
  }
  const label=(stationary?'pivot':turn?'curve':'straight')+' at '+rate+' Hz';
  check(label+' holds stance in steady motion',drift<.001&&samples>10,{samples,cases,drift});
  check(label+' soles clear the street and each other',gap>6.15&&low>-.001&&peak>3.9,{gap,low,peak});
  check(label+' collision and animation agree after transport',maxError<.1,{maxError});
}
function heavy(dt,side,hold){
  const g=newPose(-12,0,-27,.12),index=side===-1?0:1;
  const start=makeRig(g).feet[index].center;
  let h={time:0,side,landed:false},impact=null,max=0,err=0;
  for(let i=0;i<220&&h;i++){
    h=heavyStep(g,h,dt,i*dt<hold);
    const rig=makeRig(g),foot=rig.feet[index].center;
    max=Math.max(max,foot[1]);err=Math.max(err,roundtrip(g,rig));
    if(h?.landed&&!impact)impact={at:h.time,y:foot[1],distance:length(start,foot)};
  }
  check('Heavy step '+side+' at '+Math.round(1/dt)+' Hz',!h&&max>10&&impact&&impact.y<.01&&impact.distance>4.5&&
    impact.at>hold&&err<.15&&length(start,makeRig(g).feet[index].center)<.001,{max,impact,err});
}
for(const hz of [60,24,12]){sweep(hz,0);sweep(hz,1.68);sweep(hz,-1.68,true);heavy(1/hz,-1,0);heavy(1/hz,1,1.05);}
console.log('Passed '+n+' footing checks.');
