import {lens} from './eye.js';
import {state as s} from './state.js';
import {runningGloves} from './games/rescueGrip.js';
import {standby,aside} from './standby.js';
// The runner wears a pair of reinforced leather work gloves. Ring
// profiles and separate curved fingers keep their silhouette in the
// foreground. The sleeve runs back from the moving cuff to the elbow.
export const local=true;
export const pointerEvents='none';
export const schema='bool';
export const attributes={fibre:'float32x3',panel:'float32x3'};
const pair=standby(spawn({runner:false,at:[aside,0,0,0],size:[2,2,2]}),t=>t.runner);
const arms=new Float32Array(36);
export const buffers={sprintRig:arms};
export function mesh(m){
 runningGloves(m);
}
const clamp=x=>Math.max(0,Math.min(1,x));
export function pump(){
 const r=s.runaway;
 const on=!!(r&&!r.outside&&!r.side&&s.ready&&!s.entering&&!s.playing&&!s.syncing&&
   (r.stage==='run'||r.stage==='braking'||r.stage==='ready'));
 if(pair.runner!==on)pair.runner=on;
 if(!on)return;
 const p=lens.at;
 pair.at.x=p.x;pair.at.y=p.y;pair.at.z=p.z;
 const ease=me?.reduceMotion ? .22:1;
 const stride=Math.min(1,s.walkSpeed/7)*ease;
 const jump=r.takeoff==null?0:Math.sin(Math.PI*clamp((time.now-r.takeoff)/.839));
 const reach=r.grasp||0;
 const ratio=Math.min(1,1.021*canvas.width/Math.max(1,canvas.height));
 for(let i=0;i<2;i++){
  const j=i*16,side=i*2-1;
  const swing=Math.sin(s.bob+.292)*side;
  const lift=(swing*.5+.5)*stride;
  const push=jump*(i?.65:.46)*ease;
  const braced=reach*(i?1:.33);
  const pos=clamp(lift*(1.-jump*.62)+push);
  const x=side*ratio*(.276-.081*pos+push*.092-braced*.097);
  const y=-.378+.188*pos+.149*braced+.047*jump;
  const z=.327+.168*pos+.129*braced;
  const rise=.47+.216*lift-.19*jump-.59*braced;
  const angle=-side*(.186+.126*lift+.168*braced);
  const roll=side*(-.36+.28*lift-.19*braced);
  const a=Math.sin(angle),b=Math.cos(angle),c=Math.cos(rise),d=Math.sin(rise);
  const e=Math.sin(roll),f=Math.cos(roll);
  arms[j]=x;arms[j+1]=y;arms[j+2]=z;arms[j+3]=ratio;
  arms[j+4]=b*f-a*d*e;arms[j+5]=c*e;arms[j+6]=-a*f-b*d*e;arms[j+7]=0;
  arms[j+8]=-b*e-a*d*f;arms[j+9]=c*f;arms[j+10]=a*e-b*d*f;arms[j+11]=0;
  arms[j+12]=a*c;arms[j+13]=d;arms[j+14]=b*c;arms[j+15]=pos;
 }
 if(r.handle){
  arms.set(r.handle,32);arms[35]=r.palm||0;
 }else arms[35]=0;
 gpu.writeBuffer(arms);
}
export const shader=`
var<storage,read> sprintRig:array<vec4f>;
struct VertexOutput{at:vec3f,n:vec3f,q:vec3f,welt:vec2f,@interpolate(flat) cloth:u32}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let j=select(0u,4u,v.panel.y>0.);
 o.welt=vec2f(abs(v.panel.y)-1.,v.panel.z-round(v.panel.z));
 let pose=mat3x3f(sprintRig[j+1u].xyz,sprintRig[j+2u].xyz,sprintRig[j+3u].xyz);
 let lens=mat3x3f(camera.right,camera.up,camera.forward);
 var q=v.at;
 let base=sprintRig[j].xyz;
 let sleeve=select(0.,smoothstep(.054,.366,-q.z),v.panel.z>.5);
 let point=pose*q+base;
 let elbow=vec3f(.366*sign(v.panel.y)*max(.59,sprintRig[j].w),-.468,.023);
 let a=point+sleeve*(elbow-(base-pose[2]*.349));
 let grip=sprintRig[8];let reach=select(0.,grip.w,j==4u);
 let bend=smoothstep(0.,1.,reach);
 let bar=normalize(grip.xyz-camera.at+vec3f(.0001));
 let along=normalize(cross(vec3f(0.,0.,1.),bar));
 let fist=mat3x3f(along,vec3f(0.,0.,1.),normalize(cross(along,vec3f(0.,0.,1.))));
 let hand=grip.xyz+fist*(q-vec3f(-.057,0.,.091));
 let cuff=hand+sleeve*(camera.at+lens*elbow-(grip.xyz+fist*vec3f(.057,0.,-.432)));
 o.at=mix(camera.at+lens*a*.612,cuff,bend);
 o.n=mix(lens*(pose*v.fibre),fist*v.fibre,bend);o.q=v.at;o.cloth=u32(v.panel.x+.5);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let px=.57*length(fwidth(c.welt));
 return kitSurface(c.at,c.n,c.q,c.cloth,c.welt,px,vec3f(0.));
}
`;
