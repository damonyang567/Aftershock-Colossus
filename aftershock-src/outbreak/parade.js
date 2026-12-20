// Outbreak — Last Light v3. The solo lantern race opens after each
// Guard from R11. Simulation owns the debit and mint reward. The HUD
// and scene read the same source state through the navigation object.
import {lanternParade,paradeSites} from './sourceParade.js';
import {formation} from './encounters.js';
import {powerRequest} from './power.js';
const rooms=new WeakMap(),sounds=new WeakMap(),kinds=['walker','sprinter','','','','burnt'];
const can=(w,nav)=>nav?.solo&&(nav.map===2||nav.map===5)&&w.players.length===1&&
 (w.phase==='playing'||w.phase==='break')&&!w.runStats?.coop&&!w.runStats?.demo&&!w.bot&&!w.benchmark;
const wave=w=>w.wave-(w.phase==='break'?1:0);
function spot(r,a,out){
 const x=a[0],z=a[1],y=r.nav.floor(x,r.level,z);
 if(y==null||!(Math.abs(y-r.level)<.5))return null;
 const q=out||{};
 q.x=x;q.y=y;q.z=z;
 return r.nav.inPool?.(q)?null:q;
}
// The mint ring, the player and every pursuer share one moving goal.
// Sample its support once per step, even if this section of deck is gone.
// The ray from each actor still has to clear that actor's own cover.
function headAt(r,b){
 if(r.headFrame!==r.frame){
  r.headFrame=r.frame;
  r.leader=spot(r,b,r.head);
 }
 return r.leader;
}
function visible(r,a,b){
 const q=headAt(r,b);
 return !!q&&Math.abs(a.y-q.y)<1.1&&r.nav.clear(a,q)&&
  (a!==r.p||r.nav.supported(a));
}
function at(r,p,a){
 const q=spot(r,a),nav=r.nav;
 return !!q&&r.valid&&Math.abs(p.y-q.y)<.48&&nav.supported(p)&&
  !nav.inPool?.(p)&&nav.clear(p,q);
}
function safe(r,s){
 const a=spot(r,s.p),b=spot(r,s.end),c=spot(r,s.other),nav=r.nav;
 return !!(a&&b&&c&&nav.connected(a,b)&&nav.connected(a,c));
}
function create(w,p,nav){
 const g={p:[0,0],items:{},quest:{},world:{},nav:{},rainCheck:{},noticeTime:0};
 const r={g,nav,s:w.parade,level:nav.map===5?44:0,stands:paradeSites(nav.map),frame:w.frame,
   seed:w.seed,id:p.id,rotation:(w.seed>>>0)%3,fx:[],serial:0,actor:{p:[0,0]},
   head:{},headFrame:-1,runners:0,nearest:Infinity};
 const cue=(kind,n=0,resolved=false)=>{
  // A mint join can land precisely on a march beat. Let the player's
  // higher answering note own that beat instead of stacking two chimes.
  const last=r.fx[r.fx.length-1];
  if(kind==='reply'&&last?.frame===r.frame&&last.kind==='reply'&&last.n===988)return;
  if(r.fx.length>=6)r.fx.shift();
  r.fx.push({frame:r.frame,serial:++r.serial,kind,n,resolved});
 };
 r.cue=cue;
 g.nav.visible=(a,b)=>visible(r,a===g.p?r.p:r.body,b);
 g.atBanner=s=>at(r,r.p,s.p);
 g.atArch=s=>at(r,r.p,s.end);
 g.parade=lanternParade(g,g.world,{post:cue,powerReply:(hz,last)=>cue('reply',hz,last)},r.stands);
 rooms.set(nav,r);sounds.set(w,r);return r;
}
function current(w,p,nav,fresh=true){
 if(!w?.parade||!can(w,nav)||!p||p.id!==w.players[0].id)return null;
 let r=rooms.get(nav);
 if(!r||r.s!==w.parade||r.id!==p.id||r.seed!==w.seed||w.frame<r.frame)r=create(w,p,nav);
 const g=r.g;
 if(w.frame!==r.frame)g.noticeTime=Math.max(0,g.noticeTime-(w.frame-r.frame)*.05);
 r.p=p;r.frame=w.frame;r.valid=fresh&&!p.away&&!p.flightOwner&&!p.bloomTicks&&p.hp>0;
 g.time=w.frame*.05;g.state=w.phase==='playing'?'wave':'break';g.wave=wave(w);
 g.runStats=w.runStats??={};
 if(nav.rushHour||w.rushHour)g.runStats.rushHour=true;
 g.guardPrize=Math.fround(w.time)<Math.fround(w.guardPrize||0);
 g.health=p.hp;g.points=p.points;g.downTime=!r.valid;
 g.p[0]=p.x;g.p[1]=p.z;g.yaw=w.yaw||0;
 g.pending=w.left;g.zombiesAlive=w.enemies.length;
 g.ride=!!(p.flightOwner||p.gear?.edgeMaskHi||nav.inPool?.(p));
 g.cycle=p.gear?.cycle;g.stumble=!!p.bloomTicks;g.melee=p.knifeUntil>w.time;
 g.nearPost=p.gear?.post;g.items.stasisReady=g.time+(p.fields&255)*.05;
 const stage=w.firstLight?.stage;
 g.quest.firstLight=stage&&stage!=='idle'&&stage!=='preview';
 g.quest.recording=w.lastCall?.stage==='record'&&w.lastCall.active;
 g.rainCheck.active=!!w.rain?.left;
 if(!r.ready){
  r.ready=true;
  if(r.s.round)g.parade.restore(r.s,r.rotation,w.paradeFrame,w.paradeWave);
 }
 return r;
}
function archGoal(r,race){
 if(!race)return null;
 // At late rounds subtracting two long-running clocks can leave a
 // fraction above an exact tenth. Use the ticket's 20 Hz age so the
 // compass and the prompt change together every other tick.
 const lane=race.lane,left=lane.seconds*20-r.s.age,tenths=Math.ceil(left/2);
 const q=r.goal??={p:{}};
 if(!spot(r,lane.end,q.p))return null;
 if(r.finish!==lane||r.tenths!==tenths){
  r.finish=lane;r.tenths=tenths;
  q.text=lane.name+' arch · '+(tenths/10).toFixed(1)+'s';
 }
 q.color=left<40?warning:lane.color;
 return q;
}
function write(w,r){
 const api=r.g.parade,s=w.parade;
 api.snapshot(s);w.paradeFrame=w.frame;w.paradeWave=r.g.wave;
 // A break finish can put the fourth march in the next Guard round.
 // The source retires that prize when play resumes. The new ticket is
 // already live during the break and cannot inherit the old march clock.
 if(api.prize&&s.phase!==3){
  s.joined=s.late=0;
  if(s.phase===1)s.side=s.age=0;
 }
 const nav=r.nav;
 nav.paradeGoal=archGoal(r,api.race);
 nav.paradeHead=api.pass?headAt(r,api.pass.head):null;
 w.paradePass=!!nav.paradeHead;
}
export function paradeClear(w,nav){
 if(w.wave<12||w.phase!=='break'||!can(w,nav)||!nav.floor||!nav.connected)return;
 const plan=formation(w.wave-1,w.seed);
 if(!plan.heavy||w.parade?.round===w.wave)return;
 w.parade??={wins:[0,0],gold:[0,0]};
 const r=current(w,w.players[0],nav),g=r.g;
 g.plan=plan;
 g.parade.clear(r.rotation);
 g.parade.update();write(w,r);
}
export function paradeStep(w,nav,active,hands,commit){
 if(!w.parade||!can(w,nav)){
  if(nav)nav.paradeHead=nav.paradeGoal=null;
  w.paradePass=false;
  if(w.players.length>1)delete w.parade;
  return;
 }
 // Finished parades only need the permanent festoons until the next
 // Guard. Preserve their snapshot without rewriting it at 20 Hz.
 const prior=rooms.get(nav);
 if(w.parade.phase===0&&prior?.s===w.parade&&prior.seed===w.seed&&
    prior.frame<=w.frame&&!prior.g.noticeTime)return;
 const p=active[0]?.[0],h=hands[0];
 const fresh=!!p&&!!h&&!h.stale&&!h.unconfirmed&&h.id===p.id&&h.seat===p.seat&&(h.respawn||0)===p.respawn;
 const r=current(w,p,nav,fresh);if(!r)return;
 const g=r.g,api=g.parade,phase=w.parade.phase,joined=w.parade.joined;
 const last=api.pass,count=r.runners;
 r.lastRunner=r.closest;r.closest=null;r.runners=0;r.nearest=Infinity;
 api.update();
 if(phase===1&&!api.offer&&!api.race)g.noticeTime=0;
 if(g.health>p.hp)p.hp=g.health;
 if(g.items.stasisReady<=g.time&&(p.fields&255))p.fields=(p.fields&0xffffff00)>>>0;
 write(w,r);
 if(r.loose){
  r.loose=w.frame<r.looseUntil&&w.phase==='playing'&&r.valid?nearestFree(w,r,r.released):null;
  if(!r.loose)r.released=null;
 }
 // No hunt callback runs when the heart vanishes. Keep the last beat's
 // actual followers so a headshot can hand the arrow to the next runner.
 if(!w.paradePass&&last&&r.lastRunner){
  const group=!api.pass&&last.drawn;
  if(group)group.length=count;
  breakAway(w,r,last,group||[r.lastRunner]);
 }
 if(phase!==w.parade.phase||joined!==w.parade.joined)commit?.();
}
export function paradeChoice(w,p,nav){
 const r=w?.parade?.phase===1&&current(w,p,nav);
 return r?.g?.parade.target()?4:0;
}
// Rebuilding windows shares the ordinary unsigned 4. A paid race
// requires this banner's side, round and Use edge. A late packet cannot
// turn a free repair into a race, or a North quote into a South debit.
function ticket(w,p,nav){
 if(w?.parade?.phase!==1||w.phase!=='playing')return null;
 const r=current(w,p,nav);
 if(!r||r.g.guardPrize)return null;
 const api=r.g.parade,t=api.target();
 if(!t)return null;
 const lane=api.offer.find(s=>s.p===t.p);
 return lane?{r,t,lane,token:2*(w.wave%126)+lane.passes}:null;
}
export function paradeToken(w,p,nav){
 const offer=ticket(w,p,nav);
 // An unaffordable quote must not become a purchase on a kill in transit.
 return offer&&p.points>=offer.lane.price?offer.token:0;
}
export function useParade(w,p,nav,input){
 if(!input?.usePressed||input.choice!==4||input.keep||input.viewed!==-1||input.knife||
    input.stale||input.unconfirmed)return false;
 const offer=ticket(w,p,nav);
 if(!offer||input.paradeTag!==powerRequest(offer.token,p.edges))return false;
 const {r,t,lane}=offer,g=r.g;
 if(g.points>=lane.price&&!safe(r,lane)){
  r.blocked=lane;g.notice='LANTERN PARADE · ROUTE BLOCKED\nNO POINTS SPENT';g.noticeTime=1.6;return false;
 }
 t.use();
 if(!g.parade.race)return false;
 p.points=g.points;write(w,r);return true;
}
function nearestFree(w,r,group){
 const p=r.p;
 let best=13**2,lead=null,count=0;
 for(const e of group){
  if(e.hp<=0||e.dead||e.crawl||e.entry||e.action>=10||e.falling||e.iceTicks||
     e.vx||e.vz||!w.enemies.includes(e))continue;
  const d=(e.x-p.x)**2+(e.y-p.y)**2+(e.z-p.z)**2;
  if(d>=13**2)continue;
  count++;
  // At biting distance two shoulders can trade places every step.
  // Keep the bearing steady until the other runner is clearly nearer.
  const score=e===r.loose?d-.64:d;
  if(score<best&&(e===r.loose||r.nav.clear(e,p))){lead=e;best=score;}
 }
 r.incoming=count;
 return lead;
}
function breakAway(w,r,pass,group){
 if(w.phase!=='playing'||!r.valid||r.looseUntil>w.frame)return;
 const lead=nearestFree(w,r,group);
 if(!lead)return;
 r.loose=lead;r.released=group;r.looseUntil=w.frame+20;
 if(!pass.warned)r.cue('release');
}
export function paradeLure(w,e,d,nav){
 if(!w.paradePass||!nav.solo||!nav.paradeHead||e.crawl||e.lunge||e.entry||e.action>=10||e.hp<=0||
    e.falling||e.windup||e.iceTicks||e.vx||e.vz||!kinds[e.kind])return null;
 const r=rooms.get(nav),pass=r?.g.parade.pass;
 if(!pass||r.s!==w.parade||r.frame!==w.frame)return null;
 // An arrival can consume the last pending slot between marching and hunting.
 r.g.pending=w.left;
 const a=r.actor;
 a.p[0]=e.x;a.p[1]=e.z;a.kind=kinds[e.kind];a.crossing=e.crossing;r.body=e;
 if(!r.g.parade.follow(a,d,w.enemies,.05)){
  // The final pair, a turn out of sight and contact can all end a
  // diversion earlier than the march. Track the actual nearest runner.
  if(e===r.lastRunner)breakAway(w,r,pass,[e]);
  return null;
 }
 if(r.loose===e)r.loose=r.released=null;
 // Count only runners the original follow test actually turned. A Runner
 // Parade borrows the live pack, so it spends no additional actor slots.
 if(e.kind&&d<21){
  r.runners++;
  if(d<r.nearest){r.nearest=d;r.closest=e;}
  if(pass.left<=1.25){
   (pass.drawn??=[])[r.runners-1]=e;
   // Burnt packs get the two tightening contacts from undertowSound.
   // Phase-lock to the actual pass, even across a skipped display frame.
   const beat=e.kind!==5||pass.left>.8?1:pass.left>.36?2:3;
   if(beat>(pass.warned||0)){pass.warned=beat;r.cue('release',beat-1);}
  }else if(!pass.called){
   pass.called=true;r.cue('runners');
  }
 }
 return nav.paradeHead;
}
export function paradeView(w,p,nav){
 if(!w?.parade||!can(w,nav)||!p?.hp||p.away||p.flightOwner||p.bloomTicks)return null;
 const r=rooms.get(nav);
 return r?.s===w.parade&&r.seed===w.seed&&r.id===p.id&&r.frame<=w.frame?r:null;
}
// Use the same eight camera-relative sectors as Outbreak's wayfinder.
// On top of the heart, point along its course, including South's return.
const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
const sides=['Ahead','Front right','On your right','Back right','Behind you','Back left','On your left','Front left'];
const sector=(w,x,z)=>Math.round((Math.atan2(x,-z)+(w.yaw||0))*4/Math.PI)&7;
const bearing=(w,x,z)=>arrows[sector(w,x,z)];
const warning='#ff816c',mint='#53ffcb';
function racePrompt(w,p,q,race,mini){
 const {lane:s,left}=race,progress=left/s.seconds;
 if(!q)return {title:'Arch blocked · '+Math.ceil(left)+'s',note:'Find solid ground at the arch',
  tone:warning,progress,urgent:true};
 const x=q.p.x-p.x,z=q.p.z-p.z,dist=Math.round(Math.hypot(x,z));
 // Project onto the ribbon so running sideways never builds a lead.
 const toGo=(x*(s.end[0]-s.p[0])+z*(s.end[1]-s.p[1]))/s.length;
 const lead=Math.round(s.length*progress-toGo);
 const gap=lead===0?'Level with spark':Math.abs(lead)+'m '+(lead>0?'ahead':'behind');
 const title=bearing(w,x,z)+' '+q.text+' · '+dist+'m';
 return {title,note:mini?gap:'Sprint to the arch · '+gap,tone:lead<0?warning:q.color,progress,urgent:true};
}
function marchPrompt(w,p,r,pass,mini,receipt){
 const progress=pass.step||0,pack=r.runners>0;
 if(pack&&pass.left<=1.25){
  const dir=bearing(w,r.closest.x-p.x,r.closest.z-p.z),meters=Math.round(r.nearest);
  return {title:'Lure ending · '+(Math.ceil(pass.left*10)/10).toFixed(1)+'s',
   note:dir+' '+meters+'m · '+r.runners+(r.runners===1?' runner':' runners'),tone:warning,
   progress:pass.left/1.25,urgent:true};
 }
 const head=r.leader;
 if(pass.joinable&&head&&(progress||pass.left>=1.25)){
  const x=head.x-p.x,z=head.z-p.z,range=Math.hypot(x,z);
  if(range<12){
   const s=pass.lane,sign=pass.index?1:-1;
   const way=range>3.8?bearing(w,x,z):bearing(w,sign*(s.end[0]-s.p[0]),sign*(s.end[1]-s.p[1]));
   const title=receipt||way+' '+(range>3.8?'Catch the mint heart':'Run with the heart');
   const hp=Math.min(30,100-p.hp),bonus=hp>0?'+'+hp+' HP':'Reset Stasis';
   // The return run and a pack can occupy the same callout. Keep the
   // heart's arrow and progress bar while identifying the actual threat.
   if(pack&&!receipt&&progress){
    return {title:way+' Keep pace · '+Math.floor(progress*100)+'%',tone:mint,progress,urgent:true,
     note:'Runner Parade · '+r.runners+' drawn · '+bonus};
   }
   const note=progress?way+' Keep pace · '+Math.floor(progress*100)+'% · '+bonus:
    receipt?way+' Sprint back · '+bonus+(hp>0&&!mini?' · Stasis':''):
    (mini?'6m · 1.25s':'Stay inside for 6m · 1.25s')+' · '+bonus;
   return {title,note,tone:mint,progress,urgent:true};
  }
 }
 if(pack&&!receipt){
  const dir=bearing(w,r.closest.x-p.x,r.closest.z-p.z);
  return {title:'Runner Parade · '+r.runners+' drawn',note:dir+' '+Math.round(r.nearest)+'m · Still lethal up close',
   tone:pass.lane.color,urgent:r.nearest<5};
 }
 return null;
}
export function paradePrompt(w,p,nav,use,mini){
 const r=paradeView(w,p,nav);
 if(!r)return null;
 const g=r.g,api=g.parade;
 if(api.race)return racePrompt(w,p,nav.paradeGoal,api.race,mini);
 if(g.noticeTime>0&&g.notice!==r.text){
  r.text=g.notice;r.lines=g.notice.split('\n');
  r.short=null;
  // Keep both live directions and prices in the narrow touch callout.
  // The banner itself shows its pass count and sprint time.
  const offer=api.offer;
  if(offer&&r.lines[0].startsWith('LANTERN PARADE · R'+r.s.round+' · ')){
   const [n,s]=offer,next=n.next?n:s.next?s:null;
   const title=(next?next.name+' for streak '+next.next:'Lantern Parade')+' · R'+n.round;
   const note=bearing(w,n.p[0]-p.x,n.p[1]-p.z)+' North '+n.cost+' · '+
    bearing(w,s.p[0]-p.x,s.p[1]-p.z)+' South '+s.cost;
   r.short=[title,note];
  }
 }
 const msg=g.noticeTime>0?(mini&&r.short||r.lines):null;
 const t=api.target();
 if(t){
  const s=api.offer.find(a=>a.p===t.p),ready=g.state==='wave'&&!g.guardPrize;
  const cost=s.price-p.points,canPay=ready&&cost<=0;
  const blocked=msg&&r.blocked===s&&msg[0].includes('BLOCKED');
  const title=(canPay?use+'   ':'')+s.name+' · '+s.cost+' pts · '+s.seconds+'s';
  const note=!ready?g.state==='break'?'Opens round '+s.round:'Wait for Guard shield':
   blocked?'Route blocked · No points spent':cost>0?'Need '+cost.toLocaleString('en-US')+' more pts':
   (mini?'Race · ':'Beat the spark · ')+s.passes+'× lure/wave'+(s.next?' · Streak '+s.next:'');
  return {title,note,tone:blocked?warning:s.color,progress:0,urgent:true,enable:canPay,caption:'RACE'};
 }
 const pass=api.pass;
 const e=r.loose;
 if(e&&w.phase==='playing'&&w.frame<r.looseUntil&&e.hp>0&&!e.iceTicks&&!e.falling&&!e.dead){
  const x=e.x-p.x,z=e.z-p.z,i=sector(w,x,z);
  return {title:r.incoming>1?'Pack broke away':'Runner broke away',note:arrows[i]+' '+sides[i]+' · '+Math.round(Math.hypot(x,z))+'m',
   tone:warning,urgent:true};
 }
 if(pass&&nav.paradeHead&&(!msg||g.notice===api.prize.receipt||pass.warned)){
  const prompt=marchPrompt(w,p,r,pass,mini,msg?.[0]);
  if(prompt)return prompt;
 }
 if(msg)return {title:msg[0],note:msg[1]||'',tone:msg[0].includes('LOST')?warning:'#ffda79',urgent:true};
 return null;
}
export function paradeCues(w,p){
 if(!w?.parade||w.phase==='lost'||w.players.length!==1||!p?.hp||p.away||p.flightOwner||p.bloomTicks)return null;
 const r=sounds.get(w);
 return r?.s===w.parade&&r.id===p.id&&r.seed===w.seed?r.fx:null;
}
