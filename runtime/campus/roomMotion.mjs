// Furniture released from a cut bay uses the real, debited spans. Only a
// completely recovered set can retain its original legs, drawers and trim.
// Partially crushed pieces stay on the ordinary material/debris path.
import {contactEdges} from './contactEdges.mjs';
import {count} from '../../aftershock-src/solid/runs.js';
import {features,FITTING_START,FITTING_LIMIT} from './records.mjs';
import {baseY,ceilingY} from './spaces.mjs';
import {kit} from './roomKits.mjs';
import {fixtureStock} from './roomStock.mjs';

const cache=new WeakMap();
const portable=new Set(['desk','locker','bed','closet','coffee','lectern','board','menu','exhibit','pupil','podium','loft','shelf','computer','bench','case','meal','sofa','easel','rack','audience',
 'daisTable','bookcase','clinical','console','trolley','plantpot','pigeonholes','copier','teaSet','writing','water','nightstand','vanity','hallChair','screen','poolGear','poolLocker','poolBench','officeChair','classChair','canteenChair']);
function catalogue(f,j){
 const items=kit(f,j);if(cache.has(items))return cache.get(items);
 const rows=[[],[]];
 for(let i=0;i<items.length;i++){
   const a=items[i];if(!a.core||!portable.has(a.tag)||a.width>4.24)continue;
   // Layouts repeat vertically. Store relative membership only. Actual
   // coordinates including the ground floor cap are evaluated per floor.
   rows[a.k&1].push({a,i});
 }
 cache.set(items,rows);return rows;
}
const within=(a,b)=>a[6]===b[6]&&a[0]>=b[0]&&a[3]<=b[3]&&a[1]>=b[1]&&a[4]<=b[4]&&a[2]>=b[2]&&a[5]<=b[5];
export function matching(template,stock,used){
 const found=[];
 for(const box of template){
   let cells=count(box);
   for(const r of stock){
     if(used?.has(r)||!within(r,box))continue;
     if(!found.includes(r)){found.push(r);cells-=count(r);}
     if(!cells)break;
   }
   if(cells!==0)return null;
 }
 return found;
}
export class RoomMotion{
 constructor(s,q){
   this.s=s;this.q=q;
   this.slots=Array(FITTING_LIMIT).fill(null);this.count=0;this.tick=-1;this.queued=0;
   Object.assign(q.stats,{fittings:0,fittingCells:0,fittingRetired:0,fittingPeak:0});
 }
 follow(b,runs,f,j,i,cells,dense=false,cuts=null){
   if(dense||this.count<FITTING_LIMIT&&this.s.moves.awake<96)contactEdges(b,dense);
   if(this.count===FITTING_LIMIT)return;
   const index=this.slots.indexOf(null),st=this.q.stats;
   this.slots[index]={b,runs,f,j,i,cuts,slot:FITTING_START+index};
   this.count++;st.fittings++;st.fittingCells+=cells;
   st.fittingPeak=Math.max(st.fittingPeak,this.count);
 }
 take(n,stock,dx,dz,force,contact){
   const s=this.s,st=this.q.stats;
   if(n.kind!=='furniture'||n.inside!==2&&n.inside!==4||!stock.length)return stock;
   if(s.f!==this.tick){this.queued=0;this.tick=s.f;}
   const limit=s.moves.awake>109||s.moves.all.length>218?1:3;
   if(this.count>=FITTING_LIMIT||s.moves.awake>178||this.queued>=limit)return stock;
   const j=n.roomLevel,f=features[n.frame.feature],y=baseY(f,j),ceiling=ceilingY(f,j);
   const rows=catalogue(f,j)[n.inside===2?0:1],used=new Set();
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
   for(const r of stock){
     x0=Math.min(x0,r[0]);x1=Math.max(x1,r[3]);z0=Math.min(z0,r[2]);z1=Math.max(z1,r[5]);
   }
   for(const {a,i} of rows){
     if(a.x*40<x0||a.x*40>x1||a.z*40<z0||a.z*40>z1)continue;
     const runs=matching(fixtureStock(a,y,ceiling),stock,used);
     if(!runs)continue;
     let cells=0;
     for(const r of runs){used.add(r);cells+=count(r);}
     const b=s.add([{runs,kind:'furniture',bay:-1,seat:n.seat}]);
     // A direct cut was just logged as burnt volume. Its intact subset
     // now lives in Mechanics (or the native fallback grain buffer).
     if(contact){s.burnt-=cells;st.contactStock+=cells;}
     this.queued++;
     if(b){
       const u=Math.imul(i*319+n.id+s.f,2654435761)>>>0;
       const speed=(contact?1.68:1.04)*force*(.74+(u&255)/318)/Math.max(1,Math.sqrt(b.kg/477));
       const spin=(.61+((u>>>16)&255)/221)*force,sign=u&1?-1:1;
       b.vx+=dx*speed;b.vz+=dz*speed;b.vy+=contact?.96*speed:-.26;
       b.wx+=dz*spin;b.wz-=dx*spin;b.wy+=spin*sign*.59;
       b.campusFall=true;
       this.follow(b,runs,f.index,j,i,cells);
     }
     if(this.count===FITTING_LIMIT||this.queued>=limit)break;
   }
   return used.size?stock.filter(r=>!used.has(r)):stock;
 }
 // Test the original body reference, not just its integer id. The model
 // retires in the same snapshot as its parent when the item breaks again.
 write(words,visible,pose,state,maxRecords){
   if(!this.count)return;
   const objects=[];
   for(let k=0;k<this.slots.length;k++){
     const e=this.slots[k];if(!e)continue;
     const {b,runs,f,j,i,slot}=e;
     if(this.s.moves.byID[b.id]!==b||!b.units.some(u=>u.runs===runs)){
        this.slots[k]=null;this.count--;this.q.stats.fittingRetired++;continue;
     }
     const start=words.length/4,holes=e.cuts?.length||0;
     if(start+holes*2+4>maxRecords)continue;
     if(holes){
       for(const c of e.cuts)words.push(c[0],c[1],c[2],1,c[3],c[4],c[5],0);
       state.openings+=holes;
     }
     pose(words,b,1);
     visible[slot]=1|(holes<<8)|(1<<13)|(start<<16);
     // Distance and visibility use the current position, not the old room.
     objects.push(f,j,i,slot,b.x*2,b.y*2,b.z*2,b.id);
     state.moving++;
   }
   if(objects.length)state.objects=new Float32Array(objects);
 }
}
