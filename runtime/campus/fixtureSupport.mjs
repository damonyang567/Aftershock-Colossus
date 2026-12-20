// A shelf must not be held up by a desk at the opposite end of a floor.
// Keep compact initial nodes. Revisit only feet above edited deck faces,
// then move the very same stock into Mechanics, without minting new matter.
import {features} from './records.mjs';
import {baseY,ceilingY} from './spaces.mjs';
import {kit} from './roomKits.mjs';
import {fixtureStock} from './roomStock.mjs';
import {contactEdges} from './contactEdges.mjs';
import {matching} from './roomMotion.mjs';
import {count,U} from '../../aftershock-src/solid/runs.js';

function contact(a,tops){
 let area=0;
 for(const b of tops){
   const w=Math.min(a[3],b[3])-Math.max(a[0],b[0]);
   if(w<=0)continue;
   const d=Math.min(a[5],b[5])-Math.max(a[2],b[2]);
   if(d>0)area+=w*d;
 }
 return area;
}
function unstable(runs,job,tops,s){
 let feet=0,grounded=0,x=0,z=0,X=0,Z=0;
 for(const a of runs){
   if(a[1]!==job.y)continue;
   const u=.5*(a[0]+a[3]),v=.5*(a[2]+a[5]);
   feet++;x+=u;z+=v;
   let ok=contact(a,tops)>0;
   if(!ok&&job.j===0){
     // A freshly cut tile can still have solid soil just underneath.
     const hit=s.field.ray(u/U,(job.y-.1)/U,v/U,0,-1,0,6/U);
     ok=hit?.owner?.kind==='road';
   }
   if(ok){grounded++;X+=u;Z+=v;}
 }
 if(!feet||grounded===feet)return null;
 // A missing foot on one end of an ordinary two-leg table tips it.
 // A bench that still has both ends resting on material stays in place.
 if(grounded&&grounded*2>feet)return null;
 if(grounded){
   const dx=x/feet-X/grounded,dz=z/feet-Z/grounded,L=Math.hypot(dx,dz);
   if(L<8)return null;
   return [dx/L,dz/L];
 }
 return [0,0];
}
// For a two-ended table the support interval of the remaining stock is
// sufficient. Only consider this after an actual material cut. A tiny nick
// or one untouched strip on both ends must not knock the assembly over.
const sawnTags=new Set(['desk','pupil','meal','computer','bench','coffee','board','menu','exhibit']);
function overhang(n,t,y){
 if(!sawnTags.has(t.tag)||n.data.cells>=n.propCells||n.bounds[4]<y+7)return;
 const k=Math.abs(Math.cos(t.angle))>.5?0:2;
 let l=Infinity,r=-Infinity;
 for(const a of n.runs)if(a[1]===y){
   l=Math.min(l,a[k]);r=Math.max(r,a[k+3]);
 }
 if(l>=r)return;
 const cx=U*(k?n.data.z:n.data.x),arm=cx-Math.max(l,Math.min(r,cx));
 if(Math.abs(arm)<3)return;
 return k?[0,Math.sign(arm)]:[Math.sign(arm),0];
}
const whole=n=>!n.loose&&n.count>0;
const bound=(b,r)=>{
 b.x=Math.min(b.x,r[0]);b.z=Math.min(b.z,r[2]);b.X=Math.max(b.X,r[3]);b.Z=Math.max(b.Z,r[5]);
};
export class FixtureSupport{
 constructor(fracture){
   this.host=fracture;this.pending=new Map();this.sawn=new Map();
   this.hidden=new Set();this.upload=new Uint32Array(0);
   Object.assign(fracture.q.stats,{floorChecks:0,freeFurniture:0,tippedFurniture:0,sawnFurniture:0});
 }
 hide(n){
   const f=features[n.frame.feature];
   this.hidden.add((f.roomSlot+n.roomLevel)*65536+n.propIndex);
 }
 // Let the native solver finish all the cuts and island splits from this
 // action before looking at a cantilevered remnant. Keep its real volume,
 // including any missing part of the top and the newly exposed saw cut.
 saw(n){
   if(n.kind==='furniture'&&n.propIndex!==undefined&&!n.loose&&n.data.cells<n.propCells&&!this.sawn.has(n))
      this.sawn.set(n,this.host.s.f+2);
 }
 tipSawn(limit){
   const {s,q}=this.host;
   for(const [n,due] of this.sawn){
     if(!limit||due>s.f)break;
     this.sawn.delete(n);
     if(!whole(n))continue;
     const f=features[n.frame.feature],j=n.roomLevel,i=n.propIndex;
     const a=kit(f,j)[i],h=baseY(f,j),tip=overhang(n,a,Math.round(h*40));
     if(!tip)continue;
     const runs=n.runs,cells=n.data.cells;
     const template=fixtureStock(a,h,ceilingY(f,j));
     const cuts=cells>n.propCells*.49&&this.host.itemCuts(n,template,n.propCells-cells);
     // Retire only this item's rest mesh. Other parts broken off the
     // assembly by the game already have separate, native transforms.
     n.sawn=true;s.unpin(n);
     const b=s.add([{runs,kind:'furniture',bay:-1,seat:n.seat}]);
     if(b){
       b.campusFall=true;b.wx+=tip[1]*1.42;b.wz-=tip[0]*1.42;
       if(cuts?.length)this.host.fittings.follow(b,runs,f.index,j,i,cells,true,cuts);
       else contactEdges(b,true);
     }
     limit--;q.stats.sawnFurniture++;
   }
   return limit;
 }
 note(n,removed){
   if(n.kind!=='slab'||!n.frame)return;
   const f=features[n.frame.feature];if(!f?.district||f.collar)return;
   const j=n.inside?n.roomLevel:n.seat*f.step;
   if(j<0||j>=f.floors)return;
   const h=baseY(f,j),y=Math.round(h*40),slot=f.roomSlot+j;
   let b=this.pending.get(slot);
   for(const r of removed){
     if(r[4]!==y)continue;
     if(!b){
       b={f,frame:n.frame,j,h,y,slot,x:Infinity,z:Infinity,X:-Infinity,Z:-Infinity,next:0};
       this.pending.set(slot,b);
     }else if(b.next)b.next=0;
     bound(b,r);
   }
 }
 visit(job,limit){
   const {frame,f,j,h,y,slot}=job,{s,q}=this.host;
   const tops=[],rows=[[],[]];
   for(const n of frame.nodes){
     if(!whole(n))continue;
     if(n.kind==='furniture'&&n.roomLevel===j&&(n.inside===2||n.inside===4))
        rows[n.inside>>>2].push(n);
     if(n.kind==='slab'&&n.bounds[4]===y)for(const r of n.runs)if(r[4]===y)tops.push(r);
   }
   if(!rows[0].length&&!rows[1].length)return 0;
   const set=kit(f,j),Y=ceilingY(f,j);
   let total=0;
   for(let i=job.next;i<set.length;i++){
     const a=set[i],key=slot*65536+i;
     if(!a.core||this.hidden.has(key)||a.tag==='stage'||a.tag==='curtain')continue;
     if((a.x+a.w*.5)*40<job.x||(a.x-a.w*.5)*40>job.X||
        (a.z+a.d*.5)*40<job.z||(a.z-a.d*.5)*40>job.Z)continue;
     const parts=fixtureStock(a,h,Y);
     const tip=unstable(parts,job,tops,s);
     if(!tip)continue;
     for(const n of rows[a.k&1]){
        if(!whole(n))continue;
        // A broken prop belongs to the original island solver. Its
        // decoration must never reappear as a pristine piece.
        const runs=matching(parts,n.runs);
        if(!runs)continue;
        const cells=runs.reduce((v,t)=>v+count(t),0),old=n.data.kg;
        this.host.extract(n,cells);
        const used=new Set(runs);
        this.host.editStock(n,n.runs.filter(r=>!used.has(r)));
        s.fallen+=cells;s.detachedKg+=old-n.data.kg;
        this.hidden.add(key);q.stats.freeFurniture++;
        const body=s.add([{runs,kind:'furniture',bay:-1,seat:n.seat}]);
        if(body){
           body.campusFall=true;
           body.vy-=.075;
           if(tip[0]||tip[1]){
              body.wx+=tip[1]*1.74;body.wz-=tip[0]*1.74;
              q.stats.tippedFurniture++;
           }
           this.host.fittings.follow(body,runs,f.index,j,i,cells,!!(tip[0]||tip[1]));
        }
        total++;break;
     }
     if(total>=limit){
        if(i+1<set.length){job.next=i+1;this.pending.set(slot,job);}
        break;
     }
   }
   return total;
 }
 step(){
   const {s,q}=this.host;
   let take=this.tipSawn(s.moves.awake>96?2:7);
   let cycles=0;
   while(this.pending.size&&take&&cycles++<4){
      const [id,job]=this.pending.entries().next().value;
      this.pending.delete(id);
      q.stats.floorChecks++;
      take-=this.visit(job,take);
      if(this.pending.has(id))break;
   }
 }
 snapshot(){
   if(this.upload.length!==this.hidden.size)this.upload=Uint32Array.from(this.hidden);
   return this.upload;
 }
}
