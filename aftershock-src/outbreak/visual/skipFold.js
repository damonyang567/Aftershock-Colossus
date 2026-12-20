import {foldedMoves} from "./skipPose.js";
import {paperPart} from "./skipParts.js";
export const local=true;
export const schema="bool";
export const pointerEvents="none";
export const attributes={paperTint:"float32x4",paperPartId:"float32"};
export const buffers={foldedMoves};
export const pipeline={cullMode:"none",blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}};
export function mesh(m){
 paperPart(m,"dog");paperPart(m,"contact",20);paperPart(m,"halo",21);
 for(let i=0;i<7;i++)paperPart(m,"stars",22+i);
}
export const shader=`
var<storage,read> foldedMoves:array<vec4f>;
struct VertexOutput{at:vec3f,light:vec4f}
fn foldedPaperColor(t:vec3f)->vec3f{
 return select(pow((t+.055)/1.055,vec3f(2.4)),t/12.92,t<=vec3f(.04045));
}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 let j=5u*u32(v.paperPartId);
 let m=mat4x4f(foldedMoves[j],foldedMoves[j+1u],foldedMoves[j+2u],foldedMoves[j+3u]);
 var c:VertexOutput;c.at=(m*vec4f(v.at*128.,1.)).xyz;c.light=v.paperTint;
 if(v.paperPartId==20.){c.light=vec4f(foldedPaperColor(vec3f(40.,20.,33.)/255.),c.light.a);}
 if(v.paperPartId==21.){c.light=vec4f(foldedPaperColor(vec3f(255.,218.,100.)/255.),c.light.a);}
 c.light.a*=foldedMoves[j+4u].x;
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 if(c.light.a<=0.){discard;}
 return vec4f(c.light.rgb*c.light.a,c.light.a);
}
`;
