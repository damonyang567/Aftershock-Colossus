// Offline rules layered over the ordinary map definitions, in their own worker.
// Visual effects are never taken as evidence of a structural hit.
import { U, S, count, subtract, distance2, merge } from '../../aftershock-src/solid/runs.js';
import { wake } from '../../aftershock-src/solid/motion.js';
import {expandGrains} from './districtGrains.mjs';
import { islands } from '../../aftershock-src/solid/lattice.js';
import { BEDROCK, excavate, installGround, drainImpacts } from './terrain.mjs';
import { waveRadius, FRONT_START, BAND } from './timing.mjs';
import {CRATER_RADIUS,CRATER_DEPTH} from './basin.mjs';
export {CRATER_RADIUS,CRATER_DEPTH};
export const SHOCK_IMPULSE=92;
import { expandDistrict } from './blocks.mjs';
import { trackWater } from './waterRows.mjs';
import { StreetPeople } from './streetPeople.mjs';
import { ImpactField } from './impactField.mjs';
import { selectPanel } from './facade.mjs';
import { Atlas } from './atlas.mjs';
import { March } from './march.mjs';
import { MAPS, ACT, RANGE, decodePose, makeRig, sub, length, middle, clamp } from './rig.mjs';

const seed01=(id,seed)=>{
  let r=Math.imul(id+1,0x7feb352d)^seed;
  r=Math.imul(r^(r>>>16),0x846ca68b);
  return ((r^(r>>>16))>>>0)/4294967296;
};
const solid=n=>n.kind!=='road'&&n.kind!=='rollingStock'&&n.kind!=='cargo'&&n.kind!=='trestle';
const framePart=n=>n.frame||['wall','slab','post','roof','beam','viaduct','patch'].includes(n.kind);
const finite=(a)=>[a.x,a.y,a.z].every(Number.isFinite);
function stats(){
  return {transforms:0,wave:0,reach:0,structuralReach:0,structures:0,blastCells:0,blastParts:0,
    groundCells:0,steps:0,heavy:0,stompParts:0,stompStructure:0,bodyParts:0,bodyStructure:0,
    marching:false,rankPoses:0,rankSteps:0,rankHeavy:0,rankBody:0,rankGround:0,rankStomp:0,
    bodyCells:0,stompCells:0,turnHits:0,ramHits:0,pushed:0,poses:0,lastFoot:null,lastBlast:null,
    blastImpulse:SHOCK_IMPULSE,blastPushed:0,postLosses:0,wallLosses:0,crushedFrames:0,launched:0,
    carsThrown:0,carImpacts:0,carCrashes:0,streetDrops:0,severed:0,sectorHits:Array(9).fill(0),sectorFrames:Array(9).fill(0),damage:Array(9).fill(0)};
}
function districtDamage(s,q){
  // A tower still standing with broken glass must not read as a collapsed
  // tower. Count missing and detached structural volume, excluding terrain.
  const key=s.fallen+s.total;
  if(key===q.lastVolume)return;
  q.lastVolume=key;
  const now=q.atlas.update();
  q.stats.damage=q.initial.map((v,i)=>v?clamp(100*(1-now[i]/v),0,100):0);
}
function start(w){
  const state=w.state.colossus={
    stats:stats(),fx:new ImpactField(),impacts:[],impactCells:new Map(),touched:new Set(),thrownCars:new WeakSet(),
    prev:null,pose:null,surge:null,grid:new Map(),until:0,indexed:0,
  };
  state.stats.sectorFrames=w.solver.site.districtCounts.slice();
  expandGrains(w.solver.chips);
  state.stats.grainLayout=2;
  state.atlas=new Atlas(w.solver);
  state.initial=state.atlas.volume.slice();
  trackWater(w.solver.water.surface);
  state.unit=w.solver.site.gridPlan.unit||1;
  w.solver.site.attachCampus?.(w.solver,state);
  state.crowd=new StreetPeople(w,state);
  installReleaseHeight(w.solver,state.fx);
  installGround(w,state);
  index(w.solver,state);
}
// A shoulder or step may cut the entire lowest deck before its columns
// fail. The stock release event uses the missing slab's underside (+Inf)
// to calculate distance, which makes the Web Audio delay invalid. Locate
// that event on the lowest solid member still in the articulated assembly.
function installReleaseHeight(s,fx){
  const release=s.onRelease;
  s.onRelease=(nodes,seat,load,layer)=>{
    const start=s.effects.length;
    const first=release(nodes,seat,load,layer);
    if(first)fx.release(s.f,first);
    if(first?.part){
      for(let i=start;i<s.effects.length;i++){
        const e=s.effects[i];
        if(e.k!==4||e.y!==Infinity)continue;
        let low=first.bounds[1];
        for(const part of first.part.group.parts)if(part?.body)low=Math.min(low,part.body.bounds[1]);
        e.y=low*S;
      }
    }
    return first;
  };
}
// A spatial index over immutable initial footprints. A standing part can only
// shrink. New construction is appended. Mobile bodies have their own pass.
const bucket=(x,z)=>x+z*1024;
function index(s,q){
  for(;q.indexed<s.nodes.length;q.indexed++){
    const n=s.nodes[q.indexed];
    if(n.loose||!solid(n))continue;
    const b=n.bounds;
    for(let j=Math.floor(b[2]/(8*U));j<=Math.floor(b[5]/(8*U));j++)
      for(let i=Math.floor(b[0]/(8*U));i<=Math.floor(b[3]/(8*U));i++){
        const k=bucket(i,j);
        if(!q.grid.has(k))q.grid.set(k,[]);
        q.grid.get(k).push(n);
      }
  }
}
function nearby(q,x,z,r,out,visited){
  for(let j=Math.floor((z-r)/8);j<=Math.floor((z+r)/8);j++)
    for(let i=Math.floor((x-r)/8);i<=Math.floor((x+r)/8);i++){
      const key=bucket(i,j);
      if(visited.has(key))continue;
      visited.add(key);
      const row=q.grid.get(key);if(row)for(const n of row)if(!n.loose)out.add(n);
    }
}
// Crushed volume exits as dust. Large surviving slabs, remaining supports and
// loss of bearings are resolved by the native Frame.step / Mechanics pipeline.
function remove(s,q,n,keep,type,contact) {
  if(n.loose)return 0;
  const old=n.data;
  const lost=old.cells-keep.reduce((t,r)=>t+count(r),0);
  if(lost<=0)return 0;
  // A body cut can leave a severed crown or post head above a hole.
  // Transfer disconnected stock before editing the fixed node. It stays
  // in the moving inventory, separate from the directly crushed cells.
  if(keep.length&&contact){
    const point=[0,1,2].map(i=>.5*S*(contact[i]+contact[i+3]));
    const seed=Math.imul(n.id+1,13591)^s.f;
    const before=s.fallen;
    if(n.kind==='tree'||n.kind==='mast'||n.kind==='post'){
      keep=s.upright(n,keep,point,seed);
    }else if(n.extended&&!n.frame&&(n.kind==='prop'||n.kind==='fixture')&&n.bounds[1]<.3*U){
      const stays=[];
      for(const g of islands(keep,1)){
        if(g.some(r=>r[1]<=n.bounds[1]+1))stays.push(...g);
        else{
          for(const r of g)s.fallen+=count(r);
          s.cast(g,point,3.2,seed+g.length);
        }
      }
      keep=stays;
    }
    if(s.fallen!==before)q.stats.severed++;
  }
  // Giant cuts supply exact removed spans to the campus renderer. Other
  // solver edits are compared at the boundary by the campus damage pass.
  if(contact&&q.fracture?.editStock)q.fracture.editStock(n,keep);
  else s.edit(n,keep);
  const kg=old.kg-n.data.kg;
  s.burnt+=lost;s.total+=lost;s.detachedKg+=kg;s.fallen+=lost;
  const t=q.stats;
  t[type+'Parts']++;
  t[type+'Cells']+=lost;
  if(n.frame)q.touched.add(n.frame.name);
  if(type!=='blast'&&framePart(n))t[type+'Structure']++;
  return lost;
}
function push(s,q,[x,y,z],r,power,dir=null,wave=null){
  const u=q.unit||1;
  let hits=0;
  // A pose checks every limb. Reject distant objects before taking a norm.
  // The native contiguous list has the same insertion order as the body map.
  const bodies=s.moves.all;
  for(let i=0;i<bodies.length;i++){
    const b=bodies[i];
    if(b.crawler || b.onRail)continue;
    const dx=b.x/u-x,dy=b.y/u-y,dz=b.z/u-z;
    if(dx*dx+dy*dy+dz*dz>(r+6)*(r+6))continue;
    const d=Math.hypot(dx,dy,dz);
    const m=Math.max(0,d-Math.min(6,b.radius/u));
    if(m>=r||wave&&(m<wave.previous-27||wave.kicked.has(b)))continue;
    const scale=wave?RANGE:r;
    const k=u*power*(1-m/scale)**1.35*Math.min(1,Math.sqrt((wave?14000:3400)/Math.max(1,b.kg/(u*u*u))));
    if(k<.18)continue;
    if(wave)wave.kicked.add(b);
    if(b.sleep){wake(b);s.moves.awake++;}
    const inv=1/Math.max(.1,d);
    const max=wave?94:42;
    b.vx=clamp(b.vx+(dir?dir[0]:dx*inv)*k,-max,max);
    b.vz=clamp(b.vz+(dir?dir[2]:dz*inv)*k,-max,max);
    b.vy=clamp(b.vy+(.31+Math.max(0,dy*inv)*.6)*k,-38,wave?56:32);
    hits++;
  }
  q.stats.pushed+=hits;
  if(wave)q.stats.blastPushed+=hits;
}
// Resolve a failed foundation and the load it carried in one solver step.
// Otherwise every upper seat turns into a separate body before the wave
// reaches it a tick later. Eject actual surviving structural fragments.
function crushedFrames(s,x,y,z,seed,footprint,u){
  const frames=new Map();
  for(const f of s.frames){
    let nearest=Infinity,base=Infinity;
    for(const p of f.levels[0]?.posts||[]){
      if(p.loose)continue;
      nearest=Math.min(nearest,Math.hypot(p.x/u-x,p.low/u-y,p.z/u-z));
      base=Math.min(base,Math.hypot(p.x/u-x,p.z/u-z));
    }
    const weak=seed01(f.nodes[0].id,seed^0x719a);
    if(base>footprint && nearest>=CRATER_RADIUS+1 && !(nearest<215&&weak<.20*(215-nearest)/150))continue;
    const pieces=f.nodes.filter(n=>!n.loose&&!n.pinned&&n.seat>0&&!n.vessel&&!n.shoes&&
      (n.kind==='slab'||n.kind==='wall'||n.kind==='post')&&n.count<=7&&n.data.kg>510&&n.data.kg<18000);
    pieces.sort((a,b)=>seed01(a.id,seed)-seed01(b.id,seed));
    frames.set(f,{nearest,keep:new Set(pieces.slice(0,nearest>95?2:1))});
  }
  return frames;
}
function blast(w,q,a){
  const s=w.solver,{x,y,z,seed}=a;
  // Hundreds of failures from a nuclear wave form a sustained volley.
  // Route secondary debris through the solver's native crowd control.
  // The condition inside Solver.step returns to normal as the heap settles.
  s.volleyEnd=Math.max(s.volleyEnd,s.f+300);
  q.prev=null;q.pose=null;q.march=null;q.stats.marching=false;
  q.touched.clear();
  const st=q.stats;st.transforms++;st.lastBlast=[x,y,z];st.wave=0;st.reach=st.structuralReach=0;
  st.sectorHits=Array(9).fill(0);
  const u=q.unit;
  const hit=s.emit(1,x*u,y*u,z*u,18*u,6);if(hit)hit.nuke=true;
  q.crowd.beginBlast(x,y,z);
  // Partition by physical radius up to and including the short last band.
  // The visible ring and the worker use the same propagation function.
  const bins=Array.from({length:1+Math.ceil((RANGE-FRONT_START)/BAND)},()=>[]);
  const plan=s.site.gridPlan;
  const coupling=clamp(1-Math.max(y-(s.site.grade?.(x,z)||0),0)/150,.16,1);
  const r=CRATER_RADIUS*Math.sqrt(coupling);
  // Terrain roughness extends the edge up to 3 percent. Ground fittings
  // that lose their support must not float over the new crater slope.
  const footprint=r*1.03+.5;
  const groups=crushedFrames(s,x,y,z,seed,footprint,u);
  st.crushedFrames+=groups.size;
  for(const n of s.nodes) {
    if(n.loose||!solid(n)||n.pinned&&n.kind!=='viaduct')continue;
    const p=n.data;
    const d=Math.hypot(p.x/u-x,p.y/u-y,p.z/u-z);
    if(d>RANGE)continue;
    const fraction=seed01(n.id,seed), glass=n.kind==='sash'||n.kind==='glass';
    const frame=!!n.frame||framePart(n);
    const group=groups.get(n.frame);
    const undermined=n.bounds[1]*S<.6*u&&Math.hypot(p.x/u-x,p.z/u-z)<=footprint;
    const close=!!group||d<55||undermined;
    const pressure=(1-d/RANGE)/(1+(d/240)**1.36);
    const fragile=glass||n.kind==='awning'||n.kind==='trim'||n.kind==='fixture';
    // A parked car starts as a cheap stationary model. As the pressure
    // front reaches its street, transfer its exact spans to a moving body.
    // Open streets close to the blast are swept clear, while distant
    // parking bays are increasingly sheltered by the surrounding blocks.
    const ejectCar=n.parked&&(d<98||fraction<.82*pressure);
    let take=close||ejectCar;
    if(!take && n.kind==='post')take=!n.frame&&d<72;
    else if(!take && fragile)take=fraction<.27+.86*pressure;
    else if(!take && n.kind==='wall'&&!n.inside)take=fraction<.066+.63*pressure;
    else if(!take && n.kind==='roof')take=fraction<.015+.21*pressure;
    else if(!take && n.kind==='tree')take=fraction<.68*pressure;
    else if(!take && n.kind==='vehicle')take=d<74;
    else if(!take && !frame)take=d<92&&fraction<.64*pressure;
    const arrival=group?.nearest??d;
    if(take)bins[Math.max(0,Math.ceil((arrival-FRONT_START)/BAND))].push({n,d,frame,
      eject:ejectCar||group?.keep.has(n),zone:plan.sector(p.x/u,p.z/u)});
  }
  // The expanding depression must never remove a building's footing before
  // its pressure band arrives. Both use one clock, including in slow motion.
  q.surge={x,y,z,seed,bins,i:0,start:w.tick,kicked:new WeakSet(),previous:0,
    craterAt:Math.hypot(footprint,y)+BAND+1,
    crater:{x,z,rx:r,depth:CRATER_DEPTH*coupling,level:Math.min(0,y-(s.site.grade?.(x,z)||0)),blast:true}};
  waveStep(w,q);
}
function waveStep(w,q){
  const h=q.surge;if(!h)return;
  const s=w.solver,st=q.stats;
  const age=(w.tick-h.start)/60;
  const radius=waveRadius(age);
  q.crowd.wave(radius);
  const panels=[];
  while(h.i<h.bins.length&&Math.min(RANGE,FRONT_START+BAND*h.i)<=radius+1e-6){
    waveBand(s,q,h,st,panels,radius);
    h.i++;
  }
  q.fx.facade(w.tick,panels);
  if(h.crater&&radius>=h.craterAt){
    const lost=excavate(s,q.roads,soilMark(h.crater,q.unit));
    st.groundCells+=lost;
    if(lost){
      q.fx.crater(w.tick,h.crater);
      h.soilAt=w.tick;
    }
    h.crater=null;
  }
  push(s,q,[h.x,h.y,h.z],radius,SHOCK_IMPULSE,null,h);
  h.previous=radius;
  st.wave=radius;
  q.fx.pressure={seed:h.seed,start:h.start,age,radius,soilAt:h.soilAt};
  if(h.i===h.bins.length)q.surge=null;
}
function waveBand(s,q,h,st,panels,radius){
  let countFx=0;
  for(const {n,d,frame,zone,eject} of h.bins[h.i]){
    if(n.loose)continue;
    const p=n.data,material=n.runs;
    const low=n.bounds[1]*S;
    if(eject){
      s.unpin(n);
      const debris=s.add([{runs:material,kind:'rubble',seat:0,bay:-1}]);
      if(debris){
        debris.wx=(seed01(n.id,h.seed)-.5)*4;
        debris.wz=(seed01(n.id,h.seed+1)-.5)*4;
        if(n.parked){
          st.carsThrown++;
          q.thrownCars.add(debris);
        }
        st.launched++;
      }
      st.blastParts++;
      if(n.frame)q.touched.add(n.frame.name);
    }else{
      if(!remove(s,q,n,[],'blast'))continue;
      selectPanel(panels,h,radius,n.kind,n.id,material,q.unit);
    }
    st.sectorHits[zone]++;
    if(n.kind==='post')st.postLosses++;
    if(n.kind==='wall')st.wallLosses++;
    if(low<.36*q.unit && d>CRATER_RADIUS && (n.kind==='post'||n.kind==='wall'||n.kind==='vehicle')){
      const r=clamp(3.15*(1-d/RANGE),.68,3);
      st.groundCells+=excavate(s,q.roads,{x:p.x,z:p.z,rx:r*q.unit,depth:r*.48*q.unit});
    }
    st.reach=Math.max(st.reach,d);
    if(frame) st.structuralReach=Math.max(st.structuralReach,d);
    if(countFx<5 && (n.kind==='wall'||n.kind==='post'||n.kind==='glass'||n.kind==='sash')){
      s.emit(d<70?21:3,p.x,p.y,p.z,d<70?4:2.4,p.mat);
      countFx++;
    }
  }
  st.structures=q.touched.size;
}
// Bounded subtraction from the actual occupied spans, not just their AABB.
// Box cuts inscribed in the contact spheres leave the unhit facade intact.
function soilMark(a,u){
  if(u===1)return a;
  return {...a,x:a.x*u,z:a.z*u,level:a.level*u,rx:a.rx*u,rz:a.rz==null?undefined:a.rz*u,depth:a.depth*u};
}
function cut(s,q,spheres,type,actor,move=null){
  const fracture=q.fracture;
  fracture?.begin(type,actor,move);
  if(q.unit!==1)spheres=spheres.map(({p,r})=>({p:p.map(x=>x*q.unit),r:r*q.unit}));
  const nodes=new Set(),visited=new Set();
  index(s,q);
  // Arms, legs and torso often share buckets. Preserve the first-visit
  // order and prepare each cutting box just once for the whole contact.
  for(const c of spheres)nearby(q,c.p[0],c.p[2],c.r,nodes,visited);
  const cutters=nodes.size?spheres.map(({p,r})=>{
    const u=p[0]*U,v=p[1]*U,w=p[2]*U;
    const x=Math.round(u),y=Math.round(v),z=Math.round(w),k=Math.round(r*U*.87);
    return {x,y,z,u,v,w,r,rr:(r*U)**2,box:[x-k,y-k,z-k,x+k,y+k,z+k]};
  }):[];
  const tests=[];
  let effects=0;
  for(const n of nodes){
    if(n.loose || n.pinned&&n.kind!=='viaduct'&&n.kind!=='patch')continue;
    tests.length=0;
    for(const t of cutters){
      if(Math.sqrt(distance2(n.bounds,t.u,t.v,t.w))*S<t.r)tests.push(t);
    }
    if(!tests.length)continue;
    const old=n.data,keep=[],scratch=[];
    const taken=fracture&&n.frame?[]:null;
    let changed=false,groundHit=null,contact=null;
    for(const a of n.runs){
      let pieces=null;
      for(const t of tests){
        if(distance2(a,t.x,t.y,t.z)>=t.rr)continue;
        if(!pieces)pieces=[a];
        const next=[];scratch.length=0;
        for(const b of pieces)subtract(b,t.box,next,scratch);
        if(scratch.length){
          changed=true;
          // A leg cutting through the base of a wall also compresses the
          // pavement there. An impact on the roof alone does not.
          if(taken)for(const r of scratch)taken.push(r);
          const sample=scratch[0];
          if(!contact)contact=sample;
          if(type==='body' && !groundHit && sample[1]*S<.45)
            groundHit=[(sample[0]+sample[3])*S*.5,(sample[2]+sample[5])*S*.5];
        }
        pieces=next;
        if(!pieces.length)break;
      }
      if(!pieces)keep.push(a);
      else for(const b of pieces)keep.push(b);
    }
    if(!changed)continue;
    const loss=remove(s,q,n,keep.length>20?merge(keep):keep,type,contact);
    if(loss>0&&taken)fracture.hit(n,taken);
    if(loss>0&&groundHit){
      const [x,z]=groundHit,key='drag:'+Math.floor(x/2)+','+Math.floor(z/2);
      if(!q.impactCells.has(key)){
        q.impactCells.set(key,s.f);
        q.stats.groundCells+=excavate(s,q.roads,{x,z,rx:1.65*q.unit,depth:.53*q.unit});
      }
    }
    if(loss>0&&effects<(actor.rank?1:4)){
      const x=(contact[0]+contact[3])*.5*S,y=(contact[1]+contact[4])*.5*S,z=(contact[2]+contact[5])*.5*S;
      const r=Math.min(3.5,.8+Math.cbrt(loss)/115);
      s.emit(3,x,y,z,r,old.mat);
      q.fx.burst(s.f,'structure',x,y,z,r,old.mat);
      effects++;
    }
  }
  fracture?.finish(spheres);
}
function footfall(w,q,a){
  const s=w.solver,st=q.stats, {x,y,z,dx:yaw,alt:heavy}=a;
  const power=heavy?1.45:1,si=Math.sin(yaw),co=Math.cos(yaw);
  if(a.rank){st.rankSteps++;st.rankHeavy+=+heavy;}
  else{st.steps++;st.heavy+=+heavy;st.lastFoot=[x,y,z];q.march?.foot(a);}
  const spheres=[-2.32,.5,3.04].map(d=>({p:[x+si*d,y+1.5,z+co*d],r:(d>0?3.65:3.24)*power}));
  if(heavy)spheres.push({p:[x,y+1.3,z],r:6.9});
  const before=st.stompStructure;
  cut(s,q,spheres,'stomp',a);
  if(a.rank)st.rankStomp+=st.stompStructure-before;
  q.crowd.foot(a);
  const imprint={x,z,yaw,side:a.dy<0?-1:1,rx:heavy?6.7:3.72,rz:heavy?8.3:5.78,
    level:Math.min(0,y),depth:heavy?3.7:(a.mat===1?1.85:1.24),foot:!heavy,heavy:!!heavy,rank:!!a.rank};
  const lost=excavate(s,q.roads,soilMark(imprint,q.unit));
  st.groundCells+=lost;
  if(a.rank)st.rankGround+=lost;
  else if(lost)q.fx.foot(w.tick,imprint);
  push(s,q,[x,y,z],heavy?17:9,heavy?23:9);
  if(!a.rank)s.emit(21,x*q.unit,(y+.6)*q.unit,z*q.unit,(heavy?6:3.4)*q.unit,4);
}
function pose(w,q,a){
  const g=decodePose(a),current=makeRig(g).contacts,old=q.prev;
  const st=q.stats;
  st.lastTilt=g.tilts?.map(t=>[t.pitch,t.bank])||null;
  q.prev=current;st.poses++;
  q.march?.pose(g);
  if(!old){q.pose=g;return;}
  const deltaYaw=g.yaw-q.pose.yaw;
  const turn=Math.abs(Math.atan2(Math.sin(deltaYaw),Math.cos(deltaYaw)))>.01;
  const move=sub([g.x,g.y,g.z],[q.pose.x,q.pose.y,q.pose.z]);
  const travel=length(move);
  q.pose=g;
  if(travel>24)return;
  let speed=0;
  const spheres=[];
  for(let i=0;i<current.length;i++){
    const b=current[i],o=old[i];
    const dist=Math.max(length(sub(b.a,o.a)),length(sub(b.b,o.b)));
    if(dist<.045)continue;
    speed=Math.max(speed,dist);
    const N=clamp(Math.ceil(dist/(b.r*.88)),1,10);
    const segments=Math.ceil(length(sub(b.b,b.a))/(1.08*b.r));
    for(let k=1;k<=N;k++){
      const A=middle(o.a,b.a,k/N),B=middle(o.b,b.b,k/N);
      for(let l=0;l<=segments;l++){
        const p=middle(A,B,l/segments);
        spheres.push({p,r:b.r*(g.run?1.22:1.025)});
      }
    }
  }
  if(!spheres.length)return;
  q.crowd.sweep(spheres,g);
  const before=st.bodyStructure;
  cut(w.solver,q,spheres,'body',g,move);
  const delta=st.bodyStructure-before;
  if(turn)st.turnHits+=delta;
  if(g.run)st.ramHits+=delta;
  const dir=travel>.1?move.map(v=>v/travel):null;
  // Loose geometry keeps its live physics. Send it away from the actual
  // segment that contacted it, once per pose rather than once per sphere.
  for(const c of current){
    const origin=middle(c.a,c.b);
    push(w.solver,q,origin,c.r+1.8,Math.min(9,.75+speed*1.6),dir);
  }
}
export function withColossus(game) {
  if(!MAPS[game.id])return game;
  const lastAction=ACT.RUMBLE;
  return {...game, floor:BEDROCK,lastAction,
    build(args){
      const site=game.build(args);
      // South Spire's stock lower floors run at 1.167 and 1.017 of
      // capacity even without an impact. Keep a modest margin in this
      // sandbox only; the actual damaged sections still drive failure.
      if(game.id===100){
        const tower=site.frames.find(f=>f.name==='South Spire');
        if(tower){
          for (const l of tower.levels.slice(0,2))for (const post of l.posts)post.strength*=1.24;
          tower.recompute();
        }
      }
      return expandDistrict(site,game.id);
    },
    start(w){game.start?.(w);start(w);},
    action(w,a){
      const q=w.state.colossus;
      if(a.tool<ACT.BIRTH||a.tool>lastAction){
        const target=q.prepareTool?.(a);
        const result=game.action(w,a);
        if(target)q.finishTool?.(a,target,w);
        return result;
      }
      if(!finite(a))return;
      if(a.tool===ACT.BIRTH)blast(w,q,a);
      if(a.tool===ACT.DOOR)q.entries?.action(a);
      if(a.tool===ACT.ALERT)q.crowd.warn(a.x,a.z);
      if(a.tool===ACT.STEP)footfall(w,q,a);
      if(a.tool===ACT.POSE)pose(w,q,a);
      if(a.tool===ACT.RUMBLE){
        if(a.alt&&q.pose)q.march??=new March(w,q,q.pose);
        else q.march=null;
        q.stats.marching=!!q.march;
      }
      if(a.tool===ACT.EXIT){q.pose=null;q.prev=null;q.march=null;q.stats.marching=false;}
    },
    active(w){return !!w.state.colossus.march||!!w.state.colossus.entries?.active||!!w.state.colossus.surge||!!w.state.colossus.crowd.people.length||!!game.active?.(w);},
    update(w){
      game.update?.(w);
      const q=w.state.colossus;
      waveStep(w,q);drainImpacts(w,q);
      q.march?.step(w,cut,footfall);
      q.fracture?.step();
      q.entries?.step();
      q.refreshCrowd?.();
      q.crowd.step(w);
    },
    status(w){
      const q=w.state.colossus;
      districtDamage(w.solver,q);
      return {...game.status?.(w),campus:q.campusState?.(),streetPeople:q.crowd.pack(),colossusFX:q.fx.snapshot(w.tick,q.unit),town:q.atlas.snapshot(),
        colossus:{...q.stats,crowd:q.crowd.summary(),sectorHits:q.stats.sectorHits.slice()}};
    }
  };
}
