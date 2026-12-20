// Direct draws for the extended cities. Each compute thread visits one
// live shelf, or one slot in an occupied 128-row grain block. The two
// lists retain the original material and shape indices through both LODs.
import {copyEmitters,groundBounce} from './afterglow.mjs';
import {rowList} from './districtView.mjs';
import {GRAIN_WRAP,BED_WRAP} from './districtGrains.mjs';
import {CHIP_LIMIT} from '../../aftershock-src/solid/limits.js';
import {BANK_CAP} from '../../aftershock-src/solid/cover.js';

const header=/*wgsl*/`
struct Camera{
 at:vec3f,forward:vec3f,up:vec3f,right:vec3f,
 fov:f32,aspect:f32,near:f32,far:f32,time:f32,space:u32,
 resolution:vec2f,matrix:mat4x4f,service:vec4f,
}
@group(0) @binding(0) var<uniform> camera:Camera;
fn low(y:u32,wrap:u32)->f32{return f32(y)-select(4096.,69632.,y>=wrap);}
fn looseY(b:u32)->f32{return low(b&65535u,${GRAIN_WRAP}u)/256.;}
fn bedY(y:u32)->f32{return low(y,${BED_WRAP}u)/512.;}
`;

export const rubbleCull=header+/*wgsl*/`
struct Draw{vertices:u32,count:atomic<u32>,first:u32,instance:u32}
struct Job{near:Draw,distant:Draw,count:u32,capacity:u32,loose:u32,reserved:u32}
@group(0) @binding(1) var<storage,read> words:array<u32>;
@group(0) @binding(2) var<storage,read> ranges:array<u32>;
@group(0) @binding(3) var<storage,read_write> visible:array<u32>;
@group(0) @binding(4) var<storage,read_write> job:Job;
var<workgroup> totals:array<atomic<u32>,2>;
var<workgroup> bases:array<u32,2>;
@compute @workgroup_size(128)
fn compact(@builtin(global_invocation_id) id:vec3u,@builtin(local_invocation_index) lane:u32){
  var row=id.x;
  var live=row<job.count;
  if(job.loose!=0u){
    let word=ranges[row>>7u];
    row=(word&0xffffffu)+lane;
    live=lane<(word>>24u)&&row<2u*job.capacity;
  }
  var lod=0u;
  var localSlot=0xffffffffu;
  if(live){
    let a=words[row*3u];let b=words[row*3u+1u];let c=words[row*3u+2u];
    var mid=vec3f(0.);var halfSize=0.;var feature=0.;
    if(job.loose!=0u){
      mid=vec3f(f32(((a&65535u)<<2u)|((b>>22u)&1u)|((c>>15u)&2u))/256.-512.,
                looseY(b),
                f32(((a>>16u)<<2u)|((b>>23u)&1u)|((c>>29u)&2u))/256.-512.);
      feature=f32(c&65535u)/16384.;
      halfSize=.04+feature*1.7;
      // Far ejected grit outside the addressable square cannot be seen
      // as an artificial row on the boundary of the packet.
      live=feature>0.&&max(abs(mid.x),abs(mid.z))<511.996;
    }else{
      let ground=bedY(b&65535u);let crest=bedY(b>>16u);
      let cell=vec2u(a&1023u,(a>>10u)&1023u)*4u+vec2u((a>>26u)&3u,(a>>28u)&3u);
      mid=vec3f(f32(cell.x)*.25-511.875,.5*(ground+crest),f32(cell.y)*.25-511.875);
      halfSize=.56+.5*abs(crest-ground);
      feature=max(.25,.63*(crest-ground));
      live=crest>ground;
    }
    let d=mid-camera.at;
    let z=dot(d,camera.forward);
    let f=tan(.5*camera.fov);
    let slope=vec2f(camera.aspect,1.)*f;
    let pad=z*slope+halfSize*sqrt(1.+slope*slope);
    let xy=abs(vec2f(dot(d,camera.right),dot(d,camera.up)));
    let wpp=2.*f*max(.01,z-halfSize)/max(1.,camera.resolution.y);
    let frustum=z+halfSize>=camera.near&&z-halfSize<=camera.far&&all(xy<=pad);
    if(live&&frustum&&feature>wpp*select(.47,.39,job.loose!=0u)){
      lod=select(0u,1u,feature<wpp*select(6.4,4.1,job.loose!=0u));
      localSlot=atomicAdd(&totals[lod],1u);
    }
  }
  workgroupBarrier();
  if(lane==0u){bases[0]=atomicAdd(&job.near.count,atomicLoad(&totals[0]));}
  if(lane==1u){bases[1]=atomicAdd(&job.distant.count,atomicLoad(&totals[1]));}
  workgroupBarrier();
  if(localSlot!=0xffffffffu){
    let dst=bases[lod]+localSlot;
    if(dst<job.capacity){visible[dst+lod*job.capacity]=row|(lod<<31u);}
  }
}
`;

// Retain the game's actual 3D shard meshes, colour table and bed edge
// profiles. Change only the packet interpretation and draw submission.
function shapeParts(modules,loose){
  const src=modules.get(loose?'gravel':'scree').shader;
  const start=src.indexOf(loose?'struct Grain{':'struct Cell{');
  const end=src.indexOf(loose?'fn grainLook(':'struct VertexOutput{');
  if(start<0||end<=start)throw Error('Missing rubble geometry definitions');
  let text=src.slice(start,end).replaceAll('cityFxPaint[196].x==102.','true');
  if(loose)text=text.replace('g.basis=','g.at.y=looseY(b); g.basis=');
  else text=text.replace('k.base=(f32(b&65535u)-4096.)/512.;k.crest=(f32(b>>16u)-4096.)/512.;',
    'k.base=bedY(b&65535u);k.crest=bedY(b>>16u);');
  if(!text.includes(loose?'g.at.y=looseY':'k.base=bedY'))throw Error('Wrong height layout');
  return text;
}
const common=header+/*wgsl*/`
struct Light{sun:vec4f,blast:vec4f,vents:array<vec4f,2>}
@group(0) @binding(3) var<storage,read> cityFxPaint:array<vec4f>;
@group(0) @binding(4) var<uniform> lamp:Light;
@group(0) @binding(5) var<uniform> sunMatrix:mat4x4f;
@group(0) @binding(6) var shadow:texture_depth_2d;
@group(0) @binding(7) var compare:sampler_comparison;
@group(0) @binding(8) var patina:texture_2d_array<f32>;
@group(0) @binding(9) var relief:texture_2d_array<f32>;
@group(0) @binding(10) var repeatTex:sampler;
struct Out{
 @builtin(position) clip:vec4f,
 @location(0) at:vec3f,
 @location(1) tint:vec3f,
 @location(2) contrast:f32,
 @location(3) body:vec3f,
 @location(4) @interpolate(flat) material:u32,
}
fn cityFxHash(p:vec2f)->f32{
  var a=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
fn directlyLit(p:vec3f)->f32{
  let q=sunMatrix*vec4f(p,1.);
  let uv=q.xy*vec2f(.5,-.5)+.5;
  if(lamp.sun.w<.5||any(uv<vec2f(.001))||any(uv>vec2f(.999))){return 1.;}
  return textureSampleCompareLevel(shadow,compare,uv,q.z-.00036);
}
@fragment fn tint(i:Out)->@location(0) vec4f{
  let d=camera.at-i.at;
  let face=cross(dpdx(i.at),dpdy(i.at));
  let normal=normalize(select(-face,face,dot(face,d)>=0.)+vec3f(1.e-10));
  let bodyX=dpdx(i.body);let bodyY=dpdy(i.body);
  let axis=abs(cross(bodyX,bodyY));
  let dx=dpdx(i.at);let dy=dpdy(i.at);
  let footprint=max(length(dx),length(dy));
  let m=i.material;
  let metal=m==11u||m==24u||m==29u||m==30u||m==54u||m==55u||(m>=31u&&m<=36u);
  let glass=m==10u||m==47u;
  let wood=m==8u||m==9u||m==15u||m==40u||m==41u;
  let green=m==14u||m==42u||m==3u;
  let rock=m==1u||m==5u||m==6u||m==16u||m==20u||m==21u||m==28u||m==44u;
  let ash=1.-smoothstep(.004,.071,footprint);
  var N=normal;
  var colour=i.tint;
  // Grain coordinates stay locked to a spinning shard. The vertical
  // faces of a pile use the matching side projection instead of long
  // streaks from a top-down texture. Fade individual pits at distance.
  if(ash>.002&&!glass&&!green){
    let side=axis.x>axis.z;
    let top=axis.y>max(axis.x,axis.z);
    let du=select(select(bodyX.xy,bodyX.zy,side),bodyX.xz,top);
    let dv=select(select(bodyY.xy,bodyY.zy,side),bodyY.xz,top);
    let uv=select(select(i.body.xy,i.body.zy,side),i.body.xz,top);
    let layer=select(select(select(select(7,0,rock),1,m==7u||m==13u),6,wood),4,metal);
    let scale=select(vec2f(1.26),vec2f(.81,3.96),wood);
    let detail=clamp(log2(max(1.,512.*max(length(du*scale),length(dv*scale)))),0.,8.9);
    let pores=textureSampleLevel(patina,repeatTex,uv*scale,layer,detail).rgb;
    let micro=textureSampleLevel(relief,repeatTex,uv*scale,layer,detail).rgb;
    let t=normalize(cross(dy,normal)*du.x+cross(normal,dx)*dv.x+vec3f(1.e-11));
    let b=normalize(cross(dy,normal)*du.y+cross(normal,dx)*dv.y+vec3f(1.e-11));
    let variation=(.95*(pores.g-.5)+.54*(pores.b-.5)+.78*(micro.b-.5));
    // In a timber pile the board grain should read as fibres, not a
    // field of alternating light and dark bands on every broken end.
    let strength=select(select(.91,.44,metal),.29,wood);
    colour*=max(.42,1.+variation*ash*strength);
    N=normalize(normal+ash*select(select(.64,.23,metal),.215,wood)*((micro.r-.5)*t+(micro.g-.5)*b));
  }
  let day=1.-camera.service.x;
  let sky=mix(vec3f(.09,.12,.19),vec3f(.419,.452,.506),day)*(.88+.32*N.y);
  let shadowing=directlyLit(i.at+N*.014);
  let direct=max(0.,dot(N,lamp.sun.xyz))*shadowing*day;
  let beam=lamp.blast.xyz-i.at;
  let flash=lamp.blast.w*7.*(.6+max(0.,dot(normalize(beam),N)))/(1.+dot(beam,beam)*.00036);
  ${groundBounce('lamp.vents','i.at','N')}
  let darkened=smoothstep(.02,3.29,-i.at.y);
  let toner=mix(colour,colour*vec3f(.48,.419,.364),darkened);
  let lit=toner*(sky+vec3f(1.25,1.08,.94)*direct+vec3f(1.,.54,.18)*flash)*i.contrast;
  var shard=lit+vec3f(.19,.048,.014)*rebound;
  if(glass||metal){
    let eye=normalize(d);
    let mirror=reflect(-eye,N);
    let glint=pow(max(0.,dot(mirror,lamp.sun.xyz)),select(62.,144.,glass))*shadowing*day;
    let fresnel=pow(max(0.,1.-dot(eye,N)),4.);
    let ambient=vec3f(.137,.213,.312)*(.68+.32*mirror.y)*(.16+.84*day);
    shard+=ambient*(.16+.84*fresnel)*select(.52,1.,glass)+vec3f(.96,.81,.67)*glint*.84;
  }
  let fog=smoothstep(36.,336.,length(d))*.69;
  let haze=mix(vec3f(.065,.093,.119),vec3f(.693,.796,.893),day);
  return vec4f(mix(pow(max(vec3f(.0006),shard),vec3f(.455)),haze,fog),1.);
}
`;
function drawSource(modules,loose){
  const table=loose?'cityFxGranules':'cityFxBank';
  const mesh=loose?'cityFxClasts':'cityFxSpalls';
  const geometry=shapeParts(modules,loose);
  const vertices=loose?/*wgsl*/`
   let g=grainOf(row);
   let q=grainRow(g,vid+select(0u,28u,far),0u);
   o.at=grainPoint(g,q);
   o.material=(cityFxGranules[row*3u+1u]>>16u)&63u;
   o.body=q.xyz*g.scale+vec3f(g.seed,g.seed*18.24,g.seed*4.54);
   let shade=q.w-f32((u32(q.w)>>2u)<<2u);
   o.tint=select(g.tone*shade,vec3f(.43,.388,.336),shade>2.)*(.78+.44*fract(g.seed*11.71));
   o.contrast=.71+.29*grainCrest(g,q);
  `:/*wgsl*/`
   let k=cellOf(row);
   let b=bedCorner(k,vid+select(0u,48u,far),0u);
   o.at=b.at;
   o.body=b.at;o.material=k.mat;
   let mineral=mix(b.colour,cityFxPaint[k.mat].rgb,.26+.26*k.frac.z);
   o.tint=mineral*select(1.,bitcast<f32>(b.grain),b.grain!=0u);
   o.contrast=.53+.39*b.lip;
  `;
  return common+/*wgsl*/`
  @group(0) @binding(1) var<storage,read> ${table}:array<u32>;
  @group(0) @binding(2) var<storage,read> ${mesh}:array<vec4f>;
  ${geometry}
  @vertex fn stone(@builtin(vertex_index) vid:u32,@location(0) uid:u32)->Out{
   var o:Out;
   let row=uid&0x7fffffffu;
   let far=uid>>31u!=0u;
   ${vertices}
   o.clip=camera.matrix*vec4f(o.at,1.);
   return o;
  }`;
}

async function moduleOf(device,label,code){
  const shader=device.createShaderModule({code,label});
  const report=await shader.getCompilationInfo();
  const errors=report.messages.filter(m=>m.type==='error');
  if(errors.length)throw Error(label+' '+errors.map(m=>m.lineNum+' '+m.message).join(' / '));
  return shader;
}

function bind(device,pipe,inputs){
  return device.createBindGroup({layout:pipe.getBindGroupLayout(0),
    entries:inputs.map((resource,binding)=>({binding,resource:resource.size!=null?{buffer:resource}:resource}))});
}

export async function createDistrictRubble(device,res,modules,format,depthFormat){
  const create=(label,size,usage)=>device.createBuffer({label,size,usage});
  const G=GPUBufferUsage,buffers=res.buffers;
  const ranges=create('Live grain ranges',CHIP_LIMIT/16,G.STORAGE|G.COPY_DST);
  const lighting=create('Rubble lighting',64,G.UNIFORM|G.COPY_DST);
  const light=new Float32Array(16);
  const compute=await device.createComputePipelineAsync({label:'District rubble scan',layout:'auto',
    compute:{module:await moduleOf(device,'Rubble visibility',rubbleCull),entryPoint:'compact'}});
  async function material(loose){
    const name=loose?'Grain':'Deposit',capacity=loose?CHIP_LIMIT:BANK_CAP;
    const words=buffers.byName.get(loose?'cityFxGranules':'cityFxBank');
    const shape=buffers.byName.get(loose?'cityFxClasts':'cityFxSpalls');
    if(words.size<capacity*12*(loose?2:1))throw Error('Undersized '+name+' buffer');
    const module=await moduleOf(device,name+' shapes',drawSource(modules,loose));
    const pipeline=await device.createRenderPipelineAsync({label:name+' colour',layout:'auto',
      vertex:{module,entryPoint:'stone',buffers:[{arrayStride:4,stepMode:'instance',
        attributes:[{format:'uint32',offset:0,shaderLocation:0}]}]},
      fragment:{module,entryPoint:'tint',targets:[{format}]},
      primitive:{topology:'triangle-strip',cullMode:'none'},
      depthStencil:{format:depthFormat,depthWriteEnabled:true,depthCompare:'less'}});
    const job=create(name+' counters',48,G.STORAGE|G.INDIRECT|G.COPY_DST|G.COPY_SRC);
    const rows=create(name+' selected indices',capacity*8,G.STORAGE|G.VERTEX|G.COPY_SRC);
    const group=bind(device,compute,[buffers.camera,words,ranges,rows,job]);
    const bg=bind(device,pipeline,[buffers.camera,words,shape,buffers.byName.get('cityFxPaint'),
      lighting,buffers.eye,res.shadowDepthView,res.samplers[28],res.views[18],res.views[14],res.samplers[17]]);
    const args=new Uint32Array([loose?29:33,0,0,0,loose?6:9,0,0,0,0,capacity,+loose,0]);
    const calls=[0,1].map(k=>({pipeline,bindGroups:[bg],vertexBuffers:[rows],rowOffset:k*capacity*4,
       indirect:job,indirectOffset:k*16}));
    return {job,rows,capacity,calls,
      dispatch(pass,n,warm=false){
        args[8]=n;
        device.queue.writeBuffer(job,0,args);
        if(!n&&!warm)return;
        pass.setBindGroup(0,group);
        pass.dispatchWorkgroups(warm?1:loose?n:Math.ceil(n/128));
      }};
  }
  const [flying,ground]=await Promise.all([material(true),material(false)]);
  // Some drivers only finish preparing the shader at the first indirect
  // submission. Warm both LODs before entering the city. Empty jobs ensure
  // this pass cannot contribute a fragment or read an unpopulated grain.
  function warmUp(){
    const enc=device.createCommandEncoder({label:'Prime district debris'});
    const scan=enc.beginComputePass();
    scan.setPipeline(compute);
    for(const set of [flying,ground])set.dispatch(scan,0,true);
    scan.end();
    const target=format=>device.createTexture({size:[1,1],format,usage:GPUTextureUsage.RENDER_ATTACHMENT});
    const color=target(format),depth=target(depthFormat);
    const pass=enc.beginRenderPass({
      colorAttachments:[{view:color.createView(),loadOp:'clear',storeOp:'discard'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}
    });
    for(const set of [flying,ground])for(const c of set.calls){
      pass.setPipeline(c.pipeline);
      pass.setBindGroup(0,c.bindGroups[0]);
      pass.setVertexBuffer(0,set.rows,c.rowOffset);
      pass.drawIndirect(c.indirect,c.indirectOffset);
    }
    pass.end();
    device.queue.submit([enc.finish()]);
    color.destroy();depth.destroy();
  }
  warmUp();
  const stats={active:0,blocks:0,high:0,beds:0,valid:true,grainCapacity:CHIP_LIMIT,bedCapacity:BANK_CAP};
  function stage(view,length,giant,sun,shadows,city,calls){
    const q=rowList(view,CHIP_LIMIT*2);
    stats.valid=q.valid&&q.active<=CHIP_LIMIT&&length<=BANK_CAP&&view.wide===2;
    stats.active=q.active;stats.high=q.high;
    stats.blocks=stats.valid?q.blocks:0;stats.beds=Math.min(BANK_CAP,length);
    if(!stats.blocks&&!stats.beds)return false;
    if(stats.blocks){
      device.queue.writeBuffer(ranges,0,view.blocks,0,stats.blocks);
      calls.push(...flying.calls);
    }
    if(stats.beds)calls.push(...ground.calls);
    light.set(sun,0);light[3]=+shadows;
    if(giant.origin)light.set(giant.origin,4);
    light[5]=(giant.origin?.[1]||0)+12;light[7]=giant.glow||0;
    copyEmitters(light,8,city);
    device.queue.writeBuffer(lighting,0,light);
    return true;
  }
  function prepare(encoder){
    const pass=encoder.beginComputePass({label:'Cull occupied rubble cells'});
    pass.setPipeline(compute);
    flying.dispatch(pass,stats.blocks);ground.dispatch(pass,stats.beds);
    pass.end();
  }
  return {stage,prepare,stats:()=>({...stats})};
}
