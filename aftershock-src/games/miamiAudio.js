// The nearest beach break, the sheltered channels and the piano in
// the Marlin are separate sources. All use the street's existing bus.
import {way,eases,byBlock} from '../ways.js';
import {districts} from '../miami/shore.js';
import {tide} from '../miami/card.js';

const sat=x=>Math.max(0,Math.min(1,x));
const range=(d,r)=>{const f=sat(1-d/r);return f*f*(3-2*f);};
const azimuth=(dx,dz,yaw)=>.84*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(1+Math.hypot(dx,dz));
let mix=null;

// Find the nearest point where a wave strikes masonry. Use finite
// lengths of seawall, otherwise an inland road extended due west of
// a canal would hear water. The Atlantic edge has its own breakers.
const islands=[[-54,-166,85,146],[-128,-126,-94,126],[-246,-166,-164,148],...districts];
for(let x=-121;x<=59;x+=45)islands.push([x-17,-222,x+17,-186]);
function shoreline(m,x,z){
 let closest=Infinity;
 for(let i=0;i<islands.length;i++){
  const q=islands[i],u=Math.max(q[0],Math.min(q[2],x)),v=Math.max(q[1],Math.min(q[3],z));
  for(let k=i?0:1;k<4;k++){
   const dx=(k===0?q[2]:k===1?q[0]:u)-x,dz=(k===2?q[1]:k===3?q[3]:v)-z;
   const sq=dx*dx+dz*dz;
   if(sq<closest){closest=sq;m.bankX=dx;m.bankZ=dz;}
  }
 }
 return Math.sqrt(closest);
}

// All three layers share one noise recording, with different playback
// rates and starting points to keep the two ears uncorrelated.
function layer(m,offset,filter){
 const {ac,noise,out}=m,src=ac.createBufferSource(),a=way(ac,out,true);
 src.loop=true;src.buffer=noise;
 a.filter.type=filter;a.filter.Q.value=.74;
 a.level.value=0;a.play(src);src.start(ac.currentTime,offset);
 m.sources.push(src);
 return (gain,hz,pan,rate)=>{
  const t=ac.currentTime;
  eases(a.level,gain,t,.114);eases(a.hz,hz,t,.15);
  eases(a.pan,pan,t,.11);eases(src.playbackRate,rate,t,.183);
 };
}
function begin(ac,bus,noise,s,clock){
 const out=ac.createGain();out.connect(bus);out.gain.value=0;
 eases(out.gain,1,ac.currentTime,.12);
 const m={ac,bus,noise,out,sources:[],reset:s.resetTick,exposure:1,check:-1,
  last:ac.currentTime,flow:0,splash:s.waterSound,arrival:-1,calls:clock+4.5,
  under:false,litres:s.status?.resort?.litres,club:null};
 m.bass=layer(m,.94,'lowpass');
 m.surf=layer(m,.15,'bandpass');
 m.air=layer(m,1.83,'bandpass');
 return m;
}
export function quietCoast(){
 const m=mix;if(!m)return;
 mix=null;
 const t=m.ac.currentTime;
 if(m.ac.state!=='running')m.out.disconnect();
 else eases(m.out.gain,0,t,.024);
 for(const src of m.sources)src.stop(t+.18);
 // Stop pumping room tone after the fade, including a club note or
 // distant bird already scheduled at the instant the player left.
 const tail=m.sources[0],release=tail.onended;
 tail.onended=()=>{release?.();m.out.disconnect();};
}
function spray(m,p,yaw,x,y,z,power,open){
 const t=m.ac.currentTime,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,y-p.y,dz);
 const amount=Math.min(1.4,power)*range(d,70)/(1+d*.069);
 if(amount<.033||t-m.arrival<.14)return;
 m.arrival=t;
 const side=azimuth(dx,dz,yaw),at=t+d/343;
 hit(m,'lowpass',1010,126,.54*amount,.71,at,side,.009);
 hit(m,'bandpass',5200,939,.25*amount*open,.92,at+.018,side,.046);
 if(amount>.49)hit(m,'bandpass',5400,1837,.087*amount*open,.32,at+.31,side*.82,.034);
}
function hit(m,type,f,to,amp,length,at,pan,rise){
 if(amp<.0005)return;
 const a=way(m.ac,m.out,true),source=m.ac.createBufferSource();
 source.buffer=m.noise;a.filter.type=type;a.filter.Q.value=.97;
 a.hz.setValueAtTime(f,at);a.hz.exponentialRampToValueAtTime(to,at+length);
 a.level.setValueAtTime(.00001,at);
 a.level.linearRampToValueAtTime(amp,at+rise);
 a.level.exponentialRampToValueAtTime(.00001,at+length);
 a.pan.value=pan;a.play(source);source.start(at,at%1.43);source.stop(at+length+.012);
}

// The carrying note rises sharply, then its pitch breaks and falls.
// With no bird in hearing distance there are no oscillators.
function gull(m,level,pan,t,ratio){
 if(level<.06)return;
 const a=way(m.ac,m.out),call=m.ac.createOscillator();
 call.type='triangle';a.pan.value=pan;
 call.frequency.setValueAtTime(670*ratio,t);
 call.frequency.exponentialRampToValueAtTime(1160*ratio,t+.052);
 call.frequency.exponentialRampToValueAtTime(1080*ratio,t+.136);
 call.frequency.exponentialRampToValueAtTime(1134*ratio,t+.169);
 call.frequency.exponentialRampToValueAtTime(720*ratio,t+.364);
 a.level.setValueAtTime(.00001,t);
 a.level.linearRampToValueAtTime(.0082*level,t+.061);
 a.level.exponentialRampToValueAtTime(.0039*level,t+.178);
 a.level.exponentialRampToValueAtTime(.00001,t+.386);
 a.play(call);call.start(t);call.stop(t+.392);
 hit(m,'bandpass',2510,1640,.012*level,.43,t,pan,.046);
}

// Eight bars of original bossa, pianist anticipating the downbeat
// over a two-beat upright bass. Keep the room's clock when walking
// in and out. Only the next sixteenth is ever on the schedule.
const harmony=[
 [36,55,58,62,63],[29,53,57,62,63],[34,53,57,60,62],[39,55,58,62,65],
 [33,55,60,63,67],[38,54,57,60,63],[31,53,57,58,62],[31,53,56,59,63]
];
const reply=[70,67,69,72,74,70,72,67,67,63,66,69,70,74,75,71];
const sixteenth=60/(106*4);
function note(r,midi,amp,at,sustain,bass=false){
 const a=way(r.ac,r.filter),tone=r.ac.createOscillator(),f=440*2**((midi-69)/12);
 tone.type=bass?'triangle':'sine';a.pan.value=0;
 tone.frequency.setValueAtTime(f*(bass?1.021:1.0019),at);
 tone.frequency.exponentialRampToValueAtTime(f,at+.083);
 a.level.setValueAtTime(.00001,at);
 a.level.linearRampToValueAtTime(amp,at+(bass?.007:.016));
 a.level.exponentialRampToValueAtTime(amp*.34,at+sustain*.41);
 a.level.exponentialRampToValueAtTime(.00001,at+sustain);
 a.play(tone);tone.start(at);tone.stop(at+sustain+.009);
}
function club(m,d,pan,walls,clock){
 const {ac,out}=m,t=ac.currentTime;
 let r=m.club;
 if(d>=26){
  if(r){
   if(r.next>=0){eases(r.level,0,t,.04);r.rest=t+.31;r.next=-1;}
   if(t>=r.rest){r.output.disconnect();m.club=null;}
  }
  return;
 }
 if(!r){
  const filter=byBlock(ac.createBiquadFilter()),gain=ac.createGain(),ear=byBlock(ac.createStereoPanner());
  filter.type='lowpass';filter.Q.value=-1.9;gain.gain.value=0;
  filter.connect(gain);gain.connect(ear);ear.connect(out);
  r=m.club={ac,filter,output:ear,pan:ear.pan,level:gain.gain,next:-1};
 }
 eases(r.level,.46*range(d,26)*walls/(1+d*d*.014),t,.067);
 eases(r.pan,pan,t,.081);eases(r.filter.frequency,510+walls*5600,t,.087);
 const k=Math.ceil((clock-.017)/sixteenth);
 if(r.next<k||r.next>k+2)r.next=k;
 while(r.next*sixteenth<clock+.104){
  const j=r.next++,bar=(j>>>4)&7,b=j&15,chord=harmony[bar];
  const at=t+Math.max(.006,j*sixteenth-clock)+((b&1)?.009:0);
  if(b===0||b===8)note(r,chord[0]+(b?7:0),.089,at,.63,true);
  if(b===0||b===6||b===(bar&1?12:11)){
   for(let i=1;i<=4;i++){
    note(r,chord[i],.033,at+i*.0036,b===6?.37:.65);
    if(i===4)note(r,chord[i]+12,.009,at+.014,.188);
   }
  }
  if(b===4||b===14)note(r,reply[bar*2+(b===14?1:0)],.037,at+.012,.46);
  // A brushed snare dragging into the offbeat under the keys.
  if(b===3||b===10||b===15){
   const a=way(ac,r.filter,true),brush=ac.createBufferSource();
   brush.buffer=m.noise;a.filter.type='bandpass';a.filter.Q.value=.81;
   a.hz.value=b===10?2480:3870;a.pan.value=.16;
   a.level.setValueAtTime(.00001,at);
   a.level.linearRampToValueAtTime(b===10?.039:.023,at+.032);
   a.level.exponentialRampToValueAtTime(.00001,at+.162);
   a.play(brush);brush.start(at,(j%18)*.143);brush.stop(at+.179);
  }
 }
}

export function shoreMix(ac,bus,noise,eye,s,grid,clock){
 if(!mix||mix.ac!==ac||mix.bus!==bus||mix.reset!==s.resetTick){
  quietCoast();mix=begin(ac,bus,noise,s,clock);
 }
 const m=mix,p=eye.at,t=ac.currentTime,yaw=eye.rotation.y;
 const {x,y,z}=p,resort=s.status?.resort;
 const dt=Math.max(.01,Math.min(.5,t-m.last));m.last=t;
 const shore=92+2.8*Math.sin(z*.069)+1.63*Math.sin(z*.121);
 const depth=tide(x,y,z,resort)-y,wet=sat(depth/.53);
 const sea=range(Math.hypot(x-shore,Math.max(0,Math.abs(z+10)-156),y*.84),70);
 const bay=range(Math.hypot(shoreline(m,x,z),y),27);
 // In the Marlin the piano is real, down to its black upright case.
 // Shoot the instrument and the trio stops. Open a wall and it carries.
 const dx=23.13-x,dz=60.8-z,dy=1.47-y,d=Math.hypot(dx,dz,dy);
 if(t>=m.check){
  m.check=t+.199;
  const cover=grid.ray(x,y,z,0,1,0,7,false);
  m.exposure=!cover?1:(cover.m===10||cover.m===47)?.6:.24;
  m.play=d<26&&grid.at(23.13,1.06,60.8)?.a?.[6]===56;
  if(m.play){
   const wall=d>1.4&&grid.ray(x,y,z,dx/d,dy/d,dz/d,d-.8,false);
   m.walls=!wall?1:(wall.m===10||wall.m===47)?.64:.34;
  }
 }
 const open=m.exposure*(1-wet);
 club(m,m.play&&!wet?d:99,azimuth(dx,dz,yaw),m.walls,clock);

 // At the sand, use the same phase as the visible shoaling front.
 // Foam lingers after the crest while the next low roll gathers.
 const bend=Math.sin(z*.198+clock*.27)+.54*Math.sin(z*.41-clock*.38);
 const phase=24.7+.28*bend+1.79*(clock-Math.abs(x-shore)/343);
 const roll=.5+.5*Math.sin(phase),foam=.5+.5*Math.sin(phase-.54);
 const lap=.5+.5*Math.sin(.159*x-.297*z+1.82*clock+.7);
 const breeze=.53+.28*Math.sin(clock*.77)+.19*Math.sin(clock*1.36+.74);
 const gust=sat(y/57)+sat((x-55)/42)*.29;
 const atlantic=.56*Math.cos(yaw)*Math.tanh((shore-x)*.13);
 const side=(sea*atlantic+bay*.66*azimuth(m.bankX,m.bankZ,yaw))/(sea+bay+.001);
 const pool=range(Math.hypot(x-44,z+65.8,Math.max(0,y-43)),57);
 if(Number.isFinite(resort?.litres)){
  const drop=(m.litres??resort.litres)-resort.litres;
  if(drop>6&&m.flow<.04)spray(m,p,yaw,44,42.6,-65.8,1.26,open);
  m.litres=resort.litres;
  m.flow=Math.max(sat(drop/(dt*6200)),m.flow*Math.exp(-dt*2.65));
 }else{m.flow=0;m.litres=undefined;}
 const spill=pool*Math.sqrt(m.flow),wetAir=sea*(.029+.055*foam)+bay*(.017+.009*lap);
 const spillPan=azimuth(44-x,-65.8-z,yaw);
 m.bass(.29*wet+open*(sea*(.12+.17*roll)+bay*(.049+.035*lap)+spill*.24),135+124*roll*(1-wet),side*.39,.69+.053*breeze);
 m.surf(open*(wetAir+spill*.117),722+foam*927+538*spill,spill>.08?spillPan:side+.19,.73+.064*breeze);
 m.air(open*(.009*(1+gust*2)*breeze+.45*wetAir+spill*.031),1970+1061*breeze,side-.27,.956-.071*breeze);
 if(clock>=m.calls){
  const q=Math.sin(m.calls*4.32),pan=.73*Math.cos(yaw-q);
  const level=s.night?0:open*Math.max(sea,bay);
  gull(m,level,pan,t,1+q*.103);
  if(q>-.38)gull(m,level*.74,pan*.91,t+.493,.89+q*.094);
  m.calls=clock+13.5+6.1*q;
 }
 if(s.waterSound&&s.waterSound!==m.splash){
  const a=m.splash=s.waterSound;
  if(Math.abs(clock-a.t)<.32)spray(m,p,yaw,a.x,a.y??-.84,a.z,a.p,1-wet);
 }
 if(m.under!==(depth>0)){
  m.under=depth>0;
  spray(m,p,yaw,x,y,z,.53,1-wet);
 }
}
