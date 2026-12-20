import assert from 'node:assert/strict';
import {createEffectsMix,effectLevel,ceilingCurve} from './colossus/effectsMix.mjs';
import {contactPosition,createImpactSound} from './colossus/impactSound.mjs';
import {loadSettings,applySettingsToState,DEFAULT_SETTINGS} from './src/settings.mjs';
import {FIRE} from './colossus/timing.mjs';

let tests=0;
function check(label,value,detail={}){
  assert.ok(value,label+' '+JSON.stringify(detail));tests++;console.log('[PASS]',label,JSON.stringify(detail));
}
const c={at:[0,4,0],yaw:0,soundOn:true,paused:false};
const api={elapsed:0,phase:'human',foot:null,curb:false,origin:null};
const table=ceilingCurve();
check('Native peak ceiling is symmetric, bounded and monotonic',
  table.length===2049&&table.every((x,i)=>x===-table[2048-i]&&Math.abs(x)<.972&&(!i||x>=table[i-1])));
check('No compression added below the existing knee',table.every((v,i)=>Math.abs(i/1024-1)>.809||v===i/1024-1));
check('Default SFX gain',effectLevel(c)===1&&DEFAULT_SETTINGS.cueVolume===75);
check('Hidden page is silent',effectLevel(c,true)===0);
check('Paused game is silent',effectLevel({...c,paused:true})===0);
check('Global mute is silent',effectLevel({...c,soundOn:false})===0);
check('Independent levels are clamped',effectLevel({...c,effectVolume:-3})===0&&effectLevel({...c,effectVolume:64,cueVolume:13})===.64&&
  effectLevel({...c,effectVolume:230})===1&&effectLevel({...c,effectVolume:NaN})===1);
const state={};applySettingsToState(loadSettings(),{camState:state});
check('Old settings load both levels',state.effectVolume===100&&state.cueVolume===75&&state.soundOn);
applySettingsToState({...DEFAULT_SETTINGS,effectVolume:17,cueVolume:39},{camState:state});
check('Independent music and effects faders',state.effectVolume===17&&state.cueVolume===39);
check('Panning follows the listener',contactPosition(c,-20,4,0).pan<-.8&&contactPosition({...c,yaw:Math.PI},-20,4,0).pan>.8);
function device(){
  const ac={state:'running',currentTime:.1,destination:{}},events=[];
  const param=()=>({value:0,setValueAtTime(x){this.value=x;},linearRampToValueAtTime(x){this.value=x;},
    exponentialRampToValueAtTime(x){assert.ok(x>0);this.value=x;},cancelScheduledValues(){}});
  const unit=()=>({context:ac,path:[],unplugged:0,connect(n){this.path.push(n)},disconnect(){this.unplugged++;this.path=[]}});
  ac.createGain=()=>({...unit(),gain:param()});
  ac.createWaveShaper=()=>unit();
  ac.createBiquadFilter=()=>({...unit(),frequency:param(),Q:param()});
  ac.createStereoPanner=()=>({...unit(),pan:param()});
  ac.createBufferSource=()=>({...unit(),start(t,x,span){
    assert.ok(t>=ac.currentTime&&x>=0&&x+span<=3);
    events.push(this);
  },stop(){this.onended?.();}});
  const bus=unit();bus.connect(unit());
  return {ac,bus,buffer:{duration:3},events};
}
let dev=null;
const mix=createEffectsMix(c,()=>dev);
mix.update(false,api);
check('No audio hardware is tolerated',!mix.status().error);
dev=device();
mix.update(false,api);
check('Untouched default channel stays on its original path',dev.bus.unplugged===0);
c.paused=true;mix.update();
check('Pause routes through a zero output fader',dev.bus.unplugged===1&&dev.bus.path.length===1&&mix.status().level===0);
c.paused=false;c.effectVolume=46;
for(let j=0;j<100;j++)mix.update();
check('Repeated frames and settings do not duplicate connections',mix.status().binds===1&&dev.bus.path.length===1&&Math.abs(mix.status().level-.46)<1e-7);
const old=dev;old.ac.state='closed';mix.update();
dev=device();mix.update();
check('Newly created devices receive the current level',mix.status().binds===2&&Math.abs(mix.status().level-.46)<1e-7);
mix.update(true);
check('Visibility change reaches the fader without an animation frame',mix.status().level===0);
const effect=createImpactSound();
let passage=null;
Object.assign(api,{origin:[70,2,30],elapsed:FIRE+.25,curb:true,passage:()=>passage,phase:'emerge'});
effect.frame(dev,api,c,true);
check('Street observer remains quiet before local passage',!dev.events.length);
passage=.25;
for(let i=0;i<50;i++)effect.frame(dev,api,c,true);
check('One broad-band pressure event per transformation',effect.status().counts.front===1&&dev.events.length===3);
api.curb=false;effect.frame(dev,api,c,true);api.curb=true;effect.frame(dev,api,c,true);
check('No repeat after a lens switch',dev.events.length===3);
passage=-100;api.origin=[...api.origin];effect.frame(dev,api,c,true);
check('Switching after the pressure front never queues an old event',dev.events.length===3);
passage=.25;api.origin=[...api.origin];effect.frame(dev,api,c,false);effect.frame(dev,api,c,true);
check('Unmute does not replay an event from a muted interval',!effect.status().live&&dev.events.length===3);
api.phase='active';api.curb=false;api.elapsed=9;
for(let k=0;k<3;k++){
  api.foot={x:2,y:0,z:5,at:9,strong:k===2,run:k===1};
  for(let j=0;j<32;j++)effect.frame(dev,api,c,true);
}
check('Walking, sprinting and stomping have distinct transients',JSON.stringify(effect.status().counts)===JSON.stringify({walk:1,run:1,stomp:1,front:1}));
check('A fixed foot clip emits exactly one set of layers',dev.events.length===10&&effect.status().live===7);
api.foot={x:2,y:0,z:5,at:8,strong:true};
effect.frame(dev,api,c,true);
check('Stale foot packet rejected',dev.events.length===10);
for(let j=0;j<66;j++){
  api.foot={x:0,y:0,z:12,at:9,strong:true};
  effect.frame(dev,api,c,true);
}
check('Bounded simultaneous audio nodes',effect.status().live<=14&&effect.status().live>7);
effect.reset();
check('Reset stops pending tails and clears contacts',!effect.status().live&&!effect.status().last&&!effect.status().counts.stomp);
dev.ac.state='suspended';api.foot={x:0,y:0,z:12,at:9,strong:true};effect.frame(dev,api,c,true);
dev.ac.state='running';effect.frame(dev,api,c,true);
check('No stale footfall on device wake',!effect.status().counts.stomp);
check('Clean status at the end',!effect.status().error&&!mix.status().error);
console.log('Effect mix checks passed:',tests);
