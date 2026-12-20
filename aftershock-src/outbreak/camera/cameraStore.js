// The original model archive is ordered for transfer. For drawing, share its
// exact float words across all 16 tools. Two references per vertex select its
// position, normal and paint. Equal triangle strips share index differences.
// Nothing here rounds a coordinate, colour or normal.
// The shader reads all five offsets from the packet. Keep the registered
// buffer fixed through detail changes and pack Auto into its first part.
const strip=48;
function layout(maxPoints,maxCorners,positions,normals,colours){
 const profiles=2+Math.ceil(maxCorners/192),lookup=profiles+1696*12;
 const xyz=lookup+maxPoints/2,axes=xyz+positions,paint=axes+normals;
 return {maxPoints,maxCorners,profiles,lookup,xyz,axes,paint,size:(paint+colours)*16};
}
const full=layout(252888,2030904,132214,77310,35873);
const phone=layout(158258,681996,61756,24796,3193);
export const storeSize=full.size,phoneStoreSize=phone.size;

function vectors(dst,start,end,bits,compact){
 // The lookup holds a one-based vector index. Every Auto table fits
 // in sixteen bits. Original position, normal and paint words stay intact.
 if(compact&&end-start>65535)throw Error("Weapon lookup capacity");
 const slots=compact?new Uint16Array(1<<bits):new Uint32Array(1<<bits);
 const mask=slots.length-1;
 let count=0;
 return (src,i)=>{
  const x=src[i],y=src[i+1],z=src[i+2],w=src[i+3];
  let h=Math.imul(x,0x9e3779b1)^Math.imul(y,0x165667b1)^Math.imul(z,0x85ebca77)^Math.imul(w,0xc2b2ae3d);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  let j=(h^(h>>>15))&mask;
  while(slots[j]){
   const id=slots[j]-1,k=(start+id)*4;
   if(dst[k]===x&&dst[k+1]===y&&dst[k+2]===z&&dst[k+3]===w)return id;
   j=(j+1)&mask;
  }
  if(start+count>=end)throw Error("Weapon vector table full");
  const id=count++,k=(start+id)*4;
  slots[j]=id+1;
  dst[k]=x;dst[k+1]=y;dst[k+2]=z;dst[k+3]=w;
  return id;
 };
}
export function cameraStore(data,compact=false){
 const {maxPoints,maxCorners,profiles,lookup,xyz,axes,paint,size}=compact?phone:full;
 if(data.byteLength<size)throw Error("Weapon packet capacity");
 const dst=new Uint32Array(data.buffer,data.byteOffset,size/4);
 const position=vectors(dst,xyz,axes,compact?17:18,compact);
 const normal=vectors(dst,axes,paint,compact?16:17,compact);
 const colour=vectors(dst,paint,size/16,compact?13:16,compact);
 const list=new Uint16Array(4096),pattern=new Uint32Array(strip);
 let points=0,corners=0,variants=0,first=0,hash=0;
 dst.set([profiles,lookup,xyz,axes,paint,0,0,0]);
 function addPoints(src,count){
  if(points+count>maxPoints)throw Error("Weapon point capacity");
  for(let j=0;j<count*12;j+=12){
   const a=position(src,j),b=normal(src,j+4),c=colour(src,j+8);
   const offset=4*lookup+2*points++;
   dst[offset]=a|(b<<18);
   dst[offset+1]=(b>>>14)|(c<<3);
  }
 }
 function addPattern(){
  let j=(hash^(hash>>>16))&4095;
  while(list[j]){
   const id=list[j]-1,k=4*profiles+strip*id;
   let i=0;
   while(i<strip&&dst[k+i]===pattern[i])i++;
   if(i===strip)return id;
   j=(j+1)&4095;
  }
  if(variants>=1696)throw Error("Weapon triangle capacity");
  const id=variants++;
  list[j]=id+1;
  dst.set(pattern,4*profiles+strip*id);
  return id;
 }
 function addCorners(src,count){
  if(corners+count>maxCorners)throw Error("Weapon corner capacity");
  let cursor=corners%strip;
  for(let i=0;i<count;i++){
   if(cursor===0){first=src[i];hash=0x811c9dc5}
   const delta=src[i]-first;
   pattern[cursor++]=delta;
   hash=Math.imul(hash^delta,16777619);
   if(cursor===strip){
    dst[8+Math.floor(corners/strip)]=first|(addPattern()<<18);
    cursor=0;
   }
   corners++;
  }
 }
 function finish(){
  const left=corners%strip;
  if(left){
   for(let i=left;i<strip;i++){
    pattern[i]=-first;
    hash=Math.imul(hash^pattern[i],16777619);
   }
   dst[8+Math.floor(corners/strip)]=first|(addPattern()<<18);
  }
  dst[5]=points;dst[6]=corners;dst[7]=variants;
 }
 return {data,size,addPoints,addCorners,finish};
}
