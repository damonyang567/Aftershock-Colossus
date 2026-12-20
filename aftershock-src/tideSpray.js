import {jetCount} from './games/basin.js';
// Slot-local emission clocks are evaluated from the same breach time
// as the moving bore. No network messages or CPU particles are needed.
import {state as s} from './state.js';
import {grid} from './stage.js';
export const schema={count:"u32",seconds:"f32",broken:"u32"};
export const local=true;
export const pointerEvents="none";
export const vertexCount=4;
export const instances="tideSpray_count";
export const pipeline={topology:"triangle-strip",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
export function step(t,dt){
 const a=s.status?.tide?.age;
 const p=t.tideSpray;
 const active=s.game===4&&Number.isFinite(a)&&a>=0;
 const seconds=!active?0:a>=20?Math.max(a,p.seconds+Math.max(0,Math.min(.1,dt||0))):a;
 // Draw the collapse plume only while droplets or mist are airborne.
 // A simulation packet can arrive before its detached geometry. Gate
 // each fan on the corresponding bearing actually leaving the local grid.
 let broken=0;
 if(seconds>=10.8&&seconds<19.9&&grid.parts.size){
  if(!grid.at(-12,-1.44,31.65))broken|=1;
  if(seconds>=692/60&&!grid.at(-12,-1.44,40.35))broken|=2;
 }
 if(p.broken!==broken)p.broken=broken;
 // Mist is packed first so we can drop all ballistic slots as they settle.
 const extra=broken?(seconds<17.25?512:64):0;
 const n=(active?(seconds<22?1536+extra:384):0)+jetCount()*64;
 if(p.count!==n)p.count=n;
 if(p.seconds!==Math.fround(seconds))p.seconds=seconds;
}
export const shader=`
struct VertexOutput{at:vec3f,uv:vec2f,sprayData:vec4f}
// A ballistic crown for each live impact. Fragments of the same sheet
// leave in related directions, then stretch and fall under gravity.
fn ripCrown(index:u32,uv:vec2f)->VertexOutput{
 var o:VertexOutput;o.at=camera.at-camera.forward;
 let base=12u+2u*(index>>6u);
 let centre=ripDrive[base];let data=ripDrive[base+1u];
 let key=u32(data.z);
 let group=hash((index&63u)>>2u,key);
 let q=hash(index&63u,key+789u);
 let age=centre.w-.09*group.w-.044*q.z;
 let fine=(index&3u)!=0u;
 let angle=6.283185*(f32((index&63u)>>2u)+.76*group.y+.27*q.x)/16.;
 let lateral=vec2f(cos(angle),sin(angle));
 let power=sqrt(data.y);
 let lift=power*(3.7+4.3*group.z+1.85*q.y);
 let life=min(1.74,lift*.20387);
 if(age<0.||age>=life){return o;}
 let f=age/life;
 let outward=power*(1.44+2.72*group.x+.92*q.z);
 let radial=.34*data.x+age*outward;
 let drift=select(0.,1.46,centre.y>.2);
 let p=centre.xyz+vec3f(radial*lateral.x,age*(lift-4.905*age),radial*lateral.y+age*drift);
 let delta=p-camera.at;
 let dist=length(delta);
 if(dot(delta,camera.forward)<0.||dist<.51){return o;}
 let velocity=vec3f(outward*lateral.x,lift-9.81*age,outward*lateral.y+drift);
 let side=normalize(cross(delta,velocity)+.00001*camera.right);
 let up=normalize(cross(side,delta)+.00001*camera.up);
 let width=min(select(.32+.45*q.w,.022+.048*q.w,fine)*power,dist*.079);
 let v=smoothstep(.0,.079,f)*(1.-smoothstep(.42,1.,f))*smoothstep(.51,2.7,dist);
 o.at=p+side*uv.x*width+up*uv.y*(width*(1.54-.63*f)+length(velocity)*.009);
 o.uv=uv;o.sprayData=vec4f(v*select(.47,.88,fine),q.w,f,select(1.,0.,fine));
 return o;
}
fn vertex(v:VertexInput,k:Thing,raw:u32)->VertexOutput{
 let j=v.vertexIndex%4u;
 let uv=vec2f(f32(j&1u),f32(j>>1u))*2.-1.;
 var o:VertexOutput;
 o.at=camera.at-camera.forward;
 let sprays=u32(ripDrive[2].w)*64u;
 if(raw<sprays){return ripCrown(raw,uv);}
 let index=raw-sprays;
 let a=tideSpray_seconds(k);
 let dam=index<384u;
 let bridge=index>=1536u;
 // Transpose the short-lived impact batch by droplet type.
 var i=index;
 if(bridge){
  let batch=index-1536u;
  i=1536u+(batch%64u)*8u+batch/64u;
 }
 // Lobes of spray share an impulse. A fresh position and trajectory
 // each cycle keep the breaking crest from tracing fixed dotted lines.
 let high=i<184u;
 let mist=(i&7u)==0u;
 let tuft=(i&7u)==1u;
 let diffuse=mist||tuft;
 let slot=i>>3u;
 let seed=hash(slot,1729u);
 // The upstream and downstream bearings shear 44 ticks apart.
 // A second set of shorter jets follows the settling deck.
 let downstream=(slot&1u)!=0u;
 let rebound=bridge&&i>=1880u;
 var life=select(.8+.56*seed.w,1.43+.67*seed.w,dam);
 var cycle=a/life+seed.y+f32(i&7u)*.014;
 if(bridge){
  let flag=select(1u,2u,downstream);
  if((tideSpray_broken(k)&flag)==0u){return o;}
  let strike=select(648.,692.,downstream)/60.;
  let onset=strike+select(.43*seed.y,1.21+2.11*seed.y,rebound);
  life=select(1.51+.78*seed.w,3.82+1.09*seed.w,mist);
  cycle=(a-onset-f32(i&7u)*.011)/life;
  if(cycle<0.||cycle>=1.){return o;}
 }
 let f=fract(cycle);
 let t=f*life;
 let launch=a-t;
 if(launch<0.){return o;}
 let turn=u32(floor(cycle));
 let r=hash(slot,turn+1319u);
 let q=hash(i,turn+9821u);
 var p:vec3f;
 var velocity:vec3f;
 var gravity=select(9.81,3.6,mist);
 let jitter=(q.xyz-.5);
 if(bridge){
  // Heavy droplets fan outward from the broken deck. The finest mist
  // loses its initial momentum quickly, then drifts with the river.
  let x=-12.+(r.x-.5)*select(2.6,5.8,rebound);
  let z=select(31.65,40.35,downstream);
  let strength=select(1.,.48,rebound)*select(1.04,.86,downstream);
  let angle=r.y*6.2831853;
  let lateral=(2.2+5.7*r.z)*strength;
  let spout=strength*(7.6+7.8*r.w);
  p=vec3f(x,select(3.74,2.74,rebound),z)+jitter*vec3f(1.4,.75,1.3);
  velocity=vec3f(lateral*cos(angle),spout,2.7+lateral*sin(angle))+jitter*vec3f(3.6,4.8,3.6);
  if(mist){
   let drag=(1.-exp(-1.27*t))/1.27;
   p+=velocity*drag*vec3f(.68,.72,.68);
   velocity=vec3f(.35,.63,2.85);
   gravity=.35;
  }
 }else if(high){
  // Wide fans torn from the two outside edges of the spillway.
  let lateral=select(-1.,1.,r.x>.5);
  p=vec3f(lateral*(5.+2.4*r.y),39.-16.*r.w,-97.3+3.5*r.w)+jitter;
  velocity=vec3f(lateral*(2.1+6.7*r.z),1.2-7.*r.w,7.8+4.3*r.y)+jitter*4.;
  gravity=13.4;
 }else if(dam){
  if(launch<.81){return o;}
  let x=(r.x-.5)*21.;
  p=vec3f(x,2.35+r.y,-86.+5.*(r.z-.5))+jitter;
  velocity=vec3f(x*.58,7.2+10.*r.w,1.+8.*r.y)+jitter*5.;
 }else{
  let x=(r.x-.5)*125.+jitter.x*1.3;
  let ax=abs(x);
  let bank=max(0.,ax-14.);
  let lag=bank*.48+.007*bank*bank+.14*ax;
  var z=12.*launch-96.-lag-2.5;
  var direction=vec2f(0.,1.);
  if(ripBank(vec2f(x,z))){
   // Probe near the expected front, then move a spray seed onto its
   // actual crest. A dry face must never throw a phantom splash.
   let route=ripReach(vec2f(x,z),launch);
   if(route.w<.4){return o;}
   z+=clamp(route.x-2.5,-9.,9.);
   let source=ripReach(vec2f(x,z),launch);
   if(source.w<.6||source.x<.7||source.x>7.){return o;}
   direction=source.yz;
  }
  if(z< -96.||z>108.){return o;}
  let crest=smoothstep(0.,.65,launch)*(1.-smoothstep(94.,112.,z));
  let h=-1.73+crest*(6.2+.59*sin(.44*x+1.83*launch)+.7*jitter.y);
  p=vec3f(x,h,z+2.*(r.y-.5));
  // Only the banks kick up crest spray. Bearing impacts are separate.
  let wall=1.-smoothstep(.4,3.5,abs(ax-18.));
  let kick=wall;
  let impulse=2.9+4.9*r.z*r.z+5.6*kick;
  velocity=vec3f(6.3*direction.x-sign(x)*wall*2.4,impulse,(9.7+4.2*r.y-3.7*kick)*direction.y)+jitter*vec3f(4.8,3.4,5.);
  if(mist){velocity*=vec3f(.8,.61,.79);}
 }
 p+=velocity*t-vec3f(0.,.5*gravity*t*t,0.);
 velocity.y-=gravity*t;
 if(mist){
  p.x+=t*(1.45*sin(p.z*.39+launch*1.4)+.8);
  p.z+=t*.92*cos(p.x*.41+t*.68);
 }
 let delta=p-camera.at;
 let dist=length(delta);
 let nearFade=select(smoothstep(.65,3.4,dist),smoothstep(1.3,5.4,dist),mist);
 let visibility=smoothstep(.012,select(.18,.075,bridge),f)*(1.-smoothstep(.56,1.,f))*nearFade;
 if(visibility<.001||dot(delta,camera.forward)<.06){return o;}
 let diam=select(select(.021+.071*q.w,.31+.52*q.w,tuft),.92+1.29*q.w,mist)*select(1.,1.61,dam);
 let pixelSpan=dist*camera.fov/camera.resolution.y;
 let spread=select(1.,select(.91,1.42,mist),bridge);
 // Near-camera mist can occupy most of the screen. Limit overdraw
 // as a player swims through the spray.
 let radius=min(diam*(.74+f)*spread,dist*select(.006,.137,diffuse));
 let width=max(radius,pixelSpan*.84);
 let resolutionFade=select(clamp(radius/(pixelSpan+.001),.32,1.),1.,diffuse);
 let side=normalize(cross(delta,velocity)+camera.right*.00001);
 let along=normalize(cross(side,delta)+camera.up*.00001);
 let bead=side*uv.x*width+along*uv.y*(width+min(length(velocity)*.006,dist*.005));
 // Stretch the aerated core along its initial impact direction.
 let fog=select((camera.right*uv.x+camera.up*uv.y)*width,
  (side*uv.x*.71+along*uv.y*(1.19+.81*(1.-f)))*width,tuft&&bridge);
 o.at=p+select(bead,fog,diffuse);
 o.uv=uv;
 o.sprayData=vec4f(visibility*resolutionFade*select(select(.82,.64,tuft),select(.31,.14,bridge),mist),q.y,f,select(0.,1.,diffuse));
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let radial=dot(c.uv,c.uv);
 if(radial>1.){discard;}
 let d=c.sprayData;
 var coverage=1.-smoothstep(.19,1.,radial);
 if(d.w>.5){
  let coord=c.uv*(1.7+d.y)+vec2f(d.y*69.,d.y*12.-1.4*d.z);
  let curl=cloudN(coord);
  let n=curl*.75+cityFxHash(floor(coord*9.+d.y))*.25;
  coverage=(1.-radial)*smoothstep(.19,.77,n+.2-.34*radial);
 }
 let alpha=coverage*d.x;
 let backlit=pow(clamp(dot(camera.forward,cityFxSun.xyz),0.,1.),5.)*sunlightPower();
 let glint=(1.-d.w)*pow(1.-radial,4.)*smoothstep(.58,.97,d.y);
 let water=mix(vec3f(.29,.62,.71),vec3f(1.48,1.52,1.51),.35+.5*d.y+.19*c.uv.y)+vec3f(2.3,2.1,1.81)*glint;
 let litMist=mix(water+vec3f(1.1,.87,.62)*backlit,vec3f(.083,.149,.23),nightfall());
 return vec4f(litMist*alpha,alpha);
}
`;
