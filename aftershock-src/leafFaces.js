// The sprays that coverage.js found, drawn as numbers. looseView.js lights
// them.
import {lengthOf} from './coverage.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const pipeline={topology:"triangle-strip"};
export const vertexCount=4;
export const instances=lengthOf('leaves');
spawn({leafFaces:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{@builtin(position) to:vec4f,uv:vec2f,@interpolate(flat) choice:f32,@interpolate(flat) key:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 if(index>=seenTotal[5]){return VertexOutput(vec4f(0.,0.,0.,-1.),vec2f(0.),0.,0u);}
 let spray=looseList[looseFirst(3u)+index];let j=v.vertexIndex%4u;
 let s=sprayCorner(cityFxGreen[spray/10u],spray/10u,spray%10u,j,1.);
 return VertexOutput(streetEyeClip(s.at),s.uv,s.gradeG.x,0x10000000u|(spray<<1u)|(j&1u));
}
fn cityKey(c:VertexOutput)->vec4u{
 // Integrate both axes of a foreshortened leaflet. Its veins
 // must merge along with the gaps or they sparkle in the light.
 let span=fwidth(c.uv);
 // The gaps run along the length of a palm bank. A foreshortened
 // tip still has fine edges along the stem when seen from below.
 let footprint=dot(span,select(vec2f(.39,1.),vec2f(.66,.235),c.choice>2.));
 let leaf=sprayBlade(c.uv,c.choice,footprint);
 if(leaf.x>1.){discard;}
 // Reuse the spare low-category bits. No second evaluation of
 // the leaf pattern at full resolution in the lighting pass.
 let fold=u32(clamp(31.5+20.*leaf.y,0.,63.));
 let stem=select(0u,0x8000000u,leaf.z+.93*smoothstep(.018,.097,footprint)<.83);
 return vec4u(c.key|(fold<<21u)|stem,0u,0u,0u);
}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
