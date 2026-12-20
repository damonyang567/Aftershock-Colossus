// Full-detail Last Ride Out workshop model 74 in a recessed service cradle.
// The two leaves part sideways to expose the original 116 enamel coil.
import {restore} from './cases/model.js';
import {amber,amberRadiance} from './amberModel.js';
import {powerFlash,powerSurge} from '../powerLights.js';
import {buffers as braid} from './powerGlow.js';
import {placement} from './placement.js';
import {lathe,rounded} from '../../games/tube.js';
export const schema={form:'u8'},local=true,pointerEvents='none';
export const bounds=[1.55,2.15,1.1];
export const attributes={coilNormal:'float32x3',coilFinish:'float32x4'};
const power=new Float32Array(4);
export const buffers={coilLamp:power};
function fitting(m,ship,far){
 const paint=[[.055,.089,.103,0],[.16,.21,.24,0],[.78,.54,.23,0],[.025,.042,.048,0],
  ship?[.066,.32,.374,0]:[.59,.212,.081,0],[.97,.52,.086,1],[.5,.59,.61,0],[247/255,182/255,84/255,0]];
 const art={vertex(x,y,z,u,v,w,k,b,part=0){
  const p=paint[k];m.vertex(x/4,y/4,(z+.5)/4,u,v,w,p[0],p[1],p[2],p[3]+2*part);
 }};
 const {block,turn}=lathe(art,true),{pad:bevel}=rounded(art);
 // At distance retain the outer lip and use flat faces on narrow trim.
 const pad=far?(x,y,z,w,h,d,r,k)=>block(x,y,z,w,h,d,k):bevel;
 // Face is +Z. A curved pipe has a different foundation to a depot sill.
 if(ship){
  turn(0,1.095,[[-.083,.49],[.028,.489],[.046,.475],[.046,.433],[.061,.43],[.061,0]],1,far?12:32,2);
  if(!far)for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   turn(.453*Math.cos(a),1.095+.453*Math.sin(a),[[.043,.022],[.064,.022],[.067,.018],[.067,0]],6,6,2,0,true);
  }
 }else{
  for(const d of [-1,1]){
   block(d*.278,.529,.075,.06,1.05,.091,1);
   pad(d*.278,.052,.118,.157,.099,.236,.015,0);
  }
  pad(0,.63,.083,.832,.135,.162,.018,4);
  if(!far)for(let i=-5;i<=5;i++)block(i*.071,.638,.167,.032,.068,.007,i%2?0:2);
 }
 bevel(0,1.085,.078,.765,.838,.135,.04,4);
 pad(0,1.101,.146,.643,.684,.071,.024,3);
 pad(0,.849,.244,.515,.074,.272,.013,1);
 // The sliding leaves run on twin brass guide rods. Stand-offs fix
 // both rods back to the housing and a shoe carries each moving leaf.
 for(const y of [.821,1.369]){
  block(0,y,.415,1.01,.022,.028,6);
  for(const side of [-1,1]){
   block(side*.352,y,.319,.061,.055,.218,1);
   block(side*.499,y,.416,.019,.052,.048,2);
   block(side*.229,y,.434,.061,.047,.048,3,0,side<0?1:2);
  }
 }
 for(const d of [-1,1]){
  pad(d*.352,1.116,.165,.057,.761,.163,.012,1);
  block(d*.35,1.27,.25,.019,.327,.016,5);
  if(!far)for(const y of [.809,1.41]){
   turn(d*.348,y,[[.242,.018],[.261,.018],[.268,.012],[.268,0]],2,7,2,0,true);
  }
  // Interlock on each half slides apart. Leave the center visible
  // through the ribs while power is off.
  const k=d<0?1:2;
  block(d*.026,1.095,.435,.014,.383,.023,1,0,k);
  block(d*.229,1.095,.441,.042,.536,.036,2,0,k);
  for(let i=0;i<5;i++)block(d*.115,.91+i*.092,.435,.223,.012,.022,6,0,k);
  block(d*.026,1.1,.456,.045,.105,.031,1,0,k);
  block(d*.025,1.1,.474,.022,.063,.009,5,0,k);
 }
 pad(0,1.459,.188,.712,.071,.185,.018,1);
 block(0,1.455,.283,.43,.027,.009,5);
 // Keep model 74's stand, copper ring and glass centre at the 10 m handoff.
 if(far){
  block(0,.925,.272,.326,.074,.285,1,0,3);
  block(0,.958,.272,.253,.018,.26,5,0,3);
  turn(0,1.101,[[.18,0],[.321,.152],[.34,.102,5],[.365,0]],7,11,2,3);
  return;
 }
 const vertices=restore(amber[0]),v=new Float32Array(vertices),u=new Uint32Array(vertices),idx=new Uint16Array(restore(amber[1]));
 // The original bead closes both poles with duplicate positions.
 // Drop only collapsed triangles, keeping every visible face and normal.
 const same=(a,b)=>v[a]===v[b]&&v[a+1]===v[b+1]&&v[a+2]===v[b+2];
 for(let j=0;j<idx.length;j+=3){
  const a=11*idx[j],b=11*idx[j+1],d=11*idx[j+2];
  if(same(a,b)||same(a,d)||same(b,d))continue;
  for(let i=0;i<3;i++){
   const k=11*idx[j+i],c=u[k+10];
   m.vertex((v[k]+4.52)/4,(v[k+1]-.061)/4,(v[k+2]+.792)/4,v[k+3],v[k+4],v[k+5],
    (c&255)/255,((c>>>8)&255)/255,((c>>>16)&255)/255,(c>>>24)===4?7:6);
  }
 }
}
export function mesh(m,lod,t){
 const form=t['outbreak/visual/amber'].form;
 fitting(m,!!(form&2),!!(form&1));
}
let prop,tag,last,seed,frame=-1,opened=-Infinity,strike=-Infinity,seen=false,lit=false,previous=-1;
function hide(){
 if(placement(prop))destroy(prop);
 if(placement(tag))destroy(tag);
 prop=tag=null;previous=-1;
}
export function clearAmber(){
 hide();last=null;frame=-1;opened=strike=-Infinity;seen=lit=false;
}
export function showAmber(nav,w,p,eye){
 if(!p||w.phase==='lost'){if(last)clearAmber();return;}
 const e=eye||p,viewer=typeof me!=='undefined'?me:null;
 const reduced=viewer?.reduceMotion,quiet=reduced||viewer?.reduceFlashing;
 // markWorld has just drawn the breaker and located the receiver.
 // Its last echo runs .8 s past the notice, even far from the workshop.
 if(nav?.powerNotice>0&&w.time<nav.powerNotice+.8&&!quiet&&typeof gpu!=='undefined'){
  const lamps=braid.obPowerSprites;
  const n=powerSurge(lamps,nav,w,e,typeof detail==='number'&&detail<.8);
  if(n)gpu.writeBuffer(lamps,0,n);
 }
 const a=nav?.garageSite;
 if(!a){if(last)clearAmber();return;}
 // A late join sees the settled mechanism. A new run or checkpoint
 // rewind must never inherit a strike or a half-open cover.
 if(last!==nav||seed!==w.seed||frame>w.frame){
  clearAmber();last=nav;seed=w.seed;seen=!!w.garageOpen;lit=!!w.powerOn;
 }
 if(!lit&&w.powerOn)strike=w.time;
 if(!seen&&w.garageOpen)opened=strike=w.time;
 seen=!!w.garageOpen;lit=!!w.powerOn;frame=w.frame;
 const dist=(e.x-a.mx)**2+(e.y-a.y-1)**2+(e.z-a.mz)**2;
 if(dist>(prop?2025:1764)){if(prop||tag)hide();return;}
 const ship=nav.map===5,form=(ship?2:0)+(dist>100?1:0);
 if(!placement(prop)){
  prop=spawn({at:[1,a.mx,a.y,a.mz],rotation:[0,ship?Math.PI:Math.PI/2,0],
   size:[4,4,4],'outbreak/visual/amber':{form}});
 }else if(previous!==form)prop['outbreak/visual/amber'].form=form;
 previous=form;
 const text=dist>8&&dist<400&&!p.coilClaimed?'AMBER COIL   ·   '+(a.price==='POWER'?'POWER OFF':a.price===1500?'1,500':a.price):'';
 const liveTag=w.powerOn&&a.price!=='POWER';
 const tagStyle=liveTag?amberRadiance.liveTag:amberRadiance.offTag;
 if(!text&&tag){if(placement(tag))destroy(tag);tag=null;}
 if(text){
  if(!placement(tag))tag=spawn({at:[1,a.mx+a.nx*.28,a.y+1.758,a.mz+a.nz*.28],text,style:tagStyle});
  else{
   if(tag.text!==text)tag.text=text;
   if(tag.style!==tagStyle)tag.style=tagStyle;
  }
 }
 const u=seen?(reduced?1:Math.max(0,Math.min(1,(w.time-opened)/.48))):0;
 const lift=Math.fround(u*u*(3-2*u)),live=+lit,claimed=p.coilClaimed?1:0;
 // Form already lives on the mesh. Use its spare word for the short
 // strike, with a negative value for steady, reduced-effects lighting.
 const cue=quiet?-1:live&&!claimed?Math.fround(powerFlash(w.time-strike)):0;
 if(power[0]!==lift||power[1]!==live||power[2]!==claimed||power[3]!==cue){
  power[0]=lift;power[1]=live;power[2]=claimed;power[3]=cue;
  if(typeof gpu!=='undefined')gpu.writeBuffer(power);
 }
}
export const shader=`
var<storage,read> coilLamp:array<vec4f>;
struct VertexOutput{at:vec3f,axis:vec3f,coat:vec4f,localPos:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 var p=v.at;let state=coilLamp[0];let f=floor(v.coilFinish.w*.5);
 if(f>.5&&f<2.5){p.x+=select(-.059,.059,f>1.5)*state.x;}
 if(f>2.5&&state.z>.5){p=vec3f(0.);}
 c.at=toWorld(p,k);c.axis=worldNormal(v.coilNormal,k);
 c.coat=v.coilFinish;
 // Workshop model 74 centres its three windings on the glass bead.
 c.localPos=p*4.-vec3f(0.,1.101,.272);
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 let raw=normalize(c.axis);let v=normalize(camera.at-c.at);
 let n=select(-raw,raw,dot(raw,v)>0.);let state=coilLamp[0];
 let base=c.coat.rgb;let part=round(c.coat.w);let p=c.localPos;
 let edge=1.-clamp(dot(v,n),0.,1.);let rim=edge*edge*edge;
 let dark=nightfall();let live=state.y>.5&&state.z<.5;
 let t=select(camera.time,0.,state.w<0.);let strike=max(0.,state.w);
 let heat=vec3f(1.,.19,.012);
 let acid=vec3f(.62,1.,.068);
 let pulse=.5+.5*sin(t*${amberRadiance.breath});
 let charge=(.72+.28*dark)*(${amberRadiance.liveGlow}+.46*pulse+${amberRadiance.openBoost}*state.x+2.1*strike);
 var rgb:vec3f;
 if(part>6.5){
  // Luminous glass and the foot ring. A narrow filament travels up
  // through a darker resin shell, leaving the silhouette orange.
  let wave=.5+.5*sin(46.*p.y+19.*p.x-5.*t+2.3*sin(31.*p.z+18.*p.x+3.2*t));
  let band=wave*wave;let filament=band*band*band;
  let shell=heat*(.36+.54*edge)+acid*(.031+.91*filament)*(1.-rim);
  rgb=select(base*base*.085,shell*charge,live);
 }else if(part==1.||part==3.||part==5.){
  // Pilot strips and the two interlocks follow the actual door.
  let ready=mix(heat,acid,state.x*.91);
  let chevron=fract((abs(p.x)-p.y)*16.);
  let stripe=select(1.,.16+.84*smoothstep(.16,.32,chevron),part==1.);
  rgb=select(base*base*.06,ready*(.77+.32*pulse+1.4*strike+.7*state.x),live)*stripe;
 }else{
  let grain=.89+.16*cityFxHash(floor((c.at.xy+.62*c.at.z)*143.));
  let h=normalize(vec3f(.52,.76,.25)+v);
  let spec=max(0.,dot(h,n));let s4=spec*spec*spec*spec;let s16=s4*s4*s4*s4;
  let fill=daylightIrradiance(n)*(.56-.29*dark)+(.29-.15*dark);
  rgb=base*base*grain*(fill+.17*max(0.,dot(n,vec3f(.53,.67,.42))));
  rgb+=vec3f(.14,.21,.28)*rim+vec3f(.63,.47,.31)*s16*s16;
  if(live){
   let r2=dot(p,p);let spill=1./(1.+28.*r2);
   let front=max(0.,-dot(n,p))+.022;
   rgb+=heat*charge*spill*spill*(.095+1.95*front+.24*rim);
   if(part>5.5&&base.r>.9){
    // Glints chase around the three copper windings in depth order.
    let sweep=max(0.,dot(p.xy,vec2f(cos(4.*t+16.*p.z),sin(4.*t+16.*p.z)))*7.6);
    let arc=sweep*sweep*sweep;
    rgb+=charge*(heat*(.16+.26*rim)+acid*.48*arc*arc);
   }
   if(state.x>0.&&state.x<1.&&state.w>=0.){
    let ring=max(0.,1.-abs(dot(p.xy,p.xy)-state.x*.225)*28.);
    rgb+=heat*ring*strike*1.75;
   }
  }
 }
 return vec4f(aerial(rgb,c.at),1.);
}
`;
