// Layout synthesis in public metre space. These are game sets inferred
// from the footprint and program, not architectural surveys of rooms.
import {inBlock,CELLS} from './records.mjs';
import {assembly,hasGallery,layoutKey} from './assembly.mjs';
export const usage={
 lecture:'教室',lab:'实验教室',library:'开架阅览室',study:'自习室',dorm:'宿舍',
 flat:'起居室',residence:'书房与客厅',office:'办公室',hall:'礼堂',art:'画室',archive:'展厅',
 dining:'餐厅',gym:'球场',pool:'泳场配套',basin:'水池实验厅',clinic:'诊室',lodge:'值班室',hotel:'客房',server:'机房'
};
export function useOf(f,j=0){
 const id=f.id,t=f.style;
 if(!f.district)return t==='town'?'residence':'flat';
 if(id==='109')return j<2?'dining':'dorm';
 if(id==='335')return j===0?'study':'library';
 if(id==='576')return 'library';
 if(id==='492'||id==='338'||id==='487'&&j<2||id==='498'&&!j||id==='301'&&!j)return 'hall';
 if(t==='museum'||id==='503'&&!j||id==='333'&&!j||id==='309')return 'archive';
 if(t==='arena'||t==='gym')return 'gym';
 if(t==='swim')return 'pool';
 if(t==='basin')return j?'lab':'basin';
 if(t==='art')return 'art';
 if(id==='262')return j?'office':'server';
 if(['558','471','408','415','410','571','565','573'].includes(id))return 'lab';
 if(t==='restaurant'||t==='crescent'||t==='song')return 'dining';
 if(t==='dorm'||t==='garden'||id==='210'||id==='378')return 'dorm';
 if(t==='condo')return 'flat';
 if(t==='guest'||t==='hotel')return j?'hotel':'office';
 if(t==='clinic')return 'clinic';
 if(t==='lodge')return 'lodge';
 if(['348','389','262T','258','339','340','342','343','344','345','346'].includes(id))return 'lecture';
 if(t==='college'||t==='faculty'||t==='academia'||t==='letters')return j%3===2?'office':'lecture';
 if(t==='red'||t==='black'||t==='villa'||id==='278')return 'residence';
 return 'office';
}
const cache=new WeakMap();
// Decompose the occupied part of the slabs into large axis-aligned bays.
// The same plan drives the integer solids, fixtures and camera stops.
function bestRect(a,W,H){
 const run=new Uint16Array(W+1),stack=new Uint16Array(W+1);
 let out=null,score=0;
 for(let z=0;z<H;z++){
   let n=0;
   for(let x=0;x<=W;x++){
     const h=run[x]=x===W||!a[z*W+x]?0:run[x]+1;
     while(n&&h<run[stack[n-1]]){
       const Y=run[stack[--n]],l=n?stack[n-1]+1:0,X=x-l;
       const w=Math.min(X,Y),s=X*Y*Math.min(1,w/5);
       if(s>score){score=s;out={x:l,z:z+1-Y,X,Y};}
     }
     stack[n++]=x;
   }
 }
 return out;
}
function rectangles(f){
 const a=f.bars;
 let x=Infinity,z=x,X=-x,Z=-x;
 for(let i=0;i<a.length;i+=4){
   x=Math.min(x,a[i]);z=Math.min(z,a[i+1]);X=Math.max(X,a[i+2]);Z=Math.max(Z,a[i+3]);
 }
 x/=CELLS;z/=CELLS;X/=CELLS;Z/=CELLS;
 const pitch=Math.min(1.04,Math.max(.36,Math.min(X-x,Z-z)/39));
 const W=Math.max(1,Math.ceil((X-x)/pitch)),H=Math.max(1,Math.ceil((Z-z)/pitch));
 const dx=(X-x)/W,dz=(Z-z)/H;
 const occ=new Uint8Array(W*H),work=new Uint8Array(W*H);
 for(let i=0;i<a.length;i+=4){
   const u=Math.max(0,Math.ceil((a[i]/CELLS-x)/dx-.5)),U=Math.min(W,Math.ceil((a[i+2]/CELLS-x)/dx-.5));
   const v=Math.max(0,Math.ceil((a[i+1]/CELLS-z)/dz-.5)),V=Math.min(H,Math.ceil((a[i+3]/CELLS-z)/dz-.5));
   for(let j=v;j<V;j++)occ.fill(1,j*W+u,j*W+U);
 }
 // Avoid the stepped inside face of the wall. Keep courtyards empty.
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
   const k=j*W+i;
   if(occ[k]&&occ[k-1]&&occ[k+1]&&occ[k-W]&&occ[k+W]&&inBlock(f,x+(i+.5)*dx,z+(j+.5)*dz))work[k]=1;
 }
 const rects=[];
 for(let i=0;i<(f.district?18:11);i++){
   let r=bestRect(work,W,H);
   if(!r&&!i){work.set(occ);r=bestRect(work,W,H);}
   if(!r)break;
   const u=r.X*dx,v=r.Y*dz;
   if(i&&(u*v<(f.district?18:20)||Math.min(u,v)<2.41))break;
   const spin=v>u;
   const cx=x+(r.x+r.X*.5)*dx,cz=z+(r.z+r.Y*.5)*dz;
   const t={x:cx,z:cz,w:(spin?v:u)-.16,d:(spin?u:v)-.16,spin};
   rects.push(t);
   for(let j=r.z;j<r.z+r.Y;j++)work.fill(0,j*W+r.x,j*W+r.x+r.X);
 }
 if(!rects.length)throw Error('Missing interior '+f.id);
 return {rects,x,z,X,Z};
}
export const at=(r,u,v)=>r.spin?[r.x-v,r.z+u]:[r.x+u,r.z+v];
export const rect=(r,u,v,w,d)=>{
 const [x,z]=at(r,u,v);
 return {x,z,w:r.spin?d:w,d:r.spin?w:d};
};
export function baseY(f,j){return j===0?Math.round(f.top*40)/40+.075:Math.round((f.top+j*f.rise)*40)/40;}
export const ceilingY=(f,j)=>Math.round((f.top+(j+1)*f.rise)*40)/40-(((j+1)%f.step===0||j===f.floors-1)?.325:.155);
function split(t,width){
 const n=Math.max(1,Math.round(t.d/width)),list=[];
 for(let j=0;j<n;j++){
   const [x,z]=at(t,0,(j+.5-n*.5)*t.d/n);
   list.push({...t,x,z,d:t.d/n-.06});
 }
 return list;
}
const open=new Set(['hall','gym','pool','basin','dining','archive','study','library','server']);
const widthFor=use=>use==='dorm'?5.97:use==='hotel'?7.22:use==='lecture'?11.35:use==='lab'?12.7:9.6;
function divide(f,p,use){
 const rooms=[],walls=[],halls=[];
 for(let h=0;h<p.rects.length;h++){
   const b=p.rects[h];
   const reserve=h===0?p.stair?.length||0:0;
   const [x,z]=at(b,-reserve*.5,0);
   const t={x,z,w:b.w-reserve,d:b.d,spin:b.spin};
   const minDepth=use==='dorm'?11.1:12;
   const large=open.has(use);
   if(large){
      rooms.push({...t,full:true,h});
      continue;
   }
   for(const r of split(t,f.district?18:24)){
     const two=r.d>=minDepth,pass=two?2.48:r.d>6.75?1.85:0;
     const d=two?(r.d-pass)*.5:r.d-pass;
     const n=Math.max(1,Math.floor((r.w+1.21)/(f.district?widthFor(use):14.5)));
     const W=r.w/n;
     const rail=two?0:r.d*.5-pass*.5;
     if(pass)halls.push({...r,v:rail,d:pass});
     for(let i=0;i<n;i++){
       const u=(i+.5-n*.5)*W;
       for(const side of two?[-1,1]:[-1]){
         const v=pass?rail+side*(d+pass)*.5:0;
         const [X,Z]=at(r,u,v);
         const door=pass&&W>=2.8?Math.min(1.39,W*.33):0;
         const room={x:X,z:Z,w:W-.19,d:d-.18,spin:r.spin,side,door,h,full:false};
         rooms.push(room);
         if(i>0&&d>2.38){
           const D=pass?d:d-1.33;
           walls.push({...rect(r,u-W*.5,v-(d-D)*.5,.152,D),spin:!r.spin});
         }
         if(door){
           const span=(W-door)*.5-.055;
           const z0=rail+side*pass*.5;
           for(const s of [-1,1])walls.push({...rect(r,u+s*(W+door)*.25,z0,span,.157),spin:r.spin});
         }
       }
     }
   }
 }
 rooms.sort((a,b)=>b.w*b.d-a.w*a.d);
 return {rooms,walls,halls};
}
export function planFor(f){
 let p=cache.get(f);if(p)return p;
 if(f.collar)return null;
 p=rectangles(f);
 const main=p.rects[0],rise=f.rise;
 if(f.floors>1&&main.w>=5.81&&main.d>2.87){
   const count=2*Math.ceil(rise/.418),step=Math.min(.316,Math.max(.209,(main.w*.43-.66)/(count/2)));
   const span=step*count*.5,length=span+2.22;
   const entry=main.w*.5-length+1.06;
   const space=rect(main,entry+span*.5+.49,.0,span+1.12,2.73);
   p.stair={r:main,count,step,span,entry,length,space};
 }
 p.uses=new Map();
 for(let j=0;j<f.floors;j++){
   const use=useOf(f,j),key=layoutKey(f,j,use);
   if(!p.uses.has(key)){
     const layer=divide(f,p,use);
     if(hasGallery(f)&&j<2)layer.venue=assembly(f,layer.rooms[0],j===1);
     p.uses.set(key,layer);
   }
 }
 p.area=p.rects.reduce((a,r)=>a+r.w*r.d,0);
 p.range=.5*Math.hypot(p.X-p.x,p.Z-p.z);
 cache.set(f,p);
 return p;
}
export function floorFor(f,j){
 return planFor(f).uses.get(layoutKey(f,j,useOf(f,j)));
}
