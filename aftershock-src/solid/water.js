import {environment} from './conditions.js';
import {bedRay} from './cover.js';
import {norm,cubeRoot,sine,cosine} from './scalar.js';
import {sequence,limit} from './matter.js';
import {Space} from './space.js';
import {reweigh} from './mechanics.js';
import {world,impulse,wake} from './motion.js';
import {Drainage} from './drainage.js';
import {openings,discharge,fountain,burst,jet} from './reservoir.js';
import {DROPS} from './wire.js';
const LIMIT=5700;
const MERGE_MASK=2047;
const mergeBin=(i,j,k)=>((i*73856093)^(j*19349663)^(k*83492791))&MERGE_MASK;
const mergeHash=(x,y,z)=>mergeBin(Math.floor(x),Math.floor(y),Math.floor(z));
const inRange=(p,x,y,z)=>{
 const dx=p.x-x,dy=p.y-y,dz=p.z-z;
 return dx*dx+dy*dy+dz*dz<=.263;
};
export class Water{
 constructor(s){
  this.s=s;this.r=sequence(1306875);this.time=0;this.air=[];this.sources=[];
  this.surface=new Drainage(s.field,s.site?.waterBounds);this.open=false;this.version=0;this.expelled=0;this.serial=0;
  this.litres=0;this.checked=false;this.spray=0;this.full=0;this.drain=0;
  this.words=new Float32Array(8*DROPS);
  this.emit=this.release.bind(this);
  this._pool=[];
  this.nearFire=new Uint32Array(128*128);this.firePass=0;
  this._mHead=new Int32Array(MERGE_MASK+1);
  this._mStamp=new Uint32Array(MERGE_MASK+1);
  this._mNext=new Int32Array(LIMIT+256);
  this._mEpoch=0;this._mTick=-1;
  for(const n of s.nodes){
   if(!n.pipe&&!n.vessel)continue;
   this.sources.push(n);this.full+=(n.pipe||n.vessel).full;
  }
 }
 damage(n,where=null){
  if(n.pipe&&n.pipe.litres>0){
   const p=n.pipe;
   if(where&&!p.hit&&norm(where[0]-p.x,where[2]-p.z)<.38)p.hit={x:where[0],y:where[1],z:where[2]};
   if(n.loose){p.hit=null;p.y=.16;}
   p.open=true;this.open=true;
  }
  if(n.vessel&&!n.vessel.broken)this.open=true;
  this.surface.disturb();
 }
 _rebuildMergeHash(){
  const air=this.air,n=air.length;
  const head=this._mHead,stamp=this._mStamp;
  if(this._mNext.length<n)this._mNext=new Int32Array(n+256);
  const next=this._mNext;
  const ep=this._mEpoch=(this._mEpoch+1)>>>0;
  if(ep===0){stamp.fill(0);this._mEpoch=1;}
  const epoch=this._mEpoch;
  for(let j=0;j<n;j++){
   const p=air[j];
   const h=mergeHash(p.x,p.y,p.z);
   next[j]=stamp[h]===epoch?head[h]:-1;
   head[h]=j;stamp[h]=epoch;
  }
  this._mTick=this.time;
 }
 _findMerge(x,y,z){
  const air=this.air,last=air.length-1;
  // Consecutive emissions from a single jet usually hit the last packet.
  if(inRange(air[last],x,y,z))return last;
  if(this._mTick!==this.time)this._rebuildMergeHash();
  const head=this._mHead,stamp=this._mStamp,next=this._mNext,epoch=this._mEpoch;
  const r=.513; // Rounded up from sqrt(.263).
  const x1=Math.floor(x+r),y1=Math.floor(y+r),z1=Math.floor(z+r);
  let best=-1;
  for(let i=Math.floor(x-r);i<=x1;i++){
   for(let j=Math.floor(y-r);j<=y1;j++){
    for(let k=Math.floor(z-r);k<=z1;k++){
     const h=mergeBin(i,j,k);
     if(stamp[h]!==epoch)continue;
     for(let n=head[h];n>best;n=next[n]){
      if(inRange(air[n],x,y,z)){best=n;break;}
     }
    }
   }
  }
  return best;
 }
 _moveMerge(idx,from,to){
  // A weighted average can move a packet into another cell. Keep
  // both chains in descending array order for deterministic ties.
  const head=this._mHead,stamp=this._mStamp,next=this._mNext;
  let prev=-1,n=head[from];
  while(n>idx){prev=n;n=next[n];}
  if(n!==idx){this._mTick=-1;return;}
  if(prev<0)head[from]=next[idx];else next[prev]=next[idx];
  n=stamp[to]===this._mEpoch?head[to]:-1;
  prev=-1;
  while(n>idx){prev=n;n=next[n];}
  next[idx]=n;
  if(prev<0)head[to]=idx;else next[prev]=idx;
  stamp[to]=this._mEpoch;
 }
 release(x,y,z,vx,vy,vz,l,type=0){
  if(l<1e-9)return;
  const air=this.air;
  if(air.length>=LIMIT){
   // Keep the reverse scan's last eligible packet, including across cell walls.
   const j=this._findMerge(x,y,z);
   if(j>=0){
    const p=air[j],q=l/(p.l+l);
    const before=mergeHash(p.x,p.y,p.z);
    p.x+=(x-p.x)*q;p.y+=(y-p.y)*q;p.z+=(z-p.z)*q;
    p.vx+=(vx-p.vx)*q;p.vy+=(vy-p.vy)*q;p.vz+=(vz-p.vz)*q;p.l+=l;
    if(this._mTick===this.time){
     const after=mergeHash(p.x,p.y,p.z);
     if(before!==after)this._moveMerge(j,before,after);
    }
    return;
   }
  }
  const pool=this._pool;
  let p;
  if(pool.length){
   p=pool.pop();
   p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.l=l;p.type=type;p.age=0;p.bounce=0;p.serial=++this.serial;
  }else{
   p={x,y,z,vx,vy,vz,l,type,age:0,bounce:0,serial:++this.serial};
  }
  const idx=air.length;
  air.push(p);
  if(this._mTick===this.time){
   if(idx>=this._mNext.length){
    const grown=new Int32Array(idx+256);grown.set(this._mNext);this._mNext=grown;
   }
   const h=mergeHash(x,y,z);
   this._mNext[idx]=this._mStamp[h]===this._mEpoch?this._mHead[h]:-1;
   this._mHead[h]=idx;this._mStamp[h]=this._mEpoch;
  }
 }
 cut(a,runs){
  // Inspect the rotated vessel in its own coordinates. A shot into
  // the ladder or a hole above the waterline need not spill a drop.
  const field=new Space();field.insert(runs,a);
  openings({field},a);this.open=true;
 }
 rupture(a){
  if(a.broken)return;
  const b=a.carrier;
  const pt=b?world(b,a.x,a.y,a.z):[a.x,a.y,a.z];
  if(a.litres>1)this.s.emit(5,pt[0],pt[1],pt[2],Math.min(2.4,Math.sqrt(a.litres)*.032),10);
  this.expelled+=a.litres;burst(a,this.r,this.emit);this.open=true;
 }
 sprayAt(x,y,z,v){
  if(this.spray>6||v<2.2)return;
  this.spray++;
  this.s.emit(5,x,y,z,Math.min(1.28,.056*v),10,0,-v,0);
 }
 douse(x,y,z,litres){
  if(litres<.045)return;
  // Every fourth drop of a fountain asks this of every flame. A walk over
  // a map's pairs makes one array a step, so the flame knows its own name.
  const f=this.s.fires;
  for(const p of f.values()){
   const dx=p.x-x,dy=p.y-y,dz=p.z-z;
   if(dx*dx+dy*dy+dz*dz>.447)continue;
   this.s.emit(5,p.x,p.y,p.z,1,47);f.delete(p.id);
  }
 }
 jets(dt){
  const s=this.s;
  let running=false;
  for(const n of this.sources){
   const a=n.vessel;
   if(n.pipe){
    const p=n.pipe;
    if(!p.open||p.litres<=0)continue;
    if(!p.age)s.emit(5,p.x,p.y,p.z,1.19,10);
    if(this.time%18===1)s.emit(5,p.x,p.y+.11,p.z,.36,10);
    const q=fountain(p,dt,this.r,this.emit);
    this.expelled+=q;running=true;continue;
   }
   if(!a||a.broken||a.litres<=.00001)continue;
   if(n.loose){
    const b=a.carrier;
    if(b&&this.s.moves.byID[b.id]===b){
     running=!b.sleep||running;
     if(!a.ports.length)continue;
     const q=discharge(a,dt,this.r,(x,y,z,u,v,w,l,k)=>jet(b,x,y,z,u,v,w,l,k,this.emit));
     if(q>0){
      this.expelled+=q;running=true;
      reweigh(b);
     }
     continue;
    }
    this.rupture(a);running=true;continue;
   }
   if(a.stamp!==n.stamp){
    a.stamp=n.stamp;openings(s,a);
   }
   if(!a.ports.length)continue;
   const q=discharge(a,dt,this.r,this.emit);
   if(q>0){
    this.expelled+=q;running=true;
    if(Math.abs(a.litres-a.last)>56||a.level-a.low<.001){
     a.last=a.litres;
     if(n.frame){n.frame.dirty=true;n.frame.revision++;}
    }
   }
  }
  this.open=running;
 }
 track(dt){
  // Tracking moves packets and reuses vacated slots. Surface drainage
  // can emit again on this tick, so the jets' chains are no longer valid.
  this._mTick=-1;
  const s=this.s,r=this.r,air=this.air,pool=this._pool;
  const field=s.field,chips=s.chips,moves=s.moves,surface=this.surface;
  const burn=s.fires.size>0,hasChips=chips.piles.size>0,chipsTop=chips.top,hasBodies=moves.bodies.size>0;
  // During this walk, water can remove a fire but cannot introduce
  // a new one. Cover its 0.669 m reach with two-metre squares.
  // Wraps can add candidates. Never reject a possible soaking.
  const near=this.nearFire;
  let pass=0;
  if(near&&air.length>68&&s.fires.size>9){
   pass=this.firePass=(this.firePass+1)>>>0;
   if(!pass){near.fill(0);pass=this.firePass=1;}
   for(const f of s.fires.values()){
    const x0=Math.floor((f.x-.67)*.5)&127,x1=Math.floor((f.x+.67)*.5)&127;
    const z0=(Math.floor((f.z-.67)*.5)&127)<<7,z1=(Math.floor((f.z+.67)*.5)&127)<<7;
    near[x0+z0]=near[x1+z0]=near[x0+z1]=near[x1+z1]=pass;
   }
  }
  const gravDt=environment.book.gravity*dt,floorLim=environment.book.floor-.38,area=s.site?.waterBounds;
  const drag3=dt*.041*.25,drag0=dt*.028*.25,time=this.time;
  for(let i=air.length-1;i>=0;i--){
   const p=air[i];
   p.age+=dt;p.vy-=gravDt;
   const v2=p.vx*p.vx+p.vy*p.vy+p.vz*p.vz;
   const spd=Math.sqrt(v2);
   const rate=1/(1+(p.type===3?drag3:drag0)*spd);
   p.vx*=rate;p.vy*=rate;p.vz*=rate;
   const dx=p.vx*dt,dy=p.vy*dt,dz=p.vz*dt;
   // Above both surfaces a parcel is in free flight. The skyline
   // covers every metre bucket along this segment and keeps a small
   // pad at the lower end of the sweep for grazing intersections.
   const low=p.y+(dy<0?dy:0)-1e-7;
   let h=field.above(p.x,low,p.z,p.x+dx,p.z+dz)?null:field.ray(p.x,p.y,p.z,dx,dy,dz,1,false);
   // Intercept the first fan of droplets on exposed aggregate. After
   // the splash, the rest can infiltrate down to a sealed surface.
   if(!p.bounce&&dy<0&&hasChips&&low<=chipsTop)h=bedRay(chips,p.x,p.y,p.z,dx,dy,dz,h?h.d:1)||h;
   const t=h?(h.d>.001?h.d-.001:0):1;
   p.x+=dx*t;p.y+=dy*t;p.z+=dz*t;
   if(burn&&((i+time)&3)===0&&(!pass||near[(Math.floor(p.x*.5)&127)+((Math.floor(p.z*.5)&127)<<7)]===pass))this.douse(p.x,p.y,p.z,p.l);
   const ground=h&&h.ny>0.5?p.y:null;
   if(!h&&p.vy<0&&hasBodies&&p.age>.16&&(p.bounce<2||p.l>1&&v2>98)){
    const q=moves.bed(p.x,p.y,p.z);
    if(q&&p.l>1&&v2>98&&q.owner.kg<23&&q.owner.sleep){
     const b=q.owner,w=Math.min(b.kg*.71,p.l*.32);
     wake(b);impulse(b,p.x-b.x,p.y-b.y,p.z-b.z,p.vx*w,p.vy*w,p.vz*w);moves.awake++;
    }
    if(q&&p.bounce<2){
     p.y=q.y+.013;p.vy=Math.min(1.49,-p.vy*.153);
     p.vx=p.vx*.69+(r()-.5)*2.18;p.vz=p.vz*.69+(r()-.5)*2.18;
     p.bounce++;this.sprayAt(p.x,p.y,p.z,spd);continue;
    }
   }
   if(ground!==null){
    const speed=p.vy<0?-p.vy:0;
    if(p.bounce===0&&speed>3.8){
     // A thin, low secondary fan carries part of the water outward.
     this.sprayAt(p.x,ground,p.z,speed);
     if(p.l>.241&&air.length<3850){
      const ang=r()*6.283,frac=.236+r()*.31;
      const spread=Math.min(4.18,.181*speed+1.03);
      this.release(p.x,ground+.031,p.z,p.vx*.45+cosine(ang)*spread,.63+r()*1.43,p.vz*.45+sine(ang)*spread,p.l*frac,4);
      p.l*=1-frac;
     }
    }
    if(burn&&(!pass||near[(Math.floor(p.x*.5)&127)+((Math.floor(p.z*.5)&127)<<7)]===pass))this.douse(p.x,ground,p.z,p.l);
    if(h.bed){p.bounce++;p.vy*=.48;p.vx*=.71;p.vz*=.71;continue;}
    if(surface.deposit(p.x,ground,p.z,p.l,speed)){
     const last=air.length-1;air[i]=air[last];air.pop();
     if(pool.length<LIMIT)pool.push(p);
     continue;
    }
   }
   if(h){
    if(h.d<=.000001){
     // A broken tank can put a parcel inside a former brace. Let it
     // escape the occupied cell before testing a new intersection.
     p.x+=dx;p.y+=dy;p.z+=dz;
    }else{
     const dot=p.vx*h.nx+p.vy*h.ny+p.vz*h.nz;
     p.x+=.009*h.nx;p.y+=.009*h.ny;p.z+=.009*h.nz;
     p.vx=.77*(p.vx-1.27*dot*h.nx)+(r()-.5)*.62;
     p.vz=.77*(p.vz-1.27*dot*h.nz)+(r()-.5)*.62;
     p.vy=.82*(p.vy-1.154*dot*h.ny);p.bounce++;
     if(ground!==null){p.vx+=(r()-.5)*1.44;p.vz+=(r()-.5)*1.44;}
    }
   }
   if(p.y<floorLim||p.age>7.3||(area?p.x<area[0]||p.z<area[1]||p.x>area[2]||p.z>area[3]:p.x>58||p.x<-58||p.z>54||p.z<-54)){
    this.drain+=p.l;
    const last=air.length-1;air[i]=air[last];air.pop();
    if(pool.length<LIMIT)pool.push(p);
   }
  }
 }
 busy(){return !!(this.open||this.air.length||this.surface.active);}
 step(){
  this.time++;this.spray=0;
  if(this.open)this.jets(1/60);
  if(this.air.length)this.track(1/60);
  if(!(this.time%4)&&this.surface.active)this.surface.step(this.emit);
  this.version++;
 }
 stats(){
  let reservoirs=0,airborne=0,pools=0;
  for(const n of this.sources)reservoirs+=(n.vessel||n.pipe).litres;
  for(const p of this.air)airborne+=p.l;
  for(const c of this.surface.tiles.values())pools+=c.l;
  const drains=this.drain+this.surface.lost;
  return {reservoirs,airborne,pools,drains,delta:this.full-airborne-pools-drains-reservoirs};
 }
 // What is not a pool: the tanks, then every drop in the air.
 pack(){
  const out=this.words,cap=out.length;
  let i=0;
  for(const n of this.sources)if(n.vessel){
   const a=n.vessel;
   if(a.broken||a.level<.023||a.openings)continue; // A non-circular basin draws its own surface.
   const p=a.carrier?world(a.carrier,a.x,a.y+a.level,a.z):[a.x,a.y+a.level,a.z];
   out[i++]=p[0];out[i++]=p[1];out[i++]=p[2];out[i++]=10+a.r;
   out[i++]=out[i++]=out[i++]=out[i++]=0;
  }
  for(const p of this.air){
   if(i+8>cap)break;
   out[i++]=p.x;out[i++]=p.y;out[i++]=p.z;out[i++]=.06204*cubeRoot(p.l);
   out[i++]=p.vx;out[i++]=p.vy;out[i++]=p.vz;out[i++]=((p.serial&1023)<<3)+p.type+p.age*.12;
  }
  return out.slice(0,i);
 }
}
