// The towers are built floor by floor in the same solver as Ocean Drive.
// Broad stock is continuous between joints. There is no simplified building
// behind a facade and no duplicate geometry for upper-storey views.
import {sine as sin,cosine as cos} from '../solid/scalar.js';
import {metro} from './metroPlan.js';
import {floorPen,fit,type} from './craft.js';
import {bearings} from './structure.js';
import {floorHeight as H} from './plan.js';
import {desk,bed,sofa,chair,table,art,shade,drape,bottle,deckchair} from './furniture.js';
import {ward} from './metroStreet.js';
import {galleryWalk} from './artWalk.js';

const clear=H-.225;
// Fascia, returns, principal frame, recessed mullions. Ivory limestone,
// bronze, precast, champagne, blue steel and white concrete respectively.
const dress=[
 [34,54,34,29],[29,55,55,29],[12,28,28,54],
 [28,9,55,29],[29,54,54,29],[34,34,34,54]
];
function frontage(s,f,i,face){
 const {style,canopy,paint,tower}=f;
 const [spandrel,bead,pier,mullion]=dress[tower];
 const d=floorPen(f,i,face),end=face&1,front=!face;
 const width=end?f.b-.2:f.a,z=end?f.a:f.b;
 const industrial=style==='loft'||style==='studio',balcony=front&&i&&['reef','shade','grove','court'].includes(style);
 const tall=style==='fin'||style==='rib',wall=industrial||style==='grove'||style==='court';
 const lobby=!i&&!end,door=lobby?1.825:balcony?1.14:0;
 const jamb=wall?.245:tall?.065:.1125;
 const rail=wall?paint:tall?mullion:[54,55,29,9,54,55][tower];
 const low=!i?.14:balcony?.1:industrial?.725:wall?.6125:.1125;
 const high=!i?3.12:industrial?2.925:wall?2.8:tall?3.215:3.08;
 const inset=z-.2;
 const cladding=style==='loft'?7:paint;
 const cased=tall?spandrel:cladding;
 const coated=i>0&&(tall&&tower!==2||style==='reef'||style==='shade'&&tower%2===1);
 const faceFilm=coated?47:10;
 const mechanical=tall&&i>=4&&i%7===tower%3;
 // The three spans between verticals are individual sheets, so a breach
 // can leave the other two intact. Halt the stone at each end of the door.
 for(const e of [-1,1]){
  const l=e<0?-width:door,r=e<0?-door:width;
  const center=door?jamb:.5*jamb,first=l+(e<0?jamb:center),last=r-(e<0?center:jamb);
  // Continue both sill and head across a curtain wall without a door.
  // They remain in the sash itself, so a cut chips their true material.
  if(!end||e===1){
   d(end?-width:l,0,inset,r,low,z,cased);
   d(end?-width:l,high,inset,r,clear,z,cased);
  }
  const lights=wall?3:tall||front?4:3,pitch=(last-first+jamb)/lights;
  // A folded return at each seam, against the inside of the glazing.
  d(l,low,inset,first,high,z,rail);
  for(let j=0;j<lights;j++){
   const a=first+j*pitch,b=a+pitch-jamb;
   d(a,low,z-.113,b,high,z-(coated?.0875:.075),faceFilm);
   if(j+1<lights){
    d(b,low,wall?inset:z-.16,b+jamb,high,z,rail);
   }
  }
  d(last,low,inset,r,high,z,rail);
  if(i&&wall)d(l,low-.092,z,r,low+.008,z+.1,28);
  if(industrial){
   d(first,high-.56,z-.075,last,high-.5,z-.024,29);
   if(i)for(let j=0;j<lights;j++){
    const a=first+j*pitch+(pitch-jamb)/2;
    d(a-.024,low,z-.075,a+.024,high-.56,z-.027,29);
   }
  }
  const slot=end?(face===1?2:0):face===2?1-e:1+e;
  fit(s,f,d,i,'sash','Bay glazing',slot);
 }
 if(door){
  d(-door,2.63,inset,door,2.725,z,wall?55:29);
  d(-door,2.725,z-.112,door,high,z-.075,10);
  d(-door,high,inset,door,clear,z,cased);
 }
 // The fins cast real shadows into the suites. On the taller curtain
 // walls each ribbon follows a separate rhythm up the face of the tower.
 const outward=end?width:width+.079;
 const band=style==='shade'||style==='reef',ledge=style==='court'||style==='grove';
 const reach=band?.34:ledge?.25:.115;
 // A solid, continuous sheet for a horizontal cornice. Vertical
 // ribbons start at its outer face instead of intersecting the coping.
 const edge=band?34:ledge?28:industrial?29:spandrel;
 const slab=tall&&tower===5?.61+.32*sin(i*.57+face*1.71):tall&&tower===4?.078:reach;
 d(-outward,clear,z,outward,H,z+slab,edge);
 if(tall){
  const fluted=tower===1||tower===3,spacing=tower===2?4:fluted?6:tower===5?2:3;
  const u=tower===4?.053:tower===1?.066:tower===0?.142:fluted?.094:.157;
  for(let j=0;j<=spacing;j++){
   const end=j===0||j===spacing,corner=end&&(tower===2||tower===0);
   const x=(2*j/spacing-1)*(width-.304),t=corner?.249:u;
   const rib=tower===0?.178+.446*(.52+.48*cos(.31*i+2.09*j+.77*face)):
     tower===1?.237+(j%2?.161:.095):tower===2?end?.321:.148:
     tower===4?end?.23:.098:tower===5?.16:.239;
   if(tower===5&&!end)continue;
   const mat=corner?34:!end&&tower===3?9:pier;
   if(i||Math.abs(x)>door+t){
    // These blades meet the projecting floor band exactly.
    d(x-t,0,z,x+t,tower===5||mechanical?clear-.149:clear,z+rib,mat);
    if(tower!==5&&rib>slab+.023)d(x-t,clear,z+slab,x+t,H,z+rib,mat);
   }
  }
  if(tower===5||mechanical){
   const r=tower===5?slab:.76;
   d(-outward,clear-.149,z,outward,clear,z+r,bead);
   d(-outward,clear-.235,z+r-.042,outward,clear-.149,z+r,29);
  }
  if(tower===2&&i>0&&i%3===0&&!mechanical){
   for(const sign of [-1,1])d(sign*(width-.31)-.145,1.37,z+.321,sign*(width-.31)+.145,3.32,z+.49,55);
  }
 }else if(i&&style==='court'){
  for(const sign of [-1,1]){
   const a=sign*(width-.45);
   d(a-.162,0,z,a+.162,clear,z+.225,28);
   d(a-.208,clear-.237,z+.225,a+.208,clear,z+.275,12);
  }
 }
 if(balcony){
  const depth=style==='reef'?1.27+.24*sin(.81*i):1.21;
  // An outward turn of the gallery alternates from stack to stack.
  const skirt=width-.1,lean=style==='reef'?.95*sin(i*.63):0;
  const l=-skirt+Math.max(0,lean),r=skirt+Math.min(0,lean),v=z+depth;
  d(l,-.1875,z+reach,r,0,v,34);
  d(l,0,v-.063,r,.11,v,34);
  d(l,.11,v-.051,r,.94,v-.018,10);
  d(l,.94,v-.073,r,1.015,v+.006,style==='grove'?9:55);
  for(const w of [l,r-.068]){
   d(w,0,z,w+.062,.94,v-.063,10);
   d(w,.94,z,w+.062,1.015,v-.073,55);
  }
  if(style==='shade'||style==='grove'){
   const edge=(i%2?1:-1)*(width-1.65);
   for(let j=-3;j<=3;j++){
    const a=edge+j*.235;
    d(a-.047,0,v-.38,a+.047,clear,v-.16,style==='shade'?28:9);
   }
  }
 }
 fit(s,f,d,i,'trim',balcony?'Sea balcony':'Eyebrow',end?(face===1?2:0):1);
}

function portico(s,f){
 const d=floorPen(f,0),z=f.b,tall=f.floors>9,hotel=f.style==='grove'||f.style==='court';
 const shelf=hotel?1.38:tall?1.77:1.485,a=tall?4.71:3.725,front=z+shelf;
 const trim=hotel?9:55,ink=f.canopy;
 // Suspend the canopy from the main beam over the opening and leave
 // both doors and the path the full height of the sidewalk.
 d(-a,2.79,z+.56,a,2.9125,front,trim);
 d(-a,2.79,z,a,2.9125,z+.56,trim);
 d(-a,2.9125,z+.56,a,3.3375,front-.125,ink);
 d(-a,2.9125,front-.125,a,3.3375,front,ink);
 d(-a,3.3375,z+.56,a,3.375,front,trim);
 for(const x of [-2.94,-1.39,1.39,2.94])shade(d(x-.243,2.75,front-.39,x+.243,2.79,front-.287,18));
 for(const e of [-1,1]){
  const x=e*1.83;
  d(x-.047,0,z,x+.047,2.79,z+.098,trim);
  d(x-.025,.88,z+.098,x+.025,1.68,z+.18,55);
 }
 fit(s,f,d,0,'awning','Arrival canopy',1,true);
 type(d,f.name.split(' ')[0],0,2.979,front,.28,18,.25);
 fit(s,f,d,1,'fixture','Marquee');
 if(f.style==='studio'||f.style==='grove'||f.style==='court'){
  // Sun-striped awnings over shop windows. Ends return into the wall.
  for(const e of [-1,1]){
   const a=e*5.847;
   for(let j=-7;j<=7;j++){
    const u=a+j*.268;
    d(u-.134,2.57,z,u+.134,2.656,z+.96,j%2?f.canopy:39);
    d(u-.134,2.38,z+.906,u+.134,2.57,z+.96,j%2?f.canopy:39);
   }
   fit(s,f,d,0,'awning','Arcade stripes',e+1);
  }
 }
}

// Linen screens are held on the inside of the frame. A mixture of drawn
// and open rooms is visible from the opposite side of a canal.
export function room(s,f,i){
 const {a,b,paint,canopy}=f,seed=f.key+41*i,d=floorPen(f,i);
 const executive=f.use==='office'&&i>0;
 const gallery=f.use==='gallery'&&!i||f.style==='studio'&&i===0;
 const drinks=!i&&(f.use==='bar'||f.use==='cafe'||f.zone===2);
 for(const e of [-1,1]){
  const x=e*(a*.5+1.31),v=seed+(e+1)*12;
  // The opening cut through the privacy wall leaves a generous aisle
  // from the lift lobby to either side, even when a door has fallen.
  if(i){
   const l=e*2.54;
   for(const sign of [-1,1]){
    const z=sign>0?1.22:1.56-b,end=sign>0?b-1.56:-1.22;
    d(l-.056,0,z,l+.056,clear,end,12);
    d(l-.067,0,z,l+.067,.119,end,8);
   }
   d(l-.056,2.44,-1.22,l+.056,clear,1.22,12);
   d(l-.088,2.356,-1.22,l+.088,2.44,1.22,9);
  }
  // The centre of each suite divides the sleeping area from the salon.
  d(x-1.81,0,-.49,x+1.81,i?clear:2.688,-.36,i?12:f.canopy);
  d(x-1.83,0,-.36,x+1.83,.094,-.307,55);
  if(!i)d(x-1.862,2.688,-.53,x+1.862,2.76,-.311,55);
  fit(s,f,d,i,'wall','Suite partition',e+1);
  if(i){
   const gather=.28+.087*((v+e+4)%6);
   for(const r of [-1,1]){
    const u=x-1.9*r;
    drape(d(u-gather*.5,.086,b-.404,u+gather*.5,3.287,b-.337,39));
    drape(d(u-gather*.13,.086,b-.438,u+gather*.13,3.287,b-.405,39));
   }
   d(x-2.34,3.287,b-.468,x+2.34,clear,b-.313,55);
  }
  if(!i)art(d,x,1.139,-.36,1.79,paint,v);
  if(executive){
   desk(d,x,1.02,v%3===1,v);
   chair(d,x,.211,29);
   table(d,x,3.89,2.78,.762,9);
   for(const k of [-1,1])chair(d,x+.789*k,3.1,35);
  }else if(i&&f.style!=='loft'){
   bed(d,x,.897,v);
  }else if(gallery){
   // Freestanding striped ceramics. Vary the degree of twist and the
   // negative space inside the two arms on either side of the gallery.
   d(x-.64,0,2.58,x+.64,.175,3.86,29);
   d(x-.532,.175,2.688,x+.532,.902,3.752,34);
   for(let j=0;j<12;j++){
    const h=.902+j*.125;
    const delta=.286*sin(.49*j+v);
    for(const k of [-1,1]){
     const u=x+delta+k*(.218+.116*sin(.8*j));
     d(u-.096,h,3.065,u+.096,h+.125,3.369,(j===0||j===11)?55:k===1?38:35);
    }
   }
  }else if(drinks){
   d(x-1.88,0,1.67,x+1.88,1.052,2.36,9);
   d(x-1.93,1.052,1.61,x+1.93,1.14,2.526,45);
   d(x-1.88,.125,2.36,x+1.88,.2,2.416,55);
   for(const k of [-1,0,1]){
    const u=x+k*1.21;
    d(u-.19,0,2.96,u+.19,.062,3.34,29);
    d(u-.037,.062,3.113,u+.037,.732,3.187,55);
    d(u-.217,.732,2.933,u+.217,.831,3.367,canopy);
    bottle(d,u+.21,1.14,1.851,[33,40,35][k+1]);
   }
  }else{
   sofa(d,x,.41,e===1?46:60,2.8);table(d,x,1.761,1.67,.48,45);
   for(const k of [-1,1])chair(d,x+.88*k,3.29,canopy);
  }
  fit(s,f,d,i,'furniture',i?'Metro suite':'Lounge',e+1);
  if(executive||i&&v%3===1){
   sofa(d,x,-4.735,46,2.64);
   table(d,x,-3.42,1.57,.448,9);
  }else if(i||f.use==='record'||f.use==='office'){
   desk(d,x,-2.427,!i,v);
   chair(d,x,-3.207,35);
  }else{
   table(d,x,-3.45,1.96,.762,9);
   for(const j of [-1,1])chair(d,x+j*.52,-4.275,46);
  }
  fit(s,f,d,i,'furniture','Rear salon',e+1);
  // Fixtures hang from the bay immediately above them.
  for(const p of [-1,1]){
   const z=3.58*p,h=(executive?3.245:2.745+.049*(v%6)),span=executive?.9:.27;
   d(x-.022,h+.107,z-.022,x+.022,clear,z+.022,55);
   shade(d(x-span,h,z-.148,x+span,h+.107,z+.148,18));
  }
  fit(s,f,d,i+1,'fixture','Metro downlights',e+1);
 }
 for(const z of [b-2.135,2.135-b])shade(d(-.49,3.315,z-.095,.49,clear,z+.095,50));
 fit(s,f,d,i+1,'fixture','Metro landing');
}

function crown(s,f){
 const i=f.floors,d=floorPen(f,i),{a,b}=f;
 const high=i>=10,fin=f.style==='fin',dark=f.style==='loft';
 const cap=high?55:dark?29:34;
 for(const e of [-1,1]){
  const z=e*(b-.137),x=e*(a-.137);
  d(-a,0,z-.089,a,.26,z+.089,28);
  d(-a,.26,z-.04,a,1.055,z+.04,high?10:f.paint);
  d(-a,1.055,z-.092,a,1.134,z+.092,cap);
  d(x-.089,0,.226-b,x+.089,.26,b-.226,28);
  d(x-.04,.26,.226-b,x+.04,1.055,b-.226,high?10:f.paint);
  d(x-.092,1.055,.229-b,x+.092,1.134,b-.229,cap);
 }
 fit(s,f,d,i,'trim','Roof parapet');
 for(const e of [-1,1]){
  const x=e*(a-3.23);
  if(high){
   const shape=f.tower;
   const h=(fin?5.32:3.3)+(e===1?1.6:0)+(f.id%3);
   // Cantilevered crowns catch the late sun. The two halves stand on
   // separate bays and stay independent during a progressive collapse.
   const [base,trim,blade]=dress[shape];
   if(shape===0||shape===2){
    // Three receding shoulders. The crown is hollow between the
    // towers of the stair and the setback mechanical floor.
    for(let k=0;k<3;k++){
     const z=4.29-k*.715,w=1.89-.27*k,top=h*(k+1)/3;
     d(x-w,h*k/3,-z,x+w,top-.159,z,base);
     d(x-w-.066,top-.159,-z-.071,x+w+.066,top,z+.071,k===2?18:trim);
    }
    for(let j=-3;j<=3;j++){
     const z=j*1.14,u=x+e*2.03;
     d(u-.125,0,z-.071,u+.125,h*(1.-.16*Math.abs(j))+.84,z+.071,blade);
    }
   }else if(shape===4||shape===1){
    // An open louvered screen around a narrower plant house. Daylight
    // between blade tips keeps a hard black box off the skyline.
    d(x-1.29,0,-3.52,x+1.29,h-.313,3.52,29);
    for(const k of [-1,1]){
     for(let j=-4;j<=4;j++){
      const z=j*.86,u=x+k*1.59;
      d(u-.127,0,z-.082,u+.127,h+.47+e*j*.327,z+.082,trim);
     }
    }
    d(x-1.29,h-.313,-3.52,x+1.29,h,3.52,54);
   }else{
    d(x-1.125,0,-3.09,x+1.125,h-1.48,3.09,54);
    d(x-1.125,h-1.48,-3.09,x+1.125,h,3.09,base);
    for(let j=0;j<6;j++){
     const t=h-1.35+.261*j;
     d(x-1.64,t,-3.75,x+1.64,t+.0625,-3.09,j===5?18:blade);
     d(x-1.64,t,3.09,x+1.64,t+.0625,3.75,j===5?18:blade);
    }
   }
   if(e===1&&f.floors>=17){
    d(x-.21,h,-.21,x+.21,h+2.11,.21,29);
    d(x-.059,h+2.11,-.059,x+.059,h+8.14,.059,54);
    d(x-.09,h+8.14,-.09,x+.09,h+8.36,.09,52);
   }
   fit(s,f,d,i,'trim','Sculpted crown',e+1);
  }else if(e===1||dark){
   d(x-1.78,0,-2.74,x+1.78,.234,1.8,6);
   d(x-1.72,.234,-2.65,x+1.72,1.718,1.71,54);
   for(const z of [-1.55,.61]){
    d(x-.805,1.718,z-.805,x+.805,1.77,z+.805,29);
    for(let k=-3;k<=3;k++)d(x-.776,1.77,z+k*.195-.041,x+.776,1.818,z+k*.195+.041,54);
   }
   fit(s,f,d,i,'fixture','Roof chiller',e+1);
  }else{
   for(const z of [-2.25,2.25])deckchair(d,x,z,f.canopy);
   fit(s,f,d,i,'furniture','Terrace loungers',e+1);
  }
 }
}

export function extendMetro(s){
 for(const lot of metro){
  const f=bearings(s,lot);
  for(let i=0;i<f.floors;i++){
   for(let side=0;side<4;side++)frontage(s,f,i,side);
   room(s,f,i);
  }
  portico(s,f);crown(s,f);
 }
 ward(s);galleryWalk(s);
}
