// The detonator stays with its owner. The other end stays on the exact
// grain of glass, paint or concrete where it landed, even after a split.
import {fitting,follow,surface} from './cableAnchors.js';
import {length,limit} from '../solid/matter.js';
import {environment} from '../solid/conditions.js';
import {local,world} from '../solid/motion.js';
import {rayBox,S} from '../solid/runs.js';
import {trace} from '../solid/tools.js';
const foot=.039;
function velocity(a){
 const b=a.body;if(!b)return [0,0,0];
 const x=a.pos[0]-b.x,y=a.pos[1]-b.y,z=a.pos[2]-b.z;
 return [b.vx+b.wy*z-b.wz*y,b.vy+b.wz*x-b.wx*z,b.vz+b.wx*y-b.wy*x];
}
function mount(q,a){
 const n=surface(a),p=a.pos;
 q.a=a;q.n=n;q.v=velocity(a);
 q.p=[p[0]+n[0]*foot,p[1]+n[1]*foot,p[2]+n[2]*foot];
}
// Seat a breach pack against the exposed skin facing the operator.
// A hollow frame may not cover its mass centre. In that case trace
// again towards the middle of its largest remaining piece of stock.
function skin(g){
 const b=g.body,e=g.grip,o=local(b,e.ox,e.oy,e.oz);
 let x=b.cx,y=b.cy,z=b.cz;
 for(let pass=0;pass<2;pass++){
  let best=null,max=0,plate;
  const dx=x-o[0],dy=y-o[1],dz=z-o[2];
  for(const r of b.runs){
   const h=rayBox(r,...o,1/(dx||1e-11),1/(dy||1e-11),1/(dz||1e-11),best?best.d:1.001);
   if(h&&h.d>0)best=h;
   const v=(r[3]-r[0])*(r[4]-r[1])*(r[5]-r[2]);
   if(v>max){plate=r;max=v;}
  }
  if(best){
   best.body=b;
   const a=fitting(best,world(b,o[0]+best.d*dx,o[1]+best.d*dy,o[2]+best.d*dz));
   if(a)return a;
  }
  if(!plate)return null;
  x=S*(plate[0]+plate[3])*.5;y=S*(plate[1]+plate[4])*.5;z=S*(plate[2]+plate[5])*.5;
 }
 return null;
}
function picture(q){
 const a=q.a,b=a?.body,p=q.p,n=q.n;
 const c={x:p[0],y:p[1],z:p[2],nx:n[0],ny:n[1],nz:n[2],owner:q.owner,seed:q.seed,
  fuse:q.live?3:q.launch?2:q.grip?1:q.due?4:0};
 if(b){
  c.id=b.id;c.lx=a.p[0];c.ly=a.p[1];c.lz=a.p[2];
  c.i=a.normal[0];c.j=a.normal[1];c.k=a.normal[2];
 }
 return c;
}
function show(w){w.solver.charges=w.state.packs.map(picture);}
function cue(s,q,m){
 const sound=s.emit(47,...q.p,1,m,...q.n);
 if(sound){sound.owner=q.owner;sound.seed=q.seed;}
}
function arm(s,q,t){
 q.due=t;
 if(t<=s.f+1){
  const [x,y,z]=q.p;
  s.bombs.push({x,y,z,at:t,owner:q.owner,r:q.r,type:0,seed:q.seed,ignite:true});
  q.spent=true;
 }
}
export function unclip(w,g){
 const q=g.pack;if(!q||!q.grip)return;
 g.pack=null;q.grip=false;
 const list=w.state.packs,j=list.indexOf(q);
 if(j>=0)list.splice(j,1);
 cue(w.solver,q,0);show(w);
}
export function wire(w,e){
 const a=w.state,s=w.solver,list=a.packs,owner=e.owner;
 if(!owner)return;
 if(e.alt){
  let t=s.f+1;
  for(const q of list){
   if(q.owner!==owner||q.grip||q.spent)continue;
   if(e.tool===44&&!q.launch||e.tool===4&&q.launch)continue;
   if(q.due&&(!q.launch||q.due<=t))continue;
   arm(s,q,t);t+=5;
  }
  a.packs=list.filter(q=>!q.spent);a.loosePack=a.packs.some(moving);
  show(w);return;
 }
 let anchor,g=null;
 if(e.tool===44){
  g=a.hands.get(owner);
  if(!g||s.moves.byID[g.body.id]!==g.body)return;
  if(g.pack){unclip(w,g);return;}
 }
 if(list.length>=18)return;
 if(g)anchor=skin(g);
 else{
  const {ox,oy,oz,dx,dy,dz}=e,d=length(dx,dy,dz);
  if(!Number.isFinite(ox+oy+oz)||Math.max(Math.abs(ox),Math.abs(oy),Math.abs(oz))>410||!(d>=.97&&d<=1.03))return;
  const h=trace(s,ox,oy,oz,dx/d,dy/d,dz/d,284);
  if(!h||h.d<.008)return;
  const p=[ox+dx*h.d/d,oy+dy*h.d/d,oz+dz*h.d/d];
  if(h.owner||h.body)anchor=fitting(h,p);
  else anchor={pos:p,normal:[h.nx,h.ny,h.nz],grit:true};
 }
 if(!anchor)return;
 const q={owner,seed:e.seed,r:2.5,grip:!!g,launch:0,due:0};
 mount(q,anchor);
 if(g)g.pack=q;
 list.push(q);show(w);cue(s,q,g?2:1);
}
export function slingFire(g,s){
 const q=g.pack;q.grip=false;q.launch=s.f;if(q.a)q.v=velocity(q.a);
 q.r=limit(2.66+.36*g.charge+.41*Math.cbrt(g.body.kg*g.speed*g.speed/4e6),2.66,3.84);
 cue(s,q,3);
}
// A setback fuse starts on a real impact. Its short delay lets a heavy
// load punch the shell of a building before the second blast. If the
// mount is torn away, the pack keeps its last point velocity.
export function slingHit(g,s,h){
 const q=g.pack;if(q.spent||q.due)return;
 q.live=true;q.due=s.f+Math.round(limit(4+h.speed*.137,5,12));
 cue(s,q,4);
}
function moving(q){return !!(q.due||q.launch||!q.a);}
function drift(s,q){
 const p=q.p,v=q.v;
 v[1]-=environment.book.gravity/60;
 const speed=length(...v),d=speed/60;if(speed<1e-7)return;
 const x=v[0]/speed,y=v[1]/speed,z=v[2]/speed;
 const h=trace(s,...p,x,y,z,d+foot);
 if(h&&h.d>1e-6){
  const u=[p[0]+x*h.d,p[1]+y*h.d,p[2]+z*h.d];
  const a=h.owner||h.body?fitting(h,u):{grit:true,pos:u,normal:[h.nx,h.ny,h.nz]};
  if(a){mount(q,a);return;}
 }
 p[0]+=x*d;p[1]+=y*d;p[2]+=z*d;
 if(p[1]<-32||Math.max(Math.abs(p[0]),Math.abs(p[2]))>407)q.spent=true;
}
export function parcelStep(w){
 const a=w.state,s=w.solver,list=a.packs;
 let out=0,flying=false,dirty=false;
 for(const q of list){
  if(q.spent){dirty=true;continue;}
  const h=q.a;
  if(h?.grit){
   const hit=trace(s,...q.p,0,-1,0,.084);
   if(!hit)q.a=null;
  }else if(h){
   if(!h.body&&!h.node.loose&&h.runs===h.node.runs&&h.stamp===h.node.stamp){
    // Leave a quiet facade alone until it changes or its timer fires.
   }else if(follow(s,h)){mount(q,h);dirty=true;}
   else q.a=null;
  }
  if(q.grip&&q.a?.body!==a.hands.get(q.owner)?.body){
   const g=a.hands.get(q.owner);
   if(g&&g.pack===q)g.pack=null;
   q.grip=false;dirty=true;
  }
  if(!q.a){drift(s,q);dirty=true;}
  if(q.launch&&!q.due&&(!q.a?.body&&q.a||s.f-q.launch>=218)){
   q.live=true;q.due=s.f+6;dirty=true;cue(s,q,4);
  }
  if(q.due&&q.due<=s.f+1)arm(s,q,s.f+1);
  if(q.spent){dirty=true;continue;}
  list[out++]=q;
  if(moving(q))flying=true;
 }
 list.length=out;a.loosePack=flying;
 if(dirty)show(w);
}
