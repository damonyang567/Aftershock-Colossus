// Resolve a fragment in the original building, before its rigid transform.
// Each 8 m cell indexes exact wall runs and deck rectangles. Unlike a colour
// picked at the landing point, this works after a block rolls or splits.
// This table is read only. No extra surfaces, colliders or solver attributes.
import {features,CELLS,GRID} from './records.mjs';
import {baseY,ceilingY,useOf} from './spaces.mjs';
import {floorTint} from './roomArt.mjs';
import {profile} from './architecture.mjs';
import {chapelPaint} from './chapel.mjs';
import {stadiumPaint} from './venues.mjs';

// These two have custom models in place of the normal wall/roof mesh.
export function originalPaint(f){
  if(f.id==='492')return chapelPaint;
  if(f.id==='369')return stadiumPaint;
  const [wall,,,roof]=profile(f);
  return {wall,roof};
}

const tile=8*CELLS,width=GRID[0]*CELLS/tile,height=GRID[1]*CELLS/tile;
const xIndex=cell=>Math.max(0,Math.min(width-1,Math.floor(cell/tile)+width/2));
const zIndex=cell=>Math.max(0,Math.min(height-1,Math.floor(cell/tile)+height/2));
const pair=(x,z)=>(x+32768)|((z+32768)<<16);
const row=512;
export function buildFinishes(){
  const N=width*height,slots=new Array(N);
  const records=[];
  const address=()=>N+records.length/4;
  function index(r,step,meta){
    const wall=step===5;
    for(let i=0;i<r.length;i+=step){
      const x=r[i],z=r[i+1],X=r[i+2],Z=r[i+3];
      if(x>=X||z>=Z)continue;
      const low=pair(x,z),high=pair(X,Z);
      // A vertical surface can lie exactly on a grid boundary.
      for(let a=xIndex(x-1);a<=xIndex(X+1);a++)
        for(let b=zIndex(z-1);b<=zIndex(Z+1);b++){
          const k=b*width+a;
          const bucket=slots[k]??={decks:[],walls:[]};
          const target=wall?bucket.walls:bucket.decks;
          target.push(low,high,meta,wall?r[i+4]:0);
        }
    }
  }
  for(const f of features){
    if(f.collar)continue; // Separate monuments have their own stone/bronze materials.
    const {wall,roof,upper=0,split=0}=originalPaint(f),meta=address();
    const bottom=Math.round(f.low*CELLS),cap=Math.round((f.top+f.height)*CELLS);
    // Two shared headers, followed by one finish per physical floor.
    // The high byte of the upper roof colour gives its rise in decimetres.
    records.push(roof,wall,pair(bottom,cap),f.floors,
      Math.round(f.top*CELLS)+32768,Math.round(f.rise*CELLS*256),Math.ceil((f.ridge+1)*CELLS),upper|(Math.round(split*10)<<24));
    for(let j=0;j<f.floors;j++){
       records.push(Math.round(baseY(f,j)*CELLS)+32768,
                    Math.round(ceilingY(f,j)*CELLS)+32768,floorTint(useOf(f,j)),0xe6e3d9);
    }
    index(f.bars,4,meta);
    index(f.walls,5,meta);
  }
  const starts=new Uint32Array(N*4);
  for(let k=0;k<N;k++){
    if(!slots[k])continue;
    const {decks,walls}=slots[k];
    starts.set([address(),decks.length/4,address()+decks.length/4,walls.length/4],k*4);
    records.push(...decks,...walls);
  }
  const rows=Math.ceil(address()/row),data=new Uint32Array(row*rows*4);
  data.set(starts);data.set(records,4*N);
  return {data,width:row,height:rows,gridWidth:width,gridHeight:height,tile};
}
export function uploadFinishes(device,res){
  const {data,width,height}=buildFinishes();
  const texture=device.createTexture({label:'SYSU / intact colours in original coordinates',
     size:[width,height],format:'rgba32uint',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});
  device.queue.writeTexture({texture},data,{bytesPerRow:width*16},[width,height]);
  res.views[34]=texture.createView();
  return texture;
}

// One uint texel per record. The 8 m index narrows the search, but it
// never rounds the actual face out to the nearest square on the map.
export const finishLookup=/*wgsl*/`
@group(2) @binding(34) var campusFinishMap:texture_2d<u32>;
fn campusRecord(k:u32)->vec4u{
 return textureLoad(campusFinishMap,vec2i(i32(k%${row}u),i32(k/${row}u)),0);
}
fn campusPair(a:u32)->vec2f{
 return vec2f(vec2u(a&65535u,a>>16u))-vec2f(32768.);
}
fn campusDye(c:u32,kind:f32)->vec4f{
 let a=vec3f(f32((c>>16u)&255u),f32((c>>8u)&255u),f32(c&255u))/255.;
 return vec4f(a*a,kind);
}
fn campusOriginal(mp:vec3f,axis:u32,mat:u32)->vec4f{
 let roof=mat==35u||mat==36u;
 let deck=axis==1u&&(mat==6u||mat==45u);
 let wall=axis!=1u&&(mat==7u||mat==27u||mat==25u);
 if(!(roof||deck||wall)){return vec4f(0.);}
 let p=mp*80.;
 let cell=clamp(vec2i(floor(p.xz/f32(${tile})))+vec2i(${width/2},${height/2}),
                 vec2i(0),vec2i(${width-1},${height-1}));
 let h=campusRecord(u32(cell.y*${width}+cell.x));
 let run=select(h.xy,h.zw,wall);
 // Allow a fraction of one 2.5 cm lattice cell for GPU interpolation.
 let eps=.092;
 for(var i=0u;i<run.y;i++){
   let box=campusRecord(run.x+i);
   let lo=campusPair(box.x);let hi=campusPair(box.y);
   if(any(p.xz<lo-eps)||any(p.xz>hi+eps)){continue;}
   let data=campusRecord(box.z);let span=campusPair(data.z);
   if(roof){
     if(p.y+eps<span.y){continue;}
     let d=campusRecord(box.z+1u);
     if(p.y<=span.y+f32(d.z)+eps){
       let above=d.w!=0u&&p.y-span.y>f32(d.w>>24u)*4.;
       return campusDye(select(data.x,d.w,above),1.);
     }
     continue;
   }
   if(p.y<span.x-eps||p.y>span.y+eps){continue;}
   if(wall){
     // Keep brick/plaster at a cut. Only a face that was on an exterior
     // edge receives the old facade colour. A hole remains a real hole.
     let u=select(1u,0u,axis==0u);
     let outside=select(hi[u],lo[u],box.w>=2u);
     if((box.w&1u)==(1u-u)&&abs(p.xz[u]-outside)<eps){
        return campusDye(data.y,2.);
     }
     continue;
   }
   let d=campusRecord(box.z+1u);
   let height=p.y+32768.;
   let above=(height-f32(d.x))*256./f32(d.y);
   let j=u32(clamp(floor(above+.015),0.,f32(data.w-1u)));
   let layer=campusRecord(box.z+2u+j);
   if(abs(height-f32(layer.x))<eps){return campusDye(layer.z,3.);}
   // The infill floor is 15 cm thick. Its ceiling mesh is inset by 5 mm.
   if(abs(height-f32(layer.y))<eps){return campusDye(layer.w,4.);}
 }
 return vec4f(0.);
}
`;
