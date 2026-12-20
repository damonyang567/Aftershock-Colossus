import {buffers as packet} from './outbreak/camera/rig.js';
export const buffers=packet;
export const schema={count:'u32'};
export const local=true;
export const pointerEvents='none';
export const detailRange=[1,1];
export const vertexCount=96;
export const instances='varnish_count';
import {opticsWGSL} from './tableau.js';
export const pipeline={cullMode:"back",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}
}};
export const shader=`
${opticsWGSL}
struct VertexOutput {at:vec3f,bwSpec:vec3f,weight:f32}
// The moving ribbon has two samples per row. Its authored UVs run from
// v=1 at the newest blade pose to v=0 at the end of the shutter interval.
fn bwBladeSample(uv:vec2f)->vec3f{
 let row=u32(round((1.-uv.y)*16.));
 let column=u32(round(uv.x));
 return bwFrontLight[14u+2u*row+column].xyz;
}

fn vertex(v:VertexInput,k:Thing,idx:u32)->VertexOutput{
 var c:VertexOutput;
 if(!isMainCamera||camera.fov<=0.||f32(idx)>=bwFrontLight[8].w){c.at=camera.at-camera.forward;return c;}
 let i=idx+u32(bwFrontLight[8].z+.5);
 let q=bwFrontPackets[i];
 // Last Ride Out composites a warm optical spill over both the barrel and
 // the world. Reuse six spare vertices in the original flash packet, so
 // the effect needs neither an extra draw nor a full-screen post process.
 if(q.w==2u&&v.vertexIndex>=6u&&v.vertexIndex<12u&&bwFrontLight[10].z>.001){
   let k=v.vertexIndex-6u;
   let x=select(-1.,1.,k==1u||k==4u||k==5u);
   let y=select(-1.,1.,k==2u||k==3u||k==5u);
   let span=.455*vec2f(x,y);
   let lens=bwFrontLight[8];
   let origin=(bwFrontLight[10].xy-.5)*vec2f(lens.y,1.);
   let xy=(origin+span)*(.128*tan(.5*lens.x));
   c.at=obOpticWorld(vec3f(xy,-.064));
   c.bwSpec=vec3f(span,8.);c.weight=1.;
   return c;
 }
 // The jet centre is resolved against the finished scene and real
 // depth in grade.js. This pass contributes only the optical spill.
 if(q.w==5u||(q.w==2u&&bwFrontLight[10].z>.001)){
   c.at=camera.at-camera.forward;return c;
 }
 // These four flat cards share the same six authored corners on Max
 // and Auto. Expand them directly in their own lens, independent of the
 // streaming solid-mesh buffer. Identical corners keep the winding.
 if(v.vertexIndex>=q.y){c.at=camera.at-camera.forward;return c;}
 if(q.y==6u&&(q.w==1u||q.w==2u||q.w==4u||q.w==5u)){
   let corner=v.vertexIndex;
   let x=select(0.,1.,corner==2u||corner>=4u);
   let y=select(0.,1.,corner==0u||corner==2u||corner==5u);
   let uv=vec2f(x,y);
   var face=vec2f(1.);
   if(q.w==1u){face=vec2f(83.,65.);}
   if(q.w==4u){face=vec2f(234.);}
   if(q.w==5u){face=vec2f(474.);}
   let vxy=(uv-.5)*face;
   let j=q.z*4u;
   let pt=bwFrontForms[j].xyz*vxy.x+bwFrontForms[j+1u].xyz*vxy.y+bwFrontForms[j+3u].xyz;
   let divisor=obOpticWeight(pt);
   c.at=obOpticWorld(pt*divisor);
   // Keep the varying in its ordinary range even on half precision
   // shader paths. Only the tilted sight needs perspective correction.
   c.weight=select(1.,divisor*4096.,q.w==1u);
   c.bwSpec=vec3f(uv,f32(q.w))*c.weight;
   return c;
 }
 let offset=q.x+v.vertexIndex;
 let sample=bwCameraVertex(offset);
 let p=sample.position;let n=sample.normal;let t=sample.paint;
 let f=q.z*4u;
 let a=bwFrontForms[f].xyz;let b=bwFrontForms[f+1u].xyz;let d=bwFrontForms[f+2u].xyz;

 c.bwSpec=vec3f(p.w,n.w,f32(q.w));
 var pos=a*p.x+b*p.y+d*p.z+bwFrontForms[f+3u].xyz;
 if(q.w==7u){pos=bwBladeSample(c.bwSpec.xy);}
 c.weight=obOpticWeight(pos);c.at=obOpticWorld(pos*c.weight);
 c.bwSpec*=c.weight;
 return c;
}
// Keep the coverage of the underlying weapon unchanged. The foreground blend
// uses ONE and ONE_MINUS_SRC_ALPHA, so an additive layer writes zero alpha
// and supplies the same source-alpha-weighted light as the RGBA8 target.
fn bwEnergyWash(st:vec2f,kind:f32)->vec4f{
 let tint=bwFrontLight[12].xyz;
 let power=bwFrontLight[12].w;
 var rgb=tint;
 var strength=0.;
 if(kind<4.5){
  let p=st*2.-1.;
  // A round emitter must reach zero before the rectangular card ends.
  let rr=dot(p,p);
  let resting=select(power,min(1.,power),bwFrontLight[8].w>1.5);
  strength=.39*resting*exp(-rr*6.)*(1.-smoothstep(.42,.95,rr));
 }else if(kind<6.5){
  let x=abs(st.x-.5);
  let fade=smoothstep(0.,.08,min(st.y,1.-st.y));
  strength=fade*power*(.33*exp(-x*8.)+.46*exp(-x*34.));
 }else{
  let h=st.x;
  let ridge=exp(-128.*abs(h-.973));
  let filaments=pow(.5+.5*sin(h*67.+st.y*2.),8.);
  let light=.21+.26*filaments+1.14*ridge;
  rgb=tint+.6*ridge;
  strength=light*h*pow(st.y,1.7)*power;
 }
 return vec4f(clamp(rgb,vec3f(0.),vec3f(1.))*clamp(strength,0.,1.),0.);
}

struct BwVarnishInk {bwSpec:vec3f}
fn bwForegroundWash(c:BwVarnishInk)->vec4f{
 let p=c.bwSpec.xy*2.-1.;let r=length(p);
 if(c.bwSpec.z<1.5){
   if(abs(p.x)+max(p.y,0.)*.77>1.39){discard;}
   let coat=smoothstep(.42,1.31,r);
   let sheen=exp(-abs(p.x*.39+p.y-.67+.085*p.x*p.x)*8.);
   let dotLight=exp(-r*r*700.);
   var glint=.0006+.016*sheen+.017*coat*coat;
   glint+=.012*exp(-abs(p.y+.72-.36*p.x)*32.)*coat;
   let coating=mix(vec3f(.15,.43,.54),vec3f(.44,.18,.29),smoothstep(-.34,.97,p.x))*glint;
   let rim=exp(-abs(r-.132)*105.)*smoothstep(.039,.078,abs(p.x));
   let red=vec3f(1.,.048,.009)*(.6*dotLight+.041*exp(-r*20.)+.17*rim);
   return vec4f(red+coating*1.75+vec3f(.004,.007,.009),.112+.315*coat+dotLight*.29);
 }
 let age=bwFrontLight[2].w;let variant=bwFrontLight[3].w;
 let hot=max(1.-smoothstep(.016,.059,bwFrontLight[16].w),smoothstep(.17,.91,bwFrontLight[10].z));
 let v=vec2f(p.x+.093*p.y+.035,p.y-.028)*vec2f(.89,1.1);
 let radius=length(v);if(radius>.83){return vec4f(0.);}
 let flow=v*5.6+vec2f(variant*4.7,-age*9.);
 let n=bwField(flow)*.56+bwField(flow*2.9)*.29+bwField(flow*8.1)*.15;
 let angle=atan2(v.y,v.x)+variant+.36*(n-.5);
 let jet=.5+.5*cos(5.*angle+.86*sin(3.*angle+variant));
 let rib=pow(jet,4.);let filament=pow(rib,4.);
 let extent=.65+.35*smoothstep(0.,.022,age);
 let edge=(.17+.145*rib+.30*filament+.29*(n-.43))*extent;
 let gas=(1.-smoothstep(edge-.111,edge+.079,radius))*(.65+.35*n)*(1.-smoothstep(.19,.76,radius));
 let core=1.-smoothstep(.053,.181,radius/extent-.084*(n-.44)-.091*rib);
 let flare=exp(-radius*5.1)*(.61+rib*1.49)+filament*(1.-smoothstep(.19,.65,radius))*.46;
 let ember=mix(vec3f(1.,.186,.029),vec3f(1.,.588,.127),n);
 let amber=select(ember,bwGlowPalette(bwFrontLight[0].w),bwFrontLight[0].w>.5);
 let fire=mix(amber,vec3f(1.3,1.15,.94),core+.29*filament*(1.-core));
 let opacity=max(core,gas)*hot;
 let smoke=smoothstep(.27,.77,n)*(1.-smoothstep(.065,.69,radius))*.29*(1.-smoothstep(.037,.245,age));
 let light=fire*opacity*opacity+amber*flare*flare*hot*hot;
 return vec4f(light+vec3f(.49,.453,.407)*smoke*smoke,smoke+(1.-smoke)*opacity);
}

fn fragment(c:VertexOutput)->vec4f{
 let spec=c.bwSpec/max(1.e-8,c.weight);
 if(spec.z>7.5){
   let r2=dot(spec.xy,spec.xy);
   let spill=bwFrontLight[10].z*exp(-r2/.049)*(1.-smoothstep(.148,.207,r2));
   // The source adds to a developed image. Meter for this scene's
   // exposure so that at midnight the same lens cannot bleach the sight.
   let stock=mix(.86,.265,smoothstep(.59,1.,nightfall()));
   return vec4f(vec3f(.171,.116,.082)*spill*stock,0.);
 }
 if(spec.z>3.5){return bwEnergyWash(spec.xy,spec.z);}
 // Aftershock blends in linear light before the scene transfer function.
 return bwForegroundWash(BwVarnishInk(spec));
}
`;
