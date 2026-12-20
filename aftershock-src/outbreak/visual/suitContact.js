// Current shots use the safe suit as it was drawn. The source contact
// engine handles clipping, inverse matrices and the per-draw pose cache.
import {Matrix4} from '../cast/joints.js';
import {bindPoses,freePoses} from '../combat/poseContact.js';
import {bodyCount} from './wardrobe.js';
const matrix=new Matrix4();
let sections;
export function stageSuit(plate){
 if(sections)return;
 const groups=Array.from({length:12},()=>({pos:[],ids:[]}));
 for(let i=0;i<bodyCount*8;i+=8){
  const k=plate[i+3],g=groups[k],id=g.pos.length/3;
  g.pos.push(plate[i],plate[i+1],plate[i+2]);
  if(i>=16&&k===plate[i-5]&&k===plate[i-13])g.ids.push(id-2,id-1,id);
 }
 sections=groups.map(({pos,ids})=>{
  const v=new Float32Array(pos),idx=new Uint16Array(ids);
  const position={array:v,itemSize:3,count:v.length/3,getX:i=>v[3*i],getY:i=>v[3*i+1],getZ:i=>v[3*i+2]};
  return {geometry:{attributes:{position},index:{array:idx,itemSize:1,getX:i=>idx[i]},drawRange:{start:0,count:idx.length}}};
 });
}
function trace(a,record){
 const g=a.source;
 if(!g.posed&&!g.motionContact)return;
 for(let k=0;k<12;k++){
  matrix.fromArray(g.streetPose,k*16);
  const zone=k===0?'torso':k===1?'head':k<8?'leg':'arm';
  const side=k<2?0:k<5||k===8||k===9?-1:1;
  record(sections[k],matrix,zone,side,k,0);
 }
}
export function bindSuit(world,actors,eye){
 if(sections)bindPoses(world,actors,trace,eye);
}
export const unbindSuit=freePoses;
