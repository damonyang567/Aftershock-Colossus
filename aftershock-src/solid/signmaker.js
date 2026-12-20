// Raised capitals in the same 12.5 mm stock as their enamel backing.
// Like the hotel sign, give the bowls, stems and side bearings their own
// proportions. The ferry has flared terminals, the shops heavier strokes.
// Coordinates are hundredths of the cap height, read from baseline up.
import {U} from './runs.js';
export const widths={0:65,7:65,A:88,B:74,C:82,D:81,E:67,F:64,G:84,H:79,I:32,J:62,K:80,L:64,M:96,N:82,
 O:87,P:71,Q:87,R:78,S:72,T:78,U:80,V:88,W:112,X:84,Y:84,Z:75};
const kern={EA:-3,AS:-2,ST:-4,FE:-2,RY:-5,TI:-2,ET:-2,TS:-3,WO:-5,LO:-3,SA:-2,AI:-2,KE:-3};
// Outer and inner tangent stations of the two turns of an S. Intersect
// the outline as one loop, including the diagonal of the spine.
const snake=[0,12,7,25,14,19,23,15,35,13,46,14,54,18,57,23,57,29,54,34,
 47,38,23,45,13,49,6,56,2,65,2,76,5,84,10,91,18,96,27,99,38,100,
 50,99,61,95,70,89,63,77,54,83,45,86,36,87,27,86,20,83,17,78,
 17,71,20,66,27,62,50,55,60,51,68,44,72,35,72,24,69,15,63,8,54,3,
 45,1,34,0,21,1,10,5];

function pattern(c,height,width,serif){
 const w=widths[c],heavy=c==='0'?11:serif?16:15,thin=serif?8:14;
 const rows=[],ranges=[];
 let active=[],next=[];
 let y=0;
 function fill(a,b){
  const l=Math.max(0,Math.round(a*width/w)),h=Math.min(width,Math.round(b*width/w));
  if(l<h)ranges.push([l,h]);
 }
 function bar(a,b,l,h){if(y>=l&&y<h)fill(a,b);}
 function stem(x,t=heavy,top=true,bottom=true){
  const v=Math.min(top?100-y:100,bottom?y:100);
  const end=serif?Math.max(0,Math.min(7,(10-v)*1.3)):0;
  fill(x-end,x+t+end);
 }
 function slant(a,b,l,h,t){
  if(y<l||y>=h)return;
  const x=a+(b-a)*(y-l)/(h-l);
  fill(x-t*.5,x+t*.5);
 }
 // Elliptical outer and inner boundaries use different widths, leaving
 // a horizontal hairline and a heavier vertical, as in the cast originals.
 const arc=(a,b,t)=>a*Math.sqrt(Math.max(0,1-t*t/(b*b)));
 function bowl(center,mid,radius,depth,left,right){
  const v=y-mid;if(Math.abs(v)>depth)return;
  const out=arc(radius,depth,v),inside=arc(radius-heavy,depth-thin,v);
  if(!inside)fill(left?center-out:stemX,right?center+out:center);
  else{
   if(left)fill(center-out,center-inside);
   if(right)fill(center+inside,center+out);
  }
 }
 const stemX=serif?7:0;
 for(let j=0;j<height;j++){
  y=(j+.5)*100/height;ranges.length=0;
  const l=stemX,r=w-l;
  if(c==='7'){
   bar(0,w,85,100);
   if(y<85)fill(9+38*y/85,26+39*y/85);
  }else if(c==='0'){
   bowl(w*.5,50,w*.5,50,true,true);
  }else if(c==='E'||c==='F'||c==='L'){
   stem(l);
   if(c!=='F'){bar(l,w,0,thin);if(serif)bar(w-6,w,thin,21);}
   if(c!=='L'){
    bar(l,w,100-thin,100);bar(l,w-9,52-thin*.5,52+thin*.5);
    if(serif){bar(w-6,w,79,100-thin);bar(w-15,w-9,41,63);}
   }
  }else if(c==='I'){
   stem((w-heavy)*.5);bar(0,w,0,thin);bar(0,w,100-thin,100);
  }else if(c==='T'){
   stem((w-heavy)*.5,heavy,false);bar(0,w,100-thin,100);
   if(serif){bar(0,6,79,100);bar(w-6,w,79,100);}
  }else if(c==='J'){
   if(y<31)bowl(31,31,31,31,true,true);
   else stem(w-heavy,heavy,true,false);
   if(serif)bar(23,w,94,100);
  }else if(c==='V'){
   slant(44,8,0,100,17);slant(44,80,0,100,thin+2);
   if(serif){bar(0,28,95,100);bar(w-24,w,95,100);}
  }else if(c==='Z'){
   bar(0,w,0,thin);bar(0,w,100-thin,100);
   slant(10,w-10,thin/2,100-thin/2,18);
  }else if(c==='A'){
   slant(8,42,0,100,thin+2);slant(80,45,0,100,heavy);
   bar(20,67,28,28+thin);
   if(serif){bar(0,25,0,5);bar(w-26,w,0,5);}
  }else if(c==='O'||c==='C'||c==='G'||c==='Q'){
   const right=c==='O'||c==='Q'||y<26||y>74;
   bowl(w*.5,50,w*.5,50,true,right);
   if(c==='Q')slant(w-9,45,0,33,16);
   if(c==='G'){bar(w-15,w,14,49);bar(w-36,w,49-thin,49);}
  }else if(c==='P'||c==='R'||c==='D'||c==='B'){
   stem(l);
   if(c==='D')bowl(33,50,w-33,50,false,true);
   else if(c==='B'){
    bowl(37,26,w-37,26,false,true);
    bowl(36,74,w-39,26,false,true);
   }else{
    bowl(37,70,34,30,false,true);
    if(c==='R'){
     slant(w-9,38,0,46,17);
     if(serif)bar(w-19,w,0,5);
    }
   }
  }else if(c==='S'){
   const cuts=[];
   for(let k=0,a=snake.length-2;k<snake.length;a=k,k+=2){
    const b=snake[a+1],t=snake[k+1];
    if((b>y)!==(t>y))cuts.push(snake[a]+(snake[k]-snake[a])*(y-b)/(t-b));
   }
   cuts.sort((a,b)=>a-b);
   for(let k=0;k<cuts.length;k+=2)fill(cuts[k],cuts[k+1]);
  }else if(c==='U'){
   if(y<38)bowl(w*.5,38,w*.5,38,true,true);
   else{stem(0,heavy,true,false);stem(w-heavy,heavy,true,false);}
  }else if(c==='Y'){
   slant(42,8,37,100,17);slant(43,76,37,100,thin+2);
   if(y<42)stem(34,16,false);
   if(serif){bar(0,26,95,100);bar(w-24,w,95,100);}
  }else if(c==='K'){
   stem(l);slant(l+8,w-11,38,100,20);slant(w-10,36,0,58,20);
   if(serif){bar(w-25,w,0,5);bar(w-25,w,95,100);}
  }else if(c==='W'){
   slant(29,8,0,100,16);slant(30,56,0,87,thin);
   slant(82,56,0,87,16);slant(83,104,0,100,thin);
   if(serif){bar(0,28,95,100);bar(w-25,w,95,100);}
  }else if(c==='H'||c==='N'||c==='M'){
   stem(l);stem(r-heavy);
   if(c==='H')bar(l,r,50-thin*.5,50+thin*.5);
   else if(c==='N')slant(r-8,l+8,0,100,18);
   else{slant(48,l+9,19,100,15);slant(48,r-9,19,100,15);}
  }else if(c==='X'){
   slant(10,w-10,0,100,17);slant(w-10,10,0,100,17);
  }
  // Unite the joins before they become physical material. A long
  // straight stroke needs just one box, whatever its height.
  ranges.sort((a,b)=>a[0]-b[0]);
  for(let i=0;i<ranges.length;){
   const a=ranges[i++];let end=a[1];
   while(i<ranges.length&&ranges[i][0]<=end)end=Math.max(end,ranges[i++][1]);
   let strip=null;
   for(const p of active)if(p[0]===a[0]&&p[2]===end){strip=p;break;}
   if(strip)strip[3]=j+1;
   else{strip=[a[0],j,end,j+1];rows.push(strip);}
   next.push(strip);
  }
  const swap=active;active=next;next=swap;next.length=0;
 }
 return rows;
}
const library=new Map();
export function raised(d,text,x,y,z,height,tracking,serif=false){
 const h=Math.round(height*U),glyphs=[];let at=0,prior='';
 for(const c of text){
  if(!widths[c]){at+=Math.round(h*.38);prior=c;continue;}
  const w=Math.round(widths[c]*h*.01);
  const id=c+':'+h+':'+(+serif);
  let rows=library.get(id);
  if(!rows){rows=pattern(c,h,w,serif);library.set(id,rows);}
  if(prior)at+=Math.round(h*(tracking+(kern[prior+c]||0)*.01));
  glyphs.push([at,rows,c,w]);at+=w;prior=c;
 }
 const left=x-Math.round(at*.5)/U;
 const title=[];
 for(const [offset,rows,c,w] of glyphs){
  const stock=[];
  for(const [a,b,r,t] of rows)
   stock.push(d(left+(offset+a)/U,y+b/U,z,left+(offset+r)/U,y+t/U,z+.0375,41));
  // Condense the round die to the narrower tabular zero.
  const key=c==='0'?'o':serif?c:c.toLowerCase();
  title.push({key,stock,w,h,width:c==='0'?widths.O:widths[c],a:rows[0][0],b:rows[0][1]});
 }
 return title;
}
