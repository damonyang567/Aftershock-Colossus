// Rescue 41 has a steel clevis between its skids. The fitting belongs to
// the physical airframe. It can be cut away while the pilot is in flight.
import {pad} from './airframe.js';
import {world} from '../solid/motion.js';
import {distance2,U} from '../solid/runs.js';
import {length,limit} from '../solid/matter.js';
import {shoot} from './cableAnchors.js';

function lug(air){
 const sample=[(pad[0]-.527)*U,(pad[1]-1.276)*U,pad[2]*U];
 const run=air.runs.find(r=>r[6]===11&&distance2(r,...sample)<1e-10);
 if(!run)return null;
 const p=[sample[0]/U,run[1]/U,pad[2]];
 return {body:air,node:null,p,pos:world(air,...p),normal:[0,-1,0],mat:11,sample,run,runs:air.runs,wear:0};
}
export function cast(w,e){
 const r=w.state.rig,bird=w.state.bird,air=bird?.air;
 if(!air||bird.done||!Number.isSafeInteger(e.owner)||!e.owner||bird.pilot!==e.owner||
    w.solver.moves.byID[air.id]!==air||r.lines.length>=32)return;
 const a=lug(air);if(!a)return;
 // Recast from the moving hardpoint. A parapet between the aircraft
 // and the sight blocks the hook, even if the high camera sees over it.
 const [ox,oy,oz]=a.pos,x=e.x-ox,y=e.y-oy,z=e.z-oz;
 const d=length(x,y,z);
 if(!Number.isFinite(d)||d<2.5||d>151)return;
 const b=shoot(w.solver,{ox,oy,oz,dx:x/d,dy:y/d,dz:z/d,seed:e.seed},air);
 if(!b||b.body===air)return;
 const distance=length(b.pos[0]-ox,b.pos[1]-oy,b.pos[2]-oz);
 if(!(distance>2.5&&distance<=125)||b.pos[1]>oy+6)return;
 if(b.node?.pinned&&!b.node?.recovery)return;
 const name=b.body?.units[0]?.object||b.node?.tag||b.node?.frame?.name||b.node?.kind||'Wreckage';
 const slack=Math.min(.16,.01*distance);
 return {id:r.next++,a,b,owner:e.owner,name,hook:true,seed:e.seed|0,rest:distance+slack,slack,
  reel:distance>8.6?1:0,speed:0,force:0,tension:0,over:0,deck:Math.min(8.6,distance),age:0};
}
// The brake slips above its drive torque. A hanging car has to spin
// up, lift off its wheels and swing back through the vertical.
export function drum(c,dt){
 const remaining=c.rest-c.deck;
 const traction=limit(1-c.force/84000,.035,1);
 const motor=Math.min(13.4,Math.sqrt(Math.max(0,remaining)*16.7))*traction;
 c.speed+=limit(motor-c.speed,-dt*13.3,dt*6.64);
 c.rest=Math.max(c.deck,c.rest-c.speed*dt);
 if(c.rest<=c.deck+.009){c.rest=c.deck;c.reel=0;c.speed=0;}
}
export function cargo(w,c){
 const b=c.b.body,px=c.b.pos;
 const mass=b?.kg??c.b.node?.data?.kg??0;
 const obj=b?.units?.[0]?.object||c.name;
 return {id:c.id,body:b?.id||0,owner:c.owner,name:typeof obj==='string'?obj:'Load',
  mass:Math.round(mass),x:b?.x??px[0],y:b?.y??px[1],z:b?.z??px[2],
  vx:b?.vx||0,vy:b?.vy||0,vz:b?.vz||0,force:c.force,rest:c.rest,
  speed:b?length(b.vx,b.vy,b.vz):0,free:!!b,hauling:c.reel===1};
}
export function releaseLoad(w,c){
 const b=c.b.body;
 if(!b||b.onRail||b.fieldOwner!=null||b.kg<18||w.solver.moves.byID[b.id]!==b)return;
 const state=w.state;
 // A free release inherits the body's current velocity and spin.
 // The ordinary contact solver accounts for any damage and fracture.
 for(let i=state.shells.length-1;i>=0;i--)if(state.shells[i].body===b)state.shells.splice(i,1);
 state.shells.push({hoist:true,at:[b.x,b.y,b.z],body:b,owner:c.owner,seed:c.seed,launched:w.solver.f,
  name:c.name,mass:b.kg,tag:c.id});
}
export function fall(w){
 const shots=w.state.shells;
 for(let i=shots.length-1;i>=0;i--){
  const q=shots[i];if(!q.hoist)continue;
  const b=q.body;
  return {id:q.tag,body:b.id,owner:q.owner,ticks:w.solver.f-q.launched,
   x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,kg:Math.round(q.mass),speed:length(b.vx,b.vy,b.vz)};
 }
 return null;
}
