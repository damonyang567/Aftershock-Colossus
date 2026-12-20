// Outbreak props.js, gale.js and energyView.js, in model millimetres.
// Zero 3 mm above the crown. The two rear inserts and the front bead
// need to project onto a single line below that zero. Only Dusk's sights
// ride the slide. The Gale and Comet sets are cast into the receiver.
function irons(joint,crown,z,bead,rear,rearZ){
 const y=crown+3,rake=Math.atan((bead-rear)/(rearZ-z));
 // Perpendicular distance from zero to the line through the inserts.
 return {joint,y,z,rake,offset:(y-bead)*Math.cos(rake)};
}
const dusk=irons(1,83.5,-230,78,74,-17.2);
const gale=irons(0,79,-244,76,73,-9);
const comet=irons(0,90.5,-269,87,84,-14);
export function ironSight(pattern){
 return !pattern?dusk:pattern.energy==='comet'?comet:gale;
}

// Paint the pin, keyline and glow in the existing HUD disc. A pale inner
// rim cuts through rain and a dark outer edge survives a lightning flash.
// Leave a clear gap between the pin and ring for the target underneath.
const optic='#ffffed 0 1.25px,#ffdf83 1.55px,#1c0505 1.95px 2.6px,transparent 3px 49%,#210504cb 55%,#ff5016 61%,#ffd181 68% 71%,#ff5216ed 76%,#160405d9 83%,transparent 93%';
const brightOptic='#fff 0 1.45px,#fff2a3 1.7px,#0e0204 2px 2.75px,transparent 3px 49%,#100205ed 54%,#ff5317 60%,#fff3b2 66% 72%,#ff7725 77%,#110305ed 84%,#ff481438 91%,transparent 100%';
const post='#fffef1 0 44%,#ffe499 49%,#0d0808 60% 84%,transparent 100%';
const brightPost='#fff 0 47%,#fff2a3 52%,#0b0204 62% 87%,transparent 100%';
export function sightPaint(iron,bright){
 return iron?(bright?brightPost:post):(bright?brightOptic:optic);
}

// Last Ride Out's original camera finish maps. Normal and roughness channels are
// numeric, the panorama is a colour image. Reuse the same four sheets for the
// two quality levels so changing profiles never invalidates a gun's bindings.
const sheet=()=>typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):null;
export const textures={
 obOpticCoarse:{source:sheet(),format:'rgba8unorm'},
 obOpticPores:{source:sheet(),format:'rgba8unorm'},
 obOpticPolish:{source:sheet(),format:'rgba8unorm'},
 obOpticProbe:{source:sheet()}
};
const assets={
 obOpticCoarse:[["value.2d65a7ef61b449a09a57685c5083a2d7b1d339eb0267e15fecd68d67cabd4389.webp",256,256,5470,3078425802],["value.0da8b8040880242b7bf3252e1ec3837334f8041d34094e91df362ddee2c8ef4a.jpg",1024,1024,743320,3837839455]],
 obOpticPores:[["value.d9de7bc5e7cb4c09d8c7b7dff8d90b60a72c8f58639f8dbb5cf15bf81a942685.webp",256,256,7014,2482229403],["value.b4e53bdc90e96ff08454c8c4fce836614379b4c85a67fe50ced511c611d92c69.jpg",1024,1024,834807,2360771844]],
 obOpticPolish:[["value.b2afe4e25be8f3f2f629b6c3bd0e0e5b555c87b9a175c8b47755d3cce1c77349.webp",256,256,5484,1681751006],["value.c17e92e3ab1847ed56cfa35f65cd885d0c1a023ea06cc88029a99899f606082e.jpg",1024,1024,422196,411653199]],
 obOpticProbe:[["value.6d65bbec5281fc81c3e60fc9b1e800b204bb68ff16c66c160c5a5953f741ba95.webp",768,384,25586,1042376808],["value.ca78a0b2ffdf1e51d089d2a1779b192992d8ea5a8b4db1bb1f124a87c314c212.jpg",2048,1024,460939,537319416]]
};
const work=Object.keys(assets).map(name=>({
 name,sheet:textures[name].source,level:0,pending:null,after:0,tries:0
}));
let active=false,warm=0,nextFull=0;
const now=()=>Date.now();
function retry(a,request){
 if(request!==a.pending)return;
 a.pending=null;
 a.after=now()+Math.min(60000,(a.level?3000:280)*2**Math.min(7,a.tries++));
}
async function read(a,r){
 try{
  const raw=await files.bytes('cdn/'+r.file[0]);
  if(a.pending!==r)return;
  const bytes=raw instanceof Uint8Array?raw:new Uint8Array(raw);
  if(bytes.byteLength!==r.file[3])throw Error('Incorrect optic sheet length');
  r.bytes=bytes;
 }catch{retry(a,r)}
}
async function decode(a,r){
 let image;
 try{
  const data=r.bytes;r.bytes=null;
  image=await createImageBitmap(new Blob([data],{type:r.level===2?'image/jpeg':'image/webp'}),
   {colorSpaceConversion:'none',premultiplyAlpha:'none'});
  if(a.pending!==r)return;
  if(image.width!==r.file[1]||image.height!==r.file[2])throw Error('Incorrect optic sheet size');
  r.image=image;image=null;
 }catch{retry(a,r)}finally{image?.close()}
}
function stage(a,r){
 const image=r.image,s=a.sheet;
 try{
  const pen=s.getContext('2d');
  if(!pen||pen.isContextLost?.())throw Error('Optic surface unavailable');
  if(s.width>image.width)s.width=image.width;
  if(s.height!==image.height)s.height=image.height;
  if(s.width!==image.width)s.width=image.width;
  pen.globalCompositeOperation='copy';
  pen.drawImage(image,0,0);
  if(pen.isContextLost?.())throw Error('Optic upload interrupted');
  a.level=r.level;a.pending=null;a.tries=a.after=0;
 }catch{
  if(a.level&&s.width!==assets[a.name][a.level-1][1])a.level=0;
  retry(a,r);
 }finally{image.close()}
}
// No network or bitmap work unless a Zombies camera actually requests it.
// Load Auto without blocking the rig. Verify at most 128 KiB or copy one
// image per frame, and never give optional Max detail priority over play.
export function prepareOptics(maximum=true){
 if(!work[0].sheet||typeof files==='undefined'||typeof createImageBitmap!=='function')return false;
 const t=now();
 if(!active){active=true;warm=t+2900;}
 let n=0,advanced=false;
 for(const a of work){
  const r=a.pending;
  if(!r)continue;
  if(t>r.until){r.image?.close();retry(a,r);continue}
  if(!advanced&&r.image){stage(a,r);advanced=true;continue}
  if(!advanced&&r.bytes){
   const end=Math.min(r.bytes.length,r.index+131072);
   let h=r.hash;
   for(let i=r.index;i<end;i++)h=Math.imul(h^r.bytes[i],16777619);
   r.index=end;r.hash=h>>>0;advanced=true;
   if(end===r.bytes.length){
    if(r.hash===r.file[4])decode(a,r);
    else retry(a,r);
   }
  }
  n++;
 }
 const ready=work.every(a=>a.level);
 if(ready&&(!maximum||n||t<warm||t<nextFull||typeof pointer!=='undefined'&&pointer?.touch))return true;
 if(ready&&typeof detail==='number'&&detail<.88){warm=t+1500;return true}
 for(const a of work){
  if(n>=(ready?1:2))break;
  if(a.pending||a.level!==(ready?1:0)||a.after>t)continue;
  const r={level:a.level+1,file:assets[a.name][a.level],until:t+(ready?18000:7000),hash:2166136261,index:0};
  a.pending=r;read(a,r);n++;
 }
 if(ready)nextFull=t+(n?560:1400);
 return ready;
}
export function releaseOptics(){
 if(!active)return;
 active=false;
 for(const a of work){
  a.pending?.image?.close();a.pending=null;
  a.tries=a.after=0;
 }
}
