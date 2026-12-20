// A separate worker can fracture stock without owning a game. The
// authority is the only writer of a building, its chips and its roads.
// Each owner is one independent, chronological work item. Its row at
// a later shot must descend from the exact earlier committed result.
import {carve,islands} from './lattice.js';
import {U,fineBlock,distance2,count} from './runs.js';
import {exposed} from './glazing.js';
import {transparent,plant} from './matter.js';
import {scorch} from './wear.js';
import {using,environment} from './conditions.js';
import {limbs} from './limbs.js';
import {maxOwners,maxCharges,maxLinks,maxInputs,item,link,shot,row,span} from './sliceBank.js';
function views(data){
 const f=new Float32Array(data.table.buffer),short=new Int16Array(data.table.buffer);
 return {...data,f,short};
}
function packStock(v,k,runs){
 for(const b of runs){
  if(b.sweep||b.length<7||b.length>11||!(b[6]>=0&&b[6]<64))return false;
  let mask=b.length;
  for(let j=0;j<b.length;j++){
   if(!(j in b)){if(j<7)return false;continue;}
   const u=b[j];
   if(!Number.isFinite(u)||j<=7&&!Object.is(Math.fround(u),u))return false;
   v[k+j]=u;mask|=1<<(j+4);
  }
  v[k+11]=mask;k+=row;
 }
 return true;
}
function eligible(n,p,r){
 if(n.loose||n.kind==='glass'||n.kind==='vehicle'||n.paved||n.frontier?.runs===n.runs||
    n.runs.length>384||!n.runs.length)return false;
 return distance2(n.bounds,p[0]*U,p[1]*U,p[2]*U)<=(r*U*1.22)**2;
}
function begin(s,state,group){
 if(!state.queue.ready)return false;
 const list=[];
 for(let j=s.bombs.length-1;j>=0;j--){
  const a=s.bombs[j];
  if(a.type===3&&a.r===1.38&&a.at>s.f+1&&Number.isSafeInteger(a.seed))list.push(a);
 }
 if(!list.length)return false;
 list.sort((a,b)=>a.at-b.at);
 const {owners,stock,shots,links,space,hardness,fuel}=state;
 const book=environment.book;
 hardness.set(book.hardness);fuel.set(book.combustible);
 const assigned=new Map(),plans=new WeakMap(),warm=[];
 let ni=0,nl=0,no=0;
 for(let i=0;i<list.length&&i<maxCharges;i++){
  const a=list[i],point=[a.x,a.y,a.z],set=new Set(),hits=new Map(),at=i*shot;
  shots[at]=a.x;shots[at+1]=a.y;shots[at+2]=a.z;
  shots[at+3]=a.r;shots[at+4]=a.seed;shots[at+5]=a.at;
  s.field.gather(a.x,a.y,a.z,a.r*1.22+.26,set);
  for(const n of set){
   if(nl===maxLinks||!eligible(n,point,a.r))continue;
   let q=assigned.get(n);
   if(!q){
    const source=n.runs,rows=n.kind==='sash'?source.filter(b=>!transparent(b[6])||!exposed(b,point,a.r)):source;
    if(!rows.length||no===maxOwners||ni+rows.length>maxInputs||!packStock(stock,ni*row,rows))continue;
    const filtered=rows.length!==source.length;
    const join=n.kind==='tree'?2:n.kind==='furniture'?1:n.kind==='road'||n.pinned&&n.kind!=='post'&&n.kind!=='mast'?-1:0;
    const road=n.kind==='road'&&n.pinned&&n.paving&&rows.every(b=>b.length<=8&&b[6]!==7&&b[6]!==25&&b[6]!==26);
    const replay=!filtered&&(n.kind==='wall'||n.kind==='slab'||n.kind==='trim'||n.kind==='awning'||n.kind==='furniture');
    const id=no++*item;
    owners[id]=ni*row;owners[id+1]=rows.length;owners[id+2]=nl*link;owners[id+3]=join;owners[id+4]=road?1:replay?2:0;
    q={kind:n.kind,stamp:n.stamp+Number(filtered),live:filtered?null:source,rows:rows.slice(),
      k:ni*row,last:-1,prior:-1,road,replay,join,filtered,pinned:n.pinned,progress:null,preview:null};
    ni+=rows.length;assigned.set(n,q);
   }else if(q.filtered)continue;
   const k=nl++*link;
   if(q.last>=0)links[q.last]=k;
   q.last=k;
   links[k]=-1;links[k+1]=at;links[k+2]=0;
   const part={q,k,n,ready:null};hits.set(n,part);
   if(a.at===list[0].at||list[0].at-s.f>65)warm.push(part);
  }
  if(hits.size)plans.set(a,{at,hits});
 }
 if(!no)return false;
 state.plans=plans;state.book=book;state.warm=warm;state.first=list[0].at;state.last=list[list.length-1].at;
 space.fill(0);space[0]=1;space[1]=+!!group;
 state.ownersCount=no;state.linkCount=nl;state.inputs=ni;
 state.reserve=0;
 state.counters={warmed:0,accepted:0,repeats:0,empty:0,late:0,stale:0,kept:0,cut:0,packed:0,bodies:0};
 space[2]=no;space[3]=nl;return state.queue.dispatch();
}
function includesAll(state,n,q){
 const {rows,live}=q;
 if(q.kind!==n.kind||n.loose||q.stamp!==n.stamp||n.pinned!==q.pinned||
    live&&live!==n.runs||rows.length!==n.runs.length||q.road&&!n.paving)return false;
 const book=state.book;
 if(q.values){
  for(let i=0;i<rows.length;i++){
   const b=rows[i],v=q.values[i];
   if(b!==n.runs[i]||b.sweep||b.length!==v.length||book.hardness[b[6]]!==state.hardness[b[6]]||
      book.combustible[b[6]]!==state.fuel[b[6]])return false;
   for(let j=0;j<v.length;j++)if(!Object.is(b[j],v[j])||(j in v)!==(j in b))return false;
  }
  for(const [b,v] of q.faces)for(let j=0;j<6;j++)if(!Object.is(b[j],v[j]))return false;
 }else if(q.prior>=0){
  const {f,table}=state;
  for(let i=0,k=q.prior;i<rows.length;i++,k+=span){
   const b=rows[i];
   if(b!==n.runs[i]||b.sweep||b[6]!==table[k+8]||b.length!==(Number.isNaN(f[k+7])?7:8)||
      b.length===8&&!Object.is(b[7],f[k+7])||book.hardness[b[6]]!==state.hardness[b[6]]||book.combustible[b[6]]!==state.fuel[b[6]])return false;
   for(let j=0;j<6;j++)if(!Object.is(b[j],f[k+j]))return false;
  }
 }else{
  const v=state.stock;
  for(let i=0,k=q.k;i<rows.length;i++,k+=row){
   const b=rows[i],mask=v[k+11];
   if(b!==n.runs[i]||b.sweep||b.length!==(mask&15)||book.hardness[b[6]]!==state.hardness[b[6]]||
      book.combustible[b[6]]!==state.fuel[b[6]])return false;
   for(let j=0;j<b.length;j++)if(mask&(1<<(j+4))?!Object.is(b[j],v[k+j]):j in b)return false;
  }
 }
 return true;
}
function unpack(state,rows,k,n,loan,raw){
 const {f,table,short}=state,out=new Array(n);
 for(let i=0;i<n;i++,k+=span){
  const code=table[k+6];
  if(code<0){out[i]=rows[~code];loan.push(out[i]);continue;}
  const base=rows[code>>>2],wear=f[k+7];
  const a=Number.isNaN(wear)?[f[k],f[k+1],f[k+2],f[k+3],f[k+4],f[k+5],base[6]]:
   [f[k],f[k+1],f[k+2],f[k+3],f[k+4],f[k+5],base[6],wear];
  if(code&2){
   for(let j=8;j<base.length;j++)if(base[j])a[j]=base[j];
  }else if(base.length>8){
   a.length=base.length;
   for(let j=8;j<base.length;j++)if(j in base)a[j]=base[j];
  }else if(base.length===8&&!(7 in base)&&a.length<8)a.length=8;
  if(code&1)a[11]=base[11]||base;
  const size=table[k+8]>>>6;
  if(size){
   const data=new Int32Array(short.subarray(raw[0],raw[0]+size));raw[0]+=size;
   a[fineBlock]={data,index:0,end:0,point:[0,0,0,0,0,0]};
  }
  out[i]=a;
 }
 return out;
}
function decode(state,q,k,start,cells){
 const {links,table}=state;
 const nk=links[k+3],nc=links[k+4],ng=links[k+5];
 const count=links[k+8],parts=start+span*(nk+nc)+links[k+6];
 const borrowed={keep:[],cut:[]},raw=[2*(parts+4*count)];
 const keep=unpack(state,q.rows,start,nk,borrowed.keep,raw);
 const cut=unpack(state,q.rows,start+span*nk,nc,borrowed.cut,raw);
 const result={keep,cut,cells,borrowed};
 if(ng){
  let i=start+(nk+nc)*span;
  const groups=[];
  if(ng===1&&!links[k+6])groups.push(keep.slice());
  else for(let h=0;h<ng;h++){
   const g=[];groups.push(g);
   for(let j=table[i++];j>0;j--)g.push(keep[table[i++]]);
  }
  result.groups=groups;result.join=q.join;
 }
 result.packed=(raw[0]/2-parts-4*count)/3;
 if(links[k+9]>=0)result.burst={cut,table,f:state.f,parts,count,fines:links[k+9],paint:links[k+10],react:cut[links[k+11]]};
 return result;
}
// The unpinned owner keeps the largest connected island on a
// separation. Its measured order, wear and sheet origins must all
// survive before a later charge is allowed to use that successor.
function remnant(keep,groups){
 if(!groups||groups.length<2)return keep;
 let hi=0,v=0;
 for(let i=0;i<groups.length;i++){
  let u=0;for(const a of groups[i])u+=count(a);
  if(u>v){hi=i;v=u;}
 }
 return groups[hi];
}
function successor(state,q,k,start,result){
 if(state.links[k]<0||!q.road&&!q.replay)return null;
 const {keep,groups}=result;
 const live=q.road?keep:remnant(keep,groups);
 if(!live.length||live.length>2700)return null;
 const next={...q,prior:start,live,rows:live.slice(),stamp:q.stamp+1,progress:null,preview:null};
 if(q.replay){
  const values=[],faces=new Map(),wear=new Map();
  for(let i=0,j=start;i<keep.length;i++,j+=span)if(state.table[j+6]<0)wear.set(keep[i],state.f[j+7]);
  for(const a of live){
   const row=a.slice(),burn=wear.get(a);
   if(burn!==undefined&&!Number.isNaN(burn))row[7]=burn;
   if(a[11]&&!faces.has(a[11]))faces.set(a[11],a[11].slice(0,6));
   values.push(row);
  }
  next.values=values;next.faces=faces;
 }
 return next;
}
// Recover the leading ordered results during quiet fuse steps. No
// simulated body or element is changed until the real charge fires.
function warm(state,s){
 const {warm,links}=state;
 if(!warm)return;
 if(state.reserve>=235000){state.warm=null;return;}
 if(s.f>=state.first||s.moves.awake>=32){state.warm=null;return;}
 let budget=4800,written=0;
 for(let i=0;i<warm.length;i++){
  const p=warm[i],{k,n}=p,q=p.q.preview||p.q;
  const start=budget>0?Atomics.load(links,k+2):0;
  if(!start){warm[written++]=p;continue;}
  if(q.prior!==links[k+7]){warm[written++]=p;continue;}
  if(q.prior<0){
   const input=q.filtered?{kind:n.kind,loose:n.loose,stamp:n.stamp+1,pinned:n.pinned,runs:q.rows}:n;
   if(!includesAll(state,input,q))continue;
  }
  const cells=state.amount[k/link];if(!cells)continue;
  budget-=links[k+3]+links[k+4];
  state.reserve=(state.reserve||0)+links[k+3]+links[k+4];
  p.ready=decode(state,q,k,start,cells);
  p.q.preview=p.future=successor(state,q,k,start,p.ready);
  state.counters.warmed++;
 }
 warm.length=written;if(!written)state.warm=null;
}
function accept(s,state,a,n){
 const plan=state.plans?.get(a),book=environment.book;
 if(!plan||book!==state.book)return null;
 const part=plan.hits.get(n);
 if(!part)return null;
 plan.hits.delete(n);
 const {k}=part,q=part.q.progress||part.q,{at}=plan,{links,shots,table,counters:c}=state;
 const start=Atomics.load(links,k+2);
 if(start<=0){c.late++;return null;}
 if(s.f!==a.at||a.at!==shots[at+5]||a.type!==3||a.r!==shots[at+3]||
    !Object.is(a.x,shots[at])||!Object.is(a.y,shots[at+1])||!Object.is(a.z,shots[at+2])||
    !Object.is(a.seed,shots[at+4])||q.prior!==links[k+7]||!includesAll(state,n,q)){
  c.stale++;return null;
 }
 const cells=state.amount[k/link];
 if(!cells){c.empty++;return {keep:n.runs,cut:[],cells:0};}
 const result=part.ready||decode(state,q,k,start,cells);
 const {keep,cut}=result;
 const nk=keep.length,nc=cut.length;
 c.accepted++;c.kept+=nk;c.cut+=nc;c.packed+=result.packed;
 if(q.prior>=0)c.repeats++;
 if(links[k]>=0)part.q.progress=part.ready?part.future:successor(state,q,k,start,result);
 return result;
}
export function sliceHost(data,queue){
 const state={...views(data),queue,plans:null,book:null};
 state.start=(s,group)=>begin(s,state,group);
 state.accept=(s,a,n)=>accept(s,state,a,n);
 state.prime=s=>warm(state,s);
 return state;
}
// Worker-local input rows use a private origin slot. The normal joins
// compare material fields 6..11. Slot 12 never enters world geometry.
function save(v,rows,source,k,raw,origin){
 const {f,table,short}=v;
 for(const b of rows){
  const sheet=b[11];
  let id=b[12];
  if(sheet&&id===undefined)id=origin?origin.get(sheet):sheet[12];
  if(id<0||id>=source.length||!Number.isInteger(id))return false;
  const base=source[id];
  if(sheet){
   if((base[11]||base)!==sheet)return false;
   if(source[id]!==b)for(let j=8;j<=10;j++){
    const preserve=b[12]===undefined?!!base[j]:j in base;
    if((j in b)!==preserve||preserve&&!Object.is(b[j],base[j]))return false;
   }
  }
  for(let j=0;j<6;j++){
   f[k+j]=b[j];if(!Object.is(f[k+j],b[j]))return false;
  }
  table[k+6]=source[id]===b?~id:id*4+(sheet?(b[12]===undefined?3:1):0);
  f[k+7]=b[7]===undefined?NaN:b[7];if(b[7]!==undefined&&!Object.is(f[k+7],b[7]))return false;
  const block=b[fineBlock]?.data;
  table[k+8]=b[6]|((block?.length||0)<<6);
  if(block){
   for(let j=0;j<block.length;j++)if((block[j]<<16>>16)!==block[j])return false;
   short.set(block,raw[0]);raw[0]+=block.length;
  }
  k+=span;
 }
 return true;
}
// Combine contiguous samples from the same material without changing
// the order of any mass addition, original geometry or reaction point.
// Only a newly split, integer-coordinate fine can join such a block.
function fineRun(list,source,into){
 for(let i=0;i<list.length;){
  const head=list[i],fraction=head[8]??1;
  let j=i,words=0;
  rows:while(j<list.length){
   const a=list[j],raw=a[fineBlock]?.data;
   if(source[a[12]]===a||(a[8]??1)!==fraction)break;
   if(!raw)for(let k=0;k<6;k++)if(!Object.is(a[k],a[k]<<16>>16))break rows;
   words+=raw?raw.length:6;j++;
  }
  if(j-i<6){
   if(j===i)j++;
   while(i<j)into.push(list[i++]);
   continue;
  }
  const data=new Int32Array(words);
  for(let h=0;i<j;i++){
   const a=list[i],raw=a[fineBlock]?.data;
   if(raw){data.set(raw,h);h+=raw.length;}
   else for(let k=0;k<6;k++)data[h++]=a[k];
  }
  head[fineBlock]={data};into.push(head);
 }
}
function fracture(cut,source,p,r,seed){
 const x0=p[0]*U,y0=p[1]*U,z0=p[2]*U,inside=(r*U*.39)**2;
 const pitch=Math.max(19,Math.min(54,Math.floor(r*14)));
 const parts=new Map(),fines=new Map();
 let first=null;
 for(const a of cut){
  const m=a[6],n=(a[3]-a[0])*(a[4]-a[1])*(a[5]-a[2]);
  if(m===17&&!first)first=a;
  if(!Number.isSafeInteger(n*512))return null;
  const x=(a[0]+a[3])*.5,y=(a[1]+a[4])*.5,z=(a[2]+a[5])*.5;
  if(transparent(m)||plant(m)||n<290||(x-x0)**2+(y-y0)**2+(z-z0)**2<inside&&n<7000){
   let f=fines.get(m);if(!f)fines.set(m,f=[]);f.push(a);continue;
  }
  const id=(Math.floor((x+seed%13)/pitch)+3211*Math.floor((z+seed%19)/pitch)+10971346*Math.floor((y+seed%17)/pitch))*64+m;
  let g=parts.get(id);if(!g)parts.set(id,g={id,runs:[],n:0});g.runs.push(a);g.n+=n;
 }
 for(const g of parts.values())if(Math.fround(g.n)!==g.n||!Number.isSafeInteger(g.id))return null;
 const ordered=[];
 for(const rows of fines.values())fineRun(rows,source,ordered);
 const size=ordered.length;
 for(const g of parts.values())for(const a of g.runs)ordered.push(a);
 return {ordered,parts,size,paint:cut[0][6],react:first?ordered.indexOf(first):-1};
}
function resume(pending,next,i,source,prior){
 if(next>=0)pending[next/link]={i,k:next,source,prior};
}
function ordered(v){
 const pending=new Array(v.space[3]);
 for(let i=0;i<v.space[2];i++)resume(pending,v.owners[i*item+2],i,null,-1);
 for(let j=0;j<pending.length;j++){
  const part=pending[j];if(!part)continue;
  pending[j]=null;solve(v,part,pending);
 }
}
// One charge through one owner. What it leaves waits for the next.
function solve(v,part,pending){
 const {stock,owners,shots,space,links,table}=v,{i,k}=part,h=i*item;
 const count=owners[h+1],join=owners[h+3],road=owners[h+4];
 const source=part.source||new Array(count),prior=part.prior;
 if(!part.source)for(let j=0,k=owners[h];j<count;j++,k+=row){
  const mask=stock[k+11],a=new Array(mask&15);
  for(let z=0;z<a.length;z++)if(mask&(1<<(z+4)))a[z]=stock[k+z];
  a[12]=j;source[j]=a;
 }
 if(source.length>2700||!source.length||Atomics.load(space,0)>=table.length)return;
 const pos=links[k+1],point=[shots[pos],shots[pos+1],shots[pos+2]],r=shots[pos+3];
 for(let j=0;j<source.length;j++)source[j][12]=j;
 const origin=road===2&&prior>=0?new Map():null;
 if(origin)for(let j=0;j<source.length;j++)origin.set(source[j][11]||source[j],j);
 const res=carve(source,point,r,shots[pos+4],3,1,null,0,true);
 links[k+7]=prior;
 if(!res.cells){
  v.amount[k/link]=0;Atomics.store(links,k+2,1);
  resume(pending,links[k],i,source,prior);return;
 }
 const {keep}=res;let cut=res.cut;
 scorch(keep,...point,r*1.082);scorch(cut,...point,r*.93);
 const groups=join<0||keep.length<2||keep.length>=32768?null:join===2?limbs(keep):islands(keep,join);
 const ng=groups?.length||0,ns=ng>1||ng&&join===2?keep.length+ng:0;
 const packet=space[1]&&cut.length>=16?fracture(cut,source,point,r,shots[pos+4]):null;
 if(packet)cut=packet.ordered;
 const entries=packet?.parts.size||0;
 let blocks=0;
 for(const b of cut)if(b[fineBlock])blocks+=b[fineBlock].data.length;
 const length=(keep.length+cut.length)*span+ns+blocks/2+entries*4;
 const start=Atomics.add(space,0,length);
 if(start+length>table.length)return;
 const raw=[2*(start+length)-blocks];
 if(!save(v,keep,source,start,raw,origin)||!save(v,cut,source,start+keep.length*span,raw,origin))return;
 if(ns){
  let a=start+(keep.length+cut.length)*span;
  const ids=new Map();for(let j=0;j<keep.length;j++)ids.set(keep[j],j);
  for(const g of groups){table[a++]=g.length;for(const b of g)table[a++]=ids.get(b);}
 }
 links[k+8]=entries;links[k+9]=packet?.size??-1;
 if(packet){
  links[k+10]=packet.paint;links[k+11]=packet.react;
  let o=start+(keep.length+cut.length)*span+ns;
  for(const g of packet.parts.values()){
   table[o++]=g.id|0;table[o++]=Math.floor(g.id/4294967296);v.f[o++]=g.n;table[o++]=g.runs.length;
  }
 }
 links[k+3]=keep.length;links[k+4]=cut.length;links[k+5]=ng;links[k+6]=ns;
 v.amount[k/link]=res.cells;
 Atomics.store(links,k+2,start);
 if(road)resume(pending,links[k],i,road===2?remnant(keep,groups):keep,start);
}
export function sliceKernel(data){
 const v=views(data);
 using({...environment.book,hardness:v.hardness,combustible:v.fuel},()=>ordered(v));
}
