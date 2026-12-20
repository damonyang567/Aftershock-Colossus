import {xr} from './headset.js';
import {pad,glyph as g,releaseHint} from './pad.js';
import {toolNames,boatCue} from './padMenu.js';
import {dress,write} from './kept.js';
import {mine,airborne,canDrive,trainUse} from './triggers.js';
import {rememberTargets,driveChord,slingLoad,retryLift,changingPack,winchWait,reelWait,canClearPortals,portalHint,detonating} from './bindings.js';
import {rememberGrip} from './fieldKit.js';
import {rememberHoist} from './longline.js';
import {currentLauncher,hasOptions} from './arsenal.js';
import {rail} from './rounds.js';
import {matter} from '../solid/matter.js';

const off='display:none;pointer-events:none;';
const row='display:flex;align-items:center;justify-content:center;';
const verbs=['Fire','Cut','Ignite','Pull','Plant','Build','Strike','Swing','Fire','Lift','Pin','Cyan','Blast'];
const box=(text,style)=>spawn({text,style});
const text='font:700 14px sans-serif;color:#fff9ed;white-space:nowrap;';
const title=box(' ',text+'color:#ffcb75;');
const chips=Array.from({length:5},()=>{
 const key=box(' ',off),verb=box(' ',text);
 return {key,verb,group:spawn({style:off,children:[key,verb]})};
});
const detail=box(' ',off);
const line=spawn({style:row+'gap:12px;flex-wrap:wrap;',children:[title,...chips.map(c=>c.group)]});
const plate=spawn({style:off,children:[line,detail]});
// Leave room above the button strip for the stunt's timing gauge.
// Break between commands, so a glyph never wraps away from its verb.
export function stuntStrip(box,commands){
 const [x,y,w,h]=canvas.safeArea,width=Math.min(w,canvas.width-x-rail());
 const bottom=canvas.height-y-h+(h<480?6:13),count=commands.length/2;
 const cols=count===6?(width<380?2:width<700?3:6):
  count>2&&width<(count===4?412:354)?2:count;
 let text='';
 for(let i=0;i<count;i++){
  if(i)text+=i%cols?'     ':'\n';
  text+=g(commands[i*2])+' '+commands[i*2+1];
 }
 write(box,text);
 dress(box,'position:absolute;pointer-events:none;left:'+(x+width/2)+'px;bottom:'+bottom+'px;'+
  'transform:translateX(-50%);width:max-content;max-width:'+(width-12)+'px;padding:5px 12px;'+
  'background:#081523ed;border-radius:5px;color:#fff9ed;text-align:center;white-space:pre-wrap;font:700 14px/18px sans-serif;');
 return bottom+10+18*Math.ceil(count/cols);
}
// Put a stunt's timing gauge just above its controls, centred in the
// same usable area, including when Spawn's side rail changes width.
export function gaugePosition(box,commands){
 const top=stuntStrip(box,commands),[x,,w]=canvas.safeArea;
 return 'bottom:'+(top+9)+'px;left:'+(x+Math.min(w,canvas.width-x-rail())/2)+'px;transform:translateX(-50%);';
}
function actions(s,wire,grip,target){
 if(s.racePending)return ['Redline','B','Exit','Start','Pause'];
 if(s.padBoard)return [s.padBoard.name,'R','Look','B','Cancel','Start','Pause'];
 if(s.onboard&&s.padFlightLost)return ['Rescue 41','X','Eject','Start','Pause'];
 if(s.driving&&s.padTrafficLost)return [s.driveVehicle?.dozer?'Dozer':'Car','X','Exit','Start','Pause'];
 const ride=s.odRide?.type;
 if(ride==='jet')return ['Jet ski','L','Steer','L3','Boost','LT','Cut','RT','Fire','X','Exit'];
 if(ride==='slide')return ['Slide','L','Lean','RT','Tuck','LT','Brake','X','Exit'];
 if(ride==='heli'||s.onboard)return ['Heli','L','Steer','A','Rise','B','Dive','L3','Boost','X','Exit'];
 if(s.driving&&s.driveVehicle?.dozer)return ['Dozer','L','Drive','RT','Ram','A','Brake','X','Exit'];
 if(ride==='car'||s.driving||s.marinaRide)return [s.marinaRide?'Boat':'Car','L','Steer','RT','Go','LT','Reverse',...(s.marinaRide?['L3','Boost']:['A','Brake']),'X','Exit'];
 const j=s.tool;
 if(grip&&!s.tractor)return ['Gravity','X','Reach','RB','Next'];
 if(j===12&&s.tractor&&!grip)return ['Gravity','LT','Drop','X','Reach','RB','Next'];
 const carrying=j===9&&s.carrying;
 const use=target==='pack'||target==='charges'?detonating?'':'Detonate':target;
 const a=[j===0?currentLauncher().name:toolNames[j],carrying&&s.fetching?'R3':'RT',
  j===12&&s.tractor?'Throw':carrying?'Release to throw':verbs[j]];
 const hint=s.game===5&&s.odHint;
 // The offshore hint also contains the keyboard shortcut for respawn.
 const nearby=hint&&hint.split('·')[1]?.trim().replace(/\s+X$/,'');
 if(j===10&&winchWait)a.length=1;
 if(nearby&&hint.startsWith('J')&&!carrying)a.push('R3',nearby);
 if(j===9){
  if(carrying){
   if(!use)a[2]=retryLift?'Release to retry':'Hold to lift';
   a.push('LT','Drop');
  }
  if(pad.runContact&&driveChord(s)){
   if(pad.L3.held&&canDrive(s))a.push('X','Drive');
  }else if(use&&!changingPack)a.push('X',use);
  if(use==='Drive')a.push('R3','Hold for car');
 }else if(j===10){
  const pin=s.status?.rig?.points?.some(q=>q.owner===s.owner);
  if(pin&&!winchWait)a[2]='Link';
  if(!winchWait&&(!pad.runContact||pad.L3.held)){
   if(pin||wire)a.push('LT',pad.L3.held&&wire?'Cut all':pin?'Cancel':'Cut');
   if(wire&&!reelWait)a.push('X',pad.L3.held?(wire.reel<0?'Stop':'Feed'):(wire.reel>0?'Stop':'Reel'));
  }
 }
 else if(j===11){
  a.push('LT','Coral');
  if(canClearPortals())a.push('X','Clear');
 }
 else if(j===12)a.push('LT',s.tractor?'Drop':'Grab','X','Reach');
 else if(j===5)a.push('LT','Erase','X','Material');
 else{
  if(j!==4||!detonating)a.push('LT',j===4?'Detonate':'Aim');
  if(nearby&&hint.startsWith('E'))a.push('X',nearby);
  else if(j!==4&&use)a.push('X',use);
 }
 if(s.game===102&&s.nearVehicle&&!s.carrying&&!detonating){
  const at=a.indexOf('X',1);
  if(at>=0)a[at+1]='Drive';
  else a.push('X','Drive');
 }
 a.push('RB','Next');
 if(a.length<11&&!s.fly){
  if(!s.carrying)a.push('LB',s.hookLine?.tap?'Launch':pad.tapGrapple?'Tap to grapple':'Grapple');
  else if(s.rail<0){
   const hand=slingLoad(s);
   if(hand?.seed!=null&&hand.kg>=30)a.push('LB','Hold to hitch');
  }
 }
 return a;
}
// Use has a different meaning with every tool. A held load takes
// priority over the train, even while the pier timing gauge is green.
export function trainHint(s){
 const train=s.status?.rail;
 if(!pad.active||s.rail<0)return '';
 if(train?.gold==null||train.gold&&!train.cases||!train.gold&&!train.phase)return 'Waiting for train…';
 if(train.gold&&!train.cases?.length)return train.collected===6?g('Down')+' Kit → Relay Tower':'';
 if(!train.gold&&train.phase===2)return g('Down')+' Kit → Money train';
 if(s.carrying)return g('LT')+' Drop load first';
 if(s.tool!==9)return g('R3')+' Equip Sling';
 if(airborne(s))return 'Wait for impact';
 return '';
}
function context(s,wire,grip,target){
 if(s.odRide?.type==='jet')return g('R')+' Aim';
 if(s.onboard){
  const load=s.status?.rig?.lift,rockets=g('RT')+' Rockets    ';
  if(s.hoistWait)return rockets+s.hoistWait;
  if(load)return rockets+(load.owner===s.owner?g('LT')+' Drop load':'Hoist in use');
  const action=s.airQueued?'Cancel lift':s.airTarget?s.airReady?'Lift car':'Queue lift':'Cast cable';
  return rockets+g('LT')+' '+action+'    '+g('RB')+' Find car';
 }
 if(s.marinaRide)return boatCue(s);
 if(s.driving||s.odRide)return s.odRide?.type==='car'||s.driving?g('R')+' Look    '+g('L3')+' Boost':s.odRide?.type==='heli'?g('R')+' Look':'';
 if(s.carrying&&changingPack&&slingLoad(s))return changingPack;
 if(detonating)return detonating;
 if(s.tool===10&&(winchWait||reelWait))return winchWait||reelWait;
 if(pad.runContact&&!pad.L3.held&&(driveChord(s)||s.tool===10))return 'Release '+g('L3')+' first';
 if(s.hitch)return s.hitch.live?'Release '+g('LB')+' to coast':'Hold '+g('LB')+' and release the load';
 if(s.hookLine)return g('L')+' Swing    '+(s.hookLine.tap?'Tap ':'Release ')+g('LB')+' to launch';
 if(s.game===5&&s.padStation)return g('Right')+' Decks → '+g('RB')+' '+s.padStation;
 // The mission card is hidden on a short landscape screen.
 if(s.game===2&&s.rail>=0&&(canvas.height<470||s.scan||s.showStats)){
  const hint=trainHint(s);
  if(hint)return hint;
 }
 if(s.tool===10){
  if(!wire)return 'Pin two surfaces to link them';
  const force=Number.isFinite(wire.force)?Math.round(wire.force/1000)+' kN':'';
  if(pad.L3.held)return force;
  return (force?force+'    ':'')+g('L3')+' + '+g('X')+(wire.reel<0?' Stop    ':' Feed    ')+g('L3')+' + '+g('LT')+' Cut all';
 }
 if(s.tool===5)return matter[s.mat]?.[0]||'';
 if(s.tool===12){
  const load=s.tractor?(Number.isFinite(grip?.kg)?Math.round(grip.kg)+' kg':'Pulling…'):grip?'Releasing…':'';
  return (load?load+'    ':'')+'Reach '+[4,7,11][s.reachStep||0]+' m';
 }
 if(s.tool===11)return portalHint();
 if(s.tool===9&&s.carrying){
  const hand=slingLoad(s);
  if(!hand)return !retryLift?'Lifting…':s.fetching?'Aim at traffic':'Aim at loose debris';
  const load=hand.cars?hand.cars+' held':Number.isFinite(hand.kg)?Math.round(hand.kg)+' kg':'';
  return hand.armed?load+(hand.cars?'    Lead car armed':'    Armed'):load;
 }
 if(driveChord(s)&&pad.L3.held)return 'Release '+g('L3')+' to detonate';
 if(target==='pack')return 'Thrown pack    ·    Fires on impact';
 if(target==='charges'){
  const drive=s.tool===9&&canDrive(s)?'    '+g('L3')+' + '+g('X')+' Drive':'';
  return mine(s)+' planted'+drive;
 }
 if(s.tool===4)return 'Plant a charge first';
 if(s.tool===9&&(s.game===2||s.game===102)){
  if(target==='Pull gold')return 'Hold '+g('X')+' to keep pulling';
  if(trainUse(s)===null)return 'Hold '+g('L3')+' + '+g('R3')+' for Motorcade';
  if(s.rail<0||!s.status?.rail)return 'Waiting for train…';
 }
 if(s.tool===0&&currentLauncher().code===244)return 'Hold '+g('RT')+' for Nova';
 if(s.fly)return g('A')+' Rise    '+g('B')+' Dive    '+g('Y')+' Land';
 if(s.game===5&&s.tool===0&&!s.hookLine&&s.wait<=0&&
   (s.stepOff||s.map===0&&!s.odHint&&s.lastShot<0||
    s.viewerX>10.5&&s.viewerX<13.5&&s.viewerY>43.6&&s.viewerY<46.5&&s.viewerZ>42&&s.viewerZ<50))
  return 'Double-tap '+g('A')+' to rocket jump';
 if(s.game===2&&s.rail>=0)return g('Down')+' Kit → Money train';
 if(s.game===102)return g('Right')+' Next view';
 if(s.game===5||s.game===4||s.game===2)return g('Right')+(s.game===5?' Decks':s.game===4?' Boat':' Stunts');
 return '';
}
export function padHud(s){
 const target=s.zombies?'':rememberTargets(s);
 // Keep live targets on mouse and thumb handoffs too. Recorded frames
 // never supply the identity of a load for the next gameplay press.
 const live=!s.lesson&&!s.story&&!s.zombies&&s.game!==3&&s.ready&&!s.lobby&&!s.loading&&!s.entering&&!s.playing&&!s.syncing;
 const grip=live&&s.tool===12&&rememberGrip();
 if(live&&s.onboard)rememberHoist();
 // Until a local step resumes, the old pad may belong to a headset
 // the player has already taken off. Keep just the recovery instruction.
 const hide=xr.parked&&!xr.sampled||xr.active&&(xr.controls||xr.gestures)||s.lesson||s.story||s.zombies||!pad.active||!s.ready||s.padPanel||s.armory||s.lobby||s.loading||s.entering||s.playing||s.scout||s.help||s.odMenu||s.bindingOpen||s.hidden||s.syncing||s.game===3||
  s.racing||s.breaker||s.runaway||s.airshow||s.wing||s.oilRun||s.guiding||s.cityConfirm||s.blockView;
 if(hide){dress(plate,off);return;}
 const [x,y,w,h]=canvas.safeArea,width=Math.min(w,canvas.width-x-rail());
 const narrow=width<520;
 // Match the winch command's newest local cable. The helicopter's
 // hoist shares this list but cannot be operated with the hand tool.
 let wire=null;
 if(s.tool===10&&s.status?.rig?.lines){
  for(const q of s.status.rig.lines)if(!q.hook&&q.owner===s.owner)wire=q;
 }
 const a=actions(s,wire,grip,target);
 write(title,a[0]);
 for(let i=0;i<chips.length;i++){
  const c=chips[i],key=a[i*2+1];
  if(!key){dress(c.group,off);continue;}
  dress(c.group,row+'gap:5px;');
  dress(c.key,row+'height:25px;min-width:25px;padding:0 5px;border-radius:'+
    ('ABXY'.includes(key)&&!!(pad.style||pad.brand)?'50%':'6px')+';background:#fef5df;color:#0c1927;font:900 '+((pad.style||pad.brand)===1&&'ABXY'.includes(key)?18:14)+'px sans-serif;');
  write(c.key,g(key));write(c.verb,a[i*2+2]);
 }
 const extra=releaseHint()||context(s,wire,grip,target);
 const dam=s.game===4&&!(s.status?.tide?.age>=0);
 const kit=s.rail>=0&&s.game===2?'':s.game===4&&s.tractor?g('Right')+' Drop & board    '+g('Down')+' Kit':
  g('Down')+(dam?' Kit → Breach dam':s.tool===0&&!s.odRide&&hasOptions()?' Kit → Launcher':' Kit');
 const offshore=s.game===5&&!s.odRide&&s.odHint?.includes('Pool deck');
 const help=s.racePending?'Waiting for car…':s.padBoard?'Waiting for control…':s.onboard&&s.padFlightLost?'Waiting for flight data…':s.driving&&s.padTrafficLost?'Waiting for traffic…':
  [extra,kit,g('Start')+(offshore?' → Respawn':' Pause')].filter(Boolean).join('     ');
 dress(detail,'font:650 14px/1.4 sans-serif;color:#d6e4f0;text-align:center;');
 write(detail,help);
 dress(plate,'position:absolute;pointer-events:none;z-index:100;bottom:'+(canvas.height-y-h+(narrow?8:19))+'px;left:'+(x+width/2)+'px;transform:translateX(-50%);max-width:'+(width-16)+'px;width:max-content;display:flex;flex-direction:column;gap:7px;align-items:center;background:#081523ed;border:1px solid #b6c9e34d;border-bottom:2px solid '+(s.game===5?'#70e6db':'#ffbe5b')+';border-radius:9px;padding:9px 13px;');
}
