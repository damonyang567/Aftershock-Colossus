// Inspect loads shows the live load in the supporting frame through the facade.
import {state as s} from './state.js';
import {lens} from './eye.js';
import {standby,aside,citySpan} from './standby.js';
export const schema={count:'u32'};
export const local=true;
export const pointerEvents='none';
export const vertexCount=18;
export const instances="survey_count";
export const pipeline={depthWriteEnabled:false,depthCompare:"always",blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
const bars=new Float32Array(12*1800);
export const buffers={surveyPosts:bars};
const diagram=standby(citySpan(spawn({survey:{count:0},at:[aside,0,13,0],size:[352,184,380]})),t=>t.survey.count);
let cache=null,last=-1,focused=-1;
export function step(t,dt){
 const a=s.supports;
 s.readout=null;
 if(!s.scan||!a||s.playing||s.hidden||s.help){t.survey.count=0;last=-1;return;}
 const p=lens.at,yaw=lens.rotation.y,tilt=lens.rotation.x;
 const u=-Math.sin(yaw)*Math.cos(tilt),v=Math.sin(tilt),w=-Math.cos(yaw)*Math.cos(tilt);
 const d=s.hit?.d||21;
 const qx=p.x+u*d,qz=p.z+w*d;
 let near=1e9,which=-1;
 for(let i=0;i<a.length;i+=12){
  const score=(qx-a[i])**2+(qz-a[i+2])**2;
  if(score<near){which=a[i+8];near=score;}
 }
 if(near>179){t.survey.count=0;last=-1;return;}
 let sel=-1,closest=1e6,max=0;
 for(let i=0;i<a.length;i+=12){
  if(a[i+8]!==which)continue;
  max=Math.max(max,a[i+5]);
  const dx=a[i]-p.x,dz=a[i+2]-p.z;
  const dist=(dx*u+dz*w)/Math.max(.0001,u*u+w*w);
  if(dist<.1)continue;
  const side=(dx-u*dist)**2+(dz-w*dist)**2;
  const H=p.y+dist*v;
  const radius=Math.max(.31,a[i+4]*.81+Math.min(.26,dist*.0062));
  if(side>radius*radius||H<a[i+1]-.15||H>a[i+3]+.15)continue;
  const cost=side+Math.abs(dist-d)*.061;
  if(cost<closest){closest=cost;sel=i;}
 }
 s.readout=sel===-1?{peak:max}:{
  peak:max,force:a[sel+6],ratio:a[sel+5],remain:a[sel+7],level:a[sel+10]+1
 };
 if(a===cache&&which===last&&sel===focused)return;
 last=which;focused=sel;cache=a;
 let j=0;
 for(let i=0;i<a.length;i+=12){
  if(a[i+8]!==which||j>=bars.length)continue;
  for(let k=0;k<12;k++)bars[j+k]=a[i+k];
  bars[j+8]=i===sel?1:0;
  bars[j+9]=Math.hypot(p.x-a[i],p.z-a[i+2]);j+=12;
 }
 t.survey.count=j/12;if(j)gpu.writeBuffer(bars,0,j);
}
export const shader=`
var<storage,read> surveyPosts:array<vec4f>;
struct VertexOutput{at:vec3f,tex:vec2f,info:vec4f,metrics:vec4f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let a=surveyPosts[i*3u];let b=surveyPosts[i*3u+1u];let c=surveyPosts[i*3u+2u];
 let idx=v.vertexIndex%18u;
 let side=idx/6u;let uv=array<u32,6>(0u,1u,2u,2u,1u,3u)[idx%6u];
 let corner=vec2f(f32(uv&1u),f32(uv>>1u));
 let center=vec3f(a.x,(a.y+a.w)*.5,a.z);
 let axes=array<vec3f,3>(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1));
 let normal=axes[side];let facetSign=select(-.5,.5,dot(camera.at-center,normal)>0.);
 let du=axes[(side+1u)%3u];let dv=axes[(side+2u)%3u];
 var o:VertexOutput;
 let ext=vec3f(b.x+.045,a.w-a.y,b.x+.045);
 o.at=center+ext*(normal*facetSign+du*(corner.x-.5)+dv*(corner.y-.5));
 o.tex=corner;o.info=b;o.metrics=vec4f(c.x,c.y,c.w,f32(side));
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let ratio=c.info.y;
 let glow=mix(mix(vec3f(.022,.79,.918),vec3f(.971,.81,.156),smoothstep(.36,.77,ratio)),vec3f(2.17,.123,.025),smoothstep(.78,1.,ratio));
 let pix=min(c.tex,1.-c.tex)/max(fwidth(c.tex),vec2f(.0001));
 let border=1.-smoothstep(.24,1.26,min(pix.x,pix.y));
 let pulse=1.-smoothstep(.04,.08,abs(fract(c.at.y*.56+camera.time*.68)-.48));
 let focus=c.metrics.x;let mild=1.-smoothstep(15.,53.,c.metrics.y)*.52;
 let a=min(.948,(.124+.51*border+.056*pulse+.132*smoothstep(.91,1.08,ratio)+focus*.26)*mild);
 let tag=1.-smoothstep(.012,.055,abs(c.at.y-c.metrics.z));
 let rgb=mix(glow,vec3f(1.36),max(focus*.32,tag*step(c.info.w,.988)));
 return vec4f(rgb*a,a);
}
`;
