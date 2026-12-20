// The loose parts that are some pixels wide, see coverage.js: a grain or a
// chip in four faces, a cell of the bank in its top and the two sides that
// the eye can see. Drawn as numbers. looseView.js lights them.
import {lengthOf} from './coverage.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const pipeline={topology:"triangle-strip"};
export const vertexCount=9;
export const instances=lengthOf('far');
spawn({farFaces:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{@builtin(position) to:vec4f,@interpolate(flat) key:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 if(index>=seenTotal[4]){return VertexOutput(vec4f(0.,0.,0.,-1.),0u);}
 let what=looseList[looseFirst(2u)+index];let j=v.vertexIndex%9u;
 if((what&0x40000000u)!=0u){
  let row=what&0xfffffffu;let g=grainOf(row);let c=min(j,5u);
  return VertexOutput(streetEyeClip(grainPoint(g,grainRow(g,28u+c,0u))),0x40000000u|(row<<5u)|(28u+min(c,3u)));
 }
 let row=what&0x7ffffffu;
 let c=select(48u+j,36u+min(j,5u),(what&0x8000000u)!=0u);
 return VertexOutput(streetEyeClip(bedCorner(cellOf(row),c,0u).at),0x20000000u|(row<<6u)|c);
}
fn cityKey(c:VertexOutput)->vec4u{return vec4u(c.key,0u,0u,0u);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
