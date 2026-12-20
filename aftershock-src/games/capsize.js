import {placeFold,checkFolds} from './folds.js';
import {credit} from './rounds.js';
import {services,trips} from './risers.js';
import {wire,parcelStep} from './satchels.js';
import {radioShot,stepShots,shotStatus} from './longshot.js';
import {fall} from './skyhook.js';
import {magnet,held,moveLoad,tows} from './magnet.js';
import {cableStart,cableAction,cableStep,cableStatus,cableBusy} from './cables.js';
import {cell,S,V} from '../solid/runs.js';
import {odyssey} from '../solid/odyssey.js';
import {immerse} from './immersion.js';
import {marinaOpen} from '../od/stops.js';
import {fitSlides} from '../od/slideStock.js';
import {wake} from '../solid/motion.js';
import {radiantFires} from '../solid/tools.js';
import {Chips} from '../solid/chips.js';

function shipState(){
 return {sink:0,roll:0,pitch:0,breach:-1,breachZ:-10.5,breachY:44.65,breachSpeed:7,
  railAt:-1,tenderAt:-1,hits:[],flood:0,vault:false,split:0,lounge:-1,loungeDepth:0,pumps:false,sinking:false,leaks:0,age:0,ringGone:false,rail:false};
}
// Four sections along the hull each have paired port and
// starboard tanks. Keep the flooded mass and its moments separate from
// the renderer's bounded list of holes.
function clearShip(w){
 const a=w.state;
 a.ship=shipState();a.ship.slideIds=w.solver.site.slideIds;a.pianoX=0;a.skiY=[0,0,0];
 a.tanks=new Float64Array(8);a.inlets=new Float64Array(8);
 a.rates=new Float64Array(8);a.openings=[];
 a.heel=0;a.trim=0;
}
// The pressure head follows the live waterline at the hole. A dry cut
// can take water later as the ship heels, and emerge again under pumps.
function updateInlets(a){
 const q=a.ship,r=a.inlets;
 r.fill(0);
 let total=0;
 if(q.lounge>=0)total=r[3]=.45;
 for(const hole of a.openings){
  const head=q.sink-q.roll*hole.x+q.pitch*hole.z-hole.sill;
  if(head<=0)continue;
  const flow=hole.area*Math.min(1.7,Math.sqrt(head/3));
  r[hole.tank]+=flow;total+=flow;
 }
 if(total>3)for(let i=0;i<8;i++)r[i]*=3/total;
 q.leaks=Math.min(3,total);
}
// The keel, side strakes and transom have distinct stock elevations in
// od/hull. Test the original steel thickness, even after several edits.
// The centre of the missing volume also works for cuts started inboard.
function shellAxis(row){
 const stern=row[2]>cell(153)&&row[0]===-row[3]&&row[1]<cell(5);
 const bottom=row[1]===cell(-12.5);
 const side=row[1]===cell(-8.55)||row[4]===cell(15);
 const glass=row[0]===cell(28.7)&&row[1]===cell(-3.5)&&row[4]===cell(-.3);
 return stern?2:bottom?1:side||glass?0:-1;
}
function hullCut(w,plate,line){
 const a=w.state,{n,row,axis,old}=plate;
 const gauge=(row[axis+3]-row[axis])*S;
 const now=n.data,lost=old.cells-now.cells,area=lost*V/gauge;
 // A 42 cm bore can straddle four bottom plates. Retain each quarter,
 // while ignoring pinholes from the fine cutting beam.
 if(area<.04)return;
 const x=(old.x*old.cells-now.x*now.cells)/lost;
 const y=(old.y*old.cells-now.y*now.cells)/lost;
 const z=(old.z*old.cells-now.z*now.cells)/lost;
 // A dent still has a back face. A drill must clear the far face on
 // its actual bearing, not necessarily along the plate normal.
 const d=line?.dir;
 const oblique=d&&Math.abs(d[axis])>.01;
 const dx=oblique?d[0]/d[axis]:+(axis===0);
 const dy=oblique?d[1]/d[axis]:+(axis===1);
 const dz=oblique?d[2]/d[axis]:+(axis===2);
 const back=(axis===0?x:axis===1?y:z)-row[axis]*S-.0001;
 if(w.solver.field.ray(x-back*dx,y-back*dy,z-back*dz,dx,dy,dz,gauge-.0002,false))return;
 const tank=2*Math.max(0,Math.min(3,Math.floor((cell(z)+cell(180))/cell(90))))+(cell(x)>=0?1:0);
 const sill=axis===1?row[1]*S:Math.max(row[1]*S,y-.6*Math.sqrt(area/Math.PI));
 // Coalesce cuts by compartment and four-metre course. Long sessions
 // cost at most eight courses per tank, independent of the hit log.
 const band=Math.floor(sill/4);
 let hole=a.openings.find(h=>h.tank===tank&&h.band===band);
 if(!hole){hole={tank,band,x,z,sill,area:0};a.openings.push(hole);}
 if(sill<hole.sill){hole.sill=sill;hole.x=x;hole.z=z;}
 hole.area=Math.min(3,hole.area+.021*area);
}
function transfer(t,r,i,j){
 const diff=t[i]-t[j],flow=diff*(.047+.47*Math.max(0,Math.max(t[i],t[j])-.26));
 r[i]-=flow;r[j]+=flow;
}
function flood(w,dt){
 const a=w.state,q=a.ship,t=a.tanks,r=a.rates;
 if(q.flood===1&&!q.pumps||!q.flood&&!q.sinking&&(!q.leaks||q.pumps))return;
 if(a.openings.length)updateInlets(a);
 // Breaches flood the struck side first. Adjacent rooms take water
 // through the lower ducts, faster once it overtops their coamings.
 for(let i=0;i<8;i++){
  const intake=q.sinking ? .019*(1.15-.1*(i>>1))*(i%2?1.26:.74) : 0;
  r[i]=intake+a.inlets[i]*.096*(q.pumps ? .08 : 1);
 }
 for(let i=0;i<8;i++){
  if(i%2===0)transfer(t,r,i,i+1);
  if(i>=2)transfer(t,r,i-2,i);
 }
 let mass=0,side=0,fore=0,slack=0;
 for(let i=0;i<8;i++){
  const level=Math.max(0,Math.min(1,t[i]+dt*(r[i]-(q.pumps ? .052 : 0))));
  t[i]=level;mass+=level;side+=(i%2?1:-1)*level;fore+=((i>>1)-1.5)*level;
  slack+=level*(1-level);
 }
 // A closed compartment approaches equilibrium asymptotically. Settle the
 // final fraction so a completely submerged ship can let the world sleep.
 if(mass>7.99992&&!q.pumps){t.fill(1);mass=8;side=fore=0;}
 const f=q.flood=mass/8;
 if(!f){
  q.roll=q.pitch=q.sink=q.split=a.heel=a.trim=0;
  if(a.openings.length)updateInlets(a);
  return;
 }
 // The sign of heel follows the side that first lost buoyancy. Remember
 // that direction as the remaining compartments fill and equalise.
 // Keep the direction through pumping too. Opposite leaks can otherwise
 // switch both moments in a single tick as a returning hull rights itself.
 if(!a.heel&&(f>=.01||Math.abs(side)>.00001))a.heel=side<0?1:-1;
 if(!a.trim&&(f>=.01||Math.abs(fore)>.00001))a.trim=fore>0?1:-1;
 q.sink=6*f+61*f*f;
 // Partly filled tanks lose righting moment to the free surface.
 // As the keel parts, transfer the last part of the list and bow drop
 // through the break. Keep the same final trim and total displacement.
 q.split=Math.max(0,Math.min(1,(f-.66)/.24));
 const broken=q.split*q.split*(3-2*q.split);
 q.roll=-.21*side*(1+.2*slack)+(a.heel||-1)*(.98*f*f*f+.23*broken);
 q.pitch=.048*fore+(a.trim||-1)*(.225*f*f+.04*broken);
}
// The pane is seven metres wide. A drill's origin is the camera, so use
// the intersection of its cut with the pane, not the end of its barrel.
function rupture(q,contact){
 if(contact){
  const {x,y,z,r,line}=contact;
  let dy=0,dz=0;
  if(line&&Math.abs(line.dir[0])>1e-6){
   const d=Math.max(0,Math.min(line.depth,(13-x)/line.dir[0]));
   dy=d*line.dir[1];dz=d*line.dir[2];
  }
  q.breachY=Math.max(44.05,Math.min(45.26,y+dy));
  q.breachZ=Math.max(-14,Math.min(-7,z+dz));
  // Dry-bed dam-break front at 1.25 m of head, with a bounded extra
  // impulse from the blast. Cutting the glass imparts no blast energy.
  q.breachSpeed=Math.min(11.8,2*Math.sqrt(9.81*1.25)+(line?0:1.24*r));
 }
 q.breach=0;
 q.railAt=.12+Math.hypot(14.55,q.breachZ+10.5)/q.breachSpeed;
 q.tenderAt=q.railAt+Math.sqrt(2*(44-15.13)/9.81);
}
// Match the swimmer's mean free surface in ship coordinates. The sea
// outside the shell must never float debris in a sealed engine room.
function waterLevel(q,x,y,z,pool){
 const sea=q.sink-q.roll*x+q.pitch*z;
 const bow=Math.max(0,-z-118),stern=Math.max(0,z-163);
 const beam=29-.24*bow-.004*bow*bow-.024*stern*stern;
 const open=Math.abs(x)>=beam||z< -175||z>178||marinaOpen(x,z,sea);
 let h=open?sea:q.flood>0?Math.max(-12,sea-12*(1-q.flood)):-Infinity;
 // These are centres of mass, not a swimmer's feet. Keep each local
 // volume above its floor so an offcut below cannot push on the ceiling.
 if(q.lounge>=0&&y>=-4&&x>4&&x<29&&z> -85&&z< -50)h=Math.max(h,Math.min(sea,-4+q.loungeDepth));
 if(y>=42.8&&Math.abs(x-2)<11&&Math.abs(z-3.5)<22.5){
  const dx=Math.max(0,Math.abs(x-2)-7.1),dz=Math.max(0,Math.abs(z-3.5)-18.6);
  if(dx*dx+dz*dz<3.9*3.9)h=Math.max(h,pool);
 }
 return h;
}
function wash(w,q,dt,changing){
 const {moves,fires}=w.solver;
 const sheet=q.breach>=.12&&q.breach<7.5;
 const moving=moves.bodies.size&&(moves.awake||changing||sheet);
 if(!moving&&!fires.size)return;
 const front=(q.breach-.12)*q.breachSpeed;
 const pool=q.breach<=.12?45.25:q.breach>=20?44.04:44.04+1.21*Math.exp(-.63*(q.breach-.12));
 for(const f of fires.values()){
  if(waterLevel(q,f.x,f.y,f.z,pool)>f.y){fires.delete(f.id);continue;}
  if(!sheet)continue;
  const x=f.x-13;
  if(x<-.5||x>15.1||f.y<43.3||f.y>44.9||Math.abs(f.z+10.5)>3.5+.12*x)continue;
  const behind=front-Math.hypot(x,f.z-q.breachZ);
  if(behind>=0&&behind<=26&&w.solver.nodes[f.id]?.tag==='Sun deck')fires.delete(f.id);
 }
 if(!moving)return;
 for(const b of moves.bodies.values()){
  const light=b.kg<1000*V*b.cells;
  if(!sheet&&!light)continue;
  const surge=sheet&&b.x>=13&&b.x<=28.1&&b.y>=43.91&&b.y-b.radius<=45.4&&b.kg<=1800;
  if(!surge&&(!light||b.sleep&&!changing))continue;
  if(b.hinge||b.bolts||b.fieldOwner!=null||b.part||b.sockets||b.onRail)continue;
  // Dense shards stay on the ordinary ballistic path. Keep them out
  // of the surface solve so a shell hit cannot suspend a cloud of steel.
  if(light&&(!b.sleep||changing)){
   const surface=waterLevel(q,b.x,b.y,b.z,pool);
   // Sleeping timber follows the water in both directions. A resting
   // piece on a dry deck is lifted only as the front passes through it.
   if(b.floatLevel!=null){
    if(b.sleep&&Math.abs(surface-b.floatLevel)<.035&&!surge)continue;
    if(b.sleep){wake(b);moves.awake++;b.support=null;}
    b.floatLevel=null;
   }else if(b.sleep&&surface>b.y&&surface<b.y+.1){wake(b);moves.awake++;}
   if(!b.sleep&&surface>b.y-b.radius){
    immerse(b,surface,34,2);
    if(b.sleep){b.floatLevel=surface;moves.awake--;}
   }
  }
  if(!surge)continue;
  const x=b.x-13,z=b.z-q.breachZ;
  const along=front-Math.hypot(x,z);
  if(along<0||along>26||Math.abs(b.z+10.5)>3.5+.12*x)continue;
  const pulse=1-along/26;
  // Project the rotated shape onto the vertical, so the same plank
  // feels less drag as its long edge tips up out of the water.
  const r=b.r;
  const half=Math.max(.04,Math.abs(r[1])*b.hx+Math.abs(r[4])*b.hy+Math.abs(r[7])*b.hz);
  const bottom=b.y+r[1]*b.ox+r[4]*b.oy+r[7]*b.oz-half;
  const wet=Math.min(1,(44+.88*pulse-bottom)/(2*half));
  if(wet<=0)continue;
  if(b.sleep){if(pulse<.27)continue;wake(b);moves.awake++;}
  const drag=Math.min(.22,dt*7.5*wet*Math.min(1,Math.sqrt(180/b.kg)));
  b.vx+=(q.breachSpeed*.84*pulse-b.vx)*drag;
  b.vz+=(z*.27*pulse-b.vz)*drag;
  b.vy+=(1.45*pulse-b.vy)*drag;
  b.wz-=drag*.39*pulse;
 }
}
function release(w,key,contact){
 const s=w.solver,n=s.site.gates[key],q=w.state.ship;
 if(key==='pool'){
  if(q.breach>=0)return;
  rupture(q,contact);
 }else if(key==='lounge'){
  if(q.lounge>=0)return;
  q.lounge=0;updateInlets(w.state);
 }else if(key==='rail'){
  if(q.rail)return;
  // A direct hit destroys the bracket and life ring before the surge
  // arrives. A later pool break must not summon the ring back into view.
  q.ringGone=q.breach<0||q.breach<q.railAt;
  q.rail=true;
 }else{
  if(q.vault)return;
  q.vault=true;
  w.effect(4,[-6.5,18.8,0],2.4,11);
 }
 if(n.loose)return;
 if(key==='vault'){
  const cells=n.data.cells;
  s.edit(n,[]);s.collected+=cells;
 }else{
  const point=key==='pool'?[13,q.breachY,q.breachZ]:[n.data.x,n.data.y,n.data.z];
  s.shatter(n,point,8,932+n.id+w.tick);
 }
}
// The ship can be restored in the middle of a room, between two commands
// on the same tick. Keep the solver, clock and scores so the relay and its
// next incremental snapshot still refer to the same world.
function restoreShip(w){
 const s=w.solver,a=w.state;
 s.rounds=[];s.bombs=[];s.charges=[];s.fields=[];s.scars=[];s.folds=[];
 s.planned=s.screened=s.earlyCut=s.wave=null;s.startWave=false;
 // Burned material is now part of the discarded stock, just like
 // detached debris. Preserve the mass balance and the round's score.
 s.collected+=s.burnt;s.burnt=0;
 s.fires.clear();s.press.length=0;s.marked.clear();s.footings.clear();
 s.effects=[];s.effectStart=s.jetCount=0;
 s.dust.sources.clear();s.dust.n=0;
 a.packs=[];a.loosePack=false;a.longshots=null;
 a.hands.clear();a.followers=[];a.shells=[];a.last=null;
 cableStart(w);
 // Retire the detached copies and publish their deletion to the display.
 // Discarded material is balanced separately from the new repair stock.
 for(const b of s.moves.bodies.values()){
  s.collected+=b.cells;
  s.moves.remove(b);
 }
 s.moves.awake=0;
 // Remove player-built patches, including any burning or fused material.
 for(let i=a.intact.size;i<s.nodes.length;i++){
  const n=s.nodes[i];
  if(n.loose)continue;
  s.collected+=n.data.cells;s.edit(n,[]);
 }
 for(const [n,runs] of a.intact){
  if(!n.loose&&!n.stamp&&!n.shipScorch)continue;
  n.shipScorch=false;
  const cells=n.loose?0:n.data.cells;
  if(n.loose)s.fixed+=n.data.cells;
  n.loose=false;s.edit(n,runs.map(row=>row.slice()));
  s.built+=n.data.cells-cells;n.stamp=0;
 }
 // A new debris bed also invalidates cached collision shelves. Bump the
 // version to send an empty image even if there is no subsequent motion.
 const old=s.chips;
 if(old.cells||old.all.length||old.dirty||old.flows.n){
  s.collected+=old.cells;
  s.chips=new Chips(s.field,s.moves);
  s.chips.dust=s.dust;s.chips.version=old.version+1;
  if(old.journal)s.chips.keepJournal();
 }
 clearShip(w);
}
function command(w,e){
 const q=w.state.ship;
 switch(Math.round(e.x)){
  case 1:q.sinking=true;q.pumps=false;break;
  case 2:release(w,'pool');break;
  case 3:release(w,'vault');break;
  case 4:release(w,'lounge');break;
  case 5:q.pumps=true;q.sinking=false;break;
  case 6:restoreShip(w);break;
 }
}
function observe(w,contact){
 const s=w.solver,g=s.site.gates;
 if(g.pool.loose||g.pool.stamp)release(w,'pool',contact);
 if(g.lounge.loose||g.lounge.stamp)release(w,'lounge');
 if(g.vault.loose||g.vault.data.cells<w.state.vaultCells*.95)release(w,'vault');
 if(g.rail.loose||g.rail.stamp)release(w,'rail');
}
// Translate surviving stock in lattice units. A previous snapshot or
// forecast may still hold the earlier rows, so never move them in place.
function translate(s,n,axis,delta){
 if(!n||!delta||n.loose)return;
 const runs=n.runs.map(row=>{
  const r=row.slice();r[axis]+=delta;r[axis+3]+=delta;return r;
 });
 // Rigid translation preserves volume, mass and central inertia, even
 // on a previously perforated fixture. Shift the current bounds and
 // centre with its stock, then let edit rebuild the contact grid.
 const bounds=n.bounds.slice();
 bounds[axis]+=delta;bounds[axis+3]+=delta;
 const data={...n.data,bounds};
 if(axis===0)data.x+=delta*S;
 else data.y+=delta*S;
 s.edit(n,runs,0,null,{runs,data});
}
function moveFixtures(w){
 const a=w.state,q=a.ship,s=w.solver;
 const x=cell(13*q.flood);
 if(!a.skiY)a.skiY=[0,0,0];
 translate(s,s.site.piano,0,x-a.pianoX);a.pianoX=x;
 // The mooring stops match odHull. Only the cosmetic wave cycle is
 // display-local. The ship's mean water plane belongs to the room.
 for(let i=0;i<3;i++){
  const level=q.sink-q.roll*23+q.pitch*(104+8*i);
  const y=cell(Math.max(-.14,Math.min(.14,level)));
  translate(s,s.nodes[s.site.rideIds?.[i]],1,y-a.skiY[i]);a.skiY[i]=y;
 }
}
function advance(w){
 observe(w);
 const q=w.state.ship,dt=1/60;
 const prior=q.flood,depth=q.loungeDepth;
 if(q.breach>=0){
  const before=q.breach;
  q.breach+=dt;
  if(before<q.railAt&&q.breach>=q.railAt){
   release(w,'rail');
   w.effect(5,[27.55,44.6,q.breachZ],1.4,10);
  }
  if(before<q.tenderAt&&q.breach>=q.tenderAt){
   w.effect(5,[29.2,15.13,q.breachZ],2,10);
   w.effect(3,[29.2,16.85,-10],1.6,11);
  }
 }
 if(q.lounge>=0){
  q.lounge+=dt;
  // The local spill fills faster than the bilges. Running the pumps
  // clears its trapped water too, even when the global tanks are empty.
  q.loungeDepth=Math.max(0,Math.min(9,q.loungeDepth+dt*(q.pumps?-.92:.44)));
 }
 if(q.sinking)q.age+=dt;
 flood(w,dt);
 wash(w,q,dt,prior!==q.flood||depth!==q.loungeDepth||q.breach>=0&&q.breach<20);
 if(prior!==q.flood)moveFixtures(w);
}

function start(w){
 cableStart(w);services(w);
 const a=w.state;
 a.cars=w.solver.nodes.filter(n=>n.drive&&!n.stream);
 a.hands=new Map();a.shells=[];a.followers=[];
 a.hits=0;a.last=null;a.packs=[];a.loosePack=false;
 const s=w.solver;
 clearShip(w);a.intact=new Map();a.vaultCells=s.site.gates.vault.data.cells;
 fitSlides(s.field,s.site.slideIds,()=>a.ship.hits);
 // Save the original fixed geometry once. A disaster reset must also
 // mend the deck underneath a disappearing blast hole.
 const shell=[];
 for(const n of s.nodes){
  const rows=n.peek().map(r=>r.slice());
  a.intact.set(n,rows);
  if(n.tag||!n.pinned||rows.length!==1||rows[0][6]!==11)continue;
  const axis=shellAxis(rows[0]);
  if(axis>=0)shell.push({n,row:rows[0],axis,old:null});
 }
 // Projectiles, timers and guided charges all resolve through this contact.
 const blast=s.blast.bind(s);
 const skis=s.site.rideIds||[];
 const moored=skis.slice(0,3).map(id=>s.nodes[id]),stock=[];
 s.blast=(x,y,z,r,...args)=>{
  // A hole confined to a floating craft cannot admit water to the hull.
  const slot=w.game.blastSlot?.(a.ship.hits,x,y,z,r,args[2]);
  if(slot<0){
   // These three panes already have independent, replicated whole-gate
   // visibility. A checked direct shot can shatter just the struck pane
   // without cutting its surroundings or displacing a stored aperture.
   const pane=args[4]?.owner,g=s.site.gates;
   if(pane&&!pane.loose){
    const key=pane===g.pool?'pool':pane===g.lounge?'lounge':pane===g.rail?'rail':null;
    if(key){release(w,key,{x,y,z,r});return;}
   }
   // A full Zombies hull still gets the burst and actor damage, without
   // creating an invisible breach or painting over an earlier opening.
   s.emit(1,x,y,z,r,11);return;
  }
  const before=s.total,piano=s.site.piano?.stamp;
  for(let i=0;i<moored.length;i++)stock[i]=moored[i].data.cells;
  // Only actual loss from original shell plates admits water. Remember
  // their immutable mass records across this cut, never the debris, a
  // moored craft or a patch that a player put in front of the hull.
  const cutting=r>.25&&(y<15+r||!!args[2]);
  if(cutting)for(const p of shell)p.old=p.n.data;
  const result=blast(x,y,z,r,...args);
  if(s.total>before&&Number.isFinite(x+y+z+r)){
   const q=a.ship;
   // Wait until all overlapping frames and backing plates have been cut.
   if(cutting){
    for(const p of shell)if(p.old.cells>p.n.data.cells)hullCut(w,p,args[2]);
    if(a.openings.length)updateInlets(a);
   }
   // Keep the solver's swept cut in one history slot, even across decks.
   const line=args[2],hit={x,y,z,r};
   if(line){
    const {origin:o,dir:d,depth:t}=line;
    hit.bore=[o[0],o[1],o[2],d[0]*t,d[1]*t,d[2]*t];
   }
   if(piano!==s.site.piano?.stamp)hit.piano=q.flood*13;
   // Five bits per slip. Zero means untouched, 1..23 encode the
   // signed lift in lattice units. A bore can cross two moorings.
   let berths=0;
   for(let i=0;i<moored.length;i++){
    const loss=stock[i]-moored[i].data.cells;
    if(loss>0)berths|=(a.skiY[i]+12)<<(5*i);
   }
   if(berths)hit.berths=berths;
   if(slot!==undefined)q.hits[slot]=hit;
   else{
    q.hits.push(hit);
    if(q.hits.length>512)q.hits.shift();
   }
   observe(w,{x,y,z,r,line:args[2]});
  }
  return result;
 };
}
function action(w,e){
 const s=w.solver,before=s.total,start=s.bombs.length;
 dispatchAction(w,e);
 if(e.tool!==29)credit(s,e.owner,before);
 for(let i=start;i<s.bombs.length;i++)if(!s.bombs[i].owner)s.bombs[i].owner=e.owner;
}
function dispatchAction(w,e){
 if(e.tool===45)placeFold(w.solver,e);
 else if(e.tool===4||e.tool===44)wire(w,e);
 else if(e.tool>=30&&e.tool<=32)radioShot(w,e);
 else if(e.tool===29)command(w,e);
 else if(e.tool>=24&&e.tool<=26)cableAction(w,e);
 else if(e.tool>=10&&e.tool<=12)magnet(w,e);
 else if(e.tool<=9)w.solver.act(e);
}
function status(w){
 const a=w.state,rig=a.rig,s=w.solver;
 // Fully removed assemblies stay gone after the bounded hole list rolls
 // over. Derive this from surviving stock on every snapshot and rewind.
 const rideIds=s.site.rideIds||[];
 let gone=s.site.piano?.loose?32:0;
 for(let i=0;i<rideIds.length;i++)if(s.nodes[rideIds[i]].loose)gone|=1<<i;
 return {
  ...(s.folds?.length?{folds:s.folds}:{}),
  ...(a.outages?{outages:a.outages}:{}),
  ...(s.fires?.size?{burners:radiantFires(s.fires)}:{}),
  ...(a.longshots?{guided:shotStatus(w)}:{}),
  ...(a.shells.length?{fall:fall(w),tows:tows(w)}:{}),
  ...(rig.seq||rig.lines.length||rig.pins.size?{rig:cableStatus(w)}:{}),
  hands:held(w),last:a.last,hits:a.hits,ship:{...a.ship,stockCount:a.intact.size,pianoId:s.site.piano?.id,rideIds,gone,hits:a.ship.hits.slice(),compartments:Array.from(a.tanks)}
 };
}
function update(w){
 checkFolds(w.solver);
 trips(w);moveLoad(w);
 const a=w.state;
 if(a.longshots)stepShots(w);
 if(a.rig.lines.length||a.rig.pins.size)cableStep(w);
 if(a.packs.length)parcelStep(w);
 advance(w);
}
function active(w){
 const a=w.state,q=a.ship;
 const draining=q.breach>=0&&q.breach<20||q.lounge>=0&&(q.lounge<25||q.pumps&&q.loungeDepth>0);
 const flooding=q.pumps?q.flood>0:(q.sinking||q.leaks>0)&&q.flood<1;
 return !!(draining||flooding||a.loosePack||a.longshots||cableBusy(w)||a.hands.size||a.followers.length||a.shells.length);
}
export const capsize={id:5,floor:-32,crewFlights:true,build:odyssey,lastAction:45,start,action,update,active,status};
