import {uploadFinishes,finishLookup} from './finishes.mjs';
import {surfaceLight} from './surfaceLight.mjs';
import {drawLandscape} from './paving.mjs';
export function paper(width,height){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  return c;
}
export function mipTexture(device,source,count,label){
 const levels=Math.min(count,1+Math.floor(Math.log2(Math.min(source.width,source.height))));
 const texture=device.createTexture({label,size:[source.width,source.height],mipLevelCount:levels,
   format:'rgba8unorm',usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT});
 let c=source;
 for(let j=0;j<levels;j++){
   if(j){
     const b=paper(c.width>>1,c.height>>1);
     b.getContext('2d').drawImage(c,0,0,b.width,b.height);c=b;
   }
   device.queue.copyExternalImageToTexture({source:c},{texture,mipLevel:j},[c.width,c.height]);
 }
 return texture;
}
export function planTexture(device,res){
  const ratio=device.limits.maxTextureDimension2D>=5760?4:2;
  const page=paper(896*ratio,1440*ratio),p=page.getContext('2d',{alpha:false});
  p.scale(ratio,ratio);p.translate(448,720);
  drawLandscape(p);
  const atlas=mipTexture(device,page,8,'SYSU / landscape');
  res.views[33]=atlas.createView();
  uploadFinishes(device,res);
  return atlas;
}
// Look up the road plan only at surviving turf fragments. A displaced or
// excavated span naturally reveals dark soil. Nothing floats over a hole.
const turf=/*wgsl*/`
  if(mat==3u&&nGeo.y>.5){
    let at=o.at.xz*2.;
    let viewDot=max(.065,abs(dot(normalize(toEye),nGeo)));
    let footprint=dist*4.*tan(camera.fov*.5)/camera.resolution.y;
    let mip=log2(max(1.,4.*footprint*inverseSqrt(viewDot)));
    let pigment=textureSampleLevel(campusScheme,repeatSampler,at/vec2f(896.,1440.)+.5,mip).rgb;
    let tone=pigment*pigment;
    let detail=1.-smoothstep(.06,.84,footprint);
    let grass=smoothstep(.024,.126,pigment.g-pigment.r)*(1.-smoothstep(-.018,.048,pigment.b-pigment.g));
    let pond=smoothstep(.017,.06,pigment.b-pigment.g);
    let d=fract(at*vec2f(.93,1.91)+.015*pat.g);
    let edge=smoothstep(.009,.032+footprint, min(min(d.x,d.y),min(1.-d.x,1.-d.y)));
    let concrete=smoothstep(.46,.65,pigment.r)*(1.-grass);
    let broadGrass=cloudN(at*.103+.43);
    let blade=cloudN(at*.71+3.7);
    let cover=mix(.947+.131*pat.g, .56+.58*broadGrass+.32*blade,grass);
    let grit=clamp(.82+.41*pat.g+.21*(rel.r-.5),.7,1.32);
    col=tone*mix(vec3f(.45,.45,.45),vec3f(.174,.341,.114),grass)*cover*mix(1.,grit,detail)*mix(1.,.82+.18*edge,concrete*detail);
    rough=mix(.76,.94,grass);
    metal=0.;
    n=normalize(mix(n,nGeo,.49));
    if(pond>.1){
      let t=camera.time;
      let r1=sin(at.x*1.4+at.y*.72+t*1.32+3.*broadGrass);
      let r2=sin(at.x*.68-at.y*2.2-t*.88+2.*blade);
      let ripple=normalize(vec3f(.055*r1+.012*(rel.x-.5),1.,.045*r2));
      n=normalize(mix(n,ripple,pond));
      let gleam=pow(1.-max(.04,n.y*viewDot),3.);
      col=mix(col,tone*(.62+.096*r1*r2)+vec3f(.048,.114,.147)*gleam,pond);
      rough=mix(rough,.24,pond);metal=.26*pond;
    }
  }
`;
// Cut edges show the underlying stock. Original exterior and floor
// faces receive their own finish in both rendering paths below.
const core=/*wgsl*/`
  if(mat==6u||mat==5u||mat==27u||mat==49u||mat==12u||mat==45u||mat==35u||mat==36u){
    let f=uv*2.;
    let g=cloudN(f*.614);
    let grain=cityFxHash(floor(f*14.51))-.5;
    let scab=cloudN(f*6.47);
    let grit=1.+.136*(g-.5)+.147*(scab-.5)+.153*grain*texFade;
    let edgeR=abs(fract(f*vec2f(.37,1.))-.5);
    let seam=1.-.121*smoothstep(.461,.498,max(edgeR.x,edgeR.y))*texFade;
    var baseHue=vec3f(.225,.17,.127);
    if(mat==27u||mat==12u||mat==49u){
       baseHue=mix(vec3f(.46,.366,.253),vec3f(.58,.502,.395),g);
       let broken=1.-smoothstep(.17,.351,scab*.61+.39*g);
       baseHue=mix(baseHue,vec3f(.231,.122,.079),broken*.85);
    }
    if(mat==45u){baseHue=vec3f(.382,.322,.246);}
    if(mat==35u||mat==36u){baseHue=vec3f(.207,.169,.136);}
    col=baseHue*grit*seam;
    rough=.862;metal=.0;
    emit+=baseHue*vec3f(.087,.062,.039)*(.83-.42*night);
  }
  if(mat==7u||mat==25u||mat==26u){
    col*=vec3f(.91,.755,.61);
    metal=0.;rough=.905;
  }
`;
const originalFinish=/*wgsl*/`
  // Use precisely the same sunlight response and output transfer as the
  // decorative campus pass. The general rubble shader uses a different
  // tone curve which would make matching input colours visibly jump.
  let campusCover=campusOriginal(mp,axis,mat);
  if(campusCover.w>0.){
    let P=o.at*2.;
    let D=dist*2.;
    let sun=cityFxSun[0].xyz;
    let day=1.-night;
    let pixel=max(.0002,D*2.*tan(camera.fov*.5)/camera.resolution.y);
    let surfaceUV=select(uv,uv.yx,axis==0u)*2.;
    let paint=campusCover.rgb*finishGrain(surfaceUV,pixel);
    let ambient=campusDiffuse(P,nGeo,sun,shadow,day);
    let direct=paint*(ambient+dyn*dynAO+flashBoost);
    return campusAir(direct,P,D,camera.at.y*2.,camera.service.y,day);
  }
`;
export function dressGround(source){
  const key='  let lit = clamp(diffuse + directSpec + envRefl + dynSpec + emit,';
  if(!source.includes('var ashBlend=0.;')||!source.includes(key))throw Error('Campus material insertion point missing');
  return source.replace('var ashBlend=0.;',turf+core+'\n  var ashBlend=0.;')
    .replace(key,originalFinish+key)+
    '\n@group(2) @binding(33) var campusScheme: texture_2d<f32>;\n'+surfaceLight+finishLookup;
}
