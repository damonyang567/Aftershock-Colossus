// The eleven volcanic islands are static in the ocean frame. Build the
// ridges, ray visibility and vertex normals just once, then apply only
// the ship's tilt in the vertex shader. Each radial seam is shared.
const coastlineSamples=64;
const islandRows=20;
const terrainStride=8;
function unit(x){return Math.max(0,Math.min(1,x));}
function smooth(a,b,x){let t=unit((x-a)/(b-a));return t*t*(3-2*t);}
function fract(x){return x-Math.floor(x);}
function hash(x,y){
 // Match the float hash used by cloudN.
 const f=Math.fround;
 const a=fract(f(x*f(.1031))), b=fract(f(y*f(.1030))), c=fract(f(x*f(.0973)));
 const d=f(f(f(a*f(b+f(33.33)))+f(b*f(c+f(33.33))))+f(c*f(a+f(33.33))));
 return fract(f(f(f(a+d)+f(b+d))*f(c+d)));
}
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y);
 const a=smooth(0,1,x-i),b=smooth(0,1,y-j);
 return (1-b)*((1-a)*hash(i,j)+a*hash(i+1,j))+b*((1-a)*hash(i,j+1)+a*hash(i+1,j+1));
}
function shoreline(x,z){
 return .78+.32*noise(x*.034+9.1,z*.034-8.2)+.12*noise(x*.087,z*.087);
}
const profiles=[
 // height, offset along ridge, secondary peak, shore escarpment, gap
 [.76,-.12,.62,.66,.44],[.63,.22,.69,.85,.55],
 [.69,-.26,.34,1.02,.71],[.94,.18,.48,.71,.63],
 [.96,.14,.71,.71,.52],[.46,.01,.24,.27,.65],
 [.89,-.31,.48,.78,.81],[.85,-.26,.45,1.41,.56],
 [1.23,.14,.64,1.41,.73],[.76,.32,.52,.64,.6],
 [.68,.27,.48,.84,.53]
];
export function createIslands(islands,destination){
 const steps=coastlineSamples, rows=islandRows, n=steps*rows;
 const data=destination||new Float32Array(n*islands.length*terrainStride);
 const elevation=new Float32Array(96*96);
 for(let id=0;id<islands.length;id++){
  const [cx,cz,rx,rz,peak]=islands[id];
  const [tall,offset,secondary,bluff,neck]=profiles[id%profiles.length];
  const base=id*n*8;
  const aim=Math.atan2(-cz,-cx)+.54*(fract((id+.17)*.569)-.5);
  const east=Math.cos(aim),north=Math.sin(aim);
  const scale=39/Math.max(rx,rz);
  const extent=peak*tall;
  let summit=0;
  elevation.fill(-6);
  for(let i=0;i<steps;i++){
   const ang=2*Math.PI*i/steps;
   const dx=Math.cos(ang),dz=Math.sin(ang);
   const reach=shoreline(cx+rx*dx,cz+rz*dz);
   // A talus slope, then a short vertical sea cliff. Sandy coves open
   // where the coastal bedrock dips below the waterline.
   // Two resistant capes frame the open channel. A tilted bedrock
   // seam carries into the neighbouring island, broken by a bay.
   const sill=id===7?smooth(15,5,i)*smooth(1,6,i):id===8?smooth(58,62,i)*smooth(64,62,i):0;
   const headland=Math.max(.82*sill,noise(dx*2.85+id*5.72,dz*2.85+id*.39));
   const crag=smooth(.49,.88,headland+.17*noise(dx*8.7,dz*8.7+id*2.7));
   const coastal=bluff*crag*(9+21*headland+14*sill)*(1+.24*sill);
   for(let j=0;j<rows;j++){
    const r=j<16?j*.055:j===16?.928:j===17?.974:j===18?1:1.024;
    const radius=r*(1+(reach-1)*smooth(.22,1,r));
    const u=dx*radius,v=dz*radius;
    const x=cx+u*rx,z=cz+v*rz;
    const across=v*east-u*north,along=u*east+v*north;
    const t=across-offset;
    const shift=.112*Math.sin(across*5.7+id*2.86)+.039*Math.sin(across*13.7);
    const broad=noise(x*.012+id*7,z*.012-4.9);
    const block=noise((x*.79+z*.61)*.027,(z*.79-x*.61)*.027+1.33*broad);
    const spur=1-Math.abs(2*block-1);
    const stream=1-Math.abs(2*noise((across+.053*broad)*11+id*7,along*4+block*.77)-1);
    const chip=noise(x*.091+block,z*.091+broad);
    // Three fault strands meet at a broken saddle. Narrow drainage runs
    // down each flank and stops at a separate raised marine terrace.
    const crest=along-shift+.094+.084*(broad-.5);
    const spine=1-Math.sqrt(1.32*t*t+2.31*crest*crest+.0041);
    const branch=across+(offset<0?-.45:.43);
    const spurLine=secondary*(1-Math.sqrt(2.89*branch*branch+3.72*(crest+.15-.56*branch)**2));
    const spur2=.49*(1-Math.sqrt(1.92*(across+.19)**2+5.2*(crest-.285+.43*across)**2));
    const ridge=Math.max(0,spine,spurLine,spur2);
    const apron=smooth(.97,.54,r);
    const rough=1-.89*smooth(.3,.81,ridge);
    const mass=ridge*(1+.26*(broad-.43)+rough*(.27*(spur-.61)+.19*(stream-.6)));
    const foothill=.16*neck+.128*(broad-.44)+rough*(.089*(spur-.43)+.056*(stream-.37));
    const rugged=(mass+foothill)*extent*apron+(chip-.47)*4.55*apron;
    const shelf=smooth(.97+.033*chip,.76+.14*block+.028*sill,r);
    const edge=smooth(.33,.76,r)*coastal*(.43+.74*block+.28*stream)*(.09+.91*shelf);
    const terrain=Math.max(0,rugged)+edge;
    const h=j===19?-6:j===18?.24:j===17?1.02+edge*(.31+.97*chip+.32*sill):1.54+terrain;
    const k=base+8*(j*steps+i);
    data[k]=x;data[k+1]=h;data[k+2]=z;data[k+3]=crag*smooth(.53,.89,r)*(.72+.44*chip);
    // Keep the raw heights in a spare normal channel until the full
    // ring exists. Filtering in place would bias slopes near the seam.
    data[k+4]=h;
    summit=Math.max(summit,data[k+4]);
   }
  }
  for(let j=0;j<rows;j++)for(let i=0;i<steps;i++){
    const k=base+8*(j*steps+i);
    let h=data[k+4];
    if(j>0&&j<15&&h<summit){
     // Round isolated teeth on the ridges. Keep summits, the terrace
     // and all beach samples exact, including the palm anchor points.
     const ring=base+8*j*steps+4;
     const across=data[ring+8*((i+63)&63)]+data[ring+8*((i+1)&63)]-2*h;
     const along=data[k+4-8*steps]+data[k+4+8*steps]-2*h;
     const limit=.021*extent;
     h+=Math.max(-limit,Math.min(limit,.15*across+.11*along));
     data[k+1]=h;
    }
    const gx=Math.round((data[k]-cx)*scale+48),gz=Math.round((data[k+2]-cz)*scale+48);
    if(gx>0&&gx<95&&gz>0&&gz<95){
     const index=gx+gz*96;
     for(let a=-96;a<=96;a+=96)for(let b=-1;b<=1;b++){
      elevation[index+a+b]=Math.max(elevation[index+a+b],h);
     }
    }
  }
  bakeIslandNormals(data,base,cx,cz,scale,elevation);
  bakeCrownRoots(data,base,cx,cz,rx,rz);
 }
 return data;
}

// Pick a broken line of high points as seen from the shipping channel.
// The first interior ring has no escarpment. Store the selected vertex
// indices there with a negative sign, leaving the waterline untouched.
const crownBands=58;
function bakeCrownRoots(data,base,cx,cz,rx,rz){
 const distance=Math.hypot(cx,cz);
 const tx=cz/distance,tz=-cx/distance;
 const span=Math.hypot(tx*rx,tz*rz);
 const scores=new Float32Array(crownBands).fill(-Infinity);
 for(let vertex=64;vertex<17*64;vertex++){
  const k=base+vertex*8;
  const depth=(data[k]*cx+data[k+2]*cz)/distance;
  const projected=(data[k]*tx+data[k+2]*tz)*distance/depth;
  const slot=Math.floor((.5+.5*projected/span)*crownBands);
  if(slot<0||slot>=crownBands)continue;
  const score=(data[k+1]-28-2.8*data[k+3]+1.7*data[k+5])*distance/depth;
  if(score>scores[slot]){
   scores[slot]=score;
   data[base+(64+slot)*8+3]=-vertex;
  }
 }
}

function bakeIslandNormals(data,base,cx,cz,scale,elevation){
  const steps=coastlineSamples,rows=islandRows;
  // Face normals summed in the tangent plane keep the ridgeline crisp,
  // preserve sediment flats and suppress the radial spokes at the summit.
  for(let j=0;j<rows;j++)for(let i=0;i<steps;i++){
   const k=base+8*(j*steps+i);
   const a=base+8*(Math.max(1,j)*steps+((i+63)&63));
   const b=base+8*(Math.max(1,j)*steps+((i+1)&63));
   const c=Math.max(base+i*8,k-512),e=j===19?k:k+512;
   const ax=data[b]-data[a],ay=data[b+1]-data[a+1],az=data[b+2]-data[a+2];
   const bx=data[e]-data[c],by=data[e+1]-data[c+1],bz=data[e+2]-data[c+2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
   const inv=(ny>=0?1:-1)/Math.max(.0001,Math.sqrt(nx*nx+ny*ny+nz*nz));
   data[k+4]=nx*inv;data[k+5]=ny*inv;data[k+6]=nz*inv;
   const gx=(data[k]-cx)*scale+48,gz=(data[k+2]-cz)*scale+48;
   let shadow=0;
   for(let d=3;d<36;d+=2){
    const sx=Math.round(gx+d*.8496),sz=Math.round(gz-d*.5274);
    if(sx>=96||sz<0)break;
    const block=elevation[sz*96+sx]-data[k+1]-(d-.83)*1.13/scale;
    shadow=Math.max(shadow,unit(block*scale*.47));
   }
   data[k+7]=1-shadow;
  }
  // Every spoke shares a centre vertex, including its lighting.
  for(let c=4;c<8;c++){
   let sum=0;
   for(let i=0;i<steps;i++)sum+=data[base+i*8+c];
   for(let i=0;i<steps;i++)data[base+i*8+c]=sum/steps;
  }
}

export const islesVertex=`
  let cell=i-odOceanCellCount;
  let island=cell/1216u;
  let row=(cell%1216u)/64u+ij.y;
  let jx=(cell+ij.x)&63u;
  let index=2u*(island*1280u+row*64u+jx);
  let bedrock=odTerrain[index];
  let lighting=odTerrain[index+1u];
  let up=normalize(vec3f(trim.y,1.,-trim.z));
  let p=bedrock.xz;
  o.at=vec3f(p.x,odMean(p,trim),p.y)+up*bedrock.y;
  let toward=normalize(-odAtolls[island].xy);
  o.land=vec4f(bedrock.y,max(0.,bedrock.w),lighting.w,1.+.24*toward.y);
  o.ride=vec4f(lighting.xyz,toward.x);
  return o;
`;
export const islesSurface=`
var<storage,read> odTerrain:array<vec4f>;

// Intersect a ray from the island centre with its baked shoreline edge.
// Row 18 is .24 m above datum. Row 19 is 2.4% farther out at -6 m,
// so the zero-height cut scales both endpoints by 1 + .024 * .24 / 6.24.
fn odCoastRange(id:u32,b:vec4f,q:vec2f)->f32{
 let d=length(q);
 let scale=min(b.z,b.w);
 if(d<.7||d>1.67){return (d-1.)*scale;}
 let sector=u32(floor(atan2(q.y,q.x)*10.18591636+64.))&63u;
 let base=2u*(1280u*id+1152u);
 let a=odTerrain[base+2u*sector].xz-b.xy;
 let end=odTerrain[base+2u*((sector+1u)&63u)].xz-b.xy;
 let edge=end-a;
 let ray=q*b.zw;
 let hit=(a.x*edge.y-a.y*edge.x)*1.000923077/max(.001,ray.x*edge.y-ray.y*edge.x);
 let radius=mix(hit*d,1.,smoothstep(1.31,1.67,d));
 return (d-radius)*scale;
}

// Value and its two partial derivatives from the same four corner values.
// The gradients light the rounded crowns individually without texture reads.
fn odLeafField(u:vec2f)->vec3f{
 let cell=floor(u);
 let f=fract(u);
 let t=f*f*(3.-2.*f);
 let v=6.*f*(1.-f);
 let a=cityFxHash(cell);
 let b=cityFxHash(cell+vec2f(1.,0.));
 let c=cityFxHash(cell+vec2f(0.,1.));
 let d=cityFxHash(cell+1.);
 let lo=mix(a,b,t.x);
 let hi=mix(c,d,t.x);
 return vec3f(mix(lo,hi,t.y),v*vec2f(mix(b-a,d-c,t.y),hi-lo));
}
// A level slice alone stretches into stripes on cliffs. Interpolating two
// independent slices in elevation gives a stable three-dimensional forest.
fn odCrownField(q:vec3f)->vec4f{
 let u=fract(q.y);
 let f=u*u*(3.-2.*u);
 let offset=vec2f(19.,37.);
 let uv=q.xz+offset*floor(q.y);
 let a=odLeafField(uv);
 let b=odLeafField(uv+offset);
 let v=mix(a,b,f);
 return vec4f(v.x,v.y,6.*u*(1.-u)*(b.x-a.x),v.z);
}

// One forest canopy is the upper envelope of overlapping crowns. A
// jittered lattice keeps the big trees separate and a finer value field
// breaks the edge of each crown. Slope and azimuth are fixed in the
// island frame, so the treetops stay put as the player circles the ship.
fn odPalmCrown(u:vec2f)->vec4f{
 let cell=floor(u);let uv=fract(u);
 let seed=vec4f(cityFxHash(cell),cityFxHash(cell+vec2f(1.,0.)),
                cityFxHash(cell+vec2f(0.,1.)),cityFxHash(cell+1.));
 let dx=uv.x-vec4f(0.,1.,0.,1.)+.58*(seed-.5);
 let dy=uv.y-vec4f(0.,0.,1.,1.)+.61*(fract(seed*17.97)-.5);
 let height=.24+.32*fract(seed*43.31)-dx*dx-dy*dy;
 let pairA=select(vec4f(height.x,dx.x,dy.x,seed.x),vec4f(height.y,dx.y,dy.y,seed.y),height.y>height.x);
 let pairB=select(vec4f(height.z,dx.z,dy.z,seed.z),vec4f(height.w,dx.w,dy.w,seed.w),height.w>height.z);
 return select(pairA,pairB,pairB.x>pairA.x);
}
fn odCliff(c:VertexOutput,up:vec3f,n:vec3f)->vec3f{
 let h=c.land.x;
 let p=c.at;
 let q=p.xz-up.xz*h;
 let range=length(camera.at-p);
 let geo=select(-n,n,dot(n,up)>=0.);
 let east=normalize(vec3f(1.,-c.sea.y,0.));
 let south=cross(east,up);
 let basis=mat3x3f(east,up,south);
 let broad=normalize(basis*c.ride.xyz);
 let slope=clamp(dot(broad,up),0.,1.);
 // Keep the basalt faces crisp as the forest softens the uplands.
 let form=normalize(mix(broad,geo,.013+.124*smoothstep(.55,1.,c.land.y)));
 let world=vec3f(q.x,h,q.y);
 let valley=odCrownField(world*vec3f(.061,.041,.061));
 let grove=odCrownField(world*.224+valley.x*.78);
 let toward=vec2f(c.ride.w,(c.land.w-1.)/.24);
 let tangent=vec2f(-toward.y,toward.x);
 let plane=vec2f(dot(q,tangent),h*.81-dot(q,toward)*.59);
 let tree=odPalmCrown(plane*.319+vec2f(grove.x,valley.x)*.76);
 // Follow a continuous grove through crown boundaries. Small leaf
 // highlights merge at distance before they fall below a pixel.
 let detail=1.-smoothstep(235.,860.,range);
 let twig=mix(vec3f(.5,0.,0.),odLeafField(plane*.932+grove.x*.31),detail);
 let height=smoothstep(-.07,.51,tree.x+.169*(twig.x-.5));
 let direction=east*tangent.x+south*tangent.y;
 let capNormal=normalize(form*.53+up*(tree.z+height*.48)+direction*tree.y);
 let crown=.302*valley.x+.267*grove.x+.224*height+.095*tree.w+.112*twig.x;
 let leafBump=direction*twig.y+up*twig.z;
 let foliage=normalize(mix(form,capNormal,.31+.14*detail)-basis*grove.yzw*.31-leafBump*.38);
 let crease=vec2f(.15*q.x-.093*q.y,.134*q.y+.112*q.x)+h*vec2f(.057,-.026);
 let vein=cloudN(crease+valley.x*.64);
 let strata=cloudN(crease*vec2f(2.41,3.84)+h*.067+.51*vein);
 let coastal=1.-smoothstep(8.,37.,h);
 let scarp=max(c.land.y*(.36+.74*coastal),1.04-slope);
 let crags=smoothstep(.415,.795,scarp+.48*(vein-.51)+.31*(valley.x-.45)+.14*(strata-.55)-.14*(grove.x-.5));
 let grit=1.-smoothstep(1.38,3.73,h+.62*grove.x+5.4*c.land.y);
 let wood=mix(vec3f(.002,.011,.005),vec3f(.137,.174,.019),smoothstep(.307,.843,crown));
 let breakage=abs(vein-.48)+.24*strata-.12*(.52-grove.x);
 let seam=smoothstep(.11,.29,abs(strata-.54)+.27*abs(vein-.5));
 let stone=mix(vec3f(.016,.011,.019),vec3f(.291,.142,.092),smoothstep(.11,.603,breakage))*(.39+.88*seam);
 let beach=mix(vec3f(.48,.311,.164),vec3f(.955,.823,.586),smoothstep(.26,1.16,h+.27*(vein-.5)+.11*(strata-.5)));
 let terrain=mix(mix(wood,stone,crags),beach,grit);
 let fault=normalize(form-basis*(.54*grove.yzw+.24*valley.yzw));
 let normal=normalize(mix(mix(foliage,fault,crags),up,grit*.76));
 let skyAccess=clamp(.49+.39*slope+.36*valley.x,.33,1.);
 let sun=odLagoonSun(c.sea.xyz);
 let light=max(0.,dot(normal,sun));
 let upland=smoothstep(-.15,.48,dot(broad,sun));
 let shadow=(.23+.77*smoothstep(.075,.94,c.land.z))*(.27+.73*upland)*(.51+.81*valley.x);
 let blueFill=vec3f(.013,.029,.055)*(1.-shadow)*(.61+.51*grove.x);
 let diffuse=vec3f(.156,.254,.489)*skyAccess+vec3f(1.978,1.647,1.183)*light*sunlightPower()*shadow;
 let colour=(terrain*diffuse*(.381+.56*grove.x+.28*height+.15*twig.x+.283*valley.x)+blueFill)*mix(vec3f(1.),vec3f(.058,.086,.158),nightfall());
 let haze=.104+.625*smoothstep(355.,1440.,range);
 let twilight=smoothstep(.1,12.,c.sea.x);
 let shaded=colour*mix(vec3f(1.),vec3f(.27,.36,.59),twilight);
 return mix(shaded,aerial(shaded,p),haze);
}
`;

// Quiet anchorages beyond the navigable channel. Each sloop has two curved
// sails, a tapered hull, waterline paint, a stepped cabin and a mast. They
// are actual double-sided geometry and turn with the sea's gravity frame.
const crownStart=8*60+2*512+11*18*13+11*7*12;
export const sloopCount=crownStart+11*crownBands;
export const sloopVertex=`
  if(boatCell>=${crownStart}u){
   let stand=boatCell-${crownStart}u;
   let island=stand/${crownBands}u;
   let column=stand%${crownBands}u;
   let base=island*1280u;
   let anchor=odTerrain[2u*(base+64u+column)].w;
   if(anchor>=0.){o.at=camera.at-camera.forward;return o;}
   let index=2u*(base+u32(-anchor));
   let root=odTerrain[index];
   let shade=odTerrain[index+1u];
   let atoll=odAtolls[island];
   let toward=normalize(-atoll.xy);
   let along=vec2f(-toward.y,toward.x);
   let seed=fract((f32(stand)+.27)*vec2f(.6180339,.351417));
   // Each stand is fixed across the ridge. Its lower edge is buried
   // beneath the exact vertex from which its silhouette was sampled.
   let radius=clamp(length(along*atoll.zw)*.024,2.6,6.7)*(.71+.55*seed.x);
   let offset=(2.*q.x-1.)*radius;
   let h=root.y+(q.y*2.-.96)*radius*(.55+.34*seed.y);
   let pos=root.xz+along*offset;
   let vertical=normalize(vec3f(trim.y,1.,-trim.z));
   o.at=vec3f(pos.x,odMean(pos,trim),pos.y)+vertical*h;
   o.land=vec4f(h,seed.y,shade.w,3.75);
   o.ride=vec4f(q*2.-1.,toward);
   return o;
  }
  if(boatCell>=4078u){
   // Broken columns where a harder basalt seam meets the surf. The
   // base stays below low water, with a narrower terraced shoulder.
   let part=boatCell-4078u;
   let basalt=part/12u;
   let id=basalt/7u;
   let rock=basalt%7u;
   let centre=odAtolls[id];
   let toward=normalize(-centre.xy);
   let roots=u32(atan2(toward.y,toward.x)*10.18591636+64.+4.61*(f32(rock)-3.));
   let root=odTerrain[2u*(1280u*id+1152u+(roots&63u))];
   let vertical=normalize(vec3f(trim.y,1.,-trim.z));
   let scale=fract((f32(basalt)+.331)*vec3f(.317,.671,.74));
   let panel=part%12u;
   let ring=f32(panel/6u+ij.y);
   let side=(panel+ij.x)%6u;
   let phi=f32(side)*1.04719755+2.77*scale.x;
   let lip=fract(f32(side)*.382+scale.z);
   let radius=(1.-ring*(.22+.14*ring))*(.79+.57*lip);
   let extent=(4.16+6.59*scale.z)*(.46+.91*root.w);
   let dir=vec2f(cos(phi),sin(phi));
   let size=extent*(.91+.29*scale.x);
   let lift=(.21+.64*scale.y+.34*root.w)*size;
   let peak=select(mix(-2.4,lift*(.24+.48*lip),ring),lift,ring==2.);
   let toe=root.xz+size*(toward*(.19-.26*ring)+vec2f(-toward.y,toward.x)*.14*ring);
   let pos=toe+size*dir*vec2f(.83,1.16)*radius;
   o.at=vec3f(pos.x,odMean(pos,trim),pos.y)+vertical*peak;
   o.land=vec4f(peak,1.,.87,1.+.24*toward.y);
   o.ride=vec4f(dir.x,.19+.54*ring,dir.y,toward.x);
   return o;
  }
  if(boatCell>=1504u){
   // Three coconuts at the high-water edge of a pocket beach. Roots
   // interpolate between the exact terrain vertices used by the bank.
   let piece=boatCell-1504u;
   let palm=piece/13u;
   let panel=piece%13u;
   let coast=palm/18u;
   let clump=(palm%18u)/3u;
   let centre=odAtolls[coast];
   let spoke=atan2(-centre.y,-centre.x)*10.18591636+64.;
   let seed=f32(palm)+.518;
   let value=fract(seed*vec3f(.75813,.428181,.3321));
   let line=u32(spoke+4.81*(f32(clump)-2.5)+1.69*value.z);
   let row=select(16u,17u,value.y>.35);
   let sampleBase=1280u*coast+64u*row;
   let rootA=odTerrain[(sampleBase+(line&63u))*2u];
   let rootB=odTerrain[(sampleBase+((line+1u)&63u))*2u];
   let root=mix(rootA,rootB,.13+.72*value.x);
   if(root.y>10.||root.w>.6){
    o.at=camera.at-camera.forward;return o;
   }
   let up=normalize(vec3f(trim.y,1.,-trim.z));
   let east=normalize(vec3f(1.,-trim.y,0.));
   let north=cross(east,up);
   let bend=east*(value.x-.57)+north*(value.y-.39);
   let h=6.3+7.9*value.y;
   let top=up*h+bend*(3.11+value.z);
   let base=vec3f(root.x,odMean(root.xz,trim),root.z)+up*root.y;
   var tree=vec3f(0.);
   var colour=vec3f(.068,.029,.014);
   if(panel==0u){
    let view=camera.at-base;
    let side=cross(up,view);
    let width=side*inverseSqrt(max(.00001,dot(side,side)));
    tree=mix(-up*.48,top,q.y)+width*(q.x-.5)*(.68-.31*q.y);
   }else{
    let leaf=f32((panel-1u)/2u);
    let t0=.5*(f32((panel-1u)%2u)+q.y);
    let phi=leaf*2.399963+value.x*6.2832;
    let radial=east*cos(phi)+north*sin(phi);
    let rib=normalize(cross(up,radial)+up*.51);
    let crownSeed=fract(value.z+3.11*value.x*value.y);
    let tilt=fract(leaf*.738+crownSeed*.69);
    let reach=(3.66+1.97*crownSeed)*(.82+.36*tilt)*t0;
    let roll=(1.-abs(2.*t0-1.));
    tree=top+radial*reach+rib*(q.x-.5)*(.24+2.36*roll)+
         up*(t0*(5.8+1.4*tilt)-t0*t0*(5.07+3.54*tilt));
    colour=mix(vec3f(.012,.049,.004),vec3f(.148,.193,.019),.26*value.y+.46*roll+.274*tilt);
   }
   o.at=base+tree;
   o.land=vec4f(colour,4.);
   return o;
  }
  if(boatCell>=480u){
   // Parallax between the indigo foothills and the far blue divide
   // keeps individual islands separate when seen from the jet ski.
   let part=boatCell-480u;
   let far=f32(part/512u);
   let theta=f32((part+ij.x)&511u)*.0122718463;
   let ray=vec2f(cos(theta),sin(theta));
   let shoulder=cloudN(ray*4.21+vec2f(far*17.08,1.65));
   let flank=cloudN(ray*14.9+far*12.9+shoulder*.45);
   let notch=1.-abs(2.*cloudN(ray*41.36+flank*.76)-1.);
   let field=smoothstep(.4-.084*far,.862,shoulder+.27*(flank-.5));
   let crest=mix(83.,128.,far)*field*(.53+.56*flank+.24*notch);
   let radius=1460.+760.*far+164.*shoulder+68.*flank+q.y*85.;
   let pos=ray*radius;
   let high=mix(-19.,crest-4.,q.y);
   let up=normalize(vec3f(trim.y,1.,-trim.z));
   o.at=vec3f(pos.x,odMean(pos,trim),pos.y)+up*high;
   o.land=vec4f(high,flank,far,4.25);
   return o;
  }
  let yacht=boatCell/60u;
  let panel=boatCell%60u;
  let berth=array<vec4f,8>(
   vec4f(322.,179.,1.79,.97),vec4f(392.,238.,2.54,.81),
   vec4f(-302.,161.,1.42,.84),vec4f(-171.,494.,.61,1.13),
   vec4f(452.,-384.,.27,.88),vec4f(-312.,-201.,2.39,1.08),
   vec4f(5.,-377.,-.31,.86),vec4f(-280.,-90.,1.98,.76))[yacht];
  let toward=vec2f(cos(berth.z),sin(berth.z));
  let vertical=normalize(vec3f(trim.y,1.,-trim.z));
  let along=normalize(vec3f(toward.x,-trim.y*toward.x+trim.z*toward.y,toward.y));
  let beam=cross(along,vertical);
  var pt=vec3f(0.);
  var paint=vec3f(.889,.904,.879);
  if(panel<31u){
   let s=select((f32(panel%6u)+q.x)/6.,0.,panel==30u);
   let sheer=.93+.38*s*s+.12*cos(s*6.2831853);
   let span=(1.-pow(s,2.81))*(1.33+1.5*s);
   let lo=select(-.61,.235,panel>=12u);
   let hi=select(.235,sheer,panel>=12u);
   let height=select(mix(lo,hi,q.y),sheer,panel>=24u);
   let side=select(select(-1.,1.,(panel/6u)%2u==0u),q.y*2.-1.,panel>=24u);
   pt=vec3f(-5.6+12.1*s,height,span*side*(.64+.36*smoothstep(-.61,sheer,height)));
   if(panel<12u){paint=vec3f(.012,.054,.119);}
   if(panel==30u){
    pt=vec3f(-5.6,mix(-.61,sheer,q.y),span*(2.*q.x-1.)*(.64+.36*smoothstep(0.,1.,q.y)));
   }
  }else if(panel<35u){
   let phi=(f32(panel-31u)+q.x)*1.5707963;
   pt=vec3f(.46+.085*cos(phi),1.+14.7*q.y,.085*sin(phi));
   paint=vec3f(.25,.283,.304);
  }else if(panel<51u){
   let jib=panel>=43u;
   let st=vec2f((f32((panel-35u)%4u)+q.x)*.25,(f32(((panel-35u)/4u)%2u)+q.y)*.5);
   let luff=select(12.97,11.76,jib);
   let chord=(1.-st.y)*select(-5.71,5.48,jib);
   let cut=sin(st.x*3.14159265)*(1.-st.y);
   let bow=select(-.22,.245,jib);
   let belly=.83*cut+.84*(1.-st.y)*st.x;
   pt=vec3f(.46+bow+st.x*chord,2.22+st.y*luff+.13*st.x,belly);
   paint=mix(vec3f(.728,.805,.916),vec3f(1.18,1.141,1.019),.27+.73*cut);
   if(jib){paint*=vec3f(.87,.919,.96);}
  }else if(panel<56u){
   let corner=array<vec2f,4>(vec2f(-2.86,-1.18),vec2f(.8,-1.18),vec2f(.8,1.18),vec2f(-2.86,1.18));
   let edge=panel-51u;
   let pos=mix(corner[edge%4u],corner[(edge+1u)%4u],q.x);
   pt=vec3f(pos.x,.94+.86*q.y,pos.y*(1.-.17*q.y));
   paint=vec3f(.017,.061,.109);
   if(panel==55u){
    pt=vec3f(mix(-2.86,.8,q.x),1.8,(q.y*2.-1.)*.985);
    paint=vec3f(.95,.918,.798);
   }
  }else if(panel==56u){
   pt=vec3f(.46-q.x*5.93,2.15+.11*q.y,q.x*.84);
   paint=vec3f(.116,.136,.171);
  }else if(panel<59u){
   let foot=select(-5.46,6.32,panel==58u);
   pt=vec3f(mix(foot,.46,q.y)+q.x*.039,1.32+14.24*q.y,0.);
   paint=vec3f(.44,.506,.532);
  }else{
   pt=vec3f(.46-q.x*.99,15.17+.47*q.y*(1.-q.x),.12*sin(t*3.+q.x*4.)*q.x);
   paint=vec3f(.89,.138,.032);
  }
  let heave=.054*sin(t*1.48+f32(yacht)*2.01);
  let heel=.034*sin(t*.866+f32(yacht)*3.147);
  let origin=vec3f(berth.x,odMean(berth.xy,trim),berth.y);
  o.at=origin+vertical*heave+berth.w*(along*pt.x+vertical*(pt.y-heel*pt.z)+beam*(pt.z+heel*pt.y));
  o.land=vec4f(paint,4.);
  return o;
`;
export const sloopSurface=`
  if(camera.at.y<odMean(camera.at.xz,c.sea.xyz)-.12){discard;}
  if(c.land.w<3.9){
   let uv=c.ride.xy;
   let toward=c.ride.zw;
   let side=vec2f(-toward.y,toward.x);
   let leaf=cloudN(uv*vec2f(8.3,5.7)+c.land.y*83.1);
   let tuft=cloudN(uv*vec2f(3.7,2.1)+c.land.y*28.6);
   if(dot(uv,uv)>.62+.34*tuft+.18*leaf){discard;}
   let facing=toward*(1.-.45*abs(uv.x))+side*uv.x;
   var clump=c;
   clump.land=vec4f(c.land.x,0.,c.land.z,1.+.24*toward.y);
   clump.ride=vec4f(facing.x,.78+.71*uv.y,facing.y,toward.x);
   let leaves=odCliff(clump,up,up);
   return vec4f(leaves*(.77+.19*uv.y+.25*tuft+.11*leaf),1.);
  }
  if(c.land.w>4.1){
   let up=normalize(vec3f(c.sea.y,1.,-c.sea.z));
   let meters=c.land.x;
   let xy=c.at.xz-up.xz*meters;
   let far=c.land.z;
   let facet=cloudN(xy*.0123+meters*vec2f(.005,.0041));
   let shoulder=cloudN(xy*.067+facet*.46+meters*.034);
   let face=smoothstep(.28,.84,facet*.52+.24*c.land.y+.24*shoulder);
   let near=mix(vec3f(.023,.081,.139),vec3f(.069,.139,.175),face);
   let high=mix(vec3f(.074,.152,.246),vec3f(.123,.201,.283),face);
   let air=mix(near,high,far);
   let fog=1.-smoothstep(0.,93.,meters);
   let ridge=mix(air,vec3f(.18,.317,.488),.12+.24*fog);
   return vec4f(ridge*mix(vec3f(1.),vec3f(.018,.045,.1),nightfall()),1.);
  }
  let cloth=abs(dot(c.normal,odLagoonSun(c.sea.xyz)));
  let shade=vec3f(.63,.737,.884)+vec3f(.69,.622,.507)*cloth*sunlightPower();
  let yachtColour=c.land.xyz*shade*(1.-.936*nightfall());
  return vec4f(mix(yachtColour,aerial(yachtColour,c.at),.75),1.);
`;
