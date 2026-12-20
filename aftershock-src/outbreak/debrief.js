// Last Ride Out's wave summary, fed only by this survivor's confirmed
// receipts and the same world that announced the loss.
import {stampStep,retryGoal,newFeats,trackFinishes,rememberEnemies,combatStats,roundProgress} from './results.js';
import {scorecard,multiLabel} from './runReport.js';
import {makeAlbum,displayAlbum,homecoming,awardStyle} from './stampArt.js';
import {newCard,recordRound,retryCards} from '../waveCard.js';
import {retryBests} from './history.js';
import {loadStamps} from './stampBook.js';
import {keyLabel} from '../games/bindings.js';
import {glyph} from '../games/pad.js';
import {write,dress} from '../games/kept.js';
import {commas} from '../games/rounds.js';
import {zombieMap,zombieName} from '../games/entry.js';
const off='display:none;pointer-events:none;';
const pad=n=>String(n).padStart(2,'0');
const count=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
const causes=[
 ['Walker','Keep 2 m clear.'],['Sprinter','Cut back as it closes.'],
 ['Brute','Dodge sideways at the roar.'],['Crawler','Watch your feet.'],
 ['Bloater','Stay 4 m clear of the burst.'],['Burnt Runner','Turn sharply.'],
 ['Crossing Guard','Obey the signal to stun it.']
];
const mode=team=>team?'Co-op':'Solo';
function roundAt(q){
 if((q.victory||q.teamVictory)&&q.victoryRound>0)return count(q.victoryRound);
 // Aftershock increments its wave number as the break begins. The new
 // round only counts once it actually starts.
 return Math.max(1,count(q.wave)-(q.phase==='break'||q.phase==='lost'&&q.nextWave>0?1:0));
}
function receipt(r,e){
 if(e.owner!==r.id)return;
 if(e.kind===131&&Number.isInteger(e.mat)&&e.mat>=4&&e.mat<=9&&!e.predicted&&!e.stowed)r.grabs=(r.grabs||0)+1;
 if(e.kind===109)r.drew=true;
 if(e.kind===111)r.upgrades++;
 if(e.kind===132)r.spent+=300;
 else if(e.kind===108||e.kind===109||e.kind===110||e.kind===111||e.kind===113||e.kind===148){
  if(!Number.isInteger(e.mat)||e.mat<0||e.mat>18000)r.shop=false;
  else r.spent+=e.mat;
 }
}
// A storey can land over several steps, with gun kills between slabs.
// Only the paid tier knows the true streak, including resets on respawn.
function collapseLabel(tier,small){
 return (small?'COLLAPSE':'BUILDING COLLAPSE')+'  ×'+tier+(tier===511?'+':'');
}
function cause(r,q,p){
 if(p.attacker<=0||!(p.hurtAt>=0))return;
 const attacker=q.enemies?.find(e=>e.id===p.attacker);
 if(attacker)r.last=attacker.crawl?3:attacker.kind;
 else if(r.attacker!==p.attacker)r.last=r.types.get(p.attacker);
 r.attacker=p.attacker;r.hurt=p.hurtAt;
}
function best(r,q){
 const n=roundAt(q);
 // Ready can shorten the break. Remember its latest actual deadline
 // so a slow draw that skips the opening tick still gets the right time.
 if(q.wave===10&&q.phase==='break')r.tenDue=Math.round((q.nextWave||0)*20);
 if(n!==r.round||r.phase!==q.phase){
  if(n===10&&q.wave===10&&r.round>0&&r.round<10&&!r.round10Ticks){
   if(r.tenDue>r.frame&&r.tenDue<=q.frame)r.round10Ticks=r.tenDue;
   else if(q.phase==='playing')r.round10Ticks=q.frame;
  }
  r.round=n;r.phase=q.phase;
  // A crew which is still playing cannot be awarded a finished run.
  if(r.ticket&&(!r.team||q.phase==='lost'))recordRound(r.ticket,n);
 }
 return n;
}
// Keep a frozen result or a menu visit from stranding a failed save.
// Only service existing records. Never reconstruct or grant a result here.
function serviceRecords(s){
 const r=s.survivalReport;
 if(!r||r.map!==2&&r.map!==5)return;
 const now=typeof time==='undefined'?0:time.now;
 if(now>=r.serviced&&now-r.serviced<.5)return;
 r.serviced=now;
 loadStamps();retryCards(r.ticket);retryBests();
}
// One native, non-interactive text box for the local player. No draw
// callbacks, polling timers, textures or changes to the reward queue.
let ribbon;
function dismiss(){
 if(!ribbon)return;
 if(ribbon.box.style!==undefined)dress(ribbon.box,off);
 ribbon=null;
}
export function retryResults(s){dismiss();serviceRecords(s);}
// Three placements, three inks and either of the two animation names
// (or none). Long combos only change the words and the expiry.
const ribbonStyles=new Map();
function medalStyle(small,ink,key){
 const placeId=small?canvas.width>=520?1:2:0;
 const id=ink+placeId+key;
 const cached=ribbonStyles.get(id);
 if(cached)return cached;
 const motion=!key?'':'@media (prefers-reduced-motion:no-preference){animation:'+key+' 1.1s ease-out both;}'+
  '@keyframes '+key+'{from{opacity:1;translate:0 3px}10%,75%{opacity:1;translate:0 0}to{opacity:0;translate:0 -4px}}';
 // Keep the compact ribbon left of the four payment rows.
 const place=!small?'left:50%;top:calc(50% + 68px);transform:translate(-50%,-50%) skew(-5deg);':
  (placeId===1?'right:calc(50% + 46px);top:50%;':'right:calc(50% + 8px);top:calc(50% - 62px);')+
  'transform:translateY(-50%) skew(-5deg);max-width:47%;';
 const style='position:absolute;z-index:3501;pointer-events:none;text-align:center;white-space:pre-line;'+place+
  'font:900 '+(small?11:15)+'px/1.3 Arial,sans-serif;letter-spacing:.065em;color:'+ink+';'+
  'padding:3px 8px;text-shadow:0 1px 3px #060c12;background:linear-gradient(90deg,transparent,#091319e8 12% 88%,transparent);'+motion;
 ribbonStyles.set(id,style);
 return style;
}
function celebrate(r,m,collapse){
 if(!m)return;
 const combo=m.combo>=5&&m.combo%5===0&&m.combo!==collapse;
 if(!collapse&&!m.chain&&m.streak<2&&m.multi<2&&!m.rubble&&!m.close&&!combo)return;
 if(typeof spawn==='undefined'||typeof canvas==='undefined'||typeof time==='undefined')return;
 const tags=[],small=canvas.width<660||canvas.height<500,tiny=canvas.width<385;
 if(collapse)tags.push(collapseLabel(collapse,small));
 if(m.chain)tags.push('BLOATER CHAIN  +'+m.chain);
 if(m.streak>=2)tags.push((tiny?'HEADSHOTS':'HEADSHOT STREAK')+'  ×'+m.streak);
 if(!collapse&&m.multi>=2)tags.push(multiLabel(m.multi));
 if(m.rubble)tags.push((tiny?'RUBBLE KILL':'RUBBLE-CRAWLER KILL')+(m.rubble>1?'  ×'+m.rubble:''));
 if(m.close)tags.push('CLOSE CALL');
 if(combo)tags.push(m.combo+'× COMBO');
 const label=tags.length>1?tags[0]+(small?'\n':'    /    ')+tags[1]:tags[0];
 const ink=collapse?'#ffda86':m.chain?'#a1ffd0':m.streak>=2?'#ffae92':'#ffda86';
 const muted=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
 const key=ribbon?.key==='obMedal'?'obMedalNext':'obMedal';
 const style=medalStyle(small,ink,muted?'':key);
 const until=time.now+1.1;
 if(ribbon&&ribbon.box.style!==undefined){
  write(ribbon.box,label);dress(ribbon.box,style);ribbon.box.ends=ribbon.until=until;ribbon.key=key;
 }else ribbon={run:r,until,key,box:spawn({text:label,style,ends:until})};
}
function quiet(s,q,p){
 return !q||!p||p.away||p.hp<=0||s.zExit||s.zGuide||s.hidden||s.loading||s.zChartLock||
  s.zMapTap||s.zChartHeld||s.syncing||s.pendingReset||q.phase==='lost';
}
export function trackRound(s,q,p,team){
 if(ribbon&&(quiet(s,q,p)||time.now>=ribbon.until||ribbon.run!==s.survivalReport||ribbon.run.seed!==q.seed))dismiss();
 if(!q||!p||p.flightOwner||s.syncing||s.pendingReset||s.outbreakNav?.awaitingStart||
    !zombieMap(s.game)||!q.wave||!q.total)return;
 let r=s.survivalReport;
 if(!r||r.seed!==q.seed||r.id!==p.id||r.map!==s.game||r.team!==team||
    r.room!==room.name||q.frame<=1&&r.frame>1){
  r=s.survivalReport={map:s.game,room:room.name,team,id:p.id,seed:q.seed,
   // The account has only town and ship fields. Never write a court
   // result into Meridian's record.
   ticket:s.game===101?null:newCard(s.game,team),types:new Map(),event:0,kills:0,spent:0,frame:-1,
   upgrades:0,grabs:0,bestCollapse:0,head:0,lastFinish:-10,chain:0,peak:0,feats:newFeats(),precise:true,shop:true,full:true,round:0,balance:0,
   phase:'',serial:null,summary:null,result:null,card:null,bests:null,cuts:0,serviced:-1,tenDue:0,round10Ticks:0};
  dismiss();
 }else if(r.frame===q.frame&&r.event===q.event&&r.kills===p.kills&&r.phase===q.phase){
  // HUD frames outnumber simulation steps. Only the frozen loss can
  // need a save retry without another step of its own.
  if(r.result)serviceRecords(s);
  if(r.result||q.phase!=='lost'||r.map===101)return;
 }
 serviceRecords(s);
 // An in-progress room may predate these counters after a live edit.
 if(!r.feats){
  r.feats=newFeats();r.feats.ocean=p.oceanKills||0;r.serial=null;
  if(r.kills)r.feats.partial=true;
 }
 if(r.feats.crushKills==null){r.feats.crushKills=0;if(r.kills)r.feats.partialCrush=true;}
 // An old crew snapshot can briefly reappear during a handoff. Never
 // move the cursors backward and count its kills again on catch-up.
 const rewind=q.frame<r.frame||q.event<r.event||p.kills<r.kills;
 if(rewind){
  if(q.phase!=='lost'||r.result)return;
  r.full=r.precise=false;r.feats=newFeats();r.feats.partial=true;
  r.grabs=r.bestCollapse=r.confirmedPeak=r.round10Ticks=r.tenDue=0;r.frame=q.frame;r.kills=p.kills;r.event=q.event;
 }
 const round=best(r,q);
 if(r.frame===q.frame&&r.event===q.event&&r.kills===p.kills){
  // Bloom expires with a frozen simulation clock. Terminal draws must
  // still finish the book exactly once, just as a live clock would.
  if(q.phase==='lost'&&!r.result)stampStep(r,q,p,round);
  return;
 }
 let gap=false,collapse=0;
 // A late join may lack part of the event ring. Never fill the gap with
 // guessed headshots or purchases, even if the current balance is zero.
 const spent=r.spent,after=r.event,events=q.events;
 let start=events?.length||0;
 if(q.event>after&&start){
  // The ring is ordered. Both consumers only need its new suffix.
  while(start&&events[start-1].seq>after)start--;
  for(let i=start;i<events.length;i++){
   const e=events[i];
   if(e.seq<=r.event||e.seq>q.event)continue;
   if(e.seq!==r.event+1)gap=true;
   // 124 also carries warnings and nonlethal Guard impacts. Match the
   // same 1×, 2× or 4× follow-up payments as the guest's score strip.
   if(e.kind===124&&e.owner===p.id&&!e.predicted&&!e.stowed&&p.kills>r.kills&&
      Number.isInteger(e.tier)&&e.tier>=2&&e.tier<=511&&e.tier<=p.kills&&
      (e.mat===200||e.mat===400||e.mat===800)){
    const tick=Math.round(e.at*20);
    if(tick>=0&&tick<=q.frame){
     r.bestCollapse=Math.max(r.bestCollapse||0,e.tier);
     if(tick>=(q.eventFloor||0)&&q.frame-tick<=12)collapse=e.tier;
    }
   }
   // Gun hits and kills go directly to trackFinishes below.
   if(e.kind>=108&&e.kind!==124)receipt(r,e);
   r.event=e.seq;
  }
 }
 if(q.event!==r.event)gap=true;
 if(gap){r.full=false;r.event=Math.max(r.event,q.event);}
 if(r.balance-p.points>r.spent-spent)r.shop=false;
 if(p.kills>r.kills){
  const moment=trackFinishes(r,q,p,after,gap,start);
  if(!quiet(s,q,p))celebrate(r,moment,collapse);
 }
 if(p.hurtAt!==r.hurt||p.attacker!==r.attacker)cause(r,q,p);
 // Remember only the active roster. A bloater can leave the world on
 // the same tick it hurts the player.
 rememberEnemies(r,q);
 stampStep(r,q,p,round);
 r.balance=p.points;r.frame=q.frame;r.kills=p.kills;
}
// At 20 Hz every tick is exactly five hundredths. Keep that resolution
// through long runs and show a one-tick improvement even across a minute.
function splitTime(ticks){
 if(!ticks)return '—';
 const seconds=Math.floor(ticks/20),minutes=Math.floor(seconds/60);
 return (minutes>=60?Math.floor(minutes/60)+':':'')+pad(minutes%60)+':'+pad(seconds%60)+'.'+pad(ticks%20*5);
}
function recordMetrics(r,stats){
 const f=r?.feats,bests=r?.bests;
 const [,kills,rate,combo,heads,streak,multi,blasts,rubble,close]=stats;
 function metric(label,key,n,display){
  const timed=key==='round10Ticks',prior=bests?.prior[key]||0,high=bests?.best[key]||0;
  const fresh=!!n&&n===high&&(!prior||(timed?n<prior:n>prior));
  let note=high?'Best  '+(timed?splitTime(high):commas(high)):'Best  —';
  if(timed&&!high&&!n)note=r?.round>=10?'Time unavailable':'Reach round 10';
  if(!high&&display==='0')note=key==='crushKills'?'Drop a wall':'Land 2 in a row';
  if(fresh){
   note='New best';
   if(prior)note+=timed?'  −'+((prior-n)/20).toFixed(2)+'s':'  +'+commas(n-prior);
  }
  return [label,display,note,fresh];
 }
 const crushed=f?.crushKills||0,partial=f?.crushKills==null||f.partial||f.partialCrush;
 const crushText=partial?(crushed?commas(crushed)+'+':'—'):commas(crushed);
 // Until there's a split to compare, feature the combo the player just
 // built. Keep all earned feats, without a bank of empty counters.
 const ten=r?.round10Ticks||0,showTime=ten||bests?.best.round10Ticks||r?.round>=10;
 const extra=showTime?[rate,combo,multi,blasts,rubble,close]:[rate,blasts,rubble,close];
 return [
  [...kills,heads[1]+(heads[1]==='1'?' headshot':' headshots')],
  metric('Collapse kills','crushKills',partial?0:crushed,crushText),
  metric(streak[0],'headshotStreak',!f?.partial&&r?.precise?f?.headshotStreak:0,streak[1]),
  showTime?metric('Time to round 10','round10Ticks',ten,splitTime(ten)):
   [...combo,multi[1]==='0'?'2.4s between kills':multi[1]+(multi[1]==='1'?' multi-kill':' multi-kills')],
  ...extra.filter(row=>row[1]!=='0'&&row[1]!=='—'&&row[1]!=='0%')
 ];
}
export function recap(s,q,p,team){
 const r=s.survivalReport;
 const complete=r&&r.id===p?.id&&r.seed===q.seed&&r.map===s.game&&r.team===team&&r.room===room.name;
 // Drawing a frozen report must not re-scan the horde or reformat the
 // ledger. A late private best can still update the title once.
 const report=complete&&q.phase==='lost'?r.result:null,bests=complete?r.bests:null;
 const frozen=report||complete&&r.map===101&&q.phase==='lost'&&r.phase==='lost';
 if(frozen&&r.card?.value.report===report&&r.card.value.metrics?.[0]?.[2]&&
    r.card.bests===bests?.best&&r.card.previous===bests?.prior&&
    r.card.high===r.ticket?.row.value&&r.card.prior===r.ticket?.prior)return r.card.value;
 const n=roundAt(q),wave=report&&r.summary?.state==='over'?r.summary:roundProgress(q);
 const total=count(wave.total),left=Math.min(total,count(wave.pending)+count(wave.zombiesAlive));
 const won=q.victory||q.teamVictory;
 const next=q.cutOff?'No safe route remained.':won&&report?.next?report.next:
  left?left+(left===1?' kill':' kills')+' to round '+pad(n+1):'Next target  ·  Round '+pad(n+1);
 const ticket=complete?r.ticket:null;
 const high=ticket?.row.value||0;
 const improved=ticket?.prior>0&&n>ticket.prior&&n>=high;
 const title=high?(improved?'New best':'Best')+'  ·  Round '+pad(high):mode(team)+' run';
 const scores=report?.ledger&&report.stats?.length===10?report:scorecard({kills:p?.kills,points:p?.points,time:q.lostAt||q.time,
  runStats:combatStats(complete?r:null,q,p,n)});
 const by=complete&&p?.attacker>0&&p.hp<=0&&p.hurtAt===r.hurt&&causes[r.last];
 let note=q.cutOff?'Keep a second route open before breaking a deck.':
  by?'Last hit  ·  '+by[0]+'   /   '+by[1]:
  team?'Revive a teammate by holding Use for 1.6 s.':
  s.game===5?'Knock zombies over the rail to drown them.':'Move while reloading. Aim for the head.';
 if(q.cutOff&&s.game!==5)note='Leave an escape route when breaking a wall.';
 // Keep the donor survival clock visible even when scrolling through
 // the stamps. Older reports still carry it in the first ledger entry.
 const survived=scores.survived||scores.ledger[0];
 const unspent=scores.ledger.includes('0 spent');
 const credit=scores.ledger.slice(1).filter(line=>!unspent||line!=='0 spent'&&!line.endsWith(' balance'));
 const cleared=scores.stats[0][1];
 if(cleared!=='0')credit.unshift(cleared+(cleared==='1'?' round cleared':' rounds cleared'));
 if(complete&&r.grabs)credit.push(commas(r.grabs)+(r.full?'':'+')+(r.full&&r.grabs===1?' power-up':' power-ups'));
 if(p?.assists)credit.push(commas(p.assists)+(p.assists===1?' assist':' assists'));
 if(p?.oceanKills)credit.push(commas(p.oceanKills)+' overboard');
 const last=report?.loss?.[0];
 if(last&&!q.cutOff)note=last.label+'   /   '+last.value;
 if(won)note='';
 const highlight=complete&&r.bestCollapse>=2?collapseLabel(r.bestCollapse,false):scores.highlight;
 const value={round:n,total,left,cutOff:!!q.cutOff,next,title,improved,
  metrics:recordMetrics(complete?r:null,scores.stats),survived,bestChain:scores.bestChain,
  highlight,note,credit:credit.join('   ·   '),report};
 if(frozen)r.card={high:ticket?.row.value,prior:ticket?.prior,bests:bests?.best,previous:bests?.prior,value};
 return value;
}
export function makeReport(box){
 const stub=()=>box(' '),fill=box(),tip=stub(),credit=stub();
 const bar=box('','height:4px;background:#ffffff25;overflow:hidden;',[fill]);
 const rows=Array.from({length:10},()=>{
  const name=stub(),value=stub();
  return {name,value,pair:box('',off,[name,value])};
 });
 const figures=box('',off,rows.map(r=>r.pair));
 const art=makeAlbum(box);
 return {rows,fill,tip,credit,figures,art,bar,root:box('',off,[bar,figures,credit,tip,art.root,art.home])};
}
const face=(size,weight=800,color='#fff6de')=>'font:'+weight+' '+size+'px/1.15 Arial,sans-serif;color:'+color+';';
const full='grid-column:1/-1;';
const gold='#ffca76',mint='#8af2cf';
const column='display:flex;flex-direction:column;align-items:stretch;';
const center='display:flex;align-items:center;justify-content:center;';
const numerals='font-variant-numeric:tabular-nums;letter-spacing:-.035em;white-space:nowrap;';
const stripes='&::before{content:"";flex:none;width:1.65em;height:.83em;margin:0 .8em 0 .12em;transform:skew(-17deg);background:repeating-linear-gradient(90deg,currentColor 0 20%,transparent 20% 40%);}';

// The four headline figures and the six feats share a twelve-column
// grid. Keep extreme counters on one line and let their labels wrap.
function figures(a,card,span,h){
 const narrow=span<504,short=h<460||narrow&&h<600,mini=h<350;
 const primary=span<420||narrow&&h>=460?2:4,secondary=narrow?2:3;
 const inset=mini?3:short?5:narrow?9:13;
 const medal=card.highlight?'&::before{content:"'+card.highlight+'";grid-column:1/-1;'+
  face(short?11:14,900,gold)+'letter-spacing:.12em;text-align:center;padding:'+(short?4:7)+'px 0;'+
  'background:linear-gradient(90deg,transparent,#73412470 32% 68%,transparent);}':'';
 dress(a.figures,'display:grid;flex:none;grid-template-columns:repeat(12,minmax(0,1fr));'+
  'background:#0c1921db;border-bottom:1px solid #c6dde029;'+medal);
 for(let i=0;i<a.rows.length;i++){
  const row=a.rows[i],metric=card.metrics[i];
  if(!metric){dress(row.pair,off);continue;}
  const [key,val,detail,fresh]=metric,major=i<4;
  const col=major?i%primary:(i-4)%secondary;
  const columns=major?primary:Math.min(secondary,card.metrics.length-i+col);
  const width=span/columns;
  const earned=val!=='—'&&val!=='0',chain=key==='Highest combo'&&card.bestChain>=3;
  const ink=fresh||chain?mint:i===0?gold:major?'#fff6de':earned?'#ffdb9b':'#93a8b1';
  const cap=major?(mini?21:short?28:narrow?35:46):(short?15:20);
  const room=major?width-10:width-(width<165?83:114);
  const size=Math.max(11,Math.min(cap,Math.floor(room/(.62*Math.max(major?4:3,val.length)))));
  const label=major?(width<123?10:short?11:12):width<160||short?10:13;
  const divider=col?'border-left:1px solid #c6dde024;':'';
  const base='grid-column:span '+12/columns+';min-width:0;border-top:1px solid #c6dde024;'+divider;
  write(row.name,key);
  if(major){
   // A second line in the same native number box keeps the ten-cell
   // tree intact, even on a live edit. Only the first line is oversized.
   const sub=Math.max(9,Math.min(short?10:12,Math.floor(room/(.59*detail.length))));
   write(row.value,val+'\n'+detail);
   dress(row.pair,base+column+'justify-content:space-between;gap:3px;text-align:center;padding:'+inset+'px 3px;'+
    (fresh?'background:#143635;':i===0?'background:#382b20;':'background:#142530;'));
   dress(row.name,face(label,800,fresh?mint:i===0?'#ffcf8a':'#c2d2d7')+'letter-spacing:.045em;text-transform:uppercase;text-wrap:balance;');
   dress(row.value,face(sub,800,fresh?mint:'#c2d2d7')+'font-variant-numeric:tabular-nums;white-space:pre;line-height:1.45;'+
    '&::first-line{'+face(size,900,ink)+numerals+'line-height:1.05;}');
  }else{
   write(row.value,val);
   dress(row.pair,base+'display:flex;align-items:center;justify-content:space-between;gap:5px;padding:'+
    (mini?2:short?4:8)+'px '+(width<165?7:14)+'px;');
   dress(row.name,face(label,700,earned?'#f7ebd6':'#b5c2c8')+'text-align:left;min-width:0;text-wrap:balance;');
   dress(row.value,face(size,900,ink)+numerals+'line-height:1;');
  }
 }
}

// Outbreak recap.css keeps the location, end state and best run beside
// the round. Reuse the existing boxes and leave both actions outside the
// scroll area, including while the album is expanded in short landscape.
function layoutReport(v,card,s,team,x,y,edge,foot,span,h,button,muted){
 const a=v.report,narrow=span<504,mini=h<350,short=h<460||narrow&&h<600;
 const gap=mini?3:short?5:h<600?7:narrow?9:12;
 const win=card.report?.round==='';
 const accent=win?gold:'#ff905c';
 const headline=win?card.report.title.toUpperCase():'ROUND '+pad(card.round);
 const state=card.cutOff?'CUT OFF':card.report?.state||'GAME OVER';
 const where=zombieName(s.game)+'   /   '+mode(team).toUpperCase()+'   /   '+state;
 const dialog='position:absolute;inset:0;pointer-events:none;'+center+
  'padding:'+y+'px '+edge+'px '+foot+'px '+x+'px;'+
  'background:linear-gradient(100deg,#060e14f7,#0c171ce8 44%,#071015a6),linear-gradient(0deg,#060d13ed,transparent 72%);';
 dress(v.reportFrame,'display:grid;grid-template-columns:repeat(2,minmax(0,1fr));text-align:center;width:'+span+'px;gap:'+gap+'px;'+
  'max-height:'+Math.max(140,h-2*gap)+'px;grid-template-rows:auto auto '+(narrow?'auto ':'')+'minmax(0,1fr) auto;');
 const timer=card.survived?'&::after{content:"'+(narrow?'':'SURVIVED   ')+card.survived+'";margin-left:auto;padding-left:8px;'+
  'color:#e0e9e5;font-variant-numeric:tabular-nums;letter-spacing:.07em;white-space:pre;}':'';
 write(v.map,where);
 dress(v.map,full+face(short||narrow?10:13,900,accent)+'display:flex;align-items:center;min-width:0;text-align:left;'+
  'letter-spacing:'+(narrow?'.045':'.14')+'em;line-height:1.25;text-wrap:balance;'+(span<320?'':stripes)+timer);
 write(v.title,headline);
 const heading=Math.min(mini?26:short?36:narrow?46:72,Math.floor((narrow?span:span*.49)/(.69*headline.length)));
 // The combat HUD already printed this round's brush marks. Reuse its
 // exact sheet where it fits. Never request artwork for a frozen result.
 const tally=!win&&span>=740&&v.tallyInk?.id===card.round&&v.tallyInk.url;
 const mark=tally?'&::after{content:"";position:absolute;left:calc(100% + .17em);top:0;width:1.45em;height:100%;background:url('+tally+') left center / contain no-repeat;}':'';
 dress(v.title,(narrow?full+'justify-self:center;':'justify-self:start;')+face(heading,1000,win?'#ffe2a2':'#fff4df')+
  'position:relative;line-height:1;letter-spacing:-.04em;white-space:nowrap;transform:skew(-4deg);align-self:center;'+mark);
 const summary=card.title+(narrow&&span>=410?'    /    ':'\n')+card.next;
 write(v.summary,summary);
 dress(v.summary,(narrow?full:'text-align:right;')+face(short?11:narrow?12:15,700,'#c4d4da')+
  'align-self:center;white-space:pre-line;text-wrap:balance;line-height:1.4;'+
  '&::first-line{color:'+(card.improved?mint:gold)+';font-weight:900;}'+(card.report?awardStyle():''));
 dress(a.root,full+column+'gap:'+gap+'px;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;'+
  'pointer-events:auto;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#7c989e #102029;');
 // Segment only when there is room for a distinct notch per enemy.
 const step=card.total>1&&card.total<=span/12?100/card.total:0;
 const cuts=step?'&::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc('+step+'% - 2px),#081017 calc('+step+'% - 2px) '+step+'%);}':'';
 dress(a.bar,'height:5px;flex:none;position:relative;background:#ebfcff33;overflow:hidden;transform:skew(-18deg);'+cuts);
 const pct=card.report?.progress??(card.total?100*(card.total-card.left)/card.total:0);
 const motion=muted?'':'@media (prefers-reduced-motion:no-preference){animation:bwFill .6s ease-out;}@keyframes bwFill{from{scale:0 1}}';
 dress(a.fill,'height:100%;background:linear-gradient(90deg,'+(win?'#ffbb58,#fff0b3':'#ff7139,#ffba76')+');width:'+
  Math.max(0,Math.min(100,pct)).toFixed(2)+'%;transform-origin:left;'+motion);
 figures(a,card,span,h);
 // A live edit can leave an eight-cell tree on screen until the next run.
 let credit=card.credit;
 for(let i=a.rows.length;i<card.metrics.length;i++)credit+='   ·   '+card.metrics[i].join('  ');
 write(a.credit,credit);dress(a.credit,credit?face(short?10:narrow?11:13,700,'#c3d3d8')+
  'font-variant-numeric:tabular-nums;text-wrap:balance;line-height:1.35;':off);
 write(a.tip,card.note);dress(a.tip,card.note?face(short?11:13,700,'#ffccaa')+'text-wrap:balance;line-height:1.3;'+
  'background:linear-gradient(90deg,transparent,#69321e69 23% 77%,transparent);padding:'+(short?2:5)+'px;':off);
 const tap='height:'+(short?42:52)+'px;'+button.split('&:')[0]+'font-size:'+(span<360?12:14)+'px;'+
  'text-transform:uppercase;letter-spacing:'+(span<360?'.02':'.07')+'em;border-radius:2px;white-space:pre-wrap;';
 dress(v.primary,tap+'background:linear-gradient(110deg,#ff9954,#ff773e);border-color:#ffad79;color:#171513;'+
  '&:hover{background:#ffad67;}&:active{background:#fff0ce;}');
 dress(v.back,tap+'background:#0a151bc7;border-color:#adbfbd7d;&:hover{background:#20313a;border-color:#ffe5b9;}&:active{background:#fff;color:#0c161f;}');
 dress(v.invite,off);
 return dialog;
}

export function drawReport(v,s,q,p,team,edge,play,back,button){
 const a=v.report,card=recap(s,q,p,team);
 const [x,y,w,h]=canvas.safeArea;
 const width=Math.min(w,canvas.width-x-edge),foot=Math.max(0,canvas.height-y-h);
 // The victory reply owns the screen until dismissed. Once the card
 // has taken over, only a different result can start another reply.
 if(a.layout?.card!==card&&homecoming(v,s,card.report,width,h)){a.layout=null;return;}
 const span=Math.min(800,Math.max(150,width-(width<500?20:40)));
 const muted=typeof me!=='undefined'&&!!(me?.reduceMotion||me?.reduceFlashing);
 // Frozen results can stay open for minutes. Cache presentation only.
 // Buttons, stamps, controller edges and a late best remain live.
 const old=a.layout,tally=v.tallyInk?.url;
 if(!old||old.card!==card||old.span!==span||old.h!==h||old.x!==x||old.y!==y||
    old.edge!==edge||old.foot!==foot||old.button!==button||old.muted!==muted||old.tally!==tally){
  const dialog=layoutReport(v,card,s,team,x,y,edge,foot,span,h,button,muted);
  a.layout={card,span,h,x,y,edge,foot,button,muted,tally,dialog};
 }
 dress(v.dialog,a.layout.dialog);
 // The HUD consumes this one press through the same guarded restart as
 // reset / A. Preserve its binding, the crew acknowledgement and wins.
 const layout=a.layout,won=q.victory||q.teamVictory;
 const retrying=!won&&!s.touch?.reviewZ&&!!(s.pendingReset||s.touch?.restore||v.primary.press?.pressed);
 if(layout.play!==play||layout.retrying!==retrying){
  layout.play=play;layout.retrying=retrying;
  write(v.primary,retrying?(team?'Request sent…':'Retrying…'):won||team?play:play.replace(/Play again$/,'Retry now'));
 }
 if(layout.back!==back){layout.back=back;write(v.back,back);}
 const retryKey=s.zPad?glyph('X'):typeof pointer!=='undefined'&&pointer.touch?'':keyLabel('det');
 displayAlbum(a.art,card.report,span,h,retryKey);
 if(card.report&&!team&&a.art.action&&a.art.retry.press.pressed&&!v.primary.press.pressed&&!v.back.press.pressed)
  retryGoal(s,q,a.art.action.action);
}
