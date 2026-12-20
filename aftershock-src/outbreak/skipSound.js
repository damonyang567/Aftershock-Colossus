// Outbreak — Last Light v3, skipSound.js. Keep the four original takes.
import {way} from '../ways.js';
import {wingIndex} from './encounters.js';
import {creatureTake} from './infectedVoices.js';
// Skip's voice. Render on first use only, with a private noise stream so a
// collar jingle never changes the random sequence used by the game.
const rate=24000,tau=2*Math.PI,{sin,exp}=Math;
const lengths={call:.36,found:.58,send:.31,home:.43};
function render(ctx,cue){
  const clip=ctx.createBuffer(1,Math.round(rate*lengths[cue]),rate),a=clip.getChannelData(0);
  let seed=731;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  function layer(at,duration,sample){
    const start=Math.round(at*rate),n=Math.round(duration*rate);
    for(let i=0;i<n;i++)a[start+i]+=sample(i/rate,i/n)*Math.min(1,i/22,(n-1-i)/96);
  }
  // A short, rough puff through two moving mouth resonances. Snap open on
  // the pitch peak, then close on the way down. Less room with a mouthful.
  function formant(r){
    let prev=0,last=0,x1=0,x2=0;
    return (x,hz)=>{
      const y=(1-r)*(x-x2)+2*r*Math.cos(tau*hz/rate)*last-r*r*prev;
      prev=last;last=y;x2=x1;x1=x;
      return y;
    };
  }
  function yip(at,duration,hz,level,full=false){
    const jaw=formant(.955),nose=formant(.93);
    let phase=0,jitter=0,throat=0,pulse=1;
    layer(at,duration,(t,u)=>{
      const open=Math.min(1,u*5.5,(1-u)*1.62),air=noise();
      const pitch=hz*(.52+.58*(1-exp(-17*u))-.69*u**1.7+jitter);
      phase+=pitch/rate;
      if(phase>=1){phase--;pulse=-pulse;jitter=.058*noise()}
      // Alternating strong and weak pulses break into a soft huff at closure.
      const buzz=(2*phase-1)*(1+pulse*(.12+.3*(1-open)));
      throat+=.54*(buzz*open+(.18+.68*(1-open))*air-throat);
      const body=jaw(throat,full?510+220*open:615+535*open);
      const edge=nose(throat,2600-740*open);
      const voice=.45*open*sin(tau*phase)+body*1.8+edge*(full?.43:1.34);
      const env=Math.min(1,t*140,(1-u)*2.2)*exp(-.89*u);
      return level*env*(Math.tanh(1.65*voice)+.09*air);
    });
  }
  // The fold flexes in three uneven strokes. Each lets go with a small
  // cluster of dry, high-frequency creases over a hollow paper slap.
  function flutter(at,level){
    for(const [dt,weight] of [[0,.68],[.031,1],[.074,.46]]){
      let low=0,crinkle=0;
      layer(at+dt,.047,t=>{
        const r=noise();
        low+=.45*(r-low);
        crinkle=noise()>.95?1:crinkle*.87;
        return level*weight*exp(-89*t)*((r-low)*(.3+crinkle)+.49*sin(tau*t*(521-5600*t)));
      });
    }
  }
  function tag(at,level){
    layer(at,.19,t=>{
      const x=tau*1760*t;
      return level*((sin(x)+.38*sin(1.009*x))*exp(-24*t)+
        (.59*sin(2.41*x)+.24*sin(3.87*x))*exp(-58*t)+.9*noise()*exp(-530*t));
    });
  }
  function whistle(at,duration,hz){
    let phase=0,breath=0;
    layer(at,duration,(t,u)=>{
      breath+=.3*(noise()-breath);
      phase+=tau*hz*(1-.23*exp(-9*u)-.11*u**5+.012*sin(54*t)+.01*breath)/rate;
      return .092*Math.min(1,t*68,(1-u)*3.9)*(sin(phase)+.08*sin(2*phase)+.4*breath);
    });
  }
  if(cue==='send'){
    whistle(0,.107,1175);whistle(.129,.181,1568);
  }else if(cue==='found'){
    flutter(0,.097);yip(.021,.125,568,.21);tag(.143,.033);
    yip(.208,.174,736,.23);flutter(.311,.082);tag(.345,.052);tag(.39,.026);
  }else if(cue==='home'){
    flutter(0,.125);tag(.048,.031);yip(.091,.152,486,.176,true);
    flutter(.2,.104);tag(.24,.043);
  }else{
    flutter(0,.09);yip(.014,.161,662,.23);tag(.17,.042);
  }
  return clip;
}

const pitches=[1,1.032,.973];
const panOf=x=>.86*Math.max(-1,Math.min(1,Number.isFinite(x)?x:0));
const calling=e=>e.kind===5&&e.hp>0&&!e.dead&&!e.iceTicks&&!e.falling&&!e.crawl;
export function skipSound(ctx,output){
  const bank={};
  let game,run,world,voice,take=0,enabled=true;
  let street,round,through=0;
  const quiet=()=>!enabled||game&&(game.state!=='wave'&&game.state!=='break'||
    game.coop?.paused||game.coop?.waiting||game.coop?.localDown);
  function fade(){
    if(!voice)return;
    const now=ctx.currentTime;
    if(voice.end>now){
      voice.gain.setTargetAtTime(0,now,.007);
      voice.source.stop(now+.035);
    }
    voice=null;
  }
  // splitPack.guestPackCalls: only the newest live group answers. The
  // writer admits late trios over three steps, so wait for the last wing.
  // Explicit split approaches already voice both sides in encounterVoices.
  function pack(w){
    if(w?.phase!=='playing'||w.wave%5!==0)return;
    const n=w.total-w.left;
    if(street!==w||round!==w.wave){street=w;round=w.wave;through=0;}
    if(n===through)return;
    const old=through;
    through=n;
    if(!enabled||voice||!(n>old)||w.left&&wingIndex(w,n))return;
    const first=w.serial-wingIndex(w,n-1);
    let lead;
    for(let i=w.enemies.length-1;i>=0;i--){
      const e=w.enemies[i];
      if(e.id<first)break;
      if(calling(e))lead=e;
    }
    if(!lead)return;
    for(let i=(w.events?.length||0)-1;i>=0;i--){
      const e=w.events[i];
      if(w.time-e.at>.36)break;
      if(e.kind===123&&e.mat===4&&e.owner>=first)return;
    }
    const p=w.players[0],x=lead.x-p.x,z=lead.z-p.z,d=Math.hypot(x,lead.y-p.y,z);
    // Inside 13 m the visible actor already has its own close call.
    if(!(d>=13&&d<42)||!p.hp||p.away||p.flightOwner||p.bloomTicks)return;
    const yaw=w.yaw||0,pan=(x*Math.cos(yaw)-z*Math.sin(yaw))/d;
    play('pack',pan,.77*(.44/.862)*Math.min(1,(42-d)/6)/(1+.077*d),lead);
  }
  function update(g,audible){
    game=g;enabled=!!g&&!!audible;
    if(!g){fade();return}
    if(voice&&(run!==g.runStats||world!==g.world||quiet()||voice.end<=ctx.currentTime))fade();
    run=g.runStats;world=g.world;
    const w=g.encounter,e=voice?.runner;
    if(e&&(w?.phase!=='playing'||!calling(e)||!w.enemies.includes(e)))fade();
    pack(w);
    // Keep both barks on the right shoulder as the listener turns.
    // The player's whistle and a dropped tag stay where they began.
    if(!voice?.pan||voice.cue==='send'||voice.cue==='tag')return;
    const lead=voice.runner,pose=g.quest?.skip?.pose;
    if(lead||pose){
      const x=lead?lead.x-w.players[0].x:pose.p[0]-g.p[0];
      const z=lead?lead.z-w.players[0].z:pose.p[1]-g.p[1];
      const yaw=lead?w.yaw||0:g.yaw;
      const pan=panOf((x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(.6,Math.hypot(x,z)));
      if(Math.abs(pan-voice.lastPan)>.035){
        voice.pan.setTargetAtTime(pan,ctx.currentTime,.02);
        voice.lastPan=pan;
      }
    }
  }
  function play(cue,pan=0,level=1,runner){
    // The call ends with an isolated metal collar strike. Play just that
    // tail on pickup. A cut route gets a low single yip, never the two
    // rising notes of a catch or the full-mouth delivery sound.
    const tag=cue==='tag',miss=cue==='miss',key=tag||miss?'call':cue;
    const runners=cue==='pack';
    if(quiet()||!runners&&!Object.hasOwn(lengths,key))return;
    if(voice?.cue===cue&&ctx.currentTime-voice.at<.15)return;
    const clip=bank[key]??=runners?creatureTake(ctx,'pack'):render(ctx,key);
    fade();
    // Return the panner and gain to the same pool used by the crowd.
    // Mono devices still get the full whistle and collar envelopes.
    const source=ctx.createBufferSource();
    const path=ctx.createStereoPanner?way(ctx,output):null;
    const mono=path?null:ctx.createGain(),gain=path?.level||mono.gain;
    const at=ctx.currentTime,offset=tag?.17:0;
    const speed=runners?pitches[through%3]:cue==='send'?1:tag?1.12:miss?.74:pitches[take++%3];
    source.buffer=clip;source.playbackRate.value=speed;
    gain.value=tag?0:miss?.68:level;
    if(tag)gain.setTargetAtTime(1.65,at,.001);
    const lastPan=panOf(pan);
    const ended=()=>{if(voice?.source===source)voice=null;};
    if(path){
      path.pan.value=lastPan;
      path.play(source,ended);
    }else{
      source.connect(mono);mono.connect(output);
      source.onended=()=>{source.disconnect();mono.disconnect();ended();};
    }
    source.start(at,offset);
    voice={cue,runner,at,end:at+(clip.duration-offset)/speed,source,gain,pan:path?.pan,lastPan};
  }
  return {play,update,fade};
}
