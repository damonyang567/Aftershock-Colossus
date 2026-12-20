// Last Ride Out 2 festival.js. The parade's paper and spark batches share
// one populated draw. Its count follows the visible lanterns, not the cap.
import {decode} from './outbreak/visual/cases/model.js';
import {ink} from './outbreak/visual/paradeForms.js';
export const schema={count:'u32'},local=true,pointerEvents='none';
export const instances='paradeFleet_count',vertexCount=96;
export const detailRange=[1,1],pipeline={cullMode:'none'};
export const poses=new Float32Array(4+400*16);
const cuts=new Float32Array(1464*8);
export const buffers={obParadePose:poses,obParadeCut:cuts};
let done=false;
export function prepare(){
 if(done)return;
 new Uint8Array(cuts.buffer).set(decode(ink));gpu.writeBuffer(cuts);done=true;
}
export const shader=`
var<storage,read> obParadePose:array<vec4f>;
var<storage,read> obParadeCut:array<vec4f>;
struct VertexOutput{at:vec3f,light:vec3f}
fn vertex(v:VertexInput,k:Thing,id:u32)->VertexOutput{
 var c:VertexOutput;
 let row=obParadePose[0];let corner=id*96u+v.vertexIndex;
 if(corner>=u32(row.y)){c.at=camera.at-camera.forward;return c;}
 var face=corner%1440u;var entry=corner/1440u;
 if(corner>=u32(row.x)){
  let star=corner-u32(row.x);
  face=1440u+star%24u;entry=144u+star/24u;
 }
 let j=1u+4u*entry;
 let loc=obParadePose[j];let spin=obParadePose[j+1u];let tilt=obParadePose[j+2u].xy;
 let a=obParadeCut[face*2u];let ink=vec3f(a.w,obParadeCut[face*2u+1u].xy);
 let q=vec3f(a.x*tilt.x-a.y*tilt.y,a.x*tilt.y+a.y*tilt.x,a.z);
 let r=vec3f(q.x*spin.z+q.z*spin.w,q.y,q.z*spin.z-q.x*spin.w);
 c.at=loc.xyz+loc.w*vec3f(r.x,r.y*spin.x-r.z*spin.y,r.y*spin.y+r.z*spin.x);
 c.light=ink*obParadePose[j+3u].xyz;
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{return vec4f(c.light,1.);}
`;
