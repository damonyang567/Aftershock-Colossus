// Keep desktop/UI resolution while adapting only the 3D render target.
// A short shader-compilation hitch or a single slow frame does not lower it.
const levels=[2400000,1760000,1280000,960000];
export function resolutionBudget(){
  let tier=0,elapsed=0,frames=0,recovery=0,stalls=0;
  function update(dt,playing,reset){
    if(reset){tier=elapsed=frames=recovery=stalls=0;return;}
    if(!playing||!(dt>0)||!Number.isFinite(dt)){elapsed=frames=stalls=0;return;}
    // One shader compile or tab restoration isn't a hardware signal.
    // Repeated >320 ms frames, however, must not disable adaptation.
    if(dt>.32){
      if(++stalls===1)return;
      dt=.32;
    }else stalls=0;
    frames++;elapsed+=dt;
    if(elapsed<1.1)return;
    const fps=frames/elapsed;
    if(fps<20&&tier<levels.length-1){
      tier=Math.min(tier+(fps<14?2:1),levels.length-1);
      recovery=0;
    }else if(fps>32&&tier>0){
      recovery+=elapsed;
      if(recovery>=5.5){tier--;recovery=0;}
    }else recovery=0;
    elapsed=frames=0;
  }
  return {update,pixels:()=>levels[tier]};
}

// At 12 fps a 50 ms limit was throwing away 40% of every walking step.
// Keep the original cap on human controls. Large stalls must not teleport
// the giant through buildings or advance an entire held stomp at once.
export function activeDelta(passed,scale){
  return Math.max(0,Math.min(.135,passed))*scale;
}
