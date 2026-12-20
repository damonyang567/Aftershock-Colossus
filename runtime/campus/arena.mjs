// Large north gym. Proportions and court count are fitted to the game
// footprint. The wall treatment and colour zones follow the campus photos.
import {at,rect} from './spaces.mjs';
const end=39.18,side=21.36,half=Math.PI*.5;
const signs=[-1,1],banks=[-31.4,-22.4,-13.4,-4.45,4.45,13.4,22.4,31.4];
const red=0xb72935,blue=0x394e92,lemon=0xd8bf45,dark=0x28333b,rail=0x879294,
  wood=0xd8bc90,cream=0xe4dac2,green=0x1b7556,gold=0xe3af36;
export const gymMotto='博學審問慎思明辨篤行';
function courts(fn){
 for(let i=-1.5;i<=1.5;i++)for(let k=-1.5;k<=1.5;k++)fn(i*16.852,k*9.44);
}
const entrance=(i,s)=>s>0?i===1||i===4||i===7:i===0||i===3||i===6;
const support=(s)=>s<0?32:64;
function stock(emit){
 // End screens, stands on each side, and court posts get separate
 // members. A net is tied to its pair of posts rather than the far roof.
 for(let s of signs){
   emit(1,0,s*end,0,.246,18.72,side*2+.13,49,.213);
   emit(1,1,s*(end-.214),0,.247,4.317,9.17,11,.059,8.659);
   const flag=support(s);
   for(let i=0;i<banks.length;i++){
     const u=banks[i];
     if(entrance(i,s)){
       for(let t of signs)emit(flag,2,u+3.011*t,s*side,2.814,3.773,.243,49,.284);
       emit(flag,2,u,s*side,3.254,1.035,.243,49,.284,2.738);
     }else{
       emit(flag,2,u,s*side,8.838,3.773,.243,49,.284);
       emit(flag,3,u,s*(side-.419),8.25,2.231,.535,8,.148);
     }
   }
   // Tier slabs have a usable stepped aisle at each break in the seats.
   for(let i=0;i<13;i++){
     const h=3.773+.418*i,v=side+.571+i*1.014;
     emit(flag,4,0,s*v,72.24,.204,1.014,6,.294,h-.198);
     emit(flag,5,0,s*(v+.482),72.24,.225,.066,49,.217,h+.006);
   }
   emit(flag,2,0,s*(side+13.559),72.24,18.638,.322,49,.216);
   for(let i=-4;i<=4;i++)emit(flag,6,8.02*i,s*(side+7.148),.361,6.328,.333,6,.84);
 }
 courts((x,z)=>{
   for(let v of signs){
     emit(8,7,x,z+v*3.122,.412,.162,.353,11,.141);
     emit(8,8,x,z+v*3.122,.062,1.449,.068,11,.244,.162);
   }
 });
}
// Produce the same fittings for simulation and for batched local art.
export function gymStock(r,y,add,rectangle){
 const members=new Map();
 stock((flag,kind,u,v,w,h,d,m,density,l=0)=>{
   if(!members.has(flag))members.set(flag,[]);
   members.get(flag).push(rectangle(rect(r,u,v,w,d),y+l,y+l+h,m,density));
 });
 for(const [flag,runs] of members)add(flag===8?'furniture':'wall',runs,0,flag);
}
export function gymArt(f,r,y,H,add,bind,lod,words){
 const near=lod===0,mid=lod<2;
 function b(x,l,z,w,h,d,c,k=41,a=0,prop=0,tilt=0){
   const [X,Z]=at(r,x,z);
   add(X,y+l,Z,w,h,d,c,k,(r.spin?half:0)+a,prop,tilt);
 }
 const bindGroup=flag=>bind(f.roomSlot,flag);
 bindGroup(16);
 b(0,.025,0,2*end,.038,side*2,0xe6c99c,50);
 function lines(x,z){
   // Emit one playing surface per court. The paint shader filters the
   // stripes in screen space even when viewed along the floor.
   b(x,.061,z,14.16,.011,6.89,0xe6c99c,65);
 }
 if(mid)courts(lines);
 bindGroup(8);
 courts((x,z)=>{
   b(x,.801,z,6.17,.734,.016,0x293132,56,half);
   b(x,1.519,z,6.22,.046,.037,0xe6e2d5,45,half);
   for(let t of signs){
     const v=z+t*3.122;
     b(x,.064,v,.451,.166,.406,green,44);
     b(x,.159,v,.096,1.481,.117,gold,44);
     if(near){
       b(x,1.55,v,.124,.066,.123,cream,44);
       b(x,.089,v,.489,.041,.437,lemon,44);
       b(x,.58,v,.114,.051,.139,0xa33e36,44);
     }
   }
 });
 bindGroup(1);
 for(const s of signs){
    const u=s*end,angle=s<0?-half:half;
    b(u,.063,0,side*2+.161,18.828,.31,wood,61,angle);
    b(u-s*.227,.063,0,side*2+.183,.266,.23,0x6c5e4e,42,angle);
    b(u-s*.259,8.539,0,9.492,4.652,.29,0x202326,44,angle);
    b(u-s*.416,8.736,0,9.15,4.274,.056,0x221d1d,41,angle);
    if(!mid)continue;
    for(let i=0;i<gymMotto.length;i++){
      const word=words[gymMotto[i]];
      if(word!==undefined){
         const z=s*((Math.floor(i/2)-2)*3.077+(i%2-.5)*1.224);
         b(u-s*.183,6.431,z,1.158,1.29,.024,0x253732,63,angle,word);
      }
    }
    for(let t of signs){
      b(u-s*.385,2.07,t*side*.692,3.836,1.263,.251,0xc5aa7e,61,angle);
      b(u-s*.439,4.603,t*side*.764,.721,1.354,.663,dark,44,angle);
      b(u-s*.277,14.93,t*10.536,20.87,.861,.813,0xd4d3c5,44,angle);
      for(let j=0;j<13;j++)b(u-s*.696,15.196,t*(.81+j*1.61),.102,.106,.076,dark,44,angle);
    }
 }
 for(const s of signs){
   bindGroup(support(s));
   const z=s*side;
   function trim(u,y0,offset,w,h,d,c,k=41){b(u,y0,z+s*offset,w,h,d,c,k);}
   for(let i=0;i<banks.length;i++){
     const u=banks[i];
     if(entrance(i,s)){
        for(let t of signs)trim(u+3.011*t,.042,0,2.869,3.779,.278,wood,61);
        trim(u,2.725,0,3.277,1.098,.284,wood,61);
        trim(u,2.908,-.155,.692,.239,.051,green,47);
        if(near){
          trim(u,3.02,-.193,.284,.041,.019,cream,47);
          for(const t of signs)trim(u+t*1.57,.059,-.188,.112,2.704,.133,dark,44);
        }
     }else{
        trim(u,.028,0,8.906,3.797,.282,wood,61);
        trim(u,.057,-.448,8.394,2.264,.618,red,45);
        if(mid){
          for(let l=0;l<7;l++){
            trim(u,.139+l*.296,-.762,8.331,.039,.04,0x5a2125,42);
            trim(u,.174+l*.296,-.783,.791,.264,.044,dark,44);
          }
          for(let k=0;k<11;k++)trim(u+(k-5)*.749,.092,-.768,.021,2.146,.031,0x6f2423,44);
        }
     }
   }
   trim(0,0,13.558,72.31,18.7,.369,wood,61);
   if(mid){
     for(let k=-6;k<=6;k++){
       const x=k*5.19;
       trim(x,11.089,13.332,2.723,4.864,.142,0xb2ccc4,62);
       trim(x,11.021,13.208,2.87,.107,.327,cream,43);
       trim(x,11.102,13.209,.071,4.791,.076,dark,44);
       trim(x,14.428,13.228,2.77,.073,.069,dark,44);
       trim(x,17.51,13.136,2.04,.776,.183,0x94b2bd,57);
     }
     trim(0,16.361,13.017,72.21,.908,1.04,0xb6b6af,44);
     for(let i=0;i<53;i++)trim(-35.126+i*1.334,16.686,12.463,.119,.144,.076,0x4c5554,44);
   }
   for(let row=0;row<13;row++){
     const h=3.778+.418*row,v=.571+row*1.014;
     trim(0,h-.228,v,72.269,.239,1.023,0xa69e91,41);
     trim(0,h+.008,v+.48,72.239,.443,.092,0xb6b1a5,41);
     for(const centre of banks){
       const tone=row>=7?red:row<3&&Math.abs(centre)<10?lemon:blue;
       if(!near)trim(centre,h+.118,v,7.628,.536,.793,tone,45);
       else for(let i=0;i<12;i++){
         const u=centre+(i-5.5)*.63;
         trim(u,h+.203,v,.581,.154,.581,tone,45);
         trim(u,h+.288,v+.239,.579,.434,.115,tone,45);
         trim(u,h-.005,v+.018,.169,.231,.254,dark,44);
       }
       if(mid){
         trim(centre-4.42,h-.034,v,1.061,.215,.521,0xc6c1ad,41);
         trim(centre-4.42,h+.175,v,1.072,.019,.112,0xd9b55c,44);
       }
     }
   }
   if(mid){
     for(let k=0;k<=34;k++)trim(k*2.074-35.29,3.715,.012,.045,1.129,.055,rail,44);
     for(let k=0;k<4;k++)trim(0,3.997+k*.27,.012,71.027,.043,.047,rail,44);
     for(let k=-4;k<=4;k++)trim(k*8.02,.02,7.148,.392,6.349,.386,0xb6a48d,41);
   }
 }
 // Suspended triangular roof girders. The entire assembly is clipped
 // and carried by the concrete ceiling. Leave the court free of piers.
 bind(f.slot+f.levels-1,16);
 for(let i=-6;i<=6;i++){
    const x=i*5.991;
    b(x,H-1.51,0,.211,1.54,73.52,0x626761,44);
    b(x,H-1.589,0,.563,.148,73.57,0x384745,44);
    if(!mid)continue;
    for(let k=-6;k<=6;k++){
      const v=k*5.41;
      b(x,H-1.751,v,1.73,.193,.486,rail,44);
      b(x,H-1.796,v,1.625,.061,.428,0xfff2d2,47);
      if(!near)continue;
      b(x,H-.674,v,5.966,.109,.111,rail,44);
      if(i<6)for(let t of signs)b(x+2.994+t*1.497,H-1.043,v,3.107,.109,.106,0x424c48,44,0,0,t*.258);
    }
 }
}
