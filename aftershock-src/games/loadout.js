import {hide,flex,center,press,plate,box,label,button,accent,paper,icon,word,weapon,clamp} from './art.js';
import {dress,write} from './kept.js';
import {pad,glyph} from './pad.js';
import {xr} from './headset.js';
import {keyLabel,keyRevision,toggleGrapple} from './bindings.js';
import {currentLauncher,launchers,hasLauncher,launcherPics,nukeSpent} from './arsenal.js';
import {rail,roundMap} from './rounds.js';
import {modeFor} from './entry.js';

export const toolNames=['Rocket','Cutter','Torch','Vortex','Charge','Build','Strike','Sledge','Cannon','Sling','Winch','Portals','Gravity'];
export const toolKeys=['one','two','three','four','five','six','seven','eight','nine','sling','winch','portals','gravity'];
const facts=['Blast a hole on impact.','Cut through walls and supports.','Ignite wood, trees and fuel.','Pull in debris, then fling it.','Plant explosives, then detonate.','Place or erase material.','Call a blast from above.','Break things up close.','Punch through thick walls.','Lift and throw objects.','Pull two surfaces together.','Link two points in the world.','Blast, grab or drop objects.'];
export const controlName=i=>keyLabel(toolKeys[i]);
export const launcherArt=(key,px)=>'pointer-events:none;flex:none;width:'+px+'px;height:'+(px*.44)+'px;background:url("'+launcherPics[key]+'") center/contain no-repeat;';
export const type=(n,weight=750,color=paper)=>'font:'+weight+' '+n+'px/1.23 sans-serif;color:'+color+';';
export const keycap=(size=11)=>center+type(size,800)+'min-width:'+(size+8)+'px;height:'+(size+8)+'px;padding:0 3px;border:1px solid #fff7;border-bottom-width:2px;border-radius:3px;white-space:nowrap;background:#0002;';
export const hot='background:linear-gradient(115deg,#e94421,#bc2e12);border-color:#ff9a7a;box-shadow:inset 0 1px 0 #ff9b6736,0 3px 0 #761804,0 4px 16px #0005;';
export const dim='background:linear-gradient(155deg,#262828fb,#111314fa);border:1px solid #ffffff4d;box-shadow:0 4px 13px #0004;border-radius:4px;';
export const onFoot=s=>roundMap(s.game)&&!(s.lesson||s.story||s.zombies||s.racing||s.breaker||s.wing||s.guiding||s.airshow||s.runaway||s.oilRun||s.odRide||s.onboard||s.driving||s.marinaRide||s.padBoard||s.racePending||s.cityConfirm||s.holdCity||s.blockView);
export function gameHud(s){
 return s.opted&&s.landingRoom&&roundMap(s.game)&&!s.lesson&&!s.story&&!s.zombies&&!pad.active&&!s.padPanel&&s.ready&&
  !s.hidden&&!s.lobby&&!s.entering&&!s.loading&&!s.syncing&&!s.pendingReset&&!s.respawn&&!s.playing&&
  !s.bindingOpen&&!s.help&&!s.scout&&!s.armory&&!s.openShop&&!s.odMenu;
}
export const simpleHud=s=>gameHud(s)&&onFoot(s)&&!(s.game===2&&(s.rail>=0||s.status?.job&&s.jobFocus!==false));
// A seat shares the street's clock and pause menu, never its
// weapon bindings. Keep the pad, stunt and headset controls separate.
export const cabHud=s=>s.game===102&&s.driving&&!xr.active&&gameHud(s)&&
 !(s.racing||s.breaker||s.wing||s.guiding||s.airshow||s.runaway||s.oilRun||
   s.odRide||s.onboard||s.marinaRide||s.padBoard||s.racePending||s.cityConfirm||s.holdCity||s.blockView);
const maps={2:'Meridian',4:'Riptide',5:'Capsize',102:'Miami'};
const link=(name,mark)=>{
 const glyph=box(),text=label(name);
 return {glyph,text,mark,node:button([glyph,text])};
};
function card(name,detail,variant=null){
  const key=label(' '),gun=box(),nameplate=label(name),hint=label(detail),copy=box(hide,[nameplate,hint]);
  return {key,gun,nameplate,hint,copy,variant,node:button([gun,copy,key])};
}
const variants=()=>launchers.slice(1).map(q=>card(q.name,q.description,q));
function create(){
 const close=button([box(icon('close',22))]),title=box(),note=label(' ');
 const cards=toolNames.map((name,id)=>card(id?name:'Rocket Launcher',facts[id]));
 const extras=variants();
 const steps=Array.from({length:5},()=>{
  const name=label(' '),text=label(' ');
  return {name,text,group:box(hide,[name,text])};
 });
 const stepsBox=box(hide,steps.map(v=>v.group)),grid=box(hide,cards.map(c=>c.node));
 const links=[link('How to play','help'),link('Premium launchers','box'),link('Edit controls','grid'),link('Controller','grid'),link('Back','right')];
 const footer=box(hide,links.map(q=>q.node));
 const body=spawn({style:hide,scroll:{},children:[title,note,grid,stepsBox,footer,close]});
 const shade=button([body]);
 return {shade,body,close,title,note,grid,cards,base:cards,extras,roster:'',stepsBox,steps,links,footer};
}
const visible=(node)=>node.press.pressed;
let ui=null;
export const customPage=page=>page==='loadout'||page==='how';
export function hideGuide(){
 if(!ui)return;
 dress(ui.shade,hide);ui.id='';ui.hit=null;ui.align=0;
}
export function guidePress(){
 if(!ui)return false;
 ui.hit=null;
 if(visible(ui.close))ui.hit='back';
 else if(ui.page==='loadout'){
  const id=ui.cards.findIndex(c=>visible(c.node));
  if(id>=0)ui.hit=id;
 }
 if(ui.hit==null){
  const i=ui.links.findIndex(v=>v.show&&visible(v.node));
  if(i>=0)ui.hit=['how','shop','edit','settings','back'][i];
  else if(visible(ui.shade))ui.hit='back';
 }
 return ui.hit!=null;
}
export function pickedGuide(){return ui?.hit;}
export function gearCount(){return ui?.cards.length||toolNames.length;}
export function gearIndex(tool){
 const gift=hasLauncher('nuke');
 if(tool)return tool+(gift?1:0);
 const launcher=currentLauncher();
 if(!launcher.code)return 0;
 if(launcher.reward)return 1;
 const paid=launchers.filter(q=>q.code&&!q.reward&&hasLauncher(q.key));
 return toolNames.length+(gift?1:0)+Math.max(0,paid.indexOf(launcher));
}
export function gearChoice(i){
 const c=ui?.cards[i];
 return c?.variant?.key??(c?ui.base.indexOf(c):i);
}
// Grapple is a separate action, so it never gets an equipment card.
function grappleHint(touch,shown,vr){
 if(vr)return (pad.tapGrapple?'Tap ':'Hold ')+(vr==='pair'?'the left grip':'Grapple')+' to hook a wall.';
 if(touch)return shown?'Hold Hook to grapple.':'Tap Menu → Show flight & grapple for Hook.';
 const tap=pad.active?pad.tapGrapple:toggleGrapple();
 return (tap?'Tap ':'Hold ')+keyLabel('hook')+' to grapple.';
}
// Some secondary actions change the world immediately, even on a short click.
const alternate={4:'detonate your charges',5:'erase material',9:'drop your load',10:'cut the cable',11:'place a coral portal',12:'grab or drop an object'};
// Pointing and pinching can navigate a sheet while the gamepad is idle.
// Match the actual headset controls instead of inferring a keyboard.
function headsetSteps(game,z,vr,objective){
 const pair=vr==='pair',hands=vr==='hands';
 const fire=hands?'Look at the target and pinch.':pair?'Point and pull the right trigger.':'Point and pull the trigger.';
 const motion=['Move and turn',pair?'Walk with the left stick. Flick the right stick to turn 30°.':
  (hands?'Pinch and hold Walk.':'Point at Walk and hold the trigger.')+' Use the 30° arrows to turn.'];
 const menu=pair?'Press B':hands?'Pinch Menu':'Select Menu';
 const leave=['Return to the main menu',menu+', then choose Main menu.'];
 if(z)return [
  ['Survive the waves',fire+' Aim for the head.'],
  motion,
  ['Swap and reload',pair?'Squeeze the right grip to swap. Press Y to reload.':'Select Swap to change weapons. Select Reload for a fresh magazine.'],
  ['Buy gear','Earn points for kills. At a station, '+(pair?'press X.':'select Use.')],
  leave
 ];
 const action=game===5?['Explore Capsize',menu+', then choose Decks & rides for the lift, slides and jet ski.']:
  game===4?['Explore Riptide',menu+', then open Field kit to take a speedboat or breach the dam.']:
  game===102?['Sky Pool',menu+', then use Field kit → Next view to reach the Sail Club. Shoot the pool glass.']:
  ['Explore the map',menu+', then open Field kit for stunts and vehicles.'];
 return [
  ['Fire a rocket',fire+' '+objective],
  motion,
  ['Change weapons',pair?'Squeeze the right grip to switch. Press B for Weapons & tools.':
   (hands?'Pinch Weapons, then Cutter. Pinch and hold':'Select Weapons, then Cutter. Hold the trigger')+' to slice a beam.'],
  action,leave
 ];
}
function steps(game,z,touch,tool,objective){
 const use=touch?'Use':keyLabel('det');
 const alt=!z&&!touch&&alternate[tool];
 const secondary=(pad.active?keyLabel('alt'):'Right-click')+' to '+(alt||'aim')+'.';
 const movement=touch?'Move with the left stick. Drag to aim and tap Jump to clear obstacles.':
  keyLabel('move')+' to move, '+keyLabel('run')+' to sprint and '+keyLabel('jump')+' to jump. '+secondary;
 if(z)return [
  ['Survive the waves','Move or fire to start. Aim for the head and keep moving.'],
  ['Change weapons',touch?'Tap SWAP to cycle weapons. Tap LOAD to reload.':'Use '+keyLabel('next')+' to swap weapons, '+keyLabel('three')+' for rockets and '+keyLabel('replay')+' to reload.'],
  ['Get stronger','Earn points for kills. Approach a station and press '+use+' to buy gear.'],
  ['Move and aim',movement],
  ['Leave a match',touch?'Tap Menu, then Back to menu.':'Press Esc and choose Back to menu.']
 ];
 const fire=touch?'tap Fire':pad.active?'press '+keyLabel('fire'):'click';
 const action=game===5?['Decks & rides',touch?'Menu → Decks & rides opens the deck lift, jet ski and slides.':'Press H for the deck lift, jet ski and slides. Shoot the hull at the waterline.']:
  game===4?['Boats & the dam',touch?'Open Menu → Field kit to take a speedboat or breach the dam.':'Press '+keyLabel('hijack')+' for a speedboat. '+keyLabel('run')+' + '+keyLabel('demo')+' breaches the dam.']:
  game===2?['Stunts & vehicles',touch?'Open Menu → Field kit for stunts, the helicopter and the money train.':'Press '+keyLabel('stunts')+' for stunts, '+keyLabel('hijack')+' for a helicopter or '+keyLabel('train')+' for the money train.']:
  game===102?['Sky Pool',(touch||pad.active?'Use Field kit → Next view':'Press '+keyLabel('site'))+' to reach the Sail Club. Shoot the pool glass above Ocean Drive.']:
  ['Explore',touch?'Open Menu → Field kit to change views or slow down time.':'Use '+keyLabel('site')+' for the next view and '+keyLabel('slow')+' for slow motion.'];
 return [
  ['1. Bring it down','Aim the Rocket at a support and '+fire+'. '+objective],
  ['2. Try the Cutter',touch?'Tap Cutter, then hold Cut to slice through a beam.':pad.active?'Equip the Cutter and hold '+keyLabel('fire')+' to slice a beam.':'Press '+controlName(1)+' for the Cutter. Hold the mouse button to slice a beam.'],
  ['3. Pick a weapon',touch?'Tap All weapons to see all 13 tools. Tap any one to equip it.':pad.active?'Press '+glyph('Down')+' then '+glyph('RB')+' to choose a tool.':'Press '+keyLabel('next')+' for all 13 tools. Pick one or use the shortcut on its card.'],
  [alt?'Movement · '+toolNames[tool]:'Move and aim',movement],
  action
 ];
}
// A newly displayed grid may not have a finite scroll range yet.
// Read it once per sample and follow a selection only after layout.
// Stop after the first valid movement so manual scrolling stays put.
function alignSelection(u){
 if(!u.align)return;
 u.align--;
 const scroll=u.body.scroll,end=scroll.end;
 if(!Number.isFinite(end)||end<=0)return;
 const y=Math.round(end*u.ratio);
 if(!Number.isFinite(y)||y<0||y>10000)return;
 scroll.y=y;u.align=0;
}
export function showGuide(s,page,focus){
 if(!ui)ui=create();
 const vr=xr.active&&(xr.gestures?'hands':xr.controls?(xr.partial?'single':'pair'):'');
 const u=ui,gear=page==='loadout',phone=pointer.touch&&!vr,nested=s.lobby?.menu;
 const z=!!(nested?s.selectedZombies:s.zombies),game=nested?s.selectedGame:s.game;
 const [x,y,w,h]=canvas.safeArea,roomW=Math.min(w,canvas.width-x-rail()),narrow=roomW<575,short=h<565;
 const launcher=currentLauncher(),a=pad.active;
 // Add owned variants after the free tools. The first card and its
 // shortcut never change meaning, even when inventory arrives late.
 if(gear){
  // An open page can retain its 13 original cards across a live update.
  // Attach the new rows once without losing focus or replacing its buttons.
  if(!u.extras||u.extras.length!==launchers.length-1){
   u.base=u.base||u.cards;u.extras=variants();u.roster='-';
   write(u.base[0].nameplate,'Rocket Launcher');write(u.base[0].hint,facts[0]);
  }
  const owned=u.extras.filter(c=>hasLauncher(c.variant.key));
  const gift=owned.find(c=>c.variant.reward);
  if(gift)write(gift.hint,nukeSpent(s)?'Spent · Ready next round':gift.variant.description);
  const roster=owned.map(c=>c.variant.key).join(',');
  if(u.roster!==roster){
   for(const c of u.extras)if(!owned.includes(c))dress(c.node,hide);
   u.roster=roster;
   // Keep the Rocket at slot 1. Show the free gift beside it, with
   // all thirteen original keyboard shortcuts untouched.
   u.cards=gift?[u.base[0],gift,...u.base.slice(1),...owned.filter(c=>c!==gift)]:u.base.concat(owned);
   u.grid.children=u.cards.map(c=>c.node);
  }
 }
 const solo=!gear&&!nested&&modeFor(s.landingRoom||'')==='solo';
 const speedrun=!nested&&s.speedrun;
 const id=[page,x,y,roomW,h,game,z,phone,vr,keyRevision(),s.tool,launcher.key,u.roster,a,focus,solo,speedrun,s.moreTouch,pad.tapGrapple].join('/');
 if(id===u.id){alignSelection(u);return;}
 const changed=u.page!==page||!u.id;
 u.id=id;u.page=page;u.hit=null;
 // Four short rows on a sideways phone keep Gravity with the other
 // twelve free tools. Retain native scrolling for longer inventories.
 const landscape=gear&&phone&&!a&&short&&roomW>=730;
 // Keep the whole rack available to a pointing hand without wheel scrolling.
 const rack=gear&&vr,flatRack=rack&&(h<600||roomW<760);
 const margin=landscape?6:narrow||short?9:rack?14:26;
 const bw=Math.min(gear?1000:vr?870:780,roomW-margin*2);
 const inset=landscape?6:short?12:narrow?14:rack?18:Math.round(clamp(18,35,bw*.037));
 const available=bw-inset*2-2;
 const cols=gear?landscape?4:available>=(rack?550:725)?3:2:narrow?1:2;
 const spacing=landscape?5:flatRack?4:narrow||rack?6:8,cw=(available-(cols-1)*spacing)/cols;
 const stacked=gear&&!landscape&&!flatRack&&cw<190,small=cw<265;
 const compact=stacked&&phone&&!a&&h<848;
 const f=Math.round(clamp(12,16,cw*.06)),heading=Math.round(clamp(23,52,Math.min(bw*(gear?.096:.106),h*.064)));
 dress(u.shade,'position:absolute;inset:0;z-index:6500;pointer-events:auto;background:#06090abc;'+center+
  'padding:'+y+'px '+(canvas.width-x-roomW)+'px '+(canvas.height-h-y)+'px '+x+'px;');
 dress(u.body,'position:relative;pointer-events:auto;overflow-y:auto;overscroll-behavior:contain;max-height:'+(h-2*margin)+'px;width:'+bw+'px;padding:'+inset+'px;'+plate+'border-top:3px solid '+accent+';');
 dress(u.title,word(gear?'weapons':'how',Math.min(heading,(available-38)/(gear?7.5:5.4)))+'margin-left:-3px;');
 const closeSize=vr?50:phone?44:narrow?34:40;
 dress(u.close,center+press+'position:absolute;right:'+(short?9:13)+'px;top:'+(short?9:13)+'px;width:'+closeSize+'px;height:'+closeSize+'px;background:#ffffff0e;border:1px solid #ffffff42;border-radius:4px;&:hover{background:#ffffff25;}');
 const note=gear?(u.roster?'13 free tools and your unlocked launchers. ':'All 13 tools are free. ')+grappleHint(phone&&!a,s.moreTouch,vr):
  (z?'Zombies':'Demolition')+(maps[game]?'   ·   '+maps[game]:'')+(vr?'   ·   '+(vr==='hands'?'Hand controls':vr==='pair'?'Two controllers':'One controller'):'');
 write(u.note,note);
 // A short title can leave part of the close button beside the first line.
 dress(u.note,type(narrow?13:short?14:16,600,'#dedcd6')+'margin:'+(short?3:6)+'px 0 '+(landscape?6:short?9:15)+'px;'+
  (vr&&(narrow||short)?'margin-right:'+(closeSize+6)+'px;':gear&&(narrow||short)?'padding-right:'+(closeSize+6)+'px;':''));
 const grid='display:grid;grid-template-columns:repeat('+cols+',minmax(0,1fr));gap:'+spacing+'px;';
 dress(u.grid,gear?grid:hide);dress(u.stepsBox,gear?hide:grid);
 const gap=compact?2:narrow?4:landscape||rack?6:small?7:12;
 const gunSize=flatRack?32:rack?44:landscape?32:stacked&&!compact?47:small?41:56;
 const padding=flatRack?'3px 6px':rack?'6px 8px':landscape?'3px 6px':compact?'4px 8px':narrow?'8px':short?'7px':'12px';
 if(gear)for(let i=0;i<u.cards.length;i++){
  const c=u.cards[i],extra=c.variant,chosen=focus===i,base=extra?-1:u.base.indexOf(c);
  const equipped=s.tool===0?(extra?extra.key===launcher.key:base===0&&!launcher.code):s.tool===base;
  const style='position:relative;min-width:0;'+(flatRack?'min-height:'+Math.round(clamp(34,50,(h-180)/6))+'px;':'')+press+flex+'align-items:'+(stacked?'flex-start;flex-direction:column;':'center;')+
   'padding:'+padding+';gap:'+gap+'px;background:'+(equipped?'#ce421930':chosen?'#a83c22':'#ffffff06')+';border:1px solid '+(chosen&&!equipped?paper:equipped?accent:'#ffffff36')+';border-radius:4px;'+
   (chosen&&!equipped?'box-shadow:inset 0 0 0 1px '+paper+';':'')+'&:hover{background:#e24f2436;border-color:'+accent+';}';
  dress(c.node,style);
  dress(c.gun,extra?launcherArt(extra.key,gunSize):weapon(base,gunSize,equipped?1:0));
  dress(c.copy,'min-width:0;pointer-events:none;');
  dress(c.nameplate,type(stacked||landscape?14:flatRack||small?15:17,850,equipped?'#ff8b66':paper)+(phone||stacked||extra||rack?'':'padding-right:22px;'));
  dress(c.hint,flatRack?hide:type(stacked||landscape?12:rack?14:f-1,550,'#cfcdc7')+'margin-top:'+(compact||landscape?1:3)+'px;');
  if(!extra)write(c.key,controlName(base));
  dress(c.key,extra||phone||a||vr?hide:keycap(10)+'position:absolute;top:6px;right:6px;');
 }
 if(!gear){
  const objective=speedrun?'Finish the objective as fast as you can.':solo?'Deal as much damage as you can in five minutes.':'Most damage in five minutes wins.';
  const entries=vr?headsetSteps(game,z,vr,objective):steps(game,z,phone&&!a,nested?0:s.tool,objective);
  for(let i=0;i<u.steps.length;i++){
   const c=u.steps[i],entry=entries[i];
   write(c.name,entry[0]);write(c.text,entry[1]);
   dress(c.group,'border-top:1px solid #ffffff36;padding:'+(short?7:narrow?10:14)+'px 6px 4px 0;'+(i===4?'grid-column:1 / -1;':''));
   dress(c.name,type(narrow?15:vr&&!short?20:17,800,'#fff2dd'));
   dress(c.text,type(narrow?13:vr&&!short?18:15,550,'#d2d0cb')+'margin-top:5px;line-height:1.36;');
  }
 }
 dress(u.footer,flex+'flex-wrap:wrap;column-gap:'+(narrow?12:22)+'px;margin-top:'+(short?6:12)+'px;');
 u.links.forEach((l,i)=>{
  l.show=gear?i<2:vr?i===4:i===2&&!phone||i===3||i===4;
  dress(l.node,l.show?press+center+'gap:6px;min-height:'+(flatRack?36:vr?46:phone?42:34)+'px;&:hover{filter:brightness(1.3);}':hide);
  dress(l.glyph,icon(l.mark,17,1));
  dress(l.text,type(narrow?12:15,800,'#ffa083'));
 });
 u.cols=cols;u.align=0;
 if(changed)u.body.scroll.y=0;
 if(gear&&Number.isInteger(focus)&&focus>=0&&focus<u.cards.length&&(!phone||a)){
  const row=Math.floor(focus/cols),last=Math.floor((u.cards.length-1)/cols);
  if(row===0){if(!changed)u.body.scroll.y=0;return;}
  u.ratio=row/last;u.align=4;
  if(!changed)alignSelection(u);
 }
}
export function gearColumns(){return ui?.cols||3;}
