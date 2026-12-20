// Site draughting in metres. Right-handed local bays turn clockwise
// around the block: a facade facing +Z is side zero. Out is positive.
import {box,merge,subtract} from './runs.js';
import {transparent} from './matter.js';
// The outer profile is solid for cutting and contact. Its mass follows
// the stock it is made of. Shell fractions are inherited by cut cells.
export function gauges(runs,kind){
 for(const a of runs){
  if(a[8]!=null)continue;
  const m=a[6];
  const u=a[3]-a[0],v=a[4]-a[1],w=a[5]-a[2];
  const thickness=Math.min(u,v,w)*.0125;
  const skin=t=>Math.min(1,t/thickness);
  const tube=t=>1-Math.max(0,1-t*160/u)*Math.max(0,1-t*160/v)*Math.max(0,1-t*160/w);
  if(m===10||m===47)a[8]=skin(.0105);
  else if(kind==='fixture'){
   a[8]=m===18||m===52?skin(.005):m===29?skin(.0018):skin(.00115);
  }else if(kind==='sash'&&(m===55||m===54||m===11||m===29))a[8]=tube(.0027);
  else if(kind==='prop'&&(m===11||m===36||m===54))a[8]=Math.max(.052,tube(.00214));
  else if(kind==='awning'&&(m===29||m===11||m===55||m===35))a[8]=tube(.0034);
  else if(kind==='trim'&&(m===29||m===54||m===55||m===11))a[8]=tube(.0038);
  else if((kind==='wall'||kind==='furniture')&&[31,32,33,34,35,36,55,54,56].includes(m))a[8]=Math.max(.132,tube(.0039));
  else if(kind==='furniture'&&(m===8||m===40))a[8]=Math.max(.19,tube(.019));
  else if(kind==='furniture'&&(m===39||m===46))a[8]=.39;
  else if(kind==='tank'&&m===11)a[8]=tube(.008);
  else if(m===49)a[8]=skin(.035);
 }
 return runs;
}
function stockBounds(out,i,end){
 const b=out[i];
 let x=b[0],y=b[1],z=b[2],u=b[3],v=b[4],w=b[5];
 for(let k=i+1;k<end;k++){
  const q=out[k];
  if(q[0]<x)x=q[0];if(q[1]<y)y=q[1];if(q[2]<z)z=q[2];
  if(q[3]>u)u=q[3];if(q[4]>v)v=q[4];if(q[5]>w)w=q[5];
 }
 return [x,y,z,u,v,w];
}
// Trim a rail, trim piece or cover to the stock it meets. Earlier
// solids own their cells. This leaves no hidden second layer of mass
// at a mitre, and a cut cannot reveal coincident backing material.
export function stock(runs,against=[]){
 const out=against.slice(),scrap=[];
 // Earlier fragments never move. Bound each complete group of eight
 // the first time we reach it. Short jobs scan directly, as does the
 // unfinished tail. A disjoint group cannot cut any piece of a.
 const groups=runs.length>=8?[]:null;
 for(const a of runs){
  const x=a[0],y=a[1],z=a[2],X=a[3],Y=a[4],Z=a[5];
  let fresh=null,rest=null;
  scan:for(let i=0;i<out.length;){
   let end=out.length;
   if(groups&&i+8<=end){
    end=i+8;
    const group=i>>>3;
    if(!groups[group])groups[group]=stockBounds(out,i,end);
    const g=groups[group];
    if(x>=g[3]||X<=g[0]||y>=g[4]||Y<=g[1]||z>=g[5]||Z<=g[2]){i=end;continue;}
   }
   for(;i<end;i++){
    const b=out[i];
    if(x>=b[3]||X<=b[0]||y>=b[4]||Y<=b[1]||z>=b[5]||Z<=b[2])continue;
    if(!fresh){fresh=[a];rest=[];}
    for(const q of fresh)subtract(q,b,rest,scrap);
    scrap.length=0;
    if(!rest.length){fresh.length=0;break scan;}
    const t=fresh;fresh=rest;rest=t;rest.length=0;
   }
  }
  if(!fresh)out.push(a);else for(const q of fresh)out.push(q);
 }
 return out.slice(against.length);
}
// A window opening is cut in the same integer grid that is sent to
// the renderer. A frame owns the joint, glass stops at the frame,
// and both stop at the masonry. This still leaves each lite cuttable.
// Gauge the original profiles before trimming a small return.
export function sash(site,d,frame,seat,bay,reveal){
 const pieces=gauges(d.take(),'sash');
 const bars=[],panes=[];
 for(const a of pieces)(transparent(a[6])?panes:bars).push(a);
 const joined=stock(bars.concat(panes),reveal?.peek()||[]);
 return site.add('sash',joined,frame,seat,{bay});
}
export function pen(x=0,y=0,z=0,side=0){
 let runs=[];
 function draw(l,b,k,h,t,f,m){
  if(h<=l||t<=b||f<=k)return;
  if(side===0)runs.push(box(x+l,y+b,z+k,x+h,y+t,z+f,m));
  else if(side===1)runs.push(box(x+k,y+b,z-h,x+f,y+t,z-l,m));
  else if(side===2)runs.push(box(x-h,y+b,z-f,x-l,y+t,z-k,m));
  else runs.push(box(x-f,y+b,z+l,x-k,y+t,z+h,m));
  return runs[runs.length-1];
 }
 draw.take=()=>{const result=runs;runs=[];return result;};
 draw.paint=(...args)=>draw(...args);
 draw.send=(site,kind,frame=null,seat=0,bay=-1,flag={})=>site.add(kind,frame?gauges(draw.take(),kind):draw.take(),frame,seat,{bay,...flag});
 return draw;
}
// Monoline architectural lettering. Runs, including the strokes and
// reveal behind the sign, take part in aiming and in a fracture.
export const glyph={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[15,16,16,19,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],
 J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 0:[14,17,17,17,17,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],
 4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],
 8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],'+':[0,4,4,31,4,4,0],'-':[0,0,0,31,0,0,0]
};
export function letters(d,text,x,y,z,pitch,mat,spacing=1,depth=.0375){
 const off=x-((5+spacing)*text.length-spacing)*pitch*.5;
 for(let i=0;i<text.length;i++){
  const g=glyph[text[i]];if(!g)continue;
  for(let j=0;j<7;j++){
   let k=0;const h=y+(6-j)*pitch;
   while(k<5){
    if(!(g[j]&(16>>k))){k++;continue;}
    const start=k++;while(k<5&&(g[j]&(16>>k)))k++;
    const base=off+i*(5+spacing)*pitch;
    d(base+start*pitch,h,z,base+k*pitch,h+pitch,z+depth,mat);
   }
  }
 }
}
export function cylinder(d,x,y,z,r,h,m,n=12,inner=0){
 const step=r*2/n;
 for(let j=0;j<n;j++){
  const k=j*step-r,v=k+step*.5;
  const ext=Math.sqrt(Math.max(0,r*r-v*v));
  if(Math.abs(v)>=inner)d(x-ext,y,z+k,x+ext,y+h,z+k+step,m);
  else{
   const q=Math.sqrt(inner*inner-v*v);
   d(x-ext,y,z+k,x-q,y+h,z+k+step,m);d(x+q,y,z+k,x+ext,y+h,z+k+step,m);
  }
 }
}
export function bench(d,x,y,z,w=1.8){
 for(const j of [-1,1]){
  const u=x+j*(w*.5-.19);
  d(u-.044,y,z-.185,u+.044,y+.43,z+.18,29);
  d(u-.044,y+.42,z-.24,u+.044,y+.94,z-.18,29);
  d(u-.035,y+.635,z-.2,u+.035,y+.69,z+.22,29);
 }
 for(let k=0;k<4;k++)d(x-w*.5,y+.43,z-.17+k*.11,x+w*.5,y+.48,z-.078+k*.11,8);
 for(let k=0;k<3;k++)d(x-w*.5,y+.57+k*.119,z-.18,x+w*.5,y+.67+k*.119,z-.137,8);
}
