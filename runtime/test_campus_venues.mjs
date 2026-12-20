// Verify that both gallery openings actually reach the ground floor.
// Includes the packed (player) grid and solver grid. No forced destruction.
import assert from 'node:assert/strict';
import {walkDistrict} from './colossus/humanMotion.mjs';
import {byKey} from './campus/records.mjs';
import {makeFloor,deckSlot} from './campus/roomArt.mjs';
import {Standing} from '../aftershock-src/standing.js';
import {record} from '../aftershock-src/solid/packet.js';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {map} from './campus/build.mjs';
import {features} from './campus/records.mjs';
import {metricGrid} from './campus/metres.mjs';
import {insideView} from './campus/indoorView.mjs';
import {at,baseY,ceilingY,planFor,useOf,floorFor} from './campus/spaces.mjs';
import {kit} from './campus/roomKits.mjs';
const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,packed=new Standing(),grid=metricGrid(packed);
for(const n of s.nodes)if(!n.loose)packed.edit(n.id,record(n.id,n.peek(),0,n.surface,n.blend).data);

const physical=metricGrid(s.field),q=w.state.colossus;
let checks=0;
function check(label,ok,data={}){
 assert.ok(ok,label+' '+JSON.stringify(data));console.log('[PASS]',label,JSON.stringify(data));checks++;
}
for(const id of ['492','487']){
 const f=byKey.get(id),a=floorFor(f,0).venue,h=floorFor(f,1).venue;
 assert.deepEqual(a.opening,h.opening);
 const stage=a.shape(a.end-.39,0,0,0);
 const desired=baseY(f,0)+2.66;
 let clear=0;
 for(let j=0;j<2;j++){
    const stat=kit(f,j),mesh=makeFloor(f,j);
    const count=stat.filter(o=>o.tag==='stage').length;
    assert.equal(count,j===0?1:0);
    assert.ok(mesh.count>150&&stat.some(o=>o.tag==='audience'&&o.core));
    for(const o of stat){
       if(j&&o.venue)assert.ok(Math.abs(o.x-h.opening.x)*2>=o.w+h.opening.w||
             Math.abs(o.z-h.opening.z)*2>=o.d+h.opening.d);
    }
    for(const where of [grid,physical]){
       const [,,x,y,z]=insideView(f,j,where),aim=[stage.x-x,desired-y,stage.z-z],l=Math.hypot(...aim);
       const hit=where.ray(x,y,z,...aim.map(v=>v/l),l,false);
       if(!hit)clear++;
    }
    // No thin art spanning the second slab's opening. Test the centre
    // of the void as well as each side while allowing real cornice trim.
    const p=mesh.data;
    const opening=a.opening;
    for(const g of mesh.groups.filter(t=>t.slot===deckSlot(f,1)&&t.bit===16))for(let k=g.start;k<g.end;k+=12){
       if(Math.abs(p[k+1]-baseY(f,1))>.38)continue;
       const rx=Math.abs(p[k+3])*p[k+4]+Math.abs(p[k+7])*p[k+6];
       const rz=Math.abs(p[k+7])*p[k+4]+Math.abs(p[k+3])*p[k+6];
       if(rx<1||rz<1)continue;
       assert.ok(Math.abs(p[k]-opening.x)*2>opening.w+rx-.168||Math.abs(p[k+2]-opening.z)*2>opening.d+rz-.168);
    }
 }
 check(id+' single stage, two unobstructed views in both representations',clear===4,{clear});
 let openings=0;
 for(const where of [grid,physical])for(const u of [.146,1.532,2.916]){
   const p=a.shape(u,0,0,0),start=baseY(f,0)+.089,ray=where.ray(p.x,start,p.z,0,1,0,12,false);
   if(ray&&Math.abs(start+ray.d-ceilingY(f,1))<.04)openings++;
 }
 check(id+' real line of sight through the gallery slab',openings===6,{openings});
 for(const j of [0,1]){
   const [,,x,y,z,yaw]=insideView(f,j,grid),c={at:[x,y,z],vel:[0,0,0],yaw,stepLift:0};
   const speed=.086;
   for(let k=0;k<63;k++)walkDistrict(c,grid,Math.sin(yaw)*speed,Math.cos(yaw)*speed,1/60,false,false,103);
   const moved=Math.hypot(c.at[0]-x,c.at[2]-z);
   if(!j)check(id+' aisle is walkable',moved>5.32&&Math.abs(c.at[1]-y)<.06,{moved});
   else{
     const rail=h.shape(h.lip-.07,0,0,0);
     const u=c.at[0]-rail.x,v=c.at[2]-rail.z;
     const margin=-u*Math.cos(h.angle)-v*Math.sin(h.angle);
     assert.ok(Math.abs(u*Math.sin(h.angle)-v*Math.cos(h.angle))<h.border);
     check(id+' balcony rail stops a normal stride',margin>.215&&margin<.455&&Math.abs(c.at[1]-y)<.05,{margin});
   }
 }
 if(id==='487'){
    for(const t of [-1,1]){
      const point=a.shape(a.end-2.92,t*9.818,0,0);
      const h=grid.ray(point.x,ceilingY(f,0)+.119,point.z,Math.cos(a.angle),0,Math.sin(a.angle),3,false);
      check('Proscenium pier '+t+' is solid at gallery height',h&&h.d>1.49&&h.d<1.59,{d:h?.d});
    }
 }
 const [,,x,y,z]=insideView(f,0,physical),aim=[stage.x-x,desired-y,stage.z-z];
 const dir=aim.map(u=>u/Math.hypot(...aim)),p=s.field.ray(x/2,y/2,z/2,...dir,30,false);
 assert.ok(p&&p.owner.frame.feature===f.index);
 const [dx,dy,dz]=dir,ox=x/2,oy=y/2,oz=z/2;
 const old=p.owner.data.cells;
 w.act({owner:1,tick:w.tick+1,seed:4718,tool:1,mat:0,x:ox+p.d*dx,y:oy+p.d*dy,z:oz+p.d*dz,dx,dy,dz,ox,oy,oz});
 for(let i=0;i<8;i++)w.step();
 const now=q.campusState(),word=now.visible?.[f.roomSlot]||0;
 check(id+' cutting the stage leaves the rest of the gallery and a local opening',
   p.owner.data.cells<old&&!!(word&1)&&((word>>>8)&31)>0&&w.stats().diff===0&&!!(now.bits[f.roomSlot+1]&1),
    {loss:old-p.owner.data.cells,openings:(word>>>8)&31,diff:w.stats().diff});
}
console.log('Venue checks passed:',checks);
