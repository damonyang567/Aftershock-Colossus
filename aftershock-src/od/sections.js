import {hullCapacity} from '../outbreak/hull.js';
import {faceWords,facesWGSL} from './cutFaces.js';
import {madeOf} from './sorting.js';
// Per-device drawing cache only. The authoritative impacts stay on the ship.
export const local=true;

// 8 m cells in ship-local space. Clamp the fringe instead of dropping it:
// the stern, tower and any overhanging geometry must still take damage.
// Two uints cover the first 40 impacts. The next 24 bits flag locally
// populated extension pages, so undamaged areas never scan the archive.
const nx=12, ny=12, nz=48, plane=nx*nz, cells=plane*ny;
// Each cold page owns 32 hits. Its cell masks and records are contiguous,
// so a new mark never makes the driver upload untouched future pages.
const hotWords=cells*2,pageWords=cells+32*4;
// Drill axes follow the last page without moving any existing record.
// Only a changed drill needs the second, small upload.
export const axisStart=hotWords+15*pageWords;
// The grand carries a short list of references into the same impact
// history. Store its displacement at contact, never a second blast.
const axisSpan=hullCapacity*4;
export const pianoStart=hotWords+24*pageWords+axisSpan;
const shifts=new Array(hullCapacity);
let pianoCount=0;
export function pianoHits(){return pianoCount;}
export const berthStart=pianoStart+hullCapacity*2;
const lifts=new Uint16Array(hullCapacity);
let craft=0;
export function berthHits(){return craft;}
export const faceStart=berthStart+hullCapacity*2;
// Project each shot onto three 25 cm rulers. Each ruler repeats every
// 8 m, so positions beyond the grid and opposite cell edges still work.
// Each pair stores the hot masks (including page flags) or two cold pages.
const bands=32,strip=bands*3*2,stripStart=faceStart+faceWords;
export const hitGrid=new Uint32Array(stripStart+strip*13);
export const faceGrid=hitGrid.subarray(faceStart,stripStart);
function projectBand(start,lo,hi,bit){
 const a=Math.floor(lo*4),b=Math.min(a+bands-1,Math.floor(hi*4));
 for(let k=a;k<=b;k++)hitGrid[start+2*(k&31)]|=bit;
}
function projectHit(hit,i,page,bit){
 const b=hit.bore,r=Math.abs(hit.r)*1.087+.002;
 for(let axis=0;axis<3;axis++){
  const start=stripStart+axis*bands*2;
  const a=b?b[axis]:axis===0?hit.x:axis===1?hit.y:hit.z;
  const end=b?a+b[axis+3]:a;
  const lo=Math.min(a,end)-r,hi=Math.max(a,end)+r;
  if(i<40)projectBand(start+(i>>5),lo,hi,bit);
  else{
   projectBand(start+1,lo,hi,1<<(8+page));
   projectBand(start+strip*(1+(page>>1))+(page&1),lo,hi,bit);
  }
 }
}
const bores=new Array(hullCapacity);
let axes=0;
export function axisWords(){return prior>520?0:axes;}
export function sameBore(a,b){
 return a===b||!!(a&&b&&a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]&&
  a[3]===b[3]&&a[4]===b[4]&&a[5]===b[5]);
}
// A conservative broad phase around both round end caps. The shader
// tests the actual capsule, so no extra faces disappear along its sides.
export function envelope(h){
 const b=h.bore;
 if(!b)return h;
 return {x:b[0]+b[3]*.5,y:b[1]+b[4]*.5,z:b[2]+b[5]*.5,
  r:Math.abs(h.r)+.5*Math.hypot(b[3],b[4],b[5])};
}
export function storeHit(out,at,h){
 const b=h.bore;
 out[at]=b?b[0]:h.x;out[at+1]=b?b[1]:h.y;out[at+2]=b?b[2]:h.z;
 out[at+3]=b?-h.r*h.r:h.r*h.r;
}
const archive=new Float32Array(hitGrid.buffer);
const cached=new Float64Array(hullCapacity*4);
let prior=0,gridOwner=null;
function matches(h,i){
 const j=i*4;
 return h.x===cached[j]&&h.y===cached[j+1]&&h.z===cached[j+2]&&h.r===cached[j+3]&&(h.berths||0)===lifts[i]&&h.piano===shifts[i]&&sameBore(h.bore,bores[i]);
}
let appendedAt=0,lowCell=0,highCell=0,stripDirty=false;
function pageStart(page){
 return hotWords+page*pageWords+(page>=15?axisSpan:0);
}
export function hitUploadWords(){
 const pages=Math.ceil(Math.max(0,prior-40)/32);
 return hotWords+pages*pageWords+(pages>15?axisSpan:0);
}
function cell(v,offset,size){
 return Math.max(0,Math.min(size-1,Math.floor((v+offset)*.125)));
}
export function updateHits(hits,partial=false){
 // A room can hot-reload this storage while keeping the old simulation.
 if(gridOwner!==hitGrid){gridOwner=hitGrid;prior=pianoCount=craft=0;}
 const count=Math.min(hits?.length||0,hullCapacity);
 // The simulation can replace or shift the list without changing its length.
 let rebuild=count<prior;
 for(let i=0;!rebuild&&i<prior;i++)rebuild=!matches(hits[i],i);
 if(!rebuild&&count===prior)return false;
 if(rebuild){hitGrid.fill(0,0,hotWords);hitGrid.fill(0,stripStart);pianoCount=craft=0;}
 const first=rebuild?0:prior;
 appendedAt=partial?first:0;
 if(appendedAt){lowCell=cells;highCell=0;}
 prior=count;axes=0;stripDirty=true;
 for(let i=first;i<count;i++){
  const hit=hits[i],j=i*4,b=hit.bore,h=envelope(hit);
  cached[j]=hit.x;cached[j+1]=hit.y;cached[j+2]=hit.z;cached[j+3]=hit.r;bores[i]=b;
  shifts[i]=hit.piano;
  lifts[i]=hit.berths||0;
  if(hit.berths){
   const k=berthStart+2*craft++;
   hitGrid[k]=i;hitGrid[k+1]=hit.berths;
  }
  if(hit.piano!=null){
   const at=pianoStart+2*pianoCount++;
   hitGrid[at]=i;archive[at+1]=hit.piano;
  }
  if(b){
   const k=axisStart+j;
   archive[k]=b[3];archive[k+1]=b[4];archive[k+2]=b[5];
   archive[k+3]=1/Math.max(1e-12,b[3]*b[3]+b[4]*b[4]+b[5]*b[5]);
   axes=j+4;
  }
  // Include the scorch ring and a small guard against float rounding.
  const r=Math.abs(h.r)*1.087+.002;
  const x0=cell(h.x-r,48,nx),x1=cell(h.x+r,48,nx);
  const y0=cell(h.y-r,16,ny),y1=cell(h.y+r,16,ny);
  const z0=cell(h.z-r,192,nz),z1=cell(h.z+r,192,nz);
  // Bound the changed rows once per new hit, outside the cell loops.
  if(appendedAt){
   lowCell=Math.min(lowCell,y0*plane+z0*nx+x0);
   highCell=Math.max(highCell,y1*plane+z1*nx+x1+1);
  }
  const extra=i-40,page=extra>>5,base=pageStart(page);
  if(extra>=0){
   // Reuse only freshly cleared masks after a reset, shrink or room change.
   if((extra&31)===0)hitGrid.fill(0,base,base+cells);
   const at=base+cells+(extra&31)*4;
   storeHit(archive,at,hit);
  }
  const bit=1<<((extra>=0?extra:i)&31);
  projectHit(hit,i,page,bit);
  // Clip the blast centre to the grid before measuring box distances.
  // This still covers the outer cells when a hit lands beyond the hull,
  // while rejecting the empty corners of a blast's bounding box.
  const px=Math.max(0,Math.min(96,h.x+48)),py=Math.max(0,Math.min(96,h.y+16));
  const pz=Math.max(0,Math.min(384,h.z+192)),r2=r*r;
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
   const dy=Math.max(0,py-(y+1)*8,y*8-py);
   const dz=Math.max(0,pz-(z+1)*8,z*8-pz);
   const left=r2-dy*dy-dz*dz;
   if(left<0)continue;
   const start=y*plane+z*nx;
   for(let x=x0;x<=x1;x++){
    const dx=Math.max(0,px-(x+1)*8,x*8-px);
    if(dx*dx>left)continue;
    const slot=start+x;
    if(extra<0)hitGrid[slot*2+(i>>5)]|=bit;
    else{
     hitGrid[slot*2+1]|=1<<(8+page);
     hitGrid[base+slot]|=bit;
    }
   }
  }
 }
 return true;
}

// Ordinary rooms, initial loads and replacement histories keep the original
// contiguous upload. Appending in Zombies never resends completed pages.
export function uploadHits(hits,zombies){
 const changedHits=updateHits(hits,zombies);
 // The same history can survive a screen or mode change.
 if(zombies&&stripDirty&&prior>=8){
  gpu.writeBuffer(hitGrid,stripStart,strip*(1+Math.ceil(Math.max(0,prior-40)/64)));
  stripDirty=false;
 }
 if(!changedHits)return;
 if(berthHits())gpu.writeBuffer(hitGrid,berthStart,2*berthHits());
 if(pianoHits())gpu.writeBuffer(hitGrid,pianoStart,pianoHits()*2);
 if(!appendedAt){
  gpu.writeBuffer(hitGrid,0,hitUploadWords());
  if(axisWords())gpu.writeBuffer(hitGrid,axisStart,axisWords());
  return;
 }
 const changed=highCell-lowCell;
 gpu.writeBuffer(hitGrid,2*lowCell,2*changed);
 let sendAxes=axes>0;
 if(prior>40){
  const extra=Math.max(0,appendedAt-40),base=pageStart(extra>>5),used=extra&31;
  // The first partial page retains its old masks. New pages have been
  // cleared and must publish all their masks, even the now-empty rows.
  if(used)gpu.writeBuffer(hitGrid,base+lowCell,changed);
  const start=used?base+cells+used*4:base;
  const end=hitUploadWords()-((40-prior)&31)*4;
  gpu.writeBuffer(hitGrid,start,end-start);
  if(start<axisStart&&end>axisStart)sendAxes=false;
 }
 if(sendAxes)gpu.writeBuffer(hitGrid,axisStart+4*appendedAt,axes-4*appendedAt);
}

// Larger faces form the depth shell before small furnishings and fittings.
// Within each pass draw from the upper deck down in coherent 8 m batches.
// Use integer views throughout the permutation to preserve all packed bits.
export function partition(data,count,info,ordered=data,orderedInfo=info,keyFor=new Uint16Array(count)){
 const source=new Uint32Array(data.buffer,data.byteOffset,count*12);
 // Give moving groups separate runs by tag. A single travelling jet ski
 // or flying shard would otherwise force all 31 neighbouring faces on.
 // So do the surfaces of each draw of plating.js, or most runs would be
 // drawn by two of them.
 const stride=cells+32,bins=stride*6;
 const offsets=new Uint32Array(bins+1);
 for(let i=0,j=0;i<count;i++,j+=12){
  const x=data[j],y=data[j+1],z=data[j+2];
  const ax=data[j+4]-x,ay=data[j+5]-y,az=data[j+6]-z;
  const bx=data[j+8]-x,by=data[j+9]-y,bz=data[j+10]-z;
  const cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;
  const big=cx*cx+cy*cy+cz*cz>=9;
  const tag=(source[j+3]>>>16)&31;
  const made=madeOf(tag,source[j+3]>>>21);
  let key=(big?0:stride*3)+(made===1?0:made===4?stride*2:stride);
  if(0x1fa17f10&(1<<tag))key+=cells+tag;
  else{
   const ix=cell(x+(ax+bx)/3,48,nx),iy=cell(y+(ay+by)/3,16,ny),iz=cell(z+(az+bz)/3,192,nz);
   key+=(ny-1-iy)*plane+iz*nx+ix;
  }
  keyFor[i]=key;offsets[key+1]++;
 }
 for(let i=1;i<offsets.length;i++)offsets[i]+=offsets[i-1];
 // Scatter straight into the upload buffers. Only in-place callers need
 // a scratch copy to protect source triangles still waiting for their bin.
 const words=new Uint32Array(ordered.buffer,ordered.byteOffset,count*12);
 const tmp=ordered.buffer===data.buffer?source.slice():source,next=offsets.slice();
 for(let i=0;i<count;i++){
  const a=i*12,b=next[keyFor[i]]++*12;
  words[b]=tmp[a];words[b+1]=tmp[a+1];words[b+2]=tmp[a+2];words[b+3]=tmp[a+3];
  words[b+4]=tmp[a+4];words[b+5]=tmp[a+5];words[b+6]=tmp[a+6];words[b+7]=tmp[a+7];
  words[b+8]=tmp[a+8];words[b+9]=tmp[a+9];words[b+10]=tmp[a+10];words[b+11]=tmp[a+11];
 }
 if(info){
  next.set(offsets);
  let normals=info;
  if(orderedInfo.buffer===info.buffer){
   // Reuse the triangle scratch space when sorting both arrays in place.
   normals=tmp===source?new Uint32Array(count*3):tmp;
   normals.set(info.subarray(0,count*3));
  }
  for(let i=0;i<count;i++){
   const a=i*3,b=next[keyFor[i]]++*3;
   orderedInfo[b]=normals[a];orderedInfo[b+1]=normals[a+1];orderedInfo[b+2]=normals[a+2];
  }
 }
 return offsets;
}

export const sectionWGSL=`
var<storage,read> odHitGrid:array<vec2u>;
${facesWGSL(faceStart)}
// Negative squared radius marks a drill. Find the nearest point on its
// finite axis and use the same edge shading as every other impact.
fn odProjection(p:vec3f,hit:vec4f,i:u32)->vec4f{
 if(hit.w>=0.){return hit;}
 let k=59712u+i*2u;
 let axis=bitcast<vec4f>(vec4u(odHitGrid[k],odHitGrid[k+1u]));
 let t=clamp(dot(p-hit.xyz,axis.xyz)*axis.w,0.,1.);
 return vec4f(hit.xyz+t*axis.xyz,-hit.w);
}
fn odTooth(p:vec3f)->f32{
 let cell=floor(p*vec3f(11.4,13.2,10.7));
 var seed=fract(cell*vec3f(.1031,.11369,.13787));
 seed+=dot(seed,seed.yzx+19.19);
 return fract((seed.x+seed.y)*seed.z);
}
fn odBurnEdge(tooth:f32,q:f32,core:f32)->f32{
 let u=(q-core)/(1.18-core);
 let ash=smoothstep(.08,.96,u+.35*(tooth-.5));
 let torn=(1.-smoothstep(.01,.116,u))*(.24+.76*tooth);
 return clamp(.14+.82*ash+.069*tooth+.43*torn,.1,1.);
}
// Mark i. Forty ride in the frame. The others lie in pages of 32, each
// behind its 3,456 cell pairs, two pairs a mark.
fn odMark(i:u32)->vec4f{
 if(i<40u){return odFrames[4u+i];}
 let page=(i-40u)>>5u;
 let k=6912u+page*3520u+3456u+((i-40u)&31u)*2u+select(0u,${axisSpan/2}u,page>=15u);
 return bitcast<vec4f>(vec4u(odHitGrid[k],odHitGrid[k+1u]));
}
fn odBandMask(b:vec3u,k:u32)->vec2u{
 return odHitGrid[k+b.x]&odHitGrid[k+32u+b.y]&odHitGrid[k+64u+b.z];
}
// What a surface lost to every shot: below zero it is gone, under one it
// is burned. A fixture that moves carries a list of its own marks, with
// its offset at impact. The ship finds hers by the cell she is hit in.
// One loop asks for both and holds no work that a mark does not need:
// with more of it a phone's driver refuses the whole program.
fn odCutDamage(origin:vec3f,tag:u32,deck:bool,shipPart:bool)->f32{
 if(odFrames[3].z<.5){return 1.;}
 let moving=tag==6u||(tag>=10u&&tag<=12u);
 let detailed=odFrames[47].z>.5&&odFrames[3].z>=8.;
 var band=vec3u(0u);var slot=0u;var face=0;var bits=0u;var rest=0u;var first=0u;
 if(moving){
  rest=u32(select(odFrames[44].z,odFrames[47].x,tag==6u));
 }else{
  let grid=vec3u(clamp((origin+vec3f(48.,16.,192.))*.125,vec3f(0.),vec3f(11.,11.,47.)));
  slot=grid.y*576u+grid.z*12u+grid.x;
  let mask=odHitGrid[slot];
  if((mask.x|mask.y)==0u){
   if(!shipPart||odFrames[47].y<.5||(!deck&&(origin.y<5.03||origin.y>6.51))){return 1.;}
   if((odFaceWord(6912u+(slot>>5u))&(1u<<(slot&31u)))==0u){return 1.;}
  }
  if(shipPart&&odFrames[47].y>.5&&(deck||(origin.y>5.03&&origin.y<6.51&&origin.z>40.&&origin.z<87.))){
   face=odFaceAt(origin,slot,deck);
   if(face<0){return -1.;}
  }
  bits=mask.x;rest=mask.y;
  if(detailed&&(bits|rest)!=0u){
   band=vec3u(vec3i(floor(origin*4.)))&vec3u(31u);
   let fine=odBandMask(band,${stripStart/2}u);
   bits&=fine.x;rest&=fine.y;
  }
 }
 let tooth=odTooth(origin);
 var scorch=1.;
 loop{
  var p=origin;var i=0u;
  if(moving){
   if(first==rest){break;}
   var mark:vec2u;
   if(tag==6u){
    mark=odHitGrid[${pianoStart/2}u+first];
    p.x+=bitcast<f32>(mark.y);
   }else{
    mark=odHitGrid[${berthStart/2}u+first];
    let lift=(mark.y>>((tag-10u)*5u))&31u;
    if(lift==0u){first++;continue;}
    p.y+=(f32(lift)-12.)*.0125;
   }
   i=mark.x;first++;
  }else{
   if(bits==0u){
    if(rest==0u){break;}
    if((rest&255u)!=0u){bits=rest&255u;rest&=0xffffff00u;first=32u;}
    else{
     let page=firstTrailingBit(rest)-8u;
     let pair=odHitGrid[6912u+page*3520u+select(0u,${axisSpan/2}u,page>=15u)+(slot>>1u)];
     bits=select(pair.x,pair.y,(slot&1u)!=0u);
     if(detailed){
      let fine=odBandMask(band,${(stripStart+strip)/2}u+(page>>1u)*96u);
      bits&=fine[page&1u];
     }
     rest&=rest-1u;first=40u+32u*page;
     continue;
    }
   }
   i=first+firstTrailingBit(bits);bits&=bits-1u;
  }
  let h=odProjection(p,odMark(i),i);
  let d=p-h.xyz;let q=dot(d,d)/h.w;
  let core=select(.96,.798,deck&&abs(h.w-9.150625)<.001);
  if(q<core&&face==0){return -1.;}
  if(q<1.18){scorch=min(scorch,odBurnEdge(tooth,q,core));}
 }
 return scorch;
}
fn odDamage(p:vec3f)->f32{return odCutDamage(p,0u,false,false);}
`;
