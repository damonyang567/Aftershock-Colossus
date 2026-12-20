// Conservative depth field beneath the loose angular pieces. The
// exposed surface of the top packet has its own material and scale.
// A fragment remaining above the powder follows the local slope.
import {bank} from './stage.js';
import {spalls} from './shapes.js';
import {spallSize,spallSlots} from './solid/orders.js';
export const local=true;
export const pointerEvents="none";
export const instances="scree_count";
export const schema={start:"u32",count:"u32"};
export const vertexCount=33;
export const pipeline={topology:"triangle-strip"};
export const buffers={cityFxBank:bank,cityFxSpalls:spalls};
export const shader=`
var<storage,read> cityFxBank:array<u32>;
var<storage,read> cityFxSpalls:array<vec4f>;
// A cell of the bank: a quarter metre of ground with a chip of the solid
// beneath it lying on top, or none. What tells one cell from the next is
// whole numbers mixed from its place, so every program that reads a cell,
// the one that draws it and the one that lights it, finds the same chip.
struct Cell{mat:u32,origin:vec2f,base:f32,crest:f32,corners:vec4f,frac:vec4f,offset:vec2f,turn:f32,radius:f32}
fn cellOf(i:u32)->Cell{
 let a=cityFxBank[i*3u];let b=cityFxBank[i*3u+1u];let r=cityFxBank[i*3u+2u];
 var k:Cell;
 k.mat=(a>>20u)&63u;
 k.origin=vec2f(f32(a&1023u),f32((a>>10u)&1023u))-vec2f(512.,704.);
 let wideGrid=cityFxPaint[196].x==102.;
 if(wideGrid){
  k.origin=vec2f(vec2u(a&1023u,(a>>10u)&1023u)*4u+vec2u((a>>26u)&3u,(a>>28u)&3u))-2048.;
 }
 k.base=(f32(b&65535u)-4096.)/512.;k.crest=(f32(b>>16u)-4096.)/512.;
 k.corners=(vec4f((vec4u(r)>>vec4u(0u,8u,16u,24u))&vec4u(255u))-128.)/256.;
 if(wideGrid){
  let pairs=vec2u(r,r>>16u)&vec2u(32767u);
  let second=pairs/151u;
  let first=pairs-second*151u;
  k.corners=(vec4f(vec4u(first.x,second.x,first.y,second.y))-75.)/256.;
 }
 var h=vec4u(a&1048575u)*vec4u(0x9e3779b1u,0x85ebca77u,0xc2b2ae3du,0x27d4eb2fu)+vec4u(0x165667b1u,0x2545f491u,0x7f4a7c15u,0x94d049bbu);
 h=(h^(h>>vec4u(15u)))*0x2c1b3c6du;h=(h^(h>>vec4u(12u)))*0x297a2d39u;h=h^(h>>vec4u(15u));
 k.frac=vec4f(h&vec4u(65535u))/65536.;
 let more=vec3f(h.xyz>>vec3u(16u))/65536.;
 k.offset=(more.xy-.5)*.183;k.turn=more.z;
 let wide=min(select(f32(a>>26u),f32(((a>>26u)&48u)|((r>>13u)&4u)|((r>>28u)&8u))+1.5,wideGrid)*.01*.713,.038+.126*k.frac.x*k.frac.x+.055*k.frac.z);
 k.radius=select(wide,0.,wide<.021||k.frac.y<.139);
 return k;
}
struct Bed{at:vec3f,colour:vec3f,lip:f32,foot:vec2f,grain:u32}
// Corner 'code' of the ground of a cell: its four corners, the same four
// buried, and its middle.
fn bedGround(k:Cell,code:u32)->Bed{
 let edge=code&3u;
 let cornerUV=vec2f(f32(edge>>1u),f32(((edge+1u)>>1u)&1u));
 let centre=code==8u;let buried=code>=4u&&!centre;
 let uv=k.origin+select(cornerUV,vec2f(.5),centre);
 let key=cityFxHash(uv);let key2=cityFxHash(uv+vec2f(319.,671.));
 let rawXZ=uv*.25+(vec2f(key,key2)-.5)*.134;
 let top=k.crest+select(k.corners[edge],.010,centre)-.057+.059*(key2-.5);
 // On a thin toe, taper each corner toward the source of material.
 // The same quarter metre must not show up as a powder-coloured tile.
 let reach=smoothstep(-.052,.018,top-k.base);
 let weight=select(.24+.76*reach,1.,centre);
 let mid=(k.origin+.5)*.25;
 let xz=mix(mid,rawXZ,weight);
 var o:Bed;
 o.at=vec3f(xz.x,select(max(k.base-.002,top),k.base-.012,buried),xz.y);
 let concavity=clamp(.84-dot(k.corners,vec4f(.49)),.47,1.);
 let stamp=cityFxHash(k.origin+vec2f(87.13,-71.43));
 o.colour=mix(vec3f(.229,.192,.163),cityFxPaint[k.mat].rgb,.19+.14*stamp)*concavity*(.82+.27*key);
 o.lip=select(.18+.82*reach,.03,buried);o.grain=0u;
 o.foot=select((xz-mid-k.offset)/max(k.radius,.021),vec2f(4.),k.radius==0.);
 return o;
}
// Sheared faces belong to the recorded grain. Their base is buried
// and broad facets protrude at most a few centimetres above the bed.
fn bedChip(k:Cell,piece:vec4f)->Bed{
 let mat=k.mat;
 let metal=mat==11u||mat==24u||mat==29u||mat==54u||mat==55u;
 let board=mat==8u||mat==9u||mat==40u||mat==41u;
 let flat=metal||board;let c=k.corners;
 let grad=clamp(vec2f(c.w+c.z-c.x-c.y,c.y+c.z-c.x-c.w)*2.,vec2f(-1.13),vec2f(1.13));
 let n=normalize(vec3f(-grad.x,1.,-grad.y));
 let az=k.turn*6.283185;
 let d=vec2f(cos(az),sin(az));
 let right=normalize(vec3f(d.x,dot(d,grad),d.y));
 let across=cross(right,n);
 let e=vec2f(cityFxHash(k.origin+.5),cityFxHash(k.origin+vec2f(319.5,671.5)))-.5;
 let y=max(k.base+.001,k.crest-.042+.059*e.y+dot(grad,k.offset-e*.134));
 let mid=(k.origin+.5)*.25+k.offset;
 let lift=min(k.crest-k.base,k.radius)*select(1.,.266,flat);
 let ax=right*k.radius*select(1.,1.56,flat);
 let azimuth=across*k.radius*select(1.,.18,flat);
 var o:Bed;
 o.at=vec3f(mid.x,y,mid.y)+ax*piece.x+azimuth*piece.z+n*piece.y*lift;
 o.lip=clamp(.452+piece.y*1.043,.17,1.);o.foot=vec2f(4.);
 o.colour=mix(cityFxPaint[mat].rgb,vec3f(.229,.192,.163),select(.375,.18,flat));o.grain=bitcast<u32>(piece.w);
 return o;
}
// Corner 'c' of face 'j' of a cell. Faces 0 to 15 are the ground, whose
// four top facets share the middle: walk their edge again with the buried
// contacts between. From 19 on it is the chip, from 36 on the same chip in
// four faces, and from 48 on the ground as two facets and the two sides
// that the eye can see.
fn bedCorner(k:Cell,j:u32,c:u32)->Bed{
 if(j>=18u&&j<48u){
  let group=min(255u,u32(k.frac.w*256.));
  return bedChip(k,cityFxSpalls[select(group*14u+max(j+c,19u)-19u,${spallSlots.length/2*spallSize}u+group*5u+((j+c)&3u),j>=36u)]);
 }
 var code=array<u32,18>(0u,1u,8u,2u,8u,3u,0u,0u,4u,1u,5u,2u,6u,3u,7u,0u,4u,4u)[min(j+c,17u)];
 if(j>=48u){
  // The corner nearest the eye, and the others from it.
  let at=(k.origin+.5)*.25;
  let near=select(select(0u,1u,camera.at.z>at.y),select(3u,2u,camera.at.z>at.y),camera.at.x>at.x);
  let turn=array<u32,9>(2u,1u,3u,0u,7u,4u,5u,0u,1u)[min(j-48u+c,8u)];
  code=((turn+near)&3u)|(turn&4u);
 }
 return bedGround(k,code);
}
struct VertexOutput{at:vec3f,colour:vec3f,@interpolate(flat) grain:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 let i=u32(scree_start(k))+index;let idx=v.vertexIndex%33u;
 let cell=cellOf(i);let b=bedCorner(cell,idx,0u);var at=b.at;
 if(idx>=18u){
  let pitch=length(vec3f((cell.origin.x+.5)*.25,cell.crest,(cell.origin.y+.5)*.25)-camera.at)*camera.fov/camera.resolution.y;
  if(cell.radius<=pitch*1.32){at=toWorld(vec3f(0.),k);}
 }
 return VertexOutput(at,b.colour,b.grain);
}
fn throughFold(c:VertexOutput)->vec4f{
 if(!beyondFold(c.at)){discard;}
 return vec4f(aerial(c.colour*select(1.,bitcast<f32>(c.grain),c.grain!=0u)*(1.-nightfall()*.82)*.62,c.at),1.);
}
fn inWindow(c:VertexOutput)->vec4f{
 return vec4f(aerial(c.colour*select(1.,bitcast<f32>(c.grain),c.grain!=0u)*(1.-nightfall()*.82)*.62,c.at),1.);
}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
// One pixel of the bank, see looseView.js.
fn bedLook(face:u32,l:Lens)->Loose{
 let i=face>>6u;let j=face&63u;
 // Its corners are asked from one place: the GPU of a Pixel 10 refuses a
 // program that asks so much from three, and drew nothing that lies loose.
 let cell=cellOf(i);var b:array<Bed,3>;
 for(var c=0u;c<3u;c++){b[c]=bedCorner(cell,j,c);}
 let b0=b[0];let b1=b[1];let b2=b[2];
 let h=hitFace(l,b0.at,b1.at,b2.at);
 let d=h.at;let dx=h.dx;let dy=h.dy;
 let colour=mat3x3f(b0.colour,b1.colour,b2.colour)*h.w;
 let lip=dot(vec3f(b0.lip,b1.lip,b2.lip),h.w);
 let sole=mat3x2f(b0.foot,b1.foot,b2.foot)*h.w;
 var n=select(-h.n,h.n,dot(h.n,camera.at-d)>0.);
 let grit=b0.grain!=0u;
 let layer=select(1,6,grit);
 // A projected wall of chips needs vertical texture coordinates.
 // Project down the dominant normal axis, including on steep banks.
 let side=abs(n.z)>abs(n.x);
 let flat=abs(n.y)>max(abs(n.x),abs(n.z));
 let u=select(vec3f(0.,0.,1.),vec3f(1.,0.,0.),side||flat);
 let v=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),flat);
 let uv=vec2f(dot(d,u),dot(d,v));
 let ux=vec2f(dot(dx,u),dot(dx,v));let uy=vec2f(dot(dy,u),dot(dy,v));
 let tile=textureSampleGrad(patinaMap,repeatSampler,uv*1.436,layer,ux*1.436,uy*1.436).rgb;
 let relief=textureSampleGrad(reliefMap,repeatSampler,uv*1.436,layer,ux*1.436,uy*1.436).rgb;
 let encoded=textureLoad(reliefMap,vec2i(4,4),7,0).r<.35;
 let diffuse=select(pow(max(tile,vec3f(.00001)),vec3f(2.2)),tile,encoded);
 let bump=select(relief,sqrt(max(relief,vec3f(.00001))),encoded).xy-.5;
 let footprint=max(length(dx),length(dy));
 let near=1.-smoothstep(.006,.045,footprint);
 let micro=1.-smoothstep(.0018,.013,footprint);
 let bumpWorld=u*bump.x+v*bump.y;
 n=normalize(n+(bumpWorld-n*dot(bumpWorld,n))*(.22+.72*near));
 // Each embedded chip has a bevel, an occluded edge and softer dust
 // in the gaps. Split larger patches with pits from the scanned rock.
 let q=uv*24.3+vec2f(.77*bump.x,.56*bump.y);
 let p=floor(q);let f=q-p;
 var first=3.;var next=3.;var shade=0.;var slope=vec2f(0.);
 for(var i=0u;i<4u;i++){
  let j=vec2f(f32(i&1u),f32(i>>1u));let a=cityFxHash(p+j);
  let r=f-j-.913*(fract(vec2f(174.32,523.41)*a)-.5);
  let d2=dot(r,r);
  if(d2<first){next=first;first=d2;shade=a;slope=r;}else{next=min(next,d2);}
 }
 let stain=cloudN(uv*2.17);
 let fill=smoothstep(.021,.171,next-first)*(1.-smoothstep(.051,.37,first+.216*(shade-.5)));
 let fleck=cityFxHash(floor(uv*314.))-.5;
 let loose=smoothstep(.14,.81,stain+.197*fleck);
 let reliefEdge=smoothstep(.023,.246,next-first);
 let reliefStrength=near*(.32+.71*loose)*select(1.,.28,grit);
 let grainLight=1.+reliefStrength*((shade-.39)*fill*.86-.321*(1.-reliefEdge));
 let bend=u*slope.x+v*slope.y;
 n=normalize(n+reliefStrength*(.417+.672*fill)*(bend-n*dot(bend,n)));
 let luma=dot(diffuse,vec3f(.27,.61,.12));
 let grade=mix(vec3f(.77,.792,.869),vec3f(1.22,1.11,1.002),clamp(stain+.47*(shade-.5)*near,0.,1.));
 let gritTone=clamp(.607+luma*1.075+.579*fleck*micro,.28,1.348);
 // Short-range contact under the protruding fragment. The base
 // and fragment share their offset and physical radius.
 let foot=smoothstep(.025,1.24,dot(sole,sole));
 let base=colour*select(1.,bitcast<f32>(b0.grain),grit)*grade*grainLight*gritTone*(.577+.423*foot);
 return Loose(d,n,base,vec3f(lip,0.,0.));
}
fn bedLight(k:Loose,sh:f32,around:vec3f)->vec3f{
 let lip=k.more.x;
 let sun=vec3f(1.56,1.393,1.18)*sunlightPower()*(sh*max(0.,dot(k.n,cityFxSun.xyz)));
 return k.base*(around*(.23+.72*lip)+sun*(.49+.51*lip)*mix(1.,.129,nightfall()));
}
`;
