// The mainland lies beyond the swimming limit, across real open water.
// Three pieces let a lens reject the banks behind it. All elevations use
// the game's existing facade, atmosphere, sun, night and mirror shaders.
// These are distant scenery. They occupy no collision or demolition rows.
import {yard} from '../port/yard.js';
const west=250,north=251,south=252;
export const peninsulas=[
 [west,[-695,124,12],[380,264,1518]],
 [north,[-124,76,-662],[944,176,360]],
 [south,[-17,46,653],[1084,116,324]]
];
const limestone=[.57,.518,.425,32],pearl=[.74,.71,.638,32],tar=[.19,.18,.165,32],
  iron=[.084,.104,.118,32],bronze=[.326,.193,.128,32],lamp=[.41,.137,.03,3],
  blue=[.318,.413,.446,32],beach=[.684,.571,.424,32],sod=[.084,.132,.036,32];
const different=[13,19,12,15,10,16,18,11,14,17];
function die(n){
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}
export function acrossBay(m,side){
 const {box,face,steel}=yard(m);
 const r=die(5298211+side*673);
 const point=side===west?(a,h,b)=>[-b,h,a]:side===north?(a,h,b)=>[a,h,-b]:(a,h,b)=>[a,h,b];
 function volume(x,z,w,d,lo,hi,ink){
  const at=point(x,(lo+hi)*.5,z);
  box(...at,side===west?d:w,hi-lo,side===west?w:d,ink);
 }
 // The canopy follows the bank without filling the channels. One
 // undulating section of shingle, grass and mangroves per interval.
 function spit(mid,run,z,width,offset){
  const n=Math.ceil(run/27);
  // An independent crown seed keeps the street and roof positions
  // stable while the mangrove line gains shallows, gaps and headlands.
  const drift=die(737*mid+311*run+side*91);
  function fringe(a,b){
   const tint=drift(),rise=drift();
   const leaves=[.017+.029*tint,.044+.088*tint,.011+.023*tint,27];
   // Four changes in silhouette per coastal segment. The two rows
   // of rippled crowns have separate fronts and are fully three-dimensional.
   const cut=.32+.4*drift();
   function crown(t,y,z){
    const first=a.wood[1],second=b.wood[1];
    const w=first.map((q,j)=>q+(second[j]-q)*t);
    const shift=point(0,0,z);
    return [w[0]+shift[0],Math.max(1.21,w[1]*y),w[2]+shift[2]];
   }
   const l=crown(.02,.721,1.44),p=crown(.23,.95+.34*rise,1.6),
    q=crown(cut,1.19+.58*rise,3.21),r=crown(.825,1.16+.27*drift(),3.15),e=crown(.99,.75,1.52);
   const near=crown(cut,.66,-2.53);
   face(l,p,q,near,leaves);face(near,q,r,e,leaves);
   face(l,q,crown(cut,.45,6.1),null,leaves);
   face(e,crown(cut,.45,6.1),q,null,leaves);
  }
  let last;
  for(let i=0;i<=n;i++){
   const t=i/n,round=Math.min(1,Math.sqrt(Math.max(.001,1-(t*2-1)**2))*1.43);
   const x=mid+run*(t-.5);
   const front=z+offset*(t-.5)-round*(.5*width+5*r()+4*Math.sin(14*t));
   const far=z+offset*(t-.5)+round*(.5*width+7*r());
   const foot=front+7*round,ht=(4.1+8.1*r())*round;
   const p=[point(x,-2,front-3*round),point(x,.834,foot),point(x,1.04,far-.5),point(x,-2,far+2*round)];
   const wood=[point(x,.96,foot+1.2*round),point(x,ht,foot+6.4*round),point(x,ht*(.33+.56*r()),foot+11*round),point(x,1.04,foot+14.5*round)];
   if(last){
    if(i>1&&i<n&&drift()>.08)fringe(last,{p,wood});
    const green=[.024+.017*r(),.072+.054*r(),.027+.011*r(),27];
    for(let j=0;j<3;j++){
     face(last.p[j],last.p[j+1],p[j+1],p[j],j===0?beach:sod);
     face(last.wood[j],last.wood[j+1],wood[j+1],wood[j],green);
    }
   }
   last={p,wood};
  }
 }
 // Curved end bays of a waterfront hotel. Author the width of each
 // facet in its own tangent plane. Even a diagonal panel keeps all its
 // lights anchored in the same physical room, viewed from boat or roof.
 function waterfront(x,z,w,d,h,cap,k,edge){
  const profile=[[-.33,-.5],[.33,-.5],[.461,-.39],[.5,-.18],[.5,.28],
                 [.362,.5],[-.362,.5],[-.5,.28],[-.5,-.18],[-.461,-.39]];
  const skin=33+(k&3);
  function belt(bottom,top,scale,off,ink,lid){
   const band=profile.map(([a,b])=>point(x+off+a*scale*w,bottom,z+b*scale*d));
   const rim=band.map(([u,,v])=>[u,top,v]);
   const center=point(x+off,top,z);
   for(let j=0;j<band.length;j++){
    const i=(j+1)%band.length;
    const a=band[j],b=band[i],dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    const start=(a[0]*dx+a[2]*dz)/len;
    face(a,rim[j],rim[i],b,ink||[start,start+len,top,skin]);
    if(lid)face(center,rim[i],rim[j],null,ink||pearl);
   }
  }
  const terrace=3.328*Math.floor(h*.237)+.15;
  const bias=(k%2?-.049:.049)*w;
  belt(.81,terrace,1,0,null,false);
  belt(terrace,terrace+1.24,1.026,0,edge,true);
  belt(terrace+1.24,h,.833,bias,null,false);
  belt(h,h+1.43,.873,bias,pearl,true);
  volume(x+bias,z,w*.49,d*.44,h+1.43,h+cap,iron);
  // A small flat lantern sits under the sun screen, well back from
  // the facade. The taller blade is visible against both night and day.
  volume(x+bias,z,w*.542,d*.499,h+cap,h+cap+.77,pearl);
  volume(x+bias*3,z+.037*d,1.68,d*.411,h+cap+.77,h+cap+5.24,edge);
 }
 // Offset wings, staggered lift towers and real crowns give each
 // group a silhouette against the clouds. The office bays receive the
 // same directional reflections, room lights and glazing as the islands.
 function tower(x,z,w,d,h,family,k){
  const kind=different[k%different.length],skin=[.496,.496,.463,kind];
  const edge=family===0?pearl:family===1?limestone:family===2?blue:bronze;
  const u=x+(r()-.5)*w*.13;
  const cap=h>108?7.1:h>45?4.6:2.34;
  const floors=Math.max(1,Math.round((h-5.2)/3.328));
  h=.15+3.328*floors;
  if(h>43&&family===1&&k%3!==0){
   waterfront(x,z,w,d,h,cap,k,edge);
   // Keep the remainder of the bank on the same sequence.
   r();
  }else if(h>70&&family===3){
   volume(x-w*.31,z,w*.38,d*.89,1,h*.745,skin);
   volume(x+w*.36,z,w*.28,d*.8,1,h*.863,[.48,.46,.44,13]);
   volume(x+w*.05,z,w*.34,d,1,h,skin);
   volume(x+w*.05,z,w*.352,d*1.01,h,h+1.12,edge);
   volume(x+w*.05,z,w*.238,d*.75,h+1.12,h+cap,iron);
  }else if(h>54&&family===0){
   const a=h*.66,b=h*.91;
   volume(x,z,w,d,1,a,skin);
   volume(u,z,w*.866,d*.92,a,b,skin);
   volume(u,z,w*.663,d*.714,b,h,skin);
   volume(u,z,w*.698,d*.751,h,h+1.23,edge);
   volume(u,z,w*.488,d*.55,h+1.23,h+cap,tar);
  }else{
   volume(x,z,w,d,1,h,skin);
   volume(x,z,w+1.08,d+.97,h,h+1.02,edge);
   if(h>27)volume(u,z,w*(.29+.39*r()),d*.59,h+1.02,h+cap,tar);
   if(h>79)for(const a of [-1,1])volume(x+a*(w*.5-.866),z-.5*d-.44,1.62,.89,1,h,edge);
  }
  if(h>122){
   const base=family===3?x+w*.05:u;
   const top=h+cap+(family===3?23.75:10.5);
   volume(base,z,.798,.798,h+cap,top,iron);
   volume(base,z,1.24,1.24,top,top+1.46,lamp);
  }
 }
 function bank(a,z,width,depth,peaks,turn,seed){
  spit(a,width,z,depth,turn);
  const pitch=(width-74)/peaks.length;
  for(let i=0;i<peaks.length;i++){
   const x=a+pitch*(i+.5-peaks.length*.5);
   const w=pitch*(.57+.295*r()),d=Math.min(36,depth*.24+6.3*r());
   const b=z+turn*(x-a)/width;
   const k=seed+13*i;
   tower(x,b+depth*.124,w,d,peaks[i],(k>>1)%4,k);
   if(peaks[i]>35||r()>.51){
    const y=7+24*r();
    tower(x+(r()-.5)*3,b-depth*.17,.81*pitch,16.18,y,2,k+4);
   }
  }
 }
 // A twin cable-stayed crossing over Government Cut. The pylons descend
 // through the water, the approaches settle into both pieces of land.
 function link(mid,z,run){
  const pos=(x,h,ds)=>point(mid+x,h,z+ds+.068*x);
  const deck=x=>.98+18.42*Math.min(1,(1-Math.pow(2*x/run,2))/.84);
  const n=22;
  for(let i=0;i<n;i++){
   const a=run*(i/n-.5),b=run*((i+1)/n-.5);
   const y=deck(a),v=deck(b);
   face(pos(a,y,-6),pos(b,v,-6),pos(b,v,6),pos(a,y,6),tar);
   for(const sign of [-1,1]){
    const e=6*sign;
    face(pos(a,y+1.3,e),pos(a,y-1.7,e),pos(b,v-1.7,e),pos(b,v+1.3,e),limestone);
   }
   if(i%2===1&&Math.abs(a)>.29*run){
    volume(mid+a,z+.068*a,2.59,7.11,-3,y-.15,limestone);
   }
  }
  for(const k of [-1,1]){
   const foot=k*run*.188;
   for(const s of [-1,1]){
    const cap=pos(foot,69.7,s*2.5);
    steel(pos(foot,-2.6,s*8.2),cap,2.57,pearl,3.2);
    for(let i=1;i<=5;i++)for(const j of [-1,1]){
     const anchor=foot+j*(i*run*.034);
     steel(pos(foot,64-i*2.7,s*(2.92+.22*i)),pos(anchor,deck(anchor)+.76,s*5.92),.384,pearl);
    }
   }
   steel(pos(foot,67.8,-3.4),pos(foot,67.8,3.4),2.29,pearl);
   volume(mid+foot,z+.068*foot,1.25,1.25,68.9,70.45,lamp);
  }
 }
 if(side===west){
  bank(-537,694,399,152,[34,47,21,86,117,72,33,56],-20,17);
  bank(12,775,514,164,[55,101,89,167,221,122,52,151,118,72,46],-37,3);
  bank(524,663,480,126,[28,62,45,89,55,93,43,29,36],19,5);
  bank(-253,573,382,91,[19,41,25,62,73,32,28],14,12);
  bank(369,582,286,90,[24,37,61,39,24],-8,6);
  spit(9,214,558,52,8);link(140,561,282);
 }else if(side===north){
  bank(-376,734,418,162,[26,54,34,87,43,61,36,27],11,9);
  bank(64,742,429,151,[46,95,138,66,113,46,85,65,37],29,8);
  bank(-275,579,329,102,[18,29,45,54,37,28],29,3);
  bank(211,617,258,108,[27,39,56,38,31],18,9);
  link(-3,592,294);
 }else{
  bank(-343,651,407,133,[32,26,41,65,51,28,73,42],-4,7);
  bank(75,728,384,124,[41,24,38,91,76,51,32],18,18);
  bank(374,616,275,108,[24,53,62,31,25],31,8);
  spit(-98,297,553,61,27);
  spit(215,267,539,52,-18);
 }
}
