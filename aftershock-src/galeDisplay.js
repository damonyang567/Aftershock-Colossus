// Last Ride Out parcelOffer.js. Its atlas and finish table stay packed.
// The original four views share each sample. This scene needs one.
import {offerAtlas,offerWGSL} from './outbreak/visual/parcel/offerAtlas.js';
import {parcelPose,poseWGSL} from './outbreak/visual/parcel/fit.js';
export const schema={first:'u32',corners:'u32',groups:'u32'};
export const local=true,pointerEvents='none';
export const vertexCount=96,instances='galeDisplay_groups';
export const bounds=[4,6,4],detailRange=[1,1];
export const buffers={bwOfferArt:offerAtlas,obGalePose:parcelPose};
export const shader=`
${poseWGSL}
${offerWGSL}
struct VertexOutput{at:vec3f,axis:vec3f,pigment:vec4f}
fn vertex(v:VertexInput,k:Thing,group:u32)->VertexOutput{
 var c:VertexOutput;
 let i=group*96u+v.vertexIndex;
 if(i>=u32(galeDisplay_corners(k))){c.at=obGalePose[3].xyz;return c;}
 let h=bwOfferSample(u32(galeDisplay_first(k))+i);
 let mat=obParcelMatrix(35u);
 c.at=(mat*vec4f(h.point,1.)).xyz;
 c.axis=(mat*vec4f(h.axis,0.)).xyz;
 c.pigment=h.tint;
 return c;
}
fn bwOfferEnamel(w:vec3f,n:vec3f,ink:vec4f)->vec3f{
 let lighting=obGalePose[16];let effect=obGalePose[17];
 let beat=lighting.a;let tint=lighting.rgb;let power=effect.x;
 let sun=cityFxSun.xyz;
 let N=normalize(n);let V=normalize(camera.at-w);let R=reflect(-V,N);
 let q=w-obGalePose[39].xyz;
 let k=floor(ink.a+.5);
 let col=ink.rgb;
 let uv=vec2f(q.x-.65*q.z,q.y+.48*q.z);
 let wear=cityFxHash(floor(uv*123.))-.5;
 let metal=f32(k==1.);
 let ndv=max(dot(N,V),0.);
 let env=daylightIrradiance(R);
 let skyLight=.58+.35*N.y;
 let glint=pow(max(dot(R,sun),0.),26.+metal*34.);
 let light=vec3f(skyLight)+vec3f(1.,.79,.59)*(.22+max(dot(N,sun),0.));
 let ao=.52+.48*smoothstep(.04,.51,q.y);
 var c=col*light*(.94+wear*.51)*(1.-.43*metal);
 c+=env*(.052+.38*metal+.35*pow(1.-ndv,4.))+.71*glint*vec3f(1.,.81,.57);
 c*=ao*mix(vec3f(1.),vec3f(.22,.32,.49),effect.y);
 let wash=exp(-abs(q.y-.73)*5.8);
 c+=tint*(.07+col)*wash*(.27+power*2.4+beat);
 if(k==4.){c=col*(1.29+beat);}
 if(k==6.){c=tint*(1.44+power+beat*2.)+.13*beat;}
 if(k==7.){c=tint*(.18+1.5*power+beat);}
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 return vec4f(aerial(bwOfferEnamel(c.at,c.axis,c.pigment),c.at),1.);
}
`;
