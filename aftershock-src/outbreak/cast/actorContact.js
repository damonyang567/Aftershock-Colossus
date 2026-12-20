// References into the same uploaded vertex and index channels used by the native cast.
import {Box3} from "./joints.js";
import {sharedBytes} from "./wardrobe/atlas.js";
const formats={Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Float32Array};
// The first hit walks every index in a mesh to build its contact boxes.
// Share the accessors across rows and keep normalization off that hot path.
class Channel{
 constructor(array,itemSize,normalized){
  this.array=array;this.itemSize=itemSize;this.normalized=normalized;
  this.count=array.length/itemSize;
 }
 getX(i){return this.array[i*this.itemSize];}
 getY(i){return this.array[i*this.itemSize+1];}
 getZ(i){return this.array[i*this.itemSize+2];}
}
class Packed extends Channel{
 getX(i){return Math.max(-1,this.array[i*this.itemSize]/this.divisor);}
 getY(i){return Math.max(-1,this.array[i*this.itemSize+1]/this.divisor);}
 getZ(i){return Math.max(-1,this.array[i*this.itemSize+2]/this.divisor);}
}
const divisors={Int8Array:127,Uint8Array:255,Int16Array:32767,Uint16Array:65535,Uint32Array:4294967295};
export function stream(buffer,info,base=0){
 const [offset,kind,itemSize,normalized,length]=info;
 const array=new formats[kind](buffer,offset-base,length);
 if(!normalized||kind==='Float32Array')return new Channel(array,itemSize,normalized);
 const attr=new Packed(array,itemSize,normalized);
 attr.divisor=divisors[kind];
 return attr;
}
function computeBoundingBox(){
 (this.boundingBox??=new Box3()).setFromBufferAttribute(this.attributes.position);
}
export function attachGeometry(rows,channels,buffer,detail,extend=false){
 const base=sharedBytes;
 function read(info){
  return info[0]<base?stream(buffer,info):detail?stream(detail,info,base):null;
 }
 for(let i=0;i<rows.length;i++){
  const table=channels[i],g=rows[i].geometry;
  if(!table?.position)continue;
  // The full-detail shoe shares its silhouette with the Auto foot solver.
  // Its index and its position are in different buffers. Bind each channel
  // separately. Never recreate the existing cap ranges during an upgrade.
  if(extend&&table.position[0]<base&&(!table.index||table.index[0]<base))continue;
  if(!detail&&table.position[0]>=base)continue;
  if(!extend||table.position[0]>=base||!g.attributes.position){
   g.attributes.position=read(table.position);
   g.boundingBox=null;
  }
  if(table.snarl)g.attributes.snarl=read(table.snarl);
  g.index=table.index?read(table.index):null;
  g.drawRange={start:0,count:table.index?(g.index?.count??0):g.attributes.position.count};
  g.computeBoundingBox=computeBoundingBox;
 }
}

// Outbreak pursuit.js uses a .275 m hip radius. Resolve only the
// remaining squeeze between interpolated rigs. Never move a bank or a
// render proxy: both are inputs to the next interpolation step.
function pair(a,b){
 if(!(a.yielding||b.yielding)||Math.abs(a.p.floor-b.p.floor)>.75)return;
 const gap=a.radius+b.radius;
 // Read the same starting hips for both partners throughout this draw.
 // A queue can then pass pressure back without biasing the first slot.
 let x=a.hipX-b.hipX;
 if(Math.abs(x)>=gap+.025)return;
 let z=a.hipZ-b.hipZ;
 const d2=x*x+z*z;
 if(d2>=(gap+.025)**2)return;
 a.pressed=b.pressed=true;
 // Do not turn float32 rounding at the settled gap into another
 // floor/loose-cover query for each planted foot.
 if(d2>=(gap-.0001)**2)return;
 const d=Math.sqrt(d2);
 if(d>1e-5){
  const weight=(gap-d)/d;
  x*=weight;z*=weight;
 }else{
  // Coincident spawns have no normal. Use the same seeded style on
  // either traversal and split the pair in opposite directions.
  const sign=a.id<b.id?1:-1,angle=(sign>0?a.style:b.style)*6.28;
  x=sign*gap*Math.cos(angle);z=sign*gap*Math.sin(angle);
 }
 if(a.yielding&&b.yielding){x*=.5;z*=.5;}
 if(a.yielding){a.pushX+=x;a.pushZ+=z;}
 if(b.yielding){b.pushX-=x;b.pushZ-=z;}
}

// Outbreak strideRows folds the two axes independently. Here a cell
// only needs to cover the widest hip contact, not the 1.24 m steering
// lookahead. Mark each slot after its query to visit each pair once.
export function crowdContacts(){
 let x=new Int32Array(128),z=new Int32Array(128);
 return function contacts(cast,radius){
  const n=cast.length;
  if(n<16){
   for(let i=1;i<n;i++)if(cast[i].radius){
    for(let j=0;j<i;j++)if(cast[j].radius)pair(cast[i],cast[j]);
   }
   return;
  }
  const words=(n+31)>>>5,scale=1/(2*radius+.025);
  if(words*64>x.length){
   x=new Int32Array(words*64);z=new Int32Array(words*64);
  }else{x.fill(0,0,words*64);z.fill(0,0,words*64);}
  for(let i=0;i<n;i++){
   const a=cast[i];
   if(!a.radius)continue;
   const u=Math.floor(a.hipX*scale),v=Math.floor(a.hipZ*scale);
   const ix=(u&63)*words,iz=(v&63)*words;
   const lx=((u-1)&63)*words,rx=((u+1)&63)*words;
   const lz=((v-1)&63)*words,rz=((v+1)&63)*words;
   const word=i>>>5;
   for(let w=0;w<=word;w++){
    let mask=(x[lx+w]|x[ix+w]|x[rx+w])&(z[lz+w]|z[iz+w]|z[rz+w]);
    while(mask){
     pair(a,cast[32*w+31-Math.clz32(mask&-mask)]);
     mask&=mask-1;
    }
   }
   x[ix+word]|=1<<i;z[iz+word]|=1<<i;
  }
 };
}
