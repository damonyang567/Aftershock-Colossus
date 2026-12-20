import {suites,studioPoint} from '../solid/onair.js';
import {way,eases} from '../ways.js';
import {bellReturn} from './bell.js';
import {breakerThrow} from './breaker.js';
const booths=suites.map(([level,i])=>{
 const [x,y,z]=studioPoint(level,i);
 return {plug:4*(level-1)+i,x,y:y+1.39,z:z-.025};
});
// Restrict the programme to a working station on this floor. One
// receiver is enough: the wall between two booths absorbs the other.
export function reception(live,ear){
 if(!live||ear.z> -86||ear.z< -102||ear.y<8||ear.x< -7||ear.x>34)return null;
 let range=43,near=null;
 for(const room of booths){
  const h=ear.y-room.y;
  if(!live[room.plug]||h< -1.36||h>2.39)continue;
  const r=(room.x-ear.x)**2+(room.z-ear.z)**2+h*h;
  if(r<range){near=room;range=r;}
 }
 return near;
}
// An original late-night electric piano and bass loop. Schedule
// just the next attack, using the room clock as the playhead. After
// a visit elsewhere the station has kept playing in the meantime.
const progression=[
 [38,53,57,60,64],[43,53,57,59,64],[36,52,55,59,62],[33,52,55,60,64],
 [38,53,57,60,65],[43,53,56,59,62],[36,52,55,59,64],[33,49,55,60,64]
];
const motif=[76,74,72,69,74,71,67,69,76,79,77,74,72,71,69,67];
export function phrase(step,sound){
 const beat=step&15,bar=(step>>4)&7;
 const chord=progression[bar];
 if(beat===0||beat===7||beat===11){
  const root=chord[0]+(beat===7?7:beat===11?12:0);
  sound('triangle',root,.131,beat?.71:1.21,.012);
 }
 if(beat===(bar&1?2:0)||beat===10){
  for(let j=1;j<5;j++){
   const base=chord[j];
   sound('sine',base,.046,beat===10?.714:1.86,.012,.006*j);
   sound('sine',base+12,.013,.31,.003,.006*j);
  }
 }
 if(beat===6||beat===13)sound('sine',motif[bar*2+(beat===13?1:0)],.044,.917,.022);
 if(!(beat&3))sound('kick',34,.145,.36,.004);
 if(beat===4||beat===12)sound('snare',0,.059,.201,.005);
 if((beat&3)===2||beat===15)sound('hat',0,.031,.119,.002);
}
// Last Call already captions the two replies from Line 4. Give the
// dispatcher the short orders, then let the caller have the channel.
const lines=[
 null,
 'cdn/sfx-short-female-radio-dispatcher-saying-power-restored.mp3',
 'cdn/sfx-short-female-radio-dispatcher-saying-return-the-tape-to-power.mp3',
 null,
 'cdn/sfx-soft-relieved-woman-on-a-crackly-telephone-saying-i-only-asked-for-one.mp3',
 'cdn/sfx-soft-relieved-woman-on-a-crackly-telephone-saying-i-made-it-home.mp3'
];
const tick=.15625;
let radio=null,feed=null;
// A decode can finish in another room. It can only put a clip on the
// shelf. The live mixer alone decides whether it is still time to speak.
async function prepare(m,k){
 if(m.clips[k]!==undefined)return;
 m.clips[k]=null;
 if(typeof files==='undefined'||!m.ac.decodeAudioData)return;
 try{
  const bytes=await files.bytes(lines[k]);
  if(m!==feed||m.step>=k&&m.pending!==k)return;
  const clip=await m.ac.decodeAudioData(bytes instanceof ArrayBuffer?bytes:bytes.slice().buffer);
  if(m===feed&&(m.step<k||m.pending===k))m.clips[k]=clip;
 }catch{} // The keyed radio and the HUD still work offline.
}
// Borrow the street's existing one-shot routes and noise buffer. No
// oscillator, filter or panner stays connected between transmissions.
function note(kind,from,to,gain,length,lag,pan){
 const {ac,bus,noise,voices}=this;
 const air=kind==='noise',speech=typeof kind!=='string';
 const src=air||speech?ac.createBufferSource():ac.createOscillator();
 const path=way(ac,bus,air||speech);
 const at=ac.currentTime+lag,end=at+length;
 if(air||speech){
  src.buffer=air?noise:kind;
  path.filter.type='bandpass';path.filter.Q.value=speech?.53:.91;
 }else src.type=kind;
 const hz=path.hz||src.frequency;
 hz.setValueAtTime(from,at);
 if(from!==to)hz.exponentialRampToValueAtTime(to,end);
 path.pan.value=pan;
 const v=path.level;
 v.value=0;
 v.setValueAtTime(.00001,at);
 v.linearRampToValueAtTime(gain,at+.004);
 if(speech)v.setValueAtTime(gain,end-.032);
 v.exponentialRampToValueAtTime(.00001,end);
 const voice={src,v,at};
 voices.add(voice);
 path.play(src,()=>voices.delete(voice));
 src.start(at);src.stop(end+.005);
}
function fade(m){
 const t=m.ac.currentTime;
 for(const {src,v,at} of m.voices){
  if(t<=at){src.stop(t);continue;}
  v.cancelScheduledValues(t);v.setTargetAtTime(0,t,.006);src.stop(t+.034);
 }
 m.voices.clear();m.pending=0;m.until=0;
}
function progress(w){
 const c=w.lastCall;
 if(c?.stage==='done')return c.age>=7.4?5:c.age>=3.9?4:3;
 return c?.stage==='tape'?2:w.powerOn?1:0;
}
function transmit(m,k,t){
 prepare(m,k);
 const lag=k===1?.35:k===2?.19:.046;
 // A brief squelch and distinct call sign also survive a missing take.
 m.note('noise',2450,890,.103,.089,lag,0);
 m.note('sine',k===1?880:k===2?660:1140,710,.047,.068,lag+.016,0);
 m.pending=k;m.at=t+lag+.087;m.until=m.at+.55;
}
function survivalMix(ac,bus,noise,lens,s,grid){
 const w=s.outbreak,nav=s.outbreakNav,t=ac.currentTime;
 let p;
 if(w&&nav&&!s.zExit&&!s.zGuide&&!s.hidden&&!s.lobby&&!nav.soloPaused&&
    !nav.awaitingStart&&!s.pendingReset&&s.opted!==false&&(w.phase==='playing'||w.phase==='break')){
  for(const q of w.players)if(q.id===w.localId){p=q;break;}
 }
 if(!p||!(p.hp>0)||p.away||p.flightOwner||p.bloomTicks){hush();return 0;}
 const k=progress(w),pulse=w.carillon?.pulse;
 const urgent=pulse&&!pulse.result||w.lastCall?.active||w.guardCode&8;
 let m=feed;
 // Guests replace the entire world on a bank update. Only fresh,
 // advancing snapshots of the same life can acknowledge a transition.
 if(!m||m.ac!==ac||m.bus!==bus||m.nav!==nav||m.seed!==w.seed||m.id!==p.id||
    m.life!==p.respawn||m.reset!==s.resetTick){
  if(m)fade(m);
  m=feed={ac,bus,noise,nav,seed:w.seed,id:p.id,life:p.respawn,reset:s.resetTick,
   frame:w.frame,time:t,step:k,clips:[],voices:new Set(),note,until:0,
   bellStart:pulse?.start,rings:pulse?.result?2:0};
 }else if(w.frame<m.frame||w.frame-m.frame>8||t-m.time>.48){
  // Freeze the cursor through a writer election. Do not decode a new
  // take every half second or replay events in a corrected older bank.
  if(m.voices.size||m.pending)fade(m);
  if(w.frame<=m.frame)return urgent?.18:1;
  m.time=t;m.frame=w.frame;m.step=Math.max(m.step,k);
  m.bellStart=pulse?.start;m.rings=pulse?.result?2:0;
 }
 if(urgent&&m.until>t)fade(m);
 if(w.frame!==m.frame){
  m.frame=w.frame;m.time=t;
  if(k>m.step){
   m.step=k;
   if(m.until>t)fade(m);
   if(k===1)breakerThrow(m,nav,lens.at,lens.rotation.y,grid);
   if(!urgent&&lines[k])transmit(m,k,t);
  }
  if(pulse&&nav.solo&&w.phase==='playing')bellReturn(m,w,lens.at,lens.rotation.y);
 }
 // Warm only the next line, and only as its interaction becomes possible.
 const a=nav.powerSite;
 if(!k&&a&&m.clips[1]===undefined&&(a.x-p.x)**2+(a.y-p.y)**2+(a.z-p.z)**2<64)prepare(m,1);
 else if(k===1&&w.lastCall?.stage==='record'&&m.clips[2]===undefined)prepare(m,2);
 else if((k===3||k===4)&&m.clips[k+1]===undefined)prepare(m,k+1);
 if(m.pending){
  const clip=m.clips[m.pending];
  if(t>=m.until){m.clips[m.pending]=null;m.pending=0;}
  else if(clip?.duration>.06){
   const lag=Math.max(.006,m.at-t),length=Math.min(2.65,clip.duration);
   m.note(clip,1420,1420,.8,length,lag,0);
   // Each line is read once. Only the source needs its PCM from here.
   m.clips[m.pending]=null;
   m.until=t+lag+length;m.pending=0;
  }
 }
 return (urgent||m.until>t)?.18:1;
}
function quietStudio(){
 if(!radio)return;
 const r=radio,t=r.ac.currentTime;
 radio=null;
 // A repaired desk can come back before the previous chord ends.
 // Let the old output fade independently, then take it off the bus.
 eases(r.master.gain,0,t,.011);
 if(r.tailAt>t&&r.ac.state==='running')r.tail.onended=()=>r.master.disconnect();
 else r.master.disconnect();
}
export function hush(){
 if(feed){fade(feed);feed=null;}
 quietStudio();
}
export function relayMix(ac,bus,noise,lens,s,now,grid){
 if(!s?.ready||s.syncing||s.loading||s.entering||s.playing||s.sound===0||s.sound===false||
    ac.state!=='running'){hush();return;}
 if(!s.zombies&&feed)hush();
 const duck=s.zombies?survivalMix(ac,bus,noise,lens,s,grid):1;
 if(!duck)return;
 const a=lens.at;
 const near=reception(s.broadcast,a);
 if(!near){quietStudio();return;}
 if(!radio||radio.ac!==ac||radio.bus!==bus){
  quietStudio();
  const filter=ac.createBiquadFilter(),master=ac.createGain(),pan=ac.createStereoPanner();
  filter.type='lowpass';filter.Q.value=.644;master.gain.value=0;
  filter.connect(pan);pan.connect(master);master.connect(bus);
  radio={ac,bus,master,pan,filter,next:-1,active:false,tailAt:0};
 }
 const r=radio,t=ac.currentTime;
 const x=near.x-a.x,y=near.y-a.y,z=near.z-a.z;
 const distance=Math.max(.1,Math.hypot(x,y,z));
 const yaw=lens.rotation.y;
 // A stationary listener keeps the same acoustic path until the next
 // edit. Sample moving obstructions again after 200 ms.
 if(!r.active||r.room!==near||r.rev!==grid.revision||t>=r.check||
    Math.abs(x-r.x)+Math.abs(y-r.y)+Math.abs(z-r.z)>.12){
  r.block=distance>1.1&&!!grid.ray(a.x,a.y,a.z,x/distance,y/distance,z/distance,distance-.69,false);
  r.room=near;r.rev=grid.revision;r.x=x;r.y=y;r.z=z;r.check=t+.2;
 }
 const level=duck*(r.block?.122:.46)/(.862+.137*distance*distance);
 eases(r.filter.frequency,r.block?614:7400,t,.051);
 eases(r.master.gain,level,t,r.active?.042:.083);
 eases(r.pan.pan,.79*(x*Math.cos(yaw)-z*Math.sin(yaw))/distance,t,.053);
 r.active=true;
 // Join the next attack rather than replaying a beat already heard
 // before the desk lost power.
 const step=Math.ceil((now-.025)/tick);
 if(r.next<step||r.next>step+2)r.next=step;
 function sound(kind,midi,amp,duration,attack,lag=0){
  const start=t+Math.max(.006,r.next*tick-now)+lag,end=start+duration;
  const env=ac.createGain();
  env.gain.setValueAtTime(.00001,start);env.gain.exponentialRampToValueAtTime(amp,start+attack);
  env.gain.exponentialRampToValueAtTime(.00001,end);env.connect(r.filter);
  const drum=kind==='hat'||kind==='snare';
  const src=drum?ac.createBufferSource():ac.createOscillator();
  if(end+.016>r.tailAt){r.tail=src;r.tailAt=end+.016;}
  if(drum){
   const f=ac.createBiquadFilter();src.buffer=noise;
   f.type=kind==='hat'?'highpass':'bandpass';f.frequency.value=kind==='hat'?5320:1840;
   f.Q.value=.764;src.connect(f);f.connect(env);src.start(start,(r.next&15)*.118);src.stop(end+.016);
  }else{
   src.type=kind==='kick'?'sine':kind;
   const hz=440*2**((midi-69)/12);
   if(kind==='kick'){
    src.frequency.setValueAtTime(141,start);src.frequency.exponentialRampToValueAtTime(47,start+.093);
   }else src.frequency.value=hz;
   src.connect(env);src.start(start);src.stop(end+.016);
  }
 }
 while(r.next*tick<now+.096){phrase(r.next,sound);r.next++;}
}
