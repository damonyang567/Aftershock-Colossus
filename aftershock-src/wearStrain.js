import {textures as images,surface} from "./outbreak/cast/art/strain.js";
export const textures=images;
// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearStrain_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const shader=`struct VertexOutput {at:vec3f,point:vec3f,axis:vec3f,uv:vec2f,base:vec3f,dye:vec3f,variantInfo:vec3f}
fn vertex(v:VertexInput,k:Thing,job:u32)->VertexOutput{
 var c:VertexOutput;
 let sampleId=0u;let batch=job;
 var start=0u;
 {
  let end=u32(castPose[115u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[53u])+19u*(block/5u);
   let index=(block%5u)*192u+v.vertexIndex;
   let vid=castU(537812u+select(0u,index,index<810u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(266970u+3u*vid),castF(266971u+3u*vid),castF(266972u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(268026u+2u*vid),castF(268027u+2u*vid));
   c.base=vec3f(castF(268378u+3u*vid),castF(268379u+3u*vid),castF(268380u+3u*vid));
   c.variantInfo=vec3f(53.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(267498u+3u*vid),castF(267499u+3u*vid),castF(267500u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 {
  let end=u32(castPose[116u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[54u])+19u*(block/1u);
   let index=(block%1u)*192u+v.vertexIndex;
   let vid=castU(539502u+select(0u,index,index<126u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(269311u+3u*vid),castF(269312u+3u*vid),castF(269313u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(269551u+2u*vid),castF(269552u+2u*vid));
   c.base=vec3f(castF(269631u+3u*vid),castF(269632u+3u*vid),castF(269633u+3u*vid));
   c.variantInfo=vec3f(54.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(269431u+3u*vid),castF(269432u+3u*vid),castF(269433u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 {
  let end=u32(castPose[117u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[55u])+19u*(block/1u);
   let index=(block%1u)*192u+v.vertexIndex;
   let vid=castU(540060u+select(0u,index,index<36u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(269814u+3u*vid),castF(269815u+3u*vid),castF(269816u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(269976u+2u*vid),castF(269977u+2u*vid));
   c.base=vec3f(1.);
   c.variantInfo=vec3f(55.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(269895u+3u*vid),castF(269896u+3u*vid),castF(269897u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 {
  let end=u32(castPose[118u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[56u])+19u*(block/1u);
   let index=(block%1u)*192u+v.vertexIndex;
   let vid=castU(540736u+select(0u,index,index<126u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(270048u+3u*vid),castF(270049u+3u*vid),castF(270050u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(270288u+2u*vid),castF(270289u+2u*vid));
   c.base=vec3f(1.);
   c.variantInfo=vec3f(56.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(270168u+3u*vid),castF(270169u+3u*vid),castF(270170u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 {
  let end=u32(castPose[120u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[58u])+19u*(block/9u);
   let index=(block%9u)*192u+v.vertexIndex;
   let vid=castU(548082u+select(0u,index,index<1728u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(270466u+3u*vid),castF(270467u+3u*vid),castF(270468u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(271441u+2u*vid),castF(271442u+2u*vid));
   c.base=vec3f(castF(272091u+3u*vid),castF(272092u+3u*vid),castF(272093u+3u*vid));
   c.variantInfo=vec3f(58.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(273066u+3u*vid),castF(273067u+3u*vid),castF(273068u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 {
  let end=u32(castPose[121u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[59u])+19u*(block/28u);
   let index=(block%28u)*192u+v.vertexIndex;
   let vid=castU(570556u+select(0u,index,index<5280u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(274905u+3u*vid),castF(274906u+3u*vid),castF(274907u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(277734u+2u*vid),castF(277735u+2u*vid));
   c.base=vec3f(castF(279620u+3u*vid),castF(279621u+3u*vid),castF(279622u+3u*vid));
   c.variantInfo=vec3f(59.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(282449u+3u*vid),castF(282450u+3u*vid),castF(282451u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 {
  let end=u32(castPose[122u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[60u])+19u*(block/10u);
   let index=(block%10u)*192u+v.vertexIndex;
   let vid=castU(583844u+select(0u,index,index<1800u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(287918u+3u*vid),castF(287919u+3u*vid),castF(287920u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(289010u+2u*vid),castF(289011u+2u*vid));
   c.base=vec3f(castF(289738u+3u*vid),castF(289739u+3u*vid),castF(289740u+3u*vid));
   c.variantInfo=vec3f(60.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(290830u+3u*vid),castF(290831u+3u*vid),castF(290832u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 {
  let end=u32(castPose[123u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[61u])+19u*(block/38u);
   let index=(block%38u)*192u+v.vertexIndex;
   let vid=castU(614794u+select(0u,index,index<7200u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(292822u+3u*vid),castF(292823u+3u*vid),castF(292824u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(296797u+2u*vid),castF(296798u+2u*vid));
   c.base=vec3f(castF(299447u+3u*vid),castF(299448u+3u*vid),castF(299449u+3u*vid));
   c.variantInfo=vec3f(61.,f32(sampleId),length(pose[2].xyz));
   let n=vec3f(castF(303422u+3u*vid),castF(303423u+3u*vid),castF(303424u+3u*vid));
   let a=pose[0].xyz;let b=pose[1].xyz;let d=pose[2].xyz;
   c.axis=normalize(a*n.x/max(dot(a,a),1.e-20)+b*n.y/max(dot(b,b),1.e-20)+d*n.z/max(dot(d,d),1.e-20));
   c.point=(pose*vec4f(p,1.)).xyz;
   c.at=c.point;
   if(pose[0].w>0.){c.at.y=max(c.at.y,pose[0].w-1024.012);}
   return c;
  }
  start=end;
 }
 return c;
}

fn stirShade(c:VertexOutput)->bool{return true;}

${surface}`;
