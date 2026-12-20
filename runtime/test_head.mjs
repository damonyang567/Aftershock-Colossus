// Reproduce with node runtime/test_head.mjs in the game directory.
import assert from 'node:assert/strict';
import {buildColossus} from './colossus/model.mjs';
import {newPose,makeRig,transform,stompAt,STOMP_END} from './colossus/rig.mjs';
import {headTarget,headFov} from './colossus/headView.mjs';
const data=buildColossus(),tags=new Map();
let n=0;
function check(title,ok,more={}){
 console.log(ok?'[PASS]':'[FAIL]',title,JSON.stringify(more));assert.ok(ok,title);n++;
}
for(let k=0;k<data.length;k+=16){
  if(data[k+9]!==3)continue;
  const tag=data[k+15];
  if(!tags.has(tag))tags.set(tag,[]);
  tags.get(tag).push(k);
}
check('Surface arithmetic is finite',data.every(Number.isFinite));
const skin=tags.get(1),windows=tags.get(9),gum=tags.get(5),chin=tags.get(7);
const extent=(indices,j)=>indices.reduce((a,k)=>[Math.min(a[0],data[k+j]),Math.max(a[1],data[k+j])],[Infinity,-Infinity]);
const eyes=extent(windows,0),tip=extent(skin,2);
const projection=y=>extent(skin.filter(k=>Math.abs(data[k])<.03&&Math.abs(data[k+1]-y)<.055),2)[1];
const bridge=projection(57),base=projection(56.15),centreTip=projection(56.5);
check('Nose projects out of the skull, with no overlapping bridge mesh',!tags.has(10)&&
  [bridge,base,centreTip].every(Number.isFinite)&&centreTip===tip[1]&&
  centreTip>Math.max(bridge,base)+.12&&centreTip<3.12,{centreTip,bridge,base});
check('Sclerae are separate and within the orbits',eyes[0]<-.9&&eyes[1]>.9&&
 windows.every(i=>Math.abs(data[i])>.30&&Math.abs(data[i])<1.29&&data[i+1]>57.17&&data[i+1]<57.49),{eyes});
check('Crown at sixty metres',Math.abs(extent(skin,1)[1]-60)<1e-5);
check('Both dental arches have independent enamel surfaces',gum.length===chin.length&&gum.length>6000&&
  [gum,chin].every(ids=>ids.every(i=>data[i+14]===2)),{upper:gum.length,lower:chin.length});
for(const [index,ids] of [gum,chin].entries()){
 const middle=ids.filter(k=>Math.abs(data[k])<.27);
 const cheeks=ids.filter(k=>Math.abs(data[k])>1.52);
 check('Arch '+index+' wraps toward the ears',middle.length>100&&cheeks.length>100&&
    extent(middle,2)[0]>extent(cheeks,2)[1]+.67,{middle:extent(middle,2),side:extent(cheeks,2)});
}
const angle=Math.PI*.36,body=newPose(172,-14.8,132,angle);
const centre=transform(makeRig(body).M[3],[0,56.99,.65]);
const wide=[body.x,body.y+30,body.z];
let nearest=Infinity,largest=0,observations=0;
for(let k=0;k<2;k++)for(let j=0;j<181;j++){
 const g={...body};
 stompAt(g,STOMP_END*j/180,k===0?1:-1);
 const r=makeRig(g),q=headTarget(wide,r.M[3],11.2,true);
 const eye=Math.hypot(...q.map((value,i)=>value-r.eye[i]));
 nearest=Math.min(nearest,eye);
 largest=Math.max(largest,eye);
 observations++;
 assert.ok(r.contacts.length===22&&q.every(Number.isFinite));
 const full=headTarget(wide,r.M[3],81,false);
 assert.deepEqual(full,wide);
}
check('Normal framing and physical head are stable during both stomps',nearest>2.4&&largest<2.53,{nearest,largest,observations});
const rig=makeRig(body);
check('Close framing is centred at eye height',headTarget(wide,rig.M[3],10,true).every((v,i)=>Math.abs(centre[i]-v)<1e-5));
let maxStep=0;
for(const portrait of [true,false])for(const aspect of [.44,.56,1,1.6,1.77,2.39]){
 let last;
 for(let d=8.6;d<=100;d+=.1){
   const angle=headFov(1.05,d,aspect,portrait);
   assert.ok(angle>.79&&angle<1.68);
   if(last)maxStep=Math.max(maxStep,Math.abs(angle-last));
   last=angle;
 }
}
check('No abrupt lens change when zooming',maxStep<.008,{maxStep});
console.log('Giant portrait checks passed:',n);
