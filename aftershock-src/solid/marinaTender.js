// Keeper's clinker dinghy, moored to the inner face of the mole.
import {pen,stock} from './kit.js';
export function tender(s){
 const d=pen(40,-1.2,132.5,1);
 for(let j=0;j<17;j++){
  const t=(j+.5)/17,a=-1.7+j*.2,b=a+.2;
  const w=.72*(1-.48*Math.max(0,1-t*2.5)**2-.94*Math.max(0,(t-.4)/.6)**2);
  const h=.43+.16*Math.abs(t*2-1)**2;
  d(-w,-.27,a,w,.15,b,35);
  if(j===0||j===16)d(-w,.15,a,w,h,b,35);
  for(const side of [-1,1]){
   const u=side*(w-.045);
   if(j>0&&j<16)d(u-.045,.15,a,u+.045,h,b,35);
   d(u-.068,h,a,u+.068,h+.057,b,41);
  }
 }
 for(const z of [-.91,-.11,.69])d(-.65,.31,z,.65,.37,z+.213,9);
 for(const x of [-.32,.32]){
  d(x-.025,.37,-1.22,x+.025,.42,1.04,9);
  d(x-.086,.37,-1.33,x+.086,.42,-.91,38);
 }
 for(let i=0;i<8;i++)d(-.67-(i+1)*.0725,.47+i*.098,-.181,-.67-i*.0725,.596+i*.098,-.143,40);
 const runs=stock(d.take());
 for(const a of runs)if(a[6]===35)a[8]=.057;
 s.add('prop',runs,null,0,{tag:'Keeper’s tender'});
}
