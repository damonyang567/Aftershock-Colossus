// Drawing stock only. The original 12.5 mm bodies still own every
// fracture, contact, ray hit, material sample and moving part.
// On a double-cell pressing the die in finish.js fixes the height at
// each vertex. A vertical step in the cutting grid isn't a raised seam.
// Tile only the occupied footprint. Never bridge a hole or a second
// sheet, and leave burns, fine cut lips and all supporting ribs alone.
const pitch=6;
function sheet(w){
 const type=w>>>21&31,mat=w&127;
 return type>=2&&type<=4&&(w&128)&&w<2147483648&&((mat>=31&&mat<=36)||mat===56);
}
function rows(src){
 let map=null;
 for(let i=0;i<src.length;i+=4){
  const code=src[i+3];if(!sheet(code))continue;
  const y=src[i+1];if(y<1073741824||(y>>>16)-(y&65535)!==2)continue;
  const u=src[i],v=src[i+2],x=u&65535,z=v&65535,X=u>>>16,Z=v>>>16;
  // A pinch weld lies below the outer skin on each side of the roof.
  if((code>>>21&31)===4&&Math.max(X-x,Z-z)>70&&Math.min(X-x,Z-z)<=8)continue;
  if(!map)map=new Map();
  let r=map.get(code);
  if(!r)map.set(code,r={code,x,z,X,Z,parts:[]});
  r.x=Math.min(x,r.x);r.z=Math.min(z,r.z);r.X=Math.max(X,r.X);r.Z=Math.max(Z,r.Z);r.parts.push(i);
 }
 return map;
}
function tessellate(src,r){
 const W=r.X-r.x,D=r.Z-r.z;
 if(r.parts.length<124||W>256||D>256||Math.min(W,D)<7)return null;
 const grid=new Uint16Array(W*D);
 for(let j=0;j<r.parts.length;j++){
  const q=r.parts[j],Y=src[q+1]>>>16;
  const x=(src[q]&65535)-r.x,X=(src[q]>>>16)-r.x;
  const z=(src[q+2]&65535)-r.z,Z=(src[q+2]>>>16)-r.z;
  for(let v=z*W;v<Z*W;v+=W)for(let i=x+v;i<X+v;i++){
   if(grid[i])return null;
   grid[i]=Y;
  }
 }
 const out=[];
 for(let b=0;b<D;b+=pitch)for(let a=0;a<W;a+=pitch){
  const B=Math.min(b+pitch,D),A=Math.min(a+pitch,W);
  for(let v=b;v<B;v++)for(let u=a;u<A;){
   const start=u+v*W;let lo=grid[start],hi=lo;
   if(!lo){u++;continue;}
   let end=u+1,last=v+1;
   while(end<A){
    const y=grid[v*W+end];
    if(!y||y>lo+3||y<hi-3)break;
    lo=Math.min(lo,y);hi=Math.max(hi,y);end++;
   }
   next:while(last<B){
    let l=lo,h=hi;
    for(let ix=u;ix<end;ix++){
     const y=grid[last*W+ix];
     if(!y||y>l+3||y<h-3)break next;
     l=Math.min(l,y);h=Math.max(h,y);
    }
    lo=l;hi=h;
    for(let ix=u;ix<end;ix++)grid[last*W+ix]=0;
    last++;
   }
   const y=(lo+hi+1)>>1;
   out.push(r.x+u|((r.x+end)<<16),y-2|(y<<16),r.z+v|((r.z+last)<<16),r.code);
   u=end;
  }
 }
 return out.length<r.parts.length*4?out:null;
}
export function pressGrid(src){
 if(src.length<496)return src;
 const map=rows(src);if(!map)return src;
 let saved=0,slots=null;
 for(const r of map.values()){
  const next=tessellate(src,r);if(!next)continue;
  if(!slots)slots=new Uint8Array(src.length/4);
  for(const k of r.parts)slots[k/4]=1;
  slots[r.parts[0]/4]=2;r.tiles=next;
  saved+=r.parts.length*4-next.length;
 }
 if(!saved)return src;
 const out=new Uint32Array(src.length-saved);
 let at=0;
 for(let i=0;i<src.length;i+=4){
  const slot=slots[i/4];
  if(!slot){
   out[at++]=src[i];out[at++]=src[i+1];out[at++]=src[i+2];out[at++]=src[i+3];
  }else if(slot===2){
   const tiles=map.get(src[i+3]).tiles;out.set(tiles,at);at+=tiles.length;
  }
 }
 return out;
}
