import {environment} from './conditions.js';
// A sparse free surface with several independent levels per column.
// Positions are in metres, volume in litres. A cell only exchanges with
// a neighbour reached along the exposed surface. Where the floor ends
// the outgoing flux becomes a falling parcel again.
import {S,U} from './runs.js';
const STEP=25*S,INV=1/STEP,AREA=STEP*STEP*1000,INV_AREA=1/AREA;
const TILE_SCALE=(.25/AREA)*16384,INV_16384=1/16384;
export const PITCH=STEP;
const key=(i,j,y)=>i+2048*j+4194304*Math.round(y*U);
const DX=new Int8Array([-1,1,0,0]);
const DZ=new Int8Array([0,0,-1,1]);
// A corner samples the eight tiles on the same horizontal plane.
// These neighbours survive a change in water height. Flow edges may
// follow a step or spill onto a different floor and are independent.
const OFFSETS=[-2049,-2048,-2047,-1,1,2047,2048,2049];
const CARDINAL=new Uint8Array([3,4,1,6]);
const WIDE=9840,CAP=WIDE+1;
// Bit flags per tile in _flags[id]:
// F_FLAT permits walls. F_OPEN requires four clear same-level edges.
const F_QUIET=1,F_FLAT=2,F_LIVE=4,F_TOUCHED=8,F_OPEN=16;
// At cl > .20 and head >= MIN_HEAD the three limits are at least
// .02025, .041 and .082 litres, all above the .018 transfer cutoff.
const MIN_HEAD=.0019;
function flow(head,depth,depthFlow,avail,twoG){
 return Math.min(head*(AREA*.222),avail,depthFlow*Math.sqrt(twoG*Math.min(head,depth))+.082);
}
function receive(nb,v,delta,flags,touched,n){
 delta[nb]+=v;
 if(!(flags[nb]&F_TOUCHED)){flags[nb]|=F_TOUCHED;touched[n++]=nb;}
 return n;
}
// Only quiet tiles can be asleep. A quiet tile with splash is still
// live, and the dry sentinel has no flags.
function wake(id,flags,live,n){
 const f=flags[id];
 if(f&F_QUIET){
  flags[id]=(f&~F_QUIET)|F_LIVE;
  if(!(f&F_LIVE))live[n++]=id;
 }
 return n;
}
export class Drainage{
 constructor(field,bounds){
  this.bounds=bounds;
  this.field=field;this.tiles=new Map();this.rev=0;this.active=0;
  this.lost=0;this.checked=0;this.epoch=0;this.total=0;this.revision=0;
  // Dense Structure-of-Arrays backing store (index 0 is permanent dry sentinel with l[0]=0).
  this._count=0;
  this._free=[];
  this._objs=new Array(CAP);
  this._ci=new Int16Array(CAP);
  this._cj=new Int16Array(CAP);
  this._x=new Float32Array(CAP);
  this._z=new Float32Array(CAP);
  this._y=new Float64Array(CAP);
  this._h=new Float64Array(CAP);
  this._l=new Float64Array(CAP);
  this._delta=new Float64Array(CAP);
  this._r=new Float32Array(CAP);
  this._splash=new Float32Array(CAP);
  this._key=new Float64Array(CAP);
  this._rev=new Int32Array(CAP);
  this._checked=new Int32Array(CAP);
  this._flags=new Uint8Array(CAP);
  this._ring=new Int32Array(CAP*8);
  this._probeY=new Float64Array(CAP);
  this._probeEpoch=new Int32Array(CAP);
  // Type 0=blocked, 1=same-level, 2=drop-off, 3=other-level.
  this._eType=new Uint8Array(CAP*4);
  this._eY=new Float64Array(CAP*4);
  this._eKey=new Float64Array(CAP*4);
  // Compact active/touched index lists & zero-alloc spawn staging buffers.
  this._live=new Int32Array(CAP);this._liveN=0;
  this._touched=new Int32Array(CAP);this._touchedN=0;
  // Even duplicate targets count toward the tiles.size + nextN cap.
  this._nextI=new Int16Array(WIDE);
  this._nextJ=new Int16Array(WIDE);
  this._nextY=new Float64Array(WIDE);
  this._nextK=new Float64Array(WIDE);
  this._nextV=new Float64Array(WIDE);
 }
 _alloc(i,j,y,k){
  const id=this._free.length?this._free.pop():++this._count;
  const obj={idx:id,l:0};
  this._objs[id]=obj;
  this._ci[id]=i;this._cj[id]=j;
  this._x[id]=(i+.5)*STEP;this._z[id]=(j+.5)*STEP;
  this._y[id]=y;this._h[id]=y;this._l[id]=0;this._delta[id]=0;
  this._r[id]=0;this._splash[id]=0;this._key[id]=k;
  this._probeEpoch[id]=-1;this._rev[id]=-1;this._checked[id]=-1;this._flags[id]=F_FLAT;
  const ring=this._ring,r8=id<<3,tiles=this.tiles;
  for(let m=0;m<8;m++){
   const other=tiles.get(k+OFFSETS[m]);
   if(other){
    const oid=other.idx;
    ring[r8+m]=oid;
    ring[(oid<<3)+(7-m)]=id;
   }else{
    ring[r8+m]=0;
   }
  }
  tiles.set(k,obj);
  return id;
 }
 _unlink(id){
  const ring=this._ring,flags=this._flags,live=this._live,r8=id<<3;
  for(let m=0;m<8;m++){
   const oid=ring[r8+m];
   if(oid){
    ring[(oid<<3)+(7-m)]=0;
    const f=flags[oid]&~F_QUIET;
    if(!(f&F_LIVE)){flags[oid]=f|F_LIVE;live[this._liveN++]=oid;}
    else flags[oid]=f;
   }
   ring[r8+m]=0;
  }
 }
 ground(i,j,y,rise=.12,reach=.44){
  const x=(i+.5)*STEP,z=(j+.5)*STEP;
  if(this.field.at(x,y+rise,z))return null;
  const h=this.field.ray(x,y+rise,z,0,-1,0,reach,false);
  if(!h)return -100;
  return Math.round((y+rise-h.d)*U)*S;
 }
 deposit(x,y,z,volume,energy=0){
  if(!volume)return;
  const i=Math.floor(x*INV),j=Math.floor(z*INV);
  const level=this.ground(i,j,y,.102,.62);
  const a=this.bounds;
  if(level===null||level===-100||y<environment.book.floor-.16||(a?x<a[0]||z<a[1]||x>a[2]||z>a[3]:Math.abs(x)>54||Math.abs(z)>51))return false;
  const idKey=key(i,j,level);
  let obj=this.tiles.get(idKey);
  let id;
  if(!obj){
   if(this.tiles.size>=WIDE){this.lost+=volume;return true;}
   id=this._alloc(i,j,level,idKey);
   obj=this._objs[id];
  }else{
   id=obj.idx;
  }
  const f=this._flags[id]&~F_QUIET;
  if(!(f&F_LIVE)){this._flags[id]=f|F_LIVE;this._live[this._liveN++]=id;}
  else this._flags[id]=f;
  const nl=this._l[id]+volume;
  this._l[id]=nl;obj.l=nl;
  this._h[id]=this._y[id]+nl*INV_AREA;
  const sp=this._splash[id]+energy*.085;
  this._splash[id]=sp<1?sp:1;
  this.revision++;this.total+=volume;this.active=111;return true;
 }
 // A blast can destroy a ledge, open a drain, or build a new dam.
 // Never reuse an edge after the geometry it crosses has changed.
 disturb(){if(this.tiles.size){this.rev++;this.active=111;}}
 _edges(id){
  const ci=this._ci[id],cj=this._cj[id],cy=this._y[id],cx=this._x[id],cz=this._z[id];
  const e4=id<<2,r8=id<<3,rev=this.rev,epoch=this.epoch;
  const eType=this._eType,eY=this._eY,eKey=this._eKey;
  const field=this.field;
  let flat=F_FLAT|F_OPEN;
  for(let e=0;e<4;e++){
   const dx=DX[e],dz=DZ[e],ni=ci+dx,nj=cj+dz;
   // Sources sharing this ring neighbour have the same probe height.
   // Cache only the vertical ray for this step. Each approach can
   // still meet a different wall between the two cell centres.
   const nb=this._ring[r8+CARDINAL[e]];
   let ny;
   if(nb&&this._probeEpoch[nb]===epoch)ny=this._probeY[nb];
   else{
    ny=this.ground(ni,nj,cy,.112,.424);
    if(nb&&ny!==null){this._probeEpoch[nb]=epoch;this._probeY[nb]=ny;}
   }
   if(ny===null){eType[e4+e]=0;flat&=~F_OPEN;continue;}
   // The skyline can prove the short horizontal segment is clear.
   const low=(cy>ny?cy:ny)+.059;
   if(!field.above?.(cx,low-1e-7,cz,cx+dx*STEP,cz+dz*STEP)&&field.ray(cx,low,cz,dx,0,dz,STEP,false)){
    eType[e4+e]=0;flat&=~F_OPEN;continue;
   }
   // Only a stair needs a key outside the ring.
   if(ny===cy)eType[e4+e]=1;
   else{
    flat=0;
    if(ny===-100)eType[e4+e]=2;
    else{eType[e4+e]=3;eY[e4+e]=ny;eKey[e4+e]=key(ni,nj,ny);}
   }
  }
  this._flags[id]=(this._flags[id]&~(F_QUIET|F_FLAT|F_OPEN))|flat;
  this._rev[id]=rev;
 }
 step(pour){
  if(!this.active)return;
  this.revision++;this.epoch++;this.active--;
  const tiles=this.tiles,l=this._l,y=this._y,h=this._h,delta=this._delta;
  const rArr=this._r,splash=this._splash,flags=this._flags,ring=this._ring;
  const revArr=this._rev,checkedArr=this._checked,objs=this._objs;
  const cxArr=this._x,czArr=this._z,ciArr=this._ci,cjArr=this._cj;
  const eType=this._eType,eY=this._eY,eKey=this._eKey;
  const live=this._live,touched=this._touched;
  const nextI=this._nextI,nextJ=this._nextJ,nextY=this._nextY,nextK=this._nextK,nextV=this._nextV;
  // Every accepted transfer exceeds the .01 litre sleep threshold.
  let nextN=0,moved=false;
  const rev=this.rev;
  if(this.checked!==rev){
   this.checked=rev;
   const field=this.field,hasStamp=typeof field.surfaceStamp==='function';
   const priorFree=this._free.length;
   for(const obj of tiles.values()){
    const id=obj.idx;
    // All five floor tests and four horizontal links stay inside
    // this square. Keep both the floor and the links when no column
    // in its footprint changed since we last verified this tile.
    const stamp=hasStamp?field.surfaceStamp(cxArr[id],czArr[id],STEP):-1;
    if(stamp>=0&&stamp===checkedArr[id]){revArr[id]=rev;continue;}
    // The distant blocks still stir on every disturbance. Preserve
    // that same order and flow, but avoid nine identical terrain
    // queries if the supporting street and all four lips survived.
    const outer=stamp<0&&field.poolStamp?field.poolStamp(cxArr[id],czArr[id],STEP):-1;
    const same=outer>=0&&outer===checkedArr[id]&&revArr[id]>=0;
    if(same)revArr[id]=rev;
    checkedArr[id]=stamp>=0?stamp:outer;
    if(same||this.ground(ciArr[id],cjArr[id],y[id],.076,.16)===y[id]){
     const f=flags[id]&~F_QUIET;
     if(!(f&F_LIVE)){flags[id]=f|F_LIVE;live[this._liveN++]=id;}
     else flags[id]=f;
     continue;
    }
    const vol=l[id],cx=cxArr[id],cy=y[id],cz=czArr[id];
    tiles.delete(this._key[id]);this._unlink(id);
    objs[id]=null;l[id]=0;delta[id]=0;rArr[id]=0;splash[id]=0;flags[id]=0;
    this._free.push(id);
    this.total-=vol;
    pour(cx,cy+.032,cz,0,-.34,0,vol);
   }
   // Purge freed slots before a staged allocation can reuse the same
   // index and append it twice, overflowing the fixed touched list.
   if(this._free.length!==priorFree){
    let keep=0;
    for(let n=0;n<this._touchedN;n++){
     const id=touched[n];
     if(flags[id]&F_TOUCHED)touched[keep++]=id;
    }
    this._touchedN=keep;
   }
  }
  const twoG=2*environment.book.gravity;
  const flowScale=.074*1000*STEP,stepOff=STEP*.78;
  let keepLive=0,touchedN=this._touchedN;
  const liveN=this._liveN;
  for(let idx=0;idx<liveN;idx++){
   const id=live[idx];
   let f=flags[id];
   if(!(f&F_LIVE))continue;
   let sp=splash[id];
   if(sp>0){
    sp*=.762;
    if(sp<1e-5)sp=0;
    splash[id]=sp;
   }
   if(revArr[id]!==rev){this._edges(id);f=flags[id];}
   const cl=l[id];
   if(!(f&F_QUIET)&&cl>.20){
    // On a flat surface a blocked outflow can only open if this cell
    // rises, a neighbour falls, or the floor changes. Keep checking
    // links to other floors, which do not share this cell's ring.
    let quiet=(f&F_FLAT)?F_QUIET:0;
    const avail=(cl-.117)*.244;
    const ch=h[id],cy=y[id],depth=cl*INV_AREA,depthFlow=flowScale*depth;
    const e4=id<<2,r8=id<<3;
    // Keep the source subtractions and first-touch order identical
    // on both paths. An interior tile needs no map or staging checks.
    let change=delta[id];
    const left=ring[r8+3],right=ring[r8+4],near=ring[r8+1],far=ring[r8+6];
    if((f&F_OPEN)&&left&&right&&near&&far){
     let head=ch-h[left];
     if(head>=MIN_HEAD){
      const v=flow(head,depth,depthFlow,avail,twoG);
      touchedN=receive(left,v,delta,flags,touched,touchedN);change-=v;
      if(!(f&F_TOUCHED)){f|=F_TOUCHED;touched[touchedN++]=id;}
      quiet=0;
     }
     head=ch-h[right];
     if(head>=MIN_HEAD){
      const v=flow(head,depth,depthFlow,avail,twoG);
      touchedN=receive(right,v,delta,flags,touched,touchedN);change-=v;
      if(!(f&F_TOUCHED)){f|=F_TOUCHED;touched[touchedN++]=id;}
      quiet=0;
     }
     head=ch-h[near];
     if(head>=MIN_HEAD){
      const v=flow(head,depth,depthFlow,avail,twoG);
      touchedN=receive(near,v,delta,flags,touched,touchedN);change-=v;
      if(!(f&F_TOUCHED)){f|=F_TOUCHED;touched[touchedN++]=id;}
      quiet=0;
     }
     head=ch-h[far];
     if(head>=MIN_HEAD){
      const v=flow(head,depth,depthFlow,avail,twoG);
      touchedN=receive(far,v,delta,flags,touched,touchedN);change-=v;
      if(!(f&F_TOUCHED)){f|=F_TOUCHED;touched[touchedN++]=id;}
      quiet=0;
     }
     if(!quiet)moved=true;
    }else for(let e=0;e<4;e++){
     const edge=e4+e,et=eType[edge];
     if(!et)continue;
     let v;
     if(et===2){
      if(ch+100<MIN_HEAD)continue;
      quiet=0;
      v=Math.min(avail,(cl-.165)*.15);
      if(v<.07)continue;
      const dx=DX[e],dz=DZ[e];
      pour(cxArr[id]+dx*stepOff,ch+.016,czArr[id]+dz*stepOff,dx*.91,-.18,dz*.91,v);
      this.total-=v;
     }else{
      let nb,ty;
      if(et===1){nb=ring[r8+CARDINAL[e]];ty=cy;}
      else{const obj=tiles.get(eKey[edge]);nb=obj?obj.idx:0;ty=eY[edge];}
      const head=ch-(nb?h[nb]:ty);
      if(head<MIN_HEAD)continue;
      quiet=0;
      if(!nb&&tiles.size+nextN>=WIDE)continue;
      v=flow(head,depth,depthFlow,avail,twoG);
      if(nb)touchedN=receive(nb,v,delta,flags,touched,touchedN);
      else{
       nextI[nextN]=ciArr[id]+DX[e];nextJ[nextN]=cjArr[id]+DZ[e];nextY[nextN]=ty;
       nextK[nextN]=et===1?this._key[id]+OFFSETS[CARDINAL[e]]:eKey[edge];
       nextV[nextN]=v;nextN++;
      }
     }
     change-=v;
     if(!(f&F_TOUCHED)){f|=F_TOUCHED;touched[touchedN++]=id;}
     moved=true;
    }
    delta[id]=change;
    f|=quiet;
   }
   if(!(f&F_QUIET)||sp>0){flags[id]=f;live[keepLive++]=id;}
   else{flags[id]=f&~F_LIVE;}
  }
  for(let i=0;i<nextN;i++){
   const tk=nextK[i],v=nextV[i];
   const obj=tiles.get(tk);
   const nid=obj?obj.idx:this._alloc(nextI[i],nextJ[i],nextY[i],tk);
   delta[nid]+=v;
   let nf=flags[nid]&~F_QUIET;
   if(!(nf&F_TOUCHED)){nf|=F_TOUCHED;touched[touchedN++]=nid;}
   if(!(nf&F_LIVE)){nf|=F_LIVE;live[keepLive++]=nid;}
   flags[nid]=nf;
  }
  let keepTouched=0;
  for(let idx=0;idx<touchedN;idx++){
   const id=touched[idx];
   const f=flags[id];
   if(!(f&F_TOUCHED))continue;
   const d=delta[id];
   if(d===0){
    const nr=rArr[id]*.47;
    if(nr>1e-5){rArr[id]=nr;touched[keepTouched++]=id;}
    else{rArr[id]=0;flags[id]=f&~F_TOUCHED;}
    continue;
   }
   if(d>0){
    keepLive=wake(id,flags,live,keepLive);
   }else{
    const r8=id<<3;
    const b0=ring[r8+3],b1=ring[r8+4],b2=ring[r8+1],b3=ring[r8+6];
    keepLive=wake(b0,flags,live,keepLive);
    keepLive=wake(b1,flags,live,keepLive);
    keepLive=wake(b2,flags,live,keepLive);
    keepLive=wake(b3,flags,live,keepLive);
   }
   const nl=l[id]+d;
   l[id]=nl;objs[id].l=nl;
   h[id]=y[id]+nl*INV_AREA;
   const nr=rArr[id]+(Math.min(1,Math.abs(d)*.33)-rArr[id])*.53;
   delta[id]=0;
   if(nr>1e-5){rArr[id]=nr;touched[keepTouched++]=id;}
   else{rArr[id]=0;flags[id]=flags[id]&~F_TOUCHED;}
  }
  this._liveN=keepLive;this._touchedN=keepTouched;
  if(!moved&&this.active<87)this.active=0;
 }
 wet(x,y,z){
  const i=Math.floor(x*INV),j=Math.floor(z*INV);
  const k=this.ground(i,j,y,.04,.48);if(k===null||k===-100)return false;
  const obj=this.tiles.get(key(i,j,k));
  if(!obj)return false;
  const id=obj.idx;
  return this._l[id]>.21&&y<this._h[id]+.095;
 }
 shown(visit){
  const l=this._l,objs=this._objs,n=this._count;
  for(let id=1;id<=n;id++)if(l[id]>=.033)visit(objs[id]);
 }
 // Its place, how it runs, and four shared vertex heights. This is the
 // average of the same four cells on either side of an edge, even on an
 // expanding front. To the sixteenth of a millimetre: a pool that comes to
 // rest is then at rest.
 tile(c,out){
  const id=c.idx,l=this._l,ring=this._ring,r8=id<<3;
  const v=l[id],left=l[ring[r8+3]],right=l[ring[r8+4]],near=l[ring[r8+1]],far=l[ring[r8+6]];
  out[0]=this._x[id];out[1]=this._y[id];out[2]=this._z[id];
  out[3]=-(.001+(((this._r[id]+this._splash[id])*256+.5)|0)*(1/256));
  out[4]=(((v+left+near+l[ring[r8]])*TILE_SCALE+.5)|0)*INV_16384;
  out[5]=(((v+right+near+l[ring[r8+2]])*TILE_SCALE+.5)|0)*INV_16384;
  out[6]=(((v+left+far+l[ring[r8+5]])*TILE_SCALE+.5)|0)*INV_16384;
  out[7]=(((v+right+far+l[ring[r8+7]])*TILE_SCALE+.5)|0)*INV_16384;
 }
}
