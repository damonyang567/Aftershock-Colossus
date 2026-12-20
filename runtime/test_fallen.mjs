// Fallen contacts use the visible rig and actual moving parts of the world.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {PERSON as P,PERSON_ROW} from './colossus/peopleState.mjs';
import {samplePerson,packPose,stride} from './colossus/peoplePose.mjs';
import {fallenProbes,underRubble} from './colossus/fallenContact.mjs';
const twin=communityGames.find(g=>g.id===100);
const fresh=()=>new World(withColossus(twin));
let total=0;
const check=(label,ok,detail={})=>{
  assert.ok(ok,label+' '+JSON.stringify(detail));total++;console.log('[PASS]',label,JSON.stringify(detail));
};
function prone(c,i,z,x=0){
  const p=c.people[i];
  Object.assign(p,{x,y:0,z,until:45,started:-.8,state:P.DOWN,immune:0,goal:-1,from:-1,hit:true,
    scared:0,speed:0,scale:1,roll:Math.PI/2,bank:0,fallYaw:Math.PI/2,force:4,downFor:2,run:0});
  c.reindex();
  return p;
}
function panel(w,name,width,y,z,speed=64){
  assert.ok(w.place(name,new Model().box([-width,y,z-.1],[width,y+.26,z+.1],1),{mode:'free',velocity:[0,0,speed]}));
  return w.solver.moves.all.find(v=>v.units.some(u=>u.object===name));
}
function slide(width,y,mode){
  const w=fresh(),c=w.state.colossus.crowd,zs=[18.95,19.54,20.06,20.60,21.63,22.84];
  const line=zs.map((z,i)=>prone(c,i,z));
  const side=prone(c,7,21.7,width+1.4);
  if(mode==='rising')for(const p of line){
    p.state=P.RECOVER;p.started=-1.15;p.roll=.12;
  }
  const tall=prone(c,6,20.06);
  tall.hit=false;tall.roll=0;tall.state=P.WAIT;tall.started=0;
  const b=panel(w,'sliding beam',width,y,17.4);
  const mass=b.kg;
  if(mode==='car')w.state.colossus.thrownCars.add(b);
  const label=mode+' / '+mass.toFixed(0)+' kg';
  const trace=[];
  for(let i=0;i<9;i++){
    w.step();trace.push(line.map(p=>p.state).join(''));
    for(const [k,p] of line.entries())if(p.state===P.AIR){
      assert.ok(b.z>=zs[k]-.55,'No premature contact');
      if(mode!=='rising')assert.ok(p.roll>=1.56,'Keep the prone angle');
    }
  }
  const hit=line.filter(v=>v.state===P.AIR).length;
  const count=c.hits[mode==='car'?'vehicle':'debris'];
  check(label+' distinguishes pass-through from impact',hit===(mode==='high'?0:6)&&tall.hit&&side.state===P.DOWN,{hit,trace});
  check(label+' registers each person once',count===hit+1&&c.secondary===hit,{count,secondary:c.secondary});
  check(label+' remains valid after swept motion',!w.stats().diff&&c.pack().data.every(Number.isFinite));
}
slide(.71,.186,'low');
slide(1.85,.186,'low');
slide(1.85,.96,'high');
slide(1.85,.96,'rising');
slide(1.85,.186,'car');
function clearance(){
  const w=fresh(),c=w.state.colossus.crowd,p=prone(c,0,20);
  const b=panel(w,'passing canopy',1.1,1.19,20,11.5);
  p.until=0;
  check('A temporary overhead body occupies the recovery volume',underRubble(p,[b]));
  w.step();
  check('Delay standing while the opening is covered',p.state===P.DOWN&&c.heldDown===1,{state:p.state,delayed:c.heldDown});
  for(let i=0;i<35;i++)w.step();
  check('Resume standing once the opening clears',!underRubble(p,[b])&&p.state===P.RECOVER,{z:b.z,state:p.state});
  for(let i=0;i<88;i++)w.step();
  check('Recovered once, no phantom impact',c.recovered===1&&p.roll===0&&!c.hits.debris,{recovered:c.recovered,extra:c.hits.debris});
}
clearance();
function articulation(){
  const w=fresh(),c=w.state.colossus.crowd,p=prone(c,5,20);
  const m=new Float32Array(stride);
  let diff=0,samples=0;
  for(const st of [P.AIR,P.DOWN,P.RECOVER])for(let j=0;j<81;j++){
    c.time=j/60;p.state=st;p.roll=j*Math.PI/160;p.scale=.92+.15*j/80;
    p.bank=st===P.AIR?.4*Math.cos(j*.71):0;p.fallYaw=j*.16;p.started=0;
    const model=samplePerson({},c.pack().data,p.id*PERSON_ROW,1,j,true);packPose(m,0,model,c.time);
    const probes=fallenProbes(p,c.time);
    for(const [k,joint] of [[1,0],[2,1],[3,3],[4,6],[7,4],[8,7]]){
      const t=joint*16,g=k*4;
      const d=Math.hypot(probes[g]-m[t+12],probes[g+1]-m[t+13],probes[g+2]-m[t+14]);
      const expected=probes[g+3];
      if(k!==1)diff=Math.max(diff,d-expected);
      assert.ok(probes[g+1]>=p.y-.2&&probes[g+1]<=p.y+2.25);
      samples++;
    }
  }
  check('Head, knees and ankles lie inside their contact spheres',diff<.001,{samples,diff});
  prone(c,5,20);
  p.force=16;p.downFor=8.5;
  const f=p.fallYaw;
  c.foot({x:0,y:0,z:19.5,dx:0,alt:true});
  check('Second impact preserves body orientation and earlier severity',p.state===P.AIR&&p.roll===Math.PI/2&&p.force>=16&&p.fallYaw===f&&p.downFor>=8.5);
  c.time+=1/60;c.fall(p,1/60);
  check('No rising pop in the following tick',p.roll>1.56&&Math.abs(p.fallYaw-f)<.07&&p.y>0,{roll:p.roll,turn:p.fallYaw-f});
  prone(c,1,25);
  c.sweep([{p:[0,1.31,25],r:.25}],{x:0,z:25,run:true});
  check('A passing limb clears the air above a fallen walker',c.people[1].state===P.DOWN);
  const head=fallenProbes(c.people[1],c.time).slice(8,11);
  c.sweep([{p:head,r:.1}],{x:0,z:25,run:true});
  check('A limb touching the horizontal pose registers',c.people[1].state===P.AIR&&c.hits.body===1);
}
articulation();
console.log('Fallen checks passed:',total);
