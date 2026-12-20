// Draw the same fixed material that supports the player. Use original
// construction IDs, not hit indices. Overlaps, bores and a rolling hit
// history can all describe the same plate. A reset replaces its packet.
import {decodeRun,writeRun,U} from '../solid/runs.js';
export const local=true;
const cells=6912,descriptors=cells+cells/32;
// One bit per cell keeps empty areas cheap after the hit list rolls over.
const affected=new Uint32Array(cells/32);
export const faceWords=262144;
let stock=[],revision=-1,owner=null,maskStart=0;
const damaged=[];
export let faceRevision=0;
export function clearFaces(){
 if(revision<0)return;
 for(const q of stock){q.packet=null;q.mask=null;}
 damaged.length=0;faceRevision++;
 revision=-1;owner=null;
 scratch=new Uint32Array(0);
}
// A horizontal blocker must stay retired while a real hole remains,
// even if all 512 retained impacts are now elsewhere.
export function piercedFloor(w){
 for(const {a,car} of damaged){
  if(car||Math.min(Math.abs(w.a*U-a[1]),Math.abs(w.a*U-a[4]))>3.2)continue;
  if(a[0]<w.h*U&&a[3]>w.b*U&&a[2]<w.r*U&&a[5]>w.l*U)return true;
 }
 return false;
}
export function prepareFaces(shipStock){
 const next=[];
 let id=0;
 shipStock((a,tag,car,profile)=>{
  if(!a){id++;return;} // The grand has one multipart body and its own damage.
  const w=a[3]-a[0],h=a[4]-a[1],d=a[5]-a[2];
  // Broad walkable plates, treads and the parked cars. Exclude glazing,
  // railings and tall fittings whose visible shape is not a slab.
  if(car||((a[6]===9||a[6]===11)&&h<=.85*U&&w*d>=.6*U*U&&Math.min(w,d)>=.18*U)){
   const plate={id,a,car,packet:null,mask:null};
   // A curved floor never fills its rectangular bounds, even before a
   // shot. Compare the packed spans so an unrelated hit costs no mask.
   if(profile){
    plate.intact=new Uint32Array(profile.length*4);
    for(let j=0;j<profile.length;j++)writeRun(plate.intact,j*4,profile[j]);
   }
   next.push(plate);
  }
  id++;
 });
 installFaces(next);
 return next;
}
export function installFaces(list){
 clearFaces();stock=list;
}

// 2.5 cm samples, with independent top and underside coverage. A car
// gets a full 3D mask. Uniform 32 x 32 tiles occupy just a single word,
// so even the 47 metre garage needs detail only around the cut edges.
let scratch=new Uint32Array(0);
function raster(a,raw,car,intact){
 const nx=Math.ceil((a[3]-a[0])/2),nz=Math.ceil((a[5]-a[2])/2);
 const sx=Math.ceil(nx/32),sz=Math.ceil(nz/32),layers=car?Math.ceil((a[4]-a[1])/2):2;
 const tiles=sx*sz*layers,rows=tiles*32;
 if(!raw)return new Uint32Array(0);
 if(intact&&raw.length===intact.length&&intact.every((v,j)=>v===raw[j]))return null;
 if(raw.length===4&&decodeRun(raw,0).every((x,i)=>x===a[i]))return null;
 if(rows>scratch.length)scratch=new Uint32Array(rows);
 else scratch.fill(0,0,rows);
 const index=new Uint32Array(tiles);
 const from=(v,i)=>Math.ceil((v-a[i])*.5-(v===a[i+3]?0:.5));
 for(let k=0;k<raw.length;k+=4){
  const b=decodeRun(raw,k);
  const x0=from(b[0],0),x1=from(b[3],0),z0=from(b[2],2),z1=from(b[5],2);
  if(x0>=x1||z0>=z1)continue;
  // Walkable material within 4 cm of the finish still bears weight.
  const y0=car?from(b[1],1):b[1]<=a[1]+3?0:1;
  const y1=car?from(b[4],1):b[4]>=a[4]-3?2:1;
  for(let y=y0;y<y1;y++)for(let x=x0>>5;x<=(x1-1)>>5;x++){
   const bits=(-1<<Math.max(0,x0-32*x))&(-1>>>Math.max(0,32*(x+1)-x1));
   const base=(y*sx+x)*sz*32;
   const start=base+z0,end=base+z1;
   if(bits===-1&&z1-z0>=64&&start>=0&&end<=rows){
    // Entire tiles can only stay full as more runs are combined.
    // Record them directly and paint the two partial ends as before.
    const lo=(start+31)&~31,hi=end&~31;
    index.fill(1,lo>>5,hi>>5);
    if(start!==lo)scratch.fill(-1,start,lo);
    if(end!==hi)scratch.fill(-1,hi,end);
   }else for(let z=start;z<end;z++)scratch[z]|=bits;
  }
 }
 // Ignore padding beyond the stock edge when testing a tile for fullness.
 let mixed=0;
 for(let i=0;i<tiles;i++){
  if(index[i])continue;
  const x=Math.floor(i/sz)%sx,z=i%sz;
  const end=i*32+Math.min(32,nz-z*32);
  const full=0xffffffff>>>Math.max(0,(x+1)*32-nx);
  let any=0,all=full;
  for(let j=i*32;j<end;j++){any|=scratch[j];all&=scratch[j];}
  if((all>>>0)===full)index[i]=1;
  else if(any)index[i]=tiles+32*mixed++;
 }
 const mask=new Uint32Array(tiles+32*mixed);
 mask.set(index);
 for(let i=0;i<tiles;i++)if(index[i]>1)mask.set(scratch.subarray(i*32,i*32+32),index[i]);
 return mask;
}

const cell=(v,b,n)=>Math.min(n-1,Math.max(0,Math.floor((v/U+b)/8)));
const pair=(x,y)=>(x+32768)|((y+32768)<<16);
// One immutable directory for the whole ship. Include intact neighbours:
// the nominal blast sphere may cross a seam where no material was lost.
// Each cell links to four-word descriptors, one per original solid.
function directory(out){
 out.fill(0,0,cells);
 let end=descriptors+stock.length*4;
 for(let j=0;j<stock.length;j++){
  const {a}=stock[j],at=descriptors+j*4;
  const slots=stock[j].slots=[];
  out[at]=pair(a[0],a[3]);out[at+1]=pair(a[2],a[5]);out[at+2]=pair(a[1],a[4]);
  const lip=stock[j].car?16:0;
  const x0=cell(a[0]-lip,48,12),x1=cell(a[3]+lip,48,12);
  const y0=cell(a[1]-4,16,12),y1=cell(a[4]+4+lip,16,12);
  const z0=cell(a[2]-lip,192,48),z1=cell(a[5]+lip,192,48);
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const slot=y*576+z*12+x;
   slots.push(slot);
   out[end]=out[slot];out[end+1]=at;out[slot]=end;end+=2;
  }
 }
 return end;
}
export function updateFaces(grid,out,upload){
 if(!grid.parts.size){clearFaces();return false;}
 if(owner===out&&revision===grid.revision)return true;
 const first=owner!==out;
 if(first)maskStart=directory(out);
 revision=grid.revision;owner=out;
 let end=maskStart,lo=out.length,hi=0,head=out.length,tail=0;
 damaged.length=0;affected.fill(0);
 for(let j=0;j<stock.length;j++){
  const q=stock[j],raw=grid.parts.get(q.id)?.raw;
  const fresh=first||q.packet!==raw;
  if(fresh){q.packet=raw;q.mask=raster(q.a,raw,q.car,q.intact);}
  const mask=q.mask,k=descriptors+4*j+3;
  // 0 means a full rectangle, 1 removed, 2 skips to analytic damage.
  // Never let the empty part of a curved floor's bounding box fill a
  // real hole in an adjacent crossing. Only a cut profile needs tiles.
  let address=q.intact?2:0;
  if(mask){
   if(end+mask.length>out.length)address=2;
   else{
    damaged.push(q);
    for(const slot of q.slots)affected[slot>>5]|=1<<(slot&31);
    address=mask.length?end:1;
    if(fresh||(out[k]&0x7fffffff)!==address){
     out.set(mask,end);lo=Math.min(lo,end);hi=end+mask.length;
    }
    end+=mask.length;
   }
  }
  const word=(address|(q.car?0x80000000:0))>>>0;
  if(first||out[k]!==word){
   out[k]=word;head=Math.min(head,k-1);tail=k+1;
  }
 }
 for(let j=0;j<affected.length;j++){
  const k=cells+j;
  if(out[k]!==affected[j]){
   out[k]=affected[j];head=Math.min(head,k&~1);tail=Math.max(tail,(k|1)+1);
  }
 }
 if(first||head<tail||lo<hi)faceRevision++;
 if(first)upload(0,(end+1)&~1);
 else{
  if(head<tail)upload(head,tail-head);
  if(lo<hi)upload(lo&~1,((hi+1)&~1)-(lo&~1));
 }
 return true;
}

export function facesWGSL(start){
 return `
fn odFaceWord(i:u32)->u32{
 let pair=odHitGrid[${start/2}u+(i>>1u)];
 return pair[i&1u];
}
fn odFaceRange(i:u32)->vec2f{
 let v=odFaceWord(i);
 return vec2f(vec2u(v&65535u,v>>16u))-32768.;
}
// Unknown, open or supported. Test every overlapping plate at a joint.
fn odFaceAt(p:vec3f,slot:u32,deck:bool)->i32{
 var link=odFaceWord(slot);
 var found=0;
 let q=p*80.;
 while(link!=0u){
  let i=odFaceWord(link+1u);
  link=odFaceWord(link);
  let record=odFaceWord(i+3u);
  let car=(record>>31u)!=0u;
  let base=record&0x7fffffffu;
  if(base==2u){continue;}
  let y=odFaceRange(i+2u);
  if(car){
   if(q.y<y.x+3.||q.y>y.y+16.){continue;}
  }else if(!deck||min(abs(q.y-y.x),abs(q.y-y.y))>3.2){continue;}
  let x=odFaceRange(i);let z=odFaceRange(i+1u);
  let lo=vec2f(x.x,z.x);let hi=vec2f(x.y,z.y);
  // Wheel rims and roof crests project beyond the collision box.
  // Bind those fragments to its nearest edge so they leave with it.
  let lip=select(0.,16.,car);
  if(any(q.xz<lo-lip)||any(q.xz>=hi+lip)){continue;}
  if(base==0u){return 1;}
  found=-1;
  if(base==1u){continue;}
  let size=vec2u(ceil((hi-lo)/64.));
  let pt=vec2u(clamp(q.xz-lo,vec2f(0.),hi-lo-.001)*.5);
  var layer=select(0u,1u,q.y>(y.x+y.y)*.5);
  if(car){layer=u32(clamp((q.y-y.x)*.5,0.,ceil((y.y-y.x)*.5)-1.));}
  let tile=odFaceWord(base+(layer*size.x+(pt.x>>5u))*size.y+(pt.y>>5u));
  if(tile==1u){return 1;}
  if(tile>1u&&(odFaceWord(base+tile+(pt.y&31u))&(1u<<(pt.x&31u)))!=0u){return 1;}
 }
 return found;
}
`;
}
