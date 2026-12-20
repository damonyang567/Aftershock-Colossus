// The Auto profile stages costumes and neighbour poses for the full cast.
// Only the expensive animation of ordinary bodies outside a padded view is
// skipped. The collision replay is deliberately independent of this test.
import {castView,pendingView} from "./focus.js";
import {placement} from "../visual/placement.js";
export function actorView(){
 const view=castView();
 let ready=false,turn;
 function set(camera){
  // Use the same padded side planes and viewport checks as the pose
  // upload. The wardrobe's LOD distance is not a camera far plane.
  ready=camera.compact&&view.screen(camera);
  turn=ready&&pendingView();
 }
 function visible(actor,H){
  if(!ready||actor.special||actor.boss||actor.ragdoll||actor.entry||actor.impact&&!actor.impact.shown)return true;
  const p=actor.p,x=p[0],z=p[1],y=H(x,z,p)+1;
  return view.depth(x,y,z,2.35)!==-Infinity||!!turn&&turn.depth(x,y,z,2.35)!==-Infinity;
 }
 return {set,visible};
}

// Outbreak heads.sculpt measures each portrait about its eye line.
// Half the separation in portraits.js times the atlas scale in metres.
const spacing=[84.5*.000414,81.5*.000385,88.5*.000422,87*.000408];
const brows=[.078,.073,.080,.077];
export const schema='bool',local=true,pointerEvents='none';
export const instances=36,vertexCount=12;
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'one'}
}};
// One pair per displayed skull. No scene search, light per pupil or
// simulation writes. The collision visitor never visits this batch.
const eyes=new Float32Array(instances*12);
export const buffers={obFeverEyes:eyes};
let lamp=null,count=0,uploaded=instances,calm=false;
export let fittedCast=false;
export function beginEyes(fitted=false){
 count=0;fittedCast=fitted;
 calm=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
}
export function clearEyes(){
 if(placement(lamp))destroy(lamp);
 lamp=null;count=0;fittedCast=false;
}
export function lightEyes(a,m,k,face=-1){
 const g=a.source;
 if(count>=instances||!g||g.dead||a.dead||g.sink||a.ragdoll||g.current?.falling===2)return;
 const suit=face<0,kind=g.kind;
 const y=suit?.086:0,z=suit?(g.compact?.109:.094):brows[face];
 const ny=m[k+9],height=m[k+13]+y*m[k+5]+z*ny;
 if(!(height>g.y+.028))return;
 // Three packed vec4s. Reuse the tested height and the nose basis.
 const j=12*count++,nx=m[k+8],nz=m[k+10];
 eyes[j]=m[k+12]+y*m[k+4]+z*nx;
 eyes[j+1]=height;
 eyes[j+2]=m[k+14]+y*m[k+6]+z*nz;
 eyes[j+4]=m[k];eyes[j+5]=m[k+1];eyes[j+6]=m[k+2];
 eyes[j+8]=nx;eyes[j+9]=ny;eyes[j+10]=nz;
 const signal=a.boss?.signal?.command;
 eyes[j+3]=suit?.031:spacing[face];
 eyes[j+7]=kind===6&&(signal==='walk'||signal==='jump')?7:kind;
 const warn=kind===4?Math.min(1,a.fuse*1.53):kind===2?Math.min(1,a.charge*2.1):signal?1:0;
 eyes[j+11]=(kind===0?.74:1)+(calm?0:.065*Math.sin(a.phase*1.48)+.62*warn);
}
export function hideEyes(){
 if(placement(lamp)&&lamp['outbreak/cast/actorView'])lamp['outbreak/cast/actorView']=false;
}
export function finishEyes(){
 if(!count)return hideEyes();
 if(typeof spawn!=='function'||typeof gpu==='undefined')return;
 if(!placement(lamp))lamp=spawn({at:[1,0,0,0],'outbreak/cast/actorView':true});
 else if(!lamp['outbreak/cast/actorView'])lamp['outbreak/cast/actorView']=true;
 for(let i=count;i<uploaded;i++)eyes[i*12+3]=0;
 gpu.writeBuffer(eyes,0,12*Math.max(uploaded,count));
 uploaded=count;
}
export const shader=`
var<storage,read> obFeverEyes:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,ink:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 o.at=camera.at-camera.forward;
 let p=obFeverEyes[3u*i];
 if(!isMainCamera||p.w<=0.){return o;}
 let right=obFeverEyes[3u*i+1u];let nose=obFeverEyes[3u*i+2u];
 let side=select(-1.,1.,v.vertexIndex%12u>=6u);
 let eye=p.xyz+side*right.xyz*p.w;
 let ray=camera.at-eye;
 let range=length(ray);
 if(range<.22||range>48.){return o;}
 let front=dot(normalize(nose.xyz),ray/range);
 if(front<.09){return o;}
 let j=v.vertexIndex%6u;
 let uv=vec2f(select(-1.,1.,j==1u||j==4u||j==5u),select(-1.,1.,j==2u||j==3u||j==5u));
 let along=normalize(right.xyz);
 let up=normalize(cross(nose.xyz,along));
 // Filter the iris at distance. Preserve the gap between the two lights
 // up close, and keep the trace behind a turned brow or intervening wall.
 let pixel=range*2.*tan(camera.fov*.5)/max(1.,camera.resolution.y);
 let width=min(.114,max(.042*length(right.xyz),pixel*3.1));
 o.at=eye+ray/range*.006+width*(along*uv.x+up*(.68*uv.y+.11*side*uv.x));
 o.uv=uv;
 let pigment=array<vec3f,8>(vec3f(1.,.36,.071),vec3f(1.,.73,.048),
  vec3f(1.,.078,.024),vec3f(.045,.81,1.),vec3f(.49,1.,.047),
  vec3f(1.,.18,.021),vec3f(1.,.22,.56),vec3f(.12,1.,.66));
 o.ink=pigment[u32(right.w)]*nose.w*smoothstep(.09,.47,front)*(1.-smoothstep(26.,48.,range));
 return o;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let r=dot(c.uv,c.uv);
 let pupil=exp(-41.*r);
 let halo=.32*exp(-5.*r);
 return vec4f(c.ink*(halo+3.6*pupil)+min(c.ink,vec3f(.3))*pupil*pupil,0.);
}
`;
