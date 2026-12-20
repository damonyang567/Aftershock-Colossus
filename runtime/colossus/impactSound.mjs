// Contacts reuse the game's broadband noise buffer. Each short envelope
// is triggered by a contact or by the front passing the street camera.
// The native debris and blast tails stay on their original path.
import {FIRE} from './timing.mjs';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const profiles={
  // filter, initial/final cut-off in Hz, gain, duration, delay, attack, pan
  walk:[['lowpass',244,59,1.14,.43,0,.008,0],['bandpass',1390,310,.126,.19,.029,.011,.11]],
  run:[['lowpass',302,67,1.39,.38,0,.006,0],['bandpass',1800,356,.154,.223,.022,.008,.14]],
  stomp:[['lowpass',364,47,1.98,.92,0,.009,0],['bandpass',2270,293,.234,.424,.038,.012,.17],
    ['lowpass',732,113,.71,.66,.112,.05,-.24]],
  front:[['lowpass',692,62,1.35,1.08,0,.009,0],['bandpass',2700,860,.21,.41,0,.008,-.3],
    ['bandpass',1420,223,.38,1.04,.061,.105,.42]]
};

export function contactPosition(c,x,y,z){
  const dx=x-c.at[0],dy=y-c.at[1],dz=z-c.at[2];
  const distance=Math.hypot(dx,dy,dz);
  const pan=clamp((dx*Math.cos(c.yaw)-dz*Math.sin(c.yaw))/Math.max(4,distance),-.84,.84);
  return {pan,distance};
}

export function createImpactSound(){
  const active=new Set();
  let lastFoot=null,frontOrigin=null,last=null,sequence=0,error='';
  let counts={walk:0,run:0,stomp:0,front:0};
  function stop(){
    for(const voice of active){
      const t=voice.source.context.currentTime;
      try{
        const g=voice.gain.gain;
        g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.009);
        voice.source.stop(t+.012);
      }catch{/* Closed or already finished. */}
    }
    active.clear();
  }
  function play(device,name,at,x,y,z,c){
    if(!device?.bus||!device.buffer||device.ac?.state!=='running')return;
    const {ac,bus,buffer}=device;
    if(![x,y,z,...c.at,c.yaw,at,ac.currentTime].every(Number.isFinite))return;
    const {pan,distance}=contactPosition(c,x,y,z);
    const volume=name==='front'?clamp(137/(distance+56),.24,.99):clamp(92/(distance+43),.24,1.07);
    const idx=++sequence;
    if(active.size+profiles[name].length>14)return;
    const begin=ac.currentTime;
    try{
      for(const [type,from,to,gain,duration,delay,attack,skew] of profiles[name]){
        const source=ac.createBufferSource(),tone=ac.createBiquadFilter(),amp=ac.createGain();
        const spread=ac.createStereoPanner?.();
        const start=begin+delay;
        source.buffer=buffer;
        tone.type=type;tone.Q.value=type==='bandpass'?.79:-1;
        tone.frequency.setValueAtTime(from,start);
        tone.frequency.exponentialRampToValueAtTime(to,start+duration*.85);
        amp.gain.setValueAtTime(0,start);
        amp.gain.linearRampToValueAtTime(gain*volume,start+attack);
        amp.gain.exponentialRampToValueAtTime(gain*volume*.15,start+duration*.51);
        amp.gain.exponentialRampToValueAtTime(.00008,start+duration);
        source.connect(tone);tone.connect(amp);
        if(spread){
          spread.pan.value=clamp(pan+skew*(idx%2?1:-1),-.94,.94);
          amp.connect(spread);spread.connect(bus);
        }else amp.connect(bus);
        const handle={source,gain:amp};active.add(handle);
        source.onended=()=>{
          active.delete(handle);
          source.disconnect();tone.disconnect();amp.disconnect();spread?.disconnect();
        };
        // Vary the starting sample to avoid the same crack on every foot.
        const offset=((idx*.618034+delay*9)%1)*Math.max(0,buffer.duration-duration-.06);
        source.start(start,offset,duration+.018);
      }
      counts[name]++;last={name,at,x,y,z,distance,pan};error='';
    }catch(e){
      error=e?.message||String(e);stop();
    }
  }
  function frame(device,api,c,enabled){
    if(!enabled&&active.size)stop();
    if(!api)return;
    const foot=api.foot;
    if(foot&&foot!==lastFoot){
      lastFoot=foot;
      const age=api.elapsed-foot.at;
      if(enabled&&api.phase==='active'&&age>=0&&age<.18)
        play(device,foot.strong?'stomp':foot.run?'run':'walk',foot.at,foot.x,foot.y,foot.z,c);
    }
    if(api.curb&&api.origin&&api.origin!==frontOrigin){
      const passage=api.passage();
      if(passage==null)return;
      frontOrigin=api.origin;
      const age=api.elapsed-FIRE-passage;
      if(enabled&&passage>=0&&age>=-.0001&&age<.095)
        play(device,'front',passage,...api.origin,c);
    }
  }
  function reset(){
    stop();sequence=0;lastFoot=frontOrigin=last=null;
    counts={walk:0,run:0,stomp:0,front:0};error='';
  }
  return {frame,reset,status:()=>({counts:{...counts},live:active.size,last,error})};
}
