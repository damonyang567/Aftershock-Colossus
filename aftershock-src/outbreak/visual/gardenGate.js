// Original hinged meshes and split enamel price plates. The same leaf
// segment sets the draw angle, the shot plane and the walk obstruction.
import {showWash,clearWash} from './washSheets.js';
import {gateRoom} from '../garden.js';
import {yardPart,rest} from './cutLeaves.js';
import {paintLatch,prepareYardInk} from './cutInk.js';
import {placement} from './placement.js';
export const schema={part:'u8'};
export const local=true;
export const pointerEvents='none';
export const bounds=[4,4,4];
export const attributes={cutAxis:'float32x3',cutPaint:'float32x4',cutUV:'float32x2'};
export const textures={
 cutNorth:{source:typeof OffscreenCanvas==='undefined'?null:paintLatch('NORTH CUT')},
 cutSouth:{source:typeof OffscreenCanvas==='undefined'?null:paintLatch('SOUTH CUT')}
};
// The source stores jambs and cap lights together in district space.
// Undo the authored rest rotation of each hinge and align it to the
// actual cut. Neither post is a child of the swinging gate leaf.
function jambs(m,start){
 const end=start+2;
 const half=Math.hypot(rest[start][12]-rest[start+1][12],rest[start][14]-rest[start+1][14])*.5;
 const out={vertex(x,y,z,nx,ny,nz,r,g,b,id,u,v){
  x*=256;y*=256;z*=256;
  for(let i=start;i<end;i++){
   const t=rest[i],dx=x-t[12],dz=z-t[14];
   if(dx*dx+dz*dz>.25)continue;
   const side=i===start?1:-1,s=t[0],c=t[2];
   m.vertex(side*(dz*s-dx*c)/8,(y-t[13])/8,side*(half-dx*s-dz*c)/8,
    side*(nz*s-nx*c),ny,-side*(nx*s+nz*c),r,g,b,id,u,v);
   break;
  }
 }};
 yardPart(out,9);
 if(start===2)yardPart(out,10);
}
export function mesh(m,lod,t){
 const k=t['outbreak/visual/gardenGate'].part;
 if(k>=4)return jambs(m,(k-4)*2);
 yardPart(m,k);yardPart(m,k+1);
}
const carriers=[];
let room=null;
function remove(i){
 const item=carriers[i];
 if(placement(item))destroy(item);
 carriers[i]=null;
}
export function clearGarden(){
 clearWash();
 for(let i=0;i<carriers.length;i++)remove(i);
 room=null;carriers.length=0;
}
export function showGarden(w,nav,eye){
 const r=gateRoom(w,nav);
 if(r!==room){clearGarden();room=r;}
 if(!r)return;
 showWash(w,r);
 for(const s of r.gardenGates){
  const part=s.bit===1?0:2;
  const visible=s.mounted&&(!eye||(eye.x-s.x)**2+(eye.y-s.y)**2+(eye.z-s.z)**2<80**2);
  const mount=4+(s.bit===1?0:1);
  if(visible){
   prepareYardInk();
   if(!placement(carriers[mount]))carriers[mount]=spawn({at:[1,s.x,s.y,s.z],
    rotation:[0,0,0],size:[8,8,8],'outbreak/visual/gardenGate':{part:mount}});
  }else if(carriers[mount])remove(mount);
  for(let i=0;i<2;i++){
   const j=part+i;
   if(!visible){if(carriers[j])remove(j);continue;}
   const q=s.panels[i],pin=q.segment[0],yaw=Math.atan2(-q.c,q.s);
   if(!placement(carriers[j])){
    carriers[j]=spawn({at:[1,pin[0],s.y,pin[1]],rotation:[0,yaw,0],size:[8,8,8],
     'outbreak/visual/gardenGate':{part}});
   }else if(carriers[j].rotation.y!==yaw)carriers[j].rotation.y=yaw;
  }
 }
}
export const shader=`
struct VertexOutput{at:vec3f,normal:vec3f,paint:vec4f,tex:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 o.at=toWorld(v.at,k);o.normal=worldNormal(v.cutAxis,k);
 o.paint=v.cutPaint;o.tex=v.cutUV;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.tex.x,1.-c.tex.y);
 let du=dpdx(uv);let dv=dpdy(uv);
 let v=normalize(camera.at-c.at);
 var rgb=c.paint.rgb;
 let k=u32(round(c.paint.w));
 if(k==1u||k==3u){
  rgb=select(textureSampleGrad(cutNorth,linearSampler,uv,du,dv).rgb,
   textureSampleGrad(cutSouth,linearSampler,uv,du,dv).rgb,k==3u);
  if(!c.frontFacing){discard;}
  rgb*=.85;
 }else{
  let axis=normalize(c.normal);
  let n=select(-axis,axis,dot(axis,v)>0.);
  rgb*=daylightIrradiance(n)*.57+.17+max(0.,dot(cityFxSun.xyz,n))*sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
  rgb+=vec3f(.12,.135,.15)*pow(1.-max(0.,dot(v,n)),3.);
  if(k==10u){rgb+=c.paint.rgb*.72;}
 }
 return vec4f(aerial(rgb,c.at),1.);
}
`;
