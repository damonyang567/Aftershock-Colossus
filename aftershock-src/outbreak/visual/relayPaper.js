// Local visual geometry for the current pinwheel throw, including its
// three streamers and the spray of folded paper when a catch succeeds.
import {paperMesh} from "./paperMesh.js";
import {paperBytes} from "./paperMotion.js";
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const attributes={relayRow:"float32x4"};
export const detailRange=[1,1];
export const buffers={relayFlight:paperBytes};
export function mesh(m){paperMesh(m)}
export const shader=`
var<storage,read> relayFlight:array<vec4f>;
struct VertexOutput {at:vec3f,ink:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let h=relayFlight[0];let spin=relayFlight[1];let segment=relayFlight[3].w;
 let coord=v.at*4.;
 let id=i32(round(v.relayRow.w));
 var p:vec3f;
 if(id<0){
  if(segment<.5){return c;}
  let xy=obMedalSpin(coord.xy,spin.y);
  let zx=obMedalSpin(vec2f(coord.z,xy.x),spin.x);
  p=h.xyz+h.w*(camera.right*zx.y+camera.up*xy.y-camera.forward*zx.x);
 }else if(id<138){
  if(segment<.5){return c;}
  p=relayFlight[4+id].xyz;
 }else{
  if(f32(id-138)>=spin.w){return c;}
  let j=142+3*(id-138);
  let loc=vec4f(coord,1.);
  p=vec3f(dot(relayFlight[j],loc),dot(relayFlight[j+1],loc),dot(relayFlight[j+2],loc));
 }
 c.at=p;c.ink=v.relayRow.rgb;
 return c;
}
fn fragment(c:VertexOutput)->vec4f{return vec4f(c.ink,1.);}
`;
