// R6 stasisFrost. Only the actor drawing pass submits visible non-trace poses.
import {Matrix4} from "./joints.js";
import {placement} from '../visual/placement.js';
const poses=new Float32Array(36*6*16);
export const iceBytes=new Uint8Array(poses.buffer);
let display=null,count=0,space=1,bank=-1,stamp=0,slip=0;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));

// Outbreak heads.hairFall, sampled at the jacket clasp. Translation
// drags both tails together, yaw lifts opposite edges. The three spare
// components of the affine row travel with the existing harness pose.
export function coatSwing(){
  let owner,ready;
  const prev={stamp:0,x:0,z:0,fx:0,fz:0,dx:0,dz:0,spin:0,u:0,v:0,w:0,sway:0,depth:0,twist:0};
  return (actor,t,m,peal=0,pull=0)=>{
    if(!actor){
      owner=null;
      if(m)m[3]=m[7]=m[11]=0;
      return;
    }
    const px=m[12]-.123*m[4]+.181*m[8],pz=m[14]-.123*m[6]+.181*m[10];
    const dt=t-prev.stamp;
    if(actor!==owner||dt<0||dt>.13||Math.abs(px-prev.x)+Math.abs(pz-prev.z)>1.24){
      owner=actor;ready=false;
      prev.dx=prev.dz=prev.spin=prev.u=prev.v=prev.w=prev.sway=prev.depth=prev.twist=0;
    }else if(dt>.0001){
      const vx=(px-prev.x)/dt,vz=(pz-prev.z)/dt,turn=clamp((m[8]*prev.fz-m[10]*prev.fx)/dt,-8,8);
      if(ready){
        // Last Light's long cut. The exact spring step keeps its
        // damping through a frame-rate change or a missed draw.
        const fade=Math.exp(-7*dt),a=fade*Math.cos(13*dt),b=fade*Math.sin(13*dt)/13;
        const hold=a-7*b,carry=a+7*b,gain=218*b;
        const du=prev.u+.91*clamp(prev.dx-vx,-1.05,1.05),dv=prev.v+.91*clamp(prev.dz-vz,-1.05,1.05);
        const dw=prev.w+1.14*clamp(prev.spin-turn,-4,4)-7*turn*dt;
        prev.u=hold*du-gain*prev.sway;prev.v=hold*dv-gain*prev.depth;prev.w=hold*dw-gain*prev.twist;
        prev.sway=carry*prev.sway+b*du;prev.depth=carry*prev.depth+b*dv;prev.twist=carry*prev.twist+b*dw;
      }
      prev.dx=vx;prev.dz=vz;prev.spin=turn;ready=true;
    }
    if(dt>.0001||!ready){prev.x=px;prev.z=pz;prev.fx=m[8];prev.fz=m[10];prev.stamp=t;}
    const ax=prev.sway-.0048*prev.dx,az=prev.depth-.0048*prev.dz;
    // A single toll tugs the opposite edge. The chord lifts both ends.
    // Apply the measured swing once to the pose, outside the integrator.
    // Repeated draws of a held note must never accumulate a second kick.
    m[3]=clamp(ax*m[0]+az*m[2]-.026*m[1]-.032*pull,-.047,.047);
    m[11]=clamp(prev.twist+.15*pull,-.16,.16);
    // The widest free pleat is 13.6 cm off centre. Hold its inside
    // edge against the coat even on a hard pivot into the recoil.
    m[7]=clamp(ax*m[8]+az*m[10]-.052*m[9]+.042*peal,.136*Math.abs(m[11]),.075);
  };
}

export function beginIce(world,coverage=1){
  // Keep the ownership check on the original tick. Fill the intervening
  // draws of the 360 ms release without running ahead of a held sample.
  const now=typeof time==='undefined'?world.time:time.now;
  if(bank!==world.time||now<stamp)stamp=now;
  slip=Math.min(.049,now-stamp);
  count=0;bank=world.time;space=coverage;
}
function cluster(a,n,m,x,y,z,dx,dy,dz,s,delay,left,frames,arm){
  const fall=Math.max(0,.55-left-delay+slip);
  if(fall>=.36)return;
  const grow=.68+.32*ease((bank+slip-a.iceStart-delay*.28)/.145);
  const q=s*grow*(1-ease((fall-.105)/.255)),j=16*count++;
  const bit=1<<n;
  if(!fall||!(a.iceFree&bit)){
    // Shortest rotation from +Y into the needle, composed directly
    // with the shirt. Every authored direction has a lateral component.
    const inv=1/Math.sqrt(dx*dx+dy*dy+dz*dz);
    dx*=inv;dy*=inv;dz*=inv;
    const f=1/(1+dy),xx=1-dx*dx*f,xz=-dx*dz*f,zz=1-dz*dz*f;
    const out=fall?(a.iceLaunch??=new Float32Array(6*16)):poses;
    const start=fall?16*n:j,r=fall?1:q;
    for(let i=0;i<3;i++){
      const right=m[i],up=m[i+4],front=m[i+8],k=start+i;
      out[k]=r*(right*xx-up*dx+front*xz);
      out[k+4]=r*grow*(right*dx+up*dy+front*dz);
      out[k+8]=r*(right*xz-up*dz+front*zz);
      // The rear shard catches on the actual sleeve as the elbow
      // pumps or braces. The fitted wardrobe supplies only the yoke.
      out[k+12]=frames?frames[arm+12+i]-.064*frames[arm+4+i]+right*x+front*z:
        m[12+i]+right*x+up*y+front*z;
    }
    if(!fall){
      poses[j+3]=poses[j+7]=poses[j+11]=0;poses[j+15]=1;
      return;
    }
    a.iceFree|=bit;
  }
  // Free crystals keep their launch frame through a turn or recoil.
  // A bounded half-angle gives the two sleeves opposite tumbles.
  const src=a.iceLaunch,h=(dx>0?-3.2:3.2)*fall,d=q/(1+h*h);
  const c=(1-h*h)*d,b=2*h*d;
  for(let i=0;i<3;i++){
    const k=n*16+i;
    poses[j+i]=c*src[k]+b*src[k+4];
    poses[j+4+i]=c*src[k+4]-b*src[k];
    poses[j+8+i]=q*src[k+8];
    poses[j+12+i]=src[k+12]+.29*fall*src[k+4];
  }
  poses[j+13]-=4.9*fall*fall;
  poses[j+3]=poses[j+7]=poses[j+11]=0;poses[j+15]=1;
}
export function fitIce(a,pose,frames,j=0){
  if(a.dead||a.repulse||!(a.frozenUntil>bank)||count+6>36*6)return;
  // Ice pickups hold for 1.15 s and field pulses for 2.5 s. Date
  // crystal growth only once, including when a second hold overlaps.
  const left=a.frozenUntil-bank;
  if(!(a.iceEnd>=bank)||!(a.iceStart<=bank)||a.iceSample>bank){
    if(!frames)a.iceStart=a.frozenUntil-(left>1.151?2.5:1.15);
    a.iceFree=0;
  }
  if(a.frozenUntil>a.iceEnd+.025)a.iceFree=0;
  a.iceEnd=a.frozenUntil;a.iceSample=bank;
  const m=pose.elements;
  const low=a.kind==='burnt',wide=a.kind==='brute'||a.kind==='bloater';
  const y=low&&!frames ? .6+.09*Math.sin(a.phase)+.063*Math.abs(Math.cos(a.phase)) : 0;
  const width=wide?.247:low?.14:.171,s=low?.8:wide?1.16:1;
  for(let k=-1;k<=1;k+=2){
    const lean=k*((a.style??.5)-.5),x=k*width;
    const n=k<0?0:3,arm=j+(k<0?128:160);
    const sleeve=frames&&!low&&frames[arm+15]===1?frames:null;
    cluster(a,n,m,x,y+.015,-.014,k*(.86+.23*lean),.64-.19*lean,-.24,s*(1+.21*lean),.16+.05*lean,left);
    cluster(a,n+1,m,x*.91,y+.014,.092,k*.24,-.92,.43,s*(.88-.27*lean),.03+.06*lean,left);
    cluster(a,n+2,m,sleeve?k*.032:x*1.11,y-.025,-.055,k*.62,-.45,-.78,s*.85,.095-.06*lean,left,sleeve,arm);
  }
}

// The safe suit's torso starts at the belt, the donor shirt at the
// shoulders. Move along the actual live shirt axis, including crawlers.
// Only a confirmed local pulse gets crystals. A pickup or another
// player's stagger has no matching owner clock.
const shirt=new Matrix4();
export function suitIce(g,frames,j,player){
  const e=g.current,a=g.fallActor;
  if(!a||!e||e.hp<=0||g.dead||g.sink||e.falling===2||!e.iceTicks||
     e.iceTicks!==(player.fields&255)-190||e.stasisMark&&!(e.stasisMark&player.mark))return;
  const v=shirt.fromArray(frames,j).elements;
  if(v[15]!==1)return;
  // The fourth row is reserved for the emergence clip and hit decals.
  v[3]=v[7]=v[11]=0;
  for(let k=0;k<3;k++)v[12+k]+=.478*v[4+k];
  a.iceStart=bank-(50-e.iceTicks)*.05;
  fitIce(a,shirt,frames,j);
}

export function hideIce(){
  if(placement(display))destroy(display);
  count=0;bank=-1;display=null;
}
export function finishIce(){
  if(!count){
    if(placement(display)&&display.coatIce?.copies)display.coatIce.copies=0;
    return;
  }
  if(!placement(display)||!display.coatIce){
    if(typeof spawn!=='function'||typeof gpu==='undefined')return;
    if(placement(display))destroy(display);
    display=spawn({at:[space,0,0,0],coatIce:{copies:count}});
  }else{
    if(display.at.space!==space)display.at.space=space;
    if(display.coatIce.copies!==count)display.coatIce.copies=count;
  }
  gpu.writeBuffer(iceBytes,0,count*64);
}
