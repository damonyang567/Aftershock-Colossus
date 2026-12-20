import {BedHistory} from './cover.js';
import {wireBounds,nearWire} from './strand.js';
import {crossing} from '../games/folds.js';
import {coastShot,guideShot,radioShot} from '../games/longshot.js';
import {flightBand} from './space.js';
import {prime,thrust,slugRound} from './rocket.js';
import {length} from './matter.js';
import {rayBox} from './runs.js';

// An active ship can flood for minutes without any loose bodies.
// Empty history slots share these until their first moving geometry.
const emptyBounds=new Float32Array(0),emptyPoses=new Float64Array(0);

// The regular contact query sees each span in its original local
// frame. Fracture replaces a body's spans, never changes them in place.
// Keep that immutable list and the fifteen doubles used by local().
// Only run a narrow test for broad boxes that can meet the flight.
function touches(q,j,x,y,z,dx,dy,dz,far){
 if(far==null)return true;
 const p=q.poses;
 const h=j*3;
 x-=p[h];y-=p[h+1];z-=p[h+2];
 const u=p[h+3]+x*p[h+6]+y*p[h+7]+z*p[h+8];
 const v=p[h+4]+x*p[h+9]+y*p[h+10]+z*p[h+11];
 const w=p[h+5]+x*p[h+12]+y*p[h+13]+z*p[h+14];
 const ix=1/(dx*p[h+6]+dy*p[h+7]+dz*p[h+8]||1e-10);
 const iy=1/(dx*p[h+9]+dy*p[h+10]+dz*p[h+11]||1e-10);
 const iz=1/(dx*p[h+12]+dy*p[h+13]+dz*p[h+14]||1e-10);
 const shape=q.shapes[j/5];
 for(let i=0;i<shape.size;i++)if(rayBox(shape.span(i),u,v,w,ix,iy,iz,far))return true;
 return false;
}

// A command cannot affect a wall before the projectile gets there.
// Use the actual collision geometry from that step. If the flight
// might touch anything, the chronological solver takes the actual shot.
// A clear result has no contact, chip support, ignition or random state.
export class Airgap{
 constructor(s,span=98,low=.01){
  this.low=low;
  // Use the skyline that existed at each step. A rocket can pass
  // through the air above a roof which has already fallen.
  this.field=s.field;this.site=s.site;
  this.removedAt=s.field.removedAt=new Uint32Array(20*28672);
  // Four-metre columns cover the full signed 16-bit world. Only a
  // live multiplayer flight history needs this small removal ledger.
  this.outerCuts=s.field.outerCuts=new Uint32Array(256*256);
  this.roofs=null;this.revision=-1;
  // A fresh rock landing across the city must not shadow a shot
  // from an empty street. Keep local upper bounds monotonically
  // through this one short forecast, including removed piles.
  this.bed=s.chips.rocketEdits=new BedHistory(s.chips);
  const high=this.high=s.chips.rocketTops=new Float32Array(512*896);
  if(low<0)high.fill(-Infinity);
  const outer=this.outer=s.chips.rocketOuter=new Map();
  for(const c of s.chips.piles.values())for(let r=c;r;r=r.below){
   if(r.page<0){if(r.y>(outer.get(r.k)??-Infinity))outer.set(r.k,r.y);}
   else if(r.y>high[r.page])high[r.page]=r.y;
  }
  this.history=Array(Math.max(12,Math.min(192,span+10)));this.last=-1;
 }
 resize(span){
  const n=Math.max(12,Math.min(192,span+10));
  if(n===this.history.length)return;
  // Preserve the last n complete slices across the handoff. Neither
  // body poses nor fracture geometry needs copying to change the ring.
  const ring=Array(n);
  for(const q of this.history)if(q&&q.tick>this.last-n)ring[q.tick%n]=q;
  this.history=ring;
 }
 close(s){
  if(s.chips.rocketEdits===this.bed)s.chips.rocketEdits=null;
  this.bed=null;
  if(s.chips.rocketTops===this.high)s.chips.rocketTops=null;
  if(s.chips.rocketOuter===this.outer)s.chips.rocketOuter=null;
  if(s.field.removedAt===this.removedAt)s.field.removedAt=null;
  if(s.field.outerCuts===this.outerCuts)s.field.outerCuts=null;
  this.outerCuts=this.removedAt=null;
  this.history.length=0;this.guidance=null;this.roofs=this.high=this.outer=this.field=this.site=null;
 }
 // Longshots approach from open water, after the solver has moved the
 // debris. Record the outer edge at that instant, not at rocket launch.
 // A contact by any pilot could have changed it mid-pass. Leave a gap.
 recordGuidance(s,tick,list){
  if(this.last!==tick)return;
  let active=false;
  for(const d of list.values()){
   if(d.end===1||!d.end&&d.tap===d.age)return;
   if(!d.end&&!d.cuts)active=true;
  }
  if(!active)return;
  let edge=-Infinity,top=-Infinity;
  for(const b of s.moves.bodies.values()){
   edge=Math.max(edge,b.x+b.radius);top=Math.max(top,b.y+b.radius);
  }
  const history=this.guidance||(this.guidance=Array(24));
  const at=tick+1,shots=new Map();
  for(const [owner,d] of list)if(!d.end&&!d.cuts)shots.set(owner,{...d});
  history[at%history.length]={at,edge,top,revision:s.field.revision,shots};
 }
 // A different pilot can puncture a wall midway through this tick.
 // Keep the earliest revision and include the moving bounds seen by
 // every clear flight. A hit itself can never be steered through.
 recordPilot(s,tick,d){
  if(this.last!==tick)return;
  // A 700 ms gap needs 42 steps and the state just before them.
  const at=tick+1,history=this.guidance||(this.guidance=Array(43)),i=at%history.length;
  let q=history[i];
  if(d.end||d.cuts){
   if(q?.at===at&&(d.end===1||d.tap===d.age))q.changed=true;
   return;
  }
  if(q?.at!==at)history[i]=q={at,edge:-Infinity,top:-Infinity,near:Infinity,far:-Infinity,revision:s.field.revision,shots:new Map(),changed:true};
  if(q.changed){
   for(const b of s.moves.bodies.values()){
    // A tilted wall's sphere can cover another flight well out
    // over the water. Use the same padded box as the launch history.
    const r=b.r;
    if(b.radius<=1||!r){
     q.edge=Math.max(q.edge,b.x+b.radius);q.top=Math.max(q.top,b.y+b.radius);
     q.near=Math.min(q.near,b.z-b.radius);q.far=Math.max(q.far,b.z+b.radius);
     continue;
    }
    const x=b.x+r[0]*b.ox+r[3]*b.oy+r[6]*b.oz;
    const z=b.z+r[2]*b.ox+r[5]*b.oy+r[8]*b.oz;
    const w=Math.abs(r[2])*b.hx+Math.abs(r[5])*b.hy+Math.abs(r[8])*b.hz+.004;
    q.edge=Math.max(q.edge,x+Math.abs(r[0])*b.hx+Math.abs(r[3])*b.hy+Math.abs(r[6])*b.hz+.004);
    q.near=Math.min(q.near,z-w);q.far=Math.max(q.far,z+w);
    q.top=Math.max(q.top,b.y+b.radius);
   }
   q.changed=false;
  }
  q.shots.set(d.owner,{...d});
 }
 // A removed obstacle anywhere on the segment invalidates a present-day
 // trace. Check both collision tables when the ray straddles the coast.
 unchanged(q,a,b,c,d){
  const f=this.field;
  if(!f.edits||f.revision>4294967295||f.outerCuts!==this.outerCuts)return false;
  for(let z=Math.floor(c);z<=d;z++)for(let x=Math.floor(a);x<=b;x++){
   if(x>=-64&&x<64&&z>=-160&&z<64){
    if(f.edits[x+64+(z+160)*128]>q.revision)return false;
   }else if(this.outerCuts[(x>>2)+128+((z>>2)+128)*256]>q.revision)return false;
  }
  return true;
 }
 // Replay only one pilot's controls, starting just before that tick's
 // actions. Retain corrected intermediate states for an older packet
 // arriving next. Never publish a partial trajectory on a failed trial.
 steer(live,now,turns,launch){
  const history=this.guidance,owner=live.owner,start=turns[0].tick;
  let base;
  if(launch){
   // History begins after the first step. Recreate just its initial
   // pose on a private map, then require the usual swept checks.
   const trial={state:{},game:live.miami?{id:102}:undefined};
   radioShot(trial,launch);
   base=trial.state.longshots?.get(owner);
  }else{
   const row=history[start%history.length];
   if(row?.at!==start)return false;
   base=row.shots.get(owner);
  }
  if(!base||base.id!==live.id||base.age+now-start!==live.age)return false;
  const d={...base},updates=[];
  let i=0;
  for(let t=start;t<=now;t++){
   while(i<turns.length&&turns[i].tick===t)guideShot(d,turns[i++]);
   if(t===now)break;
   const q=history[(t+1)%history.length];
   if(q?.at!==t+1||!q.shots.has(owner))return false;
   const x=d.x,y=d.y,z=d.z,far=coastShot(d);
   if(!far)return false;
   const a=Math.min(x,d.x)-.001,sole=Math.min(y,d.y)-.001;
   // Stay beyond or above all moving bodies. Inside the fixed map,
   // only an unchanged collision index can certify an exact miss.
   const b=Math.max(x,d.x)+.001,c=Math.min(z,d.z)-.001,e=Math.max(z,d.z)+.001;
   if(!(a>q.edge||sole>q.top||c>q.far||e<q.near))return false;
   if(a<=this.field.x1+1&&(q.revision!==this.field.revision&&(q.changed===undefined||!this.unchanged(q,a,b,c,e))||
      this.field.ray(x,y,z,d.dx,d.dy,d.dz,far)))return false;
   if(!this.clearBed(a,b,c,e,sole))return false;
   updates.push([q,{...d}]);
  }
  if(i!==turns.length)return false;
  for(const [q,shot] of updates)q.shots.set(owner,shot);
  Object.assign(live,d);
  return true;
 }
 mark(s,tick){
  const h=tick%this.history.length;
  const q=this.history[h]||(this.history[h]={bounds:emptyBounds,poses:emptyPoses,shapes:[]});
  // A collapse rarely changes more than a few bands of the skyline.
  // Preserve old heights even after a repair. Only the exact ray may
  // decide whether a wall that changed under those heights was hit.
  if(!this.site?.exactCrewRays&&s.field.revision!==this.revision){
   const src=s.field.ceiling,prior=this.roofs,edits=s.field.skyEdits;
   let next=prior;
   for(let i=0,k=0;i<src.length;i+=1024,k++){
    if(prior&&edits&&edits[k]<=this.revision)continue;
    if(next===prior)next=prior?prior.slice():[];
    next[k]=src.slice(i,i+1024);
   }
   this.roofs=next;
  }
  this.revision=s.field.revision;
  q.roofs=this.roofs;q.revision=this.revision;
  q.bedStamp=this.bed?++this.bed.stamp:0;
  // Entries are immutable. Preserve the pair that actually existed on
  // this tick, even if its owner has moved or closed it since then.
  q.gates=s.folds?.length>=2?s.folds.slice():null;
  // A late rocket may have passed through a line that has since
  // broken. Only overlapping paths need a chronological collision test.
  q.ties=(s.wires?.length||0)*6;
  if(q.ties){
   if(!q.cords||q.cords.length<q.ties)q.cords=new Float64Array(q.ties);
   for(let i=0;i<q.ties;i+=6)wireBounds(s.wires[i/6],q.cords,i);
  }
  const count=s.moves.bodies.size;
  if(q.bounds.length<5*count){
   // A helicopter or a small convoy can be the only moving geometry
   // for an entire history window. Grow to blast size on first demand.
   const capacity=count<=16?16:count<=192?192:count+128;
   q.bounds=new Float32Array(5*capacity);
   q.poses=new Float64Array(15*capacity);
  }
  const t=q.bounds,poses=q.poses;
  let i=0;
  for(const b of s.moves.bodies.values()){
   const r=b.r,dx=b.hx,dy=b.hy,dz=b.hz;
   const top=b.y+r[1]*b.ox+r[4]*b.oy+r[7]*b.oz+Math.abs(r[1])*dx+Math.abs(r[4])*dy+Math.abs(r[7])*dz+.004;
   if(top<this.low)continue;
   const x=b.x+r[0]*b.ox+r[3]*b.oy+r[6]*b.oz,h=Math.abs(r[0])*dx+Math.abs(r[3])*dy+Math.abs(r[6])*dz+.004;
   const z=b.z+r[2]*b.ox+r[5]*b.oy+r[8]*b.oz,w=Math.abs(r[2])*dx+Math.abs(r[5])*dy+Math.abs(r[8])*dz+.004;
   q.shapes[i/5]=b.shape;
   const slot=i*3;
   poses[slot]=b.x;poses[slot+1]=b.y;poses[slot+2]=b.z;
   poses[slot+3]=b.cx;poses[slot+4]=b.cy;poses[slot+5]=b.cz;
   poses[slot+6]=r[0];poses[slot+7]=r[1];poses[slot+8]=r[2];
   poses[slot+9]=r[3];poses[slot+10]=r[4];poses[slot+11]=r[5];
   poses[slot+12]=r[6];poses[slot+13]=r[7];poses[slot+14]=r[8];
   t[i++]=top;t[i++]=x-h;t[i++]=x+h;t[i++]=z-w;t[i++]=z+w;
  }
  q.shapes.length=i/5;
  q.tick=this.last=tick;q.size=i;q.gravel=s.chips.top;q.index=s.effects.length;
 }
 clearBed(a,b,c,d,sole){
  const x0=Math.floor(a*4),x1=Math.floor(b*4),z0=Math.floor(c*4),z1=Math.floor(d*4);
  for(let k=z0;k<=z1;k++)for(let j=x0;j<=x1;j++){
   // The marina lies outside the dense city page. Its shelves are
   // addressed by the same quarter-metre key as the live contact test.
   const top=j> -256&&j<255&&k> -640&&k<255
     ?this.high[j+256+(k+640)*512]:this.outer.get(j+8192*k);
   if(top>=sole)return false;
  }
  return true;
 }
 clear(tick,x,y,z,u,v,w,dx,dy,dz,far,omit=null){
  const q=this.history[tick%this.history.length],sole=Math.min(y,v)-.001;
  if(!q||q.tick!==tick||!(sole>this.low))return false;
  for(let i=0;i<q.ties;i+=6)if(nearWire(q.cords,i,x,y,z,u,v,w))return false;
  const a=Math.min(x,u)-.001,b=Math.max(x,u)+.001,c=Math.min(z,w)-.001,d=Math.max(z,w)+.001;
  if(!(a>=-410&&b<410&&c>=-410&&d<410))return false;
  const inside=a>=-64&&b<64&&c>=-160&&d<64;
  // The outer districts use the sparse collision index. Its exact ray
  // is still authoritative if nothing was removed from the region.
  // A segment crossing the page boundary needs both histories.
  const field=this.field;
  if(!inside&&field.sparseRemoval>q.revision){
   if(!this.outerCuts||field.outerCuts!==this.outerCuts||field.revision>4294967295)return false;
   for(let k=Math.floor(c)>>2;k<=Math.floor(d)>>2;k++)
    for(let j=Math.floor(a)>>2;j<=Math.floor(b)>>2;j++)
     if(this.outerCuts[j+128+(k+128)*256]>q.revision)return false;
  }
  // A column that was once high may contain a clear gap. Require
  // the exact ray and a history of everything removed along it.
  if(sole<=q.gravel&&!this.clearBed(a,b,c,d,sole)&&
     !this.bed?.clear(q.bedStamp,x,y,z,dx,dy,dz,far))return false;
  // A canopy or sign above the street is not a wall. Where the
  // skyline is ambiguous, an unchanged column still has the exact
  // original geometry. Recheck the whole segment, including leaves.
  // River-level shots are below the city's skyline. There are no
  // historical removal bands below zero, so require an unchanged
  // column and test its exact spans, even when its roof looks clear.
  let narrow=!inside||sole<0,fresh=true;
  // A shot at the boundary can cover both sets of columns. Check
  // the inner portion too. We still trace the entire remaining ray.
  for(let k=Math.max(-160,Math.floor(c));k<=d&&k<64;k++)for(let j=Math.max(-64,Math.floor(a));j<=b&&j<64;j++){
   const col=j+64+(k+160)*128;
   if(!q.roofs||q.roofs[col>>10][col&1023]>=sole*80)narrow=true;
   if(!field.edits)fresh=false;
   else if(field.edits[col]>q.revision){
    // The current ray still tests every surviving span and any new
    // obstacle. Fall back to ordered replay for any possibly missing
    // contact, including point-blank fire, ledges and repaved slabs.
    const top=Math.max(y,v)+.001;
    if(sole<0||top>=68||field.revision>4294967295||field.removedAt!==this.removedAt)fresh=false;
    else for(let band=flightBand(Math.floor(sole));band<=flightBand(Math.floor(top));band++){
     if(this.removedAt[band*28672+col]>q.revision){fresh=false;break;}
    }
   }
  }
  if(narrow&&(!fresh||far==null||field.ray(x,y,z,dx,dy,dz,far,true,omit==null?null:this.site.nodes[omit])))return false;
  const r=q.bounds;
  for(let j=0;j<q.size;j+=5)if(r[j]>=sole&&r[j+1]<=b&&r[j+2]>=a&&r[j+3]<=d&&r[j+4]>=c&&touches(q,j,x,y,z,dx,dy,dz,far))return false;
  return true;
 }
 shot(a,end,prefix=false,gravity=9.81){
  // A nuke consumes a per-round charge. It must go through act().
  if(a.tool===0&&a.mat===250)return null;
  if(a.tick>=end||a.tick+this.history.length-3<end||a.tick<0||!Number.isSafeInteger(a.tick))return null;
  const trial={site:this.site,rounds:[],emit(k,x,y,z,p,m,dx,dy,dz){return this.flash={k,x,y,z,p,m,dx,dy,dz}}};
  let open=true;
  const slug=a.tool===9;
  if(slug)trial.rounds.push(slugRound(a,gravity));
  else prime(trial,a,(_,x,y,z,u,v,w,d,skip,omit)=>{
   open=this.clear(a.tick,x,y,z,x+u*d,y+v*d,z+w*d,u,v,w,d,omit);
   return !open;
  });
  if(!open)return null;
  const b=trial.rounds[0],rows=[{round:{...b},event:trial.flash,at:a.tick}];
  const dt=1/60;
  for(let t=a.tick;t<end;t++){
   const speed=length(b.vx,b.vy,b.vz),d=dt*speed;
   const u=b.vx/speed,v=b.vy/speed,w=b.vz/speed;
   const gates=this.history[t%this.history.length]?.gates;
   if(gates&&crossing(gates,b,u,v,w,d)||!this.clear(t,b.x,b.y,b.z,b.x+u*(d+.008),b.y+v*(d+.008),b.z+w*(d+.008),u,v,w,d+.008,b.omit)){
    // Keep complete pictures before the first uncertain segment.
    // Nothing in the original forecast beyond this point may be used.
    return prefix&&rows.length>3?{partial:true,rows}:null;
   }
   b.x+=u*d;b.y+=v*d;b.z+=w*d;b.age++;
   if(slug){
    b.vy-=dt*gravity;
    rows.push({at:t+1,round:{...b}});
    continue;
   }
   thrust(b);
   const jet={k:15,x:b.x,y:b.y,z:b.z,p:d,m:b.age,dx:u,dy:v,dz:w,seed:b.seed,owner:b.owner,stop:false};
   rows.push({at:t+1,index:this.history[t%this.history.length].index,round:{...b},event:jet});
  }
  return {round:b,rows};
 }
}
