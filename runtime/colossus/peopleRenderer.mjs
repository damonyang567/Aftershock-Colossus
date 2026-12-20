import {wardrobe} from '../../aftershock-src/games/tailor.js';
import {samplePerson,packPose,stride} from './peoplePose.mjs';
import {copyEmitters,groundBounce} from './afterglow.mjs';
import {PEOPLE_COUNT,PERSON_ROW,PERSON as P} from './peopleState.mjs';

const shaderCode=/* wgsl */`
struct Camera {
  at:vec3f, forward:vec3f, up:vec3f, right:vec3f, fov:f32, aspect:f32,
  near:f32, far:f32, time:f32, space:u32, resolution:vec2f, matrix:mat4x4f, service:vec4f,
}
struct Body{joint:array<mat4x4f,16>,dye:array<vec4f,16>}
struct Light{sun:vec4f,blast:vec4f,vents:array<vec4f,2>}
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var<storage,read> frames:array<Body>;
@group(0) @binding(2) var<uniform> light:Light;
@group(0) @binding(3) var<uniform> sunMatrix:mat4x4f;
@group(0) @binding(4) var shadeTex:texture_depth_2d;
@group(0) @binding(5) var shadeSample:sampler_comparison;
struct In{@location(0) p:vec4f,@location(1) n:vec4f,@builtin(instance_index) row:u32}
struct Out{
  @builtin(position) clip:vec4f,@location(0) world:vec3f,@location(1) normal:vec3f,
  @location(2) @interpolate(flat) tint:vec4f,@location(3) height:f32,
  @location(4) rest:vec3f,@location(5) @interpolate(flat) ids:vec3u,
}
@vertex fn personShadow(i:In)->@builtin(position) vec4f{
  let J=frames[i.row].joint[u32(i.p.w)];
  return cam.matrix*vec4f((J*vec4f(i.p.xyz,1.)).xyz,1.);
}
@vertex fn skin(i:In)->Out{
  var o:Out;
  let J=frames[i.row].joint[u32(i.p.w)];
  o.world=(J*vec4f(i.p.xyz,1.)).xyz;
  o.clip=cam.matrix*vec4f(o.world,1.);
  o.normal=(J*vec4f(i.n.xyz,0.)).xyz;
  o.rest=i.p.xyz;
  o.ids=vec3u(u32(i.p.w),u32(i.n.w),u32(frames[i.row].joint[0][2].w));
  o.tint=frames[i.row].dye[u32(i.n.w)];
  o.height=o.world.y-frames[i.row].dye[15].x;
  return o;
}
fn visibility(p:vec3f)->f32{
  let q=sunMatrix*vec4f(p,1.);
  let uv=q.xy*vec2f(.5,-.5)+.5;
  if(light.sun.w<.5||any(uv<vec2f(.001))||any(uv>vec2f(.999))){return 1.;}
  return textureSampleCompareLevel(shadeTex,shadeSample,uv,q.z-.00036);
}
@fragment fn colour(i:Out)->@location(0) vec4f{
  let V=normalize(cam.at-i.world);
  let geo=normalize(i.normal+vec3f(1.e-7));
  let N=select(-geo,geo,dot(geo,V)>0.);
  let L=normalize(light.sun.xyz);
  let shade=visibility(i.world+N*.023);
  let day=1.-cam.service.x;
  let hemi=vec3f(.44,.49,.57)*(.95+.30*N.y);
  let sun=vec3f(1.24,1.08,.92)*shade*max(0.,dot(N,L));
  let spec=pow(max(0.,dot(normalize(V+L),N)),28.)*i.tint.a;
  let rim=pow(1.-min(1.,abs(dot(N,V))),3.);
  let joint=i.ids.x;
  let dye=i.ids.y;
  let style=i.ids.z;
  var cloth=i.tint.rgb;
  let q=i.rest;
  let aa=max(.0005,length(fwidth(q))*.35);
  let near=1.-smoothstep(.012,.052,aa);
  let side=abs(q.x);
  if(dye==0u||dye==1u||dye==5u||dye==9u){
    let fold=.07*sin(86.*q.y+21.*q.x+.55*sin(34.*q.z))+.045*sin(61.*q.y+39.*q.z);
    cloth*=1.+near*fold;
    if(joint==0u&&dye==0u){
      let front=smoothstep(.055,.113,q.z);
      let lining=1.-smoothstep(.0,.004+aa,side);
      let opening=(1.-smoothstep(.0,.016+aa,side-(q.y-.28)*.32))*front;
      let hem=1.-smoothstep(.001,.005+aa,abs(q.y+.034));
      let pocket=(1.-smoothstep(.001,.004+aa,abs(q.y-.031-side*.61)))*smoothstep(.064,.079,side);
      cloth*=1.-.35*hem-.45*pocket*front;
      cloth=mix(cloth,vec3f(.068,.058,.049),lining*front);
      cloth=mix(cloth,select(vec3f(.04,.051,.058),vec3f(.65,.61,.48),style%3u==0u),opening);
      cloth*=1.-.23*smoothstep(.11,.19,side);
    }
  }
  if(joint==1u&&dye==3u){
    let eye=exp(-min(25.,dot(vec2f(side-.032,q.y-.089)*vec2f(39.,77.),vec2f(side-.032,q.y-.089)*vec2f(39.,77.))));
    let chin=smoothstep(.002,.019,.023+side*.49-q.y);
    cloth*=1.-.49*eye;
    if(style==2u||style==3u||style==6u){
      cloth=mix(cloth,vec3f(.036,.021,.016),chin*smoothstep(-.007,.023,q.z)*.68);
    }
  }
  if(dye==4u){cloth*=.93+.16*near*sin(q.x*505.+q.z*342.+sin(31.*q.y));}
  var radiance=(cloth*(hemi+sun)+.36*spec*shade+.035*rim)*mix(vec3f(.16,.24,.43),vec3f(1.),day);
  let beam=light.blast.xyz-i.world;
  radiance+=vec3f(1.,.49,.12)*i.tint.rgb*(.7+max(0.,dot(normalize(beam),N)))*light.blast.w*7./(1.+dot(beam,beam)*.00036);
  ${groundBounce('light.vents','i.world','N')}
  radiance+=vec3f(.581,.146,.044)*cloth*rebound;
  radiance*=.6+.4*smoothstep(0.,.36,i.height);
  let far=smoothstep(27.,300.,length(cam.at-i.world));
  let sky=mix(vec3f(.074,.093,.135),vec3f(.67,.79,.9),day);
  return vec4f(mix(pow(max(vec3f(.001),radiance),vec3f(.455)),sky,far*.57),1.);
}
`;

const maxCount=Math.max(...Object.values(PEOPLE_COUNT));
export async function createPeopleRenderer(device,res,format,depthFormat){
  const module=device.createShaderModule({label:'Street people · animated clothing',code:shaderCode});
  const errs=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
  if(errs.length)throw new Error('Crowd shader '+errs.map(m=>m.lineNum+' '+m.message).join(' | '));
  const buffers=[{arrayStride:32,attributes:[0,16].map((offset,shaderLocation)=>({offset,format:'float32x4',shaderLocation}))}];
  const [pipe,shadow]=await Promise.all([false,true].map(cast=>device.createRenderPipelineAsync({
    label:cast?'Pedestrian shadows':'Pedestrian coats',layout:'auto',
    vertex:{module,entryPoint:cast?'personShadow':'skin',buffers},
    ...(!cast?{fragment:{module,entryPoint:'colour',targets:[{format}]}}:{}),
    primitive:{topology:'triangle-strip',cullMode:'none'},
    depthStencil:{format:depthFormat,depthWriteEnabled:true,depthCompare:'less',...(cast?{depthBias:2,depthBiasSlopeScale:1.5}:{})}
  })));
  const create=(label,size,usage)=>device.createBuffer({label,size,usage:usage|GPUBufferUsage.COPY_DST});
  const lighting=create('Street light',64,GPUBufferUsage.UNIFORM);
  const light=new Float32Array(16);
  function mesh(plain){
    const cloth=wardrobe(plain),vb=create('Street wardrobe',cloth.byteLength,GPUBufferUsage.VERTEX);
    device.queue.writeBuffer(vb,0,cloth);
    return {vertexBuffers:[vb],vertexCount:cloth.length/8};
  }
  const hd=mesh(false),low=mesh(true);
  function packet(shape){
    const data=new Float32Array(maxCount*stride);
    const storage=create('Pedestrian poses',data.byteLength,GPUBufferUsage.STORAGE);
    function entry(pipeline,cast){
      const resources=[{buffer:cast?res.buffers.sunCamera:res.buffers.camera},{buffer:storage}];
      if(!cast)resources.push({buffer:lighting},{buffer:res.buffers.eye},res.shadowDepthView,res.samplers[28]);
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:resources.map((resource,binding)=>({binding,resource}))});
      return {pipeline,bindGroups:[group],...cast?low:shape,instanceCount:0};
    }
    const row=entry(pipe,false),depth=entry(shadow,true);
    return {data,count:0,flush(calls,shadows,shadowCalls){
      if(!this.count)return;
      device.queue.writeBuffer(storage,0,data,0,this.count*stride);
      row.instanceCount=depth.instanceCount=this.count;calls.push(row);
      if(shadows)shadowCalls.push(depth);
    }};
  }
  const near=packet(hd),far=packet(low);
  const actors=Array.from({length:maxCount},()=>({}));
  let last=-1,lastMap=-1,stats={visible:0};
  return {stats:()=>({...stats}),draw(snap,map,cam,sun,giant,shadows,calls,shadowCalls,dt,city){
    if(!snap?.data||!PEOPLE_COUNT[map]){
      last=-1;stats={visible:0};return;
    }
    const f=cam.forward,u=cam.up,r=cam.right;
    const {data:d,tick}=snap;
    const reset=tick<last||last<0||map!==lastMap;
    const blend=1-Math.exp(-Math.max(0,dt)*32);
    const tan=Math.tan(cam.fov*.5),wide=tan*cam.aspect;
    const yPixels=cam.resolution[1]*.5/tan;
    const end=Math.min(288,Math.max(155,yPixels*.43));
    const limit=Math.min(d.length,maxCount*PERSON_ROW);
    const now=tick/60;
    let closest=Infinity,id=-1,running=0,flying=0,grounded=0;
    near.count=far.count=0;
    for(let i=0;i<limit;i+=PERSON_ROW){
      if(!d[i+8])continue;
      const x=d[i]-cam.at[0],y=d[i+1]+.92-cam.at[1],z=d[i+2]-cam.at[2];
      const depth=x*f[0]+y*f[1]+z*f[2];
      if(depth< -2||depth>end||Math.abs(x*r[0]+z*r[2])>wide*depth+2.7||
        Math.abs(x*u[0]+y*u[1]+z*u[2])>tan*depth+2.4)continue;
      const dist2=x*x+y*y+z*z;
      if(dist2>end*end||dist2<.17)continue;
      const actor=actors[i/PERSON_ROW];
      samplePerson(actor,d,i,blend,tick,reset);
      if(dist2<closest){closest=dist2;id=actor.id;}
      const batch=depth<Math.min(44,Math.max(18,yPixels*.057))?near:far;
      packPose(batch.data,(batch.count++)*stride,actor,now);
      if(actor.state===P.FLEE)running++;
      if(actor.state===P.AIR)flying++;
      if(actor.state>=P.DOWN)grounded++;
    }
    last=tick;lastMap=map;
    const visible=near.count+far.count;
    stats={tick,visible,near:near.count,far:far.count,closest:id<0?null:Math.sqrt(closest),id,running,flying,grounded};
    if(!visible)return;
    light.set(sun,0);light[3]=shadows?1:0;
    const g=giant.g;
    const sourceY=giant.glow>0&&giant.origin?Math.max(g.y,giant.origin[1]):g?.y||0;
    light[4]=g?.x||0;light[5]=sourceY+12;light[6]=g?.z||0;light[7]=giant.glow||0;
    copyEmitters(light,8,city);
    device.queue.writeBuffer(lighting,0,light);
    near.flush(calls,shadows,shadowCalls);far.flush(calls,shadows,shadowCalls);
  }};
}
