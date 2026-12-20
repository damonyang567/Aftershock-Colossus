// Last Ride Out's run.js and recap.js. Each survivor retains one runStats
// identity from the first checkpoint to the end screen.
import {checkpointSolo,runReport} from './runReport.js';
import {loadStamps,stampProfile,savedStamps,finishStamps} from './stampBook.js';
import {courseFor} from './rain.js';
import {readLetters,retryPaper} from './mail/paper.js';
import {newBests,recordBests} from './history.js';

const tick=at=>Math.round(at*20);
const lethal=e=>e.kind===104||e.kind===105;
export function newFeats(){
 return {headRun:0,headshotStreak:0,crushKills:0,multiStart:-100,multi:0,multiKills:0,bestMulti:0,
  close:0,bloaterChainKills:0,rubbleCrawlerKills:0,rubble:new Set(),armed:new Set(),ocean:0};
}

// Action 10 is the replicated crawl out of debris. A natural crawler
// (kind 3) or a shot-off leg alone doesn't qualify. Retain the entrance
// until the actor dies, including when the killing shot removes it before
// the HUD draws. IDs live only as long as the active roster.
export function rememberEnemies(r,q){
 const enemies=q.enemies||[],f=r.feats;
 const changed=q.serial!==r.serial||r.types.size!==enemies.length;
 if(!changed&&!f.bloaters)return;
 if(changed)r.types.clear();
 f.armed.clear();f.bloaters=false;
 for(const e of enemies){
  if(e.kind===4){
   f.bloaters=true;
   if(e.action===1&&!e.crawl)f.armed.add(e.id);
  }
  if(!changed)continue;
  r.types.set(e.id,e.kind);
  if(e.action===10&&e.falling!==1&&e.falling!==2)f.rubble.add(e.id);
 }
 if(changed)for(const id of f.rubble)if(!r.types.has(id))f.rubble.delete(id);
 r.serial=q.serial;
}

// One group per one-second burst, counted on the second kill. A triple
// upgrades the double. The longer 48-tick combo is independent and the
// room's roundChain takes precedence when Ready extends its deadline.
function finish(r,at,n,head){
 const f=r.feats,t=tick(at),gap=t-tick(r.lastFinish);
 r.chain=(gap>=0&&gap<=48?r.chain:0)+n;
 r.lastFinish=at;r.peak=Math.max(r.peak,r.chain);
 if(head)r.head++;
 f.headRun=head?f.headRun+1:0;
 f.headshotStreak=Math.max(f.headshotStreak,f.headRun);
 if(t<f.multiStart||t-f.multiStart>20){f.multiStart=t;f.multi=0;}
 if(f.multi<2&&f.multi+n>=2)f.multiKills++;
 f.multi+=n;
 f.bestMulti=Math.max(f.bestMulti,f.multi);
}

// A bloater posts 121 (owner 0, mat = actor ID) *inside* damage, before
// the shooter's lethal cue. Its collateral increases kills without gun
// cues. Match the root by victim and tick, never by blast proximity.
export function trackFinishes(r,q,p,after,gap,start=0){
 const f=r.feats,delta=p.kills-r.kills,sea=(p.oceanKills||0)-f.ocean;
 f.ocean=p.oceanKills||0;
 if(delta<=0)return;
 const shots=[],bursts=[],events=q.events||[];
 let victims,crushed=0,firstCrush;
 for(let i=start;i<events.length;i++){
  const e=events[i];
  if(e.seq<=after||e.seq>q.event)continue;
  if(e.kind===121)bursts.push(e);
  else if(lethal(e)){
   if(e.victim)(victims??=new Map()).set(e.victim,e);
   if(e.owner===p.id)shots.push(e);
  }else if(e.kind===124&&e.owner===p.id&&e.tier>0&&e.mat>0){
   // The tier is the combo. Dead Line notices and surviving Guard
   // impacts also use 124, with tier zero. Preserve kill order here.
   firstCrush??=e;
   crushed++;shots.push(e);
  }
 }
 let unseen=delta-shots.length-sea;
 // On a crowded step the start of a collapse can fall out of the ring.
 // Subtract every prior crush from the first retained combo. Any kills
 // this still cannot prove leave the history partial, including at 511.
 if(gap&&unseen>0&&firstCrush&&!f.partial&&!f.partialCrush&&q.frame===r.frame+1&&tick(firstCrush.at)===q.frame){
  const proven=firstCrush.tier-f.crushKills-1;
  if(Number.isInteger(proven)&&proven>0&&proven<=unseen&&firstCrush.tier<=511){
   if(proven===unseen)shots.unshift({at:firstCrush.at,n:proven});
   crushed+=proven;unseen-=proven;
  }
 }
 if(unseen>=0&&sea>=0)f.crushKills+=crushed;
 // A missing piece of the shop ledger needn't discard a clean personal
 // streak. The signed kill delta proves whether any finishes are absent.
 if(gap&&unseen>0||unseen<0||sea<0){
  // A partial ring cannot prove an ordering or turn missing gunshots
  // into collateral. Start the next live streak on a clean receipt.
  f.headRun=f.multi=r.chain=0;
  f.partial=true;r.full=false;r.precise=false;
  return;
 }
 const beforeRubble=f.rubbleCrawlerKills,beforeClose=f.close;
 const oneBurst=bursts.length>0&&bursts.every(b=>tick(b.at)===tick(bursts[0].at));
 let root,chain=0;
 if(unseen&&bursts.length){
  let timed=0;
  for(const b of bursts){
   const shot=victims?.get(b.mat);
   if(shot&&tick(shot.at)===tick(b.at)){
    if(shot.owner===p.id)root=shot;
   }else if(f.armed.has(b.mat)&&(!root||b.seq>root.seq))timed++;
  }
  // A timed detonation pays for the bloater itself without a gun cue.
  // Only a previously armed bloater can start one. Unarmed bloaters
  // caught in that same burst are collateral, even in a crew.
  if(root&&oneBurst)chain=Math.max(0,unseen-timed);
  else if(timed&&oneBurst&&tick(bursts[0].at)===tick(p.killAt)&&!bursts.some(b=>victims?.has(b.mat)))
   chain=Math.max(0,unseen-timed);
  else f.partialBlasts=true;
 }
 f.bloaterChainKills+=chain;
 // Interleave unmarked finishes with the gun receipts in simulation
 // order. A bloater headshot counts before its body kills break the run.
 if(unseen)shots.splice(root?shots.indexOf(root)+1:shots.length,0,{at:root?.at??p.killAt,n:unseen});
 if(sea)shots.push({at:p.oceanAt??p.killAt,n:sea});
 let uncertain=false;
 if(unseen||sea){
  shots.sort((a,b)=>tick(a.at)-tick(b.at));
  uncertain=q.frame-r.frame>1&&(sea>1||unseen>0&&delta>1&&!oneBurst);
  if(uncertain)r.precise=false;
 }
 let streak=0,multi=0;
 if(crushed===delta&&crushed>1&&firstCrush.at===shots[shots.length-1].at){
  // A whole floor landing on one tick is one streak break and one
  // multi-kill group, even when every walker on the floor dies.
  finish(r,firstCrush.at,crushed,false);
  multi=f.multi;
 }else for(const e of shots){
  if(uncertain){
   if(e.kind===105)r.head++;
   f.headRun=f.multi=r.chain=0;
  }else finish(r,e.at,e.n||1,e.kind===105);
  if(e.kind===104&&e.weapon===17)f.close++;
  if(e.victim&&f.rubble.delete(e.victim))f.rubbleCrawlerKills++;
  streak=Math.max(streak,f.headRun);multi=Math.max(multi,f.multi);
 }
 // A crush or other collateral victim has no flesh cue. Reuse the gun
 // victim index to exclude survivors in one roster pass. Only credit
 // the remainder if this player accounts for every disappearance.
 if((unseen||sea||crushed)&&f.rubble.size){
  const excluded=victims||new Map(),gone=[];
  for(const e of q.enemies||[])if(e.hp>0&&!e.dead)excluded.set(e.id,e);
  for(const id of r.types.keys())if(!excluded.has(id))gone.push(id);
  if(gone.length===unseen+sea+crushed){
   for(const id of gone)if(f.rubble.delete(id))f.rubbleCrawlerKills++;
  }else if(gone.some(id=>f.rubble.has(id)))f.partialRubble=true;
 }
 // Never replay an old celebration on join, a rewind, or a frozen loss.
 const age=q.frame-tick(p.killAt);
 if(uncertain||r.frame<0||age<0||age>12||tick(p.killAt)<(q.eventFloor||0))return;
 const combo=p.roundChain?.chain??r.chain;
 return {chain,streak,multi,combo,crushed,close:f.close-beforeClose,rubble:f.rubbleCrawlerKills-beforeRubble};
}

const methods=['walker','sprinter','brute','crawler','burst','burnt','guard'];
function downCause(r,q,p){
 if(p.hp>0||!(p.attacker>0)||r.hurt!==p.hurtAt)return '';
 for(const e of q.events||[]){
  if(e.mat!==p.attacker||Math.round((e.at-p.hurtAt)*20)!==0)continue;
  if(e.kind===121)return 'burst';
  if(e.kind===122)return 'charge';
 }
 return methods[r.last];
}
// A paid Vesper cycle is a receipt immediately, but the tier is credited
// when the machine returns the gun. The free Amber Coil upgrades at once.
export const completedUpgrades=(r,p)=>Math.max(0,r.upgrades-(p.gear?.cycle>0?1:0));
// Last Stand adds a fighter to the wave total only when it enters.
// Count the active reserve on both sides of the fraction, just as the
// live chart includes it in "left". A paused side challenge doesn't count.
export function roundProgress(q){
 const reserve=q.lastStand?.fighting?q.lastStand.pending||0:0;
 const total=(q.total||0)+reserve,pending=(q.left||0)+reserve;
 let alive=0;
 for(const e of q.enemies||[])if(e.hp>0&&!e.dead)alive++;
 return {total,pending,zombiesAlive:alive};
}
export function combatStats(r,q,p,round){
 const f=r?.feats,full=!!r?.full;
 const earned=Number.isFinite(p?.earned)&&p.earned>=p.points?p.earned:
  full&&r.shop?p.points+r.spent:undefined;
 return {
  roundsSurvived:Math.max(0,round-(q.victory||q.teamVictory||q.phase==='break'||q.nextWave>0?0:1)),
  bestChain:r?.summary?.runStats?.bestChain??p?.roundChain?.bestChain??(p?.kills===0?0:undefined),
  headshots:f&&!f.partial&&r.head<=p.kills?r.head:undefined,headshotStreak:f?.headshotStreak,
  crushKills:f?.crushKills,round10Ticks:r?.round10Ticks||0,
  multiKills:f?.multiKills,bestMulti:f?.bestMulti,bloaterChainKills:f?.bloaterChainKills,
  rubbleCrawlerKills:f?.rubbleCrawlerKills,close:f?.close,
  partial:!f||!!f.partial,partialBlasts:f?.partialBlasts,partialRubble:f?.partialRubble,
  uncertainTiming:!r?.precise,upgrades:full?completedUpgrades(r,p):undefined,
  earned,spent:earned==null?undefined:earned-p.points
 };
}
export function stampStep(r,q,p,round){
 if(r.map!==2&&r.map!==5||r.result)return;
 let g=r.summary;
 if(!g){
  loadStamps();
  g=r.summary={coop:r.team,quest:{},post:{},cuts:{snapshot:()=>r.cuts},runStats:{coop:r.team}};
 }
 r.bests??=newBests(r.map,r.team);
 if(r.team){
  // Only a rescue raises the help window above 80 ticks. Ordinary hits
  // refresh it to 80. A long gap can hide an entire rescue or payment.
  if((p.rescueHelp||p.helpTicks>80)&&(!r.help||(p.rescueHelp||p.helpTicks)>r.help))r.rescues=(r.rescues||0)+1;
  if(q.frame-r.frame>60)r.missedRescue=true;
  r.help=p.rescueHelp??p.helpTicks;
  if(Number.isInteger(p.awardSerial)){
   if(r.teamKnown==null)r.teamKnown=true;
   if(p.awardSerial!==(r.award||0)){
    if(p.awardSerial!==((r.award||0)+1)%16)r.teamKnown=false;
    else if(p.awardKind>=4&&p.awardKind<=7)r.teamPoints=(r.teamPoints||0)+p.awardAmount;
    r.award=p.awardSerial;
   }
  }
 }
 if(p.bloomTicks)r.sawBloom=true;
 const stats=g.runStats;
 // Solo can leave after a clear or a speed run. Keep the bests at
 // those boundaries, preserving the comparison with the previous run.
 // A crew only settles personal records on its final checkpoint.
 if(q.phase==='lost'||!r.team&&(q.phase==='break'&&g.state!=='break'||round===10&&g.wave!==10)){
  const f=r.feats;
  recordBests(r.bests,{
   crushKills:!f||f.partial||f.partialCrush?0:f.crushKills,
   headshotStreak:!f||f.partial||!r.precise?0:f.headshotStreak,
   round10Ticks:r.round10Ticks||0
  });
 }
 g.wave=round;
 g.state=q.phase==='lost'?'over':p.bloomTicks?'down':q.phase==='break'?'break':'wave';
 g.quest.powered=!!q.powerOn;
 g.quest.complete=q.lastCall?.stage==='done';
 g.quest.echoes=q.lastCall?.echoes||0;
 g.post.draws=r.drew||p.gear?.post>0?1:0;
 r.cuts=q.cuts||0;
 stats.paperRoute=!!q.runStats?.paperRoute;
 if(p.roundChain)r.confirmedPeak=Math.max(r.confirmedPeak||0,p.roundChain.bestChain||0);
 stats.bestChain=p.roundChain?r.confirmedPeak:r.full&&r.precise?Math.max(r.confirmedPeak||0,r.peak):undefined;
 if(g.state!=='over'){
  if(!r.team)checkpointSolo(g,savedStamps,stampProfile);
  return;
 }
 g.time=q.lostAt||q.time;g.health=p.hp;g.kills=p.kills;g.points=p.points;
 Object.assign(g,roundProgress(q));
 g.gum=r.sawBloom&&!p.bloomSpent;
 // The real route closes over navigation and the whole rendered world.
 // Keep only its two report fields after the player returns to the menu.
 if(q.paperRoute)g.paperRoute={found:q.paperRoute.found,retry:q.paperRoute.retry};
 if(!r.team)g.rainCheck={circuit:courseFor(r.map)?.stations};
 stats.teamVictory=r.team&&(q.victory===4||!!q.teamVictory);
 stats.victory=stats.teamVictory||!r.team&&!!q.victory;
 stats.blockParty=!r.team&&q.victory===3;
 stats.firstLightAttempted=!!q.firstLightAttempted;
 stats.parade=q.runStats?.parade;
 stats.downCause=downCause(r,q,p);
 Object.assign(stats,combatStats(r,q,p,round));
 stats.rescues=r.rescues||0;stats.teamPoints=p.teamPoints??r.teamPoints??0;
 const records=savedStamps();
 const pages=!r.team&&g.paperRoute?.retry&&readLetters()?.pages;
 if(pages)records.push(['outbreak.letters.v1',JSON.stringify(pages)]);
 r.result=runReport(g,records);
 finishStamps(r.result.records);
 // A dropped co-op payment, a missing beginning, or a mid-run join
 // cannot prove a team total. Do not mislabel an unknown as a zero.
 if(r.team)r.result.goals=r.result.goals.filter(item=>
  item.label==='Teamwork'?p.teamPoints!=null||r.full&&r.teamKnown:item.label!=='Rescues'||r.full&&!r.missedRescue);
}
export function retryGoal(s,q,action){
 if(q.phase!=='lost'||q.victory||q.teamVictory||!s.touch||s.touch.reviewZ||s.touch.restore||s.touch.leaveZ||
    s.pendingReset||s.syncing||
    s.outbreakNav?.restartUntil>time.now)return;
 if(action==='retryPaper'){
  if(!retryPaper(q))return;
 }else if(action!=='retryPower'&&action!=='retryTicket')return;
 s.zRetry={map:s.game,seed:q.seed,action};s.touch.restore=true;
}
