import {simpleHud} from './games/loadout.js';
import {pad as controller,glyph as g,fence} from './games/pad.js';
import {focusRing,panelButtons,queuePanel,overlayShown,kitPicture,deckChanged} from './games/padMenu.js';
import {keyHints,keyRevision,mappedInputs,slingLoad,retryLift,changingPack,portalHint,canClearPortals,chargeTarget,detonating} from './games/bindings.js';
import {state as s} from './state.js';
import {stops} from './od/stops.js';
import {clockText,rail} from './games/rounds.js';
import {rigHint} from './games/contract.js';
import {matter} from './solid/matter.js';

const off='display:none;pointer-events:none;',base='position:absolute;pointer-events:none;box-sizing:border-box;';
const flex='display:flex;align-items:center;',center=flex+'justify-content:center;';
const aqua='#70e6db',ink='#09212d',white='#faf8ed',muted='#adcad3',amber='#ffcb79',red='#ff9279';
const tools=['Rocket','Cutter','Torch','Vortex','Charge','Build','Strike','Sledge','Cannon','Sling','Winch','Portals','Gravity'];
const decks=['SUN','SLIDES','SEA','SKY','GALLERY','SUITE','HELM','BOW','GARDEN','GAMES','MOTORS','STERN','SUN','SUBSEA','BILGE','SUN'];
const rides=['slide','jet','car','heli'];
// Jet heading relative to the sights. A look to port puts the bow on the right.
const bow=['↑','↗','→','↘','↓','↙','←','↖'];
const actions=[2,3,4,1,5,6];
const choices=['Ride the slide','Ride a jet ski','Drive the car','Fly the heli','Break pool glass','Open the vault','Flood lounge','Sink the ship','Start pumps','Restore ship','Fly freely','Back to pool'];
function box(text='',press=false,children=null){
 const node={style:off};
 if(children)node.children=children;else node.text=text||' ';
 if(press)node.press={};
 return spawn(node);
}
const hatch=box('',true),status=box(),cue=box(),kit=box('',true);
const title=box('ODYSSEY'),headline=box(),close=box('×',true),foot=box();
const tabs=[box('Deck lift',true),box('Rides & ship',true)];
const cells=stops.map(()=>{const label=box(),sub=box();return {label,sub,button:box('',true,[sub,label])};});
const panel=box('',false,[title,headline,close,...tabs,...cells.map(c=>c.button),foot]);
const veil=box('',true,[panel]);
panelButtons.deck=[close,...tabs,...cells.map(c=>c.button)];
panelButtons.ship=[hatch,kit];
const at=(x,y,w,h)=>base+'left:'+Math.round(x)+'px;top:'+Math.round(y)+'px;width:'+Math.round(w)+'px;height:'+Math.round(h)+'px;';
const type=(size,color=white,weight=700)=>'font:'+weight+' '+size+'px sans-serif;color:'+color+';white-space:nowrap;';
const mono=(size,color=aqua)=>'font:700 '+size+'px monospace;letter-spacing:1px;color:'+color+';white-space:nowrap;';
const touch='pointer-events:auto;cursor:pointer;border-radius:6px;';
const hover='&:hover{border-color:#92ece1;background:#275564;color:white;}&:active{background:#397782;}';
let tab=0,focus=0,opened=false,visible=false,signature='';
let picture=null;
function hideBar(){hatch.style=kit.style=status.style=cue.style=off;}
function done(){s.odMenu=false;opened=false;picture=null;veil.style=off;signature='';}
function choose(i){
 s.padDeckPending=picture;
 if(!tab)s.odGo=i;
 else if(i<4)s.odBoard=s.odRide?.type===rides[i]?'exit':rides[i];
 else if(i<10)s.odAction=actions[i-4];
 else if(i===10)picture.toggleFlight=s.touch.fly=true;
 else s.odGo=0;
 done();
}
function condition(q){
 if(!q)return '';
 const amount=Math.round(q.flood*100);
 if(q.pumps)return 'PUMPS ON   '+amount+'%';
 if(q.sinking||q.flood>0)return 'FLOOD   '+amount+'%';
 return '';
}
// The blue tube crosses low over its exit. The orange lane has room
// for a forward launch. Check the actual takeoff, independent of the lift.
function runup(x,y,z){return x>10.5&&x<13.5&&y>43.6&&y<46.5&&z>42&&z<50;}
function jumpHint(phone,q,label){
 if(s.fly||s.hookLine||s.syncing)return label;
 const run=s.airRun;
 if(run){
  if(run.land)return label||run.d.toFixed(1)+' m across   ·   '+run.peak.toFixed(1)+' m up';
  if(s.tool===0&&q?.breach<0&&runup(run.x,run.y,run.z)&&s.viewerZ<run.z)
   return 'Shoot the pool glass in midair';
  return 'Rocket jump   ·   '+Math.round(run.d)+' m across';
 }
 if(s.tool!==0||s.wait>0||label&&!s.odHint?.startsWith('E'))return label;
 const jump=phone?'Tap ↑ twice':'Double-tap Space';
 const again=label?(phone?'USE':'E')+'  Ride again   ·   ':'';
 if(runup(s.viewerX,s.viewerY,s.viewerZ))return again+jump+' to rocket jump';
 if(s.viewerX>5&&s.viewerX<=10.5&&s.viewerY>44&&s.viewerY<46.5&&s.viewerZ>46&&s.viewerZ<50)
  return again+'Rocket jump at orange exit';
 if(!label&&s.map===0&&s.lastShot<0&&Math.abs(s.viewerZ-stops[0].z)<4)
  return (phone?'Drag to aim':'Click to fire')+'   ·   '+jump+' to rocket jump';
 return label;
}
function bar(x,y,w,h,phone,q){
 const r=s.odRide,small=w<600,tight=h<440,wide=w>850;
 // In a narrow Speedrun keep the ride controls below the timing strip.
 const inset=small||tight?10:20,left=x+inset,top=y+inset+(s.speedrun&&canvas.safeArea[2]<560?96:0);
 const name=r?({jet:'Jet ski',car:'Coupe',heli:'Helicopter',slide:'The Drop'})[r.type]:tools[s.tool]||'Tools';
 const reading=r?Math.round(Math.abs(r.speed||0)*3.6)+' km/h':s.fly?'Flying':'';
 const warning=s.speedrun?(q?.pumps?'PUMPS ON':''):condition(q);
 const timer=!s.speedrun&&s.roundTime!=null?clockText(s.roundTime):'';
 const chip='background:#071f2ceb;border:1px solid #9bcbd54a;border-radius:6px;';
 const bh=phone?43:36,bw=phone?93:113;
 hatch.text=controller.active?g('Right')+'  Decks':phone?'☰   Decks':'H    Decks';
 hatch.style=at(left,top,bw,bh)+touch+center+chip+type(14,aqua,800)+hover;
 if(hatch.press.pressed)queuePanel(s.touch,'help');
 kit.style=at(left+bw+5,top,phone?88:100,bh)+center+chip+type(13)+(!r?touch+hover:'');
 const underway=r?.type==='jet'&&(Math.abs(r.x)>33||Math.abs(r.z)>184);
 kit.text=name+(underway?'  '+bow[Math.round(r.pan*4/Math.PI)&7]:!r&&phone?'  ›':'');
 if(!r&&kit.press.pressed)queuePanel(s.touch,'next');
 const text=[warning,reading,timer].filter(Boolean).join('   ·   ');
 status.style=text?at(left,top+bh+5,Math.min(w-2*inset,Math.max(bw,Math.round(text.length*7.5+20))),26)+chip+center+mono(11,warning?amber:white):off;
 status.text=text;
 let label=s.odHint||'';
 if(phone){
  if(r)label=r.type==='slide'?'Steer to lean':r.type==='heli'?'Stick to steer   ·   ↑ ↓ Altitude':r.type==='car'?'Stick to drive   ·   STOP to brake':'Stick to steer   ·   Tap BOOST';
  else if(label.startsWith('E'))label=label.replace(/^E\s*·\s*/,'USE   ');
  else if(label.startsWith('J'))label=label.includes('Pool deck')?'Decks   ·   Jet ski or pool':'Decks   ·   Rides & ship';
 }
 if(!r)label=jumpHint(phone,q,label);
 if(!phone&&!label){
  label=wide?'M   Next view    ·    E   Use    ·    J   Jet ski    ·    K   Sink ship    ·    F   Fly    ·    Q   Tools':'M Views  ·  E Use  ·  J Jet ski  ·  K Sink';
 }
 if(underway&&!q?.pumps&&!q?.sinking&&!q?.leaks)
  label=phone?'Drag to aim   ·   FIRE at the waterline':'Mouse to aim   ·   Shoot the waterline   ·   E to exit';
 // The ship has its own tool strip. Keep the same pack status when
 // a player changes to mouse or touch and lifts another object.
 const lifting=!r&&s.tool===9&&s.carrying;
 const clear=!r&&!s.odHint&&!s.hookLine&&!s.airRun;
 const portals=clear&&s.tool===11,winch=clear&&s.tool===10,brush=clear&&s.tool===5;
 const remote=clear&&chargeTarget();
 if(controller.active)label='';
 else if(brush){
  label=matter[s.mat][0]+'   ·   '+(phone?'USE':keyHints('E'))+' to change';
  if(wide&&!phone)label+='   ·   Right-click  Erase';
 }
 else if(winch)label=phone?rigHint(true,true):keyHints(rigHint(false,true));
 else if(remote)label=detonating||(phone?'USE':keyHints('E'))+(remote==='pack'?'  Detonate thrown pack':'  Detonate charges');
 else if(portals){
  // Retain nearby ride and grapple instructions. On open deck the
  // keyboard and phone need the same live gate status as the pad.
  label=portalHint(small&&!phone);
  if(!phone){
   if(wide)label+='   ·   Click  Cyan   Right-click  Coral';
   if(canClearPortals())label+='   ·   '+keyHints('E')+'  Clear';
  }
 }
 else if(lifting){
  const hand=slingLoad(s);
  label=hand?changingPack||(phone?'USE':keyHints('E'))+(hand.armed?'  Disarm':'  Arm')+'   ·   Release to throw':
   retryLift?'Release to retry':'Hold to lift';
 }
 else if(!phone)label=keyHints(s.hookLine?.tap?"A / D   Swing    ·    Tap V again to launch":label);
 if(!controller.active&&!phone&&s.streetLens?.eye?.look?.locked===false)
  label=pointer.buttons&3?'Release the mouse button to resume aim':'Click to resume aim';
 const cy=phone||small?top+bh+(text?37:8):y+h-54;
 const toolHint=lifting||portals||remote||winch||brush;
 const cw=Math.min(w-2*inset,Math.ceil(label.replace(/ +/g,' ').length*(toolHint?7.6:small?6.4:7.1)+32));
 cue.text=label;
 cue.style=label?at(phone||small?left:x+(w-cw)/2,cy,cw,32)+center+chip+type(toolHint?14:small?12:13,white,600):off;
}
function menu(x,y,w,h,phone,q){
 const entering=!opened;
 if(entering){
  overlayShown(s,'deck',true);
  picture=null;opened=true;tab=0;focus=Math.max(0,Math.min(stops.length-1,s.map||0));signature='';
 }
 const short=h<475,narrow=w<560;
 const cols=narrow&&(controller.active||h>=460)?2:4;
 if(close.press.pressed||!entering&&(controller.B.pressed||controller.Start.pressed)){
  done();overlayShown(s,'deck',false);return;
 }
 let keys=null;
 for(const t of having('walk'))if(t.player===me){keys=mappedInputs(t.walk);break;}
 // Confirm the cell that was drawn. Navigation and a simultaneous
 // tab change must never substitute a different ship action.
 const current=kitPicture(s,'kit');
 if(!entering&&picture&&!s.syncing&&!s.pendingReset&&!deckChanged(s,picture,current)){
  if(controller.A.pressed||keys?.stunts.pressed||keys?.det.pressed){choose(focus);fence();return;}
  for(let i=0;i<cells.length;i++)if(cells[i].button.press.pressed&&cells[i].button.style!==off){choose(i);return;}
 }
 picture=current;
 for(let i=0;i<tabs.length;i++)if(tabs[i].press.pressed){tab=i;focus=0;}
 if(keys?.next.pressed||!entering&&controller.tab){tab=1-tab;focus=0;}
 const count=tab?choices.length:stops.length;
 if(!entering&&controller.active){
  focus=(focus+controller.dx+controller.dy*cols+count)%count;
 }
 if(keys){
  const dir=+keys.rightKey.pressed-keys.leftKey.pressed+cols*(+keys.downKey.pressed-keys.upKey.pressed);
  focus=(focus+dir+count)%count;
 }
 const text=condition(q);
 const token=[x,y,w,h,phone,tab,focus,text,keyRevision(),s.fly,!!picture.load,s.odRide?.type,q?.vault,q?.sinking,q?.pumps,q?.lounge>=0,q?.breach>=0].join('/');
 if(signature===token)return;
 signature=token;
 const total=Math.ceil(count/cols),gap=short?4:7,pad=short||narrow?11:20;
 const width=Math.min(745,w-(short||narrow?16:54));
 const inside=width-2*pad;
 const header=short?33:narrow?42:49;
 const th=short?32:40,footer=phone?(short?0:30):short?24:45;
 const before=pad+header+th+gap*2;
 // Keep compact pad cells readable. Scroll by whole rows around the
 // focus, retaining the original cell indices through display changes.
 const rows=controller.active?Math.max(1,Math.min(total,Math.floor((h-before-footer-pad-16+gap)/(42+gap)))):total;
 const first=Math.min(total-rows,Math.max(0,Math.floor(focus/cols)-Math.floor(rows/2)));
 const row=Math.min(tab?77:69,Math.floor((h-before-footer-pad-(rows-1)*gap-16)/rows));
 const height=before+row*rows+(rows-1)*gap+footer+pad;
 const cw=(inside-gap*(cols-1))/cols;
 const small=cw<139,tiny=cw<112;
 veil.style=base+'inset:0;z-index:4500;pointer-events:auto;background:#03111c8c;';
 panel.style=at(x+(w-width)/2,y+(h-height)/2,width,height)+'pointer-events:auto;background:linear-gradient(145deg,#113645fa,#071c2afc 75%);border-radius:13px;border:1px solid #90cad362;box-shadow:0 14px 50px #00101c80;';
 title.text=picture.load?'Travel drops load':rows<total?'ODYSSEY   '+(focus+1)+' / '+count:'ODYSSEY';
 title.style=at(pad,pad,inside-60,header-5)+flex+(picture.load?type(14,amber,800):type(rows<total?15:short||narrow?17:23,white,900)+'letter-spacing:'+(rows<total?1:3)+'px;');
 headline.text=text||'SHIP DIRECTORY';
 headline.style=inside<430?off:at(pad+178,pad,inside-245,header-5)+flex+mono(11,text?amber:aqua);
 close.text=controller.active?g('B'):'×';
 close.style=at(width-pad-41,pad-3,41,header-1)+touch+center+type(close.text.length>1?14:25,white,500)+'border:1px solid #ffffff32;background:#ffffff0c;'+hover;
 for(let i=0;i<2;i++){
  const selected=i===tab;
  tabs[i].style=at(pad+i*(inside+gap)/2,pad+header,(inside-gap)/2,th)+touch+center+type(short?13:15,selected?ink:white,800)+'background:'+(selected?aqua:'#264755')+';border:1px solid #94ced042;'+(selected?'':hover);
 }
 for(let i=0;i<cells.length;i++){
  const {label,sub,button}=cells[i];
  if(i>=count||i<first*cols||i>=(first+rows)*cols){button.style=off;continue;}
  const hot=!phone&&focus===i,active=tab&&i<4&&s.odRide?.type===rides[i],danger=tab&&(i===7||i===6);
  const tint=danger?red:tab&&i>=8?amber:aqua;
  const subline=controller.active?row>=60&&cw>=139:row>=48&&cw>=110;
  button.style=at(pad+(i%cols)*(cw+gap),before+(Math.floor(i/cols)-first)*(row+gap),cw,row)+touch+
   'display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;padding:0 '+(tiny?4:small?8:12)+'px;border:1px solid '+(hot?tint:'#98d6e425')+';background:'+(hot?'#244c5a':danger?'#442f32':'#ffffff0b')+';'+(hot&&controller.active?focusRing:'')+hover;
  const state=tab&&(i===4&&q?.breach>=0?'DRAINED':i===5&&q?.vault?'OPEN':i===6&&q?.lounge>=0?'BREACHED':i===7&&q?.sinking?'SINKING':i===8&&q?.pumps?'RUNNING':'');
  const tag=tab?(state||(i<4?'RIDE':i<8?'INCIDENT':i<10?'RECOVERY':'TRAVEL')):decks[i];
  sub.text=tab?tag:((i<9?'0':'')+(i+1))+'   /   '+tag;
  sub.style=subline?mono(10,tint):off;
  const value=tab?(active?'Exit ride':i===10?(s.odRide?'Exit ride':s.fly?'Land':'Fly freely'):choices[i]):stops[i].name;
  label.text=value;
  label.style=controller.active?type(small?14:15,subline?white:tint)+'white-space:normal;line-height:1.05;':
   type(Math.min(tiny?11:small?13:15,Math.max(9,Math.floor((cw-(tiny?9:small?16:24))/(value.length*.52)))),subline?white:tint);
 }
 foot.style=footer?at(pad,height-pad-footer+5,inside,footer-3)+flex+type(controller.active?(inside<340?12:14):narrow||short?11:13,muted,600):off;
 const guide=phone?(tab?'Tap an action to use it.':'Tap a destination to travel there.'):narrow||short?'WASD Move  ·  Enter Select  ·  Q Tab  ·  H Close':'WASD   Navigate     ·     Enter   Select     ·     Q   Switch tab     ·     H   Close';
 foot.text=controller.active?(inside<340?'':g('D')+' Move    ')+g('A')+' Select    '+g('RB')+' Tab    '+g('B')+' Back':phone?guide:keyHints(guide);
}
export function step(){
 const live=!s.zombies&&s.game===5&&s.opted&&!s.padPanel&&!s.bindingOpen&&s.ready&&!s.loading&&!s.lobby&&!s.entering&&!s.playing&&!s.armory&&(!s.hidden||s.odMenu);
 if(!live){
  if(visible){hideBar();done();visible=false;}
  return;
 }
 visible=true;
 const [x,y,w,h]=canvas.safeArea;
 const width=Math.min(w,canvas.width-x-rail());
 if(s.odMenu){hideBar();menu(x,y,width,h,pointer.touch&&!controller.active,s.status?.ship);}
 else{
  if(opened){done();overlayShown(s,'deck',false);}
  if(simpleHud(s))hideBar();
  else bar(x,y,width,h,pointer.touch,s.status?.ship);
 }
}
