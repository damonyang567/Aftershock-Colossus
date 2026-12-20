import {finishPitch} from './impact.js';
import {muzzleFlash} from './lensPulse.js';
import {muzzleOffset} from './rig.js';
import {placement} from '../visual/placement.js';
import {stats} from '../combat/arsenal.js';
import {voiceFor} from '../combat/soundClips.js';
// Outbreak handheld.js. The hand and the shooter's shoulder are two
// independent springs. A confirmed shot excites this one once. Sample
// against display time, even if the shared bank is still on its last tick.
const pose={t:null};
let last=null,shown=null,weapon=null,tempo=1,shownPitch=0;
let stamp=0,px=0,py=0,pz=0,sx=0,sy=0,sz=0;
function settle(dt){
 if(!(dt>0))return;
 dt*=tempo;
 const decay=Math.exp(-17.6*dt),s=decay*Math.sin(30*dt),c=decay*Math.cos(30*dt);
 const x=px,y=py,z=pz;
 px=c*x+s*sx;py=c*y+s*sy;pz=c*z+s*sz;
 sx=c*sx-s*x;sy=c*sy-s*y;sz=c*sz-s*z;
}
function playing(s,q,p,f){
 return s.zombies&&s.tool===9&&q?.phase!=='lost'&&p?.hp>0&&p.id===f.owner&&
  q.seed===f.seed&&p.respawn===f.life&&
  (p.gear?.serial===f.serial||f.guest&&p.gear?.serial>f.serial&&p.gear.serial<=f.visualSerial)&&
  p.gear['g'+p.gear.slot]===f.gun&&!p.gear.cycle&&!(p.knifeUntil>q.time)&&!p.away&&
  !s.zExit&&!s.syncing&&!s.loading&&!s.hidden&&!s.cinema&&!s.playing&&!s.respawn&&
  !s.pendingReset&&!s.entering&&!s.zNoLanding&&!s.lobby?.waiting;
}
export const local=true,schema='bool',pointerEvents='none';
// Each fan also draws one gas port, five powder trails and half of
// a 10 x 10 patch of falling rain, all as procedural quads.
export const instances=2,vertexCount=24+56*6;
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'one'}
}};
const pools=new Float32Array(80);
export const buffers={obBarrelSpill:pools};
const spokes=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
let glow=null,lit=false;
function dark(){
 if(lit&&placement(glow))glow['outbreak/camera/discharge']=false;
 lit=false;
}
// Sample a small fan just once at ignition. An unsupported spoke is
// shortened towards the last solid voxel so a floor/wall seam cannot
// cut a black triangle all the way into the centre of the light.
function patch(nav,j,h,radius,gain){
 if(!h||h.dynamic||!(gain>0)||!Number.isFinite(h.x+h.y+h.z+gain)||nav.inPool?.(h))return;
 const {x,y,z}=h,nx=h.nx||0,ny=h.ny||0,nz=h.nz||0;
 if(Math.abs(nx)+Math.abs(ny)+Math.abs(nz)!==1)return;
 pools[j]=x+.012*nx;pools[j+1]=y+.012*ny;pools[j+2]=z+.012*nz;
 pools[j+7]=gain;
 for(let i=0;i<8;i++){
  const [u,v]=spokes[i],k=j+8+4*i;
  const a=nx?0:u*radius,b=ny?0:v*radius,c=(nx?u:ny?v:0)*radius;
  let scale=0,far=1;
  for(let step=0;step<4;step++){
   const f=step?(scale+far)*.5:1;
   // Only the centre needs a full aim query. Test the footprint against
   // the static grid, without walking the loose-body list for every ray.
   const X=x+a*f+.06*nx,Y=y+b*f+.06*ny,Z=z+c*f+.06*nz;
   const edge=nav.grid?.ray?nav.grid.ray(X,Y,Z,-nx,-ny,-nz,.12,false):
    nav.trace(X,Y,Z,-nx,-ny,-nz,.12);
   if(edge&&!edge.dynamic&&Math.abs((edge.distance??edge.d)-.06)<.018){
    scale=f;
    if(!step)break;
   }else far=f;
  }
  pools[k]=a*scale;pools[k+1]=b*scale;pools[k+2]=c*scale;
 }
}
// shotFx.begin uses the muzzle in the last completed view. Add a short
// radial spill to the directional weather light, even with the lamp on.
// All positions here are metres. A gun held into a wall lights our side.
function ignite(t,s,f){
 pools.fill(0);
 const nav=s.outbreakNav;
 if(!nav?.trace||me?.reduceFlashing)return;
 // The rifle tip sits 754 mm beyond the grip, over a metre from the eye
 // at hip height. Use that pose through the entire raise to the sights.
 const tip=muzzleOffset(f.gun),valid=tip&&tip.z<-.015&&tip.z>-1.5&&Number.isFinite(tip.x+tip.y);
 const u=valid?tip.x:.03,v=valid?tip.y:-.13,w=valid?-tip.z:.82;
 const r=t.rotation,a=t.at,c=Math.cos(r.y),b=Math.sin(r.y),h=Math.cos(r.x),l=Math.sin(r.x);
 const cr=Math.cos(r.z),sr=Math.sin(r.z),right=u*cr-v*sr,up=u*sr+v*cr;
 const dx=-b*h,dy=l,dz=-c*h;
 const x=c*right+b*l*up+dx*w,y=h*up+dy*w,z=-b*right+c*l*up+dz*w;
 const len=Math.hypot(x,y,z);
 if(!(len>.05&&len<1.5))return;
 const wall=nav.trace(a.x,a.y,a.z,x/len,y/len,z/len,len);
 const fwd=wall?Math.min(1,((wall.distance??wall.d)-.05)/len):1;
 if(!(fwd*len>.08))return;
 const dusk=Math.min(1,Math.max(0,((s.roundShade??.54)-.54)/.46));
 const X=a.x+x*fwd,Y=a.y+y*fwd,Z=a.z+z*fwd;
 // The second fan shares the first one's colour. Its old tint words
 // can retain the actual ignition point even as the shoulder rises.
 pools[43]=Math.min(1,Math.max(0,s.rainRate||0));
 pools[44]=X;pools[45]=Y;pools[46]=Z;
 // Spare W of the first spoke. No powder across a locked sight.
 if(!weapon.energy&&!me?.reduceMotion){
  const grains=(f.visualSerial??f.serial)===1 ? (f.pistol?8:10) : 4;
  pools[11]=Math.round(grains*(1-Math.min(1,Math.max(0,f.ads||0))));
 }
 const heavy=f.gun===16||f.gun===14,range=heavy?3.92:3.48;
 const power=(heavy?.84:f.pistol?.46:.64)*(.73+.65*dusk);
 const panel=wall||nav.trace(X,Y,Z,dx,dy,dz,range);
 // Carry the pool into the visible part of a level 68-degree view,
 // stopping short of the first solid on the muzzle line.
 const distance=wall?0:panel?.distance??panel?.d??range;
 if(panel?.ny>.5){
  patch(nav,0,panel,range*.61,power*(1-distance/range));
  return;
 }
 const lead=Math.min(2.06,Math.max(0,distance-.12));
 const floor=nav.trace(X+dx*lead,Y+dy*lead,Z+dz*lead,0,-1,0,range);
 if(floor?.ny>.5)patch(nav,0,floor,range*.61,power*(1-(floor.distance??floor.d)/range));
 if(panel){
  // A grazing shot skims the surface. An overhead deck can catch the
  // same fan as a wall, without a new visibility query or a third patch.
  const incidence=Math.abs(dx*(panel.nx||0)+dy*(panel.ny||0)+dz*(panel.nz||0));
  patch(nav,40,panel,range*.44,power*(1-distance/range)*(.35+.65*incidence));
 }
}
function spill(age,fresh,first){
 const light=!me?.reduceFlashing&&(pools[7]||pools[47]||pools[43]||pools[11])&&muzzleFlash(weapon,age,first);
 if(!light){dark();return;}
 pools[3]=light.fade;
 pools[4]=light.r;pools[5]=light.g;pools[6]=light.b;
 if(typeof gpu==='undefined'||typeof spawn!=='function')return;
 if(!placement(glow)){glow=spawn({at:[1,0,0,0],'outbreak/camera/discharge':true});fresh=true;}
 else if(!lit)glow['outbreak/camera/discharge']=true;
 // Both clipped patches and the rain share this four-word exposure.
 if(fresh||!lit)gpu.writeBuffer(pools);
 else gpu.writeBuffer(pools,3,4);
 lit=true;
}
// Movement normally sets a fresh eye at the start of every frame. A
// paused game may retain the old one. Undo only our final displacement
// before the independent bite response removes its own contribution.
export function releaseShoulder(t){
 if(!pose.t)return;
 const a=t.at;
 if(pose.t===t&&a.x===pose.tx&&a.y===pose.ty&&a.z===pose.tz){
  a.x=pose.x;a.y=pose.y;a.z=pose.z;
 }
 pose.t=null;
}
// A confirmed head contact seats the stock a second time, along the
// bore only. Peak at the 32 ms audio confirmation. impact.js owns the
// pitch of a kill, so a lethal round never adds a second aiming kick.
function headSeat(s,q,p,f,now){
 const mark=s.zContact;
 if(!mark||!(p.hitAt>0))return 0;
 const hit=mark.kind===103||mark.kind===105?mark:mark.finish;
 const tick=Math.round(p.hitAt*20);
 if(!hit||(hit.kind!==103&&hit.kind!==105)||hit.seed!==f.seed||hit.owner!==f.owner||
    !Number.isFinite(hit.start+hit.shown+hit.at)||Math.round(hit.at*20)!==tick||
    tick<(q.eventFloor||0)||hit.shown<f.at||hit.shown-f.at>.24||
    q.time<hit.start-.001||q.time-hit.start>.1)return 0;
 const u=(now-hit.shown-.008)/.072;
 if(!(u>0&&u<1))return 0;
 const v=1-u;
 return 45.5625*u*u*v*v*v*v*(hit.kind===105?.011:.008);
}
export function moveShoulder(t,s,look,now){
 const f=s.zDischarge,q=s.outbreak;
 // The original magazine seats against the shoulder. This impulse
 // ends before the bolt returns, while the trigger is still blocked.
 if(s.zMagazineAt===now&&s.zMagazineSeat&&s.zombies&&s.tool===9&&!me?.reduceMotion&&
    !s.zExit&&!s.loading&&!s.syncing&&!s.hidden&&!s.cinema&&!s.pendingReset){
  const seat=s.zMagazineSeat;
  t.rotation.x+=.008*seat;t.rotation.y-=.002*seat;t.rotation.z-=.005*seat;
 }
 shown=null;
 if(!f){
  last=null;dark();
  if(!s.zombies&&glow){if(placement(glow))destroy(glow);glow=null;}
  return;
 }
 const age=now-f.at,p=q?.players?.find(p=>p.id===q.localId);
 const serial=f.visualSerial??f.serial;
 if(!(age>=0&&age<.5)||!Number.isFinite(serial)||!playing(s,q,p,f)){
  s.zDischarge=last=null;dark();return;
 }
 if(!last||last.seed!==f.seed||last.owner!==f.owner||last.life!==f.life||
    last.gun!==f.gun||now<stamp||now-stamp>.5){
  px=py=pz=sx=sy=sz=0;stamp=f.at;last=null;
 }
 const fresh=!last||last.at!==f.at||(last.visualSerial??last.serial)!==serial;
 if(fresh){
  weapon=stats(f.gun,p.gear['t'+p.gear.slot]||0);
  if(!weapon||weapon.energy&&weapon.energy!=='comet'){s.zDischarge=last=null;dark();return;}
  ignite(t,s,f);
  const birth=Math.max(stamp,f.at),side=Math.sin(serial*9.72);
  settle(birth-stamp);
  // Use the same immutable kick weight and bolt stop as the hand and
  // report. Seat part of the impulse on the flash frame, then let the
  // stock rise and recover on the continuous, overlapping spring.
  const voice=voiceFor(weapon.baseName,weapon.frame);
  tempo=Math.max(.8,Math.min(1.28,.078/voice.stop));
  const ads=Math.max(0,Math.min(1,f.ads||0));
  const power=me?.reduceMotion?0:(weapon.frame?.058:.048)*voice.kick*(1-.59*ads);
  const rise=power*(1+.083*Math.cos(serial*2.13));
  // Front-load a little of the rested stock's travel. Keep the peak
  // bounded and the original recovery time on automatic follow-ups.
  const seat=(!last||f.at-last.at>.36) ? .09*(1-ads) : 0;
  px+=(.14+seat)*rise;sx+=(.93-seat)*rise;
  sy+=power*.21*side;sz+=power*(.31*side-.105);
  stamp=birth;last=f;
 }
 spill(age,fresh,serial===1);
 settle(now-stamp);stamp=now;
 if(me?.reduceMotion){px=py=pz=sx=sy=sz=0;return;}
 const r=t.rotation;
 // Leave the player's steep look intact. Limit only outgoing kick at
 // the pitch poles, and remember precisely what the next shot will see.
 shownPitch=px>0?Math.min(px,Math.max(0,1.56-r.x)):Math.max(px,Math.min(0,-1.56-r.x));
 r.x+=shownPitch;r.y+=py;r.z+=pz;
 // The network stores the eye directly above the player's feet. Keep
 // the donor's pullback on the displayed centre line, so a second shot
 // sees exactly that ray without nudging the player's body sideways.
 const a=t.at,x=a.x,y=a.y,z=a.z;
 const punch=headSeat(s,q,p,f,now)*(1-.75*Math.min(1,Math.max(0,f.ads||0)));
 const pitch=look.tilt+shownPitch+finishPitch,yaw=look.turn+py,back=1.22*px+punch,flat=back*Math.cos(pitch);
 a.x=x+flat*Math.sin(yaw);a.y=y-back*Math.sin(pitch);a.z=z+flat*Math.cos(yaw);
 pose.t=t;pose.x=x;pose.y=y;pose.z=z;pose.tx=a.x;pose.ty=a.y;pose.tz=a.z;
 shown=f;
}
// Match the last *displayed* centre plus any new look input. Never
// feed recoil back into movement, controller state or the base aim.
export function shoulderRay(s,q,p,input,dir,turn,tilt){
 if(!shown||shown!==s.zDischarge||me?.reduceMotion||!(input.fire||input.pressed)||input.swap||
    input.slot>=0||input.knife||input.use||input.reload||input.grenade||
    time.now<stamp||time.now-stamp>.25||!playing(s,q,p,shown))return;
 const pitch=tilt+shownPitch+finishPitch,yaw=turn+py,flat=Math.cos(pitch);
 dir.dx=-Math.sin(yaw)*flat;dir.dy=Math.sin(pitch);dir.dz=-Math.cos(yaw)*flat;
}
export const shader=`
var<storage,read> obBarrelSpill:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,tint:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 o.at=camera.at-camera.forward;
 if(!isMainCamera){return o;}
 let light=obBarrelSpill[1].xyz*obBarrelSpill[0].w;
 if(v.vertexIndex>=24u){
  let tip=obBarrelSpill[11].xyz;
  let id=(v.vertexIndex-24u)/6u;
  let corner=v.vertexIndex%6u;
  let u=select(-1.,1.,corner==1u||corner==4u||corner==5u);
  let v1=select(-1.,1.,corner==2u||corner==3u||corner==5u);
  o.uv=vec2f(u,v1);
  if(id>=50u){
   let jet=obJetWindow();let grains=obBarrelSpill[2].w;
   let n=f32(2u*(id-50u)+i);
   if(jet.x<=0.||jet.z>=.065||select(n>=grains,grains<=4.,id==55u)){return o;}
   // Project from the same moving aperture as the muzzle card.
   let centre=(obJetCentre()-.5)*vec2f(camera.resolution.x/camera.resolution.y,-1.)*(2.*tan(.5*camera.fov));
   let ray=camera.forward+camera.right*centre.x+camera.up*centre.y;
   let forwardZ=max(.35,dot(tip-camera.at,camera.forward));
   let origin=camera.at+ray*forwardZ;
   let age=jet.z;let drag=1./(1.+46.*age);
   if(id==55u){
    // The opening round vents sideways. A narrow throat gives way
    // to a ragged cone, already cooling as the brass clears the gun.
    let side=select(-1.,1.,i==1u);
    let t=.5+.5*u;
    let reach=(.328+18.6*age*drag)*t;
    let axis=camera.right*side+camera.up*(.195-.087*side)+camera.forward*.28;
    o.at=origin+(axis*reach+camera.up*(v1*.115+age*t*1.63))*min(1.,forwardZ);
    o.uv=vec2f(-3.+u,v1+side*2.);
    o.tint=light*((grains-4.)*.58)*(1.-smoothstep(.012,.054,age));
    return o;
   }
   // Hot flakes leave the ports with the gas, then rapidly slow.
   let phase=obJetPaint().x;
   let seed=cityFxHash(vec2f(n,phase));
   let angle=n*2.39996+phase+.84*seed;
   let radial=camera.right*cos(angle)+camera.up*sin(angle);
   let speed=14.+22.*seed;
   let along=.04+age*speed*drag+v1*speed*drag*drag*.0019;
   o.at=origin+(radial+.48*camera.forward)*along+cross(radial,camera.forward)*u*.0027;
   o.at.y-=4.905*age*age;
   o.tint=light*(1.68+seed)*vec3f(1.,.74,.36);
   return o;
  }
  let rain=obBarrelSpill[10].w;
  if(rain<=.01){return o;}
  // Rewind the next street splash along flow.js's actual velocity.
  // World cells keep their identity when the sight jerks or pans.
  let cell=floor(tip.xz*2.537)+vec2f(f32(id%10u)-4.,f32(id/10u+5u*i)-5.);
  let cycle=stormTime()*1.757;
  let until=(1.-rainStrike(cell,cycle).z)/1.757;
  let seed=rainStrike(cell,cycle+1.).xy;
  let xz=(cell+.304+seed)/2.537;
  let size=fract(dot(seed,vec2f(17.316,5.617)));
  let velocity=vec3f(.209,-1.,.086)*(6.63+3.61*size);
  let drop=vec3f(xz.x,.007+4.*floor(tip.y*.25),xz.y)-velocity*until;
  let d=drop-tip;let eye=drop-camera.at;
  let strength=1.-dot(d,d)*.19;
  if(strength<=0.||dot(eye,camera.forward)<.48||exposedToSky(drop)<.5){return o;}
  let side=cross(eye,velocity);
  let width=max(.0029+.0018*size,length(eye)*camera.fov/camera.resolution.y);
  o.at=drop+side*inverseSqrt(max(.000001,dot(side,side)))*u*width+velocity*v1*min(until,.006);
  o.tint=light*rain*strength*strength*(1.35+2.15*size);
  return o;
 }
 let j=10u*i;let gain=obBarrelSpill[j+1u].w;
 if(gain<=0.){return o;}
 o.at=obBarrelSpill[j].xyz;o.tint=light*gain;
 // Mark only exposed wet fans in a separate UV range. Test the
 // centre once per vertex, away from the face's own cover column.
 let test=mix(o.at,obBarrelSpill[11].xyz,.17)+vec3f(0.,.18,0.);
 if(wetFilm()>.01&&exposedToSky(test)>.5){o.uv.x=3.;}
 let corner=v.vertexIndex%3u;
 if(corner>0u){
  let edge=(v.vertexIndex/3u+corner-1u)%8u;
  let angle=f32(edge)*.78539816;
  o.at+=obBarrelSpill[j+2u+edge].xyz;
  o.uv+=vec2f(cos(angle),sin(angle));
 }
 return o;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 if(c.uv.x< -1.5){
  let x=(c.uv.x+4.)*.5;let y=c.uv.y-sign(c.uv.y)*2.;
  let q=vec2f(x*5.4-obJetWindow().z*49.,c.uv.y*2.76);
  let curl=cloudN(q);let haze=cloudN(q*3.36);
  let width=.17+.63*smoothstep(0.,.73,x);
  let r=abs(y/width+.41*(curl-.5)+.17*(haze-.5));
  let gas=1.-smoothstep(.05,.57+.28*haze,r);
  let flame=gas*(.20+.62*curl+.75*haze)*(1.-smoothstep(.39,.96+.075*(haze-.5),x));
  return vec4f(c.tint*flame*flame*vec3f(1.48,.81,.43),0.);
 }
 let wet=c.uv.x>1.5;
 let uv=c.uv-vec2f(select(0.,3.,wet),0.);
 let falloff=max(0.,1.-dot(uv,uv));
 var gain=falloff*falloff*falloff;
 if(wet){
  // Stretch the glints across the wet grain. Anchor them to the
  // masonry or road so the light fades without swimming on recoil.
  let st=vec2f(c.at.x+c.at.z,c.at.y+c.at.z-.19*c.at.x);
  let grit=cityFxHash(floor(st*vec2f(24.,89.)));
  let shine=grit*grit;
  gain*=mix(1.,.53+2.78*shine*shine*shine,wetFilm());
 }
 return vec4f(c.tint*gain,0.);
}
`;
