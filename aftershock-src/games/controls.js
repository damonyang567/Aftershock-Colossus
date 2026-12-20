import {pad,fence,glyph} from './pad.js';
import {panelButtons} from './padMenu.js';
import {dress,write} from './kept.js';
import {actions,keys,currentLayout,defaultLayout,saveLayout,refreshLayout,toggleGrapple,autoSprint} from "./bindings.js";

const pages=["Movement","Actions","Weapons","City & stunts","Aim & HUD"];
// Keep the saved action order in bindings.js. The same key can have a
// second use in a vehicle, and Torch is the name on the weapon bar.
const captions={jump:"Jump / brake",det:"Use / drive / detonate",three:"Tesla flamethrower",stunts:"Stunt menu",bulldozer:"Bulldozer / stunt ramp"};
const slot=Object.fromEntries(actions.map(([name],i)=>[name,i]));
const rampKey=keys.findIndex(k=>k[0]==="backquote");
const off="display:none;pointer-events:none;";
const inactive="visibility:hidden;pointer-events:none;";
const row="display:flex;align-items:center;";
const track=row+"justify-content:space-between;gap:9px;";
const tap=row+"justify-content:center;pointer-events:auto;cursor:pointer;flex:none;border-radius:5px;";
const label="font:750 clamp(12px,1.55vw,15px) sans-serif;white-space:nowrap;";
const gold="#ffc460",paper="#fff9ed",muted="#b8c6d5",ink="#0c1520";
const keyTitle="AFTERSHOCK   /   KEYS",keyStyle="font:700 11px monospace;letter-spacing:1.15px;color:"+gold+";";
const btn=tap+label+"height:clamp(31px,6.4vh,39px);padding:0 clamp(9px,2vw,19px);color:"+paper+";background:#223142;&:hover{background:#34485e;}";
const primary=btn+"color:"+ink+";background:"+gold+";&:hover{background:#ffda91;}";
const panel="position:absolute;inset:0;z-index:6100;pointer-events:auto;"+row+"justify-content:center;background:radial-gradient(ellipse at 50% 100%,#18324d9c,#050b13cc);";
function box(text,style,children=[],pressed=false){
 const obj={style};
 if(text)obj.text=text;
 if(children.length)obj.children=children;
 if(pressed)obj.press={};
 return spawn(obj);
}
function button(text,style=btn){return box(text,style,[],true);}
let pill,pillUpdated=false;
function validPill(){
 try{return !!pill?.press;}
 catch(error){
  if(error?.name==="RangeError"||String(error).includes("thing has ended"))return false;
  throw error;
 }
}
export function controlPill(show){
 // Spawn can update the menu while a player is in a round. Retire
 // the earlier single text button once, keeping the key profile.
 if(!pillUpdated||pill&&!validPill()){
  if(pill){try{destroy(pill);}catch{}pill=null;}
  pillUpdated=true;
 }
 if(!pill)pill=box("",off,[
  box("CONTROLS","pointer-events:none;letter-spacing:.42px;"),
  box(",",row+"pointer-events:none;justify-content:center;width:16px;height:17px;padding-bottom:6px;font:800 15px monospace;border:1px solid #ffffff61;color:"+gold+";border-radius:3px;")
 ],true);
 panelButtons.controls=show?pill:null;
 dress(pill,show?tap+"position:absolute;right:calc(env(safe-area-inset-right,0px) + 14px);top:calc(env(safe-area-inset-top,0px) + 51px);height:30px;gap:8px;padding:0 8px 0 11px;font:750 11px monospace;color:"+paper+";background:#0b1625c9;border:1px solid #ffffff44;":off);
}
function create(){
 const tabs=pages.map(name=>button(name));
 const minus=button("−"),plus=button("+"),value=button("100%",btn+"width:78px;font-family:monospace;");
 const tune=box("",off,[box("Mouse sensitivity",label+"color:"+paper+";"),
  box("",row+"gap:5px;",[minus,value,plus])]);
 const mode=button("Grapple  ·  Hold"),sprint=button("Auto-sprint  ·  Off");
 const comfort=box("",off,[mode,sprint]);
 const shortcuts=box("Mouse, controller and touch shortcuts stay active.   H  Help   ·   Comma  Controls   ·   Period  Armory",off);
 const tiles=[];
 for(let i=0;i<10;i++){
  const name=box("Action","min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"+label+"color:"+paper+";");
  const cap=box("Key","");
  tiles.push({name,cap,root:box("",off,[name,cap],true)});
 }
 const tip=box("Select an action.","flex:1;min-width:0;text-wrap:balance;font:600 clamp(12px,1.7vw,15px)/1.35 sans-serif;color:"+paper+";");
 const swap=button("Swap keys",primary),cancel=button("Cancel"),preset=button("Grapple on Q");
 const reset=button("Defaults"),discard=button("Discard"),apply=button("Apply",primary);
 const legend=box(keyTitle,keyStyle);
 const sheet=box("","width:min(94vw,760px);max-height:94vh;overflow:auto;overscroll-behavior:contain;pointer-events:auto;background:linear-gradient(142deg,#172534fc,#0a121cfb 72%);border:1px solid #8096ad5e;border-top:3px solid "+gold+";border-radius:10px;box-shadow:0 14px 60px #0009;",[
  box("","display:flex;flex-direction:column;padding:clamp(10px,2.35vh,26px);gap:clamp(6px,1.55vh,17px);",[
   box("",track,[
    box("Controls","font:900 clamp(23px,4.2vh,34px)/1.05 sans-serif;letter-spacing:-.7px;color:"+paper+";"),
    legend
   ]),
   box("",row+"gap:3px;background:#070f18a6;padding:4px;border-radius:7px;overflow:auto;",tabs),
   box("","display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:clamp(4px,calc(1.7vh - 3px),7px) 7px;",tiles.map(t=>t.root)),
   tune,
   box("",track+"flex-wrap:wrap;min-height:clamp(44px,9vh,58px);padding:clamp(5px,1.1vh,9px) 12px;background:#080e17c9;border-left:3px solid "+gold+";",[tip,preset,swap,cancel]),
   comfort,shortcuts,
   box("",track+"border-top:1px solid #accaed26;padding-top:clamp(6px,1.35vh,12px);",[reset,box("",row+"gap:8px;",[discard,apply])])
  ])
 ]);
 // A stationary editor click can coincide with a controller dismissal.
 // Register the buttons on each mount, including after a retired box.
 panelButtons.keys=[apply,discard,reset,cancel,swap,preset,mode,sprint,minus,value,plus,...tabs,...tiles.map(t=>t.root)];
 return {root:box("",off,[sheet]),legend,tabs,tiles,tip,swap,cancel,preset,reset,discard,apply,tune,minus,value,plus,comfort,mode,sprint,shortcuts};
}
let ui=null,draft=null,page=0,editing=-1,conflict=-1,message="",dirty=false,block=false;
let sensitivity=10;
let toggle=false,automatic=false;
const quick=slot.next;
function actionName(i){
 const [name,,title]=actions[i];
 return name==="run"&&automatic?"Walk / boost":captions[name]||title;
}
// Preview unsaved swaps too, even when a controller opened the sheet.
const keyFor=name=>keys[draft[slot[name]]][1];
function guidance(){
 if(page===0)return "Hold "+keyFor("run")+(automatic?" to walk or swim slowly.":" to sprint or swim faster.")+" Select an action to rebind it.";
 if(page===1)return "Press "+keyFor("det")+" beside a vehicle to drive, then again to exit. Hold "+keyFor("run")+" to boost or "+keyFor("jump")+" to brake.";
 if(page===2)return "Equip the Torch with "+keyFor("three")+". Hold the left mouse button or "+keyFor("fire")+" to ignite wood and fuel.";
 if(page===3){
  const b=keyFor("bulldozer");
  return "In Meridian and Miami, "+b+" calls the bulldozer on foot. In a car, "+b+" drops a stunt ramp."+
   (draft.includes(rampKey)?"":" Use Backquote (`) for a ramp on foot.");
 }
 return "Select the sensitivity percentage to reset it to 100%.";
}
// Spare bytes in the player's key layout hold the sensitivity and its
// complement. Older profiles with zero in both keep the original aim.
function speed(profile){
 const v=profile?.[60];
 return v>=3&&v<=20&&profile[61]===255-v?v:10;
}
export function aimSpeed(look,profile){
 if(pointer.touch)return;
 const value=Math.fround(speed(profile)*.3);
 if(look.sensitivity!==value)look.sensitivity=value;
}
function editorHint(){
 if(ui.revision===pad.revision)return;
 ui.revision=pad.revision;
 write(ui.legend,pad.active?glyph('B')+"  Discard & close":keyTitle);
 dress(ui.legend,pad.active?"font:750 14px sans-serif;text-align:right;color:"+gold+";":keyStyle);
}
function draw(){
 editorHint();
 dirty=false;
 for(let i=0;i<pages.length;i++){
  const active=page===i;
  dress(ui.tabs[i],tap+"flex:1 0 auto;padding:0 7px;height:33px;font:750 clamp(11px,1.5vw,14px) sans-serif;color:"+(active?ink:muted)+";background:"+(active?gold:"transparent")+";"+(active?"":"&:hover{background:#223347;}"));
 }
 for(let j=0;j<ui.tiles.length;j++){
  const i=10*page+j,t=ui.tiles[j],a=actions[i];
  if(!a){dress(t.root,off);continue;}
  const selected=editing===i,modified=draft[i]!==i;
  dress(t.root,track+"min-width:0;height:clamp(32px,6.4vh,53px);padding:0 12px;cursor:pointer;pointer-events:auto;border-radius:5px;border:1px solid "+(selected?gold:"#a9bfd329")+";background:"+(selected?"#604325":"#25364770")+";&:hover{background:#374554;}");
  write(t.name,actionName(i));write(t.cap,selected&&conflict<0?"Press a key":keys[draft[i]][1]);
  const color=selected||modified?gold:paper;
  dress(t.cap,tap+"pointer-events:none;min-width:31px;padding:0 8px;border:1px solid "+color+"65;border-bottom-width:3px;background:#0d1621;font:700 12px monospace;white-space:nowrap;height:27px;color:"+color+";");
 }
 dress(ui.comfort,page===0?row+"gap:7px;flex-wrap:wrap;":off);
 dress(ui.shortcuts,page===0?off:"font:500 12px/1.4 sans-serif;color:"+muted+";");
 write(ui.mode,toggle?"Grapple  ·  Toggle":"Grapple  ·  Hold");
 write(ui.sprint,automatic?"Auto-sprint  ·  On":"Auto-sprint  ·  Off");
 const choice=btn+"flex:1 0 142px;font-size:13px;height:33px;padding:0 6px;";
 dress(ui.mode,choice+(toggle?"color:"+gold+";background:#493a29;":""));
 dress(ui.sprint,choice+(automatic?"color:"+gold+";background:#493a29;":""));
 dress(ui.tune,page===4?track+"border-radius:5px;background:#2331469c;padding:8px 12px;flex-wrap:wrap;":off);
 write(ui.value,(sensitivity*10)+"%");
 dress(ui.swap,conflict>=0?primary:off);
 dress(ui.cancel,editing>=0?btn:off);
 dress(ui.preset,page===0&&editing<0&&draft[0]!==quick?btn:off);
 dress(ui.apply,editing<0?primary:primary+inactive);
 dress(ui.discard,editing<0?btn:btn+inactive);
 dress(ui.reset,editing<0?btn:btn+inactive);
 write(ui.tip,message||guidance());
}
function clear(note=""){editing=-1;conflict=-1;message=note;dirty=true;}
function choose(k){
 const old=draft[editing],target=draft.indexOf(k);
 if(old===k){clear();return;}
 if(target>=0){
  conflict=target;dirty=true;
  message=actionName(editing)+" → "+keys[k][1]+"    ·    "+actionName(target)+" → "+keys[old][1];
 }else{
  draft[editing]=k;
  clear(actionName(editing)+" now uses "+keys[k][1]+"."+(k===rampKey?" This replaces the ramp shortcut.":"")+" Apply to save.");
 }
}
let releaseKeys=[];
function dismiss(s,a){
 releaseKeys=a?keys.filter(k=>a[k[0]]?.held):[];
 // Room changes and controller dismissal bypass controlStep's recovery.
 if(ui)try{dress(ui.root,off);}
 catch(error){
  if(error?.name!=="RangeError"||!String(error).includes("thing has ended"))throw error;
  ui=null;panelButtons.keys=null;
 }
 s.bindingOpen=false;s.help=false;draft=null;block=true;
 s.touch.fire=false;s.touch.cut=false;s.touch.erase=false;s.touch.hook=false;
 s.squeezed=s.breech=s.onTrigger=false;
}
export function hideControls(s,raw){
 if(s.bindingOpen)dismiss(s,raw);
 s.wantBindings=false;
}
// Read input before any tool, vehicle, camera shortcut or pointer fallback.
// Release the editor click and captured key before gameplay can resume.
export function controlStep(s,a,look){
 aimSpeed(look,a.layout);
 try{return inputStep(s,a,look);}
 catch(error){
  // A live patch or room change can retire a box while the menu is
  // open. Resume the draft, but never play back the interrupted click.
  if(error?.message!=="Controls input retired"&&!String(error).includes("thing has ended"))throw error;
  if(pill&&!validPill())pill=null;
  if(s.bindingOpen){
   try{destroy(ui.root);}catch{}
   ui=create();dress(ui.root,panel);clear();draw();
  }
  return true;
 }
}
function pressed(box){
 const input=box.press;
 if(!input)throw new RangeError("Controls input retired");
 return input.pressed;
}
function inputStep(s,a,look){
 if(ui&&!ui.legend){
  try{dress(ui.root,off);destroy(ui.root);}catch{}
  ui=null;
  if(s.bindingOpen&&draft){ui=create();dress(ui.root,panel);draw();}
 }
 if(s.bindingOpen&&!ui){s.bindingOpen=false;s.wantBindings=true;}
 if(!s.bindingOpen&&block){
  if(pointer.down||a.fireAux?.held||a.altAux?.held||a.hookAux?.held||releaseKeys.some(k=>a[k[0]]?.held)){
   // A trigger squeezed while a captured key is still down cannot
   // fire later when the editor finally releases gameplay.
   fence();return true;
  }
  block=false;
  // A closing click can echo after an idle frame. Don't put that
  // delay on the weapon itself before we know which hand is firing.
  s.editorDelay=.12;s.editorSamples=2;
  return !pad.active;
 }
 if(!s.bindingOpen){
  if(!s.wantBindings&&!a.controls?.pressed&&!pill?.press?.pressed){
   // Backquote is a spare physical key, so mappedInputs omits it.
   // A custom binding owns it first. Use the kit's one-step command
   // so a menu, seat change or stunt cannot replay a skipped ramp.
   if(a.backquote?.pressed&&s.game!==3&&!s.lobby&&!s.help&&!s.armory&&!s.scout&&!s.odMenu&&!s.playing&&
      !s.syncing&&!s.respawn&&!s.pendingReset&&!s.padBoard&&!s.padCommand&&!s.touch.kitChoice&&!currentLayout().includes(rampKey)){
    s.touch.ramp=true;s.touch.kitChoice="ramp";
   }
   return false;
  }
  s.wantBindings=false;
  if(s.armory||s.playing||s.scout||s.game===3||pointer.touch)return false;
  if(!ui)ui=create();
  draft=currentLayout();sensitivity=speed(a.layout);toggle=toggleGrapple();automatic=autoSprint();page=0;clear();
  // Let the existing recovery remount a sheet retired while closed.
  s.help=s.bindingOpen=true;look.locked=false;
  s.squeezed=s.breech=s.onTrigger=false;s.touch.fire=false;
  dress(ui.root,panel);draw();return true;
 }
 look.locked=false;
 editorHint();
 if(a.info?.pressed||a.controls?.pressed){
  if(editing>=0){clear();draw();}
  else dismiss(s,a);
  return true;
 }
 if(editing>=0&&pressed(ui.cancel))clear();
 else if(conflict>=0&&pressed(ui.swap)){
  const key=draft[editing];draft[editing]=draft[conflict];draft[conflict]=key;
  clear("Keys swapped. Apply to save.");
 }else if(editing<0&&pressed(ui.discard)){dismiss(s,a);return true;}
 else if(editing<0&&pressed(ui.apply)){
  if(saveLayout(a.layout,draft)){
   a.layout[58]=(+toggle)|(+automatic<<1);a.layout[59]=255-a.layout[58];
   a.layout[60]=sensitivity;a.layout[61]=255-sensitivity;
   refreshLayout(a.layout);aimSpeed(look,a.layout);dismiss(s,a);
   s.notice="Controls saved";s.until=(typeof time!=="undefined"?time.now:0)+1.2;
   return true;
  }
  clear("Controls unavailable. Rejoin to try again.");
 }else if(editing<0&&pressed(ui.reset)){
  draft=defaultLayout();sensitivity=10;toggle=automatic=false;clear("Defaults restored. Apply to save.");
 }else if(editing<0&&page===0&&pressed(ui.preset)){
  editing=0;choose(quick);
 }else if(page===0&&pressed(ui.mode)){
  toggle=!toggle;
  clear(toggle?"Tap to grapple, tap again to launch. Keep holding for sling rides.":"Hold to grapple. Release to launch.");
 }else if(page===0&&pressed(ui.sprint)){
  automatic=!automatic;
  clear(automatic?"Run and swim faster by default. Hold "+keyFor("run")+" to slow down.":"Hold "+keyFor("run")+" to sprint or swim faster.");
 }else if(page===4&&(pressed(ui.minus)||pressed(ui.plus)||pressed(ui.value))){
  sensitivity=pressed(ui.value)?10:Math.min(20,Math.max(3,sensitivity+(pressed(ui.plus)?1:-1)));
  clear("Apply to keep this speed. Select the percentage to reset it.");
 }else{
  const next=ui.tabs.findIndex(t=>pressed(t));
  const tile=ui.tiles.findIndex(t=>pressed(t.root));
  if(next>=0){page=next;clear();}
  else if(tile>=0&&10*page+tile<actions.length){
   clear();editing=10*page+tile;message="Press a key or side mouse button for "+actionName(editing)+".";
  }else if(editing>=0){
   const k=keys.findIndex(q=>a[q[0]]?.pressed);
   if(k>=0)choose(k);
   else if(a.fireAux?.pressed||a.altAux?.pressed||a.hookAux?.pressed||a.lowerAux?.pressed||a.stuntsAux?.pressed){
    message="That shortcut stays fixed. Try a letter, number or side mouse button.";dirty=true;
   }
  }
 }
 if(dirty)draw();
 return true;
}
