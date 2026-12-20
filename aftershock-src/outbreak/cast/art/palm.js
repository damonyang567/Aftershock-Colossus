// Outbreak shirts.js and distress.js. Keep each material linkable on its
// own, with the same film, weave and lighting response on all four cuts.
import {maps} from './outfit.js';
export const textures={castBuckskin:maps.castBuckskin,castBuckskinpbr:maps.castBuckskinpbr};
// A split in rest metres. The raised lip catches more light than the
// recessed edge. Let the stray threads disappear before they shimmer.
export function frayedCloth(name){return `
fn ${name}(base:vec3f,q:vec2f,grain:f32,px:f32,snag:bool)->vec3f{
 if(abs(q.x)>.095||abs(q.y)>.061||px>=.017){return base;}
 let fine=1.-smoothstep(.002,.017,px);
 let tuft=(abs(fract(67.*q.x+4.*grain)-.5)-.25)*fine;
 let pull=q.y+.043*grain+.011*tuft+.137*abs(q.x+.018);
 let split=abs(pull)+.235*abs(q.x)-.014;
 let nick=abs(pull+.017-.31*q.x)+.21*abs(q.x+.018)-.0055;
 let edge=select(split,min(split,nick),snag);
 let hole=1.-smoothstep(-.002-px,.001+px,edge);
 let lip=1.-smoothstep(.0004,.0038+px,abs(edge-.0018));
 let thread=clamp(.41+2.9*grain+tuft+13.*pull,0.,1.);
 let shadow=vec3f(.021,.003,.002)+.044*base;
 let yarn=.41*base+vec3f(.35,.26,.17)*thread;
 let torn=mix(mix(base,shadow,hole),yarn,.89*lip);
 return mix(base,torn,fine);
}
`}
export function clothFinish(name){return `
fn ${name}(c:VertexOutput,base:vec3f,weave:vec3f,ink:vec2f)->vec4f{
 let basis=normalize(c.coatNormal)*select(-1.,1.,c.frontFacing);
 var dye=base;
 var gloss=weave.b;
 var film=0.;
 let fibre=weave.rg-.5;
 if(ink.r>.033||ink.g>.06){
  // The red channel wicks into the yarn, green fills its valleys. A dark
  // oxide edge survives around the smaller, smoother pool of fresh blood.
  let grain=dot(fibre,vec2f(.28,.34));
  let soak=smoothstep(.035,.65,ink.r*(1.+grain));
  film=smoothstep(.079,.74,ink.g*(1.24+grain));
  let luma=max(0.,dot(base,vec3f(.36,.5,.14)));
  let stain=base*vec3f(.172,.026,.033)+vec3f(.023,.0017,.0025);
  let pool=vec3f(.159,.0031,.0064)*(.46+1.33*luma+.65*grain+.33*film);
  dye=mix(mix(base,stain,soak),pool,film);
  gloss=mix(gloss,.15+.78*film,max(soak,film));
 }
 // Use one cotangent frame for the thread relief and the liquid meniscus.
 // Take the derivatives before branching, even on a dry edge of the stamp.
 let dx=dpdx(c.at);let dy=-dpdy(c.at);
 let du=dpdx(c.mvMapUv);let dv=-dpdy(c.mvMapUv);
 let x=cross(dy,basis);let y=cross(basis,dx);
 let t=x*du.x+y*dv.x;let s=x*du.y+y*dv.y;
 let slope=fibre*(.71*(1.+min(0.,c.mwashOut.x))*(1.-.52*film));
 var relief=t*(slope.x*inverseSqrt(max(dot(t,t),1.e-24)))+
            s*(slope.y*inverseSqrt(max(dot(s,s),1.e-24)));
 let fluid=vec2f(dpdx(film),-dpdy(film));
 if(!bwCastCompact()&&dot(c.at-camera.at,camera.forward)<3.15&&film>0.){
  let det=dot(dx,x);
  relief-=(x*fluid.x+y*fluid.y)*(.00086*sign(det)/max(1.e-10,abs(det)));
 }
 let n=normalize(basis+relief);
 let delta=max(abs(dpdx(basis)),abs(dpdy(basis)));
 let rough=min(1.,.986-.628*gloss+max(delta.x,max(delta.y,delta.z)));
 return zCastCloth(WestFinish(dye,c.at,n,rough,0.,vec3f(0.),vec4f(0.),vec3f(0.),vec4f(21.,film,1.-gloss,0.)),basis);
}
`}

export const surface=clothFinish("bwPalmFinish")+`
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.mvMapUv.x,1.-c.mvMapUv.y);
 let leather=textureSample(castBuckskin,repeatSampler,uv).rgb*c.mvColor;
 let hide=textureSample(castBuckskinpbr,repeatSampler,uv).rgb;
 // The glove's second chart crosses the sewn fingers continuously. Shift
 // the fingertips into the thick end of the drips, leaving the cuff dry.
 let grip=c.mtransfer.z;
 let stamp=c.mtransfer.xy-vec2f(.039,.162)*grip;
 let ink=textureSample(castStage,linearSampler,stamp).rg;
 // Scuffed high points stay buff. Leave oily, dark hide in the creases
 // and let the fingertips pick up a thicker coat than the palm.
 let rub=grip*clamp(.19+2.6*(hide.r-hide.g)+.52*hide.b,0.,1.);
 let worn=leather*(.71+.58*rub-.39*grip)+vec3f(.054,.034,.018)*rub;
 return bwPalmFinish(c,worn,hide,ink*vec2f(1.61,1.47)*grip);
}
`;
