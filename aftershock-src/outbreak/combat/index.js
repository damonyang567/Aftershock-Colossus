import {bladeWall,bladeRepulse} from './bladeContact.js';
import {tideSweep} from './tideStep.js';
// Elected page only. The room owns HP, points, drops and strike delivery.
// Everything needed to resume a weapon lives in the numeric gear snapshot.
import {openHeading} from './airshot.js';
import {newArsenal,weapon,stats,select,reload,fire,buyWall,wallOffer,tickArsenal,gale,vesper,coil,restock,perk,emergencyAmmo} from './arsenal.js';
import {contact,previousContact,cue,hurt,exposed} from './contacts.js';
import {levelFor,scaleOf} from './anatomy.js';
import {emerging} from '../emergence.js';
import {launch,flightGear,advanceFlights,strikeOffset} from './flight.js';
import {queueImpact} from './surfaceQueue.js';
import {serviceCover} from '../visual/serviceCover.js';
import {quickKnife} from './knife.js';
export {weapon,stats,restock,collectAmmo,incoming,upgradePrice,award,clearBonus} from './arsenal.js';

export function createGear(seed=1) {
  const gear=flightGear({...newArsenal(seed),nextImpact:0,impactCount:0,ads:0,recoil:0,kick:0,
    serial:0,dry:0,charge:0,combo:0,comboUntil:0,cut:0,cutX:0,cutZ:0,locked:0});
  // Append to the unused end of the survivor record. Existing flight
  // slots stay in place on takeover, even from an earlier checkpoint.
  gear.edge1=gear.edge2=gear.edge3=gear.edge4=0;
  gear.emptyDelay=0;
  gear.draw=0;
  return gear;
}
// A rescue moves the survivor, never a swing started at the old feet.
// Keep attack recovery, combo credit and independently flying rounds.
export function cancelSwing(g) {
  g.cut=g.cutX=g.cutZ=g.charge=g.locked=0;
  if(g.edgeMask||g.edgeMaskHi)g.edgeMask=g.edgeMaskHi=0;
}
function settle(g) {
  cancelSwing(g);
  g.ads=g.recoil=g.kick=g.combo=g.dry=0;
  g.edge1=g.edge2=g.edge3=g.edge4=0;
}
// The garage verifies the door and entitlement before arriving here.
// The immediate tier still cancels any charged blade or partial reload.
export function takeCoil(ctx,p) {
  if(!(p.hp>0) || p.coilClaimed || !coil(p.gear))return false;
  p.coilClaimed=1;
  settle(p.gear);
  cue(ctx,p,111,weapon(p.gear),p,0);
  return true;
}
export function purchase(ctx,p,kind) {
  if (!(p.hp>0)) return false;
  const g=p.gear;
  g.points=p.points;
  const offer=g.post===2;
  let ok=false,kindId=113,wall;
  if (kind==='freeGale') {
    if (p.treat!==2 || !(p.treatTicks>0) || g.post!==0) return false;
    ok=gale(g,false,true);
    kindId=109;
  } else if (kind==='gale' || kind==='keep') {
    ok=gale(g,kind==='keep');
    kindId=offer?110:109;
  } else if (kind==='vesper') {
    ok=vesper(g);
    kindId=111;
  } else if (kind==='ammo') ok=restock(g);
  else if (kind==='armor' || kind==='shell') ok=perk(g,kind);
  else {
    wall=wallOffer(g,kind);
    kindId=buyWall(g,kind);
    ok=!!kindId;
  }
  if (!ok) return false;
  const spent=p.points-g.points;
  p.points=g.points;
  if (kindId===108 || kindId===110 || kindId===111) settle(g);
  const w=weapon(g);
  const item=wall?stats(wall.id,g['t'+wall.slot]):kindId===109?stats(g.prize):kindId===111?stats(w.id,w.tier+1):w;
  cue(ctx,p,kindId,item,p,spent);
  return true;
}

// Closed form of the donor's spring, rather than an explicit Euler step
// that changes the kick/recovery curve on a 20 Hz host.
export function spring(g,dt) {
  const decay=Math.exp(-23*dt),c=Math.cos(24*dt),s=Math.sin(24*dt);
  const r=g.recoil,v=g.kick;
  g.recoil=decay*(r*c+(v+23*r)*s/24);
  g.kick=decay*(v*c-(1105*r+23*v)*s/24);
  if (Math.abs(g.kick)+Math.abs(g.recoil)<.00001) g.kick=g.recoil=0;
}

// Tideglass restores 15 HP on five kills within three seconds. Remember
// the last four expiry ticks, oldest first, so old kills drop out one at
// a time. Integer ticks preserve the inclusive boundary across handoffs.
function bladeKill(p,time) {
  const g=p.gear,now=Math.round(time*20);
  if (g.edge1 && g.edge1>=now) {
    g.edge1=g.edge2=g.edge3=g.edge4=0;
    p.hp=Math.min(p.maxHp||100,p.hp+15);
  } else {
    g.edge1=g.edge2;g.edge2=g.edge3;g.edge3=g.edge4;g.edge4=now+60;
  }
}
// Two separate bores can clear both edges of the forearm while
// the steel between them still blocks the swing. Sample the strip
// at the construction grid spacing, only at the instant of contact.
function clearSwing(ctx,origin,x,y,z){
  if(!exposed(ctx,origin,x,y,z))return false;
  const row=[origin[0],origin[1]+.22,origin[2]];
  if(!exposed(ctx,row,x,y+.22,z))return false;
  if(ctx.clearBand){
    if(!ctx.clearBand(origin[0],origin[1],origin[2],x,y,z,.22))return false;
    if(ctx.hasLoose===false)return true;
  }
  // Test the broad intervals first, then retain the fine strip for
  // thin contacts in callers that only provide individual traces.
  for(let i=1;i<5;i++){
    const h=.044*i;
    row[1]=origin[1]+h;
    if(!exposed(ctx,row,x,y+h,z))return false;
  }
  for(let j=1;j<18;j++){
    const h=j*(.22/18);
    row[1]=origin[1]+h;
    if(!exposed(ctx,row,x,y+h,z))return false;
  }
  return true;
}
function swing(ctx,p,w,dt,eye) {
  const g=p.gear;
  if (!g.cut) return;
  tideSweep(ctx,p,dt,(area,heavy)=>{
    // The physical feet include any jump. Lower the source's 1.15 m
    // strike centre by the crouch inferred from the validated eye.
    const drop=Number.isFinite(eye)?Math.min(.58,Math.max(0,1.65-(eye-p.y))):0;
    const origin=[p.x,p.y+1.15-drop,p.z];
    for(let i=0;i<ctx.enemies.length;i++){
      const a=ctx.enemies[i],bit=1<<i;
      if(!(a.hp>0)||a.dead||(g.edgeMask&bit))continue;
      const x=a.x-p.x,z=a.z-p.z,d2=x*x+z*z,along=x*g.cutX+z*g.cutZ;
      if(area==='arc'){
        if(d2>9||along<Math.sqrt(d2)*.25881904510252074)continue;
      }else if(area==='line'){
        if(along<-.25||along>1.25||Math.abs(x*g.cutZ-z*g.cutX)>1.45)continue;
      }else if(d2>2.7*2.7)continue;
      const y=levelFor(a,1,ctx.time);
      if(!Number.isFinite(y)||Math.abs(y+.13-origin[1])>1.25||!clearSwing(ctx,origin,a.x,y,a.z))continue;
      const head=g.combo===3,level=head?levelFor(a,1.55,ctx.time):y;
      if(head&&(!Number.isFinite(level)||!exposed(ctx,origin,a.x,level,a.z)))continue;
      g.edgeMask=(g.edgeMask||0)|bit;
      const hit={enemy:a,x:a.x,y:level,z:a.z,head};
      if(heavy&&area!=='wave'){
        // Part a crowd to the sides of the cut, alternating centre hits.
        let n=g.edgeMask,odd=0;
        while(n){n&=n-1;odd^=1;}
        const side=2.1*(Math.sign(x*g.cutZ-z*g.cutX)||(odd?1:-1));
        hit.dx=g.cutX*.55+g.cutZ*side;hit.dz=g.cutZ*.55-g.cutX*side;
      }else{
        const d=Math.sqrt(d2),push=heavy?2.4:Math.max(1.85,2.65-d);
        hit.dx=(d?x/d:g.cutX)*push;hit.dz=(d?z/d:g.cutZ)*push;
      }
      const hp=a.hp;
      if(hurt(ctx,p,w,hit,w.damage*(heavy&&area!=='wave'?3.25:1)))bladeKill(p,ctx.time);
      else if(a.hp<hp)bladeRepulse(ctx.tideNav,a,hit);
    }
    if(area==='arc'&&!g.edgeMask)bladeWall(ctx,p,w,origin,[g.cutX,0,g.cutZ],3,heavy?3:2);
  });
}
function blade(ctx,p,input,dt,dir) {
  const g=p.gear;
  // A second press proves a release even if both fell between samples.
  // End a partial charge as a light cut. A completed heavy only needs
  // to unlock, including when the new hold starts during recovery.
  const released=!input.fire || input.pressed && g.charge>0;
  // Reuse the existing checkpoint word. 1 is the held-heavy lock,
  // 2 the donor's one-bit tapped latch while a previous cut recovers.
  if ((!input.fire||input.pressed)&&g.locked===1)g.locked=0;
  if (g.cycle||g.draw||g.locked===1)return;
  if (input.bladeTap)g.locked=2;
  if (!released)g.charge=Math.min(1,(Math.round(g.charge*201600)+Math.round(dt*360000))/201600);
  else if(g.charge||input.pressed){g.locked=2;g.charge=0;}
  if (g.cut || g.edgeMaskHi || g.cooldown>0) return;
  const heavy=g.charge>=1;
  if (!heavy && (!released || g.locked!==2)) return;
  const w=fire(g);
  if (!w) return;
  const length=Math.hypot(dir[0],dir[2])||1;
  g.combo=heavy?0:ctx.time>g.comboUntil?1:g.combo%3+1;
  g.comboUntil=ctx.time+.76;
  g.cut=heavy?-.085:.085;
  g.cutX=dir[0]/length;g.cutZ=dir[2]/length;
  g.charge=0;g.locked=+heavy;
  p.guardUntil=Math.max(p.guardUntil||0,ctx.time+(heavy?.31:.23));
  if (heavy) g.cooldown=.43;
  g.serial++;cue(ctx,p,101,w,p,+heavy);
}

// The input carries a sight, never the damage, a hit position or a target.
// A stale remote camera cannot be used to start a ray across a wall.
function sight(ctx,p,i) {
  const {ox,oy,oz,dx,dy,dz}=i;
  if (![ox,oy,oz,dx,dy,dz].every(Number.isFinite)) return null;
  const n=Math.hypot(dx,dy,dz);
  if (n<.001 || !Number.isFinite(n)) return null;
  const offset=Math.hypot(ox-p.x,oz-p.z);
  if (offset>.65 || oy-p.y<.35 || oy-p.y>2.35) return null;
  if (offset>.01 && !exposed(ctx,[p.x,oy,p.z],ox,oy,oz)) return null;
  // Quantize before picking a layer. The journal stores f32, and even
  // sub-micron differences can pick different sides of a trim seam.
  return {origin:[Math.fround(ox),Math.fround(oy),Math.fround(oz)],
    dir:[Math.fround(dx/n),Math.fround(dy/n),Math.fround(dz/n)]};
}

export function stepCombat(ctx,p,input,dt,deferReserve=false) {
  if (!(dt>0 && dt<=.25)) return;
  const g=p.gear;
  if (g.flights && !ctx.flightsAdvanced) advanceFlights(ctx,p,dt);
  if (!(p.hp>0)) {p.knifeUntil=g.draw=0;settle(g);return;}
  if ((input.knife||p.knifeUntil)&&quickKnife(ctx,p,input,dt,sight)) {
    // The source interrupts a reload, including an automatic one.
    // Still tick the shop, armour, independent rocket and recoil clocks.
    g.reload=0;
    tickArsenal(g,dt,false);
    g.reload=0;
    if (!(input.fire||input.pressed) || g['a'+g.slot]) g.dry=0;
    g.ads=aimStep(g.ads,null,false,dt);
    if (g.recoil||g.kick) spring(g,dt);
  } else handleWeapon(ctx,p,input,dt);
  // Keep the next authority step on the same spring and sight as a
  // successor loading this frame. The display spring stays full precision.
  g.recoil=Math.fround(g.recoil);g.kick=Math.fround(g.kick);
  g.ads=Math.fround(g.ads);
  if (g.cut || g.charge) {
    g.cut=Math.fround(g.cut);g.charge=Math.fround(g.charge);
    g.cutX=Math.fround(g.cutX);g.cutZ=Math.fround(g.cutZ);
    g.comboUntil=Math.fround(g.comboUntil);
  }
  if (!deferReserve) finishReserve(ctx,p,dt);
}
// A teammate can drop ammunition on the last empty step. Let the
// shared pickup settle before forcing a switch to the emergency slot.
export function finishReserve(ctx,p,dt) {
  const g=p.gear;
  if (!(p.knifeUntil>ctx.time)&&emergencyAmmo(g,dt)) {
    settle(g);
    cue(ctx,p,108,weapon(g));
  }
}
// Last Ride Out raises rifles a little slower than sidearms. The local
// view and the shared weapon use the same rates on independent clocks.
export function aimStep(value,w,aiming,dt) {
  return Math.max(0,Math.min(1,value+dt*(aiming?(w.frame?7:5.8):-7)));
}
// The Outbreak garage shotgun has a central shot and a short fan.
// The fan hits each secondary target once. Use a separate line of sight
// for each one so the edge of a broken door still shields the far side.
function scatter(ctx,p,gun,origin,dir,primary) {
  const horizontal=Math.hypot(dir[0],dir[2]);
  if (horizontal<.0001) return;
  const sx=dir[0]/horizontal,sz=dir[2]/horizontal,slope=dir[1]/horizontal;
  for (const a of ctx.enemies) {
    if (a===primary || !(a.hp>0) || a.dead || a.entry || emerging(a)) continue;
    // Measure the fan from the shooter, even if the checked central
    // sight was sampled a little to one side of their current feet.
    const x=a.x-p.x,z=a.z-p.z,d=x*sx+z*sz;
    if (d<.15 || d>9 || Math.abs(x*sz-z*sx)>.24+d*.13) continue;
    // The source tests the spread against a fixed target height,
    // independent of a crawling or charging animation. Keep the final
    // sight line on the posed body so deck rails still shield the hit.
    const low=a.crawl || a.kind===3 || a.kind===5 || a.low;
    const height=a.y+(low?.62:1.28)*scaleOf(a);
    if (Math.abs(height-origin[1]-d*slope)>=.54+d*.095) continue;
    const y=levelFor(a,1.28,ctx.time);
    if (!exposed(ctx,origin,a.x,y,a.z)) continue;
    if(ctx.stationWorld){
      const rx=a.x-origin[0],rise=y-origin[1],rz=a.z-origin[2],length=Math.hypot(rx,rise,rz);
      if(serviceCover(ctx.stationWorld,p,ctx.tideNav,origin[0],origin[1],origin[2],rx,rise,rz,length))continue;
    }
    hurt(ctx,p,gun,{enemy:a,x:a.x,y,z:a.z,dx:dir[0],dy:dir[1],dz:dir[2]},
      Math.round(gun.damage*(.78-d*.053)));
  }
}
function handleWeapon(ctx,p,input,dt) {
  const g=p.gear;
  const held=!!(input.fire||input.pressed),reloading=g.reload;
  const instant=p.treat===1&&p.treatTicks>0;
  const slot=input.swap?(g.slot+1)%3:input.slot;
  const switching=!g.cycle && Number.isInteger(slot) && slot>=0 && slot<=2 && slot!==g.slot;
  // Snap can empty-click, refill and fire in the very same step.
  const fastEmpty=instant && held && !switching && !input.reload && !g.reload && !g.dry &&
    !g.cycle && g.slot!==2 && !g['a'+g.slot] && g['r'+g.slot]>0;
  tickArsenal(g,dt,held,instant,switching);
  if (select(g,slot)) {
    settle(g);
    cue(ctx,p,108,weapon(g));
  }
  if (input.reload) reload(g,instant);
  const w=stats(g['g'+g.slot],g['t'+g.slot]);
  if ((!reloading || switching) && g.reload) {
    // Automatic reload normally preempts the empty trigger below.
    // Carry its single click on the same cue, without taking a second
    // slot in the room's event history or changing the reload timer.
    const empty=held && !input.reload && !g.dry && !g.cooldown && !g['a'+g.slot] && w.id!==2;
    if (empty) g.dry=1;
    cue(ctx,p,107,w,p,empty?1:0);
  }
  const aiming=input.aim && !g.cycle && !g.reload && !g.draw && w.energy!=='blade';
  g.ads=aimStep(g.ads,w,aiming,dt);
  if (g.recoil || g.kick) spring(g,dt);
  if (!held || g['a'+g.slot]) g.dry=0;
  if (fastEmpty && g['a'+g.slot]) {cue(ctx,p,112,w);g.dry=1;}
  if (w.energy==='blade') {
    swing(ctx,p,w,dt,input.oy);
    const ray=sight(ctx,p,input);
    if (ray) blade(ctx,p,input,dt,ray.dir);
    return;
  }
  if (!held || g.cooldown>0 || g.reload || g.cycle || g.flights===255 && w.energy) return;
  const ray=sight(ctx,p,input);
  if (!ray) return;
  const gun=fire(g);
  if (!gun) {
    if (!g.dry) cue(ctx,p,112,w);
    g.dry=1;
    return;
  }
  const {origin,dir}=ray;
  g.kick+=58;
  const owner=Math.imul(p.id,1664525),serial=Math.imul(++g.serial,0x9e3779b1)^ctx.seed;
  // Keep the old low bits and the opening volley’s debris pattern.
  // The upper bits carry the serial relative to the first trigger pull.
  // impactSeed mixes in the full owner on contact, so only fold its
  // upper bits into the low word here.
  if (gun.energy) {
    const low=(serial^(owner>>>18))&16383;
    const high=(serial^ctx.seed^0x9e3779b1)&~16383;
    return launch(ctx,p,gun,origin,dir,high|low);
  }
  const seed=(owner^serial)>>>0;
  let hit=contact(ctx,origin,dir,100);
  // Only a new trigger can identify the sight on the guest's last draw.
  // Never revisit an actor the current ray already reached.
  let body=hit?.enemy?hit:null;
  if (!body && input.pressed && !input.pair && typeof ctx.previousShot==='function') {
    const sample=ctx.previousShot(p,input);
    if (sample) body=previousContact(ctx,sample,origin,dir,hit);
  }
  // Clamp only ordinary bullets after resolving live and previous sights.
  // The cabinet receives its own chip and impact cue, never a journal cut.
  const prop=serviceCover(ctx.stationWorld,p,ctx.tideNav,origin[0],origin[1],origin[2],
    dir[0],dir[1],dir[2],(body||hit)?.distance??100);
  if(prop){hit=prop;body=null;}
  // Preserve a miss's actual direction through co-op batching. A hit
  // uses the exact contact position below, even if the shooter has turned.
  const report=body||hit?(gun.pairGap?1+gun.ammo:0):openHeading(dir,gun.pairGap,gun.ammo);
  cue(ctx,p,101,gun,{x:origin[0],y:origin[1],z:origin[2]},report);
  if (gun.id===16) {
    scatter(ctx,p,gun,origin,dir,body?.enemy);
    // Fan real buckshot pellet impacts into Aftershock's voxel world so
    // shotgun blasts chew ragged craters out of walls and shatter storefronts.
    const pellets=[[-.055,0],[.055,0],[0,.045]];
    const hLen=Math.hypot(dir[0],dir[2])||1,rx=-dir[2]/hLen,rz=dir[0]/hLen;
    const pPower=Math.min(5,2+Math.max(1,gun.tier));
    for (let k=0;k<pellets.length;k++) {
      const [sx,sy]=pellets[k];
      const px=dir[0]+rx*sx,py=dir[1]+sy,pz=dir[2]+rz*sx,pn=Math.hypot(px,py,pz)||1;
      const pDir=[px/pn,py/pn,pz/pn];
      const pHit=contact(ctx,origin,pDir,24);
      if (pHit && !pHit.enemy) {
        const pSeed=(seed^Math.imul(k+1,0x45d9f3b))>>>0;
        queueImpact(ctx,p,pHit,origin,pDir,pPower,pSeed,strikeOffset,true);
      }
    }
  }
  if (body) {
    hurt(ctx,p,gun,body,gun.damage*(body.head?2.25:1));
  } else if (hit) {
    cue(ctx,p,106,gun,hit,hit.mat);
    if(prop)return;
    const power=gun.tier>=5?5:gun.tier>=3||gun.damage>=240?4:gun.damage>=100||gun.tier>=1?3:gun.frame===1&&!gun.tier?1:2;
    queueImpact(ctx,p,hit,origin,dir,power,seed,strikeOffset);
  }
}
