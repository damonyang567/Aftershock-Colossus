// The original Last Ride Out dog and special-infected recordings. Generate
// each take off the play thread once. The requested mixer does not need
// the separate player injury or boot-on-porch clips.
// outbreak/dogSound.js
var rate = 22050;
var tau3 = 2 * Math.PI;
var { sin, cos, exp, PI } = Math;
function stream(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
}
function take(ctx, seconds, render3) {
  const clip = ctx.createBuffer(1, Math.ceil(seconds * rate), rate), a = clip.getChannelData(0);
  render3(a);
  let peak = 1e-3;
  for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]));
  for (let i = 0; i < a.length; i++) a[i] *= 0.86 / peak;
  return clip;
}
var bark = [
  [0, 121, 0, 0.08, 0.91],
  [0.048, 185, 0.34, 0.28, 0.52],
  [0.16, 326, 1, 1, 0.18],
  [0.31, 276, 0.92, 0.86, 0.14],
  [0.55, 169, 0.61, 0.53, 0.29],
  [0.76, 118, 0.25, 0.21, 0.65],
  [1, 82, 0, 0.12, 1]
];
var growl = [
  [0, 87, 0, 0.12, 0.5],
  [0.13, 98, 0.68, 0.22, 0.24],
  [0.35, 79, 0.58, 0.06, 0.15],
  [0.52, 103, 0.94, 0.27, 0.22],
  [0.67, 96, 0.71, 0.19, 0.17],
  [0.86, 123, 0.88, 0.37, 0.28],
  [1, 76, 0, 0.1, 0.72]
];
var snarl = [
  [0, 104, 0, 0.16, 0.42],
  [0.14, 123, 0.72, 0.38, 0.27],
  [0.27, 91, 0.57, 0.26, 0.26],
  [0.45, 213, 1, 0.87, 0.36],
  [0.59, 159, 0.85, 0.61, 0.38],
  [0.74, 127, 0.38, 0.42, 0.8],
  [1, 84, 0, 0.16, 1]
];
var yelp = [
  [0, 280, 0, 0.21, 0.42],
  [0.054, 579, 0.87, 0.78, 0.16],
  [0.18, 927, 1, 0.94, 0.05],
  [0.38, 733, 0.65, 0.71, 0.07],
  [0.485, 612, 0.26, 0.44, 0.29],
  [0.55, 461, 0.53, 0.58, 0.12],
  [0.72, 324, 0.31, 0.33, 0.19],
  [1, 159, 0, 0.14, 0.88]
];
var howl = [
  [0, 167, 0, 0.1, 0.73],
  [0.06, 283, 0.68, 0.51, 0.25],
  [0.21, 447, 1, 0.67, 0.07],
  [0.38, 426, 0.82, 0.51, 0.06],
  [0.58, 463, 0.77, 0.55, 0.08],
  [0.79, 385, 0.65, 0.33, 0.12],
  [1, 232, 0, 0.14, 0.53]
];
var pant = [
  [0, 129, 0, 0.21, 1],
  [0.11, 163, 1, 0.79, 0.9],
  [0.34, 126, 0.62, 0.51, 0.97],
  [0.55, 92, 0.05, 0.27, 1],
  [0.72, 131, 0.64, 0.36, 1],
  [0.94, 168, 0.22, 0.68, 1],
  [1, 131, 0, 0.61, 1]
];
function utter(a, rng, shape, at, span3, pitch, size, level, rough) {
  const start = Math.round(at * rate), n = Math.min(a.length - start, Math.round(span3 * rate));
  const noise = () => rng() * 2 - 1;
  const airOnly = shape === pant;
  const bands = [105, 164, 234, 406, 770].map((width, k) => {
    const r = exp(-PI * width * (airOnly ? 1.8 : 1) / rate);
    return { r, g: (1 - r) * [0.69, 1.26, 0.95, 0.59, 0.33][k], x: 0, y: 0, c: 0 };
  });
  const rattle = 24 + rng() * 13;
  let phase = 1, cycle = 0, hz3 = 0, force = 0, open = 0, low = 0, last = 0, prev = 0, segment = 1;
  for (let j = 0; j < n; j += 24) {
    const u = j / n, t = j / rate;
    while (u > shape[segment][0]) segment++;
    const l = shape[segment - 1], r = shape[segment], x2 = (u - l[0]) / (r[0] - l[0]), mix2 = x2 * x2 * (3 - 2 * x2);
    const f = pitch * (l[1] + (r[1] - l[1]) * mix2) * (1 + 0.023 * sin(t * 43) + 0.016 * sin(t * 71));
    const pressure2 = l[2] + (r[2] - l[2]) * mix2, jaw = l[3] + (r[3] - l[3]) * mix2, air2 = l[4] + (r[4] - l[4]) * mix2;
    const fry = rough * (0.64 + 0.36 * sin(t * tau3 * rattle + 1.7 * sin(35 * t)));
    const centres = [172 + jaw * 92, 386 + jaw * 497, 1040 + jaw * 451, 2370 - jaw * 243, 3310 + jaw * 684];
    for (let k = 0; k < bands.length; k++) bands[k].c = 2 * bands[k].r * cos(tau3 * size * centres[k] / rate);
    const end4 = Math.min(j + 24, n);
    for (let i = j; i < end4; i++) {
      if (phase >= 1) {
        phase--;
        cycle++;
        hz3 = f * (1 + noise() * (0.016 + 0.18 * fry));
        open = 0.54 + 0.14 * noise();
        force = (1 + 0.19 * noise()) * (cycle % 2 ? 1 : 1 - 0.87 * fry) * (rng() < 0.17 * fry ? 0.15 : 1);
      }
      const q2 = phase / open;
      const fold = q2 < 0.74 ? sin(PI * q2 / 0.74) : q2 < 1 ? -2.85 * sin(PI * (q2 - 0.74) / 0.26) : 0;
      phase += hz3 / rate;
      const white2 = noise();
      low += 0.57 * (white2 - low);
      const breath = (low + 0.17 * white2) * (0.83 + 0.48 * Math.abs(fold) * force);
      const src = force * fold * (1 - air2) + breath * air2 * 1.89, drive = src - prev;
      prev = last;
      last = src;
      let sum = 0;
      for (let k = 0; k < bands.length; k++) {
        const b = bands[k], v = b.g * drive + b.c * b.x - b.r * b.r * b.y;
        b.y = b.x;
        b.x = v;
        sum += v;
      }
      const body = airOnly ? 0 : 0.16 * sin(tau3 * phase) * (1 - air2) * force;
      const env = pressure2 * (1 - 0.42 * fry) * Math.min(1, i / 28, (n - 1 - i) / 82);
      a[start + i] += level * env * Math.tanh(1.63 * (sum + body + 0.08 * air2 * breath));
    }
  }
}
function barking(ctx, seed, size, count) {
  const rng = stream(seed);
  return take(ctx, count * 0.46 - 0.14, (a) => {
    let at = 0;
    for (let i = 0; i < count; i++) {
      const span3 = 0.21 + 0.102 * rng();
      utter(a, rng, bark, at, span3, size * (0.91 + 0.16 * rng() - (i ? 0.075 : 0)), size, 1 - 0.13 * i, 0.54);
      at += span3 + 0.054 + 0.091 * rng();
    }
  });
}
function pads(ctx, rng) {
  return take(ctx, 0.138, (a) => {
    for (const at of [0, 0.032 + 0.014 * rng()]) {
      let low = 0, body = 0, mid = 0;
      const start = Math.round(at * rate), f = 159 + 60 * rng(), power2 = at ? 0.63 + 0.25 * rng() : 1;
      for (let j = start; j < a.length; j++) {
        const t = (j - start) / rate, r = rng() * 2 - 1;
        mid += 0.46 * (r - mid);
        low += 0.11 * (mid - low);
        body += 0.034 * (low - body);
        const edge3 = exp(-548 * t) + 0.54 * exp(-617 * Math.abs(t - 5e-3));
        const hit = (1 - exp(-790 * t)) * exp(-57 * t);
        const pad = (low - body) * 2.4 + 0.28 * sin(tau3 * t * (f - 760 * t));
        a[j] += power2 * (hit * (pad + 0.19 * mid) + edge3 * (0.33 * r + 0.21 * sin(tau3 * t * 2350))) * Math.min(1, t * 3300, (a.length - j - 1) / 147);
      }
    }
  });
}
function dogClips(ctx) {
  const rng = stream(77437), bank3 = { pack: [], call: [], growl: [], snarl: [], pant: [], death: [], paw: [] };
  for (const [i, size] of [0.88, 1, 1.11].entries()) {
    let voice2 = function(key2, shape, duration, rough) {
      bank3[key2].push(take(ctx, duration, (a) => utter(a, rng, shape, 0, duration, size, size, 1, rough)));
    };
    bank3.pack.push(barking(ctx, 341 + 73 * i, size, 2));
    bank3.call.push(barking(ctx, 1489 + 71 * i, size, 1));
    voice2("death", yelp, [0.38, 0.46, 0.31][i], 0.12);
    voice2("snarl", snarl, [0.46, 0.34, 0.39][i], 0.93);
    voice2("growl", growl, [0.84, 0.69, 0.77][i], 1);
    bank3.paw.push(pads(ctx, rng));
    bank3.pant.push(take(ctx, 0.52, (a) => {
      utter(a, rng, pant, 0, 0.22 + 0.03 * rng(), 1, size, 1, 0.35);
      utter(a, rng, pant, 0.263, 0.21 + 0.04 * rng(), 1, size, 0.86, 0.29);
    }));
  }
  bank3.warning = [take(ctx, 2.16, (a) => {
    utter(a, rng, bark, 0, 0.28, 0.92, 0.96, 0.85, 0.61);
    utter(a, rng, howl, 0.32, 1.79, 0.91, 0.97, 0.81, 0.14);
    utter(a, rng, howl, 0.81, 1.31, 1.16, 1.09, 0.34, 0.19);
  })];
  return bank3;
}
// outbreak/creatureSound.js
var advance = (seed) => Math.imul(seed, 1664525) + 1013904223 >>> 0;
function creatureClips(ctx) {
  const rate6 = 22050, tau12 = 2 * Math.PI, bank3 = {};
  let seed = 3591;
  const random = () => (seed = advance(seed)) / 4294967296;
  function bake(kind, cue, seconds) {
    const clip = ctx.createBuffer(1, Math.ceil(seconds * rate6), rate6), samples = clip.getChannelData(0);
    const dead = cue === "death", warn = cue === "warn";
    function layer(at, span3, start, end4, air2, volume, decay = 4, rough = 0.4) {
      const n = Math.floor(span3 * rate6), offset2 = Math.floor(at * rate6);
      let phase = 0, low = 0, flutter = 0;
      for (let j = 0; j < n && offset2 + j < samples.length; j++) {
        const u = j / n, t = j / rate6, r = random() * 2 - 1;
        low += 0.19 * (r - low);
        flutter += 3e-3 * (r - flutter);
        const pitch = (start + (end4 - start) * u * (2 - u)) * (1 + rough * (0.074 * Math.sin(67 * t) + flutter * 2));
        phase += tau12 * pitch / rate6;
        const pulse = Math.sin(phase) + rough * (0.42 * Math.sin(2.04 * phase) + 0.31 * Math.sin(phase * 0.487));
        const throat = Math.tanh(pulse * (1 + rough * 2) + low * rough * 1.7);
        const body = (1 - air2) * throat + air2 * (low * 1.9 + r * 0.21);
        const env = Math.min(1, t * 180, (1 - u) * 18) * Math.exp(-decay * u);
        samples[offset2 + j] += volume * env * body;
      }
    }
    if (cue === "lunge") {
      layer(0, 0.21, 148, 293, 0.39, 0.49, 1.65, 0.87);
      layer(0.046, 0.19, 287, 83, 0.83, 0.58, 2.2, 0.72);
    } else if (kind === "crawler") {
      for (const t of [0, 0.092, 0.223]) layer(t, 0.122, dead ? 143 : 399, dead ? 39 : 201, 0.69, 0.57, 5);
      layer(0.16, 0.48, dead ? 253 : 98, dead ? 49 : 278, 0.31, 0.32, 2.6, 0.85);
    } else if (kind === "brute") {
      if (cue !== "land") {
        layer(0, 0.71, 68, warn ? 121 : 34, 0.28, 0.59, warn ? 1.1 : 2.5, 0.93);
        layer(0.038, 0.65, 107, warn ? 166 : 48, 0.51, 0.36, 2, 0.76);
      }
      if (dead || cue === "land") {
        const t = dead ? 0.4 : 0;
        layer(t, 0.48, 126, 28, 0.21, 0.88, 5, 0.18);
        layer(t + 0.077, 0.32, 161, 55, 0.87, 0.57, 4);
      }
    } else if (kind === "bloater") {
      layer(0, 0.77, dead ? 210 : 86, dead ? 26 : 218, dead ? 0.61 : 0.84, dead ? 1 : 0.47, dead ? 5 : 1.7);
      for (let i = 0; i < 7; i++) {
        const f = 91 + random() * 129;
        layer(0.018 + i * (dead ? 0.038 : 0.087), 0.134, f, warn ? f * 2.8 : dead ? f * 0.29 : f * 1.73, 0.14, 0.39, 4, 0.1);
      }
    }
    bank3[kind + cue] = clip;
  }
  for (const kind of ["crawler", "brute", "bloater"]) {
    bake(kind, "call", 0.78);
    bake(kind, "death", 0.94);
    if (kind === "brute" || kind === "bloater") bake(kind, "warn", 0.79);
  }
  bake("brute", "land", 0.53);
  bake("walker", "lunge", 0.25);
  return { bank: bank3, dogs: dogClips(ctx) };
}

// Original infected throat synthesis, with only its dependencies.
var tau2 = 2 * Math.PI;
var rand = (a, b) => a + (b - a) * Math.random();
var white = () => Math.random() * 2 - 1;
var unit = (x2) => Math.max(0, Math.min(1, x2));
var throats = [
  // root Hz, tract scale, lip rounding, breathiness, false-fold coupling
  [78, 0.91, 0.83, 0.18, 0.84],
  [99, 1, 0.39, 0.29, 0.52],
  [129, 1.08, 0.13, 0.22, 0.36]
];
var calls = [
  [1.65, [
    [0, 0, 0.82, 0.21, 0.3],
    [0.08, 0.56, 0.87, 0.24, 0.24],
    [0.29, 1, 1.26, 0.83, 0.47],
    [0.48, 0.17, 0.82, 0.38, 0.62],
    [0.61, 0.76, 0.93, 0.65, 0.37],
    [0.81, 0.39, 0.76, 0.29, 0.16],
    [1, 0, 0.72, 0.1, 0.14]
  ]],
  [1.96, [
    [0, 0, 0.79, 0.15, 0.19],
    [0.16, 0.54, 0.95, 0.34, 0.1],
    [0.27, 0.31, 0.83, 0.17, 0.23],
    [0.52, 1, 1.08, 0.56, 0.32],
    [0.76, 0.8, 1.02, 0.71, 0.47],
    [0.9, 0.37, 0.77, 0.32, 0.27],
    [1, 0, 0.72, 0.12, 0.13]
  ]],
  [0.86, [
    [0, 0, 0.94, 0.23, 0.42],
    [0.084, 0.96, 1.24, 0.85, 0.24],
    [0.25, 1, 1.1, 0.74, 0.39],
    [0.56, 0.46, 0.85, 0.51, 0.11],
    [0.69, 0.54, 0.8, 0.29, 0.2],
    [1, 0, 0.69, 0.12, 0.11]
  ]],
  [1.09, [
    [0, 0, 0.83, 0.22, 0.25],
    [0.13, 0.99, 1.21, 0.82, 0.78],
    [0.29, 0.45, 1.04, 0.57, 0.62],
    [0.4, 0.87, 1.12, 0.68, 0.43],
    [0.72, 0.48, 0.81, 0.28, 0.18],
    [1, 0, 0.7, 0.13, 0.34]
  ]],
  [1.44, [
    [0, 0, 1.17, 0.43, 0.31],
    [0.075, 0.8, 1.13, 0.67, 0.42],
    [0.25, 0.07, 0.78, 0.16, 0.32],
    [0.41, 1, 1.02, 0.88, 0.48],
    [0.72, 0.65, 0.89, 0.47, 0.77],
    [0.84, 0.34, 0.78, 0.31, 0.57],
    [1, 0, 0.69, 0.21, 0.28]
  ]],
  [1.69, [
    [0, 0, 0.74, 0.19, 0.24],
    [0.13, 0.6, 0.87, 0.46, 0.25],
    [0.22, 0.24, 0.79, 0.22, 0.13],
    [0.36, 0.86, 1.06, 0.31, 0.25],
    [0.61, 1, 1.17, 0.77, 0.38],
    [0.83, 0.48, 0.96, 0.5, 0.73],
    [1, 0, 0.7, 0.25, 0.39]
  ]],
  [1.21, [
    [0, 0, 0.82, 0.23, 0.32],
    [0.1, 0.5, 0.92, 0.33, 0.48],
    [0.22, 1, 1.17, 0.72, 0.86],
    [0.41, 0.63, 1.08, 0.63, 0.84],
    [0.6, 0.83, 0.89, 0.46, 0.51],
    [0.79, 0.31, 0.81, 0.21, 0.24],
    [1, 0, 0.72, 0.1, 0.19]
  ]],
  [0.89, [
    [0, 0, 1.1, 0.17, 0.38],
    [0.11, 0.83, 1.06, 0.57, 0.6],
    [0.18, 0.29, 0.91, 0.25, 0.47],
    [0.33, 1, 1.13, 0.87, 0.56],
    [0.57, 0.58, 0.87, 0.45, 0.29],
    [0.77, 0.43, 0.83, 0.17, 0.23],
    [1, 0, 0.77, 0.13, 0.11]
  ]],
  [1.66, [
    [0, 0, 0.92, 0.28, 0.49],
    [0.15, 0.39, 0.89, 0.2, 0.44],
    [0.33, 0.81, 1.04, 0.56, 0.75],
    [0.49, 0.93, 1.18, 0.68, 0.88],
    [0.65, 0.36, 0.95, 0.35, 0.53],
    [0.73, 0.74, 1, 0.51, 0.37],
    [1, 0, 0.7, 0.14, 0.24]
  ]]
];
var draws = [
  [[0, 0, 0.91, 0.17, 0.29], [0.17, 0.83, 0.96, 0.42, 0.49], [0.29, 0.14, 0.85, 0.2, 0.33], [0.52, 1, 1.16, 0.69, 0.77], [0.82, 0.47, 1, 0.43, 0.61], [1, 0, 0.88, 0.21, 0.45]],
  [[0, 0, 0.91, 0.11, 0.15], [0.24, 0.54, 0.96, 0.24, 0.19], [0.39, 0.99, 1.07, 0.54, 0.31], [0.67, 0.8, 1.13, 0.57, 0.47], [0.79, 0.23, 0.97, 0.26, 0.38], [1, 0, 0.87, 0.15, 0.2]]
];
var releases = [
  [[0, 0, 0.89, 0.28, 0.42], [0.12, 0.91, 0.99, 0.57, 0.61], [0.38, 0.72, 0.92, 0.45, 0.37], [0.51, 0.31, 0.78, 0.23, 0.21], [0.64, 0.56, 0.83, 0.39, 0.26], [1, 0, 0.7, 0.17, 0.2]],
  [[0, 0, 0.84, 0.18, 0.19], [0.17, 0.69, 0.9, 0.25, 0.28], [0.32, 1, 1.05, 0.6, 0.46], [0.53, 0.63, 0.94, 0.52, 0.29], [0.85, 0.27, 0.71, 0.25, 0.3], [1, 0, 0.68, 0.12, 0.19]]
];
function infectedThroat(ctx, noise = white, limit2 = 24e3) {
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
  function throat(register, takeNo, breath, inward) {
    const [f0, tract, round, leak, split] = throats[register];
    const [span3, phrase] = breath ? [(inward ? [0.439, 0.573] : [0.719, 0.908])[takeNo], (inward ? draws : releases)[takeNo]] : calls[register * 3 + takeNo];
    return take2(span3, (a) => {
      const widths = breath ? [112, 177, 219, 318, 495, 850] : [69, 97, 99, 144, 228, 379];
      const levels = breath ? [
        [0.52, 0.76, 1.18, 0.76, 0.33, 0.16],
        [0.24, 0.45, 0.95, 0.87, 0.85, 0.39],
        [0.18, 0.31, 0.84, 1.24, 0.53, 0.36]
      ][register] : [
        [0.41, 0.34, 1.26, 0.97, 0.54, 0.22],
        [0.35, 0.32, 1.26, 1.21, 0.79, 0.33],
        [0.29, 0.27, 1.19, 1.16, 0.65, 0.31]
      ][register];
      const formants = widths.map((width, k) => {
        const r = Math.exp(-Math.PI * width / rate6);
        return { rr: r * r, twice: 2 * r, g: (1 - r) * levels[k], x: 0, y: 0, c: 0 };
      });
      const catchAt = takeNo ? 0.77 : 0.29, leakTone = register === 0 ? 0.39 : register === 1 ? 0.13 : 0.24;
      let phase = 1, cycle = 0, power2 = 0, pitch = f0, wander = 0, hiss = 0, open = 0.58, flutter = 0, prev = 0, older = 0, section = 1;
      let grit = 0, drift = 0, rattle = 0;
      for (let start = 0; start < a.length; start += 40) {
        const t = start / rate6, u = t / span3;
        while (u > phrase[section][0]) section++;
        const left = phrase[section - 1], right3 = phrase[section], x2 = (u - left[0]) / (right3[0] - left[0]);
        const blend = x2 * x2 * (3 - 2 * x2);
        const pressure2 = left[1] + (right3[1] - left[1]) * blend;
        const note = f0 * (left[2] + (right3[2] - left[2]) * blend);
        const jaw = left[3] + (right3[3] - left[3]) * blend, tongue = left[4] + (right3[4] - left[4]) * blend;
        grit = 0.934 * grit + 0.186 * white();
        drift = 0.986 * drift + 0.073 * white();
        rattle += tau2 * (14 + 11 * (1 - jaw) + 5 * grit + 4 * drift) * 40 / rate6;
        const fry = unit(0.71 - 0.47 * pressure2 + 0.51 * drift + 0.24 * grit);
        const centres = [
          125 + 18 * jaw,
          246 + 59 * jaw,
          273 + 482 * jaw - 39 * round,
          820 + 1010 * tongue - 173 * round,
          2120 + 569 * tongue - 188 * round,
          3430 + 475 * jaw
        ];
        for (let k = 0; k < formants.length; k++) {
          const f = formants[k];
          f.c = f.twice * Math.cos(tau2 * centres[k] * tract / rate6);
        }
        const fluttering = 0.5 + 0.5 * Math.sin(rattle);
        const catchFlow = breath ? 1 - 0.54 * Math.exp(-((u - catchAt) ** 2) / 11e-4) : 1;
        const flow = breath ? (0.12 + 0.88 * pressure2) * (inward ? 1.24 - 0.54 * u : 0.8 + 0.46 * u) * catchFlow * (1 - (0.25 + 0.25 * fry) * fluttering ** 3) : 0.08 + 0.92 * pressure2;
        const air2 = breath ? 1.04 : leak + 0.38 * fry + 0.47 * (1 - pressure2);
        const voicing = breath ? inward ? 0.022 : 0.045 + leakTone * pressure2 * (1 - u) * fluttering : unit((pressure2 - 0.15) * 1.32);
        const stop3 = Math.min(a.length, start + 40);
        for (let i = start; i < stop3; i++) {
          phase += pitch / rate6;
          if (phase >= 1) {
            phase -= 1;
            cycle++;
            wander = 0.78 * wander + white() * 0.035;
            pitch = note * (1 + wander + white() * (0.017 + 0.13 * fry));
            open = 0.55 + 0.097 * fry + 0.054 * white();
            power2 = rand(0.79, 1.13) * (cycle % 2 ? 1 : 1 - split * (0.19 + 0.79 * fry)) * (Math.random() < 0.17 * fry ? 0.12 : 1);
          }
          const q2 = phase / open;
          const fold = q2 < 0.69 ? Math.sin(Math.PI * q2 / 0.69) : q2 < 1 ? -2.22 * Math.sin(Math.PI * (q2 - 0.69) / 0.31) : 0;
          const noise2 = white();
          hiss += 0.54 * (noise2 - hiss);
          flutter += 0.015 * (white() - flutter);
          const rasp = (hiss + 0.12 * noise2) * (0.68 + 0.35 * Math.abs(fold) + 2.1 * flutter);
          const excitation = fold * power2 * voicing + rasp * air2;
          const impulse2 = excitation - older;
          older = prev;
          prev = excitation;
          let sum = 0;
          for (let k = 0; k < formants.length; k++) {
            const f = formants[k], sample2 = f.g * impulse2 + f.c * f.x - f.rr * f.y;
            f.y = f.x;
            f.x = sample2;
            sum += sample2;
          }
          a[i] = Math.tanh(1.28 * sum + 0.026 * rasp) * flow * unit(i / (rate6 * 0.019)) * unit((a.length - 1 - i) / (rate6 * 0.089));
        }
      }
      if (breath) {
        rub(a, span3 * catchAt, 0.31, 520, 2870, 1e-3, 0.012);
        rub(a, span3 * catchAt + 0.032, 0.18, 310, 1530, 3e-3, 0.018);
      }
      for (let j = 1; j < phrase.length - 1; j++) {
        if (j > 1 && (phrase[j][1] > 0.36 || phrase[j][0] > 0.65)) continue;
        const t = span3 * phrase[j][0], force = rand(0.041, 0.103);
        for (let k = 0; k < 8; k++) {
          const at = Math.max(0, t + rand(-0.032, 0.051)), v = force * Math.random() ** 2, hz3 = rand(495, 2130);
          mode(a, at, v, hz3, rand(1e-3, 4e-3), hz3 * rand(19, 56));
          rub(a, at, v * 1.7, 1050, 5910, 3e-4, 21e-4);
        }
      }
    });
  }
  return throat;
}

onmessage=event=>{
 const planes=[];
 const context={sampleRate:16000,createBuffer(channels,length){
  const data=new Float32Array(length);
  planes.push(data.buffer);
  return {data,getChannelData(){return data;}};
 }};
 const clips=creatureClips(context);
 const bank={};
 for(const [name,clip] of Object.entries(clips.bank))bank[name]=[clip.data];
 for(const [name,list] of Object.entries(clips.dogs))bank[name]=list.map(clip=>clip.data);
 // Legacy callers only need the first packet, in its original format.
 if(event?.data!==2){postMessage(bank,planes);return;}
 postMessage({bank,done:false},planes);
 planes.length=0;
 const voices={};
 const throat=infectedThroat(context,white,16e3);
 for(let r=0;r<3;r++)voices['voice'+r]=Array.from({length:3},(_,i)=>throat(r,i,false).data);
 for(let inward=0;inward<2;inward++)for(let r=0;r<3;r++)
  voices['breath'+r+inward]=Array.from({length:2},(_,i)=>throat(r,i,true,inward).data);
 // Last Ride Out ambientClips. Use the same seeded barking takes
 // as the original field, distinct from the close Burnt Runner pack.
 const dogs = [barking(context, 231, 1.19, 2), barking(context, 313, 1.34, 3), barking(context, 179, 1.05, 3)];
 voices.distantDogs=dogs.map(clip=>clip.data);
 postMessage({bank:voices,done:true},planes);
};
