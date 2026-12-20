// One private checkpoint per player, with a device copy for interrupted
// connections. Only these numbers travel. No player name, shop or match data.
const legacy=0x44410101,format=0x44410102;
const missions=120,routes=96,shifts=32,days=14,first=27,dates=first+5*missions,size=dates+days*2;
// Every mission keeps its original summary, best and attempts. The other
// two words now hold route times for 1–96, choice dates for 97–118, and
// the last credited remix seed and its change date in the final two rows.
const clocks=first+routes*5+3,seed=dates-7,seedAt=dates-2;
const mutable=['current','assists','music','voices','captions','remixStreak'];
const limit=0xffffffff,unit=0x100000000;
const uint=n=>Number.isInteger(n)&&n>=0&&n<=limit;
const high=(a,b)=>uint(b)?Math.max(a,b):a;
const low=(a,b)=>uint(b)&&b&&(!a||b<a)?b:a;
const readWide=(w,i)=>w[i]+w[i+1]*unit;
function putWide(w,i,n){w[i]=n>>>0;w[i+1]=Math.floor(n/unit);}
function mark(w,i){putWide(w,i,Math.max(1,Date.now(),readWide(w,i)+1));}
function randomKey(){
 try{return crypto.getRandomValues(new Uint32Array(1))[0]||1;}
 catch{return (Math.floor(Math.random()*limit)+1)>>>0||1;}
}
function digest(w){
 let sum=2166136261;
 for(let i=0;i<size;i++)sum=Math.imul(sum^w[i],16777619);
 return (sum>>>0)||1;
}
function fresh(){
 const w=new Array(size).fill(0);
 w[0]=format;w[1]=randomKey();w[2]=randomKey();
 w[9]=w[15]=w[18]=w[21]=1;
 return w;
}
function validDay(n){
 if(!Number.isInteger(n)||n<20000101||n>99991231)return false;
 const y=Math.floor(n/10000),m=Math.floor(n/100)%100,d=n%100;
 const leap=!(y%4)&&(y%100!==0||!(y%400));
 return m>=1&&m<=12&&d>0&&d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
}
function readDays(w){
 const out={};
 for(let i=dates;i<size;i+=2)if(w[i])out[w[i]]=w[i+1];
 return out;
}
function addDays(w,incoming){
 const all=readDays(w);
 for(const key in incoming){
  const day=+key,value=incoming[key];
  if(String(day)===key&&validDay(day)&&uint(value)&&value)all[key]=low(all[key]||0,value);
 }
 const ids=Object.keys(all).sort().slice(-days);
 for(let j=0;j<days;j++){
  w[dates+j*2]=+ids[j]||0;
  w[dates+j*2+1]=all[ids[j]]||0;
 }
}
const choice=flags=>(flags>>>3)&3;
const stars=(flags,bit)=>(flags>>>bit)&3;
// The low bits hold overall stars, intel, decision, then primary, alternate
// and shift stars. Two spare half-words preserve each full 32-bit shift time.
function award(w,i,bit,value){
 const before=stars(w[i],bit);
 if(uint(value)&&value<=3&&value>before)w[i]+=(value-before)<<bit;
}
function routeResult(w,i,alternate,won,best){
 const at=i+(alternate?4:3);
 award(w,i,alternate?7:5,won);
 w[at]=low(w[at],best);
 award(w,i,0,won);
 w[i+1]=low(w[i+1],best);
}
function shiftTime(w,i){return (w[i]>>>16)+(w[i+5*shifts]>>>16)*65536;}
function shiftResult(w,i,won,best){
 award(w,i,9,won);
 const other=i+5*shifts,t=low(shiftTime(w,i),best);
 w[i]=(w[i]&65535)+(t&65535)*65536;
 w[other]=(w[other]&65535)+(t>>>16)*65536;
}
// Store only dates belonging to actual decisions, in mission order.
// There is space for 22 separate dates for the campaign's 12 decisions.
function choiceDates(w){
 const result={};
 let next=clocks;
 for(let i=first;i<dates;i+=5)if(choice(w[i])){
  result[i]=w[0]===legacy?readWide(w,i+3):next<seed?readWide(w,next):0;
  next+=5;
 }
 return result;
}
function putChoices(w,times){
 let next=clocks;
 for(let i=first;i<dates&&next<seed;i+=5)if(choice(w[i])){
  putWide(w,next,times[i]||0);next+=5;
 }
}
function upgrade(old){
 // Earlier saves don't say which route earned a record. Keep the result
 // in the summary without awarding an unplayed route.
 const w=old.slice();
 w[0]=format;
 for(let i=first;i<dates;i+=5)w[i+3]=w[i+4]=0;
 putChoices(w,choiceDates(old));
 return w;
}
// Reject a partial delivery, future format or malformed backup intact.
// An all-zero private property is an empty slot, never a saved checkpoint.
function valid(w,sum){
 if(!w||w.length!==size||!w.every(uint)||(w[0]!==format&&w[0]!==legacy)||!w[1]||!w[2]||
    w[4]>1||w[9]<1||w[9]>missions||w[8]>0x1fffff||digest(w)!==sum)return false;
 for(let i=9;i<first;i+=3)if((i>9&&i<24&&w[i]>1)||w[i+2]>=0x1fffff)return false;
 for(let n=1,i=first;i<dates;n++,i+=5){
  if(w[0]===legacy){if(w[i]>=24||w[i+4]>=0x1fffff)return false;continue;}
  const flags=w[i];
  if(choice(flags)===3||(flags&0xf800)||(n>shifts&&stars(flags,9))||
     (n>2*shifts&&flags>>>16)||(n>routes&&(flags>=32||w[i+4]>=0x1fffff)))return false;
 }
 for(let i=dates;i<size;i+=2){
  if(w[i]?!validDay(w[i])||!w[i+1]||(i>dates&&w[i]<=w[i-2]):w[i+1]!==0)return false;
 }
 return true;
}
function install(row,w){
 row.words=w;row.sum=digest(w);
 const b=row.book;
 b.keyA=w[1];b.keyB=w[2];b.endings=w[3];b.opened=w[4];
 b.remixBest=w[5];b.remixWins=w[6];b.lastRemix=w[seed];b.total=readWide(w,7)/1000;
 for(let k=0;k<mutable.length;k++)b[mutable[k]]=k>0&&k<5?!!w[9+3*k]:w[9+3*k];
 for(const name of ['wins','intel','best','tries','choices','primaryWins','primaryBest','routeWins','routeBest','shiftWins','shiftBest'])b[name]={};
 for(let n=1,i=first;n<=missions;n++,i+=5){
  if(w[i]&3)b.wins[n]=w[i]&3;
  if(w[i]&4)b.intel[n]=1;
  if(choice(w[i]))b.choices[n]=choice(w[i]);
  if(w[i+1])b.best[n]=w[i+1];
  if(w[i+2])b.tries[n]=w[i+2];
  if(n<=routes){
   if(stars(w[i],5))b.primaryWins[n]=stars(w[i],5);
   if(stars(w[i],7))b.routeWins[n]=stars(w[i],7);
   if(w[i+3])b.primaryBest[n]=w[i+3];
   if(w[i+4])b.routeBest[n]=w[i+4];
  }
  if(n<=shifts){
   if(stars(w[i],9))b.shiftWins[n]=stars(w[i],9);
   if(shiftTime(w,i))b.shiftBest[n]=shiftTime(w,i);
  }
 }
 b.daily=readDays(w);
}
// Keep earned records even when a replay is slower or changes an ending.
// Date each reversible choice and preference separately. Editing captions
// on a second device must not put a rejected story choice back.
function capture(row){
 const b=row.book,w=row.words.slice();
 const decisions=choiceDates(w);
 if(uint(b.endings))w[3]=(w[3]|b.endings)>>>0;
 if(b.opened===1)w[4]=1;
 w[5]=high(high(w[5],b.remixBest),b.remixStreak);w[6]=high(w[6],b.remixWins);
 if(uint(b.lastRemix)&&b.lastRemix!==w[seed]){w[seed]=b.lastRemix;mark(w,seedAt);}
 const ms=Math.round(b.total*1000);
 if(Number.isSafeInteger(ms)&&ms>readWide(w,7))putWide(w,7,ms);
 for(let k=0;k<mutable.length;k++){
  const value=b[mutable[k]],i=9+3*k;
  if(k===0?(!uint(value)||!value||value>missions):k===5?!uint(value):typeof value!=='boolean')continue;
  if(+value!==w[i]){w[i]=+value;mark(w,i+1);}
 }
 for(let n=1,i=first;n<=missions;n++,i+=5){
  const option=b.choices?.[n];
  award(w,i,0,b.wins?.[n]);
  if(b.intel?.[n]===1)w[i]=(w[i]|4)>>>0;
  if((option===1||option===2)&&option!==choice(w[i])){
   w[i]+=8*(option-choice(w[i]));
   decisions[i]=Math.max(Date.now(),(decisions[i]||0)+1);
  }
  w[i+1]=low(w[i+1],b.best?.[n]);w[i+2]=high(w[i+2],b.tries?.[n]);
  if(n<=routes){
   routeResult(w,i,false,b.primaryWins?.[n],b.primaryBest?.[n]);
   routeResult(w,i,true,b.routeWins?.[n],b.routeBest?.[n]);
  }
  if(n<=shifts)shiftResult(w,i,b.shiftWins?.[n],b.shiftBest?.[n]);
 }
 putChoices(w,decisions);
 addDays(w,b.daily);
 install(row,w);
}
// A returning player may already have played while storage was loading.
// Add this visit's new attempts/time once to the higher of the two prior
// totals, even if the backup and account answer in the opposite order.
function restore(row,src,words){
 const sum=digest(words);
 if(sum===src.sum)return;
 if(words[0]===legacy)words=upgrade(words);
 capture(row);
 const w=row.words;
 // A second tab can resume our newly-created checkpoint and send back
 // higher totals. Its snapshot already contains the start of this visit.
 const initial=!src.restored&&(!src.sent||words[1]!==w[1]||words[2]!==w[2]);
 if(!row.identity||src===row.account){
  w[1]=words[1];w[2]=words[2];row.identity=true;
 }
 const count=(i,value,other,max)=>{
  const prior=row.prior[i]||0;
  if(initial)row.prior[i]=Math.max(prior,other);
  return initial?Math.min(max,value+Math.max(0,other-prior)):Math.max(value,other);
 };
 w[3]=(w[3]|words[3])>>>0;w[4]|=words[4];w[5]=Math.max(w[5],words[5]);
 w[6]=count(6,w[6],words[6],limit);
 putWide(w,7,count(7,readWide(w,7),readWide(words,7),Number.MAX_SAFE_INTEGER));
 if(readWide(words,seedAt)>readWide(w,seedAt)){
  w[seed]=words[seed];putWide(w,seedAt,readWide(words,seedAt));
 }
 for(let i=9;i<first;i+=3){
  if(readWide(words,i+1)>readWide(w,i+1)){
   w[i]=words[i];w[i+1]=words[i+1];w[i+2]=words[i+2];
  }
 }
 const decisions=choiceDates(w),incoming=choiceDates(words);
 for(let n=1,i=first;i<dates;n++,i+=5){
  award(w,i,0,words[i]&3);
  w[i]=(w[i]|(words[i]&4))>>>0;
  if(choice(words[i])&&(!choice(w[i])||incoming[i]>decisions[i])){
   w[i]+=8*(choice(words[i])-choice(w[i]));decisions[i]=incoming[i];
  }
  w[i+1]=low(w[i+1],words[i+1]);w[i+2]=count(i+2,w[i+2],words[i+2],limit);
  if(n<=routes){
   routeResult(w,i,false,stars(words[i],5),words[i+3]);
   routeResult(w,i,true,stars(words[i],7),words[i+4]);
  }
  if(n<=shifts)shiftResult(w,i,stars(words[i],9),shiftTime(words,i));
 }
 putChoices(w,decisions);
 addDays(w,readDays(words));
 src.sum=sum;src.restored=true;row.keep=true;
 install(row,w);
}

const visits=new Map();
let active;
const player=()=>typeof me==='undefined'?null:me;
const building=()=>typeof room!=='undefined'&&!!room?.build;
function deviceKey(who){
 // Spawn guests belong to this browser. A signed-in user called "guest"
 // and the creator's separate build room each have their own history.
 const id=who?.guest===true?'guest':who?.name?'player.'+who.name:'';
 return id?'aftershock.deadAir.v1.'+(building()?'build.':'play.')+id:'';
}
function session(){
 const who=player(),key=deviceKey(who);
 let row=key&&visits.get(key);
 if(!row&&active&&active.build===building()&&!active.key&&
    (!active.owner||active.owner===who))row=active;
 if(!row){
  row={book:{ready:false,saved:false},build:building(),since:Date.now(),
   account:{sum:0},device:{sum:0},prior:{},keep:false};
  install(row,fresh());
 }
 // Spawn retains the mutable book and in-flight state on a live code edit.
 if(row.words[0]===legacy){row.words=upgrade(row.words);capture(row);}
 if(row.owner!==who){row.owner=who;row.account.card=null;}
 if(key&&!row.key){row.key=key;visits.set(key,row);}
 active=row;
 return row;
}
function current(row){
 return row===active&&row.owner===player()&&row.build===building()&&
  (!row.key||row.key===deviceKey(row.owner));
}
function status(row){
 const b=row.book,a=row.account,d=row.device,elapsed=Date.now()-row.since;
 // A missing or delayed service never holds the title screen indefinitely.
 if(a.sum||d.answered||elapsed>=1200||elapsed<0||
    ((a.available||typeof having!=='function')&&(!row.key||typeof storage==='undefined')))b.ready=true;
 b.saved=!!(row.keep&&(row.sum===a.sum||row.sum===d.sum));
 b.temporary=!(row.identity||a.sum||d.sum);
}
function privateCard(row){
 if(!row.owner)return null;
 for(const t of having('storyBook','player'))if(t.player===me&&t.storyBook)return t.storyBook;
 return null;
}
function syncAccount(row,force){
 const a=row.account,now=Date.now(),place=typeof room==='undefined'?'':room?.name;
 try{
  if(!force&&a.card&&a.available&&a.sum===a.card.sum&&place===a.place&&
     now<a.check&&now>=a.check-1000&&(!row.keep||a.sum===row.sum))return;
  a.available=false;
  const card=privateCard(row);
  a.card=card;a.place=place;a.check=now+1000;
  if(!card||!uint(card.sum)||card.data?.length!==size)return;
  const sum=card.sum;
  const w=Array.from(card.data);
  // If our own setter threw halfway through a write, recover only that
  // exact unfinished copy. A torn read from elsewhere must be left alone.
  const p=a.pending;
  const repair=p&&p.card===card&&(sum===p.before||sum===p.after)&&
   w.every((word,i)=>word===p.old[i]||word===p.next[i]);
  if(repair){
   a.sum=0;
  }else if(!sum){
   if(w.some(n=>n!==0))return;
   a.sum=0;
  }else{
   if(!valid(w,sum))return;
   restore(row,a,w);
  }
  a.available=true;
  if(!row.keep||a.sum===row.sum)return;
  // Only change differing words. A reader checks the seal before using
  // anything, even when the header arrives ahead of the payload.
  const data=card.data;
  a.sent=row.sum;
  a.pending={card,before:sum,after:row.sum,old:w,next:row.words};
  for(let i=0;i<size;i++)if(w[i]!==row.words[i])data[i]=row.words[i];
  card.sum=row.sum;
  if(card.sum===row.sum&&row.words.every((word,i)=>word===data[i])){
   a.sum=row.sum;a.pending=null;
  }else a.available=false;
 }catch{a.available=false;}
}
// One in-flight operation per player. Always read before overwriting a
// backup. A failed acknowledgement may have followed a successful write.
function syncDevice(row,force){
 const d=row.device;
 if(!row.key||!current(row)||typeof storage==='undefined')return;
 if(d.loaded&&(!row.keep||d.sum===row.sum))return;
 // A stalled read may be superseded. A write must finish in order.
 const now=Date.now(),wait=d.retry-now;
 if(d.busy&&(d.busy.writing||now>=d.busy.at&&now-d.busy.at<8000))return;
 if(!force&&wait>0&&wait<=3000)return;
 d.busy={at:now};
 backup(row,d,d.busy);
}
// The client may return a byte view even when the original write was a
// string. This format is numeric JSON only. Decode it without a DOM codec.
function textOf(raw){
 if(raw==null||typeof raw==='string')return raw;
 if(typeof ArrayBuffer!=='undefined'&&raw instanceof ArrayBuffer)raw=new Uint8Array(raw);
 if(!Number.isInteger(raw.length)||raw.length<0||raw.length>8192)return null;
 let text='';
 for(let i=0;i<raw.length;i++){
  const n=raw[i];
  if(!Number.isInteger(n)||n<0||n>127)return null;
  text+=String.fromCharCode(n);
 }
 return text;
}
async function backup(row,d,request){
 try{
  const received=await storage.read(row.key);
  const raw=textOf(received);
  if(received!=null&&raw==null)throw Error("Unsupported checkpoint");
  if(d.busy!==request)return;
  if(raw!=null&&raw!==''){
   if(typeof raw!=='string'||raw.length>8192)throw Error('Unknown checkpoint');
   const packet=JSON.parse(raw);
   if(!Array.isArray(packet)||packet.length!==size+1)throw Error('Unknown checkpoint');
   const sum=packet.pop();
   if(!valid(packet,sum))throw Error('Incomplete checkpoint');
   restore(row,d,packet);
  }else d.sum=0;
  d.loaded=true;d.answered=true;d.retry=0;
  status(row);
  while(current(row)&&row.keep&&d.sum!==row.sum){
   const sum=row.sum;
   request.writing=true;
   d.sent=sum;
   const raw=JSON.stringify([...row.words,sum]);
   if(await storage.write(row.key,raw)===false)throw Error('Checkpoint refused');
   d.sum=sum;
  }
 }catch{
  if(d.busy===request){d.loaded=false;d.retry=Date.now()+3000;d.answered=true;}
 }finally{
  if(d.busy===request){d.busy=null;status(row);}
 }
}
export function readBook(){
 const row=session();
 syncAccount(row,false);syncDevice(row,false);status(row);
 return row.book;
}
export function writeBook(book){
 const row=session();
 if(row.book!==book)return false;
 capture(row);row.keep=true;
 syncAccount(row,true);syncDevice(row,true);status(row);
 return book.saved;
}
