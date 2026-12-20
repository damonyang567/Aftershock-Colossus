// Original Rain Check kiosk, lamps, glass, trail and ticket artwork.
// Each direction uses one small mesh including its clock. Only the lap's
// current turn is visible. Idle games use no trail geometry or time upload.
import {courseFor,rainQuote} from '../rain.js';
import {draw} from './cases/model.js';
import {placement} from './placement.js';
import {rainParts as parts} from './rainParts.js';
import {booth,clock,boothPaint,clockPaint} from './rainInk.js';
export const local=true,pointerEvents='none',schema={shape:'u8'};
export const attributes={obRainAxis:'float32x3',obRainDye:'float32x3',obRainFace:'float32x3'};
export const pipeline={cullMode:'none'};
export const bounds=[1.5,1.5,1.5];
export const textures={obRainTicket:{source:booth},obRainClock:{source:clock}};
const light=new Float32Array(8);
export const buffers={obRainState:light};
const prop='outbreak/visual/rainFixture',mint=[.175,1,.716],pink=[1,.235,.571],amber=[1,.597,.165],sky=[.117,.658,1],cream=[1,.784,.515];
function print(part){
 const rows=[];
 draw({vertex(...point){rows.push(point);}},part,0,1);
 return rows;
}
function lane(m,shape){
 const id=shape-1,c=courseFor(id<8?2:5),home=c.start;
 const dir=id&4?-1:1,leg=id&3,path=c.legs[dir>0?leg:3-leg].slice();
 if(dir<0)path.reverse();
 let index=0;
 const arrow=print(parts.arrow);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz);
  const n=Math.ceil(dist/1.44),sin=dx/dist,cos=dz/dist;
  for(let k=0;k<n;k++,index++){
   const f=(k+.5)/n,x=(a.x+dx*f-home.x)/128,y=(a.y+(b.y-a.y)*f+.295-home.y)/128,z=(a.z+dz*f-home.z)/128;
   for(const [lx,ly,lz] of arrow)m.vertex(x,y,z,lx*cos+lz*sin,ly,lz*cos-lx*sin,1,1,1,index,0,3);
  }
 }
 const goal=c.stations[(4+dir*(leg+1))%4];
 const x=(goal.x-home.x)/128,z=(goal.z-home.z)/128,y=(goal.y-home.y+(goal.i?1.96:2.53))/128;
 for(const row of print(parts.billboard))m.vertex(x,y,z,row[0],row[1],0,1,1,1,row[9],row[10],4);
}
export function mesh(m,lod,t){
 const shape=t[prop].shape;
 if(shape){lane(m,shape);return;}
 draw(m,parts.kiosk,0);draw(m,parts.bulbs,1);draw(m,parts.glass,2);
 const spark=print(parts.spark),dust=[mint,cream,pink];
 for(let i=0;i<48;i++)for(const a of spark)m.vertex(0,0,0,a[0],a[1],a[2],...dust[i%3],i,0,5);
}
let box=null,owner=null,front=null,back=null,last='';
function erase(t){if(placement(t))destroy(t);return null;}
export function clearRain(){
 box=erase(box);front=erase(front);back=erase(back);owner=null;last='';
}
function route(t,c,shape){
 if(!shape)return t?erase(t):null;
 if(!placement(t)){
  const a=c.start;
  return spawn({at:[1,a.x,a.y,a.z],size:[128,128,128],[prop]:{shape}});
 }
 if(t[prop].shape!==shape)t[prop].shape=shape;
 return t;
}
export function showRain(nav,w,p,eye){
 const c=nav?.solo&&nav.rainCourse,a=c&&c.stations[0],at=eye||p;
 if(!a||!p?.hp||w.phase==='lost'||Math.hypot(at.x-a.x,at.y-a.y,at.z-a.z)>=56){
  if(owner)clearRain();return;
 }
 if(owner!==nav){clearRain();owner=nav;}
 if(!placement(box))box=spawn({at:[1,a.x,a.y+.103,a.z],rotation:[0,c.sign*Math.PI/2,0],size:[8,8,8],[prop]:{shape:0}});
 const q=rainQuote(w,p),r=w.rain,age=(w.frame-(nav.rainWonAt??-Infinity))*.05,won=age<3;
 const ready=q.action==='RUN',free=q.free||q.redeem,lit=ready||q.active||won||free;
 boothPaint(q,won,lit,ready,free);
 if(q.active)clockPaint(q.secondsLeft);
 const shape=q.active?1+(nav.map===5?8:0)+r.leg:0;
 front=route(front,c,shape&&r.direction>=0?shape:0);
 back=route(back,c,shape&&r.direction<=0?shape+4:0);
 const tone=free?sky:won||q.active?mint:ready?pink:amber;
 const mode=free?1:won?2:q.active?(q.secondsLeft<=4?3:4):ready?5:6;
 const key=won?w.frame+10:mode;
 if(last===key)return;
 last=key;light.set(tone);light[3]=+lit;light[4]=+ready;light[5]=won?age:4;
 light[6]=+(q.active&&q.secondsLeft<=4);
 if(typeof gpu!=='undefined')gpu.writeBuffer(light);
}
export const shader=`
var<storage,read> obRainState:array<vec4f>;
struct VertexOutput {at:vec3f,axis:vec3f,dye:vec3f,face:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let face=v.obRainFace;let state=obRainState[1];let t=camera.time;
 c.at=toWorld(v.at,k);c.face=face;c.dye=v.obRainDye;c.axis=vec3f(0.,1.,0.);
 if(face.z<2.5){
  c.axis=worldNormal(v.obRainAxis,k);
  if(face.z>.5&&face.z<1.5){
   let light=obRainState[0];c.dye*=light.rgb*select(.43,1.1+.26*sin(5.*t),light.w>.5);
  }
 }else if(face.z<3.5){
  let pulse=pow(.5+.5*cos(face.x*1.18-t*7.),3.);
  c.at+=v.obRainAxis*(.78+.29*pulse)+vec3f(0.,.085*pulse,0.);
  c.dye=mix(select(vec3f(.175,1.,.716),vec3f(1.,.235,.571),state.z>.5),vec3f(1.,.939,.784),pulse);
 }else if(face.z<4.5){
  c.at+=(camera.right*v.obRainAxis.x+camera.up*v.obRainAxis.y)*(1.27+.075*sin(t*6.));
 }else{
  let i=face.x;let win=state.y<2.7;
  if(!win&&(state.x<.5||i>=18.)){return c;}
  let side=select(-1.,1.,fract(i*.5)>.25);
  let f=select(fract(t*.76+i*.618),clamp((state.y-.021*i)/1.69,0.,1.),win);
  let wave=sin(f*3.14159265);let size=wave*select(.017,.037,win);
  let x=side*select(.57+.04*sin(i),.51+1.15*wave,win);
  let y=select(2.17-2.11*f*f,.15+3.29*f,win);
  let z=select(.08+.15*cos(i),.24+.2*cos(i*2.4),win);
  c.at=toWorld((vec3f(x,y,z)+v.obRainAxis*size*vec3f(1.,select(2.8,1.75,win),1.))*.125,k);
 }
 return c;
}
fn castShadow(c:VertexOutput)->bool{return c.face.z<2.5;}
fn fragment(c:VertexOutput)->vec4f{
 let f=c.face.z;let uv=vec2f(c.face.x,1.-c.face.y);
 let dx=dpdx(uv);let dy=dpdy(uv);
 var rgb=c.dye;
 if(f<.5){
  let eye=normalize(camera.at-c.at);let raw=normalize(c.axis);let n=select(-raw,raw,dot(raw,eye)>0.);
  let edge=pow(clamp(1.-abs(dot(n,eye)),0.,1.),3.);
  let env=mix(vec3f(.052,.047,.039),vec3f(.47,.6,.76),smoothstep(-.28,.54,reflect(-eye,n).y));
  rgb*=daylightIrradiance(n)*.57+.17+max(0.,dot(cityFxSun.xyz,n))*sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
  rgb+=env*(.017+.09*edge)+vec3f(.008,.005,.0065);
 }else if(f>1.5&&f<2.5){
  rgb=textureSampleGrad(obRainTicket,linearSampler,uv,dx,dy).rgb;
 }else if(f>3.5&&f<4.5){
  let ink=textureSampleGrad(obRainClock,linearSampler,uv,dx,dy);
  if(ink.a<.35){discard;}rgb=ink.rgb;
 }
 return vec4f(aerial(rgb,c.at),1.);
}
`;
