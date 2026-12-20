// The bell cart is one 54 kg part in the street. Match the original
// spans of each physical fitting separately, even on a loose fragment.
// Local coordinates use the cart's own 12.5 mm drawing grid.
import {writeRun} from './runs.js';
import {cartOrigin} from './porterFinish.js';
const origin=cartOrigin.map(a=>Math.round(a*80));
const tau=2*Math.PI;
function pattern(){
 const shapes=[];
 let shape;
 function part(name,mark=0){
  shape={name,mark,points:[],faces:[]};shapes.push(shape);
 }
 function point(x,y,z,u,v,w){
  const scale=127/Math.hypot(u,v,w),p=shape.points;
  p.push([x,y,z,Math.round(u*scale),Math.round(v*scale),Math.round(w*scale)]);
  return p.length-1;
 }
 function ring(n,f){
  const row=[];
  for(let i=0;i<n;i++){const t=i*tau/n;row.push(point(...f(Math.cos(t),Math.sin(t))));}
  return row;
 }
 function belt(a,b,m){
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;shape.faces.push([a[i],a[j],b[j],b[i],m]);}
 }
 function cap(row,m,u,v,w){
  const p=row.map(i=>{const [x,y,z]=shape.points[i];return point(x,y,z,u,v,w);});
  for(let i=1;i<p.length-2;i+=2)shape.faces.push([p[0],p[i],p[i+1],p[i+2],m]);
 }
 // Revolve a series of axial stations. Put the casters on Z, the
 // handle on X, and the spun sockets and crown on Y.
 function spin(x,y,z,axis,levels,m,n=8){
  let base,last;
  for(const [h,r,t=0,width=r] of levels){
   const row=ring(n,(c,s)=>axis===1?[x+r*c,y+h,z-width*s,c,t,-s]:
    axis===2?[x+r*c,y+width*s,z+h,c*width/r,s,t]:[x+h,y+r*c,z+width*s,t,c,s]);
   if(last)belt(last,row,m);else base=row;
   last=row;
  }
  const a=+(axis===0),b=+(axis===1),c=+(axis===2);
  cap(base.reverse(),m,-a,-b,-c);cap(last,m,a,b,c);
 }
 // The shoulder meets a vertical tube at the socket and is horizontal
 // at the crown. Transport the cross section in the tangent plane.
 for(const z of [-18,18]){
  function bow(k,j){
   const t=j/12;
   // Ease into the short crown without leaving the last narrow courses
   // of the stock. The correction has zero slope at both sockets.
   const x=k*39*(1-1.2*t*t+.2*t*t*t);
   const y=110+36*t-10*t*t+16*t**5*(1-t)-144*t**8*(1-t)**2;
   const dx=39*t*(2.4-.6*t),dy=-k*(36-20*t+16*t**4*(5-6*t)-144*t**7*(1-t)*(8-10*t));
   const l=Math.hypot(dx,dy),a=dx/l,b=dy/l;
   const row=ring(8,(c,s)=>[x+2*b*c,y-2*a*c,z-2*s,b*c,-a*c,-s]);
   return {row,a,b};
  }
  function arc(name,samples){
   part(name);
   let first,last;
   for(const [k,i] of samples){
    const q=bow(k,i);
    if(!last)first=q;else belt(last.row,q.row,55);
    last=q;
   }
   cap(first.row.reverse(),55,-first.a,-first.b,0);cap(last.row,55,last.a,last.b,0);
  }
  arc('bridge'+z,[[-1,11],[-1,11.5],[-1,12],[1,11.5],[1,11]]);
  for(const k of [-1,1]){
   const x=k*39,id=x+'/'+z;
   const steps=Array.from({length:12},(_,i)=>[k,k<0?i:11-i]);
   arc('bow'+id,steps);
   part('post'+id);spin(x,0,z,1,[[28,2],[110,2]],55);
   part('seat'+id);spin(x,0,z,1,[[20,3,-.12],[21.3,3,.35],[27,2.64,.18],[28,2,.72]],55);
   part('tyre'+id,1);
   spin(x,5,z,2,[[-2,4.32,-1.4],[-1.43,5,-.19],[1.43,5,.19],[2,4.32,1.4]],37,12);
   part('hub'+id,1);
   for(const side of [-1,1]){
    const rim=[[2*side,2.08,0],[3*side,1.87,side*.48]];
    spin(x,5,z,2,side>0?rim:rim.reverse(),54,6);
   }
   part('pin'+id,1);spin(x,0,z,1,[[10,2],[12,2]],11,6);
  }
 }
 part('saddle');spin(0,136,0,2,[[-18,3.85,0,2],[18,3.85,0,2]],55);
 part('finial');
 spin(0,0,0,1,[[138,2.38,-.18],[139.1,2,.55],[142.43,1.79,-.68],
  [143.46,3.52,-1.02],[145.3,4.68,-.42],[147.4,5,.02],
  [149.73,4.35,.57],[151.43,2.58,1.49],[152,.91,4.7]],55,10);
 // Rounded rectangles swept through a shallow roll at the two edges.
 // The long flats have parallel normals, so the cases read as cases.
 function parcel(x,b,h,w,d,r,m,roll){
  let last,base;
  const levels=roll?[[b,roll,-1.1],[b+roll,0,-.08],[h-roll,0,.08],[h,roll,1.1]]:[[b,0,-.12],[h,0,.12]];
  for(const [y,inset,rise] of levels){
   const row=[];
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const u=(i+.5)*Math.PI*.5,c=(i+j*.5)*Math.PI*.5;
    const a=Math.cos(c),e=-Math.sin(c);
    row.push(point(x+Math.sign(Math.cos(u))*(w-r)+(r-inset)*a,y,
     -Math.sign(Math.sin(u))*(d-r)+(r-inset)*e,a,rise,e));
   }
   if(last)belt(last,row,m);else base=row;
   last=row;
  }
  cap(base.reverse(),m,0,-1,0);cap(last,m,0,1,0);
 }
 for(const [y,h,w,d,m] of [[12,15,47,26,37],[15,18,45,24,55],[18,20,44,23,38]]){
  part('deck'+y,2);parcel(0,y,h,w,d,3,m,0);
 }
 for(const k of [-1,1]){
  const x=k*17,h=k<0?74:87;
  part('case'+k,3);parcel(x,20,h,15,12,2.95,k<0?33:38,1.36);
  part('grip'+k,4);
  spin(x,h+6,0,0,[[-7,1,-.23],[7,1,.23]],40,6);
  for(const e of [-1,1])spin(x+6*e,h,0,1,[[0,1.06],[6,1.06]],55,6);
 }
 return shapes.map(compile);
}
// An origin may be a candidate. Only equality of all six ends, material
// and wear can admit a row. The pose ID is deliberately ignored.
const start=(d,i)=>(d[i]&65535)*4294967296+(d[i+1]&65535)*65536+(d[i+2]&65535);
function section(a){
 const x=(a[0]+a[3])*.5-origin[0],z=(a[2]+a[5])*.5-origin[2];
 const y=a[1]-origin[1],m=a[6],k=Math.sign(x),id=k*39+'/'+Math.sign(z)*18;
 if(y===12||y===15||y===18)return 'deck'+y;
 if(m===37)return 'tyre'+id;
 if(m===54)return 'hub'+id;
 if(m===11)return 'pin'+id;
 if(m===33||m===38)return 'case'+k;
 if(m===40&&z===0||m===55&&z===0&&y<120)return 'grip'+k;
 if(m!==55)return '';
 if(y>=138)return 'finial';
 if(y===134)return z?'bridge'+z:'saddle';
 if(Math.abs(z)!==18)return '';
 return (y===20?'seat':y===28?'post':'bow')+id;
}
// Compute positions, normals, bounds and face codes just once. On a
// cut we only copy complete pieces and assign their current body ID.
function compile(shape){
 const points=new Float32Array(shape.points.length*4),quads=new Uint32Array(shape.faces.length*4);
 const normals=new Uint32Array(points.buffer),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 let v=0,f=0;
 for(const [x,y,z,u,t,w] of shape.points){
  points[v]=(origin[0]+x)/80;points[v+1]=(origin[1]+y)/80;points[v+2]=(origin[2]+z)/80;
  normals[v+3]=(u&255)|((t&255)<<8)|((w&255)<<16);
  for(let j=0;j<3;j++){const a=points[v+j]*80;lo[j]=Math.min(lo[j],a);hi[j]=Math.max(hi[j],a);}
  v+=4;
 }
 for(const [i,j,h,l,m] of shape.faces){
  const [,,,u,t,w]=shape.points[i],axis=Math.abs(t)>=Math.max(Math.abs(u),Math.abs(w))?1:Math.abs(u)>Math.abs(w)?0:2;
  const side=2*axis+((axis===0?u:axis===1?t:w)>0?1:0);
  quads[f++]=i|(m<<20)|(side<<27);quads[f++]=j;
  quads[f++]=h|((0x7f0|shape.mark)<<20);quads[f++]=l|0xc0000000;
 }
 return {name:shape.name,points,quads,lo,hi};
}
let templates;
export function porterCart(node){
 const shapes=templates??=pattern(),rows=new Map(),raw=[],ids=[],need=new Uint16Array(shapes.length);
 for(const a of node.peek()){
  const name=section(a);if(!name)continue;
  const k=shapes.findIndex(q=>q.name===name);
  if(k<0)continue;
  const j=raw.length;writeRun(raw,j,a);
  rows.set(start(raw,j),j);ids.push(k);need[k]++;
 }
 return {id:node.id,rows,need,ids,raw:new Uint32Array(raw),shapes};
}
export function porterSkin(p,model){
 const d=p.data;
 if(p.id!==model.id){
  if(p.id<=1000000)return null;
  // Loose pieces may start with a fine cut. Reject foreign bodies by
  // their unposed footprint, without walking a truck or a whole wall.
  const fine=d[1]<1073741824;
  const x=fine?(d[0]&524287)/8-32768:(d[0]&65535)-32768;
  const z=fine?(d[2]&524287)/8-32768:(d[2]&65535)-32768;
  if(Math.abs(x-origin[0])>47||Math.abs(z-origin[2])>26)return null;
 }
 const {rows,need,ids,raw,shapes}=model,left=need.slice(),seen=new Uint8Array(ids.length),used=new Uint8Array(p.n);
 for(let i=0;i<p.n*4;i+=4){
  const j=rows.get(start(d,i));if(j===undefined||seen[j/4])continue;
  if(d[i]!==raw[j]||d[i+1]!==raw[j+1]||d[i+2]!==raw[j+2]||((d[i+3]^raw[j+3])&0xffe000ff))continue;
  const k=ids[j/4];used[i/4]=1+k;seen[j/4]=1;left[k]--;
 }
 let n=0,vertices=0,faces=0;
 for(let k=0;k<need.length;k++)if(need[k]&&!left[k]){
  n+=need[k];vertices+=shapes[k].points.length;faces+=shapes[k].quads.length;
 }
 if(!n)return null;
 const shade=new Uint32Array(4*n),other=new Uint32Array(4*(p.n-n));
 let a=0,b=0;
 for(let j=0;j<p.n*4;j++)if(used[j>>2]&&!left[used[j>>2]-1])shade[a++]=d[j];else other[b++]=d[j];
 const points=new Float32Array(vertices),quads=new Uint32Array(faces);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],body=d[3]>>8&8191;
 const high=(body>>12)<<31,low=(body&4095)<<20;
 let v=0,f=0;
 for(let k=0;k<need.length;k++)if(need[k]&&!left[k]){
  const shape=shapes[k],base=v/4,q=shape.quads;
  points.set(shape.points,v);v+=shape.points.length;
  for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],shape.lo[i]);hi[i]=Math.max(hi[i],shape.hi[i]);}
  for(let i=0;i<q.length;i+=4){
   quads[f++]=(q[i]+base)|high;quads[f++]=(q[i+1]+base)|low;
   quads[f++]=q[i+2]+base;quads[f++]=q[i+3]+base;
  }
 }
 return {points,quads,shade,other,lo,hi};
}
