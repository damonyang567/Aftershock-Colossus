// Last Ride Out. Authored 64-triangle batches, with the donor's bone
// transforms and material inputs, projected directly into this scene.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearHaze_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const pipeline={depthWriteEnabled:false,blend:{color:{srcFactor:"src-alpha",dstFactor:"one"},alpha:{srcFactor:"zero",dstFactor:"one"}}};
export const shader=`struct VertexOutput {at:vec3f,point:vec3f,axis:vec3f,uv:vec2f,base:vec3f,dye:vec3f,variantInfo:vec3f}
fn vertex(v:VertexInput,k:Thing,job:u32)->VertexOutput{
 var c:VertexOutput;
 let sampleId=0u;let batch=job;
 var start=0u;
 {
  let end=u32(castPose[119u]);
  if(batch<end){
   let block=batch-start;
   let offset=u32(castPose[57u])+19u*(block/1u);
   let index=(block%1u)*192u+v.vertexIndex;
   let vid=castU(540926u+select(0u,index,index<6u));
   let pose=castMatrix(offset);
   let p=vec3f(castF(270431u+3u*vid),castF(270432u+3u*vid),castF(270433u+3u*vid));
   c.dye=castFour(offset+15u).yzw;
   c.uv=vec2f(castF(270455u+2u*vid),castF(270456u+2u*vid));
   c.base=vec3f(1.);
   c.variantInfo=vec3f(57.,f32(sampleId),length(pose[2].xyz));
   c.uv=p.xy;
   var axis=vec2f(0.,length(pose[1].xyz));var across=vec2f(1.,0.);
   if(c.dye.r<0.){
    axis=vec2f(dot(pose[1].xyz,camera.right),dot(pose[1].xyz,camera.up));
    across=vec2f(axis.y,-axis.x)*inverseSqrt(max(.0001,dot(axis,axis)));
   }
   let step=p.x*across*length(pose[0].xyz)+p.y*axis;
   c.point=pose[3].xyz+camera.right*step.x+camera.up*step.y;
   c.at=c.point;
   return c;
  }
  start=end;
 }
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 let v=c.uv;let t=c.dye.g;let a=.5+.5*v.y;
 let p=vec2f(v.x*.041+t*.032,a*.067-t*.214);
 let n=textureSample(strainWear,repeatSampler,p).rgb-.5;
 let fleck=textureSample(strainWear,repeatSampler,p*vec2f(4.1,3.2)+vec2f(0.,t*.277)).rgb-.5;

 if(c.dye.r<0.){
  let x=abs(v.x+.79*a*n.x+.26*fleck.x+.18*sin(t*9.+a*6.));
  let w=(1.-a)*(.68+.71*n.g+.35*fleck.g);
  let rim=(1.-smoothstep(.75,1.,abs(v.x)))*smoothstep(.012,.28,a)*(1.-smoothstep(.69,1.,a));
  let hot=1.-smoothstep(0.,.035+max(0.,w),x);
  let sparks=smoothstep(.25,.41,fleck.r*.84+n.r*.42);
  let flame=rim*(hot*(1.15-.78*a)+sparks*.83+.24*(1.-x));
  return vec4f(1.,.153+.66*flame,.031+.275*flame*flame,clamp(flame*c.variantInfo.z,0.,1.));
 }
 let r=max(0.,1.-dot(v,v));return vec4f(c.dye,c.variantInfo.z*r*r*r);
}
`;
