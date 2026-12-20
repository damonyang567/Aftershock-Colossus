import assert from 'node:assert/strict';
import {birthFrame,streetOrigin} from './colossus/burstLens.mjs';
import {StreetLens} from './colossus/streetLens.mjs';
import {FIRE,READY,waveRadius} from './colossus/timing.mjs';
import {MAPS} from './colossus/grid.mjs';
let passed=0;
const check=(name,ok,detail={})=>{assert.ok(ok,name+' '+JSON.stringify(detail));passed++;console.log('[PASS]',name,JSON.stringify(detail))};
const sky=()=>false,blocked=()=>true;
const planar={ray(x,y,z,u,v,w,d){return v===-1&&y>=0&&y<d?{d:y}:null;}};
const edge={ray(x,y,z,u,v,w,d){return v===-1&&y>=0&&y<d?{d:y+8}:null;}};
const picker=(p,map,field=planar,wall=sky,body=sky)=>streetOrigin(p,2.7,map.bounds,field,wall,body);
for(const map of Object.values(MAPS)){
  const {bounds:b,name}=map;
  let count=0;
  for(let z of [b[2]+.14,0,b[3]-.14])for(let x of [b[0]+.14,0,b[1]-.14])for(let y of [0,101]){
    const v=picker([x,y,z],map);
    if(v&&map.contains(v.x,v.z)&&Math.abs(v.y-1.81)<1e-8&&Math.hypot(v.x-x,v.z-z)>=82)count++;
  }
  check(name+' observer remains on the playable bank at map edges',count===18,{count});
  check(name+' no lens hovering inside an old crater',!picker([0,0,0],map,edge));
  check(name+' no view through static skyline or mobile roofs',
        !picker([0,0,0],map,planar,blocked)&&!picker([0,0,0],map,planar,sky,blocked));
}
const focus=new Float32Array(16);
focus[0]=90;focus[2]=2.6;focus[8]=1;
const street=streetOrigin([0,0,0],1.24,MAPS[2].bounds,planar,sky,sky,{data:focus});
check('The observer looks past a real walker from a safe distance',street.witnesses===1&&street.actor===0&&Math.hypot(street.x-90,street.z-2.6)>2,street);
for(const altitude of [0,91]){
  const lens=new StreetLens(),cam={at:[0,1.75,0],fov:1.08};
  const giant={elapsed:0,g:{x:0,y:0,z:0,yaw:0},origin:[0,altitude,0],waveSeed:88};
  const pressure={seed:136,radius:1080};
  const status={streetPeople:{data:focus},colossusFX:{pressure}};
  const frame=(dt=1/60)=>birthFrame(lens,cam,giant,planar,sky,MAPS[2].bounds,status,dt);
  check('Inactive observer leaves the default shot alone',!frame()&&cam.at[1]===1.75);
  lens.toggle();assert.ok(frame());
  const v=lens.seat;
  const d=Math.hypot(v.x,v.y-altitude,v.z);
  const label=altitude+' m ';
  let early=0,late=0,bad=0,peak=0;
  const state=JSON.stringify(giant.origin);
  for(let j=0;j<Math.floor(READY*60);j++){
    const local=giant.elapsed=j/60,a=local-FIRE;
    if(a>.13){pressure.seed=88;pressure.radius=waveRadius(a-.13)}
    if(!frame()||![...cam.at,cam.yaw,cam.pitch,cam.giantFov].every(Number.isFinite))bad++;
    if(pressure.seed!==88||pressure.radius<d){
      if(lens.passage!==null||Math.abs(cam.at[1]-height())>1e-7)early++;
    }else if(lens.passage===null)late++;
    peak=Math.max(peak,Math.abs(cam.at[1]-height()));
    function height(){return v.level+1.81;}
  }
  check(label+' shake waits for this specific front',!early&&!late&&peak>.04&&peak<.15,{d,early,late,peak});
  check(label+' steady observation with the player origin untouched',!bad&&lens.cuts===1&&state===JSON.stringify(giant.origin));
  check(label+' hands the same seat to the active street camera',lens.frame(cam,giant.g,planar,sky,MAPS[2].bounds,0,1/60,0)&&lens.cuts===1&&lens.seat===v);
  lens.reset();
  check(label+' reset clears the viewpoint and the jolt',!lens.info()&&lens.passage===null);
}
console.log('Burst lens checks passed:',passed);
