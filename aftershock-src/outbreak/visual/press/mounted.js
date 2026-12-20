// The ten Gale shapes use the prize atlas. This table adds the wall,
// garage and two starter models with their original triangle order.
import {offerFor} from "../parcel/offerAtlas.js";
import {decode,expandInto} from "../cases/model.js";
import {barrels} from "./barrels.js";
import {ammunition} from "./ammunition.js";
const loads=[
 {
  "name": "ZIPLINE",
  "short": false,
  "start": 0,
  "count": 37800
 },
 {
  "name": "QUARRY",
  "short": true,
  "start": 37800,
  "count": 21096
 },
 {
  "name": "SUNSPOT",
  "short": true,
  "start": 58896,
  "count": 55308
 },
 {
  "name": "RIVET SUN",
  "short": false,
  "start": 114204,
  "count": 36288
 },
 {
  "name": "EMBER",
  "short": false,
  "start": 150492,
  "count": 127416
 },
 {
  "name": "DUSK",
  "short": true,
  "start": 277908,
  "count": 71424
 },
 {
  "name": "ZIPLINE",
  "short": false,
  "start": 349332,
  "count": 24552
 },
 {
  "name": "QUARRY",
  "short": true,
  "start": 373884,
  "count": 11064
 },
 {
  "name": "SUNSPOT",
  "short": true,
  "start": 384948,
  "count": 28836
 },
 {
  "name": "RIVET SUN",
  "short": false,
  "start": 413784,
  "count": 23064
 },
 {
  "name": "EMBER",
  "short": false,
  "start": 436848,
  "count": 76944
 },
 {
  "name": "DUSK",
  "short": true,
  "start": 513792,
  "count": 47928
 }
];
import {crewTools} from '../../../games/crewTools.js';
const launcher={prize:2,shape:{start:0,count:1332}};
function mountRocket(data){
 const colors={11:[.036,.048,.041],29:[.086,.087,.075],36:[.021,.028,.021],37:[.114,.122,.086],
  59:[.198,.231,.096],76:[.722,.523,.071],98:[.062,.072,.069],97:[.54,.64,.59],99:[.42,.39,.289]};
 // The original press stores weapon fittings in millimetres.
 let j=0;
 crewTools({vertex(x,y,z,ink,joint,u,v,w){
  data[j++]=(.6*x-.229)*1000;data[j++]=(1.8*y-1.415)*1000;data[j++]=(.6*z+.32)*1000;
  data[j++]=u;data[j++]=v;data[j++]=w;
  const paint=colors[Math.round(ink)]||colors[37];data[j++]=paint[0];data[j++]=paint[1];data[j++]=paint[2];
 }},1,0);
}
let art;
export function loadAtlas(){
 if(art)return art;
 art=new Uint8Array(1475056+launcher.shape.count*36);
 mountRocket(new Float32Array(art.buffer,1475056));
 const scratch=new Uint8Array(621708);
 for(const [count,stride,offset,source] of [...barrels,...ammunition]){
  expandInto(count,decode(source),stride,art,offset,scratch);
 }
 return art;
}
export function displayOf(weapon,frame,small){
 if(weapon.id===2)return launcher;
 const name=weapon.pattern?.name;
 const prize=offerFor(name,small);
 if(prize)return {prize:1,shape:prize};
 const index=name?loads.findIndex(row=>row.name===name):frame?5:4;
 return index<0?null:{prize:0,shape:loads[(small?6:0)+index]};
}
