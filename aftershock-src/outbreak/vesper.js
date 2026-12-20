// Last Ride Out, actionPrompt.js and simulation.js temper()/process().
// The HUD observes the live gear bank. A purchase receipt alone must
// never promise an upgrade to a downed player or a returning guest.
import {stats,upgradePrice} from './combat/arsenal.js';
import {commas} from '../games/rounds.js';
import {dress,write} from '../games/kept.js';
import {postNotice,postReceipt} from './gale.js';
import {wallReceipt} from './wall.js';
import {state} from '../state.js';

// Temper retains Last Light's damage, magazine and reload table. The
// additional rate increase applies only to the interval of a real shot.
// Preserve the arsenal's fractional carry and Loomswift's short pair gap.
const rates=[1,1.15,1.27,1.39,1.52,1.65],hz=360000;
export function tierDelay(w){
 return w.energy==='blade'?w.delay:Math.max(.05,w.delay/rates[w.tier]);
}
export function finishShot(g,serial){
 if(serial===undefined||serial===g.serial||!g['t'+g.slot]||g.cycle||g.reload)return;
 const w=stats(g['g'+g.slot],g['t'+g.slot]);
 if(!w||w.energy==='blade'||w.pairGap&&(w.size-g['a'+g.slot])%2)return;
 const saved=Math.round(w.delay*hz)-Math.round(tierDelay(w)*hz);
 g.cooldown=Math.max(0,Math.round(g.cooldown*hz)-saved)/hz;
}
function pace(w){
 // Capsize keeps its own weapon cadence. This is a local HUD choice
 // only. The simulation uses the room's map, never this camera state.
 if(state.game===5)return '';
 const gap=w.pairGap||0;
 const gain=Math.round(100*((w.delay+gap)/(tierDelay(w)+gap)-1));
 return '  ·  +'+gain+'% RATE';
}
function result(w,small){
 const label=w.tier===5?'★ T5 MAX':'TIER '+w.tier;
 const bonus=w.energy==='blade'?Math.round(w.damage*3.25)+' CHARGED':
  w.size+' RDS'+pace(w)+(small?'':'  ·  '+(w.energy?w.radius.toFixed(1)+' M SPLASH':w.duration.toFixed(2)+'s RELOAD'));
 return {ink:w.tier===5?'#ffd069':'#efafff',title:label+'  ·  '+w.name,
  note:w.damage+' DMG  ·  '+bonus,progress:0,returned:true};
}

// The existing HUD message sits above the sight, separate from Use. The
// next purchase, its real price and its button stay visible immediately.
// The HUD clears this box each frame and owns it for letters and dialogs.
function showReceipt(v,q,card,small){
 if(!card||!v.message||typeof canvas==='undefined'||!canvas.safeArea||state.zChartLock||state.zMapTap||state.zChartHeld||v.radar?.open||
    q.paperCue&&q.time-q.paperCue.at<4.2&&q.paperRoute?.hint)return false;
 const [x,y,width,h]=canvas.safeArea,room=v.encounterCeiling;
 const span=Math.min(width,(room?.edge??canvas.width)-x)-16;
 // The portrait compass puts its objective below the weapon. Reserve
 // its second line even while it is briefly hidden during tempering.
 const compass=width<490&&h>=width&&v.radar?.phone?v.radar.dy+v.radar.H+137:0;
 const top=Math.max(y+Math.round(h*.21),compass,(room?.kitFoot||0)+5,(v.encounterBottom||0)+5,(v.bannerBottom||0)+5);
 const bottom=top+(small?37:53);
 if(span<180||bottom>canvas.height*.5-22)return false;
 const ink=card.ink;
 // A stepped underline advances on each of the actual eight reel clicks.
 const fill=card.beat==null?100:Math.round(100*(card.beat+1)/9);
 let layout=v.shopLayout;
 if(!layout||layout.x!==x||layout.top!==top||layout.span!==span||layout.ink!==ink||layout.fill!==fill||layout.small!==small){
  const style='position:absolute;pointer-events:none;text-align:center;box-sizing:border-box;'+
  'top:'+top+'px;left:'+(x+8+span*.5)+'px;transform:translateX(-50%);width:max-content;max-width:'+span+'px;'+
  'padding:'+(small?'4px 9px 6px':'7px 16px 9px')+';font:900 '+(small?10:14)+'px/1.25 Arial,sans-serif;'+
  'white-space:pre;letter-spacing:.025em;color:'+ink+';font-variant-numeric:tabular-nums;'+
  'background:linear-gradient('+ink+','+ink+') left bottom/'+fill+'% 3px no-repeat,#08121eef;border-radius:3px;';
  layout=v.shopLayout={x,top,span,ink,fill,small,style};
 }
 dress(v.message,layout.style);
 write(v.message,card.text??=card.title+'\n'+card.note);
 v.bannerBottom=bottom;
 return true;
}

// The first affordable draw already rings off-screen. Give players
// without sound the same lead, and point out the first upgrade too.
const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
function firstStop(r,q,p){
 const g=p.gear;
 if(p.points>r.peak){
  const cost=p.points>=1000&&r.peak<1000?1000:p.points>=500&&r.peak<500?500:0;
  r.peak=p.points;
  if(cost&&q.frame-r.frame<=7&&q.wave<=2&&q.phase==='playing'&&!g.cycle&&!g.post&&
     (cost===500?!g.misses&&!g.declined&&g.slot!==2&&!(p.treat===2&&p.treatTicks>0):upgradePrice(g)===cost)){
   const a=q.stations?.find(s=>s.kind===(cost===500?'gale':'vesper'));
   if(a&&Math.abs(p.y-a.y)<.7&&state.outbreakNav?.onFloor?.(a)){
    r.stop={cost,kind:a.kind,until:q.frame+34,ink:cost===500?'#7affc5':'#efafff',
     title:cost===500?'GALE POST  ·  DRAW READY':'VESPER  ·  T1 READY'};
   }
  }
 }
 const stop=r.stop;
 if(!stop)return;
 if(q.frame>=stop.until||p.points<stop.cost||g.cycle||g.post||q.phase!=='playing'||
    (stop.cost===500?g.slot===2:upgradePrice(g)!==stop.cost)){r.stop=null;return;}
 const a=q.stations?.find(s=>s.kind===stop.kind);
 if(!a)return;
 const x=a.x-p.x,z=p.z-a.z,d=Math.hypot(x,z);
 if(d<2.9||d>18||Math.abs(p.y-a.y)>.7){r.stop=null;return;}
 const turn=Math.round((Math.atan2(x,z)+(q.yaw||0))*4/Math.PI)&7,meters=Math.round(d);
 if(stop.turn!==turn||stop.meters!==meters){
  stop.turn=turn;stop.meters=meters;stop.text=null;
  stop.note=arrows[turn]+' '+meters+'m  ·  '+commas(stop.cost)+' PTS';
 }
 return stop;
}

// Only new receipts from this seat can celebrate a purchase. The wallet
// may also change from a kill on that same step. Never infer a sale from it.
function shopNotice(v,q,p,small){
 if(!v.message)return;
 let r=v.shopNotice;
 if(!r||r.seed!==q.seed||r.id!==p.id||r.seat!==p.seat||r.birth!==p.respawn||
    q.frame<r.frame||q.event<r.event){
  r=v.shopNotice={seed:q.seed,id:p.id,seat:p.seat,birth:p.respawn,event:q.event,peak:p.points};
 }
 const stop=firstStop(r,q,p);
 r.frame=q.frame;
 const g=p.gear;
 if(q.event!==r.event){
  for(let i=(q.events?.length||0)-1;i>=0;i--){
   const e=q.events[i];
   if(e.seq<=r.event)break;
   if(e.owner!==p.id||e.seq>q.event)continue;
   const frame=Math.round(e.at*20);
   if(frame<(q.eventFloor??0)||frame>q.frame||q.frame-frame>=34)continue;
   if(e.kind===109||e.kind===111){r.card=null;break;}
   if(e.kind!==108&&e.kind!==110&&e.kind!==113)continue;
   const card=e.kind===110?postReceipt(e,g):wallReceipt(e,g,state.outbreakNav);
   if(card){r.card=card;r.until=frame+34;break;}
  }
  r.event=q.event;
 }
 if(g.cycle)return;
 if(r.card&&q.frame<r.until)return showReceipt(v,q,r.card,small);
 if(g.post===1||g.post===2){
  if(r.post!==g.post||r.time!==g.postTime||r.roll!==g.seed){
   r.post=g.post;r.time=g.postTime;r.roll=g.seed;r.reel=postNotice(g);
  }
  if(r.reel)return showReceipt(v,q,r.reel,small);
 }
 if(stop&&!v.encounterShown&&!p.rescueAt&&!(g.ads>.18))return showReceipt(v,q,stop,small);
}
export function pressNotice(v,q,p,w,small){
 const g=p.gear;
 if(p.hp<=0||p.away||p.flightOwner||q.phase==='lost'||q.frame<q.eventFloor||(q.localId??p.id)!==p.id){
  v.print=v.shopNotice=null;return;
 }
 const shown=shopNotice(v,q,p,small);
 let a=v.print;
 if(a&&(p.id!==a.id||p.seat!==a.seat||q.seed!==a.seed||p.respawn!==a.birth||q.frame<a.frame||
          a.gun!==w.id||a.slot!==g.slot))a=v.print=null;
 if(g.cycle>0&&w.tier<5){
  if(!a||a.tier!==w.tier+1){
   a=v.print={seed:q.seed,id:p.id,seat:p.seat,birth:p.respawn,slot:g.slot,gun:w.id,tier:w.tier+1};
  }
  a.frame=q.frame;
  // Timers can be restored as float32. Count from the last observed
  // authoritative step, never from a speculative button-down.
  const left=Math.round(g.cycle*20);
  a.returnAt=q.frame+left;
  if(a.left===left&&a.small===small)return a.notice;
  a.left=left;a.small=small;
  const phase=g.cycle>2.12?'LOADING':g.cycle>.79?'TEMPERING':'RETURNING';
  const next=stats(w.id,w.tier+1);
  const fraction=Math.min(.99999,Math.max(0,1-left/56));
  const tip=left>42?'Keep moving':left>15?'+'+(next.damage-w.damage)+' DMG':'Auto-return';
  return a.notice={title:(small?'T':'TIER ')+next.tier+'   ·   '+next.name,
   note:phase+' '+Math.floor(fraction*100+1e-6)+'%  ·  '+(Math.ceil(left/2)/10).toFixed(1)+'s'+
    (small?'':'  ·  '+tip),progress:fraction};
 }
 if(!a)return;
 if(a.tier!==w.tier||q.frame>=a.returnAt+42||shown){v.print=null;return;}
 a.frame=q.frame;
 if(!a.result||a.small!==small){a.result=result(w,small);a.small=small;}
 if(!showReceipt(v,q,a.result,small)&&(!v.message||w.tier===5||p.points<upgradePrice(g)))return a.result;
}
export function pressOffer(p,w,small,key,phone){
 const price=upgradePrice(p.gear);
 if(!price)return {title:'VESPER  ·  TIER 5 MAX',note:w.name+'  ·  '+w.damage+' DMG',enable:false};
 const enabled=p.points>=price&&!p.gear.cycle;
 const short=price-p.points;
 const next=stats(w.id,w.tier+1);
 const label=(enabled&&!phone?'['+key+']  ':'')+'VESPER  ·  '+(small?'':'UPGRADE ')+'T'+next.tier;
 const cost=commas(price)+' PTS';
 const damage=w.damage+' → '+next.damage+' DMG';
 const bonus=next.energy==='blade'?Math.round(next.damage*3.25)+' CHARGED':
  (small?'':w.size+' → ')+next.size+' RDS';
 return {title:small?label+'  /  '+cost:label,enable:enabled,
  note:(small?'':cost+'  ·  ')+(short>0?'Need '+commas(short)+' more  ·  '+next.damage+' DMG':damage+'  ·  '+bonus)};
}
