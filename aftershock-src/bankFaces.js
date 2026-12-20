// The cells of the bank near by and the chips on them, see coverage.js,
// drawn as numbers. looseView.js lights them.
import {lengthOf} from './coverage.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const pipeline={topology:"triangle-strip"};
export const vertexCount=18;
export const instances=lengthOf('bank');
spawn({bankFaces:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{@builtin(position) to:vec4f,@interpolate(flat) key:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 if(index>=seenTotal[3]){return VertexOutput(vec4f(0.,0.,0.,-1.),0u);}
 let what=looseList[looseFirst(1u)+index];let row=what&0x7ffffffu;
 let j=select(v.vertexIndex%18u,19u+min(v.vertexIndex%18u,13u),(what&0x8000000u)!=0u);
 return VertexOutput(streetEyeClip(bedCorner(cellOf(row),j,0u).at),0x20000000u|(row<<6u)|j);
}
fn cityKey(c:VertexOutput)->vec4u{return vec4u(c.key,0u,0u,0u);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
