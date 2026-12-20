// A shared firing circuit. Each charge is set on one existing column.
// Moving a support or cutting across it during the countdown is allowed.
// The display counts only real floors which have lost their load path.
import {armColumns} from '../solid/tools.js';
import {S} from '../solid/runs.js';
const delay=190,inspection=60*16;
export function wireBlock(w,a){
 if(!a.owner||w.state.block)return;
 const s=w.solver,buildings=[],targets=new Map();
 let charges=0;
 // The site order also defines the firing order of coincident charges.
 for(const f of s.frames){
  const l=f.levels[0];
  if(!l?.support||!(l.mass>0))continue;
  const placed=armColumns(s,f,l.cx+1.25,l.cz+1.25,83017,delay,false);
  if(!placed)continue;
  const {roof,mass}=watchRoof(f,buildings.length,targets);
  charges+=placed;buildings.push({f,roof,mass});
 }
 if(!charges)return;
 w.state.block={dive:!!a.alt,fire:s.f+delay,owner:a.owner,seed:a.seed,charges,buildings,targets,kg:s.detachedKg};
}
export function blockHot(w){
 const r=w.state.block;
 return !!r&&w.tick-r.fire<inspection;
}
export function blockReport(w){
 const r=w.state.block,tick=w.tick-r.fire;
 const heights=standingRoofs(w,r,tick);
 let down=0,bits=0;
 for(let i=0;i<r.buildings.length;i++){
  const {f,mass}=r.buildings[i];
  if(mass?heights[i]<mass*.47:!f.levels[0].support){bits|=1<<i;down++;}
 }
 // Anchor the warning on a surviving slab. A player can cut it
 // free while the district is still counting down.
 let markers=null;
 if(tick<0){
  markers=[];
  for(const h of r.buildings){
   const n=h.roof.find(p=>!p.loose&&p.data.cells);
   if(n)markers.push(n.data.x,n.data.bounds[4]*S,n.data.z);
  }
 }
 return {tick,markers,dive:r.dive,owner:r.owner,seed:r.seed,charges:r.charges,count:r.buildings.length,down,bits,
  tonnes:Math.max(0,Math.floor((w.solver.detachedKg-r.kg)/1000))};
}

export function watchRoof(f,slot,targets){
 const slabs=f.nodes.filter(n=>n.kind==='slab'&&n.seat>0&&!n.loose&&n.data.cells);
 const top=slabs.reduce((e,n)=>Math.max(e,n.seat),0);
 const roof=slabs.filter(n=>n.seat===top);
 let mass=0;
 for(const n of roof){
  targets.set(n.id,{slot,node:n,stamp:n.stamp,mass:n.data.kg,x:n.data.x,y:n.data.y,z:n.data.z});
  mass+=n.data.kg;
 }
 return {roof,mass};
}
export function standingRoofs(w,r,tick,measure=null){
 // A disconnected roof can stand nearly upright for several seconds.
 // Track the centres of its individual slabs through their live carriers.
 // Only credit it after most of it has fallen or fractured away.
 const heights=new Float64Array(r.buildings.length);
 for(const a of r.targets.values())if(!a.node.loose&&a.node.data.cells){
  heights[a.slot]+=a.mass;
  if(measure)measure(a,a.y);
 }
 if(tick>=0)for(const b of w.solver.moves.bodies.values())for(const u of b.units){
  if(u.kind!=='slab')continue;
  // Reading a marker used to keep a temporary array alive. A standby
  // solver never drew the marker, so the same intact roof could get
  // counted as rubble when its temporary array was compacted.
  const a=r.targets.get(u.slabID);
  if(!a||a.node.stamp!==a.stamp)continue;
  const y=b.y+(a.x-b.cx)*b.r[1]+(a.y-b.cy)*b.r[4]+(a.z-b.cz)*b.r[7];
  if(y>a.y*.56)heights[a.slot]+=a.mass;
  if(measure)measure(a,y,b);
 }
 return heights;
}
