// Castings and stamped lettering on the King Street intersection.
// These profiles use the same stock grid as a kerb or a wall, including
// the operating nut, chain links, grate openings and each sign stroke.
import {pen,stock} from './kit.js';
import {merge,properties,S} from './runs.js';
import {valve} from './reservoir.js';
import {valveProfile} from './streetshell.js';

// Small, condensed highway lettering. Stroke centres are laid out on a
// 9 by 14 field. Draw the shared endpoints only once at each intersection.
const strokes={
 '8':[[4.5,7,2.5,6,1.5,4.5,1.5,3,3,1.5,6,1.5,7.5,3,7.5,4.5,6.5,6,4.5,7,2,8,1,10,1.5,11.5,3.5,13,5.5,13,7.5,11.5,8,10,7,8,4.5,7]],
 A:[[1,13,4,1,5,1,8,13],[2.5,9,6.5,9]],
 V:[[1,1,4,13,5,13,8,1]],
 E:[[8,1,1,1,1,13,8,13],[1,7,7,7]],
 I:[[2,1,7,1],[4.5,1,4.5,13],[2,13,7,13]],
 K:[[1,1,1,13],[8,1,1,8],[4,5,8,13]],
 N:[[1,13,1,1,8,13,8,1]],
 O:[[1,4,1.5,2.5,3,1,6,1,7.5,2.5,8,4,8,10,7.5,11.5,6,13,3,13,1.5,11.5,1,10,1,4]],
 G:[[8,4,7,2,5.5,1,3,1,1.5,2.5,1,4,1,10,1.5,11.5,3,13,6,13,8,11.5,8,7,5,7]],
 S:[[7.5,3,6,1.5,3,1.5,1,3,1,5,2,6,7,8,8,9,8,11,6,12.5,3,12.5,1,11]],
 T:[[.75,1,8.25,1],[4.5,1,4.5,13]],
 W:[[.75,1,2.5,13,4.5,5,6.5,13,8.25,1]],
 Y:[[1,1,4.5,7,8,1],[4.5,7,4.5,13]]
};
const type=new Map();
function letter(c,w,h){
 const key=c+w+'/'+h;
 if(type.has(key))return type.get(key);
 const p=new Uint8Array(w*h),rows=[];
 for(const line of strokes[c])for(let k=2;k<line.length;k+=2){
  const x=line[k-2]*w/9,y=line[k-1]*h/14,dx=line[k]*w/9-x,dy=line[k+1]*h/14-y;
  const r=1.1*h/14;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=i+.5-x,v=j+.5-y,t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)));
   if((u-t*dx)**2+(v-t*dy)**2<=r*r)p[j*w+i]=1;
  }
 }
 for(let j=0;j<h;j++){
  for(let i=0;i<w;){
   if(!p[j*w+i]){i++;continue;}
   const x=i++;while(i<w&&p[j*w+i])i++;
   rows.push([x,h-j-1,i,h-j]);
  }
 }
 type.set(key,rows);return rows;
}
export function legend(d,word,x,y,z,w,h,m,space){
 for(const c of word){
  for(const a of letter(c,w,h))
   d((x+a[0])*S,(y+a[1])*S,z,(x+a[2])*S,(y+a[3])*S,z+S,m);
  x+=w+space;
 }
}

// A circular course is built from integer chords. Its centre is snapped
// once, so the two opposite lips retain exactly the same wall thickness.
function course(d,y,r,h,m,cap=false){
 // Each of the five bonnet courses shares ten meridians. Alternate
 // the unpacked seam bit to keep equal-width neighbour strips distinct.
 if(!cap&&y>=51&&y<61){
  for(let j=-5;j<5;j++){
   const e=Math.round(r*Math.sqrt(1-((j+.5)/5)**2));
   d(-e,y,Math.round(r*j/5),e,y+h,Math.round(r*(j+1)/5),m)[10]=2048+32*r+(j&1)*1024;
  }
  return;
 }
 for(let j=-r;j<r;j++){
  const e=Math.round(Math.sqrt(r*r-(j+.5)*(j+.5)));
  d(-e,y,j,e,y+h,j+1,m)[10]=2048+32*r+(cap?512:0);
 }
}
export function hydrant(s,x,z,black=false){
 const p=pen(Math.round(x*80)*S,.15,Math.round(z*80)*S,z<0?0:x>15?3:1);
 const d=(l,b,k,r,t,f,m)=>p(l*S,b*S,k*S,r*S,t*S,f*S,m);
 const ring=(h,r,H,m=32)=>course(d,h,r,H,m);
 // Barrel flange, reinforcing ribs and a bolted bonnet. The short
 // neck under each cap is part of the pipe when a car shears it.
 ring(0,14,5,29);ring(5,15,2);ring(7,12,2);ring(9,8,39,29);ring(9,10,39);
 for(const u of [-1,1]){
  for(const v of [-1,1])d(7*u-1,8,7*v-1,7*u+1,48,7*v+1,32);
  d(-1,9,10*u-1,1,46,10*u+1,32);
 }
 ring(46,11,2);ring(48,13,3);ring(51,11,4);
 ring(55,10,2);ring(57,9,2);ring(59,7,1);ring(60,5,1);
 ring(61,4,1,29);d(-2,62,-2,2,66,2,55);
 for(const u of [-1,1])for(const v of [-1,1]){
  for(const y of [7,51]){
   const a=10*u,b=v*6;
   d(a-1,y,b-1,a+1,y+2,b+1,29);
  }
 }
 for(const sign of [-1,0,1]){
  const side=(l,b,k,r,t,f,m)=>{
   if(!sign)return d(l,k+33,b,r,f+33,t,m);
   if(sign>0)return d(b,k+33,l,t,f+33,r,m);
   return d(-t,k+33,l,-b,f+33,r,m);
  };
  const reach=sign?16:18;
  course(side,8,sign?5:6,reach-11,32,true);
  course(side,reach-3,sign?6:7,1,29,true);
  course(side,reach-2,sign?6:7,2,32,true);
  course(side,reach,sign?5:6,1,32,true);
  side(-2,reach+1,-2,2,reach+3,2,55);
 }
 // A captive cap chain hangs from the bonnet to the pumper socket.
 for(let j=0;j<11;j++){
  const x=10+Math.min(4,j),y=48-2*j,z=4+j;
  d(x-1,y-2,z,x+1,y,z+2,j%2?29:30);
 }
 for(let j=0;j<6;j++){
  const x=14-2*j,z=14+Math.min(3,j);
  d(x-2,25+Math.floor(j*.5),z,x,27+Math.floor(j*.5),z+2,j%2?29:30);
 }
 const runs=merge(stock(p.take()));
 // The occupied shell is hollow. Keep the original roughly 210 kg
 // loaded weight even where the decorative cap encloses a full solid.
 if(black)for(const a of runs)if(a[6]===32)a[6]=29;
 const fraction=Math.min(1,209.6/properties(runs).kg);
 for(const a of runs){a[7]=0;a[8]=fraction;}
 const part=s.add('prop',runs);
 part.surface=valveProfile(runs,x,z,black);
 (s.valveForms??=[]).push(part.surface);
 valve(part,x,.513,z);
}

export function grating(s,x,z){
 const d=pen(x,0,z);
 d(0,0,-.15,.6,S,.15,29);
 for(const a of [-.15,.125])d(0,S,a,.6,2*S,a+.025,30);
 for(const a of [0,.2875,.575])d(a,S,-.125,a+.025,2*S,.125,11);
 for(let i=0;i<5;i++)for(const a of [.05,.3375]){
  const u=a+i*.05;
  d(u,S,-.125,u+.025,2*S,.125,11);
 }
 s.add('road',d.take(),null,0,{pinned:true});
}
export function accessCover(s,x,z){
 const p=pen(Math.round(x*80)*S,0,Math.round(z*80)*S);
 const d=(l,b,k,r,t,f,m)=>p(l*S,b*S,k*S,r*S,t*S,f*S,m);
 // Chord the circular foundry rim, keeping a dark recessed seam.
 for(let j=-14;j<14;j++){
  const u=2*j+1;
  const a=Math.round(Math.sqrt(28*28-u*u));
  const b=Math.round(Math.sqrt(Math.max(0,25*25-u*u)));
  d(-a,0,2*j,a,1,2*j+2,29);
  if(b<a){
   if(b===0)d(-a,1,2*j,a,2,2*j+2,30);
   else{d(-a,1,2*j,-b,2,2*j+2,30);d(b,1,2*j,a,2,2*j+2,30);}
  }
 }
 for(let j=-4;j<=4;j++){
  const w=Math.floor(Math.sqrt(23*23-(5*Math.abs(j)+1)**2));
  d(-w,1,j*5-1,w,2,j*5+1,11);
 }
 s.add('road',merge(p.take()),null,0,{pinned:true});
}
