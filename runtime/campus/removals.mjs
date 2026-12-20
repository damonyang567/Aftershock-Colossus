// The base game's tools edit a surviving node through Solver.edit. Work
// from its old and new stock, not the radius of the tool effect. This also
// catches chips removed by a secondary collision with a falling slab.
import {subtract,count} from '../../aftershock-src/solid/runs.js';
export function subtractStock(old,kept,expected){
 if(expected<=0||!old.length||!kept.length)return null;
 const same=new Set(kept),out=[],removed=[];
 let total=0,work=0;
 const residual=old.filter(r=>!same.has(r));
 if(!residual.length)return null;
 // Most of the long walls and tall roof courses are bitwise unchanged.
 // Only walk the replacements. The original spans partition the surface.
 const original=new Set(old);
 const slices=kept.filter(r=>!original.has(r));
 for(const a of residual){
   let pieces=[a],scratch=[];
   for(const b of slices){
     if(++work>250000)return null;
     if(a[0]>=b[3]||b[0]>=a[3]||a[1]>=b[4]||b[1]>=a[4]||a[2]>=b[5]||b[2]>=a[5])continue;
     scratch.length=0;removed.length=0;
     for(const r of pieces)subtract(r,b,scratch,removed);
     [scratch,pieces]=[pieces,scratch];
     if(!pieces.length)break;
     if(pieces.length>2400)return null;
   }
   for(const r of pieces){out.push(r);total+=count(r);}
   if(total>expected||out.length>4000)return null;
 }
 // Edited stock can be rebuilt, moved or have overlapping span boundaries.
 // In those cases fall back to the actual material instead of hiding more
 // or less than was removed under a guessed opening.
 return total===expected?out:null;
}
export function trackSolverEdits(s,q,faces){
 const edit=s.edit.bind(s),admit=s.admit.bind(s),fracture=q.fracture;
 fracture.editStock=edit;
 const unpin=s.unpin.bind(s);
 s.unpin=n=>{
    if(n.frame&&!n.loose&&n.kind==='slab')fracture.support.note(n,n.runs);
    if(n.frame&&!n.loose&&n.kind==='furniture'&&n.propIndex!==undefined&&(n.sawn||n.propCells===n.data.cells)){
      // Detached stock is released by the solver before a render packet
      // is necessarily requested. Retire exactly this assembly while its
      // runs and original volume are still available.
      fracture.support.hide(n);
      const group=faces.get(n);
      for(const f of group||[])if(f.members?.delete(n))f.missing+=n.data.cells;
    }
    return unpin(n);
 };
 q.stats.toolOpenings=0;q.stats.stockFallbacks=0;q.stats.splitSupports=0;
 // The native island splitter admits disjoint components under new ids
 // immediately before editing the original node. Keep the entire family
 // until each member has actually left the building or been cut.
 const extra=[];
 s.admit=(kind,runs,frame,seat,opt)=>{
   const n=admit(kind,runs,frame,seat,opt);
   if(n&&frame&&kind!=='capital')extra.push(n);
   return n;
 };
 s.edit=(node,keep,...args)=>{
   const tracked=node.frame&&!node.loose&&faces.get(node);
   const before=tracked&&node.runs,cells=tracked&&node.data.cells;
   const additions=tracked&&extra.length?extra.filter(n=>n.broken&&n.frame===node.frame&&n.seat===node.seat&&n.kind===node.kind):null;
   extra.length=0;
   const result=edit(node,keep,...args);
   if(tracked&&node.data.cells<cells){
     if(!keep.length&&!additions?.length&&node.propIndex!==undefined){
       fracture.support.hide(node);fracture.extract(node,cells);
       q.stats.toolOpenings++;return result;
     }
     let removed,loss=cells-node.data.cells;
     if(additions?.length){
       const full=keep.slice();
       for(const n of additions){loss-=n.data.cells;full.push(...n.runs);}
       removed=loss>0?subtractStock(before,full,loss):loss===0?[]:null;
       if(removed){
          for(const n of additions){
            faces.set(n,tracked);
            for(const f of tracked){
              f.members??=new Set([f.n]);
              f.members.add(n);
            }
            fracture.splitOff(node,n);
            q.stats.splitSupports++;
          }
       }
     }else if(keep.length)removed=subtractStock(before,keep,loss);
     else if(tracked.some(f=>f.members))removed=before;
     else{
        if(node.kind==='slab')fracture.support.note(node,before);
        return result;
     }
     if(removed){
       if(removed.length)fracture.support.saw(node);
       fracture.cutaway(node,removed,true);
       if(removed.length)q.stats.toolOpenings++;
     }else q.stats.stockFallbacks++;
   }
   return result;
 };
}
