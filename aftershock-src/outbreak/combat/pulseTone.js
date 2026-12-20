// Bake each pulse once on the existing audio device. One channel, voice
// and panner per report, including the induction drop, electric plasma arc
// harmonics, and spatial chamber reflections.
const banks=new WeakMap();
export function pulseTone(ac,clips,name,tier=0){
 let cache=banks.get(ac);
 if(!cache){cache=new Map();banks.set(ac,cache);}
 const key=tier?name+':'+tier:name;
 if(cache.has(key))return cache.get(key);
 const firing=name==='launch'||name==='sun',sun=name==='sun';
 const donor=clips.pulse(firing?name:'pop'),samples=donor.getChannelData(0);
 const rate=donor.sampleRate||Math.min(ac.sampleRate,32000);
 const clip=ac.createBuffer(1,samples.length,rate),out=clip.getChannelData(0);
 const metal=name==='metal',glass=name==='glass',wood=name==='wood',flesh=name==='body';
 const tau=2*Math.PI/rate;
 const pitch=tier?2**(Math.min(5,tier)*.055):1;
 let bass=0,coil=0,bow=0,flutter=0,arc=0,shimmer=0,noise=0,low=0,grain=0;
 let seed=(sun?14971:glass?7157:metal?2993:flesh?4637:1231)+tier*997;
 const damp=t=>Math.exp(-1/(rate*t));
 const delay=Math.round(rate*(sun?.058:.041));
 const bounce=Math.round(rate*(sun?.109:.092));
 const tailTap=Math.round(rate*(sun?.168:.141));
 const lowFall=damp(firing?.096:.074),fall=damp(firing?.118:.084);
 const zFall=damp(sun?.042:.033),strike=damp(.013),arcFall=damp(firing?.052:.044);
 const tone=(glass?2781:metal?1416:wood?449:flesh?189:791)*pitch;
 let env=1,thud=1,chirp=1,snap=1,tail=1,zap=1;
 const ringFall=damp(firing?.112:metal?.135:glass?.104:flesh?.068:.054);
 for(let j=0;j<out.length;j++){
  const t=j/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=seed/2147483648-1;
  low+=.063*(n-low);noise+=.61*(n-noise);
  grain+=.48*(noise-low-grain);
  // Deep inductive sub-bass drop + warm second harmonic punch.
  bass+=tau*((firing?(sun?59:73):51)+chirp*(firing?204:138));
  const attack=Math.min(1,t*1800);
  let sample=samples[j]*(firing?.66:.74);
  sample+=thud*(.66*Math.sin(bass)+.22*Math.sin(2.008*bass));
  sample+=.48*grain*snap+.31*low*env;
  // High-voltage electric arc crackle (FM-modulated plasma sizzle).
  flutter+=tau*((firing?74:92)+(firing?186:240)*chirp);
  arc+=tau*((firing?(sun?1320:1680):tone*1.42)+chirp*(firing?1940:1120));
  const crackle=zap*(.16*Math.sin(arc+1.45*Math.sin(flutter))+.11*grain*(.55+.45*Math.sin(flutter*1.7)));
  if(firing){
   // Opposite frequency sweeps meet at the first chamber reflection,
   // crowned with crystalline fifth & octave Pack-a-Punch harmonics.
   coil+=tau*((sun?205:269)+(sun?2090:2800)*chirp)*pitch;
   bow+=tau*((sun?862:1110)-(sun?677:947)*chirp)*pitch;
   shimmer+=tau*((sun?1293:1665)*pitch);
   sample+=env*(.42*Math.sin(coil+.86*Math.sin(flutter))+.18*Math.sin(1.503*coil));
   sample+=tail*(1.-chirp)*(.195*Math.sin(bow)+.092*Math.sin(2.011*bow)+.068*Math.sin(shimmer));
   sample+=.18*grain*env*(.55+.45*Math.cos(flutter))+crackle;
  }else{
   coil+=tau*(tone+chirp*(flesh?260:580));
   bow+=tau*tone*(glass?1.392:metal?1.574:flesh?1.498:2.169);
   shimmer+=tau*tone*(glass?2.18:metal?2.41:flesh?2.996:1.74);
   sample+=tail*(.28*Math.sin(coil)+.125*Math.sin(bow)+.065*Math.sin(shimmer)*(flesh?.85:1));
   sample+=grain*env*(flesh?.44:wood?.59:.31)+crackle*(flesh?1.15:.92);
  }
  if(j>=delay)sample+=.152*out[j-delay];
  if(j>=bounce)sample+=.086*out[j-bounce];
  if(j>=tailTap)sample+=.044*out[j-tailTap];
  out[j]=.96*Math.tanh(1.26*sample)*attack*Math.min(1,(out.length-j-1)/96);
  env*=fall;thud*=lowFall;chirp*=zFall;snap*=strike;tail*=ringFall;zap*=arcFall;
 }
 cache.set(key,clip);
 return clip;
}
