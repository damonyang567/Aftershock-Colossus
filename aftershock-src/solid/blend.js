// A shared vertex at a two-material boundary needs the same albedo
// on both sides. A face already knows its own material, so storing
// A xor B recovers the other one from *either* side. Two more bits
// describe the coverage of the lower id, in the spare byte after the
// packed normal. Three-way junctions keep their exact face shading.
// This never changes the volume, the hit material or the normal.
let pairs=new Uint32Array(0);
export function blendSurface(mesh){
 if(mesh.blended)return;
 mesh.blended=true;
 const {points,quads:f}=mesh,n=points.length/4;
 if(!f.length)return;
 let first=0;
 const mat=(f[0]>>>20)&63;
 while(first<f.length&&((f[first]>>>20)&63)===mat)first+=4;
 if(first===f.length)return;
 if(pairs.length<n)pairs=new Uint32Array(n);
 else pairs.fill(0,0,n);
 for(let i=0;i<f.length;i+=4){
  const m=(f[i]>>>20)&63;
  for(let j=i;j<i+4;j++){
   const k=f[j]&1048575,u=pairs[k];
   if(!u)pairs[k]=4096|m;
   else if((u&63)===m)pairs[k]=u+4096;
   else if(!(u&4032)||((u>>>6)&63)===m)pairs[k]=(u|(m<<6))+1048576;
   else pairs[k]=2147483648;
  }
 }
 const data=new Uint32Array(points.buffer,points.byteOffset,points.length);
 for(let i=0;i<n;i++){
  const u=pairs[i];
  if(!(u&4032)||u>=2147483648)continue;
  const a=u&63,b=(u>>>6)&63,A=(u>>>12)&255,B=(u>>>20)&255;
  const weight=(a<b?A:B)/(A+B);
  const q=weight<.23?0:weight<.41667?1:weight<.58333?2:3;
  const t=i*4+3;
  data[t]=(data[t]&16777215)|((a^b)<<24)|(q<<30);
 }
}
