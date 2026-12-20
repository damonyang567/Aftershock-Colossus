import {Floodplain,cross as crossing,address,when,waterHeight} from './floodplain.js';
import {immerse} from './immersion.js';
import {hash} from '../solid/matter.js';
import {U,V,count,subtract} from '../solid/runs.js';

// Only the central spillway releases. Record the as-built volume so that
// a direct hit and a command both start the same, single flood.
function remaining(nodes){
 let cells=0;
 for(const n of nodes)if(!n.loose)cells+=n.data.cells;
 return cells;
}
const wash=new Set(['Marina coupe','Seafront bench','Terrace seating','Bar stool','Sun lounger']);
export function start(w){
 const gates=w.solver.nodes.filter(n=>n.tag==='Spillway');
 const sweep=[];
 for(const n of w.solver.nodes){
  if(n.pinned||n.frame||!wash.has(n.tag))continue;
  const {x,z}=n.data;
  if(n.tag!=='Marina coupe'&&hash(Math.floor(x),Math.floor(z),33)<.5)continue;
  sweep.push({n,k:address(x,z),at:Math.ceil((crossing(x,z)+96)*5)});
 }
 sweep.sort((a,b)=>b.at-a.at);
 const piers=w.solver.nodes.filter(n=>n.kind==='post'&&n.tag==='Red Span'&&n.data.x<0)
  .sort((a,b)=>a.data.z-b.data.z);
 w.state.tide={gates,initial:remaining(gates),at:-1,sweep,piers};
}
export function status(w){
 const q=w.state.tide,age=q.at<0?-1:(w.tick-q.at)/60;
 return {age,front:-96+12*age,level:age<0?-1.2:2.8,routed:!!q.plain,
  routes:q.plain?.take(),last:q.plain?.last??-1};
}
export function active(w){
 const q=w.state.tide;
 return q.at>=0&&(w.tick-q.at<1200||q.plain.pending>0||w.tick-q.at<q.plain.last+180||
  q.plain.edges.length>0&&q.plain.revision!==w.solver.field.revision);
}
export function action(w,e){
 if(e.tool!==29)return false;
 breach(w);
 return true;
}
function breach(w){
 const q=w.state.tide;
 if(q.at>=0)return;
 q.at=w.tick;q.plain=new Floodplain(w.solver.field);
 w.effect(1,[0,22,-99],5,6);
}
// The breaking gate pulls a ragged wedge from each uncut shoulder.
// Skip existing player cuts, whose cell geometry can be finer than ours.
function shoulders(s,parts){
 for(const n of s.nodes){
  if(n.loose||n.stamp||n.tag!=='Crown Dam'||n.kind!=='wall')continue;
  const x=n.data.x,side=x<0?-1:1;
  if(Math.abs(x)<8||Math.abs(x)>11||n.bounds[1]<10*U||n.bounds[4]>39*U)continue;
  let keep=n.runs;
  for(let j=0;j<21;j++){
   const h=12+j*1.2;
   const reach=.52+Math.min(j,20-j)*.143+hash(side,j,95)*.93;
   if(Math.abs(x)-.5>=8+reach)continue;
   const edge=side*Math.round((8+reach)*U),low=Math.round(h*U),high=Math.round((h+1.2)*U);
   const cut=[Math.min(0,edge),low,-105*U,Math.max(0,edge),high,-98*U];
   const rest=[],pieces=parts[3*Math.min(3,Math.floor(j/6))+(side>0?2:0)];
   for(const a of keep)subtract(a,cut,rest,pieces);
   keep=rest;
  }
  if(keep!==n.runs){
   const cells=n.data.cells,kg=n.data.kg;
   s.edit(n,keep);
   s.fallen+=cells-n.data.cells;s.detachedKg+=kg-n.data.kg;
  }
 }
}
// Fractures follow neighbouring concrete pours, with staggered edges at
// each joint. A common layout keeps the same debris on every client.
function release(w){
 const s=w.solver,q=w.state.tide;
 const parts=Array.from({length:12},()=>[]),chips=[];
 shoulders(s,parts);
 for(const n of q.gates){
  if(n.loose)continue;
  s.unpin(n);
  for(const run of n.runs){
   // Small pieces of facing, rail and gate hardware spall away first.
   if(count(run)*V<.14&&hash(run[0],run[1],run[2])<.43){
    chips.push(run);continue;
   }
   const x=Math.floor((run[0]+run[3])/(2*U));
   let low=run[1];
   for(let j=0;j<4&&low<run[4];j++){
    const offset=(hash(x,j,91)-.5)*2.4+x*(j%2?.17:-.19);
    const edge=Math.round((18+j*8.6+offset)*U);
    const high=j===3?run[4]:Math.min(run[4],edge);
    if(high<=low)continue;
    const a=run.slice();a[1]=low;a[4]=high;
    const lane=Math.max(0,Math.min(2,Math.floor((x+8+(j%2?1:-1))/5.34)));
    parts[3*j+lane].push(a);
    low=high;
   }
  }
 }
 if(chips.length)s.chips.emit(chips,0,26,-111,28,7723,null,175);
 for(let i=0;i<parts.length;i++){
  if(!parts[i].length)continue;
  const b=s.add([{kind:'rubble',runs:parts[i],seat:0,bay:-1}]);
  if(!b)continue;
  const band=Math.floor(i/3),side=b.x<0?-1:1;
  // The first hydraulic impulse clears the projecting gate rails. Keep
  // the reinforced cores intact on impact to bound secondary fractures.
  b.generation=12;b.z+=5.5+band*.43+hash(i,11,72)*.65;
  b.vz=6+band*.82+hash(i,51,77)*4;
  b.vx=side*(.22+hash(i,39,11)*.77);
  b.vy=.85+hash(i,3,37)*3.7;
  b.wx=.23+hash(i,7,22)*.61;
  b.wy=(hash(i,36,91)-.5)*.73;
  b.wz=side*(hash(i,12,84)-.4)*.63;
  if(i%3===1)s.emit(4,b.x,b.y,-99,3,6);
 }
}
// A passing bore catches unanchored objects, tilting their upstream
// edge up. Skip anything the player has already dislodged.
function washQuay(w,f){
 const q=w.state.tide,s=w.solver;
 for(let i=q.sweep.length-1;i>=0;i--){
  const {n,k,at}=q.sweep[i],word=k<0?0:q.plain.stamp[k];
  if(!n.loose&&(k<0?at>f:!word||f<when(word)+5))continue;
  q.sweep.splice(i,1);
  if(n.loose||!n.runs.length)continue;
  s.unpin(n);
  const b=s.add([{kind:'rubble',runs:n.runs,seat:0,bay:-1}]);
  if(!b)continue;
  const spin=hash(Math.floor(b.x),Math.floor(b.z),31)-.5;
  const dir=k<0?2:word>>>15;
  b.vy=3.2+spin;b.vz=(dir===3?-2.7:dir===2?4:1.5)+spin*2;
  b.vx=spin*1.8+(dir<2?Math.sign(b.x)*(dir?-3.8:3.8):0);
  b.wx=.58+spin;b.wz=spin*1.18;b.wy=spin*.83;
  // Keep the vehicle chassis or furniture intact while it is swept up.
  b.generation=12;
 }
}
function current(w,f){
 const plane=w.state.tide.plain,age=f/60;
 for(const b of w.solver.moves.bodies.values()){
  if(b.y>8||b.y< -5||b.kg>18000||b.z< -98||b.z>=112||Math.abs(b.x)>=64)continue;
  const id=address(b.x,b.z),word=id<0?0:plane.stamp[id];
  if(id>=0&&!word)continue;
  const back=word?(f-when(word))*.2:f*.2-96-crossing(b.x,b.z);
  if(back< -1||b.sleep&&back>34)continue;
  const height=waterHeight(b.z,age,back);
  if(height< -1.2)continue;
  immerse(b,height,back,word?word>>>15:2);
 }
}
export function update(w){
 const q=w.state.tide;
 if(q.at<0){
  if((q.initial-remaining(q.gates))*V<.12)return;
  breach(w);
 }
 const f=w.tick-q.at;
 if(f===1)release(w);
 q.plain.step(f);
 // The upstream and downstream bearings see the surge in succession.
 if(f===648||f===692){
  const pier=q.piers[f===648?0:1];
  if(pier&&!pier.loose){
   const s=w.solver;
   s.unpin(pier);
   s.chips.emit(pier.runs,pier.data.x,-1.5,pier.data.z-2,8,734+f,null,85);
   s.emit(3,pier.data.x,-.45,pier.data.z,1.35,6);
  }
 }
 if(q.sweep.length&&(f<1200||f<=q.plain.last+6))washQuay(w,f);
 if(f<1200||f<q.plain.last+180||w.solver.moves.awake)current(w,f);
}
