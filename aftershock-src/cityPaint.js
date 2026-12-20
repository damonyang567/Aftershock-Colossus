import {gameFor} from './games/entry.js';
import {state as s} from './state.js';
import {miamiID} from './miami/card.js';
import {facade} from './facade.js';
import {crawlerFinish} from './games/crawlerFinish.js';
// The finished light of the city, kept from picture to picture. A pixel
// knows its face by number and its point by depth, so the lens of the last
// picture says where that point was painted then, wherever the eye or the
// piece went since. Of every block of four pixels one is painted anew in
// each picture: one whose face was not there before, else the next in turn.
// So the light costs a quarter of the picture, in any picture. What was
// there before in the pixel painted anew says how the light turned, as in
// a flash, and the others follow it at once.
// Many a desk gives a program sixteen pictures to read and no more. The
// paint reads all sixteen, so what it needs of the sun's maps, the smoke,
// the pavement and the dust is found in a pass before it.
const full={format:'rgba16float',size:1},half={format:'rgba16float',size:.5};
export const textures={carriedPaint:full,paintSun:half,freshPaint:half,formerPaint:half,lightTurn:half,paintedCity:full};
const wanted=new Uint32Array(1);
// Queue only the expensive material pass while the Miami worker builds.
// The screen still shows the sketch until the normal lens and history are ready.
// A fresh, unwritten paintSun is zero, so paintCity rejects every block immediately.
const early=!pointer.touch&&typeof room!=='undefined'&&room.name&&gameFor(room.name)===miamiID;
// A room chooses its finish before compilation. Only one entry is
// awake and writes the two half-size targets. Both use the same brush.
// Switching cities can reuse the page, so the room hint only prewarms.
const materialWanted=new Uint32Array(1),coastWanted=new Uint32Array([early?1:0]);
const city=()=>s.game===miamiID;
function finish(coast,force){
 const on=coast?coastWanted:materialWanted;
 const off=coast?materialWanted:coastWanted;
 if(off[0]){off[0]=0;gpu.writeBuffer(off);}
 if(!on[0]||force){on[0]=1;gpu.writeBuffer(on);}
}
export function step(){
 if(pointer.touch)return;
 if(wanted[0]||city())finish(city(),false);
}
export const buffers={paintedLens:()=>208,paintWanted:wanted,materialWanted,coastWanted};
export const paint={
 ask(){
  wanted[0]=1;gpu.writeBuffer(wanted);
  finish(city(),true);
 },
 get ran(){
  const skip=city()?ordinary:coast;
  return passes.every(p=>p===skip||p.ran);
 }
};
const paintTimes=()=>s.vrStreet?0:1;
const ordinary={label:'Paint the city',shader:'paintCity',target:['freshPaint','formerPaint'],awake:'materialWanted',times:()=>city()?0:paintTimes()};
const coast={label:'Paint Miami',shader:'paintCityMiami',target:['freshPaint','formerPaint'],awake:'coastWanted',times:()=>city()?paintTimes():0};
export const passes=[
 {label:'Lens of the last picture',shader:'turnLens',count:()=>s.vrStreet?0:wanted[0]},
 {label:'Carry the paint',shader:'carryPaint',target:'carriedPaint',awake:'paintWanted',times:paintTimes},
 {label:'Sun on the city',shader:'sunOnCity',target:'paintSun',awake:'paintWanted',times:paintTimes},
 ordinary,coast,
 {label:'Turn of the light',shader:'turnLight',target:'lightTurn',awake:'paintWanted',times:paintTimes},
 {label:'Lay the paint',shader:'layPaint',target:'paintedCity',awake:'paintWanted',times:paintTimes}
];
export const shader=crawlerFinish+facade("sun")+facade("atlas")+facade("street")+`
// Four rows of this picture's lens, four of the last one's: the eye, the
// way ahead, and the way to the right and the lower edge of the glass.
// Without the shift inside a pixel: a still eye finds each pixel in its
// place. Then how many pictures there were, and how much of a new sample
// is laid over the one before: half of it while the eye rests.
var<storage,read_write> paintedLens:array<vec4f>;
fn turnLens(i:u32){
 for(var k=0u;k<4u;k++){paintedLens[k+4u]=paintedLens[k];}
 let lens=steadyOptic();
 paintedLens[9]=vec4f(lens.right,lens.aperture);
 paintedLens[10]=vec4f(lens.up,lens.aspect);
 // The post passes use the main eye. Resolve the common matrix
 // products once here. The settled lens and the jittered depth ray
 // are deliberately different, including at the edge of a turn.
 let a=mainCamera.matrix*vec4f(mainCamera.at,1.);
 let b=mainCamera.matrix*vec4f(mainCamera.forward,0.);
 paintedLens[11]=vec4f(a.zw,b.zw);
 let size=mainCamera.resolution;let tall=lens.aperture;
 paintedLens[12]=vec4f(tall*size.x/size.y,-tall,size);
 paintedLens[0]=vec4f(lens.at,0.);
 paintedLens[1]=vec4f(lens.forward,0.);
 paintedLens[2]=vec4f(lens.right/(lens.aperture*lens.aspect),0.);
 paintedLens[3]=vec4f(-lens.up/lens.aperture,0.);
 let ahead=lens.at+lens.forward*9.;
 let moved=length(onGlass(ahead,4u)-onGlass(ahead,0u))*.5*mainCamera.resolution.y;
 // The two cameras are shared by the entire image. Test equality once.
 let still=all(paintedLens[0]==paintedLens[4])&&all(paintedLens[1]==paintedLens[5])&&
    all(paintedLens[2]==paintedLens[6])&&all(paintedLens[3]==paintedLens[7]);
 paintedLens[8]=vec4f((paintedLens[8].x+1.)%16.,mix(.5,1.,smoothstep(.04,.6,moved)),select(0.,1.,still),0.);
}
fn onGlass(p:vec3f,lens:u32)->vec2f{
 let d=p-paintedLens[lens].xyz;
 return vec2f(dot(d,paintedLens[lens+2u].xyz),dot(d,paintedLens[lens+3u].xyz))/max(.001,dot(d,paintedLens[lens+1u].xyz));
}
// Beside its light a pixel keeps the number of its face, as half a float
// holds it, under nought where it is live. Nought is no pixel of the city.
// 'unpainted' has no light, or that of another face.
const unpainted=61440.;
fn faceTag(seen:u32)->f32{return unpack2x16float(1024u+((seen*2654435769u)>>16u)%27648u).x;}
fn faceBody(mark:u32)->u32{
 let seen=faceOf(mark);
 if((seen>>31u)!=0u){return skinOf(hullAt(0u,seen&2147483647u)).body;}
 let row=(seen-1u)>>2u;
 if(row<cityFxSight[1]){return 0u;}
 return (sightSpan(row).w>>8u)&8191u;
}
// Keep the original eye boundary during a resize. Preserve the
// arithmetic order so subpixel thresholds stay in the same place.
fn paintRange(px:vec2i)->f32{
 let v=paintedLens[11];let d=textureLoad(cityKeyDepth,px,0);
 return (v.x-d*v.y)/(d*v.w-v.z);
}
fn paintRay(px:vec2f)->vec3f{
 let g=paintedLens[12];let at=((px-eyeCorner(px.x))/g.zw*2.-1.)*g.xy;
 return mainCamera.forward+mainCamera.right*at.x+mainCamera.up*at.y;
}
fn carryPaint(p:Pixel)->vec4f{
 let px=vec2i(p.px.xy);
 let seen=textureLoad(cityKeys,px,0).x;
 if(!ofCity(seen)){return vec4f(0.);}
 let none=vec4f(0.,0.,0.,unpainted);
 let id=faceBody(seen);
 let tag=faceTag(seen);
 if(id==0u&&paintedLens[8].z>0.){
  let c=textureLoad(paintedCity,px,0);
  return select(none,c,abs(c.a)==tag);
 }
 let size=eyePixels();
 let here=mainCamera.at+paintRay(vec2f(px)+.5)*paintRange(px);
 var was=here;
 if(id>0u){
  let t=cityFxFrames[id];
  let q=(here-t[3].xyz)*mat3x3f(t[0].xyz,t[1].xyz,t[2].xyz);
  was=(cityFxFrames[8192u+id]*vec4f(q,1.)).xyz;
 }
 let from=vec2f(px)+(onGlass(was,4u)-onGlass(here,0u))*.5*size;
 // Never carry color across the join between the two eye pictures.
 let corner=eyeCorner(f32(px.x));
 if(any(from<corner)||any(from>corner+size-1.)){return none;}
 let uv=(from+.5)/vec2f(textureDimensions(paintedCity));
 let near=textureGather(3,paintedCity,linearSampler,uv);
 if(all(abs(near)==vec4f(tag))){
  return vec4f(textureSampleLevel(paintedCity,linearSampler,uv,0.).rgb,near.x);
 }
 // At an edge only the pixels of the same face count. The point may have
 // lain in the pixel beside it.
 let base=floor(from);let t=from-base;
 // The gather already proved when all four central samples have
 // another owner. At a texel boundary either footprint may win the
 // floating point tie. Take the full path there and on any resize.
 let stable=all(t>vec2f(.003))&&all(t<vec2f(.997))&&all(size<=vec2f(8192.));
 let first=select(0,4,stable&&all(abs(near)!=vec4f(tag)));
 var sum=vec4f(0.);var kept=0.;
 for(var k=first;k<6;k++){
  let step=array<vec2i,6>(vec2i(0,0),vec2i(1,0),vec2i(0,1),vec2i(1,1),vec2i(-1,0),vec2i(0,-1))[k];
  let tap=vec2i(base)+step;
  if(any(tap<vec2i(corner))||any(tap>=vec2i(corner+size))){continue;}
  let c=textureLoad(paintedCity,tap,0);
  if(abs(c.a)!=tag){continue;}
  let w=mix(1.-t,t,vec2f(step));
  sum+=vec4f(c.rgb,1.)*(.0001+select(w.x*w.y,0.,k>3));kept=c.a;
 }
 if(sum.a==0.){return none;}
 return vec4f(sum.rgb/sum.a,kept);
}
// Which pixel of a block is painted in this picture, -1 if none is the
// city's. 'a': what the four keep, the right one second, the lower third.
// Where a joint is thinner than a pixel, the face in it is another with
// every shift of the lens, and it is always unpainted. So such a one comes
// first in every second picture only, and the others keep their turn. In
// four pictures each of the four comes by once.
fn pixelDue(a:vec4f)->i32{
 let n=u32(paintedLens[8].x);let ahead=(n&1u)!=0u;
 let first=(n>>1u)+select(0u,2u,ahead);
 var due=-1;
 for(var j=0u;j<4u;j++){
  let k=array<i32,4>(0,3,1,2)[(first+j)&3u];
  if(ahead&&a[k]==unpainted){return k;}
  if(due<0&&a[k]!=0.){
   if(!ahead){return k;}
   due=k;
  }
 }
 return due;
}
// The ray through a pixel from the eye at rest. The film shifts its lens
// with every picture, and the pixels of a block are painted in different
// ones: on a thin line one would hit and its neighbour miss. So the paint
// has four shifts of its own, and all of a block are painted in the same.
fn brushRay(px:vec2i)->vec3f{
 let shift=array<vec2f,4>(vec2f(-.375,.125),vec2f(.375,-.125),vec2f(-.125,-.375),vec2f(.125,.375))[(u32(paintedLens[8].x)>>2u)&3u];
 let right=paintedLens[9];let up=paintedLens[10];
 let q=((vec2f(px)-eyeCorner(f32(px.x))+.5+shift)/eyePixels()-.5)*vec2f(2.*up.w,-2.);
 return paintedLens[1].xyz+(right.xyz*q.x+up.xyz*q.y)*right.w;
}
fn blockTags(block:vec2i)->vec4f{
 let a=textureGather(3,carriedPaint,linearSampler,(vec2f(block)*2.+1.)/vec2f(textureDimensions(carriedPaint)));
 return a.wzxy;
}
// For the pixel of each block that is painted: how much of the sun gets
// there, past walls and smoke, how open the pavement lies, and its powder.
fn sunOnCity(p:Pixel)->vec4f{
 let block=vec2i(p.px.xy);
 let due=pixelDue(blockTags(block));
 if(due<0){return vec4f(0.);}
 let px=block*2+vec2i(due&1,due>>1);
 // Alpha 0 means empty. Slots 1..4 carry light, 5..8 carry finished
 // static colour, 9..12 carry live colour. All twelve are exact in half.
 let mark=textureLoad(cityKeys,px,0).x;let ray=brushRay(px);
 let sun=sunFace(px,mark,ray);
 if(sun.w>1.||sun.w<0.){
  // Preserve the same half-precision light that crossed paintSun before.
  let c=atlasFace(px,mark,ray,quantizeToF16(sun.xyz),u32(max(0.,-sun.w)));
  return vec4f(min(c.rgb,vec3f(60000.)),f32(due+1)+select(4.,8.,c.a>.5));
 }
 return vec4f(sun.xyz,f32(due+1));
}
struct Brushed{freshPaint:vec4f,formerPaint:vec4f}
// Keep the district constant through the material switch. This lets
// the driver discard work specific to other cities in a Miami room.
fn paintCityMiami(p:Pixel)->Brushed{return paintDistrict(p,102.);}
fn paintCity(p:Pixel)->Brushed{return paintDistrict(p,cityFxPaint[196].x);}
fn paintDistrict(p:Pixel,district:f32)->Brushed{
 let block=vec2i(p.px.xy);
 let sun=textureLoad(paintSun,block,0);
 let due=i32(sun.w)-1;
 if(due<0){return Brushed(vec4f(0.),vec4f(0.));}
 let px=block*2+vec2i(due&1,(due>>1)&1);
 let seen=textureLoad(cityKeys,px,0).x;
 var c=vec4f(sun.xyz,select(0.,1.,due>=8));
 if(due<4){c=streetFace(px,seen,brushRay(px),sun.xyz,district);}
 let was=textureLoad(carriedPaint,px,0);
 let known=abs(was.a)!=unpainted;
 let rgb=min(c.rgb,vec3f(60000.));
 // A negative fourth channel describes a dry block's change of
 // exposure. Zero is still unknown, positive entries still specify
 // water or samples too dark to bound through a half-float store.
 var value=max(1.,c.a);
 let brightness=dot(rgb,vec3f(1.));
 if(known&&c.a<=1.&&brightness>.125&&all(rgb>=vec3f(0.))){
  let ratio=(brightness+.0001)/(dot(was.rgb,vec3f(1.))+.0001);
  value=clamp(log2(ratio)*12.,-1.,1.)-2.;
 }
 return Brushed(vec4f(rgb,faceTag(seen)*select(1.,-1.,c.a>.5)),
  vec4f(select(vec3f(0.),was.rgb,known),select(0.,value,known)));
}
// How much brighter these nine blocks are than they were, if most of them
// say so. One alone is the grain of the stone, or a joint.
// Four gathers cover the 3x3 footprint. A dry average between
// -.43 and .43 is guaranteed to have zero weight under smoothstep.
// Even truncation plus three flushed subnormals changes a vote by
// < .046 above .125 total light. Leave .07 for the stores and math.
// All borderline changes take the original full colour path below.
fn steadyLight(block:vec2i,last:vec2i)->bool{
 if(any(block<=vec2i(0))||any(block>=last)){return false;}
 let uv=vec2f(block)/vec2f(last+1);
 let a=textureGather(3,formerPaint,linearSampler,uv);
 let right=textureGather(3,formerPaint,linearSampler,uv,vec2i(1,0));
 let lower=textureGather(3,formerPaint,linearSampler,uv,vec2i(0,1));
 let b=vec4f(right.zy,lower.xy);
 let c=textureLoad(formerPaint,block+1,0).a;
 if(any(max(a,b)>vec4f(0.))||c>0.){return false;}
 let ones=vec4f(1.);
 let n=dot(select(vec4f(0.),ones,a<vec4f(0.))+select(vec4f(0.),ones,b<vec4f(0.)),ones)+select(0.,1.,c<0.);
 let sum=dot(a+b,ones)+c+2.*n;
 return abs(sum)<.43*max(1.,n);
}
fn turnLight(p:Pixel)->vec4f{
 let block=vec2i(p.px.xy);let last=vec2i(textureDimensions(freshPaint))-1;
 if(steadyLight(block,last)){return vec4f(1.);}
 var now=vec3f(.0001);var was=vec3f(.0001);var all=0.;var brighter=0.;
 for(var k=0;k<9;k++){
  let at=clamp(block+vec2i(k%3,k/3)-1,vec2i(0),last);
  let c=textureLoad(formerPaint,at,0);
  if(c.a==0.){continue;}
  let f=textureLoad(freshPaint,at,0).rgb;
  was+=c.rgb;now+=f;
  let up=log2((dot(f,vec3f(1.))+.0001)/(dot(c.rgb,vec3f(1.))+.0001));
  all+=1.;brighter+=clamp(up*12.,-1.,1.);
 }
 return vec4f(mix(vec3f(1.),clamp(now/was,vec3f(.05),vec3f(20.)),smoothstep(.5,.8,abs(brighter)/max(1.,all))),1.);
}
// What water on the ground shows stands as far beyond the ground as in
// front of it, so it does not go with the ground when the eye does. Carried
// with it, the sky in a puddle was drawn out into long pale bars as one
// stepped aside, the longer the fewer pictures came. How much of the light
// is to be new, by the share the water has in it and by how many pixels
// its image has slid over the ground since the last picture.
fn imageSlid(px:vec2i,water:f32)->f32{
 if(water<.02){return 0.;}
 let ray=paintRay(vec2f(px)+.5);let far=paintRange(px);
 let slid=onGlass(mainCamera.at+ray*far,4u)-onGlass(mainCamera.at+ray*(far+30.),4u);
 return smoothstep(.02,.2,water)*smoothstep(.4,2.4,length(slid*vec2f(textureDimensions(carriedPaint)))*.5);
}
fn layPaint(p:Pixel)->vec4f{
 let px=vec2i(p.px.xy);
 let mine=textureLoad(carriedPaint,px,0);
 if(mine.a==0.){return mine;}
 let last=vec2i(textureDimensions(freshPaint))-1;
 let block=px/2;
 let fresh=textureLoad(freshPaint,min(block,last),0);
 // The painter's program is still being made.
 if(fresh.a==0.){return fresh;}
 // Half-size targets can round down on an odd viewport. Only the
 // uncovered right or bottom strip needs the original border gather.
 var choice=0;
 if(any(block>last)){choice=pixelDue(blockTags(block));}
 else{choice=(i32(textureLoad(paintSun,block,0).w)-1)%4;}
 let due=choice==(px.x&1)+(px.y&1)*2;
 if(abs(mine.a)!=unpainted){
  let turn=textureSampleLevel(lightTurn,linearSampler,(vec2f(px)+.5)/vec2f(textureDimensions(carriedPaint)),0.).rgb;
  // Positive tags are static. A dry vote is negative and
  // can never move a sample through the water path.
  var anew=select(0.,paintedLens[8].y,due);
  if(fresh.a<0.&&-fresh.a==abs(mine.a)){
   let water=textureLoad(formerPaint,min(block,last),0).a-1.;
   anew=max(anew,imageSlid(px,water));
  }
  return vec4f(mix(mine.rgb*turn,fresh.rgb,anew),select(mine.a,fresh.a,due));
 }
 if(due){return fresh;}
 // A new face of several pixels lends them its first. One that was not
 // painted at all shows its neighbour's light for a picture.
 let tag=faceTag(textureLoad(cityKeys,px,0).x);
 // The first tap, clamped even on the odd edge, is already in hand.
 if(abs(fresh.a)==tag){return fresh;}
 for(var k=1;k<9;k++){
  let c=textureLoad(freshPaint,clamp(block+vec2i((k+1)%3,(k/3+1)%3)-1,vec2i(0),last),0);
  if(abs(c.a)==tag){return c;}
 }
 return vec4f(fresh.rgb,select(unpainted,-unpainted,fresh.a<0.));
}
`;
