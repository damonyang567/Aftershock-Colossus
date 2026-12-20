// Sudden changes that are not covered by a steady-state gait sweep.
// Simulate key changes at different foot phases and compare each of the
// 22 rendered capsules with the f32 command consumed by the worker.
import assert from 'node:assert/strict';
import {newPose,makeRig,rotate,encodePose,decodePose,legMotion} from './colossus/rig.mjs';
import {lockFeet,updateFacing,advanceStride,heavyStep,motor,beginStomp} from './colossus/footing.mjs';
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
let count=0;
function test(title,value,detail={}){
 assert.ok(value,title+' '+JSON.stringify(detail));count++;console.log('[PASS]',title,JSON.stringify(detail));
}

for(const rate of [60,24,12]){
  const dt=1/rate;
  let samples=0,changes=0,stamps=0,air=0,land=0,gap=100,error=0,reverse=0,slide=0;
  let peak={hand:0,foot:0,knee:0,head:0},worst={};
  const paths=[
    [[1,0],[-1,0]],[[1,-1],[-1,1]],[[1,1],[-1,1]],[[1,0],[0,-1]],
    [[0,1],[0,-1]],[[-1,0],[1,1]],[[1,0],[0,0]]
  ];
  for(let d=0;d<paths.length;d++)for(const spin of [-2.45,0,1.68]){
    for(let n=0;n<14;n++)for(const stamp of [false,true]){
      let g=newPose(34,0,-21,2.93),speed=0,t=0,last=null,h=null;
      const locks=[{},{}],change=Math.round((2.52+n*.103)*rate);
      const at=change+Math.round((n%4)*.093*rate);
      let chosen;
      for(let i=0;i<change+Math.ceil(1.86*rate);i++){
        const turn=i>=change?spin*dt:0,run=n%3!==1;
        if(stamp&&i===at){
          h=beginStomp(g,n%2?1:-1);
          chosen=h.side<0?0:1;
          if(g.pace>.001&&legMotion(g,chosen).t<.5)throw Error('Wrong striking foot');
        }
        g.yaw+=turn;
        const cmd=h?[0,0]:paths[d][i<change?0:1];
        speed=motor(g,cmd[0],cmd[1],run,speed,dt,!!h);
        const moved=speed*dt,off=rotate([g.strafe,0,g.forward],g.yaw);
        g.x+=moved*off[0];g.z+=moved*off[2];
        updateFacing(g,moved>.0003&&!h,dt);
        const arc=advanceStride(g,t,moved,h?0:turn,dt);t=arc.travel;
        h=heavyStep(g,h,dt,i-at<rate*.18);
        lockFeet(g,locks,arc.active&&!h,h);
        if(i<change-1)continue;
        const r=makeRig(g),wire=encodePose(g);
        if(wire.dz<0)changes++;
        for(const k of ['x','y','z','dx','dy','dz','ox','oy','oz'])wire[k]=Math.fround(wire[k]);
        const decoded=decodePose(wire),v=makeRig(decoded);
        gap=Math.min(gap,distance(r.feet[0].center,r.feet[1].center));samples++;
        if(h&&!h.counted){
          air=Math.max(air,Math.abs(r.feet[1-chosen].center[1]));
          if(h.landed){h.counted=true;land=Math.max(land,Math.abs(r.feet[chosen].center[1]));stamps++;}
        }
        for(let k=0;k<r.contacts.length;k++){
          const c=r.contacts[k],type=c.id.replace(/\d$/,'');
          for(const end of ['a','b']){
            error=Math.max(error,distance(c[end],v.contacts[k][end]));
            if(!last||!(type in peak))continue;
            const jump=distance(c[end],last.contacts[k][end]);
            if(jump>peak[type]){peak[type]=jump;worst[type]=[d,spin,n,+stamp,i-change];}
            if(d===0&&!spin&&!stamp&&type==='hand')reverse=Math.max(reverse,jump);
          }
        }
        if(last&&!spin&&stamp&&h?.brace&&d===0&&i>=at&&h.time<.73){
          const q=1-chosen;
          slide=Math.max(slide,distance(last.feet[q].center,r.feet[q].center));
        }
        last=r;
      }
    }
  }
  const title=rate+' Hz / ';
  test(title+'Every hand trajectory stays bounded during a reversal',reverse*rate<167,{reverse,peak,worst});
  test(title+'Turns keep the feet apart and bound angular motion',gap>6.55&&peak.foot*rate<205&&peak.hand*rate<285&&peak.head*rate<52,{gap});
  test(title+'No floating support foot or premature ground strike',air<.002&&land<.002&&slide<.001&&stamps===paths.length*3*14,{stamps,air,land,slide});
  test(title+'The physical contacts stay with the visible body',changes>500&&error<.15,{samples,changes,error});
}
console.log('Reversal checks passed:',count);
