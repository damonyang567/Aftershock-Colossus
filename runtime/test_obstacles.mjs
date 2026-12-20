// Bench the local path against real tilted slabs, a walkable doorway,
// and the former failure where a blocked walker kept floating over a hole.
import assert from 'node:assert/strict';
import {World,Model} from '../aftershock-src/solid/index.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {nearRoad,shortPath} from './colossus/escapePath.mjs';
import {withColossus} from './colossus/physics.mjs';
import {excavate} from './colossus/terrain.mjs';
import {StreetObstacles,blocksPath} from './colossus/streetObstacles.mjs';
import {underRubble} from './colossus/fallenContact.mjs';
import {PERSON as P} from './colossus/peopleState.mjs';
let tests=0;
const check=(label,v,detail={})=>{assert.ok(v,label+' '+JSON.stringify(detail));tests++;console.log('[PASS]',label,JSON.stringify(detail));};
const twin=communityGames.find(g=>g.id===100);
const boot=()=>new World(withColossus(twin));
const actor=(x=0,y=0,z=18)=>({x,y,z,scale:1});
function drop(w,name,model){
  assert.ok(w.place(name,model,{mode:'free'}));
  const body=w.solver.moves.all.find(b=>b.units.some(u=>u.object===name));
  assert.ok(body);body.sleep=true;return body;
}
const table=new StreetObstacles(),w=boot();
const beam=(key,y,z=20)=>drop(w,key,new Model().box([-2,y,z-.054],[2,y+.077,z+.055],1));
const narrow=beam('under knees',.24),lintel=beam('arch',2.18),hip=beam('hip beam',.87),head=beam('low lintel',1.52);
const p=actor();
for(const b of [narrow,hip,head]){
  table.refresh([b]);
  check('A thin obstacle between two clear endpoints is detected',!underRubble(p,[b])&&!underRubble(actor(0,0,22),[b])&&table.blocks(p,0,0,22));
  check('A walker passing beside the obstacle is clear',!table.blocks(actor(3),3,0,22));
}
table.refresh([lintel]);
check('Open space below a lintel stays usable',!table.blocks(p,0,0,22));
table.refresh([hip]);
hip.sleep=false;hip.vx=.285;
check('Slowly settling material still blocks a walker',table.blocks(p,0,0,22));
hip.vx=1.5;check('Moving debris is immediately returned to collision processing',!table.blocks(p,0,0,22));
hip.sleep=true;table.refresh([]);
check('Removed obstacles do not leave invisible walls',!table.blocks(p,0,0,22));
const door=drop(boot(),'passage',new Model().box([-2,.18,20],[-.66,2.3,20.18],1)
 .box([.66,.18,20],[2,2.3,20.18],1).box([-2,2.3,20],[2,2.61,20.18],1));
table.refresh([door]);
check('Doorway is traversable but the jambs are solid',!table.blocks(p,0,0,22)&&table.blocks(actor(-.76),-.76,0,22)&&table.blocks(actor(.76),.76,0,22));
check('A shallow initial overlap permits retreat only',!blocksPath(actor(-1,0,19.81),door,-1,0,19.1)&&blocksPath(actor(-1,0,19.81),door,-1,0,21.2));
const ca=Math.cos(.737),sa=Math.sin(.737);
door.r.set([ca,0,-sa,0,1,0,sa,0,ca]);
check('The notch turns with the actual resting body',!table.blocks(p,0,0,22)&&table.blocks(actor(-1),-1,0,22));
table.refresh([door,narrow,lintel,hip]);
let disagree=0,hit=0,miss=0;
let seed=475;
const val=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>0)/4294967296;
for(let i=0;i<4000;i++){
 const x=16*val()-8,z=12+16*val(),x2=x+10*val()-5,z2=z+10*val()-5;
 const q=actor(x,val()-.5,z),y=val()-.5;
 const a=[door,narrow,lintel,hip].some(b=>blocksPath(q,b,x2,y,z2));
 if(a)hit++;else miss++;
 if(table.blocks(q,x2,y,z2)!==a)disagree++;
}
check('Spatial buckets agree with the full set of rotated spans',!disagree&&hit>100&&miss>100,{disagree,hit,miss});
for(const state of [P.WALK,P.ALERT,P.WAIT,P.FLEE]){
 const h=boot(),e=h.state.colossus,c=e.crowd,p=c.people[0];
 Object.assign(p,{...actor(0,0,20),state,until:24,immune:0,scared:18,goal:-1,groundSeen:0,hit:false});
 c.reindex();
 e.stats.groundCells+=excavate(h.solver,e.roads,{x:p.x,z:p.z,rx:6,depth:4.2});
 // Simulate a disconnected graph or a waiting animation. The foot
 // support check must not depend on successfully picking a new route.
 c.choose=()=>false;
 for(let k=0;k<6;k++)h.step();
 check('Support loss breaks an idle or blocked state '+state,p.state===P.AIR&&c.hits.fall===1,{state:p.state,y:p.y});
 for(let k=0;k<65;k++)h.step();
 check('Landed on the exposed surface '+state,p.y< -3&&p.state===P.DOWN&&h.stats().diff===0,{height:p.y});
}
{
 const h=new World(withColossus(aftershock)),c=h.state.colossus.crowd,p=c.people[0];
 // Two real edge cases captured from different three-blast trials.
 Object.assign(p,actor(-146.529756,.935294,-22.04636),{state:P.DOWN,until:42,immune:0,force:3});
 const top=c.field.ray(p.x,1.7,p.z,0,-1,0,1,false);
 for(let j=0;j<10;j++)h.step();
 check('Low bench lip clears the soles when rising',top?.owner?.kind==='prop'&&
   Math.abs(1.7-top.d-p.y)<.0001,{y:p.y});
 for(const o of c.people.slice(1))o.state=P.SHELTER;
 Object.assign(p,actor(-236.999978,.1875,-66.961515),{state:P.FLEE,goal:-1,scared:33,localGoal:null,
   speed:0,heading:Math.PI,yaw:Math.PI,vxThreat:-238.51,vzThreat:-61.16});
 c.reindex();
 const dir=shortPath(c,p);
 check('A railing at the toes blocks the direct path while leaving a side exit',
   !!dir&&nearRoad(c.field,p.x,p.z-.02,p)===Infinity,{dir});
 const x=p.x,z=p.z;p.localGoal=dir;
 for(let j=1;j<=22;j++){c.time=.17+j*.05;c.walk(p,.05,null);}
 const distance=Math.hypot(p.x-x,p.z-z);
 check('The turn clears the railing without clipping the top',distance>1.2&&p.state===P.FLEE&&p.y<.3,{distance});
}
console.log('Street obstacle checks passed:',tests);
