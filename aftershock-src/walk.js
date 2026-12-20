import {grid as storyGrid} from './stage.js';
import {storyMenu,storyPlay,storyIssued,storyPlace,storyDispatch} from './story/entry.js';
import {controlReady,fired} from "./games/vitals.js";
import {xr,headTurn,headTilt,aimHeadset,placeSight,shotFeedback} from './games/headset.js';
import {postStrike} from './outbreak/cover.js';
import {pad,readPad,saveAim,resumeAim,aimPad,fence} from './games/pad.js';
import {padMenu,panelPress,panelButtons,deckChanged} from './games/padMenu.js';
import {finishPad,guardTools,padInputs,lateSeat,clearPlayInputs,keyboardPress,mappedInputs,refreshLayout,rejectThrow,waitForPack,canToggleLift,canWinch,winchStamp,resetToolTargets,portalStamp,canPortal,chargeStamp,switchWeapon,guardBrush,endStroke,canAim,awayFromJob} from "./games/bindings.js";
import {controlStep,hideControls,aimSpeed} from "./games/controls.js";
import {shipGo,shipControls,shipPrompt} from './od/controls.js';
import {visitProgress} from "./games/visitGift.js";
import {releaseWalk} from './outbreak/camera/walking.js';
import {markGift} from "./games/giftSteps.js";
import {currentLauncher,equipLauncher,cycleLauncher,hasOptions,nukeSpent} from './games/arsenal.js';
import {rayStep,releaseRay,stopRay} from './games/nova.js';
import {boat,resetBoat} from './games/marina.js';
import {foldControl,gravityControl,resetGrip,retireGrip,releasedGrip} from './games/fieldKit.js';
import {zombies,enterZombies} from './outbreak/enter.js';
import {lineup} from "./games/lineup.js";
import {modeFor,sharedCity} from "./games/entry.js";
import {speedrunInput} from './games/speedrun.js';
import {lessonMenu,lessonStep,sight,fracture} from './first/lesson.js';
import {start as opening,retryView} from './first/avenue.js';
import {clockText,roundMap} from "./games/rounds.js";
import {mine,airborne,trainUse,toggle,streetCar,pilotSeat,beginLift,resetLifts,nearVehicle,canDrive} from './games/triggers.js';
import {roofRun,dismount} from './games/roofRun.js';
import {flashRun,away} from './games/flashCamera.js';
import {lowPass,cancelPass} from './games/spotter.js';
import {wings,cutAway} from './games/wingCamera.js';
import {directory} from './games/directory.js';
import {stow,flyShot,idleMissile} from './games/strikecam.js';
import {firing,resetCircuit,circuitLost} from './games/firing.js';
import {askReset} from './games/reset.js';
import {dip,awaitImpact} from './games/kickoff.js';
import {resetHook,hookJump,hookSight} from './hook.js';
import {onFoot} from './games/loadout.js';
import {motorist,idleDriver,leaveDriver} from './games/driver.js';
import {flyship,idlePilot,leavePilot} from './games/pilot.js';
import {cancelHoist,sentHoist} from './games/longline.js';
import {shotNumber} from './games/shifts.js';
import {button,stamp,transmit,relayable} from './games/starter.js';
import {visitors,received,press,tracer,reportTurn} from './seat.js';
import {cycle,mechanism,launchCycle,resumeCycle} from './games/breech.js';
import {barrel,zeroRocket,zeroCannon} from './solid/rocket.js';
import {leave} from './games/ownShot.js';
import {muzzle} from './launcher.js';
import {desk} from './games/desk.js';
import {communityMap} from './games/community.js';
import {miamiID} from './miami/card.js';
import {derrickView,offCrane,idleCrane,releaseCrane} from './games/derrickView.js';
import {chase,standDown,cancelRaceRequest,cancelRelay,idleRace} from './games/chase.js';
import {lens} from './eye.js';
import {state as s,say,positions,sightlines,northViews} from './state.js';
import {walk,aim,aimSight,restart,clearance,quayStart} from './mover.js';
import {matter} from './solid/matter.js';
export const schema={
 layout:"u8[64]",controls:"button",leftOption:"button",quote:"button",slash:"button",backquote:"button",ctrlRight:"button",mouseBack:"button",mouseForward:"button",stuntsAux:"button",hookAux:"button",lowerAux:"button",fireAux:"button",altAux:"button",
 padA:"button",padB:"button",padX:"button",padY:"button",padLB:"button",padRB:"button",padLT:"button",padRT:"button",padStart:"button",padL3:"button",padR3:"button",padUp:"button",padDown:"button",padLeft:"button",padRight:"button",
 arrowL:"button",arrowR:"button",arrowU:"button",arrowD:"button",
 bulldozer:"button",portals:"button",gravity:"button",upKey:"button",downKey:"button",leftKey:"button",rightKey:"button",
 stunts:"button",hook:"button",winch:"button",contract:"button",hijack:"button",train:"button",sling:"button",other:"button",detailView:"button",cloud:"button",tower:"button",lens:"button",site:"button",night:"button",demo:"button",replay:"button",move:"stick",jump:"button",lower:"button",run:"button",fly:"button",fire:"button",alt:"button",
 one:"button",two:"button",three:"button",four:"button",five:"button",six:"button",seven:"button",eight:"button",nine:"button",
 reset:"button",info:"button",next:"button",det:"button",quiet:"button",inspect:"button",slow:"button",stats:"button",pause:"button"
};
export const starts={
 controls:"Comma",leftOption:"AltLeft",quote:"Quote",slash:"Slash",backquote:"Backquote",ctrlRight:"ControlRight",mouseBack:"Mouse3",mouseForward:"Mouse4",stuntsAux:"BracketLeft",hookAux:"Mouse1",lowerAux:"ControlLeft",fireAux:"Mouse0",altAux:"Mouse2",
 padA:"PadA",padB:"PadB",padX:"PadX",padY:"PadY",padLB:"PadLB",padRB:"PadRB",padLT:"PadLT",padRT:"PadRT",padStart:"PadStart",padL3:"PadL3",padR3:"PadR3",padUp:"PadUp",padDown:"PadDown",padLeft:"PadLeft",padRight:"PadRight",
 arrowL:"ArrowLeft",arrowR:"ArrowRight",arrowU:"ArrowUp",arrowD:"ArrowDown",
 bulldozer:"KeyB",portals:"KeyP",gravity:"KeyG",upKey:"KeyW",downKey:"KeyS",leftKey:"KeyA",rightKey:"KeyD",
 stunts:"Enter",hook:"KeyV",winch:"Digit0",contract:"Minus",hijack:"KeyJ",train:"KeyU",sling:"KeyZ",other:"KeyY",detailView:"KeyI",cloud:"KeyO",tower:"KeyL",lens:"BracketRight",site:"KeyM",night:"KeyN",demo:"KeyK",replay:"KeyR",jump:"Space",lower:"KeyC",run:"ShiftLeft",fly:"KeyF",
 fire:"Equal",alt:"ShiftRight",one:"Digit1",two:"Digit2",three:"Digit3",
 four:"Digit4",five:"Digit5",six:"Digit6",seven:"Digit7",eight:"Digit8",nine:"Digit9",reset:"KeyX",info:"KeyH",
 next:"KeyQ",det:"KeyE",quiet:"Backslash",inspect:"Semicolon",slow:"KeyT",stats:"F4",pause:["Escape","Backspace"]
};
const mats=[7,6,9,10,11,17,18,35,28,60];
const delay=[cycle,.101,.085,1.42,.275,.109,1.96,.365,.32];
const force=[.87,.092,.095,.36,.061,.12,.52,.49,.64];
const surfaceHint="Aim at a solid surface";
let num=0,nextGold=null;
let following=-1,lastMark=-1;
// A menu close edge can be missed (a round reset, a stunt camera, or
// the armory being dismissed after walk). Decide from the current view
// instead. This arms the next world click; Esc can still release the
// browser lock without changing the aim's request. Buttons stay clickable.
function mouseView(look,waiting){
 if(xr.active){if(look.locked)look.locked=false;return;}
 if(pointer.touch)return;
 // Survival owns its own exit, spawn and defeat screens.
 if(!waiting&&s.zombies)return;
 const free=waiting||s.speedrunComplete||s.lesson?.sheet||s.story&&s.story.phase!=='playing'||s.game===3||s.padPanel||s.armory||s.openShop||s.help||
  s.bindingOpen||s.odMenu||s.scout||s.runaway||s.oilRun||s.airshow||s.wing;
 if(!free&&(!s.ready||s.loading||s.entering||s.nextGame!==s.game))return;
 if(look.locked!==!free)look.locked=!free;
}
let lastMap=-1,lastReset=-1,lastRoom;
let mouseWas=0,releaseFire=false,releaseCut=false,releaseThumb=false;
const idleFire={pressed:false,held:false,released:false,time:0};
// Mouse0 and the raw pointer fallback can arrive a frame apart. Retire
// both together if a menu or a loss of aim interrupts a held shot.
function shipTrigger(a,touch,look,menu){
 if(xr.active){mouseWas=0;releaseFire=releaseCut=false;return;}
 const buttons=pointer.touch===false?pointer.buttons&3:0;
 const fresh=pointer.down&&(buttons&~mouseWas);
 const lost=mouseWas&&!pointer.touch&&look.locked===false;
 const hudPress=!pointer.down&&(buttons&1);
 mouseWas=buttons;
 if(menu||a.info.pressed||touch.help||hudPress||lost){
  releaseFire=!!(a.fire.held||buttons&1);
  releaseCut=!!(s.odRide?.type==='jet'&&a.alt.held);
  s.squeezed=false;
  if(s.rayLock||s.rayUntil)stopRay(s);
 }else{
  if(fresh&&look.locked===false)look.locked=true;
  // A HUD press can hide pointer.down until the box disappears. Wait
  // for both input paths to release before accepting another hold.
  // A new physical edge can follow a lost Mouse0 release. The ride
  // controls filter the stale auxiliary binding until it catches up.
  if(fresh&1||!(buttons&1)&&!a.fire.held)releaseFire=false;
  if(fresh&2||!(buttons&2)&&!a.alt.held)releaseCut=false;
 }
 // A retired mouse click can outlast the overlay. The controller has
 // its own release guard, so let its next fresh pull through.
 if(releaseCut&&a.alt!==pad.LT)a.alt=idleFire;
 // A sling interprets a synthetic release as a throw.
 if(releaseFire&&!s.carrying){
  // mappedInputs refreshes this view each step. Leave host buttons alone.
  if(a.fire!==pad.RT)a.fire=idleFire;
  if(!pointer.touch)touch.fire=false;
 }
}
// A deliberate hold after the second dart tracks the real falling load.
// Letting go returns control on that frame, looking where the load was.
function watchLine(a,touch,look,c,dt){
 const j=s.status?.job;
 if(following<0)return;
 if(!j||s.resetTick!==lastMark||s.tool!==10||s.playing||s.syncing||s.onboard||s.driving||s.help||
  !(a.fire.held||touch.fire||touch.followSafe)||a.alt.pressed||a.hook?.held||a.hook?.pressed||touch.hook||s.hookLine||me?.reduceMotion||j.phase==='lost'||j.phase==='won'){
  following=-1;return;
 }
 const age=time.now-following;
 if(age<.115)return;
 const r=s.status?.rig;
 const linked=r?.lines.some(p=>p.owner===s.owner&&p.truck&&(p.first===j.id||p.second===j.id));
 if(!linked&&j.phase!=='loading'){if(age>.74)following=-1;return;}
 const x=j.x-c.x,y=j.y-c.y,z=j.z-c.z,h=Math.hypot(x,z);
 if(h<.41)return;
 const yaw=Math.atan2(-x,-z)-look.turn,pitch=Math.atan2(y,h)-look.tilt;
 const gain=1-Math.exp(-dt*12.5),bound=4.55*dt;
 const move=d=>Math.min(bound,Math.max(-bound,d*gain));
 look.turn=look.turn+move(Math.atan2(Math.sin(yaw),Math.cos(yaw)));
 look.tilt=look.tilt+move(pitch);
}
function grip(a,touch,c,dx,dy,dz){
 const hail=touch.volley||s.callAt>=0&&a.sling.held&&time.now-s.callAt>=.215;
 const quick=hail&&!a.fire.held&&!touch.fire&&!a.fire.pressed;
 const down=!!(a.fire.held||a.fire.pressed||touch.fire||hail);
 if(!s.carrying){
  s.cancelGrip=false;
  if(!down||s.wait>0||s.tool!==9||a.alt.held)return;
 }
 const pose={ox:c.x,oy:c.y,oz:c.z,dx,dy,dz};
 // Keep the carried taxi inside a narrow phone's sight, clear of
 // Spawn's right bar. Record the grip width with the physical input.
 if((s.lesson||s.story)&&canvas.width<canvas.height)pose.x=Math.max(.57,Math.min(1,1.1*canvas.width/canvas.height));
 const use=s.carrying&&(a.det.pressed||touch.use);
 if(s.carrying)touch.use=false;
 if(!s.carrying){
  beginLift(issue({...pose,tool:10,alt:!!quick,mat:quick&&(a.run.held||touch.volley)?27:0}));
  s.fetching=!!quick;
  s.carrying=true;s.lastShot=time.now;
  s.gripUpdate=time.now;s.gripAim=pose;
 }else if(s.cancelGrip||!down||a.alt.pressed||s.tool!==9){
  // A simultaneous Arm and release is a safe Drop on every input.
  const drop=!!(s.cancelGrip||a.alt.pressed||s.tool!==9||use||rejectThrow(s));
  s.cancelGrip=false;issue({...pose,tool:12,alt:drop});
  s.callAt=-1;s.fetching=false;s.carrying=false;s.wait=drop?.21:.38;
  const loaded=!!s.status?.hands?.some(q=>q.owner===s.owner);
  s.lastShot=time.now;
  if(!drop&&loaded){s.thrownAt=time.now;s.recoil=.68;s.kick=.027;s.surge=1;}
 }else if(use&&canToggleLift(s,!pad.active&&a.det.pressed)){
  const tapped=toggle(s,true,issue);
  if(typeof tapped==='string')say(tapped);
  else if(tapped){waitForPack(s,loadTick);s.surge=.32;s.kick=.006;}
 }
 if(s.carrying&&time.now-s.gripUpdate>.064){
  const v=s.gripAim;
  const move=Math.abs(c.x-v.ox)+Math.abs(c.y-v.oy)+Math.abs(c.z-v.oz);
  const turn=Math.abs(dx-v.dx)+Math.abs(dy-v.dy)+Math.abs(dz-v.dz);
  if(move>.11||turn>.009||time.now-s.gripUpdate>.43){
   issue({...pose,tool:11});s.gripUpdate=time.now;s.gripAim=pose;
  }
 }
}
// Keep the root of the local capsule separate from Spawn's interpolated
// network pose. A long jump across the block can span multiple packets.
const feet={x:positions[0][0],y:positions[0][1],z:positions[0][2]};
// Resolve the deck action against the same live ship the HUD sees.
// Keep the capsule here, including while the film camera is elsewhere.
s.refreshDeckPrompt=()=>shipPrompt(feet);
// A crew starts on ten places of its own on the crossing, in ranks that
// face the hotel, clear of the signal post and the corner shop. Everybody counts the same suits, so nobody is given a place
// twice. Later in a round a place somebody stands on is passed over.
const ranks=[[0,0],[1.7,0],[-1.7,0],[-3.4,.2],[.85,1.9],[-.85,1.9],[-2.55,2],[-5.1,.4],[-4.25,2.2],[-1.7,3.9]];
function place(b){
 const u=Math.sin(b[3]),v=Math.cos(b[3]),second=Math.floor(Date.now()*.001),crew=[];
 for(const g of having("suit")){
  const q=g.suit;
  if(q.radioID&&q.radioID!==s.owner&&q.mode===s.game&&Math.abs(second-q.radioAt)<5)crew.push([q.radioID,g.at]);
 }
 const first=crew.filter(q=>q[0]<s.owner).length;
 if(s.game===miamiID){
  // Five across, two deep, facing Solana. Check the actual paving and
  // overhead clearance on every arrival, including resets mid-collapse.
  let free=null,spare=null,seat=0;
  // Number the *surviving* spots, even before another guest's position
  // arrives. A crater in the front row must not put two arrivals in one
  // place. If this whole intersection is gone, keep looking up the drive.
  for(const offset of [0,4,9,-6,14,-10,21,-16,30,-25,45,-39,65,-63,93,-111,-156]){
   for(let k=0;k<10;k++){
    const x=b[0]+1.32*((k+1)%5-1),z=b[2]+offset+1.45*Math.floor(k/5);
    if(!quayStart(x,b[1],z))continue;
    const rank=seat++;
    if(!spare)spare=[x,z];
    if(crew.some(q=>q[1]&&Math.abs(q[1].y-b[1])<2&&Math.hypot(q[1].x-x,q[1].z-z)<1.1))continue;
    if(rank>=first%10)return [x,z];
    if(!free)free=[x,z];
   }
  }
  return free||spare||[b[0],b[2]];
 }
 if(s.game===4){
  // The surge overtakes the quay. New arrivals and explicit resets
  // can use the hotel terrace, never move an active player with the wave.
  if(s.status?.tide?.age>=0){
   for(const level of [12.2,8.2,4.2])for(let i=0;i<20;i++){
    const seat=(first+i)%20,x=-54-1.25*(seat%2);
    const z=seat<10?73+1.25*Math.floor(seat/2):54.5+1.15*Math.floor((seat-10)/2);
    if(quayStart(x,level,z)&&!crew.some(q=>q[1]&&Math.abs(q[1].y-level)<2&&Math.hypot(q[1].x-x,q[1].z-z)<1.1))return [x,z,level];
   }
  }
  // Two ranks facing the guarded promenade. If a late join finds a
  // crater or rubble, try the next seat, then move farther inland.
  let spare=null;
  for(const inland of [0,4.8,8.5,16]){
   for(let i=0;i<10;i++){
    const slot=(first+i)%10;
    const x=b[0]+1.22*(slot%2)-inland,z=b[2]-1.25*Math.floor(slot/2);
    if(!quayStart(x,b[1],z))continue;
    if(!spare)spare=[x,z];
    if(!crew.some(q=>q[1]&&Math.hypot(q[1].x-x,q[1].z-z)<1.1))return [x,z];
   }
  }
  return spare||[b[0],b[2]];
 }
 let x=b[0],z=b[2];
 for(let i=0;i<10;i++){
  const [side,back]=ranks[(first+i)%10];
  x=b[0]+v*side+u*back;z=b[2]-u*side+v*back;
  if(!(s.roundTime>3)||!crew.some(q=>q[1]&&Math.hypot(q[1].x-x,q[1].z-z)<1.1))break;
 }
 return [x,z];
}
const coastViews=[
 [-20.08,.20,56.25,-.526,.189,"West Quay",1.092],
 [-6,37,124,-.045,-.174,"The Bay"],
 [-15.8,14.6,70,-.425,-.158,"Red Span",1.036],
 [10,7,137,-.89,-.108,"Marina",1.044],
 [-47.7,9.03,-29.7,-2.062,.006,"High Ground",.978],
 [8,5,-26,-.86,-.08,"Old Port",.952],
 [8,20,-46,.145,.033,"Spillway",.935],
 [-13.4,-.86,53,-.749,.244,"At the Waterline",1.08],
 [1,23,39,-.992,.025,"Twin Spires",.98],
 [5,6,83,-.93,-.14,"Riviera",.958]
];
function coastView(p,look,index){
 const b=coastViews[index];resetBoat();
 s.map=index;s.rail=s.station=s.north=-1;s.cinema=b[6]||0;s.fly=index!==0;
 p.x=b[0];p.y=b[1];p.z=b[2];look.turn=b[3];look.tilt=b[4];
 if(!index){
  const [x,z,level]=place(b);
  p.x=x;p.z=z;
  if(level){p.y=level;look.turn=-1.04;look.tilt=-.135;}
  // Each dry starting spot faces the near tower, clear of the gap beside it.
  else look.turn=-Math.atan2(-12-x,z-40.35);
 }
 restart();
 if(!index)clearance(p,look);
}
function moveTo(p,look,index,wide=false){
 if(s.story&&index===0){
  storyPlace(s,p,look,storyGrid,aim);restart();return s.story.mission.place;
 }
 if(s.game===5){shipGo(p,look,index);return;}
 if(s.game===4){coastView(p,look,index);return;}
 const own=s.game>=100?communityMap(s.game)?.map:null;
 if(own){
  // A community map names its own views. The first is where players land.
  const views=own.views?.length?own.views:[[0,.03,0,0,0,own.name]];
  const b=wide&&own.wideAtlantic?own.wideAtlantic:views[index%views.length];
  s.rail=-1;s.map=index%views.length;s.cinema=0;s.station=-1;s.north=-1;
  p.x=b[0];p.y=b[1];p.z=b[2];look.turn=b[3];look.tilt=b[4];s.fly=typeof b[6]==='boolean'?b[6]:b[1]>1;
  if(!s.map)[p.x,p.z]=place(b);
  restart();clearance(p,look);return b[5]??own.name;
 }
 const b=s.lesson&&index===0?(s.lesson.phase==='lift'?retryView:opening):positions[index];s.rail=-1;s.map=index;s.cinema=0;s.station=-1;s.north=-1;
 p.x=b[0];p.y=b[1];p.z=b[2];look.turn=b[3];look.tilt=b[4];s.fly=index===5||index===6||index===12||index===20;
 if(index===0)[p.x,p.z]=place(b);
 restart();clearance(p,look);
 return b[5];
}
let transmitter=null,loadTick=-1,seatTick=-1,brushTick=-1,drumWait=0,rampAt=-1;
// Keep the last local command on each ordered channel across handoffs.
const controls=[];
function issue(data){
 for(const k in data)if(typeof data[k]==="number"&&!Number.isFinite(data[k])){
  s.invalid++;return 0;
 }
 const wall=Math.round(time.now*60)+1;
 // Even a lone Zombies writer can hand the room to a friend. Dating a
 // breach behind the saved flight lets the next writer post it again.
 // In a shared city, a brief gap in the roster must never backdate a
 // launch into another player's past and force a full round rebuild.
 const sharedHit=s.zombies&&(data.tool===70||data.tool===71)&&modeFor(room.name)!=='solo'||
  !s.company&&typeof room!=='undefined'&&sharedCity(room?.name,s.game);
 let tick=!sharedHit&&s.game!==3&&s.stats.events>0&&!s.company&&!s.syncing&&!s.loading&&!s.playing&&!s.slow&&s.soloStamp?s.soloStamp(wall):wall;
 // Slow motion can put a request and its cancellation on the same
 // tick. The journal sorts ties by seed. Keep Grab, Arm, Throw and
 // Detonate in order, and never cancel a seat before requesting it.
 const tool=data.tool;
 const standard=roundMap(s.game);
 // Leaving slow motion can shorten a solo stamp past a prior Build.
 if(standard&&tool===5)brushTick=tick=Math.max(tick,brushTick+1);
 if(standard&&tool===45)tick=portalStamp(tick,data.mat===1);
 if(standard&&(tool===24||tool===25||tool===26))tick=winchStamp(s,tool,data.alt,tick);
 if(s.game!==3&&(tool===10&&data.mat!==82||tool===44&&(!data.alt||standard)||tool===12)){
  loadTick=tick=Math.max(tick,loadTick+1);
 }else if(standard&&(tool===21||tool===23)){
  seatTick=tick=Math.max(tick,seatTick+1);
 }else if(s.game===2||s.game===miamiID&&tool===46){
  const emptyHand=tool===33||tool===36||tool===46;
  // A cable Drop needs its pilot. Ejecting on the next sample must
  // not remove the pilot before the load gets its flight and delivery.
  // Reserve, Swing and Detonate have tick-derived seeds. Put them
  // on separate ticks so a fast Exit can't sort ahead of Swing.
  if(emptyHand||tool===16||tool===19||tool===28||tool===37||tool===38||tool===40){
   if(emptyHand)tick=Math.max(tick,loadTick+1);
   if(tool===38&&controls[39])tick=Math.max(tick,controls[39].tick+1);
   seatTick=tick=Math.max(tick,seatTick+1);
   if(tool===28)sentHoist(tick);
  }
 }
 if(standard&&(tool===4||tool===44&&data.alt))tick=chargeStamp(s,tick,tool,data.alt);
 if(!s.owner)visitors();
 // Keep the train's magnet aim in order, and never let the first
 // flight control or detonation sort ahead of its Longshot launch.
 const control=(standard&&tool===22)?22:s.game===miamiID&&tool>=30&&tool<=32?31:s.game===2&&(tool>=13&&tool<=15?13:
  tool>=30&&tool<=32?31:tool===17||tool===39||tool===42?tool:0);
 const prior=control&&controls[control];
 // Several steering changes can fit into one tick. Raising the tick
 // on every change would accumulate lag. Keep ties in input order so
 // an earlier boost cannot sort after its stop. Flash Point needs
 // separate ticks so Ignite cannot reach the tank before Pierce.
 if(prior)tick=Math.max(tick,prior.tick+(tool===42||prior.seed===0xffffffff?1:0));
 // The compact Redline gas button identifies only one press per
 // tick. Further changes use the usual full steering command.
 const tied=prior&&tick===prior.tick;
 const tap=!tied&&s.game!==3&&button(data,s.racing);
 // Repeating the same demolition on a restored block also repeats
 // its fracture sites. Hand tools keep their individual shot seeds.
 let seed=tap?stamp(s.owner,tick,tap):data.tool===8?(83017+Math.imul(131,s.stats.removed|0))>>>0:shotNumber(s.owner,++num);
 if(s.lesson&&tool===0)seed=fracture(s.lesson,data,seed);
 // An overloaded peer can move both late fuel commands onto one
 // tick. Keep Ignite after Pierce there too, without changing the
 // seed that cuts the tank or the shared replay policy.
 const spark=tool===42&&data.alt&&prior&&prior.seed<0xffffffff;
 if((tied||spark)&&seed<=prior.seed)seed=prior.seed+1;
 const strike={v:s.game,tick,issued:Math.floor(Date.now()*.001),owner:s.owner,seed,...data};
 if(control)controls[control]=strike;
 // A first hoist may share Swing's tick. Order its free seed after
 // the fixed button without postponing the start of the lift.
 if(s.game===2&&(tool===37||tool===38))controls[39]=strike;
 const relay=s.company&&s.game!==3&&relayable(data.tool,s.zombies);
 if(tool===0||tool===9||tool===15)fired(strike,s.resetTick);
 received(strike,true);s.delivery.posted(strike,Date.now(),!!tap||!!relay);postStrike(strike);
 if(s.story)storyIssued(s,strike);
 if(tap){press(s.owner,tick,tap);transmit(transmitter,s.owner,tick,tap);}
 else if(relay)tracer(strike,transmitter);
 else if(s.game!==3&&(strike.tool===0||strike.tool===29))tracer(strike,transmitter,true);
 return seed;
}
// Replay borrows the local lens. Do not fly the player's shared suit
// through the recording or give a recorded vehicle the live controls.
function saveLiveView(c,look){
 s.padFilm={x:c.x,y:c.y,z:c.z,turn:look.turn,tilt:look.tilt};
}
function filmCamera(a,c,look,dt){
 if(!s.padFilm)saveLiveView(c,look);
 // A tap on LIVE can mask a held shared stick as touch input. Never
 // hand that camera pan straight to the mover or the driver's seat.
 s.padFilm.sharedMove=pointer.touch&&!pad.active&&Math.hypot(a.move.right,a.move.forward)>pad.moveDead*.01;
 if(a.replay.pressed||s.touch.replay){s.touch.replay=false;s.replay=true;}
 if(s.replay)return;
 aimPad(look);
 const fast=pad.active?pad.L3.held:a.run.held;
 const up=pad.active?pad.RB.held:a.jump.held||s.touch.jump;
 const down=pad.active?pad.LB.held:a.lower.held||s.touch.lower;
 const x=a.move.right,z=a.move.forward,k=Math.sin(look.turn),v=Math.cos(look.turn);
 const step=Math.min(.075,dt/(s.slow?.23:1));
 const speed=step*(fast?19:9.74)/Math.max(1,Math.hypot(x,z));
 c.x+=(v*x-k*z)*speed;c.z-=(k*x+v*z)*speed;
 c.y+=(+!!up-+!!down)*step*(fast?14:7.79);
}
function restore(){
 if(s.game!==3){say("The map rebuilds when the clock runs out");return;}
 s.runAgain=s.rail>=0;
 askReset(s,time.now,Date.now(),strike=>spawn({strike}));
}
export function step(t,dt){
 if(typeof room!=="undefined")room.maxPlayers=10;
 if(!me||t.player!==me)return;
 releaseWalk(lens);
 visitProgress(!s.lobby?.menu);
 s.hookSight=null;
 refreshLayout(t.walk.layout);
 transmitter=t.suit;
 if(t.suit!==undefined){
  const rig=t.suit;
  if(!rig.mine)rig.mine=1;
  if(rig.radioID!==(s.owner||0))rig.radioID=s.owner||0;
  if(s.game===3&&rig.mode!==s.game)rig.mode=s.game;
  const second=Math.floor(Date.now()*.001);
  if(t.suit.radioAt!==second)t.suit.radioAt=second;
  reportTurn(rig);
  if(t.suit.grapple&&(!s.hookLine||s.help||s.syncing||s.playing||s.loading||s.game===3))t.suit.grapple=0;
 }
 if(s.rayLock||s.rayUntil){
  if(s.armory||s.help||s.loading||s.entering||s.syncing||s.playing||s.driving||s.onboard||s.tool!==0||s.respawn||!s.ready)stopRay(s);
 }
 // The loading and countdown paths can return before normal controls.
 // Drop the old craft here so it cannot follow us into another round.
 if(s.odRide&&(s.game!==5||s.respawn)){
  s.tool=s.odRide.back?.tool??s.tool;
  s.odRide=null;s.odHint='';s.cinema=0;s.odMenu=false;
  s.odBoard=s.odGo=null;s.odAction=0;
 }
 const waiting=lineup(s,t);
 // Fetch the same wardrobe as Last Ride Out while the level is loading.
 if(s.zombies)enterZombies();
 if(s.zombies&&s.opted&&typeof files!=='undefined')zombies()?.prepareCast();
 zombies()?.prepareHands(s);
 // A return to the lobby can lead straight to another map, where
 // no coast view will run to put the boat's controls away.
 if(s.marinaRide&&(s.game!==4||s.lobby?.menu))resetBoat();
 const look=lens.eye.look;
 const beforeShot=s.lastShot,beforeIgnition=s.ignition;
 let returning=null;
 if(s.padFilm){
  const q=s.padFilm;
  if(waiting||s.respawn||s.loading||s.syncing||s.entering||!s.ready||s.pendingReset||s.game!==lastMap||s.resetTick!==lastReset)s.padFilm=null;
  else if(!s.playing&&!s.replay){
   if(q.sharedMove)pad.guardStick=true;
   returning=q;s.padFilm=null;
  }
 }
 readPad(t.walk,look,dt,s,t.walk.pause?.pressed||t.armory?.shop?.pressed,t.armory?.view,panelPress,keyboardPress);
 if(returning){
  lens.at.x=returning.x;lens.at.y=returning.y;lens.at.z=returning.z;
  resumeAim(look,returning);
 }
 try{
  // The key editor can keep its draft during a respawn. Remember a
  // deliberate dismissal before the respawn guard consumes the edge.
  const dismissKeys=s.bindingOpen&&(pad.B.pressed||pad.Start.pressed);
  // A new round can arrive in the same room without a loading frame.
  const newRound=s.game!==lastMap||s.resetTick!==lastReset||s.landingRoom!==lastRoom;
  const resetting=(!waiting&&s.respawn)||newRound;
  if(s.scout&&(s.game!==(s.scout.miami?miamiID:2)||s.landingRoom!==lastRoom))s.scout=null;
  if(s.padLateSeat&&(s.zombies||resetting||waiting||s.loading||s.entering||s.pendingReset||s.game!==2&&s.game!==miamiID))s.padLateSeat=null;
  if(s.padBoard&&(s.zombies||resetting||waiting||s.playing||s.syncing||s.loading||s.entering||s.pendingReset))s.padBoard=null;
  // The directory writes its choice after walk has run. Do not send it
  // to a different player input, room or round on the following step.
  const deck=s.padDeckPending;
  if(deck){
   s.padDeckPending=null;
   const interrupted=resetting||s.zombies||s.lesson||s.story||pad.interrupted||pad.engaged||waiting||!dt||!s.ready||s.loading||
    s.entering||s.syncing||s.playing||s.pendingReset||s.odMenu||s.bindingOpen||s.armory;
   if(interrupted||deck.stale||deckChanged(s,deck)){
    s.odAction=0;s.odBoard=s.odGo=null;s.touch.fly=false;
    if(!interrupted&&deck.owner===s.owner)say('Choice changed · Open Decks again');
   }else s.touch.fly=!!deck.toggleFlight; // A second HUD draw can clear the thumb flag.
  }
  if(resetting){
   // Falling off the ship respawns us in the same round. A delayed
   // picture of the load we just dropped can still arrive on deck.
   if(newRound){
    s.padGold=false;
    lastMap=s.game;lastReset=s.resetTick;lastRoom=s.landingRoom;
    resetGrip();resetLifts();resetToolTargets();loadTick=seatTick=brushTick=-1;drumWait=0;controls.length=0;
   }
   s.padCommand=null;s.editorDelay=0;
   fence();guardTools();cancelHeld();
  }
  const dismissDistrict=!s.zombies&&s.game!==3&&s.cityConfirm&&(pad.interrupted||pad.engaged||circuitLost());
  if(dismissDistrict&&!pad.interrupted&&!pad.engaged)cancelHeld();
  let cancelledPick=false;
  if(pad.interrupted||pad.engaged){
   // Unstick was already confirmed for this life. Other panel actions
   // belong to the hand that selected them. Neither path should let
   // a competing pull through on the command step.
   if(s.padCommand){
    fence();
    // Returning from a headset plate reactivates its controls even
    // without a device change. Commit that one selection behind the
    // trigger fence. A real handoff still cancels any pending pick.
    const sameHands=pad.engaged&&!pad.interrupted&&xr.active&&!xr.changed&&
     s.padCommand.headsetPick&&typeof s.padCommand.key==='number';
    if(!sameHands&&(s.game===3||s.padCommand.key!=='restore')){
     // Consume a cancelled kit pick before Q, wheel or Enter can replace it.
     cancelledPick=!!s.padCommand.picture;s.padCommand=null;
    }
   }
   if(pad.engaged)guardTools();
   cancelHeld(true);
  }
  if(waiting||!s.ready||s.respawn||s.syncing||s.loading||s.entering||s.pendingReset||s.bindingOpen||s.help||s.odMenu||s.playing||s.scout||s.armory){
   guardTools();
   if(s.zoom||s.carrying||s.squeezed||s.airshow?.first||s.cityConfirm||s.runaway||s.racing||pad.active&&s.hookLine)cancelHeld();
  }
  if(dismissKeys){
   hideControls(s,t.walk);fence();return;
  }
  const paused=(s.padPanel==='pause'||s.padPanel==='round')&&s.opted;
  if(s.nightDispatch&&s.lobby?.menu){
   storyDispatch(s,t.walk,t.walk.pause?.pressed||pad.B.pressed||pad.Start.pressed);
   guardTools();cancelHeld();resetHook();following=-1;return;
  }
  if(s.story&&!waiting&&storyMenu(s,t.walk,dropLoad)){
   guardTools();cancelHeld();resetHook();following=-1;discardCommands();return;
  }
  if(s.lesson&&!waiting&&lessonMenu(s,t.walk,dropLoad)){
   guardTools();cancelHeld();resetHook();following=-1;discardCommands();return;
  }
  if(!waiting&&s.speedrun&&speedrunInput(s,t.walk)){
   guardTools();cancelHeld();resetHook();discardCommands();return;
  }
  if((waiting||!s.zombies&&!s.lesson&&!s.story)&&(cancelledPick||padMenu(s,t.walk,look,waiting,t.armory?.shop?.pressed))){
   if(!s.zombies&&paused&&!s.opted)releaseForReturn(t,true);
   else if(!waiting)idleSharedControls();
   guardTools();cancelHeld();resetHook();following=-1;
   if(!waiting)discardCommands();
   return;
  }
  const ride=s.odRide||s.marinaRide;
  play(t,dt,waiting,dismissDistrict,deck);
  if(!waiting&&!s.zombies){
   // Opening Help or Keys from a pad-driven seat returns from play
   // before the vehicle sees the handoff. Release its last command now.
   if((pad.interrupted||s.guiding||s.racing||s.breaker)&&s.help&&!resetting)idleSharedControls();
   finishPad(s,ride);
  }
 }finally{
  // The phone kit posts a single choice after walk. A seat, competing
  // overlay or unavailable tool can consume the next step without ever
  // reaching that choice. Never replay it on dismount or a tool change.
  const touch=s.touch,key=touch.kitChoice;
  touch.vehicleRamp=null;
  if(key){
   touch.kitChoice=touch.coastPicture=null;
   if(touch[key]&&key!=='restore'){
    touch[key]=false;
    if(!waiting&&(s.driving||s.onboard||s.marinaRide))say('Exit the vehicle first');
   }
  }
  // The player saw a waiting cue through this sample. A seat can
  // arrive on the timeout step, so retire the request after play.
  if(s.padBoard||s.onboard||s.driving)s.padLateSeat=null;
  if(s.padBoard&&time.now>=s.padBoard.until){
   s.padLateSeat=s.padBoard;s.padBoard=null;
  }
  if(xr.active&&(s.lastShot>beforeShot||s.ignition>beforeIgnition))shotFeedback(s.tool===0);
  mouseView(look,waiting);
  saveAim(look);
 }
}
function dropLoad(){
 const c=lens.at;
 issue({tool:12,alt:true,ox:c.x,oy:c.y,oz:c.z,dx:0,dy:0,dz:-1});
 if(s.tractor)retireGrip();
 s.carrying=s.fetching=s.cancelGrip=false;s.wait=.21;
}
// These three reservations require an empty hand. Journal entries on
// the same tick sort by seed, so issue the reservation on a later tick.
// Keep it in the panel queue for the usual menu, round and device guards.
function reserveAfterDrop(a,touch){
 const key=touch.race&&!s.status?.road?.run?'race':
  touch.crane&&s.status?.derrick&&!s.status.derrick.owner?'crane':
  a.kitAction==='bulldozer'||touch.bulldozer?'bulldozer':'';
 if(!key)return false;
 touch[key]=false;
 dropLoad();fence();guardTools();
 s.padCommand={key,owner:s.owner,dropTick:loadTick};
 return true;
}
function waitingForDrop(q,a,touch){
 const load=s.status?.hands?.find(h=>h.owner===s.owner);
 const taken=q.key==='race'?s.status?.road?.run:q.key==='crane'?s.status?.derrick?.owner:false;
 const reset=a.reset.pressed||touch.restore;
 if(reset||pad.B.pressed||pad.X.pressed||taken||q.owner!==s.owner||load&&!releasedGrip(load)||
    s.tractor||s.padBoard||s.driving||s.onboard||streetCar(s)||pilotSeat(s)){
  s.padCommand=null;
  if(reset)return false;
  say('Boarding cancelled');
 }else if(Math.round(time.now*60)+1>q.dropTick)return false;
 fence();guardTools();return true;
}
// A kit or deck choice is posted by the HUD for the next walk. If a
// different overlay takes that step, don't run the old command on exit.
// A confirmed Unstick stays valid until the actual respawn.
function discardCommands(){
 const touch=s.touch;
 for(const key in touch)if(key!=='restore'&&touch[key])touch[key]=false;
 touch.tool=null;
 s.odAction=0;s.odBoard=s.odGo=null;
}
// The room keeps running behind overlays. Use the same one-time stop
// as releasing the controls and drop a Sling load without throwing it.
function idleSharedControls(){
 if(s.loading||s.syncing||s.playing)return;
 if(s.carrying&&!s.respawn)dropLoad();
 if(s.onboard)idlePilot(issue);
 else if(s.breaker)idleCrane(issue);
 else if(s.racing)idleRace(issue);
 else if(s.guiding)idleMissile(issue);
 else if(s.driving)idleDriver(issue);
}
function cancelSeat(q=s.padBoard){
 s.padBoard=null;
 // Send one normal exit after the request. Ignore a delayed ownership
 // echo through the original wait and the usual exit grace period.
 if(q.air)leavePilot(issue,q.until);
 else leaveDriver(issue,q.until,q.name==='Redline'?s.status?.road?.run:undefined);
}
// Resume keeps the seat. Unstick and Return to menu give it back,
// including when the request and the exit came from different hands.
function releaseForReturn(t,menu=false){
 // Retire local stunt cameras even if the room keeps running.
 if(menu){cutAway();away();cancelPass();if(s.runaway)dismount(t);}
 if(s.syncing||s.loading||s.pendingReset||s.playing)return;
 if(s.carrying||s.tractor)dropLoad();
 if(s.padBoard)cancelSeat();
 else if(s.racePending||s.racing)cancelRaceRequest(issue);
 else if(s.breaker)releaseCrane(issue);
 else if(s.onboard)leavePilot(issue);
 else if(s.driving)leaveDriver(issue);
 else if(s.guiding)idleMissile(issue);
 else if(s.game===2||s.game===miamiID){
  // The first grant can arrive before the local camera has recorded
  // the driver or pilot. The lobby won't poll for another late grant.
  if(streetCar(s))leaveDriver(issue);
  else if(pilotSeat(s))leavePilot(issue);
  else if(menu&&s.padLateSeat)cancelSeat(s.padLateSeat);
 }
 if(menu){
  offCrane();cancelHoist();
  s.padLateSeat=s.driveVehicle=null;
  s.onboard=s.driving=false;s.boarding=0;
 }
}
// Never reinterpret a cancelled hold as a queued shot, throw or air strike.
function cancelHeld(handoff=false){
 if(s.game===3)s.reset=0;
 nextGold=null;
 following=-1;s.touch.followSafe=false;
 // Aim belongs to the hand that started it. A camera cut or handoff
 // must not lend a scoped muzzle to the first shot at high refresh.
 s.zoom=0;
 // A controller can leave a grapple attached between taps. Release
 // that anchor on handoff or interruption, even if play skips a step.
 if((pad.active||pad.interrupted)&&s.hookLine?.tap)resetHook();
 // A new input source must not inherit a district detonation. Consume
 // the click or trigger that switched hands along with the arming timer.
 if(s.cityConfirm){resetCircuit();guardTools();fence();}
 s.squeezed=false;s.callAt=-1;s.stepOff=null;
 if(s.racing)cancelRelay();
 // Runaway buffers an early jump or reach until the next roof.
 // A cancelled press must not pull the brake on a later landing.
 if(s.runaway){
  s.runaway.queued=-1;s.runaway.reachAt=-6;s.runaway.reaching=false;
  s.touch.roofTap=false;
 }
 if(s.onboard)cancelHoist();
 if(s.rayLock||s.rayUntil)stopRay(s);
 // A fresh click or pull can take over an idle sight. Never pass an
 // existing mark, hold or partial squeeze to a different hand.
 if(s.airshow&&(!handoff||s.airshow.held||s.airshow.first||s.airshow.pulling)){
  s.airshow.first=null;s.airshow.guard=true;
 }
 if(s.carrying)s.cancelGrip=true;
 // Keep this step's thumb sample intact for the ship's trigger guard.
 // The HUD may keep reporting the same thumb after a reset.
 if(pointer.touch&&s.touch.fire)releaseThumb=true;
 else s.touch.fire=false;
 s.touch.cut=s.touch.erase=s.touch.hook=s.touch.volley=false;
}
function play(t,dt,waiting,dismissDistrict,deck){
 // Only uninterrupted gameplay with the same Use held can renew
 // a gold pull. Returning through any menu ends the old hold.
 const renewGold=nextGold;nextGold=null;
 if(waiting){
  if(s.outbreakNav)zombies()?.leaveSurvival(s);
  // Let people configure this very same player before choosing a room.
  // Consume editor clicks here too, including the first frame after Apply.
  if(s.lobby?.menu&&!s.promoOpen&&!s.routing&&!s.joinDeadline&&!pointer.touch){
   s.menuInput=controlStep(s,t.walk,lens.eye.look);
  }else{hideControls(s);s.menuInput=false;}
  return;
 }
 s.menuInput=false;
 if(!s.ready||s.loading||s.entering||!dt)return;
 if(!s.syncing&&!s.pendingReset&&!s.playing&&!s.respawn&&!s.help&&!s.armory&&!s.bindingOpen)controlReady();
 const raw=t.walk,p=feet,c=lens.at,look=lens.eye.look,touch=s.touch;
 if(s.zombies){
  aimSpeed(look,raw.layout);
  const a=mappedInputs(raw);
  padInputs(a,s,raw);
  const facing=look.turn;
  if(!s.zExit&&s.outbreak?.phase!=='lost')aimPad(look);
  const arc=xr.active?0:look.turn-facing;
  zombies()?.playSurvival(s,t,a,p,c,look,dt,issue,arc?Math.atan2(Math.sin(arc),Math.cos(arc)):0);return;
 }
 if(s.outbreakNav)zombies()?.leaveSurvival(s);
 if(s.lesson||s.story)aimSpeed(look,raw.layout);
 if(!s.lesson&&!s.story&&controlStep(s,raw,look)){
  // The editor consumes both its opening and closing frames.
  discardCommands();
  if(s.rayLock||s.rayUntil)stopRay(s);
  following=-1;resetHook();return;
 }
 const a=mappedInputs(raw);
 // A click can echo after one quiet frame. Retire it through release
 // before adding pad actions. Never put click protection on the weapon
 // cooldown, which would also swallow the next deliberate trigger tap.
 // Guard at most two gameplay samples. A longer time-only window can
 // capture a new mouse press at high refresh and block the whole hold.
 if(s.editorDelay>0)s.editorDelay=Math.max(0,s.editorDelay-dt);
 if(s.editorDelay>0&&s.editorSamples>0){
  s.editorSamples--;
  guardTools();
  if(pointer.touch&&touch.fire)releaseThumb=true;
  touch.cut=touch.erase=touch.demo=touch.use=false;
  a.demo=idleFire;
 }
 if(s.padCommand?.dropTick!=null&&waitingForDrop(s.padCommand,a,touch))return;
 padInputs(a,s,raw,dismissDistrict,cancelSeat,panelButtons.slingUse);
 if(s.lesson)lessonStep(s,a,p,c,look,dt,issue);
 if(s.story)storyPlay(s,a,p,c,look,dt,issue);
 if(a.waitingSeat&&pointer.touch&&touch.fire)releaseThumb=true;
 // Changing hands already disarmed The Big One. Consume the
 // dismissal before Use can reach a charge or request a car.
 if(dismissDistrict){touch.use=false;return;}
 // Keep Replay local even if the player changes hands before the
 // first film frame. Keyboard and touch share the same camera.
 // Stunts run their own playback cleanup before lending us the lens.
 const leaveForFilm=s.runaway||s.oilRun||s.airshow||s.wing||s.guiding;
 if(s.playing&&s.game!==3&&!s.syncing&&!s.respawn&&!s.pendingReset&&!leaveForFilm){
  filmCamera(a,c,look,dt);return;
 }
 // Commit every Replay opener before a ride consumes the command
 // or a click can fire. Pause already stopped the shared controls.
 const replay=(a.replay.pressed||touch.replay)&&s.game!==3&&!s.playing&&!s.syncing&&!s.pendingReset&&
  !s.respawn&&!a.reset.pressed&&!touch.restore&&!s.help&&!s.odMenu&&!s.scout&&!a.cancelSeat&&!a.cancelDistrict;
 if(replay){
  if(a.kitAction!=='replay')idleSharedControls();
  fence();guardTools();cancelHeld();discardCommands();resetHook();following=-1;
  a.move.right=a.move.forward=0;s.replay=true;
  // Let only the current stunt restore its live view. Falling through
  // to normal play could start another stunt or switch maps on this press.
  if(s.runaway)roofRun(t,a,touch,p,c,look,dt,issue);
  else if(s.oilRun)flashRun(t,a,touch,c,look,dt,issue);
  else if(s.airshow)lowPass(t,a,touch,p,c,look,dt,issue,restore);
  else if(s.wing)wings(t,a,touch,p,c,look,dt,issue);
  else if(s.guiding){stow(look);c.x=p.x;c.y=p.y+s.eye;c.z=p.z;}
  saveLiveView(c,look);return;
 }
 if(a.cancelDistrict){resetCircuit();fence();return;}
 const unstick=s.game!==3&&!s.playing&&(a.reset.pressed||touch.restore);
 if(a.cancelSeat&&!unstick){cancelSeat();say('Boarding cancelled');return;}
 if(!s.help&&!s.scout&&!s.odMenu&&!s.playing&&!s.syncing&&!s.respawn)aimPad(look);
 const coast=s.game===4,ship=s.game===5,miami=s.game===miamiID,city=!ship&&!coast&&!miami&&!s.lesson&&!s.story;
 if(city&&(a.other.pressed||touch.other)&&!unstick&&!s.respawn&&!s.playing&&!s.scout&&
    (s.game!==3||!s.help&&!s.syncing&&!s.pendingReset)){
  if(s.game===3)endStroke(a);
  if(s.guiding)idleMissile(issue);
  dismount(t);away();cancelPass();cutAway();stow(look);standDown();offCrane();s.retryPass=s.retryCar=s.retryCrane=false;s.carrying=false;resetHook();s.nextGame=s.game===2?3:2;touch.other=false;look.locked=false;return;
 }
 if(s.game===3){desk(a,c,look,touch,dt,issue,restore);return;}
 if(!s.respawn&&unstick){
  fence();cancelHeld();
  releaseForReturn(t);
  touch.restore=false;s.respawn=true;s.help=false;say(ship?"Back on the pool deck":coast?"Returning to dry ground":"Back on the street");
 }
 const respawning=s.respawn;
 if(respawning){
  clearPlayInputs(a,touch);resetGrip(false);
  equipLauncher('rocket');
  s.padBoard=null;s.padGold=false;
  if(ship){s.odMenu=false;s.odGo=null;s.odBoard=null;s.odAction=0;}
  s.scout=null;dismount(t);away();cancelPass();cutAway();stow(look);standDown();offCrane();moveTo(p,look,0);
  // A fresh shot on the next frame must not inherit a scoped rocket
  // while the old zoom is still easing out at high refresh rates.
  s.zoom=0;s.callAt=-1;s.fetching=false;s.thrownAt=-10;s.tractor=null;s.fieldPulse=null;
  s.jobFocus=!ship;s.receiptAt=-100;s.lastShot=-100;s.rigShot=-100;s.rigSign=0;resetHook();
  resetCircuit();s.respawn=false;s.driving=false;s.onboard=false;s.driveVehicle=null;s.boarding=0;s.reset=0;s.ignition=-10;s.squeezed=false;s.breech=false;s.carrying=false;s.wait=0;s.tool=0;s.scan=false;s.slow=false;s.hidden=false;s.help=false;time.scale=1;
 }
 const scout=(city||miami&&!s.story&&!s.lesson)&&directory(a,touch,c,look);
 if(scout){
  if(miami&&Number.isInteger(scout.spot)){
   // Consume the confirming press before any weapon or seat handles
   // it. A preview never moves a body. Only this path lands the player.
   clearPlayInputs(a,touch,'site');fence();cancelHeld();
   s.wideAtlantic=false;s.zoom=0;
   say(moveTo(p,look,scout.spot,false));
  }
  if(pad.active)s.zoom=0;
  s.squeezed=false;resetHook();return;
 }
 // A seat reply can arrive during the preview, after ordinary street
 // input has yielded to the directory. Honour the confirmed choice.
 if(a.stunt&&s.padLateSeat)lateSeat(a,s,cancelSeat);
 // A focus change can return a held primary pointer a frame before
 // the mapped button. Feed that edge into the same firing mechanism.
 // v7 suppresses pointer.down on a pressed HUD control.
 if(pointer.touch===false)touch.fire=!!(!a.blockPointer&&pointer.down&&(pointer.buttons&1)&&!s.help&&!s.armory&&!s.playing);
 const menu=!!(s.help||s.armory||s.bindingOpen||s.playing||s.odMenu);
 if(ship&&!s.story)shipTrigger(a,touch,look,menu);
 else {mouseWas=0;releaseFire=releaseCut=false;}
 if(!pointer.touch||!touch.fire)releaseThumb=false;
 if(releaseThumb)touch.fire=false;
 if(a.fire.pressed||touch.fire&&!s.onTrigger)s.triggers++;
 // Deck travel returns before the street view selector below. Retire
 // held clicks here. shipControls releases the load.
 if(ship&&s.odMenu){
  // Keyboard Help closes the directory during walk, before the HUD
  // can consume the same step's wheel turn or Use press.
  if(a.info.pressed||touch.help){clearPlayInputs(a,touch,'info');fence();cancelHeld();}
  a.site=idleFire;touch.site=false;
 }else if(ship&&deck){
  // The directory owns its delivery step even when cancelled. Keep
  // only its posted action, never a competing Use, tool or wheel turn.
  clearPlayInputs(a,touch,touch.fly?'fly':'');a.kitAction='decks';fence();cancelHeld();
 }else if(ship&&(a.site.pressed||touch.site||Number.isInteger(s.odGo)&&s.odGo>=0)){
  const keep=s.tractor&&a.kitAction!=='site';
  clearPlayInputs(a,touch,'site');fence();cancelHeld();
  if(keep){say("Drop your load first");return;}
 }
 if(ship&&!s.story&&shipControls(t,a,p,c,look,dt,issue)){
  s.squeezed=false;resetHook();return;
 }
 if(!ship&&!s.runaway&&!s.oilRun&&!s.wing&&!s.airshow&&(a.info.pressed||touch.help)){s.help=!s.help;touch.help=false;if(s.help)look.locked=false;}
 if(a.quiet.pressed){s.hidden=!s.hidden;s.help=false;}
 if(a.stats.pressed)s.showStats=!s.showStats;
 // The display switch can coincide with a click. Consume the hold as
 // well as the edge before it can fire the weapon underneath.
 if(s.cityConfirm&&(a.quiet.pressed||a.stats.pressed)){cancelHeld();return;}
 if(s.help||s.armory){following=-1;s.squeezed=false;resetHook();return;}
 if((s.game===2||miami)&&s.tractor&&!s.playing&&!s.syncing&&!s.driving&&!s.onboard&&!s.padBoard&&reserveAfterDrop(a,touch))return;
 if(a.cloud.pressed||touch.cloud){
  if(a.cloud.pressed&&a.run.held)s.storm=!s.storm;
  else if(s.storm){s.storm=false;s.brokenSky=s.overcast=false;}
  else if(s.overcast)s.storm=true;
  else{
   const next=!s.brokenSky;
   s.overcast=s.brokenSky;s.brokenSky=next;
  }
  touch.cloud=false;
  say(s.storm?"Thunderstorm":s.brokenSky?"Broken cloud":s.overcast?"Overcast":"Clear sky");
 }
 if(a.night.pressed||touch.night){touch.night=false;say("Nightfall at 0:45   ·   "+clockText(s.roundTime??time.now)+" left");}
 s.reset=s.game===3&&(a.reset.held||touch.reset)?s.reset+3*dt/(s.slow?.23:1):0;
 if(!s.reset)s.resetSent=false;
 if(city&&roofRun(t,a,touch,p,c,look,dt,issue)){resetHook();return;}
 if(city&&flashRun(t,a,touch,c,look,dt,issue)){resetHook();return;}
 if(city&&lowPass(t,a,touch,p,c,look,dt,issue,restore)){resetHook();return;}
 if(city&&wings(t,a,touch,p,c,look,dt,issue)){resetHook();return;}
 if(city&&derrickView(t,a,touch,p,c,look,dt,issue,restore)){
  if(s.blockView)resetCircuit();resetHook();return;
 }
 if(!s.story&&(city||miami)&&flyShot(a,touch,c,look,dt,issue,restore)){
  if(t.suit!==undefined){t.suit.grapple=0;t.suit.stride=0;t.suit.pace=0;}
  return;
 }
 // A preset is a move to another part of the map. Resolve it before
 // Use can call a car, a wheel turn can change tools, or Shift + K
 // can breach the dam. Leave active vehicles and stunts their controls.
 const shortcut=miami&&(touch.metro||a.kitAction==='metro');
 const view=!s.lesson&&!s.story&&(coast||miami||s.game===2)&&!touch.block&&!s.driving&&!s.onboard&&!s.syncing&&!s.playing&&
  (a.site.pressed||touch.site||shortcut?'site':coast?'':a.tower.pressed||touch.tower?'tower':
   a.lens.pressed||touch.lens?'lens':a.detailView.pressed?'detailView':'');
 if(view){
  // Only the focused Field Kit choice showed the load warning.
  const skip=shortcut||a.run.held;
  const keep=s.tractor&&a.kitAction!==view&&a.kitAction!=='metro';
  clearPlayInputs(a,touch,view);fence();cancelHeld();
  if(keep){say("Drop your load first");return;}
  if(s.tractor||s.carrying)dropLoad();
  if(s.blockView)resetCircuit();
  if(miami){
   // The tower, panorama and detail keys belong to this district.
   // Run + Next jumps straight to the four new neighbourhoods. The
   // normal walk comes through them between the Keys and the Atlantic.
   const metro=s.map>=13&&s.map<=21;
   const next=view==='tower'?2:view==='lens'?11:view==='detailView'?3:
    skip?(metro&&s.map<21?s.map+1:13):
    s.map===10?13:s.map===21?11:s.map===12?0:s.map+1;
   // A second press above the Atlantic opens the full bay. Keep the
   // landmark index so Next always goes directly to the Jazz Bar.
   s.wideAtlantic=view==='lens'&&s.map===11&&!s.wideAtlantic;
   say(moveTo(p,look,next,s.wideAtlantic));resetHook();
  }
 }else if(coast&&(a.demo.pressed&&a.run.held||touch.block)){
  // A wheel turn or held click must not equip or fire a weapon
  // behind a breach, including when the spillway is already open.
  clearPlayInputs(a,touch);fence();cancelHeld();
  if(!s.playing&&!s.syncing){
   if(s.status?.tide?.age>=0)say("Spillway already open");
   else{issue({tool:29,x:0,y:20,z:-100});say("Dam breached");}
  }
  return;
 }else if(coast&&!s.marinaRide&&!s.carrying&&(a.hijack.pressed||touch.hijack)){
  // Store the gear and flight mode that were visible at the quay.
  // A second shortcut must not change what comes back ashore.
  clearPlayInputs(a,touch,'hijack');cancelHeld();
 }
 let tool=s.tool;
 if(a.winch?.pressed||touch.winch){tool=10;touch.winch=false;}
 // R3 still equips Sling while aiming. A car fetch needs its own
 // hold free of Drop, including travel before the trigger clicks.
 const fetchAllowed=!pad.active||!pad.leftContact||s.carrying;
 if(!fetchAllowed||!a.sling.held||a.alt.pressed||s.playing||s.syncing||s.driving||s.onboard)s.callAt=-1;
 if(a.sling.pressed||touch.sling){
  if(a.sling.pressed&&fetchAllowed&&!s.carrying&&!s.onboard&&!s.driving&&s.rail<0&&!s.syncing&&!s.playing)s.callAt=time.now;
  tool=9;touch.sling=false;
 }
 if(a.one.pressed)tool=0;if(a.two.pressed)tool=1;if(a.three.pressed)tool=2;if(a.four.pressed)tool=3;
 if(a.five.pressed)tool=4;if(a.six.pressed)tool=5;if(a.seven.pressed)tool=6;
 if(a.eight.pressed)tool=7;if(a.nine.pressed)tool=8;
 if(a.portals?.pressed||touch.portals){touch.portals=false;tool=11;}
 if(a.gravity?.pressed||touch.gravity){touch.gravity=false;tool=12;}
 const wheel=!respawning&&!a.stunt&&a.kitAction===''&&pointer.wheel;
 if(a.next.pressed||touch.next||wheel>0)tool=(tool+1)%13;
 if(wheel<0||a.previous)tool=(tool+12)%13;
 const pickedRocket=touch.tool===0||a.one.pressed;
 if(touch.tool!=null){tool=touch.tool;touch.tool=null;}
 // The first slot always means the free Rocket. Only an explicitly
 // chosen variant or the Field kit's Switch launcher may override it.
 let changedLauncher=false;
 if(tool===0&&!s.lesson&&!s.story&&!s.onboard&&!s.driving&&(pickedRocket||s.tool!==0||touch.nextLauncher)){
  const before=currentLauncher();
  if(touch.launcher) equipLauncher(touch.launcher);
  else if(!pickedRocket&&touch.nextLauncher&&hasOptions()){
   const item=cycleLauncher();say(item.name+"   ·   "+item.description);
  }else equipLauncher('rocket');
  changedLauncher=before!==currentLauncher();
  if(changedLauncher)stopRay(s);
 }
 touch.nextLauncher=false;touch.launcher=null;
 if(s.lesson)tool=s.lesson.tool;
 if(s.story)tool=s.story.tool;
 if(s.onboard){
  s.findCar=!!(a.next.pressed||touch.next||pointer.wheel);
  tool=9;
 }
 touch.next=false;
 if(s.tractor&&tool!==12){
  issue({tool:12,alt:true,ox:c.x,oy:c.y,oz:c.z,dx:0,dy:0,dz:-1});retireGrip();
 }
 if(s.tool!==tool||changedLauncher){
  drumWait=0;
  if(s.notice===surfaceHint)s.until=0;
  // The panel posts thumb commands one step after their press. A
  // simultaneous Next, wheel or shortcut cannot retarget that tap.
  if(!s.onboard&&!s.driving&&!s.odRide&&!s.marinaRide){
   touch.cut=touch.erase=touch.use=touch.volley=false;
   if(s.game===2||s.game===4||s.game===5||s.game>=100)switchWeapon(s,a,tool);
   else if(pointer.touch)touch.fire=false;
  }
  if(pad.active)s.zoom=0;
  s.stepOff=null;s.tool=tool;s.wait=0;s.ignition=-10;s.squeezed=false;s.breech=false;s.cycle=.23;
 }
 if(a.inspect.pressed&&!s.onboard)s.scan=!s.scan;
 if(a.slow.pressed||touch.slow){touch.slow=false;s.slow=!s.slow;time.scale=s.slow?.23:1;say(s.slow?"Slow motion":"Real time");}
 if(!s.racing&&!(s.racePending&&pad.active)&&!s.onboard&&!s.playing&&(a.fly.pressed||touch.fly)){touch.fly=false;s.fly=!s.fly;say(s.fly?(pointer.touch?"Flying   ·   ↑ up   ↓ down":"Flight  ·  Space up   C down"):"On foot");}
 if(coast){
  if(a.site.pressed||touch.site){
   touch.site=false;
   coastView(p,look,(s.map+1)%coastViews.length);
   say(!s.map&&p.y>3?"Miramar Terrace":coastViews[s.map][5]);
  }
  // J exits the car before it can board the boat. If the shared car
  // grant arrives after boarding, return that seat exactly once.
  if(s.driving&&s.marinaRide)resetBoat();
  const car=(s.marinaRide||a.hijack?.pressed||touch.hijack)&&streetCar(s);
  if(s.marinaRide&&car&&!s.syncing)leaveDriver(issue);
  if((s.marinaRide||!s.driving&&!car)&&boat(t,a,p,c,look,dt,dropLoad)){resetHook();return;}
 }
 function dropRamp(c,p,turn,v=null){
  if(s.playing||s.syncing||time.now-rampAt<.35)return false;
  rampAt=time.now;
  const fx=v?v.dx:-Math.sin(turn),fz=v?v.dz:-Math.cos(turn);
  const lead=v?(v.halfL||2.4)+3.8+Math.min(7.5,(v.speed||0)*.35):3.2;
  const x=(v?v.x:p.x)+fx*lead,z=(v?v.z:p.z)+fz*lead;
  const y=v?v.y-Math.min(.9,(v.halfH||.7)):p.y;
  issue({tool:5,mat:251,alt:false,x,y,z,dx:fx,dy:0,dz:fz,ox:c.x,oy:c.y,oz:c.z});
  s.recoil=.28;s.kick=.01;s.surge=.32;
  say("Stunt ramp placed");
  return true;
 }
 // Advertise Drive only when unmodified Use would actually request it.
 s.nearVehicle=!s.driving&&!s.onboard&&(city||coast||miami)&&!mine(s)&&canDrive(s,p)&&
  (s.tool!==9||nearVehicle(s,p));
 if(city&&chase(t,a,touch,p,c,look,dt,issue,restore)){if(s.blockView)resetCircuit();resetHook();return;}
 if((city||coast||miami)&&motorist(t,a,touch,p,c,look,issue,restore,dt)){
  const tap=touch.vehicleRamp;
  const rampKey=a.backquote?.pressed||(!s.driveVehicle?.dozer&&a.bulldozer?.pressed)||
   tap&&tap.id===s.driveVehicle?.id&&tap.room===s.landingRoom&&tap.round===s.resetTick;
  touch.ramp=false;
  if(rampKey&&s.driving&&s.driveVehicle&&!s.padTrafficLost)dropRamp(c,p,look.turn,s.driveVehicle);
  if(s.blockView)resetCircuit();resetHook();return;
 }
 const wantRamp=a.backquote?.pressed||touch.ramp||(s.game!==2&&!miami&&a.bulldozer?.pressed);
 touch.ramp=false;
 if(wantRamp&&!s.onboard&&!s.carrying&&!s.playing&&!s.syncing){
  dropRamp(c,p,headTurn(look));
 }
 if(city&&flyship(t,a,touch,p,c,look,issue,restore,dt)){if(s.blockView)resetCircuit();resetHook();return;}
 const trainView=city&&(a.train.pressed||touch.train||s.runAgain)&&!s.playing&&!s.syncing&&!s.carrying;
 if(trainView||city&&s.rail>=0&&tool===9&&!s.carrying&&
    (a.tower.pressed||touch.tower||a.lens.pressed||touch.lens||a.detailView.pressed||a.site.pressed||touch.site)){
  // A change of view can put Drive or Detonate under the same Use.
  // Entering the train also equips Sling after ordinary selection.
  if(s.tractor)dropLoad();
  switchWeapon(s,a,9);s.callAt=-1;s.zoom=0;
  a.demo=idleFire;touch.use=touch.volley=touch.demo=false;touch.targetChange|=5;
 }
 if(trainView){
  const run=s.status?.rail,go=!run||run.phase===0||run.phase===2;
  s.runAgain=false;touch.train=false;tool=s.tool=9;s.wait=0;
  s.rail=go?0:(s.rail+1)%3;s.north=s.station=-1;
  const b=[[13.027,.037,-8.419,.132,.274,1.027],[36.926,13.83,-23.183,1.291,-.23,.887],[8.731,5.49,-52.183,3.219,.069,.971]][s.rail];
  p.x=b[0];p.y=b[1];p.z=b[2];look.turn=b[3];look.tilt=b[4];s.cinema=b[5];s.fly=s.rail>0;
  restart();clearance(p,look);
  if(go)issue({tool:13,x:12,y:3.261,z:-29.125});
 }
 if(city&&(a.tower.pressed||touch.tower)){
  s.rail=-1;touch.tower=false;
  const j=s.north+1;
  if(j===northViews.length)say(moveTo(p,look,0));
  else{
   const b=northViews[j];s.station=-1;s.north=j;s.cinema=b[6];s.fly=j===2;
   p.x=b[0];p.y=b[1];p.z=b[2];look.turn=b[3];look.tilt=b[4];restart();clearance(p,look);say(b[5]);
  }
 }
 if(city&&(a.lens.pressed||touch.lens)){
  s.rail=-1;touch.lens=false;
  const j=s.station+1;
  if(j===sightlines.length)say(moveTo(p,look,0));
  else{
   const b=sightlines[j];
   s.station=j;s.north=-1;s.cinema=b[6];s.fly=b[1]>1;
   p.x=b[0];p.y=b[1];p.z=b[2];look.turn=b[3];look.tilt=b[4];restart();clearance(p,look);say(b[5]);
  }
 }
 if(city&&a.detailView.pressed){
  say(moveTo(p,look,s.map===10?9:s.map===9?0:10));
 }
 if(city&&(a.site.pressed||touch.site)){
  touch.site=false;
  // Meridian's tour skips between districts. Other maps list their own route.
  const next=s.game>=100?s.map+1:s.map===0?17:s.map===20?13:s.map===16?11:s.map===12?1:s.map===10?0:s.map+1;
  say(moveTo(p,look,s.cinema?0:next));
 }
 if(touch.restore||s.reset>1.03&&!s.resetSent){
  touch.restore=false;s.resetSent=true;s.reset=0;time.scale=1;
  restore();return;
 }
 const armed=city&&s.cityConfirm&&pad.active;
 const circuit=city&&firing(a,touch,p,look,dt,issue);
 // On expiry or a crew detonation, a pull made against the last
 // armed frame must not pass through to the underlying weapon.
 if(armed&&!s.cityConfirm)fence();
 if(city&&!s.blockView&&!xr.active)watchLine(a,touch,look,c,dt);
 const attached=hookJump(a.jump.pressed,touch.jump);
 if(attached)a.jump=idleFire;
 const jump=!attached&&!!touch.jump;
 const lastPace=s.walkSpeed;
 const offset=walk(t,a,p,dt,headTurn(look),jump,headTilt(look),look);
 // The lens widens with walkSpeed. Filter that presentation value
 // through a fast turn or wall contact, never the swept velocity or aim.
 if(s.grappleFlight){
  const pace=me.reduceMotion?Math.min(7.48,s.walkSpeed):s.walkSpeed;
  s.walkSpeed=lastPace+(pace-lastPace)*(1-Math.exp(-dt*11));
 }
 // A fall below the ship requests a return during movement. Release
 // the live load here, never against a new round during admission.
 if(s.respawn&&!s.syncing&&!s.playing&&!s.pendingReset){
  if(s.carrying||s.tractor)dropLoad();
  return;
 }
 const far=ship?430:miami?360:s.north===0?283:142;
 c.x=p.x;c.y=p.y+s.eye+(me.reduceMotion||xr.active?0:offset);c.z=p.z;
 const sightRay=xr.active?aimHeadset(c,look,aim,far):null;
 const turn=sightRay?.turn??look.turn,tilt=sightRay?.tilt??look.tilt;
 s.waterfront=miami?(p.x>48||p.x< -45&&p.x> -172||p.z< -155||p.z>132):ship||s.north===0||p.z< -55||s.north>=0&&p.z< -44;
 // Keep the full precision camera. Only touch the public pose when
 // its stored value would actually change. Looking at a pile while
 // standing still should not publish a suit-sized update every tick.
 const at=t.at;
 if(at.x!==Math.fround(p.x))at.x=p.x;
 if(at.y!==Math.fround(p.y))at.y=p.y;
 if(at.z!==Math.fround(p.z))at.z=p.z;
 if(t.rotation.y!==Math.fround(turn))t.rotation.y=turn;
 if(t.suit!==undefined){
  // Exponential recovery never quite reaches rest. Only the public
  // costume settles here. Camera, aim and weapon timing stay exact.
  const kit=t.suit,crouch=Math.abs(1.65-s.eye)<.0001?0:1.65-s.eye;
  const pace=s.step<.0001?0:s.step,kick=Math.abs(s.recoil)<.0001?0:s.recoil;
  if(kit.pitch!==Math.fround(tilt))kit.pitch=tilt;
  if(pace&&kit.stride!==Math.fround(s.bob))kit.stride=s.bob;
  if(kit.pace!==Math.fround(pace))kit.pace=pace;
  const weapon=s.tool>=11?s.tool+2:s.tool;
  if(kit.weapon!==weapon)kit.weapon=weapon;
  if(kit.kick!==Math.fround(kick))kit.kick=kick;
  if(kit.crouch!==Math.fround(crouch))kit.crouch=crouch;
  const line=s.hookLine;
  if(line&&Number.isFinite(line.bx+line.by+line.bz)&&!s.playing&&!s.syncing){
   const rig=t.suit;
   if(rig.anchorX!==Math.fround(line.bx))rig.anchorX=line.bx;
   if(rig.anchorY!==Math.fround(line.by))rig.anchorY=line.by;
   if(rig.anchorZ!==Math.fround(line.bz))rig.anchorZ=line.bz;
   if(!rig.grapple)rig.grapple=1;
  }else if(t.suit.grapple)t.suit.grapple=0;
 }
 let dx=-Math.sin(turn)*Math.cos(tilt),yy=Math.sin(tilt),dz=-Math.cos(turn)*Math.cos(tilt);
 if(s.lesson||s.story){
  const assisted=sight(s.lesson||s.story,c,dx,yy,dz);
  if(assisted)[dx,yy,dz]=assisted;
 }
 if(circuit||armed||s.playing||s.syncing){s.squeezed=false;resetHook();return;}
 const pick=pointer.touch&&!xr.active?aimSight(c.x,c.y,c.z,dx,yy,dz,far):aim(c.x,c.y,c.z,dx,yy,dz,far);
 const h=pick&&Number.isFinite(pick.d+pick.nx+pick.ny+pick.nz)?pick:null;
 s.hit=h;
 if(h&&s.notice===surfaceHint)s.until=0;
 if(xr.active)placeSight(c,dx,yy,dz,h?.d);
 if(!s.hookLine&&!s.fly&&!s.hidden&&!s.scan&&!s.carrying&&!s.hitch&&!s.onTrigger&&s.zoom<.12&&onFoot(s))
  s.hookSight=hookSight(h,p,turn,tilt,aim,dt);
 const aimHeld=a.alt.held&&canAim(tool);
 const round=tool===0;
 const touchPress=!!touch.fire&&!s.onTrigger;
 s.onTrigger=!!touch.fire;
 if(round&&!s.breech&&s.rocketCycle&&currentLauncher().code!==244)resumeCycle(s,time.now,dt);
 const release=round&&s.breech?mechanism(s,a.fire.pressed||touchPress,a.fire.held||touch.fire,dt):false;
 if(!round||!s.breech)s.wait=Math.max(0,s.wait-dt);
 s.cycle=Math.max(0,s.cycle-dt);
 s.zoom+=((aimHeld?1:0)-s.zoom)*(1-Math.exp(-dt*16));
 // Resolve Use and release together before a cancelled lift can
 // reach either detonator or the next tool.
 if(s.carrying){
  touch.contract=false;grip(a,touch,c,dx,yy,dz);return;
 }
 const tapped=tool===9&&toggle(s,a.det.pressed||touch.use,issue);
 if(tapped){
  touch.use=false;s.recoil=.29;s.kick=.009;s.surge=.53;
 }
 const train=!tapped&&tool===9&&!airborne(s)?trainUse(s):null;
 if(train==='Blast pier'&&(touch.use||pad.active&&a.det.pressed)){
  touch.use=false;touch.demo=true;
 }
 if(train==='Pull gold'){
  if(a.det.held)nextGold=a.det.pressed?time.now+.24:renewGold;
  const due=nextGold!==null&&time.now>=nextGold;
  if(a.det.pressed||touch.use||due){
   // Keep the cadence across frame rates without replaying missed pulls.
   if(due)nextGold=nextGold+.24>time.now?nextGold+.24:time.now+.24;
   touch.use=false;
   issue({tool:15,ox:c.x,oy:c.y,oz:c.z,dx,dy:yy,dz});
   if(!s.status.rail.collecting){s.surge=.51;s.kick=.014;}
   return;
  }
 }
 // Stunts and the phone kit post their choices through touch. A job
 // shortcut is only meaningful in the city. Elsewhere the equipped
 // tool must still handle any simultaneous Fire, Aim or Use press.
 const contract=city&&(a.contract?.pressed||touch.contract);
 touch.contract=false;
 if(tool===9&&!(a.demo.pressed||touch.demo||contract)){
  grip(a,touch,c,dx,yy,dz);return;
 }
 const use=a.det.pressed||touch.use;touch.use=false;
 if((tool===11||tool===12)&&!contract&&!a.demo.pressed&&!touch.demo){
  const shot=a.fire.pressed||touchPress,alt=a.alt.pressed||touch.cut;
  touch.cut=false;
  if(tool===11){
   if((shot||alt||use)&&canPortal(s,shot,alt,use))foldControl(c,{dx,dy:yy,dz},h,shot,alt,use,aim,issue);
  }
  else gravityControl(c,{dx,dy:yy,dz},shot,alt,use,issue);
  return;
 }
 if(city&&(contract||use&&tool===0&&!mine(s)&&!airborne(s)&&s.rail<0&&!s.status?.job)){
  const elsewhere=awayFromJob(s,p);
  if(elsewhere){moveTo(p,look,0);resetHook();}
  if(s.status?.job){
   const done=s.status.job.phase==='won'||s.status.job.phase==='lost';
   s.jobFocus=a.stunt==='contract'||elsewhere||!s.jobFocus||done&&a.kitAction==='contract';
   if(s.jobFocus&&done)s.receiptAt=time.now;
   else say(s.jobFocus?"Meridian tracker on":"Tracker off");
  }else{
   if(s.tractor)dropLoad();
   issue({tool:27});s.jobFocus=true;s.rail=-1;
   s.cinema=0;s.station=-1;s.north=-1;s.scan=false;
   s.tool=10;s.wait=.24;s.squeezed=false;s.breech=false;s.ignition=-10;
   s.cycle=.23;s.zoom=0;
  }
  return;
 }
 if(tool===10&&!a.demo.pressed&&!touch.demo){
  const cut=a.alt.pressed||touch.cut;
  touch.cut=false;
  const shot=a.fire.pressed||touchPress;
  // The drum can still be moving when the player cuts the line.
  // Keep the delay for a second toggle or dart, never for Cancel.
  drumWait=Math.max(0,drumWait-dt);
  if(cut||use||shot){
   const mode=cut?25:use?26:24,alt=a.run.held||false;
   // Retire overlapping triggers even on a repeat during the delay.
   if(!canWinch(s,mode,a)||s.wait>0||!cut&&drumWait)return;
   if(mode===24&&s.status?.job&&s.status.rig?.points.some(p=>p.owner===s.owner&&(p.body===s.status.job.id||p.truck))){
    following=time.now;lastMark=s.resetTick;touch.followSafe=pointer.touch&&touchPress;
   }else following=-1;
   issue({tool:mode,alt,ox:c.x,oy:c.y,oz:c.z,dx,dy:yy,dz});
   if(mode!==26){
    s.rigShot=time.now;s.rigSign=cut?-1:1;s.lastShot=time.now;
    s.recoil=cut?.16:.5;s.kick=cut?.004:.012;s.surge=cut?.04:.18;
   }
   if(mode===26)drumWait=.15;
   else s.wait=cut?.12:.26;
  }
  return;
 }
 if(tool===5){
  guardBrush(a,touch,use,panelButtons.brush);
  if(use){s.brush=(s.brush+1)%mats.length;s.mat=mats[s.brush];say(matter[s.mat][0]);}
 }
 const detonate=(use&&tool!==5)||(a.alt.pressed&&tool===4);
 const erase=tool===5&&(a.alt.pressed||a.alt.held||touch.erase);
 const distance=h?h.d:86;
 let x=c.x+dx*distance,y=c.y+yy*distance,z=c.z+dz*distance;
 if(a.demo.pressed||touch.demo){
  touch.demo=false;
  if(miami&&!h){say('Aim at a building to arm charges');return;}
  if(s.rail>=0){
   const u=(c.z+29.125)/Math.max(.013,Math.abs(dz));
   const target=c.x+dx*Math.abs(u);
   if(s.wait<=0){
    issue({tool:14,x:target,y:3.26,z:-29.125});s.wait=.49;s.lastShot=time.now;
   }
   return;
  }
  if(s.wait<=0){s.breech=false;s.squeezed=false;issue({tool:8,x:h?x:s.north>=0?26.9:-2.2,y,z:h?z:s.north>=0?-91.3:-14.7});s.wait=1.77;s.lastShot=time.now;say("Column charges armed");}
  return;
 }
 if(tool===9)return;
 const vault=round&&!s.lesson&&!s.story&&!detonate?dip(s,a,jump,p,turn,dt,aim):null;
 const firingRay=round&&!s.lesson&&!s.story&&!detonate&&!vault&&(release||a.fire.pressed||a.fire.held||touch.fire)&&currentLauncher().code===244;
 if(firingRay){
  rayStep(s,time.now,dt,c,dx,yy,dz,h,issue);
  return;
 }
 if(s.rayLock||s.rayUntil){
  if(!round||vault||detonate||currentLauncher().code!==244||time.now>=Math.max(s.rayReport||0,s.rayMiss||0,s.rayUntil))stopRay(s);
  else releaseRay(s);
 }
 if(!detonate&&!(vault||release||a.fire.pressed||a.fire.held||touch.fire||erase)||s.wait>0&&!detonate)return;
 if(detonate&&!mine(s)){
  if(airborne(s)){issue({tool:44,alt:true});s.surge=.54;s.kick=.011;return;}
  say(pad.active?tool===4?"Plant a charge first":"Equip Charge and plant one first":"Place charges with 5");return;
 }
 if(!h&&!detonate&&tool!==0&&tool!==2&&tool!==6&&tool!==8){say(surfaceHint);s.wait=.22;return;}
 if(!detonate&&tool===7&&distance>3.25){say("Move within 3 metres");s.wait=.29;return;}
 if(tool===2&&(!h||distance>18)){x=c.x+dx*18;y=c.y+yy*18;z=c.z+dz*18;}
 if(tool===5&&!erase&&h){x+=h.nx*.198;y+=h.ny*.198;z+=h.nz*.198;}
 if(tool===4&&h){x+=h.nx*.049;y+=h.ny*.049;z+=h.nz*.049;}
 const which=detonate?4:tool;
 const action={tool:which===8?9:which,mat:s.mat,alt:!!(erase||detonate||which===0&&s.zoom>.5),x,y,z,dx,dy:yy,dz,ox:c.x,oy:c.y,oz:c.z};
 // A rocket jump always uses the stock charge, even for an owner.
 if(which===0&&!vault)action.mat=s.lesson||s.story?7:currentLauncher().code||s.mat;
 const nuke=which===0&&!vault&&action.mat===250;
 if(nuke&&nukeSpent(s)){
  equipLauncher('rocket');say("Nuke spent · Rocket ready");s.wait=.35;return;
 }
 if(nuke&&!h){say("Aim at a building to fire your Nuke");s.wait=.25;return;}
 if(vault)Object.assign(action,vault);
 else if(which===0&&h)zeroRocket(action);
 else if(which===8&&h&&roundMap(s.game))zeroCannon(action);
 const seed=issue(action);
 if(nuke&&seed){
  s.nukeSpent=true;equipLauncher('rocket');
  say("Nuke away · Rocket ready");
  if(!room.build)markGift(8);
 }
 s.breech=which===0;s.squeezed=false;
 s.lastShot=time.now;s.wait=delay[which];s.recoil=force[which];
 if(which===1||which===2)s.workShot={tool:which,at:time.now,x,y,z};
 if(which===0){
  if(seed)launchCycle(s,time.now);
  awaitImpact(s,action,seed,!!vault,p);
  const bore=barrel(action),tip=muzzle(dx,yy,dz,c);
  if(seed)leave(s,action,seed,tip,!vault&&roundMap(s.game)?aim:null);
  if(tip)Object.assign(bore,tip);
  s.ignition=time.now;s.rocketSeed=seed;s.rocketYaw=seed&1?1:-1;
  s.effects.push({k:20,m:0,p:1,...bore,owner:s.owner,seed});
 }else{
  s.kick=s.recoil*.020;s.effects.push({k:20,x:c.x,y:c.y,z:c.z,p:s.recoil,m:which});
 }
}
