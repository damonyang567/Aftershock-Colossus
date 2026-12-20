// A round's arrival times only ever go from unknown to known. Replays
// can share one table: each picture still uses its own time of arrival.
import {address,direct,sites,when,waterHeight} from './floodplain.js';
export const inlet=new Uint32Array(sites);
let present=false,low=sites,high=0,epoch=-1;
export function readWater(data){
 const tide=data.status?.tide;
 if(!tide||data.boot||data.caught||epoch!==data.resetTick||tide.age<0){
  if(present){inlet.fill(0);low=0;high=sites;}
  present=false;epoch=data.resetTick;
 }
 if(!tide?.routed)return;
 present=true;
 const changes=tide.routes;
 if(!changes)return;
 for(let i=0;i<changes.length;i++){
  const word=changes[i],j=word>>>17;
  inlet[j]=word&131071;
  if(j<low)low=j;if(j>=high)high=j+1;
 }
 // The replay retains the time, not another copy of the bank.
 tide.routes=null;
}
export function publishWater(){
 if(high>low){gpu.writeBuffer(inlet,low,high-low);low=sites;high=0;}
 return present;
}
export function localBack(x,z,age){
 const k=address(x,z);
 if(k<0||!present)return direct(x,z,age);
 const v=inlet[k];
 return v?(age*60-when(v))*.2:-1000;
}
export function localLevel(x,z,age){
 if(z< -98||z>154||Math.abs(x)>64)return -100;
 const base=Math.abs(x)<18||z>=88?-1.2:-100;
 if(age<0||z>=112)return base;
 const height=waterHeight(z,age,localBack(x,z,age));
 return height> -1.2?height:base;
}
// Return a world-space current for the first few seconds of flooding.
// The thrust follows the route water took into the street.
export function streamAt(x,z,age,flow){
 flow.x=flow.z=0;
 if(age<0||z>=112)return;
 const k=address(x,z);
 if(k<0||!present){
  const d=direct(x,z,age);
  if(d< -1||d>32)return;
  const u=Math.max(0,Math.min(1,(d+1)/3.75)),v=Math.max(0,Math.min(1,(112-z)/18));
  flow.z=5.8*u*u*(3-2*u)*Math.min(1,(32-d)/28)*v*v*(3-2*v);
  return;
 }
 const info=inlet[k],d=age*60-when(info);
 if(!info||d<0||d>172)return;
 const surge=Math.min(1,d/12)*(1-d/172);
 const dir=info>>>15;
 if(dir<2){flow.x=(dir?-1:1)*Math.sign(x)*3.85*surge;flow.z=1.19*surge;}
 else flow.z=(dir===2?4.7:-2.43)*surge;
}
