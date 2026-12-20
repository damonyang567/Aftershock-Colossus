// Compact overhead geometry in metres. The original frame footprints are
// retained, while colour follows each frame's *current supported volume*.
import {S} from '../../aftershock-src/solid/runs.js';
import {DepthSurvey} from './relief.mjs';

const frameBounds=f=>{
  const a=[Infinity,Infinity,-Infinity,-Infinity,0];
  const decks=f.nodes.filter(n=>n.kind==='slab'&&n.count);
  for(const n of decks.length?decks:f.nodes){
    const b=n.bounds;
    if(!b||!Number.isFinite(b[0]+b[5]))continue;
    a[0]=Math.min(a[0],b[0]*S);a[1]=Math.min(a[1],b[2]*S);
    a[2]=Math.max(a[2],b[3]*S);a[3]=Math.max(a[3],b[5]*S);
    a[4]=Math.max(a[4],b[4]*S);
  }
  return a;
};
const amount=frame=>{
  let sum=0;
  for(const p of frame.nodes)if(!p.loose)sum+=p.data.cells;
  return sum;
};
// Original pavement is irregular. Trace only large sidewalk/grass slabs,
// skipping the thousands of kerb, gutter and grate pieces in the same roads.
function basePlots(site){
  const out=site.mapLots.slice();
  for(let i=0;i<site.centralCount;i++){
    const n=site.nodes[i];
    if(n.kind==='road'){
      for(const a of n.peek()){
        if((a[6]!==21&&a[6]!==3)||a[4]*S<.08)continue;
        if(a[3]-a[0]<160||a[5]-a[2]<160)continue;
        out.push((a[3]+a[0])*S*.5,(a[5]+a[2])*S*.5,(a[3]-a[0])*S*.5,(a[5]-a[2])*S*.5,a[6]===3?1:0);
      }
    }else if(n.kind==='viaduct'){
      const a=n.bounds;
      out.push((a[3]+a[0])*S*.5,(a[5]+a[2])*S*.5,(a[3]-a[0])*S*.5,(a[5]-a[2])*S*.5,2);
    }else if(n.kind==='tree')out.push(n.data.x,n.data.z,2,2,3);
  }
  return new Float32Array(out);
}
export class Atlas {
  constructor(s){
    const site=s.site,plan=site.gridPlan;
    this.relief=new DepthSurvey(plan);
    this.frames=s.frames;
    this.initial=s.frames.map(amount);
    this.volume=Array(9).fill(0);
    this.blocks=new Float32Array(s.frames.length*6);
    for(let i=0;i<s.frames.length;i++){
      const a=frameBounds(s.frames[i]).map(x=>x/(plan.unit||1));
      if(a.every(Number.isFinite))this.blocks.set(a,i*6);
      const zone=this.frames[i].district;
      if(zone!=null)this.volume[zone]+=this.initial[i];
    }
    const places=[];
    for(const place of site.landmarks){
      const {zone,x,z,y,peak,name,frame,roof}=place;
      places[zone]={zone,x,z,y,peak,name,index:s.frames.indexOf(frame),roof:roof.id};
    }
    const tag=plan.id===2?'Meridian Hotel':'North Spire';
    const index=Math.max(0,s.frames.findIndex(f=>f.name===tag)),n=index*6,blk=this.blocks;
    if(plan.id!==103)places[4]={zone:4,x:(blk[n]+blk[n+2])/2,z:(blk[n+1]+blk[n+3])/2,y:blk[n+4],peak:blk[n+4],
      name:plan.id===2?'子午线酒店':'中央北塔',index,roof:-1};
    this.places=places;
    this.plots=basePlots(site);
    this.version=0;
  }
  update(){
    this.volume.fill(0);
    for(let i=0;i<this.frames.length;i++){
      const f=this.frames[i],total=this.initial[i],standing=amount(f);
      if(f.district!=null)this.volume[f.district]+=standing;
      this.blocks[6*i+5]=total?Math.min(1,Math.max(0,1-standing/total)):0;
    }
    this.version++;
    return this.volume;
  }
  snapshot(){
    return {blocks:this.blocks,plots:this.plots,places:this.places,version:this.version,relief:this.relief.snapshot()};
  }
}
