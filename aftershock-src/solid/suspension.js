import {breeze} from './draughtCode.js';
// The same conditions, source order and binary64 arithmetic apply in
// either path. A larger-than-usual plume retains the unbounded JS walk.
export function current(){
 if(typeof WebAssembly!=='object'||typeof atob!=='function')return null;
 try{
  const raw=atob(breeze),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const module=new WebAssembly.Module(bytes);
  const env={turnSin:Math.sin,turnCos:Math.cos,turnAtan:Math.atan2};
  const api=new WebAssembly.Instance(module,{env}).exports;
  const buffer=api.memory.buffer;
  const fronts=new Float64Array(buffer,api.FRONTS.value,16*32768);
  const jets=new Float64Array(buffer,api.JETS.value,12*32768);
  const rows=Array.from({length:maxJets},(_,i)=>new Float64Array(buffer,api.OUT.value+96*i,12));
  return {fronts,jets,advance:api.advance,
   mix(list,n){
    const limit=api.mix(n);
    for(let i=0;i<limit;i++)list[i]=rows[i];
    list.length=limit;
   }
  };
 }catch{return null;}
}
// Finite parcels suspended in a moving current. Each release has a
// fixed integrated yield. Expanding the front must dilute the fines.
// The integral of (1-r²/R²)² over a ball scales as R³.
export const maxJets=512;
const cells=16*6*12;
export const jetBins=new Uint32Array(cells+64*maxJets);
const ends=new Uint32Array(cells),bounds=new Int16Array(6*maxJets);
// Source records stay in their original storage until the final pass.
// A compact list of offsets preserves the order of the first arrival
// in each occupied cell, and therefore the order of every mixture.
let keys=new Float64Array(4096),slots=new Uint32Array(4096),order=new Uint32Array(1024);
const coarse=new Uint32Array(48*72*20);
const held=Array.from({length:maxJets},()=>new Float64Array(12));
function combine(p,a,b){
 const ar=p[a+3],br=p[b+3],av=ar*ar*ar,bv=br*br*br;
 const ma=av*(.01+p[a+8]+p[a+9]+p[a+10]),mb=bv*(.01+p[b+8]+p[b+9]+p[b+10]);
 const f=mb/(ma+mb);
 const x=p[a]-p[b],y=p[a+1]-p[b+1],z=p[a+2]-p[b+2];
 const radius=Math.min(7.,Math.sqrt(ar*ar+(br*br-ar*ar)*f+1.84*f*(1-f)*(x*x+y*y+z*z)));
 const inv=1/(radius*radius*radius);
 p[a]+=(p[b]-p[a])*f;
 p[a+1]+=(p[b+1]-p[a+1])*f;
 p[a+2]+=(p[b+2]-p[a+2])*f;
 p[a+4]+=(p[b+4]-p[a+4])*f;
 p[a+5]+=(p[b+5]-p[a+5])*f;
 p[a+6]+=(p[b+6]-p[a+6])*f;
 p[a+7]+=(p[b+7]-p[a+7])*f;
 p[a+3]=radius;
 p[a+8]=(p[a+8]*av+p[b+8]*bv)*inv;
 p[a+9]=(p[a+9]*av+p[b+9]*bv)*inv;
 p[a+10]=(p[a+10]*av+p[b+10]*bv)*inv;
 p[a+11]+=(p[b+11]-p[a+11])*f;
}
export function condense(list,p=null,total=0,wide=false){
 // The city passes the full-precision queue directly. A standalone
 // list keeps its original first parcel in every occupied cell.
 const generic=!p;
 if(generic){
  if(list.length<=maxJets)return;
  total=list.length;p=new Float64Array(12*total);
  for(let n=0;n<total;n++)p.set(list[n],12*n);
 }
 if(total>order.length){
  let size=order.length;
  while(size<total)size*=2;
  order=new Uint32Array(size);keys=new Float64Array(size*4);slots=new Uint32Array(size*4);
 }
 const mask=slots.length-1,shift=Math.clz32(mask);
 let shuffled=false;
 for(let scale=.85;total>maxJets;scale*=1.69){
  // At these scales opposing streams already share a cell. Sources
  // admitted by add() fit directly into 48 x 72 x 20 cells, even at
  // the first coarse step. Merging takes a convex combination of
  // positions, so no subsequent pass can escape this box.
  if(!generic&&!wide&&scale>4){
   coarse.fill(0);
   let n=0;
   for(let u=0;u<total;u++){
    const j=order[u];
    const x=Math.floor(p[j]/scale),z=Math.floor(p[j+2]/scale),y=Math.floor(p[j+1]/scale);
    const i=x+24+48*(z+46+72*y);
    const row=coarse[i];
    if(row)combine(p,row-1,j);
    else{coarse[i]=j+1;order[n++]=j;}
   }
   total=n;continue;
  }
  slots.fill(0);
  let n=0;
  for(let u=0;u<total;u++){
   const j=shuffled?order[u]:12*u;
   const octant=scale<3?(p[j+4]<0)+((p[j+5]<0)<<1)+((p[j+6]<0)<<2):0;
   const x=Math.floor(p[j]/scale),z=Math.floor(p[j+2]/scale),y=Math.floor(p[j+1]/scale);
   // At .85 m and above the clipped ranges span at most 216, 329
   // and 93 cells in x, z and y. Unbounded input keeps its wide key.
   const hash=x+256*(z+512*(y+128*octant));
   const key=generic||wide?x+4096*(z+4096*(y+1024*octant)):hash;
   let i=Math.imul(hash,0x9e3779b1)>>>shift;
   while(slots[i]!==0&&keys[i]!==key)i=(i+1)&mask;
   const row=slots[i];
   if(row)combine(p,row-1,j);
   else{keys[i]=key;slots[i]=j+1;order[n++]=j;}
  }
  shuffled=true;total=n;
 }
 for(let i=0;i<total;i++){
  const j=shuffled?order[i]:12*i;
  const a=generic?list[j/12]:held[i];
  for(let k=0;k<12;k++)a[k]=p[j+k];
  list[i]=a;
 }
 list.length=total;
}
// Prefix sums give every eight-cell region a contiguous list with
// no fixed quota per region. A radius of seven metres covers at most
// four of these five-metre bins in each direction.
export function binJets(list,originX,originZ,metres){
 const scale=.2/metres;
 ends.fill(0);
 for(let j=0;j<list.length;j++){
  const p=list[j],x=p[0]-originX,y=p[1],z=p[2]-originZ,r=p[3];
  const u=Math.max(0,Math.floor((x-r)*scale)),U=Math.min(15,Math.floor((x+r)*scale));
  const v=Math.max(0,Math.floor((y-r)*scale)),V=Math.min(5,Math.floor((y+r)*scale));
  const w=Math.max(0,Math.floor((z-r)*scale)),W=Math.min(11,Math.floor((z+r)*scale));
  const t=j*6;bounds[t]=u;bounds[t+1]=U;bounds[t+2]=v;bounds[t+3]=V;bounds[t+4]=w;bounds[t+5]=W;
  for(let k=w;k<=W;k++)for(let h=v;h<=V;h++)for(let i=u;i<=U;i++)ends[i+16*h+96*k]++;
 }
 let end=cells;
 for(let i=0;i<cells;i++){
  const total=ends[i];jetBins[i]=end|(total<<16);end+=total;ends[i]=end;
 }
 for(let j=list.length-1;j>=0;j--){
  const t=j*6;
  for(let k=bounds[t+4];k<=bounds[t+5];k++)for(let h=bounds[t+2];h<=bounds[t+3];h++)for(let i=bounds[t];i<=bounds[t+1];i++){
   jetBins[--ends[i+16*h+96*k]]=j+1;
  }
 }
 return end;
}
// The standalone form advances one parcel at its current age.
export function turn(a,dt){
 const row=[a.x,a.y,a.z,a.dx,a.dy,a.dz,0,a.life,a.age,0,0,a.swell,a.curl,a.foot,0,0];
 advanceHeads(row,16,dt);
 a.x=row[0];a.y=row[1];a.z=row[2];
 a.dx=row[3];a.dy=row[4];a.dz=row[5];
}
// Walk the live prefix backwards so a swap from the end never turns
// a head twice. Only a city batch ages the parcel and releases fines.
export function advanceHeads(a,end,dt,emit){
 for(let i=end-16;i>=0;i-=16){
  if(emit)a[i+8]+=dt;
  const age=a[i+8],progress=age/a[i+7];
  const strength=a[i+13],swell=a[i+11];
  const dx=a[i+3],dy=a[i+4],dz=a[i+5];
  const speed=Math.sqrt(dx*dx+dz*dz);
  const drag=1/(1+dt*(.221+.31*progress+.22*(1-strength)));
  // A portion of the horizontal impulse turns upwards as the edge
  // current rolls over rubble. The turn itself adds no speed.
  const aim=a[i+12]*Math.min(1.,Math.max(0.,progress*1.78-.098));
  const theta=Math.atan2(dy,Math.max(.001,speed));
  const roll=Math.min(Math.max(0,aim-theta),dt*(.46+.62*swell)*strength);
  const c=Math.cos(roll),s=Math.sin(roll);
  const scale=speed>.0001?Math.max(0.,c-s*dy/speed)*drag:0.;
  a[i+3]=dx*scale;a[i+5]=dz*scale;
  a[i+4]=(c*dy+s*speed)*drag-dt*(.14+.83*progress+.41*(1-strength));
  a[i]+=a[i+3]*dt;a[i+2]+=a[i+5]*dt;a[i+1]+=a[i+4]*dt;
  if(a[i+1]<.41){a[i+1]=.41;a[i+4]=Math.max(0.,-a[i+4]*.29);}
  if(!emit||progress<1&&age<a[i+9])continue;
  const f=Math.min(1,progress);
  a[i+9]=age+.094+(swell-.71)*.069;
  const size=Math.min(6.82,a[i+6]*(.824+f*1.51*swell));
  // Integrate the continuous source over the actual length of each
  // render step. A busy frame may span several simulation ticks.
  const amount=releaseFraction(f);
  const density=a[i+14]*(amount-a[i+15])/(size*size*size);
  a[i+15]=amount;
  emit(a[i],a[i+1],a[i+2],size,a[i+3]*.743,a[i+4]*.819,a[i+5]*.743,.56,density,0,.006,a[i+10]*(1.-f));
  if(f>=1){
   end-=16;
   if(i<end)a.copyWithin(i,end,end+16);
  }
 }
 return end;
}
export function releaseFraction(t){
 t=Math.min(1,Math.max(0,t));
 return t*t*(3-2*t);
}
