// A single local, depth-tested sheet for the original 116 floor dial,
// rising copper strands and the live blue runner cord. Never a collider.
import {plate,wire,impression} from './lineArt.js';
import {activeLine,dialRadius,dialSpan} from '../lineSignal.js';
import {placement} from './placement.js';
export const local=true;
export const schema='bool';
export const pointerEvents='none';
export const detailRange=[1,1];
export const vertexCount=(22*22+80+32*3)*6;
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
export const textures={obLinePlate:{source:plate},obLineWire:{source:wire}};
// Four control rows, a 23 x 23 floor grid and 80 points along the rim.
// No per-frame reconstruction or repeated ray casts on intact terrain.
const points=new Float32Array((4+529+80)*4);
export const buffers={obLineData:points};
let body,owner=0,seed=-1,seen=-1,revision,refresh=0,again=false;
function sit(nav,i){
 const j=i*4;
 const y=nav?.floor?nav.floor(points[j],points[1],points[j+2]):points[1];
 points[j+1]=(Number.isFinite(y)?y:points[1])+.036;
 points[j+3]=Number.isFinite(y)?1:0;
}
function seat(nav,a,r){
 for(let i=0;i<609;i++){
  const j=(i+4)*4,arc=(i-529)*Math.PI/40;
  const dx=i<529?(i%23-11)*(256/224/11):Math.sin(arc);
  const dz=i<529?(Math.floor(i/23)-11)*(256/224/11):Math.cos(arc);
  points[j]=a.x+r*dx;points[j+2]=a.z+r*dz;sit(nav,i+4);
 }
 revision=nav?.grid?.revision;refresh=0;again=false;
}
function retire(){
 if(placement(body))destroy(body);
 body=null;seen=seed=-1;owner=0;
}
export function showLineDial(s,w,p){
 const a=w&&!s.zExit&&!s.hidden&&!s.pendingReset&&!s.loading&&!s.syncing&&activeLine(w,p);
 if(!a){if(body)retire();return;}
 if(seed!==w.seed||owner!==p.id||w.frame<seen)retire();
 if(seen===w.frame&&body&&placement(body))return;
 const r=dialRadius(w,a),nav=s.outbreakNav;
 const fresh=!body||!placement(body)||points[0]!==Math.fround(a.x)||points[1]!==Math.fround(a.y)||
   points[2]!==Math.fround(a.z)||points[3]!==Math.fround(r);
 if(fresh){
  if(body)retire();
  points[0]=a.x;points[1]=a.y;points[2]=a.z;points[3]=r;
  seat(nav,a,r);
  body=spawn({at:[1,a.x,a.y,a.z],'outbreak/visual/lineDial':true});
 }
 impression();
 seen=w.frame;seed=w.seed;owner=p.id;
 const t=w.time,left=a.until-t;
 const progress=Math.max(0,Math.min(1,1-left/dialSpan(w,a)));
 const still=typeof me!=='undefined'&&me?.reduceMotion;
 const pulse=still?.5:.5+.5*Math.cos(12*t);
 points[4]=still?0:t;points[5]=progress;points[6]=pulse;points[7]=a.mode;
 points[8]=left;points[9]=a.mode>=4?Math.min(1,left/.35):1;
 const runner=a.mode===2&&w.enemies?.find(e=>e.id===a.runner&&e.hp>0&&!e.dead);
 points[15]=runner?1:0;
 if(runner){points[12]=runner.x;points[13]=runner.y+.86;points[14]=runner.z;}
 // Spread a changed deck over subsequent ticks. Continuous destruction
 // queues one more sweep instead of restarting at the same corner.
 if(revision!==nav?.grid?.revision){
  revision=nav.grid.revision;
  if(refresh)again=true;else refresh=609;
 }
 if(refresh){
  const count=Math.min(refresh,64);
  const base=4+refresh-count;
  for(let i=0;i<count;i++)sit(nav,base+i);
  gpu.writeBuffer(points,base*4,count*4);
  refresh-=count;
  if(!refresh&&again){refresh=609;again=false;}
 }
 gpu.writeBuffer(points,0,fresh?points.length:16);
}
export const shader=`
var<storage,read> obLineData:array<vec4f>;
struct VertexOutput {at:vec3f,ink:f32,tint:vec4f,uv:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 if(camera.fov==0.){return c;}
 let cell=v.vertexIndex/6u;
 let j=v.vertexIndex%6u;
 let du=select(0u,1u,j==2u||j==4u||j==5u);
 let dv=select(0u,1u,j==1u||j==3u||j==4u);
 let origin=obLineData[0];let now=obLineData[1];let life=obLineData[2];
 let t=now.x;let progress=now.y;let pulse=now.z;let mode=now.w;
 let late=life.x<1.&&mode<4.;
 var dye=select(vec3f(1.),vec3f(1.,.32,.14),late);
 if(mode>=4.){dye=vec3f(.15,1.,.72);}
 if(mode==2.&&!late){dye=vec3f(.13,.92,1.8);}
 if(cell<484u){
  let x=cell%22u+du;let z=cell/22u+dv;
  let p=obLineData[4u+x+z*23u];
  c.at=p.xyz;c.ink=1.;c.uv=vec2f(f32(x),f32(z))/22.;
  c.tint=vec4f(dye,(.87+.13*pulse)*life.y*p.w);
 }else if(cell<564u){
  let edge=cell-484u+du;
  let p=obLineData[533u+edge%80u];
  let h=(1.2+.45*progress+.1*pulse)*life.y;
  c.at=vec3f(mix(origin.x,p.x,1.-.04*f32(dv)),p.y+h*f32(dv),mix(origin.z,p.z,1.-.04*f32(dv)));
  c.ink=2.;c.uv=vec2f(f32(edge)/80.+t*.067,1.-f32(dv));
  c.tint=vec4f(dye,(.63+.2*pulse+.17*progress)*life.y*p.w);
 }else{
  let link=obLineData[3];
  if(link.w<.5){return c;}
  let delta=link.xz-origin.xz;let d=max(.001,length(delta));
  let n=delta/d;let r=min(d,origin.w*.96);
  let f=f32((cell-564u)%32u+du)/32.;
  let row=f32((cell-564u)/32u+dv);
  let wave=f*30.+t*9.;let rise=sin(f*3.14159265);
  let step=(row-1.5)*.058;
  let rel=n*mix(r,d,f)+vec2f(-n.y,n.x)*(rise*sin(wave)*.1+step);
  let y=mix(origin.y+.12,link.y,f)+rise*(.84+.11*cos(wave))+step;
  c.at=vec3f(origin.x+rel.x,y,origin.z+rel.y);
  c.ink=3.;c.tint=select(vec4f(.17,.96,1.,1.),vec4f(.005,.056,.23,1.),row==0.||row==3.);
 }
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let uv=c.uv;let du=dpdx(uv);let dv=dpdy(uv);
 let id=u32(round(c.ink));var sheet=vec4f(1.);
 if(id==1u){sheet=textureSampleGrad(obLinePlate,linearSampler,uv,du,dv);}
 if(id==2u){sheet=textureSampleGrad(obLineWire,repeatSampler,vec2f(uv.x,clamp(uv.y,.001953125,.998046875)),du,dv);}
 if((c.tint.g>c.tint.r)&&id!=3u){sheet=vec4f(vec3f(sheet.r),sheet.a);}
 let a=clamp(c.tint.a*sheet.a,0.,1.);
 return vec4f(c.tint.rgb*sheet.rgb*a,a);
}
`;
