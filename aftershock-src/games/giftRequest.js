import {saveUnlocked,privateGift} from './giftProfile.js';
import {giftRecord} from './arsenal.js';
import {directSignup} from './giftAccess.js';
import {markGift,finishCounts} from './giftSteps.js';
// This offer is optional. Do not forward a draft on blur, navigation,
// paste, closing the panel, or a controller press on another menu.
export function address(raw){
 const email=String(raw||'').trim().toLowerCase();
 if(email.length>254||!email||email.includes('..')||!/^[a-z0-9!#$%&'*+/=?^_`{|}~.-]{1,64}@[a-z0-9.-]+\.[a-z]{2,63}$/.test(email))return '';
 const [name,domain]=email.split('@');
 if(name[0]==='.'||name.endsWith('.')||domain.split('.').some(bit=>!bit||bit.length>63||bit[0]==='-'||bit.endsWith('-')))return '';
 return email;
}
let detail='';
export function giftDetail(){return detail||'No reply from newsletter';}
let ticket=null,writer,testing=false,until=0,cool=0,state='idle';
let retryAt=0,retried=false,checked=null;
function start(q,email){
 q.status=0;q.ok=false;q.accepted=false;q.test=false;q.error='';q.wire=email;q.done=false;
}
// A room can change after Enter and before the reply. Resume only
// the private in-flight request. Never create a new one on reconnect.
function restore(){
 if(!me||room.build||checked===me||!directSignup())return;
 let row;
 try{row=privateGift(me);}catch{return;}
 if(!row?.giftMail)return;
 checked=me;
 if(!row.giftMail.wire)return;
 ticket=row;testing=false;writer=me;state='sending';
 until=Date.now()+20000;retried=true;retryAt=0;
}
function submission(){return testing?ticket?.giftProbe:ticket?.giftMail;}
function release(){
 if(ticket){
  try{const q=submission();q.wire='';q.done=true;}catch{}
  ticket=null;retryAt=0;
 }
}
export function sendGift(raw){
 const email=address(raw),now=Date.now();
 giftProgress();
 if(ticket)return 'sending';
 if(!email)return 'invalid';
 if(!directSignup())return 'unavailable';
 const gift=giftRecord();
 if(!gift)return 'wait';
 if(gift.unlocked)return 'unlocked';
 if(writer===me&&now<cool)return 'slow';
 // The private build can exercise the send/reject path with a reserved
 // test domain. Never submit a real reader from a development room.
 if(room.build&&!email.endsWith('.test'))return 'dev';
 if(!room.build&&/(\.(test|example|invalid|localhost)|@example\.(org|com|net))$/.test(email))return 'invalid';
 retried=false;retryAt=0;
 testing=!!room.build;writer=me;until=now+20000;cool=now+2800;
 try{
  ticket=privateGift(me);
  if(!submission()){detail='Private signup still loading';ticket=null;return state='unavailable';}
  start(submission(),email);
 }catch{release();detail='Could not start signup';return state='unavailable';}
 markGift(2);
 return state='sending';
}
export function giftProgress(){
 finishCounts();
 if(!ticket)restore();
 if(!ticket)return;
 if(writer!==me||testing!==!!room.build){release();state='idle';return;}
 let row;
 try{row=submission();}catch{}
 const now=Date.now();
 if(!row?.done&&now<until)return;
 // The publisher allows a single retry for a transient 502. Never
 // repeat a refusal, a rate limit, a timeout, or a request after reload.
 if(row?.done&&row.status===502&&!row.error&&row.wire&&!retried&&now<until){
  if(!retryAt)retryAt=now+1200;
  if(now<retryAt)return;
  retried=true;
  try{start(row,row.wire);return;}catch{}
 }
 const code=row?.status||0,passed=row?.done&&!row.error&&(code===200||code===202)&&row.ok===true&&row.accepted===true&&!!row.test===testing;
 const gift=giftRecord(),blocked=row?.error==='blocked';
 if(testing)detail='Test · '+(code||0)+(row?.error?' · '+String(row.error).slice(0,18):!row?.done?' · no reply':row?.ok?' · ok without test':' · not accepted');
 release();
 if(passed&&gift){
  if(!testing){saveUnlocked(writer);markGift(4);}
  state='unlocked';
 }else{
  state=blocked?'blocked':testing?'unavailable':code===400||code===422?'invalid':code===429?'slow':'unavailable';
  markGift(32);
 }
}
export function giftState(){
 giftProgress();
 return giftRecord()?.unlocked?'unlocked':writer===me&&testing===!!room.build?state:'idle';
}
export function clearGiftStatus(){
 if(!ticket)state='idle';
}
