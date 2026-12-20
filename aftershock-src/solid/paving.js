// A paved surface can retain tens of thousands of old crater spans.
// Keep its canonical owner order separately from mixed collision
// buckets, which can be rearranged at any time by a neighboring edit.
import {flightBand,loosen} from './space.js';
import {U,properties} from './runs.js';
import {environment,using} from './conditions.js';
const layer=128*224;
function patch(space,n){
 const [a,b,c,d,e,f]=n.bounds;
 if(!space.page||a< -64*U||c< -160*U||d>64*U||f>64*U||b< -4*U||e>68*U)return null;
 const x=Math.floor(a/U),y=Math.floor(b/U),z=Math.floor(c/U),dx=Math.ceil(d/U)-x,dz=(Math.ceil(f/U)-z)*dx;
 if(dz*(Math.ceil(e/U)-y)>4096)return null;
 return {x,y,z,dx,dz,used:[],revision:0,cells:new Array(dz*(Math.ceil(e/U)-y))};
}
function row(space,q,key,x,y,z,privateRow=false){
 const col=x+64+(z+160)*128,page=col+(y+4)*layer;
 const c={key,page,col,y,list:privateRow?null:space.page.at(page),was:null,stable:false,
  keep:false,old:[],add:null,drop:null,lo:32768,hi:-32768,x:0,X:0,z:0,Z:0};
 q.cells[key]=c;q.used.push(c);return c;
}
function take(list,items){
 loosen(list);
 for(const item of items){
  let j=list.length-1;
  if(list[j]!==item){
   j=list.cursor;
   if(list[j]!==item)j=list.indexOf(item);
  }
  const end=list.pop();if(j<list.length)list[j]=end;list.cursor=j+1;item.refs--;
 }
}
// Match Space.remove's revision and its exact swap order for mixed
// owners. A pure bucket can be detached whole without touching a slot.
function clear(space,q,count,prior=null){
 const revision=++space.revision;
 for(let i=0;i<count;i++){
  const c=q.used[i],list=space.page.at(c.page);
  const v=prior?prior.used[i].old:c.old;
  if(list.length>v.length){
   const start=list.length-v.length;
   // On the last visit this road was appended in canonical order.
   // If the tail is still intact the swap-delete pass only consumes
   // that same tail. Keep its cursor exactly as after the last pop.
   let j=0;
   while(j<v.length&&list[start+j]===v[j])j++;
   if(j===v.length){
    list.cursor=start+1;
    if(!c.drop&&!c.add)c.keep=true;
    else{
     for(let k=start;k<list.length;k++)list[k].refs--;
     loosen(list);list.length=start;
    }
   }else take(list,v);
   c.list=list;c.was=null;
  }else{
   for(let k=0;k<list.length;k++)list[k].refs--;
   c.list=null;c.was=list;c.stable=space.edits[c.col]===q.revision;
   space.page.put(c.page,null);
   if(space.ceiling[c.col]>c.y*U&&space.ceiling[c.col]<=(c.y+1)*U){
    let j=c.y-1;
    while(j>=-4&&!space.page.place[c.col+(j+4)*layer])j--;
    space.ceiling[c.col]=(j+1)*U;
    if(space.skyEdits)space.skyEdits[c.col>>10]=revision;
   }
  }
  space.edits[c.col]=revision;
  if(space.removedAt&&c.y>=0&&c.y<68)space.removedAt[c.col+layer*flightBand(c.y)]=revision;
 }
}
// Arrays are ordered by the final Y pass of lattice.merge. Only the
// marked roadbeds and central sidewalks have disjoint interior stock.
export function compare(a,b){
 return a[6]-b[6]||a[2]-b[2]||a[5]-b[5]||a[0]-b[0]||a[3]-b[3]||a[1]-b[1];
}
function change(space,q,item,add){
 const a=item.a;
 const x=Math.floor(a[0]/U),y=Math.floor(a[1]/U),z=Math.floor(a[2]/U);
 const X=Math.ceil(a[3]/U),Y=Math.ceil(a[4]/U),Z=Math.ceil(a[5]/U);
 for(let j=y;j<Y;j++)for(let l=z;l<Z;l++)for(let h=x;h<X;h++){
  const id=h-q.x+(l-q.z)*q.dx+(j-q.y)*q.dz;
  const c=q.cells[id]||row(space,q,id,h,j,l);
  if(add){if(c.add)c.add.push(item);else c.add=[item];}
  else if(c.drop)c.drop.push(item);else c.drop=[item];
 }
}
function update(c){
 const a=c.old,d=c.drop||[],b=c.add||[];
 if(d.length===a.length)c.old=b;
 else{
  const v=new Array(a.length+b.length-d.length);
  let i=0,j=0,k=0,t=0;
  while(i<a.length||j<b.length){
   if(t<d.length&&a[i]===d[t]){i++;t++;continue;}
   v[k++]=j>=b.length||i<a.length&&compare(a[i].a,b[j].a)<0?a[i++]:b[j++];
  }
  c.old=v;
 }
 let lo=32768,hi=-32768,x=32768,z=32768,X=-32768,Z=-32768;
 for(const item of c.old){
  const a=item.a;
  if(a[1]<lo)lo=a[1];if(a[4]>hi)hi=a[4];
  if(a[0]<x)x=a[0];if(a[2]<z)z=a[2];
  if(a[3]>X)X=a[3];if(a[5]>Z)Z=a[5];
 }
 c.lo=lo;c.hi=hi;c.x=x;c.z=z;c.X=X;c.Z=Z;c.add=c.drop=null;
}
function finish(space,q,prepared=false){
 const revision=++space.revision;
 let live=0;
 const b=q.bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const c of q.used){
  const changed=c.add||c.drop;
  if(changed){if(prepared)c.add=c.drop=null;else update(c);}
  const v=c.old;
  if(!v.length){
   q.cells[c.key]=null;
   c.was=c.list=null;continue;
  }
  q.used[live++]=c;
  if(c.x<b[0])b[0]=c.x;if(c.lo<b[1])b[1]=c.lo;if(c.z<b[2])b[2]=c.z;
  if(c.X>b[3])b[3]=c.X;if(c.hi>b[4])b[4]=c.hi;if(c.Z>b[5])b[5]=c.Z;
  let list=c.list;
  if(c.keep)c.keep=false;
  else if(list){
   loosen(list);
   for(const p of v){list.push(p);p.refs++;}
   if(c.lo<list.lo)list.lo=c.lo;
   if(c.hi>list.hi)list.hi=c.hi;
  }else{
   const was=c.was;
   if(!changed&&was){
    if(c.stable)list=was;
    else{
     let j=0;while(j<v.length&&was[j]===v[j])j++;
     if(j===v.length)list=was;
    }
   }
   if(!list){list=v.slice();list.tight=null;}
   for(let k=0;k<list.length;k++)list[k].refs++;
   list.lo=c.lo;list.hi=c.hi;list.cursor=0;
   space.page.put(c.page,list);
  }
  if(space.air){
   // Repaving replaces entire buckets without Space.insert. Recreate
   // the conservative envelope from every owner in the resulting list.
   const lo=Math.max(0,Math.floor((list.lo-c.y*U)*2));
   const hi=Math.min(160,Math.ceil((list.hi-c.y*U)*2));
   space.air[c.page]=lo|(hi<<8);
  }
  if(c.hi>space.ceiling[c.col]){
   space.ceiling[c.col]=c.hi;
   if(space.skyEdits)space.skyEdits[c.col>>10]=revision;
  }
  space.edits[c.col]=revision;
  c.was=c.list=null;
 }
 q.used.length=live;q.revision=revision;
}
// Called only for spherical cuts producing a canonical compressed
// stream. Unrelated tools can replace it with arbitrary run order.
export function repave(space,n,runs,draft=null){
 let q=n.pavement;
 if(!q&&(runs.length<480||!n.pinned))return null;
 if(q&&draft?.prior===q&&draft.revision===q.revision&&draft.previous===n.slots&&
    draft.runs===runs&&draft.owner===n&&draft.space===space&&equalBounds(n,draft.bounds)){
  // A second blast can reuse many original row objects. Neither their
  // order nor any live page is touched until the charge actually fires.
  const before=q,count=q.used.length,slots=draft.slots;
  q=n.pavement=draft.q;
  for(let i=0;i<slots.length;i++)slots[i].order=i;
  for(let i=count;i<q.used.length;i++){
   const c=q.used[i];c.list=space.page.at(c.page);
  }
  clear(space,q,count,before);
  if(runs.length>=1500)q.persistent=true;
  finish(space,q,true);
  return slots;
 }
 if(!q&&draft&&!draft.prior&&draft.runs===runs&&draft.owner===n&&draft.space===space&&equalBounds(n,draft.bounds)){
  // Never keep a reference to a mixed bucket across simulation steps.
  // Neighbouring road edits still take effect in their original order.
  q=draft.q;n.pavement=q;space.remove(n.slots);
  for(const c of q.used)c.list=space.page.at(c.page);
  if(runs.length>=1500)q.persistent=true;
  finish(space,q);
  return draft.slots;
 }
 const slots=new Array(runs.length);
 if(!q){
  if(!(q=patch(space,n)))return null;
  n.pavement=q;space.remove(n.slots);
  for(let k=0;k<runs.length;k++){
   const item=slots[k]={a:runs[k],owner:n,last:0,order:k,refs:0};change(space,q,item,true);
  }
 }else{
  const count=q.used.length,old=n.runs,prev=n.slots;
  let i=0,j=0;
  while(i<old.length||j<runs.length){
   const a=old[i],b=runs[j];
   if(a===b){const item=prev[i++];item.order=j;slots[j++]=item;continue;}
   if(!b||a&&compare(a,b)<0)change(space,q,prev[i++],false);
   else{
    const item=slots[j]={a:b,owner:n,last:0,order:j,refs:0};j++;change(space,q,item,true);
   }
  }
  clear(space,q,count);
 }
 if(runs.length>=1500)q.persistent=true;
 finish(space,q);return slots;
}

// Eighth-cell volumes add and subtract exactly over the district.
// Standing roads need their inventory and outer bounds immediately.
// Compute full mass moments in their original order if ever requested, of the
// list the cut left or of the table that list was put back into.
export function surfaceData(n,runs,excavated){
 const book=environment.book;
 let value=null,list=()=>runs;
 const full=()=>value||(value=using(book,()=>properties(list())));
 return {lay(read){runs=null;list=read;},get kg(){return full().kg;},cells:n.data.cells-excavated,
  get x(){return full().x;},get y(){return full().y;},get z(){return full().z;},
  get Ix(){return full().Ix;},get Iy(){return full().Iy;},get Iz(){return full().Iz;},
  get Ixy(){return full().Ixy;},get Ixz(){return full().Ixz;},get Iyz(){return full().Iyz;},
  get mat(){return full().mat;},bounds:n.pavement.bounds};
}

// A first road cut has no existing crater index to splice. Build only
// the immutable bucket membership in the helper. Each row lists the
// bucket, length, six extents and indices into the validated survivors.
// On any size overflow the ordinary repaver does exactly the same work.
export function chart(bounds,stock,grid=null){
 if(!bounds||stock.length<480)return null;
 const q=grid?{...grid,cells:new Array(grid.size),used:[]}:patch({page:true,first:-160,until:64},{bounds});
 if(!q)return null;
 let words=0;
 for(let i=0;i<stock.length;i++){
  const p=grid?stock[i]:stock.pages[i>>>13],k=grid?0:(i&8191)*8;
  const a=p[k],b=p[k+1],c=p[k+2],d=p[k+3],e=p[k+4],f=p[k+5];
  const x=Math.floor(a/U),y=Math.floor(b/U),z=Math.floor(c/U);
  const X=Math.ceil(d/U),Y=Math.ceil(e/U),Z=Math.ceil(f/U);
  for(let j=y;j<Y;j++)for(let v=z;v<Z;v++)for(let u=x;u<X;u++){
   const key=u-q.x+(v-q.z)*q.dx+(j-q.y)*q.dz;
   if(key<0||key>=q.cells.length)return null;
   let r=q.cells[key];
   if(!r){
    r=q.cells[key]=[key,0,b,e,a,d,c,f];q.used.push(r);words+=8;
   }else{
    if(b<r[2])r[2]=b;if(e>r[3])r[3]=e;
    if(a<r[4])r[4]=a;if(d>r[5])r[5]=d;
    if(c<r[6])r[6]=c;if(f>r[7])r[7]=f;
   }
   if(++words>262144)return null;
   r.push(i);r[1]++;
  }
 }
 const out=new Float32Array(words);
 let p=0;for(const r of q.used){out.set(r,p);p+=r.length;}
 return out;
}
function equalBounds(n,b){
 for(let i=0;i<6;i++)if(!Object.is(n.bounds[i],b[i]))return false;
 return true;
}
// Recreate local object references after receipt, while there is still
// time on the fuse. No collision cell, slot or owner is published yet.
export function stageChart(space,n,runs,bounds,plan,slots,prior=null){
 if(!space||!plan?.length||!bounds||!n.paving||(n.pavement||null)!==prior||!equalBounds(n,bounds))return null;
 const q=prior?{...prior,cells:new Array(prior.cells.length),used:[]}:patch(space,n);
 if(!q)return null;
 if(prior){
  // Preserve the old bucket visit order. Catch both disappearance and
  // newly covered cells. A mixed bucket is read only at actual impact.
  for(const c of prior.used){
   const copy={...c,old:[],add:true,drop:null,was:null,list:null,keep:false};
   q.cells[copy.key]=copy;q.used.push(copy);
  }
 }
 for(let p=0;p<plan.length;){
  const key=plan[p++],length=plan[p++];
  const y=Math.floor(key/q.dz),z=Math.floor((key-y*q.dz)/q.dx);
  const c=q.cells[key]||row(space,q,key,q.x+key%q.dx,q.y+y,q.z+z,true);
  c.lo=plan[p++];c.hi=plan[p++];c.x=plan[p++];c.X=plan[p++];c.z=plan[p++];c.Z=plan[p++];
  const list=new Array(length),old=prior?.cells[key]?.old;
  let same=old?.length===length;
  for(let i=0;i<length;i++){
   const id=plan[p++],slot=slots[id];
   if(!slot||slot.a!==runs[id])return null;
   list[i]=slot;if(same&&old[i]!==slot)same=false;
  }
  c.old=same?old:list;
  if(prior)c.add=same?null:true;
 }
 return {q,owner:n,space,runs,slots,bounds,prior,revision:prior?.revision,previous:n.slots};
}
