// Last Light v3, carillonSound. E, B-flat and E-flat are separate
// simulation cues. Only the two clapper taps share a sample clock.
const rate=16000,tau=2*Math.PI;
const cues={
 one:['bell',1,.34],two:['bell',2**(6/12),.37],three:['bell',2**(11/12),.41],
 roll:['peal',1,.33],leap:['pair',1,.5],jump:['bell',2,.3],
 cover:['thud',1.6,.24],miss:['thud',.68,.35],cut:['thud',2.4,.3]
};

// A damped sine only needs its two previous samples. Seed each short
// slice at the correct phase, even if an audio device wakes mid-count.
function partial(a,start,end,hz,level,decay,delay=0){
 const first=Math.max(start,delay);
 if(first>=end)return;
 const w=tau*hz/rate,r=Math.exp(-decay/rate),k=2*r*Math.cos(w),loss=r*r;
 const t=first-delay,gain=level*Math.exp(-decay*t/rate);
 let x=gain*Math.sin(t*w),y=gain*Math.sin((t-1)*w)/r;
 for(let i=first;i<end;i++){
  a[i]+=delay&&i<delay+22?x*(i-delay)/22:x;
  const next=k*x-loss*y;y=x;x=next;
 }
}
function bronze(a,start,end){
 // The original beating prime, minor third and four rim modes. A much
 // lower, slightly split hum hangs in the air after the iron strike.
 const e=329.628;
 partial(a,start,end,e,.37,4);
 partial(a,start,end,e*1.011,.115,4);
 partial(a,start,end,e*1.203,.13,4);
 partial(a,start,end,e*1.189,.14,3.1);
 partial(a,start,end,e*.498,.27,2.8);
 partial(a,start,end,e*.506,.11,2.2);
 partial(a,start,end,e*.25,.18,1.95);
 partial(a,start,end,e*2.014,.17,16);
 partial(a,start,end,e*2.73,.13,16);
 partial(a,start,end,e*4.17,.09,16);
 partial(a,start,end,e*5.41,.063,16);
 partial(a,start,end,e*6.83,.29,48);
 partial(a,start,end,e*9.41,.19,54);
}
function roll(a,start,end,clips){
 // The strike comes back an octave down. Outbreak's low choir beats
 // faster as the wave advances, then dies away at the 16 m limit.
 const bell=clips.bell.getChannelData(0),root=82.407;
 partial(a,start,end,root*.5,.29,.86);
 partial(a,start,end,root,.22,.96);
 partial(a,start,end,root*2,.32,.96);
 partial(a,start,end,root*3.007,.16,.96);
 for(let i=start;i<end;i++){
  const t=i/rate,x=tau*root*t,beat=tau*t*(2.1+1.85*t);
  const choir=(.19*Math.sin(2*x+beat)+.11*Math.sin(4*x-beat))*Math.exp(-.96*t);
  a[i]=.31*(bell[i>>1]+bell[(i+1)>>1])+(a[i]+choir)*Math.min(1,t*8);
 }
}
function pair(a,start,end){
 // B and F-sharp, exactly 76 ms apart at any frame rate.
 for(let n=0;n<2;n++){
  const hz=n?1479.98:987.77,delay=n?1216:0;
  partial(a,start,end,hz,.52,26,delay);
  partial(a,start,end,hz*1.5,.24,26,delay);
  partial(a,start,end,hz*2.38,.22,26,delay);
  partial(a,start,end,hz*3.82,.14,71,delay);
 }
}
function stopped(a,start,end){
 for(let i=start;i<end;i++){
  const t=i/rate,x=tau*(126*t+.95*(1-Math.exp(-110*t)));
  const thump=.38*Math.sin(tau*(58*t+.4*(1-Math.exp(-85*t))))*Math.exp(-15*t);
  a[i]=(.5*Math.sin(x)+.26*Math.sin(1.21*x)+.17*Math.sin(2.76*x))*Math.exp(-11.5*t)+thump;
 }
}
const tracks=[['bell',1.04,bronze],['pair',.28,pair],['thud',.37,stopped],['peal',1.64,roll]];
function bank(ctx){
 const clips={};
 let stage=0,sample=0,clip;
 function fill(budget,need){
  while(stage<tracks.length&&(budget>0||need&&!clips[need])){
   const [key,seconds,print]=tracks[stage];
   clip??=ctx.createBuffer(1,Math.round(rate*seconds),rate);
   const a=clip.getChannelData(0),end=need?a.length:Math.min(a.length,sample+budget);
   print(a,sample,end,clips);
   budget-=end-sample;
   for(;sample<end;sample++){
    const edge=Math.min(1,sample/40,(a.length-1-sample)/320);
    // Read the finished sample from 90 ms ago, including across slice
    // boundaries. The return needs neither another clip nor a delay node.
    const echo=key==='bell'&&sample>=1440 ? .14*a[sample-1440] : 0;
    a[sample]=.92*Math.tanh((a[sample]+echo)*1.15)*edge;
   }
   if(sample===a.length){clips[key]=clip;clip=null;sample=0;stage++;}
  }
  return stage===tracks.length;
 }
 return {clips,fill};
}
export function carillonSound(ctx,master,clips){
 if(!clips){
  const all=bank(ctx);all.fill(Infinity);clips=all.clips;
 }
 let game,run,world,priority=0;
 const voices=[];
 function fade(){
  const now=ctx.currentTime;
  for(const v of voices){
   if(v.end<=now)continue;
   v.gain.cancelScheduledValues?.(now);
   v.gain.setTargetAtTime(0,now,.01);
   v.source.stop(now+.055);
  }
  voices.length=0;priority=0;
 }
 function quiet(){
  return game&&(game.state!=='wave'||game.coop?.paused||game.coop?.waiting||game.coop?.localDown);
 }
 function update(g,audible){
  game=g;
  if(voices.length&&(!audible||run!==g.runStats||world!==g.world||quiet()))fade();
  run=g.runStats;world=g.world;
 }
 function play(cue,pan=0,distance=0){
  if(quiet()||!Object.hasOwn(cues,cue))return;
  const now=ctx.currentTime,[key,speed,level]=cues[cue],clip=clips[key];
  const leap=cue==='leap',answer=cue==='jump'||key==='thud';
  for(let i=voices.length-1;i>=0;i--){
   const v=voices[i];
   if(v.end<=now)voices.splice(i,1);
   else if(now-v.at<.14&&(v.cue===cue||v.answer))return;
  }
  if(answer)fade();
  // Carve out the double note even when it precedes the roll. Restore
  // the low choir after the taps, before the crest reaches the player.
  if(leap){
   priority=now+.23;
   for(const v of voices){
    v.gain.setTargetAtTime(v.level*.22,now,.009);
    if(v.end>priority)v.gain.setTargetAtTime(v.level,priority,.055);
   }
  }
  if(voices.length>=5&&!leap)return;
  const source=ctx.createBufferSource(),volume=ctx.createGain(),stereo=ctx.createStereoPanner?.();
  source.buffer=clip;source.playbackRate.value=speed;
  const gain=level/(leap||answer?1:1+.034*Math.max(0,distance-3));
  const duck=!leap&&!answer&&now<priority;
  volume.gain.value=gain*(duck ? .22 : 1);
  if(duck)volume.gain.setTargetAtTime(gain,priority,.055);
  source.connect(volume);
  if(stereo){
   stereo.pan.value=Math.max(-1,Math.min(1,pan))*(leap||answer ? .34 : .86);
   volume.connect(stereo).connect(master);
  }else volume.connect(master);
  source.start(now);
  voices.push({cue,source,answer,at:now,end:now+clip.duration/speed,gain:volume.gain,level:gain});
 }
 return {update,play,fade};
}

// Print the same four mono clips across the 2.4 s lead-in. If sound
// becomes available late, finish just through the cue that is due.
let clock,bus,voice,printing,seen,index=0,audible=false;
export function quietBells(){
 if(audible)voice?.fade();
 audible=false;
}
export function hearBells(s,w,p,device){
 const c=w?.carillon,pulse=c?.pulse;
 if(!c||w.phase!=='playing'||!(p?.hp>0)||p.id!==c.owner||p.away||s.zExit||s.hidden||s.syncing||s.loading||
    s.playing||s.pendingReset||s.lobby||s.outbreakNav?.soloPaused||!s.sound){
  quietBells();seen=pulse;index=c?.cues?.length||0;return;
 }
 if(seen!==pulse){quietBells();seen=pulse;index=0;}
 if(!pulse&&voice&&!printing)return;
 const out=device();
 if(out?.ac?.state!=='running'){quietBells();index=c.cues.length;return;}
 if(clock!==out.ac||bus!==out.bus){
  quietBells();clock=out.ac;bus=out.bus;
  printing=bank(clock);voice=carillonSound(clock,bus,printing.clips);
 }
 if(printing?.fill(1280))printing=null;
 if(!pulse||index>=c.cues.length)return;
 const dx=pulse.x-p.x,dz=pulse.z-p.z,d=Math.hypot(dx,dz),yaw=w.yaw||0;
 const pan=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(d||1);
 while(index<c.cues.length){
  const {key,frame}=c.cues[index++];
  if(w.frame-frame>3||!Object.hasOwn(cues,key)||key==='leap'&&(pulse.result||!pulse.leap))continue;
  if(printing?.fill(0,cues[key][0]))printing=null;
  voice.play(key,pan,pulse.encore||c.plays>1?d*.82:d);
  audible=true;
 }
}
