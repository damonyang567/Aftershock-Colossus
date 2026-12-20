import {sequence} from '../solid/matter.js';

// Outbreak foley.sources: the compressed forefoot from foot(kind,true)
// and the suction and spray from foot('wet',true). Bake these together for
// a masked landing. The full heel and toe belong to movementAudio's bank.
// Each take has its own noise stream so neither the weather nor the number
// of contacts advances the actors' random sequence.
// Bound the cold bake to a small part of each encounter tick. No new
// worker or synchronous synthesis on the first crowded contact.
export function* rushSole(ctx,index,wet){
 const rate=16000,tau=2*Math.PI,random=sequence(18793+index*6511);
 const clip=ctx.createBuffer(1,Math.round(rate*(wet?.28:.2)),rate),a=clip.getChannelData(0);
 const frame=t=>Math.round(t*rate),rand=(lo,hi)=>lo+(hi-lo)*random();
 function rub(t,level,lo,hi,rise,decay){
  const l=1-Math.exp(-tau*lo/rate),h=1-Math.exp(-tau*hi/rate);
  const attack=Math.exp(-1/(rise*rate)),fall=Math.exp(-1/(decay*rate));
  const end=Math.min(a.length,frame(t+6*decay));
  let fast=0,slow=0,smooth=0,r=1,v=level/Math.sqrt(h);
  for(let i=frame(t);i<end;i++){
   fast+=h*(2*random()-1-fast);slow+=l*(fast-slow);smooth+=h*(fast-slow-smooth);
   a[i]+=v*(1-r)*smooth;r*=attack;v*=fall;
  }
 }
 function mode(t,level,hz,decay,sweep){
  const end=Math.min(a.length,frame(t+7*decay)),fall=Math.exp(-1/(rate*decay));
  let phase=0;
  for(let i=frame(t);i<end;i++){
   a[i]+=level*Math.sin(phase);
   phase+=tau*hz/rate;hz+=sweep/rate;level*=fall;
  }
 }
 rub(0,.83,78,440,.003,.026);yield;
 rub(.034,.14,260,2420,.018,.047);yield;
 rub(.003,1.04,530,6500,.0008,.023);
 mode(.003,.27,rand(430,565),.009,-2640);yield;
 if(wet){
  // Break the seal after the weight has rolled over this foot.
  const lift=.065;
  rub(lift,.82,137,1060,.003,.029);yield;
  rub(lift+.012,.5,760,6200,.021,.048);yield;
  for(let j=0;j<34;j++){
   const size=random()**2,t=lift+.003+random()**1.7*.17;
   const f=rand(1300,4200)/(1+3*size);
   rub(t,.05+.18*size,960,8600,.0003,rand(.001,.007));
   mode(t,.019+.125*size,f,.0013+.004*size,f*rand(21,76));
   if((j&3)===3)yield;
  }
 }
 let peak=.001;
 for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]));
 yield;
 for(let i=0;i<a.length;i++)a[i]*=.94/peak*Math.min(1,(a.length-1-i)/96);
 return clip;
}

// Last Ride Out sound.party(true) and sound.post, voiced through the
// same capped bus as the rest of Aftershock's local encounter cues.
export function rainVoice(dial,w,m,local,warm){
 if(!m||m===dial.rain)return;
 dial.rain=m;
 if(!warm||!m.cue||m.at>w.frame||m.at<w.frame-7)return;
 const {cue,step}=m,local2=local;
 if(cue==='bloom'){
      local("sine", 370, 1140, 0.064, 0.135, 0);
      local("noise", 0, 0, 0.049, 0.098, 0.037, 3100);
      local("sine", 740, 175, 0.112, 0.156, 0.066);
 }else if(cue==='buy'){
      local("noise", 0, 0, 0.19, 0.22, 0, 6200);
      for (const t of [0.12, 0.39, 0.63]) {
        local("triangle", 149, 54, 0.11, 0.18, t, 440);
        local("noise", 0, 0, 0.085, 0.29, t + 0.019, 990);
        local("sine", 291, 502, 0.069, 0.071, t + 0.088);
      }
      local("sine", 362, 1380, 0.082, 0.34, 0.91);
      local("noise", 0, 0, 0.064, 0.3, 0.948, 5200);
      local("sine", 1070, 418, 0.16, 0.2, 0.95);
      } else if (cue === "tick") {
        local2("noise", 0, 0, 0.055, 0.24, 0, 3900);
        local2("triangle", 970 - step * 39, 254, 0.096, 0.125);
      } else if (cue === "seal") {
        local2("noise", 0, 0, 0.105, 0.21, 0, 3200);
        local2("noise", 0, 0, 0.14, 0.17, 0.081, 1850);
        local2("sine", 302, 608, 0.33, 0.14, 0.057, 1100);
      } else if (cue === "open" || cue === "move") {
        const moving = cue === "move";
        local2("sine", 164, 48, 0.34, 0.36);
        local2("noise", 0, 0, 0.18, 0.48, 0.026, 1020);
        local2("triangle", moving ? 333 : 69, moving ? 55 : 241, moving ? 1.68 : 0.44, 0.17, 0.07);
        if (moving) for (let i = 0; i < 3; i++) local2("noise", 0, 0, 0.51, 0.29, 0.35 * i, 580 + i * 720);
      } else if (cue === "take" || cue === "expire") {
        local2("noise", 0, 0, 0.13, 0.37, 0, 1530);
        local2("sine", 206, 46, 0.23, 0.25, 0.31);
        if (cue === "take") local2("sine", 430, 1220, 0.27, 0.16);
      } else {
        local2("sine", 132, 61, 0.3, 0.36);
        for (const hz3 of [611, 617, 913]) local2("sine", hz3, hz3 * 0.997, cue === "rare" ? 1.6 : 0.67, 0.093, 0.017);
        if (cue === "rare") local2("triangle", 422, 1880, 0.83, 0.12, 0.035, 2600);
      }
}
