// Last Ride Out rideBurst and varnish.bwEnergyWash. Reuse the local
// foreground pass for 16 ribbon quads or a single projected flash.
import {buffers as viewBuffers,foregroundWGSL} from './view.js';
export const buffers=viewBuffers;
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const vertexCount=96;
export const bounds=[3,3,3];
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
export const shader=`
${foregroundWGSL}
struct VertexOutput{at:vec3f,uv:vec2f}
fn obFlashSight()->vec2f{
 return vec2f(obViewData[12].w,obViewData[13].w);
}
fn obFlashRadius(comet:bool)->f32{
 return select(select(.55,.75,obViewData[9].w>0.),.92,comet);
}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 c.at=camera.at-camera.forward;
 if(!isMainCamera||obViewData[21].z<.5){return c;}
 if(obViewData[20].w==12.){
  if(obViewData[19].w<.5){return c;}
  let j=v.vertexIndex%6u;
  let row=v.vertexIndex/6u+select(0u,1u,j==2u||j==3u||j==5u);
  let tip=select(0u,1u,j==1u||j==4u||j==5u);
  c.at=obForeground(obViewData[25u+2u*row+tip].xyz);
  c.uv=vec2f(f32(tip),1.-f32(row)/16.);return c;
 }
 if(v.vertexIndex>=24u||obViewData[21].w<.5){return c;}
 // Circumscribe the radiating disc with eight of the available triangles.
 // The clear corners of a muzzle-sized rectangle never reach the shader.
 let j=v.vertexIndex%3u;
 let i=(v.vertexIndex/3u+select(0u,1u,j==2u))&7u;
 let d=.41421356;
 let edge=array<vec2f,8>(vec2f(1.,d),vec2f(d,1.),vec2f(-d,1.),vec2f(-1.,d),
  vec2f(-1.,-d),vec2f(-d,-1.),vec2f(d,-1.),vec2f(1.,-d));
 let uv=select(edge[i],vec2f(0.),j==0u);
 // viewMotion folded muzzle travel and drift into the sight UV.
 // Undo just the powder skew here. Comet's fan is already round.
 let tip=obViewData[19];let comet=obViewData[20].w==11.||obViewData[20].w==15.;
 c.uv=uv*obFlashRadius(comet);
 let offset=c.uv-obFlashSight();
 let y=offset.y/1.1;
 let xy=select(vec2f(offset.x/.89-.093*y,y),offset,comet);
 c.at=obForeground(vec3f(.5*tip.w*xy,tip.z));
 return c;
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.uv;let age=obViewData[18].w;let variant=obViewData[21].x;
 if(obViewData[20].w==12.){
  let ridge=exp(-128.*abs(p.x-.973));
  let filaments=pow(.5+.5*sin(p.x*67.+p.y*2.),8.);
  let radiance=.21+.26*filaments+1.14*ridge;
  let strength=radiance*p.x*pow(max(0.,p.y),1.7)*obViewData[0].w;
  let rgb=min(vec3f(1.),obViewData[18].xyz+.6*ridge);
  return vec4f(rgb*clamp(strength,0.,1.),0.);
 }
 // Spare the target before sampling noise. Feather both premultiplied
 // coverage and additive light, including the glint and drifting haze.
 let aim=p-obFlashSight();
 let sight2=dot(aim,aim)*obViewData[14].w;
 let comet=obViewData[20].w==11.||obViewData[20].w==15.;
 let bound=obFlashRadius(comet);let rr=dot(p,p);
 if(sight2<=1.||rr>=bound*bound){return vec4f(0.);}
 let reveal=smoothstep(1.,4.,sight2);
 let spark=obViewData[10].w;
 if(comet){
  let r=sqrt(rr);
  let a=atan2(p.y,p.x+1.e-8)+variant+age*14.;
  let beam=.5+.5*cos(7.*a+sin(11.*a));
  let hot=exp(-rr*62.);
  let b4=beam*beam*beam*beam;
  let rays=b4*b4*beam*exp(-r*4.);
  let rim=exp(-110.*abs(r-.11-age*3.7));
  let strength=obViewData[8].w*(1.-smoothstep(.56,.92,r))*(hot+2.*rays+.7*rim+.67*exp(-r*4.8));
  let glow=min(vec3f(1.),obViewData[18].xyz+hot)*clamp(strength,0.,1.);
  return vec4f(glow+spark*(hot+.64*rays),0.)*reveal;
 }
 let hot=obViewData[9].w;
 let radius=sqrt(rr);
 let flow=p*5.6+vec2f(variant*4.7,-age*9.);
 // Both stages share the two broad octaves of Outbreak fireBloom.
 // The small grain on a hot plume costs one hash instead of four.
 let cloud=obGunField(flow)*.56+obGunField(flow*2.9)*.29+.075;
 let smoke=smoothstep(.27,.77,cloud)*(1.-smoothstep(.065,.55,radius))*.29*(1.-smoothstep(.037,.245,age));
 let haze=vec3f(.49,.453,.407)*smoke*smoke;
 if(hot<=0.){return vec4f(haze,smoke)*reveal;}
 let n=cloud+.15*hot*(obGunGrain(floor(flow*8.1))-.5);
 let angle=atan2(p.y,p.x+1.e-8)+variant+.36*(n-.5);
 let jet=.5+.5*cos(5.*angle+.86*sin(3.*angle+variant));
 let rib=jet*jet*jet*jet;let filament=rib*rib*rib*rib;
 let extent=.74+.26*smoothstep(0.,.019,age);
 let edge=(.195+.17*rib+.30*filament+.29*(n-.43))*extent;
 let gas=(1.-smoothstep(edge-.111,edge+.079,radius))*(.65+.35*n)*(1.-smoothstep(.19,.75,radius));
 let core=1.-smoothstep(.045,.16,radius/extent-.084*(n-.44)-.065*rib);
 let falloff=exp(-radius*5.1);
 let flare=falloff*(.65+rib*1.58)+filament*(1.-smoothstep(.19,.7,radius))*.52;
 let ember=mix(vec3f(1.,.186,.029),vec3f(1.,.588,.127),n);
 let amber=select(ember,obViewData[18].xyz,obViewData[17].w>.5);
 let fire=mix(amber,vec3f(1.54,1.34,1.08),core+.36*filament*(1.-core));
 let opacity=max(core,gas)*hot;
 // shotFx's broad amber spill and white contact glint. Cubic falloffs
 // match the two slopes at the origin and vanish inside the same fan.
 let halo=1.-rr*(1./.5625);
 let pin=max(0.,1.-rr*(41./3.));
 let spill=halo*halo*halo*(.32*spark+.19*falloff*hot);
 let light=fire*opacity*opacity+amber*(flare*flare*hot*hot+spill)+vec3f(1.,.97,.81)*spark*pin*pin*pin;
 return vec4f(light*vec3f(1.18,1.07,.98)+haze,smoke+(1.-smoke)*opacity)*reveal;
}
`;
