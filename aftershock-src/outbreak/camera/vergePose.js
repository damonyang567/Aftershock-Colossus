// Last Ride Out vergePose.js, on the local camera with no history textures.
import {Matrix4,Euler,Quaternion,Vector3} from '../cast/joints.js';
import {compactLayer} from './layerLoad.js';
import {vergeMotion} from './cameraGraph.js';
import {handStep} from './walking.js';
import {expandInto} from './vergeDecode.js';
import {warmMist} from './vergeArt.js';
import {send} from '../../send.js';
import {xr} from '../../games/headset.js';
import {placement} from '../visual/placement.js';
const inhale=1.65;
const smooth=(t,a,b)=>{const x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
const clamp=x=>Math.min(1,Math.max(0,x));
export const breath=new Float32Array(52*4);
const grip=new Matrix4(),xyz=new Vector3(),rot=new Euler(),q=new Quaternion(),one=new Vector3(1,1,1);
const sampleMotion=vergeMotion();
const rows=Array.from({length:22},()=>new Float32Array(7));
const order=new Array(22);
let count=0;
function puff(i,x,y,z,size,opacity,angle,hot){
 const p=rows[i];
 p[0]=x;p[1]=y;p[2]=z;p[3]=size;p[4]=opacity;p[5]=angle;p[6]=hot;
 // Each stream is already close to far-to-near. Insert the halo and
 // crossing wisps stably without allocating a sort buffer every draw.
 let j=count++;
 while(j&&order[j-1][2]>p[2]){order[j]=order[j-1];j--;}
 order[j]=p;
}

// Outbreak partySmoke.js. Turn the paper into the frame on narrow
// displays instead of squeezing the glove or changing the world lens.
function setGrip(t,narrow,motion){
 const draw=smooth(t,0,.56)-smooth(t,1.12,inhale),drag=smooth(t,.42,.93)-smooth(t,1.01,1.44);
 const run=motion?.run||0,sway=motion?.sway||0,bob=motion?.bob||0;
 xyz.set(-111*(1-draw)*(1-.72*narrow)+3*draw*narrow+.23*sway,
  -187+draw*(136-6*narrow)+drag*5-4*run-.23*bob,-147+draw*(81-8*narrow)+drag*9-3*run);
 q.setFromEuler(rot.set(-.24*(1-draw),-.15*draw-.275*narrow,-.17+.23*draw-.037*run,'XYZ'));
 grip.compose(xyz,q,one);
 // Same local centre as the emissive geometry in vergeGrip.
 xyz.set(-71,34,-76).applyMatrix4(grip);
 return drag;
}
const origins=Array.from({length:8},()=>new Vector3());
let lastWidth;
function smokeOrigins(narrow){
 // Sample the authored wrist at birth. Old smoke stays in the air
 // when the hand drops, even when a guest missed the whole lift.
 for(let i=0;i<8;i++){
  setGrip(.35+i*.118,narrow,null);
  origins[i].copy(xyz);
 }
 lastWidth=narrow;
}
function handPose(t,narrow,motion,quiet){
 const drag=setGrip(t,narrow,motion);
 breath.set(grip.elements,4);
 breath[20]=quiet?.66:.66+.34*drag;breath[21]=quiet?.052:.052+.31*drag;breath[22]=.01;
 return drag;
}
const spread=Array.from({length:13},(_,i)=>Math.sin((i+8)*4));
export function unfold(t,aspect=16/9,motion=null,quiet=false,lit=true){
 count=0;
 if(!(t>=0&&t<3.65))return 0;
 const narrow=smooth(aspect,1.2,.48);
 if(lit&&t>=.35&&t<2.06&&lastWidth!==narrow)smokeOrigins(narrow);
 if(t<inhale){
  const drag=handPose(t,narrow,motion,quiet);
  if(lit){
   // Bring the sprite just in front of the coal along its view ray.
   // A local Z offset makes the bloom slide sideways on the paper.
   const front=1+9/xyz.z;
   puff(21,xyz.x*front,xyz.y*front,xyz.z+9,47+drag*64,quiet?.09:.4+.57*drag,0,1);
  }
 }
 const sway=motion?.sway||0,bob=motion?.bob||0,run=motion?.run||0;
 const kick=motion?.kick||0,focus=motion?.focus||0;
 if(lit&&t<2.06)for(let i=0;i<8;i++){
  const u=(t-(.35+i*.118))/.88;
  if(u<=0||u>=1)continue;
  const source=origins[i],loose=smooth(u,0,.32);
  puff(i,source.x+loose*14*Math.sin(i+4*u)+.23*sway*(1-loose),
   source.y+u*(68+52*u)-(4*run+.23*bob)*(1-loose),source.z-37*u-3*run,
   9+54*u,Math.sin(u*Math.PI)*.31,i*3+u*(i%2?1:-1),0);
 }
 // Separate the exhale into two curling banks. Keep the first few
 // centimetres tight, then open up the sight line as the weapon returns.
 if(t>1.31)for(let i=8;i<21;i++){
  const u=(t-(1.31+(i-8)*.057))/1.55;
  if(u<=0||u>=1)continue;
  const drift=spread[i-8],side=drift<0?-1:1;
  // handheld.js pulls back 1.22 metres per radian of shoulder pitch.
  // Let the detached vapour recede while the newest breath follows us.
  const open=smooth(u,0,.42),z=-123-u*(168+run*29+drift*24)-1220*kick*open;
  const x=side*(11+open*(29+10*focus))+drift*70*u+18*Math.sin(i+3*u);
  puff(i,x*(1-.24*narrow)-.42*sway*u,-57+u*(151+21*drift-.27*bob)+z*kick,z,
   (43+161*u)*(1-.09*narrow),Math.sin(u*Math.PI)*.22*(1-.56*focus),i*2.4+u*(i%2?1:-1),0);
 }
 for(let j=0;j<count;j++)breath.set(order[j],32+j*8);
 return count;
}
// The original sleeve and paper have two prints. Do not allocate a model,
// request a texture, or update a buffer when the counter is out of play.
export const cut=new Uint8Array(0);
let points=0,corners=0,compact=null,opening=null,again=0,holder=null;
let lastId,seed,respawn,lastStep,lastAge=0,lastNow=0,returnLeft=.19,wasSteady=false;
let job,patterns;
function* drawModel(small,m){
 const [n,count,vertices,indices]=small?m.phone:m.desktop;
 const bytes=n*40+count*2;
 if(bytes>1027680||count%3||bytes%4)throw Error('Invalid Verge pattern');
 const out=new Uint8Array(bytes),scratch=new Uint8Array(Math.max(n*40,count*2));
 yield* expandInto(n,vertices,40,out,0,scratch);
 yield* expandInto(count,indices,2,out,n*40,scratch);
 yield;
 send(cut,out,0,bytes);
 points=n;corners=count;compact=small;
}
// Only registration happens in the import callback. Writes to the camera
// buffer stay inside the active draw, after both channels are complete.
export function warmVerge(small){
 if(opening||compact===small||typeof gpu==='undefined'||performance.now()<again)return opening;
 if(!patterns){
  opening=import('./vergePattern.js').then(m=>{patterns=m}).catch(()=>{
   again=performance.now()+1250;
  }).finally(()=>{opening=null});
  return opening;
 }
 const until=performance.now()+1.15;
 try{
  job??=drawModel(small,patterns);
  do{
   if(job.next().done){job=null;return;}
  }while(performance.now()<until);
 }catch(error){
  job=null;again=performance.now()+1250;
  if(typeof me!=='undefined'&&me?.builds)console.log('Verge print '+String(error).slice(0,96));
 }
}
export function vergeDraw(age,motion){
 if(!(age>=0&&age<inhale+.19))return 0;
 if(age<inhale)return Math.min(.19,age);
 const left=Math.max(0,.19-(age-inhale));
 if(!motion)return left;
 // cameraLayer pitches down .47 rad on draw and .046 at full sprint.
 // Ease out that extra dip, and cushion a shot during the raise. Both
 // endpoints stay fixed so the 190 ms handoff and ADS gate agree.
 return left+left*(1-left/.19)*(motion.kick-.046*motion.run)/.47;
}
function retire(){
 if(placement(holder))destroy(holder);
 holder=null;
}
function present(s,w,p,now){
 const eyes=s.streetLens?.at,live=s.zombies&&w&&p?.hp>0&&!p.away&&!p.flightOwner&&!p.bloomTicks&&
  (!w.localId||w.localId===p.id)&&w.phase!=='lost'&&eyes&&!xr.active&&!s.loading&&!s.syncing&&
  !s.hidden&&!s.cinema&&!s.zExit&&!s.pendingReset;
 const ticks=live?p.vergeTicks||0:0;
 const active=ticks>860&&ticks<=933&&Number.isFinite(now);
 const site=live&&!ticks&&s.outbreakNav?.vergeSite;
 if(active&&ticks>900||site&&Math.abs(site.y-p.y)<3&&(site.x-p.x)**2+(site.z-p.z)**2<64){
  const phone=compactLayer()||typeof pointer!=='undefined'&&!!pointer.touch||typeof detail==='number'&&detail<.69;
  if(!active||compact==null)warmVerge(phone);
 }
 if(!active){if(holder)retire();if(!live)job=null;lastStep=undefined;return 0;}
 // A local render can run between two authoritative 20 Hz poses. Coast
 // by at most one publication interval. Never replay the start of a puff
 // when two copies of the same receipt arrive on adjacent draws.
 const reset=lastStep===undefined||lastId!==p.id||seed!==w.seed||respawn!==p.respawn||now<lastNow||now-lastNow>3.65;
 if(reset){
  seed=w.seed;lastId=p.id;respawn=p.respawn;lastStep=ticks;lastAge=(933-ticks)*.05;lastNow=now;
  returnLeft=.19;
 }
 lastStep=Math.min(lastStep,ticks);
 const elapsed=(933-lastStep)*.05,beyond=s.outbreakNav?.solo ? .05 : .1;
 const age=lastAge=Math.max(elapsed,lastAge,Math.min(elapsed+beyond,lastAge+(now-lastNow)));
 lastNow=now;
 const local=typeof me!=='undefined'&&me,steady=!!local?.reduceMotion,quiet=!!local?.reduceFlashing;
 const aspect=typeof canvas!=='undefined'&&canvas.height>0&&canvas.width>0?canvas.width/canvas.height:16/9;
 let vapor=0,motion=null;
 if(steady){
  if(age<inhale&&corners)handPose(.93,smooth(aspect,1.2,.48),null,quiet);
 }else{
  const f=s.zDischarge;
  const shot=f&&f.owner===p.id&&f.seed===w.seed&&f.life===p.respawn?f:null;
  motion=sampleMotion(now,handStep(s,now),clamp(s.zoom||0),shot,reset||wasSteady);
  vapor=unfold(age,aspect,motion,quiet,!!corners);
  if(vapor&&!warmMist())vapor=0;
 }
 wasSteady=steady;
 const hand=age<inhale&&corners&&patterns.gripInView(xyz.y,xyz.z)?corners:0;
 // A delayed bank can hold age still while the sprint or kick decays.
 // A returning weapon must never sink again during that hold.
 const reach=vergeDraw(age,s.tool===9?motion:null);
 if(age>=inhale)returnLeft=Math.min(returnLeft,reach);
 const draw=age<inhale?reach:returnLeft;
 if(!hand&&!vapor){if(holder)retire();return draw;}
 if(!placement(holder)||!holder.vergeGrip||!holder.vergeMist){
  retire();
  holder=spawn({at:[eyes.space,eyes.x,eyes.y,eyes.z],vergeGrip:{groups:0},vergeMist:{count:0}});
 }
 const at=holder.at;
 if(at.x!==eyes.x||at.y!==eyes.y||at.z!==eyes.z||at.space!==eyes.space){
  at.x=eyes.x;at.y=eyes.y;at.z=eyes.z;at.space=eyes.space;
 }
 breath[24]=points*10;breath[25]=hand;
 // Only the active prefix of the existing 52 vec4 uniform is read.
 gpu.writeBuffer(breath,0,32+vapor*8);
 const groups=Math.ceil(hand/96);
 if(holder.vergeGrip.groups!==groups)holder.vergeGrip.groups=groups;
 if(holder.vergeMist.count!==vapor)holder.vergeMist.count=vapor;
 return draw;
}
export function showVerge(s,w,p,now){
 try{return present(s,w,p,now)}
 catch(error){
  retire();lastStep=undefined;
  if(typeof me!=='undefined'&&me?.builds)console.log('Verge foreground '+String(error).slice(0,100));
  return 0;
 }
}
