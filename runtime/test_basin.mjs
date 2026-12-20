// Run from the game directory with node runtime/test_basin.mjs.
// Compare the blast sampler, street geometry and independent vertical rays.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {withColossus} from './colossus/physics.mjs';
import {CRATER_DEPTH,CRATER_RADIUS,basinCut,tileNoise,BASIN_PITCH} from './colossus/basin.mjs';
import {excavate,roadLevel} from './colossus/terrain.mjs';
import {U} from '../aftershock-src/solid/runs.js';
import {bucket} from '../aftershock-src/solid/space.js';
import {aerialNear} from './colossus/returnWalk.mjs';
let count=0;
function test(name,ok,info={}){
  console.log(ok?'[PASS]':'[FAIL]',name,JSON.stringify(info));assert.ok(ok,name);count++;
}
let n=0,extent=0;
for(let a=0;a<120;a++)for(let i=0;i<=280;i++){
  const r=i/250,u=Math.cos(a)*r,v=Math.sin(a)*r;
  const x=138.81+u*CRATER_RADIUS,z=-183.44+v*CRATER_RADIUS;
  const t=basinCut(u,v,x,z,tileNoise(Math.floor(x),Math.floor(z)));
  assert.ok(t>=0&&t<=1&&Number.isFinite(t));
  if(t>0)extent=Math.max(extent,r);
  if(!i)assert.equal(t,1);
  n++;
}
test('Stable centre and bounded support release',extent<=1.03&&extent>=1,{extent,n});
test('Extreme edge inputs leave adjacent pavement untouched',[-.5,.5].every(h=>
  [[1.03,0],[0,-1.03],[-1.04,.17]].every(([u,v])=>basinCut(u,v,-7,18,h)===0)));
test('The large stamp aligns with the smaller ground edits',BASIN_PITCH===U&&[5,10,20,40].every(b=>BASIN_PITCH%b===0));
{
 const cam={at:[.1,118.1,.1],aspect:1.6,fov:1.05};
 const table=new Map();
 test('Far above the roof, the lens recovers depth precision',
  Math.abs(aerialNear({table},cam)-.42)<1e-6);
 let checks=0,margin=0;
 table.set(bucket(0,118,0),[{a:[0,118*U,0,U,119*U,U]}]);
 for(const fov of [.6,1.05,1.3])for(const aspect of [.56,1.6,2.39])for(const axis of [0,1,2]){
   for(const sign of [-1,1])for(const d of [.08,.14,.27,.52,.75,1.02,1.65]){
     const at=[.49,118.49,.49];at[axis]=(axis===1?118:0)+(sign===1?1+d:-d);
     const z=aerialNear({table},{at,aspect,fov});
     const r=z*Math.sqrt(1+(1+aspect*aspect)*Math.tan(.5*fov)**2);
     assert.ok(z>=.02&&z<=.421&&r<d);
     margin=Math.max(margin,r/d);checks++;
   }
 }
 test('The nearest solid keeps all four lens corners clear',checks===378,{checks,margin});
 test('Low flight keeps the original near clip',aerialNear({table},{...cam,at:[0,1.8,0]})===.02);
}
for(const game of [aftershock,communityGames.find(g=>g.id===100)]){
 const w=new World(withColossus(game)),s=w.solver,roads=w.state.colossus.roads;
 const points=game.id===2?[[17,-20],[177,287],[-129,-213]]:[[2,20],[131.2,135.2],[-113,-98]];
 const near=(x,z)=>roadLevel(roads,x,z);
 for(const [j,[x,z]] of points.entries()){
   const r=j===2?CRATER_RADIUS*.5:CRATER_RADIUS;
   const depth=j===2?CRATER_DEPTH*.25:CRATER_DEPTH;
   const cut={x,z,rx:r,depth,blast:true},label=(game.id===2?'Meridian':'Twin Spires')+' / '+j+' / ';
   const lost=excavate(s,roads,cut),centre=near(x,z);
   test(label+'fresh blast reaches centre',lost>0&&Math.abs(centre+depth)<.055,{lost,centre,depth});
   const rise=[],mismatch=[];
   let max=0;
   for(let k=0;k<32;k++){
     const a=k*Math.PI/16;let prior=centre;
     for(let d=.5;d<r*.86;d+=.5){
       const xx=x+d*Math.cos(a)+.0023,zz=z+d*Math.sin(a)+.0037;
       const h=near(xx,zz);
       if(!Number.isFinite(h))continue;
       const hit=s.field.ray(xx,.51,zz,0,-1,0,25);
       if(hit?.owner?.kind==='road'){
         const err=Math.abs(.51-hit.d-h);
         if(err>.001)mismatch.push([xx,zz,h,.51-hit.d]);
         max=Math.max(max,err);
       }
       if(h>prior+.001)rise.push(h-prior);
       prior=h;
     }
   }
   test(label+'street queries agree with support rays',!mismatch.length,{max,first:mismatch[0]});
   rise.sort((a,b)=>a-b);
   const q=rise[Math.floor(.95*rise.length)];
   test(label+'walkable broad steps',rise.length>390&&q<=.438,{p95:q,count:rise.length,peak:rise.at(-1)});
   const again=excavate(s,roads,cut);
   test(label+'identical crater has no additional material cost',again===0&&w.stats().diff===0,{again,diff:w.stats().diff});
   const before=near(x+1,z+3);
   const stomp=excavate(s,roads,{x:x+1,z:z+3,rx:6.7,rz:8.3,heavy:true,depth:3.7,level:before});
   const after=near(x+1,z+3);
   test(label+'actual heavy footprint cuts deeper',stomp>0&&after<before-2&&after>=-17.701&&w.stats().diff===0,{before,after});
 }
}
console.log('Basin checks passed:',count);
