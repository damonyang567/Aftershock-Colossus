// Both cuts share the skinning and material shader. Only the full cut
// needs a fallback for secondary cameras and the shadow pass.
import {garment} from './garment.js';
import {bodyCount,farCount} from './wardrobe.js';
export function skin(compact){
 return `
var<storage,read> outbreakSuit:array<vec4f>;
var<storage,read> outbreakBones:array<mat4x4f>;
struct VertexOutput{at:vec3f,n:vec3f,q:vec3f,@interpolate(flat) mark:vec4f,@interpolate(flat) dye:vec4f,@interpolate(flat) details:vec2f,@interpolate(flat) contact:vec4f}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var o:VertexOutput;
 let index=v.vertexIndex;
${compact?' let distant=true;':` let distant=!isMainCamera;
 if(distant&&index>=${farCount}u){o.at=camera.at-camera.forward;return o;}
`}
 let base=13u*u32(round(color_h(k)));
 let palette=outbreakBones[base+12u];
 let j=2u*(index+select(0u,${bodyCount}u,distant));
 let p=outbreakSuit[j];let a=outbreakSuit[j+1u];let joint=u32(p.w);
 let transform=outbreakBones[base+joint];
 // Original actorMarks radii and 90 ms colour transition. Skin the
 // placement in rest space so a swinging sleeve carries its own hit.
 // The torso's first homogeneous coefficient clips an emerging
 // actor to the deck. Its contact token uses the palette instead.
 let token=select(transform[0].w,-palette[3].z,joint==0u);
 // Keep the packed words flat. Perspective interpolation would
 // discard low bits, especially on steeply receding sleeves.
 let mirror=select(1.,-1.,joint==1u&&palette[3].y>.5);
 o.contact=vec4f(token,transform[1].w,transform[2].w,mirror);
 var shell=p.xyz;
 if(joint==1u){
  let face=u32(palette[3].x)&3u;
  let crown=vec4f(.001,.006,-.005,.004)[face];
  let cheek=vec4f(.987,.948,1.048,1.016)[face];
  let chin=vec4f(-.028,-.075,.073,.024)[face];
  let gaze=vec4f(-.001,.002,-.002,.001)[face];
  let mask=smoothstep(-.044,.019,p.y);
  let eyes=max(0.,1.-abs(p.y-.086)*26.)*smoothstep(.014,.067,p.z);
  shell.x*=1.+mask*((cheek-1.)+chin*(1.-smoothstep(.024,.081,p.y)));
  shell.y+=crown*smoothstep(.125,.213,p.y)+gaze*eyes;
 }
 o.at=(transform*vec4f(shell,1.)).xyz;
 if(joint==1u&&p.y< -.009){
  let collar=(outbreakBones[base]*vec4f(p.x*.92,p.y+.639,p.z+.015,1.)).xyz;
  let gap=collar-o.at;
  if(dot(gap,gap)<.0625){o.at=mix(o.at,collar,smoothstep(.009,.073,-p.y));}
 }
 let bed=outbreakBones[base][0].w;
 if(bed>0.){o.at.y=max(o.at.y,bed-1024.012);}
 o.n=(transform*vec4f(a.xyz,0.)).xyz;o.q=p.xyz;
 let skin=a.w==3.||a.w==13.||a.w==12.;
 let trousers=a.w==1.;let boot=joint==4u||joint==7u;
 var dye=select(palette[0].xyz,palette[1].xyz,trousers);
 if(boot||a.w==4.){dye=vec3f(.043,.036,.032);}
 if(skin){dye=palette[2].xyz*vec3f(.67,.84,.73);}
 if(joint==1u&&(a.w==6.||a.w==8.)){dye=vec3f(.052,.015,.007);}
 o.dye=vec4f(dye,palette[0].w);
 o.mark=vec4f(p.w,palette[1].w,palette[2].w,palette[3].w);
 o.details=vec2f(a.w,palette[3].x);
 if(joint==1u){o.details.y+=palette[3].y*.999;o.q.x=select(p.x,-p.x,palette[3].y>.5);}
 return o;
}
${garment(compact)}
fn stirShade(c:VertexOutput)->bool{return true;}
// The original infected study contains four 320-pixel faces. Locate
// each portrait by its eye centres and mouth in an unposed head frame.
fn feverFace(p:vec3f,details:vec2f,fleck:f32,px:f32)->vec3f{
 let tile=u32(details.y)&3u;
 let guide=array<vec4f,4>(
   vec4f(169.,134.,43.,233.),vec4f(166.,143.,42.,237.),
   vec4f(168.,126.,44.,231.),vec4f(168.,130.,42.,225.))[tile];
 let x=abs(p.x);let chin=86.-p.y;
 let side=1.-smoothstep(2.,58.,p.z);
 let ear=details.x==13.;
 let dx=x*(guide.z/31.)-max(0.,x-48.)*.42;
 let v=guide.y+min(chin,0.)*1.74+clamp(chin,0.,54.)*((guide.w-guide.y)/54.)+
   max(0.,chin-54.)*1.41;
 let neck=1.-smoothstep(-9.,11.+39.*side,p.y);
 let variety=fract(details.y)-.5;
 let temple=smoothstep(10.,55.,x);
 let hairline=array<f32,4>(161.,134.-17.*temple,145.+2.*temple,154.+16.*temple)[tile]+variety*14.;
 let nape=smoothstep(-69.,-3.,p.z);
 let scalp=1.-smoothstep(10.,56.,p.z);
 let brow=mix(hairline,mix(26.,107.,nape)+variety*14.,scalp);
 let h=p.y+fleck*5.+select(0.,sin(p.x*.23+p.z*.16)*2.,tile==3u);
 let growth=smoothstep(brow-8.,brow+8.,h);
 let bald=tile==0u;
 let hair=select(growth,growth*scalp*(1.-smoothstep(114.,173.+variety*26.,h)),bald);
 let sideU=103.+p.z*.157;
 var uv=vec2f(guide.x+sign(p.x)*mix(dx,sideU,side),mix(v,143.-(p.y-86.)*.81,side*.76));
 if(ear){
  uv=vec2f(guide.x+sign(p.x)*(108.+p.z*.49),156.-(p.y-67.)*1.27);
 }
 let throat=(1.-smoothstep(-19.,12.,p.y))*smoothstep(-12.,33.,p.z);
 uv=mix(uv,vec2f(guide.x+p.x*.97,guide.w+47.-p.y*.39),throat);
 // One filtered colour read for face, ears and neck together. Fade to
 // the local skin pigment before the front study wraps onto the skull.
 uv=clamp(uv,vec2f(49.,6.),vec2f(276.,305.));
 let lod=clamp(log2(max(1.,px*1056.)),0.,4.);
 let portrait=textureSampleLevel(fallenFace,repeatSampler,uv/320.,i32(tile),lod).rgb;
 let flesh=array<vec3f,4>(vec3f(.33,.216,.176),vec3f(.366,.228,.18),
                           vec3f(.13,.077,.059),vec3f(.274,.159,.127))[tile];
 let hairColor=array<vec3f,4>(vec3f(.18,.16,.14),vec3f(.013,.009,.011),
                               vec3f(.063,.046,.043),vec3f(.029,.018,.015))[tile];
 let close=1.-smoothstep(.0011,.0035,px);
 let comb=select(.33*p.x+.29*p.z-.18*p.y, .52*x+.21*p.z+.072*p.y,tile==1u);
 let cell=floor(p*1.14);
 let grit=cityFxHash(cell.xy+cell.z*vec2f(137.,29.))-.5;
 let fibers=.13*fleck+(.88*grit+select(.34*sin(comb+grit*1.5),.54*grit,tile==2u))*close;
 let part=select(0.,(1.-smoothstep(.2,2.8,abs(p.x+variety*14.+p.z*.051+grit*2.4)))*smoothstep(0.,50.,p.z),tile==1u);
 let locks=mix(hairColor*(.99+.62*fibers+variety*.26),flesh,.088*part);
 let mottled=flesh*(.89+.033*fleck+.16*grit*close);
 let fade=max(max(side*.94,neck*(1.-.63*throat)),smoothstep(125.,159.,p.y));
 let skin=mix(portrait,mottled,select(fade,.62,ear));
 let tendon=smoothstep(1.,10.,abs(x-29.-p.y*.23));
 let shade=select(1.-.28*neck-.114*side,.75,ear)*(.63+.37*smoothstep(-52.,14.,p.y))*(1.-.13*throat*tendon);
 return mix(skin,locks,select(hair,.0,ear))*shade*(1.+.04*fleck+variety*.16);
}
fn obStrike(base:vec3f,offset:vec3f,grain:f32,turn:f32,fresh:bool)->vec3f{
 let delta=offset*vec3f(1.,1.234568,1.);
  let d2=dot(delta,delta);
  if(d2<1.39){
   // The source scar.js fan has a .61 core. Its 24 short points
   // sit 32% across each sector. Evaluate only inside the stamp.
   let plane=select(delta.xy,delta.zy,abs(delta.z)>abs(delta.x));
   let angle=atan2(plane.y,plane.x+.000001)+2.4*turn;
   let step=24.*fract(angle*.15915494);
   let f=fract(step);
   let peak=.93-.21*cos(.3*floor(step));
   let r=mix(.61,peak,min(f/.32,(1.-f)/.68));
   let spot=1.-smoothstep(r*r-.085,r*r+.085,d2+grain*.048);
   let ink=select(vec3f(.122,.00273,.00651),vec3f(.546,.0168,.0168),fresh);
   return mix(base,ink,spot);
  }
 return base;
}
fn fragment(c:VertexOutput)->vec4f{
 let footprint=dpdy(c.at);
 let v=normalize(camera.at-c.at);let geo=normalize(c.n);
 let n=select(-geo,geo,dot(v,geo)>=0.);
 let off=select(vec2f(c.details.y*.227,c.details.y*.643),vec2f(0.),c.mark.x==1.);
 let uv=c.q.xy+c.q.z*vec2f(.73,.45)+off;
 let grain=cityFxHash(floor(uv*406.))-.5;
 let scar=cloudN(uv*23.+c.mark.x)+grain*.17;
 let ridge=sin(dot(c.q,vec3f(35.,101.,48.))+scar*4.);
 var dye=c.dye.rgb*(.72+.31*scar+.12*ridge+.13*grain);
 let ax=abs(c.q.x);let y=c.q.y;let front=smoothstep(.012,.067,c.q.z);
 var glow=vec3f(0.);
 if(c.mark.x==1.){
  let lid=vec2f((ax-.031)*119.,(y-.086)*231.);
  let alive=select(1.,0.,c.mark.w>.12);
  let gleam=max(0.,1.-dot(lid,lid));
  let glint=gleam*gleam*front*alive;
  if(textureDimensions(fallenFace,0).x>4u&&textureNumLayers(fallenFace)>=4u){
   dye=feverFace(c.q*1000.,c.details,grain,length(footprint));
   glow=vec3f(.124,.108,.069)*glint;
  }else{
   // Temporary surface while the original atlas arrives. Use rig-local
   // coordinates so a missed network request never hides the actor.
   let tile=u32(c.details.y)&3u;
   let base=array<vec3f,4>(vec3f(.33,.216,.176),vec3f(.366,.228,.18),vec3f(.13,.077,.059),vec3f(.274,.159,.127))[tile];
   let pit=vec2f(lid.x,lid.y-17.*(ax-.027));
   let socket=front*(1.-smoothstep(.71,9.,dot(pit,pit)));
   let throat=1.-smoothstep(-.043,.028,y);
   let maw=vec2f(c.q.x*32.,(y-.032+grain*.002+ax*.14)*select(117.,71.,tile==2u));
   let bite=front*(1.-smoothstep(.49,1.21,dot(maw,maw)));
   let grit=.6+.42*scar+.12*grain+.07*ridge;
   dye=base*grit*(1.-.72*socket)*(1.-.35*throat);
   dye=mix(dye,vec3f(.052,.006,.005),bite);
   let line=abs(maw.y-.31);
   let teeth=(1.-smoothstep(.09,.29,line))*smoothstep(.11,.29,abs(fract(maw.x*4.)-.5));
   dye=mix(dye,vec3f(.43,.33,.21),teeth*bite);
   let skull=smoothstep(.124,.148,y-.59*min(0.,c.q.z-.04)+grain*.01);
   let cropped=select(skull,skull*(1.-smoothstep(.0,.056,c.q.z)),tile==0u);
   dye=mix(dye,vec3f(.034,.023,.019)*grit,cropped);
   glow=vec3f(.26,.14,.066)*glint;
  }
  let stain=smoothstep(.65,.83,scar+.21*c.mark.y+.12*max(0.,ridge));
  dye=mix(dye,vec3f(.093,.008,.005),stain*.075);
 }else{
  dye=wardrobePattern(c.q,c.details,c.mark.x,c.dye.rgb,c.mark.z,c.mark.y,scar,ridge,grain,length(footprint));
 }
 // actorMotion.instance mixes 0xe76d40 into the surface before
 // lighting. Do not make the entire model glow in the dark.
 dye=mix(dye,vec3f(.799103,.152926,.051269),.48*c.dye.w);
 let token=c.contact.x;
 if(token>.5){
  let joint=u32(c.mark.x);
  let r=select(.043,select(.067,.046,joint==1u),joint<=1u);
  let surfacePos=c.q*vec3f(c.contact.w,1.,1.);
  if(token<4.){
   let phase=select(1.,2.,token>1.5);
   let center=vec3f(token-phase,c.contact.yz);
   dye=obStrike(dye,(surfacePos-center)/r,grain,c.details.y,phase>1.5);
  }else{
   let p=vec3u(c.contact.xyz);
   let marks=vec4u(p.x&262143u,(p.x>>18u)|((p.y&4095u)<<6u),
      (p.y>>12u)|((p.z&63u)<<12u),p.z>>6u);
   let stepY=select(100.,select(70.,150.,joint==1u),joint<=1u);
   let biasY=select(.52,select(.14,.16,joint==1u),joint<=1u);
   // Oldest first, just like the donor's wound list. The current
   // shot stays bright even when it lands over a settled one.
   for(var i=0u;i<4u;i++){
    let bits=marks[3u-i];
    if(bits!=0u){
     let pin=vec3f(f32(bits&63u)*.01-.32,f32((bits>>6u)&63u)/stepY-biasY,
       f32((bits>>12u)&31u)/64.-.208);
     dye=obStrike(dye,(surfacePos-pin)/r,grain,c.details.y+f32(i)+1.,bits>=131072u);
    }
   }
  }
 }
 let key=sunlit(c.at,n)*sunlightPower()*(1.-nightfall());
 let fill=daylightIrradiance(n)*(.78-.61*nightfall())+vec3f(.21,.16,.14);
 let direct=max(0.,dot(cityFxSun.xyz,n)+.12)*vec3f(1.67,1.45,1.25)*key;
 let rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
 let litBody=dye*(fill+direct+firelight(c.at,n)+.3183098862*obShotLight(c.at,n))+select(.064,.008,c.details.x==10.&&c.mark.x==0.)*rim*vec3f(.75,.85,1.);
 return vec4f(aerial(litBody+glow,c.at),1.);
}
`;
}
