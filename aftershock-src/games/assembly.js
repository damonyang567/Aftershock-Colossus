import {countGate} from "./gate.js";
import {stepVR} from './vrSetup.js';
import {xr} from './headset.js';
import {pad,glyph as g,fence} from './pad.js';
import {focusRing,panelButtons} from './padMenu.js';
// The room controller owns the launch time. This display only animates
// arrivals and the reveal, so a slow page never holds back another player.
import {destination,speedrunDestination,speedrunFor,findMatch,gameFor,zombieMap,zombiesFor,leaveMatch} from "./entry.js";
import {rail,roundMap} from "./rounds.js";
import {panorama} from "./art.js";
import {homeMenu,paintHome,homeRecords,objective as homeGoal} from "./home.js";
import {stepPromos,hidePromos,menuOfferCount} from "./menuPromos.js";
import {state} from "../state.js";
import {everyMap,miamiDestination,playable} from "./community.js";
import {requestStory,storyLabel,storyDispatch} from "../story/entry.js";
import {storyEvent} from "../story/telemetry.js";
const hidden="display:none;",row="display:flex;align-items:center;",centre=row+"justify-content:center;";
const gold="#ff865e",paper="#fff6e6",ink="#0b0d0c";
const poster=panorama[2],bayPoster=panorama[4],shipPoster=panorama[5];
// The official row supports Free Play, Speedrun, private and public rooms.
const {id:coastID,map:coast}=miamiDestination;
const maps=[
 {id:2,name:"MERIDIAN",image:poster,place:"CITY"},
 {id:4,name:"RIPTIDE",image:bayPoster,place:"BAY"},
 {id:5,name:"CAPSIZE",image:shipPoster,place:"SHIP"},
 {id:coastID,name:coast.name,place:coast.place,image:coast.image,thumbnail:coast.thumbnail,lettered:true,newMap:true,
  soloGoal:"Five minutes. Shatter the sky pool above Ocean Drive.",speedGoal:"Level Miami’s towers, bridges and piers as fast as you can."}
];
// The Home feature and the community shelf share one map and controller stop.
for(const {id,kind,map,featured} of everyMap())maps.push({
 id,kind,featured,name:map.name||"UNTITLED",place:map.place||"MAP",
 image:map.image||"",thumbnail:map.thumbnail,author:map.author||"",tagline:map.tagline||""
});
const available=(map,zombies)=>zombies?zombieMap(map.id):map.id>=100?playable(map.id):!map.preview||!!room.build;
// The poster drifts like a slow crane shot over the smoking city.
const backdrop=(image,zoom=1)=>"position:absolute;inset:-6%;background:#121d27 url('"+(image||poster)+"') 50% 45% / cover no-repeat;transform:scale("+zoom+");"+(image?"filter:saturate(1.12) contrast(1.06);":"filter:saturate(.35) brightness(.6);")+"animation:drift 46s ease-in-out infinite alternate;@keyframes drift{0%{transform:scale(1.03) translate(0,0)}100%{transform:scale(1.13) translate(-2.2%,-1.4%)}}";
const wrap="position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5000;"+centre+"background:"+ink+";";
const mono="font:700 clamp(11px,min(1.9vh,3.1vw),14px) monospace;white-space:nowrap;";
// All that is read or pressed here is laid in the middle of what
// Spawn's own buttons leave of the glass.
let side=0,wide=0;
function measure(){
 const edge=rail(),width=Math.round(Math.min((canvas.width-edge)*.92,canvas.height*.93,730));
 if(edge===side&&width===wide)return false;
 side=edge;wide=width;return true;
}
measure();
const base=()=>"position:relative;width:"+wide+"px;display:flex;flex-direction:column;gap:clamp(5px,1.7vh,17px);";
const clear=()=>"position:absolute;top:0;bottom:0;left:0;right:"+side+"px;"+centre;
const billing=text=>"font:1000 "+(Math.min(wide*.148,canvas.height*.13,108)*Math.min(1,10/text.length)).toFixed(1)+"px/1 sans-serif;letter-spacing:-.055em;white-space:nowrap;transform:skewX(-6deg);color:"+paper+";text-shadow:0 4px 30px #05090dbb;";
function box(text,style,children=[]){
 const value={style};if(text)value.text=text;if(children.length)value.children=children;
 return spawn(value);
}
function two(n){return n<10?"0"+n:String(n);}
// The picture stands from the first frame of a visit and of every change
// of room until the lobby knows this player, or the city is here for
// somebody who only watches.
function mount(){
 const slots=[],stacked="flex:1;min-width:0;display:flex;flex-direction:column;gap:clamp(2px,.7vh,7px);",dashes=row+"gap:4px;height:4px;";
 const cover=box("",backdrop(maps.find(q=>q.id===state.selectedGame)?.image||poster));
 const glass=box("","position:absolute;inset:0;background:radial-gradient(ellipse 120% 70% at 50% 112%,#ff5a1a4d,transparent 62%),radial-gradient(ellipse 85% 75% at 50% 38%,transparent 35%,#02050acc 100%),linear-gradient(180deg,#050a10b0 0%,#060c1440 26%,#060b1266 55%,#04080df5 100%);");
 // Embers lifting off the fires below, and a heat shimmer of soot.
 const embers=box("","position:absolute;inset:0;opacity:.75;background-image:radial-gradient(circle,#ffc46acc 0 1.6px,transparent 2.4px),radial-gradient(circle,#ff7b2aaa 0 1.1px,transparent 1.8px),radial-gradient(circle,#ffe3b066 0 .8px,transparent 1.4px);background-size:210px 260px,130px 170px,90px 110px;background-position:0 0,60px 80px,30px 20px;animation:rise 16s linear infinite;@keyframes rise{100%{background-position:40px -520px,-30px -340px,20px -220px}}");
 const rule=box("","height:1px;flex:1;background:linear-gradient(90deg,#ffbf5899,transparent);");
 const title=box("AFTERSHOCK",billing("AFTERSHOCK"));
 const sign=box("",row+"gap:3px;height:18px;",[5,12,18,7,14,4].map(h=>box("","background:"+gold+";height:"+h+"px;width:3px;")));
 const district=box("MERIDIAN  /  DEMOLITION",mono+"min-width:0;overflow:hidden;text-overflow:ellipsis;letter-spacing:1px;color:"+gold+";");
 const duration=box("05:00",mono+"color:"+paper+";");
 const tag=box("",row+"gap:10px;",[sign,district,rule,duration]);
 const tally=box("00 / 10",mono+"color:"+gold+";");
 const status=box("ASSEMBLING",mono+"color:"+paper+";letter-spacing:1px;");
 const heading=box("",row+"gap:10px;justify-content:space-between;",[status,tally]);
 const columns=[];
 for(let c=0;c<2;c++){
  const list=[];
  for(let r=0;r<5;r++){
   const i=c*5+r;
   const num=box(two(i+1),mono+"color:#b8c4ce;flex:none;");
   const name=box("Open slot","flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:700 clamp(12px,min(2.2vh,3.8vw),18px) sans-serif;");
   const lamp=box("","width:6px;height:6px;"),points=box(" ",hidden);
   const tile=box("","",[num,name,lamp,points]);
   slots.push({tile,name,lamp,points,num,label:null,at:0,phase:-1});
   list.push(tile);
  }
  columns.push(box("",stacked,list));
 }
 const bars=slots.map(()=>box("","flex:1;height:100%;background:#ffffff30;"));
 const track=box("",dashes,bars);
 const detail=box("Most damage wins.","font:600 clamp(12px,min(2.3vh,3.8vw),17px) sans-serif;color:"+paper+";text-align:center;");
 const abreast=row+"align-items:flex-start;gap:clamp(6px,1.5vw,15px);",seats=box("",abreast,columns);
 const body=box("",hidden,[tag,title,heading,track,seats,detail]);
 const digit=box("3","font:1000 min(42vw,42vh)/1 sans-serif;letter-spacing:-.06em;color:"+paper+";");
 const cue=box("DROP IN",mono+"letter-spacing:5px;color:"+gold+";");
 const countdown=box("",hidden,[cue,digit]);
 const buttonStyle="pointer-events:auto;cursor:pointer;display:flex;align-items:center;justify-content:center;min-height:44px;background:#152536f5;border:1px solid #d3e3ef40;border-radius:5px;font:800 16px sans-serif;color:"+paper+";&:hover{background:#30485b;}";
 const button=(text,style=buttonStyle)=>spawn({text,style,press:{}});
 const go=button("Start round"),invite=button("Invite friends"),back=button("Back to menu");
 const controls=box("",hidden,[invite,go,back]);
 const home=homeMenu(maps);
 const frame=box("",clear(),[body]);
 const root=box("",wrap,[cover,glass,embers,frame,home.menu,countdown,controls,home.promos.overlay]);
 panelButtons.home=home.inputs;
 panelButtons.crew=[invite,go,back];
 return {...home,made:mount,mode:1,crewFocus:null,noticeUntil:0,went:-1,opens:0,backShown:0,drawn:0,started:Date.now(),leaving:-1,lastTick:-1,district,slots,root,frame,bars,title,columns,track,seats,stacked,dashes,abreast,tally,status,body,cover,glass,embers,glassStyle:glass.style,emberStyle:embers.style,detail,countdown,digit,controls,invite,go,back,buttonStyle,duration};
}
// A round has no use for these boxes or their pictures, a phone's glass
// whole: they go as it opens, and are made again for the next lobby. An
// update in the middle of a round makes none: the street is already open.
// One account can control one page at a time, even in solo rooms.
// A second page must still see the world. Never launch another room or
// consume the press that could hand the player to this page.
const soloVisit=new RegExp("^\\.solo-(?:rip-|cap-|m"+coastID.toString(36)+"-)?[0-9a-f]{32}(?:-vr)?$");
const pendingVisit=s=>!s.landingRoom&&!s.lobby&&!s.opted&&!s.admitted&&!s.lesson&&!s.playing&&roundMap(s.game);
const wanted=s=>s.lobby?s.lobby.waiting!==false:!s.landingRoom&&(!s.ready||s.entering);
const watchTitle=box("Waiting for controls","font:900 clamp(16px,min(3.4vh,5.2vw),26px)/1.15 sans-serif;color:"+paper+";");
const watchText=box("Tap here to take control. In VR, pinch or pull the trigger.","font:600 clamp(14px,min(2.8vh,4.5vw),22px)/1.26 sans-serif;color:#f1e7d9;");
const watchCard=box("","display:flex;flex-direction:column;gap:5px;max-width:min(84vw,535px);padding:clamp(8px,1.65vh,14px) clamp(12px,2.1vw,21px);background:#0c1014f5;border-radius:5px;border-left:4px solid "+gold+";",[watchTitle,watchText]);
const watchNotice=box("",hidden,[watchCard]);
const watchStyle=centre+"position:absolute;pointer-events:none;left:0;right:0;bottom:14%;z-index:5010;";
const notice={since:-1,room:"",shown:false};
function waitingForControls(s){
 const pending=pendingVisit(s)&&typeof room!=="undefined";
 if(!pending){
  if(notice.shown){watchNotice.style=hidden;notice.shown=false;}
  notice.since=-1;
  return false;
 }
 const from=room.name||"",now=Date.now();
 if(notice.since<0||from!==notice.room||now<notice.since){
  notice.since=now;notice.room=from;
  if(notice.shown){watchNotice.style=hidden;notice.shown=false;}
 }
 if(!notice.shown&&now-notice.since>=6000){
  const map=gameFor(from),title=map===coastID?"Miami":map===4?"Riptide":map===5?"Capsize":"Meridian";
  watchTitle.text=soloVisit.test(from)?title+"  ·  Waiting for controls":"Waiting for controls";
  watchNotice.style=watchStyle;notice.shown=true;
 }
 return true;
}
let screen=wanted(state)?mount():null;
function showMap(id,menu=false,zombies=false,story=false){
 if(screen.selectors?.length!==maps.length)throw new RangeError("Lobby map list retired");
 const map=maps.find(q=>q.id===id&&(!menu||available(q,zombies)))||maps[0];
 if(map.id!==screen.map||!menu||zombies!==screen.zombies)screen.moreMaps=!zombies&&!!map.kind;
 // The picker is usually unchanged for many ticks. Compare values in
 // place instead of allocating a new array and string on every draw.
 const last=screen.layout,{width,height}=canvas,[x,y,w,h]=canvas.safeArea;
 const build=!!room.build,more=screen.moreMaps;
 if(last&&screen.info===map&&screen.zombies===zombies&&last.menu===menu&&last.more===more&&last.story===story&&
    last.side===side&&last.width===width&&last.height===height&&last.x===x&&last.y===y&&last.w===w&&last.h===h&&
    last.pad===pad.active&&last.revision===pad.revision&&last.build===build)return;
 screen.layout={menu,more,story,side,width,height,x,y,w,h,pad:pad.active,revision:pad.revision,build};
 screen.map=map.id;screen.info=map;screen.zombies=zombies;
 screen.duration.text=zombies||story?"":"05:00";
 screen.go.text=zombies?"Start game":"Start round";
 const district=zombies?"SURVIVAL":map.kind==="mine"?"MY MAP":map.kind?"COMMUNITY MAP":map.id===5?"ODYSSEY":"DEMOLITION";
 // The large community title below already names the map. Leave the
 // clock or Speedrun label inside the frame on a narrow phone.
 screen.district.text=story?"DEAD AIR  /  "+map.name:map.kind&&wide<380?district:map.name+"  /  "+district;
 if(menu){
  // A live edit can retire part of a card before the rest of its
  // layout. Rebuild it before paintHome writes to a missing child.
  if(!screen.mapRow||!screen.launches||!screen.soloRow||!screen.coopRow||!screen.records?.row||!screen.tutorial?.hit||!screen.tutorial.nameplate||
     !screen.tutorial.mark||!screen.help.hit||!screen.armory?.hit||!screen.speedrun?.hit||!screen.story?.action||
     screen.selectors.some(a=>!a?.title||!a.marker||!a.button||!a.author||!a.check))
   throw new RangeError("Lobby controls retired");
  paintHome(screen,maps,available,side);
  panelButtons.home=zombies?screen.zombieInputs:screen.inputs;
  screen.body.style=screen.controls.style=screen.countdown.style=hidden;
  screen.crewFocus=screen.fade=screen.last=null;
 }
 else{
  screen.menu.style=hidden;screen.cover.style=backdrop(map.image);
  screen.glass.style=story?"position:absolute;inset:0;background:linear-gradient(180deg,#07141a66,#041018cf 42%,#041018d9 62%,#04101899);":screen.glassStyle;
  screen.embers.style=story?hidden:screen.emberStyle;
  if(last?.story!==story)screen.lastTick=-1;
 }
}
const card=row+"gap:clamp(5px,1vw,12px);height:clamp(21px,6.3vh,54px);padding:0 clamp(6px,1.5vw,15px);border-left:3px solid ";
function slotAt(i,label,ms,still,points="",mine=false,arriving=false){
 const a=screen.slots[i],active=!!label&&!arriving,key=label+points+arriving;
 if(a.label!==key){
  a.label=key;a.at=ms;a.phase=-1;
  a.name.text=label||"Open slot";
  a.points.style=points?mono+"flex:none;color:"+(mine?ink:gold)+";":hidden;a.points.text=points;
  a.num.style=mono+"color:"+(mine?ink:active?gold:"#8194a5")+";flex:none;";
  a.lamp.style=points?hidden:"width:6px;height:6px;flex:none;border-radius:50%;"+(active?"background:"+gold+";box-shadow:0 0 10px #ffb340;":"border:1px solid "+(arriving?gold:"#8597a6")+";");
  screen.bars[i].style="flex:1;height:100%;background:"+(active?gold:"#ffffff30")+";";
 }
 const phase=still||!active?10:Math.min(10,Math.max(0,Math.floor((ms-a.at)/29)));
 if(a.phase===phase)return;
 a.phase=phase;
 const offset=(1-phase*.1)**3;
 a.tile.style=card+(active?gold:"#8697a846")+";background:"+(mine?gold:active?(phase<4?"#855627ed":"#101e2dee"):"#101922aa")+";color:"+(mine?ink:active?paper:arriving?"#d3dbe0":"#91a1af")+";transform:translateX("+((i<5?-1:1)*offset*25)+"px);";
}
function pressed(button){
 // A box can still have a style on the step its press has gone away.
 // Only read live presses, and never carry a click onto a replacement.
 try{
  const input=button.press;
  if(input)return input.pressed;
 }catch{}
 throw new RangeError("Lobby input retired");
}
export function assembly(s){
 const pending=waitingForControls(s);
 if(!screen){if(!wanted(s))return pending;measure();screen=mount();}
 try{if(screen.help)drawAssembly(s);else screen.expired=true;}
 catch(err){
  // A live update can retire child boxes midway through the lobby.
  // Never replay the input that was in flight when that happened.
  if(err?.name!=="RangeError"&&!String(err).includes("thing has ended"))throw err;
  screen.expired=true;
 }
 if(screen?.expired){
  try{destroy(screen.root);}catch{}
  // A retired lobby must not cover a round that is already playing.
  if(!wanted(s)){screen=panelButtons.home=panelButtons.crew=null;return pending;}
  measure();screen=mount();
 }
 return pending;
}
// A follows the stick selection. A trigger follows the pointer instead.
// The headset draws inset shadows but can drop CSS outlines.
const vrFocus='box-shadow:inset 0 0 0 4px #fff6d9,inset 0 0 0 6px #681c0d;';
const vrModes=['Free Play','Multiplayer','Private','Speedrun'];
const survivalModes=['Solo','Co-op','Private'];
function vrHint(zombies){
 const split=screen.padHint.includes('\n');
 if(xr.partial)return split?'Point to choose\nPull trigger':'Point and pull the trigger';
 const mode=(zombies?survivalModes:vrModes)[screen.mode];
 return '↔ Map   ↕ Mode'+(split?'\n':'     ')+'A · '+mode;
}
// A controller moves along the map row and down its actions. While a room
// opens, keep just that map's pressed action bright, even after a resize.
function markChoices(mode,joining=false){
 const tracked=mode>=0&&!joining&&xr.active&&xr.controls&&!xr.partial;
 function mark(button,i,selected=true){
  const on=selected&&i===mode;
  let effect=joining?(on?"":"opacity:.4;"):on?focusRing:"";
  if(tracked){
   if(on)effect=(i===1?'':'background:#bb3216;border-color:#fff6d9;')+vrFocus;
   else if(i===1)effect='background:#342722;box-shadow:inset 0 0 0 2px #ad8b7c;';
  }
  button.style=screen.choiceStyles[i]+effect;
 }
 if(screen.zombies){
  for(const a of screen.launches){
   mark(a.solo,0,a.map.id===screen.map);
   mark(a.coop,1,a.map.id===screen.map);
  }
  mark(screen.privateRoom.hit,2);
 }else screen.choices.forEach((button,i)=>mark(button,i));
}
function going(i){
 if(screen.went===i)return;
 markChoices(i,i>=0);
 screen.went=i;screen.highlight=-1;
}
function joinFailure(message){
 screen.tip.text=message;
 screen.noticeUntil=Date.now()+3000;
}
const storyLaunch=5,storyFailure="Story unavailable. Try again.";
function storyCall(ms,opening){
 const d=screen.story;
 // A saved mission can arrive after the menu. Refresh its label without
 // re-laying out the whole picker or asking for the profile every frame.
 if(!opening&&(!d.next||ms>=d.next||ms<d.next-500)){
  d.next=ms+500;d.caption=storyLabel()||"Play solo";
 }
 const text=opening?"Opening…":d.caption;
 if(d.action.text!==text)d.action.text=text;
}
function openRoom(s,ms,{zombies=false,lesson=false,single=false,speedrun=false,headset=false}){
 screen.opens=lesson?4:speedrun?3:single?0:2;
 screen.tip.text=speedrun?"Starting Solo Speedrun…":zombies&&single?"Starting solo…":"Opening room…";
 const until=s.joinDeadline=ms+8000,from=room.name;
 screen.gateMode=lesson?3:speedrun?4:single?1:2;
 countGate(screen.map,screen.gateMode,zombies,1);
 function failed(deferred=false){
  if(s.joinDeadline!==until||room.name!==from)return;
  s.joinDeadline=0;
  if(deferred)s.openFailed={from};
  else{countGate(screen.map,screen.gateMode,zombies,3);joinFailure("Could not open room. Try again.");}
 }
 try{
  const name=lesson?destination("solo-impact"):speedrun?speedrunDestination(screen.map):destination(single?"solo":"crew",screen.map,zombies);
  if(!name){failed();return;}
  // Mark only a private Free Play arrival. No player data is stored.
  // The next room can guide the player even if Safari closed VR.
  const result=room.join(headset&&single&&!speedrun&&!lesson&&!zombies?name+"-vr":name);
  if(result===false)failed();
  else if(result&&typeof result.then==="function")result.then(ok=>{if(ok===false)failed(true);},()=>failed(true));
 }catch{failed();}
 if(s.joinDeadline)going(screen.opens);
}
function drawAssembly(s){
 const lobby=s.lobby;
 if(s.nightDispatch||screen.dispatch){
  // This root normally sits above the story sheets. Hide it *and*
  // consume the closing frame so a click cannot launch a second mode.
  const state=storyDispatch(s);
  if(state){
   screen.dispatch=true;
   if(state===2){if(screen.root.style!==hidden)screen.root.style=hidden;}
   else{
    screen.story.action.text="Cancel";
    if(pressed(screen.story.hit))storyDispatch(s,null,true);
   }
   return;
  }
  screen.dispatch=false;screen.root.style=wrap;screen.story.next=0;
  if(lobby?.menu){storyCall(Date.now(),false);going(-1);screen.tip.text=homeGoal(screen);fence();return;}
 }
 if(s.openFailed&&(!lobby?.menu||s.openFailed.from!==room.name||s.routing||s.joinDeadline))s.openFailed=null;
 if(!lobby?.menu)s.promoEnter=s.promoOpen=false;
 // An update that redraws the menu brings a new mount: the boxes an open
 // page made from the old one are retired whole, never restyled in part.
 if(screen.made!==mount||!screen.vr?.load||!screen.lesson||!screen.lessonCall||!screen.story?.hit||!screen.story.action||!screen.zombieInputs||screen.promos?.version!==menuOfferCount){screen.expired=true;return;}
 if(!lobby?.menu){hidePromos(screen.promos);screen.menuSeen=false;}
 if(!lobby||lobby.menu)screen.backSince=null;
 if(!lobby&&wanted(s)){showMap(gameFor(room.name||""),false,zombiesFor(room.name));return;}
 if(!wanted(s)){
  const ms=Date.now();
  if(screen.leaving<0)screen.leaving=ms;
  const k=me?.reduceMotion?1:Math.min(1,Math.max(0,(ms-screen.leaving)/350));
  if(k>=1){destroy(screen.root);screen=panelButtons.home=panelButtons.crew=null;return;}
  screen.root.style=wrap+"opacity:"+(1-k)+";transform:scale("+(1+k*k*.24)+");";
  return;
 }
 const ms=Date.now(),still=!!me?.reduceMotion;
 if(screen.leaving>=0){
  screen.started=ms;screen.leaving=-1;screen.lastTick=-1;screen.root.style=wrap;
  for(const a of screen.slots)a.label=null;
 }
 if(measure()){
  screen.frame.style=clear();screen.title.style=billing(screen.title.text);screen.fade=null;
 }
 const zombies=lobby.menu?!!s.selectedZombies:zombiesFor(room.name);
 const story=!lobby.menu&&!!lobby.story;
 showMap(lobby.menu?s.selectedGame:s.nextGame,lobby.menu,zombies,story);
 if(lobby.menu){
  homeRecords(screen,s,ms);
  if(s.bindingOpen||s.wantBindings||s.menuInput||s.padPanel||s.armory||s.openShop||s.wantHow){
   hidePromos(screen.promos);
   s.promoOpen=s.promoEnter=false;
   return;
  }
  if(!screen.menuSeen&&me&&room.name){screen.menuSeen=true;storyEvent(null,'menu');}
  const openingStory=screen.opens===storyLaunch;
  storyCall(ms,openingStory&&s.joinDeadline>ms);
  going(s.routing?1:s.joinDeadline?screen.opens:-1);
  const call=s.joinDeadline&&screen.opens===4?"Opening…":(pad.active?g('X')+"  ":"")+(canvas.width<750?"Tutorial":"Play tutorial");
  if(screen.lessonCall.text!==call)screen.lessonCall.text=call;
  if(s.routing){screen.tip.text=s.routing.asks>1?"Finding an open match…":zombies?"Joining public co-op…":"Joining multiplayer…";return;}
  if(s.unmatched){s.unmatched=false;joinFailure(openingStory?storyFailure:"Match unavailable. Try again.");}
  // A join can fail while the old menu is retired. Paint only in a guarded draw.
  if(s.openFailed){
   if(s.openFailed.story)joinFailure(storyFailure);
   else{countGate(screen.map,screen.gateMode,zombies,3);joinFailure("Could not open room. Try again.");}
   s.openFailed=null;
  }
  if(s.joinDeadline&&ms<s.joinDeadline)return;
  if(s.joinDeadline){
   if(!openingStory)countGate(screen.map,screen.gateMode,zombies,4);
   s.joinDeadline=0;joinFailure(openingStory?storyFailure:"Room unavailable. Choose again.");
  }
  const vrAction=stepVR(screen.vr,pressed);
  if(vrAction){
   if(vrAction==='riptide'){
    s.selectedGame=4;s.selectedZombies=false;s.promoOpen=s.promoEnter=false;
    showMap(4,true,false);screen.mode=0;
    openRoom(s,ms,{single:true,headset:true});
   }
   return;
  }
  const submitted=!zombies&&stepPromos(screen.promos,wide,side,pressed);
  s.promoOpen=false;
  if(submitted)return;
  if(pressed(screen.help.hit)){s.wantHow=true;return;}
  if(pressed(screen.armory.hit)){s.openShop=true;return;}
  // VR triggers follow the pointer. A controller's left trigger is a
  // separate shortcut, leaving map, mode, tutorial and A unchanged.
  if(pressed(screen.story.hit)||pad.active&&!xr.active&&pad.LT.pressed&&!pad.A.pressed&&!pad.X.pressed&&!pad.Y.pressed){
   screen.opens=storyLaunch;
   if(requestStory(s,ms)){
    screen.dispatch=!!s.nightDispatch;
    screen.tip.text=screen.dispatch?"Finding Night Dispatch…":"Opening DEAD AIR…";storyCall(ms,true);going(storyLaunch);
   }else{
    if(s.openFailed?.story)s.openFailed=null;
    s.unmatched=false;joinFailure(storyFailure);
   }
   fence();return;
  }
  if(!zombies&&pressed(screen.more)){
   const more=!screen.moreMaps,feature=screen.feature?.map;
   const next=more&&feature&&available(feature,zombies)?feature:maps.find(q=>!!q.kind===more&&available(q,zombies));
   if(next){s.selectedGame=next.id;showMap(next.id,true,zombies);}
   return;
  }
  if(pad.Y.pressed||pressed(screen.modeButtons[zombies?0:1])){
   s.selectedZombies=!zombies;
   if(s.selectedZombies&&!zombieMap(s.selectedGame))s.selectedGame=2;
   showMap(s.selectedGame,true,s.selectedZombies);
   screen.tip.text=homeGoal(screen);fence();
   return;
  }
  const shift=pad.dx||pad.tab;
  if(shift){
   const list=maps.filter(q=>available(q,zombies)),at=list.indexOf(screen.info);
   const next=list[(at+shift+list.length)%list.length];
   s.selectedGame=next.id;showMap(next.id,true,zombies);
  }
  const modeCount=zombies?3:4;
  const tracked=pad.active&&xr.active&&xr.controls;
  if(screen.mode>=modeCount)screen.mode=1;
  screen.mode=(screen.mode+pad.dy+modeCount)%modeCount;
  if(shift||pad.dy||pad.A.pressed||ms>=screen.noticeUntil)screen.noticeUntil=0;
  if(!screen.noticeUntil){
   const hint=tracked?vrHint(zombies):pad.active?screen.padHint:homeGoal(screen);
   if(screen.tip.text!==hint)screen.tip.text=hint;
  }
  const highlight=pad.active&&!(tracked&&xr.partial)?screen.mode:-1;
  if(screen.highlight!==highlight){
   screen.highlight=highlight;
   markChoices(screen.highlight);
  }
  // Direct presses select and launch in this same step. Use the existing
  // ticket, private room, timeout and retry paths for every map.
  let play=pad.A.pressed?screen.mode:-1;
  if(zombies){
   for(const a of screen.launches){
    const quick=pressed(a.solo)?0:pressed(a.coop)?1:-1;
    if(quick<0&&!pressed(a.preview))continue;
    s.selectedGame=a.map.id;showMap(a.map.id,true,true);
    screen.noticeUntil=0;
    if(quick<0){screen.tip.text=homeGoal(screen);return;}
    play=screen.mode=quick;
    break;
   }
  }else{
   for(let i=0;i<maps.length;i++)if(available(maps[i],false)&&pressed(screen.selectors[i].button)){
    s.selectedGame=maps[i].id;showMap(s.selectedGame,true,false);
    screen.tip.text=homeGoal(screen);
    return;
   }
  }
  const feature=screen.feature;
  if(feature?.visible){
   const quick=pressed(feature.solo.hit)?0:pressed(feature.multi.hit)?1:pressed(feature.speedrun.hit)?3:-1;
   if(quick>=0||pressed(feature.preview)){
    s.selectedGame=feature.map.id;showMap(s.selectedGame,true,zombies);
    screen.noticeUntil=0;screen.tip.text=homeGoal(screen);
    if(quick<0)return;
    play=quick;
   }
  }
  const [solo,multi,crew,speed]=screen.choices;
  const single=play===0||!zombies&&pressed(solo);
  const speedrun=!zombies&&(pressed(speed)||play===3);
  const lesson=(!zombies||play<0)&&(pressed(screen.lesson)||pad.active&&pad.X.pressed);
  if(play===1||!zombies&&pressed(multi)){
   screen.opens=1;
   screen.tip.text=zombies?"Joining public co-op…":"Joining multiplayer…";
   if(findMatch(s,ms,screen.map,zombies))going(1);
  }
  else if(lesson||single||speedrun||pressed(crew)||play===2){
   openRoom(s,ms,{zombies,lesson,single,speedrun,headset:xr.active});
  }
  return;
 }
 screen.menu.style=hidden;
 const waiting=lobby.remaining<0;
 const privateWait=!story&&waiting&&!lobby.open;
 const ended=lobby.results,leave=lobby.stalled||!!ended||!story&&waiting&&!lobby.solo&&(!lobby.privateRoom||zombies);
 const canBack=leave||privateWait;
 const buttons=canBack;
 screen.controls.style=buttons?"position:absolute;bottom:3%;width:min(86vw,650px);"+centre+"gap:10px;":hidden;
 const btn=screen.buttonStyle+"flex:1;"+(zombies&&privateWait&&wide<420?"font-size:13px;text-align:center;":"");
 screen.invite.style=privateWait?btn:hidden;
 screen.go.style=privateWait&&lobby.host&&lobby.ready?btn+"background:"+gold+";color:"+ink+";":hidden;
 screen.back.style=canBack?btn+"max-width:220px;":hidden;
 // A page in the middle of coming up hears a finger before it shows what
 // is under it. Back answers once it has stood on the glass for a moment.
 screen.backShown=canBack?screen.backShown+Math.min(50,ms-screen.drawn):0;screen.drawn=ms;
 // A slow mobile build can draw only a few times per second. Measure
 // the touch delay from this room's first visible Back button.
 if(!canBack)screen.backSince=null;
 else if(screen.backSince==null||screen.backRoom!==room.name||ms<screen.backSince){
  screen.backSince=ms;screen.backRoom=room.name;
 }
 const backAge=typeof pointer!=="undefined"&&pointer.touch&&!pad.active?ms-screen.backSince:screen.backShown;
 const options=[];
 if(privateWait)options.push(screen.invite);
 if(privateWait&&lobby.host&&lobby.ready)options.push(screen.go);
 if(canBack)options.push(screen.back);
 const nOptions=options.length;
 // A host becoming ready inserts Start between Invite and Menu.
 // Preserve the focused action when the other buttons change.
 const at=options.indexOf(screen.crewFocus);
 screen.crewFocus=nOptions?options[(Math.max(0,at)+(pad.dx||pad.dy)+nOptions)%nOptions]:null;
 const chosen=pad.active?screen.crewFocus:null;
 if(chosen)chosen.style+=focusRing;
 // If Start disappeared this step, don't confirm its replacement.
 const select=b=>pressed(b)||at>=0&&chosen===b&&pad.A.pressed;
 screen.invite.text=pad.active?(chosen===screen.invite?g('A')+'  ':'')+'Invite':'Invite friends';
 screen.go.text=(chosen===screen.go?g('A')+'  ':'')+(zombies?'Start game':'Start round');
 screen.back.text=pad.active?g('B')+'  Menu':'Back to menu';
 if(canBack&&(pad.B.pressed||select(screen.back)&&backAge>700)){
  if(zombies)leaveMatch(s,lobby.stalled);
  else{s.visitExit=lobby.stalled?2:1;s.stalledRoom=lobby.stalled?room.name:null;s.opted=false;s.admitted=0;}
  screen.tip.text=homeGoal(screen);fence();
 }else if(privateWait&&select(screen.invite)){open("spawn:invite");fence();}
 else if(privateWait&&lobby.host&&lobby.ready&&select(screen.go))s.startRequested=true;
 const tick=Math.floor(ms/33);
 if(screen.lastTick===tick)return;
 screen.lastTick=tick;
 const ready=lobby.names||[],names=ready.concat(lobby.arriving||[]),n=Math.min(names.length,10);
 // Ten places to fill before a round, as many lines as it had players
 // after it, and neither for somebody alone.
 const lines=story||lobby.solo?0:ended?ended.rows.length:10,shape=lines+(ended?"results":"");
 if(screen.shape!==shape){
  screen.shape=shape;
  screen.track.style=lines&&!ended?screen.dashes:hidden;
  screen.seats.style=lines?screen.abreast:hidden;
  for(let c=0;c<2;c++)screen.columns[c].style=lines>c*5?screen.stacked:hidden;
 }
 for(let i=0;i<lines;i++){
  const q=ended?.rows[i];
  slotAt(i,ended?q.name:i<n?String(names[i]||"Guest"):"",ms,still,q?.points,q?.mine,!ended&&i>=ready.length&&i<n);
 }
 for(let i=lines;i<10;i++){const a=screen.slots[i];if(a.label!=="off"){a.label="off";a.tile.style=hidden;}}
 if(story){
  // Solo objectives start on the street. Never show a lobby countdown,
  // a multiplayer roster or the ordinary five-minute demolition rules.
  const seconds=Math.ceil(lobby.seconds||0);
  const duration=seconds>0?two(Math.floor(seconds/60))+":"+two(seconds%60):"";
  const title=(lobby.storyTitle||"DEAD AIR").toUpperCase();
  const goal=lobby.stalled?"Still loading. You can go back to the menu.":lobby.storyGoal||"";
  if(screen.duration.text!==duration)screen.duration.text=duration;
  if(screen.title.text!==title){screen.title.text=title;screen.title.style=billing(title);}
  if(screen.status.text!=="TUNING IN…")screen.status.text="TUNING IN…";
  if(screen.tally.text!=="STORY MODE")screen.tally.text="STORY MODE";
  if(screen.detail.text!==goal)screen.detail.text=goal;
  if(screen.fade!=="story"){
   screen.body.style=base();screen.fade="story";
   screen.countdown.style=screen.last=hidden;
  }
  return;
 }
 if(lobby.lesson){
  if(screen.district.text!=="MERIDIAN  /  EIGHTH AVE")screen.district.text="MERIDIAN  /  EIGHTH AVE";
  if(screen.duration.text!=="TUTORIAL")screen.duration.text="TUTORIAL";
 }
 const speedMode=speedrunFor(room.name);
 if(speedMode&&!lobby.lesson){
  if(screen.duration.text!=="SPEEDRUN")screen.duration.text="SPEEDRUN";
 }
 const title=lobby.lesson?"FIRST IMPACT":ended?ended.title:zombies?"ZOMBIES":screen.map===2?"AFTERSHOCK":screen.info.name;
 if(screen.title.text!==title){screen.title.text=title;screen.title.style=billing(title);}
 const seconds=Math.ceil(lobby.remaining);
 const dropping=seconds>=0&&lobby.remaining>=0&&seconds<=3&&lobby.ready;
 const toGo=lobby.remaining>=0?"   "+Math.floor(seconds/60)+":"+two(seconds%60):"";
 const place=screen.info.place;
 const label=lobby.lesson?"PREPARING THE CITY":ended?(lobby.solo?"POINTS":"FINAL SCORES"):lobby.progress!=null?"SYNCING "+place:speedMode?"SOLO SPEEDRUN":lobby.solo?"SINGLE-PLAYER":privateWait?"INVITE ONLY":lobby.remaining>=0?"DROPPING IN":zombies&&!lobby.privateRoom?"PUBLIC CO-OP":"PREPARING "+place;
 const count=ended?(toGo?"NEXT ROUND"+toGo:"REBUILDING THE "+place):speedMode?"SPEEDRUN":lobby.solo?"SOLO":two(n)+" / 10";
 if(screen.tally.text!==count)screen.tally.text=count;
 const heading=ended?label:label+(lobby.progress!=null?"   "+lobby.progress+"%":toGo);
 if(screen.status.text!==heading)screen.status.text=heading;
 const objective=zombies?"Survive the waves. Gale Post 500 pts  ·  Vesper 1,000 pts":
  speedMode?(screen.info.speedGoal||(screen.map===5?"Sink the Odyssey as fast as you can.":"Destroy every building as fast as you can.")):
  lobby.solo?(screen.info.soloGoal||(screen.map===5?"Five minutes. Sink the Odyssey.":"Five minutes. Bring it all down.")):
  "Five minutes. Most damage wins.";
 const hint=lobby.lesson&&!lobby.stalled?"Take out the train. Bring down the hotel.":ended?ended.note:s.bootRetries&&!lobby.ready?(lobby.stalled?"Startup is retrying. You can also choose another room.":"Retrying startup…"):lobby.progress!=null?"Catching up with the other players…":lobby.stalled?"Still loading. You can try another room.":privateWait&&lobby.ready?(lobby.host?"Invite your friends, then start when ready.":"Waiting for the host to start."):lobby.ready?objective:"Preparing the "+place.toLowerCase()+"…";
 if(screen.detail.text!==hint)screen.detail.text=hint;
 if(!still&&Math.floor(tick/4)!==screen.zoomTick){
  screen.zoomTick=Math.floor(tick/4);
  const zoom=1+.04*(1-Math.cos((ms-screen.started)*.00021));
  screen.cover.style=backdrop(screen.info.image,zoom);
 }
 const k=dropping&&!still?1-Math.max(0,seconds-lobby.remaining):0;
 const fade=dropping?";opacity:0.13;":zombies&&buttons&&canvas.height<420?"opacity:1;gap:3px;padding-bottom:52px;":";opacity:1;";
 if(screen.fade!==fade){
  screen.body.style=base()+fade;screen.fade=fade;
 }
 if(dropping)screen.digit.text=seconds>0?String(seconds):"GO";
 const style=dropping?"position:absolute;inset:0;"+centre+"flex-direction:column;transform:scale("+(1+k*k*k*.18)+");":hidden;
 if(screen.last!==style){screen.countdown.style=style;screen.last=style;}
}
