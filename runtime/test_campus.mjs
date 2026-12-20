// node runtime/test_campus.mjs — real solver and mesh, no HTTP or GPU needed.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {PERSON as P} from './colossus/peopleState.mjs';
import {ACT,MAPS,RANGE,newPose,encodePose} from './colossus/rig.mjs';
import {walkDistrict} from './colossus/humanMotion.mjs';
import {flightLanding} from './colossus/returnWalk.mjs';
import {roadLevel} from './colossus/terrain.mjs';
import {map} from './campus/build.mjs';
import {budget} from './campus/spanBudget.mjs';
import {spanLimit} from '../aftershock-src/spans.js';
import {features,SLOTS,byKey,paths,inBlock,courtsAndWater} from './campus/records.mjs';
import {metricGrid,metricState} from './campus/metres.mjs';
import {axes,Mesh} from './campus/mesh.mjs';
import {level} from './campus/elevation.mjs';
import {trees} from './campus/groves.mjs';
import {fixtures} from './campus/fixtures.mjs';
import {streetArt} from './campus/streetArt.mjs';
import {skyline} from './campus/horizon.mjs';
import {skylineFor} from './colossus/occlusion.mjs';
import {template,silhouette} from './campus/boughs.mjs';
import {inscriptions} from './campus/signs.mjs';
import {architecture} from './campus/architecture.mjs';
import {views,arrival} from './campus/tour.mjs';
import {overview,lookup,catalogue,buildingAt,observation,clearOfEaves} from './campus/locator.mjs';
import {entries,arenaEntries} from './campus/steps.mjs';
const plan=MAPS[103];
let passed=0;
function check(k,ok,data={}){
  assert.ok(ok,k+' '+JSON.stringify(data));passed++;console.log('[PASS]',k,JSON.stringify(data));
}
function game(){
  const rules=withColossus(asGame({id:103,map})),w=new World(rules),s=w.solver;
  const q=w.state.colossus,c=q.crowd,grid=metricGrid(s.field);
  const tick=n=>{
    for(let i=0;i<n;i++){
      w.step();
      if(i%6===0){w.snapshot();s.effects.length=0;}
    }
  };
  const act=event=>w.act({tick:w.tick+1,owner:1,seed:66103,...event});
  const put=(i,x,z,y=level(x,z))=>{
    const p=c.people[i];
    Object.assign(p,{x,y,z,until:60,state:P.WAIT,immune:0,goal:-1,from:-1,hit:false,scared:0});
    c.reindex();return p;
  };
  const road=(x,z)=>2*roadLevel(q.roads,x*.5,z*.5);
  return {w,s,q,c,grid,act,put,tick,road,status:()=>rules.status(w)};
}
function survey(){
  const {s,c,w,q,tick,grid,status}=game();
  const group=features.reduce((o,f)=>{o[f.from]=1+(o[f.from]||0);return o},{});
  check('Red frame in metres, distinct native frames and building keys',
    plan.width===896&&plan.depth===1440&&features.length===s.frames.length&&new Set(features.map(f=>f.id)).size===features.length,
    {sources:group,frames:s.frames.length,tiles:s.site.districtCounts});
  check('Building outlines clipped to play area',features.every(f=>f.rings.every(r=>r.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=(i%2?720:448)))));
  const bad=s.nodes.filter(n=>n.bounds.some(a=>!Number.isFinite(a)||a< -32768||a>32767));
  const runs=s.nodes.reduce((n,p)=>n+p.count,0);
  const {standingRows,maxLoose}=budget('?map=103');
  check('Native packing stays in range',!bad.length&&runs<standingRows&&standingRows+maxLoose===spanLimit,
    {runs,standingRows,parts:s.nodes.length,bad:bad.length});
  check('Library, hall, pavilion, towers and portals have native components',
    ['492','335','369','161','162','XT','YC','PAI','S1','S2','S3','E5','EG'].every(id=>s.frames[byKey.get(id).index].nodes.length>2)
    &&s.frames.every(f=>!f.pending&&f.nodes.some(n=>n.kind==='roof')));
  check('Grade follows the north and east slope',level(113,-445)<level(92,-341)&&level(-162,-632)<level(-292,134));
  {
    const f=byKey.get('350'),p=axes(f.x,f.z,.235),a=views.find(v=>v[0]==='荣光堂');
    const probe=(u,v)=>{
      const [x,,z]=p(u,0,v),hit=grid.ray(x,f.height+f.top+8,z,0,-1,0,12);
      return hit?.owner.kind==='roof'?8-hit.d:-1;
    };
    const high=probe(0,0),edge=probe(0,6.8);
    check('Rongguang north entrance and the ridge over the eaves have physical stock',
      f.floors===4&&a[4]<f.z&&Math.cos(a[5])>.9&&high>2&&edge>0&&high>edge,{high,edge});
    const ss=byKey.get('386');
    check('Six storeys of Shansi Hall have distinct physical decks',
      ss.floors===6&&s.frames[ss.index].nodes.filter(n=>n.kind==='slab').length>=6);
  }
  check('Every fixture and tree has one destructible slot',fixtures.length>1800&&trees.length===3550&&
    new Set([...fixtures,...trees].map(t=>t.slot)).size===fixtures.length+trees.length&&
    [...fixtures,...trees].every(t=>t.slot<SLOTS&&plan.contains(t.x,t.z)),{fixtures:fixtures.length,trees:trees.length,paths:paths.length,areas:courtsAndWater.length});
  const slots=new Uint8Array(SLOTS);
  for(const [,slot,flag] of s.site.campusParts)slots[slot]|=flag;
  const sign=inscriptions();
  for(const [name,draw] of Object.entries({architecture,streetArt,skyline})){
    const m=Mesh();draw(m,sign);
    const {parts,vertices,data}=m.finish(),u=new Uint32Array(data.buffer);
    let vmax=0,missing=0,invalid=0;
    for(const batch of parts){
      for(let i=batch.offset/4;i<(batch.offset+batch.count*32)/4;i+=24){
        const slot=u[i+7]>>>8,mask=u[i+7]&255;
        if(slot&&((slots[slot]&mask)!==mask))missing++;
        for(let j=0;j<3;j++){
          const a=i+j*8,b=i+(j+1)%3*8;
          const size=Math.hypot(data[a]-data[b],data[a+1]-data[b+1],data[a+2]-data[b+2]);
          vmax=Math.max(vmax,size);
          if(!Number.isFinite(size)||!Number.isFinite(data[a+4]+data[a+5])||
            Math.hypot(data[a]-batch.x,data[a+2]-batch.z)>batch.radius+.05||
            u[i+7]!==u[a+7]||u[i+6]!==u[a+6])invalid++;
        }
      }
    }
    check(name+' finite, damage-linked triangles in each batch',!invalid&&!missing&&vmax<({architecture:240,streetArt:26,skyline:715})[name],
      {triangles:vertices/3,missing,invalid,longest:+vmax.toFixed(3)});
  }
  const blocked=skylineFor(103);
  check('Exterior lip blocks only a low boom crossing the edge of the map',
    !blocked([-404,-8,710],[0,0,1],9)&&blocked([-404,-8,710],[0,0,1],39)&&
    !blocked([-404,285,710],[0,0,1],125)&&blocked([160,-4,-713],[0,0,-1],20));
  const foliage=[];
  for(let id=0;id<9;id++){
    const levels=[template(id,true),template(id,false),silhouette(id)];
    const sizes=levels.map(a=>a.length/24);
    let height=0,span=0,invalid=0;
    for(const data of levels)for(let i=0;i<data.length;i+=8){
      const h=data[i+1],r=Math.hypot(data[i],data[i+2]);
      if(!Number.isFinite(h+r+data[i+3]+data[i+4]+data[i+5]))invalid++;
      height=Math.max(height,h);span=Math.max(span,r);
    }
    foliage.push({sizes,height,span,invalid});
  }
  check('Nine tree variants keep finite 3-D outlines and cheaper mid/far meshes',
    foliage.every(({sizes:[a,b,c],height,span,invalid})=>
       Number.isInteger(a+b+c)&&a>b&&b>2*c&&c>18&&height>.8&&height<1.6&&span>.6&&span<1.9&&!invalid),
    {triangles:foliage.map(f=>f.sizes)});
  check('No inscriptions clipped at the atlas limit',sign.words.size<256,{plaques:sign.words.size});
  const failed=[];
  for(const [name,,x,y,z,yaw] of views){
    const eye=y?[x,y,z]:flightLanding(grid,plan.bounds,[x,level(x,z)+1.75,z],yaw);
    const within=features.find(f=>!f.collar&&f.top+f.height>eye[1]&&inBlock(f,eye[0],eye[2]));
    if(within||Math.hypot(eye[0]-x,eye[2]-z)>.6||!eye.every(Number.isFinite))failed.push([name,within?.id,eye]);
  }
  check('All guided stops have an unobstructed origin',views.length>=36&&!failed.length,{count:views.length,failed});
  const linked=q=>arrival(new URLSearchParams(q));
  check('All 36 stops and 197 building links resolve only to approved views',
    views.every((v,i)=>linked('stop='+(i+1))===v)&&catalogue.every(f=>linked('building='+f.id)===overview(f))&&
    ['','stop=-1','stop=0','stop=99','stop=2.1','building=unknown','building=__proto__'].every(q=>!linked(q)));
  const invalid=catalogue.filter(f=>{
    const [,,x,y,z,a,b]=overview(f);
    return ![x,y,z,a,b].every(Number.isFinite)||!plan.contains(x,z)||buildingAt(x,y,z)||
      Math.abs(y-level(x,z))>105||!lookup(f.id).some(g=>g.id===f.id);
  });
  check('All labelled buildings have a viable overview and a search match',
    !invalid.length&&catalogue.length===197&&lookup('广寒宫')[0].id==='210'&&lookup('335栋')[0].id==='335'&&lookup('船池')[0].id==='216'&&lookup('北门牌坊')[0].id==='PAI',
    {total:catalogue.length,failed:invalid.map(f=>f.id)});
  const observations=catalogue.map(observation);
  const clear=observations.filter(o=>!o.fallback&&o.foliage===0&&o.walls===0);
  check('Building search fits the frontage without entering a different building or losing it behind a roof',
    observations.every(o=>!o.fallback&&o.total===15&&o.walls===0&&o.foliage<=4),
    {positions:observations.length,unobstructed:clear.length,targetsPerBuilding:15});
  const treeConflicts=catalogue.filter(f=>{
    const [,,x,y,z]=overview(f);
    return trees.some(t=>Math.hypot(Math.hypot(x-t.x,z-t.z)/t.r,
      (y-t.y-t.h*(t.k===2?.86:.69))/(t.h*(t.k===2?.236:.39)))<=1.12);
  });
  check('No overview camera inside a modelled tree crown',!treeConflicts.length,treeConflicts.map(f=>f.id));
  check('Camera clears projecting ledges and the galleries along blocks 161 and 162',
    observations.every(o=>clearOfEaves(...o.view.slice(2,5)))&&!clearOfEaves(385.1,30.8,-257.6));
  const start=c.people.map(p=>[p.x,p.z]),unsupported=c.people.filter(p=>{
    const hit=grid.ray(p.x,p.y+.37,p.z,0,-1,0,2.1);
    return !hit||hit.owner.kind!=='road'||Math.abs(hit.d-.37)>.04||!plan.contains(p.x,p.z);
  });
  check('Distinct, supported pedestrians across nine wards',c.people.length===432&&new Set(start.map(p=>p.join('/'))).size===432&&
    c.initial.every(a=>a>=20)&&!unsupported.length,{zones:c.initial,unsupported:unsupported.length});
  tick(180);
  const moved=c.people.filter((p,j)=>Math.hypot(p.x-start[j][0],p.z-start[j][1])>1).length;
  check('Pedestrians moving, no spontaneous falls or ground cuts',moved>305&&!c.totalHit&&!s.fallen&&!s.total&&!w.stats().diff,{moved,fallen:s.fallen,hits:c.totalHit});
  check('No spurious drop in the damage mask or district map',status().campus.bits.subarray(1).every(v=>v===127)&&q.stats.damage.every(v=>v===0));
  const c0={at:[23,8,5],vel:[0,2,0],stepLift:.06};
  const cam=metricState(c0);cam.at[2]=638.5;cam.vel=[4,5,6];
  check('Metric camera reads and writes vectors in the correct units',cam.at[0]===46&&c0.at[2]===319.25&&c0.vel[1]===2.5&&cam.stepLift===.12);
  for(const [id,list] of Object.entries({...entries,369:arenaEntries(byKey.get('369'))})){
    const f=byKey.get(id);
    for(const [a,u,v,width,n,rise,t,d,landing,base=0] of list){
      const [x,_,z]=axes(f.x,f.z,a)(u,0,v-3*d);
      const cam={at:[x,level(x,z)+1.75,z],vel:[0,0,0]};
      const mx=-Math.sin(a)*d,mz=Math.cos(a)*d;
      let max=-Infinity;
      for(let i=0;i<427;i++){
        walkDistrict(cam,grid,mx*.1,mz*.1,1/60,false,false,103);
        max=Math.max(max,cam.at[1]-f.top-1.75);
      }
      const along=(cam.at[0]-x)*mx+(cam.at[2]-z)*mz;
      check('Climb '+id+' at '+a.toFixed(2)+' bearing '+d,Math.abs(max-n*rise-base)<.036&&
        (id==='XT'?along>39:Math.abs(cam.at[1]-1.75-f.top-max)<.03),{max,along});
    }
  }
  for(const id of ['PAI','YC','S1','S2','S3']){
    const f=byKey.get(id),a=id==='YC'?1.765:id==='PAI'?.187:.193;
    const [x,_,z]=axes(f.x,f.z,a)(0,0,-6);
    const cam={at:[x,level(x,z)+1.75,z],vel:[0,0,0]};
    for(let k=0;k<120;k++)walkDistrict(cam,grid,-.1*Math.sin(a),.1*Math.cos(a),1/60,false,false,103);
    const dist=Math.hypot(cam.at[0]-x,cam.at[2]-z);
    check('Portal '+id+' walk-through remains open',dist>11.9,{dist});
  }
}
function movement(){
 const {s,c,w,q,act,tick,put,grid,road}=game();
 const x=-293.5,z=152.5;
 const a=put(0,x,z),b=put(1,x,z+9),high=put(2,x,z,12),far=put(3,x,z+17);
 act({tool:ACT.STEP,x,y:0,z,dx:0,dy:-1,alt:true});
 check('Stomp hits at actual x/z and spares a high or outlying bystander',
   a.hit&&b.hit&&!high.hit&&!far.hit&&a.force>b.force&&c.hits.stomp>=2,{inside:a.force,edge:b.force});
 const first=road(x,z);
 check('Heavy step cuts metre-space ground at the foot',first< -2.5&&first> -4.6&&Math.abs(road(x+18,z))<.015,{first});
 tick(112);
 check('Fallen pedestrian lands at deformed height',a.state===P.DOWN&&Math.abs(a.y-road(a.x,a.z))<.18,{height:a.y,road:road(a.x,a.z)});
 const walker=put(4,-275.63,104);
 act(encodePose(newPose(-280,0,98)));act(encodePose({...newPose(-280,0,110),run:true}));
 check('Swept lower limb hits a walker between physical samples',walker.hit&&c.hits.body>0);
 // Attack the rear wall of the same real, intact assembly. Distant shell bits
 // may not survive a physical cut. No damage is triggered by a held pose.
 const before=q.stats.bodyStructure;
 const origin=byKey.get('492');
 const xp=origin.x,zp=origin.z;
 act(encodePose(newPose(xp,0,zp-26)));act(encodePose({...newPose(xp,0,zp-9),run:true}));
 const body=q.stats.bodyStructure;
 check('Charging into the hall cuts structural parts',body>before&&q.stats.ramHits>0,{body});
 const prev=q.stats.bodyCells;
 act(encodePose({...newPose(xp,0,zp-9),run:true}));
 check('No duplicate cut while stationary',q.stats.bodyCells===prev);
 const prior=q.stats.stompStructure;
 act({tool:ACT.STEP,x:xp,y:0,z:zp+9,dx:0,dy:1,alt:true});tick(3);
 check('Actual lower walls and their visible surfaces retire together',
   q.stats.stompStructure>prior&&(q.campusState().bits[origin.slot]&15)!==15&&w.stats().diff===0,
   {surviving:q.campusState().bits[origin.slot],cut:q.stats.stompStructure});
 const near=put(5,-239,-93),outside=put(6,-239,-114);
 w.impact([-119.5,.05,-46.5],1.2);
 check('Ordinary explosive tools use local metric coordinates',near.hit&&!outside.hit&&c.hits.explosion>0);
 const target=fixtures.find(f=>f.type==='lamp'&&f.x>184&&f.z>300);
 const tree=trees.find(t=>t.x>239&&t.z>193);
 for(const o of [target,tree]){
   act({tool:ACT.STEP,x:o.x,y:o.y,z:o.z,dx:0,alt:true});
   tick(2);
   check('Destroy '+(o.type||'tree')+' and its art in the same place',!(q.campusState().bits[o.slot]&1),{slot:o.slot});
 }
 for(let i=0;i<8;i++)act({tool:ACT.STEP,x,y:road(x,z),z,dx:0,dy:1,alt:true});
 tick(5);
 const bottom=road(x,z),found=grid.ray(x,2,z,0,-1,0,25);
 check('Repeated stomps cannot excavate below the foot and camera limits',
   bottom<=-17.69&&bottom>=-17.71&&Math.abs(2-found.d-bottom)<.025&&w.stats().diff===0,
   {bottom,inventory:w.stats().diff});
}
function collapse(){
 const {s,q,w,c,grid,put,tick,road}=game();
 const f=s.frames[byKey.get('350').index],layer=f.levels[0];
 const upper=f.nodes.filter(n=>n.seat>0&&n.count);
 const slab=upper.find(n=>n.seat===1&&n.kind==='slab');
 const x=2*slab.data.x,z=2*slab.data.z;
 for(const n of f.nodes.filter(n=>n.seat===0&&n.count)){
   const lost=n.data.cells,kg=n.data.kg;s.edit(n,[]);
   s.burnt+=lost;s.total+=lost;s.detachedKg+=kg;s.fallen+=lost;
 }
 const p=put(0,x,z),side=put(1,x+38,z),above=put(2,x,z,35);
 const b=s.onRelease(upper,0,layer.support,layer),start=b.y;
 check('Released slab starts above the pedestrian',b.kg>5000&&!p.hit&&!c.overlaps(p,q.bodyMetres(b)),{name:f.name,kg:b.kg});
 tick(9);
 check('Empty space below the falling slab does not cause damage',!p.hit&&b.y<start&&!c.overlaps(p,q.bodyMetres(b)));
 let warned=false;
 for(let i=0;i<90&&!p.hit;i++){
   if((p.state===P.ALERT||p.state===P.FLEE)&&!p.hit)warned=true;
   tick(1);
 }
 check('Falling mass warns the walker before contact',warned&&c.roofWarnings>0,{warnings:c.roofWarnings});
 check('Physical collapse hits only the person in its path',
   c.hits.collapse>0&&p.hit&&!side.hit&&!above.hit&&w.stats().diff===0,
   {tick:w.tick,cause:c.lastHit,drop:2*(start-b.y)});
 tick(100);
 check('Falling masonry reaches the ground without losing volume',
   q.stats.groundCells>0&&w.stats().diff===0,{volume:q.stats.groundCells,point:road(x,z)});
}
function debris(){
 const {w,c,tick,put}=game();
 const x=-291,z=96;
 const body=w.place('loose stock',new Model().box([(x-2)/2,4.5,(z-2)/2],[(x+2)/2,6,(z+2)/2],1),
   {mode:'free',velocity:[0,-3.5,0]});
 const p=put(0,x,z),side=put(1,x+8,z);
 for(let i=0;i<95&&!p.hit;i++)tick(1);
 check('Fast moving debris contacts a bystander in metres',body&&c.hits.debris>0&&p.hit&&!side.hit&&w.stats().diff===0,
   {tick:w.tick,last:c.lastHit});
}
function burst(){
 const {s,q,w,c,act,tick,road,status,put}=game();
 const x=-293.5,z=152.5;
 act({tool:ACT.ALERT,x,y:0,z});tick(54);
 const out=c.summary();
 check('Nearby crowd starts to flee before the blast',out.states[P.FLEE]>8&&out.fleeing<432&&!c.hits.wave,{running:out.states[P.FLEE]});
 const close=put(0,x+5,z),middle=put(1,x-101,z+7),far=put(2,434,-701);
 act({tool:ACT.BIRTH,x,y:0,z});
 tick(2);
 check('Pressure travels with a finite front',close.hit&&!middle.hit&&!far.hit&&q.stats.wave<50&&q.stats.transforms===1);
 tick(67);
 const radius=q.stats.wave;
 check('Delayed impulse reaches the next zone',middle.hit&&radius>400&&radius<800&&!far.hit,{radius});
 tick(138);
 const a=status(),mask=a.campus.bits,base=byKey.get('492'),outside=byKey.get('N0');
 const struck=features.filter(f=>mask[f.slot]!==127).length;
 const affected=c.summary().affected;
 check('One 1080 m transformation across the expanded districts',
   q.stats.wave===RANGE&&q.stats.transforms===1&&q.stats.structures>95&&q.stats.sectorHits.filter(n=>n>0).length>=7,
   {structures:q.stats.structures,stations:struck,radius:q.stats.wave,hits:q.stats.sectorHits});
 check('Crater and footprint respect real distances in both axes',road(x,z)<-10&&road(x,z)>-17.71&&road(x+152,z)>-1,
   {centre:road(x,z),outside:road(x+152,z)});
 check('Destroyed hall has no floating roof or entrance',!(mask[base.slot+base.levels-1]&48)&&!(mask[base.slot]&79));
 check('Explosion affects people with no second impulse',affected>20&&c.hits.wave<=c.people.length&&
   c.people.every(p=>[p.x,p.y,p.z,p.vx,p.vy,p.vz].every(Number.isFinite))&&w.stats().diff===0,
   {affected,hits:c.hits,diff:w.stats().diff});
 check('Map surface and loss report follow the actual destruction',a.town.places.filter(Boolean).length===9&&a.town.blocks[6*base.index+5]>.8);
 act({tool:ACT.EXIT,x,y:0,z});tick(10);
 check('Leaving the giant keeps the crater',road(x,z)<-10&&!q.pose&&!w.stats().diff);
}
function margins(){
 const {s,c,w,q,put,act,tick,grid,road}=game();
 // A real impact beyond the old signed z range must stay at that end of
 // campus. In particular, a far sector must not mirror into this footprint.
 const x=-130,z=-666;
 const a=put(0,x,z),anchor=put(1,x,540);
 const deep=road(x,z),mirror=road(x,540);
 act({tool:ACT.STEP,x,y:deep,z,dx:0,dy:-1,alt:true});tick(4);
 check('The north edge is walkable, destructible and does not wrap',
   a.hit&&!anchor.hit&&road(x,z)<deep-2&&road(x,540)===mirror&&Math.abs(grid.ray(x,4,z,0,-1,0,21).d-4+road(x,z))<.032);
 const start=byKey.get('PAI');
 const end=byKey.get('S1');
 act({tool:ACT.BIRTH,x,y:deep,z});tick(210);
 const state=q.campusState();
 check('A near-boundary blast ends at 1080 m and spares the opposite gate',
   q.stats.wave===1080&&!(state.bits[start.slot]&48)&&state.bits[end.slot]===127&&road(x,540)===mirror&&!w.stats().diff,
   {north:state.bits[start.slot],south:state.bits[end.slot],diff:w.stats().diff});
 const south=road(end.x,end.z);
 act({tool:ACT.BIRTH,x:end.x,y:south,z:end.z});tick(209);
 check('Second event destroys the opposite gate and a separate patch of soil',
   !(q.campusState().bits[end.slot]&48)&&q.stats.transforms===2&&road(end.x,end.z)<south-8&&!w.stats().diff,
   {count:q.stats.transforms,second:road(end.x,end.z),diff:w.stats().diff});
}
survey();movement();collapse();debris();burst();margins();
console.log('Campus checks passed:',passed);
