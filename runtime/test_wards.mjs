// Run with node runtime/test_wards.mjs. No browser or remote data.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {S, count} from '../aftershock-src/solid/runs.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {MAPS,ACT,RANGE} from './colossus/rig.mjs';
import {approaches,waterPulse} from './colossus/harbour.mjs';
let passed=0;
const verify=(name,ok,values={})=>{
  assert.ok(ok,name+' '+JSON.stringify(values));
  console.log('[PASS]',name,JSON.stringify(values));passed++;
};
const advance=(w,n)=>{
  for(let i=0;i<n;i++){
    w.step();
    if(i%6===5){w.snapshot();w.solver.effects.length=0;}
  }
};
const intersects=(a,b)=>a[3]>b[0]&&b[3]>a[0]&&a[4]>b[1]&&b[4]>a[1]&&a[5]>b[2]&&b[5]>a[2];
const normalized=runs=>runs.every((a,i)=>count(a)>0&&runs.slice(i+1).every(b=>!intersects(a,b)));
const make=g=>new World(withColossus(g));
const act=(w,a)=>w.act({tick:w.tick+1,owner:1,seed:64699,...a});
function mapChecks(g){
  const w=make(g),s=w.solver,site=s.site,plan=MAPS[g.id];
  const check=(name,...rest)=>verify(plan.name+' / '+name,...rest);
  const {places,blocks,plots}=w.snapshot().status.town;
  check('every pin is a distinct real frame inside the correct ninth',
    places.length===9&&new Set(places.map(p=>p.name)).size===9&&places.every((p,i)=>
      p.zone===i&&p.index>=0&&plan.sector(p.x,p.z)===i&&plan.contains(p.x,p.z)&&
      p.x>=blocks[p.index*6]-.02&&p.x<=blocks[p.index*6+2]+.02&&p.z>=blocks[p.index*6+1]-.02&&
      p.z<=blocks[p.index*6+3]+.02&&s.frames[p.index].district===i),{names:places.map(p=>p.name)});
  check('central original landmark and eight destructible roof signs',site.landmarks.length===8&&
    s.frames[places[4].index].name===(g.id===2?'Meridian Hotel':'North Spire')&&
    site.landmarks.every(a=>a.frame===s.frames[places[a.zone].index]&&a.roof.frame===a.frame&&
      a.roof.kind==='roof'&&a.roof.seat===a.frame.floors&&a.roof.id===places[a.zone].roof&&
      !a.roof.pinned&&!a.roof.loose&&a.peak>a.y+3&&a.peak<site.playArea[4]),
    {tops:site.landmarks.map(a=>a.peak)});
  check('original pavements and actual building outlines finite, all intact',plots.every(Number.isFinite)&&
    plots.length>site.mapLots.length&&blocks.every(Number.isFinite)&&blocks.length===s.frames.length*6&&
    s.frames.every((_,i)=>blocks[i*6]<blocks[i*6+2]&&blocks[i*6+1]<blocks[i*6+3]&&blocks[i*6+5]===0),
    {plots:plots.length/5,frames:blocks.length/6});
  const service=site.installations.map(p=>s.nodes[p.id]);
  check('six different street amenities with cuttable colliders',new Set(site.installations.map(p=>p.name)).size===6&&
    service.length>65&&service.every(n=>n.kind==='fixture'&&n.extended&&!n.pinned&&!n.frame&&n.data.cells>0),
    {objects:service.length});
  check('no duplicate material in new rooftops or stalls',site.landmarks.every(a=>normalized(a.roof.peek()))&&service.every(n=>normalized(n.peek())));
  const additions=s.nodes.slice(site.centralCount);
  check('packed IDs and coordinates in bounds',s.nodes.length<65536&&additions.every(n=>n.bounds.every(v=>Number.isFinite(v)&&v>=-32768&&v<32768)),{nodes:s.nodes.length});
  const highest=s.frames.reduce((best,f)=>Math.max(best,...f.levels.flatMap(v=>v.posts.map(n=>n.ratio))),0);
  check('all column loads within capacity',highest<1,{highest});
  advance(w,270);
  const q=w.snapshot().status;
  check('no spurious damage or pedestrian hits during settling',w.stats().diff===0&&q.colossus.damage.every(v=>v===0)&&
    !q.colossus.crowd.affected&&s.frames.every(f=>!f.pending)&&q.town.blocks.every((v,i)=>i%6!==5||v===0));
  const roofs=[];
  for(const {roof,zone,y} of site.landmarks){
    const a=roof.peek().filter(a=>a[1]*S>y+.93).sort((a,b)=>count(b)-count(a))[0];
    const p=[0,1,2].map(i=>(a[i]+a[i+3])*S*.5);
    const before=roof.data.cells;
    w.impact(p,1.95,481+zone);
    roofs.push({zone,before,now:roof.data.cells,loose:roof.loose});
  }
  const post=w.snapshot().status;
  check('hits actually remove occupied cells at all eight roof signatures',roofs.every(q=>q.now<q.before||q.loose),{roofs});
  check('street map loss follows supported volume, central frame untouched',
    places.every(p=>p.zone===4?post.town.blocks[6*p.index+5]===0:
      post.town.blocks[6*p.index+5]>0&&post.colossus.damage[p.zone]>0),{version:post.town.version,damage:post.colossus.damage});
  const used=new Set();
  for(const p of site.installations){
    if(used.has(p.name))continue;
    used.add(p.name);
    const n=s.nodes[p.id],old=n.data.cells;
    act(w,{tool:ACT.STEP,x:p.x,y:0,z:p.z,dx:0,alt:true});
    assert.ok(!n.data.cells||n.loose,p.name+' uncrushed '+n.data.cells+' out of '+old);
  }
  check('heavy step removes each kind of street amenity',used.size===6&&w.state.colossus.stats.heavy===6&&w.stats().diff===0);
  const respawn=make(g),fresh=respawn.snapshot().status;
  check('reload restores the layout, civilians and loss counters',
    fresh.town.places.every((p,i)=>p.index===places[i].index&&p.name===places[i].name&&fresh.town.blocks[6*p.index+5]===0)&&
    fresh.colossus.damage.every(v=>v===0)&&!fresh.colossus.crowd.affected&&respawn.stats().diff===0);
  const event=respawn.solver.site.installations.find(v=>v.name==='station');
  const before=respawn.solver.nodes[event.id];
  act(respawn,{tool:ACT.BIRTH,x:event.x,y:0,z:event.z});
  check('near-field blast clears a bus shelter at its true position',(!before.data.cells||before.loose)&&respawn.stats().diff===0);
}
for(const g of [aftershock,communityGames.find(g=>g.id===100)])mapChecks(g);
const verts=[];
approaches({vertex(...v){verts.push(v)}});
verify('dock and distant coast are always beyond the player area on both maps',verts.length>1500&&verts.length%3===0&&
  verts.every(v=>v.length===11&&v.every(Number.isFinite)&&[MAPS[2],MAPS[100]].every(p=>
    !p.contains(v[0]*2048,v[2]*2048-Math.round(p.depth*.5+64)))),{triangles:verts.length/3});
verify('water impulse is local to a live blast and fades before its end',
  [null,{wave:0},{lastBlast:[1,2,3],wave:RANGE}].every(c=>waterPulse(c).every(v=>v===0))&&
  waterPulse({lastBlast:[7,1,-11],wave:182},1).join('/')==='7/-11/182/1'&&
  waterPulse({lastBlast:[7,1,-11],wave:RANGE-42})[3]<.5);
verify('Sea foam waits for an elevated front and follows the changing water line',
  waterPulse({lastBlast:[1,91,3],wave:80},-1.2).every(v=>v===0)&&
  Math.abs(Math.hypot(waterPulse({lastBlast:[-3,78,14],wave:165},-1.2,157)[2],79.2)-157)<1e-7);
console.log(passed+' ward, structural map and harbour checks passed.');
