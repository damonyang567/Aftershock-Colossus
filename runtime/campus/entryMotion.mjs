import {nearEntry,inRunner,opening,stopped} from './entry.mjs';
import {leaves} from './entryStock.mjs';

// Sliding street doors are stock in the standing field, just like a wall.
// Animate by replacing equal-mass spans. A cut, split or release permanently
// disables the runner for this playthrough. Never reconstruct a broken door.
export function installEntries(s,q){
 const slots=[],busy=new Set();
 for(const {d,sliders,jambs} of s.site.entries){
   slots[d.f.index]={d,sliders,jambs,frameCells:jambs.data.cells,cells:sliders.data.cells,amount:0,target:0};
 }
 const stuck=p=>p.sliders.loose||p.jambs.loose||p.sliders.data.cells!==p.cells||p.jambs.data.cells!==p.frameCells;
 const stats=q.stats;
 stats.doorUses=0;
 q.entries={
    action({mat,x,y,z,alt}){
      const p=slots[mat];if(!p||stuck(p)||!nearEntry(p.d,x,y,z))return;
      const target=alt?p.d.length:0;
      if(p.target===target||!alt&&inRunner(p.d,x,y,z))return;
      p.target=target;busy.add(p);stats.doorUses++;
    },
    step(){
      for(const p of busy){
        if(stuck(p)||p.amount===p.target){busy.delete(p);continue;}
        const gap=p.target-p.amount;
        p.amount+=Math.sign(gap)*Math.min(2,Math.abs(gap));
        s.edit(p.sliders,leaves(p.d,p.amount));
        if(p.amount===p.target)busy.delete(p);
      }
    },
    snapshot(){
      const out=new Uint8Array(slots.length);
      for(const p of slots)if(p)out[p.d.f.index]=p.amount|(p.target?opening:0)|(stuck(p)?stopped:0);
      return out;
    },
    get active(){return busy.size>0;}
 };
}
