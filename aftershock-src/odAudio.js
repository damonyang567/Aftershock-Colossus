import {state as s} from './state.js';
import {shipBus,hear,rotorSound,cue} from './audio.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const layers=new Map();
let prev=null,next=0,groan=0,chime=0;
function fade(v,t){
 v.gain.setTargetAtTime(0,t,.034);
 v.src.stop(t+.22);
}
function clear(){
 if(prev?.ride==='heli')rotorSound(null,0);
 for(const v of layers.values())fade(v,v.ac.currentTime);
 layers.clear();prev=null;next=groan=chime=0;
}
// Smooth all changes to avoid clicks when crossing a bulkhead or
// teleporting between decks. A silent source is released after its tail.
function bed(device,id,wave,level,hz,pan=0){
 const {ac,bus,buffer}=device,t=ac.currentTime;
 let v=layers.get(id);
 if(level<.0006){
  if(v){fade(v,t);layers.delete(id);}
  return;
 }
 if(!v){
  const g=ac.createGain(),p=ac.createStereoPanner(),noise=wave==='water';
  const src=noise?ac.createBufferSource():ac.createOscillator();
  let tune;
  if(noise){
   const f=ac.createBiquadFilter();
   src.buffer=buffer;src.loop=true;src.playbackRate.value=.78+.034*id;
   f.type='bandpass';f.Q.value=.74;src.connect(f);f.connect(g);tune=f.frequency;
  }else{src.type=wave;src.connect(g);tune=src.frequency;}
  g.gain.value=0;g.connect(p);p.connect(bus);tune.value=hz;
  if(noise)src.start(t,(id*.43)%2);else src.start(t);
  v={ac,src,gain:g.gain,pan:p.pan,tune};layers.set(id,v);
 }
 v.tune.setTargetAtTime(hz,t,.075);
 v.gain.setTargetAtTime(level,t,.105);
 v.pan.setTargetAtTime(pan,t,.08);
}
export function step(dt){
 const q=s.status?.ship,a=s.streetLens?.at;
 if(s.game!==5||!s.ready||!q||!a||s.loading||s.syncing||s.playing||!s.sound){
  if(prev)clear();
  return;
 }
 const device=shipBus();
 if(!device)return;
 const {ac}=device,t=ac.currentTime;
 if(ac.state==='suspended'){
  if(pointer.down)ac.resume()?.catch(()=>{});
  return;
 }
 if(prev&&(prev.reset!==s.resetTick||prev.flash!==s.flashReset||t<prev.t))clear();
 if(t<next)return;
 next=t+.036;
 const {x,y,z}=a,r=s.odRide,ride=r?.type,speed=Math.abs(r?.speed||0);
 const dist=(u,v,w)=>Math.hypot(u-x,v-y,w-z);
 const at=(k,m,p,u,v,w)=>hear({k,m,p,x:u,y:v,z:w},dist(u,v,w));
 const yaw=s.streetLens.rotation.y;
 const pan=(u,w)=>.78*((u-x)*Math.cos(yaw)-(w-z)*Math.sin(yaw))/Math.max(3,Math.hypot(u-x,w-z));
 const side=Math.abs(x),sea=q.sink-q.roll*x+q.pitch*z;
 const open=clamp(Math.max((side-24)/6,(y-40)/5,(-z-143)/6,(z-174)/6));
 const pool=1/(1+dist(12,45,-8)*.063),lounge=1/(1+dist(28,-2,-67)*.08);
 const engine=1/(1+(dist(0,-2,54)/23)**2);
 const tank=2*Math.floor(clamp((z+180)/360)*3.999)+(x>=0?1:0);
 const wet=q.compartments?.[tank]||0;
 const under=clamp((sea-y+.4)*1.7)*Math.max(open,clamp(wet*4));
 const strain=clamp(Math.abs(q.roll)*1.65+q.flood*.72);
 const swell=.76+.16*Math.sin(.93*t)+.08*Math.sin(2.19*t);
 const jet=ride==='jet',car=ride==='car',slide=ride==='slide',heli=ride==='heli';
 const run=clamp(speed/(jet?31:heli?48:20)),air=1-.89*under;
 const spray=(jet||slide)?run:0;
 const wash=q.breach>=0?pool*clamp((11-q.breach)/8):0;
 const leak=q.lounge>=0?lounge*clamp((18-q.lounge)/13):0;
 const machine=(.003+.018*engine)*(1-.81*q.flood);
 bed(device,0,'water',(.037*open+.088*spray+.048*heli*run)*air*swell,1130+1120*run,.18*Math.sin(.5*t));
 bed(device,1,'water',.045*open+.145*under+.064*strain+.056*wet,132+111*swell,-.11);
 bed(device,2,'water',(.21*wash+.178*leak+.022*pool+.065*wet)*air,1710+320*swell,leak>wash?pan(28,-67):pan(13,-10));
 bed(device,3,'triangle',machine*(.94+.06*Math.sin(16*t)),51.2-.8*strain,pan(0,54)*.4);
 bed(device,4,'sine',machine*.61+(q.pumps?.012*(engine+.23):0),103+1.3*Math.sin(t*.41));
 const rev=(jet?79+154*run:53+175*run-(run>.62?48:0))*(s.slow?.64:1);
 bed(device,5,'triangle',(jet||car) ? .033+.033*run : 0,rev);
 bed(device,6,'sine',(jet||car) ? .015+.01*run : 0,rev*(jet?2.014:.503));
 bed(device,7,'water',car?.049*run:0,740+610*run);
 if(heli)rotorSound(r,dt,s.slow);
 else if(prev?.ride==='heli')rotorSound(null,dt);
 if(prev){
  if(q.breach>=0&&prev.breach<0){at(14,10,1,13,45,-10);at(5,0,1,13,45,-10);}
  if(q.lounge>=0&&prev.lounge<0){at(14,10,1,28,-2,-67);at(5,0,1,28,-2,-67);}
  if(q.rail&&!prev.rail)at(4,11,.82,27,45,-10);
  if(q.vault&&!prev.vault&&dist(-6,18,0)<40)
   cue("cdn/sfx-gold-coins-pour-cash-register-ching.mp3",.26/(1+.09*dist(-6,18,0)),.92);
  if(q.pumps&&!prev.pumps)cue("cdn/sfx-soft-metal-latch-click-ui.mp3",.24,.76);
  if(q.sinking&&!prev.sinking)at(29,0,1,0,52,-64);
  if(q.split>0&&!prev.split)at(17,11,.64,0,12,0);
  if(slide&&r.coast>0&&!prev.coast)at(5,0,1,x,y,z);
  if(car&&prev.ride==='car'&&prev.speed-speed>4)at(4,11,.49,x,y,z);
 }
 if(strain>.045&&q.flood<.995&&t>=groan){
  const dir=q.roll>0?-1:1;
  at(19,11,.24+.49*strain,dir*23,Math.min(34,y-4),Math.max(-145,Math.min(145,z+18*Math.sin(t))));
  groan=t+5.2-3.56*strain+.62*Math.sin(3*t);
 }
 if(q.sinking&&q.flood<.83&&t>=chime){
  if(prev?.sinking)at(29,0,1,0,49,102);
  chime=t+15;
 }
 prev={t,ride,speed,coast:r?.coast,reset:s.resetTick,flash:s.flashReset,breach:q.breach,lounge:q.lounge,
  vault:q.vault,rail:q.rail,pumps:q.pumps,sinking:q.sinking,split:q.split};
}
