import {hide,center,flex,press,box,button,label,accent,paper,icon,weapon,clamp} from './art.js';
import {toolNames,controlName,type,keycap,hot,dim,simpleHud,cabHud,launcherArt} from './loadout.js';
import {currentLauncher} from './arsenal.js';
import {clockText,commas,rail,menuRail,standings} from './rounds.js';
import {modeFor} from './entry.js';
import {touchLayout} from './pad.js';
import {keyLabel,keyHints,keyRevision,rampShortcut} from './bindings.js';
import {dress,write} from './kept.js';
import {positions} from '../state.js';
const abs='position:absolute;pointer-events:none;';
const chip='background:#0c0e10eb;border:1px solid #fff3;border-radius:4px;box-shadow:0 3px 10px #09090840;';
// Keep more of the ocean and the lower street visible. One continuous
// rail has the same four actions and remapped keys. The phone keeps its
// two-row portrait grid and separate clearances for the stick and Fire.
const glass='background:linear-gradient(155deg,#101e25e8,#0d161cda);border:1px solid #f1fffa47;box-shadow:0 3px 13px #07192836;border-radius:7px;';
const sea='#8cf4df';
const hover='&:hover{border-color:#fff;filter:brightness(1.16);}';
// Spawn's movement stick reaches this far above the safe bottom.
const stickTop=170;
export const verbs=['FIRE','CUT','BURN','PULL','PLANT','BUILD','STRIKE','SWING','FIRE','LIFT','PIN','CYAN','BLAST'];
const actions=['','to slice through steel','to ignite wood or fuel','to gather loose debris','to plant a charge','to place material','to call an airstrike','to smash nearby walls','to punch through a wall','to lift, release to throw','twice to join two surfaces','to open a blue portal','to blast objects away'];
function create(){
 const timer=box(),clock=label('5:00'),score=label('You 0 pts'),goal=label('Most damage wins');
 const stats=box(hide,[goal,score]),board=box(hide,[timer,clock,stats]);
 const iconMenu=box(),nameMenu=label('Menu'),escape=label('Esc');
 const menu=button([iconMenu,nameMenu,escape]);
 const slots=Array.from({length:4},()=>{
  const key=label(' '),gun=box(),name=label(' ');
  return {key,gun,name,hit:button([key,gun,name])};
 });
 const hintIcon=box(),hintKey=label(' '),lead=label(' '),action=label(' ');
 const hint=button([hintIcon,hintKey,lead,action]);
 const rack=box(hide,slots.map(c=>c.hit));
 const speed=label(' '),unit=label('MPH'),vehicle=label(' ');
 const gauge=box(hide,[speed,unit,vehicle]);
 const root=box(hide,[board,menu,hint,rack,gauge]);
 return {gauge,speed,unit,vehicle,board,timer,clock,score,goal,stats,menu,iconMenu,nameMenu,escape,slots,hint,hintIcon,hintKey,lead,action,rack,root,tool:-1,active:false};
}
let ui=null;
export function sampleHud(){
 const q=ui;
 if(!q?.active||q.cab)return null;
 if(q.trial&&q.hint.press.pressed)return 1;
 for(const c of q.slots)if(c.hit.press.pressed)return c.id;
 return null;
}
function decorate(q,s,phone,launcher,topEdge,rackEdge){
 const [x,y,w,h]=canvas.safeArea,small=w<670,short=h<490;
 const shore=s.game===102&&(phone||w>=900&&h>=560);
 const deck=shore&&!phone;
 const edge=rail(),pad=Math.round(deck?clamp(18,34,Math.min(w*.024,h*.031)):clamp(10,42,Math.min(w*.028,h*.045)));
 const plate=shore?glass:chip;
 const compact=small||short,side=w<350,fs=deck?(w>=1500?15:14):side?12:compact?13:w<1024?14:16;
 const top=y+pad,topRow='top:'+top+'px;';
 dress(q.root,abs+'inset:0;z-index:35;');
 dress(q.board,s.speedrun?hide:abs+topRow+flex+plate+'gap:'+(compact?6:9)+'px;left:'+(x+pad)+'px;padding:'+(deck?'8px 13px':shore&&compact?'5px 10px':compact?'8px 10px':'11px 16px')+';'+(shore?'':'border-left:3px solid '+accent+';'));
 dress(q.timer,side?hide:icon('timer',shore?18:compact?20:25,shore?0:1));
 dress(q.clock,type(deck?23:compact?20:27,shore?780:900)+'letter-spacing:-.6px;font-variant-numeric:tabular-nums;');
 dress(q.stats,'border-left:1px solid #fff5;padding-left:'+(compact?8:14)+'px;margin-left:'+(compact?1:6)+'px;');
 dress(q.goal,type(fs,shore?685:800)+'white-space:nowrap;');
 dress(q.score,type(fs-1,650,shore?sea:'#e3ded4')+'margin-top:1px;white-space:nowrap;');
 const right=Math.max(canvas.width-x-w+pad,topEdge+10);
 dress(q.menu,abs+press+topRow+center+plate+'gap:'+(compact?5:9)+'px;right:'+right+'px;padding:0 '+(compact?9:14)+'px;height:'+(phone?44:compact?36:44)+'px;'+hover);
 dress(q.iconMenu,icon('hamb',shore?17:compact?17:21));dress(q.nameMenu,type(fs,800)+'pointer-events:none;');
 dress(q.escape,phone||small?hide:keycap(11)+'margin-left:3px;pointer-events:none;');
 const portrait=phone&&w<545&&h>w,mini=phone&&short;
 const bottom=canvas.height-y-h,base=bottom+Math.round(deck?clamp(16,34,h*.028):plateBottom(h,phone));
 // On a phone Spawn owns the lower-left 150 px. Two short rows let the
 // right thumb change weapon without lifting the left thumb off the stick.
 const gap=shore?0:compact?4:6,cols=portrait?2:4;
 const rackRight=x+w-rackEdge-pad;
 const span=portrait?rackRight-x-clamp(156,165,w*.475):phone?Math.max(208,w-360):w-2*pad;
 const slotW=Math.floor(Math.min((span-(cols-1)*gap)/cols,phone?(shore?mini?92:102:111):deck?clamp(99,132,w*.076):clamp(86,158,w*.091)));
 const slotH=Math.round(deck?clamp(55,68,h*.068):shore?(portrait?clamp(52,66,h*.068):mini?clamp(45,54,h*.124):clamp(54,68,h*.078)):portrait?clamp(52,70,h*.073):mini?clamp(43,55,h*.135):clamp(57,102,Math.min(slotW*.73,h*.106)));
 const width=slotW*cols+gap*(cols-1),topOfRack=base+slotH*(4/cols)+gap*(4/cols-1);
 const left=portrait?rackRight-width:x+(w-width)/2-(mini?7:0);
 dress(q.rack,abs+'bottom:'+base+'px;left:'+left+'px;width:'+width+'px;display:grid;grid-template-columns:repeat('+cols+',minmax(0,1fr));gap:'+gap+'px;'+(shore?glass+'box-sizing:border-box;overflow:hidden;':''));
 // The lower strip belongs either to the speedometer or to the four
 // weapons. A hidden button never inherits a tap on the instrument.
 if(q.cab){
  dress(q.rack,hide);
  const bottomLine=portrait?rackRight:canvas.width*.5;
  const place=portrait?'right:'+(canvas.width-bottomLine)+'px;':'left:'+(x+w/2)+'px;transform:translateX(-50%);';
  const room=portrait?Math.max(88,Math.min(232,span)):phone?Math.max(98,Math.min(292,w-370)):328;
  dress(q.gauge,abs+center+glass+place+'box-sizing:border-box;gap:6px;max-width:'+room+'px;bottom:'+base+'px;padding:'+(compact?'6px 12px':'9px 16px')+';');
  dress(q.speed,type(compact?20:24,810,sea)+'min-width:2ch;text-align:right;font-variant-numeric:tabular-nums;letter-spacing:-.65px;');
  dress(q.unit,type(10,760,sea)+'letter-spacing:.6px;padding-top:5px;');
  dress(q.vehicle,room>=162?type(compact?12:14,680)+'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-left:1px solid #f1fffa55;margin-left:5px;padding-left:10px;':hide);
  q.mph=-1;q.model=null;
 }else dress(q.gauge,hide);
 const tool=s.tool,custom=tool===0&&!!launcher.code;
 for(let i=0;i<4;i++){
  const c=q.slots[i],more=i===3,id=i===2&&tool>=3?tool:i,extra=i===2&&custom;
  const active=!more&&(custom?extra:id===tool);
  c.id=more?'loadout':extra?launcher.key:id;
  const size=deck?(slotW>=116?14:13):Math.round(clamp(10,shore?14:18,Math.min(slotW*(more?.143:.162),slotH*.234)));
  const glyph=Math.round(shore?Math.min(slotW*.515,slotH*(phone?.8:.874)):Math.min(slotW*.62,slotH*.91));
  const key=more?keyLabel('next'):extra?'':controlName(id);
  const group='min-width:0;position:relative;'+press+center;
  if(shore){
   const border=i?'border-left:1px solid #f1fffa2e;':'';
   const chosen=active?'background:linear-gradient(180deg,#42c8b527,#47e7d342);box-shadow:inset 0 -3px '+sea+';':'';
   dress(c.hit,group+'box-sizing:border-box;flex-direction:column;height:'+slotH+'px;gap:'+(phone?1:3)+'px;'+border+chosen+'&:hover{background-color:#ffffff24;}');
  }else dress(c.hit,group+dim+'flex-direction:column;height:'+slotH+'px;gap:'+(compact?1:3)+'px;'+(active?hot+'transform:translateY(-'+(compact?2:5)+'px);':'')+hover);
  const cap=shore?type(11,750,active?sea:'#deebee')+'text-shadow:0 1px 3px #0009;pointer-events:none;':keycap(slotH<75?10:11);
  dress(c.key,phone||extra||slotH<55?hide:cap+'position:absolute;left:5px;top:5px;z-index:1;');
  write(c.key,key);
  const visual=more?icon('grid',Math.round(glyph*.4)):extra?launcherArt(launcher.key,glyph):weapon(id,glyph);
  dress(c.gun,visual+(phone?'':shore?'margin:0 0 0 5%;':'margin:5px 0 0 9%;'));
  write(c.name,more?(slotW<71?'All tools':'All weapons'):extra?launcher.name:toolNames[id]);
  dress(c.name,type(size,shore?670:850,shore&&active?sea:paper)+'max-width:100%;white-space:nowrap;text-align:center;letter-spacing:-.12px;pointer-events:none;');
 }
 // Keep the tappable Cutter tip above both the rack and the stick.
 // Leave two lines of text and a gap below Jump and Fire.
 const hintBottom=portrait?Math.max(topOfRack+9,bottom+stickTop+8):
  q.cab?base+(compact?49:60):topOfRack+(shore?10:compact?9:16);
 const hintW=(portrait?Math.min(w,canvas.width-x-edge):w)-2*pad;
 q.phone=phone;q.span=w;q.short=short;q.compact=compact;q.portrait=portrait;
 q.controls=hintBottom-bottom+52;
 q.shore=shore;q.hintBase=abs+center+plate+'gap:'+(compact?5:7)+'px;left:'+(x+pad+hintW/2)+'px;transform:translateX(-50%);bottom:'+hintBottom+'px;max-width:'+hintW+'px;width:max-content;padding:'+(deck?'7px 13px':portrait?'5px 10px':short?'6px 10px':small?'8px 10px':'9px 16px')+';text-align:center;';
 q.hintFont=shore?fs:side?12:compact?13:w<1024?14:16;
 q.hintId='';q.lastPoints=-1;
}
function plateBottom(h,phone){return phone?clamp(9,24,h*.021):clamp(13,54,h*.0435);}
function tip(q,first,rest,trial=false,graphic='mouse'){
 const id=first+'|'+rest+'|'+trial+graphic;
 if(q.hintId===id)return;
 q.hintId=id;q.trial=trial;
 if(!first&&!rest){dress(q.hint,hide);return;}
 const phone=q.phone,n=q.hintFont;
 dress(q.hint,q.hintBase+(trial?press+(phone?'min-height:44px;':'')+hover:'pointer-events:none;'));
 dress(q.hintIcon,phone||trial||!graphic?hide:icon(graphic,n*1.22,q.shore?0:1));
 dress(q.hintKey,trial&&!phone?keycap(n-3)+'border-color:#f98b68;':hide);
 if(trial)write(q.hintKey,controlName(1));
 dress(q.lead,first?type(n,800,q.shore?sea:'#ff9a72')+'white-space:nowrap;':hide);write(q.lead,first);
 dress(q.action,rest?type(n,650)+'white-space:normal;text-align:left;':hide);write(q.action,rest);
}
function rocketHint(s){
 if(s.game===4)return 'to blast the bridge';
 if(s.game===5)return 'to breach the hull';
 if(s.game!==2)return 'to hit a support';
 // Players can turn or switch streets before the first shot.
 const range=s.status?.hotelRange,id=s.hit?.owner;
 return range&&id>=range[0]&&id<range[1]?'to blast the hotel':'to fire a rocket';
}
// A backtick in running text looks like a stray speck beside the icon.
function vehicleKey(action){
 const key=keyLabel(action);
 return key==='`'?'Backquote':key;
}
function coach(q,s,phone,launcher,context){
 const tool=s.tool,stamp=s.lastShot,now=time.now;
 if(q.room!==s.landingRoom||q.reset!==s.resetTick||stamp<0&&q.stamp>=0){
  q.room=s.landingRoom;q.reset=s.resetTick;q.tool=-1;q.fired=false;q.tried=false;q.suggestUntil=0;q.dozerUntil=0;
 }
 if(tool!==q.tool||q.launcher!==launcher.key){q.tool=tool;q.launcher=launcher.key;q.changed=now;if(tool!==0||launcher.code)q.tried=true;}
 if(stamp>=0&&stamp!==q.stamp&&tool===0&&!q.fired){
  q.fired=true;if(!q.tried&&!launcher.code)q.suggestUntil=now+9;
 }
 q.stamp=stamp;
 if(s.odHint?.startsWith('E')&&s.game===5){
  const cue=s.odHint.replace(/^E\s*[·:–-]?\s*/,'');
  return tip(q,phone?'Use':keyLabel('det'),cue,false,'target');
 }
 if(q.cab){
  const v=s.driveVehicle;
  if(s.padTrafficLost)return tip(q,'Waiting for traffic',(phone?'EXIT':vehicleKey('det'))+' to exit',false,'');
  if(phone)return tip(q,'','');
  const action=v?.dozer?'Click to ram':keyHints(rampShortcut(s))+' for ramp';
  const steer=keyLabel('move')+' to drive';
  return tip(q,steer,(q.span<750?'':keyLabel('run')+' to boost   ·   ')+keyLabel('jump')+' to brake   ·   '+action+'   ·   '+vehicleKey('det')+' to exit',false,'');
 }
 if(s.nearVehicle&&!s.driving&&!s.carrying){
  if(s.game===102)return tip(q,phone?'Tap DRIVE':vehicleKey('det'),phone?'to get in':'to drive',false,'target');
  const ramp=phone?'':rampShortcut(s);
  return tip(q,phone?'DRIVE':keyLabel('det'),'to drive vehicle'+(ramp?'  ·  '+keyHints(ramp)+' stunt ramp':''),false,'target');
 }
 if(context)return tip(q,'',context,false,'target');
 if(s.hookLine)return tip(q,'','');
 if(tool===0){
  if(launcher.code===244)return tip(q,phone?'Tap Fire':'Click','to blast  ·  Hold for Nova');
  if(!q.tried&&q.suggestUntil>now)return tip(q,'Try the Cutter',q.span<360?'':'·  Slice through steel',true);
  if(launcher.code&&now-q.changed<9)return tip(q,launcher.name,launcher.description,false,'target');
  // Introduce the bulldozer only after the player has fired, away
  // from other vehicles. A timed tip must never cover a live action.
  if(s.game===102&&q.fired&&!launcher.code&&!s.fly&&!s.tractor&&!s.carrying&&s.status?.road?.vehicles){
   if(!q.dozerUntil)q.dozerUntil=now+5;
   if(now<q.dozerUntil)return tip(q,phone?'Menu':vehicleKey('bulldozer'),phone?'→ Field kit → Bulldozer':'to call a bulldozer',false,'');
  }
  if(q.fired||q.tried)return tip(q,'','');
  return tip(q,phone?'Tap Fire':'Click',rocketHint(s));
 }
 if(tool===1&&(s.onTrigger||!phone&&pointer.buttons&1)&&now-stamp<.65)return tip(q,'Keep holding','to cut deeper',false,'target');
 if(tool===4)return tip(q,phone?'Tap Plant':'Click','to plant  ·  '+(phone?'Use':keyLabel('det'))+' to detonate');
 if(tool===5){
  const ramp=phone?'':rampShortcut(s);
  return tip(q,phone?'Build':'Click','to place  ·  '+(phone?'Use':keyLabel('det'))+' material'+(ramp?'  ·  '+keyHints(ramp)+' stunt ramp':''));
 }
 if(tool===11)return tip(q,phone?'Cyan + Coral':'Left + right click','to link two portals');
 if(tool===12)return tip(q,phone?'Blast':'Click','to blast  ·  '+(phone?'Grab':'Right-click')+' to lift');
 const hold=tool===1||tool===2||tool===9;
 const word=verbs[tool][0]+verbs[tool].slice(1).toLowerCase();
 return tip(q,phone?(hold?'Hold ':'Tap ')+word:hold?'Hold fire':'Click',actions[tool]||'');
}
export function quickHud(s,buttons){
 const cab=!!cabHud(s);
 if(!cab&&!simpleHud(s)){
  if(ui?.active){dress(ui.root,hide);ui.active=false;ui.layout=null;ui.trial=false;}
  return null;
 }
 if(!ui)ui=create();
 const q=ui,phone=touchLayout(),launcher=currentLauncher(),[x,y,w,h]=canvas.safeArea;
 const topEdge=menuRail(),rackEdge=phone&&h>w?Math.max(0,rail(y+h-stickTop)-(canvas.width-x-w)):0;
 q.cab=cab;
 const layout=[s.game,cab,canvas.width,canvas.height,x,y,w,h,rail(),topEdge,rackEdge,phone,s.tool,launcher.key,keyRevision(),!!s.speedrun].join('/');
 if(q.layout!==layout){q.layout=layout;decorate(q,s,phone,launcher,topEdge,rackEdge);}
 q.active=true;buttons.roundMenu=q.menu;
 if(cab){
  const v=s.driveVehicle;
  const speed=s.padTrafficLost?-2:Math.round(Math.max(0,v?.speed||0)*2.2369363);
  const model=v?.dozer?'Bulldozer':v?.name||'Car';
  if(q.mph!==speed){write(q.speed,speed<0?'–':String(speed));q.mph=speed;}
  if(q.model!==model){write(q.vehicle,model);q.model=model;}
 }
 const now=s.roundTime??time.now,stats=s.liveStats||s.stats;
 const points=Math.round((stats?.scores?.[s.owner]||0)/512),sec=Math.floor(now);
 if(q.sec!==sec||q.lastPoints!==points){
  q.sec=sec;q.lastPoints=points;
  const solo=modeFor(room.name)==='solo',flood=s.game===5&&s.status?.ship;
  const lead=solo?null:standings(stats),best=solo?s.roomBest:lead.high;
  write(q.clock,clockText(now));
  write(q.goal,flood?.flood>0?(flood.pumps?'Pumps on  ':'Flooded  ')+Math.round(flood.flood*100)+'%':solo?(best?'Beat your best':'Deal damage'):points&&lead?.leader===s.owner?'You lead':'Most damage wins');
  write(q.score,'You '+commas(points)+' pts'+(best&&!q.compact?'   ·   '+(solo?'Best ':'Top ')+commas(best):''));
 }
 return q;
}
export function aimHint(q,s,extra){
 if(q)coach(q,s,q.phone,currentLauncher(),extra);
}
