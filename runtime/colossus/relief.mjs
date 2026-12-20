// Sample the top of the excavated foundation stock at fixed world points.
// Each occupied 16 x 16 metre tile contains 64 elevations in decimetres.
// The map is read-only. Neither collisions nor the surface use this grid.
import {U} from '../../aftershock-src/solid/runs.js';
const CELLS=8,PITCH=2,PACK=2+CELLS*CELLS;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export class DepthSurvey {
  constructor(plan){
    this.plan=plan;
    this.w=Math.ceil(plan.width/PITCH);
    this.h=Math.ceil(plan.depth/PITCH);
    this.nx=Math.ceil(this.w/CELLS);
    this.left=plan.bounds[0]*U;
    this.top=plan.bounds[2]*U;
    this.index=new Int32Array(this.nx*Math.ceil(this.h/CELLS)).fill(-1);
    this.data=new Uint8Array(this.index.length*PACK);
    this.length=0;this.version=0;this.maximum=0;this.cache=null;
  }
  record(x1,x2,z1,z2,h){
    if(h>=0)return;
    const pitch=U*PITCH;
    const x0=Math.max(0,Math.ceil((x1-this.left)/pitch-.5));
    const z0=Math.max(0,Math.ceil((z1-this.top)/pitch-.5));
    const xmax=Math.min(this.w,Math.ceil((x2-this.left)/pitch-.5));
    const zmax=Math.min(this.h,Math.ceil((z2-this.top)/pitch-.5));
    const level=clamp(Math.round(-h*10/U),0,255);
    if(!level)return;
    for(let z=z0;z<zmax;z++)for(let x=x0;x<xmax;x++){
      const tx=x>>3,tz=z>>3,key=tx+tz*this.nx;
      let at=this.index[key];
      if(at<0){
        this.index[key]=at=this.length;
        this.length+=PACK;
        this.data[at]=tx;this.data[at+1]=tz;
      }
      const address=at+2+(x&7)+((z&7)<<3);
      if(this.data[address]>=level)continue;
      this.data[address]=level;
      this.maximum=Math.max(level,this.maximum);
      this.version++;
    }
  }
  snapshot(){
    if(!this.length)return null;
    if(this.cache?.version!==this.version){
      this.cache={w:this.w,h:this.h,data:this.data.slice(0,this.length),version:this.version,maximum:this.maximum};
    }
    return this.cache;
  }
}
export function expandDepth(s){
  const result=new Uint8Array(s.w*s.h);
  for(let i=0;i<s.data.length;i+=PACK){
    const x=s.data[i]*8,z=s.data[i+1]*8;
    for(let j=0;j<8&&z+j<s.h;j++){
      const from=i+2+j*8,n=Math.min(8,s.w-x);
      result.set(s.data.subarray(from,from+n),x+(z+j)*s.w);
    }
  }
  return result;
}
export function depthAt(grid,plan,x,z){
  if(!grid||!plan.contains(x,z))return 0;
  const i=Math.floor((x-plan.bounds[0])/PITCH),j=Math.floor((z-plan.bounds[2])/PITCH);
  return i<0||i>=grid.w||j<0||j>=grid.h?0:grid.depth[j*grid.w+i]*.1;
}
// Marching squares. At a saddle, connect the segment pair on the side
// selected by the average height. The map is sampled at the cell centres.
export function contours(s,d,cuts=[30,60,90,120,150,170]){
  const segments=[];
  const w=s.w,h=s.h;
  for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
    const k=j*w+i,a=d[k],b=d[k+1],c=d[k+w+1],e=d[k+w];
    if(a===b&&a===c&&a===e)continue;
    const high=Math.max(a,b,c,e),low=Math.min(a,b,c,e);
    const x=i+.5,z=j+.5;
    for(const cut of cuts){
      if(cut>high)break;
      if(cut<=low)continue;
      const v=[];
      if((a<cut)!==(b<cut))v.push(x+(cut-a)/(b-a),z);
      if((b<cut)!==(c<cut))v.push(x+1,z+(cut-b)/(c-b));
      if((c<cut)!==(e<cut))v.push(x+(cut-e)/(c-e),z+1);
      if((e<cut)!==(a<cut))v.push(x,z+(cut-a)/(e-a));
      if(v.length===8&&((a+b+c+e)*.25>=cut)!==(a>=cut))v.push(...v.splice(0,2));
      for(let m=0;m<v.length;m+=4)segments.push(...v.slice(m,m+4));
    }
  }
  return segments;
}
// Rasterise only while the player has the diagram open and elevations
// changed. Pan and zoom reuse the cached bitmap and vector contours.
export function shadeDepth(plan,s){
  const depth=expandDepth(s),{w,h}=s;
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(w,h);
  for(let i=0;i<depth.length;i++){
    const level=depth[i];if(!level)continue;
    const x=i%w,z=Math.floor(i/w);
    const slope=clamp(((x<w-1?depth[i+1]:level)-(x?depth[i-1]:level)+
      (z<h-1?depth[i+w]:level)-(z?depth[i-w]:level))*.92,-25,25);
    const t=clamp(level/170,0,1),p=i*4;
    pixels.data[p]=160-117*t+slope;
    pixels.data[p+1]=92-63*t+slope*.71;
    pixels.data[p+2]=55-22*t+slope*.52;
    pixels.data[p+3]=clamp(78+level*2.7,78,215);
  }
  ctx.putImageData(pixels,0,0);
  const path=new Path2D(),edges=contours(s,depth);
  for(let i=0;i<edges.length;i+=4){
    path.moveTo(edges[i],edges[i+1]);path.lineTo(edges[i+2],edges[i+3]);
  }
  return {w,h,depth,canvas,path,version:s.version,plan:plan.id};
}
export function renderDepth(p,cache,x0,z0,scale){
  const k=PITCH*scale;
  p.save();p.translate(x0,z0);p.scale(k,k);
  p.drawImage(cache.canvas,0,0);
  p.strokeStyle=k>4?'#ffce8b69':'#fdb57846';p.lineWidth=(k>4?1.1:.75)/k;
  p.stroke(cache.path);p.restore();
}
