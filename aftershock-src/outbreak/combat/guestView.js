import {tracks} from '../../games/crewCapture.js';
import {buffers as trails} from './trails.js';
import {openEnd} from './airshot.js';

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function ease(x,lo,hi){
 const u=clamp((x-lo)/(hi-lo),0,1);
 return u*u*(3-2*u);
}
// Transform one point by crewBasis (YXZ). Reuse the shooter's scratch
// coordinates for both the neck and pupil, only on a new aimed shot.
function turn(a,x,y,z,pitch,yaw,roll){
 const c=Math.cos(roll),s=Math.sin(roll),u=x*c-y*s,v=x*s+y*c;
 const cp=Math.cos(pitch),sp=Math.sin(pitch),w=v*sp+z*cp;
 const cy=Math.cos(yaw),sy=Math.sin(yaw);
 a.x+=u*cy+w*sy;a.y+=v*cp-z*sp;a.z+=w*cy-u*sy;
}
// Same joint 7 as crewMotion. Ember and Dusk use the original carried
// stock, other receivers use crewArms' two milled barrel lengths. Keep
// the point just beyond the lip, in metres, through all mesh cuts.
function muzzle(a,t,gun){
 const q=t.suit,p=t.at,yaw=t.rotation?.y;
 if(!p||!Number.isFinite(yaw+p.x+p.y+p.z+q.pitch+q.crouch+q.kick))return false;
 const pitch=clamp(q.pitch,-1.548,1.548),kick=clamp(q.kick,0,1);
 const s=ease(q.sight,0,1),low=clamp(q.crouch/.76,0,1),dive=ease(-pitch,.227,1.36);
 const pistol=gun.frame===1,angle=pitch+.109*kick,c=Math.cos(angle),b=Math.sin(angle);
 const row=(q.capture||0)*32,walk=tracks[row+3];
 const breath=Math.sin(time.now*2.61+.991*((q.portrait||1)-1));
 const py=1.29+.186*s,pz=-.12-.047*s,free=1-.93*s;
 const lift=.29+(pistol?.198:.181)*s+(.0045*breath+.47*tracks[row+1])*free;
 const push=.057*kick-(pistol?.182:.018)*s+(.35*tracks[row+2]+.009*tracks[row+5])*free;
 let x=-.067-.055*s+.46*tracks[row]*free;
 let y=py+c*lift-b*push-Math.min(.76,q.crouch);
 let z=pz+b*lift+c*push+s*(.124*ease(pitch,.24,1.46)-.102*dive-.066*low);
 if(s>0){
  // The cheek weld moves the entire gun, especially when crouched.
  // Project the pupil-to-optic gap onto the bore's up and back axes.
  const side=q.crossStep||0,still=1-walk,down=.68*dive;
  const lean=-.173-.398*low-.055*walk+tracks[row+4]-.104*tracks[row+7]+
   .141*pitch+.06*kick+.431*down*(1-.73*s);
  const twist=-.148-.079*s+tracks[row+5]*(.66-.36*s);
  const shift=tracks[row+6]-.075*side*walk-.018*kick-.015*still;
  a.x=tracks[row]-.023*side*walk-.066*down-.011*still*(1-low);
  a.y=.839-.579*low-.028*(1-low)+.004*breath+tracks[row+1]*(1-.8*low)-.014*kick-.028*down;
  a.z=tracks[row+2]+.144*low+.033*kick+.186*down*(1-.72*s)*(1-.38*low)+.012*still*(1-low);
  turn(a,.019*s,.576+.01*s,-.021-.011*s,lean,twist,shift);
  turn(a,.032,.166,-.088,clamp((.804+.093*s)*pitch-.027-.132*low+.033*kick,-1.02,1.03),
   .11*twist-.036*side*walk,.44*shift-.043*kick-.123*s);
  x+=.039*low*s;y+=.095*low*s;
  const v=a.y-y,w=a.z-z,weight=s*(1-.79*kick);
  const rise=clamp(v*c+w*b+py-(pistol?1.055:1.073),-.092,.099);
  const relief=w*c-v*b+pz+(pistol?.323:.410);
  const extend=clamp((pistol?.307:.208)-relief,0,.097);
  x+=clamp(a.x-x-.219,-.041,.041)*weight;
  y+=(c*rise+b*extend)*weight;z+=(b*rise-c*extend)*weight;
 }
 const ember=gun.id===0,dusk=gun.id===1;
 const up=(ember?.9855:dusk?1.0135:pistol?1.007:1.005)-py;
 const back=-(ember?.887:dusk?.58:pistol?.588:.96)-pz;
 x+=(ember||dusk) ? .221 : .219;
 y+=c*up-b*back;z+=b*up+c*back;
 const cy=Math.cos(yaw),sy=Math.sin(yaw);
 a.x=p.x+cy*x+sy*z;a.y=p.y+y;a.z=p.z+cy*z-sy*x;
 return Number.isFinite(a.x+a.y+a.z);
}

// One row holds both the peer flash and its tracer. Reconstruct the
// original row key from the same confirmed pair as trails.shotLines.
// In particular the last contiguous Rivet pellet is the centre hit.
function register(f,t,gun,w,j,now){
 const e=w.events[j];
 let to=openEnd(e);
 if(!to)for(let k=j+1;k<w.events.length;k++){
  const hit=w.events[k];
  if(hit.owner!==e.owner||hit.weapon!==e.weapon||hit.tier!==e.tier||hit.at!==e.at||
     hit.seq!==e.seq+k-j||hit.kind<102||hit.kind>106)break;
  to=hit;
  if(gun.id!==16)break;
 }
 if(!to||!muzzle(f,t,gun))return false;
 let dx=to.x-e.x,dy=to.y-e.y,dz=to.z-e.z;
 const length=Math.hypot(dx,dy,dz);
 if(!(length>1.14&&length<100.01))return false;
 dx/=length;dy/=length;dz/=length;
 // A teleport or a sharp turn after the report cannot redirect it.
 const u=f.x-e.x,v=f.y-e.y,r=f.z-e.z;
 if(!(u*u+v*v+r*r<=2.56&&u*dx+v*dy+r*dz>0))return false;
 const flat=Math.hypot(dx,dz),rx=flat>1e-5?-dz/flat:1,rz=flat>1e-5?dx/flat:0;
 const angle=.77*Math.atan2(dy,flat),c=Math.cos(angle),b=Math.sin(angle);
 const reach=.768*c+.129*b;
 f.ox=Math.fround(e.x+.219*rx+rz*reach);
 f.oy=Math.fround(e.y-.516-.129*c+.768*b);
 f.oz=Math.fround(e.z+.219*rz-rx*reach);
 f.tx=Math.fround(to.x);f.ty=Math.fround(to.y);f.tz=Math.fround(to.z);
 f.born=now-Math.max(0,Math.round((w.time-e.at)*20)-1)*.05;
 f.seed=w.seed;f.frame=w.frame;f.heat=gun.frame?.14:.22;
 return true;
}
// The existing tracer pool holds 16 rounds. Each point belongs to a
// shot, so an immediate swap, knife or change of seat can't move it.
const flashes=[];
let next=0,until=-1,point={};
export function peerFlash(a,t,w,gun,count){
 const now=time.now;
 for(let i=(w.events?.length||0)-1;count>0&&i>=0;i--){
  const e=w.events[i];
  if(w.time-e.at>.102)break;
  if(e.owner!==a.id||e.kind!==101)continue;
  count--;
  if(e.predicted||e.stowed||e.weapon!==gun.id||e.tier!==gun.tier||!(e.seq>0)||e.at>w.time+.002)continue;
  // An unmatched receipt mustn't evict a live point in a full burst.
  if(!register(point,t,gun,w,i,now))continue;
  const prior=flashes[next];
  flashes[next]=point;point=prior||{};
  next=(next+1)%16;
  until=now+.075;
 }
}
// At most one partial update for the whole crew. No extra geometry,
// bindings or draw, and no upload at all between confirmed flashes.
export function finishFlashes(w){
 const now=time.now;
 if(now>=until||now<until-.076)return;
 const rows=trails.obContactRows;
 let first=Infinity,last=0;
 for(let n=0;n<flashes.length;n++){
  const f=flashes[(next+flashes.length-1-n)%flashes.length];
  const age=now-f.born;
  if(!(age>=0&&age<.075)||f.seed!==w.seed||f.frame>w.frame)continue;
  for(let i=0;i<rows.length;i+=12){
   const kind=rows[i+7];
   if(!kind)break;
   if(kind!==11||rows[i]!==f.ox||rows[i+1]!==f.oy||rows[i+2]!==f.oz||
      rows[i+4]!==f.tx||rows[i+5]!==f.ty||rows[i+6]!==f.tz)continue;
   // Allow a display step of skew, but never half a firing tick.
   // The uploaded row is the clock for both the flash and its tail.
   const elapsed=rows[i+3];
   if(Math.abs(elapsed-age)>.024)continue;
   f.born=Math.min(f.born,now-elapsed);
   rows[i]=f.x;rows[i+1]=f.y;rows[i+2]=f.z;
   // shotFx's 75 ms quadratic fade is already in the shader. Keep
   // the white-hot opening short, then reveal the original tier hue.
   // Reduced flashing retains the original dim row without any boost.
   const hot=rows[i+11]===1&&elapsed<.044;
   if(hot){
    const heat=f.heat*(1-ease(elapsed,.005,.044));
    rows[i+8]+=heat;rows[i+9]+=.97*heat;rows[i+10]+=.81*heat;
   }
   first=Math.min(first,i);last=Math.max(last,i+(hot?11:3));
   break;
  }
 }
 if(last&&typeof gpu!=='undefined'&&gpu.writeBuffer)gpu.writeBuffer(trails.obContactRows,first,last-first);
}

// The input frame is the only draw start. A late accepted draw keeps
// the existing raise. Keep recoil from the previous gun off a new one.
export function dressHand(s,w){
 const m=s.zGuestHand;
 if(w.knifeOnly)return w;
 // The last locally displayed bullet also opens the pistol slide.
 // The new magazine cannot close it until the server accepts a reload.
 if(!m){
  if(s.zPendingShots)w.ammo=Math.max(0,w.ammo-s.zPendingShots);
  return w;
 }
 if(m.swap||m.arrived){
  if(m.swap)Object.assign(w,m.gun,{energy:m.gun.energy,shotAt:-10,clickAt:-10,recoil:0,charge:0,combo:0,heavy:false,upgraded:m.gun.tier>0});
  w.drawAge=m.first?0:undefined;
 }
 if(m.load)w.ammo=m.gun.ammo;
 w.reloading=!!m.reload;w.reload=m.reload?1-m.reload/m.gun.duration:0;
 // Both rigs extrapolate a stationary network timer by up to 100 ms.
 // The private reach already has a local clock. Restamp it each frame
 // so a fast upgraded pistol cannot drop its magazine before approval.
 if(m.load||m.loaded||m.swap)w.reloadStart=!!m.load;
 return w;
}
