// A shrinking, translucent landing arc and the source 128-pixel radial
// glow. Only the glow is additive. Both test against real street depth.
import {paperGlowMesh} from "./paperMesh.js";
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const attributes={relaySegment:"float32"};
export const detailRange=[1,1];
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}
}};
function falloff(){
 const tile=new OffscreenCanvas(128,128);
 try{
 const g=tile.getContext("2d");if(!g)return tile;
 const r=g.createRadialGradient(64,64,0,64,64,64);
 for(const [x,a] of [[0,1],[.04,.86],[.12,.44],[.28,.18],[.56,.05],[1,0]])r.addColorStop(x,'rgba(255,255,255,'+a+')');
 g.fillStyle=r;g.fillRect(0,0,128,128);
 }catch{}
 return tile;
}
export const textures={relayFalloff:{source:falloff()}};
export function mesh(m){paperGlowMesh(m)}
export const shader=`
struct VertexOutput {at:vec3f,uv:vec2f,glow:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 if(relayFlight[3].w<.5){return c;}
 if(v.relaySegment<0.){
  let h=relayFlight[0];let size=relayFlight[1].z;
  c.at=h.xyz+size*(camera.right*v.at.x+camera.up*v.at.y);
  c.uv=v.at.xy+.5;c.glow=1.;
 }else{
  if(v.relaySegment>=relayFlight[3].w){return c;}
  let p=relayFlight[2];
  c.at=p.xyz+vec3f(v.at.x,0.,-v.at.y)*4.*p.w;
 }
 return c;
}
fn obRelayLinear(rgb:vec3f)->vec3f{
 return select(rgb/12.92,pow((rgb+.055)/1.055,vec3f(2.4)),rgb>vec3f(.04045));
}
fn fragment(c:VertexOutput)->vec4f{
 let halo=textureSample(relayFalloff,linearSampler,c.uv);
 let sun=obRelayLinear(vec3f(255.,209.,102.)/255.)*(.76*halo.a);
 return select(vec4f(obRelayLinear(relayFlight[3].rgb)*.85,.85),vec4f(sun,0.),c.glow>.5);
}
`;
