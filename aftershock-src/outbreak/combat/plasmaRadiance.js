// Outbreak energyView and Last Ride Out's plasma draw. The shot, flight
// and contact clocks belong to presentation. Everything here is light.
import {Vector3,Matrix4,Quaternion,Euler,Color,smoothstep} from '../cast/joints.js';
import {glow as glows,shard as shards,ring as rings,arcA,arcB,coil,flare} from './plasmaMesh.js';
import {state} from '../../state.js';
import {placement} from '../visual/placement.js';
import {stats} from './arsenal.js';
import {openEnd} from './airshot.js';
import {scaleOf,levelFor} from './anatomy.js';
import {emerging} from '../emergence.js';
import {transparent} from '../../solid/matter.js';

const white=0xf0ffff;
const maxGlows=96,maxShards=576,maxRings=24,life=.48,surgeLife=.72,ribbonLife=.075;
const rows=new Float32Array(20*(maxGlows+maxShards+maxRings*4));
export const energyRows=new Uint8Array(rows.buffer);
const palette=new Map(),dir=new Vector3(),up=new Vector3(0,1,0);
const point=new Vector3(),size=new Vector3(),matrix=new Matrix4(),plane=new Matrix4();
const muzzle=new Vector3(),sparkAim=new Quaternion();
let sparkAt=-Infinity,sparkGun=-1;
const turn=new Euler(),rotation=new Quaternion(),camera=new Quaternion();
const spin=new Quaternion(),front=new Vector3(0,0,1);
const flat=new Quaternion().setFromEuler(new Euler(-Math.PI/2,0,0));
const reflection=new Quaternion();
const tiltA=new Quaternion().setFromEuler(new Euler(-Math.PI/3,.35,.22));
const tiltB=new Quaternion().setFromEuler(new Euler(Math.PI/3,-.42,.31));
// Last Light energy.radiance. Keep the tier hue from muzzle to impact.
export const tierColor=[0xffad58,0xbd71ff,0x47ccff,0xff5b38,0xafff37,0xffce47];
const tierAccent=[0xfff2d6,0x5cf2ff,0xa8f4ff,0xffb830,0x2affb2,0xfff6c8];
const bursts=[],tracers=[],surges=[];
let count=0,glowCount=0,shardCount=0,ringCount=0,display=null,room;
// A close volley can stack several screen-sized additive planes. Under
// contention budget their projected area, leaving rings and shards intact.
let fill=0,project=0,pixel=0,rain=0;
function viewTurn(r){
 // eye.js supplies an Euler triple at spawn and named axes in play.
 return turn.set(r.x??r[0]??0,r.y??r[1]??0,r.z??r[2]??0,'YXZ');
}
function stamp(kind,c,level){
 // The same few gun colours recur across hundreds of shards. Convert
 // each once, then apply energy in linear space as in energyView.put.
 let rgb=palette.get(c);
 if(!rgb){rgb=new Color(c);palette.set(c,rgb);}
 const a=level*level,start=count++*20;
 matrix.toArray(rows,start);
 rows[start+16]=rgb.r*a;rows[start+17]=rgb.g*a;rows[start+18]=rgb.b*a;
 rows[start+19]=kind;
}
function put(kind,x,y,z,w,h,d,c,level){
 if(!(level>.002))return;
 if(kind===glows&&project){
  const q=eye.at;
  const distance2=(x-q.x)**2+(y-q.y)**2+(z-q.z)**2;
  const area=Math.min(1,w*h*project/Math.max(.01,distance2));
  if(area>fill)return;
  fill-=area;
 }
 if(kind===glows){if(glowCount++>=maxGlows)return;}
 else if(kind===rings){if(!(w>0)||ringCount++>=maxRings)return;}
 else if(shardCount++>=maxShards)return;
 matrix.compose(point.set(x,y,z),rotation,size.set(w,h,d));
 stamp(kind,c,level);
 if(kind===rings){
  // Quarter turns in the ring plane, including tilted shockwaves.
  const m=matrix.elements;
  for(let i=1;i<4;i++){
   const a=m[0],b=m[1],c0=m[2];
   m[0]=m[4];m[1]=m[5];m[2]=m[6];m[4]=-a;m[5]=-b;m[6]=-c0;
   stamp(kind,c,level);
  }
 }
}
function weaponColor(gun,tier){
 if(tier>0&&tier<=5)return tierColor[tier];
 return gun?.light||0xff8828;
}
function weaponAccent(gun,tier){
 if(tier>0&&tier<=5)return tierAccent[tier];
 if(gun?.id===15)return 0xffc66e;
 if(gun?.id===11)return 0x62ffe0;
 if(gun?.id===12)return 0x9cf7ff;
 return white;
}
function eyeRange(x,y,z){
 const a=eye.at;
 return Math.sqrt((a.x-x)**2+(a.y-y)**2+(a.z-z)**2);
}
function arcStrip(kind,x,y,z,dx,dy,dz,kink,width,color,core,level,split){
 shardCount+=2;
 // At Jade and Solar, peel the hot return away from the coloured
 // leader between joints. Both strokes still land on the same chest.
 const u=dir.x,v=dir.y,w=dir.z,haze=width*(2.1+.42*rain);
 matrix.set(u*kink,dx,u*haze,x, v*kink,dy,v*haze,y, w*kink,dz,w*haze,z, 0,0,0,1);
 stamp(kind,color,level*(split?.83:core===white?.51:.64));
 const m=matrix.elements;
 if(split){
  m[0]*=1-split;m[1]*=1-split;m[2]*=1-split;
 }
 m[8]=u*width;m[9]=v*width;m[10]=w*width;
 stamp(kind,core,level*.93);
}
function arcOrigin(b,tgt,gap){
 const a=tgt.link;
 if(!a||!gap)return a||b;
 // A shorter chest-to-chest jump can cross back over the sight.
 // If its viewing plane passes near the head, launch from the rim
 // instead. Allow for the lateral drift and the longest fork.
 const dx=tgt.x-a.x,dy=tgt.y-a.y,dz=tgt.z-a.z;
 const ex=eye.at.x-a.x,ey=eye.at.y-a.y,ez=eye.at.z-a.z;
 const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
 const side=nx*(b.x-a.x)+ny*(b.y-a.y)+nz*(b.z-a.z);
 return side*side>(gap+.65)**2*(nx*nx+ny*ny+nz*nz)?a:b;
}
function paintArc(origin,tgt,b,level,seed,t,gap){
 if(!(level>.02)||shardCount+2>maxShards)return;
 let {x,y,z}=origin;
 const {color,accent,tier}=b;
 let dx=tgt.x-x,dy=tgt.y-y,dz=tgt.z-z;
 const ex=eye.at.x-x,ey=eye.at.y-y,ez=eye.at.z-z;
 const sx=dy*ez-dz*ey,sy=dz*ex-dx*ez,sz=dx*ey-dy*ex;
 const side2=sx*sx+sy*sy+sz*sz,range2=ex*ex+ey*ey+ez*ez;
 let spotLimit=tier?.23+.029*tier:.65;
 if(gap&&side2<=1e-8)return;
 if(side2>1e-8){
  const inv=1/Math.sqrt(side2),range=Math.sqrt(range2);
  dir.set(sx*inv,sy*inv,sz*inv);
  // Foreshortened strikes stay on their targets. A bolt seen end-on
  // resolves to the receiving glint instead of a sideways scribble.
  let span=1/(inv*Math.max(.01,range));
  if(gap){
   // Intersect the jump with the projected head rim. When the next
   // chest is directly behind the head, suppress its glint as well.
   const extent=span+gap*(dx*ex+dy*ey+dz*ez)/range2;
   const cut=gap/extent;
   if(!(cut>0&&cut<.92))return;
   spotLimit=Math.min(spotLimit,(extent-gap)*1.4);
   x+=dx*cut;y+=dy*cut;z+=dz*cut;
   dx*=1-cut;dy*=1-cut;dz*=1-cut;span*=1-cut;
  }
  const width=Math.min(.023,range*(tier?.004:.006),Math.max(tier?.006+.00085*tier:.009,range*pixel*.65));
  // Step individual discharges on the hit clock. A reduced flash holds
  // one silhouette for its whole decay, with no oscillation.
  const beat=mild<1?0:Math.floor((tier?12+2*tier:18)*t+(seed&7)*.09375);
  const bits=Math.imul(seed+beat*71,0x9e3779b1)>>>0;
  const kind=bits&0x10000?arcA:arcB;
  const bend=Math.min(.225,span*(tier?.052+.009*tier:.081))*(bits&0x40000?-1:1)*(.76+(bits>>>24)/640);
  const split=tier>=4?(tier-3)*.21:0,core=tier?accent:white;
  if(compactMode||tier===1||span<1.38||shardCount+4>maxShards){
   arcStrip(kind,x,y,z,dx,dy,dz,bend,width,color,core,level,split);
  }else{
   const f=.41+(bits&255)*.0007,drift=bend*((bits>>>8&255)/128-1);
   const u=dx*f+dir.x*drift,v=dy*f+dir.y*drift,w=dz*f+dir.z*drift;
   arcStrip(kind,x,y,z,u,v,w,bend*.67,width,color,core,level,split);
   arcStrip(kind===arcA?arcB:arcA,x+u,y+v,z+w,dx-u,dy-v,dz-w,
    bend*(bits&0x20000?-.81:.62),width*.86,color,white,level*.95,split);
  }
 }
 rotation.copy(camera);
 const spot=Math.min(spotLimit,eyeRange(tgt.x,tgt.y,tgt.z)*(tier?.054:.16));
 put(glows,tgt.x,tgt.y,tgt.z,spot,tier?spot*.72:spot,1,accent,level*(tier?.85:.95));
}

// Age and identify only confirmed room cues. A client lead can draw a
// moving bolt, but cannot paint a wall, invent a kill or restart a blast.
let nav,eye,recent,previous,mild=1,probes=0,heads=0,compactMode=false;
function floorAt(x,y,z,blast){
 if(!probes||!nav?.trace)return null;
 probes--;
 const hit=nav.trace(x,y+.012,z,0,-1,0,8);
 if(blast)blast.sampled=!hit?.dynamic;
 return hit?.ny>.5&&Number.isFinite(hit.y)?hit.y:null;
}
// A pool on wet paving breaks into a narrower reflection towards the
// viewer. Use the existing floor probe and quad, with less overdraw.
function spill(x,y,z,spread,color,level){
 rotation.copy(reflection);
 put(glows,x,y,z,spread*(1-.57*rain),spread,1,color,level);
}
function collectArcs(q,x,y,z,excludeId,maxDist,limit){
 const list=[];
 if(!q?.enemies?.length||limit<=0)return list;
 const maxD2=maxDist*maxDist;
 for(let i=0;i<q.enemies.length;i++){
  const a=q.enemies[i];
  if(!a||a.id===excludeId||!(a.hp>0)||a.dead)continue;
  const flat2=(a.x-x)**2+(a.z-z)**2;
  if(flat2>maxD2)continue;
  const ey=levelFor(a,a.low?.58:1.12,q.time);
  const d2=flat2+(ey-y)**2;
  if(!(d2>=.04&&d2<=maxD2))continue;
  // Only the nearest one to three chests can receive this effect.
  // Reuse the last slot instead of allocating and sorting the horde.
  let j=list.length;
  if(j===limit&&d2>=list[j-1].d2)continue;
  const slot=j===limit?list[--j]:{};
  while(j>0&&d2<list[j-1].d2){list[j]=list[j-1];j--;}
  slot.x=a.x;slot.y=ey;slot.z=a.z;slot.d2=d2;list[j]=slot;
 }
 return list;
}
export function plasmaImpact(e,q,start,fresh=false){
 if(e.predicted||!(e.seq>0)||!Number.isFinite(e.x+e.y+e.z))return;
 const tier=Math.max(0,Math.min(5,e.tier|0));
 const gun=stats(e.weapon,tier);
 if(!gun)return;
 const isComet=gun.energy==='comet';
 const isBlade=gun.energy==='blade';
 let mode='';
 if(e.kind===114&&isComet)mode='wave';
 else if(e.kind===104&&isComet)mode='cometKill';
 else if(isBlade&&e.kind>=102&&e.kind<=105)mode=e.kind>=104?'bladeKill':'bladeHit';
 else if(tier>0&&(e.kind===104||e.kind===105))mode='vesperKill';
 else if(tier>0&&e.kind===103)mode='vesperHead';
 else if(tier>=3&&e.kind===102)mode='vesperHit';
 else if(tier>0&&e.kind===106)mode='vesperWall';
 else return;
 const maxAge=mode==='wave'||mode==='cometKill'||mode==='vesperKill'||mode==='bladeKill'?life:.28;
 const age=q.time-e.at;
 if(!(age>=-.002&&age<maxAge))return;
 const prior=bursts.find(b=>b.seq===e.seq&&b.at===e.at&&b.mode===mode);
 if(prior)return prior;
 const wave=mode==='wave';
 let y=e.y,radius=isComet?gun.radius:(1.15+.28*tier);
 if(mode==='cometKill'){
  if(!(e.victim>0))return;
  // tideLiving removes victims before the next local or packed snapshot.
  // Retain the previous two array references only for scale and posture.
  // The confirmed kill itself carries the point, including on a late join.
  const match=a=>a.id===e.victim;
  const current=q.enemies?.find(match);
  if(current?.hp>0)return;
  const a=current||recent?.find(match)||previous?.find(match);
  radius=a?scaleOf(a):1;
  // The receipt is a point on the original pose. Shift only its height
  // from the cover probe to the source pulse torso. Never follow a body
  // after it starts falling, or use its later position for an old shot.
  if(a&&!emerging(a)){
   const low=a.crawl||a.kind===3||a.kind===5||a.low;
   const h=levelFor(a,1.13,e.at)-a.y;
   if(Number.isFinite(h))y+=.13+(low?.56:1)*radius-h;
  }
 }
 const arcLimit=wave?Math.min(3,1+Math.ceil(tier*.5)):
  mode==='cometKill'||mode==='bladeKill'?2:
  mode==='vesperKill'&&(tier>=2||e.kind===105)?Math.min(3,tier):0;
 const arcs=arcLimit?collectArcs(q,e.x,y,e.z,e.victim,wave?radius*1.45:4.5,arcLimit):null;
 // A blast radiates from its centre. On a kill, let the current jump
 // from the last chest when that is the shorter path. These are frozen
 // visual anchors only, never a second query for damage or hit credit.
 if(!wave&&arcs)for(let k=1;k<arcs.length;k++){
  const a=arcs[k-1],b=arcs[k];
  const d2=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
  if(d2>=.04&&d2<b.d2)b.link=a;
 }
 // Only the latest, unpreviewed local hitscan shares the hand's draw
 // clock. Age and deduplicate against the writer before aligning it.
 const immediate=fresh&&start&&!start.predicted&&!start.stowed&&!gun.energy;
 const b={x:e.x,y,z:e.z,seq:e.seq,at:e.at,born:time.now-(immediate?0:Math.max(0,age)),
  life:maxAge,mode,tier,vesper:mode.startsWith('vesper'),head:e.kind===105||e.kind===103,
  color:weaponColor(gun,tier),accent:weaponAccent(gun,tier),radius,wave,floor:null,arcs,
  range:wave&&start&&e.weapon===15&&tier&&e.mat?Math.hypot(e.x-start.x,e.z-start.z):Infinity};
 if(mode==='vesperWall'){
  b.glass=transparent(e.mat);
  // A 106 carries material but no surface normal. Scatter back along
  // the paired ray without tracing the wall again after its edit.
  if(start){
   dir.set(start.x-e.x,start.y-y,start.z-e.z);
   const d2=dir.lengthSq();
   if(d2>1e-8&&Number.isFinite(d2))b.axis=new Quaternion().setFromUnitVectors(front,dir.normalize());
  }
 }
 if(bursts.length>=28)bursts.shift();
 bursts.push(b);
 return b;
}
export function plasmaTracer(from,to,tier,weapon,age=0){
 if(!(tier>0)||!from||!to||from.predicted||from.stowed||to.predicted)return;
 // A Rivet side pellet can follow a clean miss down the bore. Its
 // impact has its own light. Don't put a glint in the empty sky.
 if(weapon===16&&openEnd(from))return;
 const maxLife=.11+tier*.014;
 if(!(age>=0&&age<maxLife))return;
 const d2=(to.x-from.x)**2+(to.y-from.y)**2+(to.z-from.z)**2;
 if(!(d2>1.05**2&&d2<110**2))return;
 const gun=stats(weapon,tier);
 if(!gun||gun.energy)return;
 if(tracers.length>=16)tracers.shift();
 const tr={seq:from.seq,owner:from.owner,at:from.at,tier,life:maxLife,born:time.now-age,
  actor:to.kind>=102&&to.kind<=105||weapon===16,
  color:weaponColor(gun,tier),accent:weaponAccent(gun,tier),len:0};
 // A 101 is an eye ray. Wait for shotLines to accept, clip and pose it
 // (possibly on the next draw). A bare segment is already in world space.
 if(from.kind!==101)placeTracer(tr,from.x,from.y,from.z,to.x,to.y,to.z);
 tracers.push(tr);
}
function placeTracer(tr,x,y,z,u,v,w){
 const dx=u-x,dy=v-y,dz=w-z,len=Math.sqrt(dx*dx+dy*dy+dz*dz);
 if(!(len>.04&&len<110))return;
 // A deferred report can wait for nextLine. Once placed, the light
 // lives only as long as the actual streak in trails.js.
 tr.x=x;tr.y=y;tr.z=z;tr.len=len;tr.life=ribbonLife;
 tr.dx=dx/len;tr.dy=dy/len;tr.dz=dz/len;
}
export function alignTracer(e,beam,r){
 // A fresh local shot can shed sparks at the sighted muzzle even on
 // an open miss. Freeze its pose before the camera takes the recoil.
 if(beam.own&&e.tier>=3&&beam.at===time.now&&r){
  muzzle.copy(beam);
  sparkAim.setFromEuler(viewTurn(r));
  sparkAt=beam.at;sparkGun=e.weapon;
 }
 if(!e.seq)return;
 for(let i=tracers.length-1;i>=0;i--){
  const tr=tracers[i];
  if(tr.len||tr.seq!==e.seq||tr.owner!==e.owner||tr.at!==e.at)continue;
  tr.born=beam.at;tr.peer=!beam.own;
  placeTracer(tr,beam.x,beam.y,beam.z,beam.u,beam.v,beam.w);
  break;
 }
}
export function vesperSurge(x,y,z,tier){
 if(!(tier>0&&tier<=5)||!Number.isFinite(x+y+z))return;
 if(surges.length>=4)surges.shift();
 surges.push({x,y,z,tier,born:time.now,color:tierColor[tier],accent:tierAccent[tier]});
}
function paintShot(shot){
 const {x,z,yaw,gun,age}=shot;
 const tier=Math.max(0,Math.min(5,gun?.tier|0));
 const isComet=gun?.energy==='comet',isBlade=gun?.energy==='blade',isRocket=gun?.id===2;
 const span=isComet?.145:isRocket?.21:isBlade?.16:.095+tier*.011;
 const strength=1-smoothstep(age,.012,span);
 if(!(age>=0&&strength>0))return;
 const color=weaponColor(gun,tier),accent=weaponAccent(gun,tier);
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 const dist=isBlade?1.65:1.38;
 const X=x-sin*dist,Z=z-cos*dist;
 const floor=floorAt(X,eye.at.y,Z);
 const scale=isComet?6.2+tier*.45:isRocket?7.2+tier*.5:isBlade?4.6+tier*.35:3.4+tier*.68;
 const power=(isComet?1.08+tier*.06:isRocket?1.15+tier*.07:isBlade?.82+tier*.06:.58+tier*.11)*strength*mild;
 if(floor!==null){
  spill(X,floor+.077,Z,scale,color,power);
  if(tier>=3||isComet||isRocket){
   spill(X,floor+.082,Z,scale*.42,accent,power*.82);
  }
 }
 // Keep the spray in the camera's pitched and rolled firing plane.
 // Each spark leaves on a fixed heading and falls away from the sight.
 if(!compactMode&&(tier>=3||isComet)&&age<.055&&mild===1){
  const sparks=tier>=5?5:3,fade=1-age/.055;
  // presentation leads the muzzle flash clock by 5 ms. Projectiles
  // with no hitscan ribbon still get one fixed launch pose.
  if(sparkGun!==gun.id||Math.abs(time.now-age-sparkAt)>.006){
   sparkAt=time.now-age;sparkGun=gun.id;
   sparkAim.copy(camera);
   muzzle.set(.105,-.115,isComet?-.42:-.74).applyQuaternion(camera).add(eye.at);
  }
  for(let i=0;i<sparks;i++){
   const ang=i*2.4+tier*.59,spread=.14+.04*tier;
   dir.set(Math.cos(ang)*spread,Math.sin(ang)*spread*.72,-1).normalize().applyQuaternion(sparkAim);
   rotation.setFromUnitVectors(up,dir);
   const fly=.15+age*11*(.7+.2*i),width=.003+.002*fade;
   put(shards,muzzle.x+dir.x*fly,muzzle.y+dir.y*fly-4.905*age*age,muzzle.z+dir.z*fly,
    width,(.067+.01*tier)*fade,width,i&1?accent:color,1.35*fade);
  }
 }
}
function paintAura(shot){
 const {x,z,yaw,gun}=shot;
 const tier=Math.max(0,Math.min(5,gun?.tier|0));
 if(!(tier>0||gun?.energy==='comet'||gun?.energy==='blade'))return;
 const X=x-Math.sin(yaw)*.72,Z=z-Math.cos(yaw)*.72;
 const floor=floorAt(X,eye.at.y,Z);
 if(floor===null)return;
 const pulse=.86+.14*Math.sin(time.now*(3.2+tier*.65));
 const color=weaponColor(gun,tier);
 const radius=2.15+tier*.38+(gun?.energy==='comet'?.45:0);
 const power=(.34+tier*.065+(gun?.energy==='comet'?.08:0))*pulse*mild;
 spill(X,floor+.06,Z,radius,color,power);
}
export function plasmaBolt(b,age,weapon,level){
 if(!eye||!heads||!(age>=.012&&level>0))return false;
 heads--;
 const {x,y,z,dx,dy,dz}=b;
 const tier=Math.max(0,Math.min(5,b.tier|0));
 const gun=stats(weapon,tier);
 const color=weaponColor(gun,tier),accent=weaponAccent(gun,tier);
 // Outbreak energyView's launch delay, .71 m lance and paired
 // 1.66/.45 m lamps. Bound their angular size as the tip clears the sight.
 const ex=eye.at.x-x,ey=eye.at.y-y,ez=eye.at.z-z;
 const range=Math.sqrt(ex*ex+ey*ey+ez*ez);
 if(!(range>.05))return false;
 const phase=(b.seed&255)*.247;
 const pulse=mild<1?1:.96+.04*Math.sin(age*42+phase);
 const scale=1+tier*.093;
 const halo=Math.min(1.66*scale,range*.32)*pulse;
 const core=Math.min(.45*scale,range*.073);
 rotation.copy(camera);
 put(glows,x,y,z,halo,halo,1,color,(1.7+tier*.052)*level);
 put(glows,x,y,z,core,core,1,white,(1.5+tier*.056)*level);
 if(!compactMode&&tier>=3){
  put(flare,x,y,z,core*(.86+.26*rain),core*.52,1,accent,1.14*level);
 }
 rotation.setFromUnitVectors(up,dir.set(dx,dy,dz));
 const len=Math.min(.71+tier*.062,age*14,range*.32);
 const width=Math.min(.077*scale,range*.021);
 const cx=x-dx*len,cy=y-dy*len,cz=z-dz*len;
 put(shards,cx,cy,cz,width,len,width,color,(1.4+tier*.046)*level);
 const inner=len*.71;
 put(shards,x-dx*inner,y-dy*inner,z-dz*inner,width*.39,inner,width*.39,white,1.46*level);
 // Let the spiral open in profile and tighten down the sightline.
 // Flip both radial axes to preserve the opposite strand's winding.
 const axial=(ex*dx+ey*dy+ez*dz)/range;
 if(!compactMode){
  const r=width*(1.94+tier*.087)*(1+.46*(1-axial*axial));
  rotation.multiply(spin.setFromAxisAngle(up,age*21+phase));
  put(coil,cx,cy,cz,r,len,r,accent,1.16*level);
  put(coil,cx,cy,cz,-r,len,-r,color,1.36*level);
 }
 if(tier>=3){
  // An oblique collar follows the flight axis and opens towards the
  // viewer, so a peer sees an ellipse and the shooter sees the aperture.
  const side=axial>=0?1.65:-1.65;
  dir.set(ex/range+dx*side,ey/range+dy*side,ez/range+dz*side).normalize();
  rotation.setFromUnitVectors(front,dir);
  const back=len*.42,r=width*2.5*pulse;
  put(rings,x-dx*back,y-dy*back,z-dz*back,r,r,r,accent,.67*level);
 }
 const floor=floorAt(x,y,z);
 if(floor!==null){
  const power=level*(.93+tier*.07)/(1+.27*(y-floor)**2);
  spill(x,floor+.07,z,3.6+tier*.38,color,power);
 }
 return true;
}
function paintRocket(b){
 const {x,y,z,dx,dy,dz}=b;
 const tier=Math.max(0,Math.min(5,b.tier|0));
 const color=tier>0?tierColor[tier]:0xff8828;
 const accent=tier>0?tierAccent[tier]:0xffe4a0;
 const tScale=1+tier*.13;
 rotation.copy(camera);
 put(glows,x-dx*.18,y-dy*.18,z-dz*.18,1.35*tScale,1.35*tScale,1,color,(1.25+tier*.12)*mild);
 put(glows,x-dx*.1,y-dy*.1,z-dz*.1,.42*tScale,.42*tScale,1,accent,(1.35+tier*.08)*mild);
 if(tier>0){
  dir.set(dx,dy,dz);
  rotation.setFromUnitVectors(up,dir);
  put(shards,x-dx*.55,y-dy*.55,z-dz*.55,.048*tScale,.48+tier*.07,.048*tScale,color,(1.38+tier*.08)*mild);
  if(tier>=2){
   rotation.copy(camera);
   put(rings,x-dx*.28,y-dy*.28,z-dz*.28,.2+.03*tier,.2+.03*tier,.2+.03*tier,accent,.48*mild);
  }
 }
 const floor=floorAt(x,y,z);
 if(floor!==null){
  rotation.copy(flat);
  const spread=3.8+tier*.45;
  put(glows,x,floor+.07,z,spread,spread,1,color,mild*(.85+tier*.11)/(1+.22*(y-floor)**2));
 }
}
function paintTracer(tr,t){
 // Fade with the 75 ms ribbon. Never park a second lamp on the
 // contact after the travelling pulse arrives.
 if(!tr.len||tr.peer&&tr.actor)return;
 const {x,y,z,dx,dy,dz,len,tier,color,accent}=tr;
 const u=t/ribbonLife,fade=1-u*u;
 if(!(fade>0))return;
 const a=x-eye.at.x,b=y-eye.at.y,c=z-eye.at.z;
 if(!tr.peer&&!tr.near){
  // Freeze the launch depths so strafing can't rewind the pulse.
  tr.near=Math.max(.01,Math.sqrt(a*a+b*b+c*c));
  tr.far=Math.max(.01,Math.sqrt((a+dx*len)**2+(b+dy*len)**2+(c+dz*len)**2));
 }
 const f=.36+.64*u*(1.5-.5*u);
 const reach=tr.peer?len:len*(f*tr.near/(tr.far*(1-f)+f*tr.near));
 const hx=x+dx*reach,hy=y+dy*reach,hz=z+dz*reach;
 const range=eyeRange(hx,hy,hz);
 let clearance=Infinity;
 if(tr.actor){
  // Project the real muzzle offset perpendicular to the current sight
  // ray. As the target fills the sight, close the helix from the tip
  // back. The original thin shot line still reads even in perfect ADS.
  const side=Math.sqrt((b*dz-c*dy)**2+(c*dx-a*dz)**2+(a*dy-b*dx)**2);
  clearance=(side*(len-reach)-.21*range)/tr.far;
  if(!(clearance>0))return;
 }
 const power=(1.15+tier*.11)*fade*mild;
 const half=tr.peer?0:Math.min(reach*.44,.48+tier*.132,range*.28)*fade;
 if(half>.02){
  rotation.setFromUnitVectors(up,dir.set(dx,dy,dz));
  const thick=Math.min(.014+.0032*tier,range*.0028,clearance*.36);
  const mx=hx-dx*half,my=hy-dy*half,mz=hz-dz*half;
  put(shards,mx,my,mz,thick,half,thick,color,power);
  if(tier===2){
   put(shards,mx,my,mz,thick*.46,half,thick*.46,accent,power);
  }else if(tier>=3){
   // Cinder winds a single filament. Jade and Solar braid a second
   // one in place of the white bloom, retaining the four-pose budget.
   const r=Math.min(.047+tier*.015,range*(.005+tier*.002),clearance*.75);
   const phase=(tr.seq&7)*.7854+(mild<1||me?.reduceMotion?0:t*(24+7*tier));
   rotation.multiply(spin.setFromAxisAngle(up,phase));
   put(coil,mx,my,mz,r,half,r,accent,power);
   if(tier>=4)put(coil,mx,my,mz,-r,half,-r,color,power*1.08);
  }
 }
 rotation.copy(camera);
 const halo=Math.min(.42+.082*tier,range*.054,clearance*1.35);
 if(tier===5&&mild===1&&!compactMode){
  put(flare,hx,hy,hz,halo*.48,halo*.55,1,accent,power);
 }else{
  put(glows,hx,hy,hz,halo,halo*.75,1,color,power*.86);
 }
 if(t<.055){
  const floor=floorAt(hx,hy,hz);
  if(floor!==null){
   const spread=Math.min(2.6+tier*.36,range*.45);
   spill(hx,floor+.065,hz,spread,color,power*.72/(1+.28*(hy-floor)**2));
  }
 }
}
// Radial splinters and branching fissures replace the old spherical
// spray. Build one basis per hit, then rotate two scalars per spoke.
function paintVesper(b,t,fade,range,gap){
 const {tier,color,accent,mode,head,glass}=b;
 const wall=mode==='vesperWall',kill=mode==='vesperKill',body=mode==='vesperHit';
 const travel=1-fade*fade,heat=fade*mild;
 if(heat<.02||range<.05)return;
 const reach=Math.min(range*.22,kill?.75+.16*tier:body?.34:.38+.095*tier);
 const root=head?gap:wall?.065+.018*tier:.055;
 const n=body?5:compactMode?(kill?9:6):
  kill?8+2*tier:tier===5?12:6+tier;
 const angle=(b.seq&255)*2.4;
 // A wrapped event ring may have lost the muzzle. Freeze that first
 // view too, so turning away never swivels old debris on the wall.
 if(wall&&!b.axis)b.axis=camera.clone();
 rotation.copy(b.axis||camera).multiply(spin.setFromAxisAngle(front,angle));
 const m=plane.makeRotationFromQuaternion(rotation).elements;
 const lift=wall?Math.min(.018,range*.012):0;
 const x=b.x+m[8]*lift,y=b.y+m[9]*lift,z=b.z+m[10]*lift;
 if(kill||head&&tier>=2||wall&&tier>=3){
  const r=root+.035+reach*(1-fade**3);
  put(rings,x,y,z,r,r,r,color,(.64+.064*tier)*heat*fade);
  if(kill&&(head||tier>=4)){
   const echo=root+.016+reach*.64*travel;
   put(rings,x,y,z,echo,echo,echo,accent,.67*heat*fade);
  }
 }
 // A head contact stays hollow, even on its first frame. At a wall,
 // let the centre die before the debris clears the opening.
 if(!head){
  rotation.copy(camera);
  const halo=Math.min(range*.088,wall?.48+tier*.078:kill?.65:.35);
  put(glows,x,y,z,halo,halo*.74,1,color,(.92+.072*tier)*heat*fade*fade);
  if(wall&&tier>=2&&t<.06&&mild===1&&!compactMode){
   const w=halo*.48*(1-t/.06);
   put(flare,x,y,z,w,w*.62,1,accent,1.12*fade);
  }
 }
 const width=Math.min(range*.0028,.013+.002*tier)*fade,power=(1.14+.092*tier)*heat;
 const step=2*Math.PI/n,cs=Math.cos(step),sn=Math.sin(step);
 let u=1,v=0;
 for(let j=0;j<n&&shardCount<maxShards;j++){
  // Local Y travels away from the rim, X bends along the tangent.
  const dx=m[0]*u+m[4]*v,dy=m[1]*u+m[5]*v,dz=m[2]*u+m[6]*v;
  const sx=m[0]*v-m[4]*u,sy=m[1]*v-m[5]*u,sz=m[2]*v-m[6]*u;
  const next=u*cs-v*sn;v=u*sn+v*cs;u=next;
  const stride=((j*5+b.seq)&7)/7;
  const fork=!body&&tier>=3&&j%(tier===3?3:2)===0;
  const ray=tier===5&&j%3===0;
  const length=reach*(ray?.52:fork?.35:glass?.27:.14+.11*stride)*fade;
  const dist=root+reach*travel*(.39+.45*stride)+(fork?0:length*.5);
  const kick=wall?travel*reach*(.06+.27*stride):0;
  const px=x+dx*dist+m[8]*kick,py=y+dy*dist+m[9]*kick,pz=z+dz*dist+m[10]*kick;
  shardCount++;
  if(fork){
   const kink=length*(tier===4?.21:.14)*(j&2?-1:1),w=width*.63;
   matrix.set(sx*kink,dx*length,sx*w,px,sy*kink,dy*length,sy*w,py,
    sz*kink,dz*length,sz*w,pz,0,0,0,1);
   stamp(j&2?arcA:arcB,ray?accent:color,power);
  }else{
   const w=glass?width*.58:width,h=length*.5;
   matrix.set(sx*w,dx*h,m[8]*w,px,sy*w,dy*h,m[9]*w,py,
    sz*w,dz*h,m[10]*w,pz,0,0,0,1);
   stamp(shards,ray?white:j%3===1?accent:color,power);
  }
 }
}
function paintBurst(b,t,mild){
 const {x,y,z,wave,color,accent,mode,tier,vesper}=b,fade=1-t/b.life;
 if(!(fade>0))return;
 if(wave&&(!b.sampled||b.revision!==nav?.grid?.revision)){
  b.sampled=false;b.revision=nav?.grid?.revision;
  b.floor=floorAt(x,y,z,b);
  // When a matched Sunspot hits the floor within three metres, use
  // the same short-range falloff as the writer's recoverBlast.
  if(!b.sized&&b.range<3&&b.floor!==null&&Math.abs(b.floor-y)<.09){
   b.radius=2.65+(b.radius-2.65)*b.range/3;
  }
  b.sized=b.floor!==null;
 }
 // Clamp the bloom only. The crest must still expand to the confirmed
 // radius even if the camera is inside it on a point-blank detonation.
 const radius=b.radius,range=eyeRange(x,y,z);
 const kill=mode==='cometKill'||mode==='bladeKill';
 const gap=vesper&&b.head?Math.max(.24,Math.min(.4,range*pixel*6)):0;
 rotation.copy(camera);
 if(vesper){
  paintVesper(b,t,fade,range,gap);
 }else if(wave){
  const r=radius*(1-fade**3);
  put(rings,x,y,z,r,r,r,color,(.72+tier*.04)*fade**2*mild);
  // Secondary angled plasma shockwave ring for Vesper-upgraded Wonder Weapons
  if(tier>=1||!compactMode){
   const r2=radius*(.82+.04*tier)*(1-fade**2.2);
   rotation.copy(tier&1?tiltA:tiltB);
   put(rings,x,y,z,r2,r2,r2,accent,.56*fade**2*mild);
   rotation.copy(camera);
  }
  // Keep the contact visible through the white centre and the floor pool.
  if(t<.095){
   const flash=1-t/.095,core=Math.min(radius*.54,range*.17);
   put(glows,x,y,z,core,core,1,white,1.85*flash*flash*mild);
  }
  const halo=Math.min(radius*2,range*.67);
  put(glows,x,y,z,halo,halo,1,color,(1.67+tier*.058)*fade**4*mild);
  if(b.floor!==null){
   spill(x,b.floor+.065,z,Math.min(radius*3,range*1.45),color,fade*(1.4+tier*.064)*mild);
  }
 }else if(kill){
  const r=(.55+radius*.72)*(1-fade**3);
  put(rings,x,y,z,r,r,r,color,(.52+tier*.05)*fade**2*mild);
  if(b.head||tier>=4){
   rotation.copy(tiltA);
   put(rings,x,y,z,r*.78,r*.78,r*.78,accent,.48*fade**2*mild);
   rotation.copy(camera);
  }
  if(t<.08){
   const flash=1-t/.08,core=Math.min(.69+tier*.092,range*.125);
   put(glows,x,y,z,core,core,1,white,1.55*flash*mild);
  }
  const halo=Math.min(1.55+tier*.28,range*.42);
  put(glows,x,y,z,halo,halo,1,color,(1.18+tier*.1)*fade**2*mild);
 }else{
  const scale=Math.min(range*.26,.62+tier*.08);
  put(glows,x,y,z,scale,scale,1,color,(.95+tier*.09)*fade**2*mild);
  if(t<.065)put(glows,x,y,z,scale*.45,scale*.45,1,white,1.25*(1-t/.065)*mild);
 }
 // Short forks to neighbouring targets use the confirmed strike clock.
 if(b.arcs?.length&&t<.26){
  for(let k=0;k<b.arcs.length;k++){
   const delay=wave||mild<1?0:k*(vesper?.028:.016);
   if(t<delay)break;
   const tgt=b.arcs[k],origin=arcOrigin(b,tgt,gap);
   const level=(1.18+tier*.09)*mild*(.26-t)/(.26-delay);
   paintArc(origin,tgt,b,level,b.seq+k*37,t-delay,origin===b?gap:0);
  }
 }
 if(vesper)return;
 const n=wave?(compactMode?16:24):mode==='cometKill'?22:kill?(compactMode?10:14+tier*2):6;
 const spread=wave?radius:kill?radius*.85:.62+tier*.08;
 const sz=Math.min(range*.0045,wave?.023:mode==='cometKill'?.036:.024+.003*tier)*fade;
 const stretch=wave?7:mode==='bladeKill'?3.6:2.4;
 // Trade one spark for a short diffraction spike on the initial strike.
 // It shares the shard budget and dies before the ring passes it.
 const spike=!compactMode&&mild===1&&(wave||b.head);
 if(spike&&t<.08){
  rotation.copy(camera);
  const w=Math.min(range*.145,spread*.56)*(1-t/.08);
  put(flare,x,y,z,w,w*.48,1,accent,1.22*fade);
 }
 for(let j=spike?1:0;j<n;j++){
  const a=j*2.4+b.at*27,h=2*(j+.5)/n-1,r=Math.sqrt(1-h*h);
  dir.set(Math.sin(a)*r,h,Math.cos(a)*r);
  rotation.setFromUnitVectors(up,dir);
  const d=spread*(.08+(.69+.19*Math.sin(j*17))*(1-fade*fade));
  const rise=wave?-2*t*t:mode==='cometKill'?.7*h+.61*t:.71*t-3.1*t*t;
  put(shards,x+d*dir.x,y+d*h+rise,z+d*dir.z,
   sz,sz*stretch*(.68+.085*((j*5+b.seq)&7)),sz,j%4===0?white:j%3===0?accent:color,(1.35+tier*.07)*fade*mild);
 }
}
function paintSurge(sg,t){
 const u=t/surgeLife,fade=1-u;
 if(!(fade>0))return;
 const {x,y,z,tier,color,accent}=sg;
 const r=.45+u*(2.4+tier*.35);
 rotation.copy(flat);
 put(rings,x,y-.65+u*1.45,z,r,r,r,color,(.88+tier*.06)*fade*mild);
 rotation.copy(tiltA);
 put(rings,x,y-.2+u*.95,z,r*.78,r*.78,r*.78,accent,.72*fade*mild);
 rotation.copy(flat);
 put(glows,x,y-.85,z,3.8+tier*.55,3.8+tier*.55,1,color,(1.15+tier*.1)*fade*mild);
 const n=compactMode?10:18;
 for(let j=0;j<n;j++){
  const ang=j*(6.28318/n)+u*5.4;
  const rad=.35+u*(1.25+.2*tier);
  const px=x+Math.cos(ang)*rad,py=y-.8+u*(1.9+.35*Math.sin(j*3.1)),pz=z+Math.sin(ang)*rad;
  dir.set(-Math.sin(ang)*.35,.92,Math.cos(ang)*.35);
  rotation.setFromUnitVectors(up,dir);
  const sz=(.026+.004*tier)*fade;
  put(shards,px,py,pz,sz,sz*5.2,sz,j&1?accent:color,1.45*fade*mild);
 }
}
export function clearPlasma(){
 if(placement(display))destroy(display);
 display=null;room=eye=nav=recent=previous=undefined;
 sparkAt=-Infinity;
 count=glowCount=shardCount=ringCount=0;
 bursts.length=tracers.length=surges.length=0;
}
// Use the same visible launch and the same swept flight tip as phaseJet.
// Keep a fixed cost under simultaneous volleys. Additional shots still
// use the existing compact beam and material response.
export function beginPlasma(view,terrain,shot,flying,roster){
 const now=time.now;
 for(let i=bursts.length-1;i>=0;i--)if(now<bursts[i].born||now-bursts[i].born>=bursts[i].life)bursts.splice(i,1);
 for(let i=tracers.length-1;i>=0;i--)if(now<tracers[i].born||now-tracers[i].born>=tracers[i].life)tracers.splice(i,1);
 for(let i=surges.length-1;i>=0;i--)if(now<surges[i].born||now-surges[i].born>=surgeLife)surges.splice(i,1);
 eye=null;nav=null;
 count=glowCount=shardCount=ringCount=0;
 if(!view?.at||!view.rotation||!(view.camera>0)){
  sparkAt=-Infinity;
  bursts.length=tracers.length=surges.length=0;recent=previous=undefined;
  return;
 }
 if(room!==undefined&&room!==view.at.space){
  sparkAt=-Infinity;
  bursts.length=tracers.length=surges.length=0;recent=previous=undefined;
 }
 room=view.at.space;
 if(roster!==recent){previous=recent;recent=roster;}
 const hasRockets=shot?.rockets?.length>0;
 if(!shot&&!flying&&!bursts.length&&!tracers.length&&!surges.length&&!hasRockets)return;
 eye=view;nav=terrain;
 compactMode=(typeof detail==='number'&&detail<.95)||(typeof pointer!=='undefined'&&pointer.touch);
 mild=me?.reduceFlashing?.28:1;
 probes=compactMode?5:10;heads=compactMode?8:16;
 fill=compactMode?2.5:4.5;
 const screen=typeof canvas!=='undefined'&&canvas.width>0&&canvas.height>0;
 const aspect=screen?canvas.width/canvas.height:16/9;
 const field=2*Math.tan(view.camera*.5);
 pixel=field/(screen?canvas.height:720);
 project=flying+bursts.length+tracers.length>4?1/(field*field*aspect):0;
 const r=viewTurn(eye.rotation);
 camera.setFromEuler(r);
 rain=(state.rainRate||0)*(state.exposed??1);
 if(rain>0)reflection.setFromEuler(turn.set(-Math.PI/2,r.y,0,'YXZ'));
 else reflection.copy(flat);
 if(shot&&mild===1){
  if(shot.age!==undefined)paintShot(shot);
  if(shot.aura)paintAura(shot);
 }
 if(hasRockets){
  const maxR=compactMode?4:8;
  for(let i=0;i<shot.rockets.length&&i<maxR;i++)paintRocket(shot.rockets[i]);
 }
 for(let i=tracers.length-1;i>=0;i--)paintTracer(tracers[i],now-tracers[i].born);
 for(let i=surges.length-1;i>=0;i--)paintSurge(surges[i],now-surges[i].born);
 let wave=compactMode?3:6,dust=compactMode?5:10;
 for(let i=bursts.length-1;i>=0;i--){
  const b=bursts[i];
  if(b.wave?wave--<=0:dust--<=0)continue;
  b.lit=now;
  paintBurst(b,now-b.born,mild);
 }
}
export function endPlasma(){
 if(display&&!placement(display))display=null;
 if(!count&&!display)return;
 if(!display)display=spawn({at:[room,0,0,0],plasmaRadiance:{copies:0},size:[760,340,800]});
 if(count){
  if(display.at.space!==room)display.at.space=room;
  gpu.writeBuffer(energyRows,0,count*80);
 }
 if(display.plasmaRadiance.copies!==count)display.plasmaRadiance.copies=count;
}
