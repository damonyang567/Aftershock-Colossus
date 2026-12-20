import {gunReports} from './gunReports.js';
import {pulseTone} from './pulseTone.js';
import {reserveWave} from './score.js';
// Called only by the active Zombies presentation for new events. Aftershock
// owns the device, limiting bus and recycled gain/filter/panner paths.
import {shipBus} from '../../audio.js';
import {zombieMap} from '../../games/entry.js';
import {way} from '../../ways.js';
import {stats} from './arsenal.js';
import {effectClips,voiceFor} from './soundClips.js';
import {combatFocus,creatureTake} from '../infectedVoices.js';

let mix=null;
const reloadStages=['release','guide','seat','snap'];
// Seconds and relative levels of the rubble striking the floor after the slab.
const debris=[.047,.23, .062,.63, .108,.31, .123,.93, .214,.29, .23,.61, .412,.18];
export function stopCombatSound(){
 if(mix)mix.stop();
 mix=null;
}

// The audio clock can pause, or run ahead while a new writer takes
// over. Retire scheduled contacts before accepting the next snapshot.
// A retained older event closure also lacks the rear warning branch.
export function syncCombatSound(now,scheduled){
 if(!mix)return scheduled;
 if(mix.factory!==createMix||scheduled&&shipBus()?.ac!==mix.ac){
  stopCombatSound();
  return true;
 }
 if(!scheduled)return false;
 if(mix.ac.state!=='running'||Math.abs(now-mix.ac.currentTime-mix.offset)>.25){
  mix.stop('reload');mix.stop('station');
  return true;
 }
 return false;
}

export function combatSound(s,cue,weapon,tier=weapon?.tier||0,where=null,remaining=null,wake=true,localBeat=false,score=null){
 if(!s?.sound||s.syncing||s.loading||s.playing||!zombieMap(s.game)){
  stopCombatSound();
  return false;
 }
 // A down interrupts the current phrase. Resume its cut-short notes
 // from the frozen timer on rescue, keeping completed notes retired.
 if(cue==='cancel'){mix?.stop('reload');mix?.stop('station',false);mix?.stop('threat');mix?.stop('slide');return;}
 if(cue==='cancelReload'){mix?.stop('reload');return;}
 const round=cue==='wave'||cue==='clear';
 const reserved=round&&reserveWave(s,cue==='clear');
 const device=shipBus();
 // The normal score owns its sting, including a queued first gesture.
 // Clear space for its downbeat without playing a second swell here.
 if(round&&device)combatFocus(device.ac,cue);
 if(reserved)return true;
 if(!device)return false;
 const {ac}=device;
 if(mix&&mix.ac!==ac)stopCombatSound();
 if(ac.state==='suspended'){
  if(wake&&!where)ac.resume()?.catch(()=>{});
  return false;
 }
 if(ac.state!=='running')return false;
 let d=0,pan=0;
 if(where){
  const lens=s.streetLens,a=lens?.at;
  if(!a)return false;
  // playSurvival has the new look before the camera pose is rendered.
  const dx=where.x-a.x,dz=where.z-a.z,yaw=s.outbreak?.yaw??lens.rotation?.y??0;
  d=Math.hypot(dx,where.y-a.y,dz);
  if(!(d<90)&&!(cue==='fire'&&d===90))return false;
  pan=.93*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,d);
 }
 tier=Math.max(0,Math.min(5,tier|0));
 const w=typeof weapon==='number'?stats(weapon,tier):
  typeof weapon==='string'?{baseName:weapon,frame:+(weapon==='DUSK')}:weapon;
 if(cue==='fire'&&w?.energy==='rocket')return; // Already in Aftershock's launcher mix.
 mix??=createMix(device);
 if(remaining!=null)mix.offset=(s.outbreak?.time??0)-ac.currentTime;
 return mix.event(s,cue,w,tier,where,d,pan,remaining,localBeat,score);
}

function material(m){
 if(m===10||m===47||m===18||m===50||m===52)return 'glass';
 if(m===8||m===9||m===15||m===40||m===41)return 'wood';
 if(m===11||m===24||m>=29&&m<=33||m===36||m>=54&&m<=56)return 'metal';
 if(m===2||m===3||m===14||m===42||m===58||m===59)return 'soil';
 if(m===37||m===38||m===39||m===46||m===48||m===57||m===60||m===61)return 'soft';
 return 'stone';
}

// Outbreak carillonSound.tap, the B–F# clappers 76 ms apart. Print a
// quiet reply into each of the four cached head takes once. It follows
// the dry crunch's pitch and beat, even when the voice pool is full.
function tap(t,hz){
 if(t<0)return 0;
 const x=2*Math.PI*hz*t;
 return (.49*Math.sin(x)+.21*Math.sin(1.5*x)+.19*Math.sin(2.38*x))*
  Math.min(1,620*t)*Math.exp(-26*t);
}
function ringHead(clip){
 const a=clip.getChannelData(0),rate=clip.sampleRate;
 for(let i=Math.ceil(.024*rate);i<a.length;i++){
  const t=i/rate-.024;
  a[i]+=.235*(tap(t,987.77)+tap(t-.076,1479.98))*Math.min(1,(a.length-1-i)/320);
 }
}

function createMix({ac,bus,buffer}){
 const clips=effectClips(ac),rand=clips.rand,live=new Map();
 const beats=combatFocus(ac);
 // At 32 kHz the muzzle crack has less headroom between samples.
 const reportTrim=ac.sampleRate<44100?.87:1;
 let lastReport=-Infinity,lastHit=-Infinity,lastWall=-Infinity,lastOwnWall=-Infinity;
 let reportLevel,reportGain,reportLock,rumbleUntil=0,rumbleRange=0,comboUntil=0;
 const rung=new WeakSet();
 let lunge,lastSlice=-Infinity,peers=0,peerFalloff=.6,fire,stopAt,bodyContact;
 let volley=-Infinity,directions=0,reloads=0;
 // Count scheduled as well as audible nodes. Leave room for local attacks
 // and hit confirms when a co-op volley arrives during a Gale roll.
 // Each shared action has at most 25 notes. Keep a bit for each onset
 // that actually passed on this device, including short clips that ended
 // before the writer stalled. A cancelled future note is still eligible.
 function attach(src,path,group,score,index,at){
  const note=score?{group,score,bit:1<<index,at}:null;
  live.set(src,note||group);
  if(group==='peer')peers++;
  if(group==='reload')reloads++;
  path.play(src,()=>{
   if(note&&note.score)note.score.heard|=note.bit;
   if(group==='peer')peers--;
   if(group==='reload')reloads--;
   if(group==='report'&&reportLevel===path.level)reportLevel=null;
   if(bodyContact?.src===src)bodyContact=null;
   live.delete(src);
  });
 }
 function stop(group,keepOnsets=true){
  if(!group)beats.attackUntil=beats.roundUntil=0;
  if(group==='reload'&&!reloads)return;
  for(const [src,kind] of live)if(!group||kind===group||kind.group===group){
   if(kind.score){
    if(keepOnsets&&kind.at<=ac.currentTime)kind.score.heard|=kind.bit;
    kind.score=null;
   }
   src.stop();
  }
 }
 function play(clip,delay,volume,rate=1,pan=0,group='local',beat,score,index,output=bus,scale=.67){
  const limit=group==='peer'?50:group==='tail'?36:group==='wall'?48:64;
  if(live.size>=limit||group==='peer'&&peers>=12)return;
  const now=ac.currentTime,start=beat===undefined?now+delay:Math.max(now,beat+delay);
  // Reports, vanes and room returns all count toward the co-op budget.
  // Ease back the sum as layers arrive, keeping every shooter's position.
  if(group==='peer')volume*=(start<beats.roundUntil?.46:.64)/(1+peerFalloff*(peers+1));
  if(group==='report')volume*=reportTrim*(1-.012*peers)*(stopAt>.1?.86:1);
  if(group==='tail'||group==='wall')volume*=start<beats.roundUntil?.58:.83;
  // Leave the crunch, warning and reload onsets clear during a close fall.
  if(start<rumbleUntil&&rumbleRange<10&&
    (group==='peer'||group==='report'||group==='local'||group==='tail'))volume*=.7;
  const src=ac.createBufferSource(),path=way(ac,output);
  src.buffer=clip;
  src.playbackRate.value=rate;
  path.level.value=volume*scale;
  path.pan.value=pan;
  attach(src,path,group,score,index,start);
  if(group==='body')bodyContact={src,start};
  if(group==='report'){
   lastReport=start;
   beats.attackUntil=Math.max(beats.attackUntil,start+.16);
   // The long Bell reports have a second bass hit at bolt closure.
   // Ease the sustain after the muzzle and keep the lock on its beat.
   const lock=start+stopAt/rate;
   reportLevel=path.level;reportGain=volume*scale;reportLock=lock-.003;
   if(stopAt>.1)reportLevel.setTargetAtTime(reportGain*.7,start+.021,.005);
   reportLevel.setTargetAtTime(reportGain*(stopAt>.1?.8:1.04),reportLock,.0015);
   reportLevel.setTargetAtTime(reportGain*.6,lock+.011,.009);
  }
  src.start(start);
  return path.level;
 }

 // Last Ride Out voice envelope and station/wave scores, scheduled on the
 // audio clock. No timers, tick polling or independent looping ambience.
 function tone(type,from,to,duration,volume,delay=0,cutoff=1200,group='score',score,index,pan=0){
  if(live.size>=56)return;
  const src=type==='noise'?ac.createBufferSource():ac.createOscillator();
  const path=way(ac,bus,true),t=ac.currentTime+delay;
  if(type==='noise'){src.buffer=buffer;src.loop=true;}
  else{
   src.type=type;
   src.frequency.setValueAtTime(from,t);
   src.frequency.exponentialRampToValueAtTime(to,t+duration);
  }
  path.filter.type='lowpass';path.filter.Q.value=1;path.hz.value=cutoff;path.pan.value=pan;
  path.level.setValueAtTime(.0001,t);
  path.level.exponentialRampToValueAtTime(volume*.81,t+.009);
  if(group==='rubble'){
   // One filtered noise source goes from sharp stone to rolling grit.
   path.hz.setValueAtTime(cutoff,t);
   path.hz.exponentialRampToValueAtTime(540,t+.09);
   path.hz.exponentialRampToValueAtTime(240,t+.38);
   for(let i=0;i<debris.length;i+=2)
    path.level.exponentialRampToValueAtTime(volume*debris[i+1],t+debris[i]);
  }else if(group==='slab')path.level.exponentialRampToValueAtTime(volume*.17,t+.219);
  path.level.exponentialRampToValueAtTime(.0001,t+duration);
  attach(src,path,group,score,index,t);
  src.start(t);src.stop(t+duration+.015);
 }
 // Derive future contacts from the same timer as the reel and HUD. A
 // purchase ticks once on the frame it is made, so allow its opening
 // attack for that first sample. Never restart elapsed clicks on revive.
 function stationTone(duration,remaining,hold,score){
  const age=Math.max(0,duration-(remaining??duration));
  let next=0;
  return (type,from,to,span,gain,delay=0,cutoff)=>{
   const index=next++;
   if(score&&score.heard&(1<<index))return;
   if(hold&&delay>=duration||age>.05001&&delay<age-.00001)return;
   tone(type,from,to,span,gain,Math.max(0,delay-age),cutoff,'station',score,index);
  };
 }
 function post(rare,tone){
  tone('sine',164,48,.34,.36);
  tone('noise',0,0,.18,.48,.026,1020);
  tone('triangle',69,241,.44,.17,.07);
  // Reserve the reveal before optional reel ticks under voice pressure.
  tone('sine',132,61,.3,.36,2.85);
  for(const hz of [611,617,913])tone('sine',hz,hz*.997,rare?1.6:.67,.093,2.867);
  if(rare)tone('triangle',422,1880,.83,.12,2.885,2600);
  tone('noise',0,0,.105,.21,2.34,3200);
  tone('noise',0,0,.14,.17,2.421,1850);
  tone('sine',302,608,.33,.14,2.397,1100);
  const clicks=[.32,.5,.7,.93,1.2,1.51,1.89];
  for(let i=0;i<clicks.length;i++){
   tone('noise',0,0,.055,.24,clicks[i],3900);
   tone('triangle',970-i*39,254,.096,.125,clicks[i]);
  }
 }
 function vesper(tier,tone){
  const pitch=2**((tier-1)/12);
  tone('noise',0,0,.32,.58,0,1750);
  tone('sine',194,42,.36,.51);
  tone('triangle',48,175,.82,.24,.035,600);
  for(let i=0;i<4;i++){
   tone('sine',103+i*2,(511+i*5)*pitch,1.52,.11,.68+i*.044);
   tone('noise',0,0,.43,.12,.68+.11*i,4700+i*600);
  }
  tone('noise',0,0,.52,.68,2.01,5400);
  tone('triangle',741,57,.59,.34,2.01);
  tone('sine',1174*pitch,1174*pitch,.74,.14,2.083);
  tone('noise',0,0,.14,.52,2.8,1900);
  [587,880,1174].forEach((hz,i)=>tone('sine',hz*pitch,hz*pitch,.72,.17,2.8+i*.073,1800));
 }
 function move(v,now,score,stage,delay=0,group='local',index=0){
  const side=stage==='release'?-.21:stage==='guide'?-.14:.16;
  const level=rand(.99,1.08)*(v.bank==='dusk'||v.bank==='rush'?1.16:1);
  // A cold reload may build each beat on a different audio clock tick.
  // Keep future contacts on the same timeline as the magazine pose.
  play(clips.moves(v)[stage],delay,level,v.foley*rand(.976,1.024),side,group,now,score,index);
 }
 function event(s,cue,w,tier,where,d,pan,remaining,localBeat,score){
  // Reserve the whole confirmed chord or retry it on a fresh bank.
  // Partial notes would consume the reward with no audible resolution.
  if(cue==='reveal'&&live.size+(w?.rare?5:4)>56 || cue==='return'&&live.size+4>56)return false;
  const now=ac.currentTime,frame=s.outbreak?.time??now;
  const own=where?.owner!=null&&where.owner===s.outbreak?.localId;
  const seats=s.outbreak?.players?.length||1;
  const compact=seats>3&&
   (typeof detail==='number'&&detail<1||typeof pointer!=='undefined'&&pointer.touch);
  if(cue==='slide'){
   // Last Ride Out's low pass and seven staggered shoe scrapes.
   // Leave capacity for a shot and a nearby warning during the skid.
   if(live.size>44)return;
   tone('noise',0,0,.68,.36,0,530,'slide');
   for(let i=0;i<7;i++)tone('noise',0,0,.22,.14-i*.017,.045+i*.087,3300-i*330,'slide');
   return;
  }
  if(cue==='stasis'||cue==='throw'||cue==='grenade'){
   if(live.size>46||where&&d>48)return;
   // Last Ride Out's throw and pulse score, on the existing limiter.
   const local=(wave,hz,to,length,level,delay=0,cutoff=1200)=>
    tone(wave,hz,to,length,level/(1+.09*d),delay+d/343,cutoff,'field');
   if(cue==='throw'){
    local('triangle',1340,1070,.072,.13,0,2800);
    local('noise',0,0,.078,.16,.017,5800);
    local('noise',0,0,.27,.24,.048,1260);
   }else if(cue==='stasis'){
    local('sine',240,850,.45,.33);
    local('noise',0,0,.52,.38,.015,2300);
   }else{
    local('noise',0,0,.12,.81,0,6600);
    local('sine',165,33,.66,.76,.005);
    local('noise',0,0,.58,1.1,.014,920);
    local('noise',0,0,1.12,.85,.066,268);
    for(const t of [.14,.185,.27,.36,.49])local('noise',0,0,.082,.19-t*.3,t,4600);
   }
   return;
  }
  if(cue==='rattle'){
   if(live.size>46||!Number.isFinite(score?.pan))return;
   for(const [delay,hz] of [[0,611],[.106,913]]){
    tone('noise',0,0,.047,.105,delay,3900,'station',null,0,score.pan);
    tone('sine',hz,hz*.997,.29,.117,delay+.012,2600,'station',null,0,score.pan);
   }
   return;
  }
  if(cue==='tick'||cue==='expire'){
   if(live.size>46)return;
   if(cue==='tick'){
    tone('noise',0,0,.055,.24,0,3900,'station');
    tone('triangle',970-score.left*117,254,.096,.125,0,1200,'station');
   }else{
    tone('noise',0,0,.13,.37,0,1530,'station');
    tone('sine',206,46,.23,.25,.31,1200,'station');
   }
   return;
  }
  if(cue==='crush'){
   if(live.size>46||where&&d>55)return;
   const atten=1+.065*d,delay=d/343;
   // A falling floor posts one event per victim. Give the slab one
   // rumble and a short stone crack. A much nearer impact can cut in.
   const nearer=d+5<rumbleRange*.4;
   if(now>=rumbleUntil||nearer){
    const settling=!nearer&&rumbleUntil>0&&now<rumbleUntil+.22;
    const gain=(settling?.66:1)/atten;
    rumbleUntil=now+(settling?.21:.14);rumbleRange=d;
    beats.attackUntil=Math.max(beats.attackUntil,now+delay+.22);
    tone('sine',settling?76:94,30,.68,.59*gain,delay,240,'slab',null,0,pan);
    tone('noise',0,0,.84,.76*gain,delay+.004,1750,'rubble',null,0,pan);
    tone('triangle',settling?530:695,108,.15,.26*gain,delay+.012,2300,'local',null,0,pan);
   }
   if(tier>=2&&now>=comboUntil){
    comboUntil=now+.16;
    const hz=220*(1+Math.min(4,tier)*.12);
    tone('sine',hz,hz*.992,.48,.16/atten,delay+.069,1800,'score',null,0,pan);
   }
   return;
  }
  if(cue==='knifeHit'){
   tone('triangle',190,48,.15,.42);
   tone('noise',0,0,.16,.63,0,1550);
   tone('sine',712,421,.09,.087,.015);
   return;
  }
  if(cue==='knife'){
   tone('noise',0,0,.13,.18,.012,1700);
   tone('noise',0,0,.19,.41,.074,4600);
   tone('sine',3390,1920,.16,.055,.086,5100);
   tone('noise',0,0,.18,.24,.108,900);
   return;
  }
  if(cue==='lunge'){
   // A paid reel can reserve 25 future beats. Give the warning the
   // same priority as a local shot, still within the 64-source cap.
   if(live.size>=64)return false;
   return !!play(lunge??=creatureTake(ac,'walkerlunge'),d/343,.95/(1+.06*d),.95+(where.id%7)*.016,pan,'threat');
  }
  if(cue==='slice'){
   // A sweep has one blade contact even if it strikes the whole crowd.
   if(frame===lastSlice)return;
   lastSlice=frame;
  }
  if(compact&&frame!==volley){volley=frame;directions=0;}
  if(where&&!own&&cue!=='surface'){
   if(live.size>=50||peers>=12)return;
   // A two-player room can have multiple tails from just one partner.
   peerFalloff=Math.min(.6,.08*seats);
   if(compact&&cue!=='fire'){
    // Direct gun reports already carry the writer's unique event.
    // Keep one other effect per direction on a crowded phone.
    // Gate before building cold PCM, even if the audio clock advances.
    const side=pan<-.31?1:pan>.31?4:2;
    const bit=cue==='pop'?side<<3:side;
    if(directions&bit)return;
    directions|=bit;
   }
  }
  const v=voiceFor(w?.baseName||w?.name,w?.frame);
  const at=d/343;
  if(cue==='fire'){
   if(!where)stop('reload');
   if(w?.energy==='blade'||w?.baseName==='TIDEGLASS'){
    play(clips.pulse('sweep'),at+(w?.beatDelay||0),where?.65/(1+.078*d):.97,rand(.97,1.04),pan,where?'peer':'local');
    if(!where&&tier)play(clips.upgrade(tier),(w?.beatDelay||0)+.002,.69,rand(.97,1.03));
    return;
   }
   fire??=gunReports(ac,bus,play,material,(remote,reserved)=>remote?
    live.size<50&&peers<12-reserved:live.size<36);
   // Pulse launches bypass the ballistic report and its bolt envelope.
   if(!where&&w?.energy==='comet'&&live.size<64)
    beats.attackUntil=Math.max(beats.attackUntil,now+(w.beatDelay||0)+.16);
   stopAt=v.stop*v.speed;
   fire(s,w,tier,v,where,d,pan,lastReport);
   return;
  }
  if(cue==='hit'||cue==='head'){
   // Grouped local attacks can be scheduled just 25 ms apart. Gate
   // their contacts on the audio timeline, including a prior bank's
   // queued note. Area hits keep the usual one-confirmation throttle.
   const beat=localBeat&&Number.isFinite(lastReport)?lastReport:now;
   // Rivet Sun can hit a torso and then a head on the same report.
   // Upgrade the pending contact only while both are on the same beat.
   const head=cue==='head',replace=head&&localBeat&&lastHit===beat&&bodyContact?.start>now;
   if(!replace&&beat-lastHit<(localBeat?.024999:.031))return;
   const clip=clips.hit(head);
   if(head&&!rung.has(clip)){ringHead(clip);rung.add(clip);}
   // As in weaponAudio.hit the confirmation bypasses the gun's shelf.
   // Compensate for the equal-power centre pan on Aftershock's bus.
   if(play(clip,.032,head?.99:.82,rand(.94,1.06),0,head?'head':'body',beat,undefined,undefined,bus,.44/.862*Math.SQRT2)){
    // Clear the dry crunch after the report's 19 ms overlap automation.
    // Only duck its own still-playing take, never a later shot or a
    // recycled gain. The existing bolt beat restores the mechanism.
    const dip=Math.max(now,beat+.023);
    if(localBeat&&beat===lastReport&&reportLevel&&dip<reportLock)
     reportLevel.setTargetAtTime(reportGain*(head?.29:.44),dip,.0035);
    beats.attackUntil=Math.max(beats.attackUntil,beat+.165);
    if(replace)bodyContact.src.stop();
    if(head)bodyContact=null;
    lastHit=beat;
   }
  }else if(cue==='surface'){
   const beat=own&&localBeat&&Number.isFinite(lastReport)?lastReport:now;
   if(own){
    if(beat-lastOwnWall<(localBeat?.024999:.035)||live.size>=64)return;
    lastOwnWall=beat;
   }else{
    if(now-lastWall<.035||live.size>=48)return;
    lastWall=now;
   }
   const hit=clips.strike(material(where?.mat));
   // Keep distance delay, but let the local impact follow the attack
   // closely. Remote cues keep the existing separation in busy rooms.
   const strike=(own?.96:.83)*Math.min(1.13,v.kick)/(1+.075*peers);
   play(d>18?hit.far:hit.sound,at+(own?.009:.026),strike/(1+.067*d),rand(.89,1.1),pan,own?'local':'wall',
    own&&localBeat?beat:undefined);
  }else if(cue==='reach'){
   // Guest input only. Later contacts require an accepted room reload.
   if(w?.energy==='comet')play(clips.pulse('refill'),0,.97,v.foley,0,'local',now);
   else move(v,now,score,'reach');
  }else if(cue==='reload'){
   stop('reload');
   const beats=w?.frame===1?[.16,.515,.57,.784]:[.2,.565,.62,.819];
   const duration=w?.duration||(w?.frame===1?1.13:1.5);
   // Use the same authoritative progress as the view. An automatic
   // reload can already be partway through its first 50 ms host tick.
   const age=Math.max(0,duration-(remaining??duration));
   if(age<=.05001&&!(score?.heard&1)){
    if(w?.energy==='comet')play(clips.pulse('refill'),0,.97,v.foley,0,'reload',now,score,0);
    else move(v,now,score,'reach',0,'reload');
   }
   for(let i=0;i<reloadStages.length;i++){
    const delay=duration*beats[i]-age;
    if(delay>=-.00001&&!(score?.heard&(2<<i)))move(v,now,score,reloadStages[i],Math.max(0,delay),'reload',i+1);
   }
  }else if(cue==='draw'){stop('reload');move(v,now,score,'draw');}
  else if(cue==='dry')move(v,now,score,'empty');
  else if(cue==='box'||cue==='reel'||cue==='reveal')
   post(w?.rare,stationTone(2.85,cue==='reveal'?0:remaining,cue==='reel',score));
  else if(cue==='take'){
   stop('reload');
   tone('noise',0,0,.13,.37,0,1530);
   tone('sine',206,46,.23,.25,.31);
   tone('sine',430,1220,.27,.16);
   // A transferred tier plays Gale's take and the Vesper return chord.
   if(tier>0)vesper(tier,stationTone(2.8,0,false));
  }else if(cue==='upgrade'||cue==='charge'||cue==='return'){
   if(cue!=='return')stop('reload');
   vesper(tier||1,stationTone(2.8,cue==='return'?0:remaining,cue==='charge',score));
  }
  else if(cue==='buy'){tone('sine',440,880,.27,.28);tone('sine',660,1318,.3,.17,.08);}
  else if(cue==='pop'){
   const clip=pulseTone(ac,clips,where?.mat?material((where.mat-1)>>>17):'body');
   const strike=own?1.19/(1+.075*peers):1.19;
   play(clip,at,strike/(1+.05*d),rand(.96,1.03),pan,where&&!own?'peer':'local');
  }
  else if(cue==='slice'||cue==='heavy')play(clips.pulse(cue),at,1.19/(1+.05*d),rand(.96,1.03),pan,where&&!own?'peer':'local');
  else if(cue==='wave'){
   // Iconic COD Zombies round-start acoustic swell: sub-bass drop + eerie dissonant bowed cluster.
   tone('sine',98,36,1.35,.46,0,260);
   tone('sine',146,41,.84,.38,.02,420);
   [196,185,123].forEach((hz,i)=>tone('triangle',hz,hz*.94,1.45,.19,i*.18,530));
   [220,233.08,311.13].forEach((hz,i)=>tone('sawtooth',hz,hz*1.012,2.15,.085,.08+i*.09,780));
   tone('sine',440,435.5,1.85,.09,.24,1400);
   if(s.outbreak?.wave>1&&s.outbreak.wave%5===1)
    for(const t of [.52,.83])tone('triangle',109,32,.65,.42,t,260);
  }else if(cue==='clear'){
   for(const [hz,t] of [[330,0],[440,.16],[660,.16]]){
    tone('sine',hz,hz*.998,1.65,.17,t);
    tone('sine',hz*2.03,hz*2,.37,.052,t,1800);
   }
  }
 }
 return {ac,event,stop,factory:createMix,offset:0};
}
