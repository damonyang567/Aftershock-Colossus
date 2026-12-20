// A foliage run represents a volume of fine stems. Grow sprays in the
// material frame. This part is what moves of them in the sun, a limb that
// has torn loose and, on a desk, a crown in a blast, and all of them behind
// an aperture. The shade of a crown at rest is leafShade.js. The eye and the
// mirrors have lists of what they see (coverage.js).
import {branches,leafLimit,leafCount,canopy} from './stage.js';
import {apertures} from './aperture.js';
import {state as s} from './state.js';
import {breeze} from './breeze.js';
import {group} from './canopy.js';
import {aside} from './standby.js';
export const schema={count:'u32',start:'u32',sprays:'u32'};
export const local=true;
export const pointerEvents="none";
// The two triangles meet along the woody midrib of the spray.
// Its endpoints and motion are shared, but each bank turns separately.
export const vertexCount=4;
export const pipeline={topology:"triangle-strip"};
export const instances="fronds_sprays";
export const buffers={cityFxGreen:branches,branchAir:breeze.feed};
const sways=!pointer.touch;
for(let start=0;start<leafLimit;start+=group){
 spawn({fronds:{count:0,start},at:[aside,0,9,0],size:[352,184,380]});
}
export function step(t,dt){
 const n=leafCount();breeze.n=n;
 const number=Math.min(group,Math.max(0,n-t.fronds.start));
 if(t.fronds.count!==number){
  t.fronds.count=number;
 }
 const active=number&&(apertures()||sways&&!breeze.asleep||canopy.stirs(t.fronds.start));
 const sprays=active?(s.game===102?canopy.sprays(t.fronds.start,number):number*10):0;
 if(t.fronds.sprays!==sprays){
  t.fronds.sprays=sprays;
  // A crown that draws nothing waits where nobody stands.
  t.at.space=sprays?1:aside;
 }
 if(number)canopy.fit(t,s.bounds);
}
export const shader=`
var<storage,read> cityFxGreen:array<vec4u>;
var<storage,read> branchAir:array<vec4f>;
// Every woody shoot keeps its original ten addresses. Allow more
// growth on the upward and outer nodes. The heading and pitch are
// shared by the three nodes and survive cuts, wind and body motion.
// Each pair casts a single double-area shadow at rest.
fn shootCount(w:u32)->u32{
 // Ranks 0..2 are ordinary growth nodes. Rank 3 is the Miami
 // palm's cuttable shaft and two banks, even when detached.
 if((w&0x60000080u)==0x60000080u){return 3u;}
 let shoot=(w>>21u)&255u;
 let rank=(w>>29u)&3u;
 let habit=((shoot*89u)^(shoot>>2u))&7u;
 let pairs=1u+rank+(habit>>2u)+select(0u,1u,shoot>=160u);
 return select(10u,min(10u,pairs*2u),(w&128u)!=0u);
}
struct SprigAxis{mid:vec3f,base:vec3f,along:vec3f,wide:vec3f,bend:vec3f,len:f32,grade:vec2f,dark:f32}
struct Spray{at:vec3f,uv:vec2f,baseG:vec3f,gradeG:vec2f}
// Left wing, base, tip, right wing in strip order. A skyline
// crown and the pinnae on a palm rib use both ends of a strip.
fn leafUV(corner:u32,choice:f32)->vec2f{
 let u=f32(corner&1u);let v=f32(corner>>1u);
 return select(vec2f(u+v,1.+v-u)*.5,vec2f(u,v),choice<0.||choice>1.5);
}
// A skyline row encloses a crown, not a single twig. The first two
// sprays cross through its heart. Eight smaller, offset boughs break the
// outline. Keep the first spray full size even in a one-spray mirror.
fn crownAxis(mid:vec3f,span:vec3f,stem:f32,pine:bool)->SprigAxis{
 let seed=cityFxHash(mid.xz);
 let a=fract(seed+.618034*stem);
 let b=cityFxHash(mid.zx+stem*7.31);
 let angle=6.283*a;
 let arm=vec2f(cos(angle),sin(angle));
 let toward=normalize(mid.xz);
 let across=vec2f(toward.y,-toward.x);
 let turn=select((b-.5)*2.2,(stem-.5)*.91,stem<2.);
 let side=across*cos(turn)+toward*sin(turn);
 var reach=.29+.24*b;
 var height=.32+.22*a;
 let arc=sin(4.8*stem+seed*6.28);
 var level=.5+(.49-height*.5)*arc;
 var offset=arm*(.49-.5*reach)*(1.-.32*arc*arc);
 if(pine){
  // Low sweeping skirts, then progressively shorter whorls up the leader.
  let rank=(stem-2.)*.125;
  reach=.88-.55*rank;
  height=.43-.18*rank;
  level=.5*height+.77*rank;
  offset=arm*(.5-reach*.5)*.43;
 }
 if(stem<2.){
  reach=select(.61+.14*b,.94,pine);
  height=select(.71+.13*a,1.,pine);level=height*.5;
  offset=arm*select(.064,.014,pine);
 }
 let width=side*span.xz*reach;
 let lengthY=height*span.y;
 let centre=mid+vec3f(offset.x,level-.5,offset.y)*span;
 // Even the widest leaning skirt stays inside the run used for culling.
 let lean=arm*(b-.5)*.065*reach*span.xz;
 let along=vec3f(lean.x,lengthY,lean.y);
 let wide=vec3f(width.x,0.,width.y);
 // Negative choices select the crown cutout in every colour and depth pass.
 let choice=select(-1.,-3.,pine)-b;
 return SprigAxis(mid,centre-.14*along,along,wide,vec3f(0.),1.,vec2f(choice,seed),.56*level+.27*b+.17*seed);
}
// Three strips per interval: the left bank, a continuous rib, the
// right bank. Both banks turn through the same knots as the rib. The
// two even strips cast its shadow, with no second set of stems.
fn palmSprig(mid:vec3f,span:vec3f,w:u32,grows:u32,size:f32)->SprigAxis{
 let signs=vec3u(1u,2u,4u)&vec3u(w>>21u);
 let step=select(vec3f(1.),vec3f(-1.),signs!=vec3u(0u))*max(span-.05,vec3f(0.));
 let mat=w&127u;
 let young=select(select(.54,.84,mat==58u),.28,mat==42u);
 let code=min(29u,(w>>24u)&31u);
 let first=select(select(0u,8u,code>=8u),18u,code>=18u);
 let rate=select(select(.125,.1,code>=8u),.08333333333,code>=18u);
 let t=(vec2f(0.,1.)+f32(code-first))*rate;
 let age=.5*(t.x+t.y);
 let q=vec2f(-step.z+.0002,step.x+.0003);
 let q2=dot(q,q);
 let unit=q*inverseSqrt(q2);
 let grain=fract(dot(mid,vec3f(3.71,7.81,5.13)));
 let lit=.126+.39*young+.248*age+.066*grain;
 if((grows==1u&&size==1.)||size>1.6){
  // Only a mirror smaller than a few pixels combines both banks.
  let width=select(.036-.026*age,.38,size>1.6);
  let rod=step*1.03;
  return SprigAxis(mid,mid-.14*rod,rod,vec3f(unit.x,0.,unit.y)*width,vec3f(0.),1.,vec2f(2.,grain),lit);
 }
 let bank=select(-1.,1.,grows!=0u);
 let t2=t*t;let u=1.-t;let u2=u*u;
 let tall=mid.y>2.;
 let lean=select(vec3f(.057,.0399,.04902),vec3f(.102,.044,.073),tall);
 let curl=abs(fract(dot(mid,lean)+dot(step,lean)*vec2f(-.5,.5))-.5)-.25;
 var sweep=.048+.135*t2+.108*curl;
 var side=unit;
 var width:vec2f;var drop:vec2f;
 if(tall){
  // The hanging leaflets fan out below the spine. Both banks feel
  // gravity, with extra lift on the side facing the sea breeze.
  // Ease their reach on near-vertical turns where azimuth is unstable.
  side*=min(1.,.487+63.*q2);
  let tail=t2*t2;
  let open=1.-.784*u2*u;
  // The lower bank hangs on older fronds, while the newer, inner
  // spears are still partly folded. Use the same curl at shared knots.
  let roll=.66*curl+dot(side,vec2f(.135,.062));
  let pitch=clamp(.389-.267*young+.187*t+bank*roll,vec2f(.116),vec2f(.45));
  width=(bank*(.245+.119*young)-.257*roll)*open*(1.-.975*tail);
  drop=mix(pitch,vec2f(.143),tail)*open;
  // Fold long leaflets back under their own weight. The outer reach
  // r * min(1, 1.5 - 3*r*r) peaks at 0.40825 m. Even a severed
  // frond can rotate through the wind without outrunning its box.
  let fold=min(vec2f(1.),1.5-3.*(width*width+drop*drop+sweep*sweep));
  width*=fold;drop*=fold;sweep*=fold;
 }else{
  // Keep the beach's short fans folded close to the sand.
  let tail=t2*t;let open=1.-.704*u2*u2;
  width=(bank*.352+.205*curl)*open*(1.-.878*tail);
  drop=mix(vec2f(.343),vec2f(.253),tail)*open;
 }
 let x=side.x*width+side.y*sweep;
 let z=side.y*width-side.x*sweep;
 let run=length(step);
 let small=size>1.;
 let area=select(1.,.654,small);
 let end=vec3f(x.y,-drop.y,z.y);
 let start=vec3f(x.x,-drop.x,z.x);
 // Limit twist over short intervals without moving the shared rib.
 let bend=(end-start)*(area*min(1.,3.89*run));
 let root=end*area-bend;
 let tone=fract(grain+bank*.2137);
 let pins=clamp(floor((17.6+5.4*tone)*run+.29),3.,21.);
 let grade=select(vec2f(pins,0.),vec2f(24.,pins),small)+tone;
 return SprigAxis(mid,mid-.5*step,root,step,bend,1.,grade,lit);
}
fn sprayAxis(pack:vec4u,grows:u32,size:f32)->SprigAxis{
 let ends=gridEnds(pack.xyz);let lo=ends[0];let hi=ends[1];
 let mid=(lo+hi)*.5;let span=hi-lo;
 let stem=f32(grows);
 if((pack.w&0xffffff80u)==0xffe00000u){return crownAxis(mid,span,stem,(pack.w&127u)==42u);}
 if((pack.w&0x60000080u)==0x60000080u&&cityFxPaint[196].x==102.){
  return palmSprig(mid,span,pack.w,grows,size);
 }
 let key=mid.xz+mid.y*vec2f(33.87,-77.3)+stem*vec2f(8.84,6.84);
 let b=cityFxHash(key.yx*17.3);let c=cityFxHash(key*2.14);
 // A second irrational rotation varies the lift without a fourth hash.
 let a=fract(2.7182818*b+5.828427*c);
 // Spread the ten origins through the height of the twig and sample
 // their lengths without another pair of hashes at every corner.
 let seed=cityFxHash(mid.xz+mid.y);
 let d=fract(seed+stem*.618034);let e=fract(4.219*b+.816*a);
 // Tree shoots carry their parent's heading, slope and age. Opposite
 // sides are interleaved so the five-spray sun pass sees both banks.
 let marked=(pack.w&128u)!=0u;
 let age=select(0.,f32((pack.w>>29u)&3u)*.5,marked);
 let shoot=(pack.w>>21u)&255u;
 let narrow=marked&&(shoot&1u)!=0u;
 let bearing=f32(shoot&30u)*.19634954+.09817477;
 // Keep the rake and lay of a whole fork as it bends. Seed the beds
 // separately, as their clumps have no parent heading.
 let habit=select(seed,fract(f32(shoot)*.75487766),marked);
 let slope=f32((pack.w>>26u)&7u)*.18182-.34;
 // The first pair hugs the twig. Its narrow blades connect the
 // leaf banks without a broad green clump masking the fork.
 let spine=marked&&grows<2u;
 let side=select(-1.,1.,((grows^(grows>>1u))&1u)!=0u);
 // Woody leaders reach for the sky. The young side shoots fan
 // out under their own weight, with a shared sag along each fork.
 let fan=select((.23+.86*c+.392*habit)*(.98+.12*age),.041+.14*c,spine);
 let ang=select(2.399963*stem+6.283*habit,bearing+side*fan,marked);
 let horiz=vec3f(cos(ang),0.,sin(ang));
 let rise=select(slope*.68+(a-.5)*1.145+(.5-habit)*.718-age*select(.591,.083,narrow),slope*.91+(a-.5)*.27,spine);
 let tilt=select((a-.46)*2.12+(habit-.42)*.58,rise,marked);
 let dir=horiz*cos(tilt)+vec3f(0.,sin(tilt),0.);
 let perp=vec3f(-horiz.z,0.,horiz.x);
 let roll=(b-.5)*1.79+(habit-.5)*1.375;
 // Cup the two banks about the stalk. Their tips turn in or out
 // together and reach different distances up it. Thin the wings,
 // keeping the full length of the two sprays that join each twig.
 let r=sin(roll);let q=cos(roll);let across=cross(perp,dir);
 let width=select(select(.902,.812,narrow),.475,spine)/.94;
 let curl=select(-1.,1.,habit<.41)*(.138+.302*e);
 let wide=((perp*q+across*r)*(.950-.5*curl*curl)+dir*((c-.5)*.24))*width;
 let bend=(perp*r-across*q)*(width*curl);
 let extent=length(span);
 let bladeLength=clamp(.077+extent*(.272+.29*e),.10,.42)*size*(1.-.19*age);
 let len=select(bladeLength,min(.42,.311+extent*.158)*size,spine);
 let spread=select(.93,select(.49+.168*age,.225,spine),marked);
 let center=mid+(vec3f(c,d,b)-.5)*span*spread;
 // The upper and younger sprays share their exposure to the sky.
 // Colour changes gradually on a shoot, with little random mottling.
 let shape=.30*habit+.20*c+select(0.,.5,narrow);
 return SprigAxis(mid,center,dir*.94,wide,bend,len,vec2f(shape,e),.15*d+.39*habit+.46*age);
}
fn twigSite(stem:SprigAxis,uv:vec2f)->vec3f{
 if(stem.grade.x>2.){
  return stem.base+stem.wide*uv.x+(stem.along+stem.bend*uv.x)*uv.y;
 }
 let flank=uv.x-.5;
 return stem.base+(stem.along*(uv.y-.36)+stem.wide*flank+stem.bend*abs(flank))*stem.len;
}
fn restingSpray(pack:vec4u,grows:u32,corner:u32,size:f32)->Spray{
 let axis=sprayAxis(pack,grows,size);let uv=leafUV(corner,axis.grade.x);
 return Spray(twigSite(axis,uv),uv,vec3f(0.),axis.grade);
}
// Per-spray attributes, shared by all three vertices of a visible face.
// The same corner routine is used by the visibility and lighting passes.
struct SprayFrame{axis:SprigAxis,id:u32,wave:f32,flex:vec3f,baseG:vec3f}
fn sprayFrame(pack:vec4u,twig:u32,grows:u32,size:f32)->SprayFrame{
 let id=(pack.w>>8u)&8191u;
 let axis=sprayAxis(pack,grows,size);let mid=axis.mid;
 let growth=smoothstep(1.1,6.25,mid.y);
 let paint=cityFxPaint[pack.w&127u].rgb;
 if(axis.grade.x<0.){
  let tint=mix(vec3f(.32,.83,.88),vec3f(1.22,1.02,.53),axis.grade.y);
  let foliage=paint*tint*(.31+.98*axis.dark);
  return SprayFrame(axis,0u,0.,vec3f(0.),foliage);
 }
 var flex=vec3f(0.);
 if(branchAir[0].w>.5){
  flex=textureLoad(treeWind,vec3u(twig&255u,twig>>8u,0u),0).xyz;
 }
 if(axis.grade.x>1.5){
  // Dark olive near the crown gives way to a lighter, sun-bleached
  // pigment along the frond. Mirrors and portals use the same leaf.
  let lime=axis.dark*axis.dark;
  let colour=mix(vec3f(.019,.047,.017),vec3f(.271,.326,.062),lime);
  return SprayFrame(axis,id,0.,flex,colour);
 }
 // Cool inner leaves age into warmer tips. Weight the shared fork
 // more than a single spray so the upright crowns keep a cooler hue.
 let fresh=clamp(.91*axis.dark+.265*axis.grade.y-.254*axis.grade.x,0.,1.);
 let tissue=mix(vec3f(.023,.067,.042),vec3f(.129,.156,.039),fresh);
 let base=mix(paint,tissue,.763)*mix(vec3f(.76,.846,.994),vec3f(1.04,1.055,.953),growth);
 let wave=sin(dot(mid,vec3f(.68,.39,.273))+camera.time*1.23)+.43*sin(2.6*camera.time+mid.z*3.1+axis.grade.y);
 return SprayFrame(axis,id,wave,flex,base);
}
fn sprayAt(frame:SprayFrame,uv:vec2f)->vec3f{
 var at=twigSite(frame.axis,uv);
 if(frame.axis.grade.x>1.5){
  // All points at a junction share the wind, from either direction.
  let phase=dot(at,vec3f(.46,.18,.13))+camera.time*1.24+select(0.,.79*uv.y,frame.axis.grade.x>2.);
  at+=vec3f(-.061,-.021,.015)*sin(phase);
 }else{
  at+=vec3f(.023,.005,.009)*frame.wave*(.45+.55*uv.y)*smoothstep(.33,3.,at.y);
 }
 if(frame.id>0u){at=(cityFxFrames[frame.id]*vec4f(at,1.)).xyz;}
 // The stems bend together. Tips are freer to follow the gust.
 return at+frame.flex*(.71+.29*uv.y);
}
fn sprayCorner(pack:vec4u,twig:u32,grows:u32,corner:u32,size:f32)->Spray{
 let frame=sprayFrame(pack,twig,grows,size);let uv=leafUV(corner,frame.axis.grade.x);
 return Spray(sprayAt(frame,uv),uv,frame.baseG,frame.axis.grade);
}
struct VertexOutput{at:vec3f,uv:vec2f,baseG:vec3f,gradeG:vec2f}
fn vertex(v:VertexInput,t:Thing,i:u32)->VertexOutput{
 // The three living strips of every palm stay in their old order.
 // Only the draw is compact: wind, damage and all other passes still
 // address the original twig. Pair by local strip, since three is odd.
 let palm=u32(fronds_sprays(t))==${group*3}u;
 let row=select(i/10u,i/3u,palm);
 let stem=i-row*select(10u,3u,palm);
 let twig=row+u32(fronds_start(t));
 let pack=cityFxGreen[twig];
 // Hand the same shadow samples to a severed or swaying shoot.
 // The eye and apertures still see every live member of the pair.
 let casting=camera.fov==0.;
 let paired=casting&&(pack.w&128u)!=0u;
 if(pack.w==0u||stem>=shootCount(pack.w)||(paired&&(stem&1u)!=0u)||
    (casting&&(pack.w&0x1fff00u)==0u&&branchAir[0].w<=.5)){
  var gone:VertexOutput;gone.at=toWorld(vec3f(0.),t);return gone;
 }
 let s=sprayCorner(pack,twig,stem,v.vertexIndex%4u,select(1.,1.4142,paired));
 return VertexOutput(s.at,s.uv,s.baseG,s.gradeG);
}
// Each bank has two scales: staggered leaflets around a stem, and
// the larger shoulders and light gaps left by successive flushes.
// Fade each scale at its own pixel footprint, in the material frame.
fn sprayBlade(uv:vec2f,choice:f32,footprint:f32)->vec3f{
 if(choice<0.){
  // Stable clumps, twigs and light gaps, all in the bough's own frame.
  let p=uv*2.-1.;
  let q=uv+vec2f(choice,choice*.71);
  let clump=cloudN(q*6.3);
  let small=cloudN(q*18.7);
  let fleck=cityFxHash(floor(q*53.));
  let light=.46*clump+.31*small+.23*fleck;
  var edge=dot(p,p);
  if(choice< -2.){
   let tier=fract((uv.y-.14*abs(p.x))*7.+choice);
   edge=abs(p.x)+uv.y*.94+.13*tier+.19*smoothstep(.87,1.,-p.y);
  }
  return vec3f(edge+(.54-light)*select(1.09,.64,choice< -2.),light,fleck);
 }
 if(choice>1.5){
  let x=uv.x;let y=uv.y;
  if(choice==2.){return vec3f(abs(x-.5)*1.87,1.26*x-.63,0.);}
  let phase=fract(choice);
  if(choice>=24.){return vec3f(y+.32*abs(fract(x*(.743+phase)+phase)-.5),0.,1.);}
  // Shape each pinna separately. Its centre bends away from the
  // rachis and the random length is constant all the way to the tip.
  // Every leaf curves away from the same root and tapers over
  // its last third. Surviving clusters stay visible beyond the
  // distance at which individual narrow slits would sparkle.
  let slant=.239*phase-.223;
  let cycles=footprint*min(8.12,choice);
  // Preserve the broad notches between sprays even when neighbouring
  // fine blades share a pixel. Keep the phase on the leaf, not the eye.
  let groups=abs(fract(x*(1.78+1.06*phase)+phase)-.5);
  let canopy=y+.323+.274*(groups-.25)+.538*slant;
  if(cycles>=1.83){return vec3f(canopy,0.,1.);}
  let bend=y*(.6+.4*y);
  let axis=x+slant*bend;
  // A small group of blades sweeps together. Its outside edges
  // diverge towards the tip, leaving irregular windows onto the sky.
  let lean=(groups-.25)*(.67+.71*phase);
  let lane=axis*(.884*choice)+phase+lean*(.596+1.09*bend);
  let pin=fract(lane)*2.-1.;
  let cell=floor(lane)+phase;
  let age=fract(cell*(.365+.103*cell))-.5;
  let cluster=fract(cell*.356+.713*phase)-.5;
  let ridge=pin*pin;
  let skirt=canopy+(.38*age+.17*cluster-.106)*(1.-ridge)*(1.83-cycles);
  if(cycles>=1.17){return vec3f(skirt,0.,1.);}
  // A few old leaves are torn, letting streaks of cloud through
  // the overlapping banks. The two edges close on the same tip.
  // Close the tips before they reach the straight edge of the bank.
  // A stripped or salt-burnt pinna leaves the spine itself intact.
  let tip=y*(1.218+.319*age+.174*cluster);
  let broken=smoothstep(.319,.481,age);
  let edge=abs(pin+.451*bend*cluster);
  let point=smoothstep(.63,.986,tip);
  let width=1.102-.479*tip-.681*point-broken*.851*y;
  let blur=smoothstep(.567,1.17,cycles);
  let fold=(pin*.73+age*.89+cluster*.45)*(1.-blur);
  return vec3f(mix(1.+edge-width,skirt,blur),fold,8.1*edge+blur);
 }
 let y=uv.y;let x=uv.x*2.-1.;let side=abs(x);
 let span=4.*y*(1.-y);
 let rod=side*(29.+52.*y);
 let hand=select(-1.,1.,x<0.);let seed=fract(7.87*choice+.19);
 // As the leaflets merge, one bank bows and the other recedes. Both
 // narrow at the tips, keeping the same combined width at each height.
 let bias=seed-.5;let lean=bias*hand;
 let bank=.3955-.025*choice+.20*span*lean;
 var width=bank;
 var fold=.63*(y-.5)+.46*lean;
 if(footprint<.264){
  let reach=.458+.316*span*span;
  // A shoot-specific offset breaks up the repeated rows. Round the
  // hollows as well as the lobes before the groups blur together.
  let gap=abs(fract(2.78*y-.42*side+.221*hand+seed)-.5);
  let flush=gap*gap*(3.-4.*gap);
  let shoulder=1.-smoothstep(.093,.264,footprint);
  width=min(reach,bank+shoulder*(.1675-1.332*flush));
  let pairs=floor(4.82+3.22*choice);
  let cycles=footprint*(pairs+.51);
  if(cycles<.59){
   // A tapered blade opens out from the stem then sweeps towards
   // the light. Both edges return to zero at every rank boundary,
   // so a change of reach or pitch never leaves a straight cut.
   let row=y*(pairs+.51)-side*(.32+.58*choice+.59*side)+.216*hand+.49*bias;
   let rank=floor(row);let bend=fract(row)-.5;
   let phase=fract(.618*rank+seed+.236*hand);
   let lobe=max(0.,1.-bend*bend*4.54);
   let bladeWidth=reach*(.709+.291*phase)*lobe*(1.15-.15*lobe);
   let tip=(y-.878-.029*seed)*8.15;
   let crown=(.323-.055*choice)*max(0.,1.-tip*tip);
   let radialWidth=max(crown,select(0.,bladeWidth,rank>=0.&&rank<pairs));
   let merge=smoothstep(.278,.59,cycles);
   width=mix(radialWidth,width,merge);
   // Taper the normal as well as the outline. No crease is left
   // at a former gap when two ranks merge.
   let arc=mix(fold,1.71*bend+.58*(phase-.5),min(1.,3.5*lobe));
   let turn=select(arc,x*3.6,crown*span>side);
   fold=mix(turn,fold,merge);
  }
 }
 // Taper the stalk too. A fixed width fills both ends of the
 // triangle strip, leaving a straight wedge against the sky.
 return vec3f(1.+.52*min((side-span*width)*2.97,rod-span),fold,rod);
}
fn blade(uv:vec2f,choice:f32)->vec3f{return sprayBlade(uv,choice,0.);}
fn stirShade(c:VertexOutput)->bool{return blade(c.uv,c.gradeG.x).x<.97;}
fn fragment(c:VertexOutput)->vec4f{discard;return vec4f(0.);}
// One pixel of a spray, see looseView.js.
fn sprayLook(key:u32,l:Lens)->Loose{
 // 54,000 runs at 20 faces each fit in the low 21 bits. The other
 // seven carry the resolved fold and stem from leafFaces.js.
 let face=key&0x1fffffu;
 let twig=face/20u;let grows=(face/2u)%10u;let j=face&1u;
 let pack=cityFxGreen[twig];
 let frame=sprayFrame(pack,twig,grows,1.);
 let choice=frame.axis.grade.x;
 let ua=leafUV(j,choice);let ub=leafUV(j+1u,choice);let uc=leafUV(j+2u,choice);
 let a=sprayAt(frame,ua);let b=sprayAt(frame,ub);let c=sprayAt(frame,uc);
 let h=hitFace(l,a,b,c);
 let at=h.at;let uv=ua*h.w.x+ub*h.w.y+uc*h.w.z;let base=frame.baseG;
 // The hit already has the actual displaced plane. Undo the strip's
 // alternating winding, including on a moving limb or in a blast.
 let bankNormal=select(-h.n,h.n,j!=0u);
 if(choice<0.){
  let leaf=blade(uv,choice);
  let normal=normalize(bankNormal+normalize(frame.axis.wide)*(uv.x-.5)*1.7+
    vec3f(0.,uv.y-.24+.55*(leaf.z-.5),0.));
  let light=(.13+leaf.y*(.66+1.85*leaf.y))*(.28+1.32*uv.y);
  return Loose(at,normal,base*light,vec3f(1.,.5,0.));
 }
 let fold=(f32((key>>21u)&63u)-31.)*.05;
 if(choice>1.5){
  // The crease saved by the visibility pass follows every blade.
  // Turn the shadow receiver towards the sun even on the underside.
  let along=normalize(c-a);
  let n=normalize(bankNormal+cross(bankNormal,along)*fold+along*(.53*uv.y-.138));
  let lit=select(-n,n,dot(n,cityFxSun.xyz)>0.);
  // The inner leaflets shelter one another. The woody shaft and
  // the narrow, resolved veins share a straw-coloured fibre.
  let rib=choice==2.;
  let reach=.542+.559*frame.axis.dark+.509*uv.y;
  let fibre=select(select(0.,.247,(key&0x8000000u)!=0u),.517,rib);
  let old=1.-smoothstep(.26,.508,frame.axis.dark);
  let colour=(base*vec3f(1.07+old*.62,.962-.19*old,.92-.31*old)+vec3f(.199,.086,.003)*fibre)*reach;
  // Negative transmittance marks a palm. The tip stays translucent
  // as the folds merge in the distance. The shaft is nearly opaque.
  let thin=select(.107+1.137*uv.y,.038,rib);
  return Loose(at,lit,colour,vec3f(-thin,reach,0.));
 }
 // Both faces share a base-to-tip edge. Arch individual leaflets
 // across it, so their lit edges follow the wind-bent stem.
 let stalk=select(c-b,b-a,j!=0u);
 let along=stalk*inverseSqrt(max(1e-12,dot(stalk,stalk)));
 let flank=(uv.x-.5)*(.83+.57*frame.axis.grade.y);
 let n=normalize(bankNormal+along*(.48*fold)+cross(bankNormal,along)*flank);
 let stem=(key&0x8000000u)!=0u;
 let vein=.923+.077*min(1.,abs(fold)*4.5);
 let diff=mix(vec3f(.068,.049,.019),base,select(1.,.41,stem));
 // Older, lower nodes shelter one another. The unmarked bed leaves
 // also shade the base of each spray. Thin margins open to the sky.
 let node=f32((pack.w>>29u)&3u);let pitch=f32((pack.w>>26u)&7u);
 let shelter=select(.055,.524-.187*node-.043*pitch,(pack.w&128u)!=0u);
 let edge=min(1.,1.55*abs(flank)+.51*uv.y);
 let thin=select(.46*frame.axis.dark+.54*edge,0.,stem);
 // Keep the displaced side of the blade stable through cuts and gusts.
 return Loose(at,-n,diff,vec3f((.786+.361*uv.y+.147*abs(flank))*vein,thin,shelter));
}
fn sprayLight(k:Loose,sun:f32)->vec3f{
 let toEye=camera.at-k.at;let d2=max(1e-8,dot(toEye,toEye));
 let view=toEye*inverseSqrt(d2);let nl=dot(cityFxSun.xyz,k.n);
 let soft=min(1.,d2*.0058);
 let eyeSun=dot(view,cityFxSun.xyz);
 let facing=dot(view,k.n);let back=max(0.,-facing*nl);let forward=max(0.,-eyeSun);
 let low=mix(vec3f(.337,.412,.504),vec3f(.484,.546,.625),cloudCover())*(1.013+.19*abs(k.n.y));
 let dusk=nightfall();let day=1.-dusk;
 if(k.more.x<0.){
  // The sun reflected by the waxy skin forms a broad, soft lobe
  // on the fold. Use the actual view and light directions, so it
  // follows the wind without a second normal or a texture lookup.
  let direct=sunlightPower()*sun;
  // Leave grazing folds in shade. The raised folds catch a warm
  // sun, and only a small part of that contrast merges at distance.
  let beam=direct*(.035+2.012*mix(nl,.5,.16*soft));
  let reflected=k.base*(low*k.more.y+vec3f(1.187,.97,.806)*beam);
  let rv=max(0.,2.*nl*facing-eyeSun);
  let rv2=rv*rv;let rv4=rv2*rv2;
  let wax=vec3f(.094,.086,.052)*(rv4*rv4);
  let through=-k.more.x*(1.15*back+.57*forward*forward);
  let scatter=vec3f(.388,.276,.029)*through;
  return (reflected+(scatter+wax)*(direct*day))*mix(vec3f(1.),vec3f(.068,.105,.184),dusk);
 }
 // Front light reflects from the cool skin; a backlit margin passes
 // amber-green light. Average the small normals before they sparkle.
 let thin=.47+.86*k.more.y;
 let through=mix(back,.12+.28*forward*forward,.47*soft)*thin;
 let direct=mix(abs(nl),.53,.57*soft);
 let reflected=mix(vec3f(.526,.557,.524),vec3f(1.68,1.59,1.31),direct);
 let transmitted=(vec3f(.13,.023,-.266)+vec3f(.94,.578,.032)*(forward*forward))*through;
 // Keep the diffuse light of nearby foliage in the penumbra, under
 // the same sun and cloud attenuation. No emission in the dark.
 let sky=1.-k.more.z*day;
 let spill=vec3f(.09,.093,.046)*thin*(.61+1.34*forward*forward)*sky*day;
 let light=low*sky+((reflected+transmitted*day)*sun+spill*(1.-sun))*sunlightPower();
 let edge=1.-abs(facing);
 let wax=low*(.022*edge*edge*edge*sky*(1.-soft)*day);
 return (k.base*light*mix(k.more.x,1.,.74*soft)+wax)*mix(vec3f(1.),vec3f(.068,.105,.184),dusk);
}
fn throughFold(c:VertexOutput)->vec4f{
 if(!beyondFold(c.at)||blade(c.uv,c.gradeG.x).x>1.){discard;}
 return vec4f(c.baseG.rgb*(.42+.86*sunlit(c.at,vec3f(0.,1.,0.)))*(1.-.87*nightfall()),1.);
}
`;
