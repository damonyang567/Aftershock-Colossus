// The rack, every piece of fruit and every gap between pieces are separate
// collision spans. Only a completely intact fruit gets its smooth peel.
// From the first cut, the actual surviving material replaces it.
import {writeRun} from './runs.js';
import {priceForms} from './priceCards.js';
import {harvestForm} from './orchard.js';
const key=(d,i)=>(d[i]&65535)*4294967296+(d[i+1]&65535)*65536+(d[i+2]&65535);
export function registerFruit(site,n,layout){
 const bank=site.harvest??={fixed:new Set(),owners:new Set(),whole:new Map()};
 if(bank.fixed.has(n.id))return;
 bank.fixed.add(n.id);
 const runs=n.peek(),labels=layout===undefined?null:priceForms(runs,layout);
 const v=new Uint32Array(4);
 for(const a of runs){
  writeRun(v,0,a);const k=key(v,0);bank.owners.add(k);
  if(a[10]!==5)continue;
  const form=labels?.get(a)||harvestForm(a,layout);
  if(form||[31,32,23,38].includes(a[6]))bank.whole.set(k,{words:v.slice(),form});
 }
}
// Fourteen vertices, shared by twelve closed panels. The diagonal of
// each panel runs between the shoulders, keeping the silhouette round
// without another ring of faces. Vary their bearing about the stalk.
const axes=[],panels=[];
for(let i=0;i<3;i++)for(const sign of [-1,1]){
 const p=[0,0,0];p[i]=sign;axes.push(p);
}
// Citrus is rounder. Apples carry their width near the stem, with a
// tucked foot. The same poles touch the tray and the stalk in every size.
const forms=[[.615,.626,.61,.62],[.592,.65,.628,.59],
 [.54,.62,.66,.646],[.563,.64,.688,.615]].map(([foot,lo,shoulder,hi])=>{
 const points=axes.slice();
 for(let i=0;i<8;i++){
  const r=i&2?shoulder:foot;
  points.push([i&1?r:-r,i&2?hi:-lo,i&4?r:-r]);
 }
 return points;
});
for(let i=0;i<3;i++)for(let a=0;a<2;a++)for(let b=0;b<2;b++){
 const j=(i+1)%3,k=(i+2)%3,u=(a<<i)|(b<<j);
 const p=6+u,q=p+(1<<k);
 panels.push([a===b?q:p,2*i+a,a===b?p:q,2*j+b,2*i+a]);
}
export function fruitSkin(p,bank){
 const data=p.data,n=p.n;
 if(!n||!bank.fixed.has(p.id)&&p.id<1000000)return null;
 if(p.id>1000000&&!bank.owners.has(key(data,0))&&!bank.owners.has(key(data,4*n-4)))return null;
 const idx=[],fitted=[];
 let np=0,nf=0;
 for(let i=0;i<4*n;i+=4){
  if(data[i+3]>>>29!==5||data[i+1]<1073741824)continue;
  const entry=bank.whole.get(key(data,i));
  if(!entry)continue;
  const {words:a,form}=entry;
  if(a[0]!==data[i]||a[1]!==data[i+1]||a[2]!==data[i+2]||((a[3]^data[i+3])&0xffe000ff))continue;
  idx.push(i);fitted.push(form);
  np+=form?form.points.length:14;
  nf+=form?form.faces.length:12;
 }
 const count=idx.length;if(!count)return null;
 const shade=new Uint32Array(4*count),other=new Uint32Array(4*(n-count));
 const vertices=new Float32Array(4*np),bits=new Uint32Array(vertices.buffer),quads=new Uint32Array(4*nf);
 const lo=[32768,32768,32768],hi=[-32768,-32768,-32768];
 const body=data[3]>>8&8191;
 let v=0,f=0,t=0;
 for(let h=0;h<count;h++){
  const i=idx[h],base=v/4,m=data[i+3]&127;
  other.set(data.subarray(t,i),t-4*h);t=i+4;
  shade.set(data.subarray(i,t),h*4);
  const centre=[],radius=[];
  for(let k=0;k<3;k++){
   const a=(data[i+k]&65535)-32768,b=(data[i+k]>>>16)-32768;
   lo[k]=Math.min(lo[k],a);hi[k]=Math.max(hi[k],b);
   centre.push((a+b)/160);radius.push((b-a)/160);
  }
  const shape=fitted[h];
  if(shape){
   for(const [x,y,z,n] of shape.points){
    vertices[v]=x;vertices[v+1]=y;vertices[v+2]=z;bits[v+3]=n||0;v+=4;
   }
   for(const [a,b,d,e,paint,side,finish] of shape.faces){
    quads[f++]=(base+a)|(paint<<20)|(side<<27)|((body>>12)<<31);
    quads[f++]=(base+b)|((body&4095)<<20);
    quads[f++]=(base+d)|(finish<<28);quads[f++]=(base+e)|0x80000000;
   }
   continue;
  }
  const mark=data[i]^data[i+2];
  const points=forms[(m===31||m===23?0:2)+(mark&1)];
  const angle=mark%13*.113,c=Math.cos(angle),s=Math.sin(angle);
  for(const [x,y,z] of points){
   const u=c*x+s*z,w=c*z-s*x;
   vertices[v]=centre[0]+radius[0]*u;vertices[v+1]=centre[1]+radius[1]*y;vertices[v+2]=centre[2]+radius[2]*w;
   const a=u/radius[0],b=y/radius[1],d=w/radius[2],norm=127/Math.hypot(a,b,d);
   bits[v+3]=(Math.round(a*norm)&255)|((Math.round(b*norm)&255)<<8)|((Math.round(d*norm)&255)<<16);
   v+=4;
  }
  for(const [a,b,d,e,side] of panels){
   quads[f++]=(base+a)|(m<<20)|(side<<27)|((body>>12)<<31);
   quads[f++]=(base+b)|((body&4095)<<20);
   quads[f++]=(base+d)|(5<<28);quads[f++]=(base+e)|0x80000000;
  }
 }
 other.set(data.subarray(t,4*n),t-4*count);
 return {points:vertices,quads,lo,hi,other,shade};
}

// Left edge and setback from the lip in cells, width, stalk, height,
// depth and optional colour. Each riser stops where the stock runs out.
const trays=[
 // The front orange flat, restocked high on one side of the old box.
 {loose:[[-32,-3,10],[-20,-4,12,0,9],[-6,0,10],[17,2,9],[20,13,11,-1]],
  boards:[[-33,10,16,24,6,[[-32,13,10],[-20,10,12],[-7,14,9],[4,11,11,1]]],
          [-30,24,5,39,14,[[-29,26,11,-1],[-17,24,12,0,10],[-5,29,10]]]]},
 // A scoop taken out of the low front of the tomato box. Squat
 // beefsteaks in front, smaller vine fruit on the back step.
 {loose:[[-33,2,13,-1,9,11],[-28,15,11,0,8],[2,-4,11,0,8],[15,-2,14,1,10,11],[24,10,9,0,7]],
  boards:[[-15,10,23,25,4,[[-14,10,10,0,8],[0,13,10,1,7],[11,10,12,0,8]]],
          [3,25,28,39,9,[[4,27,10,-1,8],[16,25,12,0,9]]]]},
 // Eighth Avenue. Long green and yellow summer squash lying across
 // the near lip and lengthwise in the partly emptied end of the box.
 {loose:[[-33,-3,23,0,7,8],[-8,0,21,0,8,7],[17,-2,8,0,7,21,23],[26,6,7,0,8,22]],
  boards:[[-31,9,15,31,6,[[-30,10,22,0,7,8,23],[-28,20,20,0,8,9],[-5,12,19,0,7,7]]],
          [-6,31,29,41,10,[[-4,32,25,0,8,8]]]]},
 // Golden pears, with a few still green, sit in two uneven tiers.
 {loose:[[-33,8,9,1,13],[-16,0,9,0,14],[-4,-5,11,0,16],[8,-3,10,-1,13],[22,0,10,0,16]],
  boards:[[-15,10,32,25,6,[[-14,13,11,0,15],[-2,10,10,-1,16],[9,13,12,0,15],[22,11,9,0,12]]],
          [-3,25,32,40,12,[[-2,28,10,0,15],[9,25,12,1,18],[22,30,9,0,14]]]]},
 // King Street. Longer lemons, with smaller easy peelers sold loose.
 {loose:[[-32,-4,14,0,9,9],[-16,-2,9],[-5,-4,12,0,8,9],[8,1,9],[18,13,10],[19,-3,14,1,9,9]],
  boards:[[-33,10,15,25,7,[[-32,14,10],[-21,10,12,0,8,8],[-8,12,11],[5,10,9,1]]],
          [-32,25,2,40,15,[[-31,25,12,0,9,10],[-18,28,11,-1],[-7,26,9]]]]},
 // A freshly cut melon stands on a cradle, face turned out. Four
 // heavy whole melons rest against the rim and on the rear riser.
 {loose:[[-33,-4,22,0,16,16],[14,-4,19,0,16,17]],
  boards:[[-10,-3,13,12,4,[[-10,-3,23,0,21,14,38]]],
          [-32,15,30,40,7,[[-31,16,28,0,21,21],[0,17,29,0,18,19]]]]},
 // The separate East Arcade bar keeps its small, shallow citrus tray.
 {loose:[[-30,-2,11],[-19,4,9],[5,12,10],[21,0,11],[19,24,9]],
  boards:[[-30,15,-7,32,5,[[-29,16,11,-1],[-17,21,10]]]]}
];
export function streetTray(p,x,h,lip,colour,other,layout){
 const bar=layout===2&&colour===31;
 const {loose,boards}=trays[bar?6:layout];
 let i=layout;
 function bunch(y,pieces){
  for(const [u,v,size,leaf,high,deep,pigment] of pieces){
   const depth=deep||size-(i&1),height=high||size+(i%3)-1;
   const m=pigment||(i%4===0?other:colour);i++;
   const a=x+u/80,z=lip-v/80,b=h+y/80,t=b+height/80;
   const r=p(a,b,z-depth/80,a+size/80,t,z,m);
   r[8]=m===38?.58:m===3?.69:.089;r[10]=5;
   if(leaf||layout===3){
    const l=a+Math.floor((size-1)/2)/80,f=z-Math.floor((depth-1)/2)/80;
    const rise=layout===3?3:layout===1?1:2;
    p(l,t,f-.0125,l+.0125,t+rise/80,f,40)[8]=.18;
    if(!leaf)continue;
    const width=bar?.0375:layout===1?.05:.075,start=leaf>0?l+.0125:l-width;
    const blade=p(start,t+(rise-1)/80,f-.025,start+width,t+(rise+(bar?0:1))/80,f,35);
    blade[8]=.018;if(!bar)blade[10]=5;
   }
  }
 }
 bunch(0,loose);
 for(const [l,k,r,f,y,stock] of boards){
  p(x+l/80,h,lip-f/80,x+r/80,h+y/80,lip-k/80,layout===1||layout===5?40:9)[8]=.145;
  bunch(y,stock);
 }
}

// Supermarket islands use the seeded, double-sided rack layout.
export function pile(p,x,h,lip,colour,other,seed,lamp){
 let state=seed;
 const next=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state>>>16)%n;};
 const hand=seed%2?1:-1;
 for(let j=1;j<3;j++){
  const b=lip-(j*15+9)/80;
  p(x-.4,h,b,x+.4,h+j*.1,b+.1875,9)[8]=.145;
 }
 const stock=[];
 for(let j=0;j<3;j++){
  const n=j===1?4:5;
  for(let i=0;i<n;i++){
   if(j===2&&i===(hand>0?0:4))continue;
   if(j===0&&i===1&&lamp<=0)continue;
   const a=x+hand*((i-(n-1)*.5)*13+next(3)-1)/80;
   const z=lip-(j*15+next(3))/80,y=h+j*.1;
   const w=10+next(2),depth=9+next(2),high=10+next(3);
   const m=next(5)===0?other:colour;
   const r=p(a-w/160,y,z-depth/160,a+w/160,y+high/80,z+depth/160,m);
   r[8]=m===38?.58:.089;r[10]=5;
   if(j===1)stock.push([a,z,y+high/80]);
  }
 }
 for(let k=1;k<=2;k++){
  if(k===1&&lamp<0)continue;
  const [u,v,y]=stock[k];
  const a=u+(next(3)-1)/80,z=v+.0125;
  const m=k===2?other:colour;
  const r=p(a-.0625,y,z-.0625,a+.0625,y+.1375,z+.0625,m);
  r[8]=m===38?.58:.089;r[10]=5;
 }
}
