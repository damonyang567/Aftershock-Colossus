// Last Ride Out 2, sound.js sources and foleyClips. Only the local player
// shoe and clothing takes are needed. Synthesize once off the game thread.
const tau2=2*Math.PI,unit=x=>Math.min(1,Math.max(0,x));
let seed=18793;
const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const white=()=>random()*2-1,rand=(a,b)=>a+(b-a)*random();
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
  function foot2(kind, roll2) {
    const grass = kind === "grass", wood = kind === "wood", rug = kind === "carpet";
    const edge3 = roll2 ? 3e-3 : rand(9e-3, 0.017);
    return take2(wood ? 0.39 : 0.32, (a) => {
      if (kind === "wet") {
        rub(a, 0, 0.82, 137, roll2 ? 1060 : 2360, 3e-3, 0.029);
        rub(a, 0.012, 0.5, 760, 6200, roll2 ? 0.021 : 6e-3, roll2 ? 0.048 : 0.026);
        for (let j = 0; j < 34; j++) {
          const size = random() ** 2, t = 3e-3 + random() ** 1.7 * (roll2 ? 0.17 : 0.09);
          const f = rand(1300, 4200) / (1 + 3 * size);
          rub(a, t, 0.05 + 0.18 * size, 960, 8600, 3e-4, rand(1e-3, 7e-3));
          mode(a, t, 0.019 + 0.125 * size, f, 13e-4 + 4e-3 * size, f * rand(21, 76));
        }
        return;
      }
      const soft = grass || rug;
      if (!roll2) {
        rub(a, 0, soft ? 0.16 : 0.37, 360, soft ? 1830 : 3160, 4e-3, 0.022);
        rub(a, edge3, 1.15, 56, soft ? 181 : 392, 17e-4, 0.024);
        rub(a, edge3 + 0.016, 0.78, 32, 134, 4e-3, 0.038);
        mode(a, edge3 + 3e-3, soft ? 0.24 : 0.37, rand(85, 106), 0.032, -440);
        mode(a, edge3 + 9e-3, 0.23, rand(142, 185), 0.019, -585);
        mode(a, edge3 + 0.019, 0.19, rand(51, 68), 0.041, -130);
      } else {
        rub(a, 0, 0.83, 78, soft ? 195 : 440, 3e-3, 0.026);
        rub(a, 0.034, rug ? 0.38 : 0.14, 260, soft ? 1380 : 2420, 0.018, 0.047);
      }
      if (rug) {
        for (let j = 0; j < 16; j++) rub(a, edge3 + rand(0, 0.102), 0.092, 310, rand(890, 2100), 2e-3, 0.011);
      } else if (kind === "tile") {
        rub(a, edge3, roll2 ? 0.56 : 1.22, 1170, 8410, 21e-5, 54e-4);
        rub(a, edge3 + 3e-3, 0.72, 390, 2920, 57e-5, 0.012);
        const size = rand(0.92, 1.08);
        for (const [f, v, d2] of [[484, 0.19, 0.012], [1223, 0.125, 9e-3], [2610, 0.094, 5e-3]]) {
          mode(a, edge3, v, f * size, d2, -470);
        }
        if (roll2) {
          const t = rand(0.02, 0.038), pitch = rand(640, 940);
          for (let j = 0; j < 7; j++) mode(a, t + j * 26e-4, 0.057, pitch + j * 27, 28e-4, 6800);
        }
      } else if (wood) {
        const pitch = rand(0.95, 1.05);
        for (const [f, v, d2] of [[112, 0.44, 0.074], [193, 0.41, 0.046], [329, 0.26, 0.057], [587, 0.18, 0.035], [1143, 0.096, 0.024]]) {
          mode(a, edge3, v, f * pitch, d2);
        }
        rub(a, edge3, 0.86, 710, 5100, 4e-4, 9e-3);
        if (roll2 && random() < 0.54) {
          let t = 0.02;
          for (let j = 0; j < 17; j++) {
            mode(a, t, rand(0.035, 0.13), rand(733, 851), 4e-3);
            t += rand(2e-3, 6e-3) + 29e-5 * j;
          }
        }
      } else {
        rub(a, edge3, grass ? 0.36 : 1.04, 530, grass ? 3180 : 6500, 8e-4, roll2 ? 0.023 : 0.012);
        if (!grass) mode(a, edge3, 0.27, rand(430, 565), 9e-3, -2640);
        for (let j = 0; j < (grass ? 10 : 6); j++) {
          const t = edge3 + random() ** 1.7 * (grass ? 0.136 : roll2 ? 0.105 : 0.04);
          const pressure2 = grass ? 1 - (roll2 ? 0.54 : 0.7) * unit((t - edge3) / 0.096) : 1;
          const force = rand(0.09, 0.31) * pressure2;
          if (grass) rub(a, t, force * 1.46, 480, rand(1900, 4900), 1e-3, 0.017);
          for (let k = 0; k < (grass ? 6 : 4); k++) {
            const at = t + rand(0, grass ? 0.028 : 0.012);
            rub(a, at, force * rand(0.27, 1), rand(580, 2400), rand(3500, 9200), 27e-5, grass ? rand(2e-3, 9e-3) : rand(6e-4, 3e-3));
            if (!grass && k === 0) mode(a, at, force * 0.48, rand(1200, 4200), rand(1e-3, 3e-3));
          }
        }
      }
    });
  }
  function scrape(kind) {
    const grass = kind === "grass", rug = kind === "carpet", wood = kind === "wood";
    const span3 = rand(0.112, 0.195), pitch = rand(0.87, 1.15);
    return take2(0.34, (a) => {
      rub(a, 0, 0.8, 83, wood ? 640 : 380, 0.016, 0.052);
      rub(a, 8e-3, 0.51, 310, rug ? 1460 : grass ? 3420 : 5220, 0.019, 0.054);
      for (let j = 0; j < 36; j++) {
        const u = random(), t = 6e-3 + u * span3, v = rand(0.14, 0.49) * Math.sin(Math.PI * u);
        if (kind === "tile") {
          const f = pitch * (735 + 295 * u + rand(-14, 14));
          mode(a, t, v * 0.51, f, 48e-4, 4030);
          rub(a, t, v * 0.67, 950, 5300, 1e-3, 5e-3);
        } else if (wood) {
          const f = pitch * (390 + 260 * u + rand(-21, 21));
          mode(a, t, v * 0.76, f, 6e-3, -1420);
          mode(a, t, v * 0.39, 2.16 * f, 4e-3);
        } else if (grass || rug) {
          rub(a, t, v, grass ? 790 : 280, grass ? rand(3100, 7300) : 1690, 1e-3, grass ? 9e-3 : 0.016);
        } else {
          rub(a, t, v * 1.5, rand(530, 1820), rand(3800, 9500), 3e-4, rand(1e-3, 5e-3));
          if (j % 4 === 0) mode(a, t, v * 0.56, rand(980, 3400), 2e-3);
        }
      }
      rub(a, span3, 0.73, 91, rug ? 320 : 820, 2e-3, 0.023);
      if (wood) mode(a, span3, 0.32, 174 * pitch, 0.035);
    });
  }
  function cloth() {
    return take2(0.38, (a) => {
      const span3 = rand(0.106, 0.21);
      for (let j = 0; j < 28; j++) {
        const u = random(), t = u * span3, v = rand(0.06, 0.28) * Math.sin(Math.PI * u);
        rub(a, t, v, rand(210, 780), rand(1240, 3210), 3e-3, 0.016);
        rub(a, t, v * 0.46, 1840, rand(4300, 8900), 1e-3, 9e-3);
      }
      rub(a, span3 * 0.87, 0.3, 120, 720, 7e-3, 0.031);
      rub(a, span3, 0.22, 340, 2350, 2e-3, 0.019);
      rub(a, span3 + 0.027, 0.17, 430, 2800, 1e-3, 0.013);
    });
  }
  function creak() {
    return take2(0.91, (a) => {
      const pitch = rand(0.79, 1.28), span3 = rand(0.21, 0.45);
      for (let t = 0; t < span3; ) {
        const u = t / span3, force = Math.sin(Math.PI * u), v = rand(0.1, 0.41) * force;
        mode(a, t, v, 372 * pitch, 9e-3);
        mode(a, t, v * 0.54, 842 * pitch, 6e-3);
        mode(a, t, v * 0.28, 1270 * pitch, 5e-3);
        rub(a, t, v, 510, 3700, 2e-4, 2e-3);
        t += rand(0.86, 1.14) * (0.016 - 0.012 * force + 2e-3 * Math.sin(17 * u));
      }
      for (const t of [span3 + 0.024, span3 + rand(0.093, 0.25)]) {
        rub(a, t, 0.39, 220, 1930, 5e-4, 9e-3);
        mode(a, t, 0.21, 182 * pitch, 0.024);
      }
    });
  }
  return {foot:foot2,scrape,cloth,creak};
}
onmessage=({data})=>{
 const rate=Math.min(24000,data.rate),transfer=[],clips={};
 const make=sources({sampleRate:rate,createBuffer(n,size){
  const a=new Float32Array(size);transfer.push(a.buffer);
  return {a,getChannelData:()=>a};
 }});
 const render=(name,count,build)=>{clips[name]=Array.from({length:count},()=>build().a);};
 for(const kind of ['asphalt','grass','wood','carpet','tile','wet']){
  render(kind,kind==='tile'?4:5,()=>make.foot(kind,false));
  render(kind+'Toe',kind==='tile'?3:4,()=>make.foot(kind,true));
  if(kind!=='wet')render(kind+'Scuff',kind==='tile'?2:3,()=>make.scrape(kind));
 }
 render('cloth',6,make.cloth);render('creak',3,make.creak);
 postMessage({rate,clips},transfer);
};
