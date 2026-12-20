// A crack through the shaft can leave a foot cast into one plate and
// a head hanging from the next. Locate each surviving concrete joint
// by intersecting the real, cut faces. A shaft opening has zero grip.
import {dims,count} from './runs.js';
function bearing(member,pieces,plane,up){
 let area=0;
 const end=up?4:1,lip=up?1:4;
 // A deeply fractured post may have hundreds of interior spans.
 // Gather its end once for a large face pair. Keep every matching
 // span in source order so overlap sums and ownership ties stay exact.
 if(pieces.length>=128&&member.runs.length>=64){
  const face=[];
  for(const a of pieces)if(a[end]===plane)face.push(a);
  if(!face.length)return 0;
  pieces=face;
 }
 for(const q of member.runs)if(q[lip]===plane){
  for(const a of pieces)if(a[end]===plane){
   const w=Math.min(a[3],q[3])-Math.max(a[0],q[0]);
   const d=Math.min(a[5],q[5])-Math.max(a[2],q[2]);
   if(w>0&&d>0)area+=w*d;
  }
 }
 return area;
}
export function retain(groups,n,broken,add,shed,speed){
 const ext=dims(n.runs);
 const area=(ext[3]-ext[0])*(ext[5]-ext[2]);
 const top=groups.get(-1),seat=n.seat;
 for(const part of broken){
  let winner=null,owner=null,best=0,side=0,cells=0;
  for(const a of part)cells+=count(a);
  // A cast end has at most one parent. If the crack leaves a
  // narrow strip connected to both sides, let the smaller face open.
  if(top)for(const unit of top)if(unit.kind==='slab'&&unit.seat===seat+1){
   const v=bearing(unit,part,ext[4],true);
   if(v>best){best=v;owner=top;winner=unit;side=1;}
  }
  for(const row of groups.values())if(row.length&&row[0].kind==='plate'){
   const unit=row[0],v=bearing(unit,part,ext[1],false);
   if(v>best){best=v;owner=row;winner=unit;side=-1;}
  }
  if(owner&&best>area*.144&&cells>area*6){
   if(side<0){
    // Keep a common floor carrier. The piece is still cuttable along
    // every original material boundary, including at the foot.
    winner.runs=winner.runs.concat(part);
   }else{
    owner.push({kind:'stub',runs:part,seat:seat+1,bay:n.bay});
   }
  }else if(speed>3.23&&cells<area*(ext[4]-ext[1])*.32){
   for(const a of part)shed.push(a);
  }else add(part);
 }
}
