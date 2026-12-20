// Last Ride Out festival/lights.js, poses.js and festival.js. Assemble
// the shell, optical glass and enamel sign in one static mesh per post.
// Quote changes touch one tiny state buffer and the affected sign only.
import {restore} from './cases/model.js';
import {lampParts} from './afterglowParts.js';
import {lampBallast,lampOptics} from './afterglowMilk.js';
import {lampInk,lightPaint} from './afterglowInk.js';
import {paintPool,paintTransformers,clearPools} from './afterglowBeam.js';
import {placement} from './placement.js';
import {lampSites,lampTint,lampIntact} from '../afterglow.js';
import {lampQuote,duration} from '../lampQuote.js';
const prop='outbreak/visual/afterglowPost';
export const local=true,pointerEvents='none',schema={shape:'u8'},pipeline={cullMode:'none'};
export const attributes={obPostAxis:'float32x4',obPostDye:'float32x3',obPostFace:'float32x4'};
export const bounds=[1.5,1.5,1.5];
export const textures=lampInk;
const state=new Float32Array(24);
export const buffers={obPostState:state};
function draw(m,key,form,id,base=false){
 const data=lampParts[key],p=new Float32Array(restore(data[0])),indices=new Uint16Array(restore(data[1]));
 for(let j=0;j<indices.length;j+=3){
  // Outbreak mounts Line 4 on an existing street pole. On the bare deck
  // stretch the foot's last tapered band up through the four collars.
  // This replaces the small bevel and omits the median meter entirely.
  let stem=false;
  if(base){
   const a=p[indices[j]*12+1],b=p[indices[j+1]*12+1],c=p[indices[j+2]*12+1];
   if(Math.max(a,b,c)>.70)continue;
   stem=Math.min(a,b,c)>.63;
  }
  for(let k=0;k<3;k++){
   const i=indices[j+k]*12;
   const y=stem&&p[i+1]>.68?4.47:p[i+1];
   const radius=stem?Math.hypot(p[i],p[i+2]):1;
   m.vertex(p[i]/12,y/12,p[i+2]/12,
    stem?p[i]/radius:p[i+4],stem?0:p[i+5],stem?p[i+2]/radius:p[i+6],
    p[i+3],p[i+8],p[i+9],p[i+10],p[i+7],p[i+11],form,id);
  }
 }
}
export function mesh(m,lod,t){
 const shape=t[prop].shape,id=shape%3;
 if(id===2){
  draw(m,'far',1,id,true);draw(m,'east',3,id);draw(m,'eastGlass',4,id);draw(m,'eastSign',5,id);
 }else{
  draw(m,shape<3?'post':'far',shape<3?0:1,id);draw(m,'optics',2,id);
 }
}
const things=[],keys=[],primed=[],quotes=[],surges=[];
let owner=null,seed,frame=-1,powerAt=-99,sawOff=false;
export function clearLamps(){
 for(const t of things)if(placement(t))destroy(t);
 clearPools();things.length=keys.length=primed.length=quotes.length=surges.length=0;owner=null;frame=-1;powerAt=-99;sawOff=false;
}
function hide(i){
 const t=things[i];if(placement(t))destroy(t);
 things[i]=null;surges[i]=-1;paintPool(i,null);
}
function linear(n){return n<=10?n/3294.6:((n/255+.055)/1.055)**2.4;}
// Staggered eerie tungsten-ballast ignition cascade when Power flips on:
// relay strike -> cold sputter -> warm over-voltage surge -> steady hum.
function powerSurge(on,age,i,reduced){
 if(!on)return 0;
 if(age<0)return 1;
 const t=age-i*.42;
 if(t<=0)return 0;
 if(reduced)return Math.min(1,t/.55);
 if(t>=2.6)return 1;
 if(t<.14)return Math.sin(t/.14*Math.PI)*1.45+.18*(t/.14);
 if(t<.52){
  const u=(t-.14)/.38;
  return .16+.64*Math.max(0,Math.sin(u*21.5)*Math.cos(u*9.3)+.35);
 }
 if(t<.95){
  const u=(t-.52)/.43;
  return .42+1.33*Math.sin(u*Math.PI*.78);
 }
 const u=t-.95;
 return Math.max(.45,1+.28*Math.exp(-2.6*u)*Math.cos(24*u));
}
export function showLamps(nav,w,p,eye){
 const where=eye||p,sites=lampSites(nav);
 const court=nav?.map===101;
 if(!where||!p?.hp||w.phase==='lost'||!sites.length&&!court){if(owner)clearLamps();return;}
 if(nav!==owner||seed!==w.seed||frame>w.frame){clearLamps();owner=nav;seed=w.seed;}
 frame=w.frame;
 const reduced=typeof me!=='undefined'&&!!(me?.reduceMotion||me?.reduceFlashing);
 if(court){paintTransformers(nav,w,where,reduced);return;}
 if(!w.powerOn){sawOff=true;powerAt=-99;}
 else if(sawOff&&powerAt<0){powerAt=w.time;sawOff=false;}
 const powerAge=w.powerOn&&powerAt>=0?Math.max(0,w.time-powerAt):-1;
 let dirty=false;
 for(const a of sites){
  const i=a.i,d2=(where.x-a.x)**2+(where.z-a.z)**2+(where.y-a.y)**2;
  if(d2>=4225||!lampIntact(nav,w,a)){if(things[i])hide(i);continue;}
  const word=w.afterglow?.[i]||0,shape=i===2||d2<121?i:i+3,at=placement(things[i]);
  if(!at)things[i]=spawn({at:[1,a.x,a.y+.05,a.z],rotation:[0,a.yaw,0],size:[12,12,12],[prop]:{shape}});
  else if(things[i][prop].shape!==shape)things[i][prop].shape=shape;
  // The running dial follows every tick. A cooling sign only changes
  // once a second; avoid 456 redundant uploads per cooldown.
  const ticks=(word>>>2)&1023,clock=ticks>480?ticks:Math.ceil(ticks/20);
  const key=((word&3)+4*clock)*4+2*(w.powerOn?1:0)+Number(reduced)+w.wave*16384;
  const surge=powerSurge(!!w.powerOn,powerAge,i,reduced);
  const surgeChanged=Math.abs(surge-(surges[i]??-1))>.006;
  let q=quotes[i];
  if(keys[i]!==key){
   keys[i]=key;
   q=quotes[i]=lampQuote(w,i);
   const tint=lampTint(q),n=parseInt(tint.slice(1),16),j=i*8;
   state[j]=linear(n>>16);state[j+1]=linear((n>>8)&255);state[j+2]=linear(n&255);
   // The pilot's spare negative range means ready. Only a committed
   // Dazzle gets the brief white contact, never a purchase or power-up.
   state[j+3]=q.action==='DAZZLE'?-1:q.active;
   state[j+4]=Number(!w.powerOn);state[j+5]=Number(q.owned);
   state[j+6]=Number(reduced);state[j+7]=surge;
   surges[i]=surge;
   dirty=true;
   lightPaint(i,a,q,tint);
  }else{
   if(surgeChanged){state[i*8+7]=surge;surges[i]=surge;dirty=true;}
   lightPaint(i);
  }
  if(q.owned||q.action==='BUY'&&d2<25)primed[i]=true;
  paintPool(i,a,w,nav,!!w.powerOn,q,state,reduced,!!primed[i],surge);
 }
 if(dirty&&typeof gpu!=='undefined')gpu.writeBuffer(state);
}
export const shader=`
var<storage,read> obPostState:array<vec4f>;
struct VertexOutput {at:vec3f,axis:vec4f,dye:vec4f,chart:vec2f,pilot:vec4f,glow:vec4f,form:f32,localY:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let face=v.obPostFace;
 let j=2u*u32(face.w);
 let ink=obPostState[j];let flags=obPostState[j+1u];
 let f=u32(round(face.z));
 c.at=toWorld(v.at,k);
 c.axis=vec4f(worldNormal(v.obPostAxis.xyz,k),v.obPostAxis.w);
 let standby=flags.x*smoothstep(3.,8.,length(camera.at-c.at));
 c.dye=vec4f(v.obPostDye*select(vec3f(1.),ink.rgb,f==2u||f==4u),standby);
 let t=select(camera.time,0.,flags.z>.5);
 let lampId=face.w;let steady=flags.z>.5||ink.w>0.;
 ${lampBallast}
 let contact=select(0.,clamp(1.-(${duration}.-ink.w)*8.,0.,1.),flags.z<.5&&flags.x<.5);
 c.pilot=vec4f(face.w,nightfall(),flags.y,select(0.,.81+.19*sin(7.*t),ink.w>0.)+1.65*contact);
 let lampColor=select(vec3f(1.,.438,.156),ink.rgb,flags.y>.5);
 c.glow=vec4f(lampColor*select(1.,voltage,flags.x>.5),flags.w*voltage);
 // Only the enamel uses this otherwise unused channel. Keep the amber
 // shootable bolt exclusive to the destructible high-voltage plates.
 if(f==5u||f==2u&&v.obPostAxis.w<.5){c.pilot.w=select(contact,-1.,ink.w<0.);}
 c.chart=face.xy;c.form=face.z;c.localY=v.at.y*12.;
 return c;
}
fn castShadow(c:VertexOutput)->bool{return c.form<1.5;}
${lampOptics}
fn obLampTrim(c:VertexOutput)->vec3f{
 // Keep the flash on the rim so it never bleaches the price or clock.
 let p=abs(c.chart-.5);
 if(c.pilot.w>=0.){
  return vec3f(.72,1.18,1.4)*c.pilot.w*smoothstep(.423,.48,max(p.x,p.y));
 }
 let tick=1.-smoothstep(.011,.024,abs(p.x-.435-.48*p.y));
 return vec3f(.21,1.52,1.04)*tick*(1.-smoothstep(.08,.12,p.y));
}
fn fragment(c:VertexOutput)->vec4f{
 let f=u32(round(c.form));let kind=c.axis.w;
 let uv=vec2f(c.chart.x,1.-c.chart.y);
 let st=select(uv,vec2f(uv.x,select(.625*uv.y,.625+.375*uv.y,kind>2.5)),f==2u);
 let dx=dpdx(st);let dy=dpdy(st);let span=fwidth(30.*st.x);
 let n=normalize(c.axis.xyz)*select(-1.,1.,c.frontFacing);
 var rgb=c.dye.rgb;
 if(!c.frontFacing&&f>1u){discard;}
 let dark=c.pilot.y;let wet=wetFilm();let flash=lightningFlash();let surge=c.glow.a;
 if(f<=1u||f==3u){
  let eye=normalize(camera.at-c.at);
  let ndv=clamp(abs(dot(n,eye)),0.,1.);
  let rim=1.-ndv;let edge=rim*rim*rim;
  let ry=reflect(-eye,n).y;
  let envDay=mix(vec3f(.052,.047,.039),vec3f(.47,.6,.76),smoothstep(-.28,.54,ry));
  let envNight=mix(vec3f(.010,.015,.024),vec3f(.085,.13,.20),smoothstep(-.22,.52,ry));
  let env=mix(envDay,envNight,dark);
  let sun=daylightIrradiance(n)*.57+.17*(1.-.48*dark)+max(0.,dot(cityFxSun.xyz,n))*sunlit(c.at,n)*sunlightPower()*(1.-dark);
  let torch=festTorch(c.at,n);
  let torchSpec=torch*(.055+.18*wet)*pow(max(.0001,dot(n,eye)),mix(16.,44.,wet));
  let headWash=smoothstep(1.05,4.35,c.localY)*(.26+.74*max(0.,n.y+.24));
  let lampLit=c.glow.rgb*surge*headWash*(.24+.56*dark+.62*c.pilot.w);
  let bolt=vec3f(.52,.68,1.)*flash*(.14+.42*max(0.,n.y)+(.32+.46*wet)*edge);
  rgb=rgb*mix(1.,.76,wet)*(sun+torch*.62+lampLit)+env*(.018+.095*edge)*(1.+1.3*wet)+torchSpec+lampLit*(.16+.42*wet)*edge+bolt;
 }else if(f==2u){
  var ink:vec3f;
  if(c.pilot.x<.5){ink=${lampInk.obLampNorth?'textureSampleGrad(obLampNorth,linearSampler,st,dx,dy).rgb':'c.dye.rgb*.12'};}
  else{ink=${lampInk.obLampSouth?'textureSampleGrad(obLampSouth,linearSampler,st,dx,dy).rgb':'c.dye.rgb*.12'};}
  rgb=festMeter(c,n,ink,span);
  if(kind<.5){rgb+=obLampTrim(c);}
 }else if(f==4u){
  let eye=normalize(camera.at-c.at);
  let edge=pow(clamp(1.-abs(dot(n,eye)),0.,1.),3.);
  let ry=reflect(-eye,n).y;
  let env=mix(vec3f(.012,.018,.026),vec3f(.16,.24,.34),smoothstep(-.25,.52,ry))*(1.-.55*dark);
  let torch=festTorch(c.at,n);
  let overvolt=max(0.,surge-1.);
  let core=mix(c.glow.rgb,vec3f(1.,.96,.86),clamp(.32*overvolt+.24*c.pilot.w,0.,1.));
  let level=(.26+.92*dark+.42*c.pilot.z+.95*c.pilot.w)*surge+.035*(1.-.6*c.dye.w);
  let bolt=vec3f(.55,.72,1.)*flash*(.15+.48*edge)*(1.+.35*wet);
  rgb=core*level*(1.12-.36*edge)+c.dye.rgb*torch*.38+env*(.08+.36*edge)*(1.+.6*wet)+bolt;
 }else if(f==5u){
  let signInk=${lampInk.obLampEdi?'textureSampleGrad(obLampEdi,linearSampler,st,dx,dy).rgb':'vec3f(.022,.047,.064)'};
  let eye=normalize(camera.at-c.at);
  let edge=pow(clamp(1.-abs(dot(n,eye)),0.,1.),3.);
  let torch=festTorch(c.at,n);
  let env=mix(vec3f(.015,.02,.028),vec3f(.14,.21,.30),smoothstep(-.25,.5,reflect(-eye,n).y))*(1.-.6*dark);
  let bolt=vec3f(.5,.66,1.)*flash*(.12+.32*edge);
  rgb=signInk*(.88+.22*min(1.4,surge)+torch*.14)+env*(.04+.22*edge)*(1.+.75*wet)+bolt+obLampTrim(c);
 }
 return vec4f(aerial(rgb,c.at),1.);
}
`;
