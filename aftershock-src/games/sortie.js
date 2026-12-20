// Low Pass. A local spotter sends one line across the actual district.
// A later rocket can enter an opening made by an earlier one, hit
// something falling through it, or miss the district altogether.
import {passLine,rounds,target,rack,onWing,hull,rocketPoint,salvoTime,exitTick} from './airlane.js';
import {standingRoofs,watchRoof} from './block.js';
import {trace} from '../solid/tools.js';
import {norm} from '../solid/scalar.js';
import {forecastBlast,retireForecast} from '../solid/forecast.js';
const bore=3.025;
export function sendPass(w,e){
 if(e.alt){order(w,e);return;}
 const route=passLine(e);if(!route)return;
 const list=w.state.sorties??=new Map();
 if(list.size>=4||list.has(e.owner))return;
 list.set(e.owner,{route,id:e.seed>>>0,owner:e.owner,start:w.tick,age:0,flight:[],
  finish:exitTick,site:"",deck:0,mounts:[],fired:0,count:0,requested:false,tonnes:0,drop:0,
  hits:0,failed:0,loss:0,released:0,glass:0,load:0,last:null});
}
function launch(q,i){
 const plane=hull(q.route,salvoTime(i)),from=onWing(plane,...rack(i)),to=target(q.route,i);
 const seed=(q.id+Math.imul(193153,i+1))>>>0,p=from;
 return {i,id:seed,from,to,dx:plane.dx,dy:plane.dy,dz:plane.dz,sx:plane.dx,sy:plane.dy,sz:plane.dz,
  x:p[0],y:p[1],z:p[2],age:0,gas:0,end:0,bank:plane.bank,heat:0};
}
function segment(d,t){
 const a=rocketPoint(d,t-1),b=rocketPoint(d,t);
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],span=norm(x,y,z);
 return {x:a[0],y:a[1],z:a[2],u:x/span,v:y/span,w:z/span,span};
}
function contact(c,h){
 const t=h.d+.341;
 return {x:c.x+c.u*t,y:c.y+c.v*t,z:c.z+c.w*t};
}
const suggestions=new WeakMap();
function earlier(s,d){
 if(!s.later||d.age!==27)return;
 for(let i=d.age+1;i<=126;i++){
  const c=segment(d,i);
  if(c.y< -3)return;
  const h=s.field.ray(c.x,c.y,c.z,c.u,c.v,c.w,c.span);
  if(!h)continue;
  if(i-d.age>4){
   const a={...contact(c,h),at:s.f+i-d.age,r:bore,type:0,seed:d.id,incident:[c.u,c.v,c.w]};
   forecastBlast(s,a,null,null,true);
   suggestions.set(d,a);
  }
  return;
 }
}
// A tandem round leaves up to three delayed charges on the same
// occupied floor. Only the struck frame is eligible. A glancing hit on
// a car, a slab in free fall or a hole in the facade cannot arm a tower.
function seat(q,d,h){
 const frame=h.owner?.frame;
 if(!frame)return;
 let floor,dy=2.85;
 for(const l of frame.levels){
  if(!l?.support)continue;
  const a=l.posts[0],y=(a.low+a.high)*.5,r=Math.abs(y-d.to[1]);
  if(r<dy&&Math.abs(y-d.y)<5.18){floor=l;dy=r;}
 }
 if(!floor)return;
 const {dx,dz}=q.route,candidates=[];
 for(const n of floor.posts){
  if(n.failed||n.loose||!n.area||q.mounts.some(v=>v.n===n))continue;
  const x=n.x-d.x,z=n.z-d.z;
  const deep=x*dx+z*dz,lateral=Math.abs(x*dz-z*dx);
  if(deep< -2.73||deep>18.5||lateral>4.37)continue;
  candidates.push({n,rank:lateral*3.8+Math.abs(deep)*.27});
 }
 candidates.sort((a,b)=>a.rank-b.rank||a.n.id-b.n.id);
 for(const {n} of candidates.slice(0,3)){
  q.mounts.push({n,index:d.i,x:n.x,y:(n.low+n.high)*.5,z:n.z});
 }
 if(candidates.length&&!q.site){q.site=frame.name;q.deck=1+candidates[0].n.seat;}
}
function active(m){return !m.n.failed&&!m.n.loose&&m.n.area>0;}
function watch(q,f){
 if(!f||q.instrument)return;
 const targets=new Map(),{roof,mass}=watchRoof(f,0,targets);
 if(!(mass>0))return;
 const apex=roof.reduce((v,n)=>v+n.data.y*n.data.kg,0)/mass;
 q.instrument={f,targets,base:f.mass,apex,mass,buildings:[{f,mass,roof}]};
}
function track(q,w){
 const p=q.instrument;
 if(!p||(q.age-q.fired)%4)return;
 q.tonnes=Math.max(q.tonnes,Math.round((p.base-p.f.mass)*.001));
 let x=0,y=0,z=0,kg=0;
 standingRoofs(w,p,1,(a,h,b)=>{
  const m=a.mass;kg+=m;y+=h*m;
  if(!b){x+=a.x*m;z+=a.z*m;return;}
  const dx=a.x-b.cx,dy=a.y-b.cy,dz=a.z-b.cz;
  x+=m*(b.x+dx*b.r[0]+dy*b.r[3]+dz*b.r[6]);
  z+=m*(b.z+dx*b.r[2]+dy*b.r[5]+dz*b.r[8]);
 });
 if(kg>p.mass*.2){
  q.roofX=x/kg;q.roofZ=z/kg;q.roofY=y/kg;
  q.drop=Math.max(q.drop,p.apex-q.roofY);
 }
}
function split(q,s){
 const live=q.mounts.filter(active);
 if(!live.length){q.dud=true;return;}
 q.fired=q.age;q.count=live.length;
 // Rip in the direction the player drew. As with a ground detonation,
 // blow the actual remaining sections and let the roof find its pivot.
 if(!s.wave)s.startWave=true;
 for(let i=0;i<live.length;i++){
  const {x,y,z}=live[i],seed=(q.id+Math.imul(2377,1+i))>>>0;
  s.bombs.push({at:s.f+22+i*6,x,y,z,seed,type:3,r:1.44});
 }
 q.finish=Math.max(q.finish,q.age+496);
 s.emit(8,live[0].x,live[0].y,live[0].z,.41,0);
}
function order(w,e){
 const q=w.state.sorties?.get(e.owner);
 if(!q||q.fired||q.requested||!q.released||e.x!==(q.id&65535)||e.y!==(q.id>>>16))return;
 q.requested=true;
}
function fly(q,s,d){
 if(d.end)return;
 const c=segment(d,++d.age);
 d.dx=c.u;d.dy=c.v;d.dz=c.w;d.bank*=.899;
 d.gas=Math.min(1,d.age*.17);
 earlier(s,d);
 const h=trace(s,c.x,c.y,c.z,c.u,c.v,c.w,c.span);
 const length=h?h.d:c.span;
 d.x=c.x+c.u*length;d.y=c.y+c.v*length;d.z=c.z+c.w*length;
 if(h||d.y< -2.65||d.age>=133){
  const a=suggestions.get(d);d.end=q.age;
  if(h){
   const p=contact(c,h);
   const match=a&&a.at===s.f&&Object.is(p.x,a.x)&&Object.is(p.y,a.y)&&Object.is(p.z,a.z);
   watch(q,h.owner?.frame);
   const before=s.total,kg=s.detachedKg,glass=s.shatters;
   s.blast(p.x,p.y,p.z,bore,0,d.id,null,[c.u,c.v,c.w],null,match?a:null);
   s.ignite(d.x,d.y,d.z,bore*1.086,d.id);
   q.loss+=s.total-before;q.load+=s.detachedKg-kg;q.glass+=s.shatters-glass;
   seat(q,d,h);
   q.hits++;q.last={x:d.x,y:d.y,z:d.z,i:d.i,at:q.age,mat:h.m};
   d.struck=true;
  }else q.failed++;
  retireForecast(a);suggestions.delete(d);return;
 }
 const jet=s.emit(15,d.x-1.74*d.dx,d.y-1.74*d.dy,d.z-1.74*d.dz,length,d.age,d.dx,d.dy,d.dz);
 if(jet){jet.owner=q.owner;jet.seed=d.id;jet.remote=true;}
}
export function stepPass(w){
 const list=w.state.sorties;
 for(const [id,q] of list){
  q.age=w.tick-q.start;
  if(q.age>=q.finish){list.delete(id);continue;}
  if(q.released<rounds&&q.age===salvoTime(q.released))q.flight.push(launch(q,q.released++));
  for(const d of q.flight)fly(q,w.solver,d);
  if(q.hits+q.failed===rounds&&!q.fired&&!q.dud){
   if(!q.mounts.some(active)){q.dud=true;q.finish=Math.min(q.finish,q.age+159);}
   else if(q.requested)split(q,w.solver);
  }
  if(q.instrument)track(q,w);
 }
 if(!list.size)w.state.sorties=null;
}
export function passReport(w){
 return Array.from(w.state.sorties.values(),q=>{
  const {mounts,instrument,...record}=q;
  const armed=q.fired?[]:mounts.filter(active);
  let deck=0,rows=0;
  if(armed.length){
   const row=armed[0].n.seat,at=armed[0].n.frame;
   if(armed.every(m=>m.n.frame===at&&m.n.seat===row))deck=row+1;
   else rows=new Set(armed.map(m=>m.n.seat)).size;
  }
  return {...record,deck,rows,armed:armed.length,route:{...q.route},flight:q.flight.map(d=>({...d}))};
 });
}
