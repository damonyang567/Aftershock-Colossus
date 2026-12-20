// DEAD AIR • "Here". A fourth up and a step further, in the rhythm of
// Kit's three knocks. The last transmission finally answers it in major.
// All times below are on the existing sound device, independent of slow-mo.
import {way} from '../ways.js';

const unit=x=>Math.max(0,Math.min(1,x));
const volume=x=>x==null?1:unit(+x||0);
const ratio=n=>2**(n/12);

// Bass, two moving inner parts and a suspension above the minor tonic.
// Keep the open ninth as the bass moves beneath June's call.
const harmony=[
 [0,15,19,26],[-4,12,19,27],[3,12,19,26],[-2,14,19,24],
 [5,15,20,24],[-5,14,19,24],[2,12,17,20],[0,14,17,24],
 [7,13,19,26],[0,16,19,26],[-2,15,22,26],[5,14,21,24],
 [3,15,22,26],[-4,15,22,24],[7,15,19,26],[0,12,19,24]
];
// Tempo, fundamental, harmonic route, then two bars of melody in eighths.
// The odd bars of each verse leave space for machinery and dispatch.
const acts=[
 [78,73.42,[0,1,2,5,0,4,3,7,1,2,6,5],[[0,19],[1,24],[3,26],[9,24],[12,19]]], // the wire
 [70,82.41,[2,3,0,1,4,5,0,7,2,1,11,5],[[1,26],[3,31],[6,27],[10,26],[11,24],[14,19]]], // porch lights
 [88,65.41,[7,4,0,3,1,6,5,0,4,10,1,5],[[0,24],[3,26],[5,29],[8,27],[11,24],[14,20]]], // tide
 [66,69.30,[5,0,6,1,14,7,4,5,13,6,8,0],[[2,19],[5,26],[8,27],[12,26],[13,24]]], // under the hull
 [82,77.78,[2,11,1,3,0,10,4,5,2,12,11,7],[[1,31],[4,26],[7,24],[9,26],[12,21],[15,19]]], // glass
 [108,73.42,[0,0,1,5,0,3,4,8,14,1,5,8],[[0,19],[1,24],[3,26],[6,19],[10,15],[13,14],[15,12]]], // payroll
 [91,87.31,[0,1,4,3,2,11,0,5,1,3,4,7],[[0,19],[1,24],[3,26],[7,31],[10,27],[13,24]]], // crews
 [96,73.42,[0,1,2,3,4,6,5,8,0,3,11,15],[[0,19],[1,24],[3,26],[8,31],[9,36],[11,38],[14,36]]] // tower
];
const replies=[
 [[1,26],[4,24],[7,19],[12,17],[14,19]],
 [[2,31],[5,27],[6,26],[10,24]],
 [[0,12],[3,19],[6,24],[9,22],[13,19]],
 [[1,24],[2,26],[4,31],[11,26],[14,24]]
];
function actFor(id,map){
 if(id>0&&id<=64)return (id-1)>>3;
 if(id>64&&id<=96)return (id-65)>>2;
 return map===101?1:map===4?2:map===5?3:map===102?4:0;
}

// Tiny struck and bowed instruments. Each mode has its own frequency,
// weight and decay. A piano's upper strings die before its soundboard.
// The bow is a seamless loop of whole cycles with close neighbours that
// beat against one another. No per-frame sample synthesis or audio files.
const rate=16000;
const instruments={
 felt:[328,1.94,[[1,.48,1.83],[1.003,.225,1.23],[2.006,.226,.82],[3.014,.14,.51],[4.042,.053,.213],[6.07,.032,.134],[.5,.064,.21]]],
 wire:[392,1.36,[[1,.36,1.25],[1.004,.15,.85],[2.006,.295,.96],[3.012,-.213,.79],[4.023,.137,.42],[5.04,-.084,.36],[7.07,.087,.19],[9.09,.071,.112],[12.12,-.033,.071]]],
 glass:[440,1.31,[[1,.37,1.26],[1.005,.18,.94],[2.73,.166,.91],[5.15,.097,.58],[8.48,.083,.23],[12.26,.049,.165]]],
 bass:[110,.58,[[1,.51,.57],[2,.34,.45],[3,.205,.19],[4,.09,.14],[5,.057,.061],[7,.046,.039]]],
 pipe:[294,.67,[[.49,.28,.14],[1,.31,.21],[2.21,.24,.55],[3.63,.18,.33],[5.46,.17,.17],[8.1,.18,.079],[10.63,.14,.044],[15.24,.083,.028]]],
 latch:[490,.112,[[.43,.43,.076],[1,.47,.04],[2.63,.24,.063],[3.84,.3,.043],[7.3,.19,.022],[9.29,.14,.016]]],
 // 128 waves of the fundamental. Frequency offsets of a cycle either way
 // give each overtone its own changing colour as the bow crosses the note.
 bow:[250,.512,[[128,.436],[127,.097],[256,.19],[257,.149],[383,.115],[384,.095],[512,.081],[641,.053],[769,.036],[895,.022]]]
};
const banks=new WeakMap();
function instrument(ac,key){
 let bank=banks.get(ac);
 if(!bank)banks.set(ac,bank={});
 if(bank[key])return bank[key];
 const [pitch,seconds,modes]=instruments[key],len=Math.round(rate*seconds);
 const clip=ac.createBuffer(1,len,rate),out=clip.getChannelData(0);
 for(const [multiple,weight,decay] of modes){
  const w=2*Math.PI*multiple*(decay?pitch/rate:1/len);
  const damp=decay?Math.exp(-6.9/(decay*rate)):1;
  const a=2*damp*Math.cos(w),b=damp*damp;
  let last=0,now=weight*Math.sin(w);
  const end=decay?Math.min(len,Math.ceil(rate*decay*1.2)):len;
  for(let i=0;i<end;i++){
   out[i]+=last;
   const next=a*now-b*last;last=now;now=next;
  }
 }
 // Contact before resonance: the pick brushes a wound string, or a
 // knuckle stops against steel. Keep the radio's random stream separate.
 if(key==='wire'||key==='pipe'||key==='felt'){
  const pipe=key==='pipe',level=pipe?.31:key==='wire'?.082:.033;
  let seed=1513,wood=0;
  for(let i=0;i<640;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const dust=seed/2147483648-1;
   wood+=.51*(dust-wood);
   out[i]+=level*(pipe?dust-.39*wood:wood)*(1-i/640)**3*Math.min(1,i/8);
  }
 }
 // Short cabinet reflections are baked into the instrument. No delay
 // lines run through silent bars or remain wired after the last note.
 if(key==='felt'||key==='wire'||key==='glass'||key==='pipe'){
  const a=key==='pipe'?251:643,b=key==='pipe'?416:1249;
  for(let i=a;i<b;i++)out[i]+=.146*out[i-a];
  for(let i=b;i<len;i++)out[i]+=.146*out[i-a]-.104*out[i-b];
 }
 return bank[key]=clip;
}

// Four independent faders. A win can ring over a fading last bar, and
// turning off music never silences a switch or the knock on the pipe.
let session=null;
function release(s,key,pace=.016){
 const g=s[key];
 if(!g)return;
 s[key]=null;g.done=true;
 const t=s.ac.currentTime,cut=s.ac.state&&s.ac.state!=='running';
 try{g.out.gain.setTargetAtTime(0,t,pace);}catch{}
 for(const src of g.live)try{src.stop(cut?t:t+6*pace);}catch{}
 if(cut||!g.live.size)try{g.out.disconnect();}catch{}
}
function leave(){
 const s=session;session=null;
 if(s)for(const key of ['bed','chord','fx','air'])release(s,key);
}
function fader(s,key,level,pace){
 let g=s[key];
 if(!level){release(s,key);return;}
 if(!g){
  const out=s.ac.createGain();
  if(key==='bed'||key==='chord')out.music=true;
  out.gain.value=level;out.connect(s.bus);
  g=s[key]={out,live:new Set(),level,done:false};
 }else if(level!==g.level){
  g.out.gain.setTargetAtTime(level,s.ac.currentTime,pace);
  g.level=level;
 }
 return g;
}
function ready(mix,q){
 const ac=mix?.ac;
 if(!q||!ac||!mix.bus||ac.state&&ac.state!=='running'||q.phase==='loading'||q.phase==='paused'){
  leave();return;
 }
 const id=q.mission?.id||0,map=q.mission?.map||0,t=ac.currentTime;
 let s=session;
 if(!s||ac!==s.ac||mix.bus!==s.bus||s.id!==id||s.map!==map||t<s.now||
    (q.phase==='playing'&&(s.phase!=='playing'||q.elapsed+.15<s.elapsed))){
  leave();
  const act=actFor(id,map),part=acts[act];
  session=s={ac,bus:mix.bus,noise:mix.buffer,id,map,act,part,root:part[1],now:t,
   beat:0,next:t+.052,heat:0,cue:{},seed:(id+191)*4259,finish:false,phase:q.phase};
 }
 if(q.phase!==s.phase){
  release(s,'bed',.039);s.phase=q.phase;s.beat=0;s.next=t+.24;
  if(q.phase==='board'||q.phase==='ending'||q.phase==='failed')release(s,'chord',.024);
 }
 s.now=t;s.elapsed=q.elapsed||0;
 const music=volume(q.profile?.music),voices=volume(q.profile?.voices);
 const speaking=voices&&q.radio&&(q.activeTime??s.elapsed)<q.radioUntil;
 const duck=speaking?.39:1;
 s.music=music*duck;s.voices=voices;
 if(!music){release(s,'bed');release(s,'chord');}
 else if(s.chord)fader(s,'chord',s.music,speaking?.039:.32);
 if(!voices)release(s,'air');
 else if(s.air)fader(s,'air',voices,.028);
 return s;
}
function variation(s){
 s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
 return s.seed/4294967296;
}

// Reuse Aftershock's disconnected gain, pan and filter paths. No sources
// run between notes, and every scheduled start has a matching hard stop.
function sound(s,g,kind,hz,at,len,level,pan=0,rise=.003,to=hz){
 if(!g||!level||g.live.size>=24)return;
 const noisy=kind==='air'||kind==='dust',bow=kind==='bow';
 const clip=noisy?s.noise:instrument(s.ac,kind);
 if(!clip)return;
 const src=s.ac.createBufferSource(),v=way(s.ac,g.out,noisy);
 src.buffer=clip;src.loop=bow||noisy;
 const fade=at+len;
 let offset=0;
 if(noisy){
  v.filter.type=kind==='dust'?'lowpass':'bandpass';v.filter.Q.value=kind==='dust'?.71:1.32;
  v.hz.setValueAtTime(hz,at);v.hz.exponentialRampToValueAtTime(to,fade);
  offset=variation(s)*clip.duration;
 }else{
  const rate=hz/instruments[kind][0];
  src.playbackRate.setValueAtTime(rate*(bow?.996+.008*variation(s):1.002),at);
  src.playbackRate.linearRampToValueAtTime(rate,at+Math.min(len*.5,bow?.52:.035));
  if(to!==hz)src.playbackRate.exponentialRampToValueAtTime(rate*to/hz,fade);
  if(bow)offset=variation(s)*clip.duration;
 }
 v.pan.value=pan;
 v.level.setValueAtTime(0,at);
 v.level.linearRampToValueAtTime(level,at+rise);
 if(bow){
  v.level.linearRampToValueAtTime(level*.77,at+len*.69);
  v.level.linearRampToValueAtTime(0,fade);
 }else if(noisy)v.level.exponentialRampToValueAtTime(.00001,fade);
 else{
  v.level.setValueAtTime(level,at+len*.6);
  v.level.linearRampToValueAtTime(0,fade);
 }
 g.live.add(src);
 v.play(src,()=>{
  g.live.delete(src);src.onended=null;
  if(g.done&&!g.live.size)g.out.disconnect();
 });
 try{src.start(at,offset);src.stop(fade+.007);}
 catch{try{src.stop();}catch{}src.onended?.();}
}

function voice(s,g,key,n,t,d,a,side=0,rise=.004){
 sound(s,g,key,s.root*ratio(n),t,d,a,side,rise);
}
function bar(s,g,t,beat,d,quiet){
 const i=beat%8,b=Math.floor(beat/8),act=s.act,h=s.heat;
 const [, ,route,theme]=s.part;
 const verse=Math.floor(b/4),line=verse%4;
 const offset=(s.id%3)*4;
 const chord=harmony[route[(b+offset)%route.length]];
 const first=b%4===0,second=b%4===1,answer=b%4>=2;
 const solo=quiet||line===2&&h<.54;
 // A rest at the turn of a verse lets the world come all the way through.
 // Keep the rhythm moving if the player is racing the last few seconds.
 if(quiet&&b%8>=6||!quiet&&line===2&&b%4===3&&h<.65)return;
 const k=quiet?.60:1;
 const length=8*d;
 if(i===0){
  // Overlap the sustained notes through their releases. Let a single
  // voice hang across every fourth bar instead of cycling a block chord.
  voice(s,g,'bow',chord[0],t,length*1.32,k*(.031+.012*h),0,length*.19);
  if(!solo||b%2===0)voice(s,g,'bow',chord[1],t+.054,length*1.23,k*.019,-.39,length*.27);
  if(!solo&&b%4!==3&&act!==1)voice(s,g,'bow',chord[2],t+.12,length*1.1,k*.015,.37,length*.32);
  if(act===3&&!quiet&&b%3===0)
   sound(s,g,'dust',360,t,1.75,.104,.15,.32,72);
 }
 // Each chapter interprets the call in its own metre. On the board the
 // key is held down for a much longer rest.
 const melody=answer||line===1?replies[(verse+act+s.id)%4]:theme;
 if((!answer||line%2===0)&&(!quiet||b%8<2)){
  for(const [pos,n] of melody)if(pos===i+(b%2)*8){
   const metal=(act===1||act===2||act===5)&&!answer;
   const high=answer&&line===2;
   const note=n+(high?12:line===3&&n>=24?-12:0);
   const gain=k*(answer?.044:.069)*(second?.81:1)*(.9+.13*variation(s));
   const side=(answer?.21:-.18)*(act===6?1.8:1);
   voice(s,g,act===4&&!answer?'glass':metal?'wire':'felt',note,t+.014*variation(s),1.84,gain,side);
   if(act===6&&!quiet&&!answer&&(pos===0||pos===3||pos===10))
    voice(s,g,'wire',chord[2]+(pos===10?12:0),t+.068,1.46,gain*.53,.39);
   if(pos===3||pos===5||pos===11)
    voice(s,g,'felt',note,t+d*1.48,1.45,gain*.26,-side*2.2);
  }
 }
 if(quiet)return;
 if(act===1&&!solo&&b%4!==3&&(i===0||i===4||i===7&&answer)){
  // Alternating thumb and fingers on the porch. The two halves of
  // the phrase sit either side of the radio, like the live replies.
  const p=i===0?chord[0]+12:i===4?chord[2]:chord[1]+12;
  voice(s,g,'wire',p,t+.031,1.07,i===0?.044:.028,i===0?-.28:.34);
 }
 if(act===2&&i===3&&first)
  sound(s,g,'air',1730,t,length*.9,.036,.27,length*.29,473);
 if(act===4&&!solo&&b%4!==3&&(i===0||i===3||i===6))
  voice(s,g,'bass',chord[0]+(i===3?12:0),t+.017,i===0?.53:.263,i===0?.053:.029,-.1);
 if(i===(b%2?5:2)&&!first&&!solo){
  const n=chord[3]+(act===1||act===6?12:0);
  voice(s,g,act===1?'felt':'wire',n,t+.019,1.53,.027,.35);
 }
 // A pulse comes forward as the clock or the demolition advances. Freight
 // wheels anticipate the beat, water rolls in threes, the tower pushes on.
 const dust=act===5||act===7,rolling=act===2||act===3;
 const gait=dust?[0,3,5,6]:rolling?[0,3,6]:[0,4,7];
 if(!solo&&(dust||h>.16||b%4===2)){
  if(act!==4&&gait.includes(i)&&(i===0||dust||h>.41||i===3)){
   const main=i===0||i===4;
   voice(s,g,'bass',chord[0]+(main?0:i===5?7:12),t,.64,(main?.051:.029)*(.76+h*.81),main?0:-.11);
   if(main&&h>.36)sound(s,g,'dust',420,t,.36,.135*h,0,.008,96);
  }
  if((dust||h>.69)&&(i===2||i===7)&&b%4!==3){
   sound(s,g,'air',i===2?1370:2700,t+.008,.087,.041*(h+.5),i===2?-.39:.39,.003,534);
   if(act===5)voice(s,g,'latch',i===2?14:20,t+.023,.11,.032,.26);
  }
 }
 if(h>.71&&(i===1||i===5)&&!second)
  voice(s,g,'wire',chord[i===1?2:3],t,.29,.022*h,.27);
}
function update(mix,q){
 const s=ready(mix,q);
 if(!s||!s.music)return;
 const quiet=q.phase==='board';
 if(!quiet&&(q.phase!=='playing'||s.finish))return;
 const g=fader(s,'bed',s.music,s.music<1?.043:.31);
 const t=s.now;
 if(t+.16<s.next)return;
 // A lost frame skips time rather than playing a pile of old beats.
 if(s.next<t-.18)s.next=t+.018;
 const left=q.limit>0?q.limit-s.elapsed:150;
 const pressure=Math.max(unit(1-left/25),q.limit>0?unit(s.elapsed/q.limit)*.61:0);
 const heat=quiet?0:Math.max(pressure,Math.min(.63,(+q.step||0)*.14),s.act===5?.48:s.act===7?.36:0);
 s.heat+=(heat-s.heat)*(heat>s.heat?.52:.18);
 const d=quiet?.525:30/(s.part[0]+s.heat*10);
 bar(s,g,Math.max(t+.005,s.next),s.beat++,d,quiet);
 s.next+=d;
}

// The radio opens with a sprung lever, a band of static finding its
// centre, then the return contact. The pipe uses the same three attacks
// each time, with a small change in force and contact point between them.
function knocks(s,g,t,a){
 for(const [when,power,pitch,pan] of [[0,1,1,-.14],[.213,.72,1.02,-.08],[.593,1.1,.974,.06]]){
  sound(s,g,'pipe',292*pitch,t+when,.66,a*power,pan,.0014);
  sound(s,g,'air',2610,t+when,.064,a*power*1.03,pan,.001,817);
  sound(s,g,'pipe',289*pitch,t+when+.081,.4,a*power*.18,-pan*2,.003);
 }
}
function cue(mix,q,name){
 const s=ready(mix,q);
 if(!s)return;
 const t=s.now+.008;
 if(t<(s.cue[name]||0))return;
 s.cue[name]=t+(name==='radio'?.16:name==='knock'?1.24:name==='focus'?.068:name==='tick'?.4:.105);
 if(name==='radio'){
  const g=fader(s,'air',s.voices,.02);
  if(!g)return;
  const tape=String(q.radio?.[0]||'').toLowerCase().includes('june');
  sound(s,g,'latch',475,t,.11,.088,-.12,.001);
  sound(s,g,'air',tape?3340:2130,t+.009,.218,.147,-.06,.009,680);
  sound(s,g,'dust',760,t+.044,.17,.115,.1,.007,213);
  sound(s,g,'latch',783,t+.087,.07,.036,.07,.001);
  return;
 }
 const fx=fader(s,'fx',1,.02);
 if(name==='knock'){knocks(s,fx,t,.155);return;}
 if(name==='focus'||name==='tick'||name==='menu'){
  const tick=name==='tick';
  sound(s,fx,'latch',tick?293:name==='menu'?367:635,t,.11,tick?.084:.048,0,.001);
  if(name==='menu')sound(s,fx,'latch',601,t+.043,.094,.044,.08,.001);
  if(tick)sound(s,fx,'dust',890,t,.133,.135,0,.002,222);
  return;
 }
 if(name==='arm'||name==='choice'||name==='advance'||name==='intel'||name==='start'){
  const heavy=name==='arm'||name==='start';
  sound(s,fx,'latch',heavy?278:505,t,.131,heavy?.13:.077,-.13,.001);
  sound(s,fx,'latch',heavy?581:831,t+(heavy?.089:.04),.115,heavy?.091:.049,.13,.001);
  if(heavy)sound(s,fx,'dust',930,t+.012,.24,.205,0,.008,212);
  if(name==='arm')return;
 }
 if(name==='blast'){
  sound(s,fx,'dust',182,t+.075,1.28,.386,0,.064,56);
  sound(s,fx,'air',1330,t+.132,.53,.113,.26,.067,276);
  return;
 }
 const end=name==='win'||name==='fail'||name==='ending';
 if(end){
  release(s,'bed',.036);release(s,'chord',.025);s.finish=true;
  if(name==='ending')knocks(s,fx,t+.21,.113);
  else sound(s,fx,'dust',name==='fail'?673:294,t,.86,.345,0,.021,74);
 }
 if(!s.music)return;
 const g=fader(s,'chord',s.music,.03);
 const note=(key,pitch,delay,duration,level,pan=0,rise=.004)=>
  voice(s,g,key,pitch,t+delay,duration,level,pan,rise);
 if(name==='start'){
  note('bass',0,0,.84,.082);
  note('wire',19,.078,1.2,.034,.34);
 }else if(name==='advance'||name==='choice'||name==='intel'){
  const found=name==='intel';
  const lift=found?12:0;
  note('felt',19+lift,0,1.43,found?.083:.062,-.12);
  note('wire',(name==='choice'?22:24)+lift,.092,1.18,found?.062:.043,.14);
  if(found)note('felt',38,.293,1.16,.066,.21);
 }else if(name==='fail'){
  note('bass',0,.01,.7,.101);
  note('felt',19,.023,1.73,.085,-.13);
  note('felt',14,.24,1.74,.066,.19);
  note('bow',-5,.035,1.84,.061,0,.14);
 }else if(name==='win'||name==='ending'){
  const last=name==='ending',base=last?1.19:0;
  if(last){
   s.root=73.42;
   sound(s,g,'dust',301,t+base-.091,2.97,.59,0,.114,53);
   sound(s,g,'air',2010,t+base+.046,1.83,.072,-.26,.093,340);
  }
  // A low octave under the suspension, then the note that was missing
  // from every knock. Leave the final answer alone, after the swell.
  note('bass',-12,base,.99,.145);
  note('bass',0,base+.024,.72,.112);
  for(const [pitch,delay,side,a] of [[0,0,0,.067],[12,.036,-.17,.047],[19,.108,.34,.042],[26,.196,-.44,.034],[16,.53,.12,.042]])
   note('bow',pitch,base+delay,last?4.96:2.38,a,side,last?.38:.142);
  for(const [pitch,delay,side,a] of [[19,.019,-.27,.104],[24,.218,.12,.095],[26,.592,.31,.091],[28,.966,-.13,.097],[31,1.085,.21,.068]])
   note('felt',pitch,base+delay,2.24,a,side);
  if(last){
   note('wire',40,base+1.08,1.34,.049,-.39);
   note('felt',38,base+2.52,1.44,.071,.22);
   note('felt',36,base+3.08,1.86,.074,.15);
   note('felt',31,base+4.52,2.18,.051,-.24);
   note('felt',24,base+5.13,2.9,.063,.07);
  }
 }
}

// A missing, suspended, or resource-starved device must never stop play.
export function scoreStep(mix,q){try{update(mix,q);}catch{leave();}}
export function scoreCue(mix,q,name){try{cue(mix,q,name);}catch{leave();}}
