// Outbreak ambience and soundscape. Everything here belongs to one
// listener. Never advance a gait, change an actor or consume gameplay RNG.
import {plant, sequence, transparent} from '../solid/matter.js';
import {state as scene} from '../state.js';
import {eases, byBlock} from '../ways.js';
import {rushSole} from './rainVoice.js';
import {vergeStrength} from './verge.js';

const skies = new WeakMap();
export function outdoorVoices(ctx, sky) { skies.set(ctx, sky); }

const clamp = x => Math.max(0, Math.min(1, x));
function swell(g) {
  if (g.wave > 4 || !(g.pending > 0 || g.zombiesAlive > 1)) return 0;
  return (.46 + .065 * g.wave) * clamp(g.time / 1.65) * clamp((60 - g.time) / 6);
}
function silent(a, time) {
  return a.dead || a.entry || a.special || a.boss || a.repulse || a.frozenUntil > time;
}
function approach(a, dx, dz, d) {
  if (a.approach != null) return a.approach * a.effort;
  if (!a.step || !a.effort || !Number.isFinite(a.yaw)) return 0;
  return clamp(-(dx*Math.sin(a.yaw) + dz*Math.cos(a.yaw))/Math.max(.1, d)) * a.effort;
}

// Outbreak foot and scrape. Print the weight transfer and trailing grit
// into the missed forefoot itself. One boot drags, the other plants hard.
// Keep the wet toe lift from rushSole, and never add a second live source.
function* pursuitSole(ctx,index,wet){
  const clip=yield* rushSole(ctx,index,wet),pcm=clip.getChannelData(0);
  const rate=clip.sampleRate,tau=2*Math.PI,random=sequence(7253+index*79);
  const edge=.009+.008*random(),start=Math.round(edge*rate);
  const root=85+21*random(),pad=142+43*random();
  let low=0,fast=0,phase=0,body=0,weight=.17,heel=.108;
  const fall=Math.exp(-1/(rate*.032)),roll=Math.exp(-1/(rate*.019));
  for(let i=0;i<pcm.length;i++){
    if(i&&!(i%1024))yield;
    const t=(i-start)/rate;
    if(t<0){pcm[i]*=.82;continue;}
    const grain=random()*2-1;
    fast+=.71*(grain-fast);
    low+=.13*(fast-low);
    const drag=clamp((t-.034)/.04)*clamp((.18-t)/.08);
    const scuff=(fast-low)*drag*(index?.091:.035)*(.73+.27*Math.sin(224*t));
    const step=weight*Math.sin(phase)+heel*Math.sin(body)+scuff;
    pcm[i]=.82*pcm[i]+step*Math.min(1,(pcm.length-i-1)/96);
    phase+=tau*(root-440*t)/rate;body+=tau*(pad-585*t)/rate;
    weight*=fall;heel*=roll;
  }
  return clip;
}
// Same three throat registers as infectedVoices.person.
function registerOf(a) {
  const build = Math.round((a.build ?? .5)*1000);
  return build < 331 ? 2 : build < 668 ? 1 : 0;
}
function tempo() {
  const w = scene.outbreak;
  if (w?.players) for (const p of w.players) if (p.id === w.localId) return 1 - .26*vergeStrength(p);
  return 1;
}

export function streetChorus(ctx, output, listener, source, pool, streetAnswer, master) {
  let dogAt, chorusAt, heelAt, next, wave, state, sn, cs, air, random;
  let answerAt, index, count, strength, previous, earY;
  let bake, baking;
  const compact = typeof detail === 'number' && detail < 1 || typeof pointer !== 'undefined' && pointer.touch;
  const rand = (a, b) => a + (b - a) * random();
  const voices = [], last = [0, 0, 0], soles = [];
  const mass = new Float32Array(8), rank = new Float32Array(8), mouths = new Array(8);
  const outdoor = pool(12, () => {
    const stereo = byBlock(ctx.createStereoPanner()), trim = ctx.createGain(), tone = byBlock(ctx.createBiquadFilter());
    tone.type = 'lowpass';
    tone.Q.value = .62;
    tone.connect(trim).connect(stereo);
    return {stereo, trim, tone};
  });
  function obstruction(dx, dy, dz, range) {
    const hit = scene.outbreakNav?.trace?.(listener[0], earY, listener[1], dx, dy, dz, range);
    return !hit ? 0 : plant(hit.mat) ? .32 : transparent(hit.mat) ? .55 : 1;
  }
  function prepare(wet) {
    if (!bake) {
      if (wet > .08 && !soles[2]) baking = 2;
      else if (!soles[0]) baking = 0;
      else if (wet > .08 && !soles[3]) baking = 3;
      else if (!soles[1]) baking = 1;
      else return;
      bake = pursuitSole(ctx, baking & 1, baking >= 2);
    }
    const result = bake.next();
    if (result.done) { soles[baking] = result.value; bake = null; }
  }

  // Return the slot only after its last automation has stopped. Disconnect
  // silent panners so a quiet street costs no per-sample filter work.
  function retire(i) {
    const v = voices[i];
    v.stereo.disconnect();
    v.node = v.actor = null;
    v.until = 0;
    voices[i] = voices[voices.length - 1];
    voices.pop();
  }
  function set(param, value, t, initial) {
    if (initial) {
      param.cancelScheduledValues(0);
      param.value = value;
    } else param.setTargetAtTime(value, t, .036);
    return value;
  }
  function place(v, t, initial) {
    const p = v.kind === 'chorus' ? v.actor.p : null;
    const dx = (p ? p[0] : v.x) - listener[0], dz = (p ? p[1] : v.z) - listener[1];
    const dy = p && earY != null ? (p.floor ?? v.actor.y ?? 0) + (v.actor.mouth ?? 1.68) - earY :
      v.heel && earY != null ? v.height - earY : v.dy;
    const d = Math.sqrt(dx*dx + dy*dy + dz*dz), r = Math.max(.1, d);
    const side = .87 * (dx*cs - dz*sn) / r, rear = clamp((dx*sn + dz*cs) / r);
    const range = d + v.depth;
    // Recheck a moving mouth after a turn around cover or a grid edit.
    // The sky bus already handles shelter around the listener.
    if (p && earY != null && (initial || t >= v.traceAt &&
        (v.revision !== scene.outbreakNav?.grid?.revision ||
         (listener[0]-v.x)**2 + (listener[1]-v.z)**2 > 4 ||
         (dx-v.dx)**2 + (dy-v.dy)**2 + (dz-v.dz)**2 > 4))) {
      v.block = obstruction(dx, dy, dz, d);
      v.x = listener[0]; v.z = listener[1];
      v.dx = dx; v.dy = dy; v.dz = dz;
      v.revision = scene.outbreakNav?.grid?.revision;
      v.traceAt = t + .24;
    }
    const gain = v.heel ? v.power : v.power * (1-.73*v.block) / (.78 + .034 * range);
    const hz = v.heel ? v.cutoff * (1 - .44 * rear) : v.cutoff * (1-.68*v.block) * (1 - .36 * rear) / (1 + .024 * range);
    if (initial || Math.abs(side - v.pan) > .006) v.pan = set(v.stereo.pan, side, t, initial);
    if (initial || Math.abs(gain - v.gain) > .01 * gain) v.gain = set(v.trim.gain, gain, t, initial);
    if (initial || Math.abs(hz - v.hz) > .015 * hz) v.hz = set(v.tone.frequency, hz, t, initial);
    return range;
  }
  function play(clip, power, x, z, dy, rate, cutoff, t, kind, actor, depth = 0, age = 0) {
    if (!clip) return;
    const v = outdoor(Infinity);
    if (!v) return;
    v.kind = kind; v.heel = kind === 'heel'; v.fading = false;
    v.x = x; v.z = z; v.dy = dy; v.actor = actor; v.depth = depth;
    if(v.heel)v.height=earY+dy;
    v.power = power; v.cutoff = cutoff; v.block = 0;
    const range = place(v, t, true);
    v.stereo.connect(v.heel ? output : air);
    v.start = t + Math.max(0, range / 343 - age);
    v.end = v.start + clip.duration / rate;
    v.node = source(clip, v.tone, rate);
    v.node.start(v.start);
    voices.push(v);
    return v;
  }

  // Outbreak soundscape.heel. The full shoe mixer has already picked
  // its two clearest contacts. Keep one softer roll from the missed feet,
  // at the actual plant and corrected for the age of the snapshot.
  function heels(g, t, wet) {
    const grid = scene.outbreakNav?.grid;
    if (!grid?.ray || earY == null || !soles.length) return;
    let shoe, best = 0, load = 0;
    for (const a of g.actors) {
      if (!a.landed || a.d >= 12 || silent(a, g.time)) continue;
      load++;
      if (a.heardAt != null && t - a.heardAt < .092) continue;
      const score = (.93+.17*a.effort+.43*(a.approach||0)) / (1+.31*a.d);
      if (score > best) { best = score; shoe = a; }
    }
    if (!shoe) return;
    const a = shoe, x = a.p[0], z = a.p[1], y = a.p.floor ?? a.y;
    // Give the hard heel its own transient. At a sprint, alternate the
    // spacing of the softer contacts instead of filling every free tick.
    heelAt = t + (compact ? .21 : .11) + .05*(a.plant & 1) + .046*(1-a.effort) + .009*Math.min(4, load-1);
    const dx = x - listener[0], dz = z - listener[1], dy = y + .08 - earY;
    const d = Math.sqrt(dx*dx + dy*dy + dz*dz);
    if (!(d < 12)) return;
    const block = a.block ?? obstruction(dx, dy, dz, d);
    const reach = clamp((12-d)/5) * clamp(2-3*block) * Math.min(1, 4.5/d);
    if (!reach) return;
    const ground = grid.ray(x, y+.18, z, 0, -1, 0, .45, false);
    if (!ground) return;
    const m = ground.m, grass = m === 2 || m === 3 || m === 59;
    const watered = wet > .08 && m !== 48 && !grid.ray(x, y+.18, z, 0, 1, 0, 14, false);
    const weak=a.weak||0;
    const take = a.bad ? Number(weak>0) : (Math.floor((a.style ?? .5)*79) + a.plant) & 1;
    const key = watered ? 2 : 0;
    const clip = soles[key + take] || soles[key] || soles[0];
    if (!clip) return;
    const rate = (.92 - .17*(a.build ?? .5) + .047*a.effort - .04*weak) * tempo() / (a.scale || 1);
    const level = .68 * (.93 + .17*a.effort - .18*weak) / (1 + .31*d);
    const pressure=.67+.22*(a.approach||0);
    const power = level * reach * (m === 48 ? .56 : grass ? .83 : 1) * pressure / Math.sqrt(1 + .62*(load-1));
    play(clip, master*power*(1-.73*block), x, z, dy, rate, 420 + 7700*(1-.86*block)/(1+.073*d),
      t, 'heel', null, 0, a.stepAge);
  }

  // Pick an occupied street, then a distinct answering mouth. A compact
  // group crossing the edge of an octant still counts as one approach.
  // Only do this on a call, never once per frame for every zombie.
  function choose(g) {
    mass.fill(0); rank.fill(0);
    const lastRegister = previous && registerOf(previous);
    for (const a of g.actors) {
      if (silent(a, g.time)) continue;
      const dx = a.p[0] - listener[0], dz = a.p[1] - listener[1];
      const d = a.d ?? Math.sqrt(dx*dx + dz*dz);
      if (!(d > .1 && d < 74)) continue;
      const lane = Math.floor(Math.atan2(dx, dz)*4/Math.PI + 8.5) & 7;
      const weight = (1 + .86*approach(a, dx, dz, d)) / (1 + .055*d);
      mass[lane] += weight;
      const score = previous && registerOf(a) !== lastRegister ? weight*1.24 : weight;
      if (a === previous || score <= rank[lane] || a.swung || g.voices?.some(v=>v.actor===a)) continue;
      let busy = false;
      for (const v of voices) if (v.actor === a) { busy = true; break; }
      if (!busy) { rank[lane] = score; mouths[lane] = a; }
    }
    let best = 0, caller;
    for (let i = 0; i < 8; i++) {
      const a = mouths[i];
      if (!a) continue;
      let score = rank[i] + mass[i] + .5*(mass[(i+7)&7] + mass[(i+1)&7]);
      if (previous) {
        const x = previous.p[0] - listener[0], z = previous.p[1] - listener[1];
        const dx = a.p[0] - listener[0], dz = a.p[1] - listener[1];
        const dot = (x*dx + z*dz) / Math.max(.01, Math.sqrt((x*x + z*z)*(dx*dx + dz*dz)));
        score *= 1 + 1.31*(1-dot);
      }
      if (score > best) { best = score; caller = a; }
    }
    mouths.fill(null);
    return caller;
  }

  // One image-source return for the leading cry on a wet street. Verify
  // that the reflecting part of the facade still exists after a breach.
  function reflection(lead, clip, rate, dx, dy, dz, t, wet) {
    const grid = scene.outbreakNav?.grid;
    if (!grid?.ray || earY == null || wet <= .08) return;
    const x = listener[0], z = listener[1], across = Math.abs(dx) < Math.abs(dz);
    const u = across ? (dx > 0 ? -1 : 1) : 0, v = across ? 0 : (dz > 0 ? -1 : 1);
    const wall = grid.ray(x, earY, z, u, 0, v, 27, false);
    if (!(wall?.d > 1)) return;
    const h = wall.d, k = h - dx*u - dz*v;
    const mx = dx + 2*k*u, mz = dz + 2*k*v, path = Math.sqrt(mx*mx + dy*dy + mz*mz);
    const r = path*h/(h+k);
    const hit = grid.ray(x, earY, z, mx/path, dy/path, mz/path, r+.15, false);
    if (!hit || Math.abs(hit.d-r) > .14 || plant(hit.m)) return;
    const scatter = hit.m === 48 || hit.m === 46 ? .32 : transparent(hit.m) ? .76 : 1;
    const power = lead.power * (1-.73*lead.block) * .46*scatter*wet;
    const echo = play(clip, power, x+mx, z+mz, dy, rate, 3410/(1+.024*path), t, 'echo', lead.actor, lead.depth);
    if (echo) {
      echo.revision = grid.revision;
      echo.wallX = x + mx*r/path; echo.wallY = earY + dy*r/path; echo.wallZ = z + mz*r/path;
      echo.u = u; echo.v = v;
    }
  }
  function breached(v) {
    const grid = scene.outbreakNav?.grid;
    if (v.revision === grid?.revision) return false;
    v.revision = grid?.revision;
    return !grid?.ray?.(v.wallX-.12*v.u, v.wallY, v.wallZ-.12*v.v, v.u, 0, v.v, .24, false);
  }

  function phrase(g, t, clips, wet) {
    const a = choose(g);
    if (!a) { count = 0; previous = null; chorusAt = Math.max(chorusAt, t + .62); return; }
    const dx = a.p[0] - listener[0], dz = a.p[1] - listener[1];
    const dy = earY == null ? 0 : (a.p.floor ?? a.y ?? 0) + (a.mouth ?? 1.68) - earY;
    const d = Math.sqrt(dx*dx + dy*dy + dz*dz);
    const rush = approach(a, dx, dz, d) * clamp(1-d/22);
    let answered = false;
    if (!count) {
      const progress = g.total ? clamp(1 - g.pending/g.total) : 0;
      strength = Math.max(swell(g), 1 - (1-.23*progress)/Math.sqrt(g.wave), rush);
      count = 1 + Math.floor(2.8*strength + random());
      answered = streetAnswer?.(g, t);
      index = answered ? 1 : 0;
      chorusAt = t + rand(5.2, 8.6)*(1-.64*strength);
    }
    if (!answered) {
      const register = registerOf(a);
      last[register] = (last[register] + 1 + Math.floor(random()*2)) % 3;
      const clip = clips('voice'+register, last[register], 16000);
      const power = (.27 + .21*strength) / (1+.39*index);
      const dark = clamp(((scene.roundShade ?? (scene.night ? 1 : .54))-.54)/.46);
      const depth = rand(15, 26) + 4*index - 6*rush;
      const pitch = (.902 + .193*(a.style ?? .5)) / Math.max(.5, a.scale ?? 1);
      const rate = (rand(.66, .94) + .1*rush - .05*dark) * pitch * tempo();
      const cutoff = (2360 + 1850*rush) * (1-.16*wet);
      const voice = play(clip, power, 0, 0, dy, rate, cutoff, t, 'chorus', a, depth);
      if (voice && !index && voice.block < 1) reflection(voice, clip, rate, dx, dy, dz, t, wet);
      previous = a;
      index++;
    }
    answerAt = t + rand(.29, .68) * (1-.34*rush);
    if (index >= count) { count = 0; previous = null; }
  }
  function reset() {
    // The parent owns and stops all sources, including future arrivals.
    while (voices.length) retire(voices.length-1);
    outdoor.reset();
    state = wave = previous = null;
    last.fill(0);
  }
  function update(g, t, sine, cosine, nearD, lone, clips) {
    if (!ctx.createStereoPanner) return;
    sn = sine; cs = cosine; earY = g.earY ?? scene.streetLens?.at?.y;
    if (!state) {
      random = sequence(g.audioSeed);
      dogAt = t + rand(4, 9);
      next = heelAt = t;
      if (!air) {
        air = ctx.createGain();
        air.gain.value = master;
        air.connect(skies.get(ctx) || output);
      }
    }
    const changed = state !== g.state || wave !== g.wave;
    const live = g.state === 'wave', pack = g.wave % 5 === 0;
    const walking = live && !pack && !g.boss && g.actors?.length;
    const singing = walking && !lone;
    if (changed) {
      wave = g.wave; state = g.state;
      chorusAt = t + rand(1.6, 2.7);
    }
    if (changed || !singing) { count = 0; previous = null; }
    for (let i = voices.length-1; i >= 0; i--) {
      const v = voices[i];
      if (t >= v.end) { retire(i); continue; }
      if (v.fading) continue;
      if (v.kind !== 'dog' && (!(v.heel ? walking : singing) || changed || v.actor && silent(v.actor, g.time) ||
          v.kind === 'echo' && breached(v))) {
        if (v.start > t) { v.node.stop(); retire(i); continue; }
        v.trim.gain.setTargetAtTime(0, t, .022);
        v.end = Math.min(v.end, t+.11);
        v.node.stop(v.end);
        v.fading = true;
      } else if (!v.heel || t < v.start+.15) place(v, t, false);
    }
    const wet = clamp(scene.rainRate || 0);
    if (walking && nearD < 12 && ctx.createBuffer && scene.outbreakNav?.grid?.ray) prepare(wet);
    if (walking && nearD < 12 && t >= heelAt) heels(g, t, wet);
    if (singing && !g.warning && t >= (count ? answerAt : chorusAt)) phrase(g, t, clips, wet);
    if (t < next) return;
    next = t + .14;
    const focus = g.warning ? .66 : .36*clamp(1 - nearD/11);
    eases(air.gain, master*(1-focus), t, focus > .08 ? .09 : .34);
    if ((!live && state !== 'break') || t < dogAt) return;
    if (!pack && !(state === 'break' && (wave+1)%5 === 0)) {
      const az = rand(0, Math.PI*2), r = rand(36, 57);
      play(clips('distantDogs', Math.floor(random()*3), 22050), rand(.21, .31),
        listener[0] + r*Math.cos(az), listener[1] + r*Math.sin(az), 0, rand(.89, 1.06), 3700, t, 'dog');
    }
    dogAt = t + rand(16, 37);
  }
  return {update, reset};
}
