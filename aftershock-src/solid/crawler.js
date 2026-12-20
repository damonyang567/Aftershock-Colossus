// Heavy crawler. +X runs from the counterweight to the cutting edge.
// Draft once in 12.5 mm cells. Each face meets its neighbour exactly,
// so cutting, contact and drawing need no overlapping backing solids.
import {cell,V} from './runs.js';
import {environment} from './conditions.js';

let drawing;
function factory(){
 const rows=[],volume=new Float64Array(64);
 let cells=0;
 function d(x,y,z,u,v,w,m){
  const size=(u-x)*(v-y)*(w-z);
  // Sheet gauges in thousandths. Keep the ballast below the deck.
  const gauge=m===10||m===47?180:v<92?240:91;
  rows.push(x,y,z,u,v,w,m,gauge);
  cells+=size;volume[m]+=size*gauge;
 }
 // Mirrored stock is laid out from the centreline on both sides.
 function pair(a,b,k,f,t,l,m){
  d(a,b,-l,f,t,-k,m);d(a,b,k,f,t,l,m);
 }
 // Belly pan, open towing clevis with captive pin, deck and ballast.
 d(-170,20,-68,146,79,68,29);
 d(-185,37,-79,-170,86,79,31);
 d(-197,40,-19,-185,45,19,11);
 d(-197,54,-19,-185,58,19,11);
 d(-195,45,-3,-190,54,3,54);
 d(-170,79,-89,156,94,89,31);
 d(-175,94,-84,-130,150,84,31);
 d(-178,110,-61,-175,143,61,29);
 for(let i=-7;i<=7;i++)d(-180,113,i*8-1,-178,140,i*8+1,11);
 // A continuous bearing strip carries the load. The shoe pitch
 // follows the animated belts, rounded from the same datum each time.
 pair(-139,2,70,131,74,119,29);
 pair(-149,10,70,-139,66,119,29);
 pair(-156,16,70,-149,59,119,29);
 pair(-161,24,72,-156,53,117,11);
 pair(131,10,70,141,66,119,29);
 pair(141,16,70,148,59,119,29);
 pair(148,24,72,153,53,117,11);
 pair(-139,74,70,131,79,89,29);
 for(let j=0;j<19;j++){
  const a=-139+Math.round(14.24*j);
  pair(a,74,89,a+13,80,122,11);
  pair(a+2,80,89,a+5,83,122,29);
  pair(a,2,119,a+12,10,122,11);
 }
 // The two large end wheels have a recessed steel hub inside an
 // enamel rim. Five smaller rollers fit between them without clipping.
 function disc(x,r,bands,back,front,mat){
  for(let k=0;k<bands;k++){
   const lo=Math.round(2*r*k/bands)-r,hi=Math.round(2*r*(k+1)/bands)-r;
   const half=Math.round(Math.sqrt(r*r-((lo+hi)*.5)**2));
   pair(x-half,37+lo,back,x+half,37+hi,front,mat);
  }
 }
 for(let j=0;j<7;j++){
  const end=j===0||j===6,x=j===0?-127:j===6?119:-124+40*j;
  if(end){disc(x,27,9,119,122,31);disc(x,17,7,122,124,11);}
  else disc(x,16,7,119,122,11);
  pair(x-6,31,end?124:122,x+6,43,125,29);
  pair(x-3,34,125,x+3,40,126,54);
 }
 // A pin between rollers takes the thrust of the reinforced push arm.
 pair(-28,31,119,-20,58,122,29);
 pair(-38,31,122,-14,58,145,29);
 pair(-32,37,145,-20,50,149,54);
 pair(-14,34,127,186,54,141,31);
 pair(2,39,141,164,48,143,23);
 for(let a=7;a<=157;a+=30)pair(a,42,143,a+3,45,145,11);
 // Ram saddle, barrel, gland and exposed polished piston rod.
 pair(86,94,72,114,120,90,29);
 pair(114,97,76,171,113,88,31);
 pair(171,98,77,176,112,87,11);
 pair(176,101,79,188,109,85,54);
 // Non-slip access platform, handrails and recessed rear lamps.
 pair(-148,94,84,-15,100,110,11);
 for(let a=-136;a< -32;a+=11)pair(a,100,88,a+3,102,101,29);
 pair(-142,100,102,-138,156,106,31);
 pair(-26,100,102,-22,156,106,31);
 pair(-142,156,102,-22,160,106,31);
 pair(-179,124,64,-175,140,82,29);
 pair(-181,126,66,-179,138,80,50);
 for(let j=0;j<4;j++)pair(-187,63,6+j*17,-185,76,14+j*17,29);
 // Side intakes stand proud of the engine cover, clear of the rams.
 pair(19,113,68,134,145,70,29);
 for(let j=0;j<13;j++){
  const a=22+Math.round(j*8.5);
  pair(a,115,70,a+3,143,72,11);
 }
 // Engine cover, front louvres, exhaust with rain cap and air cleaner.
 d(3,94,-68,157,155,68,31);
 d(15,155,-59,150,161,59,23);
 d(157,99,-56,161,151,56,29);
 for(let j=0;j<8;j++)d(161,102+j*6,-54,164,104+j*6,54,11);
 function stack(x,y,z,r,top,m){
  // Join equal chords before emitting a span. A smooth cylinder
  // should have no extra bevels down its widest face.
  let start=-r,w=0;
  for(let k=-r;k<r;k+=2){
   const next=Math.round(Math.sqrt(r*r-(k+1)**2));
   if(next===w)continue;
   if(w)d(x-w,y,z+start,x+w,top,z+k,m);
   w=next;start=k;
  }
  d(x-w,y,z+start,x+w,top,z+r,m);
 }
 stack(55,161,47,10,186,29);
 stack(55,186,47,8,190,54);
 stack(55,190,47,6,238,11);
 stack(55,238,47,7,241,29);
 d(46,241,39,66,244,56,29);
 stack(89,161,-43,8,181,29);
 stack(89,181,-43,12,189,11);
 // Glazing terminates at the cage and mullions. Breaking a pane
 // reveals the seat, armrests and controls without a second skin.
 d(-130,94,-72,3,126,72,31);
 d(-91,126,-34,-34,143,34,37);
 d(-96,143,-34,-83,193,34,37);
 d(-94,193,-17,-85,205,17,37);
 d(-24,126,-23,-9,159,23,29);
 d(-28,159,-27,-9,167,27,11);
 pair(-81,126,35,-46,151,43,29);
 pair(-82,151,34,-42,156,44,37);
 pair(-47,156,37,-44,170,40,11);
 pair(-48,170,36,-43,176,41,37);
 pair(-129,126,61,-117,238,73,29);
 pair(-8,126,61,3,238,73,29);
 pair(-117,126,63,-8,131,72,11);
 pair(-117,233,63,-8,238,72,11);
 pair(-117,131,66,-82,233,68,47);
 pair(-82,131,63,-77,233,71,11);
 pair(-77,131,66,-8,233,68,47);
 pair(-74,157,68,-56,161,72,54);
 pair(-73,158,72,-57,160,74,37);
 // The pillars carry the mirrors even after the glass breaks.
 pair(-8,205,73,-3,210,86,11);
 pair(-11,196,86,-1,218,98,29);
 pair(-12,198,88,-11,216,96,54);
 pair(12,228,36,21,246,64,29);
 pair(21,230,39,22,244,61,18);
 d(-128,126,-61,-117,131,61,29);
 d(-128,233,-61,-117,238,61,29);
 d(-124,131,-61,-121,233,61,47);
 // High stop lamp and a rear wiper parked to one side.
 d(-145,238,-19,-139,249,19,29);
 d(-146,240,-16,-145,247,16,50);
 d(-132,231,-26,-128,237,-18,29);
 for(let j=0;j<6;j++){
  const z=-24-3*j;
  d(-132,224-7*j,z-2,-130,231-7*j,z+3,11);
 }
 d(-130,156,-44,-128,218,-39,37);
 d(-8,126,-61,1,131,61,29);
 d(-8,233,-61,1,238,61,29);
 d(-6,131,-61,-3,233,61,10);
 d(-139,238,-80,12,250,80,29);
 d(-144,250,-85,17,257,85,31);
 d(-132,257,-75,4,261,75,23);
 stack(-110,261,51,10,267,29);
 stack(-110,267,51,8,280,52);
 // Rolled mouldboard with a continuous back to each blade bearing.
 // The lower clevis and upper ram both meet the actual curved plate.
 for(let j=0;j<17;j++){
  const x=195+Math.round(19*((j-8)/8)**2);
  const lo=34+Math.round(110*j/17),hi=34+Math.round(110*(j+1)/17);
  d(x,lo,-149,x+14,hi,149,11);
  if(j<6)pair(186,lo,127,x,hi,141,31);
  else if(j>=9&&j<13)pair(188,lo,75,x,hi,89,29);
 }
 // Replaceable cutting teeth sit clear of a curb. Taper both cheeks
 // at the waist, leaving the lip and top return at full width.
 d(206,22,-159,237,34,159,54);
 for(let j=0;j<14;j++)d(237,21,-152+22*j,241,30,-134+22*j,29);
 d(204,144,-156,226,151,156,31);
 pair(193,34,149,235,56,159,31);
 pair(193,56,149,228,104,159,31);
 pair(193,104,149,231,131,159,31);
 pair(199,131,149,234,144,159,31);
 for(let j=0;j<4;j++){
  const x=j===0?235:j===3?231:228;
  pair(x,38+j*24,150,x+2,52+j*24,158,29);
 }
 return {rows,volume,cells};
}

export function crawler(x,y,z,side=0){
 // The blueprint is never exposed to wear or fracture. Only the
 // returned rows belong to a vehicle. Scale them with this world's
 // material densities, even when a second world reuses the drawing.
 const {rows,volume,cells}=drawing||(drawing=factory());
 const density=environment.book.density;
 let weight=0;
 for(let m=1;m<volume.length;m++)if(volume[m])weight+=volume[m]*density[m];
 const scale=21500/(weight*V),X=cell(x),Y=cell(y),Z=cell(z);
 const runs=new Array(rows.length/8);
 for(let p=0,i=0;p<rows.length;p+=8,i++){
  const l=rows[p],b=Y+rows[p+1],k=rows[p+2],h=rows[p+3],t=Y+rows[p+4],f=rows[p+5];
  const m=rows[p+6],g=rows[p+7]*scale;
  if(side===0)runs[i]=[X+l,b,Z+k,X+h,t,Z+f,m,,g];
  else if(side===1)runs[i]=[X+k,b,Z-h,X+f,t,Z-l,m,,g];
  else if(side===2)runs[i]=[X-h,b,Z-f,X-l,t,Z-k,m,,g];
  else runs[i]=[X-f,b,Z+l,X-k,t,Z+h,m,,g];
 }
 return {runs,cells,kind:'vehicle',object:'D-21 Crawler',seat:0,bay:-1};
}
