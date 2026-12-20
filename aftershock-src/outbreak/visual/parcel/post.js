// Parcel chest, enamel plate and folding tickets from Last Ride Out.
// All share the same local owner pose and Aftershock's world depth.
import {parcelPose,dispatchSheet,poseWGSL} from './fit.js';
import {badge,parcelMesh} from './base.js';
export const schema='bool',local=true,pointerEvents='none';
export const detailRange=[1,1],bounds=[4,5,4];
export const buffers={obGalePose:parcelPose};
export const textures={obGaleBadge:{source:badge},obGaleTicket:{source:dispatchSheet}};
export const attributes={obCaseAxis:'float32x3',obCaseInk:'float32x3',obCaseTag:'float32x3'};
export function mesh(m){parcelMesh(m)}
export const shader=`
${poseWGSL}
struct VertexOutput{at:vec3f,timberAt:vec3f,timberAxis:vec3f,pigment:vec3f,mark:vec2f,part:f32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let id=u32(v.obCaseTag.z+.5);
 let show=obGalePose[34];
 if((id>=2u&&id<4u&&show.x<.5)||(id>=4u&&show.y<.5)){c.at=obGalePose[3].xyz;return c;}
 let mat=obParcelMatrix(select(4u*id,10u+4u*id,id>=2u));
 c.timberAt=v.at*8.;
 c.at=(mat*vec4f(c.timberAt,1.)).xyz;
 c.timberAxis=(mat*vec4f(v.obCaseAxis,0.)).xyz;
 c.pigment=v.obCaseInk;c.mark=v.obCaseTag.xy;c.part=f32(id);
 return c;
}
fn parcelGrain(uv:vec2f)->f32{return cityFxHash(floor(uv*128.));}
fn fragment(c:VertexOutput)->vec4f{
 let uvPrint=vec2f(c.mark.x,1.-c.mark.y);
 let uvNote=vec2f(c.pigment.x,1.-c.pigment.y);
 let du=dpdx(uvPrint);let dv=dpdy(uvPrint);
 let nu=dpdx(uvNote);let nv=dpdy(uvNote);
 if(c.part>1.5){
  if(c.part<3.5){
   if(!c.frontFacing){discard;}
   let paper=textureSampleGrad(obGaleTicket,linearSampler,uvNote,nu,nv).rgb;
   return vec4f(aerial(paper,c.at),1.);
  }
  let foil=select(vec3f(.195,1.,.666),vec3f(1.,.533,.060),obGalePose[34].z>.5);
  return vec4f(aerial(c.pigment*foil,c.at),1.);
 }
 let p=c.timberAt;
 let dark=nightfall();
 let finish=floor(.5-c.mark.x);
 let brass=f32(finish==2.);
 let lamp=f32(finish==3.);
 let enamel=f32(finish==5.);
 let foil=f32(finish==6.);
 let printFace=step(0.,c.mark.x);
 let badge=f32(finish==7.);
 let piping=f32(finish==8.);
 let well=f32(finish==9.);
 let uv=vec2f(p.x-.63*p.z,p.y+.45*p.z);
 let fleck=parcelGrain(uv*2.3)-.52;
 let drag=parcelGrain(uv*vec2f(.66,7.1))-.52;
 let rub=clamp(1.+fleck*1.05+drag*.47,.54,1.35);
 let printInk=textureSampleGrad(obGaleBadge,linearSampler,uvPrint,du,dv).rgb;
 var pigment=select(c.pigment,printInk,printFace>.5);
 let timber=vec2f(p.x*.71,p.y*9.1+.085*sin(4.7*p.x)+.12*fleck);
 let grainY=parcelGrain(timber)-.51;
 if(finish==10.){pigment*=clamp(1.+grainY*1.65+.26*drag,.56,1.21);}
 let rough=clamp(.77-.48*brass-.44*enamel-.38*foil-.32*printFace+.54*fleck+.22*drag,.23,.91);
 let metal=.71*brass+.19*foil;
 var ao=.47+.53*smoothstep(.04,.38,p.y);
 ao*=1.-foil*(.66-.48*smoothstep(.18,.38,length(p.xz)));
 let color=pigment*ao*rub*(1.-.24*foil);
 let n=normalize(c.timberAxis);
 let eye=normalize(camera.at-c.at);
 let R=normalize(reflect(-eye,n));
 let grazing=pow(1.-clamp(dot(n,eye),0.,1.),4.);
 let gloss=mix(vec3f(.029),pigment*.67,brass);


 let panorama=daylightIrradiance(R);
 let sky=panorama*(.39+2.1*smoothstep(-.2,.5,R.y))*mix(vec3f(1.),vec3f(.073,.119,.18),dark);
 let reflections=sky*mix(gloss,vec3f(.88),grazing);
 let tint=obGalePose[16].rgb;
 let beat=obGalePose[16].w;
 let power=obGalePose[17].x;
 let gleam=badge*(.51+.24*dark+beat)+piping*(.16+.23*dark+.61*beat+power)+well*(.04+.05*dark+power*1.7);
 var added=reflections*ao*(.94-.66*rough);
 added+=pigment*(lamp*(.42+.18*dark)+printFace*(.027+.27*dark)+foil*(.012+.085*dark)*ao);
 added+=tint*gleam;
 let sun=max(0.,dot(n,cityFxSun.xyz))*sunlit(c.at,n)*sunlightPower()*(1.-dark);
 let lit=color*(daylightIrradiance(n)*.58+.145+sun)*mix(vec3f(1.),vec3f(.32,.43,.57),dark);
 return vec4f(aerial(lit+added,c.at),1.);
}
`;
