// Two-scale glow with a full-resolution light threshold. The four source
// pixels contribute independently, including isolated lamps and sparks.
const blur=/*wgsl*/`
@group(1) @binding(0) var sparks:texture_2d<f32>;
@group(1) @binding(1) var glow:texture_2d<f32>;
@fragment fn halfBright(v:PostOut)->@location(0) vec4f{
  let base=vec2i(v.pos.xy)*2;
  let limit=vec2i(textureDimensions(sceneTex))-1;
  var b=vec3f(0.);
  for(var y=0;y<2;y++){
    for(var x=0;x<2;x++){
      b+=brightKnee(textureLoad(sceneTex,min(limit,base+vec2i(x,y)),0).rgb,params.night);
    }
  }
  return vec4f(b*.25,1.);
}
@fragment fn quarterWide(v:PostOut)->@location(0) vec4f{
  let t=params.texelSize;
  let a=t*vec2f(4.,1.54);let b=t*vec2f(-1.54,4.);
  var light=textureSampleLevel(sceneTex,sceneSampler,v.uv,0.).rgb*4.;
  for(var i=0;i<2;i++){
    let sign=select(-1.,1.,i==1);
    light+=textureSampleLevel(sceneTex,sceneSampler,v.uv+sign*a,0.).rgb*2.;
    light+=textureSampleLevel(sceneTex,sceneSampler,v.uv+sign*b,0.).rgb*2.;
    light+=textureSampleLevel(sceneTex,sceneSampler,v.uv+sign*(a+b)*1.45,0.).rgb;
    light+=textureSampleLevel(sceneTex,sceneSampler,v.uv+sign*(a-b)*1.45,0.).rgb;
  }
  return vec4f(light*(1./16.),1.);
}
`;
const mixBloom=/*wgsl*/`
  if(params.bloom>.001){
    let t=params.texelSize*1.74;
    let s=textureSampleLevel(sparks,sceneSampler,v.uv+t,0.).rgb+
      textureSampleLevel(sparks,sceneSampler,v.uv-t,0.).rgb+
      textureSampleLevel(sparks,sceneSampler,v.uv+t*vec2f(-1.,1.),0.).rgb+
      textureSampleLevel(sparks,sceneSampler,v.uv+t*vec2f(1.,-1.),0.).rgb;
    let wide=textureSampleLevel(glow,sceneSampler,v.uv,0.).rgb;
    col+=(s*.104+wide*.584)*params.bloom*mix(.38,.54,safeNight);
  }
`;
export function createGlow(device,post,swapchainFormat){
  const code=post.code;
  const left=code.indexOf('// Dual-radius'),right=code.indexOf('// Soft HDR');
  if(left<0||right<left)throw Error('Missing postprocess template');
  const source=code.slice(0,left)+mixBloom+code.slice(right)+blur;
  const shader=device.createShaderModule({label:'Street / glow',code:source});
  const extra=device.createBindGroupLayout({label:'Street / light levels',entries:[0,1].map(binding=>({
    binding,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'float'}}))});
  function pipe(entry,format='rgba16float',finish=false){
    return device.createRenderPipeline({
      label:'Street / '+entry,layout:device.createPipelineLayout({bindGroupLayouts:finish?[post.bgl,extra]:[post.bgl]}),
      vertex:{module:shader,entryPoint:'vs_post'},
      fragment:{module:shader,entryPoint:entry,targets:[{format}]},primitive:{topology:'triangle-list'}});
  }
  const bright=pipe('halfBright'),wide=pipe('quarterWide'),finish=pipe('fs_post',swapchainFormat,true);
  let levels=[],sources,blended;
  const resize=(width,height)=>{
    if(levels[0]?.tex.width===Math.ceil(width/2)&&levels[0]?.tex.height===Math.ceil(height/2))return;
    for(const item of levels)item.tex.destroy();
    levels=[2,4].map(s=>{
      const tex=device.createTexture({label:'Bloom 1/'+s,size:[Math.ceil(width/s),Math.ceil(height/s)],format:'rgba16float',
        usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});
      return {tex,view:tex.createView()};
    });
    sources=device.createBindGroup({layout:post.bgl,entries:[
      {binding:0,resource:{buffer:post.uniformBuf}},{binding:1,resource:levels[0].view},{binding:2,resource:post.sampler}]});
    blended=device.createBindGroup({layout:extra,entries:levels.map(({view},binding)=>({binding,resource:view}))});
  };
  function render(encoder,width,height){
    resize(width,height);
    for(let k=0;k<2;k++){
      const pass=encoder.beginRenderPass({label:k?'Wide bloom':'Spark threshold',
        colorAttachments:[{view:levels[k].view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]});
      pass.setPipeline(k?wide:bright);pass.setBindGroup(0,k?sources:post.bindGroup);pass.draw(3);pass.end();
    }
    return {pipeline:finish,bindGroup:blended};
  }
  return {render};
}
