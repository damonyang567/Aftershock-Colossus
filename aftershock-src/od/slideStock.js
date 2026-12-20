import {flume,slideGlass} from './slides.js';
import {U,subtract,count} from '../solid/runs.js';

// Use the same triangles the artist sends to the hull and glazing draws.
// One coarse, editable span per curved moulding facet. A sightline tests
// only the faces of a short section whose remaining stock it touches.
export const spans=49;
const lanes=[];
function make(lane){
 const paint=lane?62:63,groups=Array.from({length:spans},()=>({faces:[],panels:[],starts:[],boxes:new Map()}));
 let group,bounds;
 function panel(i,j){
  group=groups[Math.ceil((i+1)*spans/126)-1];
  const key=i*20+(j+20)%20;
  bounds=group.boxes.get(key);
  if(!bounds)group.boxes.set(key,bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,paint,0,0]);
  group.panels.push(bounds);
  group.starts.push(group.faces.length);
 }
 function tri(a,b,c,m){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  group.faces.push(a[0],a[1],a[2],x,y,z,u,v,w,m===47?47:paint);
  // A bent sheet has the mass of the laminate, not the volume of the
  // whole box around its corners. Include the extra stock on the collars.
  bounds[8]+=Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)*(m===47?.019:.012);
  for(let k=0;k<3;k++){
   bounds[k]=Math.min(bounds[k],a[k],b[k],c[k]);
   bounds[k+3]=Math.max(bounds[k+3],a[k],b[k],c[k]);
  }
 }
 flume({panel,tri,quad(a,b,c,d){
  if(a.length===5)return; // the water film is not a solid
  tri(a,b,c);tri(a,c,d);
 },tube(){},line(){},solid(){}},lane);
 if(!lane)slideGlass((a,b,c,d,m,i,j)=>{
  panel(i,j);tri(a,b,c,47);tri(b,c,d,47);
 });
 for(const g of groups){
  g.starts.push(g.faces.length);
  g.faces=new Float64Array(g.faces);
  g.boxes=Array.from(g.boxes.values());
  for(const a of g.boxes){
   for(let k=0;k<3;k++){
    a[k]=Math.floor(a[k]*U)-1;a[k+3]=Math.ceil(a[k+3]*U)+1;
   }
   a[8]=Math.min(1,Math.max(1,Math.round(256*a[8]*U*U*U/count(a)))/256);
  }
 }
 return lanes[lane]=groups;
}
export function slideStock(lane,index){
 return (lanes[lane]||make(lane))[index].boxes.map(row=>row.slice());
}
// The mouldings are hollow. Taking the nearest inscribed portion from
// each span leaves one small set of load-bearing pieces. Only those
// pieces need to move to the player. The true round edge is shared with
// odCutDamage, including hits straddling a seam and overlapping bores.
export function peelSlide(s,n,p,radius,seed,budget){
 const keep=[],lost=[],centre=p.map(x=>x*U),r2=.96*(radius*U)**2;
 const near=[],far=[],inner=[];
 for(const row of n.runs){
  let lo=0,hi=0;
  for(let j=0;j<3;j++){
   const a=row[j]-centre[j],b=centre[j]-row[j+3];
   lo+=near[j]=Math.max(0,a,b)**2;
   hi+=far[j]=Math.max(a*a,b*b);
  }
  if(lo>=r2){keep.push(row);continue;}
  if(hi<=r2){lost.push(row);continue;}
  // Reserve a couple of cells on the thin axis before sharing out the
  // remaining radius. A small rifle cut must survive lattice rounding.
  const floor=Math.min(4,(r2-lo)/3),t=(r2-lo-3*floor)/(hi-lo);
  for(let j=0;j<3;j++){
   const extent=Math.sqrt(near[j]+floor+t*(far[j]-near[j]));
   inner[j]=Math.ceil(centre[j]-extent);
   inner[j+3]=Math.floor(centre[j]+extent);
  }
  if(inner[0]>=inner[3]||inner[1]>=inner[4]||inner[2]>=inner[5])keep.push(row);
  else subtract(row,inner,keep,lost);
 }
 if(!lost.length)return 0;
 let cells=0;for(const row of lost)cells+=count(row);
 s.edit(n,keep,cells);
 s.chips.emit(lost,...p,Math.min(15,4+3*radius),seed,null,budget||Math.min(35,Math.ceil(9*radius)));
 return cells;
}
function removed(hits,x,y,z){
 for(let i=hits.length-1;i>=0;i--){
  const h=hits[i],b=h.bore;
  let a=x-h.x,c=y-h.y,d=z-h.z;
  if(b&&(b[3]||b[4]||b[5])){
   a=x-b[0];c=y-b[1];d=z-b[2];
   const l=b[3]*b[3]+b[4]*b[4]+b[5]*b[5];
   const t=Math.max(0,Math.min(1,(a*b[3]+c*b[4]+d*b[5])/Math.max(1e-12,l)));
   a-=b[3]*t;c-=b[4]*t;d-=b[5]*t;
  }
  if(a*a+c*c+d*d<.96*h.r*h.r)return true;
 }
 return false;
}
export function fitSlides(field,ids,history){
 if(!ids||ids.length!==2){field.shotSkin=null;return;}
 field.shotSkin=(hit,owner,run,x,y,z,dx,dy,dz,far)=>{
  const id=typeof owner==='number'?owner:owner.id;
  const lane=id>=ids[1]?1:0,index=id-ids[lane];
  if(!(index>=0&&index<spans))return hit;
  const {faces:rows,panels,starts}=(lanes[lane]||make(lane))[index];
  let face=-1;
  // A section can carry hundreds of triangles. A surviving run can
  // only meet faces whose original padded bounds still touch it.
  // Keep all overlapping panels in their original order at seams.
  for(let j=0;j<panels.length;j++){
   const box=panels[j];
   if(box[0]>run[3]||box[3]<run[0]||box[1]>run[4]||box[4]<run[1]||box[2]>run[5]||box[5]<run[2])continue;
   for(let i=starts[j];i<starts[j+1];i+=10){
    const ax=rows[i+3],ay=rows[i+4],az=rows[i+5],bx=rows[i+6],by=rows[i+7],bz=rows[i+8];
    const px=dy*bz-dz*by,py=dz*bx-dx*bz,pz=dx*by-dy*bx;
    const det=ax*px+ay*py+az*pz;
    if(Math.abs(det)<1e-12)continue;
    const tx=x-rows[i],ty=y-rows[i+1],tz=z-rows[i+2];
    const u=(tx*px+ty*py+tz*pz)/det;
    if(u< -1e-8||u>1+1e-8)continue;
    const qx=ty*az-tz*ay,qy=tz*ax-tx*az,qz=tx*ay-ty*ax;
    const v=(dx*qx+dy*qy+dz*qz)/det;
    if(v< -1e-8||u+v>1+1e-8)continue;
    const d=(bx*qx+by*qy+bz*qz)/det;
    if(d<hit.d-1e-8||d<0||d>=far)continue;
    const X=(x+d*dx)*U,Y=(y+d*dy)*U,Z=(z+d*dz)*U;
    if(X<run[0]-1e-7||X>run[3]+1e-7||Y<run[1]-1e-7||Y>run[4]+1e-7||Z<run[2]-1e-7||Z>run[5]+1e-7)continue;
    const hits=history?.();
    if(hits?.length&&removed(hits,x+d*dx,y+d*dy,z+d*dz))continue;
    far=d;face=i;
   }
  }
  if(face<0)return null;
  const ax=rows[face+3],ay=rows[face+4],az=rows[face+5],bx=rows[face+6],by=rows[face+7],bz=rows[face+8];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
  const inv=(nx*dx+ny*dy+nz*dz>0?-1:1)/Math.hypot(nx,ny,nz);
  return {d:far,m:rows[face+9],nx:nx*inv,ny:ny*inv,nz:nz*inv,flume:true};
 };
}
