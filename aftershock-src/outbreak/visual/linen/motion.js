import {Vector3,Euler,Quaternion,Matrix4} from "../../cast/joints.js";
import {linen} from "./cloth.js";

// Two cloth pivots. The flying pieces follow the original route
// without affecting the line of sight through either garden gate.
export const yardModels=new Float32Array(40);
export const yardFolds=new Float32Array(1344);
const {sin,cos,PI,hypot,min,max}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const p0=new Vector3(),stretch=new Vector3(),rotation=new Euler(),q=new Quaternion();
const part=new Matrix4();
function transform(m,parent,x,y,z,rx,ry,rz,w=1,h=w,d=w,order="XYZ"){
  m.compose(p0.set(x,y,z),q.setFromEuler(rotation.set(rx,ry,rz,order)),stretch.set(w,h,d));
  return parent?m.premultiply(parent):m;
}
let active=0;
function draw(j,model,alpha=1){
  model.toArray(yardModels,j*20);
  yardModels[j*20+16]=alpha;
  active|=1<<j;
}
let skirts;
function flutter(i,t){
  skirts??=[linen(-1).pleats,linen(1).pleats];
  const hand=i?1:-1;
  let k=i*168*4;
  for(const {x,y,z,drop,a} of skirts[i]){
    const wave=t*12-4*drop+hand;
    yardFolds[k]=x+.088*drop*sin(wave);
    yardFolds[k+1]=y+.069*drop*sin(2*a+wave);
    yardFolds[k+2]=z+.082*drop*cos(wave+a)-.08*drop*drop;k+=4;
  }
}
function fly(g,gate,wash,pinSize,H){
  const {p,n,hinge}=gate,[dx,dz]=wash?.dir||n,[px,pz]=g.p,t=g.time;
  const travel=(px-p[0])*dx+(pz-p[1])*dz,across=(pz-p[1])*dx-(px-p[0])*dz;
  const base=gate.vaults?.[0]?.sill??H(...p)+1.83;
  let cx=0,cz=0;
  if(wash){
    // Keep the centre even when one of the original runners falls.
    const pack=wash.crowd;
    for(const a of pack){cx+=a.p[0];cz+=a.p[1]}
    cx/=pack.length;cz/=pack.length;
  }
  const forward=dx*n[0]+dz*n[1]>0?1:-1;
  for(let i=0;i<2;i++){
    const hand=i?1:-1,side=hand*forward;
    const u=wash?t-wash.at-(side>0?.11:0):0;
    const beat=t*5+hand,rock=.09*sin(beat),yaw=Math.atan2(-dx,-dz);
    const post=side*(hinge+.132);
    const x0=p[0]-dz*post,z0=p[1]+dx*post,y0=base+.205;
    if(u>=3.49)continue;
    flutter(i,t);
    if(u<=0){
      draw(i,transform(part,null,x0,y0,z0,.1*cos(beat),yaw-side*PI/2,rock,
        .23*pinSize,.26*pinSize,.28*pinSize,"YXZ"));
      continue;
    }
    // Unfold on either side of the sightline. Follow the runner just
    // through the first swoop, then clear both shoulders on the return.
    const lift=ease(u/.235),bank=ease((u-.63)/.72),arc=sin(PI*bank);
    const ahead=min(7,max(-.3,travel))+4.22+.24*sin(u*6);
    const offset=max(-1,min(1,across))+side*(1.03+.20*cos(8*u)+.46*arc);
    const ax=p[0]+dx*ahead-dz*offset,az=p[1]+dz*ahead+dx*offset;
    const orbit=3.9*(u-1.35),rise=ease((u-3.04)/.45),r=side*(1.21-.44*rise);
    const bx=cx+r*(dx*sin(orbit)-dz*cos(orbit));
    const bz=cz+r*(dz*sin(orbit)+dx*cos(orbit));
    const x=mix(x0,mix(ax,bx,bank),lift),z=mix(z0,mix(az,bz,bank),lift);
    const close=1-ease((hypot(x-px,z-pz)-.8)/1.55);
    const height=H(x,z)+2.53+.135*sin(beat)+.98*arc+.71*close+1.35*rise;
    const scale=(.89+.055*hand-.11*bank-.39*close)*(1-rise);
    draw(i,transform(part,null,x,mix(y0,height,lift),z,
      .1*cos(beat)+lift*(.19+.4*arc),
      yaw-side*mix(PI/2,.32+.11*sin(beat)-PI*bank+.53*bank*sin(orbit)+rise*PI,lift),
      rock+side*lift*(.19*sin(8*u)+.52*arc),
      mix(.23,scale,lift),mix(.26,scale,lift),mix(.28,scale,lift),"YXZ"));
  }
}
function washDay(g){
  if(!g.running||g.downTime||g.coop?.paused||g.coop?.localDown||g.coop?.waiting)return;
  const {wash,washReady}=g.cuts||{};
  if(wash){
    const age=g.time-wash.at;
    if(age>=0&&age<3.6&&wash.crowd?.length){
      fly(g,wash.gate,wash,1,g.H);
    }
  }else if(washReady){
    // The two Cuts are over 18 m apart. Keep just one pair, and let
    // the little pinned shapes grow visible on the approach.
    for(const gate of g.world?.gardenGates||[]){
      if(!gate.open)continue;
      const d=hypot(g.p[0]-gate.p[0],g.p[1]-gate.p[1]);
      if(d>=9)continue;
      fly(g,gate,null,ease((9-d)/2),g.H);break;
    }
  }
}

export function arrange(g){
  active=0;
  if(g)washDay(g);
  return active;
}
