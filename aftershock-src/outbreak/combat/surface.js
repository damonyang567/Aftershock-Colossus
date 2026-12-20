// Worker only. No client-reported material, part handle or hole is trusted.
import {shipMaterial} from '../hull.js';
import {trace} from '../../solid/tools.js';
import {local} from '../../solid/motion.js';
import {U,S,count,subtract,merge} from '../../solid/runs.js';
import {transparent} from '../../solid/matter.js';
import {reconnect,separate} from '../../solid/joints.js';
import {reaction} from '../../solid/fuse.js';
import {ignite} from '../../solid/tools.js';
import {hullLimit,glassLimit,cutLimit,breachFlag} from './surfaceQueue.js';

const metal=m=>m===11||m===24||m>=29&&m<=33||m===36||m>=54&&m<=56;

// One unfinished notch per physical member. Replays rebuild it from
// accepted cuts. A repair, unrelated edit or new round invalidates it.
const notches=new WeakMap();
// Leave headroom for the standing capsule while it steps up onto
// settled fragments. The cut reaches at most .8 m into this member.
const doorHeight=192,wallDepth=64; // 2.4 m by .8 m on the 80-cell grid
function wallCut(s,n,a,p,dir,face,plate,ship){
 if(n.kind!=='wall'||n.pipe)return;
 const y=Math.round(p[1]*U),last=notches.get(n);
 // A follow-up can catch the lip of the pocket. Use the original wall
 // normal only when the new ray still enters that same patch from outside.
 if(last&&last.stamp===n.stamp&&dir[last.face]*last.sign>=.5&&
    y>=last.foot&&y<last.foot+doorHeight&&Math.abs(last.y-y)<=96&&
    Math.abs(last.edge-p[last.face]*U)<=20){
  const mid=Math.round(p[2-last.face]*U);
  if(Math.abs(last.mid-mid)<=36)return {open:true,face:last.face,sign:last.sign,edge:last.edge,
   mid:Math.round((last.mid+mid)*.5),foot:last.foot,depth:wallDepth};
 }
 if(face===1||Math.abs(dir[face])<.5)return;
 const side=2-face,b=n.bounds,thick=a[face+3]-a[face];
 if(b[4]-b[1]<148||b[side+3]-b[side]<56||thick>wallDepth||
    ship&&(!plate||plate[face+3]-plate[face]>28))return;
 const sign=dir[face]>0?1:-1,edge=sign>0?a[face]:a[face+3],mid=Math.round(p[side]*U);
 // A wall can start below the slab or span several decks. Omit the
 // struck member so the skirting cannot masquerade as the floor.
 const floor=s.field.ray(p[0]-(face===0?sign*.3:0),p[1],p[2]-(face===2?sign*.3:0),0,-1,0,2.12,false,n);
 const foot=floor?.ny===1?Math.max(b[1],floor.a[4]):b[1];
 if(y-foot<16||y-foot>168||b[4]-foot<148)return;
 // Leave real backing for the next checked ray, even on a 1-cell skin.
 const depth=thick===1?.5:Math.max(1,Math.min(10,Math.floor(thick*.5)));
 return {face,sign,edge,mid,y,foot,depth};
}

// Cut the outline before splitting its depth. This keeps the half-cell
// coordinates on a small plug, never on a whole wall that might exceed
// the 12.8 m span limit of the fine encoding.
function recess(r,box,keep,cut,face,sign){
 const front=sign>0?face:face+3,back=sign>0?face+3:face;
 const end=box[back],at=cut.length;
 if(sign*(r[back]-end)<=0||sign*(r[front]-end)>=0)return subtract(r,box,keep,cut);
 box[back]=r[back];
 subtract(r,box,keep,cut);
 box[back]=end;
 if(cut.length===at)return;
 const plug=cut[at].slice();
 plug[front]=cut[at][back]=end;
 keep.push(plug);
}

// Face chips kick back and the plug goes forward. Send both sprays
// across the opening so low chips clear the jambs before settling.
// Keep the solver's sampled mass, spin and material for every chip.
function eject(chips,first,{face,sign,mid,open},bounds){
 const normal=face===0?'vx':'vz',side=face===0?'vz':'vx';
 // Near a corner, throw towards the long side instead of bouncing off
 // the return wall. A thin partition only needs a short forward throw.
 const left=mid-bounds[2-face],right=bounds[5-face]-mid;
 const bias=Math.min(left,right)<56?Math.sign(right-left):0;
 const speed=sign*(open?3.2+Math.min(2.3,3.6*S*(bounds[face+3]-bounds[face])):-3.2);
 for(let i=first;i<chips.length;i++){
  const c=chips[i],offset=(face===0?c.z:c.x)-mid*S;
  c[normal]=speed+.4*c[normal];
  c.vy=Math.max(2.65,c.vy);
  c[side]=2.7*(bias||(offset<0?1:-1))-3*offset;
 }
}

// The contact and the visible decal share the same 12.5 mm grid.
// The deck renderer still bears weight within three cells of a face.
// Even a glancing shot needs to remove that finish to leave a mark.
function punch(w,h,p,dir,power,seed,owner,m,breach){
 const s=w.solver,n=h.owner,a=h.a,ship=w.state.ship;
 const normal=h.nx?0:h.ny?1:2;
 const glass=transparent(m),resistance=w.materials[m].resistance;
 const shipScale=ship?.75:1;
 const postBonus=!ship&&n.kind==='post'&&power>=2?4:0;
 const runs=n.runs,bounds=n.bounds,prior=ship&&w.state.intact?.get(n);
 const plate=prior?.length===1?prior[0]:null;
 const notch=breach&&!glass&&m!==17&&wallCut(s,n,a,p,dir,normal,plate,ship);
 const face=notch?.face??normal,sign=dir[face]>0?1:-1,side=2-face;
 const edge=notch?.edge??(sign>0?a[face]:a[face+3]);
 const open=notch?.open;
 const reach=open?30+2*power:glass?(ship?24:32):
  Math.round((metal(m)?[0,8,13,20,26,32][power]:[0,11,17,25,32,40][power])*shipScale)+postBonus;
 const depth=notch?notch.depth:glass?(ship?24:32):
  Math.max([0,8,13,19,25,32][power],Math.round([0,16,24,38,48,60][power]*Math.abs(dir[face])/Math.max(.55,resistance)));
 const pane=ship&&glass&&n.pinned&&n.tag==='Atrium glass';
 const cut=[],box=[];
 for(let i=0;i<3;i++){
  const c=Math.round(p[i]*U);
  box[i]=c-reach;box[i+3]=c+reach;
 }
 // A curved glass panel has many thin steps. Its local contact normal
 // can be the side of a step, so clear same-pane glass around the point.
 if(!pane){
  box[face]=edge+(sign>0?0:-depth);
  box[face+3]=edge+(sign>0?depth:0);
 }
 if(open){
  // Cut from the original face, including its projecting skirting.
  // Starting at the new recess would leave a knee-high front sheet.
  box[side]=notch.mid-reach;box[side+3]=notch.mid+reach;
  box[1]=notch.foot;box[4]=Math.min(bounds[4],notch.foot+doorHeight);
  box[sign>0?face:face+3]-=sign*8;
 }
 // Cut across every surviving run of this architectural member. Only
 // a single original plate or pane can take a multi-run ship edit.
 let keep=[],mounted=false;
 if(!ship||plate||pane){
  for(const r of runs){
   const rm=r[6];
   if(notch&&!open&&r[sign>0?face+3:face]===edge&&r[1]<box[4]&&r[4]>box[1]&&
      r[side]<box[side+3]&&r[side+3]>box[side])mounted=true;
   if(pane&&rm!==m||notch&&rm===1){keep.push(r);continue;}
   const start=keep.length;
   if(notch&&!open)recess(r,box,keep,cut,face,sign);
   else subtract(r,box,keep,cut);
   if(!ship&&(rm===7||rm===25||rm===26))
    for(let i=start;i<keep.length;i++)if(keep[i]!==r)keep[i][11]=r[11]||r;
  }
  // Pack coincident faces periodically without sorting every small edit.
  if(keep.length>=128&&(n.stamp&31)===31)keep=merge(keep);
 }else{
  const at=runs.indexOf(a);
  if(at<0)return false;
  const pieces=[];
  subtract(a,box,pieces,cut);
  if(m===7||m===25||m===26)for(const b of pieces)b[11]=a[11]||a;
  keep=runs.slice();keep.splice(at,1,...pieces);
 }
 if(!cut.length)return false;
 let lost=0;
 for(const r of cut)lost+=count(r);
 if(ship&&n.pinned){
  // All hull panels and fixtures are pinned independently. The join
  // search cannot free any of them. This is a strict removal.
  s.edit(n,keep,lost);
 }else{
  const pool=new Set();
  if(open){
   // Include both jambs and the head without scanning a blast sphere.
   const x=(box[0]+box[3])*.5*S,z=(box[2]+box[5])*.5*S;
   const quarter=(box[4]-box[1])*.25;
   s.field.gather(x,(box[1]+quarter)*S,z,.625,pool);
   s.field.gather(x,(box[4]-quarter)*S,z,.625,pool);
  }else s.field.gather(...p,Math.max(.22,reach*S),pool);
  if(n.pipe)s.water.damage(n,p);
  if(n.kind==='post'||n.kind==='mast'||n.kind==='tree')keep=s.upright(n,keep,p,seed);
  else{
   // A contained pocket with nothing mounted on its face cannot split
   // the wall. Other partitions can share the same architectural owner.
   const pocket=notch&&!open&&!mounted&&cut.length===1&&depth<a[face+3]-a[face]&&
    box[1]>a[1]&&box[4]<a[4]&&
    box[side]>a[side]&&box[side+3]<a[side+3];
   if(!pocket)keep=separate(s,n,keep,pool,p,seed);
  }
  s.edit(n,keep);
  reconnect(s,pool);
 }
 if(notch){
  if(open||n.loose)notches.delete(n);
  else {notch.stamp=n.stamp;notches.set(n,notch);}
 }
 s.total+=lost;
 // Retain all removed mass in fewer ballistic chips for automatic fire.
 const budget=notch?(open?6:3):ship?(glass?6:2+power):6+power*3;
 const first=notch?s.chips.all.length:0;
 s.chips.emit(cut,...p,3.2+power*1.1,seed,null,budget);
 if(notch)eject(s.chips.all,first,notch,bounds);
 if(m===17)s.bombs.push({...reaction(cut[0],s.f,seed),owner});
 // A second radial fracture would remove the backing on the first hit,
 // clip the floor and turn a simple opening into thousands of spans.
 if(!ship&&!notch&&power>=4){
  s.blast(p[0]+dir[0]*.12,p[1]+dir[1]*.12,p[2]+dir[2]*.12,.52+(power-4)*.28,0,seed,null,dir);
  if(power>=5)ignite(s,p[0],p[1],p[2],1.4,seed);
 }
 const [x,y,z]=p;
 if(ship){
  const original=plate||a;
  const left=sign>0?original[face+3]-edge:edge-original[face];
  // Keep the far hemisphere inside the recess until the true exit.
  const through=depth>=left,r=through?reach:Math.min(reach,depth);
  const bore=[x,y,z,0,0,0];
  if(!pane&&!open)bore[3+face]=sign*(through?left:depth-r)*S;
  const hit={x,y,z,r:r*S,bore};
  if(open){
   // Reuse this shot's single aperture as a vertical bore through the
   // middle of the plate. Both visible faces share the same clearance.
   bore[face]=(plate[face]+plate[face+3])*.5*S;
   bore[side]=notch.mid*S;
   bore[1]=(box[1]+reach)*S;bore[4]=(box[4]-box[1]-2*reach)*S;
   hit.r=Math.hypot(reach,(plate[face+3]-plate[face])*.5)*S;
  }
  if(n===s.site.piano)hit.piano=ship.flood*13;
  else for(let i=0;i<3;i++)if(n.id===s.site.rideIds?.[i])hit.berths=(w.state.skiY[i]+12)<<(5*i);
  ship.hits.push(hit);
 }
 s.scars.push({x,y,z,r:(metal(m)?1.24:-2.6)*reach*S});
 if(s.scars.length>32)s.scars.shift();
 return true;
}

// The debris can advance between the displayed pose and the worker tick.
// Accept only a nearer face, with both points in one solid span of that
// moving body. Never lengthen the ray or transfer a hit across a gap.
function movingContact(h,a,p,dir,range){
 const b=h.body,delta=range-h.d;
 if(!b||b.sleep||!(delta>0&&delta<=.125))return false;
 const speed=Math.hypot(b.vx,b.vy,b.vz)+b.radius*Math.hypot(b.wx,b.wy,b.wz);
 if(!(delta<=.004+.05*speed))return false;
 const {x,y,z,ox,oy,oz}=a;
 if(Math.hypot(ox+dir[0]*range-x,oy+dir[1]*range-y,oz+dir[2]*range-z)>.004)return false;
 const front=local(b,...p),end=local(b,x,y,z);
 span:for(let i=0;i<b.count;i++){
  const r=b.shape.span(i);
  if(r[6]!==h.m)continue;
  for(let j=0;j<3;j++){
   const lo=r[j]*S-.00001,hi=r[j+3]*S+.00001;
   if(front[j]<lo||front[j]>hi||end[j]<lo||end[j]>hi)continue span;
  }
  return true;
 }
 return false;
}

export function impactStrike(w,a){
 const {x,y,z,ox,oy,oz,dx,dy,dz,mat,seed,owner}=a;
 if(a.tool!==70||!Number.isInteger(mat))return false;
 const breach=mat>=breachFlag,power=breach?mat-breachFlag:mat;
 if(power<(breach?3:1)||power>5||seed!==(seed>>>0)||
    ![x,y,z,ox,oy,oz,dx,dy,dz].every(v=>Number.isFinite(v)&&Math.abs(v)<410))return false;
 const length=Math.hypot(dx,dy,dz),range=Math.hypot(x-ox,y-oy,z-oz);
 if(!(length>.99&&length<1.01&&range>0&&range<=256))return false;
 const s=w.solver,dir=[dx/length,dy/length,dz/length];
 const h=trace(s,ox,oy,oz,...dir,range+.004);
 if(!h||h.d<=0)return false;
 const p=[ox+dir[0]*h.d,oy+dir[1]*h.d,oz+dir[2]*h.d];
 // A stale shot at a vanished pane cannot jump to the next object.
 if(Math.hypot(p[0]-x,p[1]-y,p[2]-z)>.004&&!movingContact(h,a,p,dir,range))return false;
 const ship=w.state.ship,m=ship&&h.owner?shipMaterial(h.m,...p):h.m,glass=transparent(m);
 // The worker tests a loose part in local space. The spark emitter
 // expects the world normal, just like the reticle on that moving part.
 if(metal(m)){
  const r=h.body?.r,{nx,ny,nz}=h;
  if(r)s.emit(47,...p,.5,2,nx*r[0]+ny*r[3]+nz*r[6],
   nx*r[1]+ny*r[4]+nz*r[7],nx*r[2]+ny*r[5]+nz*r[8]);
  else s.emit(47,...p,.5,2,nx,ny,nz);
 }
 else s.emit(glass?14:3,...p,.38+.12*power,m);
 if(h.bed){s.chips.wake(...p,.18,.7+power);return false;}
 if(h.body){
  w.push({body:h.body,at:p},dir.map(v=>v*(2+3*power)));
  return false;
 }
 if(!h.owner||!h.a||m===1)return false;
 if(glass&&!ship){
  s.shatter(h.owner,p,4+power*1.5,seed,b=>b===h.a);
  return true;
 }
 if(glass&&ship){
  const g=s.site.gates;
  if(h.owner===g.pool||h.owner===g.rail||h.owner===g.lounge){
   // The Capsize blast observer releases the gate and starts its water
   // simulation at the true contact point, even off the centre of a pane.
   s.blast(...p,.12,0,seed,null,dir,h);
   return h.owner.loose;
  }
 }
 const edits=w.state.outbreakCuts||0;
 if(edits>=cutLimit||ship&&ship.hits.length>=(glass?glassLimit:hullLimit))return false;
 const changed=h.flume?pierceSlide(w,p,power,seed,glass):punch(w,h,p,dir,power,seed,owner,m,breach);
 if(changed)w.state.outbreakCuts=edits+1;
 return changed;
}

// Across a moulding seam more than one section can back the same point.
// Perforate only that thin shell and keep the normal small chip budget.
function pierceSlide(w,p,power,seed,glass){
 const s=w.solver,r=glass?.25:[0,.1,.15,.2125,.26,.31][power],stock=new Set();
 s.field.gather(...p,r+.016,stock);
 let cells=0;
 for(const n of stock)if(!n.loose&&n.peel)cells+=n.peel(s,n,p,r,seed+n.id,glass?6:2+power);
 if(!cells)return false;
 s.total+=cells;
 const [x,y,z]=p;
 w.state.ship.hits.push({x,y,z,r,bore:[x,y,z,0,0,0]});
 return true;
}
