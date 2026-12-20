import {rushWords,saveRush,loadRush} from './bruteSave.js';
import {saveParade,loadParade} from './paradeSave.js';
import {saveBoards,loadBoards} from './boardSave.js';
import {packLastCall,unpackLastCall} from './callSave.js';
import {saveRain,loadRain} from './rainSave.js';
import {packChain,unpackChain} from './roundChain.js';
import {saveLight,loadLight} from './lightSave.js';
import {saveTeam,loadTeam} from './teamLight.js';
import {packCourse,unpackCourse} from './course.js';
import {createGear} from './combat/index.js';
import {stepSeconds} from './survival.js';
// Stable slots keep ordinary movement from dirtying equipment and the
// event ring. A receiver can ignore a partially delivered checkpoint.
const fields=s=>s.split(' ');
const survivor=fields('id x y z hp maxHp points kills guardUntil hitAt hurtAt killAt nextHeal downUntil revive attacker away seat edges respawn rescueAt assists oceanAt oceanKills mark');
const actorSpan=23,effectSpan=10;
const drop=fields('id x y z kind until'),site=fields('x y z');
const splash=fields('id x y z at kind yaw');
const kinds=['gale','vesper','armor','ammo'],phases=['playing','break','lost'];
const integers=new Set(fields('id owner seed seat edges target lastOwner frame serial seq event roll carrier mask seal mask2 seal2 mask3 seal3'));
// A second election can happen before a checked blast reaches its
// contact frame. Store only those rare receipts in unoccupied rows of
// the original digest. Readers without this extension see retired slots.
const receipt=fields('owner carrier seed frame code mask seal mask2 seal2 mask3 seal3 x y z startX startY startZ dx dy dz age distance');
const ignition=fields('owner tier x y z mat at');
// The order through emptyDelay is the original 110-word inventory.
// New effects must not move a flight, its ignition or the following seat.
const gear=Object.keys(createGear(1)).slice(0,110);
const playerSpan=136,enemyBase=32+playerSpan*10,pickupBase=enemyBase+24*actorSpan;
const stationBase=pickupBase+8*drop.length,eventBase=stationBase+4*4;
const splashBase=eventBase+32*effectSpan;
// Keep the original 2560-word channel, including both kinds of repair.
// A marked bank uses 22 spare words for the squad and two per survivor
// for a live grenade landing. The four repair lanes still fit exactly.
// A plain bank is byte-for-byte the old format, with its original checksum.
// Old readers reject the marked station count instead of mistaking packed
// gear for weapons or a charging enemy for a different target.
const legacy=splashBase+24*splash.length,extended=0x80000000,withGifts=0x40000000;
// These optional flags sit above the original station and rule fields.
// Older readers reject a marked bank instead of dropping its objectives.
const withSplit=0x10000,withBoards=0x20000;
const withGlow=0x40000,withSkip=0x80000,withParade=0x100000;
const squad=fields('guardCode guardUntil guardMark guardMatch guardNext guardPrize readyVotes readySince');
const gifts=fields('fare thorn snap supper surf radio next need bag last count x y z');
integers.add('readySince');integers.add('count');
const exact=new Set([...integers,'kind','g0','t0','g1','t2']);
const fieldBase=legacy+squad.length+gifts.length;
export const capacity=fieldBase+2*10;
const sizeOf=data=>data[20]&extended?capacity:legacy;
// A course shares existing space with the perk-bag integers. The three
// world positions, item count, Guard and Ready deadlines stay exact.
// Older readers reject this format via the station-count marker.
const withCourse=0x20000000;
const giftTail=fields('count x y z');
const noGifts={};
function storeCourse(w,data){
 const g=w.gifts||noGifts;
 data[20]|=withCourse;
 data[legacy+2]=w.guardMark|(w.readyVotes<<10);
 data[legacy+6]=g.fare|(g.thorn<<10)|(g.snap<<20);
 data[legacy+8]=g.supper|(g.surf<<10)|(g.radio<<20);
 data[legacy+9]=g.next|(g.need<<10)|(g.bag<<14)|(g.last<<20);
 return packCourse(w,data,legacy+10)!==false;
}
function loadCourse(w,data){
 const pair=data[legacy+2],a=data[legacy+6],b=data[legacy+8],c=data[legacy+9];
 if(pair>>>20||a>>>30||b>>>30||c>>>23)return false;
 w.guardMark=pair&1023;w.readyVotes=pair>>>10;
 if(w.gifts)Object.assign(w.gifts,{fare:a&1023,thorn:a>>>10&1023,snap:a>>>20,
  supper:b&1023,surf:b>>>10&1023,radio:b>>>20,next:c&1023,need:c>>>10&15,bag:c>>>14&63,last:c>>>20});
 return unpackCourse(w,data,legacy+10);
}
// A power switch and garage key belong to the run. Bits 4–13 select
// only survivors with a street case, Backbeat, Amber Coil or Dead Line.
// A room with none of these keeps the previous exact format and digest.
const withRules=0x10000000,powered=0x4000,garage=0x8000,rowBits=0x3ff0;
const compactKeys=new Set([...exact,'slot','post','prize','declined','flights']);
// Compile word types once. These layouts describe the same fields in all
// versions, including the packed words that must bypass float conversion.
function layout(keys,types=integers){
 return {keys,integerWords:keys.map(key=>types.has(key))};
}
const survivorLayout=layout(survivor);
const dropLayout=layout(drop),siteLayout=layout(site),splashLayout=layout(splash);
const receiptLayout=layout(receipt),ignitionLayout=layout(ignition),gearLayout=layout(gear);
const squadLayout=layout(squad),giftsLayout=layout(gifts),giftTailLayout=layout(giftTail);
const packedGearLayout=layout(gear,exact),ruleGearLayout=layout(gear,compactKeys);
const selected=gear.indexOf('slot'),draw=gear.indexOf('post'),offer=gear.indexOf('prize'),
 declined=gear.indexOf('declined'),shield=gear.indexOf('armor'),airborne=gear.indexOf('flights');
const markIndex=survivor.indexOf('mark'),dryIndex=gear.indexOf('dry');
const ledgerLayout=layout(gear,new Set([...compactKeys,'a2','r2','combo','locked','shell']));
const ammo=gear.indexOf('a2'),reserve=gear.indexOf('r2'),combo=gear.indexOf('combo'),lock=gear.indexOf('locked'),shell=gear.indexOf('shell');
// A second Tideglass tap can wait behind a recovering swing. The spare
// offer bit is separate from the held-heavy lock and the rescue counter.
const withLedger=0x40000000,queuedCut=0x80000000;
const hasLedger=p=>p.roundChain||p.earned!=null||p.teamPoints!=null||p.rescueHelp||p.awardKind||p.awardAmount||p.awardSerial;
const hasRule=(p,frame)=>p.vergeTicks||hasLedger(p)||p.line||p.stockFrame>frame||p.coilClaimed||p.beatThrough||p.beatTicks||p.beatUp;
const unsigned=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
// Pack the six small gear selectors together, freeing five full words.
// Inventory offsets, sword masks and every live projectile stay fixed.
// Use a full unsigned word for the runner, even in a ten-seat session.
function packRule(p,w,at,data,f){
 const frame=w.frame,verge=p.vergeTicks??0;
 if(!unsigned(verge,933))return false;
 const g=p.gear,l=p.line;
 const left=p.stockFrame>frame?p.stockFrame-frame:0;
 const beat=p.beatThrough||0,ticks=p.beatTicks||0;
 if(!unsigned(left,360)||frame+left>0xffffffff||!unsigned(beat,16383)||!unsigned(ticks,32)||
    !unsigned(p.mark||0,1023)||!unsigned(g.slot,2)||!unsigned(g.flights,255)||
    !unsigned(g.post,3)||!unsigned(g.prize,31)||!unsigned(g.declined,31)||!unsigned(g.armor,1))return false;
 f[at-survivor.length+markIndex]=(p.mark||0)|(beat<<10);
 data[at+selected]=g.slot|(g.flights<<2)|(g.post<<10)|(g.prize<<12)|(g.declined<<17)|(g.armor<<22)|(!!p.beatUp<<23)|(verge<<24);
 data[at+airborne]=(left<<16)|(!!p.coilClaimed<<25)|(ticks<<26);
 data[at+draw]=data[at+declined]=data[at+shield]=0;
 data[at+offer]=(verge>>>8)<<28;
 // The launcher never occupies a blade slot. Keep all four integers
 // exact without moving any magazine, blade hit mask or live round.
 if(hasLedger(p)){
  const chain=packChain(w,p),gross=p.earned??0,team=p.teamPoints??0,help=p.rescueHelp??0;
  const kind=p.awardKind??0,amount=p.awardAmount??0,serial=p.awardSerial??0;
  if(!unsigned(chain,0xffffffff)||!unsigned(gross,0xffffffff)||!unsigned(team,0xffffffff)||!unsigned(help,140)||
     !unsigned(kind,7)||!unsigned(amount,560)||!unsigned(serial,15)||
     !unsigned(g.a2,65535)||!unsigned(g.r2,65535)||!unsigned(g.combo,3)||!unsigned(g.locked,2)||!unsigned(g.shell,3))return false;
  data[at+offer]|=withLedger|(g.locked===2?queuedCut:0);
  data[at+ammo]=g.a2|(g.r2<<16);
  data[at+reserve]=chain;
  data[at+combo]=g.combo|((g.locked&1)<<2)|(help<<3)|((p.earned!=null)<<11)|(kind<<12)|(amount<<15)|
                 (serial<<25)|(g.shell<<29)|((p.teamPoints!=null)<<31);
  data[at+lock]=gross;data[at+shell]=team;
 }
 if(!l)return true;
 // Signed centimetres at +/-655 m in X/Z and +/-163 m in Y cover both
 // maps. The originating player quantizes once before starting the line.
 const x=Math.round(l.x*100),y=Math.round(l.y*100),z=Math.round(l.z*100);
 const runner=l.runner||0,caught=l.caught||0,miss=l.miss||0;
 if(!unsigned(x+65536,131071)||!unsigned(z+65536,131071)||!unsigned(y+16384,32767)||
    !unsigned(l.mode-1,5)||!unsigned(l.dir,255)||!unsigned(caught,255)||!unsigned(miss,255)||
    !unsigned(runner,0xffffffff)||!(l.until>=0)||!Number.isFinite(Math.fround(l.until)))return false;
 data[at+draw]=(x&131071)|(y<<17);
 data[at+offer]|=(z&131071)|(l.dir<<17)|(l.mode<<25);
 data[at+declined]=runner;
 f[at+shield]=l.until;
 data[at+airborne]|=caught|(miss<<8);
 return true;
}
function unpackRule(p,w){
 const frame=w.frame;
 const g=p.gear,a=g.slot,b=g.post,c=g.prize,d=g.flights;
 const mode=c>>>25&7,left=d>>>16&511,ticks=d>>>26;
 const verge=(a>>>24)|((c>>>28&3)<<8);
 if(verge>933||(c&queuedCut)&&!(c&withLedger)||mode>6||left>360||frame+left>0xffffffff||
    ticks>32||!unsigned(p.mark,0xffffff)||g.armor<0)return false;
 if(verge)p.vergeTicks=verge;
 if(c&withLedger){
  const bits=g.combo,help=bits>>>3&255,amount=bits>>>15&1023;
  if((c&queuedCut)&&(bits&4))return false;
  if(help>140||amount>560||!(bits&2048)&&g.locked||!(bits>>>31)&&g.shell||!unpackChain(w,p,g.r2))return false;
  if(bits&2048)p.earned=g.locked;
  if(bits>>>31)p.teamPoints=g.shell;
  g.shell=bits>>>29&3;
  p.rescueHelp=help;p.awardKind=bits>>>12&7;p.awardAmount=amount;p.awardSerial=bits>>>25&15;
  g.r2=g.a2>>>16;g.a2&=65535;g.combo=bits&3;g.locked=c&queuedCut?2:bits>>>2&1;
 }
 p.beatThrough=p.mark>>>10;p.mark&=1023;
 p.beatTicks=ticks;p.beatUp=a>>>23&1;
 p.stockFrame=left?frame+left:0;p.coilClaimed=d>>>25&1;
 if(mode){
  p.line={x:(b<<15>>15)/100,y:(b>>17)/100,z:(c<<15>>15)/100,dir:c>>>17&255,mode,
   runner:g.declined,until:g.armor,caught:d&255,miss:d>>>8&255};
 }else if(b||(c&0x0fffffff)||g.declined||g.armor||(d&65535))return false;
 g.slot=a&3;g.flights=a>>>2&255;g.post=a>>>10&3;g.prize=a>>>12&31;g.declined=a>>>17&31;g.armor=a>>>22&1;
 return g.slot<=2;
}
function hasExtras(w){
 if(w.powerOn||w.garageOpen||w.pinwheel||w.gifts||w.guardCode||w.guardUntil||w.guardMark||w.guardMatch||w.guardNext||w.guardPrize||w.readyVotes||w.readySince)return true;
 for(const p of w.players)if(hasRule(p,w.frame)||p.rescuer||p.helpTicks||p.treat||p.treatTicks||p.bloomTicks||p.bloomSpent||p.movedUntil||p.knifeCount||p.knifeUntil||p.fields||p.fieldXZ||p.fieldY||
    p.gear.g0>12||p.gear.g1>12||p.gear.g2>12||p.gear.edgeMask||p.gear.edgeMaskHi)return true;
 for(const e of w.enemies)if(e.action||e.actionAt||e.actionArg||e.iceTicks||e.crawl||e.kind>2||e.meleeClock||e.meleeRange||e.stasisMark||e.stasisTicks)return true;
 return false;
}
// Six small integers (weapon ids and tiers) need 24 bits in total.
// Keep slot, ammo, flight and edge-counter words exactly where they were.
// Timers remain full-precision floats and peer ids never pass through f32.
function packPlayer(p,at,out,f){
 const g=p.gear;
 out[at]=g.g0|(g.g1<<5)|(g.g2<<10)|(g.t0<<15)|(g.t1<<18)|(g.t2<<21)|(p.knifeCount<<24);
 out[at+1]=p.rescuer||0;
 out[at+4]=p.treat|(p.treatTicks<<3)|(p.helpTicks<<14)|(p.bloomSpent<<22)|(p.bloomTicks<<23);
 f[at+5]=p.movedUntil||0;
 f[at+8]=p.knifeUntil||0;
 out[at+9]=p.fields||0;
 // A blade has no ammunition. While a sweep is in flight, remember its
 // two hit masks here so transferring authority cannot cut anyone twice.
 // Never reinterpret the other weapon's ammo or any visible live round.
 if((g.edgeMask||g.edgeMaskHi)&&g['g'+g.slot]===12){
  const i=g.slot,a=g.edgeMask||0,b=g.edgeMaskHi||0;
  if((i!==0&&i!==1)||g['a'+i]||g['r'+i]||
     !Number.isInteger(a)||!Number.isInteger(b)||a<0||a>0xffffff||b<0||b>0xffffff)return false;
  out[at+4]|=0x80000000;
  f[at+4*i+2]=a;f[at+4*i+3]=b;
 }
 return true;
}
function unpackPlayer(p){
 const g=p.gear,a=g.g0,b=g.g1;
 p.knifeCount=a>>>24;p.rescuer=g.t0;
 p.treat=b&7;p.treatTicks=b>>>3&2047;p.helpTicks=b>>>14&255;
 p.bloomSpent=b>>>22&1;p.bloomTicks=b>>>23&255;
 p.movedUntil=g.t1;p.knifeUntil=g.g2;p.fields=g.t2;
 g.g0=a&31;g.g1=a>>>5&31;g.g2=a>>>10&31;
 g.t0=a>>>15&7;g.t1=a>>>18&7;g.t2=a>>>21&7;
 if(b>>>31){
  const i=g.slot;
  if((i!==0&&i!==1)||g['g'+i]!==12)return false;
  const lo=g['a'+i],hi=g['r'+i];
  if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<0||hi<0||lo>0xffffff||hi>0xffffff)return false;
  g.edgeMask=lo;g.edgeMaskHi=hi;g['a'+i]=g['r'+i]=0;
 }
 return g.t0<=5&&g.t1<=5&&g.t2<=5;
}
// Contact enemies have no posted lunge. Save the unspent enemy time
// in that same word, disjoint from an old writer's positive windup.
// Keep attackAt stable for animation, sound and guest interpolation.
const windIndex=12;
const contactActor=e=>!e.crawl&&(e.kind===2||e.kind===3||e.kind===5||e.kind===6);
// No crowd-size change. Combine three small fields in the kind word,
// leaving their old positions available for action start and duration.
const creditIndex=9,kindIndex=6,fallIndex=20,helpIndex=22;
// These two dense rows dominate a moving checkpoint. Named reads keep
// the f32 fields unboxed and avoid looking up a key and type per word.
// Keep the original zero normalization and unsigned identity fields.
function packActor(e,at,out,f,extra){
 // Keep the previous sealed bank if a bad transform would otherwise
 // be encoded as a one-tick teleport to the origin.
 if(!Number.isFinite(e.x)||!Number.isFinite(e.y)||!Number.isFinite(e.z)||!Number.isFinite(e.yaw))return false;
 out[at]=e.id||0;
 f[at+1]=e.x||0;f[at+2]=e.y||0;f[at+3]=e.z||0;
 f[at+4]=e.hp||0;f[at+5]=e.maxHp||0;
 f[at+7]=e.speed||0;f[at+8]=e.yaw||0;f[at+creditIndex]=e.credit||0;
 f[at+10]=e.hitAt||0;f[at+11]=e.attackAt||0;f[at+windIndex]=e.windup||0;
 out[at+13]=e.target||0;f[at+14]=e.best||0;f[at+15]=e.progress||0;f[at+16]=e.stuck||0;
 f[at+17]=e.vx||0;f[at+18]=e.vy||0;f[at+19]=e.vz||0;
 out[at+21]=e.lastOwner||0;
 if(!extra){
  f[at+kindIndex]=e.kind||0;f[at+fallIndex]=e.falling||0;f[at+helpIndex]=e.helpers||0;
  return true;
 }
 // A live credit is non-negative. This negative integer fits exactly
 // in the float word, even for the tenth survivor and the full timer.
 if(e.stasisMark||e.stasisTicks){
  const mark=e.stasisMark??0,ticks=e.stasisTicks??0,credit=e.credit??0;
  if(!unsigned(mark-1,1022)||!unsigned(ticks-1,49)||!unsigned(credit,90)||credit%10)return false;
  f[at+creditIndex]=-(credit|(ticks<<8)|(mark<<14));
 }
 out[at+kindIndex]=e.kind|(e.action<<3)|(((e.crawl||0)+1)<<7)|(e.iceTicks<<9)|(e.helpers<<17)|(e.falling<<27)|(!!e.stasisMark<<29);
 // Only idle upright walkers and sprinters have an unused action start.
 // Live actions, posture changes, special enemies and negative exit routes
 // keep their original words. Never touch the runtime actor or record size.
 if(e.meleeClock>0&&!e.windup&&contactActor(e)){
  if(Math.fround(e.meleeClock)>Math.fround(1.30))return false;
  f[at+windIndex]=-e.meleeClock;
 }
 if(e.kind<=1&&!e.crawl&&!e.action&&!e.actionAt&&!(e.actionArg>0)&&(e.meleeClock||!e.actionArg&&e.meleeRange)){
  f[at+fallIndex]=-(e.meleeClock||2);
  f[at+helpIndex]=e.actionArg||e.meleeRange||0;
 }else{
  f[at+fallIndex]=e.actionAt||0;
  f[at+helpIndex]=e.actionArg||0;
 }
 return true;
}
function readActor(data,f,j,extra){
 const e={id:data[j],x:f[j+1],y:f[j+2],z:f[j+3],hp:f[j+4],maxHp:f[j+5],
  kind:extra?data[j+kindIndex]:f[j+kindIndex],speed:f[j+7],yaw:f[j+8],credit:f[j+creditIndex],
  hitAt:f[j+10],attackAt:f[j+11],windup:f[j+windIndex],target:data[j+13],
  best:f[j+14],progress:f[j+15],stuck:f[j+16],vx:f[j+17],vy:f[j+18],vz:f[j+19],
  falling:f[j+fallIndex],lastOwner:data[j+21],helpers:f[j+helpIndex]};
 // A whole row of finite float32s cannot overflow a JS number. Check
 // before unpacking action flags, which could otherwise hide a NaN.
 if(!Number.isFinite(e.x+e.y+e.z+e.hp+e.maxHp+e.kind+e.speed+e.yaw+e.credit+e.hitAt+
    e.attackAt+e.windup+e.best+e.progress+e.stuck+e.vx+e.vy+e.vz+e.falling+e.helpers))return null;
 return !extra||unpackActor(e)?e:null;
}
function packEffect(e,j,out,f){
 f[j]=e.kind||0;out[j+1]=e.owner||0;f[j+2]=e.weapon||0;f[j+3]=e.tier||0;
 f[j+4]=e.x||0;f[j+5]=e.y||0;f[j+6]=e.z||0;f[j+7]=e.mat||0;
 out[j+8]=e.seq||0;f[j+9]=e.at||0;
}
function readEffect(data,f,j){
 const e={kind:f[j],owner:data[j+1],weapon:f[j+2],tier:f[j+3],x:f[j+4],y:f[j+5],
  z:f[j+6],mat:f[j+7],seq:data[j+8],at:f[j+9]};
 return Number.isFinite(e.kind+e.weapon+e.tier+e.x+e.y+e.z+e.mat+e.at)?e:null;
}
function unpackActor(e){
 if(e.kind&0x20000000){
  const n=-e.credit;
  if(!unsigned(n,0xffffff)||!(n>>>14)||!unsigned((n>>>8&63)-1,49)||(n&255)>90||(n&255)%10)return false;
  e.credit=n&255;e.stasisTicks=n>>>8&63;e.stasisMark=n>>>14;
 }else if(e.credit<0)return false;
 const bits=e.kind;
 e.actionArg=e.helpers;e.actionAt=e.falling;
 e.kind=bits&7;e.action=bits>>>3&15;e.crawl=(bits>>>7&3)-1;
 e.iceTicks=bits>>>9&255;e.helpers=bits>>>17&1023;e.falling=bits>>>27&3;
 if(e.windup<0&&contactActor(e)){
  if(e.windup<-Math.fround(1.30))return false;
  e.meleeClock=-e.windup;e.windup=0;
 }
 // A normal idle action never starts before time zero. The source attack
 // counts down from 1.51, so -2 identifies a sampled range without a swing.
 if(e.kind<=1&&!e.crawl&&!e.action&&e.actionAt<0&&(e.actionAt>=-Math.fround(1.51)||e.actionAt===-2)){
  e.meleeClock=e.actionAt===-2?0:-e.actionAt;e.actionAt=0;
  if(e.actionArg>=0){e.meleeRange=e.actionArg;e.actionArg=0;}
 }
 return !(bits>>>30)&&e.crawl<=1;
}
// Only offsets live here. Every pass returns its own used length, so
// an invalid or shorter bank cannot inherit a previous receipt.
const slots=new Uint16Array(Math.floor(legacy/receipt.length)),spare=new Uint16Array(10*8);
function receiptTail(used,count,at,end){
 for(;used<count&&at+receipt.length<=end;at+=receipt.length)slots[used++]=at;
 return used;
}
function receiptSlots(data,count,write,reserve=0){
 let used=receiptTail(0,count,32+playerSpan*data[17],enemyBase);
 used=receiptTail(used,count,enemyBase+actorSpan*data[18],pickupBase);
 used=receiptTail(used,count,splashBase+splash.length*data[22],legacy);
 used=receiptTail(used,count,pickupBase+drop.length*data[19],stationBase);
 // Ten simultaneous blasts can fill every spare actor and splash
 // row. Reuse the oldest end of the cue ring, usually empty after a
 // lease expires. Keep the newest contiguous cues and never touch
 // the inventory, live effects, pickups or any surviving flight.
 if(used<count){
  const start=eventBase+((data[9]+1)%32)*effectSpan;
  const limit=start+(32-reserve)*effectSpan;
  used=receiptTail(used,count,start,Math.min(splashBase,limit));
  used=receiptTail(used,count,eventBase,limit-32*effectSpan);
  const last=slots[used-1];
  const end=last+receipt.length+(last<start?splashBase-eventBase:0);
  const keep=32-Math.ceil((end-start)/effectSpan);
  if(write)data[21]=Math.min(data[21],keep);
  else if(data[21]>keep)return 0;
 }
 return used;
}
// A double volley can outgrow even the entire cue ring. Pool retired
// motor slots in seat order, skipping every live slot. Three slots per
// receipt need not be adjacent or even belong to the same survivor.
const flightStart=gear.indexOf('f0');
function spareFlights(w,count,clear){
 let used=0;
 for(let i=0;i<w.players.length&&used<count;i++){
  const g=w.players[i].gear;
  for(let j=0;j<8&&used<count;j++){
   if(g.flights&(1<<j))continue;
   const at=flightStart+j*8;
   spare[used++]=32+i*playerSpan+survivor.length+at;
   if(clear)for(let k=0;k<8;k++)g[gear[at+k]]=0;
  }
 }
 return used;
}
// Optional movement samples share only retired records inside the existing
// digest. A full room never gives up a flight, receipt, cue or actor for
// this history. Older readers ignore both the mask's high byte and the
// retired rows, including during a handover to an older writer.
const historyWords=new Uint16Array(1+24*3);
function historyTail(used,needed,receipts,from,to){
 for(let i=0;i<receipts;i++)if(slots[i]>=from&&slots[i]<to)from=slots[i]+receipt.length;
 for(let i=to-1;i>=from&&used<needed;i--)historyWords[used++]=i;
 return used;
}
function historySpace(data,count){
 const receipts=data[31],needed=1+count*3;
 if(receipts&&receiptSlots(data,receipts,false)!==receipts)return false;
 // Use the high end first, so admitting one more player or adding
 // another splash usually changes no address in the whole block.
 let used=historyTail(0,needed,receipts,splashBase+splash.length*data[22],legacy);
 if(used<needed)used=historyTail(used,needed,receipts,32+playerSpan*data[17],enemyBase);
 if(used<needed)used=historyTail(used,needed,receipts,enemyBase+actorSpan*data[18],pickupBase);
 if(used<needed)used=historyTail(used,needed,receipts,pickupBase+drop.length*data[19],stationBase);
 if(used<needed){
  const start=eventBase+((data[9]+1)%32)*effectSpan;
  const limit=start+(32-data[21])*effectSpan;
  used=historyTail(used,needed,receipts,start,Math.min(splashBase,limit));
  used=historyTail(used,needed,receipts,eventBase,limit-32*effectSpan);
 }
 return used===needed;
}
function historyEligible(e){
 return e.kind<=1&&!e.crawl;
}
const rushAt=enemyBase-historyWords.length-rushWords;
const roomForRush=data=>data[17]===1&&32+playerSpan+data[31]*receipt.length<=rushAt;
// A head hit starts at 220 ms. Older readers accept at most 155 ms.
// Use only vacant flags after the last splash in the existing mask.
// Meridian has all 24. A full splash bank keeps the legacy maximum
// instead of dropping the entire crowd's movement on one head hit.
const bodyHurt=155,headHurt=220;
function saveHistory(w,data,f){
 let mask=0,count=0;
 for(let i=0;i<w.enemies.length;i++){
  const e=w.enemies[i];
  if(!historyEligible(e)||e.strideUnits==null&&e.leadSide==null&&!e.flank&&!e.pressing&&!e.hurtMs)continue;
  const elapsed=e.strideUnits??0,lead=e.leadSide??0,press=e.pressing??0,hurt=e.hurtMs??0,flank=e.flank??0;
  if(!Number.isSafeInteger(elapsed)||elapsed<0||elapsed>w.frame*25||!Number.isFinite(lead)||Math.abs(lead)>12||
     !Number.isInteger(press)||press<0||press>106||!Number.isInteger(hurt)||hurt<0||hurt>headHurt||
     !Number.isInteger(flank)||Math.abs(flank)>1)return;
  mask|=1<<i;count++;
 }
 if(!count||!historySpace(data,count))return;
 data[27]|=(0xc0|count)<<24;
 data[historyWords[0]]=0x72000000|mask;
 let at=1;
 for(let i=0;i<w.enemies.length;i++)if(mask&(1<<i)){
  const e=w.enemies[i];
  // Offset stays unchanged through normal motion, so even a whole
  // moving crowd requires no additional stride writes. A 32-bit room
  // frame times 25 fits in 37 bits. Save all five high bits separately.
  const offset=w.frame*25-(e.strideUnits||0);
  const top=e.strideUnits==null?31:Math.floor(offset/4294967296);
  data[historyWords[at++]]=top===31?0:offset>>>0;
  f[historyWords[at++]]=e.leadSide??16;
  let hurt=e.hurtMs||0;
  if(hurt>bodyHurt){
   const flag=i+data[22]<24?1<<(i+data[22]):0;
   data[27]|=flag;
   hurt=flag?hurt-(headHurt-bodyHurt):bodyHurt;
  }
  data[historyWords[at++]]=(e.id<<22)|(top<<17)|(hurt<<9)|(e.pressing<<2)|((e.flank||0)+1);
 }
}
function loadHistory(w,data,f){
 const tag=data[27]>>>24,count=tag&31;
 if(!tag)return true;
 if((tag&224)!==0xc0||!count||count>w.enemies.length||!historySpace(data,count))return false;
 const head=data[historyWords[0]],mask=head&0xffffff,extendedHurt=(data[27]&0xffffff)>>>data[22];
 if(head>>>24!==0x72||mask>>>w.enemies.length||extendedHurt&~mask)return false;
 let at=1,remaining=count;
 for(let i=0;i<w.enemies.length;i++)if(mask&(1<<i)){
  const e=w.enemies[i];
  if(!remaining--||!historyEligible(e))return false;
  const low=data[historyWords[at++]],lead=f[historyWords[at++]],meta=data[historyWords[at++]];
  const press=meta>>>2&127,hurt=meta>>>9&255,flank=(meta&3)-1;
  const top=meta>>>17&31,offset=top*4294967296+low;
  if(meta>>>22!==(e.id&1023)||press>106||hurt>bodyHurt||flank>1||
     (top===31?low!==0:offset>w.frame*25)||
     !Number.isFinite(lead)||Math.abs(lead)>12&&lead!==16)return false;
  if(top!==31)e.strideUnits=w.frame*25-offset;
  if(lead!==16)e.leadSide=lead;
  e.flank=flank;e.pressing=press;e.hurtMs=hurt;
  if(extendedHurt&(1<<i)){
   e.hurtMs+=headHurt-bodyHurt;
   if(e.hurtMs<=bodyHurt)return false;
  }
 }
 return remaining===0;
}
function digest(data,version,dest,prior){
 let h=version^2166136261;
 for(let i=0,n=sizeOf(data);i<n;i++){
  const word=data[i];
  h=Math.imul(h^word,16777619);
  if(dest&&word!==prior[i])dest[i]=word;
 }
 return h>>>0||1;
}
// The two finales are mutually exclusive. Pack their two exact words
// above the overflow counters and phase only AFTER all receipts are
// written. No new rows or repair lanes, even with ten full inventories.
const soloFinale=0x1ee1,teamFinale=0x1ee2;
function storeFinale(w,out){
 const solo=w.firstLight!=null;
 if(solo&&w.teamLight!=null)return false;
 const pair=pairWords;
 if(!(solo?saveLight:saveTeam)(w,pair))return false;
 out[14]|=pair[0]<<5;
 out[15]|=((pair[0]>>>27)<<2)|(pair[1]<<7);
 out[16]|=((pair[1]>>>25)<<2)|((solo?soloFinale:teamFinale)<<9);
 return true;
}
function loadFinale(w,data,tag){
 const pair=pairWords;
 pair[0]=(data[14]>>>5)|((data[15]>>>2)<<27);
 pair[1]=(data[15]>>>7)|((data[16]>>>2)<<25);
 return (tag===soloFinale?loadLight:loadTeam)(w,pair);
}
// Lamp meters use only the middle 14 bits of station types 0..2.
// Type 3 holds their four upper bits each. The low two station bits
// and the high half of every word remain available for the boards.
function validLamp(n){
 if(n===0||n===1)return true;
 const ticks=n>>>2&1023,owner=n>>>12&15;
 return unsigned(n,0x3ffff)&&(n&3)===2&&ticks<=600&&owner<=10&&(!owner||ticks>480);
}
function storeLamps(a,out){
 if(a.length!==3)return false;
 if(!(a[0]===0&&a[1]===0&&a[2]===0)){
  let top=0;
  for(let i=0;i<3;i++){
   const n=a[i];
   if(!validLamp(n))return false;
   out[stationBase+3+i*4]|=(n&0x3fff)<<2;
   top|=(n>>>14)<<(2+4*i);
  }
  out[stationBase+15]|=top;
  out[20]|=withGlow;
 }
 return true;
}
function loadLamps(w,data){
 const top=data[stationBase+15];
 if(top&0xc000)return false;
 const a=[];
 for(let i=0;i<3;i++){
  const n=(data[stationBase+3+i*4]>>>2&0x3fff)|((top>>>(2+4*i)&15)<<14);
  if(!validLamp(n))return false;
  a.push(n);
 }
 if(!(a[0]||a[1]||a[2]))return false;
 w.afterglow=a;
 return true;
}
// A solo run has no grenade target in seats nine and ten. Only a
// one-person roster can set these flags, never a visiting co-op seat.
function skipWord(w){
 const s=w.skip;
 if(s==null)return 0;
 const last=s.used??-1,count=s.fetches??0,used=last===w.wave;
 if(typeof s.knocked!=='boolean'||typeof s.joined!=='boolean'||
    !Number.isInteger(last)||last< -1||last>w.wave||
    !Number.isSafeInteger(count)||count<0||(!s.joined&&(used||count)))return -1;
 return +s.knocked|(+s.joined<<1)|(+used<<2)|(Math.min(65535,count)<<3);
}
// A channel alternates two word buffers. Cache the matching view by the
// actual array (including its byte offset), never by the current bank.
const floatViews=new WeakMap();
function floatsOf(words){
 let f=floatViews.get(words);
 if(!f||f.length!==words.length){
  f=new Float32Array(words.buffer,words.byteOffset,words.length);
  floatViews.set(words,f);
 }
 return f;
}
// Like historyWords these are synchronous scratch only. No decoded
// object or published bank retains a view into any of these words.
const pairWords=new Uint32Array(2),paradeWords=new Uint32Array(3);
const receiptRow=new Uint32Array(24),receiptFloats=new Float32Array(receiptRow.buffer);
function put(obj,{keys,integerWords},j,words,floats){
 for(let i=0;i<keys.length;i++,j++){
  const v=obj[keys[i]]||0;
  if(integerWords[i])words[j]=v;
  else floats[j]=v;
 }
}
function putSite(a,j,f){
 f[j]=a.x||0;f[j+1]=a.y||0;f[j+2]=a.z||0;
}
function putSurvivor(p,j,out,f){
 out[j]=p.id||0;putSite(p,j+1,f);
 f[j+4]=p.hp||0;f[j+5]=p.maxHp||0;f[j+6]=p.points||0;f[j+7]=p.kills||0;
 f[j+8]=p.guardUntil||0;f[j+9]=p.hitAt||0;f[j+10]=p.hurtAt||0;f[j+11]=p.killAt||0;
 f[j+12]=p.nextHeal||0;f[j+13]=p.downUntil||0;f[j+14]=p.revive||0;
 // A missed lane has no actor. Preserve its Shell block (-0).
 f[j+15]=Object.is(p.attacker,-0)?-0:p.attacker||0;
 f[j+16]=p.away||0;out[j+17]=p.seat||0;out[j+18]=p.edges||0;f[j+19]=p.respawn||0;
 f[j+20]=p.rescueAt||0;f[j+21]=p.assists||0;f[j+22]=p.oceanAt||0;
 f[j+23]=p.oceanKills||0;f[j+markIndex]=p.mark||0;
}
export function encode(w,out){
 const skip=skipWord(w),solo=skip||w.parade!=null;
 if(skip<0||solo&&w.players.length>1)return null;
 const extra=solo||hasExtras(w),n=extra?capacity:legacy;
 if(!out)out=new Uint32Array(n);
 if(out.length<n||w.players.length>10||w.enemies.length>24||w.pickups.length>8||w.stations.length>4||w.events.length>32||w.splashes.length>24)return null;
 const f=floatsOf(out);
 out.fill(0);
 out[0]=w.seed||0;out[1]=w.frame||0;f[2]=w.wave||0;f[3]=w.nextWave||0;
 f[4]=w.left||0;f[5]=w.total||0;f[6]=w.spawnAt||0;out[7]=w.serial||0;
 out[8]=w.roll||0;out[9]=w.event||0;f[10]=w.lostAt||0;f[11]=w.stranded||0;
 f[12]=w.cutOff||0;f[13]=w.retryLane||0;
 out[16]=phases.indexOf(w.phase);out[17]=w.players.length;out[18]=w.enemies.length;
 out[19]=w.pickups.length;out[20]=w.stations.length;out[21]=w.events.length;out[22]=w.splashes.length;
 if(extra){
  out[20]|=extended;
  if(w.powerOn||w.garageOpen)out[20]|=withRules|(w.powerOn?powered:0)|(w.garageOpen?garage:0);
  put(w,squadLayout,legacy,out,f);
  if(w.gifts){out[20]|=withGifts;put(w.gifts,giftsLayout,legacy+squad.length,out,f);}
  if(w.pinwheel&&!storeCourse(w,out))return null;
 }
 if(w.wave===5&&w.packSplit)out[20]|=withSplit;
 if(skip){out[20]|=withSkip;out[fieldBase+19]=skip;}
 if(w.parade!=null){
  if(!saveParade(w,paradeWords))return null;
  for(let i=0;i<3;i++)out[fieldBase+16+i]=paradeWords[i];
  out[20]|=withParade;
 }
 if(w.landing){out[23]=1;putSite(w.landing,24,f);}
 const call=packLastCall(w),rain=w.rain?saveRain(w.rain):0,cuts=w.cuts??0,paper=w.paperRun??0;
 if(!unsigned(call,0xffffffff)||(call&1)||!unsigned(rain,32767)||!unsigned(cuts,3)||!unsigned(paper,31))return null;
 out[23]|=call;
 out[30]=(cuts<<10)|(rain<<12)|(paper<<27);
 // The regular 20 Hz pattern is zero on the wire, including old saves.
 out[28]=(w.cueLow??0x11111111)^0x11111111;
 out[29]=(w.cueHigh??0x11111111)^0x11111111;
 // A replacement writer can inherit an intact payout after the spray
 // has finished. Older readers ignore this reserved header word.
 for(let i=0;i<w.splashes.length;i++){
  const a=w.splashes[i],at=splashBase+i*splash.length;
  out[at]=a.id||0;putSite(a,at+1,f);
  f[at+4]=a.at||0;f[at+5]=a.kind||0;f[at+6]=a.yaw||0;
  if(a.spent)out[27]|=1<<i;
 }
 for(let i=0;i<w.players.length;i++){
  const p=w.players[i],at=32+i*playerSpan;
  putSurvivor(p,at,out,f);put(p.gear,gearLayout,at+survivor.length,out,f);
  // Keep the 110-word wire inventory. Normal dry flags remain 0 or 1.
  // Negative values store the draw timer and preserve a simultaneous
  // click in the ten milliseconds between trigger and sight readiness.
  if(p.gear.draw>0)f[at+survivor.length+dryIndex]=-(p.gear.draw+(p.gear.dry?1:0));
  if(extra){
   if(!packPlayer(p,at+survivor.length,out,f))return null;
   if(hasRule(p,w.frame)){
    if(!packRule(p,w,at+survivor.length,out,f))return null;
    out[20]|=withRules|(16<<i);
   }
   out[fieldBase+i*2]=p.fieldXZ||0;out[fieldBase+i*2+1]=p.fieldY||0;
  }
  // Last word of the existing stride. Do not shift any inventory keys.
  // A retired duplicate has no hand. Its last word names the survivor
  // credited for the remaining shots. Keep the source ID for strike keys.
  if(p.flightOwner)out[30]|=1<<i;
  out[at+playerSpan-1]=p.flightOwner||p.handAt||0;
 }
 for(let i=0;i<w.enemies.length;i++){
  const e=w.enemies[i],at=enemyBase+i*actorSpan;
  if(!packActor(e,at,out,f,extra))return null;
 }
 for(let i=0;i<w.pickups.length;i++){
  const a=w.pickups[i],at=pickupBase+i*drop.length;
  out[at]=a.id||0;putSite(a,at+1,f);f[at+4]=a.kind||0;f[at+5]=a.until||0;
 }
 for(let i=0;i<w.stations.length;i++){
  const a=w.stations[i],at=stationBase+i*4;
  putSite(a,at,f);out[at+3]=kinds.indexOf(a.kind);
 }
 // The four fixed station types use two low bits each. Neither the
 // receipt allocator nor the pursuit history uses these four words.
 // Leave all twelve station coordinates and both repair paths intact.
 if(w.boards!=null){
  const pair=pairWords;
  if(!saveBoards(w,pair))return null;
  out[20]|=withBoards;
  for(let i=0;i<4;i++){
   const at=stationBase+4*i+3;
   if(out[at]>3)return null;
   out[at]|=(pair[i>>>1]>>>((i&1)*16))<<16;
  }
 }
 if(w.afterglow!=null&&!storeLamps(w.afterglow,out))return null;
 if(w.deferred?.length&&w.phase!=='lost'){
  const count=w.deferred.length;
  let used=receiptSlots(out,count,true);
  if(count>10&&(used<count||out[21]<Math.min(10,w.events.length))){
   // Keep as many receipts as possible in the previous layout while
   // reserving the newest launch per seat. Hits take priority over cues.
   out[21]=w.events.length;
   used=receiptSlots(out,count,true,10);
   const free=spareFlights(w,3*(count-used),false);
   out[14]=Math.floor(free/3);
   if(used+out[14]<count)used=receiptSlots(out,count-out[14],true);
   // Never seal an incomplete set as a valid takeover. If even every
   // dormant motor and cue is full, keep the last bank until contact.
   if(used+out[14]<count)return null;
   // Up to two motors remain after grouping in threes. Each can hold
   // one displaced ignition next to the retained events. The sequence
   // follows from the cursor. Keep both halves of the owner finite.
   for(let j=out[14]*3;j<free&&out[21]+out[15]<10;j++){
    const back=out[21]+out[15],e=w.events[w.events.length-1-back];
    if(!e||e.kind!==101||e.weapon!==2||e.seq!==w.event-back)break;
    const at=spare[j];
    put(e,ignitionLayout,at,out,f);
    out[at+7]=out[at]>>>16;out[at]&=65535;
    out[15]++;
   }
   const row=receiptRow,values=receiptFloats;
   row[23]=0;
   for(let i=0;i<out[14];i++){
    put(w.deferred[used+i],receiptLayout,0,row,values);
    // Previous readers see finite f32s in dormant motors. Park one
    // exponent bit from each u32 in the spare word after the receipt.
    let bits=0;
    for(let j=0;j<receipt.length;j++)if(receiptLayout.integerWords[j]&&(row[j]&0x40000000)){
     row[j]^=0x40000000;bits|=1<<j;
    }
    row[receipt.length]=bits;
    for(let j=0;j<24;j++)out[spare[i*3+(j>>3)]+(j&7)]=row[j];
   }
  }
  out[31]=used;
  for(let i=0;i<out[31];i++)put(w.deferred[i],receiptLayout,slots[i],out,f);
 }
 for(let i=w.events.length-out[21];i<w.events.length;i++){
  const e=w.events[i];
  const at=eventBase+(e.seq%32)*effectSpan;
  packEffect(e,at,out,f);
  // The integer tier is 0..5. Its 21 spare fractional bits carry the
  // victim and signed limb on flesh cues without touching the incident
  // vector or expanding the event ring. Old integer tiers remain valid.
  if(e.kind>=102&&e.kind<=105&&e.victim>0&&e.victim<262144)
   f[at+3]+=((e.victim<<3)+2+(e.limb||0))/2097152;
 }
 saveHistory(w,out,f);
 if(roomForRush(out))saveRush(w,out,f,rushAt);
 if((w.firstLight!=null||w.teamLight!=null)&&!storeFinale(w,out))return null;
 return out;
}
// Build the two inventory rows with all their own keys in wire
// order. Each decode still owns its copies, including after promotion.
const empty=keys=>Object.fromEntries(keys.map(key=>[key,0]));
const zeroGear=empty(gear),zeroPlayer=empty(survivor);
export function decode(data){
 const extra=data[20]&extended,rules=extra&&data[20]&withRules;
 const sites=(extra?data[20]&(rules?0x0fff000f:0x1fffffff):data[20])&~(withSplit|withBoards|withGlow|withSkip|withParade);
 const finale=data[16]>>>9,phase=finale?data[16]&3:data[16];
 if(finale&&finale!==soloFinale&&finale!==teamFinale)return null;
 if(data.length<sizeOf(data)||phase>2||data[17]>10||data[18]>24||data[19]>8||sites>4||data[21]>32||data[22]>24)return null;
 const f=floatsOf(data);
 let valid=true;
 function get({keys,integerWords},j,words=data,floats=f){
  const filled=keys===gear||keys===survivor;
  const obj=keys===gear?{...zeroGear}:keys===survivor?{...zeroPlayer}:{};
  for(let i=0;i<keys.length;i++,j++){
   // Test the raw word so float -0 and all nonfinite values still pass
   // through the original conversion and validation below.
   if(filled&&words[j]===0)continue;
   const v=integerWords[i]?words[j]:floats[j];
   if(!Number.isFinite(v))valid=false;
   obj[keys[i]]=v;
  }
  return obj;
 }
 const w={seed:data[0],frame:data[1],wave:f[2],nextWave:f[3],left:f[4],total:f[5],
  spawnAt:f[6],serial:data[7],roll:data[8],event:data[9],lostAt:f[10],stranded:f[11],
  cutOff:f[12],retryLane:f[13]};
 if(!Number.isFinite(w.wave+w.nextWave+w.left+w.total+w.spawnAt+w.lostAt+w.stranded+w.cutOff+w.retryLane))return null;
 if((data[20]&(withSkip|withParade))&&(!extra||data[17]>1))return null;
 if(data[20]&withSkip){
  const n=data[fieldBase+19];
  if(!n||n>>>19||!(n&2)&&(n>>>2))return null;
  w.skip={knocked:!!(n&1),joined:!!(n&2),used:n&4?w.wave:-1,fetches:n>>>3};
 }
 if(data[20]&withSplit){
  if(w.wave!==5)return null;
  w.packSplit=true;
 }
 if(extra){
  if(rules){
   if(((data[20]&rowBits)>>>4)>>>data[17])return null;
   w.powerOn=+(!!(data[20]&powered));w.garageOpen=+(!!(data[20]&garage));
  }
  w.guardCode=f[legacy];w.guardUntil=f[legacy+1];w.guardMark=f[legacy+2];w.guardMatch=f[legacy+3];
  w.guardNext=f[legacy+4];w.guardPrize=f[legacy+5];w.readyVotes=f[legacy+6];w.readySince=data[legacy+7];
  if(!Number.isFinite(w.guardCode+w.guardUntil+w.guardMark+w.guardMatch+w.guardNext+w.guardPrize+w.readyVotes))return null;
  if(data[20]&withCourse){
   if(data[20]&withGifts)w.gifts=get(giftTailLayout,legacy+18);
   if(!loadCourse(w,data))return null;
  }else if(data[20]&withGifts)w.gifts=get(giftsLayout,legacy+squad.length);
 }
 if(data[23]&1)w.landing=get(siteLayout,24);
 if(!unpackLastCall(w,data[23]))return null;
 const cuts=data[30]>>>10&3,rain=data[30]>>>12&32767,paper=data[30]>>>27;
 if(cuts)w.cuts=cuts;
 if(rain&&!(w.rain=loadRain(rain)))return null;
 if(paper)w.paperRun=paper;
 if(data[28]||data[29]){
  w.cueLow=(data[28]^0x11111111)>>>0;
  w.cueHigh=(data[29]^0x11111111)>>>0;
 }
 w.time=w.frame*stepSeconds;w.phase=phases[phase];
 // Each accepted snapshot can outlive the next read (election, actor
 // interpolation). Allocate only its own lists at their checked sizes.
 w.players=new Array(data[17]);w.enemies=new Array(data[18]);w.pickups=new Array(data[19]);
 w.stations=new Array(sites);w.events=new Array(data[21]);w.splashes=new Array(data[22]);
 for(let i=0;i<data[22];i++){
  const a=get(splashLayout,splashBase+i*splash.length);
  if(data[27]&(1<<i))a.spent=true;
  w.splashes[i]=a;
 }
 for(let i=0;i<data[17];i++){
  const at=32+i*playerSpan,p=get(survivorLayout,at);
  const compact=rules&&data[20]&(16<<i);
  const shape=compact?(data[at+survivor.length+offer]&withLedger?ledgerLayout:ruleGearLayout):extra?packedGearLayout:gearLayout;
  p.gear=get(shape,at+survivor.length);
  const flag=p.gear.dry;
  p.gear.draw=0;
  if(flag<0){
   p.gear.dry=flag<=-1?1:0;
   const left=-flag-p.gear.dry;
   if(!(left>0&&left<=.190001))return null;
   p.gear.draw=Math.round(left*360000)/360000;
  }
  if(compact&&!unpackRule(p,w))return null;
  if(extra){
   if(!unpackPlayer(p))return null;
   p.fieldXZ=data[fieldBase+i*2];p.fieldY=data[fieldBase+i*2+1];
  }
  p.handAt=data[at+playerSpan-1];
  if(data[30]&(1<<i)){
   if(p.seat||!p.away||!p.handAt||p.handAt===p.id)return null;
   p.flightOwner=p.handAt;p.handAt=0;
  }
  if(!p.id||p.gear.slot>2||p.gear.slot<0||p.gear.flights>255||p.gear.flights<0)return null;
  w.players[i]=p;
 }
 if(data[30]&1023)for(const p of w.players)if(p.flightOwner&&
    !w.players.some(q=>q.id===p.flightOwner&&!q.flightOwner))return null;
 for(let i=0;i<data[18];i++){
  const e=readActor(data,f,enemyBase+i*actorSpan,extra);
  if(!e)return null;
  w.enemies[i]=e;
 }
 for(let i=0;i<data[19];i++)w.pickups[i]=get(dropLayout,pickupBase+i*drop.length);
 const lit=data[20]&withGlow,boarded=data[20]&withBoards;
 if(lit&&!loadLamps(w,data))return null;
 if(boarded){
  const pair=pairWords;
  pair[0]=pair[1]=0;
  for(let i=0;i<4;i++){
   const word=data[stationBase+4*i+3];
   if((word&(lit?3:65535))>(i<sites?3:0))return null;
   pair[i>>>1]|=(word>>>16)<<((i&1)*16);
  }
  if(!loadBoards(w,pair))return null;
 }else if(lit){
  for(let i=0;i<4;i++)if(data[stationBase+4*i+3]&(i<sites?0xffff0000:0xffff0003))return null;
 }
 for(let i=0;i<sites;i++){
  const j=stationBase+i*4;
  const station=get(siteLayout,j);
  station.kind=kinds[boarded||lit?data[j+3]&3:data[j+3]];
  w.stations[i]=station;
 }
 for(let i=0;i<data[21];i++){
  const seq=w.event-data[21]+1+i;
  const e=readEffect(data,f,eventBase+(seq%32)*effectSpan);
  if(!e)return null;
  if(e.kind>=102&&e.kind<=105&&!Number.isInteger(e.tier)){
   const tier=Math.floor(e.tier),v=(e.tier-tier)*2097152;
   if(tier<0||tier>5||!Number.isInteger(v)||v<8||(v&7)>4)return null;
   e.victim=v>>>3;e.limb=(v&7)-2;e.tier=tier;
  }
  w.events[i]=e;
 }
 const overflow=finale?data[14]&31:data[14],recovered=finale?data[15]&3:data[15];
 if(overflow&&(!data[31]||overflow>26))return null;
 if(recovered&&(!data[31]||recovered>2||data[21]+recovered>10))return null;
 if(data[31]){
  if(receiptSlots(data,data[31],false)!==data[31])return null;
  w.deferred=[];
  const used=overflow*3+recovered;
  if(used&&spareFlights(w,used,true)!==used)return null;
  for(let j=overflow*3;j<used;j++){
   const at=spare[j],e=get(ignitionLayout,at);
   if(e.owner>65535||data[at+7]>65535||w.event<=w.events.length||
      !Number.isInteger(e.tier)||e.tier<0||e.tier>5||
      !Number.isInteger(e.mat)||e.mat<0||e.mat>16777216)return null;
   e.owner=(e.owner|data[at+7]<<16)>>>0;
   if(!e.owner)return null;
   w.events.unshift({...e,seq:w.event-w.events.length,kind:101,weapon:2});
  }
  const row=receiptRow,values=receiptFloats;
  for(let i=0;i<data[31]+overflow;i++){
   let h;
   if(i<data[31])h=get(receiptLayout,slots[i]);
   else{
    const base=(i-data[31])*3;
    for(let j=0;j<24;j++)row[j]=data[spare[base+(j>>3)]+(j&7)];
    const bits=row[receipt.length];
    if(bits>>>receipt.length||row[23])return null;
    for(let j=0;j<receipt.length;j++)if(bits&(1<<j)){
     if(!receiptLayout.integerWords[j])return null;
     row[j]|=0x40000000;
    }
    h=get(receiptLayout,0,row,values);
   }
   if(!h.owner||!h.carrier||!h.seal||h.frame<=w.frame||h.frame>w.frame+107||
      h.distance<0||h.distance>2.301||Math.abs(Math.hypot(h.dx,h.dy,h.dz)-1)>.0001)return null;
   if(h.code===8192){
    if(h.mask3!==0x47524e44||h.seal3||h.age||h.startX||h.startY||h.startZ||h.distance>1||
       h.frame>w.frame+22||h.mask>>>24!==32||!(h.mask&0xffffff)||
       (h.mask2||h.seal2)&&(!h.seal2||h.mask2>>>24!==32||!(h.mask2&0xffffff)))return null;
   }else if(!Number.isInteger(h.code)||h.code<0||h.code>6911||(h.code&4095)>2815||
      (h.code&4096)&&!(h.code&64)||(h.code>>3&7)>5||
      h.age<0||h.age%3||(h.code&64?h.age>=96:h.code>=768||h.age>=324))return null;
   w.deferred.push(h);
  }
 }
 if(roomForRush(data)&&!loadRush(w,data,f,rushAt))return null;
 if(!valid||!loadHistory(w,data,f)||finale&&!loadFinale(w,data,finale))return null;
 if(data[20]&withParade){
  for(let i=0;i<3;i++)paradeWords[i]=data[fieldBase+16+i];
  if(!loadParade(w,paradeWords))return null;
 }
 return w;
}
// A detonation can outlive its author in the structural journal. Protect
// that step's damage and credit with five spare words in the same bank.
// One missing word changes each half-sum by d and its moment by (i+1)*d.
// Both differences fit signed 32 bits, even when a moment wraps.
function checkWords(data,start,stride,n,out,at){
 let lo=0,hi=0,a=0,b=0;
 for(let i=start;i<n;i+=stride){
  const l=data[i]&65535,h=data[i]>>>16;
  lo+=l;hi+=h;a+=(i+1)*l;b+=(i+1)*h;
 }
 out[at]=lo;out[at+1]=hi;out[at+2]=a>>>0;out[at+3]=b>>>0;
}
// Split rare payouts, losses and group kills into four interleaved
// checks. An interrupted run of four adjacent words then costs at most
// one correction per lane. Ordinary movements carry no additional data.
const sums=new Uint32Array(4);
function repairLane(data,src,base,start,stride,size){
 checkWords(data,start,stride,size,sums,0);
 const lo=src[base]-sums[0],hi=src[base+1]-sums[1];
 const a=(src[base+2]-sums[2])|0,b=(src[base+3]-sums[3])|0;
 if(!lo&&!hi)return !a&&!b;
 if(Math.abs(lo)>65535||Math.abs(hi)>65535)return false;
 const n=lo?a/lo:b/hi;
 if(!Number.isInteger(n)||n<1||n>size||(n-1)%stride!==start||n*lo!==a||n*hi!==b)return false;
 const l=(data[n-1]&65535)+lo,h=(data[n-1]>>>16)+hi;
 if(l<0||h<0||l>65535||h>65535)return false;
 data[n-1]=(h<<16)|l;
 return true;
}
// A missing station-count word can also hide the format marker. On a
// torn delivery trust only a matching repair stamp plus the final digest.
function repair(data,q){
 const src=q.data;
 for(let i=0;i<2;i++){
  const size=i?legacy:capacity;
  if(src.length<size+5)continue;
  const lanes=src.length>=size+22&&src[size+21]===q.version?4:src[size+4]===q.version?1:0;
  if(!lanes)continue;
  if(i)for(let j=0;j<size;j++)data[j]=src[j];
  let valid=true;
  for(let j=0;j<lanes;j++){
   if(!repairLane(data,src,size+(lanes===4?5+4*j:0),j,lanes,size)){valid=false;break;}
  }
  if(valid&&size===sizeOf(data)&&digest(data,q.version)===q.sum)return true;
 }
 return false;
}
// A live update can inherit the old local scratch arrays. Resize those
// without touching either shared bank or forcing an in-progress restart.
function prepare(channel){
 channel.previous=new Uint32Array(capacity);
 channel.words=new Uint32Array(capacity);
 channel.last=null;
}
export class Channel{
 constructor(){prepare(this);}
 publish(w,q,stamp,struck=false,critical=false){
  if(this.words.length!==capacity)prepare(this);
  const data=encode(w,this.words),dest=q.data;
  if(!data)return false;
  const size=sizeOf(data);
  if(dest.length<size)return false;
  // A retained record can acquire a new payload after a rebind.
  const fresh=dest!==this.last||this.size!==size;
  this.size=size;
  // Seal the room tick inside the digest. A new stamp arriving ahead
  // of an old bank's payload must not make that old frame look newer.
  // The high bit distinguishes earlier, sequential version counters.
  const version=(stamp|0x80000000)>>>0;
  // Compare and publish dirty words during the checksum pass. Rotate
  // the two scratch banks instead of copying the entire frame again.
  const sum=digest(data,version,dest,fresh?dest:this.previous);
  this.last=dest;this.words=this.previous;this.previous=data;
  if(critical&&dest.length>=size+22){
   for(let j=0;j<4;j++)checkWords(data,j,4,size,dest,size+5+4*j);
   dest[size+21]=version;
  }else if(struck&&dest.length>=size+5){
   checkWords(data,0,1,size,dest,size);
   dest[size+4]=version;
  }
  q.stamp=stamp;q.sum=sum;q.version=version;
  return true;
 }
 read(q,recover=false){
  if(this.words.length!==capacity)prepare(this);
  const data=this.words,src=q.data;
  if(!q.version||!src||src.length<legacy)return null;
  if(q.version>>>31&&q.version!==((q.stamp|0x80000000)>>>0))return null;
  // Mostly plain saves in older rooms. Read the extra words only when
  // present, except on repair where the discriminator itself may be torn.
  const n=Math.min(src.length,recover||src[20]&extended?capacity:legacy);
  // Read the replicated payload only once. A repair may need the
  // extended tail even if the format marker is the missing word.
  let h=q.version^2166136261;
  for(let i=0;i<n;i++){
   const word=src[i];
   data[i]=word;
   if(i<legacy||data[20]&extended)h=Math.imul(h^word,16777619);
  }
  if((n<sizeOf(data)||(h>>>0||1)!==q.sum)&&!(recover&&repair(data,q)))return null;
  return decode(data);
 }
}
