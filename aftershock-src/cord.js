import {showBars,sight as barView,wireBatch} from './solid/exposed.js';
import {poses} from './stage.js';
import {lay,strand} from './solid/strand.js';
import {state as s} from './state.js';
import {standby,aside} from './standby.js';
import {pin as project} from './first/hud.js';
import {keyLabel} from './games/bindings.js';
import {onFoot,simpleHud} from './games/loadout.js';
import {pad,touchLayout} from './games/pad.js';
import {dress,write} from './games/kept.js';
// One opaque draw for the whole rig. Both rings of a piece describe a
// section of round stock. The cable and the machined collars share it.
export const schema={count:"u32"};
export const local=true;
export const pointerEvents="none";
export const instances="cord_count";
export const vertexCount=48;
const reel=standby(spawn({cord:{count:0},at:[aside,0,26,0],size:[1100,660,1100]}),t=>t.cord.count);
const steelView=new Float64Array(12);
const limit=5120,stock=new Float32Array(limit*20);
const rods=wireBatch(stock);
export const buffers={cityFxWire:stock};
const path=new Float64Array(49*7),live=new Map(),none=[];
let count=0,frame=0,reset=-1,world=-1;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function ease(x){return x<=0?0:x>=1?1:x*x*(3-2*x);}
// Keep the jaws distinct from the pixel-width cable at range. Enlarge
// the fitting about the actual bite point, never toward the camera.
function headScale(d){
 const px=2*d*Math.tan(.5*(s.streetLens?.camera||1.15))/Math.max(480,canvas.height);
 return 1+2.65*ease((px-.018)/.12);
}
// Transport a rim direction with the line. Rebuilding it from world up
// each frame makes all three teeth flip when a cast passes overhead.
function guide(t,u,v,w,up=false){
 const crown=up&&Math.abs(v)<.93;
 let i=t.i??(crown?0:1),j=t.j??(crown?1:0),k=t.k??0;
 const dot=i*u+j*v+k*w;
 i-=dot*u;j-=dot*v;k-=dot*w;
 let m=Math.sqrt(i*i+j*j+k*k);
 if(m<.001){
  if(Math.abs(v)<.8){i=-w;j=0;k=u;}else{i=v;j=-u;k=0;}
  m=Math.sqrt(i*i+j*j+k*k);
 }
 t.i=i/m;t.j=j/m;t.k=k/m;
}
function piece(x,y,z,r,X,Y,Z,R,u,v,w,a,U,V,W,b,i,j,k,finish){
 if(count>=limit)return;
 const n=count++*20;
 stock[n]=x;stock[n+1]=y;stock[n+2]=z;stock[n+3]=r;
 stock[n+4]=X;stock[n+5]=Y;stock[n+6]=Z;stock[n+7]=R;
 stock[n+8]=u;stock[n+9]=v;stock[n+10]=w;stock[n+11]=a;
 stock[n+12]=U;stock[n+13]=V;stock[n+14]=W;stock[n+15]=b;
 stock[n+16]=i;stock[n+17]=j;stock[n+18]=k;stock[n+19]=finish;
}
// The lower face bites through the hit plane. Three independently
// splayed jaws close around the pin. The line exits the swaged ferrule.
const die=[
 [-.046,.019,4],[.011,.072,3],[.019,.079,4],[.034,.079,5],[.039,.072,6],
 [.068,.069,7],[.08,.069,3],[.086,.061,5],[.107,.049,8,9],[.121,.05,4,9],
 [.13,.045,3],[.148,.037,4],[.161,.01,5],[.162,0]
];
function head(x,y,z,u,v,w,grip=null,size=1,rim=null){
 if(rim)guide(rim,u,v,w,true);
 const l=Math.sqrt(u*u+w*w);
 const i=rim?rim.i:l>.0001?-w/l:1,j=rim?rim.j:0,k=rim?rim.k:l>.0001?u/l:0;
 for(let n=0;n<die.length-1;n++){
  const a=die[n][0]*size,b=die[n+1][0]*size;
  // Continue the illuminated collar over the rear bevel. It stays
  // visible when looking straight down the cable at a distant wall.
  const finish=grip!==null?die[n][3]??die[n][2]:die[n][2];
  piece(x+a*u,y+a*v,z+a*w,die[n][1]*size,x+b*u,y+b*v,z+b*w,die[n+1][1]*size,
   u,v,w,a,u,v,w,b,i,j,k,finish);
 }
 const spread=grip??1,radius=(.055+.04*spread)*size;
 for(let n=0;n<3;n++){
  const p=n===0?1:-.5,q=n===0?0:n===1?.8660254:-.8660254;
  const a=i*p+(v*k-w*j)*q,b=j*p+(w*i-u*k)*q,c=k*p+(u*j-v*i)*q;
  const X=x+u*.048*size+a*radius,Y=y+v*.048*size+b*radius,Z=z+w*.048*size+c*radius;
  const h=v*c-w*b,g=w*a-u*c,m=u*b-v*a;
  const arm=.051*size,inset=radius-.04*size;
  const dx=arm*u-inset*a,dy=arm*v-inset*b,dz=arm*w-inset*c;
  piece(X,Y,Z,.019*size,X+dx,Y+dy,Z+dz,.026*size,dx,dy,dz,0,dx,dy,dz,.075*size,h,g,m,3);
  const tip=.074*size,flare=.013*spread*size;
  const ex=tip*u-flare*a,ey=tip*v-flare*b,ez=tip*w-flare*c;
  piece(X-ex,Y-ey,Z-ez,.007*size,X,Y,Z,.021*size,ex,ey,ez,0,ex,ey,ez,.075*size,h,g,m,4);
  const half=.022*size;
  piece(X-h*half,Y-g*half,Z-m*half,.012*size,X+h*half,Y+g*half,Z+m*half,.012*size,
   h,g,m,0,h,g,m,2*half,u,v,w,6);
  for(let side=-1;side<=1;side+=2){
   const f=half*side,d=.025*side*size;
   piece(X+f*h,Y+f*g,Z+f*m,.012*size,X+d*h,Y+d*g,Z+d*m,0,
    h*side,g*side,m*side,0,h*side,g*side,m*side,.003*size,u,v,w,4);
  }
 }
}
function pin(t,x,y,z,u,v,w,F,G,H,cap=true,grip=null,size=1){
 let m=Math.sqrt(u*u+v*v+w*w);
 if(!(m>.001)){u=F;v=G;w=H;m=Math.sqrt(u*u+v*v+w*w);}
 if(!(m>.001)){u=0;v=1;w=0;m=1;}
 u/=m;v/=m;w/=m;
 if(grip!==null){t.nx=u;t.ny=v;t.nz=w;}
 if(cap)head(x,y,z,u,v,w,grip,size,grip===null?null:t);
 t.x=x+.149*size*u;t.y=y+.149*size*v;t.z=z+.149*size*w;
}
// Hot chips fan out of the struck face. Taper each short ballistic
// streak in the existing wire buffer, with no emitters or extra draw.
function sparks(p,line,age,scale){
 if(age<0||age>=.19||me?.reduceFlashing)return;
 const {bnx:u,bny:v,bnz:w}=p,{i,j,k}=line.b;
 const size=clamp(line.range*.052,.37,4.8);
 for(let n=0;n<11;n++){
  const life=age/(.098+.009*(n*7%11));
  if(life>=1)continue;
  const phi=n*2.4+line.phase,a=Math.cos(phi),b=Math.sin(phi);
  const U=a*i+b*(v*k-w*j),V=a*j+b*(w*i-u*k),W=a*k+b*(u*j-v*i);
  const start=.085*scale,x=p.bx+start*U,y=p.by+start*V,z=p.bz+start*W;
  const rate=size*(2.6+n%4),out=size*(.82+n%3*.53);
  const dx=rate*U+out*u,dy=rate*V+out*v,dz=rate*W+out*w;
  const t=age+.012,h=t*(.23+.68*life),r=size*(.029-.025*life);
  piece(x+dx*h,y+dy*h-6*h*h,z+dz*h,r*.14,x+dx*t,y+dy*t-6*t*t,z+dz*t,r,
   dx,dy-12*h,dz,0,dx,dy-12*t,dz,1,i,j,k,10+life*.99);
 }
}
// The collar pivots with the local tangent while the anchor stays
// fixed against the struck surface. Crimp the last few centimetres.
function ferrule(i,step,r,k,l,rim=null,size=1){
 const x=path[i],y=path[i+1],z=path[i+2];
 let u=path[i+step]-x,v=path[i+1+step]-y,w=path[i+2+step]-z;
 const m=Math.sqrt(u*u+v*v+w*w);
 if(m<.01)return;
 u/=m;v/=m;w/=m;
 const a=Math.min(.084*size,m*.62),b=Math.min(.105*size,m*.79),R=(r+.008)*size;
 const I=rim?rim.i:-k,J=rim?rim.j:0,K=rim?rim.k:l;
 piece(x,y,z,R+.003*size,x+a*u,y+a*v,z+a*w,R,u,v,w,0,u,v,w,a,I,J,K,4);
 piece(x+a*u,y+a*v,z+a*w,R,x+b*u,y+b*v,z+b*w,r,
  u,v,w,a,u,v,w,b,I,J,K,6);
}
// Solve sinh(q)/q = sqrt(L²-rise²)/run for the suspended cable.
// Sampling by arc length, rather than horizontal distance, keeps the
// strands and the painted metre marks fixed to the moving steel.
const curve={};
function span(a,b,mode,load,slack,age,shock,release=0,far=false,split=.5){
 const sea=mode===0||mode===-1?s.game===5||Math.min(a.z,b.z)< -55:s.waterfront;
 const hook=mode===2;
 if(!lay(curve,a.x,a.y,a.z,b.x,b.y,b.z,hook?0:slack,load,sea?-1.18:.038))return;
 const {dx,dy,dz,chord,length,l,k,floor}=curve;
 // A grapple only has a small bow. Resolve gravity in the plane normal
 // to the chord so the bow vanishes continuously on a vertical cast.
 if(hook)guide(a,dx/chord,dy/chord,dz/chord);
 const I=hook?a.i:-k,J=hook?a.j:0,K=hook?a.k:l;
 const sag=hook?Math.min(.096*chord,slack+curve.droop):0;
 const tilt=dy/(chord*chord);
 const take=release>0?(hook?1-ease(release):(far?1-split:split)*(1-release)*(1-release)):1;
 if(take<=.0001)return;
 const steps=Math.min(48,Math.max(8,Math.ceil((14+length*.76)*take)));
 const radius=mode===-2?.049:mode<0?.0265:mode===1?.0058:hook?.0095:.0175;
 const wave=hook?shock*Math.min(.16,.012*chord)*ease(age/.022)*Math.exp(-8*age):
  shock*Math.min(.25,.024*chord)*Math.exp(-5.35*age);
 const travel=hook?age/(.085+.001*length):age*(27+63*load)/Math.max(5,length);
 const whip=release?Math.min(1.21,length*.064)*Math.sin(Math.PI*release)*
  (hook?(me?.reduceMotion?0:take*.51):1):0;
 for(let i=0;i<=steps;i++){
  const p=i/steps,t=far?1-(1-p)*take:p*take;
  const d=t*length;
  const n=i*7;
  const edge=4*t*(1-t);
  if(hook){
   const bend=edge*sag;
   path[n]=a.x+dx*(t+tilt*bend);
   path[n+1]=a.y+dy*(t+tilt*bend)-bend;
   path[n+2]=a.z+dz*(t+tilt*bend);
  }else strand(curve,t,path,n);
  let x=path[n],y=path[n+1],z=path[n+2];
  const u=(hook?1-t:t)-travel;
  const pulse=wave>.0001&&Math.abs(u)<1?wave*edge*(hook?.48*Math.sin(u*9):Math.sin(u*23))*Math.exp(-13*u*u):0;
  const free=far?1-p:p;
  const flick=whip*free*free;
  const lift=release*13+free*6.8;
  const side=pulse+flick*Math.cos(lift)*(far?-1:1);
  x+=I*side;z+=K*side;
  y+=J*side+.52*pulse+flick*(.36+.83*Math.sin(lift));
  path[n]=x;path[n+1]=Math.max(floor,y);path[n+2]=z;
  path[n+3]=(hook?take*length:length)-d;
 }
 // A shared tangent at every joint closes the bend, even when the
 // steel is viewed from the side or reflected in a shop window.
 for(let i=0;i<=steps;i++){
  const n=i*7,f=i===0?n:n-7,g=i===steps?n:n+7;
  let x=path[g]-path[f],y=path[g+1]-path[f+1],z=path[g+2]-path[f+2];
  let m=Math.sqrt(x*x+y*y+z*z);
  if(m<1e-7){x=dx;y=dy;z=dz;m=chord;}
  path[n+4]=x/m;path[n+5]=y/m;path[n+6]=z/m;
  if(i)piece(path[n-7],path[n-6],path[n-5],radius,path[n],path[n+1],path[n+2],radius,
   path[n-3],path[n-2],path[n-1],path[n-4],path[n+4],path[n+5],path[n+6],path[n+3],I,J,K,mode+load*.49);
 }
 if(release&&hook&&chord*take>.27){
  // Reel the folded head right back into the harness. The tangent is
  // shared with the last ring, even while its free end is curling.
  const n=steps*7,u=path[n+4],v=path[n+5],w=path[n+6];
  const size=b.scale>1?headScale(chord*take):1,stem=.149*size;
  const turn=b.nx==null?1:ease(release*4.5);
  let x=(1-turn)*(b.nx||0)-turn*u,y=(1-turn)*(b.ny||0)-turn*v,z=(1-turn)*(b.nz||0)-turn*w;
  const m=Math.hypot(x,y,z);
  if(m>.001){x/=m;y/=m;z/=m;}else{x=-u;y=-v;z=-w;}
  head(path[n]-stem*x,path[n+1]-stem*y,path[n+2]-stem*z,x,y,z,1-turn,size,b);
 }else if(!release){
  if(mode<=0)ferrule(0,7,radius,k,l);
  if(mode<0)swivel(steps*7,k,l);
  ferrule(steps*7,-7,radius,k,l,hook?a:null,b.scale||1);
 }
}
// Weighted swivel above the lower hook. The two steel keepers and
// the painted anti-spin body follow the final tangent on a slack line.
const socket=[[.072,.044,4],[.143,.085,3],[.159,.091,4],[.221,.106,6],
 [.264,.101,7],[.327,.093,6],[.355,.078,4],[.386,.051,3],[.401,.036,4]];
function swivel(i,k,l){
 const x=path[i],y=path[i+1],z=path[i+2],u=-path[i+4],v=-path[i+5],w=-path[i+6];
 for(let j=1;j<socket.length;j++){
  const lo=socket[j-1],hi=socket[j],p=lo[0],q=hi[0];
  piece(x+p*u,y+p*v,z+p*w,lo[1],x+q*u,y+q*v,z+q*w,hi[1],
   u,v,w,p,u,v,w,q,-k,0,l,hi[2]);
 }
}
const A={},B={},seen=new Set();
function hand(t,harness=false){
 const lens=s.streetLens,port=harness?null:s.winchMuzzle;
 if(port&&!port[3])return false;
 const r=lens?.rotation,at=lens?.at;
 const yaw=r?.y??s.mirrorYaw,tilt=r?.x??s.mirrorTilt,roll=r?.z||0;
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sx=Math.sin(tilt),cx=Math.cos(tilt);
 const x=harness?-.212:port?.[0]??.125,y=harness?-.236:port?.[1]??-.111,z=harness?.185:port?.[2]??.46;
 const right=x*Math.cos(roll)-y*Math.sin(roll),up=x*Math.sin(roll)+y*Math.cos(roll);
 const ahead=sx*up-cx*z;
 t.x=(at?.x??s.viewerX)+cy*right+sy*ahead;
 t.y=(at?.y??s.viewerY)+cx*up+sx*z;
 t.z=(at?.z??s.viewerZ)-sy*right+cy*ahead;
 return Number.isFinite(t.x+t.y+t.z);
}
function cable(p,hook,dt){
 if(!Number.isFinite(p.ax+p.ay+p.az+p.bx+p.by+p.bz))return;
 const id=hook?(p.id??-1):p.id;
 const tension=clamp(p.tension||0,0,1);
 let r=live.get(id);
 if(!r||hook&&(r.release>0||id===-1&&r.cast!==p)){
  r={a:{},b:{},age:0,life:0,shock:.82,tension,reel:p.reel,cast:id===-1?p:null};
  live.set(id,r);
 }
 if(!hook&&(Math.abs(tension-r.tension)>.16||p.reel!==r.reel)){
  r.age=0;r.shock=Math.max(.37,Math.abs(tension-r.tension));
 }
 r.frame=frame;r.release=0;r.tension=tension;r.reel=p.reel;
 const x=p.bx-p.ax,y=p.by-p.ay,z=p.bz-p.az;
 if(hook){
  // Physics pulls from the eye. Feed that cable from the left harness
  // below the lens, otherwise its near ring would cover the crosshair.
  const lens=s.streetLens?.at;
  const d=(p.ax-(lens?.x??s.viewerX))**2+(p.ay-(lens?.y??s.viewerY))**2+(p.az-(lens?.z??s.viewerZ))**2;
  r.harness=id===-1&&d<.49&&hand(r.a,true);
  if(!r.harness){r.a.x=p.ax;r.a.y=p.ay;r.a.z=p.az;}
 }else pin(r.a,p.ax,p.ay,p.az,p.anx,p.any,p.anz,x,y,z);
 if(hook&&(p.flight||id!==-1)){
  // Sight, physics and replication always keep the actual hit. Only
  // the visible dart pays out from the shoulder to that point.
  r.life+=dt;
  const X=p.bx-r.a.x,Y=p.by-r.a.y,Z=p.bz-r.a.z,d=Math.max(.001,Math.hypot(X,Y,Z));
  if(!r.range){r.range=d;r.phase=p.bx*2.73+p.by*1.17+p.bz*.91;}
  const flight=p.flight||Math.min(.092,.028+.00088*r.range);
  const hit=(p.age??r.life)-flight;
  const still=me?.reduceMotion,travel=still?1:clamp(1+hit/flight,0,1);
  // Turn the dart out of the true shoulder-to-anchor line into the
  // face normal before contact, then let the jaws seat with one rebound.
  const open=ease((travel-.58)/.42),turn=p.bnx==null?0:open,back=(turn-1)/d;
  const u=back*X+turn*(p.bnx||0),v=back*Y+turn*(p.bny||0),w=back*Z+turn*(p.bnz||0);
  const age=Math.max(0,hit),size=id===-1?headScale(d*travel):1;
  const grip=still||age>.22?1:.24*open+.76*(1-Math.exp(-age*46)*Math.cos(59*age));
  r.b.scale=size;
  pin(r.b,r.a.x+X*travel,r.a.y+Y*travel,r.a.z+Z*travel,u,v,w,-X,-Y,-Z,true,grip,size);
  if(id===-1&&p.bnx!=null)sparks(p,r,hit,size);
  // For a shallow arc, extra length ≈ 8*sag²/(3*chord). Separate
  // actual slack from payout so a fast recast only snaps tight once.
  const loose=Math.sqrt(.375*d*Math.min(.36,Math.max(0,p.slack||0)));
  const bow=still?0:Math.min(1.46,.026*d)*travel*(1+39*age)*Math.exp(-39*age);
  r.slack=bow+Math.min(1.6,loose)*(1-.84*tension)*travel;
  r.shock=hit<0||still?0:.85;
  r.age=age;
 }else{
  pin(r.b,p.bx,p.by,p.bz,p.bnx,p.bny,p.bnz,-x,-y,-z);
  r.slack=p.slack||0;r.age+=dt;
 }
 r.hoist=!!p.hook&&!hook;
 span(r.a,r.b,hook?2:r.hoist?-1:0,tension,r.slack,r.age,r.shock);
}
// The two arcs leave the weapon pip and spread ticks clear. Offset
// locks and a live head use the same rolled lens as the tutorial marks.
const off='display:none;pointer-events:none;',abs='position:absolute;pointer-events:none;';
const bracket=spawn({style:off}),range=spawn({style:off,text:' '});
const sight=spawn({style:off,children:[bracket,range]}),anchor=[0,0,0];
function indicator(){
 const line=s.hookLine,lock=s.hookSight,miss=s.hookState==='miss';
 if(!(line||lock||miss)||s.hitch||s.fly||s.scan||s.hidden||s.syncing||s.playing||!s.ready||s.loading||
    s.help||s.armory||s.openShop||s.bindingOpen||s.padPanel||s.odMenu||s.lobby||s.scout||
    s.entering||s.respawn||s.pendingReset||!onFoot(s)){
  dress(sight,off);return;
 }
 const phone=!pad.active&&touchLayout();
 if(phone&&!line&&!miss&&simpleHud(s)&&!s.moreTouch){dress(sight,off);return;}
 if(line){anchor[0]=line.bx;anchor[1]=line.by;anchor[2]=line.bz;}
 const point=line?anchor:lock?.point;
 const pos=point&&s.streetLens?project(s.streetLens,point,canvas.width,canvas.height,26,26,52,58):null;
 const latched=line&&line.age>=line.flight;
 const color=miss?'#ff9167':latched?'#ffc35c':'#82ffda';
 const radius=latched?Math.min(36,Math.max(12,Math.round(.07*canvas.height/Math.max(1,
  Math.hypot(line.bx-line.ax,line.by-line.ay,line.bz-line.az))))):17;
 dress(sight,abs+'left:50%;top:50%;width:0;height:0;');
 const x=pos?pos.x-Math.round(canvas.width*.5):0,y=pos?pos.y-Math.round(canvas.height*.5):0;
 const place=abs+'left:'+x+'px;top:'+y+'px;filter:drop-shadow(0 1px 2px #07151b);';
 dress(bracket,miss?off:pos?.edge?place+'margin:-5px;width:10px;height:10px;border-top:3px solid '+color+
  ';border-right:3px solid '+color+';transform:rotate('+(pos.angle+.7854).toFixed(2)+'rad);':
  place+'margin:-'+radius+'px;width:'+2*radius+'px;height:'+2*radius+'px;border:2px solid transparent;'+
  'border-left-color:'+color+';border-right-color:'+color+';border-radius:50%;');
 let hint='';
 if(miss)hint=s.hookMiss;
 else if(!line)hint=(phone?'Hook':keyLabel('hook'))+'  '+Math.round(lock.d)+' m';
 else if(line.canBoost&&line.age>.12&&line.age<1.9)hint=(phone?'Jump':keyLabel('jump'))+'  Boost';
 else if(s.hookState==='swing'&&line.age>=1.9&&line.age<3.1)
  hint=(phone||pad.active?'Forward':keyLabel('upKey'))+'  Reel in';
 // Leave space for a nearby head just above the pip.
 const bottom=Math.abs(x)<70&&y> -65?Math.max(23,radius+6-y):23;
 dress(range,!hint?off:abs+'bottom:'+bottom+'px;left:50%;transform:translateX(-50%);white-space:pre;'+
  'font:750 12px/1.2 monospace;letter-spacing:.3px;color:'+color+';background:#08141dc9;padding:3px 6px;border-radius:3px;');
 if(hint)write(range,hint);
}
export function step(t,dt){
 indicator();
 const rig=s.status?.rig;
 const crew=s.company&&!s.syncing&&!s.playing&&s.game!==3;
 const clear=reset!==s.flashReset||world!==s.game||s.loading||!s.ready;
 if(clear){live.clear();reset=s.flashReset;world=s.game;}
 count=0;frame++;rods.reset();
 const derrick=s.status?.derrick;
 if(s.game!==3&&s.ready&&!s.loading&&derrick?.line){
  const p=derrick;
  const i=4*p.id,live=p.id&&s.bounds&&s.bounds[i+3]>.15;
  const end={x:p.ax+(live?s.bounds[i]-p.x:0),y:p.ay+(live?s.bounds[i+1]-p.y:0),z:p.az+(live?s.bounds[i+2]-p.z:0)};
  const hung={x:35.55,y:29.633,z:p.rail};
  const tension=clamp((p.load||220000)/340000,.18,1);
  span(hung,end,-2,tension,.0015,3,0);
  if(!p.id)span({x:53.15,y:10.25,z:-99.275},end,-2,.74,.011,3,0);
 }
 if(!s.loading&&s.ready&&(crew||rig?.lines?.length||rig?.points?.length||s.hookLine||live.size)){
  dt=clamp(dt||0,0,.1);
  const lines=rig?.lines||none,points=rig?.points||none;
  for(let i=0;i<lines.length&&i<32;i++)cable(lines[i],false,dt);
  if(s.hookLine)cable(s.hookLine,true,dt);
  // The live roster is already filtered by the room lease. Until a
  // hook or a winch pin exists, no per-guest pose can produce a cable.
  let guestLines=crew;
  if(crew&&s.liveGuests&&!points.length){
   guestLines=false;
   for(const g of s.liveGuests)if(g.suit?.grapple){guestLines=true;break;}
  }
  if(guestLines){
   let guests=0;seen.clear();
   for(const guest of s.liveGuests||having("suit")){
    const h=guest.suit;if(!h)continue;const id=h.radioID;
    if(!h.linked||!id||id===s.owner||h.mine||h.mode!==s.game||!guest.at||!guest.rotation)continue;
    if(seen.has(id))continue;
    if(++guests>16)break;
    seen.add(id);
    // Most guests carry neither a hook nor a loaded winch. Preserve
    // duplicate-owner precedence, then skip their pose and rotation.
    if(!h.grapple&&(!points.length||h.weapon!==10))continue;
    const p=guest.at,yaw=guest.rotation.y,si=Math.sin(yaw),co=Math.cos(yaw);
    if(h.grapple){
     const x=p.x-.19*co-.15*si,y=p.y+1.31-h.crouch,z=p.z+.19*si-.15*co;
     const reach=Math.hypot(x-h.anchorX,y-h.anchorY,z-h.anchorZ);
     if(reach>.25&&reach<104)cable({id:-2-id,ax:x,ay:y,az:z,bx:h.anchorX,by:h.anchorY,bz:h.anchorZ,tension:.86},true,dt);
    }
    if(h.weapon!==10)continue;
    for(const post of points){
     if(post.owner!==id)continue;
     const angle=h.pitch*.77+h.kick*.195,st=Math.sin(angle),ct=Math.cos(angle);
     const z=-.079*st-.828*ct;
     A.x=p.x+.205*co+z*si;A.y=p.y+1.134-h.crouch-.079*ct+.828*st;A.z=p.z-.205*si+z*co;
     if(!Number.isFinite(A.x+A.y+A.z+post.x+post.y+post.z))continue;
     pin(B,post.x,post.y,post.z,post.nx,post.ny,post.nz,s.viewerX-post.x,s.viewerY-post.y,s.viewerZ-post.z,false);
     span(A,B,1,.49,.018,1,0);
    }
   }
  }
  for(let i=0;i<points.length&&i<24;i++){
   const p=points[i];
   if(!Number.isFinite(p.x+p.y+p.z))continue;
   pin(B,p.x,p.y,p.z,p.nx,p.ny,p.nz,s.viewerX-p.x,s.viewerY-p.y,s.viewerZ-p.z);
   if(p.owner===s.owner&&s.tool===10&&!s.syncing&&!s.playing&&!s.onboard&&hand(A)){
    span(A,B,1,.49,.018,1,0);
   }
  }
  // A cut leaves two free ends, not a fading line across the city.
  // Retired cables have a strict lifetime and no impact on physics.
  let fading=0;
  for(const [id,r] of live){
   if(r.frame===frame)continue;
   if(id>=0&&!r.release){
    r.split=.5;
    const events=rig?.events;
    if(events)for(let i=events.length-1;i>=0;i--){
     if(events[i].id===id){r.split=events[i].split??.5;break;}
    }
   }
   r.release+=Math.max(dt,1/240)*(id<0?5.65:2.9+.92*r.tension);
   if(s.playing||r.release>=1||++fading>8){live.delete(id);continue;}
   if(r.harness)hand(r.a,true);
   span(r.a,r.b,id<0?2:r.hoist?-1:0,r.tension,r.slack,0,0,r.release,false,r.split);
   if(id>=0)span(r.a,r.b,r.hoist?-1:0,r.tension,r.slack,0,0,r.release,true,r.split);
  }
 }
 const bars=s.status?.openBars;
 if(bars&&s.ready&&!s.loading&&s.streetLens){
  const view=barView(steelView,s.streetLens,canvas.width,canvas.height,detail);
  // Leave one header for the unfilled tail of the last eight.
  showBars(bars,poses,s.viewerX,s.viewerY,s.viewerZ,limit-count-1,piece,view,rods.strip);
  count=rods.finish(count);
 }
 if(t.cord.count!==count)t.cord.count=count;
 if(count)gpu.writeBuffer(stock,0,rods.size(count));
}
export const shader=`
var<storage,read> cityFxWire:array<vec4f>;
struct VertexOutput{at:vec3f,normal:vec3f,along:vec3f,wrapping:vec2f,@interpolate(flat) finish:f32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 let b=index*5u;let rim=cityFxWire[b+4u];
 let j=v.vertexIndex%48u;
 let corner=array<u32,6>(0u,2u,1u,2u,3u,1u)[j%6u];
 let end=corner&1u;
 if(rim.w==12.){
  let group=cityFxWire[b];
  let strip=j/6u;
  let offset=u32(group.x)+4u*min(u32(group.y)-1u,strip);
  let point=cityFxWire[offset+end];
  let along=cityFxWire[offset+2u+end];
  var o:VertexOutput;
  let t=normalize(along.xyz);
  let eye=select(-camera.forward,camera.at-point.xyz,camera.fov>0.);
  var side=cross(t,eye);
  if(dot(side,side)<1e-9){side=cross(t,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(t.y)>.7));}
  let width=normalize(side);
  let signEdge=select(-1.,1.,corner>=2u);
  o.at=point.xyz+width*(signEdge*point.w);
  if(strip>=u32(group.y)){o.at=cityFxWire[offset].xyz;}
  o.normal=normalize(cross(width,t)*.76+width*signEdge);
  o.along=t;o.wrapping=vec2f(along.w,signEdge*.25);o.finish=3.;
  return o;
 }
 let section=cityFxWire[b+end];
 let axis=cityFxWire[b+2u+end];
 let t=normalize(axis.xyz);
 var e=rim.xyz-t*dot(t,rim.xyz);
 if(dot(e,e)<.0001){e=cross(t,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(t.y)>.7));}
 let x=normalize(e);let y=cross(t,x);
 let side=j/6u+(corner>>1u);
 let a=f32(side&7u)*.7853981634;
 let radial=cos(a)*x+sin(a)*y;
 var radius=section.w;
 var slope=0.;
 if(rim.w<3.){
  // Resolve the silhouette of distant wire at a one-pixel footprint.
  // Orthographic light cameras always see the physical diameter.
  let depthAlong=max(0.,dot(section.xyz-camera.at,camera.forward));
  let px=2.*depthAlong*tan(.5*camera.fov)/max(1.,camera.resolution.y);
  let pixels=select(select(select(.64,.48,rim.w>=1.),.84,rim.w>=2.),1.13,rim.w<0.);
  radius=max(radius,min(select(.084,.16,rim.w>=2.),px*pixels));
 }else{
  let p=cityFxWire[b];let q=cityFxWire[b+1u];
  slope=(p.w-q.w)/max(.0001,length(q.xyz-p.xyz));
 }
 var o:VertexOutput;
 o.at=section.xyz+radial*radius;
 o.normal=normalize(radial+t*slope);o.along=t;
 o.wrapping=vec2f(axis.w,f32(side)*.125);o.finish=rim.w;
 return o;
}
fn stirShade(c:VertexOutput)->bool{return c.finish<10.;}
fn stirCast(c:VertexOutput)->bool{return c.finish<10.;}
// Readable amber retroreflective pairs, crimped to the steel at 3 m
// intervals. The smaller ivory ring identifies the direction of payout.
fn cordBand(d:f32,aa:f32)->vec2f{
 let along=fract((d-.31)/3.)*3.;
 let m=abs(along-1.5);
 let wide=1.-smoothstep(.099-aa,.099+aa,m);
 let pale=1.-smoothstep(.028-aa,.028+aa,abs(along-1.685));
 return vec2f(wide,pale);
}
fn cordBounce(c:VertexOutput)->vec4f{
 let g=vec3f(c.wrapping,c.finish);
 let lamp=g.z>=8.||(g.z<3.&&cordBand(g.x,.029).x>.3);
 let v=select(vec3f(.118,.129,.137),vec3f(.554,.182,.023),g.z>=6.);
 return vec4f(v*(.24+.62*max(dot(c.normal,cityFxSun.xyz),0.))*
   mix(1.,.086,nightfall())+select(vec3f(0.),vec3f(.76,.245,.036),lamp),1.);
}
fn inWindow(c:VertexOutput)->vec4f{
 return cordBounce(c);
}
fn inPool(c:VertexOutput)->vec4f{
 return cordBounce(c);
}
fn fragment(c:VertexOutput)->vec4f{
 let eye=normalize(camera.at-c.at);
 let t=normalize(c.along);
 var n=normalize(c.normal);
 if(dot(n,eye)<0.){n=-n;}
 let arc=c.wrapping.x;
 let angle=c.wrapping.y;
 let code=floor(c.finish);
 let wire=code<3.;
 let load=fract(c.finish)*2.04;
 let footprint=fwidth(arc);
 let width=clamp(footprint*.58,.001,.186);
 let normalSpan=smoothstep(.16,1.38,length(fwidth(n)));
 let twist=angle*6.+arc*select(29.4,46.8,code==1.);
 let wires=angle*36.-arc*91.;
 let strandWeight=1.-smoothstep(.18,.72,fwidth(twist));
 let micro=1.-smoothstep(.15,.6,fwidth(wires));
 let fleck=cityFxHash(floor(vec2f(arc*728.,angle*174.)))-.5;
 let fresh=1.-smoothstep(.0009,.005,width);
 if(code==10.){
  let hot=(1.-fract(c.finish))*(.34+.66*arc);
  let spark=mix(vec3f(5.2,.92,.07),vec3f(10.,6.2,2.75),hot*hot);
  return vec4f(aerial(spark*hot,c.at),1.);
 }
 var metal=.78;
 var rough=.39;
 var color=vec3f(.152,.165,.169);
 var lamp=0.;
 var polish=1.;
 if(wire){
  // Six outer strands over a finer counter-lay. Filter both scales
  // independently so a long view resolves steel, not a moire pattern.
  let braid=6.2831853*twist;
  let hair=6.2831853*wires;
  let groove=(1.-smoothstep(.009,.285,abs(fract(twist)-.5)))*strandWeight;
  let strand=sin(braid)*strandWeight*.31+sin(hair)*micro*.102;
  n=normalize(n+strand*(cross(t,n)*.926+t*.377));
  var bands=cordBand(arc,width);
  if(code==2.){
   // The three-metre pattern compresses to a few pixels looking
   // along a taut line. Integrate it to its actual coverage there.
   bands=mix(bands,vec2f(.066,.0187),smoothstep(.13,1.32,footprint));
  }
  let tape=clamp(bands.x+bands.y,0.,1.);
  let base=mix(vec3f(.081,.092,.102),vec3f(.246,.267,.276),.41+.31*cos(braid)*strandWeight);
  let tracer=select(base,vec3f(.82,.331,.038),code==1.);
  let coat=mix(vec3f(.996,.425,.021),vec3f(.97,.135,.008),load);
  color=mix(tracer,mix(coat,vec3f(.851,.826,.71),bands.y),tape);
  color*=1.-.59*groove*(1.-tape)+.087*cos(hair)*micro;
  lamp=bands.x*(.22+.49*load)+select(0.,.136,code==1.);
  metal=mix(.92,.126,tape);
  rough=mix(.33,.51,tape);
  if(code==2.){
   // Cold-drawn steel, one turquoise tracing strand, and hot enamel
   // bands. Resolve the stripe to its mean before it becomes subpixel.
   let trace=mix(.14,1.-smoothstep(.04,.105,abs(fract(twist/6.)-.5)),strandWeight);
   let steel=vec3f(.122,.163,.205)*(.97+.43*cos(braid)*strandWeight)*(1.-groove*.71);
   color=mix(steel+vec3f(.024,.48,.39)*trace,color,tape);
   // The sky reflection rolls over each lay. Occlude the gaps as
   // well as the diffuse colour, then converge to a single highlight.
   polish=mix(.77,.68+.31*cos(braid),strandWeight)*(1.-.68*groove)*(1.-.44*trace);
   lamp+=bands.x*(.31+.42*load);
   rough=mix(.205+.12*normalSpan,.43,tape);
  }
  if(code<0.){
   // A traffic-yellow protective braid and regularly spaced black
   // and silver tally marks make moving slack visible against glass.
   let band=abs(fract(arc*.6666667)-.5)*1.5;
   let black=1.-smoothstep(.116-width,.116+width,band);
   let silver=1.-smoothstep(.032-width,.032+width,band);
   let cloth=mix(vec3f(.978,.473,.026),vec3f(1.,.159,.018),smoothstep(.48,.96,load));
   color=mix(cloth,vec3f(.014,.022,.035),black);
   color=mix(color,vec3f(.77,.742,.649),silver);
   color*=1.-.35*groove+.11*cos(hair)*micro;
   metal=.12;rough=.54;lamp=(.258+.177*load)*(1.-black)+silver*.26;
  }
 }else{
  // Black phosphate base, scuffed alloy jaws, orange enamel and a
  // narrow glass collar. The stepped bevels above catch the sun.
  if(code==4.){color=vec3f(.337,.321,.272);metal=.89;rough=.25;}
  if(code==5.){color=vec3f(.023,.024,.026);metal=.18;rough=.62;}
  if(code==6.){color=vec3f(.811,.109,.009);metal=.14;rough=.41;}
  if(code==7.){color=vec3f(.773,.698,.516);metal=.17;rough=.46;}
  if(code==8.){color=vec3f(.897,.305,.018);metal=.12;rough=.24;lamp=1.;}
  if(code==9.){color=vec3f(.91,.283,.019);metal=.4;rough=.18;lamp=2.65;}
  let tooth=cos(angle*301.593)*fresh;
  color*=1.+.063*tooth+.29*fleck*fresh;
  n=normalize(n+cross(t,n)*(.038*tooth+.093*fleck*fresh));
 }
 let night=nightfall();
 let light=sunlit(c.at,n)*airborneShade(c.at)*sunlightPower()*(1.-.92*night);
 let facing=clamp(dot(n,eye),0.,1.);
 let nl=max(0.,dot(n,cityFxSun.xyz));
 let reflection=reflect(-eye,n);
 let field=gatheredSky(c.at,n);
 let sky=bouncedLight(field,n);
 let local=localLighting(c.at,n)+firelight(c.at,n)*.63;
 let warm=vec3f(1.54,1.368,1.134);
 let facingSun=max(.0,dot(reflection,cityFxSun.xyz));
 let sparkle=pow(facingSun,mix(173.,36.,rough))*light;
 let f=mix(.037,.34,metal)+pow(1.-facing,4.)*.477;
 let sheen=skyWash(reflection)*(.22+.78*field.a)*f*polish;
 let direct=warm*(nl*light);
 var lit=color*(sky+local+direct)*(1.-.43*metal)+sheen;
 if(code==2.){
  // Cylindrical steel reflects a strip of sky along its length. Widen
  // and attenuate the lobe as a pixel spans more of the circumference.
  let skyLine=reflection.y-.43;
  let gloss=exp2(-skyLine*skyLine*mix(155.,12.,normalSpan));
  let ridge=dot(t,eye+cityFxSun.xyz);
  let spec=exp2(-ridge*ridge*mix(48.,14.,normalSpan));
  let roll=mix(.16*smoothstep(.18,.78,reflection.y)+.64*gloss,.15,normalSpan);
  lit+=vec3f(.57,.84,1.)*metal*((.068+roll*polish)*(.47+.53*light)+.065*load);
  lit+=warm*light*metal*spec*(.14+.26*nl);
 }
 lit+=warm*sparkle*(.115+2.88*metal)*(.42+.58*nl)*select(1.,polish*(1.-.79*normalSpan),code==2.);
 lit+=local*(metal*.151+.067);
 lit+=vec3f(1.,.298,.019)*lamp*(.412+.675*night);
 return vec4f(aerial(lit,c.at),1.);
}
`;
