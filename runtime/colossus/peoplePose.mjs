// The local street wardrobe is also used on the native trains/cars.
// Each pedestrian gets a private colour and a stable look independent of LOD.
import {pose,stride} from '../../aftershock-src/games/gait.js';
import {PERSON as P,PERSON_ROW,DO} from './peopleState.mjs';
export {stride};
const {sin,cos,min,max,atan2}=Math;
const coats=[
  0xe17c34,0x457385,0xc34838,0xe1c085,0x398978,0x385281,0x95344d,0xcba45c,
  0x48616c,0x755684,0x89a68c,0xdedacf,0xaa652a,0x295e69,0x843b34,0xeeb449,
  0xb9776c,0x41495b,0x5794ad,0x39504c,0x607194,0x6a4335,0x347686,0xe5a54c
].map(col=>[16,8,0].map(n=>(((col>>n)&255)/255)**2.16));
const arc=x=>atan2(sin(x),cos(x));
export function samplePerson(p,d,i,blend,clock,reset){
  const state=d[i+10],id=i/PERSON_ROW;
  if(reset||p.x==null||clock-p.last>14||state===P.AIR&&p.state!==P.AIR||
     Math.abs(p.x-d[i])+Math.abs(p.z-d[i+2])>6)blend=1;
  const a=1-blend;
  p.x=d[i]+a*((p.x??0)-d[i]);p.y=d[i+1]+a*((p.y??0)-d[i+1]);
  p.z=d[i+2]+a*((p.z??0)-d[i+2]);
  p.yaw=d[i+3]+a*arc((p.yaw??0)-d[i+3]);
  p.speed=d[i+4]+a*((p.speed??0)-d[i+4]);
  const cycle=d[i+5]-(p.cycle??d[i+5]);
  p.cycle=d[i+5]-a*(cycle-Math.round(cycle));
  p.scale=d[i+8];p.i=d[i+9];p.pace=1.35;p.state=state;p.last=clock;
  p.run=d[i+6];p.startle=d[i+7];
  p.roll=d[i+11]+a*((p.roll??0)-d[i+11]);p.face=d[i+12];p.bank=d[i+13];
  if(state<=P.FLEE&&p.bank<=-1){
    const progress=-1-p.bank;
    p.hopT=progress+a*((p.hopT??progress)-progress);
    p.bank=p.speed=p.run=0;
  }else p.hopT=0;
  p.age=d[i+14];p.phase=d[i+15];p.id=id;
  p.idle=state===P.WAIT?p.face:DO.IDLE;
  if(state===P.WAIT)p.face=0;
  if(state===P.AIR){
    p.speed=1.38;p.cycle=p.phase+p.age*1.37;p.run=.74;
    p.startle=.8+.19*sin(p.age*8.6);
  }else if(state>=P.DOWN){
    p.yaw=p.face+Math.PI;
    p.startle=state===P.RECOVER?p.startle:.115;
  }
  return p;
}
// Rotate the entire articulated frame about the hips, preserving the elbow,
// ankle and accessory sockets. Align landing with the lowest joint.
function tilt(m,i,p){
  const s=sin(p.face),c=cos(p.face),a=cos(p.roll),b=sin(p.roll);
  const co=cos(p.bank),si=sin(p.bank),px=m[i+12],py=m[i+13],pz=m[i+14];
  let low=Infinity;
  for(let n=0;n<16;n++){
    const j=i+n*16;
    for(let t=j;t<j+16;t+=4){
      const point=t===j+12;
      const x=m[t]-(point?px:0),y=m[t+1]-(point?py:0),z=m[t+2]-(point?pz:0);
      const across=x*c-z*s,along=x*s+z*c;
      const rr=across*co-y*si,up=across*si+y*co,ff=along*a+up*b;
      m[t]=rr*c+ff*s+(point?px:0);
      m[t+1]=up*a-along*b+(point?py:0);
      m[t+2]=-rr*s+ff*c+(point?pz:0);
    }
    if(n<12)low=min(low,m[j+13]-(n<2?.148:.089)*p.scale);
  }
  const adjust=p.y+.016-low;
  for(let t=i+13;t<i+256;t+=16)m[t]+=adjust;
}
// Rotate the basis in a joint's local frame. Move the child's origin
// with the elbow so the gesture cannot stretch the upper arm.
function turn(m,k,a,b,angle){
  const c=cos(angle),s=sin(angle);
  for(let axis=0;axis<3;axis++){
    const at=k+axis+a,bt=k+axis+b,l=m[at],r=m[bt];
    m[at]=c*l+s*r;m[bt]=c*r-s*l;
  }
}
function gestures(m,i,p){
  const t=p.age,alert=p.state===P.ALERT;
  const f=min(1,t*(alert?11:4.34)),k=f*f*(3-2*f);
  const sway=sin(t*3.78+p.phase*13),word=sin(t*5.17+p.phase*9.2);
  const watch=p.idle===DO.LOOK,chat=p.idle===DO.CHAT,shop=p.idle===DO.SHOP;
  const nod=k*(alert?-.44:watch?-.055:chat?.096*word:shop?.214+.045*sway:-.024);
  const glance=k*(watch?.498*sin(t*5.4+.71):p.idle===DO.BUS?.673*sin(t*1.703):.044*sway);
  // The hat, hair and glasses share the head frame.
  for(const id of [1,12,14,15]){
    const a=i+id*16;
    if(m[a+15]===0)continue;
    turn(m,a,8,0,glance);turn(m,a,4,8,nod);
  }
  if(!chat&&!shop&&!alert)return;
  const side=p.id&1,upper=i+(8+2*side)*16,fore=upper+16;
  const phrase=chat?.48+.4*sin(3.7*t+p.phase*8):1;
  const reach=k*(alert?.31:chat?.47*phrase:.408+.079*sway);
  const curl=k*(alert?.22:chat?.29+.597*phrase:.54+.063*word);
  turn(m,upper,4,8,-reach);
  for(let j=0;j<3;j++)m[fore+12+j]=m[upper+12+j]-.307*m[upper+4+j];
  turn(m,fore,4,8,-reach-curl);
}
// Fold each leg about its actual hip and knee sockets. Keep the shoes
// level through take-off and absorb the landing through both knees.
function stepPose(m,i,p){
  const t=p.hopT,h=sin(Math.PI*min(1,max(0,(t-.17)/.64)));
  const bend=.44*max(0,1-Math.abs(t-.105)/.087)**2+
             .53*max(0,1-Math.abs(t-.86)/.139)**2;
  let low=Infinity;
  for(let s=0;s<2;s++){
    const k=i+(2+3*s)*16,a=i+(8+2*s)*16,side=s?1:-1;
    const lead=s===(p.id&1);
    turn(m,k,4,8,-bend-(lead?.79:.39)*h);
    turn(m,k+16,4,8,bend+(lead?.49:.87)*h);
    turn(m,k+32,4,8,(lead?.15:.39)*h);
    for(let j=0;j<3;j++){
      m[k+28+j]=m[k+12+j]-.438*m[k+4+j];
      m[k+44+j]=m[k+28+j]-.438*m[k+20+j];
    }
    low=min(low,m[k+45]-.078*p.scale);
    turn(m,a,4,0,-side*(.58*h+.52*bend));
    turn(m,a,4,8,-.85*bend+(lead?.28:-.23)*h);
    turn(m,a+16,4,0,-side*.51*h);
    turn(m,a+16,4,8,-.69*bend);
    for(let j=0;j<3;j++)m[a+28+j]=m[a+12+j]-.307*m[a+4+j];
  }
  const offset=(p.y-low)*(1-h);
  for(let j=i+13;j<i+256;j+=16)m[j]+=offset;
}
export function packPose(m,i,p,now){
  pose(m,i,p,p,p.state===P.SHELTER?0:now+p.phase*2.2);
  if(p.hopT>0)stepPose(m,i,p);
  if(p.idle||p.state===P.ALERT)gestures(m,i,p);
  if(p.roll>.001)tilt(m,i,p);
  const col=coats[(p.id*7+Math.floor(p.phase*5))%coats.length];
  for(let j=0;j<3;j++){
    m[i+256+j]=col[j];
    m[i+296+j]=col[j]*.52;
    m[i+300+j]=col[j]*.36;
    m[i+284+j]=min(1,col[j]*1.26+.011);
  }
  // Slot 15 isn't a fabric. Reserve it for animation and contact lighting.
  m[i+316]=p.y;m[i+317]=p.state;m[i+318]=p.roll;m[i+319]=p.scale;
}
