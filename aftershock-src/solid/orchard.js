// Produce profiles in the local box of an individual, uncut piece.
// A polar cap and two alternating rings use twelve quads for a pear,
// a tomato or a squash. No points or faces are shared across stock.
import {hash} from './matter.js';
export function harvestForm(a,layout){
 if(layout===undefined||layout>=6||![3,23,31,32,35,38].includes(a[6])||a[8]===.058)return;
 const m=a[6],leaf=m===35&&a[8]===.018;
 const pear=layout===3,tomato=layout===1,melon=layout===5,squash=layout===2;
 const w=a[3]-a[0],h=a[4]-a[1],d=a[5]-a[2];
 const lemon=layout===4&&w>=h+3,orange=!lemon&&(layout===4||layout===0)&&(m===23||m===31);
 if(!leaf&&!lemon&&!orange&&!pear&&!tomato&&!melon&&!squash)return;
 // Derive bearing and ripeness independently from the original stock.
 // Breakage or a different draw order must never shuffle its neighbours.
 const points=[],faces=[],roll=hash(a[0],a[1],a[2]),blush=hash(a[2],a[0],a[1]);
 function point(x,y,z,i,j,k,tone=0){
  const u=i/w,v=j/h,r=k/d,s=127/Math.hypot(u,v,r);
  const normal=(Math.round(u*s)&255)|((Math.round(v*s)&255)<<8)|((Math.round(r*s)&255)<<16)|(tone<<24);
  return points.push([(a[0]+a[3]+w*x)/160,(a[1]+a[4]+h*y)/160,(a[2]+a[5]+d*z)/160,normal])-1;
 }
 function quad(i,j,k,l,paint,finish=0){
  const a=points[i],b=points[j],c=points[k],d=points[l];
  const x=b[0]-d[0],y=b[1]-d[1],z=b[2]-d[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
  const axis=Math.abs(ny)>=Math.max(Math.abs(nx),Math.abs(nz))?1:Math.abs(nx)>Math.abs(nz)?0:2;
  const positive=(axis===0?nx:axis===1?ny:nz)>0;
  faces.push([i,j,k,l,paint,2*axis+positive,finish]);
 }
 function axial(u,v,r,i,j,k,tone){
  if(!leaf&&(pear||tomato||orange))return point(v,u,-r,j,i,-k,tone);
  return w>d?point(u,v,r,i,j,k,tone):point(-r,v,u,-k,j,i,tone);
 }
 function band(a,b,paint,finish){
  for(let j=0;j<a.length;j++){
   const k=(j+1)%a.length;quad(a[j],a[k],b[k],b[j],paint,finish);
  }
 }
 function close(row,tip,reverse,paint,finish){
  for(let j=0;j<row.length;j+=2){
   const a=row[j],b=row[j+1],c=row[(j+2)%row.length];
   quad(tip,reverse?c:a,b,reverse?a:c,paint,finish);
  }
 }
 if(leaf){
  const blade=y=>[[-1,-.33,0],[-.16,.12,1],[1,-.32,0],[.15,.32,-.97]]
   .map(([u,v,t])=>axial(u,v+.13*y,t,.1*u,y,.48*t,(35^58)|(y>0?0:192)));
  const top=blade(1),back=blade(-1);
  quad(...top,35);band(back,top,35);quad(...back.reverse(),35);
 }else if(melon&&m===38){
  // The cut leans back and turns to the right, revealing a crescent
  // of striped rind. Pith, flesh and seeds follow the same knife plane.
  const haunch=[],edge=[],pith=[],heart=[];
  function cut(x,y,lift=0,u=0,v=0){
   return point(x,y,.25-.73*(x-.1)-.34*y+lift,.73+1.12*u,.34+1.12*v,1-.44*u-.2*v);
  }
  for(let j=0;j<12;j++){
   const t=Math.PI*(j-.5)/6,u=Math.cos(t)/.965925827,v=Math.sin(t)/.965925827;
   const x=.864*u-.061*v;
   haunch.push(point(-.177+.787*u-.032*v,-.042+.836*v,-.34-.426*u-.2*v,
    .81*u-.285,v-.211,-.42-.31*u-.141*v,(35^58)|(j%2?0:192)));
   edge.push(cut(.1+x,v,0,u,v));
   pith.push(cut(.106+.916*x,.91*v));
   heart.push(cut(.084+(.806+.023*v)*x,.015+.807*v));
  }
  close(haunch,point(-.307,-.106,-1,-.31,-.16,-1),true,35);
  band(haunch,edge,35);band(edge,pith,35);band(pith,heart,39);
  close(heart,cut(.084,.015),false,32,5);
  for(const [x,y] of [[-.35,.17],[-.22,.38],[.28,.48],[.5,-.06],[.42,-.25],[-.16,-.43]]){
   const seed=(u,v)=>cut(x+u*(x-.1)-v*y,y+u*y+v*(x-.1),.022);
   quad(seed(-.17,0),seed(.04,-.069),seed(.115,0),seed(.052,.071),56);
  }
 }else{
  const n=melon?8:6,finish=tomato||orange?5:0;
  const paint=orange?(blush>.57?31:23):tomato?(blush>.67?38:32):m;
  const low=[],high=[],angle=pear||tomato||orange?roll*5.82:0;
  const lean=roll-.5,turn=blush-.5;
  for(let j=0;j<n;j++){
   const t=angle+Math.PI*2*j/n,v=Math.cos(t),r=Math.sin(t);
   if(pear){
    // Full bell below a narrower, slightly eccentric, russet neck.
    const neck=.437+.167*roll,bell=.946+.048*blush;
    low.push(axial(-.287+.1*turn,bell*v,bell*r,-.23,v,r,(m^3)|(blush>.63?0:128)));
    high.push(axial(.427,neck*v+lean*.41,neck*r-turn*.21,.79,v,r,(m^23)|128));
   }else if(tomato){
    const lobe=j%2?.839+.115*blush:.99;
    low.push(axial(-.445+.13*lean*v,lobe*v,lobe*r,-.64,v,r));
    high.push(axial(.489-.12*turn*r,.928*v+.137*lean,.94*r-.11*turn,.561,v,r));
   }else if(orange){
    // Twist the shoulders away from the lower lobes. The poles stay
    // on the supporting board and under the cuttable stalk.
    const b=.84+.085*blush,c=.93-.09*roll,p=.94*v-.342*r,q=.342*v+.94*r;
    low.push(axial(-.51+.14*lean*r,b*v-.12*lean,b*r+.12*turn,-.59,v,r));
    high.push(axial(.48-.14*turn*p,c*p+.13*lean,c*q-.13*turn,.54,p,q));
   }else if(melon){
    // Offset the stripe ends and let one shoulder settle lower.
    const stripe=(m^(j%2?58:35))|(j%2?(roll>.5?64:0):128);
    const bulb=.906+.087*blush,twist=.33*lean,p=v-r*twist,q=r+v*twist;
    low.push(axial(-.534+.14*lean*r,v,r,-.6,v,r,stripe));
    high.push(axial(.489-.14*turn*v,1-bulb+bulb*p,bulb*q+(1-bulb)*lean*1.8,.589,p,q,stripe));
   }else{
    // A squash narrows at the stalk and turns up at the neck.
    const end=squash?.797:.43+.14*roll,radius=squash?.664+.102*blush:.964;
    const tilt=squash?.133+.094*roll:.036,bend=lean*(squash?.35:.065);
    const green=(m^58)|(blush>.5?128:192);
    const sun=m===23?0:(m^23)|128;
    const tip=squash?(m===23?(m^3)|64:green):blush>.8?green:(m^31)|128;
    low.push(axial(-end,v,r,-.45,v,r,squash&&m!==23?green:sun));
    high.push(axial(end,tilt+radius*v,bend+radius*r,.41,v,r,tip));
   }
  }
  const foot=axial(-1,0,0,-1,0,0),tip=axial(1,squash?.27:0,0,1,0,0);
  close(low,foot,true,paint,finish);band(low,high,paint,finish);close(high,tip,false,paint,finish);
 }
 return {points,faces};
}
