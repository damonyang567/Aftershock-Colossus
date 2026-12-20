// One indexed 11 by 11 receiver per animated stance. RGB is premultiplied black.
export const local=true;
export const pointerEvents="none";
export const schema={batches:"u32"};
export const instances="wearFloor_batches";
export const vertexCount=192;
export const detailRange=[1,1];
export const pipeline={depthWriteEnabled:false,blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}}};
// Both native views read one fitted stance and the same terrain bytes.
export function soleDrape(){return ` let vi=select(0u,sampleId,sampleId<600u);
 let index=castU(533340u+vi);
 let pos=vec2f(castF(265702u+3u*index),castF(265704u+3u*index));
 let offset=u32(castPose[52u])+id*39u;
 let model=castMatrix(offset);
 let tint=castFour(offset+16u).xyz;
 let leftPrint=castFour(offset+19u);let rightPrint=castFour(offset+23u);
 let leftGrade=castFour(offset+27u);let rightGrade=castFour(offset+31u);
 let frame=castFour(offset+35u);
 let r=frame.xy;
 let floorPoint=mat2x2f(r.x,r.y,-r.y,r.x)*(pos+frame.zw);
 let pair=id*121u+index;
 let bytes=streetSoles[pair/2u]>>((pair&1u)*16u);
 let surface=vec2f(f32(bytes&255u),f32((bytes>>8u)&255u))*(1./255.)*.510;
 let y=surface.x-.320+tint.x;
 let left=shoeImprint(leftPrint,leftGrade,y,floorPoint);
 let right=shoeImprint(rightPrint,rightGrade,y,floorPoint);
 let bias=surface.y-surface.x;
 var stance=vec4f(bias,tint.yz,1.);
 if(stance.z>=0.){
  let eye=model[3].xyz-camera.at;
  let nearWeight=1.-smoothstep(49.,144.,dot(eye,eye));
  let key=bitcast<f32>(streetSoles[5808u])*nearWeight;
  stance.z=.20+.17*key;
  let waist=.57+dot(floorPoint,floorPoint);
  let body=mix(select(.034,.040,bwCastCompact()),.016,key)/(waist*waist);
  stance.w=(1.-body)*shinLight(leftPrint,y,nearWeight,floorPoint)*shinLight(rightPrint,y,nearWeight,floorPoint);
 }
 let point=vec3f(floorPoint.x,y+bias+.004,floorPoint.y);`}
export function soleDensity(clear){return ` let r2=dot(c.floorPoint,c.floorPoint);
 if(r2>=.718){return ${clear};}
 var shade=0.;
 if(c.stance.z<0.){
  let q=c.floorPoint*vec2f(3.4,1.87);
  let body=select(.24,.39,bwCastCompact())*exp(select(-5.8,-4.3,bwCastCompact())*r2);
  shade=(.47*exp(-dot(q,q))+body)*(1.-c.stance.y);
 }else{
  shade=1.-c.stance.w*soleCover(c.left,c.stance)*soleCover(c.right,c.stance);
  shade*=1.-c.stance.y;
 }
 shade*=1.-.71*smoothstep(.012,.118,c.stance.x);
 shade*=1.-smoothstep(.455,.718,r2);`}
export const shader=`var<storage,read> streetSoles:array<u32>;
// Two words per shape for 62 shapes, then the actor quality flag.
fn bwCastCompact()->bool{return castPose[124u]>.5;}
fn bwCastMenu()->bool{return castPose[124u]>1.5;}
struct VertexOutput{
 at:vec3f,
 floorPoint:vec2f,
 left:vec4f,
 right:vec4f,
 stance:vec4f
}
fn shoeImprint(shoe:vec4f,grade:vec4f,y:f32,floorPoint:vec2f)->vec4f{
 let c=cos(shoe.z);let s=sin(shoe.z);
 let p=mat2x2f(c,s,-s,c)*(floorPoint-shoe.xy);
 let x=(p.x-.119*grade.z)/grade.w;
 let bottom=grade.z*x-.119*grade.w;
 let z=(p.y-grade.x*bottom)/max(.31,grade.y);
 return vec4f(x,z,shoe.w+grade.y*bottom-y,grade.x);
}
fn shinLight(shoe:vec4f,y:f32,nearWeight:f32,floorPoint:vec2f)->f32{
 let lift=max(0.,shoe.w-y-.119);
 let shin=floorPoint-.80*shoe.xy;
 let height=.211+lift;
 let d2=dot(shin,shin)+height*height;
 let leg=.0082*height*inverseSqrt(d2)/d2;
 let thigh=floorPoint-.43*shoe.xy;
 let h=.55+.43*lift;
 let r=dot(thigh,thigh)+h*h;
 return (1.-leg)*(1.-.026*nearWeight*h*h/(r*r));
}
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
 let id=instance/4u;
 let sampleId=(instance%4u)*192u+v.vertexIndex;
${soleDrape()}
 return VertexOutput((model*vec4f(point,1.)).xyz,floorPoint,left,right,stance);
}
fn soleCover(shoe:vec4f,stance:vec4f)->f32{
 let z=clamp(shoe.y,-.092,.212);
 let toe=max(0.,(z-.135)/.077);
 let arch=(z-.023)/.041;
 let separation=shoe.z-z*shoe.w-stance.x+.016*toe*toe+.011*exp(-arch*arch);
 let lift=max(0.,separation);
 let below=smoothstep(-.036,-.006,separation);
 let halfWidth=mix(.056,.068,smoothstep(.023,.118,z));
 let radius=length(vec2f(shoe.x,shoe.y-clamp(shoe.y,-.037,.145)));
 let ends=halfWidth+vec2f(-radius,radius);
 let wall=mix(.087,.054,smoothstep(-.024,.157,z));
 let h=lift+.006+vec2f(wall*smoothstep(-.012,.021,-ends.x),0.);
 let horizon=ends*inverseSqrt(ends*ends+h*h);
 var cover=.5*(horizon.x+horizon.y);
 cover*=below*inverseSqrt(1.+54.*lift*lift);
 let contact=clamp(1.-lift*43.,0.,1.);
 let sky=.945-stance.z*smoothstep(.003,.062,lift);
 var tread=sqrt(max(0.,1.-sky*cover));
 tread*=1.-.23*contact*below*smoothstep(-.031,.005,ends.x);
 return tread;
}
// footLight blends black over display RGB. Here the destination is still
// linear. Match the same loss at exposed middle grey (0.18 / 0.6 in
// westFilmic, or 0.49898778 after sRGB). The blend has no destination read.
fn soleOpacity(shade:f32)->f32{
 if(shade<=0.||shade>=1.){return clamp(shade,0.,1.);}
 // Daylight and the two indoor districts convert scene values directly
 // to sRGB. Match the same 18% grey through that display transform.
 let untoned=nightfall()<.5;
 let x=select(.49898778,.46135613,untoned)*(1.-shade);
 let y=select(pow((x+.055)/1.055,2.4),x/12.92,x<=.04045);
 if(untoned){return clamp(1.-y/.18,0.,1.);}
 // Positive root of the neutral film curve at the darkened display value.
 let a=1.-.983729*y;
 let b=.0245786-.432951*y;
 let linear=(sqrt(b*b+4.*a*(.238081*y+.000090537))-b)/(2.*a);
 return clamp(1.-linear/.3,0.,1.);
}
fn fragment(c:VertexOutput)->vec4f{
${soleDensity("vec4f(0.)")}
 return vec4f(0.,0.,0.,soleOpacity(shade));
}
`;
