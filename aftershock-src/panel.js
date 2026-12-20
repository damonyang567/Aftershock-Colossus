import {storyHud} from './story/entry.js';
import {xr} from './games/headset.js';
import {headsetHud} from './games/headsetHud.js';
import {quickHud,aimHint,verbs} from './games/quickHud.js';
import {toolKeys} from './games/loadout.js';
import {pad,glyph,touchLayout} from './games/pad.js';
import {padHud} from './games/padHud.js';
import {controllerHint} from './games/controllerHint.js';
import {gravityReport} from './games/fieldKit.js';
import {panelButtons,overlayShown,checkKit,kitPicture,staleCoastPick} from './games/padMenu.js';
import {dress,write,paced,settle} from './games/kept.js';
import {retireClick,keyHints,keyLabel,keyRevision,rampShortcut,toggleGrapple,autoSprint,slingLoad,changingPack,rejectLift,winchWait,reelWait,canClearPortals,closingPortals,portalHint,detonating,chargeTarget} from "./games/bindings.js";
import {controlPill} from "./games/controls.js";
import {currentLauncher,hasOptions} from './games/arsenal.js';
import {assembly} from "./games/assembly.js";
import {countFrame} from "./games/vitals.js";
import {modeFor} from "./games/entry.js";
import {clockText,standings,roundMap,roundSeconds,nameOf,brow,rail,thumbs,commas} from "./games/rounds.js";
import {roofDial} from './games/roofDial.js';
import {flashDial} from './games/flashDial.js';
import {raidDial} from './games/raidDial.js';
import {wingDial} from './games/wingDial.js';
import {listStunts} from './games/listStunts.js';
import {pictureCrane} from './games/derrickView.js';
import {derrickDial} from './games/derrickDial.js';
import {pictureRace} from './games/chase.js';
import {speedo} from './games/speedo.js';
import {glassPanel} from './games/flightDial.js';
import {circuitPanel} from './games/circuit.js';
import {contract,rigHint} from './games/contract.js';
import {mission} from './games/mission.js';
import {tray} from './games/tray.js';
import {state as s} from './state.js';
import {matter as swatches} from './solid/matter.js';
import {mine,airborne,trainUse} from './games/triggers.js';
import {tutorialHud} from './first/hud.js';
import {zombies} from './outbreak/enter.js';
import {speedrunHud} from './games/speedrun.js';
import {speedrunChime} from './audio.js';
const names=["Rocket","Cutter","Torch","Vortex","Charge","Build","Strike","Sledge","Cannon","Sling","Winch","Portal gun","Gravity gun"];
const hotkey=i=>keyLabel(toolKeys[i]);
let capRevision=-1;
const caps=[];
function cap(label,style,action){const node=el(label,style);caps.push({node,label,action});return node;}
const modes=["Impact rocket","Through cut","Tesla flamethrower","Gravity well","Remote explosive","Material brush","Orbital strike","Sledgehammer","Penetrator","Gravity sling","Cable winch","Portal gun","Gravity gun"];
const labels=["Double-tap Jump to fire underfoot. Steer toward a roof.","Hold to cut through a stack of materials.","Roaring pressurized flame jet. Char, shatter glass, ignite fuel & burn structures.","Draw loose pieces in and throw them out.","Stick a charge to a wall, car or train. E fires your charges.","Add material. E cycles it and right-click cuts it.","Call down a strike on a distant target.","Break or knock away material within 3 m.","Fire a fast, heavy shot through a wall.","Hold Z for a car or click and hold to lift anything. Tap E to arm.","Pin two surfaces. E holds or reels. Right-click cuts.","Click for cyan, right-click for coral. Walk or shoot through. E clears.","Right-click to grab or drop. E changes reach. Click to blast."];
const gold="#ffbf58",milk="#fff8e8",dark="#121821",ghost="#d3d9e1";
const abs="position:absolute;pointer-events:none;";
const txt="color:white;text-shadow:0 2px 4px #111a23b0;";
const flex="display:flex;align-items:center;";
const middle=flex+"justify-content:center;";
function el(text,style,children=[],press=false){
 const o={style};if(text)o.text=text;if(children.length)o.children=children;if(press)o.press={};
 return spawn(o);
}
function stamp(text,px=13,color=milk){return el(text,"font:700 "+px+"px monospace;color:"+color+";letter-spacing:1px;");}
function key(label){return cap(label,middle+"min-width:20px;height:20px;padding:0 5px;border:1px solid #fff8e891;border-radius:4px;font:700 12px monospace;color:white;background:#17212bb3;");}
function cue(k,t){return el("",flex+"gap:6px;",[key(k),el(t,txt+"font:600 14px sans-serif;")]);}
function bar(w,h,c){return el("","width:"+w+"px;height:"+h+"px;background:"+c+";");}
const peaks=[7,15,26,11,18,7],signal=peaks.map(h=>bar(3,h,gold));
const mark=el("","display:flex;align-items:center;gap:3px;height:28px;",signal);
const waiting=el("",abs+"top:calc(50% + 38px);left:0;right:0;text-align:center;font:500 13px sans-serif;letter-spacing:.25px;color:#bdcbd6;");
const backdrop=abs+"inset:0;"+middle+"gap:13px;background:radial-gradient(ellipse at 50% 100%,#2a4051,#101924 70%);";
const loading=el("",backdrop,[mark,el("AFTERSHOCK","font:900 clamp(16px,5.8vw,27px) sans-serif;color:white;white-space:nowrap;letter-spacing:clamp(2px,.85vw,4px);text-shadow:0 1px 6px #0004;"),waiting]);
let wave=-1;
function arrival(show,phone){
 dress(loading,show?backdrop:"display:none;");
 if(!show){wave=-1;return;}
 const ms=Date.now(),beat=Math.floor(ms/91);
 if(beat===wave)return;
 wave=beat;
 // The seismograph moves with real time, even on a paused room clock.
 for(let i=0;i<signal.length;i++){
  const pulse=(beat-2*i)%21;
  const height=peaks[i]+(pulse<5?[3,8,5,2,1][pulse]:0);
  dress(signal[i],"width:3px;height:"+height+"px;background:"+gold+";");
 }
 const age=!s.entering||(s.game!==2&&s.game!==4&&s.game!==5&&s.game!==102)||s.curtain.begin<0?0:Math.max(0,ms-s.curtain.begin);
 if(s.lesson){write(waiting,"FIRST IMPACT    /    EIGHTH AVENUE");return;}
 if(s.zombies){write(waiting,(s.game===5?"CAPSIZE":"MERIDIAN")+"    /    ZOMBIES");return;}
 if(s.speedrun&&(s.pendingReset||s.syncing)){
  write(waiting,s.pendingReset?"Restarting speedrun…":"Syncing speedrun    ·    "+(s.join?.percent||0)+"%");return;
 }
 if(xr.active&&(xr.gestures||xr.controls)){
  const place=s.game===102?"MIAMI":s.game===5?"CAPSIZE":s.game===4?"RIPTIDE":"MERIDIAN";
  const tip=xr.gestures?"Look and pinch to fire":xr.partial?"Trigger to fire":"Right trigger to fire";
  write(waiting,age<1600?"":age>30000?"Still preparing "+place+"…":place+"    /    "+tip);
  return;
 }
 const waitingLabel=age<1600?"":s.game===102?(phone?"MIAMI    ·    Tap City guide to explore":"MIAMI    /    Enter   City guide     Shift + M   New districts"):s.game===5?(phone?"ODYSSEY    ·    Tap Decks to explore":"ODYSSEY    /    H   Decks     M   Next view"):s.game===4?(phone?"Field kit   ·   Breach dam":"RIPTIDE    /    Shift + K   Breach dam     M   Views"):age>30000?"Still preparing the city…":phone?"Double-tap Jump to rocket jump":(age<7200?"Double-tap Space to rocket jump":"Hold Shift + K to level the district");
 write(waiting,pad.active&&age>=1600?glyph('Right')+(s.game===5?'  Decks':s.game===4?'  Boat':s.game===102?'  Next view':'  Stunts')+'     '+glyph('Down')+'  Field kit':phone?waitingLabel:keyHints(waitingLabel));
}
const select=el("1",middle+"font:700 13px monospace;background:"+gold+";color:"+dark+";min-width:23px;padding:0 5px;white-space:nowrap;height:23px;border-radius:4px;");
const nextLauncher=el(" ","display:none;",[],true);
const name=el("Rocket",txt+"font:700 19px sans-serif;");
const replayKey=key("R"),replayName=el("Replay",txt+"font:600 14px sans-serif;");
const replayCue=el("",flex+"gap:6px;",[replayKey,replayName]);
const cityCue=cue("Enter","Stunts"),miamiCue=cue("M","Next view");
const cues=el("",flex+"gap:13px;",[cityCue,miamiCue,cue("1","Rocket"),cue("P","Portals"),cue("G","Gravity"),cue("B","Dozer"),cue("V","Grapple"),cue("K","Blast"),replayCue,cue("H","Help")]);
const tideCues=el("","display:none;",[cue("Shift + K","Breach dam"),cue("M","Views"),cue("J","Boat"),cue("F","Fly"),cue("V","Grapple"),cue("H","Help")]);
const status=el("",txt+"font:600 14px sans-serif;");
const slots=names.slice(0,9).map((n,i)=>el("",middle+"gap:5px;",[cap(hotkey(i),"font:600 10px monospace;color:inherit;",toolKeys[i]),el(n,"font:600 12px sans-serif;color:inherit;")]));
const belt=el("",flex+"gap:1px;background:#101419b8;border-radius:8px;padding:4px;",slots);
const equip=el("",flex+"gap:10px;",[select,name]);
const stack=el("","display:flex;flex-direction:column;align-items:center;gap:9px;",[equip,status,cues,tideCues,belt]);
const dock=el("","",[stack]);
// Dots leave the surface under the sight visible even on displays
// without CSS masks. Build each of the 17 charge states only once.
const novaDial=el("","display:none;");
const novaArc=[];
for(let step=0;step<=16;step++){
 const dots=[];
 for(let i=0;i<16;i++){
  const rad=i*Math.PI/8;
  const at=Math.round(21*Math.sin(rad))+"px "+Math.round(-21*Math.cos(rad))+"px ";
  dots.push(at+"0 "+(i<step?(step>11?"#8affff":"#d8a4ff"):"#302446aa"));
  dots.push(at+"2px 1px #0d032790");
 }
 novaArc.push(abs+"left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;box-shadow:"+dots.join(",")+";");
}
const novaLabel=el("","display:none;");
const reticle=[];
for(let i=0;i<4;i++)reticle.push(el("",""));
const dot=el("",abs+"top:50%;left:50%;width:4px;height:4px;margin:-2px;background:white;box-shadow:0 1px 2px #000a;border-radius:50%;");
const read=el("","");
const toast=el("","");

const flag=el("","");
const data=el("","");
const intro=el("","");
const film=el("","");
const progress=el("","");
const meter=el("", "display:none;",[progress]);

const editKeys=el("EDIT KEYS",middle+"pointer-events:auto;height:40px;padding:0 10px;border-radius:5px;background:#ffbf5822;font:700 13px monospace;color:"+gold+";",[],true);
const close=el("CLOSE",middle+"pointer-events:auto;height:40px;width:82px;background:#ffffff13;border-radius:5px;font:700 13px monospace;color:#fff;",[],true);
panelButtons.help=[editKeys,close];
const mapNotes=[];
let tideHelp=false,miamiHelp=false,speedHelp=false;
function mapNote(city,tide,style,miami=city){
 const node=el(city,style);
 mapNotes.push({node,city,tide,style,miami});
 return node;
}
function row(i){
 return el("",flex+"gap:10px;min-height:25px;",[
  cap(hotkey(i),middle+"font:700 14px monospace;color:"+gold+";background:#ffbf5818;min-width:24px;height:24px;",toolKeys[i]),
  el(names[i],"font:800 13px sans-serif;color:white;width:105px;"),
  mapNote(labels[i],i===4?"Stick charges to a surface. E fires your charges.":i===9?"Click and hold to lift debris. Tap E to arm.":labels[i],"font:500 14px sans-serif;color:"+ghost+";flex:1;",i===4?"Stick charges to a surface or vehicle. E fires your charges.":labels[i])]);
}
const controls=el("",abs+"inset:0;"+middle+"background:#0c141e8c;",[
 el("","display:flex;flex-direction:column;gap:clamp(3px,1vh,8px);width:min(605px,94vw);max-height:96vh;overflow:auto;pointer-events:auto;background:#101821f7;border-radius:8px;padding:22px;border-top:3px solid "+gold+";",[
  el("",flex+"justify-content:space-between;margin-bottom:8px;",[
   el("",flex+"gap:10px;",[stamp("AFTERSHOCK",16,gold),stamp(" /  FIELD KIT",13,milk)]),editKeys,close]),
  ...names.map((a,i)=>row(i)),
  bar(200,1,"#ffffff35"),
  mapNote("E   Start the job with the rocket equipped       −   Job tracker", "RIPTIDE    /    Shift + K   Breach the dam     M   Cycle views", "font:700 14px sans-serif;color:"+gold+";", "MIAMI    /    Enter   City guide     Shift + M   New districts     M   Next view     L   Sky Pool"),
  cap("Double Space   Rocket jump     V   Grapple     A / D   Swing     Release   Launch", "font:600 14px sans-serif;color:"+milk+";"),
  mapNote("B   Bulldozer     E   Drive any vehicle     ` / B   Stunt ramp     Space   Brake", "E   Drive any vehicle     B / `   Stunt ramp     Space   Brake", "font:700 14px sans-serif;color:"+gold+";", "B   Bulldozer     E   Drive or exit     B   Ramp while driving a car     Space   Brake"),
  mapNote("Hold Z   Lift     E   Arm     Shift + Z   Motorcade     Hold V through the throw   Hitch", "Z   Sling     Hold click   Lift     E   Arm     Release   Throw", "font:500 14px sans-serif;color:"+milk+";"),
  cap("Winch    Shift + E   Feed cable     Shift + right-click   Cut all", "font:500 14px sans-serif;color:"+milk+";"),
  mapNote("WASD   Move    Shift   Sprint    Space   Jump    X   Unstick","WASD   Swim    C   Dive    Space   Surface or jump    J   Speedboat", "font:500 14px sans-serif;color:"+milk+";"),
  cap("Click / =   Fire      Q / wheel   Switch      Right-click   Aim / drop", "font:500 14px sans-serif;color:"+milk+";"),
  cap("F   Fly      C / Ctrl   Crouch / down      T   Slow motion      F4   Stats      N   Round time", "font:500 14px sans-serif;color:"+milk+";"),
  mapNote("Enter   Stunts     K   Blast     Hold Shift + K   The Big One     R   Replay     L   Tower", "R   Replay     O   Weather     ;   Loads     Backslash   Hide HUD", "font:500 14px sans-serif;color:"+gold+";", "K   Column charges     R   Replay     O   Weather     ;   Loads     Backslash   Hide HUD"),
  mapNote("Longshot    Shift + 1   Fly a rocket     F   Camera     WASD   Steer     Click   Detonate", "", "font:600 14px sans-serif;color:"+milk+";"),
  mapNote("Deadweight    Shift + L   Crane     Click   Swing     Click on impact     F   Camera", "", "font:600 14px sans-serif;color:"+milk+";", ""),
  mapNote("Redline    Shift + U   Rocket car     W   Go     Click   Launch     F   Camera     E   Exit", "", "font:600 14px sans-serif;color:"+milk+";", ""),
  mapNote("Air Mail    Q   Find a car     Right-click   Lift / drop     E   Eject", "", "font:600 14px sans-serif;color:"+milk+";", ""),
  mapNote("U   Train    M   View    I   Deli    O   Weather   Shift + O   Storm    Y   Fossil    ;   Loads    \\   Hide    Hold X   Reset", "", "font:500 14px sans-serif;color:"+milk+";", "")
 ])]);
// Phone controls leave room at the bottom left for Spawn's stick.
// The kit puts the remaining actions within reach in either orientation.
const cityCommands=new Set(["bulldozer","other","tower","train","contract","guided","race","crane"]);
const unavailableInMiami=new Set(["other","train","contract","race","crane","hijack","block"]);
const phoneCommands=[
 ["other","Fossil dig"],["demo","Demolish"],["replay","Replay"],["night","Round time"],["slow","Slow time"],
 ["site","Next view"],["metro","New districts"],["restore","Unstick me"],["inspect","Loads"],["hijack","Air Mail"],
 ["tower","Tower"],["back","Close"],["stats","Stats"],["cloud","Sun"],["train","Money train"],["contract","The heist"],["winch","Winch"],["block","The Big One"],["guided","Longshot"],["race","Redline"],["crane","Deadweight"],["portals","Portal gun"],["gravity","Gravity gun"],["bulldozer","Bulldozer"],["sling","Gravity sling"],["ramp","Stunt ramp"],["fly","Fly"],["cityGuide","City guide"]
];
// This tree belongs to touch input alone. In particular, a desktop
// player need not create or rewrite a phone sheet every frame.
function makeKit(){
 const mobileKit=el("","display:none;",[],true);
 const mobileTitle=stamp("FIELD KIT",16,gold);
 const mobileButtons=[];
 for(const [which,caption] of phoneCommands){
  const button=el(caption,"",[],true);
  mobileButtons.push({which,button,caption});
 }
 function phoneRow(i){
  const row=[mobileButtons[i].button,mobileButtons[i+1].button];
  // Miami has no fossil command. Put its guide in the free seat
  // without changing the established order on any other map.
  if(i===0)row.unshift(mobileButtons.at(-1).button);
  return el("",flex+"gap:8px;",row);
 }
 const sheetRows=el("","",[24,22,20,14,18,8,12,2,4,6,0,16].map(phoneRow));
 const sheet=el("",abs+"display:none;",[
  el("","display:flex;flex-direction:column;padding:12px;gap:6px;max-height:96vh;overflow:auto;pointer-events:auto;border-radius:9px;background:#101821f7;border-top:2px solid "+gold+";",[
   el("",flex+"justify-content:space-between;",[mobileTitle,mobileButtons[11].button,mobileButtons[10].button]),sheetRows
  ])
 ]);
 return {mobileKit,mobileButtons,sheetRows,sheet,open:false,shown:false};
}
let kit=null;
function kitPress(button){
 const input=button.press;
 if(!input)throw new RangeError("Field kit input retired");
 return input.pressed;
}
function fieldKit(hand,touchHelp,tide,wide,under){
 if(!hand&&!touchHelp&&!kit?.shown)return;
 try{
  if(!kit)kit=makeKit();
  kit.shown=!!(hand||touchHelp);
  drawKit(hand,touchHelp,tide,wide,under);
 }catch(error){
  if(error?.message!=="Field kit input retired"&&!String(error).includes("thing has ended"))throw error;
  // A live edit can retire an input separately from its box. Drop
  // this frame's touch, and rebuild only if the kit is needed again.
  if(kit)for(const view of [kit.mobileKit,kit.sheet]){try{destroy(view);}catch{}}
  kit=null;
 }
}
function drawKit(hand,touchHelp,tide,wide,under){
 const {mobileKit,mobileButtons,sheetRows,sheet}=kit;
 const opening=hand&&kitPress(mobileKit);
 if(opening){
  hand=false;s.help=touchHelp=true;overlayShown(s,'help',true);
 }
 write(mobileKit,hand?"☰   FIELD KIT":"");
 dress(mobileKit,hand?"position:absolute;top:calc(env(safe-area-inset-top) + "+under+"px);left:17px;pointer-events:auto;"+middle+"background:#111d2cba;color:#fff;font:800 13px sans-serif;width:124px;height:42px;border-radius:6px;border:1px solid #fff7;":"display:none;pointer-events:none;");
 if(!touchHelp){
  if(kit.open)dress(sheet,"display:none;pointer-events:none;");
  kit.open=false;return;
 }
 const prior=kit.open&&kit.picture;
 const miami=s.game===102;
 kit.picture=tide||miami?kitPicture(s,'kit'):null;
 kit.open=true;
 dress(sheetRows,"display:flex;flex-wrap:wrap;gap:8px;width:"+(wide?560:276)+"px;");
 const kitHeight=most=>Math.min(most,Math.max(24,Math.floor((canvas.height-(wide?121:171))/(wide?6:11))));
 dress(sheet,abs+"inset:0;z-index:4000;padding-right:"+rail()+"px;background:#071526b0;"+middle);
 for(const item of mobileButtons){
  const {which,button,caption}=item;
  if(which==="cityGuide"&&(!miami||s.driving||s.onboard||s.tractor||s.carrying)||which==="metro"&&!miami||tide&&cityCommands.has(which)||miami&&(unavailableInMiami.has(which)||
   s.driving&&(which==="bulldozer"||which==="guided"||which==="site"||which==="metro"||which==="tower"||which==="ramp"))){dress(button,"display:none;");write(button,"");continue;}
  const hot=which==="contract"&&!s.status?.job;
  dress(button,"pointer-events:auto;"+middle+"height:"+kitHeight(50)+"px;width:134px;background:"+(hot?gold:"#fff2")+";font:800 15px sans-serif;color:"+(hot?dark:milk)+";border-radius:5px;");
  if(which==="stats"||which==="back")dress(button,"pointer-events:auto;"+middle+"height:32px;width:72px;background:#fff2;font:700 13px sans-serif;color:"+milk+";border-radius:5px;");
  if(which==="block"||which==="guided")dress(button,"pointer-events:auto;"+middle+"width:134px;height:"+kitHeight(44)+"px;font:800 15px sans-serif;border-radius:5px;background:#a23922;color:#fff;");
  if(which==="race"||which==="crane")dress(button,"pointer-events:auto;"+middle+"width:134px;height:"+kitHeight(44)+"px;font:800 15px sans-serif;background:#b43e22;color:white;border-radius:5px;");
  const local=miami&&(which==="tower"?"Sky Pool":which==="bulldozer"?
   s.tractor?"Drop & drive":kit.picture.bulldozer!=null?"Return to dozer":"Bulldozer":"");
  write(button,local||(tide&&which==="hijack"?(s.marinaRide?"Return ashore":s.tractor?"Drop & board":"Speedboat"):tide&&which==="block"?"Breach dam":which==="contract"&&s.status?.job?(s.jobFocus?"Hide tracker":s.status.job.phase==="won"||s.status.job.phase==="lost"?"Job result":"Track safe"):which==="cloud"?(s.storm?"Clear skies":s.brokenSky?"Overcast":s.overcast?"Storm":"Mixed"):which==="slow"&&s.slow?"Real time":which==="site"?"Next view":caption));
  if(!opening&&kitPress(button)){
   s.help=kit.open=false;dress(sheet,"display:none;pointer-events:none;");
   if(which==="inspect")s.scan=!s.scan;
   else if(which==="stats")s.showStats=!s.showStats;
   else if(which!=="back"){
    // If a late grant is already ours, let the driver attach to it.
    // Sending a second Bulldozer press would immediately exit the seat.
    if(miami&&which==="bulldozer"&&kit.picture.bulldozer!=null)return;
    s.touch[which]=true;s.touch.kitChoice=which;
    if((tide||prior)&&(which==="site"||which==="metro"||which==="block"||which==="hijack"||miami&&(which==="tower"||which==="bulldozer"))){
     s.touch.coastPicture=prior||{stale:true};
     staleCoastPick(s);
    }
    return;
   }
   overlayShown(s,'help',false);
   return;
  }
 }
}
const backLive=el("","display:none;",[],true);
panelButtons.live=backLive;
const touchButtons={},captions={};
let shownRamp=null;
for(const item of [["fire","FIRE"],["volley","CARS"],["jump","↑"],["lower","↓"],["fly","FLY"],["next","NEXT"],["use","USE"],["erase","CUT"],["cut","CUT"],["hook","HOOK"]]){
 captions[item[0]]=item[1];touchButtons[item[0]]=el("","display:none;pointer-events:none;",[],true);
}
let inward=0;
const hiddenHolds={};
let boostHeld=false,thumbTool=-1,thumbFlight=false,thumbDistrict=false;
// A stationary press on a thumb control has no pointer.down edge.
// Check the visible boxes only when a pad is competing for the frame.
panelButtons.thumbPress=()=>{
 if(kit?.shown){
  if(kit.open)return kit.mobileButtons.some(q=>q.button.press?.pressed&&q.button.text);
  if(kit.mobileKit.press?.pressed)return true;
 }
 if(nextLauncher.press?.pressed)return true;
 for(const key in touchButtons){
  const b=touchButtons[key];
  if(b.press?.pressed&&b.text)return true;
 }
 return false;
};
function touchButton(label,x,y,size,show,bright=false,quick=false){
 const b=touchButtons[label];
 if(!captions[label])show=false;
 // A press belongs to the caption that was on screen. An arriving
 // pickup must not turn a resting thumb on WAIT into a throw.
 const grip=(s.tool===12||thumbTool===12)&&(label==="fire"||label==="cut");
 const hoist=s.onboard&&label==="hook";
 const toolKey=label==="fire"?1:label==="cut"||label==="erase"?2:label==="use"?4:0;
 const onFoot=!s.onboard&&!s.driving&&!s.odRide&&!s.marinaRide&&!s.racing&&!s.breaker&&!s.guiding&&!s.airshow&&!s.wing;
 const targeted=onFoot&&(s.tool===5||s.tool===10||s.tool===11||s.tool<10&&label==="use")&&toolKey;
 // Detonate owns both thumbs through release, even when the group
 // changes under the press. Never cut short a Sling hold to do this.
 const blast=onFoot&&!s.carrying&&(label==="fire"||label==="volley")&&s.tool<10&&s.tool!==5&&
  touchButtons.use.text&&touchButtons.use.press.pressed&&(s.tool===4||chargeTarget()||s.touch.targetChange&4);
 // Resolve the whole chord before discarding a stale thumb press.
 // A rejected Cut cannot become Reel, or a tap on WAIT a new dart.
 const winch=targeted&&s.tool===10&&(label!=="cut"&&touchButtons.cut.press.pressed||
  label==="fire"&&touchButtons.use.press.pressed);
 // Keep the second dart's camera hold separate from the next shot.
 if(label==="fire"&&s.touch.followSafe)s.touch.followSafe=!!(show&&onFoot&&s.tool===10&&b.press.held&&!b.press.pressed);
 // Longshot and Fall Line borrow street controls for flight.
 // A thumb on the old caption must not press a newly visible control.
 const flight=s.wing||!!s.guiding;
 const race=s.racing||panelButtons.race;
 const crane=s.breaker||panelButtons.crane;
 // An armed FIRE is a fresh press on the countdown. A changed
 // Gravity pickup or Winch pin underneath it is not the target.
 const waiting=thumbDistrict||s.cityConfirm?thumbDistrict!==!!s.cityConfirm||!b.press.pressed:
  crane&&(!s.breaker||!panelButtons.crane||b.text!==captions[label]||
  s.touch.craneChange&&(label==="jump"||label==="lower")||
  label==="fire"&&(!b.press.pressed||touchButtons.fly.press.pressed||touchButtons.jump.press.pressed||touchButtons.lower.press.pressed))||
  race&&(!s.racing||!panelButtons.race||b.text!==captions[label]&&!(b.text==="QUEUE"&&captions[label]==="BLOW")||
  label==="fire"&&(!b.press.pressed||touchButtons.fly.press.pressed||touchButtons.jump.press.pressed))||
  thumbFlight!==flight||flight&&(!b.text||b.text!==captions[label])||
  s.wing&&label==="fire"&&b.press.held&&!b.press.pressed&&!s.touch.fire||
  blast||winch||onFoot&&s.tool===9&&(s.touch.targetChange&1)&&(label==="fire"||label==="volley")||
  onFoot&&thumbTool!==s.tool&&(toolKey||label==="volley")||
  label==="use"&&b.text==="WAIT"&&captions.use==="EXIT"||
  label==="use"&&(s.game===4||s.game===5)&&b.text==="EXIT"&&captions.use!=="EXIT"||
  targeted&&s.tool===11&&toolKey!==4&&touchButtons.use.press.pressed||
  targeted&&(captions[label]==="WAIT"||s.touch.targetChange&targeted||b.text==="WAIT")||
  hoist&&(captions.hook==="WAIT"||s.touch.hoistChange||b.text!==captions.hook)||
  grip&&(captions[label]==="WAIT"||s.touch.gripChange||b.text!==captions[label]||
  touchButtons.next.text&&touchButtons.next.press.pressed);
 write(b,show?captions[label]:"",true);
 if(quick&&show){
  const primary=label==="fire",shore=s.game===102;
  const fill=shore?(primary?"linear-gradient(150deg,#147468f2,#0a423ff2)":"#0b1c23d2"):
   primary?"linear-gradient(120deg,#f04b24,#b6260a)":"#0c0e10cc";
  dress(b,"position:absolute;pointer-events:auto;z-index:36;right:"+(x+inward)+"px;bottom:calc(env(safe-area-inset-bottom) + "+y+"px);width:"+size+"px;height:"+size+"px;border-radius:50%;"+middle+
   "border:"+(primary?shore?"2px solid #8cf4df":"2px solid #ffc7a4":"1px solid #ffffff99")+";color:#fff9f2;font:850 "+(primary?15:captions[label].length>5?10:11)+"px sans-serif;box-shadow:0 2px 8px #0005;background:"+fill+";&:active{filter:brightness(1.28);}");
 }else dress(b,show?"position:absolute;right:"+(x+inward)+"px;bottom:calc(env(safe-area-inset-bottom) + "+y+"px);width:"+size+"px;height:"+size+"px;border-radius:50%;"+middle+"border:1px solid #fffc;color:"+(bright?dark:"white")+";font:800 "+(label==="jump"&&captions.jump.length>1?11:label==="jump"||label==="lower"?24:13)+"px sans-serif;background:"+(bright?"#ffbf58ec":"#101a29aa")+";&:active{background:#fff;color:#142130;}":"display:none;");
 // A thumb can stay down across an overlay or a controller handoff.
 // Require a fresh press when its action becomes visible again.
 hiddenHolds[label]=!show||waiting||s.touch.liftChange&&label==="use"||s.touch.respawn||s.touch.seatChange&&(label==="fire"||label==="hook")||
  hiddenHolds[label]&&b.press.held&&!b.press.pressed;
 if(hiddenHolds[label]){s.touch[label]=false;return;}
 if(b.press.pressed)panelButtons.thumbQueued=true;
 s.touch[label]=show&&(label==="fire"||label==="erase"||hoist?b.press.pressed||b.press.held:label==="jump"||label==="volley"||label==="hook"||label==="reset"||label==="lower"?b.press.held:b.press.pressed);
}
let leapt=false,swung=false,lastTool=-1,lastCount=0,opened=-1,scoreAt=-1;
const clockLine=el(" ",""),scoreLine=el(" ",""),roundBar=el("","display:none;",[clockLine,scoreLine]);
let lastBoard="";
// A narrow glass reads two things at arm's length: the time with your
// own score, and who leads. A wide one also has the room and its best.
function showRound(visible,small){
 const now=s.roundTime??time.now,stats=s.liveStats||s.stats;
 const key=visible?[Math.floor(now),stats?.removed,s.resetTick,s.owner,small].join("/"):"off";
 if(key===lastBoard)return;
 lastBoard=key;
 if(!visible){dress(roundBar,"display:none;");return;}
 const r=standings(stats),you="YOU "+commas(Math.round((stats?.scores?.[s.owner]||0)/512));
 const lead=modeFor(room.name)==="solo"?(s.roomBest?"HIGH SCORE  "+commas(s.roomBest):"BRING IT ALL DOWN"):!r.high?"MOST DAMAGE WINS":r.leader===s.owner&&small?"YOU LEAD":"LEADS  "+(r.leader===s.owner?"YOU":r.leader?nameOf(s,r.leader):"TIE")+"  "+commas(r.high);
 write(clockLine,clockText(now)+"   "+(small?you:lead));
 write(scoreLine,small?lead:you+"   ROOM "+commas(r.total)+"   BEST "+commas(Math.max(s.roomBest||0,r.high)));
 const line=px=>"color:#fff5de;white-space:pre;font:700 "+px+"px/1.4 monospace;";
 dress(clockLine,line(small?18:13));dress(scoreLine,line(13));
 dress(roundBar,abs+"left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 8px);background:#081019df;border-bottom:2px solid "+(now%roundSeconds>=roundSeconds-30?"#ff6545":gold)+";padding:4px 12px;border-radius:5px;display:flex;flex-direction:column;align-items:center;");
}
const roundMenu=el("MENU","display:none;",[],true);
let menuLayout=-1;
function menuPill(quick){
 if(quick){
  if(menuLayout!==-1){dress(roundMenu,"display:none;pointer-events:none;");menuLayout=-1;}
  return;
 }
 const show=s.opted&&s.landingRoom&&roundMap(s.game)&&!s.story&&!s.lesson&&!s.zombies&&!pad.active&&!s.padPanel&&s.ready&&
  !s.hidden&&!s.lobby&&!s.entering&&!s.loading&&!s.syncing&&!s.pendingReset&&!s.respawn&&!s.playing&&
  !s.bindingOpen&&!s.help&&!s.scout&&!s.armory&&!s.odMenu;
 const touch=pointer.touch,narrow=canvas.width<700;
 const layout=show?(touch?2:0)+(narrow?1:0)+(s.game===5?4:0)+(s.speedrun?8:0):-1;
 if(layout===menuLayout&&panelButtons.roundMenu===(show?roundMenu:null))return;
 menuLayout=layout;panelButtons.roundMenu=show?roundMenu:null;
 if(!show){dress(roundMenu,"display:none;pointer-events:none;");return;}
 // Leave the score above the phone button and the Armory just below.
 const top=s.speedrun&&narrow?10:touch?(s.game===5||!narrow?10:63):narrow?63:87;
 const right=!touch&&narrow&&!s.speedrun?124:14;
 write(roundMenu,touch?"MENU":"MENU   Esc");
 dress(roundMenu,"position:absolute;top:calc(env(safe-area-inset-top,0px) + "+top+"px);right:calc(env(safe-area-inset-right,0px) + "+right+"px);"+middle+
  "width:"+(touch?78:100)+"px;height:"+(touch?48:30)+"px;pointer-events:auto;cursor:pointer;border-radius:5px;border:1px solid #ffffff61;background:#0b1625df;color:#fff8e9;font:800 "+(touch?13:12)+"px monospace;white-space:pre;&:hover{background:#34485e;}&:active{background:#445872;}");
}
// Retire the ordinary controls once, including boxes which may still be
// visible after a live room change. Keep the lobby and loading curtain.
let survival=false;
function survivalPanel(){
 const phone=touchLayout(),ready=s.ready&&!s.entering&&!s.loading&&!s.lobby;
 if(!survival){
  survival=true;thumbDistrict=false;panelButtons.districtCancel=null;
  for(const view of [dock,nextLauncher,controls,backLive,film,meter,novaDial,novaLabel,dot,read,toast,flag,data,intro,...reticle,...Object.values(touchButtons)])dress(view,"display:none;");
  showRound(false,false);controlPill(false);tray();fieldKit(false,false,false,false,0);
  wingDial(null);glassPanel(false);circuitPanel(false);contract(false);mission(false);
  speedo(null,false);derrickDial(null,false);listStunts(false,phone,0);
  roofDial(null,phone);flashDial(null,phone);raidDial(null,phone);
 }
 const walks=ready&&(s.story?s.story.phase==='playing':s.lesson?!s.lesson.sheet:!s.zExit&&s.outbreak?.phase!=="lost");
 for(const c of having("input/control")){
  const ring=c["input/control"];
  if(ring.radius>0!==walks)ring.radius=-ring.radius;
 }
 arrival(!s.lobby&&!ready,phone);
 if(s.story){settle();zombies()?.outbreakHud(s,false,false);storyHud(s,ready);return;}
 if(s.lesson){settle();zombies()?.outbreakHud(s,false,false);tutorialHud(s,ready);return;}
 paced(()=>zombies()?.outbreakHud(s,ready,phone));
}
export function step(){
 panelButtons.thumbQueued=false;
 checkKit(s);
 // Stage can start or finish playback between walk and this HUD.
 // Guard the inputs already down when the pictured controls change.
 if(!s.zombies)overlayShown(s,'film',s.playing);
 const awaitingPlayer=assembly(s);
 countFrame(s);padHud(s);headsetHud(s);
 controllerHint(s);
 const quick=quickHud(s,panelButtons);
 menuPill(quick);
 if(!s.lesson)tutorialHud(s,false);
 if(!s.story)storyHud(s,false);
 if(s.story||s.lesson||s.zombies){speedrunHud(s,false,false,false);survivalPanel();return;}
 if(survival){settle();zombies()?.outbreakHud(s,false,false);survival=false;}
 paced(()=>drawStreetPanel(quick,awaitingPlayer));
}
function drawStreetPanel(quick,awaitingPlayer){
 const ship=s.game===5,tide=s.game===4,miami=s.game===102,inWorld=roundMap(s.game)&&!ship;
 const speedKey=!!s.speedrun&&!pad.active;
 if(tideHelp!==tide||miamiHelp!==miami||speedHelp!==speedKey||capRevision!==keyRevision()){
  capRevision=keyRevision();lastTool=-1;
  for(const item of caps){
   const label=toggleGrapple()?item.label.replace("Release   Launch","Tap again   Launch"):item.label;
   write(item.node,item.action?keyLabel(item.action):keyHints(label));
  }
  tideHelp=tide;miamiHelp=miami;speedHelp=speedKey;
  dress(cityCue,miami?"display:none;":flex+"gap:6px;");
  dress(miamiCue,miami?flex+"gap:6px;":"display:none;");
  if(speedKey)write(replayKey,"R");
  write(replayName,speedKey?"Restart":"Replay");
  for(const note of mapNotes){
   const label=tide?note.tide:miami?note.miami:note.city;
   const hint=keyHints(autoSprint()?label.replace("Shift   Sprint","Shift   Walk").replace("WASD   Swim","WASD   Fast swim    Shift   Slow"):label);
   write(note.node,speedKey?hint.replace(keyLabel("replay")+"   Replay","R   Restart"):hint);
   dress(note.node,!label?"display:none;":note.style);
  }
 }
 tray();
 // While a map is arriving, a pinch navigates UI and the gamepad yields.
 // Keep keyboard and touch instructions off the headset during that gap.
 const flatInput=!xr.active&&!pad.active;
 const phone=(quick?quick.phone:pointer.touch)&&flatInput&&!s.padPanel,small=canvas.width<680,wide=canvas.height<470;
 // A touch handoff can happen with a desktop sheet still open. Keep
 // gameplay buttons hidden so a thumb cannot arm them underneath it.
 // A map can draw before the visitor arrives. Keep its controls out of reach.
 const covered=awaitingPlayer||s.bindingOpen||s.armory||s.padPanel||s.openShop;
 // Don't offer the ordinary weapon dock while a speedrun is rebuilding.
 const now=time.now,ready=s.ready&&!s.entering&&!(s.speedrun&&(s.pendingReset||s.syncing));
 const street=!covered&&!s.lobby&&inWorld&&ready&&!s.runaway&&!s.oilRun&&!s.airshow&&!s.wing&&!s.scout&&!s.hidden&&!s.help&&!s.playing&&!s.guiding;
 // Record the displayed overlay before the kit can queue a command.
 // Keep the thumb controls out of both the opening and closing press.
 overlayShown(s,'shop',s.armory);
 overlayShown(s,'keys',s.bindingOpen);
 if(!s.bindingOpen)overlayShown(s,'help',s.help);
 const head=brow()+(wide?13:8),under=head+(wide?47:30);
 fieldKit(!quick&&phone&&street&&!s.cityConfirm,inWorld&&phone&&s.help&&!covered,tide,wide,under);
 const showStunt=ready&&!covered&&!s.lobby&&!s.loading&&!s.syncing&&!s.pendingReset&&
  !s.hidden&&!s.help&&!s.playing&&!s.padPanel;
 const ui=street&&!s.help,hand=phone&&ui&&(!(s.racing||s.breaker)||showStunt);
 const aboard=ship&&!covered&&!s.lobby&&ready&&!s.loading&&!s.hidden&&!s.odMenu&&!s.playing;
 const ride=aboard?s.odRide?.type:null;
 // Spawn's stick stands on the street alone, never on the lobby or the
 // dark before it. Turned over it is drawn nowhere and no thumb reaches
 // it, and turned back it is the size Spawn gave it.
 for(const c of having("input/control")){
  const ring=c["input/control"],walks=ready&&!covered&&!s.help&&!s.lobby&&flatInput&&!s.padPanel&&!(ship&&s.odMenu);
  if(ring.radius>0!==walks)ring.radius=-ring.radius;
 }
 showRound(!s.speedrun&&!s.scout?.miami&&!quick&&!covered&&!s.lobby&&inWorld&&ready&&!s.hidden&&!s.help,small);
 speedrunHud(s,ready,phone,small,speedrunChime);
 const diver=showStunt?s.wing:null;
 wingDial(diver,phone,small,wide);
 const raider=!!s.guiding&&ready&&!covered&&inWorld&&!s.hidden&&!s.help&&!s.playing&&!s.padPanel;
 glassPanel(raider,phone,small,wide);
 const iron=s.breaker&&(s.status?.derrick||s.breaker);
 const crane=iron&&ui&&showStunt?pictureCrane(s.status?.derrick):null;
 const circuit=circuitPanel(ui&&s.game===2&&!iron,phone,wide);
 const tracking=contract((!quick||s.tool===10||s.hookLine)&&ui&&s.game===2&&!iron&&!circuit,phone,small,wide);
 mission((!quick||s.airRun||s.hitch||s.hitchRun)&&ui&&s.game===2&&!s.racing&&!iron&&!circuit&&!tracking,phone,small,wide);
 const racer=s.racing&&(s.status?.road?.run||s.racing);
 const race=racer&&ui&&showStunt?pictureRace(s.status?.road?.run):null;
 speedo(racer,ui&&showStunt,phone,small,wide,race);
 derrickDial(iron,ui&&showStunt,phone,small,wide,crane);
 const playing=s.playing&&!s.hidden;
 listStunts(ui&&(miami?!!quick&&!quick.cab:!quick&&s.game===2),phone,under);
 write(backLive,playing&&phone?"LIVE  ▶":"");
 dress(backLive,playing&&phone?"position:absolute;right:20px;bottom:54px;width:92px;height:50px;border-radius:5px;"+middle+"background:"+gold+";font:800 14px sans-serif;color:#15202a;":"display:none;pointer-events:none;");
 if(playing&&pad.active){
  const [x,y,w,h]=canvas.safeArea,width=Math.min(w,canvas.width-x-rail());
  const controls=s.padFilm?"\n"+glyph("L")+" Move    "+glyph("R")+" Look    "+glyph("LB")+" ↓    "+glyph("RB")+" ↑":"";
  dress(film,abs+"left:"+(x+width/2)+"px;transform:translateX(-50%);bottom:"+(canvas.height-y-h+44)+"px;width:max-content;max-width:"+(width-12)+"px;white-space:pre-wrap;text-align:center;background:#081523ed;color:#fff9ed;padding:7px 12px;border-radius:6px;font:700 14px/1.45 sans-serif;");
  write(film,(s.playing<0?"◀◀  REWIND":"▶  REPLAY  0.58×")+"     "+glyph("B")+"  /  LIVE"+controls);
 }else{
  dress(film,playing?abs+"left:0;right:0;text-align:center;bottom:48px;font:700 14px monospace;letter-spacing:2px;"+txt:"display:none;");
  if(playing)write(film,(s.playing<0?"◀◀   REWIND":"▶   REPLAY   0.58×")+(phone?"":"     "+keyLabel("replay")+"  /  LIVE"));
 }
 dress(meter,playing?abs+"left:25%;right:25%;bottom:32px;background:#ffffff55;height:3px;":"display:none;");
 if(playing)dress(progress,"height:3px;background:"+gold+";width:"+Math.min(100,Math.round(s.progress*100))+"%;");
 if(ready&&opened<0)opened=now;
 arrival(!s.lobby?.menu&&(!ready||s.loading&&!s.pendingReset),phone);
 controlPill(!quick&&flatInput&&(ui&&inWorld||aboard)&&!phone&&!s.armory&&!s.help&&!s.playing&&!s.scout&&!s.lobby);
 if(!s.bindingOpen&&s.help&&editKeys.press.pressed)s.wantBindings=true;
 if(!s.bindingOpen&&close.press.pressed){s.help=false;overlayShown(s,'help',false);}
 write(close,inWorld&&s.help&&!phone?"CLOSE":"");
 dress(controls,inWorld&&s.help&&!phone&&!s.bindingOpen?abs+"inset:0;"+middle+"background:#0c141e8c;":"display:none;");
 const j=s.tool;
 const showCars=j===9&&(s.game===2||s.game>=100)&&s.rail<0;
 const grip=j===12&&gravityReport(),releasing=grip&&!s.tractor,pulling=j===12&&s.tractor&&!grip;
 const custom=(ui||aboard&&!ride)&&!s.armory&&j===0&&!s.onboard&&!s.driving&&!s.marinaRide&&!s.blockView&&!s.holdCity&&!s.cityConfirm&&hasOptions();
 dress(nextLauncher,!quick&&custom&&phone?abs+"pointer-events:auto;left:17px;top:calc(env(safe-area-inset-top) + "+(under+48)+"px);background:#122133ed;border:1px solid #ffc15a99;color:#ffca63;font:800 13px sans-serif;border-radius:5px;width:124px;height:45px;"+middle:"display:none;");
 if(!quick&&custom&&phone){write(nextLauncher,"Switch   ›");if(nextLauncher.press.pressed)s.touch.nextLauncher=panelButtons.thumbQueued=true;}
 if(tide&&s.marinaRide){write(name,"Speedboat");write(select,keyLabel("hijack"));lastTool=-1;}
 else if(s.driving&&s.driveVehicle?.dozer){write(name,"Bulldozer");write(select,keyLabel("bulldozer"));lastTool=-1;}
 else if(miami&&s.driving){write(name,s.driveVehicle?.name||"Vehicle");write(select,keyLabel("det"));lastTool=-1;}
 else if(j!==lastTool){
  write(name,names[j]);write(select,hotkey(j));lastTool=j;
  for(let i=0;i<slots.length;i++)dress(slots[i],middle+"gap:6px;padding:8px 11px;border-radius:5px;background:"+(i===j?gold:"transparent")+";color:"+(i===j?dark:"#f2f4f8e8")+";");
 }
 if(custom)write(name,currentLauncher().name);else if(j===0&&!s.marinaRide&&!s.driving)write(name,names[0]);
 const align=phone?"top:calc(env(safe-area-inset-top) + "+head+"px);left:18px;":"bottom:24px;left:0;right:0;"+middle;
 dress(dock,!quick&&flatInput&&ui&&!s.racing&&!iron&&!(phone&&circuit)&&!s.blockView&&!s.holdCity&&!s.cityConfirm?abs+align:"display:none;");
 dress(stack,"display:flex;flex-direction:column;align-items:"+(phone?"flex-start":"center")+";gap:"+(phone?under-head+26:10)+"px;");
 dress(select,phone?"display:none;":middle+"font:700 13px monospace;background:"+gold+";color:"+dark+";min-width:23px;padding:0 5px;white-space:nowrap;height:23px;border-radius:4px;");
 dress(equip,!s.onboard&&(phone||small||j>=11||canvas.width<1010&&j>0&&j<9)?flex+(phone?"padding:1px 9px;margin-left:-1px;border-radius:4px;background:#101821a8;":"gap:9px;"):"display:none;");
 dress(belt,phone||canvas.width<1010||j>=9||j===0?"display:none;":flex+"gap:1px;background:#0c1017c7;border-radius:9px;padding:4px;border:1px solid #ffffff20;");
 dress(tideCues,tide&&!phone&&j===0&&!wide&&canvas.width>=580?flex+"gap:13px;background:#081923cf;border-bottom:2px solid #55dfdf;border-radius:6px;padding:6px 10px;":"display:none;");
 dress(cues,tide||phone||j>=11||tracking&&s.status?.job&&j===10||canvas.width<912||s.onboard||s.driving||j>0&&j<9||j===9&&s.carrying||s.hitch||s.hitchRun||s.hookLine||wide?"display:none;":flex+"gap:13px;background:#0c101772;border-radius:7px;padding:5px 9px;");
 let sub="";
 if(s.airRun)leapt=true;
 if(s.hookLine)swung=true;
 if(tide&&s.marinaRide){
  const b=s.marinaRide,a=s.status?.tide?.age??-1;
  const front=b.z+96+.14*Math.abs(b.x)-12*a;
  const crossing=a>=0&&front>0&&front<140;
  const wave=crossing?"Surge   "+Math.ceil(front)+" m":a<0?"Shift + K   Breach dam":"";
  sub=phone?(crossing?wave:"Stick   Steer   ·   EXIT   Return ashore"):
   "W / S   Throttle    ·    A / D   Steer    ·    Shift   Boost"+(wave?"    ·    "+wave:"")+"    ·    J   Return";
 }
 else if(s.driving&&s.driveVehicle?.dozer)sub=phone?"Stick   Drive   ·   RAM   Push   ·   EXIT":"W / S   Drive    A / D   Pivot    Shift   Boost    Click   Ram    Space   Brake    E   Exit";
 else if(s.driving)sub=phone?"Stick   Drive   ·   RAMP   Drop ramp   ·   EXIT":"W / S    Drive      A / D    Steer      Shift    Boost      Space    Brake      "+rampShortcut(s)+"    Ramp      E    Exit";
 else if(s.onboard)sub=phone?"":"WASD   Fly     Space / C   Altitude     Shift   Boost     Q   Find car     Click   Rockets     E   Eject";
 else if(detonating)sub=detonating;
 else if(miami&&s.nearVehicle&&!s.carrying)sub=phone?"Tap DRIVE to get in":"E   Drive";
 else if(j===11){
  const tip=portalHint();
  sub=phone?tip:tip+"     /     Click   Cyan     Right-click   Coral"+(canClearPortals()?"     E   Clear":"");
 }
 else if(j===12){
  const hint=releasing?"Releasing…":pulling?"Pulling…":grip?grip.name+"   ·   "+commas(Math.round(grip.kg))+" kg":"Aim at an object";
  const reach=[4,7,11][s.reachStep||0];
  const keys=releasing?"":pulling?"Right-click   Drop":grip?"Right-click   Drop   ·   Click   Throw":"Right-click   Grab   ·   Click   Blast";
  sub=phone?hint+"   /   "+reach+" m":hint+"     /     "+(keys?keys+"   ·   ":"")+"E   Reach "+reach+" m";
 }
 else if(j===9){
  const hand=slingLoad(s),action=trainUse(s);
  const key=phone?'USE':'E';
  if(s.carrying&&rejectLift(s))sub="Release to retry";
  else if(hand&&changingPack)sub=changingPack;
  else if(s.hitch)sub=s.hitch.live?(phone?"Release RIDE to coast":"A / D   Steer    ·    Release V to coast"):
   (phone?"Hold RIDE and release the load":hand?.armed?"Hold V and release the load to breach":"E   Arm for a breach    ·    Keep V held and release the load");
  else if(s.hitchRun&&!phone&&s.tool===9&&!s.carrying&&!airborne(s))sub="";
  else if(hand?.cars)sub=phone?hand.cars+' held   ·   Release to fire':(hand.armed?'Lead car armed    ·    E   Disarm':'E   Arm lead car')+(s.fly?'     /     Release to fire':'     ·     Hold V to hitch');
  else if(hand)sub=(phone?'':hand.name+'   ·   ')+commas(Math.round(hand.kg))+' kg    /    '+
   (hand.armed?(phone?'ARMED    Release to throw':'ARMED    Release to throw    ·    E   Disarm'):key+'   Arm    ·    Release to throw')+(!s.fly&&s.rail<0&&hand.kg>=30&&!phone?'    ·    Hold V to hitch':'');
  else if(s.carrying)sub=time.now-s.lastShot>.32?s.fetching?"No clear path to a car   ·   Aim at the street":"No grip   ·   Aim at a car or loose debris":"Pulling…";
  else if(airborne(s))sub=key+'   Detonate now    ·    Fires on impact';
  else if(action==='Pull gold'){
   const train=s.status.rail;
   sub=train.collecting?"Pulling gold   ·   Move to free snags":phone?"Aim at gold   ·   USE to pull":"Hold E   Pull gold     ·     U   Change side";
  }
  else if(action==='Blast pier')sub=phone?"USE to blast the pier":"K   Blow the pier     ·     U   Change view";
  else if(action===''){
   const train=s.status?.rail;
   sub=train?.gold&&train.cases?(phone?"FIELD KIT   ·   Tower":"L   North Pier"):
    train?.phase===2?(phone?"FIELD KIT   ·   Money train":"U   Call the train back"):"Waiting for train…";
  }
  else if(mine(s))sub=key+'   Fire '+mine(s)+(mine(s)===1?' charge':' charges')+(phone?'    ·    Hold to lift':'    ·    Shift + E   Drive');
  else if(quick&&phone)sub="Hold "+verbs[j]+(showCars?"   ·   Hold "+captions.volley+" for motorcade":"   ·   USE to arm");
  else if(tide)sub=phone?"FIRE   Lift   ·   USE   Arm":"Hold click   Lift    ·    E   Arm    ·    Release to throw";
  else sub=phone?"FIRE   Lift   ·   CARS   Motorcade":"Hold click   Lift    ·    Hold Shift + Z   Motorcade    ·    E   Drive";
 }
 else if(j===10){
  const job=tracking?s.status?.job:null;
  sub=job&&(job.phase==='loading'||job.phase==='won')?(job.phase==='won'&&!phone?'U   Money train    ·    L   Tower':''):rigHint(phone,false,quick?verbs[j]:"FIRE");
 }
 else if(j===5){
  const ramp=phone?"":rampShortcut(s);
  sub=swatches[s.mat][0]+"   /   "+(phone?"USE to change":"E  Material     Right-click  Cut"+(ramp?"     "+ramp+"  Ramp":""));
 }
 else if(s.nearVehicle&&!mine(s)&&!airborne(s)){
  const ramp=phone?"":rampShortcut(s);
  sub=(phone?"DRIVE   Enter vehicle":"E   Drive vehicle")+(ramp?"    ·    "+ramp+"   Stunt ramp":"");
 }
 else if(mine(s))sub=mine(s)+(mine(s)===1?' charge':' charges')+'    ·    '+(phone?'USE':'E')+'   Detonate';
 else if(airborne(s))sub=(phone?'USE':'E')+'   Detonate in flight';
 else if(j===4)sub=phone?'FIRE to plant   ·   USE to detonate':'Click to plant on a surface or vehicle   ·   E to detonate';
 else if(j===0&&tide&&!phone&&(wide||canvas.width<580))sub="Shift + K   Breach dam    ·    M   Views";
 else if(j===0&&!phone)sub="Hold to fire   ·   Right-click to aim   ·   Double Space   Rocket jump";
 else if(j===0&&phone)sub=s.lastShot<0?"":!leapt?"Tap ↑ twice to rocket jump":!swung?"Hold HOOK to swing from a wall":"";
 else if(phone)sub=modes[j];
 if(custom&&phone&&currentLauncher().code===244)sub="Tap to blast · Hold for Nova";
 if(custom&&!phone&&!s.carrying&&!s.status?.job&&!mine(s)&&!airborne(s)){
  const item=currentLauncher();
  sub=item.name+(item.code?"    ·    1  Rocket":"")+(small||wide?"":"    ·    "+item.description);
 }
 if(!phone&&s.hookLine?.tap)sub="A / D   Swing    ·    Tap V again to launch";
 if(s.padBoard)sub="Waiting for "+s.padBoard.name+(phone?"…":"    ·    E   Cancel");
 else if(s.onboard&&s.padFlightLost)sub="Waiting for flight data…    ·    "+(phone?"EXIT":"E   Eject");
 else if(s.driving&&s.padTrafficLost)sub="Waiting for traffic…    ·    "+(phone?"EXIT":"E   Exit");
 dress(status,sub?(phone||j>=9?"font:600 "+(phone?13:15)+"px sans-serif;white-space:pre-wrap;color:white;text-shadow:0 1px 3px #000c;background:#101821cf;padding:8px 13px;border-radius:4px;":txt+"font:600 14px sans-serif;"):"display:none;");write(status,phone?sub:keyHints(sub));
 // Give priority to a live action such as a planted charge or a
 // captured car. The new player prompt can wait until that action ends.
 if(quick){
  const context=detonating||s.hookLine?.tap||j===10||j===9||j===12&&(pulling||releasing||grip)||j===11&&canClearPortals()||
   j<9&&j!==5&&(mine(s)||airborne(s));
  const ramp=j===5&&!phone?rampShortcut(s):"";
  aimHint(quick,s,context?(phone?sub:keyHints(sub)):j===5?(swatches[s.mat][0]+"   ·   "+(phone?"Use to change, Cut to erase":keyLabel("det")+" to change, right-click to erase"+(ramp?", "+keyHints(ramp)+" ramp":""))):"");
 }
 const expand=Math.round(4+s.recoil*10-s.zoom*2+(j===9?4+s.fieldForce*6:0));
 const aim=aboard&&(!ride||ride==="jet")||ui&&!quick?.cab&&!(tide&&s.marinaRide)&&!s.racing&&!iron&&!s.reset&&!s.blockView&&!s.holdCity&&!s.cityConfirm&&!(s.onboard&&(s.airTracking||s.airCab));
 const rayMode=aim&&custom&&currentLauncher().code===244;
 const charge=rayMode?s.rayLock?.power||0:0;
 const nova=rayMode&&time.now-(s.novaAt??-10)<.41;
 const ring=charge>.025||nova;
 dress(novaDial,ring?novaArc[nova?16:Math.ceil(charge*16)]:"display:none;");
 const miss=rayMode&&s.rayMiss>time.now&&!s.hit&&!s.rayLock;
 const gain=rayMode&&s.rayReport>time.now&&s.rayEpoch===s.resetTick?
  Math.round(((s.liveStats||s.stats)?.scores?.[s.owner]||0)/512)-s.rayBase:0;
 dress(novaLabel,(ring||miss||gain>0)&&!s.scan?abs+"left:50%;top:calc(50% + 29px);transform:translateX(-50%);color:#ddfbff;background:#100924c9;border-radius:4px;padding:4px 8px;font:900 10px monospace;letter-spacing:1px;white-space:nowrap;":"display:none;");
 if(ring||miss||gain>0)write(novaLabel,nova?"NOVA":ring?"NOVA  "+Math.floor(charge*100)+"%":miss?"AIM AT A STRUCTURE":"+"+commas(gain));
 const outline="box-shadow:0 0 0 1px #10151bd9,0 1px 2px #0009;";
 dress(dot,aim&&!xr.active?abs+"top:50%;left:50%;width:4px;height:4px;margin:-2px;background:white;border-radius:50%;"+outline:"display:none;");
 for(let i=0;i<4;i++){
  const h=i<2,offset=(i%2?-expand-6:expand);
  dress(reticle[i],aim&&!xr.active?abs+"left:50%;top:50%;margin-left:"+(h?offset:-1)+"px;margin-top:"+(h?-1:offset)+"px;width:"+(h?5:1.5)+"px;height:"+(h?1.5:5)+"px;background:"+(rayMode?(charge>.72?"#80faff":"#e9bdff"):j===11?(i%2?"#56e6ff":"#ff754f"):j===12?"#89ffa2":"#ffffffe0")+";"+outline:"display:none;");
 }
 const center=abs+"left:0;right:0;text-align:center;"+txt;
 dress(read,ui&&s.scan?abs+txt+"left:50%;transform:translateX(-50%);top:calc(50% + 30px);padding:6px 11px;text-align:center;background:#081722ce;border-radius:5px;font:700 13px monospace;letter-spacing:.3px;white-space:pre;line-height:21px;":"display:none;");
 if(s.scan){
  const r=s.readout;
  let str=s.hit?(swatches[s.hit.m]?.[0]||"Stone").toUpperCase()+"   "+s.hit.d.toFixed(1)+" m"+(s.hit.id?"   LOOSE":""):"OPEN AIR";
  if(r&&r.force!=null){
   str+="\nFloor "+r.level+"   ·   "+r.force.toFixed(1)+" t   ·   "+Math.round(r.ratio*100)+"% capacity";
   if(r.remain<.996)str+="\n"+Math.round(r.remain*100)+"% bearing area left";
  }else if(r)str+="\nPeak "+Math.round(r.peak*100)+"%   ·   Aim at a column";
  write(read,str);
 }
 const timed=!circuit&&(s.slow||s.fly);
 dress(flag,ui&&timed&&!phone?abs+"top:"+(quick?116:30)+"px;left:34px;background:#101821c9;border-left:3px solid "+gold+";padding:8px 12px;color:white;font:700 13px monospace;letter-spacing:1px;":"display:none;");
 if(timed)write(flag,(s.slow?"0.23×   ":"")+(s.fly?"FLIGHT   "+keyLabel("jump")+" / "+keyLabel("lower"):"SLOW MOTION"));
 const st=s.stats;
 if(st.removed!==lastCount){if(st.removed>lastCount)scoreAt=now;lastCount=st.removed;}
 dress(data,(ui||aboard)&&s.showStats?abs+"top:"+(quick?116:ship?99:72)+"px;left:34px;padding:10px 15px;background:#101821c9;color:#fdf9ea;font:600 14px monospace;white-space:pre;line-height:22px;":"display:none;");
 if(s.showStats)write(data,"CUT       "+(st.removed<51200?(st.removed/512).toFixed(2)+" L":(st.removed/512000).toFixed(2)+" m³")+"\nRELEASED  "+(st.kg/1000).toFixed(1)+" t\nSOLIDS    "+st.masses+"\nCHIPS     "+(st.fragments||0)+"\nMOVING    "+st.awake+"\nLAG       "+Math.round((st.behind||0)*1000/60)+" ms   Peak "+Math.round((st.peak||0)*1000/60)+" ms\nBURNING   "+st.fire+(st.water?"\nWATER     "+commas(Math.round(st.water))+" L":"")+(s.arrival||ship?"\nCREW      "+(1+(s.company||0))+"   Actions "+(st.events||0):"")+
  (s.peer?"\nLINK      "+Math.round(Math.max(0,s.peer.clock-s.peer.last)*1000/60)+" ms   "+(s.peer.pilot?"Driver":"Peer")+"  "+s.peer.read+" / "+s.peer.posted:"")+
  "\nPOSTS     "+s.delivery.confirmed+" / "+s.delivery.sent+"   Retry "+s.delivery.resent+
  "\nTRIGGER   "+s.triggers+"   Recovered "+s.delivery.found+(s.delivery.missed||s.invalid?"   Lost "+(s.delivery.missed+s.invalid):"")+
  "\nARRIVAL   "+s.curtain.summary());
 const arriving=xr.active&&s.respawn&&!s.loading;
 dress(toast,(ui||aboard)&&(now<s.until||s.reset||s.syncing||s.pendingReset||arriving)?center+"top:30%;font:700 18px sans-serif;":"display:none;");
 if(s.pendingReset)write(toast,"Restoring room…");
 else if(s.reset)write(toast,"Restoring room   "+Math.min(100,Math.round(s.reset*95))+"%");
 else if(s.syncing)write(toast,(s.company?"Joining the crew":"Restoring your run")+"    ·    "+(s.join?.percent||0)+"%");
 else if(arriving)write(toast,"Getting ready…");
 else if(now<s.until)write(toast,phone?s.notice:keyHints(s.notice));
 // What a hand does first, until it has done it.
 const guide=!quick&&flatInput&&ui&&!s.padBoard&&!s.syncing&&s.lastShot<0&&!s.reset&&!s.racing&&!iron&&!circuit&&(phone?j===0:j<9&&j!==0&&now-opened<6&&!small);
 dress(intro,guide?center+(phone?"left:50%;right:auto;transform:translateX(-50%);top:"+(wide?under+50+"px":"calc(50% - 96px)")+";padding:7px 13px;border-radius:5px;background:#101821cf;white-space:nowrap;font:700 16px sans-serif;":"bottom:122px;font:600 14px sans-serif;"):"display:none;");
 if(guide)write(intro,phone?"Drag to aim   ·   FIRE to bring it down":"Click to fire   ·   Most damage wins");
 const by=wide?12:27;
 inward=phone?thumbs([[14,by+91],[23,by+157],[26,by+219]]):0;
 const remote=phone&&raider,glove=phone&&!!diver;
 const pilot=remote&&s.guiding.d&&!s.guiding.d.end&&!s.guiding.trigger;
 const steer=pilot&&!s.guiding.d.depth;
 panelButtons.flightExit=remote||glove?touchButtons.use:null;
 panelButtons.wingDone=glove&&diver.done?touchButtons.fire:null;
 // Exit can remove its own box during walk. Quarantine a delayed
 // primary here, after the normal held-button filter has already run.
 if((panelButtons.race&&!racer||panelButtons.crane&&!iron)&&panelButtons.thumbPress())retireClick(true);
 const hoist=!iron||crane==="swing"||crane==="firing";
 captions.fire=glove?(diver.done?'DONE':'DIVE'):iron?(crane==="ready"?"SWING":crane==="swing"?"BLAST":crane==="end"&&iron.cut>=40?"DONE":""):racer?(
  race==="tower"?"BLOW":race==="queue"?"QUEUE":race==="ready"?"GO":race==="rolling"?"BURN":
  race==="end"&&(racer.demo<0||racer.fallen||racer.demo>690)?"DONE":""):remote?"BURST":"FIRE";
 captions.jump=glove?'↑':racer?"STOP":remote?"»":"↑";captions.lower=remote?"−":"↓";
 captions.fly=glove||remote||racer||iron?"CAM":"FLY";
 captions.use=glove||s.onboard||s.driving||s.marinaRide||remote||racer||iron?"EXIT":s.nearVehicle&&!s.carrying&&!mine(s)&&!airborne(s)?"DRIVE":"USE";
 const rampCar=s.driving&&!s.padTrafficLost&&!iron&&!racer&&s.driveVehicle;
 if(rampCar&&!rampCar.dozer)captions.fire="RAMP";
 if(j===9&&s.carrying&&(changingPack||!slingLoad(s)))captions.use="WAIT";
 captions.cut=j===12?(releasing?"WAIT":s.tractor?"DROP":"GRAB"):"CUT";
 if(!remote&&!iron&&!racer&&!glove&&!s.onboard&&!s.driving){
  if(detonating&&!s.odRide&&!s.marinaRide)captions.use="WAIT";
  if(j===10&&!s.odRide&&!s.marinaRide){
   if(winchWait)captions.fire=captions.cut=captions.use="WAIT";
   else if(reelWait)captions.use="WAIT";
  }
  if(j===11){captions.fire="CYAN";captions.cut="CORAL";captions.use=closingPortals?"WAIT":canClearPortals()?"CLEAR":"";}
  if(j===12){captions.fire=releasing||pulling?"WAIT":s.tractor?"THROW":"BLAST";captions.use="RANGE";}
 }
 // Drive receives Use before the equipped tool, including Portal and Gravity.
 if(miami&&s.nearVehicle&&!s.carrying&&!s.driving&&!remote&&!detonating)captions.use="DRIVE";
 if(s.driving&&s.driveVehicle?.dozer){captions.fire="RAM";captions.use="EXIT";captions.jump="STOP";}
 const load=s.onboard&&s.status?.rig?.lift;
 captions.hook=s.onboard?s.padFlightLost||s.hoistWait||load&&load.owner!==s.owner?"WAIT":load?"DROP":s.airQueued?"STOP":"HOOK":
  s.hitch||s.carrying&&!s.fly&&s.rail<0?"RIDE":"HOOK";
 panelButtons.stopHoist=hand&&s.onboard&&captions.hook==="STOP"?touchButtons.hook:null;
 const pendingSeat=s.padBoard||s.racePending;
 if(pendingSeat)captions.use="CANCEL";
 if(quick?.cab&&phone){
  // Use the same anchors as on foot. Drive becomes Exit, Jump brakes
  // and Fire drops a ramp (or rams with the bulldozer). Do not sample
  // old flight and tool presses while crossing the vehicle threshold.
  const small=quick.short||canvas.width<360;
  const y=quick.portrait?quick.controls:small?13:25,d=small?62:74,sd=small?44:50;
  const gap=small?5:7,lane=12+d+gap,line=y+d+gap;
  inward=thumbs([[12,line+sd],[lane,y+sd]]);
  captions.jump="BRAKE";captions.use="EXIT";
  touchButton("fire",12,y,d,!!rampCar,true,true);
  touchButton("jump",lane,y,sd,!!rampCar,false,true);
  touchButton("use",16,line,sd,true,false,true);
  for(const key in touchButtons)if(key!=="fire"&&key!=="jump"&&key!=="use")touchButton(key,0,0,0,false);
  panelButtons.cancelSeat=panelButtons.lateUse=null;
 }else if(quick&&phone){
  const extra=s.moreTouch||s.fly;
  const use=j===4||j===5||j>=9||s.driving||s.nearVehicle||!!chargeTarget()||ship&&s.odHint?.startsWith("E");
  const portrait=quick.portrait,small=quick.short||canvas.width<360;
  const y=portrait?quick.controls:small?13:25,d=small?62:74,smallD=small?44:50;
  const gap=small?5:7,lane=12+d+gap,line=y+d+gap;
  const row=line+(use?smallD+gap:0);
  const hook=extra||!!s.hookLine||!!s.hitch||j===9&&s.carrying;
  inward=thumbs([[12,(hook?row:line)+smallD],[lane,y+smallD]]);
  if(captions.fire==="FIRE")captions.fire=verbs[j]||"FIRE";
  captions.jump=s.fly?"UP":"JUMP";
  captions.fly=s.fly?"LAND":"FLY";captions.lower=s.fly?"DOWN":"DUCK";
  touchButton("fire",12,y,d,true,true,true);
  touchButton("jump",lane,y,smallD,true,false,true);
  if(!s.fly&&!hiddenHolds.jump&&touchButtons.jump.press.pressed)s.touch.jump=true;
  touchButton("next",0,0,0,false);
  touchButton("use",16,line,smallD,!!use,false,true);
  touchButton("erase",lane,line,smallD,j===5,false,true);
  touchButton("cut",lane,line,smallD,j>=10,false,true);
  touchButton("volley",lane,line,smallD,showCars,false,true);
  touchButton("hook",16,row,smallD,hook,false,true);
  // Above the portrait stick there is room beside Jump. A third row
  // above it would put Duck and Fly across the sight with Build or Sling.
  const flyLane=portrait?lane+smallD+gap:lane;
  touchButton("fly",flyLane,portrait?y:row,smallD,extra,false,true);
  touchButton("lower",flyLane+smallD+gap,portrait?y:row,smallD,extra,false,true);
  panelButtons.cancelSeat=panelButtons.lateUse=null;
 }else if(ship){
  // The ship uses its own directory and tool strip. Share the normal
  // thumb controls so fire and movement use exactly the same inputs.
  const on=aboard&&phone,walk=on&&!ride,air=on&&ride==="heli",jet=on&&ride==="jet";
  // The unused jump button becomes a throttle toggle on the jet. Leave
  // the steering thumb on the stick and the other free to aim or fire.
  if(s.odRide?.type==="jet"){
   if(!jet)s.odRide.boost=false;
   else if(touchButtons.jump.press.pressed)s.odRide.boost=!s.odRide.boost;
  }
  // On deck keep the tool labels above, including Throw and Drop
  // when a player switches to touch while holding a Gravity load.
  if(ride){captions.use="EXIT";captions.fire="FIRE";captions.cut="CUT";}
  captions.jump=jet?"BOOST":ride==="car"?"STOP":"↑";
  captions.fly=s.fly?"LAND":"FLY";
  touchButton("fire",14,by+10,81,walk||jet,true);
  touchButton("jump",104,by,53,walk||air||jet||on&&ride==="car",jet&&s.odRide.boost);
  // Keep quick jump taps that begin and end between input samples.
  if(walk&&!s.fly&&touchButtons.jump.press.pressed)s.touch.jump=true;
  // An exit under a held boost thumb must not turn into a dock jump.
  if(jet||boostHeld){
   const press=touchButtons.jump.press;
   boostHeld=!!(press.held&&(jet||!press.pressed));
   if(jet||boostHeld)s.touch.jump=false;
  }
  touchButton("lower",151,by+50,49,walk&&s.fly||air);
  touchButton("fly",93,by+66,51,walk);
  touchButton("use",ride&&!jet?21:97,by+(ride&&!jet?12:127),54,on,!!ride);
  touchButton("next",23,by+101,56,walk);
  touchButton("erase",157,by+114,49,walk&&j===5);
  touchButton("cut",jet?23:157,by+(jet?101:114),49,jet||walk&&j>=10);
  touchButton("hook",26,by+166,53,walk&&canvas.height>400);
  touchButton("volley",157,by+114,49,false);
 }else if(s.cityConfirm){
  // Use the same press boxes, but never borrow a resting thumb from
  // the old tool. The charge confirmation owns both buttons exclusively.
  captions.fire="FIRE";captions.use="CANCEL";
  touchButton("fire",14,by+10,81,hand&&circuit,true);
  touchButton("use",97,by+127,62,hand&&circuit);
  for(const key in touchButtons)if(key!=="fire"&&key!=="use")touchButton(key,0,0,0,false);
 }else{
 touchButton("fire",14,by+10,81,hand||pilot||glove,true);
 touchButton("jump",104,by,53,hand&&hoist&&(!racer||race==="rolling"||race==="ready")||steer||glove&&!diver.done);
 touchButton("next",23,by+101,56,hand&&!iron&&!racer&&!(s.onboard&&s.status?.rig?.lift));touchButton("fly",93,by+66,51,steer||glove&&!diver.done||hand&&!s.onboard&&race!=="waiting"&&crane!=="waiting"&&crane!=="connecting");
 touchButton("lower",151,by+50,49,hand&&hoist&&!racer||steer);
 touchButton("use",97,by+127,pendingSeat?62:51,remote||glove||hand&&(pendingSeat||s.onboard||s.driving||s.nearVehicle||j===4||j===5||j>=9||!s.marinaRide&&!!chargeTarget()));
 // panelPress already consumed the displayed Cancel. Never queue it
 // again as Use on the new seat or as a second request on the street.
 if(panelButtons.cancelSeat||panelButtons.lateUse)s.touch.use=false;
 panelButtons.cancelSeat=hand&&pendingSeat?touchButtons.use:null;
 panelButtons.lateUse=hand&&s.padLateSeat&&touchButtons.use.text?touchButtons.use:null;
 const tools=hand&&!s.padBoard;
 touchButton("volley",157,by+114,49,tools&&!tide&&j===9&&s.rail<0&&!s.onboard&&!s.driving&&!s.racing&&!iron);
 touchButton("erase",157,by+114,49,tools&&j===5);
 touchButton("cut",157,by+114,49,tools&&j>=10&&!s.onboard&&!s.driving);
 touchButton("hook",26,by+166,53,tools&&!s.driving);
 }
 // Fire belongs to the displayed car. The Field Kit can also request
 // a ramp on foot, so only bind its choice when seated in this car.
 if(rampCar&&(s.touch.kitChoice==="ramp"&&s.touch.ramp||
    !rampCar.dozer&&shownRamp===rampCar.id&&s.touch.fire&&touchButtons.fire.press?.pressed)){
  s.touch.vehicleRamp={id:rampCar.id,room:s.landingRoom,round:s.resetTick};
  s.touch.ramp=false;
 }
 shownRamp=rampCar&&touchButtons.fire.text==="RAMP"?rampCar.id:null;
 panelButtons.crane=iron&&hand?touchButtons:null;
 panelButtons.districtCancel=hand&&s.cityConfirm&&circuit?touchButtons.use:null;
 panelButtons.race=racer&&hand?touchButtons:null;
 panelButtons.brush=j===5&&touchButtons.erase.text?touchButtons:null;
 panelButtons.slingUse=j===9&&touchButtons.use.text==="USE"?touchButtons.use:null;
 thumbTool=j;thumbFlight=s.wing||!!s.guiding;thumbDistrict=!!s.cityConfirm;s.touch.targetChange=0;
 s.touch.craneChange=s.touch.hoistChange=s.touch.liftChange=s.touch.gripChange=s.touch.seatChange=s.touch.respawn=false;
 roofDial(showStunt?s.runaway:null,phone);
 flashDial(showStunt?s.oilRun:null,phone);
 raidDial(showStunt?s.airshow:null,phone);

}
