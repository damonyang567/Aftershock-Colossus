import {form} from './linen/form.js';
import {arrange,yardModels,yardFolds} from './linen/motion.js';
import {placement} from './placement.js';
export const schema={part:'u8'},local=true,detailRange=[1,1],pointerEvents='none';
export const attributes={washPaint:'float32x4',washFold:'float32x2'};
export const buffers={washModels:yardModels,washFolds:yardFolds};
export function mesh(m,lod,t){form(m,t['outbreak/visual/washSheets'].part);}
const parts=[null,null];
let last=null,frame=-1,visible=0,view,began=0;
function remove(i){if(placement(parts[i]))destroy(parts[i]);parts[i]=null;}
export function clearWash(){
 if(visible){remove(0);remove(1);}
 last=view=null;frame=-1;visible=0;
}
export function showWash(w,r){
 const g=r?.who;
 if(!g?.running||!r.nav.solo||w.cuts!==3||w.phase==='lost'||g.player?.bloomTicks){
  if(last)clearWash();
  return;
 }
 // Animate just the two moving pieces between game ticks. No render
 // callback writes to the real player position, clock or latch.
 const now=typeof time==='undefined'?g.time:time.now;
 if(last!==g){last=g;view=Object.create(g);frame=-1;}
 if(frame!==w.frame){began=now;frame=w.frame;view.time=g.time;}
 else{
  const t=!visible||r.nav.soloPaused?view.time:g.time+Math.min(.049,Math.max(0,now-began));
  if(t===view.time&&(!(visible&1)||placement(parts[0]))&&(!(visible&2)||placement(parts[1])))return;
  view.time=t;
 }
 const next=arrange(view);
 for(let i=0;i<2;i++){
  if(!(next&1<<i)){if(parts[i])remove(i);continue;}
  const k=i*20+12,x=yardModels[k],y=yardModels[k+1],z=yardModels[k+2];
  const at=placement(parts[i]);
  if(!at)parts[i]=spawn({at:[1,x,y,z],size:[4,4,4],'outbreak/visual/washSheets':{part:i}});
  else{at.x=x;at.y=y;at.z=z;}
 }
 visible=next;
 if(next){gpu.writeBuffer(yardModels);gpu.writeBuffer(yardFolds);}
}
export const shader=`
var<storage,read> washModels:array<vec4f>;
var<storage,read> washFolds:array<vec4f>;
struct VertexOutput {at:vec3f,paint:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 var localPoint=4.*v.at;
 if(v.washFold.x>0.){localPoint=washFolds[u32(v.washFold.x)-1u].xyz;}
 let j=u32(v.washFold.y)*5u;
 let model=mat4x4f(washModels[j],washModels[j+1u],washModels[j+2u],washModels[j+3u]);
 c.at=(model*vec4f(localPoint,1.)).xyz;
 c.paint=v.washPaint.rgb;
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{return vec4f(aerial(c.paint,c.at),1.);}
`;
