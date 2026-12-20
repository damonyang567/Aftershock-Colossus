import {state as s} from './state.js';
import {birds} from './shapes.js';
import {roosts,flightLine} from './games/flightline.js';
import {stroke} from './games/wingstroke.js';
import {wingsAway} from './audio.js';
import {send} from './send.js';
import {standby,aside} from './standby.js';
export const schema={count:"u32"};
export const pointerEvents="none";
export const local=true;
export const vertexCount=1488;
export const instances="colony_count";
const flock=standby(spawn({colony:{count:0},at:[aside,8,3,0],size:[33,12,24]}),t=>t.colony.count);
const bones=new Float32Array(128*roosts.length),joints=new Float32Array(0);
export const buffers={pigeonPlate:birds,pigeonFrames:joints};
const bird={};
let prior=-1,epoch=-1,alarm=-1,flight=-1,underfoot=0,clockOffset=0;
function fit(t,k,a,b){
 const lo=Math.floor(a)-1,hi=Math.ceil(b)+1;
 if(t.at[k]!==.5*(hi+lo))t.at[k]=.5*(hi+lo);
 if(t.size[k]!==hi-lo)t.size[k]=hi-lo;
}
export function step(t,dt){
 const tick=s.stats?.tick||0;
 const reset=epoch!==s.flashReset||tick<prior;
 epoch=s.flashReset;prior=tick;
 if(!s.ready||s.game!==2||s.loading||s.syncing||s.entering){
  t.colony.count=0;alarm=-1;flight=-1;underfoot=0;return;
 }
 const at=s.status?.flockAt??-1;
 // Freeze the local idle clock against the first shared alarm. Rewind
 // samples the same feeding patch and stance, even after a long pause.
 if(!s.playing&&at!==alarm&&at>=0)clockOffset=time.now-tick/60;
 if(reset||at!==alarm){
  flight=at<0?-1:Math.max(0,(tick-at)/60);
  if(at>=0&&flight<.16&&alarm!==at&&!s.playing)wingsAway(s,!underfoot,true);
  if(reset)underfoot=0;
  alarm=at;
 }
 // dt already follows the world time scale. Interpolate between the
 // worker's samples, but let the flock finish crossing when physics
 // sleeps. Waking a parked car must not bring departed birds back.
 if(at>=0){
  const elapsed=Math.max(0,(tick-at)/60);
  if(s.playing<0)flight=elapsed;
  else if(!s.moving&&!s.playing)flight+=dt;
  else if(elapsed>flight+.086)flight=elapsed;
  else flight=Math.max(flight,Math.min(elapsed+.02,flight+dt*(s.playing ? .58 : 1)));
 }
 // A close approach can also flush just the birds at one's feet.
 // This minor first-person response never changes the shared world.
 if(at<0&&!s.playing&&!s.fly&&s.viewerY<3.12&&
    (s.viewerX-12.86)**2+(s.viewerZ-4.71)**2<12.96&&!underfoot){
  underfoot=.0001;wingsAway(s,true,false);
 }
 if(underfoot>0&&underfoot<15)underfoot+=dt;
 if(flight>14.72){t.colony.count=0;return;}
 const clock=at>=0?clockOffset+at/60+flight:s.playing?clockOffset+tick/60:time.now;
 let i=0,x=Infinity,y=x,z=x,X=-x,Y=-x,Z=-x;
 for(const b of roosts){
  const age=b.high?flight:Math.max(flight,underfoot||-1);
  if(age>14.72)continue;
  const p=flightLine(bird,b,age,clock);
  if(p.fade<.004)continue;
  stroke(bones,i*128,p,b);
  x=Math.min(x,p.x);X=Math.max(X,p.x);
  y=Math.min(y,p.y);Y=Math.max(Y,p.y);
  z=Math.min(z,p.z);Z=Math.max(Z,p.z);i++;
 }
 if(t.colony.count!==i)t.colony.count=i;
 if(!i)return;
 send(joints,bones,0,i*128);
 fit(t,"x",x,X);fit(t,"y",y,Y);fit(t,"z",z,Z);
}
export const shader=`
var<storage,read> pigeonPlate:array<vec4f>;
var<storage,read> pigeonFrames:array<mat4x4f>;
struct VertexOutput{at:vec3f,n:vec3f,@interpolate(flat) pigment:vec3f,@interpolate(flat) finish:u32}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 let row=2u*(v.vertexIndex%1488u);
 let p=pigeonPlate[row];let a=pigeonPlate[row+1u];
 let m=pigeonFrames[i*8u+u32(p.w)];
 var o:VertexOutput;
 o.at=(m*vec4f(p.xyz,1.)).xyz;
 o.n=normalize((m*vec4f(a.xyz,0.)).xyz);
 let mat=u32(a.w);o.finish=mat;
 let palette=array<vec3f,11>(
 vec3f(.158,.179,.204),vec3f(.052,.061,.076),vec3f(.026,.028,.034),
 vec3f(.031,.071,.063),vec3f(.075,.043,.067),vec3f(.41,.401,.373),
 vec3f(.008,.007,.006),vec3f(.445,.119,.026),vec3f(.329,.074,.068),
 vec3f(.218,.236,.259),vec3f(.092,.102,.124));
 let pied=select(.0,m[1].w,mat==0u||mat==9u||mat==10u);
 o.pigment=mix(palette[mat],vec3f(.595,.576,.536),pied)*m[0].w;
 return o;
}
fn stirShade(c:VertexOutput)->bool{return true;}
fn plumageLight(c:VertexOutput)->vec4f{
 let v=normalize(camera.at-c.at);
 let facing=dot(v,c.n);let n=select(-c.n,c.n,facing>0.);
 let wrap=clamp((dot(cityFxSun.xyz,n)+.239)*.809,0.,1.);
 let light=sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
 let ambient=mix(vec3f(.354,.419,.523),vec3f(.071,.104,.185),nightfall())*(.76+.32*n.y);
 let rim=1.-abs(facing);
 let iridescent=select(vec3f(0.),vec3f(.054,.104,.075)*(rim*rim),c.finish==3u||c.finish==4u);
 let color=(c.pigment+iridescent)*(ambient+wrap*light*vec3f(1.59,1.421,1.229));
 return vec4f(aerial(color,c.at),1.);
}
fn inPool(c:VertexOutput)->vec4f{
 return plumageLight(c);
}
fn throughFold(c:VertexOutput)->vec4f{
 if(!beyondFold(c.at)){discard;}
 return plumageLight(c);
}
fn inWindow(c:VertexOutput)->vec4f{
 return plumageLight(c);
}
fn fragment(c:VertexOutput)->vec4f{return plumageLight(c);}
`;
