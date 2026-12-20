import {supplySites,stockedSite} from '../supplies.js';
import {placement} from './placement.js';

const boxes=[];
let current=null,revision,checked=-1,kind=-1;
function erase(i){
 const t=boxes[i];
 if(placement(t))destroy(t);
 boxes[i]=null;
}
export function clearFieldCases(){
 for(let i=0;i<boxes.length;i++)erase(i);
 if(current)current.streetAmmo=undefined;
 boxes.length=0;current=null;revision=undefined;checked=kind=-1;
}
export function showFieldCases(nav,w,p,eye){
 if(current!==nav)clearFieldCases();
 if(!nav||!p)return;
 current=nav;
 const sites=supplySites(nav);
 // The minimap consumes the same live supports as the world. A cut
 // invalidates them immediately. Also revisit changing water levels.
 if(!nav.streetAmmo||revision!==nav.grid?.revision||w.frame<checked||w.frame-checked>=10){
  revision=nav.grid?.revision;checked=w.frame;
  const list=nav.streetAmmo||(nav.streetAmmo=[]);list.length=0;
  for(const a of sites){
   if(stockedSite(nav,a))list.push(a);
   else if(boxes[a.id])erase(a.id);
  }
 }
 const next=p.stockFrame>w.frame?9:8;
 const from=eye||p;
 for(const a of nav.streetAmmo){
  const i=a.id;
  let t=boxes[i];
  const d=(a.x-from.x)**2+(a.y-from.y)**2+(a.z-from.z)**2;
  if(d>(t?2704:2304)){
   if(t)erase(i);
   continue;
  }
  if(t&&(kind!==next||!placement(t))){erase(i);t=null;}
  if(!t)boxes[i]=spawn({'outbreak/visual/station':{kind:next},at:[1,a.x,a.y,a.z],size:[4,4,4]});
 }
 kind=next;
}
// A low, fixed field case. Last Ride Out's original instruments.js supply
// symbol uses a 26 x 22 plate with 5 x 16 bars on 7-unit centres.
export function fieldCase(pad,block){
 pad(0,.099,0,.653,.192,.39,.022,0);
 pad(0,.182,0,.677,.042,.411,.012,1);
 pad(0,.222,0,.683,.063,.416,.018,0);
 for(const dir of [-1,1]){
  const x=dir*.265;
  pad(x,.134,0,.058,.268,.439,.012,2);
  for(const side of [-1,1]){
   block(x,.161,side*.224,.077,.102,.015,1);
   block(x,.171,side*.235,.047,.043,.011,4);
   block(dir*.154,.205,side*.21,.094,.012,.005,3);
  }
  block(0,.099,dir*.198,.156,.132,.008,5);
  for(let i=-1;i<=1;i++)block(i*.042,.099,dir*.203,.03,.096,.004,3);
  block(dir*.344,.137,0,.017,.043,.233,2);
  block(dir*.354,.133,0,.006,.019,.168,3);
 }
 block(0,.256,0,.338,.008,.286,5);
 for(let i=-1;i<=1;i++)block(i*.091,.263,0,.065,.006,.208,3);
}
