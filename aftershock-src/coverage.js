import {buffers as city,broadSpans,grainRows,bedCount,leafCount,skinCounts,paneCount,paneLimit,onPaneUpload,canopy} from './stage.js';
import {cell,limit,renewBoxes,boxesRan} from './cellBoxes.js';
import {skinTable} from './inlay.js';
import {block} from './thin.js';
import {canopyRows} from './spans.js';
import {state as s} from './state.js';
import {pool,west,south,curved} from './reflection.js';
import {frame} from './od/frame.js';
// What the eye sees of the standing city, of its released pieces and
// of the horizon, found before any of it is painted. A street holds
// over two hundred thousand spans, a view shows the faces of some ten
// thousand. A cell of 32 rows has one box (cellBoxes.js), and most
// cells go by that box. What the last picture showed
// is drawn first (firstFaces.js). A face behind that, beside the view, or too
// fine to reach the centre of a pixel is dropped. The rest
// are drawn once, as numbers (cityFaces.js), with the skins of the cuts
// (skinFaces.js) among them, of which a lens lists single plates, and
// facade.js paints each pixel of that picture
// once. Standing rows come first in one numbering, loose rows behind them
// from the next whole cell on: a page of loose rows has one owner.
// A group of 1024 rows has one running total, and each adds up what comes
// before it. The room for faces is twice the most that a fallen district has
// listed.
// What lies loose and what grows is found the same way: the grains, the
// cells of the bank with their chips, and the sprays of the trees. One
// that is in view, behind no wall, goes on the list of its size, for a
// heap has a hundred thousand of them and at some distance each is two
// pixels wide.
// The glass of the windows is laid over the finished street in the order of
// its rows (panes.js), so its list keeps that order.
// A mirror sees the street through a lens of its own and some hundred
// pixels wide. Its list is made the same way once the eye's stands: the
// lens is handed over, the list is made, then the next. All of them lie
// behind each other in one buffer, for a draw waits for every pass that
// writes what it reads.
const group=1024,room=393216;
// What the eye's list holds, from 8 on where each mirror's faces begin and
// how many they are, and the same of its sprays, and from 24 on how long
// each draw is.
// The GPU knows which blocks survived the depth test. Dispatch just
// enough lanes to fill it, and walk the survivors in parallel. A large
// collapse can leave close to a million eights in the source table.
const lanes=16384,windowLanes=4096;
const faceWork=view=>Math.min(lanes,view.cells*4)||warm;
// The room of each list. A phone has a quarter of a desk's pixels.
const parts=[1,2,4,4],looseRoom=parts.map(n=>n*(pointer.touch?32768:65536));
const mirrorRoom=pointer.touch?[196608,131072]:[524288,262144];
// Plates of the skins that the lenses can list: half of them are the eye's,
// and each mirror has an eighth.
const skinRoom=pointer.touch?163840:491520;
// The rooms as the shaders know them: one part of the loose lists, an eighth
// of the skins, the faces and the sprays of the mirrors. An Adreno 6xx says 0
// for the length of any list but the first in a program that reads a texture
// too, so no picker asks how long its list is: lamps, trees, glass and dust
// had no room there.
// A Miami block of 32 pane slots has one conservative bound in the same
// storage binding as the eye. Its three words use the normal 80/m grid.
// After the pane bounds, store the count and three words per block
// of foliage. Both tables use the same grid and dirty-page tracker.
const directory=12,greenBase=directory+3*(paneLimit/32),greenCells=canopyRows/32;
const rooms=[looseRoom[0],skinRoom/8,...mirrorRoom],sight=new Uint32Array(greenBase+1+3*greenCells);
sight.set(rooms,7);
function leafBlocks(arena,reset){windowBlocks(arena,reset,true);}
function windowBlocks(glass,reset,foliage=false){
 const count=glass.count,base=foliage?greenBase+1:directory;
 let left=sight.length,right=0,done=0;
 let a,b,c,A,B,C,loose;
 function collect(i,src,at){
  const m=src[at+3];
  if(!m||loose)return;
  const x=src[at],y=src[at+1],z=src[at+2];
  // A transferred patch may mix several bodies, or a cut may carry
  // finer coordinates. Those blocks always take the original test.
  if((m&0x1fff00)||y<1073741824){loose=true;return;}
  const rake=m>>>29;
  // Include the bend in watchPanes, plus a spare cell for float rounding.
  // Leaf bounds include the original .45 m allowance and one spare cell.
  const reach=foliage?37:(m&128)||rake>0&&rake!==6?81:2;
  a=Math.min(a,(x&65535)-reach);A=Math.max(A,(x>>>16)+reach);
  b=Math.min(b,(y&65535)-reach);B=Math.max(B,(y>>>16)+reach);
  c=Math.min(c,(z&65535)-reach);C=Math.max(C,(z>>>16)+reach);
 }
 function update(first,end){
  const last=(end+31)>>>5;
  for(let k=Math.max(done,first>>>5);k<last;k++){
   a=b=c=65536;A=B=C=-1;loose=false;
   glass.each(k*32,Math.min(k*32+32,count),collect);
   const valid=!loose&&a<=A&&a>=0&&b>=0&&c>=0&&A<=65535&&B<=65535&&C<=65535;
   const at=base+3*k;
   const x=valid?(a|A<<16)>>>0:0,y=valid?(b|B<<16)>>>0:0,z=valid?(c|C<<16)>>>0:0;
   if(sight[at]===x&&sight[at+1]===y&&sight[at+2]===z)continue;
   sight[at]=x;sight[at+1]=y;sight[at+2]=z;
   left=Math.min(left,at);right=at+3;
  }
  done=last;
 }
 if(reset)update(0,count);else glass.changes(update);
 if(right>left)gpu.writeBuffer(sight,left,right-left);
}
// Panes that the eye can list. Their bits and totals stand behind the rows'.
const paneRoom=3*98304,paneBits=limit/8,paneGroup=limit/group;
// 32 groups that follow each other have one total on a shelf, behind the
// counts of what lies loose: the rows' shelves, then the panes'. Where a
// group begins stands behind the totals of all groups.
const shelf=32,rowShelves=paneGroup/shelf,shelves=rowShelves+paneLimit/group/shelf,placed=(limit+paneLimit)/group;
// Behind the two lists of cells stand the eights of rows with a pressed one.
// Reuse the cell list for the crown counter to keep viewCells at eight storage buffers.
const pressed=5+limit/cell*2;
// nearCells and watchPanes finish with this scratch space before watchSpans
// starts writing the pressed rows. The window list takes at most 10240 words.
const windowSlots=pressed;
// Whether one stands aboard the ship of Capsize. The shadows of what stands
// read it, and are drawn anew with whatever they read: so it is no word of
// 'sight', which each cut writes.
const ship=new Uint32Array(1);
export const buffers={cityFxSight:sight,shipAboard:ship,
 cellList:()=>(pressed+limit/8)*4,
 seenBits:()=>(limit+paneLimit)/2,seenAt:()=>(limit+paneLimit)/8,seenGroups:()=>placed*8,seenFaces:()=>room*4,seenTotal:()=>192,
 watcher:()=>16*(15+greenCells),mirrorFound:()=>mirrorRoom[0]*4,mirrorSprays:()=>mirrorRoom[1]*4,
 grainBlocks:grainRows().blocks,looseCount:()=>(5+shelves)*4,skinTable,skinSeen:()=>skinRoom*4,paneSeen:()=>(paneRoom+1)*4,looseList:()=>looseRoom.reduce((a,b)=>a+b)*4};
const span={size:1},far={format:'r32float'};
export const textures={
 wallDepth:{format:'depth32float',...span},
 cityKeys:{format:'r32uint',...span},cityKeyDepth:{format:'depth32float',...span},
 wallNear:{...far,size:1/4},wallReach:{...far,size:1/16},wallExpanse:{...far,size:1/64}
};
// Sun maps still address the full tables. An eye or mirror only needs
// enough slots for its standing prefix and the loose cells after it.
let cells=1,paneWords=0,warm=1;
const eye={cells:0,groups:1},reflected={cells:0,groups:1};
// A draw is as long as its list. The GPU writes how long that is in the
// same picture, and one at the least: so the browser makes the programs of
// these draws behind the menu, before there is a city.
const lengths=['faces','grains','bank','far','leaves','rubble','mirrorFaces','mirrorSprays','','','','skins','mirrorSkins','panes'];
export const lengthOf=name=>['seenTotal',24+lengths.indexOf(name)];
// What the lists need of this step.
export function survey(){
 const stands=city.cityFxShutter[5],base=Math.ceil(stands/cell)*cell;
 const range=base+city.cityFxShutter[4]-stands;
 const turn=renewBoxes(base,range);
 // Ocean programs load on demand. A city view only needs to know
 // when the detailed liner has replaced the bare collision geometry.
 const aboard=frame[0]>.5?1:0;
 const broad=broadSpans(),bank=bedCount(),glazed=paneCount();
 const grouped=s.game===102?Math.ceil(glazed/32):0;
 onPaneUpload(grouped?windowBlocks:null);
 const green=s.game===102?leafCount():0;
 canopy.watchBounds(green?leafBlocks:null);
 if(sight[greenBase]!==green){sight[greenBase]=green;gpu.writeBuffer(sight,greenBase,1);}
 const layout=sight[0]!==range||sight[1]!==base||sight[4]!==broad||sight[6]!==glazed||sight[11]!==grouped;
 if(layout||ship[0]!==aboard||warm){
  const loose=Math.ceil((range-base)/cell);
  cells=Math.max(1,base/cell+loose);
  eye.cells=aboard?loose:base/cell+loose;
  reflected.cells=aboard?loose:Math.ceil(broad/cell)+loose;
  eye.groups=Math.max(1,Math.ceil(eye.cells*cell/group))+Math.ceil(glazed/group);
  reflected.groups=Math.max(1,Math.ceil(reflected.cells*cell/group));
  paneWords=Math.ceil(glazed/8);
 }
 if(ship[0]!==aboard){ship[0]=aboard;gpu.writeBuffer(ship);}
 if(layout||sight[5]!==bank||sight[2]!==stands||sight[3]!==turn){
  sight[0]=range;sight[1]=base;sight[2]=stands;sight[3]=turn;sight[4]=broad;sight[5]=bank;sight[6]=glazed;
  sight[11]=grouped;
  gpu.writeBuffer(sight,0,directory);
 }
 const grains=grainRows();
 if(grains.told){grains.told=false;gpu.writeBuffer(grains.blocks,0,grains.held);}
 // Warm empty lists behind the menu, then avoid dispatching their pickers.
 // No mirror is drawn before the street is seen, so none is waited for.
 if(!s.found)s.found=boxesRan()&&passes.every(p=>p.ran||mirrors.includes(p));
 warm=s.found?0:1;
}
// The same lens as the eye, with this display's shift inside a pixel. The
// functions that draw stand in the files of what they draw: one in the
// text of its own pass is lent to every part that has no look of a pass.
const sameEye=(view,out)=>{
 out.at.space=1;out.at.x=view.at.x;out.at.y=view.at.y;out.at.z=view.at.z;
 out.rotation.x=view.rotation.x;out.rotation.y=view.rotation.y;out.rotation.z=view.rotation.z;
 out.fov=view.fov;
};
// The passes that list what the lens in hand sees. 'due' says to each whether
// this picture has a use for it. reflection.js adds the mirror number
// (3, 4 or 5) to each caller's key. Spacing the keys by four keeps them
// distinct without building a string for every pass on every display.
const seeing=(whose,due,kind,view=kind?reflected:eye)=>[
 {label:'Skins in '+whose,shader:'pickSkins',count:()=>due(8)?skinCounts()[kind]||warm:0},
 {label:'Faces in '+whose,shader:'watchSpans',count:()=>due(12)?faceWork(view):0},
 ...kind?[]:[{label:'Pressed faces in '+whose,shader:'watchPressed',count:()=>faceWork(view)}],
 {label:'Leaves in '+whose,shader:'pickLeaves',count:()=>due(16)?(s.game===102?Math.min(lanes,Math.ceil(leafCount()/32)*32):leafCount())||warm:0},
 {label:'Faces of each group in '+whose,shader:'tallySpans',count:()=>due(20)?view.groups:0},
 {label:'Place of each group in '+whose,shader:'placeSpans',count:()=>due(24)?1+view.groups:0},
 {label:'List for '+whose,shader:'listFaces',count:()=>due(28)?faceWork(view):0}
];
// A mirror's list is made in a picture that draws the mirror.
const mirror=(whose,lens,turn)=>[
 {label:'Lens of '+whose,shader:lens,count:()=>turn.ask(0)},
 {label:'Cells in '+whose,shader:'viewCells',count:()=>turn.ask(4)?reflected.cells||warm:0},
 ...seeing(whose,who=>turn.ask(who),1)
];
const mirrors=[
 ...mirror('the road','poolLens',pool),
 ...mirror('the glass across the avenue','westLens',west),
 ...mirror('the glass across the street','southLens',south),
 ...mirror('the street around curved surfaces','silverLens',curved)
];
// The previous picture supplies candidates, never proof that a wall
// still hides something. Render those faces with today's rows, poses and
// lens into their own depth. Sharing the final attachments made
// the depth reduction wait until after the visibility decisions.
// The candidates are all that the previous picture listed, for its list is
// whole until this one's is written. A sample of them leaves holes, and each
// hole lets all through that stands behind it.
// These lists wait until the walls are drawn, and on a phone those wait for
// the end of the picture before. The list of tools has this file behind
// air.js, whose work needs no wall and fills that time, and the mirrors
// behind this one, for each is drawn from a list made here.
export const passes=[
 {label:'Walls at their present positions',shader:'cityFirst',ahead:true,target:'wallDepth',camera:sameEye},
 {label:'Range to the present walls',shader:'nearOf',ahead:true,target:'wallNear'},
 {label:'Farthest wall',shader:'reachOf',ahead:true,target:'wallReach'},
 {label:'Farthest wall of a district',shader:'expanseOf',ahead:true,target:'wallExpanse'},
 {label:'Lens of the eye',shader:'eyeLens',count:1},
 {label:'Cells in view',shader:'viewCells',count:()=>Math.max(eye.cells,sight[11])||warm},
 {label:'Cells before the walls',shader:'nearCells',count:()=>Math.min(lanes,Math.max(eye.cells,sight[11]))||warm},
 {label:'Grains in sight',shader:'pickGrains',count:()=>grainRows().held*128||warm},
 {label:'Bank in sight',shader:'pickBank',count:()=>bedCount()||warm},
 {label:'Panes in sight',shader:'watchPanes',count:()=>Math.min(windowLanes,sight[11]*4||paneWords)||warm},
 ...seeing('sight',()=>1,0),
 {label:'List of the panes',shader:'listPanes',count:()=>paneWords||1},
 ...mirrors,
 {label:'City in sight',shader:'cityKey',target:['cityKeys','cityKeyDepth'],camera:sameEye}
];
export const cellCount=()=>cells;
// Where the skins of mirror 'which' stand, 0 the eye.
export const skinRange=which=>({count:`seenTotal[39u+${which}]`,first:`skinFirst(${which})`});
export const shader=`
var<storage,read> cityFxSight:array<u32>;
var<storage,read> shipAboard:array<u32>;
var<storage,read_write> cellList:array<atomic<u32>>;
var<storage,read_write> seenBits:array<u32>;
var<storage,read_write> seenAt:array<u32>;
var<storage,read_write> seenGroups:array<u32>;
var<storage,read_write> seenFaces:array<u32>;
var<storage,read_write> seenTotal:array<u32>;
var<storage,read_write> watcher:array<vec4f>;
var<storage,read_write> mirrorFound:array<u32>;
var<storage,read_write> mirrorSprays:array<u32>;
var<storage,read> grainBlocks:array<u32>;
var<storage,read_write> looseCount:array<atomic<u32>>;
var<storage,read_write> looseList:array<u32>;
var<storage,read> skinTable:array<vec4u>;
var<storage,read_write> skinSeen:array<u32>;
var<storage,read_write> paneSeen:array<u32>;
// A standing span has no pose. Its body bits belong to its patch. Aboard
// the ship of Capsize the standing spans are what one bumps into, and
// odHull.js draws the ship.
fn sightSpan(row:u32)->vec4u{
 if(row<cityFxSight[1]&&shipAboard[0]!=0u){return vec4u(0u);}
 return keptSpan(row);
}
// What a face is made of stands in three spare bits of its number, so that a
// draw of the first look (facade.js) passes over what is none of its kind by
// that word alone: 1 a tower's wall, 2 the ground, 3 a car, 4 a cast fitting,
// 5 what bears print, 0 all else. The rest of the word is the face.
fn faceKind(stock:u32,wear:u32,car:bool,fitted:bool)->u32{
 if(car){return 0x6000000u;}
 if(fitted&&fixtureStock(wear)){return 0x8000000u;}
 if(!fitted&&stock>=64u){return 0x2000000u;}
 if(stock==4u||(stock>=20u&&stock<=23u)){return 0x4000000u;}
 return select(0u,0xa000000u,stock==57u);
}
fn faceOf(mark:u32)->u32{return mark&0xf1ffffffu;}
// A pixel of the city: not of a grain, the bank or a leaf (looseView.js).
fn ofCity(seen:u32)->bool{return seen!=0u&&(seen<0x10000000u||seen>=0x80000000u);}
fn standingSight(row:u32)->vec4u{
 return cityFxSolids[row]&vec4u(0xffffffffu,0xffffffffu,0xffffffffu,0xffe000ffu);
}
fn keptSpan(row:u32)->vec4u{
 let base=cityFxSight[1];
 if(row<base&&row>=cityFxSight[2]){return vec4u(0u);}
 if(row<base){return standingSight(row);}
 return keptLoose(row-base);
}
fn keptLoose(i:u32)->vec4u{
 let cut=cityFxLoose[i];
 // A cut also moves stationary collision spans into the loose table.
 // The acrylic jambs and sill still have their own glass in odHull.
 // Do not paint steel over them. Fragments carry a nonzero pose.
 if(shipAboard[0]!=0u&&(cut.w&0x1fff7fu)==11u){
  let ends=gridEnds(cut.xyz);
  if(all(ends[0]>=vec3f(12.92,42.78,-15.18))&&all(ends[1]<=vec3f(13.08,45.34,-2.76))){
   return vec4u(0u);
  }
 }
 return cut;
}
// How many pixels the eye's picture is wide and high. The lens says it, and
// the picture of faces is as large. A ray laid by another count than the
// lens has paints a street that lies flatter than its walls stand.
fn eyePixels()->vec2f{return mainCamera.resolution;}
// The two visibility targets mirror the same eye as the final scene.
// Use that eye's matrix so turning cannot leave the city a frame behind.
fn streetEyeClip(point:vec3f)->vec4f{
 return mainCamera.matrix*vec4f(point,1.);
}
// The depth and material images contain both eyes side by side. Pixel
// coordinates address that whole image, but a view ray starts in one eye.
fn eyeCorner(x:f32)->vec2f{
 let full=f32(textureDimensions(cityKeyDepth).x);
 let split=ceil(full*.5);
 return vec2f(select(0.,split,full>eyePixels().x*1.5&&x>=split),0.);
}
// The direction of a pixel's ray: one meter of it is one meter deep.
fn pixelRay(px:vec2f)->vec3f{
 let size=eyePixels();
 let tall=tan(camera.fov*.5);
 let at=((px-eyeCorner(px.x))/size*2.-1.)*vec2f(tall*size.x/size.y,-tall);
 return camera.forward+camera.right*at.x+camera.up*at.y;
}
// How far along the view the face in a pixel stands.
fn keptRange(px:vec2i)->f32{
 let a=mainCamera.matrix*vec4f(camera.at,1.);let b=mainCamera.matrix*vec4f(camera.forward,0.);
 let d=textureLoad(cityKeyDepth,px,0);
 return (a.z-d*a.w)/(d*b.w-b.z);
}
// The press may carry a corner of these rows out of its own cell.
fn pressedOut(w:u32)->f32{
 let cloth=clothProfile(w);
 if(cloth!=0u){return select(.001,.125,cloth>=4u&&cloth<29u);}
 let m=w&127u;
 let profile=w&0xffe000ffu;
 if(profile==0xe0000037u){return .4;}
 if(profile==0xa7e0001du||profile==0xc7e0001du){return .02;}
 if((w&128u)==0u||(w>>31u)!=0u||m==7u||m==25u||m==26u){return 0.;}
 // A branch is sheared inside its own box.
 if(m==15u){return .001;}
 let form=(w>>21u)&31u;
 return select(.13,.4,form==23u||form>=29u);
}
// The lens that the list in hand is for: where it stands, the height of
// its picture a meter away, its three directions, its picture in pixels,
// which lens it is, 0 the eye's, and for a mirror the plane of the glass:
// what lies behind that is in no such picture. From 6 on stands where each
// mirror looks from, by which its draw knows its list, and where its plane
// is on its axis. An image waits for its turn, and the eye walks on: then
// only this says where the glass is that it belongs to.
fn handLens(at:vec3f,forward:vec3f,right:vec3f,up:vec3f,fov:f32,glass:vec2f,which:u32,open:bool){
 // A mirror skips the thin standing cells. On the liner only loose
 // spans can pass sightSpan. Keep a full cell at a mixed boundary.
 let base=cityFxSight[1]/32u;
 let prefix=select(select(base,(cityFxSight[4]+31u)/32u,which>0u),0u,shipAboard[0]!=0u);
 let count=prefix+(cityFxSight[0]-cityFxSight[1]+31u)/32u;
 watcher[0]=vec4f(at,tan(fov*.5));watcher[1]=vec4f(forward,f32(which));
 // Keep the split in the unused fourth lane of the up vector. The list
 // pass already uses all seven available storage bindings.
 watcher[2]=vec4f(right,select(0.,1.,open));watcher[3]=vec4f(up,f32(base));watcher[4]=vec4f(glass,f32(prefix),f32(count));
 watcher[5]=vec4f(0.,0.,0.,-1.);
 // Never consult a block for which this lens did not launch viewCells.
 let green=cityFxSight[${greenBase}u];
 watcher[10]=vec4f(f32(min(count,(green+31u)/32u)),f32(green),0.,0.);
 atomicStore(&cellList[4],0u);
 atomicStore(&cellList[0],0u);atomicStore(&cellList[1],0u);atomicStore(&cellList[2],0u);atomicStore(&cellList[3],0u);
 // Grow the directory without clearing empty shelves on every view.
 let used=max(1u,(count+1023u)/1024u);
 for(var k=0u;k<used;k++){atomicStore(&looseCount[5u+k],0u);}
 if(which==0u){
  for(var k=${5+rowShelves}u;k<${5+shelves}u;k++){atomicStore(&looseCount[k],0u);}
 }
}
// The whole stationary street uses one transformation per lens. Cache it
// here, after a reflecting plane has been set. The next lens waits for
// every consumer of this one. Leaf addresses begin after these four rows.
fn fixOutlook(){
 let tall=watcher[0].w;let wide=tall*watcher[4].x/watcher[4].y;
 let r=watcher[2].xyz/wide;let u=watcher[3].xyz/tall;let f=watcher[1].xyz;let g=watcher[5];
 let d=-watcher[0].xyz;
 watcher[11]=vec4f(dot(d,r),dot(d,u),dot(d,f),-g.w);
 watcher[12]=vec4f(r.x,u.x,f.x,g.x);
 watcher[13]=vec4f(r.y,u.y,f.y,g.y);
 watcher[14]=vec4f(r.z,u.z,f.z,g.z);
}
fn eyeLens(i:u32){
 seenTotal[6]=0u;seenTotal[7]=0u;seenTotal[30]=1u;seenTotal[31]=1u;seenTotal[36]=1u;
 for(var k=0u;k<4u;k++){seenTotal[44u+k]=cityFxSight[7u+k];}
 let c=mainCamera;handLens(c.at,c.forward,c.right,c.up,c.fov,c.resolution,0u,true);fixOutlook();
}
${[['pool','stillPool',1,'y'],['west','westGlass',2,'x'],['south','southGlass',3,'z']].map(([name,picture,which,axis])=>`fn ${name}Lens(i:u32){
 let c=${picture}_camera;
 handLens(c.at,c.forward,c.right,c.up,c.fov,c.resolution,${which}u,c.space==1u);
 let delta=mainCamera.at-c.at;
 if(any(delta!=vec3f(0.))){
  let over=normalize(delta);
  watcher[5]=vec4f(over,dot(over,(mainCamera.at+c.at)*.5));
 }
 fixOutlook();
 watcher[${5+which}]=vec4f(c.at,select(1e9,(mainCamera.at.${axis}+c.at.${axis})*.5,c.space==1u));
}`).join('\n')}
fn silverLens(i:u32){let c=silverFace_camera;handLens(c.at,c.forward,c.right,c.up,c.fov,c.resolution,4u,true);fixOutlook();watcher[9]=vec4f(c.at,0.);}
// What a mirror shows at p is seen along the ray that it throws on, and
// stands across the street. Looked up there an image lies where it should
// for an eye that has walked on since it was drawn: 'over' turns the axis
// of the mirror.
fn beyondMirror(p:vec3f,over:vec3f)->vec3f{let way=p-camera.at;return p+way*over*(30./max(.001,length(way)));}
fn mirrorHere()->u32{
 for(var k=6u;k<9u;k++){if(all(watcher[k].xyz==camera.at)){return k;}}
 return 9u;
}
struct Outlook{o:vec4f,x:vec4f,y:vec4f,z:vec4f,eye:vec3f}
// Columns that take a point of the span's own frame to the view: the
// two sides in units of the half picture, meters along the view, and
// meters in front of the glass.
fn setOutlook()->Outlook{
 return Outlook(watcher[11],watcher[12],watcher[13],watcher[14],watcher[0].xyz);
}
fn outlook(id:u32)->Outlook{
 if(id==0u){return setOutlook();}
 let r=vec3f(watcher[12].x,watcher[13].x,watcher[14].x);
 let u=vec3f(watcher[12].y,watcher[13].y,watcher[14].y);
 let f=watcher[1].xyz;let g=watcher[5];
 let pose=cityFxFrames[id];let a=pose[0].xyz;let b=pose[1].xyz;let c=pose[2].xyz;let t=pose[3].xyz;
 let d=t-watcher[0].xyz;
 return Outlook(vec4f(dot(d,r),dot(d,u),dot(d,f),dot(t,g.xyz)-g.w),
  vec4f(dot(a,r),dot(a,u),dot(a,f),dot(a,g.xyz)),vec4f(dot(b,r),dot(b,u),dot(b,f),dot(b,g.xyz)),vec4f(dot(c,r),dot(c,u),dot(c,f),dot(c,g.xyz)),
  -vec3f(dot(d,a),dot(d,b),dot(d,c)));
}
// How far a box of half this size reaches along each axis of the view.
// The GPU of a Pixel 10 refuses a program that adds these up as
// 'abs(view.x)*half.x+...' and tests the sides one by one. It drew no
// wall of any map for it.
fn spread(view:Outlook,half:vec3f)->vec4f{
 return vec4f(dot(abs(vec3f(view.x.x,view.y.x,view.z.x)),half),
  dot(abs(vec3f(view.x.y,view.y.y,view.z.y)),half),
  dot(abs(vec3f(view.x.z,view.y.z,view.z.z)),half),
  dot(abs(vec3f(view.x.w,view.y.w,view.z.w)),half));
}
// Whether none of a box lies in the picture: its middle, and its spread.
// What lies behind the plane of a mirror's glass is in no such picture.
fn outOfView(c:vec4f,r:vec4f)->bool{
 let deep=c.z+r.z;
 return deep<=0.||c.w+r.w<=0.||any(abs(c.xy)-r.xy>vec2f(deep));
}
// The selected mip covers the box with at most 4 x 4 tiles. For a single
// row or column, walk it directly. Otherwise gather the 2 x 2 corners.
// They overlap on a three-tile side and never sample outside the bounds.
fn wallTilesHide(wall:texture_2d<f32>,a:vec2i,b:vec2i,near:f32)->bool{
 let size=vec2i(textureDimensions(wall));
 if(any(b>=size)){return near>1e9;}
 let span=b-a;
 if(any(span==vec2i(0))){
  for(var j=0;j<=max(span.x,span.y);j++){
   if(textureLoad(wall,min(a+vec2i(j),b),0).r>=near){return false;}
  }
  return true;
 }
 let first=vec2f(a+1)/vec2f(size);
 if(any(textureGather(0,wall,nearestSampler,first)>=vec4f(near))){return false;}
 if(all(span==vec2i(1))){return true;}
 let last=vec2f(b)/vec2f(size);
 if(any(textureGather(0,wall,nearestSampler,last)>=vec4f(near))){return false;}
 if(all(span>vec2i(1))){
  if(any(textureGather(0,wall,nearestSampler,vec2f(last.x,first.y))>=vec4f(near))){return false;}
  if(any(textureGather(0,wall,nearestSampler,vec2f(first.x,last.y))>=vec4f(near))){return false;}
 }
 return true;
}
// Every tile must be closer than the test plane to hide the face.
// An open tile, an oversized rectangle and a mirror keep the old far limit.
fn hiddenByWalls(lo:vec2f,hi:vec2f,near:f32)->bool{
 if(watcher[1].w>0.){return near>1e9;}
 if(near<=0.){return false;}
 var a=vec2i(max(floor(lo-.5),vec2f(0.)));var b=min(vec2i(floor(hi+.5)),vec2i(eyePixels())-1);
 a=a>>vec2u(2u);b=b>>vec2u(2u);
 var level=0;
 if(any(b-a>vec2i(3))){a=a>>vec2u(2u);b=b>>vec2u(2u);level=1;}
 if(any(b-a>vec2i(3))){a=a>>vec2u(2u);b=b>>vec2u(2u);level=2;}
 if(any(b-a>vec2i(3))){return near>1e9;}
 if(any(a>b)){return true;}
 if(level==0){return wallTilesHide(wallNear,a,b,near);}
 if(level==1){return wallTilesHide(wallReach,a,b,near);}
 return wallTilesHide(wallExpanse,a,b,near);
}
// Three pictures of that, each texel the farthest of sixteen. Sixteen that
// reach past what the finer one holds are open, if the eye's picture goes
// on there.
fn nearOf(p:Pixel)->vec4f{
 let size=vec2i(eyePixels());let first=vec2i(p.px)*4;var deep=0.;
 let a=mainCamera.matrix*vec4f(camera.at,1.);let b=mainCamera.matrix*vec4f(camera.forward,0.);
 // The far end is the numerically smaller depth on a reversed lens.
 // The projection and the shader's own depth convention must agree.
 let reversed=a.z*b.w>a.w*b.z;
 if(reversed){deep=1.;}
 let extent=vec2i(textureDimensions(wallDepth));
 // Gather the same sixteen depth texels, without filtering. A gather
 // centred between four texels has half a texel to spare on either side.
 // At a clipped edge a missing texel must not wrap around the picture.
 if(all(first+3<min(size,extent))){
  let uv=(vec2f(first)+1.)/vec2f(extent);
  let a=textureGather(wallDepth,nearestSampler,uv);
  let b=textureGather(wallDepth,nearestSampler,uv,vec2i(2,0));
  let c=textureGather(wallDepth,nearestSampler,uv,vec2i(0,2));
  let d=textureGather(wallDepth,nearestSampler,uv,vec2i(2,2));
  if(reversed){
   let z=min(min(a,b),min(c,d));deep=min(min(z.x,z.y),min(z.z,z.w));
  }else{
   let z=max(max(a,b),max(c,d));deep=max(max(z.x,z.y),max(z.z,z.w));
  }
 }else{
  for(var i=0;i<16;i++){
   let at=first+vec2i(i&3,i>>2u);
   if(all(at<min(size,extent))){
    let z=textureLoad(wallDepth,at,0);
    deep=select(max(deep,z),min(deep,z),reversed);
   }else if(all(at<size)){return vec4f(1e9,0.,0.,1.);}
  }
 }
 if(select(deep>=1.,deep<=0.,reversed)){return vec4f(1e9,0.,0.,1.);}
 return vec4f((a.z-deep*a.w)/(deep*b.w-b.z),0.,0.,1.);
}
fn reachOf(p:Pixel)->vec4f{
 let size=vec2i(textureDimensions(wallNear));let glass=vec2i(eyePixels());let first=vec2i(p.px)*4;var most=0.;
 if(all(first+3<size)){
  let uv=(vec2f(first)+1.)/vec2f(size);
  let a=textureGather(0,wallNear,nearestSampler,uv);
  let b=textureGather(0,wallNear,nearestSampler,uv,vec2i(2,0));
  let c=textureGather(0,wallNear,nearestSampler,uv,vec2i(0,2));
  let d=textureGather(0,wallNear,nearestSampler,uv,vec2i(2,2));
  let z=max(max(a,b),max(c,d));
  most=max(max(z.x,z.y),max(z.z,z.w));
 }else{
  for(var i=0;i<16;i++){
   let at=first+vec2i(i&3,i>>2u);
   if(all(at<size)){most=max(most,textureLoad(wallNear,at,0).r);}
   else if(all(at*4<glass)){most=1e9;}
  }
 }
 return vec4f(most,0.,0.,1.);
}
fn expanseOf(p:Pixel)->vec4f{
 let size=vec2i(textureDimensions(wallReach));let glass=vec2i(eyePixels());let first=vec2i(p.px)*4;var most=0.;
 if(all(first+3<size)){
  let uv=(vec2f(first)+1.)/vec2f(size);
  let a=textureGather(0,wallReach,nearestSampler,uv);
  let b=textureGather(0,wallReach,nearestSampler,uv,vec2i(2,0));
  let c=textureGather(0,wallReach,nearestSampler,uv,vec2i(0,2));
  let d=textureGather(0,wallReach,nearestSampler,uv,vec2i(2,2));
  let z=max(max(a,b),max(c,d));
  most=max(max(z.x,z.y),max(z.z,z.w));
 }else{
  for(var i=0;i<16;i++){
   let at=first+vec2i(i&3,i>>2u);
   if(all(at<size)){most=max(most,textureLoad(wallReach,at,0).r);}
   else if(all(at*16<glass)){most=1e9;}
  }
 }
 return vec4f(most,0.,0.,1.);
}
// The cells in view, and behind their list that of those which no wall
// hides. Keep the full address. A long match can exceed 65,536 cells
// and neither the address nor its position in the list fits in a half.
fn cellsFound(list:u32)->u32{return min(atomicLoad(&cellList[list]),${limit/cell}u);}
fn addCell(list:u32,cell:u32){
 let at=atomicAdd(&cellList[list],1u);
 if(at<${limit/cell}u){atomicStore(&cellList[5u+${limit/cell}u*list+at],cell);}
}
fn nthCell(list:u32,i:u32)->u32{return atomicLoad(&cellList[5u+${limit/cell}u*list+i]);}
// Undo the rotation in viewCells. A mirror skips some standing rows
// between its prefix and the loose table. Cells before the pivot wrapped
// to the end. Invert both operations before indexing the lens's four words.
fn sightWord(cell:u32,i:u32)->u32{
 let base=u32(watcher[3].w);let prefix=u32(watcher[4].z);
 let pivot=min(prefix,base-base%32u);
 let denseCell=select(cell,cell-base+prefix,cell>=base);
 let drawCell=denseCell+select(0u,u32(watcher[4].w),denseCell<pivot)-pivot;
 return drawCell*4u+(i&3u);
}
// Changed cells can reach the display one pass before their new box.
// Let only those cells through to the exact row tests in that case.
fn pendingCell(cell:u32)->bool{
 if(boxesDone[0]==cityFxSight[3]){return false;}
 return (staleCells[cell>>3u]&(0x1000000u<<(cell&7u)))!=0u;
}
// Only reject whole stationary blocks outside this lens or behind
// its mirror. Overlaps, fine cuts and moving foliage keep their exact
// individual tests, including wall depth and projected spray count.
fn greenInLens(i:u32)->bool{
 let at=${greenBase+1}u+3u*i;
 let x=cityFxSight[at];if(x==0u){return true;}
 let pair=vec3u(x,cityFxSight[at+1u],cityFxSight[at+2u]);
 let lo=vec3f(pair&vec3u(65535u));let hi=vec3f(pair>>vec3u(16u));
 let mid=(lo+hi-65536.)*.00625;let half=(hi-lo)*.00625;
 let d=mid-watcher[0].xyz;let f=watcher[1].xyz;let g=watcher[5];
 let far=dot(d,f)+dot(half,abs(f));
 if(far<=.04||dot(mid,g.xyz)-g.w+dot(half,abs(g.xyz))<=0.){return false;}
 let r=watcher[2].xyz;let u=watcher[3].xyz;let glass=watcher[4].xy;
 let atXY=abs(vec2f(dot(d,r),dot(d,u)));
 let width=vec2f(dot(half,abs(r)),dot(half,abs(u)));
 return !any(atXY-width>far*watcher[0].w*vec2f(glass.x/glass.y,1.));
}
fn viewCells(i:u32){
 if(i<u32(watcher[10].x)&&watcher[2].w!=0.&&greenInLens(i)){
  let at=atomicAdd(&cellList[4],1u);
  watcher[15u+at]=vec4f(f32(i),0.,0.,0.);
 }
 // Clear the eye's pane masks here, where seenBits is already bound.
 // Rejected blocks then need no writes from the wall pass.
 if(i<cityFxSight[11]&&watcher[1].w==0.){
  for(var k=0u;k<4u;k++){seenBits[${paneBits}u+i*4u+k]=0u;}
 }
 let prefix=u32(watcher[4].z);let count=u32(watcher[4].w);
 // A closed mirror has empty cell lists and shelves from handLens.
 // Neither tallySpans nor listFaces will read its previous bits.
 if(i>=count||watcher[2].w==0.){return;}
 // Mark an untouched cell in its first word. A face mask only needs
 // 24 bits. watchSpans replaces all four words for admitted cells.
 seenBits[i*4u]=0x80000000u;
 // Start at the 1024-row group containing the first loose span, as
 // before, including any standing rows in it. Wrap after the loose
 // tail. This keeps coplanar ties in order without rotating every sum.
 let base=cityFxSight[1]/32u;
 let j=i+min(prefix,base-base%32u);
 let row=select(j,j+base-prefix,j>=prefix);
 let cell=select(row,j-count,j>=count);
 let entry=cell;
 if(pendingCell(cell)){addCell(0u,entry);return;}
 let a=cellBox[cell*2u];let b=cellBox[cell*2u+1u];
 if(b.w<0.){return;}
 let view=outlook(u32(a.w));
 let mid=(a.xyz+b.xyz)*.5;let half=(b.xyz-a.xyz)*.5;
 let c=view.o+view.x*mid.x+view.y*mid.y+view.z*mid.z;
 if(outOfView(c,spread(view,half))){return;}
 addCell(0u,entry);
}
// Project both ends of four parallel box edges. Keep the exact division
// by each corner depth. Both the cells and the pressed details need this.
fn boxEdgeRange(x:vec4f,y:vec4f,z:vec4f,d:vec3f)->vec4f{
 let za=z-d.z;let zb=z+d.z;
 let xa=(x-d.x)/za;let xb=(x+d.x)/zb;let ya=(y-d.y)/za;let yb=(y+d.y)/zb;
 let left=min(xa,xb);let right=max(xa,xb);let under=min(ya,yb);let over=max(ya,yb);
 return vec4f(min(min(left.x,left.y),min(left.z,left.w)),min(min(under.x,under.y),min(under.z,under.w)),
  max(max(right.x,right.y),max(right.z,right.w)),max(max(over.x,over.y),max(over.z,over.w)));
}
fn nearCells(lane:u32){
 let last=max(cellsFound(0u),cityFxSight[11]);
 for(var i=lane;i<last;i+=${lanes}u){frontCell(i);}
}
fn frontCell(i:u32){
 // Submit only the blocks for which individual pane tests are needed.
 // Each block owns four consecutive words, even at the end of the table.
 if(i<cityFxSight[11]&&windowBlockVisible(i)){
  atomicStore(&cellList[${windowSlots}u+atomicAdd(&cellList[3],1u)],i);
 }
 if(i>=cellsFound(0u)){return;}
 let entry=nthCell(0u,i);let cell=entry;
 if(pendingCell(cell)){addCell(1u,entry);return;}
 let a=cellBox[cell*2u];let b=cellBox[cell*2u+1u];
 let view=outlook(u32(a.w));
 let mid=(a.xyz+b.xyz)*.5;let half=(b.xyz-a.xyz)*.5;
 let c=view.o+view.x*mid.x+view.y*mid.y+view.z*mid.z;
 let near=c.z-spread(view,half).z;
 if(near>.06){
  let u=view.x*half.x;let v=view.y*half.y;let w=view.z*half.z;
  // Share each partial sum with the corners that start there.
  // The addition order stays ((c +/- u) +/- v) +/- w.
  let a=c.xyz-u.xyz;let b=c.xyz+u.xyz;
  let p=a-v.xyz;let q=b-v.xyz;let r=a+v.xyz;let t=b+v.xyz;
  let rect=boxEdgeRange(vec4f(p.x,q.x,r.x,t.x),vec4f(p.y,q.y,r.y,t.y),vec4f(p.z,q.z,r.z,t.z),w.xyz);
  let lo=min(rect.xy,vec2f(1e9));let hi=max(rect.zw,vec2f(-1e9));
  let glass=watcher[4].xy;
  if(hiddenByWalls(vec2f(lo.x*.5+.5,.5-hi.y*.5)*glass,vec2f(hi.x*.5+.5,.5-lo.y*.5)*glass,near*.9995)){return;}
 }
 addCell(1u,entry);
}
// One bit for each of the three faces that a box can turn to the lens. In a
// mirror a face of the standing street under a pixel across is left to the
// wall behind it, and of a pressed row only the broad faces count, where
// they were before the press. The eye's pressed rows are told by 8, and left
// to pressedFaces: one of them among 64 rows made all of these wait for the
// eight corners of its sheet, and the list took an Adreno 17 ms.
fn facesSeen(words:vec4u,stands:bool,view:Outlook)->u32{
 if(words.w==0u){return 0u;}
 let mirror=watcher[1].w>0.;let press=pressedOut(words.w);let pad=select(press,0.,mirror);
 let ends=gridEnds(words.xyz);let lo=ends[0]-pad;let hi=ends[1]+pad;
 let mid=(lo+hi)*.5;let half=(hi-lo)*.5;
 let c=view.o+view.x*mid.x+view.y*mid.y+view.z*mid.z;
 let r=spread(view,half);
 if(outOfView(c,r)){return 0u;}
 let glass=watcher[4].xy;
 // A tyre is made of thin horizontal chords. The below-road eye
 // must see the leading edges too, right down to the contact patch.
 // Only the road mirror, only van wheel rubber, below the first bead.
 if(watcher[1].w==1.&&ends[0].y<.1875&&(words.w&0x03e000ffu)==0x03a000a5u&&
    ((words.w>>26u)&31u)-1u<8u){return select(5u,7u,(words.w&0x1fff00u)!=0u);}
 if(underFoot(words,watcher[0].y)){return 0u;}
 if(pad>0.){return 8u;}
 var bits=0u;
 let size=ends[1]-ends[0];let side=size.yzx*size.zxy;
 let broad=select(0.,.3*max(side.x,max(side.y,side.z)),press>0.);let slack=select(0.,.3,press>0.);
 let least=select(0.,1.,mirror&&stands&&press==0.);
 // A reflection only admits an unformed, stationary face that spans at
 // least one pixel in both directions. Bound all three projections at
 // once. For x/z, |dx*z-x*dz| / (z*(z+dz)) bounds the deviation from
 // the centre. Leave a margin even for a narrow mirror lens. Moving and
 // shaped pieces, close-ups and the entire main view keep exact tests.
 if(least>0.&&c.z-r.z>2.){
  let width=(r.xy*c.z+abs(c.xy)*r.z)*glass;
  if(any(width<vec2f(.984*c.z*(c.z-r.z)))){return 0u;}
 }
 // The axis in hand comes first in each of these, and they turn with it. An
 // array of the three would lie in the main memory of a phone's GPU.
 var a=view.x;var b=view.y;var d=view.z;
 var eye=view.eye;var low=lo;var top=hi;var h=half;var face=side;
 for(var i=0u;i<3u;i++){
  // Between its two planes the eye sees neither of them.
  let over=eye.x>top.x;
  if(face.x>=broad&&(over||eye.x<low.x)){
   let q=c+a*select(-h.x,h.x,over);
   let u=b*h.y;let v=d*h.z;
   let z=vec4f(q.z-u.z-v.z,q.z+u.z-v.z,q.z-u.z+v.z,q.z+u.z+v.z);
   let near=min(min(z.x,z.y),min(z.z,z.w));
   if(near<.06){bits|=1u<<i;}
   else{
    let x=vec4f(q.x-u.x-v.x,q.x+u.x-v.x,q.x-u.x+v.x,q.x+u.x+v.x)/z;
    let y=vec4f(q.y-u.y-v.y,q.y+u.y-v.y,q.y-u.y+v.y,q.y+u.y+v.y)/z;
    let from=vec2f(min(min(x.x,x.y),min(x.z,x.w))*.5+.5,.5-max(max(y.x,y.y),max(y.z,y.w))*.5)*glass;
    let to=vec2f(max(max(x.x,x.y),max(x.z,x.w))*.5+.5,.5-min(min(y.x,y.y),min(y.z,y.w))*.5)*glass;
    // No centre of a pixel between the two edges: nothing is drawn.
    if(all(to>=vec2f(0.))&&all(from<=glass)&&all(ceil(from-.508-slack)<=floor(to-.492+slack))&&all(to-from>=vec2f(least))&&
       !hiddenByWalls(from,to,near*.9995)){bits|=1u<<i;}
   }
  }
  let turn=a;a=b;b=d;d=turn;
  eye=eye.yzx;low=low.yzx;top=top.yzx;h=h.yzx;face=face.yzx;
 }
 return bits;
}
// The same of a pressed row in view, for the eye.
fn pressedFaces(words:vec4u,view:Outlook)->u32{
 // Its whole box first, with all that the press adds.
 let press=pressedOut(words.w);
 let ends=gridEnds(words.xyz);let lo=ends[0]-press;let hi=ends[1]+press;
 let mid=(lo+hi)*.5;let half=(hi-lo)*.5;
 let c=view.o+view.x*mid.x+view.y*mid.y+view.z*mid.z;
 let close=c.z-spread(view,half).z;
 if(close<.06){return 7u;}
 let glass=watcher[4].xy;
 let a=view.x*half.x;let b=view.y*half.y;let d=view.z*half.z;
 let z=c.z+vec4f(-a.z-b.z,a.z-b.z,b.z-a.z,a.z+b.z);
 let x=c.x+vec4f(-a.x-b.x,a.x-b.x,b.x-a.x,a.x+b.x);
 let y=c.y+vec4f(-a.y-b.y,a.y-b.y,b.y-a.y,a.y+b.y);
 let rect=boxEdgeRange(x,y,z,d.xyz);
 let from=vec2f(rect.x*.5+.5,.5-rect.w*.5)*glass;
 let to=vec2f(rect.z*.5+.5,.5-rect.y*.5)*glass;
 if(any(ceil(from-.508)>floor(to-.492))||hiddenByWalls(from,to,close*.9995)){return 0u;}
 let key=words.w>>21u;let m=words.w&127u;
 if(press<.1||clothProfile(words.w)!=0u||(words.w&0xffe000ffu)==0xe0000037u||(key&1023u)==925u){return 7u;}
 // Then its eight corners as the press leaves them. Each goes to the three
 // faces that it bounds.
 let high=view.eye>mid;
 var x0=vec3f(1e9);var y0=x0;var x1=-x0;var y1=-x0;var near=x0;
 for(var i=0u;i<8u;i++){
  let far=vec3<bool>((i&1u)!=0u,(i&2u)!=0u,(i&4u)!=0u);
  let k=laminateAt(select(ends[0],ends[1],far),ends[0],ends[1],key,m);
  let q=view.o+view.x*k.x+view.y*k.y+view.z*k.z;
  let at=vec2f((q.x/q.z*.5+.5)*glass.x,(.5-q.y/q.z*.5)*glass.y);let of=far==high;
  x0=select(x0,min(x0,vec3f(at.x)),of);x1=select(x1,max(x1,vec3f(at.x)),of);
  y0=select(y0,min(y0,vec3f(at.y)),of);y1=select(y1,max(y1,vec3f(at.y)),of);
  near=select(near,min(near,vec3f(q.z)),of);
 }
 var bits=0u;
 for(var i=0u;i<3u;i++){
  let first=vec2f(x0.x,y0.x);let last=vec2f(x1.x,y1.x);
  if(near.x<=.06||!(any(last<vec2f(0.))||any(first>glass)||any(ceil(first-.508)>floor(last-.492))||hiddenByWalls(first,last,near.x*.9995))){bits|=1u<<i;}
  x0=x0.yzx;x1=x1.yzx;y0=y0.yzx;y1=y1.yzx;near=near.yzx;
 }
 return bits;
}
// Of the cells in view the eye takes those which no wall hides.
fn cellsListed()->u32{return select(0u,1u,watcher[1].w==0.);}
fn watchSpans(lane:u32){
 let list=cellsListed();let last=cellsFound(list)*4u;
 for(var i=lane;i<last;i+=${lanes}u){watchEight(i,list);}
}
fn watchEight(i:u32,list:u32){
 let entry=nthCell(list,i/4u);
 let eight=entry*4u+(i&3u);
 var bits=0u;var sheets=0u;let stands=eight*8u<cityFxSight[1];
 var lastId=0u;var view=setOutlook();
 for(var k=0u;k<8u;k++){
  let words=sightSpan(eight*8u+k);
  if(words.w==0u){continue;}
  let id=(words.w>>8u)&8191u;
  if(id!=lastId){lastId=id;view=outlook(id);}
  let seen=facesSeen(words,stands,view);
  if(seen==8u){sheets|=1u<<k;}else{bits|=seen<<(k*3u);}
 }
 seenBits[sightWord(entry,i)]=bits;
 if(sheets!=0u){atomicStore(&cellList[${pressed}u+atomicAdd(&cellList[2],1u)],i|(sheets<<24u));}
}
// The eights of rows with a pressed one in view, as watchSpans found them.
fn watchPressed(lane:u32){
 let last=atomicLoad(&cellList[2]);
 for(var i=lane;i<last;i+=${lanes}u){watchSheet(i);}
}
fn watchSheet(i:u32){
 let told=atomicLoad(&cellList[${pressed}u+i]);let at=told&0xffffffu;
 let entry=nthCell(cellsListed(),at/4u);let first=(entry*4u+(at&3u))*8u;
 var bits=0u;
 for(var sheets=told>>24u;sheets!=0u;sheets&=sheets-1u){
  // watchSpans has already rejected the gap and the liner's hidden rows.
  // Only read the surviving word, so this pass needs no shipAboard buffer.
  let k=firstTrailingBit(sheets);let row=first+k;var words:vec4u;
  if(row<cityFxSight[1]){words=standingSight(row);}
  else{words=cityFxLoose[row-cityFxSight[1]];}
  bits|=pressedFaces(words,outlook((words.w>>8u)&8191u))<<(k*3u);
 }
 if(bits!=0u){seenBits[sightWord(entry,at)]|=bits;}
}
fn spanGroups()->u32{return max(1u,(u32(watcher[4].w)+31u)/32u);}
// One offset word per 32 spans, shared by the four eights in the cell.
// The base needs 12 bits (1024 rows x 3 faces). Each following eight
// starts at most 24, 48 or 72 faces after it, using 6, 6 and 8 bits.
fn cellPrefix(i:u32)->u32{
 let places=seenAt[i>>2u];let lane=i&3u;
 let delta=(places>>(6u+lane*6u))&select(63u,255u,lane==3u);
 return (places&4095u)+select(0u,delta,lane!=0u);
}
fn tallySpans(i:u32){
 if(watcher[2].w==0.){return;}
 // The rows' groups come first, then the panes'.
 let groups=spanGroups();let g=select(i,${paneGroup}u+i-groups,i>=groups);
 // Both lists can shrink. Ignore everything past the last written word.
 let end=select(u32(watcher[4].w)*4u,${paneBits}u+(cityFxSight[6]+7u)/8u,i>=groups);
 let stop=min((g+1u)*128u,end);
 var n=0u;
 for(var k=g*128u;k<stop;k+=4u){
  let first=seenBits[k];if(first==0x80000000u){continue;}
  var m=vec4u(first,seenBits[k+1u],seenBits[k+2u],seenBits[k+3u]);
  // The last pane page may end partway through a cell.
  if(k+4u>stop){m=select(vec4u(0u),m,vec4u(0u,1u,2u,3u)<vec4u(stop-k));}
  let c=countOneBits(m);let two=c.x+c.y;let three=two+c.z;let count=three+c.w;
  if(count==0u){continue;}
  seenAt[k>>2u]=n|(c.x<<12u)|(two<<18u)|(three<<24u);
  n+=count;
 }
 seenGroups[g]=n;
 if(n!=0u){atomicAdd(&looseCount[select(5u+i/${shelf}u,${5+rowShelves}u+(i-groups)/${shelf}u,i>=groups)],n);}
}
fn shelved(start:u32,end:u32)->u32{
 var n=0u;for(var k=start;k<end;k++){n+=atomicLoad(&looseCount[5u+k]);}
 return n;
}
// viewCells already put the groups in draw order.
fn placeSpans(i:u32){
 if(i>0u){
  if(watcher[2].w==0.){return;}
  let groups=spanGroups();
  let k=i-1u;
  if(k<groups){
   if(seenGroups[k]==0u){return;}
   var n=shelved(0u,k/${shelf}u);
   for(var q=k-k%${shelf}u;q<k;q++){n+=seenGroups[q];}
   seenGroups[${placed}u+k]=n;
  }else{
   let g=k-groups;var n=shelved(${rowShelves}u,${rowShelves}u+g/${shelf}u);
   for(var q=g-g%${shelf}u;q<g;q++){n+=seenGroups[${paneGroup}u+q];}
   seenGroups[${placed+paneGroup}u+g]=n;
  }
  return;
 }
 let n=shelved(0u,max(1u,(u32(watcher[4].w)+1023u)/1024u));
 let which=u32(watcher[1].w);
 let skins=atomicExchange(&looseCount[4],0u);seenTotal[39u+which]=skins;
 if(which>0u){
  seenTotal[36]=max(seenTotal[36],skins);
  let faces=seenTotal[6];let sprays=seenTotal[7];let mine=4u+4u*which;
  seenTotal[mine]=faces;seenTotal[mine+1u]=min(n,seenTotal[46]-faces);
  seenTotal[mine+2u]=sprays;seenTotal[mine+3u]=min(atomicExchange(&looseCount[3],0u),seenTotal[47]-sprays);
  seenTotal[6]=faces+seenTotal[mine+1u];seenTotal[7]=sprays+seenTotal[mine+3u];
  // One draw serves every mirror of this picture, so it is as long as the
  // longest of their lists.
  seenTotal[30]=max(seenTotal[30],seenTotal[mine+1u]);seenTotal[31]=max(seenTotal[31],seenTotal[mine+3u]);
  return;
 }
 seenTotal[0]=min(n,393216u);seenTotal[35]=max(1u,skins);
 for(var k=0u;k<4u;k++){seenTotal[k+2u]=min(atomicExchange(&looseCount[k],0u),looseFirst(k+1u)-looseFirst(k));seenTotal[k+25u]=max(1u,seenTotal[k+2u]);}
 // The list is in original row and axis order, including the
 // narrow glass edges. Reserve as much room as all three faces used.
 seenTotal[38]=min(shelved(${rowShelves}u,${shelves}u),${paneRoom}u);seenTotal[37]=max(1u,seenTotal[38]);
 seenTotal[24]=max(1u,seenTotal[0]);seenTotal[29]=max(1u,seenTotal[2]+cityFxSight[5]);
}
fn listFaces(lane:u32){
 let list=cellsListed();let last=cellsFound(list)*4u;
 for(var n=lane;n<last;n+=${lanes}u){listEight(n,list);}
}
fn listEight(n:u32,list:u32){
 let entry=nthCell(list,n/4u);
 let i=sightWord(entry,n);
 var bits=seenBits[i];
 if(bits==0u){return;}
 let eight=entry*4u+(n&3u);
 let which=u32(watcher[1].w);
 var at=seenGroups[${placed}u+i/128u]+cellPrefix(i)+select(0u,seenTotal[4u+4u*which],which>0u);
 while(bits!=0u){
  let b=firstTrailingBit(bits);bits&=bits-1u;
  let face=((eight*8u+b/3u)<<2u)|(b%3u);
  if(which>0u){if(at<seenTotal[46]){mirrorFound[at]=face;}}else if(at<393216u){seenFaces[at]=face;}
  at++;
 }
}
// Four lists in one: grains of many faces, the ground and the chips of the
// bank near by, all that is drawn in a few faces, and sprays.
fn looseFirst(list:u32)->u32{return array<u32,5>(${[0,1,2,3,4].map(k=>parts.slice(0,k).reduce((a,b)=>a+b,0)+'u').join()})[list]*seenTotal[44];}
fn addLoose(list:u32,what:u32){
 let first=looseFirst(list);let at=first+atomicAdd(&looseCount[list],1u);
 if(at<looseFirst(list+1u)){looseList[at]=what;}
}
// Keep the grain and chip cutoffs in pixels. Reject small ones before
// projecting a depth rectangle and walking up to sixteen wall tiles.
fn pixelsAcross(mid:vec3f,half:vec3f,meters:f32,least:f32)->f32{
 let d=mid-watcher[0].xyz;let f=watcher[1].xyz;let x=watcher[2].xyz;let y=watcher[3].xyz;let g=watcher[5];
 let z=dot(d,f);let deep=dot(half,abs(f));let tall=watcher[0].w;
 if(z+deep<=.04||dot(mid,g.xyz)-g.w+dot(half,abs(g.xyz))<=0.||watcher[2].w==0.){return 0.;}
 let glass=watcher[4].xy;let scale=glass.y*.5/tall;
 let at=vec2f(dot(d,x),-dot(d,y));let wide=vec2f(dot(half,abs(x)),dot(half,abs(y)));
 if(any(abs(at)-wide>(z+deep)*tall*vec2f(glass.x/glass.y,1.))){return 0.;}
 let width=scale/max(.06,z)*meters;
 if(width<least){return 0.;}
 let near=z-deep;
 if(near>.06){
  // A mirror has no wall depth. Preserve hiddenByWalls' far limit.
  if(watcher[1].w>0.){return select(width,0.,near*.9995>1e9);}
  let a=at-wide;let b=at+wide;let far=z+deep;
  let lo=min(a/near,a/far)*scale+glass*.5;let hi=max(b/near,b/far)*scale+glass*.5;
  if(hiddenByWalls(lo,hi,near*.9995)){return 0.;}
 }
 return width;
}
fn pixelsOf(mid:vec3f,half:vec3f)->f32{return pixelsAcross(mid,half,1.,0.);}
// The middle and the half width of a box, where the piece that carries it
// stands.
fn posedBox(lo:vec3f,hi:vec3f,body:u32)->array<vec3f,2>{
 let mid=(lo+hi)*.5;let half=(hi-lo)*.5;
 if(body==0u){return array(mid,half);}
 let m=cityFxFrames[body];
 return array((m*vec4f(mid,1.)).xyz,
  vec3f(dot(abs(vec3f(m[0].x,m[1].x,m[2].x)),half),dot(abs(vec3f(m[0].y,m[1].y,m[2].y)),half),dot(abs(vec3f(m[0].z,m[1].z,m[2].z)),half)));
}
// The glass in view that no wall hides, 8 panes to a word. The screen of a
// car and the arch of the garden are bent off their stock (panes.js).
// Test the whole block first. A zero word means no safe bound. Survivors
// still use their own pose, their own wall test and their original bit.
fn windowBlockVisible(i:u32)->bool{
 let at=${directory}u+i*3u;
 let x=cityFxSight[at];if(x==0u){return true;}
 let pair=vec3u(x,cityFxSight[at+1u],cityFxSight[at+2u]);
 let lo=vec3f(pair&vec3u(65535u));let hi=vec3f(pair>>vec3u(16u));
 return pixelsOf((lo+hi-65536.)*.00625,(hi-lo)*.00625)>0.;
}
fn watchPanes(lane:u32){
 let last=select((cityFxSight[6]+7u)/8u,atomicLoad(&cellList[3])*4u,cityFxSight[11]!=0u);
 for(var n=lane;n<last;n+=${windowLanes}u){watchWindow(n);}
}
// A window is a box. A tall pane may be dozens of pixels across
// yet leave no samples on its two narrow returns. Under perspective,
// with the entire box ahead of the eye, the four corners bound each
// face exactly. Use the same facing rule as oceanPlate, including
// when the eye lies between two of the planes. Keep its neighbours
// on near-plane crossings, and keep every moving or deformed face.
fn glassFaces(lo:vec3f,hi:vec3f)->u32{
 let view=outlook(0u);let mid=.5*(lo+hi);let half=.5*(hi-lo);
 let c=view.o+view.x*mid.x+view.y*mid.y+view.z*mid.z;
 let r=spread(view,half);
 if(c.z-r.z<2.){return 7u;}
 let glass=watcher[4].xy;
 let plane=select(-half,half,view.eye>mid);
 var a=view.x;var b=view.y;var d=view.z;
 var lift=plane;var size=half;var bits=0u;
 for(var axis=0u;axis<3u;axis++){
  let q=c+a*lift.x;
  let u=b*size.y;let v=d*size.z;
  let z=vec4f(q.z-u.z-v.z,q.z+u.z-v.z,q.z-u.z+v.z,q.z+u.z+v.z);
  let x=vec4f(q.x-u.x-v.x,q.x+u.x-v.x,q.x-u.x+v.x,q.x+u.x+v.x)/z;
  let y=vec4f(q.y-u.y-v.y,q.y+u.y-v.y,q.y-u.y+v.y,q.y+u.y+v.y)/z;
  let start=vec2f(min(min(x.x,x.y),min(x.z,x.w))*.5+.5,.5-max(max(y.x,y.y),max(y.z,y.w))*.5)*glass;
  let end=vec2f(max(max(x.x,x.y),max(x.z,x.w))*.5+.5,.5-min(min(y.x,y.y),min(y.z,y.w))*.5)*glass;
  // The high guard also covers cancellation between the eye and
  // coordinates close to 400 m, which is largest at a short range.
  let near=min(min(z.x,z.y),min(z.z,z.w));
  let guard=.024+(.00027*max(glass.x,glass.y))/(near*watcher[0].w);
  if(all(end>=vec2f(-guard))&&all(start<=glass+guard)&&
     all(ceil(start-.5-guard)<=floor(end-.5+guard))){bits|=1u<<axis;}
  let t=a;a=b;b=d;d=t;lift=lift.yzx;size=size.yzx;
 }
 return bits;
}
fn watchWindow(n:u32){
 // Blocks may arrive in any order. Always write to the original slot so
 // tallySpans and listPanes preserve the order of overlapping glass.
 var i=n;
 if(cityFxSight[11]!=0u){
  let blockIndex=n>>2u;
  i=atomicLoad(&cellList[${windowSlots}u+blockIndex])*4u+(n&3u);
 }
 var bits=0u;
 for(var k=0u;k<8u;k++){
  let row=i*8u+k;
  if(row>=cityFxSight[6]){break;}
  let words=cityFxPanes[row];if(words.w==0u){continue;}
  let rake=words.w>>29u;let bent=(words.w&128u)!=0u||(rake>0u&&rake!=6u);
  let pad=select(.01,1.,bent);let ends=gridEnds(words.xyz);
  let box=posedBox(ends[0]-pad,ends[1]+pad,(words.w>>8u)&8191u);
  if(pixelsOf(box[0],box[1])==0.){continue;}
  let marks=words.w>>21u;let material=words.w&127u;
  var masks=7u;
  if(cityFxSight[11]!=0u&&rayShift[0].w>=0.&&(words.w&0x1fff80u)==0u&&
     (material==10u||material==47u)&&(marks==0u||((marks&255u)!=0u&&(marks&63u)!=63u))){
   masks=glassFaces(ends[0],ends[1]);
  }
  bits|=masks<<(k*3u);
 }
 seenBits[${paneBits}u+i]=bits;
}
// The list begins with how many there are.
fn listPanes(i:u32){
 if(i==0u){paneSeen[0]=seenTotal[38];}
 if(seenTotal[38]==0u){return;}
 var bits=seenBits[${paneBits}u+i];if(bits==0u){return;}
 var at=seenGroups[${placed+paneGroup}u+i/128u]+cellPrefix(${paneBits}u+i);
 while(bits!=0u&&at<${paneRoom}u){
  at++;paneSeen[at]=i*24u+firstTrailingBit(bits);bits&=bits-1u;
 }
}
// Where the plates of a lens begin.
fn skinFirst(which:u32)->u32{return select(0u,3u+which,which>0u)*seenTotal[45];}
// Whether the lens in hand sees a plate: it turns a face to the eye and holds
// the middle of a pixel. A cut stone is closed, so half of its plates look
// away, and from some way off most are finer than a pixel.
fn plateSeen(key:u32,view:Outlook)->bool{
 let p=plateAt(key);
 if(!plateTurns(p,vec4f(view.eye,1.))){return false;}
 var lo=vec2f(1e9);var hi=vec2f(-1e9);var near=1e9;var far=-1e9;var side=-1e9;
 for(var k=0;k<4;k++){
  let q=view.o+view.x*p[k].x+view.y*p[k].y+view.z*p[k].z;let at=q.xy/max(q.z,.06);
  lo=min(lo,at);hi=max(hi,at);near=min(near,q.z);far=max(far,q.z);side=max(side,q.w);
 }
 if(far<=.04||side<=0.){return false;}
 if(near<.06){return true;}
 let glass=watcher[4].xy;
 let minPx=vec2f(lo.x*.5+.5,.5-hi.y*.5)*glass;let maxPx=vec2f(hi.x*.5+.5,.5-lo.y*.5)*glass;
 return all(maxPx>=vec2f(0.))&&all(minPx<=glass)&&all(ceil(minPx-.508)<=floor(maxPx-.492));
}
// The eye's blocks come first in the table, those of the mirrors a room behind them.
// A lens has a list of its own, of plates.
fn pickSkins(i:u32){
 if(watcher[2].w==0.){return;}
 let which=u32(watcher[1].w);let mirrored=which>0u;let counts=skinTable[0];
 if(i>=select(counts.x,counts.y,mirrored)){return;}
 let row=2u*(1u+i+select(0u,counts.w,mirrored));
 let a=skinTable[row];let b=skinTable[row+1u];
 let box=posedBox(bitcast<vec3f>(a.xyz)-.004,bitcast<vec3f>(b.xyz)+.004,b.w&8191u);
 if(pixelsOf(box[0],box[1])==0.){return;}
 let view=outlook(b.w&8191u);let begin=a.w&0x3fffffu;
 var keys:array<u32,${block}>;var n=0u;
 for(var k=0u;k<=min(a.w>>22u,${block-1}u);k++){if(plateSeen(begin+k,view)){keys[n]=begin+k;n++;}}
 if(n==0u){return;}
 let first=skinFirst(which);let room=skinFirst(which+1u)-first;
 let at=atomicAdd(&looseCount[4],n);
 if(at+n>room){atomicMin(&looseCount[4],room);}
 for(var k=0u;k<n;k++){if(at+k<room){skinSeen[first+at+k]=keys[k];}}
}
// A grain under half a pixel wide is not drawn, one of eight pixels has
// all its faces.
fn pickGrains(i:u32){
 let batch=grainBlocks[i/128u];let k=i&127u;
 if(k>=(batch>>24u)){return;}
 let row=(batch&0xffffffu)+k;
 let g=grainOf(row);if(!g.live){return;}
 let reach=cityFxClasts[g.four+4u].x*g.scale;
 let wide=pixelsAcross(g.at,vec3f(reach+g.lift),reach,.25);
 if(wide==0.){return;}
 addLoose(select(2u,0u,wide>=4.),0x40000000u|row);
}
fn pickBank(i:u32){
 if(i>=cityFxSight[5]){return;}
 let k=cellOf(i);
 if(k.crest+k.base< -15.9){return;}
 let mid=vec3f((k.origin.x+.5)*.25,(k.crest+k.base)*.5,(k.origin.y+.5)*.25);
 let a=pixelsOf(mid,vec3f(.21,(k.crest-k.base)*.5+.16,.21));
 if(a>0.){addLoose(select(2u,1u,a>=40.),0x20000000u|i);}
 if(k.radius==0.){return;}
 let wide=pixelsAcross(vec3f(mid.x+k.offset.x,k.crest,mid.z+k.offset.y),vec3f(k.radius*1.7),k.radius,1.2);
 if(wide>0.){addLoose(select(2u,1u,wide>=4.),0x28000000u|i);}
}
fn pickLeaves(lane:u32){
 if(watcher[2].w==0.){return;}
 let n=u32(watcher[10].y);
 if(n==0u){pickFrond(lane);return;}
 // An abbreviated mirror list may not have visited all green bounds.
 // Keep its untested suffix intact. Mask the padding on the last block.
 let first=u32(watcher[10].x);let visible=atomicLoad(&cellList[4]);
 let end=(visible+(n+31u)/32u-first)*32u;
 for(var j=lane;j<end;j+=${lanes}u){
  let blockIndex=j>>5u;
  var place=first+blockIndex-visible;
  if(blockIndex<visible){place=u32(watcher[15u+blockIndex].x);}
  let i=(place<<5u)|(j&31u);
  if(i<n){pickFrond(i);}
 }
}
fn pickFrond(i:u32){
 let pack=cityFxGreen[i];
 if(pack.w==0u){return;}
 let ends=gridEnds(pack.xyz);let box=posedBox(ends[0],ends[1],(pack.w>>8u)&8191u);
 let scale=pixelsOf(box[0],box[1]+.45);
 if(scale==0.){return;}
 // A distant mirror needs only a sample of this shoot's growth.
 let count=shootCount(pack.w);
 if(watcher[1].w>0.){
  let few=min(count,u32(clamp(scale*scale*.16,1.,10.)));
  let at=seenTotal[7]+atomicAdd(&looseCount[3],few);
  for(var k=0u;k<few;k++){if(at+k<seenTotal[47]){mirrorSprays[at+k]=(few<<20u)|(i*10u+k);}}
  return;
 }
 // Reserve the visible sprays together, keeping each old face key.
 let start=looseFirst(3u)+atomicAdd(&looseCount[3],count);
 let end=looseFirst(4u);
 for(var k=0u;k<count;k++){if(start+k<end){looseList[start+k]=i*10u+k;}}
}
`;
