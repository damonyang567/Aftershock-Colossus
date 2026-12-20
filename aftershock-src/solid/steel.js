// Continuity after a concrete crack. A bar end is addressed by its
// original cell face and rolling direction. Only two halves that used
// to be continuous can carry tension. Contact cannot weld a new joint.
import {S} from './runs.js';
import {Refill} from './refill.js';
import {flexBars} from './flexBars.js';
import {impulse,rhs,wake} from './motion.js';
const yieldStress=362e6,development=.4875;
const gauge=yieldStress*S*S;
// How much concrete still holds this end? Count a jacket immediately
// above or below each bar in the first 0.49 m. The two parallel mats
// have opposite faces, and sheared or exposed ends have less purchase.
// Each bar sees the same jacket at both ends. Accumulate all four
// lengths in one pass, keeping the original overlap order. Replacing
// the runs on a cut invalidates the result. A change to an adjacent
// member alone can reuse the end lengths, never their moving owners.
const grips=new WeakMap();
const decks=new Map(),jackets=[];
function deck(y){
 let q=decks.get(y);
 if(!q){q=jackets[decks.size]||(jackets[decks.size]=new Refill());decks.set(y,q);}
 return q;
}
export function embeddedEnds(runs){
 let bars=grips.get(runs);
 if(bars)return bars;
 bars=[];
 // Bars are one lattice unit tall. Index each jacket by the base
 // of a bar touching its lower face and one touching its upper face.
 for(const q of runs){
  if(q[6]!==6&&q[6]!==5)continue;
  deck(q[1]-1).push(q);deck(q[4]).push(q);
 }
 for(const a of runs){
  if(a[6]!==11||a[4]-a[1]!==1)continue;
  const k=a[3]-a[0]>a[5]-a[2]?0:2,j=2-k;
  const x=a[k],X=a[k+3];
  if(X-x<3||a[j+3]-a[j]!==1)continue;
  const l=Math.min(X,x+39),r=Math.max(x,X-39);
  let lowerA=0,upperA=0,lowerB=0,upperB=0;
  const layer=decks.get(a[1]);
  if(layer)for(let i=0;i<layer.n;i++){
   const q=layer.at[i];
   if(q[j]>a[j]||q[j+3]<=a[j])continue;
   const lo=Math.max(x,q[k]),hi=Math.min(X,q[k+3]);
   const u=Math.max(0,Math.min(l,hi)-lo),v=Math.max(0,hi-Math.max(r,lo));
   if(q[4]===a[1]){lowerA+=u;lowerB+=v;}else{upperA+=u;upperB+=v;}
   if((lowerA>=39||upperA>=39)&&(lowerB>=39||upperB>=39))break;
  }
  bars.push({a,k,lo:Math.min(l-x,Math.max(lowerA,upperA))*S,hi:Math.min(X-r,Math.max(lowerB,upperB))*S});
 }
 for(let i=0;i<decks.size;i++)jackets[i].clear();
 decks.clear();
 grips.set(runs,bars);return bars;
}
function bundle(a,b){
 return {a,b,bars:[],count:0,live:true,setU:0,setV:0,fatigue:0,x:0,y:0,z:0,k:0,force:0,embed:0,reach:0,slip:0,
  nx:0,ny:0,nz:0,ax:0,ay:0,az:0,bx:0,by:0,bz:0,inverse:0,limit:0,paid:0,target:0,stretch:0};
}
function release(w,q){
 if(!q||!q.live)return;
 q.live=false;
 for(const t of q.bars){
  t.slip=Math.max(t.slip,q.slip);t.setU=q.setU;t.setV=q.setV;t.fatigue=q.fatigue;
  t.group=null;w.moved.add(t);
 }
}
function match(w){
 // New fragments inherit the exact surviving ends. Keep the set small
 // by integrating neighbouring parallel bars at their force centroid.
 const fresh=new Map();
 for(const t of w.moved){
  if(t.group||t.torn)continue;
  const a=t.a,b=t.b;
  if(!a||!b||a===b)continue;
  const span=Math.min(t.left,t.right),k=t.k;
  if(span<.037)continue;
  const c=Math.floor(((k===0?t.z:t.x)+409.6)/3.875);
  const key=(((a.id*8192+b.id)*16384+Math.round(t.y/S))*2+k*.5)*256+c;
  let q=fresh.get(key);
  if(!q){q=bundle(a,b);fresh.set(key,q);w.links.push(q);}
  const weight=Math.min(1,span/development);
  q.bars.push(t);q.count++;q.k=k;t.group=q;
  q.x+=t.x*weight;q.y+=t.y*weight;q.z+=t.z*weight;
  q.embed+=span*weight;q.force+=weight;
  q.setU+=t.setU*weight;q.setV+=t.setV*weight;q.fatigue+=t.fatigue*weight;
  q.slip=Math.max(q.slip,t.slip);
 }
 for(const q of fresh.values()){
  const inv=1/q.force;
  q.x*=inv;q.y*=inv;q.z*=inv;q.embed*=inv;q.setU*=inv;q.setV*=inv;q.fatigue*=inv;
  q.force*=gauge;q.reach=.032+q.embed*.42;
 }
 w.moved.clear();
}
function seat(q,dt){
 const a=q.a,b=q.b;
 const u=a.r,v=b.r;
 // The free length includes the bending zone at both ends of the
 // split. Work in each piece's rotating material coordinates.
 const arm=Math.min(.172,q.embed*.49);
 const dx=q.k===0?arm:0,dz=q.k===2?arm:0;
 const sx=q.x-a.cx-dx,sy=q.y-a.cy,sz=q.z-a.cz-dz;
 const tx=q.x-b.cx+dx,ty=q.y-b.cy,tz=q.z-b.cz+dz;
 const ax=u[0]*sx+u[3]*sy+u[6]*sz,ay=u[1]*sx+u[4]*sy+u[7]*sz,az=u[2]*sx+u[5]*sy+u[8]*sz;
 const bx=v[0]*tx+v[3]*ty+v[6]*tz,by=v[1]*tx+v[4]*ty+v[7]*tz,bz=v[2]*tx+v[5]*ty+v[8]*tz;
 const x=(b.x-a.x)+bx-ax,y=(b.y-a.y)+by-ay,z=(b.z-a.z)+bz-az;
 const l2=x*x+y*y+z*z;
 const rest=2*arm+q.slip+.001;
 if(l2<rest*rest)return 0;
 const l=Math.sqrt(l2);
 const stretch=l-2*arm;
 if(stretch>=q.reach)return -1;
 // An unloaded bar stays longer after yielding. It can buckle in
 // compression, so a closing crack never receives a tensile kick.
 q.slip=Math.max(q.slip,stretch-.004);
 const nx=x/l,ny=y/l,nz=z/l;
 const inv=rhs(a,ax,ay,az,nx,ny,nz)+rhs(b,bx,by,bz,nx,ny,nz);
 q.ax=ax;q.ay=ay;q.az=az;q.bx=bx;q.by=by;q.bz=bz;
 q.nx=nx;q.ny=ny;q.nz=nz;
 q.inverse=.923/inv;
 const wear=q.slip/q.reach;
 q.limit=dt*q.force*(1-.81*wear*wear);
 q.target=(stretch-q.slip)*.136/dt;
 q.paid=0;q.stretch=stretch;
 return 1;
}
export class Reinforcement{
 constructor(){
  this.ends=new Map();this.owners=new Map();this.moved=new Set();
  this.links=[];this.stressed=[];this.torn=0;
 }
 end(b,s,x,y,z,k,sign,length){
  const key=(((x+32768)*65536+y+32768)*65536+z+32768)*2+k*.5;
  let t=this.ends.get(key);
  if(!t){
   t={x:(x+(k===0?0:.5))*S,y:(y+.5)*S,z:(z+(k===2?0:.5))*S,k,
    left:0,right:0,a:null,b:null,slip:0,setU:0,setV:0,fatigue:0,torn:false,group:null};
   this.ends.set(key,t);
  }
  if(t.torn)return;
  if(sign<0){t.a=b;t.left=length;}else{t.b=b;t.right=length;}
  s.push(t);
  if(t.a&&t.b&&t.a!==t.b)this.moved.add(t);
 }
 add(b){
  let list=null;
  for(const u of b.units){
   if(u.kind!=='plate'&&u.kind!=='slab')continue;
   for(const bar of embeddedEnds(u.runs)){
    if(!list){list=[];this.owners.set(b,list);}
    const {a,k}=bar;
    this.end(b,list,a[0],a[1],a[2],k,1,bar.lo);
    this.end(b,list,k===0?a[3]:a[0],a[1],k===2?a[5]:a[2],k,-1,bar.hi);
   }
  }
 }
 remove(b){
  const list=this.owners.get(b);
  if(!list)return;
  for(const t of list){
   if(t.a===b)t.a=null;
   if(t.b===b)t.b=null;
   if(t.group)release(this,t.group);
  }
  this.owners.delete(b);
 }
 prepare(dt){
  if(this.moved.size)match(this);
  const work=this.stressed;work.length=0;
  let n=0;
  for(const q of this.links){
   if(!q.live)continue;
   const a=q.a,b=q.b;
   if(!a.sleep||!b.sleep){
    const state=seat(q,dt);
    if(state<0||!flexBars(q,dt)){
     q.live=false;
     for(const t of q.bars){t.torn=true;t.group=null;}
     this.torn+=q.count;
     wake(a);wake(b);continue;
    }
    if(state>0){
     if(a.sleep)wake(a);if(b.sleep)wake(b);
     work.push(q);
    }
   }
   this.links[n++]=q;
  }
  this.links.length=n;
 }
 transfer(m){
  // The vertical component of a tie may leave one plate hanging
  // from another. Pass that weight through to the rooted contacts.
  for(const q of this.stressed){
   const f=q.ny*q.paid,a=q.a,b=q.b;
   if(f>.003)m.bearing(a,b,null,f,a.x+q.ax,a.y+q.ay,a.z+q.az);
   else if(f<-.003)m.bearing(b,a,null,-f,b.x+q.bx,b.y+q.by,b.z+q.bz);
  }
 }
 pull(){
  for(const q of this.stressed){
   const a=q.a,b=q.b;
   const x=b.vx+b.wy*q.bz-b.wz*q.by-a.vx-a.wy*q.az+a.wz*q.ay;
   const y=b.vy+b.wz*q.bx-b.wx*q.bz-a.vy-a.wz*q.ax+a.wx*q.az;
   const z=b.vz+b.wx*q.by-b.wy*q.bx-a.vz-a.wx*q.ay+a.wy*q.ax;
   const speed=q.nx*x+q.ny*y+q.nz*z;
   const next=Math.min(q.limit,Math.max(0,q.paid+(speed+q.target)*q.inverse));
   const d=next-q.paid;
   if(!d)continue;
   q.paid=next;
   const u=q.nx*d,v=q.ny*d,w=q.nz*d;
   impulse(a,q.ax,q.ay,q.az,u,v,w);
   impulse(b,q.bx,q.by,q.bz,-u,-v,-w);
  }
 }
}
