import {garageAmmoNear,garageAmmoStatus,garageAmmoPrice,rivetLocked} from './garageAmmo.js';
import {vergePrompt} from './verge.js';
import {injuryState,readInjury,drawInjury,showHurtWash,releaseInjury} from './injury.js';
import {xr} from '../games/headset.js';
import {helping,pendingLabel} from './touchpoint.js';
import {bindReadings,readings,releaseReadings} from './waveMeters.js';
import {makeEncounter,showEncounter} from './encounterHud.js';
import {makeRadar,radarStep} from './radar.js';
import {glyph,pad as gamepad} from '../games/pad.js';
import {collimator,sightStyle} from './camera/collimator.js';
import {handStep} from './camera/walking.js';
// This is a view of the room's snapshot. Only the input boxes write back,
// and none of the boxes exist until the first Zombies room is entered.
import {dress,write,settle} from '../games/kept.js';
import {keyLabel} from '../games/bindings.js';
import {pressNotice,pressOffer} from './vesper.js';
import {callPrompt} from './callPrompts.js';
import {boardPrompt} from './boards.js';
import {cutPrompt} from './garden.js';
import {finalePrompt,finaleReturning} from './finale.js';
import {paradePrompt} from './parade.js';
import {rainPrompt} from './rain.js';
import {standPrompt} from './lastStand.js';
import {makeReport,trackRound,drawReport,retryResults} from './debrief.js';
import {bindAwards,scoreFrame,paintReceipts} from './scoreInk.js';
import {commas,rail,thumbs} from '../games/rounds.js';
import {renderTeam} from './teamPanel.js';
import {shortName} from './teamSignals.js';
import {modeFor} from '../games/entry.js';
import {drawPause,closePause,survivalMode} from './pause.js';
import {remaining,stepSeconds} from './survival.js';
import {readyOpen} from './intermission.js';
import {freeDraw,rewardPlate,rewardStatus,releaseRewards} from './rewardHud.js';
import {serviceNear,serviceOffer,printRole,keptPost} from './gale.js';
import {teamOpen,voters} from './crewReady.js';
import {rescueTarget} from './rescue.js';
import {restockState,weapon,stats,wallOffer,galeOdds,keepFee} from './combat/arsenal.js';
import {powerNear} from './power.js';
import {lampPrompt} from './afterglow.js';
import {garageNear,garagePosition,garagePrice,mayPass,beatPrice} from './workshop.js';
import {wallNear} from './wall.js';
import {supplyNear,supplyWait,magPrice} from './supplies.js';

const ink='#0b1016',paper='#fff5df',orange='#ffbe56',red='#ff795d',green='#7affc5',purple='#efafff';
const abs='position:absolute;pointer-events:none;',off='display:none;pointer-events:none;';
const row='display:flex;align-items:center;',center=row+'justify-content:center;',stack='display:flex;flex-direction:column;';
const shade='text-shadow:0 1px 3px #03070af2,0 2px 8px #03070ac9;';
const fixed=abs+'inset:0;',mid=abs+'left:50%;transform:translateX(-50%);text-align:center;';
const plate='background:linear-gradient(110deg,#091119f5,#0b141fd1);border-radius:3px;';
const mono=(px,color=paper)=>'font:800 '+px+'px/1.2 monospace;color:'+color+';white-space:pre;';
const bold=(px,color=paper)=>'font:900 '+px+'px/1.05 sans-serif;color:'+color+';';
const clipped='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
const button='pointer-events:auto;cursor:pointer;'+center+'border:1px solid #fff4;border-radius:5px;background:#0c161fee;'+bold(13)+'&:hover{border-color:#ffce7d;}&:active{background:#fff;color:#0c161f;}';
const clamp=n=>Math.max(0,Math.min(1,n));
const seconds=n=>Math.max(0,Math.ceil(n-.0001))+'s';
function box(text='',style=off,children=null,press=false){
 const b={style};
 if(text)b.text=text;
 if(children)b.children=children;
 if(press)b.press={};
 return spawn(b);
}
const label=()=>box(' ');
const key=text=>box(text,off,null,true);
function gauge(){
 const fill=box();
 return {fill,track:box('',off,[fill])};
}
function meter(bar,fraction,color,h=4){
 dress(bar.track,'height:'+h+'px;background:#ffffff30;overflow:hidden;');
 dress(bar.fill,'height:100%;width:'+Math.round(clamp(fraction)*100)+'%;background:'+color+';');
}
function makeHud(){
 // bindReadings mounts these fills inside the new segmented bars. A box in
 // Spawn has one parent. An invisible gauge would already own its fill.
 const v={made:makeHud,orderedCalls:true,armed:{},hurt:box(),wave:label(),count:label(),points:label(),hp:label(),kills:label(),health:{fill:box()},
  weapon:label(),ammo:label(),reload:label(),mag:{fill:box()},menu:key('MENU'),
  prompt:label(),action:label(),progress:gauge(),hint:label(),danger:box(),message:label(),
  title:label(),map:label(),summary:label(),primary:key('Continue'),back:key('Back to menu'),invite:key('Invite friends'),
  fire:key('FIRE'),aim:key('AIM'),jump:key('↑'),next:key('SWAP'),reloadKey:key('LOAD'),knife:key('KNIFE'),use:key('USE'),keep:key('KEEP')};
 v.encounter=makeEncounter(box);v.duck=key('DUCK');
 bindReadings(v,box,label);bindAwards(v,box,label);
 v.reward=rewardPlate(box);
 v.left=box('',off,[v.round,v.life,v.equip,v.reward.root,v.streak.box]);
 v.archTime=label();
 v.callout=box('',off,[v.prompt,v.action,v.progress.track,v.archTime]);
 v.optical=box();v.marker=box();
 // Outbreak hud.css moves the hairlines, never their thickness. Leave
 // the centre open for the optical dot as the lens comes into alignment.
 const white='background:#fffdf1;box-shadow:0 0 2px #101619,0 0 4px #101619a8;';
 const dot=box('',abs+'width:2px;height:2px;left:-1px;top:-1px;border-radius:50%;'+white);
 v.cross=box('',off,[dot,...[0,90,180,270].map(angle=>box('',abs+'height:2px;width:6px;left:-3px;top:-1px;transform:rotate('+angle+'deg) translateX(1em);'+white))]);
 v.radar=makeRadar();
 v.injury=injuryState();
 v.paintBearing=(i,style)=>dress(v.bearings[i],style?abs+style:off);
 v.bearings=v.injury.hits.map(()=>box('',off,[
  box('',abs+'inset:max(0px,calc(50% - 13vh));transform:var(--turn);opacity:var(--impact);',[
   box('',abs+'inset:0 26% 87%;background:var(--art) center / contain no-repeat;')
  ])
 ]));
 v.play=box('',off,[v.hurt,v.radar.root,v.left,v.kit,v.ink,v.cross,v.optical,v.marker,...v.feedback,v.danger,...v.bearings,
  v.hint,v.encounter.root,v.callout,v.duck,v.fire,v.aim,v.jump,v.next,v.reloadKey,v.knife,v.use,v.keep]);
 v.report=makeReport(box);
 v.reportFrame=box('',off,[v.map,v.title,v.summary,v.report.root,v.primary,v.invite,v.back]);
 v.dialog=box('',off,[v.reportFrame]);
 v.root=box('',off,[v.play,v.dialog,v.message,v.menu]);
 return v;
}

function dialog(v,s,q,p,phone,edge){
 const exit=s.zExit;
 dress(v.play,off);dress(v.message,off);dress(v.menu,off);
 if(!exit&&q?.phase==='lost'){
  drawReport(v,s,q,p,modeFor(room.name)!=='solo',edge,
   s.outbreakNav?.restartUntil>time.now?'Request sent…':(s.zPad?glyph('A')+'    ':phone?'':keyLabel('reset')+'    ')+'Play again',
   (s.zPad?glyph('B')+'    ':'')+'Back to menu',button);
  if(s.touch.reviewZ){
   // Wait until the old confirmation is up and the new layout has
   // been drawn. A held Resume tap cannot fall through to Play again.
   s.touch.reviewZ=!!(pointer.down||gamepad.A.held);
   s.touch.restore=false;
   return;
  }
  if(v.primary.press.pressed)s.touch.restore=true;
  else if(v.back.press.pressed)s.touch.leaveZ=true;
  return;
 }
 dress(v.dialog,off);
 drawPause(s,q,p,phone,edge);
}

// Eight stable headings stay legible even if two stations project to
// the same screen pixel. The viewpoint rotates left as yaw increases.
const compass=['↑','↗','→','↘','↓','↙','←','↖'];
function bearing(p,t,yaw=0){
 return Math.atan2(t.x-p.x,p.z-t.z)+yaw;
}
function distance(p,t){return Math.hypot(p.x-t.x,p.y-t.y,p.z-t.z);}
function direction(p,t,yaw){
 const index=Math.round(bearing(p,t,yaw)*4/Math.PI)&7;
 return compass[index]+' '+Math.round(distance(p,t))+'m';
}
const shops={
 gale:{name:'Gale Post',tone:green,price:500,verb:'Mystery draw'},
 vesper:{name:'Vesper',tone:purple},
 armor:{name:'Armor',tone:'#86dcff',price:1750,verb:'Equip armor'},
 ammo:{name:'Ammo',tone:orange,price:100,verb:'Refill reserves'}
};
import {armorTip} from './combat/armorTip.js';
const shellPrices=[1500,4000,8000],shellTimes=[20,12,7];
// Last Ride Out actionPrompt.teachStasis. Teach only on a catch the
// player can actually make. Cache sight tests across repeated draws.
function teachStasis(v,q,p,nav){
 if(!nav?.solo||!nav.clear||q.phase!=='playing'||q.wave>3||q.enemies.length<2||
    p.gear.cycle||p.rescueAt||p.guardUntil>q.time||p.treat===3&&p.treatTicks>0||
    p.fields&255||p.fields>>>16&15||p.hp<=0||p.away||p.knifeUntil>q.time)return false;
 if(v.lessonNav===nav&&v.lessonFrame===q.frame&&v.lessonSeed===q.seed)return v.lesson;
 v.lessonNav=nav;v.lessonFrame=q.frame;v.lessonSeed=q.seed;
 const opening=q.wave===1;
 let close=false,runner=false,group=0,inReach=0;
 for(const a of q.enemies){
  if(a.dead||a.hp<=0||a.action===10||a.action===11||a.falling===2||a.repulse||a.iceTicks>0)continue;
  const d=distance(p,a);
  if(d>=8||!opening&&d>6.5||!nav.clear(p,a))continue;
  inReach++;
  if(d<=6.5)group++;
  if(d<=4.5){
   close=true;
   if(a.kind===1)runner=true;
  }
  if(group>=3&&close||opening&&runner&&inReach>=2)return v.lesson=true;
 }
 return v.lesson=false;
}
// Last Ride Out actionPrompt.js, earlyShop / firstChoice. Keep the
// first breach quiet. At payout the chart already owns the route, so
// use the existing break caption for the two actual prices instead.
function firstChoice(q,p,w,phone,compact,cost,radar){
 const g=p.gear,free=freeDraw(p),fare=shops.gale.price;
 if(!free&&(p.roundChain?.spent||p.earned>p.points||g.misses||g.declined))return '';
 // A blast can remove a stop before the room relocates it. Reuse
 // the chart's floor check rather than doing a second collision query.
 const tested=radar.seed===q.seed&&radar.tested;
 if(tested?.gale?.ok===false)return '';
 const post=q.stations[0]?.kind==='gale'?q.stations[0]:q.stations.find(a=>a.kind==='gale');
 if(!post||distance(p,post)>=24)return '';
 if(!free&&p.points<fare)return phone?'':'Gale Post · '+commas(fare-p.points)+' pts to go';
 const draw=free?'Free draw':'Draw '+fare;
 if(w.tier>=5||tested?.vesper?.ok===false||!(q.stations[1]?.kind==='vesper'||q.stations.some(a=>a.kind==='vesper')))
  return phone?'':'Gale Post · '+draw;
 const gap=cost-p.points;
 if(compact)return 'Gale Post '+(free?'free':fare)+' · Vesper '+(gap>0?commas(gap)+' more':commas(cost));
 return 'Gale Post · '+draw+'   /   Vesper · '+(gap>0?commas(gap)+' more to upgrade':'Upgrade '+commas(cost));
}
function action(v,q,p,w,phone,compact,width,height,nav,pad,reading){
 const local=nav?.interaction?.player===p?nav.interaction:null;
 if(local)p=local.point;
 const g=p.gear,use=pad?glyph('X'):phone?'USE':keyLabel('det'),swap=pad?glyph('RB'):phone?'SWAP':keyLabel('next');
 const near=serviceNear(q,p,nav);
 let rescue=null,closest=Infinity,assist=rescueTarget(q,p,nav),offerId=0;
 v.serviceOffer=0;
 for(const other of q.players){
  if(other.away||other.id===p.id||other.hp>0||!(remaining(other.downUntil,q.time)>0))continue;
  const d=distance(p,other);
  if(d<closest){closest=d;rescue=other;}
 }
 const cost=(w.tier+1)*1000;
 const rack=near||assist||p.hp<=0?null:wallNear(nav,p);
 const breaker=near||assist||rack||p.hp<=0?null:powerNear(nav,q,p);
 const bay=near||assist||rack||p.hp<=0?null:garageNear(nav,p);
 let title='',note='',tone=orange,progress=0,enable=false,caption='USE',gum=false,heal=false,shopLine=false;
 const stand=standPrompt(q,p,nav,compact,use,phone);
 const forging=pressNotice(v,q,p,w,compact);
 const mini=phone&&(width<370||height<480&&width<550);
 const tinyText=phone&&(width<410&&height<615||width<550&&height<390);
 // Mirror the writer's shopChoice and play.js. A verge sale or a stocked
 // magazine owns Use before any field objective at the same position.
 const open=!!nav&&!near&&!assist&&!rack&&!bay&&p.hp>0&&!nav.awaitingStart;
 const garageCase=open&&garageAmmoNear(nav,p);
 const verge=open&&!garageCase&&vergePrompt(q,p,nav,phone,use);
 const caseHere=open&&!garageCase&&!verge&&supplyNear(nav,p);
 const free=open&&!garageCase&&!verge&&!(breaker&&!q.powerOn)&&
  !(caseHere&&!g.reload&&!supplyWait(q,p)&&p.points>=magPrice);
 const garden=free&&cutPrompt(q,p,nav,use,mini);
 const last=free&&!garden&&callPrompt(q,p,nav,use,mini,phone?'↑':pad?glyph('A'):keyLabel('jump'),direction);
 const end=free&&!garden&&q.lastCall?.stage==='done'&&finalePrompt(q,p,nav,use,mini);
 const race=free&&q.parade&&paradePrompt(q,p,nav,use,mini);
 const rain=nav?.solo&&rainPrompt(q,p,nav,phone,use);
 const glow=free&&!garden&&!last?.enable&&!end?.enable&&lampPrompt(q,p,nav,use,mini);
 // An optional finale stays on the map throughout every later break.
 // Keep its direction, but don't take away Ready, a lap or Last Stand.
 // The timed sprint home is itself the objective and cannot be skipped.
 const routeRest=end&&!end.enable&&q.phase==='break'&&!finaleReturning(q);
 const task=last||race||(!routeRest&&end);
 const repair=free&&!garden&&!last?.enable&&!end?.enable&&boardPrompt(q,p,nav,pad||phone?use:keyLabel('slow')+' / '+use,mini);
 const localTask=garden||repair||(last?.enable?last:end?.enable?end:race?.enable?race:rain?.enable||stand?.join?null:
  last?.urgent?last:race?.urgent?race:end?.urgent&&!routeRest?end:null);
 if(q.phase==='playing'){v.playSeed=q.seed;v.playWave=q.wave;v.playId=p.id;}
 if(p.hp<=0){
  const down=remaining(p.downUntil,q.time)>0;
  title=down?'DOWN   /   '+seconds(remaining(p.downUntil,q.time)):'OUT FOR THIS WAVE';
  note=down?p.revive>0?'Teammate reviving you':q.zCrew?(phone?'Tap PING':(pad?glyph('Left'):keyLabel('other'))+'   Ping')+'   ·   Call for help':'Stay close to your crew':'Return when the next wave starts';
  tone=down?red:paper;progress=p.revive;
  if(p.bloomTicks){
   title='BLOOM   /   '+(p.bloomTicks*.05).toFixed(1)+'s';
   note=(phone?'Hold REVIVE':'Hold '+use+' to revive')+'   ·   1.6s';
   tone=green;caption='REVIVE';enable=true;
  }
 }else if(nav?.awaitingStart){
  title='Move or fire to start';
  note=pad?glyph('L')+' Move   ·   '+glyph('RT')+' Fire':phone?'Drag to move   ·   Hold FIRE':keyLabel('move')+' to move   ·   Click to fire';
 }else if(assist){
  title='Hold '+use+'   Revive';note=(q.zCrew?shortName(q.zCrew,assist)+'   ·   ':'')+seconds(remaining(assist.downUntil,q.time))+' left';
  progress=assist.revive;tone=green;enable=true;
  if(local){
   const held=helping(local,assist);
   if(held){title='Reviving…';progress=held;}
   else if(assist.rescuer===p.id)progress=0;
  }
 }else if(rack){
  const offer=wallOffer(g,rack.kind),price=offer.price;
  tone=rack.costInk;
  enable=!offer.blocked&&p.points>=price;
  caption=offer.refill?'REFILL':'BUY';
  title=(enable?use+'   ':'')+(offer.refill&&!offer.blocked?'Refill ':'')+offer.name;
  if(rack.kind==='rivet'&&rivetLocked(nav,q)){
   enable=false;title=offer.name+'   ·   Locked';
   note='Release the coil at '+(garagePosition(nav)?.name||'the garage');
  }else if(offer.blocked)note=offer.blocked;
  else{
   note=commas(price)+' pts';
   if(!enable)note+='   ·   Need '+commas(price-p.points);
   else if(!offer.refill)note+='   ·   Replaces '+(w.baseName||w.name)+(w.tier?' T'+w.tier:'');
  }
 }else if(glow&&!localTask?.enable){
  title=glow.title;note=glow.note;tone=glow.tone;
  enable=glow.enable;progress=glow.progress;caption=glow.caption;
 }else if(localTask){
  title=localTask.title;note=localTask.note;tone=localTask.tone||green;
  enable=!!localTask.enable;progress=localTask.progress||0;caption=localTask.caption||'USE';
  // A Cut on the way to the arch can catch the pack. Keep the paid
  // race clock and progress visible even when another stop is pinned.
  if(garden&&!enable&&q.parade?.phase===2&&race?.progress>0){
   note=mini?title:title+'   ·   '+note;
   title=race.title;progress=race.progress;tone=race.tone;
  }
 }else if(breaker&&(!q.powerOn||nav.powerNotice>q.time)){
  const where=garagePosition(nav)?.name||'Amber Coil';
  const mini=phone&&(width<340||height<480&&width<540);
  if(q.powerOn){
   title=mini?'Power on':'Power on   ·   '+where;tone=green;
   note=mini?'Pin '+where:phone?'Pin on map   ·   +1 tier':'Pin on map   ·   Amber Coil upgrades your gun';
  }else{
   title=mini?'Power   ·   FREE':use+'   Restore power   ·   FREE';
   note=mini?(nav.map===5?'B2':nav.map===101?'Garage':'Yard')+' · 1,500 · +1 tier':phone?where+' · 1,500 · +1 tier':
    where+'   ·   Amber Coil unlock 1,500 pts   ·   +1 tier each';
   enable=true;caption='POWER';
  }
 }else if(bay){
  tone=orange;caption='OPEN';
  if(p.coilClaimed){title='Amber Coil taken';note='One per survivor';}
  else if(!q.powerOn){
   title='Amber Coil   ·   No power';
   note=nav.powerSite?direction(p,nav.powerSite,q.yaw)+'   Restore power':'Restore power at the landing   ·   See map';
  }else if(g.cycle){title='Vesper charging';note=seconds(g.cycle);}
  else if(!q.garageOpen){
   enable=p.points>=garagePrice;
   title=(enable&&!phone?use+'   ':'')+'Release coil   ·   '+commas(garagePrice)+' pts';
   note=enable?'Free tier, Rivet Sun and ammo crate':'Need '+commas(garagePrice-p.points)+' more   ·   +1 tier each';
  }else if(w.tier>=5){
   title='Amber Coil   ·   Max tier';note=swap+'   Switch weapons';
  }else{
   caption='COIL';enable=true;tone=green;
   title=(phone?'':use+'   ')+'Amber Coil   ·   FREE';
   note=(w.baseName||w.name)+'   →   T'+(w.tier+1)+'   ·   Save '+commas(cost)+' pts';
  }
 }else if(garageCase){
  const status=garageAmmoStatus(q,p);
  caption='AMMO';tone=orange;enable=status==='BUY'&&p.points>=garageAmmoPrice;
  title=(enable?use+'   ':'')+'Ammo crate   ·   '+garageAmmoPrice+' pts';
  note=status==='LOCKED'?'Release the nearby coil first':status==='FULL'?'Both reserves full':
   status==='CHARGING'?'Vesper charging':enable?'Refills both weapon reserves':'Need '+(garageAmmoPrice-p.points)+' more';
 }else if(verge){
  title=verge.title;note=verge.note;enable=verge.enable;caption='VERGE';tone='#95f5a0';
 }else if(caseHere){
  const wait=supplyWait(q,p),take=Math.min(w.size,3*w.size-w.reserve);
  tone=wait?'#83a39b':'#75ffc7';caption='AMMO';
  enable=!wait&&!g.reload&&p.points>=magPrice;
  title=(enable?use+'   ':'')+'Ammo  +'+take;
  note=g.reload?'Finish reloading':wait?'Restock in '+wait+'s':
   magPrice+' pts   ·   '+(enable?w.name:'Need '+(magPrice-p.points)+' more');
 }else if(near){
  const gale=near.kind==='gale',store=shops[near.kind],price=store.price||cost;
  tone=store.tone;
  const kept=gale&&keptPost(q,p);
  const receipt=kept?'Tier '+kept.tier+' kept   ·   '+stats(kept.weapon).name+'   /   −'+commas(kept.mat)+' pts':'';
  if(g.cycle>0&&(gale||near.kind==='vesper')){title='Vesper charging';note=seconds(g.cycle);tone=purple;}
  else if(gale&&g.slot===2){title='Gale Post';note=swap+'   Switch off rockets';}
  else if(gale&&g.post===1){
   const odds=galeOdds(g);
   title='Gale Post   ·   '+(g.postTime<=.510001?'Sealed':'Drawing a weapon…');
   note=odds===100?'Rare guaranteed':odds+'% rare   ·   Guaranteed in '+(4-g.misses);
  }
  else if(gale&&g.post===2){
   const prize=stats(g.prize),left=seconds(g.postTime);
   const pass=nav?.solo&&q.players.length===1&&g.postTime<=8&&g.postTime>4;
   const hint=pass?'Step back to pass':printRole(prize);
   title=(phone?'TAKE':use+'   Take')+' '+prize.name+(prize.rare?'   ·   Rare':'');
   note=left+'   ·   '+hint+'   ·   Replaces '+(w.baseName||w.name);
   enable=true;caption='TAKE';
   if(prize.rare)tone='#ffcf60';
   if(w.tier&&!q.powerOn)note=left+'   ·   Take loses T'+w.tier+'   ·   Power required to keep';
   else if(w.tier){
    const price=keepFee(w.tier);
    const keep=phone?'KEEP':pad?glyph('LT')+' + '+use:keyLabel('hook');
    note=seconds(g.postTime)+' · Take resets tier · '+(p.points<price?
     'Need '+commas(price-p.points)+' more to keep T'+w.tier:phone?'KEEP T'+w.tier+' for '+commas(price)+' pts':keep+' keeps T'+w.tier+' for '+commas(price));
   }
   if(w.tier&&pass)note+=' · '+hint;
   if(tinyText){
    title=prize.name+(prize.rare?' ★':'');
    const keep=keepFee(w.tier);
    note=left+' · '+(!w.tier?hint:'Take resets tier')+
     (w.tier?'\n'+(!q.powerOn?'Power to keep T'+w.tier:p.points<keep?'Need '+commas(keep-p.points)+' to keep':'KEEP T'+w.tier+' · '+commas(keep)+' pts')+(pass?'\n'+hint:''):'\nReplaces '+(w.baseName||w.name));
   }
  }else if(gale&&g.post===3){title=receipt||'Gale Post';note='Closing…';}
  else if(gale){
   const free=freeDraw(p),odds=galeOdds(g);
   enable=free||p.points>=price;
   caption='DRAW';
   title=phone?'Gale Post · '+(free?'Free draw':commas(price)+' pts'):
    (enable?use+'   ':'')+'Mystery draw   ·   '+(free?'Ticket Twist FREE':commas(price)+' pts');
   note=receipt||(enable?'':'Need '+commas(price-p.points)+'   ·   ')+(odds===100?'Rare guaranteed':
    odds+'% rare   ·   Guaranteed in '+(4-g.misses));
  }
  else if(near.kind==='armor'&&g.armor){
   if(g.shell>=3){
    const beat=beatPrice(q,p,nav);
    if(beat){
     enable=p.points>=beat&&!g.cycle;
     title=(enable&&!phone?use+'   ':'')+'Backbeat   ·   '+commas(beat)+(phone?'':' pts');
     note=g.cycle?'Vesper charging':!enable?'Need '+commas(beat-p.points)+' more':
      '3 waves   ·   Block then jump near 2 to freeze + heal';
    }else{
     title='Shell at maximum';note=p.beatThrough>=q.wave?'Backbeat through wave '+p.beatThrough:'Block one hit every 7s';
    }
   }
   else{
    const price=shellPrices[g.shell];
    enable=p.points>=price;
    title=(enable?use+'   ':'')+'Shell '+(g.shell+1)+'   ·   '+commas(price)+' pts';
    note='Block one hit every '+shellTimes[g.shell]+'s'+(enable?'':'   ·   Need '+commas(price-p.points));
   }
  }
  else if(near.kind==='ammo'&&q.phase!=='break'){title='Ammo during breaks';}
  else if(near.kind==='ammo'&&restockState(g)==='wait'){title='Finish reloading';}
  else if(near.kind==='ammo'&&restockState(g)==='full'){title='Reserves full';}
  else if(near.kind==='vesper'){
   const offer=pressOffer(p,w,compact,pad?use:keyLabel('hook'),phone);
   title=offer.title;note=offer.note;enable=offer.enable;caption=phone?'TIER '+(w.tier+1):'UPGRADE';
  }
  else{
   enable=p.points>=price;
   title=(enable?use+'   ':'')+(store.verb||'Upgrade to tier '+(w.tier+1));
   note=store.name+'   ·   '+commas(price)+' pts';
   if(!enable)note+='   ·   Need '+commas(price-p.points);
  }
  if(enable&&(gale||near.kind==='vesper')&&(local?.wait?.service||phone)){
   offerId=serviceOffer(q,p,near,gale?(g.post===2?2:1):3);
   if(phone)v.serviceOffer=offerId;
  }
  if(near.kind==='armor'&&q.phase==='break'&&p.hp<p.maxHp){
   heal=p.points>=150;
   const med=phone?'HEAL':(pad?glyph('LT'):'Aim')+' + '+use;
   note=(heal?med+'   ':'')+'Full health   ·   150 pts';
   if(!g.armor)title=(enable&&!phone?use+'   ':'')+(tinyText?'Armor':'Equip armor')+' · '+commas(price)+' pts';
  }
  if(near.kind==='ammo'&&!(p.treatTicks>0)){
   gum=p.points>=300;
   const buy=phone?'':(pad?glyph('LT'):'Aim')+' + '+use+'   ';
   if(enable)title=use+'   Ammo   ·   100 pts';
   else if(q.phase==='break'&&!g.reload&&title!=='Reserves full')title='Ammo   ·   100 pts';
   const gumNote=(gum?buy:'')+'Bubble Gum   ·   300 pts';
   note=q.phase==='break'&&p.points<price&&restockState(g)==='open'?
    'Need '+commas(price-p.points)+' for ammo   ·   '+gumNote:gumNote;
  }
 }else if(rain){
  title=rain.title;note=rain.note;tone=rain.clock||rain.enable?green:paper;
  if(rain.enable){enable=true;caption=rain.caption;}
 }else if(rescue){
  title=direction(p,rescue,q.yaw)+'   '+(q.zCrew?shortName(q.zCrew,rescue):'Crew')+' down';note='Revive within '+seconds(remaining(rescue.downUntil,q.time));tone=red;
 }else if(nav?.beatFlash?.seed===q.seed&&q.time>=nav.beatFlash.at&&q.time-nav.beatFlash.at<1.25){
  title='Backbeat   ·   '+nav.beatFlash.count+' frozen';note=nav.beatFlash.heal?'+'+nav.beatFlash.heal+' HP':'';tone=green;
 }else if(p.beatTicks>0&&q.phase==='playing'){
  title='Shell blocked   ·   Jump near 2';note='Backbeat   ·   Freeze + heal';tone=green;progress=p.beatTicks/32;
 }else if(g.post===2){
  const prize=stats(g.prize),post=q.stations.find(t=>t.kind==='gale');
  title=(post?direction(p,post,q.yaw)+'   ':'')+'Gale Post   /   '+prize.name;
  note='Return within '+seconds(g.postTime);tone=prize.rare?'#ffcf60':green;
  if(mayPass(q,p,nav)){
   if(phone){note+='   ·   Hold PASS';caption='PASS';enable=true;}
   else note+='   ·   Hold '+(pad?glyph('Right'):keyLabel('hook'))+' to pass';
   progress=nav.passStart?(q.frame-nav.passStart)/11:0;
  }
 }else if(g.cycle>0){
  title='Vesper charging   /   '+seconds(g.cycle);tone=purple;
 }else if(stand&&(q.phase==='playing'||stand.join)){
  title=stand.title;note=stand.note;tone=stand.join?orange:green;
  if(stand.join){enable=true;caption='JOIN';}
 }else if(task&&(task.urgent||q.phase==='playing')){
  title=task.title;note=task.note;tone=task.tone||green;progress=task.progress||0;
 }else if(q.phase==='break'){
  const cleared=q.wave-1,team=teamOpen(nav,q,p),quick=team||readyOpen(nav,q,p);
  const seats=team?voters(q):0;
  // A guest who arrives between waves didn't earn the previous payout.
  const paid=v.playSeed===q.seed&&v.playWave===cleared&&v.playId===p.id;
  title=(q.lastStand?.clear===cleared?'Last Stand clear':'Wave '+cleared+' clear')+(paid?'   +'+commas(v.clearPay||v.reward?.paid||cleared*50)+' pts':'');tone=green;
  if(remaining(q.nextWave,q.time)<=1){
   note=q.wave%5===0?'Pack incoming':q.wave>1&&q.wave%5===1?'Crossing Guard incoming':'Get ready';
  }else if(quick){
   const key=phone?'READY':pad?glyph('Down'):keyLabel('stunts');
   note='Hold '+key+' for wave '+q.wave;
   if(!phone&&!team&&v.chain>=2&&v.until>q.time+Math.max(0,.65-(nav.readyFrame?(q.frame-nav.readyFrame)*.05:0)))
    note='Hold '+key+'   ·   Start with chain '+v.chain;
   if(team){
    if(local?.ready)note='Holding '+key;
    note+='   ·   '+(q.readyVotes||0)+'/'+seats+' ready';
    if(q.readySince&&(!local||local.ready))progress=clamp((q.frame-q.readySince+1)/13);
   }else if(nav.readyFrame)progress=clamp((q.frame-nav.readyFrame)/13);
   if(phone){caption='READY';enable=true;}
  }else note=w.size?'Reload and spend your points':'Spend your points';
  if(routeRest&&remaining(q.nextWave,q.time)>1){
   title=end.title;tone=end.tone||green;
   if(!quick)note=end.note;
  }
  if(cleared<=2&&!routeRest&&!reading&&!progress&&!local?.ready&&!local?.wait&&
     !nav?.readyFrame&&!nav?.voteHeld&&!q.readyVotes&&!(phone&&v.use.press.held)&&remaining(q.nextWave,q.time)>1&&
     !v.encounterShown&&!v.receipts.length&&!forging&&!p.away&&!p.rescueAt&&q.time-p.hurtAt>2&&
     !g.post&&!g.cycle&&!g.reload&&g.slot!==2&&!(g.ads>=.1)){
   const choice=firstChoice(q,p,w,phone,compact,cost,v.radar);
   if(choice){
    shopLine=true;
    if(phone&&quick&&width<440&&(team||height<360))note='Hold READY'+(team?' · 0/'+seats:'');
    note=quick?note+'\n'+choice:choice;
   }
  }
 }else if(teachStasis(v,q,p,nav)){
  title=(phone?'↖ TAP':('[ '+(pad?glyph('Up'):keyLabel('five'))+' ]'))+' STASIS · FREEZE';tone='#9ae7ff';
 }else if(q.time<3.6&&!(g.ads>.18)){
  title='Survive the wave';
  note=w.id===2?(phone?'Tap FIRE   ·   SWAP for rifle':(pad?glyph('RT'):'Click')+' to fire   ·   '+swap+' to swap'):
   !w.size?'Tap to slash   ·   Hold to charge':pad?`${glyph('RT')} Fire   ·   ${glyph('LT')} Aim   ·   ${glyph('A')} Jump`:phone?'Tap AIM to zoom   ·   Hold FIRE':compact?'Click to fire   ·   '+swap+' to swap':'Aim for the head   ·   '+keyLabel('three')+' for rockets';
 }else if(!q.left&&q.enemies.length<=2&&!g.post&&!(g.ads>.18)&&
    q.time-Math.max(p.hitAt,p.hurtAt,p.killAt)>4&&nav?.clear){
  // Help the player turn toward the final straggler. Never mark an actor
  // behind a wall, in the water, or already covered by the close warning.
  let candidate=null,best=50;
  for(const e of q.enemies){
   if(e.hp<=0||e.dead||e.falling)continue;
   const d=distance(p,e);
   if(d<5||Math.cos(bearing(p,e,q.yaw))>.45){candidate=null;break;}
   if(d<best){candidate=e;best=d;}
  }
  if(candidate){
   if(v.trackTick!==q.frame||v.trackId!==candidate.id||v.trackSeed!==q.seed){
    v.trackTick=q.frame;v.trackId=candidate.id;v.trackSeed=q.seed;
    v.trackClear=nav.clear(p,candidate);
   }
   if(v.trackClear)title=direction(p,candidate,q.yaw)+'   '+(q.enemies.length===1?'Last zombie':'Zombie');
  }
 }
 // A live return has priority over the next offer, never a revive
 // or a different shop. The ordinary prompt returns after 2.1 seconds.
 if(forging&&p.hp>0&&!assist&&(!rescue||near?.kind==='vesper')&&!bay&&!breaker&&!rack&&!p.bloomTicks&&
    !garageCase&&!verge&&!caseHere&&!localTask&&!rain&&
    (!near||near.kind==='vesper')&&!nav?.awaitingStart&&
    (!enable||near?.kind==='vesper')){
  title=forging.title;note=forging.note;progress=forging.progress;tone=purple;
  if(phone&&enable&&forging.returned)caption=commas(cost);
 }
 if(!title&&!enable&&!assist&&p.hp>0&&nav?.solo&&q.paperRoute?.objective?.near&&!(q.paperCue&&q.time-q.paperCue.at<4.2)){
  const hint=q.paperRoute.hint;
  if(hint){
   const parts=hint.split('   ·   ');
   if(hint.includes('\n'))[title,note]=hint.split('\n');
   else{title=parts.shift();note=parts.join('   ·   ');}
   tone='#ff9ed1';
  }
 }
 if(local?.wait&&!assist){
  const key=near?.kind||(rack?'rack':bay?'garage':breaker?'power':glow?'lamp':caption==='AMMO'?'supply':'');
  const wait=local.wait;
  const sameOffer=!wait.service||wait.service===offerId&&
   (!wait.alt||key!=='gale'||q.powerOn&&w.tier&&p.points>=keepFee(w.tier));
  const pending=sameOffer&&pendingLabel(wait,key,caption,enable,gum,heal);
  if(pending){title=pending;tone=paper;}
 }
 // Keep a held revive and the station buttons available until the
 // actual move. The warning alone must not release a teammate's hand.
 const rescueIn=remaining(p.rescueAt,q.time);
 if(p.hp>0&&rescueIn>0&&rescueIn<=6.5){
  if(enable)note+=' · Return in '+seconds(rescueIn);
  else{title='Returning to safety';note=seconds(rescueIn);tone=green;}
 }
 if(armorTip(v,q,p,!!title)){
  title='ARMORED';note='HEADSHOTS OR EXPLOSIVES';tone=orange;
 }
 const [x,y]=canvas.safeArea,landscape=v.flowCalls;
 const bottom=canvas.height-y-height;
 const tight=phone&&!landscape&&width<480&&height<610;
 const shortCall=landscape&&height<430;
 const compactCall=phone&&!landscape&&width<480&&height<710;
 const narrow=landscape&&width<490;
 const trade=caption==='TAKE'&&q.powerOn&&w.tier&&p.points>=keepFee(w.tier);
 // On a tall phone the lower rim of the raised sight reaches the
 // station prompt. Anchor it just above the top thumb button instead.
 const aiming=phone&&width<490&&height>=750&&g.ads>.18;
 const top=compactCall||shortCall?'top:'+(Math.round(canvas.height*.5)+26)+'px;':!phone?
  'bottom:'+(bottom+Math.round(height*.21))+'px;':height<650||aiming?
  'bottom:'+(bottom+(height<560?198:229))+'px;':'top:'+(y+Math.round(height*.61))+'px;';
 // Use the exact same safe right edge as the action buttons. An
 // alternate trade, Gum or Heal takes one more button-width on the left.
 const second=enable&&(trade||gum||heal);
 const extent=second?v.thumbAlt:v.thumbUse;
 const side=tight&&Math.min(width,canvas.width-x-extent)-16;
 const reserve=second?Math.max(326,2*(extent-(canvas.width-x-width)+5)):326;
 const span=shortCall?Math.max(92,canvas.width-x-v.thumbAlt-178):tight?Math.max(80,side):narrow?width-306:landscape?Math.min(width*.45,width-reserve):
  phone&&height<750?Math.min(440,width-160):!phone&&width>=520&&width<820?width-2*(Math.max(18,width*.036)+154):Math.min(440,width*.9);
 const small=tinyText||narrow||shortCall||compactCall&&(shopLine||heal||gum||trade||!!q.parade)||
  landscape&&height<390&&v.encounterShown;
 const place=shortCall?abs+'left:'+(x+162)+'px;'+top+'text-align:left;':landscape?'position:relative;flex:none;margin-top:'+(v.encounterShown?3:Math.round(height*.23))+'px;text-align:center;'+(narrow?'align-self:flex-start;margin-left:161px;':''):
  tight?abs+'left:'+(x+8)+'px;'+top+'text-align:left;':
  mid+'left:'+(x+width/2)+'px;'+top;
 const compactPad=small?'1px 2px':compact?'5px 9px':'9px 15px';
 dress(v.callout,title?place+stack+'box-sizing:border-box;gap:'+(small?1:4)+'px;max-width:'+span+'px;width:max-content;padding:'+compactPad+';background:radial-gradient(ellipse,#0a1219ba,transparent 73%);overflow-wrap:anywhere;'+shade:off);
 if(title){
  write(v.prompt,title);dress(v.prompt,bold(small?11:compact?14:18,tone)+shade);
  write(v.action,note);dress(v.action,note?'font:600 '+(small?'10px/1.1':compact?'12px/1.25':'14px/1.25')+' Arial,sans-serif;color:'+paper+';white-space:pre-line;'+shade:off);
  if(progress>0)meter(v.progress,progress,forging&&title===forging.title?purple:green,5);
  else dress(v.progress.track,off);
 }
 // A manually pinned destination can replace the compass clock. Keep
 // the countdown below a competing offer, outside its button and meter.
 const arch=q.parade?.phase===2&&nav?.solo&&p.hp>0&&!p.away&&!p.flightOwner&&
  !p.bloomTicks&&!nav.awaitingStart&&nav.paradeGoal;
 if(arch&&title&&title!==race?.title){
  const short=mini||span<180;
  write(v.archTime,short?'Arch '+arch.text.slice(arch.text.lastIndexOf(' ')+1):arch.text);
  dress(v.archTime,mono(short?10:compact?11:13,arch.color)+
   'align-self:center;padding:1px 4px;background:#08141ee0;border-radius:3px;font-variant-numeric:tabular-nums;');
 }else dress(v.archTime,off);
 write(v.use,caption);
 if(heal)return enable?'triage':'heal';
 if(gum)return enable?'supply':'gum';
 if(!enable)return '';
 if(assist||caption==='REVIVE')return 'revive';
 if(caption==='REBUILD')return 'repair';
 if(caption==='READY')return 'ready';
 if(caption==='PASS')return 'pass';
 return trade?'trade':'tap';
}

function pad(v,touch,phone,use,p,bottom,short,w,nav){
 const show=phone&&p.hp>0,g=p.gear,blade=!w.size;
 const inset=v.thumbInset;
 const size=short?46:52,fire=short?68:78,by=bottom+(short?8:17);
 function control(node,id,x,y,d,enabled,held=false,hot=false){
  const visible=enabled&&(show||phone&&id==='use'&&p.bloomTicks);
  dress(node,visible?abs+button+'right:'+(inset+x)+'px;bottom:'+(by+y)+'px;width:'+d+'px;height:'+d+'px;border-radius:50%;border-color:#fff9;'+
   bold(id==='jump'?23:id==='fire'?15:id==='use'&&d<52&&node.text?.length>=7?9:11,hot?ink:paper)+'background:'+(hot?'#ffbd53ec':'#101925b8')+';':off);
  // A finger held through a menu or a respawn must first lift. Only
  // repairs and revives repeat USE. Shop buttons stay single-tap.
  v.armed[id]=!!(visible&&(node.press.pressed||!node.press.held||v.armed[id]));
  const tap=id==='next'||id==='reload'||id==='knife';
  touch[id]=!!(v.armed[id]&&(node.press.pressed||held&&node.press.held||tap&&touch[id]));
 }
 control(v.fire,'fire',12,6,fire,true,true,true);
 control(v.duck,'lower',fire+size+28,0,size,true,true);
 control(v.jump,'jump',fire+20,0,size,true,true);
 control(v.next,'next',20,fire+14,size,true);
 control(v.reloadKey,'reload',fire+20,size+8,size,!blade);
 control(v.knife,'knife',fire+size+28,size+8,size,!blade&&!g.cycle);
 // Toggle rather than requiring a second finger beside FIRE. This
 // controls the sight only. KEEP remains a separate, deliberate tap.
 const sight=show&&!blade&&!g.cycle&&!g.reload;
 if(!sight||touch.next||touch.reload||touch.knife||v.slot!==g.slot||v.weaponId!==w.id)v.aiming=false;
 else if(v.aim.press.pressed)v.aiming=!v.aiming;
 v.slot=g.slot;v.weaponId=w.id;
 control(v.aim,'aim',20,fire+size+22,size,sight,false,v.aiming);
 touch.aim=v.aiming;
 const ready=use==='ready',passing=use==='pass';
 if(!ready)v.armed.ready=false;
 if(!passing)v.armed.pass=false;
 const ongoing=use==='revive'||use==='repair';
 if(ready||passing||ongoing&&use!==v.holding)v.armed.use=false;
 v.holding=ongoing?use:'';
 control(v.use,ready?'ready':passing?'pass':'use',fire+20,2*size+16,size,use&&use!=='gum'&&use!=='heal',ready||passing||ongoing,true);
 const gum=use==='supply'||use==='gum',heal=use==='triage'||use==='heal';
 const buttonId=gum?'gum':heal?'heal':'keep';
 write(v.keep,gum?'GUM':heal?'HEAL':'KEEP');
 if(!gum)v.armed.gum=false;
 if(!heal)v.armed.heal=false;
 if(gum||heal)v.armed.keep=false;
 control(v.keep,buttonId,use==='gum'||use==='heal'?fire+20:fire+size+28,2*size+16,size,heal||gum||use==='trade');
 // Capture what was visible before this frame's HUD update. If the
 // player moved or a different prompt now owns this same button, wait
 // for a fresh press. Never carry an old hold into a revive or repair.
 const offer=show&&use?v.serviceOffer||0:0;
 touch.service=null;
 const tapped=touch.use||touch.keep||touch.heal||touch.gum;
 if(tapped){
  if((offer||v.lastOffer)&&v.lastOffer!==undefined&&
     (v.lastOffer!==offer||v.lastServiceNav!==nav)){
   touch.use=touch.keep=touch.heal=touch.gum=false;
   v.armed.use=v.armed.keep=v.armed.gum=v.armed.heal=false;
  }else if(offer)touch.service={nav,offer};
 }
 v.lastOffer=show&&use&&!tapped?offer:undefined;
 v.lastServiceNav=offer?nav:null;
}

function feedback(v,q,p,alive,s,compact,phone){
 const {outbreakNav:nav,zContact:mark}=s;
 const now=q.time,g=p.gear;
 const sinceKill=remaining(now,p.killAt),sinceHit=remaining(now,p.hitAt),sinceHurt=remaining(now,p.hurtAt);
 // A returning client can see an old strike on a paused clock.
 // Honor the original room age just like the weapon events.
 const floor=q.eventFloor??0;
 const confirmed=p.hitAt>0&&sinceHit>=0&&Math.round(p.hitAt/stepSeconds)>=floor;
 const marked=confirmed&&mark&&mark.owner===p.id&&mark.seed===q.seed&&remaining(mark.at,p.hitAt)===0;
 const age=marked?Math.max(now-mark.start,time.now-mark.shown):sinceHit;
 // A penetrating round can end a target and graze the next in the
 // same frame. Retain the head finish only for that exact contact tick.
 const lastKill=p.killAt>0&&sinceKill>=0&&Math.round(p.killAt/stepSeconds)>=floor;
 const hit=confirmed&&age>=0&&age<.22;
 const finish=marked&&mark.finish;
 const head=hit&&marked&&(mark.kind===103||mark.kind===105||
  finish?.kind===105&&finish.seed===q.seed&&finish.owner===p.id&&remaining(finish.at,p.hitAt)===0);
 const recent=Math.round(p.hurtAt/stepSeconds)>=floor;
 const flash=recent&&p.hurtAt>=0&&sinceHurt>=0?clamp(1-sinceHurt/.48):0;
 // Shell absorbs the strike. Keep the low-health warning visible
 // and distinguish a block from a wound even after a host change.
 v.blocked=alive&&g.shell>0&&(p.attacker<0||Object.is(p.attacker,-0))&&flash>0;
 v.injuryFrame=readInjury(v.injury,q,p,sinceHurt,{
  phone,solo:!!nav?.solo,reduced:me?.reduceMotion||me?.reduceFlashing
 });
 const {wash}=v.injuryFrame;
 showHurtWash(wash);
 dress(v.hurt,v.blocked&&!wash?fixed+'background:radial-gradient(ellipse at center,transparent 58%,#65caff7a);opacity:'+Math.round(flash*(me?.reduceFlashing||me?.reduceMotion?3:7))/10+';':off);
 drawInjury(v.injury,q,phone,v.paintBearing);
 // readout.js uses the same stride as the hands. Actual swept travel
 // keeps the reticle steady when the mover runs into a solid voxel.
 const step=handStep(s,time.now),ads=clamp(g.ads||0);
 const motion=me.reduceMotion?0:5*step.walk+4*clamp((step.speed-4)/5)+(Math.abs(s.zLift||0)>1.8?6:0);
 const gap=Math.round(Math.min(phone?20:27,8+(1-ads)*motion+Math.max(0,g.recoil||0)*6-2*ads));
 const scoped=alive&&!xr.point&&collimator.shown&&ads>.25;
 if(v.optical)dress(v.optical,scoped?sightStyle():off);
 dress(v.cross,alive&&!g.cycle&&!xr.point&&(!scoped||!collimator.aligned)?abs+
  'left:50%;top:50%;width:0;height:0;font-size:'+gap+'px;':off);
 // Crisp 220 ms hitmarker with transparent centre and dark keyline so both
 // body and headshot confirmations pop clearly in daylight and dust.
 if(alive&&!xr.point&&hit){
  const left=.22-age,alpha=clamp(left*8);
  const scale=me?.reduceMotion?1:1+(head?.6:.3)*clamp((left-.11)/.11);
  const stroke='currentColor 26%,transparent 26% 74%,currentColor 74%) center/';
  const glow=head&&!me?.reduceFlashing?' drop-shadow(0 0 4px #ff2a4b)':'';
  dress(v.marker,abs+'left:50%;top:50%;width:26px;height:26px;opacity:'+alpha+';color:'+(head?'#ff2a4b':'#fff')+
   ';transform:translate(-50%,-50%) rotate(45deg) scale('+scale+');filter:drop-shadow(0 0 1px #190912)'+glow+
   ';background:linear-gradient(90deg,'+stroke+'100% 2.5px no-repeat,linear-gradient('+stroke+'2.5px 100% no-repeat;');
 }else dress(v.marker,off);
 // A short, directional warning for attackers closing from outside
 // the sight. Never draw outlines or enemy locations through a wall.
 // Rank before tracing. A clear lane needs only one solver query even
 // when the farthest enemies arrived first. Moving debris can expose
 // any one of the 24 candidates without changing the static grid.
 const threats=v.threats||(v.threats=[]);
 let angle=null,count=0,left=q.left;
 if(q.lastStand?.fighting)left+=q.lastStand.pending;
 for(const e of q.enemies){
  if(e.hp<=0||e.dead)continue;
  left++;
  if(!alive)continue;
  const d=distance(p,e);
  if(d>=5)continue;
  const side=bearing(p,e,q.yaw);
  if(Math.cos(side)>=.65)continue;
  const entry=threats[count]||{};
  entry.d=d;entry.side=side;entry.e=e;
  let j=count++;
  while(j&&threats[j-1].d>d){threats[j]=threats[j-1];j--;}
  threats[j]=entry;
 }
 for(let i=0;i<count;i++){
  const a=threats[i];
  if(!nav||nav.clear(p,a.e)){angle=a.side;break;}
 }
 dress(v.danger,angle!==null?abs+'left:50%;top:50%;margin:-5px;width:10px;height:10px;border-top:3px solid '+red+';border-right:3px solid '+red+';box-shadow:1px -1px 2px #190300a8;transform:rotate('+angle.toFixed(1)+'rad) translateY(-39px) rotate(-45deg);':off);
 scoreFrame(v,q,p,mark,lastKill,marked,compact,true);
 return left;
}

function status(v,q,p,w,phone,compact,x,y,right,bottom,width,height,s){
 const {zPad:controller,outbreakNav:nav,touch}=s;
 const alive=p.hp>0,g=p.gear;
 const left=feedback(v,q,p,alive,s,compact,phone),blade=!w.size;
 const {mobile,pw,pad,start,top}=readings(v,q,p,w,phone,x,y,right,bottom,width,height,controller,nav,left,touch);
 rewardStatus(v.reward,q,p,mobile,compact,pw,start,top,height,Math.min(84,Math.max(48,height*.08)));
 const trigger=controller?glyph('RT'):phone?'FIRE':keyLabel('fire')==='='?'Click':keyLabel('fire');
 // Keep the controls available before the first shot and between
 // rounds, leaving the horizon and the sight clear during a fight.
 const guide=!phone&&alive&&!g.cycle&&(nav?.awaitingStart||q.time<3.6||q.phase==='break')&&!(g.ads>.18);
 const space=width-2*(mobile?pad:pad+pw+6);
 dress(v.hint,guide&&space>140?mid+'left:'+(x+width/2)+'px;bottom:'+(bottom+Math.max(9,pad*.31))+'px;'+
  'font:700 '+(compact?10:11)+'px/1.35 Arial,sans-serif;letter-spacing:.025em;color:#f4edda;'+shade+
  'padding:4px 6px;width:max-content;max-width:'+space+'px;white-space:pre-wrap;':off);
 if(guide){
  const attack=blade?(trigger==='Click'?'Click to slash':trigger+' Slash'):controller?`${glyph('RT')} Fire`+(space>=400?`   ${glyph('LT')} Aim   ${glyph('A')} Jump`:'')+`   ${glyph('Y')} Reload`:
   (trigger==='Click'?'Click to fire':trigger+' Fire')+(space>=575?(keyLabel('alt')==='R Shift'?'   Right click to aim':'   '+keyLabel('alt')+' Aim'):'')+'   '+keyLabel('replay')+' Reload';
  const knife=!blade&&space>=680?'   '+(controller?glyph('R3'):keyLabel('fly'))+' Knife':'';
  write(v.hint,attack+knife+(controller?`   ${glyph('RB')} Swap   ${glyph('X')} Use`:'   '+keyLabel('next')+' Swap   '+keyLabel('det')+' Use'+(space>=445?'   '+keyLabel('three')+' Rockets':'')));
 }
}

let view=null,lastRoom;
function clearInjury(v){
 showHurtWash(0);
 if(v?.injuryFrame){releaseInjury();v.injury=injuryState();v.injuryFrame=null;}
}
function clear(t,modal=false,pending=false){
 t.service=null;
 if(!pending)t.light=t.stasis=t.grenade=t.next=t.reload=t.knife=false;
 t.fire=t.aim=t.jump=t.lower=t.ready=t.pass=t.use=t.keep=t.gum=t.heal=t.help=false;
 // HUD draws can outnumber walking steps. Keep a menu tap until the
 // input step consumes it, even when the press has already ended.
 if(!modal)t.restore=t.leaveZ=t.stayZ=t.reviewZ=false;
}
export function outbreakHud(s,ready,phone){
 drawHud(s,ready,phone);
 // A room switch can fall between two paced HUD updates. Commit the new
 // labels and visibility together so the previous crew never flashes.
 if(lastRoom!==room.name){lastRoom=room.name;settle();}
}
function drawHud(s,ready,phone){
 if(!ready||!s.zExit)closePause(s);
 renderTeam(s,ready,phone&&!s.zPad);
 // The root can end before its children when a room changes. Check it
 // on the way out and back in, before hiding or showing a retained HUD.
 if(view&&!!ready!==!!view.shown&&view.root?.style===undefined){
  clearInjury(view);releaseReadings(view);releaseRewards(view.reward);view=null;clear(s.touch);
 }
 if(view&&(!view.orderedCalls||!view.marker||!view.injury||!view.paintBearing||view.bearings?.length!==4||
  !view.tape?.[0]?.base||!view.tier||!view.encounter?.ready))view.made=null;
 if(!ready){
  retryResults(s);
  clearInjury(view);
  if(view?.shown){releaseReadings(view);releaseRewards(view.reward);dress(view.root,off);view.shown=false;view.tapPlayer=view.id=null;view.armed={};view.aiming=false;clear(s.touch);}
  return;
 }
 // Old four-line receipts lack the separate amount, caption and chain.
 if(view&&!view.streak)view.made=null;
 // Live edits may retire a box independently of its owning tool.
 // An open round can retain the single score label across a live update.
 // Replace that tree before feedback writes into the four new rows.
 if(view&&(view.made!==makeHud||!Array.isArray(view.feedback)||view.feedback.length!==4||
  !view.radar?.shelf||!view.radar?.close?.press||!view.gearTiles||!view.lamp?.key?.press||!view.reward||!view.armed||!view.aim?.press||!view.menu?.press||!view.fire?.press)){
  clearInjury(view);releaseReadings(view);releaseRewards(view.reward);try{destroy(view.root);}catch{}
  view=null;clear(s.touch);
 }
 const v=view||(view=makeHud());
 if(s.zPad)phone=false;
 v.shown=true;
 dress(v.root,fixed+'z-index:3500;overflow:hidden;');
 const q=s.outbreak,p=q?.players.find(o=>o.id===q.localId);
 if(q&&p)trackRound(s,q,p,modeFor(room.name)!=='solo');
 const [x,y,safeWidth,height]=canvas.safeArea,right=Math.max(rail(),canvas.width-x-safeWidth);
 const bottom=canvas.height-y-height,width=canvas.width-x-right;
 // Touch taps retire in controls(). A faster HUD draw must not erase
 // them first. Only the same live survivor can inherit an unread tap.
 const tapped=phone&&p?.hp>0&&!p.away&&!s.zExit&&!s.zMapTap&&!s.zChartLock&&
  !s.syncing&&!s.hidden&&!s.pendingReset&&!s.loading&&q.phase!=='lost';
 clear(s.touch,s.zExit||!s.syncing&&q?.phase==='lost',tapped&&v.tapPlayer===p&&v.respawn===p.respawn);
 v.tapPlayer=tapped?p:null;
 if(s.zExit||q?.phase==='lost'||!p?.gear||s.syncing||s.pendingReset||v.respawn!==p.respawn){
  v.aiming=v.armed.fire=v.armed.jump=v.armed.lower=v.armed.ready=v.armed.pass=v.armed.use=false;
 }
 v.respawn=p?.respawn;
 if(s.zExit||!s.syncing&&q?.phase==='lost'){
  if(q?.phase==='lost')clearInjury(v);
  else showHurtWash(0);
  dialog(v,s,q,p,phone,right);return;
 }
 dress(v.dialog,off);
 if(!p?.gear||s.syncing||s.pendingReset){
  clearInjury(v);
  dress(v.play,off);dress(v.message,mid+'bottom:52%;padding:10px 16px;'+plate+mono(14,orange)+'white-space:normal;width:max-content;max-width:85%;');
  write(v.message,s.pendingReset?'RESTORING THE MAP':s.syncing?'SYNCING THE MAP…':
   !p&&s.zNoLanding?'NO SAFE LANDING · Searching for dry ground':
   survivalMode(room.name)==='solo'?'ENTERING SURVIVAL…':'JOINING THE CREW…');
  const wait=(!s.syncing||s.outbreakNav)&&!s.pendingReset;
  dress(v.menu,wait?mid+button+'top:52%;width:88px;height:44px;':off);
  write(v.menu,phone?'MENU':s.zPad?glyph('Start'):'Esc  MENU');
  if(wait&&v.menu.press.pressed)s.touch.help=true;
  return;
 }
 const receipt=s.outbreakNav?.solo&&p.hp>0&&q.paperCue&&q.time-q.paperCue.at<4.2&&q.paperRoute?.hint;
 // All other play children are absolutely positioned. On short phones
 // the live warning and the action are the only two in the normal flow.
 // Let the browser stack them by the true wrapped warning height.
 v.flowCalls=phone&&height<560&&width>=410;
 dress(v.play,v.flowCalls?fixed+stack+'align-items:center;box-sizing:border-box;padding:'+y+'px '+right+'px 0 '+x+'px;':fixed);
 if(phone){
  const short=height<560,size=short?46:52,fire=short?68:78;
  v.thumbInset=p.hp>0?thumbs([[12,short?190:221],[86,short?170:195]]):0;
  v.thumbUse=v.thumbInset+fire+size+22;
  v.thumbAlt=v.thumbInset+fire+2*size+30;
 }else v.thumbInset=0;
 if(receipt){
  write(v.message,receipt);
  // Reserve the sight and keep long, multiline letters away from the
  // live warning, station prompt and the widest two-button thumb row.
  if(phone){
   const left=v.flowCalls?x+160:x+8;
   const end=v.flowCalls?Math.min(x+width,canvas.width-v.thumbAlt)-8:x+width-8;
   const bottomEdge=v.flowCalls?bottom+12:Math.round(canvas.height*.5)+21;
   const span=Math.max(92,Math.min(440,end-left));
   dress(v.message,mid+'left:'+Math.round((left+end)*.5)+'px;bottom:'+bottomEdge+'px;width:max-content;box-sizing:border-box;max-width:'+span+'px;padding:4px 6px;'+plate+bold(height<650?10:11,'#ffb5d8')+'line-height:1.25;white-space:pre-wrap;overflow-wrap:anywhere;');
  }else dress(v.message,mid+'left:'+(x+width/2)+'px;top:'+(y+height*.19)+'px;max-width:'+Math.min(560,width*.65)+'px;padding:6px 12px;'+plate+bold(14,'#ffb5d8')+'line-height:1.35;white-space:pre-wrap;');
 }else dress(v.message,off);
 const compact=phone||width<850||height<500,w=weapon(p.gear);
 status(v,q,p,w,phone,compact,x,y,right,bottom,width,height,s);
 const duck=showEncounter(v,q,p,s.outbreakNav,phone,s.zPad,x,y,width,height);
 if(phone)write(v.duck,duck?'DUCK':s.zCanSlide?'SLIDE':'DUCK');
 const reading=q.phase==='break'&&(receipt||s.zPin||s.zMapTap||s.zChartHeld||s.zChartLock||
  phone&&(v.radar.tap?.press?.pressed||v.radar.tap?.press?.held));
 const use=action(v,q,p,w,phone,compact,width,height,s.outbreakNav,s.zPad,reading);
 const step=s.outbreakNav?.chartStep;
 radarStep(v.radar,s,q,step?.player===p?step.point:p,phone,x,y,right,bottom,width,height,v.encounterBottom,v.encounterRight);
 paintReceipts(v,q.time,phone,use);
 // Use the chart just drawn, including the opening tap. The touch map
 // locks combat. Retire the thumb holds and keep only readouts that
 // fit above its cover, so no half-button remains beside the list.
 const chart=phone&&v.radar.open;
 const roomAbove=chart?v.radar.dy-8:Infinity;
 if(chart){
  clear(s.touch);
  dress(v.callout,off);dress(v.message,off);dress(v.equip,off);
  if(roomAbove<v.encounterCeiling.kitFoot)dress(v.kit,off);
  if(roomAbove<v.encounterCeiling.foot){dress(v.left,off);dress(v.menu,off);}
 }
 pad(v,s.touch,phone&&!chart,use,p,bottom,height<560,w,s.outbreakNav);
 if(v.menu.press.pressed&&roomAbove>=v.encounterCeiling.foot)s.touch.help=true;
}
