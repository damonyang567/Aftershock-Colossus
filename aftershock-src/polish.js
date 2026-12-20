import {forecastWork} from './solid/forecast.js';
import {slateSkin,joinSlate} from './solid/slate.js';
import {streetSkin} from './solid/streetshell.js';
import {fitDial} from './solid/clockwork.js';
// Extracting a skin never stalls the mechanics thread. This worker
// owns one immutable patch at a time, including its original body id.
import {predictedCut} from './solid/fuse.js';
import {cutStone} from './solid/mineral.js';
import {contour,ContourMemory} from './solid/surface.js';
import {decodeRun} from './solid/runs.js';
import {daylight} from './daylight.js';
import {thin,blocks} from './thin.js';
const memory=new ContourMemory();
function wrap(raw){
 const material=new Uint8Array(64);let any=false;
 for(let i=0;i<raw.length;i+=4){
  if(raw[i+1]<1073741824&&cutStone(raw[i+3])){material[raw[i+3]&127]=1;any=true;}
 }
 if(!any)return null;
 // The sender transferred a private copy of the spans. Compact the
 // fitted runs into its consumed prefix. Together the remaining stock
 // and shadow casters can occupy at most one more copy of the input.
 function fitted(word){
  const m=word&127;
  return material[m]&&(!(word&128)||m===7||m===25||m===26);
 }
 let size=0;
 for(let i=3;i<raw.length;i+=4)if(fitted(raw[i]))size+=4;
 if(!size||size>360000)return null;
 const other=new Uint32Array(raw.length-size),shade=new Uint32Array(size);
 let count=0,residue=0,casters=0,whole=0,held=0;
 const lo=[32768,32768,32768],hi=[-32768,-32768,-32768];
 for(let i=0;i<raw.length;i+=4){
  if(!fitted(raw[i+3])){
   for(let j=0;j<4;j++)other[residue++]=raw[i+j];continue;
  }
  const a=decodeRun(raw,i);
  const x=a[3]-a[0],y=a[4]-a[1],z=a[5]-a[2];
  for(let k=0;k<3;k++){if(a[k]<lo[k])lo[k]=a[k];if(a[k+3]>hi[k])hi[k]=a[k+3];}
  whole+=x*y*z;
  // The airflow and light maps already reject anything below
  // 0.0113 and 0.014 m² respectively. Preserve every possible blocker.
  if(Math.max(x*y,x*z,y*z)>=62){held+=x*y*z;for(let j=0;j<4;j++)shade[casters++]=raw[i+j];}
  for(let j=0;j<4;j++)raw[count++]=raw[i+j];
 }
 const draw=contour(raw.subarray(0,count),3,null,memory);
 if(!draw)return null;
 // The sun draws the blockers where they are all but the whole of it.
 return {...draw,other,shade:casters===size?shade:shade.slice(0,casters),solid:held>=.97*whole,lo,hi};
}
const boxed=skin=>({...skin,blocks:blocks(skin.points,skin.quads)});
let light=null;
self.onmessage=e=>{
 if(e.data.light){
  const reply=(light??=daylight())(e.data);
  postMessage(reply,[reply.air,reply.lamps].filter(Boolean).map(p=>p.words.buffer));return;
 }
 if(e.data.forecast){
  const {forecast,generation}=e.data;
  const reply=(result,partial=false)=>{
   const transfer=result?result.keep.pages.concat(result.cut.pages).map(p=>p.buffer):[];
   postMessage({forecast,generation,jobs:true,result,partial},transfer);
  };
  reply(e.data.extra?forecastWork(e.data,q=>reply(q,true)):predictedCut(e.data));return;
 }
 if(e.data.reaches){
  const {seq,points,quads,reaches}=e.data,levels=thin(points,quads,reaches).map(boxed);
  postMessage({seq,levels},levels.flatMap(l=>[l.points.buffer,l.quads.buffer,l.blocks.buffer]));return;
 }
 const {seq,raw,roof,curb,dial}=e.data;
 const slope=dial?fitDial(raw,dial):roof?slateSkin(raw,roof,true):curb&&streetSkin(raw,curb,true);
 const fitted=slope?joinSlate(wrap(slope.other),slope):wrap(raw),patch=fitted&&boxed(fitted);
 const transfer=patch?[patch.points.buffer,patch.quads.buffer,patch.blocks.buffer,patch.other.buffer,patch.shade.buffer]:[];
 postMessage({seq,patch},transfer);
};
// Said each time this file begins: it has no city then.
postMessage({start:true});
