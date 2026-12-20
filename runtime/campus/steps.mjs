import {frontOf,sides} from './fronts.mjs';
import {entrances} from './approaches.mjs';
import {axes} from './mesh.mjs';
import {box} from '../../aftershock-src/solid/runs.js';
import {level} from './elevation.mjs';
// A visible stair and its voxel steps use one landing and the same pitch.
// Widthwise strips keep the diagonal of the campus in the horizontal plane.
export const entries={
 '492':[[.198,0,-21.31,3.38,13,.175,.331,1,-14.72]],
 '335':[[.197-Math.PI/2,-29,-62.42,14.28,24,.165,.45,1,-43.15]],
 '333':[[.198,0,-24.05,6.65,16,.161,.35,1,-12.9]],
 '334':[[.198,0,-21.09,6.65,16,.161,.35,1,-10.5]],
 'XT':[[.199,0,-15.76,3.38,7,.17,.43,1,-12.47],[.199,0,15.76,3.38,7,.17,.43,-1,12.47]]
};
// Keep the entrance at the terrace elevation even where the court sits
// several metres lower on the north/east slope. The four stair flights
// share these exact plans with the mesh.
export function arenaEntries(f){
 const result=[];
 for(let i=0;i<4;i++){
   const a=.096+i*Math.PI/2,at=axes(f.x,f.z,a);
   const d=i%2?44.97:49.98,step=.458;
   let start=-d-8.52,diff=0,n=16;
   for(let j=0;j<4;j++){
     const [x,_,z]=at(0,0,start);
     diff=level(x,z)-f.top;
     n=Math.ceil((2.91-diff)/.18);
     start=-d-1.68-(n-.5)*step;
   }
   result.push([a,0,start,17.26,n,(2.91-diff)/n,step,1,-d-.89,diff]);
 }
 return result;
}
function stair(f,plan){
 const [a,x,z,width,n,rise,step,d,landing,base=0]=plan;
 const at=axes(f.x,f.z,a),s=Math.abs(Math.sin(a)),c=Math.abs(Math.cos(a)),result=[];
 const bands=Math.ceil(width/.71),span=width/bands;
 for(let i=0;i<bands;i++){
   const u=x+(i+.5)*span-width*.5;
   for(let j=0;j<=n;j++){
     const last=j===n,first=z+(n-.5)*step*d;
     const W=last?Math.abs(landing-first):step;
     const v=last?(.5*(landing+first)):z+j*step*d;
     const [X,_,Z]=at(u,0,v);
     const A=.5*(c*span+s*W),B=.5*(s*span+c*W);
     const y=f.top+base+Math.min(j+1,n)*rise-.022;
     // Trim each riser to the adjoining tread. There is no hidden stack
     // reaching through the ground or a second solid in the hollow hall.
     const low=last?Math.min(f.top,level(X,Z))-.04:Math.min(y-.05,y-rise-.041);
     result.push(box((X-A)*.5,low*.5,(Z-B)*.5,(X+A)*.5,y*.5,(Z+B)*.5,20));
   }
 }
 return result;
}
// The apron is ground-supported. Only the narrow rear beam and
// balustrade are carried by paired posts at the top of the grandstand.
export function bleacherDeck(f){
 const at=axes(f.x,f.z,.096),bars=[];
 for(let n=0;n<132;n++){
   const [x,_,z]=at(n-65.5,0,3.535);
   bars.push(Math.round(40*x)-20,Math.round(40*z)-18,Math.round(40*x)+20,Math.round(40*z)+18);
 }
 return bars;
}
function bleachers(f,add,register,s){
 const at=axes(f.x,f.z,.096);
 for(let j=0;j<16;j++){
   const runs=[];
   for(let k=0;k<10;k++){
     const [x,_,z]=at(((j-7.5)*10+k-4.5)*.8225,0,0);
     for(let row=0;row<10;row++){
       const d=-3.66+.89*row,dx=x-.09585*d,dz=z+.9954*d;
       runs.push(box((dx-.409)/2,(f.top+Math.max(-.05,.455*row-.011))/2,(dz-.365)/2,
          (dx+.409)/2,(f.top+.455*(row+1)-.021)/2,(dz+.365)/2,20));
     }
   }
   register(s,add('stair',runs,0),f.collar+2*j,2);
 }
}
export function projectedFlight(f,plan){
 const [dir,width,count,rise,run,depth,offset=0]=plan;
 const edge=frontOf(sides(f),dir);
 if(!edge)return null;
 const a=edge.angle+Math.PI,c=Math.cos(a),si=Math.sin(a);
 const [X,,Z]=edge.at(edge.wide/2,0);
 const x=(X-f.x)*c+(Z-f.z)*si,z=(Z-f.z)*c-(X-f.x)*si;
 return {plan:[a,x+offset,z+depth+run*(count-.5),width,count,rise,run,-1,z],side:edge.side};
}
export function vestibule(f,add,register,s){
 for(const plan of entrances(f)){
   const entry=projectedFlight(f,plan);
   if(entry)register(s,add('stair',stair(f,entry.plan),0),f.slot,64);
 }
 if(f.id==='E5')bleachers(f,add,register,s);
 const list=f.id==='369'?arenaEntries(f):entries[f.id];
 if(list){
   list.forEach((v,j)=>{
     const arena=f.id==='369';
     const steps=add('stair',stair(f,v),0);
     register(s,steps,f.slot,arena?1<<[2,1,0,3][j]:64);
     // Close the decorative entrance at the same depth as its glass.
     // The actual native wall can be set a couple of metres farther back
     // to stay inside the diagonal outline. Leave the pavilion open.
     if(f.id==='XT')return;
     const [a,x,z,width,n,rise,step,d,landing,base=0]=v;
     const at=axes(f.x,f.z,a),wall=[],lib=f.id==='335';
     const depth=arena?landing+.39:lib?-44.89:f.id==='492'?-14.21:f.id==='333'?-16.61:-13.65;
     const span=lib?19.54:arena?12.1:f.id==='492'?9.15:f.id==='333'?25.4:33.15;
     const high=f.top+n*rise+base+3.61;
     const count=Math.ceil(span/.83);
     for(let i=0;i<count;i++){
       const [X,_,Z]=at(x+((i+.5)/count-.5)*span,0,depth);
       const A=.48*Math.abs(Math.cos(a))+.136*Math.abs(Math.sin(a));
       const B=.48*Math.abs(Math.sin(a))+.136*Math.abs(Math.cos(a));
       const b=box((X-A)*.5,(f.top+base)*.5,(Z-B)*.5,(X+A)*.5,high*.5,(Z+B)*.5,11);
       b[8]=.045;wall.push(b);
     }
     add('wall',wall,0,arena?1<<[2,1,0,3][j]:lib?8:4);
   });
 }
 if(f.id==='XT'||f.id==='BT'){
   const plinth=[],radius=f.id==='XT'?12.94:8.92;
   for(let j=-Math.floor(radius);j<=radius;j++){
     const a=Math.sqrt(Math.max(.04,(radius-.13)**2-(Math.abs(j)+.49)**2));
     plinth.push(box((f.x-a)/2,f.top/2,(f.z+j-.5)/2,(f.x+a)/2,(f.top+1.139)/2,(f.z+j+.5)/2,21));
   }
   register(s,add('slab',plinth,0),f.slot,64);
 }else if(f.id==='YXB'){
   const at=axes(f.x,f.z,.199);
   const blocks=(list,x,y,z,w,h,d,mat,strips)=>{
     for(let i=0;i<strips;i++){
       const [X,_,Z]=at(x+w*((i+.5)/strips-.5),y,z);
       const dx=.484*w/strips,dz=.478*d;
       list.push(box((X-dx)/2,(f.top+y)/2,(Z-dz)/2,(X+dx)/2,(f.top+y+h)/2,(Z+dz)/2,mat));
     }
   };
   const b=[];
   blocks(b,0,-.09,0,6.18,1.71,5.128,20,21);
   blocks(b,0,1.62,0,1.252,2.257,1.19,20,4);
   for(const d of [-1,1]){
     blocks(b,0,1.62,2.629*d,5.43,.985,.166,20,25);
     const stair=[];
     for(let k=0;k<10;k++){
       const u=d*(5.928-k*.317);
       for(let j=0;j<13;j++){
         const [X,_,Z]=at(u,0,(j-6)*.378);
         stair.push(box((X-.164)/2,(f.top-.042)/2,(Z-.191)/2,
           (X+.164)/2,(f.top+(k+1)*.162)/2,(Z+.191)/2,20));
       }
     }
     register(s,add('stair',stair,0),f.collar+(d>0?5:6),2);
     for(const side of [-1,1]){
       const [u,_,v]=at(7.96*d,0,3.319*side);
       const shrub=s.add('tree',[box((u-.13)/2,f.top/2,(v-.13)/2,(u+.13)/2,(f.top+.9)/2,(v+.13)/2,15)],null,0);
       register(s,shrub,f.collar+(d>0?10:12)+(side>0?1:0),1);
     }
     const [X,_,Z]=at(d*1.782,0,5.486);
     const pole=add('mast',[box((X-.048)/2,f.top/2,(Z-.048)/2,(X+.048)/2,(f.top+(d>0?12.258:13.52))/2,(Z+.048)/2,11)],0);
     if(pole)register(s,pole,f.collar+(d>0?7:8),1);
   }
   register(s,add('wall',b,0),f.slot,64);
 }
}
