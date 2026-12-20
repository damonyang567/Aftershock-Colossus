import {state as s} from './state.js';
import {curved} from './reflection.js';
import {lively} from './illumination.js';
// The eye can see an image in a curved object that never appears on
// screen. Survey the nearby street in six directions. A texel holds
// linear radiance and the distance to the surface that supplied it.
// Only one face is drawn in a frame. While the street is still, spend
// no time re-rendering it when the player turns or approaches a mirror.
const face2=[384,384],cube6=[384,384,6];
function fit(){if(pointer.touch&&face2[0]!==256)face2[0]=face2[1]=cube6[0]=cube6[1]=256;}
export const textures={
 silverFace:{size:face2,format:'rgba16float'},
 silverDepth:{size:face2,format:'depth24plus'},
 localScene:{size:cube6,format:'rgba16float'}
};
let atX=0,atY=1.147,atZ=0,face=0,used=0,last=-1;
let needed=0,age=0,reset=0,lux=-3,night=-1,cycle=0;
export function silverUpdate(dt,table,changed){
 fit();age+=dt;
 const data=s.finishes;
 if(!data||!s.ready||!s.curtain.open||s.viewerX==null){s.curvedDue=0;return;}
 let k=-1,d=19*19;
 for(let j=0;j<data.length;j+=16){
  const x=data[j]-s.viewerX,z=data[j+1]-s.viewerZ;
  const r=x*x+z*z+(s.viewerY-1.25)**2;
  const score=r*(last===j?.787:1);
  if(score<d){k=j;d=score;}
 }
 if(k<0){
  if(last!==-1){table[771]=0;gpu.writeBuffer(table,768,8);}
  last=-1;used=0;s.curvedDue=0;return;
 }
 const start=last!==k||reset!==s.flashReset;
 if(start){
  atX=data[k];atZ=data[k+1];used=0;face=0;
  needed=63;s.curvedDue=0;last=k;reset=s.flashReset;
 }
 const change=Math.abs(night-silverNight)>.11||Math.abs(lux-silverCloud)>.11;
 if(changed||change||s.playing||s.lightShift)needed=63;
 // The clouds and the dusk ask one side in twenty pictures, people and flames
 // one in eight: where pictures come slowly, a side each so many seconds would
 // be one in every picture.
 else if(s.skyMotion&&!needed){
  const pace=lively()?8:20;
  if(curved.rest>=pace&&age>pace/60)needed=1<<cycle;
 }
 night=silverNight;lux=silverCloud;
 // Several steps can precede one picture: a face that was chosen waits for it.
 if(!needed||s.curvedDue)return;
 // Curved steel shows the street small and bent: each of six directions
 // three times a second is enough of it, and less in a distant collapse.
 const heavy=s.stats.awake>42||s.stats.bodies>156||s.stats.fragments>11000;
 if(used===63&&age<(heavy?.093:.047)&&!change)return;
 for(let n=0;n<6;n++){
  const j=(cycle+n)%6;
  if(needed&(1<<j)){
   face=j;cycle=(j+1)%6;needed&=~(1<<j);break;
  }
 }
 // Publish the bit and draw its first image in the same picture.
 // A side not filled yet also needs priority over a mirror.
 s.curvedDue=used&(1<<face)?1:2;used|=1<<face;age=0;
 table[768]=atX;table[769]=atY;table[770]=atZ;
 table[771]=used;table[772]=face;
 gpu.writeBuffer(table,768,8);
}
let silverCloud=1,silverNight=0;
export function silverLight(a,b){silverNight=a;silverCloud=b;}
export const passes=[
 {label:'Street around curved surfaces',shader:'intoSilver',ahead:true,target:['silverFace','silverDepth'],times:()=>curved.ask('draw'),camera:(view,out)=>{
  out.at.space=1;out.at.x=atX;out.at.y=atY;out.at.z=atZ;
  out.fov=1.570796327;
  out.rotation.x=face<4?0:face===4?1.570796327:-1.570796327;
  out.rotation.y=face<4?face*1.570796327:0;
  out.rotation.z=0;
 }},
 {label:'Store incident radiance',shader:'silverPanorama',ahead:true,target:'localScene',count:()=>curved.ask('store')*face2[0]*face2[1]}
];
export const shader=`
fn silverPanorama(i:u32){
 let face=u32(cityFxPaint[193].x);
 let wide=textureDimensions(localScene_next_).x;
 let uv=vec2i(vec2u(i%wide,i/wide));
 if(uv.y>=i32(wide)){return;}
 let c=textureLoad(silverFace,uv,0);
 textureStore(localScene_next_,vec3i(uv,i32(face)),c);
}
fn silverLookup(dir:vec3f,mask:u32)->vec4f{
 let a=abs(dir);var side=0u;
 var uv=vec2f(0.);
 if(a.x>a.z&&a.x>a.y){
  side=select(1u,3u,dir.x>0.);
  uv=vec2f(sign(dir.x)*dir.z,-dir.y)/a.x;
 }else if(a.z>=a.x&&a.z>a.y){
  side=select(0u,2u,dir.z>0.);
  uv=vec2f(-sign(dir.z)*dir.x,-dir.y)/a.z;
 }else{
  side=select(4u,5u,dir.y<0.);
  uv=vec2f(dir.x,-sign(dir.y)*dir.z)/max(.00001,a.y);
 }
 if((mask&(1u<<side))==0u){return vec4f(0.,0.,0.,-1.);}
 let pixel=clamp(uv*.5+.5,vec2f(.0015),vec2f(.9985));
 return textureSampleLevel(localScene,linearSampler,vec3f(pixel,(f32(side)+.5)/6.),0.);
}
// Up to two reprojections minimise the separation between the
// measured point and the reflected ray. A mismatch at a silhouette
// falls back to the first visible surface instead of stretching it.
fn silverTrace(p:vec3f,r:vec3f,rough:f32)->vec4f{
 let origin=cityFxPaint[192];
 let delta=p-origin.xyz;
 let range=dot(delta,delta);
 if(range>58.||origin.w<1.){return vec4f(0.);}
 let mask=u32(origin.w);
 var ray=r;var hit=silverLookup(r,mask);var near=hit;
 if(hit.a<0.){return vec4f(0.);}
 let daylight=mix(vec3f(.046,.048,.053)*(1.-.922*nightfall()),cityFxAir(r),smoothstep(-.149,.017,r.y));
 var best=1.e5;
 for(var i=0;i<2;i++){
  if(hit.a<1.1){break;}
  let prev=ray*hit.a;
  let len=max(.39,dot(prev-delta,r));
  let dest=delta+r*len;
  let d=dest-prev;
  let error=dot(d,d);
  if(error<best){best=error;near=hit;}
  if(error<.0025){break;}
  ray=normalize(dest);
  hit=silverLookup(ray,mask);
 }
 if(hit.a>1.1){
  let line=ray*hit.a-delta;
  let diff=line-r*dot(r,line);
  if(dot(diff,diff)<best){near=hit;}
 }
 let sky=1.-smoothstep(.05,1.8,near.a);
 var light=mix(near.rgb,daylight,sky);
 if(rough>.174&&near.a>1.2){
  let h=vec3f(.003,.999,-.017);
  let side=cross(r,h);
  let offset=(.0021+rough*rough*.109)*(side+cross(r,side)*.52);
  let a=silverLookup(ray+offset,mask);let b=silverLookup(ray-offset,mask);
  light=.6*light+.2*mix(daylight,a.rgb,smoothstep(.08,2.,a.a))+.2*mix(daylight,b.rgb,smoothstep(.08,2.,b.a));
 }
 return vec4f(light,1.-smoothstep(12.,58.,range));
}
`;
