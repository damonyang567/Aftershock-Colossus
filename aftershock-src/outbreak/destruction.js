// Only a worker booted for a Zombies room may interpret these tools.
// Keep the map id and solver intact, including its reset and replay rules.
import {blastSlot} from './hull.js';
import {zombieMap} from '../games/entry.js';
import {impactStrike} from './combat/surface.js';
import {rocketStrike} from './combat/rocket.js';
import {crushSpeed,crushStride} from './cover.js';
import {S} from '../solid/runs.js';
import {plant,transparent} from '../solid/matter.js';

const structural=new Set(['rubble','wall','slab','plate','beam','post','capital','roof','stair','stub']);
const masonry=u=>u&&(u.frameKg||structural.has(u.kind));
function validPose(b){
 const r=b.r;
 if(!r)return b.x1>b.x0&&b.y1>b.y0&&b.z1>b.z0&&
  Number.isFinite(b.x0+b.y0+b.z0+b.x1+b.y1+b.z1);
 return (b.count===1||Number.isInteger(b.id)&&b.id>0)&&r.length===9&&b.hx>0&&b.hy>0&&b.hz>0&&
  Number.isFinite(b.x+b.y+b.z+b.cx+b.cy+b.cz+b.ox+b.oy+b.oz+b.hx+b.hy+b.hz+
   r[0]+r[1]+r[2]+r[3]+r[4]+r[5]+r[6]+r[7]+r[8]);
}

// Remember only successful cuts, on this solver's own timeline. A cut
// is a hint for awarding a kill, never a lethal volume. Match against
// where the member was released, not where it finally hits the ground.
const cuts=new WeakMap(),origins=new WeakMap();
function recordCut(s,a){
 let recent=cuts.get(s);
 if(!recent)cuts.set(s,recent=[]);
 if(recent.length===32)recent.shift();
 const shot={seed:a.seed,tool:a.tool,x:Math.fround(a.x),y:Math.fround(a.y),z:Math.fround(a.z)};
 const cut={f:s.f,shot,frame:null};
 // A broken footing releases the *other* side of the building too.
 // Keep the edited frame's original sockets local to the worker.
 if(s.frames)for(const frame of s.frames){
  if(frame.dirty&&frame.sockets&&nearCut(shot,frame.sockets)){
   cut.frame=frame.sockets;break;
  }
 }
 recent.push(cut);
}
function nearCut(a,box){
 const r=a.tool===71?3.25:.85;
 const x=Math.max(0,box[0]*S-a.x,a.x-box[3]*S);
 const z=Math.max(0,box[2]*S-a.z,a.z-box[5]*S);
 // A severed post can release the floor directly above it.
 const y=Math.max(0,box[1]*S-a.y-4,a.y-box[4]*S);
 return x*x+y*y+z*z<=r*r;
}
function sourceCut(recent,b,frame){
 if(!recent||!b.bounds)return;
 const bound=origins.get(b);
 if(bound)return bound;
 const released=frame-Math.round(b.age*60),box=b.bounds;
 // Secondary fractures restart their age. They retain the parent
 // lattice, even if the original piece was loose rubble, not a slab.
 const window=b.generation>0?240:60;
 for(let i=recent.length-1;i>=0;i--){
  const a=recent[i],age=released-a.f;
  if(age>window)break;
  if(age<0)continue;
  const f=a.frame;
  // A post can turn into anonymous rubble. Require its rest centre
  // inside these sockets before attributing a distant support failure.
  const inside=f&&box[0]+box[3]>=2*f[0]&&box[0]+box[3]<=2*f[3]&&
   box[2]+box[5]>=2*f[2]&&box[2]+box[5]<=2*f[5]&&box[1]<=f[4]+4/S&&box[4]>=f[1];
  if(inside||nearCut(a.shot,box)){
   origins.set(b,a.shot);return a.shot;
  }
 }
}

// Keep only the 32 strongest candidates. Never allocate or sort a row for
// every flying chip. Scratch references are released before returning.
const limit=32,maxBatch=16;
// On Meridian the street, kerb and lobby are the common walking band.
// Give imminent contacts precedence over masonry several floors up.
// This only affects admission to a saturated list, never damage or
// credit. Capsize can have a fight on any deck.
const priority=(low,high)=>low<2.95&&high>.05?4:1;
const picks=Array.from({length:limit},()=>({body:null,speed:0,vy:0,rank:0,hit:null}));
// One bit per two-metre entrance cell across the signed world lattice.
// Clear on the first eligible sleeper, so an empty street costs nothing.
const rubbleCells=new Uint32Array(512*512/32);
const lastSample=new WeakMap();
const impacts=new WeakMap();
// Mechanics can already have added one 60 Hz step of rest on landing.
// Older support contacts and static failures carry no fresh descent.
const landing=b=>!b.sleep&&!(b.rest>1/60)&&!b.hit?.staticFailure;
function observeImpacts(s){
 const resolve=s?.onImpact;
 if(!resolve)return;
 // The solver can destroy the slab and recycle its ID in one step.
 // Observe the result of the normal impact, without changing the
 // impulse or restoring the original speed to any of the children.
 s.onImpact=b=>{
  resolve(b);
  if(!(b.incoming< -1.45&&b.vy-b.incoming>=1.45&&b.kg>=18)||!landing(b)||
     s.moves.byID[b.id]===b&&b.vy< -1.45||
     b.vehicle||b.fieldOwner!=null||b.onRail||b.bolts||!b.units?.some?.(masonry)||
     b.count===1&&(plant(b.mat)||transparent(b.mat))||!validPose(b))return;
  const speed=crushSpeed(b.kg,b.vx,b.incoming,b.vz);
  if(!speed||!Number.isFinite(b.kg*speed+(b.wx??0)+(b.wy??0)+(b.wz??0)))return;
  let hits=impacts.get(s);
  if(!hits)impacts.set(s,hits=[]);
  if(hits.length===limit)hits.shift();
  // Save the measured pose, never the mutable body. An unbroken steel
  // plate may have already stopped or bounced by the next handoff.
  const row=new Float32Array(7+crushStride);
  const delta=s.f-(lastSample.get(s)?.f??s.f);
  writePose(row,0,row,7,b,b.incoming,speed,interval(delta),s.f);
  hits.push({row,rank:b.kg*speed,cut:sourceCut(cuts.get(s),b,s.f),at:s.f,sent:false});
 };
}
export function fallingSites(s,rubble,status){
 const bodies=s?.moves?.bodies;
 if(!bodies)return [];
 let n=0,least=0,cells=0,seen,outside;
 function consider(rank,b,speed,vy,hit){
  if(n===limit&&rank<=picks[least].rank)return;
  const slot=n<limit?n++:least,q=picks[slot];
  q.body=b;q.speed=speed;q.vy=vy;q.rank=rank;q.hit=hit;
  if(slot===least){
   for(let i=0;i<n;i++)if(picks[i].rank<picks[least].rank)least=i;
  }else if(rank<picks[least].rank)least=slot;
 }
 const hits=impacts.get(s);
 if(hits){
  let keep=0;
  for(const hit of hits){
   const age=s.f-hit.at;
   // Hand over the impact even across a long solver batch. At 60 Hz
   // it must remain available until the next 20 Hz authority step.
   if(age<0||age>maxBatch||hit.sent&&age>2)continue;
   if(age<2){hit.sent=true;hits[keep++]=hit;}
   consider(hit.rank*(rubble?priority(hit.row[1],hit.row[4]):1),null,0,0,hit);
  }
  hits.length=keep;
  if(!keep)impacts.delete(s);
 }
 // Mechanics keeps the same insertion order in its dense body list.
 const all=s.moves.all;
 const list=all&&all.length===bodies.size?all:typeof bodies.values==='function'?bodies.values():bodies;
 const band=rubble&&bodies.size+n>limit?interval(s.f-lastSample.get(s)?.f):0;
 for(const b of list){
  if(!b)continue;
  if(b.sleep){
   // Settled debris is an entrance hint only. Retire a slab immediately
   // when it is moved or re-cut, even when its body number is recycled.
   if(!rubble||b.vehicle||b.hinge||!(b.kg>=18)||b.y0>2||b.y1<.08)continue;
   const x=(b.x0+b.x1)*.5,z=(b.z0+b.z1)*.5;
   if(!Number.isFinite(x+b.y0+b.y1+z)||!(b.x1>b.x0&&b.y1>b.y0&&b.z1>b.z0))continue;
   const col=Math.floor(x/2)+256,row=Math.floor(z/2)+256;
   if((col|row)>>>9){
    // A body can travel outside the original lattice.
    const key=col+','+row;
    if(outside?.has(key)||!b.units?.some?.(masonry))continue;
    (outside??=new Set()).add(key);
   }else{
    seen??=rubbleCells.fill(0);
    const word=row*16+(col>>>5),bit=1<<(col&31);
    if(seen[word]&bit||!b.units?.some?.(masonry))continue;
    seen[word]|=bit;
   }
   const i=(cells++%48)*5;
   rubble[i]=x;rubble[i+1]=b.y0;rubble[i+2]=z;
   rubble[i+3]=(b.x1-b.x0)*.5;rubble[i+4]=(b.z1-b.z0)*.5;
   continue;
  }
  if(b.vehicle||!(b.kg>=18)||b.bolts||b.onRail||b.fieldOwner!=null)continue;
  // A load pivot in Solver.turnHinges is a real toppling structure.
  // An attached door or an unrelated moving prop is not.
  if(b.hinge&&!(b.hinge.time>=0&&b.hinge.time<=.43))continue;
  const {vx=0,vz=0,wx=0,wy=0,wz=0,radius=0,kg}=b;
  let vy=b.vy??0;
  // Contact may already have arrested a fast fall on this exact step.
  // Never use peakFall, which can survive long after the landing.
  if(b.incoming<vy&&b.hit?.speed>1.45&&b.landed>0&&landing(b))vy=b.incoming;
  const tip=Math.sqrt(wx*wx+wy*wy+wz*wz)*radius;
  const speed=crushSpeed(kg,vx,vy,vz,tip);
  if(!speed)continue;
  let rank=kg*speed;
  if(band){
   // Use the swept vertical reach. A rotating wall may already have
   // left the street by the end of this handoff.
   rank*=b.y1>b.y0?
    priority(b.y0-(tip+Math.max(0,vy))*band,b.y1+(tip+Math.max(0,-vy))*band):
    priority(b.y-radius,b.y+radius);
  }
  if(n===limit&&rank<=picks[least].rank||!Number.isFinite(rank+vy)||radius<0||
     b.units&&!b.units.some?.(masonry)||!validPose(b)||
     b.count===1&&(plant(b.mat)||transparent(b.mat)))continue;
  consider(rank,b,speed,vy,null);
 }
 return n?packSites(s,n,status):[];
}
// One authority tick, or the actual batch when the solver is behind.
// Discard long idle and replay gaps. Do not sweep a new shard through
// material it used to be attached to.
const interval=frames=>frames>3&&frames<=maxBatch?frames/60:.05;
function writePose(rows,k,motion,j,b,vy,speed,duration,land){
 const {vx=0,vz=0,wx=0,wy=0,wz=0,r}=b;
 // Newly split bodies have no broadphase box yet. Reconstruct their
 // true pose from the same local dimensions the contact solver uses.
 const hx=r?b.hx:(b.x1-b.x0)*.5,hy=r?b.hy:(b.y1-b.y0)*.5,hz=r?b.hz:(b.z1-b.z0)*.5;
 const dx=r?r[0]*b.ox+r[3]*b.oy+r[6]*b.oz:0;
 const dy=r?r[1]*b.ox+r[4]*b.oy+r[7]*b.oz:0;
 const dz=r?r[2]*b.ox+r[5]*b.oy+r[8]*b.oz:0;
 const x=r?b.x+dx:b.x0+hx,y=r?b.y+dy:b.y0+hy,z=r?b.z+dz:b.z0+hz;
 const a=r?Math.abs(r[0])*hx+Math.abs(r[3])*hy+Math.abs(r[6])*hz:hx;
 const h=r?Math.abs(r[1])*hx+Math.abs(r[4])*hy+Math.abs(r[7])*hz:hy;
 const c=r?Math.abs(r[2])*hx+Math.abs(r[5])*hy+Math.abs(r[8])*hz:hz;
 const u=vx+wy*dz-wz*dy,v=vy+wz*dx-wx*dz,w=vz+wx*dy-wy*dx;
 const back=b.age>=0?Math.min(duration,b.age):duration;
 const ax=a+back*(Math.abs(wy)*c+Math.abs(wz)*h);
 const ay=h+back*(Math.abs(wz)*a+Math.abs(wx)*c);
 const az=c+back*(Math.abs(wx)*h+Math.abs(wy)*a);
 rows[k]=x-ax-Math.max(0,u*back);rows[k+1]=y-ay-Math.max(0,v*back);rows[k+2]=z-az-Math.max(0,w*back);
 rows[k+3]=x+ax-Math.min(0,u*back);rows[k+4]=y+ay-Math.min(0,v*back);rows[k+5]=z+az-Math.min(0,w*back);
 rows[k+6]=speed;
 // One opaque span fills its box. Compound pieces need the movement
 // system's cut geometry to distinguish real walls from empty space.
 motion[j]=r&&b.count!==1?b.id:0;motion[j+1]=b.kg;
 motion[j+2]=u;motion[j+3]=v;motion[j+4]=w;
 motion[j+5]=wx;motion[j+6]=wy;motion[j+7]=wz;
 motion[j+8]=x;motion[j+9]=y;motion[j+10]=z;
 if(r){
  motion[j+11]=b.cx+b.ox;motion[j+12]=b.cy+b.oy;motion[j+13]=b.cz+b.oz;
  for(let t=0;t<9;t++)motion[j+14+t]=r[t];
 }else motion[j+14]=motion[j+18]=motion[j+22]=1;
 motion[j+23]=hx;motion[j+24]=hy;motion[j+25]=hz;motion[j+26]=back;
 motion[j+27]=land;
}
function packSites(s,n,status){
 // Keep the seven-number bounds list readable by itself. Hand both
 // views to the stage in one CPU buffer. Structured clone drops custom
 // properties of typed arrays, so the details travel beside the bounds.
 const data=new Float32Array(n*(7+crushStride));
 const rows=data.subarray(0,7*n),motion=data.subarray(7*n),recent=cuts.get(s);
 let sources,parts;
 let sample=lastSample.get(s);
 if(!sample)lastSample.set(s,sample={f:s.f,interval:.05});
 if(sample.f!==s.f&&Number.isFinite(s.f)){
  sample.interval=interval(s.f-sample.f);
  sample.f=s.f;
 }
 for(let i=0;i<n;i++){
  const q=picks[i],b=q.body,hit=q.hit,j=i*crushStride;
  q.body=q.hit=null;
  let cut;
  if(hit){
   for(let k=0;k<7;k++)rows[i*7+k]=hit.row[k];
   for(let k=0;k<crushStride;k++)motion[j+k]=hit.row[k+7];
   cut=hit.cut;
  }else{
   writePose(rows,7*i,motion,j,b,q.vy,q.speed,sample.interval,0);
   cut=sourceCut(recent,b,s.f);
  }
  // Headless callers have no stage to supply compound geometry. Keep
  // the same rest spans by reference, never a live body or a new mesh.
  if(!status&&motion[j]){
   parts??=new Map();
   const runs=b?.runs;
   if(runs)parts.set(b.id,{runs});
  }
  if(cut)(sources??=[])[i]=cut;
 }
 if(status){
  status.outbreakCrush={motion,sources,frame:s.f};
  return rows;
 }
 // A standalone caller has no second status channel.
 return Object.assign(Array.from(rows),{motion,sources,frame:s.f,parts});
}

export function survivalMap(game){
 if(!zombieMap(game.id))return game;
 // Combat tracks live rockets in the shared checkpoint. The solver
 // receives the impact itself, so no past launch poses are needed.
 return {...game,blastSlot,orderedImpacts:true,crewFlights:false,lastAction:71,
  build:game.id===5?level=>game.build(level,true,true):game.build,
  start(w){
   game.start?.(w);
   observeImpacts(w.solver);
  },
  status(w){
   const status=game.status(w);
   status.outbreakCuts=w.state.outbreakCuts||0;
   const moves=w.solver?.moves;
   if(moves?.bodies?.size&&(game.id!==5||moves.awake!==0)||impacts.has(w.solver)){
    const sites=game.id===2||game.id===101?[]:null;
    const falling=fallingSites(w.solver,sites,status);
    if(sites?.length)status.outbreakRubble=sites;
    if(falling.length)status.outbreakFalling=falling;
   }
   return status;
  },
  action(w,e){
   if(e.tool===70||e.tool===71){
    const s=w.solver,before=s?.total;
    const applied=e.tool===70?impactStrike(w,e):rocketStrike(w,e);
    if(applied&&s.total>before)recordCut(s,e);
    return applied;
   }
   if(e.tool<=game.lastAction)return game.action(w,e);
  }
 };
}
