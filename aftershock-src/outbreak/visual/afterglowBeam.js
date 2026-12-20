// Last Ride Out festival/lights.js, raceDial.js and raceBloom.js.
// One local draw per fixture. A dormant post has only the six halo
// corners. After a blast the dial omits each unsupported 1 m tile.
import {restore} from './cases/model.js';
import {lampParts} from './afterglowParts.js';
import {beamInk,printBeam} from './afterglowInk.js';
import {lampBallast} from './afterglowMilk.js';
import {placement} from './placement.js';
import {duration,radius} from '../lampQuote.js';
import {state as scene} from '../../state.js';
export const local=true,schema={shape:'u8'},pointerEvents='none',bounds=[1.5,1.5,1.5];
export const attributes={obBeamData:'float32x4'};
export const textures=beamInk;
export const pipeline={cullMode:'none',depthWriteEnabled:false,depthBias:-1,depthBiasSlopeScale:-1,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
const prop='outbreak/visual/afterglowBeam',stride=72*4,head=47*4,cap=24;
const state=new Float32Array(stride*3),things=[],caches=[];
export const buffers={obLampBeamState:state};
const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,-.5],[.5,.5],[-.5,.5]];
function part(m,name,id,kind,n){
 const kit=lampParts[name],p=new Float32Array(restore(kit[0])),index=new Uint16Array(restore(kit[1]));
 for(let i=0;i<n;i++)for(const ix of index){
  const j=ix*12;
  m.vertex(p[j]/16,p[j+1]/16,p[j+2]/16,p[j+7],p[j+11],id,kind+i);
 }
}
export function mesh(m,lod,t){
 const shape=t[prop].shape,id=shape%3;
 if(shape>=3)for(let j=0;j<169;j++){
  const x=j%13-6,z=Math.floor(j/13)-6;
  if(Math.hypot(Math.max(0,Math.abs(x)-.5),Math.max(0,Math.abs(z)-.5))>6.5)continue;
  for(const [u,v] of corners)m.vertex((x+u)/16,0,(z+v)/16,(x+u)/6.5,(z+v)/6.5,id,-1-j);
 }
 part(m,'billboard',id,0,1);
 if(shape>=3){
  part(m,id===2?'beam':'shaft',id,1,1);
  part(m,'billboard',id,2,shape>=6?54+3*cap:18);
 }
}
function hide(i){
 const t=things[i];if(placement(t))destroy(t);
 things[i]=caches[i]=null;
}
export function clearPools(){for(let i=0;i<things.length;i++)hide(i);things.length=caches.length=0;}
function fixture(i,shape,x,y,z,width=16,cache){
 if(!placement(things[i])){
  things[i]=spawn({at:[1,x,y,z],size:[width,16,16],[prop]:{shape}});
  caches[i]=cache||{};
 }else if(things[i][prop].shape!==shape)things[i][prop].shape=shape;
 return caches[i];
}
// Sweet Hollow has no Afterglow posts. Reuse the north fixture's 18 rain
// cards and tile storage for the two oil cans and three yard relays.
// Plate centres and backing samples match hazards.js and substation.js.
const plates=[
 {x:-38,y:7.85,z:6.32},{x:12,y:7.85,z:6.32},
 {x:-69.29,y:1.525,z:-4.5},{x:-69.29,y:1.525,z:.25},{x:-69.29,y:1.525,z:5}
];
function distance2(a,b){return (a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;}
function card(n,a,kind,b,gain){
 const j=8+n*8;
 state[j]=a.x;state[j+1]=a.y;state[j+2]=a.z;state[j+3]=kind;
 state[j+4]=b.x;state[j+5]=b.y;state[j+6]=b.z;state[j+7]=gain;
}
export function paintTransformers(nav,w,eye,reduced){
 const grid=nav.grid;
 let near=0;
 if(grid?.at)for(let i=0;i<plates.length;i++)if(distance2(eye,plates[i])<48**2)near|=1<<i;
 if(!near){if(caches[0])hide(0);return;}
 const c=caches[0]??={};
 if(things[0]&&!placement(things[0]))c.mask=undefined;
 const prior=c.intact||0;
 if(c.rev!==grid.revision||c.intact===undefined){
  c.rev=grid.revision;c.intact=0;
  for(let i=0;i<plates.length;i++){
   const a=plates[i],pole=i<2;
   const oil=pole?grid.at(a.x,7.9,6.725):grid.at(-70.625,1.9375,a.z);
   const plate=pole?grid.at(a.x,a.y,6.365):grid.at(-69.36,a.y,a.z);
   if(oil?.a?.[6]===17&&plate?.a?.[6]===29)c.intact|=1<<i;
  }
 }
 const mask=near&c.intact,events=w.events,effects=scene.effects;
 const seq=events?.[events.length-1]?.seq||0,tail=effects[effects.length-1];
 const fresh=seq!==c.seq,changed=tail&&tail!==c.tail;
 if(!fresh&&!changed&&c.mask===mask&&c.reduced===reduced&&(!c.transient||c.frame===w.frame))return;
 c.seq=seq;c.tail=tail;c.frame=w.frame;c.reduced=reduced;
 const hits=c.hits??=[],arcs=c.arcs??=[];
 if(reduced){hits.length=arcs.length=0;}
 else{
  // Confirmed terrain contacts persist across the 30 Hz station update.
  // A dent earns a flash. Only solver-emitted discharges can draw links.
  // Include the plate the round just removed, never an old hole.
  const hitMask=near&(prior|c.intact);
  if(fresh)for(let j=(events?.length||0)-1;j>=0;j--){
   const e=events[j],age=w.time-e.at;
   if(age>.15)break;
   if(e.kind!==106||e.predicted||!(e.seq>0&&age>=-.001&&Math.round(e.at*20)>=(w.eventFloor||0)))continue;
   for(let i=0;i<plates.length;i++){
    if(!(hitMask&1<<i)||hits[i]?.seq>=e.seq)continue;
    const a=plates[i];
    if(i<2?Math.abs(e.x-a.x)<.34&&Math.abs(e.y-7.9)<.51&&Math.abs(e.z-6.68)<.36:
       Math.abs(e.x+70.625)<1.45&&Math.abs(e.y-1.94)<1.31&&Math.abs(e.z-a.z)<1.62)hits[i]=e;
   }
  }
  while(arcs.length&&w.time-arcs[0].at>.2)arcs.shift();
  // Follow only the live samples. A severed span supplies no next point.
  // Keep the two branches of a fork independent by using the nearest
  // preceding sample, including the actual bullet contact at the root.
  if(changed){
   for(const e of effects){
    if(e.k!==48||!(distance2(eye,e)<52**2))continue;
    let from=null,best=12**2;
    if(e.p<1)for(const prev of arcs){
     const d=distance2(e,prev.to);
     if(d>.01&&d<best){
      // Launch from the surface impact instead of inside the oil can.
      from=prev.to.p>=1&&prev.from?prev.from:prev.to;best=d;
     }
    }
    // A 30 Hz draw can miss the solver's initial spark. A confirmed
    // first conductor sample can still start at its recent hit.
    if(!from){
     if(e.p>=1)best=4;
     for(const hit of hits)if(hit&&w.time-hit.at<.2){
      const d=distance2(e,hit);if(d<best){from=hit;best=d;}
     }
    }
    if(arcs.length===8)arcs.shift();
    arcs.push({from,to:e,at:w.time});
   }
  }
 }
 if(c.mask===mask&&!arcs.length&&!hits.length&&!c.transient)return;
 c.mask=mask;
 let n=0;
 for(let i=0;i<plates.length;i++)if(mask&1<<i)card(n++,plates[i],i<2?1:2,plates[i],1);
 c.transient=false;
 for(let i=hits.length-1;i>=0;i--){
  const hit=hits[i];
  if(!hit)continue;
  const flash=1-Math.max(0,w.time-hit.at)/.14;
  if(flash<=0){hits[i]=null;continue;}
  card(n++,hit,3,hit,flash);c.transient=true;
 }
 if(!c.transient)hits.length=0;
 for(const arc of arcs){
  const u=(w.time-arc.at)/.15;
  if(arc.from&&u>=0&&u<1){card(n++,arc.from,4,arc.to,u);c.transient=true;}
 }
 state[0]=n;state[7]=-1;
 if(!n){
  if(placement(things[0]))destroy(things[0]);
  things[0]=null;
  return;
 }
 fixture(0,3,-16,5,2,112,c);
 if(typeof gpu!=='undefined')gpu.writeBuffer(state,0,8+n*8);
}
function floorTiles(nav,a,j){
 for(let k=0;k<169;k++){
  const x=a.center.x+k%13-6,z=a.center.z+Math.floor(k/13)-6;
  const hit=nav.grid?.ray?.(x,a.y+.3,z,0,-1,0,.64,false);
  state[j+16+k]=hit?.ny===1&&Number.isFinite(hit.d) ? .3-hit.d+.017 : -2;
 }
}
let lastPrint=-1;
export function paintPool(i,a,w,nav,visible,q,ink,reduced,primed=false,surge=1){
 if(!a){hide(i);return;}
 const shape=i+(q.active?6:visible?3:0);
 const rev=nav.grid?.revision;
 if(lastPrint!==w.frame){lastPrint=w.frame;printBeam();}
 const c=fixture(i,shape,a.center.x,a.y,a.center.z);
 const surface=visible&&(!c.visible||c.rev!==rev&&w.frame-c.probed>=3);
 const phase=q.active?3:q.cooldown?2:q.owned?1:0;
 const surgeChanged=Math.abs(surge-(c.surge??-1))>.006;
 if(!surface&&!surgeChanged&&phase===c.phase&&reduced===c.reduced&&visible===c.visible&&primed===c.primed&&(!q.active||w.frame===c.frame))return;
 c.phase=phase;c.reduced=reduced;c.visible=visible;c.primed=primed;c.surge=surge;c.frame=w.frame;
 const j=i*stride;
 state[j]=ink[i*8];state[j+1]=ink[i*8+1];state[j+2]=ink[i*8+2];state[j+3]=q.active;
 state[j+4]=Math.sin(a.yaw);state[j+5]=Math.cos(a.yaw);state[j+6]=Number(reduced);state[j+7]=phase;
 state[j+9]=Number(primed);state[j+10]=surge;
 // One outward sweep on the authority clock. Late snapshots resume at
 // their actual phase, including after a camera cut or a menu pause.
 const age=duration-q.active;
 state[j+11]=visible&&!reduced&&age>=0&&age<.4?age/.3:-1;
 if(surface){floorTiles(nav,a,j);c.probed=w.frame;c.rev=rev;}
 let count=0;
 if(visible&&q.active&&w.enemies)for(const e of w.enemies){
  if(count>=cap)break;
  if(!(e.iceTicks>0&&e.hp>0)||e.kind===6||e.boss||e.entry||e.action>=10||e.falling||
     !(Math.abs(e.y-a.y)<1.8&&(e.x-a.center.x)**2+(e.z-a.center.z)**2<=radius*radius)||!nav.clear(a.center,e))continue;
  const k=j+head+4*count++;
  const low=e.crawl||e.kind===3,scale=e.scale>0&&Number.isFinite(e.scale)?e.scale:1;
  state[k]=e.x;state[k+1]=e.y+(low?1.29:2.11)*scale;state[k+2]=e.z;
  state[k+3]=e.y+(low?.76:1.48)*scale;
 }
 state[j+8]=count;
 if(typeof gpu!=='undefined')gpu.writeBuffer(state,j,count?head+count*4:surface?head:12);
}
export const shader=`
var<storage,read> obLampBeamState:array<vec4f>;
struct VertexOutput {at:vec3f,uv:vec2f,dye:vec4f,optics:vec3f,flags:vec3f,part:f32,left:f32}
// One short, tapered card. Clamp both ends to the confirmed segment.
// An end-on or collapsed link has zero width, never a NaN normal.
fn obLampPulse(uv:vec2f,source:vec3f,goal:vec3f,u:f32)->VertexOutput{
 var c:VertexOutput;
 let side=cross(goal-source,camera.at-source);
 let axis=side*inverseSqrt(max(.000001,dot(side,side)));
 let tip=min(1.,u+.14);let tail=max(0.,u-.34);
 let at=mix(source,goal,mix(tail,tip,uv.x));
 let z=dot(at-camera.at,camera.forward);
 let width=clamp(.006*z,.052,.18);
 c.at=at+axis*((uv.y-.5)*width);
 c.uv=uv;c.part=4.;c.dye.a=smoothstep(.35,1.2,z)*(1.-smoothstep(.97,1.34,u));
 return c;
}
fn vertex(v:VertexInput,k:Thing)->VertexOutput{
 var c:VertexOutput;
 let a=v.obBeamData;let j=72u*u32(a.z);
 let light=obLampBeamState[j];let info=obLampBeamState[j+1u];let extra=obLampBeamState[j+2u];
 if(info.w<0.){
  if(a.w<2.||a.w-2.>=light.x){return c;}
  let row=2u+2u*u32(a.w-2.);
  let face=obLampBeamState[row];let cue=obLampBeamState[row+1u];
  if(face.w==4.){return obLampPulse(a.xy,face.xyz,cue.xyz,cue.w*1.3);}
  c.uv=a.xy;
  if(face.w==3.){
   c.at=face.xyz-.038*camera.forward+.78*(camera.right*v.at.x+camera.up*v.at.y)*16.;
   c.part=6.;c.dye.a=cue.w;
  }else{
   // Registered to the face, depth tested even across a broken fence.
   let across=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),face.w==2.);
   let width=select(.64,.79,face.w==2.);
   c.at=face.xyz+width*(across*v.at.x+vec3f(0.,v.at.y,0.))*16.;
   c.part=5.;c.dye.a=1.-smoothstep(34.,48.,distance(camera.at,face.xyz));
  }
  return c;
 }
 let dark=nightfall();let east=a.z>1.5;let owned=info.w>.5;let live=info.w>2.5;
 let primed=extra.y;
 let t=select(camera.time,0.,info.z>.5);let origin=toWorld(vec3f(0.),k);
 let dir=info.xy;let p=16.*v.at;
 let lampId=a.z;let steady=info.z>.5||live;
 ${lampBallast}
 let surge=extra.z*voltage;
 let strike=clamp((light.w-5.3)/.7,0.,1.);
 let flare=select(strike*strike,0.,info.z>.5);
 let overvolt=max(0.,surge-1.);
 let height=select(4.388,4.23,east);let travel=select(-2.831,0.,east);
 let lampColor=select(vec3f(1.,.438,.156),light.rgb,owned);
 c.left=select(1.,-1.,info.z>.5)*light.w/6.;
 c.dye=vec4f(mix(lampColor,vec3f(1.,.96,.85),clamp(.4*overvolt+.24*flare,0.,1.)),1.);
 c.flags=vec3f(primed,select(0.,1.,live),info.z);
 if(a.w<0.){
  let tile=u32(round(-1.-a.w));let h=obLampBeamState[j+4u+tile/4u][tile%4u];
  if(h< -1.){return c;}
  c.at=origin+vec3f(p.x,h,p.z);
  // Outbreak night-light's stretched wet image. Project against the
  // actual globe, not the centre of the dial. Interpolate over 1 m tiles.
  let delta=travel*dir-p.xz;let view=normalize(camera.at-c.at);
  let along=-dot(delta,view.xz);
  let across=dot(delta,vec2f(view.z,-view.x));
  let elevation=height*inverseSqrt(height*height+dot(delta,delta));
  c.optics=vec3f(across/(.29+.054*abs(along)),(elevation-view.y)*2.24,smoothstep(-.25,.8,along));
  c.uv=vec2f(dot(a.xy,vec2f(dir.y,-dir.x)),dot(a.xy,dir));c.part=0.;
  let baseVis=select(select(.36,.78,owned),select(.28,1.,live),info.w>1.5);
  c.dye.w=baseVis*mix(.86,1.22,dark)*surge;
 }else if(a.w<.5){
  let dz=select(-3.25,0.,east);
  let top=origin+vec3f(dz*dir.x,.05+select(4.388,4.15,east),dz*dir.y);
  let rain=downpour();
  let opacity=(select(select(.58,.77,owned),.96,live)+.24*rain)*max(.085*voltage,surge);
  let span=select(3.35+.84*dark,4.9+3.3*flare,live)*(.57+.43*min(1.,extra.z)+.23*rain+.27*overvolt);
  let toHead=top-camera.at;let z=dot(camera.forward,toHead);
  let extent=min(span,max(.01,z*.83));
  c.at=top+extent*(camera.right*p.x+camera.up*p.y);
  // The two acorns share one quad and a single halo fetch. Correct the
  // projected gap when the crossarm points towards the viewer.
  let arm=select(.419,0.,east)*vec3f(dir.x,0.,dir.y);
  let projected=arm-toHead*(dot(arm,camera.forward)/max(.1,z));
  c.optics=vec3f(vec2f(dot(projected,camera.right),-dot(projected,camera.up))/extent,0.);
  c.uv=vec2f(a.x,1.-a.y);c.part=1.;c.dye.w=opacity*smoothstep(.21,2.72,z);
 }else if(a.w<1.5){
  // The dial still covers the entire stun radius. Suspended water
  // concentrates near the light axis (night-weather: .17 + .48 * drop).
  let lip=select(.172,.41,east);let spread=select(.48,.69,live);
  let radial=vec2f(p.x*dir.y+p.z*dir.x,p.z*dir.y-p.x*dir.x)/mix(6.5,lip,a.y);
  let offset=radial*(lip+spread*height*(1.-a.y))+dir*(travel*a.y);
  c.at=origin+vec3f(offset.x,.05+height*a.y,offset.y);
  let view=normalize(camera.at-c.at);
  let slope=spread-dot(radial,dir)*travel/height;
  c.optics.x=dot(view.xz,radial)+slope*view.y;
  c.uv=vec2f(a.x+.012*(1.-a.y)*sin(t*.83+lampId),a.y);c.part=3.;
  let distFade=smoothstep(1.8,6.,length(camera.at-origin));
  let ambientCone=(.19+.16*dark+.26*downpour())*smoothstep(.25,.85,dark)*surge;
  let activeCone=(.51+.18*dark+.21*flare)*clamp(light.w*3.,0.,1.)*max(.5,surge);
  c.dye.w=select(ambientCone,activeCone,live)*distFade;
 }else{
  let i=a.w-2.;var spot:vec3f;var moteGain=1.;
  if(i<54.){
   // Keep speed independent of the changing rain envelope. Multiplying
   // camera time by rain strength would teleport drops during a squall.
   let speed=select(-1.38,.13,live);
   let phase=fract(i*.618034+t*(speed+f32(u32(i)%7u)*select(.005,.013,live)));
   let angle=i*2.4+t*select(.04,.21,live);
   let r=(.28+.64*f32((u32(i)*23u)%37u)/37.)*select(2.35,6.5,live)*(1.-phase*.89);
   spot=origin+vec3f(r*sin(angle)+phase*travel*dir.x,.22+phase*3.85,r*cos(angle)+phase*travel*dir.y);
   let fadeEnds=smoothstep(0.,.14,phase)*(1.-smoothstep(.82,1.,phase));
   let twinkle=.65+.35*sin(t*(3.2+f32(u32(i)%5u)*.9)+i*1.7);
   moteGain=fadeEnds*select(twinkle*(.34+.42*dark)*surge*downpour(),(.48+.25*twinkle)*max(.6,surge),live);
  }else{
   let id=u32(i-54.)/3u;
   if(id>=u32(extra.x)){return c;}
   let caught=obLampBeamState[j+47u+id];
   let star=u32(i-54.)%3u;
   // Borrow one of the three captive stars for the launch. The other
   // two mark the receiver, then the original orbit resumes intact.
   if(extra.w>=0.&&star==0u){
    let source=origin+vec3f(travel*dir.x,height+.05,travel*dir.y);
    return obLampPulse(a.xy,source,caught.xwz,extra.w);
   }
   let angle=t*3.8+2.0943951*f32(star);
   spot=caught.xyz+vec3f(.29*sin(angle),.088*cos(2.*angle),.29*cos(angle));
   moteGain+=max(0.,1.-abs(extra.w-.94)*3.)*1.5;
  }
  let sz=select(select(.074,.127,live),.235,i>=54.)*tan(.5*camera.fov);
  let streak=select(downpour(),0.,live);
  c.at=spot+sz*(camera.right*p.x*(1.-.58*streak)+camera.up*p.y*(1.+2.8*streak));
  c.uv=vec2f(a.x,1.-a.y);c.part=2.;c.dye.w=moteGain;
 }
 return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn obLampAccent(c:VertexOutput,dx:vec2f,dy:vec2f)->vec4f{
 if(c.part>5.5){
  let d=abs(2.*c.uv-1.);
  let spark=max(0.,1.-min(d.x,d.y)*13.)*(1.-max(d.x,d.y));
  let core=max(0.,1.-dot(d,d)*4.);
  return vec4f((vec3f(.28,1.65,2.4)*spark+vec3f(2.6,2.8,3.)*core*core)*c.dye.a,0.);
 }
 if(c.part>4.5){
  // Ink under the bolt keeps its silhouette against bright zinc. The
  // four open corners read as a target without covering the whole can.
  let p=c.uv*2.-1.;let d=abs(p);
  let aa=clamp(max(length(dx),length(dy)),.012,.12);
  let corner=max(abs(max(d.x,d.y)-.83)-.063,.44-min(d.x,d.y));
  let bracket=1.-smoothstep(-aa,aa,corner);
  let diamond=1.-smoothstep(.69-aa,.69+aa,d.x+d.y);
  let q=select(-p,p,p.y>=0.);
  let stroke=max(abs(q.x-.52*q.y+.068)-(.197-.26*q.y),q.y-.52);
  let bolt=1.-smoothstep(-aa,aa,stroke);
  let ink=mix(vec3f(.012,.023,.035),vec3f(1.8,1.49,.51),bolt);
  let alpha=max(diamond,bracket)*c.dye.a;
  return vec4f(mix(ink,vec3f(1.55,.54,.036),bracket)*alpha,alpha);
 }
 let across=abs(c.uv.y*2.-1.);let along=c.uv.x;
 let wake=along*(1.-across);
 let head=max(0.,1.-abs(along-.84)*6.-across);
 return vec4f((vec3f(.07,1.1,2.05)*wake*wake+vec3f(2.1,2.4,2.5)*head)*c.dye.a,0.);
}
fn fragment(c:VertexOutput)->vec4f{
 let dx=dpdx(c.uv);let dy=dpdy(c.uv);
 let primed=c.flags.x;let live=c.flags.y;let reduced=c.flags.z;
 if(c.part<.5){
  let p=c.uv;let r2=dot(p,p);
  if(r2>1.){discard;}
  let dark=nightfall();let wet=wetFilm();let rain=downpour();
  let showDial=max(primed,live);
  var dial=0.;var sweep=0.;var wave=0.;
  if(showDial>.5&&r2>.8281){
   let phase=.5+atan2(p.x,p.y+.00001)*.15915494;
   let ticks=smoothstep(.77,.95,cos(phase*226.19467));
   dial=smoothstep(.8281,.874,r2)*(.18+.25*ticks)+.32*smoothstep(.968,.986,r2);
   let left=abs(c.left);
   sweep=live*(1.-smoothstep(left-.01,left+.01,phase))*smoothstep(.924,.951,r2);
  }
  if(c.left>0.){wave=1.-smoothstep(.006,.065,abs(sqrt(r2)-fract((1.-c.left)*4.)));}
  // Break the reflected strip across shallow wet patches. Use the same
  // world-space drop clock as the street so a camera turn moves no rings.
  let wp=c.at.xz;
  let grain=sin(dot(wp,vec2f(.83,.51)))*cos(dot(wp,vec2f(-.49,.71)));
  let puddle=smoothstep(-.26,.62,grain)*wet;
  var ripple=0.;
  if(rain>.04&&reduced<.5){
   let rs=rainStrike(floor(wp*2.1),stormTime()*1.35);
   let rd=length(fract(wp*2.1)-.5-rs.xy);
   ripple=(1.-smoothstep(.008,.055,abs(rd-rs.z*.42)))*(1.-rs.z)*rain*puddle;
  }
  let image=1./(1.+dot(c.optics.xy,c.optics.xy));
  let strip=image*image*c.optics.z*(.34*wet+.78*puddle+.46*ripple);
  let pool=(1.-r2)*(.056+.048*dark+.041*puddle)/(1.+2.7*r2);
  let floorLight=pool+(.054*ripple+strip)*(1.-smoothstep(.6,1.,r2));
  let clock=dial+.18*wave+.36*sweep;
  let weight=min(.95,(floorLight+clock)*c.dye.w);
  let col=mix(c.dye.rgb,vec3f(1.,.97,.88),min(.76,.44*sweep+.29*wave+.48*strip+.19*ripple));
  return vec4f(col*weight,min(.87,clock*c.dye.w*.86));
 }
 if(c.part>2.5){
  if(c.part>3.5){return obLampAccent(c,dx,dy);}
  // Only the far shell scatters. A walker inside the cone depth-tests
  // in front of it, so even a dazzle cannot lay a veil over their face.
  // Thin the lower column too. A walker beyond the entire shaft is
  // behind both surfaces, so depth alone cannot protect that sightline.
  if(c.frontFacing||c.dye.a<=0.||c.uv.y<=.39){discard;}
  let raw=${beamInk.obLampRays?'textureSampleLevel(obLampRays,repeatSampler,vec2f(c.uv.x,clamp(c.uv.y,.015625,.984375)),0.).a':'.36'};
  let h=c.uv.y;
  let path=smoothstep(0.,.84,abs(c.optics.x));
  let mist=raw*path*smoothstep(.39,.76,h)*(1.-smoothstep(.9,1.,h));
  return vec4f(c.dye.rgb*(c.dye.a*mist),0.);
 }
 if(c.part>1.5){
  let glint=${beamInk.obLampGleam?'textureSampleGrad(obLampGleam,linearSampler,c.uv,dx,dy).a':'0.'};
  return vec4f((c.dye.rgb*c.dye.a+vec3f(.32,.46,.72)*(lightningFlash()*.13))*glint,0.);
 }
 let uv=c.uv-select(-1.,1.,dot(c.uv-.5,c.optics.xy)>=0.)*c.optics.xy;
 let halo=${beamInk.obLampHalo?'textureSampleGrad(obLampHalo,linearSampler,uv,dx,dy).a':'max(0.,.64-1.28*length(uv-.5))'};
 return vec4f(c.dye.rgb*(c.dye.a*halo),0.);
}
`;
