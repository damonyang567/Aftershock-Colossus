import assert from 'node:assert/strict';
import {soleSupport,MAX_PITCH,MAX_BANK,TILT_BIT,packTilt,unpackTilt} from './colossus/soleSlope.mjs';
import {makeRig,firstBone,transform,newPose,legMotion,rotate,encodePose,decodePose} from './colossus/rig.mjs';
import {footHeading,updateFacing,advanceStride,lockFeet,heavyStep} from './colossus/footing.mjs';
let passed=0;
const check=(label,ok,values={})=>{
  assert.ok(ok,label+' '+JSON.stringify(values));passed++;
  console.log('[PASS]',label,JSON.stringify(values));
};
const gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function fit(g,terrain,dt=1/30){
  const pair=[0,1].map(i=>{
    const a=legMotion(g,i),d=rotate([a.x,0,a.z],g.yaw);
    return soleSupport(g.x+d[0],g.z+d[2],footHeading(g,i),terrain,a.y,g.tilts?.[i],dt);
  });
  g.y=(pair[0].y+pair[1].y)/2;g.feet=pair.map(v=>v.y-g.y);g.tilts=pair;
}
function wire(g){
  const a=encodePose(g);
  for(const f of ['x','y','z','dx','dy','dz','ox','oy','oz'])a[f]=Math.fround(a[f]);
  a.mat&=255;a.seed=((a.seed||0)|0xc0000000)>>>0;
  return decodePose(a);
}
const plane=(sx,sz)=>(x,z)=>sx*x+sz*z-7.4;
for(const [gx,gz] of [[0,0],[.11,.18],[-.21,.09],[-.12,-.18],[.19,-.12]]){
  let peak=0,before=0,anchor=0,delta=0,probes=0;
  for(let j=-18;j<=18;j++){
    const g=newPose(3,0,-7,j*Math.PI/9);
    g.hipTurn=.12*Math.cos(j*.72);
    const ground=plane(gx,gz);fit(g,ground);
    const r=makeRig(g),baseline=makeRig({...g,tilts:null}),b=makeRig(wire(g));
    for(const [i,f] of r.feet.entries()){
      const id=firstBone(f.side)+2;
      for(const dx of [-1.62,0,1.62])for(const z of [-.95,2.25,5.45]){
        const local=[f.side*4.15+dx,0,z];
        const residual=m=>{const [x,y,z]=transform(m,local);return Math.abs(ground(x,z)-y)};
        peak=Math.max(peak,residual(r.M[id]));before=Math.max(before,residual(baseline.M[id]));probes++;
      }
      anchor=Math.max(anchor,gap(f.center,baseline.feet[i].center));
      delta=Math.max(delta,gap(f.heel,b.feet[i].heel),gap(f.toe,b.feet[i].toe));
    }
  }
  const label='Heading sweep '+gx+' / '+gz;
  check(label+' supports both feet',peak<((gx||gz) ? .066 : 1e-9),{probes,before,peak});
  check(label+' pivots on the print centre',anchor<1e-9,{anchor});
  check(label+' toe/heel reach the collision worker',delta<.04,{delta});
}
const flat=newPose(0,0,0);fit(flat,()=>-.32);
const old=encodePose(flat);
check('No tag or reserved seed on level roads',!(old.dy&TILT_BIT)&&!('seed' in old)&&!wire(flat).tilts);
check('Flat poses are byte-compatible',JSON.stringify(old)===JSON.stringify(encodePose({...flat,tilts:undefined})));
let outlier=0;
for(let k=0;k<9;k++){
  let i=0;
  const s=soleSupport(0,0,0,(x,z)=>i++===k?0:plane(.1,-.16)(x,z));
  outlier=Math.max(outlier,Math.abs(s.y-plane(.1,-.16)(0,2.25)),Math.abs(s.pitch-Math.atan(.16)),Math.abs(s.bank-Math.atan(.1*Math.cos(s.pitch))));
}
check('A single road fragment cannot tip a foot',outlier<1e-9,{outlier});
const cliff=soleSupport(0,0,0,(x,z)=>-9+8*x-8*z);
check('Steep broken ledges respect both ankle limits',Math.abs(cliff.pitch)===MAX_PITCH&&Math.abs(cliff.bank)===MAX_BANK,{cliff});
let fly=cliff;for(let i=0;i<24;i++)fly=soleSupport(0,0,0,plane(.24,.24),6,fly,1/30);
check('In flight the foot relaxes',!fly.pitch&&!fly.bank,{fly});
const codes=[{pitch:MAX_PITCH,bank:-MAX_BANK},{pitch:-MAX_PITCH,bank:MAX_BANK}];
check('Four signed angles fit below the strike serial',packTilt(codes)<2**30&&JSON.stringify(unpackTilt(packTilt(codes)|0x80000000))===JSON.stringify(codes));
for(const rate of [12,24,60]){
  const dt=1/rate;
  let toe=0,all=0,stance=0,wrong=0,probes=0,maxBank=0,misaligned=0;
  for(const sign of [1,-1])for(const run of [false,true])for(const spin of [-1.68,0,1.68]){
    const g=newPose(31,-6,77,-3.05),locks=[{},{}];
    let t=0,stomp=null;
    const terrain=(x,z)=>-8+3.1*Math.cos(x/11.6)+2.7*Math.sin(z/9.55);
    for(let i=0;i<rate*6;i++){
      const active=i<rate*4;
      const d=active?(run?22:10.6)*dt:0;
      g.run=active&&run;g.forward=sign;g.strafe=0;
      const turn=active?spin*dt:0;
      g.yaw+=turn;g.x+=Math.sin(g.yaw)*d*sign;g.z+=Math.cos(g.yaw)*d*sign;
      updateFacing(g,active,dt);t=advanceStride(g,t,d,turn,dt).travel;
      if(i===Math.round(rate*4.4))stomp={time:0,side:sign,landed:false};
      stomp=heavyStep(g,stomp,dt,false);
      lockFeet(g,locks,active);fit(g,terrain,dt);
      const r=makeRig(g),decoded=wire(g),worker=makeRig(decoded),base=makeRig({...g,tilts:null});
      if((decoded.forward<0)!==(g.forward<0))wrong++;
      for(const [j,f] of r.feet.entries()){
        const w=worker.feet[j],bone=firstBone(f.side);
        toe=Math.max(toe,gap(f.heel,w.heel),gap(f.toe,w.toe));
        maxBank=Math.max(maxBank,Math.abs(g.tilts[j].bank));
        stance=Math.max(stance,gap(f.center,base.feet[j].center));
        const ankle=[4.15*f.side,2.25,0];
        misaligned=Math.max(misaligned,gap(transform(r.M[bone+1],ankle),transform(r.M[bone+2],ankle)));
      }
      for(const [j,c] of r.contacts.entries())for(const k of ['a','b']){
        all=Math.max(all,gap(c[k],worker.contacts[j][k]));probes++;
      }
    }
  }
  check('Contact centre and ankle continuity at '+rate+' Hz',stance<1e-9&&misaligned<1e-9&&maxBank>.1,{stance,misaligned,maxBank});
  check('Stomp, turn and reverse share the same foot pose at '+rate+' Hz',toe<.03&&!wrong,{toe,wrong});
  check('Capsules survive the full wire format at '+rate+' Hz',all<.1,{probes,all});
}
console.log('Passed '+passed+' slope checks.');
