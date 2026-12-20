// Last Ride Out parcelBeam.js, projected directly in ship or town space.
import {parcelPose,poseWGSL} from './fit.js';
export const buffers={obGalePose:parcelPose};
export const bounds=[4,5,4];
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const attributes={beamMark:"float32x2"};
export const pipeline={cullMode:"back",depthWriteEnabled:false,blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"zero",dstFactor:"one"}}};
export function mesh(m){
 for(const i of [0,2,1,2,3,1]){
  const u=i%2,v=1-(i>>1);
  m.vertex((u-.5)*1.92/8,(v-.5)*1.8/8,0,u,v);
 }
}
export const shader=`
${poseWGSL}
struct VertexOutput {at:vec3f, mark:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;c.at=(obParcelMatrix(12u)*vec4f(v.at*8.,1.)).xyz;
 c.mark=v.beamMark;return c;
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.mark*2.-1.;
 let x=p.x*(1.-.27*c.mark.y);
 let band=floor(x*43.);
 let seed=fract(sin(band*75.39)*123.78);
 let line=abs(fract(x*43.)-.5);
 let time=obGalePose[17].z;
 let flare=(1.-smoothstep(0.,.13,line))*pow(fract(seed-time*(.41+.35*seed)+c.mark.y),24.);
 let shaft=.38+.18*sin(36.*x+time*2.)+.15*cos(23.*x-time*4.);
 let glow=pow(1.-c.mark.y,2.)*shaft+flare+.13*exp(-p.y*p.y*6.);
 let alpha=glow*(obGalePose[17].x+obGalePose[16].w*.49)*(1.-smoothstep(.48,.93,abs(p.x)))*(1.-smoothstep(.68,1.,c.mark.y));
 return vec4f(obGalePose[16].rgb*alpha,alpha);
}
`;
