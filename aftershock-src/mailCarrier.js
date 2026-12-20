import {letter,dart} from "./outbreak/mail/form.js";
import {stationery} from "./outbreak/mail/art.js";
import {mailPacket} from "./outbreak/mail/motion.js";

// Opaque geometry. The two sides of the envelope have independent prints,
// and only the lower corners flex. The clip stays over the mailbox socket.
export const schema={part:"u8"};
export const local=true;
export const pointerEvents="none";
export const detailRange=[1,1];
export const textures={mailPaper:{source:stationery()}};
export const buffers={mailPacket};
export const attributes={mailDye:"float32x3",mailFace:"float32x2",mailAxis:"float32x3",mailFold:"float32x2"};
export function mesh(m,lod,t){
 if(t.mailCarrier.part===0)letter(m);
 else dart(m);
}
export const shader=`
var<storage,read> mailPacket:array<vec4f>;
struct VertexOutput {at:vec3f,paint:vec4f,axis:vec3f,chart:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 let part=u32(mailCarrier_part(k));
 let j=part*4u;
 let pose=mat4x4f(mailPacket[j],mailPacket[j+1u],mailPacket[j+2u],mailPacket[j+3u]);
 var c:VertexOutput;
 c.at=(pose*vec4f(select(5.,2.,part==1u)*v.at+vec3f(0.,v.mailFold*mailPacket[8].x),1.)).xyz;
 c.paint=vec4f(v.mailDye,f32(part));
 c.axis=(pose*vec4f(v.mailAxis,0.)).xyz;
 c.chart=vec2f(v.mailFace.x,1.-v.mailFace.y);
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let stock=textureSample(mailPaper,linearSampler,c.chart).rgb;
 if(c.paint.w>.5){return vec4f(aerial(c.paint.rgb,c.at),1.);}
 if(!c.frontFacing){discard;}
 let n=normalize(c.axis);
 let illumination=daylightIrradiance(n)*.57+.17+max(0.,dot(cityFxSun.xyz,n))*sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
 let emission=vec3f(1.,.327778098,.337163615)*mailPacket[8].y;
 let light=stock*(illumination*c.paint.rgb+emission);
 return vec4f(aerial(light,c.at),1.);
}
`;
