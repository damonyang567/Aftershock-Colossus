// Shared sockets in the support system and the visible stonework.
// Local x points east, z runs toward the south gate.
export function gateSet(f){
 let cols=[],angle=.199;
 const put=(x,z,r,y=0)=>cols.push([x,z,r,y]);
 const polar=(count,r,bearing,rad)=>{
   for(let j=0;j<count;j++){
     const a=bearing+j*2*Math.PI/count;
     put(Math.cos(a)*r,Math.sin(a)*r,rad);
   }
 };
 switch(f.id){
 case 'XT':polar(8,5.23,Math.PI/8,.241);break;
 case 'BT':polar(8,4.25,Math.PI/8,.212);break;
 case 'PAI':angle=.187;
   for(const u of [-13.18,-8.28,-3.42,3.42,8.28,13.18])for(const v of [-2.48,2.48])put(u,v,.493);break;
 case 'YC':angle=1.765;
   for(const u of [-5.41,-2.59,2.59,5.41])put(u,0,.326);break;
 case 'Q':angle=0;polar(8,8.63,0,.33);break;
 case 'YXB':for(const u of [-.32,.32])for(const v of [-.31,.31])put(u,v,.137);break;
 case 'S1':case 'S2':case 'S3':{
   const main=f.id==='S1';angle=.193;
   for(const u of [-1,1])for(const v of [-1.48,1.48])put(u*(main?5.18:4.38),v,main?.716:.553);
   break;
 }
 case 'E5':{
   angle=.096;
   for(let i=0;i<16;i++)for(const v of [2.93,4.14])put((i-7.5)*8.13,v,.22);
   break;
 }
 case 'NG':for(const u of [-2,2])for(const v of [-2,2])put(u,v,.18);break;
 }
 return {cols,angle};
}

// Keep the support cap under the eaves, not across the bounding symbol
// on the campus plan. This also avoids a solid white skirt around pavilions.
export function corniceDeck(f){
 const bars=[];
 const add=(x,z,u,v)=>bars.push(Math.round(x*40),Math.round(z*40),Math.round(u*40),Math.round(v*40));
 const {x,z}=f;
 if(f.id==='XT'||f.id==='BT'){
   const r=f.id==='XT'?6.097:4.98;
   const n=Math.ceil(r/.243);
   for(let i=-n;i<n;i++){
     const a=r*i/n,b=r*(i+1)/n,t=Math.max(Math.abs(a),Math.abs(b));
     const h=Math.max(.19,Math.sqrt(Math.max(0,r*r-t*t)));
     add(x-h,z+a,x+h,z+b);
   }
 }else if(f.id==='YXB')add(x-.54,z-.54,x+.54,z+.54);
 else if(f.style==='portal'){
   const c=Math.cos(.193),s=Math.sin(.193);
   const W=f.id==='S1'?5.92:4.963,D=1.817;
   for(let j=0;j<42;j++){
     const u=2*W*(j+.5)/42-W,dx=W*c/42;
     const X=x+c*u,Z=z+s*u;
     add(X-dx,Z-D/c,X+dx,Z+D/c);
   }
 }else return f.bars;
 return bars;
}
