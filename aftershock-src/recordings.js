// Each sound is a separate region in a short bank of CC0 field
// recordings. The loops are layers of individual materials. Their
// amplitude and position come from the work lost at contacts this step.
import {sequence,limit} from './solid/matter.js';
import {grid} from './stage.js';
import {lens} from './eye.js';
import {way,eases,standing,byBlock} from './ways.js';
const dice=sequence(491627);
const regions={
 blast:[0.1,3.564],
 punch:[3.748,0.79],
 snap:[4.622,0.863],
 chip:[5.569,0.448],
 wreck:[6.101,3.382],
 twist:[9.567,2.0637],
 steel:[11.7147,2.0889],
 tin:[13.8876,1.9756],
 pane:[15.9472,2.2738],
 glass:[18.305,2.047],
 timber:[20.436,1.1349],
 tear:[21.6549,0.8764],
 splint:[22.6153,0.7387],
 sole0:[23.438,0.402],
 sole1:[23.924,0.402],
 sole2:[24.41,0.402],
 sole3:[24.896,0.402],
 sole4:[25.382,0.402],
 sole5:[25.868,0.402],
 grind:[26.354,7.1847],
 roar:[33.6227,9.1684],
 avenue:[42.8751,32.02]
};
let ac,send,bank=null,top=0,work=0,sides=0,previous=0,hard=0,foot=0,nextWall=0;
let roar=null,grind=null,avenue=null,fade=0;
const last={},paths=[],incoming=[];
const voices=new Set();
const choose=(a,b)=>dice()<.5?a:b;
function continuous(name,out){
 const bounds=regions[name],src=ac.createBufferSource(),p=byBlock(ac.createStereoPanner()),g=ac.createGain();
 g.gain.value=0;
 src.buffer=bank;src.loop=true;src.loopStart=bounds[0];src.loopEnd=bounds[0]+bounds[1];
 g.connect(p);p.connect(out);
 src.start(0,bounds[0]+dice()*bounds[1]);
 return {pan:p.pan,level:standing(src,g,g.gain),rate:src.playbackRate};
}
function returns(bus){
 // The first returns come from the two nearest facades to either
 // side of the listener. Distant streets give longer, quieter tails.
 if(!ac.createDelay)return;
 for(let i=0;i<4;i++){
  const lag=ac.createDelay(.351),p=byBlock(ac.createStereoPanner()),f=byBlock(ac.createBiquadFilter()),g=ac.createGain();
  lag.delayTime.value=.059+.034*i;
  f.type="lowpass";f.frequency.value=3100;
  g.gain.value=0;
  send.connect(lag);lag.connect(f);f.connect(p);p.connect(g);g.connect(bus);
  paths.push({delay:lag.delayTime,level:g.gain,pan:p.pan,hz:f.frequency});
 }
}
// A phone plays it from one small speaker and has the least room: half the
// channels there, at the same loudness.
const small=
 "cdn/value.f82a52e24c55882546e96de405f076c374289823ca6b88f10acd9107c2cc02cd.mp3",whole=
 "cdn/value.a907acf969c27feb90e1bd7363a8d3a2f962f16d13bd2e2307318a0e89a00d50.mp3";
let asked=false,home=null,retryAt=0,failures=0;
// An update can reopen an already playing mix. The decoded bank is
// reusable, but the sources, scheduled arrivals and clock all belonged
// to the old device. Reconnect them once the new street is ready.
export function discardListener(ctx){
 if(ac!==ctx)return;
 paths.length=incoming.length=0;voices.clear();
 for(const k of Object.keys(last))delete last[k];
 work=sides=top=hard=fade=previous=nextWall=0;
 grind=roar=avenue=null;asked=false;retryAt=failures=0;
 ac=home=send=null;
}
export function listen(ctx,bus,avenueBus=bus){
 ac=ctx;home=avenueBus;send=ac.createGain();send.connect(bus);
 returns(bus);
}
// Seventy-five seconds of sound are unpacked once the city stands: beside
// its building they took 29 MB more at the moment a phone holds the most.
// Downloads can finish after a room change. Only the requesting
// device can start its loops or schedule another try. Keep the normal
// stereo bank on desktop and fall back to the smaller copy on the last
// attempt. No timers or outstanding callbacks hold a closed page.
async function unpack(){
 const device=ac;
 if(!device)return;
 asked=true;
 try{
  if(!bank){
   const bytes=await files.bytes(pointer.touch||failures>=2?small:whole);
   if(device!==ac)return;
   const data=bytes.buffer?bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength):bytes;
   const decoded=await device.decodeAudioData(data);
   if(device!==ac)return;
   if(!(decoded?.duration>=74.88))throw new Error('Incomplete sound bank');
   bank=decoded;
  }
  // A partially allocated mixer may already have one or two loops.
  // Leave them playing and allocate only the missing layers.
  if(!grind)grind=continuous('grind',send);
  if(!roar)roar=continuous('roar',send);
  if(!avenue)avenue=continuous('avenue',home);
  retryAt=failures=0;
 }catch{
  if(device!==ac)return;
  if(++failures<3){retryAt=Date.now()+(failures===1?1200:4700);asked=false;}
  // Synthesized impacts and wind also work in an offline replay.
 }
}
function reflections(t){
 if(!paths.length||t<nextWall)return;
 nextWall=t+.34;
 const a=lens.at,yaw=lens.rotation.y;
 for(let i=0;i<paths.length;i++){
  const path=paths[i],u=i<2?(i?1:-1):0,v=i>1?(i===3?1:-1):0;
  const hit=grid.ray(a.x,a.y,a.z,u,.056,v,52,false);
  const d=hit?.d||48;
  eases(path.level,hit?Math.min(.236,.3/(1+.053*d)):.019,t,.102);
  eases(path.delay,.010+2*d/343,t,.13);
  eases(path.hz,1460+3021/(1+.057*d),t,.15);
  eases(path.pan,.84*(Math.cos(yaw)*u-Math.sin(yaw)*v),t,.087);
 }
}
function trigger(name,e,vol,pan,d,rate,lag=0){
 const t=ac.currentTime,[start,length]=regions[name],src=ac.createBufferSource();
 const ear=lens.at;
 const wall=d>1.9&&grid.ray(ear.x,ear.y,ear.z,(e.x-ear.x)/d,(e.y-ear.y)/d,(e.z-ear.z)/d,d-.77,false);
 const trapped=wall&&wall.m!==10&&wall.m!==47;
 const direct=trapped?.42:wall?.81:1;
 const v=way(ac,send,!!wall||d>12);
 v.level.value=vol*direct/(1+.046*d);
 v.pan.value=pan;
 src.buffer=bank;src.playbackRate.value=rate;
 if(v.filter){
  v.filter.type="lowpass";v.filter.Q.value=-2;
  v.hz.value=trapped?1080:Math.min(wall?5900:14400,26700/(1+.054*d));
 }
 v.play(src,()=>voices.delete(src));
 const when=t+lag+d/343;
 src.start(when,start,length);
 src.stop(when+length/rate+.023);
 voices.add(src);
}
function due(key,t,gap){
 if(last[key]!==undefined&&t-last[key]<gap)return false;
 last[key]=t;return true;
}
export function recorded(e,pan,d){
 const k=e.k,p=e.p,m=e.m,t=ac.currentTime;
 if(k===22){
  const residual=p/((1+d*.041)**2);
  incoming.push({arrival:t+d/343,residual,pan});
  return true;
 }
 if(!bank)return false;
 if(k===18){
  foot=(foot+1+Math.floor(dice()*4))%6;
  trigger("sole"+foot,e,.104*p*(m===37?.44:1),pan,d,.91+dice()*.19);
 }else if(k===21){
  if(due("charge",t,.11))trigger('blast',e,.941,pan,d,.998+dice()*.146);
  else if(due("spit",t,.054))trigger('punch',e,.477,pan,d,.844+dice()*.239);
 }else if(k===1||k===10){
  trigger("blast",e,1.33,pan,d,.86+dice()*.135);
  trigger("wreck",e,.78,pan,d,.873+dice()*.263,.047+.071*dice());
 }else if(k===14){
  if(due("glass",t,.136))trigger(choose("glass","pane"),e,.246*Math.min(1.,p+.372),pan,d,.862+dice()*.299);
 }else if(k===19){
  const timber=m===8||m===9||m===40;
  if(due("give",t,.37))trigger(timber?choose("timber","tear"):"twist",e,.54*p,pan,d,.68+dice()*.28);
 }else if(k===17){
  if(due("drop",t,.236))trigger("wreck",e,.55+.72*p,pan,d,.647+dice()*.37);
 }else if(k===3||k===4||k===2||k===7){
  const metal=m===11||m===29||m===30||m===54||m===55;
  const wood=m===8||m===9||m===15||m===40||m===41;
  const key=metal?"clang":wood?"split":"crack";
  if(due(key,t,k===2?.091:.078)){
   const sample=metal?choose("steel","tin"):wood?choose("timber",choose("splint","tear")):
    k===2||p<.48?"chip":choose("punch","snap");
   const a=k===2?.162:k===7?.32:Math.min(.83,.47*p);
   trigger(sample,e,a,pan,d,.762+.535*dice());
  }
 }else return false;
 return true;
}
// A page may still hold the previous mix's AudioParam until its next
// device opens. Both the last impact and the exit fade must work on it.
function volume(loop,to,t,pace){
 if(typeof loop.level==='function')loop.level(to,t,pace);
 else eases(loop.level,to,t,pace);
}
// The studio on the tower's second floor and the radio of a Zombies round
// stand on the parts of the whole street. A page brings them as its player
// comes within some steps of the studio, or with the round, and no other does.
let relay=null,tuning=null;
const inRange=s=>{
 if(s.zombies)return true;
 const {x,y,z}=lens.at;
 return !!s.broadcast&&y>3&&x>-24&&x<51&&z>-119&&z<-69;
};
function tune(s,noise,bus){
 if(relay)relay.relayMix(ac,bus,noise,lens,s,time.now,grid);
 else if(s.ready&&inRange(s))tuning??=import('./games/broadcast.js').then(all=>{relay=all;},()=>{tuning=null;});
}
export function noiseBed(night,s,noise,bus){
 if(!asked&&s?.ready&&!s.entering&&!s.loading&&(!retryAt||Date.now()>=retryAt))unpack();
 if(s)tune(s,noise,bus);
 const t=ac.currentTime,dt=Math.max(0,Math.min(.28,t-previous));
 for(let i=incoming.length-1;i>=0;i--){
  const a=incoming[i];if(a.arrival>t)continue;
  work+=a.residual;sides+=a.residual*a.pan;top=Math.max(top,a.residual);
  incoming[i]=incoming[incoming.length-1];incoming.pop();
 }
 const spread=work>0?sides/work:0;
 const energy=work;
 hard=hard*Math.exp(-dt*2.84)+energy;
 fade=fade*Math.exp(-dt*1.04)+top;
 previous=t;work=top=sides=0;
 const pressure=Math.sqrt(1-Math.exp(-hard/414000));
 const swing=Math.sqrt(1-Math.exp(-fade/83500));
 reflections(t);
 if(!roar)return pressure;
 volume(roar,1.16*pressure,t,pressure>.41?.085:.319);
 volume(grind,.506*swing+.178*pressure,t,.127);
 eases(roar.rate,1.09-.29*pressure,t,.188);
 eases(grind.rate,.773+.348*swing,t,.102);
 if(energy>40){
  eases(roar.pan,spread*.82,t,.113);
  eases(grind.pan,spread*.574,t,.147);
 }
 // The street loop is allocated last. Its failure must not silence
 // the two debris loops already playing or interrupt the next frame.
 if(avenue)volume(avenue,night?.014:.027,t,.91);
 return .31*pressure;
}
export function quiet(){
 relay?.hush();
 incoming.length=0;work=sides=top=hard=fade=0;
 if(!ac)return;
 for(const k of Object.keys(last))delete last[k];
 const t=ac.currentTime;
 for(const src of voices)src.stop(t+.016);
 voices.clear();
 if(grind)volume(grind,0,t,.037);
 if(roar)volume(roar,0,t,.037);
}

