// Reproduce a non-injurious landing on top of each real parked car.
// This does not seed people on car roofs during normal gameplay.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {PERSON as P,PERSON_ROW,writePerson} from './colossus/peopleState.mjs';
import {planDescent,takeStepOff} from './colossus/stepOff.mjs';
import {samplePerson,packPose,stride} from './colossus/peoplePose.mjs';
const twin=communityGames.find(g=>g.id===100);
let tests=0;
function check(label,v,detail={}){
  assert.ok(v,label+' '+JSON.stringify(detail));tests++;console.log('[PASS]',label,JSON.stringify(detail));
}
function site(game=twin){
  const w=new World(withColossus(game)),s=w.solver,c=w.state.colossus.crowd;
  const spots=s.nodes.filter(n=>n.parked).flatMap(n=>{
    const b=n.bounds,x=(b[0]+b[3])/160,z=(b[2]+b[5])/160;
    const h=s.field.ray(x,2,z,0,-1,0,2,false);
    return h?.owner===n?[{x,y:2-h.d,z}]:[];
  });
  for(const o of c.people.slice(1)){o.state=P.SHELTER;o.offMap=true;}
  const start={...c.people[0]},p=c.people[0];
  function reset(q=spots[0],a=0){
    c.time=0;
    Object.assign(p,start,q,{state:P.FLEE,scared:99,heading:a,yaw:a,goal:-1,from:-1,hit:false,
      started:0,anchorX:q.x,anchorZ:q.z,vxThreat:q.x-6*Math.sin(a),vzThreat:q.z-6*Math.cos(a)});
    c.reindex();
  }
  reset();return {w,s,c,p,reset,spots};
}
for(const game of [twin,aftershock]){
  const {c,p,s,spots,reset}=site(game);
  let stuck=0,lost=0,peak=0,foot=0,joints=0,launch=0,bad=0,cases=0;
  const d=new Float32Array(PERSON_ROW),m=new Float32Array(stride),a={};
  for(const [scale,hz] of [[1,20],[.92,60],[1.07,60]])for(const q of spots)for(let j=0;j<4;j++){
    reset(q,j*Math.PI/2);p.scale=scale;cases++;
    let landed=false;
    for(let i=1;i<=hz*2.25;i++){
      c.time=i/hz;c.walk(p,1/hz,null);
      if(p.state>=P.AIR||p.hit){launch++;break;}
      if(!c.clear(p.x,p.y,p.z)||!Number.isFinite(p.y))bad++;
      peak=Math.max(peak,p.y-q.y);
      const h=s.field.ray(p.x,p.y+.09,p.z,0,-1,0,20,false);
      if(!p.hop&&(!h||h.d>.17))lost++;
      if(cases%23===1){
        writePerson(d,0,p,c.time);samplePerson(a,d,0,1,i,true);packPose(m,0,a,c.time);
        assert.ok(m.every(Number.isFinite));
        assert.equal(a.bank,0);
        assert.ok(Math.abs(a.hopT-p.hopT)<.00001);
        for(const b of [2,3,5,6,8,10]){
          const j=b*16+12;
          const len=Math.hypot(m[j+16]-m[j],m[j+17]-m[j+1],m[j+18]-m[j+2]);
          joints=Math.max(joints,Math.abs(len-(b<8?.438:.307)*p.scale));
        }
        if(p.hopT<=.17||p.hopT>=.81)
          foot=Math.max(foot,Math.abs(Math.min(m[77],m[125])-.078*p.scale-p.y));
      }
      if(!p.hop&&h?.owner?.kind==='road'&&Math.hypot(q.x-p.x,q.z-p.z)>.95){landed=true;break;}
    }
    if(!landed){stuck++;console.warn('miss',q,j,hz,scale,p.state,p.x,p.y,p.z,p.hopT,c.hits.fall);}
  }
  const name='City '+game.id+' ';
  check(name+'four bearings and three scales on every parked car',
    spots.length===(game.id===100?101:200)&&!stuck&&cases===c.descents,{spots:spots.length,cases,stuck});
  check(name+'voluntary descent has no impulse, floating or penetration',!(launch+lost+bad+c.totalHit),{launch,lost,bad});
  check(name+'ballistic apex is above the car',peak>.18&&peak<.82,{peak});
  check(name+'hands, elbows and knees remain linked',joints<.00008,{joints});
  check(name+'soles stay anchored during compression',foot<.00008,{foot});
}
{
  const {c,p,w,reset}=site();
  const target=planDescent(c,p);
  const {x,y,z,endX,endZ}=target;
  function box(key,a,b){
    assert.ok(w.place(key,new Model().box(a,b,1),{mode:'free'}));
    const body=w.solver.moves.all.find(b=>b.units.some(u=>u.object===key));
    body.sleep=true;return body;
  }
  const wall=box('blocked exit',[endX-.45,.36,endZ-.45],[endX+.45,2.67,endZ+.45]);
  c.obstacles.refresh([wall]);
  const detour=planDescent(c,p);
  check('A wall across the preferred landing forces a new route',
    detour&&Math.hypot(detour.endX-endX,detour.endZ-endZ)>.65);
  const lid=box('low overhang',[x-1.01,y+1.84,z-1.01],[x+1.01,y+2.08,z+1.01]);
  c.obstacles.refresh([lid]);
  check('Low overhead clearance rules out a jump',!planDescent(c,p));
  c.obstacles.refresh([]);
  p.hop=planDescent(c,p);
  c.obstacles.refresh([wall]);
  c.time=.05;takeStepOff(c,p);
  check('A new obstruction during takeoff cancels safely',!p.hop&&!p.hit&&p.y===y);
  c.obstacles.refresh([]);
  const o=c.people[1];o.state=P.FLEE;o.x=x;o.z=z;o.y=y;o.hop=target;c.reindex();
  const both=planDescent(c,p);
  check('Two jumpers do not choose the same landing',both&&Math.hypot(both.endX-endX,both.endZ-endZ)>.7);
  o.state=P.SHELTER;
  for(const cause of ['stomp','wave','body','explosion']){
    reset();c.walk(p,.05,null);
    c.time=p.hop.depart+p.hop.duration*.36;takeStepOff(c,p);c.reindex();
    if(cause==='stomp')c.foot({x:p.x,y:0,z:p.z,dx:0,alt:true});
    else if(cause==='wave'){c.beginBlast(p.x,0,p.z);c.wave(12);}
    else if(cause==='body')c.sweep([{p:[p.x,p.y+.8,p.z],r:.5}],{x:p.x,z:p.z,run:true});
    else c.explosion(p.x,p.y+1,p.z,6);
    check(cause+' interrupts voluntary movement',!p.hop&&p.state===P.AIR&&c.hits[cause]===1&&p.hopT===0);
  }
  reset({x:0,y:0,z:18});
  check('No car present on an ordinary street',!planDescent(c,p));
}
{
  // A real landing from the second multi-burst trial. The upper glass
  // starts just 16 mm behind the foot and is 187.5 mm higher.
  const {c,p,reset}=site();
  const q={x:-130.16708090458286,y:1.0125,z:17.359103596278647};
  for(const dir of [Math.PI/2+.39,Math.PI/2,0]){
    reset(q,dir);p.scale=1.029;
    const start=c.descents;
    let dz=0;
    for(let i=1;i<=110;i++){
      c.time=i/60;c.walk(p,1/60,null);
      if(p.hop)dz=p.hop.dz;
      if(p.state>=P.AIR||!p.hop)break;
    }
    check('Glass lip permits withdrawal but not entry through the glass',
      !p.hit&&p.y<.3&&dz<=.00001&&c.descents===start+1,{direction:dir,dz});
  }
}
{
  const {c,p,s}=site();c.walk(p,.05,null);s.unpin(p.hop.source);
  c.time=.06;takeStepOff(c,p);
  check('Support lost before takeoff triggers a fall',!p.hop&&p.state===P.AIR&&c.hits.fall===1);
}
{
  const {c,p,w}=site();
  let peak=0;
  for(let i=0;i<104;i++){
    w.state.colossus.stats.groundCells++;w.step();peak=Math.max(peak,p.hopT);
  }
  check('Unrelated crater edits do not interrupt an airborne step',
    peak>.9&&c.descents===1&&c.hits.fall===0&&!p.hop&&p.state===P.FLEE&&!w.stats().diff,{peak});
}
console.log('Car roof descent checks passed:',tests);
