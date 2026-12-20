import {pendingGrenade,grenadeAt,grenadePath} from '../combat/fieldItems.js';
import {placement} from './placement.js';
const bursts=new Map(),shells=new Map();
let last=-1,seed=0,part=0,serial=-1;
function retire(map,key,item){
 if(placement(item.thing))destroy(item.thing);
 map.delete(key);
}
function clear(map){
 for(const [key,item] of map)retire(map,key,item);
}
function shell(world,e){
 const t=world.time-e.at;
 if(e.kind!==138||t>=.45||t<-.001||shells.has(e.seq))return;
 shells.set(e.seq,{x:e.x,y:e.y,z:e.z,at:e.at});
}
export function showEquipment(world,dt,local){
 if(!world||world.seed!==seed||world.frame<last){
  clear(bursts);clear(shells);last=serial=-1;part=0;
  if(!world)return;
  seed=world.seed;
 }
 // Interpolate over one bank step, not a missing network update. A
 // paused solo run stays still, and taking over never rewinds a toss.
 part=last===world.frame?Math.min(.049,part+Math.max(0,dt||0)):0;
 last=world.frame;
 if(serial!==world.event){
  for(const e of world.events||[])if(e.seq>serial&&e.seq!==local?.seq)shell(world,e);
  serial=world.event;
 }
 // The host may reply after the local pulse has already faded.
 // Keep that shell on its original clock and never replay it.
 if(local?.show&&!shells.has(local))shells.set(local,{x:local.x,y:local.y,z:local.z,at:local.at,preview:true});
 for(const [id,k] of shells){
  if(k.preview&&(id!==local||!local.show)){retire(shells,id,k);continue;}
  const t=k.preview?time.now-k.at:world.time-k.at+part;
  if(t>.45||world.phase==='lost'){retire(shells,id,k);continue;}
  const u=Math.max(0,t/.45),reach=.15+8*u*(2-u);
  const reduce=typeof me!=='undefined'&&me?.reduceMotion;
  const fade=(1-u)*(reduce?.17:.68);
  const at=placement(k.thing);
  if(at&&k.thing.fieldPulse){
   const q=k.thing.fieldPulse;q.reach=reach;q.fade=fade;
  }else{
   if(at)destroy(k.thing);
   k.thing=spawn({at:[1,k.x,k.y,k.z],fieldPulse:{copies:480,cx:k.x,cy:k.y,cz:k.z,reach,fade}});
  }
 }
 for(const [id,k] of bursts)k.live=false;
 for(const p of world.players||[]){
  if(!pendingGrenade(p)||world.phase==='lost')continue;
  let k=bursts.get(p.id);
  const line=grenadePath(p);
  if(!k){k={};bursts.set(p.id,k);}
  k.live=true;
  const age=line.age+part,pos=grenadeAt(line,age);
  const a=placement(k.thing);
  if(!a||!k.thing.fieldGrenade){
   if(a)destroy(k.thing);
   k.thing=spawn({at:[1,pos.x,pos.y,pos.z],fieldGrenade:{age}});
  }
  else{
   a.x=pos.x;a.y=pos.y;a.z=pos.z;
   k.thing.fieldGrenade.age=age;
  }
 }
 for(const [id,k] of bursts)if(!k.live)retire(bursts,id,k);
}
