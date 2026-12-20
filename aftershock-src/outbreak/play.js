import {stats,restockState} from './combat/arsenal.js';
import {aimStep} from './combat/index.js';
import {bindingPressed} from '../games/bindings.js';
import {gateRoom} from './garden.js';
import {gateStops} from './gardenCollision.js';
import {boardRoom,boardChoice} from './boards.js';
import {showBoards,clearBoards} from './visual/boards.js';
import {showGarden,clearGarden} from './visual/gardenGate.js';
import {knockTarget} from './skip.js';
import {fieldChoice} from './fieldChoice.js';
import {paradeToken} from './parade.js';
import {vergeLighting} from './verge.js';
import {xr,headTurn,headTilt,aimHeadset,placeSight} from '../games/headset.js';
import {localReach,readInteraction} from './touchpoint.js';
import {tideView} from './combat/tideStep.js';
import {prepareTide} from './combat/guestTide.js';
import {guestTrigger,clearGuestFire} from './combat/instant.js';
import {cameraWalk,sampleWalk,stopWalk,walkRay} from './camera/walking.js';
import {shoulderRay} from './camera/discharge.js';
import {powerNear,powerTarget} from './power.js';
import {lampTarget} from './afterglow.js';
import {fieldPress} from './visual/fieldEcho.js';
import {rescueTarget} from './rescue.js';
import {retireArt} from './cast/art/outfit.js';
import {retryGoal} from './results.js';
import {chartKeys,resetChart} from './chartKeys.js';
import {pad,pulling} from '../games/pad.js';
import {grid,poses,deposits,shotCover} from '../stage.js';
import {walk,aim,restart,prepare} from '../mover.js';
import {leaveMatch,modeFor} from '../games/entry.js';
import {guideInput,closePause} from './pause.js';
import {askReset} from '../games/reset.js';
import {Navigation} from './navigation.js';
import {showBells,clearBells} from './visual/peal.js';
import {drawMail} from './mail/motion.js';
import {restorePaper} from './mail/paper.js';
import {rememberBank} from './record.js';
import {requestHands,settleHands,clearHands} from './combat/guestHands.js';
import {teamSignals} from './teamSignals.js';
import {Crew,crewArrival,watchRecovery} from './network.js';
import {serviceNear,serviceOffer} from './gale.js';
import {shopChoice} from './survival.js';
import {passStep,guideGarage,mayPass} from './workshop.js';
import {readyStep} from './intermission.js';
import {submitVote} from './crewReady.js';
import {quietEncounterVoices} from './encounterVoices.js';
import {showActors,clearActors} from './actors.js';
import {present} from './combat/presentation.js';
import {guestKnife,forgetKnife} from './combat/guestKnife.js';

const fireLock=1,useLock=2,aimLock=4,swapLock=8,reloadLock=16,grenadeLock=32,lockAll=31;
let wasTouch=false,waiting=null,crew=null,home='',arrivals=null,spawnNumber=0,trigger=false,use=false,blocked=lockAll,dialog=false;
export function leaveSurvival(s,menu=false){
 s.zLamp=false;
 forgetKnife(s);
 closePause(s);
 s.zTideHand=null;
 clearGuestFire(s);
 stopWalk();
 clearBells();
 clearGarden();clearBoards();
 drawMail(null);
 clearHands(s);
 if(!crew&&!waiting)return;
 resetChart(s);
 s.zTeam=null;
 waiting=null;arrivals=null;s.zNoLanding=false;s.zLandingStart=0;
 if(crew){crew.retire(menu);crew=null;clearActors();present(null,null,[],0);}
 retireArt();
 s.zExit=false;s.outbreak=s.outbreakNav=null;s.zoom=0;s.tool=0;
 s.touch={};s.onTrigger=false;restart();
}
function navigation(s){
 const nav=new Navigation(grid,s.game,()=>s.status?.ship,aim);
 nav.bindBodies(s,poses,prepare,deposits);
 nav.cuts=()=>s.status?.outbreakCuts||0;
 nav.falling=()=>s.status?.outbreakFalling||null;
 return nav;
}
function seat(s,nav,enemies){
 const others=[];
 for(const t of having('suit')){
  const q=t.suit;
  if(q.radioID&&q.radioID!==s.owner&&q.mode===s.game&&q.loaded&&t.at&&Math.abs(Date.now()*.001-q.radioAt)<5)others.push(t);
 }
 const first=others.filter(t=>t.suit.radioID<s.owner).length;
 const occupied=others.map(t=>t.at);
 return nav.start(first,occupied,enemies)||nav.rescue({id:s.owner},occupied,enemies);
}
function place(p,at,look){
 p.x=at.x;p.y=at.y;p.z=at.z;restart();
 if(look){look.turn=at.yaw||0;look.tilt=-.035;look.locked=true;}
}
function controls(s,t,a,look,alive,lost,player,placementTouch){
 const touch=s.touch;
 // A phone can stay in touch mode even while a pad owns the next press.
 // Take a fresh edge before chart, Ready, ping and menu route that same step.
 if(!pointer.touch||!pad.active||pad.engaged||
     pad.A.pressed||pad.B.pressed||pad.X.pressed||pad.Y.pressed||pad.Start.pressed||
     pad.LB.pressed||pad.RB.pressed||pad.L3.pressed||pad.R3.pressed||pad.Back.pressed||
     pad.Up.pressed||pad.Down.pressed||pad.Left.pressed||pad.Right.pressed||
     pad.LT.pressed||pad.RT.pressed)s.zPad=pad.active;
 else if(!wasTouch)s.zPad=false;
 else if(pad.x||pad.y||pad.yaw||pad.pitch||pad.LT.held||pad.RT.held)s.zPad=true;
 wasTouch=pointer.touch;
 const reading=(s.zExit||s.zGuide)&&guideInput(s,t.walk,a,lost);
 // Keep the open sheet attached to its original controls when the
 // room ends. Only an action begun on the results may request replay.
 const results=lost&&!placementTouch&&!s.zExit&&!touch.reviewZ;
 // Last Ride Out gives the East Block reply one confirmation of its
 // own before A can restart the room or B can leave the match.
 if(!reading&&results&&s.survivalReport?.replyUntil>time.now&&
    (pad.A.pressed||pad.B.pressed||pad.Start.pressed||a.reset.pressed||
     a.stunts?.pressed||a.info.pressed||t.walk?.pause?.pressed)){
  s.survivalReport.replyUntil=0;
  return null;
 }
 if(!reading&&results&&!s.survivalReport?.team&&(a.det?.pressed||pad.X.pressed)){
  const action=s.survivalReport?.result?.goals?.find(g=>g.action)?.action;
  if(action&&s.survivalReport.seed===crew.world.seed)retryGoal(s,crew.world,action);
 }
 const menu=s.zExit||lost&&!placementTouch;
 if(!reading&&menu&&(touch.leaveZ||pad.B.pressed&&s.zPad)){
  // A ticket timeout must not reopen results or a stalled landing.
  leaveMatch(s,!!(lost||waiting||s.syncing)&&modeFor(room.name)==='public');
  leaveSurvival(s,!s.syncing);look.locked=false;return null;
 }
 if(!reading&&s.zExit&&modeFor(room.name)==='crew'&&pad.X.pressed)open('spawn:invite');
 if(!reading&&(touch.stayZ||s.zExit&&(pad.A.pressed||
    lost&&(a.info.pressed||t.walk?.pause?.pressed||pad.Start.pressed)))){
  if(lost)touch.reviewZ=true;
  s.zExit=false;
 }
 // During map sync the shared bindings withhold gameplay actions,
 // including the usual Start shortcut. Keep only its menu edge.
 else if(!placementTouch&&!reading&&!lost&&(touch.help||a.info.pressed||t.walk?.pause?.pressed||s.syncing&&s.zPad&&pad.Start.pressed))s.zExit=!s.zExit;
 const again=!reading&&results&&(a.reset.pressed||touch.restore||pad.A.pressed);
 // A slow frame may include multiple walking steps for one HUD draw.
 // Consume these click edges once so a tap cannot immediately unpause or
 // ask the host to restart a second time.
 if(touch.help||touch.stayZ||touch.restore||touch.leaveZ)
  touch.help=touch.stayZ=touch.restore=touch.leaveZ=false;
 const modal=s.zExit||lost;
 const transition=modal!==dialog;
 const chart=s.zChartLock=chartKeys(s,t.walk,a,pad,alive&&!placementTouch&&!modal&&!transition&&!s.syncing);
 if(transition){look.locked=!modal&&!s.zNoLanding;dialog=modal;blocked=lockAll;}
 const down=!!(a.fire.held||a.fire.pressed||touch.fire||!a.blockPointer&&!pointer.touch&&pointer.down&&(pointer.buttons&1));
 // Key T was rebuild in Last Ride Out. It may only request a board,
 // never a purchase. Remapped Use also works on keyboard, pad and touch.
 const rebuild=alive&&a.slow?.held&&boardChoice(crew.world,player,crew.nav)&&
  shopChoice(crew.world,player,crew.nav)===7&&fieldChoice(crew.world,player,crew.nav)===4&&
  (crew.world.powerOn||!powerNear(crew.nav,crew.world,player));
 const interact=!!(rebuild||a.det.held||a.det.pressed||touch.use||touch.keep||touch.gum||touch.heal);
 // Retire each inherited hold independently. Keeping aim down while
 // closing the menu must not swallow the next deliberate trigger pull.
 const aimHeld=a.alt.held||touch.aim;
 // Leaving the previous run can replace s.touch before this sample.
 const heldTouch=placementTouch||touch;
 const grenadeDown=a.four?.held||a.four?.pressed||a.gravity?.held||a.gravity?.pressed||pad.LB.held||pad.LB.pressed;
 const held=(down||heldTouch.fire?fireLock:0)|
  (interact||heldTouch.use||heldTouch.keep||heldTouch.gum||heldTouch.heal?useLock:0)|
  (aimHeld||heldTouch.aim?aimLock:0)|(a.next.held||heldTouch.next?swapLock:0)|
  (pad.Y.held||a.replay.held||heldTouch.reload?reloadLock:0)|(grenadeDown?grenadeLock:0);
 // Placement can be observed on the same step as a device edge from
 // the old view. Sample holds now and consume taps before sending a hand.
 if(placementTouch||chart)blocked=held;
 else if(!alive)blocked=crew?.nav.awaitingStart&&!modal?held:lockAll|(held&grenadeLock);
 else if(!modal)blocked&=held;
 const ready=alive&&!placementTouch&&!modal&&!transition&&!s.syncing&&!chart;
 // Original KeyZ / D-pad Right / touch lamp, local to this camera.
 // The shared bindings also map R3 to Sling. On foot R3 is Knife.
 // A held pass on a live Gale offer always keeps its existing meaning.
 // The donor's keyboard map owns number keys, but not R and Z.
 // Require the mapped key itself, not a phone map or a held pad Back.
 const desktopChart=!!(s.zChartHeld&&!s.zPad&&!s.zMapTap&&a.train?.held&&!s.pendingReset);
 const lampKey=a.sling?.pressed&&a.sling!==pad.R3;
 if(lost)s.zLamp=false;
 if(!s.hidden&&!s.loading&&(desktopChart&&lampKey||ready&&
   (touch.light||lampKey||pad.Right?.pressed&&!mayPass(crew.world,player,crew.nav))))s.zLamp=!s.zLamp;
 touch.light=false;
 const fire=ready&&down&&!(blocked&fireLock)&&!vergeLighting(player);
 let using=ready&&interact&&!(blocked&useLock);
 const aiming=ready&&aimHeld&&!(blocked&aimLock);
 // The original V shortcut only addresses a live transfer or Vesper.
 // It must never turn into a draw, a revive or a different purchase.
 const shortcut=ready&&!interact&&!use&&(a.inspect?.pressed||t.walk&&bindingPressed(t.walk,'hook'));
 const selecting=(using||shortcut)&&!use;
 const site=selecting?serviceNear(crew.world,player,crew.nav):null;
 let choice=selecting?shopChoice(crew.world,player,crew.nav,site):0;
 const quote=selecting?serviceOffer(crew.world,player,site,choice):0;
 if(shortcut)using=choice===3||choice===2&&player.gear.slot!==2&&player.gear['t'+player.gear.slot]>0;
 // A trigger held through a chart or menu is still down, but aim is
 // suppressed. Never turn Gum, Keep or Heal into the plain purchase.
 // Consume this Use hold too, so releasing aim alone cannot commit it.
 // A keyboard handoff can fence LT in the sampler before it reaches
 // aimLock. Exclude ordinary partial travel below the press threshold.
 if(a.det===pad.X&&(pad.X.pressed||pad.X.held)&&
    (pad.LT.held?blocked&aimLock:pad.leftContact&&!pulling('LT'))&&
    (choice===6||choice===2&&player.gear.slot!==2&&player.gear['t'+player.gear.slot]>0||
     (choice===4||choice===5)&&crew.world.phase==='break')){
  blocked|=useLock;choice=0;using=false;
 }
 // A tap addressed to a particular offer cannot turn into a different
 // transaction while the camera crosses the edge of a shop's range.
 // An ordinary 7 carrying a viewed slot can now start a paid Rain
 // Check or Last Stand. Cancel a stale special button at the source.
 if(choice&&(touch.gum&&choice!==6||touch.keep&&choice!==2||
    touch.heal&&((choice!==4&&choice!==5)||crew.world.phase!=='break'))){
  choice=0;using=false;
 }
 // A phone tap is addressed to the visible offer, including the free
 // ticket and the held slot. Never let camera motion retarget it.
 if(selecting&&(touch.use||touch.keep)&&(touch.service||quote)&&
    (touch.service?.nav!==crew.nav||!quote||touch.service.offer!==quote)){
  choice=0;using=false;
 }
 // The spare 7 + modifier code identifies a deliberate break-time heal.
 const heal=(choice===4||choice===5)&&crew.world.phase==='break'&&
  (touch.heal||aiming&&a.alt.held);
 // 24 opens the housing. The three claim codes carry the selected
 // slot in the low bits. Field cases and wall buys use a real viewed slot.
 const noSlot=choice>=24||choice===5&&player.gear.shell>=3&&!heal;
 if(choice>=24)choice-=16;
 if(heal)choice=15;
 const knife=ready&&!!(a.site?.pressed||a.fly?.pressed||pad.R3?.pressed||touch.knife);
 const stasis=ready&&!!(a.five?.pressed||pad.Up?.pressed||touch.stasis);
 const grenade=ready&&!(blocked&grenadeLock)&&!!(a.four?.pressed||a.gravity?.pressed||pad.LB?.pressed||touch.grenade);
 // Distinguish a breaker tap from a failed purchase or a hold to revive.
 const breaker=choice===7&&!touch.gum&&!touch.heal&&!touch.keep&&!crew.world.powerOn&&
  powerNear(crew.nav,crew.world,player)&&!rescueTarget(crew.world,player,crew.nav);
 const field=choice===7&&using&&!use&&!shortcut&&!breaker&&!touch.gum&&!touch.heal&&!touch.keep&&
  !rescueTarget(crew.world,player,crew.nav)?fieldChoice(crew.world,player,crew.nav):0;
 if(field)choice=field;
 const input={stasis,grenade,knife,choice,service:using&&choice?quote:0,viewed:noSlot||breaker||field?-1:player?.gear.slot,fire,pressed:fire&&!trigger,use:using,usePressed:using&&!use,
  keep:!field&&choice!==7&&using&&(heal||touch.keep||touch.gum||shortcut&&choice===2||aiming&&a.alt.held&&(choice===2&&player.gear['t'+player.gear.slot]>0||choice===6)),aim:aiming,
  reload:!placementTouch&&desktopChart&&a.replay.pressed||ready&&!(blocked&reloadLock)&&(a.replay.pressed||pad.Y.pressed||touch.reload),
  swap:ready&&!(blocked&swapLock)&&(a.next.pressed||touch.next||!!pointer.wheel&&!(s.zWheelEnd>time.now)),
  slot:ready?(a.one.pressed?0:a.two.pressed?1:a.three.pressed?2:-1):-1,restart:again};
 // A HUD press can span multiple walking steps. Retire one-shot taps
 // even if the chart or a menu owned the step. Keep held inputs live.
 touch.next=touch.reload=touch.knife=touch.grenade=touch.stasis=false;
 // A closed restock stays inert. Last Call shares its low choice
 // number but never carries an inventory slot.
 if(choice===6&&!field&&!input.keep&&(input.reload||crew.world.phase!=='break'||restockState(player.gear)!=='open'||player.points<100)){
  input.choice=7;input.use=input.usePressed=false;
 }
 // A held purchase at the time of a lethal hit is not a rescue.
 // A new press can start immediately, even on the first downed draw.
 if(!placementTouch&&player?.bloomTicks&&!modal&&!transition&&!s.syncing){
  if(!interact||!use)crew.nav.bloomArmed=true;
  input.use=interact&&crew.nav.bloomArmed;
 }else if(crew?.nav)crew.nav.bloomArmed=false;
 if(breaker&&input.usePressed)input.powerTarget=powerTarget(crew.nav.powerSite);
 if(choice===7&&input.usePressed&&!shortcut&&!breaker&&!field&&!touch.gum&&!touch.heal&&!touch.keep&&
    !rescueTarget(crew.world,player,crew.nav)){
  const lamp=lampTarget(crew.world,player,crew.nav);
  if(lamp){input.choice=0;input.keep=false;input.viewed=-1;input.powerTarget=lamp;}
 }
 if(field===2&&!crew.world.powerOn)input.powerTarget=knockTarget(crew.nav.callScan?.site);
 if(field===4&&input.usePressed&&crew.world.parade&&!rebuild&&!boardChoice(crew.world,player,crew.nav))input.powerTarget=paradeToken(crew.world,player,crew.nav);
 trigger=down;use=!!(held&useLock);
 return input;
}
// The map can resume syncing after admission. Lineup may have seen
// the final header while the landing or guest simulation was paused.
function resumeSave(probe,s,reset){
 const save=s.zSaveLease;
 if(!save||save.start!==s.admitted||save.reset!==reset)return;
 if(save.stamp>(probe.pendingAt||0)){
  probe.pendingAt=save.stamp;probe.pendingOwner=save.captain;
 }
 if(save.bank){
  for(const [one,b] of save.bank)rememberBank(probe,one,b.stamp,b.writer);
  save.bank=null;
 }
}
function travelAim(s,w,p,input,dt){
 const g=p.gear,hand=s.zGuestHand,slot=hand?.slot??g.slot;
 const gun=hand?.gun||stats(g['g'+slot],g['t'+slot]);
 if(!gun||gun.energy==='blade'||g.cycle||hand?.first||input.swap||
    input.slot>=0&&input.slot!==g.slot||s.hidden||s.loading||s.syncing)return 0;
 const drawing=hand?.swap?time.now-hand.swap.at<.19:g.draw>0;
 if(drawing)return 0;
 const loading=hand?.load||hand?.reload||!hand&&g.reload||
  input.reload&&g['a'+slot]<gun.size&&g['r'+slot]>0&&!(p.treat===1&&p.treatTicks>0);
 const aim=input.aim&&!loading&&!input.knife&&!(s.zKnifeLeft>0)&&!(p.knifeUntil>w.time);
 return aimStep(s.zoom||0,gun,aim,Math.min(.071,dt));
}
export function playSurvival(s,t,a,p,c,look,dt,issue,streetTurn=0){
 const tick=Math.floor(time.now*60)+1,reset=s.resetTick+1;
 cameraWalk.valid=false;
 if(!s.admitted||s.pendingReset){clearHands(s);return;}
 // A restore pauses the crew simulation. Keep Back responsive and
 // require a release before any held trigger can enter the next hand.
 if(s.syncing){
  if(crew?.nav)crew.nav.resumePlacement=true;
  clearHands(s);
  if(s.outbreakNav){
   s.outbreakNav.readyFrame=0;
   controls(s,t,a,look,false,false);
  }
  return;
 }
 const beforeTouch=s.touch;
 let placementTouch=null;
 if(!crew||home!==room.name||crew.heat!==s.admitted||crew.reset!==reset||crew.owner!==s.owner){
  // A late visitor can arrive while the last deck is underwater or
  // between two structural updates. Stay out of the control roster and
  // keep Back available while waiting for an actual landing.
  if(!waiting||waiting.room!==room.name||waiting.heat!==s.admitted||waiting.reset!==reset||waiting.owner!==s.owner){
   leaveSurvival(s);
   waiting={room:room.name,heat:s.admitted,reset,owner:s.owner,check:0,retain:true};
   s.outbreakNav=navigation(s);
   s.zExit=dialog=false;blocked=lockAll;
  }
  resumeSave(waiting,s,reset);
  const nav=s.outbreakNav||(s.outbreakNav=navigation(s));
  if(tick<waiting.check)watchRecovery(waiting,tick,true);
  if(tick<waiting.check){
   controls(s,t,a,look,false,false);return;
  }
  const arrival=crewArrival(s.admitted,reset,tick,waiting,s.owner,s.zStartLease);
  // Keep the menu and landing poll through a missing start row only
  // after this visitor has verified a save for the admitted run.
  s.zLandingStart=waiting.held?s.admitted:0;
  // An old public or invited start can arrive one draw before any
  // hands or saves. A wave-one write here would outrank the whole
  // returning crew. Give that first empty read one fixed lease only.
  // The named captain, new starts, fresh resets and solo can land now.
  // A lone anonymous stamp can disappear before its identity arrives.
  // It is no stronger than an empty read. Keep real lease deadlines.
  if(arrival==null&&!waiting.handLease&&!waiting.pendingAt&&!waiting.check&&s.zHeatSeen?.start===s.admitted&&
     s.zHeatSeen.captain!==s.owner&&tick-Math.max(s.admitted,reset)>=105)waiting.emptyUntil=tick+105;
  // A departing hand or a partial header can precede a friend's
  // final save. A returning writer still needs the full poll window
  // to see both of its own same-tick writes before reading either.
  waiting.forSave=arrival===undefined?waiting.pendingOwner!==s.owner:
   arrival===null&&tick<waiting.emptyUntil;
  if(arrival===null&&tick<waiting.emptyUntil){
   waiting.check=Math.min(tick+6,waiting.emptyUntil);
   s.zNoLanding=false;look.locked=false;
   controls(s,t,a,look,false,false);return;
  }
  if(arrival===undefined){
   // Retry on the actual save deadline even when it falls between
   // landing checks. A vanished header must not add another poll.
   waiting.check=waiting.pendingAt?Math.min(tick+6,waiting.pendingAt+105):tick+6;
   s.zNoLanding=false;look.locked=false;
   controls(s,t,a,look,false,false);return;
  }
  // Keep listening for a final save during the menu and between floor
  // checks. Neither a menu nor a flooded deck may create an input row.
  if(s.zExit||tick<waiting.landAt&&arrival?.phase!=='lost'){
   waiting.check=Math.min(tick+6,waiting.landAt>tick?waiting.landAt:Infinity);
   waiting.forSave=waiting.pendingOwner!==s.owner;
   controls(s,t,a,look,false,false);return;
  }
  nav.landing=arrival?.landing||null;
  // A verified loss is terminal for this reset. No one has to stand
  // on the flooded wreck to see the results or request Play again.
  const finished=arrival?.phase==='lost';
  const at=finished?null:seat(s,nav,arrival?.enemies||[]);
  if(!at&&!finished){
   waiting.landAt=tick+45;waiting.check=tick+6;waiting.forSave=waiting.pendingOwner!==s.owner;
   s.zNoLanding=true;look.locked=false;
   controls(s,t,a,look,false,false);return;
  }
  // Only a brand-new solo run can wait for its first action. Rejoining
  // a live bank never pauses the world, even during the first wave.
  nav.awaitingStart=!arrival&&modeFor(room.name)==='solo';
  // The landing poll may just have decoded the last save. Give that
  // verified copy to the first crew scan as well as any earlier one.
  const {visits,pendingAt,pendingOwner,bank,held}=waiting;
  waiting=null;s.zNoLanding=false;s.zLandingStart=0;
  if(at)place(p,at,look);else look.locked=false;
  crew=new Crew(s.admitted,reset,s.owner,t.player,nav,tick);home=room.name;
  crew.visits=visits;crew.pendingAt=pendingAt;crew.pendingOwner=pendingOwner;crew.bank=bank;
  if(held&&held.world===arrival)crew.arrival=held;
  // A rescue from before this visit has already happened. Acknowledge
  // it with the new safe landing, rather than teleporting a returning
  // survivor into the crowd at their old position on the next frame.
  // A visitor reference may arrive later than the page. Keep only the
  // arrival counters so a subsequent rescue still moves that player.
  arrivals=new Map(arrival?.players.map(q=>[q.id,q.respawn]));
  spawnNumber=arrivals.get(crew.id)||0;
  trigger=use=dialog=false;blocked=lockAll;placementTouch=beforeTouch;
  s.outbreakNav=nav;s.fly=s.slow=s.hidden=s.help=s.armory=s.odMenu=false;
  s.rail=s.north=s.station=-1;s.cinema=s.map=s.wait=s.zoom=0;
  s.tool=9;s.hit=null;s.breech=false;s.waterfront=s.game===5;time.scale=1;
 }
 if(crew.nav?.resumePlacement){
  placementTouch=beforeTouch;crew.nav.resumePlacement=false;
 }
 // Restore a retired local navigation cache in place. Keep the elected
 // host, action counters and the shared run, including the last landing.
 if(!crew.nav?.cuts||!crew.nav.validStations||!crew.nav.beginStep||
    s.game===5&&(!crew.nav.inPool||!crew.nav.poolGuard||!crew.nav.poolTurn||!crew.nav.toeHold)){
  const nav=navigation(s);
  nav.landing=crew.world?.landing||crew.nav?.landing||null;
  nav.awaitingStart=crew.nav?.awaitingStart;
  crew.nav=nav;
 }
 s.outbreakNav=crew.nav;
 if(!crew.isHost&&s.zSaveLease)resumeSave(crew,s,reset);
 // During a map resync only lineup sees the departing writer's hand.
 // A seated guest skips crewArrival. Keep all dates until the lease
 // ends, since a successor's hand can arrive before its first bank.
 if(!crew.isHost&&crew.source)crew.visits=s.zStartLease?.visits;
 s.respawn=false;
 const w=crew.world,player=w?.players.find(q=>q.id===crew.id);
 crew.nav.solo=crew.solo&&(!w||w.players.length<=1);
 crew.nav.crewVotes=!crew.solo;
 if(player&&spawnNumber!==player.respawn){
  // Drop taps sampled from the old camera between authority updates.
  // The next deliberate press starts at the host's acknowledged count.
  crew.edges=player.seat===crew.owner?player.edges:0;
  crew.fields=player.seat===crew.owner?player.fields>>>16&255:0;
  crew.knifeCount=player.seat===crew.owner?player.knifeCount||0:0;
  crew.slot=crew.action=0;blocked=lockAll;s.recoil=0;
  spawnNumber=player.respawn;place(p,player);placementTouch=beforeTouch;
 }
 const lost=w?.phase==='lost',alive=!!player&&player.hp>0&&!lost;
 const exiting=s.zExit;
 const reach=localReach(crew,player,p,spawnNumber),useBefore=crew.edges;
 const input=controls(s,t,a,look,alive,lost,reach,placementTouch);
 if(!input)return;
 guestKnife(s,crew,w,player,input);
 // The controller's menu confirmation is also Jump. Leave that edge
 // with the menu, including when the wave is waiting for input.
 // Keep the room heartbeat and input releases moving behind a solo
 // pause. The writer independently checks the live hand count before
 // stopping the wave, so a second seat always keeps the clock running.
 crew.nav.soloPaused=!!(s.zExit&&crew.nav.solo&&crew.isHost&&player&&!lost);
 requestHands(s,crew,w,player,input,dt);
 if(crew.nav.solo)crew.nav.bellBlocked=!!(s.zChartHeld||s.hidden||s.syncing||s.loading||s.pendingReset);
 const canMove=alive&&!exiting&&!s.zExit;
 if(crew.nav.awaitingStart&&w){
  // Use mapped inputs after the menu and trigger guards, including the
  // phone stick and controller. Mouse hover alone must not start a wave.
  if(!crew.isHost||w.frame>1||canMove&&(input.fire||input.aim||input.use||input.swap||input.slot>=0||
     input.grenade||input.stasis||input.knife||input.reload||a.jump.pressed||a.lower.pressed||s.touch.jump||s.touch.lower||
     Math.abs(a.move.right)+Math.abs(a.move.forward)>.02))crew.nav.awaitingStart=false;
 }
 // Keep walking. An inherited Ready or Pass hold must first be
 // released, even if the new position is eligible for that action.
 const canAct=canMove&&!placementTouch;
 if(placementTouch&&placementTouch!==s.touch){
  s.touch.ready=!!placementTouch.ready;s.touch.pass=!!placementTouch.pass;
 }
 const pass=s.zPad?pad.Right?.held:pointer.touch?s.touch.pass:a.inspect?.held||a.hook?.held&&a.hook!==pad.LB&&a.hook!==t.walk?.hookAux;
 if(pass||crew.nav.passDown)passStep(crew.nav,w,player,pass,canAct&&crew.isHost&&!input.use&&!s.zChartHeld&&!input.knife);
 const press=s.zPad?pad.Down?.held:pointer.touch?s.touch.ready:a.stunts?.held;
 if(press||crew.nav.readyDown){
  readyStep(crew.nav,w,player,press,canAct&&crew.isHost&&!input.use&&!s.zChartLock);
 }
 if(crew.nav.crewVotes)input.ready=submitVote(crew.nav,w,reach,press,canAct&&!input.use&&!s.zChartLock);
 const turn=headTurn(look),tilt=headTilt(look);
 const gx=p.x,gy=p.y,gz=p.z;
 if(w){gateRoom(w,crew.nav);boardRoom(w,crew.nav);}
 let offset=0;
 if(canMove&&!player.gear.edgeMaskHi){
  // Move with the local sight, including a guest's pending hand. Reuse
  // the focus last displayed rather than waiting for an older host pose
  // or integrating a second aim state through draws, reloads and pauses.
  const streetAds=travelAim(s,w,player,input,dt);
  offset=walk(t,{...a,hook:null,toggleGrapple:false,streetAds,streetTurn},p,dt,turn,!!s.touch.jump,tilt,look);
 }
 if(canMove&&gateStops(crew.nav,gx,gy,gz,p.x,p.y,p.z)){
  p.x=gx;p.z=gz;
 }
 // A real upward jump is required. Holding jump against a ceiling or
 // swimming through the hull cannot answer a Shell block.
 crew.nav.beatAir=canMove&&s.zLift>0;
 if(crew.nav.bloom){
  // Bloom follows live movement intent even with a zombie in the way.
  const x=canMove?a.move.right:0,z=canMove?a.move.forward:0,sn=Math.sin(turn),cs=Math.cos(turn);
  crew.nav.bloom.dx=cs*x-sn*z;crew.nav.bloom.dz=-sn*x-cs*z;
 }
 if(!alive&&player&&!lost){p.x=player.x;p.y=player.y;p.z=player.z;}
 c.x=p.x;c.z=p.z;c.y=p.y+(alive||!player?s.eye+(me.reduceMotion||xr.active?0:offset):.66);
 const dir={dx:-Math.sin(turn)*Math.cos(tilt),dy:Math.sin(tilt),dz:-Math.cos(turn)*Math.cos(tilt)};
 let shotEye=c;
 if(xr.active&&canMove&&alive){
  const ray=aimHeadset(c,look,aim,100);
  if(ray){dir.dx=ray.dx;dir.dy=ray.dy;dir.dz=ray.dz;}
  const depth=aim(c.x,c.y,c.z,dir.dx,dir.dy,dir.dz,100)?.d;
  placeSight(c,dir.dx,dir.dy,dir.dz,depth);
 }else if(canMove&&alive){
  const sight=walkRay(cameraWalk,time.now,input,turn,tilt,c,dir,!!me.reduceMotion);
  shoulderRay(s,w,player,input,dir,sight?.turn??turn,sight?.tilt??tilt);
  if(sight)shotEye=sight;
 }
 // Only a non-shooting, incapacitated hand can carry a crawl
 // direction. The writer independently clips each step to solid ground.
 if(!alive&&player&&!lost&&!s.zExit&&!exiting&&player.downUntil>w.time&&
     Math.hypot(a.move.right,a.move.forward)>.01){
  input.crawl=true;
  dir.dx=Math.cos(turn)*a.move.right-Math.sin(turn)*a.move.forward;
  dir.dz=-Math.sin(turn)*a.move.right-Math.cos(turn)*a.move.forward;dir.dy=0;
 }
 guestTrigger(s,crew,player,input,dir,shotEye,tick);

 if(crew.nav?.solo)crew.nav.skipSlide=(s.zSlideLean||0)>.001;
 crew.submit(tick,p,shotEye.y-p.y,dir,input,spawnNumber);
 fieldPress(s,crew,input,tick,player);
 crew.delivery=s.delivery;
 if(crew.nav)crew.nav.shotCover=shotCover;
 const submitted=crew.id;
 crew.update(tick,dt,e=>{
  // Structural receipts refer to the page actually posting the strike.
  // Player attribution for hits and points stays in the shared snapshot.
  issue({...e,owner:s.owner});
 },()=>askReset(s,time.now,Date.now(),strike=>spawn({strike})));
 if(crew.id!==submitted)spawnNumber=arrivals?.get(crew.id)||0;
 const world=s.outbreak=crew.world;
 if(!world){clearHands(s);return;}
 world.localId=crew.id;world.yaw=turn;
 crew.nav.voiceGuest=!crew.isHost&&!crew.solo;
 const self=world.players.find(q=>q.id===crew.id);
 restorePaper(world,self,crew.nav);
 guestKnife(s,crew,world,self);
 guideGarage(crew.nav,world,self);
 readInteraction(s,crew,self,p,input,spawnNumber,time.now,useBefore);
 if(placementTouch){
  if(s.zTeam)s.zTeam.touchPress=false;
 }else teamSignals(s,crew,world,self,tick,a,pad);
 const g=self?.gear,up=self?.hp>0&&world.phase!=='lost';
 s.tool=up&&g.slot===2&&!g.cycle&&!(self.knifeUntil>world.time)?0:9;s.zoom=up?g.ads:0;
 tideView(crew.nav,p,c,up?self:null,dt,restart);
 const at=t.at,kit=t.suit;
 at.x=p.x;at.y=p.y;at.z=p.z;t.rotation.y=turn;
 kit.weapon=s.tool;kit.pitch=tilt;kit.crouch=up?1.65-s.eye:.95;
 // Only the local foreground can preview a slot. The suit sent to the
 // rest of the crew continues to report the confirmed weapon.
 settleHands(s,crew,world,self);
 prepareTide(s,crew,world,self,input,tick);
 if(up&&!g.cycle){
  const knife=s.zKnifeLeft??((self.knifeUntil||0)-world.time);
  s.tool=(s.zPendingSwap??g.slot)===2&&!(knife>0)?0:9;
 }
 kit.pace=up?s.step:0;kit.stride=s.bob;kit.kick=g?.recoil||0;kit.grapple=0;
 const events=crew.events();
 if(self&&self.respawn!==spawnNumber)s.recoil=0;
 else if(up&&pointer.touch)for(const e of events)if(e.owner===crew.id&&e.kind===101&&
    (crew.isHost||crew.solo||e.weapon===12&&!s.zTideHand)){
  s.recoil=Math.max(s.recoil||0,e.weapon===2?1:e.weapon===12?.36:.25);
 }
 showGarden(world,crew.nav,c);showBoards(world,crew.nav,c,self);
 showBells(s,world,self,crew.nav,dt);
 if(!crew.nav.soloPaused)drawMail(up&&crew.nav.solo&&!s.hidden&&!s.syncing&&!s.loading&&!s.pendingReset?world.mailView:null);
 if(!crew.nav.soloPaused||world.players.length!==1||world.phase==='lost'){
  showActors(world,dt,crew);present(world,self,events,dt,!!input.aim&&!(s.zKnifeLeft>0),modeFor(room.name)!=='solo',c,tilt);
 }else quietEncounterVoices();
 // Use the same locally presented focus as the hands, including a
 // guest's first frame between bank updates. Never resample the look.
 if(cameraWalk.valid&&up&&canMove&&!g.edgeMaskHi&&!xr.active&&!self.away&&
    !crew.nav.soloPaused&&p.x===cameraWalk.x&&p.y===cameraWalk.y&&p.z===cameraWalk.z){
  sampleWalk(cameraWalk,time.now,turn,s.zoom,!!me.reduceMotion,!!pointer.touch&&!s.zPad);
 }else stopWalk();
}
