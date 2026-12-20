import {mapUpdate} from './illumination.js';
import {onePicture} from './picture.js';
import {buffers as coverage} from './coverage.js';
import {skinCounts,leafCount} from './stage.js';
import {canopyRows} from './spans.js';
import {block} from './thin.js';
import {state as s} from './state.js';
// The maps of the sun, which look.js reads. These views never move. The sun
// has two maps of the near street and two of the district, and a reader takes
// both: one of what stands, which is drawn again only where a wall is cut, and
// a coarser one of all that moves or has been cut loose. So a walker, a
// falling slab or a gust in a crown costs its own corners, and never those of
// the city around it.
// Their depth goes in 65536 steps: 2.5 mm of the sun's and 9 mm of the
// district's, inside each reader's own bias.
// A phone stays in the sketch (looks.js), which reads the sun four times a
// point at half a desk's pixels: its maps of the sun are so much coarser.
const near=pointer.touch?2048:3072,wide=pointer.touch?1792:2560;
const nearStir=pointer.touch?1024:2048,wideStir=pointer.touch?640:1280;
// How far the sun reaches in each square of 8 and of 32 texels of what
// stands. What lies behind that shows in no map, and stays out of the next.
const reach=n=>({format:'r32float',size:[n,n]});
export const textures={
 sunReach:reach(near/8),sunReachBroad:reach(near/32),districtReach:reach(wide/8),districtReachBroad:reach(wide/32),
 cityFxDepth:{format:"depth16unorm",size:[near,near]},districtDepth:{format:"depth16unorm",size:[wide,wide]},
 stirDepth:{format:"depth16unorm",size:[nearStir,nearStir]},districtStir:{format:"depth16unorm",size:[wideStir,wideStir]}
};
// All sky, glazing and shadow passes share one physical sun. On the
// Atlantic coast it shines through the palms onto the beachfront hotels.
const pitch=-.557;
const oldSun=[-.11340511,.52864205,.84123532];
const cityFxSun=new Float32Array([...oldSun,0]);
// The skyline's draw list is last. Only a player visiting the long
// coast needs to grow this GPU-only table past the usual street limit.
const staticCasters=new Uint32Array(0);
let casterSpace=0;
function bearing(yaw,elevation=pitch){
 const a=Math.cos(yaw),b=Math.sin(yaw),h=Math.cos(elevation),v=Math.sin(elevation);
 return {yaw,elevation,axes:[[a,0,-b],[b*v,h,a*v],[-b*h,v,-a*h]]};
}
// A 23.5° ray from the beach lets mature palms cast across the
// full avenue and up the plaster, with the upper storeys still bright.
const town=bearing(-.134),shore=bearing(.92,-.41);
let sun=town;
const patch=[0,0,0],stepInLight=[49,49,41];
function beachTile(){
 const p=mainCamera?.at;
 if(!p)return [42,12,24];
 // Hysteresis keeps a corner from relisting the world repeatedly.
 // Both near resolutions move by whole texels in the light's frame.
 const at=[0,0,0];
 for(let k=0;k<3;k++){
  const dir=shore.axes[k],span=stepInLight[k];
  const u=dir[0]*p.x+dir[1]*p.y+dir[2]*p.z-(k===2?18:0);
  if(Math.abs(u-patch[k])>span*.598)patch[k]=Math.round(u/span)*span;
  for(let j=0;j<3;j++)at[j]+=patch[k]*dir[j];
 }
 return at;
}
// How wide a view is, how deep, and where its middle stands: the street's
// follows the player from one quarter to the next.
const street={size:98,deep:164,at:[0,0,0]},district={size:426,deep:590,at:[0,26,0]};
// Keep the district map at its original metres per texel, even at the
// coast beyond the old city. Travel in texel-aligned steps along the two
// shadow axes. The extra reach toward the light admits the top of a tower
// casting across a low quay. Only move on an existing street handoff.
const districtTile=[0,0,0],districtPitch=[128,128,59];
function broadCoast(at){
 const origin=[-69,29,-29],centre=origin.slice();
 for(let i=0;i<3;i++){
  const axis=shore.axes[i],step=districtPitch[i];
  const u=(at[0]-origin[0])*axis[0]+(at[1]-origin[1])*axis[1]+(at[2]-origin[2])*axis[2]-(i===2?41:0);
  if(Math.abs(u-districtTile[i])>step*.633)districtTile[i]=Math.round(u/step)*step;
  for(let j=0;j<3;j++)centre[j]+=axis[j]*districtTile[i];
 }
 return centre;
}
const viewOf=(v,at)=>(view,out)=>{
 const p=at();
 out.at.space=1;out.at.x=p[0];out.at.y=p[1];out.at.z=p[2];
 out.rotation.x=sun.elevation;out.rotation.y=sun.yaw;out.rotation.z=0;
 out.size.x=v.size;out.size.y=v.size;out.size.z=v.deep;out.fov=0;
};
// Where each view begins and its texels, the texels of what moves in it, and
// where the view begins that both near maps are drawn from.
const places=new Float32Array(28);places.set([nearStir,wideStir],8);
let side=-1;
function standsAt(){
 if(s.game===102)return beachTile();
 // The court's approach and cul-de-sac share two overlapping sun views.
 // Both cover the whole overlap around the player. Each step moves a
 // whole number of texels along camera right.
 if(s.game===101){side=(mainCamera?.at?.x||0)>(side>0?1:15)?1:-1;return [3+24.280367938*side,10,-3+3.2731838924*side];}
 return [s.waterfront?14:3,s.waterfront?28:10,s.waterfront?-102:s.south?73:-3];
}
const beginAt=(v,k)=>{for(let i=0;i<3;i++)places[k*4+i]=v.at[i]-sun.axes[2][i]*v.deep*.5;};
// Run behind the step that moves the player from quarter to quarter
// (castStands.js). A street seen from elsewhere is listed first. Then both near
// maps go there in one picture: a reader takes the two by one place.
export function placeSun(){
 const at=standsAt(),next=s.game===102?shore:town;
 let news=false;
 if(!places[7]||!casterSpace||sun!==next){
  sun=next;news=true;
  district.at=sun===shore?[-69,29,-29]:[0,26,0];
  district.size=sun===shore?512:426;
  places[10]=district.size;
  const farRoom=sun===shore?1048576:lists.standsAfar[0];
  places[11]=farRoom;
  const needed=lists.stands[0]+lists.crowns[0]+farRoom;
  if(needed>casterSpace){
   gpu.writeBuffer(staticCasters,needed-1,1,new Uint32Array(1));
   casterSpace=needed;
  }
  for(let i=0;i<3;i++)places.set(sun.axes[i],16+4*i);
  cityFxSun.set(sun===shore?sun.axes[2].map(v=>-v):oldSun);
  gpu.writeBuffer(cityFxSun);
 }
 if(news||street.at.some((v,i)=>v!==at[i])){
  if(sun===shore)district.at=broadCoast(at);
  street.at=at;beginAt(street,0);beginAt(district,1);places[3]=near;places[7]=wide;news=true;
 }
 if(!places[15]||made[0]&&listed!==shown){
  shown=places[15]?listed:street.at;beginAt({...street,at:shown},3);places[15]=1;turned=news=true;
 }
 if(news)gpu.writeBuffer(places);
}
// What each map takes: faces of the rows of the city's two tables, plates of
// a cut's skin (inlay.js), and twigs at rest. A list has so many of them at
// the most, and each is drawn as so many instances.
const lists={
 stands:[327680,1],standsAfar:[131072,1],crowns:[canopyRows,5],
 stirs:[196608,1],stirsAfar:[49152,1],skins:[81920,1],skinsAfar:[32768,1]
};
// What stands and what moves have a list of their own each. The sun's reach
// comes of the map of what stands, and both lists leave out what lies behind
// it: in one buffer each would wait for the other.
const kinds=[['stands','crowns','standsAfar'],['stirs','stirsAfar','skins','skinsAfar']];
const roomOf=names=>names.reduce((a,n)=>a+lists[n][0],0);
const spot=name=>{
 const kind=kinds[0].includes(name)?0:1,names=kinds[kind],k=names.indexOf(name);
 return {kind:kind?'Stir':'Stand',k,of:names.length,first:roomOf(names.slice(0,k)),room:lists[name][0],each:lists[name][1]};
};
export const buffers={cityFxSun,sunPlace:places,sunHome:()=>32,
 sunStand:staticCasters,sunStandCount:()=>12,sunStandTotal:()=>24,
 sunStir:()=>roomOf(kinds[1])*4,sunStirCount:()=>16,sunStirTotal:()=>32};
// How long the draw of a list is. The GPU says it.
export const lengthInSun=name=>{const s=spot(name);return [`sun${s.kind}Total`,s.k];};
// The list of a name as a shader reads it: how many, and the one of a number.
export const inSun=name=>{const s=spot(name);return {count:`sun${s.kind}Total[${s.of+s.k}u]`,at:i=>`sun${s.kind}[${s.first}u+${i}]`};};
// The lists of a picture and its maps each ask, and have one answer. A map of
// what stands is drawn in the picture behind its list: what its last drawing
// hid is left out of that, and the browser may put the two in either order.
// 'made' is a list that waits for its drawing, 2 one with a cut in it. What
// that cut laid open is owed, from the drawing on.
const asks=[6,7,1,2].map(mapUpdate),due=[0,0,0,0],drawn=[0,0],made=[0,0];
let listed=street.at,shown=listed,turned=false;
const picture=onePicture(()=>{
 const moved=listed!==street.at;let owes=s.sunOwes;
 for(let k=0;k<2;k++){
  const now=asks[k]()||+moved,was=made[k];
  drawn[k]=+(was>0&&listed===shown&&!moved);due[k]=+(now>0);
  if(drawn[k])made[k]=0;
  if(now){made[k]=Math.max(made[k],now);owes&=~(64<<k);}
  if(drawn[k]&&was>1)owes|=64<<k;
 }
 s.sunOwes=owes;listed=street.at;
 for(let k=2;k<4;k++)due[k]=+(asks[k]()>0||turned);
 turned=false;
});
const ask=(who,map)=>{picture(who);return due[map];},draws=(who,map)=>{picture(who);return drawn[map];};
// The visibility step has already placed the two tables on a cell
// boundary. Dispatch only that map's own cells. Keep the last whole
// cell, even when broad and fine spans share it. A single invocation
// still clears a previously occupied list when the table becomes empty.
function eighths(standing,far=false){
 const sight=coverage.cityFxSight;
 const rows=standing?(far?Math.min(sight[1],sight[4]):sight[1]):sight[0]-sight[1];
 return Math.max(1,Math.ceil(rows/32)*4);
}
export const passes=[
 {label:"What stands in the sun",shader:"sunStands",count:()=>ask('stands',0)?eighths(true):0},
 {label:"What stands in the sun afar",shader:"sunStandsAfar",count:()=>ask('standsAfar',1)?eighths(true,true):0},
 {label:"Crowns in the sun",shader:"sunCrowns",count:()=>ask('crowns',0)?Math.max(1,leafCount()):0},
 {label:"How much stands in the sun",shader:"sunStandLengths",count:()=>ask('standLength',0)||ask('standLengthAfar',1)},
 {label:"Direct sunlight",shader:"cityFxShade",target:"cityFxDepth",times:()=>draws('near',0),camera:viewOf(street,()=>shown)},
 {label:"Sunlight across the skyline",shader:"districtCast",target:"districtDepth",times:()=>draws('far',1),camera:viewOf(district,()=>district.at)},
 {label:"Reach of the sun",shader:"sunReaches",target:"sunReach",times:()=>draws('reach',0)},
 {label:"Reach of the sun, broad",shader:"sunReachesBroad",target:"sunReachBroad",times:()=>draws('broad',0)},
 {label:"Reach across the skyline",shader:"districtReaches",target:"districtReach",times:()=>draws('farReach',1)},
 {label:"Reach across the skyline, broad",shader:"districtReachesBroad",target:"districtReachBroad",times:()=>draws('farBroad',1)},
 {label:"Where the sun's view stood",shader:"keepSun",count:()=>draws('keep',0)},
 {label:"Where the sun's view of the district stood",shader:"keepDistrict",count:()=>draws('keepFar',1)},
 {label:"What moves in the sun",shader:"sunStirs",count:()=>ask('stirs',2)?eighths(false):0},
 {label:"What moves in the sun afar",shader:"sunStirsAfar",count:()=>ask('stirsAfar',3)?eighths(false):0},
 {label:"Broken stone in the sun",shader:"sunCasts",count:()=>ask('casts',2)?Math.max(1,skinCounts()[2]):0},
 {label:"Broken stone in the sun afar",shader:"sunCastsAfar",count:()=>ask('castsAfar',3)?Math.max(1,skinCounts()[2]):0},
 {label:"Skins in the sun",shader:"sunSkins",count:()=>ask('skins',2)||ask('skinsToo',3)?Math.max(1,skinCounts()[1]):0},
 {label:"How much moves in the sun",shader:"sunStirLengths",count:()=>ask('stirLength',2)||ask('stirLengthAfar',3)},
 {label:"Shade of what moves",shader:"stirShade",target:"stirDepth",times:()=>ask('nearStir',2),camera:viewOf(street,()=>shown)},
 {label:"Shade of what moves across the skyline",shader:"stirCast",target:"districtStir",times:()=>ask('farStir',3),camera:viewOf(district,()=>district.at)}];
const addAll=(name,what,n)=>{const s=spot(name);return `{let at=atomicAdd(&sun${s.kind}Count[${s.k}],${n})&0x7fffffffu;for(var k=0u;k<${n};k++){if(at+k<${s.room}u){sun${s.kind}[${s.first}u+at+k]=${what}[k];}}}`;};
const listRoom=(name,s)=>name==='standsAfar'?'u32(sunPlace[2].w)':s.room+'u';
const add=(name,what)=>{const s=spot(name);return `{let n=atomicAdd(&sun${s.kind}Count[${s.k}],1u)&0x7fffffffu;if(n<${listRoom(name,s)}){sun${s.kind}[${s.first}u+n]=${what};}}`;};
// The first of a pass says that its list is asked for: one that is not keeps
// the length it had.
const begins=(...names)=>`if(i==0u){${names.map(name=>{const s=spot(name);return `atomicOr(&sun${s.kind}Count[${s.k}],0x80000000u);`;}).join('')}}`;
const sums=names=>names.map(name=>{const s=spot(name),T=`sun${s.kind}Total`;return ` {let n=atomicExchange(&sun${s.kind}Count[${s.k}],0u);if(n!=0u){let held=min(n&0x7fffffffu,${listRoom(name,s)});${T}[${s.of+s.k}]=held;${T}[${s.k}]=max(1u,held*${s.each}u);}}`;}).join('\n');
export const shader=`
var<storage,read_write> sunStand:array<u32>;
var<storage,read_write> sunStandCount:array<atomic<u32>>;
var<storage,read_write> sunStandTotal:array<u32>;
var<storage,read_write> sunStir:array<u32>;
var<storage,read_write> sunStirCount:array<atomic<u32>>;
var<storage,read_write> sunStirTotal:array<u32>;
var<storage,read> sunPlace:array<vec4f>;
var<storage,read_write> sunHome:array<vec4f>;
fn farthest(map:texture_depth_2d,p:Pixel)->vec4f{
 let first=vec2i(p.px)*8;let size=vec2f(textureDimensions(map));var most=0.;
 for(var i=0;i<16;i++){
  let four=textureGather(map,nearestSampler,(vec2f(first+2*vec2i(i&3,i>>2u))+1.)/size);
  most=max(most,max(max(four.x,four.y),max(four.z,four.w)));
 }
 return vec4f(most,0.,0.,1.);
}
fn farthestOf(map:texture_2d<f32>,p:Pixel)->vec4f{
 // The same 4 x 4 texels, in four native gathers.
 let uv=(vec2f(p.px)*4.+1.)/vec2f(textureDimensions(map));
 let a=textureGather(0,map,nearestSampler,uv);
 let b=textureGather(0,map,nearestSampler,uv,vec2i(2,0));
 let c=textureGather(0,map,nearestSampler,uv,vec2i(0,2));
 let d=textureGather(0,map,nearestSampler,uv,vec2i(2,2));
 let h=max(max(a,b),max(c,d));
 return vec4f(max(max(h.x,h.y),max(h.z,h.w)),0.,0.,1.);
}
fn sunReaches(p:Pixel)->vec4f{return farthest(cityFxDepth,p);}
fn sunReachesBroad(p:Pixel)->vec4f{return farthestOf(sunReach,p);}
fn districtReaches(p:Pixel)->vec4f{return farthest(districtDepth,p);}
fn districtReachesBroad(p:Pixel)->vec4f{return farthestOf(districtReach,p);}
// Which view each reach is of.
fn keepSun(i:u32){sunHome[0]=vec4f(cityFxDepth_camera.at,1.);}
fn keepDistrict(i:u32){sunHome[1]=vec4f(districtDepth_camera.at,1.);}
// The rectangle of texels that a box takes of a map so many meters and texels
// wide: 'at' is its middle, across and up from the middle of the map.
fn texels(at:vec3f,half:vec3f,wide:f32,size:f32)->vec4f{
 return (vec4f(at.x-half.x,-at.y-half.y,at.x+half.x,-at.y+half.y)/wide+.5)*size;
}
// Whether none of a rectangle of texels is lit as deep as 'near'. One that
// takes too many squares is not asked about.
fn sunBlocked(map:texture_2d<f32>,a:vec2i,b:vec2i,near:f32)->bool{
 for(var y=a.y;y<=b.y;y++){for(var x=a.x;x<=b.x;x++){
  if(textureLoad(map,vec2i(x,y),0).r>=near-.00004){return false;}
 }}
 return true;
}
fn unlit(fine:texture_2d<f32>,broad:texture_2d<f32>,lo:vec2f,hi:vec2f,near:f32)->bool{
 let last=vec2i(textureDimensions(fine))-1;
 var a=clamp(vec2i(floor(lo))>>vec2u(3u),vec2i(0),last);var b=clamp(vec2i(floor(hi))>>vec2u(3u),vec2i(0),last);
 // Select the level before the loop. A select of two textureLoad
 // results performs both reads irrespective of the chosen level.
 if(all(b-a<=vec2i(7))){return sunBlocked(fine,a,b,near);}
 a=a>>vec2u(2u);b=b>>vec2u(2u);
 if(any(b-a>vec2i(7))){return false;}
 return sunBlocked(broad,a,b,near);
}
// A box, its middle and its half, as the light has it: across, up, and along
// it from where the street's view begins. That is 'from': the place 0 for what
// stands and 3 for what moves.
struct InLight{mid:vec3f,half:vec3f}
fn lightOf(d:vec3f)->vec3f{
 return vec3f(dot(d,sunPlace[4].xyz),dot(d,sunPlace[5].xyz),dot(d,sunPlace[6].xyz));
}
fn inLight(box:array<vec3f,2>,from:u32)->InLight{
 let half=vec3f(dot(box[1],abs(sunPlace[4].xyz)),dot(box[1],abs(sunPlace[5].xyz)),dot(box[1],abs(sunPlace[6].xyz)));
 return InLight(lightOf(box[0]-sunPlace[from].xyz),half);
}
// The same box from where the district's view begins.
fn fromFar(l:InLight,from:u32)->InLight{return InLight(l.mid+lightOf(sunPlace[from].xyz-sunPlace[1].xyz),l.half);}
// Whether a map's reach is of the view that begins at a place.
fn stillThere(k:u32,from:u32)->bool{return sunHome[k].w>0.&&distance(sunHome[k].xyz,sunPlace[from].xyz)<.01;}
fn nearSun(l:InLight,from:u32)->bool{
 if(any(abs(l.mid-vec3f(0.,0.,${street.deep/2}.))-l.half>=vec3f(${street.size/2}.05,${street.size/2}.05,${street.deep/2}.05))){return false;}
 if(!stillThere(0u,from)){return true;}
 let t=texels(l.mid,l.half,${street.size}.,sunPlace[0].w);
 return !unlit(sunReach,sunReachBroad,t.xy,t.zw,(l.mid.z-l.half.z)/${street.deep}.);
}
// The district's maps are read only beside the near ones (look.js sunlit), and
// what stands well inside those throws its shadow inside them, unless it
// stands so high that the shadow comes down behind their end.
fn farSun(l:InLight,top:f32,from:u32)->bool{
 if(all(abs(l.mid.xy)+l.half.xy<=vec2f(43.4))&&l.mid.z-l.half.z>=.5&&l.mid.z+l.half.z+(top+14.)/cityFxSun.y<=163.5){return false;}
 let q=fromFar(l,from);
 // Reject the entire block before touching last frame's depth ranges.
 // Clamping an off-map box to a border texel can otherwise admit it.
 let h=sunPlace[2].z*.5;
 if(any(abs(q.mid-vec3f(0.,0.,295.))-q.half>vec3f(h+.05,h+.05,295.05))){return false;}
 if(!stillThere(1u,1u)){return true;}
 let t=texels(q.mid,q.half,sunPlace[2].z,sunPlace[1].w);
 return !unlit(districtReach,districtReachBroad,t.xy,t.zw,(q.mid.z-q.half.z)/${district.deep}.);
}
// Whether the middle of a texel of a map so wide lies in a box as the sun has
// it. One that lies between them all leaves nothing there.
fn marks(l:InLight,wide:f32,size:f32)->bool{
 let t=texels(l.mid,l.half,wide,size);
 return all(ceil(t.xy-.51)<=floor(t.zw-.49));
}
// Eight rows of the city, for one map. One that lies wholly inside what is
// not lit is left out, and each face between the middles of the texels.
fn sunEight(i:u32,far:bool,stands:bool){
 let first=i*8u+select(cityFxSight[1],0u,stands);
 let cell=first>>5u;
 if(cell*32u>=select(cityFxSight[0],cityFxSight[1],stands)){return;}
 let a=cellBox[cell*2u];let b=cellBox[cell*2u+1u];
 let from=select(3u,0u,stands);
 // A table that grew comes a picture behind the list of its changed cells,
 // and until then their boxes are not made.
 let known=boxesDone[0]==cityFxSight[3];
 // The thin ones stand behind the broad ones and cast none so far off.
 if((stands&&(shipAboard[0]!=0u||(far&&cell*32u>=cityFxSight[4])))||(known&&b.w<0.)){return;}
 if(known){let box=posedBox(a.xyz,b.xyz,u32(a.w));if(!inSunOf(inLight(box,from),box[0].y+box[1].y,far,from)){return;}}
 for(var k=first;k<first+8u;k++){
  for(var left=sunFaces(keptSpan(k),far,stands,from);left!=0u;left&=left-1u){
   let face=k<<2u|firstTrailingBit(left);
   if(far){if(stands)${add('standsAfar','face')}else ${add('stirsAfar','face')}}
   else if(stands)${add('stands','face')}else ${add('stirs','face')}
  }
 }
}
// Which of a row's three lit faces leave something in a map, a bit for each
// axis. Most of them are no wider than a texel.
fn sunFaces(row:vec4u,far:bool,stands:bool,from:u32)->u32{
 if(row.w==0u){return 0u;}
 let ends=gridEnds(row.xyz);let pad=pressedOut(row.w);let body=(row.w>>8u)&8191u;
 let box=posedBox(ends[0]-pad,ends[1]+pad,body);let l=inLight(box,from);
 var at=l;var wide=${street.size}.;var size=select(sunPlace[2].x,sunPlace[0].w,stands);
 if(far){at=fromFar(l,from);wide=sunPlace[2].z;size=select(sunPlace[2].y,sunPlace[1].w,stands);}
 if(!marks(at,wide,size)){return 0u;}
 if(far){if(!farSun(l,box[0].y+box[1].y,from)){return 0u;}}else if(!nearSun(l,from)){return 0u;}
 if(pad>0.){return 7u;}
 let half=(ends[1]-ends[0])*.5;
 var e=array<vec3f,3>(vec3f(half.x,0.,0.),vec3f(0.,half.y,0.),vec3f(0.,0.,half.z));
 for(var j=0;j<3;j++){
  if(body!=0u){e[j]=(cityFxFrames[body]*vec4f(e[j],0.)).xyz;}
  e[j]=lightOf(e[j]);
 }
 let down=vec2f(1.,-1.)*size/wide;var faces=0u;
 for(var j=0u;j<3u;j++){
  let mid=(at.mid-e[j]*sign(e[j].z)).xy*down+size*.5;
  if(holdsTexel(mid,e[(j+1u)%3u].xy*down,e[(j+2u)%3u].xy*down)){faces|=1u<<j;}
 }
 return faces;
}
// Whether the middle of a texel lies in a face, by its own middle and its two
// half sides. One that may hold more than six is not asked.
fn holdsTexel(mid:vec2f,u:vec2f,v:vec2f)->bool{
 let r=abs(u)+abs(v);let lo=ceil(mid-r-.52);let n=floor(mid+r-.48)-lo+1.;
 if(any(n<vec2f(1.))){return false;}
 if(n.x*n.y>6.){return true;}
 let area=u.x*v.y-u.y*v.x;let spare=1.+.02/vec2f(length(u),length(v));
 for(var i=0.;i<n.x*n.y;i+=1.){
  let row=floor(i/n.x);let d=lo+vec2f(i-row*n.x,row)+.5-mid;
  if(all(abs(vec2f(d.x*v.y-d.y*v.x,u.x*d.y-u.y*d.x))<=spare*abs(area))){return true;}
 }
 return false;
}
// Eight runs of the stone that a skin was fitted to (inlay.js). They stand in
// the lists of what moves, with the high bit set.
fn sunCast(i:u32,far:bool){
 let counts=skinTable[0];if(i>=counts.z){return;}
 let first=skinTable[2u*(1u+2u*counts.w)+(i>>2u)][i&3u];
 for(var k=first;k<first+8u;k++){
  for(var left=sunFaces(cityFxEnclosed[k],far,false,3u);left!=0u;left&=left-1u){
   let face=0x80000000u|k<<2u|firstTrailingBit(left);
   if(far)${add('stirsAfar','face')}else ${add('stirs','face')}
  }
 }
}
fn inSunOf(l:InLight,top:f32,far:bool,from:u32)->bool{if(far){return farSun(l,top,from);}return nearSun(l,from);}
fn sunStands(i:u32){${begins('stands')}sunEight(i,false,true);}
fn sunStandsAfar(i:u32){${begins('standsAfar')}sunEight(i,true,true);}
fn sunStirs(i:u32){${begins('stirs')}sunEight(i,false,false);}
fn sunStirsAfar(i:u32){${begins('stirsAfar')}sunEight(i,true,false);}
fn sunCasts(i:u32){${begins('stirs')}sunCast(i,false);}
fn sunCastsAfar(i:u32){${begins('stirsAfar')}sunCast(i,true);}
// The plates of a skin, where the sun does not draw its runs.
fn sunSkins(i:u32){
 ${begins('skins','skinsAfar')}
 let counts=skinTable[0];if(i>=counts.y){return;}
 let row=2u*(1u+counts.w+i);let a=skinTable[row];let b=skinTable[row+1u];
 if((b.w>>31u)!=0u){return;}
 let box=posedBox(bitcast<vec3f>(a.xyz)-.004,bitcast<vec3f>(b.xyz)+.004,b.w);let l=inLight(box,3u);
 let near=nearSun(l,3u);let far=farSun(l,box[0].y+box[1].y,3u);
 if(!near&&!far){return;}
 // A cut stone is closed: what its lit plates leave in a map, the rest
 // leaves behind them.
 var pose=mat4x4f(1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.);if(b.w>0u){pose=cityFxFrames[b.w];}
 let away=(vec4f(cityFxSun.xyz,0.)*pose).xyz;
 let shift=lightOf(sunPlace[3].xyz-sunPlace[1].xyz).xy;let begin=a.w&0x3fffffu;
 var close:array<u32,${block}>;var n=0u;var afar:array<u32,${block}>;var m=0u;
 for(var i=0u;i<=min(a.w>>22u,${block-1}u);i++){
  let p=plateAt(begin+i);if(!plateTurns(p,vec4f(away,0.))){continue;}
  var lo=vec2f(1e9);var hi=vec2f(-1e9);
  for(var k=0;k<4;k++){
   let q=lightOf((pose*vec4f(p[k],1.)).xyz-sunPlace[3].xyz).xy;lo=min(lo,q);hi=max(hi,q);
  }
  let mid=(lo+hi)*.5;let half=(hi-lo)*.5;
  if(near&&marks(InLight(vec3f(mid,0.),vec3f(half,0.)),${street.size}.,sunPlace[2].x)){close[n]=begin+i;n++;}
  if(far&&marks(InLight(vec3f(mid+shift,0.),vec3f(half,0.)),sunPlace[2].z,sunPlace[2].y)){afar[m]=begin+i;m++;}
 }
 if(n>0u)${addAll('skins','close','n')}
 if(m>0u)${addAll('skinsAfar','afar','m')}
}
// Only a twig that has not been cut loose is at rest.
fn sunCrowns(i:u32){
 ${begins('crowns')}
 let twig=cityFxGreen[i];
 if(twig.w==0u||(twig.w&0x1fff00u)!=0u){return;}
 let ends=gridEnds(twig.xyz);
 if(nearSun(inLight(posedBox(ends[0]-.6,ends[1]+.6,0u),0u),0u))${add('crowns','i')}
}
fn stirSpan(face:u32)->vec4u{
 if((face>>31u)!=0u){return cityFxEnclosed[(face&0x7fffffffu)>>2u];}
 return keptLoose((face>>2u)-cityFxSight[1]);
}
fn standSpan(face:u32)->vec4u{return sightSpan(face>>2u);}
fn sunStandLengths(i:u32){
${sums(kinds[0])}
}
fn sunStirLengths(i:u32){
${sums(kinds[1])}
}
`;
// What a list holds as the sun draws it: a face of a row, or a plate of a
// skin.
const cast=(name,faces)=>`
struct VertexOutput{at:vec3f}
${faces}
fn ${name}(c:VertexOutput)->bool{return true;}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
`;
export function castSpans(list,name){
 const its=inSun(list),read=spot(list).kind==='Stir'?'stirSpan':'standSpan';
 return cast(name,`fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 var o=VertexOutput(camera.at-camera.forward);
 if(index>=${its.count}){return o;}
 let face=${its.at('index')};let row=${read}(face);if(row.w==0u){return o;}
 let j=v.vertexIndex%4u;
 o.at=solidFace(row,(face&3u)*6u+select(j,5u,j==3u)).at;
 return o;
}`);
}
export function castSkins(list,name){
 const its=inSun(list);
 return cast(name,`fn vertex(v:VertexInput,k:Thing,index:u32)->VertexOutput{
 if(index>=${its.count}){return VertexOutput(camera.at-camera.forward);}
 return VertexOutput(skinCorner(${its.at('index')},v.vertexIndex).at);
}`);
}
