import {overwashCount,overwashVertex,overwashSurface,overwashWGSL} from './od/overwash.js';
import {createIslands,islesVertex,islesSurface,sloopCount,sloopVertex,sloopSurface} from './od/isles.js';
import {recordSpray,sprayHistory,wakeBend,wakeVertex,wakeSurface,wakeMist,bowCount,bowVertex,bowSurface} from './od/wake.js';
import {blueSurface} from './od/blue.js';
import {sunsetSeaWGSL} from './od/sunsetSea.js';
import {frame} from './od/frame.js';
import {sectionWGSL,hitGrid} from './od/sections.js';
import {state as s} from './state.js';

// A single local drawing, with no body, hit target or navigation surface.
// Keep the water in ship coordinates, even while the decks roll underfoot.
export const schema={count:'u32',clock:'f32',sink:'f32',flood:'f32',jetLane:'f32',roll:'f32',pitch:'f32',wakeX:'f32',wakeZ:'f32',bearing:'f32',speed:'f32',wakeTurn:'f32',slap:'f32'};
export const local=true;
export const pointerEvents='none';
export const instances='odSea_count';
// Each panel owns its strip. Share the diagonal's two wave/terrain samples
// while keeping the same triangles (00,01,10) and (10,01,11).
export const pipeline={topology:'triangle-strip'};
export const vertexCount=4;
spawn({odSea:{count:0},at:[1,0,0,0],size:[8192,8192,8192]});
const islands=[
 // centre, transverse and longitudinal radii, summit
 [-450, 389,184,156,92], [-604, 243,178,117,55],
 [ 401, 413,145,124,78],  [ 485, 502,199,146,141],
 [ 434,-189,164,115,118], [ 341,-314, 89, 69,39],
 [-214,-533,233,147,139], [-560,-323,191,128,63],
 [-725, -51,277,247,126],  [  66, 768,231,168,103],
 [ 194,-500,140,109,91]
];
// Delay the one-off terrain bake until a player enters this map.
const terrain=new Float32Array(islands.length*64*20*8);
// Four seconds at 8 Hz covers the longest flood spray flight (3.17 s).
// Store only local render samples. A steady waterline stops uploading once
// all the slots agree, and a newly joined observer starts at the live trim.
const breakLog=new Float32Array(32*4);
export const buffers={odFrames:frame,odHitGrid:hitGrid,odTerrain:terrain,odSpray:sprayHistory,odBreakLog:breakLog};
let priorTime=-1,priorSink=0,priorRoll=0,priorPitch=0;
function recordTrim(w){
 const now=w.clock*8;
 const cold=priorTime<0||now<priorTime||now-priorTime>4;
 const tick=Math.floor(now);
 const first=cold?tick-31:Math.floor(priorTime)+1;
 let dirty=false;
 for(let j=first;j<=tick;j++){
  const u=cold?1:(j-priorTime)/(now-priorTime);
  const sink=Math.fround(priorSink+(w.sink-priorSink)*u);
  const roll=Math.fround(priorRoll+(w.roll-priorRoll)*u);
  const pitch=Math.fround(priorPitch+(w.pitch-priorPitch)*u);
  const i=(j&31)*4;
  if(breakLog[i]===sink&&breakLog[i+1]===roll&&breakLog[i+2]===pitch)continue;
  breakLog[i]=sink;breakLog[i+1]=roll;breakLog[i+2]=pitch;dirty=true;
 }
 if(dirty){
  if(first===tick)gpu.writeBuffer(breakLog,(tick&31)*4,4);
  else gpu.writeBuffer(breakLog);
 }
 priorTime=now;priorSink=w.sink;priorRoll=w.roll;priorPitch=w.pitch;
}
let baked=null;
const seaGrid=92,seaCells=seaGrid*seaGrid,landCells=64*19*islands.length;
const yachtStart=seaCells+landCells+5;
const washStart=yachtStart+sloopCount;
const tenderStart=washStart+bowCount;
const tenderCells=242;
const fillStart=tenderStart+tenderCells*2;
export function step(t,dt){
 const w=t.odSea;
 if(s.game!==5){priorTime=-1;if(w.count){w.count=0;recordSpray(null,0);}return;}
 if(terrain!==baked){
  createIslands(islands,terrain);
  gpu.writeBuffer(terrain);baked=terrain;
 }
 const ship=s.status?.ship;
 w.clock=time.now;w.flood=ship?.flood||0;
 w.sink=ship?.sink||0;w.roll=ship?.roll||0;w.pitch=ship?.pitch||0;
 if(w.flood>0&&w.sink>1)recordTrim(w);
 else priorTime=-1;
 const ride=s.odRide;
 w.jetLane=ride?.type==='jet'?1+ride.index:0;
 const moving=ride?.type==='jet'&&Number.isFinite(ride.x+ride.z+ride.yaw+ride.speed)&&Math.abs(ride.speed)>.25;
 if(moving){w.wakeX=ride.x;w.wakeZ=ride.z;w.bearing=ride.yaw;}
 recordSpray(moving?ride:null,time.now);
 w.speed=moving?ride.speed:0;
 w.wakeTurn=moving?(ride.steer||0):0;
 // One time origin for the tilted keel, both spray fans and the foam.
 // No vertices are submitted before the keel touches or after spray falls.
 let slap=0;
 if(ship?.breach>0){
  const rail=.12+Math.hypot(14.55,(ship.breachZ??-10.5)+10.5)/Math.max(7,Math.min(11.8,ship.breachSpeed??7));
  const sea=w.sink-w.roll*35.75-w.pitch*14.33;
  const entry=.4+(Math.sqrt(2.1316+19.62*Math.max(0,10.098-sea))-1.46)/9.81;
  const dt=ship.breach-rail-2.426073-entry;
  if(dt>0&&dt<7&&sea<11)slap=dt;
 }
 w.slap=slap;
 const count=(slap>0&&slap<2.7?1024:0)+fillStart+(w.flood>0?64*16+(w.sink>1?overwashCount:0):0)+(moving?224:0);
 if(w.count!==count)w.count=count;
}
const coast=islands.map(a=>'vec4f('+a.slice(0,4).map(n=>n+'.').join(',')+')').join(',\n ');
const peaks=islands.map(a=>a[4]+'.').join(',');
// blue.js exports one fragment body. Keep its filtered normals, refracted
// reef, hull intersections and marina intact. Assemble the lighting once
// here, before compiling, so the old lobes never run alongside the new.
// Fall back to the complete original if its section boundaries change.
const mirrorAt=blueSurface.indexOf('var mirror=');
const bedAt=blueSurface.indexOf('let bedN=');
const hullAt=blueSurface.indexOf('var shade=');
const lightAt=blueSurface.indexOf('let flash=');
const lagoonSurface=mirrorAt>=0&&mirrorAt<bedAt&&bedAt<hullAt&&hullAt<lightAt?`
 ${blueSurface.slice(0,mirrorAt)}
 // The air-side reflection keeps the sky's colour. Only rays that
 // enter the water lose red light on the way back from the shelf.
 var mirror=skyRad;
 ${blueSurface.slice(bedAt,hullAt)}
 // Effective optical depth varies with the reef and the wave overhead.
 // Use the refracted direction already used to place the seabed. Apply
 // absorption before the shallow loading well adds its own local light.
 let pathMetres=(10.6-10.1*floorLight+.5*wave.x)/max(.48,-dot(into,up));
 let transmission=seaTransmission(pathMetres);
 let deep=vec3f(.002,.083,.092)*(.67+.62*slope)*driftBand;
 water=mix(deep,water,transmission);
 ${blueSurface.slice(hullAt,lightAt)}
 let fresnel=seaSchlick(facing);
 let clearRay=smoothstep(-.082,.012,above);
 // A downward reflection meets the back of the neighbouring swell.
 water=max(water,vec3f(0.));
 let reflected=mix(water*.63,mirror,clearRay);
 let dusk=nightfall();
 let nl=clamp(dot(n,blueSun),0.,1.);
 let exposed=clamp((shade-.44)*1.786,0.,1.);
 // Broaden unresolved facets, preserving the integrated GGX highlight.
 // The same capillary field that bends the ray sharpens the crest.
 let glitterFilter=1.-smoothstep(.083,.67,seaFootprint);
 let facets=clamp(.49*silk.x+.21*silk.y+.30*speck+.18*crest,0.,1.);
 let alpha=mix(.109,.068-.050*facets,glitterFilter);
 let glint=seaGGX(n,eye,blueSun,facing,nl,alpha)*exposed*clearRay;
 let bodyLight=clamp(.84+.47*wave.w+.59*(eddy-.5)+1.12*(nl-.64),.27,1.61);
 let cover=clamp(foam,0.,1.);
 let crown=clamp(.48*eddy+.35*speck+.36*crest+.26*cover-.19,0.,1.);
 let fill=vec3f(.31,.484,.643)*(.76+.43*crown);
 var surface:vec3f;
 if(zombieNight()){
  let ember=1.-smoothstep(.616,.765,dusk);
  let silver=smoothstep(.786,.997,dusk);
  let key=vec3f(1.43,.417,.076)*ember+vec3f(.143,.278,.51)*silver;
  let blue=mix(vec3f(.014,.038,.119),vec3f(.395,.352,.475),obGlow());
  let dark=mix(water*bodyLight*blue,reflected,fresnel)+key*glint;
  surface=mix(dark,fill*blue+key*(.28*crown*nl),cover)*shade;
 }else{
  let direct=sunlightPower();
  // Forward scattering is confined to thin, backlit lips. It travels
  // through the interface with the body colour and fades at grazing.
  let back=clamp(.14-1.53*dot(eye,blueSun),0.,1.);
  let scatter=vec3f(.001,.213,.158)*(crest*back*back*direct*exposed);
  let sea=mix(water*bodyLight+scatter,reflected,fresnel);
  let sparkle=vec3f(1.,.934,.813)*min(14.,3.4*direct*glint);
  // Sky reaches into the creases. The warm beam catches the upper
  // bubbles, and dense foam masks both the reflection and sun disc.
  let tops=clamp(nl+1.37*crown-.87,0.,1.)*direct*exposed;
  let froth=fill+vec3f(.91,.702,.452)*tops;
  surface=mix(sea+sparkle,froth,cover)*shade;
  let steepness=smoothstep(.042,.197,length(slopeVec));
  ${sunsetSeaWGSL}
  surface*=mix(vec3f(1.),vec3f(.036,.067,.133),dusk);
 }
 if(dot(eye,up)<0.){surface=mix(vec3f(.003,.122,.163),surface,.27);}
 return vec4f(mix(surface,aerial(surface,p),.46*smoothstep(97.,850.,dist)),1.);
`:blueSurface;
export const shader=`
var<storage,read> odSpray:array<vec4f>;
var<storage,read> odFrames:array<vec4f>;
${sectionWGSL}
const odOceanCellCount=${seaCells}u;
const odIsleCount=${islands.length}u;
const odAtolls=array<vec4f,${islands.length}>(
 ${coast});
const odPeaks=array<f32,${islands.length}>(${peaks});
struct VertexOutput{at:vec3f,sea:vec4f,ride:vec4f,land:vec4f}
// The ship stays still in collision space. Project a direction onto an
// orthonormal gravity frame so the clouds and the horizon tilt together.
fn odWorldDir(d:vec3f,trim:vec3f)->vec3f{
 let up=normalize(vec3f(trim.y,1.,-trim.z));
 let east=normalize(vec3f(1.,-trim.y,0.));
 return vec3f(dot(d,east),dot(d,up),dot(d,cross(east,up)));
}
fn odMean(p:vec2f,water:vec3f)->f32{
 return water.x-water.y*p.x+water.z*p.y;
}
// Use the same fall, horizontal momentum and yaw as odTenderCentre and
// odTenderTurn at contact. Rising water shortens the flight off the davit.
fn odTenderStrike(water:vec3f)->vec3f{
 let run=max(0.,10.098-odMean(vec2f(35.75,-14.33),water));
 let air=(sqrt(2.1316+19.62*run)-1.46)/9.81;
 let centre=vec2f(29.62,-10.)+vec2f(4.114,.505)*(.2+air);
 return vec3f(centre,-.031-.062*air);
}
// Derivatives of two crossing wind fields share the four lookups used
// for their values. Unlike travelling sinusoids, windrows break up over
// distance, even when the camera looks directly along a crest.
fn odWind(q:vec2f)->vec3f{
 let b=floor(q);let f=fract(q);let u=f*f*(3.-2.*f);
 let a=cityFxHash(b);let c=cityFxHash(b+vec2f(1.,0.));
 let d=cityFxHash(b+vec2f(0.,1.));let e=cityFxHash(b+1.);
 let low=mix(a,c,u.x);let high=mix(d,e,u.x);
 return vec3f(mix(low,high,u.y),6.*f*(1.-f)*vec2f(mix(c-a,e-d,u.y),high-low));
}
fn odSwell(p:vec2f,t:f32)->vec4f{
 // The first three wavelengths and phases match jetRide. The small
 // fourth component lends shape to crests outside the shelter of the bay.
 let kx=vec4f(.19,-.18,.55,-.755);
 let kz=vec4f(.12,.43,.48,1.39);
 let phase=kx*p.x+kz*p.y+vec4f(1.81,2.42,-3.3,-3.94)*t+vec4f(0.,0.,1.570796,0.);
 let h=sin(phase);
 let open=.22+.78*clamp((abs(p.x)-21.)/18.,0.,1.);
 let a=vec4f(.137,.071,.034,.014)*open;
 let d=cos(phase)*a;
 return vec4f(dot(a,h),dot(d,kx),dot(d,kz),dot(h,vec4f(.33,.3,.23,.14)));
}
// Two close wind frequencies interfere in travelling groups. Their phase
// speed follows deep water dispersion. Quadratic displacement sharpens
// the short exposed lips without lowering the mean sea level.
fn odTradeSea(q:vec2f,clock:f32)->vec4f{
 let kx=vec3f(.692,.991,-.311);
 let kz=vec3f(.443,.391,1.246);
 let a=kx*q.x+kz*q.y-vec3f(2.839,3.232,3.549)*clock;
 let rise=sin(a);
 let weight=vec3f(.073,.049,.031);
 let tilt=weight*cos(a)*(1.+.516*rise);
 let height=dot(weight,rise+.258*(rise*rise-.5));
 return vec4f(height,dot(tilt,kx),dot(tilt,kz),dot(rise,vec3f(.47,.33,.20)));
}
// Vertical displacement above the mean plane, shared by the grid and
// floating objects. Beyond the last storm ring every weight is exactly zero.
fn odSeaRise(p:vec2f,t:f32,sink:f32,riding:bool,rangeXZ:f32)->f32{
 if(rangeXZ>=116.){return 0.;}
 var h=odSwell(p,t).x*(1.-smoothstep(32.,113.,rangeXZ));
 // Preserve the suspension response under the ski and shelter the marina.
 let reach=smoothstep(26.2,47.,max(abs(p.x),abs(p.y)-147.));
 let seaRoom=reach*select(1.,smoothstep(1.6,7.6,rangeXZ),riding);
 if(seaRoom>0.){
  if(rangeXZ<74.){
   h+=odTradeSea(p,t).x*seaRoom*(1.-smoothstep(19.,74.,rangeXZ));
  }
  if(sink>.1){
   let darken=smoothstep(.1,12.,sink);
   let stormHeight=dot(vec2f(.37,.24),sin(vec2f(-.073,.279)*p.x+vec2f(.274,-.158)*p.y-vec2f(1.668,1.773)*t+vec2f(1.25,.77)*(cloudN(p*.078)-.5)));
   h+=stormHeight*darken*seaRoom*(1.-smoothstep(34.,116.,rangeXZ));
  }
 }
 return h;
}
${overwashWGSL}
${wakeBend}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let j=v.vertexIndex%4u;
 let ij=vec2u(j>>1u,j&1u);
 let q=vec2f(ij);
 let trim=vec3f(odSea_sink(k),odSea_roll(k),odSea_pitch(k));
 let t=odSea_clock(k);
 var o:VertexOutput;
 o.ride=vec4f(odSea_wakeX(k),odSea_wakeZ(k),odSea_bearing(k),odSea_speed(k));
 o.sea=vec4f(trim,t);
 o.land=vec4f(0.);
 if(i<${seaCells}u){
  // Continuously spaced grid. Dense near the observer; the last
  // eight rings extend beyond the outer reefs to the real horizon.
  let u=vec2f(vec2u(i%${seaGrid}u,i/${seaGrid}u)+ij)-${seaGrid/2}.;
  let v2=u/${seaGrid/2}.;
  let v4=v2*v2*v2*v2;
  let offset=u*(.535+v4*(2.38+v4*v4*84.));
  let p=camera.at.xz+offset;
  let rangeXZ=length(offset);
  let riding=odSea_jetLane(k)>0.;
  let h=odSeaRise(p,t,trim.x,riding,rangeXZ);
  o.at=vec3f(p.x,odMean(p,trim)+h,p.y);
  if(riding){o.land.x=odWakeBend(p-o.ride.xy,o.ride,odSea_wakeTurn(k),t);}
  o.land.y=odSea_jetLane(k);
  o.land.z=odSea_slap(k);
  return o;
 }
 if(i<${seaCells+landCells}u){
  ${islesVertex}
 }
 // Close the far side and bottom of the ocean behind the hull. A ray
 // below the surface never reaches the daytime sky through a breach.
 if(i<${seaCells+landCells+5}u){
  let face=i-${seaCells+landCells}u;
  let corner=q*2.-1.;
  var rel=corner*1900.;
  var depthBelow=720.;
  if(face<4u){
   let side=select(-1.,1.,(face&1u)!=0u);
   rel=select(vec2f(corner.x,side),vec2f(side,corner.x),face>=2u)*1900.;
   depthBelow=q.y*720.;
  }
  let p=camera.at.xz+rel;
  o.at=vec3f(p.x,odMean(p,trim)-depthBelow,p.y);
  o.land.w=3.;
  return o;
 }
 if(i<${washStart}u){
  let boatCell=i-${yachtStart}u;
  ${sloopVertex}
 }
 if(i<${tenderStart}u){
  let bowCell=i-${washStart}u;
  ${bowVertex}
 }
 // Two unoccupied launches run outside the playable shipping lane.
 // The last 130 panels follow the path travelled by the propellers, so
 // the inner and outer arms of the wake have different turning radii.
 if(i<${fillStart}u){
  let tender=i-${tenderStart}u;
  let other=tender>=${tenderCells}u;
  let panel=tender%${tenderCells}u;
  let centre=select(vec2f(-344.,-125.),vec2f(302.,58.),other);
  let radius=select(vec2f(60.,58.),vec2f(63.,81.),other);
  let speed=select(.184,-.137,other);
  let angle=t*speed+select(.52,1.07,other);
  let spray=panel>=112u;
  let tail=max(0.,f32(panel)-112.);
  let strip=select(0.,(floor(tail/5.)+q.x)/26.,spray);
  let age=strip*6.17;
  let phase=angle-speed*age;
  let cs=vec2f(cos(phase),sin(phase));
  let xz=centre+cs*radius;
  let nose=normalize(vec2f(-cs.y,cs.x)*radius)*sign(speed);
  let along=normalize(vec3f(nose.x,-trim.y*nose.x+trim.z*nose.y,nose.y));
  let sky=normalize(vec3f(trim.y,1.,-trim.z));
  let beam=cross(along,sky);
  let mid=vec3f(xz.x,odMean(xz,trim),xz.y);
  if(spray){
   let offset=((f32((panel-112u)%5u)+q.y)*.4-1.)*(2.55+10.6*strip);
   let swim=-3.42+.61*sin(t*4.-strip*27.)*(1.-strip);
   let pt=mid+beam*offset+along*swim;
   let heave=odSwell(pt.xz,t).x*(1.-smoothstep(23.,108.,length(camera.at.xz-pt.xz)));
   o.at=pt+sky*(.033+heave+.047*(1.-strip));
   o.land=vec4f(strip,offset,angle,8.);
   return o;
  }
  var pt=vec3f(0.);
  var paint=vec3f(.99,.964,.92);
  if(panel<72u){
   let band=panel/8u;
   let st=(f32(panel%8u)+q.x)*.125;
   let stem=pow(st,3.28);
   let halfBeam=(1.-stem)*(1.69+.83*st);
   let sheer=1.14+.43*stem+.07*cos(st*6.2831853);
   let tier=band/2u;
   let rail=array<f32,5>(-.86,.12,.34,.82,1.);
   let widths=array<f32,5>(.51,.83,.89,1.,.983);
   let low=min(3u,tier);let high=low+1u;
   let height=select(mix(rail[low],rail[high],q.y)*sheer,sheer,band==8u);
   let width=select(mix(widths[low],widths[high],q.y),.983,band==8u);
   let side=select(select(-1.,1.,(band&1u)==0u),q.y*2.-1.,band==8u);
   pt=vec3f(mix(-6.42,7.73,st)-stem*(1.-height/sheer)*.86,height,side*halfBeam*width);
   if(tier==0u){paint=vec3f(.006,.024,.045);}
   if(tier==1u){paint=vec3f(.025,.107,.179);}
   if(tier==3u){paint=vec3f(.81,.869,.895);}
   if(tier==4u){paint=vec3f(.808,.493,.265);}
  }else if(panel<104u){
   // Pilothouse, swept windshield and a two-tier hardtop.
   let a=(f32((panel-72u)%8u)+q.x)*.7853982;
   let tier=(panel-72u)/8u;
   let h0=array<f32,5>(1.02,1.72,2.78,3.02,3.11);
   let span=array<f32,5>(1.,.991,.805,.853,0.);
   let h=mix(h0[tier],h0[tier+1u],q.y);
   let b=mix(span[tier],span[tier+1u],q.y);
   let side=vec2f(cos(a),sin(a));
   let shape=sign(side)*pow(abs(side),vec2f(.46));
   pt=vec3f(3.83*b*shape.x-.42-.29*(h-1.),h,1.52*b*shape.y);
   paint=select(vec3f(1.24,1.24,1.17),vec3f(.006,.039,.074),tier==1u);
  }else if(panel<108u){
   let a=(f32(panel-104u)+q.x)*1.5707963;
   pt=vec3f(-1.73+.096*cos(a),3.05+1.52*q.y,.096*sin(a));
   paint=vec3f(.19,.22,.241);
  }else if(panel==108u){
   pt=vec3f(-6.42,mix(-.75,1.25,q.y),mix(-1.64,1.64,q.x)*(.53+.47*q.y));
  }else if(panel==109u){
   pt=vec3f(-1.72,4.28+.136*q.y,mix(-.81,.81,q.x));
  }else{
   let side=select(-1.,1.,panel==111u);
   pt=vec3f(mix(-5.9,4.59,q.x),1.22+.07*q.y,side*(1.63+.14*sin(q.x*3.14)));
   paint=vec3f(.025,.081,.134);
  }
  let swell=odSwell(xz,t);
  let pitch=.059+.026*sin(t*2.4+cs.x)+dot(swell.yz,nose)*.24;
  let heel=sign(speed)*.058;
  let heave=swell.x*.72+.063*sin(t*3.+cs.y);
  o.at=mid+along*pt.x+sky*(pt.y+heave+pitch*pt.x-heel*pt.z)+beam*pt.z;
  o.land=vec4f(paint,7.);o.ride=vec4f(pt,f32(panel));
  return o;
 }
 // Fill only the ship's flooded rooms. The same level as the swimmer
 // uses is evaluated per vertex, leaving the exterior ocean uninterrupted.
 if(odSea_flood(k)>0.&&i<${fillStart+64*16}u){
  let cell=i-${fillStart}u;
  let p=(vec2f(vec2u(cell%16u,cell/16u)+ij)-vec2f(8.,32.))*vec2f(3.75,5.75);
  let level=max(-12.,odMean(p,trim)-12.*(1.-odSea_flood(k)));
  o.at=vec3f(p.x,level,p.y);
  o.land.w=-1.;
  return o;
 }
 if(trim.x>1.&&odSea_flood(k)>0.&&i<${fillStart+64*16+overwashCount}u){
  let waterCell=i-${fillStart+64*16}u;
  ${overwashVertex}
 }
 // Four strips on each side of the actual waterline. Contact travels
 // from the dropped end of the keel to the raised end in 0.15 seconds.
 let slap=odSea_slap(k);
 if(slap>0.&&slap<2.7){
  let extra=select(0u,1024u+select(0u,${overwashCount}u,trim.x>1.),odSea_flood(k)>0.);
  let first=${fillStart}u+extra+select(0u,224u,abs(o.ride.w)>.25);
  if(i>=first){
   let id=i-first;
   let hand=select(-1.,1.,(id&1u)==0u);
   let band=id/2u;
   let seed0=fract((f32(id)+3.73)*vec4f(.1031,.1079,.1967,.1711));
   let sh=seed0+dot(seed0,seed0.wzxy+33.33);
   let seed=fract((sh.xxyz+sh.yzzw)*sh.zywx);
   let curtain=id<384u;
   let u=select(seed.x,(f32(band%48u)+q.x)/48.,curtain);
   let height=select(1.,(f32(band/48u)+q.y)*.25,curtain);
   let a=(u-.5)*2.;
   let side=1.-.76*a*a*a*a;
   let rib=sin(18.6*u+hand)+.43*sin(36.*u+3.11*hand)+.79*sin(91.3*u-3.14*hand);
   let age=slap-.15*u-.034*a*a-select(.04+.33*seed.y*seed.y,.0,curtain);
   let t0=max(0.,age);
   let thrust=(.87+.21*hand)*(.82+.18*side);
   let vy=select(3.9+7.81*seed.z,5.76+.51*hand+.91*rib,curtain)*thrust;
   let lift=max(0.,t0*(vy-4.905*t0));
   let speed=select(1.95+5.55*seed.w,3.33+.67*rib,curtain);
   let outDist=1.96*side+speed*t0*(.28+.84*height)+.24*sin(height*3.14159)+.24*height*rib;
   let strike=odTenderStrike(trim);
   let beam=normalize(vec2f(1.,-strike.z));
   let keel=vec2f(-beam.y,beam.x);
   let spot=strike.xy+beam*(1.38*t0+hand*outDist)+keel*(a*(6.42+t0*(1.74+.6*height))+.19*hand*side);
   if(curtain){
    let y=odMean(spot,trim)+odSwell(spot,t).x;
    let h=(height+.07*sin(10.*height+u*83.)*height)*lift-.16*(1.-height);
    o.at=vec3f(spot.x,y+h,spot.y);
    o.land=vec4f(u,height,lift,14.);
    o.ride=vec4f(age,hand,0.,0.);
    return o;
   }
   let uv=q*2.-1.;
   let velocity=beam*(1.38+1.12*hand*speed)+keel*(2.34*a);
   let launch=spot-velocity*t0;
   let y=odMean(spot,trim)+odSwell(launch,t-t0).x;
   let v3=vec3f(velocity.x,vy-9.81*t0-dot(velocity,vec2f(trim.y,-trim.z)),velocity.y);
   let dir=vec2f(dot(v3,camera.right),dot(v3,camera.up));
   let axis=dir*inverseSqrt(max(.0001,dot(dir,dir)));
   let flecks=seed.w>.43;
   let r=select(.022+.053*seed.z,.12+.26*seed.y,flecks)*smoothstep(.01,.43,lift);
   let off=axis*uv.y*select(1.86,1.14,flecks)+vec2f(-axis.y,axis.x)*uv.x;
   o.at=vec3f(spot.x,y+lift,spot.y)+r*(off.x*camera.right+off.y*camera.up);
   o.land=vec4f(uv,seed.z,select(2.,1.8,flecks));
   return o;
  }
 }
 ${wakeVertex}
}
// Strake heights and offsets follow od/hull.js. The short rise at the
// boot stripe accounts for the sheer of the first three painted bands.
fn odForeRake(h:f32)->f32{
 var rake=9.1;
 if(h< -.3){
  rake=9.1-.9*clamp((-.3-h)/1.7,0.,1.)-1.9*clamp((-2.-h)/1.5,0.,1.)
      -.8*clamp((-3.5-h)/2.5,0.,1.)+.5*clamp((-6.-h)/2.55,0.,1.)
      +3.*clamp((-8.55-h)/1.85,0.,1.)+6.*clamp((-10.4-h)/1.6,0.,1.)
      +12.*clamp((-12.-h)/.5,0.,1.);
 }else{
  rake=9.1+.05*clamp((h+.3)/.6,0.,1.)-.5*clamp((h-.3)/3.2,0.,1.)
      -1.45*clamp((h-3.5)/3.,0.,1.)-1.9*clamp((h-6.5)/2.5,0.,1.)
      -5.3*clamp((h-9.)/6.,0.,1.);
 }
 return rake;
}
fn odForeFlare(h:f32)->f32{
 let stripe=clamp(min((h-.27)/1.1,(3.5-h)/1.95),0.,1.);
 return clamp(min((h-1.55)/13.45,(27.-h)/12.),0.,1.)+.06*stripe;
}
fn odStemZ(h:f32)->f32{
 return -182.+odForeRake(h)+5.58*odForeFlare(h);
}
// Sample the bow and stern stations of the actual shell. The bottom
// narrows below the waterline. Leave the hollow ship to its own flooding.
fn odHull(p:vec3f)->f32{
 let x=abs(p.x);
 if(x>44.||abs(p.z)>200.||p.y< -12.5||p.y>46.){return 100.;}
 let z=p.z;
 let h=p.y;
 var width=29.;
 var end=abs(z)-182.;
 if(z< -101.){
  // Squared rake and 1.6-power flare evaluated at the eight frames.
  let rake=odForeRake(h);
  let flare=odForeFlare(h);
  let z0=-182.+rake+5.58*flare;
  let z1=-178.+.903673*rake+4.734813*flare;
  let z2=-171.+.746837*rake+3.385120*flare;
  let z3=-162.+.567139*rake+1.913070*flare;
  let z4=-152.+.396433*rake+.679843*flare;
  let z5=-141.+.243865*rake;
  let z6=-130.+.128182*rake;
  let z7=-116.+.034294*rake;
  width=3.8*clamp((z-z0)/(z1-z0),0.,1.)+6.*clamp((z-z1)/(z2-z1),0.,1.)
    +6.2*clamp((z-z2)/(z3-z2),0.,1.)+5.4*clamp((z-z3)/(z4-z3),0.,1.)
    +3.8*clamp((z-z4)/(z5-z4),0.,1.)+2.2*clamp((z-z5)/(z6-z5),0.,1.)
    +1.2*clamp((z-z6)/(z7-z6),0.,1.)+.4*clamp((z-z7)/(-101.-z7),0.,1.);
  end=z0-z;
 }
 if(z>143.){
  let setback=mix(14.,5.68,smoothstep(-9.,0.,h))*(1.-smoothstep(-1.,11.,h));
  let aft=z+setback*clamp((z-143.)/(39.-setback),0.,1.);
  width-=.2*clamp((aft-143.)/15.,0.,1.)+.7*clamp((aft-158.)/10.,0.,1.)
    +1.6*clamp((aft-168.)/6.,0.,1.)+2.5*clamp((aft-174.)/4.,0.,1.)
    +4.5*clamp((aft-178.)/3.,0.,1.)+4.5*clamp(aft-181.,0.,1.);
  end=aft-182.;
 }
 width*=mix(.55,1.,smoothstep(-13.2,-6.8,h));
 let steel=max(x-width,end);
 // Starboard loading well connects to open sea through the shell.
 let bay=min(p.x-17.7,13.-abs(z-112.));
 return max(steel,min(bay,9.-h));
}
// Both the seabed and the internal reflection at the surface tend
// towards this same water colour over distance. A shaft is a plane
// through the refracted sun, so it keeps that direction as the hull rolls.
fn odSeaVeil(ray:vec3f,water:vec4f,up:vec3f)->vec3f{
 let below=max(0.,odMean(camera.at.xz,water.xyz)-camera.at.y)*up.y;
 let sun=normalize(mix(up,odLagoonSun(water.xyz),.747));
 let across=normalize(cross(up,sun));
 let into=cross(sun,across);
 let slope=dot(ray,up);
 let light=clamp(dot(ray,sun),0.,1.);
 let rayU=dot(ray,across);let rayV=dot(ray,into);
 let angle=rayU/(.52+abs(rayV));
 let drift=camera.at.xz*.115+vec2f(.29,-.21)*water.w;
 let shafts=cloudN(vec2f(14.86*angle,rayV*.5)+drift*.26);
 let wisps=cloudN(vec2f(64.7*angle+shafts*2.1,rayV*1.74)+drift);
 let beam=smoothstep(.23,.87,.64*shafts+.36*wisps);
 let fog=mix(vec3f(.00023,.009,.041),vec3f(.002,.162,.232),smoothstep(-.82,.43,slope));
 let haze=fog*(.72+.43*beam)+vec3f(.017,.161,.191)*light*light*beam;
 return haze*exp(-.052*below)*(1.-.91*nightfall());
}
${islesSurface}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.at;
 let up=normalize(vec3f(c.sea.y,1.,-c.sea.z));
 if(c.land.w>13.5){
  if(c.land.z<.012||p.x<29.05||camera.at.y<odMean(camera.at.xz,c.sea.xyz)-.12){discard;}
  // Carry the bubbly veil along the sheet, then let it open into
  // scattered lace and droplets as its upper edge loses momentum.
  let uv=vec2f(c.land.x*16.+c.ride.y*4.,c.land.y*2.9-2.33*c.ride.x);
  let eddy=cloudN(uv);
  let fleck=cloudN(uv*4.37+2.61*eddy);
  let bubbles=cloudN(uv*17.63+fleck*1.74);
  let milk=.33*eddy+.38*fleck+.29*bubbles;
  let fade=.09*(1.-smoothstep(.01,.53,c.land.z));
  if(milk<.238+.342*c.land.y+.43*smoothstep(.17,1.37,c.ride.x)+fade){discard;}
  // The raised lip sees the warm beam before the blue recesses do.
  let tone=mix(vec3f(.038,.183,.304),vec3f(1.49,1.39,1.23),smoothstep(.37,.91,milk+.115*c.land.y+.17*(bubbles-.48)));
  return vec4f(tone*(1.-.86*nightfall()),1.);
 }
 if(c.land.w>8.5){
  ${overwashSurface}
 }
 if(c.land.w>6.5){
  if(camera.at.y<odMean(camera.at.xz,c.sea.xyz)-.12){discard;}
  let sun=odLagoonSun(c.sea.xyz);
  let night=1.-.922*nightfall();
  if(c.land.w>7.5){
   let age=c.land.x;
   let w=abs(c.land.y);
   let streak=cloudN(vec2f(age*44.+c.sea.w*1.7,w*.93));
   let bead=cloudN(vec2f(age*126.+streak*1.28,w*3.18+c.land.z));
   let chip=cloudN(vec2f(age*371.+bead*2.99,c.land.y*9.69+streak*2.77));
   let curl=abs(w-(1.68+8.74*age)+1.72*(streak-.5)+.76*(bead-.5));
   let boil=1.-smoothstep(.27,1.87+4.11*age,w);
   let arm=1.-smoothstep(.24,1.37+2.4*age,curl);
   let froth=clamp(.83*boil+arm,0.,1.)*(1.-smoothstep(.02,1.,age));
   let lace=1.-smoothstep(.012,.15,abs(bead+.26*(chip-.5)-.48));
   let air=.48*streak+.29*bead+.38*chip+.29*lace;
   if(.81*froth+air<1.04){discard;}
   let milk=mix(vec3f(.035,.195,.314),vec3f(1.62,1.54,1.41),smoothstep(.92,1.69,.76*froth+air));
   return vec4f(mix(milk,aerial(milk,p),.62)*night,1.);
  }
  let lit=vec3f(.41,.52,.69)+max(0.,dot(c.normal,sun))*vec3f(1.26,1.11,.94)*sunlightPower();
  let q=c.ride.xyz;
  let panel=c.ride.w;
  let view=normalize(camera.at-p);
  var colour=c.land.xyz*lit;
  if(panel>=80.&&panel<88.){
   let paneGap=abs(fract(.66*q.x+.08*q.y)-.5);
   let mullion=1.-smoothstep(.017,.052,paneGap);
   let glint=pow(max(0.,dot(reflect(-view,c.normal),sun)),43.);
   let glass=mix(vec3f(.004,.022,.047),vec3f(.026,.113,.156),smoothstep(1.71,2.88,q.y));
   colour=mix(glass+glint*vec3f(1.51,1.32,1.06),lit*.65,mullion);
  }else if(panel<64.){
   let belt=1.-smoothstep(.012,.032,abs(q.y-.814-.007*q.x*q.x));
   let port=length(vec2f(2.8*(fract(q.x*.65)-.5),7.2*(q.y-.611)));
   let roundel=(1.-smoothstep(.72,1.,port))*(1.-smoothstep(3.47,4.62,abs(q.x)));
   colour=mix(colour,vec3f(.009,.051,.099),max(belt,roundel));
   colour*=.64+.48*smoothstep(-.14,1.1,q.y);
  }else if(panel<72.){
   let plank=smoothstep(.032,.098,abs(fract(7.63*q.z)-.5));
   let shadow=1.-smoothstep(.82,1.13,length(vec2f((q.x+1.17)*.205,q.z*.612)));
   colour*=.38+.53*plank-.28*shadow;
  }
  return vec4f(mix(colour,aerial(colour,p),.34)*night,1.);
 }
 if(c.land.w>4.5){
  ${bowSurface}
 }
 if(c.land.w>3.5){
  ${sloopSurface}
 }
 if(c.land.w>2.5){
  let dir=normalize(p-camera.at);
  let look=dot(dir,up);
  let beneath=max(0.,odMean(camera.at.xz,c.sea.xyz)-camera.at.y)*up.y;
  let haze=odSeaVeil(dir,c.sea,up);
  if(look>-.064||beneath>=26.){return vec4f(haze,1.);}
  let reach=max(.2,25.5-beneath)/max(.08,-look);
  if(reach>85.){return vec4f(haze,1.);}
  let flat=camera.at.xz+dir.xz*reach;
  let bank=cloudN(flat*.075);
  let bed=flat-dir.xz*(1.6*bank/max(.18,-look));
  let head=odWind(bed*.285+bank);
  let rock=odWind(bed*1.17+head.x*1.36);
  let grit=cloudN(bed*3.21+rock.x);
  let crest=dot(head.yz+.57*rock.yz,vec2f(.46,-.29));
  let reef=smoothstep(.337,.634,.47*head.x+.24*rock.x+.29*bank);
  let coral=mix(vec3f(.001,.019,.036),vec3f(.028,.158,.119),.4*rock.x+.6*grit);
  let sand=mix(vec3f(.017,.205,.195),vec3f(.069,.401,.375),.56*grit+.44*rock.x);
  let floorColour=mix(sand,coral,reef)*clamp(.93+.53*crest,.29,1.58);
  let beam=sin(vec3f(bed.x*2.62,bed.y*3.81,bed.x*1.79-bed.y*2.21)+vec3f(head.x*4.2,rock.x*1.63,head.x*2.16+rock.x*1.8)+c.sea.w*vec3f(.63,-.79,.39));
  let peak=max(beam.x,max(beam.y,beam.z));
  let second=beam.x+beam.y+beam.z-peak-min(beam.x,min(beam.y,beam.z));
  let ripple=1.-smoothstep(.02,.191,peak-second);
  let bedLight=(.73+.72*ripple+.36*grit)*exp(-.038*beneath)*(1.-.89*nightfall());
  let clarity=(1.-smoothstep(13.5,71.5,reach))*(1.-smoothstep(21.,26.,beneath));
  return vec4f(mix(haze,floorColour*bedLight,clarity),1.);
 }
 if(c.land.w>1.5){
  ${wakeMist}
 }
 if(c.land.w>.5){
  if(camera.at.y<odMean(camera.at.xz,c.sea.xyz)-.12){discard;}
  return vec4f(odCliff(c,up,c.normal),1.);
 }
 var hull=odHull(p);
 // The open loading well extends beneath both dry service wings.
 // Reveal sea through a breached slab only, using the same cut masks
 // as the steel finish. The interior flood plane stays independent.
 if(hull< -.08&&c.land.w> -.5&&p.x>17.7&&p.x<29.&&p.z>95.3&&p.z<131.7&&
    p.y<9.&&odFrames[47].z>.5&&odCutDamage(vec3f(p.x,.65,p.z),0u,true,true)<0.&&
    odCutDamage(vec3f(p.x,.025,p.z),0u,true,true)<0.){
  hull=min(p.x-17.7,min(p.z-95.3,131.7-p.z));
 }
 if(c.land.w< -.5){
  if(hull>= -.075){discard;}
  let ft=c.sea.w;
  let beam=seaGrain(p.xz*.71+ft*.38);
  let ph=vec4f(1.76,-2.95,6.4,-9.1)*p.x+vec4f(3.21,2.14,-5.3,-7.8)*p.z-vec4f(2.61,3.4,5.2,6.9)*ft+beam*2.12;
  let wv=cos(ph)*vec4f(.032,.024,.014,.009);
  let slp=vec2f(dot(wv,vec4f(.48,-.81,.77,-.76)),dot(wv,vec4f(.88,.59,-.64,-.65)));
  let nIn=normalize(up-vec3f(slp.x,0.,slp.y));
  let view=normalize(camera.at-p);
  let nv=clamp(abs(dot(view,nIn)),.02,1.);
  let sheen=seaSchlick(nv);
  let trans=seaTransmission(clamp(1.2-hull*.35,.4,9.)/max(.4,nv));
  let depthLight=mix(vec3f(.003,.046,.072),vec3f(.024,.31,.38),smoothstep(-6.,43.,p.y));
  let caust=1.-smoothstep(.02,.26,abs(sin(p.x*3.4+p.z*2.1+ft*1.4)-sin(p.z*4.1-p.x*2.6-ft*1.1)));
  let roomSun=odLagoonSun(c.sea.xyz);
  let nl=clamp(dot(nIn,roomSun),0.,1.);
  let glint=seaGGX(nIn,view,roomSun,nv,nl,.065)*smoothstep(2.,28.,p.y)*(1.-nightfall());
  let body=(depthLight*(.72+.34*beam)+vec3f(.018,.14,.13)*caust*trans*smoothstep(0.,30.,p.y));
  let water=mix(body,vec3f(.21,.41,.48),sheen)+glint*vec3f(.95,.88,.75)*1.4;
  let foamMask=(1.-smoothstep(.05,.92,-hull))*(.45+.55*seaGrain(p.xz*3.8-ft*.6));
  let foamCol=mix(vec3f(.18,.34,.43),vec3f(.56,.68,.74),clamp(nl+.35*beam,0.,1.));
  return vec4f(mix(water,foamCol,.64*foamMask),1.);
 }
 if(hull< -.08){discard;}
 let t=c.sea.w;
 let delta=camera.at-p;
 let dist=max(.001,length(delta));
 let eye=delta/dist;
 let uv=p.xz;
 // Project a pixel back onto the mean plane. Foreshortening matters
 // most for riders, with a large swath of open sea in just a few rows.
 let seaFootprint=dist/(696.*max(.022,abs(dot(eye,up))));
 let atScale=max(smoothstep(18.,126.,dist),smoothstep(.23,1.96,seaFootprint));
 let motion=odWind(uv*.078);
 let current=motion.x;
 let gust=odWind(vec2f(.069*uv.x-.057*uv.y,.173*uv.y+.143*uv.x)+vec2f(-.061,.028)*t+.88*current+.447*motion.yz);
 let breakers=gust.x;
 let wobble=(vec2f(current,breakers)-.5)*vec2f(5.2,7.6);
 let sw=odSwell(uv+wobble*(.21+.79*atScale),t);
 var trade=vec4f(0.);
 if(dist<131.){
  let reach=smoothstep(26.2,47.,max(abs(p.x),abs(p.z)-147.));
  let observer=select(1.,smoothstep(1.6,7.6,length(delta.xz)),c.land.y>0.);
  trade=odTradeSea(uv,t)*reach*observer*(1.-smoothstep(44.,131.,dist))*(1.-smoothstep(.31,1.93,seaFootprint));
 }
 let drift=uv-vec2f(.27,.61)*t;
 let wind=odWind(vec2f(.218*drift.x+.135*drift.y,.575*drift.y-.36*drift.x)+.71*gust.x+.374*gust.yz);
 let eddy=wind.x;
 // The small-scale normals lie across the wind. Filter them on the
 // horizon, retaining the much larger swells at the foot of each island.
 let ripples=vec2f(.051*wind.y-.064*wind.z,.032*wind.y+.102*wind.z);
 let rollers=vec2f(.031*gust.y+.037*gust.z,-.026*gust.y+.045*gust.z);
 let sloped=rollers*(1.-.865*smoothstep(1.18,7.6,seaFootprint))+
             ripples*(1.-smoothstep(.32,2.83,seaFootprint));
 let wave=vec4f(sw.x+trade.x,mix(sw.yz,sloped,atScale*.989)+trade.yz,
    mix(sw.w,1.41*(gust.x-.5)+.77*(wind.x-.5),atScale*.992)+.46*trade.w);
 var chop=vec2f(0.);
 var speck=eddy;
 if(dist<270.){
  let wr=cloudN(drift*vec2f(.85,1.74)+2.7*eddy);
  let crossSea=cloudN(vec2f(uv.x*1.31-uv.y*.83,uv.x*.52+uv.y*2.31)+vec2f(.54,-.93)*t);
  let phase=vec4f(2.1,-3.45,6.31,11.3)*uv.x+vec4f(2.73,5.16,8.7,-15.8)*uv.y-
            vec4f(5.83,7.8,10.2,13.8)*t+vec4f(4.2*eddy,3.15*wr,4.5*crossSea,4.2*wr);
  let rip=cos(phase)*(1.+.51*sin(phase))*(1.-smoothstep(vec4f(76.,48.,24.,11.),vec4f(270.,175.,101.,48.),vec4f(dist)));
  chop=vec2f(dot(rip,vec4f(.032,-.027,.021,.015)),dot(rip,vec4f(.045,.044,.028,-.021)));
  speck=cloudN(drift*vec2f(3.97,7.1)+vec2f(crossSea,wr));
  chop+=(vec2f(wr,crossSea)-.5)*.127*(1.-smoothstep(50.,230.,dist));
  chop+=vec2f(speck-.5,wr-.5)*.117*(1.-smoothstep(7.,53.,dist));
 }
 chop*=1.-smoothstep(.091,1.62,seaFootprint);
 // Looking up from under the sea, Snell's window closes into a
 // moving mirror at grazing angles. The outer horizon fades into haze.
 if(dot(eye,up)<-.0001){
  let slope=wave.yz+chop;
  let n=normalize(up-vec3f(slope.x,0.,slope.y));
  let outward=refract(-eye,-n,1.3332);
  let fog=odSeaVeil(-eye,c.sea,up);
  let inside=clamp(dot(-eye,n),0.,1.);
  let through=smoothstep(.64,.76,inside);
  let backlight=max(0.,dot(outward,odLagoonSun(c.sea.xyz)));
  let refracted=odLagoonSky(odWorldDir(outward,c.sea.xyz),1.81)*vec3f(.211,.59,.701)
              +vec3f(1.73,1.92,1.78)*pow(backlight,83.);
  let rim=1.-smoothstep(.018,.095,abs(inside-.666));
  let reflected=vec3f(.002,.066,.111)*(.43+.58*current+.66*wave.w+.39*speck);
  let window=mix(reflected,refracted,through)+vec3f(.008,.128,.19)*rim;
  let clarity=exp(-dist*.035)*(1.-.91*nightfall());
  return vec4f(mix(fog,window,clarity),1.);
 }
 ${wakeSurface}
 // Only a high, forward-leaning gravity crest can spill. Track the
 // travelling swell itself even after distant ripple slopes are filtered.
 let capHead=.44*sw.w+3.08*sw.x+.078*trade.w+.2*(breakers-.5)+.157*(eddy-.5);
 if(capHead>.765&&seaFootprint<2.15){
  let capTear=(speck-.5)*(1.-smoothstep(.037,.29,seaFootprint));
  let capSide=sw.z+.36*sw.y+.136*trade.z-.018+.009*(eddy-.5)+.005*capTear;
  // The lip stays narrow. A much fainter fringe trails its lee side.
  let capRoll=1.-smoothstep(.0015,.0105+.0035*seaFootprint,abs(capSide));
  let capLee=1.-smoothstep(.005,.027,abs(capSide+.011));
  let capAir=smoothstep(.295,.77,.6*eddy+.4*current+.62*capTear+.26*(breakers-.5));
  let capFade=smoothstep(.765,1.068,capHead)*(1.-smoothstep(.32,2.15,seaFootprint));
  foam=max(foam,capFade*(.85*capRoll+.15*capLee)*(.123+.877*capAir));
 }
 // Disturbed water starts at the waterline, not the vessel centre.
 // Two irregular pressure fronts move outward past a fading air pocket.
 if(c.land.z>0.&&abs(p.x-36.)<35.&&abs(p.z+9.)<40.){
  let strike=odTenderStrike(c.sea.xyz);
  let beam=normalize(vec2f(1.,-strike.z));
  let keel=vec2f(-beam.y,beam.x);
  let local=p.xz-strike.xy;
  let along=dot(local,keel);
  let u=clamp(.5+along/12.84,0.,1.);
  let a=2.*u-1.;
  let age=c.land.z-.15*u-.034*a*a;
  if(age>0.){
   let rel=vec2f(dot(local,beam)-.89*age,along);
   let edge=length(vec2f(rel.x,max(0.,abs(rel.y)-4.55)))-1.91;
   let flow=1.38*(eddy-.5)+.71*(speck-.5)+.42*(breakers-.5);
   let d=edge+flow-3.82*age;
   let front=1.-smoothstep(.17,1.21+.27*age,abs(d));
   let back=1.-smoothstep(.04,.73+.14*age,abs(d+1.49+.43*age));
   let frothBed=(1.-smoothstep(-.14,1.91,d))*(1.-smoothstep(1.88,7.18,edge+flow));
   let filaments=cloudN(p.xz*2.34+vec2f(.41,-.76)*age+2.63*speck);
   let air=clamp(.35+.49*current+.43*(speck-.5)+.51*(eddy-.5)+.95*(filaments-.5),.03,1.21);
   let boil=max(front*.92+back*.46,frothBed*(1.-smoothstep(.34,4.91,age)));
   foam=max(foam,boil*air*smoothstep(0.,.12,age)*(1.-smoothstep(1.21,7.,age)));
  }
 }
 ${lagoonSurface}
}
`;
