import {P,TAU} from './mesh.mjs';

const white=0xeee9d6,net=0xaaa994,steel=0x617c76;
export function equipment(ctx){
 const {m,pos,box,bar,post,f}=ctx;
 const w=f.span;
 switch(f.type){
 case 'flood':
   post(0,-.13,0,.235,15.84,0x606766,.137);
   post(0,-.13,0,.47,1.23,0x777069,.38);
   for(const u of [-1,1])bar(0,13.27,0,0,15.69,u*1.97,.122,steel);
   box(0,15.21,0,.31,1.67,5.63,0x3b4a49);
   for(let i=-3;i<=3;i++)for(const y of [15.37,16.1])
     box(-.231,y,i*.78,.22,.65,.68,0xffedcd,P.light);
   break;
 case 'pennant':
   post(0,-.05,0,.032,1.61,white);
   m.tri(pos(0,1.58,0),pos(.47,1.44,.15),pos(0,1.24,0),0xf38234);break;
 case 'goal':{
   const h=w<6?2.09:2.44;
   for(const k of [-1,1]){
     const s=k*w/2;
     bar(0,0,s,0,h,s,.142,white);
     bar(0,h,s,.84,h,s,.082,white);
     bar(.84,h,s,1.99,.07,s,.071,white);
     bar(0,.063,s,2.01,.063,s,.098,white);
     m.quad(pos(0,0,s),pos(0,h,s),pos(.84,h,s),pos(2,0,s),net,P.fence,h,1.56);
   }
   bar(0,h,-w*.5,0,h,w*.5,.136,white);
   bar(2,.045,-w*.5,2,.045,w*.5,.071,white);
   bar(.84,h,-w*.5,.84,h,w*.5,.046,white);
   for(const [x,y,a,b] of [[0,h,.84,h],[.84,h,2,0]])
     m.quad(pos(x,y,-w/2),pos(x,y,w/2),pos(a,b,w/2),pos(a,b,-w/2),white,P.fence,w,Math.hypot(a-x,b-y));
   break;
 }
 case 'net':
   for(const t of [-1,1])post(0,0,w*.5*t,.067,1.13,0x1b4840);
   for(const s of [-1,1]){
     m.quad(pos(0,.025,0),pos(0,.025,s*w/2),pos(0,1.05,s*w/2),pos(0,.915,0),0x243933,P.fence,w/2,1.12);
     bar(0,.915,0,0,1.07,s*w/2,.059,white);
   }
   bar(0,.025,0,0,.915,0,.053,white);break;
 case 'goalpost':{
   const X=-w*1.96,h=3.05,c=0x185451;
   box(0,-.076,0,.69,.26,.74,c);
   box(0,0,0,.44,1.92,.449,c);
   box(0,1.88,0,.207,1.56,.212,c);
   for(const s of [-1,1])bar(0,2.04,0,X,3.19,.559*s,.109,c);
   bar(0,3.39,0,X,3.39,0,.158,c);
   box(X,2.91,0,.105,1.125,1.82,0xc7d9cf);
   for(const u of [-1,1]){
     box(X-.056,2.92,u*.877,.027,1.1,.052,c);
     box(X-.062,h,u*.301,.024,.455,.042,0xb8462e);
   }
   for(const y of [h,h+.431])box(X-.068,y,0,.039,.038,.636,0xb93b27);
   for(const y of [2.919,3.993])box(X-.067,y,0,.038,.042,1.79,c);
   box(X-.146,h,0,.217,.049,.195,0xc7492b);
   const rim=(t,r=.236,y=h)=>pos(X-.387+r*Math.cos(t),y,r*Math.sin(t));
   for(let i=0;i<10;i++){
     const a=i*TAU/10,b=(i+1)*TAU/10;
     m.beam(rim(a),rim(b),.037,0xf26736);
     m.quad(rim(a),rim(b),rim(b,.145,h-.395),rim(a,.145,h-.395),white,P.fence,.17,.48);
   }break;
 }
 case 'block':
   box(0,-.03,0,.58,.61,.574,white);box(0,.55,0,.74,.119,.727,0x266b81);
   box(.217,.66,0,.12,.116,.52,white);
   for(const s of [-1,1])bar(-.28,.26,.19*s,-.47,.26,.19*s,.034,steel);
   bar(-.47,.26,-.24,-.47,.26,.24,.039,steel);break;
 case 'ladder':
   for(const u of [-.336,.336]){
      bar(u,0,.413,u,.595,.413,.069,steel);
      bar(u,0,-.419,u,.595,-.419,.069,steel);
      for(let j=0;j<7;j++){
        const p=t=>pos(u,.595+.396*Math.sin(t),.415*Math.cos(t));
        m.beam(p(Math.PI*j/7),p(Math.PI*(j+1)/7),.06,steel);
      }
   }
   bar(-.349,.117,-.419,.349,.117,-.419,.055,steel);break;
 }
}
