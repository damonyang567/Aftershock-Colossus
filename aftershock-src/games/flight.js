import {pad,pod} from './airframe.js';
import {limit,length} from '../solid/matter.js';
import {wake,world} from '../solid/motion.js';
import {barrel} from '../solid/rocket.js';
import {trace} from '../solid/tools.js';
import {U,distance2} from '../solid/runs.js';
const approach=(a,t,d)=>a+limit(t-a,-d,d);
export function flightDeck(w){
 const n=w.solver.site.heli;
 if(!n)return;
 w.state.bird={n,pilot:0,air:null,done:false,fired:-62,changes:n.stamp,roof:w.solver.field.revision,lift:0,control:null,touched:0,side:1,hit:null};
}
// A parked aircraft becomes a free body if the roof under a skid gives way.
function lostRoof(s,r){
 const q=s.field;
 if(r.roof===q.revision)return false;
 r.roof=q.revision;
 const [x,y,z]=pad;
 return !q.at(x-.95,y-1.49,z-1.09)||!q.at(x-.95,y-1.49,z+1.09)||
        !q.at(x+.96,y-1.49,z-1.09)||!q.at(x+.96,y-1.49,z+1.09);
}
function board(s,r){
 const n=r.n;
 if(n.loose||n.data.kg<2340||!n.runs.length)return;
 s.unpin(n);
 const b=s.add([{runs:n.runs,kind:'vehicle',object:n.tag,seat:0,bay:-1}]);
 if(!b)return;
 b.vehicle=true;b.chopper=true;
 s.detachedKg-=b.kg;s.fallen-=b.cells;
 r.air=b;r.stock=b.kg;r.charge=true;
}
function wreck(s,r,b){
 if(r.done)return;
 r.done=true;r.pilot=0;
 if(r.charge){
  s.fallen+=b.cells;s.detachedKg+=b.kg;r.charge=false;
 }
 // Impact lights the ruptured cell after it has travelled a little.
 // The cabin and the structure it struck take the very same blast.
 s.bombs.push({at:s.f+5,x:b.x+b.vx*.054,y:b.y-.26+b.vy*.054,z:b.z+b.vz*.054,
  type:0,r:2.615,ignite:true,seed:17831+s.f});
 r.hit={x:b.x,y:b.y,z:b.z,speed:b.impact||0,at:s.f};
}
function fire(w,r,e){
 const s=w.solver,b=r.air;
 if(!b||s.f-r.fired<18)return;
 const dir=length(e.dx,e.dy,e.dz);if(!(dir>.98&&dir<1.02))return;
 const dx=e.dx,dy=e.dy,dz=e.dz;
 // During a hard turn the sight can sweep across the cabin. Check both
 // the ejection stroke and the corrected trajectory before choosing a side.
 for(const side of [r.side,-r.side]){
  const mx=pad[0]+pod[0],my=pad[1]+pod[1],mz=pad[2]+pod[2]*side;
  // Check the web flanking the centre bore on this body. Severed pods
  // can still lie in the same spot for the first frame of a fracture.
  if(!b.runs.some(q=>distance2(q,(mx-.0375)*U,my*U,(mz+.0625*side)*U)===0))continue;
  const [ox,oy,oz]=world(b,mx+.05,my,mz);
  let x=e.x,y=e.y,z=e.z;
  if(!Number.isFinite(x+y+z)||(x-ox)*dx+(y-oy)*dy+(z-oz)*dz<1.33){
   const d=Number.isFinite(x+y+z)?limit(length(x-ox,y-oy,z-oz),4,142):142;
   x=ox+dx*d;y=oy+dy*d;z=oz+dz*d;
  }
  const shot={...e,tool:0,ox,oy,oz,x,y,z,alt:true},p=barrel(shot);
  const a=p.x-ox,c=p.y-oy,f=p.z-oz,l=length(a,c,f);
  if(l>.001&&trace(s,ox,oy,oz,a/l,c/l,f/l,l)?.body===b)continue;
  if(trace(s,p.x,p.y,p.z,p.dx,p.dy,p.dz,9)?.body===b)continue;
  s.act(shot);
  r.fired=s.f;r.side=-side;b.vx-=dx*.464;b.vy-=dy*.464;b.vz-=dz*.464;
  return;
 }
}
// The winch approach is one shared flight instruction. Each pilot can
// interrupt it at any step. It drives the same motors as manual flight,
// without a closed loop through either player's display and network.
const stop=(d,max)=>Math.sign(d)*Math.min(max,Math.sqrt(Math.abs(d)*10),Math.abs(d)*2.8);
function guide(w,b,r){
 const g=r.assist;
 if(!g)return;
 if(w.tick>g.until){r.assist=null;return;}
 const [x,y,z]=world(b,...pad);
 if(!g.locked){
  g.dx=-3.51-x;g.dz=-3.83-z;
  if(w.state.rig.lines.some(c=>c.hook&&c.owner===r.pilot))g.locked=true;
 }
 g.x=stop(-10.3-x,11.5)/25.4;g.z=stop(5.5-z,13.2)/25.4;g.y=stop(29.4-y,12.2)/13;
 return g;
}
export function radio(w,e){
 const r=w.state.bird,s=w.solver;
 if(!r||r.done||!e.owner)return;
 if(e.tool===16){
  if(w.state.patrol?.rides.has(e.owner)||r.pilot&&r.pilot!==e.owner)return;
  const home=!r.air;
  if(home){board(s,r);r.lift=s.f+56;}
  const b=r.air;
  if(!b||b.fieldOwner!=null||b.r[4]<.46||s.moves.bodies.get(b.id)!==b)return;
  if(b.sleep){wake(b);s.moves.awake++;}
  r.pilot=e.owner;r.touched=s.f;r.control=null;r.side=1;r.abandon=0;r.assist=null;
  if(home&&e.mat===1&&w.state.cars.some(n=>n.tag==='Yellow cab'&&!n.loose&&!n.stamp&&!n.recovery&&Math.abs(n.data.x+3.51)<1)){
   r.lift=0;r.guideEnd=s.f+342;r.assist={until:r.guideEnd,locked:false};
  }
  return;
 }
 if(r.pilot!==e.owner)return;
 if(e.tool===19){r.assist=null;r.lift=0;r.pilot=0;r.abandon=s.f+21;return;}
 if(e.tool===18){fire(w,r,e);return;}
 if(e.tool!==17||!Number.isFinite(e.x+e.y+e.z+e.dx+e.dy+e.dz))return;
 if(e.mat===1){
  if(!r.assist||e.x||e.y||e.z||e.dx||e.dy||e.dz)return;
 }else r.assist=null;
 if(e.y)r.lift=0;
 r.control=e;r.touched=s.f;
}
// An identical in-order control refresh extends the pilot's lease.
// If the previous control still drove every step, the lease timestamp
// is the only thing that can differ. Never shortcut a changed control,
// an interruption or a late packet that could have crossed a timeout.
export function renew(w,e,now){
 // A repeated traffic start only sets the parking clock once traffic
 // is under way. Require continuous simulation since the previous edit:
 // a skipped idle interval may otherwise have changed that clock.
 if(e.tool===20)return !!w.state.patrol?.started&&w.state.parking?.offset===now-w.tick;
 if(e.tool===22){
  const car=w.state.patrol?.rides.get(e.owner),c=car?.control;
  // Never alter the result of a missed turn, a takeover, or expiry.
  // An identical input only extends the lease of this same driver.
  if(!c||car.run||car.owner!==e.owner||c.tick>e.tick||now-c.tick>169||
     w.tick-car.last!==now-c.tick||c.x!==e.x||c.y!==e.y||c.z!==e.z||
     c.alt!==e.alt||c.dx!==e.dx||c.dz!==e.dz)return false;
  car.last=w.tick-(now-e.tick);car.control=e;
  return true;
 }
 const r=w.state.bird,p=r?.control;
 if(e.tool!==17||r?.pilot!==e.owner||!p||r.done||p.tick>e.tick||e.tick>now||
    p.mat!==e.mat||now-p.tick>(p.x||p.y||p.z?48:158)||
    w.tick-r.touched!==now-p.tick||r.lift>w.tick||
    p.x!==e.x||p.y!==e.y||p.z!==e.z||p.dx!==e.dx||p.dy!==e.dy||p.dz!==e.dz||p.alt!==e.alt)return false;
 // A keep-alive sent before the approach ended may arrive just
 // after it. A refresh sent after that instant was already a no-op.
 const at=w.tick-(now-e.tick);
 if(e.mat===1&&!r.assist&&at>r.guideEnd)return true;
 r.touched=at;r.control=e;
 return true;
}
export function flightStep(w){
 const r=w.state.bird,s=w.solver;
 if(!r||r.done)return;
 if(!r.air){
  if(!r.n.loose){
   if((r.n.stamp!==r.changes&&r.n.data.kg<2540)||lostRoof(s,r)){
    board(s,r);r.abandon=s.f+5;
    if(!r.air){s.unpin(r.n);s.cast(r.n.runs,[...pad],2.4,40516);r.done=true;}
   }
   return;
  }
  // A sling can take the complete aircraft straight out of the air.
  for(const b of s.moves.bodies.values())if(b.units[0]?.object===r.n.tag){
   r.air=b;r.stock=b.kg;b.chopper=true;r.abandon=s.f+1;break;
  }
  if(!r.air){r.done=true;return;}
 }
 const b=r.air;
 if(s.moves.bodies.get(b.id)!==b||b.kg<r.stock*.758){wreck(s,r,b);return;}
 if(b.fieldOwner!=null){r.pilot=0;r.abandon=s.f+7;return;}
 if(b.impact>8.97&&b.hit&&(b.hit.owner||b.hit.mat===1||b.hit.other>115)){
  wreck(s,r,b);return;
 }
 if(!r.pilot)return;
 if(s.f-r.touched>228){r.pilot=0;r.abandon=s.f+18;return;}
 if(b.sleep){wake(b);s.moves.awake++;}
 const g=guide(w,b,r),a=g||r.control,cut=!a||!g&&s.f-r.touched>48;
 const speed=!cut&&a.alt?42.5:25.4;
 const tx=limit(cut?0:a.x*speed,-Math.max(0,62+b.x)*1.71,Math.max(0,62-b.x)*1.71);
 const tz=limit(cut?0:a.z*speed,-Math.max(0,155+b.z)*1.71,Math.max(0,102-b.z)*1.71);
 // Clear the roof as the pilot takes the controls. Manual climb or descent
 // cancels the brief lift immediately, including on the first command.
 const lift=r.lift>s.f?Math.min(7.2,(r.lift-s.f)*.29):0;
 const ty=limit(lift||(cut?0:a.y*13),-13,Math.max(0,71-b.y)*1.6);
 // Thrust tips the entire airframe before it reaches cruise speed.
 // World reactions still run on both skids, the cabin and tail.
 const bendX=limit((tx-b.vx)*.024+tx*.0041,-.419,.419);
 const bendZ=limit((tz-b.vz)*.024+tz*.0041,-.419,.419);
 const p=b.r,face=a?Math.max(.001,length(a.dx,0,a.dz)):1;
 const fX=a?a.dx/face:1,fZ=a?a.dz/face:0;
 const cross=p[2]*fX-p[0]*fZ;
 const spin=limit(3.7*cross,-2.24,2.24);
 b.wx=approach(b.wx,limit((bendZ-p[5])*4.41,-1.67,1.67),.24);
 b.wz=approach(b.wz,limit((p[3]-bendX)*4.41,-1.67,1.67),.24);
 b.wy=approach(b.wy,Math.abs(cross)<.025&&p[0]*fX+p[2]*fZ<0?1.72:spin,.215);
 b.vx=approach(b.vx,tx,.168+.33*Math.abs(p[3]));
 b.vz=approach(b.vz,tz,.168+.33*Math.abs(p[5]));
 b.vy=approach(b.vy,ty,.293)+9.81/60;
}
export function telemetry(w){
 const r=w.state.bird;
 if(!r)return null;
 const b=r.air;
 if(!b)return {id:0,pilot:0,x:pad[0],y:pad[1],z:pad[2],speed:0,dead:r.done};
 const pos=world(b,...pad);
 // Put a sight on an actual roof skin, never a car that has been
 // driven away, crushed, or picked up by another member of the crew.
 const cars=[];
 let cab=null;
 if(r.pilot)for(const n of w.state.cars||[]){
  if(n.loose||n.stamp||!n.drive||n.recovery)continue;
  const taxi=n.tag==='Yellow cab'&&Math.abs(n.data.x+3.51)<1;
  const q=taxi?[-3.51,1.31,-3.83,n.tag,n.id]:[n.data.x,n.bounds[4]/U-.22,n.data.z,n.tag,n.id];
  if(taxi)cab=q;cars.push(q);
 }
 return {...(r.assist&&r.pilot?{approach:true}:{}),...(cab?{cab}:{}),...(cars.length?{cars}:{}),id:r.done?0:b.id,pilot:r.pilot,x:pos[0],y:pos[1],z:pos[2],speed:length(b.vx,b.vy,b.vz),
  vx:b.vx,vy:b.vy,vz:b.vz,dead:r.done,hit:r.hit,fire:r.fired,pod:r.side,spin:b.r[4]};
}
