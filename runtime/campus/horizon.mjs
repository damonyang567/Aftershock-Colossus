import {setScenicOcclusion} from '../colossus/occlusion.mjs';
import {P,random,axes} from './mesh.mjs';
// Atmospheric, non-colliding context beyond the red frame only. Pearl River
// to the north. No playable campus streets are generated outside the crop.
export function skyline(m){
 const rnd=random(932410);
 // The chase boom can swing past the edge when the player is still inside.
 // Rasterise only the scenery that it might hit. No such object is ever
 // passed to the character controller as a solid or as a launch surface.
 const dim=512,step=5,zero=dim>>1;
 const roof=new Uint8Array(dim*dim);
 const index=x=>Math.floor(x/step)+zero;
 const guard=(x,z,w,d,a,h)=>{
    const c=Math.cos(a),s=Math.sin(a),r=Math.hypot(w,d)+3.8;
    for(let j=Math.max(0,index(z-r));j<=Math.min(dim-1,index(z+r));j++)
      for(let i=Math.max(0,index(x-r));i<=Math.min(dim-1,index(x+r));i++){
        const u=(i-zero+.5)*step-x,v=(j-zero+.5)*step-z;
        if(Math.abs(u*c+v*s)>w+3.6||Math.abs(v*c-u*s)>d+3.6)continue;
        const k=i+j*dim;roof[k]=Math.max(roof[k],Math.min(254,Math.ceil(h+2)));
      }
 };
 setScenicOcclusion(103,(p,ray,dist)=>{
    // The rectangle is convex. A sight line wholly inside it cannot
    // intersect the backdrop, which makes ordinary walking a fast path.
    if(Math.abs(p[0])<=448&&Math.abs(p[2])<=720&&
       Math.abs(p[0]+dist*ray[0])<=448&&Math.abs(p[2]+dist*ray[2])<=720)return false;
    for(let k=0;k<dist;k+=1.98){
      const x=p[0]+k*ray[0],z=p[2]+k*ray[2];
      if(Math.abs(x)<=448&&Math.abs(z)<=720)continue;
      const i=index(x),j=index(z);if(i<0||i>=dim||j<0||j>=dim)continue;
      const top=roof[i+j*dim];
      // A blast at an entrance can put the player's feet well below the
      // untouched ground outside the map. Include the lip in camera tests.
      if(p[1]+k*ray[1]<=Math.max(0,top))return true;
    }
    return false;
 });
 m.link(0);
 function plane(x,z,X,Z,h,c,k=0){
   for(let a=x;a<X;a+=350)for(let b=z;b<Z;b+=350){
     const r=Math.min(X,a+350),t=Math.min(Z,b+350);
     m.cell((a+r)/2,(b+t)/2,3,370);
     m.quad([a,h,b],[r,h,b],[r,h,t],[a,h,t],c,k,r-a,t-b);
   }
 }
 plane(-2570,-730,-448,2520,-3.73,0x718062,P.cloud);
 plane(448,-730,2570,2520,-3.73,0x718062,P.cloud);
 plane(-448,720,448,2520,-2.86,0x788567,P.cloud);
 plane(-2570,-742,2570,-720,-2.91,0xacad9e);
 plane(-2570,-1134,2570,-742,-4.18,0x315664,P.river);
 plane(-2570,-2490,2570,-1134,-3.21,0x758266,P.cloud);
 // The fixed outside ground used to be a surface without any side faces.
 // A corner blast exposed blue sky below that surface. Close the exposed
 // cut only on the exterior, never covering a surviving patch or a crater.
 function bank(x,z,X,Z,top){
   const count=Math.ceil(Math.hypot(X-x,Z-z)/31.7);
   const at=(i,y)=>[x+(X-x)*i/count,y,z+(Z-z)*i/count];
   for(let i=0;i<count;i++){
     const middle=at(i+.5,top);
     m.cell(middle[0],middle[2],3,39);
     let y=top;
     for(const [v,tint] of [[top-.58,0x514035],[top-3.16,0x8a6247],[top-7,0x70513f],[-46,0x53453d]]){
       m.quad(at(i,y),at(i+1,y),at(i+1,v),at(i,v),tint,P.stone,32,y-v);
       y=v;
     }
   }
 }
 for(const side of [-448.01,448.01])bank(side,-720.02,side,720.02,-3.73);
 bank(-448.02,-720.01,448.02,-720.01,-2.91);
 bank(-448.02,720.01,448.02,720.01,-2.86);
 function town(x,z,w,d,h,angle){
    m.cell(x,z,3,Math.max(40,h));
    const tint=[0x959892,0x7b8883,0x949a9b,0x928884,0xb6ac99,0x899395][Math.floor(rnd()*6)];
    const point=(a,b,c)=>[x+Math.cos(angle)*a-Math.sin(angle)*c,b,z+Math.sin(angle)*a+Math.cos(angle)*c];
    const corners=[[-w,-d],[w,-d],[w,d],[-w,d]];
    const style=h>65?7:6;
    const high=h>51;
    guard(x,z,w,d,angle,h+(high?5:2.8));
    for(let i=0;i<4;i++){
      const [a,b]=corners[i],[c,k]=corners[(i+1)%4];
      m.quad(point(a,-4,b),point(c,-4,k),point(c,h,k),point(a,h,b),tint,style,
       Math.max(3,Math.round((i%2?d:w)/1.84)),Math.max(2,Math.round(h/3.6)),x*.063+z);
    }
    const roof=rnd()<.29?0x596a60:rnd()<.47?0x93938c:0xab9f8e;
    m.quad(point(-w,h,-d),point(w,h,-d),point(w,h,d),point(-w,h,d),roof);
    if(high||rnd()<.37){
      const u=point((rnd()-.5)*w,h,(rnd()-.5)*d);
      m.box(...u,w*(high?1.11:.52),high?4.82:2.76,d*.91,0x858481,0,angle);
      if(high&&rnd()<.22)m.box(...u,w*.09,14,d*.09,0x737776);
    }
 }
 function street(x,z,X,Z,width=16,y=-2.59){
   const a=Math.atan2(Z-z,X-x),length=Math.hypot(X-x,Z-z);
   const p=axes(x,z,a);
   for(let lo=0;lo<length;lo+=270){
     const hi=Math.min(lo+270,length);
     const c=p((lo+hi)*.5,y,0);m.cell(c[0],c[2],3,158);
     for(const [w,dy,col] of [[width+4,0,0xbcb0a1],[width,.039,0x70747a],[.684,.088,0xcab679]]){
       m.quad(p(lo,y+dy,-w/2),p(hi,y+dy,-w/2),p(hi,y+dy,w/2),p(lo,y+dy,w/2),col);
     }
   }
 }
 // Several oblique, discontinuous blocks around the west campus and
 // opposite bank. Park edges keep the focus on the mapped area.
 const taken=new Map();
 function parcel(x,z,r){
   const k=Math.floor(x/72)+Math.floor(z/72)*256;
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     const q=taken.get(k+u+256*v);
     if(q?.some(b=>(b.x-x)**2+(b.z-z)**2<(b.r+r)**2))return false;
   }
   if(!taken.has(k))taken.set(k,[]);
   taken.get(k).push({x,z,r});return true;
 }
 for(const side of [-1,1]){
   for(let j=0;j<6;j++){
     const x=side*(559+j*168);
     street(x-29,-723,x+102,910,12+rnd()*15,-2.94);
   }
   for(let k=0;k<9;k++){
     const z=-620+167*k;
     street(448*side,z,side*1580,z+side*(k<4?-146:176),12+rnd()*11,-2.8);
   }
 }
 for(const z of [-1151,-1364,-1540])street(-1883,z,1890,z-5,21,-2.7);
 for(const z of [759,932,1141,1255])street(-1431,z+112,1313,z-40,21,-2.15);
 street(-2562,-726,2562,-726,9,-2.62);
 for(let i=0;i<4380;i++){
   const side=rnd()>.5?1:-1,mode=i%4;
   let x,z,h;
   if(mode<2){
     x=side*(484+815*rnd());z=-664+1458*rnd();
     const west=x> -763&&x<0&&z<437;
     if(west&&(rnd()<.59||x> -540||z<351&&z>61&&x> -679))continue;
     h=west?7+rnd()*20:15+(x<542&&x>0?48:169)*rnd()**2.43;
     if(Math.abs(((Math.abs(x)-559-side*(z*.08+29)+840)%168)-84)>69)continue;
   }else if(mode===2){
     x=(rnd()-.5)*2440;z=815+rnd()*625-x*.05;
     if(z<779)continue;
     h=13+143*rnd()**2.78;
   }else{
     x=(rnd()-.5)*3270;z=-1177-rnd()*526;
     h=36+Math.pow(rnd(),2.1)*208;
   }
   const w=9+rnd()*(h>80?11:16),d=7+rnd()*(h>80?10:6),a=mode===3?-.036+.24*rnd():x>0?-.176+.13*rnd():.088+.168*rnd();
   const r=Math.hypot(w,d);
   if(!parcel(x,z,r))continue;
   town(x,z,w,d,h,a);
   if(h<46&&rnd()>.35){
     const X=x-Math.sin(a)*(2*d+6),Z=z+Math.cos(a)*(2*d+6);
     if(parcel(X,Z,r*.83))town(X,Z,w*.84,d*.913,h*(.84+.41*rnd()),a);
   }
 }
 // Layered crowns form the green transition beyond the west edge.
 for(let i=0;i<2258;i++){
   const sign=i%2?-1:1;
   const x=i<1660?sign*(461+Math.pow(rnd(),2)*(sign<0?406:196)):(rnd()-.5)*2420;
   const z=i<1660?-687+1426*rnd():i<1990? -1169-39*rnd():731+35*rnd();
   const h=5+rnd()*10,w=3.1+rnd()*6.31;
   if(!parcel(x,z,w*.66))continue;
   m.cell(x,z,3,18);
   guard(x,z,w*.68,w*.68,0,h);
   const c=rnd()<.34?0x526d40:rnd()>.46?0x376348:0x68824b;
   m.box(x,-3.95,z,.426,h*.68+3,.426,0x594838,0,0,false);
   m.frustum(x,h*.187,z,.7,w,h*.38,c,P.hedge,5,0);
   m.frustum(x,h*.563,z,w,.251,h*.463,c,P.hedge,5,0);
 }
  // A pair of slender river crossings dissolves into the distant haze.
 for(const x of [-1105,1355]){
   m.cell(x,-909,3,440);
   guard(x,-911,13.5,345.5,0,19.7);
   m.box(x,16,-911,27,3.65,691,0x9c9a92);
   for(let j=-1097;j< -741;j+=64)m.box(x,-6,j,14,22,6,0x888682);
 }
}
