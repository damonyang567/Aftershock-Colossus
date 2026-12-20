import {forecastBlast,retireForecast} from '../solid/forecast.js';
import {gear} from '../solid/docks.js';
import {world,impulse,wake,rhs} from '../solid/motion.js';
import {limit,length} from '../solid/matter.js';
import {standingRoofs,watchRoof} from './block.js';
const {x:head,y:top,z:track}=gear,dt=1/60;
function fixedLoad(f){
 let kg=0;
 for(const n of f.nodes)if(!n.loose)kg+=n.data.kg;
 return kg;
}
// A crease made by charges along the near side removes a row of
// supports at a time. The far row is left in compression. Its actual
// changing capacity decides which way the building tips, if it tips.
function fold(s,q){
 const f=q.buildings[0].f;
 const live=f.levels[0].posts.filter(p=>!p.loose&&!p.failed);
 // The high receiver is cross-wired. It lets the operator fire
 // the far bank first and steer the fall away from the derrick.
 const sense=q.high?-1:1;
 const first=Math.min(...f.levels[0].posts.map(p=>p.x*sense));
 const g=live.filter(p=>p.x*sense>first+.01);
 // From the receiver nearest the face to the next parallel receiver.
 // Fire each row in step. Do not replace a column already shot away.
 g.sort((a,b)=>sense*(b.x-a.x)||Math.abs(a.z-q.z)-Math.abs(b.z-q.z));
 if(!g.length)return 0;
 const nose=g[0].x;
 let last=0;
 for(let i=0;i<g.length;i++){
  const col=g[i];
  const at=s.f+30+Math.round(4.01*sense*(nose-col.x)+1.62*Math.abs(col.z-q.z));
  s.bombs.push({x:col.x,y:col.low+1.52,z:col.z,r:1.392,type:3,seed:q.seed+784*i,at});
  last=Math.max(last,at);
 }
 if(!s.wave)s.startWave=true;
 q.waveEnd=last;
 return g.length;
}
const tower='North Pier • Relay Tower';
function unstow(s,n){
 if(n.loose||!n.runs.length)return null;
 s.unpin(n);
 return s.add([{runs:n.runs,kind:n.kind,object:n.tag,seat:0,bay:-1,surface:n.surface,blend:n.blend}]);
}
function loadPath(s,d){
 // Surviving corners, not the painted container walls, carry a stack.
 // A higher box only wakes when its own support has been changed.
 if(d.revision===s.field.revision)return;
 d.revision=s.field.revision;
 for(const row of d.racks){
  for(let j=1;j<row.length;j++){
   const a=row[j-1],n=row[j];
   if(n.loose||!a.loose&&!a.stamp)continue;
   const h=n.bounds;let rest=0;
   if(!a.loose)for(const x of [h[0]+8,h[3]-8])for(const z of [h[2]+8,h[5]-8])
    if(s.field.at(x/80,h[1]/80-.055,z/80)?.owner===a)rest++;
   if(rest<3)unstow(s,n);
  }
 }
 const a=d.boom;
 if(!a.loose){
  let feet=0;
  for(const p of d.legs)if(!p.loose&&p.bounds[1]<36&&p.bounds[4]>=2399)feet++;
  if(feet<3)unstow(s,a);
 }
}
function attached(s,d){
 return !d.boom.loose&&(!d.boom.stamp||s.field.at(head,29.79,track)?.owner===d.boom);
}
function anchor(q){
 const b=q.body;
 if(!b)return [q.x,q.y+1.29,q.z];
 return world(b,b.cx,b.cy+1.29,b.cz);
}
function tension(s,q,b){
 const p=anchor(q);
 const x=p[0]-head,y=p[1]-top,z=p[2]-q.rail,L=length(x,y,z)||1;
 const a=x/L,c=y/L,e=z/L,rx=p[0]-b.x,ry=p[1]-b.y,rz=p[2]-b.z;
 const v=(b.vx+b.wy*rz-b.wz*ry)*a+(b.vy+b.wz*rx-b.wx*rz)*c+(b.vz+b.wx*ry-b.wy*rx-q.traverse)*e;
 // Unilateral cable, with its moment applied at the forged eye on the
 // casting. Slack cannot push. A moving winch can do real work on it.
 const inv=rhs(b,rx,ry,rz,a,c,e);
 const k=9800000,d=1.35*Math.sqrt(k/Math.max(1e-8,inv));
 const gap=L-q.length;
 const force=gap+Math.max(0,v)*dt>0?Math.max(0,(k*(gap+dt*v)+d*v)/(1+dt*(d+dt*k)*inv)):0;
 q.tension=force;
 if(force>1880000||L>q.length+1.22){q.cut=s.f;return;}
 if(force<=0)return;
 if(b.sleep){wake(b);s.moves.awake++;}
 const f=-dt*force;
 impulse(b,rx,ry,rz,f*a,f*c,f*e);
}
function start(s,q,n){
 const b=unstow(s,n);if(!b)return;
 q.body=b;q.sent=s.f;q.stage='swing';q.mass=b.kg;
 const eye=anchor(q);
 q.length=length(eye[0]-head,eye[1]-top,eye[2]-track);
 // The solid iron head takes the collision impulse as a rigid mass.
 // A saw, rocket or charged bore can still sever the eye or body.
 b.armour={breach(){return false;},strike(s,b,h){
  if(h.speed>2.6&&h.owner&&!h.fatigue&&(!q.impact||h.speed>q.impact.speed))
   q.impact={x:h.x,y:h.y,z:h.z,speed:h.speed,owner:h.owner};
  return true;
 }};
 s.emit(3,b.x,b.y+1,b.z,.83,29);
}
function contact(s,q){
 const h=q.impact;q.impact=null;
 if(!h||q.cut||h.owner.loose||h.owner.kind==='road'||s.f-q.last<5)return;
 const p=h.owner,qv=q.body;
 const on=p.frame?.name===tower;
 const dx=h.x-qv.x,dy=h.y-qv.y,dz=h.z-qv.z,inv=1/(length(dx,dy,dz)||1);
 const n=[dx*inv,dy*inv,dz*inv],strength=limit(h.speed*.133,.48,1.53);
 s.emit(3,h.x,h.y,h.z,strength*2,29);
 // The kinetic strike acts on the actual contacted stock. It does
 // not cut the pendulum or any unrelated part sharing its broad box.
 s.blast(h.x,h.y,h.z,strength,4,(q.seed+s.f)>>>0,null,n,{owner:p,size:gear.radius,work:.5*q.mass*h.speed*h.speed});
 q.last=s.f;
 if(on){
  if(!q.hit){
   q.hit=s.f;q.high=h.y>=4.325;
   // Contact seats the percussion plug against the struck wall.
   // Its position is fixed through the brief firing window, even
   // as the head recoils. Only the operator can light the fuse.
   q.receiver={type:0,x:h.x-n[0]*.338,y:h.y-n[1]*.338,z:h.z-n[2]*.338,
    r:4.82,seed:q.seed^0x7c01431,at:s.f+33};
   forecastBlast(s,q.receiver,null,null,true);
  }q.peak=Math.max(q.peak,h.speed);
  q.work+=Math.round(.5*q.mass*h.speed*h.speed);
  q.stage='contact';
 }
}
function rupture(s,q){
 if(!q.body||q.cut||q.fired)return;
 const b=q.body;
 q.fired=q.cut=s.f;q.stage='burst';q.blastX=b.x;q.blastY=b.y;q.blastZ=b.z;
 q.direct=!!q.hit&&s.f-q.hit<=32;
 if(q.direct){
  const a=q.receiver;
  s.blast(a.x,a.y,a.z,a.r,0,a.seed,null,[-1,0,0],null,a);
  q.charges=fold(s,q);
 }else{
  // The unseated cartridge travels with the head. A premature shot
  // may spend all its energy in the yard or the counterweight.
  s.blast(b.x-.56,b.y,b.z,3.62,0,q.seed^0x7c01431,null,[-1,0,0]);
 }
 retireForecast(q.receiver);q.receiver=null;
}
export function craneAction(w,e){
 if(!e.owner)return;
 const s=w.solver,d=s.site.dock;let q=w.state.crane;
 if(!d)return;
 if(e.tool===36){
  if(q||d.ball.loose||!attached(s,d)||w.state.patrol.rides.has(e.owner)||w.state.bird?.pilot===e.owner||w.state.hands.has(e.owner))return;
  const f=s.frames.find(v=>v.name===tower);if(!f)return;
  const targets=new Map(),{roof,mass}=watchRoof(f,0,targets);
  const n=d.ball.data;
  w.state.crane={owner:e.owner,seed:e.seed,at:s.f,stage:'ready',mass:n.kg,tension:0,rail:track,
   sent:-1,hit:0,cut:0,fired:0,last:-60,work:0,peak:0,direct:false,fallen:false,
   x:n.x,y:n.y,z:n.z,speed:0,controls:0,traverse:0,reel:0,stick:0,begin:fixedLoad(f),charges:0,
   targets,roofMass:mass,buildings:[{f,roof,mass}],height:61,posts:0};
  return;
 }
 if(!q||q.owner!==e.owner||q.cut)return;
 if(e.tool===40&&!q.body){w.state.crane=null;return;}
 if(e.tool===37&&!q.body&&!d.ball.loose&&attached(s,d))start(s,q,d.ball);
 else if(e.tool===38&&q.body)rupture(s,q);
 else if(e.tool===39){
  q.controls=s.f;q.reel=limit(e.x||0,-1,1);q.stick=limit(e.z||0,-1,1);
 }
}
export function dockStep(w){
 const s=w.solver,d=s.site.dock;
 if(!d)return;
 loadPath(s,d);
 const q=w.state.crane;
 const on=attached(s,d);
 if(!q){
  if(!on&&!d.ball.loose)unstow(s,d.ball);
  return;
 }
 const b=q.body;
 if(!b){
  if(d.ball.loose||!on||s.f-q.at>2700){
   if(!on&&!d.ball.loose)unstow(s,d.ball);
   w.state.crane=null;
  }
  return;
 }
 if(q.receiver&&(q.cut||s.f>=q.receiver.at)){retireForecast(q.receiver);q.receiver=null;}
 if(!q.cut){
  if(!on||s.moves.byID[b.id]!==b||b.kg<q.mass*.87||b.fieldOwner!=null||s.f-q.sent>1275)q.cut=s.f;
  else{
   if(s.f-q.controls>220){q.reel=0;q.stick=0;}
   q.traverse+=limit(q.stick*2.6-q.traverse,-.035,.035);
   q.rail=limit(q.rail+q.traverse*dt,-107.025,-99.275);
   if(q.rail===-107.025||q.rail===-99.275)q.traverse=0;
   q.length=limit(q.length-q.reel*.0375,18.7,27.28);
   tension(s,q,b);
   q.x=b.x;q.y=b.y;q.z=b.z;q.speed=length(b.vx,b.vy,b.vz);
   if(q.impact)contact(s,q);
  }
 }
 if(q.cut&&!q.fired)q.stage='released';
 if(!(s.f%5)){
  const held=standingRoofs(w,q,0,(a,y)=>{q.moment=(q.moment||0)+a.mass*Math.max(0,y);});
  if(q.roofMass>0){q.height=(q.moment||0)/q.roofMass;if(held[0]<q.roofMass*.47)q.fallen=true;}
  q.moment=0;
  if(q.revision!==d.revision){
   q.revision=d.revision;
   q.dropped=Math.floor(Math.max(0,q.begin-fixedLoad(q.buildings[0].f))*.001);
  }
 }
}
export function dockReport(w){
 const s=w.solver,d=s.site.dock;
 if(!d)return;
 const q=w.state.crane;
 if(!q){
  if(!attached(s,d)||d.ball.loose)return;
  const p=d.ball.data;
  return {line:true,stage:'park',owner:0,age:0,id:0,hit:-1,cut:-1,flight:-1,burst:-1,height:61,mass:p.kg,rail:track,x:p.x,y:p.y,z:p.z,ax:p.x,ay:p.y+1.29,az:p.z};
 }
 const p=q.cut?[q.x,q.y,q.z]:anchor(q);
 return {owner:q.owner,stage:q.stage,age:s.f-q.at,id:q.body?.id||0,line:!q.cut,rail:q.rail,mass:q.mass,
  x:q.x,y:q.y,z:q.z,ax:p[0],ay:p[1],az:p[2],speed:q.speed,load:q.tension,winch:q.reel,dolly:q.traverse,high:!!q.high,
  height:q.height,direct:q.direct,charges:q.charges,fuse:(q.waveEnd||0)-s.f,gantry:!d.boom.loose,fallen:q.fallen,hit:q.hit?s.f-q.hit:-1,flight:q.sent>=0?s.f-q.sent:-1,
  burst:q.fired?s.f-q.fired:-1,work:q.work,peak:q.peak,dropped:q.dropped||0,cut:q.cut?s.f-q.cut:-1};
}

// Local sound of the Zombies switch. The team hears the electrical
// response everywhere, but the handle and latch belong to the cabinet
// that survived the last edit, including a relocated backup.
export function breakerThrow(mix,nav,ear,yaw,grid){
 const a=nav.powerSite;
 if(!a)return;
 const x=a.x-ear.x,y=a.y+.24-ear.y,z=a.z-ear.z;
 const d=Math.hypot(x,y,z);
 if(!(d<18))return;
 const pan=.84*(x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(.75,d);
 const wall=d>2.6&&grid.ray(ear.x,ear.y,ear.z,x/d,y/d,z/d,d-.42,false);
 const gain=(wall?.23:1)/(1+.056*d*d),lag=d/343;
 // Over-centre spring, contact arc and the casing taking the lever at
 // the bottom of its 150 ms throw. The deck flange rings longer.
 const deck=nav.map===5,seat=deck?233:178;
 mix.note('noise',wall?680:2850,820,.21*gain,.057,.012+lag,pan);
 mix.note('noise',wall?490:1610,360,.31*gain,.091,.119+lag,pan);
 mix.note('triangle',seat*1.62,seat,.18*gain,deck?.29:.17,.145+lag,pan);
 mix.note('sine',121,120,.092*gain,.54,.166+lag,pan);
}
