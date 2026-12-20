import {lengthOf} from './coverage.js';
// The faces that coverage.js has found for a mirror, or for the cube of the
// street, in the plain light of stone.js.
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const vertexCount=4;
export const pipeline={topology:"triangle-strip"};
export const instances=lengthOf('mirrorFaces');
spawn({mirrorFaces:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{at:vec3f,nx:vec3f,base:vec3f,@interpolate(flat) face:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 var o:VertexOutput;
 let list=mirrorHere()*4u-16u;
 if(index>=seenTotal[list+1u]){o.at=camera.at-camera.forward;return o;}
 let face=mirrorFound[seenTotal[list]+index];
 let j=v.vertexIndex%4u;
 let c=solidFace(sightSpan(face>>2u),(face&3u)*6u+select(j,5u,j==3u));
 o.at=c.at;o.nx=c.n;o.base=c.local;o.face=face;
 return o;
}
fn plainFace(c:VertexOutput,silverDistance:f32)->vec3f{
 let entry=sightSpan(c.face>>2u);let axis=c.face&3u;let m=entry.w&127u;
 let high=(entry.w&128u)!=0u&&(m==7u||m==25u||m==26u)&&axis!=1u&&c.base[axis]>gridEnds(entry.xyz)[1][axis]-.0001;
 let gain=plainLight(c.nx,sunlit(c.at,c.nx));
 let key=axis|(m<<2u)|select(0u,512u,high);
 var light=stonePaint(c.at,c.nx,c.base,key,entry,(entry.w>>8u)&8191u,gain);
 // The curved-paint probe is centred just over the street. The
 // stripe below a door is often the brightest part of its reflection.
 // Resolve the same lines as the main view, at the probe's footprint.
 if(m==4u&&silverDistance>0.&&silverDistance<14.&&avenueFace(c.base,axis)){
  let footprint=max(.004,silverDistance*silverDistance/(1.147*camera.resolution.x));
  let lane=boulevard(c.base.xz,vec2f(footprint),0.,.5).markings.xy;
  let pigment=mix(vec3f(.452,.441,.409),vec3f(.528,.302,.021),smoothstep(.001,.04,lane.y));
  let amount=max(lane.x,lane.y)*(1.-smoothstep(9.,14.,silverDistance));
  light=mix(light,pigment*gain,amount);
 }
 return aerial(light,c.at);
}
fn intoSilver(c:VertexOutput)->vec4f{
 let d=length(camera.at-c.at);
 if(d<2.78&&c.at.y>.103){discard;}
 return vec4f(plainFace(c,d),d);
}
fn inWindow(c:VertexOutput)->vec4f{return vec4f(plainFace(c,0.),1.);}
fn inPool(c:VertexOutput)->vec4f{return vec4f(plainFace(c,0.),1.);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
