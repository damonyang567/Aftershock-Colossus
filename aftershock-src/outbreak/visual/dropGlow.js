// Keep the floor marking depth tested while the translucent halo adds light.
import {shine} from './dropSurface.js';
import {medalCount,dropColors,dropLag,dropPulse,uploadRows} from './dropMotion.js';
import {openedCut} from './cutInk.js';
import {placement} from './placement.js';
import {state as game} from '../../state.js';
export const local=true;
export const pointerEvents='none';
export const schema='bool';
export const attributes={dropLight:'float32x4'};
export const detailRange=[1,1];
export const instances=medalCount;
export const bounds=[760,340,800];
const shafts=new Float32Array(instances*8);
const uploaded=new Float32Array(shafts.length);
export const buffers={obDropShaft:shafts};
let beacon=null,previous=0;
let run,seen,stamp,cut,crush;
let scar,removed,breach,breachAt;
// A contact cue can precede a rejected edit, and a rocket may have no
// combat cue at all. The solver publishes its scars and removed volume
// together. Large masonry punches have negative radii, blasts positive.
function wallHit(w,cold,rewind){
 const total=game.stats?.removed;
 if(breach&&(cold||rewind||total<removed||w.time>=breachAt+.35))breach=null;
 const marks=game.scars;
 const last=marks?.length?marks[marks.length-1]:null;
 if(cold||removed===undefined)removed=total;
 else if(total>removed){
  // A later shallow strike in the same solver update must not hide
  // a breach. Stop at the last published scar in the 32-entry list.
  if(!rewind&&!breach&&last)for(let i=marks.length-1;i>=0;i--){
   const hit=marks[i];
   if(!hit||!Number.isFinite(hit.x+hit.y+hit.z+hit.r))break;
   if(scar&&hit.x===scar.x&&hit.y===scar.y&&hit.z===scar.z&&hit.r===scar.r)break;
   if(hit.r>-.75&&hit.r<2.5)continue;
   breach=hit;breachAt=w.time;
   break;
  }
  removed=total;
 }
 // An airburst can advance the scar list without removing any cells.
 scar=last;
}
// A falling structure and an opened latch can share the spare beacon
// rows. Read only new room cues. A cold join or a rewind starts silent.
function impacts(w){
 const cold=run!==w.seed||seen===undefined;
 const rewind=!cold&&(w.time<stamp||w.event<seen);
 if(game.outbreak===w)wallHit(w,cold,rewind);
 else {breach=scar=null;removed=undefined;}
 if(cold){
  seen=w.event||0;
  cut=crush=null;
 }else if(rewind){
  cut=crush=null;
 }else if(w.event>seen){
  for(let i=(w.events?.length||0)-1;i>=0;i--){
   const e=w.events[i];
   if(e.seq<=seen)break;
   if((e.kind!==113&&e.kind!==124)||e.seq>w.event)continue;
   const age=w.time-e.at;
   if(!(age>=-.001&&age<.251)||Math.round(e.at*20)<(w.eventFloor||0)||
      !Number.isFinite(e.x+e.y+e.z+e.seq))continue;
   // Tier zero is a lane signal, never a masonry strike.
   if(e.kind===124){
    if(e.tier>0&&(!crush||crush.seq<e.seq))crush=e;
   }else if((!cut||cut.seq<e.seq)&&openedCut(e,w.cuts))cut=e;
   if(cut&&crush&&cut.seq>seen&&crush.seq>seen)break;
  }
 }
 // Preserve the high-water mark across a corrected guest bank.
 if(w.event>seen)seen=w.event;
 run=w.seed;stamp=w.time;
 if(cut&&stamp-cut.at>=1.24)cut=null;
 if(crush&&stamp-crush.at>=1.24)crush=null;
}
function retireBeacon(){
 if(placement(beacon))destroy(beacon);
 beacon=null;
}
function debris(i,e,age,gate,extra=false){
 const j=8*i;
 shafts[j]=e.x;shafts[j+1]=e.y;shafts[j+2]=e.z;shafts[j+3]=(gate?-1:-2)-(extra?2:0);
 shafts[j+4]=Math.max(0,age);
 shafts[j+5]=gate?1.32:(e.mat===0&&!e.owner ? .95 : .85);
 shafts[j+6]=gate?.82:1+.075*Math.min(4,e.tier-1);
 shafts[j+7]=(e.seq%97)/97;
}
// A separate local instance of the ring and sprite also works for
// supplies, carried rewards, and while the paper atlas is recovering.
// Hue 173 distinguishes this draw from the existing enamel medal glow.
export function drawBeacons(w){
 if(!w||!Number.isFinite(w.time)){
  if(beacon)retireBeacon();
  cut=crush=breach=scar=null;run=seen=stamp=removed=undefined;
  return;
 }
 impacts(w);
 if(!w.pickups?.length&&!cut&&!crush&&!breach){
  if(beacon)retireBeacon();
  return;
 }
 if(typeof gpu==='undefined'||typeof spawn!=='function')return;
 const still=typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
 if(still)cut=crush=breach=null;
 const lag=dropLag(w,still);
 let count=0;
 if(w.pickups?.length)for(const p of w.pickups){
  if(count>=8)break;
  const left=p.until-w.time,tint=dropColors[p.kind];
  if(!tint||!(left>0)||!Number.isFinite(p.x+p.y+p.z+left))continue;
  const j=8*count++,age=Math.max(0,18-left+lag);
  const supply=p.kind<4;
  const warning=Math.max(0,Math.min(1,(5-left)*2));
  const pulse=dropPulse(age,warning,still,supply);
  shafts[j]=p.x;shafts[j+1]=p.y+.096+1.66*Math.max(0,Math.min(1,p.lift?.height||0));shafts[j+2]=p.z;
  // Power-ups use (0,1] and ordinary supplies (2,3]. Keep the reward
  // dye in the shaft through expiry. Only the floor fuse turns amber.
  // The warning pulse peaks at .96. Give its crest full opacity.
  shafts[j+3]=(supply?2:0)+Math.min(1,left/.09,still?1:.72+.8*age)*(.712+.3*pulse);
  shafts[j+4]=tint[0];shafts[j+5]=tint[1];shafts[j+6]=tint[2];
  // A steady beacon needs no further uploads until the final countdown.
  shafts[j+7]=still?-Math.min(5,left):age;
 }
 // Reserve space for newer strikes. When all eight pickups are live,
 // the newest strike gets the last row while older fragments retire.
 if(breach&&count+(cut?.at>=breachAt)+(crush?.at>=breachAt)<instances){
  // The solver already threw physical chips. Use just the shaft quad.
  const j=8*count++;
  shafts[j]=breach.x;shafts[j+1]=breach.y;shafts[j+2]=breach.z;shafts[j+3]=-.5;
  shafts[j+4]=w.time-breachAt+lag;shafts[j+5]=0;
  shafts[j+6]=Math.min(1.75,Math.abs(breach.r));shafts[j+7]=0;
 }
 if(cut&&count<instances&&(!crush||count+1<instances||cut.at>=crush.at))debris(count++,cut,w.time-cut.at+lag,true);
 if(crush&&count<instances)debris(count++,crush,w.time-crush.at+lag,false);
 // Ground pickups always win. Use any remaining room for light flecks
 // after both impacts have their solid fragments.
 if(cut&&count<instances)debris(count++,cut,w.time-cut.at+lag,true,true);
 if(crush&&count<instances)debris(count++,crush,w.time-crush.at+lag,false,true);
 if(!count)return retireBeacon();
 const spawned=!placement(beacon);
 if(spawned)beacon=spawn({at:[1,0,0,0],color:[.5,.1,173],'outbreak/visual/dropGlow':true});
 uploadRows(shafts,uploaded,8*count,8*previous,spawned);
 previous=count;
}
export const pipeline={cullMode:'back',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
export function mesh(m){shine(m)}
export const shader=`
var<storage,read> obDropShaft:array<vec4f>;
struct VertexOutput {at:vec3f,chart:vec3f,tint:vec4f,@interpolate(flat) part:f32}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var c:VertexOutput;
 c.at=camera.at-camera.forward;
 if(!isMainCamera){return c;}
 let sprite=v.dropLight.z>1.5;
 let sector=v.dropLight.w;
 if(color_h(k)==173.){
  let base=obDropShaft[i*2u];
  if(base.w==0.||(base.w== -.5&&!sprite)){return c;}
  let tint=obDropShaft[i*2u+1u];
  let d=distance(camera.at,base.xyz);
  let fade=1.-smoothstep(42.,68.,d);
  if(fade<=0.){return c;}

  if(base.w<0.){
   // Two sectors per solid tetrahedron. An optional second row
   // throws sparks and dust. Each shaft quad becomes a central puff.
   let gate=base.w== -1.||base.w== -3.;
   let t=tint.x;
   let extra=base.w< -2.;
   let n=select(sector+select(0.,16.,extra),select(32.,33.,extra),sprite);
   // Retire the spray before computing scatter directions. The solid
   // chips still finish their bounce after the last dust has cleared.
   if(t>=select(1.24,select(.46,.84,n>=29.),n>=18.)){return c;}
   let piece=select(n,floor(n*.5),n<18.);
   let r=fract((piece+tint.w)*vec3f(.381966,.754878,.56984)+vec3f(tint.w,.13,.63));
   let angle=6.283185*r.x;
   let outDir=vec3f(cos(angle),0.,sin(angle));
   let up=vec3f(0.,1.,0.);
   let floorY=base.y-tint.y;
   let street=smoothstep(7.,30.,d);
   // At the latch, bound the angular size and the reach of sparks.
   // No full-screen dust when the player runs into the opening.
   let size=min(.22*d,tint.z*(1.+.44*street))*smoothstep(.35,1.,d);
   let uv=vec2f(v.dropLight.x,f32(u32(v.dropLight.y)&1u));
   if(n>=29.){
    let core=n==32.;
    let spread=select(smoothstep(3.4,6.,d),1.,core);
    let end=.32+(.26+.26*r.z)*smoothstep(2.,5.,d);
    let life=1.-smoothstep(.12,select(end,.35,base.w== -.5),t);
    if(spread*life<=0.){return c;}
    let q=uv*2.-1.;
    let dust=select(vec3f(.57,.435,.285),vec3f(.91,.59,.24),gate);
    // The first puff starts with a short hot lip. Keep it on the
    // strike point while the smaller clouds roll away underneath.
    let flare=select(0.,1.-smoothstep(.045,.34,t),core);
    let drift=outDir*size*(.06+t*(.53+1.16*r.y));
    // Clear the face of the closed price plate on the purchase tick.
    let origin=base.xyz+mix(drift,-camera.forward*.088,flare);
    let rise=select(-.39*r.z,.03,gate||core)+t*(.08+.97*r.z);
    let radius=size*spread*(.19+.11*r.y+t*(.67+.57*r.z)+.21*flare);
    c.at=origin+up*rise+radius*(camera.right*q.x+camera.up*q.y*.73);
    c.chart=vec3f(q,flare);c.part=1.;
    c.tint=vec4f(dust,fade*life*select(.31,.25,gate));
    return c;
   }

   // Face each tapered streak toward the eye on both the ascent and
   // descent. A fixed right vector would cull the entire rising arc.
   if(n>=18.){
    let life=1.-smoothstep(.06,.27+.19*r.z,t);
    if(life<=0.){return c;}
    let velocity=outDir*(4.2+4.7*r.z)+up*(8.*r.y-2.4);
    let ray=normalize(velocity-up*(10.*t));
    let tail=uv.y;
    let width=(uv.x-.5)*(.077-.07*tail)*(1.+.46*street);
    let offset=cross(ray,camera.forward)*width+ray*(1.-tail)*(.42+.52*r.z);
    c.at=base.xyz+size*(velocity*t-up*(5.*t*t)+offset*life);
    c.at.y=max(floorY+.008,c.at.y);
    c.tint=vec4f(mix(vec3f(5.2,4.1,1.76),vec3f(.21,.034,.006),tail),.84*tail)*fade*life;
    return c;
   }

   // Outbreak windowBoards. Solve time to ground, then slide during
   // the original 9.3 cm high, 240 ms rebound.
   let speed=.35+2.33*r.y;
   let land=.1*(speed+sqrt(speed*speed+20.*tint.y));
   let u=min(t,land);
   let bounce=clamp((t-land)/.24,0.,1.);
   let h=u*(speed-5.*u)+.093*sin(3.141593*bounce);
   let reach=.08+u*(.94+1.94*r.z)+.14*bounce;
   let pivot=base.xyz+outDir*(size*reach)+up*h;
   // Two opposed quads share the diagonal. Reversing the second
   // quad's Y connects all four faces with consistent winding.
   let back=u32(n)%2u==1u;
   let top=(uv.y>.5)!=back;
   let side=uv.x>.5;
   let p=select(select(vec3f(-1.,-.54,.34),vec3f(.92,-.47,.34),side),
                select(vec3f(-.36,.87,.34),vec3f(.17,.07,-.61),side),top);
   let spin=angle+(u+.08*bounce)*(6.+9.*r.z);
   let cs=cos(spin);let sn=sin(spin);
   let radial=cs*p.x-sn*p.y;
   let axis=vec3f(-outDir.z,0.,outDir.x);
   let form=outDir*radial+axis*p.z+up*(cs*p.y+sn*p.x);
   let radius=(.068+.12*r.y)*(1.-smoothstep(.86,1.24,t))*size*(1.+.18*street);
   c.at=pivot+radius*form;
   c.at.y=max(floorY+.008,c.at.y);
   let face=select(.32,1.36,v.dropLight.y>1.);
   let shade=face*select(1.,.61,back)*(.88+.32*sn);
   let stone=mix(vec3f(.19,.135,.105),vec3f(.74,.62,.49),r.z);
   let chip=select(stone,select(vec3f(.028,.24,.23),vec3f(1.,.64,.12),back),gate);
   // The torn facet catches the last amber light as the puff clears.
   let heat=(1.-smoothstep(.07,.51,t))*r.y*face;
   c.tint=vec4f((chip*shade+vec3f(2.4,1.21,.32)*heat)*fade,fade);
   return c;
  }

  let still=tint.w<0.;
  let age=max(0.,tint.w);
  let left=select(18.-age,-tint.w,still);
  let supply=base.w>=2.;
  let alpha=(base.w-select(0.,2.,supply))*fade;
  if(!sprite){
   // An advancing ripple becomes a sixteen-tick fuse for the final
   // five seconds. Keep the original inner landing ring complete.
   let wave=fract(.68*age+.34);
   let warning=clamp(2.*(5.-left),0.,1.);
   let spent=sector>=3.2*left;
   let span=mix(1.42+3.4*wave,5.35,warning);
   c.at=base.xyz+vec3f(v.at.x,0.,-v.at.y)*span;
   let weight=mix(3.6*wave*(1.-wave),select(1.,.075,spent),warning)*alpha;
   let edge=select(2.6,.34,v.dropLight.x>.5);
   let ink=mix(tint.rgb,vec3f(1.,.25,.07),warning);
   c.tint=vec4f(ink*(edge*weight),weight*.63);
  }else{
   // Two chevrons for a power-up, one for a shorter supply beacon.
   // Store their half-spacing in the fractional part of the sprite ID.
   if(d<=3.25){return c;}
   let far=smoothstep(5.,28.,d);
   let side=camera.right.xz;
   let right=side*inverseSqrt(max(.000001,dot(side,side)));
   let size=select(1.,.81,supply);
   let xz=right*(v.at.x*(.55+.56*far));
   c.at=base.xyz+size*vec3f(xz.x,v.dropLight.y*(2.54+1.46*far),xz.y);
   c.tint=vec4f(tint.rgb,alpha*smoothstep(3.25,6.,d));c.part=select(2.062,2.,supply);
   c.chart=vec3f(v.at.x*1.4,v.dropLight.y*.97,age);
  }
  return c;
 }
 let j=5u*i;let place=obMedalPose[j];
 if(place.w<=0.){return c;}
 let light=obMedalPose[j+2u];
 if(!sprite){
  let pos=vec3f(place.x,obMedalPose[j+1u].w,place.z);
  c.at=pos+vec3f(v.at.x,0.,-v.at.y)*2.*light.w;
  let ink=obMedalPose[j+4u];
  let mark=select(.87,1.66,v.dropLight.z>.5);
  let rim=select(1.97,.23,v.dropLight.x>.5);
  c.tint=vec4f(ink.rgb*(ink.a*rim*mark),ink.a);
 }else{
  // The catch may be directly under the eye. Cap the last bloom so
  // its expanding centre never becomes a full-screen colour wash.
  let z=dot(place.xyz-camera.at,camera.forward);
  let diameter=min(place.w*light.x,1.83*z);
  if(diameter<=0.){return c;}
  let xy=obMedalSpin(v.at.xy,light.z)*diameter;
  c.at=place.xyz+camera.right*xy.x+camera.up*xy.y;
  // The sprite is parallel to the image plane. Choose its mip once
  // from the projected diameter, outside the fragment path.
  let footprint=512.*z*tan(.5*camera.fov)/(max(1.,camera.resolution.y)*diameter);
  c.tint=obMedalPose[j+3u];c.part=3.+clamp(floor(log2(max(1.,footprint))+.35),0.,8.);
  c.chart=vec3f(v.dropLight.x,1.-v.dropLight.y,light.y);
 }
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 if(c.part<.5){return c.tint;}
 if(c.part<1.5){
  let density=max(0.,1.-dot(c.chart.xy,c.chart.xy));
  let body=density*density;
  let a=c.tint.a*body;
  if(c.chart.z>0.){
   let gain=c.chart.z*c.tint.a;
   // Break the hot lip into four flares with a soot line behind them.
   // A dimmer centre leaves the new gap visible through the dust.
   let rim=clamp(1.65-8.*abs(density-.44),0.,1.);
   let split=max(0.,1.-5.*abs(c.chart.x*c.chart.y));
   let shock=vec3f(4.2,2.4,.86)*body+vec3f(8.6,5.4,1.6)*(rim*split);
   let soot=clamp(1.5-7.*abs(density-.26),0.,1.);
   return vec4f(c.tint.rgb*a+shock*gain,min(1.,a+gain*soot*2.6));
  }
  return vec4f(c.tint.rgb*a,a);
 }
 if(c.part>2.5){
  // Blue carries the coloured light, red the white specular hits.
  // An opaque black stroke cuts the same shape out of bright scenery.
  // Perspective interpolation can return 7.999999 at the far corner.
  let mask=textureSampleLevel(obMedalPaper,linearSampler,c.chart.xy,i32(round(c.chart.z)),c.part-3.);
  let a=mask.a*c.tint.a;
  return vec4f((c.tint.rgb*mask.b+vec3f(.74*mask.r))*a,min(1.,.62*(1.-mask.b)*a));
 }
 // The chevrons and the moving embers occupy disjoint strips.
 let x=abs(c.chart.x);let h=c.chart.y;
 if(h>.61){
  let tip=abs(abs(h-.74-.16*x)-(c.part-2.));
  let notch=clamp((.7-x)*11.,0.,1.);
  let trim=notch*clamp((.062-tip)*48.,0.,1.);
  let arrow=notch*clamp((.041-tip)*50.,0.,1.);
  return vec4f((2.55*c.tint.rgb+vec3f(.56))*arrow,trim)*c.tint.a;
 }
 // Concentrate the light along a thicker spine, leaving the sides
 // clear enough to distinguish it from rain and the medal's own halo.
 let beam=max(0.,1.-x*(1.62+.42*h));
 let core=max(0.,1.-6.*x);
 let row=h*5.-c.chart.z*1.68;
 let mote=abs(x-.5+.19*fract(floor(row)*.618))*11.+abs(fract(row)-.5)*4.7;
 let spark=max(0.,1.-mote);
 let haze=beam*beam;
 let white=.68*core*haze+spark;
 let light=haze*(.56+2.64*core)+spark*2.7;
 let alpha=c.tint.a*(1.-smoothstep(.46,.61,h));
 return vec4f((c.tint.rgb*light+vec3f(white))*alpha,0.);
}
`;
