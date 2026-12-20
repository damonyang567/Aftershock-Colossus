// Guest motion is local. A returned checkpoint is deliberately behind
// the camera. Use the feet that will travel with this press when choosing
// a target. All prices, items, timers, allies and outcomes stay in the
// writer's snapshot, and the writer repeats every range and sight check.
import {rescueTarget} from './rescue.js';
export function localReach(crew,p,feet,birth){
 if(crew.solo||!p||p.hp<=0||p.away||p.flightOwner||p.bloomTicks||p.seat!==crew.owner||p.respawn!==birth||
    p.gear?.edgeMaskHi||!feet||!Number.isFinite(feet.x+feet.y+feet.z))return p;
 const nav=crew.nav;
 let view=nav.reachView;
 if(view?.player!==p)nav.reachView=view={player:p,point:Object.create(p)};
 const a=view.point;
 a.x=Math.fround(feet.x);a.y=Math.fround(feet.y);a.z=Math.fround(feet.z);
 return a;
}
// play.js still has the full choice here, before the wire packs its
// low three bits. A field press and a weapon sale can share those bits.
function target(input){
 const n=input.choice;
 if(input.viewed===-1){
  if(!n&&!input.keep&&input.powerTarget)return 'lamp';
  if(n===1||n===3)return 'cut';
  if(n===2)return input.powerTarget?'knock':'call';
  if(n===4)return input.powerTarget?'race':'board';
  if(n===5)return 'armor';
  if(n===6)return 'tape';
  if(n===7)return input.powerTarget?'power':'finale';
  if(n===8||n===9||n===11||n===12)return 'garage';
  if(n===13)return 'verge';
  if(n===14)return 'supply';
  return '';
 }
 if(n===1||n===2)return 'gale';
 if(n===3)return 'vesper';
 if(n===4||n===5||n===15&&input.keep)return 'armor';
 if(n===6)return 'ammo';
 if(n===8)return 'supply';
 if(n===15||n===18||n===21)return 'counter';
 return n>8?'rack':'';
}
// A door unlock belongs to the room. A coil claim, Vesper tier, wall
// purchase or magazine belongs to the weapon held at the instant of Use.
function needsWeapon(key,n){
 return key==='garage'&&n!==8||key==='supply'&&n===8||key==='rack'||key==='vesper'||key==='gale'&&n===2;
}
// No outcomes are applied here. A pending press can affect only the
// current prompt, and is retired by the matching Use counter even when
// the transaction was declined. Discard it at a room or writer change.
export function readInteraction(s,crew,self,feet,input,birth,now,before){
 const nav=crew.nav,w=crew.world;
 const here=localReach(crew,self,feet,birth);
 // The map can stay open while walking. Keep it attached to our actual
 // deck even when the chart is consuming all of the Use buttons.
 nav.chartStep=here===self?null:nav.reachView;
 if(crew.solo||w?.phase!=='lost')nav.restartUntil=0;
 else if(input.restart&&crew.again)nav.restartUntil=now+1.2;
 if(here===self||!w||w.phase==='lost'||s.zExit||s.zGuide||s.syncing||s.pendingReset||s.zChartLock||
    s.zChartHeld||s.zMapTap||s.loading||s.hidden||nav.awaitingStart){
  nav.interaction=null;return;
 }
 let a=nav.interaction;
 if(!a||a.id!==self.id||a.seat!==self.seat||a.birth!==birth||a.seed!==w.seed||
    a.writer!==crew.source||now<a.now||w.frame<a.frame){
  nav.interaction=a={id:self.id,seat:self.seat,birth,seed:w.seed,writer:crew.source};
 }
 a.player=self;a.point=here;a.now=now;a.frame=w.frame;a.ready=!!input.ready;
 const knife=input.knife||self.knifeUntil>w.time,g=self.gear;
 if(a.wait){
  // Use the same verified round trip as the weapon hand. An active
  // delayed room should not redisplay a price while payment is pending.
  const tick=Math.floor(now*60)+1;
  const limit=tick<=crew.feedbackUntil&&self.handAt?Math.min(1.7,Math.max(.9,(tick-self.handAt+9)/60)):.9;
  const pending=a.wait;
  if(!((self.edges^pending.edge)&65280)||((crew.edges^pending.edge)&65280)||now-pending.at>limit||
     knife||pending.key==='board'&&!input.use||
     pending.slot!=null&&(!g||input.swap||input.slot>=0&&input.slot!==pending.slot||
      g.slot!==pending.slot||g['g'+g.slot]!==pending.gun||g['t'+g.slot]!==pending.tier)||
     Math.abs(here.y-pending.y)>.86||(here.x-pending.x)**2+(here.z-pending.z)**2>2.75**2)a.wait=null;
 }
 if(input.usePressed&&!knife&&((crew.edges^before)&65280)&&
     ((crew.edges^self.edges)&65280)){
  const key=target(input);
  a.wait=key?{key,choice:input.choice,edge:crew.edges,at:now,x:here.x,y:here.y,z:here.z,
   alt:input.keep,service:input.service}:null;
  if(a.wait&&needsWeapon(key,input.choice)){
   if(!g||input.swap||input.slot>=0&&input.slot!==g.slot)a.wait=null;
   else{a.wait.slot=g.slot;a.wait.gun=g['g'+g.slot];a.wait.tier=g['t'+g.slot];}
  }
 }
 const ally=input.use&&!input.service&&!knife&&rescueTarget(w,here,nav);
 if(!ally||ally.rescuer&&ally.rescuer!==self.id){a.help=null;return;}
 a.wait=null;
 if(!a.help||a.help.id!==ally.id||a.help.birth!==ally.respawn||a.help.confirmed&&!ally.rescuer){
  a.help={id:ally.id,birth:ally.respawn,at:now};
 }
 a.help.confirmed=ally.rescuer===self.id;
}
// Show initial pressure immediately, never an invented rescue. Before
// the writer observes this helper, only the first fifth can fill. After
// that, lead the received meter by at most two 20 Hz increments.
export function helping(a,ally){
 if(!a?.help||a.help.id!==ally.id||a.help.birth!==ally.respawn||
    ally.rescuer&&ally.rescuer!==a.id)return 0;
 const ours=ally.rescuer===a.id;
 const actual=ours?ally.revive||0:0;
 const limit=ours?Math.min(.97,actual+2/32):.2;
 return Math.max(actual,Math.min(limit,1/32+(a.now-a.help.at)/1.6));
}
// Match the visible action too. In particular another survivor can open
// the housing while our OPEN is in flight. It must never read as a claim.
const fieldLabels={
 cut:{OPEN:'Opening cut…'},knock:{KNOCK:'Knocking…'},call:{CALL:'Calling Line 4…'},
 tape:{PLAY:'Playing tape…'},board:{REBUILD:'Starting repair…'},race:{RACE:'Entering race…'},
 verge:{VERGE:'Requesting Verge…'},finale:{PREVIEW:'Checking route…',VOTE:'Sending vote…',
  CONFIRM:'Confirming return…',CANCEL:'Sending cancellation…'}
};
const lightLabels={DAZZLE:'Triggering light…',BUY:'Requesting light…'};
// A teammate may buy the light or cancel a ballot before our reply.
// Keep the first visible action attached to this local Use counter.
function actionLabel(wait,caption,labels){
 const label=labels[caption];
 if(typeof label!=='string')return '';
 wait.caption??=caption;
 return wait.caption===caption?label:'';
}
export function pendingLabel(wait,key,caption,canUse,gum,heal){
 if(!wait)return '';
 const n=wait.choice,field=fieldLabels[wait.key];
 if(field)return canUse&&(!key||key==='power'||key==='lamp')?actionLabel(wait,caption,field):'';
 if(wait.key==='counter'){
  if(key||!canUse)return '';
  if(n===15)return caption==='HEAL'?'Requesting heal…':'';
  if(caption!=='BUY'&&caption!=='SWAP'&&caption!=='UPGRADE')return '';
  wait.caption??=caption;
  return wait.caption!==caption?'':n===18?'Requesting Relay…':'Requesting Shell…';
 }
 if(wait.key!==key)return '';
 if(wait.alt&&key==='armor')return heal?'Requesting heal…':'';
 if(wait.alt&&key==='ammo')return gum?'Requesting gum…':'';
 if(!canUse)return '';
 if(key==='garage')return n===8?(caption==='OPEN'?'Opening coil housing…':''):
  caption==='COIL'?'Fitting Amber Coil…':'';
 if(key==='gale')return caption==='DRAW'&&n!==2?'Requesting draw…':
  caption==='TAKE'&&n!==1?(wait.alt?'Transferring tier…':'Requesting weapon…'):'';
 if(key==='rack')return caption==='REFILL'&&n>=16?'Requesting refill…':
  caption==='BUY'&&n<16?'Requesting weapon…':'';
 if(key==='supply')return caption==='AMMO'?(n===14?'Refilling both reserves…':'Requesting magazine…'):'';
 if(key==='power')return caption==='POWER'?'Requesting power…':'';
 if(key==='lamp')return actionLabel(wait,caption,lightLabels);
 if(key==='vesper')return 'Requesting upgrade…';
 if(key==='ammo')return 'Requesting ammo…';
 return key==='armor'?(n===5?'Requesting Shell…':'Requesting armor…'):'';
}
