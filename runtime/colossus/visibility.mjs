// Reduce the masonry draw on the GPU. Index lists refer back to the original
// span slots so cuts, material tags and picking never need renumbering.
import {createPipeline,createShadowPipeline} from '../draw.mjs';
export const visibilityHeader=/*wgsl*/`
struct Camera {
 at:vec3f,forward:vec3f,up:vec3f,right:vec3f,
 fov:f32,aspect:f32,near:f32,far:f32,time:f32,space:u32,
 resolution:vec2f,matrix:mat4x4f,service:vec4f,
}
struct Draw {vertices:u32,instances:atomic<u32>,firstVertex:u32,firstInstance:u32}
struct Job {draw:array<Draw,2>,rows:u32,posed:u32,sun:u32,reserved:u32}
@group(0) @binding(0) var<uniform> view:Camera;
@group(0) @binding(1) var<uniform> light:Camera;
@group(0) @binding(2) var<storage,read> spans:array<vec4u>;
@group(0) @binding(3) var<storage,read> poses:array<mat4x4f>;
@group(0) @binding(4) var<storage,read_write> visible:array<u32>;
@group(0) @binding(5) var<storage,read_write> casters:array<u32>;
@group(0) @binding(6) var<storage,read_write> job:Job;
var<workgroup> count:array<atomic<u32>,2>;
var<workgroup> base:array<u32,2>;
fn bounds(pair:vec3u)->mat2x3f{
 if(pair.y<1073741824u){
  let lo=vec3f(pair&vec3u(524287u,131071u,524287u))-vec3f(262144.,65536.,262144.);
  let hi=lo+vec3f(pair>>vec3u(19u,17u,19u))+1.;
  return mat2x3f(lo*.0015625,hi*.0015625);
 }
 return mat2x3f((vec3f(pair&vec3u(65535u))-32768.)*.0125,(vec3f(pair>>vec3u(16u))-32768.)*.0125);
}
`;
const code=visibilityHeader+/*wgsl*/`
@compute @workgroup_size(128)
fn compact(@builtin(global_invocation_id) gid:vec3u,@builtin(local_invocation_index) lane:u32){
 let i=gid.x;
 var eyeSlot=0xffffffffu;
 var sunSlot=0xffffffffu;
 var faces=vec3u(0);
 var shade=vec3u(0);
 if(i<job.rows){
  let raw=spans[i];
  if((raw.w&127u)!=0u){
   let ends=bounds(raw.xyz);
   var center=.5*(ends[0]+ends[1]);
   let halfSize=.5*abs(ends[1]-ends[0]);
   let body=(raw.w>>8u)&8191u;
   if(job.posed!=0u&&body>0u){center=(poses[body]*vec4f(center,1.)).xyz;}
   let radius=length(halfSize)+.015;
   let delta=center-view.at;
   var fromEye=delta;
   var fromSun=light.forward;
   if(job.posed!=0u&&body>0u){
    fromEye=(vec4f(delta,0.)*poses[body]).xyz;
    fromSun=(vec4f(light.forward,0.)*poses[body]).xyz;
   }
   let area=4.*halfSize.yzx*halfSize.zxy;
   let d=dot(delta,view.forward);
   let fy=tan(view.fov*.5);
   let slope=vec2f(view.aspect*fy,fy);
   let plane=abs(vec2f(dot(delta,view.right),dot(delta,view.up)));
   let padded=d*slope+radius*sqrt(1.+slope*slope);
   if(d+radius>=view.near && d-radius<=view.far && all(plane<=padded)){
    // Bound projected face area by placing its entire surface at the
    // closest possible depth. Very long, thin edges can still be visible.
    if(radius*view.resolution.y>=.46*max(0.,d-radius)*fy){
     let z=max(.01,d-radius);
     let focal=.5*view.resolution.y/fy;
     let limit=select(select(.098,.196,job.posed!=0u&&job.rows>480000u),.65,job.reserved!=0u);
     let cutoff=limit*z*z*z/(focal*focal);
     let stock=raw.w&127u;
     let keep=stock==18u||stock==50u||stock==52u||stock==53u;
     faces=select(vec3u(0),vec3u(1),area*(abs(fromEye)+halfSize)>=vec3f(select(cutoff,0.,keep)));
     let n=faces.x+faces.y+faces.z;
     if(n>0u){eyeSlot=atomicAdd(&count[0],n);}
    }
   }
   if(job.sun!=0u){
    let clip=light.matrix*vec4f(center,1.);
    // An offscreen building can shadow the view. Test the sun frustum
    // separately, retaining all depths and a conservative outer margin.
    if(all(abs(clip.xy)<vec2f(1.004+radius/100.))&&radius>.027){
      // A 2048² shadow map covers a 210 m square. Retain surfaces that
      // project to at least a quarter of one shadow texel.
      shade=select(vec3u(0),vec3u(1),area*abs(fromSun)>=vec3f(.00258));
      let n=shade.x+shade.y+shade.z;
      if(n>0u){sunSlot=atomicAdd(&count[1],n);}
    }
   }
  }
 }
 workgroupBarrier();
 if(lane<2u){base[lane]=atomicAdd(&job.draw[lane].instances,atomicLoad(&count[lane]));}
 workgroupBarrier();
 if(eyeSlot!=0xffffffffu){
   let offset=base[0]+eyeSlot;
   if(faces.x!=0u){visible[offset]=3u*i;}
   if(faces.y!=0u){visible[offset+faces.x]=3u*i+1u;}
   if(faces.z!=0u){visible[offset+faces.x+faces.y]=3u*i+2u;}
 }
 if(sunSlot!=0xffffffffu){
   let offset=base[1]+sunSlot;
   if(shade.x!=0u){casters[offset]=3u*i;}
   if(shade.y!=0u){casters[offset+shade.x]=3u*i+1u;}
   if(shade.z!=0u){casters[offset+shade.x+shade.y]=3u*i+2u;}
 }
}
`;
export async function createVisibility(device,res,shaders,format,depthFormat,cubeEnv){
  const module=device.createShaderModule({code,label:'Nine districts / visible city spans'});
  const compute=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'compact'}});
  const byName=res.buffers.byName;
  const bind=(buffer,binding)=>({binding,resource:{buffer}});
  const instanceLayout={arrayStride:4,stepMode:'instance',attributes:[{shaderLocation:0,offset:0,format:'uint32'}]};
  function stream(name,table,posed){
    const template=shaders.get(name);
    const original='@builtin(instance_index) index: u32';
    if(!template?.source.includes(original)||template.vertexAttrs?.length)throw Error('Missing span index in '+name);
    const source=template.source.replace(original,'@location(0) index: u32');
    const mesh=device.createShaderModule({code:source,label:'Filtered '+name});
    const tool={name,pipeline:template.mod.pipeline,instanceLayout,depthPair:true};
    const main=createPipeline(device,tool,mesh,source,res,format,depthFormat);
    const sun=createShadowPipeline(device,tool,mesh,source,res);
    return build(table,posed,main,sun);
  }
  function build(table,posed,main,sun,mirror=false){
    let capacity,group;
    const list=()=>device.createBuffer({size:capacity*12,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX});
    const args=device.createBuffer({size:48,
      usage:GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});
    const draw=(pipe,offset)=>({pipeline:pipe.pipeline,bindGroups:pipe.bindGroups,
      vertexBuffers:[],indirect:args,indirectOffset:offset});
    const cameraDraw=draw(main,0),shadowDraw=draw(sun,16);
    const resize=spans=>{
      capacity=Math.floor(spans.size/16);
      const eye=list(),casters=mirror?device.createBuffer({size:4,usage:GPUBufferUsage.STORAGE}):list();
      const view=mirror?res.buffers.cubeCamera:res.buffers.camera;
      group=device.createBindGroup({layout:compute.getBindGroupLayout(0),
        entries:[view,res.buffers.sunCamera,spans,byName.get('cityFxFrames'),eye,casters,args].map(bind)});
      cameraDraw.vertexBuffers[0]?.destroy();shadowDraw.vertexBuffers[0]?.destroy();
      cameraDraw.vertexBuffers[0]=eye;shadowDraw.vertexBuffers[0]=casters;
    };
    resize(byName.get(table));
    if(posed)res.buffers.looseStorage.bind(resize);
    const params=new Uint32Array([4,0,0,0,4,0,0,0,0,+posed,0,+mirror]);
    return {main:cameraDraw,sun:shadowDraw,args,makePrepass:main.makePrepass,
      dispatch(pass,rows,shadows){
        const n=Math.min(capacity,rows);
        params[8]=n;params[10]=+shadows;
        device.queue.writeBuffer(args,0,params);
        if(n>0){pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(n/128));}
      }
    };
  }
  const fixed=stream('fixed','cityFxSolids',false);
  const moving=stream('moving','cityFxLoose',true);
  const mirror=cubeEnv?build('cityFxSolids',false,cubeEnv.compact,cubeEnv.compact,true):null;
  function prepare(encoder,counts,shadows,cube){
    const pass=encoder.beginComputePass({label:'District visibility and shadow casters'});
    pass.setPipeline(compute);
    fixed.dispatch(pass,counts.liveSolidRows,shadows);
    moving.dispatch(pass,counts.liveLooseRows,shadows);
    if(cube)mirror?.dispatch(pass,counts.liveSolidRows,false);
    pass.end();
  }
  return {fixed,moving,mirror,prepare};
}

// A low camera inside the bowl can look through dozens of successive
// columns. Reject the hidden fragments before running forward lighting.
// Reuse both live indirect lists, including after the loose store grows.
export function forwardDepth(visibility){
  const tables=[visibility.fixed,visibility.moving].map(stream=>{
    const pair=stream.makePrepass();
    return {draw:stream.main,depth:pair.depth,colour:{...stream.main,pipeline:pair.colour}};
  });
  function encode(encoder,depthView){
    const pass=encoder.beginRenderPass({label:'Nearest opaque city faces',colorAttachments:[],
      depthStencilAttachment:{view:depthView,depthLoadOp:'clear',depthClearValue:1.,depthStoreOp:'store'}});
    for(const {draw,depth} of tables){
      pass.setPipeline(depth);
      for(let i=0;i<draw.bindGroups.length;i++)pass.setBindGroup(i,draw.bindGroups[i]);
      pass.setVertexBuffer(0,draw.vertexBuffers[0]);
      pass.drawIndirect(draw.indirect,draw.indirectOffset);
    }
    pass.end();
  }
  return {encode,fixed:tables[0].colour,moving:tables[1].colour};
}
