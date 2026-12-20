// At boot a floor uses two packed banks, for fast giant contact queries.
// A hand tool needs a much finer owner. Unpack the *existing* spans on
// demand, before the game's island splitter sees the disconnected pieces.
import {features} from './records.mjs';
import {baseY,ceilingY} from './spaces.mjs';
import {kit} from './roomKits.mjs';
import {fixtureStock} from './roomStock.mjs';
import {matching} from './roomMotion.mjs';
import {trace} from '../../aftershock-src/solid/tools.js';
import {environment} from '../../aftershock-src/solid/conditions.js';
import {distance2,rayBox,U} from '../../aftershock-src/solid/runs.js';

const bank=n=>n?.kind==='furniture'&&n.frame&&!n.loose&&!n.unpacked&&
    (n.inside===2||n.inside===4)&&features[n.frame.feature]?.district;
function label(n,item){
 n.unpacked=true;
 if(item){
    n.propIndex=item.i;
    n.propCells=n.data.cells;
 }
}
// Use the same expanded box test as the native bore. Keeping a marginal
// candidate costs one index entry. Missing a hit could break a whole row.
export function swept(line,r){
 const [x,y,z]=line.origin,[dx,dy,dz]=line.dir,b=[];
 const ix=1/(dx||1e-14),iy=1/(dy||1e-14),iz=1/(dz||1e-14),pad=r*U+.01;
 // Rounded edges matter for close rows. A ray through the rectangular
 // padding of a seat may still miss the actual round cutting tool.
 const low=[],high=[];
 for(let i=0;i<3;i++){
   const start=line.origin[i]*U,end=start+line.dir[i]*line.depth*U;
   low.push(Math.min(start,end));high.push(Math.max(start,end));
 }
 return a=>{
   const u=Math.max(0,low[0]-a[3],a[0]-high[0]),v=Math.max(0,low[1]-a[4],a[1]-high[1]),
      w=Math.max(0,low[2]-a[5],a[2]-high[2]);
   if(u*u+v*v+w*w>pad*pad)return false;
   for(let t=0;t<3;t++){b[t]=a[t]-pad;b[t+3]=a[t+3]+pad;}
   return !!rayBox(b,x,y,z,ix,iy,iz,line.depth);
 };
}
function unpack(s,q,n,prefer,probe){
 if(!bank(n)||!prefer&&!probe)return;
 const stock=n.runs,selected=prefer?new Set([prefer]):new Set(stock.filter(probe));
 if(!selected.size)return;
 const f=features[n.frame.feature],j=n.roomLevel,y=baseY(f,j),Y=ceilingY(f,j);
 const set=kit(f,j),used=new Set(),pieces=[];
 const near=prefer?t=>t[0]<=prefer[0]&&t[1]<=prefer[1]&&t[2]<=prefer[2]&&
   t[3]>=prefer[3]&&t[4]>=prefer[4]&&t[5]>=prefer[5]:probe;
 // Only search the bank for intact objects that can intersect the tool.
 // Always move the whole assembly, including all untouched feet of a desk.
 const collect=rest=>{
   for(let i=0;i<set.length;i++){
     const a=set[i];if(!a.core||(2<<(a.k&1))!==n.inside)continue;
     const shape=fixtureStock(a,y,Y);
     if(!rest&&!shape.some(near))continue;
     const runs=matching(shape,stock,used);
     if(!runs?.length||!rest&&!runs.some(r=>selected.has(r)))continue;
     for(const r of runs){used.add(r);selected.delete(r);}
     pieces.push({i,runs});
     if(!rest&&!selected.size)break;
   }
 };
 collect(false);
 if(selected.size){
   // A giant has already torn the selected object. Separate remaining
   // complete items before the island solver processes the torn scraps.
   collect(true);
   const runs=stock.filter(r=>!used.has(r));
   if(runs.length)pieces.unshift({runs});
   q.stats.tornBanks++;
 }else if(used.size<stock.length){
   pieces.push({runs:stock.filter(r=>!used.has(r)),bank:true});
 }
 if(!pieces.length)return;
 // For a grab or hammer strike the native code retains the original id.
 // For a line or volume leave the original id on the untouched remainder.
 const root=prefer?pieces.shift():pieces.pop();
 for(const p of pieces){
   const part=s.admit('furniture',p.runs,n.frame,n.seat,{solid:true,bay:n.bay});
   if(!p.bank)label(part,p.i===undefined?null:p);
   part.broken=true;
 }
 if(pieces.length){
   s.edit(n,root.runs);
   q.stats.itemBanks++;q.stats.itemOwners+=pieces.length;
 }
 // splitOff inherits the parent's flags during s.edit. Label only after
 // that transition so a remainder can be searched by the next action.
 if(!root.bank)label(n,root.i===undefined?null:root);
}

export function installTools(s,q){
 q.stats.tornBanks=0;q.stats.itemBanks=0;q.stats.itemOwners=0;q.stats.handProps=0;
 const blast=s.blast.bind(s);
 function nearby(x,y,z,r,nodes){
   if(Number.isFinite(x+y+z+r)&&r>0&&r<75)s.field.gather(x,y,z,r,nodes);
 }
 function prepare(x,y,z,r,line,fire=false){
   const nodes=new Set();
   let probe;
   if(line){
     const [x0,y0,z0]=line.origin,[dx,dy,dz]=line.dir;
     if(!Number.isFinite(line.depth)||line.depth<0||line.depth>300)return;
     for(let t=0;t<=line.depth+.45;t+=.45)
       nearby(x0+dx*t,y0+dy*t,z0+dz*t,r+.48,nodes);
     probe=swept(line,r);
   }else{
     // Include the outermost brick course for rough craters. Fire uses
     // its own range and combustible materials from the current rules.
     const R=fire?r+.0125:r*1.65+.2,d2=(R*U)**2;
     nearby(x,y,z,R,nodes);
     const hot=fire&&environment.book.combustible;
     probe=a=>(!fire||hot[a[6]])&&distance2(a,x*U,y*U,z*U)<=d2;
   }
   for(const n of nodes)if(bank(n))unpack(s,q,n,null,probe);
 }
 const sensor=s.touchFire;
 s.touchFire=(x,y,z,r)=>{
   sensor?.call(s,x,y,z,r);
   if(s.fires.size<=100)prepare(x,y,z,r,null,true);
 };
 s.blast=(...args)=>{
    const [x,y,z,r,,,line,,head]=args;
    if(head)unpack(s,q,head.owner,head.a);
    else prepare(x,y,z,r,line);
    const previous=q.fracture.bore;
    q.fracture.bore=line?{line,r}:null;
    try{return blast(...args);}
    finally{q.fracture.bore=previous;}
 };
 q.prepareTool=a=>{
   if(a.tool!==10&&a.tool!==7)return;
   if(!Number.isFinite(a.ox+a.oy+a.oz+a.dx+a.dy+a.dz))return;
   const h=trace(s,a.ox,a.oy,a.oz,a.dx,a.dy,a.dz,a.tool===7?3.25:a.mat===82?24:57);
   if(h&&bank(h.owner))unpack(s,q,h.owner,h.a);
   return h?.owner;
 };
 q.finishTool=(a,target,w)=>{
    if(a.tool!==10||!target.loose||target.propIndex===undefined||target.data.cells!==target.propCells)return;
    const b=w.state.hands?.get(a.owner)?.body||
       w.state.shells?.findLast(t=>t.owner===a.owner&&t.launched===s.f)?.body;
    if(!b||!b.units.some(u=>u.runs===target.runs))return;
    const j=target.roomLevel,f=features[target.frame.feature],i=target.propIndex;
    q.stats.handProps++;
    q.fracture.fittings.follow(b,target.runs,f.index,j,i,target.data.cells);
 };
}
