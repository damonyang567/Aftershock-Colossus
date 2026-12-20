import {paths,features,courtsAndWater,pointIn,PLANT_START} from './records.mjs';
import {random} from './mesh.mjs';
import {walks} from './approaches.mjs';
import {level} from './elevation.mjs';
const W=896,D=1440;
export const parkPosition=(x,z)=>[x*.94190159-509.17566853,z*.94055979-750.95035208];
export const centralX=z=>-261.88-.204*z;
function grow(){
 const rnd=random(23299156);
 const trees=[],use=new Uint8Array(W*D);
 const address=(x,z)=>Math.floor(x+W/2)+Math.floor(z+D/2)*W;
 const loop=(l,t,r,b,fn)=>{
   for(let z=Math.max(-720,Math.floor(t));z<=Math.min(719,Math.ceil(b));z++)
    for(let x=Math.max(-448,Math.floor(l));x<=Math.min(447,Math.ceil(r));x++)fn(x+.5,z+.5,address(x,z));
 };
 function disk(x,z,r,flags){
   loop(x-r,z-r,x+r,z+r,(u,v,i)=>{if((u-x)**2+(v-z)**2<r*r)use[i]|=flags;});
 }
 function segment(x,z,X,Z,r,mask){
   const a=X-x,b=Z-z,L=a*a+b*b||.01;
   loop(Math.min(x,X)-r,Math.min(z,Z)-r,Math.max(x,X)+r,Math.max(z,Z)+r,(u,v,i)=>{
     const t=Math.max(0,Math.min(1,((u-x)*a+(v-z)*b)/L));
     if((u-x-t*a)**2+(v-z-t*b)**2<=r*r)use[i]|=mask;
   });
 }
 function area(p,r){
   const xx=[],zz=[];
   for(let i=0;i<p.length;i+=2){
     const j=(i+2)%p.length;
     xx.push(p[i]);zz.push(p[i+1]);
     segment(p[i],p[i+1],p[j],p[j+1],r,1);
   }
   loop(Math.min(...xx),Math.min(...zz),Math.max(...xx),Math.max(...zz),(x,z,i)=>{
     if(pointIn(p,x,z))use[i]|=1;
   });
 }
 for(const f of features)area(f.rings[0],f.style==='chapel'?3:1.31);
 for(const [name,p] of courtsAndWater)area(p,name.startsWith('lake')?1.82:1.6);
 for(const [k,w,p] of paths)for(let i=2;i<p.length;i+=2)segment(p[i-2],p[i-1],p[i],p[i+1],w*.5+.5,2);
 const avoid=[[-293,152],[-291,143],[-249,-74],[-292,-39],[-202,-14],[-193,-37],[-37,-268],[81,-215],
  [130,-306],[360,-228],[322,95],[153,155],[47,152],[-47,218],[-255,359],[281,276],[-318,274]];
 for(const [x,z] of avoid)disk(x,z,4.4,1);
 const add=(x,z,h,r,k=0,force=false)=>{
   // Six clear alleys at the north plaza. Leave room at the foot of the
   // library staircase and in front of the refectory's curved glass porch.
   if(z< -629&&Math.abs(x+127+.19*(z+660))<27.8)return;
   if(!force&&x> -203&&x< -135&&Math.abs(z+37-.201*(x+193))<12.12)return;
   if(x>57&&x<118&&z< -205&&z> -247)return;
   if(x>56&&x<173&&z< -304&&z> -344)return;
   if(x> -301&&x< -212&&z>308&&z<363&&Math.abs(x+255)<21)return;
   if(x>319&&x<367&&z< -234&&z> -278)return;
   if(x> -338&&x< -274&&z>207&&z<243&&Math.abs(x+302+.201*(z-195))<11)return;
   if(x< -446||x>446||z< -718||z>718||trees.length>=4600)return;
   const mask=use[address(x,z)];if(mask&(force?5:7))return;
   const u=+x.toFixed(2),v=+z.toFixed(2),scale=k===2?.022:k===3?.014:.021;
   trees.push({x:u,z:v,y:level(u,v),h,r,k,thick:Math.max(.152,h*scale),slot:PLANT_START+trees.length,
     variant:Math.floor(rnd()*3),angle:rnd()*Math.PI*2,seed:rnd()});
   disk(x,z,Math.max(2.9,r*.99),4);
 };
 // Tall paired rows bordering the double avenue. Preserve the uninterrupted
 // view between Xing Pavilion, the monument lawn and the twin gables.
 for(const side of [-1,1]){
   for(const range of [19.92,32.34]){
     for(let z=-573;z<188;z+=7.7+rnd()*3.15){
       if(Math.abs(z+30)<27||Math.abs(z+281)<17)continue;
       const x=centralX(z)+side*(range+rnd()*1.54);
       add(x,z,14.55+rnd()*8.14,6.83+rnd()*3.85,rnd()<.19?1:0);
     }
   }
   for(let z=202;z<682;z+=7.92+rnd()*1.03){
     const x=centralX(z)+side*(z<232?25.5:7.4);
     add(x,z,16.31+rnd()*5.83,6.67+rnd()*3.19,rnd()<.22?1:0);
   }
   for(let x=-440;x< -151;x+=10.02){
     if(Math.abs(x+256)<21)continue;
     add(x,-30.7+.204*(x+256)+side*23,13+rnd()*5.7,6+rnd()*2.15);
   }
   for(let v=0;v<7;v++)add(-144-v*1.657+side*13,-648+8.2*v,10+rnd()*4,3.9,2);
   for(let j=0;j<5;j++)add(-158-j*4.5,-30-j*.88+side*12,15.8+rnd()*2.84,4.7,2,true);
   for(let j=0;j<4;j++)add(-314.2-.204*j*7+side*13,218+j*7,14+rnd()*3,3.8,2,true);
 }
 // Banyans at the grassy edges beside the hall.
 for(const [x,z,h,r] of [[-326,161,23,13],[-277.1,173.5,22,11],[-275,154,18,9],
   [-321,173,21,11],[-332.4,179,20.8,10.65],[-278,196,17,9]]){
   add(x,z,h,r,0,true);
 }
 const priority=trees.length;
 for(const [type,w,p] of paths){
   const thin=type==='path';
   for(let j=2;j<p.length;j+=2){
     const x=p[j-2],z=p[j-1],u=p[j]-x,v=p[j+1]-z,d=Math.hypot(u,v);
     for(const side of [-1,1])for(let s=3+rnd()*4;s<d;s+=(thin?15:9.2)+rnd()*5){
       if((thin&&rnd()>.39)||rnd()<.09)continue;
       const r=side*(w*.5+1.97+rnd()*.86);
       const a=x+s*u/d-r*v/d,b=z+s*v/d+r*u/d;
       if(b<202&&b> -564&&Math.abs(a-centralX(b))<30||b>234&&Math.abs(a-centralX(b))<10)continue;
       if(Math.abs(b+30.5-.204*(a+256))<21&&a< -154)continue;
       const palm=type==='boulevard'&&rnd()<.35;
       add(a,b,thin?7.35+rnd()*5.36:9.48+rnd()*6.29,thin?3.12+rnd()*1.19:4.12+rnd()*1.67,
         palm?2:rnd()<.098?1:0);
     }
   }
 }
 for(let i=0;i<4900&&trees.length<3550;i++){
   const x=(rnd()-.5)*889,z=(rnd()-.5)*1436;
   if(z<212&&z> -577&&Math.abs(x-centralX(z))<33||z>212&&Math.abs(x-centralX(z))<9)continue;
   if(x< -144&&Math.abs(z+30.5-.204*(x+256))<28||z< -593&&Math.abs(x+133)<34)continue;
   if(x> -174&&z>320&&rnd()<.52)continue;
   if(z>68&&z<170&&x< -240||z<165&&z>75&&x>123&&x<270)continue;
   add(x,z,7.6+rnd()*10.35,3.52+rnd()*4.59,rnd()<.118?1:0);
 }
 // Protect the front steps and the main sight lines through the
 // forecourts. Move only conflicting saplings to clear nearby turf.
 const clear=[
   [-202,-13.7,-.2,24,3.6],[305,62,1.68,32,2.6],[260,268,.593,29,2.3],
   [-326,252,-1.599,31,3.2],[-188,360,-3.042,38,5.6],
   [-195,420,2.91,38,4.28],[-158.51,-277.1,-.235,23,4.27],[-417,143,-2.8,33,2.51],
   [-231,-365,-1.72,53,4.15],[53,-211,2.8,28,2.77]
 ];
 // The footprints are from the plan, the plantings are procedural. Reserve
 // the entry flights and a short forecourt before placing the last few trees.
 for(const [x,z,u,v,depth,r] of walks(features)){
   const a=Math.atan2(u,v);
   clear.push([x,z,a,depth+2.8,r+1.6],[x,z,a,r<2?10:18.2,r<2?1.84:3.68]);
 }
 const across=(x,z)=>clear.some(([X,Z,a,len,r])=>{
   const d=(x-X)*Math.sin(a)+(z-Z)*Math.cos(a);
   const u=(x-X)*Math.cos(a)-(z-Z)*Math.sin(a);
   return d> -1&&d<len&&Math.abs(u)<r;
 });
 for(const t of trees){
   if(!across(t.x,t.z))continue;
   for(let j=0;j<640;j++){
     const a=j*2.39996,dist=4.59+.114*j;
     const x=+(t.x+Math.cos(a)*dist).toFixed(2),z=+(t.z+Math.sin(a)*dist).toFixed(2);
     if(x< -445||x>445||z< -715||z>715||use[address(x,z)]||across(x,z))continue;
     if(z> -550&&z<262&&Math.abs(x-centralX(z))<16.9)continue;
     t.x=x;t.z=z;t.y=level(x,z);disk(x,z,t.r,4);break;
   }
 }
 trees.axis=priority;
 return trees;
}
export const trees=grow();
export const STREET_START=PLANT_START+trees.length;
