// The shutter follows every body that changed pose in its four most recent
// samples.
export class Travel{
 constructor(){this.age=new Uint8Array(8192);}
 clear(){this.age.fill(0);}
 // Whether one did.
 sample(now,slot,current,previous){
  const a=this.age;
  let active=false;
  for(let i=1,size=Math.max(current,previous);i<size;i++){
   const j=i*16;
   let frames=0;
   if(i<current&&now[j+15]>.5){
    frames=a[i]?a[i]-1:0;
    if(i>=previous||!now[slot+j+15])frames=4;
    else for(let k=j;k<j+15;k++)if(now[k]!==now[slot+k]){frames=4;break;}
   }
   a[i]=frames;if(frames)active=true;
  }
  return active;
 }
}
