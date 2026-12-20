// node runtime/test_campus_amenities.mjs
import assert from 'node:assert/strict';
import {features} from './campus/records.mjs';
import {baseY,ceilingY,floorFor,rect} from './campus/spaces.mjs';
import {kit} from './campus/roomKits.mjs';
import {fixtureStock} from './campus/roomStock.mjs';
import {singleFixture} from './campus/roomArt.mjs';
import {count} from '../aftershock-src/solid/runs.js';
import {level} from './campus/elevation.mjs';

const inventory=new Map(),buildings=new Set(),misfit=[],stair=[],shelves=[];
const collision=(a,b)=>Math.abs(a.x-b.x)<.5*(a.w+b.w)-.0001&&Math.abs(a.z-b.z)<.5*(a.d+b.d)-.0001;
const hit=(a,b)=>[0,1,2].every(i=>a[i+3]>b[i]&&a[i]<b[i+3]);
let checks=0;
function check(label,ok,data={}){
 assert.ok(ok,label+' '+JSON.stringify(data));console.log('[PASS]',label,JSON.stringify(data));checks++;
}
let floors=0,pieces=0,stocks=0;
for(const f of features.filter(f=>f.district&&!f.collar))for(let j=0;j<f.floors;j++){
 const layer=floorFor(f,j),set=kit(f,j),y=baseY(f,j),Y=ceilingY(f,j);
 const extras=set.filter(a=>a.extra);
 if(!extras.length)continue;
 floors++;buildings.add(f.id);
 for(let i=0;i<set.length;i++){
   const a=set[i];if(!a.extra)continue;
   const r=layer.rooms[a.k],key=f.id+'/'+(j+1)+'/'+i;
   const entrance=r.door?rect(r,0,-r.side*r.d*.25,Math.max(.945,r.door-.071),r.d*.53):null;
   if(entrance&&collision(a,entrance))stair.push(key);
   for(const b of set){
     if(a!==b&&collision(a,b))misfit.push([key,a.tag,b.tag]);
   }
   const stock=fixtureStock(a,y,Y);
   assert.ok(a.core&&stock.length&&stock.some(o=>Math.abs(o[1]-40*y)<.001),key);
   stocks+=stock.length;
   for(const b of stock){
      assert.ok(count(b)>0&&b[4]*.025<Y&&b[1]>=Math.round(40*y),key);
      assert.ok(!stock.some(c=>b!==c&&hit(b,c)),key+' double volume');
   }
   const mesh=singleFixture(f,j,i,61);
   const brief=singleFixture(f,j,i,61,2);
   assert.ok(mesh.count>=brief.count&&brief.count>0&&mesh.data.every(Number.isFinite),key+' geometry');
   if(a.tag==='teaSet'){
     const column=stock.filter(b=>a.x*40>b[0]&&a.x*40<b[3]&&a.z*40>b[2]&&a.z*40<b[5]);
     assert.ok(column.length&&column.every(q=>q[1]>40*(y+.55)),key+' knee clearance');
   }
   if(['bookcase','pigeonholes','clinical'].includes(a.tag)){
      shelves.push(Math.min(stock[0][3]-stock[0][0],stock[0][5]-stock[0][2])*.025);
   }
   inventory.set(a.tag,1+(inventory.get(a.tag)||0));pieces++;
 }
}
check('All supplemental fittings have a physical, drawable core',pieces>=6000&&inventory.size>=16&&buildings.size>=110,
 {pieces,stocks,buildings:buildings.size,floors,kinds:inventory.size});
check('Entry paths into occupied rooms remain clear',!stair.length,{count:stair.length,first:stair.slice(0,3)});
check('Supplemental furniture does not intersect other room furniture',!misfit.length,{count:misfit.length,first:misfit.slice(0,4)});
check('Bookcase backs stay behind the shelves',shelves.length>500&&Math.max(...shelves)<.099,{count:shelves.length});
let tiles=0,lowest=Infinity;
for(const f of features.filter(f=>!f.collar))for(let i=0;i<f.bars.length;i+=4){
  const [x,z,X,Z]=f.bars.slice(i,i+4).map(q=>q/40);
  for(let a=Math.floor(x/4)*4;a<X;a+=4)for(let b=Math.floor(z/4)*4;b<Z;b+=4){
    tiles++;lowest=Math.min(lowest,baseY(f,0)-level(a+2,b+2));
  }
}
check('No occupied ground slab dips beneath an interior terrain tile',lowest>.074,{tiles,lowest});
console.log('Campus furnishing checks passed:',checks);
