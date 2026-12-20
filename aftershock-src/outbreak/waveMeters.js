// Wave Survival's round, life, kit and equipment artwork. Values come from
// the local player's acknowledged snapshot. Only the weapon panel
// can show a local draw, reload reach or still-travelling shot.
import {state as s} from '../state.js';
import {dress,write} from '../games/kept.js';
import {keyLabel} from '../games/bindings.js';
import {commas} from '../games/rounds.js';
import {zombieMap,zombieName} from '../games/entry.js';
import {formation} from './encounters.js';
import {matchRibbon,showChain} from './scoreInk.js';
import {glyph} from '../games/pad.js';
import {banner,openingPrint,slamTitle,clearTitle,slamAt,stringsAt,titleEnd,roundPulse,roundTallyLabel,roundTransitionColor,breakSeconds,tally,paths,colors} from './waveInk.js';
import {radarSize} from './radar.js';

const abs='position:absolute;pointer-events:none;',off='display:none;pointer-events:none;';
const flex='display:flex;align-items:center;',stack='display:flex;flex-direction:column;';
const cream='#f4edda',peach='#ffd0a0',gold='#ffcb7b',hot='#ff7947',mint='#9affe2';
const face='font-family:Arial,Helvetica,sans-serif!important;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1;';
const dark='text-shadow:0 2px 4px #0a1013,0 0 13px #080b0ed9;';
const edge='text-shadow:-1px 0 1px #081017,1px 0 1px #081017,0 -1px 1px #081017,0 1px 1px #081017,0 1px 5px #081017;';
const soft=abs+'z-index:-1;inset:-45% -38%;background:radial-gradient(ellipse,#070f14a3,transparent 70%);';
const inkShade='filter:drop-shadow(0 0 1px #1c120c) drop-shadow(0 2px 3px #1c120cd9);';
const clip='clip-path:polygon(19% 0,100% 0,100% 81%,81% 100%,0 100%,0 19%);';
const effect='isolation:isolate;pointer-events:none;box-sizing:border-box;';
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi));
const font=(size,weight=700,color=cream,kern=0)=>face+'font-size:'+size+'px;font-weight:'+weight+';letter-spacing:'+kern+'em;color:'+color+';';
const secs=n=>Math.max(0,Math.ceil(n-.0001))+'s';
const icon=new Map();
function vector(key,paths,hue,view='0 0 32 32'){
 if(!icon.has(key)){
  const text='<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="'+view+'" color="'+hue+'" fill="currentColor">'+paths+'</svg>';
  let url='';
  try{url=URL.createObjectURL(new Blob([text],{type:'image/svg+xml'}));}catch{}
  icon.set(key,url?"url('"+url+"') center/100% 100% no-repeat":'none');
 }
 return icon.get(key);
}
function clearInk(v,key){
 const old=v[key];v[key]=null;
 if(old?.url)URL.revokeObjectURL(old.url);
}
export function releaseReadings(v){
 if(!v)return;
 clearInk(v,'tallyInk');clearInk(v,'titleInk');
 v.roundSeen=false;v.stencil=null;v.cartridge=null;
 for(const bg of icon.values()){
  const url=bg.match(/^url\('([^']+)'\)/)?.[1];
  if(url)URL.revokeObjectURL(url);
 }
 icon.clear();
}
// roundReadout.js retries a denied canvas or failed encoding without
// replacing other HUD elements. Superseded work cannot leak into a new run.
function print(v,key,id,paint){
 if(v[key]?.id!==id){
  clearInk(v,key);
  v[key]={id,url:'',pending:false,misses:0,after:-1};
 }
 const run=v[key];
 if(typeof OffscreenCanvas==='undefined'){run.misses=2;return '';}
 if(run.url||run.pending||time.now<run.after)return run.url;
 const retry=()=>{
  if(v[key]!==run)return;
  run.pending=false;
  if(++run.misses>1)run.after=time.now+Math.min(2,.125*2**Math.min(4,run.misses-2));
 };
 let sheet=null;
 try{
  sheet=paint();
  if(!sheet?.convertToBlob){retry();return '';}
  run.pending=true;
  sheet.convertToBlob({type:'image/png'}).then(blob=>{
   if(v[key]!==run)return;
   if(!blob?.size){retry();return;}
   run.url=URL.createObjectURL(blob);run.pending=false;
   if(!run.url)retry();
  }).catch(retry).finally(()=>{try{sheet.width=sheet.height=1;}catch{}});
 }catch{retry();}
 return '';
}
function draw(v,box,label){
 const b=label(),mark=box();
 const inner=box('',off,[mark,b]);
 return {key:box('',off,[inner],true),inner,mark,tag:b};
}
export function bindReadings(v,box,label){
 v.ticks=box();v.roundNumber=label();v.streetName=label();
 v.roundNames=box('',off,[v.wave,v.roundNumber]);
 v.roundWords=box('',off,[v.roundNames,v.count,v.streetName]);
 v.round=box('',off,[box('',soft),v.ticks,v.roundWords]);
 v.plus=box();v.pts=label();
 v.hpRow=box('',off,[v.plus,v.hp]);
 v.wallet=box('',off,[v.points,v.pts]);
 v.vitals=box('',off,[v.hpRow,v.wallet]);
 v.flash=box();
 v.hpBar=box('',off,[v.health.fill,v.flash,box('',abs+'inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(20% - 2px),#0b1015ba calc(20% - 2px) 20%);')]);
 v.life=box('',off,[box('',soft+'inset:-212% -38% -58%;'),v.vitals,v.hpBar,v.kills]);
 v.gearTiles=[draw(v,box,label),draw(v,box,label),draw(v,box,label)];
 v.lamp=draw(v,box,label);
 v.equip=box('',off,[...v.gearTiles.map(a=>a.key),v.lamp.key]);
 v.roundTitle=box();v.subtitle=label();
 v.ink=box('',off,[v.roundTitle,v.subtitle]);
 v.reserve=label();v.firstRound=box();v.spentRound=box();v.refill=box();
 v.stock=box('',off,[v.ammo,v.reserve]);
 v.strip=box('',off,[v.mag.fill,v.firstRound,v.spentRound,v.refill]);
 v.tier=label();v.bolt=box();
 v.badge=box('',off,[v.bolt,v.tier]);
 v.weaponRow=box('',off,[v.weapon,v.badge]);
 v.kit=box('',off,[box('',soft),v.weaponRow,v.stock,v.strip,v.reload]);
 v.wave.class='survival-round';v.hp.class='survival-health';v.points.class='survival-points';v.ammo.class='survival-ammo';
}
// Last Ride Out 2, simulation.js wave() and roundReadout.js captionFor().
// Use the same seeded formation as the enemies, including later packs and
// rotating formations. Co-op never receives the solo Carillon warning.
function roundCaption(q,nav,bell){
 const map=nav?.map;
 if(!zombieMap(map)||q.wave<=1)return zombieName(map);
 const plan=formation(q.wave,q.seed);
 const title=bell?'The Carillon':plan.pack?'Burnt Runners':plan.heavy?'The Crossing Guard':
  q.wave===2?'Crawlers':q.wave===3?'Bloaters':q.wave===4?'Brute':plan.title;
 return title?title.toUpperCase():zombieName(map);
}
function stamp(v,q,p,nav,phone,x,y,width,height){
 v.bannerBottom=0;
 if(v.rewound){v.opening=v.street=false;dress(v.ink,off);return;}
 // Never replay the opening title when joining a wave already in progress.
 const began=!nav?.awaitingStart,first=!v.roundSeen||v.seedSeen!==q.seed||q.time<v.inkTime;
 const clear=q.phase==='break',n=Math.max(1,q.wave-Number(clear));
 if(first||v.inkWave!==q.wave||v.inkBreak!==clear||(!v.played&&began)){
  v.inkAt=first&&(q.time>1||clear)?-100:q.time;
  v.inkClock=time.now;
  v.cornerAt=v.inkAt;
  v.roundSeen=true;v.seedSeen=q.seed;v.inkWave=q.wave;v.inkBreak=clear;v.inkCaption=null;
 }
 v.played=began;v.inkTime=q.time;
 const age=clear?Math.max(q.time-v.inkAt,time.now-(v.inkClock??time.now)):q.time-v.inkAt;
 const initial=n===1&&!clear;
 // Ordinary solo starts inline. The larger impact print is the co-op
 // opening. Waiting for the first control never spends either animation.
 const intro=began&&initial&&age>=0&&age<titleEnd&&p.hp>0;
 v.street=intro&&!!nav?.solo;
 if(v.street)v.inkMap=nav.map;
 v.opening=intro&&!v.street;

 const guard=q.enemies.some(e=>e.kind===6)||q.guardPrize>0&&q.guardUntil>q.time;
 const tallGuard=guard&&width<=620&&height>=476;
 // Preserve the live dodge order on the one-line landscape display.
 const order=!!q.guardCode||q.enemies.some(e=>e.action&&e.kind!==6);
 const mobile=phone||width<520;
 const ping=!nav?.solo&&!(phone&&width>=535);
 const short=height<430||mobile&&height<650||!mobile&&width<650&&height<520;
 // Where only one announcement fits the Guard and the live route take
 // precedence. The corner still gets its full transition on these glass sizes.
 if(v.street||!began||p.hp<=0||p.away||v.radar?.open||age<0||age>=(initial?titleEnd:2.4)||
    width<260||order&&height<560||mobile&&guard||
    short&&(!clear||guard||order||height<320||height<560&&width<510)){
  // Rotation may leave a valid image URL from a roomier viewport.
  // Keep the corner round visible whenever the centre print is hidden.
  v.opening=false;dress(v.ink,off);return;
 }
 const src=!short&&print(v,'titleInk',n+':'+clear+':'+phone,()=>{
  const sheet=new OffscreenCanvas(1160,240),c=sheet.getContext('2d');
  if(!c||c.isContextLost?.())return null;
  c.letterSpacing=phone?'.63px':'1.82px';
  if(initial)openingPrint(sheet,c);else banner(sheet,n,clear,c);
  return sheet;
 });
 // Last Ride Out 2 roundReadout.js, using the visible safe area.
 const compact=width<=760||height<=540;
 let size=initial?(width<=550?width*.61:Math.min(width*.39,height*.48,530)):
  width<=550?.76*width:compact?Math.min(width*.55,height*.59):Math.min(width*.48,height*.63,690);
 let top=(initial?(width<=550?.21:.16):width<=550?.28:.23)*height;
 let delay=0;
 if(short){
  // No extra sheet on a phone that previously had no centre print.
  // Below 430px the action sits below the sight. On taller landscape
  // phones it moves above it, so yield the first beat to that row.
  const flow=phone&&height>=430&&height<560;
  delay=flow||width<550||height<352?1.1:0;
  size=Math.min(265,height<560?width-348:width*.76);
  top=canvas.height*.5-y-(flow?48:delay?60:81);
  if(age<delay||top<75||height>=560&&top<(ping?215:168)){
   dress(v.ink,off);return;
  }
 }else if(mobile){
  size=Math.min(width*(clear?.54:.42),height*.32);
  // The co-op Ping row moves to the header on wider touchscreens.
  // On a short portrait screen wait until the team ribbon clears.
  const above=Math.max(ping?222:154,(v.radar?.noteFoot||0)-y);
  top=Math.max(above+size*.16+8,height*.28);
  if(clear&&y+top+size*.14+20>canvas.height*.5-80)delay=1.1;
  if(age<delay){dress(v.ink,off);return;}
 }else if(width<940){
  // Reserve the crew and the objective on either side, including the
  // opening's 1.52× stretch and the raked title's shorter 1.21× settle.
  const peak=initial?1.53:1.22;
  size=Math.min(size,(width-2*(width*.036+166))/peak);
  top=Math.max(top,height*.046+51+(size*.11+12)*peak*(initial?1.26:1));
 }
 if(guard){
  if(tallGuard){size=Math.min(width*.42,height*.30);top=Math.max(214,height*.34);}
  else if(height<=475){top=.31*height;if(width<=620)size=Math.min(width*.55,height*.59);}
  else top=(compact?.30:.27)*height;
 }
 const pose=v.titlePose||(v.titlePose={style:{}}),caption=v.titleNote||(v.titleNote={style:{}});
 const reduced=me.reduceMotion||me.reduceFlashing;
 if(initial)slamTitle(pose,caption,age,reduced);
 else if(clear)clearTitle(pose,caption,age,reduced,delay);
 else{
  pose.style.opacity=clamp((2.4-age)*2.3);
  pose.style.transform='translate(-50%,-50%)'+(reduced?'':' scale('+(1+.21*(1-clamp(age/.24))**3+.04*age)+')');
  caption.style.opacity=clamp((age-.12)*5);
 }
 if(!short&&!src&&v.titleInk.misses<2){dress(v.ink,off);return;}
 if(initial)v.cornerAt=v.inkAt+titleEnd;
 v.bannerBottom=y+top+(short?20:Math.ceil(size*.14)+20);
 dress(v.ink,abs+'left:'+(x+width*.5)+'px;top:'+(y+top)+'px;width:'+size+'px;transform:'+pose.style.transform+';opacity:'+pose.style.opacity+';'+stack+'align-items:center;');
 const title='ROUND '+roundTallyLabel(n)+(clear?' CLEAR':'');
 write(v.roundTitle,src?' ':title);
 if(short){
  dress(v.roundTitle,font(Math.min(23,size/(title.length*.78+2)),900,'#0b201e',.02)+
   'background:'+mint+';transform:skewX(-10deg);border-inline:.38em double #0b201e;padding:.08em .42em .12em;box-shadow:0 1px 3px #050707bf;');
  dress(v.subtitle,off);return;
 }
 dress(v.roundTitle,!src?font(Math.min(58,size*.13,size*1.3/title.length),900,clear?mint:'#ffd6c9',.03)+edge+'font-style:italic;':'width:100%;height:'+(size*240/1160)+'px;background:url('+src+') center/100% 100% no-repeat;'+inkShade);
 const bell=nav?.solo&&q.wave%10===8;
 if(!v.inkCaption||v.inkMap!==nav?.map||v.inkBell!==bell){
  v.inkCaption=roundCaption(q,nav,bell);v.inkMap=nav?.map;v.inkBell=bell;
 }
 // The wave has already advanced during a break. Tease the actual
 // upcoming formation, keeping a guest's unearned payout off screen.
 const stage=bell?'CARILLON':q.wave%5===1?'GUARD':q.wave%5===0?'RUNNERS':v.inkCaption;
 const pay=clear&&v.clearPay?'+'+commas(v.clearPay):'';
 // The first draw precedes the action prompt on this frame.
 const showPay=pay&&(!v.prompt||age>0&&!v.prompt.text?.includes(pay+' pts'));
 const detail=clear?(showPay?pay+' PTS   /   ':'')+stage+' NEXT':v.inkCaption;
 write(v.subtitle,detail);
 dress(v.subtitle,font(tallGuard?9:clamp(width*.01,10,16),clear?900:700,clear?gold:'#fff2dc',tallGuard?.1:phone?.12:clear?.18:.36)+edge+
  'text-align:center;margin-top:.5em;opacity:'+caption.style.opacity+';'+(phone?'white-space:normal;text-wrap:balance;width:max-content;max-width:'+Math.floor(width*.72)+'px;':''));

}
function art(v,q,left,phone,mobile,small,x,y,width,height){
 const rest=q.phase==='break',seconds=rest?breakSeconds(q.nextWave,q.time):0,urgent=rest&&seconds<=3;
 // The room increments wave before entering the shop. Last Ride Out
 // leaves the completed round on the meter until the next wave opens.
 const shown=Math.max(1,q.wave-Number(rest));
 const n=Math.min(60,shown),rows=Math.ceil(n/15),cols=Math.ceil(n/rows/5);
 const raw=rows===1&&n%5?(cols-1)*64+18+n%5*13:cols*64;
 const h=v.opening?clamp(height*.05,30,55):clamp(height*.08,48,84),tw=Math.min(width*.108,h*raw/(rows*74));
 if(!mobile){
  const url=print(v,'tallyInk',n,()=>tally(n));
  dress(v.ticks,url?'width:'+tw+'px;height:'+h+'px;background:url('+url+') center/100% 100% no-repeat;'+inkShade:
   'width:5px;background:#ff7139;transform:skewX(-11deg);height:'+Math.round(h*.72)+'px;'+inkShade);
 }else dress(v.ticks,off);
 const scale=mobile?10:clamp(width*.0095,11,15),space=clamp(width*.01,9,18);
 dress(v.round,(mobile?'position:relative;':abs+'left:'+x+'px;top:'+y+'px;')+effect+flex+'gap:'+space+'px;'+edge);
 const inline=v.street&&!mobile&&width>=760;
 const group=inline?flex+'gap:16px;padding-bottom:'+(h*.51)+'px;':stack+'gap:6px;';
 dress(v.roundWords,mobile?flex+'gap:8px;':'position:relative;'+group+'border-left:1px solid #fff3da70;padding-left:'+clamp(width*.01,10,16)+'px;');
 if(inline){
  // readout.street brings in the district just after the downbeat and
  // fades it with the strings without shifting the counter or Menu.
  const age=q.time-v.inkAt,enter=clamp((age-slamAt-.06)*6),leave=clamp((age-stringsAt)/(titleEnd-stringsAt));
  const opacity=enter*(2-enter)*(1-leave*leave*(3-2*leave));
  const shift=me.reduceMotion?'':'transform:translateX('+(-8*(1-enter)**3)+'px);';
  write(v.streetName,zombieName(v.inkMap));
  dress(v.streetName,abs+'bottom:0;left:'+clamp(width*.01,10,16)+'px;opacity:'+opacity+';'+shift+font(clamp(width*.012,13,20),900,'#fff5dc',.135)+edge);
 }else dress(v.streetName,off);
 dress(v.roundNames,v.opening&&v.titleInk?.url?off:flex+'gap:'+(.6*scale)+'px;');
 const roundLabel=roundTallyLabel(shown);
 write(v.wave,'ROUND');write(v.roundNumber,roundLabel);
 dress(v.wave,font(scale,700,cream,mobile?.08:.22)+edge);
 const age=q.time-v.cornerAt;
 const reduced=me.reduceMotion||me.reduceFlashing;
 const pulse=v.played?roundPulse(age,reduced):'';
 const tone=roundTransitionColor(v.played&&!rest?age:9,reduced);
 dress(v.roundNumber,font((mobile?1.95:2.28)*scale,1000,rest?mint:tone.color,shown<=5?.04:-.015)+
  (rest?edge:'text-shadow:'+tone.glow+';')+'transform-origin:center;'+pulse);
 const waiting=q.lastStand?.armed&&!q.lastStand.done&&!q.lastStand.fighting&&!left;
 write(v.count,rest?'NEXT IN '+seconds+'s':waiting?'LAST STAND':left+' LEFT');
 dress(v.count,font(mobile?9:clamp(width*.008,11,13),urgent?900:700,urgent?'#ff9062':peach,mobile?.06:.14)+edge+'transform-origin:left;transform:scale('+(v.beatScale||1)+');');
 return tw+space+clamp(width*.01,10,16)+(9.4+Math.max(0,roundLabel.length-2)*1.25)*scale+(inline?7*scale:0);
}
function vitals(v,q,p,nav,mobile,left,base,pw,width,blocked){
 const cap=p.maxHp||100,life=clamp(p.hp/cap);
 const {health,strip}=v.injuryFrame;
 v.clock=q.time;
 const gain=health===2;
 const num=mobile?15:clamp(width*.021,24,35),ws=mobile?15:clamp(width*.016,19,28);
 // The centered co-op log shares this row on small landscape displays.
 const rowLimit=mobile&&width>=535?Math.min(148,width*.5-140):148;
 const span=mobile?nav?.solo?134:rowLimit:pw;
 dress(v.life,(mobile?'position:relative;':abs+'left:'+left+'px;bottom:'+base+'px;')+effect+stack+'gap:'+(mobile?5:7)+'px;width:'+Math.min(span,pw)+'px;'+(!p.hp?'opacity:.6;':''));
 dress(v.vitals,flex+'justify-content:space-between;gap:3px;');
 dress(v.hpRow,flex+'gap:'+(num*.24)+'px;');
 const plus=vector(gain?'gain':'injury','<path d="M11 1h10v10h10v10H21v10H11V21H1V11h10z"/>',gain?mint:'#ff733e');
 dress(v.plus,'width:'+(num*.71)+'px;height:'+(num*.71)+'px;background:'+plus+';filter:drop-shadow(0 1px 3px #45190b);');
 write(v.hp,String(Math.max(0,Math.ceil(p.hp))));
 dress(v.hp,font(num,900,gain?mint:health===1?'#ff9062':cream,-.019)+dark);
 const score=commas(Math.max(0,Math.floor(p.points))),fitting=Math.min(ws,Math.max(10,(Math.min(pw,span)-num*2.8)/(.6*score.length+1.38)));
 dress(v.wallet,flex+'gap:'+(fitting*.36)+'px;transform-origin:right;'+(v.pointPulse&&v.pointPulse!==1?'transform:scale('+v.pointPulse+');':''));
 write(v.points,score);dress(v.points,font(fitting,700,gold,.01)+dark);
 write(v.pts,'PTS');dress(v.pts,font(fitting*.48,700,gold,.13)+dark);
 dress(v.hpBar,'position:relative;transform:skew(-14deg);overflow:hidden;background:#080c0fc7;box-shadow:0 1px 5px #0a101359;height:'+(mobile?5:7)+'px;');
 dress(v.health.fill,abs+'inset:0;background:'+(p.hp<35?'#ff6038':cream)+';transform-origin:left;transform:scaleX('+life+');');
 if(strip){
  const [inset,alpha,healing]=strip;
  const ink=healing?"rgb(86 241 205 / "+alpha+")":"repeating-linear-gradient(115deg,rgb(180 49 33 / "+alpha+") 0 3px,rgb(255 148 109 / "+alpha+") 3px 5px)";
  dress(v.flash,abs+'inset:'+inset+';background:'+ink+';');
 }else dress(v.flash,off);
 let joined=0,up=0;
 for(const other of q.players)if(!other.away){joined++;if(other.hp>0)up++;}
 const team=joined>1?up+'/'+joined+' UP':'',armor=p.gear.armor?'ARMOR':'';
 const shell=p.gear.shell?'SHELL '+(blocked?'BLOCKED':p.gear.recharge?secs(p.gear.recharge):'✓'):'';
 const labels=[team,armor,shell].filter(Boolean);
 if(!mobile&&p.kills>0)labels.push(commas(p.kills)+(p.kills===1?' KILL':' KILLS'));
 if(!mobile&&p.assists>0)labels.push(commas(p.assists)+' AST');
 const status=labels.join('  ·  ');
 write(v.kills,status||' ');
 dress(v.kills,status?(mobile?'':abs+'left:0;top:calc(100% + 6px);')+font(mobile?9:10,700,blocked?mint:cream,.069)+dark+(mobile?'white-space:normal;':'width:max-content;white-space:nowrap;')+'line-height:1.23;max-width:'+(mobile?pw:pw+112)+'px;overflow:hidden;text-overflow:ellipsis;':off);
}
function tools(v,q,p,nav,controller,phone,mobile,left,base,width,pw,touch){
 const side=phone?clamp((pw-(nav?.solo?9:6))/(nav?.solo?4:3),width<310?32:36,46):mobile?31:width<=760||canvas.height<=540?30:clamp(width*.0285,33,46);
 const gap=phone?3:clamp(.008*width,9,14);
 const lift=base+26+clamp(width*.021,24,35);
 const alive=p.hp>0&&q.phase!=='lost';
 showChain(v,q.time,mobile,left,pw,lift,side,mobile&&q.players.length>1&&(!phone||width<535));
 dress(v.equip,(mobile?'position:relative;':abs+'left:'+left+'px;bottom:'+lift+'px;')+flex+'gap:'+gap+'px;'+(alive?'':'opacity:.52;'));
 for(let i=0;i<3;i++){
  const tile=v.gearTiles[i],hue=colors[i];
  if(!i&&!nav?.solo){dress(tile.key,off);continue;}
  const cool=i?Math.ceil((p.fields>>>(i===1?0:8)&255)/20):!!p.bloomSpent;
  const use=phone&&i&&alive&&!cool;
  const key=i===1?'stasis':'grenade';
  const label=!i?(cool?'×0':'×1'):cool?cool+'s':phone?'':controller?glyph(i===1?'Up':'LB'):keyLabel(i===1?'five':'four');
  const diagram=vector('equipment'+i,paths[i],hue);
  const size='width:'+side+'px;height:'+side+'px;';
  dress(tile.key,'position:relative;display:grid;place-items:center;'+size+clip+'background:'+hue+';flex:none;'+
   (phone&&i?'pointer-events:auto;touch-action:none;':'pointer-events:none;')+(!i&&cool?'opacity:.43;':''));
  dress(tile.inner,abs+'inset:1.5px;display:grid;place-items:center;'+clip+'background:linear-gradient(125deg,#0b161bee,#101c23bf);');
  dress(tile.mark,'width:71%;height:71%;background:'+diagram+';pointer-events:none;'+(cool?'opacity:.43;':'')+(label?'transform:translate(-4%,-7%);':''));
  write(tile.tag,label||' ');
  dress(tile.tag,label?abs+'right:0;bottom:0;padding:1px 4px 1px 3px;background:#0d171b;'+font(label.length>3?8:10,700,'#fff5dc')+dark:off);
  if(use&&tile.key.press?.pressed)touch[key]=true;
 }
 // Last Ride Out phoneButtons.light. Keep desktop free for the chain meter.
 const lamp=v.lamp;
 if(!phone||!alive){dress(lamp.key,off);return;}
 const on=!!s.zLamp,col=on?'#ffcb7b':'#d7e7e9';
 const path='<path d="M3 4h8l-2 6v10H5V10zM4 10h6m4-5 5-2m-5 5h7m-7 3 5 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
 const icon=vector(on?'lampOn':'lampOff',path,on?'#172024':col,'0 0 24 24');
 dress(lamp.key,'position:relative;display:grid;place-items:center;width:'+side+'px;height:'+side+'px;'+clip+'background:'+col+';flex:none;pointer-events:auto;touch-action:none;');
 dress(lamp.inner,abs+'inset:1.5px;display:grid;place-items:center;'+clip+'background:'+(on?'#ffcb7b':'linear-gradient(125deg,#0b161bee,#101c23bf)')+';');
 dress(lamp.mark,'width:71%;height:71%;background:'+icon+';pointer-events:none;');
 if(lamp.key.press?.pressed)touch.light=true;
}
// One repeated cartridge profile per magazine, with a single clipped
// boundary for ammo changes. A shot never builds a fresh image or SVG.
function magazine(v,w,g,sw,phone,charge){
 const size=w.size,count=Math.max(1,Math.min(32,size)),energy=w.energy&&w.energy!=='rocket';
 const h=phone?7:sw*42/540,progress=g.reload&&w.duration?clamp(1-g.reload/w.duration):null;
 const live=Math.ceil(count*w.ammo/(size||1));
 const hotAmmo=w.ammo<=(w.id===2?0:5)&&!energy;
 const hue=energy?'#91f6c1':hotAmmo?'#ff673b':'#fff1d5';
 const len=540/count,bw=Math.min(17,len*.68);
 const mark='position:absolute;pointer-events:none;inset:0;';
 // Outbreak keeps the empty cases in view while the refill rail runs.
 // The acknowledged ammunition only changes when the magazine seats.
 dress(v.refill,progress!==null?abs+'bottom:-4px;left:0;width:100%;height:3px;background:'+mint+
  ';box-shadow:0 1px 2px #061219;transform-origin:left;transform:scaleX('+progress.toFixed(3)+');':off);
 if(!size){
  dress(v.strip,'position:relative;align-self:flex-end;width:'+sw+'px;height:'+Math.max(4,h*.52)+'px;background:#061219ba;transform:skewX(-10deg);');
  dress(v.mag.fill,mark+'background:#ddbdff;transform-origin:left;transform:scaleX('+clamp(charge||0).toFixed(2)+');');
  dress(v.firstRound,off);return;
 }
 if(v.stencil!==count||v.energy!==energy||!icon.has('strip-'+count+'-'+hue)){
  v.stencil=count;v.energy=energy;
  const plate=(fill)=>{
   const key='strip-'+count+'-'+fill;
   if(icon.has(key))return icon.get(key);
   let runs='';
   for(let i=0;i<count;i++){
    const x=540-(i+.5)*len-bw*.5-2;
    if(energy)runs+='<rect x="'+x+'" y="4" width="'+bw+'" height="34"/>';
    else runs+='<path d="M'+x+' 32V12l'+(bw*.25)+' -7 '+(bw*.25)+' -3 '+(bw*.25)+' 3 '+(bw*.25)+' 7V32Z"/><rect x="'+x+'" y="35" width="'+bw+'" height="5"/>';
   }
   return vector(key,'<g transform="matrix(1 0 -.13 1 5 0)">'+runs+'</g>',fill,'0 0 540 42');
  };
  v.emptyMag=plate(energy?'#a3bfb766':'#eadbc556');
  v.brightMag=plate(energy?'#91f6c1':'#fff1d5');
  v.alertMag=plate(energy?'#91f6c1':'#ff673b');
  v.nextMag=plate(energy?'#91f6c1':'#ffae60');
 }
 const start=100*(1-live/count);
 dress(v.strip,'position:relative;align-self:flex-end;width:'+sw+'px;height:'+h+'px;background:'+v.emptyMag+';filter:drop-shadow(0 2px 2px #090e13);');
 dress(v.mag.fill,mark+'background:'+(hotAmmo?v.alertMag:v.brightMag)+';clip-path:inset(0 0 0 '+start+'%);');
 dress(v.firstRound,!energy&&!hotAmmo&&live?mark+'background:'+v.nextMag+';clip-path:inset(0 '+Math.max(0,100-start-100/count)+'% 0 '+start+'%);':off);
}
// Last Ride Out feedback.js samples the last rendered magazine and
// starts one flutter when a batch of shots has reduced its ammunition.
function spentRound(v,q,p,w,phone,mobile,sw){
 const g=p.gear,previous=v.cartridge;
 const visible=!phone&&!mobile&&p.hp>0&&!p.away&&w.size&&!w.energy&&
  !g.cycle&&!s.zGuestHand?.swap;
 if(!visible||me.reduceMotion||me.reduceFlashing){
  v.cartridge=null;dress(v.spentRound,off);return;
 }
 const t=q.time,cap=Math.min(32,w.size);
 const same=previous&&previous.seed===q.seed&&previous.owner===p.id&&previous.life===p.respawn&&
  previous.slot===g.slot&&previous.gun===w.id&&previous.tier===w.tier&&previous.size===w.size&&
  t>=previous.time&&q.event>=previous.event&&g.serial>=previous.serial;
 // Use confirmed rounds so optimistic guest shots cannot flutter again
 // when their bank is acknowledged. Draws and tier changes start anew.
 const sample=same?previous:(v.cartridge={seed:q.seed,owner:p.id,life:p.respawn,
  slot:g.slot,gun:w.id,tier:w.tier,size:w.size,at:-Infinity,shown:-Infinity});
 if(same&&g.serial>sample.serial&&w.ammo<sample.ammo){
  sample.at=t;sample.shown=time.now;
  sample.x=1-(Math.ceil(cap*sample.ammo/w.size)-.5)/cap;
 }
 sample.time=t;sample.event=q.event;sample.serial=g.serial;sample.ammo=w.ammo;
 // Match the hit marker clock. A guest can draw several frames between
 // updates. The casing should move through them and expire during a stall.
 const age=Math.max(t-sample.at,time.now-sample.shown);
 if(age>=.23){dress(v.spentRound,off);return;}
 const u=clamp(age/.23),late=u>=.37,k=late?(u-.37)/.63:u/.37;
 const dx=late?-10-16*k:-2.5-7.5*k,dy=late?-18+8*k:-18*k;
 const angle=late?-65-90*k:7-72*k,opacity=late?.85*(1-k):1-.15*k;
 dress(v.spentRound,abs+'bottom:0;left:'+(sample.x*100)+'%;width:5px;height:'+(sw*42/540)+'px;'+
  'background:#ffc376;clip-path:polygon(50% 0,100% 27%,100% 100%,0 100%,0 27%);opacity:'+opacity+
  ';transform:translate('+dx+'px,'+dy+'px) rotate('+angle+'deg);');
}
function loadout(v,q,p,w,phone,mobile,width,height,top,end,controller){
 if(p.hp<=0){v.cartridge=null;dress(v.kit,off);return;}
 const confirmed=w;
 const local=s.zGuestHand;
 const g=local||p.gear;
 if(local)w=local.gun;
 if(s.zPendingShots&&!local?.swap)w={...w,ammo:Math.max(0,w.ammo-s.zPendingShots)};
 const blade=!w.size,compact=width<=760||height<=540;
 const sw=mobile?clamp(width*.29,92,126):compact?133:clamp(width*.14,156,238);
 // On short phones the right-hand aim button starts just below the
 // cartridge strip. Keep long upgraded names on one line in this band.
 const shortKit=mobile&&width<490&&height<375;
 const big=mobile?(shortKit?22:26):compact?36:clamp(width*.041,42,70);
 const unit=mobile?13:compact?14:clamp(width*.015,16,25);
 const title=w.tier&&(mobile||compact)&&w.name.length>13?w.baseName||w.name:w.name+(!w.tier&&w.id<=2&&!mobile?' / '+w.type:'');
 const charge=blade?(s.zTideHand?.charge??g.charge):0;
 const a=blade?(charge?Math.floor(100*charge)+'%':'∞'):String(w.ammo).padStart(2,'0');
 const rest=blade?(charge?'CHARGE':'KATANA'):'/ '+w.reserve;
 const size=mobile?(shortKit?9:10):clamp(width*.009,11,14);
 const color=blade||w.ammo>(w.id===2?0:5)?cream:hot;
 const span=mobile?Math.max(129,sw+10):compact?148:Math.round(width*.34);
 dress(v.kit,abs+effect+top+'right:'+end+'px;text-align:right;'+stack+'align-items:flex-end;max-width:'+span+'px;');
 dress(v.weaponRow,flex+'max-width:100%;gap:'+(mobile?4:7)+'px;');
 write(v.weapon,title);
 dress(v.weapon,font(size,800,cream,compact||mobile?.02:.12)+dark+'line-height:1.3;min-width:0;overflow:hidden;text-overflow:ellipsis;');
 if(w.tier){
  if(v.lastTierSlot===g.slot&&v.lastTierGun===w.id&&w.tier>v.lastTier)v.tierFlashAt=q.time;
  write(v.tier,(mobile||compact?'T':'VESPER  TIER ')+w.tier);
  dress(v.bolt,'width:8px;height:12px;background:#f5c2ff;clip-path:polygon(57% 0,10% 58%,43% 58%,36% 100%,93% 34%,61% 34%);');
  dress(v.tier,font(mobile?9:compact?10:11,900,'#fae0ff',.05)+dark);
 }
 v.lastTierSlot=g.slot;v.lastTierGun=w.id;v.lastTier=w.tier||0;
 const tierAge=v.tierFlashAt!=null?q.time-v.tierFlashAt:9;
 const tierPop=!me.reduceMotion&&tierAge>=0&&tierAge<.55?1+.16*(1-tierAge/.55)**2:1;
 dress(v.badge,w.tier?flex+'flex:none;gap:2px;padding:2px 6px 2px 4px;background:linear-gradient(120deg,#33184ef0,#221134eb);border:1px solid #f0b5ff;box-shadow:0 0 '+(tierPop>1?16:9)+'px #d46aff99;'+
  'transform:scale('+tierPop.toFixed(3)+');clip-path:polygon(4px 0,100% 0,100% calc(100% - 4px),calc(100% - 4px) 100%,0 100%,0 4px);':off);
 dress(v.stock,'display:flex;justify-content:flex-end;align-items:baseline;gap:'+(mobile?6:9.52)+'px;margin:'+(mobile?'1px 0 3px':'3px 0 6px')+';');
 write(v.ammo,a);dress(v.ammo,font(big,1000,color,-.045)+dark+'transform:skew(-5deg) scaleX(.86);transform-origin:right;');
 write(v.reserve,rest);dress(v.reserve,font(unit,700,'#fae7c9',.025)+dark);
 magazine(v,w,g,sw,mobile,charge);
 spentRound(v,q,p,confirmed,phone,mobile,sw);
 const low=!blade&&!w.ammo&&!w.reserve,refill=low&&g.emptyDelay>0;
 const reload=!blade&&w.ammo<=(w.id===2?0:5)&&w.reserve>0;
 const message=p.knifeUntil>v.clock?'KNIFE':g.cycle?'VESPER '+secs(g.cycle):g.reload?'RELOADING  '+(Math.ceil(g.reload*10-.0001)/10).toFixed(1)+'s':refill?'AMMO IN '+(Math.max(1,Math.ceil((4.05-g.emptyDelay)*10-.0001))/10).toFixed(1)+'s':
   low?'EMPTY  ·  SWAP':reload?(phone?'TAP LOAD':'RELOAD  ·  '+(controller?glyph('Y'):keyLabel('replay'))):'';
 write(v.reload,message||' ');
 dress(v.reload,message?abs+'right:0;'+(mobile?'top:calc(100% + 7px);':'bottom:calc(100% + 5px);')+
  font(mobile?10:12,800,g.cycle?'#efafff':g.reload||refill?mint:low||reload?hot:cream,.07)+edge:off);
}
export function readings(v,q,p,w,phone,x,y,right,bottom,width,height,controller,nav,left,touch){
 if(s.outbreak===q&&!s.zGuide&&!s.hidden&&!s.loading&&!s.zChartLock&&!s.zMapTap&&!s.zChartHeld)
  matchRibbon(v,q,p,s.survivalReport);
 const mobile=phone||width<520,small=width<=760||height<=540;
 const pad=mobile?8:clamp(width*.036,18,96),base=bottom+clamp(height*.054,21,70);
 const top=y+(mobile?8:height*.046),start=x+pad,end=right+(mobile?8:pad);
 const pw=mobile?Math.min(148,Math.max(96,width*.48)):small?148:clamp(width*.156,172,255);
 const landscape=mobile&&width>=490;
 dress(v.left,mobile?abs+'top:'+top+'px;left:'+start+'px;'+stack+'gap:6px;align-items:flex-start;':abs+'inset:0;');
 stamp(v,q,p,nav,phone,x,y,width,height);
 const tw=art(v,q,left,phone,mobile,small,start,top,width,height);
 vitals(v,q,p,nav,mobile,start,base,pw,width,v.blocked);
 tools(v,q,p,nav,controller,phone,mobile,start,base,width,pw,touch);
 const radar=v.radar?radarSize(phone,width,height):0;
 const clearance=radar+(phone?7:17);
 const kitTop=mobile?'top:'+(top+(!landscape?clearance:0))+'px;':'bottom:'+base+'px;';
 loadout(v,q,p,w,phone,mobile,width,height,kitTop,end+(landscape?clearance:0),controller);
 const menuWidth=phone?54:controller?55:73;
 let mx=mobile?landscape?x+(width-menuWidth)*.5:x+width-radar-menuWidth-17:start+tw+12;
 if(mobile)mx=clamp(mx,start+pw+1,x+width-menuWidth-radar-13);
 const menuY=top+(mobile?0:(clamp(height*.08,48,84)-30)*.5);
 const safe=v.encounterCeiling||(v.encounterCeiling={});
 safe.edge=x+width;safe.left=mx+menuWidth+6;safe.right=safe.edge-radar-18;safe.foot=mobile?menuY+(phone?42:30)+5:top+clamp(height*.08,48,84)+5;
 // A centered boss alert on touch tablets can extend under the last
 // few rounds. Clear the magazine and its temporary reload caption.
 if(landscape&&width*.5+155>width-radar-160)
  safe.foot=top+(v.reload.text===' '?60:76);
 safe.kitFoot=mobile?top+(!landscape?clearance:0)+(v.reload.text===' '?60:72):0;
 dress(v.menu,'position:absolute;pointer-events:auto;cursor:pointer;'+flex+'justify-content:center;left:'+Math.round(mx)+'px;top:'+Math.round(menuY)+'px;width:'+menuWidth+'px;height:'+(phone?42:30)+'px;'+
  'background:linear-gradient(110deg,#09111994,#0b141f63);border:1px solid #f9e8cc59;border-radius:4px;'+font(10,700,cream,.052)+dark+'&:hover{background:#172026d6;border-color:#ffcb7b;}');
 write(v.menu,controller?glyph('Start'):phone?'MENU':'Esc  MENU');
 return {mobile,pw,pad,base,start,top};
}
