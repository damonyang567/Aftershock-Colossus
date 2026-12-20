// One power switch and one authoritative Use edge across mouse, pad and
// touch. Only the local survivor's own vote may change on that edge.
import {lightGuide} from './chartPath.js';
import {soloTarget,soloUse,soloStep,soloObjective,soloMarker,soloNotice,soloProgress,needsLantern,atLight} from './firstLight.js';
import {teamTarget,teamUse,teamUpdate,teamObjective,teamMarker,teamNotice,teamReturning} from './teamLight.js';
const target=(w,p,nav)=>nav.solo?soloTarget(w,p,nav):teamTarget(w,nav,p);
export function finaleAvailable(w,p,nav){
 return !!(w?.powerOn&&p?.hp>0&&nav&&target(w,p,nav));
}
export function useFinale(w,p,nav,input){
 if(!w.powerOn||!input?.usePressed||input.stale||input.unconfirmed||input.powerRequest||
    input.choice!==7||input.keep||input.viewed!==-1||input.knife)return false;
 const t=target(w,p,nav);
 // The HUD can poll several times per hand. Only the writer needs to
 // verify the survivor's exact footing on a fresh switch press.
 if(!t||nav.solo&&!nav.supported(p,true))return false;
 return nav.solo?soloUse(w,t):teamUse(w,nav,p,{usePressed:true,lightChoice:t.choice});
}
export function finaleStep(w,nav,active,hands,commit){
 if(w.phase==='lost'||!w.firstLight&&!w.teamLight&&w.lastCall?.stage!=='done')return;
 if(nav.solo){
  if(w.players.length!==1||!w.firstLight)return;
  const stage=w.firstLight.stage,party=w.firstLight.party;
  const p=active[0]?.[0];
  if(p)soloStep(w,nav,p,hands[0]?.id===p.id?hands[0]:hands.find(h=>h.id===p.id));
  if(stage!==w.firstLight.stage||party!==w.firstLight.party)commit?.();
 }else{
  const phase=w.teamLight?.phase;
  teamUpdate(w,nav,active,hands);
  if(phase&&phase!==w.teamLight?.phase)commit?.();
 }
}
export function finaleReturning(w){
 return w?.phase==='break'&&(w.firstLight?.stage==='lit'||w.firstLight?.stage==='carry'||teamReturning(w));
}
export function finaleObjective(w,nav,p){
 if(!w?.powerOn||!p?.hp||p.away||!nav||w.phase==='lost'||w.lastCall?.stage!=='done')return null;
 return nav.solo?soloObjective(w,nav,p):teamObjective(w,nav,p);
}
export function finaleMarker(w,nav,p){
 if(nav)nav.lightGoal=finaleObjective(w,nav,p);
 if(!nav?.lightGoal?.firstLight)return null;
 return nav.solo?soloMarker(w,nav):teamMarker(w,nav,p);
}
export function finaleNotice(w,p){return w.firstLight?soloNotice(w):teamNotice(w,p);}
function direction(w,p,goal,nav){
 const q=goal.p;
 if(nav.solo&&goal.firstLight?atLight(nav,p,q,!!goal.walkReach):
    Math.abs(p.y-q.y)<=.58&&Math.hypot(p.x-q.x,p.z-q.z)<=(q.radius||2.4)&&(!nav.clear||nav.clear(p,q)))return 'HERE';
 const guide=lightGuide(w,p,q,nav);
 if(guide.route?.blocked){goal.cutOff=true;return 'No clear path';}
 const metres=guide.route?.length??Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
 // Use the radar's checked walk, including bends. Blasting a shortcut
 // removes the sprint warning on the same revision as the new bearing.
 if(goal.walkReach&&goal.walkReach<metres)goal.rush=guide.route?'Sprint · Follow the turn':'Sprint now · Stay on foot';
 return guide.direction+' '+(guide.route?'≈':'')+Math.round(metres)+'m';
}
// The bearing and deadline own the top line. Keep the radio legible
// underneath it, then fall back to the next action, never a second clock.
function soloHint(w,s,goal,notice,mini){
 const stage=s?.stage;
 if(goal.blocked)return mini?'No footing':'Clear debris · Stay on this level';
 if(goal.cutOff&&goal.firstLight)return 'Find a gap · Stay on this level';
 if(stage==='south'||stage==='north'){
  if(!w.left&&w.enemies.length<=3)return mini?'KEEP ONE ALIVE':goal.needBoost?'KEEP ONE ALIVE · Lure it close for 2×':'KEEP ONE ALIVE   ·   Light both rings before clear';
  const cut=stage==='south'?'1/2 · South Cut':'2/2 · North Cut';
  if(s.rate===2)return cut+' · 2× charge';
  if(goal.needBoost)return mini?'Need 2× · Lure one':'Need 2× · Lure a pursuer close';
  if(s.rate)return cut+' · Hold the ring';
  if(goal.p.rim)return cut+' · Take the lit edge';
  if(s.charge)return cut+' · Charge fading';
  if(s.note===6)return 'Line 4   “South’s lit. Now north!”';
  return mini?cut:cut+' · Close pursuer gives 2×';
 }
 if(stage==='carry'||stage==='lit'&&w.phase==='break'){
  if(s.note>=24&&notice)return notice.text;
  if(goal.rush)return goal.rush;
  if(goal.p.rim)return mini?'Take the lit edge':'Rubble · Run through the lit edge';
 }
 if(stage==='carry')return s.party===7?'Block Party · Bring it home!':'Line 4   “Now bring it home!”';
 if(stage==='lit'){
  if(w.phase==='break')return needsLantern(s)?'South median · Run through the light':'Line 4   “Run to your front step!”';
  if(notice)return notice.text.slice(notice.text.lastIndexOf('\n')+1);
  const left=w.left+w.enemies.length;
  if(s.party&&s.party!==7){
   const next=s.party===5?'south':s.party===6?'north':'each';
   return left+' left · Lead 3 through '+next+' light';
  }
  return left+' left · '+(s.party===7?'Block Party lit':goal.p.name);
 }
 if(stage==='queued')return mini?'Cancel at power':'Cancel at the switch before the wave';
 return notice?.text||(w.guardPrize?'Preview at power switch':'Clear the Guard round');
}
export function finalePrompt(w,p,nav,use,mini){
 if(!w?.powerOn||!nav||!p?.hp||p.away||w.phase==='lost'||w.lastCall?.stage!=='done')return null;
 const t=target(w,p,nav),s=w.firstLight,c=w.teamLight;
 const notice=finaleNotice(w,p),team=!nav.solo;
 const name=team?'Home Together':'First Light';
 if(t){
  const preview=t.choice===1,confirm=t.choice===2,round=team?c.round:t.round;
  const read=confirm&&(team?c.wait[31-Math.clz32(p.mark)]:s.ticks);
  const caption=preview?'PREVIEW':read?'ROUTE':confirm?team?'VOTE':'CONFIRM':'CANCEL';
  let title=use+'   '+(preview?'Preview '+name:confirm?(team?'Vote for ':'Confirm ')+'R'+round+' finale':'Cancel '+name);
  let note=preview?team?'Optional team finale · All must vote':t.late?'Last Lantern · Optional finale':'Optional finale · Read the route first':
   confirm?'Victory ends run · Walk away to decline':'Keep playing endless';
  if(preview&&notice?.tone==='expire')note=notice.text;
  if(!team&&t.choice===3)note='R'+round+' queued · Cancel to stay endless';
  if(team&&!preview&&c.votes&&confirm)note='A win ends the run · All must vote';
  if(read){
   title=team?'Split up · Hold both for 3s':'South → North · 30s';
   note=team?'30s · Clear wave · Meet at base':t.late?'Clear · 9s to lantern · 5s home':'Clear wave · 9s to get home';
  }else if(mini){
   title=use+' '+(preview?'Preview':confirm?(team?'Vote ':'Confirm ')+'R'+round:'Cancel');
   note=preview?(t.late?'Last Lantern':name):confirm?'A win ends the run':team?'Keep playing':'R'+round+' queued';
  }
  return {title,note,tone:t.color,enable:true,urgent:true,caption,progress:read?1-read/33:0};
 }
 const goal=nav.lightGoal=finaleObjective(w,nav,p);
 if(!goal&&!notice)return null;
 const failed=notice?.tone==='expire';
 const bearing=!failed&&goal?.p?direction(w,p,goal,nav):'';
 const title=failed||!goal?notice.text.split('\n')[0]:bearing?bearing+'   '+goal.text:goal.text;
 let note='Endless continues',progress=0;
 if(!failed&&goal){
  if(team){
   const split=c.phase==='live'||c.phase==='queued';
   note=notice?.text.split('\n').at(-1)||(split?goal.p.name+' · Hold both rings together':
    goal.firstLight?'Everyone to the front step':'All survivors must vote');
   if(c.phase==='live')progress=c.fill/1000;
   else if(c.phase==='home')progress=Math.min(1,Math.max(0,Math.round(w.nextWave*20)-w.frame)/180);
  }else{
   note=soloHint(w,s,goal,notice,mini);
   progress=soloProgress(w);
  }
 }
 return {title,note,tone:failed?notice.color:goal?.color||notice.color,progress,enable:false,urgent:true,caption:'USE'};
}
