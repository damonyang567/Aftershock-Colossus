// Last Ride Out 2 festivalShell.js. The whole scene needs at most one
// wick plus fourteen hanging lanterns. All use the original shell.
import {shell} from './lanternForm.js';
import {decode,expand} from './cases/model.js';
export const local=true,schema='bool',pointerEvents='none';
export const instances=15,vertexCount=768;
export const detailRange=[1,1],pipeline={cullMode:'none'};
export const paper=new Float32Array(15*12);
const form=new Float32Array(768*8);
export const buffers={obDawnPaper:paper,obDawnForm:form};
let prepared=false;
export function prepareLantern(){
 if(prepared)return;
 form.set(expand(shell[0],decode(shell[2]),shell[1]));
 gpu.writeBuffer(form);
 prepared=true;
}
export const shader=`
var<storage,read> obDawnPaper:array<vec4f>;
var<storage,read> obDawnForm:array<vec4f>;
struct VertexOutput{at:vec3f,light:vec3f}
fn vertex(v:VertexInput,k:Thing,id:u32)->VertexOutput{
 var c:VertexOutput;
 let j=3u*id;let h=obDawnPaper[j];let spin=obDawnPaper[j+1u];
 if(h.w<=0.){c.at=camera.at-camera.forward;return c;}
 let slot=2u*v.vertexIndex;
 let a=obDawnForm[slot];let pigment=vec3f(a.w,obDawnForm[slot+1u].xy);
 let p=h.xyz+h.w*vec3f(a.x*spin.x+a.z*spin.y,a.y,a.z*spin.x-a.x*spin.y);
 c.at=p;
 if(spin.z>.5){
  c.at=camera.at+.76*camera.forward+.065*(camera.right*p.x+camera.up*(p.y-2.84)-camera.forward*p.z);
 }
 c.light=pigment*obDawnPaper[j+2u].rgb;return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{return vec4f(c.light,1.);}
`;
