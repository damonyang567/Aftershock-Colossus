// The shade of what lies loose: the bank as a bed without its chips, and of
// the grains those that the eye sees some pixels wide (coverage.js), each as
// four faces. A smaller one has no shadow that a texel of the sun's map
// could hold.
import {lengthOf} from './coverage.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const pipeline={topology:"triangle-strip"};
export const vertexCount=9;
export const instances=lengthOf('rubble');
spawn({rubbleShade:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{at:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let grains=seenTotal[2];let j=v.vertexIndex%9u;
 if(i>=grains+cityFxSight[5]){return VertexOutput(camera.at-camera.forward);}
 if(i>=grains){return VertexOutput(bedCorner(cellOf(i-grains),48u+j,0u).at);}
 let g=grainOf(looseList[looseFirst(0u)+i]&0xfffffffu);
 return VertexOutput(grainPoint(g,grainRow(g,28u+min(j,5u),0u)));
}
fn stirShade(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
