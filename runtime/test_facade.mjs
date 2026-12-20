import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {S,box} from '../aftershock-src/solid/runs.js';
import {withColossus} from './colossus/physics.mjs';
import {MAPS,ACT} from './colossus/rig.mjs';
import {selectPanel,PANEL_LIFE,panelTrails} from './colossus/facade.mjs';
import {ImpactField} from './colossus/impactField.mjs';
let total=0;
function check(label,ok,details={}){
  assert.ok(ok,label+' '+JSON.stringify(details));total++;console.log('[PASS]',label,JSON.stringify(details));
}
const band={x:0,y:0,z:0,seed:8642};
const west=box(-101,10,0,-100,17,9,41),far=box(122,10,0,123,17,9,41);
const choice=[];
selectPanel(choice,band,99,'sash',7,[west,far]);
selectPanel(choice,band,120,'road',6,[west,far]);
check('No glass before impact, no panel sparks from roads',!choice.length);
selectPanel(choice,band,115,'sash',1,[west,far]);
selectPanel(choice,band,115,'wall',2,[west,far]);
check('Opposing facades never release from their empty midpoint',choice.length===2&&choice.every(v=>v.x===-100.5&&v.glass===(v.id===1)));
const random=Array.from({length:384},(_,j)=>[.317,.438,.673,.145].map(v=>(j*v+.761)%1));
const fx=new ImpactField();
for(let t=0;t<280;t++)fx.facade(t,choice);
const current=fx.snapshot(280);
check('Immutable snapshot bounded per material and tick',current.panels.length<=PANEL_LIFE*2&&current.panels.length>=80);
const samples=[];
panelTrails(current,random,(...row)=>samples.push(row));
check('All shard and dust parameters are finite and bounded',samples.length>160&&samples.length<=8*PANEL_LIFE&&
  samples.flat(2).every(Number.isFinite)&&samples.every(v=>v[3]>0&&v[5]>=0&&v[5]<=1),{emitted:samples.length});
check('Outward ejection follows the local pressure gradient',samples.every(v=>v[0]<-100.2));
check('Expiry removes the field without changing earlier snapshots',!fx.snapshot(280+PANEL_LIFE).panels.length&&current.panels.length>0);
for(const [game,y] of [[aftershock,0],[communityGames.find(g=>g.id===100),90]]){
  const w=new World(withColossus(game)),s=w.solver,q=w.state.colossus;
  const [x,,z]=MAPS[game.id].entry;
  const old=new Map(s.nodes.filter(n=>!n.loose&&['glass','sash','wall'].includes(n.kind)).map(n=>[n.id,{node:n,spans:n.runs}]));
  const label=MAPS[game.id].name;
  const seen=new Set();
  w.act({tick:w.tick+1,owner:1,seed:77199,tool:ACT.BIRTH,x,y,z});
  let fake=0,early=0,kept=0,duplicate=0,peak=0,bad=0;
  for(let i=0;i<195;i++){
    w.step();
    if(i%8===7){w.snapshot();s.effects.length=0;}
    const rows=q.fx.snapshot(w.tick).panels;
    peak=Math.max(peak,rows.length);
    for(const p of rows){
      if(seen.has(p.id)){
        if(p.t===w.tick)duplicate++;
        continue;
      }
      seen.add(p.id);
      const v=old.get(p.id);
      if(!v?.node.loose||v.node.runs.length)kept++;
      if(!v?.spans.some(a=>Math.abs((a[0]+a[3])*S*.5-p.x)<1e-6&&Math.abs((a[1]+a[4])*S*.5-p.y)<1e-6&&Math.abs((a[2]+a[5])*S*.5-p.z)<1e-6))fake++;
      if(Math.hypot(p.x-x,p.y-y,p.z-z)>q.stats.wave+.0001)early++;
      if(Math.abs(Math.hypot(p.u,p.v)-1)>1e-6||p.u*(p.x-x)+p.v*(p.z-z)<0)bad++;
    }
  }
  const {wallPanels,glassPanels}=q.fx.hits;
  const info={wallPanels,glassPanels,peak,n:seen.size,fake,early,kept,bad,duplicate};
  check(label+' samples both broken glazing and walls',wallPanels>7&&glassPanels>7&&peak>0&&peak<=PANEL_LIFE*2,info);
  check(label+' no early or duplicate releases, no events over a gap',!fake&&!early&&!kept&&!duplicate&&!bad&&seen.size===wallPanels+glassPanels,info);
  check(label+' all visual panels clear and matter balances',!q.fx.snapshot(w.tick).panels.length&&!w.stats().diff,{remaining:q.fx.panels.length,diff:w.stats().diff});
}
console.log('Facade checks passed:',total);
