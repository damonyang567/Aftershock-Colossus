// Keep every tile course in the lattice. Only the display joins intact
// courses into a straight roof and the brickwork below it. A cut, scorch
// or missing span breaks the join at that course. Store each course as
// the exact words for its deck, tile and optional brick infill.
import {writeRun,U} from './runs.js';
import {cutStone} from './mineral.js';

// A separated island keeps its finish. Drop only the motion index when
// matching stock, then put that index on the fitted faces for the shader.
const stockWord=word=>(word&0xffe000ff)>>>0;

export function slateProfile(part,steps,base,rise,side){
 // Cross gables change width at a valley. Their horizontal courses have
 // one run apiece, with a rectangle at each end of the continuous pitch.
 if(steps.bands){
  const slate=new Uint32Array(part.count*4);
  let i=0;
  for(const a of part.peek()){writeRun(slate,i,a);i+=4;}
  return {slate,bands:steps.bands};
 }
 const slate=new Uint32Array(steps*12);
 let at=-12,j=0,last=null;
 for(const a of part.peek()){
  if(last!==a[2]){
   at+=12;
   if(at===slate.length)break; // The separate cap crosses the ridge.
   j=at;last=a[2];
  }
  writeRun(slate,j,a);j+=4;
 }
 return {slate,base,rise,side};
}

export function slateSkin(raw,{slate,base,rise,side,bands,verge},refine=false){
 if(bands)return bandSkin(raw,slate,bands,refine);
 const count=slate.length/12,live=new Int32Array(count*3).fill(-1),body=raw[3]>>>8&8191;
 const start=w=>(side>0?w&65535:w>>>16)-32768;
 const end=w=>(side>0?w>>>16:w&65535)-32768;
 const ridge=start(slate[2]),eave=end(slate[slate.length-10]);
 for(let i=0;i<raw.length;i+=4){
  if(raw[i+1]<1073741824){
   // Let the normal fracture worker finish this bay off-thread.
   if(!refine&&cutStone(raw[i+3]))return null;
   continue;
  }
  const z=raw[i+2],t=Math.round(count*(start(z)-ridge)/(eave-ridge)),j=t*12;
  if(t<0||t>=count||slate[j+2]!==z)continue;
  const x=raw[i],y=raw[i+1],m=stockWord(raw[i+3]);
  for(let k=0;k<3;k++){
   const w=j+4*k;
   if(x===slate[w]&&y===slate[w+1]&&m===slate[w+3])live[t*3+k]=i;
  }
  // An edit can coalesce an intact same-material deck and tile.
  if(m===slate[j+3]&&m===slate[j+7]&&x===slate[j]&&
     (y&65535)===(slate[j+1]&65535)&&(y>>>16)===(slate[j+5]>>>16)){
   live[t*3]=live[t*3+1]=i;
  }
 }
 const used=new Uint8Array(raw.length/4),points=[],faces=[];
 const slope=rise*count*U/(eave-ridge);
 const seat=z=>base+rise*(count-.5)-slope*(z-ridge)/U;
 const ok=t=>t<count&&live[3*t]>=0&&live[3*t+1]>=0&&(!slate[12*t+8]||live[3*t+2]>=0);
 // Share the edge between planes. Only pitched faces read the fitted
 // normal. The fitted face shader adds .103 of its axis.
 function prism(pair,start,end,brick){
  const x=((pair&65535)-32768)/U,X=((pair>>>16)-32768)/U;
  const l=Math.min(start,end),r=Math.max(start,end),z=l/U,Z=r/U;
  const h=seat(l),H=seat(r),y=brick?base:h,Y=brick?base:H;
  // The roof laps the existing ridge cap by 10 mm at its outer edge.
  const top=h+(brick?0:.174),far=H+(brick?0:.174);
  const m=brick?7:13,k=points.length/4;
  points.push(x,y,z,0, X,y,z,0, X,Y,Z,0, x,Y,Z,0,
              x,top,z,0, X,top,z,0, X,far,Z,0, x,far,Z,0);
  function panel(a,b,c,d,axis,high,pitched=false){
   const trim=verge&&!brick&&(axis===0||axis===1&&!high);
   const hdr=(trim?verge:m)|((2*axis+high)<<7)|(pitched?1024:0)|((body>>12)<<11);
   faces.push((k+a)|(hdr<<20),(k+b)|((body&4095)<<20),k+c,k+d);
  }
  panel(0,3,7,4,0,0);panel(1,5,6,2,0,1);
  panel(0,4,5,1,2,0);panel(3,2,6,7,2,1);
  // The roof soffit already closes the top of the gable.
  if(!brick)panel(4,7,6,5,1,1,true);
  panel(0,1,2,3,1,0,!brick);
 }
 for(let t=0;t<count;){
  if(!ok(t)){t++;continue;}
  const first=12*t;
  do{
   for(let k=0;k<3;k++)if(live[3*t+k]>=0)used[live[3*t+k]>>2]=1;
   t++;
  }while(ok(t));
  const last=12*(t-1),z=start(slate[first+2]);
  prism(slate[first],z,end(slate[last+2]),false);
  if(slate[first+8]){
   const wall=slate[last+8]?last:last-12;
   prism(slate[first+8],z,end(slate[wall+2]),true);
  }
 }
 if(!faces.length)return null;
 const p=new Float32Array(points),norm=new Uint32Array(p.buffer);
 const ny=Math.round(126/Math.hypot(1,slope)),nz=Math.round(slope*(ny+.103*127));
 const lo=[32768,32768,32768],hi=[-32768,-32768,-32768];
 for(let i=0;i<p.length;i+=4){
  const sign=(i&16)?1:-1;
  norm[i+3]=((sign*ny&255)<<8)|((sign*nz&255)<<16);
  for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[i+k]*U);hi[k]=Math.max(hi[k],p[i+k]*U);}
 }
 return finishSlate(raw,used,p,faces,lo,hi);
}

// A band lofts two horizontal rectangles [x,y,z,X,Z]. Match the full
// packed course, including wear, even when a carve has reordered the part.
// Only contiguous survivors can share a face. Raw fragments keep their
// own cut surfaces and a missing course can never be bridged.
function bandSkin(raw,slate,bands,refine){
 const key=(a,i)=>(a[i]&65535)*4294967296+(a[i+1]&65535)*65536+(a[i+2]&65535);
 const rows=new Map(),live=new Int32Array(slate.length/4).fill(-1),used=new Uint8Array(raw.length/4);
 for(let i=0;i<slate.length;i+=4)rows.set(key(slate,i),i);
 for(let i=0;i<raw.length;i+=4){
  if(raw[i+1]<1073741824){
   if(!refine&&cutStone(raw[i+3]))return null;
   continue;
  }
  const j=rows.get(key(raw,i));
  if(j!==undefined&&raw[i]===slate[j]&&raw[i+1]===slate[j+1]&&raw[i+2]===slate[j+2]&&
     stockWord(raw[i+3])===slate[j+3])live[j/4]=i/4;
 }
 const points=[],normals=[],faces=[],lo=[32768,32768,32768],hi=[-32768,-32768,-32768];
 const body=(raw[3]>>>8)&8191;
 function panel(a,b,c,d,m){
  // A triangular gable closes to a point. Bisect the opposite edge so
  // both triangles of the strip have positive area, including at the tip.
  const v=[a,b,c,d].filter((p,i,q)=>p!==q[(i+1)%4]);
  if(v.length<3)return;
  if(v.length===3)v.splice(2,0,v[1].map((x,i)=>(x+v[2][i])*.5));
  const u=v[2].map((x,i)=>x-v[0][i]),w=v[3].map((x,i)=>x-v[1][i]);
  const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const length=Math.hypot(...n);
  if(!(length>0))return;
  const scale=127/length;
  const axis=Math.abs(n[1])>=Math.max(Math.abs(n[0]),Math.abs(n[2]))?1:Math.abs(n[0])>Math.abs(n[2])?0:2;
  const word=(Math.round(n[0]*scale)&255)|((Math.round(n[1]*scale)&255)<<8)|((Math.round(n[2]*scale)&255)<<16);
  const k=points.length/4,hdr=m|((axis*2+(n[axis]>0))<<7)|((body>>12)<<11);
  for(const p of v){
   points.push(...p,0);normals.push(word);
   for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]*U);hi[j]=Math.max(hi[j],p[j]*U);}
  }
  // skinFaces.skinNormal's planar profile flag preserves the exact pitch.
  faces.push(k|(hdr<<20),(k+1)|((body&4095)<<20),k+2,(k+3)|0x20000000);
 }
 for(const {first,end,low,high} of bands){
  function ring(i){
   // A new edge exposed by a cut ends on the actual snapped course.
   const t=i===end?1:(((slate[i*4+1]&65535)-32768)/U-low[1])/(high[1]-low[1]);
   const [x,y,z,X,Z]=i===first?low:i===end?high:low.map((v,j)=>v+(high[j]-v)*t);
   const a=[x,y,z],b=x===X?a:[X,y,z],d=z===Z?a:[x,y,Z],c=x===X?d:z===Z?b:[X,y,Z];
   return [a,b,c,d];
  }
  for(let i=first;i<end;){
   if(live[i]<0){i++;continue;}
   const m=slate[4*i+3]&127,a=ring(i);
   do{used[live[i++]]=1;}while(i<end&&live[i]>=0);
   const b=ring(i);
   panel(a[0],a[1],a[2],a[3],m);panel(b[0],b[3],b[2],b[1],m);
   for(let j=0;j<4;j++){const l=(j+1)%4;panel(a[j],b[j],b[l],a[l],m);}
  }
 }
 if(!faces.length)return null;
 const p=new Float32Array(points),words=new Uint32Array(p.buffer);
 for(let i=0;i<normals.length;i++)words[i*4+3]=normals[i];
 return finishSlate(raw,used,p,faces,lo,hi);
}

function finishSlate(raw,used,p,faces,lo,hi){
 let n=0;for(const hit of used)n+=hit*4;
 const shade=new Uint32Array(n),other=new Uint32Array(raw.length-n);
 let a=0,b=0;
 for(let i=0;i<raw.length;i+=4){
  if(used[i>>2])for(let k=0;k<4;k++)shade[a++]=raw[i+k];
  else for(let k=0;k<4;k++)other[b++]=raw[i+k];
 }
 return {points:p,quads:new Uint32Array(faces),lo,hi,shade,other};
}

// A damaged bay shares one draw with its original polished fracture.
// The worker already holds both pieces. Append the small roof to the
// carve, rebasing just its corners, not all the cut faces.
export function joinSlate(cut,roof){
 if(!roof)return cut;
 if(!cut)return null;
 const base=cut.points.length/4;
 if(base+roof.points.length/4>1048576)return null;
 const cat=(a,b)=>{
  const out=new a.constructor(a.length+b.length);out.set(a);out.set(b,a.length);return out;
 };
 const {lo,hi}=cut;
 for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],roof.lo[i]);hi[i]=Math.max(hi[i],roof.hi[i]);}
 const quads=cat(cut.quads,roof.quads);
 for(let i=cut.quads.length;i<quads.length;i++)quads[i]+=base;
 return {points:cat(cut.points,roof.points),quads,lo,hi,other:cut.other,shade:cat(cut.shade,roof.shade)};
}
