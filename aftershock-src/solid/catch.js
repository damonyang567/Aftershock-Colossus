import {carried} from './equilibrium.js';
// Loose stone against falling floor panels. Test the path in the material
// frame of the deck. The two ends can be several simulation steps apart,
// with a different orientation, or even a different carrier at each end.
import {S,U} from './runs.js';
import {impulse,rhs} from './motion.js';
import {environment} from './conditions.js';

// Keep one bit per slab in each of three strips, rather than
// filling every cell of a moving panel's swept volume. A point
// needs only the intersection of its three strips. The actual
// contact still has to cross a filled cell of the moving face.
const extent=0.665,scale=0.68;
import {bearingBand} from './deck.js';
// Scratch indices only. Keeping run references here would pin the last
// shattered slab after its owner has gone to sleep or left the world.
const faceRows=[];
function section(runs){
 const v=bearingBand(runs);
 if(!v||v.peak<.36*U*U)return null;
 const {y,lo,hi,area,step}=v;
 let shared=true;
 function skin(i){
  let l=Infinity,r=-Infinity,a=Infinity,d=-Infinity,cols=0,rows=0,n=0;
  const at=i+y;
  for(let j=0;j<runs.length;j++){
   const q=runs[j];
   if(q[1]>at||q[4]<=at)continue;
   l=Math.min(q[0],l);r=Math.max(q[3],r);a=Math.min(q[2],a);d=Math.max(q[5],d);
   cols|=q[0]*8|q[3]*8;rows|=q[2]*8|q[5]*8;faceRows[n++]=j;
   if(q[1]>lo+y)shared=false;
  }
  const sx=cols&1?8:cols&2?4:cols&4?2:1,sz=rows&1?8:rows&2?4:rows&4?2:1;
  const rect=area[i/step]===(r-l)*(d-a),stride=((r-l)*sx+31)>>>5;
  let bitmap=null,line=null,cuts=null;
  if(!rect&&n>=6&&stride*(d-a)*sz<1048576){
   // Fracture often leaves hundreds of little spans on a face.
   // Pick the coarsest exact pitch separately on X and Z. Very
   // wide masks fall back to the exact span test below.
   // A whole strip of rows between consecutive run endpoints has
   // exactly the same coverage. Rasterize that strip only once.
   const height=(d-a)*sz;
   line=new Uint32Array(height+1);
   for(let j=0;j<n;j++){
    const q=runs[faceRows[j]];
    line[(q[2]-a)*sz]=1;line[(q[5]-a)*sz]=1;
   }
   let count=0;
   for(let j=0;j<=height;j++){if(line[j])count++;line[j]=(count-1)*stride;}
   bitmap=new Int32Array((count-1)*stride);
   for(let j=0;j<n;j++){
    const q=runs[faceRows[j]];
    const x=(q[0]-l)*sx,X=(q[3]-l)*sx-1,beg=x>>>5,end=X>>>5;
    const left=-1<<(x&31),right=-1>>>(31-(X&31));
    for(let k=line[(q[2]-a)*sz],k1=line[(q[5]-a)*sz];k<k1;k+=stride){
     if(beg===end){bitmap[k+beg]|=left&right;continue;}
     bitmap[k+beg]|=left;bitmap[k+end]|=right;
     for(let j=k+beg+1;j<k+end;j++)bitmap[j]=-1;
    }
   }
  }else if(!rect){
   cuts=new Array(n);
   for(let j=0;j<n;j++)cuts[j]=runs[faceRows[j]];
  }
  return {l,r,a,d,rect,stride,sx,sz,bitmap,line,cuts};
 }
 // If every upper span reaches the bottom and the areas agree,
 // both faces have exactly the same holes, even on a refined plate.
 const above=skin(hi-step);
 const below=shared&&area[lo/step]===area[(hi-step)/step]?above:skin(lo);
 const l=Math.min(above.l,below.l),r=Math.max(above.r,below.r);
 const a=Math.min(above.a,below.a),d=Math.max(above.d,below.d);
 return {x:(l+r)*S*.5,y:(y+(lo+hi)*.5)*S,z:(a+d)*S*.5,
  w:(r-l)*S*.5,h:(hi-lo)*S*.5,t:(d-a)*S*.5,above,below,
  b:null,frame:-10,age:0,ticket:-1,routeID:undefined,poses:new Float64Array(5*15)};
}
function inside(f,x,z){
 if(x<f.l||x>=f.r||z<f.a||z>=f.d)return false;
 if(f.rect)return true;
 if(f.bitmap){
  const i=(x-f.l)*f.sx|0,j=(z-f.a)*f.sz|0;
  return !!(f.bitmap[f.line[j]+(i>>>5)]&(1<<(i&31)));
 }
 for(const a of f.cuts)if(x>=a[0]&&x<a[3]&&z>=a[2]&&z<a[5])return true;
 return false;
}
function record(t,b,tick,u){
 const r=b.r,a=t.poses;
 t.age=t.frame===tick-1?Math.min(4,t.age+1):0;
 t.frame=tick;t.b=b;
 const x=t.x-b.cx,y=t.y-b.cy,z=t.z-b.cz;
 for(let i=0;i<3;i++){
  a[u+i]=(i===0?b.x:i===1?b.y:b.z)+r[i]*x+r[i+3]*y+r[i+6]*z;
  a[u+3+i]=r[i];a[u+6+i]=r[i+3];a[u+9+i]=r[i+6];
  a[u+12+i]=Math.abs(r[i])*t.w+Math.abs(r[i+3])*t.h+Math.abs(r[i+6])*t.t;
 }
}
function collide(g,p,dt,h){
 const t=g.best,b=t.b,r=b.r,s=g.side;
 const nx=s*r[3],ny=s*r[4],nz=s*r[5];
 const L=t.x+g.x-b.cx,M=t.y+s*t.h-b.cy,N=t.z+g.z-b.cz;
 const x=L*r[0]+M*r[3]+N*r[6],y=L*r[1]+M*r[4]+N*r[7],z=L*r[2]+M*r[5]+N*r[8];
 const vx=p.vx-b.vx-b.wy*z+b.wz*y,vy=p.vy-b.vy-b.wz*x+b.wx*z,vz=p.vz-b.vz-b.wx*y+b.wy*x;
 const vn=nx*vx+ny*vy+nz*vz;
 const f=dt*(1-g.when);
 let push=h+t.h-g.depth;
 if(vn<0){
  // Use the contact's effective mass in each direction. Transfer both
  // reactions to the slab at the contact, including the turning couple.
  const mat=p.m*64+b.mat,e=vn< -1.13?environment.book.elasticity[mat]:0;
  const inv=1/p.kg,j=-vn*(1+e)/(inv+rhs(b,x,y,z,nx,ny,nz));
  p.vx+=nx*j*inv;p.vy+=ny*j*inv;p.vz+=nz*j*inv;
  impulse(b,x,y,z,-nx*j,-ny*j,-nz*j);
  if(b.refine)carried(b,x,y,z,-nx*j,-ny*j,-nz*j);
  push-=vn*e*f;
  g.impacts++;g.up-=ny*j;g.total+=j;g.work-=.5*j*(1-e)*vn;
  const u=p.vx-b.vx-b.wy*z+b.wz*y,v=p.vy-b.vy-b.wz*x+b.wx*z,w=p.vz-b.vz-b.wx*y+b.wy*x;
  const nd=nx*u+ny*v+nz*w;
  let a=u-nd*nx,c=v-nd*ny,d=w-nd*nz;
  const speed=Math.sqrt(a*a+c*c+d*d);
  if(speed>1e-5){
   a/=speed;c/=speed;d/=speed;
   const k=Math.min(environment.book.friction[mat]*j,speed/(inv+rhs(b,x,y,z,a,c,d)));
   p.vx-=a*k*inv;p.vy-=c*k*inv;p.vz-=d*k*inv;
   p.x-=a*k*inv*f;p.y-=c*k*inv*f;p.z-=d*k*inv*f;
   impulse(b,x,y,z,a*k,c*k,d*k);
   if(b.refine)carried(b,x,y,z,a*k,c*k,d*k);
   g.up+=c*k;
  }
  if(vn< -.3)p.spin*=.55;
  if(ny>.67&&vn> -1.1&&speed<.28&&b.kg>12*p.kg){
   p.ride=t;p.px=L+b.cx;p.pz=N+b.cz;p.side=s;
  }
 }
 p.x+=nx*push;p.y+=ny*push;p.z+=nz*push;
}
function inBand(p,k,x,y,z,nx,ny,nz){
 const a=p[k],b=p[k+1],c=p[k+2],X=p[k+3],Y=p[k+4],Z=p[k+5],lo=p[k+6],hi=p[k+7];
 // Recover each physical cell from its wrapped address.
 const i0=a+((x-a)&63),j0=b+((y-b)&63),k0=c+((z-c)&63);
 if(i0+64>X&&j0+64>Y&&k0+64>Z){
  const t=nx*i0+ny*j0+nz*k0;
  return t>=lo&&t<=hi;
 }
 for(let i=i0;i<=X;i+=64)for(let j=j0;j<=Y;j+=64)for(let l=k0;l<=Z;l+=64){
  const t=nx*i+ny*j+nz*l;
  if(t>=lo&&t<=hi)return true;
 }
 return false;
}
import {slabSearch} from './slabSearch.js';
let deckKernel,deckSource;
// Keep in sync with LIMIT in sweep.rs.txt. The native search can visit
// up to 64 groups of 32 slabs. Larger fields use the full JS search.
const deckLimit=2048;
// Extra indices exist only between fracture and consolidation.
// Keep in sync with BURST in sweep.rs.txt.
const burst=65536+8192;
function nativeDeck(g){
 try{
  if(typeof WebAssembly!=='object'||typeof atob!=='function')return null;
  if(!deckKernel||deckSource!==slabSearch){
   const text=atob(slabSearch),bytes=new Uint8Array(text.length);
   for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
   deckKernel=new WebAssembly.Module(bytes);deckSource=slabSearch;
  }
  const aperture=(i,side,x,z)=>inside(side>0?g.list[i].above:g.list[i].below,x,z)?1:0;
  let seat;
  const rider=slot=>{
   const p=g.particles[slot],r=p.ride;
   if(!r||r.frame!==g.tick||!r.b)return -1;
   seat[0]=p.px;seat[1]=p.pz;seat[2]=p.side;
   const q=g.kernel,j=slot*3;
   q.locked[slot]=r.routeID;q.hitch[j]=p.px;q.hitch[j+1]=p.pz;q.hitch[j+2]=p.side;
   return r.ticket;
  };
  const credit=(i,x,y,z,u,v,w)=>carried(g.list[i].b,x,y,z,u,v,w);
  const arrive=(i,ride,x,y,z,h,open,hint)=>g.cloud.arrive(i,ride,x,y,z,h,open,hint);
  const a=new WebAssembly.Instance(deckKernel,{env:{aperture,rider,arrive,carried:credit}}).exports;
  if(a.burst_capacity?.()!==burst)return null;
  seat=new Float64Array(a.memory.buffer,a.SADDLE.value,3);
  const src=a.memory.buffer;
  return {
   roof:new Float32Array(src,a.ROOF.value,28672),
   ground:{
    bedRanks:new Uint16Array(src,a.BED_RANKS.value,512),
    bedLimits:new Float64Array(src,a.BED_LIMITS.value,512*9),
    points:a.points,
    local:new Float32Array(src,a.LOCAL.value,3*256),
    seen:new Uint32Array(src,a.SEEN.value,256),
    axes:new Float64Array(src,a.AXES.value,9),
    near:new Float64Array(src,a.NEAR.value,5*257),
    flags:new Uint32Array(src,a.NEAR.value,10*257),
    high:new Uint8Array(src,a.HEIGHTS.value,512*896),
    sweep:new Float64Array(src,a.BOUNDS.value,8192*8),
    restMap:new Int32Array(src,a.SHELF.value,4096),
    slices:new Int32Array(src,a.SLICE.value,393216),
    resting:new Int32Array(src,a.DORMANT.value,256),
    strips:true,lo:new Uint16Array(src,a.LOWER.value,1024),
    hi:new Uint16Array(src,a.UPPER.value,1024)
   },
   guide:new Float64Array(src,a.GUIDES.value,deckLimit*2),
   owner:new Uint16Array(8192),
   bearing:new Float64Array(src,a.BEARINGS.value,deckLimit*24),
   friction:new Float64Array(src,a.FRICTION.value,4096),
   elasticity:new Float64Array(src,a.RESTITUTION.value,4096),
   stats:new Float64Array(src,a.CONE.value,10),
   heads:new Int32Array(src,a.HEAD.value,192*(deckLimit>>>5)),
   groups:new Int32Array(src,a.MASK.value,16384),
   transforms:new Float64Array(src,a.TR.value,32*deckLimit),
   strips:new Float64Array(src,a.DIM.value,8*deckLimit),
   poses:new Float64Array(src,a.POSE.value,75*deckLimit),
   meta:new Float64Array(src,a.META.value,12*deckLimit),
   hit:new Float64Array(src,a.RESULT.value,5),
   fly:a.fly,flight:new Float64Array(src,a.K.value,60),
   words:new Uint32Array(src,a.WORDS.value,3*65536),
   marks:new Uint32Array(src,a.MARKS.value,burst),
   units:new Float64Array(src,a.UNITS.value,burst),
   densities:new Float64Array(src,a.DENSITIES.value,64),
   grants:new Uint32Array(src,a.GRANTS.value,burst*2),
   status:new Uint8Array(src,a.STATUS.value,burst),
   altered:new Uint32Array(src,a.ALTERED.value,2048),
   chain:new Uint32Array(src,a.CHAIN.value,burst),
   mergeInfo:new Uint32Array(src,a.MERGE_INFO.value,12),
   regroup:a.regroup,condense:a.condense,
   riding:new Uint8Array(src,a.RIDING.value,burst),
   lane:new Float64Array(src,a.LANE.value,burst*16),
   order:new Uint32Array(src,a.ORDER.value,burst),
   blocks:new Uint16Array(src,a.BLOCKS.value,128*224*72),
   fringe:new Uint32Array(src,a.FRINGE.value,512*512*2),
   sieve:{tag:new Uint32Array(src,a.CARD.value,16384),next:new Uint8Array(4096),live:false,
    stock:new Uint32Array(src,a.TALLY.value,4096),make:a.raster},
   rests:new Uint32Array(src,a.RESTS.value,burst),
   cuts:new Float64Array(src,a.CUTS.value,2*deckLimit*20),
   tickets:new Float64Array(src,a.TICKETS.value,65536),
   locked:new Uint16Array(src,a.LOCKED.value,65536),
   hitch:new Float64Array(src,a.HITCH.value,65536*3),
   identities:0,
   top:new Uint32Array(src,a.PILES.value,512*896),
   level:new Float64Array(src,a.TOP.value,1),
   height:new Float64Array(src,a.LEVEL.value,2*131072),
   watch:new Uint16Array(src,a.WATCH.value,131072),
   active:new Uint32Array(src,a.ACTIVE.value,65536),
   sleepXZ:new Uint32Array(src,a.SLEEP_XZ.value,65536),
   tape:new Uint16Array(src,a.TAPE.value,16384),
   clean:new Float64Array(src,a.OLD.value,10)
  };
 }catch{return null;}
}
function skinFilter(meta,at,face,cuts,id){
 meta[at]=face.l;meta[at+1]=face.r;meta[at+2]=face.a;meta[at+3]=face.d;meta[at+4]=face.rect?1:0;
 if(face.cuts&&face.cuts.length<=5){
  meta[at+4]=-face.cuts.length;let j=id*20;
  for(const h of face.cuts){cuts[j++]=h[0];cuts[j++]=h[3];cuts[j++]=h[2];cuts[j++]=h[5];}
 }
}
export class DeckGrid{
 constructor(){
  this.cache=new WeakMap();this.list=[];this.n=0;this.tick=-1;
  const q=this.kernel=nativeDeck(this);
  this.fast=null;this.groups=null;
  this.overflow=null;
  this.head=q?q.heads:new Int32Array(192*16);
  this.groupMasks=q?q.groups:new Int32Array(32*16*32);
  this.transforms=q?q.transforms:new Float64Array(512*32);
  this.strips=q?q.strips:new Float64Array(512*8);
  this.when=1;this.best=null;this.side=0;this.x=this.z=this.depth=0;
  this.up=this.total=this.impacts=this.work=0;
 }
 profile(runs){
  let t=this.cache.get(runs);
  if(t===undefined){t=section(runs);this.cache.set(runs,t);}
  return t;
 }
 grow(){
  // Keep the larger JS grid for the next district-wide fall and make
  // its native-sized prefix views only when capacity grows.
  const q=this.kernel;
  let large=this.overflow;
  if(!large||large.transforms===this.transforms){
   const heads=new Int32Array(this.head.length*2);
   const transforms=new Float64Array(this.transforms.length*2);
   const strips=new Float64Array(this.strips.length*2);
   large=this.overflow={heads,transforms,strips};
   if(q){
    large.prefixHeads=heads.subarray(0,q.heads.length);
    large.prefixTransforms=transforms.subarray(0,q.transforms.length);
    large.prefixStrips=strips.subarray(0,q.strips.length);
   }
  }
  large.heads.set(this.head);large.transforms.set(this.transforms);large.strips.set(this.strips);
  this.head=large.heads;this.transforms=large.transforms;this.strips=large.strips;
 }
 build(motion,frame){
  this.up=this.total=this.impacts=this.work=0;
  let heads=this.head;
  if(this.n)heads.fill(0,0,192*((this.n+31)>>>5));
  this.n=0;this.tick=frame;this.now=frame%5*15;
  const list=this.list;
  for(let i=0;i<list.length;i++)list[i].b=null;
  for(const b of motion.all){
   if(b.sleep)continue;
   const units=b.units;
   for(let i=0;i<units.length;i++){
    const u=units[i];
    if(u.kind!=='slab'&&u.kind!=='plate')continue;
    const t=this.profile(u.runs);
    if(!t)continue;
    record(t,b,frame,this.now);
    const index=this.n++;list[index]=t;
    if(index*32===this.transforms.length){this.grow();heads=this.head;}
    // Sweep the bounds, project the oblique band and pack the planes
    // in one walk of the history. The current pose needs no projection
    // onto itself. Its half-thickness is already in the slab frame.
    const a=t.poses,tr=this.transforms,p=index*32,now=this.now;
    const r=b.r,nx=r[3],ny=r[4],nz=r[5];
    const plane=a[now]*nx+a[now+1]*ny+a[now+2]*nz;
    tr[p]=t.h;tr[p+1]=t.age;
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity,shell=t.h;
    for(let j=0,k=now;j<=t.age;j++,k=k===0?60:k-15){
     const f=p+2+j*6,u=a[k],v=a[k+1],w=a[k+2];
     tr[f]=u;tr[f+1]=v;tr[f+2]=w;
     tr[f+3]=a[k+6];tr[f+4]=a[k+7];tr[f+5]=a[k+8];
     x=Math.min(x,u-a[k+12]);X=Math.max(X,u+a[k+12]);
     y=Math.min(y,v-a[k+13]);Y=Math.max(Y,v+a[k+13]);
     z=Math.min(z,w-a[k+14]);Z=Math.max(Z,w+a[k+14]);
     if(!j)continue;
     const proj=Math.abs(nx*u+ny*v+nz*w-plane);
     const left=Math.abs(nx*a[k+3]+ny*a[k+4]+nz*a[k+5])*t.w;
     const front=Math.abs(nx*a[k+9]+ny*a[k+10]+nz*a[k+11])*t.t;
     shell=Math.max(shell,proj+left+front+t.h);
    }
    x=Math.floor((x-extent)*scale);X=Math.floor((X+extent)*scale);
    y=Math.floor((y-extent)*scale);Y=Math.floor((Y+extent)*scale);
    z=Math.floor((z-extent)*scale);Z=Math.floor((Z+extent)*scale);
    const pad=shell+(extent+.5/scale)*(Math.abs(nx)+Math.abs(ny)+Math.abs(nz))+.04;
    const offset=(nx+ny+nz)*.5/scale-plane;
    const dims=this.strips,o=index<<3;
    dims[o]=x;dims[o+1]=y;dims[o+2]=z;dims[o+3]=X;dims[o+4]=Y;dims[o+5]=Z;
    dims[o+6]=(-pad-offset)*scale;dims[o+7]=(pad-offset)*scale;
    const page=(index>>>5)*192,bit=1<<(index&31);
    for(let j=x,end=Math.min(x+63,X);j<=end;j++)heads[page+(j&63)]|=bit;
    for(let j=y,end=Math.min(y+63,Y);j<=end;j++)heads[page+64+(j&63)]|=bit;
    for(let j=z,end=Math.min(z+63,Z);j<=end;j++)heads[page+128+(j&63)]|=bit;
   }
  }
  list.length=this.n;this.best=null;
  // During a district-wide fall a grain can be near only a few of
  // the many groups of 32 slabs. These broad masks include every
  // wrapped cell in the underlying strips. A bit can admit an empty
  // group but cannot exclude a slab the strip test would have seen.
  // Each bin covers 2 x 4 x 2 cells, with the same period of 64 per axis.
  this.groups=null;
  if(this.n>=13*32&&this.n<=32*32){
   const groups=this.groups=this.groupMasks;
   groups.fill(0);
   const p=this.strips;
   for(let i=0;i<this.n;i++){
    const j=i<<3,word=1<<(i>>>5);
    const x=Math.floor(p[j]/2),X=Math.min(x+31,Math.floor(p[j+3]/2));
    const y=Math.floor(p[j+1]/4),Y=Math.min(y+15,Math.floor(p[j+4]/4));
    const z=Math.floor(p[j+2]/2),Z=Math.min(z+31,Math.floor(p[j+5]/2));
    for(let v=y;v<=Y;v++){
     const line=(v&15)<<10;
     for(let u=z;u<=Z;u++){
      const k=line+((u&31)<<5);
      for(let s=x;s<=X;s++)groups[k+(s&31)]|=word;
     }
    }
   }
  }
  this.prepareKernel();
  return this.n>0;
 }
 prepareKernel(){
  const q=this.fast=this.kernel&&this.n>0&&this.n<=deckLimit?this.kernel:null;
  if(!q)return;
  if(q.heads!==this.head){
   // Return to writing directly into native memory as soon as it
   // fits. The previous build cleared the unused tail of both grids.
   const large=this.overflow;
   q.heads.set(large.prefixHeads);q.transforms.set(large.prefixTransforms);q.strips.set(large.prefixStrips);
   this.head=q.heads;this.transforms=q.transforms;this.strips=q.strips;
  }
  const meta=q.meta,B=q.bearing,G=q.guide,S=q.stats;
  S[0]=S[1]=S[2]=S[3]=0;S[4]=-1;S[5]=this.when;S[6]=this.side;
  S[7]=this.depth;S[8]=this.x;S[9]=this.z;
  if(q.source!==environment.book){
   q.source=environment.book;
   q.friction.set(environment.book.friction);q.elasticity.set(environment.book.elasticity);
  }
  const frame=this.tick*deckLimit,now=this.now;
  for(let i=0;i<this.n;i++){
   const t=this.list[i],ticket=frame+i;
   // Reuse only a consecutive, identical native slot. After a cut,
   // reorder, skipped frame or JS-only overflow, restore all five poses
   // and both aperture masks before any grain can query this slot.
   if(t.age&&t.ticket===i&&t.routeID&&q.tickets[t.routeID]===ticket-deckLimit){
    const a=t.poses,out=q.poses,base=i*75;
    for(let k=now;k<now+15;k++)out[base+k]=a[k];
   }else{
    const j=i*12;
    q.poses.set(t.poses,i*75);t.ticket=i;
    meta[j]=t.x;meta[j+1]=t.z;
    skinFilter(meta,j+2,t.above,q.cuts,i*2);skinFilter(meta,j+7,t.below,q.cuts,i*2+1);
   }
   if(t.routeID===undefined)t.routeID=q.identities<65535?++q.identities:0;
   if(t.routeID)q.tickets[t.routeID]=ticket;
   const b=t.b,prev=q.owner[b.id];
   G[i*2]=t.y;
   if(prev<i&&this.list[prev].b===b)G[i*2+1]=prev;
   else{
    G[i*2+1]=q.owner[b.id]=i;
    const k=i*24;
    B[k]=b.x;B[k+1]=b.y;B[k+2]=b.z;B[k+3]=b.cx;B[k+4]=b.cy;B[k+5]=b.cz;
    B[k+6]=b.vx;B[k+7]=b.vy;B[k+8]=b.vz;B[k+9]=b.wx;B[k+10]=b.wy;B[k+11]=b.wz;
    B[k+12]=b.xx;B[k+13]=b.xy;B[k+14]=b.xz;B[k+15]=b.yy;B[k+16]=b.yz;B[k+17]=b.zz;
    B[k+18]=b.inv;B[k+19]=b.kg;B[k+20]=b.mat;B[k+21]=b.refine&&b.history?1:0;B[k+22]=0;
   }
  }
 }
 // Reuse a sticking contact only while it can sustain the required
 // tangential force. A departing tile, a jolt, a tool cut or a change
 // of slope sends the grain straight back through the swept test.
 seat(p,dt,h){
  const t=p.ride;
  if(t.frame!==this.tick||!t.b)return false;
  const b=t.b,r=b.r,s=p.side;
  if(b.sleep||s*r[4]<.65||b.kg<12*p.kg)return false;
  const a=p.px-b.cx,c=t.y+s*t.h-b.cy,d=p.pz-b.cz;
  const x=a*r[0]+c*r[3]+d*r[6],y=a*r[1]+c*r[4]+d*r[7],z=a*r[2]+c*r[5]+d*r[8];
  const nx=s*r[3],ny=s*r[4],nz=s*r[5];
  const X=b.x+x+nx*h,Y=b.y+y+ny*h,Z=b.z+z+nz*h;
  const gap=(X-p.x)**2+(Y-p.y)**2+(Z-p.z)**2;
  if(gap>(.023+dt*.96)**2)return false;
  const u=b.vx+b.wy*z-b.wz*y-p.vx,v=b.vy+b.wz*x-b.wx*z-p.vy,w=b.vz+b.wx*y-b.wy*x-p.vz;
  const normal=nx*u+ny*v+nz*w;
  const vel2=u*u+v*v+w*w,mu=environment.book.friction[64*p.m+b.mat];
  if(normal<=1e-6||normal>1.13||vel2>normal*normal*(1+mu*mu))return false;
  // Solve the shared velocity along the required impulse. rhs has
  // a constant translational and a quadratic rotational term.
  const k=1/(1/p.kg+b.inv+(rhs(b,x,y,z,u,v,w)-b.inv)/vel2);
  impulse(b,x,y,z,-u*k,-v*k,-w*k);
  if(b.refine)carried(b,x,y,z,-u*k,-v*k,-w*k);
  p.vx+=u*k/p.kg;p.vy+=v*k/p.kg;p.vz+=w*k/p.kg;p.spin=0;
  p.x=X;p.y=Y;p.z=Z;
  this.impacts++;this.up-=v*k;this.total+=normal*k;this.work+=.5*k*vel2;
  return true;
 }
 finishKernel(){
  const q=this.fast,S=q.stats,B=q.bearing;
  this.impacts=S[0];this.up=S[1];this.total=S[2];this.work=S[3];
  this.best=S[4]<0?null:this.list[S[4]];this.when=S[5];this.side=S[6];
  this.depth=S[7];this.x=S[8];this.z=S[9];
  for(let i=0;i<this.n;i++){
   const k=i*24;
   if(q.guide[i*2+1]!==i||!B[k+22])continue;
   const b=this.list[i].b;
   b.vx=B[k+6];b.vy=B[k+7];b.vz=B[k+8];
   b.wx=B[k+9];b.wy=B[k+10];b.wz=B[k+11];
  }
 }
 test(p,ox,oy,oz,dt,h){
  const px=p.x,py=p.y,pz=p.z,dx=px-ox,dy=py-oy,dz=pz-oz;
  // A midpoint lookup includes the whole path of an ordinary chip.
  // Walk more bins for fast projectiles and coarsened, larger grains.
  const length=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz));
  const n=length*.5+h<=extent?1:Math.max(1,Math.ceil(length/Math.max(.3,2*(extent-h))));
  const now=this.now,steps=Math.min(4,Math.max(1,Math.round(dt*60)));
  const tr=this.transforms,off=steps*6+2,earlier=now-steps*15,prev=earlier<0?earlier+75:earlier;
  const head=this.head,map=this.groups;this.when=1.000001;this.best=null;
  for(let m=0;m<n;m++){
   const f=(m+.5)/n;
   const ix=Math.floor((ox+f*dx)*scale)&63,iy=Math.floor((oy+f*dy)*scale)&63,iz=Math.floor((oz+f*dz)*scale)&63;
   // Higher slots are visited first, including between words. The
   // earlier test therefore wins an exact time-of-contact tie.
   // Keep the original descending iteration for small fields and
   // for fields too large to represent in a single 32-bit mask.
   let marked=map?map[(ix>>1)+((iz>>1)<<5)+((iy>>2)<<10)]:0;
   let w=(this.n-1)>>5;
   while(w>=0){
    if(map){
     if(!marked)break;
     w=31-Math.clz32(marked);marked^=1<<w;
    }
    const k=w*192,page=w<<5;w--;
    let bits=head[k+ix]&head[k+64+iy]&head[k+128+iz];
    while(bits){
     const id=31-Math.clz32(bits);bits^=1<<id;
     const index=page+id,v0=index<<5;
     const ax=px-tr[v0+2],ay=py-tr[v0+3],az=pz-tr[v0+4];
     const end=tr[v0+5]*ax+tr[v0+6]*ay+tr[v0+7]*az;
     let j=prev;
     let a,c,d,start;
     if(tr[v0+1]>=steps){
      const o=v0+off;
      a=ox-tr[o];c=oy-tr[o+1];d=oz-tr[o+2];
      start=tr[o+3]*a+tr[o+4]*c+tr[o+5]*d;
     }else{
      const t=this.list[index],b=t.b,q=t.poses,r=b.r;
      const X=ox-b.x,Y=oy-b.y,Z=oz-b.z;
      a=ox-q[now]+dt*(b.vx+b.wy*Z-b.wz*Y);
      c=oy-q[now+1]+dt*(b.vy+b.wz*X-b.wx*Z);
      d=oz-q[now+2]+dt*(b.vz+b.wx*Y-b.wy*X);
      j=now;start=r[3]*a+r[4]*c+r[5]*d;
     }
     const half=tr[v0],edge=half+h;
     const s=start>0?1:-1;
     if(s*end>=edge||s*start<half-.004||s*(start-end)<1e-8)continue;
     const time=Math.max(0,(start-s*edge)/(start-end));
     if(time>=this.when)continue;
     const t=this.list[index],q=t.poses,r=t.b.r,x=ax,y=ay,z=az;
     const u=(q[j+3]*a+q[j+4]*c+q[j+5]*d)*(1-time)+(r[0]*x+r[1]*y+r[2]*z)*time;
     const v=(q[j+9]*a+q[j+10]*c+q[j+11]*d)*(1-time)+(r[6]*x+r[7]*y+r[8]*z)*time;
     if(!inside(s>0?t.above:t.below,(u+t.x)*U,(v+t.z)*U))continue;
     // Test the oblique band's cell only for a prospective hit.
     // Distant strips alias every 64 cells. Try each possible copy
     // in the original swept bounds, even for a very wide slab.
     if(!inBand(this.strips,index<<3,ix,iy,iz,tr[v0+5],tr[v0+6],tr[v0+7]))continue;
     this.when=time;this.best=t;this.side=s;this.depth=s*end;this.x=u;this.z=v;
     if(!time){collide(this,p,dt,h);return true;}
    }
   }
  }
  if(this.best)collide(this,p,dt,h);
  return !!this.best;
 }
}
