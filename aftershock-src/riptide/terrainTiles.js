import {terrain} from './terrain.js';
import {yard} from '../port/yard.js';

// Broad boxes for the backdrop and close-fitting ones for the populated
// slopes. Use a single catch-all for triangles crossing the padded edges.
const boxes=[{x:0,z:-320,w:2048,d:1536,low:-64,top:512}];
const rows=[-832,-397,-199,-131,-95,-66,-37,-8,18,43,69,98];
const sky=[0,108,244,832],shelf=[30,75,120,186,336],coast=[62,95,137,192,336];
const bands=[];
for(let j=0;j<rows.length-1;j++){
 const edges=j<2?sky:j<5?shelf:coast;
 bands.push({base:boxes.length,edges});
 for(let i=0;i<edges.length-1;i++){
  const pad=j<2?22:3;
  const low=j<2?-15:j<3?[-16,25,53,64][i]:j<5?[-16,-5,14,41][i]:[-16,-12,-12,-16][i];
  const top=j<2?(j?174:248):j<4?[102,118,159,213][i]:j<5?[64,92,147,176][i]:[43,78,142,164][i];
  for(const sign of [-1,1])boxes.push({
   x:sign*(edges[i+1]+edges[i])/2,z:(rows[j+1]+rows[j])/2,
   w:edges[i+1]-edges[i]+2*pad,d:rows[j+1]-rows[j]+2*pad,low,top
  });
 }
}
// Draw outwards from the middle of the playable bay. Near slopes can
// fill the depth buffer before the mountain ranges behind them. The
// order stays fixed when the camera moves, including in reflections.
const order=boxes.map((t,index)=>({index,dist:index?Math.hypot(t.x,t.z-35):512})).sort((a,b)=>a.dist-b.dist);
const remap=new Uint8Array(order.length);
export const terrainTiles=order.map(({index},j)=>{remap[index]=j;return boxes[index];});

function bin(v){
 const l=2048*Math.min(v[0],v[11],v[22]),r=2048*Math.max(v[0],v[11],v[22]);
 const a=2048*Math.min(v[2],v[13],v[24]),b=2048*Math.max(v[2],v[13],v[24]);
 const x=Math.abs(l+r)*.5,z=(a+b)*.5;
 let i=0,j=0;
 while(j<bands.length-1&&z>=rows[j+1])j++;
 const {base,edges}=bands[j];
 while(i<edges.length-2&&x>=edges[i+1])i++;
 const index=base+2*i+(l+r>0?1:0),t=boxes[index];
 if(l<t.x-t.w/2||r>t.x+t.w/2||a<t.z-t.d/2||b>t.z+t.d/2)return 0;
 if(2048*Math.min(v[1],v[12],v[23])<t.low||2048*Math.max(v[1],v[12],v[23])>t.top)return 0;
 return index;
}

// The generator shares random streams and samples the same heights across
// all shores. Run it once per mesh build, routing whole triangles without
// splitting seams or changing normals, winding or material attributes.
// Hand each page back to GC as soon as its mesh has been emitted.
let pending;
function partition(){
 const groups=boxes.map(()=>Array(20));
 const v=new Float32Array(33),bits=new Uint32Array(v.buffer);
 let n=0;
 terrain(yard({vertex(x,y,z,nx,ny,nz,r,g,b,material,move){
  v[n++]=x;v[n++]=y;v[n++]=z;v[n++]=nx;v[n++]=ny;v[n++]=nz;
  v[n++]=r;v[n++]=g;v[n++]=b;v[n++]=material;v[n++]=move;
  if(n!==33)return;
  n=0;
  const tile=bin(v),bins=groups[remap[tile]],t=boxes[tile];
  // Coarse concentric bands give the same front-to-back order within
  // each draw without sorting all the triangles or keeping a second copy.
  const dx=(v[0]+v[11]+v[22])*(2048/3),dy=(v[1]+v[12]+v[23])*(2048/3)-8,dz=(v[2]+v[13]+v[24])*(2048/3)-35;
  const range=Math.sqrt(dx*dx+dy*dy+dz*dz);
  const width=tile===0?40:t.w>240?50:12;
  const shell=Math.min(bins.length-1,Math.floor(range/width));
  const group=bins[shell]??={pages:[],used:0},pages=group.pages;
  let page=pages[pages.length-1];
  // Most faces use one normal and paint across all three corners.
  // Keep those fields once. Compare the bits, including signed zero.
  let flat=true;
  for(let i=3;i<11;i++)if(bits[i]!==bits[i+11]||bits[i]!==bits[i+22]){flat=false;break;}
  const stride=flat?17:33;
  if(!page||group.used+1+stride>page.length){
   if(page)page[group.used]=0;
   page=new Float32Array(33*64);pages.push(page);group.used=0;
  }
  page[group.used++]=stride;
  if(flat){
   for(let i=0;i<11;i++)page[group.used++]=v[i];
   for(let i=11;i<=22;i+=11)for(let j=0;j<3;j++)page[group.used++]=v[i+j];
  }else{page.set(v,group.used);group.used+=33;}
 }}));
 return groups;
}
export function terrainTile(m,index){
 if(!pending?.[index])pending=partition();
 const bins=pending[index];
 pending[index]=null;
 for(const group of bins){
  if(!group)continue;
  const {pages,used}=group;
  for(let j=0;j<pages.length;j++){
   const p=pages[j],end=j===pages.length-1?used:p.length;
   for(let i=0;i<end&&p[i];){
    const stride=p[i++];
    for(let k=0;k<3;k++){
     const pos=i+(stride===33?11*k:k?8+3*k:0),a=stride===33?pos:i;
     m.vertex(p[pos],p[pos+1],p[pos+2],p[a+3],p[a+4],p[a+5],p[a+6],p[a+7],p[a+8],p[a+9],p[a+10]);
    }
    i+=stride;
   }
  }
 }
}
