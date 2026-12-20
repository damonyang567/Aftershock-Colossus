// Geometry, dead load, a local strike, and a controlled loss of support.
import assert from 'node:assert/strict';
import {World} from '../aftershock-src/solid/index.js';
import {aftershock} from '../aftershock-src/games/aftershock.js';
import {communityGames} from '../aftershock-src/games/communityGames.js';
import {S,mass,count} from '../aftershock-src/solid/runs.js';
import {islands} from '../aftershock-src/solid/lattice.js';
import {withColossus} from './colossus/physics.mjs';

let n=0;
const test=(label,ok,data={})=>{
  assert.ok(ok,label+' '+JSON.stringify(data));
  console.log('[PASS]',label,JSON.stringify(data));n++;
};
const overlaps=(a,b)=>a[3]>b[0]&&b[3]>a[0]&&a[4]>b[1]&&b[4]>a[1]&&a[5]>b[2]&&b[5]>a[2];
const types=['factory','relay','garden','solar','glasshouse','gable','pad'];
const boot=game=>new World(withColossus(game));
function advance(w,steps){
  for(let j=0;j<steps;j++){
    w.step();if(j%10===9){w.snapshot();w.solver.effects.length=0;}
  }
}
for(const game of [aftershock,communityGames.find(t=>t.id===100)]){
  const w=boot(game),s=w.solver,site=s.site;
  const roofs=s.nodes.filter(r=>r.roofStyle);
  const verify=(label,...v)=>test(site.gridPlan.name+' / '+label,...v);
  const layout=Object.fromEntries(types.map(key=>[key,roofs.filter(r=>r.roofStyle===key).length]));
  const parts=roofs.reduce((t,n)=>t+n.count,0);
  const pads=roofs.filter(r=>r.roofStyle==='pad');
  verify('All ordinary outer roofs have a real kit',types.every(k=>layout[k]>0)&&
    roofs.length===(game.id===2?190:85)&&roofs.every(r=>r.extended&&!r.pinned&&r.frame.extended&&r.kind==='roof'&&
      r.seat===r.frame.floors&&r.id>=site.centralCount),{layout,parts});
  verify('The east towers carry the two high landing marks',pads.length===2&&
    [2,8].every(k=>pads.some(r=>r.frame.district===k&&r.bounds[1]*S>45)));
  verify('Landmarks and original frames remain separate',site.landmarks.every(v=>!v.roof.roofStyle)&&
    !s.nodes.slice(0,site.centralCount).some(n=>n.roofStyle));
  let detached=0,overlap=0,leak=0,invalid=0,allKg=0,maxLoad=0,offDeck=0,materialError=0;
  for(const r of roofs){
    const slab=r.frame.nodes.find(v=>v.kind==='slab'&&v.seat===r.seat);
    const foot=slab.bounds;
    if(foot[4]!==r.bounds[1]||r.bounds[4]*S>=site.playArea[4]||
       r.bounds[0]<foot[0]||r.bounds[2]<foot[2]||r.bounds[3]>foot[3]||r.bounds[5]>foot[5])offDeck++;
    const groups=islands(r.runs);
    detached+=groups.filter(g=>!g.some(a=>a[1]===foot[4]&&a[0]<foot[3]&&a[3]>foot[0]&&a[2]<foot[5]&&a[5]>foot[2])).length;
    for(const [k,a] of r.runs.entries()){
      if(r.runs.slice(k+1).some(b=>overlaps(a,b)))overlap++;
      const kg=mass(a);allKg+=kg;
      if(!Number.isFinite(kg)||!(kg>0&&count(a)>0)||a[8]!=null&&(!(a[8]>0)||a[8]>1))invalid++;
      if(a[6]===36&&Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2])*S>1&&!a[8])leak++;
    }
    materialError=Math.max(materialError,Math.abs(r.runs.reduce((v,a)=>v+mass(a),0)-r.data.kg));
    for(const l of r.frame.levels)for(const b of l.posts)maxLoad=Math.max(maxLoad,b.ratio);
  }
  verify('No floating rooftop parts or overhangs beyond the slab',!detached&&!offDeck,{detached,offDeck});
  verify('No overlapping cells, invalid weights or solid zinc rooms',!overlap&&!invalid&&!leak,{overlap,invalid,leak});
  verify('Every cuttable material contributes to the mass ledger',materialError<1e-6&&allKg>0,{allKg,materialError});
  verify('All columns remain below capacity',maxLoad<1,{maxLoad});
  advance(w,170);
  verify('Stable without any input',!w.stats().diff&&!roofs.some(r=>r.loose||r.frame.pending)&&w.snapshot().status.colossus.damage.every(v=>!v));
  const localized=[];
  for(const type of types){
    const roof=roofs.find(r=>r.roofStyle===type);
    const a=roof.runs.slice(4).sort((a,b)=>b[4]-a[4]||count(b)-count(a))[0];
    const point=[0,1,2].map(i=>(a[i]+a[i+3])*S*.5);
    const old=roof.data.cells;
    w.impact(point,1.58,901+roof.id);
    localized.push({type,removed:old-roof.data.cells,loose:roof.loose});
  }
  verify('Hits remove stock at each real rooftop',localized.every(o=>o.loose||o.removed>0)&&w.stats().diff===0,{localized});
  const pass=boot(game),solver=pass.solver,fall=[];
  for(const type of types){
    const roof=solver.nodes.find(r=>r.roofStyle===type&&r.frame.floors>=3);
    const f=roof.frame,layer=f.levels[0];
    const upper=f.nodes.filter(p=>p.seat>0&&p.count),old=new Set(solver.moves.all);
    for(const v of f.nodes.filter(p=>p.seat<=0&&p.count)){
      const lost=v.data.cells,kg=v.data.kg;
      solver.edit(v,[]);solver.burnt+=lost;solver.total+=lost;solver.detachedKg+=kg;solver.fallen+=lost;
    }
    solver.onRelease(upper,0,layer.support,layer);
    const b=solver.moves.all.find(v=>!old.has(v)&&v.units.some(u=>u.kind==='roof'));
    assert.ok(b&&roof.loose,type+' did not enter the native moving assembly');
    fall.push({type,b,start:b.y});
  }
  advance(pass,32);
  const records=fall.map(v=>[v.type,+(v.start-v.b.y).toFixed(3)]);
  verify('Every roof moves down with released floors',records.every(v=>v[1]>.1),{records});
  verify('Controlled seven-building collapse preserves volume',pass.stats().diff===0,{diff:pass.stats().diff});
}
console.log('Roof checks passed:',n);
