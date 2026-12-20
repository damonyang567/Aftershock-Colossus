import {state as s} from './state.js';
import {standby,aside} from './standby.js';
export const schema={count:"u32"};
export const local=true;
export const pointerEvents="none";
export const vertexCount=4;
export const instances="warning_count";
export const pipeline={topology:"triangle-strip",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
const site=standby(spawn({warning:{count:0},at:[aside,0,10,0],size:[340,177,380]}),t=>t.warning.count);
const sites=new Float32Array(32*4);
export const buffers={firingLamps:sites};
export function step(t){
 const b=s.ready&&s.game===2&&s.status?.block;
 const row=b?.markers;
 const n=t.warning.count=row?Math.min(sites.length/4,row.length/3):0;
 if(!n)return;
 // Tie all lights to the same firing clock, including in a replay.
 const beat=(b.tick+190)%60;
 const pulse=me?.reduceMotion ? .76 : .105+.895*Math.exp(-.0047*(beat-14)**2);
 for(let i=0;i<n;i++){
  sites[i*4]=row[i*3];sites[i*4+1]=row[i*3+1];sites[i*4+2]=row[i*3+2];sites[i*4+3]=pulse;
 }
 gpu.writeBuffer(sites,0,n*4);
}
export const shader=`
var<storage,read> firingLamps:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,power:f32}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let j=min(v.vertexIndex,2u);
 let lamp=firingLamps[i];
 let uv=vec2f(select(-1.,3.,j==1u),select(-1.,3.,j==2u));
 var o:VertexOutput;
 o.at=lamp.xyz+vec3f(0.,.665,0.)+(camera.right*uv.x+camera.up*uv.y)*1.4;
 o.uv=uv;o.power=lamp.w;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let d=dot(c.uv,c.uv);
 let footprint=max(.0001,length(fwidth(c.uv))*.354);
 let stem=max(abs(c.uv.x)-.0138,abs(c.uv.y+.241)-.245);
 let pole=1.-smoothstep(-footprint,footprint,stem);
 let glass=1.-smoothstep(.044-footprint,.064+footprint,sqrt(d));
 let alpha=max(pole,glass);
 let arc=exp(-d*265.)*.98+exp(-d*12.)*.138;
 let beam=c.power*arc;
 let rgb=mix(vec3f(.08,.073,.056),vec3f(.46,.024,.009),glass);
 if(alpha+beam<.001){discard;}
 return vec4f(rgb*alpha+vec3f(37.,.85,.021)*beam,alpha);
}
`;
