import {xr,mountTube} from './games/headset.js';
import {rescueShading} from './games/rescueGrip.js';
import {currentLauncher} from './games/arsenal.js';
import {spring} from './games/breech.js';
import {state as s} from './state.js';
import {lens} from './eye.js';
import {tube,gunLayout,lathe} from './games/tube.js';
// Shoulder-mounted equipment is local to its user. The actual missile
// and its wake live in the world and are visible from every viewpoint.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const attributes=gunLayout;
// The same ring and sight geometry is used at each level of detail.
export function mesh(m,lod){
 tube(m);
 // Machined collars around the focus chamber. Ceramic shoulders
 // surround a recessed conductor, with a larger ring at the muzzle.
 const {turn}=lathe(m,true);
 for(const z of [.422,.469,.516,.666,.797]){
  const r=z>.75?.099:z>.6?.092:.095;
  turn(0,0,[[z-.013,.074,14],[z-.013,r-.005,14],[z-.009,r,14],
   [z-.005,r,14],[z-.004,r-.003,15],[z+.004,r-.003,14],
   [z+.005,r,14],[z+.009,r,14],[z+.013,r-.005,14],[z+.013,.074]],14,20,2,0,true);
 }
}
// The camera-relative shader and the owner must travel together.
// Otherwise a change of street can reduce the metalwork to the
// detail of a distant mesh while it is still a few centimetres away.
const hand=spawn({launcher:false,at:[1,0,0,0],size:[2,2,2]});
const mount=new Float32Array(32);
export const buffers={tubePose:mount};
let rise=0,oldYaw=0,oldPitch=0,lagX=0,lagY=0,shown=false,opened=-10;
export function shoulder(dt){
 const verge=s.zombies&&s.outbreak?s.zVergeDraw||0:0;
 const ready=verge<.19&&(!xr.active||xr.aim&&!s.padPanel)&&!s.hidden&&!s.marinaRide&&!s.scout&&!s.guiding&&!s.blockView&&!s.holdCity&&s.ready&&s.game!==3&&s.tool===0&&!s.playing&&!s.loading&&!s.syncing&&!s.onboard;
 if(shown!==ready)hand.launcher=!!ready;
 const look=lens.eye.look;
 const yaw=Number.isFinite(look.turn)?look.turn:0,pitch=Number.isFinite(look.tilt)?look.tilt:0;
 if(!ready){
  oldYaw=yaw;oldPitch=pitch;rise=0;lagX=lagY=0;
  if(shown){mount[0]=0;gpu.writeBuffer(mount);shown=false;}
  return;
 }
 const p=lens.at,holder=hand.at;
 const tracked=mountTube(mount,p);
 const x=tracked?mount[16]:p.x,y=tracked?mount[17]:p.y,z=tracked?mount[18]:p.z;
 if(holder.x!==x||holder.y!==y||holder.z!==z){
  holder.x=x;holder.y=y;holder.z=z;
 }
 const ease=me?.reduceMotion?0:1;
 const zoom=Number.isFinite(s.zoom)?Math.max(0,Math.min(1,s.zoom)):0;
 if(!shown||!Number.isFinite(rise+lagX+lagY)){
  opened=time.now;rise=lagX=lagY=0;oldYaw=yaw;oldPitch=pitch;
 }
 // A guest may first see the equip and the rocket in the same draw.
 // Start the raise at the confirmed selection, leaving recoil on the
 // local shot clock. A second draw must not rewind the shoulder.
 if(s.zombies&&s.outbreak&&Number.isFinite(s.zLauncherDraw)&&s.zLauncherDraw>=0){
  opened=time.now-s.zLauncherDraw;rise=Math.min(1,s.zLauncherDraw*5.97);
  s.zLauncherDraw=undefined;
 }
 dt=Number.isFinite(dt)?Math.max(0,Math.min(.095,dt)):0;
 rise=Math.min(1,Math.max(rise+dt*5.97,(time.now-opened)*5.97));
 const clamped=q=>Math.max(-.047,Math.min(.047,q));
 const lag=Math.exp(-dt*14);
 lagX=lag*lagX+clamped(yaw-oldYaw)*.21;lagY=lag*lagY+clamped(pitch-oldPitch)*.176;
 oldYaw=yaw;oldPitch=pitch;shown=true;
 const u=Number.isFinite(s.ignition)?Math.max(0,time.now-s.ignition):10;
 const k=u<.53?(1-.64*Math.exp(-u*129))*Math.exp(-u*17):0;
 const reload=u<.594?Math.sin(Math.max(0,(u-.186)/.408)*3.14159)**2:0;
 const raise=Math.max((1-rise)**2,(verge/.19)**2)*ease;
 // The front post settles on the sight line even while running or
 // turning. Recoil and the moving breech still use the shot clock.
 const bob=(1-zoom)*ease;
 const stride=Number.isFinite(s.bob+s.step)?s.step:0;
 const path=stride?s.bob:0;
 const ox=bob*(.0063*stride*Math.cos(path)+.00165*Math.sin(time.now*1.87)+clamped(lagX));
 const oy=bob*(.0052*stride*Math.sin(2*path)+.00121*Math.sin(time.now*3.18)-clamped(lagY));
 const travel=spring(u);
 const stamp=time.now-(s.diveAt??-10);
 // Push the muzzle below the field of view at the second toe-off.
 // The same launcher then snaps back as the next round chambers.
 const dip=stamp>=0&&stamp<.43?ease*Math.min(1,stamp/.061)*Math.min(1,(.43-stamp)/.245)**2:0;
 // The sprung shoulder pad absorbs the first impulse. It overshoots
 // by a few millimetres as the moving parts drop back onto the catch.
 const settle=u<.36?Math.sin(38*u)*Math.exp(-12.7*u):0;
 const side=s.rocketYaw===-1?-1:1;
 const power=s.rayLock?.power||0;
 mount[15]=s.rayUntil>time.now?.12+.88*power:0;
 mount[13]=Math.max(0,currentLauncher().code-240);
 mount[0]=1;mount[1]=.229*(1-zoom)+ox+.013*side*settle*bob;mount[2]=-.192+.067*zoom+oy-.196*raise-.039*reload*bob-.22*dip;mount[3]=(-.107*k-.014*settle+.009*travel)*ease;
 // Carry the tube just below the line of sight on the avenue.
 // The same transform feeds the flash. Aiming still seats the stock
 // against the original shoulder, and recoil starts on the shot.
 if(s.game===102&&!xr.active)mount[2]-=.072*(1-zoom);
 mount[4]=(.119*k+.019*settle-.081*reload)*ease*(1-zoom*.66)-.194*raise-.887*dip;
 mount[5]=(-.142*raise+.43*dip+.178*reload-.139*k+.019*side*settle)*bob;
 mount[6]=-travel*.109;mount[7]=u<.375?Math.exp(-19*u)*(me?.reduceFlashing?.16:1):0;
 const fov=Number.isFinite(lens.camera)&&lens.camera>0?lens.camera:1.014;
 mount[8]=Math.min(1.34,Math.tan(.5*fov)/(.556-.19*zoom));
 mount[14]=s.finish|0;mount[9]=Math.min(1,.886*canvas.width/Math.max(1,canvas.height));mount[10]=zoom;mount[11]=s.wait>0?Math.min(1,s.wait/.043):0;
 gpu.writeBuffer(mount);
}
// Where the mouth of the tube is drawn, in the street. The shader
// shrinks the launcher toward the eye. Undo that along the same ray,
// so a flash here is on the mouth at any lens, shape of screen or zoom.
// `mouth` is right, up and ahead of the eye. The flash is drawn there.
export function mouth(){
 if(!shown||xr.active)return null;
 const m=mount,reach=.838-.35,st=Math.sin(m[4]);
 const ahead=reach*Math.cos(m[4])+.35+m[3],carry=ahead*(1-m[10]);
 const side=(-reach*st*Math.sin(m[5])+m[1]*m[9]+.034*m[9]*carry)*m[8];
 const lift=(reach*st*Math.cos(m[5])+m[2]-.015*(1-m[10])-.068*carry)*m[8];
 return [side,lift,ahead];
}
export function muzzle(dx,dy,dz,eye){
 if(xr.active){
  // The walk step can precede the display update. Sample this grip
  // now so the projectile and flash never use the previous hand pose.
  if(!mountTube(mount,eye))return null;
  const reach=.838-.35;
  return {x:mount[16]+mount[28]*reach,y:mount[17]+mount[29]*reach,z:mount[18]+mount[30]*reach};
 }
 const p=mouth();
 if(!p)return null;
 const [side,lift,ahead]=p,flat=Math.hypot(dx,dz)||1,rx=-dz/flat,rz=dx/flat;
 return {x:eye.x+dx*ahead+rx*side-rz*dy*lift,y:eye.y+dy*ahead+flat*lift,z:eye.z+dz*ahead+rz*side+rx*dy*lift};
}
export const shader=`
${rescueShading}
var<storage,read> tubePose:array<vec4f>;
// Compress only the first-person depth, along the original sight ray.
// Keep the rear stock clear of the near plane and the muzzle inside
// the walking capsule. Tracked hands and world-space shots stay physical.
fn equipmentPoint(offset:vec3f,scale:f32)->vec3f{
 let depth=max(0.,dot(offset,camera.forward));
 return camera.at+offset*min(scale,.218/(.156+depth));
}
// THE ARMORY's finishes (armory.js): 1 gilded, 2 ember, 3 arctic, 4 neon, 5 chrome.
fn armoryShell(sk:u32)->vec3f{
 if(sk==1u){return vec3f(.92,.56,.12);}
 if(sk==2u){return vec3f(.012,.01,.009);}
 if(sk==3u){return vec3f(.78,.81,.84);}
 if(sk==4u){return vec3f(.018,.017,.022);}
 if(sk==5u){return vec3f(.62,.64,.67);}
 return vec3f(.095,.102,.057);
}
fn armoryBand(sk:u32)->vec3f{
 if(sk==1u){return vec3f(.012,.012,.012);}
 if(sk==2u){return vec3f(3.2,.85,.08);}
 if(sk==3u){return vec3f(.35,2.1,3.);}
 if(sk==4u){return vec3f(3.,.25,2.);}
 if(sk==5u){return vec3f(.5,.015,.02);}
 return vec3f(.719,.379,.043);
}
fn armoryMetal(sk:u32)->f32{return select(0.,1.,sk==1u||sk==5u);}
struct VertexOutput{at:vec3f,local:vec3f,n:vec3f,props:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let chamber=(tubePose[3].y==4.||tubePose[3].y==10.)&&tubePose[3].x<.5;
 if(!isMainCamera||tubePose[0].x<.5||(v.stockCode.x>13.5&&v.stockCode.x<15.5&&!chamber)){o.at=camera.at-camera.forward;return o;}
 let a=tubePose[0];let b=tubePose[1];let c=tubePose[2];
 let body=v.at+vec3f(0.,0.,.5);o.local=body;
 var p=body+vec3f(0.,0.,select(0.,b.z,v.stockCode.z>.5));
 if(v.stockCode.x>13.5&&v.stockCode.x<15.5){
  let liftRing=smoothstep(.083,.09,length(p.xy))*tubePose[3].w;
  p=vec3f(p.xy*(1.+liftRing*.062),p.z);
 }
 if(tubePose[4].w>.5){
  let handRight=tubePose[5].xyz;
  let handUp=tubePose[6].xyz;
  let barrel=tubePose[7].xyz;
  o.at=tubePose[4].xyz+handRight*p.x+handUp*p.y+barrel*(p.z-.35);
  o.n=handRight*v.steelNormal.x+handUp*v.steelNormal.y+barrel*v.steelNormal.z;
  o.props=vec3f(v.stockCode.xy,select(abs(v.steelNormal.z),-v.stockCode.z,v.stockCode.x>=20.));
  return o;
 }
 let ct=cos(b.x);let st=sin(b.x);let cr=cos(b.y);let sr=sin(b.y);
 let right=camera.right*cr+camera.up*sr;
 let lift=camera.up*cr-camera.right*sr;
 let up=lift*ct-camera.forward*st;
 let along=camera.forward*ct+lift*st;
 o.n=right*v.steelNormal.x+up*v.steelNormal.y+along*v.steelNormal.z;
 // A separate equipment lens keeps a telephoto camera from magnifying
 // the shooter's shoulder. At the shot, the sight is on the bore line.
 let compact=mix(.861,1.,c.z);
 let vpos=right*(p.x*compact)+up*(p.y*compact)+along*(p.z-.35)+camera.forward*(.35+a.w)+camera.right*a.y*c.y+camera.up*(a.z-.015*(1.-c.z));
 let depth=dot(vpos,camera.forward);
 // An off-axis shoulder view leaves the storefront clear at hip
 // height. The sight goes back to the exact optical axis when raised.
 let carry=depth*(1.-c.z);
 let u=vpos-camera.forward*depth+(camera.right*.034*c.y-camera.up*.068)*carry;
 let spot=equipmentPoint(camera.forward*depth+u*c.x,.548);
 o.at=spot;o.props=vec3f(v.stockCode.xy,select(abs(v.steelNormal.z),-v.stockCode.z,v.stockCode.x>=20.));
 return o;
}
// The ink sits on the actual cylinder, measured in millimetres along
// the arc. A scratched inscription can never fight a coincident decal.
fn tubeInk(d:f32,aa:f32)->f32{
 return 1.-smoothstep(-aa,aa,d);
}
fn tubeStamp(base:vec3f,uv:vec2f,aa:f32,coverage:f32)->vec3f{
 let x=(.486-uv.x)*1116.;
 let y=(-.086-uv.y)*1086.;
 let m=abs(x-13.);
 let leg=max(abs(m-10.9)-2.,abs(y)-17.36);
 let bridge=max(max(abs(y-5.4+1.98*m)-3.6,y-6.71),m-10.45);
 let seven=min(max(abs(x-40.7)-10.16,abs(y+15.3)-2.06),
               max(abs(x+.418*y-42.)-2.19,abs(y)-17.37));
 let typeface=tubeInk(min(min(leg,bridge),seven),aa);
 let bars=max(abs(y)-17.37,min(abs(x-68.7)-3.9,abs(x-84.4)-3.9));
 let ivory=mix(base,vec3f(.696,.636,.507),typeface*coverage);
 return mix(ivory,vec3f(.807,.399,.041),tubeInk(bars,aa)*coverage);
}
// The barrel's retaining hoops, recoil slide and hex sockets are much
// smaller than a sun-map pixel. Evaluate their contact in tube space.
fn tubeCrease(z:f32,a:f32)->f32{
 let seal=min(abs(z-.3365)-.009,abs(z-.612)-.010);
 let shell=min(abs(z-.25)-.013,abs(z-.809)-.022);
 let press=min(seal,shell);
 let rail=max(abs(a)-.0095,abs(z-.523)-.073);
 let pedestal=max(abs(a)-.0345,abs(z-.373)-.026);
 let boltZ=min(min(abs(z-.279),abs(z-.479)),abs(z-.612));
 let boltA=min(abs(a+.04877),abs(a-.03831));
 let washer=length(vec2f(boltZ,boltA))-.0082;
 let sideBolt=length(vec2f(min(abs(z-.279),abs(z-.612)),a+.1177))-.0082;
 let gap=min(min(rail,pedestal),min(press,min(washer,sideBolt)));
 return 1.-.762*exp(-max(0.,gap)*140.);
}
fn tubeMaterial(q:vec3f,N:vec3f,at:vec3f,props:vec3f,muzzle:f32)->vec3f{
 let id=u32(props.x+.5);
 let paint=array<vec3f,14>(
  vec3f(.095,.102,.057),vec3f(.023,.023,.022),vec3f(.011,.011,.011),vec3f(.171,.161,.135),
  vec3f(.643,.622,.466),vec3f(.719,.379,.043),vec3f(.482,.034,.017),vec3f(.396,1.68,.639),
  vec3f(5.2,1.3,.08),vec3f(.251,.17,.066),vec3f(.072,.064,.055),vec3f(.056,.052,.049),vec3f(.32,.344,.299),vec3f(.046,.045,.039));
 let canvas=id==10u||id==11u;
 let rubber=id==2u;
 let enamel=id==0u||id==5u;
 let sight=id==13u;
 let bright=id==3u||id==9u||sight;
 let arc=.075*atan2(q.x,q.y+.00001);
 let shell=select(vec2f(q.z,arc),q.xy+vec2f(.377,.023),props.z>.625);
 let uv=select(select(shell,q.xy,sight),props.yz,id>=20u);
 let du=dpdx(uv);let dv=dpdy(uv);let px=max(length(du),length(dv));
 if(id>=20u){
  return kitSurface(at,N,q,id,props.yz,px,vec3f(1.,.39,.102)*muzzle*1.16).xyz;
 }
 let aa=clamp(px*496.,.128,5.5);
 // Powder-coated stock underneath chipped enamel. Most wear follows
 // the direction of the sling. Only the lip of a chip flashes silver.
 let scratch=textureSampleGrad(patinaMap,repeatSampler,uv*1.34+vec2f(.217,.195),4,du*1.34,dv*1.34).rgb;
 let rub=textureSampleGrad(patinaMap,repeatSampler,uv*1.81+vec2f(.274,.074),2,du*1.81,dv*1.81).rgb;
 // The coarse pits and tiny flakes are sampled together. This keeps wear
 // locked to the prop as it moves without hashing every pixel 16 times.
 let grit=textureSampleGrad(patinaMap,repeatSampler,uv*1.71+vec2f(.154,.744),6,du*1.71,dv*1.71).rgb;
 let fleck=clamp((grit.r-.286)*1.57,-.47,.48);
 let coarse=clamp((scratch.g-.311)*2.16+(rub.g-.317)*.961,-.5,.5);
 let flake=clamp(.53+(rub.b-.312)*1.94-(grit.b-.209)*.49,.18,1.);
 let mottled=(scratch.b-.234)*.239+(rub.r-.28)*.439+.136*coarse;
 let score=grainAt(vec2f(uv.x*.134+uv.y*.382,uv.y),894.,px);
 let edge=props.y;
 let scuff=smoothstep(.933,1.07,flake+.184*fleck+.188*score+.143*coarse+.197*edge);
 let scrape=smoothstep(.357,.519,score+.297*fleck-.138*coarse)*(1.-smoothstep(.0005,.0035,px));
 let pit=smoothstep(.966,1.097,flake+.18*fleck-.122*score);
 // Paint the identification band on the shell so a far-side triangle
 // can never break through a second, almost coincident surface.
 let stripe=select(0.,tubeInk(abs(q.z-.678)-.017+.00051*fleck,aa*.001),id==0u);
 let isNuke=tubePose[3].y==10.&&tubePose[3].x<.5;
 // The Nuke's warning enamel has to stay visible even under a
 // polished rocket finish. The Rocket keeps its own finish on return.
 let skin=select(0u,u32(tubePose[3].z+.5),id==0u&&!isNuke);
 let shellPaint=select(paint[min(id,13u)],armoryShell(skin),skin>0u);
 let bandPaint=select(paint[5],armoryBand(skin),skin>0u);
 let finish=mix(shellPaint,min(bandPaint,vec3f(1.)),stripe*(1.-.247*scuff));
 var colour=finish*clamp(1.+mottled+.217*fleck+.13*score,.48,1.51);
 let loadoutId=u32(tubePose[3].y);
 if(!isNuke&&loadoutId>0u&&tubePose[3].x<.5&&(enamel||bright||id==1u)){
  let accent=array<vec3f,4>(vec3f(1.,.196,.019),vec3f(.035,.89,.81),vec3f(1.,.628,.086),vec3f(.81,.32,1.))[min(loadoutId,4u)-1u];
  let base=array<vec3f,4>(vec3f(.48,.042,.011),vec3f(.014,.069,.102),vec3f(.186,.116,.035),vec3f(.083,.024,.185))[min(loadoutId,4u)-1u];
  let phase=fract(q.z*19.+abs(arc)*9.);
  let chevron=(1.-smoothstep(.31,.36,phase))*smoothstep(.44,.45,q.z)*(1.-smoothstep(.59,.60,q.z));
  let bands=1.-smoothstep(.003,.005,abs(abs(q.z-.677)-.024));
  let mark=max(chevron,bands);
  // a bought finish keeps its shell; the loadout's chevrons ride on top of it.
  colour=mix(select(base,colour,skin>0u),accent,select(mark,1.,bright||id==5u))*(1.+.18*fleck+.09*score);
  if(id==1u){colour=mix(vec3f(.018,.021,.026),accent,smoothstep(.73,.95,edge));}
 }
 // Hazard enamel, dark diagonal bands and an inset three-vane stamp.
 // Use shell coordinates so the mark sticks to a moving tracked launcher.
 if(isNuke){
  let amber=vec3f(1.02,.57,.019);
  let black=vec3f(.018,.019,.016);
  if(enamel){
   let coil=fract(q.z*20.+arc*8.);
   let band=1.-smoothstep(.046,.048,abs(q.z-.603));
   let mask=band*(1.-smoothstep(.43,.49,coil));
   colour=mix(amber,black,mask)*(1.+.16*fleck+.07*score);
   let badge=vec2f(q.z-.389,arc+.051);
   let radius=length(badge);
   let theta=atan2(badge.y,badge.x+.000001);
   let vanes=smoothstep(-.09,.09,cos(3.*theta))*smoothstep(.008,.009,radius);
   let ink=max(max(vanes,1.-smoothstep(.005,.006,radius))*(1.-smoothstep(.026,.027,radius)),smoothstep(.030,.031,radius));
   colour=mix(colour,mix(amber,black,ink),1.-smoothstep(.033,.034,radius));
  }else if(bright||id==1u){colour=mix(black,amber,smoothstep(.63,.89,edge));}
 }
 if(loadoutId==4u&&enamel){
  let trace=1.-smoothstep(.0008,.00155,abs(abs(arc+.073)-.009));
  colour+=trace*vec3f(.43,.09,1.46)*(.46+tubePose[3].w)*smoothstep(.33,.36,q.z);
 }
 var occlusion=1.;
 if(enamel){
  let oxide=clamp(.259-scratch.b,0.,.26);
  colour*=vec3f(1.069,.997,.981)+vec3f(.12,-.136,-.12)*oxide;
  let crown=abs(arc+.057);
  let turnLine=abs(fract(q.z*21.+1.73)-.5);
  colour*=1.-.297*tubeInk(crown-.00027,aa*.001)-.126*tubeInk(turnLine-.0053,aa*.021);
  if(id==0u){
   occlusion=tubeCrease(q.z,arc);
   if(!isNuke&&uv.y<-.06&&uv.y>-.133&&q.z>.385&&q.z<.542){
    colour=tubeStamp(colour,uv,aa,clamp(.879+.118*fleck-.17*scuff+.21*coarse,.34,1.));
   }
  }
 }
 let worn=clamp(scuff*.284+scrape*.473+pit*.339+edge*.037,0.,1.);
 if(!canvas&&!rubber){
  let polish=mix(vec3f(.192,.155,.101),vec3f(.391,.37,.319),smoothstep(.347,.719,worn));
  colour=mix(colour,polish,select(worn*.227,worn*.757,enamel));
 }
 if(id==1u&&q.z>.3469&&q.z<.3471&&q.y>.06){
  // Steel screws are flush in the curved heel of the rear sight.
  let r=vec2f(abs(q.x)-.024,q.y-.0794);
  let slot=abs(dot(r,vec2f(.873,.488)));
  let disk=length(r);
  let face=tubeInk(disk-.00274,aa*.001);
  let recess=tubeInk(disk-.00303,aa*.001);
  let rim=smoothstep(.00183,.00282,disk);
  let screw=vec3f(.059,.057,.053)*(1.-.78*tubeInk(slot-.0004,aa*.001))*(1.+rim*(.27+298.*r.y));
  colour=mix(colour,vec3f(.009),recess);
  colour=mix(colour,screw,face);
  occlusion=1.-.49*(recess-face);
 }
 let sleeve=rubber&&q.z<.272;
 var knurl=0.;
 if(canvas||rubber){
  knurl=(sin((uv.y+q.z)*2144.)+sin((uv.y-q.z)*2144.))*(1.-smoothstep(.00033,.0013,px));
  colour*=1.+select(.146,.117,sleeve)*knurl+.291*fleck;
  if(canvas){
   let crease=uv.y+.192+.016*cos(24.*uv.x);
   let fold=min(abs(crease),abs(crease-.045));
   let pinch=exp(-174.*abs(fold-.006));
   colour*=1.-.416*pinch+.184*exp(-132.*abs(fold-.012));
   let stitch=tubeInk(fold-.0014,.0008)*smoothstep(.123,.367,fract(uv.x*197.));
   colour*=1.+1.17*stitch-.166*exp(-fold*134.);
   occlusion=.831-.394*smoothstep(-.129,-.034,q.y);
  }
 }
 let V=normalize(camera.at-at);
 let rough=select(select(.647,.434,enamel||id==1u),.254,bright);
 let pitting=(.018*coarse+.036*fleck+.059*score-.104*pit)*select(1.,1.76,canvas);
 let bump=select(pitting,knurl*.058,sleeve);
 let tangent=camera.forward;
 let n=normalize(N+tangent*bump+(camera.up*.124-camera.right*.088)*(rub.r-.288+.37*fleck));
 let facing=clamp(dot(n,V),0.,1.);let fres=pow(1.-facing,5.);
 let R=reflect(-V,n);
 let sun=cityFxSun.xyz;
 let litAt=sunlit(at,n);
 let direct=max(0.,dot(n,sun))*sunlightPower()*litAt;
 let shape=clamp(.813+q.y*4.1+.216*n.y,.261,1.);
 let sky=daylightIrradiance(n);
 let ambient=vec3f(.259,.196,.137)+sky*vec3f(.758,.721,.621);
 let light=ambient*shape+vec3f(.851,.773,.677)*direct;
 let power=select(select(66.,121.,enamel),288.,bright);
 let spec=pow(max(.0001,dot(n,normalize(V+sun))),power);
 let F=mix(select(select(.034,.048,enamel),.166,bright),.641,fres);
 // Rolled steel reflects a broad strip of sky. Reflections stay in
 // the street's reference frame when the launcher turns in the hand.
 let skyEdge=smoothstep(.081,.683,R.y);
 let horizon=vec3f(.249,.203,.154)*(1.-skyEdge);
 let day=skyWash(R)*(.152+.714*skyEdge)+horizon;
 let sheen=day+vec3f(1.14,.99,.86)*direct*spec*(power+2.)*.102;
 let bounce=select(select(1.,.571,rubber),.398,canvas);
 let abrasion=clamp(.858+.381*fleck+.359*score+1.84*worn,.23,1.92);
 let glint=sheen*F*bounce*(1.127-.416*rough)*abrasion;
 let hot=muzzle*(.3+max(0.,dot(n,normalize(camera.forward*.61+camera.up*.28-camera.right*.47))));
 let edgeLight=mix(vec3f(1.),vec3f(.17,.251,.449),nightfall());
 var rgb=(colour*light+glint)*edgeLight*occlusion;
 if(sight){
  let upper=smoothstep(-.29,.86,n.y);
  let skyBand=smoothstep(.54,.84,R.y)*(1.-smoothstep(.85,1.,R.y));
  rgb+=edgeLight*vec3f(.051,.058,.066)*(.35+upper+1.43*skyBand)*abrasion;
 }
 rgb+=burstLight(at,n,R,colour+.035,vec3f(F),select(.388,.192,bright),.0)*occlusion;
 rgb+=vec3f(1.,.397,.117)*hot*(.23+colour*2.66);
 if(skin>0u){
  // polished metal takes the street into the tube; glowing bands burn through dusk.
  let m=armoryMetal(skin);
  rgb=mix(rgb,rgb*.3+(day*.9+sheen*.6)*shellPaint*1.6*(.75+.25*(1.-worn))*edgeLight,m);
  let lit=select(0.,1.,skin==2u||skin==3u||skin==4u);
  rgb+=bandPaint*stripe*lit*.55;
  if(skin==2u){
   let vein=1.-smoothstep(.0,.018,abs(scratch.g-.3+.05*rub.r));
   rgb+=vec3f(2.2,.5,.04)*vein*(.55+.45*sin(camera.time*2.3+q.z*11.));
  }
 }
 if(isNuke&&enamel){
  let lightBand=1.-smoothstep(.0015,.0035,abs(abs(q.z-.677)-.018));
  rgb+=vec3f(1.77,.48,.034)*lightBand*.89;
 }
 if(id==14u){
  let bevel=smoothstep(.32,.95,props.z);
  rgb=(vec3f(.035,.022,.064)+bevel*vec3f(.28,.24,.36))*light+sheen*(.19+.47*fres);
  if(isNuke){
   rgb=(vec3f(.013,.018,.021)+bevel*vec3f(.161,.151,.112))*light+sheen*(.11+.24*fres);
  }else{rgb+=vec3f(.12,.023,.25)*tubePose[3].w;}
 }
 if(id==15u){
  let full=smoothstep(.85*(q.z-.36),1.36*(q.z-.36)+.23,tubePose[3].w);
  let edgeGlow=.78+.22*cos(arc*133.);
  rgb=mix(vec3f(.68,.07,1.92),vec3f(.24,3.4,5.2),full)*edgeGlow;
  if(isNuke){
   let aperture=smoothstep(.12,.2,abs(fract(arc*22.)-.5));
   rgb=mix(vec3f(.18,.042,.003),vec3f(3.1,.76,.036),aperture);
  }
 }
 if(id==7u||id==8u){rgb=colour;}
 return max(rgb,vec3f(.001));
}
fn fragment(c:VertexOutput)->vec4f{
 // The discharge lights the lip and front sight first. The shouldered
 // half receives a much smaller share of that short, local source.
 let spill=.278+1.326*smoothstep(.221,.767,c.local.z);
 let steel=tubeMaterial(c.local,c.n,c.at,c.props,tubePose[1].w*spill);
 let locked=mix(vec3f(.117,.713,.391),vec3f(1.032,.301,.047),tubePose[2].w);
 return vec4f(select(steel,locked,abs(c.props.x-12.)<.5),1.);
}
`;
