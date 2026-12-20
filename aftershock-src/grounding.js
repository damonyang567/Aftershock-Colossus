import {state as s} from './state.js';
import {standby,aside} from './standby.js';
export const schema={count:'u32'};
export const local=true;
export const pointerEvents='none';
export const vertexCount=4;
export const instances='grounding_count';
export const pipeline={topology:"triangle-strip",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
const pavement=standby(spawn({grounding:{count:0},at:[aside,5,.16,-4],size:[72,2,41]}),t=>t.grounding.count);
export function step(t){
 const n=(s.pavementWalkers||0)*3;
 if(n!==t.grounding.count)t.grounding.count=n;
}
// Local occlusion under the shoes and torso. Follow the heel and toe
// separately from the sun so a shaded doorway still has a contact patch.
// The tops of the paving slabs and the entrance mat are different heights.
export const shader=`
struct VertexOutput{at:vec3f,q:vec2f,@interpolate(flat) weight:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let entry=(i/3u)*20u;let root=pedestrianFrames[entry];
 let j=i%3u;let body=j==0u;
 let foot=pedestrianFrames[entry+select(4u,7u,j==2u)];
 let m=select(foot[3].xyz,root[3].xyz,body);
 let level=root[0].w;let size=root[1].w;
 let rise=max(0.,(foot[3].y-level)/size-.078);
 let ahead=normalize(select(foot[2].xz,root[2].xz,body));
 let across=vec2f(ahead.y,-ahead.x);
 let q=vec2f(f32(v.vertexIndex&1u),f32((v.vertexIndex>>1u)&1u))*2.-1.;
 let spread=select(vec2f(.197,.344)+rise*vec2f(1.4,1.1),vec2f(.725,.814),body);
 let at=m.xz+size*(q.x*spread.x*across+ahead*(q.y*spread.y+select(.059,.0,body)));
 var o:VertexOutput;
 o.at=vec3f(at.x,level+.0037,at.y);o.q=q;
 o.weight=select(vec3f(.52*exp(-rise*16.),.286*exp(-rise*8.),foot[2].y/size),
                  vec3f(0.,.293,0.),body);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let d=dot(c.q,c.q);
 let contact=exp(-max(0.,abs(c.q.x)-.182)*max(0.,abs(c.q.x)-.182)*29.
  -max(0.,abs(c.q.y)-.31)*max(0.,abs(c.q.y)-.31)*42.);
 let alpha=c.weight.x*contact*clamp(1.-c.weight.z*c.q.y*5.,.0,1.9)+c.weight.y*exp(-d*5.67);
 return vec4f(0.,0.,0.,min(.87,alpha));
}
`;
