import {crossingPose} from "./guardMotion.js";
import {parts} from "./guardParts.js";
import {signals,signalTrim} from "./crossingPrint.js";
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const instances=1;
export const detailRange=[1,1];
export const attributes={crossingNormal:"float32x3",crossingTint:"float32x3",crossingUV:"float32x3"};
export const buffers={crossingPose};
function crossingGate(c){
  c.fillStyle='#151b20';c.fillRect(0,0,512,64);
  c.fillStyle='#fff2d2';c.fillRect(2,4,508,56);
  // Keep six whole stripes clear of both hinge bolts.
  c.fillStyle='#cc2319';
  for(let x=32;x<480;x+=76){
    c.beginPath();c.moveTo(x,60);c.lineTo(x+30,4);
    c.lineTo(x+68,4);c.lineTo(x+38,60);c.closePath();c.fill();
  }
  c.fillStyle='#ffffff96';c.fillRect(2,5,508,4);
  c.fillStyle='#4b160e66';c.fillRect(2,52,508,7);
  for(const x of [16,496]){
    c.fillStyle='#434645';c.beginPath();c.arc(x,32,8,0,Math.PI*2);c.fill();
    c.fillStyle='#a5aea4';c.fillRect(x-4,29,8,3);
  }
}
function indicators(c){
  c.fillStyle='#0d151c';c.fillRect(0,0,256,64);
  c.fillStyle='#566570';c.fillRect(0,0,256,5);c.fillRect(0,59,256,5);
  c.fillStyle='#faf9e4';c.fillRect(3,3,250,2);c.fillRect(3,59,250,2);
  // The left wing mirrors this plate. Leave a dark margin beyond the
  // last tip so filtering cannot turn it into a solid bar on either side.
  for(let x=22;x+48<=250;x+=60){
    c.beginPath();c.moveTo(x,9);c.lineTo(x+26,9);c.lineTo(x+48,32);
    c.lineTo(x+26,55);c.lineTo(x,55);c.lineTo(x+22,32);c.closePath();c.fill();
  }
  c.beginPath();c.arc(12,32,6,0,Math.PI*2);c.fill();
}

export const textures={paddleFaces:{source:signals(),cell:[512,512]},paddleGate:{source:signalTrim(512,crossingGate)},paddleWing:{source:signalTrim(256,indicators)}};
export function mesh(m){
 for(const [id,part] of parts.entries()){
  const {p,n,color,uv}=part;
  for(const v of part.index){
   const k=3*v;
   m.vertex(p[k]/4,p[k+1]/4,p[k+2]/4,n[k],n[k+1],n[k+2],
    color[k],color[k+1],color[k+2],uv[v*2],uv[v*2+1],id);
  }
 }
}
export const shader=`
var<storage,read> crossingPose:array<vec4f>;
struct VertexOutput {at:vec3f,normalSign:vec3f,paint:vec3f,chart:vec2f,info:vec2f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;let id=u32(v.crossingUV.z);let j=id*5u;
 let dye=crossingPose[j+4u];
 if(dye.w<.5){c.at=camera.at-camera.forward;return c;}
 let pose=mat4x4f(crossingPose[j],crossingPose[j+1u],crossingPose[j+2u],crossingPose[j+3u]);
 var p=v.at*4.;var n=v.crossingNormal;
 if(v.crossingUV.y>2.5){
  // Each shoulder hinges around the back rail. Keep the vest, neckline
  // and body matrix fixed through the wind-up and follow-through.
  let s=dye.w-1.;let co=sqrt(1.-s*s);
  let turn=mat2x2f(co,s,-s,co);
  let hinge=vec2f(-.06,-.10);
  p=vec3f(p.x,hinge+turn*(p.yz-hinge));
  n=vec3f(n.x,turn*n.yz);
 }
 c.at=(pose*vec4f(p,1.)).xyz;
 c.paint=v.crossingTint*dye.rgb;c.chart=vec2f(v.crossingUV.x,1.-v.crossingUV.y);
 c.info=vec2f(f32(id),dye.w-1.);
 // At melee distance the player can lose sight of the high paddle.
 // Repeat each lens on its own shoulder, using the existing lamp dye.
 if(v.crossingUV.x>1.5){
  c.paint=.36*v.crossingTint+.67*crossingPose[select(19u,24u,p.x>0.)].rgb;
  c.info.x=3.;
  return c;
 }
 if(id<2u){
  let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
  c.normalSign=normalize(cross(b,d)*n.x+cross(d,a)*n.y+cross(a,b)*n.z);
 }
 return c;
}
fn stirShade(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{
 let id=u32(round(c.info.x));
 // Take derivatives in uniform control flow. Each surface needs at most
 // one atlas lookup. No samples on the vest, steel or beacon lenses.
 let du=dpdx(c.chart);let dv=dpdy(c.chart);
 if(!c.frontFacing&&id>0u&&id<5u){discard;}
 var tint=c.paint;
 if(id<2u){
  let axis=normalize(c.normalSign)*select(-1.,1.,c.frontFacing);
  let dusk=nightfall();
  let key=sunlit(c.at,axis)*sunlightPower()*(1.-dusk);
  let fill=daylightIrradiance(axis)*(.78-.61*dusk)+vec3f(.21,.16,.14);
  let direct=max(0.,dot(cityFxSun.xyz,axis)+.12)*vec3f(1.67,1.45,1.25)*key;
  var light=fill+direct+firelight(c.at,axis);
  if(c.chart.y<-.5&&c.chart.y> -1.5){
   // The three colours of the original webbing share one curved strip.
   let edge=abs(2.*c.chart.x-1.);
   let tape=mix(vec3f(.888,.947,.694),vec3f(.694,.847,.04),smoothstep(.39,.49,edge));
   tint*=mix(tape,vec3f(.791,.138,.006),smoothstep(.78,.87,edge));
   light+=vec3f(.20+.21*dusk);
  }
  tint*=light;
 }else if(id==2u){
  tint*=textureSampleGrad(paddleFaces,linearSampler,c.chart,i32(round(c.info.y)),du,dv).rgb;
 }else if(id==5u){
  tint*=textureSampleGrad(paddleGate,linearSampler,c.chart,du,dv).rgb;
 }else if(id>=6u){
  tint*=textureSampleGrad(paddleWing,linearSampler,c.chart,du,dv).rgb;
 }
 return vec4f(aerial(tint,c.at),1.);
}
`;
