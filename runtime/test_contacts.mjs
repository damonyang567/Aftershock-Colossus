// Run with node runtime/test_contacts.mjs from the giant edition.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {PERSON as P} from './colossus/peopleState.mjs';
import {distance2} from '../aftershock-src/solid/runs.js';
import {segmentTouches,MotionHistory,crossedPerson} from './colossus/contactPath.mjs';

const twin=communityGames.find(g=>g.id===100);
const make=()=>new World(withColossus(twin));
let passed=0;
function check(name,value,details={}){
  assert.ok(value,name+' '+JSON.stringify(details));passed++;
  console.log('[PASS]',name,JSON.stringify(details));
}
function pos(c,id,x,z,y=0){
  const p=c.people[id];
  Object.assign(p,{x,y,z,until:60,state:P.WAIT,immune:0,goal:-1,from:-1,hit:false,scared:0,
    speed:0,scale:1,force:0});
  c.reindex();return p;
}
function projectile(open,car=false){
  const w=make(),c=w.state.colossus.crowd;
  const zs=[18.95,19.54,20.06,20.60,21.63,22.84];
  const line=zs.map((z,i)=>pos(c,i,0,z));
  const right=pos(c,6,open?1.58:1.17,20.06),outside=pos(c,7,open?2.63:2.25,20.6);
  const behind=pos(c,8,0,15),high=pos(c,9,0,20.06,3.7);
  const mesh=open?new Model().box([-2,.51,17.3],[-1,2.01,17.5],1)
      .box([1,.51,17.3],[2,2.01,17.5],1).box([-2,2.01,17.3],[2,2.4,17.5],1):
    new Model().box([-.69,.51,17.3],[.69,1.38,17.5],1);
  assert.ok(w.place('moving frame',mesh,{mode:'free',velocity:[0,0,64]}));
  const body=w.solver.moves.all.find(v=>v.units.some(u=>u.object==='moving frame'));
  if(car)w.state.colossus.thrownCars.add(body);
  const tag=open?'Opening':car?'Car':'Slab';
  const ticks=[];
  for(let i=1;i<=9;i++){
    w.step();ticks.push(line.map(p=>+p.hit).join(''));
    for(const p of line)if(p.hit)assert.ok(zs[p.id]<=body.z+.53,'no early contact beyond the moving panel');
  }
  const hits=line.reduce((s,p)=>s+Number(p.hit),0);
  if(open)check(tag+' stays passable, its upright can still strike',!hits&&right.hit,{hits,right:right.hit,ticks});
  else check(tag+' crosses all six probes including the gaps between ticks',hits===6&&!right.hit,{hits,ticks});
  check(tag+' clears probes alongside, behind and above',!outside.hit&&!behind.hit&&!high.hit);
  check(tag+' records only one direct event per contact',c.hits[car?'vehicle':'debris']===(open?1:6),c.hits);
  check(tag+' leaves physical material balanced',w.stats().diff===0,{diff:w.stats().diff});
}
function corners(){
  const a=[0,0,0,1,1,1];
  check('Rounded probe misses the square corner',!segmentTouches(a,-2,1.3,1.4,4,0,0,.49));
  check('Rounded probe touches a grazing edge',segmentTouches(a,-2,1.3,1.4,4,0,0,.501));
  check('Parallel near miss and stationary overlap',!segmentTouches(a,.1,2,0,.8,0,0,.99)&&
    segmentTouches(a,.4,.3,.4,0,0,0,.1));
  let seed=90331;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const samples=12000;
  let contacts=0;
  for(let i=0;i<samples;i++){
    const a=[-1.1,-1.5,-1.3,rand()*4,rand()*2,rand()*5],r=rand()*1.3;
    const x=rand()*20-10,y=rand()*13-6,z=rand()*22-10;
    const dx=i%7?rand()*18-9:0,dy=i%5?rand()*10-5:0,dz=i%3?rand()*19-9:0;
    // Independent numerical minimum over the convex distance function.
    const dist=t=>distance2(a,x+t*dx,y+t*dy,z+t*dz);
    let low=0,high=1;
    for(let j=0;j<68;j++){
      const left=(low*2+high)/3,right=(low+2*high)/3;
      if(dist(left)<=dist(right))high=right;else low=left;
    }
    const expected=Math.min(dist(0),dist(1),dist((low+high)*.5))<=r*r;
    if(expected)contacts++;
    assert.equal(segmentTouches(a,x,y,z,dx,dy,dz,r),expected,'trial '+i);
    assert.equal(segmentTouches(a,x+dx,y+dy,z+dz,-dx,-dy,-dz,r),expected,'reverse '+i);
  }
  check('Forward and reverse sweeps match a separate nearest-distance search',contacts>100,{samples,contacts});
  const b={x:0,y:0,z:0,cx:0,cy:0,cz:0,kg:500,vx:0,vy:0,vz:70,
    radius:4,bounds:[-20,0,-80,20,150,80],r:[0,0,-1,0,1,0,1,0,0]};
  b.runs=[b.bounds];
  const moves={all:[b],step(){b.z=4}};
  const history=new MotionHistory(moves);
  moves.step();const before=history.before(b);
  check('Sweep uses both actual rigid transforms',before.z===0&&b.z===4&&crossedPerson({x:.93,y:0,z:2},b,before)&&
    !crossedPerson({x:1.44,y:0,z:2},b,before));
  b.sleep=true;moves.step();
  check('A sleeping body cannot replay an old sweep',history.before(b)===null);
}
function cover(){
  const w=make(),c=w.state.colossus.crowd;
  const wall=w.place('intact barrier',new Model().box([-2,.08,22.5],[2,4,22.9],1));
  assert.ok(wall);
  const reset=()=>[pos(c,0,0,24),pos(c,1,0,16)];
  const [behind,front]=reset();
  c.explosion(0,.9,20,1.6);
  check('Nearby solid stops a weak secondary blast but does not cancel the alarm',
    front.hit&&!behind.hit&&(behind.state===P.ALERT||behind.state===P.FLEE),
    {exposed:front.force,behind:behind.force});
  reset();c.explosion(0,.9,20,5);
  check('Stronger local blast reaches both sides with different force',
    front.hit&&behind.hit&&behind.force<front.force*.5&&behind.force>0,{exposed:front.force,behind:behind.force});
  reset();c.collision({stack:true,kg:150000,hit:{speed:16,x:0,y:.12,z:20}});
  check('Falling mass hits the street, a wall stops its secondary launch',front.hit&&!behind.hit);
  reset();c.beginBlast(0,0,20);
  check('Standing wall reduces the transformation impulse',front.shelter===1&&behind.shelter<.4,
    {front:front.shelter,behind:behind.shelter});
  reset();c.beginBlast(0,24,20);
  check('A low wall cannot protect against an origin overhead',behind.shelter===1);
  assert.ok(w.place('low gap',new Model().box([-2,.08,-21.4],[2,1.11,-21],1)));
  const low=pos(c,4,0,-22);
  c.beginBlast(0,0,-18);
  check('Partial height cover cuts only part of the pressure',low.shelter>.37&&low.shelter<1,
    {shelter:low.shelter});
  w.sculpt([0,1.2,22.65],1.1,{object:'intact barrier',spacing:.08,collect:true});
  assert.ok(!c.field.ray(0,1,24,0,0,-1,3.9,false));
  assert.ok(c.field.ray(1.65,1,24,0,0,-1,3.9,false));
  reset();c.beginBlast(0,0,20);
  check('An opening through a destroyed barrier immediately transmits pressure',
    behind.shelter===1&&w.stats().diff===0,{shelter:behind.shelter});
}
corners();projectile(false);projectile(true);projectile(false,true);cover();
console.log('Contact checks passed:',passed);
