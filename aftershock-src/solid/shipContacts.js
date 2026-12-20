import {bucket} from './space.js';
import {U} from './runs.js';
import {plant} from './matter.js';

// The stern and the lower decks sit outside the city solver's address
// page. Debris keeps revisiting the same few metres as it settles. Keep
// a small cache of the actual lists, with the field's revision as a fence
// across any removal, repair or insertion. No copy of a mutable span.
export function shipContacts(field){
 const previousAt=field.at,oldRay=field.ray,oldFlight=field.flight;
 const tags=new Int32Array(8192),stamps=new Float64Array(8192);
 const values=new Array(tags.length),page=field.page;
 function find(i,j,k){
  const id=bucket(i,j,k),h=Math.imul(id,-1640531527)>>>19;
  if(tags[h]===id&&stamps[h]===field.revision){
   const list=values[h];
   if(!list)return list;
   if(list.idle>=0){list.idle=0;return list;}
  }
  const list=i>=-64&&i<64&&j>=-4&&j<68&&k>=-160&&k<64?
   page.at(i+64+(k+160)*128+(j+4)*28672):page.get(id);
  tags[h]=id;stamps[h]=field.revision;values[h]=list;
  return list;
 }
 field.at=function(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const list=find(i,j,k),v=y*U;
  if(!list||v<list.lo||v>=list.hi)return null;
  const len=list.length;
  const u=x*U,w=z*U;
  if(len<=10){
   for(let r=0;r<len;r++){
    const item=list[r],a=item.a;
    if(v>=a[1]&&v<a[4]&&u>=a[0]&&u<a[3]&&w>=a[2]&&w<a[5]&&!plant(a[6]))return item;
   }
   return null;
  }
  // The shared ray index owns the masks and clears them on every edit.
  // A heavily revisited damaged metre also gets an ordered 8^3 point
  // index. It lives on the very same mask and therefore expires with it.
  const mask=list.tight;
  if(!mask||len<64)return previousAt.call(this,x,y,z);
  let grid=mask.start?mask:mask.shipCells;
  if(!grid){
   const uses=mask.probes=(mask.probes||0)+1;
   if(uses<32)return previousAt.call(this,x,y,z);
   mask.shipCells=grid=cells(list,i,j,k);
  }
  const side=grid===mask?16:8;
  const key=((x-i)*side|0)+side*(((z-k)*side|0)+side*((y-j)*side|0));
  for(let q=grid.start[key],end=grid.start[key+1];q<end;q++){
   const item=list[grid.ids[q]],a=item.a;
   if(v>=a[1]&&v<a[4]&&u>=a[0]&&u<a[3]&&w>=a[2]&&w<a[5])return item;
  }
  return null;
 };
 // A short trajectory can also be rejected by the occupied subcells.
 // Include both neighbours at boundaries. Any non-empty cell falls back
 // to the original ordered intersection test and its exact tie-breaking.
 function empty(list,i,j,k,x,y,z,u,v,w){
  if(!list||Math.min(y,v)*U>list.hi+.000001||Math.max(y,v)*U<list.lo-.000001)return true;
  const mask=list.tight;
  if(!mask)return false;
  const grid=mask.start?mask:mask.shipCells;
  if(!grid)return false;
  const n=grid===mask?16:8;
  const x0=Math.max(0,Math.floor((Math.min(x,u)-i-1e-8)*n)),x1=Math.min(n-1,Math.floor((Math.max(x,u)-i+1e-8)*n));
  const y0=Math.max(0,Math.floor((Math.min(y,v)-j-1e-8)*n)),y1=Math.min(n-1,Math.floor((Math.max(y,v)-j+1e-8)*n));
  const z0=Math.max(0,Math.floor((Math.min(z,w)-k-1e-8)*n)),z1=Math.min(n-1,Math.floor((Math.max(z,w)-k+1e-8)*n));
  for(let a=y0;a<=y1;a++)for(let b=z0;b<=z1;b++){
   const offset=n*(b+n*a);
   if(grid.start[offset+x0]!==grid.start[offset+x1+1])return false;
  }
  return true;
 }
 field.ray=function(x,y,z,dx,dy,dz,far=130,leaves=true,omit=null){
  if(!leaves&&far<=1){
   const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
   const u=x+dx*far,v=y+dy*far,w=z+dz*far;
   if(u>i+1e-8&&u<i+1-1e-8&&v>j+1e-8&&v<j+1-1e-8&&w>k+1e-8&&w<k+1-1e-8){
    const list=find(i,j,k);
    if(empty(list,i,j,k,x,y,z,u,v,w))return null;
   }
  }
  return oldRay.call(this,x,y,z,dx,dy,dz,far,leaves,omit);
 };
 field.flight=function(x,y,z,u,v,w,dy){
  if(z>=64||z< -160||y< -4||y>=68||x< -64||x>=64){
   const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
   if(u>i+1e-8&&u<i+1-1e-8&&v>j+1e-8&&v<j+1-1e-8&&w>k+1e-8&&w<k+1-1e-8){
    const list=find(i,j,k);
    if(empty(list,i,j,k,x,y,z,u,v,w))return null;
   }
   return undefined;
  }
  return oldFlight.call(this,x,y,z,u,v,w,dy);
 };
}
function cells(list,i,j,k){
 const n=list.length,start=new Uint32Array(513),spans=new Uint8Array(n*6);
 const pitch=U/8;
 for(let t=0;t<n;t++){
  const a=list[t].a,r=t*6;
  if(plant(a[6])){spans[r]=255;continue;}
  const x0=spans[r]=Math.max(0,Math.floor((a[0]-i*U)/pitch)),x1=spans[r+3]=Math.min(7,Math.ceil((a[3]-i*U)/pitch)-1);
  const y0=spans[r+1]=Math.max(0,Math.floor((a[1]-j*U)/pitch)),y1=spans[r+4]=Math.min(7,Math.ceil((a[4]-j*U)/pitch)-1);
  const z0=spans[r+2]=Math.max(0,Math.floor((a[2]-k*U)/pitch)),z1=spans[r+5]=Math.min(7,Math.ceil((a[5]-k*U)/pitch)-1);
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
   const b=y*64+z*8;
   for(let x=b+x0;x<=b+x1;x++)start[x]++;
  }
 }
 let total=0;
 for(let t=0;t<513;t++){total+=start[t];start[t]=total;}
 const ids=new Uint16Array(total);
 for(let t=n-1;t>=0;t--){
  const r=6*t;if(spans[r]===255)continue;
  for(let y=spans[r+1];y<=spans[r+4];y++)for(let z=spans[r+2];z<=spans[r+5];z++){
   const b=y*64+z*8;
   for(let x=b+spans[r];x<=b+spans[r+3];x++)ids[--start[x]]=t;
  }
 }
 return {start,ids};
}
