// Original Last Ride Out 2 signal/form.js, signalCabinet.js and signalDial.js.
// One static, non-interactive mesh. The only moving parts are two thin
// ground rings and the lamp, driven by the same host beat as the jump.
import {offlineEdi,canKnock} from '../skip.js';
import {clearSkip,showSkip} from './skipStage.js';
import {clearCollect,showCollect} from './collectGuide.js';
import {callSite,lastChoice} from '../lastCall.js';
import {powerSite} from '../power.js';
import {receiverParts} from './receiverParts.js';
import {decode,expand} from './cases/model.js';
import {legend,dial,receiverInk} from './receiverInk.js';
import {placement} from './placement.js';
export const local=true,pointerEvents='none',schema={shape:'u8'};
export const bounds=[11,5,11];
const ink=!!(legend&&dial);
export const textures=ink?{boothGlass:{source:legend},boothDisplay:{source:dial}}:{};
export const attributes={ediAxis:'float32x3',ediDye:'float32x3',ediFace:'float32x4'};
function cabinetPart(m,key,id){
 const [count,step,bytes]=receiverParts[key],v=expand(count,decode(bytes),step);
 for(let i=0;i<count*12;i+=12){
  m.vertex(v[i]/8,v[i+1]/8,v[i+2]/8,v[i+3],v[i+4],v[i+5],v[i+6],v[i+7],v[i+8],v[i+9],v[i+10],v[i+11],id);
 }
}
export function mesh(m,lod,t){
 const shape=t['outbreak/visual/receiver'].shape;
 if(!shape){
  cabinetPart(m,'east',0);cabinetPart(m,'eastLever',1);
  cabinetPart(m,'eastSign',2);cabinetPart(m,'eastPanel',3);cabinetPart(m,'eastLamp',4);
  return;
 }
 // signal/station.js + signal/stage.js, 80 segments per trace.
 const inner=shape===1?.978:.958;
 for(let i=0;i<80;i++)for(const j of [0,85,1,85,86,1]){
  const angle=(i+j%85)*Math.PI/40,r=.5*(j>=85?1:inner);
  m.vertex(Math.cos(angle)*r,0,-Math.sin(angle)*r,0,1,0,1,1,1,0,0,0,5);
 }
}
let phone,outer,inner,site,mapNav,tag,pawSign=false;
function remove(t){if(placement(t))destroy(t);return null;}
function clearCircles(){outer=remove(outer);inner=remove(inner);}
function clearPhone(){clearCircles();phone=remove(phone);tag=remove(tag);site=null;}
export function clearReceiver(){
 clearPhone();clearCollect();clearSkip();if(mapNav)mapNav.callSite=null;mapNav=null;
}
function item(a,shape,size,light){
 return spawn({at:[1,a.x,a.y+(shape?.143:0),a.z],size:[size,size,size],
  rotation:[0,shape?0:a.yaw,0],color:[light,0,0],'outbreak/visual/receiver':{shape}});
}
function stamp(w,nav,p,a,c){
 const tape=c?.stage==='tape',focus=tape?powerSite(nav,w):a;
 if(!focus){nav.callSite=null;return;}
 const old=nav.callSite||(nav.callSite={});
 old.x=focus.x;old.y=focus.y;old.z=focus.z;old.kind='lastCall';
 old.locked=!w.powerOn&&!canKnock(w,nav);old.price=old.locked?'OFF':0;
 old.name=!w.powerOn&&canKnock(w,nav)?'Knock for Skip':tape?'Play tape':'Line 4';old.near=!!lastChoice(w,p,nav);
 old.hint=!w.powerOn?canKnock(w,nav)?'Line 4 · Up to 35 HP':'No power':tape?'Light up base':c?'Jump on the flash':'Answer the call';
}
export function showReceiver(nav,w,p,eye){
 if(mapNav!==nav){clearReceiver();mapNav=nav;}
 const c=w.lastCall,paw=canKnock(w,nav);
 showSkip(w,nav,p,eye);
 if(pawSign!==paw){pawSign=paw;tag=remove(tag);}
 const calls=c?.stage==='done'&&nav?.solo?showCollect(w,nav,p,eye):null;
 if(!calls)clearCollect();
 if(!nav||!p||!w.powerOn&&!offlineEdi(w,nav)||c?.stage==='done'&&!calls?.sign||w.phase==='lost'){
  if(nav&&!calls)nav.callSite=null;if(site)clearPhone();return;
 }
 const a=callSite(w,nav);
 if(!calls)stamp(w,nav,p,a,c);
 const view=eye||p,d=a?Math.hypot(view.x-a.x,view.y-a.y,view.z-a.z):Infinity;
 if(!(d<56)){if(site)clearPhone();return;}
 if(site&&(site.x!==a.x||site.y!==a.y||site.z!==a.z))clearPhone();
 site=a;
 const recording=c?.stage==='record',active=recording&&c.active;
 const pulse=active?Math.min(1,(43-c.ticks)/30.6):0,flash=pulse>=1;
 const ring=c||!w.powerOn?0:Math.max(0,1-Math.abs(w.time%2.4-.35)/.35,1-Math.abs(w.time%2.4-1)/.35);
 const light=!w.powerOn?0:flash?1:Math.min(.92,.34+.45*ring+.5*pulse);
 const painted=receiverInk(c?.echoes||0,flash,recording,calls,paw,!w.powerOn);
 if(!placement(phone))phone=item(a,0,8,light);
 else if(phone.color.l!==light)phone.color.l=light;
 if(d<30&&(!painted||d>2.6&&(!c&&(w.powerOn||paw)||calls?.sign))){
  const text='LINE 4   ·   '+(paw?'KNOCK FOR SKIP':calls?.sign?'COLLECT CALL':!w.powerOn?'OFFLINE':flash?'JUMP':recording?'ON AIR':c?.echoes===3?'COPIED':'LAST CALL');
  if(!placement(tag))tag=spawn({at:[1,a.x,a.y+2.46,a.z],text,
   style:'pointer-events:none;white-space:nowrap;font:900 11px/1.15 sans-serif;letter-spacing:.6px;color:#a2ffe4;padding:4px 7px;background:#07141bdb;border-bottom:2px solid #6ff5db;border-radius:2px;'});
  else if(tag.text!==text)tag.text=text;
 }else if(tag)tag=remove(tag);
 if(!recording||d>=34){clearCircles();return;}
 if(!placement(outer))outer=item(a,1,10,+flash);
 else if(outer.color.l!==+flash)outer.color.l=+flash;
 if(pulse>.001&&pulse<1){
  const size=10*(1-pulse);
  if(!placement(inner))inner=item(a,2,size,1);
  else if(inner.size.x!==size){inner.size.x=size;inner.size.z=size;}
 }else if(inner)inner=remove(inner);
}
export const shader=`
struct VertexOutput {at:vec3f,axis:vec3f,dye:vec3f,face:vec4f,litDial:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 var p=8.*v.at;var n=v.ediAxis;
 if(v.ediFace.w==1.){
  let angle=select(.82,-.82,color_l(k)>0.);let u=cos(angle);let r=sin(angle);
  p=vec3f(p.x,p.y*u-p.z*r,p.y*r+p.z*u)+vec3f(0.,1.016,.276);
  n=vec3f(n.x,n.y*u-n.z*r,n.y*r+n.z*u);
 }
 c.at=toWorld(p*.125,k);c.axis=worldNormal(n,k);
 c.dye=v.ediDye;c.face=v.ediFace;c.litDial=color_l(k);
 return c;
}
fn castShadow(c:VertexOutput)->bool{return c.face.w<4.5;}
fn fragment(c:VertexOutput)->vec4f{
 let n=normalize(c.axis);let eye=camera.at-c.at;
 let uv=vec2f(c.face.x,1.-c.face.y);let du=dpdx(uv);let dv=dpdy(uv);
 let lamp=mix(vec3f(.091,.97,.69),vec3f(1.6,2.,2.),smoothstep(.88,1.,c.litDial));
 let part=c.face.w;
 var rgb=c.dye;
 if(part>4.5){
  rgb=select(vec3f(1.,.58,.14),vec3f(.18,1.4,.81),c.litDial>.5);
 }else if(part>3.5){
  rgb=select(vec3f(1.,.51,.12),lamp,c.litDial>0.)*(.7+.87*c.litDial+.17*cos(201.06*c.face.x));
 }else if(part>2.5){
  rgb=${ink?'textureSampleGrad(boothDisplay,linearSampler,uv,du,dv).rgb':'select(vec3f(.01,.035,.04),lamp,c.litDial>.92)'};
 }else if(part>1.5){
  rgb=${ink?'textureSampleGrad(boothGlass,linearSampler,uv,du,dv).rgb':'select(vec3f(.86,.51,.14),vec3f(.46,.79,.65),c.litDial>0.)'};
 }else{
  rgb*=daylightIrradiance(n)*.57+.17+max(0.,dot(cityFxSun.xyz,n))*sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
  rgb+=vec3f(.019,.023,.032)+.11*pow(max(0.,1.-abs(dot(n,normalize(eye)))),4.);
 }
 return vec4f(aerial(rgb,c.at),1.);
}
`;
