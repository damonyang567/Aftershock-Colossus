// Build a pedestrian network from the same solid road, obstacles and
// overhead clearances that are present at boot. No routes on rooftops or
// across the decorative strip of water outside the playing field.
export const dx=[0,1,1,1,0,-1,-1,-1],dz=[1,1,0,-1,-1,-1,0,1];
const cache=new Map(),step=2;
export function walkways(s,plan){
  const key=plan.id+'/'+s.nodes.length;
  if(cache.has(key))return cache.get(key);
  const [l,r,f,b]=plan.bounds;
  const width=Math.floor((r-l)/step),depth=Math.floor((b-f)/step);
  const firstX=l+step*.5,firstZ=f+step*.5;
  const size=width*depth,kind=new Uint8Array(size),level=new Float32Array(size);
  const links=new Uint8Array(size),score=new Uint8Array(size);
  const zones=Array.from({length:9},()=>[]);
  function index(x,z){
    const i=Math.floor((x-l)/step),j=Math.floor((z-f)/step);
    return i>=0&&i<width&&j>=0&&j<depth?i+j*width:-1;
  }
  const X=i=>firstX+i%width*step,Z=i=>firstZ+Math.floor(i/width)*step;
  const delta=dx.map((x,i)=>x+dz[i]*width);
  const field=s.field;
  for(let j=1;j<depth-1;j++)for(let i=1;i<width-1;i++){
    const k=i+j*width,x=X(k),z=Z(k);
    const path=s.pathAt?.(x,z);
    if(path===0)continue;
    const probe=2.18+(s.site?.grade?.(x,z)||0);
    const h=field.ray(x,probe,z,0,-1,0,2.6);
    if(!h||h.owner?.kind!=='road'||h.d<1.86)continue;
    const y=probe-h.d;
    if(field.ray(x,y+.15,z,0,1,0,6.6))continue;
    level[k]=y;
    kind[k]=path||(h.m===3?3:y>.08?2:1);
  }
  let squares=0;
  for(let k=0;k<size;k++)if(kind[k]){
    let n=0,curb=false;
    for(let i=0;i<8;i++){
      const cell=k+delta[i];
      if(!kind[cell])continue;
      if(i%2&&(!kind[k+dx[i]]||!kind[k+dz[i]*width]))continue;
      curb=curb||kind[cell]===1;
      links[k]|=1<<i;n++;
    }
    if(n<2)continue;
    squares++;
    score[k]=s.pathAt&&kind[k]===3?9:kind[k]===1?1:kind[k]===3?5:curb?8:4;
    if(n>=4&&kind[k]>=2&&(curb||kind[k]===3)){
      zones[plan.sector(X(k),Z(k))].push(k);
    }
  }
  function closest(x,z,range=5){
    const k=index(x,z);
    if(k<0)return -1;
    let best=-1,cost=Infinity;
    for(let j=-range;j<=range;j++)for(let i=-range;i<=range;i++){
      const v=k+j*width+i;
      if(!score[v]||Math.abs(X(v)-x)>2*range+1)continue;
      const d=(X(v)-x)**2+(Z(v)-z)**2+(kind[v]===1?3:0);
      if(d<cost){cost=d;best=v;}
    }
    return best;
  }
  const net={width,depth,kind,level,score,links,zones,delta,X,Z,index,closest,squares};
  cache.set(key,net);
  return net;
}
