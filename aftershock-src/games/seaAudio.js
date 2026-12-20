import {localBack,localLevel} from './tideTable.js';
import {smooth} from './floodplain.js';

// Riptide shares the master limiter with the street. All continuous
// voices stop when leaving the map or closing the sound controls.
let rig=null,previous=null,splash=null,since=-1,motorLoop=null;
function motor(ac){
 if(motorLoop)return motorLoop;
 // Four crank revolutions, twelve firings. A little asymmetry in
 // combustion gives a low beat beneath the propeller's faster buzz.
 const clip=ac.createBuffer(1,8192,ac.sampleRate),a=clip.getChannelData(0);
 for(let i=0;i<a.length;i++){
  const rev=i*4/a.length,t=2*Math.PI*rev;
  const q=rev*3,f=q-Math.floor(q),pulse=(1-f)*(1-f);
  const ignition=.86+.12*Math.sin(t*.5)+.07*Math.cos(t);
  a[i]=(.34*Math.sin(t*3)+.20*Math.sin(t)+.093*Math.sin(t*6+.3)+
   .164*Math.sin(t*9+.5)+.155*Math.sin(t*2.5)+pulse*.37*Math.sin(f*24))*ignition;
 }
 return motorLoop=clip;
}
function channel(ac,bus,clip,type,hz,pan,offset){
 const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain(),ear=ac.createStereoPanner();
 src.buffer=clip;src.loop=true;filter.type=type;filter.frequency.value=hz;filter.Q.value=.69;
 ear.pan.value=pan;gain.gain.value=0;
 src.connect(filter);filter.connect(gain);gain.connect(ear);ear.connect(bus);
 src.start(ac.currentTime,offset);
 return {set(level,freq,rate,lag=.095){
  const t=ac.currentTime;
  gain.gain.setTargetAtTime(level,t,lag);
  filter.frequency.setTargetAtTime(freq,t,lag);
  src.playbackRate.setTargetAtTime(rate,t,lag);
 },end(){
  gain.gain.setTargetAtTime(0,ac.currentTime,.041);src.stop(ac.currentTime+.25);
 }};
}
// A dry district never needs the coastal score. Loading it later also
// keeps the initial sound mix independent of the geometry index.
let coast=null,request=null,liveCoast=false,retry=-1;
export function seaAudio(ac,bus,noise,eye,s,voice){
 if(s?.game===102||liveCoast){
  const enabled=s?.game===102&&s.ready&&!s.lobby&&!s.entering&&!s.playing&&!s.syncing&&!s.loading&&
   !s.pendingReset&&s.sound!==0&&s.sound!==false&&ac.state==='running';
  if(!enabled){
   if(liveCoast)coast[0].quietCoast();
   liveCoast=false;
  }else if(coast){
   liveCoast=true;
   coast[0].shoreMix(ac,bus,noise,eye,s,coast[1].grid,time.now);
  }else if(!request&&Date.now()>=retry){
   request=Promise.all([import('./miamiAudio.js'),import('../stage.js')]).then(pair=>{coast=pair;},()=>{
    request=null;retry=Date.now()+4000;
   });
  }
 }
 const live=s?.game===4&&s.ready&&!s.playing&&!s.syncing&&!s.loading&&s.sound!==0&&s.sound!==false;
 if(!live){
  if(rig){for(const layer of rig)layer.end();rig=null;}
  previous=splash=null;return;
 }
 const a=s.status?.tide?.age??-1,b=s.marinaRide,p=eye.at,now=ac.currentTime;
 const h=localLevel(p.x,p.z,a),under=smooth((h-p.y)/.42);
 const back=a<0?-1000:localBack(p.x,p.z,a);
 const bore=smooth((back+50)/51)*(1-smooth((back-4)/50))*(1-smooth((p.y-h-5)/47));
 const near=Math.max(0,1-Math.abs(p.y-h)/13);
 if(!rig)rig=[channel(ac,bus,noise,'lowpass',192,0,1.71),
  channel(ac,bus,noise,'bandpass',1770,-.64,.38),channel(ac,bus,noise,'bandpass',1930,.64,1.26)];
 const rpm=b?Math.min(1,Math.abs(b.speed)/23):0;
 const drive=b&&!b.flying?rpm:0,open=1-under;
 const foam=(.024*near+.119*bore+.088*drive)*(.12+.88*open);
 const wind=.08*Math.sin(now*1.28)+.04*Math.sin(now*3.3);
 const bank=Math.max(-.24,Math.min(.24,.24*(b?.rudder||0)));
 rig[0].set(.035*near+.58*bore+.16*drive+.29*under,129+318*bore+133*drive,.68+.21*bore);
 rig[1].set(foam*(1+wind+bank),510+open*(789+1508*drive+850*bore),.73+wind+drive*.22);
 rig[2].set(foam*(1-wind-bank),388+open*(963+1431*drive+939*bore),.91-wind+drive*.15);
 if(b){
  if(!rig[3])rig.push(channel(ac,bus,motor(ac),'lowpass',670,0,0));
  const rev=790+4230*Math.sqrt(rpm)+(b.flying?862:0)+33*Math.sin(now*4.92);
  rig[3].set(.046+.094*rpm,434+1260*rpm,rev*8192/(240*ac.sampleRate),.072);
  if(previous!==b){
   voice("lowpass",496,122,.46,.49,0);
   voice("triangle",59,112,.045,.41,.04);
  }
  if(b.flying&&!b.wasAirborne)voice("noise",3404,787,.31,.94,0,0,.045);
  b.wasAirborne=!!b.flying;
 }else if(rig.length>3)rig.pop().end();
 previous=b;
 const spray=s.waterSound;
 if(!spray||spray===splash)return;
 splash=spray;
 if(now-since<.115||Math.abs(time.now-spray.t)>.3)return;
 const dx=spray.x-p.x,dz=spray.z-p.z,d=Math.hypot(dx,dz),gain=spray.p/(1+.084*d);
 if(gain<.065)return;
 since=now;
 const yaw=eye.rotation.y,pan=Math.max(-.83,Math.min(.83,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(d+1)));
 voice("lowpass",900,143,gain*.52,.72,d/343,pan,.009);
 voice("noise",5470,1140,gain*.16*open,.89,d/343+.023,pan,.036);
 if(gain>.64)voice("sine",107,43,.103*gain,.29,d/343,pan,.006);
}
