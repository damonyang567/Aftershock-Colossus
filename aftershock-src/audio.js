import {primeMovement,replacedStep} from './outbreak/movementAudio.js';
import {survivalWeather} from './outbreak/weatherSound.js';
import {zombies} from './outbreak/enter.js';
import {seaAudio} from './games/seaAudio.js';
// Procedural effects: filtered noise for transients, swept resonances for
// mass, the late reflections in the street. All sounds share the
// game's audio context and the same limiting bus.
import {hornBeat} from './games/parked.js';
import {hull,flightTime,throttle} from './games/airlane.js';
import {lens} from './eye.js';
import {listen,discardListener,noiseBed,recorded} from './recordings.js';
import {sequence as random} from './solid/matter.js';
import {way,eases,standing} from './ways.js';
let roll=random(277);
let falls=null,rain=null,ac=null,bus=null,buffer=null,tones=0,last=0,lastCrash=-1,lastAsh=-1,lastSplash=-1,lastStrain=-1,lastSlab=-1;
// A device can run out of audio memory partway through the first mix.
// Never expose half a bus to effects or rebuild it on every frame.
let retryAt=0,retryDelay=500;
let weatherSound,opening=null,wind=null,debris=null;
// A host can interrupt a turn partway through the noise buffer, before
// catch runs. Only publish a complete mix. Keep the pending device and
// loops until then so even the next turn can discard the partial graph.
function abandon(device,loops){
 for(const node of loops)try{node.stop();}catch{}
 discardListener(device);
 try{device?.close?.()?.catch?.(()=>{});}catch{}
 falls=rain=ac=bus=buffer=weatherSound=opening=wind=debris=null;cues.clear();
 roll=random(277);
}
function start(){
 const now=Date.now();
 if(now<retryAt)return false;
 retryAt=now+retryDelay;
 if(opening)abandon(opening.device,opening.loops);
 const setup=opening={loops:[]};
 try{
  setup.device=new AudioContext();
  buildMix(setup.loops,setup.device);
  ac=setup.device;opening=null;retryAt=0;
  return true;
 }catch(error){
  abandon(setup.device,setup.loops);
  if(error?.name!=='RangeError'){retryAt=0;throw error;}
  retryAt=Date.now()+retryDelay;
  retryDelay=Math.min(8000,retryDelay*2);
  return false;
 }
}
// An update to this file keeps the device and none of the mix that stood
// on it: the first sound behind it, whichever it is, opens another.
function mixed(){
 if(ac&&(typeof falls!=='function'||typeof rain!=='function'||!weatherSound||!bus||!buffer))abandon(ac,[]);
 return !!ac||start();
}
function buildMix(loops,ac){
 const master=ac.createGain();master.gain.value=.862;
 // Keep the low-level mix unchanged. Taper only the highest peaks
 // when several concrete impacts reach the listener together.
 if(ac.createWaveShaper){
  const ceiling=ac.createWaveShaper(),curve=new Float32Array(2049);
  for(let i=0;i<curve.length;i++){
   const x=i/1024-1,r=Math.abs(x);
   curve[i]=r<.81?x:Math.sign(x)*(.81+.161*Math.tanh((r-.81)/.161));
  }
  ceiling.curve=curve;master.connect(ceiling);ceiling.connect(ac.destination);
 }else master.connect(ac.destination);
 bus=ac.createDynamicsCompressor();bus.threshold.value=-14;bus.knee.value=17;bus.ratio.value=5;
 bus.attack.value=.002;bus.release.value=.21;bus.connect(master);
 weatherSound=survivalWeather(ac,bus);
 // A unity path for collapse recordings, echoes and the low rumble.
 // The radio, score and short weapon cracks stay on the original limiter.
 debris=ac.createGain();debris.connect(bus);
 listen(ac,debris,weatherSound.sky);
 buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
 const a=buffer.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=roll()*2-1;
 // Underlying debris rumble and high-frequency wind.
 for(let i=0;i<2;i++){
  const source=ac.createBufferSource();source.buffer=buffer;source.loop=true;
  const filter=ac.createBiquadFilter();filter.type=i?"highpass":"lowpass";
  filter.frequency.value=i?3400:163;
  const gain=ac.createGain();gain.gain.value=0;
  filter.connect(gain);gain.connect(i?weatherSound.sky:debris);loops.push(source);source.start();
  const level=standing(source,filter,gain.gain);
  if(i)rain=level;else falls=level;
 }
 wind=breeze(a);
}
// Modulated wind and distant traffic: two bands of noise, each with a slow
// swell. Both repeat in one swell of the longer, so they are worked out once,
// a little at each step of the ambience, and play as one loop, where four nodes
// each were worked out all game.
function* breeze(noise){
 const rate=12000,blend=640,n=Math.round(rate/.069/32)*32,size=noise.length;
 const clip=ac.createBuffer(1,n,rate),out=clip.getChannelData(0);
 for(const [pace,hz,q,level,swell,turns] of [[.39,380,.7,.023,.012,1],[.73,1780,1.4,.0085,.004,3]]){
  const w=2*Math.PI*hz/rate,alpha=Math.sin(w)/(2*q),a1=-2*Math.cos(w)/(1+alpha),a2=(1-alpha)/(1+alpha);
  // As loud in its band as the same noise played that much slower.
  const b=alpha/(1+alpha)*Math.sqrt(rate/(ac.sampleRate*pace));
  let at=turns*7919,x1=0,x2=0,y1=0,y2=0;
  // Its run-in lies under the loop's own end.
  for(let k=-blend;k<n;k+=32){
   if(!(k&4095))yield;
   const v=level+swell*Math.sin(2*Math.PI*turns*k/n),o=k<0?n+k:k;
   const fade=k<0?(k+blend)/blend:k<n-blend?1:(n-k)/blend,slope=k<0?1/blend:k<n-blend?0:-1/blend;
   for(let i=0;i<32;i++){
    const x=noise[at];if(++at===size)at=0;
    const y=b*(x-x2)-a1*y1-a2*y2;
    x2=x1;x1=x;y2=y1;y1=y;
    out[o+i]+=y*v*(fade+slope*i);
   }
  }
 }
 const source=ac.createBufferSource();source.buffer=clip;source.loop=true;
 source.connect(weatherSound.legacy);source.start();
}
function voice(kind,hz,to,volume,duration,delay,pan=0,attack=.003){
 const begin=ac.currentTime+delay,end=begin+duration,hiss=kind==="noise"||kind==="lowpass";
 const v=way(ac,duration>.24&&debris||bus,hiss);
 v.level.setValueAtTime(.00001,begin);
 v.level.exponentialRampToValueAtTime(Math.max(.0001,volume),begin+attack);
 v.level.exponentialRampToValueAtTime(.00001,end);
 v.pan.value=pan;
 let src;
 if(hiss){
  src=ac.createBufferSource();src.buffer=buffer;src.loop=true;
  v.filter.type=kind==="noise"?"bandpass":"lowpass";v.filter.Q.value=kind==="noise"?1.35:.83;
  v.hz.setValueAtTime(hz,begin);v.hz.exponentialRampToValueAtTime(to,end);
  v.play(src);src.start(begin,roll()*1.7);
 }else{
  src=ac.createOscillator();src.type=kind;src.frequency.setValueAtTime(hz,begin);src.frequency.exponentialRampToValueAtTime(to,end);
  v.play(src);src.start(begin);
 }
 src.stop(end+.015);tones++;
}
// The locker's and the purser's few sounds are files. They play through the
// city's own device: a second one kept a mixer and a stream of its own running
// all game, in the menu too.
const cues=new Map();
export async function cue(name,level,rate=1){
 if(!mixed())return;
 const device=ac;
 if(device.state==='suspended')device.resume()?.catch(()=>{});
 let clip=cues.get(name);
 if(!clip){
  clip=files.bytes(name).then(b=>device.decodeAudioData(b.slice().buffer));
  cues.set(name,clip);clip.catch(()=>cues.delete(name));
 }
 const asked=time.now;let sound;
 try{sound=await clip;}catch{return;}
 if(device!==ac||time.now-asked>1)return;
 const v=way(ac,bus),src=ac.createBufferSource();
 v.level.value=level;v.pan.value=0;
 src.buffer=sound;src.playbackRate.value=rate;
 v.play(src);src.start();
}
// A rising major arpeggio above the low-frequency collapse, through the
// same limiter as the rest of the game. Don't wake a suspended audio device.
export function speedrunChime(){
 if(!ac||ac.state==='suspended'||ac.state==='closed')return;
 voice('triangle',659,659,.091,.16,0);
 voice('sine',831,831,.115,.19,.052);
 voice('sine',988,988,.108,.32,.105);
}
// Two loose volleys carry along the street. The nearer wing
// slaps arrive first, the lighter return stroke fades as they climb.
export function wingsAway(s,ground=true,marquee=true){
 if(!ac||s.playing||s.sound===0||s.sound===false||s.syncing)return;
 const a=lens.at,yaw=lens.rotation.y;
 function volley(x,y,z,delay){
  const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,y-a.y,dz);
  if(!(d<32))return;
  const pan=Math.max(-.94,Math.min(.94,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(1+d)));
  const g=.149/(1+.139*d),arrive=delay+d/343;
  for(let j=0;j<4;j++){
   const t=arrive+.139*j+.01*j*j;
   voice("noise",1430+296*(j%2),401+69*j,g/(1+j*.38),.192,t,pan,.014);
   if(j<2)voice("noise",4320,1720,g*.447,.11,t+.054,pan,.013);
  }
 }
 if(ground)volley(12.86,.58,4.71,.063);
 if(marquee)volley(.13,4.5,-6,.148);
}
// This movement is close to the right ear and belongs to the player.
// The front stop and the rear catch sound at their own contact times.
export function slide(forward){
 if(!ac)return;
 const v=(wave,f,end,g,len,delay=0)=>voice(wave,f,end,g,len,delay,.29,.0018);
 if(forward){
  v("noise",4820,1850,.397,.132);
  v("lowpass",1590,229,.624,.201,.008);
  v("sine",1247,1030,.079,.258,.009);
  v("triangle",433,176,.103,.145,.006);
 }else{
  v("noise",3710,2010,.316,.082);
  v("lowpass",2130,144,.459,.16,.009);
  v("triangle",734,597,.082,.095,.011);
  v("noise",2200,3600,.059,.241,.025);
 }
}
let lastBleed=-100,lastTorch=-100;
export function hear(e,d){
 if(e.k===18&&replacedStep(e))return;
 if(!mixed())return;
 if(ac.state==="suspended")ac.resume();
 const now=ac.currentTime;if(now-last>.08){tones=0;last=now;}
 const {k,m,x,z,p}=e;

 const yaw=lens.rotation.y,a=lens.at;
 const pan=Math.max(-.96,Math.min(.96,((x-a.x)*Math.cos(yaw)-(z-a.z)*Math.sin(yaw))/(1+d)));
 const real=recorded(e,pan,d);
 if(k===22||real&&(k===14||k===18||k===2||k===7))return;
 if(tones>=15&&k!==1&&k!==20&&k!==17&&k!==4&&k!==35&&k!==34&&k!==38&&k!==42&&k!==45&&k!==47&&k!==49)return;
 const g=(real?(k===17||k===1||k===10?.728:.439):1)/(1+d*.041),delay=d/343;
 const sound=(kind,hz,to,gain,span,late=0,attack=.003)=>voice(kind,hz,to,gain*g,span,delay+late,pan,attack);
 if(k===49){
  const hard=m===29||m===54||m===55||m===56;
  sound("noise",hard?5680:1780,477,.47*p,.062);
  sound("sine",137,47,.79*p,.19,.004);
  sound("lowpass",682,108,.49*p,.224,.013);
  if(hard)sound("triangle",1293,1005,.065*p,.114,.009);
 }else if(k===48){
  sound("noise",7320,2110,.33*p,.095);
  sound("triangle",966,89,.37*p,.154,.022);
  sound("sine",121,51,.24*p,.42,.018);
 }else if(k===47){
  if(m===3){
   sound("noise",3612,1764,.185,.175,.006);
   sound("triangle",817,1566,.127,.138,.02);
  }else if(m===4){
   sound("triangle",2980,1540,.273,.118);
   sound("sine",1520,1492,.257,.079,.042);
  }else{
   sound("lowpass",2357,226,.631,.098);
   sound("noise",5970,1217,.359,.064,.011);
   sound("sine",711,352,.168,.106,.022);
   sound("triangle",3864,1276,.093,.108,.03);
   sound("sine",m?1058:757,m?1058:532,.193,.098,.063);
   if(m===2){
    sound("lowpass",1813,296,.452,.161,.111);
    sound("sine",1587,1587,.217,.137,.168);
    sound("sine",2116,2116,.09,.121,.206);
   }
  }
 }else if(k===46){
  if(m===1){
   sound('triangle',2193,377,.89,.117);sound('noise',2184,642,.82,.197);
   sound('lowpass',1485,309,.82,.438,.052);
   sound('sine',148,39,.91,.279,.047);
  }else if(m===2){
   sound('noise',4088,1170,.68,.737,.018,.041);
   sound('triangle',993,454,.066,1.221,.246,.137);
  }else if(m===4){
   sound('lowpass',871,138,.92,.37);sound('sine',98,41,.93,.357);
   sound('noise',6800,1458,.76,.873,.13,.093);
  }
 }else if(k===43){
  if(m===0){
   sound('noise',9270,1593,1.46,.148);
   sound('triangle',1381,584,.32,.27,.017);
   sound('lowpass',562,193,.75,.341,.006);
   sound('noise',4311,5940,.41,.594,.09,.106);
  }else if(e.vx==null&&now-lastBleed>.119){
   lastBleed=now;
   sound('noise',5216,2183,.193*p,.383,0,.053);
   sound('lowpass',2666,927,.14*p,.414,.036,.054);
  }
 }else if(k===44){
  if(m===1||m===3){
   sound('noise',3320,161,.81,.65,.009,.09);
   sound('lowpass',1380,412,.94,.57,.014,.052);
   sound('sine',188,62,.446,.469,.034,.091);
  }else if(m===6)sound('lowpass',2980,861,.629,.99,.044,.15);
 }else if(k===45){
  // The skin shears first. The longer, lower pressure wave and
  // returning reflections follow at distances set by the listener.
  sound('noise',7931,1473,1.17*p,.142);
  sound('sine',98,24,1.37*p,2.61,.035,.012);
  sound('lowpass',2952,112,2.29*p,2.72,.041,.01);
  sound('lowpass',431,74,1.35*p,3.73,.10,.146);
  sound('noise',1656,259,.74*p,2.41,.121,.2);
  voice('lowpass',1371,159,.94*g*p,1.85,delay+.346,-pan*.66,.039);
  voice('lowpass',617,151,.719*g*p,2.32,delay+.578,pan*.56,.126);
 }else if(k===42){
  // Two staggered starters, the pressure wave, then a sustained
  // tearing exhaust note with a reflection from the narrow street.
  sound("sine",133,37,1.03,.87);
  sound("noise",5880,1306,.54,.119);
  sound("triangle",228,58,.308,.22,.011);
  sound("lowpass",2870,126,2.1,1.32,.016,.009);
  sound("noise",1241,319,.88,1.1,.033,.142);
  sound("lowpass",1371,273,.91,.84,.147,.125);
  sound("noise",4188,711,.39,.91,.279,.048);
  sound("sine",89,46,.375,.91,.26,.056);
 }else if(k===38){
  const strength=Math.min(1.54,p);
  sound("lowpass",1240,92,1.27*strength,.42);
  sound("triangle",173,53,.357*strength,.314);
  sound("noise",4181,1267,.464*strength,.17,.029);
  sound("sine",74,41,.611*strength,.54,.018);
  sound("triangle",467,177,.097*strength,.264,.071);
  sound("lowpass",964,178,.48*strength,.73,.183,.026);
 }else if(k===33){
  sound("noise",6240,1510,.461,.34);
  sound("lowpass",2415,129,.769,.74);
  sound("triangle",1054,430,.188,.585,.021,.012);
 }else if(k===34){
  sound("sine",61,217,.422,.858,0,.081);
  sound("noise",373,2710,.35,.526,.023,.087);
 }else if(k===35){
  const notes=[277.18,329.63,415.30,493.88,554.37,659.26,830.61],f=notes[Math.min(6,Math.round(p))];
  sound("sine",f*.975,f,.264,.69,.004,.007);
  sound("sine",f*2.01,f*2,.131,.67,.034,.006);
  sound("triangle",f*3.117,f*3,.057,.432,.037,.011);
  sound("lowpass",473,82,.521,.217);
  if(p>=6){
   sound("sine",138.59,138.59,.29,1.81,.097,.057);
   sound("triangle",1108.73,1108.73,.14,1.59,.143,.012);
  }
 }else if(k===29){
  // A five-chime locomotive horn, including the attack and a return
  // from the opposite block. The harmonics decay with distance.
  for(const f of [311,370,415,494,622]){
   const v=(.098+roll()*.044)*(f===311?1.32:1);
   sound("triangle",f*.962,f,v,1.27,0,.074);
   sound("sine",f*2.001,f*2.031,v*.51,1.01,.012,.085);
   sound("sine",f*.99,f*.965,v*.38,1.77,.23,.146);
  }
 }else if(k===30||k===31){
  const f=k===30?515:152;
  sound("lowpass",1267,57,.61*p,1.456);
  sound("noise",4567,911,.28*p,1.46,.067,.091);
  for(const n of [1,1.39,2.81])sound("sine",f*n,f*.523*n,.138*p,1.36,.01*n,.037);
 }else if(k===32){
  sound("noise",2350,412,.041,.18);
 }else if(k===26){
  sound("sine",64,183,.315,.53,0,.046);
  sound("triangle",118,356,.121,.467,.04,.072);
  sound("lowpass",212,1260,.491,.377,.001,.033);
  sound("noise",2908,922,.218,.3,.018);
 }else if(k===27){
  sound("sine",157,32,.89,.457,0,.019);
  sound("lowpass",1800,128,.878,.429,0,.008);
  sound("noise",2817,158,.28,.31,.03);
  sound("triangle",324,64,.153,.246,.016,.023);
 }else if(k===28){
  sound("sine",188,23,.94,.68);
  sound("noise",4170,267,.5,.76);
  sound("triangle",1110,117,.134,.359,.028);
 }else if(k===25){
  const span=Math.hypot(e.dx,e.dy,e.dz),pressure=Math.min(1,p*12+.25);
  sound("noise",1900+roll()*660,530+roll()*250,.144*pressure,.13+span*.74,0,.012);
  sound("noise",5920+roll()*650,2160,.067*pressure,.126,.012,.023);
  if(m===24)sound("sine",1432+roll()*241,770,.17,.11);
 }else if(k===19){
  if(now-lastStrain<.143)return;
  lastStrain=now;
  const timber=m===8||m===9||m===40;
  const f=timber?241+roll()*170:127+roll()*54;
  sound("noise",timber?1590:930,181,.28*p,.81,0,.064);
  if(!real)sound("triangle",f,f*.568,.149*p,1.14,0,.137);
  if(!real)sound("sine",f*1.025,f*.598,.137*p,.919,.026,.103);
  for(let j=0;j<(real?1:4);j++)sound("noise",1700+roll()*3550,517,.205*p,.135,.031+roll()*.49);
 }else if(k===18){
  sound("lowpass",m===37?420:920,83,.207*p,.203);
  sound("noise",m===8||m===9?1910:3660,710,.071*p,.135,.019);
 }else if(k===14){
  sound("noise",6950,2206,.31,.54);
  for(let j=0;j<5;j++){
   const h=3000+roll()*4800;sound("sine",h,h*(.951+roll()*.04),.056,.26+roll()*.35,roll()*.164);
  }
 }else if(k===36||k===20&&m===0){
  // Fast crack off the steel tube, then lower pressure at the
  // shoulder. The motor climbs under its own envelope and peels away.
  const pitch=.954+.092*roll();
  sound("noise",6350,1850,.86,.053,0,.001);
  sound("lowpass",3980,141,1.92,.332,.003,.0015);
  sound("sine",167*pitch,42,.781,.356,.003,.005);
  sound("sine",69,33,.382,.47,.024,.019);
  sound("triangle",871*pitch,137,.19,.158,0,.003);
  turbine(ac,bus,buffer,delay,pan,g,pitch);
  sound("lowpass",1650,320,.39,.52,.088,.008);
  sound("noise",1770,381,.193,.44,.159,.046);
  // Low reflection off the opposite side of the street.
  sound("lowpass",853,99,.315,.339,.112,.008);
  sound("noise",2801,1160,.115,.375,.171,.013);
 }else if(k===20){
  if(m===6||m===8){
   sound("lowpass",4500,160,.94,.62);sound("sine",172,43,.48,.42);
   sound("noise",1100,270,.26,.52,.047);sound("noise",3900,2100,.18,.095,.26);
   sound("triangle",400,92,.103,.25,.28);
  }else if(m===1){
   sound("triangle",1745,197,.093,.18);sound("noise",5300,1090,.16,.13);sound("sine",188,67,.28,.12);
  }else if(m===2){
   const fresh=now-lastTorch>.22;lastTorch=now;
   if(fresh){
    sound("noise",7800,2600,.28,.045,0,.001);
    sound("lowpass",3100,175,1.18,.46,.004,.006);
    sound("sine",132,41,.52,.34,.005,.006);
   }
   sound("lowpass",1280+roll()*340,260+roll()*90,.92,.38,0,.014);
   sound("noise",2850+roll()*750,620+roll()*210,.44,.34,.008,.016);
   sound("noise",6200+roll()*1100,1950,.18,.22,.004,.01);
   sound("sine",86+roll()*18,46,.34,.28,.006,.015);
  }
  else if(m===3){sound("sine",533,47,.27,1.56);sound("triangle",201,47,.12,1.8);sound("noise",1800,240,.27,.68);}
  else{sound("triangle",432,178,.124,.13);sound("noise",3000,920,.16,.12);}
 }else if(k===21){
  sound("noise",4430+roll()*1350,240,.71,.148);
  sound("lowpass",1430,86,1.46,.417,.009,.002);
  sound("lowpass",405,81,.72,.83,.12,.03);
 }else if(k===1&&e.nova&&p<3){
  sound("sine",320,61,.72,.32);
  sound("triangle",1530,188,.23,.18);
  sound("lowpass",2600,127,.95,.42,.012);
 }else if(k===1&&e.nova){
  sound("sine",228,31,.97,.77);
  sound("triangle",1180,128,.29,.36);
  sound("lowpass",3400,85,1.87,1.22,.012);
  sound("sine",734,371,.154,.58,.08);
  sound("sine",1100,552,.092,.49,.106);
 }else if(k===1||k===10){
  sound("lowpass",6500,138,2.34,1.38);sound("sine",117,28,.88,1.61);sound("triangle",64,32,.43,1.19,.046);
  sound("lowpass",690,77,2.23,2.68,.067,.045);sound("noise",2010,121,.52,1.68,.11);
  for(let j=0;j<3;j++)voice("lowpass",1740,137,.62*g/(j+1),1.47,delay+.21+j*.153,-pan*.72,.024);
 }else if(k===17){
  if(now-lastSlab<.071)return;lastSlab=now;
  const f=74+roll()*29,low=.66*p;
  sound("sine",f,29,low,.91,.013,.018);
  sound("lowpass",1110,79,1.1*p,1.37,0,.012);
  sound("noise",3200,629,.381*p,.68,.082,.02);
  sound("noise",243,83,.91*p,2.25,.13,.12);
  if(!real)for(let j=0;j<4;j++)voice("lowpass",750,147,g*.69*p/(1+j*.69),1.86,delay+.109+j*.105,(j%2?-.71:.71),.031);
 }else if(k===3||k===4){
  if(now-lastCrash<.056)return;lastCrash=now;
  const f=72+roll()*99;const v=Math.min(1,p*.78);
  sound("lowpass",1100,107,v,.63);if(!real)sound("triangle",f*1.35,f*.49,v*.22,.46);
  const steel=m===11||m===29||m===30||m===54||m===55;
  const wood=m===8||m===9||m===15||m===40||m===41;
  sound("noise",steel?4980:wood?1280:m===26?4400:2400,steel?1492:520,v*.25,.42,.025);
  if(steel){
   const ring=398+roll()*520;
   sound("sine",ring,ring*.992,.117*v,.87);
   sound("sine",ring*2.46,ring*2.38,.071*v,.63,.018);
  }else if(wood){
   sound("noise",1710,132,v*.39,.116,.011);
   if(!real)sound("triangle",321,141,v*.162,.229,.048);
  }
  if(k===4){sound("noise",330,138,.76,1.6,.09,.16);sound("triangle",94,62,.17,1.45,.1,.15);}
 }else if(k===5&&now-lastSplash>.227){
  lastSplash=now;sound("noise",2660,790,.27*Math.min(1,p),1.18,.01,.04);sound("lowpass",1130,370,.206*Math.min(1,p),1.6,.1);
 }else if(k===6&&now-lastAsh>.14){
  lastAsh=now;sound("noise",5800+roll()*1400,1500,.14,.082);sound("lowpass",780,170,.31,.68);
 }else if(k===8){sound("sine",1640,1640,.2,.13);sound("sine",1230,1230,.12,.1,.12);}
 else if(k===11){sound("noise",213,3100,1.74,1.81,0,.68);sound("sine",235,53,.31,1.4,0,.48);}
}

let thunder=null,lastTick=-1;
// A front travelling through open streets arrives after the flash.
// The first report and the much slower wash between buildings arrive
// at different times and from slightly different directions.
// A thunderclap is an extended source. The bends in the channel and
// the roofs on either side of it arrive after the lowest branch. Keep
// that rolling tail above the hiss for the entire trip down the block.
function rollThrough(delay,pan,level,hz,coda){
 const t=ac.currentTime+delay;
 const src=ac.createBufferSource();src.buffer=buffer;src.loop=true;
 src.playbackRate.value=.59+.29*roll();
 const path=way(ac,bus,true),v=path.level;path.filter.type="lowpass";path.filter.Q.value=.81;
 path.hz.setValueAtTime(hz,t);path.hz.exponentialRampToValueAtTime(87,t+coda);
 v.setValueAtTime(.00001,t);
 v.linearRampToValueAtTime(level,t+.043);
 for(let j=1;j<12;j++){
  const a=j/12;
  v.linearRampToValueAtTime(level*(1.-a)*(1.-a)*(.237+.886*roll()),t+coda*a);
 }
 v.linearRampToValueAtTime(0,t+coda);
 path.pan.value=pan;path.play(src);
 src.start(t,2.68*roll());src.stop(t+coda+.04);
}
function skySound(event,exposed){
 const delay=event.distance/343,pan=Math.max(-.85,Math.min(.85,event.pan));
 const level=(.71+.29*exposed)*Math.min(1,266/event.distance);
 rollThrough(delay+.027,pan,1.546*level,523,2.37);
 rollThrough(delay+.371,.63,1.218*level,392,2.86);
 rollThrough(delay+.763,-.57,1.37*level,286,3.19);
 voice("noise",1592,222,.712*level,.439,delay,pan,.002);
 voice("lowpass",2184,114,.742*level,.641,delay+.06,pan*.64,.005);
 for(let i=0;i<6;i++){
  const landing=delay+[0,.046,.171,.427,.746,1.109][i];
  const sign=i%2?1:-1;
  const side=i<2?pan:Math.max(-.94,Math.min(.94,pan*.54+sign*(.28+.061*i)));
  voice("lowpass",i?266-i*19:427,31,(i===0?2.54:2.83/(1+i*.51))*level,2.86+i*.43,landing,side,i?.067*i:.013);
  voice("noise",i?92+38/i:842,53,.301*level/(1+i*.32),i?2.41:1.51,landing,side,i?.069:.004);
  if(i<3)voice("sine",79-i*11,24,.176*level,1.71+.74*i,landing,side,.02+i*.073);
 }
}
let rayTone=null;
function rayHum(s,t){
 const active=s?.tool===0&&s.rayUntil>time.now&&!s.armory&&!s.playing&&!s.loading&&s.sound!==false&&s.sound!==0;
 if(!active&&!rayTone)return;
 if(active&&!rayTone){
  const gain=ac.createGain();gain.gain.value=0;gain.connect(bus);
  const core=ac.createOscillator(),overtone=ac.createOscillator();
  core.type="triangle";overtone.type="sine";
  core.connect(gain);overtone.connect(gain);
  core.start();overtone.start();rayTone={gain,core,overtone};
 }
 const {gain,core,overtone}=rayTone;
 if(!active){
  gain.gain.setTargetAtTime(0,t,.019);
  core.stop(t+.11);overtone.stop(t+.11);rayTone=null;return;
 }
 const power=s.rayLock?.power||0;
 const pitch=97+225*power*power;
 core.frequency.setTargetAtTime(pitch,t,.028);
 overtone.frequency.setTargetAtTime(pitch*2.014+3,t,.032);
 gain.gain.setTargetAtTime(.041+.026*power,t,.022);
}
export function ambience(night,street=null){
 // Prime the audio device while the district is being assembled. A
 // suspended device is resumed by the first sound on a user gesture.
 if(!mixed())return;
 const t=ac.currentTime;
 if(wind?.next().done)wind=null;
 primeMovement(street,ac,bus);
 zombies()?.survivalScore(street,ac,bus,buffer);
 rayHum(street,t);
 seaAudio(ac,bus,buffer,lens,street,voice);
 falls(.96*noiseBed(night,street,buffer,bus),t,.194);
 const wet=street?.rainRate||0,exposed=street?.exposed??1;
 const outside=weatherSound.update(street,lens,wet),local=outside!==undefined;
 const open=local?Math.min(outside,exposed):exposed;
 rain((!local&&night?.022:0)+wet*(.0085+.028*(local?1:open))*(.81+.149*Math.sin(.966*t)),t,.237);
 if(street?.thunder&&street.thunder!==thunder){
  thunder=street.thunder;
  if(wet>.3&&(!local||outside))skySound(thunder,open);
 }
 if(wet>.08&&t>lastTick&&(!local||outside)){
  lastTick=t+.047+roll()*.138;
  const pan=(roll()-.5)*1.92;
  const nearness=roll()**3;
  voice("noise",2700+roll()*4461,1091,(.073+.262*nearness)*wet*(.27+.73*open),.079+roll()*.148,0,pan);
  if(nearness>.43&&open>.5){
   // Blunt, hollow drops from the canopy, with a much shorter
   // secondary tap when a bead breaks up on the kerb.
   voice("noise",1408+roll()*1037,546,.194*nearness*wet,.14,.017,pan*.91,.002);
   voice("sine",527+roll()*556,1898,.025*nearness*wet,.062,.021,pan,.001);
  }
  voice("lowpass",751+roll()*326,185,.192*wet*(local?outside:1)*(.76+.21*Math.sin(t*1.22)),.93,.016,pan*.67,.104);
 }
}

// A single noise source feeds a resonant throat and a fluttering
// low jet. Air speed and distance affect pitch and amplitude separately.
function turbine(context,output,samples,delay,pan,level,pitch){
 const t=context.currentTime+delay+.017;
 const src=context.createBufferSource();src.buffer=samples;
 src.playbackRate.value=.863*pitch;
 const stereo=context.createStereoPanner();
 stereo.pan.setValueAtTime(pan,t);stereo.pan.linearRampToValueAtTime(pan*.34,t+.5);
 stereo.connect(output);
 for(let i=0;i<2;i++){
  const filter=context.createBiquadFilter(),env=context.createGain();
  filter.type=i?"lowpass":"bandpass";filter.Q.value=i?.806:1.12;
  const freq=filter.frequency,gain=env.gain;
  freq.setValueAtTime(i?408:328*pitch,t);
  freq.exponentialRampToValueAtTime(i?229:2153*pitch,t+(i?.105:.151));
  freq.exponentialRampToValueAtTime(i?111:743*pitch,t+.56);
  const vol=(i?1.12:.65)*level;
  gain.setValueAtTime(.0001,t);
  gain.linearRampToValueAtTime(vol,t+(i?.013:.046));
  gain.exponentialRampToValueAtTime(vol*.81,t+.136);
  gain.exponentialRampToValueAtTime(vol*.253,t+.297);
  gain.exponentialRampToValueAtTime(vol*.045,t+.626);
  gain.exponentialRampToValueAtTime(.0001,t+1.101);
  const flutter=context.createGain();flutter.gain.value=.96;
  const mod=context.createOscillator(),depth=context.createGain();
  mod.frequency.setValueAtTime(i?38:81,t);
  mod.frequency.exponentialRampToValueAtTime(i?21:62,t+.53);
  depth.gain.value=i?.39:.173;mod.connect(depth);depth.connect(flutter.gain);
  mod.start(t);mod.stop(t+1.11);
  src.connect(filter);filter.connect(env);env.connect(flutter);flutter.connect(stereo);
 }
 src.start(t,roll()*.68);src.stop(t+1.12);
}

// Four rotor passages per revolution. The broad thump comes from the
// blade tip. A narrower, higher note follows it from the tail drive.
let prop=null;
export function rotorSound(h,dt,slow=false){
 if(!ac)return;
 const t=ac.currentTime;
 if(!prop&&h){
  const n=ac.sampleRate*2,loop=ac.createBuffer(1,n,ac.sampleRate);
  const a=loop.getChannelData(0),noise=random(71451);
  let wind=0,air=0;
  for(let i=0;i<n;i++){
   const u=i/n,q=u*51,phase=q%1;
   wind+=(noise()*2-1-wind)*.083;air+=(wind-air)*.041;
   const tip=Math.exp(-phase*7)*Math.min(1,phase*66);
   const slap=Math.sin(6.2831853*(phase*4.179+phase*phase*1.42))*.73+(air*3.2+wind)*1.39;
   const tooth=.81+.17*Math.sin(u*6.2831853*13);
   a[i]=tip*slap*tooth+.63*(wind-air)*(.6+.31*Math.sin(q*6.2831853))+.042*Math.sin(u*6.2831853*887)+.016*Math.sin(u*6.2831853*1470);
  }
  const source=ac.createBufferSource(),gain=ac.createGain(),stereo=ac.createStereoPanner();
  const low=ac.createBiquadFilter();low.type="lowpass";low.frequency.value=1807;
  gain.gain.value=0;source.buffer=loop;source.loop=true;
  source.connect(low);low.connect(gain);gain.connect(stereo);stereo.connect(bus);source.start();
  prop={source,gain,stereo,low,next:0};
 }
 if(!prop||h&&t<prop.next)return;
 prop.next=t+.048;
 if(!h){prop.gain.gain.setTargetAtTime(0,t,.27);return;}
 const x=h.x-lens.at.x,y=h.y-lens.at.y,z=h.z-lens.at.z;
 const d=Math.max(2,Math.sqrt(x*x+y*y+z*z)),yaw=lens.rotation.y;
 const pan=Math.max(-.94,Math.min(.94,(x*Math.cos(yaw)-z*Math.sin(yaw))/d));
 const approach=(x*(h.vx||0)+y*(h.vy||0)+z*(h.vz||0))/d;
 prop.stereo.pan.setTargetAtTime(pan,t,.046);
 const speed=(slow?.56:1)*343/Math.max(230,343+approach);
 prop.source.playbackRate.setTargetAtTime(speed,t,.144);
 prop.low.frequency.setTargetAtTime(661+42000/(13+d),t,.116);
 const level=(h.pilot?.244:h.id?.052:.186)/(1+.0039*d*d);
 prop.gain.gain.setTargetAtTime(level,t,.108);
}

// A shared, seamless four-stroke exhaust cycle. The two exhaust banks
// reach the listener at different levels and with a small timing offset.
let pipes=null,streetNext=0;
const motors=new Map(),shiftAt=[11.8,19.5,29,40,100],ratios=[13.9,8.7,5.94,4.31,3.38];
function exhaust(){
 const n=Math.round(ac.sampleRate*.08),loop=ac.createBuffer(1,n,ac.sampleRate);
 const data=loop.getChannelData(0),bank=[1,.73,1,.76,.72,1,.69,1];
 for(let i=0;i<n;i++){
  const q=i/n*8,j=q|0,p=q-j;
  const a=6.2831853*p;
  const pop=Math.min(1,p*30)*Math.exp(-p*4.8);
  data[i]=bank[j]*(.48*Math.sin(a)+.195*Math.sin(2*a)+.62*pop*Math.sin(a*(5.87-p*1.04)))+
   .19*Math.sin(q*Math.PI)+.123*Math.sin(q*1.57079633);
 }
 return loop;
}
function motor(v,t,d){
 if(!pipes)pipes=exhaust();
 const stereo=ac.createStereoPanner(),intake=ac.createBiquadFilter(),rubber=ac.createBiquadFilter();
 stereo.connect(bus);
 intake.type="lowpass";intake.Q.value=.87;
 rubber.type="bandpass";rubber.Q.value=.93;
 function layer(clip,filter){
  const src=clip?ac.createBufferSource():ac.createOscillator(),out=ac.createGain();
  if(clip){src.buffer=clip;src.loop=true;}else src.type="triangle";
  if(filter){src.connect(filter);filter.connect(out);}else src.connect(out);
  out.gain.value=0;out.connect(stereo);src.start(t);
  return {src,level:out.gain};
 }
 const rev=layer(pipes,intake),tire=layer(buffer,rubber);
 const horn=v.lit?layer(null,null):null;
 const m={rev,tire,horn,stereo,intake,rubber,speed:v.speed,d,gear:0,since:t,at:t,shift:-1,load:0,radial:0};
 while(m.gear<4&&v.speed>shiftAt[m.gear])m.gear++;
 motors.set(v.id,m);return m;
}
function silence(m,t){
 for(const layer of [m.rev,m.tire,m.horn]){
  if(!layer)continue;
  layer.level.setTargetAtTime(0,t,.046);layer.src.stop(t+.32);
 }
}
export function streetSound(road,dt,slow=false){
 if(!ac||ac.state==="suspended")return;
 const cars=road?.vehicles;
 if(!motors.size&&(!cars?.length||cars.length===1&&!cars[0].lit&&!cars[0].owner&&cars[0].speed<.5))return;
 const t=ac.currentTime;
 if(t<streetNext&&cars?.length)return;
 streetNext=t+.036;
 const a=lens.at,yaw=lens.rotation.y,rightX=Math.cos(yaw),rightZ=-Math.sin(yaw);
 if(cars)for(const v of cars){
  if(!v.owner&&!v.lit&&v.speed<.5)continue;
  const x=v.x-a.x,z=v.z-a.z,d=Math.max(2,Math.hypot(x,v.y-a.y,z));
  if(d>91)continue;
  let m=motors.get(v.id);
  if(m&&!!m.horn!==!!v.lit){silence(m,t);motors.delete(v.id);m=null;}
  if(!m){
   if(motors.size>=5)continue;
   m=motor(v,t,d);
  }
  const elapsed=Math.max(.018,t-m.at),speed=v.speed;
  const accel=Math.max(0,Math.min(1,(speed-m.speed)/(elapsed*11)));
  m.load+=(accel-m.load)*Math.min(1,elapsed*6.5);
  // Relative range covers a moving listener and cancels Doppler on
  // the player's own car. Reject camera cuts and smooth packet jitter.
  const radial=(d-m.d)/elapsed;
  m.radial+=((Math.abs(radial)<68?radial:0)-m.radial)*Math.min(1,elapsed*9);
  m.speed=speed;m.d=d;m.at=t;
  const pitch=(slow?.58:1)*343/(343+m.radial),level=1/(1+.0057*d*d);
  m.stereo.pan.setTargetAtTime(.87*(x*rightX+z*rightZ)/d,t,.046);
  if(speed>shiftAt[m.gear]&&m.gear<4){m.gear++;m.shift=t;}
  if(m.gear&&speed<shiftAt[m.gear-1]*.79)m.gear--;
  const sprint=road.run?.id===v.id,fly=sprint&&road.run.burn>=0;
  const load=fly?.077:m.load*(t-m.shift<.133?.24:1);
  if(v.dozer&&v.ram>55&&(!m.ram||t-m.ram>.62)){
   m.ram=t;voice("sine",104,32,.36*level,.49,0,m.stereo.pan.value);
   voice("noise",2240,212,.23*level,.29,.027,m.stereo.pan.value);
  }
  if(v.dozer&&speed>.4&&(!m.pad||t>=m.pad)){
   m.pad=t+.282/(.85+speed);voice("noise",680,179,.091*level,.119,0,m.stereo.pan.value);
  }
  const hz=v.dozer?32+speed*2.62+(v.power?16:0):46+Math.min(191,speed*ratios[m.gear])+21*load;
  m.rev.src.playbackRate.setTargetAtTime(hz*.01*pitch,t,.068);
  m.rev.level.setTargetAtTime(level*(v.dozer?1.91:sprint?(fly?.73:1.6):1)*(.067+Math.min(.072,speed*.005)+load*.112),t,.054);
  m.intake.frequency.setTargetAtTime(356+hz*1.73+load*1124,t,.063);
  const slide=Math.min(1,Math.max(0,(v.slip-.28)*.74)),roll=Math.min(1,speed*.048);
  m.rubber.frequency.setTargetAtTime((621+584*roll+477*slide)*pitch,t,.069);
  m.rubber.Q.setTargetAtTime(.78+slide*7,t,.045);
  m.tire.level.setTargetAtTime(fly?0:level*roll*(.112+.563*slide),t,.052);
  if(m.horn){
   const wave=.5-.5*Math.cos((t-m.since)*2.04*(slow?.58:1)+.26);
   m.horn.src.frequency.setTargetAtTime((693+753*wave)*pitch,t,.039);
   m.horn.level.setTargetAtTime(.051/(1+.0026*d*d),t,.068);
  }
 }
 for(const [id,m] of motors)if(m.at!==t){silence(m,t);motors.delete(id);}
}

// The cable gun, the climber's spool and the vault use the same steel
// and brass parts. Strike each assembly once into a short mono buffer.
// The shared street limiter still has the last word on the mix.
const toolClips=new Map(),toolLoops=new Map(),toolHits=new Set();
const rigDice=random(44809);
const rigClamp=x=>Math.min(1,Math.max(0,x));
function toolClip(name){
 let clip=toolClips.get(name);
 if(clip)return clip;
 const hz=Math.min(32000,ac.sampleRate),tau=2*Math.PI;
 const length={klaxon:.32,sole:.39,wheel:1.44,fan:.81,pylon:.645,gun:.39,iron:.68,wrench:.53,bolt:.32,cut:.29,snap:.68,
  ratchet:.17,air:.31,servo:.24,string:.4,bell:.62,beat:.29,cash:1.36,shut:.93,fabric:.49,ping:.27}[name];
 clip=ac.createBuffer(1,Math.ceil(hz*length),hz);
 const data=clip.getChannelData(0),n=data.length,dice=random(8117+name.charCodeAt(0)*47);
 // A pulse excites several inharmonic bending modes. Only the moving
 // piston and spring change pitch appreciably during the strike.
 function ring(at,f,decay,amp,from=f){
  const drop=Math.exp(-1/(decay*hz)),bend=Math.exp(-5/(decay*hz));
  let a=amp,d=(from-f)*tau/hz,q=0;
  const step=f*tau/hz,start=Math.round(at*hz),end=Math.min(n,start+Math.ceil(6*decay*hz));
  for(let i=start;i<end;i++){
   q+=step+d;d*=bend;
   data[i]+=Math.sin(q)*a*Math.min(1,(i-start)/16);a*=drop;
  }
 }
 // A broad contact between sliding surfaces is much darker than the
 // edge of a pawl hitting the next tooth.
 function scrape(at,decay,amp,edge){
  const start=Math.round(hz*at),end=Math.min(n,start+Math.ceil(6*decay*hz));
  const drop=Math.exp(-1/(decay*hz));
  let a=amp,lo=0,hi=0;
  for(let i=start;i<end;i++){
   hi+=(dice()*2-1-hi)*edge;lo+=(hi-lo)*(.026+.17*edge);
   data[i]+=(hi-lo)*a*Math.min(1,(i-start)/9);a*=drop;
  }
 }
 function tooth(at,g,f){
  scrape(at,.006,1.33*g,.83);
  ring(at,1138*f,.013,.32*g);
  ring(at+.001,2671*f,.009,.19*g);
  ring(at+.003,319*f,.022,.36*g);
 }
 if(name==='klaxon'){
  // A pair of electromagnetic horns. Their reeds don't pick up or
  // let go at the same instant. The housing rings past the current.
  for(const [pitch,pickup,hold,level] of [[401,0,.192,.51],[487,.012,.16,.38]]){
   let phase=0;
   for(let i=Math.round(hz*pickup);i<n;i++){
    const sec=i/hz-pickup,fall=Math.max(0,sec-hold);
    const edge=Math.min(1,Math.max(0,sec*89));
    const envelope=edge*edge*Math.exp(-fall*66);
    const bow=.91+.092*(1-Math.exp(-sec*290))-.048*(1-Math.exp(-fall*83));
    phase+=tau*pitch/hz*bow;
    data[i]+=level*envelope*(Math.sin(phase)+.48*Math.sin(phase*2+.63)+.28*Math.sin(phase*3+.16)+.12*Math.sin(phase*5));
   }
  }
  ring(.172,792,.035,.126);ring(.192,412,.027,.113);
  scrape(.002,.012,.106,.6);scrape(.19,.013,.062,.4);
 }else if(name==='wheel'){
  // The bogies are 7.22 m apart, the two axles in each bogie
  // 1.842 m apart. A loop spans four rail joints. Its pitch
  // follows measured speed and only plays while the axle is rolling.
  let road=0,rumble=0,whine=0;
  for(let i=0;i<n;i++){
   const q=tau*i/n,z=dice()*2-1;
   road+=.173*(z-road);rumble+=.025*(road-rumble);whine+=.33*(z-whine);
   const e=Math.min(1,i/127,(n-1-i)/128);
   const load=.85+.154*Math.sin(q*7+.441*Math.sin(2*q));
   const note=.074*Math.sin(69*q+1.23*Math.sin(7*q))+.047*Math.sin(134*q+.47*Math.sin(3*q));
   const rail=.032*Math.sin(436*q+.27*Math.sin(17*q))+.009*Math.sin(944*q+1.84*Math.sin(2*q));
   data[i]=load*(note+rail+e*(1.437*rumble+.31*road+.102*(whine-road)));
  }
  // Paired steel impacts on welded sections, with the return from
  // the opposite truck quieter and resonating in the frame.
  for(const [t,g]of [[.017,.86],[.149,.56],[.535,.71],[.667,.5],[.879,.5],[1.011,.43]]){
   scrape(t,.008,.737*g,.481);ring(t,83,.079,.423*g,114);
   ring(t+.004,177,.041,.241*g,229);ring(t+.013,413,.034,.169*g);
   ring(t+.003,941,.063,.086*g);scrape(t+.052,.031,.178*g,.28);
  }
 }else if(name==='fan'){
  // Two turbine orders under the flutter of the hot exhaust. Every
  // oscillation closes on itself. Each engine runs at a different RPM.
  let growl=0,low=0,dust=0;
  for(let i=0;i<n;i++){
   const q=tau*i/n,u=Math.sin(q*5)+.27*Math.sin(q*13);
   const raw=dice()*2-1;
   growl+=.114*(raw-growl);low+=.014*(growl-low);dust+=.43*(raw-dust);
   const blend=Math.min(1,Math.min(i,n-i)/138);
   const rub=.042*Math.sin(75*q+.486*u)+.031*Math.sin(109*q+.16*Math.sin(q*7));
   const whine=.021*Math.sin(466*q+u)+.012*Math.sin(919*q+.75*u)+.007*Math.sin(1351*q+1.7*u);
   data[i]=rub+whine+blend*((growl-low)*1.54+.13*dust+low*2.7)*(.85+.09*u+.06*Math.sin(q*19));
  }
 }else if(name==='pylon'){
  // Pyro bolt, rail clank, then the much longer roar as the motor
  // clears the wing. A separate layer travels away with the missile.
  tooth(0,.69,1.18);ring(.008,131,.033,.437,405);
  scrape(.012,.058,.693,.853);scrape(.029,.126,2.11,.163);
  ring(.028,57,.086,.657,241);ring(.036,138,.058,.389,313);
  scrape(.051,.056,.819,.494);scrape(.106,.095,1.187,.222);
  ring(.068,417,.079,.106,1301);tooth(.156,.241,.721);
 }else if(name==='gun'){
  tooth(0,.65,1.07);
  scrape(.006,.032,1.45,.66);scrape(.009,.088,1.34,.15);
  ring(.006,59,.072,.69,212);ring(.008,143,.044,.34,404);
  ring(.012,863,.057,.12,1182);
  // The rear stop, then the brass guide as the dart leaves it.
  tooth(.044,.54,.79);tooth(.061,.24,1.31);
  ring(.048,453,.047,.17,302);scrape(.083,.072,.39,.37);
 }else if(name==='sole'){
  // The heel compresses before the toe. Ring the steel deck, then
  // let a buckle and a little grit rattle just after contact.
  ring(0,104,.082,.843,254);ring(.001,188,.077,.327,310);
  ring(.005,413,.098,.181);ring(.027,721,.081,.087);
  scrape(0,.008,1.24,.61);scrape(.007,.083,.473,.086);
  scrape(.026,.017,1.174,.31);scrape(.06,.058,.13,.8);
  tooth(.076,.21,1.28);tooth(.098,.117,1.12);
 }else if(name==='iron'){
  scrape(0,.012,1.41,.86);scrape(.004,.067,1.36,.18);
  ring(0,75,.086,.62,164);ring(.002,201,.064,.3,293);
  ring(.002,532,.163,.19);ring(.005,1283,.076,.117);
  ring(.007,1897,.043,.074);tooth(.039,.41,.77);
  for(let j=0;j<5;j++)scrape(.076+dice()*.142,.013,.23,.73);
 }else if(name==='wrench'){
  scrape(0,.07,.83,.24);
  ring(.002,108,.104,.41,169);ring(.011,311,.112,.18,513);
  ring(.019,566,.069,.094,315);
  for(let j=0;j<6;j++)tooth(.014+j*.021+dice()*.017,.24-j*.018,.58+dice()*.23);
 }else if(name==='bolt'){
  tooth(0,.92,1.09);tooth(.024,.57,.64);
  ring(.013,125,.061,.53,221);ring(.034,791,.072,.13);
  scrape(.003,.045,.7,.32);
 }else if(name==='ratchet'){
  tooth(0,.83,.79);tooth(.034,.43,1.17);scrape(.011,.022,.65,.28);
 }else if(name==='cut'||name==='snap'){
  const broken=name==='snap';
  scrape(0,.013,1.67,.91);ring(0,broken?83:167,.053,.45,497);
  ring(.003,219,.048,.28,1735);ring(.005,461,.063,.18,2465);
  tooth(.033,.57,.69);scrape(.046,.052,.76,.42);
  if(broken){
   ring(.06,72,.11,.35,112);ring(.049,337,.147,.159,454);
   ring(.053,343,.156,.125,466);scrape(.084,.082,.5,.21);
   tooth(.164,.31,.83);tooth(.197,.17,1.19);
  }
 }else if(name==='fabric'){
  // Fabric takes up the load in stages as the cells fill.
  scrape(0,.123,1.34,.26);ring(.007,59,.081,.41,154);
  for(const a of [.031,.056,.086,.139,.216,.308]){
   const d=Math.exp(-a*5.6);
   scrape(a,.028+.018*d,.56+.57*d,1.1*d);
   ring(a,113+38*d,.034,.47*d,283+61*d);
  }
 }else if(name==='ping'){
  ring(0,1390,.066,.33);ring(.012,2085,.043,.17);ring(.004,691,.061,.224);
 }else if(name==='air'){
  scrape(0,.059,1.37,.39);ring(.003,291,.051,.13,1014);tooth(.035,.44,.97);
 }else if(name==='servo'){
  // Eight teeth on the drum pass the index. A slightly proud tooth
  // and a second, faster reduction stage break up the motor pitch.
  for(let i=0;i<n;i++){
   const u=i/n,q=tau*u,p=(u*16)%1,hit=Math.min(1,p*45)*Math.exp(-8*p);
   const turn=Math.sin(4*q),drift=.16*turn+.038*Math.sin(12*q);
   const gear=.36*Math.sin(16*q+drift)+.185*Math.sin(32*q+1.2*drift)+.087*Math.sin(167*q+2.5*drift);
   data[i]=gear*(.83+.11*turn)+hit*(.4*Math.sin(p*29)+.25*(dice()*2-1))+.062*Math.sin(83*q);
  }
 }else if(name==='string'){
  // Near-coincident strands beat against one another. An integer
  // number of cycles closes both ends of the loop without a click.
  for(let i=0;i<n;i++){
   const q=tau*i/n,w=.083*Math.sin(3*q);
   data[i]=.45*Math.sin(76*q+w)+.26*Math.sin(77*q-w)+.13*Math.sin(153*q)+.071*Math.sin(231*q);
  }
 }else if(name==='bell'){
  for(const at of [0,.186]){
   tooth(at,.15,.85);ring(at,811,.118,.43);ring(at,823,.109,.22);
   ring(at,1439,.098,.27);ring(at,2217,.062,.29);ring(at,3541,.037,.13);
  }
 }else if(name==='beat'){
  ring(0,52,.061,.51,96);ring(.002,105,.039,.23,137);scrape(.007,.021,.31,.16);
  tooth(.081,.068,.67);
 }else if(name==='cash'){
  // The extraction clamp shuts, the locking wheel coasts through its
  // detents, then loose brass falls into the collection tray.
  ring(.009,64,.127,.61,138);scrape(.005,.087,1.44,.123);tooth(0,.64,.67);
  for(let i=0;i<7;i++)tooth(.043+.017*i+.0032*i*i,.46-.036*i,.81+.044*i);
  tooth(.31,.83,.68);ring(.312,142,.117,.42,268);
  for(let i=0;i<11;i++){
   const start=.34+.019*i+.005*i*i+.013*dice(),f=1690+dice()*950;
   scrape(start,.004,.39,.72);ring(start,f,.034,.062);ring(start,f*1.579,.023,.048);
  }
  ring(.356,659,.19,.132);ring(.359,1321,.152,.088);ring(.502,988,.213,.098);
 }else if(name==='shut'){
  tooth(0,.52,.81);scrape(0,.117,.64,.18);ring(.02,72,.131,.36,211);
  ring(.031,186,.115,.22,395);ring(.075,371,.089,.104,672);
  tooth(.246,.92,.57);scrape(.244,.093,1.51,.18);
  ring(.248,46,.148,.64,107);ring(.251,131,.134,.24,171);ring(.257,288,.124,.12);
 }
 if(name!=='servo'&&name!=='string'){
  const end=Math.max(1,Math.ceil(hz*.012));
  for(let i=0;i<n;i++)data[i]=data[i]*Math.min(1,(n-1-i)/end)/(1+.48*Math.abs(data[i]));
 }
 toolClips.set(name,clip);return clip;
}

// Give every source a finite stop, including the motor. Short leases on
// sustained voices also cover a hidden tab or a world that stops drawing.
function toolPath(key,clip,level,rate,pan,hz,begin,loop){
 const src=ac.createBufferSource(),path=way(ac,bus,true),{filter}=path;
 src.buffer=clip;src.loop=loop;src.playbackRate.value=rate;
 filter.type=key==='wind'?'bandpass':'lowpass';
 path.hz.value=hz;filter.Q.value=key==='wind'?.66:-2;
 path.level.value=level;path.pan.value=pan;
 const v={src,level:path.level,pan:path.pan,hz:path.hz,key,at:begin};
 path.play(src,()=>{
  toolHits.delete(v);
  if(toolLoops.get(key)===v)toolLoops.delete(key);
 });
 src.start(begin);
 return v;
}
function toolFade(v,t){
 v.level.cancelScheduledValues(t);
 v.level.setTargetAtTime(0,t,.009);
 v.src.stop(t+.054);
 toolHits.delete(v);
 if(toolLoops.get(v.key)===v)toolLoops.delete(v.key);
}
function toolSilence(t,group){
 for(const v of toolHits)if(!group||v.key===group)toolFade(v,t);
 if(!group)for(const v of toolLoops.values())toolFade(v,t);
}
function toolSpace(x,y,z){
 const a=lens.at,yaw=lens.rotation.y;
 const dx=x-a.x,dy=y-a.y,dz=z-a.z,d=Math.hypot(dx,dy,dz);
 if(!Number.isFinite(d))return {gain:0,pan:0,delay:0,hz:1200};
 return {gain:1/(1+.048*d+.00036*d*d),delay:d/343,
  pan:.945*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(d,1.3),hz:1320+10400/(1+.082*d)};
}
function toolHit(name,g,rate=1,place=null,delay=0,group='hit'){
 if(place){g*=place.gain;delay+=place.delay;}
 if(g<.006)return;
 const t=ac.currentTime;
 // Network catch-up can hand over several impacts together. Reserve
 // the nearest cues and the player's own trigger above distant chatter.
 if(toolHits.size>=14&&place&&g<.105)return;
 if(toolHits.size>=20)toolFade(toolHits.values().next().value,t);
 const clip=toolClip(name),start=t+delay;
 const v=toolPath(group,clip,g,rate,place?place.pan:.124,place?place.hz:12100,start,false);
 v.src.stop(start+clip.duration/rate+.005);toolHits.add(v);
}
function toolRun(key,sound,level,rate,pan,hz){
 if(level<.0013)return;
 const t=ac.currentTime;
 let v=toolLoops.get(key);
 if(v&&t-v.at>.35){toolFade(v,t);v=null;}
 if(!v){
  const clip=sound?toolClip(sound):buffer;
  v=toolPath(key,clip,0,rate,pan,hz,t,true);
  toolLoops.set(key,v);
 }
 v.at=t;
 v.level.cancelScheduledValues(t);
 v.level.setTargetAtTime(level,t,.041);
 v.level.setTargetAtTime(0,t+.18,.074);
 v.src.playbackRate.setTargetAtTime(rate,t,.063);
 v.pan.setTargetAtTime(pan,t,.047);v.hz.setTargetAtTime(hz,t,.054);
 v.src.stop(t+.59);
}
function cableBed(s,lines,hook,dt){
 const a=lens.at,t=ac.currentTime,slow=s.slow?.62:1;
 let loudest=0,wire=null,at=null,length=0;
 // Listen at the closest point of the line. A cable can pass directly
 // overhead when both ends are on the other side of the street.
 if(lines)for(const q of lines){
  const x=q.bx-q.ax,y=q.by-q.ay,z=q.bz-q.az;
  const len2=x*x+y*y+z*z;
  const u=rigClamp(((a.x-q.ax)*x+(a.y-q.ay)*y+(a.z-q.az)*z)/Math.max(.01,len2));
  const loc=toolSpace(q.ax+x*u,q.ay+y*u,q.az+z*u);
  const strength=((q.reel?.69:0)+rigClamp(q.tension||0))*loc.gain*(q.owner===s.owner?1.46:1);
  if(strength>loudest){loudest=strength;wire=q;at=loc;length=Math.sqrt(len2);}
 }
 if(wire){
  const load=rigClamp(wire.tension||0),inward=wire.reel>0;
  if(wire.reel){
   const speed=(inward?1.29-.76*load:1.44-.28*load)*slow;
   toolRun('winch','servo',at.gain*(inward?.136+.135*load:.094),speed,at.pan,Math.min(at.hz,950+1870*load));
  }
  if(load>.028&&wire.slack<.26){
   const tension=Math.sqrt(load),pitch=.42+1.21*tension*Math.min(1.62,Math.sqrt(13/(length+1)));
   toolRun('wire','string',at.gain*(.013+.054*load)*tension,pitch*slow,at.pan,Math.min(at.hz,1310+1320*load));
  }
 }
 const speed=rigClamp((s.hookSpeed||0)/29),load=rigClamp(hook?.tension||0);
 const target=hook||s.hookState==='vault'||s.hookState==='launch'?speed:0;
 rigEar.wind+=(target-rigEar.wind)*(1-Math.exp(-dt*(target>rigEar.wind?12:4)));
 if(hook){
  const reel=s.hookState==='reel';
  const g=reel?.134+.064*load:.018*load+.044*speed;
  toolRun('climber','servo',g,(reel?1.55+speed*.83-.63*load:.72+speed*1.34)*slow,.18,1460+1850*speed);
 }
 const w=rigEar.wind;
 if(w>.047)toolRun('wind',null,.49*w*w,.48+.65*w,-.13,413+1549*w);
 for(const v of toolLoops.values())if(v.at!==t)toolFade(v,t);
}

// The drop is heard in three places. The pawl releases up on
// the carriage, the travelling eye sings under load, and the
// first sharp impact rings from inside the struck casting.
function derrickSound(ear,q){
 if(!q||!q.owner){ear.derrick=null;return;}
 const before=ear.derrick;
 ear.derrick={age:q.age,owner:q.owner,armed:q.flight>=0,hit:q.hit>=0,part:q.cut>=0,gantry:q.gantry};
 const fresh=before&&before.owner===q.owner&&before.age<=q.age;
 if(q.flight<0)return;
 const loc=toolSpace(q.x,q.y,q.z);
 if(q.flight<9&&fresh&&!before.armed){
  toolHit('bolt',.67,.63,loc);toolHit('snap',.43,.79,loc,.061);
  toolHit('iron',.59,.83,toolSpace(53.11,10.24,-99.275),.113);
  toolHit('ratchet',.32,.71,loc,.232);
 }
 if(q.line){
  const load=rigClamp(q.load/510000),v=rigClamp(q.speed/10);
  if(load>.04){
   const pull=Math.sqrt(load);
   toolRun('haul','string',(.043+.147*load)*loc.gain,.28+.68*pull,.8*loc.pan,810+2420*load);
  }
  const gain=rigClamp(Math.abs(q.winch||0)+Math.abs(q.dolly||0)*.34);
  if(gain>.015)toolRun('capstan','servo',.24*gain*loc.gain,.82-.23*load,.23,1240+510*load);
  if(v>.12)toolRun('wake',null,.61*v*v*loc.gain,.52+v*.56,loc.pan,282+1080*v);
 }
 if(!fresh)return;
 if(!before.hit&&q.hit>=0&&q.hit<10){
  toolHit('iron',.85,.58,loc);
  toolHit('beat',.93,.75,loc,.012);
  toolHit('iron',.28,.71,{...loc,pan:-.71*loc.pan,hz:1247},.106);
 }
 if(!before.part&&q.cut>=0&&q.cut<10)toolHit('snap',.57,.72,loc,.018);
 if(!q.gantry&&before.gantry){
  const top=toolSpace(45.92,29.87,-99.27);
  toolHit('snap',1.05,.53,top);toolHit('iron',1.21,.64,top,.14);
  toolHit('snap',.91,.64,top,.283);
 }
}
const rigEar={live:false,seq:0,wind:0,next:0,last:0,beat:0,bell:0,count:0,miss:-1};
function rigContact(e,s){
 const loc=toolSpace(e.x,e.y,e.z),mine=e.owner===s.owner;
 const p=.968+rigDice()*.064;
 if(e.kind==='pin'||e.kind==='link'){
  toolHit('iron',e.kind==='link'?.61:.51,p,loc,.013);
  if(e.kind==='link')toolHit('bolt',.35,p*.83,loc,.076);
  // A quieter strike returns from the opposite wall.
  if(loc.gain>.39)toolHit('iron',.096,p*.82,{...loc,pan:-.67*loc.pan,hz:1810},.109);
 }else if(e.kind==='snap'){
  toolHit('snap',.68,p,loc);
  if(mine)toolHit('bolt',.26,.78,null,.083);
 }else if(e.kind==='drop'){
  toolHit('bolt',.62,.72,mine?null:loc,.012);
  toolHit('snap',.31,.82,loc,.068);
  if(mine)toolHit('air',.28,.78,null,.091);
 }else if(e.kind==='dock'){
  toolHit('bolt',.5,.76,loc);toolHit('ratchet',.28,1.3,loc,.11);
 }else if(e.kind==='wrench'){
  toolHit('wrench',.38,p,loc);
 }else if(e.kind==='miss'){
  if(!mine||ac.currentTime-rigEar.miss>.1)toolHit('air',mine?.24:.18,1.19*p,mine?null:loc,.048);
  if(mine)rigEar.miss=ac.currentTime;
 }else if(e.kind==='cut'){
  toolHit('cut',.35,.92*p,loc,.026);
 }else if(e.kind==='hold'||e.kind==='reel'||e.kind==='pay'){
  toolHit(e.kind==='hold'?'bolt':'ratchet',mine?.24:.174,e.kind==='pay'?1.42:e.kind==='hold'?.87:1.05,mine?null:loc);
 }
}
function rigJob(s,job,t){
 const ear=rigEar,phase=job?.phase,serial=job?.serial;
 const same=job&&serial===ear.serial;
 const changed=same&&ear.phase&&phase!==ear.phase;
 const fleeing=phase==='escape'||phase==='loading';
 const carrying=ear.phase==='escape'||ear.phase==='loading';
 if(!same||!fleeing&&carrying){
  toolSilence(t,'alarm');ear.bell=ear.beat=t;ear.count=0;
  if(job&&!same)toolSilence(t,'prize');
 }
 if(changed){
  if(phase==='won'||phase==='lost'){
   toolHit(phase==='won'?'cash':'shut',.53,1,null,0,'prize');
  }else if(!carrying&&fleeing){
   toolHit('wrench',.53,.69,toolSpace(job.x,job.y,job.z),0,'alarm');
   ear.bell=t+.061;ear.beat=t;ear.count=0;
  }else if(phase==='loading')toolHit('bolt',.26,.75,null,0,'alarm');
 }
 ear.phase=phase;ear.serial=serial;
 if(!fleeing)return;
 const urgency=rigClamp((job.speed||0)/26+.42*(job.progress||0));
 if(t>=ear.bell&&job.alarm!==false){
  toolHit('bell',.157,.975+urgency*.086,toolSpace(job.x,job.y,job.z),0,'alarm');
  ear.bell=t+1.53-.36*urgency;
 }
 if(t>=ear.beat&&s.heistPulse!==false){
  const step=ear.count++%4;
  toolHit('beat',step===0?.12:step===2?.086:.063,step===2?1.12:1,null,0,'alarm');
  if(step===3)toolHit('ratchet',.038,1.44,null,.128,'alarm');
  ear.beat=t+60/(97+urgency*23);
 }
}
// Call once per display. Sequence cursors belong to this visit, not to
// a particular object identity in the latest copy of the world packet.
// A bell in the firing box, a pair of detuned horns and the clack
// of the relay. Actual charges are heard later from their own streets.
let circuitKey=0,circuitBeat=-1;
function firingCircuit(s){
 const q=s.status?.block;
 if(!q){circuitKey=0;circuitBeat=-1;return;}
 if(q.seed!==circuitKey){circuitKey=q.seed;circuitBeat=-1;}
 const tick=q.tick,beat=tick< -123?0:tick< -63?1:tick< -8?2:3;
 if(beat<=circuitBeat)return;
 circuitBeat=beat;
 if(s.playing||s.loading||s.syncing||tick>5||s.sound===0||s.sound===false)return;
 if(!mixed())return;
 if(beat<3){
  const len=beat===2?.733:.57;
  voice('noise',2117,766,.146,.128,.0,.2,.0018);
  voice('triangle',241,254,.113,len,.014,-.21,.091);
  voice('triangle',308,315,.113,len,.026,.18,.096);
  voice('sine',506,510,.051,len+.13,.092,-.39,.068);
  voice('sine',783,775,.025,len+.32,.149,.43,.072);
  voice('noise',1162,621,.079,len+.36,.042,0,.125);
 }else{
  voice('noise',4248,628,.32,.19,0,.24,.0013);
  voice('lowpass',902,102,.493,.22,.024,.16,.005);
  voice('triangle',217,39,.096,.29,.03,.12,.004);
 }
}
// Guide channel. Use three continuously pitched voices for the closest
// jet, with the turbine on axis and the slipstream drifting into a bank.
// In a shared street an approaching round rises and falls in pitch.
let duct=null;
function airMotor(s){
 const live=!s.playing&&!s.syncing&&!s.loading&&s.sound!==0&&s.sound!==false;
 let pick=null,g=0,pan=0,approach=0;
 if(live&&s.status?.guided){
  const eye=lens.at,turn=lens.eye.look.turn,x=Math.cos(turn),z=-Math.sin(turn);
  for(const d of s.status.guided){
   if(d.end)continue;
   const fly=s.dash?.id===d.id,rx=d.x-eye.x,ry=d.y-eye.y,rz=d.z-eye.z;
   const r=Math.max(.25,Math.hypot(rx,ry,rz));
   const level=fly?.603:Math.min(.96,13/(r+8.5))*Math.max(0,1-r/112);
   if(level<=g)continue;
   pick=d;g=level;
   pan=fly?-d.bank*.34:Math.min(.97,Math.max(-.97,(x*rx+z*rz)/r));
   approach=fly?0:-(rx*d.dx+ry*d.dy+rz*d.dz)*d.speed/(r*327);
  }
 }
 if(!pick&&!duct)return;
 if(!ac){
  if(!pick||!start())return;
 }
 const t=ac.currentTime;
 if(!duct){
  const out=ac.createStereoPanner();out.connect(bus);
  const layers=[];
  for(let k=0;k<3;k++){
   const src=ac.createBufferSource(),f=ac.createBiquadFilter(),gain=ac.createGain();
   gain.gain.value=0;f.type=k===0?'lowpass':'bandpass';f.Q.value=[.93,.81,3.58][k];
   src.buffer=buffer;src.loop=true;src.playbackRate.value=[.71,1.16,.907][k];
   src.connect(f);f.connect(gain);gain.connect(out);src.start(t,k*.882);
   layers.push({level:gain.gain,hz:f.frequency,src});
  }
  // The low cavity tone and a much narrower whistle sit just inside
  // the moving noise bands. Start them once. Cut their gain immediately
  // on impact so no tone can survive the destruction of its source.
  for(let k=0;k<2;k++){
   const src=ac.createOscillator(),gain=ac.createGain();
   src.type=k?'sine':'triangle';src.frequency.value=k?588:103;gain.gain.value=0;
   src.connect(gain);gain.connect(out);src.start(t);
   layers.push({level:gain.gain,hz:src.frequency,src});
  }
  duct={out,layers,id:0,tap:-1,boost:false};
 }
 if(!pick){
  if(duct.id){
   for(const v of duct.layers)v.level.setTargetAtTime(0,t,.021);
   duct.id=0;
  }
  return;
 }
 const d=pick;
 if(d.id!==duct.id){
  duct.id=d.id;duct.tap=d.cuts;duct.boost=false;
  if(d.age<22){
   turbine(ac,bus,buffer,0,pan,g*.87,.935);
   voice('noise',3720,459,.32*g,.18,0,pan);
   voice('sine',97,44,.34*g,.291,.008,pan);
   voice('lowpass',345,119,.64*g,.48,.041,pan);
   voice('triangle',385,597,.026*g,.365,.18,pan,.043);
  }
 }
 if(duct.tap!==d.cuts){
  duct.tap=d.cuts;
  voice('noise',d.depth?1640:5423,138,.8*g,.139,.001,pan);
  voice('lowpass',514,86,.62*g,.236,.009,pan);
 }
 if(d.alt&&!duct.boost){
  voice('noise',290,2474,.49*g,.337,0,pan,.026);
  voice('sine',139,51,.253*g,.275,.003,pan);
 }
 duct.boost=d.alt;
 duct.out.pan.setTargetAtTime(pan,t,.063);
 const r=Math.max(.3,d.speed/19.6),q=d.gas;
 const flutter=1+.036*Math.cos(d.age*.517)+.022*Math.sin(d.age*1.731);
 const rpm=(.82+.127*r+.232*q)*(1+approach)*flutter;
 const w=g*(d.brake?.53:1)*(.95+.47*q);
 for(let k=0;k<3;k++){
  const v=duct.layers[k];
  const nose=s.guiding?.nose;
  const pass=k===0?219:k===1?(nose?1187:671):2781;
  v.hz.setTargetAtTime(pass*rpm,t,k===0?.083:.048);
  const timbre=nose?[.579,.468,.279]:[1.31,.572,.171];
  v.level.setTargetAtTime(timbre[k]*w*flutter,t,.039);
 }
 const inlet=s.guiding?.nose;
 const thrust=Math.max(0.,Math.min(1,d.age/29));
 const rotor=(.593+.397*thrust+.228*(r-1)+q*.247)*(1+approach);
 const head=rotor*(1+.014*Math.sin(d.age*.193)+.009*Math.sin(d.age*.473));
 const vibration=1+.14*Math.sin(d.age*1.349)+.279*Math.sin(d.age*.717);
 duct.layers[3].hz.setTargetAtTime(114.3*head,t,.072);
 duct.layers[4].hz.setTargetAtTime(524.8*head+41.7*Math.abs(d.bank),t,.048);
 duct.layers[3].level.setTargetAtTime(w*(inlet?.057:.135)*vibration,t,.029);
 duct.layers[4].level.setTargetAtTime(w*(inlet?.052:.036)*vibration,t,.037);
}
function flySound(q){
 if(!q||q.stage==='ready')return;
 if(q.launched){
  q.launched=false;
  toolHit('beat',.36,.88);toolHit('air',.65,.51,null,.046);
  toolHit('fabric',.24,1.17,null,.102);
 }
 if(q.warn){toolHit('ping',.49,1.19);q.warn=false;}
 if(q.snap){
  q.snap=false;
  toolHit('fabric',.55+.21*rigClamp(q.v/28),.87);
  toolHit('beat',.295,.69,null,.093);
 }
 if(q.through){
  q.through=false;
  if(q.gap!=='over'){
   toolHit('air',.56,.57);toolHit('beat',.34,1.31,null,.064);
   if(q.train)toolHit('iron',.245,.681,null,.092);
  }
 }
 if(q.done){
  if(!q.silent){
   q.silent=true;
   if(q.stage==='clear'){
    toolHit('cash',.48,1.01);
    toolHit('fabric',.32,.75,null,.21);
   }else{
    toolHit('shut',.54,.963);
    if(q.hit)toolHit('fabric',.56,1.16);
   }
  }
  return;
 }
 // The rushing sound widens with speed. The suit rustles under
 // load and sliding under the bridge gives a brief pressure pulse.
 const v=rigClamp((q.v-4)/25),load=rigClamp((q.load-.85)*.337);
 const under=q.y<8?rigClamp(1-Math.abs(q.z+29.125)/8):0;
 const flap=1+.12*Math.sin(q.air*73)*load+.075*Math.sin(q.air*23);
 const bank=rigClamp(.5+q.bank*.6)-.5;
 toolRun('jetWind',null,(.027+.39*v*v+.24*under)*flap,.527+.66*v,bank,.84*(338+1834*v+867*load));
 toolRun('suitWind',null,(.19+.094*load)*v*v*flap,1.71-.35*v,-.24-.61*bank,398+469*v+1380*q.span);
}
let lastFlight=null;
function flyby(s){
 const list=s.status?.sorties;
 if(!list){lastFlight=null;return;}
 const eye=lens.at;
 let heard=null;
 for(const q of list){
  if(q.age>365)continue;
  const t=flightTime(s,q),p=hull(q.route,t);
  const dx=eye.x-p.x,dy=eye.y-p.y,dz=eye.z-p.z;
  const d=Math.max(1,Math.hypot(dx,dy,dz));
  const approach=(p.dx*dx+p.dy*dy+p.dz*dz)/d;
  const onboard=s.airshow?.id===q.id&&!s.airshow.ground&&t<177;
  const toward=onboard?0:approach;
  const gain=onboard?.976:Math.min(.94,33/(d+14))*(1-.56*toward)*rigClamp((326-d)/142);
  if(!heard||gain>heard.gain)heard={q,t,p,gain,toward,onboard};
 }
 if(!heard){lastFlight=null;return;}
 const {q,t,p,gain,toward,onboard}=heard,part=toolSpace(p.x,p.y,p.z);
 const close=s.airshow?.id===q.id,hot=throttle(t),pitch=(.79+.33*hot)/(1.-.152*toward);
 const pan=part.pan*(onboard?.58:1);
 const swirl=onboard?1.1:1;
 toolRun('fanLeft','fan',gain*(.502+.193*hot),pitch*.991,pan-.234,3261*swirl);
 toolRun('fanRight','fan',gain*(.502+.193*hot),pitch*1.019,pan+.234,3626*swirl);
 toolRun('fanBass',null,gain*(.877+.433*hot),.482+.171*hot,pan,312+145*hot);
 toolRun('fanAir',null,gain*(.267+.261*hot),1.177+.148*hot,pan,1181+1809*hot);
 if(close&&!s.airshow.ground&&t>=177&&t<222){
  toolRun('dartChase',null,.651,.81+.37*rigClamp((t-175)/56),-.375,1940+(t-177)*49);
  toolRun('dartHot','fan',.574,1.347,-.223,3134);
 }
 if(lastFlight?.id!==q.id){
  lastFlight={id:q.id,last:q.released,hit:q.fired,clear:false};
  if(close&&t<24){toolHit('bolt',.34,1.26);toolHit('beat',.59,.82,null,.059);}
 }
 if(q.released>lastFlight.last){
  const d=q.flight[q.released-1];
  if(d.age<=8){
   const at=toolSpace(d.x,d.y,d.z);
   if(onboard){at.gain=1;at.delay=.006;at.pan=d.i%2?.481:-.47;at.hz=9721;}
   toolHit('pylon',.816,1.051-.026*d.i,at);
   toolHit('air',.477,.762+.033*d.i,at,.039);
  }
  lastFlight.last=q.released;
 }
 if(!lastFlight.clear&&q.hits+q.failed===6){
  lastFlight.clear=true;
  if(close&&q.armed)toolHit('ping',.147,1.47);
 }
 if(q.fired&&!lastFlight.hit){
  if(close){toolHit('bolt',.52,.98);toolHit('shut',.433,1.182,null,.025);}
  lastFlight.hit=q.fired;
 }
}
function toolPressure(s,ear){
 const held=s.tool===9&&s.status?.hands?.find(q=>q.owner===s.owner);
 if(!held){
  if(ear.gripped!=null){
   toolHit(s.thrownAt!=null&&Math.abs(time.now-s.thrownAt)<.36?'shut':'ratchet',.542,.812);
   ear.gripped=null;
  }
  return;
 }
 const mass=rigClamp(Math.log2(1+(held.payload||held.kg)/320)*.28),load=rigClamp(held.age/49);
 if(ear.gripped!==held.id||held.age<ear.uptime){
  ear.gripped=held.id;ear.loaded=false;ear.closed=false;ear.rack=1;
  toolHit('iron',.358,.854-.15*mass);
  toolHit('ratchet',.428,1.48,null,.054);
 }
 if(held.cars>ear.rack){
  // As each socket locks, walk the catches from left to right.
  const side=held.cars%2?1:-1;
  const place={gain:1,pan:side*.41,hz:7364,delay:0};
  toolHit('shut',.491,.72+.128*held.cars,place);
  toolHit('wrench',.253,1.24+.087*held.cars,place,.038);
  ear.rack=held.cars;
 }
 ear.uptime=held.age;
 if(held.armed&&!ear.closed){
  toolHit('shut',.48,1.28);toolHit('bolt',.306,1.43,null,.066);
 }
 ear.closed=!!held.armed;
 if(!ear.loaded&&load>=1){
  toolHit('bolt',.351,1.36);toolHit('iron',.174,1.97,null,.029);
  ear.loaded=true;
 }
 const rate=.68+.53*load-.17*mass;
 toolRun('magnetClutch','servo',.172-.103*load,rate,.28,844+791*load);
 toolRun('magnetFlux','string',.041+.036*mass+.024*load,.483+.233*load-.094*mass,.19,834);
 if(held.armed)toolRun('magnetLive','string',.037,1.426+.029*mass,.26,1482);
}
function parkingSound(s,ear,t){
 const list=s.status?.alarms,fit=s.finishes;
 const tones=ear.parking;
 if(tones)for(const [slot,old] of tones){
  if(list&&(list[0]===slot&&list[1]===old.at||list[2]===slot&&list[3]===old.at))continue;
  toolSilence(t,'parked'+slot);tones.delete(slot);
 }
 if(!list?.length||!fit)return;
 const tick=time.now*60;
 for(let i=0;i<list.length;i+=2){
  const slot=list[i],at=list[i+1],j=slot*16;
  const beat=hornBeat(slot,at,tick);
  if(beat<0||j+3>=fit.length)continue;
  const book=ear.parking||(ear.parking=new Map());
  const last=book.get(slot);
  if(last&&last.at===at&&last.beat>=beat)continue;
  book.set(slot,{at,beat});
  const where=toolSpace(fit[j]+1.71*fit[j+2],.62,fit[j+1]+1.71*fit[j+3]);
  const pitch=(.941+.019*(slot*7%8))*(s.slow?.65:1);
  toolHit('klaxon',beat===3?.134:.182,pitch,where,0,'parked'+slot);
 }
}
let fieldNote=null,nextHum=0;
function fieldSound(s,ready){
 const q=s.fieldPulse;
 if(!ready)return;
 if(q&&q!==fieldNote){
  fieldNote=q;
  if(!mixed())return;
  const kind=q.kind;
  if(kind==='cross'){
   voice("noise",223,2700,.19,.39,0,-.45,.04);
   voice("noise",2480,117,.24,.48,.053,.5,.023);
   voice("sine",141,38,.25,.51,.01);
  }else if(kind==='coral'||kind==='cyan'){
   const pitch=kind==='coral'?1.34:1,pan=kind==='coral'?.21:-.21;
   voice("sine",493*pitch,97*pitch,.197,.192,0,pan);
   voice("noise",3710,640,.12,.197,0,pan);
   voice("sine",174*pitch,699*pitch,.107,.353,.046,-pan,.016);
   voice("sine",526*pitch,519*pitch,.049,.43,.093,pan);
  }else if(kind==='throw'||kind==='push'){
   voice("sine",169,32,.46,.382,0);voice("lowpass",1830,90,.31,.41,.006);
   voice("noise",4390,390,.22,.162,0,.14);voice("sine",84,39,.164,.33,.07);
  }else{
   const up=kind==='grab';
   voice("sine",up?97:428,up?436:75,.134,.241,0);
   voice("noise",up?480:2340,up?3820:304,.11,.24,.007,-.18);
  }
 }
 if(ac&&s.tool===12&&s.tractor&&ac.currentTime>nextHum){
  nextHum=ac.currentTime+.12;
  voice("sine",94,98,.052,.43,0,0,.095);voice("sine",191,193,.017,.46,.014,.1,.096);
 }
}
// The city supplies the horn, impact, falling masonry and hook motor.
// A few pitches over that soundscape call the timing window and answer
// each planted pack. Keep the final fall completely clear.
function firstSound(q){
 if(q.heard===q.beat)return;
 q.heard=q.beat;
 if(q.cue==='release'){
  voice('sine',136,47,.21,.38,0,0,.009);
  voice('triangle',740,1109,.049,.20,0,.05);
  voice('sine',1480,1479,.053,.42,.048,-.04);
 }else if(q.cue==='crash'&&q.speed){
  // The short pressure wave arrives behind the close metal transient.
  const load=Math.min(1,q.speed/172);
  voice('sine',91,30,.127*load,.72,.055,0,.007);
  voice('lowpass',260,56,.077*load,.85,.115,-.12,.01);
 }else if(q.cue==='link'||q.cue==='wired'){
  const note=q.cue==='link'?493.88:739.99;
  voice('sine',note*1.016,note,.054,.33,.061,-.08);
  if(q.cue==='wired')voice('sine',987,987.7,.035,.48,.15,.09);
 }else if(q.cue==='fire'){
  voice('triangle',146.8,73.4,.065,.81,0,0,.09);
 }else if(q.cue==='done'){
  for(const [n,d] of [[73.42,0],[110,.091],[220,.14],[293.66,.22],[369.99,.31]])
   voice('sine',n*1.005,n,.061,2.13,d,Math.sin(n)*.33,.095);
 }
}
export function rigSound(s,dt){
 firingCircuit(s);airMotor(s);
 const ear=rigEar,rig=s.status?.rig,job=s.status?.job,hook=s.hookLine;
 const events=rig?.events,seq=events?.length?events[events.length-1].seq:0;
 const ready=s.ready!==false&&!s.loading&&!s.syncing&&!s.playing&&s.sound!==0&&s.sound!==false;
 fieldSound(s,ready);
 const cut=ear.game!==s.game||ear.reset!==s.resetTick||ear.flash!==s.flashReset;
 const shot=!cut&&s.rigShot>=0&&s.rigShot!==ear.shot;
 const move=!cut&&(s.hookPulse>0&&s.hookPulse!==ear.pulse||hook&&!ear.hooked);
 ear.game=s.game;ear.reset=s.resetTick;ear.flash=s.flashReset;
 ear.shot=s.rigShot;ear.pulse=s.hookPulse;ear.hooked=!!hook;
 if(ready&&(ac||shot||move||s.runaway||s.oilRun||s.wing?.launched||s.status?.sorties?.length))mixed();
 const t=ac?.currentTime||0;
 const audible=ac&&(!ac.state||ac.state==='running');
 if(!ready||cut||!audible){
  if(cut)ear.parking?.clear();
  ear.derrick=null;ear.gripped=null;
  if(ear.live)toolSilence(t);
  ear.live=!!(ready&&audible);ear.wind=0;ear.seq=seq;ear.next=0;ear.last=t;
  ear.serial=job?.serial;ear.phase=job?.phase;ear.count=0;ear.bell=t+.19;ear.beat=t+.08;
  if(!ready||cut)ear.pending=null;
  else if(ac&&(shot||move)&&ac.state!=='closed'){
   // A browser may still be granting sound when the first trigger
   // arrives. Retain that trigger briefly, never the room history.
   ear.pending={at:time.now,shot,move:!!move};
   ac.resume()?.catch(()=>{});
  }
  return;
 }
 if(s.lesson)firstSound(s.lesson);
 if(!ear.live){ear.seq=seq;ear.live=true;}
 parkingSound(s,ear,t);
 toolPressure(s,ear);
 derrickSound(ear,s.status?.derrick);
 flySound(s.wing);flyby(s);
 if(s.runaway){
  const r=s.runaway;
  const v=rigClamp(r.speed/9);
  // One takeoff and one landing cue per jump even if a small
  // roof detail lifts a shoe for a single tick on the next step.
  if(r.stage==='run'&&!r.lost&&r.takeoff!=null){
   if(r.hopSound!==r.takeoff){
    r.hopSound=r.takeoff;
    toolHit('sole',.31,1.21+.11*rigDice());
    toolHit('fabric',.267,1.04+.19*rigDice(),null,.056);
   }
   if(r.landed>=r.takeoff&&r.bootSound!==r.takeoff){
    r.bootSound=r.takeoff;
    const shift=(r.leaps&1)?.23:-.23;
    const where={gain:1,pan:shift,delay:0,hz:8160};
    toolHit('sole',.937,.901+rigDice()*.092,where);
    toolHit('iron',.349,.61+rigDice()*.072,where,.023);
   }
  }
  if(r.stage==='braking'&&!r.bite){
   r.bite=true;
   toolHit('ratchet',.73,.863,null,.117);
   toolHit('wrench',.567,.94,null,.171);
   toolHit('bolt',.858,.769,null,.246);
  }
  if(v>.05){
   toolRun('stepAir',null,.067*v+.021*s.walkSpeed,1.3+v*.67,.1,1743);
   if(r.stage==='braking'){
    toolRun('skidding','servo',.178*v,1.267+v*.76,-.18,2911);
    toolRun('brakeAir',null,.71*v,1.23+v*.38,.23,953);
   }
  }
 }
 const car=s.status?.rail?.tank;
 if(car){
  const a=toolSpace(car.x,car.y,car.z);
  const v=rigClamp(Math.abs(car.vx)/13.92);
  if(!car.off&&v>.04&&a.gain>.081){
   toolRun('ironWheel','wheel',1.108*v*a.gain,.52+.48*v,a.pan,Math.min(2437,a.hz));
   toolRun('rollingMass',null,1.95*v*a.gain,.463+.33*v,a.pan,126);
  }
  if(car.spray&&car.pressure>.021){
   const g=a.gain*car.pressure;
   toolRun('bleed',null,.112*g,.74+.49*car.pressure,a.pan,Math.min(6431,a.hz));
   toolRun('openValve',null,.151*g,.96+.27*car.pressure,a.pan,1056);
  }
 }
 if(s.racing&&s.racing.done<0){
  const q=s.racing,v=rigClamp(q.speed/31);
  const airborne=q.burn>=0;
  toolRun('jetWind',null,(airborne?.39:.125)*v*v,.64+.52*v,.05,399+1177*v);
  if(airborne&&q.burn<45)toolRun('redMotor',null,.76*(1-q.burn/45),1.36-q.burn*.016,-.16,3321-42*q.burn);
 }
 const pending=ear.pending&&time.now-ear.pending.at<.27?ear.pending:null;
 ear.pending=null;
 if(shot||pending?.shot){
  if(s.rigSign<0)toolHit('ratchet',.29,.73);
  else toolHit('gun',.61,.97+.059*rigDice());
 }
 if(move||pending?.move){
  if(hook){
   toolHit('gun',.37,1.34);
   toolHit('iron',.41,1.31,toolSpace(hook.bx,hook.by,hook.bz),.018);
  }else if(s.hookState==='break')toolHit('snap',.43,1.36);
  else if(s.hookState==='miss')toolHit('air',.3,1.24);
  else if(s.hookState==='vault'||s.hookState==='launch'){
   toolHit('cut',.27,1.21);toolHit('air',.27,.83,null,.027);
  }
 }
 if(seq>ear.seq)for(const e of events)if(e.seq>ear.seq)rigContact(e,s);
 if(events)ear.seq=seq;
 if(job||ear.phase)rigJob(s,job,t);
 if(t<ear.next&&!move)return;
 const step=Math.min(.2,Math.max(.001,t-ear.last||dt));
 ear.next=t+.034;ear.last=t;
 if(!hook&&!rig?.lines?.length&&!toolLoops.size&&ear.wind<.01&&s.hookState!=='launch'&&s.hookState!=='vault')return;
 cableBed(s,rig?.lines,hook,step);
}

// The ship shares the device, limiter and cached noise with every other map.
export function shipBus(){return ac&&{ac,bus,buffer,debris:debris?.gain};}
