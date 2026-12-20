import {village} from './terrainVillage.js';
import {coves} from './terrainCoves.js';
import {lake} from './terrainLake.js';
// The city occupies the low shelf. A pair of folded watersheds carries
// the cliff gardens, viaduct and forest, all sampled from one surface.
import {alps} from './terrainAlps.js';
import {forest} from './terrainForest.js';
import {roads} from './terrainRoads.js';
import {resort} from './terrainResort.js';
import {gorge} from './terrainGorge.js';
const clamp=t=>Math.max(0,Math.min(1,t));
function ease(t){t=clamp(t);return t*t*(3-2*t);}
function seed(i,j){
 let k=Math.imul(i,1731587)^Math.imul(j,736897);
 k=Math.imul(k^(k>>>17),0x85ebca6b);
 return ((k^(k>>>13))>>>0)/4294967296;
}
function noise(x,z){
 const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j);
 return ((1-u)*seed(i,j)+u*seed(i+1,j))*(1-v)+((1-u)*seed(i,j+1)+u*seed(i+1,j+1))*v;
}
function relief(x,z){
 const u=Math.abs(x)-64;
 const a=noise(x*.042,z*.043),b=noise(x*.14,z*.094),c=noise(x*.017,z*.012);
 const lake=ease((-z-84)/34),ramp=ease((u-53)/78);
 const t=clamp((u+4)/34),hills=ease((-z-84)/52);
 const cliff=1-Math.abs(2*noise((x+.46*z+13*b)*.024,(z+.26*x)*.033)-1);
 const low=u*(x<0?.61:.65)+(a-.55)*2.1+(b-.6)*.99;
 const high=(44+78*c+24*cliff+11*a+6*b+18*Math.sin(.051*z+.009*x))*(.27+.73*ease((u-17)/118));
 const rim=lake*(47+9*a+5*b)+hills*t*(13*c+12*cliff+5*b);
 const seam=1-Math.abs(2*noise((x-.34*z)*.071,(z+.22*x)*.083)-1);
 const veins=(18*cliff+7*seam+7*b-17)*ease((u-48)/62);
 let y=(1-ramp)*low+ramp*(high+veins)+rim;
 // Lower the upper watershed into a saddle. Open a view to the glacier
 // from the two bridges and leave layered, wooded spurs over the lake.
 const saddle=ease((-z-103)/127)*(.94-.18*ease((u-47)/96));
 y+=(45+9*a+13*c+9*cliff+5*seam-y)*saddle;
 if(z< -90)y-=ease((-z-90)/25)*ease((u-7)/61)*15*(1-ease((-z-160)/66));
 // Outlying villa sites form small benches on the natural slope.
 const terrace=ease((u-48)/7)*ease((89-u)/8)*Math.max(ease((z+91)/7)*ease((-z-38)/7),ease((z-11)/7)*ease((62-z)/8));
 y+=(u*.59+2*a+3*b-y)*terrace*.82;
 // Old masonry hamlets climb in two terraces above the dam. Below the
 // lip, a projecting spur carries the school and the small chapel.
 const ledge=ease((u-4)/5)*ease((88-u)/10)*ease((-z-84)/6)*ease((z+105)/10);
 y+=(u*.59+9+4*a+1.4*b-y)*ledge*.94;
 const upper=ease((u-75)/8)*ease((115-u)/12)*ease((-z-37)/10)*ease((z+95)/10);
 y+=(u*.69+6*c+4*a-y)*upper*.87;
 // Wind-cut lateral valleys separate the close headlands. A broad
 // saddle opens behind each village so the snow range reads in depth.
 const cutaway=ease((u-74)/69)*ease((z+196)/81)*ease((80-z)/40);
 const valley=ease((Math.cos(z*.034+x*.011)+1)*.5);
 y*=1-cutaway*(.08+.17*valley);
 if(x<0){
  // Carve the two tunnel approaches into the natural grade. The rock
  // rises over each arch on the far side of its threshold.
  const cut=ease((z-41)/5)*ease((59-z)/5);
  y+=cut*(-4.8*ease((u-9)/5)+9*ease((u-17)/5));
  y+=ease((16-Math.abs(z+73))/9)*ease((u-51)/9)*16;
 }
 const ocean=ease((z-54-10*a-8*c+70*ease((u-72)/140))/(30+63*ease((u-72)/140)));
 return (1-ocean)*y-ocean*8;
}
// Keep the survey grid unchanged under the roads, terraces and coves.
// Beyond the villages it opens out over successively longer intervals.
// A single grid across each bank prevents cracks at those transitions.
const nx=54,nz=78;
const column=i=>i<=40?i:i<=50?40+(i-40)*2:60+(i-50)*3;
const station=j=>j<=56?j:j<=68?56+(j-56)*2:80+(j-68)*4;
function bank(d,sign){
 const rows=[];
 for(let i=0;i<=nx;i++){
  const row=[],k=column(i),x=sign*(64+1.6*k+.029*k*k);
  for(let j=0;j<=nz;j++){
   const z=96-station(j)*3.8,y=relief(x,z);
   row.push([[x,y,z],[clamp(.24+y*.006+.31*noise(x*.19,z*.18)),clamp((k-23)/75)*.58-.38,noise(x*.052,z*.041),24]]);
  }
  rows.push(row);
 }
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const a=rows[Math.max(0,i-1)][j][0],b=rows[Math.min(nx,i+1)][j][0];
  const p=rows[i][Math.max(0,j-1)][0],q=rows[i][Math.min(nz,j+1)][0];
  const x=(a[1]-b[1])/(b[0]-a[0]),z=(p[1]-q[1])/(q[2]-p[2]),r=1/Math.sqrt(1+x*x+z*z);
  const v=rows[i][j];v.push([x*r,r,z*r]);
  if(!i||!j)continue;
  const u=rows[i-1][j-1],b0=rows[i][j-1],b1=rows[i-1][j];
  if(sign>0){d.slope(u,b0,v);d.slope(u,v,b1);}
  else{d.slope(u,v,b0);d.slope(u,b1,v);}
 }
 // Close the near edge down to bedrock underneath the quay.
 for(let j=0;j<nz;j++){
  const a=rows[0][j][0],b=rows[0][j+1][0];
  d.face(a,b,[b[0],-12,b[2]],[a[0],-12,a[2]],[.22,.21,.18]);
 }
 return rows;
}
export function terrain(d){
 d.part(0);
 const west=bank(d,-1),east=bank(d,1);
 // Barycentric height on the actual triangle, avoiding any discrepancy
 // between continuous ridges and their representation on the mesh.
 function height(x,z){
  const rows=x<0?west:east;
  const k=Math.max(0,(Math.sqrt(2.56+.116*Math.max(0,Math.abs(x)-64))-1.6)/.058);
  const m=Math.max(0,(96-z)/3.8);
  const s=k<=40?k:k<=60?40+(k-40)/2:50+(k-60)/3;
  const t=m<=56?m:m<=80?56+(m-56)/2:68+(m-80)/4;
  const i=Math.min(nx-1,Math.floor(s)),j=Math.min(nz-1,Math.floor(t));
  const p=rows[i][j][0],q=rows[i+1][j+1][0];
  const u=clamp((x-p[0])/(q[0]-p[0])),v=clamp((z-p[2])/(q[2]-p[2]));
  return p[1]*(1-Math.max(u,v))+q[1]*Math.min(u,v)+Math.abs(u-v)*(u>v?rows[i+1][j]:rows[i][j+1])[0][1];
 }
 alps(d);lake(d,height);coves(d,height);village(d,height);gorge(d);outcrops(d,height);forest(d,height);roads(d,height);resort(d,height);
}

// Erosion follows the underlying terrain. Each exposure forms a sloping
// sheet woven into the ground at all four edges. Fractures traverse many
// samples, and turn downwards into the gullies that feed the upper lake.
function outcrops(d,height){
 let state=938483;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const unit=(x,y,z)=>{const r=1/(Math.hypot(x,y,z)||1);return [x*r,y*r,z*r];};

 for(let k=0;k<128;k++){
  const side=k%2?1:-1,lip=k>=112,dam=k<24||lip,near=k>=24&&k<52;
  // Use smaller patches in the far watershed, where individual
  // fractures project to less than a pixel from the town quays.
  const N=dam?11:near?8:6,M=dam?7:near?5:4;
  const cx=lip?77+9.2*((k-112)>>1):dam?76+(k>>1)*7.9:near?171+42*rand():98+rand()*156;
  const cz=lip?-103.1-2.8*rand():dam?-107-11*rand():near?-90+rand()*99:-195+rand()*79;
  const len=dam?11+rand()*17:18+rand()*35;
  const width=lip?7.4:dam?8+rand()*7:11+rand()*14;
  const angle=(dam?.04:1.57)+.74*(rand()-.5),cos=Math.cos(angle),sin=Math.sin(angle);
  const drift=lip?.13*rand()-.07:rand()*.67-.33,front=.66+.48*rand(),tint=rand();
  const rows=[];
  for(let i=0;i<=N;i++){
   const row=[];
   for(let j=0;j<=M;j++){
    const u=(i+.46*(rand()-.5))/N,v=(j+.54*(rand()-.5))/M;
    const f=clamp(Math.sin(u*Math.PI))*clamp(Math.sin(v*Math.PI));
    const l=len*(u-.5),w=width*(v-.5)+drift*l;
    const x=Math.max(64.5,cx+l*cos-w*sin),z=cz+l*sin+w*cos;
    const y=height(x*side,z);
    const joint=noise(.36*x+.22*z,.13*z+.06*y);
    const cleft=1-Math.abs(2*noise(.16*x+.08*z,.22*z-.17*x)-1);
    const toe=Math.min(1,Math.max(0,(y-9)*.09));
    const fold=front*(.72+.5*joint+.31*cleft);
    const h=f*fold*(lip?7.2:dam?6.2:9.3)*toe-1.8;
    const a=Math.max(64.12,x-h*(dam?.22:.55));
    const b=z+(dam?.66:.14)*h;
    const p=[side*a,y+h*(.67+rand()*.34),b];
    // Dirt at the root of each fold leaves cool shadows in recesses,
    // while the broken upper surfaces retain a sun-bleached edge.
    const occlusion=.52+.48*ease(f*2.7);
    const shade=(.49+.46*joint+.32*cleft+.14*rand())*occlusion;
    const c=[(.202+.119*tint)*shade,(.206+.086*tint)*shade,(.213+.037*tint)*shade,25];
    row.push([p,c]);
   }
   rows.push(row);
  }
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
   const a=rows[Math.max(0,i-1)][j][0],b=rows[Math.min(N,i+1)][j][0];
   const p=rows[i][Math.max(0,j-1)][0],q=rows[i][Math.min(M,j+1)][0];
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=q[0]-p[0],v=q[1]-p[1],w=q[2]-p[2];
   const normal=unit(side*(z*v-y*w),side*(x*w-z*u),side*(y*u-x*v));
   const vertex=rows[i][j];vertex.push(normal);
   const exposed=clamp(.12+.88*normal[1]);
   const lichen=ease((exposed-.38)*2.3)*noise(vertex[0][0]*.16,vertex[0][2]*.15);
   vertex[1][0]*=.95+.08*exposed-.52*lichen;
   vertex[1][1]*=.92+.11*exposed-.29*lichen;
   vertex[1][2]*=.95-.55*lichen;
   if(!i||!j)continue;
   const m=rows[i-1][j-1],r=rows[i-1][j],s=rows[i][j-1];
   if(side>0){d.slope(m,r,vertex);d.slope(m,vertex,s);}
   else{d.slope(m,vertex,r);d.slope(m,s,vertex);}
  }
 }
}
