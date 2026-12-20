import {phrases,tactical,threat,bloater,brute,guard,ammo} from './teamCallouts.js';
import {rescueTarget} from './rescue.js';
import {bleedSteps} from './crewReady.js';
// Fixed callouts travel only to other survivors of this run.
// Names come from Spawn's own seat and appear as text, never as styles.
const hand='outbreak/control';
function clean(name){
 return Array.from(String(name||'').replace(/[\x00-\x1f\x7f-\x9f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g,'').trim()).slice(0,18).join('');
}
export function shortName(t,p){
 return t?.names.get(p.id)||'Player '+(Math.round(Math.log2(p.mark||1))+1);
}
export function phrase(w,p,nav,door){
 if(!p.hp)return 4;
 const ally=rescueTarget(w,p,nav);
 if(ally&&!ally.flightOwner)return 5;
 if(door)return 3;
 const call=tactical(w,p,nav);
 if(call)return call;
 if(p.hp<35)return 2;
 return w.enemies.some(e=>e.hp>0&&!e.dead&&!e.entry&&!(e.action>=10)&&Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z)<9)?1:0;
}
// Preserve the original 29-bit dates and all six codes. Low bits 000
// were invalid on older pages, so they silently ignore the extension.
// The extended clock still has 26 bits, with the same 288-tick lease.
function packet(tick,code){
 return code<6?((tick<<3)|(code+1))>>>0:((tick<<6)|((code-5)<<3))>>>0;
}
function chime(t,w,tick,kind){
 if(t.cue&&tick-t.cue.tick<33&&(kind!=='down'||t.cue.kind==='down'))return;
 t.cue={kind,frame:w.frame,tick};
}
function deliver(t,w,p,h,tick){
 const signal=h.signal>>>0,tag=signal&7,sub=(signal>>>3)&7;
 const code=tag?tag-1:5+sub;
 const ago=tag?(tick-(signal>>>3))&0x1fffffff:(tick-(signal>>>6))&0x3ffffff;
 if(!signal||tag===7||!tag&&!sub||code>=phrases.length||ago>288||tick-ago<h.joined||tick-ago<h.stamp-288)return;
 const prior=t.seen.get(p.id),stamp=tick-ago;
 // Ignore a repeated packet, older ledger, or burst of controls.
 if(prior!==undefined&&stamp-prior<33)return;
 const name=p.id===w.localId?'You':shortName(t,p);
 // Do not pin a vanished drop, or send helpers after a player who is
 // already standing again. A ping is a report, never a live enemy track.
 if(code===4&&!bleedSteps(w,p))return;
 const pin=code===ammo?w.pickups?.find(a=>a.kind===1&&a.until>w.time&&Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)<9):p;
 if(!pin)return;
 t.seen.set(p.id,stamp);
 const priorLine=t.lines.findIndex(m=>m.id===p.id&&m.code===code);
 if(priorLine>=0)t.lines.splice(priorLine,1);
 t.lines.push({id:p.id,name,text:phrases[code],code,x:pin.x,y:pin.y,z:pin.z,at:stamp/60,mark:p.mark,drop:code===ammo?pin.id:null});
 if(t.lines.length>3){
  const ordinary=t.lines.findIndex(m=>m.code!==4&&m.code!==5);
  t.lines.splice(ordinary<0?0:ordinary,1);
 }
 if(ago<22&&p.id!==t.id)chime(t,w,tick,code===4?'down':'ping');
}

// Like Outbreak's coop/teamLight.cues, each screen observes the same
// confirmed transitions. No second writer, countdown or radar pin. The
// host mutates rows in place, so retain only the previous scalar values.
function observe(t,w,tick){
 const last=t.watch??={frame:-1,rows:[],unlocks:0,alerts:[],event:0};
 if(last.frame===w.frame)return;
 const fresh=last.frame>=0&&w.frame>last.frame&&w.frame-last.frame<=20&&tick-last.tick<=90;
 if(!fresh){t.calls.length=0;t.cue=null;}
 const bits=(w.cuts||0)|(w.powerOn?4:0)|(w.garageOpen?8:0),opened=bits&~last.unlocks;
 last.unlocks|=bits;
 function announce(kind,text,who,life=3.2,hazard=0){
  const at=tick/60,name=who?who.id===t.id?'You':shortName(t,who):'CREW';
  const i=t.calls.findIndex(a=>a.kind===kind&&a.id===who?.id);
  if(i>=0)t.calls.splice(i,1);
  t.calls.push({kind,name,id:who?.id,mark:who?.mark,text,at,until:at+life,hazard});
  if(t.calls.length>3)t.calls.shift();
 }
 if(fresh&&opened){
  if(opened&3)announce('gate',(bits&3)===3?'Garden Loop complete!':bits&1?'North Cut open!':'South Cut open!');
  if(opened&8)announce('garage','Coil unlocked!');
  if(opened&4)announce('power','Power on! Lights up!');
  // The power switch already plays the original full breaker chord.
  else chime(t,w,tick,'gate');
 }
 for(const q of w.players){
  if(q.away||q.flightOwner)continue;
  const row=last.rows[Math.log2(q.mark)]??={},g=q.gear,slot=g?.slot,down=bleedSteps(w,q)>0;
  const same=fresh&&row.frame===last.frame&&row.id===q.id;
  if(same){
   if(down&&!row.down&&q.id!==t.id)chime(t,w,tick,'down');
   if(q.hp>0&&row.down&&row.helper&&q.respawn===row.birth+1&&
      w.players.some(u=>u.id===row.helper&&!u.away&&u.rescueHelp>0)){
    announce('rescue',row.helper===t.id?'Saved! Teamwork · 7s':'Back up!',q,2.3);
    chime(t,w,tick,'save');
   }
   if(q.hp>0&&row.cycle&&!g?.cycle&&row.printBirth===q.respawn&&row.slot===slot&&
      row.gun===g?.['g'+slot]&&row.tier+1===g?.['t'+slot]){
    announce('print','Vesper ready!  T'+(row.tier+1),q);
   }
  }
  if(g?.cycle&&(!same||!row.cycle)){
   row.printBirth=q.respawn;row.slot=slot;row.tier=g['t'+slot];row.gun=g['g'+slot];
  }
  row.id=q.id;row.frame=w.frame;row.down=down;row.helper=q.rescuer;row.birth=q.respawn;
  row.cycle=g?.cycle;
 }
 // An ammo purchase is a personal reserve refill. Only a real free
 // ammunition pickup is advertised as loot. Windfalls 4–9 are unrelated.
 if(fresh&&w.event>last.event&&w.phase==='break'){
  for(let i=(w.events?.length||0)-1;i>=0;i--){
   const e=w.events[i];
   if(e.seq<=last.event)break;
   if(e.kind!==113||e.mat!==100)continue;
   const buyer=w.players.find(q=>q.id===e.owner&&!q.away&&!q.flightOwner);
   if(buyer)announce('stock','Full Restock · Reserves',buyer,2.4);
  }
 }
 const box=w.pickups?.find(a=>a.kind===1&&a.until>w.time);
 if(fresh&&box&&box.id!==last.box)announce('drop',phrases[ammo],null,3);
 last.box=box?.id;
 // Only confirmed windups and the Guard's arrival go out automatically.
 // Never expose the coordinates of an unseen enemy. The encounter HUD
 // remains the sole source of timed movement orders.
 let active=0;
 for(const e of w.enemies){
  const code=threat(e);
  if(!code||code===bloater&&e.action!==1||code===brute&&(e.actionArg<0||e.action!==2&&e.action!==3))continue;
  const bit=1<<code;
  if(fresh&&!(last.active&bit)&&!(active&bit)&&!(last.alerts[code]>tick)){
   const text=code===guard?'Crossing Guard incoming!':code===bloater?'Bloater primed!':'Brute charging!';
   announce('danger',text,null,code===guard?2.6:code===bloater?.78:1.25,code);
   last.alerts[code]=tick+300;
  }
  active|=bit;
 }
 last.active=active;last.frame=w.frame;last.tick=tick;last.event=w.event||0;
}
// Only the accepted world can take a teammate off the roster. A late
// control, a new writer or a changed display name is not a departure.
function status(t,crew,w,tick){
 if(!t.members||t.frame!==w.frame){
  const members=t.members??=new Set();
  let last,count=0,active=0;
  for(const u of w.players){
   if(u.id===t.id||u.flightOwner)continue;
   if(!u.away){members.add(u.id);active++;}
   else if(members.delete(u.id)){last=u;count++;}
  }
  // A full room can recycle a row before its away state reaches us.
  // Forget that ID without announcing an ambiguous identity change.
  if(active!==members.size)for(const id of members)
   if(!w.players.some(u=>u.id===id&&!u.away&&!u.flightOwner))members.delete(id);
  if(count&&w.frame>t.frame){
   t.left=count===1?shortName(t,last)+' left':count+' teammates left';
   t.departed=last.id;t.until=tick+180;t.next=0;
  }
  if(members.has(t.departed)||w.frame<t.frame)t.left='';
  t.frame=w.frame;
 }
 // teamMatch.waiting and teamHud use a 2.4 second warning. The room
 // clock still moves when the simulation is waiting for a checked save.
 const lastRead=crew.feedbackAt??Math.max(crew.joined,crew.received);
 t.status=!crew.isHost&&crew.source&&tick-lastRead>144?'Waiting for host…':
  tick<t.until?t.left:'';
}
export function teamSignals(s,crew,w,p,tick,a,pad){
 if(crew.solo||!p||p.away||p.flightOwner||w.phase==='lost'||!s.zTeam&&!w.players.some(u=>u.id!==p.id&&!u.away&&!u.flightOwner)){
  if(s.zTeam){s.zTeam=null;w.pings=[];w.zCrew=null;}
  return;
 }
 let t=s.zTeam;
 if(!t?.calls||t.heat!==crew.heat||t.reset!==crew.reset||t.id!==p.id||t.seed!==w.seed||t.owner!==crew.owner){
  t=s.zTeam={heat:crew.heat,reset:crew.reset,owner:crew.owner,id:p.id,seed:w.seed,lines:[],calls:[],names:new Map(),seen:new Map(),next:0,sendAt:0};
 }
 status(t,crew,w,tick);
 if(!t.members.size){
  t.lines.length=t.calls.length=0;t.watch=t.cue=null;t.touchPress=t.held=false;w.pings=t.lines;w.zCrew=null;
  if(!t.status)s.zTeam=null;
  return;
 }
 observe(t,w,tick);
 const h=crew.control?.[hand],key=s.zPad?pad.Left:a.other;
 const enabled=!s.zExit&&!s.syncing&&!s.pendingReset&&!s.hidden&&!s.loading;
 if(enabled&&(p.hp>0||bleedSteps(w,p))&&h&&h.seat===p.seat&&tick>=t.sendAt&&(key?.pressed||t.touchPress)){
  // An intentional map call selects the door message. Rescue, low
  // health and nearby danger work without any extra menu selection.
  const local=crew.nav?.interaction;
  const code=phrase(w,local?.player===p?local.point:p,crew.nav,s.zChartHeld||a.train?.held||pad.Back?.held);
  h.signal=packet(tick,code);
  t.sendAt=tick+36;deliver(t,w,p,h,tick);
 }
 t.touchPress=false;
 t.held=!!(key?.held&&enabled);
 w.pings=t.lines;w.zCrew=t;
 if(tick<t.next)return;
 t.next=tick+5;
 for(const one of having(hand)){
  const u=one[hand];
  if(!u||u===h||!u.visitor||u.retired||u.heat!==crew.heat||u.reset!==crew.reset||
       !u.stamp||tick-u.stamp>=105||u.stamp>tick+18)continue;
  const peer=w.players.find(o=>o.id===u.id&&o.seat===u.seat&&!o.away&&!o.flightOwner);
  if(!peer)continue;
  const name=clean(u.visitor?.name);
  if(name)t.names.set(peer.id,name);
  deliver(t,w,peer,u,tick);
 }
 for(let i=t.lines.length-1;i>=0;i--){
  const msg=t.lines[i];
  const u=w.players.find(q=>q.id===msg.id&&!q.away&&!q.flightOwner);
  if(tick/60-msg.at>4.8||!u||msg.code===4&&!bleedSteps(w,u)||
     msg.code===5&&!w.players.some(q=>q.id!==msg.id&&bleedSteps(w,q))||
     msg.code===ammo&&!w.pickups?.some(a=>a.id===msg.drop&&a.kind===1&&a.until>w.time))t.lines.splice(i,1);
 }
 for(let i=t.calls.length-1;i>=0;i--){
  const m=t.calls[i];
  if(tick/60>=m.until||m.kind==='drop'&&t.watch.box==null||m.hazard&&!(t.watch.active&1<<m.hazard)||
     m.id!=null&&m.id!==t.id&&!t.members.has(m.id))t.calls.splice(i,1);
 }
 for(const id of t.names.keys())if(!w.players.some(u=>u.id===id&&!u.away))t.names.delete(id);
 if(t.seen.size>10)for(const id of t.seen.keys())if(!w.players.some(u=>u.id===id&&!u.away))t.seen.delete(id);
}
