// node runtime/test_campus_collision.mjs
// These runs drive the normal pose/step messages. No forced s.release,
// edits, test-only damage multiplier or fabricated visual states.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {level} from './campus/elevation.mjs';
import {closeup} from './campus/locator.mjs';
import {map} from './campus/build.mjs';
import {MAX_RECORDS} from './campus/damage.mjs';
import {byKey,PLANT_START,ROOM_START,SLOTS} from './campus/records.mjs';
import {newPose,encodePose,ACT} from './colossus/rig.mjs';
import {roadLevel} from './colossus/terrain.mjs';
let ok=0;
function check(title,test,data={}){
 assert.ok(test,title+' '+JSON.stringify(data));ok++;console.log('[PASS]',title,JSON.stringify(data));
}
const mass=f=>f.nodes.reduce((v,n)=>v+(n.loose?0:n.data.kg),0);
const frame=(s,id)=>s.frames[byKey.get(id).index];
const start=f=>{
 const ps=f.levels[0].posts;
 return [Math.min(...ps.map(p=>p.x))+Math.max(...ps.map(p=>p.x)),Math.min(...ps.map(p=>p.z))*2-2,Math.max(...ps.map(p=>p.z))*2+6];
};
function inspect(q,s,measures){
 const v=q.campusState();
 if(!v.damage)return;
 const data=v.damage;
 assert.ok(data.length<=MAX_RECORDS*4&&data.every(Number.isFinite));
 assert.equal(v.visible[0],127);
 let total=0,poses=0;
 // Staircase contact can precede any load-bearing hit.
 for(let id=1;id<SLOTS;id++){
   if(id===PLANT_START)id=ROOM_START;
   const word=v.visible[id],holes=(word>>>8)&31,moves=(word>>>13)&7;
   let at=(word>>>16)*4;
   assert.ok(at+holes*8+moves*16<=data.length);
   if(!holes&&!moves)continue;
   total+=holes;poses+=moves;
   for(let j=0;j<holes;j++,at+=8){
     for(let k=0;k<3;k++)assert.ok(data[at+k]<data[at+4+k]);
     const flag=data[at+3];
     assert.ok(flag&word); // only reachable records
     if((flag&15)&&!(v.bits[id]&flag))measures.partial=true;
   }
   for(let j=0;j<moves;j++,at+=16){
     const flags=data[at];
     const rows=[4,8,12].map(k=>data.subarray(at+k,at+k+4));
     assert.ok((word&flags)===flags);
     for(const a of rows)assert.ok(Math.abs(Math.hypot(a[0],a[1],a[2])-1)<.001);
     const cur=s.moves.all.some(b=>rows.every((r,i)=>
       Math.abs(r[0]-b.r[i])+Math.abs(r[1]-b.r[i+3])+Math.abs(r[2]-b.r[i+6])<.00001&&
       Math.abs(r[0]*2*b.cx+r[1]*2*b.cy+r[2]*2*b.cz+r[3]-2*[b.x,b.y,b.z][i])<.00028));
     assert.ok(cur,'A render transform must match a live physics body in metres');
     if(rows[1][1]<.99999)measures.tilt=true;
   }
 }
 assert.equal(poses,v.moving);assert.equal(total,v.openings);
 measures.holes=Math.max(total,measures.holes);measures.carriers=Math.max(poses,measures.carriers);
}
function build(){
 const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,q=w.state.colossus;
 const log={partial:false,tilt:false,holes:0,carriers:0,drop:0,peak:0};
 const act=a=>w.act({owner:1,seed:37643,tick:w.tick+1,...a});
 const tick=n=>{
   for(let j=0;j<n;j++){
     w.step();
     const stats=w.stats();
     assert.equal(stats.diff,0,'material mismatch at tick '+w.tick);
     assert.ok(Number.isFinite(stats.kg)&&stats.burnt>=0&&stats.standing>=0);
     log.peak=Math.max(log.peak,stats.bodies);
     for(const b of s.moves.all){
       assert.ok(Number.isFinite(b.x+b.y+b.z+b.wx+b.wy+b.wz));
       if((b.frameKg||b.campusFall)&&b.kg>1500)log.drop=Math.max(log.drop,2*(b.cy-b.y));
     }
     for(const e of s.effects){
       if(e.dust)assert.ok(e.dust.every(Number.isFinite),'bad packed dust');
       if('y' in e||e.k===4)assert.ok(Number.isFinite(e.x+e.y+e.z),'bad effect '+w.tick+' '+e.k);
     }
     if(w.tick%6===0){w.snapshot();s.effects.length=0;}
     if(w.tick%3===0)inspect(q,s,log);
   }
 };
 const step=(x,z,heavy)=>{act({tool:ACT.STEP,x,z,y:0,dx:0,dy:1,mat:1,alt:heavy});};
 function move(id,{stop=Infinity,pace=2,run=true}={}){
   const f=frame(s,id),[x,z,Z]=start(f);
   act({tool:ACT.EXIT,x,y:0,z});tick(1);
   const end=Math.min(stop,67,Z-z+2);
   let g;
   for(let i=-14;i<=end;i+=pace){
     g=newPose(x,Math.min(0,byKey.get(id).top),z+i);
     g.run=run;g.pace=1;g.phase=(i*.025+1.2)%1;
     act(encodePose(g));tick(3);
   }
   return g;
 }
 tick(4);
 return {s,w,q,act,tick,step,move,log};
}
function severe(){
 const {s,w,q,act,tick,step,move,log}=build();
 const f=frame(s,'492'),other=frame(s,'571'),kg=mass(f),far=mass(other);
 const g=newPose(-293.5,0,152.5,-.2);
 act(encodePose(g));tick(18);act(encodePose(g));tick(8);
 check('An idle giant creates neither damage nor a nuclear wave',!q.stats.transforms&&!q.stats.bodyCells&&!q.stats.wave&&w.stats().kg===0);
 move('492');tick(150);
 const now=q.stats;
 check('Ram chips are real solver inventory',now.ramHits&&now.contactStock>0&&now.collisionPieces>0&&w.stats().moving>0,{pieces:now.collisionPieces,cells:now.contactStock});
 check('Loss of the bay precedes a native floor release',f.failed&&now.localFalls&&now.floorDrops&&now.storyReleases&&mass(f)<kg*.46,
   {failed:f.failed,local:now.floorDrops,standing:+(mass(f)/kg).toFixed(3)});
 check('Cut-away art follows a translating and turning physics body',log.carriers>0&&log.partial&&log.tilt&&log.drop>1.3,log);
 check('A remote undamaged hall retained every original member',mass(other)===far);
 const site=byKey.get('492'),road=()=>roadLevel(q.roads,site.x*.5,site.z*.5)*2;
 const y=road(),prior=now.crushedRubble;
 for(let j=0;j<3;j++){step(site.x,site.z-3*j,true);tick(24);}
 check('A second stomp breaks rotated debris and deforms the ground',now.crushedRubble>prior&&now.rubbleCells>0&&road()<y-.28,
   {fragments:now.crushedRubble-prior,lowered:+(y-road()).toFixed(3)});
 tick(70);
 check('No orphaned release tasks or volume drift',!q.fracture.jobs.length&&!q.fracture.watch.size&&!w.stats().diff);
}
function graze(){
 const {s,w,q,act,tick,step,move,log}=build(),f=frame(s,'571'),kg=mass(f);
 const g=move('571',{stop:-6,pace:1,run:false});
 const prev=q.stats.bodyCells;
 act(encodePose(g));tick(87);
 check('Glancing contact opens a local hole and leaves most of the building standing',
   prev>0&&q.stats.bodyCells===prev&&log.partial&&mass(f)>kg*.68&&mass(f)<kg&&!f.failed&&q.stats.localFalls>0,
   {lost:+(1-mass(f)/kg).toFixed(3),holes:log.holes});
 const p=frame(s,'216'),base=mass(p),prior=q.stats.floorDrops;
 move('216');tick(94);
 check('A hit in a long wing does not erase its unstruck ends',q.stats.floorDrops>prior&&mass(p)>base*.59&&!p.failed&&w.stats().diff===0,
   {drops:q.stats.floorDrops-prior,remaining:+(mass(p)/base).toFixed(3)});
 const h=frame(s,'537'),col=h.levels[0].posts[0],a=q.stats.stompStructure,n=q.stats.localFalls;
 step(2*col.x,2*col.z,true);tick(104);
 check('Stomp at a real bearing breaks only local material first',q.stats.stompStructure>a&&q.stats.localFalls>n&&q.stats.groundCells>0,{full:h.failed,drops:q.stats.localFalls-n});
}
function turning(){
 const {w,q,act,tick,move,log}=build();
 const g=move('350',{stop:-4,run:false,pace:1}),before=q.stats.turnHits;
 for(let i=0;i<12;i++){g.yaw+=.149;act(encodePose(g));tick(3);}
 tick(63);
 check('Rotating through an exterior sweeps material out of the wall',q.stats.turnHits>before&&q.stats.collisionPieces>0&&log.holes>0,{turn:q.stats.turnHits-before});
 const n=q.stats.localFalls,d=q.stats.contactStock;
 act({tool:ACT.EXIT,x:g.x,y:0,z:g.z});tick(2);
 act({tool:ACT.BIRTH,x:g.x,y:0,z:g.z});tick(189);
 check('A normal blast after a collision still completes and does not count contact twice',q.stats.wave===1080&&q.stats.localFalls===n&&d===q.stats.contactStock&&w.stats().diff===0);
 const v=q.campusState(),base=byKey.get('350');
 check('Bombed-out walls do not regain a pristine overlay after the wave',
   !((v.visible||v.bits)[base.slot]&15)&&!w.stats().diff,
   {wave:q.stats.wave,diff:w.stats().diff});
}
function longWall(){
 const {w,s,q,act,tick,log}=build();
 const f=byKey.get('103'),a=frame(s,'103');
 const [,,x,,z,yaw]=closeup(f);
 const facade=s.site.campusParts.find(([n,slot,flag])=>slot===f.slot&&flag===1&&n.kind==='wall');
 const [wall,,,original]=facade;
 const towards=i=>{
   const g=newPose(x+i*Math.sin(yaw),-.4,z+i*Math.cos(yaw),yaw);
   g.run=true;g.pace=1;g.phase=(i*.025)%1;
   act(encodePose(g));tick(5);
 };
 for(let i=0;i<=22;i+=2)towards(i);
 const v=q.campusState(),word=v.visible[f.slot],saved=wall.data.cells/original;
 let maxX=-Infinity;
 for(let j=0;j<((word>>>8)&31);j++){
   const k=4*(word>>>16)+8*j;
   if(v.damage[k+3]===1)maxX=Math.max(maxX,v.damage[k+4]);
 }
 const far=wall.runs.some(r=>r[3]/40>maxX+8);
 check('Secondary contact leaves distant windows and their original physical wall in place',
   q.stats.panelBreaks>0&&!wall.loose&&(word&1)&&!(v.bits[f.slot]&1)&&saved>.42&&Number.isFinite(maxX)&&far,
   {brokenPanels:q.stats.panelBreaks,remaining:+saved.toFixed(3),rightEdge:+maxX.toFixed(2)});
 const early=mass(a);
 for(let i=24;i<=58;i+=2)towards(i);
 tick(125);
 check('Progressive loss of storeys under sustained pressure',q.stats.floorDrops&&a.failed&&mass(a)<early*.45&&log.tilt&&log.carriers&&w.stats().diff===0,
   {released:a.failed,holes:log.holes,carriers:log.carriers,peak:log.peak,volumeError:w.stats().diff});
}
function openStructures(){
 for(const id of ['PAI','E5']){
   const {w,q,s,act,tick,step}=build();
   const d=byKey.get(id),f=frame(s,id),ps=f.levels[0].posts;
   const kg=mass(f),score=p=>-p.z*.7+p.x*.3;
   const post=ps.slice().sort((a,b)=>score(b)-score(a))[0];
   const x=2*post.x,z=2*post.z,yaw=Math.atan2(d.x-x,d.z-z);
   for(let i=0;i<=6;i++){
     const a=x-(16-i*3)*Math.sin(yaw),b=z-(16-i*3)*Math.cos(yaw);
     const g=newPose(a,level(a,b),b,yaw);g.run=true;g.phase=(.132+i*.079)%1;g.pace=1;
     act(encodePose(g));tick(4);
   }
   step(x,z,true);tick(98);
   const bearing=ps.filter(p=>!p.loose&&!p.failed&&p.area>.0008).length;
   check(id+' releases its damaged span and retains supported ends',
     q.stats.floorDrops>0&&!f.failed&&bearing>0&&bearing<ps.length&&mass(f)>.39*kg&&mass(f)<kg&&w.stats().diff===0,
     {parts:q.stats.floorDrops,bearing,posts:ps.length});
 }
}
openStructures();longWall();severe();graze();turning();
console.log('Campus impact checks passed:',ok);
