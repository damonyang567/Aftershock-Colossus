// Outbreak effectClips.js and ambience.js. Stage the two starting voices
// on the existing Zombies audio clock. A shot can use each completed take
// immediately and builds any missing take synchronously, just once.
import {state} from '../../state.js';
import {stats} from './arsenal.js';
import {takeSeeds} from './reportSeeds.js';
import {effectClips,voiceFor} from './soundClips.js';
const banks=['ember','dusk','rush','bell'];
const printed=new WeakMap();
// Print the pressure front once in the existing mono take. Pull the
// report's own low sweep forward behind the crack. Following its phase
// keeps all five takes distinct and avoids cancellation on small speakers.
function muzzle(clip,bank){
 const a=clip.getChannelData(0),rate=clip.sampleRate;
 const pole=hz=>1-Math.exp(-2*Math.PI*hz/rate);
 const hi=pole(bank?8600:7600),lo=pole(bank?1920:1450),chest=pole(260),rumble=pole(48);
 const weight=bank==='ember'?.82:bank==='dusk'?.54:bank==='rush'?.36:.41;
 const duration=bank ? (bank==='rush' ? .034 : .042) : .018;
 const end=Math.min(a.length,Math.round(duration*rate));
 const crack=bank ? .008*rate : end;
 let fast=0,slow=0,low=0,dc=0;
 for(let i=0;i<end;i++){
  const x=a[i];
  let y=x;
  if(bank){
   // Peak at 8.5–10.5 ms. By the 32 ms contact the added low
   // sweep has nearly vanished even on the heavy resampled takes.
   low+=chest*(x-low);dc+=rumble*(x-dc);
   const u=i/end,v=1-u;
   y+=weight*9.48*u*v*v*v*(low-dc);
  }
  if(i<crack){
   const t=1-i/crack;
   fast+=hi*(x-fast);slow+=lo*(x-slow);
   if(bank)y+=t*(.15*x+t*(2.7*(fast-slow)+.88*(x-fast)));
   else y+=t*(.33*x+1.25*t*(fast-slow));
   // A brief trough separates the bright edge from the chest hit.
   // Keep it shallower on the continuous Comet and Sunspot sweeps.
   const dip=Math.max(0,1-Math.abs(i/rate-.0049)/.0031);
   y*=1-(bank?.54:.24)*dip*dip*(3-2*dip);
  }
  // Float takes feed a .44 per-ear mix. The smooth knee tends to
  // 1.67, leaving headroom for the shelf and simultaneous upgrades.
  const over=Math.abs(y)-1.27;
  a[i]=over>0?Math.sign(y)*(1.27+over/(1+2.5*over)):y;
 }
 return clip;
}

// Leave the 32 ms crunch and its 24 ms bright reply exposed. Both
// overlays start within 2 ms of the muzzle. Shape them only on cache
// fill, preserving the tuned onset and release without more voices.
function clearContact(clip){
 const a=clip.getChannelData(0),rate=clip.sampleRate;
 const start=Math.round(.016*rate),end=Math.min(a.length,Math.round(.076*rate));
 const step=1/(end-start);
 for(let i=start;i<end;i++){
  const u=(i-start)*step,arch=4*u*(1-u);
  a[i]*=1-.44*arch*arch;
 }
 return clip;
}
export function gunTakes(ac,phone){
 const rate=phone?32000:ac.sampleRate>=48000?48000:ac.sampleRate>=44100?44100:32000;
 const table=phone?takeSeeds.mobile:takeSeeds[rate];
 const make=effectClips(ac,rate),variants=phone?3:5,fields=phone?1:2;
 // Share immutable PCM with the warm-up pass, never the playback sequence.
 // A device change discards the old sample rate and phone variant count.
 let cache=printed.get(ac);
 if(cache?.table!==table){
  cache={table,shots:[],tails:[],rooms:[],casings:[],stage:0};
  printed.set(ac,cache);
 }
 const {shots,tails,rooms,casings}=cache;
 const last=table.last.slice();
 const vanes=cache.vanes??=new WeakMap(),upgrades=cache.upgrades??=[];
 const pulses=cache.pulses??={launch:[],sun:[]};
 let seed=table.start;
 const next=value=>(Math.imul(value,1664525)+1013904223)>>>0;
 const random=()=>(seed=next(seed))/4294967296;
 const rand=(lo,hi)=>lo+(hi-lo)*random();
 const variant=(previous,draw)=>(previous+1+Math.floor(draw*(variants-1)))%variants;
 function take(key,i){
  const j=banks.indexOf(key)*variants+i;
  if(shots[j])return shots[j];
  const shot=make.report(table[key][i],key);
  // The slap and its distant copy keep their original bandwidth.
  muzzle(shot.direct,key);
  return shots[j]=shot;
 }
 function field(key,room,i=Math.floor(random()*fields)){
  const a=room?rooms:tails,j=banks.indexOf(key)*fields+i;
  if(a[j])return a[j];
  const clip=take(key,room?variants-fields+i:i);
  return a[j]=make.field((room?table.indoor:table.outdoor)[j],clip.slap,room);
 }
 function casing(i){
  const soft=i===variants;
  return casings[i]??=make.brass(soft?table.grass[0]:table.brass[i],soft);
 }
 function vane(v){
  if(!vanes.has(v))vanes.set(v,clearContact(make.vane(table[v.note][0],v)));
  return vanes.get(v);
 }
 function upgrade(tier){const i=tier-1;return upgrades[i]??=clearContact(make.upgrade(table.upgrade[i],i));}
 // Use the equip animation to prepare a new pickup on the same clock.
 // Only the local gun is eligible. Never draw from the playback sequence.
 let ready;
 function warmHeld(){
  const w=state.outbreak;
  if(!w?.players)return false;
  let g;
  for(let i=0;i<w.players.length;i++){
   const p=w.players[i];
   if(p.id===w.localId){g=p.gear;break;}
  }
  if(!g||g.slot===2)return false;
  const id=g.slot?g.g1:g.g0,tier=g.slot?g.t1:g.t0;
  if(ready&&ready.id===id&&ready.tier===tier)return false;
  const gun=stats(id,tier);
  if(!gun||gun.energy==='blade')return false;
  const v=voiceFor(gun.baseName,gun.frame),key=v.bank,bank=banks.indexOf(key);
  if(gun.tier&&!upgrades[gun.tier-1]){upgrade(gun.tier);return true;}
  if(v.note&&!vanes.has(v)){vane(v);return true;}
  if(gun.energy==='comet'){
   const cue=gun.baseName==='SUNSPOT'?'sun':'launch',a=pulses[cue];
   if(!a[3]){pulse(cue);return true;}
   // Each launch needs one Bell take, its stereo field, then the mix.
   // Split those builds across ticks even on a completely cold bank.
   for(let i=0;i<3;i++)if(!a[i]){
    const room=i===0,j=room?variants-fields:0;
    if(!shots[bank*variants+j])take(key,j);
    else if(!(room?rooms:tails)[bank*fields])field(key,room,0);
    else launch(cue,i);
    return true;
   }
  }else{
   for(let i=0;i<variants;i++)if(!shots[bank*variants+i]){take(key,i);return true;}
  }
  ready=gun;
  return false;
 }
 // One buffer group per ambience tick. Prepare Ember before Dusk, with
 // the shorter phone bank and no speculative draws from either RNG.
 function warm(){
  const count=variants+2*fields,stage=cache.stage;
  if(stage>=2*count+variants+1)return warmHeld();
  cache.stage++;
  if(stage>=2*count)casing(stage-2*count);
  else{
   const key=stage<count?'ember':'dusk',i=stage%count;
   // The very first warm tick should cover a player who immediately
   // clicks through the opening prompt. Peek without consuming a draw.
   if(i<variants){
    const first=variant(table.last[stage<count?0:1],next(table.start)/4294967296);
    take(key,(first+i)%variants);
   }
   else field(key,i>=variants+fields,(i-variants)%fields);
  }
  return true;
 }
 function pulse(cue){
  return pulses[cue][3]??=muzzle(make.pulse(table[cue][0],cue));
 }
 function launch(cue,i){
  const a=pulses[cue];
  if(a[i])return a[i];
  const room=i===0,delay=room?.008:i===1?.041:.144,wet=room?.79:i===1?.57:.36;
  return a[i]=make.pulseSpace(pulse(cue).getChannelData(0),field('bell',room,0),delay,wet,room);
 }
 return {rand,phone,field,pulse,launch,warm,vane,upgrade,
  shot(key,peer=false,audible=true){
   const bank=banks.indexOf(key);
   const i=peer?Math.floor(random()*variants):
      (last[bank]=variant(last[bank],random()));
   // A nearby pulse replaces the conventional attack but still consumes
   // its donor take draw, keeping later pitch and field choices in order.
   if(audible)return take(key,i);
  },
  brass(key,soft){
   return casing(soft?variants:last[banks.indexOf(key)]);
  }
 };
}
