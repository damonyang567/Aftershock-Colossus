// Headless game interface. No Spawn globals, renderer, input bindings,
// camera, city assets or game rules are required to build and run a world.
import {Builder} from './frame.js';
import {Solver} from './solver.js';
import {frame} from './packet.js';
import {V,U,dims,count} from './runs.js';
import {trace} from './tools.js';
import {impulse,wake} from './motion.js';
import {point,modelBounds,model,Model,precision} from './shapes.js';
import {survey} from './scan.js';
import {sculpt} from './mill.js';
import {sequence} from './matter.js';
import {conditions,environment,using,materials} from './conditions.js';
export {model,Model,precision,sequence};
export {materials};
function unit(direction){
 const [x,y,z]=point(direction),length=Math.sqrt(x*x+y*y+z*z);
 if(!length||!Number.isFinite(length))throw new RangeError('Invalid direction');
 return [x/length,y/length,z/length];
}
function stock(site,name,shape,opts,solver=null){
 if(typeof name!=='string'||!name||site.objects.has(name))throw new Error('Unique object name required');
 if(!(shape instanceof Model)||!shape.runs.length)throw new Error('Object requires solid geometry');
 const {mode='fixed',velocity=[0,0,0],spin=[0,0,0]}=opts;
 if(mode!=='fixed'&&mode!=='joined'&&mode!=='free')throw new Error('Unknown physical mode');
 if(opts.surface!=null&&!(Number.isFinite(opts.surface)&&opts.surface>=precision))throw new RangeError('Invalid surface pitch');
 point(velocity);point(spin);
 const parts=shape.runs.map(a=>a.slice());
 const args={tag:name,pinned:mode==='fixed'};
 const n=solver?solver.admit('patch',parts,null,0,args):site.add('patch',parts,null,0,args);
 n.stock=true;n.original=n.bounds.slice();n.surface=opts.surface||0;n.blend=!!opts.blend;site.objects.set(name,n);
 if(mode==='joined')site.joined=true;
 if(!solver&&mode==='free')site.starts.push([n,point(velocity).slice(),point(spin).slice()]);
 return n;
}
export class Level{
 constructor({area}={}){
  const s=this.site=new Builder();
  s.objects=new Map();s.starts=[];s.far=[];
  if(area){
   const [lo,hi]=area;
   modelBounds(lo,hi);s.playArea=[...lo,...hi];
  }
 }
 add(name,shape,opts={}){
  stock(this.site,name,shape,opts);return this;
 }
}
function release(s,n,v,w){
 s.unpin(n);
 const b=s.add([{kind:n.kind,runs:n.runs,seat:0,bay:-1,object:n.tag,surface:n.surface,blend:n.blend}]);
 if(!b)return null;
 b.vx=v[0];b.vy=v[1];b.vz=v[2];b.wx=w[0];b.wy=w[1];b.wz=w[2];
 return b;
}
function overlap(a,b){
 return a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
}
function bodyBox(b){
 const r=b.r,q=[b.x,b.y,b.z],box=[];
 for(let j=0;j<3;j++){
  const c=q[j]+r[j]*b.ox+r[j+3]*b.oy+r[j+6]*b.oz;
  const h=Math.abs(r[j])*b.hx+Math.abs(r[j+3])*b.hy+Math.abs(r[j+6])*b.hz;
  box[j]=(c-h)*U+1e-8;box[j+3]=(c+h)*U-1e-8;
 }
 return box;
}
function shapeOf(n){
 return {name:n.tag,kg:n.data.kg,volume:n.data.cells*V,center:[n.data.x,n.data.y,n.data.z]};
}
export class World{
 constructor(game={},cuts=null){
  this.rules=conditions(game);this.materials=this.rules.materials;
  using(this.rules,()=>this.begin(game,cuts));
 }
 begin(game,cuts){
  const s=new Level(game);
  this.game=game;
  const site=game.build?game.build(s)||s:s;
  const page=site instanceof Level?site.site.ready():site;
  if(!page?.complete)throw new TypeError('build must fill a Level or return a ready site');
  if(!page.objects)page.objects=new Map();
  this.solver=new Solver(page,cuts);
  this.solver.crewFlights=!!game.crewFlights;
  this.state={};
  this.grit=-1;this.first=true;
  for(const [n,v,w] of page.starts||[])release(this.solver,n,v,w);
  if(game.start)game.start(this);
 }
 get tick(){return this.solver.f;}
 get time(){return this.tick/60;}
 get events(){return this.solver.effects;}
 get busy(){
  if(this.solver.busy())return true;
  return this.game.active?!!using(this.rules,()=>this.game.active(this)):!!this.game.update;
 }
 weigh(shape){return using(this.rules,()=>shape.measure());}
 stats(){return this.solver.stats();}
 // Inventory is world-local. Returning value objects leaves the balance
 // under the control of the engine, even when the game mutates its copy.
 inventory(){
  const list={},v=this.solver.inventory;
  for(let id=1;id<v.length;id++)if(v[id]){
   const volume=v[id]*V;list[id]={volume,kg:volume*this.materials[id].density};
  }
  return list;
 }
 // Place the entire part or none of it. The check includes all fixed
 // material and the enclosing box of each moving object. A builder can
 // use this as a collision test without consuming material on failure.
 place(name,shape,opts={}){
  if(this.rules!==environment.book)return using(this.rules,()=>this.place(name,shape,opts));
  const s=this.solver;
  if(!(shape instanceof Model)||!shape.runs.length)throw new TypeError('Object requires solid geometry');
  const box=dims(shape.runs),area=s.site.playArea;
  if(area)for(let i=0;i<3;i++)if(box[i]<area[i]*U||box[i+3]>area[i+3]*U)return null;
  for(const n of s.nodes)if(!n.loose&&overlap(box,n.bounds)){
   for(const a of shape.runs)if(overlap(a,n.bounds))for(const b of n.runs)if(overlap(a,b))return null;
  }
  for(const b of s.moves.bodies.values()){
   const bounds=bodyBox(b);
   if(overlap(box,bounds)&&shape.runs.some(a=>overlap(a,bounds)))return null;
  }
  const cost={};
  if(opts.fromInventory){
   for(const a of shape.runs)cost[a[6]]=(cost[a[6]]||0)+count(a);
   for(const id in cost)if(s.inventory[id]<cost[id])return null;
  }
  const n=stock(s.site,name,shape,opts,s);
  if(opts.fromInventory){
   for(const id in cost)s.inventory[id]-=cost[id];
   s.collected-=n.data.cells;
  }else s.built+=n.data.cells;
  if(opts.mode==='free')release(s,n,opts.velocity||[0,0,0],opts.spin||[0,0,0]);
  return shapeOf(n);
 }
 // Fixed stock stops being addressable by name when fully removed or
 // released. Body handles expire on removal and never alias a reused id.
 measure(name){
  const n=this.solver.site.objects?.get(name);
  return n&&!n.loose?shapeOf(n):null;
 }
 // A copy of the live pose, suitable for a follow camera, a goal
 // check or a score. A released part retains its source name.
 bodies(name){
  const bodies=[];
  for(const b of this.solver.moves.bodies.values()){
   if(name!=null&&!b.units.some(e=>e.object===name))continue;
   bodies.push({id:b.id,name:b.units[0]?.object||null,kg:b.kg,volume:b.cells*V,material:b.mat,
    center:[b.x,b.y,b.z],rotation:[b.qx,b.qy,b.qz,b.qw],velocity:[b.vx,b.vy,b.vz],spin:[b.wx,b.wy,b.wz],asleep:b.sleep});
  }
  return bodies;
 }
 survey(name,pitch,axis=1){
  return survey(this.solver.site.objects?.get(name),pitch,axis);
 }
 ray(origin,direction,far=500){
  const p=point(origin),v=unit(direction);
  if(!(far>0&&Number.isFinite(far)))throw new RangeError('Invalid range');
  const hit=trace(this.solver,...p,...v,far);
  if(!hit)return null;
  return {at:p.map((a,i)=>a+v[i]*hit.d),normal:[hit.nx,hit.ny,hit.nz],distance:hit.d,
   material:hit.m,name:hit.owner?.tag||hit.body?.units[0]?.object||null,body:hit.body||null};
 }
 push(hit,force){
  const b=hit?.body,s=this.solver;
  if(!b||s.moves.byID[b.id]!==b)return false;
  const [x,y,z]=point(hit.at);point(force);
  if(b.sleep){wake(b);s.moves.awake++;}
  impulse(b,x-b.x,y-b.y,z-b.z,...force);return true;
 }
 sculpt(at,radius,opts){return using(this.rules,()=>sculpt(this.solver,at,radius,opts));}
 impact(at,radius,seed=1){
  if(!(radius>=precision&&radius<409))throw new RangeError('Invalid impact radius');
  using(this.rules,()=>this.solver.blast(...point(at),radius,0,seed));
 }
 drill(origin,direction,depth,radius,seed=1){
  const dir=unit(direction);
  if(!(depth>0&&depth<1500&&radius>=precision&&radius<409))throw new RangeError('Invalid tool dimensions');
  using(this.rules,()=>this.solver.blast(...point(origin),radius,1,seed,{origin,dir,depth}));
 }
 effect(kind,at,power,mat=5,direction=[0,0,0]){
  return this.solver.emit(kind,...point(at),power,mat,...point(direction));
 }
 act(action){
  if(this.rules!==environment.book)return using(this.rules,()=>this.act(action));
  if(this.game.action)return this.game.action(this,action);
  this.solver.act(action);
 }
 step(encode=true){
  if(this.rules!==environment.book)return using(this.rules,()=>this.step(encode));
  this.solver.step(encode);
  if(this.game.update)this.game.update(this);
 }
 snapshot(full=this.first,refresh=false,muted=false,stream=false){
  if(this.rules!==environment.book)return using(this.rules,()=>this.snapshot(full,refresh,muted,stream));
  const s=this.solver;
  const data=frame(s,full,this.grit,refresh,muted);
  this.first=false;this.grit=s.chips.version;
  if(muted)return data;
  // The worker packs and releases this view synchronously. A saved
  // snapshot must not keep the live drainage graph or borrow the block
  // the solver writes again on its next step.
  if(!stream){
   data.block=data.transforms.buffer;s.poseBlock=null;
   const surface=data.surface;
   const rows=new Float32Array(surface.tiles.size*8),tile=new Float32Array(8);
   let n=0;
   surface.shown(c=>{surface.tile(c,tile);rows.set(tile,n);n+=8;});
   data.pools=n===rows.length?rows:rows.slice(0,n);
   data.surface=null;
  }
  if(full){
   if(this.rules.colors||this.game.palette)data.palette={...this.rules.colors,...this.game.palette};
   if(this.rules.roughness)data.roughness=this.rules.roughness;
  }
  if(this.game.status)data.status=this.game.status(this);
  return data;
 }
}
export const createWorld=game=>new World(game);
