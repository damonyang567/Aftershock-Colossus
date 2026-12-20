// Physics-backed event and rendering inputs. The corresponding WebGPU
// image tests run in test_people_browser.cjs and test_sky_browser.cjs.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {ACT,newPose,makeRig,encodePose,MAPS} from './colossus/rig.mjs';
import {FIRE,READY,waveRadius} from './colossus/timing.mjs';
import {cityLighting,CITY_LIGHT_FLOATS} from './colossus/ash.mjs';
import {copyEmitters} from './colossus/afterglow.mjs';
import {frontWeight} from './colossus/wave.mjs';
import {cloudTexture} from './colossus/plume.mjs';
import {ImpactField} from './colossus/impactField.mjs';
import {steamTrail,impactTrails} from './colossus/trails.mjs';
import {addDust,collapseDust} from './colossus/collapseDust.mjs';
let n=0;
function test(label,cond,info={}){
  assert.ok(cond,label+' '+JSON.stringify(info));console.log('[PASS]',label,JSON.stringify(info));n++;
}
function step(w,n){
  for(let j=0;j<n;j++){w.step();if(j%6===5){w.snapshot();w.solver.effects.length=0;}}
}
const send=(w,e)=>w.act({tick:w.tick+1,owner:1,seed:89261,...e});
const make=()=>new World(withColossus(communityGames.find(v=>v.id===100)));
const noise=cloudTexture();
test('Repeatable 64 cube and four noise bands',noise.length===1048576&&noise.every((v,i)=>v>=0&&v<=255)&&Buffer.compare(noise,cloudTexture())===0);
for(let band=0;band<4;band++){
  const values=noise.filter((v,i)=>i%4===band);
  const mean=values.reduce((a,b)=>a+b,0)/values.length;
  const stdev=Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0)/values.length);
  test('Non-flat octave '+band,mean>93&&mean<160&&stdev>26&&stdev<80,{mean,stdev});
}
function marks(){
  const fx=new ImpactField();
  fx.crater(200,{x:0,z:0,rx:72});fx.crater(300,{x:0,z:0,rx:72});
  test('Repeated detonation refreshes a scar at the same location',fx.scars.length===1&&fx.scars[0].t===300);
  for(let i=0;i<40;i++)fx.crater(310+i,{x:i*9,z:i*11,rx:72});
  test('Most recent eight scorched areas retained',fx.scars.length===8&&fx.scars[0].t===349);
  const rays=new Float32Array(16).fill(-1);
  const event=cityLighting({elapsed:0},fx.snapshot(350),MAPS[100]);
  copyEmitters(rays,8,event);
  test('The two latest hot craters keep their real positions',rays[8]===39*9&&rays[9]===39*11&&rays[12]===38*9&&rays[13]===38*11);
  test('Repacking preserves the sun and prompt pulse values',rays.subarray(0,8).every(x=>x===-1));
  copyEmitters(rays,8,null);
  test('Clearing a district clears both sources',rays.subarray(8).every(x=>x===0));
  fx.burst(354,'structure',0,5,0,2,4);fx.burst(356,'structure',1,5,0,3,4);fx.burst(357,'structure',1,10,0,3,4);
  test('Wall dust merges only at the same height',fx.contacts.length===2&&fx.contacts[0].r===3);
  for(let i=0;i<88;i++)fx.burst(361+i,'landing',i*11,0,24,1.5);
  test('Burst cache bounded during collapse',fx.contacts.length<=48);
  test('Expired dust leaves no persistent geometry',!fx.snapshot(631).contacts.length);
}
function exposure(){
  const w=make(),q=w.state.colossus,fx=q.fx,g=newPose(0,0,20,0);
  const giant={g,origin:[0,0,20],elapsed:FIRE,rig:makeRig(g),growth:0,glow:2};
  test('Ordinary maps do not receive a blast field',cityLighting(giant,null,null)===null);
  send(w,{tool:ACT.BIRTH,x:0,y:0,z:20});
  test('Crater is not shaded before the real cut',fx.scars.length===0);
  step(w,97);giant.elapsed+=97/60;
  const draw=cityLighting(giant,fx.snapshot(w.tick),MAPS[100]);
  test('Uniform covers same wave as the buildings',draw.length===CITY_LIGHT_FLOATS&&Math.abs(draw[4]-waveRadius(97/60))<.01&&
     Math.abs(draw[4]-q.stats.wave)<.01,{radius:draw[4],actual:q.stats.wave});
  test('Scorched material centred on excavated solids',draw[16]===0&&draw[17]===20&&draw[18]===72&&draw[19]>0&&draw[51]===1&&w.stats().diff===0);
  const rig=new Float32Array(280),people=new Float32Array(16);
  copyEmitters(rig,272,draw);copyEmitters(people,8,draw);
  test('Giant skin, pedestrians and road share a single cold-to-hot transition',
    people.subarray(8).every((x,k)=>x===rig[272+k]&&x===draw[16+k]));
  copyEmitters(rig,272,cityLighting({...giant,g:{...g,x:195}},fx.snapshot(w.tick),MAPS[100]));
  test('Moving away does not pull the source behind the player',rig[272]===0&&rig[273]===20&&rig[275]===draw[19]);
  giant.elapsed=READY;giant.growth=1;
  const feet=cityLighting(giant,fx.snapshot(w.tick),MAPS[100]);
  test('Contact shading uses both animated soles',feet[7]===1&&Math.abs(feet[8]-giant.rig.feet[0].center[0])<.0001&&
    Math.abs(feet[12]-giant.rig.feet[1].center[0])<.0001);
  giant.elapsed=FIRE+8;
  const end=cityLighting(giant,fx.snapshot(w.tick+800),MAPS[100]);
  test('Heat and front cool without healing the pit',end[4]===0&&end[6]===0&&end[19]>14&&end[51]===1&&q.stats.groundCells>0);
  copyEmitters(rig,272,end);copyEmitters(people,8,end);
  test('Cold stone no longer lights either body',rig.subarray(272).every(x=>!x)&&people.subarray(8).every(x=>!x));
}
function impacts(){
  const w=make(),q=w.state.colossus;
  const part=w.place('plume-test',new Model().box([-1.4,12,18.6],[1.4,14.1,21.4],1),{mode:'free',velocity:[0,-8,0]});
  step(w,85);
  test('Debris raises dust at the dent rather than in the air',part&&q.fx.contacts.some(e=>e.kind==='landing'&&Math.abs(e.x)<3&&e.y<=0&&Math.abs(e.z-20)<3));
  const g=newPose(-3,0,-20);
  send(w,encodePose(g));for(let i=0;i<12;i++){g.yaw+=.094;send(w,encodePose(g));step(w,2);}
  test('Body kick-up attached to real cut cells',q.fx.hits.structure>0&&q.stats.bodyStructure>0,{contacts:q.fx.hits.structure,cuts:q.stats.bodyStructure});
  w.impact([0,0,40],2.9);
  test('Tools also emit at their own locations',q.fx.contacts.some(e=>e.kind==='explosion'&&e.z===40)&&w.stats().diff===0);
}
function trail(){
  const randoms=Array.from({length:384},(_,j)=>[0,1,2,3].map(k=>noise[j*4+k]/256));
  const draw=steamTrail(),g=newPose(0,0,0),actor={g,rig:makeRig(g),origin:[0,0,0],growth:1};
  let out=[],max=0;
  const emit=(...row)=>out.push(row);
  for(let i=1;i<=370;i++){
    out=[];g.x=i*.33;g.sprint=1;actor.rig=makeRig(g);
    draw(actor,i/60,randoms,emit);max=Math.max(max,out.length);
    assert.ok(out.every(r=>r.flat().every(Number.isFinite)));
  }
  test('Steam remains in world space behind a sprinting actor',max<242&&out.some(r=>r[0]<g.x-19),{max});
  out=[];actor.first=true;draw(actor,6.18,randoms,emit);
  test('Head and shoulder steam omitted in first person',out.length<max/2);
  out=[];actor.origin=[2,0,0];actor.growth=0;draw(actor,.1,randoms,emit);
  test('No steam inherited across transformations',out.length===0);
  const fx=new ImpactField();fx.burst(100,'landing',13,0,35,2.5);
  const cam={at:[13,4,22],forward:[0,0,-1]};
  impactTrails(fx.snapshot(118),cam,randoms,emit);
  test('No dust behind the view',!out.length);
  cam.forward[2]=1;
  impactTrails(fx.snapshot(118),cam,randoms,emit);
  test('Visible contact releases stones and dust',out.some(d=>d[7]===2.45)&&out.some(d=>d[7]===1.28));
  const trial=new ImpactField();
  for(let j=0;j<80;j++)addDust(trial,160,{x:5+j*10,y:4.25,z:30,rx:7,rz:6,strength:1.03},false);
  test('Continuous collapse has a bounded physical event list',trial.dust.length===32);
  out=[];const eye={at:[611,1.7,12],forward:[0,0,1]};
  collapseDust(trial.snapshot(160),eye,randoms,emit);
  test('No impact cloud before a slab moves',!out.length);
  collapseDust(trial.snapshot(192),eye,randoms,emit);
  test('At most nine nearby collapse sources emit together',out.length>0&&out.length<=108&&out.every(r=>r.flat().every(Number.isFinite)),{particles:out.length});
  out=[];
  collapseDust(trial.snapshot(386),eye,randoms,emit);
  test('All old clouds expire even if they leave the camera',!out.length&&!trial.dust.length);
}
{
  let worst=0,minimum=192,maximum=0;
  for(let r=0;r<=1080;r++){
     let sum=0,visible=0;
     for(let i=0;i<192;i++){
       const f=frontWeight(i,r);
       assert.ok(f>=0&&f<=4);
       if(f>.003)visible++;
       sum+=f;
     }
     minimum=Math.min(minimum,visible);maximum=Math.max(maximum,visible);
     worst=Math.max(worst,Math.abs(sum-192));
  }
  test('Changing the number of pressure billows preserves total angular weight',minimum===48&&maximum===192&&worst<1e-8,{minimum,maximum,worst});
}
marks();trail();impacts();exposure();
console.log('Passed '+n+' effect checks.');
