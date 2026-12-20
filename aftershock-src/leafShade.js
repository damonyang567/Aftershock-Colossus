import {citySpan} from './standby.js';
import {lengthInSun,inSun} from './sunMaps.js';
const its=inSun('crowns');
// The shade of every crown at rest. The wind that moves a leaf there moves
// its shadow by half a texel, so it stands: the map of the sun keeps it
// with the street, and is drawn again only where something does move. One
// spray of each pair at twice the area fills the same crown.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const pipeline={topology:"triangle-strip"};
export const vertexCount=4;
export const instances=lengthInSun('crowns');
citySpan(spawn({leafShade:true,at:[1,0,9,0],size:[352,184,380]}));
export const shader=`
struct VertexOutput{at:vec3f,uv:vec2f,@interpolate(flat) choice:f32}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let none=VertexOutput(camera.at-camera.forward,vec2f(0.),0.);
 if(i/5u>=${its.count}){return none;}
 let pack=cityFxGreen[${its.at('i/5u')}];let stem=2u*(i%5u);
 if(stem>=shootCount(pack.w)){return none;}
 let s=restingSpray(pack,stem,v.vertexIndex%4u,1.4142);
 if(s.gradeG.x>=24.){
  // Follow the four-pinna groups of the visible leaf. The end of a
  // shadow bank reaches .654 of the full blade, so its quadratic
  // sweep is scaled by .654 squared. Interpolate both from corners.
  let phase=fract(s.gradeG.x);
  let lane=(s.uv.x+(.0821*phase-.056)*s.uv.y)*s.gradeG.y+phase;
  // At 2048 cells the phone resolves every other light gap. Keep
  // those on the same leaf boundaries, with the same average shade.
  let weight=select(vec3f(.248,.579,.25),vec3f(.124,.829,.60),camera.resolution.x<=2048.);
  return VertexOutput(s.at,vec2f(weight.x*lane,weight.y-weight.z*s.uv.y),s.gradeG.x);
 }
 return VertexOutput(s.at,s.uv,s.gradeG.x);
}
fn cityFxShade(c:VertexOutput)->bool{
 // Only the stationary, texel-locked map resolves these gaps.
 // Wind and detached branches retain the integrated coarse profile.
 if(c.choice>=24.){return abs(fract(c.uv.x)-.5)<c.uv.y;}
 return blade(c.uv,c.choice).x<.97;
}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
