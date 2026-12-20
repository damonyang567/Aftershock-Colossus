// Exercise both display paths and the live journal, including the
// last row and a concurrent height, seed and X/Z change.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {grains,Exposure} from '../aftershock-src/subframe.js';
import {withColossus} from './colossus/physics.mjs';
import {grainY,surfaceY,heightOf,bankKey,deepBanks,grainCentre,expandGrains} from './colossus/districtGrains.mjs';
import {followGrainFormat,rowList} from './colossus/districtView.mjs';
import {ACT} from './colossus/rig.mjs';
let count=0;
const check=(label,ok,evidence={})=>{
  assert.ok(ok,label+' '+JSON.stringify(evidence));count++;
  console.log('[PASS]',label,JSON.stringify(evidence));
};
const twin=communityGames.find(g=>g.id===100);
const xyz=(q,j)=>grainCentre(q[j*3],q[j*3+1],q[j*3+2]);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const normal=new World(twin);
check('An ordinary non-giant world keeps its original grain format',!normal.solver.chips.wide);
for(const game of [twin,aftershock]){
 const w=new World(withColossus(game)),s=w.solver,g=s.chips;
 const name=game.id+' / ';
 check(name+'18-bit horizontal coordinates',g.wide===2);
 const pack=g.metroPoint;expandGrains(g);
 check(name+'Installation is idempotent',pack===g.metroPoint);
 const samples=[];
 for(let i=0;i<4317;i++){
   const x=-246+(i*403.98)%492,z=-397.5+(i*37.3722)%795,y=-18.73+i%5*.877;
   samples.push([x,y,z]);
   g.add(1+(i%3),30+i%48,x,y,z,0,0,0);
 }
 const q=g.pack();
 let worst=0,wrong=0;
 for(const [i,v] of samples.entries()){
   worst=Math.max(worst,distance(xyz(q,i),v));
   if((q[3*i+1]>>>16&63)!==g.all[i].m)wrong++;
 }
 check(name+'Full stream conserves horizontal and vertical addresses',worst<.0034,{worst});
 check(name+'Address bits cannot corrupt the material',wrong===0);
 g.keepJournal();g.writeCount=0;g.written=g.version;
 const changed=[3,27,4290];
 for(const i of changed){
   const p=g.all[i];p.x+=.49;p.y-=.063;p.z+=.097;
   g.write(p);
 }
 const edits={};
 check(name+'Sparse edits retain slot identity',g.pack(edits)===null&&edits.gravelEdit.length===1+4*changed.length);
 for(let j=0;j<changed.length;j++){
   const k=4*j+1,slot=edits.gravelEdit[k];
   const a=edits.gravelEdit.subarray(k+1,k+4);
   const p=g.all[slot];
   check(name+'Sparse edit '+j+' resolves to the physical chip',slot===changed[j]&&distance(xyz(a,0),[p.x,p.y,p.z])<.0034);
 }
 const next=g.pack(),mid=next.slice();
 grains(mid,q,next,.5,q.length,changed,2);
 const error=changed.map(i=>distance(xyz(mid,i),xyz(next,i).map((x,k)=>(x+xyz(q,i)[k])*.5)));
 check(name+'Interpolate with real address bits',Math.max(...error)<.0035,{error});
}
for(const y of [-19.57,-18,-16.56,-16,-15.996,-10,-8.94,-8,-7.99,-.5,0,103.47]){
 check('Height channel at '+y+' metres',
    Math.abs(heightOf(grainY(y),true)-y)<.00196&&Math.abs(heightOf(surfaceY(y))-y)<.00098);
}
{
 const x=601,z=-1221,key=x+z*8192;
 const tag=(((x+2048)>>2)|(((z+2048)>>2)<<10)|(3<<20)|((x&3)<<26)|((z&3)<<28))>>>0;
 check('Bank key round trip past the old south boundary',bankKey(tag)===key);
 const data=new Int32Array(15);
 for(const i of [5,10]){data[i]=tag;data[i+4]=2;}
 const c={row:1,bottom:-12.13,y:-11.72,below:{row:2,bottom:-17.22,y:-16.03}};
 data[7]=455;data[12]=573;
 deepBanks({edits:{at:[1,2],n:2},items:[null,c,c.below],data});
 check('Overlapping shelves keep their real separation',
   Math.abs(heightOf(data[6])-c.bottom)<.001&&Math.abs(heightOf(data[11]>>>16)-c.below.y)<.001&&data[7]===455&&data[12]===573);
 data[6]=0;data[11]=0;
 deepBanks({edits:{at:[2],n:1},items:[null,c,c.below],data});
 check('No rewrite of unchanged shelves',data[6]===0&&data[11]!==0);
}
{
 const rows={blocks:new Uint32Array([128<<24,65536|(41<<24),130944|(128<<24)]),held:3,last:297};
 const scan=rowList(rows,131072);
 check('Sparse occupied slots extend through row 131071',scan.high===131072&&scan.active===297&&scan.valid);
 rows.held=2;check('Omitted blocks fail the live count',!rowList(rows,131072).valid);
 rows.held=3;check('A truncated upload cannot be used as a visibility list',!rowList(rows,65536).valid);
}
{
 const before=Exposure.prototype.schedule;
 const view={stream:{}},s={status:{colossus:{grainLayout:2}}},stage={grainRows:()=>view,deposits:{piles:{}}};
 const other=new Exposure(2),active=new Exposure(2,view.stream);
 followGrainFormat(stage,s);
 const schedule=e=>e.schedule(null,{stats:{tick:0},boot:true},null,null,0,true,null);
 schedule(other);
 check('Only the active stage can claim the interpolator',!other.wide);
 schedule(active);
 check('Original prototype restored after binding',Exposure.prototype.schedule===before&&active.wide===2&&stage.deposits.piles.wide===2);
 s.status=null;active.wide=view.wide=stage.deposits.piles.wide=false;schedule(active);
 check('Switch back to ordinary map',!active.wide&&!view.wide);
}
{
 const w=new World(withColossus(aftershock)),g=w.solver.chips;
 let e=0,xy=0,deep=0,rows=0;
 for(let j=0;j<3;j++){
   const [x,z]=[[-185,-285],[180,284],[15,-20]][j];
   w.act({tool:ACT.BIRTH,owner:1,tick:w.tick+1,x,y:0,z,seed:[3814312059,1874527339,3374953663][j]});
   for(let i=1;i<=360;i++){
     w.step(i%6===0);
     if(i%6)continue;
     const snap=w.snapshot(false,false,false,true);w.solver.effects.length=0;
     if(!snap.bank||![72,156,246,360].includes(i))continue;
     const h=g.image,a=snap.bank;
     let k=0;
     for(let u=0;u<h.used;u++)for(let id=h.order[u];id;id=h.data[5*id+3]){
       if(!(h.data[5*id+4]&0x0fffffff))continue;
       const p=h.items[id],b=a[k+1];
       if(bankKey(a[k])!==p.k)xy++;
       e=Math.max(e,Math.abs(heightOf(b)-p.bottom),Math.abs(heightOf(b>>>16)-p.y));
       if(p.bottom< -8)deep++;
       rows++;k+=3;
     }
     assert.equal(k,a.length);
   }
 }
 check('Densification after three blasts never overwrites the address',xy===0&&rows>1e5,{rows,xy});
 check('Deep cell tops and bases agree with the live solver',e<.001&&deep>1000,{deep,worst:e});
 check('Volume remains balanced',w.stats().diff===0);
}
console.log('District rubble checks passed:',count);
