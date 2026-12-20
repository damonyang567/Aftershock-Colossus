// Last Ride Out waveform generators. The running world never pays the
// cold cost of baking a four-second drone or a three-second stereo sting.
// Publish the first cue and voices before baking the rest of the bank.
var slamAt = 0.2;
var beat = 0.28;
var stringsAt = slamAt + 4 * beat;
var unit2 = (x2) => Math.max(0, Math.min(1, x2));
function openingCue(ctx) {
  const rate6 = 16e3, tau12 = 2 * Math.PI, clip = ctx.createBuffer(2, rate6 * 1.68, rate6);
  let seed = 116;
  for (let ch = 0; ch < 2; ch++) {
    const a = clip.getChannelData(ch), side = ch * 2 - 1;
    let air2 = 0;
    for (let i = 0; i < a.length; i++) {
      const t = i / rate6, u = t / slamAt, s3 = t - slamAt;
      const noise = (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2147483648 - 1;
      air2 += 0.28 * (noise - air2);
      if (s3 < 0) {
        const x2 = tau12 * t * (76 + 82 * u * u);
        a[i] = u * unit2(-s3 * 170) * (0.105 * Math.sin(x2) + 0.064 * Math.sin(2.04 * x2 + side * u) + 0.28 * air2);
      } else {
        const x2 = tau12 * 82.407 * s3 + 0.75 * (1 - Math.exp(-s3 * 48));
        const body = Math.sin(x2) + 0.52 * Math.sin(2 * x2) + 0.33 * Math.sin(3 * x2 + side * s3 * 4);
        const ring2 = Math.sin(6.027 * x2 + side * s3 * 7) + 0.53 * Math.sin(9.71 * x2);
        a[i] = unit2(s3 * 480) * (0.15 * body * Math.exp(-3.6 * s3) + 0.086 * ring2 * Math.exp(-6 * s3) + (0.29 * noise + 0.31 * air2) * Math.exp(-37 * s3));
      }
    }
    for (const [step, hz3, amp] of [[1, 246.94, 0.12], [2, 196, 0.145], [3, 164.81, 0.13]]) {
      const start = Math.round(rate6 * (slamAt + step * beat));
      for (let i = start; i < a.length; i++) {
        const t = (i - start) / rate6, x2 = tau12 * hz3 * t + 0.19 * (1 - Math.exp(-t * 39));
        a[i] += amp * unit2(t * 130) * Math.exp(-t * 6.3) * (Math.sin(x2) + 0.45 * Math.sin(2.007 * x2 + side * t * 5) + 0.23 * Math.sin(4.08 * x2) * Math.exp(-t * 22));
      }
    }
    for (let i = a.length - 1600; i < a.length; i++) a[i] *= (a.length - 1 - i) / 1600;
  }
  return clip;
}
function clearBell(ctx) {
  const rate6 = 16e3, clip = ctx.createBuffer(2, rate6 * 1.2, rate6);
  const notes = [
    [0, -1, 0.118, 0.132, -0.06],
    [0.095, 0, 0.161, 0.41, 0],
    [0.198, 7, 0.092, 0.35, 0],
    [0.226, 19, 0.063, 0.17, -0.31],
    [0.384, 14, 0.089, 0.19, 0.26],
    [0.472, 16, 0.113, 0.29, 0.17],
    [0.696, 12, 0.108, 0.28, -0.18]
  ];
  for (let ch = 0; ch < 2; ch++) {
    const a = clip.getChannelData(ch), side = ch * 2 - 1;
    for (const [at, pitch, gain, decay, pan] of notes) {
      const start = Math.round(rate6 * at), w2 = 2 * Math.PI * 164.814 * 2 ** (pitch / 12);
      for (let i = start; i < a.length; i++) {
        const t = (i - start) / rate6, x2 = w2 * t + 0.13 * (1 - Math.exp(-44 * t));
        const ring2 = Math.sin(x2) + 0.38 * Math.sin(2.003 * x2 + side * 3.1 * t);
        const tap2 = 0.52 * Math.sin(3.026 * x2) + 0.24 * Math.sin(5.14 * x2 + side * 0.27);
        const env = Math.min(1, t * 160, (a.length - 1 - i) / 2730) * Math.exp(-t / decay);
        a[i] += gain * (1 + side * pan) * env * (ring2 + tap2 * Math.exp(-19 * t));
      }
    }
  }
  return clip;
}
var rate2 = 16e3;
var tau4 = 2 * Math.PI;
var rand2 = (a, b) => a + (b - a) * Math.random();
var unit3 = (x2) => Math.min(1, Math.max(0, x2));
function sting(ctx) {
  const clip = ctx.createBuffer(2, rate2 * 3, rate2);
  const notes = [[0, 164.81, 0.17], [0.35, 155.56, 0.15], [0.79, 103.83, 0.17], [0.83, 110, 0.09]];
  for (let ch = 0; ch < 2; ch++) {
    const a = clip.getChannelData(ch), side = ch * 2 - 1;
    for (const [at, hz3, level] of notes) {
      const start = Math.round(at * rate2), step = tau4 * hz3 / rate2, fall = Math.exp(-1 / (rate2 * 0.61));
      let amp = level, bow = 0, phase = 0;
      for (let i = start; i < a.length; i++) {
        const t = (i - start) / rate2;
        phase += step * (1 + 27e-4 * Math.sin(28 * t + side * 0.6));
        bow += 26e-5 * (1 - bow);
        const edge3 = Math.sin(phase * 2.013 + side * t) + 0.39 * Math.sin(phase * 3.952);
        const strings2 = Math.sin(phase) + 0.54 * Math.sin(phase * 1.003 + side * 3.1 * t);
        a[i] += amp * unit3((i - start) / 84) * unit3((a.length - i) / 4400) * (bow * strings2 + (0.43 + 0.31 * (1 - bow)) * edge3);
        amp *= fall;
      }
    }
  }
  return clip;
}
function drum(ctx) {
  const clip = ctx.createBuffer(1, rate2, rate2), a = clip.getChannelData(0);
  let phase = 0, rumble = 0;
  for (let i = 0; i < a.length; i++) {
    const t = i / rate2;
    phase += tau4 * (43 + 91 * Math.exp(-24 * t)) / rate2;
    rumble += 0.063 * (rand2(-1, 1) - rumble);
    a[i] = unit3(i / 81) * Math.exp(-5.6 * t) * (0.49 * Math.sin(phase) + 0.18 * Math.sin(phase * 1.92) + rumble);
  }
  return clip;
}
function undertone(ctx) {
  const clip = ctx.createBuffer(2, 4 * rate2, rate2);
  for (let ch = 0; ch < 2; ch++) {
    const a = clip.getChannelData(ch);
    for (let i = 0; i < a.length; i++) {
      const x2 = tau4 * i / a.length, p = 176 * x2 + 0.32 * Math.sin(x2 * 3);
      a[i] = 0.41 * Math.sin(p) + 0.2 * Math.sin(2 * p) + 0.13 * Math.sin((263 + ch * 2) * x2) + 0.11 * Math.sin(3 * p + 0.6 * Math.sin(5 * x2 + ch)) + 0.076 * Math.sin((559 + ch) * x2);
    }
  }
  return clip;
}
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
function strings(ctx) {
  return { wire: string(ctx, false), pluck: string(ctx, true) };
}

const tau2=Math.PI*2;
const unit=unit2;
const rand=rand2;
const white=()=>2*Math.random()-1;
function sources(ctx, noise = white, limit2 = 24e3) {
  const rate6 = Math.min(ctx.sampleRate, limit2), frame2 = (t) => Math.round(t * rate6);
  function take2(duration, render3) {
    const clip = ctx.createBuffer(1, frame2(duration), rate6), a = clip.getChannelData(0);
    render3(a);
    let peak = 1e-3;
    for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]));
    for (let i = 0; i < a.length; i++) a[i] *= 0.94 / peak;
    return clip;
  }
  function rub(a, t, level, lo, hi, rise, decay) {
    const l = 1 - Math.exp(-tau2 * lo / rate6), h = 1 - Math.exp(-tau2 * hi / rate6);
    let fast = 0, slow = 0, smooth2 = 0, r = 1, v = level / Math.sqrt(h);
    const attack = Math.exp(-1 / (rise * rate6)), fall = Math.exp(-1 / (decay * rate6));
    const end4 = Math.min(a.length, frame2(t + 6 * decay));
    for (let i = frame2(t); i < end4; i++) {
      fast += h * (noise() - fast);
      slow += l * (fast - slow);
      smooth2 += h * (fast - slow - smooth2);
      a[i] += v * (1 - r) * smooth2;
      r *= attack;
      v *= fall;
    }
  }
  function mode(a, t, level, hz3, decay, sweep = 0) {
    let v = level, phase = 0;
    const end4 = Math.min(a.length, frame2(t + 7 * decay)), fall = Math.exp(-1 / (rate6 * decay));
    for (let i = frame2(t); i < end4; i++) {
      a[i] += v * Math.sin(phase);
      phase += tau2 * hz3 / rate6;
      hz3 += sweep / rate6;
      v *= fall;
    }
  }
  function boot() {
    return take2(0.34, (a) => {
      for (const [t, v] of [[0, 1], [0.092, 0.61]]) {
        rub(a, t, 1.1 * v, 610, 5100, 4e-4, 9e-3);
        rub(a, t + 4e-3, 1.36 * v, 62, 440, 14e-4, 0.028);
        mode(a, t + 8e-3, 0.56 * v, 107, 0.037, -390);
        for (const [hz3, gain, decay] of [[184, 0.41, 0.041], [367, 0.3, 0.028], [823, 0.23, 0.016], [1480, 0.12, 9e-3]]) {
          mode(a, t + 1e-3, gain * v, hz3, decay);
        }
      }
      rub(a, 0.127, 0.57, 370, 3070, 0.018, 0.037);
      rub(a, 0.163, 0.62, 540, 4900, 6e-4, 8e-3);
      mode(a, 0.164, 0.16, 367, 0.019);
    });
  }
  function injury() {
    return take2(0.244, (a) => {
      rub(a, 0, 0.88, 680, 4600, 6e-4, 9e-3);
      rub(a, 2e-3, 1.47, 145, 1350, 11e-4, 0.015);
      mode(a, 3e-3, 0.37, 287, 0.015, -1850);
      rub(a, 6e-3, 1.16, 57, 367, 28e-4, 0.032);
      mode(a, 8e-3, 0.78, 116, 0.038, -380);
      mode(a, 0.016, 0.5, 69, 0.044, -150);
      rub(a, 0.032, 0.39, 390, 2550, 0.013, 0.032);
      for (let i = frame2(0.21); i < a.length; i++) a[i] *= (a.length - 1 - i) / frame2(0.034);
    });
  }
  function call(index, insect) {
    const chatter = !insect && index % 3 === 1;
    const notes = insect ? 3 + index : chatter ? 6 + index : 2 + index % 3;
    const base = insect ? rand(3320, 4650) : chatter ? rand(1580, 2170) : rand(1940, 3050);
    const pulse = rand(21, 36);
    return take2(insect ? 2.26 : 1.54, (a) => {
      let t = 8e-3;
      for (let j = 0; j < notes; j++) {
        const duration = insect ? rand(0.126, 0.19) : chatter ? rand(0.032, 0.09) : rand(0.094, 0.232);
        const start = frame2(t), n = frame2(duration), pitch = base * rand(0.986, 1.014);
        const lift = chatter ? -0.44 : j % 2 ? -0.23 : 0.21, arc = chatter ? 0.34 : rand(0.12, 0.39);
        const strength = rand(0.62, 1) * (j ? 0.76 : 1);
        let phase = 0, rough = 0;
        const turn2 = rand(0.41, 0.8), bend2 = rand(0.09, 0.24) * (j % 2 ? 1 : -1);
        for (let i = 0; i < n && start + i < a.length; i++) {
          const u = i / n, s3 = i / rate6;
          const trill = insect ? 0.5 - 0.5 * Math.cos(tau2 * pulse * s3) : 0;
          rough += 0.082 * (white() - rough);
          const hook = bend2 * Math.tanh((u - turn2) * 12);
          const contour = insect ? 1 + 0.018 * trill : 1 + lift * (u - 0.38) + hook + arc * Math.sin(Math.PI * u) + 0.018 * Math.sin(181 * s3) + 0.015 * rough;
          phase += tau2 * pitch * contour / rate6;
          const env = insect ? trill * trill : (1 + 0.18 * Math.sin(143 * s3)) * (1.32 - 0.81 * u);
          const reed = chatter ? 0.31 * Math.sin(0.53 * phase) + 0.19 * white() : 0.042 * white();
          const edge3 = unit((a.length - start - i) / (0.012 * rate6));
          a[start + i] = strength * edge3 * Math.sin(Math.PI * u) * env * (Math.sin(phase) + (0.19 - 0.14 * u) * Math.sin(2 * phase) + reed);
        }
        t += duration + (insect ? rand(0.094, 0.159) : chatter ? rand(0.029, 0.063) : rand(0.042, 0.126));
      }
    });
  }
  return {boot,injury,call};
}
var rate4 = 22050;
var tau9 = 2 * Math.PI;
var frame = (t) => Math.round(t * rate4);
function ring(a, at, hz3, level, decay, rise = 1e-3) {
  const start = frame(at), end4 = Math.min(a.length, start + frame(decay * 7));
  const w2 = tau9 * hz3 / rate4, r = Math.exp(-1 / (rate4 * decay)), k = 2 * r * Math.cos(w2), attack = 1 / (rate4 * rise);
  let y = 0, next = level * r * Math.sin(w2);
  for (let i = start; i < end4; i++) {
    a[i] += y * Math.min(1, (i - start) * attack);
    const old = y;
    y = next;
    next = k * y - r * r * old;
  }
}
function bend(a, at, from, to, level, slide, decay) {
  const start = frame(at), end4 = Math.min(a.length, start + frame(decay * 7));
  const step = tau9 * to / rate4, slew = Math.exp(-1 / (rate4 * slide)), fall = Math.exp(-1 / (rate4 * decay));
  let extra2 = tau9 * (from - to) / rate4, x2 = 0;
  for (let i = start; i < end4; i++) {
    a[i] += level * Math.sin(x2) * Math.min(1, (i - start) / 26);
    x2 += step + extra2;
    extra2 *= slew;
    level *= fall;
  }
}
function air(a, at, span3, hz3, level, crest = 0.22) {
  const start = frame(at), n = frame(span3), w2 = tau9 * hz3 / rate4, r = Math.exp(-w2 * 0.31);
  const k = 2 * r * Math.cos(w2), drive = level * Math.sin(w2) * Math.sqrt(2 * (1 - r * r));
  let y = 0, z2 = 0, seed = start + Math.round(hz3);
  for (let j = 0; j < n && j + start < a.length; j++) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    const u = j / n, old = y;
    y = k * y - r * r * z2 + drive * (seed / 2147483648);
    z2 = old;
    a[j + start] += y * Math.min(u / crest, (1 - u) / (1 - crest));
  }
}
function strike(a, kind, t, f, v, d2) {
  if (kind === "snap") {
    air(a, t, 0.116, 2950, 0.82 * v, 0.09);
    ring(a, t, f, 0.78 * v, 0.034);
    bend(a, t + 0.018, 1.33 * f, 0.49 * f, 0.58 * v, 0.032, d2);
  } else if (kind === "supper") {
    ring(a, t, f, v, d2);
    ring(a, t + 2e-3, 2.49 * f, v * 0.52, d2 * 0.67);
    ring(a, t + 9e-3, 0.523 * f, v * 0.46, d2 * 0.6);
  } else if (kind === "surf") {
    bend(a, t, 0.44 * f, 1.24 * f, v, 0.052, d2);
    air(a, t, 0.083, 880, v * 0.57);
    for (const n of [0, 0.04]) ring(a, t + n, 158, v * 0.91, 0.026);
  } else if (kind === "radio") {
    air(a, t, 0.115, 1680, 0.45 * v);
    bend(a, t, 2.48 * f, f, 0.84 * v, 0.022, d2);
    ring(a, t + 0.043, 1.012 * f, 0.38 * v, d2 * 0.78);
  } else if (kind === "fare") {
    ring(a, t, f, v, d2);
    ring(a, t + 3e-3, f * 1.008, 0.43 * v, d2 * 0.82);
    ring(a, t, f * 2.67, 0.39 * v, d2 * 0.32);
    ring(a, t, f * 4.13, 0.21 * v, d2 * 0.11);
  } else if (kind === "thorn") {
    bend(a, t, f * 1.94, f, v, 0.021, d2);
    bend(a, t + 6e-3, f * 0.59, f * 1.48, 0.61 * v, 0.052, d2 * 0.86);
    bend(a, t, f * 5.1, f * 2.07, 0.43 * v, 0.033, d2 * 0.54);
    air(a, t, 0.11, 3600, 0.32 * v, 0.09);
  } else if (kind === "milk") {
    bend(a, t, f * 0.51, f, v, 0.017, d2);
    bend(a, t, f * 1.41, f * 2.02, 0.34 * v, 0.013, d2 * 0.51);
    ring(a, t + 0.012, 3.12 * f, 0.23 * v, d2 * 0.31);
    air(a, t, 0.044, 1510, 0.29 * v);
  } else {
    ring(a, t, f * 0.499, 0.51 * v, d2 * 1.2);
    ring(a, t, f, v, d2);
    ring(a, t, f * 1.195, 0.42 * v, d2 * 0.93);
    ring(a, t, f * 2.018, 0.51 * v, d2 * 0.56);
    ring(a, t, f * 2.704, 0.31 * v, d2 * 0.38);
    ring(a, t, f * 4.19, 0.23 * v, d2 * 0.17);
  }
}
var scores = {
  snap: { bass: 64, notes: [[0, 682], [0.072, 842], [0.149, 1053]], tick: 842 },
  supper: { bass: 53, notes: [[0, 528], [0.097, 792], [0.193, 1188]], tick: 792 },
  surf: { bass: 57, notes: [[0, 337], [0.058, 505], [0.11, 758]], tick: 505 },
  radio: { bass: 48, notes: [[0, 448], [0.077, 671], [0.178, 563]], tick: 563 },
  fare: { bass: 61.74, notes: [[0, 988], [0.068, 1480], [0.217, 1245], [0.285, 1976]], tick: 1245 },
  thorn: { bass: 46.25, notes: [[0, 370], [0.137, 523], [0.187, 740]], tick: 370 },
  milk: { bass: 73.42, notes: [[0, 587], [0.093, 880], [0.167, 1175], [0.222, 1319], [0.268, 1760]], tick: 880 },
  bell: { bass: 41.2, notes: [[0, 329.63], [0.255, 987.77]], tick: 493.88 }
};
function shimmer(a, kind, t, pitch, level) {
  const { notes } = scores[kind];
  for (const [at, f] of notes) {
    const hz3 = f * pitch;
    strike(a, kind, t + at, hz3, level, kind === "bell" ? 0.31 : 0.134);
    ring(a, t + at + 0.058, hz3 * 2.004, level * 0.33, 0.129, 0.035);
    ring(a, t + at + 0.117, hz3 * 3.01, level * 0.18, 0.102, 0.046);
  }
}
function render(ctx, kind, cue) {
  const take2 = cue === "take", length2 = frame({ land: 1.08, take: 1.81, warn: 0.29, expire: 0.59 }[cue]);
  const clip = ctx.createBuffer(take2 ? 2 : 1, length2, rate4), a = clip.getChannelData(0);
  const { bass: bass2, tick, notes } = scores[kind];
  if (take2) {
    air(a, 0, 0.078, 1850, 0.52, 0.042);
    air(a, 0, 0.235, 270, 0.47, 0.066);
    bend(a, 0, 286, bass2, 0.97, 0.019, 0.182);
    bend(a, 4e-3, 458, bass2 * 2, 0.58, 0.029, 0.136);
    bend(a, 0.017, 216, bass2 * 3, 0.28, 0.037, 0.109);
    strike(a, kind, 6e-3, notes[0][1] * 0.74, 0.42, 0.092);
    if (kind === "fare") strike(a, kind, 0.079, 1480, 0.31, 0.09);
    if (kind === "milk") for (let i = 1; i < 4; i++) strike(a, kind, 0.042 * i, 440 + i * 220, 0.24, 0.058);
    if (kind === "bell") air(a, 0.012, 0.32, 3250, 0.13, 0.52);
    if (kind === "thorn") bend(a, 0.064, 1470, 101, 0.31, 0.043, 0.085);
    for (const [at, f] of notes) strike(a, kind, 0.024 + at, f, 0.39, 0.078);
    shimmer(a, kind, kind === "milk" ? 0.79 : 0.94, 0.75, 0.06);
    ring(a, 0.91, 2 * bass2, 0.16, 0.191, 0.021);
  } else if (cue === "land") {
    air(a, 0, 0.38, 2770, 0.081, 0.46);
    bend(a, 0, bass2 * 2, bass2 * 8, 0.16, 0.063, 0.104);
    shimmer(a, kind, 0.054, 1, 0.205);
  } else if (cue === "warn") {
    strike(a, kind, 0, tick, 0.26, 0.055);
    if (kind !== "bell") strike(a, kind, kind === "fare" ? 0.074 : 0.114, notes[0][1], 0.18, 0.038);
    ring(a, 0, bass2 * 3, 0.13, 0.037);
  } else {
    strike(a, kind, 0, tick * 0.75, 0.19, 0.069);
    bend(a, 0.043, notes[0][1] * 0.74, bass2 * 2, 0.18, 0.084, 0.113);
    air(a, 0.032, 0.29, 930, 0.057, 0.25);
  }
  if (take2) {
    const b = clip.getChannelData(1);
    let low = 0, wall = 0;
    for (let i = 0; i < a.length; i++) {
      low += 8e-3 * (a[i] - low);
      a[i] = Math.tanh(1.28 * (a[i] - low));
      wall += 0.53 * (a[i] - wall);
      b[i] = wall;
    }
    for (let i = a.length - 1; i >= 0; i--) {
      const tail = 0.84 * Math.min(1, (a.length - 1 - i) / 1800);
      b[i] = tail * (a[i] + 0.19 * b[Math.max(0, i - 683)] + 0.125 * b[Math.max(0, i - 2359)] + 0.076 * b[Math.max(0, i - 4917)]);
      a[i] = tail * (a[i] + 0.18 * b[Math.max(0, i - 463)] + 0.136 * b[Math.max(0, i - 3101)] + 0.069 * b[Math.max(0, i - 6197)]);
    }
  } else {
    for (let i = 0; i < a.length; i++) a[i] = Math.min(1, (a.length - 1 - i) / 590) * Math.tanh(a[i]);
  }
  return clip;
}

function receiver(rate){
 return {sampleRate:rate,createBuffer(n,size,sampleRate){
  const channels=Array.from({length:n},()=>new Float32Array(size));
  return {channels,sampleRate,getChannelData:i=>channels[i]};
 }};
}
function deliver(batch,done=false){
 const out={},transfer=[];
 for(const key of Object.keys(batch)){
  const {channels,sampleRate}=batch[key];
  out[key]={channels,sampleRate};
  for(const c of channels)transfer.push(c.buffer);
 }
 postMessage({clips:out,done},transfer);
}
onmessage=msg=>{
 const ctx=receiver(msg.data.rate||48000);
 // This is the original creature bank's deterministic seed immediately
 // after the boot sound. Avoid generating seventeen unrelated voices.
 const rate=Math.min(24000,ctx.sampleRate);
 let seed=rate===24000?982750854:rate===22050?894813384:rate===16000?3975042334:1600723278;
 const noise=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1;
 const src=sources(ctx,noise);
 if(rate!==24000&&rate!==22050&&rate!==16000)src.boot();
 deliver({intro:openingCue(ctx),impact:drum(ctx),injury:src.injury(),...strings(ctx)});
 deliver({opening:sting(ctx),ending:clearBell(ctx),drone:undertone(ctx)});
 if(msg.data.city)deliver({chirp0:src.call(0,true),chirp1:src.call(1,true)});
 // Reuse the donor's resonator and timings for all six survival drops.
 for(const key of ['snap','fare','thorn','supper','surf','radio']){
  const clips={};
  for(const cue of ['land','take','warn','expire'])clips[key+cue]=render(ctx,key,cue);
  deliver(clips,key==='radio');
 }
};
