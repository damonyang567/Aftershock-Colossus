// The change feed acknowledges the local write, not receipt by every
// player. Advertise recent action identities in rotation independently
// of the last aimed payload. A peer never infers a shot from a notice.
// Only the originator can fill a hole, with the full original record.
export const receiptSpan=276;
const age=receiptSpan,slots=24;
function signature(owner,tick,tool,seed){
 const high=Math.imul(owner^tick,0x85ebca77);
 return (Math.imul(high^seed,16777619)^Math.imul(tool+1,0x9e3779b1))>>>0||1;
}
export class Receipts{
 constructor(){this.out=[];this.lost=new Map();this.next=0;this.round=0;this.query=0;this.frequent=0;this.priority=0;}
 remember(a){
  // The reset barrier, start clock and high-rate steering inputs have
  // separate ordering. Keep discrete strikes addressable after the
  // ordinary room log confirms them on the shooter's own machine.
  if(a.tool===250||a.tool===20||a.tool===11||a.tool===22)return;
  this.out.push({a:{...a},stamp:signature(a.owner,a.tick,a.tool,a.seed),tries:0,next:0});
  if(this.out.length>slots)this.out.shift();
  this.frequent=2;
 }
 cut(epoch){
  this.out=this.out.filter(p=>p.a.tick>epoch);
  for(const [k,p]of this.lost)if(p.tick<=epoch)this.lost.delete(k);
  this.next=0;this.query=0;
 }
 read(q,clock,book,send,protect=false){
  // An expired lease cannot acknowledge or request a shot.
  if(!q?.owner)return;
  const owner=q.owner,tick=q.noteAt,tool=q.noteTool,seed=q.noteSeed;
  if(tick&&tick>book.epoch&&tick<=clock+42&&tick>=clock-age&&q.noteCheck===signature(owner,tick,tool,seed)){
   const key=tick+"/"+owner+"/"+tool+"/"+seed;
   if(!book.buffer.has(key)&&!this.lost.has(key)&&this.lost.size<48){
    // Leave five turns for the other copies. After a slow first leg
    // the request and its answer can consume most of the 54-turn
    // recovery window. Only align the first check while it can help.
    const prompt=protect&&tool===0&&clock-tick>=14&&clock+5<tick+54;
    this.lost.set(key,{owner,tick,tool,seed,next:clock+5,prompt});
   }
  }
  // Requests carry no position or direction. Match all the fields
  // against our own retained copy. Never act on another player's data.
  if(!q.askFrom||!q.askAt||q.askAt<=book.epoch||q.askAt<clock-age||q.askAt>clock+42)return;
  for(const p of this.out){
   const a=p.a;
   if(a.owner!==q.askFrom||a.tick!==q.askAt||a.seed!==q.askSeed||a.tool!==q.askTool||
      p.stamp!==q.askCheck||clock<p.next||p.tries>=3)continue;
   p.next=clock+24;p.tries++;
   send({...a});break;
  }
 }
 publish(seat,clock,book){
  if(!seat?.owner)return;
  if(clock>=this.next){
   this.next=clock+5;
   while(this.out.length&&this.out[0].a.tick<clock-age)this.out.shift();
   if(this.out.length){
    // A rapid succession of new notices must never starve an
    // older shot whose original packet was dropped.
    const hot=this.frequent&&this.priority<2;
    const p=this.out[hot?this.out.length-1:this.round++%this.out.length];
    if(hot){this.frequent--;this.priority++;}else this.priority=0;
    const a=p.a;
    if(seat.owner===a.owner&&(seat.noteCheck!==p.stamp||seat.noteSeed!==a.seed||seat.noteAt!==a.tick||seat.noteTool!==a.tool)){
     seat.noteAt=a.tick;seat.noteSeed=a.seed;seat.noteTool=a.tool;seat.noteCheck=p.stamp;
    }
   }else if(seat.noteCheck)seat.noteCheck=0;
  }
  if(clock<this.query)return;
  this.query=clock+5;
  let candidate,wake=this.query;
  for(const [k,p]of this.lost){
   if(p.tick<=book.epoch||p.tick<clock-age||book.buffer.has(k)){this.lost.delete(k);continue;}
   if(p.prompt&&p.next>clock&&p.next<wake)wake=p.next;
   if(p.next<=clock&&(!candidate||p.next<candidate.next))candidate=p;
  }
  if(candidate){
   const p=candidate;p.prompt=false;p.next=clock+10;
   seat.askFrom=p.owner;seat.askAt=p.tick;seat.askSeed=p.seed;seat.askTool=p.tool;
   seat.askCheck=signature(p.owner,p.tick,p.tool,p.seed);
  }else if(this.lost.size){
   // Only an empty scan may wake early. Actual requests remain at
   // least five turns apart. A copy delivered meanwhile cancels it.
   this.query=wake;
  }else if(seat.askAt){
   seat.askAt=0;seat.askCheck=0;seat.askFrom=0;
  }
 }
}
