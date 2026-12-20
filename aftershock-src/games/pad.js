import {xr,sampleHeadset,headsetLabel,snapTurn} from './headset.js';
// One sampler per local walk step. Spawn supplies both named buttons and,
// on some devices, standard gamepad snapshots. Never double-count a press.
export const buttons=['A','B','X','Y','LB','RB','LT','RT','Back','Start','L3','R3','Up','Down','Left','Right'];
const neutral=['South','East','West','North','L bump','R bump','L trig','R trig','View','Menu','L click','R click'];
const sony=['×','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3'];
const xbox=['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS'];
const icons={L:'Ⓛ',R:'Ⓡ',Up:'✚↑',Down:'✚↓',Left:'✚←',Right:'✚→',D:'✚'};
export const styles=['Auto','PlayStation','Xbox'];
const legends=[neutral,sony,xbox];
const ps3={Back:'Select',Start:'Start'},ps4={Back:'Share'},x360={Back:'Back',Start:'Start'};
function systemKeys(id,brand){
 // Only a specific product name distinguishes console generations.
 if(brand===1){
  if(/\b(?:dual[ -]?shock|ps|play[ -]?station(?:\(r\))?)\s*3\b/i.test(id))return ps3;
  if(/\b(?:dual[ -]?shock|ps|play[ -]?station(?:\(r\))?)\s*4\b/i.test(id))return ps4;
 }
 if(brand===2&&/\bx[ -]?box[ -]?360/i.test(id))return x360;
 return null;
}
const defaults={style:0,speed:10,fine:44,moveDead:17,lookDead:13,autoRun:false,tapGrapple:false};
export const pad={...defaults,active:false,brand:0,invert:false,x:0,y:0,dx:0,dy:0,revision:0};
// On entering a new room the browser can report no touch until the
// next tap. Offer the thumb controls from the first frame on a phone.
// This predicts only the layout. Never simulate a touch or a press.
let desktopInput=false;
export function touchLayout(){
 if(xr.active)return false;
 if(pointer.touch)return true;
 if(desktopInput||pad.active)return false;
 const w=canvas.width,h=canvas.height;
 return Math.min(w,h)<=510&&Math.max(w,h)<=1040&&(h>w||w>=1.55*h);
}
export function restorePad(){
 Object.assign(pad,defaults);pad.invert=!!me?.invertY;pad.revision++;
}
export function glyph(name){
 const xrKey=headsetLabel(name);
 if(xrKey)return xrKey;
 if(!pad.style&&pad.system?.[name])return pad.system[name];
 return icons[name]||legends[pad.style||pad.brand][buttons.indexOf(name)]||name;
}
export function identify(id){
 // Product names and explicit vendor IDs only. Generic "Wireless Controller"
 // and the standard layout say nothing about who made a controller.
 // Compatibility labels and virtual devices describe an output layout.
 if(/\b(?:virtual|emulated|emulation|emulator|compatible|compatibility|layout|mapping|mapped as|profile|mode|style|buttons|sidewinder|remote|flight stick|nintendo)\b/i.test(id)||
    /\bfor (?:the )?(?:ps[345]|play[ -]?station|x[ -]?box|dual[ -]?(?:sense|shock))/i.test(id))return 0;
 const vendor=/(?:\b(?:vendor(?:\s+id)?|vid)[\s:=_-]*(?:0x)?|^\s*)([\da-f]{4})(?=\b|_)/i.exec(id)?.[1].toLowerCase();
 if(vendor&&vendor!=='054c'&&vendor!=='045e')return 0;
 const ps=vendor==='054c'||/\bdual[ -]?(?:sense|shock)|\bplay[ -]?station|\bsony\b|\bps[345]\b/i.test(id);
 const xb=vendor==='045e'||/\bx[ -]?box(?=\b|\d|controller|one\b)|\bmicrosoft\b/i.test(id);
 return ps===xb?0:ps?1:2;
}
const slots=new Map();
let current=null,previous=0,blocked=0,lockMove=false,lockLook=false,nav=0,wait=0,wasPointer=false;
let saved=false,yaw=0,pitch=0,seenRaw=false;
const triggers=(1<<6)|(1<<7);
const turnRate=3.55,tiltRate=2.63;
let initialized=false;
const clamp=v=>Number.isFinite(v)?Math.min(1,Math.max(-1,v)):0;
// A stick at exactly the configured radius can round just outside
// it in float32. Use the same neutral boundary for release and play.
const tolerance=1e-7;
const centered=(x,y,percent)=>x*x+y*y<=(percent*.01+tolerance)**2;
function scale(x,y,dead,curve){
 const r=Math.hypot(x,y);
 if(r<=dead+tolerance)return 0;
 const t=(Math.min(1,r)-dead)/(1-dead);
 return t*(1-curve+curve*t)/r;
}
// Read each trigger once, including the partial travel used for fencing.
const pull={left:0,right:0};
function rawMask(list,old){
 let mask=0;
 for(let i=0;i<16;i++){
  const b=list[i],v=typeof b==='number'?b:b?.value,pressed=b?.pressed;
  // A hole is not a release. In particular, releasing a marked line
  // or a loaded sling here would commit an action on a broken sample.
  if(pressed!==undefined&&typeof pressed!=='boolean')return -1;
  if(v===undefined?pressed===undefined:!Number.isFinite(v)||v<0||v>1)return -1;
  // Some pads report a digital press at the first hint of travel.
  // Prefer the analog threshold where the trigger supplies a value.
  if(i===6||i===7){
   const value=v===undefined?+pressed:v;
   if(i===6)pull.left=value;else pull.right=value;
   const threshold=old&(1<<i) ? .16 : .32;
   if(value>=threshold)mask|=1<<i;
  }else if(pressed||v>=.5)mask|=1<<i;
 }
 return mask;
}
const fields=buttons.map(name=>'pad'+name);
let namedHeld=0,namedContact=0;
function mappedMask(raw,view){
 let mask=0;
 namedContact=0;
 for(let i=0;i<16;i++){
  const b=i===8?view:raw[fields[i]],down=b?.held;
  if(down)namedContact|=1<<i;
  // An inherited hold without a Spawn press is not a new action.
  if(b?.pressed||down&&(namedHeld&(1<<i)))mask|=1<<i;
 }
 return mask;
}
let serial=0,echo=0,nativeTaps=0;
function pushed(x,y,oldX,oldY,dead,returning=false){
 const r=x*x+y*y,prior=oldX*oldX+oldY*oldY;
 // Never let drift below the chosen dead zone take focus. Small
 // deliberate adjustments still work once this hand owns the camera.
 const start=Math.max(.27,dead*.01+.035);
 if(r<=start*start)return false;
 if(prior<=start*start)return true;
 if(r<=.32*.32||(x-oldX)**2+(y-oldY)**2<.16*.16)return false;
 // A quick spring return can bend between samples. If the last
 // position projected onto the new direction was already farther
 // out, the stick is still coming in. A reversal remains a push.
 const dot=x*oldX+y*oldY;
 return r>prior||dot<.9*Math.sqrt(r*prior)&&(!returning||dot<r);
}
function sample(slot,mask,lx,ly,rx,ry){
 const edge=mask&~slot.mask;
 slot.move=!slot.fresh&&pushed(lx,ly,slot.lx,slot.ly,pad.moveDead,slot.returning);
 slot.look=!slot.fresh&&pushed(rx,ry,slot.rx,slot.ry,pad.lookDead);
 const activity=slot.fresh?0:edge?3:slot.move||slot.look?2:0;
 slot.lx=lx;slot.ly=ly;slot.rx=rx;slot.ry=ry;
 slot.mask=slot.contact=mask;slot.edge=edge;
 if(activity)slot.used=true;
 return activity;
}
function waitForCenter(x,y,waiting,dead){
 // One missing component invalidates direction and magnitude together.
 // Only an observed neutral pair can end the hold on this stick.
 return !Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1||
  !!waiting&&!centered(x,y,dead);
}
// These physical keys feed Spawn's combined stick even when the game
// has reassigned them. Game actions use the remapped buttons separately.
const horizontalKey=raw=>raw.leftKey?.held||raw.rightKey?.held||raw.arrowL?.held||raw.arrowR?.held;
const verticalKey=raw=>raw.upKey?.held||raw.downKey?.held||raw.arrowU?.held||raw.arrowD?.held;
const directionKey=raw=>horizontalKey(raw)||verticalKey(raw);
function sameTravel(x,y,right,forward){
 if(Math.abs(x-right)<tolerance&&Math.abs(y-forward)<tolerance)return true;
 // Both axes can be in range while the diagonal exceeds unit travel.
 // Recognize only its exact capped vector, never a shorter thumb drag.
 const length2=right*right+forward*forward;
 if(length2<=1||Math.abs(right)>1||Math.abs(forward)>1)return false;
 const r=Math.sqrt(length2);
 return Math.abs(x-right/r)<tolerance&&Math.abs(y-forward/r)<tolerance;
}
function echoesStick(raw,right,forward){
 const x=raw.move.right,y=raw.move.forward;
 // A key can replace one component before normalization. Check its
 // sign and full travel as well as the exposed controller component.
 return sameTravel(x,y,right,forward)||
  (raw.leftKey?.held||raw.arrowL?.held)&&sameTravel(x,y,-1,forward)||
  (raw.rightKey?.held||raw.arrowR?.held)&&sameTravel(x,y,1,forward)||
  (raw.upKey?.held||raw.arrowU?.held)&&sameTravel(x,y,right,1)||
  (raw.downKey?.held||raw.arrowD?.held)&&sameTravel(x,y,right,-1);
}
let sharedStick=null;
function poll(raw,view,s){
 let list,length=0;
 try{
  list=typeof navigator!=='undefined'&&navigator.getGamepads?.();
  const n=list?.length;
  if(Number.isSafeInteger(n))length=n;
 }catch{list=null;}
 const immersive=sampleHeadset(list,length,s,raw.move,pad);
 if(immersive){list=immersive;length=immersive.length;}
 serial++;
 let complete=0;
 if(s.zombies&&!xr.active){
  for(let i=0;i<fields.length;i++){
   const b=i===8?view:raw[fields[i]];
   if(b?.pressed&&b.released)complete|=1<<i;
  }
 }
 const freshTaps=complete&~nativeTaps;
 nativeTaps=complete;
 sharedStick=null;
 pad.stickEcho=false;
 let candidate=null,first=null,mapped=null,rank=0,count=0,reported=0,stick=false,devicesChanged=false;
 for(let i=0;i<length;i++){
  // A slot can disappear during a poll. Finish reading it before
  // marking it present, so a failed read follows the unplug path.
  let id='',index,slot,mask=-1,lx,ly,rx,ry;
  try{
   const device=list[i];
   if(!device||device.connected===false)continue;
   try{id=String(device.id||'');}catch{} // Identity alone is optional.
   index=device.index??i;
   slot=slots.get(index);
   if(slot?.seen===serial)continue;
   if(device.mapping==='standard'){
    const b=device.buttons,a=device.axes;
    if(b?.length>=16&&a?.length>=4){
     mask=rawMask(b,slot?.standard&&slot.id===id?slot.mask:0);
     lx=a[0];ly=a[1];rx=a[2];ry=a[3];
    }
   }
  }catch{continue;}
  const standard=mask>=0;
  if(!slot||slot.id!==id||slot.standard!==standard){
   devicesChanged=true;
   const brand=identify(id);
   slot={id,standard,brand,system:systemKeys(id,brand),mask:0,left:1,right:1};
   slots.set(index,slot);
  }
  slot.fresh=!slot.seen;slot.seen=serial;
  count++;first=first||slot;
  // Nonstandard snapshots have no portable order. Only one set of
  // Spawn actions is available, so never assign it to multiple devices.
  if(!standard){if(!mapped||slot===current)mapped=slot;continue;}
  slot.moveFault=waitForCenter(lx,ly,slot.moveFault,pad.moveDead);
  slot.lookFault=waitForCenter(rx,ry,slot.lookFault,pad.lookDead);
  const activity=sample(slot,mask,slot.moveFault?0:lx,slot.moveFault?0:ly,
   slot.lookFault?0:rx,slot.lookFault?0:ry);
  // A pad can keep feeding the shared stick after another takes over.
  // Only a new left-stick push ends a return or inherited hold. A
  // button or camera turn on that pad says nothing about movement.
  if(slot.move)slot.returning=false;
  else if(slot.fresh||slot.moveFault||centered(lx,ly,pad.moveDead))slot.returning=true;
  if(slot.returning&&(lx||ly)&&Number.isFinite(lx)&&Number.isFinite(ly)&&
     echoesStick(raw,lx,-ly)){
   if(pointer.touch)pad.stickEcho=true;
   // Only a unique match can identify which return to keep on loss.
   if(!slot.moveFault)sharedStick=sharedStick===null?slot:false;
  }
  slot.left=pull.left;slot.right=pull.right;
  if(slot.left>.12)slot.contact|=1<<6;
  if(slot.right>.12)slot.contact|=1<<7;
  reported|=slot.contact;
  // A bad reading on the active stick can still echo through Spawn's
  // shared movement. Don't attribute that hold to another controller.
  slot.lostMove=slot.moveFault&&(slot===current||!!slot.lostMove)&&
   !centered(raw.move?.right||0,raw.move?.forward||0,pad.moveDead);
  if(slot.lostMove||Math.hypot(slot.lx,slot.ly)>.17)stick=true;
  if(activity>rank||activity&&activity===rank&&slot===current){candidate=slot;rank=activity;}
 }
 for(const [i,q] of slots)if(q.seen!==serial){slots.delete(i);devicesChanged=true;}
 pad.connected=count>0;
 if(count)seenRaw=true;
 if(!count||mapped){
  // A delayed named echo of a raw button must not become a second press.
  // A repeated edge on a suppressed hold cannot take focus back either.
  const inherited=namedContact&~namedHeld;
  const named=mappedMask(raw,view),shadow=reported|echo;
  const keys=named&~(shadow|inherited);
  namedHeld=keys;
  if(!count&&seenRaw&&list){
   if(!keys)seenRaw=false;
   echo=0;return null;
  }
  if(!count){
   mapped=fallback;
   mapped.seen=serial;first=mapped;
  }
  // When the device list changes, Spawn's combined named buttons may
  // belong to a different hand even if the first visible slot stayed.
  mapped.fresh=devicesChanged||mapped.sampled!==serial-1;
  mapped.sampled=serial;
  // Another pad's partial pull can hide a named hold or its Cancel.
  // Treat that overlap as an interruption, never a release to throw
  // or launch. R3 is the Sling's other hold-to-throw control.
  const held=mapped===current?previous:0;
  const grip=(held|keys)&(triggers|1<<11);
  mapped.conflict=!!(grip&&((held|named)&shadow));
  // The unnamed stick also includes WASD, arrows and a phone thumb.
  // With no visible device, motion by itself is never proof of a pad.
  // A named button can establish ownership even if polling is denied.
  const shared=(count||keys||pad.active)&&!directionKey(raw)&&!stick&&!pad.guardStick&&
   (!pointer.touch||pad.active||keys);
  const activity=sample(mapped,keys,shared?clamp(raw.move?.right):0,shared?-clamp(raw.move?.forward):0,0,0);
  // A hidden hold still needs a release after a swap. Contact keeps
  // the fence and its hint alive without creating a new action.
  mapped.contact|=namedContact;
  if(activity>rank){candidate=mapped;rank=activity;}
 }else namedHeld=namedContact=0;
 if(!candidate)candidate=current?.seen===serial?current:first;
 // Last Ride Out preserves a complete native tap between raw polls.
 // Only attribute it to a known, unambiguous pad with no raw contact
 // on either poll. A held or fenced button still belongs to raw input.
 candidate.taps=count===1&&candidate.standard&&!candidate.fresh&&!devicesChanged?
  freshTaps&~(reported|echo|blocked):0;
 echo=reported;
 candidate.activity=candidate.taps?3:rank;
 candidate.make=count>1&&(!candidate.standard||!candidate.used)?0:candidate.brand;
 return candidate;
}
const fallback={mask:0,rx:0,ry:0,brand:0,left:1,right:1};
// Show only current stick travel while tuning. Named buttons alone do
// not expose a right axis or a controller-exclusive left axis.
export function travel(look){
 if(!current?.standard||(look?current.lookFault:current.moveFault))return null;
 const v=look?Math.hypot(current.rx,current.ry):Math.hypot(current.lx,current.ly);
 return Math.round(100*Math.min(1,v));
}
// The car and crane retain the last command. Compare with that command,
// not the previous frame, so slow steering still adds up. Always pass
// through a stop, a reversal, full travel and non-controller controls.
export function steadyAxis(value,sent){
 if(!pad.active||!value||Math.abs(value)>=1)return value;
 if(Math.abs(value)<.01)return 0;
 return value*sent>0&&Math.abs(value-sent)<.02?sent:value;
}
// A thumb can take over while Spawn's shared stick is still returning
// to centre. Track that return even if a mouse or key intervenes first.
let lastRight=0,lastForward=0,lastStick=null,maskedReturn=false;
// With a direction key down, the other component can shrink as the
// pair is normalized. A reversal or more travel can't come from that
// normalization. Keep the same noise margin as an unmasked return.
function returningAxis(value,prior){
 return value>=Math.min(0,prior)-.08&&value<=Math.max(0,prior)+.08;
}
function returningStick(input){
 const raw=input.move;
 const pending=pad.interrupted||pad.returning||maskedReturn;
 maskedReturn=false;
 const owner=pad.active&&current.standard&&!current.moveFault?current:null;
 if(owner)owner.returning=true;
 // Another controller can own the camera while the shared stick still
 // follows the old one. Keep that observed position for a possible
 // unplug. Never infer the source from the order of the devices.
 if(sharedStick)lastStick=sharedStick;
 else if(pad.active){
  // Touch may take over later. Follow a missing partner's return
  // while the new driver's own stick is still at rest.
  if(owner&&lastStick&&lastStick!==owner&&(lastStick.seen!==serial||lastStick.moveFault)&&
     centered(owner.lx,owner.ly,pad.moveDead)&&returningTravel(input))return false;
  lastStick=owner;
 }
 if(lastStick?.seen===serial&&!lastStick.moveFault){
  lastRight=lastStick.lx;lastForward=-lastStick.ly;
  return !pad.active&&!!(lastRight||lastForward)&&lastStick.returning&&(!pointer.touch||pad.stickEcho);
 }
 lastStick=null;
 if(pad.active){
  if(!directionKey(input)){lastRight=raw.right;lastForward=raw.forward;}
  return false;
 }
 return pending&&returningTravel(input);
}
function returningTravel(input){
 if(!lastRight&&!lastForward)return false;
 const raw=input.move;
 const x=lastRight,y=lastForward;
 const right=raw.right,forward=raw.forward;
 const h=horizontalKey(input),v=verticalKey(input);
 if(h||v){
  // Let a distinct thumb steer on the exposed axis. Save the old
  // vector until the key comes up so its release can't restart a ride.
  maskedReturn=true;
  if(!pointer.touch)return true;
  return (h||returningAxis(right,x))&&(v||returningAxis(forward,y));
 }
 const drag=pointer.touch&&(pointer.dx||pointer.dy)&&
  Math.hypot(right-x,forward-y)>.16;
 if(drag&&pad.interrupted&&pad.deviceStick&&!pad.standard)return false;
 const path=Math.min(1,Math.max(0,(right*x+forward*y)/(x*x+y*y)));
 // A drag may start several steps after loss. Compare direction at the
 // remaining travel. Keep some room for jitter, and the full margin
 // near centre or without a new drag. A straight return stays quiet.
 const margin=drag&&!centered(right,forward,pad.moveDead)?.08*Math.max(.5,path):.08;
 if(!path||Math.abs(right-x*path)>margin||Math.abs(forward-y*path)>margin)return false;
 // Remember only the remaining travel. A new push in the same
 // direction can start before the old stick reaches exactly zero.
 lastRight=x*path;lastForward=y*path;
 return true;
}
for(const k of buttons)pad[k]={pressed:false,held:false,released:false,time:0};
export function fence(keepLook=false){
 blocked|=current?.contact||0;
 previous=nav=wait=0;
 lockMove=!!current&&!centered(current.lx,current.ly,pad.moveDead);
 if(!keepLook){
  lockLook=!!current&&!centered(current.rx,current.ry,pad.lookDead);
  pad.yaw=pad.pitch=0;
 }
 pad.x=pad.y=pad.dx=pad.dy=pad.tab=pad.throttle=0;
 for(const k of buttons){
  const b=pad[k];b.pressed=b.held=b.released=false;b.time=0;
 }
}
export function saveAim(look){
 saved=true;yaw=look.turn;pitch=look.tilt;
}
// Sample the last film angle before restoring the live one. readPad
// already kept the controller delta for aimPad. A mouse or thumb drag
// instead lives in Spawn's aim and must follow the camera back once.
export function resumeAim(look,live){
 const x=look.turn-yaw,y=look.tilt-pitch;
 const drag=saved&&(pointer.dx||pointer.dy)&&Number.isFinite(x+y);
 look.turn=live.turn+(drag?x:0);
 look.tilt=drag?Math.max(-1.548,Math.min(1.548,live.tilt+y)):live.tilt;
}
// Local rides start moving on the boarding step. Retire walking,
// sprint and jump before they can become throttle, boost or climb.
export function boardRide(a){
 if(!pad.active)return;
 fence(true);
 a.move.right=a.move.forward=0;
}
// A local seat request can precede its owner record by several frames.
// Keep the trigger off the weapon still in hand until the request ends.
export function waitForSeat(s,name,seconds,air=false){
 if(!pad.active)return;
 s.padBoard={name,air,until:time.now+seconds};
 s.squeezed=false;s.callAt=-1;s.stepOff=null;
 fence();
}
export function readPad(raw,look,dt,s,keyboard,view,boxPress,scanKeys){
 if(!initialized){pad.invert=!!me?.invertY;initialized=true;}
 const next=poll(raw,view,s);
 const swap=next!==current||!!next?.fresh,was=pad.active,brand=pad.brand;
 // The keyboard scan arbitrates input ownership. Touch still maps
 // every action, but needs this scan only when a pad can compete.
 if(!keyboard&&(!pointer.touch||was||next?.activity||next?.contact||next?.mask))keyboard=scanKeys?.(raw);
 const moving=!!(pointer.dx||pointer.dy);
 const down=!!(pointer.down||pointer.buttons);
 if(pointer.touch)desktopInput=false;
 else if(keyboard||down||moving||pointer.wheel)desktopInput=true;
 const freshDown=down&&!wasPointer;
 const panel=boxPress?.(s,next?.activity||next?.contact);
 // In a headset a trigger can also move the pointer. Keep ownership
 // stable through a pinch. Hands navigate menus by native box presses.
 const other=xr.active?panel||xr.gestures&&!xr.focus:panel||keyboard||pointer.wheel||freshDown||moving;
 wasPointer=down;
 // A phone can still report touch mode throughout a pad session. A
 // disappearing pad's last movement is not a thumb on the ring. Let a
 // new touch take over immediately, or wait for the shared stick to rest.
 // A finger still resting on LIVE isn't a new thumb movement.
 const thumb=pointer.touch&&(moving||freshDown);
 // A named pad shares its axis with the keyboard and thumb. On a
 // mouse handoff its old hold must not resume as unfiltered movement.
 // A real thumb sample or a held direction key still works immediately.
 const lostMove=was&&(swap&&(!pointer.touch||lockMove||pad.x||pad.y)||
  other&&!current?.standard&&(lockMove||pad.x||pad.y));
 pad.guardStick=!!(raw.move?.right||raw.move?.forward)&&!thumb&&
  !!(pad.guardStick||lostMove||current?.standard&&!next?.standard&&!pointer.touch);
 current=next;
 pad.brand=next?.make||0;
 if(!next||other||swap)pad.active=false;
 if(next&&!other&&(xr.active||next.activity||next.fresh&&next.mask)&&
    !(pointer.touch&&!next.standard&&!next.mask&&!was))pad.active=true;
 // On a re-established controller a neutral stick can have small drift.
 pad.deviceStick=!!(next?.standard||next?.used&&next!==fallback);
 if(pad.guardStick&&(pad.active||pad.deviceStick&&!pointer.touch)&&
    centered(raw.move.right,raw.move.forward,pad.moveDead))pad.guardStick=false;
 const system=pad.brand?next.system:null;
 if(xr.changed||was!==pad.active||brand!==pad.brand||pad.system!==system)pad.revision++;
 pad.system=system;
 const mask=next?.mask||0;
 const interrupted=swap||!!next?.conflict||was&&!pad.active;
 pad.interrupted=was&&interrupted;
 if(interrupted){
  fence();
  // A new deliberate edge on an already known second pad may navigate,
  // but its existing holds and triggers must first return to rest.
  if(swap&&next&&!next.fresh&&!next.conflict){
   blocked=next.contact&(~next.edge|triggers);
   if(next.move)lockMove=false;
   if(next.look)lockLook=false;
  }
 }
 blocked&=next?.contact||0;
 // A gradual pull often spends several samples below the press
 // threshold. Quarantine partial travel during a handoff or click,
 // not on every quiet frame after the mouse or keys have stopped.
 if(!pad.active)blocked|=other||down?next?.contact||0:mask;
 pad.engaged=!was&&pad.active;
 const live=mask&~blocked;
 const pulse=pad.active?next.taps:0;
 const elapsed=Math.min(.075,Math.max(0,dt/(s.slow?.23:1)||0));
 for(let i=0;i<buttons.length;i++){
  const b=pad[buttons[i]],flag=1<<i;
  b.held=!!((live|(pulse&triggers))&flag);
  b.pressed=!!(pulse&flag)||b.held&&!(previous&flag);
  b.released=!b.held&&!!(previous&flag);
  b.time=b.held?b.time+elapsed:0;
 }
 previous=live;
 pad.throttle=(pad.RT.held?next.right:0)-(pad.LT.held?next.left:0);
 // An opposite pull can begin below the digital press threshold.
 // On Sling, even a quarantined Drop can veto a throw or a car fetch.
 // Contact alone must never start an action.
 pad.leftContact=!!((next?.contact||0)&(1<<6));
 // A fenced stick click cannot modify Use, but it must not silently
 // turn the Drive chord into Detonate while still physically down.
 pad.runContact=!!(mask&(1<<10)||!next?.standard&&raw.padL3?.held);
 pad.overlap=!!(live&triggers)&&(next.contact&triggers)===triggers;
 const moveDead=pad.moveDead*.01,lookDead=pad.lookDead*.01;
 if(!next||centered(next.lx,next.ly,pad.moveDead))lockMove=false;
 if(!next||centered(next.rx,next.ry,pad.lookDead))lockLook=false;
 const l=pad.active&&!lockMove?scale(next.lx,next.ly,moveDead,.26):0;
 pad.x=l?next.lx*l:0;pad.y=l?next.ly*l:0;
 const r=pad.active&&!lockLook?scale(next.rx,next.ry,lookDead,.79):0;
 // Reverse is not a zoom. Keep the full glance speed when backing up.
 const fine=pad.LT.held&&!s.driving&&!s.marinaRide&&(!s.odRide||s.odRide.type==='jet');
 const gain=pad.speed*.1*(fine?pad.fine*.01:1);
 const speed=gain*(me?.lookSensitivity||1);
 pad.yaw=r?-next.rx*r*turnRate*speed*elapsed:0;
 pad.pitch=r?next.ry*r*tiltRate*speed*elapsed*(pad.invert?1:-1):0;
 pad.standard=!!next?.standard;
 // Track movement once on the player, across Pause, Replay and seat
 // changes. Filter the shared axis before applying explicit keys.
 pad.returning=returningStick(raw);
 // Replace the engine's pad delta, never add a second turn to it. Use
 // the pose saved AFTER rides, portals and scripted cameras have run.
 if(saved&&(xr.active||!moving)&&Number.isFinite(yaw+pitch)){
  if(pad.standard&&(pad.active||next.rx||next.ry)){
   look.turn=yaw;look.tilt=pitch;
  }else if(pad.active&&!pad.standard){
   // Named-only input keeps Spawn's own aim, dead zone and player
   // sensitivity. Scale only a small native delta, never a camera cut.
   const x=look.turn-yaw,y=look.tilt-pitch;
   if(Math.abs(x)+Math.abs(y)<.6){
    pad.yaw=x*gain;pad.pitch=y*gain*(pad.invert===!!me?.invertY?1:-1);
    look.turn=yaw;look.tilt=pitch;
   }
  }
 }
 if(xr.active){
  pad.yaw=snapTurn(pad.active&&!lockLook?next.rx:0);
  pad.pitch=0;
  if(xr.head&&xr.focus)look.tilt=0;
 }
 // A complete tap scrolls once without starting a hold or Ready vote.
 let x=+(pad.Right.held||pad.Right.pressed)-+(pad.Left.held||pad.Left.pressed);
 let y=+(pad.Down.held||pad.Down.pressed)-+(pad.Up.held||pad.Up.pressed);
 if(!x&&!y&&Math.max(Math.abs(pad.x),Math.abs(pad.y))>(nav?.3:.46)){
  // Near a diagonal, keep the previous axis until the other one wins
  // clearly. A tiny wobble must never bypass the repeat timer.
  const bias=nav===0?0:Math.abs(nav)===1?-.13:.13;
  if(Math.abs(pad.x)>Math.abs(pad.y)+bias)x=Math.sign(pad.x);else y=Math.sign(pad.y);
 }
 if(y)x=0;
 const direction=x+2*y;
 wait-=elapsed;
 const step=direction&&(nav!==direction||wait<=0);
 // Account for this sample and carry overshoot into the next repeat.
 if(step)wait=nav===direction?wait+.115:.37-elapsed;
 // Select the row that was on screen, even when a direction repeats
 // in this same sample. Keep gameplay axes and bumpers independent.
 nav=direction;
 const move=step&&!pad.A.pressed;
 pad.dx=move?x:0;pad.dy=move?y:0;
 pad.tab=pad.A.pressed?0:+pad.RB.pressed-+pad.LB.pressed;
}
// For fixed-camera sights, convert the already filtered look delta to
// screen travel. Use one stick at a time, keeping left-stick fallback
// for named pads where Spawn may not turn an unlocked camera.
const cursor={x:0,y:0};
export function cursorStep(a,dt){
 if(pad.active&&pad.standard&&(pad.yaw||pad.pitch)){
  cursor.x=-pad.yaw/turnRate;cursor.y=-pad.pitch/tiltRate;
 }else{
  const step=pad.active&&pad.LT.held?dt*pad.fine*.01:dt;
  cursor.x=a.move.right*step;cursor.y=-a.move.forward*step;
 }
 return cursor;
}
export function aimPad(look){
 if(!pad.active)return;
 look.turn=look.turn+pad.yaw;
 look.tilt=Math.max(-1.548,Math.min(1.548,look.tilt+pad.pitch));
}
export function blockTriggers(keepAim=false){
 const mask=keepAim?1<<7:triggers;
 blocked|=(current?.contact||0)&mask;
 previous&=~mask;
}
// A target can change before a gradual pull reaches the press threshold.
// Retire just that travel. An unrelated rocket hold remains continuous.
function partial(key){
 const bits=key==='LT'?1<<6:key==='RT'?1<<7:triggers;
 return current?.standard?current.contact&~current.mask&~blocked&bits:0;
}
export function pulling(key){return !!partial(key);}
export function blockPartialTriggers(key){
 blocked|=partial(key);
}
export function releaseHint(){
 if(!pad.active)return '';
 const held=blocked&triggers;
 if(!held){
  const move=lockMove||current?.moveFault,look=lockLook||current?.lookFault;
  if(!move&&!look)return '';
  return 'Center '+(move&&look?glyph('L')+' + '+glyph('R'):glyph(move?'L':'R'))+' first';
 }
 const keys=held===triggers?glyph('LT')+' + '+glyph('RT'):glyph(held&(1<<6)?'LT':'RT');
 return 'Release '+keys+' first';
}
