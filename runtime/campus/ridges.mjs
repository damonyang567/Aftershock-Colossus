import {roofFrame} from './roofFrame.mjs';
import {sides,frontOf} from './fronts.mjs';
// Generate cuttable roof stock under the same pitched surfaces that the
// renderer draws. Each stock column is bounded by the four corner heights.
// A half-filled, stepped outline would otherwise look solid to the eye but
// let a player (or a giant hand) pass right through its crest.
function triangles(f){
 const [p,t]=f.hips,tri=[];
 for(let i=0;i<t.length;i+=3){
   const a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3;
   const x=p[a],z=p[a+2],u=p[b]-x,v=p[b+2]-z,m=p[c]-x,n=p[c+2]-z;
   const det=u*n-v*m;if(Math.abs(det)<1e-6)continue;
   tri.push([Math.min(x,p[b],p[c])-.001,Math.min(z,p[b+2],p[c+2])-.001,
     Math.max(x,p[b],p[c])+.001,Math.max(z,p[b+2],p[c+2])+.001,
     x,z,n/det,-m/det,-v/det,u/det,p[a+1],p[b+1]-p[a+1],p[c+1]-p[a+1]]);
 }
 return (x,z)=>{
   for(let j=0;j<tri.length;j++){
     const a=tri[j];if(x<a[0]||z<a[1]||x>a[2]||z>a[3])continue;
     const dx=x-a[4],dz=z-a[5],u=dx*a[6]+dz*a[7],v=dx*a[8]+dz*a[9];
     if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)return .299+a[10]+u*a[11]+v*a[12];
   }
   return .05;
 };
}
export function ridgeHeight(f){
 const id=f.id;
 if(id==='333'||id==='306'){
   const base=triangles(f);
   const x0=id==='306'?f.x-1.645:f.x,z0=id==='306'?f.z-3.033:f.z;
   return (x,z)=>{
     const d=Math.hypot(x-x0,z-z0);
     const turret=id==='333'?(d<1.854?8.435-.504*d:0):(d<1.975?3.624-.637*d:0);
     return Math.max(turret,base(x,z));
   };
 }
 if(id==='474'){
   const edge=frontOf(sides(f),1),[X,,Z]=edge.at(edge.wide/2,0,-2.642);
   const c=Math.cos(edge.angle),s=Math.sin(edge.angle);
   return (x,z)=>{
     const u=Math.abs((x-X)*c+(z-Z)*s),v=Math.abs((z-Z)*c-(x-X)*s);
     return u<4.03&&v<3.647?8.972-.558*Math.max(u,v):.05;
   };
 }
 if(id==='350'){
   const c=Math.cos(.235),s=Math.sin(.235);
   return (x,z)=>{
     const u=Math.abs((x-f.x)*c+(z-f.z)*s),v=(z-f.z)*c-(x-f.x)*s;
     const V=Math.abs(v);
     const lower=.167+1.19*Math.max(0,Math.min(1,(19.71-u)/3.71,(9.74-V)/3.71));
     const central=u<15.72&&V<6.26?3.42-.33*V:0;
     const main=Math.max(lower,central);
     const dormer=v< -3.22&&v> -7.8&&Math.abs(u-7.77)<1.51?3.112-.42*Math.abs(u-7.77):0;
     return Math.max(main,dormer);
   };
 }
 if(f.style==='portal'){
   const c=Math.cos(.193),s=Math.sin(.193),big=f.id==='S1';
   return (x,z)=>{
     const t=1.-Math.min(1,Math.abs((z-f.z)*c-(x-f.x)*s)/(big?4.231:3.65));
     return .094+t*t*(big?2.31:1.64);
   };
 }
 if(id==='XT'||id==='BT'){
   const h=id==='XT'?4.32:3.44,r=id==='XT'?6.78:5.61;
   return (x,z)=>{
     const a=Math.max(0,1-Math.hypot(x-f.x,z-f.z)/r);return .09+h*(.28*a+.72*a*a);
   };
 }
 if(id==='369'||id==='492'){
   const a=id==='369'?.096:.198,c=Math.cos(a),s=Math.sin(a);
   return (x,z)=>{
     const u=Math.abs((x-f.x)*c+(z-f.z)*s),v=(z-f.z)*c-(x-f.x)*s;
     if(id==='369'){
       const w=Math.abs(v),h=Math.min(49.5-u,54.5-w);
       if(u<=37.94&&w<=42.85)return 7.32+5.8*Math.min(1,Math.min(40.95-u,46.09-w)/26.69);
       return .06+4.65*Math.min(1,h/12.11);
     }
     // Low aisles, the higher nave and the gabled towers do not
     // share an eave line. Stop stock *under* each local roof.
     let h=.05;
     if(Math.abs(u-12.41)<4.88&&Math.abs(v+5.74)<5.92)
       h=Math.max(h,.12+2.35*Math.min(1,(5.07-Math.abs(u-12.41))/4.14,(5.97-Math.abs(v+5.74))/4.14));
     if(u<=10.76&&Math.abs(v-1.02)<13.9)
       h=Math.max(h,2.86+3.93*Math.min(1,Math.min(11.61-u,14.13-Math.abs(v-1.02))/10.71));
     if(v< -7.98&&v> -15.73&&Math.abs(u-7.36)<2.924)
       h=Math.max(h,8.094-.71*Math.abs(u-7.36));
     if(v>8.4)h=Math.max(h,5.09-.392*Math.hypot(u,v-8.47));
     return h;
   };
 }
 return f.hips.length?triangles(f):null;
}
export function coverRuns(f,top,stock,bars=f.bars){
 if(f.id==='YXB'){
   const x=Math.round(f.x*40),z=Math.round(f.z*40);
   return [[x-13,top,z-13,x+13,top+3,z+13,11],
           [x-8,top+3,z-2,x-4,top+49,z+2,11],
           [x+4,top+3,z-2,x+8,top+49,z+2,11],
           [x-5,top+49,z-4,x+5,top+109,z+4,11]];
 }
 const saved=!f.collar&&roofFrame(f);
 if(saved)return placeSkin(saved,top,stock);
 const out=[],height=ridgeHeight(f);
 const grid=f.id==='369'?68:['333','306'].includes(f.id)?32:f.id==='492'||f.id==='474'||f.collar?36:78;
 for(let i=0;i<bars.length;i+=4){
   const x=bars[i],z=bars[i+1],X=bars[i+2],Z=bars[i+3];
   if(!height){out.push([x,top,z,X,top+2,Z,stock]);continue;}
   const A=Math.ceil((X-x)/grid),B=Math.ceil((Z-z)/grid);
   const u=j=>Math.round(x+(X-x)*j/A),v=j=>Math.round(z+(Z-z)*j/B);
   let old=[];
   for(let j=0;j<=B;j++){
     const fresh=[];
     for(let k=0;k<=A;k++){
       fresh.push(height(u(k)/40,v(j)/40));
       if(!j||!k)continue;
       const dy=Math.max(2,Math.floor(40*Math.min(old[k-1],old[k],fresh[k-1],fresh[k])));
       const r=[u(k-1),top,v(j-1),u(k),top+dy,v(j),stock];
       // Tiled timber and steel space frames are hollow. Keep the mass of
       // roof stock comparable to a slab instead of a solid stone pyramid.
       r[8]=Math.min(1,2.65/dy);
       out.push(r);
     }
     old=fresh;
   }
 }
 if(!f.collar&&height){
   for(const a of out){a[1]-=top;a[4]-=top;}
   return placeSkin(roofFrame(f,out),top,stock);
 }
 return out;
}
function placeSkin(frame,y,stock){
 return frame.runs.map(a=>[a[0],a[1]+y,a[2],a[3],a[4]+y,a[5],stock,0,a[8]]);
}
export function atticFrame(f){
 if(!roofFrame(f)&&!f.collar&&ridgeHeight(f))coverRuns(f,0,35);
 return roofFrame(f);
}
