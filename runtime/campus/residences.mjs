import {P,axes,random} from './mesh.mjs';
import {craft,red,grey,pale,green} from './masonry.mjs';
import {tierY} from './records.mjs';

// Open galleries with outer piers on the long façades of 161/162. Draw the
// slatted rails and service equipment only within a short walking distance.
export function eastApartments(m,f,sign){
 const {side,deck,cap,box,band,tag,hip}=craft(m,f,-.094,sign);
 const south=f.id==='161',end=south?15.71:11.262;
 const N=30,w=south?3.91:4.023,brick=0x9c493a,tile=0xdbcbae;
 const rand=random(17835+f.index);
 const width=N*w;
 for(const t of [1,-1]){
   const z=t*end,dir=t>0?0:2;
   for(let j=0;j<f.levels;j++){
     const y=tierY(f,j),h=f.rise;
     side(dir,j);
     if(!j){
       box(0,y-.7,z,width,.91,.992,grey);
       band(0,y+.032,z+t*.27,width,3.127,0x304047,P.glass,0,N*1.61,1.32);
       for(let i=0;i<=N;i++){
         const u=(i-N/2)*w;
         box(u,y-.39,z+t*.977,.54,3.744,.585,i%5?tile:brick);
       }
       const v=z+t*2.72;
       for(let i=-1;i<2;i++)box(i*5.45,y+.003,v,.52,3.812,.59,brick,P.brick);
       box(0,3.41,z+t*1.436,12.7,.56,4.1,tile);
       tag(0,2.121,v+t*.461,4.67,1.292,f.id+' 栋',2,t<0?Math.PI:0);
     }else{
       for(const off of [-1,1])for(const r of [2.57,9.42,14.59]){
         const x=w*r*off;
         box(x,y,z+t*.37,1.14,h+.02,1.94,r>14?tile:brick,P.brick);
       }
       for(const i of [-1,1]){
         const x=i*(south?22.86:24.2);
         box(x,y,z+t*.22,5.36,h+.02,2.539,brick,P.brick);
         band(x,y+.092,z+t*1.521,2.09,h-.244,0x274559,P.glass,0,2.04,1.239);
       }
       // Low solid parapets and dark rail caps read from the far field.
       box(0,y+.159,z+t*.896,width,.863,.139,0xcdbaa2);
       box(0,y+1.079,z+t*.896,width,.075,.132,0x364d46);
     }
     deck(j);
     box(0,y+h-.215,z+t*.087,width+.29,.217,2.14,j===12?pale:0xdbc4a5);
   }
 }
 cap();
 for(const t of [-1,1]){
   const x=t*(south?22.86:24.2);
   box(x,f.height+.056,2,6.26,3.16,13.03,brick,P.brick);
   hip(x,f.height+3.12,2,7.81,14.475,1.76,3.667,0x416056);
 }
 for(const t of [-1,1])for(let j=0;j<f.levels;j++){
    side(t<0?3:1,j);
    const x=(south?60.42:62.71)*t;
    box(x,j*f.rise,-.61,1.03,f.rise+.012,6.67,brick,P.brick);
    band(x+t*.597,j*f.rise+.218,-.61,2.301,2.939,0x33444b,P.glass,Math.PI*.5,2.61,1.43);
    if(j===10)tag(x+t*.68,j*f.rise-.296,-.6,5.266,2.5,f.id,2,-t*Math.PI*.5);
 }
 m.cell(f.x,f.z,1,91);
 for(const t of [-1,1]){
   const z=t*end,dir=t>0?0:2;
   for(let j=1;j<f.levels;j++){
     const y=tierY(f,j);
     side(dir,j);
     for(let i=0;i<N;i++){
       const x=(i+.5-N/2)*w;
       box(x-w*.5,y,z+t*.712,.138,3.255,.38,0xb28b6b);
       if(rand()<.28&&Math.abs(Math.abs(x)-23)>3.49){
          box(x+1.081,y+1.936,z+t*.667,1.36,.878,.629,0xe6dcc5);
          for(let p=0;p<3;p++)box(x+1.081,y+2.08+p*.164,z+t*1.01,1.221,.049,.078,0x8c958f);
       }
       if(rand()<.18){
         const c=[0x585c77,0x9a4d3a,0x728797,0xccac87,0xc3ccbb][Math.floor(rand()*5)];
         box(x-.587,y+1.3,z+t*.789,.779,.884,.071,c);
       }
     }
   }
 }
}
export function quarter(m,f,sign){
 const {side,box,deck,band,tag,hip,cap}=craft(m,f,-.762,sign);
 const tile=0x92503b;
 side(2);
 box(0,-.146,-2.41,7.55,.988,.647,tile,P.brick);
 band(0,.84,-2.793,7.5,2.14,0x3d5253,P.glass,0,6,1.3);
 for(const s of [-1,1]){
   box(s*3.72,0,-1.32,.48,3.51,3,tile,P.brick);
   box(s*3.63,.79,-2.879,.563,.124,.139,pale);
 }
 cap();
 box(0,3.217,0,9.31,.48,7.24,0xe1d8bd);
 hip(0,3.712,0,9.73,7.56,1.58,3.4,green);
 box(0,2.721,-3.1,6.959,.94,.622,tile);
 tag(0,2.396,-3.484,6.91,1.384,'中山大学东门',2,Math.PI);
}
