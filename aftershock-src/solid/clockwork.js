import {printFaces} from './wayfinding.js';
// The station has a solid bronze back. The four tower dials have an
// annular frame and a recessed face instead. All dimensions are in the
// local frame of the original casting, measured from the wall outwards.
import {writeRun,merge} from './runs.js';
import {cutStone} from './mineral.js';
import {castLetter} from './castLetter.js';
import {turnTube} from './tubework.js';
const turn=Math.PI*2,cache=[];
function tooling(station){
 const sections=Array.from({length:station?16:17},()=>({points:[],faces:[]}));
 let part=sections[0];
 const point=(x,y,z,u,v,w)=>{
  const k=127/Math.hypot(u,v,w);
  return part.points.push([x,y,z,Math.round(k*u),Math.round(k*v),Math.round(k*w)])-1;
 };
 function band(a,b,m){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;part.faces.push([a[i],a[j],b[j],b[i],m]);
  }
 }
 // The axial faces use their own normals, even when a rim is polished.
 function cap(row,m,x=0,y=0,z=1){
  const r=row.map(i=>{const p=part.points[i];return point(p[0],p[1],p[2],x,y,z);});
  for(let i=1;i<r.length-2;i+=2)part.faces.push([r[0],r[i],r[i+1],r[i+2],m]);
 }
 function lathe(n,levels,m,hollow=false){
  let first,last;
  for(const [r,d,t] of levels){
   const normal=t*turn/360,k=Math.cos(normal),h=Math.sin(normal),ring=[];
   for(let i=0;i<n;i++){
    const a=turn*i/n,x=Math.cos(a),y=Math.sin(a);
    ring.push(point(x*r,y*r,d,x*k,y*k,h));
   }
   if(last)band(last,ring,m);else first=ring;
   last=ring;
  }
  if(hollow){
   // A flat bearing at the back of the hollow casting. The two
   // curved walls must not roll their normals onto this surface.
   const rear=row=>row.map(i=>point(...part.points[i].slice(0,3),0,0,-1));
   band(rear(last),rear(first),m);
  }
  else{cap(first.reverse(),m,0,0,-1);cap(last,m);}
 }
 const n=station?72:64,R=station?1.46:1.5,I=R-.18,d=station?.175:.1;
 const rim=station?.191:.1625,back=station?.1375:0;
 // The flared back meets a round nose and a recessed bronze channel.
 // A smaller bead holds the dial just below the crest of the casting.
 lathe(n,[[R-.013,0,-9],[R,rim-.041,12],[R-.026,rim,72],[R-.098,rim-.034,95],
  [I+.026,rim-.004,86],[I,rim-.018,152],[I,back,180]],55,!station);
 // The fired dial is its own closed solid. Crown the glass by a cell
 // and polish it to a continuous optical curve. Its centre fan shares
 // one vertex and avoids long, thin triangles at the edge of the dial.
 part=sections[1];
 const m=station?18:39,seat=d-.0125,foot=[],wall=[],glass=[];
 // The station has a shallow fired face. Its rim slope follows the
 // actual 12.5 mm crown. Only the tower carries a deep curved cover.
 const rise=d-seat,slope=station?2*I*rise/(I*I-rise*rise):.224;
 const hub=point(0,0,d,0,0,1);
 for(let i=0;i<n;i++){
  const t=turn*i/n,x=Math.cos(t),y=Math.sin(t);
  foot.push(point(I*x,I*y,back,x,y,0));
  wall.push(point(I*x,I*y,seat,x,y,0));
  glass.push(point(I*x,I*y,seat,slope*x,slope*y,1));
 }
 band(foot,wall,m);cap(foot.reverse(),m,0,0,-1);
 for(let i=0;i<n;i+=2)part.faces.push([hub,glass[i],glass[i+1],glass[(i+2)%n],m]);
 // A radial hour baton with chamfered flanks. Southgate also has
 // individual raised minute studs. On the station these are painted.
 for(let i=0;i<60;i++){
  const small=!!(i%5);if(station&&small)continue;
  part=sections[4+Math.round(i/5)%12];
  const t=i*turn/60,c=Math.cos(t),s=Math.sin(t),major=i%15===0;
  const l=station?(major?1.006:1.028):small?1.197:.986;
  const h=station?1.174:1.246,w=small?.022:major?.059:.039;
  const edge=(z,k,rise)=>[[-1,l],[1,l],[1,h],[-1,h]].map(([u,v])=>{
   const a=u*w*k,b=v+(v===l?1:-1)*w*(1-k);
   const f=v===l?-.46:.46;
   return point(c*a+s*b,c*b-s*a,z,c*u+s*f,c*f-s*u,rise);
  });
  const hilt=station?.2375:.1375;
  const root=edge(seat,1,.045),top=edge(hilt,small?.82:.68,.91);
  if(small)band(root,top,29);
  else{
   const neck=edge(hilt-.014,.966,.21);
   band(root,neck,29);band(neck,top,29);
  }
  cap(root.reverse(),29,0,0,-1);cap(top,29);
 }
 // Stack the two blued steel hands on opposite sides of the collar.
 // Their arrises meet along a raised spine, tapering to a spear point.
 part=sections[2];
 function hand(t,len,width,b,h){
  const s=Math.sin(t),c=Math.cos(t),tail=station?.145:.046;
  let first,last;
  for(const [along,k] of [[-tail,.64],[.034,.96],[len*.48,.52],[len*.619,.69],
   [len*.728,1.14],[len*.833,.71],[len,.091]]){
   const r=width*k,edge=[];
   for(const [u,z,a,f] of [[-.8,b,-.64,-.78],[-1,b+.007,-1,-.1],[-1,h-.013,-.88,.47],
    [-.23,h,-.28,.96],[.23,h,.28,.96],[1,h-.013,.88,.47],[1,b+.007,1,-.1],[.8,b,.64,-.78]]){
    edge.push(point(c*u*r+s*along,c*along-s*u*r,z,c*a,-s*a,f));
   }
   if(last)band(last,edge,29);else first=edge;
   last=edge;
  }
  cap(first.reverse(),29,-s,-c,0);cap(last,29,s,c,0);
 }
 const pivot=station?.25:.2,middle=station?.21:.16875;
 hand(station?Math.PI/2:-1.02,station?.775:.795,station?.062:.046,station?d:.1375,middle);
 hand(station?0:.94,station?.9625:1.095,station?.057:.046,middle,pivot);
 part=sections[3];
 lathe(16,[[.103,pivot,0],[.103,pivot+.019,14],[.083,pivot+.038,57],
  [.056,pivot+.036,104],[.045,pivot+.056,49],[.03,pivot+.0625,88]],55);
 if(!station){
  // The axle lives behind the hands, independently of the front nut.
  part=sections[16];lathe(12,[[.0375,d-.0004,0],[.0375,.1375,0]],55);
 }
 return sections;
}
// A whole-cell start identifies a candidate. Compare the complete
// packed row, including both ends, material and wear, before using it.
const start=(data,i)=>(data[i]&65535)*4294967296+(data[i+1]&65535)*65536+(data[i+2]&65535);
export function mountTitle(site,node,side,title,tubes){
 mountDial(site,node,0,0,0,side,null,title,tubes);
}
// Clocks and raised type share one owner, so a break in either can
// leave the other intact. A null station means letters alone.
export function mountDial(site,node,x,y,z,side,station=false,title=[],tubes=[]){
 const c=[1,0,-1,0][side],s=[0,1,0,-1][side];
 const bank=site.dials??={fixed:new Map(),loose:new Map()};
 const base=station===null?0:station?16:17,letters=[];
 const stock=[],words=[],labels=[],counts=new Uint16Array(base+title.length+tubes.length),rows=new Map();
 const model={x,y,z,c,s,side,station,counts,rows,letters,base};
 function add(a,k){
  const at=words.length;writeRun(words,at,a);
  const key=start(words,at);rows.set(key,at);bank.loose.set(key,model);
  labels.push(k);counts[k]++;stock.push(a);
 }
 if(base)for(const a of node.peek()){
  const dx=(a[0]+a[3])*.5-x*80,dy=(a[1]+a[4])*.5-y*80,dz=(a[2]+a[5])*.5-z*80;
  const u=c*dx-s*dz,depth=s*dx+c*dz,span=(Math.abs(s)*(a[3]-a[0])+Math.abs(c)*(a[5]-a[2]))*.5;
  if(depth<span-.01||depth+span>25.01||Math.abs(u)>120||Math.abs(dy)>120)continue;
  let k=0;
  // Front nut, the tower's new rear axle and the cast bezel have
  // different seats. Keep each fitted only while its own stock lasts.
  if(a[6]===55)k=depth-span>14?3:!station&&depth-span>7?16:0;
  else if(a[6]===(station?18:39))k=1;
  else if(a[6]===29){
   k=depth+span>(station?19.5:11.5)?2:4+Math.round(Math.atan2(u,dy)*12/turn+12)%12;
  }else continue;
  add(a,k);
 }
 // Register exactly the rows emitted by the sign maker. Other pale
 // fixtures on these walls have the same material as the lettering.
 for(const {key,w,h,width,a,b,stock} of title){
  const q=stock[0],k=base+letters.length;
  const X=(q[side===2||side===3?3:0]-c*a)/80;
  const Z=(q[side===1||side===2?5:2]+s*a)/80;
  const axis=side&1?0:2;
  letters.push({key,w,h,width,x:X,y:(q[1]-b)/80,z:Z,m:q[6],depth:q[axis+3]-q[axis]});
  for(const strip of stock)add(strip,k);
 }
 // A casting can share the same wall as type. Keep the compact
 // dimensions, without copying the row lists into worker messages.
 if(tubes.length){
  model.tubes=[];
  for(const {stock,...tube} of tubes){
   const k=base+letters.length+model.tubes.length;
   model.tubes.push(tube);
   for(const a of stock)add(a,k);
  }
  // After release, a cart's load or a canopy's rails may come
  // first and last. These are owner hints only. Each intact fitting
  // must still match all of its own physical rows.
  if(!base){
   const q=new Uint32Array(4);
   for(const a of node.peek()){writeRun(q,0,a);bank.loose.set(start(q,0),model);}
  }
 }
 // A drill coalesces touching strips throughout the edited part, even
 // far from its bite. Record the equally exact union of uncut strips
 // at each surviving start. Partial unions cannot close a section.
 const folded=new Uint32Array(words.length),sizes=new Uint16Array(counts.length),q=new Uint32Array(4);
 let merged=merge(stock);
 for(const row of merged){
  writeRun(q,0,row);
  const j=rows.get(start(q,0));folded.set(q,j);sizes[labels[j/4]]++;
 }
 // Cutting the spindle can consolidate an uncut orbit again on the
 // second bite. Keep the exact later packings, up to the fixed point.
 // Each pass must be complete by itself. Never mix partial matches.
 if(model.tubes?.[0]?.garden){
  for(;;){
   const next=merge(merged);if(next.length===merged.length)break;
   const packed=new Uint32Array(words.length),need=new Uint16Array(counts.length);
   for(const row of next){
    writeRun(q,0,row);
    const j=rows.get(start(q,0));packed.set(q,j);need[labels[j/4]]++;
   }
   (model.later??=[]).push({packed,need});merged=next;
  }
 }
 model.raw=new Uint32Array(words);model.labels=new Uint8Array(labels);model.folded=folded;model.sizes=sizes;
 bank.fixed.set(node.id,model);
}
// The hall also contains glass, stone, lettering and a concourse. Keep
// those in the original packet. A fractured wall still goes through the
// stone worker, which reunites its surface with the undamaged clock.
export function clockSkin(p,bank){
 const d=p.data,b=p.id>1000000;
 const model=b?bank.loose.get(start(d,0))||bank.loose.get(start(d,p.n*4-4)):bank.fixed.get(p.id);
 if(!model)return null;
 if(model.print){printFaces(p,model);return null;}
 const src=d.subarray(0,p.n*4);
 if(p.n>=24)for(let i=1;i<src.length;i+=4)if(src[i]<1073741824&&cutStone(src[i+2])){
  p.dial=model;p.surface=-3;return null;
 }
 return fitDial(src,model);
}
export function fitDial(data,model){
 const {c,s,raw,counts,labels,rows,side,station,letters,base:offset}=model;
 const used=new Uint8Array(data.length/4),seen=new Uint8Array(labels.length),left=counts.slice();
 const {folded}=model,reduced=model.sizes.slice(),actual=new Uint16Array(counts.length);
 const passes=model.later,remain=passes?.map(q=>q.need.slice());
 for(let i=0;i<data.length;i+=4){
  if(data[i+1]<1073741824)continue;
  const j=rows.get(start(data,i));if(j===undefined||seen[j/4])continue;
  if((data[i+3]^raw[j+3])&0xffe000ff)continue;
  const original=data[i]===raw[j]&&data[i+1]===raw[j+1]&&data[i+2]===raw[j+2];
  const compact=data[i]===folded[j]&&data[i+1]===folded[j+1]&&data[i+2]===folded[j+2];
  const k=labels[j/4];let matched=original||compact;
  if(passes)for(let t=0;t<passes.length;t++){
   const q=passes[t].packed;
   if(data[i]===q[j]&&data[i+1]===q[j+1]&&data[i+2]===q[j+2]){remain[t][k]--;matched=true;}
  }
  if(!matched)continue;
  seen[j/4]=1;used[i/4]=1+k;actual[k]++;
  if(original)left[k]--;if(compact)reduced[k]--;
 }
 const dial=offset?(cache[+station]??=tooling(station)):null;
 const forms=new Array(counts.length),end=offset+letters.length;
 let count=0,vertices=0,faces=0;
 for(let k=0;k<counts.length;k++)if(counts[k]){
  if(left[k]&&(!model.sizes[k]||reduced[k])&&!remain?.some((q,i)=>passes[i].need[k]&&!q[k]))continue;
  const shape=forms[k]=k<offset?dial[k]:k<end?castLetter(letters[k-offset],model.press):turnTube(model.tubes[k-end]);
  count+=actual[k];vertices+=shape.points.length;faces+=shape.faces.length;
 }
 if(!count)return null;
 let covered=count;
 if(model.press){
  covered=0;
  for(let k=0;k<forms.length;k++)if(forms[k])covered+=model.sizes[k];
 }
 const shade=new Uint32Array(covered*4),other=new Uint32Array(data.length-count*4);
 let a=0,b=0;
 if(model.press){
  // Each intact die owns an exact union of adjacent courses. Only
  // its shadow is compacted. A damaged letter keeps every raw cut.
  const body=data[3]&0x1fff00;
  for(let i=0;i<folded.length;i+=4)if(folded[i+1]&&forms[labels[i>>2]]){
   shade[a++]=folded[i];shade[a++]=folded[i+1];shade[a++]=folded[i+2];shade[a++]=folded[i+3]|body;
  }
  for(let i=0;i<data.length;i++)if(!forms[used[i>>2]-1])other[b++]=data[i];
 }else for(let i=0;i<data.length;i++)if(forms[used[i>>2]-1])shade[a++]=data[i];else other[b++]=data[i];
 const points=new Float32Array(vertices*4),packed=new Uint32Array(points.buffer),quads=new Uint32Array(faces*4);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],body=data[3]>>8&8191;
 let v=0,f=0,treads;
 for(let k=0;k<forms.length;k++)if(forms[k]){
  const shape=forms[k],base=v/4;
  const {x,y,z}=k<offset?model:k<end?letters[k-offset]:model.tubes[k-end];
  if(shape.tread&&forms[k+1]?.name==='rim'){
   const [u,d,i,w]=shape.tread;
   (treads??=[]).push({x:x+c*u+s*d,y,z:z-s*u+c*d,u:c*i+s*w,v:c*w-s*i,body});
  }
  for(let a=0;a<shape.points.length;a++){
   const p=shape.points[a],u=p[0],t=p[1],d=p[2],i=p[3],j=p[4],l=p[5],tone=p[6];
   points[v]=x+c*u+s*d;points[v+1]=y+t;points[v+2]=z-s*u+c*d;
   packed[v+3]=((c*i+s*l)&255)|((j&255)<<8)|(((c*l-s*i)&255)<<16)|(tone<<24);
   for(let axis=0;axis<3;axis++){const h=points[v+axis]*80;lo[axis]=Math.min(lo[axis],h);hi[axis]=Math.max(hi[axis],h);}
   v+=4;
  }
  // Preserve the native metal and lamp finishes on the older signs.
  // Only cast enamel, black copy and the ruby channels use fixture paint.
  const m0=k>=offset&&k<end?letters[k-offset].m:0;
  const native=k>=end||(m0&&m0!==41&&m0!==56&&(m0!==52||model.press));
  const mark=native?0:0x7e0|side|(station?4:0)|(k===2&&k<offset?8:0);
  for(let a=0;a<shape.faces.length;a++){
   const face=shape.faces[a],l=face[0],r=face[1],h=face[2],t=face[3],m=face[4],coat=face[5]??mark;
   const p=shape.points[l],i=p[3],j=p[4],w=p[5],u=c*i+s*w,d=c*w-s*i;
   const axis=Math.abs(j)>=Math.max(Math.abs(u),Math.abs(d))?1:Math.abs(u)>Math.abs(d)?0:2;
   const high=(axis===0?u:axis===1?j:d)>0;
   quads[f++]=(base+l)|(m<<20)|((2*axis+high)<<27)|((body>>12)<<31);
   quads[f++]=(base+r)|((body&4095)<<20);
   quads[f++]=(base+h)|(coat<<20);quads[f++]=(base+t)|(shape.planar?0x20000000:native?0x80000000:0xc0000000);
  }
 }
 const skin={points,quads,shade,other,lo,hi};
 if(treads)skin.treads=treads;
 return skin;
}
