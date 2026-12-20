import {outdoorVoices} from './streetChorus.js';
// Outbreak soundscape and soundwalk. All weather shares Aftershock's
// existing device and the same voxel shelter as the recorded avenue.
import {sequence,plant} from '../solid/matter.js';
import {zombieMap} from '../games/entry.js';
import {way,eases,byBlock} from '../ways.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const axes=[[1,0],[-1,0],[0,1],[0,-1]];
// One local survey shared by wind, shoes and voices. A breach invalidates
// it even for a stationary ear. Store the planes in world coordinates.
const scans=new WeakMap();
const noWalls=[];
export function nearbyWalls(grid,x,y,z){
 if(!grid?.ray||!Number.isFinite(x+y+z))return noWalls;
 const last=scans.get(grid);
 if(last&&last.revision===grid.revision&&
    (x-last.x)**2+(y-last.y)**2+(z-last.z)**2<.39**2)return last.walls;
 const walls=[];
 for(const [u,v] of axes){
  const hit=grid.ray(x,y,z,u,0,v,27,false);
  if(!(hit?.d>.06)||hit.d>27||plant(hit.m))continue;
  walls.push({u,v,d:hit.d,x:x+u*hit.d,z:z+v*hit.d,mat:hit.m});
 }
 walls.sort((a,b)=>a.d-b.d);
 scans.set(grid,{x,y,z,revision:grid.revision,walls});
 return walls;
}
const rate2=16000,tau4=2*Math.PI;
function treeSwell(x2, z2, t) {
  return 0.5 + 0.32 * Math.sin(0.142 * x2 + 0.061 * z2 - 0.91 * t) + 0.18 * Math.sin(0.057 * x2 - 0.038 * z2 - 0.47 * t);
}

// A bounded batch per ambience tick keeps the original PCM synthesis
// off the first playable frame, without another worker or network load.
// Independent random streams leave gameplay and weapon takes alone.
function* windNoise(ctx) {
  const random=sequence(5501);
  const noise = ctx.createBuffer(1, Math.round(5.37 * 22050), 22050), w2 = noise.getChannelData(0);
  for (let i=0;i<w2.length;i++){
    w2[i]=2*random()-1;
    if((i&16383)===16383)yield;
  }
  return noise;
}
function* leafFriction(ctx, noise) {
  const w2 = noise.getChannelData(0), rate6 = 16e3;
  const clip = ctx.createBuffer(1, 98080, rate6), a = clip.getChannelData(0);
  let i = 0;
  for (let k = 0; k < 191; k++) {
    const start = Math.floor((1 + w2[i++]) * a.length * 0.5);
    const weight = 0.52 + 0.43 * w2[i++], count = 4 + Math.floor((1 + w2[i++]) * 4);
    for (let j = 0; j < count; j++) {
      const p = start + Math.floor(rate6 * (0.5 + 0.5 * w2[i++]) ** 2 * 0.107);
      a[p % a.length] += weight * (0.63 + 0.51 * w2[i++]);
    }
  }
  let release2 = 0, attack = 0, low = 0, energy = 0;
  for (let j = -1800; j < a.length; j++) {
    if((j&8191)===8191)yield;
    const p = j < 0 ? j + a.length : j;
    release2 = 0.992 * release2 + a[p];
    attack = 0.965 * attack + 0.035 * release2;
    low += 0.33 * (w2[p] - low);
    if (j < 0) continue;
    const s3 = 0.22 * w2[p] + attack * (w2[p] - 0.57 * low);
    a[p] = s3;
    energy += s3 * s3;
  }
  const scale = 0.53 / Math.sqrt(energy / a.length);
  for (let j = 0; j < a.length; j++){a[j]*=scale;if((j&16383)===16383)yield;}
  return clip;
}
// Bake the body of the downpour once, under the existing canopy patter.
// Runoff is shared between ears. Individual drops have a position, a
// short noise transient and a rising resonance as the air cavity closes.
function* downpour(ctx){
  const random=sequence(1167),rand=(a,b)=>a+(b-a)*random();
  const rate=24000,length=rate*17,buf=ctx.createBuffer(2,length,rate);
  const l=buf.getChannelData(0),r=buf.getChannelData(1);
  let low=0,left=0,right=0;
  for(let i=0;i<length;i++){
    if((i&16383)===16383)yield;
    const t=i*(2*Math.PI/length),wind=.92+.17*Math.sin(3*t)+.09*Math.sin(7*t);
    low+=.093*(rand(-1,1)-low);
    left+=.57*(rand(-1,1)-left);
    right+=.57*(rand(-1,1)-right);
    l[i]=wind*(.021*left+.093*low);
    r[i]=wind*(.021*right+.093*low);
  }
  for(let k=0;k<3100;k++){
    if(k%96===95)yield;
    const start=Math.floor(random()*length),pan=random(),big=random()**4;
    const n=Math.floor(rate*(.008+.047*big)),decay=Math.exp(-5/n);
    const freq=rand(.31,1.2)*(1-.63*big);
    let amp=.028+.208*big,phase=0,body=0;
    for(let j=0;j<n;j++){
      const i=(start+j)%length;
      body+=.49*(rand(-1,1)-body);
      phase+=freq*(1+j/n*.39);
      const hit=amp*(body+.24*Math.sin(phase))*Math.min(1,j*.27);
      l[i]+=hit*(1-.78*pan);r[i]+=hit*(.22+.78*pan);
      amp*=decay;
    }
  }
  return buf;
}

// Close, irregular splats and faster strings of drops from a gutter.
// Excite a short rising cavity resonance, then the smaller secondary hits.
function runoff(ctx,drain,random){
  const rand=(a,b)=>a+(b-a)*random();
  const rate=24000,clip=ctx.createBuffer(1,rate*(drain?.48:.16),rate);
  const a=clip.getChannelData(0);
  const count=drain?36:6;
  const pipe=rand(165,292)*2*Math.PI/rate;
  // A column of water arriving in slugs. Feed both the low pipe mode
  // and the higher, noisy air/water boundary with the same surges.
  if(drain){
    let low=0,fast=0,air=0;
    for(let j=0;j<a.length;j++){
      const t=j/rate;
      const env=Math.sin(Math.PI*t/.48)**2*(.7+.24*Math.sin(t*42)+.19*Math.sin(t*91));
      fast+=.47*(rand(-1,1)-fast);
      low+=.081*(fast-low);air+=.18*(fast-low-air);
      a[j]=env*(.49*low+.23*air);
    }
  }
  for(let k=0;k<count;k++){
    const start=Math.floor(rate*(drain?rand(0,.36):k?rand(.004,.074):0));
    const big=random()**2,step=rand(.37,.93)*(1-.62*big)*(drain?.64:1);
    const n=Math.floor(rate*(.012+.058*big)),decay=Math.exp(-5/n);
    let level=(.32+big)*(drain?rand(.21,.69):k?.28:1),body=0,phase=0,slow=0;
    const cavity=rand(.14,.48),attack=rand(.09,.34);
    for(let j=0;j<n;j++){
      body+=.62*(rand(-1,1)-body);
      slow+=.12*(body-slow);
      phase+=step*(1+cavity*j/n);
      // Large slugs excite the downpipe as well as the air bubble.
      const ring=drain?big*(.36*Math.sin(pipe*j)+.16*Math.sin(pipe*j*2.31)):0;
      const splash=body-slow+.23*Math.sin(phase)+.45*slow;
      a[start+j]+=level*Math.min(1,j*attack)*(splash+ring);
      level*=decay;
    }
  }
  return clip;
}

// Outbreak foley.call(index,true). The two quiet colonies are separate
// from the score's occasional, much closer individual cricket.
function insects(ctx,index,random){
 const rate=16000,clip=ctx.createBuffer(1,Math.round(rate*2.26),rate),a=clip.getChannelData(0);
 const rand=(lo,hi)=>lo+(hi-lo)*random(),base=rand(3320,4650),pulse=rand(21,36);
 let t=.008,peak=.001;
 for(let j=0;j<3+index;j++){
  const duration=rand(.126,.19),start=Math.round(t*rate),n=Math.round(duration*rate);
  const pitch=base*rand(.986,1.014),strength=rand(.62,1)*(j?.76:1);
  let phase=0;
  for(let i=0;i<n&&start+i<a.length;i++){
   const u=i/n,trill=.5-.5*Math.cos(tau4*pulse*i/rate);
   phase+=tau4*pitch*(1+.018*trill)/rate;
   const reed=.042*(2*random()-1);
   a[start+i]=strength*Math.sin(Math.PI*u)*trill*trill*
    (Math.sin(phase)+(.19-.14*u)*Math.sin(2*phase)+reed);
   peak=Math.max(peak,Math.abs(a[start+i]));
  }
  t+=duration+rand(.094,.159);
 }
 for(let i=0;i<a.length;i++)a[i]*=.94/peak;
 return clip;
}

function* roof(ctx) {
  const random=sequence(4117),rand2=(a,b)=>a+(b-a)*random();
  const clip = ctx.createBuffer(2, rate2 * 5, rate2);
  for (const hz3 of [151, 198, 267, 391, 535]) {
    const hit = new Float32Array(1500);
    for (let i = 0; i < hit.length; i++) {
      const t = i / rate2, x2 = t * tau4 * hz3;
      hit[i] = Math.exp(-t * 64) * (0.53 * Math.sin(x2) + 0.28 * Math.sin(2.38 * x2)) + Math.exp(-t * 490) * rand2(-1, 1);
    }
    for (let k = 0; k < 171; k++) {
      if(k%32===31)yield;
      const a = clip.getChannelData(k % 2), start = Math.floor(random() * a.length);
      const v = 0.024 + 0.23 * random() ** 5;
      for (let i = 0; i < hit.length; i++) a[(start + i) % a.length] += v * hit[i];
    }
  }
  return clip;
}

// The donor game supplies walls, doors and trees. Here standing geometry
// changes in place, even when the listener hasn't moved since an explosion.
function survey(grid,{x,y,z},town){
 const roof=grid.ray(x,y,z,0,1,0,14,false);
 let walls=0,wall=42,foliage=0,leanX=0,leanZ=0,shade=0;
 for(const [u,v] of axes){
  if(town&&!roof){
   const crown=grid.ray(x,y,z,.8*u,.6,.8*v,18,true);
   if(crown&&plant(crown.m)){
    const value=.4*clamp(1-crown.d/18);
    foliage+=value;leanX+=u*value;leanZ+=v*value;
   }
  }
 }
 for(const {u,v,d} of nearbyWalls(grid,x,y,z)){
  if(d>14)break;
  wall=Math.min(wall,d);walls+=clamp(1-d/13);
  const facing=clamp(-.925*u-.379*v);
  shade=Math.max(shade,facing*facing*(1-d/14)**2);
 }
 // A high atrium still has a roof. A free-standing canopy has open sides.
 const cover=roof?clamp(1-(roof.d/14)**2):0;
 const closure=clamp(cover*(.32+.9*walls/4));
 return {x,y,z,closure,wall,foliage:clamp(foliage),leanX,leanZ,shade:Math.max(shade,closure)};
}

function room(ctx,output,sky){
 const gain=(to,value=0)=>{
  const g=ctx.createGain();g.gain.value=value;g.connect(to);return g;
 };
 const filter=(to,hz,type='lowpass',q=.62)=>{
  const f=byBlock(ctx.createBiquadFilter());f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(to);return f;
 };
 const smooth=(p,v,d)=>{if(p)eases(p,v,ctx.currentTime,d);};
 const master=gain(output),outside=gain(master,1),wallFilter=filter(outside,11200);
 sky.connect(wallFilter);
 // .44 in the source game, .862 at Aftershock's common limiter.
 const airLevel=gain(wallFilter,.51),wind=filter(airLevel,52,'highpass'),inside=gain(master,.51);
 const random=sequence(5143),gusts=[],vents=[],leaves=[],rain=[];
 const pours=[],choir=[],colonies=[],taps=[],drops=new Set(),stormRandom=sequence(7181);
 let air,leaf,roofClip,airJob,leafJob,roofJob;
 let pourClip,pourJob,thunder,tapAt=0,focusAt=0,run;
 let field,grid,revision,next=0,reset,flash,squallAt=0,squall=0;
 let walkTime,walkX,walkZ;
 function layer(group,clip,out,hz,type='lowpass',q=.62,stereo=false){
  const src=ctx.createBufferSource(),pan=stereo&&ctx.createStereoPanner?byBlock(ctx.createStereoPanner()):null;
  if(pan)pan.connect(out);
  const level=gain(pan||out),tone=filter(level,hz,type,q);
  src.buffer=clip;src.loop=true;src.connect(tone);
  const base=.78+.43*random();src.playbackRate.value=base;
  src.start(ctx.currentTime,random()*clip.duration);
  group.push({src,level:level.gain,rate:src.playbackRate,tone:tone.frequency,pan:pan?.pan,base});
 }
 function end(group){
  for(const v of group){
   // A muted or exiting room should never cut across a nonzero sample.
   smooth(v.level,0,.007);
   v.src.onended=()=>v.src.disconnect();
   v.src.stop(ctx.currentTime+(ctx.state==='running'?.04:0));
  }
  group.length=0;
 }
 function keep(group,needed,t){
  if(needed)group.used=t;
  else if(group.length&&t-group.used>1.1)end(group);
 }
 // The common sky already plays the immediate crack at distance / 343.
 // Continue its far end with audio.thunder's five darker branch rolls.
 // Every scheduled branch follows the same live roof filter as the rain.
 function rumble(event,t){
  const distance=event.distance,side=Math.max(-.85,Math.min(.85,event.pan));
  if(!air||!(distance>0)||!Number.isFinite(distance+side))return;
  for(let i=0;i<5;i++){
   const at=t+distance/343+2.46+.17+i*.49+stormRandom()*.31;
   const duration=2.7+i*.43,level=(.59-i*.074)*Math.min(1,266/distance);
   const src=ctx.createBufferSource(),path=way(ctx,airLevel,true);
   src.buffer=air;src.loop=true;
   path.filter.type='lowpass';path.filter.Q.value=1;path.hz.value=163-i*21;
   path.pan.value=side*(1-i*.17);
   path.level.setValueAtTime(.0001,at);
   path.level.exponentialRampToValueAtTime(level,at+.009);
   path.level.exponentialRampToValueAtTime(.0001,at+duration);
   drops.add(src);path.play(src,()=>drops.delete(src));
   src.start(at,stormRandom()*air.duration);src.stop(at+duration+.015);
  }
 }
 function splash(t,p,cs,sn,gust,wet){
  if(t<tapAt||taps.length<4||drops.size>=9||field.closure>.6)return;
  const lip=nearbyWalls(grid,p.x,p.y,p.z)[0];
  const drain=lip&&lip.d<8&&stormRandom()<.45;
  if(!drain&&!field.foliage){tapAt=t+.33;return;}
  const dx=drain?lip.x-p.x:field.leanX*4,dz=drain?lip.z-p.z:field.leanZ*4;
  const d2=dx*dx+dz*dz,side=.92*(dx*cs-dz*sn)/Math.sqrt(d2+2.89);
  const clip=taps[(drain?2:0)+Math.floor(2*stormRandom())];
  const src=ctx.createBufferSource(),path=way(ctx,wind);
  src.buffer=clip;src.playbackRate.value=.81+stormRandom()*.32;
  path.pan.value=side;path.level.value=wet*(.27+.18*gust)/(1+d2/(drain?28:14));
  drops.add(src);path.play(src,()=>drops.delete(src));src.start(t);
  tapAt=t+.19+stormRandom()**1.6*(drain?.73:.49);
 }
 function hushDrops(){
  for(const src of drops)src.stop();
  drops.clear();
 }
 function stop(){
  if(!field)return;
  smooth(master.gain,0,.018);
  end(gusts);end(vents);end(leaves);end(rain);end(pours);end(choir);
  hushDrops();tapAt=focusAt=squallAt=0;
  field=grid=null;walkTime=undefined;
 }
 function unload(){
  stop();
  air=leaf=roofClip=airJob=leafJob=roofJob=pourClip=pourJob=null;
  taps.length=colonies.length=0;
 }
 function update(s,eye,wet){
  const t=ctx.currentTime,p=eye.at,nav=s.outbreakNav;
  const changed=grid!==nav.grid||reset!==s.resetTick||flash!==s.flashReset||run!==s.outbreak.seed;
  if(changed){
   hushDrops();run=s.outbreak.seed;thunder=s.thunder;
   focusAt=squallAt=t;tapAt=t+.28;
  }
  if(changed||!field||t>=next&&(grid.revision!==revision||
     (p.x-field.x)**2+(p.y-field.y)**2+(p.z-field.z)**2>=.36)){
   grid=nav.grid;revision=grid.revision;reset=s.resetTick;flash=s.flashReset;
   field=survey(grid,p,s.game===2);next=t+.12;
  }
  const {closure,wall,foliage,shade}=field;
  smooth(master.gain,1,.085);
  smooth(outside.gain,1-.82*closure,.085);
  smooth(wallFilter.frequency,11200-10480*closure,.074);
  const cs=Math.cos(eye.rotation.y),sn=Math.sin(eye.rotation.y);
  const sceneTime=s.outbreak.time??t,dusk=s.roundShade??(s.night?1:.54);
  const dark=Math.max(wet,clamp((dusk-.41)*1.96)),swell=treeSwell(p.x,p.z,sceneTime);
  if(t>=squallAt){squall=.12+random()*.7;squallAt=t+1.1+random()*2.24;}
  const gust=clamp(.66*swell+.34*squall+.083*Math.sin(sceneTime*1.95)+.045*Math.sin(sceneTime*3.48));
  if(t>=focusAt){
   let near=11;
   for(const e of s.outbreak.enemies||[]){
    if(e.hp>0&&!e.dead)near=Math.min(near,Math.hypot(e.x-p.x,e.y+1.4-p.y,e.z-p.z));
   }
   const trim=1-.32*clamp(1-near/11);
   smooth(airLevel.gain,.51*trim,trim<.92?.09:.34);focusAt=t+.14;
  }
  // Source breezeAtEar. Ignore a reset, a rescue or a teleport as
  // velocity, and let the same gust move past a stationary listener.
  const speed=s.walkSpeed||0,dt=t-walkTime,dx=p.x-walkX,dz=p.z-walkZ;
  const moving=!changed&&dt>.035&&dt<.4&&speed>.1&&dx*dx+dz*dz<(dt*(speed+3))**2;
  const u=moving?dx/dt:0,v=moving?dz/dt:0;
  walkX=p.x;walkZ=p.z;walkTime=closure?undefined:t;
  const flow=(1.1+3.2*swell)*(1-.82*shade),a=u-.925*flow,b=v-.379*flow;
  const windward=closure?0:.19*(a*cs-b*sn)/Math.sqrt(6+a*a+b*b);
  const motion=clamp(clamp(speed/12)**2*(1-closure)-2*flow*(.925*u+.379*v)/144);
  const lean=field.leanX*cs-field.leanZ*sn;
  // Never run two preparation batches in a single ambience callback.
  const night=s.game===2&&dark>.12;
  if(!air)air=(airJob??=windNoise(ctx)).next().value;
  else if(wet&&taps.length<4)taps.push(runoff(ctx,taps.length>=2,stormRandom));
  else if(wet&&closure&&!roofClip)roofClip=(roofJob??=roof(ctx)).next().value;
  else if(wet&&!pourClip)pourClip=(pourJob??=downpour(ctx)).next().value;
  else if(night&&colonies.length<2)colonies.push(insects(ctx,colonies.length,random));
  else if(wet&&!roofClip)roofClip=(roofJob??=roof(ctx)).next().value;
  else if(foliage&&!leaf)leaf=(leafJob??=leafFriction(ctx,air)).next().value;
  if(s.thunder!==thunder){
   thunder=s.thunder;
   if(wet>.3&&thunder&&ctx.createStereoPanner)rumble(thunder,t);
  }
  if(!wet)hushDrops();
  else if(ctx.createStereoPanner)splash(t,p,cs,sn,gust,wet);
  keep(pours,wet,t);
  if(wet&&pourClip&&!pours.length)layer(pours,pourClip,wind,10400,'lowpass',.62,true);
  if(pours.length){
   const sky=pours[0],level=wet*(.62+.61*gust)*(1-.51*foliage);
   smooth(sky.level,level*(1-.52*closure),closure?.064:.28);
   smooth(sky.tone,10400*(1-.32*foliage),.19);
   smooth(sky.pan,.16*windward-.26*lean,.09);
  }
  keep(choir,night,t);
  if(night&&colonies.length===2&&!choir.length)
   for(const clip of colonies)layer(choir,clip,wind,8100,'lowpass',.62,true);
  for(let i=0;i<choir.length;i++){
   const side=i?1:-1,pulse=.83+.17*Math.sin(t*(i?.71:.54)+i*3);
   smooth(choir[i].pan,.48*lean+side*.31*(cs-sn),.039);
   smooth(choir[i].level,night?dark*(.032-.011*wet)*(.39+.8*Math.sqrt(foliage))*pulse:0,.44);
  }
  if(air&&!gusts.length)for(let i=0;i<2;i++)layer(gusts,air,wind,280,'lowpass',.62,true);
  keep(leaves,foliage,t);
  if(foliage&&leaf&&!leaves.length)for(let i=0;i<2;i++)layer(leaves,leaf,wind,1800,'bandpass',.77,true);
  for(let i=0;i<gusts.length;i++){
   const side=2*i-1,wave=treeSwell(p.x+4*side*cs,p.z-4*side*sn,sceneTime);
   const breeze=.78*swell+.22*wave,g=gusts[i],v=leaves[i];
   smooth(g.pan,.62*side+windward,.048);
   smooth(g.rate,g.base*(1+.066*(breeze-.5)+.034*(gust-.5)),.23);
   smooth(g.tone,115+186*breeze*(1-.48*shade)+178*gust*(1-shade)+192*motion,.21);
   smooth(g.level,(.083+.132*breeze)*(1-.29*foliage)*(1-.58*shade)+.108*motion,.13);
   if(v){
    const load=wave*(.35+.65*wave);
    const volume=(.011+.071*load)*Math.sqrt(foliage)*(1+.64*side*lean)*.81;
    smooth(v.pan,.61*side+.38*lean,.036);smooth(v.level,(1-.35*wet)*volume,.054);
    smooth(v.tone,820+1470*load+385*foliage,.092);smooth(v.rate,.84+.28*load+.071*side,.24);
   }
  }
  keep(vents,closure,t);
  if(closure&&air&&!vents.length){
   layer(vents,air,inside,326,'bandpass',1.38);layer(vents,air,inside,137);
  }
  const engine=s.game===5&&p.y> -7&&p.y<1&&Math.abs(p.x)<16&&p.z>26&&p.z<77;
  const ventLevel=closure*(engine?.72*(1-clamp(s.status?.ship?.flood||0)):s.game===5?.32:.22);
  const vent=ventLevel*(.055+.005*Math.sin(t*.82)+.003*Math.sin(t*.37));
  if(vents.length){smooth(vents[0].level,vent,.28);smooth(vents[1].level,1.25*vent,.28);}
  const cover=.29*clamp(1-wall/13)*(1-closure)+.34*closure;
  keep(rain,wet*cover,t);
  if(wet&&cover&&roofClip&&!rain.length)layer(rain,roofClip,inside,1600);
  if(rain.length){
   const r=rain[0],drift=.024*Math.sin(.83*t)+.016*Math.sin(2.17*t)+.022*(gust-.5);
   smooth(r.rate,1+drift,.18);smooth(r.tone,3900*(790/3900)**closure,.18);
   smooth(r.level,wet*cover*(.43+.56*gust),.34);
  }
  return 1-.82*closure;
 }
 return {update,stop,unload};
}

export function survivalWeather(ctx,bus){
 const legacy=ctx.createGain(),sky=ctx.createGain();
 legacy.connect(bus);sky.connect(legacy);outdoorVoices(ctx,sky);
 let active=false,mix;
 return {legacy,sky,update(s,eye,wet){
  const scoped=!!s?.zombies&&zombieMap(s.game);
  if(active!==scoped){
   active=scoped;legacy.gain.setTargetAtTime(scoped?0:1,ctx.currentTime,.04);
   if(!scoped)mix?.unload();
  }
  const nav=s?.outbreakNav;
  if(!scoped||!s.sound||ctx.state!=='running'||!s.ready||s.hidden||s.loading||s.entering||s.lobby||
     s.playing||s.syncing||s.pendingReset||s.opted===false||!nav?.grid||nav.soloPaused||
     !s.outbreak||s.outbreak.phase==='lost'||s.zExit&&nav.solo){
   mix?.stop();return scoped?0:undefined;
  }
  mix??=room(ctx,bus,sky);
  return mix.update(s,eye,clamp(wet||0));
 }};
}
