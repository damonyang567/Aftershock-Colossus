import {state as s} from './state.js';
import {grid} from './stage.js';
import {lens} from './eye.js';
import {front,rotate,other} from './games/folds.js';
import {standby,aside} from './standby.js';
// One projective view shared by all pixels of the most prominent
// doorway. No recursion, and no extra city draw when a pair is offscreen.
export const schema={count:"u32"};
export const instances="aperture_count";
export const vertexCount=6;
export const local=true;
export const pointerEvents="none";
const sheet=standby(spawn({aperture:{count:0},at:[aside,0,0,0]}),t=>t.aperture.count);
const rows=new Float32Array(24*32);
const basis=new Float32Array(24);
export const buffers={foldWindows:rows,foldBasis:basis};
export const textures={foldView:{size:[512,512],format:"rgba16float"},foldDepth:{size:[512,512],format:"depth24plus"}};
let active=0,yaw=0,pitch=0,angle=0;
export const apertures=()=>active;
export const passes=[{label:"Through the aperture",shader:"throughFold",target:["foldView","foldDepth"],times:()=>active,camera(view,out){
 out.at.space=1;out.at.x=basis[0];out.at.y=basis[1];out.at.z=basis[2];
 out.rotation.x=pitch;out.rotation.y=yaw;out.rotation.z=0;out.fov=angle;
}}];
function viewFrom(a,b,eye){
 const [x,y,z]=rotate(a,b,eye.x-a.x,eye.y-a.y,eye.z-a.z);
 const d=Math.hypot(x,y,z);
 const tan=Math.min(5.6,1.66/Math.max(.22,d-1.42));
 angle=2*Math.atan(tan);
 yaw=Math.atan2(x,z);pitch=Math.atan2(-y,Math.hypot(x,z));
 const sp=Math.sin(pitch),cp=Math.cos(pitch),sy=Math.sin(yaw),cy=Math.cos(yaw);
 basis.set([b.x+x,b.y+y,b.z+z,tan,cy,0,-sy,0,sy*sp,cp,cy*sp,0,-sy*cp,sp,-cy*cp,0,
  b.x,b.y,b.z,0,b.nx,b.ny,b.nz,0]);
 gpu.writeBuffer(basis);active=1;
}
// Frustum and line-of-sight checks run only for linked entrances.
// Test the upper and lower edges as well as the middle around cover.
function inSight(eye,a,x,y,z){
 for(const h of [0,.96,-.96]){
  const dy=y+h*a.uy,dz=z+h*a.uz,d=Math.hypot(x,dy,dz);
  if(d<6||!grid.ray(eye.x,eye.y,eye.z,x/d,dy/d,dz/d,d-.35,false))return true;
 }
 return false;
}
export function step(t,dt){
 active=0;
 if(!s.ready||s.loading||s.game===3){t.aperture.count=0;return;}
 const eye=lens.at,turn=lens.rotation.y,tilt=lens.rotation.x;
 const dx=-Math.sin(turn)*Math.cos(tilt),dy=Math.sin(tilt),dz=-Math.cos(turn)*Math.cos(tilt);
 let n=0,score=0,focus=null;
 const list=s.status?.folds;
 if(list)for(const a of list){
  const near=front(a,eye.x,eye.y,eye.z);
  if(near<=.015||n>=20)continue;
  const x=a.x-eye.x,y=a.y-eye.y,z=a.z-eye.z,d=Math.hypot(x,y,z),v=x*dx+y*dy+z*dz;
  if(v< -1.6)continue;
  const b=other(list,a),i=n++*24;
  rows.set([a.x,a.y,a.z,a.slot,a.rx,0,a.rz,0,0,a.uy,a.uz,0,a.nx,a.ny,a.nz,b?1:0],i);
  if(!b)continue;
  rows.set([-b.rx,0,-b.rz,0,0,b.uy,b.uz,0],i+16);
  const right=x*Math.cos(turn)-z*Math.sin(turn);
  const high=y*Math.cos(tilt)+Math.sin(tilt)*(x*Math.sin(turn)+z*Math.cos(turn));
  const span=Math.max(0,v)*Math.tan(lens.camera*.5);
  if(Math.abs(right)>span*canvas.width/canvas.height+1.84||Math.abs(high)>span+1.84)continue;
  const rank=(v/d+.2)*near/(d*d*d);
  if(rank>score&&d<52&&v>d*.49-1.7&&inSight(eye,a,x,y,z)){focus={i,a,b};score=rank;}
 }
 if(focus){
  rows[focus.i+15]=2;viewFrom(focus.a,focus.b,eye);
 }
 const pulse=s.fieldPulse;
 const age=pulse?time.now-pulse.t:10;
 const hand=s.tool===12&&s.status?.hands?.find(h=>h.owner===s.owner&&h.gravity);
 if(!s.playing&&!s.scout&&!s.driving&&!s.onboard&&(hand||age>=0&&age<.145&&pulse.at)){
  const j=hand?hand.id*4:0;
  const x=hand?s.bounds[j]:pulse.at.x,y=hand?s.bounds[j+1]:pulse.at.y,z=hand?s.bounds[j+2]:pulse.at.z;
  const r=Math.min(1,canvas.width/canvas.height*.86)*.173;
  const u=eye.x+dx*.708+r*Math.cos(turn)-.132*Math.sin(turn)*dy;
  const v=eye.y+dy*.708-.132*Math.cos(tilt);
  const w=eye.z+dz*.708-r*Math.sin(turn)-.132*Math.cos(turn)*dy;
  const colour=hand||s.tool===12?4:pulse.kind==='coral'?3:2;
  if(Number.isFinite(x+y+z)&&Math.hypot(x-u,y-v,z-w)>.04){
   rows.set([u,v,w,colour,x,y,z,hand?1:1-age/.145,0,0,0,hand?1:0,0,0,0,0],24*n++);
  }
 }
 t.aperture.count=n;
 if(n)gpu.writeBuffer(rows,0,n*24);
}
export const shader=`
var<storage,read> foldWindows:array<vec4f>;
var<uniform> foldBasis:array<vec4f,6>;
fn beyondFold(p:vec3f)->bool{return dot(p-foldBasis[4].xyz,foldBasis[5].xyz)>.038;}
struct VertexOutput{at:vec3f,coord:vec2f,mode:vec3f,projected:vec3f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 let index=i*6u;let a=foldWindows[index];let r=foldWindows[index+1u];let u=foldWindows[index+2u];let n=foldWindows[index+3u];
 let q=array<vec2f,6>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(-1.,1.),vec2f(-1.,1.),vec2f(1.,-1.),vec2f(1.,1.))[v.vertexIndex%6u];
 if(a.w>1.5){
  let along=r.xyz-a.xyz;let side=normalize(cross(along,camera.at-a.xyz)+vec3f(.000001));
  o.coord=vec2f(q.x*.5+.5,q.y);o.mode=vec3f(a.w,r.w,u.w);
  o.at=a.xyz+along*o.coord.x+side*q.y*select(.103,.064,u.w>.5);return o;
 }
 let uv=q*1.087;
 let local=uv*vec2f(.96,1.44);
 o.at=a.xyz+r.xyz*local.x+u.xyz*local.y+n.xyz*.055;
 o.coord=uv;o.mode=vec3f(a.w,n.w,0.);
 o.projected=foldBasis[4].xyz+foldWindows[index+4u].xyz*local.x+foldWindows[index+5u].xyz*local.y-foldBasis[0].xyz;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let t=camera.time;let q=c.coord;
 let tintA=vec3f(.012,.738,1.65);let tintB=vec3f(1.68,.135,.042);
 var dye=select(tintA,tintB,c.mode.x==1.||c.mode.x==3.);
 if(c.mode.x>1.5){
  if(c.mode.x>3.5){dye=vec3f(.28,1.47,.485);}
  let wave=sin(q.x*21.-t*13.)*sin(q.x*6.283)*.49;
  let tick=abs(q.y-wave);let tick2=abs(q.y+wave*.83);
  let a=min(tick,tick2);
  if(a>.095+c.mode.y*.204){discard;}
  let spark=pow(.5+.5*cos(32.*q.x-19.*t),7.);
  return vec4f((dye*(.84+spark+2.6*exp(-a*21.))+vec3f(.56)*exp(-a*39.))*c.mode.y,1.);
 }
 let r=length(q);
 let aa=clamp(fwidth(r),.001,.058);
 let phi=atan2(q.y,q.x+.00001);
 let flow=.54*sin(9.*phi+t*3.7)+.31*sin(17.*phi-t*4.2)+.15*sin(37.*phi+t*8.);
 let rim=abs(r-.985-flow*.009);
 if(r>1.038+.023*flow){discard;}
 let ray=normalize(c.projected+vec3f(.000001));
 let z=dot(ray,foldBasis[3].xyz);
 let uv=.5+vec2f(dot(ray,foldBasis[1].xyz),-dot(ray,foldBasis[2].xyz))*.5/max(.00001,z*foldBasis[0].w);
 let base=textureSampleLevel(foldView,linearSampler,clamp(uv,vec2f(.002),vec2f(.998)),0.);
 let shimmer=.5+.5*sin(5.*phi-7.*r+t*2.3+.46*flow);
 var color=dye*(.017+.082*r*r+.062*shimmer*r+.31*exp(-abs(fract(r*2.3-t*.4)-.5)*18.)*r*r);
 if(c.mode.y>1.5&&z>0.&&all(abs(uv-.5)<vec2f(.5))){
  color=select(cityFxAir(ray),base.rgb,base.a>.01);
 }else if(c.mode.y>.5){
  color+=dye*(.21+.18*shimmer)*(1.-r);
 }
 let hot=1.-smoothstep(.006,.024+aa,rim);
 let edge=1.-smoothstep(.015,.067+aa,rim);
 let arc=pow(.5+.5*cos(phi*4.+t*3.8+flow),9.);
 color=color*(1.-edge)+dye*(.98*edge+(.61+arc)*exp(-rim*10.))+hot*(dye*1.7+vec3f(.67+arc));
 return vec4f(color,1.);
}
`;
