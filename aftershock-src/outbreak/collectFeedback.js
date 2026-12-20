import {collectState,claimSite} from './collect.js';
import {inReach,landed} from './windfalls.js';
import {state as game} from '../state.js';
const mint='#85ffdf',sky='#b6e8ff',gold='#ffe268';
const names=['Surge Pay','Shatter','Full Restock','Fortify','Overdrive','Shockwave'];
export const powerName=kind=>names[kind-4];
export const callPrice=w=>300*Math.min(w.wave,40);
export function collectPrompt(w,p,nav,use,mini,direction,near){
 const r=collectState(w,nav);
 if(!r||r.g.quest.firstLight)return null;
 const g=r.g,c=g.quest.calls,l=g.lights.corner,price=callPrice(w),can=p.points>=price;
 if(near){
  const cost=price.toLocaleString('en-US');
  r.shown={price,frame:w.frame};
  const corner=r.corner?direction(p,r.corner,w.yaw):'';
  const tip=l?.owned?'3 shields   ·   Anywhere':!r.corner?'3 shields   ·   Power side':
   mini?'Power side   ·   Light '+corner:'Power side   ·   Light '+corner+' for both';
  return {title:(can?use+'  ':'')+'Collect Call   ·   '+cost,
   note:can?tip:'Need '+(price-p.points).toLocaleString('en-US')+(price-p.points===1?' more point':' more points'),
   tone:can?gold:sky,enable:can,urgent:true,caption:'BUY'};
 }
 // A live catch takes priority over the previous call's instructions.
 // Both landings grant the same power-up. Only the shield can differ.
 const a=c.left&&w.pickups.find(a=>a.call&&a.until>w.time);
 if(a){
  const left=Math.min(Math.ceil((Math.round(a.until*20)-w.frame)/20),Math.ceil(a.gold||0));
  const way=direction(p,a,w.yaw),value=a.call.shield,name=powerName(a.kind);
  const progress=left>0?a.gold/a.window:0;
  if(a.fork){
   const f={x:a.fork.p[0],y:a.fork.y,z:a.fork.p[1]},far=direction(p,f,w.yaw);
   return {title:'✦ 8s '+way+'    ◆ '+(left>0?'14s':'8s')+' '+far,
    note:name+' + shield'+(left>0?'  ·  '+left+'s gold':''),
    progress,urgent:true,tone:left>0?gold:sky};
  }
  return {title:name+' + '+value+'s shield',
   note:way+'  ·  '+(left>0?'Gold fades in '+left+'s':'Call '+a.call.index+' / 3'),
   progress,tone:value===14?gold:sky,urgent:true};
 }
 if(g.noticeTime>0&&g.notice){
  const [title,note]=g.notice.split('\n');
  if(title.includes('3 DROPS WITH SHIELDS'))return {title:c.localLeft?'3 shields   ·   Anywhere':'3 shields   ·   Power side',
   note:mini?'Take gold on third':'Third call   ·   Take gold for 14s',tone:gold,urgent:true};
  return {title:title.replace('BACK TO POWER SIDE','POWER SIDE').replace('LINE 4 OR POWER SIDE','ANYWHERE').replace('CORNER ST LIT','CORNER LIT'),
   note:title.startsWith('CORNER')?'New calls work on both sides':note||'',tone:mint,urgent:true};
 }
 if(r.corner&&!l?.owned&&g.world===r.east&&Math.hypot(p.x-r.corner.x,p.z-r.corner.z)<=12&&Math.abs(p.y-r.corner.y)<1.85){
  return {title:'Corner light   ·   '+l.detail.split(' ').at(-1),note:mini?'Lure 3 here':'Lure three into the light',tone:gold};
 }
 if(c.left&&g.world===r.east&&!c.localLeft&&r.home&&w.time%8<2.5)
  return {title:direction(p,r.home,w.yaw)+'   Power side',note:c.left+(c.left===1?' call left':' calls left'),tone:sky};
 if(w.wave>=12&&!c.left&&!g.rainCheck?.active&&r.available&&r.site&&w.time%16<2.2)
  return {title:direction(p,r.site,w.yaw)+'   Collect Call',note:c.sign,tone:gold};
 return null;
}
// Last Ride Out 2 sound.js / post and lantern. Flush the current
// simulation event at most once, and skip it entirely after a cold start.
export function collectCues(w,nav,warm,tone){
 const r=collectState(w,nav);
 if(!r||!r.cues.length)return;
 if(warm&&w.time>=r.cueAt&&w.time-r.cueAt<.35)for(const [cue,step] of r.cues){
  if(cue==='tick'){
   tone('noise',0,0,.055,.24,0,3900);tone('triangle',970-step*39,254,.096,.125);
  }else if(cue==='open'){
   tone('sine',164,48,.34,.36);tone('noise',0,0,.18,.48,.026,1020);tone('triangle',69,241,.44,.17,.07);
  }else if(cue==='take'){
   tone('noise',0,0,.13,.37,0,1530);tone('sine',206,46,.23,.25,.31);tone('sine',430,1220,.27,.16);
  }else if(cue==='rare'){
   tone('sine',132,61,.3,.36);
   for(const hz of [611,617,913])tone('sine',hz,hz*.997,1.6,.093,.017);
   tone('triangle',422,1880,.83,.12,.035,2600);
  }else if(cue==='lit'){
   tone('noise',0,0,.09,.23*step,0,2350);tone('triangle',87,616,.44,.21*step,.018,1060);
   for(const [i,hz] of [370,554,831,1245].entries()){
    tone('sine',hz*1.018,hz,1.78,.102*step,.065+i*.085,2400);
    tone('sine',hz*2.01,hz*1.995,.63,.042*step,.082+i*.085,3100);
   }
  }
 }
 r.cues.length=0;
}

// Last Light windfallSound.scores, including Milk Run and Hush Bell.
// The normal score already plays the spoken take. Reinforce its attack
// and answer the voice with the token's own notes on the shared limiter.
const replies=[
 {bass:61.74,bend:1.008,slide:.11,notes:[[0,988],[.068,1480],[.217,1245],[.285,1976]]},
 {bass:46.25,bend:1.94,slide:.021,notes:[[0,370],[.137,523],[.187,740]]},
 {bass:73.42,bend:.51,slide:.017,notes:[[0,587],[.093,880],[.167,1175],[.222,1319],[.268,1760]]},
 {bass:53,bend:1.41,slide:.013,notes:[[0,528],[.097,792],[.193,1188]]},
 {bass:57,bend:1.018,slide:.19,notes:[[0,337],[.058,505],[.11,758]]},
 {bass:41.2,bend:1.195,slide:.31,notes:[[0,329.63],[.255,987.77]]}
];
const notes=new Map();
let receipt=null,run,user,life,seen;
function hush(){
 for(const [voice,gain] of notes){
  voice.onended=null;voice.disconnect();gain.disconnect();voice.stop();
 }
 notes.clear();
}
export function clearReceipt(){
 hush();receipt=null;seen=undefined;
}
export function powerChord(kind,device){
 const score=replies[kind-4],ac=device?.ac;
 if(!score||ac?.state!=='running'||!device.bus)return;
 hush();
 const start=ac.currentTime;
 function strike(hz,end,slide,delay,length,level,type='sine'){
  const voice=ac.createOscillator(),gain=ac.createGain(),at=start+delay;
  voice.type=type;
  voice.frequency.setValueAtTime(hz,at);
  voice.frequency.exponentialRampToValueAtTime(end,at+slide);
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(level,at+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,at+length);
  voice.connect(gain);gain.connect(device.bus);
  notes.set(voice,gain);
  voice.onended=()=>{notes.delete(voice);voice.disconnect();gain.disconnect();};
  voice.start(at);voice.stop(at+length+.015);
 }
 // Use Last Light's attack and answer timings within the same voice
 // budget. The upper strike also makes the accent audible on phones.
 const {bass,bend,slide,notes:phrase}=score,bell=kind===9;
 strike(286,bass,.019,0,bell?.65:.3,bell?.25:.16);
 if(kind===5)strike(1470,101,.043,.064,.21,.084,'triangle');
 else strike(458,bass*2,.029,.004,.22,.09);
 for(const [delay,hz] of phrase){
  const pitch=hz*.75;
  strike(pitch*bend,pitch,slide,(kind===6?.79:.94)+delay,
   bell?.61:kind===7?.19:.38,bell?.095:.061,kind===5||kind===7?'triangle':'sine');
 }
}
function paused(){
 return game.zExit||game.syncing||game.pendingReset||game.hidden||game.loading||
  game.playing||game.cinema||game.entering||game.lobby?.waiting||game.outbreakNav?.soloPaused;
}
const waiting={waiting:true,mat:9,at:0,x:0,y:0,z:0};
function bellHint(w,p){
 // A collectible still underfoot after the landing grace is waiting for
 // an exposed target. Trust the writer's decision instead of tracing the
 // entire crowd again on every display frame, especially in a crew.
 const nav=game.outbreakNav;
 if(!nav?.clear||p.gear?.edgeMaskHi||!w.pickups?.length)return null;
 for(const a of w.pickups)if(a.kind===9&&landed(w,a)){
  const site=a.fork?claimSite(w,p,a,nav):a;
  if(site!==a||inReach(p,a,nav))return waiting;
 }
 return null;
}
// One confirmed receipt for the whole crew. Never replay an old chime on
// a cold join, a corrected bank, respawn, unpause or identical redraw.
export function powerReceipt(w){
 let p=w.players?.[0];
 if(p&&p.id!==w.localId)p=w.players.find(q=>q.id===w.localId);
 if(!p||p.away||p.flightOwner||!(p.hp>0)||w.phase==='lost'||paused()){
  if(seen!==undefined)clearReceipt();
  return null;
 }
 if(notes.size&&(!game.sound||game.opted===false))hush();
 if(seen===undefined||run!==w.seed||user!==p.id||life!==p.respawn){
  clearReceipt();run=w.seed;user=p.id;life=p.respawn;seen=w.event||0;
 }else if(w.event>seen){
  for(let i=(w.events?.length||0)-1;i>=0;i--){
   const e=w.events[i];
   if(e.seq<=seen)break;
   if(e.kind!==131||!replies[e.mat-4]||Math.round(e.at*20)<(w.eventFloor||0)||
      !(w.time-e.at>=-.001&&w.time-e.at<.45)||!Number.isFinite(e.x+e.y+e.z))continue;
   receipt=e;
   if(game.zombies&&game.sound&&game.opted!==false){
    // Resolve the already-running mix only on a take. Presentation and
    // simulation can both be loaded headless, without an audio device.
    const at=performance.now();
    import('../audio.js').then(({shipBus})=>{
     if(receipt===e&&game.zombies&&game.sound&&game.opted!==false&&!paused()&&performance.now()-at<180)powerChord(e.mat,shipBus());
    }).catch(hush);
   }
   break;
  }
  seen=w.event;
 }
 // The rolling event floor gates new cues. A confirmed 1.85 s receipt
 // and its reply outlive the normal 15-frame transport window.
 if(receipt&&(w.time<receipt.at-.001||receipt.seq>w.event||w.eventFloor>w.frame)){
  hush();receipt=null;
 }
 if(receipt&&w.time-receipt.at>=1.85)receipt=null;
 return receipt||bellHint(w,p);
}
