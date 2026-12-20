// Repeat a small field of cured cracks, chipped paint and leaves.
// Build the masks once. A crater or a loose kerb carries its own marks
// because the fragment lookup uses the original material coordinates.
import {printRoom} from './games/faceplates.js';
// A phone keeps every second row and column, each the mean of four.
const size=1024,side=pointer.touch?size/2:size;
export const imprint=new Uint8Array(0);
export const streetWear={size:[2*side,side],format:'rgba8unorm',source:imprint};
function lay(x,data,first,rows){
 const of=size/side,height=rows/of;
 if(of>1)for(let v=0,k=0;v<height;v++)for(let u=0;u<side;u++){
  const a=4*of*(u+size*v),b=a+4,c=a+4*size,d=c+4;
  for(let j=0;j<4;j++,k++)data[k]=(data[a+j]+data[b+j]+data[c+j]+data[d+j]+2)>>2;
 }
 gpu.writeTexture(imprint,[x,first/of],[side,height],data.subarray(0,4*side*height));
}
const cracks=33,chips=685,leaves=127;
export function wearStreet(){
 // Try the usual two uploads first. Under allocation pressure replay
 // the seeded brush strokes into smaller bands of the same texture.
 const edge=new Uint32Array(size*2);
 let capacity=size,brushes=null;
 for(const x of [0,side])for(let first=0;first<size;){
  // Leave room for a scratch texel inside the smaller allocation.
  // The filter always consumes an even number of complete rows.
  const partial=x===0&&capacity<size;
  const rows=Math.min(size-first,partial?capacity-2:capacity);
  let pixels;
  try{pixels=new Uint32Array(size*rows+Number(partial));}
  catch(error){
   if(!(error instanceof RangeError)||capacity<=16)throw error;
   capacity/=4;continue;
  }
  const data=new Uint8Array(pixels.buffer);
  if(x===0){
   if(partial&&!brushes)brushes=new Uint32Array(2*(cracks+chips+leaves));
   paint(data,first,rows,brushes);
   for(let i=0;i<rows;i++){
    edge[2*(first+i)]=pixels[size*i];edge[2*(first+i)+1]=pixels[size*i+1];
   }
  }else{
   for(let i=0;i<rows;i++){
    pixels[size*i]=edge[2*(first+i)];pixels[size*i+1]=edge[2*(first+i)+1];
   }
   printRoom(pixels,first);
  }
  lay(x,data,first,rows);first+=rows;
 }
}
function paint(data,first,rows,brushes){
 let seed=381176;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 // For each cluster, remember the 32-row strips it marked and the
 // random seed after drawing. Later bands can skip distant clusters.
 let strips=0,touched=0,cursor=0;
 if(brushes)for(let i=first;i<first+rows;i++)strips|=1<<(i>>>5);
 function skip(){
  if(!first||brushes[cursor]&strips)return false;
  seed=brushes[cursor+1];cursor+=2;return true;
 }
 function end(){
  if(!first){brushes[cursor]=touched;brushes[cursor+1]=seed;touched=0;}
  cursor+=2;
 }
 // Start with the left wrap texel. The final column and the right
 // wrap texel also start the other half of this texture.
 // In a partial band, all off-band brush marks land on a throwaway
 // texel. Keep consuming random values in the original order.
 const key=rows<size?(x,y)=>{
  if(!first)touched|=1<<((y&1023)>>>5);
  const i=(y&1023)-first;
  return i<0||i>=rows?data.length-4:4*(((x+1)&1023)+(i<<10));
 }:(x,y)=>4*(((x+1)&1023)+((y&1023)<<10));
 // The crack meanders at two scales. Its offshoot grows at an
 // angle to the main tear, then dwindles until it vanishes.
 function vein(x,y,u,v,left,width,branch){
  let a=u,b=v;
  const full=left;
  while(left>0){
   const len=1+rand()*5,bend=(rand()-.5)*1.47;
   const dx=a-b*bend,dy=b+a*bend;
   if(branch&&rand()<.049){
    const turn=rand()>.5?1:-1;
    vein(x,y,a*.47-b*turn*.84,b*.47+a*turn*.84,14+rand()*67,width*.69,false);
   }
   const pull=(rand()-.5)*.26;
   a=.899*a+.101*u-b*pull;b=.899*b+.101*v+a*pull;
   for(let j=0;j<len;j++){
    const scale=(.21+.79*Math.min(1,left/full*2))*width;
    const hx=Math.floor(x),hy=Math.floor(y);
    for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){
     const k=key(hx+m,hy+n);
     const reach=(m+hx-x)**2+(n+hy-y)**2;
     data[k]=Math.max(data[k],Math.min(255,255*(scale+.41-reach*.67)));
    }
    x+=dx;y+=dy;left--;
   }
  }
 }
 for(let i=0;i<cracks;i++){
  if(brushes&&skip())continue;
  const a=rand()*6.283;
  vein(rand()*size,rand()*size,Math.cos(a),Math.sin(a),42+rand()*205,.28+rand()*.965,true);
  if(brushes)end();
 }
 // Chipping propagates from clusters of grit gripped by tyres.
 for(let i=0;i<chips;i++){
  if(brushes&&skip())continue;
  const x=rand()*size,y=rand()*size,d=3+rand()*17;
  for(let j=0;j<18;j++){
   const a=x+(rand()-.5)*d*1.72,b=y+(rand()-.5)*d;
   const r=.21+rand()*rand()*3.67,lim=Math.ceil(r);
   for(let m=-lim;m<=lim;m++)for(let n=-lim;n<=lim;n++){
    if(m*m+n*n>=r*r*(1.+.246*rand()))continue;
    const k=key(Math.floor(a)+m,Math.floor(b)+n)+1;
    data[k]=Math.max(data[k],143+112*rand());
   }
  }
  if(brushes)end();
 }
 // Curl the two halves of a leaf towards its midrib. The fourth
 // channel carries the shaded ochre tone, zero on the cast shadow.
 for(let i=0;i<leaves;i++){
  if(brushes&&skip())continue;
  const cx=rand()*size,cy=rand()*size,drift=12+rand()*74;
  for(let j=0;j<10;j++){
   const x=cx+(rand()-.5)*drift,y=cy+(rand()-.5)*drift;
   const a=6.283*rand(),s=Math.sin(a),c=Math.cos(a),length=2.81+rand()*5.33;
   const width=length*(.35+rand()*.52),value=.28+rand()*.688;
   const r=Math.ceil(length+.6);
   for(let m=-r;m<=r;m++)for(let n=-r;n<=r;n++){
    const v=(m*s+n*c)/length,u=(m*c-n*s)/width-.17*v*v;
    const rib=Math.abs(u);
    const h=v+.191;
    if(rib+.66*Math.abs(h)>.965-.23*Math.abs(h-.02)&&
       rib+.62*Math.abs(v*.8-.312)>.681&&
       rib+.31*Math.abs(v-.02)>.327)continue;
    if(v<-.82||v>1.16||Math.abs(v)>.64&&rib>.74-Math.abs(v)*.63)continue;
    const px=Math.floor(x)+m,py=Math.floor(y)+n;
    const shadow=key(px-1,py-2);
    if(!data[shadow+2])data[shadow+2]=134;
    const k=key(px,py);
    data[k+2]=255;
    data[k+3]=Math.min(255,255*value*(rib<.079?1.26:u>0?.68:.967)*(.861+.212*rand()));
   }
  }
  if(brushes)end();
 }
}
