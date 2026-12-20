// A continuous mat has steel bars cast in a one-cell layer of
// concrete. Their ends and every exposed edge must keep the original
// stock even after a second cut. Combine only runs whose cell-by-cell
// material pattern can be represented exactly in the surface word.
// The original bars still go to the air and lighting volumes.
const mask=0xffe000ff;
// Downtown stock uses .246 m centres, measured in 1/25ths of a
// cell. The waterfront mats have an integral pitch of 31 cells.
const eligible=w=>(w&mask)===6||(w&mask)===11;
function sequence(d,i,k,wide=false){
 const step=wide?1:25,cycle=wide?31:492;
 const other=2-k,across=d[i+other];
 if((across>>>16)-(across&65535)<4)return 0;
 const member=d[i+3]&0x1fff00;
 const origin=d[i+k]&65535;
 const y=d[i+1];
 let left=0,bars=0,first=-1,lo=0,hi=step-1,done=0;
 let steel=(d[i+3]&255)===11;
 for(let p=i;p<d.length;p+=4){
  const w=d[p+3],v=d[p+k];
  if((w>>>0)!==(member|(steel?11:6))||y!==d[p+1]||d[p+other]!==across||(v&65535)!==origin+left)break;
  const end=(v>>>16)-origin;
  if(steel){
   if(end!==left+1)break;
   if(bars===0){if(left>20)break;first=left;}
   const off=bars*cycle-step*(left-first);
   const nextLo=Math.max(lo,off),nextHi=Math.min(hi,off+step-1);
   if(nextLo>nextHi)break;
   lo=nextLo;hi=nextHi;bars++;
  }else if(end<=left||end-left>(wide?30:20))break;
  if(bars>=2){
   // No unseen bar is allowed in the leading or trailing concrete.
   const low=Math.max(lo,step*(first+1)-cycle);
   const high=Math.min(hi,bars*cycle-(end-1-first)*step-1);
   if(low<=high&&(!wide||first<20)){
    const phase=(low-step*first+2*cycle)%cycle;
    if((((phase+step*(end-1))%cycle)<step)===steel){
     done=((p+4-i)<<10)|((k&2)<<8)|(wide?492+first:phase);
    }
   }
  }
  left=end;steel=!steel;
 }
 return done;
}
export function joinMats(d){
 if(d.length<20)return null;
 let faces=null,solid=null,written=0,count=0,prior=0;
 for(let i=0;i<d.length;i+=4){
  const y=d[i+1];
  if(y<1073741824||(y>>>16)-(y&65535)!==1||!eligible(d[i+3]))continue;
  const q=sequence(d,i,0)||sequence(d,i,2)||sequence(d,i,0,true)||sequence(d,i,2,true);
  if(!q)continue;
  const words=q>>>10;
  const axis=(q>>>8)&2;
  if(!faces){faces=new Uint32Array(d.length);solid=new Uint32Array(d.length);}
  for(let j=prior;j<i;j++)faces[written++]=d[j];
  const t=written;
  faces[t]=d[i];faces[t+1]=y;faces[t+2]=d[i+2];
  faces[t+axis]=(d[i+axis]&65535)|(d[i+words-4+axis]&0xffff0000);
  faces[t+3]=0x80000086|(d[i+3]&0x1fff00)|((q&1023)<<21);
  written+=4;
  prior=i+words;
  for(let j=i;j<prior;j++)solid[count++]=d[j];
  i=prior-4;
 }
 if(!faces)return null;
 for(let j=prior;j<d.length;j++)faces[written++]=d[j];
 return {faces:faces.slice(0,written),solid:solid.slice(0,count)};
}
