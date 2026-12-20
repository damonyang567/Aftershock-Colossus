import {phoneLayout} from "./deviceLayout.js";
// A completed immutable read wins even if a slower copy was requested.
// Time on a phone can jump after a suspended frame. Do not let that jump
// duplicate the whole street queue while actual replies keep arriving.
let lastReply=-Infinity,nextProbe=-Infinity;
let quietWindow=3000;
const mobileReplies=[];
// On a cold desktop, the large road, building and picture reads all
// share one connection. Count successful original replies across them
// until the first scene is assembled. Other views keep their own timers.
let atDesktopEntry=false,entryAge=0,lastEntryReply=-Infinity;
export function desktopEntryReads(dt,active){
 atDesktopEntry=active;
 if(active)entryAge+=Math.max(0,dt);
 else lastEntryReply=-Infinity;
}
export function delivery(){
 return {
  due:0,delay:15,pending:0,closed:false,handheld:false,retried:false,
  get next(){
   if(this.closed)return Infinity;
   // Only postpone the first duplicate. A quiet line still retries at
   // 15 seconds. Even uninterrupted traffic can delay it by at most 30.
   if(atDesktopEntry&&!this.handheld&&!this.retried&&this.pending===1&&
      entryAge<this.entryLimit&&entryAge-lastEntryReply<10)return Infinity;
   if(this.handheld&&this.pending){
    const now=performance.now();
    // A fresh reply means the connection is still moving. Wait briefly
    // for queued files too, with a ceiling so a lost read always retries.
    if(now<this.after||now<nextProbe||
       now<this.grace&&now-lastReply<quietWindow)return Infinity;
   }
   return this.due;
  },
  set next(value){this.due=value;this.entryLimit=0}
 };
}
export function begin(request,t){
 if(request.closed)return;
 if(request.pending)request.retried=true;
 request.handheld=request.handheld||phoneLayout();
 if(request.handheld){
  const now=performance.now();
  if(request.pending)nextProbe=now+750;
  // Match the retry clock to wall time too. A resumed or accelerated
  // simulation cannot turn fifteen seconds into a burst of copies.
  const wait=request.delay*1000;
  request.after=now+wait;
  // At launch the phone may have dozens of immutable reads queued.
  // Do not submit that queue twice while fresh replies are arriving.
  // A truly silent connection still gets a replacement read.
  request.grace=now+wait+180000;
 }
 request.next=t+request.delay;
 if(!request.pending&&!request.handheld)request.entryLimit=entryAge+45;
 request.delay=Math.min(60,request.delay*2);
 request.pending++;
}
export function arrived(request){
 if(request.closed)return false;
 // A failed original can leave a replacement as the only pending read.
 // Its reply still wins, but must not put other missing cast files on hold.
 const original=!request.retried&&request.pending===1;
 if(atDesktopEntry&&!request.handheld&&original)lastEntryReply=entryAge;
 if(request.handheld&&original){
  const now=performance.now();
  if(now-lastReply>60000)mobileReplies.length=0;
  lastReply=now;
  // A fast connection can deliver many replies in one retry interval.
  // Keep the short pause on that path. If the connection delivers
  // only a few files in that interval, wait for two intervals of silence.
  // Modules and images from one bundle can settle together.
  // Count that burst once so it cannot masquerade as a fast link.
  if(!mobileReplies.length||now-mobileReplies[mobileReplies.length-1]>=500)mobileReplies.push(now);
  if(mobileReplies.length>8)mobileReplies.shift();
  quietWindow=mobileReplies.length===8&&now-mobileReplies[0]<12000?5000:30000;
 }
 request.closed=true;
 return true;
}
export function failed(request){
 if(request.closed||--request.pending>0)return false;
 request.closed=true;
 return true;
}
