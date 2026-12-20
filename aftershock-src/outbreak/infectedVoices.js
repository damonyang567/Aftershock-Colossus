import {streetChorus} from './streetChorus.js';
import {nearbyWalls} from './weatherSound.js';
import {byBlock} from '../ways.js';
import {plant,transparent,sequence} from '../solid/matter.js';

// Last Ride Out's field voice selection, throat pool and positional direct path.
// The snapshot adapter supplies stable actors and rays against the live map.
// Match Last Ride Out's .44 master through the shared .862 master.
const voiceTrim = .44 / .862;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rearLunges = new WeakMap();

// Both mixers share the device clock. Only background voices and returns
// yield to these beats. A bite or a special's fuse must stay directional.
const priority = new WeakMap();
export function combatFocus(ctx, round) {
  let beats = priority.get(ctx);
  if (!beats) priority.set(ctx, beats = {attackUntil: 0, roundUntil: 0});
  if (round) beats.roundUntil = ctx.currentTime + (round === 'clear' ? .58 : 1.12);
  return beats;
}

// Bake the pressure drop into the wet rupture once per take. Soften the
// first splash because a chain can start identical samples together.
// Keep the original gulps as the low note runs out.
function rupture(pcm, rate) {
  const step = 2 * Math.PI / rate, fall = Math.exp(-1 / (.087 * rate));
  const bend = Math.exp(-1 / (.023 * rate)), end = Math.min(pcm.length, Math.ceil(.32 * rate));
  let phase = 0, weight = 1, pitch = 1;
  for (let i = 0; i < end; i++) {
    phase += step * (49 + 89 * pitch);
    const attack = Math.min(1, i / (.046 * rate));
    const wet = pcm[i] * (.74 - .61 * pitch);
    const x = wet + .35 * weight * attack * Math.sin(phase);
    const over = Math.abs(x) - .48;
    const shaped = over > 0 ? Math.sign(x) * (.48 + over / (1 + 4 * over)) : x;
    pcm[i] += (shaped - pcm[i]) * Math.min(1, (end - 1 - i) / (.04 * rate));
    weight *= fall;
    pitch *= bend;
  }
}

// Time, fold Hz, pressure, jaw, air. The runner's voice breaks at the crest.
// The Brute opens out before its .67 s charge. The Bloater draws breath
// between gulps and goes tight just before the .78 s fuse runs out.
const cries=[
  ['walkerlunge',.25,[
    [0,96,0,.16,.93],[.06,123,.87,.37,.76],[.21,154,1,.74,.36],
    [.48,111,.91,.81,.43],[.69,78,.64,.42,.71],[1,56,0,.15,.97]]],
  ['sprintercall',.91,[
    [0,136,0,.14,.96],[.07,170,.45,.32,.71],[.17,317,.92,.83,.23],
    [.32,449,1,1,.11],[.51,472,.94,.95,.12],[.57,328,.51,.7,.38],
    [.62,391,.86,.9,.21],[.79,275,.67,.72,.42],[1,119,0,.12,.96]]],
  ['sprinterlunge',.27,[
    [0,282,0,.22,.9],[.08,413,.73,.51,.69],[.23,385,1,.84,.19],
    [.39,282,.76,.95,.41],[.54,173,.86,.63,.44],[.78,128,.51,.35,.76],
    [1,78,0,.17,1]]],
  ['bloaterwarn',.79,[
    [0,89,0,.22,.85],[.09,131,.87,.58,.36],[.22,95,.35,.16,.81],
    [.36,158,.94,.65,.26],[.53,121,.52,.19,.61],[.7,193,.96,.6,.4],
    [.9,227,1,.4,.81],[1,137,0,.12,1]]],
  ['brutewarn',.79,[
    [0,61,0,.14,.77],[.08,84,.89,.52,.31],[.19,73,.57,.34,.47],
    [.36,115,1,.95,.21],[.61,136,.97,1,.29],[.79,101,.85,.76,.48],
    [1,54,0,.21,.91]]],
  ['bloatercall',.78,[
    [0,84,0,.18,.86],[.14,114,.8,.58,.37],[.28,78,.22,.14,.82],
    [.42,106,.93,.62,.28],[.57,91,.52,.31,.55],[.64,83,.15,.19,.86],
    [.78,66,.74,.44,.53],[1,54,0,.11,.97]]],
  ['brutecall',.78,[
    [0,72,0,.23,.81],[.11,102,1,.85,.24],[.29,89,.88,.91,.33],
    [.48,64,.34,.29,.59],[.61,79,.83,.69,.36],[.84,55,.49,.32,.55],
    [1,41,0,.17,.97]]],
  ['sprintercall',.81,[
    [0,179,0,.12,.94],[.08,282,.85,.84,.37],[.18,251,.66,.4,.34],
    [.31,352,.98,.87,.16],[.53,509,.96,.96,.09],[.68,468,.88,.92,.19],
    [.77,251,.62,.54,.51],[1,138,0,.19,.93]]],
  ['walkerlunge',.32,[
    [0,84,0,.11,.94],[.05,107,.92,.25,.46],[.2,79,.65,.33,.62],
    [.39,135,1,.67,.28],[.63,91,.86,.43,.47],[.77,67,.47,.25,.89],
    [1,46,0,.19,1]],true],
  ['sprinterlunge',.34,[
    [0,132,0,.16,.92],[.06,190,.86,.43,.47],[.19,168,.53,.36,.72],
    [.32,298,1,.89,.33],[.48,234,.86,.72,.44],[.65,106,.7,.41,.63],
    [1,69,0,.18,1]]]
];

// Outbreak foley's wet toe lift, down in the throat. Larger air
// pockets ring lower and longer. Smaller ones crowd the fuse.
function* bubbles(pcm,rate,random,warn){
  const count=warn?29:19;
  for(let j=0;j<count;j++){
    if(j&&!(j%4))yield;
    const u=(j+.86*random())/count,start=Math.floor(pcm.length*(warn?u*(1.76-.83*u):.92*u));
    const size=random()**2,hz=(730+1390*random())/(1+4*size);
    let phase=0,step=2*Math.PI*hz/rate,v=(.14+.49*size)*(warn?.68+.63*u:1);
    const decay=.002+.016*size,fall=Math.exp(-1/(rate*decay));
    const end=Math.min(pcm.length,start+Math.ceil(6*rate*decay));
    for(let i=start;i<end;i++){
      pcm[i]+=v*(Math.sin(phase)+.23*(random()*2-1))*Math.min(1,(pcm.length-1-i)/80);
      phase+=step;step+=hz*244/(rate*rate);v*=fall;
    }
  }
}

// Outbreak dogSound.utter and foley.throat. Print folds, breath and
// mouth resonances into one mono take, leaving the live graph unchanged.
// Work in small slices, publishing only complete takes. Until then the
// original worker clip or its cold fallback can still warn immediately.
export function* printCries(ctx,bank){
  const rate=22050,tau=2*Math.PI,{sin,cos,exp,PI}=Math;
  const blast=bank.bloaterdeath?.[0];
  if(blast){
    rupture(blast instanceof Float32Array?blast:blast.getChannelData(0),rate);
    yield;
  }
  for(let take=0;take<cries.length;take++){
    const [key,seconds,shape,alternate]=cries[take],runner=key.startsWith('sprinter'),wet=key.startsWith('bloater');
    const original=!runner&&!alternate&&bank[key]?.[0];
    const dry=original instanceof Float32Array?original:original?.getChannelData?.(0);
    const rng=sequence(8147+1469*take),noise=()=>rng()*2-1;
    const clip=ctx.createBuffer(1,Math.ceil(seconds*rate),rate),pcm=clip.getChannelData(0);
    const bite=key==='walkerlunge',size=runner?1.12:wet?.9:bite?.98:.76;
    const rough=runner?.32:wet?.81:1,n=pcm.length;
    const backing=wet?.27:bite?.32:.74;
    const bands=[105,164,234,406,770].map((width,k)=>{
      const r=exp(-PI*width/rate);
      return {r,g:(1-r)*[.69,1.26,.95,.59,.33][k],x:0,y:0,c:0};
    });
    const rattle=24+rng()*13;
    let phase=1,cycle=0,hz=0,force=0,open=0,low=0,last=0,prev=0,segment=1;
    for(let j=0;j<n;j+=32){
      if(j && !(j%512))yield;
      const u=j/n,t=j/rate;
      while(u>shape[segment][0])segment++;
      const l=shape[segment-1],r=shape[segment],x=(u-l[0])/(r[0]-l[0]),mix=x*x*(3-2*x);
      const f=(l[1]+(r[1]-l[1])*mix)*(1+.023*sin(t*43)+.016*sin(t*71));
      const pressure=l[2]+(r[2]-l[2])*mix,jaw=l[3]+(r[3]-l[3])*mix,air=l[4]+(r[4]-l[4])*mix;
      const fry=rough*(.64+.36*sin(t*tau*rattle+1.7*sin(35*t)));
      const w=tau*size/rate;
      bands[0].c=2*bands[0].r*cos(w*(172+jaw*92));
      bands[1].c=2*bands[1].r*cos(w*(386+jaw*497));
      bands[2].c=2*bands[2].r*cos(w*(1040+jaw*451));
      bands[3].c=2*bands[3].r*cos(w*(2370-jaw*243));
      bands[4].c=2*bands[4].r*cos(w*(3310+jaw*684));
      const end=Math.min(j+32,n);
      for(let i=j;i<end;i++){
        if(phase>=1){
          phase--;cycle++;
          hz=f*(1+noise()*(.016+.18*fry));
          open=.54+.14*noise();
          force=(1+.19*noise())*(cycle%2?1:1-.87*fry)*(rng()<.17*fry?.15:1);
        }
        // A slow opening and abrupt closure excite the tract. Alternate
        // weak closures and short dropouts give the low growl its rattle.
        const q=phase/open;
        const fold=q<.74?sin(PI*q/.74):q<1?-2.85*sin(PI*(q-.74)/.26):0;
        phase+=hz/rate;
        const white=noise();
        low+=.57*(white-low);
        const breath=(low+.17*white)*(.83+.48*Math.abs(fold)*force);
        const src=force*fold*(1-air)+breath*air*1.89,drive=src-prev;
        prev=last;last=src;
        let sum=0;
        for(let k=0;k<bands.length;k++){
          const b=bands[k],v=b.g*drive+b.c*b.x-b.r*b.r*b.y;
          b.y=b.x;b.x=v;sum+=v;
        }
        const body=(runner?.09:.24)*sin(tau*phase)*(1-air)*force;
        const env=pressure*(1-.42*fry)*Math.min(1,i/28,(n-1-i)/82);
        const throat=env*Math.tanh(1.63*(sum+body+.08*air*breath));
        pcm[i]=(dry?.[i]??0)*backing+throat*(wet?.54:.84);
      }
    }
    if(wet){yield;yield* bubbles(pcm,rate,rng,key==='bloaterwarn');}
    yield;
    let peak=.001;
    for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(pcm[i]));
    const trim=.89/peak;
    for(let i=0;i<n;i++)pcm[i]*=trim;
    if(bite&&!alternate)rearLunges.set(ctx,clip);
    if(runner||alternate)(bank[key]??=[]).push(clip);
    else bank[key]=[clip];
    yield;
  }
}

// Outbreak creatureSound.bake, one requested take at a time. The normal
// two worker packets contain the full throat and dog banks. This path also
// supplies a rear lunge immediately, even during a cold start.
// States of creatureClips' private LCG at the start of each bake. A warning
// can skip the preceding takes and still match the worker sample for sample.
const takeSeed={
  crawlercall:3591,crawlerdeath:3408997421,brutecall:3671222243,brutedeath:3750647208,
  brutewarn:1041301881,bloatercall:1495278838,bloaterdeath:1989890643,
  bloaterwarn:2456510308,bruteland:1052820473,walkerlunge:285919905
};
export function creatureTake(ctx,key){
  // The combat mixer also asks for this take when a pursuer closes behind us.
  if(key==='walkerlunge'&&rearLunges.has(ctx))return rearLunges.get(ctx);
  const rate=22050,tau=2*Math.PI,random=sequence(takeSeed[key]??3591);
  const kind=key.startsWith('bloater')?'bloater':key.startsWith('brute')?'brute':
    key.startsWith('crawler')?'crawler':key.startsWith('walker')?'walker':'';
  const cue=key.slice(kind.length);
  const seconds=cue==='land'?.53:cue==='lunge'?.25:cue==='death'?.94:cue==='warn'?.79:.78;
  const clip=ctx.createBuffer(1,Math.ceil(seconds*rate),rate),samples=clip.getChannelData(0);
  const dead=cue==='death',warn=cue==='warn';
  function layer(at,span,start,end,air,volume,decay=4,rough=.4){
    const n=Math.floor(span*rate),offset=Math.floor(at*rate);
    let phase=0,low=0,flutter=0;
    for(let j=0;j<n&&offset+j<samples.length;j++){
      const u=j/n,t=j/rate,r=random()*2-1;
      low+=.19*(r-low);flutter+=.003*(r-flutter);
      const pitch=(start+(end-start)*u*(2-u))*(1+rough*(.074*Math.sin(67*t)+flutter*2));
      phase+=tau*pitch/rate;
      const pulse=Math.sin(phase)+rough*(.42*Math.sin(2.04*phase)+.31*Math.sin(phase*.487));
      const throat=Math.tanh(pulse*(1+rough*2)+low*rough*1.7);
      const body=(1-air)*throat+air*(low*1.9+r*.21);
      const env=Math.min(1,t*180,(1-u)*18)*Math.exp(-decay*u);
      samples[offset+j]+=volume*env*body;
    }
  }
  if(cue==='lunge'){
    layer(0,.21,148,293,.39,.49,1.65,.87);
    layer(.046,.19,287,83,.83,.58,2.2,.72);
  }else if(kind==='crawler'){
    for(const t of [0,.092,.223])layer(t,.122,dead?143:399,dead?39:201,.69,.57,5);
    layer(.16,.48,dead?253:98,dead?49:278,.31,.32,2.6,.85);
  }else if(kind==='brute'){
    if(cue!=='land'){
      layer(0,.71,68,warn?121:34,.28,.59,warn?1.1:2.5,.93);
      layer(.038,.65,107,warn?166:48,.51,.36,2,.76);
    }
    if(dead||cue==='land'){
      const t=dead?.4:0;
      layer(t,.48,126,28,.21,.88,5,.18);layer(t+.077,.32,161,55,.87,.57,4);
    }
  }else if(kind==='bloater'){
    layer(0,.77,dead?210:86,dead?26:218,dead?.61:.84,dead?1:.47,dead?5:1.7);
    for(let i=0;i<7;i++){
      const f=91+random()*129;
      layer(.018+i*(dead?.038:.087),.134,f,warn?f*2.8:dead?f*.29:f*1.73,.14,.39,4,.1);
    }
    if(dead)rupture(samples,rate);
  }else if(key.startsWith('voice')){
    // The three roots and false-fold coupling of foley.throats. Use
    // the same rough layers as the specials until full takes arrive.
    const r=+key[5],root=[78,99,129][r],rough=[.84,.52,.36][r];
    layer(0,.56,root*.82,root*1.26,.31,.34,1.29,rough);
    layer(.22,.54,root*1.21,root*.7,.42,.31,1.84,rough);
  }else if(key.startsWith('breath')||key==='pant'){
    const inward=key.endsWith('1');
    for(const at of [0,.263])layer(at,.22,inward?92:168,inward?168:92,.96,.36,2.8);
  }else if(key==='paw'){
    layer(0,.093,174,67,.72,.37,5);layer(.048,.068,211,113,.84,.2,4);
  }else if(key==='snarl'||key==='growl'){
    const bite=key==='snarl';
    layer(0,bite?.21:.43,bite?104:87,bite?213:103,.27,.54,1.03,.93);
    layer(bite?.18:.37,bite?.27:.39,bite?213:123,84,.55,.44,1.83,.89);
  }else if(cue==='death'){
    layer(0,.35,927,159,.36,.44,2.4,.29);
  }else{
    for(const at of key==='call'?[0]:[0,.28])layer(at,.27,326,82,.29,.53,2.8,.69);
  }
  return clip;
}

export function voiceBlock(nav, listener, earY, x, y, z) {
  const dx = x - listener[0], dy = y - earY, dz = z - listener[1];
  const distance = Math.hypot(dx, dy, dz);
  if (!(distance > .01)) return 0;
  const hit = nav?.trace?.(listener[0], earY, listener[1], dx, dy, dz, distance);
  // Translate the original polygon, segment and small-object strengths
  // to the live ray's solid wall, glass panel and foliage hits.
  return !hit ? 0 : plant(hit.mat) ? 0.32 : transparent(hit.mat) ? 0.55 : 1;
}

function speaking(voices, a) {
  for (let i = 0; i < voices.length; i++) if (voices[i].actor === a) return true;
  return false;
}
function flank(g, voices2, nearD, sn, cs) {
  if (g.state !== "wave" || g.boss || g.actors.length < 2) return;
  let choice, limit2 = Math.min(6, nearD + 2.4) ** 2;
  for (const a of g.actors) {
    if (a.dead || a.special || a.boss || a.entry || a.repulse || a.frozenUntil > g.time) continue;
    const x2 = a.p[0] - g.p[0], z2 = a.p[1] - g.p[1], d2 = x2 * x2 + z2 * z2;
    if (d2 >= limit2 || x2 * sn + z2 * cs < -0.25 * Math.sqrt(d2) || speaking(voices2,a)) continue;
    choice = a;
    limit2 = d2;
  }
  return choice;
}

export function infectedVoices(ctx, output) {
  const beats = combatFocus(ctx);
  const random=sequence(15737),rand3=(lo,hi)=>lo+(hi-lo)*random();
  const compact=typeof detail==='number'&&detail<1||typeof pointer!=='undefined'&&pointer.touch;
  const live = new Set(), voices2 = [], releasing = new Set(), shortlist = [], group = [], listener = [0, 0];
  const g = {p: listener, actors: [], voices: voices2, state: "wave"};
  const previousTake = [-1, -1, -1];
  let cast2 = new WeakMap(), lastCaller, caller;
  let farAt = 0, intakeAt = 0, groupAt = 0, shriekAt = 0, shriekTake = 0, nav;
  const bank3 = {
    call: (r, i) => clipAt("voice" + r, i, 16000),
    breath: (r, i, inward) => clipAt(`breath${r}${+inward}`, i, 16000)
  };
  let tempo = 1, earHeight, earY, sn, cs, sp, cp, clipAt;
  const heightOf = a => a.mouth ?? 1.68*a.scale;
  const elevation = p => p.floor ?? 0;
  const trace = a => voiceBlock(nav, listener, earY, a.p[0], elevation(a.p) + heightOf(a), a.p[1]);
  function gain(to, value = 1) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(to);
    return node;
  }
  function filter(to, hz3, type = "lowpass", q2 = 0.62) {
    const node = byBlock(ctx.createBiquadFilter());
    node.type = type;
    node.frequency.value = hz3;
    node.Q.value = q2;
    if (to) node.connect(to);
    return node;
  }
  function source(clip, to, rate6 = 1) {
    const node = ctx.createBufferSource();
    node.buffer = clip;
    node.playbackRate.value = rate6;
    node.connect(to);
    live.add(node);
    node.onended = () => { node.disconnect(); live.delete(node); };
    return node;
  }
  function pool(limit2, build) {
    const slots = [];
    const acquire = (until, reserve = 0) => {
      if (reserve && slots.length >= limit2 - reserve) {
        let busy2 = 0;
        for (const s3 of slots) if (s3.until > ctx.currentTime && ++busy2 >= limit2 - reserve) return;
      }
      let slot = slots.find((s3) => s3.until <= ctx.currentTime);
      if (!slot) {
        if (slots.length >= limit2) return;
        slot = build();
        slots.push(slot);
      }
      slot.until = until;
      return slot;
    };
    acquire.reset = () => { for (const slot of slots) slot.until = 0; };
    return acquire;
  }
  // Cancel the last actor's ramps on reuse. Don't keep scheduling the
  // same stationary mouth, closed wall or silent reflection every tick.
  const targets=new WeakMap();
  function tune(param,value,initial,pace=.036){
    if(initial){
      param.cancelScheduledValues?.(0);
      param.value=value;
    }else{
      const old=targets.get(param);
      if(old!==undefined&&Math.abs(value-old)<=.000001+.004*Math.abs(old))return;
      param.setTargetAtTime(value,ctx.currentTime,pace);
    }
    targets.set(param,value);
  }
  function spatial() {
    if (ctx.createPanner) {
      const head = byBlock(ctx.createPanner());
      head.panningModel = "HRTF";
      head.rolloffFactor = 0;
      head.connect(output);
      return { head, input: filter(head, 8500) };
    }
    if(!ctx.createChannelMerger||!ctx.createDelay){
      const stereo=byBlock(ctx.createStereoPanner?.())??ctx.createGain();
      stereo.connect(output);
      return {stereo,input:filter(stereo,8500)};
    }
    const input = ctx.createGain(), stereo = ctx.createChannelMerger(2), ears = [];
    stereo.connect(output);
    for (let i = 0; i < 2; i++) {
      const delay = ctx.createDelay(2e-3), ear = ctx.createGain(), tone = filter(ear, 8500);
      input.connect(delay).connect(tone);
      ear.connect(stereo, 0, i);
      ears.push({ sign: i * 2 - 1, delay: delay.delayTime, gain: ear.gain, cutoff: tone.frequency });
    }
    return { input, ears };
  }
  function locate(bus, dx, y, dz2, cutoff, initial) {
    const x2 = dx * cs - dz2 * sn, z2 = dx * sn + dz2 * cs;
    const set = (param, value) => tune(param,value,initial,.021);
    if (bus.head) {
      if (!bus.head.positionX) {
        bus.head.setPosition?.(x2, cp * y + sp * z2, cp * z2 - sp * y);
        set(bus.input.frequency, cutoff);
        return;
      }
      set(bus.head.positionX, x2);
      set(bus.head.positionY, cp * y + sp * z2);
      set(bus.head.positionZ, cp * z2 - sp * y);
      set(bus.input.frequency, cutoff);
      return;
    }
    const side = clamp(x2 / Math.max(0.1, Math.hypot(x2, y, z2)), -1, 1);
    if(bus.stereo){
      if(bus.stereo.pan)set(bus.stereo.pan,.88*side);
      set(bus.input.frequency,cutoff);
      return;
    }
    const lag = 0.0875 * (Math.asin(side) + side) / 343;
    for (const e of bus.ears) {
      const facing = e.sign * side;
      set(e.delay, Math.max(0, -e.sign * lag));
      set(e.gain, 0.72 + 0.32 * facing);
      set(e.cutoff, 310 + (cutoff - 310) / (1 + 2.31 * Math.max(0, -facing)));
    }
  }
  // Outbreak soundscape.bounce for axis-aligned voxel faces. Intersect
  // the ray to the mirrored mouth, then check that this part of the face
  // still exists. A hole beside the listener must not echo like a wall.
  function reflections(v,dx,dy,dz){
    const grid=nav?.grid;
    if(v.floor){
      const p=v.actor.p,hit=grid?.ray?.(p[0],elevation(p)+.18,p[1],0,-1,0,.45,false);
      const soft=hit&&(plant(hit.m)||[2,3,46,48,59].includes(hit.m));
      v.reflect=hit?(soft?.13:.32):grid?.ray?0:.13;
      v.floorTone.frequency.value=soft?790:3300;
    }
    let count=0;
    if(v.echoes.length&&v.block<1)for(const wall of nearbyWalls(grid,listener[0],earY,listener[1])){
      const {u,v:n}=wall;
      const h=(wall.x-listener[0])*u+(wall.z-listener[1])*n,k=h-dx*u-dz*n;
      if(h<=.06||k<=.06)continue;
      const f=h/(h+k),x=(dx+2*k*u)*f,y=dy*f,z=(dz+2*k*n)*f;
      const r=Math.hypot(x,y,z);
      const hit=grid.ray(listener[0],earY,listener[1],x/r,y/r,z/r,r+.15,false);
      if(!hit||Math.abs(hit.d-r)>.14||plant(hit.m))continue;
      const e=v.echoes[count++];
      e.x=listener[0]+x;e.y=earY+y;e.z=listener[1]+z;
      e.scatter=hit.m===48||hit.m===46?.32:transparent(hit.m)?.76:1;
      if(count===v.echoes.length)break;
    }
    for(let i=count;i<v.echoes.length;i++)v.echoes[i].scatter=0;
  }
  function place(v, initial) {
    const a = v.actor, p = a.p, t = ctx.currentTime;
    const dx = p[0] - listener[0], dz2 = p[1] - listener[1], dy = elevation(p) + heightOf(a) - earY;
    const d2 = a.d ?? Math.hypot(dx, dy, dz2), r = Math.max(0.1, d2), rear4 = clamp((dx * sn + dz2 * cs) / r);
    const away = clamp((dx * Math.sin(a.yaw) + dz2 * Math.cos(a.yaw)) / r);
    if (initial || t >= v.traceAt) {
      v.block = trace(a);
      reflections(v,dx,dy,dz2);
      v.traceAt = t + (d2>10 ? .19 : .127);
    }
    const block = v.block;
    const set = (param, value) => tune(param,value,initial);
    if (!initial && t > v.time) {
      const closing = clamp((v.range - d2) / (t - v.time), -15, 15);
      // A groan strains up on the vowel, then loses pitch as the air
      // gives out. Keep the two halves of a breath and the shriek intact.
      const u=(t-v.at)*v.speed;
      const bend=v.breath||v.shriek?1:1+.063*clamp(4*u)-.134*clamp(2.8*(u-.52));
      tune(v.source.playbackRate,v.rate*bend*343/(343-closing),false,.076);
    }
    v.time = t;
    v.range = d2;
    // Leave the closing runner and flank breath intact. Soften sustained
    // vowels and their reflections together, then let the street return.
    const focus=a.swung ? .37 : g.warning||g.boss ? .52 :
      v.shriek||v.breath ? 1 : t<beats.roundUntil ? .56 : t<beats.attackUntil ? .67 : 1;
    tune(v.level.gain, v.power * focus * voiceTrim / (1 + d2 * (v.breath ? .25 : .129)),
      initial, focus<1 ? .013 : .076);
    set(v.dry.gain, (1 - 0.79 * block) * (1 - 0.16 * rear4) * (1 - 0.21 * away));
    const clear = (1 - 0.83 * block) * (1 - 0.46 * rear4) * (1 - 0.39 * away);
    locate(v.bus, dx, dy, dz2, 310 + 10700 * clear / (1 + 0.047 * d2), initial);
    if(!v.floor)return;
    const path = Math.sqrt(d2 * d2 + 4 * earHeight * heightOf(a));
    set(v.floor.delayTime, (path - d2) / 343);
    set(v.floorLevel.gain, path ? v.reflect * d2 / path * (1 - block) : 0);
    for(const e of v.echoes){
      if(!e.scatter){set(e.gain,0);continue;}
      const x=e.x-listener[0],y=e.y-earY,z=e.z-listener[1];
      const length=Math.hypot(x,y,z)+Math.hypot(dx-x,dy-y,dz2-z);
      set(e.pan,.89*(x*cs-z*sn)/Math.max(.1,Math.hypot(x,z)));
      set(e.delay,clamp((length-d2)/343,.002,.3));
      set(e.hz,3410*(1-.62*block)/(1+.024*length));
      set(e.gain,e.scatter*.46*(d2+3)/(length+3)*(1-.61*block));
    }
  }
  const throat = pool(4, () => {
    const bus = spatial(), dry = gain(bus.input), level = gain(dry);
    const echoes=[];
    if(!ctx.createDelay)return {bus,dry,level,echoes};
    const floor = ctx.createDelay(0.03), floorLevel = gain(dry), floorTone = filter(floorLevel, 790);
    level.connect(floor).connect(floorTone);
    if(ctx.createStereoPanner)for(let i=0;i<(compact?1:2);i++){
      const delay=ctx.createDelay(.3),pan=byBlock(ctx.createStereoPanner()),amp=gain(pan,0),tone=filter(amp,3410);
      level.connect(delay).connect(tone);pan.connect(output);
      echoes.push({delay:delay.delayTime,pan:pan.pan,gain:amp.gain,hz:tone.frequency});
    }
    return {bus, dry, level, floor, floorLevel, floorTone,echoes};
  });
  function person(a, t) {
    let s3 = cast2.get(a);
    if (s3) return s3;
    const build = Math.round((a.build ?? 0.5) * 1e3), style = Math.round((a.style ?? 0.5) * 1e3);
    let bits = Math.imul(build * 1024 + style + 1, 2654435761);
    bits = Math.imul(bits ^ bits >>> 16, 2246822507) >>> 0;
    const accent = bits / 4294967296;
    s3 = {
      a,
      accent,
      register: build < 331 ? 2 : build < 668 ? 1 : 0,
      pitch: (0.902 + 193e-6 * style) / Math.max(0.5, a.scale ?? 1),
      take: bits % 3,
      pair: bits >> 11 & 1,
      called: t - 6 - 5 * accent,
      breathed: t - 3 - 3 * accent,
      release: 0,
      rest: 0,
      pause: 0
    };
    cast2.set(a, s3);
    return s3;
  }
  function choose(g, roster, t, lo, hi, breath = false, side = false) {
    shortlist.length = 0;
    const lo2=lo*lo, hi2=hi*hi;
    const lx=lastCaller ? lastCaller.p[0]-listener[0] : 0, lz=lastCaller ? lastCaller.p[1]-listener[1] : 0;
    const prior=lx*lx+lz*lz;
    for (const a of roster) {
      if (a.dead || a.special || a.entry || a.repulse || a.frozenUntil > g.time || a.kind === "burnt") continue;
      const dx = a.p[0] - listener[0], dz2 = a.p[1] - listener[1], range2 = dx*dx + dz2*dz2;
      if (range2 < lo2 || range2 >= hi2 || speaking(voices2,a)) continue;
      const s3 = person(a, t);
      if (breath && s3.release) continue;
      const d2 = a.d ?? Math.sqrt(range2 + (elevation(a.p) + heightOf(a) - earY)**2);
      if (breath) {
        const flank2 = side && !a.boss && range2 < 36 && dx * sn + dz2 * cs >= -0.25 * Math.sqrt(range2);
        s3.score = Math.min(10, t - s3.breathed) - s3.pause - 1.22 * d2 + (flank2 ? 1.35 : 0) - Math.max(0, 3 - (t - s3.called));
      } else {
        let separation = 0;
        if (lastCaller) {
          separation = 1 - (lx * dx + lz * dz2) / Math.max(0.01, Math.sqrt(range2*prior));
        }
        s3.score = Math.min(29, t - s3.called) - s3.rest - 0.21 * d2 + 1.31 * separation + (s3.release ? 1.7 : 0);
      }
      s3.score += s3.accent * 0.38;
      let i = shortlist.length;
      while (i) {
        const b = shortlist[i - 1];
        if (b.score > s3.score || b.score === s3.score && (b.a.p[0] < a.p[0] || b.a.p[0] === a.p[0] && b.a.p[1] <= a.p[1])) break;
        i--;
      }
      if (i < 3) {
        for (let j = Math.min(2, shortlist.length); j > i; j--) shortlist[j] = shortlist[j-1];
        shortlist[i] = s3;
      }
    }
    if (shortlist.length === 1) {
      const mouth2 = shortlist[0].a;
      shortlist.length = 0;
      return mouth2;
    }
    let best = -Infinity, mouth;
    for (const s3 of shortlist) {
      if (s3.score <= best) break;
      const score2 = s3.score - (breath ? 10 : 19) * trace(s3.a);
      if (score2 > best) {
        mouth = s3.a;
        best = score2;
      }
    }
    shortlist.length = 0;
    return mouth;
  }
  function vocal(a, breath, aside = false, chorus = false, shriek = false) {
    // Wait one pose for a velocity sample. A long generic cry here
    // would occupy the runner's mouth through most of a short approach.
    if(a.kind===1&&a.arriving)return;
    const t = ctx.currentTime, s3 = person(a, t), inward = breath && !s3.release;
    let take2 = breath ? inward ? 1 - s3.pair : s3.pair : (s3.take + 1 + (random() < 0.5 ? 1 : 0)) % 3;
    if (!breath && take2 === previousTake[s3.register]) take2 = 3 - s3.take - take2;
    const scream = shriek && clipAt('sprintercall',shriekTake,22050);
    const clip = scream || (breath ? bank3.breath(s3.register, take2, inward) : bank3.call(s3.register, take2));
    if (!clip) return;
    const d2 = a.d ?? Math.hypot(dist(a.p, listener), elevation(a.p) + heightOf(a) - earY);
    const rush=(a.approach||0)*(a.effort||0);
    const inflection=shriek?(scream?1:1.5):breath?.91+.21*rush:a.kind===1?1.09:.83+.085*s3.accent;
    const rate6 = s3.pitch * rand3(0.964, 1.036) * tempo * inflection;
    const end4 = t + d2 / 343 + clip.duration / rate6 * 1.05, v = throat(end4 + 0.31, chorus ? 2 : 0);
    if (!v) return;
    if (inward) {
      s3.pair = take2;
      s3.breathed = t;
      s3.pause = rand3(0, 3.4);
      s3.release = end4 + rand3(0.025, 0.124);
      s3.aside = aside;
      releasing.add(s3);
      const out = bank3.breath(s3.register, take2, false);
      intakeAt = s3.release + (out?.duration??clip.duration) / rate6 + rand3(0.51, 1.34);
    } else {
      s3.release = 0;
      releasing.delete(s3);
      if (!breath) {
        if(shriek){
          s3.rushed=true;
          shriekTake=1-shriekTake;
          shriekAt=t+1.67;
          groupAt=Math.max(groupAt,end4+.28);
          intakeAt=Math.max(intakeAt,end4);
        }else previousTake[s3.register] = s3.take = take2;
        s3.called = t;
        s3.rest = rand3(0, 6.9);
        lastCaller = a;
        if (d2 < 12) intakeAt = Math.max(intakeAt, t + 0.16);
      }
    }
    v.actor = a;
    v.breath = breath;
    v.shriek = shriek;
    v.at = t + d2 / 343;
    v.speed = rate6 / clip.duration;
    v.chorus = chorus;
    v.rate = rate6;
    v.end = end4;
    v.source = source(clip, v.level, rate6);
    v.power = shriek ? .74 : breath ? rand3(.3,.42) * (inward ? .83 : 1) * (aside ? 1.24 : 1) : rand3(.84,1);
    place(v, true);
    v.source.start(v.at);
    voices2.push(v);
    return true;
  }
  function streetAnswer(g, t) {
    if (caller || group.length || !g.actors.some((a) => !a.dead && !a.special && dist(a.p, listener) < 12)) return;
    const mouth = choose(g, g.actors, t, nav?.voiceGuest ? 12 : 28, 62);
    return mouth && vocal(mouth, false, false, true);
  }
  const distance = streetChorus(ctx, output, listener, source, pool, streetAnswer, voiceTrim);
  function stop() {
    beats.attackUntil=beats.roundUntil=0;
    for(const v of voices2)for(const e of v.echoes)e.gain.setTargetAtTime(0,ctx.currentTime,.006);
    for (const node of live) {
      try { node.stop(); } catch {}
    }
    live.clear();
    throat.reset();
    distance.reset();
    voices2.length = 0;
    releasing.clear();
    cast2 = new WeakMap();
    lastCaller = caller = null;
    group.length = 0;
    previousTake.fill(-1);
    farAt = intakeAt = groupAt = shriekAt = ctx.currentTime;
    shriekTake=0;
    g.actors = [];
    nav = null;
  }

  function update(w, ear, height, pitch, map, roster, clips, guardSignal, strength = 0, warning = false) {
    const t = ctx.currentTime;
    nav = map;
    // The solo score can wait at "Move to start" while the device clock
    // keeps running. Match its first playable snapshot, even on a cold bank.
    if (w.wave === 1 && w.time <= .75 && w.phase === 'playing' &&
        map?.solo && !map.awaitingStart && t >= beats.roundUntil) combatFocus(ctx,'wave');
    // The local listener's Velvet Verge envelope, shared with the score.
    tempo = 1 - .26 * strength;
    listener[0] = ear.x;
    listener[1] = ear.z;
    earHeight = height;
    g.earY = earY = ear.y;
    g.warning = warning;
    sn = Math.sin(w.yaw || 0);
    cs = Math.cos(w.yaw || 0);
    sp = Math.sin(pitch);
    cp = Math.cos(pitch);
    g.time = w.time;
    g.state = w.phase === "playing" ? "wave" : w.phase;
    g.actors = roster;
    // The authority has already advanced its wave counter during the break.
    g.wave = Math.max(1, w.wave - +(w.phase === "break"));
    g.pending = w.left ?? 0;
    g.total = w.total;
    g.audioSeed = (w.seed ^ Math.imul(w.localId || 0, 0x9e3779b1)) >>> 0;
    g.zombiesAlive = w.enemies?.length ?? roster.length;
    const lone = g.pending === 0 && g.zombiesAlive <= 1;
    g.boss = guardSignal;
    clipAt = clips;
    for (let i = voices2.length - 1; i >= 0; i--) {
      const v = voices2[i];
      if (t >= v.end || v.actor.dead || v.actor.entry || v.actor.frozenUntil>g.time ||
          v.actor.repulse || g.state!=="wave" || v.chorus && lone) {
        if (t < v.end) {
          tune(v.level.gain,0,false,.078);
          v.source.stop(t + 0.24);
          if (!v.breath && !v.chorus) farAt = Math.min(farAt, t + rand3(0.64, 1.32));
        }
        voices2.splice(i, 1);
      } else place(v, false);
    }
    let far, near, runner, farD = 62, nearD = 12, rushD = 16;
    const clear=g.state==='wave'&&!g.boss&&!warning;
    const listen=clear&&t>=shriekAt, gather=clear&&t>=groupAt;
    for (const a of g.actors) {
      if (a.dead||a.special||a.entry||a.repulse||a.frozenUntil>g.time) continue;
      // Reuse this pass and the same list for the next 28 m street call.
      if(gather && (a.p[0]-listener[0])**2+(a.p[1]-listener[1])**2 < 28*28)group.push(a);
      const d2 = a.d ?? dist(a.p, listener);
      if(listen&&a.kind===1&&d2<rushD&&d2>1.6&&a.approach>.36&&!a.swung&&
         !cast2.get(a)?.rushed&&!speaking(voices2,a)){
        runner=a;rushD=d2;
      }
      if (d2 >= 12 && d2 < farD) {
        far = a;
        farD = d2;
      }
      if (d2 < nearD) {
        near = a;
        nearD = d2;
      }
    }
    // One real closing runner takes the next foreground phrase. A pack
    // cannot multiply the onset rate, even if all its members arrive at once.
    if(runner&&vocal(runner,false,false,false,true)){
      caller=null;
      group.length=0;
      farAt=Math.max(farAt,shriekAt);
    }
    // The original simulation raises streetCall with this interval and
    // a 28 m roster. Here it is local to each snapshot listener.
    if (gather && t >= groupAt) groupAt = t + (group.length ? 1.85 + random() * 2.35 : .12);
    // A new room is marked playing before the first wave plan is issued.
    if (g.total > 0) distance.update(g, t, sn, cs, nearD, lone, clipAt);
    if(g.state!=='wave'){
      caller=null;
      for(const s of releasing)s.release=0;
      releasing.clear();return;
    }
    if (!caller && group.length) {
      caller = group.length === 1 ? group[0] : choose(g, group, t, 0, Infinity);
    }
    group.length = 0;
    const active = caller && voices2.find((v) => v.actor === caller);
    if (caller && !caller.dead && !caller.entry && !caller.repulse && !(caller.frozenUntil>g.time) && !active) {
      vocal(caller, false);
      farAt = t + rand3(2.1, 3.8);
    } else if (far && t >= farAt && !near && !caller && !warning && !g.boss) {
      const mouth = choose(g, g.actors, t, 12, 62);
      if (mouth) vocal(mouth, false);
      farAt = t + rand3(3.5, 6.2);
    }
    if (!active?.breath) caller = null;
    for (const s3 of releasing) {
      if (t < s3.release) continue;
      const a = s3.a;
      if (!a.dead && !a.entry && !a.repulse && !(a.frozenUntil>g.time) && a !== caller &&
          t - s3.release < 0.27 && g.actors.includes(a) && dist(a.p, listener) < 14 &&
          !speaking(voices2,a)) vocal(a, true, s3.aside);
      s3.release = 0;
      releasing.delete(s3);
    }
    if (near && t >= intakeAt) {
      const side = flank(g, voices2, nearD, sn, cs);
      const mouth = choose(g, g.actors, t, 0, Math.min(12, nearD + 3.5), true, side);
      if (mouth) vocal(mouth, true, mouth !== near);
      if (t >= intakeAt) intakeAt = t + 0.12;
    }
  }
  return {stop, update};
}
