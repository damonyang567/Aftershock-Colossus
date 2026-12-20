import {environment} from './conditions.js';
import {count,mass,S} from './runs.js';
import {sequence,transparent} from './matter.js';
import {world} from './motion.js';
// A narrow cutting stream expels fines along the open channel. The
// outer lip sheds grains back towards the tool, the core travels on.
// Keep each material's volume and mass, even below one stock unit.
export function swarf(chips,runs,line,seed,parent){
 const r=sequence(seed),bins=new Map();
 const [dx,dy,dz]=line.dir,[ox,oy,oz]=line.origin;
 let total=0;
 for(const a of runs){
  const m=a[6],n=count(a),kg=mass(a);
  let v=bins.get(m);if(!v)bins.set(m,v={n:0,kg:0,parts:[]});
  v.n+=n;v.kg+=kg;v.parts.push(a);total+=n;
 }
 const cap=chips.active.length<2200?608:chips.active.length<5200?304:128;
 for(const [m,g] of bins){
  const num=Math.max(1,Math.min(Math.ceil(g.kg/(environment.book.density[m]*.0000117)),Math.ceil(cap*g.n/total)));
  let pos=0,edge=count(g.parts[0]),remaining=g.n,kg=g.kg;
  for(let j=0;j<num;j++){
   const last=j===num-1;
   const d=remaining/(num-j);
   // The packet sizes are integral counts of 1/640 m cells. Empty
   // packets cannot be created by rounding a tiny remaining sliver.
   const n=last?remaining:Math.min(remaining-(num-j-1)/512,Math.max(1/512,Math.round(d*(.157+r()*r()*3.15)*512)/512));
   const sample=g.n-remaining+n*r();
   while(edge<sample&&pos+1<g.parts.length)edge+=count(g.parts[++pos]);
   const a=g.parts[pos],weight=last?kg:g.kg*(n/g.n);
   remaining-=n;kg-=weight;
   let x=(a[0]+r()*(a[3]-a[0]))*S,y=(a[1]+r()*(a[4]-a[1]))*S,z=(a[2]+r()*(a[5]-a[2]))*S;
   if(parent)[x,y,z]=world(parent,x,y,z);
   const dist=(x-ox)*dx+(y-oy)*dy+(z-oz)*dz;
   const u=x-ox-dx*dist,v=y-oy-dy*dist,w=z-oz-dz*dist;
   const radial=Math.sqrt(u*u+v*v+w*w);
   const back=dist<.39&&r()<.28+radial*4.7;
   const speed=(back?-1:1)*(2.75+r()*6.84)/Math.sqrt(1+weight*12.);
   const draw=.59/Math.max(.043,radial),lateral=.64+r()*.54;
   let ax=dx*speed-u*draw+(r()-.5)*lateral;
   let ay=dy*speed-v*draw+(r()-.4)*lateral;
   let az=dz*speed-w*draw+(r()-.5)*lateral;
   if(parent){
    ax+=parent.vx+parent.wy*(z-parent.z)-parent.wz*(y-parent.y);
    ay+=parent.vy+parent.wz*(x-parent.x)-parent.wx*(z-parent.z);
    az+=parent.vz+parent.wx*(y-parent.y)-parent.wy*(x-parent.x);
   }
   chips.add(m,n,x,y,z,ax,ay,az,transparent(m)?1:0,weight);
   chips.all[chips.all.length-1].filing=true;
  }
 }
}
