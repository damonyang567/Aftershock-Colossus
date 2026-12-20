// Carved podium on the central lawn. The flights run to the sides,
// while the north side has a continuous stone rail across the terrace.
import {P,TAU} from './mesh.mjs';
import {bronze,STONE_TOP} from './bronze.mjs';
const limestone=0xbeb5a5,lid=0xd5d0c4,low=0x999387,relief=0xc6c0b4;
export function monument(q){
 const {m,box,post,cap,tag,f,pos}=q;
 const k=P.granite;
 const ash=(x,y,z,w,h,d,c=limestone,a=0)=>box(x,y,z,w,h,d,c,k,a);
 const beam=(a,b,r,c=limestone)=>m.beam(pos(...a),pos(...b),r,c,k);
 const stone=(x,y,z,h)=>{
   ash(x,y,z,.31,.124,.31,low);
   ash(x,y+.109,z,.257,h-.216,.257);
   for(const dz of [-.134,.134]){
     ash(x,y+.248,z+dz,.14,h-.495,.017,relief);
     ash(x,y+.29,z+dz*1.06,.096,h-.562,.019,limestone);
   }
   ash(x,y+h-.164,z,.296,.077,.296,relief);
   ash(x,y+h-.08,z,.327,.08,.327,lid);
   post(x,y+h,z,.162,.117,relief,k,12,.163);
   post(x,y+h+.117,z,.163,.099,lid,k,12,.096);
   post(x,y+h+.216,z,.095,.026,relief,k,12,.014);
   for(let i=0;i<8;i++){
     const a=i*TAU/8,c=Math.cos(a),s=Math.sin(a);
     beam([x+.154*c,y+h+.026,z+.154*s],[x+.079*c,y+h+.189,z+.079*s],.027,lid);
   }
 };
 m.link(f.slot,64);
 ash(0,-.085,0,6.64,.297,5.72,low);
 ash(0,.2,0,6.48,.192,5.62,relief);
 ash(0,.39,0,6.055,.885,5.22);
 ash(0,1.26,0,6.22,.133,5.42,low);
 ash(0,1.39,0,6.44,.23,5.59,lid);
 for(const d of [-1,1]){
   const z=d*2.627;
   for(let i=-9;i<=9;i++){
     const x=i*.301;
     for(const a of [-1,1]){
       beam([x-.146,.822,z],[x,.822+.298*a,z],.025,relief);
       beam([x,.822+.298*a,z],[x+.146,.822,z],.025,relief);
     }
   }
   for(const x of [-2.756,-1.376,1.376,2.756])stone(x,1.62,z,1.228);
   for(const [x,w] of [[0,2.6],[-2.07,1.27],[2.07,1.27]]){
     ash(x,1.62,z,w,.163,.211,low);ash(x,1.783,z,w,.494,.185);
     ash(x,2.255,z,w,.079,.228,lid);ash(x,2.473,z,w,.128,.201,lid);
     ash(x,1.851,z,w-.387,.343,.203,relief);
     const n=x===0?3:2;
     for(let j=0;j<n;j++)ash(x+(j-(n-1)*.5)*w/n,2.326,z,.178,.15,.188);
   }
   m.link(f.collar+(d>0?5:6),2);
   for(let j=0;j<10;j++){
     const x=d*(5.928-j*.317),y=(j+1)*.162;
     ash(x,-.024,0,.318,y+.024,4.941);
     ash(x,y-.056,0,.34,.056,4.965,lid);
   }
   for(const a of [-1,1]){
     const z=2.465*a;
     for(let j=0;j<10;j++){
       const x=d*(5.928-j*.317),h=.18+.163*j;
       ash(x,-.024,z,.32,h,.301);
       ash(x,h,z,.308,.699,.183,limestone);
     }
     for(const [y,w,col] of [[.24,.128,low],[.374,.083,lid],[.782,.08,relief],[1.03,.137,lid]])
       beam([d*5.954,y,z],[d*2.85,y+1.581,z],w,col);
     for(const j of [0,4])stone(d*(5.61-j*.322),.266+.163*j,z,1.04);
   }
   m.link(f.slot,64);
 }
 // An octagonal lotus frieze sits below the upper square coping.
 for(const [y,w,h,c] of [[1.62,1.972,.144,lid],[1.76,1.831,.158,low],[1.916,1.739,.158,relief],
   [2.068,1.416,1.378,limestone],[3.437,1.519,.122,low],[3.546,1.668,.178,relief],
   [3.72,1.854,.221,lid],[3.941,1.522,.14,limestone],[4.079,1.36,.103,low]]){
   ash(0,y,0,w,h,w,c);
 }
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
   const side=(x,y,z,w,h,d,col)=>ash(x*c-z*s,y,x*s+z*c,w,h,d,col,a);
   for(const x of [-.568,.568])side(x,2.186,-.719,.032,1.126,.036,relief);
   for(const y of [2.186,3.304])side(0,y,-.719,1.172,.028,.036,relief);
   for(let j=-5;j<=5;j++){
     const x=.142*j;
     const at=(u,y,r)=>[u*c+r*s,y,u*s-r*c];
     beam(at(x,3.543,.808),at(x-.058,3.697,.866),.033,lid);
     beam(at(x,3.543,.808),at(x+.058,3.697,.866),.033,lid);
   }
 }
 cap();ash(0,STONE_TOP,0,.867,.095,.803,0x484c45);
 bronze(q);
 // Pair of poles behind the terrace. Bent static cloth is original geometry.
 for(const d of [-1,1]){
    for(const side of [-1,1]){
      const x=7.96*d,z=3.319*side;
      m.link(f.collar+(d>0?10:12)+(side>0?1:0),1);
      post(x,0,z,.096,.564,0x615137,P.wood,8,.069);
      for(let j=-4;j<5;j++){
        const radius=i=>1.156*Math.sqrt(Math.max(.003,1-(i/5)**2));
        post(x,1.087+j*.177,z,radius(j),.1775,j<0?0x546b2d:0x70893a,P.hedge,21,radius(j+1));
      }
    }
    m.link(f.collar+(d>0?7:8),1);
    const x=d*1.782,z=5.486,y=d>0?12.258:13.52;
    ash(x,-.04,z,.442,.225,.432,lid);
    post(x,.171,z,.054,y-.171,0x9d9f97,0,10,.034);
    post(x,y,z,.075,.122,0xc6a569,0,9,.03);
    const flag=(u,v,dz=0)=>pos(x-.046-u*1.76,y-.074-1.168*v-.182*u+.066*Math.sin(5*u+v*.34),z+.216*Math.sin(u*8+v*.565)*u+dz);
    for(let j=0;j<20;j++){
      const a=j/20,b=(j+1)/20;
      m.quad(flag(a,0),flag(b,0),flag(b,1),flag(a,1),d>0?0xe7eae2:0xd92721,0);
    }
    if(d>0){
      for(const a of [-.021,.021])tag(x-.89,y-.969,z-.088+a,.53,.53,'中山大学',7,a<0?Math.PI:0);
    }else{
      for(const [u,v,r] of [[.171,.235,.118],[.332,.078,.042],[.393,.181,.042],[.397,.315,.042],[.333,.421,.042]]){
        for(let i=0;i<10;i++){
         const pr=j=>{const t=j*TAU/10,R=j%2?r*.43:r;return flag(u+.659*Math.sin(t)*R,v-Math.cos(t)*R,-.012);};
         m.tri(flag(u,v,-.012),pr(i),pr(i+1),0xffd744);
        }
      }
    }
 }
}
