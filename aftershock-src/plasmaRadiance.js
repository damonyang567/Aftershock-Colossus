// Last Ride Out 2 energyBurst.js draw, shared by full and compact cameras.
import {energyMesh} from './outbreak/combat/plasmaMesh.js';
import {energyRows} from './outbreak/combat/plasmaRadiance.js';
export const local=true;
export const pointerEvents='none';
export const schema={copies:'u32'};
export const instances='plasmaRadiance_copies';
export const bounds=[760,340,800];
export const detailRange=[1,1];
export const vertexCount=60;
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one'},
 alpha:{srcFactor:'zero',dstFactor:'one'}
}};
export const buffers={obPlasmaPoses:energyRows,obPlasmaPoints:energyMesh};
export const shader=`
var<storage,read> obPlasmaPoses:array<vec4f>;
var<storage,read> obPlasmaPoints:array<vec4f>;
struct VertexOutput{at:vec3f,spark:vec4f,st:vec2f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;
 c.at=camera.at-camera.forward;
 if(!isMainCamera||camera.fov<=0.){return c;}
 let j=5u*i;
 let tint=obPlasmaPoses[j+4u];
 let start=u32(tint.w);
 let index=start+v.vertexIndex;
 if((start==0u&&index>=6u)||index>=330u){return c;}
 let p=obPlasmaPoints[index];
 let pose=mat4x4f(obPlasmaPoses[j],obPlasmaPoses[j+1u],obPlasmaPoses[j+2u],obPlasmaPoses[j+3u]);
 c.at=(pose*p).xyz;
 c.spark=vec4f(tint.rgb,select(0.,1.,start==0u));
 c.st=p.xy*vec2f(1.,-1.)+.5;
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let glow=textureSample(relayFalloff,linearSampler,c.st);
 let opacity=mix(1.,glow.a,c.spark.a);
 if(!c.frontFacing){discard;}
 return vec4f(c.spark.rgb*opacity,0.);
}
`;
