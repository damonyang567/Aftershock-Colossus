import {exchangeBank} from './solid/shelf-play.js';
import {TILES} from './solid/wire.js';
import {state as s,say} from './state.js';
// A dense update starts a new image. Smaller updates replace rows in
// that image, leaving the previous words in the same message. Playback
// exchanges them again in either direction. A slot written twice in a
// batch is undone in reverse order, just like a series of page edits.
function exchange(image,rows,back){
 if(rows[1]===0xffffffff){exchangeBank(image,rows,back);return;}
 const step=back?-4:4;
 for(let i=back?rows.length-4:1;i>0&&i<rows.length;i+=step){
  const j=rows[i]*3;
  const a=image[j],b=image[j+1],c=image[j+2];
  image[j]=rows[i+1];image[j+1]=rows[i+2];image[j+2]=rows[i+3];
  rows[i+1]=a;rows[i+2]=b;rows[i+3]=c;
 }
}
// The rows of the pools that the GPU has not been told of.
export const wet={rows:new Uint8Array(TILES),first:Infinity,last:-1,
 mark(i,j){this.rows.fill(1,i,j);this.first=Math.min(this.first,i);this.last=Math.max(this.last,j-1);}};
// Each tile that changed trades its eight numbers with the image. A tile
// is in a step's list once, so both directions read it alike.
function exchangePools(image,rows){
 for(let i=1;i<rows.length;i+=9){
  const at=rows[i]*8;
  for(let k=0;k<8;k++){const was=image[at+k];image[at+k]=rows[i+1+k];rows[i+1+k]=was;}
  wet.mark(rows[i],rows[i]+1);
 }
}
function moveImages(data,back){
 if(data.poolsEdit)exchangePools(data.pools,data.poolsEdit);
 if(data.gravelEdit)exchange(data.gravel,data.gravelEdit,back);
 if(data.bankEdit)exchange(data.bank,data.bankEdit,back);
}
// Only the current frame and its interpolation partner are displayed.
// Other frames hold a view of the same image with their original length.
// Changes give consumers a new view, unchanged images retain identity.
function appendImage(frames,data,key,rows){
 if(data[key]){if(key==='pools')wet.mark(0,data[key].length/8);return data[key].buffer.byteLength;}
 const last=frames[frames.length-1],prior=last&&last.now[key];
 if(!rows){if(prior)data[key]=prior;return 0;}
 const Type=key==='pools'?Float32Array:Uint32Array;
 // A first edit of an empty layer has no backing store yet.
 const n=rows[0],old=prior?.buffer||new Type(0).buffer;
 let buffer=old;
 if(n*4>old.byteLength){
  // Grow infrequently. Rebind the views so an old capacity is never
  // retained by all the frames that used it.
  const grown=new Type(n+(n>>>3));
  // A shorter frame can still have a longer predecessor in this take.
  // Preserve those hidden words as well, for the trip back across it.
  grown.set(new Type(old));buffer=grown.buffer;
  let prev=null,view=null;
  for(let i=frames.length-1;i>=0;i--){
   const now=frames[i].now,v=now[key];
   if(!v||v.buffer!==old)break;
   if(v!==prev){prev=v;view=new Type(buffer,0,v.length);}
   now[key]=view;
  }
 }
 data[key]=new Type(buffer,0,n);
 if(key==='pools')exchangePools(data[key],rows);
 else exchange(data[key],rows,false);
 return buffer.byteLength-old.byteLength;
}
function retired(a,b){
 return a&&a.buffer!==b?.buffer?a.buffer.byteLength:0;
}
// No physics step, network edit, or destructible object is rewound.
// A phone ends a page that holds too much, so its replay is the last
// seconds that fit in less.
const room=()=>pointer.touch?24000000:102000000;
export class Film{
 // 'forget' is told each page of the city that no frame shows any more,
 // and 'done' each picture that the replay has let go and nothing shows.
 constructor(forget,done){
  this.forget=forget;this.done=done;
  this.frames=[];this.size=0;this.cursor=0;this.seconds=0;this.position=0;
  this.savedFly=false;this.active=false;
 }
 clear(){
  for(const f of this.frames)this.drop(f);
  this.frames.length=0;this.size=this.seconds=this.position=this.cursor=0;
  this.ahead=this.look=this.spare=null;
  if(this.active){this.active=false;s.fly=this.savedFly;s.playing=0;}
 }
 append(data,pages){
  if(data.boot||data.caught||data.resetTick>s.resetTick)this.clear();
  const last=this.frames[this.frames.length-1];
  const before=[];
  let cost=data.block.byteLength+data.effects.length*96+256;
  for(const e of data.effects)if(e.dust)cost+=e.dust.byteLength;
  const bank=appendImage(this.frames,data,'bank',data.bankEdit);
  const gravel=appendImage(this.frames,data,'gravel',data.gravelEdit);
  const pools=appendImage(this.frames,data,'pools',data.poolsEdit);
  cost+=(data.bankEdit?.byteLength||0)+(data.gravelEdit?.byteLength||0)+(data.poolsEdit?.byteLength||0);
  if(data.water)cost+=data.water.byteLength;else if(last)data.water=last.now.water;
  if(data.fallout)cost+=data.fallout.byteLength;else if(last)data.fallout=last.now.fallout;
  if(data.supports)cost+=data.supports.byteLength;else if(last)data.supports=last.now.supports;
  if(last){
   for(const p of data.patches){
    const old=pages.get(p.id)||{id:p.id,data:null,n:0};
    before.push(old);cost+=(old.data?.byteLength||0)+(p.data?.byteLength||0)+(old.skin?.size||0)+(old.fitted?.size||0)+(p.skin?.size||0);
   }
   this.seconds+=Math.min(.28,Math.max(1/120,(data.tick-last.time)/60));
  }
  for(const p of before)p.filmed=(p.filmed||0)+1;
  for(const p of data.patches)p.filmed=(p.filmed||0)+1;
  this.frames.push({time:data.tick,at:this.seconds,now:data,before:{patches:before},cost});
  this.size+=cost+bank+gravel+pools;
  while(this.frames.length>2&&(this.size>room()||this.seconds-this.frames[0].at>11||this.frames.length>530)){
   const old=this.frames.shift(),a=old.now,b=this.frames[0].now;
   this.drop(old);
   if(this.frames.length>8)this.done(a);
   this.size-=old.cost+retired(a.gravel,b.gravel)+retired(a.bank,b.bank)+retired(a.pools,b.pools);
  }
 }
 drop({now,before}){
  for(const list of [now.patches,before.patches])for(const p of list)if(!--p.filmed)this.forget(p);
 }
 // Playback alone needs two adjacent states at once. Materialize the
 // next state lazily without touching the displayed image or the undo log.
 preview(next){
  const rows=next.gravelEdit;
  if(!rows)return next.gravel;
  if(this.ahead===next)return this.look;
  const n=next.gravel.length;
  if(!this.spare||n>this.spare.length)this.spare=new Uint32Array(n+(n>>>3));
  const out=this.spare;out.set(next.gravel);
  for(let i=1;i<rows.length;i+=4){
   const j=rows[i]*3;out[j]=rows[i+1];out[j+1]=rows[i+2];out[j+2]=rows[i+3];
  }
  this.ahead=next;this.look=out.subarray(0,n);
  return this.look;
 }
 start(){
  if(this.frames.length<4){say("Fire a shot to record a replay");return;}
  this.active=true;this.savedFly=s.fly;s.fly=true;
  this.cursor=this.frames.length-1;this.position=this.seconds;
  this.direction=-1;s.playing=-1;s.flashReset++;s.help=false;
 }
 step(dt,geometry,read,skip){
  const frames=this.frames,last=frames.length-1,begin=frames[0].at;
  const end=frames[last].at;this.position+=dt*(this.direction<0?-3.84:.58);
  if(skip){this.position=end;this.direction=1;}
  if(this.position<=begin){this.position=begin;this.direction=1;s.playing=1;}
  while(this.cursor>0&&frames[this.cursor].at>this.position){
   const current=frames[this.cursor--];moveImages(current.now,true);geometry(current.before);
  }
  while(this.cursor<last&&frames[this.cursor+1].at<=this.position){
   const next=frames[++this.cursor];moveImages(next.now,false);geometry(next.now);
   if(!skip&&next.now.effects.length)s.effects.push(...next.now.effects);
  }
  read(frames[this.cursor].now);
  s.progress=(this.position-begin)/Math.max(.01,end-begin);
  if(this.position>=end&&this.direction>0){
   this.ahead=null;this.active=false;s.playing=0;s.fly=this.savedFly;s.flashReset++;
  }
 }
}
