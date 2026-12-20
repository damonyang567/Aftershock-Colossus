import {U,rayBox,count} from './runs.js';
import {seams} from './seams.js';
import {plant} from './matter.js';

// The cutting edge is sampled by the size of the hole, 26 rows or
// more across it, on a power of two down to 640 cells per metre. Every row is
// a span that is drawn for the rest of the round. Solve a whole row
// against the swept cylinder and both round ends at once. A long
// straight tunnel through solid stone costs its perimeter, not its
// volume. Work stays local to the material actually crossed.
export function bore(runs,origin,dir,depth,rad){
 let pitch=.125;
 while(pitch<1&&26*pitch<=rad*U)pitch*=2;
 const keep=[],cut=[],padded=[];
 const [x,y,z]=origin,[u,v,w]=dir;
 const ix=1/(u||1e-14),iy=1/(v||1e-14),iz=1/(w||1e-14);
 // Sweep in the most axial direction. Solve along the least axial
 // one so the quadratic stays well conditioned, even for a level cut.
 const abs=dir.map(Math.abs),i=abs[0]>=abs[1]&&abs[0]>=abs[2]?0:abs[1]>=abs[2]?1:2;
 const j=abs[(i+1)%3]>=abs[(i+2)%3]?(i+1)%3:(i+2)%3,k=3-i-j;
 const a=dir[i],b=dir[j],c=dir[k],cx=origin[i]*U,cy=origin[j]*U,cz=origin[k]*U;
 const end=depth*U,r=rad*U,r2=r*r,ex=a*end,ey=b*end,ez=c*end;
 const den=a*a+b*b,inv=1/den,slope=b/a,spread=r*Math.sqrt(den)/Math.abs(a);
 const begin=cx+Math.min(0,ex)-r,finish=cx+Math.max(0,ex)+r;
 const lean=abs[j]/abs[i];
 // A true axial pass has one unchanging cross-section between the
 // round end caps. Sweep that interior in a single interval, leaving
 // every boundary row and both caps at the original pitch.
 const axial=b===0&&c===0&&Math.abs(a)===1;
 const first=cx+Math.min(0,ex),last=cx+Math.max(0,ex);
 const axialEnd=Math.floor(last/pitch)*pitch;
 let cells=0;
 for(const h of runs){
  if(h[6]===1||h[i]>=finish||h[i+3]<=begin){keep.push(h);continue;}
  for(let t=0;t<3;t++){padded[t]=h[t]-r;padded[t+3]=h[t+3]+r;}
  if(!rayBox(padded,x,y,z,ix,iy,iz,depth)){keep.push(h);continue;}
  // A spray of leaves has no cut face. The edge severs the twig, so
  // the whole spray drops and a crown never holds more than it grew.
  if(plant(h[6])){cut.push(h);cells+=count(h);continue;}
  const L=h[i],H=h[i+3],B=h[j],T=h[j+3],A=h[k],Z=h[k+3];
  const prior=keep.length,previous=cells;
  // Each output box is maximal along the scan direction before the
  // final three-way merge. Runs outside the circular boundary stay whole.
  let row=[],last=[],kinds=[],was=[],used=0,walk=0;
  function rect(l,hx,y0,y1,z0,z1,carved){
   if(z1<=z0||y0>=y1||l>=hx)return;
   while(walk<last.length&&(last[walk][j]<y0||last[walk][j]===y0&&last[walk][k]<z0))walk++;
   const e=last[walk];
   kinds[used]=carved;
   if(e&&was[walk]===carved&&e[j]===y0&&e[j+3]===y1&&e[k]===z0&&e[k+3]===z1&&e[i+3]===l){
    e[i+3]=hx;row[used++]=e;walk++;
   }else{
    const q=h.slice();if(h[6]===7||h[6]===25||h[6]===26)q[11]=h[11]||h;
    q[i]=l;q[i+3]=hx;q[j]=y0;q[j+3]=y1;q[k]=z0;q[k+3]=z1;
    row[used++]=q;(carved?cut:keep).push(q);
   }
  }
  function give(l,hx,lo,hi,left,right){
   if(hi<=lo)return;
   if(right<=left){rect(l,hx,lo,hi,A,Z,false);return;}
   rect(l,hx,lo,hi,A,left,false);rect(l,hx,lo,hi,left,right,true);rect(l,hx,lo,hi,right,Z,false);
   cells+=(hx-l)*(hi-lo)*(right-left);
  }
  let l=Math.max(L,Math.floor(begin/pitch)*pitch);
  const stop=Math.min(H,Math.ceil(finish/pitch)*pitch);
  if(l>L)rect(L,l,B,T,A,Z,false);
  while(l<stop){
   // Keep the entry lip fine. Deep inside a long oblique bore, step
   // along its length less often as the projected footprint shrinks.
   const into=(l-cx)/a-.14*U;
   const step=lean<.005||into<=6?pitch:Math.min(1,pitch*(into<24?2:into<80?4:8));
   let hx=Math.min(stop,(Math.floor(l/step)+1)*step);
   if(axial&&l>=first&&hx<axialEnd)hx=Math.min(stop,axialEnd);
   const px=(l+hx)*.5-cx,mid=cy+px*slope;
   const low=Math.max(B,Math.floor((mid-spread)/step)*step);
   const high=Math.min(T,Math.ceil((mid+spread)/step)*step);
   let start=B,left=0,right=0;
   used=0;walk=0;
   let t=low;
   while(t<high){
    const top=Math.min(high,(Math.floor(t/step)+1)*step);
    const py=(t+top)*.5-cy,off=px*b-py*a;
    const h2=r2-off*off*inv;
    let q=0,Q=0;
    if(h2>0){
     const dot=px*a+py*b,centre=c*dot*inv,d=Math.sqrt(h2*inv);
     let g=centre-d,G=centre+d;
     const first=dot+c*g,second=dot+c*G;
     if(first<0||second<0){
      const sq=r2-px*px-py*py;
      if(sq<=0){g=1;G=0;}
      else{const h=Math.sqrt(sq);if(first<0)g=-h;if(second<0)G=h;}
     }
     if(g<G&&(first>end||second>end)){
      const sq=r2-(px-ex)**2-(py-ey)**2;
      if(sq<=0){g=1;G=0;}
      else{const h=Math.sqrt(sq);if(first>end)g=ez-h;if(second>end)G=ez+h;}
     }
     if(g<G){
      q=Math.max(A,Math.floor((cz+g)/step+.5)*step);Q=Math.min(Z,Math.ceil((cz+G)/step-.5)*step);
      if(Q<=q){q=0;Q=0;}
     }
    }
    if(q!==left||Q!==right){
     give(l,hx,start,t,left,right);
     start=t;left=q;right=Q;
    }
    t=top;
   }
   if(right>left&&high<T){give(l,hx,start,high,left,right);start=high;left=right=0;}
   give(l,hx,start,T,left,right);
   row.length=used;const temp=last;last=row;row=temp;const flags=was;was=kinds;kinds=flags;l=hx;
  }
  if(previous===cells){keep.length=prior;keep.push(h);continue;}
  if(stop<H){const q=h.slice();if(h[6]===7||h[6]===25||h[6]===26)q[11]=h[11]||h;q[i]=stop;keep.push(q);}
 }
 return {keep:cells?seams(keep):runs,cut:cut.length>20?seams(cut):cut,cells};
}
