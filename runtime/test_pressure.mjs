// Validate the same time and damage samples used by the surface shader and
// particle pass. Include old packets, repeat bursts, slow motion and stalls.
import assert from 'node:assert/strict';
import {sampleFront,createFrontTracker,streetRadius} from './colossus/pressureFront.mjs';
import {waveRadius,FIRE,FRONT_DURATION,BAND,birthTime} from './colossus/timing.mjs';
import {cityLighting} from './colossus/ash.mjs';
import {MAPS} from './colossus/rig.mjs';
let checks=0;
const check=(name,condition,detail={})=>{
  assert.ok(condition,name+' '+JSON.stringify(detail));checks++;
  console.log('[PASS]',name,JSON.stringify(detail));
};
function packet(t,seed=187046666,start=913){
  const age=t/60;
  return {tick:start+t,pressure:{seed,start,age,radius:waveRadius(age)},scars:[],prints:[]};
}
const G=()=>({g:{},elapsed:FIRE+.3,origin:[12,0,-9],waveSeed:187046666});
const g=G();
check('Immediate ignition does not paint the wave of a previous birth',sampleFront(g,packet(93,272))===null);
const warm=cityLighting(g,packet(93,272),MAPS[2]);
check('Local ignition keeps its heat while awaiting the first valid structural packet',warm[4]===0&&warm[5]===0&&warm[6]>.9);
check('No packet, no false street contact',sampleFront(g,null)===null);
check('No giant leaves no front',sampleFront({...g,g:null},packet(12))===null);
check('No premonition during charge',sampleFront({...g,elapsed:FIRE-.1},packet(0))===null);
const old=packet(172);old.tick+=4;
check('Finished pressure bands cannot flash back',sampleFront(g,old)===null);
const air={...g,origin:[4,105,4]};
const under={...g,origin:[4,-14,4]};
const a=sampleFront(air,packet(2)),b=sampleFront(air,packet(39)),c=sampleFront(under,packet(4));
check('No street dust before an airburst reaches ground',a.street===0&&a.radius>0,a);
check('Street front is a true circular section below and above ground',
  b.street>0&&Math.abs(Math.hypot(105,b.street)-b.radius)<1e-9&&Math.abs(Math.hypot(14,c.street)-c.radius)<1e-9);
const tracker=createFrontTracker();
const high={lastBlast:air.origin,wave:b.radius},low={lastBlast:under.origin,wave:c.radius};
check('Ground intersections agree for both low and high detonations',
  streetRadius(high,'emerge',7,{seed:7})===b.street&&streetRadius(low,'emerge',1,{seed:1})===c.street);
check('Neither map displays a stale or elevated band',
  streetRadius(high,'charge',7,{seed:7})===0&&streetRadius(high,'emerge',8,{seed:7})===0&&
  streetRadius({...high,wave:66},'emerge',7,{seed:7})===0&&streetRadius({},'human')===0);
const f1=tracker(g,packet(22)),f2=tracker(g,packet(22));
check('Repeated pause is stable',Math.abs(f1.radius-f2.radius)<1e-9);
g.elapsed+=.5;
check('Worker stall cannot move beyond the last affected band',tracker(g,packet(22)).radius===f1.radius);
g.waveSeed++;
check('Identical origin with a new seed ignores old damage',tracker(g,packet(23))===null);
check('A fresh wave starts at the source',tracker(g,packet(0,g.waveSeed)).radius===waveRadius(0));
for(const fps of [12,24,30,60,144]){
  for(const late of [false,true]){
    const track=createFrontTracker(),giant=G();
    let gap=0,ahead=0,previous=0,back=0,matched=0,lightError=0,oldGap=0,frames=0,jumps=0;
    for(let i=0;i<fps*9;i++){
      const t=i/fps;
      giant.elapsed=birthTime(t+FIRE);
      const local=giant.elapsed-FIRE;
      const time=local-.075-(late?Math.max(0,(local-.68)*.38):0);
      const tick=Math.floor(time*60);
      const fx=tick<0?packet(175,222):packet(tick);
      const front=track(giant,fx);
      if(!front)continue;
      const street=cityLighting(giant,fx,MAPS[2],front);
      const r=fx.pressure.radius;
      if(front.radius<previous-1e-7)back++;
      if(tick/60>FRONT_DURATION)matched++;
      jumps=Math.max(jumps,front.radius-previous);
      previous=front.radius;
      gap=Math.max(gap,r-front.radius);
      ahead=Math.max(ahead,front.radius-r);
      oldGap=Math.max(oldGap,waveRadius(local)-r);
      lightError=Math.max(lightError,Math.abs(street[4]-front.radius));
      frames++;
    }
    const tag=fps+' Hz '+(late?'under simulated load':'normal');
    check(tag+' stays within one eight-metre band',frames>38&&oldGap>30&&gap<=BAND+.0001&&ahead<1e-8&&!back,{frames,gap,ahead,back,oldGap});
    check(tag+' lighting follows the same front',lightError<.0001,{lightError});
    check(tag+' fades at the outer limit',previous>1078&&jumps<128,{previous,matched,jumps});
  }
}
console.log('Pressure checks passed: '+checks);
