// Glass lives between two different supports. Follow the head track at
// the deck above and the sill at the lower deck, even when one of those
// decks is still part of the static world. A common rigid motion leaves
// the pane completely unloaded.
import {S,U,distance2,properties} from './runs.js';
import {transparent,hash,limit} from './matter.js';
import {windowEdge,squeeze} from './exhaust.js';
import {world,placed,spot} from './motion.js';
import {Refill} from './refill.js';
const foot=spot(),head=spot();

export function fittings(frames){
 const links=[];
 for(const f of frames){
  const decks=[];
  for(const n of f.nodes)if(n.kind==='slab'){
   if(!decks[n.seat])decks[n.seat]=[];
   decks[n.seat].push(n);
  }
  for(const n of f.nodes){
   if(n.kind!=='sash'&&n.kind!=='glass')continue;
   const level=decks[n.seat+1];if(!level)continue;
   let score=Infinity,head=null;
   for(const q of level){
    const x=n.data.x*U,z=n.data.z*U,b=q.bounds;
    const dx=Math.max(0,b[0]-x,x-b[3]),dz=Math.max(0,b[2]-z,z-b[5]);
    const d=dx*dx+dz*dz+(q.bay===n.bay?0:1);
    if(d<score){head=q;score=d;}
   }
   if(!head||score>(U*1.4)**2)continue;
   head.lintel=true;
   const bb=n.bounds;
   n.window={fixed:n,head,body:null,unit:null,frame:n.kind==='sash',wide:bb[3]-bb[0]>bb[5]-bb[2],top:bb[4],bottom:bb[1],
    edge:n.kind==='sash'?windowEdge(n,head):null};
   links.push(n.window);
  }
 }
 return links;
}

// Strength and seating clearance belong to the manufactured pane,
// so repeated hits on the same piece do not reroll its resistance.
export function exposed(a,p,r){
 const falloff=Math.sqrt(distance2(a,p[0]*U,p[1]*U,p[2]*U))*S;
 const w=Math.max(a[3]-a[0],a[5]-a[2])*S,h=(a[4]-a[1])*S;
 const span=limit(Math.sqrt(w*h),.41,2.25);
 const strength=.93+.27*hash(a[0],a[1],a[2]);
 return falloff<r*limit((1.22+.237*span)/strength,1.14,1.83);
}
export function racked(a,b,t){
 if(t===b)return false;
 const wide=a[3]-a[0]>a[5]-a[2];
 const h=(a[4]-a[1])*S,w=(wide?a[3]-a[0]:a[5]-a[2])*S;
 const slack=(.0068+.0058*h+.0028*w)*(.8+.61*hash(a[0],a[1],a[2]));
 const y=a[4]*S,cx=(a[0]+a[3])*(S*.5),cz=(a[2]+a[5])*(S*.5);
 for(let i=-1;i<=1;i+=2){
  const x=cx+(wide?.5*w*i:0),z=cz+(wide?0:.5*w*i);
  const u=placed(b,x,y,z,foot),v=placed(t,x,y,z,head);
  const dx=v[0]-u[0],dy=v[1]-u[1],dz=v[2]-u[2];
  // Only movement relative to the rotated window loads the gasket.
  // A closing head bears directly on the glass. A lifted head can
  // slide farther in its channel. The normal direction flexes.
  const r=b?.r;
  const X=r?r[0]*dx+r[1]*dy+r[2]*dz:dx;
  const Y=r?r[3]*dx+r[4]*dy+r[5]*dz:dy;
  const Z=r?r[6]*dx+r[7]*dy+r[8]*dz:dz;
  const along=wide?X:Z,normal=wide?Z:X;
  const axial=Y<0?-Y*1.36:Y*.42;
  if(axial*axial+.093*normal*normal+along*along*(.35+.58*w/(w+h))>slack*slack)return true;
 }
 return false;
}

export function damagedPane(a,b,where,shock){
 if(shock<.88)return false;
 const p=world(b,(a[0]+a[3])*(S*.5),(a[1]+a[4])*(S*.5),(a[2]+a[5])*(S*.5),foot);
 const dx=p[0]-where[0],dy=p[1]-where[1],dz=p[2]-where[2];
 const distance=Math.sqrt(dx*dx+dy*dy+dz*dz);
 const area=(a[4]-a[1])*Math.max(a[3]-a[0],a[5]-a[2])*S*S;
 return shock*(.68+.26*Math.sqrt(area))>(1+distance*.41)*(1.16+.97*hash(a[0],a[1],a[2]));
}

// A sash normally slips in its head track after the glass has gone.
// Test each upright against the top of its own opening. Long head
// sections have two fasteners. The lower rail stays on the sill.
// The same relative displacement works between any two moving decks.
function atHead(link,a,side){
 const b=link.body,t=link.head.carrier;
 const H=link.top,y=H*S;
 const u=.5*(a[0]+a[3]),v=.5*(a[2]+a[5]);
 const x=(side&&link.wide?a[side>0?3:0]:u)*S;
 const z=(side&&!link.wide?a[side>0?5:2]:v)*S;
 const low=placed(b,x,y,z,foot),high=placed(t,x,y,z,head);
 const dx=high[0]-low[0],dy=high[1]-low[1],dz=high[2]-low[2];
 const r=b?.r;
 const X=r?r[0]*dx+r[1]*dy+r[2]*dz:dx;
 const Y=r?r[3]*dx+r[4]*dy+r[5]*dz:dy;
 const Z=r?r[6]*dx+r[7]*dy+r[8]*dz:dz;
 const cross=link.wide?Z:X,along=link.wide?X:Z;
 // Stiles can lean and slide before the section folds. Opening the
 // gap unloads the telescoping end instead of breaking it in tension.
 const close=Math.max(0,-Y-.019);
 return close*close+.29*along*along+.146*cross*cross;
}
function buckled(link,a){
 if(a[4]<link.top-11||a[1]<link.bottom+4&&a[4]-a[1]<17)return false;
 const full=Math.max(a[3]-a[0],a[5]-a[2])>29;
 const h=(link.top-link.bottom)*S;
 const allowance=(.048+.043*h)*(.747+.591*hash(a[0],a[4],a[2]));
 if(full){
  // A rail can pivot about its intact fixing. It leaves the curtain
  // only if both ends are overloaded, or the crushed end folds flat.
  const l=atHead(link,a,-1),r=atHead(link,a,1);
  return Math.min(l,r)+.157*Math.max(l,r)>1.41*allowance*allowance;
 }
 return atHead(link,a,0)>allowance*allowance;
}
function shedFrame(s,link,rails){
 const b=link.body,m=properties(rails),at=b?world(b,m.x,m.y,m.z):[m.x,m.y,m.z];
 if(!b){s.fallen+=m.cells;s.detachedKg+=m.kg;}
 const impulse=Math.min(3.1,.67+Math.abs((b?.vy||0)-(link.head.carrier?.vy||0))*.264);
 s.chips.emit(rails,...at,impulse,s.f+link.fixed.id*997,b,Math.min(32,4*rails.length+3));
 s.emit(3,...at,Math.min(.89,.13+impulse*.265),m.mat);
}
export function ownFrame(p,b){
 const t=p.window?.head.carrier;
 return !!t&&(b===t||b.part&&t.part&&b.part.group===t.part.group&&b.part.root===t.part.root);
}

const whole=new Refill();
export function checkWindows(s){
 // A pane and a lintel on the same carrier have no relative
 // displacement. Rebuild the ordered list only when a deck or pane
 // changes carrier, including a split into the same body slot.
 const m=s.moves;
 const active=m.liveWindows||(m.liveWindows=s.windows.filter(link=>link.body!==(link.head.carrier||null)));
 let edits=null;
 for(let j=0;j<active.length;j++){
  const link=active[j],{fixed,head,body}=link;
  const t=head.carrier||null;
  if(body===t||!body&&fixed.loose||!t&&head.loose)continue;
  if(link.edge&&!link.room)squeeze(s,link,t);
  const panel=body?link.unit:fixed,{runs}=panel;
  let broken=false;
  for(let i=0;i<runs.length&&!broken;i++){
   const a=runs[i];
   broken=transparent(a[6])?racked(a,body,t):link.frame&&buckled(link,a);
  }
  if(!broken)continue;
  const lost=[],keep=[],rails=[];
  for(const a of runs){
   if(transparent(a[6])&&racked(a,body,t))lost.push(a);
   else if(link.frame&&!transparent(a[6])&&buckled(link,a))rails.push(a);
   else keep.push(a);
  }
  if(rails.length)shedFrame(s,link,rails);
  if(!body){
   if(rails.length)s.edit(fixed,lost.length?keep.concat(lost):keep);
   if(lost.length)s.shatter(fixed,[fixed.data.x,fixed.data.y,fixed.data.z],1.85,s.f+fixed.id*573,a=>lost.includes(a));
   continue;
  }
  if(!edits)edits=new Map();
  if(!edits.has(body))edits.set(body,new Map());
  edits.get(body).set(panel,keep);
  if(!lost.length)continue;
  const m=properties(lost),at=world(body,m.x,m.y,m.z);
  s.chips.emit(lost,...at,1.85,s.f+fixed.id*573,body,Math.min(57,14*lost.length));
  s.emit(14,...at,Math.min(.97,.31+lost.length*.092),m.mat);
  s.shatters++;
 }
 if(edits)for(const [b,map] of edits){
  const next=[];
  for(const n of b.units){
   const runs=map.get(n);
   if(!runs)next.push(n);
   else if(runs.length)next.push({...n,runs});
  }
  s.moves.remove(b);
  if(next.length)s.refit(b,next);
 }
}
