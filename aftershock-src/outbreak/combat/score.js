// Last Ride Out's score, chase phrases, countdown and rescue motifs.
// This file runs from Aftershock's existing ambience clock and shares
// its output device. Every instrument is silent until a Zombies run.
import {zombieMap} from '../../games/entry.js';
import {byBlock} from '../../ways.js';
import {compactStreet} from '../cast/deviceLayout.js';
import {gunTakes} from './gunTakes.js';
var slamAt = 0.2;
var beat = 0.28;
var stringsAt = slamAt + 4 * beat;
var unit2 = (x2) => Math.max(0, Math.min(1, x2));
function swell(g) {
  if (g.wave > 4 || !(g.pending > 0 || g.zombiesAlive > 1)) return 0;
  return (0.46 + 0.065 * g.wave) * unit2(g.time / 1.65) * unit2((60 - g.time) / 6);
}
var run2 = [12, 7, 14, 15, 14, 12, 15, 14];
function busy(g){return g.boss||g.downTime||g.coop||g.party?.smoking||g.party?.strength||g.carillon?.pulse;}
function chaseScore(ctx, output, strike2) {
  const tail = [];
  let bus, side, world, step, low, pan, rest2, previous, again = 0;
  function stop3() {
    if (bus) bus.gain.setTargetAtTime(0, ctx.currentTime, 0.016);
    bus = side = null;
    tail.length = 0;
  }
  function reset() {
    stop3();
    again = 0;
  }
  function update(g, cue) {
    if (bus && (g.world !== world || cue.advance || cue.critical || busy(g))) stop3();
  }
  function play(g, at, beat2, root) {
    if (!bus && (at < again || !(g.speed > 2) || g.actors.length < 3 || busy(g))) return false;
    if (bus && at - previous > 0.55) {
      stop3();
      return false;
    }
    previous = at;
    let nearest = Infinity, front3 = Infinity, x2 = 0, z2 = 0, n = 0;
    for (const a of g.actors) {
      if (a.dead) continue;
      const dx = a.p[0] - g.p[0], dz2 = a.p[1] - g.p[1], d2 = dx * dx + dz2 * dz2;
      if (d2 > 14 * 14) continue;
      const d3 = Math.sqrt(d2);
      nearest = Math.min(nearest, d3);
      if (rest2 && bus || a.entry || a.repulse || a.frozenUntil > g.time || !(a.gait?.walk > 0.5) || !(a.gait.forward > 0.25) || !(d3 > 0.1) || (bus ? !tail.includes(a.id) : d3 > 9) || dx * Math.sin(a.yaw) + dz2 * Math.cos(a.yaw) > -0.38 * d3 || !g.nav?.clear(g.self,a.at)) continue;
      if (!bus) tail.push(a.id);
      x2 += dx / d3;
      z2 += dz2 / d3;
      n++;
      front3 = Math.min(front3, d3);
    }
    if (bus && rest2) {
      if (nearest < 4.5 || rest2 === 5) {
        stop3();
        return false;
      }
      if (rest2 === 1) {
        side?.pan.setTargetAtTime(0, at, 0.18);
        strike2(bus, 0, 0.067, false, at);
      }
      rest2++;
      return true;
    }
    if (n < 3 || x2 * x2 + z2 * z2 < (0.6 * n) ** 2 || !bus && front3 > 5.5 || bus && step === 10) {
      stop3();
      return false;
    }
    const bearing = (x2 * Math.cos(g.yaw) - z2 * Math.sin(g.yaw)) / n;
    if (!bus) {
      world = g.world;
      low = front3;
      step = rest2 = 0;
      pan = bearing;
      again = at + 5;
      bus = ctx.createGain();
      bus.connect(output());
      side = ctx.createStereoPanner?.();
      if (side) {
        side.pan.value = 0.69 * bearing;
        side.connect(bus);
      }
    }
    low = Math.min(low, front3);
    if (Math.abs(bearing) > Math.abs(pan)) pan = bearing;
    if (step >= 2 && nearest >= Math.max(5.6, low + 2.4) && g.speed > 2) {
      side?.pan.setTargetAtTime(-0.74 * pan, at, 0.084);
      strike2(side ?? bus, 7, 0.078, false, at);
      rest2 = 1;
      again = at + 6;
      return true;
    }
    side?.pan.setTargetAtTime(0.69 * bearing, at, 0.048);
    const accent = beat2 === 0 || beat2 === 3 || beat2 === 6;
    if (accent) strike2(bus, root, 0.079, true, at);
    strike2(side ?? bus, run2[step++ % 8], 0.073, true, at + (accent ? 0.108 : 0));
    return true;
  }
  return { reset, update, play };
}

// outbreak/rescueScore.js
var steps = [7, 12, 14, 15];
var noPeers = [];
function rescueScore(ctx, master, strike2) {
  let bus, run3, home2, world, over, down, dead, subject, stage, roomQuiet;
  let beatAt = 0, stepAt = 0, quietUntil = 0, noticeAt = 0;
  const friends = /* @__PURE__ */ new Map();
  function hush() {
    if (bus) bus.gain.setTargetAtTime(0, ctx.currentTime, 0.014);
    bus = null;
  }
  function play(pitch, gain, delay = 0, stopped2 = false) {
    if (!bus) {
      bus = ctx.createGain();
        bus.connect(master);
    }
    strike2(bus, pitch, gain, stopped2, ctx.currentTime + 8e-3 + delay);
  }
  function answer(scale) {
    play(0, 0.09 * scale, 0, true);
    play(4, 0.099 * scale);
    play(7, 0.08 * scale, 0.125);
    play(12, 0.079 * scale, 0.31);
  }
  return (g, audible) => {
    const now = ctx.currentTime, s3 = g.runStats, c3 = g.coop;
    if (run3 !== s3) {
      hush();
      run3 = s3;
      home2 = world = g.world;
      friends.clear();
      over = down = dead = roomQuiet = false;
      subject = null;
      stage = -1;
      beatAt = stepAt = quietUntil = noticeAt = 0;
    }
    if (!s3 || g.state === "menu" || g.state === "paused") {
      hush();
      return false;
    }
    if (c3) roomQuiet = c3.paused || c3.waiting;
    const hear = audible && !roomQuiet;
    if (g.state === "over") {
      if (!hear || !over) hush();
      if (!over && hear && g.health === 0 && !s3.victory && !s3.teamVictory) {
        play(3, 0.111, 0.112);
        play(2, 0.087, 0.392);
        play(-5, 0.094, 0.708);
        play(0, 0.065, 0.708, true);
        play(-12, 0.107, 1.21, true);
        play(0, 0.087, 1.21);
      }
      over = true;
      return false;
    }
    const wasDown = down, wasDead = dead, moved = world !== g.world;
    world = g.world;
    const me = c3?.players?.find((p) => p.id === c3.id);
    dead = !!me?.dead;
    down = !dead && g.downTime > 0 && (g.state === "down" || !!c3?.localDown);
    let near, notice;
    for (const p of c3?.peers || noPeers) {
      if (p.id === c3.near) near = p;
      const before = friends.get(p.id);
      let event;
      if (p.down && !before) event = "down";
      else if (before && !p.down) event = p.dead ? "lost" : p.health > 0 ? "saved" : null;
      if (event && (!notice || p === subject)) notice = { event, close: p === subject };
      friends.set(p.id, !!p.down);
    }
    const target = down ? g : near, progress = target?.revive || 0;
    const index = progress > 0 ? Math.min(3, Math.floor(progress * 4)) : -1;
    const rise = index >= 0 && (target !== subject || index > stage);
    if (!progress || target !== subject) stage = -1;
    stage = Math.max(stage, index);
    subject = target;
    if (!hear) {
      hush();
      quietUntil = 0;
      return false;
    }
    if (down !== wasDown || dead !== wasDead) {
      hush();
      beatAt = now;
      quietUntil = 0;
      if (down) {
        play(2, 0.077);
        play(-5, 0.079, 0.173);
      } else if (dead) {
        play(-5, 0.078);
        play(0, 0.091, 0.245, true);
      } else if (wasDown && g.health > 0) {
        answer(1);
        quietUntil = now + 0.72;
      }
    }
    if (down && now >= beatAt) {
      const gain = progress ? 0.076 : 0.109;
      play(-12, gain, 0, true);
      play(-5, 0.59 * gain, 0.145, true);
      beatAt = now + 0.48 + 0.084 * Math.min(5, g.downTime);
    }
    if (rise && now >= stepAt) {
      play(steps[index], 0.092, 0, true);
      stepAt = now + 0.15;
    }
    if (!down && !dead && !progress && now >= quietUntil) {
      const warning = !!g.boss?.boss?.signal;
      if (notice && (notice.close || now >= noticeAt && !warning)) {
        hush();
        noticeAt = now + 0.65;
        if (notice.event === "saved") {
          answer(notice.close && !warning ? 0.92 : 0.49);
          if (notice.close) quietUntil = now + 0.66;
        } else if (notice.event === "lost") {
          play(-5, 0.054);
          play(0, 0.072, 0.245, true);
        } else {
          play(2, 0.06);
          play(-5, 0.057, 0.173);
        }
      } else if (moved && !g.quest?.recording && !warning) {
        hush();
        play(world === home2 ? 7 : 0, 0.05);
        play(world === home2 ? 0 : 7, 0.047, 0.19);
      }
    }
    return down || dead || progress > 0 || now < quietUntil;
  };
}

// outbreak/score.js
var phrases = [
  { 0: 0, 3: -5, 5: 2, 6: 3 },
  { 0: 7, 2: 3, 5: 2, 7: -5 },
  { 0: 0, 3: -5, 5: 2, 6: 7, 7: 3 },
  { 1: 2, 3: -2, 4: -5, 7: 0 },
  { 0: 7, 3: 2, 6: 3 },
  { 0: -5, 3: 0, 4: 2, 6: -2 }
];
var releases2 = [
  { 0: 0, 3: -5, 5: 2, 6: 4, 9: 7, 11: 2, 12: 0 },
  { 0: 7, 3: 2, 5: 4, 6: 7, 12: 0 },
  { 0: 0, 3: -5, 5: 2, 6: 4, 8: 9, 9: 7, 12: 4 }
];
var home = { 0: 0, 3: -5, 5: 2, 6: 4, 8: 7, 10: 9, 11: 11, 12: 12, 16: 7, 19: 14, 20: 16, 22: 7, 24: 12 };
var harmony = { 0: -12, 6: -5, 8: -3, 12: 4, 16: 2, 20: 7, 24: 0 };
var bass = [0, -4, -5, -7];
var guardBass = [0, -1, -4, -5];
function pressure(g) {
  let closest = 0, crowd = 0;
  for (const a of g.actors) {
    if (a.dead) continue;
    const x2 = a.p[0] - g.p[0], z2 = a.p[1] - g.p[1], d2 = x2 * x2 + z2 * z2;
    if (d2 >= 22 * 22) continue;
    const weight = 1 - Math.sqrt(d2) / 22;
    closest = Math.max(closest, weight);
    crowd += weight;
  }
  return Math.min(1, 0.8 * closest + 0.16 * crowd);
}
function pulseCues() {
  let run3, chain = 0, critical = false, nextSecond = 3;
  const cue = {};
  return (g) => {
    const s3 = g.runStats;
    if (run3 !== s3) {
      run3 = s3;
      chain = 0;
      nextSecond = 3;
      critical = false;
    }
    const alive = !g.downTime && g.health > 0;
    cue.chain = alive && s3?.until > g.time && s3.chain >= 2 ? s3.chain : 0;
    cue.advance = !!cue.chain && cue.chain !== chain;
    cue.critical = alive && g.health < 28;
    cue.escaped = critical && alive && !cue.critical;
    cue.second = g.state === "break" && !g.quest?.returnClock && g.breakTime > 0 && g.breakTime <= 3 ? Math.ceil(g.breakTime) : 0;
    if (g.state === "wave") nextSecond = 3;
    cue.tick = cue.second > 0 && cue.second <= nextSecond && g.breakTime > cue.second - 0.5;
    if (cue.second) nextSecond = Math.min(nextSecond, cue.second - 1);
    chain = s3?.chain || 0;
    critical = cue.critical;
    return cue;
  };
}
var climb = [12, 15, 19, 24];
var high = [19, 22, 24, 26, 27];
function score(ctx, master, clips, trigger) {
  const { wire, pluck } = clips;
  let bus, level, next = 0, step = 0, heat = 0, state, round, lastTime, pausedAt;
  let complete = false, celebrate = false, beatAt = 0, accentAt = 0, pulses = 0;
  const listen = pulseCues(), rescue = rescueScore(ctx, master, strike2);
  const chase = chaseScore(ctx, output, strike2);
  function hush() {
    chase.reset();
    if (bus) bus.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
    bus = null;
    beatAt = pulses = 0;
  }
  function output() {
    if (!bus) {
      bus = ctx.createGain();
        bus.gain.value = level;
      bus.connect(master);
    }
    return bus;
  }
  function note(pitch, volume, muted = false, at = next) {
    if (pitch !== void 0) strike2(output(), pitch, volume, muted, at);
  }
  function strike2(output2, pitch, volume, muted, at) {
    const s3 = ctx.createBufferSource(), v = ctx.createGain();
    s3.buffer = muted ? pluck : wire;
    s3.playbackRate.value = 2 ** (pitch / 12);
    v.gain.value = volume;
    s3.connect(v).connect(output2);
    trigger(s3,at);
  }
  function respond(g, cue, now, closeClear) {
    const at = now + 8e-3;
    if (closeClear && !cue.tick) {
      note(-12, 0.083, true, at + 0.087);
      note(-5, 0.072, true, at + 0.261);
      note(0, 0.066, true, at + 0.49);
    }
    if (cue.tick) {
      note(7 - 5 * (cue.second - 1), 0.065 + 0.013 * (3 - cue.second), true, at);
      if (cue.second === 1) note(14, 0.072, true, at + 0.145);
    } else if (cue.escaped && !closeClear) {
      const sustained = pulses >= 2;
      if (sustained) {
        hush();
        note(0, 0.076, true, at);
        next = Math.max(next, now + 0.48);
      }
      note(-5, 0.061, false, at);
      note(4, 0.068, false, at + (sustained ? 0.185 : 0.105));
    } else if (cue.advance && now >= accentAt) {
      const n = cue.chain, pitch = n <= 5 ? climb[n - 2] : high[(n - 6) % 5];
      note(pitch, 0.097, true, at);
      if (n === 3 || n % 5 === 0) note(pitch - 12, 0.058, false, at + 0.065);
      accentAt = now + 0.09;
    } else if (g.finish && !cue.chain && !cue.critical && !closeClear && now >= accentAt) {
      // Give a single Precision or Close Call the same muted string as
      // a chain. Leave the 32 ms contact clear and yield to warning cues.
      note(g.finish === 2 ? 12 : -5, 0.072, true, at + 0.05);
      accentAt = now + 0.09;
    }
    if (!cue.critical) beatAt = pulses = 0;
    else if (state === "wave" && now >= beatAt) {
      note(-12, 0.094, true, at);
      note(-8, 0.058, true, at + 0.125 + 2e-3 * g.health);
      beatAt = now + 0.53 + 0.012 * g.health;
      pulses++;
    }
  }
  function update(g, audible) {
    const now = ctx.currentTime, won = !!g.quest?.complete;
    const cue = listen(g), rescuing = rescue(g, audible);
    if (rescuing || !audible || !g.running || g.coop?.paused || g.coop?.waiting || g.state !== "wave" && g.state !== "break") {
      hush();
      pausedAt ??= now;
      if (!audible) {
        complete = won;
        celebrate = false;
      }
      if (g.state === "over" || g.state === "menu") {
        state = null;
        complete = false;
        celebrate = false;
      }
      return;
    }
    if (pausedAt !== void 0) {
      next += now - pausedAt;
      pausedAt = void 0;
    }
    if (g.time < lastTime) {
      state = null;
      complete = false;
      celebrate = false;
    }
    lastTime = g.time;
    const haze = g.party?.strength || 0;
    const closeClear = state === "wave" && g.state === "break" && round === g.wave && pulses >= 2 && g.health > 0 && !haze;
    if (round !== g.wave || state !== g.state) {
      hush();
      state = g.state;
      round = g.wave;
      heat = 0;
      next = now + (round === 1 && state === "wave" && g.pending > 0 ? stringsAt : 3.02 / (1 - 0.24 * haze));
      accentAt = 0;
      if (!celebrate) step = 0;
    }
    if (won && !complete) {
      hush();
      step = 0;
      celebrate = true;
      next = Math.max(next, now + 0.46);
    }
    complete = won;
    const boss = g.boss?.boss, warning = !!boss?.signal;
    const target = (warning ? 0.26 : 1) * (1 - (celebrate ? 0.38 : 0.81) * Math.round(haze * 10) / 10);
    if (bus && level !== target) bus.gain.setTargetAtTime(target, now, warning ? 0.024 : 0.23);
    level = target;
    if (!warning && !celebrate && !g.downTime && haze < 0.65) {
      const solo = state === "wave" && cue.critical;
      if (solo && !pulses) hush();
      respond(g, cue, now, closeClear);
      if (solo) return;
    } else pulses = 0;
    chase.update(g, cue);
    if (next > now + 0.115) return;
    if (!celebrate && state === "break" && (step > 12 || g.breakTime < 0.65)) return;
    next = Math.max(now + 8e-3, next);
    if (celebrate) {
      note(home[step], 0.092);
      note(harmony[step], 0.055);
      next += 0.201;
      if (++step > 24) {
        celebrate = false;
        step = state === "break" ? 13 : 0;
        next += 1.15;
      }
    } else if (state === "break") {
      note(releases2[(round - 1) % releases2.length][step], step === 12 ? 0.061 : 0.05);
      if (step === 6 || step === 12) note(-5, 0.027);
      next += 0.32;
      step++;
    } else {
      const lift = swell(g), intensity = Math.max(lift, pressure(g));
      heat += (intensity - heat) * (intensity > heat ? 0.64 : 0.24);
      const beat2 = step % 8, bar = Math.floor(step / 8), root = (boss ? guardBass : bass)[bar % 4];
      if (!cue.advance && !cue.escaped && now >= accentAt && chase.play(g, next, beat2, root)) {
        next += lift > 0.32 ? beat : 0.39 - 0.104 * heat;
        step++;
        return;
      }
      if (haze < 0.65 && (bar % 4 === 0 || bar % 4 === 2 && (heat > 0.28 || boss))) {
        const phrase = phrases[(2 * (round - 1) + bar / 2) % phrases.length];
        note(phrase[beat2], 0.033 + 0.034 * heat);
      }
      if ((boss || heat > 0.17) && (boss || bar % 4 !== 3 || beat2 < 4)) {
        const accent = beat2 === 0 || beat2 === 3 || beat2 === 6;
        if (accent || (boss || heat > 0.68) && (beat2 === 2 || beat2 === 5) || boss?.phase === 2 && beat2 === 7)
          note(root + (accent ? 0 : 7), (0.024 + 0.067 * heat + (boss ? 0.027 : 0)) * (accent ? 1 : 0.53), true);
      }
      next += boss ? boss.phase === 2 ? 0.229 : 0.27 : lift > 0.32 ? beat : 0.39 - 0.104 * heat;
      step++;
    }
  }
  return { update };
}

var cues = { "fare": "cdn/value.c64957880c57111ff2087589c88fd5748941c901f8b22d68319e3f7b4fdc6fe0.mp3", "radio": "cdn/value.7040dca148edd599fd27023a53aceb61432bd4694111dbaeeaeb35679280402e.mp3", "snap": "cdn/value.821f52fb342d50649e3df294e60f9a4af15e9ddeb4c65e72dc2ac9d958a6fb18.mp3", "supper": "cdn/value.191d945fdc128f7760151bca7723a69289d1be1c8d9ada816c871efd2b57ba68.mp3", "surf": "cdn/value.e17df405c02ab0bef4411e3350910d5820f2f42323b19b52d407dd1efc18f850.mp3", "thorn": "cdn/value.3988209480d2d21b9270e83d355be8c25f8dc6498d399ef7bce6254429f96468.mp3" };
const scores={fare:1,thorn:1,snap:1,supper:1,surf:1,radio:1};
function windfallSound(ctx, master, clipFor, trigger) {
  const active = /* @__PURE__ */ new Set();
  const voices2 = /* @__PURE__ */ new Map(), ready2 = /* @__PURE__ */ new Map(), beats = {};
  let generation = 0;
  function load(kind) {
    if (typeof files==="undefined" || !ctx.decodeAudioData || !Object.hasOwn(cues, kind)) return;
    if (!voices2.has(kind)) {
      voices2.set(kind, files.bytes(cues[kind]).then((raw) => {
        return new Uint8Array(raw instanceof ArrayBuffer ? new Uint8Array(raw) : raw).buffer;
      }).then((bytes) => ctx.decodeAudioData(bytes)).then((buffer) => {
        ready2.set(kind, buffer);
        return buffer;
      }).catch(() => {
        voices2.delete(kind);
      }));
    }
    return voices2.get(kind);
  }
  let game, kit, world, loose5, next, fare = 0, thorn = 0;
  function quiet() {
    return game && (game.state !== "wave" && game.state !== "break" || game.coop?.paused || game.coop?.waiting || game.coop?.localDown);
  }
  function fade(groundOnly = false) {
    if (!groundOnly) generation++;
    for (const v of active) {
      if (groundOnly && !v.ground) continue;
      v.gain.setTargetAtTime(0, ctx.currentTime, 9e-3);
      v.source.stop(ctx.currentTime + 0.05);
      active.delete(v);
    }
  }
  function play(cue, kind, p, step = 3) {
    if (quiet() || !Object.hasOwn(scores, kind)) return;
    const clip = clipFor(kind+cue);
    if (!clip) return;
    if (cue === "land") load(kind);
    const now = ctx.currentTime, take2 = cue === "take", warn = cue === "warn";
    if (take2) fade();
    else if (cue === "expire" && p) fade(true);
    const source = ctx.createBufferSource(), volume = ctx.createGain();
    source.buffer = clip;
    let level = take2 ? 0.9 : cue === "land" ? 0.88 : warn ? 0.84 - 0.1 * step : 0.74;
    source.playbackRate.value = warn ? (p ? 1.21 : 0.96) - 0.08 * step : cue === "expire" && !p ? 0.79 : 1;
    source.connect(volume);
    const stereo = p && game?.p && ctx.createStereoPanner?.();
    if (stereo) {
      const x2 = p[0] - game.p[0], z2 = p[1] - game.p[1], d2 = Math.hypot(x2, z2), yaw = game.yaw;
      stereo.pan.value = 0.77 * (x2 * Math.cos(yaw) - z2 * Math.sin(yaw)) / Math.max(1, d2);
      level /= 1 + 0.021 * Math.max(0, d2 - 5);
      volume.connect(stereo).connect(master);
    } else volume.connect(master);
    volume.gain.value = level;
    const v = { source, gain: volume.gain, ground: !!p };
    active.add(v);
    source.onended = () => active.delete(v);
    trigger(source,now);
    if (take2) {
      let speak = function(buffer) {
        if (!buffer || generation !== ticket || quiet() || ctx.currentTime - now > 1.2) return;
        const speaker = ctx.createBufferSource(), gain = ctx.createGain();
        speaker.buffer = buffer;
        gain.gain.value = 1.34;
        speaker.connect(gain).connect(master);
        const voice2 = { source: speaker, gain: gain.gain, ground: false };
        active.add(voice2);
        speaker.onended = () => active.delete(voice2);
        trigger(speaker,Math.max(now + 0.135, ctx.currentTime));
      };
      const ticket = generation;
      if (ready2.has(kind)) speak(ready2.get(kind));
      else load(kind)?.then(speak);
    }
  }
  function countdown(kind, left, last, hear) {
    if (left > 4) return 4;
    const step = Math.ceil(left);
    if (!last && left > 0.5) return step;
    if (step >= last) return last;
    if (hear) play(step ? "warn" : "expire", kind, null, step);
    return step;
  }
  function update(g, audible) {
    game = g;
    const hear = audible && !quiet();
    if (!hear || world !== g.world || kit !== g.windfalls) fade();
    world = g.world;
    if (kit !== g.windfalls) {
      kit = g.windfalls;
      fare = thorn = 0;
      for (const k in beats) beats[k] = 0;
    }
    if (!kit) return;
    const { drop, timers } = kit;
    if (drop !== loose5) {
      loose5 = drop;
      next = 4;
    }
    if (drop) {
      const left = drop.until - g.time, step = left > 5 ? 4 : left > 2.5 ? 3 : left > 1 ? 2 : 1;
      if (step < next) {
        if (hear && left > 0) play("warn", drop.kind, drop.p, step);
        next = step;
      }
    }
    const fighting = hear && g.state === "wave";
    if (fare || timers.fare) fare = countdown("fare", timers.fare, fare, fighting);
    if (thorn || timers.thorn) thorn = countdown("thorn", timers.thorn, thorn, fighting);
    for (const k of ["snap", "supper", "surf", "radio"]) {
      if (beats[k] || timers[k]) beats[k] = countdown(k, timers[k], beats[k], fighting);
    }
  }
  return { update, play, fade };
}

// Host and guest snapshots can replace every object in a frame. The score
// follows stable survivor and attacker identities, never the packet object.
const treats=['fare','thorn','snap','supper','surf','radio'];
function adapter(){
 const g={world:{},actors:[],runStats:{chain:0,until:0},p:[0,0],running:true,
  windfalls:{drop:null,timers:{}},party:{strength:0}};
 const group={players:[],peers:[]},mates=new Map(),targets=new Map();
 const guard={boss:{signal:false,phase:1}};
 let seenKills,lastTime;
 return (s,w,p)=>{
  const now=w.time;
  g.time=now;g.self=p;g.p[0]=p.x;g.p[1]=p.z;g.yaw=w.yaw||0;
  g.nav=s.outbreakNav;g.health=p.hp;g.speed=(s.step||0)*4.7;
  g.revive=p.revive||0;g.carillon=w.carillon;
  g.downTime=p.hp>0?0:Math.max(0,p.downUntil-now);
  g.state=w.phase==='lost'?'over':g.downTime>0?'down':w.phase==='break'?'break':'wave';
  // Last Ride Out stores the completed wave through the break. Aftershock
  // increments early. The distinction matters to the release chord.
  g.wave=Math.max(1,w.wave-(w.phase==='break'?1:0));
  g.pending=w.left;g.breakTime=Math.max(0,w.nextWave-now);
  // partyItems.strength follows Velvet Verge. Taffy affects movement
  // alone and must leave the score and the critical heartbeat audible.
  const verge=p.vergeTicks||0;
  g.party.smoking=verge>900;
  g.party.strength=unit2(Math.min((900-verge)*.05*.85,verge*.025));
  const stats=g.runStats;
  // Enter the original chain accent only on a fresh local finish.
  // Ready and opening grace can extend a deadline with no new kill.
  // Keep the runStats object stable through every received checkpoint.
  const streak=p.roundChain;
  if(p.kills>seenKills&&now-p.killAt<=.35){
   stats.chain=streak?.chain??((p.killAt<=stats.until?stats.chain:0)+p.kills-seenKills);
   stats.until=streak?.until??(p.killAt+2.4);
  }else if(stats.chain&&streak?.chain===stats.chain)stats.until=streak.until;
  if(stats.until<now||p.hp<=0)stats.chain=0;
  seenKills=p.kills;
  group.id=p.id;group.players.length=group.peers.length=0;
  group.near=0;group.localDown=g.downTime>0;
  let distance=2.6;
  for(const q of w.players){
   if(q.away)continue;
   let a=mates.get(q.id);
   if(!a)mates.set(q.id,a={id:q.id});
   a.health=q.hp;a.down=q.hp<=0&&q.downUntil>now;a.dead=q.hp<=0&&!a.down;
   a.revive=q.revive||0;
   group.players.push(a);
   if(q===p)continue;
   group.peers.push(a);
   if(a.down){
    const d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);
    if(q.rescuer===p.id||d<distance&&(!g.nav?.clear||g.nav.clear(p,q))){
     group.near=q.id;distance=q.rescuer===p.id?-1:d;
    }
   }
  }
  if(mates.size>group.players.length)for(const [id,a] of mates)if(!group.players.includes(a))mates.delete(id);
  g.coop=g.nav?.solo&&group.peers.length===0?null:group;
  g.actors.length=0;g.boss=null;
  let pressureDistance=1e4;
  for(const e of w.enemies){
   if(!(e.hp>0)||e.dead)continue;
   let a=targets.get(e.id);
   if(!a)targets.set(e.id,a={id:e.id,p:[e.x,e.z],gait:{forward:1,walk:0}});
   if(now!==lastTime){
    const dx=e.x-a.p[0],dz=e.z-a.p[1],d=dx*dx+dz*dz;
    a.gait.walk=d>.00003&&d<5?1:0;
    if(a.gait.walk)a.yaw=Math.atan2(dx,dz);
   }
   a.at=e;a.p[0]=e.x;a.p[1]=e.z;a.entry=!!e.falling;
   a.frozenUntil=e.iceTicks>0?now+e.iceTicks*.05:e.frozenUntil||0;g.actors.push(a);
   const dx=e.x-p.x,dy=e.y-p.y,dz=e.z-p.z;
   pressureDistance=Math.min(pressureDistance,dx*dx+dy*dy+dz*dz);
   if(e.kind===6){
    guard.boss.signal=!!(w.guardCode&8);guard.boss.phase=w.guardCode&16?2:1;g.boss=guard;
   }
  }
  if(targets.size>g.actors.length)for(const [id,a] of targets)if(!g.actors.includes(a))targets.delete(id);
  g.nearest=Math.sqrt(pressureDistance);g.zombiesAlive=g.actors.length;
  const f=g.windfalls;
  const item=w.pickups?.find(p=>p.kind>=4&&p.kind<=9);
  if(item){
   if(f.drop?.id!==item.id)f.drop={id:item.id,p:[0,0]};
   f.drop.kind=treats[item.kind-4];f.drop.p[0]=item.x;f.drop.p[1]=item.z;f.drop.until=item.until;
  }else f.drop=null;
  for(const id of treats)f.timers[id]=(w.gifts?.[id]||0)*.05;
  lastTime=now;
  return g;
 };
}

function performanceMix(ctx,out,noise,bank){
 const volume=ctx.createGain(),live=new Set();
 // The source game uses .44 at the master. This game's shared limiter
 // follows a .862 master, so .51 feeds the same nominal level into it.
 volume.gain.value=.51;
 volume.connect(out);
 const adapt=adapter(),clip=bank.clip;
 let closed=false;
 function trigger(src,at){
  if(closed||live.size>=32){src.onended?.();src.disconnect();return false;}
  live.add(src);
  const done=src.onended;
  src.onended=()=>{live.delete(src);src.disconnect();done?.();};
  src.start(at);return true;
 }
 const music=score(ctx,volume,{wire:clip('wire'),pluck:clip('pluck')},trigger);
 const gifts=windfallSound(ctx,volume,clip,trigger);
 let bed,tone,drone,chirp=0,seed=116;
 let seen=-1,lastDrop,lastHp,lastHurt,lastPlacement,lastEvent=0;
 let nextInjury=0,take2=0;
 const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 function retire(){
  if(closed)return;
  closed=true;gifts.fade();
  const t=ctx.currentTime;
  volume.gain.setTargetAtTime(0,t,.009);
  for(const src of live)try{src.stop(ctx.state==='running'?t+.05:t);}catch{}
  live.clear();
 }
 function one(b,rate,at,gain=1,pan=0){
  if(!b)return;
  const src=ctx.createBufferSource(),v=ctx.createGain();src.buffer=b;
  src.playbackRate.value=rate;v.gain.value=gain;
  src.connect(v);
  if(pan&&ctx.createStereoPanner){
   const side=ctx.createStereoPanner();side.pan.value=pan;v.connect(side).connect(volume);
  }else v.connect(volume);
  trigger(src,at);
 }
 function toneShot(type,from,to,duration,level,delay=0,cutoff=1200){
  const hiss=type==='noise',src=hiss?ctx.createBufferSource():ctx.createOscillator();
  const gain=ctx.createGain(),filter=byBlock(ctx.createBiquadFilter()),t=ctx.currentTime+delay;
  if(hiss){src.buffer=noise;src.loop=true;}
  else{src.type=type;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+duration);}
  filter.type='lowpass';filter.frequency.value=cutoff;
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(level,t+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(gain).connect(volume);
  if(trigger(src,t))src.stop(t+duration+.015);
 }
 function pinwheel(leg) {
      const win = leg === 3, f = [293.66, 369.99, 440, 587.33][leg];
      toneShot("noise", 0, 0, 0.12, 0.15, 0, 4900);
      toneShot("sine", win ? 188 : f * 0.48, win ? 42 : f * 1.49, win ? 0.63 : 0.24, win ? 0.3 : 0.115, 0.012, 1600);
      const notes = win ? [1, 1.25, 1.5, 2, 2.5, 2] : [1, 1.5, 2];
      notes.forEach((n, i) => {
        const t = i * 0.062 + (leg === 0 ? 0.115 : 0), hz3 = f * n;
        toneShot("triangle", hz3 * 1.018, hz3, win ? 0.56 : 0.31, 0.105, t, 3500);
        toneShot("sine", hz3 * 2.006, hz3 * 2, 0.24, 0.04, t + 0.014, 5200);
      });
      if (win) toneShot("sine", f / 2, f / 2, 0.83, 0.16, 0.31, 1e3);
    }
 // The original fallback is used only if the device cannot start the
 // sample worker in time. It is routed and retired with this same mix.
 function alternate(clear,heavy){
  if(clear){
   for(const [hz,t] of [[330,0],[440,.16],[660,.16]]){
    toneShot('sine',hz,hz*.998,1.65,.17,t);
    toneShot('sine',hz*2.03,hz*2,.37,.052,t,1800);
   }
  }else{
   toneShot('sine',146,41,.84,.42);
   for(const [i,hz] of [196,185,123].entries())toneShot('triangle',hz,hz*.94,1.45,.21,i*.18,530);
   if(heavy)for(const t of [.52,.83])toneShot('triangle',109,32,.65,.42,t,260);
  }
 }
 function wave(g,ending){
  const first=!ending&&g.wave===1,heavy=!ending&&g.wave>1&&g.wave%5===1;
  const t=ctx.currentTime;
  const announcement=clip(ending?'ending':first?'intro':'opening');
  if(!announcement)return alternate(ending,heavy);
  one(announcement,first?1:1-.24*g.party.strength,t);
  if(!ending){
   one(clip('impact'),1,t+(first?slamAt:.04));
   if(heavy)one(clip('impact'),.76,t+.81);
   toneShot('sine',98,36,1.32,heavy?.42:.31,.06,280);
   toneShot('sine',116,39,.73,heavy?.38:.26,.79);
   [220,233.08,311.13].forEach((hz,i)=>toneShot('sawtooth',hz,hz*1.012,2.05,.072,.1+i*.09,760));
   toneShot('sine',440,435.5,1.75,.075,.25,1350);
  }
  toneShot('noise',0,0,.29,.17,.035,ending?3100:970);
 }
 function injury(lost,pan){
  if(!(lost>0)||ctx.currentTime<nextInjury||!bank.has('injury'))return;
  const t=ctx.currentTime,power=Math.min(1,lost/25);
  nextInjury=t+.07;
  const src=ctx.createBufferSource(),gain=ctx.createGain(),side=ctx.createStereoPanner?.();
  src.buffer=clip('injury');
  src.playbackRate.value=1.06-.12*power+.018*(take2++%3-1);
  gain.gain.value=(.53+.38*power)*(side?1:Math.SQRT1_2);
  src.connect(gain).connect(side??volume);
  if(side){
   side.pan.value=.6*pan;side.pan.setTargetAtTime(0,t+.014,.022);side.connect(volume);
  }
  trigger(src,t);
 }
 function simmer(g,s){
  const t=ctx.currentTime;
  const liveWave=g.state==='wave',lift=liveWave?swell(g):0;
  const power=liveWave?Math.max(lift,unit2(1-g.nearest/22)):0;
  if(!drone&&liveWave&&bank.has('drone')){
   bed=ctx.createGain();bed.gain.value=0;bed.connect(volume);
   tone=byBlock(ctx.createBiquadFilter());tone.type='lowpass';tone.frequency.value=100;tone.Q.value=.62;
   tone.connect(bed);
   drone=ctx.createBufferSource();drone.loop=true;drone.buffer=clip('drone');drone.connect(tone);
   if(!trigger(drone,t)){drone=null;return;}
  }
  if(drone){
   bed.gain.setTargetAtTime(liveWave?.014+.133*power**1.6:0,t,liveWave?.35:.092);
   drone.playbackRate.setTargetAtTime((.96+.21*power)*(1-.29*g.party.strength),t,.52);
   tone.frequency.setTargetAtTime(79+305*power**2,t,.36);
   if(g.state==='over'){drone.stop(t+.45);drone=null;}
  }
  // Meridian's evening insects stay ashore. The ship already has its
  // own directional sea, wind, hull and engine sounds.
  if(g.state!=='over'&&s.game!==5&&s.night&&t>=chirp&&bank.has('chirp0')&&g.health>=28&&!g.boss){
   chirp=t+(.55+.8*random())/(s.storm?.7:.94);
   const level=(.046+.048*random())*(s.storm?.57:1)*(.15+.42*(s.exposed??1));
   one(clip(random()<.5?'chirp0':'chirp1'),.89+.18*random(),t,level,random()*1.56-.78);
  }
 }
 // The two slightly detuned lines of the original Verge music.
 const notes=[220,329.63,415.3,246.94,293.66,369.99,493.88,329.63];
 let chime=0,note=0;
 function vergeMusic(g){
  const haze=g.party.strength,t=ctx.currentTime;
  if(!haze||t<chime||g.state==='over'||g.state==='down')return;
  chime=t+1.36;
  const f=notes[note++%notes.length];
  for(const side of [-1,1]){
   const bell=ctx.createOscillator(),env=ctx.createGain();
   env.gain.value=0;env.connect(volume);
   bell.frequency.value=f+side*.72;
   bell.frequency.linearRampToValueAtTime(f*.992+side*.23,t+3.2);
   env.gain.linearRampToValueAtTime(.033*haze,t+.39);
   env.gain.exponentialRampToValueAtTime(1e-4,t+3.2);
   bell.connect(env);
   if(trigger(bell,t))bell.stop(t+3.21);
  }
 }
 function update(s,w,p,entry){
  const g=adapt(s,w,p),first=seen<0;
  g.finish=0;
  if(first){seed=(w.seed^0x731c17)>>>0;chirp=ctx.currentTime+.55;}
  if(entry)wave(g,entry.clear);
  // Restored and repeated checkpoints must not play the same hit twice.
  const currentFrame=w.frame??Math.round(w.time*20);
  const hurtFrame=Math.round(p.hurtAt*20);
  const hurtAge=(currentFrame-hurtFrame)*.05;
  if(!first&&p.respawn===lastPlacement&&p.hp<lastHp&&
      hurtFrame>Math.round(lastHurt*20)&&p.attacker>=0&&hurtFrame>=(w.eventFloor??0)&&
      hurtAge>=0&&hurtAge<=.33&&p.hurtAt>=seen-.001){
   const e=p.attacker>0&&w.enemies.find(a=>a.id===p.attacker);
   const pan=e?Math.sin(Math.atan2(e.x-p.x,p.z-e.z)+g.yaw):0;
   injury(lastHp-p.hp,pan);
  }
  if(!first&&lastEvent!==w.event&&w.events){
   for(const e of w.events){
    const frame=Math.round(e.at*20),age=(currentFrame-frame)*.05;
    if(e.owner!==p.id||e.seq<=lastEvent||frame<(w.eventFloor??0)||
       age<0||age>.33||e.at<seen-.001)continue;
    if(e.kind!==141){
     // Require both the local kill receipt and the actual payment.
     // A predicted muzzle or replayed checkpoint cannot earn a note.
     if(p.respawn===lastPlacement&&p.hp>0&&currentFrame-frame<=3&&frame===Math.round(p.killAt*20)&&
        (e.kind===105&&p.awardKind===2||e.kind===104&&e.weapon===17&&p.awardKind===3))
      g.finish=p.awardKind;
     continue;
    }
    const pan=e.tier===1?Math.sin(Math.atan2(e.x-p.x,p.z-e.z)+g.yaw):0;
    injury(e.mat,pan);
    // Last Ride Out party.rescue calls sound.buy after the injury.
    toneShot('sine',440,880,.27,.28);
    toneShot('sine',660,1318,.3,.17,.08);
   }
  }
  lastHurt=p.hurtAt;lastHp=p.hp;lastPlacement=p.respawn;
  music.update(g,true);
  vergeMusic(g);
  gifts.update(g,true);
  const drop=g.windfalls.drop;
  if(drop&&drop.id!==lastDrop?.id&&drop.until-w.time>17.3)gifts.play('land',drop.kind,drop.p);
  // Expiry and collection can arrive in the very same packet. On collection
  // play only the reward, otherwise let the lost drop ring out where it lay.
  if(lastDrop&&!drop&&w.time-lastDrop.until<=.5&&
     !w.events?.some(e=>e.seq>lastEvent&&e.kind===131&&treats[e.mat-4]===lastDrop.kind)){
   gifts.play('expire',lastDrop.kind,lastDrop.p);
  }
  lastDrop=drop;
  if(!first&&lastEvent!==w.event&&w.events){
   for(const e of w.events){
    if(e.seq<=lastEvent||w.time-e.at>.33||e.at<seen-.001)continue;
    if(e.kind===134&&Number.isInteger(e.mat)&&e.mat>=0&&e.mat<=3)pinwheel(e.mat);
    if(e.kind===131&&treats[e.mat-4])gifts.play('take',treats[e.mat-4]);
    if(e.kind===132&&e.owner===p.id&&e.mat===8){
     toneShot('noise',0,0,.12,.22,0,4300);
     for(let i=0;i<6;i++)toneShot('noise',0,0,.36,.035+i*.022,.36+i*.14,730+i*190);
     toneShot('noise',0,0,1.48,.25,1.5,805);
    }
    if(e.kind===132&&e.owner===p.id&&e.mat>=1&&e.mat<=7){
     toneShot('noise',0,0,.19,.22,0,6200);
     for(const t of [.12,.39,.63]){
      toneShot('triangle',149,54,.11,.18,t,440);
      toneShot('noise',0,0,.085,.29,t+.019,990);
      toneShot('sine',291,502,.069,.071,t+.088);
     }
     toneShot('sine',362,1380,.082,.34,.91);
     toneShot('noise',0,0,.064,.3,.948,5200);
     toneShot('sine',1070,418,.16,.2,.95);
    }
   }
  }
  seen=w.time;lastEvent=w.event;
  simmer(g,s);
 }
 return {retire,update};
}

// Last Ride Out sound.js string(), identical to the worker instrument.
// A device that rejects audio workers still gets the real adaptive score.
// Each instrument is built on its own ambience tick only on that path.
function string(ctx, muted) {
  const rate6 = 16e3, n = rate6 * (muted ? 0.45 : 2.1), clip = ctx.createBuffer(2, n, rate6);
  const w2 = 2 * Math.PI * (muted ? 164.814 : 329.628);
  for (let ch = 0; ch < 2; ch++) {
    const data = clip.getChannelData(ch), side = ch * 2 - 1;
    for (let i = 0; i < n; i++) {
      const t = i / rate6, x2 = w2 * t + 0.13 * (1 - Math.exp(-t * 48)), env = Math.exp(-t * (muted ? 13 : 2.06));
      const ring2 = Math.sin(x2) + 0.32 * Math.sin(2.001 * x2 + side * 2.7 * t);
      const strike2 = 0.45 * Math.sin(3.006 * x2) + 0.19 * Math.sin(5.018 * x2 + side * 0.28);
      data[i] = Math.min(1, t * (muted ? 280 : 92), (n - 1 - i) / 640) * env * (0.69 * ring2 + strike2 * Math.exp(-t * (muted ? 27 : 9)) + 0.15 * Math.sin(x2 * 1.003 + side * 3.6 * t));
    }
  }
  return clip;
}

// Converted on first use and never copied twice. No synthesized sound or
// temporary worker is created for demolition, the splash screen or a mute.
function prepare(ctx,map){
 const clips={},baked={};
 const began=ctx.currentTime;
 const guns=gunTakes(ctx,compactStreet());
 let worker=null,attempts=0,next=0,completed=false;
 function stop(){
  const previous=worker;worker=null;
  if(previous)previous.terminate();
 }
 function warm(){
  // Outbreak stages its effects while the title is up. Reuse our
  // pre-round audio ticks, even while waiting for the first gesture.
  guns.warm();
  const now=ctx.currentTime;
  if(worker&&now>next+7)stop();
  if(worker||completed||attempts>=3||now<next)return;
  next=now+1.5;attempts++;
  try{
   const job=worker=new Worker('zombieStrings.js');
   job.onmessage=m=>{
    if(worker!==job)return;
    for(const name of Object.keys(m.data.clips))if(!baked[name])clips[name]=m.data.clips[name];
    if(m.data.done){completed=true;stop();}
   };
   job.onerror=()=>{if(job===worker)stop();};
   job.postMessage({city:map!==5,rate:ctx.sampleRate});
  }catch{stop();}
 }
 function clip(id){
  if(baked[id])return baked[id];
  const src=clips[id];
  if(!src)return;
  const a=ctx.createBuffer(src.channels.length,src.channels[0].length,src.sampleRate);
  for(let ch=0;ch<src.channels.length;ch++)a.getChannelData(ch).set(src.channels[ch]);
  baked[id]=a;delete clips[id];
  return a;
 }
 const has=id=>!!(clips[id]||baked[id]);
 function ready(){
  if(has('wire')&&has('pluck'))return true;
  if(worker&&ctx.currentTime-began<.48)return false;
  if(!has('pluck')){baked.pluck=string(ctx,true);return false;}
  baked.wire=string(ctx,false);return true;
 }
 return {ctx,map,warm,stop,clip,has,ready};
}
let bank,live,waiting,seed,id,stamp,advanceAt,lastTime,delay=0,frozen;
function stop(){
 if(live)live.retire();
 live=null;stamp=undefined;
}
function leave(){
 stop();bank?.stop();bank=waiting=frozen=null;delay=0;
}
export function reserveWave(s,clear){
 const w=s?.outbreak;
 if(!s?.zombies||!w||!zombieMap(s.game)||!s.sound)return false;
 // The presentation reports the phase once, often while the desktop is
 // still displaying "move to start" or the shared device is suspended.
 // Keep the intent through that hold, never through a new run or wave.
 waiting={seed:w.seed,wave:w.wave,clear,at:w.time,map:s.game,reset:s.resetTick,
   until:s.outbreakNav?.awaitingStart?0:Date.now()+750};
 return true;
}
export function survivalScore(s,ctx,bus,noise){
 if(!s?.zombies||!zombieMap(s.game)||!s.sound||s.opted===false||ctx.state==='closed'){
  if(bank||live||waiting)leave();
  return;
 }
 if(bank&&(bank.ctx!==ctx||bank.map!==s.game))leave();
 if(ctx.currentTime<delay)return;
 try{
  if(!bank)bank=prepare(ctx,s.game);
  bank.warm();
  const w=s.outbreak,nav=s.outbreakNav;
  const p=w?.players?.find(q=>q.id===w.localId);
  if(!w||p?.away||s.hidden||s.syncing||s.loading||s.playing||s.pendingReset||s.lobby||
     nav?.soloPaused||s.zExit&&nav?.solo){
   stop();waiting=null;return;
  }
  if(waiting&&(waiting.seed!==w.seed||waiting.wave!==w.wave||waiting.map!==s.game||
     waiting.reset!==s.resetTick||w.phase!==(waiting.clear?'break':'playing')||
     w.time-waiting.at>.75||w.time<waiting.at-.001))waiting=null;
  if(nav?.awaitingStart){stop();return;}
  if(waiting){
   const wall=Date.now();
   if(!waiting.until)waiting.until=wall+750;
   if(wall>=waiting.until)waiting=null;
  }
  if(!p||ctx.state!=='running'){
   stop();
   if(waiting&&p&&!waiting.waking&&(ctx.state==='suspended'||ctx.state==='interrupted')){
    waiting.waking=true;
    ctx.resume?.()?.catch?.(()=>{});
   }
   return;
  }
  if(!bank.ready())return;
  if(frozen){
   if(frozen.seed===w.seed&&frozen.time===w.time&&frozen.id===p.id&&
      frozen.reset===s.resetTick&&!p.bloomTicks&&w.phase!=='lost')return;
   frozen=null;
  }
  const now=ctx.currentTime;
  if(live&&(w.seed!==seed||p.id!==id||w.time<lastTime||s.resetTick!==stamp))stop();
  if(!live){
   if(w.phase==='lost')return;
   live=performanceMix(ctx,bus,noise,bank);seed=w.seed;id=p.id;stamp=s.resetTick;
   advanceAt=now;
  }
  // No endless pulse while disconnected or electing a new host. A solo
  // Bloom rescue deliberately holds the world clock during its countdown.
  if(w.time!==lastTime||p.bloomTicks||w.phase==='lost')advanceAt=now;
  if(now-advanceAt>.48){
   frozen={seed:w.seed,time:w.time,id:p.id,reset:s.resetTick};
   stop();waiting=null;
   return;
  }
  // Intro, strings and impact travel in one message. Later stings arrive
  // in a second message and may lag a frame on a loaded desktop.
  const entry=waiting&&(bank.has(waiting.clear?'ending':w.wave===1?'intro':'opening')||
    !bank.has('impact')||waiting.until-Date.now()<180)?waiting:null;
  if(entry)waiting=null;
  lastTime=w.time;
  live.update(s,w,p,entry);
 }catch(error){
  leave();delay=ctx.currentTime+2;
  if(typeof me!=='undefined'&&me?.builds)console.log('Survival audio cooling down',String(error));
 }
}
