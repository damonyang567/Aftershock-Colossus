// One depth-tested draw. The dial, enamel aura and alternate landing
// share the same 40-segment rings and two quads as the original call.
import {callShine as shine} from "./dropSurface.js";
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const attributes={collectLight:"float32x4"};
export const detailRange=[1,1];
export const pipeline={cullMode:"back",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}
}};
export function mesh(m){shine(m)}
export const shader=`
struct VertexOutput {at:vec3f,chart:vec3f,tint:vec4f,part:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 c.at=camera.at-camera.forward;
 if(!isMainCamera){return c;}
 let place=obCallerPose[0];
 if(place.w<=0.){return c;}
 let light=obCallerPose[2];let rings=obCallerPose[5];let fork=obCallerPose[6];
 let part=v.collectLight.z;
 c.part=part;
 if(part<1.5){
  let alt=part>.5;
  let count=select(rings.x,rings.y,alt);
  let sector=v.collectLight.w;
  if(sector>=count){return c;}
  let pos=select(vec3f(place.x,obCallerPose[1].w,place.z),vec3f(fork.x,rings.w,fork.z),alt);
  c.at=pos+vec3f(v.at.x,0.,-v.at.y)*2.*select(light.w,rings.z,alt);
  let ink=select(obCallerPose[4],obCallerPose[7],alt);
  // Three long sparks per turn, in time with the printed corona.
  // A draining gold dial keeps its crest on the last live sector.
  let phase=fract(.075*sector-.477465*light.z+.5);
  let sweep=max(0.,1.-5.*abs(phase-.5));
  let crest=select(sweep,max(0.,1.-.25*(count-1.-sector)),count<40.);
  let rim=select(1.72,.48,dot(v.at.xy,v.at.xy)>.061);
  let gleam=crest*crest;
  c.tint=vec4f((ink.rgb*(rim+.72*gleam)+vec3f(.48*gleam))*ink.a,ink.a);
 }else if(part<2.5){
  let xy=obCallerSpin(v.at.xy,light.z)*(place.w*light.x);
  // The backmost rim reaches .22 m at full tilt. A coplanar halo
  // otherwise cuts a bright stripe through the face as it rocks.
  c.at=place.xyz+camera.right*xy.x+camera.up*xy.y+camera.forward*(.23*place.w);
  c.chart=vec3f(v.collectLight.xy,light.y);
  let aura=obCallerPose[3];
  // Radius in the rotating sprite's UVs, just beyond the .42 m medal.
  let radius=.46/light.x;
  c.tint=vec4f(aura.rgb*aura.a*(.9+.84*aura.a),radius*radius);
 }else{
  if(rings.y<.5){return c;}
  c.at=fork.xyz+fork.w*(camera.right*v.at.x+camera.up*v.at.y);
  c.tint=obCallerPose[7];
  c.chart=vec3f(v.collectLight.xy,select(32.,33.,c.tint.x>.9));
 }
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.chart.x,1.-c.chart.y);
 let dx=dpdx(uv);let dy=dpdy(uv);
 if(c.part<1.5){return c.tint;}
 let ink=textureSampleGrad(obCallerPaper,linearSampler,uv,i32(round(c.chart.z)),dx,dy);
 let p=abs(uv-.5);
 if(c.part<2.5){
  let lip=max(0.,1.-105.*abs(dot(p,p)-c.tint.a));
  return vec4f(c.tint.rgb*(ink.rgb*ink.a+.46*lip*lip),0.);
 }
 // Leave the duration untouched. Feather a second, additive edge into
 // the transparent corners of the printed diamond, inside the same quad.
 let edge=max(0.,1.-6.*abs(p.x+p.y-.49));
 let fade=min(1.,14.*(.5-max(p.x,p.y)));
 let glow=c.tint.rgb*(edge*edge*fade*c.tint.a);
 return vec4f(ink.rgb*ink.a+glow,ink.a);
}
`;
