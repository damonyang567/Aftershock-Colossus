// Last Ride Out, sound.js (weaponVoices and effectClips).
// Retain its seeded synthesis, using a lazy cache instead of the worker bank.
// No world RNG, house queries, worker, audio context or buffers at import.
const timbres = {
  ember: { pitch: 1, body: 0.035, stop: 0.078, bass: 0.32, edge: 1 },
  dusk: { pitch: 1.35, body: 0.024, stop: 0.069, bass: 0.12, edge: 1.16 },
  rush: { pitch: 1.16, body: 0.019, stop: 0.052, bass: 0.17, edge: 0.86 },
  bell: { pitch: 0.88, body: 0.051, stop: 0.109, bass: 0.86, edge: 1.12 }
};
function voice(bank3, speed, kick, foley, note, gap, decay) {
  return { bank: bank3, speed, kick, foley, note, gap, decay, stop: timbres[bank3].stop / speed };
}
const stock = [voice("ember", 1, 1.09, 1), voice("dusk", 1, 0.98, 1)];
const prints = {
  "SUNSPOT": voice("bell", 0.89, 1.14, 0.83),
  "RIVET SUN": voice("bell", 0.85, 1.48, 0.76, 273, 0.061, 0.063),
  "QUARRY": voice("bell", 1.07, 1.13, 0.84, 360, 0.031, 0.043),
  "ZIPLINE": voice("rush", 1.16, 0.73, 1.19, 1660, 8e-3, 0.013),
  "SALT KITE": voice("dusk", 1.08, 0.83, 1.12, 1120, 0.017, 0.026),
  "COPPER LARK": voice("rush", 1.01, 0.84, 1.08, 716, 9e-3, 0.017),
  "FROST CHOIR": voice("bell", 1.14, 1.19, 0.9, 485, 0.042, 0.051),
  "ORCHID FLARE": voice("bell", 1.26, 1.04, 0.94, 823, 0.032, 0.044),
  "NOON TIDE": voice("rush", 0.91, 0.95, 0.97, 1430, 0.012, 0.021),
  "BELLFALL": voice("bell", 0.94, 1.38, 0.81, 208, 0.046, 0.081),
  "LOOMSWIFT": voice("rush", 1.07, 0.78, 1.14, 956, 0.015, 0.025),
  "WICK MOTH": voice("dusk", 0.94, 0.91, 1.04, 1245, 0.024, 0.033),
  "MOSS COMET": voice("bell", 1.03, 0.98, 0.97),
};
export function voiceFor(name, frame) {
  return Object.prototype.hasOwnProperty.call(prints, name) ? prints[name] : stock[frame === 1 ? 1 : 0];
}

const tau6 = 2 * Math.PI;
export function effectClips(ctx, gunRate) {
  const rate6 = gunRate || Math.min(ctx.sampleRate, 32000);
  let seed = 269667;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const rand4 = (a, b) => a + (b - a) * random();
  const frame2 = (t) => Math.round(t * rate6);
  const buffer = (seconds, channels = 1) => ctx.createBuffer(channels, frame2(seconds), rate6);
  function burst(out, start, level, low, high2, decay, rise = 12e-5) {
    const h = 1 - Math.exp(-tau6 * high2 / rate6), l = 1 - Math.exp(-tau6 * low / rate6);
    const fall = Math.exp(-1 / (decay * rate6)), attack = Math.exp(-1 / (rise * rate6));
    let a = 0, b = 0, band = 0, env = level * Math.sqrt(3 * (2 - h) / h), r = 1;
    const end4 = Math.min(out.length, frame2(start + 7 * decay));
    // Advance the same seeded noise locally for this whole burst.
    let bits = seed | 0;
    for (let i = frame2(start); i < end4; i++) {
      bits = (Math.imul(bits, 1664525) + 1013904223) | 0;
      const w2 = (bits >>> 0) / 2147483648 - 1;
      a += h * (w2 - a);
      b += l * (w2 - b);
      band += h * (a - b - band);
      out[i] += band * env * (1 - r);
      env *= fall;
      r *= attack;
    }
    seed = bits >>> 0;
  }
  function ring2(out, start, level, hz3, decay) {
    const step = tau6 * hz3 / rate6, fall = Math.exp(-1 / (decay * rate6));
    const end4 = Math.min(out.length, frame2(start + 7 * decay));
    const k = 2 * Math.cos(step) * fall, r = fall * fall;
    let y = 0, next = level * Math.sin(step) * fall;
    for (let i = frame2(start); i < end4; i++) {
      out[i] += y;
      const old = y;
      y = next;
      next = k * y - r * old;
    }
  }
  function sweep(out, start, level, from, to, bend2, decay) {
    const step = tau6 * to / rate6, slide = Math.exp(-1 / (bend2 * rate6)), fall = Math.exp(-1 / (decay * rate6));
    const end4 = Math.min(out.length, frame2(start + 7 * decay));
    let phase = 0, extra2 = tau6 * (from - to) / rate6;
    for (let i = frame2(start); i < end4; i++) {
      out[i] += level * Math.sin(phase);
      phase += step + extra2;
      extra2 *= slide;
      level *= fall;
    }
  }
  function contact(out, t, amp, pitch) {
    burst(out, t, amp, 1100, 10500, 17e-4);
    burst(out, t, amp * 0.68, 330, 2300, 5e-3);
    ring2(out, t, amp * 0.68, 517 * pitch, 6e-3);
    ring2(out, t, amp * 0.36, 1831 * pitch, 0.013);
    ring2(out, t + 5e-4, amp * 0.23, 3943 * pitch, 9e-3);
  }
  // Print the transient into the existing mono take. Let the first few
  // milliseconds push into a soft knee, then back off for the small
  // fragments and mechanism behind it. The rational curve is flat at
  // +/-3 and replaces the per-sample tanh on these cold-cache builds.
  function strikeEnvelope(a, drive, attack, ceiling) {
    const fall = Math.exp(-1 / (.006 * rate6));
    for (let i = 0; i < a.length; i++) {
      const x = Math.max(-3, Math.min(3, a[i] * (drive + attack)));
      const q = x * x;
      a[i] = ceiling * x * (27 + q) / (27 + 9 * q);
      attack *= fall;
    }
    const fade = frame2(.004);
    for (let i = 0; i < fade; i++) a[a.length - 1 - i] *= i / fade;
  }
  // Only listeners over 18 m away use the low-pass version. Fetch the
  // current channel on first use since playback can detach the old view.
  function air(source, hz) {
    const src = source.getChannelData(0), far = buffer(src.length / rate6);
    const dst = far.getChannelData(0), k = 1 - Math.exp(-tau6 * hz / rate6);
    let low = 0;
    for (let i = 0; i < src.length; i++) {
      low += k * (src[i] - low);
      dst[i] = low;
    }
    return far;
  }
  function report(timbre) {
    const { body, stop: stop3, bass: bass2, edge: edge3 } = timbre, heavy = bass2 > 0.5, fast = body < 0.02;
    const direct = buffer(heavy ? 0.48 : 0.32), a = direct.getChannelData(0);
    const pitch = rand4(0.95, 1.05) * timbre.pitch;
    ring2(a, 0, 2.1 * edge3, 970 * pitch, 78e-5);
    burst(a, 0, 1.28 * edge3, 2600, 15500, fast ? 22e-4 : 38e-4, 4e-5);
    burst(a, rand4(8e-4, 16e-4), 0.87, 730, 6700, fast ? 6e-3 : 0.011);
    burst(a, 0, 0.94, 290 * pitch, 2050 * pitch, body * 0.56);
    burst(a, 12e-4, 0.81, 105 * pitch, 610 * pitch, body * 0.79, 8e-4);
    burst(a, 3e-3, 0.31 + bass2 * 0.31, 49, 189 * pitch, body, 2e-3);
    sweep(a, 7e-4, 1.51, 241 * pitch, rand4(67, 76) * pitch, 5e-3, body);
    sweep(a, 2e-3, 0.57, 430 * pitch, 137 * pitch, 4e-3, 0.017);
    if (timbre === timbres.dusk) ring2(a, 2e-3, 0.54, rand4(630, 820), 6e-3);
    else burst(a, 16e-4, 0.81, 170, 1010, 0.013);
    burst(a, rand4(6e-3, 0.011), 0.42, 420, 4200, body * 0.47);
    sweep(a, 9e-3, bass2, 109, heavy ? 47 : 62, 0.013, body * 1.38);
    sweep(a, 9e-3, bass2 * 0.39, 218, heavy ? 94 : 124, 0.013, body * 0.95);
    if (heavy) {
      burst(a, 0.015, 0.52, 280, 2600, 0.016);
      burst(a, 0.027, 0.26, 63, 310, 0.053, 5e-3);
    }
    const lag = frame2(rand4(7e-3, 9e-3)), hp = 1 - Math.exp(-tau6 * (heavy ? 30 : 38) / rate6);
    const lp = 1 - Math.exp(-tau6 * 9600 / rate6);
    let ground2 = 0, dc = 0, top = 0;
    for (let i = 0; i < a.length; i++) {
      if (i >= lag) ground2 += 0.42 * (a[i - lag] - ground2);
      const s3 = a[i] + ground2 * 0.21;
      dc += hp * (s3 - dc);
      top += lp * (1.41 * Math.tanh((s3 - dc) * 1.03) - top);
      a[i] = top;
    }
    const slap = buffer(0.26), wall = slap.getChannelData(0);
    let smooth2 = 0;
    for (let i = 0; i < wall.length; i++) {
      smooth2 += 0.39 * (a[i] - smooth2);
      wall[i] = smooth2;
    }
    for (const delay of [31e-4, 93e-4, 0.0177, 0.031]) {
      const offset2 = frame2(delay * rand4(0.83, 1.17));
      for (let i = wall.length - 1; i >= offset2; i--) wall[i] += 0.29 * wall[i - offset2];
    }
    const fade = frame2(0.012);
    for (let i = wall.length - fade; i < wall.length; i++) wall[i] *= (wall.length - 1 - i) / fade;
    const close = stop3 + rand4(-2e-3, 2e-3);
    contact(a, stop3 * 0.28, 0.21, pitch);
    burst(a, stop3 * 0.36, 0.079, 1300, 6200, stop3 * 0.31, 4e-3);
    contact(a, close, heavy ? 0.34 : 0.29, pitch * 0.84);
    contact(a, close + 6e-3, 0.12, pitch * 1.32);
    ring2(a, close, 0.19, 326 * pitch, 0.012);
    if (heavy) {
      sweep(a, close, 0.36, 308, 88, 7e-3, 0.024);
      contact(a, close + 0.039, 0.15, 0.76);
    }
    let distant;
    return { direct, slap, get distant() { return distant ??= air(slap, 1750); } };
  }
  function distanceTail(slap, room2 = false) {
    const tail = buffer(room2 ? 0.56 : 1.45, 2), src = slap.getChannelData(0).slice(0, frame2(0.105));
    const fade = frame2(0.018);
    for (let i = 0; i < fade && i < src.length; i++) src[src.length - 1 - i] *= i / fade;
    for (let c3 = 0; c3 < 2; c3++) {
      const out = tail.getChannelData(c3);
      const end4 = room2 ? 0.43 : 1.16, spacing = room2 ? 0.36 : 1;
      for (let t = rand4(7e-3, 0.021) * spacing; t < end4; t += rand4(9e-3, 0.032) * spacing) {
        const k = 1 - Math.exp(-tau6 * (410 + (room2 ? 6300 : 3100) * Math.exp(-t * (room2 ? 11 : 5))) / rate6);
        const gain = (room2 ? rand4(0.115, 0.24) * Math.exp(-t * 10) : rand4(0.04, 0.104) * Math.exp(-t * 4.6)) * (random() < 0.5 ? -1 : 1);
        let low = 0;
        const offset2 = frame2(t);
        for (let i = 0; i < src.length; i++) {
          low += k * (src[i] - low);
          out[offset2 + i] += gain * low;
        }
      }
      burst(out, 0, room2 ? 0.13 : 0.086, 68, 520, room2 ? 0.083 : 0.203, room2 ? 0.012 : 0.044);
      burst(out, 0, room2 ? 0.1 : 0.047, 480, 3200, room2 ? 0.065 : 0.13, room2 ? 6e-3 : 0.018);
    }
    return tail;
  }
  function vaneVoice({ note: hz3, gap, decay, bank: bank3 }) {
    const sound = buffer(Math.max(0.21, gap + 5 * decay)), a = sound.getChannelData(0);
    sweep(a, 2e-3, 0.47, hz3 * 1.6, hz3 * 0.25, 9e-3, decay);
    burst(a, gap, 0.37, 620, 6800, 8e-3);
    sweep(a, gap, 0.41, hz3 * 0.81, hz3 * 0.38, 0.014, decay * 0.7);
    ring2(a, gap, 0.18, hz3 * 1.51, decay);
    ring2(a, gap + 3e-3, 0.13, hz3 * 2.014, decay * 0.85);
    if (bank3 === "bell") {
      ring2(a, gap, 0.22, hz3 * 0.54, decay);
      ring2(a, gap + 4e-3, 0.16, hz3 * 2.71, decay * 0.71);
      burst(a, gap + 8e-3, 0.25, 95, 590, decay * 0.43);
    } else if (bank3 === "dusk") {
      for (let i = 1; i < 4; i++) sweep(a, gap + i * 0.011, 0.19 / i, hz3 * 1.4, hz3 * 0.57, 4e-3, 8e-3);
    } else {
      contact(a, gap + 8e-3, 0.12, 1.2);
      sweep(a, gap + 0.012, 0.19, hz3 * 0.21, hz3 * 1.34, 5e-3, 9e-3);
    }
    return sound;
  }
  function crunch(tier) {
    const sound = buffer(0.2), a = sound.getChannelData(0);
    const root = [196, 293.66, 155.56, 246.94, 329.63][tier];
    sweep(a, 0, 0.78, 332, 82, 9e-3, 0.023);
    burst(a, 0, 0.62, 230, 1700, 0.028);
    for (let i = 0; i < a.length; i++) a[i] = 0.39 * Math.tanh(3.7 * a[i]);
    for (let i = 0; i < 9; i++) {
      const t = 3e-3 + i * 6e-3 + rand4(0, 4e-3);
      burst(a, t, 0.43 - i * 0.038, 1450, 10200, 24e-4);
      ring2(a, t, 0.18 - i * 0.017, rand4(1100, 3600), 5e-3);
    }
    ring2(a, 0.018, 0.29, root, 0.036);
    ring2(a, 0.025, 0.16, root * 1.5, 0.03);
    ring2(a, 0.038, 0.13, root * (tier === 4 ? 3 : 2.01), 0.031);
    sweep(a, 0.027, 0.25, 155, 52, 0.017, 0.029);
    return sound;
  }
  function impact(head) {
    const sound = buffer(head ? 0.26 : 0.17), a = sound.getChannelData(0);
    // Outbreak's dry smack, irregular pops and paired confirmation.
    // A short upper knock cuts through the muzzle, then the pitch drops
    // into the body. Leave the 24/26 ms ticks clear on phone speakers.
    sweep(a, 0, head ? 1.04 : 0.87, 418, head ? 72 : 108, 4e-3, head ? 0.032 : 0.021);
    burst(a, 0, 0.59, 180, 1490, 0.013);
    burst(a, 1e-3, 0.51, 1450, 7900, 5e-3);
    ring2(a, 5e-3, 0.22, 1274, 0.011);
    ring2(a, 8e-3, 0.13, 2543, 9e-3);
    for (let i = 0; i < (head ? 11 : 6); i++) {
      const t = rand4(3e-3, 0.012) + i * 5e-3;
      sweep(a, t, rand4(0.11, 0.24), rand4(630, 2300), rand4(180, 420), 12e-4, 36e-4);
      burst(a, t, 0.17, 690, 5100, 2e-3);
    }
    ring2(a, 0.024, 0.26, head ? 3680 : 2910, 6e-3);
    ring2(a, 0.026, 0.16, head ? 5530 : 4420, 4e-3);
    if (head) {
      burst(a, 0.015, 0.53, 2100, 10700, 6e-3);
      sweep(a, 0.018, 0.74, 610, 146, 3e-3, 0.015);
      ring2(a, 0.018, 0.18, 2160, 0.022);
      ring2(a, 0.019, 0.13, 3228, 0.018);
    }
    // The mixer adds its B / F# chime to the four cached head takes.
    strikeEnvelope(a, 1.33, .88, head ? .91 : .98);
    return sound;
  }
  function casing(soft) {
    const sound = buffer(soft ? 0.16 : 0.51), a = sound.getChannelData(0);
    const pitch = rand4(0.93, 1.08);
    burst(a, 0, 0.053, 420, soft ? 2300 : 7100, 6e-3);
    if (soft) {
      ring2(a, 0, 0.037, 3440 * pitch, 6e-3);
      ring2(a, 0, 0.023, 5780 * pitch, 4e-3);
      burst(a, 3e-3, 0.018, 1100, 5200, 0.019);
      return sound;
    }
    let t = 0, gain = 0.068, gap = rand4(0.105, 0.145);
    for (let i = 0; i < 6; i++) {
      burst(a, t, gain, 2e3, 12500, 12e-4);
      ring2(a, t, gain * rand4(0.66, 1), 2971 * pitch, 0.034);
      ring2(a, t, gain * rand4(0.47, 0.82), 4817 * pitch, 0.021);
      ring2(a, t, gain * 0.46, 8387 * pitch, 0.011);
      t += gap;
      gap *= rand4(0.48, 0.66);
      gain *= rand4(0.51, 0.75);
    }
    return sound;
  }
  function materialStrike(kind) {
    const metallic = kind === "metal", glass2 = kind === "glass";
    const sound = buffer(glass2 ? 0.48 : metallic ? 0.39 : 0.26), a = sound.getChannelData(0);
    if (metallic) {
      // A plate flexes below the ricochet. Keep the long mode out of
      // the high mids so a burst of hits doesn't bury the next report.
      contact(a, 0, 0.57, 1.44);
      sweep(a, 2e-3, 0.48, 3600, 670, 0.016, 0.018);
      for (const [hz3, amp, life] of [[617, 0.36, 0.062], [1491, 0.24, 0.042], [2843, 0.17, 0.059], [212, 0.38, 0.022]])
        ring2(a, 1e-3, amp, hz3, life);
    } else if (glass2) {
      // The brief pane knock precedes the donor's falling shard train.
      ring2(a, 0, .51, 558, .009);
      burst(a, 0, 0.71, 1280, 13200, 7e-3);
      for (let i = 0; i < 13; i++) {
        const at = 3e-3 + i * i * 16e-4, pitch = rand4(1760, 6200);
        ring2(a, at, 0.28 / (1 + i * 0.18), pitch, 0.023);
        ring2(a, at + 1e-3, 0.18 / (1 + i * 0.17), pitch * 1.49, 0.017);
        burst(a, at, 0.21 / (1 + i * 0.19), 2200, 12e3, 4e-3);
      }
    } else if (kind === "wood") {
      sweep(a, 0, 0.91, 482, 129, 5e-3, 0.023);
      burst(a, 0, 0.46, 230, 2180, 0.017);
      for (const t of [2e-3, 0.011, 0.027, 0.062]) {
        burst(a, t, 0.41, 1260, 6900, 23e-4);
        ring2(a, t, 0.28, rand4(382, 1040), 9e-3);
      }
    } else if (kind === "soft" || kind === "soil") {
      const dirt = kind === "soil";
      sweep(a, 0, dirt ? .66 : .53, 210, dirt ? 81 : 102, 7e-3, 0.026);
      burst(a, 0, 0.44, 95, dirt ? 1420 : 630, 0.022);
      burst(a, 5e-3, 0.21, 760, dirt ? 6300 : 2600, 0.019, 4e-3);
      if (dirt) for (let i = 0; i < 11; i++) burst(a, rand4(9e-3, 0.095), 0.15, 880, 5100, 19e-4);
    } else {
      sweep(a, 0, 0.78, 623, 149, 4e-3, 0.016);
      burst(a, 0, 0.68, 410, 4700, 9e-3);
      burst(a, 1e-3, 0.52, 2600, 11100, 4e-3);
      for (let i = 0; i < 9; i++) {
        const t = 0.013 + rand4(4e-3, 0.013) * i;
        burst(a, t, 0.26 - i * 0.018, 850, 7400, 2e-3);
        ring2(a, t, 0.16 - i * 0.011, rand4(960, 3200), 6e-3);
      }
    }
    strikeEnvelope(a, 1.16, kind === "soft" ? .26 : .83, .98);
    let far;
    return { sound, get far() { return far ??= air(sound, 2150); } };
  }
  function handling(bank3) {
    const dusk = bank3 === "dusk" || bank3 === "rush", heavy = bank3 === "bell";
    function touch(a, t, force, edge3 = 1) {
      const pitch = rand4(0.982, 1.018);
      if (heavy) {
        sweep(a, t, force * 1.16, 290, 97, 6e-3, 0.016);
        ring2(a, t + 1e-3, force * 0.48, 733 * pitch, 0.021);
        burst(a, t + 4e-3, force * 0.43, 710, 5330, 5e-3);
      } else if (bank3 === "rush") {
        ring2(a, t + 2e-3, force * 0.42, 1820 * pitch, 0.017);
        burst(a, t + 7e-3, force * 0.51, 1250, 8910, 2e-3);
      }
      if (dusk) {
        burst(a, t, force * edge3, 1700, 12400, 13e-4);
        burst(a, t, force * 0.68, 510, 4100, 38e-4);
        ring2(a, t, force * 0.76, 748 * pitch, 5e-3);
        ring2(a, t, force * 0.41 * edge3, 2360 * pitch, 0.012);
        ring2(a, t + 3e-4, force * 0.26 * edge3, 2447 * pitch, 9e-3);
        ring2(a, t, force * 0.24 * edge3, 5630 * pitch, 4e-3);
      } else {
        burst(a, t, force * 0.82 * edge3, 810, 7200, 22e-4);
        burst(a, t, force * 0.79, 170, 1440, 7e-3);
        ring2(a, t, force * 0.91, 291 * pitch, 0.013);
        ring2(a, t + 6e-4, force * 0.62, 483 * pitch, 9e-3);
        ring2(a, t, force * 0.38 * edge3, 1367 * pitch, 8e-3);
      }
    }
    function clip(duration, fill2) {
      const sound = buffer(duration);
      fill2(sound.getChannelData(0));
      return sound;
    }
    function grip(draw) {
      return clip(0.22, (a) => {
        touch(a, 0, draw ? 0.15 : 0.072, draw ? 0.74 : 0.42);
        burst(a, 0, 0.132, 150, dusk ? 2450 : 1430, 0.044, 9e-3);
        burst(a, 0.018, 0.093, 930, 5500, 0.034, 0.017);
        if (draw) {
          touch(a, 0.086, heavy ? 0.23 : 0.16, 0.82);
          touch(a, 0.108, 0.084, 1.23);
        }
      });
    }
    // A draw, a dry trigger or a late reload often uses just one
    // contact. Cache only the beats this device actually hears.
    let reach,draw,empty,release,guide,seat,snap;
    return {
      get reach() { return reach ??= grip(false); },
      get draw() { return draw ??= grip(true); },
      get empty() { return empty ??= clip(0.096, (a) => {
        touch(a, 0, 0.23, 1.48);
        touch(a, dusk ? 0.016 : 0.022, 0.096, 0.91);
        ring2(a, 1e-3, 0.106, dusk ? 3320 : 1870, 9e-3);
        burst(a, 2e-3, 0.094, 2100, 10800, 2e-3);
      }); },
      get release() { return release ??= clip(0.25, (a) => {
        touch(a, 0, 0.31);
        if (dusk) {
          burst(a, 4e-3, 0.15, 980, 6800, 0.035, 8e-3);
          for (let i = 0; i < 6; i++) burst(a, 0.011 + i * 6e-3, 0.082 - i * 9e-3, 1700, 9100, 1e-3);
          ring2(a, 3e-3, 0.064, 3950, 0.022);
        } else {
          burst(a, 6e-3, 0.135, 310, 2850, 0.051, 0.012);
          for (const t of [0.012, 0.028, 0.049, 0.076, 0.109]) touch(a, t, rand4(0.034, 0.077), 0.57);
        }
      }); },
      get guide() { return guide ??= clip(0.096, (a) => {
        burst(a, 2e-3, 0.11, 210, 1830, 0.021, 3e-3);
        if (dusk) {
          touch(a, 0, 0.215, 0.75);
          burst(a, 0, 0.192, 970, 6100, 0.012, 4e-3);
        } else {
          touch(a, 0, 0.175, 0.75);
          burst(a, 0, 0.156, 370, 3200, 0.019, 4e-3);
        }
      }); },
      get seat() { return seat ??= clip(0.15, (a) => {
        touch(a, 0, 0.36, 0.88);
        if (dusk) {
          burst(a, 0, 0.35, 170, 1260, 0.012);
          ring2(a, 1e-3, 0.43, 335, 0.012);
          touch(a, 5e-3, 0.16, 1.18);
        } else {
          burst(a, 0, 0.29, 78, 580, 0.019);
          sweep(a, 0, 0.48, 274, 123, 4e-3, 0.018);
          touch(a, 0.011, 0.134, 0.66);
        }
      }); },
      get snap() { return snap ??= clip(0.14, (a) => {
        touch(a, 0, 0.39, 1.24);
        touch(a, heavy ? 0.022 : 0.011, 0.142, 0.67);
        ring2(a, 4e-3, 0.13, heavy ? 352 : 687, 0.019);
        if (dusk) {
          burst(a, 0, 0.19, 1120, 9100, 5e-3);
          ring2(a, 1e-3, 0.096, 3618, 0.017);
        } else {
          burst(a, 0, 0.19, 410, 3400, 0.01);
          ring2(a, 1e-3, 0.097, 951, 0.019);
        }
      }); }
    };
  }
  const pulses = new Map();
  function pulse(cue) {
    if (pulses.has(cue)) return pulses.get(cue);
    const clip = buffer(0.52), a = clip.getChannelData(0);
    if (cue === "launch" || cue === "sun") {
      const sun = cue === "sun";
      burst(a, 0, 0.93, 1720, 13800, 4e-3);
      ring2(a, 0, 1.45, sun ? 810 : 1320, 16e-4);
      sweep(a, 1e-3, 1.15, sun ? 234 : 327, 61, 8e-3, 0.048);
      burst(a, 3e-3, 0.59, 110, 865, 0.034);
      contact(a, 0.028, 0.24, 1.29);
      contact(a, 0.109, 0.33, sun ? 0.81 : 1.12);
      if (sun) {
        for (let i = 0; i < 3; i++) ring2(a, 0.026 * i, 0.23, 283 * 1.5 ** i, 0.054);
      } else sweep(a, 0.041, 0.35, 462, 2854, 0.041, 0.029);
      sweep(a, 0, 0.36, 230, 1800, 0.012, 0.015);
      sweep(a, 0.017, 0.69, 1920, 124, 0.039, 0.072);
      sweep(a, 0.018, 0.51, 710, 53, 0.022, 0.059);
      for (const t of [0.019, 0.031, 0.063, 0.078, 0.117, 0.184]) {
        burst(a, t, 0.32, 2700, 13800, 3e-3);
        ring2(a, t, 0.095, 2961, 6e-3);
      }
    } else if (cue === "pop") {
      sweep(a, 0, 1.02, 263, 44, 0.013, 0.062);
      burst(a, 0, 0.76, 160, 2350, 0.051);
      burst(a, 0.013, 0.42, 2200, 9640, 0.047);
      strikeEnvelope(a, .99, .58, 1.29);
    } else if (cue === "slice") {
      sweep(a, 0, 0.94, 337, 66, 8e-3, 0.034);
      burst(a, 0, 0.83, 170, 1530, 0.029);
      burst(a, 2e-3, 0.46, 1320, 9100, 0.016);
      sweep(a, 0.019, 0.55, 564, 109, 4e-3, 0.021);
      for (let i = 0; i < 9; i++) {
        const t = 4e-3 + i * 7e-3 + rand4(0, 4e-3);
        burst(a, t, 0.32 - i * 0.024, 630, 4800, 4e-3);
        sweep(a, t, 0.19, rand4(700, 1800), 154, 19e-4, 4e-3);
      }
      for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * 1.35);
    } else if (cue === "refill") {
      contact(a, 1e-3, 0.35, 0.89);
      burst(a, 0.012, 0.12, 570, 5200, 0.054);
      contact(a, 0.109, 0.28, 1.35);
      for (let i = 0; i < 3; i++) ring2(a, 0.045 * i, 0.16, 328 * 1.5 ** i, 0.079);
    } else {
      const heavy = cue === "heavy", peak = 0.085;
      burst(a, 0, 0.57, 340, 1700, peak, 0.021);
      burst(a, peak * 0.46, 0.38, 1700, 8200, peak * 0.51, 0.017);
      sweep(a, 8e-3, 0.27, 120, heavy ? 740 : 1140, peak * 0.63, peak * 0.78);
      sweep(a, peak, 0.47, heavy ? 375 : 596, 65, 0.04, 0.052);
      ring2(a, peak, 0.138, heavy ? 1256 : 2073, 0.092);
      for (let i = 0; i < (heavy ? 17 : 9); i++) {
        const t = 0.021 + i * 0.013 + rand4(0, 9e-3);
        burst(a, t, rand4(0.14, 0.37), 3600, 14800, 2e-3);
        ring2(a, t, 0.073, rand4(2340, 5370), 4e-3);
      }
      if (heavy) {
        sweep(a, 0.29, 0.73, 168, 39, 0.016, 0.061);
        burst(a, 0.29, 0.55, 89, 1280, 0.044);
      }
    }
    if (cue === "launch" || cue === "sun") {
      for (let i = 0; i < a.length; i++) a[i] = 1.32 * Math.tanh(a[i]);
    }
    pulses.set(cue, clip);
    return clip;
  }

  function pulseSpace(dry, tail, delay, wet, room2) {
    const clip = buffer(room2 ? 0.64 : 1.48, 2);
    for (let ear = 0; ear < 2; ear++) {
      const a = clip.getChannelData(ear), wash = tail.getChannelData(ear);
      const echo = frame2(delay * (ear ? 1.18 : 1)), start = frame2(delay * 0.72);
      const k = room2 ? 0.46 : delay < 0.1 ? 0.31 : 0.14;
      let low = 0;
      for (let i = 0; i < dry.length; i++) {
        a[i] += dry[i];
        low += k * (dry[i] - low);
        a[i + echo] += low * wet * 0.23;
      }
      for (let i = start; i < a.length && i - start < wash.length; i++) a[i] += wash[i - start] * wet;
    }
    return clip;
  }
  // Gunfire has its own donor sample rate and noise positions. Baking
  // a take lazily must not disturb the impact, movement or shop stream.
  if (gunRate) return {
    report(at,key) {seed=at;return report(timbres[key]);},
    field(at,slap,room) {seed=at;return distanceTail(slap,room);},
    vane(at,v) {seed=at;return vaneVoice(v);},
    upgrade(at,i) {seed=at;return crunch(i);},
    brass(at,soft) {seed=at;return casing(soft);},
    pulse(at,cue) {seed=at;return pulse(cue);},
    pulseSpace
  };

  // Only finite, internal keys enter these caches. Cycle three takes of each
  // report, four hit takes and three casings, as in the donor's phone mix.
  const banks = new Map(), vanes = new Map(), surfaces = new Map();
  const upgrades = [], hits = [[], []], casings = [];
  function bank(voice) {
    const key = voice.bank;
    if (!banks.has(key)) banks.set(key, { shots: [], index: 0 });
    return banks.get(key);
  }
  return {
    rand: rand4, pulse,
    shot(voice) {
      const b = bank(voice);
      b.index = (b.index + 1 + Math.floor(random() * 2)) % 3;
      b.cold = !b.shots[b.index];
      return b.shots[b.index] ??= report(timbres[voice.bank]);
    },
    tail(voice, shot, room) {
      const b = bank(voice);
      // A first-time report and a full stereo reflection field are the two
      // heaviest builds. On cold shots use the donor's short reflection.
      if (b.cold) return shot.slap;
      return b[room ? "room" : "street"] ??= distanceTail(shot.slap, room);
    },
    moves(voice) { return bank(voice).moves ??= handling(voice.bank); },
    vane(voice) {
      if (!vanes.has(voice)) vanes.set(voice, vaneVoice(voice));
      return vanes.get(voice);
    },
    strike(kind) {
      if (!surfaces.has(kind)) surfaces.set(kind, materialStrike(kind));
      return surfaces.get(kind);
    },
    hit(head) { return hits[+head][Math.floor(random() * 4)] ??= impact(head); },
    upgrade(tier) { return upgrades[tier - 1] ??= crunch(tier - 1); },
    brass(soft) { return casings[soft ? 3 : Math.floor(random() * 3)] ??= casing(soft); }
  };
}
