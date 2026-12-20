// Eighth Avenue, from the south apron to North Pier. The rider
// controls the run-up and one finite rocket burn. The train travels
// on the ordinary timetable. Nothing moves the car onto a preset arc.
import {armColumns} from '../solid/tools.js';
import {watchRoof,standingRoofs} from './block.js';
import {car} from '../solid/vehicle.js';
import {pen,stock} from '../solid/kit.js';
import {properties} from '../solid/runs.js';
import {length,limit} from '../solid/matter.js';
import {wake} from '../solid/motion.js';
import {dispatch} from './railway.js';
const avenue=15.138,apron=51.8,thrust=[.32,.67,.92,1,1,1,1,1,1,1,1,1,1,.86,.6,.32];
const pace=27.21,rail=-29.125,pierName='North Pier • Relay Tower';
// World heights of the loaded chassis and the roof under its path.
function extent(b,i,sign){
 const r=b.r,a=r[i],c=r[i+3],d=r[i+6];
 return (i===1?b.y:b.x)+a*b.ox+c*b.oy+d*b.oz+sign*(Math.abs(a)*b.hx+Math.abs(c)*b.hy+Math.abs(d)*b.hz);
}
export function interceptor(s){
 const n=car(s,avenue,apron,1,32);
 n.tag='Redline';n.stream=true;
 // Under the rear wing, the steel mounts and a pair of cuttable exhaust manifolds.
 const d=pen(avenue,0,apron,1);
 for(const k of [-1,1]){
  const c=k*.528;
  d(-1.97,.798,c-.043,-1.838,1.206,c+.043,29);
  d(-2.495,.645,c-.072,-2.152,.785,c+.072,29);
  d(-2.377,.62,c-.123,-2.308,.815,c+.123,11);
  d(-2.101,.862,c-.073,-1.641,1.004,c+.073,52);
  d(-2.107,1.178,k*.842-.017,-1.729,1.277,k*.842+.017,29);
 }
 d(-2.08,1.192,-.837,-1.75,1.246,.837,56);
 d(-2.102,1.224,-.837,-2.081,1.251,.837,32);
 for(const a of stock(d.take(),n.runs)){a[8]=.053;n.runs.push(a);}
 n.data=properties(n.runs);n.bounds=n.data.bounds;
 return n;
}
export function armRun(w,e,drive){
 const s=w.solver,p=w.state.patrol,n=s.site.interceptor;
 if(!e.owner||!n||p.run||p.rides.has(e.owner)||w.state.bird?.pilot===e.owner||w.state.hands.has(e.owner))return;
 const r=drive(s,n);
 if(!r)return;
 p.cars.push(r);
 r.owner=e.owner;r.control=null;r.direction=0;r.slide=0;r.last=s.f;r.stopped=false;
 p.rides.set(e.owner,r);
 const b=r.b;
 p.run=r.run={owner:e.owner,seed:e.seed,id:b.id,at:s.f,start:0,burn:0,stage:'ready',sent:false,
  x:b.x,y:b.y,z:b.z,peak:b.y,speed:0,high:0,lift:0,off:0,crossed:false,train:false,clear:0,
  stop:0,score:0,reason:'',mass:b.kg,position:0,down:0,drop:null};
}
export function lightRun(w,r){
 const q=r.run;
 if(!q||q.stage!=='rolling'||q.burn)return;
 const b=r.b;
 if(b.y>r.bottom+.53||b.r[4]<.7)return;
 q.stage='burn';q.burn=w.tick;q.off=b.z;q.lift=b.y;
 if(b.sleep){wake(b);w.solver.moves.awake++;}
 const flare=w.solver.emit(42,b.x,b.y,b.z,2.05,0,0,.46,-.89);
 if(flare){flare.owner=q.owner;flare.seed=q.seed;}
}
// Record the place of contact before vehicle fracture can free its
// panels. The charge itself runs through the normal cut queue.
export function stopRun(w,r,reason,detonate=false){
 const q=r.run;if(!q||q.stop)return;
 const s=w.solver,b=r.b,h=b.hit;
 q.stop=s.f;q.reason=reason;q.stage='end';
 const v=Math.max(q.speed,b.impact||0);
 q.x=b.x;q.y=b.y;q.z=b.z;
 if(q.burn)q.position=Math.max(0,q.off-b.z);
 q.derailed=q.previousDown||0;
 const hit=reason==='tower';
 if(detonate){
  const x=h?.x??b.x,y=h?.y??b.y,z=h?.z??b.z;
  const shot=Math.max(0,Math.min(1,v/31));
  if(Number.isFinite(x+y+z)){
   // The nose charge buries in the facade. Each separated fuel cell
   // can tear a second opening on its own side of the struck panel.
   const fire=(dt,i,x,y,z,r)=>s.bombs.push({at:s.f+dt,seed:(q.seed+i*647)>>>0,x,y:Math.max(.3,y),z,r,type:0,ignite:true});
   fire(2,0,x,y,z-(hit?.66:0),hit?2.76:2.02+1.13*shot);
   if(hit){
    const k=b.vx<0?-1:1;
    fire(9,1,x+2.39*k,y-.7,z-.39,1.918);
    fire(16,2,x-2.18*k,y+1.17,z-1.28,2.136);
   }
  }
 }
 q.score=Math.round((q.crossed?25000+Math.max(0,q.clear)*2500:0)+(q.train?50000:0)+(hit?145000+1200*v+Math.min(24,b.y)*2300:0));
}
export function driveRun(w,r,wheels){
 const s=w.solver,b=r.b,q=r.run,c=r.control;
 if(q.stop)return;
 if(q.stage==='ready'&&(c?.x||0)>.1){
  q.start=s.f;q.stage='rolling';
  if(s.site.line.phase!==1)dispatch(w,{tool:13});
 }
 q.previousDown=s.site.line.down||0;
 q.high=Math.max(q.high,q.speed);
 const lifting=q.burn>0,elapsed=s.f-q.burn;
 if(!lifting){
  wheels(w,r,pace);
 }else{
  const right=limit(c?.z||0,-1,1);
  if(elapsed>=0&&elapsed<thrust.length){
   // Both motors act through the loaded centre of gravity. The
   // hydraulic vanes send a small part of the impulse sideways.
   const push=thrust[elapsed]*1.515;
   b.vy+=push;b.vx+=push*.115*right;
  }else q.stage='air';
  if(b.y>r.bottom+.53){
   b.wx+=limit((-.095+.012*Math.max(0,-b.vy)-b.wx)*.08,-.028,.028);
   b.wz+=limit((-.22*right-b.wz)*.1,-.038,.038);
   b.vx+=.037*right;
  }
  q.position=q.off-b.z;
 }
 if(q.z>rail&&b.z<=rail&&lifting){
  const lo=extent(b,0,-1),hi=extent(b,0,1);
  let on=null,top=8.2625;
  for(const c of s.site.line.cars){
   const a=c.body;
   if(!a?.onRail||extent(a,0,1)<lo||extent(a,0,-1)>hi)continue;
   const h=extent(a,1,1);
   if(h>top){top=h;on=c;}
  }
  q.clear=extent(b,1,-1)-top;
  q.crossed=q.clear>0;q.train=q.crossed&&!!on;
 }
 q.x=b.x;q.y=b.y;q.z=b.z;q.peak=Math.max(q.peak,q.y);
 q.speed=length(b.vx,b.vy,b.vz);
}
export function landRun(w,r,broken){
 const s=w.solver,q=r.run,b=r.b;
 if(!q||q.stop)return false;
 const severe=b.impact>5&&b.hit;
 const crash=severe&&(b.hit.owner?.kind!=='road'||Math.abs(b.hit.ny)<.72);
 if(crash||broken||q.burn&&s.f-q.burn>35&&severe){
  const where=q.crossed&&b.hit?.owner?.frame?.name===pierName?'tower':Math.abs(b.z-rail)<6?'rail':b.y<1.24&&q.burn?'short':'wreck';
  stopRun(w,r,where,!!crash||!!q.burn);return true;
 }
 if(q.start&&s.f-q.start>850||!q.start&&s.f-q.at>1800||
    Math.abs(b.x)>61||b.z< -157||b.z>61||b.y< -1){
  stopRun(w,r,'over');return true;
 }
 return false;
}
export function dropPier(w,e){
 const q=w.state.patrol.run;
 if(!q||e.owner!==q.owner||q.reason!=='tower'||q.drop||w.state.block)return;
 const s=w.solver,f=s.frames.find(f=>f.name===pierName);
 if(!f||!f.levels[0]?.support)return;
 const targets=new Map(),{roof,mass}=watchRoof(f,0,targets);
 if(!mass)return;
 // The first column is on the side where the driver hit.
 const charges=armColumns(s,f,q.x,q.z,e.seed,86);
 if(charges)q.drop={at:s.f,charges,targets,mass,x:f.x,z:f.z,height:61,buildings:[{f,roof,mass}],fallen:false};
}
export function watchRun(w,q){
 const s=w.solver;
 if(q.reason==='rail'&&s.f-q.stop<=120){
  const count=(s.site.line.down||0)-q.derailed;
  if(count>q.down){q.score+=27500*(count-q.down);q.down=count;}
 }
 const d=q.drop;
 if(!d||s.f-d.at<100||s.f-d.at>1190||(s.f-d.at)%6)return;
 let height=0,X=0,Z=0,weight=0;
 const standing=standingRoofs(w,d,1,(a,y,b)=>{
  height+=a.mass*Math.max(0,y);weight+=a.mass;
  if(!b){X+=a.mass*a.x;Z+=a.mass*a.z;return;}
  const {r}=b,x=a.x-b.cx,v=a.y-b.cy,z=a.z-b.cz;
  X+=a.mass*(b.x+x*r[0]+v*r[3]+z*r[6]);
  Z+=a.mass*(b.z+x*r[2]+v*r[5]+z*r[8]);
 })[0];
 if(weight>d.mass*.2){d.x=X/weight;d.z=Z/weight;}
 d.height=height/d.mass;
 if(!d.fallen&&standing<d.mass*.47){d.fallen=true;q.score+=500000;}
}
export function runStatus(w){
 const q=w.state.patrol.run;if(!q)return;
 const t=w.tick;
 return {id:q.id,owner:q.owner,stage:q.stage,started:!!q.start,age:t-(q.start||q.at),x:q.x,y:q.y,z:q.z,
  lift:q.lift,burn:q.burn?t-q.burn:-1,done:q.stop?t-q.stop:-1,air:q.burn?((q.stop||t)-q.burn)/60:0,
  roofX:q.drop?.x,roofZ:q.drop?.z,roof:q.drop?.height||0,down:q.down,demo:q.drop?t-q.drop.at:-1,charges:q.drop?.charges||0,fallen:!!q.drop?.fallen,
  ready:q.reason==='tower'&&!q.drop&&!w.state.block&&!!w.solver.frames.find(f=>f.name===pierName)?.levels[0]?.support,
  high:q.high,speed:q.speed,mass:q.mass,peak:q.peak,span:q.position,crossed:q.crossed,
  overTrain:q.train,clear:q.clear,score:q.score,reason:q.reason};
}
