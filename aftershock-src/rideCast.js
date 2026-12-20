// Direct projection of Last Ride Out's wardrobe. This independent path
// uses the original index, UV, pigment, pose and normal data only.
import {rideLookup} from './outbreak/cast/safeDraw.js';
import {surface,textures as images} from './outbreak/cast/art/safe.js';
export const schema={batches:"u32"};
export const local=true;
export const pointerEvents="none";
export const instances="rideCast_batches";
export const vertexCount=384;
export const detailRange=[1,1];
export const textures=images;
export const buffers={rideLookup};
export const shader=`
var<storage,read> rideLookup:array<u32>;
struct VertexOutput{at:vec3f,axis:vec3f,uv:vec2f,dye:vec3f,part:f32,local:vec3f,pigment:vec3f,traits:vec4f}
fn rideWord(n:u32)->u32{
 if(n<310997u){return castGeometry[n];}
 return castNearGeometry[n-310997u];
}
fn rideHalf(n:u32)->u32{return (rideWord(n>>1u)>>((n&1u)*16u))&65535u;}
fn ridePacked(n:u32)->f32{return max(-1.,f32(bitcast<i32>(rideHalf(n)<<16u)>>16u)/32767.);}
fn rideTriplet(n:u32)->vec3f{return vec3f(bitcast<f32>(rideWord(n)),bitcast<f32>(rideWord(n+1u)),bitcast<f32>(rideWord(n+2u)));}
fn rideShort(n:u32)->vec3f{return vec3f(ridePacked(n),ridePacked(n+1u),ridePacked(n+2u));}
fn ridePose3(n:u32)->vec3f{return vec3f(castPose[n],castPose[n+1u],castPose[n+2u]);}
fn ridePose4(n:u32)->vec4f{return vec4f(ridePose3(n),castPose[n+3u]);}
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
 var o:VertexOutput;o.at=camera.at-camera.forward;
 // At most 60 visible row types. Six bounded comparisons select the
 // last row at or before this instance, including the first batch.
 var s=0u;
 if(instance>=rideLookup[s+512u]){s+=512u;}
 if(instance>=rideLookup[s+256u]){s+=256u;}
 if(instance>=rideLookup[s+128u]){s+=128u;}
 if(instance>=rideLookup[s+64u]){s+=64u;}
 if(instance>=rideLookup[s+32u]){s+=32u;}
 if(instance>=rideLookup[s+16u]){s+=16u;}
 let start=rideLookup[s];let blocks=rideLookup[s+1u];
 if(blocks==0u||instance<start){return o;}
 let job=instance-start;
 let sample=(job%blocks)*384u+v.vertexIndex;
 if(sample>=rideLookup[s+4u]){return o;}
 let p=rideLookup[s+2u]+job/blocks*rideLookup[s+3u];
 let row=rideLookup[s+5u];let cut=rideLookup[s+6u];
 let id=rideHalf(rideLookup[s+11u]+sample);
 if(id>=rideLookup[s+15u]){return o;}
 var xyz=rideTriplet(rideLookup[s+7u]+id*3u);
 let normalAt=rideLookup[s+8u]+id*3u;let textureAt=rideLookup[s+9u]+id*2u;
 let paint=rideLookup[s+10u];
 var normal:vec3f;
 o.traits.w=f32(row);
 if(cut==0u){
  normal=rideShort(normalAt);
  o.uv=vec2f(f32(rideHalf(textureAt)),f32(rideHalf(textureAt+1u)))*(1./65535.);
  o.pigment=rideShort(paint+id*3u);o.traits=ridePose4(p+23u);
 }else{
  normal=rideTriplet(normalAt);
  o.uv=vec2f(bitcast<f32>(rideWord(textureAt)),bitcast<f32>(rideWord(textureAt+1u)));
  o.pigment=vec3f(1.);if(paint>0u){o.pigment=rideTriplet(paint+id*3u);}
  if(cut==2u){o.traits=ridePose4(p+19u);}
 }
 // Preserve the donor's joint weights. Neck-to-chest, shirt-to-waist
 // and thigh-to-shin all use the same three local-space yoke rows.
 let tie=rideLookup[s+12u];
 if(cut==0u){
  // The portrait includes several alternative hair sections in one
  // mesh. Fold unused layers inward, just as the authoring rig does.
  let style=floor(.5*max(0.,o.traits.z));
  let region=(f32(rideHalf(tie+id*4u+3u)>>8u)-127.)/127.;
  let faceType=floor(o.traits.w/32.);
  let alternate=faceType-4.*floor(faceType*.25)>.5;
  let shade=o.pigment.r;
  var fold=alternate&&(shade<-.5||(shade<-.1&&shade>-.3));
  if(shade>.3){
   if(region>.75){fold=style<2.;}
   else if(region>.25){fold=style>0.;}
   else if(region<-.75){fold=style>=2.;}
   else if(region<-.25){fold=style!=1.;}
   fold=fold||(o.traits.z<0.&&(shade>.38||abs(region)>.25));
  }
  let bones=unpack4x8snorm(rideWord(rideLookup[s+14u]+id));
  let expression=unpack4x8snorm(rideWord(rideLookup[s+13u]+id));
  let jaw=mix(o.traits.y,castPose[p+19u],smoothstep(.012,.04,-xyz.y));
  xyz+=bones.xyz*(.012*o.traits.x)+expression.xyz*vec3f(.016,.036,.016)*clamp(jaw,-1.,1.);
  if(fold){xyz=vec3f(0.);}
 }
 if(row>=4u&&row<12u){
  let bend=clamp(bitcast<f32>(rideWord(tie+id*4u+3u))-2.,0.,1.);
  let q=mix(vec4f(0.,0.,0.,1.),ridePose4(p+19u),bend);
  let t=q*inverseSqrt(max(.0001,dot(q,q)));
  xyz+=2.*cross(t.xyz,cross(t.xyz,xyz)+xyz*t.w);
 }
 if(row==16u||row==17u||cut==2u||(row>=36u&&row<44u)){
  let pin=tie+id*4u;
  let w=clamp(bitcast<f32>(rideWord(pin+3u)),0.,1.);
  var fixed=rideTriplet(pin);
  let joint=p+select(select(20u,23u,cut==2u),22u,cut==5u);
  if(cut==5u){
   fixed=xyz;
   let face=clamp((xyz.z-.01)*10.7,-1.,1.);
   fixed.y*=1.+castPose[p+20u]/255.*(-.39+.46*face+.34*max(0.,face));
  }
  let ax=ridePose4(joint);let ay=ridePose4(joint+4u);let az=ridePose4(joint+8u);
  let q=vec4f(fixed,1.);
  xyz=mix(xyz,vec3f(dot(ax,q),dot(ay,q),dot(az,q)),w);
  normal=mix(normal,vec3f(dot(ax.xyz,normal),dot(ay.xyz,normal),dot(az.xyz,normal)),w);
  if(cut==1u){
   let bottom=smoothstep(.05,.15,-xyz.y);
   xyz.x*=1.-.23*bottom;xyz.z-=.021*bottom;
  }
  if(cut==2u&&w==0.&&row>=24u&&abs(fixed.x)+abs(fixed.z)>.02){
   let fold=castPose[p+36u];
   let opening=smoothstep(.313,.535,fold-2.*floor(fold*.5));
   xyz+=fixed*opening-vec3f(.59*xyz.x,.81*(xyz.y-.021),.61*xyz.z);
  }
 }
 if((row>=26u&&row<34u)||(row>=12u&&row<16u)){
  let hinge=xyz.yz+vec2f(.305,0.);
  let reach=dot(hinge,vec2f(-.950796,.309816));
  let flex=ridePose4(p+select(19u,27u,cut==3u));
  let angle=select(flex.x,0.,flex.z>0.&&flex.w<=1.)*smoothstep(-.106,.106,reach);
  let c=cos(angle);let h=sin(angle);
  let spin=mat2x2f(c,-h,h,c);
  xyz=vec3f(xyz.x,spin*hinge-vec2f(.305,0.));
  normal=vec3f(normal.x,spin*normal.yz);
 }
 let x=ridePose3(p);let y=ridePose3(p+4u);let z=ridePose3(p+8u);
 o.local=xyz;o.part=f32(cut);o.dye=ridePose3(p+16u);
 o.at=ridePose3(p+12u)+x*xyz.x+y*xyz.y+z*xyz.z;
 let n=x*normal.x/max(.000001,dot(x,x))+y*normal.y/max(.000001,dot(y,y))+z*normal.z/max(.000001,dot(z,z));
 o.axis=n*inverseSqrt(max(.000001,dot(n,n)));
 return o;
}
fn stirShade(c:VertexOutput)->bool{return true;}
${surface}`;
