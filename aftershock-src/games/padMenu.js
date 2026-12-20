import {xr} from './headset.js';
import {pad,glyph as g,styles,fence,restorePad,travel} from './pad.js';
import {dress,write} from './kept.js';
import {currentLauncher,hasOptions} from './arsenal.js';
import {rail} from './rounds.js';
import {bindingPressed} from './bindings.js';
import {customPage,guidePress,pickedGuide,showGuide,hideGuide,gearColumns,gearCount,gearChoice,gearIndex,toolKeys,toolNames,onFoot,simpleHud,hot as highlight} from './loadout.js';
import {sampleHud} from './quickHud.js';
import {leaveMatch} from './entry.js';
import {localBack} from './tideTable.js';
import {craneStage} from './derrickView.js';
import {raceStage} from './chase.js';
import {cancelHoist} from './longline.js';
import {flashStage,passStage,roofStage,streetCar,pilotSeat} from './triggers.js';
import {retireClick,awayFromJob} from './bindings.js';
import {say} from '../state.js';

const off='display:none;pointer-events:none;';
export const focusRing='outline:3px solid #fff7db;outline-offset:-4px;box-shadow:inset 0 0 0 6px #0a121d;';
const label='font:750 clamp(14px,2.2vh,18px) sans-serif;color:#fff8e9;';
const box=(text,press=false)=>spawn(press?{style:off,text,press:{}}:{style:off,text});
export {toolNames};
const toolHints=['Fire','Hold to cut','Ignite','Pull debris','Plant','Build','Call strike','Swing','Fire','Lift and release','Pin','Cyan','Blast'];
const alternate=['Aim','Aim','Aim','Aim','Detonate','Erase','Aim','Aim','Aim','Drop','Cut','Coral','Grab'];
const parents=[];
let sheet=null,focus=0,last='',first=0;
function create(){
 const title=box('CONTROLLER'),tab=box(' ',true),hint=box(' '),rows=Array.from({length:18},()=>box(' ',true));
 const header=spawn({style:'display:flex;align-items:center;justify-content:space-between;',children:[title,tab]});
 const list=spawn({style:off,children:rows});
 const body=spawn({style:off,scroll:{},children:[header,list,hint]});
 const shade=spawn({style:off,press:{},children:[body]});
 return {title,tab,hint,list,rows,body,shade};
}
function show(s,page,at=null,changed=false){
 s.padPanel=page;s.padCommand=null;first=0;fence();
 if(customPage(page)){
  if(sheet){sheet.picture=null;dress(sheet.shade,off);}
  focus=page==='loadout'?(at??gearIndex(s.tool??0)):-1;
  showGuide(s,page,focus);
  return;
 }
 hideGuide();
 if(!page){parents.length=0;if(sheet)dress(sheet.shade,off);return;}
 if(!sheet)sheet=create();
 sheet.notice=changed?time.now+2:0;
 sheet.body.scroll.y=0;
 const picture=kitPicture(s,page),items=choices(s,page,picture);
 const index=at==null?0:items.findIndex(row=>row[0]===at);
 focus=index<0?items.length-1:index;
 draw(s,page,items,picture);
}
function enter(s,page){
 parents.push([s.padPanel,customPage(s.padPanel)?focus:sheet.items[focus][0]]);
 show(s,page,page==='tools'?s.tool:null);
}
function back(s){
 // A Resume click can reach Mouse0 one quiet frame after its box
 // closes. Use the same short echo guard as the controls editor.
 if(!pointer.touch&&(customPage(s.padPanel)||s.padPanel==='round'&&(sheet.hit>=0||sheet.shade.press.pressed))){
  s.editorDelay=.12;s.editorSamples=2;
 }
 const previous=parents.pop();
 if(previous)show(s,previous[0],previous[1]);
 else show(s,'');
}
function performing(s){
 return s.racing||s.breaker||s.wing||s.guiding||s.airshow||s.runaway||s.oilRun;
}
function riding(s){
 return s.odRide||s.onboard||s.driving||s.marinaRide;
}
// Shared reports can change in place while the kit is open. Keep the
// identities behind the visible actions, not references to live bodies.
export function kitPicture(s,page){
 if(page!=='kit'&&page!=='tools'&&!(page==='pause'&&(s.game===3||performing(s))))return null;
 const v=s.status,p={owner:s.owner,round:s.resetTick,room:s.landingRoom,map:s.game};
 if(s.game===3){p.restore=v?.result||0;return p;}
 if(s.game===5)p.fly=s.fly;
 if(s.tractor)p.load='grip/'+v?.hands?.find(q=>q.owner===s.owner)?.seed;
 if(page==='tools')return p;
 // Exit uses the same action as Detonate on foot. Local rides keep
 // one object per boarding. Shared seats can send new objects each step.
 if(performing(s))p.det=s.racing?'race':s.breaker?'crane':s.wing?'wing':s.guiding?'rocket':
  s.airshow?'flight':s.runaway?'run':'flash';
 else if(s.odRide)p.det=s.odRide;
 else if(s.onboard)p.det='pilot/'+v?.bird?.id;
 else if(s.driving)p.det='car/'+(streetCar(s)?.id??s.driveVehicle?.id);
 else if(s.game===4){
  p.hijack=s.marinaRide;p.block=v?.tide?.age>=0;
 }else if(s.game===102){
  const car=streetCar(s);
  p.bulldozer=car?.dozer?car.id:null;
 }else if(s.game===2){
  const h=v?.bird,r=v?.rail,j=v?.job,car=streetCar(s);
  p.pilot=pilotSeat(s);
  p.hijack=h?h.id+'/'+h.pilot+'/'+!!h.dead+'/'+p.pilot:'';
  p.bulldozer=car?.dozer?car.id:null;
  p.contract=j?j.id+'/'+j.serial+'/'+j.owner+'/'+jobLabel(s):'';
  p.train=r?.train?.[0]+'/'+r?.phase;
  p.demo=s.rail>=0?s.rail+'/'+p.train:'';
 }
 return p;
}
function dropsLoad(s,key){
 if(key==='hijack'){
  const h=s.status?.bird;
  return s.game===4?!s.marinaRide:h&&!h.dead&&(!h.pilot||h.pilot===s.owner);
 }
 return typeof key==='number'&&key!==12||key==='launcher'||key==='train'||key==='bulldozer'||
  key==='contract'&&!s.status?.job||key==='site'||key==='metro'||key==='tower'||key==='lens'||key==='detailView';
}
function changedChoice(s,key,prior,now){
 return !now||now.owner!==prior.owner||now[key]!==prior[key]||
  prior.map===4&&(key==='block'||key==='site')&&now.hijack!==prior.hijack||
  dropsLoad(s,key)&&now.load!==prior.load;
}
function leftRound(s,picture){
 return picture.round!==s.resetTick||picture.room!==s.landingRoom||picture.map!==s.game;
}
// A ride button can become Exit, and Fly can become Land, while the
// directory is on screen. Check the same picture again on delivery.
export function deckChanged(s,p,now=kitPicture(s,'kit')){
 return leftRound(s,p)||p.owner!==now.owner||p.det!==now.det||p.fly!==now.fly||p.load!==now.load;
}
function lostKit(s,p){
 return leftRound(s,p)||s.respawn||s.lobby||!s.ready||s.loading||s.entering||s.syncing||s.pendingReset||
  s.playing||s.help||s.bindingOpen||s.armory||s.odMenu||s.scout;
}
// The phone kit has its own press boxes. Keep Return ashore with
// the boat the player saw, even if the same row now says Speedboat.
export function staleCoastPick(s){
 const p=s.touch?.coastPicture;
 if(!p)return false;
 if(p.stale||lostKit(s,p)||changedChoice(s,s.touch.kitChoice,p,kitPicture(s,'kit')))p.stale=true;
 return p.stale;
}
// Stage can cover a menu after walk, even for just one picture. Retire
// its choice here so a quick recovery cannot send it into the next life.
export function checkKit(s){
 const deck=s.padDeckPending;
 if(deck&&deck!==true&&(lostKit(s,deck)||deckChanged(s,deck)))deck.stale=true;
 if(s.touch?.coastPicture)staleCoastPick(s);
 const q=s.padCommand,picture=q?.picture||s.padPanel&&sheet?.picture;
 if(!picture)return;
 if(lostKit(s,picture))show(s,'');
 else if(q?.picture&&changedChoice(s,q.key,picture,kitPicture(s,q.page)))q.changed=true;
}
function jobLabel(s){
 const j=s.status?.job;
 if(!j)return 'Meridian job';
 if(j.phase==='won'||j.phase==='lost')return 'Job result';
 return s.jobFocus&&!awayFromJob(s,s.streetLens?.at)?'Hide tracker':'Track safe';
}
function choices(s,page,picture){
 if(page==='round'){
  const rows=[['back','Resume'],['menu','Main menu']];
  if(onFoot(s)){
   rows.push(['loadout','Weapons & tools']);
   if(s.game===5)rows.push(['decks','Decks & rides']);
   rows.push(['kit','Field kit'],['how','How to play'],['shop','Armory']);
   if(pointer.touch)rows.push(['moreTouch',s.moreTouch?'Hide extra controls':'Show flight & grapple']);
  }else if(performing(s)||riding(s)){
   rows.push(['kit',performing(s)?'Stunt controls':'Vehicle controls']);
   if(s.game===102&&s.driving&&!performing(s)&&!pad.active&&!xr.active)rows.push(['shop','Armory']);
  }
  if(!s.racePending&&!s.padBoard)rows.push(['restore','Respawn']);
  return rows;
 }
 if(page==='tools'){
  const rows=toolNames.map((name,i)=>[i,i?name:'Rocket Launcher']);
  rows.push(['back','Back']);
  return rows;
 }
 if(page==='settings')return [
  ['style','Prompts   ‹  '+(pad.style?styles[pad.style]:'Auto · '+(pad.brand?styles[pad.brand]:'Neutral'))+'  ›'],
  ['speed','Look sensitivity    ‹  '+pad.speed*10+'%  ›'],
  ['invert','Invert vertical aim    ‹  '+(pad.invert?'On':'Off')+'  ›'],
  ['guide','Button guide'],['sticks','Sticks & movement'],['default','Restore controller defaults'],['back','Done']
 ];
 if(page==='sticks')return [
  ['moveDead','Move dead zone    ‹  '+pad.moveDead+'%  ›'],
  ['lookDead','Look dead zone    ‹  '+pad.lookDead+'%  ›'],
  ['autoRun','Auto-sprint    ‹  '+(pad.autoRun?'On':'Off')+'  ›'],
  ['fine',g('LT')+' aim speed    ‹  '+pad.fine+'%  ›'],
  ['tapGrapple','Grapple    ‹  '+(pad.tapGrapple?'Tap':'Hold')+'  ›'],
  ['back','Done']
 ];
 if(page==='guide')return [['back','Back']];
 if(page==='kit'){
  const rows=[];
  if(performing(s))return [['det','Exit stunt'],['back','Back']];
  if(riding(s)){
   if(s.game===5)rows.push(['decks','Decks & rides']);
   if(s.marinaRide)rows.push(['hijack','Return ashore'],['block',picture.block?'Dam already open':'Breach dam']);
   else rows.push(['det','Exit vehicle']);
   rows.push(['back','Back']);
   return rows;
  }
  if(hasOptions())rows.push(['launcher',s.tool===0?'Switch launcher':'Equip launcher']);
  if(s.game===5)rows.push(['decks','Decks & rides']);
  else if(s.game===4)rows.push(['hijack','Speedboat'],['block',picture.block?'Dam already open':'Breach dam']);
  else if(s.game===102){
   rows.push(['bulldozer',s.tractor?'Drop load & drive bulldozer':picture.bulldozer!=null?'Return to bulldozer':'Bulldozer'],
    ['guided','Longshot'],['ramp','Stunt ramp'],['tower','Sky Pool'],['cityGuide','City guide'],['metro','New districts'],['detailView','Solana Lobby'],['lens','Atlantic view']);
  }
  else if(s.game===2){
   rows.push(['stunts','Stunts'],['bulldozer',s.tractor?'Drop load & drive bulldozer':picture.bulldozer!=null?'Return to bulldozer':'Bulldozer'],
    ['hijack',picture.pilot?'Return to cockpit':'Helicopter'],['contract',jobLabel(s)],
    ['train','Money train'],['tower','Relay Tower'],['other','Fossil dig']);
  }
  rows.push(['site','Next view'],['demo',s.game===5?'Sink ship':s.rail>=0?'Blast pier':'Column charges']);
  if(s.game===2)rows.push(['lens','Long lens'],['detailView','Street detail']);
  rows.push(['cloud','Weather'],['slow',s.slow?'Real time':'Slow motion'],['inspect','Inspect loads'],['stats','Statistics'],['quiet',s.hidden?'Show HUD':'Hide HUD'],['back','Back']);
  return rows;
 }
 const rows=[['back','Resume'],['settings','Controller settings']];
 if(s.game===3)rows.push(['restore','Restart dig'],['replay','Replay'],['other','Return to city']);
 else{
  if(performing(s))rows.push(['det','Exit stunt']);
  else if(!s.racePending&&!s.padBoard)rows.push(['kit','Field kit']);
  rows.push(['restore','Respawn'],['replay','Replay']);
  if(s.landingRoom)rows.push(['invite','Invite friends'],['menu','Return to menu']);
 }
 return rows;
}
// Use the same wavefront as the hull. The harbour past z=112 stays
// outside the flood, even as the front reaches the end of the channel.
export function boatCue(s,guide=false){
 const b=s.marinaRide,age=s.status?.tide?.age??-1;
 if(age<0)return guide?g('Down')+' Kit → Breach dam':g('R')+' Look';
 if(b.flying)return 'Airborne';
 const front=-localBack(b.x,Math.min(b.z,112),age);
 if(front<=0)return 'Surge passed';
 if(guide)return 'Boost into the surge';
 if(b.z>=112)return 'Head up the channel';
 return 'Surge   '+Math.ceil(front)+' m';
}
function activityGuide(s){
 const steer=g('L')+' Steer     '+g('R')+' Look',boost=g('L3')+' Boost';
 const gas=g('RT')+' Accelerate     '+g('LT')+' Reverse';
 const altitude=g('A')+' Rise     '+g('B')+' Descend';
 const camera=g('Y')+' Camera',exit=g('X')+' Exit';
 const stunt=camera+'     '+exit;
 const ride=s.odRide?.type;
 if(s.racing){
  const stage=raceStage(s.status?.road?.run),lines=['Redline'];
  if(stage==='watch')return ['Redline · Spectating',stunt];
  if(stage==='waiting')return ['Redline','Waiting for car…',exit];
  if(stage==='ready')lines.push(g('RT')+' Start');
  if(stage==='ready'||stage==='rolling'){
   lines.push(g('L')+' ↑ Accelerate     ↔ Steer     '+g('LT')+' Brake',g('RT')+' Launch on green');
  }else if(stage==='tower')lines.push(g('RT')+' Detonate');
  else if(stage==='end')lines.push('New car next round',g('Start')+' → Replay');
  else if(stage==='firing')lines.push('Firing charges…');
  else{
   if(stage==='launching')lines.push('Launching…');
   lines.push(g('L')+' Steer',stage==='queued'?'Detonation queued':g('RT')+' Queue near the tower');
  }
  return [...lines,stunt];
 }
 if(s.breaker){
  const q=s.status?.derrick,stage=craneStage(q),lines=['Deadweight'];
  if(stage==='watch')return ['Deadweight · Watching',stunt];
  if(stage==='waiting'||stage==='connecting')return ['Deadweight','Waiting for crane…',exit];
  if(stage==='end')return ['Deadweight','Back next round',g('Start')+' → Replay',stunt];
  if(stage==='ready')lines.push(g('RT')+' Start the swing');
  if(stage==='starting')lines.push('Starting swing…');
  lines.push(g('L')+' ↑↓ Hoist     ↔ Steer');
  if(stage==='firing')lines.push('Firing charge…');
  else if(stage==='swing')lines.push(g('RT')+(q.hit<0?' Detonate on green':q.hit<=32?' Detonate now':' Detonate'));
  return [...lines,stunt];
 }
 if(s.guiding){
  if(s.guiding.trigger||s.guiding.d?.end)return ['Longshot',exit];
  if(s.guiding.d?.depth)return ['Longshot',g('RT')+' Detonate     '+exit];
  return ['Longshot',g(pad.standard?'R':'L')+' Steer     '+boost,g('LT')+' Brake     '+g('RT')+' Detonate',
   stunt,...(s.guiding.pending?['Wait for the link before steering']:[])];
 }
 if(s.wing){
  if(s.wing.done)return ['Fall Line','Back next round',exit,g('Start')+' → Replay'];
  const dive=g('RT')+(s.wing.stage==='ready'?' Tap to jump or hold to dive':' Hold to dive');
  return ['Fall Line',dive,s.wing.gap?'Pass between the flares below 12 m':'Release on green to go under the train',
   g('L')+' ↔ Bank     '+g('A')+' / '+g('LT')+' Pull up',stunt];
 }
 if(s.airshow){
  const stage=passStage(s.airshow,s.status?.sorties?.find(q=>q.owner===s.owner));
  if(stage==='ready')return ['Low Pass',(pad.standard?g('R')+' / ':'')+g('L')+' Aim     '+g('RB')+' View',
   'Hold '+g('LT')+' for fine aim before marking','Hold '+g('RT')+' to mark a line',
   g('LT')+' Cancel or release '+g('RT')+' to launch',stunt];
  const cue=stage==='done'?g('RT')+' New line':stage==='queue'?g('RT')+' Queue detonation':
   stage==='fire'?g('RT')+' Fire charges':stage==='queued'?'Detonation queued':
   stage==='fired'?'Charges fired':stage==='dud'?'No live supports reached':
   stage==='approach'?'On approach':'Waiting for flight…';
  return ['Low Pass',cue,stunt];
 }
 if(s.oilRun){
  const p=s.oilRun,stage=flashStage(p,s.status?.rail),lines=['Flash Point'];
  if(stage==='waiting'||p.active&&stage===p.stage)lines.push('Waiting for train…');
  else if(stage==='ready')lines.push(g('RT')+' Pierce the tank','Release, then tap again on green');
  else if(stage==='spill')lines.push(g('RT')+' Ignite in the green zone');
  else if(stage==='done'||stage==='over')lines.push('Another train next round',g('Start')+' → Replay');
  else lines.push(stage==='lit'?'Trail lit':'Rupture');
  return [...lines,stunt];
 }
 if(s.runaway){
  const stage=roofStage(s.runaway,s.status?.rail),lines=['Runaway'];
  if(stage==='ready')lines.push(g('RT')+' Start running');
  if(stage==='ready'||stage==='jump')lines.push(g('L')+' Steer     '+g('A')+' Jump on green');
  if(stage==='ready'||stage==='jump'||stage==='brake')lines.push(g('RT')+' Pull the brake at the cab');
  else if(stage==='fall')lines.push(g('RT')+' Catch the train');
  else if(stage==='waiting'||stage==='starting')lines.push('Waiting for train…');
  else if(stage==='pulling'||stage==='braking')lines.push(stage==='pulling'?'Pulling brake…':'Brakes on');
  else lines.push('Another train next round',g('Start')+' → Replay');
  return [...lines,stage==='waiting'?exit:stunt];
 }
 if(s.onboard)return ['Rescue 41',g('L')+' Fly     '+g('R')+' Aim',altitude+'     '+boost,
  g('RB')+' Find a car     '+g('LT')+' Lift / drop',g('RT')+' Rockets     '+g('X')+' Eject'];
 if(ride==='heli')return ['Helicopter',steer,altitude,boost+'     '+exit];
 if(ride==='jet')return ['Jet ski',g('L')+' Drive     '+g('R')+' Aim',
  g('RT')+' Fire rockets     '+g('LT')+' Cut','Release one trigger before using the other',boost+'     '+exit];
 if(ride==='slide')return ['The Drop',g('L')+' Lean     '+g('R')+' Look',
  g('RT')+' Tuck     '+g('LT')+' Brake',exit];
 if(s.marinaRide)return ['Speedboat',steer,gas,boost+'     '+g('X')+' Return ashore',boatCue(s,true)];
 if(s.driveVehicle?.dozer)return ['Bulldozer',g('L')+' Drive     '+g('R')+' Look',
  g('RT')+' Ram     '+g('A')+' Brake',boost+'     '+exit];
 return ['Car',steer,gas,boost+'     '+g('A')+' Brake',exit];
}
function guide(s){
 const game=s.lobby?.menu?s.selectedGame:s.game;
 if(!s.lobby&&s.racePending)return 'Redline · Waiting for car…';
 if(!s.lobby&&s.padBoard)return 'Waiting for '+s.padBoard.name+'…\n'+g('R')+' Look     '+g('B')+' Cancel boarding';
 if(game===3)return [
  'Expose 95% of the shell · Keep 90% intact',
  (pad.standard?g('R')+' / ':'')+g('L')+' Aim     '+g('RT')+' Dig     '+g('LT')+' Fine aim',
  g('RB')+' Next brush     '+g('Left')+' Previous',
  g('Up')+' Zoom in     '+g('Down')+' Zoom out',
  g('X')+' Hold to restart     '+g('Y')+' City'
 ].join('\n');
 if(!s.lobby&&(performing(s)||riding(s)))return activityGuide(s).join('\n');
 if(!s.lobby&&game===2&&s.blockView)return [
  'The Big One',g('L')+' Fly     '+g('R')+' Look',
  g('B')+' / '+g('X')+' Exit view',
  g('LT')+' / '+g('RT')+' Exit without firing',
  g('Start')+' → Replay'
 ].join('\n');
 if(!s.lobby&&game===2&&s.rail>=0&&parents.at(-1)?.[0]==='pause')return [
  'Money Train',g('R3')+' Equip Sling',
  g('X')+' Blast the pier on green',
  'Hold '+g('RT')+' to pull the gold car down',
  g('LT')+' Drop the load     '+g('X')+' Pull gold',
  g('Down')+' Kit → Money train to change view'
 ].join('\n');
 const job=s.status?.job;
 if(!s.lobby&&game===2&&job&&s.jobFocus!==false&&job.phase!=='won'&&job.phase!=='lost'&&
    s.north<0&&s.station<0&&parents.at(-1)?.[0]==='pause')return [
  'Meridian Job',g('Up')+' Equip Winch',
  g('RT')+' Pin the safe, then the truck bed',
  g('X')+' Reel in or stop     '+g('L3')+' + '+g('X')+' Feed cable',
  g('LT')+' Cancel pin or cut newest cable',
  g('L3')+' + '+g('LT')+' Cut all your cables'
 ].join('\n');
 if(!s.lobby&&parents.at(-1)?.[0]==='pause'&&(game===2||game===4||game===5||game===102)){
  if(s.tool===4)return [
   'Charge',g('RT')+' Plant on a surface or vehicle',
   g('LT')+' Detonate your planted charges',
   'With none planted, '+g('LT')+' fires a thrown pack'
  ].join('\n');
  if(s.tool===5)return [
   'Build',g('RT')+' Build     '+g('LT')+' Erase',
   'Hold one trigger to keep going',
   g('X')+' Change material, then pull again'
  ].join('\n');
  if(s.tool===10)return [
   'Winch',g('RT')+' Pin one surface, then another',
   g('X')+' Reel or stop     '+g('L3')+' + '+g('X')+' Feed or stop',
   g('LT')+' Cancel pin or cut newest cable',
   g('L3')+' + '+g('LT')+' Cut all your cables'
  ].join('\n');
  if(s.tool===11)return [
   'Portals','Aim at a fixed wall, floor or ceiling',
   g('RT')+' Cyan     '+g('LT')+' Coral',
   'Walk or shoot through a linked pair',
   g('X')+' Clear your portals'
  ].join('\n');
  if(s.tool===12)return [
   'Gravity',g('LT')+' Grab an object     '+g('RT')+' Blast',
   g('X')+' Change reach · 4, 7 or 11 m',
   'With a load, '+g('RT')+' Throw or '+g('LT')+' Drop'
  ].join('\n');
  if(s.tool===9)return [
   'Sling','Hold '+g('RT')+' to lift, release to throw',
   g('LT')+' Drop safely     '+g('X')+' Arm / disarm',
   'Hold '+g('LB')+' through a throw to hitch a ride',
   g('X')+' Detonates thrown packs before planted charges',
   ...(game===2||game===102?['Hold '+g('R3')+' for a car, release to throw',
    'Hold '+g('L3')+' + '+g('R3')+' for Motorcade']:[])
  ].join('\n');
 }
 return [
  g('L')+' Move     '+g('R')+' Look     '+g('L3')+(pad.autoRun?' Walk':' Sprint'),
  g('A')+' Jump / rise     '+g('B')+' Crouch / dive',
  g('X')+' Use / exit     '+g('Y')+' Flight / camera',
  g('LT')+' Aim / alternate     '+g('RT')+' Fire',
  g('LB')+(pad.tapGrapple?' Tap to grapple':' Grapple')+'     '+g('RB')+' Next tool     '+g('Left')+' Previous',
  g('Up')+' Winch     '+g('R3')+' Equip Sling',
  g('Right')+(game===5?' Decks':game===4?' Boat':game===102?' Next view':' Stunts')+'     '+g('Down')+' Field kit',
  g('Down')+' then '+g('RB')+' Choose a tool',
  g('A')+' Twice to rocket jump     '+g('Start')+' Pause'
 ].join('\n');
}
function stickHint(focus){
 if(focus===2&&!pad.LT.held)return pad.autoRun?'Hold '+g('L3')+' to walk or swim slowly.':'Run or swim faster by default.';
 if(focus===3&&!pad.LT.held)return 'Percentage of look speed while aiming.';
 if(focus===4&&!pad.LT.held)return pad.tapGrapple?'Tap '+g('LB')+' again to launch. Hold to hitch a load.':
  'Hold '+g('LB')+' to swing. Release to launch.';
 if(!pad.standard)return 'Spawn handles the look dead zone on this input.';
 const move=travel(false),look=travel(true);
 if(move==null||look==null)return 'Center '+g(move==null?'L':'R')+' to resume the stick test';
 return g('L')+' '+move+'%     '+g('R')+' '+look+'%     '+(pad.LT.held?'Testing':'Hold '+g('LT')+' to test');
}
function draw(s,page,items,picture){
 const [x,y,w,h]=canvas.safeArea,width=Math.min(w,canvas.width-x-rail());
 const compact=h<480,tools=page==='tools';
 // Sideways phones have room for a pair of large targets on each
 // line. Leave the complete footer visible even on the nine-row ship.
 const paired=page==='round'&&compact&&width>=450&&pointer.touch&&!pad.active&&items.length>5;
 const cols=tools||paired?2:1;
 const roomHeight=h-(paired?112:compact?90:115)-(page==='pause'||page==='settings'||page==='sticks'||tools?26:0);
 const size=Math.min(48,Math.max(34,Math.floor(roomHeight/(paired?Math.ceil(items.length/2):items.length/cols))));
 // Keep focused rows in a short window for the pad. A thumb or mouse
 // can instead scroll the complete list using the native box.
 const count=pad.active?cols*Math.max(1,Math.min(tools?7:8,Math.floor(roomHeight/size))):items.length;
 sheet.items=items;sheet.count=count;
 sheet.picture=picture;
 const rowStart=focus-focus%cols;
 if(page!=='guide'){
  if(pad.active&&sheet.body.scroll.y)sheet.body.scroll.y=0;
  else if(!pad.active&&first)sheet.body.scroll.y=first/cols*size;
 }
 first=Math.max(0,Math.min(first,rowStart,items.length-count),rowStart+cols-count);
 const pause=page==='pause',quick=page==='guide'&&parents.at(-1)?.[0]==='pause';
 const title=page==='round'?({2:'MERIDIAN',4:'RIPTIDE',5:'CAPSIZE',102:'MIAMI'}[s.game]||'MENU'):pause?'PAUSE':tools?'TOOLS':page==='kit'?'FIELD KIT':page==='guide'?'BUTTON GUIDE':page==='sticks'?'STICKS & MOVEMENT':'CONTROLLER';
 const adjust=pad.active?'↔ Adjust    '+g('A')+' Select    '+g('B')+' Back':'Left half −     Right half +';
 const footer=tools?(focus<toolNames.length?g('RT')+' '+toolHints[focus]+'     '+g('LT')+' '+alternate[focus]+'\n':'')+
  g('D')+' Move     '+g('A')+(focus<toolNames.length?' Equip':' Select')+'     '+g('B')+' Back':page==='guide'?guide(s):page==='settings'?
  ((pad.style||pad.brand)?g('A')+'  '+g('B')+'  '+g('X')+'  '+g('Y')+'     '+g('LB')+'  '+g('LT')+'  '+g('RB')+'  '+g('RT')+'\n':'')+
   adjust:page==='sticks'?stickHint(focus)+'\n'+(pad.standard&&pad.LT.held?'Release '+g('LT')+' to adjust    '+g('B')+' Back':adjust):
  g('D')+' Move     '+g('A')+' Select     '+g('B')+' Back';
 dress(sheet.shade,'position:absolute;inset:0;z-index:6500;pointer-events:auto;background:#070909b8;display:flex;align-items:center;justify-content:center;padding:'+y+'px '+(canvas.width-width-x)+'px '+(canvas.height-h-y)+'px '+x+'px;');
 dress(sheet.body,'display:flex;flex-direction:column;width:min(94%,480px);max-height:98%;overflow:auto;pointer-events:auto;background:linear-gradient(145deg,#252626,#101111);border:1px solid #ffffff42;border-top:3px solid #ff6136;border-radius:5px;box-shadow:0 12px 48px #000a;padding:'+(compact?8:15)+'px;');
 dress(sheet.title,label+'color:#fffbef;letter-spacing:1px;padding:4px 6px 10px;'+(page==='round'?'font-size:23px;font-weight:900;':''));
 const switchable=pause||quick||tools||page==='kit'&&!performing(s)&&!riding(s);
 dress(sheet.tab,switchable?label+'color:#ffca71;padding:4px 8px 10px;cursor:pointer;pointer-events:auto;':off);
 if(switchable)write(sheet.tab,(pad.active?g(tools||quick?'LB':'RB')+'  ':'')+
  (pause?'Guide':quick?'Pause':tools?'Field kit':'Tools'));
 dress(sheet.list,'display:flex;flex:none;flex-wrap:wrap;');
 const scroll=sheet.body.scroll;
 const scrollGuide=page==='guide'&&scroll.end>0;
 if(scrollGuide&&pad.dy)scroll.y=Math.min(scroll.end,Math.max(0,scroll.y+pad.dy*56));
 write(sheet.title,title+(scrollGuide?'   ↕ Scroll':items.length>count?'   '+(focus+1)+' / '+items.length:''));
 for(let i=0;i<sheet.rows.length;i++){
  const row=sheet.rows[i],j=first+i,hot=focus===j;
  if(i>=count||j>=items.length){dress(row,off);continue;}
  const half=tools||paired&&(j!==items.length-1||items.length%2===0);
  const cell=half?'width:calc(50% - 4px);margin:0 2px 3px;padding:0 10px;'+(tools&&s.tool===j&&(j!==0||!currentLauncher().code)?'color:#ffca71;':''):'width:100%;margin-bottom:3px;padding:0 14px;';
  const pickStyle=page==='round'?(hot?highlight:'background:#ffffff0b;border:1px solid #ffffff29;'):(hot?'background:#4b4238;'+focusRing:'background:#ffffff0d;');
  dress(row,label+cell+'flex:none;display:flex;align-items:center;height:'+(size-3)+'px;border-radius:4px;cursor:pointer;pointer-events:auto;'+pickStyle+'&:hover{background:#5e4032;border-color:#ff936b;}');
  write(row,(hot?'›  ':'')+items[j][1]);
 }
 dress(sheet.hint,'font:650 14px/'+(compact?1.32:1.65)+' sans-serif;white-space:pre-wrap;text-align:center;color:#cfe1ee;padding-top:6px;');
 const hint=pad.active||page==='guide'||page==='settings'||page==='sticks'?footer:
  pointer.touch?'Tap to select    ·    Tap outside to go back':'Click to select    ·    Click outside to go back';
 const instructions=xr.gestures?'Pinch to choose':page==='round'&&!pointer.touch&&!pad.active?'↑ ↓ Choose    Enter Select    Esc Resume':hint;
 const key=items[focus][0];
 const select=pad.active?g('A')+' ':'';
 const drop=sheet.picture?.load&&dropsLoad(s,key)&&key!=='bulldozer';
 sheet.warned=drop?key:null;
 const loss=drop?key==='hijack'?'Drop on boarding':'Drops your load':'';
 const warning=sheet.notice>time.now?'Choice changed · '+(loss?loss+' · ':'')+select+'Select again':
  loss?select+loss:'';
 write(sheet.hint,warning||(pause||page==='round'?'Round continues\n'+instructions:instructions));
}
// Spawn suppresses pointer.down on a box. Sample the visible row before
// input ownership changes, while it still refers to the displayed page.
// Other panels register their own local boxes when they mount. Check
// only the open panel, before walk can act on a competing pad press.
export const panelButtons={};
// A HUD press is sampled after walk. Keep the next walk step for the
// command it posts, even if the player is already squeezing a trigger.
export function queuePanel(target,key,value=true){
 target[key]=value;
 panelButtons.thumbQueued=true;
}
// At low frame rates walk can miss the first sample of a tap. These
// controls disappear as soon as they act, so a hold can't repeat.
// Only the opener can use a release alone, never the leave action.
function roundPress(input,opener=false){
 return input&&(input.pressed||input.held||opener&&input.released);
}
let returnLive=false,armoryPress=false,menuPress=false,hudPress=null;
export function panelPress(s,competing){
 returnLive=armoryPress=menuPress=panelButtons.quickPress=false;hudPress=null;
 panelButtons.digHit=-1;
 if(!s.padPanel){
  if(s.armory||s.promoOpen)return false;
  const group=s.lobby?s.lobby.menu?'home':'crew':s.scout?'scout':s.game===3?'dig':
   s.game===5?s.odMenu?'deck':'ship':'';
  try{
   if(s.bindingOpen)return (competing||pad.active)&&panelButtons.keys?.some(b=>b.press?.pressed);
   // Read LIVE against the displayed film. A queued Replay command
   // could arrive after the last frame and start the film again.
   if(s.playing){
    const live=panelButtons.live;
    returnLive=!!(live?.press?.pressed&&live.text);
    return returnLive;
   }
   // The HUD may already have queued FIRE for this walk. A tap on
   // the displayed Cancel must beat it, even with pointer.down false.
   if(s.cityConfirm&&panelButtons.districtCancel?.press.pressed){
    s.touch.use=true;retireClick(true);return true;
   }
   // Dig uses the entire desk as a drawing surface. Keep both the
   // toolbar press and its delayed Mouse0 out of the specimen.
   if(group==='dig'){
    const hit=panelButtons.dig?.findIndex(b=>b.press.pressed)??-1;
    if(hit<0&&!panelButtons.digPick)return false;
    if(!s.respawn)panelButtons.digHit=hit;
    retireClick(true);return true;
   }
   if(group==='scout'){
    s.scout.box=panelButtons.scout?.find(b=>b.press.pressed);
    if(s.scout.box)return true;
   }
   // The Stunts shortcut is drawn after walk. Consume its Mouse0
   // and any competing trigger before the street weapon sees them.
   if(!group&&panelButtons.quickVisible&&panelButtons.quick[0].press.pressed){
    panelButtons.quickPress=true;retireClick(true,true);return true;
   }
   // Keep late Mouse0 echoes with the displayed stunt button, even
   // when Exit removes the whole strip before the next sample.
   const strip=s.racing?panelButtons.race:s.breaker?panelButtons.crane:null;
   if(strip){
    const exit=strip.use.press.pressed||strip.fire.text==='DONE'&&strip.fire.press.pressed;
    const steer=strip.fly.press.pressed&&strip.fly.text||strip.jump.press.pressed&&strip.jump.text||
     s.breaker&&strip.lower.press.pressed&&strip.lower.text;
    if(exit||steer||strip.fire.press.pressed&&strip.fire.text||panelButtons.thumbQueued){
     if(exit)s.touch.use=true;
     if(exit||steer)s.touch.fire=false;
     retireClick(true);return true;
    }
   }
   // A queued reach can arrive at the cab on the Exit press. Cancel
   // before walk, and keep Camera and the action box off Mouse0.
   if(s.runaway&&(panelButtons.roof?.some(b=>b.press.pressed)||panelButtons.thumbQueued)){
    if(panelButtons.roof?.[0].press.pressed)s.touch.use=true;
    if(panelButtons.roof?.[1]?.press.pressed)s.touch.roofTap=false;
    s.runaway.box=true;retireClick(true);return true;
   }
   // Low Pass also accepts a world click anywhere on the screen.
   // Keep Mouse0 with the visible box, even if its binding arrives
   // on the next walk. Losing a drag to Camera must not launch it.
   if(s.airshow&&(panelButtons.raid?.some(b=>b.press.pressed)||panelButtons.thumbQueued)){
    if(panelButtons.raidExit?.press.pressed)s.touch.use=true;
    s.airshow.first=null;retireClick(true);return true;
   }
   // Exit beats a queued Ignite, Burst or Dive even when another input takes
   // over. Fall Line's DONE is also an exit, never a second collapse.
   if(s.oilRun&&panelButtons.flashExit?.press.pressed||
      (s.guiding||s.wing)&&panelButtons.flightExit?.press.pressed||
      s.wing?.done&&panelButtons.wingDone?.press.pressed){
    s.touch.use=true;return true;
   }
   // A grant or timeout can replace Cancel with Use during walk.
   // Read the visible button now, while its request is still live.
   if((s.padBoard||s.racePending)&&panelButtons.cancelSeat?.press.pressed){
    if(s.padBoard)s.padBoard.cancel=true;
    else s.touch.use=true;
    return true;
   }
   // Waiting until the next walk can let the automatic cast beat
   // the thumb's Stop on the very step the helicopter clears the roof.
   if(s.onboard&&s.airQueued&&panelButtons.stopHoist?.press.pressed){
    cancelHoist();return true;
   }
   // After timeout the visible thumb buttons belong to the street.
   // A grant in this walk must not turn that FIRE tap into a ram.
   if(s.padLateSeat&&(s.game===2||s.game===102)&&pointer.touch&&!pad.active&&!group&&panelButtons.thumbPress?.()){
    if(panelButtons.lateUse?.press.pressed)s.padLateSeat.use=true;
    s.padLateSeat.street=true;return true;
   }
   // Only the HUD opener participates in gameplay input arbitration.
   if(roundPress(panelButtons.roundMenu?.press,true)){menuPress=true;return true;}
   if(!s.lobby&&!s.lesson&&!s.zombies&&(hudPress=sampleHud())!=null)return true;
   if(panelButtons.armoryPill?.press?.pressed){armoryPress=true;return true;}
   if(competing||pad.active){
    if(panelButtons.controls?.press?.pressed)return true;
    if(s.help&&(s.wantBindings||panelButtons.help?.some(b=>b.press?.pressed)))return true;
   }
   // The HUD writes its thumb action after walk. Keep both the box
   // press and the following command step free of a competing pull.
   if(competing&&!pad.active&&!s.lobby){
    if(panelButtons.thumbQueued)return true;
    if(!group&&s.oilRun&&panelButtons.flash?.some(b=>b.press?.pressed))return true;
    if(!s.scout&&!s.odMenu&&s.game!==3&&pointer.touch&&panelButtons.thumbPress?.())return true;
   }
   return !!group&&group!=='scout'&&panelButtons[group]?.some(b=>b.press?.pressed);
  }
  catch(error){
   // Let the lobby replace its retired boxes without replaying input.
   if(error?.name==='RangeError'||String(error).includes('thing has ended'))return true;
   throw error;
  }
 }
 if(customPage(s.padPanel))return guidePress();
 if(!sheet?.items)return false;
 sheet.hit=sheet.rows.findIndex((row,i)=>i<sheet.count&&first+i<sheet.items.length&&
  (s.padPanel==='round'?roundPress(row.press):row.press.pressed));
 return sheet.hit>=0||sheet.tab.press.pressed||sheet.shade.press.pressed;
}
// Commit with the same one-shot path as the controller tool menu. The
// normal simulation still handles pickups, cooldowns and release guards.
function chooseTool(s,key){
 show(s,'');s.editorDelay=.12;s.editorSamples=2;
 if(onFoot(s)){
  s.padCommand=typeof key==='string'?{key:0,launcher:key}:{key};
  // A headset pointer clicks the plate, then the same hands regain
  // gameplay on the next tick. Tag only an explicit equipment choice.
  if(xr.active&&(xr.gestures||xr.controls))s.padCommand.headsetPick=true;
 }
}
function guidePanel(s,raw,look){
 look.locked=false;
 const gear=s.padPanel==='loadout';
 let hit=pickedGuide();
 if(pad.B.pressed||pad.Start.pressed||raw.pause?.pressed||raw.info?.pressed||hit==='back'||gear&&bindingPressed(raw,'next')){
  back(s);return;
 }
 if(gear){
  const direct=toolKeys.findIndex(k=>bindingPressed(raw,k));
  if(direct>=0){chooseTool(s,direct);return;}
  const dx=pad.dx||Number(!!raw.arrowR?.pressed)-Number(!!raw.arrowL?.pressed);
  const dy=pad.dy||Number(!!raw.arrowD?.pressed)-Number(!!raw.arrowU?.pressed);
  const count=gearCount();
  focus=(focus+dx+gearColumns()*dy+count)%count;
  if(hit==null&&(pad.A.pressed||raw.stunts?.pressed))hit=focus;
  if(typeof hit==='number'){chooseTool(s,gearChoice(hit));return;}
 }else if(pad.A.pressed||raw.stunts?.pressed){back(s);return;}
 if(hit==='how'||hit==='settings'){enter(s,hit);return;}
 if(hit==='edit'||hit==='shop'){
  show(s,'');
  if(hit==='shop')s.openShop=true;else s.wantBindings=true;
  return;
 }
 showGuide(s,s.padPanel,focus);
}
function panel(s,raw,look){
 if(customPage(s.padPanel)){guidePanel(s,raw,look);return;}
 const page=s.padPanel;
 if(!sheet)sheet=create();
 look.locked=false;
 const current=kitPicture(s,page),items=choices(s,page,current);
 if(pad.B.pressed||pad.Start.pressed||raw.info?.pressed||raw.pause?.pressed){back(s);return;}
 // An asynchronous inventory update can insert a launcher above the
 // highlighted action. Redraw by action and retire the old row's press.
 const old=sheet.items;
 if(!old||old.length!==items.length||items.some((item,i)=>item[0]!==old[i][0])){
  show(s,page,old?.[focus]?.[0],pad.A.pressed||sheet.hit>=0);return;
 }
 const tuning=page==='settings'||page==='sticks';
 // The test stick can still be at full travel on trigger release.
 // Wait for centre before it controls the highlighted setting again.
 if(page==='sticks'&&pad.LT.released&&!pad.B.pressed&&!pad.Start.pressed)fence();
 if(page==='sticks'&&pad.LT.held&&pad.standard){draw(s,page,items);return;}
 // Read physical arrows and Enter only while the menu owns
 // input. The player's custom movement and stunt bindings stay intact.
 const keyboard=page==='round'&&!pad.active;
 const move=pad.tab?0:keyboard?(raw.arrowD?.pressed?1:0)-(raw.arrowU?.pressed?1:0):pad.dy;
 if(move||pad.dx)sheet.notice=0;
 focus=(focus+(page==='tools'?move*2+pad.dx:move)+items.length)%items.length;
 const hit=sheet.hit??-1;
 const pick=hit>=0?first+hit:focus;
 const key=items[pick][0],change=tuning&&pad.dx;
 if(pad.tab||sheet.tab.press.pressed){
  if(page==='pause'){enter(s,'guide');return;}
  if(page==='guide'&&parents.at(-1)?.[0]==='pause'){back(s);return;}
  if(page==='tools'){back(s);return;}
  if(page==='kit'&&!performing(s)&&!riding(s)){enter(s,'tools');return;}
 }
 if(sheet.shade.press.pressed&&hit<0){back(s);return;}
 if(pad.A.pressed||hit>=0||change||keyboard&&raw.stunts?.pressed){
  focus=pick;
  const [x,,width]=canvas.safeArea;
  const d=change||(hit>=0&&pointer.x<x+Math.min(width,canvas.width-x-rail())/2?-1:1);
  if(key==='style'){pad.style=(pad.style+d+3)%3;pad.revision++;}
  else if(key==='speed')pad.speed=Math.max(3,Math.min(20,pad.speed+d));
  else if(key==='fine')pad.fine=Math.max(20,Math.min(100,pad.fine+4*d));
  else if(key==='moveDead'||key==='lookDead')pad[key]=Math.max(5,Math.min(35,pad[key]+2*d));
  else if(key==='autoRun'||key==='tapGrapple')pad[key]=change||hit>=0?d>0:!pad[key];
  else if(key==='invert')pad.invert=change||hit>=0?d>0:!pad.invert;
  else if(change){draw(s,page,items);return;}
  else if(key==='default')restorePad();
  else if(key==='back'){back(s);return;}
  else if(customPage(key)||key==='settings'||key==='kit'||key==='guide'||key==='sticks'){enter(s,key);return;}
  else if(key==='invite'){open('spawn:invite');fence();}
  else{
   const picture=page==='pause'&&key!=='det'&&s.game!==3?null:sheet.picture;
   if(picture&&changedChoice(s,key,picture,current)){show(s,page,key,true);return;}
   // A direct touch or click may choose a different row from the
   // highlighted one. Show its load warning before taking the action.
   if(picture?.load&&key!=='bulldozer'&&dropsLoad(s,key)&&sheet.warned!==key){
    sheet.notice=0;draw(s,page,items,current);return;
   }
   const command=picture?{key,page,picture,parents:parents.slice()}:{key};
   show(s,'');
   if(key==='menu'){
    if(s.slow){s.slow=false;time.scale=1;}
    leaveMatch(s);
   }
   else if(key==='decks')s.odMenu=true;
   else if(key==='shop')s.openShop=true;
   else if(key==='moreTouch')s.moreTouch=!s.moreTouch;
   else s.padCommand=command;
   return;
  }
 }
 draw(s,page,tuning?choices(s,page):items,current);
}
// Some overlays appear after walk has sampled the opening press.
// Retire it on the displayed transition so a new press on the very
// next sample works. Deck selections still need their command step.
export function overlayShown(s,page,open){
 const editing=open&&page==='keys'&&last==='help';
 if(s.padPanel||!editing&&last!==(open?'play':page))return;
 last=open?page:'play';
 // A confirmed ride may still need a separate tick after dropping a
 // Gravity pickup. Closing its own preview is part of that selection.
 if(open||page!=='stunts'||s.padCommand?.dropTick==null)s.padCommand=null;
 fence();
}
export function padMenu(s,raw,look,waiting,shopKey=false){
 const home=waiting&&s.lobby?.menu&&!s.routing&&!s.joinDeadline;
 const context=waiting?(home?'home':'wait'):!s.ready||s.loading||s.entering||s.syncing||s.pendingReset?'load':s.playing?'film':s.armory?'shop':s.bindingOpen?'keys':s.help?'help':s.odMenu?'deck':s.scout?'stunts':'play';
 if(context!==last){
  if(last)fence();
  if(s.padPanel)show(s,'');
  last=context;s.padCommand=null;
 }
 // Record the transition on the spawn step, while walk already guards
 // held inputs. Fencing it a step late eats the first fresh trigger.
 // Let play finish the respawn even if a panel was still open.
 if(!waiting&&s.respawn){
  if(s.padPanel)show(s,'');
  return false;
 }
 if(s.padPanel){
  if(sheet?.picture&&leftRound(s,sheet.picture))show(s,'');
  else panel(s,raw,look);
  return true;
 }
 if(context==='play'&&staleCoastPick(s)){
  const p=s.touch.coastPicture;
  if(p.owner===s.owner&&!leftRound(s,p))say(s.tractor&&s.touch.kitChoice==='site'?
   'Drop your load first':'Choice changed · Open the kit again');
  fence();return true;
 }
 // Confirmation closes the sheet one step before walk runs its choice.
 // Reopen the same path if the job, vehicle or load changed in that gap.
 const command=s.padCommand;
 if(command?.picture&&(command.changed||changedChoice(s,command.key,command.picture,kitPicture(s,command.page)))){
  parents.push(...command.parents);
  show(s,command.page,command.key,true);return true;
 }
 if(s.armory||s.openShop){
  if(raw.pause?.pressed||pad.B.pressed||pad.Start.pressed||pad.Back.pressed)s.closeShop=true;
  return true;
 }
 if(s.wantHow){
  s.wantHow=false;
  if(home&&!s.bindingOpen&&!s.promoOpen){look.locked=false;show(s,'how');return true;}
 }
 const cancel=pad.B.pressed||pad.Start.pressed;
 if(context==='home'&&!s.bindingOpen&&!s.wantBindings&&!s.promoOpen&&(pad.Start.pressed||s.wantPad)){
  s.wantPad=false;show(s,'settings');return true;
 }
 if(waiting||context==='load')return false;
 if(context==='film'){
  if(cancel||pad.Back.pressed||returnLive){s.replay=true;fence();}
  return false;
 }
 if(context==='keys')return false;
 if(context==='help'&&(cancel||raw.pause?.pressed)){s.help=false;fence();return true;}
 if(context==='deck'&&raw.pause?.pressed){s.odMenu=false;fence();return true;}
 if(context==='help'&&pad.active&&s.game!==3){
  s.help=false;last='play';show(s,'guide');return true;
 }
 if(context==='deck'||context==='stunts'||context==='help')return false;
 // Consume the visible Menu press before movement or a held shot.
 // The menu uses Pause's existing release and resume path.
 if(s.game!==3&&s.landingRoom&&s.opted&&(menuPress||raw.pause?.pressed||xr.active&&(pad.Start.pressed||xr.controls&&pad.B.pressed))){
  look.locked=false;show(s,'round');return true;
 }
 if(xr.active&&xr.loadout&&onFoot(s)){
  look.locked=false;show(s,'loadout');return true;
 }
 if(!command?.picture&&simpleHud(s)){
  if(hudPress==='loadout'||bindingPressed(raw,'next')){
   look.locked=false;show(s,'loadout');return true;
  }
  if(hudPress!=null){chooseTool(s,hudPress);return true;}
 }
 if(s.game===3&&(panelButtons.digHit>=0||panelButtons.digPick)){
  const q=panelButtons.digPick;
  if(!q||s.hidden||q.round!==s.resetTick||q.owner!==s.owner||q.result!==(s.status?.result||0))return true;
  s.padCommand={key:q.key};return false;
 }
 // The Armory reads its own opener after walk. Treat the displayed
 // button and keyboard shortcut like Back before the weapon can fire.
 if(panelButtons.quickPress||s.game!==3&&(shopKey||armoryPress)){fence();return true;}
 if(pad.Start.pressed||pad.Down.pressed&&s.game!==3&&!s.racePending&&!s.padBoard){
  show(s,pad.Start.pressed?'pause':'kit');return true;
 }
 if(pad.Back.pressed&&s.game!==3){s.openShop=true;fence();return true;}
 return false;
}
