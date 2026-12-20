// Thin banks of evening vapour behind the dam. These are anchored in
// the mountain passes, so they stay put as the viewer crosses the bay.
import {state as s} from './state.js';
export const schema={count:'u32'};
export const local=true;
export const pointerEvents='none';
export const vertexCount=4;
export const instances='riptideMist_count';
export const pipeline={topology:'triangle-strip',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}};
export function step(t,dt){
 const count=s.game===4?6:0;
 if(t.riptideMist.count!==count)t.riptideMist.count=count;
}
export const shader=`
struct VertexOutput{at:vec3f,veil:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 // Ordered from the glacial saddle down to the lip of the reservoir.
 let origins=array<vec3f,6>(
  vec3f(-67.,155.,-604.),vec3f(123.,135.,-553.),
  vec3f(-38.,101.,-411.),vec3f(71.,81.,-335.),
  vec3f(-63.,74.,-254.),vec3f(49.,58.,-190.));
 let spans=array<vec3f,6>(
  vec3f(185.,22.,-7.),vec3f(145.,20.,10.),
  vec3f(133.,17.,5.),vec3f(84.,13.,-3.),
  vec3f(67.,11.,-5.),vec3f(52.,8.,3.));
 let j=v.vertexIndex%4u;
 let uv=vec2f(f32(j&1u),f32(j>>1u))*2.-1.;
 let span=spans[i];
 var o:VertexOutput;
 o.at=origins[i]+vec3f(span.x*uv.x,dot(uv,span.zy),0.);
 o.veil=vec3f(uv,f32(i));
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let uv=c.veil.xy;
 let layer=c.veil.z;
 // Break up the windward edge much more finely than the diffuse base.
 let p=c.at.xy*vec2f(.035,.118)+vec2f(7.36*layer-camera.time*.021,2.63*layer);
 let roll=cloudN(p);
 let curls=cloudN(p*2.39+vec2f(1.9,camera.time*.014));
 let tuft=cloudN(p*5.71+vec2f(-camera.time*.048,1.2));
 let d=roll*.54+curls*.31+tuft*.15;
 let y=uv.y+(roll-.5)*.46;
 let shape=1.-smoothstep(.05,1.,uv.x*uv.x+y*y);
 let edge=1.-smoothstep(.64,1.,abs(uv.y));
 let a=shape*edge*smoothstep(.29,.79,d-y*.11)*.164;
 let light=mix(vec3f(.63,.734,.822),vec3f(.986,.935,.868),.55+.43*y);
 let rgb=mix(light,vec3f(.029,.046,.079),nightfall());
 return vec4f(rgb*a,a);
}
`;
