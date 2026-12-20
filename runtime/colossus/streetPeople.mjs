// Authoritative walkers. Their positions, impulses and support heights live
// on the city worker's simulation clock, not on the camera/render clock.
import {U,distance2} from '../../aftershock-src/solid/runs.js';
import {local} from '../../aftershock-src/solid/motion.js';
import {clamp,ease,RANGE,TAU} from './rig.mjs';
import {walkways,dx,dz} from './walkways.mjs';
import {PERSON as P,PERSON_ROW,PEOPLE_COUNT,HIT,writePerson} from './peopleState.mjs';
import {Errands} from './routines.mjs';
import {overheadRisk,LOOK_AHEAD} from './fallRisk.mjs';
import {MotionHistory,crossedPerson} from './contactPath.mjs';
import {MOVING_SPEED2,StreetObstacles} from './streetObstacles.mjs';
import {escapeBearing,shortPath,roomToStand,nearRoad,STEP_UP} from './escapePath.mjs';
import {planDescent,takeStepOff} from './stepOff.mjs';
import {fallenHit,fallenProbes,limbHit,underRubble} from './fallenContact.mjs';

const sq=n=>n*n;
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
const lerpAngle=(a,b,step)=>a+clamp(angle(b-a),-step,step);
const rad=TAU/8;
// A prone person tests only the surface immediately beneath them. A ray
// born inside a collapsed slab must not ratchet them through it each tick.
function supportUnder(field,p){
  const y=p.y+.21;
  const h=field.ray(p.x,y,p.z,0,-1,0,Math.max(2.4,y+18),false);
  if(!h)return -18;
  if(h.d>.00001)return y-h.d;
  // On a rising crater wall the ray can start a centimetre inside the
  // next cell. Use the actual top of that road span, not the probe height.
  if(h.owner?.kind==='road'&&h.a&&h.a[4]/U<p.y+.62)return h.a[4]/U;
  // A prone landing can clip the top lip of a low bench or guardrail.
  // Resolve a shallow overlap onto its real top, only if the space
  // immediately above it is clear. Never stack artificial probe lifts.
  if(h.a&&h.a[4]/U<p.y+.34&&['prop','fixture','trestle'].includes(h.owner?.kind)){
    const top=h.a[4]/U;
    if(!field.ray(p.x,top+.012,p.z,0,1,0,.51,false))return top;
  }
  return p.y;
}
const cornerMeridian=[
  [7,21,4],[7,17,0],[6,13,4],[19,20,0],[20,15,4],[19,10,0],
  [9,8,2],[16,7,6],[4,24,6],[23,24,2],[25,8,2],[-4,9,2],[7,35,0],[19,32,4]];
const cornerTwin=[
  [-7,19,4],[-8,16,0],[7,17,0],[6,12,4],[7,5,4],[-7,7,4],
  [-7,27,0],[7,30,4],[-7,-3,4],[7,-6,0],[-9,-12,0],[7,-18,4]];
const SIDE=8,SHIFT=96,STRIDE=192;
const key=(x,z)=>(Math.floor(z/SIDE)+SHIFT)*STRIDE+Math.floor(x/SIDE)+SHIFT;
const vehicleBody=(b,state)=>b.vehicle||b.trainHull||state.thrownCars.has(b);
const parts=new Set(['post','slab','capital','wall','girder','beam','roof','sash','awning','lintel','viaduct']);
function isStructure(b){
  if(b.part||b.stack||b.hinge)return true;
  for(const u of b.units)if(parts.has(u.kind))return true;
  return false;
}

// Occlusion is taken from the current solids. A low parapet blocks some
// of the pressure at street level but does not shield a burst above it.
// Ignore foliage, leave a short gap at the source surface and sample from
// the person outwards so the local cover limit applies at their position.
function screens(field,p,x,y,z,limit=Infinity){
  const dx=x-p.x,dz=z-p.z;
  let covered=0;
  for(let i=0;i<3;i++){
    const h=p.y+(.53+i*.53)*p.scale,dy=y-h;
    const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(d<.41)continue;
    const hit=field.ray(p.x,h,p.z,dx/d,dy/d,dz/d,Math.min(d-.12,limit),false);
    if(hit?.owner&&hit.owner.kind!=='tree')covered++;
  }
  return covered;
}

export class StreetPeople{
  constructor(w,state){
    this.s=state.peopleWorld||w.solver;this.env=state;this.plan=this.s.site.gridPlan;this.field=this.s.field;
    this.motion=new MotionHistory(this.s.moves);
    this.obstacles=new StreetObstacles();this.detours=0;this.shortcuts=0;this.descents=0;
    this.net=walkways(this.s,this.plan);
    this.people=[];this.head=new Int16Array(STRIDE*STRIDE);
    this.rng=0x78fcacd^this.plan.id;this.time=0;this.waveId=0;
    this.hits=Object.fromEntries(HIT.map(name=>[name,0]));
    this.totalHit=0;this.fled=0;this.recovered=0;this.pinned=0;this.overhead=0;
    this.roofWarnings=0;this._tip=[0,0,0];
    this.lastBody=new WeakMap();this.secondary=0;this.heldDown=0;
    this.lastHit=null;this.alertCount=0;this._point=[0,0,0];this.blastOrigin=null;
    this.spawn();this.reindex();
    this.life=new Errands(this);
    this.life.start();
  }
  random(){
    let x=this.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;
    this.rng=x;return (x>>>0)/4294967296;
  }
  spawn(){
    const nav=this.net,used=new Set(),groups=Array(9).fill(0);
    const add=(k,dir)=>{
      if(k<0||!nav.score[k]||nav.kind[k]===1||used.has(k))return;
      const x=nav.X(k),z=nav.Z(k);
      if(this.field.ray(x-.33,1.1,z,1,0,0,.66)||this.field.ray(x,1.12,z-.33,0,0,1,.66))return;
      used.add(k);
      const id=this.people.length,zone=this.plan.sector(x,z);
      groups[zone]++;
      const p={id,x,y:nav.level[k],z,yaw:dir*rad,heading:dir*rad,cell:k,goal:-1,from:-1,
        scale:.92+this.random()*.15,style:(id*5+Math.floor(id/8))%8,pace:1.08+this.random()*.56,cycle:this.random(),
        vx:0,vy:0,vz:0,speed:0,run:0,startle:0,roll:0,bank:0,fallYaw:0,state:P.WALK,until:0,scared:0,
        vxThreat:x,vzThreat:z,phase:this.random(),lastWave:0,immune:0,hit:false,stopped:0,next:-1,
        fled:false,attention:0,started:0,downFor:0,force:0,waitAt:1+this.random()*13,reroute:0,landing:0,groundSeen:0,
        blockedGoal:-1,holdRoute:0,detourAt:0,edgeUntil:0,edge:0,localGoal:null,nextProbe:0,
        anchorX:x,anchorZ:z,progressAt:0,slide:null,hop:null,hopCheck:0,hopT:0};
      this.people.push(p);
    };
    for(const [x,z,face] of this.s.starts||(this.plan.id===2?cornerMeridian:cornerTwin))add(nav.closest(x,z),face);
    const each=this.plan.id===103?45:this.plan.id===2?29:20;
    for(let z=0;z<9;z++){
      const quota=this.s.density?.[z]??(z===4?PEOPLE_COUNT[this.plan.id]-each*8:each);
      const cells=nav.zones[z];
      for(let tries=0;groups[z]<quota&&tries<quota*20;tries++){
        const k=cells[Math.floor(this.random()*cells.length)];
        if(k==null)break;
        let face=0,best=-1;
        for(let i=0;i<8;i+=2)if(nav.links[k]&(1<<i)){
          const f=nav.score[k+nav.delta[i]]+this.random()*1.25;
          if(f>best){best=f;face=i;}
        }
        add(k,face);
      }
    }
    this.initial=groups;
  }
  reindex(){
    this.head.fill(-1);
    for(const p of this.people){
      if(p.state===P.SHELTER)continue;
      const k=key(p.x,p.z);p.next=this.head[k];this.head[k]=p.id;
    }
  }
  nearby(x,z,r,fn){
    const x0=Math.floor((x-r)/SIDE),x1=Math.floor((x+r)/SIDE);
    const z0=Math.floor((z-r)/SIDE),z1=Math.floor((z+r)/SIDE);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      let id=this.head[(j+SHIFT)*STRIDE+i+SHIFT];
      while(id>=0){
        const p=this.people[id];id=p.next;
        if(sq(p.x-x)+sq(p.z-z)<=r*r)fn(p);
      }
    }
  }
  set(p,state,duration){
    p.state=state;p.until=this.time+duration;p.started=this.time;
  }
  frighten(p,x,z,seconds,instant=false){
    if(p.state===P.SHELTER)return;
    const till=this.time+seconds;
    if(p.scared<till||instant){p.vxThreat=x;p.vzThreat=z;}
    p.scared=Math.max(p.scared,till);
    if(p.state>P.FLEE||p.state===P.FLEE||p.state===P.ALERT)return;
    if(!p.fled){p.fled=true;this.fled++;}
    this.life.release(p,true);
    p.anchorX=p.x;p.anchorZ=p.z;p.progressAt=this.time;p.localGoal=null;p.edgeUntil=0;
    p.goal=-1;
    if(!instant&&!p.hop){
      p.attention=Math.atan2(x-p.x,z-p.z);
      this.set(p,P.ALERT,.13+p.phase*.38);
    }else this.set(p,P.FLEE,seconds);
  }
  warn(x,z,distance=115){
    this.alertCount++;
    this.nearby(x,z,distance,p=>this.frighten(p,x,z,4.6+3*p.phase));
  }
  launch(p,cause,x,z,strength,rise,seconds,override=false){
    if(p.state===P.SHELTER||(!override&&this.time<p.immune))return false;
    if(!override&&p.state===P.AIR&&strength<p.force*.6)return false;
    const dir=Math.atan2(p.x-x,p.z-z)+(p.phase-.5)*.39;
    const prone=p.state>=P.AIR;
    const severe=prone&&(p.force>=14||p.downFor>=8);
    // A secondary strike starts at the incoming orientation. It must
    // neither stand a person up nor clear a previous severe impact.
    p.launchRoll=prone?p.roll:0;p.launchBank=prone?p.bank:0;
    if(prone)this.secondary++;
    this.frighten(p,x,z,6+3*p.phase,true);
    p.immune=this.time+.62;p.force=severe?Math.max(strength,p.force):strength;
    p.vx=Math.sin(dir)*strength;p.vz=Math.cos(dir)*strength;p.vy=rise;
    p.fallTarget=dir;
    if(!prone||p.launchRoll<.12)p.fallYaw=dir;
    p.downFor=severe?Math.max(seconds,p.downFor):seconds;
    p.landing=0;p.roll=p.launchRoll;p.bank=p.launchBank;
    p.startle=1;p.speed=0;p.run=0;p.goal=-1;p.from=-1;
    p.localGoal=p.slide=p.hop=null;p.hopT=p.hopCheck=0;p.nextProbe=p.edgeUntil=p.holdRoute=0;
    if(!p.hit){this.totalHit++;p.hit=true;}
    this.hits[cause]++;
    this.lastHit={id:p.id,cause,x:p.x,y:p.y,z:p.z,at:this.time};
    this.set(p,P.AIR,3.7);
    return true;
  }
  beginBlast(x,y,z){
    this.waveId++;this.blastOrigin={x,y,z};
    for(const p of this.people){
      if(p.state===P.SHELTER)continue;
      // A nearby intact wall shields part of the impulse. Sample it before
      // the front removes the facade, never through a stale drawing mesh.
      p.shelter=1-.21*screens(this.field,p,x,y+1,z,26);
    }
  }
  wave(r){
    const {x,y,z}=this.blastOrigin;
    for(const p of this.people){
      if(p.state===P.SHELTER||p.lastWave===this.waveId)continue;
      const d=Math.hypot(x-p.x,z-p.z,y-p.y-.92);
      if(d>r)continue;
      p.lastWave=this.waveId;
      const force=34*(1-d/RANGE)*p.shelter/(1+(d/125)**1.68);
      if(force>5.8)this.launch(p,'wave',x,z,force*(.67+.22*p.phase),Math.min(14,force*.49),1.3+force*.24,true);
      else this.frighten(p,x,z,3+force*.85,force>2.4);
    }
  }
  foot(a){
    const {x,y,z,dx:yaw,alt:heavy}=a,reach=heavy?19:11,co=Math.cos(yaw),si=Math.sin(yaw);
    this.nearby(x,z,reach,p=>{
      if(Math.abs(p.y-y)>5)return;
      const u=p.x-x,v=p.z-z,d=Math.hypot(u,v);
      const direct=sq((u*co-v*si)/(heavy?6.6:3.5))+sq((u*si+v*co)/(heavy?8.2:6.1))<1;
      if(direct||d<(heavy?11.5:6.3)){
        const push=direct?(heavy?8.8:6.1):3.2;
        this.launch(p,'stomp',x,z,push,direct?2.3:1.55,direct?8.6:2.15,direct);
      }else this.frighten(p,x,z,6,true);
    });
  }
  sweep(spheres,g){
    // These are the very same swept body segments used to cut the building.
    this.nearby(g.x,g.z,34,p=>{
      if(this.time<p.immune||p.state===P.SHELTER)return;
      const prone=p.state>=P.AIR?fallenProbes(p,this.time):null;
      for(const {p:[x,y,z],r} of spheres){
        if(y-r>p.y+1.95||y+r<p.y)continue;
        if(prone){
          if(!limbHit(prone,x,y,z,r))continue;
        }else{
          const dy=Math.max(0,y-p.y-1.55,p.y+.26-y);
          if(sq(x-p.x)+sq(z-p.z)+dy*dy>sq(r+.29))continue;
        }
        this.launch(p,'body',x,z,g.run?14:7.8,g.run?6:3.1,3.7);break;
      }
    });
  }
  explosion(x,y,z,r){
    if(![x,y,z,r].every(Number.isFinite)||r<.15)return;
    this.nearby(x,z,Math.min(120,10+r*5),p=>{
      const d=Math.hypot(p.x-x,p.y+1-y,p.z-z),k=1-d/(1+r*2.8);
      if(k<=0){this.frighten(p,x,z,4.5);return;}
      const cover=screens(this.field,p,x,y+.18,z);
      if(cover===3&&k<.5){this.frighten(p,x,z,4.5);return;}
      const transfer=1-cover*.22;
      this.launch(p,'explosion',x,z,(4+15*k)*transfer,(2+6*k)*transfer,2+k*4*transfer);
    });
  }
  // Native falling rigid bodies are tested in their own local space. A
  // broad bounding sphere alone would hit people under an open staircase.
  overlaps(p,b){
    const q=local(b,p.x,p.y+.9,p.z,this._point),x=q[0]*U,y=q[1]*U,z=q[2]*U;
    if(distance2(b.bounds,x,y,z)>sq(1.18*U))return false;
    const t=b.r;
    for(const a of b.runs){
      if(distance2(a,x,y,z)>sq(1.17*U))continue;
      if(distance2(a,x,y,z)<sq(.42*U))return true;
      for(const dy of [-.58,.57]){
        if(distance2(a,x+t[1]*dy*U,y+t[4]*dy*U,z+t[7]*dy*U)<sq(.36*U))return true;
      }
    }
    return false;
  }
  collision(b){
    const h=b.hit;
    if(!h||h.speed<1.85||h.y>7||b.kg<32||h.fatigue||!Number.isFinite(h.x+h.y+h.z+h.speed))return;
    const car=vehicleBody(b,this.env),tower=!car&&isStructure(b);
    const reach=clamp(.76+Math.sqrt(b.kg)*h.speed*.00156,.94,tower?7.4:3.2);
    const name=car?'vehicle':tower?'collapse':'debris';
    this.nearby(h.x,h.z,reach+3,p=>{
      if(this.time<p.immune||p.state===P.SHELTER)return;
      const d=Math.hypot(p.x-h.x,Math.max(0,Math.abs(p.y+.77-h.y)-.73),p.z-h.z);
      if(d>reach){
        if(tower||car)this.frighten(p,h.x,h.z,4,true);
        return;
      }
      // This is the secondary street impulse. The actual moving body is
      // checked independently in moving(), even behind a standing screen.
      const cover=screens(this.field,p,h.x,h.y+.18,h.z);
      if(cover===3){this.frighten(p,h.x,h.z,3.1,true);return;}
      const push=clamp((.27+.62*(1-d/reach))*h.speed,1.8,12)*(1-cover*.23);
      this.launch(p,name,h.x,h.z,push,.69+push*.33,tower?5.4:2.9);
    });
  }
  moving(){
    const phase=this.s.f%3;
    this.life.cars.length=0;
    for(const b of this.s.moves.all){
      if(b.street&&b.vehicle&&Math.abs(b.vy)<2)this.life.cars.push(b);
      if(b.sleep||b.kg<40||b.y-b.radius>Math.max(4,5.2-b.vy*LOOK_AHEAD))continue;
      const v2=b.vx*b.vx+b.vz*b.vz+b.vy*b.vy;
      if(v2<MOVING_SPEED2)continue;
      const car=vehicleBody(b,this.env);
      const before=this.motion.before(b);
      if(!before&&!car&&b.id%3!==phase)continue;
      const tower=!car&&isStructure(b);
      const ahead=tower&&b.kg>=850&&b.vy< -1.05;
      if(!ahead&&b.y-b.radius>4)continue;
      // Keep slow chips out of the broad phase. Fast debris with the
      // momentum of a 280 kg piece at 10 m/s can cross a prone person
      // between two ticks even when it is below the old mass cutoff.
      const light=!car&&!tower&&b.kg<280;
      if(light&&b.kg*b.kg*v2<2800*2800)continue;
      const range=Math.min(b.radius+1.4,42);
      const span=before?Math.hypot(b.x-before.x,b.y-before.y,b.z-before.z):0;
      const street=car&&b.street&&Math.abs(b.vy)<2;
      const v=Math.sqrt(v2);
      this.nearby(b.x,b.z,range+Math.max(span,car||ahead?Math.min(14,LOOK_AHEAD*v):2),p=>{
        if(p.state===P.SHELTER||this.time<p.immune)return;
        const prone=p.state>=P.AIR;
        const d=Math.hypot(p.x-b.x,p.z-b.z,p.y+.85-b.y);
        if(!prone&&car&&Math.abs(p.y+.85-b.y)<2.3){
          // A passing taxi shouldn't panic an entire sidewalk. Look at
          // where the person and the car will meet in the next 0.85 s.
          const vx=b.vx-p.speed*Math.sin(p.yaw),vz=b.vz-p.speed*Math.cos(p.yaw);
          const x=p.x-b.x,z=p.z-b.z,t=(x*vx+z*vz)/Math.max(.01,vx*vx+vz*vz);
          const danger=street?1.64:Math.min(4.3,b.radius+.45);
          if(t>0&&t<.85&&sq(x-t*vx)+sq(z-t*vz)<sq(danger)){
            this.frighten(p,b.x+b.vx*t,b.z+b.vz*t,2.3,true);
          }
        }
        const hit=prone?d<=range+span+.35&&fallenHit(p,this.time,b,before):
          d<=range&&this.overlaps(p,b)||before&&d<=range+span&&crossedPerson(p,b,before);
        if(!hit){
          if(ahead&&p.state<=P.WAIT&&((this.s.f+p.id)&3)===0){
            const t=overheadRisk(b,p,this.field,this._point,this._tip);
            if(t<=LOOK_AHEAD){
              this.frighten(p,b.x+b.vx*t,b.z+b.vz*t,3.9);
              this.roofWarnings++;
            }
          }
          return;
        }
        // A fast body can overlap several capsules for many ticks.
        // Count one continuous contact. A distinct moving body can
        // produce a second strike after the short recovery interval.
        let recent=this.lastBody.get(b);
        if(!recent){recent=new Map();this.lastBody.set(b,recent);}
        const last=recent.get(p.id);
        recent.set(p.id,this.time);
        if(last!=null&&this.time-last<1.12)return;
        const impact=light?v*b.kg/280:v;
        this.launch(p,car?'vehicle':tower?'collapse':'debris',b.x-b.vx*.24,b.z-b.vz*.24,
          clamp(.48*impact,2.1,16),clamp(impact*.26,.83,7.1),car?3.8:tower?6.2:2.6);
      });
    }
  }
  // Choose the next connected piece of sidewalk. Carry momentum through
  // intersections, take crosswalks, and steer away from a fresh threat.
  choose(p,flee){
    const net=this.net;
    let k=net.index(p.x,p.z);
    if(!net.links[k])k=net.closest(p.x,p.z,3);
    if(k<0)return false;
    p.cell=k;
    if(p.goal>=0&&Math.hypot(p.x-net.X(p.goal),p.z-net.Z(p.goal))>.5)return true;
    const face=flee?escapeBearing(p,this.plan,this.time):p.heading;
    const wantX=Math.sin(face),wantZ=Math.cos(face);
    const x=Math.sin(p.yaw),z=Math.cos(p.yaw);
    let best=-Infinity,goal=-1,denied=-Infinity;
    for(let i=0;i<8;i++){
      if(!(net.links[k]&(1<<i)))continue;
      const cell=k+net.delta[i];
      if(!net.score[cell])continue;
      if(cell===p.blockedGoal&&p.holdRoute>this.time)continue;
      const u=dx[i]*(i%2?.7071:1),v=dz[i]*(i%2?.7071:1);
      const along=wantX*u+wantZ*v,forward=x*u+z*v;
      const nextX=net.X(cell),nextZ=net.Z(cell);
      const distance=Math.hypot(nextX-p.x,nextZ-p.z);
      if(distance<.3)continue;
      const crossing=net.kind[cell]===1&&net.kind[k]!==1;
      if(crossing&&!flee&&!p.crossing&&net.kind[k]!==1)continue;
      const score=along*(flee?8.5:2.25)+forward*(flee?1.8:3.13)+
        net.score[cell]*(flee?.22:.61)-(cell===p.from?4:0)+this.random()*1.39-
        (crossing&&!flee?1.55:0)+(!flee&&cell===p.arrow?18:0);
      if(score<best)continue;
      // Revised road cells may contain holes, shifted walls or vehicles.
      const floor=nearRoad(this.field,nextX,nextZ,p);
      if(floor<p.y-1.14||floor>p.y+STEP_UP)continue;
      const hit=this.field.ray(p.x,p.y+.94,p.z,(nextX-p.x)/distance,0,(nextZ-p.z)/distance,distance+.15);
      if(hit)continue;
      if(!this.clear(nextX,floor,nextZ))continue;
      if(this.obstacles.blocks(p,nextX,floor,nextZ)){denied=score;continue;}
      best=score;goal=cell;
    }
    p.from=k;p.goal=goal;
    if(goal>=0&&(denied>best||p.holdRoute>this.time)&&this.time>=p.detourAt){
      this.detours++;p.detourAt=this.time+.72;
    }
    if(goal>=0&&!flee)p.heading=Math.atan2(net.X(goal)-p.x,net.Z(goal)-p.z);
    return goal>=0;
  }
  clear(x,y,z){
    // Chest clearance across the path matters too, particularly when
    // turning beside a parked car or moving around a lamppost.
    return !this.field.ray(x-.224,y+1,z,1,0,0,.448)&&
           !this.field.ray(x,y+1,z-.224,0,0,1,.448);
  }
  walk(p,dt,giant){
    if(p.state===P.SHELTER)return;
    const now=this.time;
    if(giant&&sq(giant.x-p.x)+sq(giant.z-p.z)<sq(72+25*p.phase)){
      this.frighten(p,giant.x,giant.z,3.2+p.phase,true);
      if(now>=p.reroute){p.reroute=now+.65;p.goal=-1;}
    }
    if(p.hop){takeStepOff(this,p);return;}
    if(p.state===P.ALERT||p.state===P.WAIT){
      if(p.state===P.WAIT?this.life.wait(p):now<p.until){
        p.yaw=lerpAngle(p.yaw,p.attention,dt*4);
        p.speed=0;p.run=0;p.startle=p.state===P.ALERT?.92:.01;return;
      }
      this.set(p,p.scared>now?P.FLEE:P.WALK,0);
    }
    if(p.state===P.FLEE&&p.scared<=now){
      p.heading=p.yaw;p.waitAt=now+4+p.phase*9;this.set(p,P.WALK,0);
    }
    const flee=p.state===P.FLEE;
    if(p.y>.34&&now>=p.hopCheck){
      p.hopCheck=now+.41;
      if((p.hop=planDescent(this,p))){
        this.life.release(p,true);
        p.goal=-1;p.localGoal=null;p.speed=p.run=p.hopT=0;
        takeStepOff(this,p);return;
      }
    }
    if(!flee&&this.life.update(p))return;
    if(!flee&&!p.trip&&now>=p.waitAt&&this.net.kind[this.net.index(p.x,p.z)]!==1){
      if(this.life.talk(p))return;
      p.attention=p.yaw+(this.random()-.5)*2.2;
      p.waitAt=now+9+14*this.random();this.set(p,P.WAIT,.85+this.random()*2.15);
      return;
    }
    if(p.localGoal&&(!flee&&p.y>=-.01||now>p.localGoal.until||
      Math.hypot(p.localGoal.x-p.x,p.localGoal.z-p.z)<.34))p.localGoal=null;
    let path=p.localGoal||this.choose(p,flee);
    if(sq(p.x-p.anchorX)+sq(p.z-p.anchorZ)>.72*.72){
      p.anchorX=p.x;p.anchorZ=p.z;p.progressAt=now;
    }
    const stalled=flee&&now-p.progressAt>.67;
    if(now>=p.nextProbe&&!p.localGoal&&((!path&&p.y<-.04)||stalled)){
      p.nextProbe=now+.48;
      const alternative=shortPath(this,p);
      if(alternative){
        p.localGoal=path=alternative;p.goal=-1;this.shortcuts++;
      }
    }
    if(!path){
      p.heading+=1.67;p.speed=0;p.startle=flee?.6:.1;
      if(!flee&&now-p.stopped>.85){p.stopped=now;p.attention=p.yaw;this.set(p,P.WAIT,.33);}
      return;
    }
    const net=this.net,x=(p.localGoal?.x??net.X(p.goal))-p.x,z=(p.localGoal?.z??net.Z(p.goal))-p.z;
    const d=Math.max(.01,Math.hypot(x,z));
    let u=x/d,v=z/d,neighbours=null;
    this.nearby(p.x,p.z,1.24,o=>{
      if(o===p||o.state>=P.AIR||Math.abs(o.y-p.y)>1.4)return;
      const dx=p.x-o.x,dz=p.z-o.z;
      const l=Math.max(.025,Math.hypot(dx,dz));
      if(l<.81)(neighbours??=[]).push(o);
      const a=(1.24-l)/l;
      // Pass on the right instead of remaining in a head-on deadlock.
      u+=(dx*.81-dz*.61)*a;v+=(dz*.81+dx*.61)*a;
    });
    const dir=Math.atan2(u,v);
    p.yaw=lerpAngle(p.yaw,dir,(flee?7.6:4.1)*dt);
    if(p.localGoal&&Math.abs(angle(p.yaw-dir))>.005){
      // Turn in the small free pocket before following a measured
      // escape corridor. An arc to that corridor may intersect a post.
      p.speed=0;return;
    }
    const target=(flee?3.7+p.phase*1.34:p.crossing?Math.max(1.6,p.pace*1.22):p.pace)*(.16+.84*Math.max(0,Math.cos(p.yaw-dir)));
    p.speed+=clamp(target-p.speed,-dt*9,dt*(flee?8:4));
    p.run+=clamp((flee?1:0)-p.run,-dt*4,dt*5);
    p.startle=Math.max(0,p.startle-dt*2.2);
    let ds=Math.min(d,p.speed*dt),si=Math.sin(p.yaw),co=Math.cos(p.yaw);
    let nx=p.x+si*ds,nz=p.z+co*ds;
    if(neighbours){
      // Remove the component of motion that would take two torsos into
      // the same space. Walking, waiting and fleeing use the same test.
      for(const o of neighbours){
        const x=p.x-o.x,z=p.z-o.z,r=Math.hypot(x,z);
        if(r<.0001)continue;
        const gap=(flee?.196:.231)*(p.scale+o.scale);
        const approach=(x*(nx-p.x)+z*(nz-p.z))/r;
        const push=Math.min(.047,gap-r)-approach;
        if(push>0){nx+=x*push/r;nz+=z*push/r;}
      }
      ds=Math.hypot(nx-p.x,nz-p.z);
      if(ds<.0001){p.speed=0;return;}
      si=(nx-p.x)/ds;co=(nz-p.z)/ds;
      p.speed=Math.min(p.speed,ds/dt+.18);
    }
    const floor=nearRoad(this.field,nx,nz,p);
    const block=this.field.ray(p.x,p.y+.97,p.z,si,0,co,ds+.26);
    if(!block&&floor<=p.y+STEP_UP&&floor>=p.y-1.27&&this.obstacles.blocks(p,nx,floor,nz)){
      // A body may have settled after this route was chosen. Avoid the
      // old destination for one turning interval, then allow it again.
      p.blockedGoal=p.goal;p.holdRoute=now+.61;
      p.speed=0;p.goal=-1;p.localGoal=null;p.heading+=1.91;
      return;
    }
    if(block||floor>p.y+STEP_UP||floor<p.y-1.27||!this.clear(nx,floor,nz)){
      if(floor<p.y-1.27&&nearRoad(this.field,p.x,p.z,p)<p.y-1.27){
        this.launch(p,'fall',p.x-si,p.z-co,1.2,.05,1.8);return;
      }
      p.speed=0;
      if(flee&&Math.abs(angle(p.yaw-dir))>.18){
        p.yaw=lerpAngle(p.yaw,dir,dt*4);return;
      }
      p.goal=-1;p.localGoal=null;p.heading+=1.91;p.yaw+=.35;return;
    }
    p.x=nx;p.z=nz;p.y=floor;p.cycle=(p.cycle+ds/((1.423+.825*p.run)*p.scale))%1;
  }
  fall(p,dt){
    const d=Math.hypot(p.vx,p.vz);
    // The animated rig turns about its hips. At the start of flight the
    // head is highest. Later, the horizontal body is less than a metre high.
    const t=this.time-p.started,from=p.launchRoll||0;
    const roll=from+ease(t/.4)*(Math.PI*.5-from);
    if(from>.1)p.fallYaw=lerpAngle(p.fallYaw,p.fallTarget??p.fallYaw,dt*3.5);
    const height=(.79+1.14*Math.cos(roll))*p.scale;
    if(d>.05){
      const u=p.vx/d,v=p.vz/d,reach=d*dt+.19;
      const probe=h=>this.field.ray(p.x,p.y+h,p.z,u,0,v,reach,false);
      const hit=probe(.51*height)||probe(.25)||probe(height-.085);
      if(hit){
        const dot=p.vx*hit.nx+p.vz*hit.nz;
        if(hit.d<.00001&&!hit.nx&&!hit.nz){p.vx=0;p.vz=0;}
        else{p.vx=(p.vx-1.24*dot*hit.nx)*.5;p.vz=(p.vz-1.24*dot*hit.nz)*.5;}
      }
    }
    p.vy-=17.3*dt;
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    if(!this.plan.contains(p.x,p.z)){p.offMap=true;this.set(p,P.SHELTER,0);return;}
    const floor=supportUnder(this.field,p);
    let rise=p.vy*dt;
    if(rise>0){
      const h=p.y+.245;
      const lid=this.field.ray(p.x,h,p.z,0,1,0,height+rise-.223,false);
      if(lid){
        rise=Math.min(rise,Math.max(0,h+lid.d-height-.022-p.y));
        p.vy=-.18*p.vy;p.vx*=.84;p.vz*=.84;this.overhead++;
      }
    }
    p.vx*=.992;p.vz*=.992;p.y+=rise;
    p.roll=roll;
    const blend=from>.1?ease(t/.26):1;
    p.bank=(1-blend)*(p.launchBank||0)+blend*Math.sin(t*5.4+p.phase)*.5;
    if(p.y<=floor+.03&&p.vy<0||this.time>p.until){
      p.y=floor;p.bank=0;p.roll=Math.PI/2;
      if(p.landing===0&&p.vy< -6.3&&this.time<p.until){
        p.landing++;p.vy=-p.vy*.21;p.vx*=.38;p.vz*=.38;return;
      }
      p.vx=p.vy=p.vz=0;p.startle=.25;
      this.set(p,P.DOWN,p.downFor);
    }
  }
  step(w){
    this.time=w.tick/60;
    const now=this.time,giant=this.env.pose;
    if(w.tick%3===0)this.reindex();
    this.moving();
    this.obstacles.refresh(this.s.moves.all);
    for(const p of this.people){
      if(p.state===P.SHELTER){
        // Keep a pinned figure on the ground as the terrain settles.
        if(!p.offMap&&(w.tick+p.id)%15===0){
          const h=supportUnder(this.field,p);
          p.y=Math.max(p.y-2.3,h);
        }
        continue;
      }
      if(p.state===P.AIR){this.fall(p,1/60);continue;}
      // An alert, queue or blocked route may prevent the usual walking
      // probe from running just as the street drops out under this person.
      if(!p.hop&&p.state<=P.FLEE&&p.groundSeen!==this.env.stats.groundCells&&(w.tick+p.id)%6===0){
        p.groundSeen=this.env.stats.groundCells;
        const floor=supportUnder(this.field,p);
        if(floor<p.y-.65){this.launch(p,'fall',p.x,p.z,.08,.03,1.6,true);continue;}
        if(floor<=p.y+.18)p.y=floor;
      }
      if(p.state===P.DOWN||p.state===P.RECOVER){
        if((w.tick+p.id)%9===0){
          const floor=supportUnder(this.field,p);
          if(floor<p.y-.69){
            this.launch(p,'fall',p.x,p.z,.12,.02,2);continue;
          }
          p.y=floor;
        }
        if(p.state===P.DOWN&&now>=p.until){
          // A pedestrian unable to stand beneath a slab remains sheltered
          // instead of snapping through the obstacle.
          const roof=this.field.ray(p.x,p.y+.32,p.z,0,1,0,1.59);
          if(roof||p.force>=14||p.downFor>=8){
            this.set(p,P.SHELTER,0);this.pinned++;continue;
          }
          if(underRubble(p,this.s.moves.all)){
            if(!p.under){this.heldDown++;p.under=true;}
            p.until=now+.43;continue;
          }
          p.under=false;p.slide=roomToStand(this,p);
          p.yaw=p.fallYaw+Math.PI;this.set(p,P.RECOVER,1.38);p.immune=now+.55;
        }
        if(p.state===P.RECOVER){
          if(p.slide){
            const prev=p.slide,alpha=ease((now-p.started)/.65);
            const x=prev.x+prev.dx*alpha,z=prev.z+prev.dz*alpha;
            if(this.obstacles.blocks(p,x,p.y,z))p.slide=null;
            else{p.x=x;p.z=z;if(alpha===1)p.slide=null;}
          }
          p.roll=Math.PI*.5*(1-ease((now-p.started)/1.38));
          p.startle=.2+.5*Math.sin(p.roll*2);
          if(now>=p.until){
            p.roll=p.bank=0;p.heading=p.yaw;p.goal=-1;
            p.anchorX=p.x;p.anchorZ=p.z;p.progressAt=now;
            p.scared=Math.max(p.scared,now+3.6);this.recovered++;this.set(p,P.FLEE,3.6);
          }
        }
        continue;
      }
      if(p.hop)takeStepOff(this,p);
      else if((w.tick+p.id)%3===0)this.walk(p,.05,giant);
    }
  }
  summary(){
    const zones=Array(9).fill(0),escaping=Array(9).fill(0),states=Array(8).fill(0);
    for(const p of this.people){
      states[p.state]++;
      if(p.state===P.SHELTER)continue;
      const zone=this.plan.sector(p.x,p.z);zones[zone]++;
      if(p.state===P.FLEE||p.state===P.ALERT)escaping[zone]++;
    }
    return {total:this.people.length,present:this.people.length-states[P.SHELTER],
      fleeing:states[P.FLEE]+states[P.ALERT],down:states[P.DOWN]+states[P.AIR],
      initial:this.initial.slice(),zones,escaping,states,hits:{...this.hits},affected:this.totalHit,
      warned:this.alertCount,overhead:this.overhead,roofWarnings:this.roofWarnings,secondary:this.secondary,heldDown:this.heldDown,
      evaded:this.fled,recovered:this.recovered,detours:this.detours,shortcuts:this.shortcuts,descents:this.descents,
      lastHit:this.lastHit,routines:this.life.summary()};
  }
  pack(){
    const data=new Float32Array(this.people.length*PERSON_ROW);
    for(const p of this.people)writePerson(data,p.id*PERSON_ROW,p,this.time);
    return {tick:this.s.f,data};
  }
}
