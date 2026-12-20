// node runtime/test_colossus.mjs
// Headless, zero-dependency verification. Every assertion operates on a new
// local simulation, not a saved game or a screenshot of an effect.
import assert from 'node:assert/strict';
import { World, Model } from '../aftershock-src/solid/index.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CUE_DURATION } from './colossus/music.mjs';
import { aftershock } from '../aftershock-src/games/aftershock.js';
import { communityGames } from '../aftershock-src/games/communityGames.js';
import { withColossus, SHOCK_IMPULSE, CRATER_RADIUS } from './colossus/physics.mjs';
import { ACT,MAPS,HEIGHT,RANGE,makeRig,newPose,encodePose,decodePose,transform } from './colossus/rig.mjs';
import { buildColossus } from './colossus/model.mjs';
import { FIRE,READY,CONTROL_AT,birthTime,birthRate,waveRadius,FRONT_DURATION } from './colossus/timing.mjs';
const twin=communityGames.find(g=>g.id===100);
const stats=[];
const check=(id,yes,values={})=>{
  assert.ok(yes,id+' '+JSON.stringify(values));
  stats.push({id,...values});
  console.log('[PASS]',id,JSON.stringify(values));
};
const make=game=>new World(withColossus(game));
const step=(w,n)=>{for(let j=0;j<n;j++){w.step();if((j&7)===7){w.snapshot();w.solver.effects.length=0;}}};
const read=(w,x,z)=>w.solver.field.ray(x,.52,z,0,-1,0,22);
const height=(w,x,z)=>.52-(read(w,x,z)?.d??NaN);
const massCheck=(w,label)=>{const {diff}=w.stats();check(label,Math.abs(diff)<.01,{diff});};
const send=(w,data)=>w.act({owner:1,seed:66103,tick:w.tick+1,...data});
const blast=(w,x,z)=>send(w,{tool:ACT.BIRTH,x,y:height(w,x,z),z});
const stamp=(w,x,z,heavy=false)=>send(w,{tool:ACT.STEP,x,y:height(w,x,z),z,dx:0,alt:heavy});
const report=w=>w.state.colossus.stats;

function meshTest(){
  const a=buildColossus(),rest=newPose(0,0,0),rig=makeRig(rest);
  let lo=Infinity,hi=-Infinity,violation=false;
  for(let i=0;i<a.length;i+=16){
    const p=a.subarray(i,i+3);
    const A=transform(rig.M[a[i+9]],p),B=transform(rig.M[a[i+10]],p);
    const h=A[1]+(B[1]-A[1])*a[i+11];
    lo=Math.min(lo,h);hi=Math.max(hi,h);
    if(Math.abs(Math.hypot(...a.subarray(i+3,i+6))-1)>.001)violation=true;
  }
  check('Surface finite with unit normals',a.every(Number.isFinite)&&!violation,{triangles:a.length/48});
  check('Rest model spans 60 metres',Math.abs(hi-lo-HEIGHT)<.001,{lo,hi});
  const expected=['pelvis','waist','chest','back','neck','head',...[0,1].flatMap(i=>
    ['foot','shin','knee','thigh','shoulder','arm','forearm','hand'].map(name=>name+i))];
  assert.deepEqual(rig.contacts.map(c=>c.id),expected);
  check('Distinct limb, torso and skull collision capsules',rig.contacts.every(c=>c.r>0),{count:expected.length});
  for(let i=0;i<120;i++){
    const g={...rest,phase:i/120,pace:.92,run:i>60,yaw:i*.051,
      stomp:Math.sin(i/120*Math.PI*2),feet:[Math.sin(.17*i),-.9]};
    const b=makeRig(decodePose(encodePose(g))),c=makeRig(g);
    for(let j=0;j<b.contacts.length;j++){
      const d=b.contacts[j].a.map((v,k)=>v-c.contacts[j].a[k]);
      assert.ok(Math.hypot(...d)<.15,'visual/worker rig mismatch');
    }
  }
  check('Worker pose round-trip, walking and raised feet',true,{samples:120});
}
function groundTest(){
  const w=make(twin);
  step(w,30);
  check('Twin Spires stable before player input',w.stats().removed===0&&w.stats().kg===0);
  const before=height(w,0,20),side=height(w,9,20);
  stamp(w,0,20);
  const stepLevel=height(w,0,20);
  check('Ordinary footprint cuts the road',before-stepLevel>1&&height(w,9,20)===side,{before,stepLevel,side});
  stamp(w,0,20,true);const deep=height(w,0,20);
  check('Heavy stomp deepens an existing footprint',stepLevel-deep>3.2,{deep});
  for(let i=0;i<5;i++)stamp(w,0,20,true);
  const floor=height(w,0,20);
  check('Bedrock survives repeated impacts',floor<=-17&&floor>=-17.71,{floor});
  w.impact([0,.1,40],2.7);
  check('Ordinary weapon blast also digs ground',height(w,0,40)<-.3);
  massCheck(w,'Terrain cell balance');
}
function debrisTest(){
  const w=make(twin);
  const before=height(w,0,20);
  const slab=new Model().box([-1.4,12,18.6],[1.4,14.1,21.4],1);
  const part=w.place('drop-test',slab,{mode:'free',velocity:[0,-8,0]});
  assert.ok(part);
  step(w,85);
  const after=height(w,0,20);
  check('Falling heavy slab dents the road',after<before-.4&&report(w).groundCells>0,{kg:part.kg,before,after});
  massCheck(w,'Debris cell balance');
  const h=height(w,0,35);
  w.impact([0,12,35],1.25);
  check('Blast far above street does not dig the road',height(w,0,35)===h);
  w.drill([0,3,35],[0,-1,0],4,.3);
  check('Native cutting tools can still cut the street',height(w,0,35)<h-.3);
  massCheck(w,'Tool cell balance');
}
function audioTest(){
  const wav=readFileSync(new URL('./colossus/transform.wav',import.meta.url));
  const digest=createHash('sha256').update(wav).digest('hex');
  check('Local Vibe A1 edit, PCM and fades intact',digest==='1e363fe5e7eb2c2afd5a8628502e91fabb575bfb95b72f660f6166796ce534fc');
  const data=wav.indexOf('data'),format=wav.indexOf('fmt ');
  const channels=wav.readUInt16LE(format+10),rate=wav.readUInt32LE(format+12),bytes=wav.readUInt16LE(format+20);
  const samples=wav.readUInt32LE(data+4)/bytes;
  check('Stereo cut aligns ignition and lasts 15.75 seconds',
    channels===2&&rate===44100&&bytes===6&&samples/rate===CUE_DURATION&&6673800+rate*FIRE===154*rate,
    {channels,rate,samples,duration:CUE_DURATION});
}
function stompTest(){
  const w=make(twin);
  const post=w.solver.frames[0].levels[0].posts[0];
  const n=w.solver.frames[0].nodes.filter(p=>!p.loose).length;
  stamp(w,post.x,post.z,true);
  step(w,12);
  const left=w.solver.frames[0].nodes.filter(p=>!p.loose).length;
  check('Foot removes live structural members',report(w).stompStructure>0 && left<n && (post.loose||post.failed),{before:n,after:left});
  massCheck(w,'Bearing failure cell balance');
}
function contactTest(){
  const w=make(twin),g=newPose(-3,0,-20);
  send(w,encodePose(g));const t=report(w);
  for(let i=0;i<17;i++){g.yaw+=.082;send(w,encodePose(g));}
  check('Turning sweeps physical parts',t.turnHits>0,{turnHits:t.turnHits});
  const old=t.bodyStructure;
  for(let i=0;i<14;i++)send(w,encodePose(g));
  check('Fixed pose cannot erode additional members',t.bodyStructure===old);
  for(let i=0;i<13;i++){
    g.x-=1.1;g.pace=1;g.run=true;g.phase=(g.phase+.08)%1;
    send(w,encodePose(g));
  }
  check('Swept contact during a charge',t.ramHits>0&&t.bodyStructure>old,{ramHits:t.ramHits});
  step(w,14);massCheck(w,'Body-contact cell balance');
}
function waveTest(){
  const w=make(aftershock);
  const [x,,z]=MAPS[2].entry,pre=height(w,x,z);
  const out=w.solver.frames.filter(f=>f.nodes.some(n=>Math.hypot(n.data.x-x,n.data.z-z)>300));
  const baseline=out.map(f=>f.nodes.reduce((v,n)=>v+n.data.cells,0));
  blast(w,x,z);step(w,24);
  check('Intermediate physical band tracks visible wave',Math.abs(report(w).wave-waveRadius(.4))<1e-6 && report(w).wave<RANGE);
  step(w,Math.ceil(FRONT_DURATION*60)-24+8);
  const t=report(w),pit=height(w,x,z);
  check('1080 metre front reached an outer building',t.wave===RANGE&&RANGE===9*120&&t.structuralReach>375&&t.structuralReach<=RANGE,{
    radius:t.wave,farthest:t.structuralReach,affectedFrames:t.structures});
  const changed=out.filter((f,i)=>f.nodes.reduce((v,n)=>v+(n.loose?0:n.data.cells),0)<baseline[i]);
  check('Far-field damage present in solver geometry',changed.length>0,{frames:changed.length});
  check('Blast leaves walkable deep crater',pre-pit>13&&pre-pit<17,{pre,pit});
  check('All sectors affected',t.sectorHits.length===9&&t.sectorHits.every(v=>v>0),{hits:t.sectorHits});
  check('Stronger pressure releases material and breaks supports',t.blastImpulse===SHOCK_IMPULSE&&SHOCK_IMPULSE>40&&t.blastPushed>0&&t.postLosses>0&&t.crushedFrames>0,{impulse:t.blastImpulse,thrown:t.blastPushed,posts:t.postLosses});
  check('Structural failure produces loose bodies',w.stats().moving>0&&w.stats().kg>0,{movingBodies:w.stats().bodies});
  massCheck(w,'Blast cell balance');
}
function timeTest(){
  check('Burst uses the frame-160 landmark',FIRE===160/60&&birthTime(FIRE)===FIRE);
  check('Slow-motion clock and continuous recovery',Math.abs(birthTime(FIRE+1)-FIRE-.18)<1e-9&&
    birthRate(FIRE+1)===.18&&Math.abs(birthTime(CONTROL_AT)-READY)<1e-8&&birthRate(CONTROL_AT)===1);
  const rates=[12,24,60,144];
  for(const fps of rates){
    let t=0,sum=0;
    for(let i=0;t<CONTROL_AT;i++){
      const to=Math.min(CONTROL_AT,(i+1)/fps);
      const dt=birthTime(to)-birthTime(t);assert.ok(dt>0);sum+=dt;t=to;
    }
    assert.ok(Math.abs(sum-READY)<1e-8);
  }
  check('Frame-rate-independent sequence',true,{rates,duration:CONTROL_AT});
}
timeTest();audioTest();meshTest();groundTest();debrisTest();stompTest();contactTest();waveTest();
console.log('Colossus checks passed:',stats.length);
