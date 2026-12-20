import {crumple} from '../solid/failure.js';
import {carve} from '../solid/lattice.js';
import {mass} from '../solid/runs.js';
import {separate,reconnect} from '../solid/joints.js';
import {limit,transparent} from '../solid/matter.js';
import {cubeRoot} from '../solid/scalar.js';
import {credit} from './rounds.js';

// The contact solution already stopped the load. Spend a fraction of
// the normal work on a local break, never a second blast impulse.
function scab(s,h,work,seed){
 const n=h.owner;
 if(!n||n.loose||n.pinned||!n.frame||work<5200)return;
 const weak=n.kind==='sash'||n.kind==='glass'||n.kind==='wall'||n.kind==='awning'||n.kind==='trim';
 const hard=n.kind==='slab';
 if(!weak&&!hard)return;
 const cut=work-(weak?4350:17300);
 if(!(cut>0))return;
 const r=limit(cubeRoot(cut/(weak?122000:295000)),.106,weak?1.27:.96);
 const at=[h.x,h.y,h.z];
 // Small blows spall the face. A high-energy strike can break through
 // to the room underneath the slab or take a full bite out of a wall.
 const setback=hard?Math.max(0,r-Math.min(.47,.036+cut*.0000037)):0;
 const p=setback?[h.x+h.nx*setback,h.y+h.ny*setback,h.z+h.nz*setback]:at;
 const hit=carve(n.runs,p,r,seed,1,2);
 if(!hit.cells)return;
 // Only the mass and dominant material are needed here. The debris
 // solver computes inertia once the pieces have been separated.
 let kg=0,big=0,mat=0;
 for(let i=0;i<hit.cut.length;i++){
  const run=hit.cut[i],m=mass(run);kg+=m;
  if(m>big){big=m;mat=run[6];}
 }
 const near=new Set();
 s.field.gather(h.x,h.y,h.z,r+.1,near);
 const keep=hard?hit.keep:separate(s,n,hit.keep,near,at,seed);
 s.edit(n,keep);s.total+=hit.cells;s.cutKg+=kg;
 s.chips.wake(h.x,h.y,h.z,r+.24,1);
 s.debris(hit.cut,at,Math.min(5.8,Math.sqrt(cut*.031/Math.max(2,kg))),r,seed);
 // The pane cue throws six times as many flecks per unit of power.
 // Trade the masonry cue for it within the same particle budget.
 if(transparent(mat)){s.shatters++;s.emit(14,h.x,h.y,h.z,(.74+r)/6,mat);}
 else s.emit(3,h.x,h.y,h.z,.74+r,mat);
 reconnect(s,near);
}
function contactWork(h,kg){
 if(!(kg>0&&h.speed>0&&h.pressure>0&&Number.isFinite(kg+h.speed+h.pressure+h.x+h.y+h.z)))return 0;
 if(!h.overload&&!Number.isFinite(h.nx+h.ny+h.nz))return 0;
 const work=.5*h.speed*Math.min(h.pressure,kg*h.speed);
 return Number.isFinite(work)?work:0;
}
function strike(s,b,h,work,seed,owner){
 // A floor overload reports a vertical reaction without lateral
 // components. Never let a missing normal reach a cut or spark.
 if(h.overload&&!Number.isFinite(h.nx+h.ny+h.nz))h={...h,nx:0,ny:1,nz:0};
 const before=s.total;
 const vehicle=b.vehicle&&b.street&&!b.chopper;
 const folded=vehicle&&s.moves.byID[b.id]===b&&b.fieldOwner==null&&crumple(s,b,h,work*.67);
 scab(s,h,vehicle?work*.33:work*.78,seed);
 // Like a thrown load, the impact occurs after the pilot's input tick.
 credit(s,owner,before);
 if(work>4300)s.emit(38,h.x,h.y,h.z,limit(Math.sqrt(work/53000),.37,2.36),b.mat,h.nx,h.ny,h.nz);
 return folded||b;
}
// A pilot can fly with the winch closed and swing the load through a
// shopfront. Damage follows the actual contact, including a lost hook
// if the sheet it was holding is torn away. Only a release earns a fee.
export function swing(s,c){
 const b=c.b.body,h=b?.hit;
 if(!h||h.speed<4.8||!h.owner?.frame||s.f<(c.nextImpact||0)||c.age<5||b.fieldOwner!=null||s.moves.byID[b.id]!==b)return;
 const work=contactWork(h,b.kg);
 if(work<7800)return;
 c.nextImpact=s.f+10;
 strike(s,b,h,work,c.seed^s.f,c.owner);
}
const empty=Object.freeze({stops:Object.freeze([]),total:0,top:0});
export function freightStatus(w){
 const a=w.state,q=a.arrived,v=a.freight||empty;
 const b=q?.body,s=w.solver;
 if(!b||s.f>=q.end||s.moves.byID[b.id]!==b||b.fieldOwner!=null||!Number.isFinite(b.x+b.y+b.z)){
  if(q)a.arrived=null;
  return v;
 }
 // World.snapshot releases poseBlock before requesting a saved
 // picture. Only streamed pictures are packed synchronously and can
 // borrow the same camera target until the next worker message.
 if(s.poseBlock&&q.stream){
  const at=q.stream.wreck.at;
  at[0]=b.x;at[1]=b.y;at[2]=b.z;
  return q.stream;
 }
 const view={stops:v.stops,total:v.total,top:v.top,wreck:{id:q.id,body:b.id,at:[b.x,b.y,b.z]}};
 if(s.poseBlock)q.stream=view;
 return view;
}
export function deliver(w,g,h,name,d){
 const s=w.solver,a=w.state,b=g.body;
 const work=contactWork(h,g.mass);
 if(!work||!Number.isFinite(d)||d<0||b.fieldOwner!=null)return null;
 const remains=strike(s,b,h,work,g.seed,g.owner);
 a.arrived={id:g.tag,body:remains,end:s.f+90};
 // The flight sheet belongs to the room. The same address cannot pay
 // twice, even for another pilot or a recast of the same car.
 const entry=a.freight||empty;
 const progress=entry.stops.length;
 const route=h.owner?.frame?.name;
 const award=route&&g.mass>=85&&d>4.5&&work>4300&&progress<3&&!entry.stops.includes(route);
 let pay=0,stops=entry.stops;
 if(award){
  stops=Object.freeze([...stops,route]);
  pay=100*Math.round(150+Math.min(2000,Math.sqrt(work)*.9)+Math.min(550,d*6)+(progress===2?1000:0));
 }
 // Old snapshots keep their route. Idle reports can share it without
 // copying the stop list on every frame for the rest of the round.
 const total=entry.total+pay;
 a.freight=Object.freeze({stops,total,top:Math.max(entry.top,work)});
 return {name:g.name,kg:g.mass,d,speed:h.speed,site:name,at:[h.x,h.y,h.z],i:++a.hits,
  owner:g.owner,seed:g.seed,airmail:true,delivery:g.tag,work,pay,stops:stops.length,total};
}
