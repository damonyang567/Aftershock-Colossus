// Repaired, breached and falling planks share a single native mesh.
import {points,normals,coords,indices} from "./outbreak/visual/graphBoardShape.js";
import {timber} from "./outbreak/visual/graphBoardGrain.js";
import {plankBytes} from "./outbreak/visual/graphBoardMotion.js";
export const local=true;
export const pointerEvents="none";
export const schema={count:"u32"};
export const instances="obBoards_count";
export const vertexCount=324;
export const detailRange=[1,1];
export const pipeline={cullMode:"back"};
export const textures=timber?{obBoardGrain:{source:timber}}:{};
// Each pair holds position.xyz/texel.x, normal.xyz/texel.y. Keep all
// bevel edges unshared across the six faces, as on the collision model.
function plankCorners(){
 const result=new Float32Array(2592);
 let k=0;
 for(const i of indices){
  const j=i*3;
  result[k++]=points[j];result[k++]=points[j+1];result[k++]=points[j+2];
  result[k++]=coords[i*2];
  result[k++]=normals[j];result[k++]=normals[j+1];result[k++]=normals[j+2];
  result[k++]=coords[i*2+1];
 }
 return result;
}
export const buffers={obBoardPoses:plankBytes,obBoardBevel:plankCorners()};
export const shader=`
var<storage,read> obBoardBevel:array<vec4f>;
var<storage,read> obBoardPoses:array<vec4f>;
struct VertexOutput {at:vec3f, axis:vec3f, paint:vec3f, coord:vec2f}
fn vertex(v:VertexInput,k:Thing,instance:u32)->VertexOutput{
 let j=instance*5u;
 let model=mat4x4f(obBoardPoses[j],obBoardPoses[j+1u],obBoardPoses[j+2u],obBoardPoses[j+3u]);
 let pos=obBoardBevel[2u*v.vertexIndex];
 let axis=obBoardBevel[2u*v.vertexIndex+1u];
 let p=(model*vec4f(pos.xyz,1.)).xyz;
 let x=model[0].xyz;
 let y=model[1].xyz;
 let z=model[2].xyz;
 let n=axis.xyz/max(vec3f(1e-12),vec3f(dot(x,x),dot(y,y),dot(z,z)));
 var c:VertexOutput;
 c.at=p;
 c.axis=normalize(mat3x3f(x,y,z)*n);
 c.coord=vec2f(pos.w,axis.w);
 c.paint=obBoardPoses[j+4u].rgb;
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 let timber=${timber?'textureSample(obBoardGrain,linearSampler,vec2f(c.coord.x,1.-c.coord.y))':'vec4f(0.)'};
 let wood=c.paint*mix(vec3f(.61,.50,.39),timber.rgb,timber.a);
 let n=normalize(c.axis);
 let sun=sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
 let fill=daylightIrradiance(n)*.57+vec3f(.17);
 let direct=vec3f(max(0.,dot(n,cityFxSun.xyz))*sun);
 return vec4f(aerial(wood*(fill+direct),c.at),1.);
}`;
