import {at} from './spaces.mjs';
// The same supports are used on every storey and by the layout pass.
// Positions refer to the actual, rounded 25 mm stock lattice.
const cache=new WeakMap();
export function roomPosts(f,p){
 if(cache.has(f))return cache.get(f);
 const sites=[];cache.set(f,sites);
 if(!f.district||Math.max(p.X-p.x,p.Z-p.z)<67||['arena','gym','chapel','swim'].includes(f.style))return sites;
 for(const r of p.rects){
   if(r.w<28||r.d<3.51)continue;
   const span=r.w-(r===p.rects[0]&&p.stair?p.stair.length:0);
   const n=Math.max(1,Math.floor(span/15.1));
   for(let i=0;i<n;i++)for(const d of [-1,1]){
     const [x,z]=at(r,-r.w/2+span*(i+.5)/n,d*(r.d*.5-.361));
     const near=f.posts.some((v,k)=>!(k%2)&&Math.hypot(v/40-x,f.posts[k+1]/40-z)<3.3);
     if(!near)sites.push({x,z,w:.47,d:.47});
   }
 }
 return sites;
}
