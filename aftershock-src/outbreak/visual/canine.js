import {send} from '../../send.js';
import {canineMesh,fullCount,shortCount} from './canineMesh.js';

export const schema='bool',local=true,pointerEvents='none';
export const bounds=[4.8,4.8,4.8];
export const pipeline={topology:'triangle-strip'};
export const vertexCount=fullCount;
// Both cuts use the same GPU-only strip. Never build it on a fitted
// device or in a wave without hounds. actors.js owns the pose binding.
const hide=new Float32Array(0);
export const buffers={obCanineHide:hide};
let staged=0;
export function stageCanine(){
 if(staged===fullCount)return;
 const plate=canineMesh();
 send(hide,plate,0,plate.length);
 staged=fullCount;
}

export const shader=`
var<storage,read> obCanineHide:array<vec4f>;
var<storage,read> outbreakBones:array<mat4x4f>;
struct VertexOutput{at:vec3f,n:vec3f,uv:vec2f,@interpolate(flat) coat:vec4f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let i=v.vertexIndex;
 if(!isMainCamera&&i>=${shortCount}u){o.at=camera.at-camera.forward;return o;}
 let base=13u*u32(round(color_h(k)));
 let root=outbreakBones[base];
 let p=obCanineHide[i*2u];let skin=obCanineHide[i*2u+1u];
 let id=u32(p.w);let frames=outbreakBones[base+1u+id/2u];
 let j=(id&1u)*2u;
 let origin=frames[j].xyz;let a=frames[j+1u];
 let axes=mat3x3f(vec3f(a.z,a.w,0.),vec3f(-a.w*a.x,a.z*a.x,a.y),vec3f(a.w*a.y,-a.z*a.y,a.x));
 let remain=root[3].w;
 var q=origin+axes*p.xyz;
 if(remain<1.){
  // Roll, shed the charred shell, then let the existing impact
  // particles finish the burn. A submerged body stays intact.
  let drift=1.-remain;
  q=q*remain+vec3f(.23*skin.x,.46,.21*skin.z)*drift*remain;
 }
 o.at=(root*vec4f(q,1.)).xyz;
 if(root[0].w>0.){o.at.y=max(o.at.y,root[0].w-1024.012);}
 o.n=(root*vec4f(axes*skin.xyz,0.)).xyz;
 o.uv=select(p.zy+p.x*vec2f(.73,-.41),p.xy,skin.w==4.);
 o.coat=vec4f(skin.w,root[1].w,root[2].w,remain);
 return o;
}
fn stirShade(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{
 let v=normalize(camera.at-c.at);let geo=normalize(c.n);
 let n=select(-geo,geo,dot(v,geo)>=0.);
 let material=u32(c.coat.x);
 let live=c.coat.y;let heat=c.coat.z;
 let rim=1.-clamp(dot(n,v),0.,1.);
 var dye=vec3f(.016,.012,.019);
 var emission=vec3f(0.);
 if(material<2u){
  dye=select(vec3f(.058,.041,.048),vec3f(.105,.074,.069),material==1u);
  // Scored clinker follows the hide through flexion. Let the narrow
  // scores disappear before they turn into noise across the street.
  let close=1.-smoothstep(5.,13.,length(camera.at-c.at));
  if(close>0.){
   let grain=cityFxHash(floor(c.uv*vec2f(119.,312.)));
   let ridge=abs(fract(dot(c.uv,vec2f(9.,27.))+.16*grain)-.5);
   dye*=1.+close*(grain*.54-.17-.46*(1.-smoothstep(.01,.1,ridge)));
  }
 }else if(material==3u){
  dye=vec3f(.84,.654,.415);
 }else if(material==4u){
  // A hot core inside the swept orange lid. The flank of the eye
  // stays visible after a turn without a separate billboard pass.
  let x=abs(c.uv.x)-.102;
  let eye=vec2f(42.*x,69.*(c.uv.y-.03-.32*x));
  let core=max(0.,1.-dot(eye,eye));
  emission=(vec3f(3.7,.51,.034)+vec3f(2.3,1.9,.38)*core)*live;
 }else if(material>=5u){
  dye=vec3f(.17,.009,.012);
  emission=vec3f(1.62,.158,.014)*select(1.,.42,material==6u)*live;
 }
 dye=mix(dye,vec3f(.81,.155,.045),.48*heat);
 let dark=nightfall();
 var sun=0.;
 if(dark<1.){sun=sunlit(c.at,n)*sunlightPower()*(1.-dark);}
 let over=cloudCover();
 let dome=mix(vec3f(.2,.27,.39),vec3f(.9,.93,.96),over*over);
 let fill=dome*((.78-.61*dark)*(.98+.92*n.y+.14*n.z))+vec3f(.24,.19,.18);
 let key=max(0.,dot(cityFxSun.xyz,n)+.12)*vec3f(1.67,1.45,1.25)*sun;
 let light=fill+key+firelight(c.at,n)+.3183098862*obShotLight(c.at,n);
 let edge=vec3f(.085,.097,.126)*rim*rim*rim;
 return vec4f(aerial(dye*light+edge+emission*c.coat.w,c.at),1.);
}
`;
