// node runtime/test_march.mjs. Local solver only, no WebGPU or audio.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {District} from '../aftershock-src/district.js';
import {initialLoose} from '../aftershock-src/spans.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {map} from './campus/build.mjs';
import {withColossus} from './colossus/physics.mjs';
import {ACT,MAPS,newPose,makeRig,encodePose} from './colossus/rig.mjs';
import {SLOTS,place} from './colossus/formation.mjs';
import {budget} from './campus/spanBudget.mjs';

function simulate(game){
  const plan=MAPS[game.id],w=new World(withColossus(game)),s=w.solver,q=w.state.colossus,t=q.stats;
  const check=(what,ok,data={})=>{
    const tag=game.id+' / '+what;
    assert.ok(ok,tag+' '+JSON.stringify(data));
    console.log('[PASS]',tag,JSON.stringify(data));
  };
  const {standingRows:limit,maxLoose}=budget('?map='+game.id);
  // Edited static spans and moving wreckage share District.loose. Run
  // the real allocator over the exact incremental packets used for play.
  const district=new District(new Uint32Array(),limit,new Uint32Array(),initialLoose,()=>({}),maxLoose);
  const send=data=>w.act({tick:w.tick+1,owner:1,seed:336331,...data});
  const [x,,z]=plan.entry,g=newPose(x,0,z,plan.yaw),si=Math.sin(g.yaw),co=Math.cos(g.yaw);
  const toggle=alt=>send({tool:ACT.RUMBLE,x:g.x,y:g.y,z:g.z,dx:g.yaw,alt});
  let max=0,peak=0;
  function unpack(){
    const packet=w.snapshot();
    for(const {id,data,n} of packet.patches)district.put(id,n?data.subarray(0,n*4):null);
    district.arrange();district.retry();district.close();
    assert.ok(!district.overflow);
    max=Math.max(max,district.loose.count);
    s.effects.length=0;
  }
  unpack();
  function ticks(n){
    for(let i=0;i<n;i++){
      w.step();
      if(w.tick%6===0)unpack();
      const a=w.stats();assert.equal(a.diff,0,'stock mismatch at '+w.tick);
      assert.ok(Number.isFinite(a.kg)&&a.burnt>=0&&a.standing>=0);
      peak=Math.max(peak,a.bodies);
    }
  }
  toggle(true);ticks(2);
  check('a human cannot enable ground contacts',!q.march&&!t.rankPoses);
  send(encodePose(g));ticks(2);toggle(true);ticks(9);
  check('50 distinct bodies, no new explosion',!!q.march&&t.marching&&t.rankPoses===50&&!t.transforms&&
    q.march.slots.every(m=>m.old)&&t.rankBody>0,{hits:t.rankBody,poses:t.rankPoses});
  const previous=t.rankPoses;
  ticks(8);
  check('standing still does not issue more contacts',previous===t.rankPoses);
  function fire(i,heavy){
    const foot=makeRig(g).feet[i], [x,y,z]=foot.center;
    send({tool:ACT.STEP,x,y,z,dx:foot.yaw,dy:foot.side,ox:g.yaw,mat:1,alt:heavy});
    return SLOTS.map(slot=>place(slot,x,z,Math.sin(g.yaw),Math.cos(g.yaw)));
  }
  const footprints=fire(0,true),inside=footprints.filter(a=>plan.contains(a.x,a.z));
  const level=({x,z})=>.52-(s.field.ray(x*q.unit,.52*q.unit,z*q.unit,0,-1,0,21*q.unit)?.d??Infinity)/q.unit;
  const before=inside.map(level);
  ticks(8);
  const deeper=inside.filter((pt,i)=>level(pt)<before[i]-.1).length;
  check('one heavy command, real depressions, no 51-fold HUD count',
    t.heavy===1&&t.steps===1&&t.rankHeavy===inside.length&&t.rankGround>0&&deeper>=inside.length*.65,
    {inside:inside.length,deeper,heavy:t.rankHeavy,ground:t.rankGround});
  const priorHits=t.rankBody;
  for(let i=1;i<=18;i++){
    g.x=x+si*i*2.2;g.z=z+co*i*2.2;g.pace=1;g.phase=(i*.075)%1;g.run=true;
    if(i===9)g.yaw+=.143;
    send(encodePose(g));
    if(i===6||i===13)fire(i===6?1:0,false);
    ticks(6);
  }
  ticks(14);
  check('advance and turn strike real structures',t.rankBody>priorHits&&t.rankSteps>t.rankHeavy&&
    t.steps===3&&t.poses>12&&t.rankGround>0&&q.march.left===0,{hits:t.rankBody,steps:t.rankSteps,peak,max,limit});
  check('initial and damaged rows fit their respective buffers',district.base<=limit&&max>0&&max<maxLoose,
    {fixed:district.base,limit,peakLoose:max,maxLoose});
  toggle(false);ticks(2);const count=t.rankPoses,steps=t.rankSteps;
  fire(1,false);g.x+=2;send(encodePose(g));ticks(8);
  check('recall stops all follower damage',!t.marching&&!q.march&&t.rankPoses===count&&t.rankSteps===steps&&t.steps===4);
  toggle(true);ticks(7);send({tool:ACT.EXIT,x:g.x,y:0,z:g.z});ticks(7);
  check('return to human clears queues and conserves mass',!q.march&&!q.pose&&!t.marching&&w.stats().diff===0&&t.rankPoses>count);
}
for(const game of [asGame({id:103,map}),communityGames.find(g=>g.id===100),aftershock])simulate(game);
