// The hook changes velocity. Only the walking controller moves the
// player, including on release, during a vault and at a moving roof.
import {inCatch,haul,sign} from './first/avenue.js';
import {propel} from './games/kickoff.js';
import {catchLoad,hitchStep,whip} from './games/hitch.js';
import {state as s} from './state.js';
import {plant,limit,matter} from './solid/matter.js';
import {U,decodeRun} from './solid/runs.js';

let target=null,held=false,clipped=false,coast=false,grounded=0,age=0,assist=0,intoX=0,intoZ=0,carry=0;
const drive={vx:0,vy:0,vz:0};
const length=Math.hypot;
function ease(x){return x<=0?0:x>=1?1:x*x*(3-2*x);}
// Leave headroom for a moving roof within the crew's 104 m render limit.
const reach=96,standoff=1.15;
let boostWait=0,vaultLift=0,vaultRim=null,veer=0,scan=0,scanWait=0,scanTurn=0,scanTilt=0,nearby=null;
function event(name){
 s.hookState=name;s.hookPulse=(s.hookPulse||0)+1;age=0;
}
export function resetHook(){
 target=null;held=clipped=coast=false;grounded=age=assist=0;
 boostWait=vaultLift=veer=scan=scanWait=0;vaultRim=null;nearby=s.hookSight=null;s.grappleFlight=false;
 s.boostShot=s.stepOff=s.airRun=null;s.diveAt=-10;
 s.hitch=s.hitchRun=null;s.hookLine=null;s.hookState='idle';s.hookSpeed=0;
 if(s.hookPulse===undefined)s.hookPulse=0;
}
resetHook();
function drop(name){
 target=null;s.hookLine=null;coast=true;grounded=0;assist=vaultLift=veer=0;vaultRim=null;event(name);
}
// A cut and a newly released piece keep their original lattice
// coordinates. Track a point half a millimetre inside the struck face.
// This also distinguishes reused body numbers from the original roof.
function contains(piece,t){
 if(!piece)return false;
 const x=(t.u-t.nu*.0005)*U,y=(t.v-t.nv*.0005)*U,z=(t.w-t.nw*.0005)*U;
 const data=piece.raw;
 if(!data)return false;
 for(let i=0;i<data.length;i+=4){
  if((data[i+3]&127)!==t.mat)continue;
  const a=decodeRun(data,i);
  if(x>=a[0]&&x<=a[3]&&y>=a[1]&&y<=a[4]&&z>=a[2]&&z<=a[5])return true;
 }
 return false;
}
function follow(t,poses,id){
 const j=id*16;
 if(!(poses[j+15]>.5))return false;
 const x=t.u*poses[j]+t.v*poses[j+4]+t.w*poses[j+8]+poses[j+12];
 const y=t.u*poses[j+1]+t.v*poses[j+5]+t.w*poses[j+9]+poses[j+13];
 const z=t.u*poses[j+2]+t.v*poses[j+6]+t.w*poses[j+10]+poses[j+14];
 if(!Number.isFinite(x+y+z)||(x-t.x)**2+(y-t.y)**2+(z-t.z)**2>(id===t.id?64:4))return false;
 t.x=x;t.y=y;t.z=z;t.id=id;
 t.nx=t.nu*poses[j]+t.nv*poses[j+4]+t.nw*poses[j+8];
 t.ny=t.nu*poses[j+1]+t.nv*poses[j+5]+t.nw*poses[j+9];
 t.nz=t.nu*poses[j+2]+t.nv*poses[j+6]+t.nw*poses[j+10];
 return true;
}
function intact(t,grid,poses,aim){
 if(t.bed){
  const h=aim(t.x+.04*t.nx,t.y+.04*t.ny,t.z+.04*t.nz,-t.nx,-t.ny,-t.nz,.06);
  return h?.bed&&Math.abs(h.d-.04)<.012;
 }
 const now=t.id?s.parts.get(t.id):grid.parts?.get(t.owner);
 if(now&&(now===t.piece||contains(now,t))){
  t.piece=now;return !t.id||follow(t,poses,t.id);
 }
 if(!t.id&&!grid.parts){
  const p=grid.at(t.u-t.nu*.0005,t.v-t.nv*.0005,t.w-t.nw*.0005);
  if(p&&p.owner===t.owner&&p.a[6]===t.mat)return true;
 }
 // Rebind only on topology changes, and only if a nearby fragment
 // still owns this exact sample. Don't jump to the wall behind a hole.
 for(const piece of s.parts.values()){
  const k=piece.id*4,b=s.bounds,r=b[k+3];
  if(!r||(b[k]-t.x)**2+(b[k+1]-t.y)**2+(b[k+2]-t.z)**2>(r+2)**2)continue;
  if(contains(piece,t)&&follow(t,poses,piece.id)){t.piece=piece;return true;}
 }
 return false;
}
// Start just below the sight for a shot skimming a parapet. All samples
// are first-hit rays from the eye, never offsets through a foreground wall.
const cone=[[0,-.013],[0,-.032],[0,-.055],[-.022,0],[.022,0],[0,.022],
 [-.037,-.037],[.037,-.037],[-.052,0],[.052,0],[0,.052],[-.037,.037],[.037,.037]];
// Revisit the lower edge between pairs of peripheral samples. Even
// midway through a sky scan a roof is at most three probes away.
const sweep=[0,1,2,3,4,2,5,6,2,7,8,2,9,10,2,11,12,2];
function coneScale(){return (s.touch.hook||typeof pointer!=='undefined'&&pointer.touch)?1.22:1;}
function usable(h){
 return h&&h.d>=standoff&&h.d<=reach&&Number.isFinite(h.d)&&h.m>0&&matter[h.m]&&!plant(h.m)&&
  Number.isFinite(h.nx+h.ny+h.nz)&&h.nx*h.nx+h.ny*h.ny+h.nz*h.nz>.25&&(!h.id||s.parts.has(h.id));
}
function sample(p,turn,tilt,aim,i,scale){
 const side=cone[i][0]*scale,up=cone[i][1]*scale;
 const k=Math.sin(turn),c=Math.cos(turn),sp=Math.sin(tilt),cp=Math.cos(tilt);
 const m=1/Math.sqrt(1+side*side+up*up),ahead=cp-sp*up;
 const dx=(c*side-k*ahead)*m,dy=(sp+cp*up)*m,dz=(-k*side-c*ahead)*m;
 const h=aim(p.x,p.y+s.eye,p.z,dx,dy,dz,reach+.001);
 // A low sample on an empty horizon can find the player's own street.
 // Ground shots should be deliberate, not magnetic.
 if(!usable(h)||h.ny>.7&&Math.abs(s.eye+dy*h.d)<.35)return null;
 // A coarse downward ray can land metres below a distant parapet.
 // Refine on that same fixed face, just inside its upper edge. Never
 // use the bounds of a moving part (those are in its local frame).
 if(up<0&&h.a&&!h.id&&Math.abs(h.ny)<.35){
  const y=h.a[4]/U-.055-p.y-s.eye,d=Math.hypot(dx*h.d,y,dz*h.d);
  if(y>dy*h.d+.045&&y/d<sp&&d<=reach){
   const u=dx*h.d/d,v=y/d,w=dz*h.d/d;
   const edge=aim(p.x,p.y+s.eye,p.z,u,v,w,d+.01);
   if(usable(edge)&&edge.owner===h.owner&&!edge.id&&Math.abs(edge.d-d)<.012)
    return lock(p,turn,tilt,edge,u,v,w,i);
  }
 }
 return lock(p,turn,tilt,h,dx,dy,dz,i);
}
function lock(p,turn,tilt,h,dx,dy,dz,i){
 return {h,dx,dy,dz,i,d:h.d,turn,tilt,x:p.x,y:p.y+s.eye,z:p.z,
  point:[p.x+dx*h.d,p.y+s.eye+dy*h.d,p.z+dz*h.d]};
}
// Keep a skimming shot on the indicated spot through a little hand
// tremor. Recheck visibility from the current eye, including on press.
function retain(p,turn,tilt,aim,scale){
 const n=nearby;
 if(!n||n.h.id||Math.abs(turn-n.turn)+Math.abs(tilt-n.tilt)>.011*scale)return null;
 const x=n.point[0]-p.x,y=n.point[1]-p.y-s.eye,z=n.point[2]-p.z,d=length(x,y,z);
 const forward=y*Math.sin(tilt)-(x*Math.sin(turn)+z*Math.cos(turn))*Math.cos(tilt);
 if(d<standoff||d>reach||forward<d*(1-.002*scale*scale))return null;
 const h=aim(p.x,p.y+s.eye,p.z,x/d,y/d,z/d,d+.012);
 if(!usable(h)||h.id||h.owner!==n.h.owner||Math.abs(h.d-d)>.012)return null;
 n.h=h;n.d=h.d;n.dx=x/d;n.dy=y/d;n.dz=z/d;
 n.x=p.x;n.y=p.y+s.eye;n.z=p.z;
 return n;
}
// The existing weapon pick supplies the common case for free. Spread
// the sky search across frames. A cast always rechecks live geometry.
export function hookSight(h,p,turn,tilt,aim,dt){
 if(held)return null;
 if(h&&h.d<=reach){
  nearby=null;scan=scanWait=0;
  return usable(h)?h:null;
 }
 const scale=coneScale();
 // A flick onto another roof should start down the centre, independent
 // of which side of the last roof was being searched.
 if(Math.abs(scanTurn-turn)+Math.abs(scanTilt-tilt)>.08*scale){
  nearby=null;scan=scanWait=0;
 }
 scanTurn=turn;scanTilt=tilt;
 if(nearby&&(Math.abs(nearby.turn-turn)+Math.abs(nearby.tilt-tilt)>.011*scale||
    (p.x-nearby.x)**2+(p.y+s.eye-nearby.y)**2+(p.z-nearby.z)**2>.0625))scanWait=0;
 scanWait-=dt;
 if(scanWait<=0){
  const i=nearby?.i??sweep[scan];
  nearby=retain(p,turn,tilt,aim,scale)||sample(p,turn,tilt,aim,i,scale);
  if(!nearby)scan=(scan+1)%sweep.length;
  scanWait=nearby?.056:sweep[scan]<3?.014:.032;
 }
 return nearby;
}
function cast(p,turn,tilt,aim,grid,poses,ground){
 const cp=Math.cos(tilt);
 let dx=-Math.sin(turn)*cp,dy=Math.sin(tilt),dz=-Math.cos(turn)*cp;
 if(s.lesson?.phase==='hook'){
  const u=sign[0]-p.x,v=sign[1]-p.y-s.eye,w=sign[2]-p.z,d=length(u,v,w);
  if(d>3&&(u*dx+v*dy+w*dz)/d>.996){dx=u/d;dy=v/d;dz=w/d;}
 }
 let h=aim(p.x,p.y+s.eye,p.z,dx,dy,dz,reach+.001);
 if(!s.lesson&&(!h||h.d>reach)){
  const scale=coneScale();
  let hit=retain(p,turn,tilt,aim,scale);
  for(let i=0;!hit&&i<cone.length;i++)hit=sample(p,turn,tilt,aim,i,scale);
  if(hit)({h,dx,dy,dz}=hit);
 }
 nearby=null;scan=scanWait=0;
 if(!usable(h)||h.id&&!(poses[h.id*16+15]>.5)){
  s.hookMiss=h&&h.d<standoff?'Too close':h&&h.d<=reach?'No grip':'No anchor within '+reach+' m';
  event('miss');return false;
 }
 const id=h.id||0,x=p.x+dx*h.d,y=p.y+s.eye+dy*h.d,z=p.z+dz*h.d;
 const norm=length(h.nx,h.ny,h.nz);
 const nx=h.nx/norm,ny=h.ny/norm,nz=h.nz/norm;
 const t=target={id,x,y,z,nx,ny,nz,u:x,v:y,w:z,nu:nx,nv:ny,nw:nz,owner:h.owner,mat:h.m,bed:h.bed,
  piece:id?s.parts.get(id):grid.parts?.get(h.owner),rope:h.d,time:0,probe:0,avx:0,avy:0,avz:0,
  spool:0,swing:0,lift:ground&&dy>-.16,thumb:!!s.touch.jump};
 if(!id&&s.lesson&&inCatch(x,y,z))t.catchSign=true;
 if(id){
  const j=id*16,a=x-poses[j+12],b=y-poses[j+13],c=z-poses[j+14];
  const local=(i,x,y,z)=>x*poses[i]+y*poses[i+1]+z*poses[i+2];
  t.u=local(j,a,b,c);t.v=local(j+4,a,b,c);t.w=local(j+8,a,b,c);
  t.nu=local(j,nx,ny,nz);t.nv=local(j+4,nx,ny,nz);t.nw=local(j+8,nx,ny,nz);
 }
 s.hookLine={ax:p.x,ay:p.y+s.eye,az:p.z,bx:x,by:y,bz:z,bnx:nx,bny:ny,bnz:nz,
  tension:0,slack:0,age:0,flight:Math.min(.092,.028+h.d*.00088)};
 s.stepOff=null;s.grappleFlight=!t.catchSign;
 coast=false;assist=0;event('reel');return true;
}
// Look behind the lip for a real walkable top with space for a
// standing player. The kick is ballistic and never sets a position.
function vault(t,p,aim,v){
 const x=t.x-p.x,z=t.z-p.z,d=length(x,z),rise=t.y-p.y;
 if(t.probe>0||d>8||d<.16||rise<.09||rise>5.8||v.vy< -6)return false;
 // A fast pull can cross the last half metre between regular probes.
 t.probe=rise>5.35&&v.vy>6?.015:.045;
 const a=x/d,b=z/d,near=Math.min(d+1.02,4.15);
 // A slate eave can reach the boots well before the ridge reaches the
 // eye. Find the actual supporting wall, including a sill below glass.
 let face=aim(p.x,p.y+Math.min(.78,rise*.46),p.z,a,0,b,near);
 if(!face&&rise>.48)face=aim(p.x,p.y+.16,p.z,a,0,b,near);
 if(!face||face.d<.08||plant(face.m))return false;
 const X=p.x+a*(face.d+.62),Z=p.z+b*(face.d+.62),y=t.y+3.3;
 const floor=aim(X,y,Z,0,-1,0,4.85);
 if(!floor||floor.ny<.67||plant(floor.m)||floor.d<.05)return false;
 const top=y-floor.d;
 // A parapet stands proud of its roof. Clear the rim as well as the
 // landing. For a recessed catch, require continuing roof behind it.
 const inset=d-face.d;
 if(inset>1.1){
  const back=aim(X+a*.8,top+.86,Z+b*.8,0,-1,0,1.52);
  if(!back||back.d<.05||back.ny<.67||plant(back.m))return false;
 }
 let up=(inset>1.1?top:Math.max(top,t.y))-p.y;
 if(up<.12||up>5.8||aim(X,top+.046,Z,0,1,0,1.85))return false;
 // A cornice can project beyond the wall and stand above the landing.
 // Probe its outer edge before committing to the inward part of the arc.
 const edge=Math.max(.05,face.d-.22);
 const lip=!t.id&&!face.id&&!floor.id&&aim(p.x+a*edge,y,p.z+b*edge,0,-1,0,4.85);
 const rim=lip&&!lip.id&&lip.d>.05&&lip.ny>=.67&&!plant(lip.m)?y-lip.d:null;
 const overhang=rim!==null&&rim>=top-.1&&rim<=top+1.2&&(inset<-.12||rim>top+.12);
 // Only vault an underside when it belongs to a shallow, exposed lip.
 if(t.ny<-.35&&(!overhang||rim<t.y||rim-t.y>1.1||inset>=-.12))return false;
 if(!overhang&&rise>5.6)return false;
 if(overhang){
  up=Math.max(up,rim-p.y);
  if(up>6.6)return false;
 }
 // A clear centre ray can still leave a shoulder caught on a branch
 // or projecting cornice. Only bias toward a verified adjacent landing.
 const clear=(side,y=p.y+up)=>{
  const x=p.x-b*side,z=p.z+a*side;
  return !aim(x,y+.54,z,a,0,b,face.d+.2)&&!aim(x,y+1.4,z,a,0,b,face.d+.2);
 };
 const right=clear(.21),left=clear(-.21);
 let avoid=0;
 if(right!==left){
  const side=right?.78:-.78;
  const x=X-b*side,z=Z+a*side,foot=aim(x,top+1.6,z,0,-1,0,2.24);
  if(foot&&foot.d>.05&&foot.ny>=.67&&!plant(foot.m)){
   const landing=top+1.6-foot.d;
   if(landing-p.y<=5.8&&clear(side,landing)&&!aim(x,landing+.046,z,0,1,0,1.85)){
    avoid=side;up=Math.max(up,landing-p.y);
   }
  }
 }
 if(aim(p.x,p.y+s.eye,p.z,0,1,0,up+1.88-s.eye))return false;
 // Turn some of the closing speed into lift and keep enough drive
 // to clear the edge after the wall has stopped the inward component.
 const inward=Math.max(0,a*v.vx+b*v.vz);
 drop('vault');assist=.54+up*.093;intoX=a;intoZ=b;veer=avoid*3.8;
 vaultRim=overhang?rim:null;
 carry=limit(4+.13*inward,5,7);
 // Spend the remaining climb impulse over the next few swept steps.
 // Compensate for gravity during that ramp without resetting velocity.
 const lift=Math.max(0,Math.sqrt(32*(up+.6))-v.vy);
 vaultLift=lift+Math.min(1.35,lift*.1);
 return true;
}
function coastStep(v,dt,ground,wx,wz,amount,y){
 if(ground&&v.vy<=0)grounded+=dt;else grounded=0;
 if(grounded>.42||grounded>.1&&length(v.vx,v.vz)<6){
  coast=s.grappleFlight=false;assist=0;s.hookState='idle';s.hookSpeed=0;return null;
 }
 // Retain tangential speed through release, with air steering and
 // a short skid. A vault keeps driving inward while the lip passes.
 if(s.grappleFlight){
  // Leave the release sample untouched. Blend from ballistic travel to
  // a short skid, then hand the feet back to ordinary walking.
  const skid=limit((grounded-.035)*5,0,1);
  const drag=Math.exp(-dt*(.066+skid*9));
  const steer=dt*(10*limit((36-v.vx*wx-v.vz*wz)/9,0,1)+skid*31);
  if(age>0){v.vx=v.vx*drag+wx*steer;v.vz=v.vz*drag+wz*steer;}
 }else{
  const drag=Math.exp(-dt*(grounded>.058?2.9:.15));
  v.vx=v.vx*drag+wx*dt*(ground?14:8);v.vz=v.vz*drag+wz*dt*(ground?14:8);
 }
 if(assist>0){
  const lift=Math.min(vaultLift,dt*106);
  v.vy+=lift;vaultLift-=lift;
  // Bleed the surplus closing speed during the climb. A boot just
  // clearing the rim should carry as far as one that grazed the wall.
  if(vaultRim!==null&&(y>=vaultRim||v.vy<=0))vaultRim=null;
  const climb=vaultRim!==null;
  const push=limit((climb?0:carry)-v.vx*intoX-v.vz*intoZ,-(climb?180:46)*dt,60*dt);
  v.vx+=intoX*push;v.vz+=intoZ*push;assist-=dt;
  if(veer){
   const across=limit(veer-v.vz*intoX+v.vx*intoZ,-dt*32,dt*32);
   v.vx-=intoZ*across;v.vz+=intoX*across;veer*=Math.exp(-dt*3.8);
  }
 }
 if(grounded>.08&&amount>.3&&v.vx*wx+v.vz*wz<0)grounded+=dt;
 return v;
}
// Consume the edge before the walker's landing buffer or the rocket's
// double-jump recognizer sees it. A held thumb from takeoff isn't an edge.
export function hookJump(pressed,thumb){
 if(!target||s.lesson)return false;
 target.jump=pressed||thumb&&!target.thumb;
 target.thumb=!!thumb;
 return true;
}
function launch(v,boost){
 if(boost){
  const speed=length(v.vx,v.vz),apex=1-limit(Math.abs(v.vy)/9,0,1);
  // Kick along the actual flight path, even looking back at the hook.
  // Timing it at the crest buys the most height and horizontal carry.
  const gain=1+Math.min(.23,(2.3+1.8*apex)/Math.max(1,speed),Math.max(0,37-speed)/Math.max(1,speed));
  v.vx*=gain;v.vz*=gain;
  v.vy+=Math.min(Math.max(0,23-v.vy),4.3+3*apex);
  boostWait=.48;
 }
 drop('launch');
}
function reel(t,line,v,dt,d,u,w,q,wx,wz,f,r){
 const incoming=length(v.vx,v.vy,v.vz);
 // A/D or pulling back eases off the clutch. Drive only in the tangent
 // plane, so steering into the wall doesn't add a second winch.
 const lean=ease((Math.max(Math.abs(r),-f)-.10)/.84);
 // Once committed, let the player coast through a full pendulum arc
 // with a neutral stick. Pressing forward winds back into a zip.
 const free=t.swing>.7&&f<.2;
 t.swing+=((free?1:lean)-t.swing)*(1-Math.exp(-dt*14));
 const zip=1-t.swing,along=wx*u+wz*q;
 const steer=dt*23*ease((f*f+r*r-.0025)/.012)*limit((35-wx*v.vx-wz*v.vz)/10,0,1);
 v.vx+=steer*(wx-u*along);v.vy-=steer*w*along;v.vz+=steer*(wz-q*along);
 const bite=ease((t.time-.5*dt-.65*line.flight)/.142);
 // Spring off the ground over several samples. Do not overwrite a
 // jump, a fall, or velocity inherited from a moving deck.
 if(t.lift&&t.time-dt<.24){
  // Integrate the launch pulse over the frame, including its last
  // fraction on a slow display.
  const k=Math.PI/.24,area=(Math.cos(k*(t.time-dt))-Math.cos(k*Math.min(t.time,.24)))/k;
  v.vy+=area*(42+16*t.swing)*(1-.45*Math.max(0,w));
 }
 const x=v.vx-t.avx,y=v.vy-t.avy,z=v.vz-t.avz;
 const closing=x*u+y*w+z*q,side2=Math.max(0,x*x+y*y+z*z-closing*closing);
 // Reserve half a step of travel. A single braking curve approaches
 // constant deceleration at speed and an exponential stop at the pin.
 const left=Math.max(0,d-standoff),room=Math.max(0,left-.5*dt*Math.max(0,closing));
 const approach=Math.sqrt(49+112*room)-7;
 const rate=Math.min(approach,28*zip+1.35*lean*t.swing);
 // A powered zip carries the harness over street furniture. Fade the
 // lift near the wall and give a pendulum its full gravity after takeoff.
 const sail=zip*15.5+t.swing*(t.lift?6*limit((.95-t.time)*3,0,1):0);
 const support=sail*dt*bite*ease(left*.45)*ease((w+.32)*5);
 // Without alignment, conserving angular momentum as a zip winds
 // down to one metre whips the player around the anchor. Leave the
 // clutch open on a swing, including the instant the stick moves.
 const align=Math.min(dt*48/Math.sqrt(Math.max(1,side2)),
  1-Math.exp(-dt*zip*(1-lean)*bite*(1.1+1.45*Math.max(0,closing)/Math.max(1.5,d)+4*ease(1-left*.4))));
 v.vx-=support*w*u+align*(x-closing*u);
 v.vy+=support*(1-w*w)-align*(y-closing*w);
 v.vz-=support*w*q+align*(z-closing*q);
 // Catch an incoming zip at its existing radial speed. Starting the
 // motor from rest here would pay out slack on every rooftop transfer.
 if(t.time===dt)t.spool=limit(closing,0,rate);
 t.spool+=limit(rate-t.spool,-78*dt,(15+54*bite)*dt);
 const stretch=d-t.rope;
 // A slack line can only take up cable. On a loaded arc, replace the
 // radial speed spent turning (v²/r) and the radial part of gravity.
 const taut=ease(1+stretch*9);
 const motor=Math.min(approach,28,t.spool+limit(7*stretch,-9,4));
 const turn=side2/Math.max(1.5,d);
 const pull=(motor-closing)*(1-Math.exp(-dt*15))+(turn+16*w)*dt;
 const tension=taut*limit(pull,0,dt*(18+54*bite+Math.min(112,turn)));
 // Ease just the approach to a head-on stop. The transverse component
 // and a free swing past the anchor must survive the closest approach.
 const brake=zip*limit((closing-approach)*(1-Math.exp(-dt*29)),0,58*dt);
 const impulse=tension-brake;
 v.vx+=u*impulse;v.vy+=w*impulse;v.vz+=q*impulse;
 // Limit new motor energy without deleting a fast deck or blast launch.
 const speed=length(v.vx,v.vy,v.vz),cap=Math.max(36,incoming);
 if(speed>cap){const k=cap/speed;v.vx*=k;v.vy*=k;v.vz*=k;}
 const wind=Math.max(t.spool,zip*Math.min(32,closing+impulse));
 t.rope=Math.max(Math.min(standoff,d),d-1.2,Math.min(d+.55,t.rope)-(wind+Math.max(0,-stretch)*6)*dt);
 const load=limit((tension+.42*brake)/Math.max(.0001,dt*62)+taut*bite*(.18+.15*zip),0,1);
 line.tension+=(load-line.tension)*(1-Math.exp(-dt*(load>line.tension?26:13)));
 line.slack+=(Math.max(0,-stretch)-line.slack)*(1-Math.exp(-dt*(stretch<0?17:36)));
 const swinging=s.hookState==='swing';
 s.hookState=t.swing>(swinging?.26:.36)||side2>(swinging?81:121)&&closing*closing<side2*(swinging?.55:.36)?'swing':'reel';
}
function unlink(p,t,reason){
 s.hitch=null;
 if(t.live){
  s.hitchRun={x:t.ox,y:t.oy,z:t.oz,peak:t.peak,d:Math.hypot(p.x-t.ox,p.z-t.oz),age:0,epoch:t.epoch};
  drop(reason==='snag'?'break':'launch');
 }else{
  s.hookLine=null;event('idle');
 }
}
export function hookStep(a,p,dt,turn,tilt,vx,vy,vz,ground,aim,grid,poses){
 // A toggle belongs to the actual anchor. If a wall breaks, a vault
 // completes or a cast misses, there's no hidden pressed state to clear.
 // Hauling a sling load and touch/controller holds are still momentary.
 const tap=a.toggleGrapple&&!s.hitch&&!(s.tool===9&&s.carrying)&&!s.touch.hook;
 const down=target?.tap?!a.hook?.pressed:tap?!!a.hook?.pressed:!!(a.hook===true||a.hook?.held||a.hook?.pressed||s.touch.hook);
 if(s.fly||s.syncing||s.playing){
  if(target||coast||held||s.hookState!=='idle')resetHook();
  return null;
 }
 if(s.boostShot){
  drive.vx=vx;drive.vy=vy;drive.vz=vz;
  if(propel(s,p,drive,aim)){
   vx=drive.vx;vy=drive.vy;vz=drive.vz;
   if(!target){s.grappleFlight=false;drop('launch');}
  }
 }
 // A release edge is not guaranteed between the failure of an
 // anchor and the player's next tap. Honor the new press immediately.
 const fresh=down&&!target&&(!!a.hook?.pressed||!tap&&!held);
 held=down;age+=dt;boostWait=Math.max(0,boostWait-dt);
 if(s.hookState==='miss'&&age>.36)s.hookState=coast?'launch':'idle';
 if(target&&!down&&!target.jump)drop('launch');
 // Grappling while lifting clips onto this load, including the lead car in
 // a volley. Keep ordinary grappling available before and after it.
 const want=down&&!target&&s.tool===9&&s.carrying&&s.rail<0&&!s.driving&&!s.onboard;
 if(!down||!s.hitch&&!s.carrying)clipped=false;
 if(!s.hitch&&want&&!clipped){
  s.hitch=catchLoad(s,p);
  if(s.hitch){s.hitchRun=null;coast=s.grappleFlight=false;}
 }
 if(s.hitch){
  const t=s.hitch,v=drive;
  v.vx=vx;v.vy=vy;v.vz=vz;
  const f=a.move.forward,r=a.move.right,n=Math.max(1,length(f,r));
  const c=Math.cos(turn),k=Math.sin(turn);
  const state=down?hitchStep(s,t,p,v,dt,aim,(c*r-k*f)/n,(-k*r-c*f)/n):'release';
  if(state==='tow'){s.hookState='swing';return v;}
  if(state==='ready'){
   if(!clipped){event('reel');clipped=true;}
   s.hookSpeed=0;return null;
  }
  if(state==='cut'&&down){
   whip(s,t,p,v,length(f,r));vx=v.vx;vy=v.vy;vz=v.vz;
  }
  unlink(p,t,state);
 }
 if(s.hitchRun){
  const run=s.hitchRun;
  run.age+=dt;
  if(run.age>2.85||s.resetTick!==run.epoch)s.hitchRun=null;
  else if(coast)run.d=Math.max(run.d,Math.hypot(p.x-run.x,p.z-run.z));
 }
 if(fresh&&!want){
  s.hitchRun=null;
  if(cast(p,turn,tilt,aim,grid,poses,ground)&&tap)target.tap=s.hookLine.tap=true;
 }
 if(!target&&!coast){
  if(age>.36)s.hookState='idle';
  return null;
 }
 const v=drive;v.vx=vx;v.vy=vy;v.vz=vz;
 const f=a.move.forward,r=a.move.right,n=Math.max(1,length(f,r));
 const c=Math.cos(turn),k=Math.sin(turn),wx=(c*r-k*f)/n,wz=(-k*r-c*f)/n;
 const t=target;
 if(t){
  const x=t.x,y=t.y,z=t.z;
  // The local line can disappear while the anchor is still held.
  // Use the same release and momentum as a broken attachment.
  const line=s.hookLine;
  if(!line||!intact(t,grid,poses,aim))drop('break');
  else{
   const dx=t.x-p.x,dy=t.y-p.y-s.eye,dz=t.z-p.z;
   const d=Math.max(.001,length(dx,dy,dz)),u=dx/d,w=dy/d,q=dz/d;
   // A shallow bevel on the anchor can graze the grapple head as the
   // angle steepens. Any separate obstacle still cuts the line.
   const block=d>.24&&aim(p.x,p.y+s.eye,p.z,u,w,q,d-.085);
   const bevel=block&&!t.id&&!block.id&&t.owner!=null&&block.owner===t.owner&&w>0&&d-block.d<.21;
   if(d>103||block&&!bevel)drop('break');
   else{
    const blend=1-Math.exp(-dt*16),inv=1/Math.max(.004,dt);
    t.avx+=(limit((t.x-x)*inv,-36,36)-t.avx)*blend;
    t.avy+=(limit((t.y-y)*inv,-36,36)-t.avy)*blend;
    t.avz+=(limit((t.z-z)*inv,-36,36)-t.avz)*blend;
    t.time+=dt;t.probe-=dt;
    line.age=t.time;line.bx=t.x;line.by=t.y;line.bz=t.z;
    line.bnx=t.nx;line.bny=t.ny;line.bnz=t.nz;
    if(t.catchSign){
     if(haul(t,p,v,dt,line))drop('vault');
     return v;
    }
    line.canBoost=t.time>=.09&&boostWait<=0&&!s.lesson;
    if(t.jump)launch(v,line.canBoost);
    else if(t.time<.08||t.swing>.62||Math.abs(r)>.48||f<-.35||!vault(t,p,aim,v)){
     reel(t,line,v,dt,d,u,w,q,wx,wz,f,r);
     return v;
    }
   }
  }
 }
 return coastStep(v,dt,ground||p.y<=-1.539,wx,wz,length(wx,wz),p.y);
}
export function finishHook(p,vx,vy,vz){
 if(!target&&!coast&&!s.hitch)return;
 if(s.hookLine){
  s.hookLine.ax=p.x;s.hookLine.ay=p.y+s.eye;s.hookLine.az=p.z;
 }
 s.hookSpeed=length(vx,vy,vz);
}
