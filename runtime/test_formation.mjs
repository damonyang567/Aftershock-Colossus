// node runtime/test_formation.mjs. Geometry, controller-independent animation,
// framing and local cue boundaries. No external media or network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newPose,makeRig,stompAt,rotate} from './colossus/rig.mjs';
import {formation,syncFormation,markRankStep,SLOTS,COUNT,wideView} from './colossus/formation.mjs';
import {buildColossus} from './colossus/model.mjs';
import {rankLevel} from './colossus/renderer.mjs';
import {RUMBLE_DURATION} from './colossus/music.mjs';
const pass=(tag,data={})=>console.log('[PASS]',tag,JSON.stringify(data));
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
const all=formation(),flat=()=>0;
assert.equal(COUNT,50);
assert.equal(new Set(SLOTS.map(s=>s.right+' '+s.back)).size,50);
for(let row=0;row<5;row++){
  const line=SLOTS.filter(s=>s.row===row);
  assert.equal(line.length,10);
  for(const s of line){
    assert.equal(s.back,48+29*row);
    if(s.column>0)assert.equal(s.right-line[s.column-1].right,34);
    if(row)assert.equal(Math.abs(s.right-SLOTS[s.index-10].right),17);
  }
}
const front=[...new Set(SLOTS.map(s=>s.right))].sort((a,b)=>a-b);
assert.equal(front.length,20);
for(let i=1;i<front.length;i++)assert.equal(front[i]-front[i-1],17);
pass('5 ranks by 10, half pitch between opposite ranks, player excluded',{width:front.at(-1)-front[0]});
for(let i=0;i<=20;i++){
  const yaw=i*2.35-8,g=newPose(18+i,0,-23+i*.7,yaw);
  g.pace=i/20;g.phase=(.11*i)%1;g.run=i>9;g.sprint=g.run?.9:0;
  g.hipTurn=.59*Math.sin(i);g.forward=i%3?1:-1;
  if(i>=13)stompAt(g,(i-13)*.19,i%2===0?-1:1);
  syncFormation(all,g,flat,.03);
  const leader=makeRig(g);
  for(const {pose,slot,rig} of all.members){
    const offset=rotate([slot.right,0,-slot.back],yaw);
    for(const key of ['yaw','pace','phase','stomp','run','sprint','hipTurn','forward'])assert.equal(pose[key],g[key]);
    close(pose.x-g.x,offset[0]);close(pose.z-g.z,offset[2]);
    for(let j=0;j<16;j++){
      const m=rig.M[j],base=leader.M[j];
      for(let k=0;k<16;k++)close(m[k]-base[k],k>=12&&k<15?offset[k-12]:0);
    }
    close(rig.grip,leader.grip);
  }
}
pass('All 16 bones on all 50 members match the moving leader on level ground');
const g=newPose(0,0,0);
syncFormation(all,g,flat,1);
syncFormation(all,g,x=>x<0?-12:0,1);
for(const {pose,rig} of all.members){
  close(pose.y,pose.x<0?-12:0,1e-4);
  for(const f of rig.feet)close(f.center[1],pose.y,1e-4);
  close(rig.crown[1]-pose.y,60,1e-4);
}
markRankStep(all,{side:1,at:.45,run:false,strong:true},flat,()=>true);
const old=JSON.stringify(all.marks[0]);
g.yaw=Math.PI;syncFormation(all,g,flat,.16);
assert.equal(old,JSON.stringify(all.marks[0]));
assert.equal(all.marks[0].points.length,50);
pass('60 m crowns, independent support, planted trails stay behind after turning');
for(const aspect of [.54,1,1.33,1.78,2.4]){
  for(let i=0;i<32;i++){
    const camera={fov:1.05,aspect,far:2500};
    wideView(camera,g,aspect,i*Math.PI/16,-1.03,1,0);
    const {pitch:p,yaw:y}=camera,a=Math.sin(y),b=Math.cos(y),s=Math.sin(p),c=Math.cos(p);
    camera.forward=[a*c,s,b*c];camera.right=[-b,0,a];camera.up=[-s*a,c,-s*b];
    for(const pose of [g,...all.members.map(m=>m.pose)]){
      assert.ok(rankLevel(pose,camera)>=0);
      for(const feet of [-12,60]){
        const x=pose.x-camera.at[0],h=feet-camera.at[1],z=pose.z-camera.at[2];
        const d=(x*a*c+h*s+z*b*c)*Math.tan(camera.fov/2);
        assert.ok(Math.abs(-x*b+z*a)<d*aspect&&Math.abs(-x*s*a+h*c-z*s*b)<d);
      }
    }
  }
}
pass('Wide lens contains leader and all ranks across 160 aspect/orbit combinations');
const expanded=buildColossus(),{vertices,indices}=buildColossus(true);
assert.equal(indices[0].length*16,expanded.length);
for(let i=0;i<indices[0].length;i++)for(let j=0;j<16;j++)assert.equal(expanded[i*16+j],vertices[indices[0][i]*16+j]);
for(const level of indices)assert.ok(level.every(v=>v<vertices.length/16));
assert.ok(indices[2].length<indices[0].length/10);
pass('Indexed near mesh matches every attribute of the original, all other faces share its vertices',{triangles:indices.map(a=>a.length/3)});
const wav=readFileSync(new URL('./colossus/rumble.wav',import.meta.url));
const fmt=wav.indexOf('fmt ')+8,pcm=wav.indexOf('data')+8,n=wav.readUInt32LE(pcm-4);
assert.equal(wav.readUInt16LE(fmt),1);assert.equal(wav.readUInt16LE(fmt+2),2);
assert.equal(wav.readUInt32LE(fmt+4),44100);assert.equal(wav.readUInt16LE(fmt+14),16);
assert.equal(n/176400,20);assert.equal(n/176400,RUMBLE_DURATION);
assert.equal(pcm+n,wav.length);assert.ok(Math.abs(wav.readInt16LE(wav.length-2))<6);
pass('Local rumble cue contains exactly 20 seconds of stereo PCM with a clean ending');
