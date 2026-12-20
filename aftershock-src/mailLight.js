import {answer,glint} from "./outbreak/mail/art.js";
export const schema={part:"u8"};
export const local=true;
export const pointerEvents="none";
export const detailRange=[1,1];
export const vertexCount=6;
export const textures={mailSeal:{source:glint(false)},mailAutoSeal:{source:glint(true)},mailAnswer:{source:answer}};
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}
}};
export const shader=`
struct VertexOutput {at:vec3f,chart:vec4f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let i=v.vertexIndex;
 let uv=vec2f(select(0.,1.,i==1u||i==2u||i==4u),select(0.,1.,i==2u||i>=4u));
 let story=mailLight_part(k);
 let p=select(vec4f(mailPacket[3].xyz,mailPacket[8].z),mailPacket[10],story>.5);
 let size=select(vec2f(0.,1.),mailPacket[11].xy,story>.5);
 let point=(uv-.5)*size.y;
 let a=cos(size.x);let b=sin(size.x);
 c.at=p.xyz+camera.right*(a*point.x-b*point.y)+camera.up*(b*point.x+a*point.y);
 c.chart=vec4f(uv.x,1.-uv.y,story,p.w);
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let uv=c.chart.xy;
 let glint=select(textureSample(mailSeal,linearSampler,uv),
                  textureSample(mailAutoSeal,linearSampler,uv),mailPacket[8].w>.5);
 let reply=textureSample(mailAnswer,linearSampler,uv);
 let stamp=select(glint,vec4f(aerial(reply.rgb,c.at),reply.a),c.chart.z>.5);
 let a=stamp.a*c.chart.w;
 return vec4f(stamp.rgb*a,a);
}
`;
