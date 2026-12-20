import {surfaceNormal} from '../visual/strikeSurface.js';
import {beginRocket,clearRocketLead} from './rocketLead.js';
import {state} from '../../state.js';
import {serviceCover} from '../visual/serviceCover.js';
import {forecastPulse,activeLead} from '../../phaseJet.js';
import {alignTracer,tierColor} from './plasmaRadiance.js';
import {contact} from './contacts.js';
import {airFinish,openEnd} from './airshot.js';
import {placement} from '../visual/placement.js';
// Short-lived world-space flecks and Moss Comet cores. One local draw,
// independent of solver particles, damage, and impact sound scheduling.
import {matter} from '../../solid/matter.js';
import {stats} from './arsenal.js';
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const bounds=[760,340,800];
export const vertexCount=6*10;
// Ten seats, each with eight flight slots. Chips use the spare rows.
export const instances=80;
export const pipeline={depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},
 alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
}};
const rows=new Float32Array(instances*12);
export const buffers={obContactRows:rows};
const particles=[],sprays=[];
let sprayCursor=0;
const beams=[];
// A guest can see its outgoing round before the writer decides whether
// it hits anything. This uses only the same read-only occlusion preview
// as an in-flight pulse. It never queues a strike or a hit indication.
export function forecastLine(world,player,gun,dir,offset,serial){
  const nav=state.outbreakNav;
  if(!nav?.trace||!world||world.phase==='lost'||!player||player.id!==world.localId||
      !(player.hp>0)||player.away||!dir||!gun||!Number.isInteger(serial)||serial<1||
      state.hidden||state.loading||state.syncing||state.zExit||state.pendingReset)return false;
  const def=stats(gun.id,gun.tier||0);
  if(!def||def.energy&&def.energy!=='comet'&&def.id!==2)return false;
  const {ox,oy,oz}=dir,n=Math.hypot(dir.dx,dir.dy,dir.dz);
  if(!(n>.001&&Number.isFinite(n+ox+oy+oz)))return false;
  const dx=dir.dx/n,dy=dir.dy/n,dz=dir.dz/n;
  const scene={enemies:world.enemies||[],time:world.time,trace:(...a)=>nav.trace(...a)};
  if(def.id===2)return beginRocket(world,player,def,{ox,oy,oz,dx,dy,dz,seed:dir.seed},serial,scene);
  const pulse=def.energy==='comet',limit=pulse?2.43:75;
  let stop=contact(scene,[ox,oy,oz],[dx,dy,dz],limit,pulse?.09:0,true);
  if(!pulse)stop=serviceCover(world,player,nav,ox,oy,oz,dx,dy,dz,stop?.distance??limit)||stop;
  const distance=stop?Math.max(0,stop.distance-(pulse?.13:.022)):limit;
  if(!(distance>(pulse?.52:1.14)))return false;
  const owner=player.id,weapon=def.id,tier=def.tier;
  if(pulse)return forecastPulse(world,player,def,{ox,oy,oz,dx,dy,dz},distance,offset(weapon),serial,nav);
  if(beams.some(a=>a.lead?.serial===serial&&activeLead(a.lead,time.now)))return false;
  const e={owner,weapon,tier,x:ox,y:oy,z:oz};
  const to={x:ox+dx*distance,y:oy+dy*distance,z:oz+dz*distance};
  if(!recordLine(e,to,def,true,0,offset,state.streetLens,nav))return false;
  beams[beams.length-1].lead={id:owner,weapon,serial,life:player.respawn,seat:player.seat,
    seed:world.seed,born:time.now,nav,revision:nav.grid?.revision};
  return true;
}
// Draw a confirmed bullet once. Never fabricate a path for a recovered
// sound-only report, a detached contact or a projectile with its own flight.
export function shotLines(events,world,held,offset,second=null,eye=null){
  let ownSeen=false;
  for(let i=events.length-1;i>=0;i--){
    const e=events[i];
    // An actual finish can follow a predicted report or happen too
    // close to draw a ribbon. Neither case should lose the award.
    if(e.kind===104||e.kind===105){
      airFinish(state,world,e);
      continue;
    }
    if(e.kind!==101 || e.predicted || e.stowed || !(e.seq>0) || !Number.isFinite(e.x+e.y+e.z+e.at))continue;
    const gun=stats(e.weapon,e.tier);
    if(!gun || gun.energy)continue;
    // Event timestamps travel as float32. At four minutes the rounding
    // alone can put a fresh report on the wrong side of a 10 μs cutoff.
    const own=e.owner===world.localId,span=world.time-e.at;
    const ticks=Math.round(span*20)*.05,elapsed=Math.abs(ticks-span)<.002?ticks:span;
    if(elapsed<-.00001 || elapsed>.25001 || own&&e.weapon!==held)continue;
    // Match the leading graphic to the latest local foreground pose.
    // A 10 Hz peer bank may be one writer tick behind its shooter.
    const defer=own&&!ownSeen&&second;
    const age=own&&(!ownSeen||second)?0:Math.max(0,elapsed-(own?0:.05));
    if(own)ownSeen=true;
    if(age>=.075)continue;
    let to=openEnd(e);
    if(!to){
      // Rivet Sun resolves its side pellets before its central hit.
      // Follow the last continuous contact of that exact trigger.
      for(let j=i+1;j<events.length;j++){
        const c=events[j];
        if(c.kind<102||c.kind>106||c.seq!==e.seq+j-i||c.at!==e.at||
            c.owner!==e.owner||c.weapon!==e.weapon||c.tier!==e.tier)break;
        to=c;
        if(gun.id!==16)break;
      }
      if(!to)continue;
    }
    if(defer){
      // A second trigger has its own hand pose in the next frame.
      // Copy only the immutable shot geometry, never the room or target.
      second.line={e:{x:e.x,y:e.y,z:e.z,weapon:e.weapon,tier:e.tier,owner:e.owner,seq:e.seq,at:e.at},
        to:{x:to.x,y:to.y,z:to.z},gun};
    }else recordLine(e,to,gun,own,age,offset,eye,own?localCover():null);
  }
}
export function nextLine(second,offset,eye=null){
  const line=second.line;
  if(line)recordLine(line.e,line.to,line.gun,true,0,offset,eye,localCover());
}
function localCover(){
  const nav=state.outbreakNav;
  return nav?.trace?nav:null;
}
function recordLine(e,to,gun,own,age,offset,eye,clip=null){
  let dx=to.x-e.x,dy=to.y-e.y,dz=to.z-e.z;
  const distance=Math.hypot(dx,dy,dz);
  if(!(distance>1.14&&distance<100.01))return;
  dx/=distance;dy/=distance;dz/=distance;
  const flat=Math.hypot(dx,dz);
  const rx=flat>1e-5?-dz/flat:1,rz=flat>1e-5?dx/flat:0;
  let x,y,z,ox=e.x,oy=e.y,oz=e.z;
  if(own){
    // Keep the far end on the actual hit. In a delayed crew update the
    // local player can already have strafed a metre away from the old
    // firing eye. Start at the current hand in the previous muzzle pose.
    const tip=offset(e.weapon),at=eye?.at,look=eye?.eye?.look;
    const right=tip?.x??.03,up=tip?.y??-.13,forward=-(tip?.z??-.82);
    let side=right,rise=up,c=rx,s=rz,level=flat;
    if(at&&look&&Number.isFinite(look.turn+look.tilt)&&
        (at.x-e.x)**2+(at.y-e.y)**2+(at.z-e.z)**2<9){
      const cy=Math.cos(look.turn),sy=-Math.sin(look.turn);
      const cp=Math.cos(look.tilt),sp=Math.sin(look.tilt);
      // A large camera cut must not drag an old tracer across the view.
      if((dx*sy-dz*cy)*cp+dy*sp>.94){
        const roll=eye.rotation?.z??eye.rotation?.[2]??0,cr=Math.cos(roll),sr=Math.sin(roll);
        side=right*cr-up*sr;rise=right*sr+up*cr;
        c=cy;s=sy;level=cp;dx=sy*cp;dy=sp;dz=-cy*cp;
        ox=at.x;oy=at.y;oz=at.z;
        if((to.x-ox)*dx+(to.y-oy)*dy+(to.z-oz)*dz<=1.14)return;
      }
    }
    x=ox+c*side-s*dy*rise+dx*forward;
    y=oy+level*rise+dy*forward;
    z=oz+s*side+c*dy*rise+dz*forward;
  }else{
    // suit.js joint 7. Rotate the held tool about the chest, relative
    // to the firing eye (which already includes the crouch offset).
    const pitch=Math.atan2(dy,flat)*.77,cs=Math.cos(pitch),sn=Math.sin(pitch);
    const forward=.768*cs+.129*sn;
    x=e.x+.219*rx+rz*forward;
    y=e.y-.516-.129*cs+.768*sn;
    z=e.z+.219*rz-rx*forward;
  }
  if(!Number.isFinite(x+y+z))return;
  if(clip){
    // Do not let an offset hand start beyond cover or carry an early
    // streak through a jamb that the centre of the sight just clears.
    const u=x-ox,v=y-oy,w=z-oz,len=Math.hypot(u,v,w);
    if(len>.001&&clip.trace(ox,oy,oz,u/len,v/len,w/len,len))return false;
    const U=to.x-x,V=to.y-y,W=to.z-z,L=Math.hypot(U,V,W);
    if(!(L>.04))return false;
    const wall=clip.trace(x,y,z,U/L,V/L,W/L,L);
    if(wall){
      const t=((wall.distance??wall.d)-.022)/L;
      if(!(t>0&&t<=1))return false;
      to={x:x+U*t,y:y+V*t,z:z+W*t};
    }
  }
  if(beams.length>=16)beams.shift();
  const beam={x,y,z,u:to.x,v:to.y,w:to.z,colour:e.tier?tierColor[e.tier]:gun.light||tierColor[0],
    at:time.now-age,owner:e.owner,own};
  beams.push(beam);
  // Align Vesper sparks with the rendered muzzle. Only a confirmed
  // sequence can also light up the path to the cover stop.
  if(e.tier)alignTracer(e,beam,eye?.rotation);
  return true;
}

// Pre-range uploads can leave the entire binding populated across a save.
// Clear that tail on the first active draw, then send only changed rows.
let body=null,uploaded=instances;
// Colour is static for the lifetime of each effect. Cache the 256 channel
// values once, rather than evaluating three powers per active row per frame.
const linear=new Float32Array(256);
for(let i=0;i<256;i++){
  const v=i/255;
  linear[i]=v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
}
export function chip(e,shooter,age=0,muzzle=null) {
  if (age>=.4) return;
  const m=e.mat;
  const metal=m===11 || m===24 || m>=29 && m<=33 || m===36 || m>=54 && m<=56;
  const glass=m===10 || m===47 || m===50 || m===18 || m===52;
  const soft=m===2 || m===3 || m===14 || m===37 || m===38 || m===39 || m===42 || m===58 || m===59 || m===60 || m===61;
  const wood=m===8 || m===9 || m===15 || m===40 || m===41;
  // A guest may already have moved, crouched or left the room. Eject
  // chips back along the recorded shot whenever it has a usable length.
  if (muzzle && muzzle.x===e.x && muzzle.y===e.y && muzzle.z===e.z) muzzle=null;
  const x=(muzzle?.x??shooter?.x??e.x)-e.x;
  const y=(muzzle?.y??(shooter?.y??e.y)+1.55)-e.y;
  const z=(muzzle?.z??shooter?.z??e.z)-e.z;
  const d=Math.hypot(x,y,z)||1;
  const strength=stats(e.weapon,e.tier)?.damage>=100 || e.tier>=2?1.34:1;
  if (particles.length>=32) particles.shift();
  particles.push({at:time.now-age,x:e.x,y:e.y,z:e.z,u:x/d,v:y/d,w:z/d,
    kind:glass?2:metal?3:wood?1.5:soft?1.25:1,colour:matter[m]?.[1]??0x988977,strength,seed:e.seq||1});
}
// Donor actorMarks keeps eight strikes, including group hits. Reuse the
// trail buffer, with two rows for the 15 torso drops or three for 24 head
// drops. Timer and direction come from the hit, never the current camera.
export function spray(e,age) {
  if (!e.mat || age>=.43) return;
  const u=(e.mat&255)-127,v=((e.mat>>>8)&255)-127,w=((e.mat>>>16)&255)-127;
  const length=Math.hypot(u,v,w);
  if (!length) return;
  const normal=surfaceNormal.get(e);
  if (sprays.length===8) sprays.shift();
  sprays.push({x:e.x,y:e.y,z:e.z,at:time.now-age,u:u/length,v:v/length,w:w/length,
    nx:normal?.x??-u/length,ny:normal?.y??-v/length,nz:normal?.z??-w/length,
    head:e.kind&1,seed:sprayCursor++&7});
}
function write(i,a,u,v,w,kind,age,colour,strength,seed) {
  const j=i*12;
  rows[j]=a.x;rows[j+1]=a.y;rows[j+2]=a.z;rows[j+3]=age;
  rows[j+4]=u;rows[j+5]=v;rows[j+6]=w;rows[j+7]=kind;
  if(kind>=5&&kind<10){
    // These rows have one fixed donor palette. The unused RGB fields
    // carry the normal without extending the queue or the upload.
    rows[j+8]=a.nx;rows[j+9]=a.ny;rows[j+10]=a.nz;
  }else if(kind===10||kind===11){
    // surfaceContacts uses the linear colour of the original lamp.
    rows[j+8]=((colour>>>16)&255)/255;rows[j+9]=((colour>>>8)&255)/255;rows[j+10]=(colour&255)/255;
  }else{
    rows[j+8]=linear[(colour>>>16)&255];rows[j+9]=linear[(colour>>>8)&255];rows[j+10]=linear[colour&255];
  }
  rows[j+11]=(seed&65535)*4+strength;
}
export function clearTrails() {
  clearRocketLead();
  if (placement(body)) destroy(body);
  body=null;beams.length=particles.length=sprays.length=sprayCursor=0;
}
export function drawTrails(bolts) {
  // Room re-entry can retire the local proxy before JS sees the exit.
  // A hidden but reusable trail still has its transform.
  if (body && !placement(body)) body=null;
  // A display-clock rewind can precede the next authority snapshot.
  // Discard old local effects without touching live flight slots.
  const now=time.now;
  for (let j=beams.length-1;j>=0;j--) {
    const b=beams[j];
    if(now<b.at||now-b.at>=.075||b.lead&&!activeLead(b.lead,now))beams.splice(j,1);
  }
  for (let j=particles.length-1;j>=0;j--) if (now<particles[j].at || now-particles[j].at>=.4) particles.splice(j,1);
  for (let j=sprays.length-1;j>=0;j--) if (now<sprays[j].at || now-sprays[j].at>=.43) sprays.splice(j,1);
  if (!particles.length && !bolts.length && !sprays.length && !beams.length) {
    if (body && body['outbreak/combat/trails']) body['outbreak/combat/trails']=false;
    return;
  }
  if (!body) body=spawn({'outbreak/combat/trails':true,at:[1,0,0,0],size:[760,340,800]});
  else if (!body['outbreak/combat/trails']) body['outbreak/combat/trails']=true;
  let i=0;
  const mild=me?.reduceFlashing?.3:1;
  for (const b of bolts) {
    if (i>=instances) break;
    write(i++,b,b.dx,b.dy,b.dz,4,b.age/60,stats(b.sunspot?15:11,b.tier).light,mild,b.seed);
  }
  for (let k=Math.max(0,particles.length+i-instances);k<particles.length;k++) {
    const a=particles[k];
    write(i++,a,a.u,a.v,a.w,a.kind,now-a.at,a.colour,a.strength*(a.kind===3||a.kind===1?mild:1),a.seed);
  }
  for (let k=sprays.length-1;k>=0 && i<instances;k--) {
    const a=sprays[k];
    for (let j=0;j<2+a.head && i<instances;j++) {
      write(i++,a,a.u,a.v,a.w,5+2*a.head+j,now-a.at,0xa20c19,1,a.seed);
    }
  }
  // One draw serves the original impacts, the projected streak and
  // the optional spark fans. Never displace an in-flight projectile.
  for(let own=1;own>=0;own--)for(let k=beams.length-1;k>=0&&i<instances;k--){
    const a=beams[k];
    if(+a.own!==own)continue;
    write(i++,a,a.u,a.v,a.w,own?10:11,now-a.at,a.colour,mild,0);
  }
  for(let k=particles.length-1;mild===1&&k>=Math.max(0,particles.length-6)&&i<instances;k--){
    const a=particles[k],age=now-a.at;
    if(age>=.2||a.kind!==3&&a.kind!==1)continue;
    write(i++,a,a.u,a.v,a.w,a.kind===3?13:12,age,a.colour,mild,a.seed);
    if(a.kind===3&&i<instances)write(i++,a,a.u,a.v,a.w,14,age,a.colour,mild,a.seed);
  }
  // Invalidate any old tail once, including after an idle period or a
  // reset. A single new impact then uploads only its twelve float words.
  for (let j=i;j<uploaded;j++) rows[j*12+7]=0;
  gpu.writeBuffer(rows,0,12*Math.max(uploaded,i));
  uploaded=i;
}

export const shader=`
var<storage,read> obContactRows:array<vec4f>;
// Width and travel are screen-space quantities. A chip faces the
// camera, so linear UVs also preserve its original billboard shape.
struct VertexOutput{at:vec3f,@interpolate(linear) uv:vec2f,@interpolate(flat) col:vec4f,@interpolate(flat) shape:f32}
// Original shotTrail projected ribbon with world depth at both ends.
// Clip shots crossing the spectator's near plane before widening them.
fn obRibbon(p0:vec3f,p1:vec3f,uv:vec2f,bullet:bool,ink:vec4f,haze:f32)->VertexOutput{
 var o:VertexOutput;
 let a=p0-camera.at;let b=p1-camera.at;
 let za=dot(a,camera.forward);let zb=dot(b,camera.forward);
 if(max(za,zb)<.05){o.at=camera.at-camera.forward;return o;}
 let axis=vec2f(dot(b,camera.right),dot(b,camera.up))*za-vec2f(dot(a,camera.right),dot(a,camera.up))*zb;
 let side=vec2f(-axis.y,axis.x)*inverseSqrt(max(.00000001,dot(axis,axis)));
 var u=uv.x*.5+.5;
 if(mix(za,zb,u)<.05){u=clamp((.05-za)/(zb-za),0.,1.);}
 let z=mix(za,zb,u);
 // Carry the actual signed distance across the tapered quad. Interpolating
 // +/-1 at both ends instead bends the filament along the triangle seam.
 let width=select(max(.012,z*.0033),z*.0041,bullet);
 let span=uv.y*(.42+.58*u);
 let wing=(camera.right*side.x+camera.up*side.y)*(span*width);
 o.at=mix(p0,p1,u)+wing;
 o.uv=vec2f(u,span*.85);
 // Only ribbons have a negative shape. Its magnitude is the amount
 // of colour scattered around the wire, constant over the whole quad.
 o.col=ink;o.shape=-haze;
 return o;
}

fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 var o:VertexOutput;
 let b=obContactRows[3u*i+1u];
 if(b.w<.5){o.at=camera.at-camera.forward;return o;}
 let a=obContactRows[3u*i];let paint=obContactRows[3u*i+2u];
 let j=v.vertexIndex%6u;let part=(v.vertexIndex%60u)/6u;
 let uv=vec2f(select(-1.,1.,j==1u||j==4u||j==5u),select(-1.,1.,j==2u||j==3u||j==5u));
 let seed=u32(floor(.25*paint.w));
 let power=paint.w-4.*f32(seed);
 let d=b.xyz;let t=a.w;
 var center=a.xyz;var radius=.01;var axis=camera.up;var aspect=1.;
 var colour=paint.xyz;var opacity=1.;var shape=0.;
 if(b.w>=10.){
  let amber=vec3f(1.,.52,.14);
  if(b.w<12.){
   let u=t/.075;
   if(part==1u&&b.w==11.){
    // Peer flash belongs to the recorded carried tool, never our HUD.
    o.at=a.xyz+(camera.right*uv.x+camera.up*uv.y)*.135;
    o.col=vec4f(paint.xyz,1.65*(1.-u)*(1.-u)*power);o.uv=uv;o.shape=5.;return o;
   }
   if(part>0u){o.at=camera.at-camera.forward;return o;}
   let r=u*u*.98;let depth=distance(camera.at,a.xyz);
   let range=distance(camera.at,b.xyz);
   let tail=r*depth/max(.0001,range*(1.-r)+r*depth);
   // The wave opens at .54 and darkens to 1. Keep reduced flashes
   // below the original envelope even at the darkest point.
   let dusk=clamp((nightfall()-.54)/.46,0.,1.);
   let rain=select(downpour()*dusk,0.,power<.5);
   let gain=select(1.53+.61*dusk,1.1,power<.5)*(1.-u*u)*power;
   let lamp=paint.xyz*(.18+.82*paint.xyz);
   return obRibbon(mix(a.xyz,b.xyz,tail),b.xyz,uv,true,vec4f(lamp,gain),.32+.17*rain);
  }
  let metal=b.w>=13.;let far=distance(camera.at,a.xyz)>28.;
  let index=part+select(0u,10u,b.w==14.);
  let life=.078+.023*f32(index%6u);
  if(t>=life || index>=select(select(6u,14u,metal),3u,far)){
   o.at=camera.at-camera.forward;return o;
  }
  let u=t/life;let phase=6.28*fract(f32(seed)*.618034)+2.4*f32(index);
  let stride=f32(index%4u);
  let speed=select(2.3,3.9,metal)*(1.+.21*stride);
  let spin=vec3f(cos(phase),sin(phase*3.1)+.21,sin(phase));
  let velocity=(spin+d*(.37+.17*stride-dot(d,spin)))*speed;
  let flight=t+.009;
  let tip=a.xyz+.004*d+velocity*(flight*(1.-.4*u))-vec3f(0.,6.*flight*flight,0.);
  let tail=tip-velocity*(.005+.009*(1.-u))+vec3f(0.,flight*.14,0.);
  return obRibbon(tail,tip,uv,false,vec4f(amber,select(1.38,1.85,metal)*(1.-u*u)*power),.32);
 }

 if(b.w==4.){
  let tail=f32(part)*.111;
  center-=d*tail*min(1.,t*46.);
  radius=.13*(1.-.7*tail);
  colour=(paint.xyz*4.2+vec3f(.063))*power;
  opacity=1.-.88*tail;shape=3.;
 }else if(b.w>=5.){
  let head=b.w>=7.;let index=part+10u*(u32(b.w)-select(5u,7u,head));
  let life=.215+.029*f32(index%8u);
  if(index>=select(15u,24u,head)||t>=life){o.at=camera.at-camera.forward;return o;}
  let phase=f32(index)*2.4+f32(seed%8u);
  let speed=.68+f32(index%7u)*.32;
  let radial=vec3f(cos(phase)*speed*.91,.77+1.45*sin(4.71*phase),sin(phase)*speed*.91);
  // actorMarks.finish. The surface normal and the direction of the
  // bullet contribute separately on a glancing hit.
  let velocity=(radial+paint.xyz*(speed*.45)+d*select(-speed*.71,2.9,index%4u==0u))*select(1.,1.32,head);
  let flight=t;
  center+=flight*(velocity-vec3f(0.,5.*flight,0.));
  let motion=velocity-vec3f(0.,10.*t,0.);
  axis=normalize(motion-camera.forward*dot(camera.forward,motion)+camera.up*.0001);
  radius=select(.013,.026,index%5u==0u)*(1.-t/life)*select(1.,1.28,head);
  aspect=select(2.9,1.24,index%3u==0u);
  colour=select(vec3f(.1144,.0018,.0065),vec3f(.361307,.003677,.009721),index%2u!=0u);
  if(index%5u==0u){colour=vec3f(.8632,.1195,.0823);}
  opacity=smoothstep(.22,.72,distance(camera.at,center));shape=1.;
 }else{
  let q=hash(part,seed);
  let metal=b.w==3.;let glass=b.w==2.;let wood=b.w==1.5;
  let puff=!glass&&part<4u;
  let life=select((.205+.184*q.w)*select(1.,.78,metal),select(.4,.25,metal),puff);
  if(t>=life){o.at=camera.at-camera.forward;return o;}
  let age=t/life;
  let depth=max(0.,dot(a.xyz-camera.at,camera.forward));
  // At a distance, preserve a fine glint on low resolution displays.
  // Near the muzzle, bound screen coverage as chips fly toward the eye.
  let pixel=min(.035,2.*depth*tan(.5*camera.fov)/max(1.,camera.resolution.y));
  let speed=(1.6+q.y*2.8)*power;
  let random=q.xyz*2.-1.;
  let scatterDir=random-d*dot(random,d)+d*(.33+.54*q.w);
  let velocity=scatterDir*speed+vec3f(0.,.5+.9*q.z,0.);
  // Give the first displayed frame a small, spatially separated fan.
  // A surface event is a contact, never a claim that a hole was cut.
  let flight=t+.013;
  center+=d*.022+flight*(velocity-vec3f(0.,4.905*flight,0.));
  let motion=velocity-vec3f(0.,9.81*flight,0.);
  let projected=motion-camera.forward*dot(camera.forward,motion);
  axis=normalize(projected+camera.up*.0001);
  radius=max(.75*pixel,.008+.015*q.z)*power;
  aspect=1.+q.x*1.8;
  opacity=1.-smoothstep(.43,1.,age);
  if(puff){
    if(part>0u&&distance(camera.at,a.xyz)>28.){o.at=camera.at-camera.forward;return o;}
    let f=f32(part);let phase=6.28*fract(f32(seed)*.618034)+f*2.4;
    center=a.xyz+d*(.039+t*(.4+.2*f))+t*vec3f(.63*cos(phase),.21+.29*sin(phase*3.),.63*sin(phase));
    radius=(.07+.024*f+t*.58)*select(1.,.7,metal);aspect=1.;
    let soft=b.w==1.25||wood;
    colour=select(select(vec3f(.76,.69,.59),vec3f(.54,.43,.29),soft),vec3f(.52,.54,.56),metal);
    opacity=(1.-age)*(1.-age)*select(.4,.18,metal);shape=6.;
  }else if(part==4u&&(b.w==1.||metal)&&power>.5&&t<.072){
    center=a.xyz+d*.017;
    radius=select(.215,.36,metal);aspect=1.;
    colour=vec3f(1.,.52,.14);
    let fade=1.-t/.072;
    opacity=fade*fade*select(.78,1.5,metal)*power;shape=5.;
  }else if(glass){
    colour=mix(vec3f(.25,.66,.83),vec3f(1.7,2.,2.2),q.x);
    opacity*=.83;shape=2.;
  }else if(wood){
    radius*=.66;aspect=2.+q.x*3.;
    colour=mix(paint.xyz,vec3f(.58,.32,.14),.21+.35*q.z);
  }else{colour*=.48+.75*q.z;}
  let visible=dot(center-camera.at,camera.forward);
  if(visible<.12||opacity<=0.){o.at=camera.at-camera.forward;return o;}
  radius=min(radius,.098*visible);
  opacity*=smoothstep(.12,.35,visible);
 }
 let right=cross(axis,-camera.forward);
 o.at=center+radius*(right*uv.x+axis*(uv.y*aspect));
 o.uv=uv;o.col=vec4f(colour,opacity);o.shape=shape;
 return o;
}
fn fragment(c:VertexOutput)->vec4f{
 if(c.shape<0.){
  // Outbreak shotFx's projected shutter and dual falloff. The tenth
  // power of the haze approximates its 46:4.7 filament in one exponential.
  let st=c.uv;
  let heat=smoothstep(0.,.81,st.x);
  let along=heat*(1.-smoothstep(.885,1.,st.x));
  let across=st.y*(1.43-.43*heat);
  let glow=exp2(-6.78*across*across);
  let v=glow*glow;let h=v*v*glow;
  let core=h*h;
  let fire=mix(c.col.xyz,vec3f(1.,.97,.81),.49*core+.29*heat);
  return vec4f((fire*core-c.col.xyz*(c.shape*glow))*(c.col.w*along),0.);
 }
 let r=dot(c.uv,c.uv);
 if(c.shape==5.){return vec4f(c.col.xyz*c.col.w*(exp(-5.*r)*.32+exp(-41.*r)),0.);}
 if(c.shape==6.){
  let fold=sin(7.*c.uv.x+sin(c.uv.y*8.))*cos(c.uv.y*6.-2.*c.uv.x);
  let a=c.col.w*pow(max(0.,1.-r),2.)*(.83+.17*fold);
  return vec4f(c.col.xyz*a,a);
 }
 var alpha=c.col.w;
 if(c.shape==3.){alpha*=pow(max(0.,1.-r),2.3);}
 else if(c.shape==2.){if(c.uv.x>.3-.7*c.uv.y){discard;}}
 else if(c.shape==1.){alpha*=1.-smoothstep(.12,1.,r);}
 else if(abs(c.uv.x)+.58*abs(c.uv.y)>1.){discard;}
 return vec4f(aerial(c.col.xyz,c.at)*alpha,alpha);
}
`;
