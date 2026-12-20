// Record awards before the shop or clear bonus changes the wallet.
// Only the HUD owns this four-entry queue. A burst can fill one slot.
import {dress,write} from '../games/kept.js';
import {breakSeconds} from './waveInk.js';
const payments=new WeakMap();
// teamMatch.js validated the same eight labels before displaying the
// latest confirmed award. The serial wraps every sixteen payments.
export const awardLabels=['','KILL','PRECISION','CLOSE CALL','TEAMWORK','STASIS ASSIST','DAZZLE ASSIST','PORCH ASSIST'];
const finishing=kind=>kind==='KILL'||kind==='PRECISION'||kind==='CLOSE CALL';
const boost=(q,p)=>(q.gifts?.fare?2:1)*(p.treat===4&&p.treatTicks>0?2:1);
const extra=(label,factor)=>(label==='PRECISION'?25:label==='CLOSE CALL'?40:0)*factor;
const off='display:none;pointer-events:none;',abs='position:absolute;pointer-events:none;';
const face='font-family:Arial,Helvetica,sans-serif;font-variant-numeric:tabular-nums;line-height:1;white-space:nowrap;text-shadow:0 1px 2px #050a0f,0 1px 7px #080b0e;';
const clamp=(lo,x,hi)=>Math.max(lo,Math.min(hi,x));
const quiet=()=>me.reduceMotion||me.reduceFlashing;
const tick=t=>Math.round(t*20);
const lifetime=.76;
const crush=label=>label==='CRUSHED'||label.startsWith('COLLAPSE x');
export function payment(w,p,amount,label){
 // A host never needs a second display queue for the other seats.
 if(!(amount>0)||!Number.isFinite(amount)||w.localId!=null&&w.localId!==p.id)return;
 let a=payments.get(p);
 if(!a||a.seed!==w.seed||a.spawn!==p.respawn||a.at>w.time){
  a={seed:w.seed,spawn:p.respawn,awards:[],clear:0};payments.set(p,a);
 }
 a.at=w.time;
 if(label==='CLEAR'){a.clear=amount;a.round=w.wave;return;}
 const list=a.awards,last=list[list.length-1];
 label=label||'';
 // Capture the boost at payment. A pickup may expire before the next
 // draw. Team shares and previously paid hits only reduce the base.
 const bonus=extra(label,boost(w,p));
 if(last&&last.at===w.time){
  // Group pellet hits so a burst cannot evict its own finish.
  if(!label&&!last.label){last.amount+=amount;return;}
  // A falling storey pays 150 then 200 per victim. Fold it here,
  // before victim five can evict victim one. The tier is the writer's.
  if(crush(label)&&crush(last.label)){
   last.amount+=amount;last.label=label;return;
  }
  if(label==='PRECISION'&&last.label===label&&last.kill+1===p.kills){
   last.amount+=amount;last.bonus+=bonus;last.kill=p.kills;last.heads++;return;
  }
  // The quick knife pays its own bonus after the ordinary kill. It
  // can be +130, +260 or +520, independent of the old +40 award.
  if(label==='KNIFE'&&last.label==='KILL'&&last.kill===p.kills){
   last.amount+=amount;last.bonus=amount;last.label='CLOSE CALL';return;
  }
 }
 if(list.length===4)list.shift();
 list.push({amount,label,at:w.time,kill:p.kills,bonus,heads:1});
}
export function bindAwards(v,box,label){
 v.tape=Array.from({length:4},()=>{
  const base=label(),amount=label(),tag=label();
  return {base,amount,tag,line:box('',off,[base,amount,tag])};
 });
 v.feedback=v.tape.map(t=>t.line);
 const caption=label(),digits=label(),bar=box();
 v.streak={caption,digits,bar,box:box('',off,[caption,digits,bar])};
 v.receipts=[];
}
function bonus(v,q,p,source){
 if(q.phase!=='break'||v.priorPhase!=='playing'||v.priorWave!==q.wave-1)return 0;
 if(source?.round===q.wave-1&&source.clear)return source.clear;
 // Guests already receive the multiplier cue, even when their gum
 // expired between payment and the first post-clear packet.
 let multiple=boost(q,p);
 for(let i=(q.events?.length||0)-1;i>=0;i--){
  const e=q.events[i];
  if(e.at<v.time-.001)break;
  if(e.kind===133&&e.owner===p.id&&(e.mat===2||e.mat===4)){multiple=e.mat;break;}
 }
 return (q.wave-1)*50*multiple;
}
// Like the recap, streaks count consecutive head finishes. An assist,
// graze or air bonus cannot advance one. Any missing kill breaks it.
function headRun(v,kill,count=1){
 v.heads=(v.headKill===kill-count?v.heads:0)+count;
 v.headKill=kill;
 return v.heads;
}
function push(v,t,amount,kind,n=0,bonus=0){
 if(!(amount>0)||!Number.isFinite(amount))return;
 const entries=v.receipts;
 let label=kind||'';
 if(kind==='KILL'&&n>=3)label='CHAIN '+n+(n===511?'+':'');
 if(label.startsWith('COLLAPSE x')){
  // A single roof can land over several updates. Upgrade the live
  // readout even if a bullet paid between falling slabs.
  for(let i=0;i<entries.length;i++){
   const last=entries[i];
   if(crush(last[2])&&ageOf(last,t)<lifetime){
    amount+=last[1];entries.splice(i,1);break;
   }
  }
  if(!label.endsWith('!'))label+='!';
 }else if(label==='KNIFE')label='CLOSE CALL';
 entries.unshift([t,amount,label,bonus>0&&bonus<amount?bonus:0,time.now,n]);
 entries.length=Math.min(4,entries.length);
}
function guestAwards(v,q,p,mark,marked,finish,done,amount,factor){
 const t=q.time,sea=finish&&p.oceanAt>=0&&tick(p.oceanAt)===tick(p.killAt);
 // The ledger calls both debris and knife bonuses KILL. The existing
 // event ring carries the exact debris payout, tier and knife contact.
 // 124 is also used for lane warnings (tier zero) and nonlethal impacts.
 let rubble=0,tier=0,heads=0,seen=0,knife=false,lastStone=false,graze=false,pellets=0;
 if(finish&&q.event>v.paidEvent)for(const e of q.events||[]){
  if(e.owner!==p.id||!(e.seq>v.paidEvent&&e.seq<=q.event)||e.predicted||e.stowed||
     !(tick(e.at)>=(q.eventFloor||0)&&tick(e.at)<=tick(t)&&t-e.at<lifetime))continue;
  if(e.kind===102||e.kind===103){
   if(tick(e.at)===tick(p.killAt))pellets++;
   graze=true;continue;
  }
  if(tick(e.at)>tick(p.killAt))continue;
  if(e.kind===124&&Number.isInteger(e.tier)&&e.tier>0&&e.tier<=511){
   const base=e.tier===1?150:200;
   if(e.mat!==base&&e.mat!==2*base&&e.mat!==4*base)continue;
   rubble+=e.mat;tier=e.tier;heads=0;seen++;lastStone=true;graze=false;
  }else if(e.kind===104||e.kind===105){
   heads=e.kind===105?heads+1:0;seen++;lastStone=graze=false;
   knife=e.kind===104&&e.weapon===17&&tick(e.at)===tick(p.killAt);
  }
 }
 if(rubble&&rubble<=amount&&seen<=done){
  amount-=rubble;
  if(lastStone&&amount)push(v,t,amount,'');
  push(v,t,rubble,tier===1?'CRUSHED':'COLLAPSE x'+tier);
  if(lastStone||!amount)return;
 }
 const fresh=p.awardSerial!==v.awardSerial&&p.awardAmount>0&&p.awardAmount<=amount&&
  Number.isSafeInteger(p.awardKind)&&p.awardKind>=0&&p.awardKind<awardLabels.length;
 const lethal=mark?.finish||(marked&&mark);
 const precision=finish&&!sea&&(seen===done?heads>0:lethal&&lethal.owner===p.id&&lethal.seed===q.seed&&
  lethal.kind===105&&tick(p.killAt)===tick(lethal.at));
 const serial=(p.awardSerial-v.awardSerial)&15;
 let kind=fresh?awardLabels[p.awardKind]:'';
 if(sea)kind='OVERBOARD';
 else if(knife&&kind==='KILL'){
  // Only pair a single finish with its own base. Never split a knife
  // payment with the legacy Close Call formula.
  if(done===1&&serial===1&&[130,260,520].includes(p.awardAmount)){
   push(v,t,amount,'CLOSE CALL',0,p.awardAmount);return;
  }
  kind='KNIFE';
 }else if(!fresh&&finish)kind=precision?'PRECISION':knife?'KNIFE':'KILL';
 else if(!fresh&&p.assists>v.assists)kind='TEAMWORK';
 const streak=finish&&(kind==='PRECISION'||precision)?headRun(v,p.kills,seen===done&&heads?heads:1):0;
 if(fresh&&amount>p.awardAmount){
  // A penetrating shot can pay a head finish and then a graze.
  // Require the entire burst before labelling the earlier amount.
  const events=q.event-v.paidEvent;
  if(!kind&&graze&&events<16&&seen===done&&serial===done+pellets&&
     (knife&&done===1||precision&&heads===done&&pellets>1)){
   // Only the last pellet has a signed value. Name the confirmed
   // volley once and leave its total intact.
   push(v,t,amount,knife?'CLOSE CALL':'PRECISION',streak);return;
  }
  const pair=precision&&(done===1||heads===done)&&p.awardKind===0&&(graze||marked&&mark.kind<104)&&
   events>=2&&events<16&&serial===done+1;
  push(v,t,amount-p.awardAmount,pair?'PRECISION':'',pair?streak:0,
   pair&&done===1&&v.factor===factor?extra('PRECISION',factor):0);
 }
 // Keep the newest signed total intact when a boost changed in flight.
 const split=fresh&&v.factor===factor?extra(kind,factor):0;
 const count=kind==='PRECISION'?streak:finish?v.chain:0;
 push(v,t,fresh?p.awardAmount:amount,kind,count,split);
}
// One authoritative update can include more than one hit. Do not count a
// round payout as a second kill, replay a stale handoff, or award a spend.
export function scoreFrame(v,q,p,mark,lastKill,marked,compact,defer=false){
 const t=q.time,run=p.roundChain,entries=v.receipts;
 const frame=q.frame??tick(t),log=payments.get(p);
 // During a writer transfer an older bank can surface for one draw.
 // Keep the last accepted cursors so catching up cannot pay it twice.
 v.rewound=v.id===p.id&&v.seed===q.seed&&v.place===p.respawn&&time.now>=v.receiptClock&&
  frame>1&&frame<=v.paidFrame&&(frame<v.paidFrame||p.kills<v.frags||q.event<v.paidEvent);
 if(v.rewound){
  entries.length=0;v.pointPulse=v.beatScale=1;v.expanded=v.bump=v.beat=-10;
  if(log&&log.at<=t)log.awards.length=0;
  if(!defer)paintReceipts(v,t,compact);
  return;
 }
 // An opening trigger can beat the first HUD draw. Only use the
 // writer's own new receipts here, never a joining player's balance.
 const opener=(v.id==null||v.seed!==q.seed)&&frame<=4&&q.phase==='playing'&&p.hp>0&&
  !p.away&&p.id===q.localId&&t===log?.at;
 const reset=v.id!==p.id||t<v.time||v.seed!==q.seed||v.place!==p.respawn||
  v.receiptClock>time.now||q.frame<q.eventFloor||q.event<v.paidEvent||p.hp<=0||p.away||p.kills<v.frags;
 if(reset){
  entries.length=0;v.score=p.points;v.frags=p.kills;v.assists=p.assists;v.earned=p.earned;v.awardSerial=p.awardSerial;
  v.chain=0;v.until=-1;v.expanded=v.bump=v.beat=-10;v.nextSecond=3;
  v.heads=0;v.headKill=-1;v.closeCount=0;v.medal=null;
  v.priorPhase='';v.clearPay=0;v.clearAt=-10;
 }
 // Drain stale local payments through the per-item freshness check.
 // Otherwise the guest fallback would replay the old balance change.
 const source=log&&log.seed===q.seed&&log.spawn===p.respawn&&log.at<=t?log:null;
 const paid=bonus(v,q,p,source);
 if(q.phase!=='break')v.clearPay=0;
 else if(paid){v.clearPay=paid;v.clearAt=t;}
 const delta=p.points-v.score,done=p.kills-v.frags;
 const gross=Number.isSafeInteger(p.earned)&&Number.isSafeInteger(v.earned)&&p.earned>=v.earned?
  Math.max(delta,p.earned-v.earned):delta;
 const finish=done>0&&lastKill&&t-p.killAt<lifetime&&tick(p.killAt)<=tick(t);
 v.newFinish=finish;
 const was=v.chain;
 if(finish){
  v.chain=run?.chain||((p.killAt<=v.until+.00001?v.chain:0)+done);
  v.until=run?.until||p.killAt+2.4;
 }
 if(run&&p.hp>0&&!p.away){v.chain=run.chain;v.until=run.until;}
 if(finish&&v.chain>=2&&v.chain!==was){v.expanded=t;v.expandClock=time.now;}
 const recent=source?.awards,factor=boost(q,p);
 if((!reset||opener)&&recent?.length){
  for(const item of recent){
   if(t-item.at>=lifetime||tick(item.at)<(q.eventFloor||0))continue;
   const kill=finishing(item.label);
   const sea=kill&&item.kill===p.kills&&p.oceanAt>=0&&tick(item.at)===tick(p.oceanAt);
   const n=!sea&&item.label==='PRECISION'?headRun(v,item.kill,item.heads):
    kill?Math.max(1,v.chain-(p.kills-item.kill)):0;
   push(v,t,item.amount,sea?'OVERBOARD':item.label,n,sea?0:item.bonus);
  }
 }else if(!reset&&gross>paid&&(!done||finish))guestAwards(v,q,p,mark,marked,finish,done,gross-paid,factor);
 if(done&&v.headKill!==p.kills)v.heads=0;
 if(log)log.awards.length=0;
 if(delta>0||opener&&entries.length){v.bump=t;v.bumpClock=time.now;}
 const pulse=quiet()||v.bump<0?0:clamp(0,1-Math.max(t-v.bump,time.now-(v.bumpClock??time.now))/.19,1);
 v.pointPulse=1+.12*pulse*pulse;
 const remaining=q.nextWave-t,rest=q.phase==='break';
 const seconds=rest?breakSeconds(q.nextWave,t):0,second=seconds<=3?seconds:0;
 if(!rest)v.nextSecond=3;
 if(second&&second<=v.nextSecond&&remaining>second-.5){v.beat=t;v.beatClock=time.now;}
 if(second)v.nextSecond=Math.min(v.nextSecond,second-1);
 v.beatScale=second&&!quiet()&&v.beat>=0?1+.11*clamp(0,1-Math.max(t-v.beat,time.now-(v.beatClock??time.now))/.2,1):1;
 v.earned=p.earned;v.awardSerial=p.awardSerial;v.paidEvent=q.event;v.paidFrame=frame;v.factor=factor;
 v.score=p.points;v.time=t;v.receiptClock=time.now;v.id=p.id;v.seed=q.seed;
 v.place=p.respawn;v.frags=p.kills;v.assists=p.assists;v.priorWave=q.wave;v.priorPhase=q.phase;
 while(entries.length){
  const last=entries[entries.length-1];
  if(t-last[0]<lifetime&&time.now-last[4]<lifetime)break;
  entries.pop();
 }
 if(!defer)paintReceipts(v,t,compact&&typeof pointer!=='undefined'&&pointer.touch);
}
const special=label=>label==='PRECISION'||label==='CLOSE CALL'||crush(label);
const ageOf=(row,t)=>Math.max(0,t-row[0],time.now-row[4]);
// trackRound runs first. When its ribbon already names the feat,
// stamp the cash bonus instead of printing the headline twice.
export function matchRibbon(v,q,p,report){
 if(!report?.feats||report.seed!==q.seed||report.id!==p.id||report.frame!==q.frame||
    report.kills!==p.kills)return;
 const {close,headRun}=report.feats;
 const knife=close>v.closeCount;
 v.closeCount=close;
 // The first report records the score without playing a ribbon. Keep
 // the label if the first trigger arrived before the first HUD draw.
 if(!v.newFinish||q.frame-tick(p.killAt)>12)return;
 for(const row of v.receipts){
  if(row[0]!==q.time)break;
  if(row[2]==='PRECISION'&&headRun>=2||row[2]==='CLOSE CALL'&&knife){
   v.medal=row;break;
  }
 }
}
export function paintReceipts(v,t,phone,use=''){
 const entries=v.receipts;
 if(!entries.length||v.radar?.open){
  for(const row of v.tape)dress(row.line,off);
  return;
 }
 // One featured finish, one quieter payment. A graze on the next
 // target should neither cover the finish nor move it up the screen.
 let lead=0;
 for(let i=0;i<entries.length;i++){
  if(special(entries[i][2])&&ageOf(entries[i],t)<.5){lead=i;break;}
 }
 const main=entries[lead];
 let other=lead?entries[0]:entries[1];
 // Unsigned change from the same packet mustn't bury the roof.
 if(other&&!special(other[2]))for(let i=1;i<entries.length;i++){
  if(entries[i]!==main&&crush(entries[i][2])){other=entries[i];break;}
 }
 const W=canvas.width,H=canvas.height;
 const [x,y,w,h]=canvas.safeArea||[0,0,W,H];
 const offset=phone?clamp(32,w*.065,44):clamp(42,W*.036,62);
 const short=h<515&&w>=410;
 // Include both the platform rail and the actual thumb row. On very
 // short screens the gap can be beside the Guard's clock.
 const two=use==='trade'||use==='triage'||use==='supply';
 const thumb=v.thumbInset||0,inset=(two?v.thumbAlt:use?v.thumbUse:0)||thumb+70;
 const startX=Math.max(x+6,W*.5+offset);
 const edge=Math.min(x+w,v.encounterCeiling?.edge??W);
 const beside=phone&&short?Math.min(W-inset,edge):edge;
 const above=short&&phone&&use&&beside-startX<154;
 // On the shortest phones the magazine is above AIM. Use the gap
 // just under Menu, between the medal (left) and radar (right).
 const tight=phone&&w<490&&h<400&&W>H;
 const end=tight?edge-Math.max(70,(v.radar?.W||0)+8):above?Math.min(W-thumb-72,edge):beside;
 const raised=!short&&H>W&&end-startX<118;
 const keys=tight?y+89:raised?H*.5-38:above?y+h-165:H*.5+3;
 const around=v.encounterBottom>keys-35&&v.encounterRight+90<=end;
 const start=tight?W*.5-2:raised?W*.5+7:startX;
 const anchor=around?Math.max(start,v.encounterRight+6):start;
 const room=end-anchor-(tight?3:7),small=room<185,still=quiet();
 const size=phone?17:clamp(18,W*.016,29);
 const ceiling=Math.max(tight?y+52:y+4,around?0:v.encounterBottom||0,v.bannerBottom||0,tight?0:v.radar?.noteFoot||0);
 const bottom=Math.min(keys,H*.5+3,Math.max(short?H*.5-3:H*.46,ceiling+size*2+3));
 let used=0;
 for(let rank=0;rank<v.tape.length;rank++){
  const line=v.tape[rank],row=rank===0?main:rank===1?other:null;
  if(!row||room<52||rank&&(main[2]===row[2]||ageOf(row,t)>.42)){
   dress(line.line,off);continue;
  }
  const [,amount,kind,bonus,,n]=row,age=ageOf(row,t);
  const head=kind==='PRECISION',close=kind==='CLOSE CALL',stone=crush(kind);
  const hero=!rank&&(head||close||stone),paired=row===v.medal;
  const graze=rank&&kind==='HEADSHOT'&&main[2]==='PRECISION';
  const label=paired||graze?'':head?'HEADSHOT'+(n>=2?' x'+n+(n>=5?'!':''):''):kind;
  const ink=stone?'#ff874d':close?'#85ffda':head?n>=5?'#ff9e61':'#ffdb71':
   kind==='OVERBOARD'?'#91edff':kind?'#ffcb7b':'#fffdf1';
  const base=bonus?'+'+(amount-bonus):'';
  const joined=!kind&&other&&other!==row&&!other[2]&&other[0]===row[0];
  const value='+'+(bonus||(joined?amount+other[1]:amount));
  const digits=.62*(base.length*.8+value.length)+(bonus?.35:0)+(paired?.84:0);
  const tag=label?((stone?.69:.76)*label.length+(hero?1.35:.7))*(hero?.72:.6):0;
  const pop=still||rank?0:small?.07:stone?.22:head?.13+.015*Math.min(5,n||1):.12;
  const kick=still||rank?0:clamp(0,1-age/(stone?.1:.14),1)**2;
  const slide=still||rank||tight?0:small?3:close?16:head?9:3;
  // Reserve peak travel up front. Stack the caption before making
  // the numbers smaller, without ever changing layout mid-animation.
  const width=(room-slide)/(1+pop);
  const stack=tag>0&&width<(digits+tag+.4)*Math.min(15,size*.88);
  const units=stack?Math.max(digits,tag):digits+tag+.4;
  const height=stack?2.13:paired?1.16:1.06;
  const pixels=Math.min(size*(rank?.77:hero?1.1:1),width/units,(bottom-ceiling-used-4)/(height*(1+pop)));
  const caption=Math.max(8.5,pixels*(hero?.72:.6));
  const rowHeight=Math.ceil(pixels*height*(1+pop))+4;
  const gap=bottom-used-rowHeight-ceiling;
  if(pixels<10||gap<0){dress(line.line,off);continue;}
  // Gravity for concrete, a sideways cut for the knife, a rising
  // recoil for precision. One impact, then a still, readable hold.
  const land=stone&&!still&&!rank?clamp(0,1-Math.abs(age-.1)/.09,1):0;
  const lift=still?0:Math.min(gap,(stone?8*kick:0)+pixels*clamp(0,(age-.46)/.34,1)*.62);
  const scale=1+pop*kick;
  const opacity=clamp(0,(lifetime-age)/.22,1)*(rank?.78*clamp(0,(.42-age)/.14,1):1);
  const pose=still?'':'transform-origin:left bottom;transform:translate('+(slide*kick).toFixed(1)+'px,'+(-lift).toFixed(1)+'px) scale('+scale.toFixed(3)+','+(scale-.11*land).toFixed(3)+');';
  const layout=stack?'display:grid;grid-template-columns:max-content 1fr;justify-items:start;':'display:flex;align-items:center;';
  dress(line.line,abs+face+layout+'left:'+anchor+'px;bottom:'+(H-bottom+used)+'px;font-style:italic;font-weight:900;font-size:'+pixels+'px;color:'+ink+';opacity:'+opacity.toFixed(2)+';'+pose);
  used+=rowHeight;
  write(line.base,base||' ');
  dress(line.base,bonus?'font:inherit;font-size:.8em;color:#fffdf1;margin-right:.38em;text-shadow:inherit;':off);
  write(line.amount,value);
  const band=hero?'color:#11171c;background:'+ink+';border-left:.3em double #11171c;transform:skewX(-10deg);text-shadow:none;':
   'color:inherit;text-shadow:inherit;';
  dress(line.amount,'font:inherit;'+(paired?band+'font-style:normal;padding:.04em .24em .07em;':'color:inherit;text-shadow:inherit;'));
  write(line.tag,label||' ');
  dress(line.tag,label?'font:900 '+caption+'px/1 Arial,sans-serif;letter-spacing:.04em;'+band+(hero?'padding:.16em .42em .13em;':'')+
   (stack?'grid-column:1/-1;margin-top:2px;':'margin-left:.62em;'):off);
 }
}
export function showChain(v,t,mobile,left,span,bottom,unit,besidePing=false){
 const {box,caption,digits,bar}=v.streak,n=v.chain;
 if(!(n>=2&&tick(v.until)>tick(t))||v.rewound){dress(box,off);return;}
 const ticks=clamp(0,tick(v.until)-tick(t),48);
 const age=Math.max(t-v.expanded,time.now-(v.expandClock??-1));
 const pop=quiet()||!(age>=0)?0:clamp(0,1-age/.2,1)**2;
 const W=canvas.width,narrow=span<=148;
 const wide=besidePing?clamp(50,span-76,65):mobile?72:narrow?35:clamp(39,W*.0365,56);
 const color=ticks<=12?'#ff9062':n>=5?'#9affe2':'#ffcb7b';
 const location=mobile?'position:relative;pointer-events:none;height:19px;display:flex;gap:5px;align-items:baseline;justify-content:center;':
  abs+'left:'+(left+span-wide)+'px;bottom:'+bottom+'px;height:'+unit+'px;display:grid;align-content:space-between;';
 dress(box,location+face+(besidePing?'margin-left:76px;':'')+'width:'+wide+'px;text-align:center;font-weight:900;line-height:1;color:'+color+';letter-spacing:.01em;background:linear-gradient(90deg,transparent,#10171d8a 22% 78%,transparent);');
 write(caption,'CHAIN');write(digits,n===511?'511+':String(n));
 dress(caption,'color:#f4edda;letter-spacing:'+(narrow?'.04em':'.07em')+';font:900 '+(narrow?'9px':'clamp(9px,.68vw,11px)')+'/1 Arial;');
 dress(digits,'color:inherit;letter-spacing:.01em;font:900 '+(mobile?'13px':narrow?'16px':'clamp(17px,1.5vw,23px)')+'/1 Arial;'+
  (pop?'transform:scale('+(1+pop*(mobile||narrow?.13:n>=5?.28:.21)).toFixed(3)+');':''));
 dress(bar,(mobile?abs+'left:0;right:0;bottom:0;':'')+'height:3px;background:'+color+';transform-origin:left;transform:skew(-17deg) scaleX('+(ticks/48)+');box-shadow:0 1px 3px #0a1013;');
}
