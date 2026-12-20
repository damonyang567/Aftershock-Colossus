// Explicit conversion at the engine boundary. Player poses, route finding,
// HUD, art geometry and camera distances stay in metres, including first person.
import {bucket} from '../../aftershock-src/solid/space.js';
export const half=a=>a.map(n=>n*.5);
export const twice=a=>a.map(n=>n*2);
const cameras=new WeakMap(),grids=new WeakMap();
export function metricState(c){
  if(cameras.has(c))return cameras.get(c);
  const refs={};
  const state=new Proxy(c,{
    get(t,k){
      if(k==='stepLift')return 2*t[k];
      if(k!=='at'&&k!=='vel')return t[k];
      if(refs[k]?.v!==t[k]){
        const v=t[k],p=new Proxy(v,{
          get(a,i){return i==='0'||i==='1'||i==='2'?a[i]*2:a[i];},
          set(a,i,v){a[i]=i==='0'||i==='1'||i==='2'?v*.5:v;return true;}
        });
        refs[k]={v,p};
      }
      return refs[k].p;
    },
    set(t,k,v){t[k]=k==='at'||k==='vel'?half(v):k==='stepLift'?v*.5:v;return true;}
  });
  cameras.set(c,state);return state;
}
const logical=a=>a.map((v,i)=>i<6?2*v:v);
export function metricGrid(grid){
  if(grids.has(grid))return grids.get(grid);
  const wrapped={
    get revision(){return grid.revision;},
    get table(){return grid.table;},
    row(x,y,z){
      const raw=grid.table?.get(bucket(Math.floor(x/2),Math.floor(y/2),Math.floor(z/2)));
      if(!raw)return;
      const out=[];
      for(const {a} of raw)out.push({a:logical(a)});
      return out;
    },
    ray(x,y,z,u,v,w,d,...options){
      const h=grid.ray(x/2,y/2,z/2,u,v,w,d/2,...options);
      if(!h)return h;
      const m={...h,d:h.d*2};if(h.a)m.a=logical(h.a);
      if(Number.isFinite(h.x)){m.x=2*h.x;m.y=2*h.y;m.z=2*h.z;}
      return m;
    }
  };
  grids.set(grid,wrapped);return wrapped;
}
export const metricCamera=c=>({...c,at:twice(c.at),near:c.near*2,far:c.far*2});
export function metricResources(device,res){
  const buffers={...res.buffers};
  for(const [k,size] of [['camera',176],['sunCamera',176],['eye',64]])
    buffers[k]=device.createBuffer({label:'SYSU / '+k,size,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  return {...res,buffers};
}
// Make the metric and native pipelines use the same clip-space depths and
// the same shadow map. Translation, fov, view direction and time stay put.
export function writeMetres(device,buffers,cam,scam,sun){
  function copy(name,buf){
    const a=new Float32Array(buf.slice(0));
    for(const i of [0,1,2,17,18])a[i]*=2;
    for(let i=24;i<36;i++)a[i]*=.5;
    if(name==='camera')for(let i=24;i<40;i++)a[i]*=2;
    device.queue.writeBuffer(buffers[name],0,a);
  }
  copy('camera',cam);copy('sunCamera',scam);
  const v=new Float32Array(sun.slice(0));
  for(let i=0;i<12;i++)v[i]*=.5;
  device.queue.writeBuffer(buffers.eye,0,v);
}
