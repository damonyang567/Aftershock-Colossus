// Local cues share one output and a clock in unpaused presentation seconds.
// Never drive the buffer with simulation dt or the slow-motion multiplier.
export const CUE_DURATION=694575/44100;
export const RUMBLE_DURATION=20;
const cues={
  transform:{file:new URL('./transform.wav',import.meta.url),duration:CUE_DURATION,name:'变身'},
  rumble:{file:new URL('./rumble.wav',import.meta.url),duration:RUMBLE_DURATION,name:'地鸣'}
};
export function createMusic(c,notify){
  const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname);
  let ctx=null,source=null,level=null,analyser=null,track='transform';
  const buffers=new Map(),loading=new Set();
  let started=0,cursor=0,live=false,paused=false,error='',reported=false;
  let serial=0,starts=0,resuming=false,frozenFor=0,stalledAt=null;
  const data=new Float32Array(1024);
  const volume=()=>c.soundOn?Math.max(0,Math.min(1,(c.cueVolume??75)/100)):0;
  function failure(e){
    error=e?.message||String(e);
    if(live&&!reported&&volume()>0){
      notify(cues[track].name+'音乐暂时无法播放，游戏继续运行');
      reported=true;
    }
  }
  function prepare(key='transform'){
    if(!local||buffers.has(key)||loading.has(key))return;
    const cue=cues[key];
    loading.add(key);
    fetch(cue.file,{mode:'same-origin',credentials:'omit',cache:'no-store'}).then(async r=>{
      if(!r.ok)throw Error('Cue HTTP '+r.status);
      const bytes=await r.arrayBuffer();
      // Decode before the keypress, without requiring an output device.
      const offline=new OfflineAudioContext(2,1,44100);
      const decoded=await offline.decodeAudioData(bytes);
      if(decoded.numberOfChannels!==2||decoded.length!==Math.round(cue.duration*44100))throw Error('Invalid local cue');
      buffers.set(key,decoded);
      if(track===key)error='';
    }).catch(e=>{if(track===key)failure(e);}).finally(()=>{loading.delete(key);});
  }
  function detach(){
    if(!source)return;
    const old=source,g=level,t=ctx.currentTime;
    source=level=null;frozenFor=0;
    const release=()=>{old.disconnect();g.disconnect();};
    old.onended=release;
    try{
      // Prevent a click on pause or an early exit. A new play has its own gain.
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value,t);
      g.gain.linearRampToValueAtTime(0,t+.009);
      old.stop(t+.011);
    }catch{release();}
  }
  function enable(){
    if(!local||!live||!volume()||paused)return;
    try{
      if(!ctx){
        ctx=new AudioContext({latencyHint:'interactive'});
        analyser=ctx.createAnalyser();
        analyser.fftSize=data.length;
        analyser.connect(ctx.destination);
      }
      if(ctx.state!=='running'&&!resuming){
        resuming=true;
        ctx.resume().catch(failure).finally(()=>{resuming=false;});
      }
    }catch(e){failure(e);}
  }
  function start(key='transform'){
    clear();track=key;error='';serial++;live=local;paused=c.paused||document.hidden;
    if(live){prepare(key);enable();sync();}
  }
  function position(){return source?Math.max(0,ctx.currentTime-started):cursor;}
  function sync(){
    if(!live)return;
    const gain=volume(),buffer=buffers.get(track);
    if(paused||!gain){detach();return;}
    if(!buffer||!ctx||ctx.state!=='running'||ctx.currentTime===stalledAt)return;
    if(source){
      if(Math.abs(level.gain.value-gain)>.001&&position()>.03){
        level.gain.setTargetAtTime(gain,ctx.currentTime,.012);
      }
      return;
    }
    stalledAt=null;
    try{
      const node=ctx.createBufferSource(),gainNode=ctx.createGain();
      node.buffer=buffer;
      level=gainNode;gainNode.connect(analyser);node.connect(gainNode);
      level.gain.cancelScheduledValues(ctx.currentTime);
      level.gain.setValueAtTime(0,ctx.currentTime);
      level.gain.linearRampToValueAtTime(gain,ctx.currentTime+.012);
      node.onended=()=>{
        if(node===source){source=level=null;live=false;cursor=buffer.duration;}
        node.disconnect();gainNode.disconnect();
      };
      // Resume at the unpaused visual time even if the first decode was late.
      started=ctx.currentTime-cursor;
      node.start(ctx.currentTime,cursor);
      source=node;starts++;
    }catch(e){failure(e);live=false;detach();}
  }
  function pause(value){
    if(!live)return;
    const next=!!value||document.hidden;
    if(next===paused)return;
    paused=next;
    if(paused)detach();
    else{enable();sync();}
  }
  function advance(seconds){
    if(!live||paused)return seconds;
    const prev=cursor,target=prev+seconds;
    cursor=target;
    // On the first keypress it can take a few frames to open the device.
    // Follow actual audio render quanta through that startup, then let
    // performance.now() take over when the device is interrupted or muted.
    if(source&&ctx.state!=='running')detach();
    if(source){
      const p=position();
      // A long rendered frame is not a device reset. As long as the audio
      // graph advances, it owns the position, even on a cold device start.
      frozenFor=p<=prev+.00001?frozenFor+seconds:0;
      if(frozenFor<.8)cursor=Math.max(prev,p);
      else {
        stalledAt=ctx.currentTime;
        detach();
      }
    }
    if(cursor>=cues[track].duration){
      cursor=cues[track].duration;live=false;detach();return seconds;
    }
    sync();
    return cursor-prev;
  }
  function clear(){
    detach();live=false;paused=false;cursor=0;reported=false;stalledAt=null;frozenFor=0;
    track='transform';
  }
  function status(){
    let peak=0;
    if(source&&analyser){
      analyser.getFloatTimeDomainData(data);
      for(const s of data)peak=Math.max(peak,Math.abs(s));
    }
    const buffer=buffers.get(track);
    return {local,serial,starts,track,rumbleReady:buffers.has('rumble'),ready:!!buffer,playing:!!source&&ctx?.state==='running',
      paused,live,muted:!volume(),volume:volume(),duration:buffer?.duration??0,
      channels:buffer?.numberOfChannels??0,rate:source?.playbackRate.value??0,
      cursor,position:position(),peak,error};
  }
  return {prepare,start,pause,advance,clear,status};
}
