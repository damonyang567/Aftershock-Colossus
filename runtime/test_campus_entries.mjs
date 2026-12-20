import {entryView,closest} from './campus/entryView.mjs';
import {arrival} from './campus/tour.mjs';
import {entryCuts} from './campus/entryCuts.mjs';
import {MAX_RECORDS} from './campus/damage.mjs';
import {entryArt} from './campus/entryArt.mjs';
import assert from 'node:assert/strict';
import {baseY} from './campus/spaces.mjs';
import {byKey,inBlock} from './campus/records.mjs';
import {level} from './campus/elevation.mjs';
import {entries,entryPosition,entryFor,opening,stopped,travelMask,panel,jamb} from './campus/entry.mjs';
import {walkDistrict} from './colossus/humanMotion.mjs';
import {ACT} from './colossus/rig.mjs';
import {clearBody} from './colossus/returnWalk.mjs';
import {Standing} from '../aftershock-src/standing.js';
import {record} from '../aftershock-src/solid/packet.js';
import {World} from '../aftershock-src/solid/index.js';
import {asGame} from '../aftershock-src/games/districtGame.js';
import {withColossus} from './colossus/physics.mjs';
import {map} from './campus/build.mjs';
import {features} from './campus/records.mjs';
import {metricGrid} from './campus/metres.mjs';
const w=new World(withColossus(asGame({id:103,map}))),s=w.solver,packed=new Standing(),grid=metricGrid(packed);
for(const n of s.nodes)if(!n.loose)packed.edit(n.id,record(n.id,n.peek(),0,n.surface,n.blend).data);

const physics=metricGrid(s.field),q=w.state.colossus;
const check=(name,ok,details={})=>{
 assert.ok(ok,name+' '+JSON.stringify(details));console.log('[PASS]',name,JSON.stringify(details));
};
function cast(d,alt,v=d.stand){
 const [x,z]=entryPosition(d,v);
 w.act({tool:ACT.DOOR,owner:1,tick:w.tick+1,mat:d.f.index,x,y:d.cy+1.75,z,alt,seed:84});
}
function step(n){
 for(let j=0;j<n;j++){
    w.step();
    if(w.tick%10===0){w.snapshot();s.effects.length=0;}
    assert.equal(w.stats().diff,0);
 }
 for(const {sliders:n} of s.site.entries)if(!n.loose)
    packed.edit(n.id,record(n.id,n.peek(),0,n.surface,n.blend).data);
}
const local=(d,cam)=>40*((cam.at[0]-d.cx)*d.nx+(cam.at[2]-d.cz)*d.nz)+d.leaf;
function camAt(d,v=d.stand,u=0){
 const [x,z]=entryPosition(d,v,u),y=(v>0?level(x,z):d.cy)+1.75;
 return {at:[x,y,z],vel:[0,0,0]};
}
function move(cam,d,g,signed){
 const n=Math.ceil(Math.abs(signed/4));
 for(let j=0;j<n;j++)walkDistrict(cam,g,d.nx*signed/40/n,d.nz*signed/40/n,1/60,false,false,103);
 for(let j=0;j<12;j++)walkDistrict(cam,g,0,0,1/60,false,false,103);
 return local(d,cam);
}
const N=entries.length;
check('One real portal per campus interior',N===186&&s.site.entries.length===N&&new Set(entries.map(d=>d.slot)).size===N);
const errors=[];
function walk(open){
 for(const g of [grid,physics]){
  for(const d of entries){
   for(const u of [0,8,-8]){
     const c=camAt(d,d.stand,u);
     const end=move(c,d,g,-d.stand-d.inside);
     if(open){
       const inside=inBlock(d.f,c.at[0],c.at[2]),h=c.at[1]-baseY(d.f,0);
       const v=move(c,d,g,d.stand+d.inside);
       if(Math.abs(end+d.inside)>.1||!inside||Math.abs(h-1.75)>.029||Math.abs(v-d.stand)>.1)
          errors.push([d.f.id,u,Math.round(end),d.inside,h,Math.round(v),d.stand]);
     }else if(end<d.leaf+9||end>d.leaf+16)errors.push([d.f.id,u,end,d.leaf]);
   }
  }
 }
 if(errors.length)console.log('Exceptions',JSON.stringify(errors.slice(0,16)));
 check(open?'Open leaves admit entry and return on both decoded and worker grids':'Shut leaves stop the capsule in front of the panel',!errors.length,{paths:N*6});
}
walk(false);
for(const d of entries)cast(d,true,d.stand+285);
step(2);
check('Remote commands cannot move a door',q.stats.doorUses===0);
for(const d of entries)cast(d,true);
step(7);
const partial=q.campusState();
check('Doors change real collision stock over multiple ticks',entries.every(d=>{
 const code=partial.doors[d.f.index],a=code&travelMask;
 return a>0&&a<d.length&&(code&opening)&&!(code&stopped)&&partial.bits[d.slot]===127;
}),{commands:q.stats.doorUses});
step(18);
const full=q.campusState();
check('Full travel leaves the building undamaged and stock conserved',
 entries.every(d=>full.doors[d.f.index]===(opening|d.length)&&full.bits[d.slot]===127)&&
 w.stats().removed===0&&!w.stats().diff,{removed:w.stats().removed});
walk(true);
for(const d of entries)cast(d,false,d.leaf);
step(14);
check('A close request inside the runner is rejected',q.stats.doorUses===N&&entries.every(d=>q.campusState().doors[d.f.index]===(opening|d.length)));
for(const d of entries)cast(d,false);
step(24);
check('Repeated commands restore closed colliders with no matter loss',!w.stats().removed&&!w.stats().diff&&
 q.stats.doorUses===2*N&&entries.every(d=>q.campusState().doors[d.f.index]===0));
walk(false);
const cutaway=entryCuts();
const pristine=cutaway(q.campusState());
let boxes=0;
for(const d of entries){
 const {f,slot}=d,k=f.slot;
 const a=arrival(new URLSearchParams('entry='+f.id));
 const view=entryView(f,grid),actual=entryView(f,physics);
 assert.ok(a&&a[7].entry&&a[7].f===f);
 for(const t of [view,actual]){
   const [,,x,y,z,heading]=t;
   assert.equal(closest([x,y,z],heading)?.f.id,d.f.id,'aimed doorway');
   assert.ok(Math.abs(x)<447.6&&Math.abs(z)<719.6&&Math.hypot(x-a[2],y-a[3],z-a[4])<.03&&clearBody(grid,x,y-1.75,z));
   assert.ok(Math.abs(Math.sin(heading)+d.nx)<1e-6&&Math.abs(Math.cos(heading)+d.nz)<1e-6);
 }
 const face=pristine.mask[k];
 assert.equal((face>>>8)&31,1);
 assert.equal(pristine.mask[slot],127);
 const at=((face>>>16)-MAX_RECORDS)*4;
 assert.ok(at>=0&&at+8<=pristine.data.length);
 const box=pristine.data.subarray(at,at+8);
 assert.ok(box[3]&128);
 for(const v of [d.back,d.front,d.leaf]){
   const [x,z]=entryPosition(d,v);
   assert.ok(x>box[0]&&x<box[4]&&z>box[2]&&z<box[6]&&d.cy+2.09<box[5]);
 }
 for(const code of [0,d.length|opening,d.length|stopped])for(let l=0;l<3;l++){
   const art=entryArt(d,code,l,{}),words=new Uint32Array(art.data.buffer);
   boxes+=art.count;
   assert.ok(art.groups.length===2&&art.groups[0].bit===jamb&&art.groups[1].bit===panel);
   for(const g of art.groups)for(let i=g.start;i<g.end;i+=12){
     for(let j=0;j<8;j++)assert.ok(Number.isFinite(art.data[i+j]));
     assert.ok(Math.min(...art.data.subarray(i+4,i+7))>0&&words[i+9]===d.slot*256+g.bit);
   }
 }
}
check('All entry URLs have safe, matching grid stops and accurate solid door reveals',
 !arrival(new URLSearchParams('entry=YXB'))&&!arrival(new URLSearchParams('entry=foo'))&&boxes>18000,{entries:N,boxes});
function combined(state){
 const visible=state.visible||state.bits,mask=visible.slice(),out=cutaway(state);
 assert.deepEqual(visible,mask);
 for(const d of entries){
   const k=d.f.slot,a=mask[k],b=out.mask[k],records=((a>>>8)&31)*8+((a>>>13)&7)*16;
   assert.equal(b&65535,(a&65535)+256);
   const orig=(a>>>16)*4,at=((b>>>16)-MAX_RECORDS)*4+8;
   assert.ok(at>=8&&at+records<=out.data.length);
   if(records)assert.deepEqual(state.damage.subarray(orig,orig+records),out.data.subarray(at,at+records));
 }
}
const damaged=['348','103','492','369','EG'].map(id=>entryFor[byKey.get(id).index]);
for(const d of damaged){
 const [ox,oz]=entryPosition(d,d.stand),oy=d.cy+1.35;
 const dx=-d.nx,dz=-d.nz,hit=s.field.ray(ox/2,oy/2,oz/2,dx,0,dz,15);
 assert.ok(hit?.owner?.frame?.feature===d.f.index&&hit.owner.entry===panel,'front target '+d.f.id);
 const x=ox*.5+hit.d*dx,z=oz*.5+hit.d*dz;
 w.act({tool:1,mat:0,x,y:oy/2,z,dx,dy:0,dz,ox:ox/2,oy:oy/2,oz:oz/2,owner:1,tick:w.tick+1,seed:1554});
}
step(9);
const cut=q.campusState(),loss=w.stats().removed;
combined(cut);
for(const d of damaged){
 assert.ok(cut.doors[d.f.index]&stopped,'cut disables runner '+d.f.id);
 assert.ok(!(cut.bits[d.slot]&panel));
 cast(d,true);
}
step(26);
check('Cut panels retain their opening, never grow back, and stay out of the motor queue',
 loss>0&&w.stats().removed>=loss&&q.stats.doorUses===2*N&&!q.entries.active&&
 damaged.every(d=>q.campusState().doors[d.f.index]===stopped),{cuts:damaged.length,removed:loss});
check('Permanent reveals and fresher stock cuts coexist without mutating the simulation',
 cut.openings>0&&w.stats().diff===0,{cuts:cut.openings});
