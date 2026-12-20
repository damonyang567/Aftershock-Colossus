// Last Ride Out 2, signal/lanterns.js, signalGlow.js and signalTrace.js.
// A single local batch holds the 84-segment rings and up to 152 glows.
// The borrowed paper lantern only has a draw while one is visible.
import {placement} from './placement.js';
import {finaleMarker} from '../finale.js';
import {paper,prepareLantern} from './lightLantern.js';
import {crest,sunrisePrint} from './lanternCrest.js';
export const local=true,schema='bool',pointerEvents='none';
export const detailRange=[1,1],vertexCount=6*(252+160);
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
const rows=new Float32Array((2+160*3+85)*4);
export const buffers={obDawnMarks:rows};
export const textures=crest?{obDawnCrest:{source:crest}}:{};
const crestSample=crest?'textureSample(obDawnCrest,linearSampler,c.uv)':'vec4f(0.)';
const gold=0xffc767,mint=0x7affda,ribbon=[0xff886c,0xfff2ca,mint];
const lin=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4);
let body,shades,sign,spots=0,models=0,session=-1,frame=-1,at=0,end=false,site=null,rev,pending=0;
const litAt=[null,null];
const ease=t=>1-(1-Math.min(1,Math.max(0,t)))**3;
function dye(a,i,c){
 a[i]=lin[c>>16];a[i+1]=lin[(c>>8)&255];a[i+2]=lin[c&255];
}
function spark(x,y,z,size,color,opacity=1,style=1){
 const j=8+12*spots++;
 rows[j]=x;rows[j+1]=y;rows[j+2]=z;rows[j+3]=size;
 dye(rows,j+4,color);rows[j+7]=opacity;rows[j+8]=style;
 return j;
}
function folded(x,y,z,scale,angle,c){
 const j=12*models++;
 paper[j]=x;paper[j+1]=y;paper[j+2]=z;paper[j+3]=scale;
 paper[j+4]=Math.cos(angle);paper[j+5]=Math.sin(angle);paper[j+6]=+end;
 dye(paper,j+8,c);
}
function hang(x,y,z,scale,angle,color,lit){
 folded(x,y,z,scale,angle,lit?color:0x705963);
 if(lit){
  const j=spark(x,y,z,2.5,color);
  rows[j+4]*=scale;rows[j+5]*=.72*scale;rows[j+6]*=.42*scale;
 }
}
function wick(x,y,z,t,lit,scale=1){
 y+=(1.46+.09*Math.sin(3*t))*scale;
 folded(x,y,z,scale,t*.52,lit?0xffffff:0x98716b);
 if(lit)spark(x,y,z,4.1*scale,gold,.72+.18*Math.sin(t*6));
}
function poolsAt(pools,t,reduced){
 pools.forEach(({site,count,lit},i)=>{
  const {x,z,radius}=site,y=site.y+3.25;
  if(lit)litAt[i]??=t;else litAt[i]=null;
  const rise=lit?(reduced?1:ease((t-litAt[i])/.82)):0,angle=1.35+.78;
  for(let j=0;j<3;j++){
   const side=j-1,dx=Math.sin(angle)*side,dz=Math.cos(angle)*side;
   const bob=.055*Math.sin(2*t+j);
   hang(x+dx,y+.24*side*side+bob+1.8*rise,z+dz,1,t*.45+j,lit?mint:0xffffff,lit||j<count);
  }
  if(!lit)for(let i=0;i<72;i++){
   const a=2*Math.PI*i/72;
   spark(x+radius*Math.cos(a),site.y+.06,z+radius*Math.sin(a),.42,gold,1,5);
  }
 });
}
function paint(){
 if(!placement(body))body=spawn({at:[1,0,0,0],'outbreak/visual/firstLight':true});
 rows[4]=spots;rows[7]=+end;
 if(models){
  if(!placement(shades))shades=spawn({at:[1,0,0,0],'outbreak/visual/lightLantern':true});
  prepareLantern();
  paper.fill(0,12*models);gpu.writeBuffer(paper);
 }else if(shades){
  if(placement(shades))destroy(shades);shades=null;
 }
 gpu.writeBuffer(rows,0,end?8+spots*12:rows.length);
}
export function clearFinale(){
 if(placement(body))destroy(body);
 if(placement(shades))destroy(shades);
 if(placement(sign))destroy(sign);
 body=shades=sign=site=null;session=frame=-1;end=false;litAt.fill(null);
}
function ground(nav,q){
 const fresh=!site||site.x!==q.x||site.y!==q.y||site.z!==q.z||site.radius!==q.radius;
 if(fresh||rev!==nav.grid?.revision){
  site=q;rev=nav.grid?.revision;if(fresh||!pending)pending=85;
 }
 // Refresh a broken surface in small steps. Gaps in the ground also
 // interrupt the line, so no ring appears to bridge a hole.
 for(let n=fresh?85:12;n>0&&pending;n--){
  const i=--pending,a=i*Math.PI/42,j=8+160*12+4*i,x=Math.cos(a),z=-Math.sin(a);
  const h=nav.floor(q.x+q.radius*x,q.y,q.z+q.radius*z);
  rows[j]=x;rows[j+2]=z;
  rows[j+1]=Number.isFinite(h)?h:q.y;
  rows[j+3]=+(Number.isFinite(h)&&Math.abs(h-q.y)<.43);
 }
}
// An unavailable or lost drawing surface must never hide a route.
function badge(index,x,y,z,size){
 if(sunrisePrint(index)){
  if(placement(sign))destroy(sign);
  sign=null;spark(x,y,z,size,0xffffff,1,3);
  return;
 }
 const text=['S','N','BASE','4'][index],at=placement(sign);
 if(!at){
  sign=spawn({at:[1,x,y,z],text,style:'pointer-events:none;text-align:center;font:900 16px/24px Arial,sans-serif;min-width:24px;padding:2px;color:#a6ffe3;background:#10212b;border:2px solid #ffd386;border-radius:50%;'});
 }else{
  at.x=x;at.y=y;at.z=z;
  if(sign.text!==text)sign.text=text;
 }
}
export function showFinale(w,nav,p,eye){
 const mark=finaleMarker(w,nav,p);
 if(!mark||typeof gpu==='undefined'||typeof spawn==='undefined'){
  if(body||shades||sign)clearFinale();
  return;
 }
 if(w.seed!==session||frame>w.frame||end)clearFinale();
 if(frame===w.frame&&placement(body)&&(!shades||placement(shades)))return;
 session=w.seed;frame=w.frame;
 const {point,index,progress,boost,pools}=mark,{x,y,z,radius}=point;
 const reduced=typeof me!=='undefined'&&me?.reduceMotion,t=reduced?0:w.time;
 spots=models=0;end=false;
 const median=index===3;
 if(median)wick(x,y,z,t,progress===1);
 const d=Math.hypot(x-p.x,z-p.z),size=Math.min(2.1,.4+d*.079);
 badge(index,x,y+2.33+size*.58+.07*Math.sin(3*t),z,size);
 rows[0]=x;rows[1]=y;rows[2]=z;rows[3]=radius;
 rows[5]=Math.round(84*(index===2?1:progress));
 rows[6]=boost?2:index===2||median&&progress===1?1:0;
 ground(nav,point);
 if(pools)poolsAt(pools,t,reduced);
 paint();
}
export function showSunrise(w){
 if(!w.victory||typeof gpu==='undefined'||typeof spawn==='undefined')return;
 const now=performance.now();
 if(!end||session!==w.seed||frame!==w.frame){
  clearFinale();at=now;session=w.seed;frame=w.frame;end=true;
 }else if(now-at>4600&&placement(body))return;
 const t=typeof me!=='undefined'&&me?.reduceMotion?3:(now-at)*.001;
 models=spots=0;
 if(w.victory===2||w.victory===3){
  const rise=ease((t-.55)/1.86);
  wick(0,-1.56+rise*4.78,0,t,true,1.42);
  if(w.victory===3)for(let i=0;i<14;i++){
   const k=i>>1,sign=i%2?1:-1,a=(k+.5)*Math.PI/14;
   const up=ease((t-.35-k*.18)/1.34);
   const x=sign*(4.28*Math.cos(a)+1.2*(1-up));
   const y=2.3+up*(2.28+4.14*Math.sin(a))+.065*Math.sin(t*2+k);
   hang(x,y,.48,1.02*up,t*.56+i,ribbon[i%3],true);
  }
 }
 // The source sunset faces its scripted camera at 116. Use the same
 // coordinates relative to the survivor's last view on either map.
 for(let i=0;i<116;i++){
  const ray=i>=46,k=i-46;
  const a=ray?Math.PI*Math.floor(k/5)/13:Math.PI*i/45;
  const r=ray?2.46+.295*(k%5):1.83,x=Math.cos(a)*r,y=Math.sin(a)*r;
  const wait=ray?.58+(k%5)*.11:i*.008;
  const rise=ease((t-wait)/1.8);
  spark(x-(1-rise)*Math.cos(i*4)*3,.5+rise*(4.1+y)+.07*Math.sin(t*1.9+i*.22),-(1-rise)*Math.sin(i*4),1.36,ray?0xffefbb:0xffb549);
 }
 paint();
}
export const shader=`
var<storage,read> obDawnMarks:array<vec4f>;
struct VertexOutput { at:vec3f, uv:vec2f, dye:vec4f, mode:f32 }
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let idx=v.vertexIndex/6u;let corner=v.vertexIndex%6u;
 let a=obDawnMarks[0];let b=obDawnMarks[1];let finish=b.w>.5;
 c.at=camera.at-camera.forward;
 if(idx<252u){
  let layer=idx/84u;let part=idx%84u;
  if(finish||(layer==2u&&f32(part)>=b.y)){return c;}
  let p=obDawnMarks[482u+part];let q=obDawnMarks[483u+part];
  if(p.w<.5||q.w<.5){return c;}
  let inner=array<f32,3>(.915,.932,.81)[layer];
  let outer=array<f32,3>(1.012,1.,.902)[layer];
  let height=array<f32,3>(.122,.135,.142)[layer];
  let ring=select(p,q,corner==2u||corner>=4u);
  let r=a.w*select(inner,outer,corner==1u||corner==3u||corner==4u);
  c.at=vec3f(a.x+r*ring.x,ring.y+height,a.z+r*ring.z);
  c.dye=vec4f(.01161,.02122,.02519,1.);
  let mint=vec3f(.194618,1.,.701102);
  if(layer==1u){c.dye=vec4f(select(vec3f(1.,.571125,.135633),mint,b.z>.5),1.);}
  if(layer==2u){c.dye=vec4f(select(mint,vec3f(1.,.904661,.450786),b.z>1.5),1.);}
  return c;
 }
 if(f32(idx-252u)>=b.x){return c;}
 let j=2u+3u*(idx-252u);let h=obDawnMarks[j];let d=obDawnMarks[j+2u];
 c.dye=obDawnMarks[j+1u];c.mode=d.x;
 let f=array<vec2f,6>(vec2f(-.5,.5),vec2f(-.5,-.5),vec2f(.5,.5),vec2f(-.5,-.5),vec2f(.5,-.5),vec2f(.5,.5))[corner];
 let size=h.w*select(.72,1.,d.x==3.);
 let xy=f*size;
 if(finish){
  let p=h.xyz+vec3f(xy,0.);
  c.at=camera.at+.76*camera.forward+.065*(camera.right*p.x+camera.up*(p.y-2.84)-camera.forward*p.z);
 }else{c.at=h.xyz+xy.x*camera.right+xy.y*camera.up;}
 c.uv=vec2f(.5+f.x,.5-f.y);
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
// Same radial stops as the donor relayFalloff, without requiring
// another component's texture or a canvas for the glows.
fn obDawnAura(uv:vec2f)->f32{
 let r=length(uv*2.-1.);
 if(r<.04){return mix(1.,.86,r/.04);}
 if(r<.12){return mix(.86,.44,(r-.04)/.08);}
 if(r<.28){return mix(.44,.18,(r-.12)/.16);}
 if(r<.56){return mix(.18,.05,(r-.28)/.28);}
 return .05*max(0.,(1.-r)/.44);
}
fn fragment(c:VertexOutput)->vec4f{
 let halo=obDawnAura(c.uv);
 let icon=${crestSample};
 if(c.mode<.5){return c.dye;}
 if(c.mode==3.){return vec4f(icon.rgb*icon.a,icon.a);}
 let a=c.dye.a*halo;
 if(c.mode==5.&&a<.09){discard;}
 return vec4f(c.dye.rgb*a,select(0.,a,c.mode==5.));
}
`;
