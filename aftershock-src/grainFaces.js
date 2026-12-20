// The grains that coverage.js found near by, with all their faces, drawn
// as numbers. looseView.js lights them.
import {lengthOf} from './coverage.js';
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const pipeline={topology:"triangle-strip"};
export const vertexCount=29;
export const instances=lengthOf('grains');
spawn({grainFaces:true,at:[1,0,9,0],size:[1100,660,1100]});
export const shader=`
struct VertexOutput{@builtin(position) to:vec4f,@interpolate(flat) key:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 if(index>=seenTotal[2]){return VertexOutput(vec4f(0.,0.,0.,-1.),0u);}
 let row=looseList[looseFirst(0u)+index]&0xfffffffu;let j=v.vertexIndex%29u;
 let g=grainOf(row);
 return VertexOutput(streetEyeClip(grainPoint(g,cityFxClasts[g.row+j])),0x40000000u|(row<<5u)|j);
}
fn cityKey(c:VertexOutput)->vec4u{return vec4u(c.key,0u,0u,0u);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
