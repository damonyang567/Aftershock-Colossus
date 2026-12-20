import {placement} from './placement.js';
// The ocean authority records one entry, including when the last kill
// closes a wave. Reconstruct spray analytically from its time on each peer.
import {state as s} from '../../state.js';
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const bounds=[8,8,8];
export const vertexCount=6;
export const instances=76;
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}};
const plumes=new Map();
// One plane for the entire group. Follow the moving surface without
// depending on the hull renderer or changing the recorded crossing.
export const buffers={obSplashPlane:new Float32Array(4)};
function waterPlane(){
 const q=s.game===5&&s.status?.ship;
 const data=buffers.obSplashPlane;
 const roll=Math.fround(q?.roll||0),pitch=Math.fround(q?.pitch||0),sink=Math.fround(q?.sink||0);
 const ready=q?1:0;
 if(data[0]===roll&&data[1]===pitch&&data[2]===sink&&data[3]===ready)return;
 data[0]=roll;data[1]=pitch;data[2]=sink;data[3]=ready;
 gpu.writeBuffer(data);
}
export function clearSpray(){
 for(const p of plumes.values())if(placement(p.body))destroy(p.body);
 plumes.clear();
}
export function spray(w,dt,body,delay=0,retire){
 const entries=w.splashes||[];
 if(entries.length)waterPlane();
 const through=Math.max(w.time,Math.fround(w.time));
 for(const p of plumes.values())p.seen=false;
 for(let i=Math.max(0,entries.length-24);i<entries.length;i++){
  // The bank may have waited in transit while simulation time stood
  // still. Round the saved age before adding the remaining room ticks,
  // so float rounding cannot replay the plume at its 96-tick cutoff.
  const a=entries[i],age=(Math.max(0,Math.round((w.time-a.at)*60))+delay)/60;
  if(!(a.at<=through&&Number.isFinite(age)&&Number.isFinite(a.x+a.y+a.z)))continue;
  if(a.spent){retire?.(a.id);continue;}
  // Remember retired IDs while they remain in the bounded journal. A
  // stalled writer can send a later bank with less simulation elapsed.
  let p=plumes.get(a.id);
  if(!p){p={age};plumes.set(a.id,p);}
  else p.age=Math.max(p.age+dt,age);
  p.seen=true;
  const color=placement(p.body)?p.body.color:null;
  if(p.age>=1.6){
   if(color)destroy(p.body);
   p.body=null;retire?.(a.id);continue;
  }
  if(color)color.l=p.age/1.6;
  else p.body=spawn({'outbreak/visual/splash':true,at:[1,a.x,a.y,a.z],size:[5,5,5],color:[p.age/1.6,.1,a.id%359]});
  body(a,p.age);
 }
 for(const [id,p] of plumes)if(!p.seen){
  if(placement(p.body))destroy(p.body);plumes.delete(id);
 }
}
export const shader=`
var<storage,read> obSplashPlane:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,foam:vec2f}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 let age=color_l(k)*1.6;
 let seed=u32(round(color_h(k)));
 let q=hash(i,seed+7283u);
 let plane=obSplashPlane[0];
 let trim=plane.xy;
 let up=normalize(vec3f(trim.x,1.,-trim.y));
 let right=normalize(vec3f(1.,-trim.x,0.));
 let aft=cross(right,up);
 var centre=vec3f(at_x(k),at_y(k),at_z(k));
 var submerged=0.;
 if(plane.w>.5){
  let surface=plane.z-trim.x*centre.x+trim.y*centre.z;
  // Follow ordinary waves. At depth, fade to bubbles at the actual
  // entry without jumping to the deck when the roof goes under.
  let well=centre.x>17.7&&centre.x<29.&&centre.z>95.3&&centre.z<131.7&&centre.y<9.;
  if(well){submerged=smoothstep(.35,1.6,surface-centre.y);}
  centre.y=mix(surface,centre.y,submerged);
 }
 let angle=6.283185*(q.x+.059*age);
 let outDir=cos(angle)*right+sin(angle)*aft;
 let j=v.vertexIndex%6u;
 let uv=vec2f(select(-1.,1.,j==1u||j==4u||j==5u),select(-1.,1.,j==2u||j==3u||j==5u));
 var alpha=1.-smoothstep(.71,1.595,age);
 var pos=centre;
 var radius=.11;
 var vertical=1.;
 var edge=0.;
 if(i<40u||i>=64u){alpha*=1.-submerged;}
 if(i<40u){
  let t=max(0.,age-.12*q.y);
  let h=t*(2.41+3.8*q.z-4.905*t);
  radius=.044+.117*q.w;
  pos+=outDir*(.13+t*(.69+1.74*q.y))+up*(.045+h);
  vertical=1.+1.9*(1.-smoothstep(.13,.6,t));
  alpha*=smoothstep(.0,.065,age)*smoothstep(-.05,.12,h);
 }else if(i<64u){
  let t=age-.12-.68*q.z;
  pos+=outDir*(.25+.53*q.w+.25*age)+up*min(.12+submerged,-.33+(.63+.62*q.y)*t);
  radius=.054+.074*q.y;
  alpha*=smoothstep(0.,.11,t)*(1.-smoothstep(.54,.79,t));
  edge=1.;
 }else{
  let ring=f32(i-64u)/12.*6.283185;
  let direction=cos(ring)*right+sin(ring)*aft;
  pos+=direction*(.25+1.26*age)+up*(.054+.063*q.z);
  radius=.219+.32*age;vertical=.39;
  alpha*=.63*(1.-smoothstep(.24,1.53,age));
 }
 o.at=pos+radius*(camera.right*uv.x+camera.up*uv.y*vertical);
 o.uv=uv;o.foam=vec2f(alpha,edge);
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let r=dot(c.uv,c.uv);
 let shell=mix(.8-.65*r,smoothstep(.3,.68,r),c.foam.y);
 let alpha=c.foam.x*shell*(1.-smoothstep(.64,1.,r));
 let ice=mix(vec3f(.52,.88,1.12),vec3f(1.49,1.72,1.85),clamp(.6+.4*c.uv.y,0.,1.));
 return vec4f(aerial(ice,c.at)*alpha,alpha);
}
`;
