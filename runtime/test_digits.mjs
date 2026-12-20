// Run with node runtime/test_digits.mjs. Evaluate both joint chains and
// the standing geometry edits produced by the actual pose packet.
import assert from 'node:assert/strict';
import {buildColossus} from './colossus/model.mjs';
import {digits,DIGIT_TAG,HAND_FLOATS,writeHand} from './colossus/digits.mjs';
import {World} from '../aftershock-src/solid/index.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {box} from '../aftershock-src/solid/runs.js';
import {withColossus} from './colossus/physics.mjs';
import {makeRig,transform,newPose,encodePose,decodePose,handEnvelope} from './colossus/rig.mjs';
let n=0;
function check(name,ok,extra={}){
 console.log(ok?'[PASS]':'[FAIL]',name,JSON.stringify(extra));assert.ok(ok,name);n++;
}
const data=buildColossus(),mesh=[],seen=new Set(),palette=new Float32Array(HAND_FLOATS);
const ranges=Array.from({length:10},()=>[1,0]);
let ribs=0;
for(let i=0;i<data.length;i+=16){
 const tag=data[i+15],link=data[i+9],u=data[i+11];
 if(tag<DIGIT_TAG||tag>=DIGIT_TAG+5)continue;
 if((link!==9&&link!==15)||data[i+10]!==link||u<0||u>1)ribs++;
 const d=tag-DIGIT_TAG;
 const ext=ranges[d+(link===15?5:0)];
 ext[0]=Math.min(u,ext[0]);ext[1]=Math.max(u,ext[1]);
 if(link!==15)continue;
 const p=data.slice(i,i+3),id=p.join();
 if(seen.has(id))continue;
 seen.add(id);
 const j=Math.min(2,Math.floor(u*3));
 mesh.push([p[0],p[1],p[2],64*d+16*j,u*3-j]);
}
check('Each of ten fingers reaches both ends of its palette',!ribs&&mesh.length>900&&ranges.every(q=>q[0]===0&&q[1]===1),{points:mesh.length});
const posed=(d,j,p)=>transform(palette.subarray(64*d+16*j,64*d+16*j+16),p);
const dist=(a,b)=>Math.hypot(...a.map((q,k)=>q-b[k]));
let jointGap=0,stretch=0,envError=0,prev=0,first=0,closure=0,err=[0,0],wire=0;
for(let f=0;f<=200;f++){
 const g=f/200;
 writeHand(palette,0,g);
 assert.ok(palette.every(Number.isFinite));
 for(let d=0;d<5;d++){
   const {joints}=digits[d];
   for(let j=0;j<3;j++){
     const a=posed(d,j,joints[j]),b=posed(d,j+1,joints[j]),c=posed(d,j+1,joints[j+1]);
     jointGap=Math.max(jointGap,dist(a,b));
     stretch=Math.max(stretch,Math.abs(dist(b,c)-dist(joints[j],joints[j+1])));
   }
 }
 let min=Infinity;
 const y=(k,x,v,z)=>x*palette[k+1]+v*palette[k+5]+z*palette[k+9]+palette[k+13];
 for(const [x,v,z,k,b] of mesh){
   min=Math.min(min,y(k,x,v,z)*(1-b)+y(k+16,x,v,z)*b);
 }
 const a=handEnvelope(g);
 assert.ok(min+.004>=prev,'unexpected reversal at '+g);
 prev=min;
 if(!f)first=min;
 closure=min-first;
 envError=Math.max(envError,Math.abs(min-(a.y-a.radius)));
 err[0]+=Math.abs(min-19.99);err[1]+=Math.abs(min-a.y+a.radius);
 const body={...newPose(151,-16,72,.537),sprint:g,run:g>.5,phase:g,pace:.94,stomp:.154*g,load:.11};
 const real=makeRig(body),worker=makeRig(decodePose(encodePose(body)));
 for(const [i,c] of real.contacts.entries())if(c.id.startsWith('hand')){
   wire=Math.max(wire,dist(c.b,worker.contacts[i].b),Math.abs(c.r-worker.contacts[i].r));
 }
}
check('Shared joints stay together through the full closure',jointGap<.00001,{jointGap});
check('Phalanx lengths do not change',stretch<.00001,{stretch});
check('Curling lifts the lowest point inside the hand frame',closure>2&&closure<2.5,{first,closure});
check('Hand collider tracks the low edge of the moving skin',envError<.041,{envError,average:err.map(s=>s/201),samples:201});
check('Both client and solver update the fist after quantization',wire<.082,{wire});
const thumb=posed(4,3,digits[4].joints[3]);
const index=posed(3,2,digits[3].joints[2]);
check('Thumb folds in front of the index finger',thumb[2]<1.4&&thumb[0]+.4<index[0],{thumb,index});

// Two isolated panels at the physical hand and below it. Use the native
// Twin Spires city and add probes high over the boulevard to avoid trucks
// or terrain participating. Only arm movement is under test here.
const maps=communityGames.find(g=>g.id===100);
const old=withColossus(maps),panels=[];
const start={...newPose(0,55,0),pace:1,phase:.391,sprint:1,run:true};
const hand=makeRig(decodePose(encodePose(start)));
const near=transform(hand.M[15],[8.06,23.81,.353]);
const clear=transform(hand.M[15],[8.17,21.35,.45]);
const world=new World({...old,build(args){
  const site=old.build(args);
  for(const [x,y,z] of [near,clear]){
    const n=site.add('wall',[box(x-.24,y-.22,z-.15,x+.24,y+.22,z+.15,6)]);
    panels.push(n);
  }
  return site;
}});
const cells=()=>panels.map(n=>n.data.cells);
const initial=cells();
function push(g){world.act({owner:1,seed:66103,tick:world.tick+1,...encodePose(g)})}
push({...start,z:-.24});push(start);
check('A moving fist hits its panel but leaves the lower one intact',cells()[0]<initial[0]&&cells()[1]===initial[1]&&world.stats().diff===0,{initial,cells:cells(),near,clear});
push({...start,y:52.54});
check('Descending into the second panel removes its stock without losing material',cells()[1]<initial[1]&&world.stats().diff===0,{remaining:cells(),diff:world.stats().diff});

console.log('Digit checks passed:',n);
