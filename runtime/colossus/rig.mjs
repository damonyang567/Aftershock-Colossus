// Shared by rendering and physical contact. Right-handed, +Y up, +Z forward.
// The rest mesh stands between y=0 (sole) and y=60 (crown), in metres.
import {SOLE_Z,TILT_BIT,packTilt,unpackTilt} from './soleSlope.mjs';
export const HEIGHT=60, RANGE=120*9;
export {MAPS} from './grid.mjs';
export const ACT = Object.freeze({BIRTH:47,STEP:48,POSE:49,EXIT:50,ALERT:51,DOOR:52,RUMBLE:53});
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export const TAU=Math.PI*2;
export const add=(a,b)=>a.map((n,i)=>n+b[i]);
export const sub=(a,b)=>a.map((n,i)=>n-b[i]);
export const mul=(a,f)=>a.map(n=>n*f);
export const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const length=a=>Math.hypot(...a);
export const unit=a=>mul(a,1/(length(a)||1));
export const middle=(a,b,t=.5)=>a.map((n,i)=>mix(n,b[i],t));
export const rotate=([x,y,z],yaw)=>[Math.cos(yaw)*x+Math.sin(yaw)*z,y,Math.cos(yaw)*z-Math.sin(yaw)*x];
const pitch=([x,y,z],p)=>[x,y*Math.cos(p)-z*Math.sin(p),z*Math.cos(p)+y*Math.sin(p)];
export const root=(g,p)=>add([g.x,g.y,g.z],rotate(p,g.yaw));
const affine=(x,y,z,p)=>[...x,0,...y,0,...z,0,...p,1];
export const transform=(m,[x,y,z])=>[0,1,2].map(i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]);
const bank=([x,y,z],b)=>[x*Math.cos(b)-y*Math.sin(b),x*Math.sin(b)+y*Math.cos(b),z];
function matrix(origin,anchor,yaw,p=0,b=0) {
  const ex=rotate(b?pitch(bank([1,0,0],b),p):[1,0,0],yaw);
  const ey=rotate(pitch(b?bank([0,1,0],b):[0,1,0],p),yaw),ez=rotate(pitch([0,0,1],p),yaw);
  const q=rotate(pitch(b?bank(origin,b):origin,p),yaw);
  return affine(ex,ey,ez,sub(anchor,q));
}
// Rest limb runs down the Y axis. A two-link knee follows the ankle while
// both thigh and shin preserve their lengths, including on a crater slope.
function limb(a,b,origin,len,yaw){
  const v=sub(a,b),dir=unit(v);
  const ex=unit(cross(dir,rotate([0,0,1],yaw))), ez=unit(cross(ex,dir)),ey=mul(v,1/len);
  return affine(ex,ey,ez,sub(a,add(add(mul(ex,origin[0]),mul(ey,origin[1])),mul(ez,origin[2]))));
}
export const sides=[-1,1];
// 0 pelvis, 1 chest, 2 neck, 3 skull. Each side: thigh, shank, foot, upper arm, forearm, hand.
export const firstBone=side=>side<0?4:10;
export const HIP=32.0, KNEE=19.25, ANKLE=2.25;
export const IMPACT=.73,STOMP_END=1.38;
// Calibrated against the lowest deformed fingertip/knuckle at ten equal
// grip intervals. The worker consumes the same inputs as the renderer,
// without storing vertex buffers or extra per-finger collision bodies.
const palmEdge=[21.107,21.331,21.677,22.071,22.381,22.661,22.779,22.908,23.067,23.19,23.319];
export function handGrip(g){
  return clamp(.078+.045*g.pace+.687*Math.abs(g.stomp)+.798*(g.sprint??+g.run)+.49*(g.load||0),0,1);
}
export function handEnvelope(grip){
  const t=clamp(grip,0,1)*10,j=Math.min(9,Math.floor(t));
  const bottom=mix(palmEdge[j],palmEdge[j+1],t-j);
  const closing=ease(grip/.41);
  const radius=1.374+.204*closing;
  return {x:7.774-.505*closing,y:bottom+radius,z:.288+.052*closing,radius};
}
export function stompAt(g,t,side){
  const lift=ease((t-.075)/.395),down=clamp((t-.47)/.26,0,1);
  // Start with a weight transfer. Accelerate the last part of the drop.
  // The sole stays extended through impact and withdraws on a small arc.
  const stepBack=clamp((t-.93)/.45,0,1);
  g.stomp=side*(lift*(1-down*down)+.14*Math.sin(Math.PI*stepBack)**2);
  g.reach=side*ease((t-.15)/.41)*(1-ease(stepBack));
  g.load=.38*Math.sin(Math.PI*clamp(t/.26,0,1))**2+
    ease((t-.63)/.16)*(1-ease((t-.79)/.48));
}
const direction=g=>g.drive??(g.forward<0?-1:1);
// Short pivot strides need less shoulder momentum. The worker receives
// this value plus both planted ankle positions, independent of frame rate.
const shoulderDrive=g=>direction(g)*(1-0.68*(1-(g.upperPush??1)));
export function legMotion(g,i) {
  const side=sides[i],t=(g.phase+i*.5)%1;
  const sprint=g.sprint??+g.run;
  const swing=Math.max(0,2*t-1),stride=(5.65+1.7*sprint)*g.pace;
  // Hermite lift and landing share the planted foot's velocity.
  const back=t<.5?1-4*t:-1+2*ease(swing)-2*swing*(1-swing)*(1-2*swing);
  const lift=(4.65+1.87*sprint)*Math.sin(swing*Math.PI)**1.53*(1.16-.32*swing)*g.pace;
  const stomp=Math.max(0,g.stomp*side);
  const reach=Math.max(0,(g.reach||0)*side);
  const roll=.205*Math.sin(swing*TAU)*ease(Math.min(swing,1-swing)/.115)*g.pace+.13*stomp;
  const hip=g.hipTurn||0,dir=direction(g);
  const arc=(g.arc||0)*back*.5*g.pace,sinc=Math.abs(arc)>.0001?2*Math.sin(.5*arc)/arc:1;
  const rel=hip+side*.057;
  const ankle=rotate([side*4.37,0,-.85],hip+arc);
  const advance=stride*back*dir*(g.push??1)*sinc;
  const x=ankle[0]+advance*Math.sin(hip+.5*arc)+2.25*(Math.sin(rel+arc)-Math.sin(rel));
  const z=ankle[2]+advance*Math.cos(hip+.5*arc)+2.25*(Math.cos(rel+arc)-Math.cos(rel));
  const lock=g.plants?.[i];
  return {t,swing,back,roll,x:lock?.x??(x+side*.97*(g.unfold||0)),
    y:lift+stomp*11.55,z:lock?.z??(z+stomp*.96+reach*4.68-side*3.21*(g.unfold||0))};
}
export function makeRig(g) {
  const M=[],contacts=[],feet=[];
  const cap=(id,a,b,r)=>contacts.push({id,a,b,r});
  const motion=sides.map((side,i)=>legMotion(g,i));
  const p=g.pace,sprint=g.sprint??+g.run,hipTurn=g.hipTurn||0,unfold=g.unfold||0;
  const grip=handGrip(g),palm=handEnvelope(grip);
  const drive=shoulderDrive(g),twist=Math.cos(g.phase*TAU-.16)*p*drive;
  const bodyRoll=Math.sin(g.phase*TAU)*p,load=g.load||0,reach=g.reach||0;
  const sideShift=-(.87-.33*sprint)*bodyRoll-1.72*g.stomp+.49*load*reach;
  const footY=g.feet||[0,0];
  // Pivot around the planted sole. Adjust the ankle BEFORE solving both
  // knees so the bone chain and its swept collision capsules stay joined.
  for(let i=0;i<2;i++){
    const tilt=g.tilts?.[i];
    if(!tilt||(!tilt.pitch&&!tilt.bank))continue;
    const l=motion[i],pivot=[0,-ANKLE,SOLE_Z];
    const prior=pitch(pivot,l.roll);
    l.roll+=tilt.pitch;l.bank=tilt.bank;
    const offset=rotate(sub(prior,pitch(bank(pivot,l.bank),l.roll)),hipTurn+sides[i]*.057);
    l.x+=offset[0];l.y+=offset[1];l.z+=offset[2];
  }
  const compression=.5+.5*Math.cos(2*g.phase*TAU-.57);
  let drop=p*(.78+.58*sprint+(.66+.24*sprint)*compression)+.83*Math.abs(g.stomp)+1.83*load+10.76*unfold;
  // Follow the lower support on steps and steep crater rims. Keep the hip
  // socket inside both legs' reach, even with opposite height offsets.
  const base=rotate([sideShift,HIP,.61*load-3.65*unfold],hipTurn);
  const hipYaw=g.yaw+hipTurn+.087*twist;
  for(let i=0;i<2;i++){
    const a=motion[i],pin=rotate([sides[i]*4.15,0,0],hipYaw-g.yaw);
    const d2=(base[0]+pin[0]-a.x)**2+(base[2]+pin[2]-a.z)**2;
    // Reserve 5 cm of extension so centimetre-scale network rounding
    // cannot make a nearly straight knee snap through its IK singularity.
    drop=Math.max(drop,HIP-ANKLE-a.y-footY[i]-Math.sqrt(Math.max(1,29.77**2-d2)));
  }
  const hips=root(g,[base[0],HIP-drop,base[2]]);
  const lean=(.064+.137*sprint)*p*drive*(drive<0?.49:1)+.14*load+.082*Math.abs(g.stomp)+.57*unfold;
  const trunkYaw=g.yaw+hipTurn*.47-(.146+.078*sprint)*twist+.133*g.stomp-.085*reach*load-.104*unfold;
  M[0]=matrix([0,HIP,0],hips,hipYaw,0);
  M[1]=matrix([0,HIP,0],hips,trunkYaw,lean);
  const spine=transform(M[1],[0,49,0]);
  M[2]=matrix([0,49,0],spine,trunkYaw,lean*.77+.018*bodyRoll);
  const chin=transform(M[2],[0,54,.55]);
  M[3]=matrix([0,54,.55],chin,g.yaw+.12*hipTurn-.031*twist,lean*.33+.04*load+.25*unfold);
  const on=(bone,x,y,z=0)=>transform(M[bone],[x,y,z]);
  cap('pelvis',on(0,-4,32),on(0,4,32),4.65);
  cap('waist',on(1,0,35),on(1,0,42),5.65);
  cap('chest',on(1,-4.5,46,.45),on(1,4.5,46,.45),4.95);
  cap('back',on(1,-4.5,44.8,-2),on(1,4.5,44.8,-2),3.5);
  cap('neck',spine,chin,2.5);
  cap('head',on(3,0,55,.8),on(3,0,58,.8),2.03);
  for(let i=0;i<2;i++){
    const side=sides[i],j=firstBone(side),l=motion[i];
    const hip=on(0,side*4.15,HIP);
    const ankle=root(g,[l.x,ANKLE+l.y+footY[i],l.z]);
    const legYaw=g.yaw+hipTurn;
    const v=unit(sub(ankle,hip)), fwd=rotate([0,0,1],legYaw);
    const kink=unit(sub(fwd,mul(v,dot(v,fwd))));
    const len=Math.max(.1,length(sub(ankle,hip))),A=HIP-KNEE+.035,B=KNEE-ANKLE+.035;
    const split=clamp((A*A-B*B+len*len)/(2*len),0,A);
    const knee=add(add(hip,mul(v,split)),mul(kink,Math.sqrt(Math.max(0,A*A-split*split))));
    M[j]=limb(hip,knee,[4.15*side,HIP,0],HIP-KNEE,legYaw);
    M[j+1]=limb(knee,ankle,[4.15*side,KNEE,0],KNEE-ANKLE,legYaw);
    M[j+2]=matrix([4.15*side,ANKLE,0],ankle,legYaw+side*.057,l.roll,l.bank);
    const heel=on(j+2,4.15*side,1.35,-1.1),toe=on(j+2,4.15*side,1.35,5.4);
    const center=on(j+2,4.15*side,0,SOLE_Z);
    feet.push({heel,toe,center,yaw:legYaw+side*.057,side,flex:ease((l.y-.16)/1.48)*(.64+.36*ease((l.y-2)/7))});
    cap('foot'+i,heel,toe,2.71);
    cap('shin'+i,ankle,knee,3.04);
    cap('knee'+i,knee,middle(knee,hip,.17),3.45);
    cap('thigh'+i,middle(knee,hip,.2),hip,4.05);
    const shoulder=on(1,side*8.17,47.9);
    const pendulum=side*p*Math.cos(g.phase*TAU-.29)*drive;
    // Bring both forearms up into the expanding pressure front. Resolve
    // the same articulated pose for every lens, including the shadow rig.
    // At control hand-off brace is exactly zero, restoring the locomotor.
    const brace=g.brace||0;
    const sweep=pendulum*(.39+.32*sprint)-.135*p-.097*sprint-.38*side*g.stomp+.25*side*load*reach+(.164-.253*side)*unfold;
    const a=mix(sweep,.843+.074*side+.102*(1-unfold),brace);
    const flex=.15+.18*p+.54*sprint+.12*pendulum+.35*Math.abs(g.stomp)+.18*load+.326*unfold;
    const bend=mix(flex,.953-.088*side,brace);
    const swingYaw=trunkYaw+.32*hipTurn;
    const spread=mix(.92+p*.72+1.84*Math.abs(g.stomp)+.76*load+3.2*unfold,1.98,brace);
    const down=Math.sqrt(10.5**2-spread**2);
    const elbow=add(shoulder,rotate([side*spread,-down*Math.cos(a),down*Math.sin(a)],swingYaw));
    const crossBody=mix(.48,-2.16,brace),forearm=Math.sqrt(9.99**2+.48**2-crossBody**2);
    const wrist=add(elbow,rotate([side*crossBody,-forearm*Math.cos(a+bend),forearm*Math.sin(a+bend)],swingYaw));
    M[j+3]=limb(shoulder,elbow,[8.17*side,47.9,0],10.5,swingYaw);
    M[j+4]=limb(elbow,wrist,[8.17*side,37.4,0],10,swingYaw);
    M[j+5]=matrix([8.17*side,27.4,0],wrist,swingYaw+side*(.1+.19*p),-(a+bend)*.7+.09*pendulum);
    cap('shoulder'+i,shoulder,middle(shoulder,elbow,.27),2.96);
    cap('arm'+i,shoulder,elbow,2.03);
    cap('forearm'+i,elbow,wrist,1.69);
    cap('hand'+i,wrist,on(j+5,palm.x*side,palm.y,palm.z),palm.radius);
  }
  return {M,contacts,feet,grip,eye:on(3,0,57.18,3.12),hips,spine,crown:on(3,0,60,.58)};
}
export function newPose(x,y,z,yaw=0) {
  return {x,y,z,yaw,phase:0,pace:0,forward:1,strafe:0,stomp:0,feet:[0,0],run:false};
}
export function encodePose(g) {
  // Strike has six f32 fields, one u8 and one flag. Integers below 2^24
  // survive the transport exactly. Send the planted ankles, including
  // their terrain offsets, instead of recalculating them in the worker.
  const q=(a,m)=>Math.round(clamp(a,0,1)*m);
  const xy=(a,b,span=40)=>(q(.5+a/span,4000)*4096+q(.5+b/span,4000));
  const a=legMotion(g,0),b=legMotion(g,1);
  const sprint=g.sprint??+g.run;
  const back=g.forward<0?1:0;
  const tilt=packTilt(g.tilts);
  // The original three scalar stomp channels remain intact outside
  // reversals. A reversal carries a signed drive and, if Space was
  // pressed mid-stride, the phase of the same procedural stomp. Its 10-bit drive,
  // 13-bit time and side all fit exactly in a signed f32 integer.
  const drive=shoulderDrive(g),blend=drive!==(back?-1:1);
  const joint=blend?-(1+q(.5+.5*drive,1023)+
    1024*q((g.stompClock||0)/STOMP_END,8191)+(g.stompSide>0?8388608:0)):
    q(.5+.5*g.stomp,1022)+q(.5+.5*(g.reach||0),62)*1024+q(g.load||0,255)*65536;
  const wrapped=Math.atan2(Math.sin(g.yaw),Math.cos(g.yaw));
  return {tool:ACT.POSE,x:g.x,y:g.y,z:g.z,
    dx:q(.5+wrapped/TAU,16382)+q(.5+(g.hipTurn||0)/Math.PI,1022)*16384,
    dy:q(g.phase,4095)+q(g.pace,1023)*4096+back*4194304+(tilt?TILT_BIT:0),
    ...(tilt?{seed:tilt}:{}),
    dz:joint,
    // The solver bounds each support offset to +/-7.6 m. Tagged poses
    // can spend their vertical precision on that smaller interval.
    ox:xy(a.x,b.x),oy:xy(g.feet[0],g.feet[1],tilt?16:40),oz:xy(a.z,b.z),
    mat:128+q(sprint,127),alt:g.run};
}
export function decodePose(a) {
  const pair=(v,unit=.01)=>[(Math.floor(v/4096)-2000)*unit,(v%4096-2000)*unit];
  if(a.mat<128||a.mat>255)return {...newPose(a.x,a.y,a.z,a.dx),phase:a.dy,pace:a.dz,
    forward:a.ox,strafe:a.oy,stomp:a.oz,feet:pair(a.mat),run:a.alt};
  const x=pair(a.ox),z=pair(a.oz);
  const hipTurn=(Math.floor(a.dx/16384)/1022-.5)*Math.PI;
  const code=-a.dz-1;
  const action=code>=0?{drive:(code%1024)/511.5-1,stompClock:(Math.floor(code/1024)%8192)*STOMP_END/8191,stompSide:code>=8388608?1:-1}:
    {stomp:(a.dz%1024)/511-1,reach:Math.floor(a.dz/1024)%64/31-1,load:Math.floor(a.dz/65536)/255};
  if(code>=0)stompAt(action,action.stompClock,action.stompSide);
  return {x:a.x,y:a.y,z:a.z,yaw:(a.dx%16384/16382-.5)*TAU,phase:(a.dy%4096)/4095,
    pace:(Math.floor(a.dy/4096)%1024)/1023,forward:(a.dy&4194304)?-1:1,strafe:0,
    ...(a.dy&TILT_BIT?{tilts:unpackTilt(a.seed)}:{}),
    ...action,
    feet:pair(a.oy,(a.dy&TILT_BIT) ? .004 : .01),sprint:(a.mat-128)/127,hipTurn,run:a.alt,plants:x.map((v,i)=>({x:v,z:z[i]}))};
}
