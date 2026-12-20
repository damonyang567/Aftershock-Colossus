// Giant contact, map 103. Native runs are half-open boxes in integer
// cells (40 per game metre). A detached piece is debited once and handed
// to the same solver as the original city. No replacement rubble meshes.
import {FixtureSupport} from './fixtureSupport.mjs';
import {RoomMotion} from './roomMotion.mjs';
import {local} from '../../aftershock-src/solid/motion.js';
import {count,mass,merge,subtract,distance2,U,S} from '../../aftershock-src/solid/runs.js';
import {CELLS,features,UNIT} from './records.mjs';
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const actual=n=>!n.loose&&n.count>0;
const alive=n=>actual(n)&&!n.failed&&n.area>.0008;
const storey=(n,L)=>clamp(n.seat-(!n.inside&&(n.kind==='slab'||n.kind==='roof')?1:0),0,L-1);
const centre=r=>[(r[0]+r[3])*.5*S,(r[1]+r[4])*.5*S,(r[2]+r[5])*.5*S];
const volume=runs=>runs.reduce((v,r)=>v+count(r),0);
const unit=(runs,kind='rubble',seat=0)=>({runs,kind,seat,bay:-1});
const seed=(n,t)=>((Math.imul(n,1597334677)^Math.imul(t+27,3812015801))>>>0)/4294967296;
const suit=new Set(['wall','post','slab','roof','stair','furniture']);
const noSideways=[0,0];
function flight(b,dir,scale,roll,drop=0){
 if(!b)return;
 const [x,z]=dir;
 b.vx+=x*scale;b.vz+=z*scale;b.vy+=drop;
 b.wx+=z*roll;b.wz-=x*roll;
}
function direction(pos,origin,bearing){
 let x=pos[0]-origin[0],z=pos[2]-origin[1],d=Math.hypot(x,z)||1;
 x=x/d+.93*bearing[0];z=z/d+.93*bearing[1];d=Math.hypot(x,z);
 return d>.01?[x/d,z/d]:[0,1];
}
function records(f){
 const rows=f.levels.map((layer,j)=>({posts:layer.posts,deck:[],wall:[],members:[],j,land:0,skin:0}));
 for(const n of f.nodes){
   const row=rows[storey(n,rows.length)];
   if(!row)continue;
   row.members.push(n);
   if(n.inside)continue;
   if(n.kind==='wall'){row.wall.push(n);row.skin+=n.data.cells;}
   if(n.kind==='slab'){row.deck.push(n);row.land+=n.data.cells;}
 }
 return {f,rows,hit:new Map(),released:new Set(),marks:[],major:null};
}
// Material knocked out on impact. Merge adjacent cuts before choosing
// individual hard fragments. Under pressure the fine stock stays dust.
export class Fracture {
 constructor(s,q){
   this.s=s;this.q=q;this.fittings=new RoomMotion(s,q);this.support=new FixtureSupport(this);
   this.frames=new Map();
   for(const f of s.frames){
     const site=features[f.feature];
     if(site&&f.levels.length){
       const b=records(f);b.open=!!site.collar;
       // Long, paired piers share a single cap in the campus drawing.
       // The rest of the portico can be stable after one support breaks.
       b.span=site.id==='PAI'?5.15:site.id==='E5'?7.91:0;
       this.frames.set(f,b);
     }
   }
   this.jobs=[];this.watch=new Set();this.chunks=[];this.impacts=new Map();
   Object.assign(q.stats,{collisionPieces:0,contactStock:0,localFalls:0,floorDrops:0,
    brokenPiers:0,storyReleases:0,failingFrames:0,crushedRubble:0,rubbleCells:0,grainStrikes:0,panelBreaks:0});
   const drain=s.drainPress;
   s.drainPress=()=>{
     const queue=s.press;
     let put=0;
     for(let i=0;i<queue.length;i++){
       const hit=queue[i];
       if(!this.peel(hit))queue[put++]=hit;
     }
     queue.length=put;
     if(put)drain.call(s);
   };
   const release=s.onRelease;
   s.onRelease=(nodes,j,load,layer)=>{
     const frame=this.frames.get(nodes[0]?.frame),hit=frame&&frame.hit.size>0;
     const body=release(nodes,j,load,layer);
     if(body&&frame)this.carry?.(frame,nodes,body);
     if(body&&hit){
       frame.released.add(j);
       if(frame.major&&j<=frame.major.j)frame.major=null;
       this.q.stats.storyReleases++;
       // Native articulation keeps the upper floors. Release the stricken
       // storey's infill too, so it cannot prop the falling building up.
       if(!frame.open)this.schedule(frame,j,'infill',1);
     }
     return body;
   };
 }
 splitOff(parent,n){
   // Index new local components by the same physical tier and room. The
   // original surface area denominator stays unchanged across a split.
   n.extended=true;
   if(parent.unpacked)n.unpacked=true;
   if(parent.inside){n.inside=parent.inside;n.roomLevel=parent.roomLevel;}
   const b=this.frames.get(n.frame);
   const row=b?.rows[storey(parent,b.rows.length)];
   if(!row)return;
   row.members.push(n);
   if(!n.inside){
     if(n.kind==='wall')row.wall.push(n);
     if(n.kind==='slab')row.deck.push(n);
   }
 }
 begin(type,a,move){
   const length=Math.hypot(move?.[0]||0,move?.[2]||0);
   this.bearing=length>.015?[move[0]/length,move[2]/length]:noSideways;
   this.origin=[a.x*UNIT,a.z*UNIT];this.type=type;
   this.heavy=type==='stomp'&&a.alt;
   this.force=a.run?1.21:a.alt?1.41:type==='stomp'?1.01:.91;
   this.impacts.clear();this.chunks.length=0;
 }
 // Keep actual slices returned by subtract, never a union of overlapping
 // spherical estimates. Multiple edits in one pose share one release budget.
 hit(n,chips){
   if(!chips?.length||!n.frame||!suit.has(n.kind))return;
   const b=this.frames.get(n.frame);
   this.cutaway?.(n,chips);
   if(n.kind==='furniture'){
      const dir=direction(centre(chips[0]),this.origin,this.bearing);
      chips=this.fittings.take(n,chips,dir[0],dir[1],this.force,true);
   }
   const row=b?.rows[storey(n,b.rows.length)];
   const k=n.kind;
   for(const r of chips){
     const kg=mass(r);
     if(!(kg>0))continue;
     if(k!=='roof'&&kg>5||kg>40){
       const score=Math.min(kg,1250)*(k==='wall'?2.48:k==='post'?1.21:1);
       this.chunks.push({r,n,kg,score});
     }
     if(!row||k==='stair'||n.inside)continue;
     let hit=this.impacts.get(row);
     if(!hit)this.impacts.set(row,hit={b,row,x:0,y:0,z:0,sum:0,pier:false,low:false});
     const w=kg*(k==='post'?2.8:k==='roof'?.14:k==='wall'?1.45:1);
     hit.x+=w*(r[0]+r[3])*.5;hit.y+=w*(r[1]+r[4])*.5;hit.z+=w*(r[2]+r[5])*.5;
     hit.sum+=w;
     if(k==='post'&&!alive(n)&&!hit.pier){
       hit.pier=true;hit.px=n.x*U;hit.pz=n.z*U;
     }
     hit.low||=k==='wall'||k==='post';
   }
 }
 // A single campus wall can comprise a long chain of separate runs.
 // A second contact with a fragment mustn't discard the complete chain.
 // Keep the native crush queue for all other materials and mechanisms.
 peel({n,h,kg}){
   if((n.kind!=='wall'&&!n.inside)||!actual(n)||!n.frame)return false;
   const b=this.frames.get(n.frame);
   if(!b||b.open||!b.hit.size||b.released.has(n.seat))return false;
   const a=n.bounds;
   if(Math.max(a[3]-a[0],a[5]-a[2])<CELLS*7.5)return false;
   const {s,q}=this;
   const p=[h.x,h.y,h.z],v=Math.abs(h.speed);
   if(v<.32&&kg<94)return true;
   const r=CELLS*clamp(.59+.34*v+.014*Math.sqrt(kg),.82,3.34);
   const x=h.x*U,z=h.z*U,y=h.y*U,w=r+Math.min(CELLS*1.42,.29*r);
   const part=this.patch(n,[Math.floor(x-r),Math.floor(y-w),Math.floor(z-r),Math.ceil(x+r),Math.ceil(y+w),Math.ceil(z+r)]);
   if(!part)return true;
   const power=clamp(v*.55,.7,4.81);
   if(s.moves.all.length>156||part.reduce((v,r)=>v+mass(r),0)<172)
     s.chips.emit(part,...p,power,s.f+n.id,null,18);
   else{
     const chip=s.cast(part,p,power,s.f+n.id);
     if(chip)chip.campusFall=true;
   }
   s.emit(3,...p,Math.min(1.47,.32+.22*v),part[0][6]);
   q.stats.panelBreaks++;
   return true;
 }
 // A second footfall can meet the top of a heap rather than a standing
 // node. Hit-test in the fragment's rotated rest frame. The engine owns
 // re-cutting, transfer of angular momentum and the accounting for chips.
 press(spheres){
   const {s,q}=this;
   if(this.type!=='stomp'||!s.moves.all.length)return;
   const depth=this.heavy?1.34:.66,candidates=[];
   const busy=s.moves.awake>146||s.chips.active.length>3700;
   for(const b of s.moves.all){
     if(b.kg<(this.heavy?145:455)||b.part||b.vehicle||b.onRail||
       b.age<(this.heavy?.33:.83)&&!b.sleep)continue;
     // A detached section can lose its original body ID on the first
     // landing. Its daughter plates are still eligible for a second step.
     if(!b.campusFall&&!b.frameKg&&!b.units.some(u=>u.kind==='plate'||suit.has(u.kind)))continue;
     let best=null;
     // Compare only the three (or four) sole samples of this footfall.
     for(const c of spheres){
       const p=c.p,r=Math.min(depth*1.57,c.r*.69);
       if(p[0]+r<b.x0||p[0]-r>b.x1||p[1]+r<b.y0||p[1]-r>b.y1||p[2]+r<b.z0||p[2]-r>b.z1)continue;
       const [x,y,z]=local(b,...p);
       let d2=(r*U)**2;
       for(const run of b.runs){
         const d=distance2(run,x*U,y*U,z*U);
         if(d<d2)d2=d;
         if(d<4)break;
       }
       const penetration=r-Math.sqrt(d2)*S;
       if(penetration>.045&&(!best||penetration>best.d))best={p,r,d:penetration,b};
     }
     if(best)candidates.push(best);
   }
   candidates.sort((a,b)=>b.d*Math.min(2500,b.b.kg)-a.d*Math.min(2500,a.b.kg));
   const limit=this.heavy&&!busy?3:1;
   for(const {b,p,r} of candidates.slice(0,limit)){
     if(s.moves.byID[b.id]!==b)continue;
     const before=s.total;
     s.cutDynamic(b,p,r,1,(Math.imul(b.id,2347)+s.f*61)&0x7fffffff);
     if(s.total===before)continue;
     q.stats.crushedRubble++;
     q.stats.rubbleCells+=s.total-before;
     q.fx.burst(s.f,'structure',...p,r,b.mat);
   }
 }
 finish(spheres){
   this.press(spheres);
   const {s,q}=this;
   if(this.chunks.length){
     const tick=s.f,cap=s.moves.all.length;
     if(this.impacts.size&&(s.moves.awake>66||this.chunks.length>10))s.volleyEnd=Math.max(s.volleyEnd,tick+76);
     if(tick!==this.shardTick){this.shardTick=tick;this.shards=0;}
     this.chunks.sort((a,b)=>b.score-a.score);
     const grains=cap>254||s.moves.awake>155;
     const limit=grains?2:cap>129?1:this.type==='stomp'?6:3;
     let last=null;
     for(const {r,n,kg} of this.chunks){
       if(this.shards>=limit)break;
       const p=centre(r);
       if(last&&Math.hypot(last[0]-p[0],last[1]-p[1],last[2]-p[2])<.76)continue;
       const dir=direction(p,this.origin,this.bearing),roll=seed(n.id,tick+this.shards);
       let b;
       if(grains&&kg<2150){
         s.chips.emit([r],...p,4.1*this.force,tick*43+n.id,null,13);
         q.stats.grainStrikes++;
       }else b=s.add([unit([r])]);
       // remove() accounted this slice as crushed material. s.add hands
       // even a rejected body to the native grains. Reclassify once.
       s.burnt-=count(r);q.stats.contactStock+=count(r);
       if(b){
         const speed=this.force*(2.8+roll*3.16)*clamp(1.35-kg/7900,.61,1.22);
         flight(b,dir,speed,.8+roll*1.68,.89+roll*1.94);
         b.wy+=(roll-.5)*2.23;
         q.stats.collisionPieces++;
       }
       this.shards++;last=p;
     }
   }
   const anchors=new Map();
   for(const h of this.impacts.values()){
     const {b,row}=h;
     let old=b.hit.get(row.j);
     if(!old)b.hit.set(row.j,old={force:0,cumulative:0,first:s.f,weight:0});
     const r=h.sum;
     old.cumulative+=r;old.last=s.f;
     if(r>old.weight||h.pier){
       old.x=h.x/r;old.y=h.y/r;old.z=h.z/r;old.weight=r;
       old.dir=this.bearing;
     }
     old.force=Math.max(old.force,this.force);
     if(b.open){
       if(!b.span||!h.pier)continue;
     }else this.watch.add(b);
     if(h.low||row.j===0||h.pier){
       const a=anchors.get(b);
       if(!a||a.row.j>row.j)anchors.set(b,h);
     }
   }
   for(const [b,h] of anchors){
     const x=b.span?h.px:h.x/h.sum,z=b.span?h.pz:h.z/h.sum,j=h.row.j;
     if(h.sum<110&&!h.pier)continue;
     const a=b.hit.get(j);
     if(a.cumulative<595/this.force&&!h.pier)continue;
     const R=CELLS*(b.span||(this.type==='stomp'?6.84:5.89)*this.force);
     if(b.marks.some(o=>o.j<=j&&Math.hypot(x-o.x,z-o.z)<.89*(R+o.r)))continue;
     const cut={x,z,j,r:R,dir:direction([x*S,0,z*S],this.origin,this.bearing),force:this.force};
     if(this.jobs.length<70){
       b.marks.push(cut);
       this.schedule(b,j,'bay',h.pier?3:6,cut);
     }
   }
   this.impacts.clear();this.chunks.length=0;
 }
 // Pull only the intersecting bay out of the registered stock. The
 // columns beside the new opening keep their previous reaction area.
 patch(n,box){
   if(!actual(n))return;
   const a=n.bounds;
   if(box[0]>=a[3]||box[3]<=a[0]||box[2]>=a[5]||box[5]<=a[2])return;
   const keep=[],cut=[];
   for(const r of n.runs)subtract(r,box,keep,cut);
   if(!cut.length)return;
   const s=this.s,cells=volume(cut),kg=n.data.kg;
   this.cutaway?.(n,cut);
   this.editStock(n,keep.length>30?merge(keep):keep);
   s.fallen+=cells;s.detachedKg+=kg-n.data.kg;
   return cut;
 }
 drop(b,j,cut){
   const {s,q}=this,row=b.rows[j];if(!row||!row.members.some(actual))return;
   const r=cut.r*(1+.034*(j-cut.j));
   const box=[Math.round(cut.x-r),-32768,Math.round(cut.z-r),Math.round(cut.x+r),32767,Math.round(cut.z+r)];
   const debris=[],bearing=[];
   for(const n of row.members){
     if(n.pinned||!actual(n)||n.kind==='stair'&&!n.inside||!suit.has(n.kind))continue;
     if(n.inside&&n.roomLevel%features[n.frame.feature].step===0&&n.inside===16)continue;
     if(b.open&&n.kind!=='slab'&&n.kind!=='roof')continue;
     let part=this.patch(n,box);
     if(!part)continue;
     if(n.kind==='furniture'){
       const away=direction(centre(part[0]),[cut.x*S,cut.z*S],cut.dir);
       part=this.fittings.take(n,part,away[0],away[1],cut.force,false);
       if(!part.length)continue;
     }
     const member=unit(part,n.kind,n.seat);
     (n.kind==='slab'||n.kind==='roof'?bearing:debris).push(member);
   }
   const launch=(list,slab)=>{
     if(!list.length)return;
     const body=s.add(list);if(!body)return;
     const advance=seed(body.id,s.f);
     body.campusFall=true;
     const away=direction([body.x,body.y,body.z],[cut.x*S,cut.z*S],cut.dir);
     if(slab){
       body.stack=body.kg>720;
       if(body.stack)s.capacity(body);
       flight(body,away,cut.force*(.5+advance*.76),.23+advance*.29,-.81);
       q.stats.floorDrops++;
       q.fx.release(s.f,body);
       s.emit(4,body.x,body.bounds[1]*S,body.z,Math.min(3.5,.68+body.radius*.41),body.mat);
     }else{
       flight(body,away,cut.force*(2.14+advance*1.16),.82+advance*.41,.091);
       body.wy=(advance-.5)*1.415;
       q.fx.burst(s.f,'structure',body.x,body.y,body.z,Math.min(3,body.radius*.68),body.mat);
     }
   };
   launch(debris,false);launch(bearing,true);
   if(debris.length||bearing.length)q.stats.localFalls++;
   if(j+1<b.rows.length&&!b.major)this.schedule(b,j+1,'bay',3,cut);
 }
 infill(b,j){
   const {s,q}=this,row=b.rows[j];if(!row)return;
   const impact=b.hit.get(j)||b.hit.values().next().value;if(!impact)return;
   for(const n of row.wall){
     if(!actual(n))continue;
     const runs=n.runs;
     s.unpin(n);
     // Tip connected brick facades outwards into the street. The wall
     // can strike other rubble and break again on impact.
     const obj=s.add([unit(runs,'wall',j)]);
     if(!obj)continue;
     const dir=direction([obj.x,obj.y,obj.z],[b.f.x,b.f.z],impact.dir);
     flight(obj,dir,1.58+seed(obj.id,j)*1.34,.98,.172);
     obj.campusFall=true;q.stats.collisionPieces++;
     this.track?.(n,obj);
   }
 }
 failPier(b,j){
   const {s,q}=this,row=b.rows[j],impact=b.hit.get(j);
   if(!row||!impact||b.released.has(j)||!row.deck.some(actual))return;
   const live=row.posts.filter(alive);
   if(!live.length)return;
   // Punch towards the damaged bay. Retaining sound bearings on the
   // far side lets Frame.step choose whether to hinge or to free-fall.
   const d=p=>(p.x-impact.x*S)**2+(p.z-impact.z*S)**2;
   live.sort((a,b)=>d(a)-d(b));
   const p=live[0];
   p.damage=1;p.failed=true;p.area=0;b.f.dirty=true;
   s.onFail(p);q.stats.brokenPiers++;
   if(live.length>1)this.schedule(b,j,'bearing',3);
 }
 assess(b){
   if(b.major){
     const j=b.major.j;
     if(!b.released.has(j)&&b.rows[j].deck.some(actual)&&this.s.f-b.major.start<60)return;
     b.major=null;
   }
   for(let j=0;j<b.rows.length;j++){
     const a=b.hit.get(j);
     if(!a||a.last<=this.s.f-60)continue;
     const row=b.rows[j];
     if(!row.land||!row.deck.some(actual)||b.released.has(j))continue;
     const left=nodes=>nodes.reduce((t,n)=>t+(actual(n)?n.data.cells:0),0);
     const loss=1-left(row.deck)/row.land;
     const walls=row.skin?1-left(row.wall)/row.skin:0;
     const shear=row.posts.filter(p=>!alive(p)).length/row.posts.length;
     // These are gameplay thresholds. Neither a nick to a moulding nor
     // one destroyed window destabilises a whole building. A severed
     // floor line plus loss of wall or column support starts a cascade.
     const share=loss*.91+Math.min(.4,walls)*.31+shear*.213;
     const deep=a.cumulative>970&&loss>.118&&share>.283/Math.sqrt(a.force);
     if(!deep&&!(shear>=.46&&walls>.08&&loss>.042))continue;
     if(a.cumulative<518||this.s.f-a.first<12)continue;
     b.major={j,start:this.s.f};
     this.schedule(b,j,'bearing',3);
     this.q.stats.failingFrames++;
     return;
   }
 }
 step(){
   const {s}=this;
   for(const b of this.watch){
     this.assess(b);
     if(![...b.hit.values()].some(v=>v.last>s.f-60))this.watch.delete(b);
   }
   let work=0,put=0;
   for(let i=0;i<this.jobs.length;i++){
     const job=this.jobs[i],{b,j,type,due,cut}=job;
     if(due>s.f||work>=5){this.jobs[put++]=job;continue;}
     work++;
     if(type==='bay'){
       if((!b.major||j<b.major.j)&&!b.released.has(j))this.drop(b,j,cut);
     }else if(type==='bearing')this.failPier(b,j);
     else this.infill(b,j);
   }
   this.jobs.length=put;
   this.support.step();
 }
 schedule(b,j,type,delay,cut=null){
   this.jobs.push({b,j,type,due:this.s.f+delay,cut});
 }
}
