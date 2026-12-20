import {trees} from './groves.mjs';
import {clearance} from './branchClearance.mjs';
import {template,silhouette} from './boughs.mjs';
const forestVertex=/*wgsl*/`
struct Plant {@location(3) base:vec4f,@location(4) size:vec4f,@location(5) wallA:vec4f,@location(6) wallB:vec4f}
fn planted(i:In,tree:Plant)->vec3f{
  let u=tree.size.x*vec2f(tree.size.y,tree.size.z);
  var d=i.pt.x*u+i.pt.z*vec2f(-u.y,u.x);
  let a=max(dot(d,tree.wallA.xy),dot(d,tree.wallA.zw));
  let b=max(dot(d,tree.wallB.xy),dot(d,tree.wallB.zw));
  let k=max(a,b);
  if(k>.68){d*= (1.-.1024/(k-.36))/k;}
  return tree.base.xyz+vec3f(d.x,i.pt.y*tree.base.w,d.y);
}
@vertex fn plantShadow(i:In,tree:Plant)->@builtin(position) vec4f{
 return cam.matrix*vec4f(planted(i,tree),1.);
}
@vertex fn plant(i:In,tree:Plant)->Out{
 var v:Out;
 v.world=planted(i,tree);v.clip=screen(v.world);
 v.uv=i.uv;
 let c=i.info.x;
 let a=vec3f(f32((c>>16u)&255u),f32((c>>8u)&255u),f32(c&255u))/255.;
 v.rgb=a*a*tree.size.w;v.mat=c>>24u;v.prop=i.pt.w;
 return v;
}
`;
export async function canopy(device,code,descriptor,res,mainEntries){
 const shader=device.createShaderModule({label:'SYSU / grove',code:code+forestVertex});
 const errs=(await shader.getCompilationInfo()).messages.filter(m=>m.type==='error');
 if(errs.length)throw Error('校园榕树材质异常 '+errs.map(e=>e.lineNum+' '+e.message).join(' / '));
 const layout={arrayStride:64,stepMode:'instance',attributes:[0,1,2,3].map(i=>({shaderLocation:i+3,offset:i*16,format:'float32x4'}))};
 const newPipe=shadow=>{
   const d=descriptor(shadow);
   d.vertex={module:shader,entryPoint:shadow?'plantShadow':'plant',buffers:[...d.vertex.buffers,layout]};
   if(shadow)delete d.fragment;
   else d.fragment.module=shader;
   return device.createRenderPipelineAsync(d);
 };
 const [main,depth]=await Promise.all([newPipe(false),newPipe(true)]);
 const packet=(pipe,entries)=>({pipeline:pipe,bindGroups:[device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries})]});
 // The shared colour fragment also reads deck masks for room shadows.
 // Auto layout includes this binding even for a grove vertex stream.
 const front=packet(main,mainEntries);
 const cast=packet(depth,[{binding:0,resource:{buffer:res.buffers.sunCamera}}]);
 const buffer=(size,label)=>device.createBuffer({label,size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.VERTEX});
 const batches=[];
 for(let i=0;i<27;i++){
   const art=i>=18?silhouette(i%9):template(i%9,i>8),vertex=buffer(art.byteLength,'SYSU / branch');
   device.queue.writeBuffer(vertex,0,art);
   const data=new Float32Array(trees.length*16);
   const rows=buffer(data.byteLength,'SYSU / trees');
   const draw={vertexBuffers:[vertex,rows],vertexCount:art.length/8};
   batches.push({data,rows,count:0,sunCount:0,vis:{...front,...draw},sun:{...cast,...draw}});
 }
 let trimmed=0;
 for(const tree of trees){
   const {x,y,z,h,r,angle,seed}=tree;
   const clear=clearance(tree);
   if(clear.kept.length)trimmed++;
   tree.pose=new Float32Array([x,y,z,h,r*clear.scale,Math.cos(angle),Math.sin(angle),.83+.37*seed,...clear.planes]);
 }
 const info={total:trees.length,trimmed};
 const queue=new Array(trees.length),order=new Uint8Array(trees.length);
 return {info,draw(bits,cam,giant,shadows,calls,shadowCalls,closed=false){
   for(const b of batches)b.count=b.sunCount=0;
   const [x,y,z]=cam.at,dir=cam.forward,r=cam.right,u=cam.up,k=Math.tan(cam.fov*.5),j=k*cam.aspect;
   const a=giant.g?.x??x,c=giant.g?.z??z;
   let visible=0,close=0,distant=0,queued=0,casters=0,triangles=0;
   for(const tree of trees){
     if(!(bits[tree.slot]&1))continue;
     const dx=tree.x-x,dy=tree.y+tree.h*.61-y,dz=tree.z-z;
     if(closed&&dx*dx+dz*dz>36*36)continue;
     const sh=shadows&&(tree.x-a)**2+(tree.z-c)**2<165**2;
     if(!sh){
       const d=dx*dir[0]+dy*dir[1]+dz*dir[2],w=tree.h+tree.r;
       if(d< -w||d>Math.max(1520,y+222)||Math.abs(dx*r[0]+dz*r[2])>j*d+1.5*w||Math.abs(dx*u[0]+dy*u[1]+dz*u[2])>d*k+w)continue;
     }
     const d2=dx*dx+dy*dy+dz*dz,near=d2<74*74,far=d2>317*317;
     const n=tree.k*3+tree.variant+(near?9:far?18:0);
     // Casters occupy a prefix of each matrix stream. The much longer
     // line of sight over rooftops doesn't need a second full pass.
     if(sh){
       const b=batches[n];b.data.set(tree.pose,(b.count++)*16);
       b.sunCount++;casters++;
     }else{queue[queued]=tree.pose;order[queued++]=n;}
     visible++;if(near)close++;if(far)distant++;
   }
   for(let j=0;j<queued;j++){
     const b=batches[order[j]];b.data.set(queue[j],(b.count++)*16);
   }
   for(const b of batches)if(b.count){
     device.queue.writeBuffer(b.rows,0,b.data.buffer,0,b.count*64);
     b.vis.instanceCount=b.count;b.sun.instanceCount=b.sunCount;
     calls.push(b.vis);if(b.sunCount)shadowCalls.push(b.sun);
     triangles+=(b.count+b.sunCount)*b.vis.vertexCount/3;
   }
   info.visible=visible;info.close=close;info.distant=distant;
   info.casters=casters;info.triangles=triangles;
 }};
}
