// The original enamel face and its milled rim. Shared wave-local buffer.
// All rows are already in world coordinates, with no collider or shadow.
import {dropSheet} from './dropPrint.js';
import {poses,medalCount} from './dropMotion.js';
import {streetStamp} from './dropSurface.js';
export const local=true;
export const schema='bool';
export const pointerEvents='none';
export const attributes={dropStamp:'float32x4'};
export const instances=medalCount;
export const detailRange=[1,1];
export const buffers={obMedalPose:poses};
export const textures={obMedalPaper:{source:dropSheet(),cell:[256,256]}};
export function mesh(m){streetStamp(m)}
export const shader=`
var<storage,read> obMedalPose:array<vec4f>;
struct VertexOutput {at:vec3f,chart:vec3f,@interpolate(flat) layer:i32}
fn obMedalSpin(p:vec2f,a:f32)->vec2f{
 return vec2f(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));
}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;
 let j=5u*i;let place=obMedalPose[j];
 c.at=camera.at-camera.forward;
 if(place.w<=0.||!isMainCamera){return c;}
 let turn=obMedalPose[j+1u];
 let face=v.dropStamp.z>.5;
 let glow=obMedalPose[j+3u];
 if(turn.z<0.){
  // Project the enamel quad as a screen-space strip.
  let depthAlong=.16;
  let span=2.*depthAlong*tan(.5*camera.fov);
  let height=max(1.,camera.resolution.y);
  let ratio=camera.resolution.x/height;
  // Give the second line room on short landscape screens, while the
  // portrait cap keeps the punch-in and its badge inside both edges.
  let size=min(.72*ratio,clamp(216./height,.42,.72));
  let center=camera.at+camera.forward*depthAlong+camera.up*(span*.211);
  if(face){
   let p=v.dropStamp.xy*2.-1.;
   let index=-1.-turn.z;
   let sheet=select(0.,1.,index>=3.);
   let halfRow=select(42.,32.,index>=3.);
   let line=index-3.*sheet;
   c.at=center+span*size*turn.y*(camera.right*p.x*.5+camera.up*p.y*.16);
   c.chart=vec3f(.5+p.x*.498,(halfRow*(1.+2.*line)-p.y*(halfRow-1.))/256.,turn.x);
   c.layer=2+i32(sheet);
  }else{
   let t=turn.x;
   if(t>=1.){return c;}
   let segment=v.dropStamp.w;
   let seed=fract((segment+1.)*.618034);
   let angle=.15707963*(segment+.22)+.19*t;
   let dir=vec2f(cos(angle),sin(angle));
   let tip=v.dropStamp.y;
   let side=v.dropStamp.x;
   let r=.45+(.27+.44*seed)*(1.-(1.-t)*(1.-t))+tip*(.06+.2*seed)*(1.-t);
   let q=dir*vec2f(r,.34*r)+vec2f(-dir.y,dir.x)*side*(1.-tip*.82)*.023*(1.-t);
   c.at=center+span*size*(camera.right*q.x+camera.up*q.y);
   c.chart=mix(glow.rgb,vec3f(1.),tip*.63)*(1.85-.8*t);c.layer=-1;
  }
  return c;
 }
 // The rocking cap always faces out. Compress depth ahead of the
 // additive sprite so it cannot wash out the silhouette at full tilt.
 // A half-turn puts the rim on the exposed side and keeps its winding.
 let rim=select(v.at.xy,-v.at.xy,turn.x>0.);
 let xy=select(rim,obMedalSpin(v.at.xy,turn.y),face);
 let z=v.at.z+select(0.,.053,face);
 let zx=obMedalSpin(vec2f(z,xy.x),turn.x);
 c.at=place.xyz+place.w*(camera.right*zx.y+camera.up*xy.y-camera.forward*(.058+.12*zx.x));
 if(face){
  c.chart=vec3f(v.dropStamp.x,1.-v.dropStamp.y,turn.x);c.layer=i32(turn.z);
 }else{
  let flash=max(0.,1.-abs(rim.y*4.+turn.x*2.));
  let cut=select(.38,1.,u32(v.dropStamp.w)%4u<2u);
  c.chart=glow.rgb*cut*(select(.56,1.2,v.at.z>0.)+flash*flash*2.4);c.layer=-1;
 }
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let dx=dpdx(c.chart.xy);let dy=dpdy(c.chart.xy);
 if(c.layer<0){return vec4f(c.chart,1.);}
 // Keep fine gaps between the cartridges and the skull sockets on a
 // small screen. The rim and burst triangles never read the atlas.
 let ink=textureSampleGrad(obMedalPaper,linearSampler,c.chart.xy,c.layer,.8*dx,.8*dy);
 if(ink.a<.48){discard;}
 if(c.layer==2||c.layer==3){
  let gleam=1.-smoothstep(.0,.13,abs(c.chart.x-1.36*c.chart.z+.17));
  return vec4f(ink.rgb*(1.2+.85*gleam),1.);
 }
 let p=c.chart.xy-.5;
 let glint=1.-smoothstep(.0,.1,abs(p.x+.38*p.y-1.68*c.chart.z));
 let edge=smoothstep(.16,.22,dot(p,p));
 return vec4f(ink.rgb*(1.64+edge+1.22*glint)+vec3f(.043*glint),1.);
}
`;
