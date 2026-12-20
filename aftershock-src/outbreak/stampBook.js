// Device-only subset of Last Ride Out's bwmenu restoredRecords. No profile,
// letters, room identifiers, scores or names are saved in the stamp book.
const key='aftershock.zombies.stamps.v1',book=new Map();
// Outbreak stamps.js runGoals order. The native report strips the
// SVG titles, so keep their short field instructions with the edition.
const common=team=>[
 ['power','Lights On','Restore power at the free switch near base.'],
 ['draw','First Draw',team?'Draw at Gale Post for 500 pts.':'Draw at Gale Post for 500 pts or use Ticket Twist.'],
 ['chain','High Five','Get 5 kills, at most 2.4 s apart.'],
 ['cuts','Garden Loop','Open North Cut and South Cut in one run for 400 pts each.'],
 ['guard','Crossing Guard','Defeat the Guard and clear round 6.'],
 ['call','Last Call','At Line 4, jump on the flash three times. Play the tape at base.']
];
export const stampGuides={
 solo:[...common(false),
  ['paper','Paper Route','Pin the pink letter and collect all 3 envelopes in one run.'],
  ['dawn','First Light','Bring the tape home, clear round 6 and return to the switch.']],
 team:[...common(true),
  ['night','Night Shift','Reach round 12 together.'],
  ['together','Home Together','After the tape and Guard, vote at base and bring everyone home.']]
};
// Match runGoals in runReport. A ring shows this run's confirmed progress
// only. A completed recording still needs playback to earn Last Call.
export function stampProgress(id,g,report){
 const stat=name=>parseInt(report?.stats?.find(row=>row[0]===name)?.[1],10);
 let n,total,unit,hint;
 switch(id){
  case 'chain':
   n=g?.runStats?.bestChain??stat('Highest combo');
   if(!Number.isFinite(n))n=stat('Best chain');
   total=5;unit='kills';break;
  case 'cuts':{
   const bits=g?.cuts?.snapshot?.();
   if(bits!==1&&bits!==2)return;
   n=1;total=2;unit='cuts';
   hint=(bits===1?'South':'North')+' Cut left. Open both for 400 pts each.';break;
  }
  case 'guard':n=g?.runStats?.roundsSurvived??stat('Rounds survived');total=6;unit='cleared';break;
  case 'call':
   n=g?.quest?.echoes;total=3;unit='echoes';
   if(n===3&&!g.quest.complete)return {fraction:.75,label:'Tape ready',hint:'Play the tape at the power switch.'};
   break;
  case 'paper':n=g?.paperRoute?.found;total=3;unit='envelopes';break;
  case 'night':n=g?.wave??Number(report?.round);total=12;unit='rounds';break;
  case 'dawn':case 'together':{
   // Tape, Guard and the return home must all be from the same run.
   // Never count an old stamp as a step towards this run's ending.
   if(!g?.quest)return;
   const tape=g.quest.complete,guard=g.runStats?.roundsSurvived>=6||g.wave>6;
   if(!tape&&!guard)return;
   if(tape&&guard)return {fraction:2/3,label:'Tape and Guard complete',hint:id==='together'?
    'Vote together at the switch, hold both cuts and return home.':
    'Confirm at the switch, hold South then North and return home.'};
   return {fraction:1/3,label:tape?'Tape played':'Guard cleared',hint:tape?
    'Clear round 6, then start the finale at the switch.':
    'Finish Last Call, then start the finale at the switch.'};
  }
 }
 if(Number.isInteger(n)&&n>0&&n<total)return {fraction:n/(id==='call'?4:total),label:n+'/'+total+' '+unit,hint};
}
const groups=new Map(['solo','team'].map(mode=>['outbreak.stamps.'+mode+'.v1',
 stampGuides[mode].map(s=>s[0])]));
const limits=new Map([['outbreak.parade.solo.v1',1],['outbreak.lastLantern.v1',12],['outbreak.blockParty.v1',12],
 ['outbreak.stamps.solo.sweep.v1',7],['outbreak.stamps.team.sweep.v1',12]]);
const knownSuffixes=new Set([...groups.keys(),...limits.keys()].map(k=>k.slice(9)));
function canonicalKey(k){
 if(typeof k!=='string')return null;
 if(groups.has(k)||limits.has(k))return k;
 const dot=k.indexOf('.');
 if(dot<1||dot>24||!/^[a-z][a-z0-9_-]*$/.test(k.slice(0,dot)))return null;
 const suffix=k.slice(dot+1);
 return knownSuffixes.has(suffix)?'outbreak.'+suffix:null;
}
const now=()=>typeof time==='undefined'?0:time.now;
let loading=false,loaded=false,dirty=false,busy=false,retryAt=0,refresh=false;
// Compare sets in die order. A delayed restore can contain the same
// stamps in a different order, or more than one copy of a stamp.
function normalized(k,v,old){
 if(typeof v!=='string'||v.length>4096)return null;
 if(limits.has(k))return /^[1-9]\d{0,5}$/.test(v)&&+v>=limits.get(k)?
  String(Math.max(+v,+(old||0))):null;
 const ids=groups.get(k);
 if(!ids)return null;
 try{
  const list=JSON.parse(v);
  if(!Array.isArray(list)||!list.every(id=>ids.includes(id)))return null;
  if(old)list.push(...JSON.parse(old));
  return JSON.stringify(ids.filter(id=>list.includes(id)));
 }catch{return null;}
}
function merge(k,v){
 const old=book.get(k);
 if(old===v)return false;
 v=normalized(k,v,old);
 if(v===null||old===v)return false;
 book.set(k,v);return true;
}
// The room clock can restart when a player changes rooms. Keep the wait
// bounded on either side of that change, and never spin on a rejected save.
function waiting(){return retryAt>0&&now()<retryAt&&retryAt<=now()+5;}
function flush(){
 if(!dirty||busy||!loaded||waiting())return;
 busy=true;dirty=false;
 function done(){busy=false;flush();}
 function failed(){
  // A missing acknowledgement can hide a successful write. Read again
  // before retrying to preserve any better or newer history on the device.
  busy=false;dirty=true;loaded=false;refresh=true;retryAt=now()+5;
 }
 try{storage.write(key,JSON.stringify([...book])).then(done,failed);}catch{failed();}
}
export function loadStamps(){
 if(loaded){flush();return;}
 if(loading||waiting())return;
 loading=true;refresh=false;
 function failed(){loading=false;retryAt=now()+5;}
 function restore(raw){
  // An unreadable or future-format book must never be replaced with our
  // (possibly empty) current session. Merge a late restore by union/max.
  if(raw!==null&&raw!==undefined&&raw!==''){
   if(typeof raw!=='string'||raw.length>4096)return failed();
   let rows;
   try{rows=JSON.parse(raw);}catch{return failed();}
   if(!Array.isArray(rows)||rows.length>groups.size+limits.size)return failed();
   let migrated=false;
   for(const r of rows){
    if(!Array.isArray(r)||r.length!==2)return failed();
    const ck=canonicalKey(r[0]);
    if(!ck)return failed();
    if(ck!==r[0])migrated=true;
    r[0]=ck;
    r[1]=normalized(ck,r[1]);
    if(r[1]===null)return failed();
   }
   if(new Map(rows).size!==rows.length)return failed();
   for(const [k,v] of rows)merge(k,v);
   if(migrated)dirty=true;
   else if(dirty&&rows.length===book.size&&rows.every(([k,v])=>book.get(k)===v))dirty=false;
  }
  loading=false;loaded=true;retryAt=0;flush();
 }
 try{
  if(typeof storage==='undefined'){failed();return;}
  storage.read(key).then(restore,failed);
 }catch{failed();}
}
function commitBook(){
 dirty=true;
 // A genuinely new distinction may supersede a failed write immediately.
 // Unchanged reports still respect the delay, as do all unreadable books.
 if(refresh)retryAt=0;
 loadStamps();
}
export const stampProfile={
 getItem:k=>{const ck=canonicalKey(k);return ck?book.get(ck)??null:null;},
 setItem(k,v){const ck=canonicalKey(k);if(ck&&merge(ck,v))commitBook();}
};
export const savedStamps=()=>[...book];
export function finishStamps(rows){
 let added=false;
 for(const [k,v] of rows)if(merge(k,v))added=true;
 if(added)commitBook();else loadStamps();
}
