import {survey,lengthOf} from './coverage.js';
import {onSpanUpload} from './stage.js';
onSpanUpload(survey);
// The faces that coverage.js has found, drawn once as numbers.
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const vertexCount=4;
export const pipeline={topology:"triangle-strip"};
export const instances=lengthOf('faces');
spawn({cityFaces:true,at:[1,0,9,0],size:[1100,660,1100]});
export function step(){survey();}
export const shader=`
struct VertexOutput{@builtin(position) to:vec4f,@interpolate(flat) face:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 var o:VertexOutput;
 if(index>=seenTotal[0]){o.to=vec4f(0.,0.,0.,-1.);return o;}
 let face=seenFaces[index];
 let j=v.vertexIndex%4u;let words=sightSpan(face>>2u);
 o.to=streetEyeClip(solidFace(words,(face&3u)*6u+select(j,5u,j==3u)).at);
 o.face=(face+1u)|faceKind(words.w&127u,words.w>>21u,quickCoach(words.w),false);
 return o;
}
fn cityKey(c:VertexOutput)->vec4u{return vec4u(c.face,0u,0u,0u);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
