import {shotLight} from '../camera/lensPulse.js';
import {showHands,hideHands} from '../camera/rig.js';
import {collimator} from '../camera/collimator.js';
import {handStep} from '../camera/walking.js';
import {dressHand} from './guestView.js';
import {placement} from '../visual/placement.js';
// All presentation objects belong to this device. There is no step hook,
// remote property, or new entity per shot. The launcher keeps its own path.
import {state as s} from '../../state.js';
import {zombieMap} from '../../games/entry.js';
import {buildView,layout} from './viewMesh.js';
import {pose,createMotion,reportRecoil,colour} from './viewMotion.js';
import {stats} from './arsenal.js';
import {cards,reelIndex} from './reel.js';
import {hasParcel} from '../visual/parcel/live.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const detailRange=[1,1];
export const bounds=[3,3,3];
export const attributes=layout;
export function mesh(m){buildView(m)}
// Pose and Gale occupy 25 vec4s. Only a visible cut uploads the trailing
// 17 pairs of points, sampled from the same transform as the metal edge.
// Keep a single source of truth across saves. If the registration still
// has the original 100 floats, pose will defer the extra ribbon upload.
export const buffers={obViewData:new Float32Array(100+17*8)};
let owner=null,motion=null;
let display=null,reel=null;
function clearDisplay(){
 if(placement(display))destroy(display);
 display=reel=null;
}
// The box shares the real carried mesh. A second local instance draws
// just the prize, lit in the room, without hands, spent casing or flash.
function showPost(g,world,eye){
 if(hasParcel()){clearDisplay();return;}
 const index=g?reelIndex(g):-1;
 const a=index>=0&&world?.stations?.find(t=>t.kind==='gale');
 if(!a||Math.hypot(eye.x-a.x,eye.y-a.y,eye.z-a.z)>18){clearDisplay();return;}
 if(index!==8&&reel?.seed!==g.seed)reel={seed:g.seed,prints:cards(g)};
 const w=index===8?stats(g.prize):reel.prints[index];
 if(!w){clearDisplay();return;}
 const t=me?.reduceMotion?0:time.now;
 const angle=Math.atan2(eye.x-a.x,eye.z-a.z)+Math.PI*.5+.28*Math.sin(t*1.7);
 const height=a.y+1.26+.025*Math.sin(t*2.75);
 const post=placement(display);
 if(!post)display=spawn({'outbreak/combat/view':true,color:[.5,.1,2],at:[1,a.x,height,a.z],size:[2,2,2]});
 else {post.x=a.x;post.y=height;post.z=a.z;}
 const data=buffers.obViewData;
 data[88]=w.id===12?2:w.frame;data[89]=w.fins||0;data[90]=w.id;
 data[91]=w.id===12?.365:w.frame?.135:.302;
 colour(data,92,w.paint||0);data[95]=Math.sin(angle);
 colour(data,96,w.light||0);data[99]=Math.cos(angle);
}
export function hideWeapon(g,world){
 shotLight(null);
 collimator.shown=collimator.aligned=false;
 hideHands(!s.zombies||s.opted===false);
 // A paid Gale roll belongs to the station, even while the launcher
 // owns the foreground or a gun is in Vesper.
 if(g?.post && s.streetLens?.at)showPost(g,world,s.streetLens.at);
 else clearDisplay();
 if(!owner&&!display)return;
 if(placement(owner))destroy(owner);
 owner=motion=null;
 const data=buffers.obViewData;
 data[86]=data[87]=0;
 gpu.writeBuffer(data,0,100);
}
// Project the same 125 mm sight line as cameraLayer's glass. The HUD
// already owns the dot, so it stays sharp through the archive handoff.
function aimStock(m,ads){
 const r=collimator;
 r.shown=r.aligned=false;
 if(!motion.sight||m[10]<=.73)return;
 const depth=.18*m[10]-.125*m[6]-m[14];
 if(!(depth>.012))return;
 const h=canvas.height*.5,w=canvas.width*.5,scale=h*m[63]/depth;
 const x=(m[12]+.125*m[4]-.18*m[8])*scale,y=-(m[13]+.125*m[5]-.18*m[9])*scale;
 if(!(Math.abs(x)<w&&Math.abs(y)<h))return;
 r.x=Math.round(w+x);r.y=Math.round(h+y);
 r.diameter=2*Math.round(Math.min(9,Math.max(5,.0043*scale)));
 r.aligned=ads>.8&&x*x+y*y<81;r.shown=true;
}
export function presentWeapon(w,dt,g,world){
 if(w)dressHand(s,w);
 const eye=s.streetLens;
 if(!w||w.id===2||!stats(w.id,w.tier||0)||!eye?.eye?.look||!zombieMap(s.game)){
  hideWeapon();return;
 }
 const q=eye.at;
 shotLight(s.zombies&&!s.zExit&&!s.hidden&&!s.syncing&&!s.loading&&!s.pendingReset?w:null);
 showPost(g,world,q);
 // This is the display packet dressHand prepared, independent of the
 // combat spring, aim ray and report clock. Both hands get the same kick.
 if(!me?.reduceMotion)w.recoil=reportRecoil(w,time.now);
 if(showHands(w,world,eye,s)){
  if(placement(owner))destroy(owner);
  if(owner||display){
   const data=buffers.obViewData;data[86]=data[87]=0;
   gpu.writeBuffer(data,0,100);
  }
  owner=motion=null;
  return;
 }
 const knifeLeft=Math.min(.48,Math.max(0,(w.knifeUntil||0)-world.time));
 if(w.knifeOnly&&!knifeLeft){hideWeapon(g,world);return}
 let at=placement(owner);
 if(!at){
  motion=createMotion();
  owner=spawn({'outbreak/combat/view':true,'outbreak/combat/viewFlash':false,'outbreak/combat/knifeCarry':!!knifeLeft,
    color:[.5,.1,0],at:[q.space,q.x,q.y,q.z],size:[2,2,2]});
  at=owner.at;
 }
 if(at.x!==q.x||at.y!==q.y||at.z!==q.z||at.space!==q.space){
  at.x=q.x;at.y=q.y;at.z=q.z;at.space=q.space;
 }
 const data=buffers.obViewData;
 const step=handStep(s,time.now);
 const ribbon=pose(data,motion,w,eye,time.now,dt,canvas.width/Math.max(1,canvas.height),step.stride*Math.PI,step.walk,
  me?.reduceMotion?0:1,!me?.reduceFlashing,step.speed,knifeLeft);
 aimStock(data,w.ads);
 if(owner['outbreak/combat/knifeCarry']!==!!knifeLeft)owner['outbreak/combat/knifeCarry']=!!knifeLeft;
 const flash=ribbon||!!data[87];
 if(owner['outbreak/combat/viewFlash']!==flash)owner['outbreak/combat/viewFlash']=flash;
 gpu.writeBuffer(data,0,ribbon?236:100);
}

// Register the same pose, projection and grain in both foreground passes.
// Each draw can be compiled independently and both read the one upload.
export const foregroundWGSL=`
var<storage,read> obViewData:array<vec4f>;
fn obForeground(p:vec3f)->vec3f{
 // A short foreground depth keeps the muzzle inside the capsule while
 // retaining projected XY, correct self-occlusion and the optical axis.
 let focus=obViewData[15].w;
 let scale=select(obViewData[16].y,focus*tan(camera.fov*.5),focus>0.&&camera.fov>0.);
 return camera.at+.255*((camera.right*p.x+camera.up*p.y)*scale-camera.forward*p.z);
}
// Last Ride Out tableau grain, Vesper spectrum and enamel layers.
fn obGunGrain(p:vec2f)->f32{
 // Interleaved gradient noise for the fine directional brush marks.
 return fract(52.9829189*fract(dot(p,vec2f(.06711056,.00583715))));
}
fn obGunField(p:vec2f)->f32{
 let a=floor(p);var f=fract(p);f=f*f*(3.-2.*f);
 // The four Outbreak lattice corners share two X and two Y samples.
 let x=fract((a.x+vec2f(0.,1.))*.1031).xyxy;
 let y=fract((a.y+vec2f(0.,1.))*.1030).xxyy;
 let z=fract((a.x+vec2f(0.,1.))*.0973).xyxy;
 let d=x*(y+33.33)+y*(z+33.33)+z*(x+33.33);
 let v=fract(((x+d)+(y+d))*(z+d));
 let row=mix(v.xz,v.yw,f.x);
 return mix(row.x,row.y,f.y);
}
`;
export const shader=`
${foregroundWGSL}
fn obRotation(i:u32)->mat3x3f{
 return mat3x3f(obViewData[i].xyz,obViewData[i+1u].xyz,obViewData[i+2u].xyz);
}
struct VertexOutput{at:vec3f,n:vec3f,q:vec3f,paint:vec3f,@interpolate(flat) finish:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let settings=obViewData[16];
 let frame=v.obPart.x;let part=v.obPart.y;let finish=v.obPart.z;
 if(color_h(k)>1.5){
  let card=obViewData[22];let coat=obViewData[23];let strip=obViewData[24];
  if(!isMainCamera||!(frame==card.x||(frame==3.&&(card.z==11.||card.z==15.)))||finish>=10.+card.y){
   o.at=camera.at-camera.forward;return o;
  }
  let r=mat3x3f(vec3f(strip.w,0.,-coat.w),vec3f(0.,1.,0.),vec3f(coat.w,0.,strip.w));
  o.at=vec3f(at_x(k),at_y(k),at_z(k))+r*(2.*v.at+vec3f(0.,0.,card.w));
  o.n=r*v.obAxis;o.finish=8.;
  o.paint=select(v.obTint,coat.xyz,finish==1.&&any(coat.xyz>vec3f(0.)));
  if(finish==2.||finish==6.||(finish>=10.&&v.obTint.r==0.)){o.paint=strip.xyz;o.finish=9.;}
  return o;
 }
 let equipped=frame==settings.x||(frame==3.&&(obViewData[20].w==11.||obViewData[20].w==15.))||
  (frame==4.&&(settings.x!=2.||part==4.))||(frame==5.&&obViewData[21].y>.5&&obViewData[21].y<1.5)||
  (frame==6.&&obViewData[21].y>1.5);
 if(!isMainCamera||obViewData[21].z<.5||(obViewData[21].z>1.5&&frame!=6.)||!equipped||(finish>=10.&&finish-10.>=settings.w)){
  o.at=camera.at-camera.forward;return o;
 }
 var p=2.*v.at;var n=v.obAxis;
 o.paint=v.obTint;o.finish=finish;
 // cameraLayer shortens pistol brass along the case axis only.
 if(frame==5.&&settings.x==1.){p.y*=.68;n.y*=1.4705882;}
 if(finish>=10.&&v.obTint.r>0.){o.finish=0.;}
 if(finish==1.&&obViewData[17].w<.5&&any(obViewData[17].xyz>vec3f(0.))){
  o.paint=mix(o.paint,obViewData[17].xyz*.56,.76);
 }
 // Project in the unanimated material frame, as in Outbreak finish.js.
 // The cloth page and the metal grain can share the same two interpolants.
 if(finish==3.){
  let sleeve=v.obTint.g>v.obTint.r&&v.obTint.r>.036;
  let along=vec2f(.825*p.x+.567*p.z,.79*p.z-.535*p.x-.298*p.y);
  o.q=vec3f(select(vec2f(p.z+.37*p.x,p.y-.36*p.x+.22*p.z)*5.33+vec2f(.46,.357),
   along*3.29+vec2f(.556,-.262),sleeve),0.);
 }else if(finish==6.){
  o.q=vec3f((p.xy-vec2f(0.,.015))/.028,0.);
 }else{
  o.q=vec3f(1000.*vec2f(p.z+.82*p.x,p.y-.47*p.x+.22*p.z),0.);
 }
 if(part==1.){p=obRotation(4u)*p+obViewData[7].xyz;n=obRotation(4u)*n;}
 if(part==2.){p.z+=settings.z;}
 if(part==3.){p=obRotation(8u)*p+obViewData[11].xyz;n=obRotation(8u)*n;}
 if(part==4.){p+=obViewData[20].xyz;}
 let base=select(0u,12u,part==5.);
 let r=obRotation(base);
 p=r*p+obViewData[base+3u].xyz;n=r*n;
 if(part==3.&&v.at.z>=.03495&&obViewData[4].w<1.){
  let q=vec3f(obViewData[1].w,obViewData[2].w,obViewData[3].w);
  let w=obViewData[4].w;
  let wrist=vec3f(obViewData[5].w,obViewData[6].w,obViewData[7].w);
  let arm=p-wrist;
  p+=2.*cross(q,cross(q,arm)+w*arm);
  n+=2.*cross(q,cross(q,n)+w*n);
 }
 // Sample the real tip after every joint. This lights the supporting
 // fingers and front bevels without brightening the entire receiver.
 let burst=obViewData[8].w;
 if(burst>0.){
  let delta=obViewData[19].xyz-p;
  let d2=dot(delta,delta);
  let lambert=max(0.,dot(n,delta)*inverseSqrt(max(.000001,d2)));
  o.q.z=burst*min(3.,.082/(d2+.0072))*(.11+lambert);
 }
 o.n=mat3x3f(camera.right,camera.up,-camera.forward)*n;
 o.at=obForeground(p);
 return o;
}
fn obGunEnamel(st:vec2f,tier:f32)->vec4f{
 var body=vec3f(.168,.035,.31);var rim=vec3f(.016,.31,.337);
 var q=st;
 if(tier>4.5){
   body=vec3f(.29,.031,.116);rim=vec3f(.85,.432,.064);
   q=vec2f(q.x+.55*q.y,q.y-.55*q.x)*.81;
 }else if(tier>3.5){
   body=vec3f(.009,.182,.082);rim=vec3f(.14,.51,.022);
   q=vec2f(q.x-.7*q.y,q.y+.26*q.x)*vec2f(.71,1.83);
 }else if(tier>2.5){
   body=vec3f(.31,.009,.026);rim=vec3f(.66,.083,.008);
   q=vec2f(q.x+.4*q.y,q.y-.6*q.x)*1.52;
 }else if(tier>1.5){
   body=vec3f(.016,.095,.32);rim=vec3f(.039,.51,.72);
   q=vec2f(q.x,q.y+.25*q.x)*vec2f(.58,1.68);
 }
 let band=obGunField(q*.018+1.43*obGunField(q*.009)+.085*obGunField(q*.107));
 let enamel=mix(body*.105,body,smoothstep(.31,.47,band));
 return vec4f(mix(enamel,rim,smoothstep(.49,.59,band)),band);
}
// The loading rig uses metres instead of the detailed hand's millimetres.
// Keep its jacket and cuff in the same colours while the full model loads.
fn obFieldKit(page:vec2f,ink:vec3f)->vec3f{
 let sleeve=ink.g>ink.r&&ink.r>.036;
 let welt=ink.r<.012;
 let uv=.03+.94*(1.-abs(fract(page*.5)*2.-1.));
 let stock=textureSampleLevel(crewTextile,repeatSampler,uv,select(3,1,sleeve),.75).rgb;
 let pigment=select(select(vec3f(.061),vec3f(.038,.048,.065),sleeve),stock,textureDimensions(crewTextile).x>1u);
 // This proxy uses the brighter direct sky until the real lens arrives.
 if(sleeve){return vec3f(.62,.55,.491)*mix(vec3f(.013,.021,.033),min(pigment,vec3f(.147,.184,.231)),.855);}
 let wear=clamp(dot(pigment,vec3f(.23,.68,.09)),.008,.236);
 return (vec3f(.005,.006,.007)+vec3f(.496,.544,.593)*wear)*select(.62,.29,welt);
}
fn fragment(c:VertexOutput)->vec4f{
 let n=normalize(c.n);let eye=normalize(camera.at-c.at);
 let tier=obViewData[17].w;
 let coated=c.finish==1.&&tier>.5;
 var glaze=vec4f(0.);
 if(coated){glaze=obGunEnamel(c.q.xy,tier);}
 // Take the derivative in uniform control flow, even at the edge of a
 // painted panel. Widen narrow veins by at most one small bevel.
 let footprint=min(.085,fwidth(glaze.w));
 if(c.finish==8.||c.finish==9.){
  let rim=pow(1.-clamp(abs(dot(n,eye)),0.,1.),3.);
  let lit=c.paint*(.74+.7*max(0.,dot(n,cityFxSun.xyz)))+vec3f(.065,.19,.14)*rim;
  return vec4f(aerial(select(lit,c.paint*1.8,c.finish==9.),c.at),1.);
 }
 let glow=obViewData[18].xyz;let burst=obViewData[8].w;
 if(c.finish==2.||c.finish>=10.){
  return vec4f(glow*obViewData[0].w*(1.42+.85*burst)+.13*burst,1.);
 }
 if(c.finish==5.){return vec4f(c.paint+.29*glow,1.);}
 if(c.finish==6.){
  // energyView's convex, white-centred porthole sits behind a separate
  // copper bezel. The lens highlight travels with the user's view.
  let rr=dot(c.q.xy,c.q.xy);
  let core=1.-smoothstep(.016,.16,rr);
  let glass=1.-smoothstep(.04,.98,rr);
  let glint=max(0.,dot(reflect(-eye,n),cityFxSun.xyz));
  let g4=glint*glint*glint*glint;
  let power=obViewData[0].w;
  return vec4f(glow*(.09+.83*glass*glass)*power+.65*core+vec3f(.55,.76,1.)*g4*g4,1.);
 }
 let cloth=c.finish==3.;
 var base=c.paint;
 if(cloth){base=obFieldKit(c.q.xy,c.paint);}
 else if(coated){base=glaze.rgb;}
 let light=normalize(cityFxSun.xyz+camera.up*.29-camera.right*.13);
 let sun=max(0.,dot(n,light));
 let nv=dot(n,eye);let grazing=1.-min(1.,abs(nv));
 let rim=grazing*grazing*grazing*grazing;
 let up=dot(n,camera.up);let sky=.5+.5*up;
 let cool=mix(vec3f(1.),vec3f(.47,.59,.87),nightfall());
 var rgb=base*(.35+.77*sky+1.07*sun);
 if(cloth){
  rgb+=vec3f(.042,.037,.029)*grazing*grazing*grazing;
 }else{
  // A narrow clearcoat lobe over the broader oxide reflection. The
  // reflected horizon travels across the slide as the wrist rolls.
  let grain=obGunGrain(floor(c.q.xy*vec2f(.38,3.7)));
  let reflection=2.*nv*n-eye;
  let horizon=smoothstep(-.22,.43,dot(reflection,camera.up));
  let lobe=1./(1.+(1.-dot(reflection,light))*select(7.,18.,coated));
  let skyLight=vec3f(.095,.133,.19)*(.09+.32*horizon+1.15*rim);
  rgb=rgb*(.928+.144*grain)+skyLight+vec3f(1.,.749,.494)*lobe*lobe*(.37+.31*grain);
 }
 rgb*=cool;
 if(coated){
  let seam=1.-smoothstep(.004,.025+footprint,abs(glaze.w-.487));
  rgb+=glow*seam*(.72+burst);
 }
 if(c.q.z>0.){
  let tint=select(vec3f(1.,.62,.344),glow,tier>.5||obViewData[20].w==11.||obViewData[20].w==15.);
  rgb+=tint*c.q.z*(.022+base*1.85);
 }
 return vec4f(rgb,1.);
}
`;
