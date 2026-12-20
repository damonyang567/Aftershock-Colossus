import {skipView} from './skip.js';
import {collectCues,collectPrompt} from './collectFeedback.js';
import {callSite,lastChoice,inCall} from './lastCall.js';
import {powerSite} from './power.js';
import {keyLabel} from '../games/bindings.js';
import {glyph} from '../games/pad.js';
import {state} from '../state.js';
import {upgradePrice} from './combat/arsenal.js';
import {placement} from './visual/placement.js';
// Last Ride Out 2 / simulation.js, Line 4's three replies and epilogue.
const tape=['I’M WALKING HOME.','THE STREET’S DARK.','LEAVE A PORCH LIGHT ON?'];
const mint='#85ffdf',gold='#ffca68',cyan='#76f4ff';
const clamp=n=>Math.max(0,Math.min(1,n));

// Match quickKnife's planted reach and aim cone. The extra lunge depends
// on footing, so don't promise it. Only trace an in-range, facing target,
// reusing the result while the simulation tick and aim are unchanged.
function knifeReady(w,p,nav){
 const g=p.gear;
 if(w.phase!=='playing'||w.wave!==1||!w.enemies?.length||!nav.clear||!g||
    p.rescueAt||p.knifeUntil>w.time||state.zKnifeLeft>0||state.zPendingSwap!=null||
    g.cycle||g.draw||g.edgeMaskHi||g.post||g['g'+g.slot]===12||w.lastCall?.stage==='record')return false;
 const lesson=nav.knifeLesson??={};
 if(w.frame!=null&&lesson.frame===w.frame&&lesson.seed===w.seed&&
    lesson.id===p.id&&lesson.life===p.respawn&&lesson.yaw===w.yaw)return lesson.ready;
 lesson.frame=w.frame;lesson.seed=w.seed;lesson.id=p.id;lesson.life=p.respawn;lesson.yaw=w.yaw;
 const yaw=w.yaw??0;
 for(const e of w.enemies){
  if(!(e.hp>0)||e.dead||e.falling||e.action>=10||e.kind>1||!(Math.abs(e.y-p.y)<1.12))continue;
  const x=e.x-p.x,z=e.z-p.z,d2=x*x+z*z;
  if(!(d2>0&&d2<=1.95*1.95))continue;
  if(-x*Math.sin(yaw)-z*Math.cos(yaw)>=.72*Math.sqrt(d2)&&nav.clear(p,e))return lesson.ready=true;
 }
 return lesson.ready=false;
}
function knifeTitle(touch){
 return touch?'Tap KNIFE now':(state.zPad?glyph('R3'):keyLabel('fly'))+' · Knife now';
}
function quietPlay(w,p,nav){
 return !w||!p?.gear||!(p.hp>0)||p.away||p.flightOwner||p.bloomTicks||!nav||
  w.phase!=='playing'&&w.phase!=='break'||nav.awaitingStart||nav.soloPaused||
  state.entering||state.loading||state.syncing||state.pendingReset||
  state.hidden||state.zExit||state.zChartLock||state.zChartHeld||state.zMapTap;
}

// World prices are separate from the action line. Like station.fitSign,
// find just the existing local label at each cabinet, never its body.
// Keep the owner's latest distance fade when the player can pay again.
const galeSign={height:1.54},vesperSign={height:1.55};
const quiet='display:none;pointer-events:none;visibility:hidden;';
function releaseSign(sign){
 const t=sign.label;
 if(placement(t)&&t.style===quiet)t.style=sign.style;
 sign.label=null;sign.checked=undefined;
}
function quietSign(sign,site,frame){
 if(!site){if(sign.label)releaseSign(sign);return;}
 const y=site.y+sign.height;
 const at=placement(sign.label);
 if(!at||Math.abs(at.x-site.x)+Math.abs(at.y-y)+Math.abs(at.z-site.z)>.05){
  if(at)releaseSign(sign);
  if(frame!=null&&sign.checked===frame)return;
  sign.checked=frame;sign.label=null;
  for(const t of near([1,site.x,y,site.z],.05,'text')){
   if(!t.style)continue;
   if(sign===galeSign?t.text?.startsWith('GALE POST')||t.text?.startsWith('★ RARE DRAW'):
      t.text?.startsWith('VESPER  ·')){sign.label=t;break;}
  }
 }
 const t=sign.label;
 const style=t?.style;
 if(style&&style!==quiet){sign.style=style;t.style=quiet;}
}

// Inside a shop's use radius the HUD skips callPrompt entirely. Bind the
// existing two-line action box only when its native control group mounts.
// No second overlay, input target, or change to the station's Use quote.
let actionBox,waiting=false;
function bindAction(){
 // The tree can be retained across runs, or mounted after the first
 // snapshot. Look once for an existing panel, then only at new groups.
 const initial=!waiting&&typeof having==='function';
 const groups=initial?having('children'):changed('children');
 waiting=true;
 for(const group of groups){
  const items=group.children;
  if(!(items?.length>=10))continue;
  let knife,fire,line;
  for(const item of items){
   if(!item)continue;
   if(item.press){
    if(item.text==='KNIFE')knife=item;
    if(item.text==='FIRE')fire=item;
   }else{
    const row=item.children;
    if(row?.length===4&&row[0]?.text!=null&&row[1]?.text!=null&&row[2]?.children?.length===1)line=item;
   }
  }
  if(knife&&fire&&line){
   waiting=false;
   return {line,knife,title:line.children[0],note:line.children[1]};
  }
 }
}
const sight='position:absolute;pointer-events:none;left:50%;top:calc(50% + 34px);transform:translateX(-50%);'+
 'text-align:center;white-space:nowrap;padding:4px 9px;background:#08121edb;border-radius:3px;';
function focusAction(w,p,hideDraw,hideUpgrade){
 let style=actionBox?.line.style;
 if(style===undefined){
  actionBox=null;
  if(!w||typeof changed!=='function')return;
  actionBox=bindAction();
  style=actionBox?.line.style;
 }
 const a=actionBox;
 if(!a||style===undefined)return;
 const {line,title,note}=a,sub=note.style,current=title.text,detail=note.text;
 // Restore only our own changes. A new HUD layout or a new purpose for
 // the action line (revive, warning, receipt) belongs to the HUD again.
 if(style!==quiet&&style!==sight)a.layout=style;
 if(sub!==quiet)a.caption=sub;
 // A points change can update only the deficit. The ordinary knife cue
 // has an empty second line when it takes over from a station in range.
 if(current!==a.replacement||!detail)a.original=current;
 const text=a.original,nav=state.outbreakNav;
 const live=!quietPlay(w,p,nav)&&!a.layout?.startsWith('display:none');
 const shop=live&&(hideDraw&&(text.startsWith('Mystery draw')||text==='Gale Post · 500 pts'||text==='Gale Post'&&p.gear.slot===2)||
  hideUpgrade&&text.startsWith('VESPER  ·  '));
 const close=shop&&knifeReady(w,nav.interaction?.player===p?nav.interaction.point:p,nav);
 const combat=close||live&&(text.endsWith(' · Knife now')||text==='Tap KNIFE now');
 const layout=combat?sight:shop?quiet:a.layout;
 const caption=close?quiet:a.caption;
 a.replacement=close?knifeTitle(!a.knife.style?.startsWith('display:none')):text;
 if(current!==a.replacement)title.text=a.replacement;
 if(sub!==caption)note.style=caption;
 if(style!==layout)line.style=layout;
 // The early break can append two suggestions below Ready. Keep the
 // hold instruction and any usable offer, including a free ticket.
 if(live&&w.phase==='break'&&(hideDraw||hideUpgrade)&&detail?.includes('Gale Post')&&
    (text.startsWith('Wave ')||text.startsWith('Last Stand clear'))){
  const cut=detail.indexOf(hideDraw?'Gale Post':'Vesper');
  if(cut>=0)note.text=detail.slice(0,cut).replace(/[\s·/]+$/,'');
 }
 a.active=combat||shop;
 if(!w)actionBox=null;
}
function guideFrame(){
 const w=state.zombies&&state.outbreak;
 if(!w&&!actionBox&&!galeSign.label&&!vesperSign.label)return;
 const p=w&&w.phase!=='lost'&&w.players?.find(a=>a.id===w.localId);
 const g=p?.gear,nav=state.outbreakNav;
 const hideDraw=g&&!g.post&&p.points<500&&!(p.treat===2&&p.treatTicks>0);
 const hideUpgrade=g&&!g.cycle&&p.points<upgradePrice(g);
 let gale,vesper,shop=false;
 const here=p&&nav?.interaction?.player===p?nav.interaction.point:p;
 if((hideDraw||hideUpgrade)&&w.stations)for(const a of w.stations){
  if(!(hideDraw&&a.kind==='gale'||hideUpgrade&&a.kind==='vesper'))continue;
  const d2=(a.x-here.x)**2+(a.y-here.y)**2+(a.z-here.z)**2;
  if(!(d2<14*14))continue;
  if(d2<3*3)shop=true;
  if(a.kind==='gale')gale=a;
  else if(d2>2*2||vesperSign.label)vesper=a;
 }
 // Most frames have no reason to read HUD styles or text at all.
 if(!w||actionBox?.active||shop||w.wave===1&&nav?.knifeLesson?.ready||
    w.phase==='break'&&w.wave<=3&&(hideDraw||hideUpgrade))focusAction(w,p,hideDraw,hideUpgrade);
 quietSign(galeSign,gale,w?.frame);
 quietSign(vesperSign,vesper,w?.frame);
}
if(typeof on==='function'&&typeof near==='function')on('frame',guideFrame);

export function callPrompt(w,p,nav,use,mini,jump,direction){
 if(quietPlay(w,p,nav))return null;
 if(knifeReady(w,p,nav))return {title:knifeTitle(use==='USE'),note:'',tone:gold,urgent:true};
 const r=skipView(w,nav);
 if(!w.powerOn){
  if(!nav.solo)return null;
  if(r?.g.noticeTime>0)return {title:r.g.notice,note:'Line 4',tone:mint,urgent:true};
  if(w.skip?.knocked)return null;
  if(lastChoice(w,p,nav)===2)return {title:use+'  Knock for Skip',note:'Up to 35 HP',tone:mint,caption:'KNOCK',enable:true};
  const site=callSite(w,nav);
  if(site&&Math.hypot(p.x-site.x,p.z-site.z)<12&&Math.abs(p.y-site.y)<1.85)
   return {title:direction(p,site,w.yaw)+'  Knock for Skip',note:'Line 4   ·   Up to 35 HP',tone:gold};
  return null;
 }
 const c=w.lastCall,mode=c?.stage;
 if(mode==='done'){
  if(c.age<3.6)return {title:'Last Call   +1,160',note:'14s shield',urgent:true,tone:mint};
  if(c.age>=3.9&&c.age<5.75||c.age>=7.4&&c.age<9.25)return {
   title:'LINE 4',note:c.age<6?'“I ONLY ASKED FOR ONE.”':'“I MADE IT HOME.”',tone:cyan};
  const calls=nav.solo?collectPrompt(w,p,nav,use,mini,direction,lastChoice(w,p,nav)===2):null;
  if(calls?.enable)return calls;
  if(r?.dog.delivering)return {title:'Skip',note:r.dog.delivering==='carry'?'On his way back':'Fetching',tone:mint};
  if(r?.g.noticeTime>0)return {title:'Skip',note:'Crouch facing a drop to call him',tone:cyan};
  return calls;
 }
 const home=mode==='tape',site=home?powerSite(nav,w):callSite(w,nav);
 if(!site)return null;
 const choice=lastChoice(w,p,nav);
 if(choice)return {title:use+'  '+(home?'Play the tape':'Answer Line 4'),
   note:home?'Light up base':mini?'Jump on flash':'Last Call   ·   Jump on each flash',
   tone:mint,caption:home?'PLAY':'CALL',enable:true};
 if(mode==='record'&&inCall(p,site,nav)&&!p.gear?.post&&!p.gear?.cycle){
  const k=c.ticks,count=c.echoes+'/3',flash=c.active&&k<=12;
  const answered=c.hit&p.mark,early=!answered&&c.tried&p.mark;
  const title=answered?'Reply sent':early?'Jumped early':flash?jump+'   JUMP NOW':mini?'Jump on flash':'Jump on the flash';
  const note=early?'Wait for two notes':c.miss&&k>17?'Missed   ·   Try again':
   c.echoes&&k>16?'“'+tape[c.echoes-1]+'”':'LINE 4   ·   '+count;
  return {title,note,progress:clamp((43-k)/30.6),tone:answered||flash?mint:gold,urgent:true};
 }
 const there=direction(p,site,w.yaw);
 if(home&&r?.g.noticeTime>0&&r.dog.joined)
  return {title:'Skip is coming home',note:mini?'One fetch per round':'One fetch per round   ·   Crouch facing a drop',tone:mint,urgent:true};
 if(home&&r?.dog.pose&&!r.dog.joined){
  const q=r.dog.pose,spot={x:q.p[0],y:q.y,z:q.p[1]};
  const near=Math.hypot(p.x-spot.x,p.z-spot.z)<12;
  if(near&&c.age<5.5)return {title:direction(p,spot,w.yaw)+'   Catch Skip',note:c.age<1.8?'“'+tape[2]+'”':'He fetches drops',tone:gold,urgent:true};
 }
 if(home)return {title:there+'   Play tape',note:c.age<4?'“'+tape[2]+'”':'Return to power',tone:cyan,urgent:c.age<4};
 if(mode==='record')return {title:there+'  '+(c.active?'Cover crew':'Return to ring'),note:'Last Call   ·   '+c.echoes+'/3',tone:gold};
 // A short reminder near the feeder, then let gunplay have the screen.
 const first=nav.powerNotice>0&&w.time-nav.powerNotice<7;
 if(!first&&Math.hypot(p.x-site.x,p.z-site.z)>12&&w.time%15>2.7)return null;
 return {title:there+'   Last Call',note:first?'LINE 4   “BASE? ARE YOU THERE?”':'Answer Line 4',tone:cyan};
}
// Original sound.js, lastCall(line,beat).
export function callNote(local,line,beat2){
 const steps2=[[0,7,12,16],[4,9,16,14],[7,4,12,0]];
 const hz3=293.665*2**(steps2[line][beat2]/12),answer=beat2===3;
 local('sine',hz3*1.008,hz3,answer?.86:.44,beat2<2?.19:.26);
 local('triangle',hz3*2.01,hz3*2,.23,.067,.004,3200);
 if(beat2>=2)local('sine',hz3*(answer?1.5:.5),hz3*(answer?1.5:.5),.53,.13,.045);
}
// The same tick, expired and rare post cues as the donor's sound.post.
function mark(tone,step){
 tone('noise',0,0,.055,.24,0,3900);
 tone('triangle',970-step*39,254,.096,.125);
}
// Use the existing voice budget. Last Light v3 audio.js: the lantern's
// descending / rising glass pair, the door latch and the post's tick.
function crewNote(tone,kind){
 if(kind==='ping'){mark(tone,4);return;}
 if(kind==='gate'){
  tone('noise',0,0,.094,.15,0,2300);
  tone('triangle',305,147,.14,.056,.018,840);
  tone('noise',0,0,.46,.06,.032,630);
  tone('sine',134,104,.245,.032,.054);
 }
 const down=kind==='down';
 for(const [i,hz] of (down?[740,493]:[493,740]).entries())
  tone('sine',hz*1.018,hz,.79,.102,.065+i*.085,2400);
}
export function receiverSound(){
 let ticks=0,echoes=0,playing=false,stage='',age=0,powered=false,heard=null;
 return (w,p,warm,tone,nav)=>{
  const c=w.lastCall,cue=w.zCrew?.cue;
  if(cue!==heard){
   heard=cue;
   // Consume muted edges too. Never cover a Guard command or tape beat,
   // or replay a ping after a tab resume, respawn or delayed checkpoint.
   if(cue&&warm&&!nav?.solo&&cue.frame<=w.frame&&w.frame-cue.frame<=7&&
      !(w.guardCode&8)&&c?.stage!=='record'&&!(w.powerOn&&!powered))crewNote(tone,cue.kind);
  }
  // Last Ride Out quest.announce calls post("open") for the whole team.
  // Only a witnessed off-to-call transition should trigger it. The nearby
  // switch's seven-note response is scheduled separately by breakerChord.
  if(warm&&!powered&&w.powerOn&&!c){
   tone('sine',164,48,.34,.36);
   tone('noise',0,0,.18,.48,.026,1020);
   tone('triangle',69,241,.44,.17,.07);
  }
  powered=!!w.powerOn;
  if(!c){echoes=ticks=age=0;playing=false;stage='';return;}
  const on=c.stage==='record'&&c.active&&inCall(p,callSite(w,nav),nav);
  if(nav?.solo&&c.stage==='done')collectCues(w,nav,warm,tone);
  if(warm&&c.stage==='done'){
   if(stage==='tape'){
    tone('sine',132,61,.3,.36);
    for(const hz of [611,617,913])tone('sine',hz,hz*.997,1.6,.093,.017);
    tone('triangle',422,1880,.83,.12,.035,2600);
   }else if(stage==='done'){
    if(age<3.9&&c.age>=3.9)mark(tone,5);
    if(age<7.4&&c.age>=7.4)mark(tone,1);
   }
  }else if(warm&&c.echoes===echoes+1)callNote(tone,echoes,3);
  else if(on&&warm&&stage!=='record')mark(tone,0);
  else if(on&&warm&&playing&&c.echoes===echoes){
   if(c.miss&&ticks<10&&c.ticks>30){
    tone('noise',0,0,.13,.37,0,1530);
    tone('sine',206,46,.23,.25,.31);
   }
   if(ticks>32&&c.ticks<=32)callNote(tone,echoes,0);
   if(ticks>22&&c.ticks<=22)callNote(tone,echoes,1);
   if(ticks>12&&c.ticks<=12)callNote(tone,echoes,2);
  }
  ticks=c.ticks;echoes=c.echoes;playing=on;stage=c.stage;age=c.age;
 };
}
