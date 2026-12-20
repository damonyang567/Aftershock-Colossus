// Last Ride Out, bellHarness.js. The same seven indexed parts and linear
// vertex paint, receiving Aftershock daylight and dusk fill in one pass.
import {bellParts,bellBinding} from './bellParts.js';
import {bellPoses} from './bellMotion.js';
export const schema='bool';
export const local=true;
export const instances=1;
export const pointerEvents='none';
export const detailRange=[1,1];
export const attributes={chimeNormal:'float32x3',chimeColor:'float32x3',chimeSlot:'float32'};
export const buffers={bellPoses};
export function mesh(m){
 const fittings=bellParts();
 for(let slot=0;slot<7;slot++){
  const {p,n,c,index}=fittings[slot===0?0:slot<=3?1:2];
  for(const i of index){
   const k=3*i;
   m.vertex(p[k]/2,p[k+1]/2,p[k+2]/2,n[k],n[k+1],n[k+2],c?c[k]:1,c?c[k+1]:1,c?c[k+2]:1,bellBinding(slot,i,p));
  }
 }
}
export const shader=`
var<storage,read> bellPoses:array<vec4f>;
struct VertexOutput {at:vec3f,axis:vec3f,paint:vec3f,emission:vec3f,slot:f32}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;
 let binding=u32(v.chimeSlot);
 let slot=binding&7u;let j=5u*(binding>>3u);
 let dye=bellPoses[5u*slot+4u];
 if(dye.w<.5){c.at=camera.at-camera.forward;return c;}
 let a=bellPoses[j];let b=bellPoses[j+1u];let d=bellPoses[j+2u];
 var p=2.*v.at;
 if(v.chimeSlot>0. && v.chimeSlot<1.){
  // Only the free stole carries a fractional weight. As a 27.5 cm
  // tail swings out it also rises by approximately offset² / (2 L).
  let pull=v.chimeSlot*vec2f(a.w,b.w+d.w*p.x);
  p+=vec3f(pull.x,1.82*dot(pull,pull),pull.y);
 }
 c.at=a.xyz*p.x+b.xyz*p.y+d.xyz*p.z+bellPoses[j+3u].xyz;
 c.emission=dye.rgb;c.slot=f32(slot);
 if(slot>3u){return c;}
 let n=v.chimeNormal;
 // The jacket can shear under a turn. Transform the normals with the
 // cofactor basis, then normalize just once after interpolation.
 c.axis=cross(b.xyz,d.xyz)*n.x+cross(d.xyz,a.xyz)*n.y+cross(a.xyz,b.xyz)*n.z;
 c.paint=v.chimeColor;
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 if(c.slot>3.5){
  if(!c.frontFacing){discard;}
  return vec4f(c.emission,1.);
 }
 let axis=normalize(c.axis)*select(-1.,1.,c.frontFacing);
 let key=sunlit(c.at,axis)*sunlightPower()*(1.-nightfall());
 let fill=daylightIrradiance(axis)*(.78-.61*nightfall())+vec3f(.21,.16,.14);
 let direct=max(0.,dot(cityFxSun.xyz,axis)+.12)*vec3f(1.67,1.45,1.25)*key;
 let view=normalize(camera.at-c.at);
 let glint=pow(max(0.,dot(reflect(-cityFxSun.xyz,axis),view)),24.)*key;
 return vec4f(aerial(c.paint*(fill+direct)+c.emission+vec3f(.46,.34,.18)*glint,c.at),1.);
}
`;
