// The blocks of every skin that is drawn (inlay.js), as the GPU has them.
// One row says how many there are. Behind it stand those of the level that
// the eye takes of each skin, then those of the one that the sun and the
// mirrors take, each list in a room of one length, and last the numbers of
// the runs that the sun draws instead. The lists have no order: a skin that
// comes takes the places of one that went, and the last blocks close what is
// left open. So a shot sends the blocks that it changed and no other,
// however many skins stand.
const words=8;
// A write costs about what a thousand bytes in it cost: so few clean blocks
// go along with their two neighbours.
const gap=32;
class List{
 constructor(room){
  this.n=0;this.seat=[];this.nth=[];this.free=[];
  this.words=new Uint32Array(room*words);this.stale=new Uint8Array(room);this.clean();
 }
 clean(){this.first=Infinity;this.last=-1;}
 grow(room){
  const old=this.words;
  this.words=new Uint32Array(room*words);this.words.set(old);
  this.stale=new Uint8Array(room).fill(1,0,this.n);this.first=0;this.last=this.n-1;
 }
 touch(at){
  this.stale[at]=1;
  if(at<this.first)this.first=at;
  if(at>this.last)this.last=at;
 }
 leave(seat){
  for(const at of seat.at){this.seat[at]=null;this.free.push(at);}
  seat.at.length=0;seat.blocks=null;
 }
 // How many places a seat needs past those that stand free.
 more(n){return this.n+Math.max(0,n-this.free.length);}
 take(seat,blocks,first,body){
  if(seat.blocks!==blocks){
   for(let i=0,n=blocks.length/words;i<n;i++){
    const at=this.free.length?this.free.pop():this.n++;
    this.seat[at]=seat;this.nth[at]=i;seat.at.push(at);
   }
  }else if(seat.first===first&&seat.body===body)return;
  seat.blocks=blocks;seat.first=first;seat.body=body;
  const to=this.words;
  for(let i=0,q=0;i<seat.at.length;i++){
   const at=seat.at[i];
   for(let p=at*words,end=p+words;p<end;)to[p++]=blocks[q++];
   to[at*words+3]+=first;to[at*words+7]=body;this.touch(at);
  }
 }
 close(){
  const {free,seat}=this;
  if(!free.length)return;
  free.sort((a,b)=>a-b);
  for(let k=0;k<free.length;){
   if(seat[this.n-1]===null){this.n--;continue;}
   const to=free[k++];
   if(to>=this.n)break;
   const from=--this.n,holder=seat[from],i=this.nth[from];
   seat[to]=holder;this.nth[to]=i;holder.at[i]=to;
   this.words.copyWithin(to*words,from*words,(from+1)*words);this.touch(to);
  }
  seat.length=this.nth.length=this.n;free.length=0;
 }
 send(table,base){
  const {stale}=this,end=Math.min(this.last+1,this.n);
  for(let a=this.first;a<end;){
   let b=a+1;
   for(let k=b;k<end&&k-b<=gap;k++)if(stale[k])b=k+1;
   gpu.writeBuffer(table,(base+a)*words,(b-a)*words,this.words.slice(a*words,b*words));
   for(a=b;a<end&&!stale[a];)a++;
  }
  if(this.last>=0)stale.fill(0,this.first,this.last+1);
  this.clean();
 }
}
export class SkinBlocks{
 constructor(table){
  this.table=table;this.turn=0;this.room=1024;this.seats=new Map();
  this.lists=[new List(this.room),new List(this.room)];
  this.casts=new Uint32Array(64);this.counts=[0,0,0];this.told='';
 }
 // 'skins' are those that stand now: in 'taken' which of its levels the eye
 // and the sun take, in 'cast' the pages of its runs where the sun draws them.
 lay(skins,span){
  const {lists,seats}=this,turn=++this.turn;
  for(const row of skins.values()){
   let seat=seats.get(row);
   if(!seat)seats.set(row,seat={turn,kinds:lists.map(()=>({at:[],blocks:null,first:0,body:0}))});
   seat.turn=turn;
   for(let kind=0;kind<2;kind++){
    const held=seat.kinds[kind];
    if(held.blocks&&held.blocks!==row.levels[row.taken[kind]].blocks)lists[kind].leave(held);
   }
  }
  for(const [row,seat] of seats)if(seat.turn!==turn){
   for(let kind=0;kind<2;kind++)lists[kind].leave(seat.kinds[kind]);
   seats.delete(row);
  }
  let casts=0,first=Infinity,last=-1,grown=false;
  for(const row of skins.values()){
   const {kinds}=seats.get(row);
   for(let kind=0;kind<2;kind++){
    const level=row.levels[row.taken[kind]],list=lists[kind];
    const need=kinds[kind].blocks?0:list.more(level.blocks.length/words);
    if(need>this.room){
     while(this.room<need)this.room*=2;
     for(const each of lists)each.grow(this.room);
     grown=true;
    }
    list.take(kinds[kind],level.blocks,level.base*256+level.points,kind&&row.cast?row.body|2147483648:row.body);
   }
   if(row.cast)for(const page of row.cast){
    if(casts===this.casts.length){const old=this.casts;this.casts=new Uint32Array(casts*2);this.casts.set(old);}
    const run=page*span;
    if(this.casts[casts]!==run){this.casts[casts]=run;if(casts<first)first=casts;last=casts;}
    casts++;
   }
  }
  for(let kind=0;kind<2;kind++){lists[kind].close();lists[kind].send(this.table,1+kind*this.room);}
  // The shader reads them four at a time. A longer table has none of them
  // yet, nor any that stood behind these before.
  if(grown){first=0;last=casts-1;this.casts.fill(4294967295,casts);}
  if(last>=first){
   const a=first&~3,b=Math.ceil((last+1)/4)*4;
   gpu.writeBuffer(this.table,(1+2*this.room)*words+a,b-a,this.casts.slice(a,b));
  }
  this.counts=[lists[0].n,lists[1].n,casts];
  const told=this.counts.concat(this.room).join();
  if(told!==this.told){
   this.told=told;
   gpu.writeBuffer(this.table,0,words,Uint32Array.of(...this.counts,this.room,0,0,0,0));
  }
  return this.counts;
 }
}
