// A city is some seven thousand parts of three hundred thousand spans, and a
// round touches few of them. Kept as arrays and objects they weigh more on a
// phone than everything else the solver holds, so each part lies in a table:
// six bounds a span, and the number of the rest of it, of which there are a
// few thousand kinds. A part's own arrays are made at its first reader and
// stay while it is read; a reader that keeps nothing borrows them. Some
// seconds after the last one Space.settle puts the part back.
const alike=(a,t)=>{
 if(a.length!==t.length+6)return false;
 for(let i=0;i<t.length;i++){
  const v=a[i+6];
  if(v!==t[i]||v===undefined&&(i+6 in a)!==(i in t))return false;
 }
 return true;
};
const kind=(a,known,kinds)=>{
 let key=a[6];
 for(let i=7;i<11;i++)key=key*61+(+a[i]||0);
 let like=known.get(key);
 if(!like)known.set(key,like=[]);
 for(const j of like)if(alike(a,kinds[j]))return j;
 const j=kinds.push(a.slice(6))-1;like.push(j);return j;
};
export class Part{
 constructor(id,kind,runs,seat,data,opt,base){
  this.id=id;this.kind=kind;this.seat=seat;this.bounds=data.bounds;this.data=data;this.loose=false;this.frame=null;
  this.strength=opt.strength||9.4e6;this.tag=opt.tag||'';this.bay=opt.bay??-1;this.anchor=opt.anchor||null;
  this.pinned=!!opt.pinned;this.role=opt.role||0;this.base=opt.base??base;
  this.own=runs;this.items=null;this.whole=false;this.table=null;this.from=0;this.size=0;this.idle=0;
  this.paved=this.face=null;
 }
 get runs(){this.idle=0;return this.own||this.open();}
 set runs(v){this.own=v;this.idle=0;}
 open(){
  const own=this.own=this.table.open(this,[]);
  if(this.face)this.face.runs=own;
  return own;
 }
 // Of a road: the mask of its open faces, good for one list of its spans, and
 // the chart of its items, whose cells hold their orders while it is put back.
 // Who only asks whether it has one reads `face` or `paved`.
 get frontier(){if(this.face&&!this.own)this.open();return this.face;}
 set frontier(q){this.face=q;}
 get pavement(){
  const q=this.paved;
  if(q?.laid){this.runs;const v=this.slots;for(const c of q.used)c.old=Array.from(c.old,i=>v[i]);q.laid=false;}
  return q;
 }
 set pavement(q){this.paved=q;}
 // Whether its chart holds items of its own.
 get charted(){return !!this.paved&&!this.paved.laid;}
 // The index's items, one a span. A metre of the index that is looked into
 // asks for those it holds, and a part that is cut for all of them: the span
 // of an item is the same array as the part's own, whichever was made first,
 // and its order is its place in the part.
 slot(i){
  let items=this.items;
  if(!items){items=this.items=[];for(let k=this.count;k>0;k--)items.push(null);}
  return items[i]||(items[i]={a:this.own?this.own[i]:this.table.write(this,i,[]),owner:this,last:0,order:i,refs:0});
 }
 get slots(){
  if(!this.whole){for(let i=this.count-1;i>=0;i--)this.slot(i);this.whole=true;}
  return this.items||(this.items=[]);
 }
 set slots(v){this.items=v;this.whole=true;}
 get count(){return this.own?this.own.length:this.size;}
 // The spans for a reader who keeps none of them: what is handed out is
 // written over for the next one.
 peek(){return this.own||this.table.lend(this);}
}
// What a moving body is made of. One that lies still puts its spans into a
// table, some seconds behind their last reader, and takes its unit's list
// with it: the two are the same spans. A point or a ray that meets it then
// has one span at a time written out, its bounds and what it is made of,
// good until the next is asked for.
const lone=[0,0,0,0,0,0,0];
const plain=value=>({value,writable:true,enumerable:true,configurable:true});
// Made apart from the list it stands for, or it would keep that list alive.
const shared=(shape,unit)=>({enumerable:true,configurable:true,get:()=>shape.runs,
 set:v=>{shape.unit=null;Object.defineProperty(unit,'runs',plain(v));}});
export class Shape{
 constructor(runs){this.own=runs;this.unit=null;this.table=null;this.from=0;this.size=runs.length;this.idle=0;}
 get runs(){
  this.idle=0;
  if(!this.own){
   this.own=this.table.open(this,[]);this.table=null;
   if(this.unit){Object.defineProperty(this.unit,'runs',plain(this.own));this.unit=null;}
  }
  return this.own;
 }
 span(i){
  if(this.own)return this.own[i];
  const {form,rest,kinds}=this.table,o=6*i;
  lone[0]=form[o];lone[1]=form[o+1];lone[2]=form[o+2];lone[3]=form[o+3];lone[4]=form[o+4];lone[5]=form[o+5];
  lone[6]=kinds[rest[i]][0];return lone;
 }
 pack(unit,stock){
  const own=this.own,held=Object.getOwnPropertyDescriptor(unit,'runs')?.value;
  if(held?.length!==own.length||held.some((a,i)=>a!==own[i]))return;
  const table=stock.table(own);if(!table)return;
  this.table=table;this.own=null;this.unit=unit;
  Object.defineProperty(unit,'runs',shared(this,unit));
 }
}
// One body in sixty-four a step, as the parts are asked. A socket and a
// tower's roof (games/block.js) are known by the very lists they began with.
export function settleBodies({byID,maxID},step,stock){
 for(let id=step&63;id<=maxID;id+=64){
  const b=byID[id];if(!b||!b.index||!b.sleep||b.sockets||b.units.length!==1||b.units[0].kind==='slab')continue;
  const q=b.shape;
  if(q.own&&++q.idle===2)q.pack(b.units[0],stock);
 }
}
// Lent spans are written over for the next reader.
const lent=[],page=[];
class Table{
 constructor(form,rest,kinds){this.form=form;this.rest=rest;this.kinds=kinds;}
 write(p,i,a){
  const g=p.from+i,f=this.form,t=this.kinds[this.rest[g]];
  for(let k=0;k<6;k++)a[k]=f[6*g+k];
  for(let k=0;k<t.length;k++)if(k in t)a[k+6]=t[k];
  return a;
 }
 open(p,runs){
  for(let i=0;i<p.size;i++)runs.push(p.items?.[i]?.a||this.write(p,i,[]));
  return runs;
 }
 lend(p){
  while(lent.length<p.size)lent.push([]);
  page.length=0;
  for(let i=0;i<p.size;i++){const a=lent[i];a.length=0;page.push(this.write(p,i,a));}
  return page;
 }
}
// Spans into a table from g on. False where one of them is no table's: its
// bounds are finer than the numbers kept, or it carries more than numbers.
function fold(own,table,g,known){
 const {form,rest,kinds}=table;
 let last=-1;
 for(let i=0,f=6*g;i<own.length;i++,g++,f+=6){
  const a=own[i];
  form[f]=a[0];form[f+1]=a[1];form[f+2]=a[2];form[f+3]=a[3];form[f+4]=a[4];form[f+5]=a[5];
  if(form[f]!==a[0]||form[f+1]!==a[1]||form[f+2]!==a[2]||form[f+3]!==a[3]||form[f+4]!==a[4]||form[f+5]!==a[5]||a.sweep)return false;
  if(last<0||!alike(a,kinds[last])){
   last=kind(a,known,kinds);
   if(last>65535)return false;
  }
  rest[g]=last;
 }
 return true;
}
export class Stock extends Table{
 constructor(){
  super(new Int16Array(6*4096),new Uint16Array(4096),[]);
  this.parts=null;this.used=0;this.known=new Map();
 }
 resize(n){
  if(!this.used){this.form=null;this.rest=null;}
  let form,rest;
  try{
   form=new Int16Array(6*n);rest=new Uint16Array(n);
  }catch(e){
   throw new RangeError(`${e.message} [n=${n},used=${this.used},prev=${this.rest?.length||0}]`);
  }
  if(this.used){form.set(this.form.subarray(0,6*this.used));rest.set(this.rest.subarray(0,this.used));}
  this.form=form;this.rest=rest;
 }
 // A part of whole bounds is the table's from here on, while the city is built.
 add(p){
  if(this.parts)return;
  const own=p.own,end=this.used+own.length;
  if(end>this.rest.length)this.resize(Math.max(end,this.rest.length*2));
  if(!fold(own,this,this.used,this.known))return;
  p.from=this.used;p.size=own.length;p.table=this;p.own=null;this.used=end;
 }
 // Save just this drawing, with local material numbers. Retain the
 // six leading slots and sparse attributes for kind() on replay.
 drawing(start){
  const form=this.form.slice(start*6,this.used*6),rest=this.rest.slice(start,this.used);
  const ids=new Int32Array(this.kinds.length).fill(-1),palette=[];
  for(let i=0;i<rest.length;i++){
   const k=rest[i];
   if(ids[k]<0)ids[k]=palette.push(new Array(6).concat(this.kinds[k]))-1;
   rest[i]=ids[k];
  }
  return {form,rest,palette};
 }
 stamp({form,rest,palette}){
  const first=this.used,last=first+rest.length;
  if(this.parts||this.kinds.length+palette.length>65536)return -1;
  const ids=palette.map(a=>kind(a,this.known,this.kinds));
  if(last>this.rest.length)this.resize(Math.max(last,this.rest.length*2));
  this.form.set(form,first*6);
  for(let i=0;i<rest.length;i++)this.rest[first+i]=ids[rest[i]];
  this.used=last;
  return first;
 }
 // The city stands, and the table is as long as it is.
 close(parts){
  if(this.rest.length-this.used>65536)this.resize(this.used);
  else{this.form=this.form.subarray(0,6*this.used);this.rest=this.rest.subarray(0,this.used);}
  this.parts=parts;
 }
 // A table of these spans alone, or null where one of them is no table's.
 table(own){
  const n=own.length;if(n>65535)return null;
  const table=new Table(new Float32Array(6*n),new Uint16Array(n),this.kinds);
  return fold(own,table,0,this.known)?table:null;
 }
 // A part of any age, into a table of its own.
 fold(p){
  const own=p.own,n=own.length,table=p.id>65535?null:this.table(own);if(!table)return false;
  p.from=0;p.size=n;p.table=table;p.own=null;
  const {face,paved}=p;p.data.lay?.(()=>table.open({from:0,size:n},[]));
  if(face)if(face.runs===own)face.runs=null;else p.face=null;
  if(paved&&!paved.laid){for(const c of paved.used)c.old=Uint32Array.from(c.old,q=>q.order);paved.laid=true;}
  return true;
 }
 // The index names a span by its part and its place in it.
 item(g){return this.parts[g>>>16].slot(g&65535);}
}
