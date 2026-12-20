import {supportGrip} from './games/rescueGrip.js';
import {state as s} from './state.js';
import {lens} from './eye.js';
import {lathe} from './games/tube.js';
import {standby,aside} from './standby.js';

// A shoulder winch. Local distances are metres from the eye with +Z
// down the fairlead. All hardware is built once, including the rope.
export const schema="bool";
export const local=true;
export const pointerEvents="none";
export const attributes={capstanN:"float32x3",capstanPart:"float32x3",capstanWire:"float32x2"};
const body=standby(spawn({winch:false,at:[aside,0,0,0],size:[2,2,2]}),t=>t.winch);
const pose=new Float32Array(20);
export const buffers={capstanPose:pose};
const outlet=new Float32Array(4);
s.winchMuzzle=outlet;

export function mesh(target,lod){
 // The turned clutch and drum share a spindle. Compress the radial
 // profile to clear the overhead fairlead and its maintenance bridge.
 const m={vertex(x,y,z,nx,ny,nz,id,edge,part,u,v){
  if(part===1){
   y=.061+(y-.051)*.804;z=-.101+(z+.069)*.804;
   nx*=.804;const inv=1/Math.hypot(nx,ny,nz);
   nx*=inv;ny*=inv;nz*=inv;
  }
  target.vertex(x,y,z,nx,ny,nz,id,edge,part,u,v);
 }};
 const {turn}=lathe({vertex(x,y,z,nx,ny,nz,paint,wear,part){
  m.vertex(x,y,z,nx,ny,nz,paint,wear,part,0,0);
 }},true);
 const tau=6.28318530718;
 function point(a,n,paint,wear,part,u=0,v=0){
  m.vertex(a[0],a[1],a[2]-.5,n[0],n[1],n[2],paint,wear,part,u,v);
 }
 // Bevel a cast perimeter, including the mating face against its seal.
 function casting(axis,lo,hi,outline,r,paint,part=0){
  let cx=0,cy=0;
  for(const a of outline){cx+=a[0];cy+=a[1];}
  cx/=outline.length;cy/=outline.length;
  const map=(k,a,b)=>axis===0?[k,a,b]:axis===1?[a,k,b]:[a,b,k];
  const project=(k,a,b)=>{
   const x=a[0]-cx,y=a[1]-cy,w=1-b/Math.max(.0001,Math.hypot(x,y));
   return map(k,cx+x*w,cy+y*w);
  };
  function quad(a,b,c,d,n,wear){
   for(const p of [a,b,c,c,b,d])point(p,n,paint,wear,part);
  }
  r=Math.min(r,(hi-lo)*.44);
  for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length];
   const x=b[1]-a[1],y=a[0]-b[0],d=((a[0]-cx)*x+(a[1]-cy)*y<0?-1:1)/Math.hypot(x,y);
   const nx=x*d,ny=y*d;
   quad(project(lo+r,a,0),project(lo+r,b,0),project(hi-r,a,0),project(hi-r,b,0),map(0,nx,ny),.107);
   for(const sign of [-1,1]){
    const k=sign<0?lo:hi,l=k-sign*r;
    const p=project(k,a,r),q=project(k,b,r);
    quad(p,q,project(l,a,0),project(l,b,0),map(sign*.707107,nx*.707107,ny*.707107),.89);
    for(const f of [map(k,cx,cy),p,q])point(f,map(sign,0,0),paint,.043,part);
   }
  }
 }
 // The head and the side plate are turned together. Each bolt has
 // a dark six-sided recess instead of a second surface on its face.
 function socket(y,z,x,r,axis=0,part=0){
  const dir=x<0?-1:1;
  const p=[[-.42,1.28],[.09,1.26],[.19,1.02],[.54,.96],[.69,.76],[.69,.419],[.36,.38],[.36,0]];
  const row=p.map((v,i)=>[x+v[0]*r*dir,v[1]*r,i>=5?1:3,i===4?.92:.31]);
  if(dir<0)row.reverse();
  turn(y,z,row,3,6,axis,part,true);
 }
 // A helical track with an orthonormal cross section. The same
 // longitudinal coordinate drives the lay of each steel wire.
 function spiral(x,y,z,r,pitch,width,count,steps,sides,along,paint,part){
  let last=[];
  const slope=pitch/tau,len=Math.hypot(r,slope);
  for(let i=0;i<=count*steps;i++){
   const t=tau*i/steps,c=Math.cos(t),u=Math.sin(t),row=[];
   for(let j=0;j<=sides;j++){
    const f=tau*j/sides,b=Math.cos(f),v=Math.sin(f)/len;
    const a=-r*v,h=c*b-slope*u*v,k=u*b+slope*c*v;
    const q=t*slope+a*width,w=r*c+h*width,l=r*u+k*width;
    row.push([along?[x+q,y+w,z+l]:[x+w,y+l,z+q],along?[a,h,k]:[h,k,a],t*len,f]);
   }
   if(i)for(let j=0;j<sides;j++){
    for(const p of [last[j],row[j],last[j+1],last[j+1],row[j],row[j+1]])
     point(p[0],p[1],paint,.24,part,p[2],p[3]);
   }
   last=row;
  }
 }
 // Lower frame, graphite bumper and shock-isolated receiver.
 casting(0,-.059,.059,[[-.072,.253],[-.032,.238],[.012,.293],[.03,.391],
   [.025,.585],[.009,.711],[-.018,.754],[-.05,.731],[-.074,.496]],.009,0);
 casting(0,-.061,.061,[[-.068,.233],[-.022,.223],[.018,.271],
   [.023,.316],[-.071,.335]],.007,2);
 for(const side of [-1,1]){
  const h=side*.067;
  casting(0,h-.010,h+.010,[[-.054,.339],[.018,.326],[.071,.379],[.072,.455],
   [.035,.507],[.004,.537],[-.052,.492]],.0048,0);
  casting(0,h-.006,h+.006,[[-.039,.474],[.02,.474],[.04,.513],[.035,.638],
   [.01,.71],[-.018,.716],[-.046,.619]],.0043,11);
  casting(0,h-.008,h+.008,[[-.033,.626],[.025,.627],[.039,.657],[.024,.724],
   [.009,.743],[-.016,.726],[-.041,.663]],.0033,4);
  socket(.004,.671,side*.075,.0063);
 }
 // Exposed cross-axis drum. The near wheel is a stepped orange
 // friction clutch over a dished steel flange with a hex locknut.
 turn(.051,.431,[[-.076,.036],[-.062,.043],[.062,.043],[.075,.035]],1,28,0,1);
 spiral(-.0588,.051,.431,.0475,.0098,.00491,12,19,6,true,5,1);
 for(const side of [-1,1]){
  const shape=[[.058,.042,1],[.058,.06,3,.48],[.059,.064,3,.84],[.062,.067,1,.77],
   [.068,.067,1,.49],[.071,.065,0,.6],[.073,.061,0,.58],[.073,.052,1,.24],[.068,.047,1]];
  if(side<0)shape.reverse();
  for(const a of shape)a[0]*=side;
  turn(.051,.431,shape,1,30,0,1);
 }
 turn(.051,.431,[[-.092,0],[-.092,.022,9,.31],[-.091,.043,9,.47],[-.087,.049,0,.77],
  [-.084,.054,0,.55],[-.078,.054,1,.58],[-.075,.048,1],[-.072,.048]],0,34,0,1);
 turn(.051,.431,[[-.104,0,1],[-.104,.009,3,.86],[-.102,.016,3,.81],
  [-.097,.018,1,.53],[-.091,.018]],3,8,0,1,true);
 for(let i=0;i<5;i++){
  const f=i*tau/5+.31;
  socket(.051+.034*Math.cos(f),.431+.034*Math.sin(f),-.092,.0047,0,1);
 }
 // A low cast bridge protects a recessed, sequenced pressure strip.
 casting(2,.314,.339,[[-.051,.031],[-.054,.087],[-.043,.104],[.028,.104],
  [.041,.093],[.043,.057],[.031,.031]],.005,0);
 casting(2,.311,.317,[[-.042,.081],[-.045,.092],[-.039,.098],[.022,.098],
  [.03,.091],[.028,.081]],.0013,1);
 for(let k=0;k<5;k++){
  const x=-.038+k*.013;
  casting(2,.310,.313,[[x,.086],[x+.001,.093],[x+.01,.093],[x+.009,.086]],.00061,13+k);
 }
 // Twin chrome piston rods with real wound return springs and
 // striped travel collars. The crosshead slides under spring load.
 turn(0,.026,[[.462,.028],[.486,.044,1,.58],[.504,.047,1,.45],[.612,.046,4],
  [.637,.043,4,.49],[.667,.045,0,.64],[.704,.043,1],[.719,.035]],1,28);
 for(const side of [-1,1]){
  const x=.051*side;
  turn(x,.056,[[.477,0],[.477,.014,1,.44],[.486,.019,0,.41],[.5,.019,0,.79],
   [.508,.015,3,.77],[.509,.009,3],[.669,.009,1],[.681,.013,1],[.703,.013]],1,14);
  spiral(x,.056,.516,.0127,.016,.00231,6,10,5,false,3,7);
  turn(x,.056,[[.612,.009],[.612,.016,6,.82],[.615,.018,6,.47],[.642,.018,1,.58],
   [.646,.017,3,.71],[.648,.013]],6,16,2,5);
 }
 // Fairlead with a recessed cable roller between independent cheeks.
 casting(0,-.028,.028,[[.018,.585],[.06,.578],[.079,.605],[.079,.631],[.062,.661],[.017,.665]],.003,1);
 turn(.074,.619,[[-.045,.004],[-.045,.009,3,.64],[-.031,.012,1],
  [-.022,.019,3,.58],[-.011,.019,1,.69],[-.007,.012,3],[.007,.012,1],
  [.011,.019,3,.68],[.021,.019,1],[.029,.012,3],[.043,.009,1],[.043,0]],1,18,0,6);
 socket(.074,.619,-.045,.0068);
 // A rope leaving the top of the drum runs over the fairlead.
 const route=[[.399,.101],[.605,.091],[.617,.091],[.628,.088],[.638,.08],[.65,.064]];
 let prev=[];
 for(let k=0;k<route.length;k++){
  const row=[],a=route[Math.max(0,k-1)],b=route[Math.min(route.length-1,k+1)];
  const slope=Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(let j=0;j<=8;j++){
   const t=j*tau/8,c=Math.cos(t),d=Math.sin(t);
   const n=[c,d*Math.cos(slope),-d*Math.sin(slope)];
   row.push([[.0043*c,route[k][1]+.0043*n[1],route[k][0]+.0043*n[2]],n,route[k][0],t]);
  }
  if(k)for(let i=0;i<8;i++)for(const p of [prev[i],row[i],prev[i+1],prev[i+1],row[i],row[i+1]])
   point(p[0],p[1],5,.29,0,p[2],p[3]);
  prev=row;
 }
 turn(0,.061,[[.651,.026],[.681,.032,0,.68],[.718,.033,0,.48],
  [.735,.036,4,.49],[.753,.036,1,.58],[.76,.031,3,.48],[.772,.03,1],[.773,.017]],1,28);
 // Pivoted arrestor jaws and their serrated steel contact pads.
 for(const side of [-1,1]){
  const finger=side<0?2:3;
  const mirror=a=>a.map(p=>[p[0]*side,p[1]]);
  casting(1,.018,.074,mirror([[.022,.689],[.053,.683],[.064,.711],[.061,.777],
    [.043,.831],[.026,.829],[.032,.756]]),.0047,0,finger);
  casting(1,.024,.068,mirror([[.032,.789],[.047,.809],[.038,.837],
    [.025,.844],[.018,.831]]),.0029,8,finger);
  turn(.044*side,.714,[[.064,.011],[.076,.013,1,.43],[.079,.011,3,.68],[.079,0]],1,12,1);
  socket(.044*side,.714,.079,.0064,1);
 }
 // Forward harpoon, replaceable cutting head and swept barbs.
 turn(0,.061,[[.665,.012],[.772,.012,3],[.794,.013,6],[.817,.013,3,.45],
  [.85,.014,8,.66],[.863,.022,8,.84],[.885,.018,3,.48],[.94,0]],3,18,2,4,true);
 for(const sign of [-1,1]){
  const edge=[[.007*sign,.85],[.05*sign,.819],[.041*sign,.858],[.012*sign,.925]];
  casting(1,.057,.065,edge,.002,8,4);
 }
 casting(0,-.004,.004,[[.069,.844],[.117,.815],[.109,.85],[.079,.911],[.064,.937]],.0017,3,4);
 supportGrip({vertex(x,y,z,nx,ny,nz,id,r,part){
  target.vertex(x,y,z,nx,ny,nz,id,0,0,r,-part);
 }},10);

}

let on=false,raisedAt=0,lastYaw=0,lastPitch=0,swayX=0,swayY=0;
let drum=0,load=0,omega=0;
function clamp(x){return Math.max(0,Math.min(1,x));}
function ease(x){x=clamp(x);return x*x*(3-2*x);}
function finite(x){return Number.isFinite(x)?x:0;}
export function windlass(dt){
 const equipped=!!(!s.scout&&s.ready&&s.game!==3&&s.tool===10&&!s.playing&&!s.syncing&&!s.loading&&!s.onboard&&!s.driving);
 if(!equipped){
  if(on){body.winch=false;outlet[3]=0;pose[0]=0;gpu.writeBuffer(pose);on=false;}
  return;
 }
 const p=lens.at,h=body.at;
 if(h.x!==p.x||h.y!==p.y||h.z!==p.z){h.x=p.x;h.y=p.y;h.z=p.z;}
 const yaw=finite(lens.eye.look.turn),pitch=finite(lens.eye.look.tilt);
 const now=time.now;
 if(!on){
  on=true;body.winch=true;raisedAt=now;lastYaw=yaw;lastPitch=pitch;
  swayX=swayY=omega=load=0;
 }
 dt=Math.max(0,Math.min(.096,finite(dt)));
 const rig=s.status?.rig;
 let linked=false,armed=false,reel=0,strain=0;
 if(rig?.lines){
  for(let i=rig.lines.length-1;i>=0;i--){
   const line=rig.lines[i];
   if(line.owner!==s.owner)continue;
   linked=true;strain=clamp(finite(line.tension));reel=Math.sign(finite(line.reel));break;
  }
 }
 if(rig?.points)for(const tip of rig.points)if(tip.owner===s.owner){armed=true;break;}
 const motion=me?.reduceMotion?0:1,zoom=clamp(finite(s.zoom));
 const age=Number.isFinite(s.rigShot)&&s.rigShot>=0&&now>=s.rigShot?now-s.rigShot:10;
 const fired=s.rigSign===1,retract=s.rigSign===-1;
 const discharge=fired&&age<.48?(1-.77*Math.exp(-130*age))*Math.exp(-age*17):0;
 const uptake=retract&&age<.51?Math.sin(32*age)*Math.exp(-age*8):0;
 const reset=fired?ease((age-.091)/.136)*(1-ease((age-.227)/.163)):0;
 const launch=fired&&age<.054 ? .264*ease(age/.054) : 0;
 const slide=fired&&age>=.054?-.223*(1-ease((age-.171)/.205)):launch;
 const opening=fired?ease(age/.026)*(1-ease((age-.21)/.191)):0;
 const force=1-Math.exp(-dt*14);
 load+=(strain-load)*force;
 const shotSpeed=age<.55?(fired?29:retract?-22:0)*Math.exp(-age*7.6):0;
 omega+=(-reel*(8.7-3.2*load)+shotSpeed-omega)*(1-Math.exp(-dt*23));
 if(!reel&&age>.55&&Math.abs(omega)<.001)omega=0;
 drum=(drum+dt*omega*(.42+.58*motion))%6.283185307;
 const speed=finite(s.step),walk=finite(s.bob),smooth=Math.exp(-dt*15);
 const lag=q=>Math.max(-.04,Math.min(.04,q));
 swayX=swayX*smooth+.178*lag(yaw-lastYaw);swayY=swayY*smooth+.143*lag(pitch-lastPitch);
 lastYaw=yaw;lastPitch=pitch;
 const draw=(1-ease((now-raisedAt)/.206))*motion;
 const lift=(1-zoom)*motion;
 const tremor=Math.sin(57*now)*load*load*motion;
 const width=Math.min(1,.879*canvas.width/Math.max(1,canvas.height));
 const x=(.217-.043*zoom)*width+lift*(.0054*speed*Math.cos(walk)+.0014*Math.sin(now*1.71)+lag(swayX));
 const y=-.235+.021*zoom-.226*draw+lift*(.0047*speed*Math.sin(2*walk)+.0013*Math.cos(2.93*now)-lag(swayY)-.019*reset);
 const back=(-.071*discharge+.024*uptake-.012*reset+.0016*tremor)*motion;
 const tilt=.102+(.106*discharge-.052*reset-.041*uptake-.15*draw+.015*load+.0024*tremor)*motion;
 const roll=(-.193*draw-.105*discharge+.118*reset+.047*uptake-.046*load)*motion;
 const ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(roll),sr=Math.sin(roll);
 const fov=Number.isFinite(lens.camera)&&lens.camera>0?lens.camera:1.014;
 const scale=Math.min(1.35,Math.tan(.5*fov)/(.556-.054*zoom));
 const jaw=.34*opening+.117*load+.143*Math.abs(uptake);
 pose[0]=1;pose[1]=x;pose[2]=y;pose[3]=back;
 pose[4]=ct;pose[5]=st;pose[6]=cr;pose[7]=sr;
 pose[8]=scale;pose[9]=Math.cos(drum);pose[10]=Math.sin(drum);pose[11]=slide;
 pose[12]=Math.cos(jaw);pose[13]=Math.sin(jaw);pose[14]=Math.max(-.062,-.031*discharge-.055*reset-.018*load);
 pose[15]=fired&&age>=.054&&age<.194?0:1;
 pose[16]=load;pose[17]=linked?2:armed?1:0;pose[18]=fired?ease((age-.08)/.316):1;
 pose[19]=discharge*(me?.reduceFlashing?.08:1);
 // The world rope ends at the actual moving throat. Report exactly
 // the same off-axis projection the first-person vertex stage uses.
 const height=.061*ct+.417*st;
 outlet[0]=(x-sr*height)*scale*.552;
 outlet[1]=(y+cr*height)*scale*.552;
 outlet[2]=(.4+back+.417*ct-.061*st)*.552;
 outlet[3]=1;
 gpu.writeBuffer(pose);
}

export const shader=`
var<storage,read> capstanPose:array<vec4f>;
struct VertexOutput{at:vec3f,stock:vec3f,n:vec3f,face:vec2f,wire:vec2f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let a=capstanPose[0];let b=capstanPose[1];let c=capstanPose[2];let d=capstanPose[3];
 let part=u32(v.capstanPart.z+.5);
 if(!isMainCamera||a.x<.5||(part==4u&&d.w<.5)){
  o.at=camera.at-camera.forward;return o;
 }
 var p=v.at+vec3f(0.,0.,.5);var n=v.capstanN;
 o.stock=p;o.face=v.capstanPart.xy;o.wire=v.capstanWire;
 if(part==1u||part==6u){
  let hub=select(vec2f(.061,.399),vec2f(.074,.619),part==6u);
  // The feed roller is one third the drum diameter.
  let phase=select(c.yz,vec2f(c.y*(4.*c.y*c.y-3.),c.z*(3.-4.*c.z*c.z)),part==6u);
  let r=mat2x2f(phase,vec2f(-phase.y,phase.x));
  p=vec3f(p.x,hub+r*(p.yz-hub));n=vec3f(n.x,r*n.yz);
 }
 if(part==2u||part==3u){
  let side=select(-1.,1.,part==3u);
  let hub=vec2f(side*.044,.714);
  let swing=mat2x2f(vec2f(d.x,-side*d.y),vec2f(side*d.y,d.x));
  let arm=hub+swing*(p.xz-hub);let normal=swing*n.xz;
  p=vec3f(arm.x,p.y,arm.y);n=vec3f(normal.x,n.y,normal.y);
 }
 if(part==4u){p.z+=c.w;}
 if(part==5u){p.z+=d.z;}
 if(part==7u){
  let compression=1.+d.z/.096;
  p.z=.516+(p.z-.516)*compression;
  n=normalize(vec3f(n.xy,n.z/compression));
 }
 let right=camera.right*b.z+camera.up*b.w;
 let lift=camera.up*b.z-camera.right*b.w;
 let up=lift*b.x-camera.forward*b.y;
 let along=camera.forward*b.x+lift*b.y;
 o.n=right*n.x+up*n.y+along*n.z;
 let position=right*p.x+up*p.y+along*(p.z-.4)+camera.forward*(.4+a.w)+camera.right*a.y+camera.up*a.z;
 let depth=camera.forward*dot(camera.forward,position);
 o.at=camera.at+(depth+(position-depth)*c.x)*.552;
 return o;
}
fn capstanInk(d:f32,aa:f32)->f32{
 return 1.-smoothstep(-aa,aa,d);
}
fn fragment(c:VertexOutput)->vec4f{
 let id=u32(c.face.x+.5);let q=c.stock;let state=capstanPose[4];
 let uv=select(vec2f(q.z+.623*q.x,q.y-.491*q.x+.113*q.z),c.wire,id>=20u);
 let dx=dpdx(uv);let dy=dpdy(uv);let px=max(length(dx),length(dy));
 let aa=clamp(px*.61,.00012,.0025);
 let weave=c.wire.y*6.-c.wire.x*623.;
 let pitch=fwidth(weave);
 if(id>=20u){
  return kitSurface(c.at,c.n,q,id,c.wire,px,vec3f(.68,.221,.065)*state.w);
 }
 let paint=array<vec3f,13>(
  vec3f(.682,.102,.014),vec3f(.022,.027,.031),vec3f(.013,.013,.012),vec3f(.247,.256,.257),
  vec3f(.713,.656,.485),vec3f(.129,.139,.141),vec3f(.938,.48,.046),vec3f(.063,.076,.088),
  vec3f(.106,.114,.124),vec3f(.241,.135,.058),vec3f(.057,.045,.034),vec3f(.744,.131,.019),vec3f(.058,.055,.048));
 let iron=textureSampleGrad(patinaMap,repeatSampler,uv*1.67+vec2f(.071,.782),4,dx*1.67,dy*1.67).rgb;
 let grit=textureSampleGrad(patinaMap,repeatSampler,uv*1.43+vec2f(.466,.262),6,dx*1.43,dy*1.43).rgb;
 let grain=grainAt(vec2f(.19*uv.x+.24*uv.y,uv.y),1028.,px);
 let fleck=clamp((grit.r-.286)*1.57,-.49,.49);
 let oxide=clamp((iron.g-.311)*1.53,-.35,.39);
 let edge=c.face.y;
 let coated=id==0u||id==4u||id==6u||id==11u;
 let steel=id==3u||id==5u||id==8u||id==9u;
 let rubber=id==2u||id==10u;
 let air=clamp(.79+q.y*3.38+.54*(q.z-.51),.363,1.);
 let worn=smoothstep(.65,1.09,grit.b+.14*grain+.21*oxide+.32*edge);
 var albedo=paint[min(id,12u)];
 var occlusion=1.;var cuts=0.;
 if(coated){
  if(id==6u){
   let hazard=fract((q.z+.431*q.x+.204*q.y)*94.);
   albedo=mix(albedo,vec3f(.027,.024,.018),capstanInk(abs(hazard-.44)-.196,aa*94.));
  }
  if(id==11u){
   // A worn ivory double-chevron is screened into the lower casting.
   let mark=abs(q.z-.541-.64*abs(q.y+.001));
   let echo=abs(q.z-.562-.64*abs(q.y+.001));
   let stencil=capstanInk(max(min(mark,echo)-.0041,abs(q.y+.001)-.022),aa);
   albedo=mix(albedo,vec3f(.86,.778,.55),stencil*(.91+.12*fleck));
  }
  let chip=clamp(worn*(.61+.43*edge)+smoothstep(.34,.491,grain+.178*fleck)*.53,0.,1.);
  let under=mix(vec3f(.071,.058,.041),vec3f(.35,.322,.279),smoothstep(.47,.93,chip));
  albedo=mix(albedo,under,chip*.84);
  let join=min(abs(q.z-.628),abs(q.z-.485));
  occlusion*=1.-.29*exp(-join*143.);
 }
 if(id==5u){
  // Six strands turn around each cable, each with its own finer lay.
  let twist=weave+select(0.,capstanPose[2].z*3.8,q.z>.454);
  let strand=cos(twist)*(1.-smoothstep(1.5,4.5,pitch));
  let filament=sin(twist*2.63+c.wire.x*471.)*(1.-smoothstep(.72,2.11,pitch));
  albedo*=.82+.297*strand+.112*filament;
  cuts=.23*strand+.067*filament;
  let recess=.051-abs(q.x);
  occlusion*=.59+.41*smoothstep(-.011,.012,recess);
 }
 if(id==9u){
  let delta=q.yz-vec2f(.061,.399);let r=length(delta);
  let angle=atan2(delta.y,delta.x+.00001);
  let witness=abs(fract(angle*3.8197)-.5);
  let index=capstanInk(max(abs(r-.0323)-.0019,(witness-.094)*.008),aa);
  albedo=mix(albedo,vec3f(.839,.729,.475),index);
  occlusion*=.61+.39*smoothstep(.017,.026,r);
  cuts+=.061*sin(r*3573.);
 }
 if(rubber){
  let knit=(sin((uv.y+uv.x)*1473.)+sin((uv.y-uv.x)*1794.))*(1.-smoothstep(.0003,.00121,px));
  albedo*=1.+.142*knit;
  cuts=.055*knit;
  if(id==10u){
   let seam=abs(uv.y+.024+.019*sin(uv.x*36.));
   albedo*=1.+1.44*capstanInk(seam-.0012,aa)*smoothstep(.11,.497,fract(uv.x*157.));
   occlusion*=.54+.39*(1.-smoothstep(-.144,-.034,q.y));
  }
 }
 albedo*=clamp(.969+.236*fleck+.221*oxide+.183*grain,.52,1.46);
 let view=normalize(camera.at-c.at);
 let n=normalize(c.n+camera.forward*(cuts+.035*fleck+.081*grain)+camera.right*(.042*oxide+.019*grain));
 let facing=clamp(dot(n,view),0.,1.);
 let R=reflect(-view,n);
 let sky=daylightIrradiance(n);
 let sun=max(.0,dot(n,cityFxSun.xyz))*sunlit(c.at,n)*sunlightPower();
 let diffuse=(vec3f(.197,.161,.142)+sky*vec3f(.87,.82,.771))*air+vec3f(1.13,.974,.79)*sun;
 let F=mix(select(select(.036,.055,coated),.229,steel),.718,pow(1.-facing,5.));
 let power=select(select(69.,117.,coated),239.,steel);
 let spec=pow(max(.0001,dot(n,normalize(view+cityFxSun.xyz))),power);
 let upper=smoothstep(-.067,.67,R.y);
 let horizon=mix(vec3f(.188,.164,.137),skyWash(R),.24+.64*upper);
 let sheen=horizon+vec3f(1.16,1.,.87)*sun*spec*(power+2.)*.087;
 let gloss=F*select(1.,.32,rubber)*clamp(.91+.291*fleck+.431*grain+.81*worn+.72*cuts,.21,1.86);
 var col=(albedo*diffuse+sheen*gloss)*occlusion;
 col*=mix(vec3f(1.),vec3f(.178,.249,.427),nightfall());
 col+=vec3f(.53,.186,.061)*state.w*(.16+albedo)*smoothstep(.522,.849,q.z);
 if(id>=13u){
  let k=f32(id-13u);
  let ready=select(state.z,clamp(.22+.78*state.x,.2,1.),state.y>1.5);
  let on=smoothstep(k,k+.841,ready*5.14);
  let colour=mix(vec3f(.039,.642,.372),vec3f(1.196,.156,.018),smoothstep(.412,.93,state.x));
  let lamp=select(colour,vec3f(.934,.428,.051),state.y>.5&&state.y<1.5);
  col=mix(vec3f(.012,.018,.017),lamp,on);
 }
 return vec4f(max(vec3f(.0009),col),1.);
}
`;
