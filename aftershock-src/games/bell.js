// A pair of spun steel throats. Machined surfaces are bound to the
// surviving steel saddle by the car's own world transform.
import {lathe} from './tube.js';
export function bellProfile(stock,at){
 const {turn,block}=lathe({vertex(x,y,z,nx,ny,nz,paint,edge){
  stock[at++]=x;stock[at++]=y;stock[at++]=z+.5;stock[at++]=paint;
  stock[at++]=nx;stock[at++]=ny;stock[at++]=nz;stock[at++]=edge;
 }},true);
 turn(0,0,[[0,.145],[.105,.169,1],[.119,.209,3,.31],[.141,.222,1,.58],
  [.186,.222,1],[.196,.213,3,.83],[.206,.182,1,.36],[.225,.178,1],[.234,.184,3,.52],
  [.254,.184,1,.51],[.261,.171,13],[.301,.156,13,.38],[.361,.169,3],[.428,.196,1,.51],
  [.434,.201,3,.62],[.452,.203,3,.17],[.461,.198,3,.89],[.462,.185,1,.78],
  [.454,.181,13,.39],[.404,.158,13],[.334,.125,1,.37],[.289,.096,3],[.28,.079,8,.29],
  [.278,.051,8],[.298,.038,1,.71],[.31,.021,3,.5],[.31,0]],1,32);
 for(let i=0;i<16;i++){
  const a=i*.3926990817;
  block(Math.cos(a)*.2,Math.sin(a)*.2,.196,.021,.021,.031,3,.72);
 }
 return at;
}
// All dimensions are in the original fabrication coordinates. Follow
// the displayed pose, including pitch, roll and the shutter interval.
export function outlets(s,a,visit){
 const q=s.status?.road?.run;
 if(!q&&s.status?.road?.parked){
  for(let side=-1;side<=1;side+=2)visit(15.138+.528*side,.716,54.045,0,0,1,0,null,side,-1);
  return;
 }
 if(!q||q.done>=0||!(s.bounds[4*q.id+3]>.1))return;
 const j=16*q.id;
 if(a[j+15]===0)return;
 const dy=.716,z=54.045;
 const heat=q.burn<0?.126*Math.min(1,q.speed/27):Math.max(0,Math.min(1,(39-q.burn)/22));
 for(let k=-1;k<=1;k+=2){
  const x=15.138+.528*k;
  visit(a[j]*x+a[j+4]*dy+a[j+8]*z+a[j+12],
   a[j+1]*x+a[j+5]*dy+a[j+9]*z+a[j+13],a[j+2]*x+a[j+6]*dy+a[j+10]*z+a[j+14],
   a[j+8],a[j+9],a[j+10],heat,q,k,j);
 }
}

// The Carillon already plays the countdown and the jump cue. Let the
// struck crowd answer the jump, from the first and third actual stuns.
// A clear jump with nobody in range should sound different from a hit.
export function bellReturn(mix,w,ear,yaw){
 const c=w.carillon,p=c?.pulse;
 if(!p||c.owner!==w.localId||p.result!=='jump'||!p.stunned.length)return;
 if(mix.bellStart!==p.start){mix.bellStart=p.start;mix.rings=0;}
 // The outgoing wave can catch more walkers after the landing. Bound
 // the cost even when the entire crowd is caught in one simulation tick.
 while(mix.rings<2&&p.stunned.length>mix.rings*2){
  const i=mix.rings++,id=p.stunned[i*2];
  const a=w.enemies.find(e=>e.id===id);
  if(!a)continue;
  const x=a.x-ear.x,z=a.z-ear.z,d=Math.max(1,Math.hypot(x,z));
  const pan=.83*(x*Math.cos(yaw)-z*Math.sin(yaw))/d;
  const at=Math.max(.01,(i?.19:.067)-(w.frame-p.at)*.05)+d/343;
  // E and B above the source's 329.63 Hz bronze, with a short inharmonic rim.
  const hz=i?987.77:659.26,gain=.106/(1+.06*d);
  mix.note('sine',hz*1.004,hz,gain,.46,at,pan);
  mix.note('sine',hz*2.73,hz*2.72,gain*.43,.105,at,pan);
 }
}
