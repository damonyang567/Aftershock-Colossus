import {installTools} from './furnitureTools.mjs';
import {installEntries} from './entryMotion.mjs';
import {surfaceState} from './damage.mjs';
import {Fracture} from './fracture.mjs';
import {paths,courtsAndWater,pointIn,features} from './records.mjs';
import {metricGrid} from './metres.mjs';

// A two-metre navigation field derived from the paths actually drawn in
// the plaza. The ordinary collision probe rejects fallen trees, walls and rubble.
let field=null;
function accessible(){
 if(field)return field;
 const W=448,H=720,data=new Uint8Array(W*H);
 const rect=(l,t,r,b,fn)=>{
   for(let j=Math.max(0,Math.floor((t+720)/2));j<Math.min(H,Math.ceil((b+720)/2));j++)
    for(let i=Math.max(0,Math.floor((l+448)/2));i<Math.min(W,Math.ceil((r+448)/2));i++)
      fn(i*2-447,j*2-719,j*W+i);
 };
 const add=(a,b,x,z,w,k=3)=>{
   const dx=x-a,dz=z-b,len=dx*dx+dz*dz||1;
   rect(Math.min(x,a)-w,Math.min(b,z)-w,Math.max(x,a)+w,Math.max(b,z)+w,(u,v,i)=>{
     const t=Math.max(0,Math.min(1,((u-a)*dx+(v-b)*dz)/len));
     const D=(u-a-t*dx)**2+(v-b-t*dz)**2;
     if(D<=w*w)data[i]=k===1&&D<(w-3.5)**2?1:3;
   });
 };
 for(const [type,w,p] of paths)for(let i=2;i<p.length;i+=2)
   add(p[i-2],p[i-1],p[i],p[i+1],Math.max(2.23,w*.5+1.45),type==='boulevard'?1:3);
 const fill=(p,kind)=>{
   const x=p.filter((_,i)=>i%2===0),z=p.filter((_,i)=>i%2);
   rect(Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z),(u,v,i)=>{
     if(pointIn(p,u,v))data[i]=kind;
   });
 };
 for(const [type,p] of courtsAndWater){
   if(type==='track')fill(p,3);
   else if(type.startsWith('lake')||type==='pool')fill(p,0);
 }
 // No inaccessible shortcuts across the interior of a hall.
 for(const f of features)if(!['gate','stone','pavilion','square','portal'].includes(f.style))fill(f.rings[0],0);
 field=(x,z)=>data[Math.floor((z+720)/2)*W+Math.floor((x+448)/2)]||0;
 return field;
}
const starts=[
 [-290,146,4],[-296,162,0],[-292,166,4],[-297,171,4],[-294,176,0],[-287,171,2],
 [-304,172,5],[-288,155,0],[-274,154,4],[-270,176,0],[-280,154,4],[-322,147,0],
 [-284,-30,4],[-230,-21,0],[-234,-18,4],[-228,-49,2],[-250,-24,0],[-279,-36,0],
 [-144,-610,0],[-142,-615,4],[-146,-617,0],[-134,-618,0],[-136,-630,4],
 [-395,666,4],[-398,656,0],[-392,645,4],[-390,626,0],[31,242,2],[74,261,6],
 [22,214,1],[-16,228,4],[58,270,4],[6,263,0],[67,245,3],[92,-229,4],[111,-223,2]];
const lengths=['x','y','z','cx','cy','cz','vx','vy','vz','radius','prevX','prevY','prevZ'];
const shape=a=>a.map((x,j)=>j<6?2*x:x);
function crowdSpace(s,q){
 const actors=new WeakMap();
 const body=b=>{
   let f=actors.get(b);
   if(!f){
     f={};
     Object.defineProperties(f,{
       bounds:{get(){return shape(b.bounds);}},
       runs:{get(){return b.runs.map(shape);}}
     });
     actors.set(b,f);
   }
   for(const k of lengths)f[k]=2*b[k];
   f.id=b.id;f.kg=8*b.kg;f.r=b.r;f.units=b.units;f.sleep=b.sleep;
   f.stack=b.stack;f.part=b.part;f.hinge=b.hinge;f.vehicle=b.vehicle;f.street=b.street;
   if(b.hit){
     const h=b.hit;
     f.hit={...h,x:2*h.x,y:2*h.y,z:2*h.z,speed:2*h.speed};
   }else f.hit=null;
   return f;
 };
 const moves={all:[],step(){}};
 function refresh(){
   const view=moves.all;let n=0;
   for(const b of s.moves.all){
     if(b.kg<4||b.y-b.radius>Math.max(5,6-b.vy*.88))continue;
     view[n++]=body(b);
   }
   view.length=n;
 }
 const advance=s.moves.step;
 s.moves.step=function(dt,hit){refresh();moves.step(dt);return advance.call(this,dt,hit);};
 q.bodyMetres=body;
 q.refreshCrowd=refresh;
 q.peopleWorld={get f(){return s.f;},site:s.site,moves,nodes:s.nodes,field:metricGrid(s.field),
   pathAt:accessible(),starts,density:[49,44,52,82,53,51,48,32,21]};
}
export function attach(s,q){
 q.fracture=new Fracture(s,q);
 crowdSpace(s,q);
 installEntries(s,q);
 surfaceState(s,q);
 installTools(s,q);
}
