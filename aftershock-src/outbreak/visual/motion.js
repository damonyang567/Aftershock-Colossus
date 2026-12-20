import {advanceEntry,emerging} from '../emergence.js';
import {scaleOf} from '../combat/anatomy.js';
import {shapes} from '../combat/contactShapes.js';
// Last Ride Out's gait, arm carriage and impact timing adapted to the
// sixteen-joint Aftershock street rig. All state here is presentation only.
const clamp2=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const PI2=Math.PI;
var ease2 = (x) => x * x * (3 - 2 * x);
var ramp2 = (x, start, end) => ease2(clamp2((x - start) / (end - start)));
function manner(a) {
  const key = Math.round(a.build * 1e3) * 1024 + Math.round(a.style * 1e3);
  let seed = key;
  const trait = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  return {
    key,
    bad: trait() < 0.5 ? -1 : 1,
    limp: 0.15 + 0.85 * trait(),
    lead: trait() < 0.5 ? -1 : 1,
    guard: trait(),
    stride: trait(),
    carry: trait(),
    rest: trait(),
    tempo: 0.47 + 0.37 * trait(),
    crook: trait(),
    twist: trait(),
    hang: trait(),
    offset: trait() * 2 * PI2,
    spring: trait(),
    sweep: trait(),
    tension: trait(),
    pivot: trait(),
    focus: trait()
  };
}
function strideAt(g, a, pace, stride) {
  const speed = pace / a.scale;
  g.pace = pace;
  g.run = ramp2(speed, 1.94, 4.12);
  g.length = clamp2(0.703 + 0.199 * (speed - 1.7) + 0.123 * (stride - 0.5), 0.58, 1.68 + 0.12 * stride);
  g.stance = clamp2((0.763 + 0.063 * g.run) / g.length, 0.45, 1.29);
}
var drive = 0;
var seek = 1;
var guard = 2;
var deadWeight = 3;
var castOut = 4;
var clutch = 5;
var rake = 6;
var leadArm = [drive, seek, clutch, rake, deadWeight, drive, castOut, guard];
var otherArm = [rake, drive, castOut, guard, seek, drive, deadWeight, deadWeight];
var lift = [0.93, -1, -0.35, 0.1, -0.89, 1, -0.58, 0.84];
var shrug = [0.79, 0.37, -0.64, -0.86, -1, 0.09, 0.72, 1];
var lead = [0.68, 0.86, 0.62, -0.86, -0.44, 0.04, -0.29, 0.57];
function ramp3(t, from, to) {
  const u = clamp2((t - from) / (to - from));
  return u * u * (3 - 2 * u);
}
function search(q, m, speed, beat, open, blocked, walk, bank, step, run) {
  q.gather = q.reach = q.sink = q.arc = 0;
  if (!(speed > 0 && walk)) return;
  const release = 1 - ramp3(0.61 * q.attack + 0.39 * q.press, 0.24, 0.86);
  const free = walk * release * (1 - 0.87 * q.follow) * (1 - 0.67 * Math.abs(bank));
  if (!free) return;
  const seed = Math.imul(m.key, 2246822507) >>> 0;
  const cycle = beat / (2.8 * speed * (1.87 + 0.58 * m.rest + 0.47 * m.hang)) + seed / 4294967296;
  const count = Math.floor(cycle);
  const bits = Math.imul(seed ^ count + 1, 2654435761) >>> 0;
  const span = (bits & 255) / 255, high = (bits >>> 8 & 255) / 255;
  const intent = (bits >>> 16 & 255) / 255;
  const t = cycle - count;
  const offHand = leadArm[q.type] === deadWeight || otherArm[q.type] === guard;
  const habitual = offHand ? -m.lead : m.lead;
  const active = span < 0.21 && m.limp < 0.66 ? -habitual : habitual;
  const hand = active > 0 ? 1 : 0;
  const clear = (1 - blocked[hand]) * (1 - blocked[hand + 2]);
  const start = 6e-3 + 0.092 * (bits >>> 24) / 255;
  const breakAt = start + 0.341 + 0.158 * span;
  const load = ramp3(t, start, start + 0.171) * (1 - ramp3(t, start + 0.177, start + 0.391));
  const push = ramp3(t, start + 0.126, start + 0.358) * (1 - ramp3(t, breakAt, breakAt + 0.224));
  const send = ramp3(t, start + 0.185, start + 0.404) * (1 - ramp3(t, breakAt + 0.046, breakAt + 0.337));
  const fall = ramp3(t, breakAt, breakAt + 0.213) * (1 - ramp3(t, breakAt + 0.239, 0.998));
  const reach2 = (0.29 + 0.71 * ramp3(intent, 0.04, 0.58)) * (0.86 + 0.14 * m.focus);
  q.counter = clamp2(0.95 * m.guard + 0.72 * run + 0.49 * high - 0.83);
  const pull = free * open * (0.41 + 0.59 * clear);
  const drive2 = push * reach2, side3 = active * pull;
  q.searchSide = active;
  q.highArc = high;
  q.stretch = reach2;
  q.gather = free * load;
  q.reach = free * send;
  q.sink = free * fall;
  q.arc = free * push;
  const loadSide = m.bad * (0.84 * q.support - 0.16 * step);
  const limp = free * open * (0.42 + 0.58 * m.limp) * (1 - 0.76 * run) * loadSide;
  const rest2 = clamp2(1.83 * (m.rest - 0.43) + 0.45 * (m.hang - 0.5), 0.65 * m.crook - 1, 0.21 + 0.79 * m.crook);
  const straighten = free * open * (1 - 0.73 * push) * rest2;
  q.chest += 0.029 * limp;
  q.lean += 0.022 * limp;
  q.tilt -= 0.081 * m.bad * limp;
  q.chest -= 0.044 * straighten;
  q.lean -= 0.057 * straighten;
  q.tilt -= 0.087 * straighten * m.bad;
  q.hips += side3 * (0.016 * load - 0.019 * drive2 + 8e-3 * fall);
  q.yield += pull * (0.021 * push + 0.011 * fall - 9e-3 * load);
  q.turn += side3 * (0.067 * drive2 - 0.038 * load);
  q.roll += side3 * (0.035 * drive2 - 0.027 * fall);
  q.chest += pull * (0.031 * drive2 + 0.047 * fall - 0.034 * load);
  q.lean += pull * (0.039 * drive2 + 0.043 * fall - 0.058 * load);
  q.sway += side3 * (-0.026 * load + 0.033 * drive2 + 0.012 * fall);
  q.rotate += side3 * (0.144 * load - 0.282 * drive2 + 0.092 * fall);
  q.tilt += side3 * (0.092 * load + 0.079 * drive2 - 0.141 * fall);
  q.gaze += side3 * (-0.057 * load + 0.074 * drive2 + 0.093 * fall);
}
function bearing(q, m, walk, run, open, step, breath, bank, windup, side3, front3) {
  const id = q.type, k = m.lead;
  const weight = open * q.free * (walk + 0.53 * (1 - walk) * q.follow);
  q.hinge = 0;
  q.foldSide = id === 3 || id === 4 ? -k : k;
  if (!weight) return;
  const heel = k * step, load = clamp2(k * q.support, -1, 1);
  const stance = 0.5 + 0.5 * load;
  const press = 0.5 + 0.5 * heel;
  const size = lift[id], rise = shrug[id], reach2 = lead[id];
  const room2 = weight * (1 - 0.41 * side3);
  const give = weight * (1 - 0.29 * run);
  const settle = clamp2(m.limp * (m.bad * q.support));
  const riseAtHeel = size * (0.63 + 0.37 * stance) + (0.61 + 0.39 * m.spring) * (0.29 * press - 0.27 * settle);
  const carry = rise * (0.7 + 0.14 * press + 0.18 * breath + 0.27 * q.release) + (0.33 - 0.64 * m.hang) * load - 0.12 * heel - 0.16 * q.gather + 0.08 * q.sink;
  const cut = bank * (0.48 + 0.52 * m.pivot);
  const steer2 = cut * (0.53 + 0.47 * size);
  const up4 = give * (0.023 * riseAtHeel - 9e-3 * settle);
  q.yield -= up4;
  q.chest -= 0.78 * up4 + 5e-3 * give * (size * (stance - press) - settle);
  q.hips += room2 * (k * (0.024 * carry - 5e-3 * reach2) + 0.014 * q.support * (1 - run) - 0.012 * steer2);
  q.depth += give * (0.028 * riseAtHeel + 0.012 * reach2 * (press - 0.5));
  q.roll += room2 * k * (0.068 * carry - 0.046 * rise * load);
  q.turn += room2 * (k * (0.099 * reach2 + 0.072 * rise * heel) - 0.094 * steer2);
  q.sway += room2 * (-0.033 * k * carry + 0.014 * q.support * (1 - run) + 0.022 * steer2);
  q.tilt += room2 * (0.202 * k * carry - 0.091 * steer2);
  q.rotate += room2 * (-k * (0.218 * reach2 + 0.105 * rise * (load - heel)) + 0.146 * steer2 + 0.11 * windup);
  q.hinge = give * (-size * (0.151 + 0.046 * m.crook) + 0.055 * (press - stance) + 0.035 * settle + 0.047 * q.sink - 0.036 * q.gather - 0.048 * size * Math.abs(cut)) * (1 - 0.24 * front3);
}
const pi=Math.PI,sin=Math.sin,cos=Math.cos;
const unit=q=>Math.min(1,Math.max(0,q));
const smooth=q=>unit(q)*unit(q)*(3-2*unit(q));
// Frames are column major. The seam index can suppress fixed wardrobe
// options without allocating or uploading a new set of vertices.
function joint(m,j,x,y,z,yaw,lean,bank,scale,width=1,enabled=true){
 const c=cos(yaw),s=sin(yaw),a=cos(lean),b=sin(lean),d=cos(bank),e=sin(bank);
 const h=enabled?scale:0,r=h*width;
 m[j]=r*(d*c+e*b*s);m[j+1]=r*e*a;m[j+2]=r*(-d*s+e*b*c);m[j+3]=0;
 m[j+4]=h*(-e*c+d*b*s);m[j+5]=h*d*a;m[j+6]=h*(e*s+d*b*c);m[j+7]=0;
 m[j+8]=h*s*a;m[j+9]=-h*b;m[j+10]=h*c*a;m[j+11]=0;
 m[j+12]=x;m[j+13]=y;m[j+14]=z;m[j+15]=enabled?1:0;
}
const heels=new Float64Array(6);
function support(phase,n,run,amount){
 const step=phase-Math.floor(phase);
 const stance=.548-.21*run,reach=(1.423+.825*run)*amount;
 const t=unit((step-stance)/(1-stance));
 // Hermite end tangents match the velocity of a planted foot. Advance
 // through the swing while the heel rises and then the toe comes up.
 const z=reach*(step<stance?.5*stance-step:
  stance*(smooth(t)-.5)-(1-stance)*t*(1-t)*(1-2*t));
 const arc=Math.max(0,sin(pi*t)),push=sin(2*pi*t);
 const transfer=.27*smooth((step/stance-.73)*3.704)-.183*(1-smooth(step/stance*5));
 const angle=(step<stance?transfer:.27-.453*smooth(t)+.217*push+run*(.45*arc+.252*push))*amount;
 const h=.078*cos(angle)+Math.max(-.081*sin(angle),.198*sin(angle))+
  (.061+.142*run)*arc*arc*(1.29-.64*t)*amount;
 heels[n]=z;heels[n+1]=h;heels[n+2]=angle;
 return h+Math.sqrt(Math.max(0,.875*.875-z*z));
}

export const stride=208;
const blocked=[0,0,0,0];

// The emergency rig is drawn while the wardrobe streams. Aim each bone's
// longitudinal axis between two measured joints without stretching its girth.
function link(m,i,g,c,s,x,y,z,X,Y,Z,len,width=1){
 const r=g.scale,dx=(X-x)/len,dy=(Y-y)/len,dz=(Z-z)/len;
 const h=Math.sqrt(dy*dy+dz*dz)||1,d=Math.sqrt(dx*dx+h*h),a=dy/h,b=dz/h;
 const u=r*width*h/d,v=-r*width*dx/d;
 m[i]=u*c+v*b*s;m[i+1]=v*a;m[i+2]=-u*s+v*b*c;m[i+3]=0;
 m[i+4]=(dx*c+dz*s)*r;m[i+5]=dy*r;m[i+6]=(dz*c-dx*s)*r;m[i+7]=0;
 m[i+8]=s*a*r;m[i+9]=-b*r;m[i+10]=c*a*r;m[i+11]=0;
 m[i+12]=g.x+r*(c*x+s*z);m[i+13]=g.y+r*y;m[i+14]=g.z+r*(c*z-s*x);m[i+15]=1;
}
function groundedPose(m,j,g,parts,step,attack,kick,settle){
 const h=parts[0],hound=g.kind===5,spine=parts[hound?2:1];
 const y0=spine.y,z0=spine.z,low=unit((.96-y0)/.69);
 const c=cos(g.yaw),s=sin(g.yaw),r=g.scale;
 const movement=step*g.walk*(1-settle),bounce=.024*movement*movement;
 const rest=Math.max(0,g.dead-.74)*3;
 const y=y0+bounce-settle*(y0-.141)-rest,z=z0+.02*movement;
 const face=h.y+h.v*h.d*.5-.116+bounce+.022*attack-.025*kick;
 const hy=face-settle*(face-.138)-rest,hz=h.z+h.w*h.d*.5+.002+.04*attack;
 link(m,j,g,c,s,0,y,z,0,hy-.016,hz-.065,.565,hound?1.16:.98);
 joint(m,j+16,g.x+s*hz*r,g.y+hy*r,g.z+c*hz*r,g.yaw,-.08+.13*attack+.66*settle,.04*movement,r,hound?1.4:1.05);
 for(let n=0;n<2;n++){
  const side=n*2-1,k=j+32+n*48,a=j+128+n*32;
  const stride=movement*side,hip=.111*side,kx=side*(.133+.061*low);
  const ky=(hound?.345:.54-.385*low)+.049*stride-.077*settle-rest;
  const kz=hound?-.485+.127*stride:.095-(g.crawl?.507:.356)*low+.086*stride;
  const foot=side*.152,fy=.081+.079*Math.max(0,stride)-rest;
  const fz=(hound?-.288:g.crawl?-.024-.817*low:-.67)+.153*stride;
  link(m,k,g,c,s,hip,y,z,kx,ky,kz,-.442);
  link(m,k+16,g,c,s,kx,ky,kz,foot,fy,fz,-.428);
  joint(m,k+32,g.x+r*(c*foot+s*fz),g.y+r*fy,g.z+r*(c*fz-s*foot),g.yaw,0,0,r);
  const sx=.17*side,sy=.16*y+.84*hy,sz=.16*z+.84*(hz-.065);
  const px=(g.crawl?.286:.206)*side,py=Math.max(.088-rest,sy-.526)+.075*Math.max(0,-stride)+attack*.09;
  const pz=(hound?.209:g.crawl?hz+.086:.392)-.159*stride+.134*attack;
  const ex=side*(hound?.194:.276),ey=.53*sy+.47*py,ez=.53*sz+.47*pz-.105;
  link(m,a,g,c,s,sx,sy,sz,ex,ey,ez,-.313);
  link(m,a+16,g,c,s,ex,ey,ez,px,py,pz,-.393);
 }
}

export function actorState(e){
 const seed=Math.imul(e.id|0,2654435761)>>>0;
 const g={x:e.x,y:e.y,z:e.z,yaw:e.yaw+pi,kind:e.kind??0,scale:scaleOf(e),
  build:e.kind===1?.14:e.kind===2?1:(seed&255)/255,style:(seed>>>8&1023)/1023,
  cycle:(seed>>>18)/16384,walk:1,dead:0,age:0,shownAt:null,sampleAt:null,catchUp:false,lastHit:-100,lastAttack:-100,
  pose:{type:seed>>>25&7},face:seed>>>30};
 // Build, face and outfit stay with this actor through the last frame
 // of its fall. Keep their linear colours and manner with the rig.
 g.profile=manner(g);
 g.palette=new Float32Array(12);
 dye(g.palette,0,g.kind===1?0xffb64c:g.kind===2?0xa13927:g.kind===4?0x688746:g.kind===5?0x372826:g.kind===6?0xf6bb32:coats[g.pose.type]);
 dye(g.palette,4,g.kind===2?0x554b4b:pants[g.face]);
 dye(g.palette,8,[0xb7ada4,0xc2b4a9,0x978376,0xb09f91][g.face]);
 return g;
}
function dye(m,i,hex){
 m[i]=((hex>>>16)/255)**2.16;
 m[i+1]=((hex>>>8&255)/255)**2.16;
 m[i+2]=((hex&255)/255)**2.16;
}
const coats=[0x5b867d,0x6e6662,0x354d70,0x824234,0xa89e89,0x617375,0x474048,0x615b45];
const pants=[0x393844,0x4b4444,0x47535f,0x534a37];
// Keep interpolation, gait and impact times current even while the scanned
// cast is available. The procedural joints are only used as a fallback.
export function advanceActor(g,e,now,dt,crew){
 const p=g.profile;
 const age=g.age+=dt;
 if(e){
  // Keep the last live species and posture through a delayed splash.
  if(e.kind!=null){
   g.action=e.action;g.windup=e.windup;g.crawl=e.crawl;g.actionAt=e.actionAt;
  }
  // The authoritative steps are 20 Hz. Smooth visual motion only, with
  // no extrapolation across a corner or a collapsed floor.
  const dx=e.x-g.x,dz=e.z-g.z,dy=e.y-g.y;
  const speed=Math.max(0,e.speed||0);
  // Spend each sample over its remaining time. Restarting an ease every
  // tick makes a steady walker visibly accelerate every third frame at 60 fps.
  // Bound the delay on a late packet and snap discontinuous corrections.
  const gap=Math.min(.1,now-(g.shownAt??now));
  const step=e.centered||gap<=dt+1e-8||dx*dx+dz*dz+dy*dy>2.25?1:dt/gap;
  // Guests can receive two ticks together. Cover more distance at the
  // front of that interval so a fast target stays close to its hitbox.
  if(g.sampleAt!==now){g.catchUp=now-(g.sampleAt??now)>.075;g.sampleAt=now;}
  const r=g.catchUp?1-(1-step)*(1-step)*(1-.25*step):step;
  g.shownAt=step===1?now:now-gap+dt;
  // Snap to the first unsupported height when a runner loses the floor.
  // Subsequent airborne samples still interpolate over their display interval.
  const drop=e.falling===1&&!g.airborne;
  g.airborne=!!e.falling;
  g.x+=dx*r;g.y+=dy*(drop||e.falling===2?1:r);g.z+=dz*r;
  const yaw=e.yaw+pi-g.yaw;
  g.yaw+=Math.atan2(sin(yaw),cos(yaw))*(1-Math.exp(-dt*18));
  strideAt(g,g,speed,p.stride);
  const travel=Math.min(.48,Math.sqrt(dx*dx+dz*dz)*r/g.scale);
  const hitch=.158*p.limp*p.bad*sin(g.cycle*2*pi)*(1-.61*g.run);
  g.cycle+=travel*(1+hitch)/(2*g.length);
  const moving=unit(travel/(dt*.55+.000001));
  g.walk+=(moving-g.walk)*(1-Math.exp(-dt*(moving?13:8)));
  // Replicated timestamps are float32, but the clock is frame * .05.
  // Allow the current tick to round up without accepting the next one.
  const through=Math.max(now,Math.fround(now));
  if(e.hitAt>0&&e.hitAt<=through&&e.hitAt!==g.hitAt){g.hitAt=e.hitAt;g.lastHit=age-Math.max(0,now-e.hitAt);}
  if(e.attackAt>0&&e.attackAt<=through&&e.attackAt!==g.attackAt){g.attackAt=e.attackAt;g.lastAttack=age-Math.max(0,now-e.attackAt);}
  g.wound=1-unit(e.hp/(e.maxHp||e.hp||1));
 }else{
  if(!g.dead)g.lastHit=age;
  g.dead+=dt;
 }
 if(g.excavation||emerging(e))advanceEntry(g,e,now,dt,crew);
}
export function poseActor(m,j,g,e,now,dt){
 advanceActor(g,e,now,dt);
 poseFallback(m,j,g,e,now);
}
const pulled=new Float32Array(192);
function reach(m,j,g,c,s,a,b,length){
 link(m,j,g,c,s,a.x,a.y,a.z,b.x,b.y,b.z,length);
}
function excavationPose(m,j,g,q,width,kick){
 const co=cos(g.yaw),si=sin(g.yaw),s=g.scale;
 const b=q.blend,h=q.head;
 if(!b)return;
 const headY=h.y-.086-.026*kick;
 const headZ=h.z-.054-.044*kick;
 link(pulled,0,g,co,si,q.hip.x,q.hip.y,q.hip.z,h.x,headY,headZ,.64,width);
 joint(pulled,16,g.x+s*(co*h.x+si*headZ),g.y+s*headY,g.z+s*(co*headZ-si*h.x),
  g.yaw,q.gaze-.34*kick,q.tilt*1.4,s,g.kind===5?1.38:1.06);
 for(let i=0;i<2;i++){
  const a=q.sides[i],k=32+48*i,l=128+32*i,f=a.heel;
  reach(pulled,k,g,co,si,a.hip,a.knee,-.438);
  reach(pulled,k+16,g,co,si,a.knee,f,-.438);
  joint(pulled,k+32,g.x+s*(co*f.x+si*f.z),g.y+s*f.y,g.z+s*(co*f.z-si*f.x),
    g.yaw+.065*(2*i-1),.31*(1-smooth((q.time-.6)/.34)),0,s);
  // Sew the sleeve into the actual tilted shirt. Locking the socket
  // to the unflinched skeleton left a gap when one shoulder heaved.
  const side=(2*i-1)*.181;
  const dx=pulled[0]*side+pulled[4]*.478;
  const dy=pulled[1]*side+pulled[5]*.478;
  const dz=pulled[2]*side+pulled[6]*.478;
  const sx=q.hip.x+(co*dx-si*dz)/s,sy=q.hip.y+dy/s,sz=q.hip.z+(si*dx+co*dz)/s;
  link(pulled,l,g,co,si,sx,sy,sz,a.elbow.x,a.elbow.y,a.elbow.z,-.307);
  reach(pulled,l+16,g,co,si,a.elbow,a.palm,-.393);
 }
 if(b===1)m.set(pulled,j);
 else for(let i=0;i<192;i++)m[j+i]+=(pulled[i]-m[j+i])*b;
 // Affine transforms have an unused bottom row. Pass the clipping plane
 // alongside the actor, never in global state shared between decks.
 m[j+3]=g.y+1024;
}

export function poseFallback(m,j,g,e,now,display){
 const age=g.age,phase=g.cycle*2*pi;
 const impact=age-g.lastHit,brace=.5+.5*cos(phase),peak=.061+.018*brace+.008*g.build;
 const close=g.fallActor?.knife;
 const kick=close?0:smooth(impact<peak?impact/peak:1-(impact-peak)/(.137+.032*brace))*(.71+.25*brace);
 const water=e?.falling===2?1:0;
 const swipe=(age-g.lastAttack)*.105/(g.kind===2?.46:.24);
 const attack=smooth(swipe/.105)*(1-smooth((swipe-.105)/.34));
 m.set(g.palette,j+192);
 m[j+195]=close?g.fallActor.hurt*6:kick;m[j+199]=g.wound||0;m[j+203]=g.kind;
 m[j+204]=g.face;m[j+205]=g.style;m[j+206]=attack;m[j+207]=water?(g.waterAge||0)+.15:g.dead;
 if(display){m.set(display,j);return;}
 const p=g.profile,q=g.pose,run=g.run||0,walk=g.walk,step=sin(phase),air=e?.falling===1?1:0;
 const follow=smooth((swipe-.10)/.17)*(1-smooth((swipe-.27)/.29));
 const fall=unit(g.dead/.51),settle=smooth(fall);
 const breath=sin(age*2.2+p.offset),width=.885+.236*g.build+(g.kind===2?.135:g.kind===4?g.action===1?.41:.31:g.kind===6?.089:0);
 const parts=shapes(g,now);
 if(g.crawl||g.kind===3||g.kind===5){
  groundedPose(m,j,g,parts,step,attack,kick,settle);
  if(g.excavation)excavationPose(m,j,g,g.excavation,g.kind===5?1.16:.98,kick);
  return;
 }
 q.follow=follow;q.attack=attack;q.press=attack;q.support=cos(phase);q.free=1-settle;
 q.release=q.sway=q.gaze=q.chest=q.hips=q.yield=q.turn=q.roll=q.rotate=q.tilt=q.lean=q.depth=0;
 search(q,p,g.pace,phase,1,blocked,walk,0,step,run);
 bearing(q,p,walk,run,1,step,breath,0,attack,0,0);
 const size=g.scale,angle=g.yaw,co=cos(angle),si=sin(angle);
 const left=support(g.cycle,0,run,walk),right=support(g.cycle+.5,3,run,walk);
 const sway=(q.sway+q.hips+(.024+.013*p.limp)*step*walk)*size;
 const height=Math.min(left,right,.929-.029*run-(.014+.015*run)*cos(2*phase)*walk)+q.chest-.026*attack-.1*sin(pi*fall);
 const tilt=.126+.067*p.hang+.088*run+.19*attack+.054*follow+q.lean-.363*kick-.16*settle+.23*air+.63*water;
 const bank=.041*step*walk+q.tilt-.075*p.bad*follow+.12*p.lead*kick;
 const twist=angle+q.rotate+(.139+.134*p.twist+.15*run)*step*walk*(1-.68*attack)-p.lead*(.305*attack-.327*follow);
 // Counterbalance the reach at the hips. The arms still swing from
 // the shoulders and the feet stay planted through the weight shift.
 const grounded=(1-air)*(1-water)*(1-kick)*(1-settle);
 const brow=parts[0],forward=brow.z+brow.w*brow.d*.5-.003;
 const fit=(1-air)*(1-water)*(1-.37*kick)*(1-settle);
 const lean=tilt*(1-.46*grounded)+fit*(Math.atan2(forward,.64)-.1),back=.055*grounded*sin(lean);
 const x=g.x+co*sway-si*back*size,y=g.y+height*size,z=g.z-si*sway-co*back*size;
 joint(m,j,x,y,z,twist,lean,bank*(1-.68*grounded*walk),size,width);
 const headY=.64+.003*breath;
 // Follow the same forward reach and head elevation as the shot profile.
 // Adjust the collar with the head, leaving limbs attached while leaning.
 const tx=g.x+co*sway*.42+si*size*forward;
 const ty=g.y+size*(brow.y+brow.v*brow.d*.5-.115+.012*breath+.018*step*walk);
 const tz=g.z-si*sway*.42+co*size*forward;
 m[j+4]+=fit*((tx-x-.015*m[j+8])/headY-m[j+4]);
 m[j+5]+=fit*((ty-y-.015*m[j+9])/headY-m[j+5]);
 m[j+6]+=fit*((tz-z-.015*m[j+10])/headY-m[j+6]);
 const hx=x+m[j+4]*headY+.015*m[j+8],hy=y+m[j+5]*headY+.015*m[j+9],hz=z+m[j+6]*headY+.015*m[j+10];
 const roll=(g.style-.55)*.39+step*.048*walk+q.gaze+.21*p.bad*kick;
 const pitch=.064+.051*step*walk-.16*attack-.14*run-.48*kick+.138*follow;
 joint(m,j+16,hx,hy,hz,angle+.044*cos(phase)*walk+q.gaze,pitch,roll,size,1.06);
 for(let side=0;side<2;side++){
  const h=2*side-1,k=j+(2+3*side)*16;
  const hip=h*.087*size*width,rx=x+co*hip,rz=z-si*hip;
  const u=heels[side*3]+back,v=heels[side*3+1]-height,across=-.5*sway/size;
  const d=Math.sqrt(u*u+v*v);
  const bend=Math.sqrt(Math.max(0,.438*.438-.25*d*d-across*across))/Math.max(.01,d);
  const kneeZ=.5*u-v*bend,kneeY=.5*v+u*bend;
  const roll=Math.asin(Math.max(-1,Math.min(1,across/.438)));
  joint(m,k,rx,y,rz,angle,Math.atan2(-kneeZ,-kneeY),roll,size);
  joint(m,k+16,rx+size*(si*kneeZ+co*across),y+size*kneeY,rz+size*(co*kneeZ-si*across),angle,Math.atan2(kneeZ-u,kneeY-v),roll,size);
  joint(m,k+32,rx+size*si*u-co*sway,y+size*v,rz+size*co*u+si*sway,angle+.055*h,heels[side*3+2],0,size);
  const a=j+(8+2*side)*16;
  const ax=x+m[j]*.197*h+m[j+4]*.479,ay=y+m[j+1]*.197*h+m[j+5]*.479;
  const az=z+m[j+2]*.197*h+m[j+6]*.479;
  const leading=h===p.lead,grip=leading?attack:attack*.55;
  const seek=q.searchSide===h?q.reach:0;
  const low=(leading?leadArm:otherArm)[q.type]===deadWeight;
  const swing=-h*cos(phase-.24)*walk;
  const neutral=(low?-.15:leading?-1.03:-.59)+(.24+.43*run)*swing+.14*breath+q.hinge-.43*seek;
  const upper=neutral+(-1.87-neutral)*grip+.41*follow+.38*kick+.38*settle-(1.47+.31*h*sin(age*9))*air-water*.52;
  const flare=h*(.16+.15*p.sweep+.14*follow+.32*settle+.75*air+.64*water);
  const yaw=twist+h*(.093+.23*grip-.5*follow);
  joint(m,a,ax,ay,az,yaw,upper,flare,size);
  const fore=upper-(.295+.39*p.crook+.42*run+.26*follow)*(1-.84*grip);
  joint(m,a+16,ax-m[a+4]*.307,ay-m[a+5]*.307,az-m[a+6]*.307,yaw,fore,-h*(.073+.17*grip),size);
 }
 if(g.excavation){excavationPose(m,j,g,g.excavation,width,kick);return;}
 if(g.dead){
  // Donor collapse curve, with the foot of the fall on the last known
  // surface. Only the cosmetic rig moves after the authority removes it.
  const rebound=sin(unit((g.dead-.51)/.17)*pi);
  const pitch=-(1.51*(.28*fall+.72*fall*fall)-.068*rebound);
  const c=cos(pitch),s=sin(pitch),slide=.31*(1-Math.exp(-6*g.dead));
  const lift=.126*fall*fall-.16*sin(pi*fall)+.032*rebound-Math.max(0,g.dead-.74)*3;
  for(let k=j;k<j+192;k+=4){
   const position=(k-j)%16===12;
   const X=m[k]-(position?g.x:0),Y=m[k+1]-(position?g.y:0),Z=m[k+2]-(position?g.z:0);
   const f=X*si+Z*co,delta=f*(c-1)+Y*s-(position?slide:0);
   m[k]+=si*delta;m[k+1]=Y*c-f*s+(position?g.y+lift:0);m[k+2]+=co*delta;
  }
 }
}
