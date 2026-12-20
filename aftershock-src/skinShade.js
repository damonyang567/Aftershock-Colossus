// The skins of the cuts (skinFaces.js) in the clearance under what stands on
// the street, and through the aperture: all of them, in the faces that the
// mirrors take.
import {skinCounts} from './stage.js';
import {block} from './thin.js';
export const local=true;
export const pointerEvents="none";
export const schema={draw:"u32"};
export const vertexCount=4;
export const pipeline={topology:'triangle-strip'};
export const instances="skinShade_draw";
spawn({skinShade:{draw:0},at:[1,0,12,0],size:[1100,660,1100]});
// The clearance is drawn ahead of this picture's lists, so the length is said here.
export function step(t){
 const draw=skinCounts()[1]*block;
 if(t.skinShade.draw!==draw)t.skinShade.draw=draw;
}
export const shader=`
struct VertexOutput{at:vec3f,nx:vec3f,@interpolate(flat) mat:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 var c=noSkin();let b=index/${block}u;let i=index%${block}u;
 let counts=skinTable[0];
 if(b<counts.y){
  let blocked=skinTable[2u*(1u+counts.w+b)].w;
  if(i<=(blocked>>22u)){c=skinCorner((blocked&0x3fffffu)+i,v.vertexIndex);}
 }
 return VertexOutput(c.at,c.nx,c.mat);
}
fn clearance(c:VertexOutput)->bool{return abovePavement(c.mat,c.at.y);}
fn throughFold(c:VertexOutput)->vec4f{
 if(!beyondFold(c.at)){discard;}
 let n=normalize(c.nx);
 return vec4f(aerial(cityFxPaint[c.mat].rgb*plainLight(n,sunlit(c.at,n)),c.at),1.);
}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
