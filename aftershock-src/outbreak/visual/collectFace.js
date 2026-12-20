// The original enamel face and its milled rim. Shared wave-local buffer.
// All rows are already in world coordinates, with no collider or shadow.
import {dropSheet} from './collectPrint.js';
import {dropBytes} from './collectMotion.js';
import {stamp} from './dropSurface.js';
export const local=true;
export const schema='bool';
export const pointerEvents='none';
export const attributes={collectStamp:'float32x4'};

export const detailRange=[1,1];
export const buffers={obCallerPose:dropBytes};
export const textures={obCallerPaper:{source:dropSheet(),cell:[256,256]}};
export function mesh(m){stamp(m)}
export const shader=`
var<storage,read> obCallerPose:array<vec4f>;
struct VertexOutput {at:vec3f,chart:vec2f,@interpolate(flat) layer:i32}
fn obCallerSpin(p:vec2f,a:f32)->vec2f{
 return vec2f(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));
}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 c.at=camera.at-camera.forward;
 if(!isMainCamera){return c;}
 let place=obCallerPose[0u];let turn=obCallerPose[1u];
 if(place.w<=0.){return c;}
 let xy=obCallerSpin(v.at.xy,turn.y);
 let face=v.collectStamp.z>.5;
 let z=v.at.z+select(0.,.053,face);
 let zx=obCallerSpin(vec2f(z,xy.x),turn.x);
 c.at=place.xyz+place.w*(camera.right*zx.y+camera.up*xy.y-camera.forward*zx.x);
 c.chart=vec2f(v.collectStamp.x,1.-v.collectStamp.y);
 // Alternate the polished and cut faces of the existing forty flutes.
 c.layer=select(-1-(i32(v.collectStamp.w)&1),i32(turn.z),face);
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 // A third of a mip sharper keeps the call gaps open as the medal rocks.
 // Derivatives must precede the rim branch. The brass needs no atlas read.
 let dx=dpdx(c.chart);let dy=dpdy(c.chart);
 if(c.layer<0){
  return select(vec4f(.28,.107,.028,1.),vec4f(1.1,.61,.18,1.),c.layer== -1);
 }
 let ink=textureSampleGrad(obCallerPaper,linearSampler,c.chart,c.layer,dx*.8,dy*.8);
 return vec4f(ink.rgb*1.41,1.);
}
`;
