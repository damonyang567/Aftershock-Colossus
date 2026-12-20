import { buildColossus } from './model.mjs';
import {HAND_FLOATS,writeHand} from './digits.mjs';
import {TOES} from './imprint.mjs';
import {SOLE_Z} from './soleSlope.mjs';
import {copyEmitters,groundBounce} from './afterglow.mjs';
import {COUNT} from './formation.mjs';

// Dedicated WebGPU pass. Same camera, Z buffer and cascaded city draws as the
// normal street, including a complete shadow silhouette in first person.
const SOURCE = /* wgsl */`
struct Camera {
  at:vec3f, forward:vec3f, up:vec3f, right:vec3f, fov:f32, aspect:f32,
  near:f32, far:f32, time:f32, space:u32, resolution:vec2f, matrix:mat4x4f, service:vec4f,
}
struct Pose {
  sun:vec4f, settings:vec4f, base:vec4f, motion:vec4f,
  vents:array<vec4f,2>,digit:array<mat4x4f,20>,toe:vec4f,
}
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var<uniform> rig:Pose;
@group(0) @binding(2) var<uniform> shadowMatrix:mat4x4f;
@group(0) @binding(3) var shadeTex:texture_depth_2d;
@group(0) @binding(4) var shadeSampler:sampler_comparison;
@group(0) @binding(5) var<storage,read> joints:array<mat4x4f>;
struct In {
  @builtin(instance_index) actor:u32,
  @location(0) p:vec3f, @location(1) n:vec3f, @location(2) tint:vec3f,
  @location(3) link:vec3f,@location(4) pattern:vec4f
}
struct Out {
  @builtin(position) clip:vec4f, @location(0) world:vec3f, @location(1) n:vec3f,
  @location(2) tint:vec3f,@location(3) uv:vec4f,@location(4) rest:vec3f,
}
fn skinJoint(i:In,p:vec4f)->vec3f {
  let bone=i.actor*16u+u32(i.link.x);
  if(i.pattern.w>=17. && i.pattern.w<22.){
    // Bend only the unloaded phalanges. Planting resets the angle to
    // zero before the heel-to-toe pressure field is evaluated.
    let toe=i.pattern.w-17.;
    let pivot=vec2f(.783-.047*toe,rig.toe.z+toe*rig.toe.w);
    let lift=select(rig.toe.x,rig.toe.y,i.p.x>0.);
    let angle=-lift*(.182-.018*toe)*smoothstep(.0,.86,i.p.z-pivot.y);
    let offset=p.yz-p.w*pivot;
    let bent=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle))*offset+p.w*pivot;
    return (joints[bone]*vec4f(p.x,bent,p.w)).xyz;
  }
  // Link.z is the coordinate along the three-joint chain for digit
  // surfaces. The same function poses normals (w=0) and points (w=1).
  if(i.pattern.w>=12. && i.pattern.w<17.){
    let u=clamp(i.link.z*3.,0.,3.);
    let k=min(u32(u),2u);
    let base=u32(i.pattern.w-12.)*4u+k;
    let mirror=vec4f(sign(i.p.x),1.,1.,1.);
    let q=p*mirror;
    let hand=mix(rig.digit[base]*q,rig.digit[base+1u]*q,u-f32(k));
    return (joints[bone]*(hand*mirror)).xyz;
  }
  let a=joints[bone]*p;
  if(i.link.z==0.){return a.xyz;}
  let b=joints[i.actor*16u+u32(i.link.y)]*p;
  return mix(a.xyz,b.xyz,i.link.z);
}
fn posedPosition(i:In)->vec3f {
  // Small thoracic motion at rest, carried through the same skinning and
  // shadow passes. Never displace a planted sole or the first-person eye.
  let y=i.p.y;
  let rib=smoothstep(34.,43.,y)*(1.-smoothstep(47.,52.,y))*(1.-smoothstep(7.,10.2,abs(i.p.x)));
  let breath=vec3f(i.p.x*.006,.063,i.p.z*.021)*rib*rig.settings.w;

  // The lower arch and chin hinge together. Keep upper teeth clamped to
  // the skull, and stretch the gum in the small opening between the rows.
  let lower=i.pattern.w==7.;
  let molar=i.pattern.w==5.||lower;
  let pivot=select(1.-smoothstep(55.23,55.81,y),select(0.,1.,lower),molar);
  let jaw=pivot*select(0.,rig.motion.y,i.link.x==3.)*smoothstep(-.12,.7,i.p.z)/2.41;
  let dy=y-56.39;let dz=i.p.z-.29;
  let hinge=vec3f(0.,dy*(cos(jaw)-1.)-dz*sin(jaw),dy*sin(jaw)+dz*(cos(jaw)-1.));
  let eye=i.pattern.w==6.||i.pattern.w==8.;
  let gaze=select(vec2f(0.),rig.motion.zw,eye);
  let p=skinJoint(i,vec4f(i.p+breath+vec3f(gaze,0.)+hinge,1.));
  return mix(rig.base.xyz,p,rig.base.w);
}
@vertex fn shadeV(i:In)->@builtin(position) vec4f {
  return cam.matrix*vec4f(posedPosition(i),1.);
}
@vertex fn bodyV(i:In)->Out{
  var o:Out;
  o.world=posedPosition(i);
  o.clip=cam.matrix*vec4f(o.world,1.);
  o.n=skinJoint(i,vec4f(i.n,0.));o.tint=i.tint;o.uv=i.pattern;o.rest=i.p;
  if(i.actor==0u && rig.settings.x>.5 && (i.link.x==3. || i.link.x==2.)){o.clip=vec4f(0.,0.,-2.,1.);}
  return o;
}
fn shade(p:vec3f)->f32{
  let q=shadowMatrix*vec4f(p,1.);
  let tex=q.xy*vec2f(.5,-.5)+.5;
  if(rig.settings.z<.5||any(tex<vec2f(.001))||any(tex>vec2f(.999))){return 1.;}
  let o=vec2f(.62,.23)/2048.;
  let a=vec2f(-o.y,o.x);
  let z=q.z-.00061;
  let left=textureSampleCompareLevel(shadeTex,shadeSampler,tex-o,z)+textureSampleCompareLevel(shadeTex,shadeSampler,tex+o,z);
  let right=textureSampleCompareLevel(shadeTex,shadeSampler,tex-a,z)+textureSampleCompareLevel(shadeTex,shadeSampler,tex+a,z);
  return (left+right)*.25;
}
fn hashSkin(p:vec2f)->f32 {
  var g=fract(vec3f(p.xyx)*vec3f(.1213,.1099,.1381));
  g+=dot(g,g.yzx+31.87);
  return fract((g.x+g.y)*g.z);
}
fn skinNoise(q:vec2f)->f32{
  let p=floor(q);
  let a=fract(q);
  let b=a*a*(3.-2.*a);
  let l=mix(hashSkin(p),hashSkin(p+vec2f(1,0)),b.x);
  let h=mix(hashSkin(p+vec2f(0,1)),hashSkin(p+vec2f(1,1)),b.x);
  return mix(l,h,b.y);
}
// At formation distance individual skin grooves are smaller than a pixel.
// Specialize out their noise, derivative and dental detail, while retaining
// the same albedo, resting UVs, rim light, shadows and crater illumination.
override distant:bool=false;
@fragment fn bodyF(i:Out)->@location(0) vec4f {
  let V=normalize(cam.at-i.world);
  let baseN=normalize(i.n);
  let L=normalize(rig.sun.xyz);
  let H=normalize(V+L);
  let facing=min(1.,abs(dot(baseN,V)));
  let p=i.rest;
  let a=abs(p.x);
  let cranium=smoothstep(53.63,54.73,p.y);
  let face=cranium>0.;
  let fibre=i.uv.z>.5 && i.uv.z<2.;
  let tag=i.uv.w;
  let bone=i.uv.z>2.5;
  let tooth=i.uv.z>1.5&&i.uv.z<2.5;
  let temple=tag>2.5&&tag<3.5;
  let t=select(i.uv.y,i.uv.x,temple);
  let s=select(i.uv.x,i.uv.y,temple);
  let z=p.xz+p.y*vec2f(.618,-.395);
  let tint=select(skinNoise(z*2.3),.5,distant);
  let grain=select(skinNoise(z*13.),.5,distant);
  let width=length(fwidth(p));
  let close=1.-smoothstep(.055,.23,width);
  let bundles=select(29.,select(14.,9.,temple),tag>1.5);
  let spread=skinNoise(vec2f(s*17.4+tag,t*4.8+sin(s*12.5664)));
  let run=(s*bundles+.165*sin(6.4*t+2.31*sin(25.1327*s))+.076*sin(18.*t)+.083*tint+.27*(spread-.5));
  let w=6.2831853*run;
  let fade=select(1.-smoothstep(.62,3.1,fwidth(w)),0.,distant);
  let broad=1.-smoothstep(.85,3.9,fwidth(w)*.37);
  let vein=.5+.5*sin(w);
  let fine=sin(2.*w+sin(12.*t+1.71));
  let sheen=sin(w*.375+.52*sin(23.*s));
  // Derive the cross-fibre tangent from the deformed surface. The
  // specular break therefore rolls over the changing muscle contour.
  let px=dpdx(i.world);
  let py=dpdy(i.world);
  let tx=cross(py,baseN)*dpdx(s)+cross(baseN,px)*dpdy(s);
  let sense=select(-1.,1.,dot(cross(px,py),baseN)>=0.);
  let crossF=tx*inverseSqrt(max(dot(tx,tx),1.e-20))*sense;
  let micro=1.-smoothstep(.17,1.21,fwidth(w));
  let hair=sin(3.08*w+spread*7.1+.31*sin(t*42.));
  let grooveN=(.068*cos(w)-.024*fine)*fade+hair*.021*micro;
  let N=select(normalize(baseN+crossF*select(0.,grooveN,fibre)),baseN,distant);
  let grooves=select(1.+fade*(.037*fine-.278*pow(vein,7.)+.057*pow(1.-vein,6.))+
     .058*sheen*broad+(.072*hair+.18*(spread-.5))*micro,1.,distant);
  let material=.92+.146*tint+(grain-.5)*.083*close;
  var albedo=i.tint*material;
  var cavity=1.;
  if(fibre){
    let bead=max(0.,sin(t*3.141593));
    albedo*=vec3f(1.,.86,.86)*grooves;
    cavity*=.692+.308*pow(bead,.55);
    let tips=1.-smoothstep(.0,.15,min(t,1.-t)+.058*(tint-.5));
    albedo=mix(albedo,vec3f(.324,.062,.081),tips*.42);
    if(!distant && tag>=12. && tag<17.){
      // Bind-space extensor creases at rows 2, 6 and 9 out of 14.
      // The marks bend with the skin and have no separate silhouettes.
      let dorsal=cos(6.2831853*s);
      let station=14.*t+.121*(tint-.5)+.123*(1.-dorsal);
      let ridge=min(abs(station-2.),min(abs(station-6.),abs(station-9.)));
      let across=smoothstep(.16,.947,dorsal);
      let plate=(1.-smoothstep(.04,.56,ridge))*across;
      let crease=1.-smoothstep(.027,.15+width,abs(ridge-.218));
      cavity*=1.-crease*mix(.253,.084,across)*close;
      let thread=pow(max(.0,dorsal),12.)*(1.-smoothstep(.65,.863,t));
      albedo=mix(albedo,vec3f(.817,.393,.288)*material,.456*plate+.18*thread);
      let pad=smoothstep(.706,.807,t)*(1.-smoothstep(.882,.954,t));
      albedo=mix(albedo,vec3f(.495,.104,.093)*material,.69*pad*across);
      cavity*=.926+.074*smoothstep(-.76,.326,dorsal);
    }
    if(!distant && tag>=17. && tag<22.){
      let top=smoothstep(.09,.986,sin(6.283185*s));
      let fold=abs(11.*t-5.18+.219*top+.074*tint);
      let joint=smoothstep(.392,.476,t)*(1.-smoothstep(.628,.69,t));
      cavity*=1.-.32*(1.-smoothstep(.02,.19+width,fold))*top*close;
      albedo=mix(albedo,vec3f(.774,.299,.237)*material,.39*top*joint);
      let pad=smoothstep(.623,.694,t)*(1.-smoothstep(.845,.913,t));
      albedo=mix(albedo,vec3f(.536,.127,.104)*material,.82*top*pad);
    }
    if(!distant && tag==24.){
      let strip=smoothstep(.727,.975,cos(6.283185*s));
      let extensor=strip*smoothstep(.041,.266,t)*(1.-smoothstep(.61,.919,t));
      albedo=mix(albedo,vec3f(.841,.538,.407)*material,extensor*.862);
    }
    if(!distant && (tag==22. || tag==23.)){
      let side=abs(p.x)-4.15;
      let front=smoothstep(-1.2,2.71,p.z);
      let h=3.16+.212*side+.105*sin(2.*side)-.158*front;
      let radius=.196+.54*front+.257*(1.-smoothstep(.125,.945,abs(side+.891)));
      let fascia=1.-smoothstep(radius*.526,radius+.118,abs(p.y-h)+.141*(tint-.5));
      albedo=mix(albedo,vec3f(.894,.631,.513)*material*(.91+.09*grooves),fascia);
    }
  }
  if(bone && !distant){
    let forehead=smoothstep(57.44,57.84,p.y)*smoothstep(.7,1.72,p.z);
    let crack=abs(a-(.153+.294*(p.y-58.1)+.072*sin(p.y*4.)+.044*tint));
    let line=(1.-smoothstep(.005,.019+width*.55,crack))*forehead*smoothstep(57.862,58.264,p.y);
    let seam=abs(a-(1.16-.18*(p.y-58.)+.095*sin(p.y*4.3)));
    let inset=smoothstep(57.54,57.94,p.y)*(1.-smoothstep(58.1,58.39,p.y));
    let fold=abs(a-(.081+.19*(p.y-57.61)+.018*sin(7.*p.y)));
    albedo*=1.-.205*line-.114*(1.-smoothstep(.003,.025+width,seam))*forehead-
      .267*(1.-smoothstep(.002,.033+width*.3,fold))*inset*smoothstep(1.91,2.47,p.z);
    let border=1.-smoothstep(.0,.235,abs(p.y-(57.22+.24*a)));
    cavity*=1.-.33*border*smoothstep(.76,1.69,p.z);
    cavity*=.78+.22*smoothstep(55.7,57.7,p.y);
    let crest=abs(sin(6.*p.x+sin(5.1*p.z)+.55*tint));
    albedo*=1.-.18*pow(crest,11.)*smoothstep(59.37,59.954,p.y)*close;
  }
  if(face && !distant){
    let front=smoothstep(-.1,1.85,p.z);
    // Separate the medial canthus and upper lid from the cheek, even
    // when the available city shadow texel spans the entire eyelid.
    let eyeWindow=tag>8.5&&tag<9.5;
    if(eyeWindow){
      let reveal=pow(max(.0,sin(i.uv.x*3.141593)),.66);
      cavity*=.43+.43*reveal*(1.-smoothstep(.49,.99,i.uv.y));
    }
    if(bone&&p.z>2.25){
      let side=smoothstep(.039,.22,a);
      let tip=smoothstep(56.27,56.54,p.y);
      let bridge=(1.-smoothstep(.23,.41,a))*smoothstep(56.12,56.31,p.y);
      let shadow=mix(.68+.32*tip-.13*side,1.,smoothstep(56.8,57.43,p.y));
      cavity*=mix(1.,shadow,bridge);
    }
    let orbit=abs(p.y-(57.213+.205*a));
    let mask=(1.-smoothstep(.147,.487,orbit))*front;
    let jawbase=cranium*(1.-smoothstep(54.349,55.363,p.y));
    cavity*=1.-.47*mask-.21*jawbase;
    let cheek=smoothstep(.36,1.,a)*smoothstep(55.81,56.07,p.y)*(1.-smoothstep(56.11,56.61,p.y));
    cavity*=1.-.18*front*cheek;
    if(bone){
      let groove=abs(a-(.35+.746*(56.32-p.y)));
      let fold=(1.-smoothstep(.013,.07+width*.39,groove))*smoothstep(55.66,56.07,p.y)*(1.-smoothstep(56.27,56.39,p.y));
      let philtrum=1.-smoothstep(.035,.135,abs(a-.12));
      let lip=philtrum*smoothstep(55.818,55.93,p.y)*(1.-smoothstep(56.183,56.295,p.y));
      cavity*=1.-front*(fold*.205+.167*lip);
    }
  }
  if(tooth && !distant){
    let gap=1.-smoothstep(.02,.23,min(i.uv.x,1.-i.uv.x));
    cavity*=.68-.137*gap-.148*pow(2.*abs(i.uv.y-.5),4.);
    let root=select(i.uv.y,1.-i.uv.y,tag>6.5);
    let edgeLight=1.-smoothstep(.0,.27,root);
    albedo*=mix(vec3f(.966,.959,.94),vec3f(.808,.722,.68),smoothstep(.42,1.,root));
    albedo+=vec3f(.024,.03,.04)*edgeLight;
  }
  // Warm light on raised fibres, cool reflected sky in the recesses.
  let visibility=shade(i.world+N*.04);
  let ndl=dot(N,L);
  let front=smoothstep(-.125,.19,ndl);
  let key=visibility*(.265*front+.427*max(ndl,0.));
  let hemi=.405+.109*N.y;
  let day=1.-cam.service.x;
  let direct=vec3f(1.035,.961,.882)*key;
  let sky=vec3f(1.032,.957,1.077)*hemi;
  let sideLight=(1.-smoothstep(-.42,.16,ndl))*.067;
  let edge=pow(1.-facing,3.);
  let soft=min(1.,.42+.58*visibility);
  var c=albedo*(sky+direct+sideLight*vec3f(.46,.35,1.))*mix(vec3f(.51,.57,.88),vec3f(1.),day)*cavity;
  // Sky fill over the brow and shoulders. The lower planes retain a
  // warm city bounce even after the actual crater emitters have cooled.
  let shadeSide=1.-.59*front*soft;
  let nightFill=mix(vec3f(.139,.089,.084),vec3f(.129,.174,.24),.54+.46*N.y);
  c+=albedo*cavity*nightFill*(1.-day)*(.61+.77*cranium)*shadeSide;
  let spec=pow(max(dot(N,H),0.),select(37.,26.,fibre));
  let shine=spec*(.092+.908*visibility)*(.29+.71*day);
  c+=vec3f(1.,.808,.661)*shine*select(.08,.24+fade*.175*fine,fibre);
  if(fibre && !distant){
    // Intermittent incandescent streaks along a few fibre bundles.
    let seed=hashSkin(vec2f(floor(run),tag+11.31));
    let hot=pow(max(0.,1.-2.*abs(fract(run)-.55)),2.8);
    let spot=smoothstep(.0,.074,min(t,1.-t))*exp(-138.*(t-.21-.57*seed)*(t-.21-.57*seed));
    let ember=hot*spot*fade*close*mix(.52,1.76,cranium)*smoothstep(.24,.61,seed);
    c+=vec3f(1.,.664,.29)*ember*(.117+.627*rig.sun.w+.36*soft*front);
    // Bright, irregular striations follow the same surface coordinates
    // as the fascia so the angled highlights travel with the head.
    let band=abs(fract(run+.217*sin(12.*s))-.54);
    let speck=pow(max(0.,1.-3.92*band),2.15);
    let phase=hashSkin(vec2f(floor(run+.217*sin(12.*s)),tag+.93));
    let location=.43+.095*sin(5.4*s)+phase*.31;
    let stripe=exp(-198.*(t-location)*(t-location))*speck*smoothstep(.24,.49,phase);
    let glint=mix(.204,.78,smoothstep(46.,51.11,p.y))*stripe*fade*close;
    let softFlash=.352+.42*soft*front+.034*day+.87*rig.sun.w;
    c+=vec3f(1.,.539,.199)*glint*softFlash;
  }
  if(fibre){c+=albedo*vec3f(.159,.027,.016)*(1.-day)+vec3f(.028,.005,.002)*rig.sun.w;}
  c+=vec3f(.172,.081,.076)*edge*(.68+.32*day)*soft;
  c+=albedo*vec3f(1.04,.51,.15)*rig.settings.y;
  ${groundBounce('rig.vents','i.world','N')}
  if(rebound>.00001){
    let reflected=vec3f(.254,.071,.019)*(.21+.79*edge)*select(.5,1.,fibre);
    let lower=vec3f(.645,.56,.27)*albedo+reflected+vec3f(.074,.046,.012)*material;
    c+=lower*cavity*rebound*mix(1.36,.38,day);
  }
  if(tag>5.5&&tag<6.5){c+=vec3f(.673,.452,.222);}
  if(!distant&&bone&&face){
    // Scattered narrow fissures travel with the brow, never with the view.
    let j=abs(p.x);
    let h=p.y-57.677-.142*j;
    let lane=j-h*.31+.013*sin(15.*h)+.026*tint;
    let idx=floor(lane*9.7);
    let u=fract(lane*9.7);
    let k=hashSkin(vec2f(17.81*idx,sign(p.x)*8.32));
    let suture=hashSkin(vec2f(38.991*idx,sign(p.x)*78.3));
    let lineWidth=.026+.076*k;
    let line=1.-smoothstep(lineWidth,lineWidth+.08+width*4.2,abs(u-.286-.42*suture));
    let lengthMask=max(0.,1.-abs(h-.036-.186*suture)/(.052+.131*k));
    let region=smoothstep(.12,.37,j)*(1.-smoothstep(1.13,1.53,j))*smoothstep(1.75,2.18,p.z);
    c+=vec3f(1.,.566,.242)*region*line*lengthMask*close*(.055+.83*rig.sun.w)*smoothstep(.34,.9,k);
  }
  c*=mix(.42,1.,smoothstep(.034,.14,facing));
  let haze=smoothstep(74.,390.,length(cam.at-i.world));
  c=mix(c,mix(vec3f(.074,.093,.135),vec3f(.67,.79,.9),day),haze*.43);
  return vec4f(c,1.);
}
`;
// The view and the shadow pass read the same 16 matrices per actor. Cull
// only the camera pass. Offscreen giants can still cast shadows in view.
export function rankLevel(p,cam){
  const x=p.x-cam.at[0],y=p.y+30-cam.at[1],z=p.z-cam.at[2];
  const project=v=>v[0]*x+v[1]*y+v[2]*z;
  const depth=project(cam.forward),ty=Math.tan(.5*cam.fov),tx=ty*cam.aspect;
  const r=38;
  if(depth < -r||depth>cam.far+r||
    Math.abs(project(cam.right))>depth*tx+r*Math.sqrt(1+tx*tx)||
    Math.abs(project(cam.up))>depth*ty+r*Math.sqrt(1+ty*ty))return -1;
  const d=x*x+y*y+z*z;
  return d<75*75?0:d<178*178?1:2;
}
export async function createGiantRenderer(device,res,format,depthFormat){
  const shader=device.createShaderModule({label:'Colossus body & shadow',code:SOURCE});
  const messages=(await shader.getCompilationInfo()).messages.filter(m=>m.type==='error');
  if(messages.length)throw new Error('Giant shader: '+messages.map(m=>m.lineNum+' '+m.message).join(' | '));
  const {vertices:data,indices}=buildColossus(true);
  const vb=device.createBuffer({label:'Colossus rest surface',size:data.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
  device.queue.writeBuffer(vb,0,data);
  const staging=new Float32Array(24+HAND_FLOATS+4);
  const palette=new Float32Array(16*16*(1+COUNT));
  const joints=device.createBuffer({label:'Giant skeletons',size:palette.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
  const meshes=indices.map((stream,level)=>{
    const ib=device.createBuffer({label:'Colossus surface '+level,size:stream.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});
    device.queue.writeBuffer(ib,0,stream);
    return {indexBuffer:ib,indexCount:stream.length};
  });
  const pose=device.createBuffer({label:'Giant rig',size:staging.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const buffers=[{arrayStride:64,attributes:[0,12,24,36,48].map((offset,shaderLocation)=>({
    offset,shaderLocation,format:shaderLocation===4?'float32x4':'float32x3'}))}];
  const descriptor=(sh,far=false)=>({
    label:sh?'Colossus shadow':far?'Colossus distant skin':'Colossus skin',
    layout:'auto',
    vertex:{module:shader,entryPoint:sh?'shadeV':'bodyV',buffers},
    ...(!sh?{fragment:{module:shader,entryPoint:'bodyF',constants:{distant:+far},targets:[{format}]}}:{}),
    primitive:{topology:'triangle-list',cullMode:'none'},
    depthStencil:{format:depthFormat,depthWriteEnabled:true,depthCompare:'less',
      ...(sh?{depthBias:2,depthBiasSlopeScale:1.5}:{})}
  });
  const [pipe,shadow,far]=await Promise.all([descriptor(false),descriptor(true),descriptor(false,true)]
    .map(desc=>device.createRenderPipelineAsync(desc)));
  function draw(pipeline,sh) {
    const entries=[{binding:0,resource:{buffer:sh?res.buffers.sunCamera:res.buffers.camera}},
      {binding:1,resource:{buffer:pose}},{binding:5,resource:{buffer:joints}}];
    if(!sh)entries.push({binding:2,resource:{buffer:res.buffers.eye}},
      {binding:3,resource:res.shadowDepthView},{binding:4,resource:res.samplers[28]});
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries});
    return {pipeline,bindGroups:[group],vertexBuffers:[vb],...meshes[0],instanceCount:1};
  }
  const bodyDraw=draw(pipe,false),shadowDraw=draw(shadow,true),farDraw=draw(far,false);
  const bins=[[],[],[],[]],stats={levels:meshes.map(v=>v.indexCount/3),count:0,visible:0,triangles:0,draws:0};
  function writeRig(r,k){
    for(let i=0;i<16;i++)palette.set(r.M[i],k*256+i*16);
  }
  return {triangles:stats.levels[0],stats:()=>({...stats}),draw(controller,sunDir,shadows,calls,shadowCalls,city,cam){
    stats.count=stats.visible=stats.triangles=stats.draws=0;
    if(!controller.rig || controller.growth<.025)return;
    const {rig,g,glow,first,growth}=controller;
    writeRig(rig,0);
    const t=controller.elapsed||0;
    const breath=Math.sin(t*1.638+.1)+.18*Math.sin(t*3.276);
    const heat=Math.max(0,1-(t-5)*.13);
    staging.set([...sunDir,Math.min(1,heat)+.17*(g.sprint||0),first?1:0,glow,shadows?1:0,breath,g.x,g.y,g.z,growth],0);
    const grip=Math.min(1,rig.grip+.49*(1-growth));
    const open=.003+.009*(1+breath)+.204*Math.abs(g.stomp)+.239*(g.unfold||0)+.049*(g.sprint||0);
    const gaze=.022*Math.tanh(-2.8*(g.hipTurn||0)+.29*Math.sin(t*1.31)+.81*g.stomp);
    const gazeY=.004*Math.sin(t*1.42)-.012*Math.abs(g.stomp)-.009*(g.unfold||0);
    staging.set([grip,Math.max(0,open),gaze,gazeY],12);
    copyEmitters(staging,16,city);
    writeHand(staging,24,grip);
    staging.set([rig.feet[0].flex,rig.feet[1].flex,SOLE_Z+TOES[0][1]-.871,TOES[1][1]-TOES[0][1]],24+HAND_FLOATS);
    device.queue.writeBuffer(pose,0,staging);
    calls.push(bodyDraw);if(shadows)shadowCalls.push(shadowDraw);
    if(controller.team){
      for(const bin of bins)bin.length=0;
      for(const m of controller.team.members){
        const level=rankLevel(m.pose,cam);
        bins[level<0?3:level].push(m);
      }
      for(let level=0;level<bins.length;level++){
        const bin=bins[level],firstInstance=stats.count+1;
        if(!bin.length)continue;
        for(const m of bin)writeRig(m.rig,++stats.count);
        if(level===3)continue;
        calls.push({...(level===2?farDraw:bodyDraw),...meshes[level],instanceCount:bin.length,firstInstance});
        stats.visible+=bin.length;stats.draws++;
        stats.triangles+=stats.levels[level]*bin.length;
      }
      if(shadows)shadowCalls.push({...shadowDraw,...meshes[2],instanceCount:stats.count,firstInstance:1});
    }
    device.queue.writeBuffer(joints,0,palette,0,(1+stats.count)*256);
  }};
}
