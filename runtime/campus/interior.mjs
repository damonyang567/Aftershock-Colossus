// Stream a few exposed floors instead of constructing a second full
// campus. Solid room stock exists at all times, independent of this cache.
import {entries,entryFor,travelMask,stopped} from './entry.mjs';
import {entryArt} from './entryArt.mjs';
import {gymMotto} from './arena.mjs';
import {hasGallery} from './assembly.mjs';
import {features,inBlock} from './records.mjs';
import {planFor,usage,baseY,ceilingY} from './spaces.mjs';
import {makeFloor,singleFixture,INSTANCE_SIZE,deckSlot} from './roomArt.mjs';

const MAX=65536,BUDGET=36*1024*1024;
export function roomTitles(sign){
 const labels={};
 for(const [key,text] of Object.entries(usage)){
   const order=sign.words.size;
   if(order===256)break;
   sign.words.set('room/'+key,{text,scheme:key==='hall'?3:4,order});
   labels[key]=order;
 }
 for(const [key,text,scheme] of [['swasey','怀 士 堂',4],['leung','梁銶琚堂',4],['sunyat','中山大学',2],['stage','博学　审问　慎思　明辨　笃行',4]]){
   const order=sign.words.size;
   if(order>=256)break;
   sign.words.set('hall/'+key,{text,scheme,order});
   labels[key]=order;
 }
 for(const text of gymMotto){
   const order=sign.words.size;
   if(order>=256)break;
   sign.words.set('gym/'+text,{text,scheme:6,order});
   labels[text]=order;
 }
 return labels;
}
const layouts=[{arrayStride:20,attributes:[
 {shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x2'}]},
 {arrayStride:INSTANCE_SIZE,stepMode:'instance',attributes:[
 {shaderLocation:2,offset:0,format:'float32x4'},{shaderLocation:3,offset:16,format:'float32x4'},
 {shaderLocation:4,offset:32,format:'uint32x2'},{shaderLocation:5,offset:40,format:'float32x2'}]}];
function cube(){
 const a=[];
 function side(nx,ny,nz,ux,uy,uz,vx,vy,vz){
   for(const i of [0,1,3,0,3,2]){
     const u=i&1,v=i>>1,x=u-.5,y=v-.5;
     a.push(nx*.5+ux*x+vx*y,ny*.5+uy*x+vy*y,nz*.5+uz*x+vz*y,u,v);
   }
 }
 for(const s of [1,-1]){
   side(0,0,s,s,0,0,0,1,0);
   side(s,0,0,0,0,-s,0,1,0);
   side(0,s,0,1,0,0,0,0,-s);
 }
 return new Float32Array(a);
}
// Small bounding spheres keep whole chairs, cupboards and shelves together.
// Culling happens before the instance upload, never by a geometry derivative
// in the fragment shader. Damaged members already moving retain all of
// their pieces since the fixed bounds do not follow the native body.
function clusters(m){
 const tiles=[],a=m.data;
 for(const g of m.groups)for(let i=g.start;i<g.end;){
    let loX=Infinity,loY=Infinity,loZ=Infinity,hiX=-Infinity,hiY=-Infinity,hiZ=-Infinity;
    const first=i;
    do{
       const x=a[i],y=a[i+1],z=a[i+2];
       if(i>first&&((x-a[first])**2+(y-a[first+1])**2+(z-a[first+2])**2>34.81))break;
       const r=.5*Math.hypot(a[i+4],a[i+5],a[i+6]);
       loX=Math.min(loX,x-r);hiX=Math.max(hiX,x+r);
       loY=Math.min(loY,y-r);hiY=Math.max(hiY,y+r);
       loZ=Math.min(loZ,z-r);hiZ=Math.max(hiZ,z+r);
       i+=12;
    }while(i<g.end&&i-first<12*38);
    tiles.push({start:first,end:i,x:(loX+hiX)*.5,y:(loY+hiY)*.5,z:(loZ+hiZ)*.5,
      r:.5*Math.hypot(hiX-loX,hiY-loY,hiZ-loZ),slot:g.slot,bit:g.bit});
 }
 return tiles;
}
function filterTiles(view,m,live){
 const [x,y,z]=view.at,F=view.forward,R=view.right,V=view.up;
 const k=Math.tan(view.fov*.5),j=k*view.aspect,rx=Math.hypot(1,j),ry=Math.hypot(1,k);
 const spans=[];let keep=0;
 for(const a of m.tiles??=clusters(m)){
   const word=live[a.slot];if(!(word&a.bit))continue;
   if(!(word&57344)){
     const u=a.x-x,v=a.y-y,w=a.z-z,r=a.r+.95;
     const d=u*F[0]+v*F[1]+w*F[2];
     if(d< -r||Math.abs(u*R[0]+v*R[1]+w*R[2])>j*d+rx*r||
        Math.abs(u*V[0]+v*V[1]+w*V[2])>k*d+ry*r)continue;
   }
   const n=spans.length;
   if(n&&spans[n-1]===a.start)spans[n-1]=a.end;
   else spans.push(a.start,a.end);
   keep+=a.end-a.start;
 }
 return {spans,keep};
}
function candidates(state,view){
 const list=[],bits=state.bits,live=state.visible||bits;
 const [x,y,z]=view.at,F=view.forward,R=view.right,U=view.up;
 const k=Math.tan(view.fov*.5),h=k*view.aspect,sx=Math.hypot(1,h),sy=Math.hypot(1,k);
 for(const f of features){
   if(f.collar||Math.abs(f.x-x)>298||Math.abs(f.z-z)>298)continue;
   const p=planFor(f);
   const u=Math.max(p.x-x,x-p.X,0),v=Math.max(p.z-z,z-p.Z,0),along=u*u+v*v;
   if(along>142*142)continue;
   const inside=along<1&&y>f.top-.5&&y<f.top+f.height+Math.max(.4,f.ridge)&&inBlock(f,x,z);
   const dx=(p.x+p.X)*.5-x,dz=(p.z+p.Z)*.5-z;
   const radius=p.range+f.rise*.5+3;
   for(let j=0;j<f.floors;j++){
     const slot=f.roomSlot+j,shell=f.slot+Math.floor(j/f.step);
     const low=baseY(f,j),high=ceilingY(f,j);
     const gap=Math.max(0,low-y,y-(j===f.floors-1?high+.325+f.ridge:high)),within=inside&&gap<.4;
     const lower=deckSlot(f,j),upper=deckSlot(f,j+1);
     const door=entryFor[f.index],access=door&&state.doors?.[f.index]&(travelMask|stopped);
     const through=access&&(!j||j===1&&hasGallery(f));
     const damage=through||bits[slot]!==127||bits[shell]!==127||!(bits[lower]&16)||!(bits[upper]&16);
     const atrium=hasGallery(f)&&j<2&&y<f.top+2*f.rise;
     if(!damage&&(!inside||!atrium&&gap>f.rise+.5))continue;
     if(!damage&&!within&&!atrium){
        const a=p.stair?.space;
        if(!a||Math.hypot(x-a.x,z-a.z)>15+.6*Math.max(a.w,a.d))continue;
     }
     if(!(live[lower]&16)&&!(live[upper]&16)&&!(live[slot]&7))continue;
     const dy=(low+high)*.5-y;
     const distance=Math.sqrt(along+gap*gap);
     if(distance>142)continue;
     if(!within){
       const reach=dx*F[0]+dy*F[1]+dz*F[2];
       if(reach< -radius||Math.abs(dx*R[0]+dy*R[1]+dz*R[2])>h*reach+sx*radius||
          Math.abs(dx*U[0]+dy*U[1]+dz*U[2])>k*reach+sy*radius)continue;
     }
     const rank=within?-1:distance+gap*.69;
     const lod=within||atrium&&inside||damage&&distance<12&&gap<3.7?0:distance<49?1:2;
     list.push({f,j,slot,lod,rank,key:slot*3+lod,within,damage});
   }
 }
 list.sort((a,b)=>a.rank-b.rank||a.slot-b.slot);
 return list;
}
export function releasedFixtures(keys){
 const moved=new Map();
 for(const key of keys||[]){
   const id=key>>>16;
   if(!moved.has(id))moved.set(id,new Set());
   moved.get(id).add(key&65535);
 }
 return moved;
}
export async function interior(device,descriptor,mainEntries,shadowEntries,labels){
 const pipelines=await Promise.all([false,true].map(sh=>{
   const d=descriptor(sh);
   d.primitive.cullMode='back';
   d.label=sh?'SYSU / room shadows':'SYSU / rooms';
   d.vertex={module:d.vertex.module,entryPoint:sh?'roomShade':'roomShape',buffers:layouts};
   return device.createRenderPipelineAsync(d);
 }));
 const create=(size,label)=>device.createBuffer({size,label,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
 const template=cube(),unit=create(template.byteLength,'SYSU / one fitting'),rows=create(MAX*INSTANCE_SIZE,'SYSU / nearby floors');
 device.queue.writeBuffer(unit,0,template);
 const [front,cast]=pipelines.map((pipeline,i)=>({pipeline,vertexBuffers:[unit,rows],vertexCount:36,
   bindGroups:[device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:i?shadowEntries:mainEntries})]}));
 const packed=new Float32Array(MAX*12),cache=new Map();
 const info={floors:0,boxes:0,casters:0,generated:0,uploads:0,cacheBytes:0};
 let last='';
 return {info,draw(state,view,shadow,calls,sunCalls){
   const list=candidates(state,view),live=state.visible||state.bits;
   const moved=releasedFixtures(state.freed);
   let size=0,n=0,nShadow=0,nDetail=0,built=0;
   const sealed=list.find(q=>q.within&&!q.damage);
   info.sealed=sealed?.f.id||null;
   const used=[];
   const [x,y,z]=view.at,F=view.forward;
   for(const d of entries){
     const {slot}=d,word=live[slot];
     if(!(word&65))continue;
     const moving=word&57344;
     const dx=d.cx-x,dy=d.cy+1.26-y,dz=d.cz-z;
     const r2=dx*dx+dy*dy+dz*dz;
     if(!moving&&(r2>385*385||dx*F[0]+dy*F[1]+dz*F[2]<-4))continue;
     const mode=state.doors?.[d.f.index]||0,lod=moving||r2<25*25?0:r2<81*81?1:2;
     const key='d/'+slot+'/'+mode+'/'+lod;
     let m=cache.get(key);
     if(!m){
       m=entryArt(d,mode,lod,labels);
       info.cacheBytes+=m.data.byteLength;info.generated++;
     }
     cache.delete(key);cache.set(key,m);
     const {spans,keep}=filterTiles(view,m,live);
     if(!keep||size+keep>packed.length)continue;
     size+=keep;
     if(shadow)nShadow+=keep;
     used.push({key,spans,m});
   }
   // Flying items fit in a small prefix. Their masks contain the same
   // rigid transforms used to draw the native moving pieces.
   let shown=0;
   if(state.objects){
      const p=state.objects,a=view.at;
      for(let k=0;k<p.length;k+=8){
        const distance=Math.hypot(a[0]-p[k+4],a[1]-p[k+5],a[2]-p[k+6]);
        if(distance>123)continue;
        const f=features[p[k]],j=p[k+1],i=p[k+2],slot=p[k+3],lod=distance<32?0:1;
        const key='a/'+slot+'/'+f.index+'/'+j+'/'+i+'/'+lod;
        let m=cache.get(key);
        if(!m){
           m=singleFixture(f,j,i,slot,lod);info.cacheBytes+=m.data.byteLength;
           info.generated++;
        }
        cache.delete(key);cache.set(key,m);
        if(size+m.data.length>packed.length)continue;
        size+=m.data.length;if(shadow)nShadow+=m.data.length;
        used.push({key,spans:[0,m.data.length],m});shown++;
      }
   }
   info.carried=shown;
   for(const q of list){
      const released=moved.get(q.slot);
      const key=released?q.key+'-removed-'+[...released].join('.'):q.key;
      let m=cache.get(key);
      if(!m){
         if(built>7&&!q.within)continue;
         m=makeFloor(q.f,q.j,q.lod,labels,released);
         info.cacheBytes+=m.data.byteLength;built++;info.generated++;
      }
      cache.delete(key);cache.set(key,m);
      const {spans,keep}=filterTiles(view,m,live);
      if(!keep||size+keep>packed.length)continue;
      // The outer slab already shadows a completely enclosed room.
      const casters=shadow&&!sealed&&q.rank<44&&size+keep<=12*28500;
      if(casters)nShadow+=keep;
      used.push({key,spans,m});
      size+=keep;n++;
      if(q.lod===0)nDetail++;
      if(size>packed.length-768)break;
   }
   while(info.cacheBytes>BUDGET&&cache.size>2){
     const key=cache.keys().next().value;
     info.cacheBytes-=cache.get(key).data.byteLength;cache.delete(key);
   }
   // When only a pose or cut changes, the packed CPU stream stays valid.
   const signature=used.map(v=>v.key+':'+v.spans.join('/')).join(',');
   if(size&&last!==signature){
     let offset=0;
     for(const {m,spans} of used)for(let k=0;k<spans.length;k+=2){
       packed.set(m.data.subarray(spans[k],spans[k+1]),offset);offset+=spans[k+1]-spans[k];
     }
     device.queue.writeBuffer(rows,0,packed.buffer,0,offset*4);
     info.uploads++;
   }
   last=signature;
   info.floors=n;info.boxes=size/12;info.detail=nDetail;info.casters=nShadow/12;
   if(size){front.instanceCount=info.boxes;calls.push(front);}
   if(nShadow){cast.instanceCount=info.casters;sunCalls.push(cast);}
 }};
}
