import {textures as mist} from './outbreak/camera/vergeArt.js';
export const textures=mist;
export const schema={count:"u32"};
export const detailRange=[1,1];
export const local=true;
export const pointerEvents="none";

export const vertexCount=6;
export const instances="vergeMist_count";
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}
}};
export const shader=`
struct VertexOutput {at:vec3f, st:vec2f, amount:f32, halo:f32}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let j=2u*i;let row=bwVergePose[8u+j];let data=bwVergePose[9u+j];
 let p=array<vec2f,6>(vec2f(-.5,-.5),vec2f(.5,-.5),vec2f(.5,.5),vec2f(-.5,-.5),vec2f(.5,.5),vec2f(-.5,.5))[v.vertexIndex];
 let co=cos(data.y);let si=sin(data.y);
 var c:VertexOutput;
 if(!isMainCamera||camera.fov<=0.){c.at=camera.at-camera.forward;return c;}
 let source=row.xyz+vec3f(row.w*(mat2x2f(co,si,-si,co)*p),0.);
 c.at=bwVergeProject(source*bwVergeWeight(source));
 c.st=vec2f(.5+p.x,.5-p.y);c.amount=data.x;c.halo=data.z;
 return c;
}
fn bwVergePigment(row:vec4f,ember:f32,halo:bool,opacity:f32)->vec4f{
 let pigment=select(row.rgb,vec3f(1.,.144128471,.018500220),halo);
 let alpha=opacity*select(row.a,ember,halo);
 return vec4f(pigment*alpha,select(alpha,0.,halo));
}
fn fragment(c:VertexOutput)->vec4f{
 let cloud=textureSample(bwVergeCloud,linearSampler,c.st);
 let ember=textureSample(bwVergeGlow,linearSampler,c.st).a;
 return bwVergePigment(cloud,ember,c.halo>.5,c.amount);
}
`;
