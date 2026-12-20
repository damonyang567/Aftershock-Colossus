// Convert an opaque stepped roof profile into a connected skin with
// vertical closures at sudden changes of pitch. Do not change the peak
// height, silhouette, material or design mass of any individual bay.
const cache=new WeakMap();
const snap=(u,p,shift)=>Math.ceil((u-shift)/p)*p+shift;
function neighbours(zones){
 const edges=[new Map(),new Map()];
 function side(o,axis,u,l,h,dir){
    const m=edges[axis];
    let row=m.get(u);
    if(!row)m.set(u,row=[[],[]]);
    row[dir].push({o,l,h,dir,axis});
 }
 for(const o of zones){
   const [x,,z,X,,Z]=o.r;
   side(o,0,x,z,Z,0);side(o,0,X,z,Z,1);
   side(o,1,z,x,X,0);side(o,1,Z,x,X,1);
 }
 for(const m of edges)for(const row of m.values()){
   for(let i=0;i<2;i++){
     const back=row[1-i].sort((a,b)=>a.l-b.l);
     const list=row[i].sort((a,b)=>a.l-b.l);
     let j=0;
     for(const item of list){
       let u=item.l;
       while(j<back.length&&back[j].h<=u)j++;
       for(let k=j;k<back.length&&back[k].l<item.h;k++){
         const adj=back[k];
         if(adj.l>u)pair(item,u,adj.l,null);
         pair(item,Math.max(adj.l,u),Math.min(adj.h,item.h),adj.o);
         u=Math.max(u,adj.h);
       }
       if(u<item.h)pair(item,u,item.h,null);
     }
   }
 }
 function pair({o,axis,dir},l,h,other){
   if(l>=h)return;
   const step=other?other.r[4]:0;
   const climb=o.r[4]-step;
   if(climb<=0)return;
   if(climb<=40)o.thick=Math.max(o.thick,climb+1);
   else o.sides[axis].push({l,h,dir,step});
 }
}
const size=a=>(a[3]-a[0])*(a[4]-a[1])*(a[5]-a[2]);
export function roofFrame(f,outer){
 if(cache.has(f))return cache.get(f);
 if(!outer)return null;
 const zones=outer.map(a=>({r:a,sides:[[],[]],thick:7}));
 neighbours(zones);
 const runs=[],posts=[],bridges=[],caps=[];
 let oldVolume=0,oldMass=0,newVolume=0,supported=0;
 for(const o of zones){
   const r=o.r,[x,,z,X,H,Z]=r,lo=H-o.thick<9?0:H-o.thick;
   const pieces=[[x,lo,z,X,H,Z]];
   oldVolume+=size(r);oldMass+=size(r)*(r[8]??1);
   if(!lo)supported++;
   if(lo){
     const width=Math.min(4,Math.max(1,Math.floor((X-x)*.5)));
     let left=0,right=0;
     for(let axis=0;axis<2;axis++)for(const {l,h,dir,step} of o.sides[axis]){
       const foot=Math.max(0,step-1);
       if(foot>=lo)continue;
       if(!axis){
          const u=dir?X-width:x;
          pieces.push([u,foot,l,u+width,lo,h]);
          if(dir)right=width;else left=width;
       }else{
          const w=Math.min(4,Math.max(1,Math.floor((Z-z)*.5)));
          const v=dir?Z-w:z;
          const a=Math.max(x+left,l),b=Math.min(X-right,h);
          if(a<b)pieces.push([a,foot,v,b,lo,v+w]);
       }
       if(!foot)supported++;
     }
     // Slim columns under the upper part of the pitched skin. Keep each
     // wholly within its course so that no cells are counted twice.
     const steel=f.style==='arena'||f.style==='gym'||f.style==='library';
     const pitch=steel?236:169;
     const px=snap(x,pitch,33),pz=snap(z,pitch,78);
     if(lo>31&&px<X&&pz<Z&&X-x>11&&Z-z>11){
       const w=steel?8:6;
       const a=Math.min(X-w-4,Math.max(x+4,px-(w>>1)));
       const b=Math.min(Z-w-4,Math.max(z+4,pz-(w>>1)));
       if(a>=x+4&&b>=z+4){
          const post=[a,0,b,a+w,lo,b+w];
          posts.push(post);pieces.push(post);supported++;
       }
     }
   }
   const volume=pieces.reduce((v,p)=>v+size(p),0);
   const ratio=size(r)*(r[8]??1)/volume;
   for(const a of pieces){
      if(a[3]<=a[0]||a[4]<=a[1]||a[5]<=a[2])throw Error('Empty roof member '+f.id);
      // All pieces of a bay have the same gauge. Thin and tall courses
      // can therefore be split without losing the local mass fraction.
      a[8]=ratio;runs.push(a);
   }
   caps.push(pieces[0]);newVolume+=volume;
 }
 // Raking braces, collars and diagonal struts are attached to real posts.
 // Three neighbouring piers suffice for a brace. Avoid the open courtyards.
 const coords=p=>[(p[0]+p[3])*.5,p[4],(p[2]+p[5])*.5];
 for(const a of posts){
   const A=coords(a);
   for(const axis of [0,2]){
     let next=null,limit=299;
     for(const b of posts){
       const B=coords(b);
       if(B[axis]<=A[axis]||B[axis]-A[axis]>=limit||Math.abs(B[2-axis]-A[2-axis])>55)continue;
       next=B;limit=B[axis]-A[axis];
     }
     if(!next)continue;
     const u=(A[0]+next[0])*.5,v=(A[2]+next[2])*.5;
     const mid=caps.find(p=>p[0]<=u&&p[3]>u&&p[2]<=v&&p[5]>v);
     if(mid&&mid[1]>31)bridges.push([A,next,mid[1]]);
   }
 }
 const frame={runs,posts,bridges,oldVolume,oldMass,newVolume,supported,caps};
 cache.set(f,frame);return frame;
}
export function pitchedArt(add,f,frame,y,lod){
 const steel=f.style==='arena'||f.style==='gym'||f.style==='library';
 const material=steel?44:42,iron=steel?0x718584:0x84492e,trim=steel?0x8f9e97:0xab6a3b;
 for(const p of frame.posts){
    const u=(p[0]+p[3])/80,v=(p[2]+p[5])/80,h=p[4]/40;
    const w=(p[3]-p[0])/40+.016;
    add(u,y,v,w,h,w,iron,material);
    if(!lod){
       add(u,y+.02,v,w+.11,.073,w+.11,0x4a5254,44);
       add(u,y+h-.143,v,w+.078,.092,w+.078,0x535853,44);
    }
 }
 // The lower chord and maintenance lighting read from below when the
 // eaves part, and from the inside when inspecting a large roof.
 if(!lod){
   for(const p of frame.posts){
     if(p[4]<137)continue;
     const u=(p[0]+p[3])/80,v=(p[2]+p[5])/80;
     add(u,y+2.451,v,.328,.104,.35,0x495959,44);
     add(u+.018,y+2.293,v,.294,.156,.304,0xa3a8a1,44);
     add(u+.036,y+2.302,v,.31,.101,.314,0xffebc0,47);
   }
 }
 for(const [a,b,h] of frame.bridges){
   const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
   const u=(a[0]+b[0])/80,v=(a[2]+b[2])/80,span=len/40;
   const angle=Math.atan2(dz,dx),level=Math.min(h,a[1],b[1])/40;
   add(u,y+level-.187,v,span,.156,.137,iron,material,angle);
   if(lod||level<1.34)continue;
   if(level>3.58){
      add(u,y+2.488,v,span,.111,.141,iron,material,angle);
      const drop=Math.min(2.72,level-2.633);
      const len=Math.hypot(span*.5,drop),rise=Math.atan2(drop,span*.5);
      for(const s of [-1,1]){
        add(u+s*dx/160,y+2.473+drop*.5,v+s*dz/160,len,.089,.087,trim,material,angle,0,s*rise);
      }
      if(Math.abs(dx)>Math.abs(dz)){
        add(u,y+2.323,v,span,.068,.066,0x839395,44,angle);
        add(u,y+2.313,v,.418,.084,.071,0xd6b66b,44,angle);
      }
   }
   const height=Math.min(level*.59,1.42);
   add(u,y+level-height-.15,v,span,.104,.081,trim,material,angle);
   const pitch=Math.atan2(height,span*.5);
   for(const s of [-1,1]){
      add(u+dx*s/160,y+level-.5*height-.136,v+dz*s/160,
         Math.hypot(span*.5,height),.096,.094,iron,material,angle,0,s*pitch);
   }
 }
}
