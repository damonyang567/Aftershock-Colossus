// A shot may use one completed 50 ms stride. Keep the entire old
// roster for depth ordering, even actors that cannot earn a rewind.
function pose(a){
 return a&&Number.isInteger(a.id)&&a.id>0&&!a.dead&&Number.isFinite(a.hp)&&a.hp>0&&
  Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.z)&&Number.isFinite(a.yaw)&&
  Number.isInteger(a.kind)&&a.kind>=0&&a.kind<=6&&
  (a.scale===undefined||Number.isFinite(a.scale)&&a.scale>0);
}
function runner(a){
 return a.kind===1&&!a.crawl&&!a.action&&!a.iceTicks&&!a.hurtMs&&!a.bowled?.repulse&&
  Number.isInteger(a.target)&&a.target>0&&
  Number.isFinite(a.speed)&&a.speed>=3&&a.speed<=Math.fround(6.675)&&
  Number.isFinite(a.hitAt)&&Number.isFinite(a.attackAt)&&a.windup===0&&a.stuck===0&&
  a.vx===0&&a.vy===0&&a.vz===0&&a.falling===0;
}
function level(nav,x,y,z){
 // Navigation can bridge a narrow seam or take a step up or down.
 // For history require actual dry support at the recorded foot height.
 const floor=nav?.floor?.(x,y,z);
 return Number.isFinite(floor)&&Math.fround(floor)===y;
}
function resizePoses(poses,rows,n){
 for(let i=0;i<n;i++){
  const p=rows[i]??={id:0,kind:0,x:0,y:0,z:0,yaw:0,hp:0,scale:0,speed:0,target:0,
   hitAt:0,attackAt:0,best:0,crawl:0,windup:0,action:0,actionAt:0,actionArg:0,
   falling:0,strideUnits:0,grounded:false};
  poses[i]=p;
 }
 poses.length=n;
}
// Callers without storage own their snapshot. The writer supplies a
// retired frame and keeps its rows when the live roster shrinks.
export function capturePoses(enemies,nav,poses,rows){
 if(!Array.isArray(enemies)||!enemies.length||enemies.length>24)return null;
 if(!poses)poses=[];
 if(poses.length!==enemies.length||!poses[0])resizePoses(poses,rows||poses,enemies.length);
 let seen=0;
 for(let i=0;i<enemies.length;i++){
  const a=enemies[i];
  if(!pose(a))return null;
  // IDs are usually consecutive. Only compare full IDs on a collision.
  const bit=1<<(a.id&31);
  if(seen&bit)for(let j=0;j<i;j++)if(poses[j].id===a.id)return null;
  seen|=bit;
  // A nearer body can be scrambling out of rubble or falling out of
  // its climb. Preserve the same silhouette the original ray tested.
  const p=poses[i];
  p.id=a.id;p.kind=a.kind;p.x=a.x;p.y=a.y;p.z=a.z;p.yaw=a.yaw;p.hp=a.hp;
  p.scale=a.scale;p.speed=a.speed;p.target=a.target;p.hitAt=a.hitAt;p.attackAt=a.attackAt;p.best=a.best;
  p.crawl=a.crawl;p.windup=a.windup;p.action=a.action;p.actionAt=a.actionAt;p.actionArg=a.actionArg;
  p.falling=a.falling;p.strideUnits=a.strideUnits??0;
  p.grounded=runner(a)&&level(nav,a.x,a.y,a.z);
 }
 return poses;
}

// history.previousShot reads two completed steps, synchronously inside
// advance(). Once it returns, only lastSight can still be needed. Refill
// the other frame, never a live one or another crew's scratch storage.
function sightFrame(){
 return {enemies:[],rows:[],people:[],members:[],levels:[]};
}
export function recordSight(c,hands,tick){
 const w=c.world,nav=c.nav;
 if(hands.length<2||!c.isHost||w.phase!=='playing'||!w.enemies.length||
    !Number.isInteger(nav.grid?.revision)||nav.hasLoose?.()||nav.deposits?.last?.length)return null;
 const stamp=nav.shotCover?.();
 if(!stamp)return null;
 let running=false;
 for(let i=0;i<w.enemies.length;i++)if(w.enemies[i].kind===1){running=true;break;}
 if(!running)return null;
 const b=c.lastSight&&c.lastSight===c.sightA?(c.sightB??=sightFrame()):(c.sightA??=sightFrame());
 let count=0;
 for(let i=0;i<w.players.length;i++){
  const p=w.players[i];
  if(p.seat===c.owner||!(p.hp>0)||p.away)continue;
  let h;
  for(let j=0;j<hands.length;j++)if(hands[j].id===p.id){h=hands[j];break;}
  if(!h?.visitor||h.stale||h.unconfirmed||h.heat!==c.heat||h.reset!==c.reset||
     !(h.joined>0&&h.stamp>=h.joined&&h.stamp<=tick&&tick-h.stamp<=6)||
     h.seat!==p.seat||h.respawn!==p.respawn||h.edges!==p.edges||h.buttons&3||p.gear.cycle||p.gear.reload)continue;
  const q=b.people[count]??=(b.members[count]??={});
  q.id=p.id;q.seat=p.seat;q.visitor=h.visitor;q.joined=h.joined;q.respawn=p.respawn;
  q.x=p.x;q.y=p.y;q.z=p.z;q.eye=h.eye;q.slot=p.gear.slot;
  q.serial=p.gear.serial;q.edges=p.edges;q.handAt=p.handAt;
  count++;
 }
 for(let i=count;i<b.people.length;i++)b.people[i].visitor=null;
 if(b.people.length>count)b.people.length=count;
 if(!count||!capturePoses(w.enemies,nav,b.enemies,b.rows))return null;
 const ship=nav.ship?.();
 if(nav.map===5&&!ship)return null;
 b.w=w;b.nav=nav;b.grid=nav.grid;b.revision=nav.grid.revision;b.stamp=stamp;b.tick=tick;
 b.owner=c.owner;b.seed=w.seed;b.heat=c.heat;b.reset=c.reset;b.wave=w.wave;b.frame=w.frame;b.batch=false;
 b.water=ship&&b.levels;
 if(ship){
  const a=b.water;
  a[0]=ship.sink;a[1]=ship.roll;a[2]=ship.pitch;a[3]=ship.flood;
  a[4]=ship.lounge;a[5]=ship.loungeDepth;a[6]=ship.breach;
 }
 return b;
}

export function continuous(nav,old,a){
 if(old?.grounded!==true||!pose(a)||!runner(a)||a.id!==old.id||a.kind!==old.kind||a.scale!==old.scale||
    a.target!==old.target||a.hp!==old.hp||a.hitAt!==old.hitAt||a.attackAt!==old.attackAt||
    a.speed!==old.speed||a.y!==old.y||a.best>old.best)return false;
 const dx=a.x-old.x,dz=a.z-old.z;
 let distance=Math.sqrt(dx*dx+dz*dz);
 let step=a.speed*.05;
 // Preserve the original hypot rounding at the two acceptance edges.
 if(Math.abs(distance-.335)<1e-14||Math.abs(Math.abs(distance-step)-.00005)<1e-14)
  distance=Math.hypot(dx,dz);
 if(!(distance<=.335))return false;
 // Routed movement uses a constant step. Open pursuit varies the
 // length with the planted foot (sourcePursuit.pursue). Require the
 // writer's full 25-unit stride and exact phase, never a speed band.
 if(Math.abs(distance-step)>=.00005){
  if(!Number.isSafeInteger(old.strideUnits)||old.strideUnits<0||
     a.strideUnits!==old.strideUnits+25||!Number.isFinite(a.stridePhase))return false;
  step*=.94+.12*Math.cos(a.stridePhase);
 }
 // Allow only f32 endpoint rounding, with no turn or lateral slip.
 if(!aligned(dx,dz,step,old.yaw)||a.yaw!==old.yaw&&!aligned(dx,dz,step,a.yaw))return false;
 // Recheck both endpoints and the intermediate navigation substep.
 if(!level(nav,old.x,old.y,old.z)||!level(nav,a.x,a.y,a.z)||
    !level(nav,old.x+dx*.5,a.y,old.z+dz*.5))return false;
 if(step>.19&&!level(nav,old.x+dx*(.19/step),a.y,old.z+dz*(.19/step)))return false;
 return nav?.clearLoose?.(old.x,a.y+.035,old.z,a.x,a.y+.035,a.z,1.785)===true;
}
function aligned(dx,dz,step,yaw){
 const x=dx+Math.sin(yaw)*step,z=dz+Math.cos(yaw)*step;
 return x*x+z*z<.00005*.00005;
}
