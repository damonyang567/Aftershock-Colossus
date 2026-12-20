// The player visits the newsletter themselves. We neither receive a
// subscriber identity nor infer a subscription from returning to play.
import {saveUnlocked,privateGift} from './giftProfile.js';
import {giftRecord} from './arsenal.js';
import {markGift,finishCounts} from './giftSteps.js';
export const liveVisit=true;
export const offerEnabled=()=>liveVisit||!!(room.build&&me?.builds);
export const newsletterLink='https://somethingbig.ai/?utm_source=spawn&utm_medium=game&utm_campaign=aftershock&utm_content=nuke_launcher&utm_term=copy45';
const required=45000;
let ticket=null;
// Spawn continues fixed simulation ticks in some hidden tabs. Sample
// the device's rendering clock instead so a suspended tab leaves a gap.
let frameAt=0,front=true;
if(typeof on==='function')on('frame',()=>{
 if(ticket?.start||ticket?.wait){
  frameAt=Date.now();front=focused();
 }else frameAt=0;
});
function clock(){return frameAt||Date.now();}
function atFront(){return frameAt?front:focused();}
function focused(){
 try{if(typeof document!=='undefined'&&typeof document.hasFocus==='function')return document.hasFocus()!==false;}catch{}
 return true;
}
function persist(t,now){
 let record;
 try{record=privateGift(me)?.blastGift;}catch{}
 if(!record)return false;
 const active=t.start&&!t.won;
 try{
  record.copiedAt=active?Math.floor(t.start/1000):0;
  record.lastHere=active?Math.ceil((t.left||now)/1000):0;
  record.awayMs=active?Math.max(0,Math.min(44999,Math.floor(t.bank))):0;
  return true;
 }catch{return false;}
}
function keep(t,now){
 t.writeAt=now;
 t.dirty=!persist(t,now);
 if(!t.key)return;
 try{
  // One local timestamp checkpoint, the elapsed time away. Never
  // copy clipboard contents back or store anything on the newsletter.
  const raw=!t.start||t.won?'':JSON.stringify([t.start,t.left||now,t.bank]);
  storage.write(t.key,raw)?.catch(()=>{});
 }catch{}
}
function session(){
 if(!me)return null;
 if(ticket?.player===me&&ticket.build===!!room.build)return ticket;
 const id=me.guest?'guest':me.name;
 const t=ticket={player:me,build:!!room.build,key:id?(room.build?'aftershock.preview45.v2.':'aftershock.copy45.v1.')+String(id):'',
  start:0,last:0,left:0,bank:0,won:false,writeAt:0,pressed:0,wait:false,failed:false,
  seq:0,early:false,quiet:0,ready:false,profileRead:false,dirty:false};
 if(t.key){
  try{storage.read(t.key).then(raw=>{
   if(ticket!==t||!raw||t.start||t.won||t.wait||t.seq)return;
   try{
    const [start,last,bank]=JSON.parse(raw),now=Date.now();
    if(!Number.isFinite(start)||!Number.isFinite(last)||!Number.isFinite(bank)||bank<0||bank>=required||
       !start||start>last||last>now+1500)return;
    t.start=start;t.last=last;t.bank=bank;t.early=bank>0;t.quiet=last;
   }catch{}
  },()=>{});}catch{}
 }
 return t;
}
export function copySignup(){
 if(!offerEnabled()||!me||giftRecord()?.unlocked)return;
 const t=session();
 if(!t||t.won||t.wait)return;
 const now=clock(),seq=++t.seq;
 t.wait=true;t.pressed=now;t.failed=false;
 markGift(16);
 function done(ok){
  if(ticket!==t||me!==t.player||!!room.build!==t.build||t.seq!==seq||!t.wait)return;
  t.wait=false;t.failed=!ok;
  if(!ok){markGift(32);return;}
  markGift(2);
  if(t.start)return;
  t.start=t.last=t.quiet=now;t.bank=0;t.early=false;t.left=0;t.ready=false;
  keep(t,now);
 }
 try{
  const result=navigator.clipboard.writeText(newsletterLink);
  if(result&&typeof result.then==='function')result.then(ok=>done(ok!==false),()=>done(false));
  else done(result===true);
 }catch{done(false);}
}
function restoreVisit(t){
 if(t.profileRead||t.start||t.won||t.wait||t.seq)return;
 let g;
 try{g=privateGift(me)?.blastGift;}catch{}
 if(!g)return;
 t.profileRead=true;
 if(g.unlocked||!g.copiedAt||!g.lastHere)return;
 const last=g.lastHere*1000;
 if(last<g.copiedAt*1000||last>clock()+3000||g.awayMs>=required)return;
 t.start=g.copiedAt*1000;t.last=t.quiet=last;
 t.bank=g.awayMs||0;t.early=t.bank>0;
}
function grant(t,now){
 if(t.won)return;
 if(!t.build&&!saveUnlocked(me))return;
 t.won=true;t.start=0;t.left=0;t.wait=false;t.failed=false;t.seq++;
 keep(t,now);markGift(4);
}
export function claimVisit(){
 const t=session();
 if(!t||!t.start||!t.ready||t.won||!offerEnabled())return;
 // Some hosts deliver uninterrupted frames and keep reporting focus
 // across a tab switch. A player must explicitly claim on return here.
 markGift(256);grant(t,clock());
}
export function visitProgress(playing=false){
 finishCounts();
 if(!offerEnabled()||!me)return;
 const t=session();
 if(!t)return;
 if(t.dirty)t.dirty=!persist(t,t.writeAt);
 if(t.won)return;
 if(!t.profileRead)restoreVisit(t);
 if(!t.wait&&!t.start)return;
 const now=clock();
 if(t.wait&&now-t.pressed>10000){t.wait=false;t.failed=true;t.seq++;markGift(32);}
 if(!t.start)return;
 if(now<t.start-3000){
  t.start=t.bank=t.left=0;t.early=t.ready=false;keep(t,now);return;
 }
 // A foreground game, movement, and menu activity do not advance
 // the manual fallback. An observed return always takes precedence.
 if(!playing&&!t.ready&&now-t.quiet>=required-t.bank)t.ready=true;
 if(!atFront()){
  if(!t.left){t.left=t.last||now;keep(t,now);}
  return;
 }
 // A phone can freeze the game before the first blurred frame. In that
 // case there is a gap in the game clock samples, even on a fresh load.
 const delta=Math.max(0,now-(t.left||t.last||now));
 const away=t.left||delta>=10000;
 if(!t.ready&&!away&&(playing||pointer.down||pointer.buttons||pointer.wheel||pointer.dx||pointer.dy))t.quiet=now;
 t.last=now;t.left=0;
 if(away&&delta>=500){
  t.bank+=delta;markGift(64);
  if(t.bank>=required){grant(t,now);return;}
  t.early=true;t.quiet=now;t.ready=false;markGift(128);keep(t,now);
 }else if(now-t.writeAt>=5000)keep(t,now);
}
export function visitState(){
 visitProgress();
 const t=session();
 if(!t)return 'idle';
 if(t.won||giftRecord()?.unlocked)return 'unlocked';
 if(t.wait)return 'copying';
 if(t.ready&&t.start)return 'ready';
 if(t.failed)return 'failed';
 if(t.start)return t.early?'early':'copied';
 return 'idle';
}
export function secondsLeft(){return Math.max(1,Math.ceil((required-(ticket?.bank||0))/1000));}
