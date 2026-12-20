// Feet are built in the very same frame as the ground-pressure map.
// The five pad centres come from imprint.mjs, measured from SOLE_Z.
import {TAU,ease} from './rig.mjs';
import {TOES} from './imprint.mjs';
import {SOLE_Z} from './soleSlope.mjs';
import {spline} from './geometry.mjs';
export const TOE_TAG=17;
// Longitudinal sections [z, half width, floor, dorsal height, outward offset].
// The inside of the foot is narrower and lifted through the instep.
const sole=[
 [-2.927,.039,.87,.941,0],[-2.73,1.34,.21,1.92,0],[-2.33,2.051,.027,2.91,0],
 [-1.38,2.624,0,3.87,.013],[-.54,2.765,0,4.13,.055],
 [.61,2.732,0,3.967,.201],[1.39,2.612,0,3.629,.345],
 [2.37,2.896,0,3.194,.161],[3.24,3.134,0,2.648,.01],
 [4.03,3.18,0,2.144,-.069],[4.675,2.961,0,1.819,-.198],
 [5.08,2.497,.015,1.615,-.478],[5.49,1.79,.125,1.47,-.974],
 [5.81,.861,.284,1.287,-1.683],[5.952,.065,.546,.664,-1.684]
];
const toe=[
 [-2.984,.255,.774,1.191],[-2.29,.672,.375,1.854],[-1.789,.939,.101,1.901],
 [-1.174,1.012,.023,1.807],[-.776,1.003,.003,1.744],
 [-.467,.914,0,1.53],[0,.961,0,1.493],[.377,.984,0,1.52],
 [.78,.933,.024,1.427],[1.108,.788,.086,1.241],
 [1.32,.51,.23,1.014],[1.408,.033,.563,.606]
];
function ring(rows,side,x0,z0,w,h,base=false){
 let old=-1,c;
 return (u,v)=>{
   if(old!==v){old=v;c=spline(rows,v);}
   const a=u*TAU;
   const dx=Math.cos(a),r=(Math.sin(a)+1)*.5;
   const [z,half,low,high,bias=0]=c;
   const inside=ease(-dx*side);
   const arch=base?.637*inside*Math.exp(-.587*(z-1.29)**2):0;
   const y=Math.max(0,low)+(high-Math.max(0,low))*r**1.44+arch*(1-r);
   const root=base?0:(1-ease((z+2.76)/2.28))*(4.15-x0)*.249;
   return [side*(x0+bias+root)+dx*Math.max(.019,half)*w,y*h,z0+z];
 };
}
export function sculptFoot({patch,bundle,oval},side,b,ankle){
 const id=b+2;
 const mirror=rows=>rows.map(([x,...p])=>[side*x,...p]);
 patch(id,0x8b2525,1,28,(sole.length-1)*3,ring(sole,side,4.15,0,1,1,true),true,23);
 for(let j=0;j<5;j++){
   const [lateral,forward,width]=TOES[j],x=4.15+lateral,z=SOLE_Z+forward;
   const h=1.127-j*.074;
   const rx=Math.min(j===0?.695:.634,width);
   patch(id,[0x9c2725,0xa2322b,0x982624,0xa02c28,0x922524][j],1,16,(toe.length-1)*2,
     ring(toe,side,x,z,rx,h),true,TOE_TAG+j);
   // Extensor bundles are rooted beneath the forefoot. The fascia itself
   // is shaded on these surfaces so that there is no gap above the skin.
   bundle(id,j%2?0x9c2c28:0xae352b,1,mirror([
     [4.15+lateral*.36,3.12,1.68,.123,.121],
     [4.15+lateral*.598,2.814-.096*Math.abs(lateral),2.681,.41,.489],
     [4.15+lateral*.825,2.321-.087*Math.abs(lateral),3.505,.487,.476],
     [4.15+lateral*.942,1.801-.097*j,4.097-.078*j,.485,.409],
     [x,1.648*h,z-.923,.36,.303],
     [x,1.031*h,z-.351,.118,.067]
   ]),[0,1,0],12,3,24);
 }
 // Lateral and medial malleoli blend with the shank as the ankle bends.
 for(const f of [-1,1]){
   oval(ankle,0xc88971,0,[side*(4.15+f*2.228),3.344-.241*f,-.459-.354*f],
     [.469,.973,.833],.135*f*side,14);
 }
}
