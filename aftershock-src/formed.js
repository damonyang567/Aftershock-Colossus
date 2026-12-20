import {pressGrid} from './pressGrid.js';
import {decodeRun,writeSpan} from './solid/runs.js';
// The collision lattice stores a long, nearly-flat pressing as a
// single strip. A chord across that strip can miss the crown by a
// whole centimetre. Split only its render surface at common stations.
// An eighth-cell cut retains its exact boundaries on either side.
function widthStep(key,dy){
 const m=key&127;if(m===7||m===15||m===25||m===26)return 0;
 const kind=key>>>21&31;
 if((key&128)===0||key>>>31)return 0;
 if(kind===2||kind===3||kind===4)return dy<=2?10:0;
 // The straight waist (1) has a constant cross section along its
 // full span. Only the rounded corners, arches and belt need cuts.
 if(kind===21||kind===22)return dy<=2?13:0;
 if(kind===17||kind===16)return 11;
 return 0;
}
function extra(pair,n){
 const a=pair&65535,b=pair>>>16;
 return b-a>n?Math.floor((b-1)/n)-Math.floor(a/n):0;
}
function stations(a,n){
  return n&&a[3]-a[0]>n?Math.ceil((a[3]+32768)/n)-1-Math.floor((a[0]+32768)/n):0;
}
function splits(a,n){
 return (stations(a,n)+1)*(stations([a[2],0,0,a[5]],n)+1)-1;
}
function next(p,end,n){
 return Math.min(end,(Math.floor((p+32768)/n)+1)*n-32768);
}
export function formSurface(original){
 const src=pressGrid(original);
 let more=0;
 for(let i=0;i<src.length;i+=4){
  const code=src[i+3];
  if(!(code&128)||(code&127)===7||(code&127)===25||(code&127)===26)continue;
  const y=src[i+1];
  if(y<1073741824){
   const a=decodeRun(src,i);more+=splits(a,widthStep(code,a[4]-a[1]));continue;
  }
  const step=widthStep(code,(y>>>16)-(y&65535));
  if(step)more+=(extra(src[i],step)+1)*(extra(src[i+2],step)+1)-1;
 }
 if(!more)return src;
 const out=new Uint32Array(src.length+4*more);
 let j=0;
 for(let i=0;i<src.length;i+=4){
  const y=src[i+1],key=src[i+3];
  if(y<1073741824){
   const a=decodeRun(src,i),n=widthStep(key,a[4]-a[1]);
   if(!splits(a,n)){
    out[j++]=src[i];out[j++]=y;out[j++]=src[i+2];out[j++]=key;continue;
   }
   const q=a.slice();
   for(let x=a[0];x<a[3];x=q[3]){
    q[0]=x;q[3]=a[3]-a[0]>n?next(x,a[3],n):a[3];
    for(let z=a[2];z<a[5];z=q[5]){
     q[2]=z;q[5]=a[5]-a[2]>n?next(z,a[5],n):a[5];
     writeSpan(out,j,q);out[j+3]=key;j+=4;
    }
   }
   continue;
  }
  const n=widthStep(key,(y>>>16)-(y&65535));
  const a=src[i]&65535,A=src[i]>>>16,b=src[i+2]&65535,B=src[i+2]>>>16;
  if(!n||A-a<=n&&B-b<=n){
   out[j++]=src[i];out[j++]=y;out[j++]=src[i+2];out[j++]=key;continue;
  }
  for(let x=a;x<A;){
   const X=A-a>n?Math.min(A,x+n-x%n):A;
   for(let z=b;z<B;){
    const Z=B-b>n?Math.min(B,z+n-z%n):B;
    out[j++]=x|(X<<16);out[j++]=y;out[j++]=z|(Z<<16);out[j++]=key;z=Z;
   }
   x=X;
  }
 }
 return out;
}
