// Procedural, world-space volume. The half-resolution pass integrates
// fire and ash along the camera ray. Its first visible depth is then
// tested against the full-resolution buildings, player and debris.
import {CLOUD_END,plumeProfile,visibleCloud} from './cloudProfile.mjs';
export {CLOUD_END};
const source=/* wgsl */`
struct Camera {
  at:vec3f,forward:vec3f,up:vec3f,right:vec3f,fov:f32,aspect:f32,
  near:f32,far:f32,time:f32,space:u32,resolution:vec2f,matrix:mat4x4f,service:vec4f,
}
struct EventData { origin:vec4f, sun:vec4f, profile:vec4f, limits:vec4f, wind:vec4f }
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var<uniform> event:EventData;
@group(0) @binding(2) var turb:texture_3d<f32>;
@group(0) @binding(3) var interp:sampler;
@group(0) @binding(4) var hotTex:texture_2d<f32>;
@group(0) @binding(5) var hitTex:texture_2d<f32>;
@group(0) @binding(6) var fogSampler:sampler;

struct Screen { @builtin(position) p:vec4f, @location(0) uv:vec2f }
@vertex fn screen(@builtin(vertex_index) i:u32)->Screen {
  let v=array<vec2f,3>(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.))[i];
  return Screen(vec4f(v,0.,1.),v);
}
fn direction(q:vec2f)->vec3f {
  return normalize(cam.forward+(cam.right*q.x*cam.aspect+cam.up*q.y)*tan(cam.fov*.5));
}
fn hashV(q:vec2f)->f32{
  var p=fract(q.xyx*vec3f(.134,.172,.168));
  p+=dot(p,p.zxy+31.62);
  return fract((p.x+p.y)*p.z);
}
struct Medium { @location(0) c:vec4f, @location(1) distanceM:f32 }
fn sampleCell(p:vec3f)->vec4f {
  return textureSampleLevel(turb,interp,p,0.);
}
@fragment fn volume(i:Screen)->Medium {
  let d=direction(i.uv);
  let eye=cam.at-event.origin.xyz;
  let t=event.origin.w;
  let rise=event.profile.w;
  let coreR=(57.+6.*t)*rise;
  let capR=event.profile.y;
  let height=event.profile.x;
  let halfH=event.profile.z;
  let radius=event.limits.z;
  let wind=event.wind.xy;
  let clearance=event.wind.z;
  let groundTime=event.wind.w;
  let entrain=smoothstep(3.,23.,clearance)*smoothstep(.0,.31,groundTime)*(1.-smoothstep(1.4,2.56,t));
  let reach=min(clearance+height*.45,141.*groundTime);
  let lo=vec3f(-radius,event.limits.x,-radius);
  let hi=vec3f(radius+wind.x,event.limits.y,radius+wind.y);
  let safeD=select(d,vec3f(.000001),abs(d)<vec3f(.000001));
  let qa=(lo-eye)/safeD;
  let qb=(hi-eye)/safeD;
  let a=min(qa,qb);
  let b=max(qa,qb);
  let t0=max(.3,max(a.x,max(a.y,a.z)));
  let t1=min(b.x,min(b.y,b.z));
  if(t>=event.limits.w||t<.012||t1<=t0){discard;}
  let stepM=max(1.08,(t1-t0)/39.8);
  let seed=hashV(floor(i.p.xy))-.5;
  var depth=t0+stepM*(.47+.65*seed);
  let heat=1.-smoothstep(.69,2.43,t);
  let column=1.-smoothstep(1.1,3.1,t);
  let crownLife=1.-smoothstep(2.51,event.limits.w,t);
  let veilLife=smoothstep(.53,1.17,t)*(1.-smoothstep(1.32,2.82,t));
  let lift=height*.58;
  let sun=normalize(event.sun.xyz);
  let day=1.-cam.service.x;
  let windAge=min(t,3.)*.17+max(0.,t-3.)*.048;
  let base=vec3f(.102,.081,.083);
  let haze=mix(vec3f(.138,.148,.181),vec3f(.516,.498,.464),day);
  let edge=mix(vec3f(.278,.226,.222),vec3f(.894,.797,.694),day);
  var transmission=1.;
  var col=vec3f(0.);
  var front=0.;
  var hasDepth=false;
  for(var j=0;j<40;j++){
    if(depth>=t1||transmission<.013){break;}
    let pos=eye+d*depth;
    let alt=pos.y;
    depth+=stepM;
    let y=(alt-height)/halfH;
    let centre=pos.xz-wind*smoothstep(0.,height,alt);
    let radial=length(centre);
    let r=radial/capR;
    let side=centre/max(.02,radial);
    let lobe=.059*sin(9.*side.x+5.*side.y+t*.47)+.048*sin(13.*side.y-5.*side.x);
    let roll=.074*sin(15.*side.x+16.*side.y+t*.76);
    let rim=1.-length(vec2f((r-.688-lobe)/.452,(y+.086+roll)/.778));
    let dome=1.-length(vec2f(r/.954,(y-.324)/1.064));
    let crown=max(rim,dome);
    let stalkR=rise*(14.+13.*exp(-.042*max(0.,alt))+5.4*t)+5.*max(0.,y+1.);
    let vein=1.-max(radial/stalkR,abs(alt-lift)/max(.3,height*.51));
    let fireball=1.-length(vec2f(radial,alt-rise*(19.+17.*t))/vec2f(coreR,coreR*.97));
    // A short-lived pressure condensation skirt under the billowing
    // head. It rolls and tears in the same 3-D medium as the smoke.
    let skirt=1.-length(vec2f((r-.879-.187*t-lobe*.39)/.214,(y+.997+roll*.64)/.179));
    let groundY=alt+clearance;
    var soil=-1.;
    if(entrain>0.&&groundY<reach+12.){
      let skirtR=(15.+18.*exp(-.058*max(0.,groundY)))*(1.+lobe+.13*sin(.18*groundY-6.*groundTime));
      soil=1.-max(radial/skirtR,abs(groundY-.41*reach)/max(.1,.62*reach));
    }
    let stemEnvelope=max(vein*column-.64*(1.-column),soil*entrain-.7*(1.-entrain));
    let envelope=max(max(crown,skirt*veilLife-.7*(1.-veilLife)),max(stemEnvelope,fireball*heat-.78*(1.-heat)));
    if(envelope<-.39||groundY< -7.){continue;}
    // Toroidal roll: the hot underside moves outwards while the crest
    // moves away from the street. All samples stay in world coordinates.
    let turn=min(3.,t)*1.26+max(0.,t-3.)*.265-1.78*r+.76*y;
    let curl=vec2f(cos(turn),sin(turn))*min(16.,.26*capR);
    let flow=vec3f(centre.x+side.x*curl.x,alt-.81*height+curl.y,centre.y+side.y*curl.x);
    let q=flow/max(46.,.98*capR)+vec3f(.027*t,-windAge,.03*t);
    let vec=sampleCell(q*.405);
    let st=q*.87+(vec.yzw-.5)*.126;
    let billow=sampleCell(st);
    let small=sampleCell(q*1.84+billow.yxw*.137);
    let n=dot(billow,vec4f(.542,.241,.135,.082))-.5;
    let noise=(n+.175*(small.g-.5))*.789+.507*(vec.x-.5);
    let turbulent=max(0.,envelope+noise);
    let fireAge=1.-smoothstep(.26,1.75,t);
    let ageNoise=smoothstep(3.,10.,t)*(.229+.395*small.r);
    let crownDensity=smoothstep(-.183,.428,crown+noise-ageNoise)*crownLife;
    let coreDensity=smoothstep(-.112,.438,fireball+noise)*heat;
    let stem=smoothstep(-.19,.439,vein+noise*.94)*column;
    let veil=.49*veilLife*smoothstep(-.095,.75,skirt+noise*1.34);
    let dustTail=.57*entrain*smoothstep(-.12,.57,soil+noise);
    var density=max(max(veil,dustTail),max(crownDensity,max(stem,coreDensity)));
    density*=smoothstep(-6.,5.,groundY);
    // Reveal the rising shoulders as the hot stem is drawn upwards.
    density*=1.-smoothstep(1.45,2.67,t)*(1.-smoothstep(29.,88.,alt));
    density*=smoothstep(2.5,21.,depth-stepM);
    density*=1.-smoothstep(3.36,event.limits.w,t)+.212*(1.-smoothstep(3.3,5.54,t));
    if(density<.008){continue;}
    let litSample=sampleCell(st+sun*.074);
    let delta=dot(billow-litSample,vec4f(.74,.43,.17,.08));
    let outward=normalize(vec3f(side.x*(r-.473),.62*y,side.y*(r-.473))+vec3f(.0001));
    let diffuse=clamp(.27+1.8*delta+.39*dot(outward,sun)+.202*y,0.,1.);
    let scatter=pow(clamp(.34+.65*dot(d,sun),0.,1.),5.);
    let hot=clamp(max(fireball+.53*noise,.734-.63*y-.42*r+noise*1.63)-.258*t,0.,1.);
    let eddy=clamp(.31+1.43*n+.56*small.y+.23*delta,0.,1.);
    let temp=clamp((.451*hot+.328*eddy+.304*fireAge+.161*coreDensity+.49*n)*heat,0.,1.);
    var shade=mix(base,haze,clamp(.31+.64*diffuse+.17*eddy-.14*turbulent,0.,1.));
    shade+=edge*(.36*diffuse*diffuse+.12*scatter);
    shade+=vec3f(.67,.165,.038)*smoothstep(.025,.58,temp);
    let internal=max(0.,.6-.38*y-.347*r+1.08*noise);
    let furnace=pow(min(internal,1.),2.2)*(1.-smoothstep(.89,2.69,t));
    let pockets=smoothstep(.32,.77,.42+1.23*n+.27*(small.y-.5)+.6*delta);
    shade+=vec3f(.72,.168,.024)*furnace*(.55+1.204*pockets);
    let flame=mix(vec3f(.64,.052,.014),vec3f(2.32,1.13,.174),smoothstep(.48,.899,temp));
    shade=mix(shade,flame,smoothstep(.477,.76,temp));
    shade+=vec3f(1.75,1.52,1.04)*smoothstep(.842,.994,temp);
    let coldDust=mix(vec3f(.146,.103,.092),vec3f(.52,.404,.293),.75*day+.25*diffuse);
    let reflected=vec3f(.42,.171,.047)*heat*smoothstep(-clearance-1.,4.,alt);
    shade=mix(shade,coldDust*(.64+.59*eddy)+reflected,smoothstep(.0,.25,dustTail)*(1.-smoothstep(.01,.27,coreDensity)));
    let vapour=mix(vec3f(.273,.224,.212),vec3f(.971,.915,.833),day);
    shade=mix(shade,vapour*(.73+.38*diffuse+.21*small.r)+vec3f(.58,.24,.034)*heat,
       smoothstep(0.,.174,veil)*(1.-smoothstep(.015,.38,crownDensity)));
    shade=mix(shade,haze,smoothstep(4.,event.limits.w,t)*.47);
    let opacity=1.-exp(-stepM*density*(.111+.083*fireAge));
    if(!hasDepth&&opacity>.018){front=max(.25,depth-stepM);hasDepth=true;}
    col+=transmission*shade*opacity;
    transmission*=1.-opacity;
  }
  // At the epicentre a normal observer ray crosses the full hot column.
  // Adapt transmission locally in the ascending eye view. Premultiplied
  // colour and coverage stay in lockstep, keeping the same depth test.
  let open=event.sun.w*(1.-smoothstep(2.16,3.46,t));
  let surround=smoothstep(.31,1.5,length(i.uv));
  let exposure=mix(1.,.097+.16*surround+.19*(1.-smoothstep(.024,.29,t)),open);
  let alpha=(1.-transmission)*exposure;
  col*=exposure;
  if(!hasDepth||alpha<.016){discard;}
  return Medium(vec4f(col,alpha),front*alpha);
}
struct Pixel { @location(0) color:vec4f, @builtin(frag_depth) depth:f32 }
@fragment fn composeVolume(i:Screen)->Pixel {
  let uv=i.uv*vec2f(.5,-.5)+.5;
  let c=textureSampleLevel(hotTex,fogSampler,uv,0.);
  let dist=textureSampleLevel(hitTex,fogSampler,uv,0.).x/max(.002,c.a);
  if(c.a<.012||dist<.2){discard;}
  let clip=cam.matrix*vec4f(cam.at+direction(i.uv)*dist,1.);
  return Pixel(c,clamp(clip.z/clip.w,0.,1.));
}
`;

// Four repeatable octave bands packed into one tileable 64³ volume.
export function cloudTexture(){
  const size=64,grid=new Uint8Array(size*size*size*4);
  let seed=621496346;
  for(let k=0;k<4;k++){
    const f=8<<k,mask=f-1;
    const lattice=new Uint8Array(f**3);
    for(let j=0;j<lattice.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      lattice[j]=seed>>>24;
    }
    const lerp=(a,b,t)=>a+(b-a)*t,fade=t=>t*t*(3-2*t);
    const edge=i=>Math.floor(i*f/size);
    const weight=i=>fade((i*f/size)%1);
    for(let z=0;z<size;z++){
      const zz=edge(z),z0=zz*f*f,z1=((zz+1)&mask)*f*f,dz=weight(z);
      for(let y=0;y<size;y++){
        const yy=edge(y),y0=yy*f,y1=((yy+1)&mask)*f,dy=weight(y);
        for(let x=0;x<size;x++){
          const x0=edge(x),x1=(x0+1)&mask,dx=weight(x);
          const a=lerp(lattice[z0+y0+x0],lattice[z0+y0+x1],dx),b=lerp(lattice[z0+y1+x0],lattice[z0+y1+x1],dx);
          const c=lerp(lattice[z1+y0+x0],lattice[z1+y0+x1],dx),d=lerp(lattice[z1+y1+x0],lattice[z1+y1+x1],dx);
          grid[4*((z*size+y)*size+x)+k]=Math.round(lerp(lerp(a,b,dy),lerp(c,d,dy),dz));
        }
      }
    }
  }
  return grid;
}

export async function createPlume(device,res,format,depthFormat,campus=false){
  const module=device.createShaderModule({label:'World fire and ash column',code:source});
  const issues=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
  if(issues.length)throw Error('Plume shader '+issues.map(m=>m.lineNum+' '+m.message).join(' | '));
  const vertex={module,entryPoint:'screen'};
  const [march,blend]=await Promise.all([
    device.createRenderPipelineAsync({label:'Hot gas integration',layout:'auto',vertex,
      fragment:{module,entryPoint:'volume',targets:[{format:'rgba16float'},{format:'r16float'}]}}),
    device.createRenderPipelineAsync({label:'Depth tested plume',layout:'auto',vertex,
      fragment:{module,entryPoint:'composeVolume',targets:[{format,blend:{
        color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
        alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}}}]},
      depthStencil:{format:depthFormat,depthWriteEnabled:false,depthCompare:'less-equal'}})
  ]);
  const noise=device.createTexture({label:'Seamless turbulence',size:[64,64,64],dimension:'3d',format:'rgba8unorm',
    usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING});
  device.queue.writeTexture({texture:noise},cloudTexture(),{bytesPerRow:256,rowsPerImage:64},[64,64,64]);
  const sampler=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',addressModeW:'repeat',
    minFilter:'linear',magFilter:'linear'});
  const other=device.createSampler({minFilter:'linear',magFilter:'linear'});
  const event=device.createBuffer({size:80,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const data=new Float32Array(20);
  const camera={binding:0,resource:{buffer:res.buffers.camera}};
  const entry=device.createBindGroup({layout:march.getBindGroupLayout(0),entries:[camera,
    {binding:1,resource:{buffer:event}},{binding:2,resource:noise.createView()},{binding:3,resource:sampler}]});
  let buffers=null,group=null,rect='',w=0,h=0,count=0,shown=false,elapsed=null;
  const call={pipeline:blend,bindGroups:[null],vertexCount:3,instanceCount:1};
  function size(cam,inside){
    // Ascending inside the fireball exposes the plume at only a small
    // fraction of its exterior opacity. Keep the original ray length,
    // 40 depth samples and full scene depth test at both resolutions.
    const width=Math.round(Math.min(inside?512:704,cam.resolution[0]*.58,cam.aspect*(inside?352:472))/32)*32;
    const height=Math.max(64,Math.round(width/cam.aspect));
    const key=width+'/'+height;
    if(key===rect)return;
    if(buffers)for(const b of buffers)b.texture.destroy();
    rect=key;w=Math.max(64,width);h=height;
    buffers=['rgba16float','r16float'].map(format=>{
      const texture=device.createTexture({label:'Half resolution gas '+format,format,size:[w,h],
        usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT});
      return {texture,view:texture.createView()};
    });
    group=device.createBindGroup({layout:blend.getBindGroupLayout(0),entries:[camera,
      {binding:4,resource:buffers[0].view},{binding:5,resource:buffers[1].view},{binding:6,resource:other}]});
    call.bindGroups[0]=group;
  }
  function draw(giant,cam,sun,calls,fx){
    shown=false;
    elapsed=giant.cloud?.age??null;
    if(!giant.cloud)return;
    const {age,origin}=giant.cloud;
    const p=plumeProfile(age,origin[1]);
    if(!p||!visibleCloud(cam,origin,p))return;
    const inside=campus&&giant.first&&giant.waveSeed===giant.cloud.seed&&age<3.36;
    size(cam,inside);shown=true;count++;
    data.set(origin,0);data[3]=age;data.set(sun,4);
    data[7]=giant.first&&giant.waveSeed===giant.cloud.seed?1:0;
    const hit=fx?.pressure;
    const soilAge=hit&&hit.seed===giant.cloud.seed&&hit.soilAt!=null?Math.max(0,(fx.tick-hit.soilAt)/60):0;
    data.set([p.height,p.cap,p.half,p.rise,p.base,p.top,p.radius,CLOUD_END,p.dx,p.dz,p.clearance,soilAge],8);
    device.queue.writeBuffer(event,0,data);
    const encoder=device.createCommandEncoder({label:'Volumetric plume'});
    const pass=encoder.beginRenderPass({colorAttachments:buffers.map(({view})=>({
      view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]
    }))});
    pass.setPipeline(march);pass.setBindGroup(0,entry);pass.draw(3);pass.end();
    device.queue.submit([encoder.finish()]);calls.push(call);
  }
  return {draw,stats:()=>({w,h,count,shown,age:elapsed})};
}
