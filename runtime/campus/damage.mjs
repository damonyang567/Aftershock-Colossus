// Campus render metadata. 'bits' is the immutable contract with gameplay:
// a changed node is no longer pristine. The separate render word describes
// which damaged faces can still be drawn, where to clip them in rest space,
// and how each *surviving* moving member is posed by native Mechanics.
import {trackSolverEdits,subtractStock} from './removals.mjs';
import {count} from '../../aftershock-src/solid/runs.js';
import {CELLS,SLOTS,features} from './records.mjs';

// A cutter makes a rounded tunnel, including its oblique intersection with
// the tile face. Keep the true removed AABB for eventual compaction only.
// The spare component of the second vec4 holds the positive beam radius.
// An ordinary collapse or an architectural entry has radius zero.
function tileBore(list,runs,flag,bore){
 const {line,r}=bore;
 if(!runs.length||flag!==16||r<=0||!Number.isFinite(line.depth)||line.depth<=0)return false;
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,flag];
 for(const a of runs)for(let i=0;i<3;i++){
    b[i]=Math.min(b[i],a[i]*CELL-.038);
    b[i+3]=Math.max(b[i+3],a[i+3]*CELL+.038);
 }
 const beam=new Array(7);
 for(let i=0;i<3;i++){
    beam[i]=line.origin[i]*2;beam[3+i]=beam[i]+2*line.depth*line.dir[i];
 }
 beam[6]=2*r+.022;
 if(!beam.every(Number.isFinite))return false;
 b.beam=beam;list.push(b);
 // Keep the most recent precise holes. The distant changes still have a
 // conservative bound if this one slab has taken dozens of direct hits.
 if(list.length>18)compact(list,18);
 return true;
}

// [0..6] visible bits, [8..12] number of cut boxes, [13..15] body count,
// [16..31] vec4 offset. Two vec4s per box and four per distinct body.
// No persistent GPU allocation per fracture, no wrapped storage indices.
export const MAX_RECORDS=32768;
const MAX_HOLES=26, CELL=1/CELLS;
function hole(list,r,flag,n,native=false){
 // The surveyed smooth wall is slightly outside the discrete stock.
 // Reach through its relief in the normal direction, but avoid spreading
 // along a whole wing. In particular a cut in one wall can't clip its back.
 const site=features[n.frame.feature];
 const trim=site?.collar;
 const alongX=!n.inside&&!n.entry&&(flag===1||flag===4),alongZ=!n.inside&&!n.entry&&(flag===2||flag===8);
 const w=alongX||alongZ,roof=flag===32&&!n.inside,deck=flag===16;
 const radius=Math.max(r[3]-r[0],r[4]-r[1],r[5]-r[2])*CELL;
 const precise=native&&n.propIndex!==undefined;
 const local=precise?.057:native?Math.min(.292,.044+.18*radius):.39;
 const X=alongZ?2.34:roof?1.12:deck?.57:local,Z=alongX?2.34:roof?1.12:deck?.57:local;
 const reach=native?local:w?.31:.4;
 const a=[r[0]*CELL-X,r[1]*CELL-reach,r[2]*CELL-Z,
          r[3]*CELL+X,r[4]*CELL+(roof?1.44:native?reach:w?.58:.42),r[5]*CELL+Z,flag];
 if(n.inside&&n.kind==='furniture'&&!precise){
   a[1]-=1.82;a[4]+=1.48;
   a[0]-=.22;a[2]-=.22;a[3]+=.22;a[5]+=.22;
 }
 // A portal's inscriptions, a fountain jet and the stand's handrail
 // share a thin physical cap. Clip to the full height of that ornament.
 if(trim&&(roof||deck)){
   a[1]=site.low-.45;a[4]=site.top+site.height+Math.max(10,site.ridge+3);
   const inset=site.id==='E5'?.86:.42;
   a[0]-=inset;a[2]-=inset;a[3]+=inset;a[5]+=inset;
 }else if(trim&&n.kind==='stair'){
   a[1]=site.low-.25;a[4]+=.52;
 }
 // Merge adjacent or overlapping runs. Prefer the least additional empty
 // area in 3 projections, so L-shaped openings keep their inside corner.
 const max=precise?18:6;
 let best=-1,cost=Infinity,near=false;
 for(let i=0;i<list.length;i++){
   const b=list[i];
   const dx=Math.max(a[0]-b[3],b[0]-a[3]),dy=Math.max(a[1]-b[4],b[1]-a[4]),dz=Math.max(a[2]-b[5],b[2]-a[5]);
   const gap=Math.max(dx,dy,dz);
   if(gap>.37&&list.length<max)continue;
   const x=Math.max(a[3],b[3])-Math.min(a[0],b[0]),y=Math.max(a[4],b[4])-Math.min(a[1],b[1]),z=Math.max(a[5],b[5])-Math.min(a[2],b[2]);
   const ax=a[3]-a[0],ay=a[4]-a[1],az=a[5]-a[2],bx=b[3]-b[0],by=b[4]-b[1],bz=b[5]-b[2];
   const overlap=Math.max(0,Math.min(ax,bx,-dx))*Math.max(0,Math.min(ay,by,-dy))*Math.max(0,Math.min(az,bz,-dz));
   const empty=Math.max(0,x*y*z-ax*ay*az-bx*by*bz+overlap);
   const score=empty+Math.max(0,gap)*56;
   if(score<cost){cost=score;best=i;near=gap<.38&&empty<.145*x*y*z+1.55;}
 }
 if(!near&&list.length<max){list.push(a);return;}
 const b=list[best];if(b.beam)delete b.beam;
 for(let i=0;i<3;i++){b[i]=Math.min(a[i],b[i]);b[i+3]=Math.max(a[i+3],b[i+3]);}
}
// A severely damaged storey can run out of box slots. Join the nearest
// pair on the same surface rather than losing the next entire facade.
function compact(cuts,max=MAX_HOLES){
 while(cuts.length>max){
   let left=0,right=0,cost=Infinity;
   for(let i=0;i<cuts.length;i++)for(let j=0;j<i;j++){
     const a=cuts[i],b=cuts[j];if(a[6]!==b[6])continue;
     let score=(a.beam?1.5:0)+(b.beam?1.5:0);
     for(let k=0;k<3;k++){
       const gap=Math.max(0,a[k]-b[k+3],b[k]-a[k+3]);
       const span=Math.max(a[k+3],b[k+3])-Math.min(a[k],b[k]);
       score+=gap*gap*18+span*span;
     }
     if(score<cost){cost=score;left=j;right=i;}
   }
   const a=cuts[left].slice(),b=cuts[right];
   for(let k=0;k<3;k++){a[k]=Math.min(a[k],b[k]);a[k+3]=Math.max(a[k+3],b[k+3]);}
   cuts[left]=a;cuts.splice(right,1);
 }
}
function pose(out,b,flags){
 // b.r stores column vectors. Positions and the rest centroid are in
 // half-metres in the campus solver. Rendering is in world metres.
 const r=b.r;
 out.push(flags,0,0,0);
 for(let i=0;i<3;i++){
   const d=i===0?b.x:i===1?b.y:b.z;
   out.push(r[i],r[i+3],r[i+6],2*(d-r[i]*b.cx-r[i+3]*b.cy-r[i+6]*b.cz));
 }
}
function carrier(m,e,rebuilt){
 const b=e.body;
 if(!b||!e.runs)return null;
 if(m.byID[b.id]===b&&b.units.some(u=>u.runs===e.runs))return b;
 // A split on a lower deck may re-parent a completely untouched roof.
 // Body indices are reused: follow the exact surviving run array only.
 if(!rebuilt.units){
   const map=rebuilt.units=new Map();
   for(const body of m.all)for(const u of body.units)map.set(u.runs,body);
 }
 return e.body=rebuilt.units.get(e.runs)||null;
}
export function surfaceState(s,q){
 const bits=new Uint32Array(SLOTS),visible=new Uint32Array(SLOTS),list=s.site.campusParts;
 const faces=new Map(),levels=new Map(),active=new Set();
 for(const [n,slot,flag,total] of list){
   if(!n.frame)continue;
   if(!levels.has(slot))levels.set(slot,[]);
   if(!faces.has(n))faces.set(n,[]);
   const f={n,slot,flag,total,missing:0,boxes:[],body:null,runs:null};
   faces.get(n).push(f);levels.get(slot).push(f);
 }
 const fracture=q.fracture;
 trackSolverEdits(s,q,faces);
 // Whole units freed by a lost support have an exact per-object mask.
 // Do not cut a larger hole through the neighbouring seat or opposite wall.
 fracture.extract=(n,cells)=>{
   for(const f of faces.get(n)||[]){
     f.missing+=cells;active.add(f.slot);
   }
 };
 fracture.itemCuts=(n,template,cells)=>{
   const lost=subtractStock(template,n.runs,cells);
   if(!lost?.length||lost.length>1152)return null;
   const boxes=[];
   for(const r of lost)hole(boxes,r,1,n,true);
   return boxes;
 };
 fracture.cutaway=(n,chips,native=false)=>{
   if(n.kind==='slab')fracture.support.note(n,chips);
   const entries=faces.get(n);if(!entries)return;
   for(const f of entries){
     const precise=native&&fracture.bore&&n.kind==='slab'&&tileBore(f.boxes,chips,f.flag,fracture.bore);
     for(const r of chips){
       f.missing+=count(r);
       if(!precise)hole(f.boxes,r,f.flag,n,native);
     }
     active.add(f.slot);
   }
 };
 fracture.track=(n,b)=>{
   const entries=faces.get(n);if(!entries||!b||features[n.frame.feature]?.id==='YXB')return;
   for(const f of entries){
     f.body=b;f.runs=n.runs;
     active.add(f.slot);
   }
 };
 fracture.carry=(frame,nodes,first)=>{
   const members=new Map();
   const scan=b=>{if(b)for(const u of b.units)members.set(u.runs,b);};
   if(first.part)for(const p of first.part.group.parts)scan(p?.body);
   else scan(first);
   for(const n of nodes)fracture.track(n,members.get(n.runs));
 };
 let version=-1,tick=-1,state;
 q.campusState=()=>{
   if(tick===s.f)return state;
   tick=s.f;bits.fill(127);bits[0]=0xffffffff;
   for(let k=0;k<list.length;k++){
     const [node,slot,flag,cells]=list[k];
     if(node.loose||node.data.cells!==cells)bits[slot]&=~flag;
   }
   version++;
   state={bits,version,openings:0,moving:0,doors:q.entries.snapshot(),freed:fracture.support.snapshot()};
   if(!active.size&&!fracture.fittings.count)return state;
   visible.set(bits);visible[0]=127;
   const words=[],rebuilt={};
   for(const slot of active){
     const entries=levels.get(slot),poses=new Map(),cuts=[];
     let good=127,changing=false;
     for(const f of entries){
       const {n,flag,total,missing,boxes}=f;
       if(f.members){
          let cells=0;
          for(const piece of f.members){
             if(piece.loose){
               // One shared face can have many independent loose pieces.
               // Its fixed remainder keeps the cladding. A freed island
               // turns into native stock with its own moving transform.
               if(piece.data.cells>0)for(const r of piece.runs){
                  f.missing+=count(r);hole(f.boxes,r,flag,piece,true);
               }
               f.members.delete(piece);
             }else cells+=piece.data.cells;
          }
          if(n.kind==='furniture'&&cells===total&&!f.missing)bits[slot]|=flag;
          if(cells+f.missing!==total||cells<total*.039){good&=~flag;continue;}
          if(f.missing>0)cuts.push(...boxes);
          changing=true;
          continue;
       }
       const b=n.loose?carrier(s.moves,f,rebuilt):null;
       if(n.loose&&!b){
         f.body=f.runs=null;
         // An entry screen can share a directional bit with the row of
         // windows behind it. Retire just the screen's known cut region.
         if(missing===total&&boxes.length&&entries.some(e=>e!==f&&e.flag===flag&&!e.n.loose)){
           cuts.push(...boxes);changing=true;
         }else{f.boxes.length=0;good&=~flag;}
         continue;
       }
       // Unrecorded changes (e.g. a replacement or second fragmentation) fall
       // back immediately to the native broken surfaces, never pristine art.
       if(n.data.cells+missing!==total||n.data.cells<total*.039){good&=~flag;continue;}
       if(!missing&&!b)continue;
       if(missing)cuts.push(...boxes);
       if(b)poses.set(b,(poses.get(b)||0)|flag);
       changing=true;
     }
     if(!changing){active.delete(slot);continue;}
     if(cuts.length>MAX_HOLES)compact(cuts);
     if(poses.size>7||words.length/4+cuts.length*2+poses.size*4>MAX_RECORDS)continue;
     let holes=0,motion=0,at=words.length/4;
     for(const c of cuts)if(c[6]&good){
       const r=c.beam||c;
       words.push(r[0],r[1],r[2],c[6],r[3],r[4],r[5],c.beam?r[6]:0);holes++;
     }
     for(const [b,flags] of poses)if(flags&good){pose(words,b,flags&good);motion++;}
     visible[slot]=good|(holes<<8)|(motion<<13)|(at<<16);
     state.openings+=holes;state.moving+=motion;
   }
   fracture.fittings.write(words,visible,pose,state,MAX_RECORDS);
   if(words.length||state.freed.length||active.size)state.visible=visible;
   if(words.length)state.damage=new Float32Array(words);
   return state;
 };
}
