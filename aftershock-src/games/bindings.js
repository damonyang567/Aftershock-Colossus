import {xr} from './headset.js';
import {pad,glyph,blockTriggers,blockPartialTriggers,pulling,fence} from './pad.js';
import {roundMap} from './rounds.js';
import {airborne,mine,canDrive,trainUse,planted,inFlight,streetCar,pilotSeat,slingLoad,replacedLift} from './triggers.js';
// The left column is also the physical input field in walk.starts. Keep
// these rows in order: a saved slot is its index + 1 (zero means default).
// Controller and fixed mouse inputs never travel with keyboard assignments.
export const actions=[
 ["hook","V","Grapple","hookAux"],
 ["jump","Space","Jump"],
 ["run","Shift","Sprint / boost"],
 ["lower","C","Crouch / dive","lowerAux"],
 ["upKey","W","Forward"],
 ["leftKey","A","Left"],
 ["downKey","S","Backward"],
 ["rightKey","D","Right"],
 ["fly","F","Toggle flight"],
 ["reset","X","Unstick"],
 ["det","E","Use / detonate"],
 ["next","Q","All weapons / swap"],
 ["fire","=","Fire · left click","fireAux"],
 ["alt","R Shift","Aim · right click","altAux"],
 ["demo","K","Blast / breach"],
 ["replay","R","Replay"],
 ["sling","Z","Sling"],
 ["winch","0","Winch"],
 ["portals","P","Portals"],
 ["gravity","G","Gravity gun"],
 ["one","1","Rocket"],
 ["two","2","Cutter"],
 ["three","3","Torch"],
 ["four","4","Vortex"],
 ["five","5","Charge"],
 ["six","6","Build"],
 ["seven","7","Strike"],
 ["eight","8","Sledge"],
 ["nine","9","Cannon"],
 ["inspect",";","Inspect loads"],
 ["stunts","Enter","Stunts","stuntsAux"],
 ["bulldozer","B","Bulldozer"],
 ["hijack","J","Aircraft / boat"],
 ["train","U","Money train"],
 ["contract","−","Job tracker"],
 ["site","M","Next view"],
 ["lens","]","Long lens"],
 ["tower","L","Tower"],
 ["detailView","I","Street detail"],
 ["other","Y","Fossil dig"],
 ["cloud","O","Weather"],
 ["slow","T","Slow motion"],
 ["quiet","\\","Hide HUD"],
 ["stats","F4","Statistics"],
 ["night","N","Round time"]
];
export const keys=actions.concat([
 ["leftOption","Option / Alt"],["quote","'"],["slash","/"],["backquote","`"],["ctrlRight","R Ctrl"],
 ["mouseBack","Mouse 4"],["mouseForward","Mouse 5"]
]);
const index=new Map(actions.map(([name],i)=>[name,i]));
const original=new Map(actions.map(([,label],i)=>[label,i]));
const defaults=actions.map((_,i)=>i);
export const defaultLayout=()=>defaults.slice();
const formatPos=57,format=1,checksumPos=62,revisionPos=63;
const grapple=index.get('hook'),loads=index.get('inspect'),option=keys.findIndex(k=>k[0]==='leftOption');
// Old slots were Option, V and semicolon. Translate the physical keys
// before using the new defaults, so a custom swap stays on the same keys.
// If a player already claimed V or semicolon, never displace that choice.
function upgrade(layout){
 for(let i=0;i<layout.length;i++){
  const k=layout[i];
  if(k===grapple)layout[i]=option;
  else if(k===loads)layout[i]=grapple;
  else if(k===option)layout[i]=loads;
 }
 if(layout[grapple]===option){
  if(layout[loads]===grapple&&!layout.includes(loads))layout[loads]=loads;
  if(!layout.includes(grapple))layout[grapple]=grapple;
 }
 return layout;
}
function checksum(layout){
 let h=53;
 for(let i=0;i<layout.length;i++)h=(h*31+layout[i]+1)&255;
 return h;
}
export function readLayout(data){
 if(!data?.[revisionPos])return defaultLayout();
 const layout=[],seen=new Set();
 for(let i=0;i<actions.length;i++){
  const key=data[i]-1;
  if(!Number.isInteger(key)||key<0||key>=keys.length||seen.has(key))return defaultLayout();
  seen.add(key);layout.push(key);
 }
 if(checksum(layout)!==data[checksumPos])return defaultLayout();
 return data[formatPos]===format?layout:upgrade(layout);
}
export function saveLayout(data,layout){
 if(!data||layout.length!==actions.length||new Set(layout).size!==actions.length||
    layout.some(i=>!Number.isInteger(i)||i<0||i>=keys.length))return false;
 // One version change publishes the new map to the local reader. The
 // checksum also guards a partial restore or an old pre-editor save.
 for(let i=0;i<layout.length;i++)data[i]=layout[i]+1;
 data[formatPos]=format;data[checksumPos]=checksum(layout);
 data[revisionPos]=(data[revisionPos]||0)%255+1;
 return true;
}
// A player who skips the editor keeps the original hold controls.
// Store options apart from the key list so old profiles remain valid.
function options(profile){
 const n=profile?.[58];
 return n>=0&&n<=3&&profile[59]===255-n?n:0;
}
let behavior=0;
export function toggleGrapple(){return !!(behavior&1);}
export function autoSprint(){return !!(behavior&2);}
let active=defaultLayout(),revision=-1,signature=-1,profileFormat=-1,custom=false,changed=0;
export function currentLayout(){return active.slice();}
export function keyRevision(){return changed+pad.revision;}
export function refreshLayout(data){
 const rev=data?.[revisionPos]||0,sign=data?.[checksumPos]||0;
 const flags=options(data);
 if(revision===rev&&signature===sign&&flags===behavior&&profileFormat===data?.[formatPos])return;
 profileFormat=data?.[formatPos];
 behavior=flags;
 revision=rev;signature=sign;
 active=readLayout(data);custom=active.some((v,i)=>i!==v);changed++;
}
const padKeys={jump:'A',lower:'B',det:'X',fly:'Y',hook:'LB',next:'RB',alt:'LT',fire:'RT',run:'L3',sling:'R3',winch:'Up',stunts:'Right',move:'L',info:'Start',replay:'Start',reset:'Start',hijack:'Right'};
// A menu shortcut follows a reassigned key without sampling the gamepad
// or mutating the shared movement inputs while the menu owns the screen.
export function bindingPressed(raw,action){
 const key=keys[active[index.get(action)]];
 return !!(key&&raw[key[0]]?.pressed);
}
export function keyLabel(action){
 if(pad.active)return glyph(padKeys[action]||'Down');
 if(action==="move"){
  const p=["upKey","leftKey","downKey","rightKey"].map(keyLabel);
  return p.join(p.some(t=>t.length>1)?" / ":"");
 }
 const i=index.get(action);
 return i===undefined?(action==="info"?"H":action):keys[active[i]][1];
}
// Convert only whole shortcut tokens, in a single pass so swaps don't
// cascade. Preserve ordinary prose, numbers, mouse labels and scores.
const hints=/\b(?:WASD|Shift|Space|Enter|Backslash|F4|[B-GI-Z])\b|\bA\b(?=\s*\/?\s*D\b|\s{2,})|(?<=Shift \+ )[0-9]\b|\b[0-9]\b(?=\s{2,}[a-zA-Z]|\s+Switch launcher)|;(?= {2,}Loads\b)|[−=\\]/g;
export function keyHints(text){
 if(pad.active&&text)return padHints(text);
 if(!custom||!text)return text;
 if(original.has(text))return keys[active[original.get(text)]][1];
 return text.replace(hints,k=>{
  if(k==="WASD")return keyLabel("move");
  const i=original.get(k==="Backslash"?"\\":k);
  return i===undefined?k:keys[active[i]][1];
 });
}
const rampKey=keys.findIndex(k=>k[0]==="backquote");
// B summons a bulldozer on foot in both cities. At a car's wheel it
// drops a ramp. The spare key is unavailable if the player remapped it.
export function rampShortcut(s){
 const spare=!active.includes(rampKey);
 if(s.game===102)return s.driving&&!s.driveVehicle?.dozer?'B':spare?'Backquote':'';
 if(s.driving?s.driveVehicle?.dozer:s.game===2||s.game===102)return spare?'`':'';
 return spare?'B / `':'B';
}
const out={move:{right:0,forward:0}};
let xrSelect=false;
// Reuse the view, but fetch the actual host button each step. A physical
// key can only claim one action. Controller bindings stay with the action.
export function mappedInputs(raw){
 // A headset select can outlive its controller as Mouse0. Keep the
 // keyboard and other devices live while that same click releases.
 xrSelect=(xr.active||xrSelect)&&!!(raw.fireAux?.held||raw.fireAux?.pressed||pointer.buttons&1);
 for(let i=0;i<actions.length;i++){
  const spec=actions[i],main=raw[keys[active[i]][0]],aux=spec[3]&&raw[spec[3]];
  out[spec[0]]=aux&&!(xrSelect&&spec[3]==="fireAux")&&(aux.held||aux.pressed||aux.released&&!(main?.pressed||main?.held))?aux:main;
 }
 out.info=raw.info;
 // Backquote is a spare binding. A reassigned key belongs to its chosen action.
 out.backquote=raw.backquote?.pressed&&!active.includes(rampKey)?raw.backquote:idle;
 // The secondary gamepad/middle-click shortcut and touch keep their
 // own hold semantics. Don't latch a Shift modifier used by other tools.
 out.toggleGrapple=toggleGrapple()&&out.hook!==raw.hookAux;
 out.autoSprint=autoSprint()&&!!(out.upKey?.held||out.downKey?.held||out.leftKey?.held||out.rightKey?.held);
 // Spawn's default stick combines WASD, arrows, controller and touch.
 // When a WASD button is reassigned, replace just its active axis. Leave
 // analog values, including partial deflection, alone at all other times.
 const stick=raw.move;
 const dx=Number(!!out.rightKey?.held)-Number(!!out.leftKey?.held);
 const dz=Number(!!out.upKey?.held)-Number(!!out.downKey?.held);
 const x=custom&&(raw.leftKey?.held||raw.rightKey?.held);
 const z=custom&&(raw.upKey?.held||raw.downKey?.held);
 out.move.right=dx||(x?0:stick.right);
 out.move.forward=dz||(z?0:stick.forward);
 return out;
}

const extraKeys=['info','controls','fireAux','altAux','hookAux','lowerAux','stuntsAux','arrowU','arrowD','arrowL','arrowR'];
export function keyboardPress(raw){
 for(const k of extraKeys)if(raw[k]?.pressed)return true;
 for(const k of keys)if(raw[k[0]]?.pressed)return true;
 return false;
}
const tap={pressed:true,held:true,released:false,time:0};
const idle={pressed:false,held:false,released:false,time:0};
const routes={jump:'A',lower:'B',det:'X',fly:'Y',hook:'LB',next:'RB',alt:'LT',fire:'RT',run:'L3',sling:'R3',winch:'Up'};
let heldFire=false,heldAlt=false,heldMiddle=false,heldUse=false,heldDemo=false,scene='',wasMenu=false,watching=false;
export function guardTools(){wasMenu=true;}
// The Job command returns a distant player to King Street. There it
// always shows the tracker, even when it was enabled in another view.
export function awayFromJob(s,p){
 return s.north>=0||s.station>=0||s.rail>=0||!!p&&Math.hypot(p.x-18.54,p.z-10.75)>85;
}
// A menu choice owns this step. In particular a held Sprint must not
// turn Column charges into a dam breach or a district demolition.
function menuAction(a){
 heldDemo||=!!a.demo.held;heldUse||=!!a.det.held;
 for(const [key] of actions)a[key]=idle;
 a.info=a.backquote=idle;a.blockPointer=true;
 a.move.right=a.move.forward=0;
}
export function takeStunt(a,touch,id){
 menuAction(a);a.stunt=id;
 touch.fire=false;touch.kitChoice=id;touch[id]=true;
}
// Mouse buttons and the pointer fallback can report one press on
// adjacent samples. Keep both paths quiet until the same click ends.
export function retireClick(primary,secondary,middle=false){
 if(primary)heldFire=true;
 if(secondary)heldAlt=true;
 if(middle)heldMiddle=true;
}
function retireWeapon(a,touch,keepAim=false){
 blockPartialTriggers();
 retireClick(a.fire!==pad.RT&&(a.fire.pressed||a.fire.held)||pointer.buttons&1,
  !keepAim&&(a.alt!==pad.LT&&(a.alt.pressed||a.alt.held)||pointer.buttons&2));
 if(!keepAim)a.alt=idle;
 a.fire=idle;touch.fire=false;
}
// A seat can end or change after the controller has handed off to
// another input. Retire only clicks already down on that transition.
// The thumb boxes sample their press later, when the HUD is drawn.
export function retireSeatFire(a,touch){
 retireWeapon(a,touch);
 retireClick(false,false,pointer.buttons&4);
 a.hook=idle;touch.hook=false;
 touch.seatChange=true;
}
// Respawn, preset views and the spillway each own the input step.
// Preserve just the selected view if there is one. Retire holds now
// so a fresh click on the next picture still works.
export function clearPlayInputs(a,touch,view){
 retireSeatFire(a,touch);
 wasMenu=false;
 heldDemo||=!!a.demo.held;heldUse||=!!a.det.held;
 for(const [key] of actions)a[key]=idle;
 a.info=a.backquote=idle;a.blockPointer=true;a.previous=false;
 a.move.right=a.move.forward=0;
 for(const key in touch)touch[key]=false;
 touch.tool=null;touch.respawn=true;
 if(view){a[view]=tap;a.kitAction=view;}
}
export {slingLoad};
// Several tools share Use with the job, traffic and train. The same
// decision supplies the prompt and checks it against the next snapshot.
export function useTarget(s){
 // The Sling checks thrown packs first. Other tools detonate
 // planted charges first, even when both groups are present.
 if(s.tool<9&&s.tool!==5){
  if(mine(s))return 'charges';
  if(airborne(s))return 'pack';
  return s.tool===0&&s.game===2&&!s.status?.job&&s.rail<0?'Job':'';
 }
 if(s.tool!==9)return '';
 if(s.carrying){
  const load=slingLoad(s);
  return load?load.armed?'Disarm':'Arm':'';
 }
 if(airborne(s))return 'pack';
 const train=trainUse(s);
 if(train!==null)return train;
 if(mine(s))return 'charges';
 return roundMap(s.game)&&canDrive(s)?'Drive':'';
}
export function driveChord(s){
 return roundMap(s.game)&&s.tool===9&&!s.carrying&&trainUse(s)===null&&mine(s)>0;
}
let shownTrain=null;
let shownUse='',shownLoad,shownModifier=false,ignoreUse=false;
export let retryLift=false;
let waitingLift=false,lifting=false;
let pendingPack=null;
export let changingPack='';
// Arm and Disarm share one toggle. A second press while the same
// Disarm prompt is waiting for a reply would put the pack back on.
export function waitForPack(s,tick){
 const hand=slingLoad(s);
 if(hand)pendingPack={seed:hand.seed,armed:!!hand.armed,tick};
}
// Reject both a stale picture arriving on the press and a new pickup
// arriving under a stale prompt. A gap alone never proves a replacement.
export function rejectLift(s){
 return waitingLift||replacedLift(s);
}
// A keyboard press can coincide with the very first complete pickup.
// Once shown, keep checking that exact pickup and action across gaps.
export function canToggleLift(s,keyboard){
 if(changingPack||rejectLift(s))return false;
 if(keyboard&&shownLoad==null)return slingLoad(s)?.seed!=null;
 return !staleUse(s);
}
// Before the first reply, keep the quick throw. Once we have seen a
// load, releasing over a missing or different pickup is a safe Drop.
export function rejectThrow(s){
 return retryLift||rejectLift(s)||shownLoad!=null&&shownLoad!==slingLoad(s)?.seed;
}
// A thumb press belongs to the previous picture. The same button
// can change from Arm to Drive or Detonate as the load is released.
function rememberLift(s,priorUse){
 if(lifting!==!!s.carrying)s.touch.liftChange=true;
 lifting=!!s.carrying;
 if(!lifting){
  shownLoad=undefined;waitingLift=retryLift=false;
  pendingPack=null;changingPack='';return;
 }
 const hand=slingLoad(s);
 const waiting=!hand&&rejectLift(s);
 // Some broken surfaces cannot hold a pack. Allow a retry when
 // the live report has advanced beyond the command's assigned tick.
 if(pendingPack&&hand&&(hand.seed!==pendingPack.seed||!!hand.armed!==pendingPack.armed||
    s.streetTick>pendingPack.tick))pendingPack=null;
 const changed=hand?.seed!==shownLoad||priorUse!==shownUse;
 if(changed||waiting||waitingLift||changingPack||pendingPack)s.touch.liftChange=true;
 changingPack=pendingPack?(pendingPack.armed?'Disarming…':'Arming…'):'';
 // A gap hides Arm. Retain the seed for the release check.
 waitingLift=waiting;shownLoad=hand?.seed??shownLoad;
 retryLift=s.tool===9&&!hand&&(waiting||time.now-s.lastShot>=.32);
}
const shownCharges=[];
const detonator=action=>action==='pack'||action==='charges';
export function chargeTarget(){return detonator(shownUse)?shownUse:'';}
export function canAim(tool){return tool<9&&tool!==4&&tool!==5;}
// A new selection never borrows the previous tool's click or Use.
// Keep desktop aim continuous only when both tools have a sight.
export function switchWeapon(s,a,tool){
 retireWeapon(a,s.touch,!pad.active&&canAim(s.tool)&&canAim(tool));
 if(a.det.pressed||a.det.held){heldUse=!!a.det.held;a.det=idle;}
}
// The desk also digs directly on pointer.down, including a thumb drag.
// Changing tools or leaving the desk ends the current stroke. Keep LT
// available for positioning the new tool before the next pull.
export function endStroke(a){
 retireClick(a.fire!==pad.RT&&(a.fire.pressed||a.fire.held)||pointer.down||pointer.buttons&1);
 blockTriggers(true);a.fire=idle;a.blockPointer=true;
}
// Build and Erase repeat. Stop both on Material or opposing strokes,
// including the sample before the HUD delivers a new thumb press.
export function guardBrush(a,touch,use,thumb){
 const build=a.fire.pressed||a.fire.held||touch.fire||!heldFire&&pointer.buttons&1||thumb?.fire.press.pressed;
 const erase=a.alt.pressed||a.alt.held||touch.erase||!heldAlt&&pointer.buttons&2||thumb?.erase.press.pressed;
 const stop=a.det.pressed||thumb?.use.press.pressed||build&&erase;
 if(!stop&&!use)return;
 retireWeapon(a,touch);blockTriggers();
 touch.erase=false;
 // Stop the currently displayed strokes, including a duplicate
 // Material tap on a keyboard change. Leave the next thumb edge free.
 if(stop)touch.targetChange=a.det.pressed?7:3;
}
let plantedWait=null,thrownWait=null,plantTick=-1,shownDeckUse=false;
export let detonating='';
// A second press against the old group can fire a new charge before
// it appears. Keep the two switches independent, including after a
// tool change. The solver reports at most 18 packs for the whole room.
export function chargeStamp(s,tick,tool,alt){
 if(tool===4)plantTick=tick=Math.max(tick,plantTick+1);
 if(alt){
  const group=tool===4?planted:inFlight,seeds=[];
  for(const q of s.charges)if(group(s,q))seeds.push(q.seed);
  if(tool===4)plantedWait={tick,seeds};
  else thrownWait={tick,seeds};
 }
 return tick;
}
function resolved(s,wait,group){
 return s.streetTick>wait.tick||!s.charges.some(q=>group(s,q)&&wait.seeds.includes(q.seed));
}
function changedCharge(s,next){
 if(detonator(shownUse))return next!==shownUse||!chargeGroup(s,false);
 // A direct first Use on Charge can coincide with the first plant
 // report. Never borrow a displayed deck switch or another tool's Use.
 return detonator(next)&&!(s.tool===4&&!shownUse&&!shownDeckUse);
}
function blockedDetonation(s,a){
 // A Drive chord is independent of a pending blast. Losing the road
 // or gaining an armed load cannot turn that chord into a detonation.
 if(a.run.held&&driveChord(s))return !canDrive(s);
 return !!detonating;
}
function rememberCharges(s,next){
 if(s.status&&!s.syncing&&!s.entering){
  if(plantedWait&&resolved(s,plantedWait,planted))plantedWait=null;
  if(thrownWait&&resolved(s,thrownWait,inFlight))thrownWait=null;
 }
 const wait=next==='charges'?plantedWait:next==='pack'?thrownWait:null;
 const changed=detonating||wait||changedCharge(s,next);
 if(changed){
  s.touch.targetChange|=4;
  if(s.tool===4&&!pointer.touch&&pointer.buttons&2)retireClick(false,true);
 }
 detonating=wait?'Detonating…':'';
}
// The two detonators each set off a group. Keep only the seeds in
// firing order. A moving charge can change body or enter its impact
// delay without becoming a new target. Crew charges don't count.
function chargeGroup(s,save){
 const matches=shownUse==='pack'?inFlight:planted;
 let n=0;
 for(const q of s.charges){
  if(!matches(s,q))continue;
  if(save)shownCharges[n]=q.seed;
  else if(shownCharges[n]!==q.seed)return false;
  n++;
 }
 if(save)shownCharges.length=n;
 return n===shownCharges.length;
}
function staleUse(s){
 if(shownUse!==useTarget(s))return true;
 if(shownUse==='pack'||shownUse==='charges')return !chargeGroup(s,false);
 if(s.tool===9&&s.carrying){
  const load=slingLoad(s);
  return !load||load.seed!==shownLoad||s.cancelGrip;
 }
 return false;
}
function vehicleType(s){
 return s.odRide?.type||(s.marinaRide?'boat':s.onboard?'air':s.driving?'drive':'foot');
}
function inStunt(s){
 return s.racing||s.racePending||s.breaker||s.wing||s.guiding||s.airshow||s.runaway||s.oilRun;
}
function assignedSeat(s){
 return s.owner&&(pilotSeat(s)||!!streetCar(s));
}
// Save scalar IDs, since a rig update can mutate the old records in place.
// Cut cancels a pin first. Reel always operates the newest hand cable,
// and Cut all includes the older cables but never the aircraft hoist.
let shownRig={lines:[]},liveRig={lines:[]};
// Pin and Link share a dart. Cancel and Cut share a blade. A second
// press on the same picture can plant another pin or cut the next line.
// Keep the drum separate so a delayed Stop never prevents a Cut.
let pendingRig=null,pendingDrum=null,winchTick=-1;
export let winchWait='',reelWait='';
export function resetToolTargets(){
 shownTrain=null;
 plantedWait=thrownWait=null;plantTick=-1;detonating='';shownUse='';shownDeckUse=false;shownCharges.length=0;
 pendingRig=pendingDrum=null;winchWait=reelWait='';winchTick=-1;
 shownRig.pin=undefined;shownRig.lines.length=0;
 cyan=coral=undefined;closingPortals=null;portalTick=-1;
}
export function winchStamp(s,mode,alt,tick){
 // Reel acts on the newest cable. Sorting a Cut before it would
 // move the previous cable instead, even if both inputs were valid.
 winchTick=tick=Math.max(tick,winchTick+1);
 readRig(s,liveRig);
 const {pin,lines,reel}=liveRig,line=lines.at(-1);
 if(mode===26){
  const label=reel===(alt?-1:1)?'Stopping…':alt?'Feeding…':'Reeling…';
  pendingDrum={tick,line,reel,label};
 }else{
  const label=mode===24?pin?'Linking…':'Pinning…':pin&&!alt?'Cancelling pin…':'Cutting…';
  pendingRig={tick,pin,line,label,watchPin:mode===24||!!pin};
 }
 return tick;
}
function readRig(s,view){
 const r=s.status?.rig,pin=r?.points?.find(q=>q.owner===s.owner);
 view.pin=pin?pin.id??-1:0;
 view.lines.length=0;
 view.reel=0;
 if(r?.lines)for(const line of r.lines)if(line.owner===s.owner&&!line.hook){
  view.lines.push(line.id??-1);view.reel=line.reel;
 }
}
function lostModifier(held){
 return pad.L3.released||!held&&(shownModifier||pad.active&&pad.runContact);
}
function rememberWinch(s){
 readRig(s,liveRig);
 const {pin,lines,reel}=liveRig,line=lines.at(-1);
 const before=shownRig.lines.at(-1),known=shownRig.pin!==undefined;
 // A rig persists after the last cut, including its event history.
 // A missing report cannot confirm a shot. A later live tick can
 // confirm a miss even when no anchor or motor changed.
 const gap=!s.status?.rig&&known&&(shownRig.pin||before!=null);
 if(s.status?.rig){
  const q=pendingRig,d=pendingDrum;
  if(q&&(s.streetTick>q.tick||(q.watchPin?pin!==q.pin:line!==q.line)))pendingRig=null;
  if(d&&(s.streetTick>d.tick||line!==d.line||reel!==d.reel))pendingDrum=null;
 }
 const wait=gap?'Checking winch…':pendingRig?.label||'';
 const drum=pendingDrum?.label||'';
 const fire=winchWait!==wait||known&&pin!==shownRig.pin;
 const cut=fire||known&&!pin&&line!==before;
 const use=winchWait!==wait||reelWait!==drum||known&&(line!==before||reel!==shownRig.reel);
 // A box press is delivered after walk. Do not let it follow a
 // changed target or wake up when the waiting caption disappears.
 s.touch.targetChange=(fire?1:0)|(cut?2:0)|(use?4:0);
 if(!pad.active&&cut&&pointer.buttons&2)retireClick(false,true);
 if(winchWait!==wait)blockPartialTriggers();
 winchWait=wait;reelWait=drum;
 if(!gap){
  const prior=shownRig;shownRig=liveRig;liveRig=prior;
 }
}
function staleWinch(s,action,all=false){
 if(winchWait||action==='reel'&&reelWait)return true;
 readRig(s,liveRig);
 const before=shownRig.lines,now=liveRig.lines;
 // No target means no command or cooldown, even when this is the
 // first input after picking up the controller.
 if(!now.length&&(action==='cut'?!liveRig.pin:action==='reel'))return true;
 if(shownRig.pin===undefined)return false;
 if(!s.status?.rig&&(shownRig.pin||before.length))return true;
 const pin=shownRig.pin!==liveRig.pin;
 const released=lostModifier(all);
 if(action==='cut'){
  if(pin||released)return true;
  if(all)return before.length!==now.length||now.some((id,i)=>id!==before[i]);
  return !liveRig.pin&&before.at(-1)!==now.at(-1);
 }
 if(action==='reel')return released||before.at(-1)!==now.at(-1)||shownRig.reel!==liveRig.reel;
 return pin;
}
export function canWinch(s,mode,a){
 const stale=staleWinch(s,mode===25?'cut':mode===26?'reel':'pin',a.run.held);
 // A fresh Cut can interrupt the drum immediately. A trigger already
 // moving on Use, or the mapped half of that click, is not fresh.
 if(stale||mode===26){
  blockTriggers();
  if(!pad.active)retireClick(a.fire.pressed||pointer.buttons&1,a.alt.pressed||pointer.buttons&2);
 }
 return !stale;
}
// Each trigger replaces just its own colour. Clear removes both.
// Keep the seeds, since the room may update a portal in place.
let cyan,coral,portalTick=-1;
export let closingPortals=null;
export function canClearPortals(){
 return !closingPortals&&(cyan!=null||coral!=null);
}
export function portalHint(short=false){
 if(closingPortals)return 'Closing portals…';
 if(cyan!=null&&coral!=null)return short?'Linked':'Linked · Walk or shoot through';
 if(cyan!=null)return 'Place coral';
 return coral!=null?'Place cyan':'Aim at a wall or floor';
}
function portalSeed(s,slot){
 return s.status?.folds?.find(q=>q.owner===s.owner&&q.slot===slot)?.seed;
}
// Clear and a fresh placement can land on one slow-motion tick.
// Keep their input order even when the journal sorts by seed.
export function portalStamp(tick,clear){
 portalTick=Math.max(tick,portalTick+1);
 if(clear)closingPortals={tick:portalTick,cyan,coral};
 return portalTick;
}
function rememberPortals(s){
 const nextCyan=portalSeed(s,0),nextCoral=portalSeed(s,1),q=closingPortals;
 const primary=nextCyan!==cyan,secondary=nextCoral!==coral;
 // A second Clear on the old pair would close a new gate fired in
 // the meantime. Both colours remain available while closing.
 if(q&&s.status&&(s.streetTick>q.tick||
    (q.cyan==null||nextCyan!==q.cyan)&&(q.coral==null||nextCoral!==q.coral)))closingPortals=null;
 s.touch.targetChange=(primary?1:0)|(secondary?2:0)|(primary||secondary||q?4:0);
 if(!pad.active&&pointer.buttons)retireClick(primary&&pointer.buttons&1,secondary&&pointer.buttons&2);
 cyan=nextCyan;coral=nextCoral;
}
function stalePortal(s,shot,alt,clear){
 if(clear)return !canClearPortals()||cyan!==portalSeed(s,0)||coral!==portalSeed(s,1);
 return shot&&cyan!==portalSeed(s,0)||alt&&coral!==portalSeed(s,1);
}
// Check the queued thumb action again at delivery, after any intervening
// world update. A change to the opposite colour alone is harmless.
export function canPortal(s,shot,alt,clear){
 const stale=stalePortal(s,shot,alt,clear);
 // Clear wins a chord even when the mapped click arrives a step late.
 if(clear||stale){
  if(!pad.active)retireClick(shot||pointer.buttons&1,alt||pointer.buttons&2);
  blockTriggers();
 }
 return !stale;
}
function staleTrigger(s,alternate,all){
 if(s.tool===4)return alternate&&(detonating||staleUse(s));
 if(s.tool===10)return staleWinch(s,alternate?'cut':'pin',all);
 return s.tool===11&&(alternate?coral!==portalSeed(s,1):cyan!==portalSeed(s,0));
}
// The first keyboard Use still refers to the pad prompt. A handoff
// clears L3 before mapping the key. Never turn Drive into Detonate.
function staleKeyUse(s,a){
 if(s.tool===10)return staleWinch(s,'reel',a.run.held);
 if(s.tool===11)return stalePortal(s,false,false,true);
 return staleUse(s)||driveChord(s)&&(lostModifier(a.run.held)||a.run.held&&!canDrive(s));
}
// Stage can replace the world between walk and the HUD. Remember the
// targets the player saw, even on mouse, and never a frame of Film.
export function rememberTargets(s){
 if(s.ready&&!s.lobby&&!s.loading&&!s.playing&&s.game!==3&&!inStunt(s)&&vehicleType(s)==='foot'){
  if(s.game===5&&!s.entering&&(pad.active||s.padFilm||chargeTarget()||s.charges.length))s.refreshDeckPrompt?.();
  // Compare a gradual pull against the previous prompt before replacing
  // its snapshot. Only retire the trigger whose action changed.
  if(s.tool===4||s.tool===10||s.tool===11){
   if(pulling('LT')&&staleTrigger(s,true,pad.L3.held))blockPartialTriggers('LT');
   if(pulling('RT')&&staleTrigger(s,false))blockPartialTriggers('RT');
  }
  const priorUse=shownUse,next=useTarget(s);
  if(s.game===2&&!s.syncing&&!s.entering){
   const r=s.status?.rail;
   if(r?.gold!=null)s.padGold=r.gold&&r.cases?.length!==0;
   // The same USE box can change from Blast to Pull to Drive before
   // the panel receives the press. Keep a thrown pack independent.
   const train=s.tool===9&&!s.carrying&&next!=='pack'?trainUse(s):null;
   if(train!==shownTrain)s.touch.targetChange|=4;
   shownTrain=train;
  }
  if(plantedWait||thrownWait||detonator(next)||detonator(priorUse))rememberCharges(s,next);
  shownUse=next;
  shownDeckUse=s.game===5&&s.odHint?.startsWith('E');
  shownModifier=pad.active&&pad.runContact;
  if(detonator(shownUse))chargeGroup(s,true);
  if(lifting||s.carrying)rememberLift(s,priorUse);
  // A tool change or respawn doesn't remove a pin. Keep the last
  // live target through a report gap until this round actually ends.
  if(s.tool===10&&!s.syncing&&!s.entering)rememberWinch(s);
  if(s.tool===11&&!s.syncing&&!s.entering)rememberPortals(s);
  return shownUse;
 }
 return '';
}
export function finishPad(s,ride){
 const next=inStunt(s)?'stunt':vehicleType(s),craft=s.odRide||s.marinaRide;
 // Exiting a ride or stunt returns Fire to the weapon in hand. The
 // previous click may still be down long after a mouse or touch takeover.
 if(scene&&scene!=='foot'&&next==='foot'&&out.fire)retireSeatFire(out,s.touch);
 // A trigger can start moving below threshold while the mouse still
 // owns the camera. Don't turn the rest of that pull into a seat action.
 if(!pad.active){
  if(scene!==next||ride!==craft)blockPartialTriggers();
  scene=next;return;
 }
 // The local rides ease back at their own rates. Start that return
 // after the same short rest as a street car on a stick glance.
 // A jet ski keeps its aim while firing. Leave mouse glances alone.
 if(craft?.glance>.4&&(pad.yaw||pad.pitch||next==='jet'&&(pad.RT.held||pad.LT.held)))craft.glance=.4;
 // Cameras can change after inputs are mapped, including a late grant
 // without a pending seat. Retire partial travel on the actual cut,
 // before it can turn into throttle, a ram or a rocket.
 if(scene!==next||ride!==craft){
  scene=next;
  // Steering, boost and climb belong to the seat or stunt we left.
  // Keep look live while the movement stick returns to centre.
  if(next==='foot')fence(true);
  else blockTriggers();
 }
}
// After a timeout the street prompts are live again. A late grant is
// welcome while looking around. Once the player chooses an action,
// release just that overdue seat before the camera or weapon can change.
const streetKeys=['jump','fly','hook','fire','alt','det','next','sling','winch','gravity','portals',
 'demo','contract','stunts','train','tower','site','lens','detailView','one','two','three','four','five','six','seven','eight','nine'];
export function lateSeat(a,s,cancel){
 const q=s.padLateSeat,t=s.touch;
 const reset=a.reset.pressed||t.restore||s.padCommand?.key==='restore';
 if(a.stunt)q.street=true;
 if(!q.street&&(reset||s.padCommand||s.carrying||s.tractor||s.cityConfirm||s.hookLine||
    pad.Left.pressed||pad.Right.pressed||pointer.wheel||
    !pointer.touch&&!a.blockPointer&&pointer.down&&pointer.buttons&1||
    t.tool!=null||t.use||t.cut||t.volley||t.block||
    streetKeys.some(k=>a[k]?.pressed||pad[routes[k]]?.pressed||pointer.touch&&t[k])))q.street=true;
 if(q.name==='Redline'){
  // Redline also appears among street cars. A late reply still owns
  // the stunt camera, unless the player has already acted on foot.
  const road=s.status?.road,run=road?.run;
  if(run||road?.vehicles&&s.streetTick>q.until*60&&
     !road.vehicles.some(v=>v.name==='Redline'&&v.owner===s.owner))s.padLateSeat=null;
  if(run&&run.owner===s.owner&&run.done<0){
   if(q.street&&s.padCommand?.key!=='race'&&!t.race)cancel(q);
   else{
    t.race=true;
    if(pad.active){fence(true);a.move.right=a.move.forward=0;}
   }
  }
  return;
 }
 const available=q.air?s.status?.bird:s.status?.road?.vehicles;
 if(!available)return;
 const granted=q.air?pilotSeat(s):streetCar(s);
 if(granted){
  s.padLateSeat=null;
  // Drive is still the requested action. Don't exit and request a
  // second car when the first one arrives exactly on that press.
  if(q.air&&(a.stunt==='hijack'||s.padCommand?.key==='hijack')||
     !q.air&&granted.dozer&&s.padCommand?.key==='bulldozer')return;
  if(!reset&&!a.stunt&&q.name==='Car'&&!granted.dozer&&shownUse==='Drive'&&useTarget(s)==='Drive'&&
     (pad.X.pressed||a.det.pressed||t.use))a.acceptCar=true;
  else if(q.street&&(q.air||!!granted.dozer===(q.name==='Bulldozer')))cancel(q);
 }else if(s.streetTick>q.until*60)s.padLateSeat=null;
}
export function padInputs(a,s,raw,dismissDistrict=false,cancelSeat,slingUse){
 a.previous=false;a.kitAction=a.stunt='';a.acceptCar=a.cancelSeat=a.cancelDistrict=false;
 const menu=s.help||s.armory||s.odMenu||s.scout||s.playing||s.syncing||s.respawn;
 const vehicle=vehicleType(s),stunt=inStunt(s);
 // Stunt camera objects can be replaced on every step. Track the action
 // they represent so holding fire through an exit cannot fire on foot.
 const context=stunt?'stunt':vehicle;
 const change=scene!==context;
 scene=context;
 // A live record may be updated in place. Remember who had control
 // on the preceding step, independently of the current owner field.
 const viewer=!!(s.breaker&&s.status?.derrick?.owner!==s.owner||
  s.racing&&s.status?.road?.run?.owner!==s.owner);
 const handoff=viewer||watching&&!!(s.racing||s.breaker);
 if(!s.playing)watching=viewer;
 // Keep a held mouse button from taking over when controller UI closes.
 const primary=!!(a.fire.pressed||a.fire.held||pointer.buttons&1||(pointer.touch||s.game===3)&&pointer.down);
 const secondary=!!(a.alt.pressed||a.alt.held||pointer.buttons&2);
 // Cancel owns this press before the car, the charge group or the
 // tool selector can see it. The flyover also borrows Back and Use.
 const exitView=s.blockView&&(pad.active&&(pad.X.pressed||pad.B.pressed||pad.RT.pressed||pad.LT.pressed)||
  pad.interrupted&&(primary||secondary||a.det.pressed));
 const cancelBox=s.cityConfirm&&s.touch.use;
 // A keyboard shortcut or wheel turn during confirmation must not
 // drop a Gravity load, board a ride or combine with a queued FIRE.
 const cancelCircuit=s.cityConfirm&&(pad.X.pressed||pad.B.pressed||cancelBox||pointer.wheel||
  a.other.pressed||a.hijack.pressed||a.bulldozer.pressed||a.backquote?.pressed||streetKeys.some(k=>k!=='fire'&&a[k]?.pressed));
 // Linking and impact offer only Exit. A corrected flight report can
 // arrive on this press. Keep both halves of a click off that rocket.
 const flightWait=!s.zombies&&(s.game===2||s.game===102)&&(s.guiding?.pending||s.guiding?.ended);
 if(flightWait)retireClick(primary,secondary);
 if(s.zombies||s.game===3){heldDemo=heldUse=false;}
 else{
  // A click over a box can outlast that box. Don't accept the late
  // mouse binding as a new dart or cut when the pointer reaches play.
  if(context==='foot'&&(s.tool===4||s.tool===5||s.tool===10||s.tool===11)&&!pointer.touch&&!pointer.down&&pointer.buttons){
   retireClick(pointer.buttons&1,pointer.buttons&2);
  }
  // A pad request can outlive the pad. Keep the on-foot weapon quiet
  // until the grant or timeout. A fresh desktop or thumb command on
  // arrival still belongs to the vehicle if that hand already took over.
  if(s.padBoard&&!menu){
   blockTriggers();
   a.cancelSeat=!!(s.padBoard.cancel||a.det.pressed||a.hijack.pressed||s.touch.use||s.touch.hijack);
   s.touch.use=s.touch.hijack=false;
  }
  a.waitingSeat=!!s.padBoard&&(a.cancelSeat||pad.active||pad.interrupted||!assignedSeat(s));
  if(a.waitingSeat||dismissDistrict){
   retireClick(primary,secondary);
   a.sling=a.hook=a.contract=a.bulldozer=a.backquote=idle;
   s.touch.demo=s.touch.volley=s.touch.cut=s.touch.erase=s.touch.hook=false;
   s.callAt=-1;
  }
  // A held shortcut must be released after Resume. A new edge is usable immediately.
  heldDemo=(a.demo.pressed||a.demo.held)&&(a.waitingSeat||dismissDistrict||!!menu||
   !a.demo.pressed&&(heldDemo||wasMenu||pad.engaged||pad.interrupted));
  if(heldDemo)a.demo=idle;
  // An interrupted lift already consumes this sample as a Drop. Don't
  // let the incoming hold grab again as soon as the cooldown expires.
  if(s.carrying&&s.cancelGrip){
   retireClick(primary,secondary);
   blockTriggers();
  }
  // Keep a rejected Use quiet through release. A held key could
  // otherwise start collecting gold after a change at the bridge.
  if(a.det.pressed||!a.det.held)heldUse=false;
  if((pad.engaged||dismissDistrict||a.cancelSeat)&&a.det.held)heldUse=true;
  if(pad.interrupted&&!pad.active&&!menu&&!s.padBoard&&context==='foot'){
   // Cut owns the chord, even if its target just disappeared.
   if(s.tool===10&&a.alt.pressed)a.det=idle;
   if(a.det.pressed&&staleKeyUse(s,a))heldUse=true;
   if(heldUse||primary&&staleTrigger(s,false)||secondary&&staleTrigger(s,true,a.run.held)){
    retireClick(primary,secondary);
   }
  }
  if(heldUse)a.det=idle;
  if(!menu&&s.padLateSeat?.use&&(s.game===2||s.game===102)&&context==='foot'){
   s.touch.use=true;s.padLateSeat.use=false;
  }
  // A train update may arrive again between the thumb and its delivery.
  // A keyboard hold can repeat only the gold pull it started.
  if(!pad.active&&!menu&&!s.padBoard&&context==='foot'&&s.game===2&&s.tool===9&&!s.carrying&&
     (a.det.pressed||a.det.held||s.touch.use||slingUse?.press.pressed||a.demo.pressed)&&!airborne(s)){
   const train=trainUse(s);
   // Blast or Pull owns this press. Retire a competing lift through
   // release, including the other half of a split mouse click.
   const blast=s.rail>=0&&a.demo.pressed;
   const pressing=blast||a.det.pressed||a.det.held&&train==='Pull gold'||slingUse?.press.pressed;
   if((train!==null||shownTrain!==null)&&(pressing||s.touch.use)){
    retireClick(primary);s.callAt=-1;s.touch.fire=s.touch.volley=false;
    if(pressing)s.touch.targetChange|=blast||a.det.pressed?5:1;
   }
   if(shownTrain!==train||train===''){
    heldUse=!!a.det.held;a.det=idle;s.touch.use=false;
   }
  }
  // A queued thumb tap and a remapped key can reach the driver, deck
  // or job before the weapon code. Recheck the group before any of
  // them can use the press. Keep an explicit Shift + Use for Drive.
  if(!pad.active&&!menu&&!s.padBoard&&context==='foot'&&!s.carrying&&s.tool<10&&s.tool!==5&&
     roundMap(s.game)&&(a.det.pressed||s.touch.use||s.tool===4&&a.alt.pressed)){
   const next=useTarget(s);
   if(detonator(shownUse)||detonator(next)){
    const reject=changedCharge(s,next)||blockedDetonation(s,a);
    if(reject){
     heldUse=!!a.det.held;a.det=idle;s.touch.use=false;
     if(s.tool===4)a.alt=idle;
    }
    retireClick(primary,s.tool===4&&secondary&&(reject||a.det.pressed||s.touch.use));
    s.squeezed=false;s.callAt=-1;
   }
  }
 }
 heldFire=primary&&(heldFire||!!menu||wasMenu);
 heldAlt=secondary&&(heldAlt||!!menu||wasMenu);
 // Mouse1 is also a hoist shortcut. Retire its delayed echo without
 // consuming a separate mapped Grapple key or controller bumper.
 heldMiddle=!!(pointer.buttons&4||raw.hookAux?.held||raw.hookAux?.pressed)&&
  (heldMiddle||s.onboard&&(!!menu||wasMenu)||a.waitingSeat);
 wasMenu=!!menu;
 if(heldFire)a.fire=idle;
 if(heldAlt)a.alt=idle;
 if(heldMiddle&&a.hook===raw.hookAux)a.hook=idle;
 // Spawn can report a headset select as Mouse0 as well as a pad.
 // Only the fenced sample may commit a shot, even after a menu closes.
 a.blockPointer=heldFire||xr.active||xrSelect;
 if(xr.active){a.fire=a.alt=idle;s.touch.fire=false;}
 const filtered=pad.active||pad.guardStick||pad.returning||pad.stickEcho;
 if(filtered||pad.deviceStick||pointer.touch){
  // An independent thumb can steer across a held direction key.
  // Keep the keyed component, including arrows, even after unplug.
  const thumb=pointer.touch&&!filtered;
  const x=+!!raw.arrowR?.held-+!!raw.arrowL?.held;
  const y=+!!raw.arrowU?.held-+!!raw.arrowD?.held;
  a.move.right=+!!a.rightKey.held-+!!a.leftKey.held||x||(thumb?a.move.right:pad.x);
  a.move.forward=+!!a.upKey.held-+!!a.downKey.held||y||(thumb?a.move.forward:-pad.y);
 }
 if(s.scout&&pad.active){
  s.scout.step=pad.dx||pad.dy||pad.tab;
  if(pad.B.pressed||pad.Start.pressed)s.scout.cancel=true;
  else if(pad.A.pressed)s.scout.take=true;
  a.move.right=a.move.forward=0;
 }
 if(menu)return;
 if(!s.zombies&&cancelSeat&&s.padLateSeat&&(s.game===2||s.game===102)&&context==='foot')lateSeat(a,s,cancelSeat);
 // Resolve an overdue grant before deciding whether a real boarding
 // has displaced the confirmation. A rejected seat leaves it intact.
 if(!s.padCommand&&(exitView||cancelCircuit||s.cityConfirm&&assignedSeat(s))){
  retireClick(primary||cancelBox,secondary);menuAction(a);
  s.touch.use=s.touch.fire=false;a.cancelDistrict=true;return;
 }
 if(s.padCommand){
  // Commit a panel choice only once, in the gameplay context where
  // it was selected. A trigger can cross the threshold on this step,
  // one sample after confirm, before the new tool has appeared.
  blockTriggers();
  const {key,launcher}=s.padCommand;s.padCommand=null;
  menuAction(a);a.kitAction=key;
  // A late grant already put us in this seat. Let the camera catch
  // up without sending the shortcut that would immediately eject us.
  if(key==='bulldozer'&&streetCar(s)?.dozer)return;
  if(typeof key==='number'){s.touch.tool=key;s.touch.launcher=key===0?launcher:null;}
  else if(key==='launcher'){if(s.tool===0)s.touch.nextLauncher=true;else s.touch.tool=0;}
  else if(key==='metro'&&s.game===102)a.site=tap;
  else if(key==='cityGuide'&&s.game===102)a.stunts=tap;
  else if(key==='guided'||key==='ramp'||key==='block'||key==='restore'||key==='race'||key==='crane')s.touch[key]=true;
  else a[key]=tap;
  return;
 }
 if(!pad.active)return;
 // Keep a spectator's stick or trigger out of an arriving vehicle.
 // Camera and exit remain available, including on the handoff step.
 if(s.padBoard||s.racePending||flightWait||handoff){
  if(s.padBoard){
   a.cancelSeat=a.cancelSeat||pad.X.pressed||pad.B.pressed;
  }else if(pad.B.pressed||pad.X.pressed)a.det=tap;
  else if(pad.Y.pressed&&(!s.racePending||s.status?.road?.run))a.fly=tap;
  fence(!!s.padBoard);a.move.right=a.move.forward=0;return;
 }
 // The Big One borrows the trigger. Only fire and cancel belong to
 // the prompt. In particular, Use with Sling can also request a car.
 if(s.cityConfirm){
  a.fire=pad.RT;
  return;
 }
 // The flyover hides the equipped tool. Don't fetch a car, place a
 // pin or change equipment until the street controls are visible.
 if(s.blockView){
  a.jump=pad.A;a.run=pad.L3;a.fly=pad.Y;
  return;
 }
 for(const action in routes){
  // A tool shortcut retires the triggers. On a ride or in a stunt
  // that would cut the throttle or release a half-drawn Low Pass.
  if(stunt||vehicle!=='foot'){
   if(action==='sling'||action==='winch')continue;
   // These keyboard shortcuts also fire on Jump. On the controller
   // only the advertised trigger should commit a line or light fuel.
   if(action==='jump'&&(s.airshow||s.oilRun))continue;
   if(action==='next'&&!s.airshow&&!s.onboard)continue;
   if(action==='fly'&&!stunt&&(s.driving||s.marinaRide))continue;
  }
  const b=pad[routes[action]];
  if(b.pressed||b.held||b.released)a[action]=b;
 }
 // Only a bumper cast can use the controller preference. The anchor
 // itself owns the toggle, and hitching a load always requires a hold.
 a.toggleGrapple=pad.tapGrapple&&a.hook===pad.LB;
 // The mover inverts only walk and swim speed for auto-sprint. Keep
 // the actual stick click for boosts, modifiers and flight.
 if(vehicle==='foot'&&!stunt&&s.game!==3&&(pad.x||pad.y))a.autoSprint=pad.autoRun;
 if(s.zombies){if(pad.Start.pressed||xr.controls&&pad.B.pressed&&!s.zExit)a.info=tap;return;}
 if(s.game===3){
  a.other=pad.Y;a.reset=pad.X;a.previous=pad.Left.pressed;
  return;
 }
 // A weapon change retires a pending R3 fetch as well as the triggers.
 // Otherwise returning to Sling while still holding R3 calls a car.
 const switching=a.next.pressed||pad.Left.pressed||a.winch.pressed;
 if(context==='foot'&&switching)a.sling=idle;
 if(context==='foot'&&(pad.X.held||s.tool===4&&pad.LT.pressed)){
  // Never operate a newly selected tool with the old tool's Use press.
  // Holding Use to collect gold is valid only for the original action.
  if(pad.X.pressed)ignoreUse=false;
  // Never reinterpret the Drive chord as Detonate when traffic or
  // a charge changes between the prompt and the input sample.
  if(driveChord(s)&&(lostModifier(a.run.held)||a.run.held&&!canDrive(s)))ignoreUse=true;
  if(switching||a.sling.pressed)ignoreUse=true;
  const stale=staleUse(s)||blockedDetonation(s,a);
  if(stale)ignoreUse=true;
  // The displayed interaction owns this press, including partial
  // travel. Collecting gold repeats while held. Starting the Job
  // also changes Aim to Cut, so retire both triggers on that step.
  const collecting=shownUse==='Pull gold'&&pad.X.held&&!ignoreUse;
  if(!s.carrying&&(pad.X.pressed||collecting||s.tool===4&&pad.LT.pressed)&&
     (stale||s.tool===4||shownUse)){
   a.fire=idle;s.squeezed=false;s.callAt=-1;blockTriggers(shownUse!=='Job');
   if(stale&&s.tool===4)a.alt=idle;
  }
  if(ignoreUse)a.det=idle;
 }
 if(stunt||vehicle!=='foot'){
  if(s.racing&&pad.LT.held)a.jump=pad.LT;
  if(pad.B.pressed&&!(s.odRide?.type==='heli'||s.onboard))a.det=pad.B;
  if(s.marinaRide&&(pad.X.pressed||pad.B.pressed||pad.Right.pressed))a.hijack=tap;
  if(s.odRide?.type==='car'||s.odRide?.type==='slide'||s.driving&&!stunt&&!s.driveVehicle?.dozer||s.marinaRide){
   if(!change&&(pad.RT.held||pad.LT.held))a.move.forward=pad.throttle;
  }
  if(s.game===5&&pad.Right.pressed)a.info=tap;
 }else if(!s.carrying&&s.game===5&&s.odHint?.startsWith('J')&&a.sling.pressed){
  a.sling=idle;a.hijack=tap;
 }else{
  // A busy sling cannot open Stunts or board a boat. Treat these
  // shortcuts as unavailable instead of synthesizing a throw on release.
  if(pad.Right.pressed&&(!s.carrying||s.game===5))a[s.game===5?'info':s.game===4?'hijack':s.game===102?'site':'stunts']=tap;
  a.previous=pad.Left.pressed;
 }
 if(context==='foot'&&s.tool===9&&!s.carrying&&pad.leftContact&&pad.RT.held){
  a.fire=idle;blockTriggers(true);
 }
 if(context==='foot'&&s.tool===9&&s.carrying){
  // Only the control shown beside Release owns this lift. Squeezing
  // RT during a car fetch must not keep the car held after R3 comes up.
  if(s.fetching)a.fire=idle;
  else a.sling=idle;
  const released=s.fetching?pad.R3.released:pad.RT.released;
  // A slow Drop can start before the lift button comes up, or before
  // an overlapping Arm press. Wait for a full pull to drop a held load.
  if(pad.leftContact)a.det=idle;
  if(released||pad.LT.pressed){
   // Drop takes priority. A simultaneous toggle and release, or a
   // different load arriving on release, must never launch a bomb.
   if(pad.leftContact||pad.X.pressed)s.cancelGrip=true;
   a.det=idle;blockTriggers();
  }
 }
 // A shared ride can be granted between two frames, before the driver
 // or pilot camera has set its local flag. Guard that initial frame too.
 // On Capsize a J prompt belongs to R3. Use still operates the
 // equipped tool there, including Arm while holding a Sling load.
 const boarding=s.game===5&&s.odHint?.startsWith('E')&&a.det.pressed||
  (s.game===2||s.game===102)&&context==='foot'&&(pad.RT.held||pad.LT.held)&&assignedSeat(s);
 if(change||boarding||a.next.pressed||a.previous||a.info.pressed||a.stunts.pressed||a.hijack.pressed||a.winch.pressed||a.sling.pressed&&!s.carrying){
  s.squeezed=false;
  // Do not turn a throttle or held trigger into a weapon.
  if(pad.RT.held||pad.LT.held)a.fire=a.alt=idle;
  blockTriggers();
 }
 // Build / Erase and the jet ski's cutter / rockets repeat while held.
 // Never start the opposite action just by letting one trigger go.
 // Portal colours also need an unambiguous pull. Keep Exit on the jet.
 const dualTool=context==='foot'&&(s.tool===5||s.tool===11);
 if(dualTool||vehicle==='jet'){
  const stale=dualTool&&s.tool===11&&stalePortal(s,a.fire.pressed,a.alt.pressed,a.det.pressed);
  if(stale||dualTool&&a.det.pressed||pad.overlap){
   if(stale)a.det=idle;
   a.fire=a.alt=idle;
   blockTriggers();
  }
 }
}
const shortcuts={WASD:'L',Shift:'L3',Space:'A',V:'LB',E:'X',Q:'RB',Z:'R3',F:'Y',C:'B',Enter:'Right',J:'Right',H:'Start',X:'Start'};
function padHints(text){
 // Convert existing in-world instructions once. Keep unit suffixes,
 // scores and single letters in names intact. A menu action needs its path.
 return text.replace(/\b(?:Mouse \/ WASD|A *\/ *D|W *\/ *S|WASD|[Rr]ight[ -]click|[Cc]lick|CLICK|Space|Shift \+ K|Shift|V|Enter|Hold G|W tuck|S brake|K(?= +BLOW)|[ULR](?= {2,})|[CEFHJQWXZ])\b/g,k=>{
  if(k==='Mouse / WASD')return glyph('R')+' / '+glyph('L');
  if(k.includes('/')||k==='W')return glyph('L');
  if(k==='W tuck')return glyph('RT')+' tuck';
  if(k==='S brake')return glyph('LT')+' brake';
  if(k==='Hold G')return 'Hold '+glyph('RT');
  if(k==='K')return glyph('X');
  if(k==='R')return glyph('Start')+' →';
  if(k==='U'||k==='L'||k==='Shift + K')return glyph('Down')+' Kit →';
  if(/click$/i.test(k))return glyph(k.length>5?'LT':'RT');
  return shortcuts[k]?glyph(shortcuts[k]):k;
 });
}
