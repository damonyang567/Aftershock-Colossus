import {U} from '../solid/runs.js';
import {pier} from '../solid/relay-grid.js';
// The switchboard is derived entirely from attached building material.
// The original slab owns the branch circuit. A moving slab can keep
// its fittings, but it can no longer supply its rooms or the riser.
// A repair, late join or replay sees the same circuits without timers.
const slots=12*pier.top;
export const wiringLength=4*(slots+1);
const x0=pier.cx-2*pier.bay,z0=pier.cz-1.5*pier.bay;
export function socket(index){
 const bay=index%12,level=Math.floor(index/12);
 const x=x0+(bay%4)*pier.bay+(bay===5?5.6125:3.875);
 const y=pier.pavement+pier.lobby+pier.rise*level-.2375;
 const z=z0+Math.floor(bay/4)*pier.bay+3.875;
 return [Math.round(x*U)+.5,Math.round(y*U)+.5,Math.round(z*U)+.5];
}
// A cut can leave thousands of runs in a slab. Test the fixed tap
// against their packed [lo,hi) bounds without expanding each fragment.
const taps=Array.from({length:slots},(_,i)=>socket(i));
function whole(word,point){
 const cell=point+32768;
 return (word&65535)<=cell&&cell<(word>>>16);
}
function refined(word,point,shift,bias){
 // Fine stock encodes its length minus one in eighths of a cell.
 const delta=point*8+bias-(word&((1<<shift)-1));
 return delta>=0&&delta<=(word>>>shift);
}
function connected(index,data){
 if(!data)return 0;
 const p=taps[index],x=p[0],y=p[1],z=p[2];
 for(let i=0;i<data.length;i+=4){
  if((data[i+3]&127)!==6)continue;
  const b=data[i+1];
  if(b<1073741824){
   if(refined(b,y,17,65536)&&refined(data[i],x,19,262144)&&refined(data[i+2],z,19,262144))return 1;
  }else if(whole(b,y)&&whole(data[i],x)&&whole(data[i+2],z))return 1;
 }
 return 0;
}
// Each tenant operates a group of bays. The booth and edit suites
// use tungsten practicals. The open floors have cooler fluorescents.
const floors=[
 '332343223332','000000001100','000020000030','323320113332',
 '111122111111','030200200032','000000000000','344420034444',
 '110110001111','332223232322','100010000010','111343111122',
 '332433333344'
];
const tubes=[[0,0,0],[1,.516,.196],[1,.774,.512],[.777,.948,1],[.462,.776,1]];
// One plug feeds the speakers and desk; the other is the programme
// path through the recorder. Only the attached original equipment can
// conduct. Detaching the desk or cutting the rack interrupts the signal.
function musicPath(data,side){
 if(!data)return 0;
 const material=side?56:35;
 for(let i=3;i<data.length;i+=4){
  const key=data[i];
  if((key>>>29)===4&&(key&127)===material)return 1;
 }
 return 0;
}
function mapLinks(map,links,limit){
 if(!links)return;
 for(let k=0;k<links.length;k+=2){
  const tag=links[k+1];
  if(tag>0&&tag<=limit)map[links[k]]=tag;
 }
}
export class Exchange{
 constructor(){
  this.radio=new Uint8Array(0);this.pairs=new Uint8Array(96);this.live=new Uint8Array(48);
  this.closed=new Uint8Array(slots);this.map=new Uint8Array(0);
  this.table=new Float32Array(wiringLength);this.dirty=this.fresh=true;
 }
 reset(book){
  const size=book?.ids?.length||0;
  if(size!==this.map.length){
   this.map=new Uint8Array(size);this.radio=new Uint8Array(size);
  }else{this.map.fill(0);this.radio.fill(0);}
  mapLinks(this.map,book?.lighting,slots);
  mapLinks(this.radio,book?.radio,this.pairs.length);
  this.live.fill(0);this.pairs.fill(0);
  this.closed.fill(0);this.dirty=this.fresh=true;
 }
 update(id,data){
  const tag=this.radio[id];
  if(tag){
   const feed=musicPath(data,(tag-1)&1);
   if(this.pairs[tag-1]!==feed){this.pairs[tag-1]=feed;this.dirty=true;}
   return;
  }
  const link=this.map[id];if(!link)return;
  const j=link-1,live=connected(j,data);
  if(this.closed[j]===live)return;
  this.closed[j]=live;this.dirty=true;
 }
 flush(){
  if(!this.dirty)return false;
  const out=this.table;
  let supply=1,changed=this.fresh;
  this.dirty=this.fresh=false;
  for(let l=0;l<pier.top;l++){
   supply&=this.closed[l*12+5];
   for(let j=0;j<12;j++){
    const i=l*12+j,t=4*i;
    const kind=floors[l].charCodeAt(j)-48,on=kind&&this.closed[i]&&supply;
    if(+(out[t+3]>0)===on)continue;
    changed=true;
    const rgb=tubes[kind],gain=on ? .65+(Math.imul(i+2,1873)%79)/140 : 0;
    out[t]=rgb[0]*gain;out[t+1]=rgb[1]*gain;out[t+2]=rgb[2]*gain;
    out[t+3]=gain;
   }
  }
  const end=slots*4;
  if(out[end]!==supply){out[end]=supply;changed=true;}
  // Two exactly representable 24-bit words fill the free lanes
  // beside the tower beacon. No new GPU slot is required.
  let low=0,high=0;
  for(let k=0;k<48;k++){
   // Studio 1 starts above the lobby. Its ceiling is slab 1, the
   // same bank used by studioLight for the desk and ON AIR lens.
   const bay=12*(1+(k>>2))+8+(k&3);
   const alive=this.pairs[2*k]&this.pairs[2*k+1]&+(out[4*bay+3]>0);
   this.live[k]=alive;
   if(k<24)low|=alive<<k;else high|=alive<<(k-24);
  }
  // A second broken plug or an edit above a severed riser need not
  // upload the entire tower again. Always publish the first snapshot.
  if(out[end+1]!==low||out[end+2]!==high){
   out[end+1]=low;out[end+2]=high;changed=true;
  }
  return changed;
 }
}
