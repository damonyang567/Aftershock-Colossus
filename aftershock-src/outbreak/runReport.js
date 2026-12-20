import {letterAlbum} from "./mail/album.js";
const pad=n=>String(n).padStart(2,'0');
const count=n=>Number.isFinite(n)?Math.max(0,Math.floor(n)):0;
function duration(time){
  const s=count(time),minutes=Math.floor(s/60);
  return (minutes>=60?Math.floor(minutes/60)+':':'')+pad(minutes%60)+':'+pad(s%60);
}
export const multiLabel=n=>n===2?'DOUBLE KILL':n===3?'TRIPLE KILL':n===4?'QUAD KILL':'MULTI-KILL  ×'+n;
const points=n=>Number.isFinite(n)?count(n).toLocaleString('en-US'):'—';
function headshotRate(head,kills){
 if(!Number.isFinite(kills)||kills<=0||!Number.isFinite(head)||head<0||head>kills)return '—';
 if(!head)return '0%';
 if(head===kills)return '100%';
 const rate=Math.round(100*head/kills);
 return rate===0?'<1%':rate===100?'>99%':rate+'%';
}

// Keep the donor's time and wallet, and format the combat figures once
// for the native boxes. A missed interval cannot turn into a perfect
// headshot rate, a fabricated zero or a new record.
export function scorecard(g){
 const s=g.runStats||{},kills=g.kills,head=s.headshots;
 const won=s.coop||g.coop?s.teamVictory:s.victory;
 const rounds=s.roundsSurvived??Math.max(0,count(g.wave)-(won||g.state==='break'?0:1));
 const combo=s.bestChain,partial=!!s.partial,uncertain=partial||s.uncertainTiming;
 const comboText=combo===511?'511+':points(combo)+(combo>0?'×':'');
 const observed=(n,missing=partial)=>missing?(n>0?points(n)+'+':'—'):points(n);
 const stats=[
  ['Rounds survived',points(rounds)],['Total kills',points(kills)],
  ['Headshot rate',headshotRate(head,kills)],['Highest combo',comboText],
  ['Headshot kills',points(head)],['Headshot streak',observed(s.headshotStreak,uncertain)],
  ['Multi-kills',observed(s.multiKills,uncertain)],['Bloater chain kills',observed(s.bloaterChainKills,partial||s.partialBlasts)],
  ['Rubble-crawler kills',observed(s.rubbleCrawlerKills,partial||s.partialRubble)],['Close calls',observed(s.close)]
 ];
 const survived=duration(g.time),ledger=[survived];
 if(Number.isFinite(s.earned))ledger.push(points(s.earned)+' pts earned');
 if(Number.isFinite(s.spent))ledger.push(points(s.spent)+' spent');
 if(Number.isFinite(g.points))ledger.push(points(g.points)+' balance');
 if(s.upgrades>0)ledger.push('+'+points(s.upgrades)+(s.upgrades===1?' tier':' tiers'));
 if(s.bestMulti>1&&!uncertain)ledger.push(points(s.bestMulti)+' kills in 1s');
 if(uncertain||s.partialBlasts||s.partialRubble)ledger.push('Partial history');
 // Lead with the standout play. Story victories retain their named ending.
 let highlight='';
 if(!uncertain&&s.headshotStreak>=3&&s.headshotStreak>=(s.bestMulti||0))
  highlight=points(s.headshotStreak)+'× HEADSHOT STREAK';
 else if(!uncertain&&s.bestMulti>=3)highlight=multiLabel(s.bestMulti);
 else if(combo>=5)highlight=comboText+' COMBO';
 else if(s.bloaterChainKills)highlight='BLOATER CHAIN';
 else if(!uncertain&&s.headshotStreak>=2)highlight='2× HEADSHOT STREAK';
 else if(!uncertain&&s.bestMulti===2)highlight=multiLabel(2);
 else if(s.close)highlight='CLOSE CALL';
 else if(s.rubbleCrawlerKills)highlight='RUBBLE-CRAWLER KILL';
 return {stats,ledger,highlight,survived,bestChain:combo};
}

// The browser saves on pagehide. Spawn can retire a player without a final
// device event. Keep the same distinctions as soon as they are earned. The
// checkpoint also remembers which "New" labels belong to this run.
const checkpoints=new WeakMap();
const album={solo:new Set(),team:new Set()};
let tracked=null,trackedWave=0,trackedGoals=-1;
export function checkpointSolo(g,readResults,profile){
 if(g.objective||g.runStats?.streetReview)return;
 const stats=g.runStats;
 if(!stats||!g.wave||g.coop||stats.coop||stats.demo||g.bot||g.benchmark||
    (g.state!=="wave"&&g.state!=="break"&&g.state!=="down"))return;
 const goals=stats.rushHour?0:
  (g.quest?.powered?1:0)|(g.post?.draws>0?2:0)|(stats.bestChain>=5?4:0)|
  (g.cuts?.snapshot?.()===3?8:0)|(g.state==="break"&&g.wave===6?16:0)|
  (g.quest?.complete?32:0)|(stats.paperRoute?64:0)|(stats.victory?128:0);
 if(tracked===stats&&trackedWave===g.wave&&trackedGoals===goals)return;
 tracked=stats;trackedWave=g.wave;trackedGoals=goals;
 const saved=readResults();
 for(const [key,value] of runReport(g,saved,true)){
  if(profile.getItem(key)!==value)profile.setItem(key,value);
 }
}
export function runReport(g, savedRows, checkpointOnly=false){
 const memo=new Map(savedRows);
 // The ferry keeps its own recap and never earns Wave distinctions.
 if(g.objective){
  if(checkpointOnly)return memo;
  const ride=g.objective.recap?.();
  const seats=ride?.seats??[];
  return {
   ride:true,recap:ride,roomRecap:g.objective.roomRecap?.(),
   state:g.objective.result||"Last Ride Out",title:ride?.headline||"Last Ride Out",round:null,rush:false,
   best:ride?.title||"Last Ride Out",next:ride?.stops||g.objective.summary||"",progress:ride?.progress??0,
   stats:(ride?.stats??[]).map(([key,value])=>[key,String(value)]),seats,
   goals:seats.map(({label,name,time})=>({label,value:time?name+"   "+time:name,action:""})),
   seals:[],loss:[],album:"",tally:"",records:Array.from(memo)
  };
 }
 const bwRunStore={getItem:k=>memo.get(k)??null,setItem:(k,v)=>memo.set(k,v)};
const lastLantern=12;
function victoryTitle(g){
  const stats=g.runStats;
  if(!stats?.victory)return '';
  if(stats.coop||g.coop)return stats.teamVictory?'Home Together':'';
  if(g.wave<lastLantern)return 'First Light';
  return stats.blockParty?'Block Party':'Last Lantern';
}

const hits=new Map([
  ['burst',   ['Bloater burst','Stay 4 m clear.']],
  ['charge',  ['Brute charge','Dodge at the roar.']],
  ['brute',   ['Brute','Sprint out of reach.']],
  ['water',   ['High Water','Run past the foam.']],
  ['line',    ['Dead Line','Leave the amber dial.']],
  ['guard',   ['Crossing Guard','Obey to stun it.']],
  ['burnt',   ['Burnt Runner','Turn sharply.']],
  ['sprinter',['Sprinter','Cut back as it closes.']],
  ['crawler', ['Crawler','Watch your feet.']],
  ['walker',  ['Walker','Keep 2 m clear.']],
  ['haunt',   ['Haunted car','Exit for 12 s.']],
  ['car',     ['Car attack','Keep the car moving.']]
]);

function lossNote(cause,reviveExpired){
  const hit=hits.get(cause);
  if(!hit)return '';
  const [name,hint]=hit;
  const tip=cause==='walker'&&reviveExpired?'Hold revive for 1.6 s.':hint;
  return `<div class="run-goals"><span><b>Last hit · ${name}</b> ${tip}</span></div>`;
}
const {finishedStories}=letterAlbum(bwRunStore);
const rushGoal=(()=>{
const guardKey='outbreak.rushHour.guardCs.v1';
// Compare the R3 clear with that same winning run. A separate key keeps
// older Guard times valid and lets us discard a split from another tab.
const paceKey='outbreak.rushHour.guardPace.v1';
let sessionBest=Infinity,sessionPace;
function paceFor(best){
  if(best===Infinity)return;
  if(sessionPace?.finish===best)return sessionPace.time;
  try{
    const match=/^([1-9]\d{0,8}),([1-9]\d{0,8})$/.exec(bwRunStore.getItem(paceKey));
    if(match&&+match[1]===best&&+match[2]<best)return +match[2];
  }catch{}
}

function guardRecord(time=Infinity){
  let saved;
  try{
    const raw=bwRunStore.getItem(guardKey);
    saved=/^[1-9]\d{0,8}$/.test(raw)?+raw:Infinity;
  }catch{}
  const previous=Math.min(sessionBest,saved??Infinity);
  const best=sessionBest=Math.min(previous,time);
  // If reads were blocked, don't overwrite a potentially faster local time.
  if(time!==Infinity&&saved!==undefined&&best<saved)try{bwRunStore.setItem(guardKey,String(best))}catch{}
  return {previous,best};
}

function guardTime(cs){
  return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0');
}

function rushGoal(stats){
  const split=stats.guardSplit;
  const {best}=guardRecord(split?.time);
  if(!split)return 'Clear round 6 '+(best===Infinity?'to set a time':'in under '+guardTime(best));
  const {time,previous}=split;
  let result;
  if(time>best)result='Best '+guardTime(best)+' · +'+((time-best)/100).toFixed(2)+'s';
  else if(previous===Infinity)result='Personal best';
  else if(previous===time)result='Tied best';
  else result='New best · '+((previous-time)/100).toFixed(2)+'s faster';
  return guardTime(time)+' · '+result;
}
return rushGoal;})();

function collect(mode,stamps,pending){
  const book=album[mode],key='outbreak.stamps.'+mode+'.v1';
  let raw,stored=[];
  try{
    raw=bwRunStore.getItem(key)??null;
    const data=JSON.parse(raw);
    if(Array.isArray(data))stored=data;
  }catch{}
  const fresh=[];
  for(const stamp of stamps){
    if(stored.includes(stamp.id))book.add(stamp.id);
    if((stamp.earned&&!book.has(stamp.id))||pending?.has(stamp.id)){
      fresh.push(stamp);
      book.add(stamp.id);
    }
  }
  // Never replace an album we could not read. Retry when storage recovers.
  if(raw!==undefined&&[...book].some(id=>!stored.includes(id))){
    try{bwRunStore.setItem(key,JSON.stringify([...book]))}catch{}
  }
  return {book,fresh};
}

// Carries and single-run sweeps are round records, never extra stamp IDs.
const records=new Map();
function roundRecord(id,round,minimum=lastLantern){
  const key='outbreak.'+id+'.v1';
  let saved;
  try{
    const value=bwRunStore.getItem(key);
    saved=/^[1-9]\d{0,5}$/.test(value)&&+value>=minimum?+value:0;
  }catch{}
  const previous=Math.max(records.get(id)??0,saved??0);
  const best=Math.max(previous,round);
  records.set(id,best);
  // A failed read may hide a better round in another tab.
  if(saved!==undefined&&best>saved)try{bwRunStore.setItem(key,String(best))}catch{}
  return {best,improved:best>previous};
}

function lanterns(stats,round){
  const won=stats.victory&&round>=lastLantern;
  const carry=roundRecord('lastLantern',won?round:0);
  const party=roundRecord('blockParty',won&&stats.blockParty?round:0);
  const gold=carry.best?`<span class="run-lantern" title="${carry.improved?'New record · ':''}Highest round bringing the last lantern home">
    <svg viewBox="0 0 24 28" aria-hidden="true" fill="currentColor">
      <path d="M8 6a4 4 0 0 1 8 0h-2a2 2 0 0 0-4 0zM6 7h12v2H6zm0 14h12v2H6zm5 3h2l1 3h-4zM7 10c-4 2-4 8 0 10H5c-5-2-5-8 0-10zm10 0c4 2 4 8 0 10h2c5-2 5-8 0-10zM10 10h4c3 2 3 8 0 10h-4c-3-2-3-8 0-10z"/>
    </svg>Last Lantern · R${carry.best}</span>`:'';
  const lights=party.best?`<span class="run-lantern run-block" title="Highest round bringing the lantern home with both median lights lit">
    <svg viewBox="0 0 32 24" aria-hidden="true" fill="currentColor">
      <path d="M3 12Q16 -6 29 12" fill="none" stroke="currentColor" stroke-width="2"/>
      <path d="M2 11h5v2h1v7H7v2H2v-2H1v-7h1z" fill="#ff886c"/>
      <path d="M13 4h6v2h1v8h-1v2h-6v-2h-1V6h1z" fill="#fff2ca"/>
      <path d="M25 11h5v2h1v7h-1v2h-5v-2h-1v-7h1z"/>
    </svg>${party.improved?'<b>New</b> ':''}Block Party · R${party.best}</span>`:'';
  const challenge=won?{goal:party.best?
    'Win Block Party on R'+(party.best+1)+' or later':
    'Block Party · After both cuts, lead 3 together through each median light'}:null;
  return {badges:gold+lights,challenge};
}

// Each cutout is drawn in the same 40-unit die, leaving a rim for the ink.
const art={
  power:'M22 7 10 22h8l-1 11 13-17h-9z',
  draw:'M20 10 26 19 20 30 14 19zM7 13l9 2-3 5-4-2zm26 0-9 2 3 5 4-2zM10 21l4 1 3 6-5-3zm20 0-4 1-3 6 5-3z',
  chain:'M16 10h12l-1 4h-8l-.6 3h3a6 6 0 0 1 0 13h-8l1-4h7a2.5 2.5 0 0 0 0-5h-7zM8 16h5l-.6 3H8zm1 6h4l-.6 2.5H10z',
  cuts:'M9 15l3-4 3 4v14H9zm16 0 3-4 3 4v14h-6zm-9 0 3 2v11l-3 1zm8 0-3 2v11l3 1z',
  guard:'M15 9h10l6 6v10l-6 6H15l-6-6V15zm-2 8v6h14v-6z',
  call:'M9 12h22v16H9zm6 4a3 3 0 1 0 0 6h10a3 3 0 1 0 0-6zm0 1.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8zm10 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8zM15 24l-1 2h12l-1-2z',
  paper:'M9 13h22l-11 8zm0 3 11 8 11-8v11H9z',
  dawn:'M12 24a8 8 0 1 1 16 0zm-3 2h22l-2 2H11zm5 4h12l-3 2h-6zm5-22h2v5h-2zm-9 5 2-2 3 4-2 2zm20 0-2-2-3 4 2 2zM7 21v-3l4 1v3zm26 0v-3l-4 1v3z',
  together:'M5 21l8-8 7 7 7-7 8 8-2 2-6-6-7 7-7-7-6 6zm4 2 4-4 5 5v6H9zm13 1 5-5 4 4v7h-9zm-5-12a3 3 0 1 1 6 0 3 3 0 1 1-6 0z',
  night:'M22 9a11 11 0 1 0 9 14A10 10 0 0 1 22 9zm4 1 1.5 4L32 16l-4.5 1.5L26 22l-1.5-4.5L20 16l4.5-2z'
};

function seal(stamp,state,gilt){
  const label=stamp.name+' · '+state+' · '+stamp.goal;
  return `<span class="run-seal ${state}" role="img" aria-label="${label}" title="${label}">
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
      <circle cx="20" cy="20" r="18" stroke="${gilt?'#ffce72':'currentColor'}" stroke-width="2"/>
      <path d="${art[stamp.id]}" fill-rule="evenodd"/>
    </svg></span>`;
}

function runGoals(g,team,round,cleared){
  const stats=g.runStats??{},cuts=g.cuts?.snapshot?.()??0;
  const stamps=[
    {id:'power',name:'Lights On',goal:'Restore power at base',earned:g.quest?.powered},
    {id:'draw',name:'First Draw',goal:team?'Draw at Gale Post for 500 pts':'Draw at Gale Post for 500 pts or use Ticket Twist',earned:g.post?.draws>0},
    {id:'chain',name:'High Five',goal:'Build a chain of 5',earned:stats.bestChain>=5,close:stats.bestChain===4},
    {id:'cuts',name:'Garden Loop',goal:'Open both cuts at base in one run',earned:cuts===3,close:cuts===1||cuts===2},
    {id:'guard',name:'Crossing Guard',goal:'Clear round 6',earned:round>6||round===6&&cleared,close:round===6},
    {id:'call',name:'Last Call',goal:'Bring the tape from the east block to base',earned:g.quest?.complete,close:g.quest?.echoes>0}
  ];
  if(team){
    stamps.push({id:'night',name:'Night Shift',goal:'Reach round 12 together',earned:round>=12},
      {id:'together',name:'Home Together',goal:'After the tape and Guard, vote at base and bring everyone home',earned:stats.teamVictory});
  }else{
    stamps.push({id:'paper',name:'Paper Route',goal:'Find all 3 pink envelopes on the map',earned:stats.paperRoute,close:g.paperRoute?.found===2},
      {id:'dawn',name:'First Light',goal:'Bring the tape home, clear round 6 and return to the switch',earned:stats.victory});
  }
  return stamps;
}

function saveSoloStamps(g,round,cleared,pending){
  const {fresh}=collect('solo',runGoals(g,false,round,cleared));
  for(const stamp of fresh)pending.add(stamp.id);
}

function runStamps(g,team,round,cleared,pending){
  const stats=g.runStats??{},stamps=runGoals(g,team,round,cleared);
  const mode=team?'team':'solo';
  const {book,fresh}=collect(mode,stamps,pending);
  const missing=stamps.filter(s=>!book.has(s.id));
  // After the Guard, lead a solo player toward the ending. Keep a near
  // miss on this run ahead of an unrelated collectible on the next one.
  const late=!team&&round>=7&&!stats.victory;
  const follow=late?missing.find(s=>s.id===(g.quest?.complete?'dawn':g.quest?.powered?'call':'power')):null;
  const {badges='',challenge}=team||stats.rushHour?{}:lanterns(stats,round);
  const lost=!team&&!stats.rushHour&&!stats.victory&&!stats.teamVictory&&g.state==='over'&&g.health===0;
  const near=missing.find(s=>s.close);
  // A story has its own ending even after the shared stamp is inked.
  // Keep a four-chain first, then offer the exact lost itinerary before
  // ordinary hints. A replay of a filed ending can still earn a first stamp.
  const retry=lost&&near?.id!=='chain'&&g.paperRoute?.retry;
  const paper=retry&&(!book.has('paper')||!finishedStories().has(retry.id));
  const next=challenge??(paper?stamps.find(s=>s.id==='paper'):near??follow??missing[0]);
  // Both guided draws begin at the free switch. Lead with that first
  // step until the player has earned Lights On.
  const guided=lost&&g.rainCheck?.circuit?.length;
  const power=guided&&next?.id==='power'&&g.quest?.powered===false;
  const ticket=guided&&next?.id==='draw';
  // A full book can span many runs. Only this run's eight goals count,
  // including First Light (after the Guard) or Home Together with Night Shift.
  const minimum=team?12:7;
  const sweep=round>=minimum&&stamps.every(s=>s.earned);
  const {best,improved}=missing.length?{}:roundRecord('stamps.'+mode+'.sweep',sweep?round:0,minimum);
  const target=best?`<span><b>Next</b> Try earning every stamp in one run and winning on R${best+1} or later</span>`:
    '<span><b>Full set</b> Try earning every stamp in one run</span>';
  const status=s=>fresh.includes(s)?'new':book.has(s.id)?'earned':s===next?'next':'locked';
  return `<div class="run-stamps">
    <div class="run-album"><span>${team?'Co-op':'Solo'} stamps <b>${book.size}/${stamps.length}</b></span>
      <div class="run-seals">${stamps.map(s=>seal(s,status(s),best)).join('')}</div>
    </div>
    <div class="run-goals">
      ${badges}
      ${fresh.length?`<span><b>New</b> ${fresh.map(s=>s.name).join(' · ')}</span>`:''}
      ${best?`<span><b>${improved?'New best sweep':'Best sweep'}</b> R${best}${sweep?' · All in one run!':''}</span>`:''}
      ${power?'<button type="button" id="retryPower"><b>▶ Retry</b> Pin power switch → free Gale draw</button>':
        ticket?'<button type="button" id="retryTicket"><b>▶ Retry</b> Pin Ticket Twist for a free Gale draw</button>':
        paper?`<button type="button" id="retryPaper"><b>▶ Retry</b> Paper Route · ${retry.name} · 0/3</button>`:
        next?`<span><b>Next</b> ${next.goal}</span>`:target}
    </div>
  </div>`;
}
const sessionBest={solo:0,team:0,rushHour:0};

function record(round,team,rush,checkpoint){
  const mode=rush?'rushHour':team?'team':'solo',label=rush?'Rush Hour':team?'Co-op':'Solo';
  const key=rush?'outbreak.bestRound.rushHour.v1':team?'outbreak.bestRound.coop.v1':'outbreak.bestRound.v1';
  let saved;
  try{
    const raw=bwRunStore.getItem(key);
    saved=/^[1-9]\d{0,5}$/.test(raw)?+raw:0;
  }catch{}
  const previous=Math.max(sessionBest[mode],saved||0);
  const best=sessionBest[mode]=Math.max(previous,round);
  if(saved!==undefined&&best>saved){
    try{bwRunStore.setItem(key,String(best))}catch{}
  }
  // A resumed run can beat its old record once, even if hidden repeatedly.
  // A higher record from a different tab still takes precedence.
  const prior=previous===checkpoint?.round?checkpoint.prior:previous;
  if(checkpoint){checkpoint.prior=prior;checkpoint.round=round}
  return prior&&round>prior?'New '+label+' best':label+' best  '+pad(sessionBest[mode]);
}

// Save only earned distinctions. A hidden tab can return to the same game,
// so keep the recap's New labels with this run until it actually ends.
function saveSoloProgress(g){
  const stats=g.runStats,round=count(g.wave);
  const state=g.state==='paused'?g.previous:g.state;
  if(!stats||!round||g.coop||stats.coop||stats.demo||g.bot||g.benchmark||
    !['wave','break','down'].includes(state))return;
  const checkpoint=checkpoints.get(stats)??{stamps:new Set()};
  checkpoints.set(stats,checkpoint);
  record(round,false,stats.rushHour,checkpoint);
  if(!stats.rushHour)saveSoloStamps(g,round,state==='break',checkpoint.stamps);
}

function runRecap(g,eligible){
  const stats=g.runStats??{},round=count(g.wave),total=count(g.total);
  const team=!!(stats.coop||g.coop),won=team?!!stats.teamVictory:!!stats.victory;
  // The co-op client releases guest actors before returning to the menu.
  const alive=stats.aliveAtEnd??g.zombiesAlive;
  const known=total>0&&Number.isFinite(g.pending)&&Number.isFinite(alive);
  const left=known?Math.min(total,count(g.pending)+count(alive)):0;
  const progress=known?(total-left)/total:0;
  const title=victoryTitle(g),ending=title||'Home Together';
  const lost=!team&&!won&&!stats.teamVictory&&g.state==='over'&&g.health===0;
  const next=won?ending+' complete'+(!team&&round<12?' · Last Lantern at R12':''):left?left+' short of round '+pad(round+1):
    known&&lost?'No enemies left':'Next goal · Round '+pad(round+1);
  const save=eligible&&!stats.streetReview&&!stats.demo&&!g.bot&&!g.benchmark&&round>0;
  const checkpoint=checkpoints.get(stats);
  checkpoints.delete(stats);
  const best=save?record(round,team,stats.rushHour,checkpoint):'Demo run';
  // All interpolations are fixed labels or numeric outputs. No player names,
  // locations, query parameters or stored text appear in the result.
  return `<section class="run" role="status" aria-label="Run summary">
    ${title?`<h2 class="run-victory">${title}</h2>`:`<h2>Round <b>${pad(round)}</b></h2>`}
    <div class="run-note">
      <strong><svg aria-hidden="true" viewBox="0 0 32 24" fill="currentColor">
        <path d="m16 1 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>
        <path d="m1 5 5 6-1 3-3-3zm30 0-5 6 1 3 3-3zM2 14l6 3 1 4-5-3zm28 0-6 3-1 4 5-3z"/>
      </svg>${best}</strong>
      <span>${next}</span>
    </div>
    <div class="run-progress" aria-hidden="true"><i style="width:${progress*100}%"></i></div>
    ${lost?lossNote(stats.downCause,g.gum):''}
    ${save&&!team&&stats.rushHour?'<div class="run-goals"><span><b>Crossing Guard</b> '+rushGoal(stats)+'</span></div>':''}
    ${save&&!team&&stats.parade?'<div class="run-goals"><span><b>Parade streak</b> '+
      count(stats.parade.longest)+' · Best '+count(stats.parade.best)+'</span><span>Alternate North and South</span></div>':''}
    ${team?`<div class="run-goals"><span><b>Rescues</b> ${count(stats.rescues)}</span><span><b>Teamwork</b> ${points(stats.teamPoints??0)} pts</span></div>`:''}
    ${save&&!stats.rushHour?runStamps(g,team,round,known&&left===0&&!lost,checkpoint?.stamps):''}
  </section>`;
}
// Only fixed labels, stats and stamp graphics cross the display boundary.
// Markup is private to the formatter. The UI receives only labels and numbers.
function describe(g){
 const html=runRecap(g,!g.runStats?.demo&&!g.bot&&!g.benchmark);
 const match=re=>html.match(re)?.[1]||"";
 const text=s=>s.replace(/<[^>]*>/g,"").trim();
 const seals=Array.from(html.matchAll(/class="run-seal (\w+)"[^>]*>\s*<svg[^>]*>\s*<circle[^>]*stroke="([^"]+)"[^>]*>\s*<path d="([^"]+)"/g),m=>[m[1],m[2],m[3]]);
 const goals=[],loss=[];
 for(const row of html.matchAll(/<div class="run-goals">([\s\S]*?)<\/div>/g)){
  for(const [item] of row[1].matchAll(/<(?:button|span)\b[^>]*>[\s\S]*?<\/(?:span|button)>/g)){
   const label=text(item.match(/<b>(.*?)<\/b>/)?.[1]||"");
   const value=text(item.replace(/<b>.*?<\/b>/,""));
   const action=item.match(/id="(retry(?:Power|Ticket|Paper))"/)?.[1]||"";
   const note={label,value,action};
   // Keep the two fixed record icons separate from the text beside them.
   const art=item.match(/^<span class="run-lantern( run-block)?"[^>]*>\s*<svg viewBox="([^"]+)"/);
   if(art)note.lantern={block:!!art[1],view:art[2],paths:Array.from(item.matchAll(/<path d="([^"]+)"(?: fill="([^"]+)")?(?: stroke="([^"]+)" stroke-width="([0-9.]+)")?\/>/g),m=>m.slice(1))};
   (label.startsWith("Last hit")?loss:goals).push(note);
  }
 }
 const title=victoryTitle(g);
 return {
  state:title?"VICTORY · ROUND "+pad(g.wave):g.quest?.complete&&!g.runStats?.firstLightAttempted?"LAST CALL COMPLETE":"GAME OVER",
  title:title||"Round",round:title?"":pad(count(g.wave)),rush:!!g.runStats?.rushHour,
  best:text(match(/<strong>([\s\S]*?)<\/strong>/)),next:text(match(/<\/strong>\s*<span>(.*?)<\/span>/)),
  progress:Number(match(/style="width:([\d.]+)%/)),...scorecard(g),loss,goals,seals,
  album:match(/class="run-album"><span>([^<]+)/).trim(),tally:match(/class="run-album"><span>[^<]*<b>([^<]+)/)
 };
}
if(checkpointOnly){if(!g.runStats?.streetReview)saveSoloProgress(g);return memo}
const result=describe(g);
result.records=Array.from(memo);
return result;
}
