import {hydrantCue,installHydrants} from './wash.js';
import {zombiePace} from './encounters.js';
import {stagger} from './melee.js';
import {repelTown} from './combat/bladeContact.js';
import {income,payout} from './windfalls.js';
import {payment} from './scoreInk.js';

// encounterVoices imports this on entering Zombies, including muted
// runs. Install physics at module load, independent of the audio device.
installHydrants({zombiePace,stagger,repelTown,income,payout,payment});

// outbreak/washDaySound.js
var calls2 = [
  [
    [0.06, 311, 0],
    [0.15, 330, 0.65],
    [0.31, 494, 0.93],
    [0.4, 493, 0.65],
    [0.56, 659, 1],
    [0.64, 662, 0.92],
    [0.81, 589, 0.38],
    [0.87, 596, 0.67],
    [1.08, 494, 0.7],
    [1.27, 488, 0.32],
    [1.39, 446, 0]
  ],
  [
    [0.23, 263, 0],
    [0.33, 329, 0.8],
    [0.42, 332, 0.68],
    [0.59, 492, 1],
    [0.72, 494, 0.95],
    [0.97, 371, 0.6],
    [1.13, 369, 0.23],
    [1.2, 383, 0.53],
    [1.41, 329, 0.78],
    [1.66, 330, 0.47],
    [2.06, 320, 0]
  ]
];
var tau11 = 2 * Math.PI;
var span2 = 2.4;
function curves(side) {
  const pitch = new Float32Array(241), voice2 = new Float32Array(241), cloth = new Float32Array(241);
  const notes = calls2[side];
  pitch.fill(notes[0][1]);
  for (let j = 1; j < notes.length; j++) {
    const [start, from, v] = notes[j - 1], [end4, to, w2] = notes[j];
    for (let i = Math.round(100 * start); i <= Math.round(100 * end4); i++) {
      const t = i / 100, u = Math.max(0, (t - start) / (end4 - start)), bend2 = u * u * (3 - 2 * u);
      pitch[i] = (from + (to - from) * bend2) * (1 + 8e-3 * Math.sin((side ? 32 : 37) * t) * Math.min(1, t));
      voice2[i] = 0.099 * (v + (w2 - v) * bend2);
    }
  }
  for (const [at, duration, level] of [
    [0.02, 0.34, 0.09],
    [0.49, 0.52, 0.12],
    [0.8, 0.23, 0.16],
    [1.23, 0.28, 0.21],
    [1.37, 0.19, 0.098],
    [1.58, 0.4, 0.065],
    [1.92, 0.48, 0.04]
  ]) {
    const first = Math.round(at * 100), n = Math.round(duration * 100);
    for (let i = 0; i < n; i++) {
      const u = i / n, puff = Math.min(1, u * 3, (1 - u) * 1.5);
      cloth[first + i] += level * puff * (0.68 + 0.32 * Math.sin(tau11 * (4 - u) * u));
    }
  }
  return { pitch, voice: voice2, cloth };
}
function peg(ctx) {
  const rate6 = 16e3, clip = ctx.createBuffer(1, rate6 * 0.11, rate6), a = clip.getChannelData(0);
  let seed = 116;
  for (const [at, level] of [[0, 0.16], [0.018, 0.064]]) {
    for (let i = 0; i < rate6 * 0.085; i++) {
      const t = i / rate6, x2 = tau11 * 920 * t, air2 = (seed = Math.imul(seed, 1664525) + 1013904223 | 0) / 2147483648;
      a[i + at * rate6] += level * Math.min(1, i / 8) * (Math.sin(x2) * Math.exp(-84 * t) + 0.65 * Math.sin(2.265 * x2) * Math.exp(-143 * t) + air2 * Math.exp(-335 * t));
    }
  }
  return clip;
}
function washDaySound(ctx, output, noise) {
  let clips, game, voice2;
  const quiet = () => game && (game.state !== "wave" || game.coop?.paused || game.coop?.waiting || game.coop?.localDown);
  function fade() {
    if (!voice2) return;
    const now = ctx.currentTime;
    if (now < voice2.end) {
      voice2.gain.setTargetAtTime(0, now, 7e-3);
      for (const src of voice2.sources) src.stop(now + 0.035);
    }
    voice2 = null;
  }
  function update(g, audible) {
    game = g;
    if (voice2 && (!audible || quiet() || voice2.run !== g.runStats || voice2.world !== g.world || ctx.currentTime >= voice2.end)) fade();
  }
  function play(pan, count) {
    if (quiet() || !(count >= 2) || voice2 && ctx.currentTime < voice2.end) return;
    clips ??= {
      peg: peg(ctx),
      calls: [curves(0), curves(1)],
      vowel: ctx.createPeriodicWave?.(new Float32Array([0, 0, -0.19, 0]), new Float32Array([0, 1, 0, 0.064]))
    };
    const at = ctx.currentTime, bus = ctx.createGain(), sources2 = [];
    const gate = 0.75 * Math.max(-1, Math.min(1, Number.isFinite(pan) ? pan : 0));
    bus.gain.value = 1 + 0.022 * Math.min(count - 2, 8);
    bus.connect(output);
    for (const [i, curve] of clips.calls.entries()) {
      const t = at + 0.11 * i, side = i ? 1 : -1;
      const stereo = ctx.createStereoPanner?.(), out = stereo ?? bus;
      if (stereo) {
        stereo.pan.setValueAtTime(gate + 0.12 * side, t);
        for (const [dt, x2] of [
          [0.35, 0.28 * side],
          [0.63, 0.42 * side],
          [0.88, 0.86 * side],
          [1.35, gate * 0.49 + 0.21 * side],
          [1.86, -0.63 * side],
          [2.39, 0.24 * side]
        ])
          stereo.pan.linearRampToValueAtTime(x2, t + dt);
        stereo.connect(bus);
      }
      const snap = ctx.createBufferSource(), call = ctx.createOscillator(), air2 = ctx.createBufferSource();
      snap.buffer = clips.peg;
      snap.playbackRate.value = i ? 0.86 : 1;
      snap.connect(out);
      snap.start(t);
      const volume = ctx.createGain(), fold = ctx.createGain(), filter = ctx.createBiquadFilter();
      if (clips.vowel) call.setPeriodicWave(clips.vowel);
      call.frequency.setValueCurveAtTime(curve.pitch, t, span2);
      volume.gain.setValueCurveAtTime(curve.voice, t, span2);
      call.connect(volume).connect(out);
      call.start(t);
      call.stop(t + span2);
      air2.buffer = noise;
      air2.loop = true;
      air2.playbackRate.value = i ? 0.78 : 0.91;
      filter.type = "lowpass";
      filter.Q.value = -2;
      filter.frequency.setValueAtTime(1170, t);
      filter.frequency.linearRampToValueAtTime(2250, t + 0.88);
      filter.frequency.linearRampToValueAtTime(720, t + 1.35);
      fold.gain.setValueCurveAtTime(curve.cloth, t, span2);
      air2.connect(filter).connect(fold).connect(out);
      air2.start(t, i * 0.37);
      air2.stop(t + span2);
      sources2.push(snap, call, air2);
    }
    voice2 = { sources: sources2, gain: bus.gain, end: at + 0.11 + span2, run: game?.runStats, world: game?.world };
  }
  return { play, update, fade };
}

// One pressure knock and a spray tail on the existing encounter bus.
// Reuse its noise buffer and play one voice for the entire fan.
function waterBlast(ac,bus,noise,pan,level){
 const t=ac.currentTime,out=ac.createGain(),stereo=ac.createStereoPanner?.();
 out.gain.value=level;
 if(stereo){stereo.pan.value=pan;out.connect(stereo);stereo.connect(bus);}
 else out.connect(bus);
 const thud=ac.createOscillator(),kick=ac.createGain();
 thud.frequency.setValueAtTime(158,t);
 thud.frequency.exponentialRampToValueAtTime(43,t+.14);
 kick.gain.setValueAtTime(0,t);
 kick.gain.linearRampToValueAtTime(.46,t+.006);
 kick.gain.exponentialRampToValueAtTime(.001,t+.19);
 thud.connect(kick).connect(out);thud.start(t);thud.stop(t+.2);
 const jet=ac.createBufferSource(),filter=ac.createBiquadFilter(),spray=ac.createGain();
 jet.buffer=noise;
 filter.type='lowpass';filter.Q.value=.4;
 filter.frequency.setValueAtTime(6200,t);
 filter.frequency.exponentialRampToValueAtTime(760,t+.56);
 spray.gain.setValueAtTime(0,t);
 spray.gain.linearRampToValueAtTime(.64,t+.012);
 spray.gain.linearRampToValueAtTime(.22,t+.07);
 spray.gain.linearRampToValueAtTime(.38,t+.13);
 spray.gain.exponentialRampToValueAtTime(.001,t+.57);
 jet.connect(filter).connect(spray).connect(out);jet.start(t);jet.stop(t+.58);
 return ()=>{if(ac.currentTime<t+.58)out.gain.setTargetAtTime(0,ac.currentTime,.007);};
}

// The listener is shared with ordinary enemy cues. The original clips
// are prepared by the donor only when the first clothespin springs.
export function washAudio(ac,bus,noise){
 const player=washDaySound(ac,bus,noise);
 let seen,heard=0,fadeJet;
 function stop(){
  player.fade();fadeJet?.();fadeJet=null;
 }
 function play(w,nav,warm){
  const prior=heard;heard=w.event;
  if(!warm||w.phase!=='playing'||nav?.soloPaused){fadeJet?.();fadeJet=null;}
  else if((nav?.map===2||nav?.map===101)&&heard>prior){
   for(let i=w.events.length-1;i>=0;i--){
    const e=w.events[i];
    if(e.seq<=prior||w.time-e.at>.35)break;
    if(e.kind!==hydrantCue||e.at>w.time+.001||Math.round(e.at*20)<(w.eventFloor||0))continue;
    const p=w.players.find(a=>a.id===w.localId);
    if(!p||!(p.hp>0)||p.away)break;
    const x=e.x-p.x,z=e.z-p.z,d=Math.hypot(x,e.y-p.y,z),yaw=w.yaw||0;
    if(!(d<35&&Number.isFinite(yaw)&&e.tier>0))break;
    const pan=.82*(x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(1,d);
    fadeJet?.();
    fadeJet=waterBlast(ac,bus,noise,pan,(1+.045*Math.min(6,e.tier-1))/(1+.08*d));
    break;
   }
  }
  const q=nav?.solo&&nav.garden,who=q?.who,hit=q?.washSound;
  if(!who||w.phase!=='playing'||!who.running||nav.soloPaused){player.fade();return;}
  player.update(who,true);
  if(!hit||hit===seen)return;
  seen=hit;
  if(warm&&hit.at<=w.time&&w.time-hit.at<.35)player.play(hit.pan,hit.count);
 }
 return {play,stop};
}
