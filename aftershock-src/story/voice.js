// DEAD AIR • The two sides of a chapter change fit in a small compressed
// cache. Only the current sentence is unpacked. No timer or async callback
// can open the mic: the frame with the matching live caption does that.
import {records,reels} from './records.js';

const shelves=new WeakMap();
let line=null;
const take=pair=>pair&&records[pair[0]+'\n'+pair[1]];
export function voiceDuration(pair){return take(pair)?.[2]||0;}

async function load(job,ac){
 job.loading=true;
 try{
  const raw=await files.bytes(job.url);
  if(!raw?.byteLength)throw new Error('Empty reel');
  job.bytes=new Uint8Array(raw);
 }catch{
  // Keep the caption and receiver controls usable offline. Limit retries.
  job.retry=ac.currentTime+(++job.failures===1?.72:3.6);
 }finally{job.loading=false;}
}
function request(ac,index){
 const url=reels[index];
 if(!url||!ac?.decodeAudioData||ac.state==='closed'||typeof files==='undefined')return;
 let shelf=shelves.get(ac);
 if(!shelf)shelves.set(ac,shelf=[]);
 let job=shelf[0];
 if(job?.url!==url){
  const old=shelf[1];
  job=old?.url===url?old:{url,loading:false,bytes:null,failures:0,retry:0};
  shelf[1]=shelf[0];shelf[0]=job;
 }
 if(!job.bytes&&!job.loading&&job.failures<3&&ac.currentTime>=job.retry)load(job,ac);
 return job.bytes;
}
export function preload(mix,id){
 if(id>=1&&id<=96)request(mix?.ac,(id-1)>>2);
}
async function decode(l,bytes){
 l.loading=true;
 try{
  // Each take is an independent 64 kbps MP3 stream. The binder verifies
  // every cut is on a complete 192-byte frame. A copy of just this clip
  // is transferred to the decoder; the rest of the reel stays compressed.
  const start=Math.round(l.row[1]*8000),length=Math.round(l.row[2]*8000);
  if(start+length>bytes.length)throw new Error('Incomplete reel');
  const clip=await l.ac.decodeAudioData(bytes.slice(start,start+length).buffer);
  if(line!==l||l.done)return;
  if(!(clip?.duration>=l.row[2]-.065))throw new Error('Incomplete take');
  l.clip=clip;
 }catch{l.done=true;}
 finally{l.loading=false;}
}
// Keep the first hit at full strength until a take actually starts. Schedule
// the return on the audio clock so a stalled frame cannot leave the city quiet.
function clearDebris(v,ac){
 const p=v.debris;if(!p)return;
 v.debris=null;
 const t=ac.currentTime;
 try{
  p.cancelScheduledValues(t);
  if(ac.state&&ac.state!=='running')p.setValueAtTime(1,t);
  else{p.setTargetAtTime(1,t,.009);p.setValueAtTime(1,t+.06);}
 }catch{}
}
function silence(keep=false){
 const l=line;
 if(!keep)line=null;
 if(!l?.voice)return;
 const v=l.voice;
 l.voice=null;
 clearDebris(v,l.ac);
 const t=l.ac.currentTime;
 if(keep)l.offset+=Math.max(0,t-v.at)*v.speed;
 // A suspended device cannot play a fade. Disconnect immediately so
 // an old line can never bleed into the next session on resume.
 try{
  if(l.ac.state&&l.ac.state!=='running'){v.gain.disconnect();v.src.stop(t);}
  else{
   v.gain.gain.cancelScheduledValues(t);
   v.gain.gain.setTargetAtTime(0,t,.005);
   v.src.stop(t+.031);
  }
 }catch{try{v.gain.disconnect();}catch{}}
}
function speak(l,remaining,level,debris){
 const duration=Math.min(l.row[2],l.clip.duration)-l.offset;
 const delay=l.offset>0?.006:.062;
 // Preserve the first consonant. A slightly late take can fit a little
 // tighter, but if the next caption is due we leave this one in text.
 const speed=Math.max(1,Math.min(1.04,duration/Math.max(.01,remaining-delay)));
 if(duration<.045||duration/speed>remaining-delay+.117){
  l.done=true;l.clip=null;return;
 }
 const {ac,bus}=l,at=ac.currentTime+delay;
 const gain=ac.createGain(),src=ac.createBufferSource();
 src.buffer=l.clip;src.playbackRate.value=speed;
 gain.gain.value=0;
 gain.gain.setValueAtTime(0,at);
 gain.gain.linearRampToValueAtTime(level,at+.009);
 gain.gain.setValueAtTime(level,at+duration/speed-.022);
 gain.gain.linearRampToValueAtTime(0,at+duration/speed);
 const v=l.voice={src,gain,at,speed,level};
 src.onended=()=>{
  src.onended=null;
  src.disconnect();gain.disconnect();
  if(l.voice===v){clearDebris(v,ac);l.voice=null;l.done=true;l.clip=null;}
 };
 try{
  src.connect(gain);gain.connect(bus);
  src.start(at,l.offset,duration);
  src.stop(at+duration/speed+.005);
 }catch{src.onended?.();return;}
 if(debris){
  v.debris=debris;
  const end=at+duration/speed;
  try{
   debris.cancelScheduledValues(ac.currentTime);
   debris.setTargetAtTime(.23,at,.026);
   debris.setTargetAtTime(1,Math.max(at,end-.14),.033);
   debris.setValueAtTime(1,end);
  }catch{clearDebris(v,ac);}
 }
}
function channel(mix,q){
 const ac=mix?.ac;
 if(!q||!ac||!mix.bus||ac.state==='closed'){silence();return;}
 const id=q.mission?.id,level=Math.max(0,Math.min(1,+(q.profile?.voices??1)||0))*.86;
 const active=q.activeTime??q.elapsed,remaining=q.radioUntil-active;
 if(q.phase==='loading'||q.phase==='transition'||q.phase==='failed'||!q.radio||!(remaining>0)){
  silence();
  // The decision is printed while travelling, then read in full on
  // arrival. Warm the destination without playing the same reply twice.
  if(level){
   if(q.phase==='transition')preload(mix,q.hop?.id);
   else if(q.phase==='loading')preload(mix,q.restart?.ticket?.id||id);
   else if(q.phase==='playing')preload(mix,id);
  }
  return;
 }
 const [speaker,text]=q.radio;
 if(!line||line.serial!==q.radioId||line.id!==id||line.speaker!==speaker||line.text!==text||
    line.ac!==ac||line.bus!==mix.bus||active<line.time-.05){
  silence();
  line={serial:q.radioId,id,speaker,text,ac,bus:mix.bus,row:take(q.radio),offset:0,done:false};
 }
 line.time=active;
 if(!level){silence(true);line.done=true;line.clip=null;return;}
 // Visiting the board from Pause should not resume a half-spoken line.
 // The listener can still explicitly play a recording in the archive.
 const browsing=q.phase==='board'||q.phase==='playlist'||q.phase==='archive'&&!q.sheet?.face;
 if(q.phase==='paused'||q.phase==='settings'||browsing&&q.history?.some(h=>h.phase==='paused')||
    ac.state&&ac.state!=='running'){silence(true);return;}
 if(!line.row||line.done||line.loading)return;
 const debris=q.phase==='playing'||q.phase==='won'?mix.debris:null;
 if(line.voice){
  const v=line.voice;
  if(v.debris&&v.debris!==debris)clearDebris(v,ac);
  if(v.level!==level){
   v.gain.gain.setTargetAtTime(level,ac.currentTime,.018);v.level=level;
  }
  return;
 }
 if(!line.clip){
  const bytes=request(ac,line.row[0]);
  if(bytes)decode(line,bytes);
  return;
 }
 if(active<q.radioAt)return;
 // Replaying a tape from another chapter may require a cold download.
 // Allow that tape to finish. Never move a mission's clock or cue times.
 if(q.phase==='archive'&&line.offset===0)
  q.radioUntil=Math.max(q.radioUntil,active+line.row[2]+.21);
 speak(line,q.radioUntil-active,level,debris);
}
export function voiceStep(mix,q){
 try{channel(mix,q);}catch{silence();}
}
