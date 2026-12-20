// World-space fireball, condensation cap and expanding pressure front.
// The renderer consumes a transform event; damage is computed separately
// in physics.mjs even when a burst is off screen.
import {ease,TAU} from './rig.mjs';
import {FIRE} from './timing.mjs';
import {steamTrail,impactTrails} from './trails.mjs';
import {collapseDust} from './collapseDust.mjs';
import {panelTrails} from './facade.mjs';
// Four close pressure sheets can cover the same pixel many times. Bake
// the three correlated 2-D noise bands once, keeping phase and distortion
// continuous in world coordinates. This does not replace the 3-D plume.
const bank=/* wgsl */`
@group(0) @binding(1) var billowMap:texture_2d<f32>;
@group(0) @binding(2) var sootSampler:sampler;
@group(0) @binding(3) var field:texture_storage_2d<rgba8unorm,write>;
fn noiseWrap(p:vec2f,n:f32)->f32{
  let t=floor(p);
  let k=t-floor(t/n)*n;
  let j=select(k+1.,vec2f(0.),k+1.>=vec2f(n));
  let g=fract(p);let f=g*g*(3.-2.*g);
  return mix(mix(hash21(k),hash21(vec2f(j.x,k.y)),f.x),
      mix(hash21(vec2f(k.x,j.y)),hash21(j),f.x),f.y);
}
@compute @workgroup_size(8,8) fn prepareBillows(@builtin(global_invocation_id) id:vec3u){
  let p=(vec2f(id.xy)+.5)*(32./1024.);
  let a=noiseWrap(p,32.);
  let b=noiseWrap(p*(91./32.)+a*1.73,91.);
  let c=noiseWrap(p*(228./32.)-b*.85,228.);
  textureStore(field,vec2i(id.xy),vec4f(.525*a+.32*b+.155*c,a,b,c));
}
`;
async function bake(device,module){
 const texture=device.createTexture({label:'Pressure front / turbulence',format:'rgba8unorm',size:[1024,1024],
    usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING});
 const pipeline=await device.createComputePipelineAsync({label:'Pressure front / bands',layout:'auto',
    compute:{module,entryPoint:'prepareBillows'}});
 const view=texture.createView(),group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:3,resource:view}]});
 const encoder=device.createCommandEncoder({label:'Prepare turbulence field'}),pass=encoder.beginComputePass();
 pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(128,128);pass.end();
 device.queue.submit([encoder.finish()]);
 const sampler=device.createSampler({addressModeU:'repeat',addressModeV:'repeat',minFilter:'linear',magFilter:'linear'});
 return [{binding:1,resource:view},{binding:2,resource:sampler}];
}
const shaderSource=campus=>/* wgsl */`
struct Camera {
  at:vec3f, forward:vec3f, up:vec3f, right:vec3f, fov:f32, aspect:f32,
  near:f32, far:f32, time:f32, space:u32, resolution:vec2f, matrix:mat4x4f, service:vec4f,
}
@group(0) @binding(0) var<uniform> cam:Camera;
struct Out {
 @builtin(position) clip:vec4f, @location(0) uv:vec2f,
 @location(1) shade:vec4f,@location(2) params:vec4f
}
@vertex fn waveV(@builtin(vertex_index) id:u32,
 @location(0) loc:vec4f,@location(1) shade:vec4f,@location(2) params:vec4f)->Out{
 let uv=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[id];
 if(params.y>4.5){
   let centre=cam.matrix*vec4f(loc.xyz,1.);
   let aim=select(vec2f(0.,-.14),centre.xy/max(.01,centre.w),centre.w>.1&&params.x>.5);
   return Out(vec4f(uv,0.,1.),uv,shade,vec4f(params.xy,aim));
 }
 var world=loc.xyz+loc.w*(cam.right*uv.x+cam.up*uv.y*params.z);
 if(params.y>3.5){
   // The two ends are world positions. Connect them with a ribbon whose
   // width faces the camera, including when the camera is above the blast.
   let span=params.xzw;
   let edge=normalize(cross(span,cam.forward)+cam.right*.0001);
   world=loc.xyz+span*(uv.y*.5+.5)+edge*uv.x*loc.w;
 }else if(params.y>2.5){
   let a=params.w+(uv.x+1.)*.012271846;
   let plume=params.y>3.1;
   let rad=loc.w+select(uv.y,(uv.y-1.)*.5,plume)*params.z;
   let h=params.z*(1.-uv.y)*select(.55,.45+.09*sin(a*13.+params.x*4.),plume);
   world=loc.xyz+vec3f(sin(a)*rad,h,cos(a)*rad);
 }
 return Out(cam.matrix*vec4f(world,1.),uv,shade,params);
}
fn hash21(p:vec2f)->f32{
 var t=fract(vec3f(p.xyx)*vec3f(.1031,.103,.0973));
 t+=dot(t,t.yzx+33.33);
 return fract((t.x+t.y)*t.z);
}
fn noise21(p:vec2f)->f32{
 let i=floor(p);let g=fract(p);let f=g*g*(3.-2.*g);
 return mix(mix(hash21(i),hash21(i+vec2f(1,0)),f.x),
            mix(hash21(i+vec2f(0,1)),hash21(i+vec2f(1,1)),f.x),f.y);
}
${campus?bank:''}
@fragment fn waveF(v:Out)->@location(0) vec4f {
 let uv=v.uv;
 if(v.params.y>4.5){
   if(v.params.x<.5){
     let k=1.-smoothstep(.18,1.55,length(uv-v.params.zw));
     return vec4f(v.shade.rgb*mix(vec3f(.8,.48,.21),vec3f(1.),k),v.shade.a*(.68+.32*k));
   }
   // Camera glare follows the projected epicentre. A hot white core
   // decays to a wider amber halo without whitening the entire skyline.
   let q=(uv-v.params.zw)*vec2f(cam.aspect,1.);
   let r2=dot(q,q);
   let core=exp2(-5.24*r2);
   let halo=exp2(-1.64*r2);
   let streak=exp2(-56.*q.y*q.y-2.1*q.x*q.x);
   let tint=mix(vec3f(.884,.484,.153),vec3f(1.),min(1.,core+.138*halo));
   let amount=min(1.,.039+.493*core+.402*halo+.09*streak);
   return vec4f(v.shade.rgb*tint,v.shade.a*amount);
 }
 if(v.params.y>3.5){
   let core=1.-smoothstep(.015,.18,abs(uv.x));
   let halo=1.-smoothstep(.0,1.,abs(uv.x));
   return vec4f(v.shade.rgb+core*vec3f(4.,3.8,2.5),v.shade.a*(.72*core+.28*halo*halo));
 }
 if(v.params.y>3.1){
   // Sunlit mist swept up by the leading edge. Sample across seams so
   // adjacent strips remain continuous even on the far side of the city.
   let theta=v.params.w+(uv.x+1.)*.012271846;
   let belt=vec2f(sin(theta),cos(theta));
   let u=.5*(1.-uv.y);
   let n=noise21(belt*(42.+u*3.)+vec2f(0.,v.params.x*3.2));
   let front=smoothstep(.0,.09,u)*(1.-smoothstep(.12,.87,u+.24*(n-.5)));
   let rim=exp(-135.*(u-.18)*(u-.18));
   return vec4f(v.shade.rgb*(.65+.35*n+.49*rim),v.shade.a*front*(.55+.45*n));
 }
 if(v.params.y>2.5){
   let r=abs(uv.y);
   let edge=pow(max(0.,1.-r),1.6);
   return vec4f(v.shade.rgb,v.shade.a*edge);
 }
 let d=length(uv);
 if(d>1.){discard;}
 let phase=v.params.x;
 if(v.params.y>2.39){
   let angle=v.params.w+phase*(7.+v.params.w*.18);
   let side=dot(uv,vec2f(cos(angle),sin(angle)));
   let along=dot(uv,vec2f(-sin(angle),cos(angle)));
   let shape=max(abs(side)*1.8,abs(along+.3*side)*1.21);
   if(shape>.94){discard;}
   let light=select(.66,1.17,side+.43*along>-.034);
   return vec4f(v.shade.rgb*light,v.shade.a*(1.-smoothstep(.79,.94,shape)));
 }
 let p=uv*2.25+vec2f(v.params.w,-phase*1.2);
${campus?' let n=textureSampleLevel(billowMap,sootSampler,p/32.,0.).r;':` let a=noise21(p);
 let b=noise21(p*2.83+a*1.73);
 let c=noise21(p*7.13-b*.85);
 let n=.525*a+.32*b+.155*c;`}
 let density=1.-smoothstep(.38,.975,d+.43*(n-.44));
 var opacity=v.shade.a*density;
 var tint=v.shade.rgb;
 if(v.params.y<.5){
   let energy=clamp((1.-d)*.62+n*1.22-.23*phase,0.,1.);
    tint*=mix(vec3f(.44,.094,.037),vec3f(1.39,.89,.38),smoothstep(.16,.68,energy));
    tint+=vec3f(2.15,1.52,.83)*smoothstep(.65,1.,energy);
 }else if(v.params.y<1.16){
    tint*=.54+.27*uv.y+.85*n;
    tint+=vec3f(.85,.216,.035)*max(0.,1.-phase*.62)*(1.-n)*(1.-uv.y);
 }else if(v.params.y<1.46){
    tint*=.45+.61*n+.16*uv.y;
    opacity*=.68+.45*n;
    tint*=mix(vec3f(1.),vec3f(.515,.571,.703),cam.service.x);
    if(v.params.y>1.36){
      let rim=1.-smoothstep(.69,.972,d);
      opacity*=rim*(.68+.53*smoothstep(.32,.64,n));
    }
 }else if(v.params.y<1.9){
    let bend=uv+vec2f(.189*sin(uv.y*5.1+v.params.w+phase*2.),0.);
    let steam=1.-smoothstep(.18,.98,length(bend)+.668*(n-.426));
    opacity=v.shade.a*steam*(.69+.57*n)*(1.-smoothstep(.79,1.,d));
    tint*=mix(vec3f(.564,.654,.821),vec3f(1.),1.-cam.service.x)*(.79+.29*n+.12*uv.y);
 }else{
    opacity*=pow(1.-d,1.8);
 }
 return vec4f(tint,clamp(opacity,0.,1.));
}
`;
// At small radii a fixed count of sprites stacks a dozen near-identical
// clouds over the same pixels. Keep deterministic angular samples, fading
// the missing neighbours in as the ring grows. Every four samples have
// total optical weight four through both cross-fades.
export function frontWeight(i,r){
  const mid=ease((r-52)/66),fine=ease((r-156)/157);
  if(i&1)return fine;
  if(i&2)return 2*mid-fine;
  return 4-2*mid-fine;
}
export async function createWave(device,res,format,depthFormat,campus=false){
  const module=device.createShaderModule({label:'Colossus wave',code:shaderSource(campus)});
  const noise=campus?bake(device,module):Promise.resolve([]);
  const pipeline=await device.createRenderPipelineAsync({layout:'auto',label:'Colossus wave',
    vertex:{module,entryPoint:'waveV',buffers:[{arrayStride:48,stepMode:'instance',
      attributes:[0,1,2].map(shaderLocation=>({format:'float32x4',offset:shaderLocation*16,shaderLocation}))}]},
    fragment:{module,entryPoint:'waveF',targets:[{format,blend:{
      color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha',operation:'add'},
      alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}}}]},
    primitive:{topology:'triangle-list'},depthStencil:{format:depthFormat,depthWriteEnabled:false,depthCompare:'less-equal'}});
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:res.buffers.camera}},...await noise]});
  const stream=new Float32Array(12*4096);
  const steam=steamTrail();
  const stats={particles:0,max:0,dropped:0};
  const stamps=[];
  let lastOrigin=null,lastStamp=null;
  const vb=device.createBuffer({size:stream.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
  const random=i=>{const n=Math.sin(i*164.413+2.171)*8765.54;return n-Math.floor(n)};
  const particles=Array.from({length:384},(_,i)=>[random(i),random(i+419),random(i+857),random(i+1241)]);
  const dust=[.882,.746,.594],fire=[1.55,.88,.36],hot=[2.9,1.41,.44];
  function drawWave(giant,cam,calls,fx,front) {
    stats.particles=0;stats.frontBillows=0;
    stats.front=!!front;
    stats.radius=front?.radius||0;
    stats.streetRadius=front?.street||0;
    stats.delayed=front?front.local-front.tickAge:0;
    const live=giant.g&&giant.origin;
    if(!live&&!fx?.contacts?.length&&!fx?.dust?.length&&!fx?.panels?.length)return;
    const life=live?giant.elapsed-FIRE:100;
    if(!live||lastOrigin!==giant.origin){stamps.length=0;lastStamp=null;lastOrigin=giant.origin;}
    if(live&&giant.foot&&giant.foot!==lastStamp){
      stamps.push(giant.foot);lastStamp=giant.foot;
    }
    while(stamps.length&&giant.elapsed-stamps[0].at>=1.52)stamps.shift();
    const rows=[];
    function particle(x,y,z,r,rgb,alpha,age,type,aspect,seed){
      if(alpha<.003||r<.008)return;
      const depth=(x-cam.at[0])*cam.forward[0]+(y-cam.at[1])*cam.forward[1]+(z-cam.at[2])*cam.forward[2];
      if(type<3){
        if(depth<.4)return;
        const right=(x-cam.at[0])*cam.right[0]+(z-cam.at[2])*cam.right[2];
        const up=(x-cam.at[0])*cam.up[0]+(y-cam.at[1])*cam.up[1]+(z-cam.at[2])*cam.up[2];
        const extent=depth*Math.tan(cam.fov/2);
        if(Math.abs(right)>extent*cam.aspect+r||Math.abs(up)>extent+r*aspect)return;
        if(type>1.15&&type<1.9)alpha*=ease((depth/r-.58)/1.64);
        if(alpha<.003)return;
      }
      if(rows.length>=stream.length/12-1){stats.dropped++;return;}
      rows.push({depth,row:[x,y,z,r,...rgb,alpha,age,type,aspect,seed]});
    }
    function ring(x,y,z,r,th,alpha,t,col,type=3) {
      for(let i=0;i<256;i++)particle(x,y,z,r,col,alpha,t,type,th,TAU*i/256);
    }
    // Cinders drift upwards near the player's eyes during the wind-up. Keep
    // them small, on the periphery and in world space so the street stays legible.
    if(life<0&&!giant.curb){
      const f=ease(giant.elapsed/FIRE);
      for(let i=0;i<84;i++){
        const [a,b,c,d]=particles[i],p=(a+giant.elapsed*(.31+.4*b)+.41*f)%1;
        const side=(i%2?1:-1)*(.25+.94*d+.1*Math.sin(p*4+i)-f*.14);
        const z=1.9+c*2.4,dy=p*1.85-1.1;
        const point=cam.at.map((v,j)=>v+z*(cam.forward[j]+side*cam.right[j]+dy*cam.up[j]));
        const alpha=Math.sin(p*Math.PI)*f;
        particle(...point,z*(.0025+.004*b),hot,alpha,0,2,3.2+a*4,d);
        particle(...point,z*.032,fire,alpha*.31,0,2,1,b);
      }
      // Small world-space discharges build along the edges of the street
      // view. A single charge envelope avoids repeated whole-screen flashes.
      const build=ease((giant.elapsed-1.39)/1.15);
      if(build>0){
        const point=(x,y,z)=>cam.at.map((v,i)=>v+cam.forward[i]*z+cam.right[i]*x+cam.up[i]*y);
        for(let k=0;k<4;k++){
          const side=k%2===0?1:-1;
          const amount=build*(.58+.29*Math.sin(k*5.+giant.elapsed*13.3));
          const distance=2.35+k*.56;
          let pos=point(side*(.58+k*.18),-1.44,distance);
          for(let j=0;j<13;j++){
            const [a,b,c]=particles[k*14+j];
            const span=(j+1)*.234;
            const u=side*(.68+k*.22+.069*span+.18*Math.sin(j*.253+2.12*giant.elapsed)+a*.225);
            const next=point(u,-1.44+span+.14*b,distance+.24*c);
            const dx=next[0]-pos[0],dy=next[1]-pos[1],dz=next[2]-pos[2];
            particle(...pos,.008+.012*c,hot,amount*(1-ease((j-8)/4)),dx,4,dy,dz);
            pos=next;
          }
        }
      }
    }
    if(life<0&&giant.curb){
      // A witness sees the charge converging on the source. No embers
      // follow their camera and the static and moving walls still occlude it.
      const [x,y,z]=giant.origin,t=giant.elapsed,k=ease(t/FIRE);
      const height=y+1.73+2.37*k,reach=1.55+7.85*k;
      particle(x,height,z,reach*1.7,hot,.47*k,t,2,1.31,9);
      particle(x,height,z,reach*.61,hot,.87*k,t,2,1.48,6);
      for(let i=0;i<54;i++){
        const [a,b,c,d]=particles[i+81];
        const phase=(t*(.46+.32*b)+a)%1;
        const angle=TAU*c+phase*1.34;
        const R=(.72+9.37*d)*(1-.86*phase);
        particle(x+R*Math.sin(angle),y+.4+phase*(2+11*k),z+R*Math.cos(angle),
          .138+.31*b,hot,.96*k*Math.sin(Math.PI*phase),t,2,1.4+1.81*b,d);
      }
      for(let j=0;j<4;j++){
        const angle=1.7*j+.55*t;
        const ox=Math.cos(angle),oz=Math.sin(angle);
        let p=[x,height,z];
        for(let i=0;i<10;i++){
          const u=(i+1)*.1,[a,b,c]=particles[10*j+i];
          const r=u*(4.24+6.2*k)*(1+.38*Math.sin(i*1.9+t*11+j));
          const q=[x+ox*r+1.7*(a-.5),y+2.4+u*(4+18*k)+1.35*b,z+oz*r+1.9*(c-.5)];
          particle(...p,.048+.211*k,hot,k*(1.-ease((u-.39)/.61)),q[0]-p[0],4,q[1]-p[1],q[2]-p[2]);p=q;
        }
      }
    }
    if(life>=0&&life<3.55) {
      const [x,y,z]=giant.origin,t=life;
      const heat=1-ease((t-.56)/1.12);
      const rise=1-Math.exp(-t*5.4);
      // One short branching discharge connects the sky to the exact impact.
      // Its shape stays fixed during slow motion. No repeated screen flashes.
      if(t<.48){
        const alpha=1-ease((t-.095)/.385);
        const bolt=(p,q,width,k)=>{
          const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
          particle(...p,giant.first?width*.18:width,hot,k*alpha*(giant.first?.38:1),dx,4,dy,dz);
        };
        let p=[x,y,z];
        for(let i=0;i<23;i++){
          const [a,b,c,d]=particles[i+28],h=i+1;
          const q=[x+Math.sin(i*.54)*4.7+8*(a-.5),y+h*6.7,z+(b-.5)*10];
          bolt(p,q,2.6+.9*d,.99);
          if(i%4===2){
            let v=q;
            const sign=i%8===2?1:-1;
            for(let j=0;j<6;j++){
              const [u,v0,w]=particles[6*i%84+j];
              const next=[v[0]+sign*(.35+u*6),v[1]-2.1-v0*4.75,v[2]+(w-.5)*6];
              bolt(v,next,1.75-j*.18,.8-j*.1);v=next;
            }
          }
          p=q;
        }
      }
      particle(x,y+26*rise,z,136*rise,[2.38,1.188,.371],heat*(giant.first?.09:.42),t,2,1.1,3);
      // Hot material fans out below the cloud and cools as it falls.
      if(t<2.34){
        for(let i=0;i<82;i++){
          const [a,b,c,d]=particles[i+41],age=t-(.018+.18*c);
          if(age<=0)continue;
          const angle=i*2.399963+a*.31,si=Math.sin(angle),co=Math.cos(angle);
          const dist=(39+118*b)*(1-Math.exp(-age*2.27));
          const ht=(23+58*c)*age-23*age*age;
          if(ht<=0)continue;
          const opacity=(1-ease((age-.21)/1.5))*ease(ht/9);
          const X=x+dist*si,Y=y+ht,Z=z+dist*co;
          const dx=si*(39+118*b)*2.27*Math.exp(-age*2.27),dz=co*(39+118*b)*2.27*Math.exp(-age*2.27);
          const dy=23+58*c-46*age,length=.011+.046*d;
          particle(X,Y,Z,.34+.43*d,fire,opacity*.84,-dx*length,4,-dy*length,-dz*length);
          particle(X,Y,Z,1.38+3.28*d,hot,opacity*.68,t,2,1,a);
          particle(X-dx*length,Y-dy*length,Z-dz*length,1.61+1.76*a,dust,.33*opacity,t,1.26,1.13,a*19);
        }
      }
      // Fireball and the rising mushroom are integrated in plume.mjs.
    }
    if(front&&front.street>0&&front.strength>.003){
      const [x,,z]=giant.origin,t=front.age,r=front.street;
      const surge=front.strength*(1-.86*ease((r-331)/664))*ease(r/22);
      const shockWidth=Math.min(25,3.8+.035*r,r*.32);
      const rise=1-Math.exp(-t*5.4);
      ring(x,1.8,z,r,shockWidth,.87*surge,t,[2.14,1.63,1.12]);
      ring(x,5.1,z,r*.93,shockWidth*.48,.55*surge,t,[2.34,1.42,.77]);
      ring(x,1.2,z,r*.81,shockWidth*1.64,.34*surge,t,[1.21,.76,.49]);
      ring(x,1.9,z,r,Math.min(76,r*.31),.63*surge*rise,t,[1.51,1.61,1.69],3.25);
      for(let i=0;i<192;i++){
        const weight=campus?frontWeight(i,r):1;
        if(weight<.003)continue;
        stats.frontBillows++;
        const [a,b,c,d]=particles[i+132],ang=TAU*(i+a*.56)/192;
        const u=Math.cos(ang),v=Math.sin(ang),rr=r*(.91+.09*c);
        const opacity=(.43+b*.29)*surge;
        particle(x+u*rr,2.35+t*b*10,z+v*rr,(4.6+5.6*a+Math.min(33,r*.052)),dust,
          weight===1?opacity:1-(1-opacity)**weight,t,1,.58+.65*d,33*d);
      }
    }
    for(const stamp of stamps) {
      const footAge=giant.elapsed-stamp.at;
      if(footAge<0||footAge>=1.52)continue;
      const {x,y,z,strong,yaw}=stamp,t=footAge,power=strong?1.64:stamp.run?1.21:1;
      const r=(3+12*ease(t/.95))*power,fade=1-ease(t/1.45);
      if(t<.79)ring(x,y+.22,z,r,power*1.04,.38*(1-ease(t/.79)),t,dust);
      const count=strong?68:stamp.run?43:34;
      const spin=stamp.side?-.14:.17;
      for(let i=0;i<count;i++){
        const [a,b,c,d]=particles[i+(stamp.side?17:0)],u=i*TAU/count+spin+.104*(b-.5);
        const dx=Math.sin(yaw+u),dz=Math.cos(yaw+u);
        const at=t-(.024+.076*d)*(1.12-.77*c);
        if(at<0)continue;
        const angle=Math.abs(Math.cos(u)),rim=(strong?6.184:3.02)+(strong?1.77:2.08)*angle+.53*(a-.35);
        const rr=rim+(1-Math.exp(-2.84*at))*(3.14+3.86*b)*power;
        const lift=at*(1.03+3.72*b)*power,drift=at*at*(a-.38)*2.61;
        particle(x+dx*rr+drift,y+lift,z+dz*rr+.52*drift,power*(.71+1.48*c+at*1.33),dust,
          .64*fade*ease(at/.072),at,1.28,.76+.62*d,13*b);
        const h=(3.3+7.91*b)*power*at-10.71*at*at;
        const dist=rim+at*power*(3.64+5.2*c);
        if(h>-.46)particle(x+dx*dist,y+.11+h,z+dz*dist,
           power*(.089+.167*d),[.24,.201,.174],.91*fade,at,2.45,.87,17*b);
        if(strong&&d>.41&&at<.77){
          const speed=9.12+14.7*a,px=x+dx*rim,pz=z+dz*rim;
          for(let k=0;k<4;k++){
            const tau=at*(1-.139*k),side=d*(k*.164);
            const rise=tau*(speed-16.37*tau);
            if(rise<0)continue;
            const far=tau*(6.74+10.2*c);
            particle(px+dx*far-dz*side,y+.35+rise,pz+dz*far+dx*side,
              .401+.64*tau+.082*k,k<1?[.181,.146,.129]:[.45,.349,.248],
              (1-ease(at/.77))*(.96-.16*k),tau,k?1.31:2.45,k?1.44:1,62*a+k);
          }
        }
      }
    }
    if(live)steam(giant,life,particles,particle);
    // Emit a short lateral skirt from each actual contact, not 50 copies
    // of the leader's full shock ring. World coordinates stay on the
    // pavement when the next frame turns the formation.
    if(live&&giant.team)for(const stamp of giant.team.marks){
      const age=giant.elapsed-stamp.at;
      if(age<0||age>1.21)continue;
      const strength=stamp.strong?1.73:stamp.run?1.23:1;
      const n=stamp.strong?10:6,alpha=.71*ease(age/.075)*(1-ease(age/1.21));
      for(const [x,y,z,k] of stamp.points){
        for(let i=0;i<n;i++){
          const [a,b,c,d]=particles[(k*11+i)%particles.length];
          const u=TAU*(i/n+a*.095),radius=(2.6+age*(2.4+4.6*b))*strength;
          particle(x+Math.cos(u)*radius,y+.3+age*(1.62+4.11*d)*strength,z+Math.sin(u)*radius,
            (1.26+c*1.91+age*2.95)*strength,dust,alpha,age,1.28,.65+.44*a,15*b);
        }
      }
    }
    if(fx)impactTrails(fx,cam,particles,particle);
    if(fx)collapseDust(fx,cam,particles,particle);
    if(fx)panelTrails(fx,particles,particle);
    // Draw the ignition in the HDR scene so the live view and canvas
    // capture receive identical lighting, including the initial camera cut.
    const flash=life<0?(giant.curb?.025:giant.first?.065:.123)*ease(giant.elapsed/FIRE)**2:(giant.first?.64:.853)*Math.exp(-life*14.2);
    if(flash>.002&&live){
      const [x,y,z]=giant.origin;
      const h=life<0?0:19*(1-Math.exp(-6.1*life));
      rows.push({depth:-Infinity,row:[x,y+h,z,1,...(life<0?[1.63,.68,.16]:[3.4,2.49,1.43]),flash,+(life>=0),5,1,0]});
    }
    if(!rows.length)return;
    stats.particles=rows.length;stats.max=Math.max(stats.max,rows.length);
    rows.sort((a,b)=>b.depth-a.depth);
    for(let i=0;i<rows.length;i++)stream.set(rows[i].row,12*i);
    device.queue.writeBuffer(vb,0,stream,0,12*rows.length);
    calls.push({pipeline,bindGroups:[group],vertexBuffers:[vb],vertexCount:6,instanceCount:rows.length});
  }
  drawWave.stats=()=>({...stats});
  return drawWave;
}
