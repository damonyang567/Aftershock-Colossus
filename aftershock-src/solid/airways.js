// A closing room can breathe through a broken light at the other
// end of an open stair. Resolve that route below the resolution of
// the outdoor air grid. Packets carry displaced volume in m³ and
// kinetic energy per unit density. They never generate a second dose.
import {S} from './runs.js';
import {world,local} from './motion.js';
import {limit,transparent} from './matter.js';

// Find an actual clear passage in the complete plan of a floor bay.
// Project the structural layers, not just the finish. Hairline joints
// and isolated holes do not connect a whole storey to a flight of stairs.
export function passage(n){
 const b=n.bounds;
 const w=(b[3]-b[0])*S,d=(b[5]-b[2])*S;
 if(w<1.8||d<1.8)return null;
 const cells=20,open=new Uint32Array(cells);
 const ix=x=>limit(Math.ceil((x-b[0])*S*cells/w-.5),0,cells);
 const iz=z=>limit(Math.ceil((z-b[2])*S*cells/d-.5),0,cells);
 for(const r of n.peek()){
  if(r[4]<=b[4]-19)continue;
  const a=ix(r[0]),c=ix(r[3]),h=iz(r[5]),mask=(1<<c)-(1<<a);
  for(let j=iz(r[2]);j<h;j++)open[j]|=mask;
 }
 const lens=new Int32Array(cells);
 let size=0,cx=0,cz=0;
 for(let j=0;j<cells;j++){
  for(let i=0;i<cells;i++){
   lens[i]=(open[j]&(1<<i))?0:lens[i]+1;
   if(lens[i]<2)continue;
   let height=lens[i];
   for(let k=i;k>=0;k--){
    height=Math.min(height,lens[k]);
    if(!height)break;
    const width=i+1-k;
    if(width*w/cells<.77||height*d/cells<.77||height*width<=size)continue;
    size=height*width;cx=(k+i+1)*.5;cz=j+1-height*.5;
   }
  }
 }
 const area=size*w*d/(cells*cells);
 if(area<1.95)return null;
 return {deck:n,x:b[0]*S+cx*w/cells,y:b[4]*S,z:b[2]*S+cz*d/cells,area};
}

export function connectFloors(frames,windows){
 const nets=new Map(),byHead=new Map();
 // Only glass on the same head can fit a sash. Keep the original
 // pane order for corners and more than one match on the same slab.
 for(const g of windows)if(!g.frame){
  let panes=byHead.get(g.head);
  if(!panes)byHead.set(g.head,panes=[]);
  panes.push(g);
 }
 for(const q of windows){
  if(!q.edge)continue;
  const f=q.fixed.frame;
  if(!nets.has(f))nets.set(f,[]);
  const levels=nets.get(f),seat=q.fixed.seat;
  let floor=levels[seat];
  if(!floor)levels[seat]=floor={ports:[],up:null,down:null};
  floor.ports.push(q);q.floor=floor;
  // Sash and glass are separate cuttable objects. Match the direction
  // too, since corner bays support two perpendicular rows of windows.
  const i=q.wide?2:0;
  const panes=byHead.get(q.head)?.find(g=>g.fixed.frame===f&&g.head===q.head&&g.fixed.seat===seat&&g.wide===q.wide&&
   Math.abs(g.fixed.bounds[i]-q.fixed.bounds[i])<13);
  if(panes)q.panes=panes;
  else if(q.fixed.peek().some(r=>transparent(r[6])))q.integral=true;
 }
 let count=0;
 for(const [f,levels]of nets){
  for(const n of f.nodes){
   if(n.kind!=='slab')continue;
   const above=levels[n.seat],below=levels[n.seat-1];
   if(!above||!below)continue;
   const h=passage(n);
   if(!h||below.up&&below.up.area>=h.area)continue;
   if(!below.up)count++;
   h.above=above;h.below=below;n.lintel=true;
   above.down=below.up=h;
  }
 }
 return {count,queue:[],supplied:0,vented:0,escaped:0};
}

// Largest continuous gap at the current head height. The lower rail
// and any unbroken panes move with the lower slab. A vanished window
// in a detached slab cannot continue to act as a nozzle.
export function aperture(q){
 const a=q.edge,b=q.body;
 if(!b&&q.fixed.loose||!q.head.carrier&&q.head.loose)return null;
 let opening=a.height-a.prior;
 const t=q.head.carrier;
 if(t!==b&&(b||t)){
  const [x,y,z]=place(t,a);
  const v=b?local(b,x,y,z):[x,y,z];
  const dx=v[0]-a.x,dz=v[2]-a.z;
  opening=a.height+v[1]-a.y;
  // A missing wall or a bay that has peeled completely away from
  // its neighbour leaks freely. It can no longer confine a jet.
  if(opening>a.height+1.21||dx*dx+dz*dz>2.89)return null;
 }
 if(opening<.25)return null;
 const g=q.integral?q:q.panes,k=a.wide?0:2;
 const panes=!g?null:g.body?g.unit.runs:!g.fixed.loose?g.fixed.runs:null;
 const center=a.wide?a.x:a.z;
 const lo=center-a.span*.5+.065,hi=center+a.span*.5-.065;
 let u=lo,v=hi;
 if(panes?.length){
  const h=(a.y-a.height+.53*opening)/S;
  let current=lo,width=0;
  const sorted=panes.filter(r=>transparent(r[6])&&h>=r[1]&&h<r[4]).sort((p,t)=>p[k]-t[k]);
  for(const r of sorted){
   const end=Math.min(hi,r[k]*S);
   if(end-current>width){width=end-current;u=current;v=end;}
   current=Math.max(current,r[k+3]*S);
  }
  if(hi-current>width){width=hi-current;u=current;v=hi;}
  if(width<.69)return null;
 }
 if(v-u<.69)return null;
 return {span:v-u,offset:(u+v)*.5-center,height:opening};
}
function place(body,p){
 return body?world(body,p.x,p.y,p.z):[p.x,p.y,p.z];
}
function distance(a,b){return Math.sqrt((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2);}
export function egress(q,slot,speed,dose){
 const b=q.body,a=q.edge;
 const m=b?.r,k=a.wide?6:0,u=a.wide?0:6;
 const nx=a.sign*(m?m[k]:a.wide?0:1),ny=a.sign*(m?m[k+1]:0),nz=a.sign*(m?m[k+2]:a.wide?1:0);
 const ux=m?m[u]:a.wide?1:0,uy=m?m[u+1]:0,uz=m?m[u+2]:a.wide?0:1;
 // A small pulse through a big aperture is a stream, not a sheet
 // covering the entire window. Its area follows Q/v, capped by the
 // actual opening. Let it entrain air on the way to the first cell.
 const section=Math.min(slot.span*slot.height,dose*20/Math.max(.1,speed));
 const h=Math.min(slot.height,Math.max(.36,Math.sqrt(section*.61)));
 const span=Math.min(slot.span,Math.max(.47,section/h));
 const low=a.y-a.height;
 const px=a.x+(a.wide?slot.offset:0),pz=a.z+(a.wide?0:slot.offset);
 const pos=b?world(b,px,low+.548*slot.height,pz):[px,low+.548*slot.height,pz];
 const x=pos[0]+nx*.71,y=pos[1]+ny*.71,z=pos[2]+nz*.71;
 let dx=speed*nx,dy=speed*ny,dz=speed*nz;
 if(b){
  dx+=b.vx+b.wy*(z-b.z)-b.wz*(y-b.y);
  dy+=b.vy+b.wz*(x-b.x)-b.wx*(z-b.z);
  dz+=b.vz+b.wx*(y-b.y)-b.wy*(x-b.x);
 }
 return {x,y,z,dx,dy,dz,slot:[span,h,ux,uy,uz,speed]};
}

// In series, restrictions add inverse squared flow areas. Across open
// branches, split the charge by conductance. Start with the nearest
// shaft and include the resistance of each successive turn and landing.
export function transmit(s,q,event,speed){
 const state=s.airways;
 if(!q.floor||!state?.count||speed<1.55)return;
 const start=[event.x,event.y,event.z],routes=[];
 let total=0;
 for(const dir of ['up','down']){
  let level=q.floor,from=start,path=0,resistance=0;
  for(let j=0;j<4;j++){
   const h=level[dir];
   if(!h||h.deck.loose&&!h.deck.carrier)break;
   const origin=place(h.deck.carrier,h);
   const length=distance(from,origin);
   // Once adjacent stair flights pull apart they vent into the breach.
   if(j&&length>8.9)break;
   path+=length;
   resistance+=(1.37+length*.068)/(h.area*h.area);
   level=dir==='up'?h.above:h.below;
   const exits=[];let area=0;
   for(const other of level.ports){
    const slot=aperture(other);
    if(!slot)continue;
    const reach=distance(origin,place(other.body,other.edge));
    const pen=.68*slot.height*slot.span/(1.+reach*.094);
    area+=pen;
    exits.push({other,pen,reach});
   }
   if(exits.length){
    const g=1/Math.sqrt(resistance+1/(area*area));
    for(const choice of exits){
     const run=path+choice.reach;
     const weight=(choice.pen/area)*g/(1.+.021*run);
     routes.push({out:choice.other,run,weight});
     total+=weight;
    }
    resistance+=.63/(g*g);
   }
   from=origin;
  }
 }
 if(total<.0001)return;
 const local=event.slot[0]*event.slot[1]+q.edge.area*.194;
 const amount=event.p*total/(local+total);
 event.p-=amount;state.supplied+=amount;
 for(const {out,run,weight} of routes){
  const dose=amount*weight/total;
  // Combine discharges in 50 ms intervals. Never emit before the
  // pressure disturbance has travelled the length of the route.
  const arrival=3*Math.ceil((s.f+Math.max(1,Math.ceil(60*run/343)))/3);
  const v=speed/Math.sqrt(1.+.0183*run);
  let pulse=out.pulse;
  if(!pulse||pulse.at!==arrival){
   pulse={out,at:arrival,dose:0,energy:0};
   out.pulse=pulse;state.queue.push(pulse);
  }
  pulse.dose+=dose;pulse.energy+=dose*v*v;
 }
}

export function breathe(s){
 const a=s.airways;
 for(let i=a.queue.length-1;i>=0;i--){
  const p=a.queue[i];if(p.at>s.f)continue;
  a.queue[i]=a.queue[a.queue.length-1];a.queue.pop();
  const q=p.out;
  if(q.pulse===p)q.pulse=null;
  const slot=aperture(q);
  if(!slot){a.escaped+=p.dose;continue;}
  const jet=egress(q,slot,Math.sqrt(p.energy/p.dose),p.dose);
  const ev=s.emit(23,jet.x,jet.y,jet.z,p.dose,6,jet.dx,jet.dy,jet.dz);
  if(!ev){a.escaped+=p.dose;continue;}
  ev.slot=jet.slot;
  a.vented+=p.dose;
 }
}
