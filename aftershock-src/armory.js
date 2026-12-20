import {simpleHud,cabHud} from './games/loadout.js';
import {pad,glyph} from './games/pad.js';
import {panelButtons} from './games/padMenu.js';
import {dress,write} from './games/kept.js';
// THE ARMORY: premium launcher finishes, sold through Spawn (world.config.yaml sell).
// `finish` rides on the player's own visitor, so everyone sees the finish on the
// launcher they carry (suit.js) and the owner sees it in their hands (launcher.js).
// Period or the ARMORY pill opens it; the store pauses firing like the help screen.
import {state as s} from './state.js';
import {lens} from './eye.js';
import {cue} from './audio.js';
import {currentLauncher,equipLauncher,hasLauncher,launcherPics} from './games/arsenal.js';
export const schema={shop:"button",view:"button",finish:"u8",peek:"bool"};// peek: my test hook, opens the store past the menu
export const starts={shop:"Period",view:"PadBack"};

// prices in spoins: my pick, tuned to read as a premium tier ladder.
// Weapons are games/arsenal.js's launchers (their sell keys); finishes are this file's paint.
export const weapons=[
 {kind:"gun",key:"rocket",name:"Rocket",line:"Standard impact rocket. Where every crew starts.",price:0,accent:"#c9b56a",stat:"BLAST 1x"},
 {kind:"gun",key:"meteor",name:"Meteor",line:"A wide blast with a 4.35 m radius. Whole floors go.",price:400,accent:"#ff5a1f",stat:"BLAST 4.35 m"},
 {kind:"gun",key:"faultline",name:"Faultline",line:"Three blasts spread across a wall. Facades peel off.",price:500,accent:"#19e0cf",stat:"3 WARHEADS"},
 {kind:"gun",key:"deepbore",name:"Deep Bore",line:"Cuts through layers, then blasts the interior.",price:700,accent:"#ffa216",stat:"PENETRATOR"},
 {kind:"gun",key:"raygun",name:"Ray Gun",line:"Tap to blast a hole. Sweep to cut through walls. Hold steady for a bigger Nova blast.",price:500,accent:"#cc8aff",stat:"CONTINUOUS"}
];
export const finishes=[
 {key:"",name:"Field Issue",line:"Olive enamel, yellow proof band. Standard kit.",price:0,accent:"#c9b56a"},
 {key:"finish_arctic",name:"Arctic",line:"Gloss white enamel. The band burns ice-cyan.",price:250,accent:"#7fe6ff"},
 {key:"finish_neon",name:"Neon Riot",line:"Carbon black. A magenta band that glows in the dark.",price:250,accent:"#ff4fd2"},
 {key:"finish_ember",name:"Obsidian Ember",line:"Volcanic black, molten veins that pulse while you aim.",price:350,accent:"#ff8a2a"},
 {key:"finish_chrome",name:"Mirror Chrome",line:"Polished to a mirror. The whole street rides the tube.",price:450,accent:"#e6eef5"},
 {key:"finish_gilded",name:"24K Gilded",line:"Solid gold leaf, black band. For the heist that paid.",price:600,accent:"#ffc94a"}
];
// shell index in launcher.js / suit.js: 0 field, 1 gilded, 2 ember, 3 arctic, 4 neon, 5 chrome
const skinOf={"":0,finish_gilded:1,finish_ember:2,finish_arctic:3,finish_neon:4,finish_chrome:5};

const gold="#ffc94a",ink="#0a0f16";
let ui=null,shown=false,flash=0,flashName="",pick=null;
const owned=f=>f.kind==="gun"?hasLauncher(f.key):!f.key||!!me?.owns?.includes(f.key)||!!(room.build&&me?.builds);
// Spawn draws its own confirmation over the game. Launching that
// prompt is not a receipt. Only the updated inventory grants the item.
let request=null;
const retryMs=12000;
function unlock(f){
 const at=Date.now();
 if(request&&!request.failed&&at-request.at<retryMs)return;
 const q={key:f.key,name:f.name,at,failed:false,room:room.name,round:s.admitted};
 request=q;flash=0;
 try{
  const result=open("spawn:buy/"+f.key);
  if(result===false)q.failed=true;
  else if(result&&typeof result.then==="function")result.then(ok=>{if(ok===false)q.failed=true;},()=>{q.failed=true;});
 }catch(e){q.failed=true;}
 if(!q.failed)cue("cdn/sfx-soft-metal-latch-click-ui.mp3",.56);
}

// each item's studio render: one painted launcher, cut free, then recolored per item and uploaded
const pics={"":"cdn/value.b814c0a1a2aca81e342218e8e7830578e0a0b51850d372b102e933c4d1ac6818.png",
 ...launcherPics,
 finish_arctic:"cdn/value.bae6b341be70404b99ab48670bd3eba620923fd7462edcfe38db4e9f2845a928.png",
 finish_neon:"cdn/value.9da14547240e55c3b55742be083d29592d41c3416feb235e55f896f010689eeb.png",
 finish_ember:"cdn/value.de8efa6e4b03787e4be93212931e1049514923714cde986e50514f1f9ba9226a.png",
 finish_chrome:"cdn/value.1141ee3c1d647dd957a3cdd449c6dc482b070758a4f5f424060934fa33e5de1e.png",
 finish_gilded:"cdn/value.8f702ddc51fa91a7048de08493a941e14d3f2d354e98d77674982139ff295d5b.png"};
const vault="cdn/value.8151301735f73227c9b2a27f7c2ac84ed73922c81d66bf9af105317ad1509ac4.png";
// tiers by price, my pick
const tierOf=f=>f.price<=0?["STANDARD","#9aa4ad"]:f.price<=250?["RARE","#4fa8ff"]:f.price<=500?["EPIC","#b86bff"]:["LEGENDARY","#ffb02e"];
// bars on the hero: launchers by what they do, finishes by how they show (0..1, my picks)
const bars={rocket:[["POWER",.35],["RADIUS",.3],["PIERCE",.2]],meteor:[["POWER",.8],["RADIUS",1],["PIERCE",.25]],
 raygun:[["POWER",.94],["RADIUS",.77],["PIERCE",1]],
 faultline:[["POWER",.65],["RADIUS",.85],["PIERCE",.35]],deepbore:[["POWER",.9],["RADIUS",.55],["PIERCE",1]],
 "":[["SHINE",.15],["GLOW",0],["FLEX",.2]],finish_arctic:[["SHINE",.6],["GLOW",.55],["FLEX",.5]],finish_neon:[["SHINE",.3],["GLOW",1],["FLEX",.7]],
 finish_ember:[["SHINE",.4],["GLOW",.85],["FLEX",.8]],finish_chrome:[["SHINE",1],["GLOW",.1],["FLEX",.85]],finish_gilded:[["SHINE",.9],["GLOW",.2],["FLEX",1]]};
const css=`
@keyframes armFloat{0%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-9px) rotate(.5deg)}100%{transform:translateY(0) rotate(-1.5deg)}}
@keyframes armSweep{0%{transform:translateX(-120%) skewX(-20deg)}55%{transform:translateX(260%) skewX(-20deg)}100%{transform:translateX(260%) skewX(-20deg)}}
@keyframes armPulse{0%{opacity:.55}50%{opacity:1}100%{opacity:.55}}
@keyframes armIn{0%{opacity:0;transform:translateX(-24px)}100%{opacity:1;transform:translateX(0)}}
.armcard{position:relative;overflow:hidden;cursor:pointer;border-radius:10px;background:linear-gradient(180deg,#161f2b,#0c121a);border:1px solid #ffffff14;transition:transform .14s,border-color .14s,box-shadow .14s;}
.armcard:hover{transform:translateY(-4px);border-color:#ffffff55;box-shadow:0 10px 26px #000a;}
.armcard:active{transform:translateY(-1px) scale(.98);}
.armshine{position:absolute;top:0;bottom:0;left:0;width:35%;background:linear-gradient(90deg,transparent,#ffffff2e,transparent);animation:armSweep 3.6s ease-in-out infinite;pointer-events:none;}
.armbtn{transition:filter .12s,transform .12s;}
.armbtn:hover{filter:brightness(1.15);transform:translateY(-1px);}
.armbtn:active{transform:scale(.97);}
`;
const img=(k,fit)=>"background:url(\""+(pics[k]||pics[""])+"\") center/"+(fit||"contain")+" no-repeat;";
const look=()=>"";

function build(){
 const card=(f,i)=>{
  const [tn,tc]=tierOf(f);
  const pic=spawn({style:"position:absolute;left:4%;right:4%;top:6%;bottom:30%;"+img(f.key)+look(f,"0 6px 8px")});
  const glow=spawn({style:"position:absolute;left:10%;right:10%;top:20%;bottom:28%;background:radial-gradient(ellipse,"+f.accent+"40,transparent 70%);"});
  const strip=spawn({style:"position:absolute;left:0;right:0;bottom:0;height:3px;background:"+tc+";box-shadow:0 0 12px "+tc+";"});
  const tier=spawn({text:tn,style:"position:absolute;left:8px;top:7px;font:900 9px sans-serif;letter-spacing:1.6px;color:"+tc+";"});
  const name=spawn({text:f.name,style:"position:absolute;left:9px;bottom:22px;font:900 14px sans-serif;color:white;text-shadow:0 1px 4px #000;"});
  const tag=spawn({text:"",style:""});
  const shine=tn==="LEGENDARY"?[spawn({class:"armshine",style:""})]:[];
  const card=spawn({press:{},class:"armcard",style:"",children:[glow,pic,...shine,tier,name,tag,strip]});
  return {card,tag,f,i};
 };
 const guns=weapons.map(card),paints=finishes.map(card),cards=[...guns,...paints];
 const close=spawn({text:"✕",press:{},class:"armbtn",style:"pointer-events:auto;flex:none;width:46px;height:46px;display:flex;align-items:center;justify-content:center;font:900 16px sans-serif;color:#e8edf2;border:1px solid #ffffff40;border-radius:50%;background:#ffffff10;"});
 const head=spawn({style:"display:flex;align-items:center;justify-content:space-between;gap:12px;",children:[
  spawn({style:"display:flex;align-items:center;gap:12px;",children:[
   spawn({text:"◆",style:"font:900 26px sans-serif;color:"+gold+";text-shadow:0 0 18px #ffb300;animation:armPulse 2.4s infinite;"}),
   spawn({children:[
    spawn({text:"THE ARMORY",style:"font:900 italic clamp(18px,5.2vw,30px) sans-serif;letter-spacing:1px;color:#fff3d1;text-shadow:0 0 22px #ffb30088,0 2px 0 #7a4a00;line-height:1;"}),
    spawn({text:"BUY ONCE  ·  ALL DEMOLITION MAPS",style:"font:800 9.5px sans-serif;color:"+gold+"bb;letter-spacing:2px;margin-top:5px;"})]})]}),
  close]});
 // the hero: whatever card you picked, big, floating on its pedestal
 const heroGlow=spawn({style:""}),heroPic=spawn({style:""}),heroTier=spawn({text:"",style:""}),heroName=spawn({text:"",style:""}),
  heroLine=spawn({text:"",style:"font:500 13px sans-serif;color:#c4cfda;line-height:1.4;margin-top:6px;max-width:330px;"}),
  heroBars=spawn({style:"margin-top:12px;display:flex;flex-direction:column;gap:7px;max-width:300px;",children:[]}),
  heroBtn=spawn({press:{},class:"armbtn",text:"",style:""});
 const pedestal=spawn({style:"position:absolute;left:8%;right:8%;bottom:6%;height:16%;border-radius:50%;background:radial-gradient(ellipse,#ffffff1a,#ffffff05 55%,transparent 70%);border-top:1px solid #ffffff22;"});
 const stage=spawn({style:"",children:[heroGlow,pedestal,heroPic]});
 const note=spawn({text:"",style:"font:600 12px sans-serif;color:#e3e7ee;line-height:16px;min-height:16px;margin-top:7px;"});
 const info=spawn({style:"flex:1;display:flex;flex-direction:column;justify-content:center;padding:2px 4px;min-width:0;",children:[heroTier,heroName,heroLine,heroBars,heroBtn,note]});
 const hero=spawn({style:"",children:[stage,info]});
 const section=(title,sub)=>spawn({style:"display:flex;align-items:baseline;gap:10px;margin:16px 0 9px;",children:[
  spawn({text:title,style:"font:900 12px sans-serif;letter-spacing:3px;color:white;"}),
  spawn({style:"flex:1;height:1px;background:linear-gradient(90deg,"+gold+"66,transparent);"}),
  spawn({text:sub,style:"font:700 10px sans-serif;color:#8796a5;letter-spacing:.5px;"})]});
 const g1=spawn({style:""}),g2=spawn({style:""});
 g1.children=guns.map(c=>c.card);g2.children=paints.map(c=>c.card);
 const sheet=spawn({scroll:{},style:"",children:[head,hero,section("LAUNCHERS","Switch in play"),g1,section("FINISHES","Fits every launcher"),g2]});
 const pill=spawn({press:{},text:"◆ ARMORY",class:"armbtn",style:""});
 return {storeVersion:1,cards,close,sheet,note,pill,hero,heroGlow,heroPic,heroTier,heroName,heroLine,heroBars,heroBtn,stage,info,g1,g2};
}

let heroKey=null;
const rebuildingSpeedrun=()=>s.speedrun&&(s.pendingReset||s.syncing);
function draw(t){
 const phone=!!pointer.touch||canvas.width<700;
 const live=!s.lesson&&!s.story&&!s.zombies&&s.ready&&!s.entering&&!s.lobby&&!s.playing&&!s.help&&!s.loading&&!rebuildingSpeedrun()&&s.game!==3;
 const pillShown=live&&!shown&&!s.hidden&&!s.padPanel&&!s.odMenu&&!s.scout&&!s.bindingOpen&&!simpleHud(s)&&!cabHud(s);
 // Clear the Menu target below the score, or the ship instructions.
 const pillTop=canvas.width<700?(s.game===5?130:118):phone?98:12;
 panelButtons.armoryPill=pillShown?ui.pill:null;
 dress(ui.pill,pillShown?"position:absolute;top:calc(env(safe-area-inset-top) + "+pillTop+"px);right:calc(env(safe-area-inset-right) + 14px);pointer-events:auto;padding:"+(phone?"15px 16px":"7px 13px")+";border-radius:999px;font:900 "+(phone?13:11)+"px sans-serif;letter-spacing:1.4px;color:"+ink+";background:linear-gradient(135deg,#fff0b8,#ffc94a 45%,#d98f10);border:1px solid #fff6;box-shadow:0 2px 16px #ffb30088,inset 0 1px 0 #fff8;":"display:none;");
 write(ui.pill,pad.active?'◆ ARMORY  '+glyph('Back'):phone?"◆ ARMORY":"◆ ARMORY  .");
 dress(ui.sheet,shown?css+"position:absolute;z-index:6000;pointer-events:auto;overflow:auto;animation:armIn .22s ease-out;background:linear-gradient(90deg,#05080cf0 0%,#070b10e6 60%,#070b10c8 100%),url("+vault+") center/cover;"+(phone?"inset:0;padding:calc(env(safe-area-inset-top) + 14px) calc(env(safe-area-inset-right) + 14px) 18px 14px;":"left:0;top:0;bottom:0;width:clamp(695px,62vw,820px);padding:26px 32px;border-right:2px solid "+gold+"88;box-shadow:6px 0 40px #ffb30033;"):"display:none;");
 if(!shown)return;
 const cols=phone?(canvas.width>=560?3:2):5;
 dress(ui.g1,"display:grid;grid-template-columns:repeat("+cols+",minmax(0,1fr));gap:10px;");
 dress(ui.g2,"display:grid;grid-template-columns:repeat("+(phone?2:3)+",minmax(0,1fr));gap:10px;");
 const cur=t.armory.finish;
 const isOn=f=>f.kind==="gun"?currentLauncher().key===f.key:skinOf[f.key]===cur;
 for(const c of ui.cards){
  const f=c.f,have=owned(f),on=isOn(f),sel=pick===f;
  dress(c.card,"position:relative;aspect-ratio:"+(f.kind==="gun"||phone?1.3:2)+";min-height:108px;"+(on?"border-color:"+f.accent+";box-shadow:0 0 0 1px "+f.accent+",0 0 22px "+f.accent+"55;":sel?"border-color:#ffffff88;":""));
  write(c.tag,on?"✓ EQUIPPED":have?"OWNED":"◆ "+f.price);
  dress(c.tag,"position:absolute;left:9px;bottom:8px;font:900 10px sans-serif;letter-spacing:1.2px;color:"+(on?f.accent:have?"#c4cfda":gold)+";");
 }
 // the hero
 const f=pick||finishes.find(q=>skinOf[q.key]===cur)||finishes[0];
 const [tn,tc]=tierOf(f),have=owned(f),on=isOn(f);
 dress(ui.hero,"display:flex;"+(phone?"flex-direction:column;":"")+"gap:10px;margin-top:16px;padding:12px;border-radius:14px;background:radial-gradient(circle at 30% 50%,"+f.accent+"22,transparent 60%),linear-gradient(180deg,#ffffff0a,#ffffff03);border:1px solid #ffffff18;");
 dress(ui.stage,"position:relative;flex:0 0 "+(phone?"auto":"54%")+";height:"+(phone?Math.min(158,Math.round(canvas.height*.19)):250)+"px;");
 dress(ui.heroGlow,"position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,"+f.accent+"55,transparent 62%);animation:armPulse 3s ease-in-out infinite;");
 dress(ui.heroPic,"position:absolute;inset:4% 2% 10% 2%;"+img(f.key)+look(f,"0 14px 14px")+"animation:armFloat 4.5s ease-in-out infinite;");
 write(ui.heroTier,tn+(f.kind==="gun"?"  ·  LAUNCHER":"  ·  FINISH"));
 dress(ui.heroTier,"display:inline-block;align-self:flex-start;font:900 10px sans-serif;letter-spacing:2px;color:"+tc+";padding:4px 8px;border:1px solid "+tc+"88;border-radius:4px;background:"+tc+"18;");
 write(ui.heroName,f.name.toUpperCase());
 dress(ui.heroName,"font:900 italic "+(phone?26:32)+"px sans-serif;color:white;margin-top:8px;line-height:1;text-shadow:0 0 20px "+f.accent+"77;");
 write(ui.heroLine,f.line);
 if(heroKey!==f){
  heroKey=f;
  ui.heroBars.children=(bars[f.key]||[]).map(([n,v])=>spawn({style:"display:flex;align-items:center;gap:10px;",children:[
   spawn({text:n,style:"width:56px;font:900 9.5px sans-serif;letter-spacing:1.5px;color:#8fa0b0;"}),
   spawn({style:"flex:1;height:6px;border-radius:3px;background:#ffffff14;overflow:hidden;",children:[
    spawn({style:"width:"+Math.max(4,v*100)+"%;height:100%;border-radius:3px;background:linear-gradient(90deg,"+f.accent+"88,"+f.accent+");box-shadow:0 0 8px "+f.accent+";"})]})]}));
 }
 const elapsed=request?Date.now()-request.at:0;
 const busy=request&&!request.failed&&elapsed<retryMs;
 const same=request?.key===f.key;
 const dots=".".repeat(1+Math.floor(Math.max(0,elapsed)/400)%3);
 write(ui.heroBtn,on?"✓  EQUIPPED":have?"EQUIP":busy?(same?"OPENING":"PLEASE WAIT")+dots:
  "◆ "+f.price+(same?"   RETRY":"   UNLOCK"));
 dress(ui.heroBtn,"pointer-events:auto;position:relative;cursor:pointer;margin-top:12px;align-self:flex-start;width:min(100%,222px);min-height:48px;text-align:center;padding:15px 16px;border-radius:8px;font:900 14px sans-serif;letter-spacing:2px;"+(busy&&!have?"color:#ffe8ac;background:#302612;border:1px solid #ffcb62;cursor:progress;":on?"color:"+ink+";background:"+f.accent+";box-shadow:0 0 22px "+f.accent+"66;":have?"color:white;background:#ffffff1a;border:1px solid #ffffff55;":"color:"+ink+";background:linear-gradient(135deg,#fff0b8,#ffc94a 45%,#d98f10);box-shadow:0 4px 22px #ffb30077,inset 0 1px 0 #fffa;"));
 write(ui.note,have?(s.lobby?.menu&&f.kind==="gun"?(f.key==="rocket"?"Free at the start of every round":"Start with Rocket. Choose "+f.name+" in All weapons."):
  time.now<flash?flashName:on?"Ready to use":"Yours in every room"):
  busy?(!same?"Waiting for "+request.name+" checkout":elapsed<4000?"Opening Spawn checkout…":"Still waiting for Spawn. Confirm in the pop-up."):
  same?(request.failed?"Checkout couldn’t open. Tap Retry.":"No checkout window? Tap Retry."):
  me?.builds?"Free for makers · "+f.price+" Spoins for players":"One-time unlock · Confirm in Spawn");
}

function equip(t,f){
 if(f.kind==="gun"){
  if(equipLauncher(f.key)){cue("cdn/sfx-heavy-steel-rifle-bolt-racked-metallic-clack.mp3",.7);flash=time.now+2.4;flashName=f.name+" loaded  ·  fire away";}
  return;
 }
 const k=skinOf[f.key];
 if(t.armory.finish!==k){t.armory.finish=k;cue("cdn/sfx-heavy-steel-rifle-bolt-racked-metallic-clack.mp3",.7);}
 flash=time.now+2.4;flashName=f.name+" equipped"+(k?"  ·  look at your launcher":"");
}

export function step(t,dt){
 if(!me||t.player!==me)return;
 try{if(ui)ui.pill.style;}catch(e){ui=null;}
 if(ui&&(!ui.heroBtn||!ui.note||!ui.storeVersion)){try{destroy(ui.sheet);destroy(ui.pill);}catch(e){}ui=null;}
 if(!ui)ui=build();
 const a=t.armory;
 // A late inventory sync isn't a purchase. Equip only the requested
 // item, and never carry a delayed checkout into a new round.
 if(request&&me.owns?.includes(request.key)){
  const received=request;request=null;
  if(shown&&pick?.key===received.key&&received.room===room.name&&received.round===s.admitted){
   cue("cdn/sfx-gold-coins-pour-cash-register-ching.mp3",.8);equip(t,pick);flashName=pick.name+" is yours";
  }
 }
 const home=s.lobby?.menu&&!s.routing&&!s.joinDeadline&&!s.promoOpen&&!s.bindingOpen&&!s.wantBindings;
 const live=home||!s.lesson&&!s.story&&!s.zombies&&!rebuildingSpeedrun()&&(a.peek||s.ready&&!s.entering&&!s.lobby&&!s.playing&&!s.loading&&s.game!==3);
 const toggle=s.openShop||a.shop.pressed||ui.pill.press.pressed;
 if(shown&&(s.closeShop||ui.close.press.pressed||!live||s.help)){
  setOpen(false);s.editorDelay=.12;s.editorSamples=2;
 }
 else if(toggle&&live&&(home||!s.help&&!s.odMenu&&!s.scout)&&!s.padPanel)setOpen(!shown);
 s.openShop=s.closeShop=false;
 if(shown){
  write(ui.close,pad.active?glyph('B'):'✕');
  for(const c of ui.cards)if(c.card.press.pressed){
   if(pick!==c.f)cue("cdn/sfx-soft-metal-latch-click-ui.mp3",.45);
   pick=c.f;
   if(ui.sheet.scroll.y>0)ui.sheet.scroll.y=0;
   if(owned(c.f))equip(t,c.f);
  }
  if(ui.heroBtn.press.pressed){
   const f=pick||finishes.find(q=>skinOf[q.key]===a.finish)||finishes[0];
   if(owned(f))equip(t,f);else unlock(f);
  }
 }
 s.finish=a.finish;
 draw(t);
}
function setOpen(v){
 shown=v;s.armory=v;
 if(v){
  lens.eye.look.locked=false;
  if(!s.lobby&&s.tool!==0&&!s.carrying)s.tool=0;
  cue("cdn/sfx-heavy-steel-gun-locker-door-swing-open-creak.mp3",.6);
 }
}
