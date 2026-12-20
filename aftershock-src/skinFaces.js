// The fitted skins of the cuts, as the eye sees them. Its picture of faces
// (coverage.js) takes them as numbers, the same as a standing face, and
// facade.js paints both, so a cut needs no program of its own. The sun and
// the mirrors take the same skins from skinShade.js and skinMirror.js, in
// fewer faces, see inlay.js.
import {inlayData,pageTable} from './inlay.js';
import {lengthOf,skinRange} from './coverage.js';
export const local=true;
export const pointerEvents="none";
export const schema="bool";
export const buffers={cityFxHull:inlayData};
// Keep the original diagonal through corners 0 and 2. Starting
// at corner 1 preserves the winding of both faces.
export const vertexCount=4;
export const pipeline={topology:'triangle-strip'};
export const instances=lengthOf('skins');
spawn({skinFaces:true,at:[1,0,12,0],size:[1100,660,1100]});
const seen=skinRange('0u');
export const shader=`var<storage,read> cityFxHull:array<vec4u>;
${pageTable}
struct Skin{axis:u32,high:bool,mat:u32,marks:u32,body:u32,fresh:bool,curved:bool,profile:bool}
fn skinOf(plate:vec4u)->Skin{
 let hdr=plate.x>>20u;let side=(hdr>>7u)&7u;
 let body=(plate.y>>20u)|((hdr&2048u)<<1u);
 let fresh=(hdr&1024u)!=0u;let curved=(plate.w&2147483648u)!=0u;
 // A cast profile may keep its enamel. A paved one follows the slope
 // of the fitted normal but keeps its original planar slab coordinates.
 let profile=(plate.w&536870912u)!=0u;
 let marks=(plate.z>>20u)|((plate.w>>18u)&4096u)|(body<<13u)|select(0u,2048u,body>0u)|select(0u,67108864u,fresh)|select(0u,134217728u,curved);
 return Skin(side>>1u,(side&1u)!=0u,hdr&127u,marks,body,fresh,curved,profile);
}
// What a corner's fourth word says of it: its slope, and how much of a
// second material shows there.
fn skinNormal(skin:Skin,word:u32)->vec3f{
 let n=select(vec3f(0.),vec3f(1.),vec3u(0u,1u,2u)==vec3u(skin.axis))*select(-1.,1.,skin.high);
 let norm=unpack4x8snorm(word).xyz;
 if((skin.curved||skin.profile)&&dot(norm,norm)>.025){return normalize(norm);}
 if(!skin.curved&&skin.fresh&&dot(norm,norm)>.32&&dot(norm,n)>-.25){return normalize(norm+n*.103);}
 return n;
}
fn skinTone(skin:Skin,word:u32)->vec4f{
 if(!skin.curved){return vec4f(0.);}
 let other=skin.mat^((word>>24u)&63u);
 let weight=array<f32,4>(.167,.333,.5,.708)[word>>30u];
 return mix(cityFxPaint[max(skin.mat,other)],cityFxPaint[min(skin.mat,other)],weight);
}
// The corners of a plate in the frame of its body, as a strip takes them, and
// whether one of its two faces turns to the eye there, or with 'w' 0 to
// what lies that way.
fn plateAt(key:u32)->array<vec3f,4>{
 let c=hullAt(0u,key)&vec4u(1048575u);let base=hullBase(key);
 return array(bitcast<vec3f>(hullAt(base,c.y).xyz),bitcast<vec3f>(hullAt(base,c.z).xyz),
  bitcast<vec3f>(hullAt(base,c.x).xyz),bitcast<vec3f>(hullAt(base,c.w).xyz));
}
fn plateTurns(p:array<vec3f,4>,eye:vec4f)->bool{
 return dot(cross(p[1]-p[0],p[2]-p[0]),eye.xyz-p[0]*eye.w)>0.||dot(cross(p[3]-p[1],p[2]-p[1]),eye.xyz-p[1]*eye.w)>0.;
}
// One corner of a plate, in the world. A plate that is none ends in
// the eye: all four corners must make the SAME decision, as one alone there
// makes a street-spanning wedge.
struct SkinCorner{at:vec3f,nx:vec3f,mat:u32,face:u32}
fn skinCorner(key:u32,k:u32)->SkinCorner{
 let plate=hullAt(0u,key);let skin=skinOf(plate);
 if(skin.axis>2u){return noSkin();}
 let corner=plate&vec4u(1048575u);
 let point=hullAt(hullBase(key),corner[array<u32,4>(1u,2u,0u,3u)[k%4u]]);
 var at=bitcast<vec3f>(point.xyz);var nx=skinNormal(skin,point.w);
 if(skin.body>0u){
  let frame=cityFxFrames[skin.body];
  at=(frame*vec4f(at,1.)).xyz;nx=(frame*vec4f(nx,0.)).xyz;
 }
 return SkinCorner(at,nx,skin.mat,2147483648u|key|faceKind(skin.mat,skin.marks,skin.profile&&(skin.marks&4096u)!=0u,true));
}
fn noSkin()->SkinCorner{return SkinCorner(camera.at-camera.forward,vec3f(0.,1.,0.),0u,0u);}
struct VertexOutput{@builtin(position) to:vec4f,@interpolate(flat) face:u32}
fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 var c=noSkin();
 if(index<${seen.count}){c=skinCorner(skinSeen[${seen.first}+index],v.vertexIndex);}
 return VertexOutput(streetEyeClip(c.at),c.face);
}
fn cityKey(c:VertexOutput)->vec4u{return vec4u(c.face,0u,0u,0u);}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
