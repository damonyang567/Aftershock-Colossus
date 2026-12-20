// Reproducible probes against the street solver and its actual rig.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {PERSON as P} from './colossus/peopleState.mjs';
import {samplePerson,packPose,stride} from './colossus/peoplePose.mjs';
import {overheadRisk,LOOK_AHEAD} from './colossus/fallRisk.mjs';
import {U} from '../aftershock-src/solid/runs.js';
const twin=communityGames.find(g=>g.id===100);
let passed=0;
function check(label,value,details={}){
  assert.ok(value,label+' '+JSON.stringify(details));
  console.log('[PASS]',label,JSON.stringify(details));passed++;
}
const fresh=()=>new World(withColossus(twin));
function launchUnderCover(){
  const w=fresh(),c=w.state.colossus.crowd;
  const p=c.people[0],m=new Float32Array(stride);
  assert.ok(w.place('canopy',new Model().box([-4,2.35,16],[4,2.55,24],1)));
  assert.ok(w.place('thin side panel',new Model().box([2,.22,16],[2.08,2.27,24],1)));
  function flight(z,vx,vy,scale=1){
    Object.assign(p,{x:0,y:0,z,state:P.WALK,scale,immune:0,hit:false,scared:0});
    c.time=0;
    const before=c.overhead;
    c.launch(p,'wave',-1,z,vx,vy,2,true);p.vx=vx;p.vz=0;
    let high=-100,head=-100,farthest=-100,frames=0;
    for(let j=0;j<240&&p.state===P.AIR;j++){
      c.time=(j+1)/60;c.fall(p,1/60);
      const v=samplePerson({},c.pack().data,0,1,j,true);
      packPose(m,0,v,c.time);
      head=Math.max(head,m[29]+.159*scale);
      high=Math.max(high,p.y);farthest=Math.max(farthest,p.x);
      frames++;
    }
    return {high,head,farthest,frames,end:p.y,down:p.state===P.DOWN,contacts:c.overhead-before};
  }
  const top=flight(20,0,13.85),open=flight(-8,0,13.85);
  check('Canopy stops rising motion under the slab',top.down&&top.high<1&&top.head<=2.35&&top.contacts===1&&top.end<.2,top);
  check('Same impulse in free air keeps its ballistic arc',open.down&&open.high>5&&open.contacts===0,open);
  const angle=flight(20,18,6);
  check('A diagonally launched body stays inside a thin side wall',angle.down&&angle.farthest<1.96&&angle.end<.2,angle);
  let tallest=0;
  for(const size of [.92,1,1.07])for(const speed of [4.8,6,8,10,12,14]){
    const f=flight(20,0,speed,size);
    assert.ok(f.down&&f.end<.2&&f.high<2);
    tallest=Math.max(tallest,f.head);
  }
  check('All eighteen height and speed cases keep the head beneath the roof',tallest<=2.35,{tallest});
  check('Kinematic characters leave the physical stock intact',w.stats().diff===0);
}
function forecast(){
  const w=fresh(),s=w.solver;
  const span=(a,b)=>[a,-.1,-1.8,b,.1,1.8].map(v=>Math.round(v*U));
  const b={x:0,y:5,z:20,vx:0,vy:-5,vz:0,cx:0,cy:0,cz:0,
    bounds:span(-3,3),runs:[span(-3,-.7),span(.7,3)],r:[1,0,0,0,1,0,0,0,1]};
  const p={x:0,y:0,z:20,speed:0,scale:1,yaw:0};
  const when=(x,z=20,change={})=>overheadRisk(b,{...p,x,z,...change},s.field);
  const direct=when(1.5);
  check('An opening between two falling beams is safe',!isFinite(when(0))&&direct>0&&direct<LOOK_AHEAD,{direct});
  check('A walker leaving the fall path need not turn back',!isFinite(when(2.6,20,{speed:2,yaw:Math.PI/2})));
  check('A walker entering the path receives a warning',isFinite(when(3.45,20,{speed:2,yaw:-Math.PI/2})));
  b.r=[0,0,-1,0,1,0,1,0,0];
  check('The gap moves when the floor rotates',!isFinite(when(1.5))&&isFinite(when(0,21.5)));
  b.vy=5;
  check('Upward motion alone does not trigger the alarm',!isFinite(when(0,21.5)));
  b.vy=-5;
  assert.ok(w.place('intact roof',new Model().box([-4,2.38,17],[4,2.61,24],1)));
  check('An intact roof screens the overhead warning',!isFinite(when(0,21.5)));
  const c=w.state.colossus.crowd,q=c.people[1];
  assert.ok(w.place('low slab',new Model().box([-1,.17,14],[1,.7,15],1)));
  Object.assign(q,{x:0,z:14.5,y:0,state:P.SHELTER,offMap:false});
  for(let i=0;i<90;i++)w.step();
  check('No climb through a lower slab while lying down',q.state===P.SHELTER&&q.y<.06,{height:q.y});
}
launchUnderCover();forecast();
console.log('Shelter checks passed:',passed);
