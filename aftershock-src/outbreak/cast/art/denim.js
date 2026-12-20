// Outbreak shirts.js and costume.js. The two halves of a jean share
// one knee chart. On shorts the auxiliary chart describes the bare leg.
import {maps} from './outfit.js';
import {clothFinish,frayedCloth} from './palm.js';
export const textures={castSelvedge:maps.castSelvedge,castSelvedgepbr:maps.castSelvedgepbr};
export const surface=clothFinish("bwDenimFinish")+frayedCloth("bwDenimSplit")+`
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.mvMapUv.x,1.-c.mvMapUv.y);
 var dye=textureSample(castSelvedge,repeatSampler,uv).rgb;
 var weave=textureSample(castSelvedgepbr,repeatSampler,uv).rgb;
 let tissueUv=vec2f(c.mtransfer.x,1.-c.mtransfer.y);
 let tx=dpdx(tissueUv);let ty=dpdy(tissueUv);
 // Take derivatives on the continuous bolt, before wrapping at the rear
 // seams. A swapped atlas panel still winds opposite to its partner.
 let sx=dpdx(uv);let sy=dpdy(uv);
 if(c.mwashOut.x<0.){
  let tissue=textureSampleGrad(castKnit,repeatSampler,tissueUv,tx,ty).rgb;
  // The photographed contusions lose green before the deep cuts lose
  // red. Keep their colour through the pallor, clear of the sock welt.
  let pale=vec3f(.098,.138,.108)+tissue*vec3f(.419,.455,.398)+vec3f(.124,.124,.131)*tissue.r;
  let bruise=1.-smoothstep(.127,.513,tissue.g);
  let skin=mix(pale,pale*vec3f(.81,.39,.48),bruise);
  let torn=mix(vec3f(.097,.005,.004),skin,smoothstep(.067,.423,tissue.r));
  let sock=vec3f(.33)+1.66*dye;
  dye=mix(dye,mix(torn,sock,-c.mwashOut.y),-c.mwashOut.x)*c.mvColor;
 }else{
  dye*=c.mvColor;
  let x=fract(2.*uv.x)-.5;
  let y=uv.y-.5275;
  if(abs(x)<.29&&y> -.23&&y<.39){
   let trailing=(sx.x*sy.y<sx.y*sy.x)==c.frontFacing;
   let panel=uv.x>.5;
   let bias=select(-.078,.049,panel);
   // The garment tint survives pose lighting. Vary how deeply the old
   // stain shows through faded indigo and warmer work trousers.
   let warm=smoothstep(.5,.78,c.mvColor.r/max(.001,c.mvColor.r+c.mvColor.b));
   let grain=dot(weave.rg-.5,vec2f(.69,.53));
   let front=1.-smoothstep(.116,.289,abs(x));
   // A dragged knee breaks the pale warp. A glancing strike on the
   // other side leaves an angled splash with narrower trails below it.
   let scrape=select(y-bias+.13*x,y+.085-.24*x,trailing);
   let scuff=front*(1.-smoothstep(.013,.091,abs(scrape+.024*grain)));
   dye+=vec3f(.048,.047,.041)*scuff*(.47+weave.r);
   if(trailing==panel){
    let px=clamp(.55*(abs(sx.y)+abs(sy.y)+abs(sx.x)+abs(sy.x)),.0005,.021);
    let rip=vec2f(.62*x-.012,select(.81,1.37,panel)*scrape);
    dye=mix(dye,bwDenimSplit(dye,rip,grain,px,panel),select(.91,1.-.8*warm,panel));
   }
   let smear=panel!=trailing;
   let off=select(vec2f(.204,.393),vec2f(.537,.279),smear);
   let stamp=off+vec2f(1.65*x+.57*y,2.07*(y+bias)-.42*x);
   let edge=min(stamp,1.-stamp);
   let strength=select(.26+.33*warm,.94-.62*abs(warm-select(1.,0.,panel)),smear);
   let load=front*smoothstep(0.,.063,min(edge.x,edge.y))*strength;
   if(load>0.){
    let skew=mat2x2f(vec2f(3.3,-.84),vec2f(.57,2.07));
    let mark=textureSampleGrad(castStage,linearSampler,stamp,skew*sx,skew*sy).rg;
    let oxide=load*smoothstep(.091,.87,dot(mark,vec2f(.81,.37))+.71*grain);
    dye=mix(dye,dye*vec3f(.194,.034,.025)+vec3f(.038,.002,.002),oxide);
    weave.b*=1.-.61*oxide;
   }
  }
 }
 return bwDenimFinish(c,dye,weave,vec2f(0.));
}
`;
