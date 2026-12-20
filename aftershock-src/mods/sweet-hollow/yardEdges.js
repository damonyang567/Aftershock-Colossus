// Sweet Hollow's wearing course is already cut around the lowered aprons.
// Follow its actual turf spans, including the return around the court.
// All dimensions below the lot layout are in the 12.5 mm stock lattice.
import {cell,merge,properties,S,U} from '../../solid/runs.js';
import {stock} from '../../solid/kit.js';
import {sequence} from '../../solid/matter.js';
import {sine,cosine} from '../../solid/scalar.js';

const run=(x,y,z,X,Y,Z,m)=>[x,y,z,X,Y,Z,m];
const grade=cell(.15),curb=cell(6.4),walk=cell(8),garden=cell(9.625);
const pick=(rand,n)=>Math.floor(rand()*n);
const intersects=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[2]<b[5]&&a[5]>b[2]&&a[1]<b[4]&&a[4]>b[1];
function lay(s,runs,tag){
 // Separate short stretches keep the cost of a local crater local. Like
 // the turf beneath them these are pinned but fully cuttable ground.
 if(runs.length)s.add('road',runs,null,0,{pinned:true,tag});
}

// Only the feet of a plant matter here. Avoid unpacking the thousands
// of crown and flower spans in the Builder's compressed stock.
function lowStock(n,top){
 top=Math.round(top);
 if(n.own)return n.own.filter(a=>a[1]<top);
 const rows=[],{form,rest,kinds}=n.table;
 for(let i=n.from,end=n.from+n.size;i<end;i++){
  const j=i*6;
  if(form[j+1]<top)rows.push(run(form[j],form[j+1],form[j+2],form[j+3],form[j+4],form[j+5],kinds[rest[i]][0]));
 }
 return rows;
}

// A small temporary plan for the scatter pass. Reserve a whole tuft or
// stone before drawing it, so no fragments poke through another detail.
function plan(){
 const bins=new Array(128*80);
 function space(a,reserve,cuts){
  const x=a[0]>>7,z=a[2]>>7,X=(a[3]-1)>>7,Z=(a[5]-1)>>7;
  for(let j=z;j<=Z;j++)for(let i=x;i<=X;i++){
   const key=64+i+128*(j+40),list=bins[key];
   if(reserve){
    if(list)list.push(a);else bins[key]=[a];
   }else if(list)for(let k=0;k<list.length;k++)if(intersects(a,list[k])){
    if(!cuts)return false;
    if(!cuts.includes(list[k]))cuts.push(list[k]);
   }
  }
  return true;
 }
 return {mark:a=>space(a,true),free:a=>space(a,false),take:a=>space(a,false)&&space(a,true),
         collect:(a,cuts)=>space(a,false,cuts),cuts:[]};
}

// +1/-1 grows into the lawn along Z, +2/-2 along X. A low tongue
// of damp soil gives way to the green crown. The packed heading leans
// the sprays back over the joint.
function tuft(rows,plot,rand,x,z,y,dir,span,reach=0){
 const cross=Math.abs(dir)===2,sign=dir>0?1:-1;
 const depth=4+pick(rand,6),rise=1+pick(rand,2),tall=3+pick(rand,5);
 const a=cross?x-(sign<0?depth:0):x-(span>>1);
 const b=cross?z-(span>>1):z-(sign<0?depth:0);
 const A=a+(cross?depth:span),B=b+(cross?span:depth);
 // Only soft growth crosses the edge. Leave the roots entirely on sod.
 const l=a-(dir===2?reach:0),r=A+(dir===-2?reach:0);
 const near=b-(dir===1?reach:0),far=B+(dir===-1?reach:0);
 const patch=[l,y,near,r,y+rise+tall,far];
 if(!plot.take(patch))return;
 const shade=rand(),root=shade<.17?2:shade<.55?59:3;
 rows.push(run(a,y,b,A,y+rise,B,root));
 const bearing=dir===1?24:dir===-1?8:dir===2?16:0;
 const count=span>=17?2:1;
 for(let i=0;i<count;i++){
  const u=i?span>>1:0,v=i+1===count?span:span>>1;
  const m=rand()+shade*.48,clover=rand()<.42;
  const h=clover?2+pick(rand,2):tall;
  const leaf=run(cross?l:a+u,y+rise,cross?b+u:near,cross?r:a+v,y+rise+h,cross?b+v:far,
              m<.4?42:m>.91?58:14);
  leaf[8]=.25;
  leaf[10]=2048+((bearing+2*pick(rand,5)-4)&31)+32*(clover?3:7)+256*(clover?2:1);
  rows.push(leaf);
 }
}

// Stop and start in loose colonies. The small second crown recedes
// from the edge, leaving uneven crescents of sod between the colonies.
function fringe(rows,plot,rand,l,r,edge,y,dir,pitch){
 const across=Math.abs(dir)===2,sign=dir>0?1:-1;
 const sidewalk=!across&&(Math.abs(edge)===walk||Math.abs(edge)===garden);
 for(let at=l+5+pick(rand,pitch);at<r-4;at+=19+pick(rand,2*pitch)){
  // The saw cuts across the walk are at odd metres. Favour the damp
  // ends of those cuts, while keeping broad gaps in the dry stretches.
  const joint=(2*Math.floor(at/(2*U))+1)*U;
  const t=sidewalk&&joint>l+9&&joint<r-9&&Math.abs(at-joint)<24?joint:at;
  const w=Math.min(10+pick(rand,13),2*(t-l),2*(r-t));
  const reach=y===grade?1+pick(rand,4):0;
  tuft(rows,plot,rand,across?edge:t,across?t:edge,y,dir,w,reach);
  if(rand()<.3&&r-l>=14){
   const u=Math.max(l+7,Math.min(r-7,t+pick(rand,17)-8)),v=edge+sign*(10+pick(rand,Math.abs(edge)===garden?64:18));
   tuft(rows,plot,rand,across?v:u,across?u:v,y,dir,6+pick(rand,7));
  }
 }
}

// Vary the chipped shoulders independently at each end of a flag.
// Wide, slightly offset steps turn with the route around the house.
const paths=[
 [[-8.5,-8],[-9.4,-4.8],[-9.3,1.7],[-8.65,5.8],[-7.1,7.4],[-3.1,8.05]],
 [[9.7,-7.3],[11.1,-5.45],[10.95,1.1],[11.5,5.4],[10,7.2],[6.1,8],[3.9,7.5]],
 [[-10.3,-8.85],[-11.96,-6.3],[-12.15,-1.1],[-11.1,6.55],[-9.26,8.12],[-5.6,8.65],[-1.2,8]],
 // Continue along the back fence to the first flag of the fire circle.
 [[14.4,-8.8],[15.15,-4.2],[14.65,3.5],[15.45,10.7],[14.8,18.7],[13,20.25],[7.3,20.8],[-1.55,20.325]]
];
function sidePath(s,plot,lot){
 const route=paths[lot.id-1],rand=sequence(3187*lot.id),rows=[];
 const sign=Math.sign(lot.z);
 // The ranch's pool fence has no side gate. Take its outside return
 // all the way around to the rear lawn, without crossing a panel.
 for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[X,Z]=route[i],dx=X-x,dz=Z-z;
  const count=Math.round(Math.sqrt(dx*dx+dz*dz)/.675),across=Math.abs(dx)>Math.abs(dz);
  for(let j=0;j<count;j++){
   const t=j/count;
   const a=cell(lot.x+x+dx*t)+pick(rand,7)-3;
   const b=cell(lot.z+sign*(z+dz*t))+pick(rand,7)-3;
   const w=21+pick(rand,8),h=13+pick(rand,5),y=grade+2;
   const area=[a-(across?h:w),grade,b-(across?w:h),a+(across?h:w),y,b+(across?w:h)];
   if(!plot.take(area))continue;
   // The damp foot shows under the two chipped ends. Keep the
   // uninterrupted centre full-depth, with no buried face beneath it.
   const k=rand(),m=k<.16?16:k<.48?20:k<.78?(lot.id===3?43:51):44;
   const foot=m===51?20:m===20?16:43;
   let lo=-h;
   for(let p=-1;p<=1;p++){
    const hi=p===1?h:p===0?h-4-pick(rand,4):-h+4+pick(rand,4);
    const L=-w+(p?3+pick(rand,7):0),R=w-(p?3+pick(rand,7):0);
    for(let step=p?0:1;step<2;step++){
     const l=L+step,r=R-step,u=lo+(p<0?step:0),v=hi-(p>0?step:0);
     const t=p?grade+step:grade,T=grade+step+1,tone=step?m:foot;
     rows.push(across?run(a+u,t,b+l,a+v,T,b+r,tone):run(a+l,t,b+u,a+r,T,b+v,tone));
    }
    lo=hi;
   }
  }
 }
 lay(s,rows,'Side garden flagstones');
}

function claim(taken,a){
 for(let i=0;i<taken.length;i++)if(intersects(a,taken[i]))return false;
 taken.push(a);return true;
}
// Three lobes and a turned-up rib on the larger leaves break the outline.
// Offset the crown of each pebble from its wider, clipped foot.
function litter(rows,taken,rand,x,z,y,stone){
 const turn=rand()<.5,w=stone?5+pick(rand,4):3+pick(rand,3),d=stone?w-2:2;
 const a=x-(turn?d:w),b=z-(turn?w:d),A=2*x-a,B=2*z-b;
 const space=[a,y,b,A,y+(stone?4:2),B];
 if(!claim(taken,space))return;
 if(stone){
  const m=rand()<.6?20:rand()<.48?51:44;
  rows.push(run(a+1,y,b,A-2,y+2,b+2,m),run(a,y,b+2,A,y+2,B-2,m),
            run(a+2,y,B-2,A-1,y+2,B,m),run(a+2,y+2,b+1,A-2,y+3+pick(rand,2),B-1,m));
 }else{
  const tone=rand()<.61?63:13;
  const flake=(l,k,r,f,h,m)=>{
   const q=turn?run(x+k,h,z+l,x+f,h+1,z+r,m):run(x+l,h,z+k,x+r,h+1,z+f,m);
   q[8]=.03125;rows.push(q);
  };
  flake(-w,-1,w,1,y,tone);
  flake(1-w,-2,1,-1,y,tone);flake(-1,1,w-1,2,y,tone===13?8:9);
  if(w===5)flake(-w,0,1,1,y+1,40);
 }
}

function mulch(s,plot,n){
 const tree=n.kind==='tree',y=n.bounds[1]+(tree?0:4);
 const small=n.tag==='Clipped yew',island=tree&&!n.tag;
 const base=[],cuts=[],rand=sequence(7531+n.bounds[0]*83+n.bounds[2]*17);
 let x,z,r;
 if(tree){
  // Use the widest section touching the sod, not the centre of mass
  // of a wind-shaped canopy. Keep the island tree's iron grate open.
  let foot,area=0;
  for(const a of lowStock(n,y+7)){
   if(a[6]!==15)continue;
   cuts.push(a);
   const size=(a[3]-a[0])*(a[5]-a[2]);
   if(a[1]===y&&size>area){foot=a;area=size;}
  }
  if(!foot)return;
  x=island?cell(52.675):Math.round((foot[0]+foot[3])/2);
  z=island?0:Math.round((foot[2]+foot[5])/2);
  r=small?39:island?116:73+Math.round(Math.sqrt(area)*.47);
  const slices=small?10:18;
  for(let j=0;j<slices;j++){
   const v=Math.round(r*(2*j/slices-1)),V=Math.round(r*(2*(j+1)/slices-1));
   const w=Math.round(Math.sqrt(r*r-((v+V)/2)**2));
   const hole=island?Math.ceil(Math.sqrt(Math.max(0,58**2-Math.max(0,v,-V)**2))):0;
   const l=x-w-pick(rand,5),h=x+w+pick(rand,5);
   if(hole){
    base.push(run(l,y,z+v,x-hole,y+2,z+V,15),run(x+hole,y,z+v,h,y+2,z+V,15));
   }else base.push(run(l,y,z+v,h,y+2,z+V,15));
  }
 }else{
  // Each existing planting bed has a different scalloped soil plan.
  // Cap just that soil, trimming around every stem and low flower.
  for(const a of lowStock(n,y+7)){
   if(a[6]===2&&a[4]===y)base.push(run(a[0],y,a[2],a[3],y+1,a[5],15));
   else if(a[4]>y)cuts.push(a);
  }
 }
 if(!base.length)return;
 // A tree can stand clear of a driveway while its wider mulch ring
 // reaches the paving. Trim the bark and reserve the same gap for litter.
 if(tree)plot.collect([x-r-5,y,z-r,x+r+5,y+6,z+r],cuts);
 else for(const a of plot.cuts)if(intersects(a,n.bounds))cuts.push(a);
 // Rejoin adjacent pieces of the same bark after trimming around
 // individual stems. The actual cuts remain open.
 const h=y+(tree?2:1),rows=merge(stock(base,cuts.filter(a=>a[1]<h)));
 // Broken walnut and bark chips, with little fans of windfall and
 // occasional stones. The quieter, shaded heart stays open to roots.
 const count=tree?(small?7:18):Math.ceil((n.bounds[3]-n.bounds[0])*.073);
 for(let i=0;i<count;i++){
  let u,v;
  if(tree){
   const angle=i*2.399963+rand()*.44,l=r*((island?.61:.48)+rand()*(island?.25:.38));
   u=x+Math.round(cosine(angle)*l);v=z+Math.round(sine(angle)*l);
  }else{
   const a=base[pick(rand,base.length)];
   if(a[3]-a[0]<17||a[5]-a[2]<12)continue;
   u=a[0]+8+pick(rand,a[3]-a[0]-16);v=a[2]+6+pick(rand,a[5]-a[2]-12);
  }
  if(i%3===0)litter(rows,cuts,rand,u,v,h,i%9===0);
  else{
   const w=2+pick(rand,5),d=1+pick(rand,2);
   const chip=rand()<.5?run(u-w,h,v-d,u+w,h+1,v+d,40):run(u-d,h,v-w,u+d,h+1,v+w,15);
   if(claim(cuts,chip))rows.push(chip);
  }
 }
 // Let a few crowns lean into the scallops of the bark from the lawn.
 if(tree&&!small&&!island)for(let j=1+pick(rand,3);j<base.length;j+=3+pick(rand,3)){
  const a=base[j],k=rand()<.5?-1:1;
  tuft(rows,plot,rand,k<0?a[0]:a[3],(a[2]+a[5])>>1,y,2*k,Math.min(12,a[5]-a[2]-1));
 }
 if(tree)plot.mark([x-r-5,y,z-r,x+r+5,h+4,z+r]);
 else plot.mark(n.bounds);
 lay(s,rows,tree?'Bark ring and windfall':'Shredded bark and river stones');
}

// Two staggered courses on the last level lift. The joints expose
// narrow slivers of the bedding. Each lot has its own fired-clay mix.
function apron(s,plot,lot,raised){
 const rand=sequence(9167*lot.id),rows=[],sign=Math.sign(lot.z);
 const near=cell(7+2/3),half=lot.driveWidth*.5;
 const l=cell(lot.driveX-half-(lot.id===1?.75:0)),r=cell(lot.driveX+half);
 const bays=lot.id===3&&raised?[[l,cell(-20.175),grade],[cell(-20.175),cell(-16.525),14],[cell(-16.525),r,grade]]:
            lot.id===4&&raised?[[cell(30.35),cell(37.2),16]]:[[l,r,grade]];
 for(const [a,b,y] of bays)for(let row=0;row<2;row++){
  const z=near+row*13,Z=z+12;
  const n=Math.max(1,Math.round((b-a)/21)),pitch=(b-a)/n;
  let x=a;
  for(let j=0;x<b-1;j++){
   const X=Math.min(b,a+Math.round((j+(row?.5:1))*pitch));
   const k=rand(),m=lot.id===2?(k<.63?20:k<.87?16:44):
    lot.id===4?(k<.63?25:k<.87?51:7):k<.7?(lot.id===1?26:7):k<.93?(lot.id===1?7:26):25;
   // A full-depth granite closer protects the cut end of each bond.
   if(X>x+1)rows.push(run(x,y,sign>0?z:-Z,X-1,y+1,sign>0?Z:-z,x===a||X===b?20:m));
   x=X;
  }
 }
 for(const [x,X,y] of bays)plot.mark([x,y,sign>0?near:-walk,X,y+1,sign>0?walk:-near]);
 lay(s,rows,'Bonded driveway setts');
}

// Offset from the walk centre and distances from the house centre.
// drivewayLife seats the lamp shoes at these same stations later.
const lightStations=[
 [1.3125,10.65,11.975],[1.325,10.975,12.025],
 [1.25,8.05,11.5,13.55],[1.225,11.1,12.8,13.975]
];
function frontage(s,plot,lot,raised){
 const rand=sequence(937*lot.id),rows=[],sign=Math.sign(lot.z);
 const end=cell(Math.abs(lot.frontZ)),g=lot.driveX,w=lot.driveWidth/2+.125;
 let l=lot.walkX-1.025,r=lot.walkX+1.025,top=grade,stop=end-16;
 if(raised&&lot.id===1){l=-27.15;r=-24.85;top=14;stop=cell(14.1);}
 if(raised&&lot.id===2)stop=cell(14.4);
 if(raised&&lot.id===3){l=-27.375;r=-24.925;top=14;stop=cell(17.15);}
 if(raised&&lot.id===4){l=27.475;r=29.525;top=16;stop=cell(15.45);}
 const y=lot.id===4&&raised?14:grade;
 const start=garden+7;
 const stations=lightStations[lot.id-1];
 for(const k of [-1,1]){
  const x=cell((l+r)*.5+k*stations[0]);
  for(let i=1;i<stations.length;i++){
   const z=cell(lot.z-sign*stations[i]);
   // Only the four-cell shoe is at grade. The overhanging lamp head
   // sits well above the stones, even at the narrow Tudor shoulders.
   plot.mark([x-2,y,z-2,x+2,24,z+2]);
  }
  if(lot.id===3){
   const u=cell(lot.x-.15+k*1.55),z=cell(lot.z-7.05);
   plot.mark([u-25,y,z-25,u+25,24,z+25]);
  }
 }
 // Cap the existing shoulder, leaving the garage link open. The ranch
 // has no soldier course, so its edging is bedded in the adjoining sod.
 function edge(x,a,b,k,border=false){
  // The Colonial's raised bluestone ends before the public sidewalk.
  if(border&&raised&&lot.id===1)a=Math.max(a,cell(10.5));
  if(b<=a)return;
  const l=sign>0?a:-b,r=sign>0?b:-a,u=cell(x);
  const outside=raised&&lot.id===4;
  if(border){
   const n=Math.max(1,Math.round((r-l)/46)),left=u+Math.min(0,(outside?k:-k)*8);
   const foot=outside?y:top;
   for(let i=0;i<n;i++){
    const z=l+Math.round(i*(r-l)/n),Z=l+Math.round((i+1)*(r-l)/n);
    if(Z-z<7||!plot.take([left,foot,z,left+8,top+2,Z]))continue;
    // One cell of exposed shoulder on the lawn side, with a chipped
    // corner set back from alternate ends of the grey or buff cap.
    const m=(i+lot.id)%5===0?5:lot.id===4?51:20;
    rows.push(run(left,foot,z,left+8,top+1,Z-1,16),
              run(left+(k<0?1:0),top+1,z+(i&1),left+8-(k>0?1:0),top+2,Z-2+(i&1),m));
   }
  }
  fringe(rows,plot,rand,l,r,u+(border?(outside?11:4)*k:0),y,2*k,32);
 }
 for(let z=garden+128;z<stop;z+=128){
  const pad=top===grade?.125:lot.id===4?0:.1;
  const seam=run(cell(l+pad),top,sign>0?z:-z-1,cell(r-pad),top+.25,sign>0?z+1:-z,43);
  if(plot.free(seam))rows.push(seam);
 }
 for(const k of [-1,1]){
  const join=cell(Math.abs(lot.z)-9.8),link=k===Math.sign(g-lot.walkX);
  const walkX=k<0?l:r;
  if(lot.id===4&&raised){
   edge(walkX,start,k<0?stop:cell(13.4),k,true);
   edge(k<0?30.35:37.2,k<0?start:cell(10.35),k<0?cell(13.4):end-36,k);
  }else{
   edge(walkX,start,link?join-2:stop,k,true);
   if(link)edge(walkX,join+122,stop,k,true);
   const drive=g+k*w;
   edge(lot.id===1&&k<0?drive-.75:drive,start,link?end-34:join-2,k);
   if(!link)edge(drive,join+122,end-34,k);
  }
 }
 lay(s,rows,'Front walk joints and driveway clover');
}

function street(s,plot,n,ranch){
 const rows=[],rand=sequence(n.bounds[0]*31+n.bounds[2]*131+753);
 const own=n.own,count=n.count,table=n.table;
 const west=n.bounds[3]<=-40*U,bend=n.bounds[0]>=36*U;
 function grassBand(L,R,z,Z,y,sign){
  if(R-L<9)return;
  const outer=Z===18*U;
  // The tight turns are made of short chords. Sample those once,
  // instead of starting a new colony on each little change of grade.
  if((bend||west)&&R-L<46){
   const span=Math.min(14,R-L),t=L+((R-L)>>1);
   if(rand()<.32)tuft(rows,plot,rand,t,sign*z,y,sign,span);
   if(!outer&&rand()<.31)tuft(rows,plot,rand,t,sign*Z,y,-sign,span);
   return;
  }
  fringe(rows,plot,rand,L,R,sign*z,y,sign,outer?47:32);
  if(!outer)fringe(rows,plot,rand,L,R,sign*Z,y,-sign,46);
 }
 function curbStones(l,r,sign,y){
  if(r-l<12)return;
  // Divide the uninterrupted pour between actual drain and apron
  // returns. A darker toe steps up to a narrow, light-catching arris.
  const front=cell(6.175),back=curb-4;
  const z=sign>0?front:-back,Z=sign>0?back:-front;
  const n=Math.max(1,Math.round((r-l)/124));
  let x=l;
  for(let i=1;i<=n;i++){
   const X=l+Math.round(i*(r-l)/n),inset=i%4===0?3:2;
   if(plot.take([x,y,z,X,y+2,Z])){
    const lip=sign>0?z+inset:Z-inset;
    rows.push(run(x,y,sign>0?z:lip,X-1,y+1,sign>0?lip:Z,16),
              run(x,y,sign>0?lip:z,X-1,y+2,sign>0?Z:lip,i%5===0?5:20),
              run(X-1,y,z,X,y+1,Z,43));
   }
   if(i<n)tuft(rows,plot,rand,X,sign*curb,y===16?14:grade,sign,10+pick(rand,11),y===16?0:4);
   x=X;
  }
 }
 // Across the ranch the entrances moved with the higher walk. Cut the
 // straight verge to those new openings, ignoring the buried ramps.
 if(ranch.length&&n.bounds[2]===0&&n.bounds[3]===36*U){
  for(const a of ranch){
   const l=a[0],r=Math.min(n.bounds[3],a[3]);
   if(l>=r||a[2]>curb)continue;
   rows.push(run(l,14,cell(6.175),r,16,curb,5));
   curbStones(l,r,1,16);
   grassBand(l,r,curb,walk,14,1);
  }
 }
 // The island grass is cut across Z instead of X. Its narrow rim
 // keeps even the longest sprays inside the rolled curb.
 if(n.bounds[2]===-4.5*U){
  for(let i=0;i<57;i++){
   const a=i*6.283185/57+rand()*.07,r=cell(4.15)-pick(rand,8);
   const u=cosine(a),v=sine(a);
   tuft(rows,plot,rand,52*U+Math.round(r*u),Math.round(r*v),grade,
        Math.abs(u)>Math.abs(v)?-2*Math.sign(u):-Math.sign(v),8+pick(rand,8));
  }
 }else for(let i=0;i<count;i++){
  const a=own?own[i]:table.form,j=own?0:6*(n.from+i);
  if(a[j+4]!==grade)continue;
  const m=own?a[6]:table.kinds[table.rest[n.from+i]][0];
  const l=a[j],r=a[j+3],z0=a[j+2],z1=a[j+5],sign=z0<0?-1:1;
  const z=sign>0?z0:-z1,Z=sign>0?z1:-z0;
  const high=ranch.length&&sign>0&&r>cell(12.5)&&l<cell(39.5);
  // The ranch has a second, higher sod course. Bring the public walk
  // and curb up to its drive height only where the sod covered them.
  if(high&&(m===5||m===16||m===21)&&(bend||z===walk&&Z===garden)){
   for(const b of ranch){
    const x=Math.max(l,b[0]),X=Math.min(r,b[3]);
    if(x<X&&z>=b[2]&&Z<=b[5]){
     const lift=run(x,14,z,X,16,Z,m===16?43:m);
     const cuts=[];
     plot.collect(lift,cuts);
     if(cuts.length)rows.push(...stock([lift],cuts));else rows.push(lift);
    }
   }
  }
  if(m===16&&z===walk&&Z===garden){
   const seam=run(l,grade,z0,r,grade+.25,z1,43);
   if(!high&&plot.free(seam))rows.push(seam);
   continue;
  }
  if(m===5&&Z===curb&&!west&&!bend&&z===cell(6.175)){
   curbStones(l,high?cell(12.5):r,sign,grade);
  }else if(m===5&&(bend||west)&&!high&&z>0){
   // Follow the real chords through both curves. A single granite
   // nosing per chord avoids stair-stepping the joints a second time.
   const w=Math.max(2,Math.round((Z-z)/6));
   const nose=run(l,grade,sign>0?z:-z-w,r,grade+1,sign>0?z+w:-z,20);
   if(plot.take(nose))rows.push(nose);
  }
  if(m!==3||r-l<9)continue;
  const outer=Z===18*U;
  if(!west&&!bend&&(outer?z!==garden:z!==curb||Z!==walk))continue;
  if(!outer&&Z-z<35)continue;
  // Separate cuts and concrete overlays may interrupt a turf span.
  // Never project a solid root beyond the supporting grass.
  if(high){
   grassBand(l,Math.min(r,cell(12.5)),z,Z,grade,sign);
   if(bend||outer)grassBand(Math.max(l,cell(12.5)),Math.min(r,cell(39.5)),z,Z,14,sign);
   grassBand(Math.max(l,cell(39.5)),r,z,Z,grade,sign);
  }else grassBand(l,r,z,Z,grade,sign);
 }
 lay(s,rows,'Curb joints and lawn fringe');
}

// The ranch replaces the standard walk with one aligned to its front
// door. The generic mailbox and flower bed can land in that new walk.
// Seat each whole prop on the adjoining raised sod before indexing it.
function fitRanchWalk(s,n,path){
 const b=n.bounds,mail=n.tag==='Mailbox 4';
 if(!path||!intersects(b,path)||(!mail&&n.tag!=='Driveway flower bed'))return;
 const dx=mail?path[3]+cell(.41)-Math.round((b[0]+b[3])/2):path[0]-cell(.325)-b[3];
 const dy=cell(.175)-b[1];
 const rows=n.peek().map(a=>{
  const q=a.slice();
  q[0]+=dx;q[3]+=dx;q[1]+=dy;q[4]+=dy;
  return q;
 });
 n.runs=rows;n.data=properties(rows);n.bounds=n.data.bounds;
 n.base=n.bounds[1]*S;s.stock.add(n);
}

export function yardEdges(s,lots){
 const plot=plan(),streets=[],beds=[];
 const ranch=[];
 const lawn=s.nodes.find(n=>n.tag==='Front garden and drive');
 const path=lawn?.peek().find(a=>a[6]===21&&a[2]===6*U)?.slice();
 // roadWear fits the bench and glacial boulder after this pass. Leave
 // both seats in the island rim, and the later pots at the Cape's gate.
 for(const sign of [-1,1]){
  plot.mark([cell(50.7),grade,cell(sign*3.825)-22,cell(53.3),24,cell(sign*3.825)+22]);
  const x=cell(52+sign*1.675);
  plot.mark([x-26,grade,cell(-18),x+26,24,cell(-17.35)]);
 }
 for(const n of s.nodes){
  if(n.kind==='prop')fitRanchWalk(s,n,path);
  const b=n.bounds;
  if(n.kind==='road'&&n.paving&&b[1]===cell(-.0875)&&b[4]===grade){
   if(b[0]<cell(69.625))streets.push(n);
   continue;
  }
  if(b[1]>24||b[4]<=grade)continue;
  if(n.kind==='tree'&&(b[4]>4*U||n.tag==='Clipped yew')){
   if(n.tag!=='Flowering dogwood')beds.push(n);
   else for(const a of lowStock(n,24))plot.cuts.push(a);
  }else if(n.kind==='prop'&&/mulch ring|Foundation yews|flower bed|Evergreen border|Boxwood and daisies|Clipped boxwood/.test(n.tag)){
   beds.push(n);
  }else if(n===lawn){
   for(const a of n.peek()){
    if(a[6]===3)ranch.push(a.slice());
    else plot.mark(a.slice());
   }
  }else if(n.tag==='Sandstone flower box'){
   plot.cuts.push(b);plot.mark(b);
  }else if(n.kind==='stair'||n.kind==='slab'||n.kind==='mast'||n.kind==='road'||n.tag==='Stoop and portico'){
   // Include the raised paving of adjoining lots without treating the
   // empty interior of a forecourt's bounding box as a solid rectangle.
   for(const a of lowStock(n,24))if(a[4]>grade)plot.mark(a);
  }else if(n.kind==='prop'||n.kind==='vehicle'||n.kind==='wall'||n.kind==='tree')plot.mark(b);
 }
 for(const n of beds)mulch(s,plot,n);
 for(const lot of lots){
  const raised=s.frames.some(f=>f.x===lot.x&&f.z===lot.z);
  sidePath(s,plot,lot);
  apron(s,plot,lot,raised);
  frontage(s,plot,lot,raised);
 }
 for(const n of streets)street(s,plot,n,ranch);
}
