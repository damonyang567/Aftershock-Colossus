import {state as s} from './state.js';
import {pad,rotor,fan} from './games/airframe.js';
import {rotorSound,streetSound} from './audio.js';
import {standby,aside} from './standby.js';
export const schema={count:"u32"};
export const local=true;
export const pointerEvents="none";
export const vertexCount=6;
export const instances="rotor_count";
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
const mount=standby(spawn({rotor:{count:0},at:[aside,0,10,0],size:[340,177,380]}),t=>t.rotor.count);
const lamp=new Float32Array(28);
export const buffers={beacon:lamp};
let power=0,angle=0,old=0;
function point(i,v){
 for(let j=0;j<3;j++)lamp[i*4+j]=pad[j]+v[j];
}
point(0,rotor);point(1,fan);point(2,[1.822,-1.086,-.054]);point(4,[-6.834,2.234,0]);
export function step(t,dt){
 const h=s.status?.bird;
 const city=s.game===2||s.game===102&&!s.lobby&&!s.entering&&!s.loading&&!s.playing&&!s.syncing&&s.sound!==0&&s.sound!==false;
 streetSound(city&&s.ready?s.status?.road:null,dt,s.slow);
 const live=!!(h&&!h.dead&&s.game===2&&s.ready);
 // The rooftop aircraft keeps its blades, with engines and searchlight
 // off until a pilot boards. A sling alone won't start the engine.
 const running=live&&!!h.pilot;
 power=live&&h.id?power+((running?1:0)-power)*(1-Math.exp(-dt*(running?6.2:1.53))):0;
 if(live||old)rotorSound(running||power>.045?h:null,dt,s.slow);
 const patrol=s.status?.road?.vehicles?.find(v=>v.lit);
 if(!live&&!old&&!patrol)return;
 old=!!(live||patrol);
 lamp[24]=patrol?.x||0;lamp[25]=(patrol?.y||0)+1;lamp[26]=patrol?.z||0;lamp[27]=patrol?.id||0;
 t.rotor.count=live?(running?6:2):0;
 angle=(angle+dt*40.126*power)%314.15926536;
 lamp[3]=h?.id||0;lamp[7]=angle;lamp[11]=running?1:0;lamp[19]=power;
 // The visible beam and its pool of light share the gimbal direction.
 const dx=running?h.vx*.046:0,dz=running?h.vz*.046:0;
 const n=1/Math.sqrt(1+dx*dx+dz*dz);
 lamp[12]=dx*n;lamp[13]=-n;lamp[14]=dz*n;
 lamp[15]=Math.min(1,(time.now%1.2)*25);
 lamp[20]=h?.x||0;lamp[21]=h?.y||0;lamp[22]=h?.z||0;lamp[23]=live?.98:0;
 gpu.writeBuffer(lamp);
}
export const shader=`
var<storage,read> beacon:array<vec4f>;
fn mastPosition(p:vec3f)->vec3f{
 let id=u32(beacon[0].w);
 if(id!=0u){return (cityFxFrames[id]*vec4f(p,1.)).xyz;}
 return p;
}
fn policeLight(p:vec3f,n:vec3f)->vec3f{
 let lamp=beacon[6];
 if(lamp.w<.5){return vec3f(0.);}
 let v=lamp.xyz-p;let l2=dot(v,v);
 if(l2>70.){return vec3f(0.);}
 let q=fract(camera.time*2.03);
 let t=fract(q+.5);
 let red=select(0.,1.,q<.134||(q>.205&&q<.342));
 let blue=select(0.,1.,t<.134||(t>.205&&t<.342));
 let g=(1.-smoothstep(22.,70.,l2))*(max(0.,dot(n,v)*inverseSqrt(max(.01,l2)))+.089)/(2.4+l2);
 return g*(red*vec3f(4.7,.035,.005)+blue*vec3f(.028,.412,6.6));
}
fn landingLight(p:vec3f,n:vec3f)->vec3f{
 if(beacon[2].w<.5||abs(p.x-beacon[5].x)>35.||p.y>beacon[5].y){return vec3f(0.);}
 let d=p-mastPosition(beacon[2].xyz);
 let l2=dot(d,d);
 if(l2>1660.||l2<.014){return vec3f(0.);}
 let v=d*inverseSqrt(l2);
 let axis=dot(v,beacon[3].xyz);
 if(axis<.968){return vec3f(0.);}
 let cone=smoothstep(.968,.995,axis)+.76*smoothstep(.991,.999,axis);
 return vec3f(1.,.933,.782)*(max(0.,-dot(n,v))+.06)*(144./(23.+l2))*cone;
}
struct VertexOutput{at:vec3f,uv:vec2f,params:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 let j=array<u32,6>(0u,1u,2u,2u,1u,3u)[v.vertexIndex%6u];
 let u=f32(j&1u);let v0=2.*f32(j>>1u)-1.;
 let a=beacon[1].w;
 let head=beacon[0].xyz;
 o.uv=vec2f(u,v0);o.params=vec3f(0.,1.,0.);
 // Integrate one shutter exposure on each rotor plane. Both planes
 // ride the aircraft transform, including while the engine winds down.
 if(i<2u){
  let tail=i==1u;
  let plane=vec2f(2.*u-1.,v0)*select(5.389,1.114,tail);
  let main=head+vec3f(plane.x,.032,plane.y);
  let fin=beacon[1].xyz+vec3f(plane,.113);
  o.at=mastPosition(select(main,fin,tail));
  o.params=vec3f(select(.0,.25,tail),beacon[4].w,a*select(1.,4.72,tail));
  o.uv=plane;
 }else if(i==2u){
  let p=mastPosition(beacon[2].xyz);
  let ray=beacon[3].xyz;
  let across=cross(camera.forward,ray);
  let side=across*inverseSqrt(max(.00001,dot(across,across)));
  let len=clamp(-p.y/min(-.05,ray.y),.02,38.);
  o.at=p+ray*len*u+side*v0*(.082+u*len*.182);
  o.params=vec3f(1.,1.,0.);
 }else{
  let b=i==3u;let tail=i==4u;
  let size=select(.476,.883,b);
  let v2=vec2f(2.*u-1.,v0);
  let base=select(select(head+vec3f(0.,.13,0.),beacon[4].xyz,tail),beacon[2].xyz,b);
  let q=mastPosition(base);
  o.at=q+(camera.right*v2.x+camera.up*v2.y)*size;
  let alpha=select(select(.38,.96,tail),.89,b);
  o.params=vec3f(select(3.,2.,b),alpha,0.);o.uv=v2;
 }
 return o;
}
// Fraction of a shutter interval occupied by the moving blade.
// The adjacent blade can share an exposure at high angular speed.
fn rotorExposure(offset:f32,spacing:f32,chord:f32,arc:f32)->f32{
 let delta=vec2f(offset,spacing-offset);
 let overlap=clamp(vec2f(.5*arc+chord)-delta,vec2f(.0),vec2f(min(2.*chord,arc)));
 return min(1.,(overlap.x+overlap.y)/arc);
}
fn fragment(c:VertexOutput)->vec4f{
 let kind=c.params.x;let uv=c.uv;
 var alpha=c.params.y;var rgb=vec3f(.016,.019,.021);
 let footprint=max(.0005,length(fwidth(uv))*.371);
 if(kind<.5){
  let tail=kind>.125;
  let radius=max(.001,length(uv));
  let span=select(5.352,1.088,tail);
  let root=select(.134,.047,tail);
  let outer=1.-smoothstep(span-footprint,span+footprint,radius);
  let inner=smoothstep(root-footprint,root+footprint,radius);
  if(outer*inner<.001){discard;}
  let u=clamp((radius-root)/(span-root),0.,1.);
  let pitch=select(1.570796327,2.094395102,tail);
  let halfWidth=select(.145+.012*smoothstep(.908,1.,u),.078,tail);
  let blade=asin(min(.999,halfWidth/radius));
  // One exposure at about 1/175 s. Integrate only the swept
  // chord. A full disc hides the blade roots, especially against glass.
  let sweep=select(.229,1.081,tail)*c.params.y;
  let phase=atan2(uv.y,uv.x)-c.params.z+.5*sweep-select(.082*u/radius,.0,tail);
  let offset=abs(fract(phase/pitch+.5)-.5)*pitch;
  let arc=max(max(.0005,min(.139,footprint/radius)),sweep);
  let full=rotorExposure(offset,pitch,blade,arc);
  let core=rotorExposure(offset,pitch,blade,arc*.659);
  alpha=outer*inner*mix(full,core,.292);
  let stripe=smoothstep(.917,.939,u)*(1.-smoothstep(.979,.993,u));
  let collar=smoothstep(.887,.891,u)*(1.-smoothstep(.906,.911,u));
  rgb=mix(rgb,vec3f(.65,.65,.61),collar);
  rgb=mix(rgb,vec3f(.815,.422,.021),stripe);
  rgb=mix(vec3f(.129,.133,.145),rgb,smoothstep(.086,.139,u));
  rgb*=1.-nightfall()*.79;
 }else if(kind<1.5){
  alpha=(1.-smoothstep(.06,1.,abs(uv.y)))*(.184+.406*nightfall())*(1.-.88*uv.x)*beacon[4].w;
  rgb=vec3f(1.39,1.29,1.06);
 }else{
  let d=dot(uv,uv);
  let mag=select(1.,.31+.69*(1.-smoothstep(.087,.153,beacon[3].w)),kind>2.5);
  alpha*=mag*(exp(-9.83*d)*.44+exp(-105.*d)*.75);
  rgb=select(vec3f(7.9,6.83,4.57),vec3f(16.,.269,.042),kind>2.5);
 }
 if(alpha<.002){discard;}
 return vec4f(rgb*alpha,alpha);
}
`;
