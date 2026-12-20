// The native compressor is shared by street ambience, tools, vehicles,
// weather and structural effects. Its original output has no exposed
// gain. Keep the exact level and soft peak curve when adding a fader.
// Nothing on the separate local cue context is re-routed.
import {createImpactSound} from './impactSound.mjs';
const MASTER=.862;
let limiter=null;
export function ceilingCurve(){
  if(!limiter){
    limiter=new Float32Array(2049);
    for(let i=0;i<limiter.length;i++){
      const x=i/1024-1,r=Math.abs(x);
      limiter[i]=r<.81?x:Math.sign(x)*(.81+.161*Math.tanh((r-.81)/.161));
    }
  }
  return limiter;
}
export function effectLevel(c,hidden=false){
  if(!c.soundOn||c.paused||hidden)return 0;
  const v=Number(c.effectVolume??100);
  return Number.isFinite(v)?Math.max(0,Math.min(1,v/100)):1;
}
export function createEffectsMix(c,shipBus,notify=()=>{}){
  const contacts=createImpactSound();
  let source=null,master=null,ceiling=null,wanted=1,error='',binds=0,last=-1;
  function wire(ac,bus,level){
    // Build everything first. The compressor has a single output path.
    // Leave every input, all envelope timers and its side effects intact.
    const fader=ac.createGain();
    fader.gain.value=level*MASTER;
    const end=ac.createWaveShaper?.();
    if(end){
      end.curve=ceilingCurve();
      fader.connect(end);end.connect(ac.destination);
    }else fader.connect(ac.destination);
    bus.disconnect();
    bus.connect(fader);
    master=fader;ceiling=end;source=bus;binds++;last=-1;
  }
  function update(hidden=false,api=null){
    const level=effectLevel(c,hidden);
    wanted=level;
    const device=shipBus?.();
    contacts.frame(device,api,c,level>0);
    if(!device?.bus||!device.ac||device.ac.state==='closed')return;
    const {ac,bus}=device;
    if(source!==bus){
      // A newly created native device may already be muted at boot.
      // Leave an untouched default mix alone until it needs control.
      if(level===1){source=null;master=ceiling=null;return;}
      try{
        wire(ac,bus,ac.state==='running'&&ac.currentTime>.045?1:level);error='';
      }catch(e){
        if(!error)notify('音效输出设置失败，游戏继续运行');
        error=e?.message||String(e);return;
      }
    }
    const gain=master.gain,target=MASTER*level;
    if(last===target)return;
    last=target;
    const t=ac.currentTime;
    const from=gain.value;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(from,t);
    if(ac.state==='running')gain.linearRampToValueAtTime(target,t+(level?.024:.012));
    else gain.setValueAtTime(target,t);
  }
  const status=()=>({
    enabled:!!c.soundOn,mix:wanted,level:master?master.gain.value/MASTER:wanted,
    controlled:!!master,limited:!!ceiling,binds,error,contacts:contacts.status()
  });
  return {update,status,reset:contacts.reset};
}
