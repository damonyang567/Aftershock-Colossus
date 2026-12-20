import {pen,stock,gauges} from './kit.js';
import {hash} from './matter.js';
import {seams} from './seams.js';

// The gate face has shallow ribs crossing deep members. Trim the
// depth first so a bolt cannot split the entire beam behind it into
// slender debris. Restore world axes and join only identical stock.
function depthFirst(a){
 const b=a.slice();
 b[0]=a[2];b[2]=a[0];b[3]=a[5];b[5]=a[3];
 return b;
}
function cast(runs,against=[]){
 const trimmed=stock(runs.map(depthFirst),against.map(depthFirst));
 return seams(trimmed.map(depthFirst));
}

// The headworks sit at -100. Quantize the horizontal bow once so
// the road, downstream skin, expansion joints and railings line up.
function bow(x){
 const t=Math.max(0,Math.abs(x)-14);
 return Math.round(t*t*.008*80)/80;
}
function place(s,d,tag='Crown Dam',kind='wall'){
 const raw=gauges(d.take(),kind);
 const runs=kind==='prop'?cast(raw):stock(raw);
 return s.add(kind,runs,null,0,{tag,pinned:kind==='wall'});
}
// Rods pass through adjacent concrete pours. They sit behind the
// weather skin until the central flood tears the facing away.
function anchors(s){
 const d=pen(0,0,-100);
 for(const sign of [-1,1]){
  for(let j=0;j<9;j++){
   const y=12.34+j*2.85+hash(sign,j,182)*.73;
   const z=-.26-hash(sign,j,87)*.41;
   const tip=8.125;
   const a=sign<0?-11.83:tip,b=sign<0?-tip:11.83;
   d(a,y,z,b,y+.0875,z+.0875,j%3?30:11);
  }
  place(s,d,'Dam reinforcement');
 }
}
function section(s,x,steel){
 const z=bow(x+.5)-100,d=pen(x,0,z),lo=x>=-18&&x<18?-3:.15;
 const core=x>=-8&&x<8?'Spillway':'Crown Dam';
 const rib=Math.abs(x+.5)>15&&Math.abs(x+.5)%6===2.5;
 // Wider toe below the inspection gallery. Keep these pours after
 // a breach, including the two discharge housings.
 d(0,lo,-4,1,10,0,6);
 for(let i=0;i<10;i++){
  const y=lo+(10-lo)*i/10;
  d(0,y,0,1,lo+(10-lo)*(i+1)/10,1.7-.16*i,i<2?20:5);
 }
 if(rib){
  for(let j=0;j<4;j++){
   const y=lo+(10-lo)*j/4,h=lo+(10-lo)*(j+1)/4;
   const face=1.59+.21*(3-j);
   d(.04,y,.22,.96,h,face-.13,5);
   d(.22,y,face-.13,.78,h,face,j===0?20:28);
  }
 }
 place(s,d);
 const end=Math.abs(x+.5)>13?43.6:38.2;
 d(0,10,-4,1,end,-.125,6);
 for(let i=0;i<8;i++){
  const y=10+i*(end-10)/8,h=10+(i+1)*(end-10)/8;
  d(0,y,-.125,1,h-.025,0,hash(Math.floor(x/4),i,124)>.88?5:6);
  d(0,h-.025,-.125,1,h,-.0375,5);
 }
 if(x%4===0){
  d(0,10,0,.14,end,.085,20);
  d(.14,10,0,.28,end,.115,28);
 }
 // Water marks feather out below the spillway lips. Stagger the fine
 // calcite trails across the concrete pours without changing the joints.
 const top=end>40?42.65:38.2;
 const wet=hash(x,5,24);
 if(wet>.26){
  const a=.31+hash(x,3,47)*.24, span=.12+.30*wet;
  const h=(3+wet*wet*21)*(end>40?.65:1);
  d(a,top-h,0,a+span,top,.025,5);
  d(a,top-h*1.13,0,a+.06,top-h,.025,5);
  d(a+.04,top-h*.58,.025,a+.12,top,.05,20);
  d(a+span-.05,top-h*.23,.025,a+span,top,.05,20);
 }
 if(end<40){
  d(0,37.63,.05,1,38.2,.14,16);
  d(0,37.96,.14,1,38.2,.29,20);
 }
 // A broad blind stone stringcourse carries the crest on both wings.
 if(end>40){
  d(0,42.65,0,1,43.4,.24,28);
  d(0,43.4,0,1,43.6,.42,20);
 }
 if(rib){
  // Recessed reveals and chamfered cutwaters divide the long wings.
  for(let j=0;j<5;j++){
   const y=10+6.53*j,f=.61+.92*(1-j/5)**2;
   d(.04,y,0,.96,y+6.53,f-.27,5);
   d(.16,y,f-.27,.84,y+6.53,f-.12,6);
   d(.24,y,f-.12,.76,y+6.53,f,28);
  }
 }
 if(Math.abs(x+.5)>8&&Math.abs(x+.5)<12){
  const rods=steel[x<0?0:1].runs;
  s.add('wall',stock(gauges(d.take(),'wall'),rods),null,0,{tag:core,pinned:true});
 }else place(s,d,core);
 d(0,43.6,-4.8,1,43.9,.68,6);
 d(0,43.9,-4.38,1,44,.18,4);
 d(0,43.9,-4.8,1,44.2,-4.38,28);
 d(0,43.9,.18,1,44.2,.68,28);
 if(x%4===0||x%4===1||x%4===-3)d(0,44,-2.17,1,44.0125,-2.04,22);
 for(const v of [-4.62,.43]){
  d(.415,44.2,v-.06,.53,45.17,v+.06,11);
  for(const y of [44.64,45.08]){
   d(0,y,v-.04,1,y+.068,v+.04,11);
   const dz=bow(x+1.5)-bow(x+.5);
   if(x<39&&dz)d(.965,y,v+Math.min(0,dz)-.04,1,y+.068,v+Math.max(0,dz)+.04,11);
  }
 }
 if(x%8===0){
  d(.39,44.2,-4.72,.56,47.04,-4.55,11);
  d(.39,47.04,-4.72,.56,47.19,-3.32,11);
  d(.28,46.89,-3.96,.68,47.04,-3.32,18);
 }
 place(s,d,core,'trim');
}
function sluice(s,i){
 const d=pen(i*5.2,38.2,-100);
 d(-2.6,0,-4,2.6,.45,.24,28);
 d(-2.21,.45,-1.14,2.21,5.4,-.88,32);
 for(let j=0;j<7;j++){
  const a=j*.7+.49;
  d(-2.21,a,-.88,2.21,a+.13,-.66,38);
 }
 for(const x of [-1.98,-.94,0,.94,1.98]){
  d(x-.075,.45,-.88,x+.075,5.4,-.27,32);
  d(x-.14,.45,-.27,x+.14,5.4,-.16,38);
  for(let j=0;j<6;j++)d(x-.04,.83+j*.81,-.16,x+.04,.92+j*.81,-.11,30);
 }
 for(const x of [-1.44,1.44]){
  d(x-.09,2.03,-.66,x+.09,5.4,-.45,54);
  d(x-.22,1.5,-.73,x+.22,2.18,-.26,31);
 }
 for(const y of [.45,4.88]){
  d(-2.21,y,-.86,2.21,y+.34,-.23,32);
  d(-2.21,y,-.23,2.21,y+.087,-.13,38);
 }
 // Paired box girders with oxidized webs, projecting red flanges,
 // polished end plates and individual bolts on the lift carriage.
 for(const y of [1.1,3.62]){
  d(-2.14,y,-.11,2.14,y+.48,.22,30);
  d(-2.14,y+.08,.22,2.14,y+.4,.26,32);
  for(const dy of [0,.4])d(-2.14,y+dy,.22,2.14,y+dy+.08,.39,38);
  for(const x of [-1.91,-.94,0,.94,1.91]){
   d(x-.12,y+.08,.26,x+.12,y+.4,.31,38);
   for(const dy of [.135,.285])d(x-.04,y+dy,.31,x+.04,y+dy+.065,.355,55);
  }
 }
 // Broad vermilion lift beam and sheave blocks above each bay.
 d(-2.13,4.68,-.11,2.13,5.32,.37,32);
 d(-2.14,5.22,.37,2.14,5.35,.52,38);
 d(-2.14,4.65,.37,2.14,4.8,.53,30);
 for(const sign of [-1,1]){
  const u=sign*1.47;
  d(u-.15,4.81,.37,u+.15,5.22,.53,29);
  d(u-.09,4.88,.53,u+.09,5.12,.6,55);
  d(u-.09,4.1,-.11,u+.09,4.68,.17,54);
 }
 // Deep sill with a dark drip edge on the downstream face.
 d(-2.15,.01,.24,2.15,.4,.87,20);
 d(-2.15,.29,.87,2.15,.42,1,28);
 d(-2.15,.05,.87,2.15,.15,.94,29);
 place(s,d,Math.abs(i)<2?'Spillway':'Crown Dam','prop');
}
function pier(s,i,start){
 const x=(i-2.5)*5.2,d=pen(x,0,-100);
 const outside=Math.abs(x)>12;
 // The two central ribs bear on the discharge housings. The others
 // continue down through the splash zone into the river bed.
 if(Math.abs(x)>6){
  for(let j=0;j<10;j++){
   const y=-3+j*1.3,w=(outside?1.31:.91)+.04*(10-j);
   const depth=(outside?3.87:2.89)+.15*(10-j);
   d(-w,y,1.7-.16*j,w,y+1.3,depth-.35,j<4?16:5);
   d(-w+.12,y,depth-.35,w-.12,y+1.3,depth-.11,j<4?20:6);
   d(-w+.22,y,depth-.11,w-.22,y+1.3,depth,j<4?5:28);
  }
  place(s,d);
 }

 for(const sign of [-1,1]){
  const a=sign===1?0:-.45;
  d(a,38.2,-4,a+.45,43.6,.41,6);
 }
 // Projecting gate cranes with bronze rollers and amber beacons.
 d(-.45,38.2,.41,.45,46.21,1.12,28);
 d(-.59,45.84,.14,.59,46.25,1.34,20);
 d(-.88,46.25,.01,.88,46.46,1.46,32);
 d(-.73,46.46,.1,.73,47.15,1.36,38);
 d(-.82,47.15,.04,.82,47.27,1.43,32);
 d(-.44,46.56,1.36,.44,47.02,1.39,11);
 for(let j=0;j<4;j++)d(-.39,46.6+j*.1,1.39,.39,46.64+j*.1,1.43,54);
 d(-.105,47.27,.65,.105,47.53,.86,52);
 // The outer hoists are enclosed in projecting machinery galleries.
 // Slotted ventilators sit below the bright overhanging crane roofs.
 if(outside){
  d(-.56,43.6,1.12,.56,46.21,2.71,6);
  d(-.43,43.6,2.71,.43,46.21,2.87,28);
  d(-.86,45.97,1.12,.86,46.25,3.13,20);
  d(-1.18,46.25,-.37,1.18,46.47,3.35,30);
  d(-1.03,46.47,1.43,1.03,47.62,3.16,32);
  d(-1.03,47.27,-.29,1.03,47.62,1.43,32);
  d(-1.25,47.62,-.45,1.25,47.78,3.4,38);
  d(-.79,46.66,3.16,.79,47.42,3.24,29);
  d(-.065,47.78,1.43,.065,49.08,1.56,11);
  d(-.095,49.08,1.4,.095,49.27,1.59,52);
  for(let j=0;j<5;j++)d(-.75,46.72+j*.14,3.24,.75,46.78+j*.14,3.3,54);
  for(const x of [-.84,.84]){
   d(x-.08,47.78,2.86,x+.08,48.1,3.02,11);
   d(x-.11,48.1,2.83,x+.11,48.34,3.05,52);
  }
 }
 if(!outside){
  d(-.94,47.27,-.06,.94,47.37,1.53,30);
  d(-.68,47.37,.19,.68,47.73,1.28,29);
  d(-.92,47.73,-.03,.92,47.89,1.53,38);
  d(-.06,47.89,.68,.06,48.74,.8,11);
  d(-.09,48.74,.65,.09,48.93,.83,52);
 }
 // The downstream buttress flares at the toe, then turns out again
 // beneath the hoist. Dark shoulders frame a pale dressed-stone nose.
 for(let j=0;j<28;j++){
  const t=j/28,y=10+28.2*t,h=10+28.2*(j+1)/28;
  const w=(outside?1.31:.91)-.31*t;
  const depth=(outside?2.05:1.07)+1.82*(1-t)**2+.67*t**8;
  d(-w,y,0,w,h,depth-.35,5);
  d(-w+.12,y,depth-.35,w-.12,h,depth-.11,6);
  d(-w+.22,y,depth-.11,w-.22,h,depth,28);
  d(-w-.16,y,.14,-w,h,.22,16);
 }
 const cap=outside?2.72:1.74;
 d(-.45,38.2,1.12,.45,43.6,cap,6);
 d(-.35,38.2,cap,.35,43.6,cap+.16,28);
 d(-.52,38.2,cap+.16,.52,38.61,cap+.31,20);
 d(-.53,38.61,cap+.16,.53,38.79,cap+.39,28);
 for(const side of [-1,1]){
  const u=side*.275;
  d(u-.06,39,cap+.16,u+.06,43.31,cap+.25,55);
  d(u-.09,39,cap+.25,u+.09,39.55,cap+.33,30);
 }
 d(-.16,41.85,cap+.16,.16,42.49,cap+.32,29);
 d(-.09,42.19,cap+.32,.09,42.39,cap+.37,52);
 // Trim the shoulders against the concrete joints and gate sills.
 const nearby=[];
 for(let k=start;k<s.nodes.length;k++){
  const n=s.nodes[k];
  if(n.bounds[0]>=(x+1.7)*80||n.bounds[3]<=(x-1.7)*80||n.bounds[4]<=800)continue;
  for(const r of n.runs)if(r[0]<(x+1.7)*80&&r[3]>(x-1.7)*80&&(r[5]>-8000||r[4]>3056))nearby.push(r);
 }
 s.add('wall',cast(gauges(d.take(),'wall'),nearby),null,0,{tag:Math.abs(x)<8?'Spillway':'Crown Dam',pinned:true});
}
function outfall(s,x){
 const d=pen(x,0,-100);
 d(-2.38,-3,1.7,2.38,6.5,3.17,6);
 d(-2.38,6.5,1.7,2.38,9.86,2.15,56);
 d(-2.38,9.86,1.7,2.38,10,3.4,28);
 for(const sign of [-1,1]){
  const a=sign<0?-2.38:1.2;
  d(a,6.5,2.15,a+1.18,9.86,3.17,6);
 }
 for(let i=-12;i<12;i++){
  const a=i*.1,h=7.88+Math.sqrt(1.44-(a+.05)**2);
  d(a,h,2.15,a+.1,9.86,3.17,6);
  d(a,h,3.17,a+.1,h+.32,3.35,20);
 }
 for(let i=-5;i<=5;i++)d(i*.21-.04,6.5,2.15,i*.21+.04,8.94,2.26,11);
 d(-1.44,6.21,3.17,1.44,6.5,3.62,20);
 place(s,d);
}
function station(s,x){
 const d=pen(x,44.2,-100+bow(x));
 d(-1.61,-.6,-5.7,1.61,0,1.65,6);
 for(const sign of [-1,1]){
  const a=sign*1.43;
  d(a-.16,0,-5.65,a+.16,6.26,-4.4,28);
  d(a-.16,0,.21,a+.16,6.26,1.59,28);
 }
 d(-1.59,3.49,-5.61,1.59,4.11,1.59,28);
 d(-1.48,4.11,-5.49,1.48,6.22,1.48,47);
 for(let i=-2;i<=2;i++)d(.57*i-.05,4.11,1.48,.57*i+.05,6.22,1.56,11);
 d(-1.79,6.22,-5.79,1.79,6.47,1.79,28);
 d(-1.84,6.47,-5.84,1.84,6.63,1.84,24);
 d(-.08,6.63,-2,.08,8.47,-1.84,11);
 d(-.12,8.47,-2.04,.12,8.69,-1.8,52);
 place(s,d,'Crest watch','prop');
}
export function dam(s){
 const start=s.nodes.length;
 anchors(s);
 const steel=s.nodes.slice(start);
 for(let x=-40;x<40;x++)section(s,x,steel);
 for(let i=-2;i<=2;i++)sluice(s,i);
 for(let i=0;i<6;i++)pier(s,i,start);
 for(const sign of [-1,1]){
  outfall(s,sign*3.25);
  station(s,sign*35);
 }
 return -100;
}
