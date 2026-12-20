// node runtime/test_trips.mjs  |  local, fixed-tick city solver
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {PERSON as P,DO,PERSON_ROW} from './colossus/peopleState.mjs';
import {samplePerson,packPose,stride} from './colossus/peoplePose.mjs';
import {excavate} from './colossus/terrain.mjs';
const twin=communityGames.find(g=>g.id===100);
let count=0;
const test=(name,val,info={})=>{assert.ok(val,name+' '+JSON.stringify(info));console.log('[PASS]',name,JSON.stringify(info));count++;};
const fresh=g=>new World(withColossus(g));
function run(w,n){
  for(let i=0;i<n;i++){w.step();if(w.tick%6===0){w.snapshot();w.solver.effects.length=0;}}
}
function ordinary(g){
  const w=fresh(g),c=w.state.colossus.crowd,n=c.net,l=c.life,label=c.plan.name;
  for(const tool of [20,13])w.act({tool,owner:1,tick:1,seed:31315,x:0,y:0,z:0});
  const services=l.places.filter(t=>!!t.node);
  test(label+' trips use real intact shops and stations',services.length>12&&services.every(t=>t.node.installation&&n.kind[t.k]>1&&!t.node.loose),{count:services.length});
  test(label+' zebra stripes connect two pavement cells with a road between',Number.isInteger(l.crossings)&&l.crossings>12&&l.places.filter(t=>t.goal>=0).every(t=>n.kind[t.k]>1&&n.kind[t.goal]>1&&n.kind[t.k+t.hop]===1),{crossings:l.crossings});
  let blocked=0,bad=0,seen=new Set(),cross=0,overlaps=0;
  for(let i=0;i<160;i++){
    run(w,15);
    for(const p of c.people){
      if(p.routine||p.meet)seen.add(p.routine);
      if(p.trip&&p.trip.reserved!==p.id)bad++;
      if(p.routine===DO.CHAT&&(!p.meet||Math.hypot(p.x-p.meet.x,p.z-p.meet.z)>3.3))bad++;
      if(p.crossing&&n.kind[n.index(p.x,p.z)]===1)cross++;
      if(!c.clear(p.x,p.y,p.z))blocked++;
      c.nearby(p.x,p.z,.27,o=>{if(o.id>p.id&&Math.abs(o.y-p.y)<.57)overlaps++});
    }
  }
  const h=l.summary();
  test(label+' residents talk, visit the counter and complete crossings in 40 s',
    h.talk>0&&h.market>0&&h.curb>0&&h.crossed>0&&cross>0&&seen.has(DO.SHOP)&&seen.has(DO.CHAT),h);
  test(label+' forty seconds with no trip ownership errors, overlaps or wall penetration',!bad&&!blocked&&!overlaps,{bad,blocked,overlaps});
  test(label+' ordinary city traffic has no injury, free fall, or damaged material',c.totalHit===0&&w.stats().diff===0&&w.stats().removed===0,{hits:c.hits,diff:w.stats().diff});
  return h;
}
const one=ordinary(aftershock),two=ordinary(twin);
test('Real public transport stops attract waiting passengers',one.station+two.station>0);
function routines(){
  const w=fresh(aftershock),c=w.state.colossus.crowd,l=c.life,s=w.solver;
  const p=c.people.find(p=>p.meet),partner=p.meet;
  c.warn(p.x,p.z,4);
  test('Blast warning immediately interrupts both sides of a conversation',p.state===P.ALERT&&partner.state===P.ALERT&&!p.meet&&!partner.meet&&p.routine===DO.IDLE);
  const t=l.places.find(v=>v.kind===DO.BUS),net=c.net;
  const customer=c.people.find(u=>u.id>27&&!u.meet);
  Object.assign(customer,{x:net.X(t.k),z:net.Z(t.k),y:net.level[t.k],state:P.WALK,trip:t,goal:-1,timeout:20});t.reserved=customer.id;
  l.update(customer);
  test('Bus stop wait is bound to a real installation',customer.state===P.WAIT&&customer.routine===DO.BUS);
  s.unpin(t.node);s.add([{kind:'rubble',runs:t.node.runs,seat:0,bay:-1}]);
  const busy=l.wait(customer);
  test('Destroyed stop immediately frees its reservation',!busy&&t.reserved===-1&&!customer.trip&&!customer.routine&&w.stats().diff===0);
  const zebra=l.places.find(t=>t.kind===DO.LOOK),pos={x:net.X(zebra.k),z:net.Z(zebra.k),y:net.level[zebra.k],pace:1.6};
  const dx=zebra.x-pos.x,dz=zebra.z-pos.z,len=Math.hypot(dx,dz);
  const car={x:pos.x+dx*.5-dz*2,z:pos.z+dz*.5+dx*2,y:.6,vx:dz*8/len,vz:-dx*8/len};
  l.cars.push(car);
  test('A moving car due to intersect the route prevents crossing',!l.clear(pos,zebra),{distance:len});
  car.vx*=-1;car.vz*=-1;
  test('A receding vehicle clears the route',l.clear(pos,zebra));
}
routines();
function ground(){
 const w=fresh(twin),q=w.state.colossus,c=q.crowd;
 const p=c.people[0];
 Object.assign(p,{state:P.WAIT,until:32,speed:0,routine:DO.IDLE,meet:null,goal:-1});
 q.stats.groundCells+=excavate(w.solver,q.roads,{x:p.x,z:p.z,rx:2.5,depth:2.8});
 run(w,6);
 test('A stationary pedestrian falls when the pavement is removed',p.state===P.AIR&&c.hits.fall>0&&w.stats().diff===0,{hits:c.hits.fall});
}
ground();
function motion(){
 const w=fresh(aftershock),c=w.state.colossus.crowd;
 const d=c.pack().data,m=new Float32Array(stride),poses=[];
 for(let j=1;j<=5;j++){
   d[10]=j===5?P.ALERT:P.WAIT;d[12]=j===5?0:j;d[14]=.335;
   const p=samplePerson({},d,0,1,61,true);
   packPose(m,0,p,1.2);
   assert.ok(m.every(Number.isFinite));
   for(const side of [0,1]){
     const i=(8+2*side)*16;
     for(let k=0;k<3;k++)assert.ok(Math.abs(m[i+28+k]-(m[i+12+k]-.307*m[i+4+k]))<1e-5);
   }
   poses.push(m.slice(16,32).join(','));
 }
 test('All four gestures and the protective reflex have separate head frames and attached elbows',new Set(poses).size===5);
 test('Crowd wire layout is unchanged',d.length===c.people.length*16&&PERSON_ROW===16);
}
motion();
console.log('Trip checks passed:',count);
