// Visibility for fitted cladding and trees. Work at block granularity and
// expand to plate / leaf addresses only after the spatial test. A second
// frustum independently keeps the pieces that cast a shadow behind the eye.
import {createPipeline,createSkinPipeline,createSkinShadowPipeline} from '../draw.mjs';
import {visibilityHeader} from './visibility.mjs';
const selector=visibilityHeader+/*wgsl*/`
override SKIN:bool=false;
@compute @workgroup_size(128)
fn selectRows(@builtin(global_invocation_id) gid:vec3u,@builtin(local_invocation_index) lane:u32){
  let i=gid.x;
  var eye=0xffffffffu;var sun=0xffffffffu;
  var first=0u;var n=0u;
  if(i<job.rows){
    var mid=vec3f(0.);var radius=0.;var pose=0u;
    if(SKIN){
      let a=spans[2u+2u*i];let b=spans[3u+2u*i];
      let lo=bitcast<vec3f>(a.xyz);let hi=bitcast<vec3f>(b.xyz);
      mid=(lo+hi)*.5;radius=.5*length(hi-lo)+.021;pose=b.w&8191u;
      first=i*32u;n=min(32u,(a.w>>22u)+1u);
    }else{
      let a=spans[i];
      let ends=bounds(a.xyz);
      mid=(ends[0]+ends[1])*.5;
      radius=.92*length(ends[1]-ends[0])+1.54;
      pose=(a.w>>8u)&8191u;
      if((a.w&0xffffff80u)==0xffe00000u){pose=0u;}
      first=i*10u;n=select(0u,10u,a.w!=0u);
    }
    if(pose>0u){mid=(poses[pose]*vec4f(mid,1.)).xyz;}
    let d=mid-view.at;
    let z=dot(d,view.forward);
    let slope=vec2f(view.aspect,1.)*tan(view.fov*.5);
    let pad=z*slope+radius*sqrt(1.+slope*slope);
    let xy=abs(vec2f(dot(d,view.right),dot(d,view.up)));
    if(n>0u&&z+radius>=view.near&&z-radius<=view.far&&all(xy<=pad)&&
       radius*view.resolution.y>=.45*(z-radius)*slope.y){
      eye=atomicAdd(&count[0],n);
    }
    if(job.sun!=0u){
      let sc=light.matrix*vec4f(mid,1.);
      if(all(abs(sc.xy)<=vec2f(1.005+radius*.01))&&radius>.032){
        sun=atomicAdd(&count[1],n);
      }
    }
  }
  workgroupBarrier();
  if(lane<2u){base[lane]=atomicAdd(&job.draw[lane].instances,atomicLoad(&count[lane]));}
  workgroupBarrier();
  if(eye!=0xffffffffu){for(var k=0u;k<n;k++){visible[base[0]+eye+k]=first+k;}}
  if(sun!=0xffffffffu){for(var k=0u;k<n;k++){casters[base[1]+sun+k]=first+k;}}
}
`;
export async function createDetails(device,res,shaders,format,depthFormat){
  const module=device.createShaderModule({label:'Building trim and foliage visibility',code:selector});
  const index={arrayStride:4,stepMode:'instance',attributes:[{shaderLocation:0,offset:0,format:'uint32'}]};
  const byName=res.buffers.byName;
  const pick=async (skin,table,cap,pipe,shadow)=>{
    const compute=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'selectRows',constants:{SKIN:+skin}}});
    const list=n=>device.createBuffer({label:table+' visible indices',size:4*n,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX});
    const size=cap*(skin?32:10);
    const eye=list(size),sun=list(shadow?size:1);
    const args=device.createBuffer({size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT|GPUBufferUsage.COPY_DST});
    const group=device.createBindGroup({layout:compute.getBindGroupLayout(0),entries:[
      res.buffers.camera,res.buffers.sunCamera,byName.get(table),byName.get('cityFxFrames'),eye,sun,args
    ].map((buffer,binding)=>({binding,resource:{buffer}}))});
    const draw=(p,buffer,offset)=>({pipeline:p.pipeline,bindGroups:p.bindGroups,vertexBuffers:[buffer],indirect:args,indirectOffset:offset});
    const param=new Uint32Array([4,0,0,0,4,0,0,0,0,0,0,0]);
    return {main:draw(pipe,eye,0),sun:shadow?draw(shadow,sun,16):null,cap,
      prepare(pass,rows,cast){
        if(!rows||rows>cap)return;
        param[8]=rows;param[10]=+(cast&&!!shadow);
        device.queue.writeBuffer(args,0,param);
        pass.setPipeline(compute);pass.setBindGroup(0,group);pass.dispatchWorkgroups(Math.ceil(rows/128));
      }};
  };
  const skins=createSkinPipeline(device,res,format,depthFormat,index);
  const sun=createSkinShadowPipeline(device,res,index);
  const fronds=shaders.get('fronds');
  const original='@builtin(instance_index) index: u32';
  if(!fronds?.source.includes(original)||fronds.vertexAttrs?.length)throw Error('Unexpected foliage vertex layout');
  const source=fronds.source.replace(original,'@location(0) index: u32');
  const tree=device.createShaderModule({code:source,label:'Visible fronds'});
  const foliage=createPipeline(device,{name:'fronds',instanceLayout:index,pipeline:fronds.mod.pipeline},
    tree,source,res,format,depthFormat);
  const [panels,trees]=await Promise.all([
    pick(true,'skinTable',Math.floor((byName.get('skinTable').size-32)/64),skins,sun),
    pick(false,'cityFxGreen',Math.floor(byName.get('cityFxGreen').size/16),foliage,null)
  ]);
  return {panels,trees,
    prepare(encoder,n,green,cast){
      const pass=encoder.beginComputePass({label:'Trim and leaves'});
      panels.prepare(pass,n,cast);trees.prepare(pass,green,false);pass.end();
    }};
}
