// Wood remains structural when the leaves and their rendering are absent.
import {plant} from './matter.js';
import {islands,touches} from './lattice.js';
import {distance2} from './runs.js';
import {Refill} from './refill.js';
const green=new Refill(),brown=new Refill();
// A long palm leaf is a chain of touching intervals. Attach each
// surviving chain to the first piece of wood it actually meets. This
// keeps the tips with a falling crown, while a shot across a frond can
// still sever its tip. Leaves never join two pieces of wood together.
function palmHeads(groups,leaves){
 const lengths=groups.map(g=>g.length);
 const ribs=[];
 for(const v of leaves)(ribs[v[9]&15]??=[]).push(v);
 for(const rib of ribs)if(rib)for(const head of islands(rib,0)){
  let owner=-1;
  search:for(const v of head)for(let i=0;i<lengths.length;i++){
   const stem=groups[i];
   for(let j=0;j<lengths[i];j++)if(touches(v,stem[j])){owner=i;break search;}
  }
  if(owner<0)groups.push(head);
  else for(const v of head)groups[owner].push(v);
 }
 return groups;
}
export function limbs(runs){
 green.begin();brown.begin();
 for(let i=0;i<runs.length;i++)(plant(runs[i][6])?green:brown).push(runs[i]);
 const leaves=green.take(),core=brown.take();
 if(!leaves.length)return islands(runs);
 const groups=islands(core,0);
 if((leaves[0][9]>>4)===102)return palmHeads(groups,leaves);
 if(groups.length===1)return [core.concat(leaves)];
 const stems=groups.map(g=>g.slice()),loose=[];
 for(const v of leaves){
  let near=1.95*1.95*6400,slot=-1;
  const x=(v[0]+v[3])*.5,y=(v[1]+v[4])*.5,z=(v[2]+v[5])*.5;
  for(let i=0;i<stems.length;i++){
   for(const a of stems[i]){
    if(y-a[4]>149)continue;
    const d=distance2(a,x,y,z);
    if(d<near){near=d;slot=i;}
   }
  }
  if(slot<0)loose.push(v);else groups[slot].push(v);
 }
 if(loose.length)for(const g of islands(loose))groups.push(g);
 return groups;
}
