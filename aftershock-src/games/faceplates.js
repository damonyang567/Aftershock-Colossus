import {printNotices} from './wayType.js';
import {glyph} from '../solid/kit.js';
import {sequence} from '../solid/matter.js';

// The service panel of a rack is smaller than a street sign. Lay
// out its legends and fasteners once, then sample the actual face
// in its original coordinates. No second surface or coplanar decal.
export function printRoom(ink,first=0){
 const last=first+(ink.length>>>10);
 const rand=sequence(536261);
 // Right half only, after the final street column and its wrap texel.
 const pixel=(x,y)=>2+x+((y-first)<<10);
 function tone(c){
  return (c&0x00ff00)|(c&255)<<16|(c>>>16)|0xff000000;
 }
 function box(x,y,w,h,c){
  const color=tone(c),x0=Math.round(x),end=Math.round(x+w);
  for(let k=Math.max(first,Math.round(y)),endY=Math.min(last,Math.round(y+h));k<endY;k++)
   ink.fill(color,pixel(x0,k),pixel(end,k));
 }
 function label(s,x,y,em,c){
  for(const ch of s){
   const cell=glyph[ch];
   if(cell)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(cell[j]&(16>>i))box(x+i*em,y+j*em,em,em,c);
   x+=6*em;
  }
 }
 function dot(x,y,r,c){
  for(let i=-r;i<=r;i++){
   const d=Math.round(Math.sqrt(r*r-i*i));
   box(x-d,y+i,d*2+1,1,c);
  }
 }
 const bone=0xe1e4da,silver=0xa2afbc,green=0x66dfb8,
       rust=0xed8853,night=0x11161e,lamp=0xf8e699;
 function screw(x,y){
  dot(x,y,3,0x0b0d0f);dot(x,y-1,2,0x767f84);
  box(x-2,y-1,5,1,night);box(x,y-3,1,5,night);
 }
 // Left LCD. Record lanes, markers, time ruler and edit regions.
 for(const x of [0,510]){
  box(x,0,510,288,0x0d1620);
  box(x,0,510,23,0x253542);
  box(x+5,4,14,14,0xd44d35);
  label('R',x+10,8,1,bone);label('RELAY  FM',x+25,8,1,bone);
  label(x?'MASTER   /   PGM 02':'SESSION   /   NIGHT SHIFT   /   CUT 04',x+100,8,1,silver);
  label('48 KHZ    24 BIT',x+403,8,1,silver);
  box(x+4,267,501,18,0x202f3c);
  for(let j=0;j<5;j++)box(x+9+j*18,271,12,9,j===2?green:j===4?0xc55241:0x697987);
  label('IN   01  14  33  09',x+116,273,1,silver);
  label('OUT  01  15  18  16',x+264,273,1,silver);
  label('STEREO',x+452,273,1,green);
 }
 for(let j=0;j<56;j++){
  const x=79+j*7.5;
  box(x,38-j%4,1,j%4?4:8,silver);
  if(!(j%4))label(String(1+j/4),x,27,1,silver);
 }
 const lanes=['HOST 01','GUEST 02','ROOM L','ROOM R','CART A','STATION','MUSIC L','MUSIC R'];
 const colours=[0x24596a,0x38587d,0x5b4c74,0x5b4c74,0x875039,0x804541,0x25675d,0x25675d];
 for(let j=0;j<8;j++){
  const y=46+j*27;
  const tint=colours[j];
  box(4,y,69,25,0x263b4b);box(4,y,4,25,tint);
  label(lanes[j],13,y+4,1,bone);
  for(let i=0;i<4;i++)box(13+10*i,y+15,7,6,i===3&&j<2?rust:0x536677);
  box(60,y+3,3,18,0x152124);box(60,y+9,3,12,green);
  for(let x=78;x<504;x+=15)box(x,y,1,26,0x263543);
  const tx=j===4?lamp:j<=1?0x85d8ed:j<4?0xd0aedb:0x93e1bd;
  let x=78+Math.round(rand()*20);
  while(x<476){
   const w=Math.min(504-x,Math.floor(32+rand()*137));
   box(x,y,w,25,tint);box(x,y,w,2,tx);box(x,y+13,w,1,0x9da9ad);
   let e=.24;
   for(let i=1;i<w-1;i++){
    if(rand()<.093)e=rand()*.92+.08;
    const v=Math.floor((.92+.17*rand())*(.24+rand()*.76)*10*e);
    box(x+i,y+13-v,1,v*2+1,tx);
   }
   x+=w+Math.round(rand()*19)+1;
  }
 }
 // Independent analyser: graticule, channel selectors and scales.
 label('STEREO PROGRAMME',521,31,1,bone);label('PEAK  DBFS',834,31,1,lamp);
 for(let j=0;j<10;j++){
  const y=50+21*j;
  box(546,y,450,1,0x304454);
  label('-'+String(j*6),519,y-3,1,silver);
 }
 for(let i=0;i<=15;i++){
  const u=546+i*30;
  box(u,50,1,190,0x253543);
  if(i<15&&i%2===0)label(['32','64','125','250','500','1K','4K','12K'][i/2],u,247,1,silver);
 }
 for(let j=0;j<2;j++){
  const x=1002+j*6;
  box(x,50,4,189,0x34434a);
  box(x,90+8*j,4,149-8*j,green);box(x,82+8*j,4,8,lamp);
 }
 // 24 channel console. Each strip has four banks of controls,
 // a calibrated throw and an individual piece of scribble tape.
 box(0,288,1022,360,0x151b21);
 for(let i=0;i<24;i++){
  const x=7+42*i;
  const tint=[0x52666e,0x42525c,0x56494c][i>>3];
  box(x,292,40,348,tint);box(x+2,293,36,1,silver);
  const gear=[0x94352c,0x36668b,0x317263,0x21282e];
  for(let j=0;j<4;j++){
   const cx=x+20,y=309+29*j;
   for(const side of [-1,1])for(let k=0;k<3;k++)box(cx+14*side-1,y-6+6*k,3,1,silver);
   dot(cx+2,y+3,11,0x101314);dot(cx,y-1,11,0x9e9d92);
   dot(cx,y,11,0x1f2428);dot(cx,y-2,9,gear[j]);
   const a=rand()*4-2;
   box(cx+Math.sin(a)*6-1,y-Math.cos(a)*6-3,3,4,bone);
  }
  for(const j of [0,1]){
   box(x+4+16*j,416,14,12,0x282b2e);
   box(x+5+16*j,416,12,10,j?(i%7===0?rust:0xc7ab7c):0xb5c1c1);
  }
  label('PGM',x+12,432,1,0xd5e3e3);
  box(x+17,451,6,112,0x11171d);box(x+18,451,1,111,0x030b0e);
  for(let j=0;j<23;j++){
   const l=j%5?4:8;
   box(x+15-l,452+j*5,l,1,bone);
   box(x+25,452+j*5,5,1,0xa6b9bb);
  }
  box(x+4,573,32,15,bone);label(String(i+1).padStart(2,'0'),x+14,577,1,night);
  box(x+8,596,24,15,0x292e32);box(x+10,597,20,11,i%4?0xa35244:0xd36c49);
  box(x+8,615,24,15,0x232727);box(x+10,616,20,11,0x8aaca0);
 }
 // Two-way monitor, turned bezel, rubber surround and dust cap.
 box(0,648,240,376,0x27292b);
 for(let i=0;i<12;i++)box(1+i,650+i,238-i*2,372-i*2,i===1?0x4c5154:i===2?0x101519:0x222528);
 for(let y=Math.max(first,660);y<Math.min(last,1015);y++)for(let x=12;x<228;x++){
  const dy=y-888,dx=x-120,d=Math.sqrt(dx*dx+dy*dy),az=(dy+.57*dx)/(d+.1);
  let c=0;
  if(d<103){
   let v=31-az*6;
   if(d>99)v=78-az*15;
   else if(d>89)v=13+7*Math.cos((d-89)*.57)-az*4;
   else if(d>72)v=34+17*Math.cos((d-78)*.39)-az*9;
   else if(d>27){
    const h=1+.28*az+.025*Math.sin(d*1.3);
    c=Math.min(255,198*h|0)<<16|(154*h|0)<<8|(83*h|0);
   }else v=22-az*11+13*Math.cos(d*.057);
   if(!c)c=Math.round(v)*65793;
  }
  const t=Math.hypot(x-120,y-728);
  if(t<57)c=Math.floor(t<17?118+(y-728)*-3:t>53?72:22+14*Math.sin(t*.152))*65793;
  if(c)ink[pixel(x,y)]=tone(c);
 }
 for(const x of [21,219])for(const y of [668,1004])screw(x,y);
 for(const x of [50,190])for(const y of [818,958])screw(x,y);
 label('NP  08',102,1002,1,silver);dot(148,1005,2,green);
 // Each bay in the rack has a distinct unit, serial plate and vents.
 box(240,648,160,376,0x101214);
 const legends=['EXCITER','MONITOR','CODEC','MATRIX','LINE AMP','ROUTER','LIMITER','STEREO','CART','ON AIR'];
 for(let i=0;i<10;i++){
  const y=652+37*i;
  box(244,y,152,35,[0x26323b,0x3e4854,0x171f27,0x26282d][i%4]);
  label(legends[i],257,y+5,1,bone);
  for(const x of [249,391])screw(x,y+17);
  box(255,y+16,37,13,0x080e14);
  box(258,y+18,31,8,i%4===2?0x35594e:0x274963);
  for(let j=0;j<13;j++)box(297+4*j,y+18,2,10,0x12181c);
  for(let j=0;j<2;j++){dot(361+15*j,y+22,6,night);dot(361+15*j,y+21,4,silver);}
 }
 // Station identity on a linen sleeve. All colours are printed,
 // including in an unpowered office. Different departments flip it.
 box(400,648,621,375,0x101c21);box(405,653,611,365,0x1a3338);
 for(let x=411;x<1012;x+=5){
  const h=Math.round(12+rand()*99+Math.cos(x*.063)*11);
  box(x,968-h,3,h,0x27484c);
 }
 box(442,687,365,5,0xec7440);label('NORTH PIER BROADCASTING',442,712,2,0xded1b0);
 // Square-cut stems, a circular bowl and a centre notch.
 // Sample the logotype as outlines, independent of the LCD type.
 for(let j=0;j<100;j++){
  const v=(j+.5)/100;
  const u=Math.sqrt(Math.max(0,1-((v-.294)/.294)**2));
  const inner=Math.sqrt(Math.max(0,1-((v-.294)/.118)**2));
  const cut=(x,w,t=0xece6d3)=>{if(w>0)box(x,752+j,w,1,t);};
  cut(441,17);
  if(v<.588){
   if(v<.176||v>.412)cut(458,22+30*u);
   else cut(480+12*inner,30*u-12*inner);
  }
  if(v>.535)cut(475+(v-.535)*49,19);
  cut(531,(v<.168||v>.832)?63:v>.413&&v<.581?54:17);
  cut(609,v>.832?57:17);
  const z=(v-.5)*25;
  cut(698-z,17);cut(724+z,17);if(v>.62&&v<.78)cut(701,35);
  if(v<.605){cut(754+48*v,19);cut(811-48*v,19);}
  else cut(783,18);
  const ember=0xee7640;
  cut(852,v<.17?59:v>.43&&v<.6?53:17,ember);
  cut(926,16,ember);cut(986,16,ember);
  if(v<.705){cut(927+42*v,16,ember);cut(985-42*v,16,ember);}
 }
 for(let x=442;x<961;x+=6){
  const h=2+Math.floor((1+Math.cos(x*.045))*(5+12*rand()));
  box(x,912-h,4,h*2,0xf59954);
 }
 label('99 7  FM       NIGHT SERVICE',441,970,2,0xcdc5ad);
 dot(469,982,2,0xcdc5ad);
 printNotices(ink,first);
}
