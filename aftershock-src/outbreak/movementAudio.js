// Outbreak soundscape.step, movement and footfalls. Keep the local
// shoe bank independent of the enemy pool and the generic effect clock.
import {sequence} from '../solid/matter.js';
import {byBlock} from '../ways.js';
import {zombieMap} from '../games/entry.js';
import {vergeStrength} from './verge.js';
import {nearbyWalls} from './weatherSound.js';
import {voiceBlock} from './infectedVoices.js';

const replaced=new WeakSet();
export const replacedStep=e=>replaced.has(e);
const clamp=x=>Math.max(0,Math.min(1,x));
function soleMaterial(m){
 switch(m){
  case 2:case 3:case 59:return 'grass';
  case 8:case 9:case 15:case 40:case 41:return 'wood';
  case 13:case 34:case 45:return 'tile';
  case 48:return 'carpet';
  default:return 'asphalt';
 }
}
function mixer(ctx,output,{rate,clips}){
 const random=sequence(18793),rand=(a,b)=>a+(b-a)*random();
 const trim=ctx.createGain();trim.gain.value=.51;trim.connect(output);
 const takes={},live=new Map(),soles=[],fabric=[],loaded=[],walkers=[],echoes=[];
 const moisture=[0,0],lastWet=[0,0];
 let boardAt=0,plantAt=0,sleeveAt=0,twist=0,pace=0,lastYaw,lastMotion,stepAt=0,vaultAt=0;
 for(const [name,bank] of Object.entries(clips)){
  let last=0;
  takes[name]=()=>{
   last=(last+1+Math.floor(random()*(bank.length-1)))%bank.length;
   let clip=bank[last];
   if(clip instanceof Float32Array){
    // Replace transferred PCM in place, retaining one copy per take.
    const data=clip;
    clip=ctx.createBuffer(1,data.length,rate);
    clip.getChannelData(0).set(data);bank[last]=clip;
   }
   return clip;
  };
 }
 function reserve(pool,until,side,hz){
  let v=pool.find(q=>q.until<=ctx.currentTime);
  if(!v){
   if(pool.length>=6)return;
   const node=byBlock(ctx.createStereoPanner?.()||ctx.createGain());
   const input=hz&&ctx.createBiquadFilter?byBlock(ctx.createBiquadFilter()):node;
   if(input!==node){input.type='lowpass';input.Q.value=.62;input.connect(node);}
   node.connect(trim);pool.push(v={node,input});
  }
  if(v.node.pan)v.node.pan.value=side;
  if(v.input!==v.node)v.input.frequency.value=hz;
  v.until=until;
  return v;
 }
 function play(clip,v,at,pitch,power){
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=clip;src.playbackRate.value=pitch;gain.gain.value=power;
  src.connect(gain);gain.connect(v.input);
  src.onended=()=>{live.delete(src);src.disconnect();gain.disconnect();};
  src.start(at);live.set(src,gain);
 }
 function close(side,at,power,clip=takes.cloth(),pitch=rand(.82,1.19)){
  const v=reserve(fabric,at+clip.duration/pitch,side);
  if(v)play(clip,v,at,pitch,power);
 }
 function wetLift(v,after,phase,power,carried){
  const clip=takes.wetToe(),pitch=carried?rand(.91,1.18):rand(.85,1.13);
  loaded.push({v,after,phase,clip,pitch,power});
 }
 function lift(stride,wet){
  const t=ctx.currentTime;
  if(!wet){loaded.length=0;return;}
  for(let i=loaded.length-1;i>=0;i--){
   const {v,after,phase,clip,pitch,power}=loaded[i];
   if(t<v.until){
    if(stride<phase||t<after)continue;
    play(clip,v,t,pitch,power);v.until=Math.max(v.until,t+clip.duration/pitch+.21);
   }
   loaded.splice(i,1);
  }
 }
 function contact(kind,land,speed,level,pitch,side,at,phase,x,z,wet,open,wall,yaw){
  const rollAt=at+(land?.043:rand(.086,.134)-speed*.063);
  const push=land?.72:rand(.39,.55)+speed*.14;
  const v=reserve(soles,rollAt+.39/(pitch*.89)+.21,side);
  if(!v)return;
  const carpet=kind==='carpet',power=level*(carpet?.56:kind==='grass'?.83:1);
  const heel=takes[kind]();
  play(heel,v,at,pitch,power);
  if(wall){
   const path=2*wall.d,pan=.88*(wall.u*Math.cos(yaw)-wall.v*Math.sin(yaw));
   const when=at+Math.max(.003,path/343);
   const echo=reserve(echoes,when+heel.duration/pitch,pan,3900/(1+.07*path));
   if(echo)play(heel,echo,when,pitch,power*(carpet?.14:.36)/(1+.095*path));
  }
  play(takes[kind+'Toe'](),v,rollAt,pitch*rand(.93,1.08),power*push);
  if(speed&&!land&&random()<.26+.52*speed){
   play(takes[kind+'Scuff'](),v,rollAt+.061,pitch*1.36,power*(kind==='grass'?.32:.19));
  }
  const shoe=side>0?1:0;
  if(!wet)moisture.fill(0);
  else if(open){
   moisture[shoe]=1;lastWet[shoe]=at;
   const depth=clamp(.47+.29*Math.sin(x*3.84+z*1.7)+.32*Math.sin(z*5.1-x));
   const water=power*(kind==='asphalt'?.4+.57*depth:kind==='grass'?.31:.49);
   play(takes.wet(),v,at+.008,rand(.83,1.22),water);
   wetLift(v,rollAt+.026,phase,.63*water,false);
  }else if(moisture[shoe]>.09&&at-lastWet[shoe]<=8){
   wetLift(v,rollAt+.021,phase,.39*power*moisture[shoe]*(carpet?.084:.16),true);
   moisture[shoe]*=carpet?.05:.38;
  }
 }
 function step(material,pace,land,index,x,z,yaw,wet,open,tempo,grid,eyeY){
  const kind=soleMaterial(material),t=ctx.currentTime,speed=clamp(pace/9.4);
  const pitch=rand(.91,1.035)+speed*.089;
  const level=(land?.96:.5+.35*speed)*rand(.93,1.07);
  const foot=index&1?1:-1,dx=foot*.105*Math.cos(yaw),dz=-foot*.105*Math.sin(yaw);
  loaded.length=0;
  const wall=nearbyWalls(grid,x,eyeY,z)[0];
  contact(kind,land,speed,level,pitch*tempo,.17*foot,t,index+(land?1.77:1.58),x+dx,z+dz,wet,open,wall,yaw);
  if(land)contact(kind,true,speed,.74*level,pitch*.93*tempo,-.17*foot,t+rand(.032,.075),index+1.44,x-dx,z-dz,wet,open,wall,yaw);
  close(-.26*foot,t+(land?.01:.083),land?.31:.095+.126*speed);
  plantAt=t+.16;
  if(kind==='wood'&&t>=boardAt&&random()<.34){
   close(.29*foot,t+.056,rand(.08,.15),takes.creak(),rand(.78,1.21));
   boardAt=t+rand(1.6,3.9);
  }
 }
 // A flick brushes the sleeve. Only a larger grounded pivot or a real
 // braking impulse spends a scuff, never the camera cut after a rescue.
 function movement(yaw,speed,material,leg){
  const t=ctx.currentTime,elapsed=t-lastMotion,delta=yaw-lastYaw;
  lastYaw=yaw;lastMotion=t;
  if(!material||!(elapsed>=0&&elapsed<.25)||!Number.isFinite(delta)){
   pace=twist=0;return;
  }
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta)),stop=pace-speed>1.05;
  const swivel=speed>1.1||stop||!elapsed?0:clamp((Math.abs(angle)/elapsed-1.3)/1.3);
  pace=Math.max(speed,pace*Math.exp(-5.44*elapsed));
  if(Math.abs(angle)>.106&&t>=sleeveAt){
   close(Math.sign(angle)*.32,t,(.12+.089*clamp(Math.abs(angle)*3))*(1-.4*swivel));
   sleeveAt=t+rand(.32,.49)+.21*swivel;
  }
  if(speed>1.1){twist=0;return;}
  twist=twist*Math.exp(-.79*elapsed)+angle;
  if(!angle&&Math.abs(twist)>=.69)twist=0;
  if(t<plantAt||!stop&&Math.abs(twist)<.69)return;
  const side=stop?leg:Math.sign(twist),kind=soleMaterial(material);
  const power=(stop?.38:rand(.33,.46)*(1-.56*swivel))*(kind==='carpet'?.56:kind==='grass'?.83:1);
  close(.24*side,t,power,takes[kind+'Scuff'](),rand(.82,1.09));
  if(t>=sleeveAt){close(-side*.23,t+.033,.125-.05*swivel);sleeveAt=t+.29+.21*swivel;}
  pace=twist=0;plantAt=t+rand(.28,.39)+.22*swivel;
 }
 // Outbreak footfalls. Limit room traces to four candidates, then
 // compare transmitted levels and the directions of the two landings.
 const earPoint=[0,0],strikes=[];
 function pursuit(actors,frame,ear,sn,cs,nav,strength,wet){
  const t=ctx.currentTime;
  if(t<stepAt)return;
  strikes.length=0;
  for(const a of actors.values()){
   if(a.frame!==frame||a.kind===5||a.kind===3||a.d>=19||!(a.landed||a.vault&&t>=vaultAt))continue;
   let i=strikes.length;
   while(i&&a.d<strikes[i-1].d)i--;
   if(i<4){strikes.splice(i,0,a);if(strikes.length>4)strikes.pop();}
  }
  if(!strikes.length)return;
  earPoint[0]=ear.x;earPoint[1]=ear.z;
  for(const a of strikes){
   const x=a.x-ear.x,z=a.z-ear.z,r=Math.hypot(x,z)||.01;
   a.sx=x/r;a.sz=z/r;a.shoeD=Math.hypot(r,a.y+.08-ear.y);
   a.block=voiceBlock(nav,earPoint,ear.y,a.x,a.y+.08,a.z);
   a.power=.68*(.93+.17*a.effort)*(1-.73*a.block)*clamp((19-a.shoeD)/5)/(1+.31*a.shoeD);
   a.score=a.power*(1+.43*clamp((t-(a.heardAt??-1)-.29)/.67));
  }
  strikes.sort((a,b)=>b.score-a.score);
  let prior;
  for(const a of strikes){
   if(prior&&a.sx*prior.sx+a.sz*prior.sz>.69)continue;
   const sole=nav.grid.ray(a.x,a.y+.18,a.z,0,-1,0,.45,false);
   if(!sole)continue;
   const kind=soleMaterial(sole.m),speed=a.effort,d=a.shoeD;
   const power=a.power*(kind==='carpet'?.56:kind==='grass'?.83:1)*(prior?.64:1);
   const pitch=(.92-.17*a.build+.047*speed+rand(-.024,.024))*(1-.26*strength)/a.scale;
   const when=t+Math.max(0,d/343-a.stepAge),roll=when+rand(.081,.119)-speed*.058;
   const pan=a.sx*cs-a.sz*sn,rear=clamp(a.sx*sn+a.sz*cs);
   const hz=(420+7700*(1-.86*a.block)/(1+.073*d))*(1-.44*rear);
   const v=reserve(walkers,roll+.41/pitch,.88*pan,hz);
   if(!v)break;
   play(takes[kind](),v,when,pitch,power);
   play(takes[kind+'Toe'](),v,roll,pitch*rand(.93,1.08),power*(.47+.14*speed));
   if(wet&&d<10&&!nav.grid.ray(a.x,a.y+.18,a.z,0,1,0,14,false))
    play(takes.wet(),v,when+.008,rand(.83,1.22),power*(kind==='grass'?.31:.49));
   if(a.vault)vaultAt=t+.4;
   a.heardAt=t;stepAt=t+.092;
   if(prior)break;
   prior=a;
  }
  strikes.length=0;
 }
 function quiet(){
  for(const [src,gain] of live){src.onended=null;src.stop();src.disconnect();gain.disconnect();}
  live.clear();loaded.length=0;moisture.fill(0);
  boardAt=plantAt=sleeveAt=twist=pace=stepAt=vaultAt=0;lastYaw=lastMotion=undefined;
  for(const group of [soles,fabric,walkers,echoes])for(const v of group)v.until=0;
 }
 return {ctx,step,lift,movement,pursuit,quiet,active:()=>live.size>0,dispose(){quiet();trim.disconnect();}};
}

let mix,worker,clock,retryAt=0,owner,life,run,foot=0,remaining=0,still=0,landed=false;
let lastGeneric=-Infinity;
export function pursuerSteps(ctx,actors,frame,ear,sn,cs,nav,strength,wet){
 if(mix?.ctx!==ctx||!nav?.grid?.ray)return;
 try{mix.pursuit(actors,frame,ear,sn,cs,nav,strength,wet);}
 catch(e){failed();if(!expected(e))throw e;}
}
export function resetMovement(){
 mix?.quiet();foot=remaining=still=0;landed=false;
 owner=life=run=undefined;lastGeneric=-Infinity;
}
function unload(){
 resetMovement();mix?.dispose();mix=null;
 worker?.terminate();worker=clock=null;
}
function failed(){
 unload();retryAt=Date.now()+8000;
}
function canHear(s,p){
 return !!(s.sound&&p?.hp>0&&!p.away&&s.outbreak?.phase!=='lost'&&s.ready&&!s.zExit&&
  !s.loading&&!s.lobby&&!s.hidden&&!s.entering&&!s.syncing&&!s.playing&&!s.pendingReset&&
  s.opted!==false&&!s.outbreakNav?.soloPaused);
}
function expected(error){
 return ['RangeError','QuotaExceededError','OperationError','NotSupportedError','InvalidStateError'].includes(error?.name);
}
// This is reached only after the shared device's guarded start succeeded.
// Keep the existing sounds until the entire donor bank arrives. Never
// schedule a delayed replay for a contact that already used that fallback.
export function primeMovement(s,ctx,bus){
 if(!s?.zombies||!zombieMap(s.game)){if(clock)unload();return;}
 if(clock&&clock!==ctx)unload();
 const w=s.outbreak,p=w?.players?.find(q=>q.id===w.localId);
 if(!canHear(s,p)||ctx.state!=='running'){
  if(worker)unload();
  // A swimmer may hear pursuers before their own first dry footstep.
  else if(owner!=null||mix?.active())resetMovement();
  return;
 }
 if(mix||worker||typeof Worker==='undefined'||Date.now()<retryAt)return;
 try{
  clock=ctx;
  const job=worker=new Worker('zombieSteps.js');
  job.onerror=()=>{if(job===worker)failed();};
  job.onmessage=({data})=>{
   if(job!==worker)return;
   job.terminate();worker=null;
   if(!data?.clips?.asphalt||!data?.rate){failed();return;}
   try{mix=mixer(ctx,bus,data);}
   catch(e){failed();if(!expected(e))throw e;}
  };
  job.postMessage({rate:ctx.sampleRate});
 }catch(e){
  failed();if(!expected(e)&&e?.name!=='SecurityError'&&e?.name!=='NetworkError')throw e;
 }
}
function suppress(s,from){
 for(let j=from;j<s.effects.length;j++)if(s.effects[j].k===18)replaced.add(s.effects[j]);
}
export function localFooting(s,p,dt,speed,material,impact,from,x,z,yaw){
 if(!zombieMap(s.game))return;
 if(!canHear(s,p)){
  if(owner!=null)resetMovement();
  suppress(s,from);return;
 }
 if(!mix||mix.ctx.state!=='running'){
  for(let j=from;j<s.effects.length;j++)if(s.effects[j].k===18)lastGeneric=time.now;
  return;
 }
 if(owner!==p.id||life!==p.respawn||run!==s.outbreak.seed){
  // A slow worker may finish just after a generic contact. Continue
  // from that foot instead of immediately playing another heel strike.
  const elapsed=time.now-lastGeneric;
  resetMovement();owner=p.id;life=p.respawn;run=s.outbreak.seed;
  if(elapsed>=0&&elapsed<.45)remaining=clamp(1-elapsed*speed/(.78+.19*speed));
 }
 // Same metre-based gait as Last Ride Out and the integrated camera.
 // The original physical effect clock remains independent of this one.
 const wet=s.rainRate>.08,open=(s.exposed??1)>.5;
 const travel=material?speed*dt:0;
 let step=false;
 if(impact){
  step=landed=true;remaining=1;still=0;
 }else if(travel>1e-9){
  still=0;remaining-=travel/(.78+.19*speed);
  if(remaining<=0){remaining++;landed=false;step=true;}
 }else if(material&&!landed&&remaining>.52){
  still+=dt;
  if(still>.24)remaining=Math.max(.52,remaining-2*Math.min(dt,still-.24));
 }
 try{
  if(step)mix.step(impact||material,speed,!!impact,foot++,x,z,yaw,wet,open,1-.26*vergeStrength(p),
   s.outbreakNav?.grid,s.streetLens?.at?.y??p.y+1.65);
  mix.movement(yaw,speed,!s.zSliding&&material,foot&1?1:-1);
  mix.lift(foot+1-remaining,wet&&material&&!s.zSliding);
 }catch(e){
  failed();if(!expected(e))throw e;
  return;
 }
 suppress(s,from);
}
