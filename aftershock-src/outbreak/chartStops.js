// Last Ride Out 2 directions/places: remember the case the player saw,
// including between a displayed frame and a moving player's keypress.
import {magPrice,supplyWait} from './supplies.js';
import {beatPrice,garagePrice} from './workshop.js';
import {garageAmmoPrice,garageAmmoStatus} from './garageAmmo.js';
import {badgeOffer,wearingRelay} from './wall.js';
import {lampSites,lampNear,lampIntact,lampTint} from './afterglow.js';
import {lampQuote} from './lampQuote.js';
import {galeOdds,keepFee,restockState,stats,upgradePrice,wallOffer} from './combat/arsenal.js';
import {commas} from '../games/rounds.js';
const squared=(p,a)=>(p.x-a.x)**2+(p.z-a.z)**2+(p.y-a.y)**2;
const distance=(p,a)=>Math.sqrt(squared(p,a));
const guns=['g0','g1','g2'],tiers=['t0','t1','t2'],reserves=['r0','r1','r2'];
const services=new Set(['gale','vesper','armor','ammo','power']);
const shellPrices=[1500,4000,8000];
// Published prices repeat across rows, pins and players. Bound the
// cache since the player's individual shortfall can be any amount.
const prices=new Map();
function money(n){
 if(n>=0&&n<1000)return String(n);
 let label=prices.get(n);
 if(label===undefined){
  label=commas(n);
  if(prices.size>=64)prices.clear();
  prices.set(n,label);
 }
 return label;
}
const labels=new WeakMap();
export function needsStock(p){
 const g=p.gear,j=g.slot,size=stats(g[guns[j]],g[tiers[j]])?.size;
 return !!size&&g[reserves[j]]<size*3;
}
// These displays change their offers in place. Snapshot only the
// chart fields so the previous frame's pin never writes into a fixture.
function offer(row,a){
 row.x=a.x;row.y=a.y;row.z=a.z;row.name=a.name;row.price=a.price;
 row.near=a.near;row.hint=a.hint;row.locked=a.locked;row.costInk=a.costInk;
 return row;
}
const noGates=[];
export function extraStops(v,s,q,p,nav,open,was){
 // guide.destinations keeps the live cost on the compass once the map
 // closes. Add that flag only to a local copy, never to a shared station.
 if(!open&&services.has(s.zPin)){
  for(let i=0;i<v.sites.length;i++){
   const a=v.sites[i];
   if(a.kind!==s.zPin)continue;
   if(v.compactStop?.kind!==a.kind||a.kind==='power'&&
      (v.compactSource!==a||v.compactStop.side!==a.side||v.compactStop.approach!==a.approach)){
    v.compactSource=a;v.compactStop={...a,compact:true};
   }
   const row=v.compactStop;
   row.x=a.x;row.y=a.y;row.z=a.z;v.sites[i]=row;
   break;
  }
 }
 const rain=nav?.solo&&nav.rainSite;
 if(rain&&Number.isFinite(rain.x+rain.y+rain.z)){
  const stop=offer(v.rainStop??={kind:'rain'},rain);
  stop.active=rain.active;
  // The blade itself is a collider. Follow the side the survivor
  // can approach, then return to the real hinge during a paid lap.
  if(!rain.active&&rain.price===400&&nav.rainCourse){
   const stations=nav.rainCourse.stations;
   for(let i=0;i<stations.length;i++){
    const a=stations[i];
    if(a.bit&&a.x===rain.x&&a.z===rain.z){stop.x+=p.x>rain.x?1.25:-1.25;break;}
   }
  }
  v.sites.push(stop);
 }
 // Append in badge order so moving one row also moves one place on
 // the D-pad, even when lamps, temporary tickets and cases coexist.
 fieldCase(v,s,q,p,nav,open,was);
 const letter=nav?.solo&&q.paperRoute?.objective;
 if(letter?.p&&!letter.blocked&&Number.isFinite(letter.p[0]+letter.y+letter.p[1])){
  const row=v.paperStop??={kind:'paper'};
  row.x=letter.p[0];row.y=letter.y;row.z=letter.p[1];row.costInk=letter.color;
  row.name=letter.name||'Paper Route';row.hint=letter.clue||'Walk up to the envelope';
  v.sites.push(row);
 }else if(q.paperRoute?.complete&&s.zPin==='paper')s.zPin=null;
 const call=nav?.callSite;
 if(call&&Number.isFinite(call.x+call.y+call.z))v.sites.push(offer(v.callStop??={kind:'call'},call));
 else if(q.lastCall?.stage==='done'&&s.zPin==='call')s.zPin=null;
 const verge=nav?.vergeSite;
 if(verge&&Number.isFinite(verge.x+verge.y+verge.z)){
  const row=offer(v.vergeStop??={kind:'verge'},verge);
  row.yaw=verge.yaw;v.sites.push(row);
 }
 const crate=nav?.garageAmmo;
 if(crate&&Number.isFinite(crate.x+crate.y+crate.z))v.sites.push(offer(v.crateStop??={kind:'garageAmmo'},crate));
 // directions/places: both physical gates retain separate identities,
 // even if a timed circuit is currently using exactly the same hinge.
 const gates=nav?.garden?.gardenGates||noGates;
 for(let i=0;i<gates.length;i++){
  const gate=gates[i];
  if(!gate.mounted||!Number.isFinite(gate.x+gate.y+gate.z))continue;
  const north=gate.bit===1,opened=!!(q.cuts&gate.bit),renew=opened&&p.vergeSlip===gate.i;
  const wait=renew&&Math.ceil((p.vergeTicks||0)/20);
  const side=p.x>gate.x?1:-1;
  const row=north?(v.northStop??={kind:'northCut'}):(v.southStop??={kind:'southCut'});
  row.x=gate.x+(opened?0:side*1.25);row.y=gate.y;row.z=gate.z;
  row.near=Math.abs(p.y-gate.y)<.58&&Math.abs(p.z-gate.z)<=gate.hinge&&squared(p,gate)<6.25;
  row.name=north?(renew?'North Cut · Verge':'North Cut'):(renew?'South Cut · Verge':'South Cut');
  row.locked=!!wait;row.costInk=renew?'#95f5a0':opened?'#8dddba':'#ffc550';
  row.price=renew?(wait?wait+'s':450):opened?'OPEN':400;
  row.hint=renew?'Renew here · 450 pts':opened?'Garden Loop · Open':'Garden Loop · Opens for everyone';
  v.sites.push(row);
 }
 const signal=q.phase!=='lost'&&nav?.lightGoal;
 if(signal?.p&&Number.isFinite(signal.p.x+signal.p.y+signal.p.z)){
  const place=signal.p,row=v.lightStop??={kind:'light'};
  row.x=place.x;row.y=place.y;row.z=place.z;
  row.name=nav.solo?'First Light':'Home Together';row.hint=signal.text;row.active=signal.firstLight;
  row.place=place.name||'';row.radius=place.radius||2.4;row.costInk=signal.color||'#ffd077';
  v.sites.push(row);
 }else if(s.zPin==='light')s.zPin=null;
 if(q.powerOn&&q.phase!=='lost'){
  const near=lampNear(q,p,nav),lamps=v.lampStops??=[];
  const fixtures=lampSites(nav);
  for(let i=0;i<fixtures.length;i++){
   const a=fixtures[i];
   if(!lampIntact(nav,q,a))continue;
   let cached=lamps[a.i];
   if(cached?.site!==a)cached=lamps[a.i]={site:a,row:{...a}};
   const row=cached.row,word=q.afterglow?.[a.i]||0;
   // Price and timer text depend on the lamp word and wave. Keep
   // physical support, proximity and visibility live on every scan.
   if(cached.word!==word||cached.wave!==q.wave){
    const terms=lampQuote(q,a.i),wait=terms.active||terms.cooldown;
    row.costInk=lampTint(terms);row.hint='Afterglow · '+terms.detail;
    row.price=wait?Math.ceil(wait)+'s':terms.price;row.locked=!!wait;
    cached.word=word;cached.wave=q.wave;
   }
   row.near=a===near;v.sites.push(row);
  }
 }
}
function fieldCase(v,s,q,p,nav,open,was){
 // retail/streetAmmo: a successful sale ends an errand. Do not
 // substitute another case if a blast tears this one off the deck.
 const stock=p.stockFrame||0;
 if(s.zPin==='streetAmmo'&&was&&stock>v.stock)s.zPin=null;
 v.stock=stock;
 const pin=s.zPin==='streetAmmo';
 if(!pin)v.casePin=null;
 if(!nav?.streetAmmo?.length||!open&&!pin)return;
 if(!needsStock(p)){if(pin)s.zPin=null;return;}
 const x=Math.floor(p.x/16)*16+8,z=Math.floor(p.z/16)*16+8;
 let near=null,best=Infinity;
 const cases=nav.streetAmmo;
 for(let i=0;i<cases.length;i++){
  const a=cases[i];
  if(!Number.isFinite(a.id)||!Number.isFinite(a.x+a.z+a.y))continue;
  if(pin&&v.casePin!=null){if(a.id===v.casePin){near=a;break;}continue;}
  if(Math.abs(a.x-x)>56||Math.abs(a.z-z)>56)continue;
  // Do not send a pool-deck player to a case in the casino directly
  // below their feet while there is a nearby usable one on this deck.
  const penalty=Math.abs(p.y-a.y)>2.4?64:0;
  if(penalty>=best)continue;
  const d2=squared(p,a);
  if(d2>=(best-penalty)**2)continue;
  const cost=Math.sqrt(d2)+penalty;
  if(cost<best){best=cost;near=a;}
 }
 if(near)v.sites.push(near);
}
export function quote(kind,p,q,a,nav){
 const g=p.gear,slot=g.slot,tier=g[tiers[slot]]||0;
 let name,price,amount,hint='',locked=false;
 if(kind==='lastStand'){
  name='Last Stand';price=a.name||'SOLO';
  hint='Join at '+(a.name||'the flag')+' · Hold the room';
 }else if(kind==='northCut'||kind==='southCut'){
  name=a.name;hint=a.hint;price=String(a.price);amount=typeof a.price==='number'?a.price:null;locked=a.locked;
 }else if(kind==='glowN'||kind==='glowS'||kind==='glowE'){
  name=a.name;hint=a.hint;locked=a.locked;amount=locked?null:a.price;
  price=locked?a.price:amount?money(amount):'FREE';
 }else if(kind==='light'){
  name=a.name;hint=a.hint;price=a.active?a.place:'';
 }else if(kind==='paper'){
  name=a.name;price='';hint=a.hint;
 }else if(kind==='garageAmmo'){
  const state=garageAmmoStatus(q,p);
  name='Garage ammo';amount=garageAmmoPrice;locked=state!=='BUY';
  price=locked?state:money(amount);
  hint=state==='LOCKED'?'Open the garage first':state==='CHARGING'?'Vesper charging':
   state==='FULL'?'Both reserves full':'Refill both guns · No rockets';
 }else if(kind==='call'||kind==='verge'){
  name=a.name||(kind==='call'?'Line 4':'Velvet Verge');
  amount=typeof a.price==='number'?a.price:a.price==null?(kind==='call'?0:450):null;
  locked=!!a.locked;price=amount==null?String(a.price):amount?money(amount):'FREE';
  hint=a.hint||(kind==='call'?'Answer the call':'Velvet Verge');
  if(kind==='verge'&&(g.charge||g.cycle))locked=true;
 }else if(kind==='rain'){
  name=a.name||'Rain Check';price=typeof a.price==='number'?money(a.price):a.price||'';
  amount=typeof a.price==='number'?a.price:String(a.price).toUpperCase()==='FREE'?0:null;
  hint=a.hint||'';locked=!!a.locked||a.price==='Full';
 }else if(kind==='power'){
  name='Power';price=q.powerOn?'ON':'FREE';amount=q.powerOn?null:0;
  locked=!q.powerOn&&!!(g.cycle||p.flightOwner||p.bloomTicks||nav?.awaitingStart);
  hint=q.powerOn?'Power on · Find the Amber Coil':g.cycle?'Vesper charging':
   'Free switch · Amber Coil '+money(garagePrice);
 }else if(kind==='garage'){
  name=a.name||'Amber Coil';
  amount=!q.powerOn||p.coilClaimed?null:q.garageOpen?0:garagePrice;
  price=!q.powerOn?'POWER':p.coilClaimed?'TAKEN':amount?money(amount):'FREE';
  locked=price==='POWER'||price==='TAKEN'||!!g.cycle||price==='FREE'&&tier>=5;
  hint=price==='POWER'?'Restore power first · Amber Coil':price==='TAKEN'?'Amber Coil taken':price==='FREE'?'Amber Coil · One per survivor':'Unlock the Amber Coil for your crew';
 }else if(kind==='streetAmmo'){
  const wait=supplyWait(q,p);
  name='Street ammo';amount=magPrice;price=wait>0?wait+'s':money(amount);
  locked=wait>0||!!g.reload||!!g.cycle;
  hint=g.cycle?'Vesper charging':g.reload?'Finish reloading':wait?'Restock in '+wait+'s · '+magPrice+' pts':'One magazine · 18s cooldown';
 }else if(kind==='gale'){
  name='Gale Post';
  if(g.post===2){
   // Do not look up the prize until the reel has actually opened.
   const gun=stats(g.prize);
   price=g.postTime>0?'TAKE '+Math.ceil(g.postTime)+'s':'TAKE';
   hint=(gun?.name||'Take now')+(tier?(q.powerOn?' · Keep T'+tier+' '+money(keepFee(tier)):' · Take resets tier'):' · Free swap');
  }else if(g.post){
   price=g.post===1?'DRAWING':'CLOSING';locked=true;
   hint=g.post===1?(g.postTime>0?'Drawing · '+Math.ceil(g.postTime)+'s':'Drawing'):'Wait for the lid to close';
  }else{
   amount=p.treat===2&&p.treatTicks>0?0:500;price=amount?'500':'FREE';
   hint=!amount?'Free draw · '+Math.ceil(p.treatTicks/20)+'s left':p.points<amount?
    'Need '+money(amount-p.points)+' more · Mystery draw':galeOdds(g)===100?'Rare guaranteed · Take in 10s':'Mystery draw · Take in 10s';
  }
  if(slot===2){locked=true;hint='Switch off rockets to use Gale Post';}
  if(g.cycle){locked=true;hint='Vesper charging';}
 }else if(kind==='vesper'){
  name='Vesper';amount=upgradePrice(g);locked=!amount||!!g.cycle;
  price=g.cycle?'CHARGING':!amount?'MAX':money(amount);
  const next=stats(g[guns[slot]],tier+1);
  hint=g.cycle?'Tier '+(tier+1)+' ready in '+Math.ceil(g.cycle)+'s':!amount?'Max tier · Switch weapons':
   'Tier '+(tier+1)+' · '+(p.points<amount?'Need '+money(amount-p.points)+' more':next?next.damage+' damage':'Upgrade weapon');
 }else if(kind==='armor'){
  const heal=q.phase==='break'&&p.hp<p.maxHp;
  const badge=g.armor&&(nav?.map===2||nav?.map===101)&&(!q.powerOn||wearingRelay(p));
  if(badge&&heal){
   name='Health';amount=150;price='150';locked=!!g.cycle;
   hint=locked?'Vesper charging':'Restore full health';
  }else if(badge){
   const offer=badgeOffer(q,p,'shell');
   name=offer.swap?'Swap Shell':'Shell';amount=offer.price;locked=!offer.enable;
   price=!q.powerOn?'POWER':amount?money(amount):'MAX';hint=offer.note;
  }else{
   const beat=g.armor&&g.shell===3&&beatPrice(q,p,nav);
   name=beat?'Backbeat':g.armor?'Shell':'Armor';
   amount=beat||(g.armor?shellPrices[g.shell||0]:1750);locked=!amount||!!beat&&!!g.cycle;
   price=amount?money(amount):'MAX';
   hint=heal?'Full health · 150 pts':beat?'Block then jump near 2 to freeze + heal':g.armor?'Shell blocks a hit':'Armor · 30% less damage';
  }
 }else if(kind==='ammo'){
  // Outbreak's supply row follows the available purchase. Here HP
  // lives at Armor and the second button buys gum even during a wave.
  const stock=q.phase==='break'?restockState(g):'break',gum=!(p.treatTicks>0);
  name='Supplies';
  if(stock==='open'){
   amount=100;price='Ammo 100';
   hint=p.points<amount?'Need '+(amount-p.points)+' more for ammo':'Refill reserves'+(gum?' · Gum 300':' · Gum active');
  }else{
   amount=gum?300:null;locked=!gum;
   price=gum?'Gum 300':stock==='full'?'FULL':stock==='wait'?'RELOAD':'BREAK';
   hint=(stock==='full'?'Ammo full':stock==='wait'?'Reloading':'Ammo 100 on break')+(gum?' · Gum 300':' · Gum active');
  }
 }else{
  const v=wallOffer(g,kind);
  if(!v)return {name:a?.name||'Stop',price:'',hint:a?.hint||'',affordable:false,muted:false};
  name=v.name+(v.refill?' ammo':'');locked=!!v.blocked;amount=v.price;
  price=v.full?'FULL':v.owned&&!v.refill?'OWNED':money(amount);hint=v.blocked||(v.refill?'Refill reserves':'Wall weapon');
  if(kind==='rivet'&&nav?.rivetLocked){price='LOCKED';locked=true;hint='Open the garage first';}
 }
 if(a?.compact&&price)name+=' · '+price;
 const affordable=!locked&&amount!=null&&p.points>=amount,muted=locked||amount>p.points;
 // Compute terms live, reusing only the finished text and flags. The
 // small chart can abbreviate a label, so compare its actual contents.
 const old=labels.get(a);
 if(old&&old.name===name&&old.price===price&&old.hint===hint&&old.affordable===affordable&&old.muted===muted)return old;
 const row={name,price,hint,affordable,muted};
 if(a)labels.set(a,row);
 return row;
}
// curtain.js and instruments.pinRetry. A replay belongs to the new
// solo run. Never displace an explicit selection or a late-joining crew.
export function retryPin(v,s,q,p,nav,request){
 const note=s.zRetry;
 if(!nav?.solo||request||note&&note.map!==s.game){
  if(note)s.zRetry=null;
  v.retry=null;return;
 }
 if(note&&q.seed!==note.seed){
  if(!s.zPin)v.retry={action:note.action,seed:q.seed};
  s.zRetry=null;
 }
 if(!v.retry||v.retry.seed!==q.seed){v.retry=null;return;}
 const paper=v.retry.action==='retryPaper';
 const key=paper?'paper':!q.powerOn?'power':p.treat===2&&p.treatTicks>0?'gale':'rain';
 if(!v.sites.some(a=>a.kind===key)){
  if(q.time>6&&(paper||!q.powerOn||!nav.rainSite))v.retry=null;
  return;
 }
 v.signal=v.followUntil=v.suggestUntil=0;s.zPin=key;
 if(key==='paper'||key==='gale')v.retry=null;
}
// directions/guide.lapTurn: look as far along the current leg as the
// survivor can see, retaining an already-clear turn past a car or a gate.
// No foreign pathfinding state is written to the replicated lap clock.
export function lapRoute(v,p,q,site,nav){
 const r=q.rain,c=nav?.rainCourse;
 if(site.kind!=='rain'||!r?.left||!c?.legs)return null;
 const south=r.direction?r.direction<0:squared(site,c.stations[3])<squared(site,c.stations[1]);
 const path=c.legs[south?3-r.leg:r.leg];
 if(!path?.length)return null;
 const last=v.turn;
 if(last?.route&&last.path===path&&last.south===south){
  const step=path[last.index],left=distance(p,step);
  if(left>.92&&left+distance(p,last.from)<last.length+1.15&&nav.clear(p,step)){
   last.route.length=left+last.tail;
   return last.route;
  }
 }
 let index=-1;
 for(let i=0;i<path.length-1;i++){
  const k=south?i:path.length-1-i,point=path[k];
  if((!i||squared(p,point)>.92**2)&&nav.clear(p,point)){index=k;break;}
 }
 if(index<0){v.turn=null;return null;}
 const turn=v.turn=v.lapTurn??={from:{},route:{line:[],at:0}};
 turn.index=index;turn.path=path;turn.south=south;
 turn.from.x=p.x;turn.from.y=p.y;turn.from.z=p.z;
 turn.length=distance(p,path[index]);turn.tail=0;
 const line=turn.route.line,n=south?index+1:path.length-index;
 for(let i=0;i<n;i++){
  line[i]=path[south?index-i:index+i];
  if(i)turn.tail+=distance(line[i-1],line[i]);
 }
 line.length=n;turn.route.length=turn.length+turn.tail;
 return turn.route;
}

// The ship's long pool can hide a perfectly good stop on the opposite
// walk. Use the same dry crossing and surviving corners as the pursuit
// field. poolTurn samples support without modifying the shared pursuit.
export function poolRoute(p,site,nav,v){
 if(nav?.map!==5||!nav.poolTurn)return null;
 const from=nav.poolTurn(site,p);
 if(!from)return null;
 const to=nav.poolTurn(site,from);
 // Both dry corners are fixed survey points. Sample support above on
 // every update, but only measure the far leg when a corner changes.
 const cache=v?(v.poolRoute??={route:{line:[],at:0}}):{route:{line:[],at:0}};
 const route=cache.route,line=route.line;
 if(from!==line[0]||to!==cache.to||site.x!==cache.x||site.y!==cache.y||site.z!==cache.z){
  cache.to=to;cache.x=site.x;cache.y=site.y;cache.z=site.z;
  line[0]=from;
  if(to&&to!==from){
   line[1]=to;cache.tail=distance(from,to)+distance(to,site);
  }else{
   if(line.length>2)line.length=2;
   cache.tail=distance(from,site);
  }
 }
 line[to&&to!==from?2:1]=site;
 route.length=distance(p,from)+cache.tail;
 return route;
}
