// Rebuild only the small piece of the contact graph cut by a tool.
// Nodes joined through a positive area can take shear. Edge and corner
// contact are not bonds, and a loose part never holds up a fixed one.
import {islands,touches} from './lattice.js';
import {U,S,properties,count,dims} from './runs.js';
import {bucket} from './space.js';
import {length,limit,transparent,plant} from './matter.js';
const bearing=n=>n.pinned||n.kind==='road'||n.kind==='post'&&!n.failed||n.kind==='slab'&&!n.broken||n.kind==='beam'&&!n.broken;
// Edits revisit many neighbouring spans inside the same metre.
// Keep contiguous runs of a single owner in their exact visit order.
// A rejected owner (including the object itself) skips the entire run.
// Build the table only for dense buckets and only during this pass.
function groups(list,cache){
 let next=cache.get(list);
 if(!next){
  next=list.length<65536?new Uint16Array(list.length):new Uint32Array(list.length);
  for(let i=0;i<list.length;){
   const m=list[i].owner,start=i++;
   while(i<list.length&&list[i].owner===m)i++;
   next[start]=i;
  }
  cache.set(list,next);
 }
 return next;
}
const fixture=n=>n.kind==='prop'||n.kind==='furniture'||n.kind==='vehicle';
const glazing=n=>n.kind==='sash'||n.kind==='glass'||n.kind==='trim';
const mounted=n=>glazing(n)||fixture(n)||n.kind==='fixture'||n.kind==='awning'||n.kind==='capital';
const maxRuns=4800;

// A crushed wall can take away a sill well outside the blast radius.
// Use the old bounds only to find candidates. The ordinary joint graph
// still decides which fittings have a real path to a surviving bearing.
export function checkMounts(s,lost){
 const near=new Set();
 for(const [frame,bounds] of lost)for(const n of frame.nodes){
  if(n.loose||n.pinned||n.shoes||!mounted(n))continue;
  for(const b of bounds)if(touches(n.bounds,b,2)){near.add(n);break;}
 }
 lost.clear();
 reconnect(s,near);
}
export function joined(space,n,pool,cache=new Map()){
 const result=new Set(),furnishing=fixture(n),heavy=n.data?.kg>45;
 for(const a of n.runs){
  if(plant(a[6]))continue;
  const xl=Math.floor((a[0]-3)/U),xh=Math.floor((a[3]+2)/U),
   zl=Math.floor((a[2]-3)/U),zh=Math.floor((a[5]+2)/U),
   yl=Math.floor((a[1]-3)/U),yh=Math.floor((a[4]+2)/U);
  for(let y=yl;y<=yh;y++)for(let z=zl;z<=zh;z++)for(let x=xl;x<=xh;x++){
   const list=space.page&&x>=-64&&x<64&&y>=-4&&y<68&&z>=-160&&z<64?
    space.page.at(x+64+(z+160)*128+(y+4)*28672):space.table.get(bucket(x,y,z));
   if(!list)continue;
   const next=list.length>=32?groups(list,cache):null;
   for(let i=0,end;i<list.length;i=end){
    const m=list[i].owner;end=next?next[i]:i+1;
    if(m===n||m.loose||result.has(m)||n.frame&&m.frame&&n.frame!==m.frame)continue;
    if(fixture(m)&&(!furnishing||n.data.y<=m.data.y))continue;
    // Each run is inside its owner's bounds. Enlarging a run can
    // only increase face overlap, so a failed bounds test rules out
    // this entire group. Surviving spans still get the exact test.
    if(end-i>2&&m.bounds&&!touches(a,m.bounds,2))continue;
    for(let j=i;j<end;j++){
     const b=list[j].a;
     if(furnishing&&a[1]<b[4]-2||plant(b[6])||!touches(a,b,2)||heavy&&transparent(b[6]))continue;
     if(bearing(m))return null;
     if(!pool.has(m)){
      // Follow a fixture placed on another part back to a real bearing.
      if(m.kind==='patch'||furnishing&&m.kind==='furniture'||glazing(m)&&glazing(n)&&!m.shoes&&m.count<=maxRuns)pool.add(m);
      else return null;
     }
     result.add(m);break;
    }
   }
  }
 }
 return result;
}
// Only detached, already shattered cladding can join the gravel bed.
// Structural plates, cars, water vessels and pieces with fitted artwork
// must keep their individual shapes and connections.
export function looseFinish(n){
 return !n.vessel&&!n.stock&&(n.kind==='wall'||n.kind==='sash'||n.kind==='trim'||
  n.kind==='roof'||n.kind==='stair'||n.kind==='rubble');
}
export function reconnect(s,candidates){
 const pool=new Set();
 for(const n of candidates){
  // A severed capital hangs from the slab. A second cut can remove
  // that joint or leave a lower fragment with no attachment at all.
  if(n.loose||bearing(n)||n.kind==='tree'||n.kind==='mast'||n.kind==='post'||!n.count)continue;
  if(n.count>maxRuns)continue;
  pool.add(n);
 }
 if(!pool.size)return;
 const out=new Map(),supported=new Set(),live=[],cache=new Map();
 for(const n of pool){
  const links=joined(s.field,n,pool,cache);
  if(links===null){live.push(n);supported.add(n);continue;}
  for(const b of links){
   let deps=out.get(b);if(!deps)out.set(b,deps=[]);deps.push(n);
  }
 }
 while(live.length){
  const deps=out.get(live.pop());if(deps)for(const n of deps)if(!supported.has(n)){supported.add(n);live.push(n);}
 }
 for(const n of pool){
  if(supported.has(n)||n.loose)continue;
  if(n.kind==='glass'&&n.data.kg<460){s.shatter(n,[n.data.x,n.data.y,n.data.z],1.9,n.id*47+s.f);if(n.loose)continue;}
  s.unpin(n);
  if(s.barrage&&s.moves.bodies.size>80&&n.data.kg<90&&looseFinish(n)||
     n.data.kg<.6||s.moves.bodies.size>520&&n.data.kg<18)s.chips.emit(n.runs,n.data.x,n.data.y,n.data.z,.42,n.id,null,8);
  else s.add([{runs:n.runs,kind:n.kind,bay:n.bay,seat:n.seat,vessel:n.vessel,
   ...(n.stock?{surface:n.surface,object:n.tag,blend:n.blend}:{})}]);
 }
}
export function separate(s,n,keep,pool,point,seed,parts=null){
 if(n.pinned||keep.length<2||keep.length>32768||n.kind==='road'||n.kind==='vehicle')return keep;
 const groups=parts||islands(keep,n.kind==='furniture'?1:0);if(groups.length<2)return keep;
 let hi=0,v=0;
 for(let j=0;j<groups.length;j++){
  let u=0;for(const a of groups[j])u+=count(a);
  if(u>v){hi=j;v=u;}
 }
 for(let j=0;j<groups.length;j++){
  if(j===hi)continue;
  const a=groups[j],p=properties(a);
  if(p.kg<1.8||groups.length>24&&p.kg<12){
   s.chips.emit(a,...point,2.2,seed+j,null,5);
   s.fallen+=p.cells;s.detachedKg+=p.kg;continue;
  }
  const cut=s.admit(n.kind,a,n.frame,n.seat,{bay:n.bay});
  if(n.shaft)cut.shaft=n.shaft;
  if(n.stock){cut.stock=true;cut.surface=n.surface;cut.blend=n.blend;cut.tag=n.tag;}
  cut.broken=true;pool.add(cut);
 }
 return groups[hi];
}
