// Only confirmed contacts enter this draw. A guest launch may have a
// brief local lead while its first flight position arrives. The chamber
// offset moves the tail to the rendered barrel, never the leading point.
import {state} from './state.js';
import {beginPlasma,plasmaBolt,endPlasma,clearPlasma,plasmaImpact} from './outbreak/combat/plasmaRadiance.js';
import {placement} from './outbreak/visual/placement.js';
import {stats} from './outbreak/combat/arsenal.js';
export const local=true;
export const pointerEvents='none';
export const schema={count:'u32'};
export const instances='phaseJet_count';
export const bounds=[760,340,800];
export const vertexCount=6*72;
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}};
// Eight live flights per seat, plus short-lived burnouts. A dynamic
// instance count leaves the whole draw dormant during ordinary gunfire.
const rows=new Float32Array((80+32)*16);
export const buffers={phaseJetRows:rows};
const starts=[],contacts=[];
// Local launch lead only. Keep confirmed flight slots and every genuine
// contact available, even in a room with all ten seats firing together.
const outgoing=[];
// Only the first .16 s may draw. Retain a small receipt long enough
// to match the guest input queue even after its visible light has faded.
const leadLimit=.16,receiptLimit=1.85;
export function forecastPulse(world,player,gun,ray,limit,offset,serial,nav){
 const id=player.id,weapon=gun.id,tier=gun.tier;
 const {ox:x,oy:y,oz:z,dx,dy,dz}=ray;
 const ok=offset&&Number.isFinite(offset.x+offset.y+offset.z)&&offset.z<-.015&&offset.z>-.95;
 const mx=ok?offset.x:.105,my=ok?offset.y:-.115,mz=ok?-offset.z:.42;
 const d=Math.hypot(dx,dz),rx=d>.00001?-dz/d:1,rz=d>.00001?dx/d:0;
 const ax=rx*mx-rz*dy*my+dx*mz,ay=d*my+dy*mz,az=rz*mx+rx*dy*my+dz*mz;
 const len=Math.hypot(ax,ay,az);
 if(!(limit>mz+.035)||nav.trace(x,y,z,ax/len,ay/len,az/len,len))return false;
 // A nearby door jamb can fall between the gun and a clear centre ray.
 const u=dx*limit-ax,v=dy*limit-ay,w=dz*limit-az,l=Math.hypot(u,v,w);
 if(nav.trace(x+ax,y+ay,z+az,u/l,v/l,w/l,l))return false;
 // An acknowledged empty hand can reject a guest guess. The next
 // genuine trigger then reuses its number, even while the old tip is
 // retained for a late receipt. Replace it without drawing a second head.
 const old=outgoing.findIndex(a=>a.id===id&&a.seed===world.seed&&a.serial===serial&&a.life===player.respawn);
 if(old>=0){
  if(outgoing[old].born===time.now)return false;
  outgoing.splice(old,1);
 }
 if(outgoing.length===16)outgoing.shift();
 outgoing.push({id,weapon,tier,serial,life:player.respawn,seat:player.seat,seed:world.seed,
   born:time.now,x,y,z,mx,my,mz,limit,nav,revision:nav.grid?.revision,travel:0,
   tip:{x,y,z,dx,dy,dz,tier,seed:serial}});
 return true;
}
export function activeLead(a,now,pending=false,limit=leadLimit){
 const world=state.outbreak;
 const p=world?.players?.find(p=>p.id===a.id);
 return now>=a.born&&now-a.born<limit&&world?.seed===a.seed&&world.localId===a.id&&
   world.phase!=='lost'&&p?.hp>0&&!p.away&&p.respawn===a.life&&p.seat===a.seat&&
   p.gear?.['g'+p.gear.slot]===a.weapon&&!p.gear.cycle&&
   (!pending||p.gear.serial<a.serial)&&
   !state.hidden&&!state.loading&&!state.syncing&&!state.zExit&&!state.pendingReset&&
   a.nav===state.outbreakNav&&a.revision===a.nav.grid?.revision;
}
function leadTip(a,distance){
 const h=a.tip;
 h.x=a.x+distance*h.dx;h.y=a.y+distance*h.dy;h.z=a.z+distance*h.dz;
 return h;
}

let proxy=null;
export function clearPulses(){
 clearPlasma();
 if(placement(proxy))destroy(proxy);
 proxy=null;outgoing.length=starts.length=contacts.length=0;
}
const speed=46;
export function pulseStart(e,offset,own){
 if(starts.length>=96)starts.shift();
 const ok=offset&&Number.isFinite(offset.x+offset.y+offset.z)&&offset.z<-.015&&offset.z>-.95;
 let lead=null;
 if(own&&e.predicted){
  const index=outgoing.findIndex(a=>a.id===e.owner&&a.weapon===e.weapon&&a.tier===(e.tier||0)&&
    (e.predictedSerial==null||a.serial===e.predictedSerial));
  if(index>=0){
   const a=outgoing.splice(index,1)[0];
   if(activeLead(a,time.now,false,receiptLimit)&&Math.hypot(a.x-e.x,a.y-e.y,a.z-e.z)<.045)lead=a;
  }
 }
 starts.push({id:e.owner,weapon:e.weapon,tier:e.tier||0,t:e.at,x:e.x,y:e.y,z:e.z,lead,predicted:!!e.predicted,
  mx:ok?offset.x:own?.105:.17,my:ok?offset.y:own?-.115:-.16,mz:ok?-offset.z:.42});
}
function fromFlight(b){
 const length=b.age*speed/60;
 b.birthX=b.x-length*b.dx;b.birthY=b.y-length*b.dy;b.birthZ=b.z-length*b.dz;
}
export {fromFlight as pulseOrigin};
// The last predicted tip may be ahead of a newly received age-zero
// shot. Project the actual bolt to that point through the current
// collision sweep, then pass it straight back to the normal clock.
export function pulseLead(b,clock,base){
 const a=findStart(b.owner,b.sunspot?15:11,b.tier,clock)?.lead;
 if(!a||!activeLead(a,time.now,false,receiptLimit))return base;
 const h=a.tip;
 if(h.dx*b.dx+h.dy*b.dy+h.dz*b.dz<.99999)return base;
 return Math.max(base,a.travel/speed);
}
function findStart(id,gun,tier,at){
 for(let i=starts.length-1;i>=0;i--){
  const a=starts[i];
  if(a.id===id&&a.weapon===gun&&a.tier===tier&&Math.abs(a.t-at)<.002)return a;
 }
}
function material(tag){
 if(!tag)return 1;
 if(tag===10||tag===47||tag===18||tag===50||tag===52)return 2;
 if(tag===11||tag===24||tag>=29&&tag<=33||tag===36||tag>=54&&tag<=56)return 3;
 if(tag===8||tag===9||tag===15||tag===40||tag===41)return 4;
 return 5;
}
// The last 2.3 metres can all fit inside a single 20 Hz snapshot, so a
// nearby strike may be delivered before any visible flight. Match only
// the same owner's unfired receipt at the actual speed and heading.
function plasmaView(){
 return state.zombies&&!state.hidden&&!state.loading&&!state.syncing&&!state.zExit&&!state.pendingReset?state.streetLens:null;
}
export function pulseEnd(e,clock,heading,shooter,world){
 const age=Math.max(0,clock-(e.at??clock));
 if(age>=.33){if(age<.48&&world&&plasmaView())plasmaImpact(e,world);return;}
 const type=material(e.mat?(e.mat-1)>>>17:0);
 let start=null,best=Infinity;
 for(let i=starts.length-1;i>=0;i--){
  const a=starts[i];
  if(a.id!==e.owner||a.weapon!==e.weapon||a.tier!==(e.tier||0)||a.used)continue;
  const span=e.at-a.t;
  if(!(span>=-.001&&span<=1.65))continue;
  const x=e.x-a.x,y=e.y-a.y,z=e.z-a.z,l=Math.hypot(x,y,z);
  const delta=span-l/speed;
  if(delta<-.003||delta>.054||Math.abs(delta-.025)>=best)continue;
  if(heading&&x*heading.dx+y*heading.dy+z*heading.dz<l*.999)continue;
  start=a;best=Math.abs(delta-.025);
 }
 if(start)start.used=true;
 let dx=heading?.dx,dy=heading?.dy,dz=heading?.dz;
 if(start||!heading){
  const o=start||shooter;
  if(o){
   const x=e.x-o.x,y=e.y-o.y-(start?0:1.55),z=e.z-o.z,l=Math.hypot(x,y,z);
   if(l>.001){dx=x/l;dy=y/l;dz=z/l;}
  }
 }
 if(!Number.isFinite(dx+dy+dz)){dx=0;dy=0;dz=-1;}
 if(contacts.length>=32)contacts.shift();
 contacts.push({x:e.x,y:e.y,z:e.z,dx,dy,dz,weapon:e.weapon,tier:e.tier||0,
  type,start:start?.predicted?null:start,seed:e.seq||1,at:time.now-age,
  pulse:world&&plasmaView()?plasmaImpact(e,world,start):null});
}
function write(i,b,start,weapon,type,age,level){
 const radiance=type?b.pulse?.lit===time.now:plasmaBolt(b,age,weapon,level);
 const j=i*16,dx=b.dx,dy=b.dy,dz=b.dz;
 let x=start?.x??b.birthX,y=start?.y??b.birthY,z=start?.z??b.birthZ;
 if(x===undefined){x=b.x;y=b.y;z=b.z;}
 const length=Math.max(0,(b.x-x)*dx+(b.y-y)*dy+(b.z-z)*dz);
 const reach=Math.min(length,8.5+.3*b.tier);
 // Freeze the offset at launch, then let the hot tail detach from the
 // barrel. The cable must never follow a visitor's later aim or position.
 const offset=Math.max(0,1-Math.max(0,length-4.2)/4.3);
 const d=Math.hypot(dx,dz),rx=d>.00001?-dz/d:1,rz=d>.00001?dx/d:0;
 const f=Math.min(.82*length,start?.mz??.42);
 const mx=(start?.mx??.11)*offset,my=(start?.my??-.115)*offset;
 const back=Math.min(reach,Math.max(0,length-f));
 const inset=Math.min(1,length/.54);
 const X=b.x-dx*back+inset*(rx*mx-rz*dy*my);
 const Y=b.y-dy*back+inset*d*my;
 const Z=b.z-dz*back+inset*(rz*mx+rx*dy*my);
 const colour=stats(weapon,b.tier).light;
 rows[j]=b.x;rows[j+1]=b.y;rows[j+2]=b.z;rows[j+3]=type;
 rows[j+4]=X;rows[j+5]=Y;rows[j+6]=Z;rows[j+7]=age;
 rows[j+8]=dx;rows[j+9]=dy;rows[j+10]=dz;rows[j+11]=colour;
 rows[j+12]=level;rows[j+13]=b.tier;rows[j+14]=((b.seed||0)&255)+(radiance?256:0);rows[j+15]=weapon===15?1:0;
}
export function drawPulses(bolts,clock,shot){
 const now=time.now;
 for(let i=starts.length-1;i>=0;i--){
  const a=starts[i];
  if(!Number.isFinite(a.t)||clock<a.t-.01||clock-a.t>1.73)starts.splice(i,1);
 }
 for(let i=contacts.length-1;i>=0;i--){
  const age=now-contacts[i].at;
  if(age<0||age>=.33)contacts.splice(i,1);
 }
 if(proxy&&!placement(proxy))proxy=null;
 // A compacted receipt can leave a live flight without its 101.
 // The confirmed serial also retires its pending head in that case.
 for(let i=outgoing.length-1;i>=0;i--)if(!activeLead(outgoing[i],now,true,receiptLimit))outgoing.splice(i,1);
 beginPlasma(plasmaView(),state.outbreakNav,shot,bolts.length||outgoing.length,state.outbreak?.enemies);
 if(!contacts.length&&!bolts.length&&!outgoing.length){
  endPlasma();
  if(proxy&&proxy.phaseJet.count)proxy.phaseJet.count=0;
  return;
 }
 const level=me?.reduceFlashing?.28:1;
 let n=0;
 for(const b of bolts){
  if(n>=80)break;
  const id=b.sunspot?15:11,start=findStart(b.owner,id,b.tier,clock-b.age/60);
  const age=((b.x-b.birthX)*b.dx+(b.y-b.birthY)*b.dy+(b.z-b.birthZ)*b.dz)/speed;
  if(!(age>.0025))continue;
  write(n++,b,start,id,0,age,level);
 }
 for(const hit of contacts)write(n++,hit,hit.start,hit.weapon,hit.type,now-hit.at,level);
 for(const a of outgoing){
  if(n>=rows.length/16)break;
  const t=now-a.born;
  if(t>=leadLimit)continue;
  // Stay within one .05 s writer interval, the same swept distance
  // as the next projected point. The bolt can never reappear behind it.
  const travel=a.travel=Math.min(a.limit,speed*(.05-.024*Math.exp(-t/.024)));
  const fade=Math.min(1,(leadLimit-t)/.045);
  write(n++,leadTip(a,travel),a,a.weapon,0,travel/speed,level*fade);
 }
 endPlasma();
 if(!proxy&&n)proxy=spawn({phaseJet:{count:n},at:[1,0,0,0],size:[760,340,800]});
 else if(proxy&&proxy.phaseJet.count!==n)proxy.phaseJet.count=n;
 if(n)gpu.writeBuffer(rows,0,n*16);
}

export const shader=`
var<storage,read> phaseJetRows:array<vec4f>;
struct VertexOutput{at:vec3f,uv:vec2f,ink:vec4f,part:vec3f}
fn phaseJetUnit(v:vec3f,fallback:vec3f)->vec3f{
 return select(fallback,v*inverseSqrt(max(1e-12,dot(v,v))),dot(v,v)>.00000001);
}
fn phaseJetStrip(x:vec3f,y:vec3f)->vec3f{
 return phaseJetUnit(cross(y-x,y-camera.at),camera.right);
}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 let h=phaseJetRows[i*4u];let tail=phaseJetRows[i*4u+1u];
 let d=phaseJetRows[i*4u+2u];var spec=phaseJetRows[i*4u+3u];
 let j=v.vertexIndex%6u;let id=(v.vertexIndex/6u)%72u;
 // The original packet owns the luminous tip and wave. Retain only
 // the short barrel connection and the destructible material splinters.
 if(spec.z>=256.){
  if(id>=70u||(h.w<.5&&id>=6u)){o.at=camera.at-camera.forward;return o;}
  spec.z-=256.;
 }
 let u=select(0.,1.,j==1u||j==4u||j==5u);
 let w=select(-1.,1.,j==2u||j==3u||j==5u);
 let uv=vec2f(2.*u-1.,w);
 let code=u32(d.w);
 let srgb=vec3f(f32(code>>16u),f32((code>>8u)&255u),f32(code&255u))*(1./255.);
 let dye=srgb*srgb;
 let hue=select(vec3f(.018,.89,.39),vec3f(1.,.038,.49),spec.w>.5);
 let hue2=select(vec3f(.029,.44,1.),vec3f(1.,.325,.038),spec.w>.5);
 let glow=mix(hue,dye,select(.28,.82,spec.y>0.));
 let second=mix(hue2,glow,.22);
 let depth=dot(h.xyz-camera.at,camera.forward);
 let mpp=2.*tan(.5*camera.fov)/max(1.,camera.resolution.y);
 let energy=spec.x;let tier=1.+spec.y*.047;
 let lite=camera.detail<.8||energy<.5;
 let t=tail.w;let hit=h.w>.5;
 let reach=distance(h.xyz,tail.xyz);
 let motion=spec.z*.41+select(t*24.,0.,hit);
 let fade=select(1.,1.-smoothstep(.003,.083,t),hit);
 let forward=phaseJetUnit(h.xyz-tail.xyz,d.xyz);
 let right=phaseJetUnit(cross(forward,vec3f(0.,1.,0.)),camera.right);
 let up=cross(right,forward);
 // Looking down a helix turns the two filaments into an opaque knot.
 // Compress their apparent width along the sightline as the view closes
 // and preserve the actual muzzle-to-contact path between them.
 let radial=phaseJetUnit(h.xyz-camera.at,camera.forward);
 let axial=smoothstep(.86,.998,abs(dot(forward,radial)));
 // Hide unneeded strips before doing any curve or burst work.
 o.at=camera.at-camera.forward;
 if(id<6u||(!hit&&id<70u)){
  if(fade<=.001||reach<.04){return o;}
  let cable=id>=6u;
  if(cable&&lite&&id>=38u){return o;}
  let strand=select(0.,1.,id>=38u);
  let segment=select(f32(id),f32((id+26u)%32u),cable);
  let fraction=(segment+u)/select(6.,32.,cable);
  let base=mix(tail.xyz,h.xyz,fraction);
  let z=dot(base-camera.at,camera.forward);
  let pixels=max(.001,z*mpp);
  let radius=min(.203,max(.105,reach*.041))*tier;
  let screen=min(max(.0,z)*.028,max(radius,pixels*3.2));
  var center=base;
  var axis=phaseJetStrip(tail.xyz,h.xyz);
  var width=screen*(.59+.49*fraction)*(1.-axial*.25);
  var ink=glow;
  var power=fade*energy;
  if(cable){
   let wave=(fraction*11.55-motion)*(1.-strand*2.)+strand*.94;
   let shoulder=sin(fraction*3.14159265);
   let span=min(.205*tier,min(reach*.094,max(0.,z)*mix(.038,.017,axial)));
   let sx=cos(wave);let sy=sin(wave);
   let coil=right*sx+up*sy;
   let twist=up*sx-right*sy;
   let aside=mix(coil,axis*dot(axis,coil),.89*axial);
   let spin=mix(twist,axis*dot(axis,twist),.89*axial);
   center+=aside*(shoulder*span);
   let tangent=h.xyz-tail.xyz+span*(spin*(shoulder*11.55*(1.-strand*2.))+aside*(3.14159265*cos(fraction*3.14159265)));
   axis=phaseJetUnit(cross(tangent,center-camera.at),axis);
   width=min(max(.003,z*mix(.009,.0044,axial)),max(.029,pixels*1.98))*tier;
   ink=mix(second,glow,step(.5,strand));
   power*=.69*shoulder;
  }
  o.at=center+axis*(width*w);
  o.uv=vec2f(fraction,w);
  o.ink=vec4f(ink,power);
  o.part=vec3f(select(0.,1.,cable),motion,strand);
  return o;
 }
 if(depth<=.04){return o;}
 let alive=select(1.,1.-smoothstep(.015,.31,t),hit);
 let gen=hash(id+47u,u32(spec.z));
 let spot=h.xyz-d.xyz*select(.0,min(.03,.008*depth),hit);
 if(id>=70u){
  let halo=id==70u;
  let sofar=clamp(t/.28,0.,1.);
  let size=select((.18+.023*spec.y)*(1.-.51*axial),.19+(1.-pow(1.-sofar,3.))*(.58+.048*spec.y),hit);
  let radius=min(.081*depth,max(size,depth*mpp*4.5));
  let amp=select(1.,1.-smoothstep(.015,.15,t),hit);
  if(!halo&&lite){return o;}
  let halfWidth=select(radius*1.5,radius,halo);
  let halfHeight=select(radius*.16,radius,halo);
  o.at=spot+camera.right*(uv.x*halfWidth)+camera.up*(uv.y*halfHeight);
  o.uv=uv;
  o.ink=vec4f(glow,energy*select(.82*amp,alive,halo));
  o.part=vec3f(select(3.,2.,halo),select(-1.,sofar,hit),spec.z);
  return o;
 }
 // Fanned ejecta use the confirmed material and incident heading.
 // No chip is submitted to physics and no impact is inferred from range.
 if((lite&&id>16u)||id>29u){return o;}
 let glass=h.w==2.;let steel=h.w==3.;let wood=h.w==4.;let organic=h.w==1.;
 let life=.102+gen.w*.2;
 if(t>=life){return o;}
 let age=t/life;let spin=f32(id)*2.39996+spec.z*.07+gen.y*.41;
 let vec=right*cos(spin)+up*sin(spin);
 let scale=select(1.,1.38,steel)*select(1.,.76,organic);
 let speed=(1.55+gen.x*5.3)*scale;
 let kick=vec*speed-d.xyz*(.73+3.8*gen.y);
 let flight=t+.009;
 let fall=vec3f(0.,4.905*flight,0.);
 let clip=min(1.,depth*.295);
 let pt=spot+(kick-fall)*flight*(1.-.28*age)*clip;
 let streak=kick-2.*fall;
 let extent=(.012+.017*gen.z)*(1.-.56*age)*select(1.,1.17,steel)*clip;
 let axis=phaseJetUnit(streak,camera.right);
 let radius=min(.0045*depth,max(mpp*depth*.85,(.006+.010*gen.y)*select(1.,1.47,glass||wood)));
 let side=phaseJetUnit(cross(axis,pt-camera.at),camera.up);
 o.at=pt+axis*(uv.x*length(streak)*extent)+side*(uv.y*radius);
 let incandescent=mix(glow,second,gen.z)*3.1+vec3f(.16);
 var color=incandescent;
 if(id%3u!=0u){
  if(glass){color=vec3f(.47,1.95,2.7);}
  else if(steel){color=mix(vec3f(2.5,.26,.017),vec3f(4.,2.14,.45),gen.z);}
  else if(wood){color=vec3f(1.13,.42,.11);}
  else if(!organic){color=vec3f(.91,.78,.55);}
 }
 o.uv=uv;
 o.ink=vec4f(color,(1.-age*age)*energy*smoothstep(.18,.7,depth));
 o.part=vec3f(4.,age,select(0.,1.,glass||wood));
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 let uv=c.uv;let role=c.part.x;
 let r=abs(uv.y);let z=uv.x;
 var color=c.ink.xyz;
 var opacity=c.ink.w;
 if(role==0.){
  let envelope=smoothstep(.0,.069,z)*(1.-smoothstep(.948,1.,z));
  let strand=smoothstep(.16,.95,z);
  let plasma=.29*(1.-smoothstep(.02,1.,r))+.40*exp(-r*r*21.);
  let core=(1.-smoothstep(.015,.21,r))*(.65+.35*strand);
  let filament=1.-smoothstep(.009,.08,abs(r-.31-.056*sin(24.*z-c.part.y)));
  opacity*=envelope*min(1.,plasma+.55*core+.082*filament);
  color=color*(2.27+strand*1.35)+vec3f(2.28,2.39,2.32)*(core*core);
 }else if(role==1.){
  opacity*=1.-smoothstep(.05,1.,r);
  color=color*3.6+vec3f(.29)*(1.-smoothstep(.04,.47,r));
 }else if(role==2.){
  let rad=length(uv);
  if(rad>=1.){discard;}
  let impact=c.part.y>=0.;
  let life=max(c.part.y,0.);
  let hot=exp(-rad*rad*select(15.,26.,impact));
  let edge=abs(rad-(.72+.1*life+.019*sin(uv.y*17.+c.part.z+uv.x*14.)));
  let ring=(1.-smoothstep(.005,.076,edge))*(1.-life);
  let inner=1.-smoothstep(.006,.038,abs(rad-.48));
  let haze=(1.-smoothstep(.02,1.,rad))*(1.-smoothstep(.06,.78,life));
  let sector=max(.15,.73+.27*sin(uv.y*18.+c.part.z+uv.x*8.));
  let bloom=select(.45*haze+.49*hot,.24*haze+.82*hot+sector*(.76*ring+.22*inner),impact);
  opacity*=min(1.,bloom);
  color=color*2.6+vec3f(2.)*hot;
 }else if(role==3.){
  let flare=1.-smoothstep(.03,1.,abs(z));
  opacity*=flare*flare*(1.-smoothstep(.01,.81,r));
  color=color*2.+vec3f(1.3);
 }else{
  let streak=1.-smoothstep(.05,1.,r*r+.79*z*z);
  opacity*=select(streak,(1.-smoothstep(.38,.97,r+.51*abs(z)))*.78,c.part.z>.5);
 }
 if(opacity<.002){discard;}
 return vec4f(aerial(color,c.at)*opacity,opacity);
}
`;
