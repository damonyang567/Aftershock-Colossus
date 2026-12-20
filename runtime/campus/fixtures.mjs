// Street, waterfront and sports equipment. The seed and ordering are shared
// by the render thread and the damage solver. Metres throughout.
import {features,paths,courtsAndWater,inBlock,pointIn,SLOTS,byKey} from './records.mjs';
import {axes,random} from './mesh.mjs';
import {level} from './elevation.mjs';
import {matches,courtFrame} from './paving.mjs';
import {walks} from './approaches.mjs';
import {STREET_START,trees} from './groves.mjs';

function furniture(){
 const items=[],rng=random(20231208),index=new Map(),bucket=(x,z)=>Math.floor(x/10)+Math.floor(z/10)*1024;
 const keep=(x,z,r)=>{
   const k=bucket(x,z);if(!index.has(k))index.set(k,[]);
   index.get(k).push({x,z,r});
 };
 for(const t of trees)keep(t.x,t.z,t.thick+.32);
 const near=(x,z,r)=>{
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const list=index.get(bucket(x+10*i,z+10*j));
     if(list&&list.some(t=>(x-t.x)**2+(z-t.z)**2<(r+t.r)**2))return true;
   }
   return false;
 };
 const envelopes=features.map(f=>{
   const a=f.rings[0],X=a.filter((_,i)=>i%2===0),Z=a.filter((_,i)=>i%2);
   return {f,x:Math.min(...X),z:Math.min(...Z),X:Math.max(...X),Z:Math.max(...Z)};
 });
 function inside(x,z,r){
   for(const box of envelopes){
     if(x+r<box.x||z+r<box.z||x-r>box.X||z-r>box.Z)continue;
     const f=box.f;
     if(inBlock(f,x,z)||inBlock(f,x+r,z)||inBlock(f,x-r,z)||inBlock(f,x,z-r)||inBlock(f,x,z+r))return true;
   }
   return false;
 }
 const place=(type,x,z,a,span=1,r=1,data=null,preselected=false)=>{
   if(Math.abs(x)>446.5||Math.abs(z)>718.5)return;
   if(!preselected&&(near(x,z,r)||inside(x,z,r)))return;
   items.push({type,slot:STREET_START+items.length,x,y:level(x,z),z,a,span,data,seed:rng()});
   keep(x,z,r);return true;
 };
 // The cardinal directions of a pitch come from its traced longest edge.
 for(const [type,p] of courtsAndWater){
   if(type.startsWith('lake'))continue;
   const [x,z,a,w]=courtFrame(p),at=axes(x,z,a);
   const add=(type,u,v,angle,span=1,r=.2,extra=null)=>{
     const [X,_,Z]=at(u,0,v);place(type,X,Z,angle+a,span,r,extra,true);
   };
   if(type==='track'){
     for(const s of [-1,1]){
       add('goal',52.5*s,0,s>0?0:Math.PI,7.32,1.5);
       for(const t of [-1,1]){
         add('pennant',52.5*s,t*33.4,0);
         add('flood',68*s,44*t,Math.atan2(t*44,s*68),1,1.4);
       }
       for(let i=-1;i<=1;i++)add('bench',s*76,5*i,Math.PI*.5*s,3.58);
     }
   }
   if(type==='yard')for(const s of [-1,1])add('goal',22+18*s,0,s>0?0:Math.PI,4.88);
   if(type==='pool'){
     const b=w<36?18.5:25;
     for(const t of [-1,1]){
       for(let j=0;j<10;j++)add('block',t*(w*.5+.69),(j-4.5)*b*.1,t>0?0:Math.PI,.77,.33,j+1);
       for(const s of [-1,1])add('ladder',s*(w*.5-3.17),(b*.5+.19)*t,t>0?0:Math.PI);
       for(let j=0;j<Math.floor(w/6);j++)add('rail',-w*.5+j*6+3,(b*.5+2.66)*t,0,5.98);
     }
   }
   matches(type,(sport,u,v,t,scale)=>{
     if(sport==='tennis')add('net',u,v,t,12.7*scale,.4);
     else for(const s of [-1,1]){
       const d=14.82*s*scale;
       add('goalpost',u+Math.cos(t)*d,v+Math.sin(t)*d,t+(s<0?Math.PI:0),scale);
     }
   });
 }
 // Individual retaining walls rather than one unbreakable water mesh.
 for(const [type,p] of courtsAndWater){
   if(!['lakeE','lakeN','lakeS','lakeW'].includes(type))continue;
   for(let i=0;i<p.length;i+=2){
     const j=(i+2)%p.length,x=p[i],z=p[i+1],dx=p[j]-x,dz=p[j+1]-z;
     const len=Math.hypot(dx,dz),n=Math.max(1,Math.round(len/6.75)),a=Math.atan2(dz,dx);
     for(let b=0;b<n;b++){
       const u=x+dx*(b+.5)/n,v=z+dz*(b+.5)/n;
       if(inside(u,v,.36))continue;
       if(type==='lakeW'&&courtsAndWater.some(([k,q])=>q!==p&&k===type&&pointIn(q,u,v)))continue;
       const onWater=pointIn(p,u-Math.sin(a)*.45,v+Math.cos(a)*.45);
       place('shore',u,v,a+(onWater?0:Math.PI),len/n+.034,.27,b%3,true);
       if((i/2+b)%3===1){
         const s=onWater?-1:1;
         const X=u+Math.sin(a)*1.21*s,Z=v-Math.cos(a)*1.21*s;
         if(pointIn(p,X,Z))place('reeds',X,Z,a,len/n*.75,.36,null,true);
       }
     }
   }
 }
 // Stand on the lawn facing the south apse, with a clear gap to the two roads.
 const chapel=byKey.get('492'),at=axes(chapel.x,chapel.z,.198);
 const [cx,_,cz]=at(0,0,30.12);
 place('motto',cx,cz,.198,18.27,6.4,null,true);
 for(const [name,x,z,a,w] of [
   ['notice',-281.4,161.5,.199,2.04],['notice',-246.6,-12,.197,2.04],
   ['notice',-118.6,-649,.187,2.04],['notice',-388.1,657,.201,2.04],
   ['notice',-181.5,-48.3,1.766,2.04],['notice',-190,1.3,.193,2.04],
   ['notice',103,193,.095,2.04],['notice',284,278,-.49,2.04],
   ['notice',332.2,87,-1.62,2.04],['notice',-38,-249.4,.196,2.04],
   ['bike',-174,-22.6,1.762,5],['bike',-265,175,.204,5],['bike',-321,150.5,1.766,5],
   ['bike',314,-228,-.099,5],['bike',326,90.5,1.57,5],['bike',326,64.5,1.57,5],
   ['bike',37.3,-223.4,.078,5],['bike',-245.4,340.7,.199,5],['bike',115.6,215.9,1.66,5],
   ['bike',29.5,104.7,1.56,5],['bike',-199,502,.04,5],['bike',-400,638.2,1.772,5]]){
   if(!inside(x,z,.8))place(name,x,z,a,w,1.4,null,true);
 }
 // Walkways remain free through the middle. Reject intersections, buildings,
 // entrances, lanes and the playing surfaces instead of covering them.
 const segments=[];
 for(const [type,width,p] of paths)for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],u=p[i]-x,v=p[i+1]-z,d=Math.hypot(u,v);
   if(d>.1)segments.push({x,z,u:u/d,v:v/d,d,w:width*.5,type,a:Math.atan2(v,u)});
 }
 const steps=walks(features);
 const outer=(x,z)=>{
   if(steps.some(([X,Z,u,v,r,w])=>{
     const d=(x-X)*u+(z-Z)*v;
     return d>-.3&&d<r+2.56&&Math.abs((x-X)*v-(z-Z)*u)<w+1.32;
   }))return false;
   if(courtsAndWater.some(([,p])=>pointIn(p,x,z)))return false;
   for(const l of segments){
     const dx=x-l.x,dz=z-l.z,t=dx*l.u+dz*l.v;
     if(t< -1||t>l.d+1)continue;
     if(Math.abs(dx*l.v-dz*l.u)<l.w+.226)return false;
   }
   if(Math.hypot(x+255.8,z+30.48)<17||Math.hypot(x+204,z+281.61)<22)return false;
   if(x> -194&&x< -137&&Math.abs(z+37-.201*(x+193))<12)return false;
   if(x>46&&x<170&&Math.abs(z+390)<66&&
     (Math.abs(z+389-.096*(x-106))<10||Math.abs(x-106+.096*(z+389))<10))return false;
   if(x> -337&&x< -267&&z>161&&z<234&&Math.abs(x+301.94+.201*(z-195))<12)return false;
   if(Math.abs(z+660)<18&&Math.abs(x+126)<21)return false;
   return true;
 };
 for(const l of segments){
   const foot=l.type==='path',axis=l.type==='axis',big=l.type==='boulevard';
   if(l.d<8||foot&&rng()<.47)continue;
   for(const t of [-1,1]){
     if(t>0&&!axis&&!big&&rng()<.76)continue;
     const d=foot?38:big?28:axis?24:32;
     for(let i=6+rng()*7;i<l.d-3;i+=d+.96*rng()){
       const dist=t*(l.w+(axis?1.03:foot?.78:1.25)),a=l.a+(t>0?Math.PI:0);
       const add=(name,w,r,k=0)=>{
         const x=l.x+l.u*(i+k)-dist*l.v,z=l.z+l.v*(i+k)+dist*l.u;
         if(outer(x,z))place(name,x,z,a,w,r);
       };
       if(!foot||rng()<.41)add('lamp',big?8.4:axis?4.31:3.92,1.42);
       if(!big&&(axis||foot||rng()<.37)){
         if(rng()<.66)add('bench',2.12,1.24,6.51);
         if(rng()<.52)add('bin',.95,.86,9.75);
       }
     }
   }
 }
 if(items.length+STREET_START>SLOTS)throw Error('Campus object table overflow');
 return items;
}
export const fixtures=furniture();
