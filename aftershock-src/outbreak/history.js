import {capturePoses,continuous} from './sight.js';

// The writer already knows the one frame it can check. A single word
// ties it to the complete transmitted hand, including the last held ray.
// An absent or partially delivered tag always leaves the ordinary shot.
const scalar=new Float32Array(1),bits=new Uint32Array(scalar.buffer);
function mix(n,value){
 const v=Math.imul(n^value,16777619);
 return v^(v>>>16);
}
function point(n,value){
 scalar[0]=value||0;
 return mix(n,bits[0]);
}
export function sightTag(h,writer,frame,tick){
 let n=mix(mix(2166136261,frame),writer);
 n=mix(mix(n,h.heat),h.reset);
 n=mix(mix(mix(n,h.id),h.seat),h.joined);
 n=mix(mix(mix(n,h.respawn),h.edges),tick);
 n=mix(mix(n,h.buttons),h.slot);
 n=point(point(point(point(n,h.x),h.y),h.z),h.eye);
 return point(point(point(n,h.dx),h.dy),h.dz)>>>0;
}

function cover(nav){
 if(!Number.isInteger(nav.grid?.revision)||nav.hasLoose?.()||nav.deposits?.last?.length)return null;
 return nav.shotCover?.();
}
function crewMember(c,p,h,tick){
 return h?.visitor&&!h.stale&&!h.unconfirmed&&h.heat===c.heat&&h.reset===c.reset&&
  h.joined>0&&h.stamp>=h.joined&&h.stamp<=tick&&tick-h.stamp<=6&&
  p.hp>0&&!p.away&&h.id===p.id&&h.seat===p.seat&&p.seat!==c.owner&&h.respawn===p.respawn;
}
// Only the elected page has this history. Never put it in a checkpoint
// or carry it over a gap in authority, a replay or a catch-up batch.
export function remember(c,hands,tick){
 const w=c.world,nav=c.nav;
 if(hands.length<2||!c.isHost||w.phase!=='playing'||!w.enemies.length)return null;
 const stamp=cover(nav);
 if(!stamp||!w.enemies.some(e=>e.kind===1))return null;
 const people=[];
 for(const p of w.players){
  if(p.seat===c.owner)continue;
  const h=hands.find(a=>a.id===p.id);
  if(!crewMember(c,p,h,tick)||h.edges!==p.edges||h.buttons&3||p.gear.cycle||p.gear.reload)continue;
  people.push({id:p.id,seat:p.seat,visitor:h.visitor,joined:h.joined,respawn:p.respawn,
   x:p.x,y:p.y,z:p.z,eye:h.eye,slot:p.gear.slot,serial:p.gear.serial,edges:p.edges,handAt:p.handAt});
 }
 if(!people.length)return null;
 const enemies=capturePoses(w.enemies,nav);
 if(!enemies)return null;
 const ship=nav.ship?.();
 if(nav.map===5&&!ship)return null;
 return {w,nav,grid:nav.grid,revision:nav.grid.revision,stamp,tick,owner:c.owner,seed:w.seed,
  heat:c.heat,reset:c.reset,wave:w.wave,frame:w.frame,enemies,people,
  water:ship&&[ship.sink,ship.roll,ship.pitch,ship.flood,ship.lounge,ship.loungeDepth,ship.breach]};
}
function unchanged(b,c,stamp,ship){
 const nav=c.nav,w=c.world,water=b.water;
 return b.w===w&&b.seed===w.seed&&b.wave===w.wave&&b.owner===c.owner&&b.heat===c.heat&&b.reset===c.reset&&
  b.nav===nav&&b.grid===nav.grid&&b.revision===nav.grid.revision&&b.stamp===stamp&&
  (!water?!ship:ship&&water[0]===ship.sink&&water[1]===ship.roll&&water[2]===ship.pitch&&
   water[3]===ship.flood&&water[4]===ship.lounge&&water[5]===ship.loungeDepth&&water[6]===ship.breach);
}
export function previousShot(c,hands,tick,p,input){
 const old=c.priorSight,last=c.lastSight,w=c.world,nav=c.nav;
 if(!old||!last||!c.isHost||c.source!==c.owner||w.phase!=='playing'||!input.pressed||input.pair||
    input.use||input.reload||input.swap||input.slot>=0||w.frame!==old.frame+2||last.frame!==old.frame+1||
    !(tick>last.tick&&last.tick>old.tick))return null;
 // At 15 Hz a writer finishes two steps, then one, then one. Only
 // that final pose may span two four-tick polls. The shot still
 // reviews one stride and the trigger must still be fresh.
 if(tick-old.tick>6&&!(old.batch===true&&tick-last.tick<=4&&last.tick-old.tick<=4))return null;
 const h=hands.find(a=>a.id===p.id);
 if(!(h?.sight>1)||!Number.isInteger(h.sight)||!crewMember(c,p,h,tick)||h.joined>old.tick||h.edges!==p.edges||
    h.sight!==sightTag(h,c.owner,old.frame,h.stamp))return null;
 const stamp=cover(nav),ship=nav.ship?.();
 if(!stamp)return null;
 for(const b of [old,last]){
  if(!unchanged(b,c,stamp,ship))return null;
  const q=b.people.find(a=>a.id===p.id);
  if(!q||q.seat!==p.seat||q.joined!==h.joined||q.visitor!==h.visitor||q.respawn!==p.respawn||
     q.slot!==p.gear.slot||q.serial+1!==p.gear.serial||!q.handAt||h.stamp<=q.handAt||
     ((h.edges-q.edges)&255)!==1||(h.edges^q.edges)>>>8||
     Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.12||Math.abs(q.eye-h.eye)>.12)return null;
 }
 return {steps:1,enemies:old.enemies,trace:(...args)=>nav.trace(...args),
  continuous:(a,b)=>continuous(nav,a,b)};
}

// Private, device-side run history. None of this goes into sight history,
// a crew checkpoint or the account's four existing best-round fields.
const empty={crushKills:0,headshotStreak:0,round10Ticks:0};
const records=new Map();
let profile,retryAt=0;
const clock=()=>typeof time==='undefined'?0:time.now;
const valid=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff;
const validBests=v=>v&&valid(v.crushKills)&&valid(v.headshotStreak)&&valid(v.round10Ticks);
function better(a,b){
 const crushKills=Math.max(a.crushKills,b.crushKills);
 const headshotStreak=Math.max(a.headshotStreak,b.headshotStreak);
 const round10Ticks=a.round10Ticks&&b.round10Ticks?Math.min(a.round10Ticks,b.round10Ticks):a.round10Ticks||b.round10Ticks;
 if(crushKills===a.crushKills&&headshotStreak===a.headshotStreak&&round10Ticks===a.round10Ticks)return a;
 return {crushKills,headshotStreak,round10Ticks};
}
function restore(raw){
 if(raw==null||raw==='')return empty;
 if(typeof raw!=='string'||raw.length>256)return;
 const v=JSON.parse(raw);
 if(validBests(v)&&Object.keys(v).length===3)return v;
}
// A retry can reach its own result before the first read or write comes
// back. Merge into the latest ticket, and serialize writes per map/mode.
async function sync(row){
 if(!row.key||row.busy||typeof storage==='undefined')return;
 row.busy=true;
 try{
  if(!row.saved){
   const saved=restore(await storage.read(row.key));
   if(!saved)throw Error('Unreadable run history');
   row.saved=saved;
   const t=row.ticket;
   // Our own successful write can come back after a lost reply. Keep
   // the comparison with the previous run intact.
   if(row.writer!==t)t.prior=better(t.prior,saved);
   row.writer=null;
   t.best=better(saved,t.best);
  }
  while(row.saved!==row.ticket.best){
   row.writer=row.ticket;
   const best=row.writer.best;
   await storage.write(row.key,JSON.stringify(best));
   row.saved=best;row.writer=null;
  }
 }catch{
  // Read before retrying a lost acknowledgement. Never overwrite an
  // unknown or damaged record with the current session's lower values.
  row.saved=null;
  retryAt=clock()+5;
 }finally{row.busy=false;}
}
export function newBests(map,team){
 const player=typeof me==='undefined'?null:me;
 const id=player?.guest?'guest':player?.name?'player.'+player.name:'';
 if(profile!==id){records.clear();profile=id;retryAt=0;}
 const field=map+(team?'.crew':'.solo');
 let row=records.get(field);
 if(!row){
  row={key:id&&'aftershock.zombies.feats.v1.'+field+'.'+id};
  records.set(field,row);
 }
 const prior=row.ticket?.best||empty;
 row.ticket={row,prior,best:prior};
 if(!row.saved)sync(row);
 return row.ticket;
}
export function recordBests(ticket,values){
 if(ticket!==ticket.row.ticket||!validBests(values))return;
 const best=better(ticket.best,values);
 if(ticket.best===best)return;
 ticket.best=best;
 sync(ticket.row);
}
export function retryBests(){
 if(!retryAt)return;
 const wait=retryAt-clock();
 if(wait>0&&wait<=5)return;
 retryAt=0;
 for(const row of records.values())if(!row.saved)sync(row);
}
