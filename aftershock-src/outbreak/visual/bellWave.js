// Outbreak's travelling stave, upbeat and held notes in the same
// depth-tested ribbon. The floor and cover samples come from peal.js.
export const local=true;
export const schema='bool';
export const pointerEvents='none';
export const detailRange=[1,1];
export const vertexCount=96*4*6+25*6;
export const buffers={obBellField:new Float32Array(4*(3+96+25))};
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
export const shader=`
var<storage,read> obBellField:array<vec4f>;
struct VertexOutput {at:vec3f,ink:vec4f,uv:vec3f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let j=u32(v.vertexIndex);
 let signal=obBellField[1];
 let uv=array<vec2f,6>(vec2f(0.,0.),vec2f(1.,0.),vec2f(1.,1.),vec2f(0.,0.),vec2f(1.,1.),vec2f(0.,1.))[j%6u];
 if(j>=2304u){
  let i=(j-2304u)/6u;let b=obBellField[99u+i];
  if(b.w<=0.){c.at=camera.at-camera.forward;return c;}
  let sz=b.w*select(1.04,1.12,i==0u);
  c.at=b.xyz+(camera.right*(uv.x-.5)+camera.up*(uv.y-.5))*sz;
  c.uv=vec3f(uv,select(2.,1.,i==0u));
  c.ink=vec4f(0.,0.,0.,signal.x);
  return c;
 }
 let anchor=obBellField[0];
 let span=j/24u+u32(uv.x);let i=span%96u;
 let side=(j/6u)%4u+u32(uv.y);
 let p=obBellField[3u+i];
 let profile=array<vec2f,5>(vec2f(.15,.77),vec2f(.045,.48),vec2f(.004,.27),vec2f(0.,.15),vec2f(.71,.026))[side];
 // Two modes travel through the upper folds. Drive them with the actual
 // radius so the ribbon holds on pause and each 550 ms strike resets it.
 let count=signal.y>.5;
 let x=f32(span)*select(.125,.03125,count);
 let phase=anchor.w*select(1.03,3.1,count);
 let hum=sin(x*6.2831853-phase);
 let rim=sin(f32(i)*.19634954+phase*.63);
 let lift=(.97+.19*hum+.12*rim)*select(1.+.26*signal.z,.56,count);
 // Pin the bright lip to the contact radius, just below the 16 cm
 // clearance test. The wake lies inside it, skimming the pavement.
 let r=max(0.,anchor.w-profile.x);
 let h=select(.15+(profile.y-.15)*lift,profile.y,side>=3u);
 c.at=vec3f(anchor.x+r*p.x,p.y+h,anchor.z+r*p.z);
 c.ink=vec4f(signal.yzw,p.w*signal.x);
 let t=f32(side)*.25;
 // The sign of z distinguishes the ribbon from the two billboard
 // shapes. Carry the local resonance in its otherwise unused magnitude.
 c.uv=vec3f(x+(.036*hum+.024*rim)*(.75-t),t,-.5-.27*hum-.21*rim);
 return c;
}
// Dark enamel under both signs keeps their light cores legible against
// sky and sunlit concrete. Two rising strokes match the two clapper taps.
fn obBellMark(p:vec2f,upbeat:bool,opacity:f32)->vec4f{
 var d:f32;
 if(upbeat){
  let x=abs(p.x-.5);
  let y=p.y+x*(1.22-.97*x);
  d=max(min(abs(y-.84),abs(y-.55))-.044,x-.34);
 }else{
  // A joined pair of quavers, only over actors actually caught by the wave.
  let q=p-vec2f(.55,.29+.26*(p.x-.55));
  let stem=max(abs(abs(q.x)-.19)-.031,abs(q.y-.21)-.23);
  let beam=max(abs(q.x)-.22,abs(q.y-.43)-.049);
  let head=length(vec2f(abs(q.x+.077)-.19,q.y*1.32))-.112;
  d=min(head,min(stem,beam));
 }
 let core=1.-smoothstep(-.015,.009,d);
 let enamel=1.-smoothstep(.015,.036,d);
 let edge=select(vec3f(.02,.83,.54),vec3f(1.,.21,.028),upbeat);
 let light=select(vec3f(.56,1.5,1.14),vec3f(1.86,1.58,.69),upbeat);
 let rgb=mix(mix(vec3f(.018,.006,.016),edge,enamel),light,core);
 let a=opacity*(1.-smoothstep(.044,.066,d));
 return vec4f(rgb*a,a);
}
fn fragment(c:VertexOutput)->vec4f{
 let p=c.uv.xy;let t=p.y;
 let aa=clamp(.55*fwidth(t),.004,.028);
 if(c.uv.z>.5){return obBellMark(p,c.uv.z<1.5,c.ink.w);}
 if(c.ink.w<=0.){return vec4f(0.);}
 let answered=c.ink.z>.5;
 let resonance=-c.uv.z;
 let ember=select(vec3f(1.,.021+.11*resonance+.24*c.ink.x,.018),vec3f(.018,1.,.56),answered);
 let gold=select(vec3f(1.9,1.16,.51),vec3f(.73,1.74,1.4),answered);
 let ink=select(vec3f(.048,.002,.013),vec3f(.003,.035,.031),answered);
 // Four thin strings above the fifth, white-hot line. Ink both sides
 // of the front so its exact crossing survives even on a white deck.
 let gap=abs(t-.75);
 let core=1.-smoothstep(.009,.017+aa,gap);
 let lip=1.-smoothstep(.033,.041+aa,gap);
 let border=1.-smoothstep(.054,.062+aa,gap);
 let line=abs(fract((t-.75)*12.+.5)-.5);
 let stave=(1.-smoothstep(.044,.10+aa*7.,line))*smoothstep(.37,.414,t)*(1.-smoothstep(.675,.71,t));
 // The upper fringe breaks into narrow resonating peaks. A dim second
 // reflection follows the lip across the folded strip on the ground.
 let reed=max(0.,1.-6.8*abs(fract(p.x*16.)-.5));
 let crown=abs(fract(3.*p.x+.125)-.5);
 let tip=t-.095-.34*(1.-resonance)-.38*crown;
 let peaks=reed*clamp(tip*13.,0.,1.)*(1.-smoothstep(.46,.64,t));
 let sparks=reed*max(0.,1.-abs(tip+.05)*49.);
 let wake=1.-smoothstep(.006,.023+aa,abs(t-.893));
 let heat=max(0.,1.-gap*2.34);
 let flame=heat*heat;
 let fleck=.44*stave+.49*peaks+.78*sparks+.28*wake;
 let haze=((.27+.29*resonance)*flame+fleck)*(1.-smoothstep(.86,1.,t));
 let light=mix(ink,mix(ember,gold,core),lip);
 let rgb=mix(ember*(.55+flame+fleck)+gold*.68*sparks,light,border)*(1.+.29*c.ink.y);
 let a=c.ink.w*min(1.,max(.97*border,haze));
 return vec4f(rgb*a,a);
}
`;
