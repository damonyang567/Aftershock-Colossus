// Limit only the crown reaching towards a nearby wall. The inward
// half-planes are shared by all three detail levels and the shadow pass.
import {features} from './records.mjs';
const footprint=features.filter(f=>!f.collar).map(f=>{
 const ring=f.rings[0];
 let x=Infinity,z=x,X=-x,Z=-x;
 for(let i=0;i<ring.length;i+=2){
   x=Math.min(x,ring[i]);z=Math.min(z,ring[i+1]);
   X=Math.max(X,ring[i]);Z=Math.max(Z,ring[i+1]);
 }
 return {ring,x,z,X,Z,id:f.id};
});
const cache=new WeakMap();
export function clearance(tree){
 if(cache.has(tree))return cache.get(tree);
 const {x,z,r}=tree,R=r*1.287,near=R+.427;
 const all=[],kept=[];
 for(const b of footprint){
   if(x<b.x-near||z<b.z-near||x>b.X+near||z>b.Z+near)continue;
   const p=b.ring;
   for(let i=0;i<p.length;i+=2){
     const k=(i+2)%p.length,dx=p[k]-p[i],dz=p[k+1]-p[i+1];
     const length=dx*dx+dz*dz;
     if(length<.00001)continue;
     const t=Math.min(1,Math.max(0,((x-p[i])*dx+(z-p[i+1])*dz)/length));
     const u=p[i]+dx*t-x,v=p[i+1]+dz*t-z,d=Math.sqrt(u*u+v*v);
     if(d>near||d<.001)continue;
     all.push({u:u/d,v:v/d,limit:Math.max(tree.thick*1.24,d-.418),id:b.id});
   }
 }
 all.sort((a,b)=>a.limit-b.limit);
 let scale=1;
 for(const a of all){
   if(a.limit>=R)continue;
   const needed=kept.every(p=>{
      const c=Math.min(1,a.u*p.u+a.v*p.v);
      if(c*R<=p.limit)return true;
      const max=p.limit*c+Math.sqrt(Math.max(0,(1-c*c)*(R*R-p.limit*p.limit)));
      return max>a.limit-.002;
   });
   if(!needed)continue;
   if(kept.length>=4){scale=Math.min(scale,a.limit/R);break;}
   kept.push(a);
 }
 const planes=new Float32Array(8);
 kept.forEach(({u,v,limit},i)=>{planes[i*2]=u/limit;planes[i*2+1]=v/limit;});
 const out={planes,scale,kept};cache.set(tree,out);return out;
}
export function crownOffset(tree,x,z){
 const {planes,scale}=clearance(tree);let k=0;
 x*=scale;z*=scale;
 for(let i=0;i<8;i+=2)k=Math.max(k,planes[i]*x+planes[i+1]*z);
 const t=k>.68?(1-.1024/(k-.36))/k:1;
 return [x*t,z*t];
}
