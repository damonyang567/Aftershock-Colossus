import {vergeStrength} from './verge.js';
import {infectedVoices,voiceBlock,creatureTake,printCries} from './infectedVoices.js';
import {scaleOf,levelFor} from './combat/anatomy.js';
import {pursuerSteps} from './movementAudio.js';
import {washAudio} from './washAudio.js';
import {rainVoice} from './rainVoice.js';
import {breakerChord} from './powerReply.js';
// The action clock is authoritative. Sound renders each transition once,
// without restarting stale warnings after a host change or a tab resume.
import {hearBells} from './carillonSound.js';
import {skipSound} from './skipSound.js';
import {skipView} from './skip.js';
import {receiverSound} from './callPrompts.js';
import {lineSound} from './lineSound.js';
import {finaleSound} from './finaleSound.js';
import {lampSound} from './lampSound.js';
import {paradeSound} from './paradeSound.js';
import {paperSound} from './mail/sound.js';
import {shipBus} from '../audio.js';
import {way} from '../ways.js';
import {sequence} from '../solid/matter.js';
import {guardStatus} from './guard.js';
// Original body impact from Last Ride Out sound.js.
function bump(local, speed, body) {
      const power2 = Math.min(1, 0.32 + speed * 0.045);
      if (body) {
        local("noise", 0, 0, 0.061, 0.51 * power2, 0, 2900);
        local("sine", 84, 38, 0.19, 0.49 * power2, 0.086);
      }
      local("sine", body ? 115 : 146, 34, 0.26, 0.75 * power2);
      local("noise", 0, 0, 0.19, 0.74 * power2, 0, body ? 510 : 1980);
      local("triangle", body ? 72 : 308, body ? 36 : 78, 0.16, 0.23 * power2, 0.054, 630);
    }
// Outbreak score.crossing. Keep all four commands centred for the
// targeted player, above the spatial pack and the lower score.
function crossing(local, cue) {
  if (cue === "tick") {
    local("noise", 0, 0, 0.048, 0.12, 0, 3500);
    local("sine", 1380, 840, 0.054, 0.085);
  } else if (cue === "stop") {
    for (const [i, hz3] of [1568, 2093].entries()) local("sine", hz3 * 0.98, hz3, 0.31, 0.15, i * 0.145, 3200);
  } else if (cue === "walk") {
    for (const t of [0, 0.146, 0.292]) local("triangle", 830, 1920, 0.115, 0.17, t, 2800);
  } else if (cue === "duck") {
    local("sine", 1568, 1175, 0.21, 0.15, 0, 3200);
    local("sine", 1175, 784, 0.29, 0.16, 0.145, 3200);
  } else if (cue === "jump") {
    local("triangle", 830, 1976, 0.34, 0.18, 0, 2800);
    local("sine", 2093, 2093, 0.19, 0.13, 0.22, 3200);
  } else if (cue === "spring") {
    local("noise", 0, 0, 0.065, 0.16, 0, 4600);
    local("triangle", 235, 112, 0.12, 0.18, 0.015, 1250);
    local("sine", 493, 739, 0.25, 0.12, 0.046, 1800);
    local("sine", 1110, 1108, 0.48, 0.078, 0.115, 2600);
  } else if (cue === "safe" || cue === "clear") {
    const clear = cue === "clear";
    local("sine", 988, 988, 0.46, 0.081, 0, 2400);
    local("sine", clear ? 1318 : 1109, clear ? 1318 : 1109, clear ? 1.1 : 0.5, 0.08, 0.11, 2600);
  }
}

const animal=['walker','walker','brute','crawler','bloater','burnt','walker'];
const packPower={pack:.77,call:.68,growl:.59,snarl:.69,pant:.28,death:.54,paw:.46,warning:.78};
// The render rig isn't always loaded on a guest. Read its seeded stride
// and the actual distance walked from the two authoritative poses.
function strideOf(a){
 const trait=sequence(Math.round(a.build*1e3)*1024+Math.round(a.style*1e3));
 a.bad=trait()<.5?-1:1;
 a.limp=.15+.85*trait();
 trait();trait();
 return trait();
}
function footfall(a,e,dt,travel,eligible){
 const pace=e.speed||0,brute=e.kind===2,burnt=e.kind===5;
 const prior=a.stridePhase;
 if(!e.iceTicks&&!(brute&&e.action===2))a.phase+=dt*(brute&&e.action===3?12:pace*2.8);
 if(a.special){
  // The runner lands as cos(phase + .38) changes sign.
  a.stridePhase=burnt?(a.phase+.38-Math.PI/2)/Math.PI:a.phase/Math.PI+1.5;
 }else if(prior==null||!eligible||e.crawl||dt>.15||travel>1.5)a.stridePhase=2;
 else{
  const length=.703+.199*(pace/a.scale-1.7)+.123*(a.stride-.5);
  a.stridePhase+=travel/(a.scale*Math.max(.58,Math.min(1.68+.12*a.stride,length)));
 }
 a.plant=Math.floor(a.stridePhase);
 const advance=a.stridePhase-prior;
 a.landed=eligible&&a.step&&!e.crawl&&dt>0&&dt<=.15&&a.plant>prior&&advance<=1;
 a.stepAge=a.landed?dt*(a.stridePhase-a.plant)/advance:0;
 a.effort=Math.min(1,pace/5.2);
 if(a.landed){
  a.weak=(a.plant&1?-1:1)===a.bad?a.limp*(1-.76*a.effort):0;
  // pursuit() will fill this for its four shortlisted contacts. Let
  // the softer sole reuse that ray only on this exact landing.
  a.block=undefined;
 }
}
let session=null;
function mix({ac,bus,buffer}){
 const infected=infectedVoices(ac,bus),roster=[],listener=[0,0];
 let recorder=null,ready=false,takes={},attempts=0,later=0,seed=6047,frame=-1,last=-1,run,id,place;
 let printer=printCries(ac,takes);
 const answer=receiverSound();
 const linen=washAudio(ac,bus,buffer),paper=skipSound(ac,bus);
 let dial={};
 let crossingCue='',deadline=0,span=0,result='',warned=0,answered=0;
 let foot=0,growlAt=0,breathAt=0,bite=0,lunge=0,death=0;
 const actors=new Map(),live=new Set(),moving=new Set(),lastTake={},breaker=breakerChord();
 const backup={},orders=new Set();
 let fallback=false,guard=false;
 const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 function stop(){
  if(frame<0&&!recorder)return;
  paper.fade();
  linen.stop();
  if(recorder){recorder.terminate();recorder=null;attempts=0;later=0;}
  for(const src of live)try{src.stop();}catch{}
  infected.stop();
  live.clear();moving.clear();orders.clear();actors.clear();roster.length=0;dial={};
  frame=last=-1;guard=false;result=crossingCue='';warned=answered=span=deadline=0;
  foot=growlAt=breathAt=bite=lunge=death=0;
 }
 function prepare(){
  if(typeof Worker==='undefined'){fallback=true;return;}
  if(recorder&&ac.currentTime>later){
   recorder.terminate();recorder=null;fallback=true;
  }
  if(ready||recorder||ac.currentTime<later||attempts>=3)return;
  attempts++;later=ac.currentTime+2;
  // Only one short-lived helper. Never hold up a frame on an audio bank.
  try{
   const work=recorder=new Worker('encounterBank.js');
   work.onmessage=message=>{
    if(recorder!==work)return;
    // A cached v1 worker may still return just the special bank.
    // A late retry must not replace a take that has already been printed.
    const packet=message.data.bank||message.data;
    for(const key in packet)takes[key]??=packet[key];
    if(!message.data.bank||message.data.done){
     ready=true;fallback=!takes.voice0;work.terminate();recorder=null;
    }
   };
   work.onerror=()=>{if(recorder===work){work.terminate();recorder=null;fallback=true;}};
   work.postMessage(2);
  }catch{recorder?.terminate();recorder=null;fallback=true;}
 }
 function start(src,path,t,over){
  live.add(src);path.play(src,()=>{live.delete(src);over?.();});src.start(t);
 }
 function tone(type,from,to,duration,volume,delay=0,cutoff=1200,order=false){
  if(live.size>=(guard&&!order?14:18))return;
  const noise=type==='noise',src=noise?ac.createBufferSource():ac.createOscillator();
  const path=way(ac,bus,true),t=ac.currentTime+delay;
  if(noise){src.buffer=buffer;src.loop=true;}
  else{src.type=type;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+duration);}
  path.filter.type='lowpass';path.filter.Q.value=1;path.hz.value=cutoff;path.pan.value=0;
  path.level.setValueAtTime(.0001,t);
  path.level.exponentialRampToValueAtTime(volume*.77,t+.009);
  path.level.exponentialRampToValueAtTime(.0001,t+duration);
  if(order)orders.add(src);
  start(src,path,t,order?()=>orders.delete(src):null);src.stop(t+duration+.015);
 }
 function whistle(type,from,to,duration,volume,delay,cutoff){
  tone(type,from,to,duration,volume,delay,cutoff,true);
 }
 // Transfer just the selected take to this AudioContext, once.
 function clipAt(key,k,rate,urgent=false){
  const list=takes[key];
  if(key==='sprintercall')return list?.[k]||list?.[0];
  if(key==='sprinterlunge'&&!list)return clipAt('walkerlunge',0,22050,true);
  let clip=list?.[k];
  if(!clip&&(fallback||urgent||key==='walkerlunge'))
   return backup[key]??=creatureTake(ac,key);
  if(clip instanceof Float32Array){
   const pcm=clip;clip=ac.createBuffer(1,pcm.length,rate);
   clip.getChannelData(0).set(pcm);list[k]=clip;
  }
  return clip;
 }
 function placeVoice(v,d,pan,block,rear,initial){
  const {path,key}=v,close=key==='paw'||key==='pant',range=close?21:42;
  const level=Math.max(0,Math.min(1,(range-d)/6))/(1+d*(close?.18:.077));
  const dog=packPower[key],clear=dog?920+8400*(1-.48*rear)/(1+d*.072):
   310+10700*(1-.46*rear)/(1+.047*d);
  const t=ac.currentTime;
  const gain=(dog||1)*level*v.volume*(.44/.862)*(1-.79*block);
  const hz=310+(clear-310)*(1-.83*block),side=pan*(dog?.89:.84);
  if(initial){
   path.level.value=gain;path.hz.value=hz;path.pan.value=side;
   v.gain=gain;v.hz=hz;v.side=side;
  }else{
   if(Math.abs(gain-v.gain)>.0001+.01*gain)path.level.setTargetAtTime(v.gain=gain,t,.019);
   if(Math.abs(hz-v.hz)>.015*hz)path.hz.setTargetAtTime(v.hz=hz,t,.019);
   if(Math.abs(side-v.side)>.006)path.pan.setTargetAtTime(v.side=side,t,.019);
  }
  if(!initial&&t>v.time){
   const closing=Math.max(-15,Math.min(15,(v.d-d)/(t-v.time)));
   const pitch=v.rate*343/(343-closing);
   if(Math.abs(pitch-v.pitch)>.001)v.src.playbackRate.setTargetAtTime(v.pitch=pitch,t,.076);
  }
  v.d=d;v.time=t;
 }
 function sound(key,d=0,pan=0,volume=1,block=0,rear=0,a){
  const urgent=key.endsWith('warn')||key==='snarl'||key==='bruteland'||key==='bloaterdeath';
  if(live.size>=(urgent?14:12)||d>42)return;
  const list=takes[key];
  const dog=packPower[key],t=ac.currentTime;
  if(dog&&a&&key!=='paw'&&a.free>t&&key!=='death'&&key!=='snarl'&&!(key==='call'&&a.cue==='pant'))return;
  const last=lastTake[key],n=list?.length||1;
  const k=last!==undefined?(last+1+Math.floor(rand()*(n-1)))%n:Math.floor(rand()*n);
  const clip=clipAt(key,k,22050,urgent);
  if(!clip)return;
  if(a&&(urgent||key==='death'||key==='call'&&a.free>t)){
   for(const v of moving)if(v.actor===a&&(key==='death'||v.key!=='paw')){
    v.path.level.setTargetAtTime(0,t,.006);v.src.stop(t+.03);moving.delete(v);
   }
  }
  if(dog||key==='walkerlunge'||key==='sprinterlunge')lastTake[key]=k;
  const path=way(ac,bus,true),src=ac.createBufferSource();
  path.filter.type='lowpass';path.filter.Q.value=.62;
  const weight=key==='paw'&&(a?.plant&1)?.91:1;
  const style=a?.style??.5;
  // Keep warning lengths close to the action clocks, even on heavy bodies.
  const rate=dog?weight*(.953+.094*rand())*(1.065-.13*style)/(a?.scale??1):
   key.endsWith('warn')?.987+.04*style:
   key==='brutecall'?.78+.13*style:key==='bloatercall'?.86+.19*style:
   key==='sprinterlunge'?(list ? .91 : 1.34)+.15*style:
   key==='walkerlunge'?.78+.28*style:.946+.108*rand();
  const voice={actor:a,src,path,key,volume,block,rate,pitch:rate,traceAt:t+.127};
  if(a)moving.add(voice);
  placeVoice(voice,d,pan,block,rear,true);
  const at=t+d/343;
  if(dog&&a&&key!=='paw'){a.free=at+clip.duration/rate;a.cue=key;}
  src.buffer=clip;src.playbackRate.value=rate;
  start(src,path,at,a?()=>moving.delete(voice):null);
  return true;
 }
 function signal(w,p,warm){
  const g=guardStatus(w),mine=g?.target===p.id;
  const order=mine&&g.signal&&g.until>w.time?g.signal:'';
  const left=order?g.until-w.time:0,reply=g?.result||'';
  guard=!!g?.boss;
  if(crossingCue&&order!==crossingCue){
   for(const src of orders){src.stop();live.delete(src);}
   orders.clear();
  }
  if(order){
   if(order!==crossingCue||Math.abs(g.until-deadline)>.006){
    if(left>.42)crossing(whistle,order);
   }else if(warm&&(span>.85001&&left<=.85001||span>.42001&&left<=.42001))crossing(whistle,'tick');
  }
  if(warm&&reply&&result!==reply&&(reply==='clear'||mine&&reply==='safe'))crossing(whistle,g.cut===9?'spring':reply);
  result=reply;crossingCue=order;deadline=g?.until||0;span=left;
  if(w.phase==='break'&&w.wave%5===0){
   const t=w.nextWave-w.time,side=w.wave%2?-1:1;
   if(t>1.6&&t<=3.65&&warned!==w.wave&&sound('warning',0,side*.62,.46))warned=w.wave;
   if(t>0&&t<=1.6&&answered!==w.wave&&sound('pack',0,-side*.69,.61))answered=w.wave;
  }
  return g?.signal;
 }
 function play(w,p,events,camera,pitch,nav,wet){
  if(w.seed!==run||p.id!==id||p.respawn!==place||w.frame<frame||w.time<last){
   stop();run=w.seed;id=p.id;place=p.respawn;
  }
  if(w.frame===frame)return;
  const warm=frame>=0&&w.time-last<=.40;
  // First Light closes the run. Release the outgoing chase before
  // reserving all thirteen notes of the six ascending pairs and wind.
  if(w.victory){
   if(!dial.won){
    stop();finaleSound(dial,w,p,tone,warm);dial.won=true;
   }
   frame=w.frame;last=w.time;return;
  }
  if(frame>=0&&!warm){
   infected.stop();
   for(const v of moving){v.src.stop();live.delete(v.src);}
   moving.clear();actors.clear();
  }
  const now=w.time,dt=warm?now-last:0;frame=w.frame;last=now;
  prepare();
  if(printer&&(takes.brutecall||fallback)&&printer.next().done)printer=null;
  const ear=camera||{x:p.x,y:p.y+1.65,z:p.z};
  listener[0]=ear.x;listener[1]=ear.z;
  const guardSignal=signal(w,p,warm);
  breaker(w,p,warm,tone,nav);
  answer(w,p,warm,tone,nav);
  const skip=nav?.solo&&skipView(w,nav);
  if(skip){
   paper.update(skip.g,warm);
   const cue=skip.cue;skip.cue=null;
   if(warm&&cue&&w.time-cue.time<=.35)paper.play(cue.name,cue.pan);
  }else paper.fade();
  lineSound(dial,w,p,events,tone,warm);
  rainVoice(dial,w,nav?.rainSound,tone,warm);
  linen.play(w,nav,warm);
  finaleSound(dial,w,p,tone,warm);
  lampSound(dial,w,p,tone,warm,nav);
  if(w.parade)paradeSound(dial,w,p,tone,warm);
  if(w.paperCue&&dial.paper!==w.paperCue){
   dial.paper=w.paperCue;
   if(warm&&w.time-w.paperCue.at<=.35)paperSound(tone,w.paperCue.cue);
  }
  const sn=Math.sin(w.yaw||0),cs=Math.cos(w.yaw||0);
  const from=(key,x,y,z,volume=1,a)=>{
   const dx=x-ear.x,dz=z-ear.z,d=Math.hypot(dx,y-ear.y,dz);
   if(d>42||live.size>=14)return;
   return sound(key,d,(dx*cs-dz*sn)/(d||1),volume,voiceBlock(nav,listener,ear.y,x,y,z),
    Math.max(0,(dx*sn+dz*cs)/(d||1)),a);
  };
  if(warm)for(const event of events||[]){
   if(now-event.at>.35001||Math.round(event.at*20)<(w.eventFloor||0))continue;
   if(event.kind===123&&event.mat===4&&event.at<=now+.001&&event.seq>(dial.split||0)){
    dial.split=event.seq;
    const lead=w.enemies.find(e=>e.id===event.owner&&e.kind===5);
    if(lead)from('pack',lead.x,lead.y+1.68*scaleOf(lead),lead.z);
    from('call',event.x,event.y,event.z);
    continue;
   }
   if(event.kind!==121&&event.kind!==122||event.at>now+.001)continue;
   if(event.seq!=null){
    if(event.seq<=(dial.impact??-1))continue;
    dial.impact=event.seq;
   }
   from(event.kind===121?'bloaterdeath':'bruteland',event.x,event.y,event.z);
  }
  let dog=null,dogD=18,feet=null,footD=17,warning=false;
  roster.length=0;
  for(const e of w.enemies||[]){
   if(!(e.hp>0)||e.dead)continue;
   let a=actors.get(e.id);
   if(!a){
    // Same seeded build and style as the resident wardrobe.
    const draw=sequence(w.seed^Math.imul(e.id|0,0x9e3779b1));
    const phase=draw()*6.28;
    for(let i=0;i<4;i++)draw();
    const build=draw(),style=draw();
    a={x:e.x,y:e.y,z:e.z,kind:e.kind,p:[e.x,e.z],scale:scaleOf(e),phase,
     build:e.kind===1?.14:e.kind===3?.31:e.kind===2||e.kind===4||e.kind===6||e.standHeavy?1:build,
     style:e.kind===6?.57:style,
     special:e.kind>=2&&e.kind<=5,boss:e.kind===6};
    a.stride=strideOf(a);
    actors.set(e.id,a);
   }
   const dx=e.x-ear.x,dz=e.z-ear.z,burnt=e.kind===5;
   const valid=!e.falling||e.falling===3;
   const entry=e.action>=10;
   const cueY=entry?e.y+1.68*a.scale:levelFor(e,1.68,now);
   a.mouth=cueY-e.y;
   const dy=cueY-ear.y,mx=a.x-e.x,mz=a.z-e.z;
   const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
   const travel=Math.sqrt(mx*mx+mz*mz);
   const step=valid&&warm&&!a.entry&&travel>.02&&travel<=1.5;
   a.arriving=a.frame==null||a.entry;
   // Measure the actor's own advance. Backpedalling, strafing past a
   // stationary mouth or changing decks must not trigger a sprint cry.
   a.approach=step&&!e.crawl&&dt<=.15?Math.max(0,(mx*dx+mz*dz)/(travel*Math.max(.1,d))):0;
   a.frame=frame;a.x=e.x;a.y=e.y;a.z=e.z;a.d=d;a.step=step;
   a.p[0]=e.x;a.p[1]=e.z;a.p.floor=e.y;a.yaw=(e.yaw||0)+Math.PI;
   a.entry=entry||!valid;a.frozenUntil=e.iceTicks>0?Infinity:0;
   a.repulse=!!(e.bowled?.repulse||e.crawl&&e.actionAt+.6>now);
   if(e.bump&&a.bump!==e.bump.at){
    a.bump=e.bump.at;
    if(warm&&now-e.bump.at<=.2)bump(tone,e.bump.speed,true);
   }
   if(!a.special)roster.push(a);
   const eligible=valid&&!entry&&!a.repulse&&!e.iceTicks;
   const threat=e.kind===2&&e.action===2||e.kind===4&&e.action===1;
   footfall(a,e,dt,travel,eligible);
   a.vault=eligible&&warm&&a.action===13&&!e.crawl;
   if(a.action!==e.action)a.warned=false;
   a.action=e.action;
   if(eligible&&a.special&&!threat&&d<13&&!a.heard){
    a.heard=from(burnt?'call':animal[e.kind]+'call',e.x,cueY,e.z,.8,a);
   }
   // A slow-motion pickup can shift actionAt during the same windup.
   // Retry an unavailable take only within the fresh action window.
   if(eligible&&threat&&!a.warned&&now-e.actionAt>=-.00001&&now-e.actionAt<=.35001&&d<=42)
    a.warned=from(animal[e.kind]+'warn',e.x,cueY,e.z,1,a);
   if(a.warned){
    a.heard=true;
    if(eligible&&threat&&d<25)warning=true;
   }
   // Contact bites no longer post a future warning. Consume their
   // confirmed timestamp once, even when several guest frames coalesce.
   const direct=!e.crawl&&(e.kind===2||e.kind===3||burnt||e.kind===6);
   const swing=e.windup>now||direct&&e.attackAt>0&&Math.fround(e.attackAt)!==a.attackAt&&
    e.meleeClock>0&&e.meleeClock<=1.17&&now-e.attackAt>=-.001&&now-e.attackAt<=.35;
   a.attackAt=Math.fround(e.attackAt);
   if(eligible&&warm&&swing&&!a.swung){
    if(burnt&&d<9&&now>=bite&&from('snarl',e.x,cueY,e.z,1,a)){
     bite=now+.19;growlAt=now+.39;
    }else if(!burnt&&d<6&&now>=lunge){
     const key=e.kind===1&&!e.crawl?'sprinterlunge':'walkerlunge';
     // Let the first strike cut through. Stagger and soften the snarls
     // behind it when several bodies reach the listener together.
     const level=(e.kind===1 ? .68 : .79)*(lunge && now<lunge+.32 ? .69 : 1);
     if(from(key,e.x,cueY,e.z,level,a))lunge=now+.17+.07*a.style;
    }
   }
   a.swung=swing;
   if(burnt&&eligible){
    if(!(a.free>ac.currentTime)&&d<dogD){dog=a;dogD=d;}
    if(a.landed&&d<footD){feet=a;footD=d;}
   }
  }
  if(warm&&w.phase==='playing')pursuerSteps(ac,actors,frame,ear,sn,cs,nav,vergeStrength(p),wet);
  if(feet&&now>=foot&&from('paw',feet.x,feet.y+.08,feet.z,.92,feet))foot=now+.078;
  if(dog&&warm){
   const cueY=dog.y+dog.mouth;
   if(dogD<7&&now>=growlAt){
    if(from('growl',dog.x,cueY,dog.z,1,dog))growlAt=now+.71+.31*rand();
   }else if(dog.step&&now>=breathAt&&from('pant',dog.x,cueY,dog.z,1,dog))breathAt=now+.69+.46*rand();
  }
  for(const [key,a] of actors)if(a.frame!==frame){
   actors.delete(key);a.dead=true;
   if(!warm||now<death||a.d>28||a.kind<2||a.kind>5||a.kind===4||w.splashes?.some(t=>t.id===key))continue;
   if(from(a.kind===5?'death':animal[a.kind]+'death',a.x,a.y+a.mouth,a.z,.85,a.kind===5?a:undefined))death=now+.09;
  }
  const t=ac.currentTime;
  for(const v of moving){
   const a=v.actor;
   if(v.key!=='death'&&(a.dead||a.entry||a.repulse||a.frozenUntil>now)){
    v.path.level.setTargetAtTime(0,t,.006);v.src.stop(t+.03);moving.delete(v);
    continue;
   }
   const y=a.y+(v.key==='paw'?.08:a.mouth);
   const dx=a.x-ear.x,dz=a.z-ear.z,d=Math.hypot(dx,y-ear.y,dz),r=d||1;
   if(t>=v.traceAt){
    v.block=voiceBlock(nav,listener,ear.y,a.x,y,a.z);
    v.traceAt=t+.127;
   }
   placeVoice(v,d,(dx*cs-dz*sn)/r,v.block,Math.max(0,(dx*sn+dz*cs)/r),false);
  }
  if(takes.voice0||fallback)infected.update(w,ear,Math.max(.1,ear.y-p.y),pitch,nav,roster,clipAt,guardSignal,vergeStrength(p),warning);
 }
 return {ac,play,stop,seen:(w,p)=>w.frame===frame&&w.seed===run&&p.id===id&&p.respawn===place};
}
export function quietEncounterVoices(){session?.stop();}
export function encounterVoices(s,w,p,events,camera,pitch=0){
 hearBells(s,w,p,shipBus);
 if(!w||w.phase==='lost'&&!w.victory||!(p?.hp>0)||p.away||s.zExit||s.hidden||s.syncing||s.loading||s.playing||
    s.pendingReset||s.lobby||s.outbreakNav?.soloPaused||!s.sound){
  session?.stop();if(!w)session=null;
  return;
 }
 const device=shipBus();
 if(!device||device.ac.state!=='running'){session?.stop();return;}
 if(session?.ac!==device.ac){session?.stop();session=mix(device);}
 if(session.seen(w,p))return;
 session.play(w,p,events,camera,pitch,s.outbreakNav,s.rainRate>.08);
}
