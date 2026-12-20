// Tidal shelf. Follow the actual triangulated coastline, including its
// bends, so the sand runs under the water and back into the grassy slope.
const tau=2*Math.PI;
const saturate=t=>Math.max(0,Math.min(t,1));
function beachWidth(x,t){
 return 1.81+Math.sqrt(Math.max(0,1-t*t))*(3.67+9.36*t*t)+.36*Math.sin(x*.91);
}
function strand(d,height,side,shore){
 const centre=side<0?80:95,span=side<0?14:19;
 const levels=[[-5,-.92],[-1.4,.68],[.08,.29],[.55,-.06],[.79,-.48],[.96,-.96],[1.18,-2.24]];
 let previous;
 for(let i=0;i<=24;i++){
  const t=i/12-1,x=side*(centre+span*t),z=shore(x);
  const width=beachWidth(x,t);
  const row=levels.map(([offset,datum],j)=>{
   const v=offset>0?offset*width:offset;
   const drift=.047*Math.sin(.92*x+v)+.031*Math.sin(1.42*x-v*.46);
   const y=(j===0?height(x,z+v)-.45:datum+drift)-(1-saturate(6*(1-Math.abs(t))))*3;
   const l=(.98+.053*Math.sin(x*1.63)+.024*Math.cos(x*3.9+v))*(j===5?.67:j===6?.38:1);
   return [[x,y,z+v],[.831*l,.641*l,.401*l],[0,.98,.19]];
  });
  if(previous)for(let k=1;k<row.length;k++){
   const a=previous[k-1],b=previous[k],c=row[k],e=row[k-1];
   if(side>0){d.slope(a,b,c);d.slope(a,c,e);}
   else{d.slope(a,c,b);d.slope(a,e,c);}
  }
  previous=row;
 }
}
// Broken, tilted beds. Each boulder has a broad wave-cut foot and a
// short displaced crest. Its foot follows the slope, preventing vertical
// skirts where the submerged shelf turns up into the cliffs.
function block(d,height,rand,x,y,z,r,h,angle,brightness,large,drape=false){
 const count=large?7:5,c=Math.cos(angle),s=Math.sin(angle);
 const width=.54+rand()*.32,skew=rand()*.66-.33,dip=rand()*.52-.26;
 const cool=rand()*.075,tint=[.302-cool,.263-cool*.52,.218-cool*.2];
 const shoulder=large&&!drape&&Math.abs(x)<110;
 const ground=height(x,z),across=drape?.46:1;
 const ridge=[x+r*skew*c,y+h*.95,z+r*skew*s*across];
 if(drape)ridge[1]=height(ridge[0],ridge[2])+h*.73;
 const foot=[],rim=[],cap=[],normals=[];
 for(let i=0;i<count;i++){
  const a=tau*(i+.34*rand())/count,scale=.78+rand()*.43;
  const u=Math.cos(a)*scale,v=Math.sin(a)*scale*width;
  const dx=r*(u*c-v*s),dz=r*(u*s+v*c)*across;
  const bed=height(x+dx,z+dz),slope=Math.max(-r*1.3,Math.min(r*.72,bed-ground));
  const f=.8+.27*rand(),t=.3+.36*rand();
  const k=dip*u+.19*v+.25*(rand()-.5);
  const len=1/Math.hypot(dx,dz);
  normals.push([dx*len*.93675,.35,dz*len*.93675]);
  // Submerged skirts are unnecessary for small wave-worn cobbles.
  if(!large){
   foot.push([x+dx,Math.max(-1.62,Math.min(bed-.08,y-.22*r)),z+dz]);
   continue;
  }
  foot.push([x+dx,drape?bed-.28:Math.min(bed-.35,y-.52*r+slope),z+dz]);
  const v1=shoulder?f:f*.82;
  const edge=[x+v1*dx,y+h*(k+(shoulder?.32:.51))+slope*.44,z+v1*dz];
  if(drape)edge[1]=height(edge[0],edge[2])+h*(k+.39);
  rim.push(edge);
  if(shoulder)cap.push([x+dx*t+r*skew*c*.62,y+h*(k+.76)+slope*.17,z+dz*t+r*skew*s*.62*across]);
 }
 const paint=f=>[tint[0]*f,tint[1]*f,tint[2]*f,25];
 const peak=[ridge,paint(brightness*1.12),[0,1,0]];
 for(let i=0;i<count;i++){
  const j=(i+1)%count;
  const wet=rand(),chip=large?rand():0,glint=rand();
  if(large){
   const l=brightness*(.69+.23*wet)*(rim[i][1]<-.56?.77:1);
   d.face(foot[i],rim[i],rim[j],foot[j],paint(l));
   if(shoulder)d.face(rim[i],cap[i],cap[j],rim[j],paint(brightness*(.82+.27*chip)));
  }
  // Let the worn crown catch a soft highlight above the fractured sides.
  const ring=shoulder?cap:large?rim:foot;
  const color=paint(brightness*(large?.88+.15*glint:.62+.23*wet));
  d.slope([ring[i],color,normals[i]],peak,[ring[j],color,normals[j]]);
 }
}
// The sheltered landward edge of the beach supports low, salt-pruned
// mastic shrubs. Each crown is made of uneven overlapping leaf clumps.
function scrub(d,height,rand,x,z,scale){
 for(let l=0;l<3;l++){
  const a=rand()*tau,X=x+Math.cos(a)*l*.53*scale,Z=z+Math.sin(a)*l*.56*scale;
  const y=height(X,Z)-.22,r=scale*(.72+rand()*.44),h=r*(.85+rand()*.58);
  const tint=rand()<.32?[.161,.204,.034]:[.058,.123,.033];
  const top=[X+r*.13,y+h,Z+r*.13],base=[],leaf=[];
  for(let i=0;i<5;i++){
   const q=i*tau/5+a,dx=r*Math.cos(q),dz=r*Math.sin(q);
   const cover=l===2?1.16:.8;
   base.push([X+dx*cover,height(X+dx*cover,Z+dz*cover)-.28,Z+dz*cover]);
   leaf.push([X+dx,y+h*(.4+.42*rand()),Z+dz]);
  }
  const paint=f=>[...tint.map(t=>t*f),27];
  if(l===2)top[1]-=h*.34;
  const apex=[top,paint(1.19),[0,1,0]];
  for(let i=0;i<5;i++){
   const q=i*tau/5+a,dx=Math.cos(q),dz=Math.sin(q);
   base[i]=[base[i],paint(.33+.18*rand()),[dx,0,dz]];
   leaf[i]=[leaf[i],paint(.69+.32*rand()),[dx*.8,.6,dz*.8]];
  }
  for(let i=0;i<5;i++){
   const j=(i+1)%5;
   if(l===2)d.slope(base[i],apex,base[j]);
   else{
    d.slope(base[i],leaf[i],leaf[j]);
    d.slope(base[i],leaf[j],base[j]);
    d.slope(leaf[i],apex,leaf[j]);
   }
  }
 }
}
export function coves(d,height){
 let state=5631101;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 function shore(x){
  let lo=65,hi=95;
  for(let j=0;j<11;j++){
   const m=(lo+hi)*.5;
   if(height(x,m)>-1.2)lo=m;else hi=m;
  }
  return (lo+hi)*.5;
 }
 for(const side of [-1,1]){
  strand(d,height,side,shore);
  const deck=side<0?[74,78,82]:[90,94,98,102];
  for(let i=0;i<deck.length;i++){
   const x=deck[i]*side;
   umbrella(d,x,shore(x)+.65+.32*Math.sin(x),i);
  }
  const grove=side<0?[72.8,75.7,85.2]:[87.9,100.5,103.8];
  for(let i=0;i<grove.length;i++){
   const x=side*grove[i],z=shore(x)-4.8-.85*i;
   palm(d,x,height(x,z)-.48,z,5.6+1.8*Math.sin(x),x);
  }
  for(let j=0;j<21;j++){
   const x=side*((side<0?68:77)+j*(side<0?1.47:1.84)+rand());
   const z=shore(x)-3.2-rand()*6.45;
   scrub(d,height,rand,x,z,.68+rand()*1.37);
  }
  const anchors=side<0?[68,69,71,90,93,95,98,104,112,120,124,126,136,142,145,157,167,173]:
   [68,73,77,80,82,109,112,114,118,126,130,137,140,145,151,163,169,174];
  for(const anchor of anchors){
   const edge=shore(side*anchor),drift=rand()*7-1;
   const bearing=-side*(.42+.37*rand()),shade=.68+.65*rand();
   const radius=Math.min((anchor-64)*.32,1.99+rand()*2.7);
   for(let k=0;k<9;k++){
    const large=k<4;
    const shift=side>0&&anchor>=109&&anchor<=114?2.1:0;
    const x=side*(anchor+shift+(rand()-.5)*radius*2.8),z=edge+drift+(rand()-.5)*radius*2.57;
    const r=Math.min(radius*(large?.65+.49*rand():.14+.36*rand()),(Math.abs(x)-64.25)*.62,(95-z)*.62,(180-Math.abs(x))*.62);
    if(r<.16)continue;
    const y=Math.max(-1.46,height(x,z)-.34*r);
    const h=r*(.42+rand()*.46);
    block(d,height,rand,x,y,z,r,h,bearing+.24*rand(),shade*(.83+rand()*.36),large);
   }
   // Underlying ledges climb up the scarp in staggered steps.
   if(anchor>97)for(let j=0;j<2;j++){
    const x=side*(anchor+rand()*3-1.5),z=edge-3.7-j*3.64;
    const r=Math.min(2.4+rand()*3.2,(z-65)*.62,(180-Math.abs(x))*.62);
    if(r>.5)block(d,height,rand,x,height(x,z)-r*.04,z,r,r*(.49+rand()*.43),bearing,shade,true,true);
   }
  }
 }
 // Place small cobbles along the wet line at both ends of each beach.
 for(const side of [-1,1]){
  const centre=side<0?80:95,span=side<0?14:19;
  for(let j=0;j<9;j++){
   const t=(j%2?-1:1)*(.56+.24*rand());
   const cluster=side*(centre+span*t),line=.28+.48*rand();
   for(let k=0;k<4;k++){
    const x=cluster+1.85*(rand()-.5),fraction=line+.18*(rand()-.5),u=(x*side-centre)/span;
    const width=beachWidth(x,u);
    const z=shore(x)+width*fraction;
    const r=.15+.57*rand()**2;
    const y=.35-.91*fraction-.73*Math.max(0,fraction-.55);
    block(d,height,rand,x,y-.14*r,z,r,r*(.32+.35*rand()),rand()*tau,.84+.52*rand(),false);
   }
  }
  // Sword leaves and flowering stalks along the sand / soil transition.
  for(let j=0;j<22;j++){
   const x=side*(centre+span*(j/12-.86)+rand()*.72);
   const z=shore(x)-2.95-rand()*1.45,y=height(x,z)-.23;
   const scale=.56+rand()*.77;
   if(j%3===0){
    const tip=[x+.25,y+1.54*scale,z+.17];
    d.rail([x,y,z],tip,.042,[.092,.123,.023,27]);
    d.tube(tip,[x+.32,tip[1]+.44,z+.21],.113,[.96,.26,.045],4,.016,false,false);
   }
   for(let k=0;k<6;k++){
    const angle=2.4*k+j,u=Math.cos(angle),v=Math.sin(angle),r=scale*(.31+.64*rand());
    const tip=[x+r*u,y+scale*(1.37-.8*r/scale),z+r*v];
    const q=s=>[x+.39*r*u+s*v*.14,y+.44*scale,z+.39*r*v-s*u*.14];
    const color=k%3?[.143,.218,.066,27]:[.069,.151,.055,27];
    d.face([x,y,z],q(1),tip,q(-1),color);
   }
  }
 }
}

// Folding loungers and fabric awnings occupy the dry line only.
function umbrella(d,x,z,index){
 const cream=[.96,.86,.69],canvas=index%3?[.81,.39,.124]:[.026,.31,.373],teak=[.29,.137,.054];
 const at=(i,h,r)=>[x+r*Math.cos(i*tau/12),h,z+r*Math.sin(i*tau/12)];
 d.rail([x,-.17,z],[x,2.94,z],.079,teak);
 for(let i=0;i<12;i++){
  const a=at(i,2.38,1.41),b=at(i+1,2.38,1.41),c=i%2?cream:canvas;
  d.face([x,2.91,z],at(i+1,2.68,.83),at(i,2.68,.83),null,c);
  d.face(a,at(i,2.68,.83),at(i+1,2.68,.83),b,c);
  d.face(a,b,at(i+.5,2.22,1.37),null,c);
 }
 for(const sign of [-1,1]){
  const u=x+sign*.72;
  for(const a of [-.32,.32]){
   d.rail([u+a,-.21,z+.16],[u+a,.62,z+.91],.065,teak);
   d.rail([u+a,-.21,z+1.35],[u+a,.62,z+.47],.065,teak);
  }
  const fabric=(w,y,v,h,b,tint)=>d.face([u-w,y,z+v],[u-w,h,z+b],[u+w,h,z+b],[u+w,y,z+v],tint);
  fabric(.365,.62,.11,.62,1.55,cream);
  fabric(.365,1.02,-.46,.62,.11,cream);
  fabric(.255,.638,.52,.638,1.265,canvas);
 }
}

// Lean the crowns seaward. The hanging tips and spine of each fan
// follow their own arc so sunlight picks up individual leaf folds.
function palm(d,x,y,z,h,phase){
 const point=t=>[x+.67*t*t*Math.cos(phase),y+h*t,z+1.19*t*t];
 for(let i=0;i<2;i++)d.tube(point(i*.5),point((i+1)*.5),.22-.046*i,i?[.25,.136,.061]:[.194,.097,.044],5,.174-.046*i,false,false);
 const [a,b,c]=point(1);
 for(let i=0;i<10;i++){
  const angle=phase+i*2.4,u=Math.cos(angle),v=Math.sin(angle),r=1.91+.37*Math.sin(angle*7);
  const leaf=(t,w,drop)=>[a+u*t*r-v*w,b+t*(2.9-t*(3.45+.92*Math.cos(i)))-drop,c+v*t*r+u*w];
  const green=i%2?[.098,.19,.038,27]:[.151,.252,.055,27];
  for(const side of [-1,1]){
   const ridge=leaf(.53,0,0),edge=leaf(.48,.39*side,.24);
   d.face([a,b,c],edge,ridge,null,green);
   d.face(ridge,edge,leaf(1,0,0),null,green.map((q,j)=>j===3?q:q*.7));
  }
 }
}
