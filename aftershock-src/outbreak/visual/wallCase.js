import {wallSites,mounted} from '../wall.js';
import {stats,wallOffer} from '../combat/arsenal.js';
import {placement} from './placement.js';
import {draw} from './cases/model.js';
import {cases} from './cases/cabinet.js';
import {cards,quoteCard} from './cases/price.js';

// Last Ride Out marketCase, attached directly to the ship and town.
// The existing backing owns collisions, wall holes and blast damage.
export const schema={slot:'u8'};
export const local=true;
export const pointerEvents='none';
export const bounds=[1.7,1.7,1.7];
export const textures={
 zZipCard:{source:cards[0]},zQuarryCard:{source:cards[1]},
 zSunCard:{source:cards[2]},zRivetCard:{source:cards[3]}
};
export const attributes={rackAxis:'float32x3',rackTint:'float32x3',rackMark:'float32x4'};
export function mesh(m,lod,t){
 const slot=t['outbreak/visual/wallCase'].slot;
 const art={vertex(x,y,z,nx,ny,nz,r,g,b,u,v,k){m.vertex(x,y,z,nx,ny,nz,r,g,b,u,v,k,slot);}};
 draw(art,cases.wall);
 draw(art,cases.wallSign,1);
 draw(art,cases.wallStrip,2);
}
const fixtures=[];
let map=0,revision,frame=0;
function erase(i){
 const t=fixtures[i];
 if(placement(t))destroy(t);
 fixtures[i]=null;
}
export function clearCases(){
 for(let i=0;i<fixtures.length;i++)erase(i);
 fixtures.length=map=frame=0;revision=undefined;
}
export function showCases(nav,gear,eye){
 if(!gear||!nav){if(map)clearCases();return;}
 if(map!==nav.map){clearCases();map=nav.map;}
 const check=revision!==nav.grid?.revision||!(frame++%10);
 revision=nav.grid?.revision;
 for(const a of wallSites(nav)){
  const i=a.i;
  let t=fixtures[i];
  // Avoid drawing behind an entire ship, while keeping enough overlap
  // that a player moving around the distance threshold avoids churn.
  if(eye&&(eye.x-a.x)**2+(eye.y-a.y)**2+(eye.z-a.z)**2>(t?4096:3600)){
   if(t)erase(i);
   continue;
  }
  if(t&&!placement(t))t=fixtures[i]=null;
  if(check&&!mounted(nav,a)){if(t)erase(i);continue;}
  if(!t&&!check)continue;
  const offer=wallOffer(gear,a.kind);
  if(a.kind==='rivet'&&nav.rivetLocked)offer.locked=true;
  quoteCard(a,offer,stats(offer.id));
  if(!t)fixtures[i]=spawn({at:[1,a.x,a.y+a.height,a.z],rotation:[0,a.side*Math.PI*.5,0],
   size:[8,8,8],'outbreak/visual/wallCase':{slot:i}});
 }
}
export const shader=`
struct VertexOutput{at:vec3f,axis:vec3f,pigment:vec3f,mark:vec4f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 o.at=toWorld(v.at,k);o.axis=worldNormal(v.rackAxis,k);
 o.pigment=v.rackTint;o.mark=v.rackMark;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.mark.x,1.-c.mark.y);
 let du=dpdx(uv);let dv=dpdy(uv);
 let i=u32(c.mark.w+.5);
 let normal=normalize(c.axis);
 let ray=normalize(camera.at-c.at);
 let n=select(-normal,normal,dot(normal,ray)>0.);
 var rgb=c.pigment*(daylightIrradiance(n)*.57+.17+max(0.,dot(cityFxSun.xyz,n))*sunlit(c.at,n)*sunlightPower()*(1.-nightfall()));
 rgb+=vec3f(.14,.16,.19)*pow(1.-max(0.,dot(ray,n)),3.);
 if(c.mark.z>1.5){
  let tint=array<vec3f,4>(vec3f(1.,.417,.069),vec3f(.175,.68,1.),vec3f(1.,.213,.624),vec3f(1.,.51,.093));
  rgb=tint[min(i,3u)]*(1.2+.28*sin(camera.time*2.7+c.at.x));
 }else if(c.mark.z>.5){
  switch i{
   case 0u:{rgb=textureSampleGrad(zZipCard,linearSampler,uv,du,dv).rgb;}
   case 1u:{rgb=textureSampleGrad(zQuarryCard,linearSampler,uv,du,dv).rgb;}
   case 2u:{rgb=textureSampleGrad(zSunCard,linearSampler,uv,du,dv).rgb;}
   default:{rgb=textureSampleGrad(zRivetCard,linearSampler,uv,du,dv).rgb;}
  }
 }
 return vec4f(aerial(rgb,c.at),1.);
}
`;
