// Last Ride Out's 16 first-person models, played from Aftershock's
// authoritative weapon and local control clocks. This rig never touches
// ammo, collision, player uplinks, the world camera or the launcher.
import {collimator,aimGlass,glassForm,sightLock} from './collimator.js';
import {lensPulse} from './lensPulse.js';
import {handStep} from './walking.js';
import {cameraLayer,weaponPacketLimit,throwBlend} from './cameraLayer.js';
import {graph} from './cameraGraph.js';
import {cameraMesh,loadLayer,compactLayer,complete,cancelLayer} from './layerLoad.js';
import {prepareOptics,releaseOptics,ironSight} from './art.js';
import {Matrix4,Quaternion} from '../cast/joints.js';
import {placement} from '../visual/placement.js';
import {stats} from '../combat/arsenal.js';
const forms=new Float32Array(128*16),packets=new Uint32Array(weaponPacketLimit*4),light=new Float32Array(192);
const formBytes=new Uint8Array(forms.buffer),packetBytes=new Uint8Array(packets.buffer);
export const buffers={cameraMesh,bwFrontForms:formBytes,bwFrontPackets:packetBytes,bwFrontLight:light};
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
let actor=null,rig=null,record=null,previous=0,started=false,failedAt=-Infinity;
// The tracer samples the completed pose before this shot moves the hand.
// The lens conversion is already applied in cameraLayer. Copy immediately.
export function muzzleOffset(id){
 return actor&&record?.selected===id?record.data.muzzle??null:null;
}
function retire(){
 lensPulse(null);
 collimator.shown=collimator.aligned=collimator.iron=collimator.bright=false;
 if(placement(actor))destroy(actor);
 actor=null;previous=0;
}
export function hideHands(leaving=false){
 if(actor)retire();
 record=rig=null;
 if(leaving&&started){
  releaseOptics();cancelLayer();
  started=false;failedAt=-Infinity;
 }
}
// Start only after entry to an actual Zombies room. Warm original
// parts under the load screen without holding a single control tick.
// Only opt-out ends a pending read. The first room snapshot, respawn
// and a hidden hand must keep the job the loading screen started.
export function prepareHands(s){
 const wanted=s.zombies&&s.opted;
 if(!wanted){
  if(started)hideHands(true);
  return;
 }
 if(s.outbreak||typeof files==='undefined'||!files.bytes)return;
 started=true;
 try{
  loadLayer(Date.now()*.001,true);
  prepareOptics(false);
 }catch{cancelLayer()}
}
function prepare(){
 if(typeof files==='undefined'||typeof files.bytes!=='function')return false;
 started=true;
 loadLayer(Date.now()*.001);
 prepareOptics(!compactLayer());
 return complete();
}
function begin(world,now){
 const id=world?.localId;
 return {id,seed:world?.seed,last:now,selected:-1,raised:0,brace:0,lastShot:-10,reloading:false,progress:0,contact:0,beginReload:0,
  data:{running:true,party:{},p:{},weapon:{},energy:{cut:null,charge:0},lastPose:-Infinity,
   brass:graph.shells.map(()=>({at:-Infinity,x:0,y:0,z:0}))}};
}
// Outbreak reload.js and the four foley beats. Keep the original
// magazine seat, with a lighter reverse knock when the bolt goes home.
function reloadImpulse(t,duration,pistol){
 const seat=(t-(pistol?.57:.62))*duration;
 const snap=(t-(pistol?.784:.819))*duration;
 const hit=seat>0?Math.sin(seat*61)*Math.exp(-seat*25):0;
 const latch=snap>0?Math.sin(snap*84)*Math.exp(-snap*34):0;
 return (pistol?.74:1)*(hit-.52*latch);
}
function translate(slot,w,world,eye,s,now){
 const g=slot.data,steady=!!me?.reduceMotion;
 const weapon=stats(w.id,w.tier||0),pattern=w.id>2?stats(w.id):null;
 const age=now-(w.shotAt??-10),changed=slot.selected!==w.id||w.drawAge!==undefined;
 if(changed){
  slot.selected=w.id;slot.raised=now-(w.drawAge??(w.handoff?.19:0));slot.lastShot=-10;slot.reloading=false;
  g.energy.cut=null;
 }
 // At 5.8/s for rifles and 7/s for pistols, the sight seats in 60/50 ms.
 // Use signed lens travel so even a partial raise reverses immediately.
 const dt=now-slot.last,reset=changed||slot.aim===undefined||dt>.15;
 const aim=weapon.energy==='blade'?0:clamp(w.ads||0);
 g.ads=reset||aim===0||aim===1?aim:clamp(g.ads+2.4*(aim-slot.aim));
 slot.aim=aim;slot.last=now;
 // The host can publish a quiet reload at 10 Hz. Follow the current
 // magazine for one interval, then wait for a new receipt. A delayed
 // receipt never sends a hand back to an already completed contact.
 const progress=clamp(w.reload||0),reloading=!(s.zKnifeLeft>0)&&!!(w.reloading||progress);
 if(w.reloadStart||slot.progress!==progress||slot.reloading!==reloading){
  if(w.reloadStart||!reloading||!slot.reloading||progress<slot.progress)slot.contact=0;
  slot.progress=progress;slot.reloading=reloading;slot.beginReload=now;
 }
 g.weapon.tier=weapon.tier;g.weapon.duration=weapon.duration;g.weapon.pattern=pattern;
 const t=reloading&&weapon.duration?Math.max(slot.contact,clamp(progress+clamp(now-slot.beginReload,0,.1)/weapon.duration)):0;
 slot.contact=t;
 g.reload=reloading?(1-t)*weapon.duration:0;
 g.blade=weapon.energy==='blade';g.frame=weapon.frame;
 g.reloadKick=g.reload&&!steady?reloadImpulse(t,weapon.duration,g.frame):0;
 if(g.reload){s.zMagazineAt=now;s.zMagazineSeat=g.reloadKick;}
 g.energy.charge=clamp(w.charge||0);
 g.time=now;g.serial=w.serial||0;g.ammo=w.ammo;g.clickAt=w.clickAt??-10;
 g.foregroundHandoff=w.handoff||0;
 g.cycle=w.cycle||0;g.draw=clamp(.19-(now-slot.raised),0,.19);
 // Match the proxy's gesture clock even if the camera archive becomes
 // ready in the middle of the throw.
 if(w.tossAt===undefined)g.items=undefined;
 else if(g.items?.burst?.start!==w.tossAt)g.items={burst:{pending:true,start:w.tossAt}};
 g.knifeOnly=!!w.knifeOnly;
 const knifeUntil=w.knifeUntil??world?.players?.find(p=>p.id===world.localId)?.knifeUntil??0;
 g.melee=world?clamp(knifeUntil-world.time,0,.48):0;
 g.shotAt=age>=0?(w.shotAt??-10):-10;
 const fresh=slot.lastShot!==g.shotAt&&age>=0&&age<.53;
 g.fresh=fresh&&!weapon.energy&&!steady;
 if(g.blade){
  if(fresh){
   const heavy=!!w.heavy||w.combo===0,combo=w.combo??1;
   g.energy.cut={at:g.shotAt,combo,heavy,side:combo===2?-1:1,duration:heavy?.43:weapon.delay};
  }
  const cut=g.energy.cut;
  if(cut&&w.bladeContact>=cut.at&&w.bladeContact<cut.at+cut.duration){
   if(!me?.reduceFlashing)cut.contact=w.bladeContact;
   if(!steady)g.time-=clamp(now-w.bladeContact,0,cut.heavy?.048:.032);
  }
  if(cut&&(g.time-cut.at>=cut.duration||cut.at>now))g.energy.cut=null;
 }
 slot.lastShot=g.shotAt;
 g.quietFlash=!!me?.reduceFlashing;
 // Keep the shared spring and each weapon's original weight. The fast
 // initial wrist response is sampled by shot age, never by frame count.
 const fired=!g.blade&&g.serial>0&&age>=0;
 const strike=!steady&&fired&&age<.18?
  Math.sin(82*age)*Math.exp(-29*age):0;
 g.steady=steady;g.recoil=steady?0:clamp((w.recoil||0)*1.07+.16*strike,-.4,1.6);
 g.jump=!!w.lift&&Math.abs(w.lift)>1.8;g.vy=w.lift||0;
 g.yaw=steady?0:eye.eye.look.turn||0;g.pitch=steady?0:eye.eye.look.tilt||0;
 const step=handStep(s,now);
 // Let cameraLayer unwind the sprint pose on its existing spring. Brace
 // the wrists through a burst, then ease the bank back over 143 ms.
 // Keep the footfall phase running so resuming a sprint never skips a step.
 const ready=aim>0||fired&&age<clamp(weapon.delay+.04,.2,.33);
 slot.brace=steady||reset||g.blade?0:clamp((slot.brace||0)+dt*(ready?15:-7));
 const brace=slot.brace*slot.brace*(3-2*slot.brace);
 g.walk=steady?0:step.walk*(1-.35*brace);g.bob=step.bob;g.stride=step.stride;
 g.speed=steady||ready?0:step.speed*step.walk;
 g.cant=steady?0:(step.cant||0)*(1-brace);
 g.twist=strike?strike*(.032*Math.sin(g.serial*9.72)-.012):0;
 // Hide the HUD point immediately, but blend the extra wrist motion
 // out along the donor gesture. A reload can interrupt a half raise.
 const exchange=reloading?Math.min(t/.09,(1-t)/.12):0;
 const knife=g.melee?Math.min((.48-g.melee)/.075,g.melee/.16):0;
 const toss=w.tossAt===undefined?0:throwBlend(now-w.tossAt);
 const lower=clamp(Math.max(steady?0:g.draw/.19,g.foregroundHandoff,exchange,knife,
  g.cycle?(2.8-g.cycle)/.23:0));
 g.grip=(1-toss)*(1-lower*lower*(3-2*lower));
 g.darkness=s.night?1:0;
 return g;
}
// Only the hand assembly moves. Reuse cameraLayer's matrix types without
// allocating a transform per joint, shot or frame.
const turn=new Matrix4(),basis=new Matrix4(),tilt=new Quaternion(),neutral=new Quaternion();
function shoulder(frame,g,eye,ejected){
 const m=frame.forms,l=frame.lighting,a=l[36],lock=g.grip*sightLock(a);
 const roll=g.grip*(g.cant*(1-a)+g.twist*(1-.55*a));
 if(!lock&&!roll)return;
 let x,y,z;
 if(g.frame){
  const post=ironSight(g.weapon.pattern),i=post.joint*16;
  x=m[i+12]+post.y*m[i+4]+post.z*m[i+8];
  y=m[i+13]+post.y*m[i+5]+post.z*m[i+9];
  z=m[i+14]+post.y*m[i+6]+post.z*m[i+10];
  if(lock){
   // In side view the eye, rear dots and bead must lie on one ray.
   // Its angle changes as the slide comes back. The zero above it
   // stays at (0,0,z), so the perpendicular offset is -z * sin(angle).
   if(!(z< -12))return;
   const pitch=-post.rake-Math.asin(post.offset/-z);
   basis.fromArray(m,i).setPosition(0,0,0).transpose();
   turn.makeRotationX(pitch).multiply(basis);
   if(lock<1)turn.makeRotationFromQuaternion(tilt.setFromRotationMatrix(turn).slerp(neutral,1-lock));
   if(roll)turn.premultiply(basis.makeRotationZ(roll));
  }
 }else{
  const glass=glassForm(frame);
  if(glass<0)return;
  x=m[glass+12];y=m[glass+13];z=m[glass+14];
 }
 // Rotate about the receiver at the hip, and about the actual sight
 // when seated. A steady rifle needs just the translation.
 const r=g.frame&&lock?turn.elements:roll?turn.makeRotationZ(roll).elements:null;
 let dx=-lock*x,dy=-lock*y,dz=0;
 if(r){
  const u=m[12]*(1-lock)+x*lock,v=m[13]*(1-lock)+y*lock,w=m[14]*(1-lock)+z*lock;
  dx+=u-(r[0]*u+r[4]*v+r[8]*w);
  dy+=v-(r[1]*u+r[5]*v+r[9]*w);
  dz=w-(r[2]*u+r[6]*v+r[10]*w);
 }
 if(ejected){
  // equipment.js launches from the port before the grip adjustment.
  // Capture just its displacement. Later wrist motion cannot drag a case.
  const u=g.frame?38:51,v=g.frame?32:24,w=g.frame?-125:-119;
  const px=m[12]+m[0]*u+m[4]*v+m[8]*w;
  const py=m[13]+m[1]*u+m[5]*v+m[9]*w;
  const pz=m[14]+m[2]*u+m[6]*v+m[10]*w;
  ejected.x=dx+(r?r[0]*px+r[4]*py+r[8]*pz-px:0);
  ejected.y=dy+(r?r[1]*px+r[5]*py+r[9]*pz-py:0);
  ejected.z=dz+(r?r[2]*px+r[6]*py+r[10]*pz-pz:0);
 }
 // cameraGraph emits body, slide, magazine, palm and cuff first on
 // both tiers. The reload inset appears only while grip is zero.
 for(let i=0;i<5*16;i+=16)moveForm(m,i,r,dx,dy,dz,true);
 for(let p=frame.opaque*4;p<frame.count*4;p+=4){
  // Flash and Comet cards follow the muzzle but still face the eye.
  moveForm(m,frame.batches[p+2]*16,r,dx,dy,dz,frame.batches[p+3]===1);
 }
 movePoint(l,12,r,dx,dy,dz);
 if(g.weapon.pattern?.energy==='comet')movePoint(l,52,r,dx,dy,dz);
 const lens=.5/Math.tan(.5*l[32]);
 l[40]=.5-l[12]*lens/(l[14]*l[33]);l[41]=.5-l[13]*lens/l[14];
 const scale=.002*lens*Math.tan(.5*eye.camera);
 g.muzzle.x=l[12]*scale;g.muzzle.y=l[13]*scale;g.muzzle.z=l[14]*.001;
}
function movePoint(m,i,r,dx,dy,dz){
 if(!r){m[i]+=dx;m[i+1]+=dy;return}
 const x=m[i],y=m[i+1],z=m[i+2];
 m[i]=r[0]*x+r[4]*y+r[8]*z+dx;
 m[i+1]=r[1]*x+r[5]*y+r[9]*z+dy;
 m[i+2]=r[2]*x+r[6]*y+r[10]*z+dz;
}
function moveForm(m,i,r,dx,dy,dz,rotate){
 if(rotate&&r)for(let j=i;j<i+12;j+=4)movePoint(m,j,r,0,0,0);
 movePoint(m,i+12,r,dx,dy,dz);
}
// The camera graph visits visible cases in pool order, just before the
// knife. Verify the actual batch offset before touching any transform.
function brassFlight(frame,g){
 if(!g.serial||g.steady)return;
 const {forms:m,batches:b,lighting:l}=frame,rows=graph.rows;
 const tier=compactLayer()?'phone':'groups',shell=rows[graph.shells[0]][tier];
 let end=frame.opaque-(g.melee?Math.ceil(rows[graph.knife][tier][1]/96):0);
 for(let k=g.brass.length-1;k>=0;k--){
  const item=g.brass[k],age=g.time-item.at;
  if(age<0||age>=.53)continue;
  end-=Math.ceil(shell[1]/96);
  if(end<0||b[end*4]!==shell[0])break;
  const i=b[end*4+2]*16,z=item.z??0; // Cases already in flight at a live edit only have XY.
  m[i+12]+=item.x;m[i+13]+=item.y;m[i+14]+=z;
  if(k!==g.serial%g.brass.length||!(l[44]>12))continue;
  // Shift both ends of the original 7.5 ms shutter by the same mm.
  // Their projected offsets differ as the case travels towards the eye.
  const depth=l[44]-z,dz=237*.0075;
  const u=(item.x*l[47]/l[33]+(l[39]-.5)*z)/depth;
  const v=(item.y*l[47]+(l[43]-.5)*z)/depth;
  l[39]+=u;l[43]+=v;l[44]=depth;
  l[45]+=(u*dz+l[45]*z)/(depth-dz);
  l[46]+=(v*dz+l[46]*z)/(depth-dz);
 }
}
function upload(frame,eye,contact){
 if(!frame.count||!frame.opaque||frame.parts*16>forms.length||frame.count*4>packets.length)return false;
 const q=eye.at;
 if(!placement(actor)||!actor.tableau||!actor.varnish){
  retire();
  actor=spawn({tableau:{count:0},varnish:{count:0},at:[q.space,q.x,q.y,q.z],size:[2,2,2]});
 }
 const a=actor.at;
 if(a.x!==q.x||a.y!==q.y||a.z!==q.z||a.space!==q.space){
  a.x=q.x;a.y=q.y;a.z=q.z;a.space=q.space;
 }
 forms.set(frame.forms.subarray(0,frame.parts*16));
 light.set(frame.lighting);
 // ADS usually changes only transforms. cameraLayer emits each form once
 // as consecutive 96-vertex packets. Only the last can be short, so skip
 // interiors shared by both runs and compare their endpoints in full.
 const b=frame.batches,end=frame.count*4,span=32*4;
 let changed=frame.count!==previous;
 if(!changed)for(let i=0;i<end;){
  const part=b[i+2];
  if(packets[i]!==b[i]||packets[i+1]!==b[i+1]||packets[i+2]!==part||packets[i+3]!==b[i+3]){
   changed=true;break;
  }
  const next=i+span;
  i=next<end&&b[next+2]===part&&packets[next+2]===part?next:i+4;
 }
 if(changed){
  packets.set(b.subarray(0,end));
  gpu.writeBuffer(packetBytes,0,frame.count*16);previous=frame.count;
 }
 gpu.writeBuffer(formBytes,0,frame.parts*64);
 gpu.writeBuffer(light);
 lensPulse(frame,contact);
 const blend=frame.count-frame.opaque;
 if(actor.tableau.count!==frame.opaque)actor.tableau.count=frame.opaque;
 if(actor.varnish.count!==blend)actor.varnish.count=blend;
 return true;
}
export function showHands(w,world,eye,s){
 const now=time.now;
 if(!w||w.id===2||!eye?.rotation||!eye.at||!(eye.camera>0)||!(canvas.width>0&&canvas.height>0)){
  hideHands();return false;
 }
 if(now>=failedAt&&now-failedAt<1)return false;
 try{
  const ready=prepare();
  if(!record?.data?.brass||record.seed!==world?.seed||record.id!==world?.localId||record.last>now){
   record=begin(world,now);rig=null;
  }
  const state=translate(record,w,world,eye,s,now),raining=s.rainRate>.08;
  if(!ready){
   if(actor)retire();
   // The lightweight rifle shares this HUD point while the mesh loads.
   collimator.bright=raining||!!state.darkness;
   return false;
  }
  if(!rig)rig=cameraLayer();
  if(state.steady||state.time<state.lastPose)for(const item of state.brass)item.at=-Infinity;
  state.lastPose=state.time;
  const ejected=state.fresh?state.brass[state.serial%state.brass.length]:null;
  if(ejected){ejected.at=state.shotAt;ejected.x=ejected.y=ejected.z=0;}
  const frame=rig(state,eye,canvas.width,canvas.height);
  const blocked=state.blade||state.knifeOnly||state.melee>0||record.reloading||frame.tossing||
   state.foregroundHandoff>0||state.cycle>0||(!state.steady&&state.draw>0);
  if(frame.opaque&&state.grip>0&&!state.blade&&!state.knifeOnly)shoulder(frame,state,eye,ejected);
  brassFlight(frame,state);
  if(upload(frame,eye,state.reloadKick)){
   aimGlass(frame,canvas.width,canvas.height,blocked,state.frame===1,raining);
   return true;
  }
  retire();return false;
 }catch(error){
  // A live edit may retire a draw property before the wearer. Keep
  // the lightweight carried gun visible while the replacement arrives.
  hideHands();failedAt=now;
  if(me?.builds)console.log('Zombie foreground retry '+String(error).slice(0,88));
  return false;
 }
}
