// Shade the visible street once. Walls may cover one another a dozen times,
// and an explosion can expose millions of small back-to-back cells. A depth
// pass keeps their exact nearest surface but defers the material work until
// the result is known. Both passes use the SAME frame's camera and poses.
import {createPipeline} from '../draw.mjs';
const layout={arrayStride:4,stepMode:'instance',attributes:[{shaderLocation:0,offset:0,format:'uint32'}]};

// Store camera-space range at full float precision plus a compact face code.
// The index uses 13 body bits, NOT the span ID, so even the final page of
// the 6,914,048-row moving table fits. Axis and sign are in local space.
function geometry(table,isMoving){
  return /*wgsl*/`
struct SurfaceHit {
  @builtin(position) pos:vec4f,
  @location(0) @interpolate(flat) tag:u32
}
@vertex fn main_mark(@builtin(vertex_index) vertexId:u32,@location(0) addr:u32)->SurfaceHit{
  let cell=${table}[addr/3u];
  let axis=addr%3u;
  let stock=cell.w&127u;
  let body=${isMoving?'(cell.w>>8u)&8191u':'0u'};
  if(stock==0u||underFoot(cell,camera.at.y)||${isMoving?'isHiddenBody(body)':'shipAboard[0]!=0u'}){
    return SurfaceHit(vec4f(0.,0.,2.,1.),0u);
  }
  let ends=gridEnds(cell.xyz);
  let lo=ends[0];let hi=ends[1];
  let centre=(lo+hi)*.5;
  var eye=camera.at;
  var transform:mat4x4f;
  if(body!=0u){
    transform=cityFxFrames[body];
    eye=(vec4f(camera.at-transform[3].xyz,0.)*transform).xyz;
  }
  let plus=eye[axis]>centre[axis];
  let pick=vec3<bool>(plus,(vertexId&1u)!=0u,(vertexId&2u)!=0u);
  let corner=select(select(pick,pick.zxy,axis==1u),pick.yzx,axis==2u);
  var p=select(lo,hi,corner);
  if(body!=0u){p=(transform*vec4f(p,1.)).xyz;}
  let tag=axis|(stock<<2u)|select(0u,512u,plus)|(body<<10u);
  return SurfaceHit(camera.matrix*vec4f(p,1.),tag);
}
@fragment fn frag_mark(h:SurfaceHit)->@location(0) vec2u{
  return vec2u(bitcast<u32>(1./h.pos.w),h.tag);
}
`;
}
const lighting=/*wgsl*/`
@group(2) @binding(32) var cityFaceBuffer:texture_2d<u32>;
struct ScreenRay {
  @builtin(position) pos:vec4f,
  @location(0) ray:vec3f
}
@vertex fn main_lighting(@builtin(vertex_index) j:u32)->ScreenRay{
  let p=vec2f(f32((j<<1u)&2u),f32(j&2u))*2.-1.;
  let f=normalize(camera.forward);
  let r=normalize(cross(f,camera.up));
  let up=cross(r,f);
  let ray=f+tan(.5*camera.fov)*(p.x*camera.aspect*r+p.y*up);
  return ScreenRay(vec4f(p,1.,1.),ray);
}
@fragment fn frag_lighting(q:ScreenRay)->@location(0) vec4f{
  let hit=textureLoad(cityFaceBuffer,vec2i(q.pos.xy),0).xy;
  let tag=hit.y;
  let axis=tag&3u;
  let body=tag>>10u;
  var o:VertexOutput;
  o.at=camera.at+q.ray*bitcast<f32>(hit.x);
  o.base=o.at;
  o.key=tag&1023u;
  o.nx=vec3f(0.);
  o.nx[axis]=select(-1.,1.,(tag&512u)!=0u);
  if(body!=0u){
    let pose=cityFxFrames[body];
    o.nx=(pose*vec4f(o.nx,0.)).xyz;
    o.base=(vec4f(o.at-pose[3].xyz,0.)*pose).xyz;
  }
  return lightVisibleFace(o);
}
`;
export function lightingSource(template){
  const start=/@fragment\s+fn\s+frag_moving\s*\(o:\s*VertexOutput\)\s*->\s*@location\(0\)\s*vec4f/;
  if(!start.test(template))throw Error('Moving surface lighting unavailable');
  // At an occlusion edge a texture derivative would sample another object's
  // UVs. Estimate texture footprint on this face using its own viewing angle.
  return template.replace(start,'fn lightVisibleFace(o:VertexOutput)->vec4f')
    .replace('let pat = textureSample(patinaMap, repeatSampler, uv * uvScale, layer).rgb;',`
      let texPixel=dist*2.*tan(camera.fov*.5)/max(camera.resolution.y,1.);
      let atAngle=max(.11,abs(dot(nGeo,toEye))/max(dist,.0001));
      let detail=log2(max(.83,texPixel*uvScale*f32(textureDimensions(patinaMap).x)*inverseSqrt(atAngle)));
      let pat=textureSampleLevel(patinaMap,repeatSampler,uv*uvScale,layer,detail).rgb;`)
    .replace('let rel = textureSample(reliefMap, repeatSampler, uv * uvScale, layer).rgb;',
      'let rel=textureSampleLevel(reliefMap,repeatSampler,uv*uvScale,layer,detail).rgb;')+lighting;
}

export async function createSurface(device,res,shaders,visibility,format,depthFormat){
  const tmp={...res,views:{...res.views}};
  let target,refresh;
  tmp.onCityTarget=fn=>{refresh=fn};
  function resize(width,height){
    if(width===target?.width&&height===target?.height)return;
    const old=target;
    target=device.createTexture({label:'Street / closest physical surface',size:[width,height],format:'rg32uint',
      usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});
    tmp.views[32]=target.createView();refresh?.();
    old?.destroy();
  }
  resize(1,1);
  async function pipeline(name,source,pipeline,type,instanceLayout){
    const sm=device.createShaderModule({label:'Street / '+name,code:source});
    const log=await sm.getCompilationInfo();
    const error=log.messages.filter(m=>m.type==='error');
    if(error.length)throw Error(error.slice(0,4).map(m=>m.lineNum+' '+m.message).join(' / '));
    return createPipeline(device,{name,pipeline,instanceLayout,opaque:true},sm,source,tmp,type,depthFormat);
  }
  const material=shaders.get('moving').source;
  const [still,loose,lit]=await Promise.all([
    pipeline('mark',shaders.get('fixed').source+geometry('cityFxSolids',false),{topology:'triangle-strip'},'rg32uint',layout),
    pipeline('mark',material+geometry('cityFxLoose',true),{topology:'triangle-strip'},'rg32uint',layout),
    pipeline('lighting',lightingSource(material),{topology:'triangle-list',depthCompare:'greater',depthWriteEnabled:false},format)
  ]);
  const shade={pipeline:lit.pipeline,bindGroups:lit.bindGroups,vertexCount:3,instanceCount:1};
  function encode(encoder,depthView){
    const pass=encoder.beginRenderPass({label:'Street depth and material',
      colorAttachments:[{view:tmp.views[32],loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}],
      depthStencilAttachment:{view:depthView,depthLoadOp:'clear',depthClearValue:1.,depthStoreOp:'store'}});
    function render(pipe,draw){
      pass.setPipeline(pipe.pipeline);
      for(let i=0;i<pipe.bindGroups.length;i++)pass.setBindGroup(i,pipe.bindGroups[i]);
      pass.setVertexBuffer(0,draw.vertexBuffers[0]);
      pass.drawIndirect(draw.indirect,draw.indirectOffset);
    }
    render(still,visibility.fixed.main);
    render(loose,visibility.moving.main);
    pass.end();
  }
  return {resize,shade,encode};
}
