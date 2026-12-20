import {sign,hang} from './signFittings.js';
import {pen,gauges,stock,cylinder} from './kit.js';
import {sine,cosine} from './scalar.js';
function place(s,d,f,kind,seat=0,bay=0,tag=''){
 return s.add(kind,stock(gauges(d.take(),kind)),f,seat,{bay,tag});
}
// A double-height auditorium with a steel roof on perimeter piers.
// Keep the middle free of columns, including when a car enters.
function auditorium(s,f,x,z){
 for(const sign of [-1,1])for(let j=0;j<=4;j++){
  const d=pen(x+sign*8,.15,z-10+j*5);
  d(-.25,0,-.25,.25,8.6,.25,6);
  d.send(s,'post',f,0,Math.min(3,j),{strength:12e6});
 }
 for(let j=0;j<4;j++){
  const d=pen(x,.15,z-10+j*5);
  d(-8.33,8.6,0,8.33,8.79,5,6);
  d(-8.33,8.79,0,8.33,8.86,5,43);
  d(-8,8.3,1.21,8,8.6,1.39,11);
  d(-8,8.3,3.61,8,8.6,3.79,11);
  for(const a of [-8,8])d(a-.23,8.86,0,a+.23,9.32,5,7);
  place(s,d,f,'slab',1,j);
  for(const sign of [-1,1]){
   const a=8*sign,b=a-sign*.22;
   d(a-.14,0,.25,a+.14,8.6,4.75,26);
   for(const u of [-1.38,0,1.38]){
    const v=2.5+u;
    d(a-.25,.38,v-.11,a+.25,8.6,v+.11,7);
   }
   for(const y of [.27,6.95,8.11])d(a-.3,y,.25,a+.3,y+.16,4.75,28);
   d(b-.06,.46,.25,b+.06,6.95,4.75,40);
   for(let k=0;k<3;k++){
    const c=b-sign*(.14+.04*k);
    d(c-.025,1.65+k*.27,2.22+.17*k,c+.025,5.22-.27*k,2.33+.17*k,k===1?18:55);
   }
   place(s,d,f,'wall',0,j);
  }
 }
 const back=pen(x,.15,z+10);
 back(-7.75,0,-.18,7.75,8.6,.18,26);
 for(const a of [-6,-3,0,3,6])back(a-.14,0,.18,a+.14,8.6,.36,7);
 place(s,back,f,'wall',0,3);
}
function boxOffice(s,f,x,z){
 const d=pen(x,.15,z-10,2),posters=[];
 d(-7.75,3.2,-.2,7.75,8.6,.2,28);
 for(const e of [-1,1]){
  const a=e*5.8;
  d(a-1.95,0,-.2,a+1.95,3.2,.2,35);
  d(a-1.43,.45,.2,a+1.43,2.79,.27,55);
  d(a-1.34,.54,.27,a+1.34,2.7,.3,33);
  posters.push(sign(d,e===1?'LUNA':'MARS',a,2.07,.3,.081,39));
  for(let j=0;j<22;j++){
   const y=(j-11)*.055,r=Math.sqrt(.61**2-(y+.0275)**2);
   d(a-r,1.36+y,.3,a+r,1.415+y,.33,e===1?41:38);
  }
  for(let i=0;i<5;i++){
   const u=e*(4.26+i*.71);
   d(u-.15,3.2,.2,u+.15,8.76-i*.29,.43,51);
   d(u-.039,4.82,.43,u+.039,8.39-i*.29,.475,55);
  }
 }
 hang(s,place(s,d,f,'wall'),2,...posters);
 // Walk either side of the ticket window into the red-carpet lobby.
 d(-1.23,0,-.38,1.23,1.12,.73,35);
 d(-1.32,1.12,-.43,1.32,1.23,.93,55);
 for(const a of [-1.14,-.48,.48,1.14]){
  d(a-.048,1.23,.64,a+.048,2.64,.73,55);
 }
 d(-1.15,1.23,.65,1.15,2.64,.68,10);
 d(-1.27,2.64,-.38,1.27,3.2,.78,35);
 const tickets=sign(d,'TICKETS',0,2.77,.78,.042,18);
 hang(s,place(s,d,f,'sash'),2,tickets);
 for(let j=0;j<5;j++){
  const w=6.91-.23*j,v=2.22+.23*j;
  d(-w,3.18,.2,w,3.34,v,35);
  d(-w,3.34,v-.24,w,4.52,v,55);
  for(const a of [-w,w-.13])d(a,3.34,.2,a+.13,4.52,v-.24,32);
 }
 d(-6,3.41,3.14,6,4.45,3.21,18);
 const marquee=sign(d,'A TRIP TO THE MOON',0,3.6,3.21,.095,56);
 for(const y of [3.26,4.53])d(-6.08,y,3.12,6.08,y+.086,3.25,52);
 for(let i=-19;i<=19;i++)for(const v of [.61,1.79,2.88]){
  const a=i*.294;
  d(a-.052,3.1,v,a+.052,3.18,v+.103,18);
 }
 hang(s,place(s,d,f,'awning',1,0,'brass canopy'),2,marquee);
 for(let j=0;j<4;j++){
  const w=3.93-.77*j;
  d(-w,4.53,-.29,w,9.44+j*.85,.45+j*.14,j%2?55:35);
 }
 // The stepped tower carries a vertical, individually cut neon sign.
 d(-1.26,4.53,.87,1.26,13.38,1.21,35);
 for(const u of [-1.16,1.16])d(u-.038,4.58,1.21,u+.038,13.28,1.26,18);
 const blade=[];
 for(let j=0;j<5;j++)blade.push(...sign(d,'ORBIT'[j],0,11.61-j*1.67,1.21,.193,52,1,.088));
 for(let i=0;i<3;i++)d(-.68+i*.57,13.38,.97,-.46+i*.57,14.05+(i===1?.61:0),1.18,55);
 hang(s,place(s,d,f,'awning',1,0,'illuminated sign'),2,blade);
}
function screening(s,f,x,z){
 const d=pen(x,.15,z+9.15,2);
 d(-7.57,0,-.57,7.57,.46,1.23,8);
 d(-6.22,.46,-.21,6.22,7.65,0,29);
 d(-5.95,1.17,0,5.95,7.38,.06,33);
 // Film still, built as contactable painted scenery on the screen.
 for(let j=0;j<62;j++){
  const y=(j-31)*.055,r=Math.sqrt(1.71**2-(y+.0275)**2);
  d(-1.37-r,4.87+y,.06,-1.37+r,4.925+y,.085,39);
 }
 for(let i=0;i<78;i++){
  const u=-5.95+i*11.9/78,h=1.88+.38*sine(.34*i)+.48*cosine(.19*i)+.78*Math.abs(sine(i*.13));
  d(u,1.17,.085,u+11.9/78,h,.11,35);
  if(i%3===0){
   const v=3.68+3.4*(.5+.5*cosine(i*7.4));
   if((u+1.37)**2+(v-4.87)**2>3.3)d(u,v,.06,u+.065,v+.065,.09,18);
  }
 }
 for(const e of [-1,1])for(let i=0;i<7;i++){
  const a=e*(5.93+i*.24);
  d(a-.12,.46,.07,a+.12,7.94,.28+.18*(i%2),i%2?38:32);
 }
 for(let i=-16;i<=16;i++){
  const a=i*.445,h=7.44-.31*Math.abs(cosine(i*.54));
  d(a-.223,h,.36,a+.223,8.22,.53,38);
  d(a-.223,h-.09,.36,a+.223,h,.54,55);
 }
 place(s,d,f,'wall',0,3);
 for(let j=0;j<8;j++){
  const v=z+5.4-j*1.34,y=(7-j)*.15;
  const r=pen(x,.15,v);
  if(y)r(-6.11,0,-.67,6.11,y,.67,48);
  for(const sign of [-1,1]){
   for(let k=0;k<6;k++){
    const u=sign*(1.31+k*.76);
    r(u-.18,y,-.12,u+.18,y+.4,.13,29);
    r(u-.33,y+.4,-.28,u+.33,y+.54,.33,38);
    r(u-.33,y+.54,-.32,u+.33,y+1.09,-.175,32);
    r(u-.29,y+1.09,-.32,u+.29,y+1.16,-.175,38);
    r(u-.37,y+.6,-.18,u-.31,y+.68,.29,9);
   }
   const a=sign*6.05;r(a-.045,y,-.52,a+.045,y+.032,-.19,18);
  }
  place(s,r,f,'furniture',0,Math.max(0,Math.min(3,Math.floor((v-z+10)/5))));
 }
 // Six shallow steps bridge the lobby to the back row.
 for(let i=0;i<6;i++)d(-5,0,13.79+i*.33,5,.9-.15*i,14.12+i*.33,48);
 place(s,d,f,'furniture',0,0);
}
// Twin louvred air handlers. Each machine, its intake and its service
// run sit on one roof bay so a severed roof takes the plant with it.
function roofPlant(s,f,x,z){
 for(const sign of [-1,1]){
  const d=pen(x+sign*4.35,9.01,z+2.55);
  for(const v of [-1.45,1.45])d(-1.35,0,v-.1,1.35,.18,v+.1,29);
  d(-1.22,.18,-1.73,1.22,1.41,1.73,36);
  for(let i=0;i<11;i++){
   const y=.35+i*.085;
   d(-1.09,y,-1.8,1.09,y+.047,-1.73,11);
  }
  for(const v of [-.83,.83]){
   cylinder(d,0,1.41,v,.77,.13,29,23);
   cylinder(d,0,1.54,v,.77,.055,54,23,.71);
   for(let j=-7;j<=7;j++){
    const u=j*.093,h=Math.sqrt(.71*.71-u*u);
    d(u-.017,1.54,v-h,u+.017,1.585,v+h,54);
   }
  }
  d(-.5,.37,-2.4,.5,1.06,-1.8,36);
  d(-.5,0,-2.4,.5,.37,-1.84,36);
  place(s,d,f,'prop',1,2);
 }
 const d=pen(x,9.01,z+7.4);
 d(-2.38,0,-1.72,2.38,2.46,1.72,7);
 d(-2.55,2.46,-1.85,2.55,2.64,1.85,28);
 d(-2.56,2.64,-1.86,2.56,2.72,1.86,43);
 d(-.66,0,-1.79,.66,2.21,-1.72,35);
 d(-.54,.98,-1.86,-.29,1.04,-1.79,55);
 d(-.53,2.25,-1.86,.53,2.35,-1.72,18);
 place(s,d,f,'wall',1,3);
}
export function orbit(s,x,z){
 const f=s.frame('Orbit Cinema');f.fitted=true;f.x=x;f.z=z;
 auditorium(s,f,x,z);boxOffice(s,f,x,z);screening(s,f,x,z);roofPlant(s,f,x,z);
}
