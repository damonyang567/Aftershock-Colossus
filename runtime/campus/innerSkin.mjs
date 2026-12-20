// Panel the *inner* surface of each physical wall. An outline may be
// stepped at its corners. Probe the solid footprint rather than assuming
// every piece with a south support flag has a south-facing inner face.
import {historical} from './records.mjs';
const cache=new WeakMap();
function occupied(a,x,z){
 for(let i=0;i<a.length;i+=4)
   if(x>=a[i]&&x<a[i+2]&&z>=a[i+1]&&z<a[i+3])return true;
 return false;
}
export function lining(f){
 if(cache.has(f))return cache.get(f);
 const panels=[[],[],[],[]],a=f.walls;
 for(let i=0;i<a.length;i+=5){
    const x=.5*(a[i]+a[i+2]),z=.5*(a[i+1]+a[i+3]);
    const w=a[i+2]-a[i],d=a[i+3]-a[i+1],along=w>=d;
    const deep=along?d:w,l=along?w:d;
    const u=along?0:deep*.5+6,v=along?deep*.5+6:0;
    const plus=occupied(f.bars,x+u,z+v),minus=occupied(f.bars,x-u,z-v);
    if(plus===minus)continue;
    const s=plus?1:-1,angle=along?(s>0?0:Math.PI):(s>0?-Math.PI*.5:Math.PI*.5);
    panels[a[i+4]].push({x:(x+(along?0:deep*.5*s))/40,z:(z+(along?deep*.5*s:0))/40,
      w:l/40,angle,c:Math.cos(angle),s:Math.sin(angle)});
 }
 cache.set(f,panels);return panels;
}
export function innerWalls(add,bind,f,j,y,Y,use,lod,tint){
 if(lod===2)return;
 const near=lod===0,H=Y-y,panels=lining(f),slot=f.slot+Math.floor(j/f.step);
 const retro=historical.has(f.style),frame=retro?0x724934:0x677a77;
 const velvet=use==='hall'?0x873126:use==='dorm'?0x659299:0x347972;
 const hasDrapes=['hall','dorm','lecture','hotel','flat','residence','office','lab'].includes(use);
 const sill=use==='gym'?Math.min(H-1.55,2.95):use==='hall'?1.487:use==='dorm'?.988:.884;
 const height=Math.min(use==='gym'?3.9:2.59,H-sill-.352);
 let index=0;
 for(let d=0;d<4;d++){
   bind(slot,1<<d);
   for(const a of panels[d]){
     const board=(u,l,v,w,h,t,c,k=41,prop=0)=>
       add(a.x+u*a.c-v*a.s,l,a.z+u*a.s+v*a.c,w,h,t,c,k,a.angle,prop);
     // Conceal the inner brick core. It is still visible at fresh breaks.
     board(0,y+.007,.011,a.w+.019,H-.024,.035,tint);
     if(near){
       board(0,y+.023,.039,a.w,.139,.044,retro?0x79513b:0x65736b,42);
       board(0,Y-.118,.041,a.w,.114,.05,0xdfdacf);
     }
     if(a.w<1.286||height<.82||use==='server')continue;
     const n=Math.max(1,Math.round(a.w/(retro?3.26:3.062))),step=a.w/n;
     const w=Math.min(2.873,step*(retro?.644:.741));
     for(let k=0;k<n;k++){
       const x=((k+.5)/n-.5)*a.w,state=(13*f.index+7*j+index++*19)%37;
       if(state%9===1&&use!=='gym')continue;
       board(x,y+sill-.059,.077,w+.117,height+.119,.105,frame,44);
       board(x,y+sill,.136,w,height,.033,0xb2c7b9,57,state);
       board(x,y+sill-.074,.107,w+.198,.067,.234,0xcebda0,43);
       if(!near)continue;
       board(x,y+sill+height*.719,.166,w+.054,.058,.072,frame,44);
       const bays=w>1.88?3:2;
       for(let i=1;i<bays;i++)board(x+(i/bays-.5)*w,y+sill,.159,.044,height,.058,frame,44);
       if(hasDrapes&&!(state%5===2&&use!=='lecture')){
         const top=y+sill+height+.118,bottom=y+(use==='hall'?.335:sill-.156);
         board(x,top,.231,w+.26,.046,.06,0x4b514c,44);
         for(const t of [-1,1]){
            const width=t>0&&state%5===1?.36*w:.165*w;
            const u=x+t*(w*.5-width*.5+.054);
            board(u,bottom,.236,width,top-bottom,.117,velvet,53,28+width*12);
            board(u,y+sill+.412,.305,width+.012,.061,.018,retro?0xc19857:0x95b4a5,45);
         }
       }
     }
   }
 }
}
