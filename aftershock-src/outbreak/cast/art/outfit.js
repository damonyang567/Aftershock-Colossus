import {textures as strain} from './strain.js';

// Score hot seams into the green relief of the existing plate before
// upload. The old Outbreak patina supplies the char and chips. Wider,
// branching faults survive filtering even on the small leg pieces.
function scoreChar(plate){
 const n=plate.size[0],ink=plate.source;
 const tau=Math.PI*2;
 for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
  const u=x*tau/n,v=y*tau/n;
  const grit=ink[k]/255-.75;
  const vein=3*u+.87*Math.sin(3*v)+.48*Math.cos(4*u-2*v)+.21*Math.sin(9*v+3*u)+.48*grit;
  const seam=Math.abs(Math.sin(vein)+.46*Math.cos(4*v+Math.sin(3*u)));
  const split=Math.abs(Math.sin(3*v+.71*Math.sin(5*u+v)+.8*grit));
  const fault=Math.min(seam,split*1.65+.075+.1*Math.sin(vein));
  const edge=Math.min(1,Math.max(0,(fault-.045)*3.5));
  ink[k+1]=Math.round(ink[k]*(.855+.145*edge));
 }
}
scoreChar(strain.strainPlate);

// Last Light v3, portraits.js. Centre of the principal tear on each study,
// in the original 627 px tile. Register the street cut about its eye line.
const tears=[[443,358,330.5,262.5],[213,395,323.5,280],[206,371,331.5,244],[411,453,330,256]];
const linearDye=hex=>[16,8,0].map(shift=>((hex>>shift&255)/255)**2.16);
const char=linearDye(0x41323a),soot=linearDye(0x1b1922);
// Outbreak costume.js: jersey, work shirt, checked flannel, rib knit.
// The street shader indexes an atlas with floor(dot(dye,[32,32,8])) +
// the face number. Centre each dye in the desired bin *once*, so a pale
// shirt doesn't turn into a second brown sweater on a different face.
const streetDyes=[
 [0x73a8c3,0x529890,0xe1dfc9,0xd99348],
 [0x306bb0,0x518371,0xab7033,0xadc5db],
 [0x587676,0xc73526,0xc38049,0x334763],
 [0x268478,0x597db1,0xb3432c,0x978bac]
].map((row,panel)=>row.map(hex=>{
 const [r,g,b]=linearDye(hex),light=32*(r+g)+8*b;
 return [0,1,2,3].map(face=>{
  const bin=panel-face+.5;
  const gain=(bin+4*Math.round((light-bin)/4))/light;
  return [r*gain,g*gain,b*gain];
 });
}));
const workPants=[0x344969,0x776245,0x293242,0x505961,
 0x433a35,0x202a3a,0x706451,0x566b83].map(linearDye);

// Desktop and loading use the same twelve-joint suit. Old stains occupy
// the oldest decal slots so the player's shots always take precedence.
export function weatherStreet(g){
 const e=g.current;
 if(!g.palette||!(e?.hp>0)||g.dead||g.sink)return;
 if(g.kind===5){
  // Don't stamp the old human cheek and sleeve wounds onto a hound.
  if(!g.charred){
   g.palette.set(char);g.palette.set(soot,4);g.palette.set(soot,8);
   g.charred=true;
  }
  return;
 }
 // advanceActor refreshes the visual damage channel each frame. Start
 // with old, dried speckling and leave room for every subsequent hit.
 // Derive from the snapshot so replaying a bank cannot darken it again.
 if(g.kind<2&&!e.standHeavy)g.wound=1-(.81-.24*(g.style??.5))*Math.min(1,e.hp/(e.maxHp||e.hp));
 if(g.contacts)return;
 const seed=Math.imul(g.id|0,0x45d9f3b)>>>0;
 if(g.kind<2&&!e.standHeavy){
  // Rotate the bolt between groups of four arrivals. Wash, trousers
  // and the side of the abrasion use independent bits of the fit.
  const index=(g.id-1)>>>0,panel=(index+(index>>>2))&3;
  const fit=Math.imul(seed^(seed>>>15),0x27d4eb2d)>>>0;
  if(!g.kind)g.palette.set(streetDyes[panel][fit>>>12&3][g.face&3]);
  g.palette.set(workPants[fit>>>29],4);
 }
 const [x,y,cx,cy]=tears[g.face&3];
 const side=g.style>.5?-1:1;
 const cheek=(Math.sign(x-cx)*.038+(x-cx)*.000225)*side;
 const down=.086-(y-cy)*.00029;
 const marks=g.contacts=[];
 // Let the actor's own face show through. Only the edge of the old
 // wound intersects the cheek, well clear of the cornea and teeth.
 marks.push({key:1,x:cheek,y:down,z:.096,at:-1});
 const hand=seed&256?1:-1;
 const wear=seed>>>21&3,shift=(seed>>>10&255)/255;
 // Rest metres on the street cut. Clip the fan against the clavicle,
 // side seam, knuckles or elbow so the ragged tips straddle a fold.
 if(!wear)marks.push({key:0,x:hand*(.048+.047*shift),y:.475,z:.163,at:-1});
 else if(wear===1)marks.push({key:0,x:hand*.128,y:.16+.18*shift,z:.131,at:-1});
 else if(wear===2)marks.push({key:hand<0?9:11,x:hand*.026,y:-.27-.084*shift,z:.059,at:-1});
 else marks.push({key:hand<0?8:10,x:hand*.037,y:-.087-.15*shift,z:.078,at:-1});
}

// wearHead already peels a signed row off portraitFit.w before fitting
// the face. At -4..3 even the low 1/256 hair dye bits survive a Float32.
function feverRow(a){
 const g=a.source;
 if(a.dead||a.ragdoll||g.dead||g.sink||!(g.current?.hp>0)||g.current.falling===2)return 0;
 if(a.boss){
  const call=a.boss.signal?.command;
  return call==='walk'||call==='jump'?-4:-3;
 }
 return g.kind===4?-2:g.kind===3?-1:g.kind===2?3:g.kind===1?2:1;
}

// The animator emits a shirt callback just before the head, hands and
// mantle, or at the root of a burnt runner. Finish only the rows between
// callbacks. A culled neighbour, a death burst or a change of cut cannot
// shift another actor's eyes onto the wrong face.
export function fitOutbreak(rows){
 const first=new Uint16Array(rows.length);
 const skinRows=[4,5,8,9,12,13,14,15,16,17];
 let previous=null;
 function begin(){first.fill(0);previous=null;}
 function finish(){
  const a=previous;
  if(!a)return;
  previous=null;
  const code=feverRow(a);
  for(let i=44;i<52;i++){
   const row=rows[i],fit=row.geometry.attributes.portraitFit;
   for(let j=first[i];j<row.count;j++)fit.setW(j,fit.getW(j)+16384*code);
   first[i]=row.count;
  }
  const pale=a.kind==='crawler',green=a.kind==='bloater';
  for(const i of skinRows){
   const row=rows[i];
   if(pale||green){
    const {array,stride}=row.instanceMatrix.data;
    for(let j=first[i];j<row.count;j++){
     const k=j*stride+16;
     array[k]*=pale?1.16:.85;
     array[k+1]*=pale?1.46:1.27;
     array[k+2]*=pale?1.64:.69;
    }
   }
   first[i]=row.count;
  }
  if(green&&code){
   const calm=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
   const breath=calm?0:.092+.082*Math.sin(a.phase*1.48);
   for(let i=58;i<=59;i++){
    const row=rows[i],{array,stride}=row.instanceMatrix.data;
    for(let j=first[i];j<row.count;j++){
     const k=j*stride+17;
     array[k]+=breath*(1-array[k]);
    }
   }
  }
 }
 function start(a){
  finish();
  previous=a;
  if(a.kind==='bloater'){first[58]=rows[58].count;first[59]=rows[59].count;}
 }
 return {begin,start,finish};
}

// Last Ride Out's original Auto and Max artwork. Only the three woven
// colour photographs are sRGB. Pigment, transfer and relief data stay linear.
// Tiny initial sheets keep the normal demolition modes independent of the
// photo archive. A sheet keeps its identity through every upgrade and retry.
function photo(w=1,h=1){
 return typeof OffscreenCanvas==="function"?new OffscreenCanvas(w,h):null;
}
export const maps={
 castFiber:{source:photo(256,1024),cell:[256,256]},

 castInfected:{source:photo(),format:"rgba8unorm"},
 castMakeup:{source:photo(),format:"rgba8unorm"},castMakeupMask:{source:photo(),format:"rgba8unorm"},
 castUnderstudy:{source:photo(),format:"rgba8unorm"},castUnderstudyMask:{source:photo(),format:"rgba8unorm"},
 castKnit:{source:photo(),format:"rgba8unorm"},castKnitMask:{source:photo(),format:"rgba8unorm"},
 castWardrobe:{source:photo()},
 castWardrobepbr:{source:photo(),format:"rgba8unorm"},
 castSelvedge:{source:photo()},
 castSelvedgepbr:{source:photo(),format:"rgba8unorm"},
 castBuckskin:{source:photo()},
 castBuckskinpbr:{source:photo(),format:"rgba8unorm"},
 castStage:{source:photo(),format:"rgba8unorm"},
};
const bundlePath="cdn/value.b5b4caeafa33eb1d5866732289630e96010005fea3c7c9df2aff4367c699aade.zip";
const photos=[
 ["castInfected",["value.781438b9145d3f5c604a0340098e65cc47ca5badc935247c1909fd9f9bf2e71f.webp",640,640,60524,1318182443,"image/webp",43],["value.a5b2caae683c1f8b1e3d216952b8adbd55a65b2177abaac8a363780b864ce62d.png",1254,1254,2465132,4110496815,"image/png"]],
 ["castMakeup",["value.783243c20513ace8a2ecc3effdf7d3de5b83f2547be5cdb5781020729a03fec6.webp",512,512,402724,4287837374,"image/webp",60608],["value.e6577463cfec8d74600735afdba25ec18f586d0f8be27581d083c3326b0a3e53.png",1254,1254,3037977,2245244969,"image/png"]],
 ["castUnderstudy",["value.681486b3141b7970ae4c1b17eef8ddb180543f711fa100a2bcc8dbbe126a3dc5.webp",800,512,441232,3574287927,"image/webp",463377],["value.3ab74de1e29663b9314235999fef76d2c7229e4249b9edc7a1e71d6b05220e5a.png",1600,1024,2515303,1033978698,"image/png"]],
 ["castKnit",["value.91efabe059725714b2579e2ac04997d5684d58263525af2bf6211e9d69fc1446.webp",384,384,247184,4022495754,"image/webp",904648],["value.468103f30fd2a0107da7d7c202e7736e4d5789f2c407e4a4e3842e7d62897e79.png",1024,1024,2388150,3828643683,"image/png"]],
 ["castWardrobe",["value.6a94232c9859a30d644f16a15c047c445fcbbe6f7f8b7bab37efaa666aa9e251.webp",640,320,42330,69000904,"image/webp",1151875],["value.ac69fe1847375ce68721d7e32d6c218af7fce2160e3b152cdcd15ce9d41d9a59.jpg",2508,1254,1169484,2613411230,"image/jpeg"]],
 ["castWardrobepbr",["value.27b07fcb36d843cbd205649e6c71d52a89935f083cd8062ba0f08fd37e72b878.webp",512,256,30630,1277858493,"image/webp",1194251],["value.6f663c44f8a0f1db61453e09486f6561cecce42749ffaaab181c2ee57c6781c4.jpg",2508,1254,1080549,4284569473,"image/jpeg"]],
 ["castSelvedge",["value.1cc2242831c976ac3a4d62a1bae569b012a72ed9bcb886c7244fabfa2c48d5dd.webp",480,384,12700,2318154098,"image/webp",1224924],["value.fedeb020ca80f89310476d725cfc86003f86c0ac3ece8f986c7905ffedd3bc92.jpg",1280,1024,361904,1956232807,"image/jpeg"]],
 ["castSelvedgepbr",["value.d655d075d7f87a3f72cf943939ed58c814dbfac9a2c3aeb13d66a071d71860c0.webp",480,384,3412,3053488758,"image/webp",1237670],["value.99a9801b26f2f6c9b66104123834bf53245ae15889b426460a4cbc8a8dda8b6c.jpg",1280,1024,130120,1034558460,"image/jpeg"]],
 ["castBuckskin",["value.ef6a3a85ae3e55cc9c32af6434007044c3b3c40b271587507c092487b97ba1bb.webp",256,213,10882,1843657805,"image/webp",1241125],["value.307223494d5a80ade3670992a3df80bdfd2a9294dac0ea6621e62e7104148663.jpg",768,640,158088,474441827,"image/jpeg"]],
 ["castBuckskinpbr",["value.6107ab1a526867572223ed96e874591cc0fee9887f5a593c50de303ead63b2f8.webp",256,213,12938,803365672,"image/webp",1252053],["value.605dc4480b363844561f3b00774d4bd1df917b219c3aef9e2e5364c3381e031b.jpg",768,640,304093,777101565,"image/jpeg"]],
 ["castStage",["value.dfa5cedc077362827e3911a1ea7b4a6dd30cbc5806803078d7839b93860199ed.webp",170,256,29206,1408349195,"image/webp",1265032],["value.2b8fee3cd60eb3b51ddc5370383cd51cfb17fbeac25455dba2b6a51c510b095a.webp",512,768,110130,1212500507,"image/webp"]],
 ["castFiber",["value.47ba21cbe2ad897f77b7f69be511687ec70d6106c736180a09496d7848536956.webp",256,256,179776,3556887832,"image/webp"],null]
];
function checkPhotoBrush(pen){
 if(!pen||("isContextLost" in pen&&pen.isContextLost?.()===true))throw Error("Photograph unavailable");
 return pen;
}
function photoBrush(surface){return checkPhotoBrush(surface.getContext("2d"))}
function paint(surface,image,y,w,h,ready){
 if(surface.width!==w||surface.height!==h){
  // Shrink first so a change of aspect ratio never allocates the larger
  // profile's width along with the other profile's height.
  if(surface.width>w)surface.width=w;
  if(surface.height!==h)surface.height=h;
  if(surface.width!==w)surface.width=w;
 }
 if(surface.width!==w||surface.height!==h)throw Error("Photograph has no space");
 const pen=ready?checkPhotoBrush(ready):photoBrush(surface);
 pen.globalCompositeOperation="copy";
 pen.drawImage(image,0,y,w,h,0,0,w,h);
 checkPhotoBrush(pen);
}

function copyFiberField(sheet,image){
 const pen=sheet.getContext("2d",{willReadFrequently:true});
 pen.drawImage(image,0,0);
 const src=pen.getImageData(0,0,256,256).data;
 const plane=pen.createImageData(256,256);
 const out=plane.data;
 for(let c=0;c<4;c++){
  for(let i=0;i<65536;i++){
   const j=c===3?4*(((i+37)&255)+(((i>>8)+17)&255)*256)+2:4*i+c;
   out[i*4+3]=src[j];
  }
  pen.putImageData(plane,0,256*c);
 }
 checkTransfer(pen);
}
// A lost 2D surface can silently ignore a copy and return a blank read.
// Keep that source in the checked delivery queue until a whole copy lands.
function checkTransfer(pen){
 if("isContextLost" in pen&&pen.isContextLost?.()===true)throw Error("Image surface interrupted");
}
// A request belongs to a generation, so late replies from a retired room
// cannot replace images in the next one. Never hide a working set because an
// optional high-resolution download failed.
const slots=photos.map(([name,small,full])=>({name,small,full,
 color:maps[name].source,mask:maps[name+'Mask']?.source,
 level:0,request:null,ready:null,tries:0,after:0}));
// The direct desktop draw uses the same base bundle. Only upgrade the
// six photographs it can sample. Fiber has no larger version.
const closeups=slots.filter(s=>["castInfected","castUnderstudy","castKnit",
 "castWardrobe","castSelvedge","castBuckskin"].includes(s.name));
const fleet=slots.length;
let count=0,packet=null,opening=null,active=false,warm=0,nextLarge=0,aloneAt=0;
function now(){return performance.now()}
function bytes(raw){return raw instanceof Uint8Array?raw:new Uint8Array(raw)}
function check(bytes,n,hash){
 if(bytes.length!==n)throw Error('Truncated portrait');
 let h=2166136261;
 for(let i=0;i<n;i++)h=Math.imul(h^bytes[i],16777619);
 if((h>>>0)!==hash)throw Error('Damaged portrait');
}
async function open(token){
 try{
  const raw=bytes(await files.bytes(bundlePath));
  if(opening!==token)return;
  check(raw,1294912,608961299);
  packet=raw;
 }catch{
  if(opening===token)aloneAt=0;
 }
}
function retry(slot,large){
 slot.request=null;
 const delay=(large?4000:200)*2**Math.min(5,slot.tries++);
 slot.after=now()+Math.min(60000,delay);
}
async function read(slot,large,token){
 const [file,w,h,n,hash,mime,start]=large?slot.full:slot.small;
 let image=null;
 try{
  const source=!large&&packet&&start!==undefined?
   packet.subarray(start,start+n):bytes(await files.bytes('cdn/'+file));
  if(slot.request!==token)return;
  check(source,n,hash);
  image=await createImageBitmap(new Blob([source],{type:mime}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  if(slot.request!==token)return;
  if(image.width!==w||image.height!==h*(slot.mask?2:1))throw Error('Wrong portrait size');
  slot.ready={image,large,w,h};image=null;
  slot.request=null;
 }catch{
  if(slot.request===token)retry(slot,large);
 }finally{if(image)image.close()}
}
function publish(slot){
 const {image,large,w,h}=slot.ready;
 try{
  // Check both drawing surfaces before replacing a single texel.
  const color=photoBrush(slot.color),mask=slot.mask&&photoBrush(slot.mask);
  if(slot.name==='castFiber')copyFiberField(slot.color,image);
  else{
   paint(slot.color,image,0,w,h,color);
   if(mask)paint(slot.mask,image,h,w,h,mask);
  }
  if(!slot.level)count++;
  slot.level=large?2:1;
  slot.tries=slot.after=0;
 }catch{
  // A failed resize may have changed the source dimensions already.
  // Restore that one image from the small set while the others stay put.
  if(slot.level&&slot.color.width!==slot.small[1]){slot.level=0;count--;aloneAt=0;}
  retry(slot,large&&slot.level>0);
 }finally{image.close();slot.ready=null}
}
// Request the base bundle immediately in Zombies. Stage at most one image
// a frame. The first playable cast never waits on the larger photographs.
export function prepareArt(maximum=true,direct=false){
 if(!maps.castFiber.source)return false;
 const t=now();
 if(!active){
  active=true;warm=t+2300;
  if(count<fleet){aloneAt=t+1800;open(opening={});}
 }
 let busy=0,pending=null;
 for(const s of slots){
  if(s.request&&t>s.request.until)retry(s,s.level>0);
  if(s.request||s.ready)busy++;
  if(s.ready&&!pending)pending=s;
 }
 if(pending){publish(pending);busy--;}
 if(count===fleet){
  packet=opening=null;
  if(!maximum||busy||t<warm||t<nextLarge||typeof pointer!=='undefined'&&pointer.touch)return true;
  if(typeof detail==='number'&&detail<.9){warm=t+1500;return true;}
  const s=(direct?closeups:slots).find(q=>q.level===1&&q.full&&q.after<=t);
  if(s){nextLarge=t+390;read(s,true,s.request={until:t+20000});}
  else nextLarge=t+1700;
  return true;
 }
 for(const s of slots){
  if(busy>=3)break;
  if(s.level||s.request||s.ready||t<s.after||!packet&&t<aloneAt&&s.name!=='castFiber')continue;
  read(s,false,s.request={until:t+9000});busy++;
 }
 return false;
}
export function releaseArt(){
 if(!active)return;
 active=false;opening=packet=null;
 for(const s of slots){
  s.request=null;
  if(s.ready){s.ready.image.close();s.ready=null;}
  s.after=s.tries=0;
 }
}
// Rewinding a snapshot or starting another wave keeps a loaded wardrobe.
// On an actual exit, return the large photographic surfaces to their cold
// sizes. The 256 x 256 array cells stay valid at all times.
export function retireArt(){
 releaseArt();
 for(const slot of slots){
  if(slot.name==='castFiber')continue;
  if(slot.level){slot.level=0;count--;}
  for(const sheet of [slot.color,slot.mask])if(sheet){
   try{
    if(sheet.width>1)sheet.width=1;
    if(sheet.height>1)sheet.height=1;
   }catch{}
  }
 }
 nextLarge=0;
}
