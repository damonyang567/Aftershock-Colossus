// The skins of the cuts (skinFaces.js) in the mirrors and in the cube of the
// street: the plates that coverage.js has found for each.
import {lengthOf,skinRange} from './coverage.js';
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const vertexCount=4;
export const pipeline={topology:'triangle-strip'};
export const instances=lengthOf('mirrorSkins');
spawn({skinMirror:true,at:[1,0,12,0],size:[1100,660,1100]});
const seen=skinRange('which');
export const shader=`
struct VertexOutput{at:vec3f,nx:vec3f,@interpolate(flat) mat:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 var c=noSkin();let which=mirrorHere()-5u;
 if(index<${seen.count}){c=skinCorner(skinSeen[${seen.first}+index],v.vertexIndex);}
 return VertexOutput(c.at,c.nx,c.mat);
}
fn skinLight(c:VertexOutput)->vec3f{
 let n=normalize(c.nx);
 return aerial(cityFxPaint[c.mat].rgb*plainLight(n,sunlit(c.at,n)),c.at);
}
fn intoSilver(c:VertexOutput)->vec4f{
 let d=length(camera.at-c.at);
 if(d<2.78&&c.at.y>.103){discard;}
 return vec4f(skinLight(c),d);
}
fn inWindow(c:VertexOutput)->vec4f{return vec4f(skinLight(c),1.);}
fn inPool(c:VertexOutput)->vec4f{return vec4f(skinLight(c),1.);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
