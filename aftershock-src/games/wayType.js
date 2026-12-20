// The spare channel of the studio sheet holds ten independent lists of
// ink coverage. Use the real shop outlines, rather than a pixel font.
// Give each size a clear gutter, including on the phone's half-size copy.
import {outlines} from '../solid/castOutlines.js';
import {widths} from '../solid/signmaker.js';
import {directories,destinations} from '../solid/wayfinding.js';

const figures={
 1:[67,[[5,77,33,100,47,100,47,15,64,15,64,0,9,0,9,15,29,15,29,78,14,65]]],
 2:[69,[[0,73,4,85,12,94,25,100,44,100,57,94,65,85,68,72,66,60,59,48,25,15,69,15,69,0,0,0,0,13,45,56,50,65,50,76,45,83,36,86,27,85,20,80,16,69]]],
 3:[69,[[2,85,14,95,28,100,45,99,58,93,65,83,66,69,62,58,53,51,63,45,69,34,68,20,62,10,50,3,36,0,19,2,7,8,0,16,11,27,21,18,34,14,45,16,51,22,52,32,48,39,38,43,23,43,23,58,38,58,45,61,49,68,48,77,43,83,34,86,24,84,13,76]]],
 4:[72,[[39,100,61,100,61,38,72,38,72,23,61,23,61,0,44,0,44,23,0,23,0,39],[17,38,44,38,44,80]]],
 5:[69,[[9,100,64,100,64,85,23,85,21,61,33,65,46,64,58,58,66,48,69,34,66,19,57,8,44,1,25,0,11,5,0,15,11,27,21,19,32,15,43,17,50,24,52,35,48,44,40,49,29,50,17,44,3,48]]],
 8:[70,[[35,100,50,98,61,91,67,81,67,68,63,58,55,51,65,43,70,32,69,20,62,9,51,2,35,0,19,2,8,9,1,20,0,32,5,43,15,51,7,58,3,68,3,81,9,91,20,98],
  [35,86,26,84,20,78,20,69,25,62,35,58,45,62,50,69,50,78,44,84],
  [35,44,24,41,17,34,17,24,23,17,35,14,47,17,53,24,53,34,46,41]]],
 9:[70,[[57,91,66,77,70,57,68,34,61,16,50,5,36,0,20,1,7,8,15,21,27,15,38,16,46,22,51,31,53,44,44,38,30,36,16,39,5,48,0,60,1,76,8,89,19,97,33,100,46,98],
  [33,86,23,83,17,74,17,61,23,53,34,50,46,54,52,63,51,74,44,83]]],
 ':':[17,[[0,16,17,16,17,33,0,33],[0,67,17,67,17,84,0,84]]],
 '-':[52,[[0,41,52,41,52,56,0,56]]]
};
function design(board,index){
 const edges=[];
 // Two scanlines per texel, integrated horizontally at the true
 // intersection. Preserve counters, including at fractional bearings.
 function shape(paths,x,y,sx,sy){
  let lo=240,hi=0;
  for(const p of paths)for(let i=1;i<p.length;i+=2){
   const v=y+sy*p[i];lo=Math.min(lo,v);hi=Math.max(hi,v);
  }
  for(let j=Math.max(0,Math.floor(2*lo));j<Math.min(480,2*hi);j++){
   const v=((j+.5)*.5-y)/sy;edges.length=0;
   for(const p of paths)for(let i=0,k=p.length-2;i<p.length;k=i,i+=2){
    const a=p[k+1],b=p[i+1];
    if((a>v)!==(b>v))edges.push(x+sx*(p[k]+(p[i]-p[k])*(v-a)/(b-a)));
   }
   if(edges.length>2)edges.sort((a,b)=>a-b);
   for(let i=0;i<edges.length;i+=2){
    const l=Math.min(edges[i],edges[i+1]),r=Math.max(edges[i],edges[i+1]);
    for(let k=Math.max(0,Math.floor(l));k<Math.min(240,r);k++){
     const at=(j>>1)*240+k;
     board[at]=Math.min(255,board[at]+Math.round(128*(Math.min(k+1,r)-Math.max(l,k))));
    }
   }
  }
 }
 function line(text,x,y,h,room,align=false,space=15){
  let advance=-space;
  for(const c of text)advance+=(c===' '?30:figures[c]?.[0]||widths[c])+space;
  const sx=Math.min(1.12*h/100,room/advance);
  if(align)x-=advance*sx*.5;
  for(const c of text){
   if(c!==' '){
    const p=figures[c]?.[1]||outlines[c==='0'?'o':c.toLowerCase()].slice(0,-1);
    shape(p,x,y+h,c==='0'?sx*65/87:sx,-h*.01);
   }
   x+=((c===' '?30:figures[c]?.[0]||widths[c])+space)*sx;
  }
 }
 const rect=(x,y,w,h)=>shape([[0,0,w,0,w,h,0,h]],x,y,1,1);
 const tip=[-17,-3.6,3,-3.6,-5,-12,0,-17,17,0,0,17,-5,12,3,3.6,-17,3.6];
 if(index<7){
  const [,z,place,stops]=directories[index];
  line(place.toUpperCase(),120,12,26,218,true,13);
  for(let i=0;i<3;i++){
   const stop=stops[i],[area,name,target]=destinations[stop],y=80+i*160/3;
   shape([tip],30,y-1,target>z?-1:1,1);
   // Retain the addresses at the four Garden Avenue stoops, but make
   // the street, not the house number, the primary reading.
   line(stop==='mews'?name:area,58,y-23,14.5,168,false,20);
   line(stop==='mews'?'GARDEN AVE':name,58,y-5.5,26.7,169,false,14);
  }
  line('MERIDIAN',120,219,13.5,134,true,29);
  rect(14,224.8,39,1.5);rect(187,224.8,39,1.5);
 }else if(index===7){
  // Three separately fitted panels. A and 8 are the same line
  // medals found over the entrances and on the route map.
  line('MERIDIAN SQ',120,5,18,170,true);
  line('A',19,7,14,13,true);line('8',221,7,14,13,true);
  line('EXIT',120,54,30,119,true,21);
  for(const x of [28,212])shape([tip.map((v,i)=>i%2?-tip[i-1]:tip[i+1])],x,69,1,1);
  line('8',35,124,24,20,true);line('TRAINS',145,122,28,162,true);
 }else if(index===8){
  line('8',40,16,28,23,true);line('LOCAL',150,16,28,137,true);
  for(const [y,place] of [[93,'KING ST'],[149,'MERIDIAN SQ'],[205,'EAST FERRY']])
   line(place,66,y-10,20,164);
 }else{
  line('EAST FERRY',120,8,19,198,true);
  line('SAILINGS',120,46,14,174,true,31);
  for(const [i,time] of ['8:15','8:45','9:30'].entries()){
   const y=83+i*46;
   line(time,129,y-14,29,125,true);
   rect(19,y+22,202,1.1);
  }
  line('TICKETS',120,212,13,132,true,34);
 }
}

// Place the principal sheet, two intermediate sizes and its 30-pixel
// distance copy away from the street wrap texels and the other plates.
export function printNotices(ink,first){
 const last=first+(ink.length>>10),board=new Uint8Array(240*240);
 for(let i=0;i<10;i++){
  const left=[10+i%3*252,764+i%2*126,270+i*64,270+i*32];
  const top=[10+Math.floor(i/3)*252,7+(i>>1)*126,772,840];
  if(!top.some((y,j)=>y<last&&y+(240>>j)>first))continue;
  board.fill(0);design(board,i);
  for(let j=0;j<4;j++){
   const w=240>>j;
   if(j)for(let k=0;k<w*w;k++){
    const a=2*(k+Math.floor(k/w)*w);
    board[k]=(board[a]+board[a+1]+board[a+2*w]+board[a+2*w+1]+2)>>2;
   }
   for(let y=Math.max(first,top[j]);y<Math.min(last,top[j]+w);y++){
    let p=(y-first)*1024+left[j],k=(y-top[j])*w;
    for(let x=0;x<w;x++,p++)ink[p]=(ink[p]&0xffffff)|(board[k++]<<24);
   }
  }
 }
}

export const wayInk=`
// 63 is reserved on the display spans. No physical wear can turn a
// packet, letter, calendar or handbill into a directory.
fn waySheet(tag:u32)->bool{
 return (tag&63u)==63u&&(tag&2047u)>=1343u;
}
fn wayLevel(id:u32,p:vec2f,level:u32)->f32{
 var a=vec2f(10.)+252.*vec2f(f32(id%3u),f32(id/3u));
 if(level==1u){a=vec2f(764.,7.)+126.*vec2f(f32(id%2u),f32(id/2u));}
 if(level==2u){a=vec2f(270.+64.*f32(id),772.);}
 if(level==3u){a=vec2f(270.+32.*f32(id),840.);}
 // Keep both taps inside the printed page even at half resolution.
 let w=f32(240u>>level);
 let uv=clamp(p*(w/240.),vec2f(2.),vec2f(w-2.));
 return textureSampleLevel(streetImprint,linearSampler,(a+uv+vec2f(1024.,0.))/vec2f(2048.,1024.),0.).a;
}
fn wayColour(q:vec3f,axis:u32,tag:u32,px:f32)->vec3f{
 let kind=((tag>>6u)&31u)-20u;
 var id=kind;
 let blue=vec3f(.013,.065,.124);
 let black=vec3f(.009,.022,.026);
 let gold=vec3f(.914,.546,.148);
 let warm=vec3f(.86,.815,.699);
 let red=vec3f(.572,.049,.022);
 var base=black;var ink=warm;
 var p=vec2f(0.);var scale=1.;
 if(kind<7u){
  let c=array<vec2f,7>(${directories.map(([x,z])=>'vec2f('+x+','+z+')').join(',')})[kind];
  let hand=sign(q.x-c.x);
  let header=q.y>=2.125;
  let depth=select(.1375,.15,header);
  if(axis!=0u||abs(abs(q.x-c.x)-depth)>.0004){return black;}
  scale=240./1.575;
  p=vec2f(120.+hand*(c.y-q.z)*scale,(2.475-q.y)*(240./1.6875));
  let arrow=p.x<53.&&p.y>50.&&p.y<212.;
  // An eastbound reader has south on the right. Only the arrow
  // reverses on the back, never the lettering or the row order.
  if(arrow&&hand<0.&&p.x>7.){p.x=60.-p.x;}
  let band=fract((p.y-52.)*(3./160.));
  if(header){base=blue;}
  else if(arrow||p.y>212.){ink=gold;}
  else if(band<.39){ink=vec3f(.779,.662,.447);}
  // The existing rolled frame throws a short contact shadow. Four
  // slotted bronze heads sit in dark washers beyond the live copy.
  let border=120.-max(abs(p.x-120.),abs(p.y-120.));
  base*=.59+.41*smoothstep(.3,4.8,border);
  let at=abs(p-120.)-vec2f(112.,111.);
  let radius=length(at);let aa=clamp(px*scale*.58,.48,3.);
  let slot=1.-smoothstep(-aa,aa,abs(at.y+.43*at.x)-.25);
  let bolt=gold*(.49-.32*slot-.11*clamp(at.y,-1.,1.));
  base=mix(base,bolt,1.-smoothstep(1.49-aa,1.49+aa,radius));
 }else if(kind==7u){
  let far=q.z>12.;
  if(axis!=2u||abs(q.z-select(8.45,18.75,far))>.0004){return black;}
  scale=64.;id=7u;
  p=vec2f(120.+select(-64.,64.,far)*(q.x-40.5),64.*(2.1-q.y));
  base=vec3f(.011,.048,.036);
  let r=length(vec2f(abs(p.x-120.)-101.,p.y-14.));
  base=mix(base,select(blue,red,p.x>120.),1.-smoothstep(10.,12.,r));
 }else if(kind<10u){
  let exit=kind==8u;
  if(axis!=0u||abs(q.x-select(38.8,38.95,exit))>.0004){return black;}
  id=7u;scale=240./2.05;
  p=vec2f(120.+select(-scale,scale,exit)*(14.625-q.z),select(110.4,43.4,exit)+scale*(1.5-q.y));
  if(!exit){base=mix(base,red,1.-smoothstep(17.,19.,length(p-vec2f(35.,136.))));}
 }else if(kind==10u){
  if(axis!=2u||abs(q.z-6.0375)>.0004){return black;}
  scale=240./1.35;id=8u;
  p=vec2f(120.+(q.x-41.1125)*scale,(.975-q.y)*(240./1.6125));
  if(p.y<59.54){base=mix(base,red,1.-smoothstep(21.,23.,length(p-vec2f(40.,30.))));}
  else{
   base=warm;ink=black;
   let r=length(vec2f(p.x-40.,abs(p.y-149.)-56.*round(abs(p.y-149.)/56.)));
   if(abs(p.x-40.)<3.8&&abs(p.y-149.)<56.){base=red;}
   base=mix(base,black,1.-smoothstep(10.,11.,r));
   base=mix(base,select(warm,gold,abs(p.y-149.)<20.),1.-smoothstep(6.,7.,r));
  }
 }else{
  if(axis!=0u||abs(q.x-54.05)>.0004){return black;}
  id=9u;scale=240./.675;
  p=vec2f(120.+(q.z-10.35)*scale,(2.1875-q.y)*(240./.7875));
  base=blue;
  if(p.y>34.29){
   base=warm;ink=black;
   let r=length(vec2f(p.x-41.,abs(p.y-129.)-46.*round(abs(p.y-129.)/46.)));
   if(abs(p.y-129.)<64.){
    let dotInk=select(select(red,vec3f(.539,.291,.073),p.y>106.),vec3f(.039,.369,.373),p.y>152.);
    base=mix(base,dotInk,1.-smoothstep(8.,9.,r));
   }
  }
 }
 // The outline is filtered across the size transitions. Retire the
 // tiniest type to its local average before one pixel spans a row.
 let w=px*scale;
 let level=clamp(log2(max(1.,w)),0.,3.);
 let a=u32(level);
 var coverage=wayLevel(id,p,a);
 if(level>0.&&a<3u){coverage=mix(coverage,wayLevel(id,p,a+1u),fract(level));}
 return mix(base,ink,mix(coverage,.089,smoothstep(8.,24.,w)));
}
`;
