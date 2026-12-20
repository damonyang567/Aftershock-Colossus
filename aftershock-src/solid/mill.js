// Mill a sphere or its exact sweep along a line. At each cell of the
// horizontal footprint, solve for the upper and lower extents of all
// intersecting balls. Interiors remain spans; no volume grid is needed.
// Anchoring the samples in world space makes a second pass idempotent.
import {U,V,merge,count,mass,distance2,subtract} from './runs.js';
import {reconnect,separate} from './joints.js';
import {point,material,precision} from './shapes.js';
const snap=v=>Math.round(v*8)/8;
const clamp=t=>t<0?0:t>1?1:t;
export function mill(runs,center,radius,spacing,accept,from=center,collect=false){
 const x=center[0]*U,y=center[1]*U,z=center[2]*U;
 const r=radius*U,h=snap(spacing*U),R=r*r;
 if(!(r>0&&r<=409*U&&h>0&&h<32768))throw new RangeError('Invalid cutter dimensions');
 const X=from[0]*U,Y=from[1]*U,Z=from[2]*U;
 const vx=X-x,vy=Y-y,vz=Z-z,g=vx*vx+vz*vz,L=g+vy*vy;
 const box=[Math.floor((Math.min(x,X)-r)/h)*h,Math.floor((Math.min(y,Y)-r)*8)/8,Math.floor((Math.min(z,Z)-r)/h)*h,
            Math.ceil((Math.max(x,X)+r)/h)*h,Math.ceil((Math.max(y,Y)+r)*8)/8,Math.ceil((Math.max(z,Z)+r)/h)*h];
 const cut=[],keep=[],core=[],stock=[],pad=(r+h)**2;
 let cells=0,kg=0;
 const byMaterial={};
 for(const a of runs){
  if(accept&&!accept(a[6])||(!L&&distance2(a,x,y,z)>=pad)){stock.push(a);continue;}
  const before=cells,previous=keep.length;
  subtract(a,box,keep,core);
  const v=core.pop();
  if(!v){keep.length=previous;stock.push(a);continue;}
  for(let k=grid(v[2]);k<v[5];k+=h){
   const f=Math.min(k+h,v[5]),b=Math.max(v[2],k),dz=k+.5*h-z;
   for(let i=grid(v[0]);i<v[3];i+=h){
    const dx=i+.5*h-x,u=Math.max(v[0],i),t=Math.min(i+h,v[3]);
    let low=0,high=0;
    if(!g){
     const w=R-dz*dz-dx*dx;
     if(w>0){
      const d=Math.sqrt(w);
      low=Math.min(y,Y)-d;high=Math.max(y,Y)+d;
     }
    }else{
     // Closest point on the projected line. The two stationary
     // points of y(t) +/- sqrt(r² - horizontalDistance(t)²)
     // lie symmetrically about it. Clamp them to include both caps.
     const p=(dx*vx+dz*vz)/g,cross=dx*vz-dz*vx;
     const w=R-cross*cross/g;
     if(w>g*(p-clamp(p))**2){
      const spread=vy*Math.sqrt(w/(g*L));
      const a=clamp(p-spread),e=clamp(p+spread);
      low=y+vy*a-Math.sqrt(Math.max(0,w-g*(a-p)**2));
      high=y+vy*e+Math.sqrt(Math.max(0,w-g*(e-p)**2));
     }
    }
    const l=Math.max(v[1],snap(low)),q=Math.min(v[4],snap(high));
    if(q<=l){put(keep,u,v[1],b,t,v[4],f);continue;}
    if(l>v[1])put(keep,u,v[1],b,t,l,f);
    if(q<v[4])put(keep,u,q,b,t,v[4],f);
    const n=(t-u)*(q-l)*(f-b);
    if(!collect)put(cut,u,l,b,t,q,f);
    cells+=n;byMaterial[a[6]]=(byMaterial[a[6]]||0)+n;
   }
  }
  if(before===cells){keep.length=previous;stock.push(a);}
  else kg+=(cells-before)*mass(a)/count(a);
  function put(bag,i,j,k,I,J,K){
   const p=a.slice();
   p[0]=i;p[1]=j;p[2]=k;p[3]=I;p[4]=J;p[5]=K;bag.push(p);
  }
 }
 function grid(a){return h*Math.floor(a/h);}
 if(!cells)return {keep:runs,cut,cells,kg,byMaterial};
 for(const a of merge(keep))stock.push(a);
 return {keep:stock,cut:collect?cut:merge(cut),cells,kg,byMaterial};
}
// Selective milling is a modelling operation on fixed or joined stock.
// The ordinary drill and impacts also handle freely moving bodies.
export function sculpt(s,at,radius,options={}){
 const [x,y,z]=point(at),{seed=1,energy=1,spacing=precision,materials,object,from=at,collect=false}=options;
 const [X,Y,Z]=point(from);
 if(!Number.isFinite(radius)||radius<precision*.5||radius>409||!Number.isFinite(spacing)||spacing<precision||spacing>radius*2||!Number.isFinite(energy)||energy<0)throw new RangeError('Invalid brush');
 const allowed=materials&&new Set(materials.map(material));
 const accept=allowed?m=>allowed.has(m):null;
 const names=object==null?null:new Set(Array.isArray(object)?object:[object]);
 const near=new Set(),chips=[],byMaterial={};
 let kg=0,cells=0;
 const cx=(X+x)*.5,cy=(Y+y)*.5,cz=(Z+z)*.5;
 const reach=radius+spacing+.5*Math.hypot(x-X,y-Y,z-Z);
 // A broad cut can cover more empty buckets than there are objects;
 // a tiny edit can share a single bucket with thousands of spans.
 if(names&&!s.site.joined){
  for(const name of names){const n=s.site.objects?.get(name);if(n&&!n.loose)near.add(n);}
 }else if(reach>3||s.nodes.length<512){
  for(const n of s.nodes)if(!n.loose&&distance2(n.bounds,cx*U,cy*U,cz*U)<=((reach+.026)*U)**2)near.add(n);
 }else s.field.gather(cx,cy,cz,reach+.026,near);
 const changed=[];
 for(const n of Array.from(near).sort((a,b)=>a.id-b.id)){
  if(n.loose||!n.stock||names&&!names.has(n.tag))continue;
  const p=mill(n.runs,at,radius,spacing,accept,from,collect);
  if(!p.cells)continue;
  changed.push(n.tag);kg+=p.kg;cells+=p.cells;
  for(const a of p.cut)chips.push(a);
  for(const m in p.byMaterial)byMaterial[m]=(byMaterial[m]||0)+p.byMaterial[m];
  const keep=n.pinned?p.keep:separate(s,n,p.keep,near,at,seed);
  s.edit(n,keep);
 }
 if(cells){
  s.total+=cells;
  if(collect){
   s.collected+=cells;
   for(const m in byMaterial)s.inventory[m]+=byMaterial[m];
  }else s.chips.emit(chips,x,y,z,energy,seed,null,64);
  s.chips.wake(cx,cy,cz,reach+.055,energy);
  reconnect(s,near);
 }
 for(const m in byMaterial)byMaterial[m]*=V;
 return {volume:cells*V,kg,byMaterial,changed};
}
