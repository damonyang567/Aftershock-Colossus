import {signals,signalY,signalZ} from './first/avenue.js';
import {roundMap} from './games/rounds.js';
import {muzzle} from './launcher.js';
import {workBeam,torchInHand,pilotY} from './vector.js';
import {xr} from './games/headset.js';
import {attachPose} from './games/limpet.js';
import {hull,onWing,glide,throttle,flightTime} from './games/airlane.js';
import {ledge,gateHalf,finish} from './games/dive.js';
import {outlets} from './games/bell.js';
import {poses} from './stage.js';
import {fuelFlash,droplet,liquid} from './games/vapour.js';
import {sparkDraw} from './solid/emberRows.js';
import {state as s} from './state.js';
import {fines} from './solid/matter.js';
import {lens} from './eye.js';
import {airStep,disturb} from './air.js';
import {emitting} from './indirect.js';
import {buffers as lightBank} from './weather.js';
import {hear,ambience,slide} from './audio.js';
import {quiet} from './recordings.js';
import {rockets,smoked,leading} from './games/ownShot.js';
import {mouth} from './launcher.js';
import {send} from './send.js';
import {standby,aside,citySpan} from './standby.js';
export const schema={count:"u32"};
export const local=true;
export const pointerEvents="none";
export const vertexCount=6;
export const instances="bursts_count";
export const pipeline={topology:"triangle-strip",depthWriteEnabled:false,blend:{
 color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},
 alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}
}};
// Keep the canonical draw rows at the start of the buffer for local
// consumers and small draws. For a crowded scene send two words per
// instance, its birth record and its current age, in that same order.
// The 11,000 draw budget excludes late field and charge overlays.
// Keep storage for up to 18 charges and three full 121-row fields.
const limit=11000,manifest=(limit+400)*16,capacity=2*(limit-400);
const firstRecord=Math.ceil((manifest+4+capacity)/16);
const items=unlisted(new Float32Array((firstRecord+capacity)*16)),flashes=new Float32Array(4*(64+3*128+4));
// The first display has to say that no birth record is listed.
function unlisted(rows){rows[manifest]=-1;return rows;}
const flecks=new Float32Array(0);
function show(first,n){send(flecks,items,first,n);}
export const buffers={flecks,flashes};
export const textures={vaporCorners:{format:'rgba32float',size:[64,64,1]},burstStops:{format:'rgba16float',size:[64,64,2]}};
// Shared by smoke and fire across all scales. Keep the four original
// floating point hashes together. No prefiltered noise.
// Build once for the current display. The texture has a fixed size
// across lens and resolution changes. Material and motion clocks do
// not participate in the immutable lattice.
let vaporEpoch=-1;
function prepareVapor(){
 if(!s.curtain.open||vaporEpoch===s.flashReset&&passes[0].ran!==false)return 0;
 vaporEpoch=s.flashReset;return 4096;
}
// Only the shadow origin, ray start and published light field affect
// burstPath. Colour, power and the viewer can change between traces.
// Refresh both sides of the texture swap on actual draw requests.
const shadowInputs=new Float32Array(8),shadowCopies=new Uint8Array(2);
let shadowCount=0,shadowDistrict=0,shadowHeight=0;
function traceFirelight(){
 const count=flashes[68];
 if(!count){shadowCount=0;return 0;}
 const field=lightBank.cityFxWeather;
 const dirty=!passes[1].ran||count!==shadowCount||emitting()||
  field[17]!==shadowDistrict||field[3]!==shadowHeight;
 shadowDistrict=field[17];shadowHeight=field[3];shadowCount=count;
 let layers=0;
 for(let j=0;j<count;j++){
  const i=flashes[69+j]*4,k=j*4;
  const x=flashes[i],y=flashes[i>=1792?i+5:i+1],z=flashes[i+2],radius=flashes[i+6];
  if(dirty||shadowInputs[k]!==x||shadowInputs[k+1]!==y||shadowInputs[k+2]!==z||shadowInputs[k+3]!==radius){
   shadowInputs[k]=x;shadowInputs[k+1]=y;shadowInputs[k+2]=z;shadowInputs[k+3]=radius;
   shadowCopies[j]=2;
  }
  // A growing impact in layer zero often shares the atlas with a
  // stationary fire in layer one. Only dispatch the required prefix.
  if(shadowCopies[j]){shadowCopies[j]--;layers=j+1;}
 }
 return 4096*layers;
}
export const passes=[
 {label:'Corner values for smoke',shader:'stampVapor',ahead:true,target:'vaporCorners',count:prepareVapor},
 {label:'Light leaving a fireball',shader:'burstPath',ahead:true,target:'burstStops',count:traceFirelight}];
const fx=standby(citySpan(spawn({bursts:{count:0},at:[aside,0,15,0],size:[352,184,380]})),t=>t.bursts.count);
// Advance the exact emission sequence when a saturated pool
// rejects the rest of a spray, including the rejected draws.
let state=48195;
function r(){state=(Math.imul(state,1664525)+1013904223)|0;return (state>>>0)/4294967296;}
function skip(n){
 let a=1664525,b=1013904223;
 for(;n;n>>>=1){
  if(n&1)state=(Math.imul(state,a)+b)|0;
  b=Math.imul(b,a+1);a=Math.imul(a,a);
 }
}
const hot=typeof sparkDraw==="function"?sparkDraw(ignited,index=>append(index,hot.rows)):null;
const parts=hot?.parts||new Float64Array((limit-400)*14),lights=[],rings=[];
let nearClock=0,localPulse=false;
const contactAxis=new Float64Array(9);
let clock=0,reset=-1,cut=0,hiss=0,carry=0;
// A pulse may keep running on the local clock even when the solver
// has not handed over its next frame. Only reuse an unchanging prefix
// after the last one has ended, including remote nozzle handovers.
let held=-1,watch=0,live=0;
const record=hot?.record||new Uint32Array(limit-400);
// A birth gets one GPU slot for its entire life. Skip older live slots
// when the write head wraps. Records moved by expiry keep their slot.
// At most half the ring can be occupied, even during a simultaneous
// collapse, so a run of new entries always fits.
const occupied=hot?.occupied||new Uint8Array(capacity);
let tail=0,begin=0;
function append(t,rows=items){
 while(occupied[tail]){
  tail++;
  if(tail===capacity)flushBirths();
 }
 const id=firstRecord+tail;
 occupied[tail++]=1;
 for(let j=0;j<13;j++)items[id*16+j]=rows[t+j];
 if(tail===capacity)flushBirths();
 return id;
}
function flushBirths(){
 if(begin<tail)show((firstRecord+begin)*16,(tail-begin)*16);
 if(tail===capacity)tail=0;
 begin=tail;
}
// A charge hands over to the moving exhaust once the tail clears
// the barrel. The projectile seed stays exact even above 24 bits.
function ignited(seed){
 for(const b of rockets(s)){
  if(b.kind===0&&b.seed===seed&&b.age>=2)return true;
 }
 return false;
}
function spawnFx(k,x,y,z,dx,dy,dz,size,life,w=1,lag=0,h=0){
 if(live>=limit-400)return;
 held=-1;if(localPulse||k===17)watch++;
 // Keep birth time, life and opacity at full precision. Only convert
 // to the draw buffer's float precision after visibility is known.
 record[live]=0;
 const a=parts,j=14*live++;
 a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=size;
 a[j+4]=dx;a[j+5]=dy;a[j+6]=dz;a[j+7]=(localPulse?nearClock:clock)+lag;
 a[j+8]=life;a[j+9]=w;a[j+10]=r()*6.28;a[j+11]=k;a[j+12]=h;a[j+13]=+localPulse;
}
// Newest first at draw time. Reuse expired entries and overwrite the
// oldest when a whole street ignites in one solver tick.
let lightEnd=0,lightCount=0;
function flash(x,y,z,range,power,life,cold=false){
 const l=lights[lightEnd]||(lights[lightEnd]={});
 l.x=x;l.y=y;l.z=z;l.range=range;l.power=power;l.life=life;l.cold=cold;
 l.localPulse=localPulse;l.born=localPulse?nearClock:clock;
 lightEnd=(lightEnd+1)%18;if(lightCount<18)lightCount++;
}
// Pair only overlapping births in the same solver delivery. No existing
// draw record moves, and every original spark, light, air source and
// random draw survives. Hash collisions simply miss a possible pair.
const neighbors=new Uint16Array(512);
function joinBurn(k,x,y,z,reach){
 const cell=k*256+((Math.floor(x*1.5)*73^Math.floor(y*1.5)*151^Math.floor(z*1.5)*199)&255);
 const i=neighbors[cell]-1,j=live-1;
 neighbors[cell]=live;
 if(i<0)return;
 const a=parts,u=i*14,v=j*14,dx=a[u]-x,dy=a[u+1]-y,dz=a[u+2]-z;
 const r=Math.min(a[u+3],a[v+3])*reach;
 if(dx*dx+dy*dy+dz*dz>r*r)return;
 // Stay on real fuel. Widen the mean area for the two rising centres.
 // A flame contracts as it rises, while smoke already spreads out.
 a[u+3]=Math.sqrt((k===0?.635:.56)*(a[u+3]*a[u+3]+a[v+3]*a[v+3]));
 a[u+8]=(a[u+8]+a[v+8])*.5;
 a[u+12]=-1;
 neighbors[cell]=0;live--;
}
const beamLife=.16;
function spray(x,y,z,amount,power,size,kind,m=0){
 for(let i=0;i<amount;i++){
  if(live>=limit-400){skip(7*(Math.ceil(amount)-i));return;}
  const a=r()*6.283,u=r()*2-1,q=Math.sqrt(1-u*u),f=power*(.27+.83*r());
  spawnFx(kind,x,y,z,Math.sin(a)*f*q,(kind===4?Math.abs(u):u+.28)*f,Math.cos(a)*f*q,
    size*(.42+.9*r()),.36+r()*(kind===4?1.05:.8),r(),r()*.083,m);
 }
}
function plume(x,y,z,n,p,dark){
 for(let i=0;i<n;i++){
  if(live>=limit-400){skip(7*(Math.ceil(n)-i));return;}
  const a=r()*6.283,v=r()*p;
  spawnFx(1,x+Math.cos(a)*v*.28,y+(r()-.35)*p*.74,z+Math.sin(a)*v*.28,
   Math.cos(a)*v*.97+.23,.2+r()*p*.98,Math.sin(a)*v*.99,p*(.27+r()*.73),.82+r()*(dark?2.62:1.48),dark?.416:.24,r()*.38,dark?1:0);
 }
}
const arriving=[];
let recoil=0;
function shock(level,d,speed){
 // Accumulate energy, not peak angles. Several simultaneous contacts
 // under one slab do not shake the observer as many times as there are
 // surface samples. Ground and air disturbances arrive at different times.
 if(!(level>=.000026)||!Number.isFinite(level+d)||arriving.length>512)return;
 arriving.push({at:clock+d/speed,energy:level*level});
}
function effect(e){
 if(e.k===37){slide(e.m);return;}
 const {x,y,z,k,dx,dy,dz,p,m}=e;
 if(k!==16)disturb(e);
 if(k===23||k===24)return;
 const a=lens.at,d=Math.hypot(x-a.x,y-a.y,z-a.z);
 if(k===49){
  shock(.013*p,d,343);
 }else if(k===48){
  if(d>82)return;
  if(!me?.reduceFlashing)flash(x,y,z,3.79,2.4*p,.146,true);
  for(let j=0;j<(d<28?13:4);j++){
   const u=r()*6.283,v=1.43+r()*4.2;
   spawnFx(2,x,y,z,Math.cos(u)*v,-1.45+r()*5.8,Math.sin(u)*v,.009+.016*r(),.14+.33*r(),.722*p,.021*r());
  }
 }else if(k===47){
  if(m===2||m===4){
   const strike=m===4;
   const level=me?.reduceFlashing?.18:1;
   flash(x,y,z,strike?2.7:1.12,(strike?1.64:.86)*level,.09);
   for(let j=0;j<(strike?17:5);j++){
    const t=r()*2+.46;
    spawnFx(2,x,y,z,dx*t+r()*3-1.5,dy*t+.28+r()*1.88,dz*t+r()*3-1.5,.009+.014*r(),.081+r()*.141,.87,.02*r());
   }
  }
 }else if(k===46){
  if(m===3){
   // Each trail starts at the moving wheel/rail contact. The metal
   // leaves with the wheel's speed and loses it to the air.
   for(let j=0;j<8;j++)spawnFx(2,x+r()*.08,y+.024,z+r()*.044,
     -1.6-r()*7.13,r()*2.56,.2+(r()-.5)*3,.018+.023*r(),.115+.346*r(),p,r()*.044);
   if(p>.44)flash(x,y+.081,z,1.18,p*.51,.063);
  }else if(m===2||m===4){
   for(const i of [-1,1])for(let j=0;j<11;j++)spawnFx(1,x+r()*.64,y,z+i*1.38,1.61,.81+r()*.82,i*(1.85+r()*2.26),
    .18+.24*r(),.39+.31*r(),.39,r()*.25,1);
  }else shock(.012,d,860);
 }else if(k>=43&&k<=45){
  fuelFlash(e,r,spawnFx,flash,spray,shock,d);
 }else if(k===42){
  // The ventral motors light above the road. The impinging plume
  // becomes a low sheet of spray and dust that stays on the street.
  flash(x,y+.04,z,6.18,3.77,.26);
  shock(.043/(1+d*.115),d,343);
  for(let i=0;i<54;i++){
   const side=i&1?1:-1,u=side*(1.61+9.48*r()),v=7.26*r()-4.81;
   const l=i%4===0;
   spawnFx(l?20:16,x+side*.76,y*.43,z+.34+(r()-.5)*2.2,u,.47+2.2*r(),v,
    l?.014:.45+r()*.78,l?.21+r()*.27:.53+r()*.79,l?1:.41,r()*.096,l?1.23:0);
  }
 }else if(k===38){
  shock(.027*p/(1+d*.084),d,346);
  plume(x,y,z,Math.round(6+8*p),.63+.63*p,false);
  // The strike throws paint and hot filings along the bearing face.
  for(let j=0;j<9+p*16;j++){
   const u=(r()-.5)*14,v=(r()-.5)*13,w=(r()-.5)*14;
   const n=dx*u+dy*v+dz*w-(1+r()*2.68);
   spawnFx(2,x+dx*.053,y+dy*.053,z+dz*.053,u-dx*n,v-dy*n,w-dz*n,.011+r()*.018,.136+r()*.25,.88,r()*.06);
  }
 }else if(k===33){
  shock(.021*p/(1+d*.052),d,346);
  flash(x,y,z,4.71,2.9,.26);
  for(let j=0;j<68;j++){
   const u=r()*8-4;
   spawnFx(2,x+u,y+r()*2-1,z,(r()-.5)*7,r()*8,3*dz+(r()-.5)*9,.021+r()*.032,.187+r()*.64,.93,r()*.123);
  }
  plume(x,y,z,4,.7,false);
 }else if(k===34){
  flash(x,y-.46,z,6.41,2.17,.47,true);
 }else if(k===35){
  flash(x,y,z,3.88,2.61,.31);
  for(let j=0;j<57;j++){
   const theta=r()*6.283,u=r()*5,v=.3+r()*2,jitter=r()*.55;
   spawnFx(2,x+Math.cos(theta)*.61,y+.41-r(),z+Math.sin(theta)*.61,Math.cos(theta)*u,v*1.63,Math.sin(theta)*u,.013+jitter*.063,.147+r()*.53,1,r()*.064);
  }
 }else if(k===29){
  // Air horn and the first cough from the diesel stack.
  for(let j=0;j<6;j++)spawnFx(1,x-3.65,y+2.5,z,.63,.95+r(),.28,
   .411+r()*.59,.77+r()*.66,.258,j*.053,1);
 }else if(k===30||k===31){
  const crash=k===31;
  shock((crash?.053:.022)*p/(1+d*.067),d,1120);
  spray(x,y,z,crash?92:36,crash?13.61:8.7,.029,2);
  spray(x,y,z,crash?29:17,8,.071,3,11);
  plume(x,y,z,crash?11:5,p*.64,false);
  flash(x,y,z,3.12,1.24,.14);
 }else if(k===32){
  for(let j=0;j<10;j++)spawnFx(2,x+r()*.51,y,z+r()*.18,(r()-.7)*6,.22+r()*6.9,(r()-.5)*9,.035,.184+r()*.49,1,r()*.083);
 }else if(k===26){
  flash(x,y+.61,z,2.62+p,1.88,.34,true);
  for(let j=0;j<29;j++){
   const phi=r()*6.283,rad=r()*p*.85;
   spawnFx(12,x+Math.cos(phi)*rad,y+(r()-.3)*p*.58,z+Math.sin(phi)*rad,
    (r()-.5)*1.41,1.43+r()*2.43,(r()-.5)*1.41,.013+r()*.022,.24+.25*r(),1,r()*.219);
  }
 }else if(k===27){
  flash(x,y,z,5.17,2.4,.26,true);
  shock(.0136*p/(1+d*.084),d,343);
  for(let j=0;j<26;j++){
   const h=p*(.66+r()*2.21);
   spawnFx(12,x+(r()-.5)*1.46,y+(r()-.5)*1.21,z+(r()-.5)*1.46,
    dx*h*5,dy*h*5+r(),dz*h*5,.026,.12+r()*.176);
  }
 }else if(k===28){
  shock(.049/(1+d*.06),d,343);
  spray(x,y,z,81,11.63,.038,2);
  spray(x,y,z,28,15.3,.035,12);
  flash(x,y,z,6,4,.22);
 }else if(k===25){
  // A scale-aware surface scrape. Distribute dust along the sweep
  // instead of expelling demolition chunks at the cursor.
  const steps=Math.min(55,Math.ceil(7+Math.hypot(dx,dy,dz)*232)),v=Math.sqrt(9.81*p);
  for(let j=0;j<steps;j++){
   const a=r()*6.283,u=r(),q=p*(.24+.75*r()),vx=Math.sin(a),vz=Math.cos(a);
   const px=x+dx*u+vx*q,py=y+dy*u+.002,pz=z+dz*u+vz*q;
   const speed=v*(.15+.66*r());
   spawnFx(3,px,py,pz,vx*speed,v*(.2+.67*r()),vz*speed,p*(.013+.028*r()),.068+.086*r(),.85,r()*.023,m);
   if(j%4===0)spawnFx(1,px,py,pz,vx*.08,.013+r()*.047,vz*.09,p*.441,.095+r()*.125,.128);
  }
 }else if(k===15){
  if(!s.playing&&e.owner===s.owner&&smoked(e))return;
  // One strip spans every millimetre the nozzle travelled. The pale
  // core diffuses into convecting smoke, with no glowing dots left
  // hanging behind the rocket when several steps arrive together.
  const steps=Math.max(1,Math.ceil(p/.234)),burn=Math.min(1,m*.19);
  const fade=Math.min(1,.21+d*.102);
  const phase=(e.seed&65535)*.0017;
  const start=e.remote?.538:.317;
  if(p>.001&&m>1){
   spawnFx(19,x-start*dx,y-start*dy,z-start*dz,-p*dx,-p*dy,-p*dz,
    .061+.031*burn,.277+.083*burn,.392*fade,0,phase+m*.42);
  }
  for(let j=0;j<steps;j++){
   const t=(j+.17+r()*.61)*p/steps+start;
   const sweep=(m-j/steps)*.591+phase;
   const a=.037*Math.sin(sweep),b=.042*Math.cos(sweep*1.21);
   spawnFx(16,x-t*dx+a,y-t*dy+b,z-t*dz-a,(r()-.37)*.34+a*4,.079+.2*r()+b*1.89,(r()-.5)*.28-a*3,
    (.253+r()*.152)*(.65+burn*.35),(.944+.757*r())*fade,.51*fade,0,0);
  }
  return;
 }else if(k===16){
  const vx=x-dx,vy=y-dy,vz=z-dz,dist=Math.max(.001,Math.hypot(vx,vy,vz));
  // The solver sends the endpoint without a hit flag. A miss ends at
  // walk's 18 m cap or the solver's 18.5 m limit. Allow a real surface
  // at exactly that distance when the local sight confirms it.
  const capped=Math.abs(dist-18)<.0001||Math.abs(dist-18.5)<.0001;
  const contact=!capped||Math.abs((s.hit?.d??0)-dist)<.0001;
  if(contact)disturb(e);
  const ux=vx/dist,uy=vy/dist,uz=vz/dist;
  const calm=!!me?.reduceFlashing;
  // The event starts at the shooter's eye. Start the free gas at the
  // physical nozzle instead, using the tilted right/up basis. Only the
  // first-person ribbon spans the compressed viewmodel depth.
  const flat=Math.hypot(uz,ux),rx=-uz/(flat||1),rz=ux/(flat||1);
  const lead=Math.min(.92,.58*dist),scale=lead/.92,span=dist-lead;
  const mx=ux*lead+(.23*rx+.18*rz*uy)*scale,my=uy*lead-.18*flat*scale,mz=uz*lead+(.23*rz-.18*rx*uy)*scale;
  const close=Math.min(1,dist*.32);
  for(let i=0;i<14;i++){
   const q=(i+.35)/14,spread=(.043+.32*q)*(.5+r())*close;
   const px=dx+mx+(vx-mx)*q+(r()-.5)*spread;
   const py=dy+my+(vy-my)*q+(r()-.5)*spread;
   const pz=dz+mz+(vz-mz)*q+(r()-.5)*spread;
   const life=.17+q*.18+r()*.12;
   const rate=Math.min((10-4.5*q+r()*2.5)/Math.max(.01,span),(1-q)/life);
   const size=Math.min(.061*(lead+span*q),.09+q*.39+r()*.08);
   spawnFx(0,px,py,pz,(vx-mx)*rate+(r()-.5)*close,(vy-my)*rate+(.42+r()*1.2)*close,
    (vz-mz)*rate+(r()-.5)*close,size,life,(calm?.34:.76)*(.46+.54*q),q*.048,16);
  }
  if(!calm)for(let i=0;i<(contact?9:4);i++){
   const q=.25+.75*r(),hitSplash=i>=4;
   const px=hitSplash?x+(r()-.5)*.35*close:dx+mx+(vx-mx)*q;
   const py=hitSplash?y+(r()-.5)*.35*close:dy+my+(vy-my)*q;
   const pz=hitSplash?z+(r()-.5)*.35*close:dz+mz+(vz-mz)*q;
   const svx=hitSplash?(r()-.5)*8-ux*2.4:ux*(8+r()*6)+(r()-.5)*3.2;
   const svy=hitSplash?1.8+r()*5.5:uy*(8+r()*6)+1.2+r()*2.6;
   const svz=hitSplash?(r()-.5)*8-uz*2.4:uz*(8+r()*6)+(r()-.5)*3.2;
   spawnFx(20,px,py,pz,svx*close,svy*close,svz*close,(.0055+.0055*r())*close,.22+r()*.3,.92,r()*.05,.95+r()*.8);
  }
  if(contact){
   for(let i=0;i<3;i++){
    spawnFx(1,x+(r()-.5)*.55*close,y+.18+r()*.3,z+(r()-.5)*.55*close,(r()-.5)*.9,1.5+r()*1.4,(r()-.5)*.9,(.34+r()*.32)*close,1.1+r()*.85,.34,r()*.08,1);
   }
   flash(x,y,z,7.6,3.2,.30);
  }
  const mid=Math.min(2.2,dist*.45);
  flash(dx+ux*mid,dy+uy*mid,dz+uz*mid,5.4,2.0,.18);
 }else if(k===14){
  spray(x,y,z,Math.min(27,p*24),3.14,.036,4,10);
 }else if(k===21){
  // A small confined charge vents grey aggregate and pressure. There
  // is no fuel bolus, orange halo or expanding ring of incandescent gas.
  flash(x,y,z,3.48,1.16,.081);
  shock(.018*p/(1+d*.51),d,343);
  spray(x,y,z,16,5.13,.032,3,6);
  plume(x,y,z,4,p*.67,false);
 }else if(k===1&&e.nuke){
  // Base surge, narrow rising stem, rolling fire crown and a settling
  // cap. One impact event and fewer particles than the stock rocket.
  const calm=!!me?.reduceFlashing,near=d<5,low=near||d>95||pointer.touch;
  if(!calm&&!near)flash(x,y+1.4,z,22,4.7,.53);
  if(!me?.reduceMotion)shock(.089/(1+d*.24),d,343);
  const steps=low?12:24;
  for(let i=0;i<steps;i++){
   const a=(i+r()*.31)*6.283/steps,u=Math.cos(a),v=Math.sin(a);
   const rush=10+r()*4;
   spawnFx(1,x+u*.65,y+.4,z+v*.65,u*rush,.5+r()*.63,v*rush,1.7+r()*.6,.82+r()*.32,.41,.04,2);
   const h=(i+r())/steps,spread=.45+2.1*h*h;
   spawnFx(1,x+u*spread,y+.65+8.4*h,z+v*spread,u*.63,2.66+h*1.7,v*.63,1.57+r()*.76,2.2+r()*.75,.61,.08+h*.54,1);
   const ring=2.7+1.28*r(),lag=.45+r()*.28;
   spawnFx(1,x+u*ring,y+8+r()*1.53,z+v*ring,u*1.65,3.6+r()*.77,v*1.65,3.24+r()*1.44,2.38+r()*.95,.67,lag,1);
   if(!calm&&!near&&i%2===0){
    spawnFx(0,x+u*1.2,y+.85,z+v*1.2,u*5,7+r()*5,v*5,2.26+r(),.74,.85,r()*.17);
    spawnFx(0,x+u*ring,y+8.3,z+v*ring,u*2.61,2.1+r()*2,v*2.61,2.37+r()*1.42,.89,.74,lag-.1);
   }
  }
  spray(x,y,z,low?19:48,21,.063,3,m);
  if(!calm)spray(x,y,z,low?18:55,29,.047,2);
  if(y<2+p)rings.push({x,z,start:clock,p});
 }else if(k===1&&e.nova){
  // A collapsing core and a pair of outward travelling fronts.
  // Spend fewer particles here than on an ordinary rocket.
  const calm=!!me?.reduceFlashing,scale=Math.min(1,p/3.65);
  if(!calm)flash(x,y,z,10*scale,3.4*scale,.34,true);
  shock(.067*scale/(1+d*.19),d,343);
  if(d>1.7&&!calm){
   spawnFx(26,x,y,z,0,0,0,Math.min(d*.32,6.7*scale),.49,1);
   spawnFx(26,x,y,z,0,0,0,Math.min(d*.25,4.8*scale),.38,.58,.075);
  }
  spray(x,y,z,Math.ceil((calm?19:58)*scale),19*scale,.052,12);
  spray(x,y,z,Math.ceil(28*scale),10*scale,.075,3,m);
  plume(x,y,z,Math.ceil(12*scale),2.14*scale,false);
  if(y<2+p)rings.push({x,z,start:clock,p});
 }else if(k===1||k===10){
  const cold=k===10||m===62;
  flash(x,y,z,p*4.8,6,.56,cold);
  shock(.061*p/(1+d*.33),d,343);
  spray(x,y,z,Math.min(350,p*62),p*5.8,.054,cold?12:2);
  spray(x,y,z,p*23,p*3.1,.105,3,m);
  plume(x,y,z,p*4,p*.89,true);plume(x,y,z,p*8,p*1.22,false);
  for(let i=0;i<19;i++)spawnFx(cold?12:0,x+(r()-.5)*p*1.2,y+(r()-.4)*p,z+(r()-.5)*p,
   (r()-.5)*p*3,r()*p*2,(r()-.5)*p*3,p*(.25+r()*.526),.113+r()*.22,1,r()*.11);
  if(cold)spawnFx(5,x,y,z,0,0,0,p*2.7,.38,1,0,1);
  if(y<2+p)rings.push({x,z,start:clock,p});
 }else if(k===2){
  spray(x,y,z,5,3.6,.079,3,m);
 }else if(k===17){
  const kick=.038*p/(1+d*.132);
  shock(kick,d,y<4?1290:343);
  const jets=Math.min(14,Math.ceil((dx+dz)*1.26));
  const confined=1/(1+.72*Math.max(0,y-1.65));
  for(let j=0;j<jets;j++){
   if(live>=limit-400){skip(41*(jets-j));break;}
   const phi=(j+r())*6.283/jets,ax=Math.sin(phi),az=Math.cos(phi);
   const u=.89/Math.max(Math.abs(ax),Math.abs(az));
   const tx=x+ax*dx*u,tz=z+az*dz*u;
   spray(tx,y+.31,tz,4,Math.min(6.24,dy*.53),.042,3,5);
   for(let l=0;l<2;l++)spawnFx(1,tx,y,tz,ax*(1+r()*3.1),-.45+confined*r()*1.15,az*(1+r()*3.1),
    .28+r()*.81,.23+r()*.61,Math.min(.28,p*(.152+.32*confined)),r()*.095,2);
  }
 }else if(k===19){
  plume(x,y,z,5,.24+p*.22,false);
  spray(x,y,z,7,1.06,.037,3,m);
  shock(.0037*p/(1+d*.49),d,343);
 }else if(k===3||k===4){
  const yieldDust=fines[m]||0;
  if(yieldDust)plume(x,y,z,Math.min(7,1+p*2.6),Math.min(1.32,p)*yieldDust*(y<2.1?.57:.381),false);
  spray(x,y,z,Math.min(14,4*p),3.6,.062,3,m);
  if(k===4||p>.68)shock(.008*p/(1+d*.49),d,824);
 }else if(k===5){
  spray(x,y,z,Math.min(19,2+11*p),.93+p*1.23,.045,4);
  if(p>.68)spawnFx(13,x,y+.127,z,.19,.32+r()*.44,.13,.272+p*.14,.54+r()*.73,.241);
  rings.push({x,z,start:clock,p});if(rings.length>8)rings.shift();
 }else if(k===6){
  flash(x,y,z,2.1,p,.32);
  const reach=s.effects.length<8?0:pointer.touch?.64:d>18?.51:.33;
  const before=live;
  spawnFx(0,x,y,z,(r()-.3)*.75,2.3+r(),(r()-.5)*.32,p*.45,.57+r()*.4,.87);
  if(reach&&live>before)joinBurn(0,x,y,z,reach);
  if(r()<.34){
   const first=live;
   spawnFx(1,x,y+.45,z,.81,2+r(),-.1,p*.63,2.7,.39,0,1);
   if(reach&&live>first)joinBurn(1,x,y+.45,z,reach);
  }
  if(r()<.44)spawnFx(2,x,y,z,r(),4.2+r()*3,r(),.035,.7);
 }else if(k===7){
  flash(x,y,z,1.8,1.7,.24,true);spray(x,y,z,8,5,.038,12);
 }else if(k===9){
  // The shooter's own beam is in their hand (step). Everyone else's
  // leaves the shooter's right side and lasts by the display's clock,
  // so a busy simulation cannot leave one standing in the street.
  if(!s.playing&&e.owner===s.owner)return;
  const u=dx-x,w=dz-z,l=.17/Math.max(.001,Math.sqrt(u*u+w*w));
  const ray=m===244||m===245||m===246;
  spawnFx(6,x-w*l,y-.14,z+u*l,dx,dy,dz,ray?(m===245?.16:.095):.028,beamLife,m===245?1:0,0,ray?244:0);
  if(m===244)spray(dx,dy,dz,5,3,.025,12);
 }else if(k===11||k===12){
  const a=k===11;
  const sx=a?x+9:x+.15,sy=a?y+40:y-.18,sz=a?z-5:z;
  const tx=a?x:dx,ty=a?y:dy,tz=a?z:dz,duration=a?.81:p;
  spawnFx(7,sx,sy,sz,tx,ty,tz,a?1.84:.115,duration);
  const n=a?98:43;
  for(let i=0;i<n;i++){
   const u=(i+1)/n;
   const px=sx+(tx-sx)*u,py=sy+(ty-sy)*u,pz=sz+(tz-sz)*u;
   spawnFx(1,px,py,pz,r()*.3,.27+r()*.52,(r()-.5)*.39,a?1.05:.14,a?1.34:.56,.43,u*duration,a?1:0);
   if(a)spawnFx(0,px,py,pz,r()-.5,r()*2,r()-.5,.7+r(),.43,1,u*duration);
  }
 }else if(k===36||k===20&&m===0){
  // The shooter sees and hears ignition on the input frame. The
  // replicated pulse is for everyone else, and for the replay.
  if(k===36&&!s.playing&&e.owner===s.owner)return;
  const q=me?.reduceFlashing?.25:1;
  flash(x,y,z,7.67,5.4,.137);
  // Ignition belongs to the muzzle. The motor below belongs only to
  // the moving nozzle. Extend the hot gas over the network lead time.
  // The bright crack is brief. Let residual gas thin until the
  // simulation hands off to the moving motor, even on a slow frame.
  const own=localPulse&&leading(e.seed);
  const ventTime=localPulse&&!own?(s.company?.227:.194):.093;
  // A high-pressure pulse flowers outwards from the lip. Use the
  // physical direction, so an observer on the sidewalk sees the
  // exhaust leave the tube instead of a disc turning to face them.
  if(own)blaze={born:nearClock,life:ventTime,w:q,spin:r()*6.28,seed:e.seed,x,y,z,dx,dy,dz};
  else spawnFx(17,x,y,z,dx*.417,dy*.417,dz*.417,.293,ventTime,q,0,e.seed);
  const L=Math.max(.0001,Math.sqrt(dx*dx+dz*dz));
  for(let j=0;j<21;j++){
   const w=r(),a=j*2.3999+.493*Math.sin(37.23*w+1.98*j);
   const speed=.86+7.43*w;
   const u=Math.cos(a),v=Math.sin(a);
   const X=-u*dz/L-v*dx*dy/L,Y=v*L,Z=u*dx/L-v*dz*dy/L;
   const d=.069+.057*r(),t=.057+r()*.167;
   const px=x+X*d+dx*t,py=y+Y*d+dy*t,pz=z+Z*d+dz*t;
   const blow=j%3?1.23:-1.26;
   spawnFx(16,px,py,pz,X*1.21+dx*blow,Y*.972+dy*blow,Z*1.21+dz*blow,
    .123+r()*.202,.167+.263*r(),.236,r()*.037);
   const heat=r(),burn=r(),forward=4.48+5.86*burn;
   spawnFx(20,px,py,pz,X*speed+dx*forward,Y*speed+dy*forward,Z*speed+dz*forward,
    .00148+.00274*heat,.053+.119*burn,q*(.28+.72*heat),0,.46+1.32*burn);
  }
 }
 if(!s.zombies||s.sound)hear(e,d);
}
// Vec4 slots 58..63 follow the last of the 32 impact records. Keep
// three separate boxes for flashes, world burns and material cracks.
// Bounds use the uploaded f32 positions, with a 1 mm outward margin.
// Each two-metre slab has the identities of all burns and cracks
// touching it. A point is only in a box if all three axes agree.
// The two halves of a mask are exact integers, even on devices that
// flush denormals in floating-point buffers. Clamp outliers rather
// than dropping a blast beyond the regular grid.
function traceScars(data,slot,radius,index){
 const channel=(data[slot+3]<0?2:0)+(index>>4);
 const bit=1<<(index&15),r=radius+.001;
 for(let axis=0;axis<3;axis++){
  const v=data[slot+axis],base=256+axis*512+channel;
  const low=Math.min(127,Math.max(0,Math.floor((v-r)*.5)+64));
  const high=Math.min(127,Math.max(0,Math.floor((v+r)*.5)+64));
  for(let i=base+4*low;i<=base+4*high;i+=4)data[i]|=bit;
 }
}
// Packets and replays may replace the list or edit it in place. Compare
// the exact uploaded records before retaining their bounds and slab masks.
function sameScars(scars){
 if(scars.length!==flashes[3])return false;
 for(let i=0;i<scars.length;i++){
  const a=scars[i],o=104+4*i;
  if(!Object.is(Math.fround(a.x),flashes[o])||!Object.is(Math.fround(a.y),flashes[o+1])||
     !Object.is(Math.fround(a.z),flashes[o+2])||!Object.is(Math.fround(a.r),flashes[o+3]))return false;
 }
 return true;
}
// Combine adjacent burning surfaces into broad pools of light. Always
// keep the centre on real fuel. Averaging two fires across a wall can
// otherwise put their light source on the wrong side of the wall.
const hearths=new Float64Array(101*7);
const fuelSnapshot=new Float32Array(101*6),fuelBins=new Uint16Array(256),fuelNext=new Uint16Array(101);
let fuelLength=0,hearthEnd=0;
let warmA=-1,warmB=-1;
function clusterBurners(fires){
 // The worker burns every sixth tick. Snapshots may be copied or
 // updated in place between pictures, so compare values, not identity.
 if(fires.length===fuelLength){
  let j=0;
  while(j<fuelLength&&fires[j]===fuelSnapshot[j])j++;
  if(j===fuelLength)return;
 }
 fuelLength=fires.length<=fuelSnapshot.length?fires.length:0;
 if(fuelLength)fuelSnapshot.set(fires);
 fuelBins.fill(0);
 const b=hearths;
 let n=0;
 for(let j=0;j<fires.length;j+=6){
  const x=fires[j],y=fires[j+1],z=fires[j+2],age=fires[j+3],id=fires[j+5];
  if(!Number.isFinite(x+y+z))continue;
  const fuel=(fires[j+4]===17?1.38:1)*Math.min(1,.5+age*.161);
  // At most four eight-metre bins. Retain the earliest matching centre
  // even when two groups touch or two distant bins hash to one slot.
  let q=n;
  const endX=Math.floor((x+2.6)*.125),endZ=Math.floor((z+2.6)*.125);
  for(let ix=Math.floor((x-2.6)*.125);ix<=endX;ix++){
   for(let iz=Math.floor((z-2.6)*.125);iz<=endZ;iz++){
    for(let k=fuelBins[(ix*17+iz)&255];k;k=fuelNext[k-1]){
     const i=(k-1)*7,u=x-b[i],v=y-b[i+1],w=z-b[i+2];
     if(i<q&&u*u+v*v+w*w<6.76)q=i;
    }
   }
  }
  if(q===n){
   if(n>=b.length)continue;
   const bin=(Math.floor(x*.125)*17+Math.floor(z*.125))&255;
   fuelNext[n/7]=fuelBins[bin];fuelBins[bin]=n/7+1;
   b[q]=x;b[q+1]=y;b[q+2]=z;b[q+3]=0;b[q+4]=id;
   n+=7;
  }
  b[q+3]+=fuel;
 }
 for(let i=0;i<n;i+=7)b[i+5]=.474+.278*Math.sqrt(Math.min(9,b[i+3]));
 hearthEnd=n;
}
function glow(fires,camera,now,free){
 if(!fires?.length||!free||me?.reduceFlashing){warmA=warmB=-1;return false;}
 clusterBurners(fires);
 const b=hearths;
 let a=-1,d=-1;
 for(let i=0;i<hearthEnd;i+=7){
  const x=camera.x-b[i],y=camera.y-b[i+1],z=camera.z-b[i+2],id=b[i+4];
  const dd=x*x+y*y+z*z;
  if(dd>10816)continue;
  const f=Math.min(9,b[i+3]);
  const radius=b[i+5];
  const bias=id===warmA||id===warmB?1.27:1;
  b[i+6]=bias*radius*radius*(1+f*.22)/(12+dd);
  if(a<0||b[i+6]>b[a+6]){d=a;a=i;}
  else if(d<0||b[i+6]>b[d+6])d=i;
 }
 warmA=a<0?-1:b[a+4];warmB=d<0||free<2?-1:b[d+4];
 if(a<0)return false;
 for(let j=0;j<free;j++){
  const i=j===0?a:d;if(i<0)break;
  const id=b[i+4],mass=Math.min(9,b[i+3]),size=b[i+5],o=1792+j*8;
  const pulse=me?.reduceMotion?0:.062*Math.sin(8.1*now+id)+.039*Math.sin(15.53*now+.61*id);
  flashes[o]=b[i];flashes[o+1]=b[i+1]+size*(.61+pulse);flashes[o+2]=b[i+2];flashes[o+3]=18;
  flashes[o+4]=(.82+Math.sqrt(mass)*1.207)*(1+pulse);
  // Anchor the shadow to the body of the flame. Keep the flickering
  // height, hue and power of its direct light and reflected disc.
  flashes[o+5]=b[i+1]+size*.61;flashes[o+6]=size;flashes[o+7]=.246+pulse*.52;
  flashes[69+flashes[68]++]=o/4;
 }
 return true;
}
function extendFx(box,slot,radius){
 const x=flashes[slot],y=flashes[slot+1],z=flashes[slot+2],r=radius+.001;
 if(!flashes[box+3]){
  flashes[box]=x-r;flashes[box+1]=y-r;flashes[box+2]=z-r;flashes[box+3]=1;
  flashes[box+4]=x+r;flashes[box+5]=y+r;flashes[box+6]=z+r;
 }else{
  flashes[box]=Math.min(flashes[box],x-r);flashes[box+1]=Math.min(flashes[box+1],y-r);flashes[box+2]=Math.min(flashes[box+2],z-r);
  flashes[box+4]=Math.max(flashes[box+4],x+r);flashes[box+5]=Math.max(flashes[box+5],y+r);flashes[box+6]=Math.max(flashes[box+6],z+r);
 }
}
// The shooter's flash stays on the mouth of the tube. The gun moves
// with the eye, several centimetres a display on a run.
let blaze=null;
const hotJet={jet:new Int32Array(64),stock:null,charge:null,from:0};
s.tailpipe=(frames,air,nr,rounds)=>{
 if(nr&&hotJet.stock===rounds){
  let first=Infinity,last=0,gain=false;
  for(let j=0;j<nr;j++){
   const i=hotJet.jet[j*2],l=hotJet.jet[j*2+1],r=j*7;
   if(i<0||air[r+3]<0)continue;
   const k=.34/Math.max(.001,Math.hypot(air[r+4],air[r+5],air[r+6]));
   for(let h=0;h<3;h++){
    const p=air[r+h]-air[r+4+h]*k;
    items[i+h]=p;
    if(l>0){flashes[l+h]=p;gain=true;}
   }
   first=Math.min(first,i);last=Math.max(last,i);
  }
  if(first<=last)show(first,last-first+4);
  if(gain)gpu.writeBuffer(flashes,4,32);
 }
 if(hotJet.charge!==s.charges||!s.charges.length)return;
 let i=hotJet.from*16,from=Infinity,end=0;
 const a=contactAxis;
 for(const c of s.charges){
  if(c.id&&c.nx!=null){
   attachPose(c,frames,a);
   for(let k=0;k<3;k++)items[i+k]=a[k]+a[3+k]*.073+a[6+k]*.033;
   from=Math.min(i,from);end=i;
  }
  i+=16;
 }
 if(from<=end)show(from,end-from+4);
};
function pack(j,k,x,y,z,size,vx,vy,vz,age,life,w,spin,h){
 const i=j*16;items[i]=x;items[i+1]=y;items[i+2]=z;items[i+3]=size;
 items[i+4]=vx;items[i+5]=vy;items[i+6]=vz;items[i+7]=age;
 items[i+8]=life;items[i+9]=w;items[i+10]=spin;items[i+11]=k;items[i+12]=h;
}
// Connect the actual previous and current exhaust exits. The wake
// stays where it was ejected even while the camera swings around.
const trails=[{},{}];
function roost(x,y,z,u,v,w,heat,q,k){
 const a=trails[k<0?0:1];
 x+=.47*u;y+=.47*v;z+=.47*w;
 if(q.burn>=0&&q.burn<135&&a.tick===reset&&a.burn>=0&&q.burn>=a.burn){
  const dx=a.x-x,dy=a.y-y,dz=a.z-z;
  const l=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(l>.063&&l<3.3){
   const trace=1-q.burn/135;
   const young=Math.max(0,1-q.burn/46);
   spawnFx(19,x,y,z,dx,dy,dz,.174+.256*young,.34+.48*trace,trace*(.157+.23*young),0,q.burn*.085);
   if(q.burn<27){
    spawnFx(20,x,y,z,(r()-.5)*3.2,-1.95-7*r(),1.72+7*r(),.005+.0085*r(),.16+.257*r(),1,0,1.92);
   }
  }
 }
 a.tick=reset;a.x=x;a.y=y;a.z=z;a.burn=q.burn;
}
export function step(t,dt){
 const changed=reset!==s.resetTick||cut!==s.flashReset;
 // Keep the dust and loose chips on one clock. If a worker is busy,
 // do not let a fast display advance the cloud past the falling wall.
 if(changed||s.playing)carry=0;
 const linked=s.moving||s.advanced>0||carry>0;
 if(!changed&&!s.playing)carry=Math.min(.4,carry+s.advanced/60);
 s.advanced=0;
 const elapsed=s.playing?dt*.58:linked?Math.min(5/60,carry):dt;
 carry=Math.max(0,carry-elapsed);
 clock+=elapsed;nearClock+=dt;
 if(changed){quiet();arriving.length=0;s.shake=0;cut=s.flashReset;live=tail=begin=0;occupied.fill(0);held=-1;watch=0;lightEnd=lightCount=0;rings.length=0;reset=s.resetTick;}
 if(s.effects.length>=8)neighbors.fill(0);
 for(const e of s.effects){localPulse=e.k===20||e.k===9;effect(e);}
 localPulse=false;s.effects.length=0;
 if(changed)trails[0].tick=trails[1].tick=-1;
 if(s.status?.road?.run)outlets(s,poses,roost);
 let energy=s.shake*s.shake,hit=0;
 for(let i=arriving.length-1;i>=0;i--){
  if(arriving[i].at>clock)continue;
  hit+=arriving[i].energy;
  arriving[i]=arriving[arriving.length-1];arriving.pop();
 }
 s.shake=Math.min(.043,Math.sqrt(energy+hit));
 // A phone in the hand has what the camera has: the kick of its own
 // shot, and every shock when it gets here.
 hit=Math.sqrt(hit);
 if(s.recoil>recoil+.1)haptic("medium",Math.min(1,.4+.6*s.recoil),.8);
 else if(hit>.006)haptic(hit>.018?"heavy":"soft",Math.min(1,.3+hit*22),.2);
 recoil=s.recoil;
 airStep(elapsed,changed);
 hiss-=dt;
 if(hiss<=0){
  hiss=.047;
  ambience(s.night,s);
 }
 let n=0;
 const reuse=elapsed===0&&held>=0&&!watch;
 const lit=time.now-s.lastShot;
 // Sustained fires amortise a birth across many draws. Keep the compact
 // two-word upload below 512 rows for burning crowds and a running torch.
 const indexed=!reuse&&(live>512||live>256&&s.status?.burners?.length>=72||
  live>96&&s.tool===2&&lit>=0&&lit<beamLife);
 if(reuse)n=held;
 else{
  let swapped=false;
  // Birth uploads can wrap while the new rows are assembled. The
  // callback reads this pass's row, while the draw buffer retains
  // the previous frame's prefix until the pass is complete.
  if(indexed&&hot){
   hot.draw(live,clock,nearClock,watch);
   live=hot.counts[0];watch=hot.counts[1];n=hot.counts[2];swapped=hot.counts[3];
   items.set(hot.rows.subarray(0,n*16),0);
   items.set(hot.order.subarray(0,n*2),manifest+4);
  }else{
   const a=parts;
   for(let i=live-1;i>=0;i--){
    const j=i*14;
    const age=(a[j+13]?nearClock:clock)-a[j+7];
    if(age<0)continue;
    const k=a[j+11],life=a[j+8];
    if(age>life||k===17&&ignited(a[j+12])){
     if(a[j+13]||k===17)watch--;
     if(record[i])occupied[record[i]-firstRecord]=0;
     if(i!==--live){
      a.copyWithin(j,live*14,live*14+14);
      record[i]=record[live];swapped=true;
     }
     continue;
    }
    // Keep the particle alive after its central pixel fades below
    // the fragment threshold. It still owns a slot until expiry.
    if(k===1||k===13||k===16){
     const left=1-age/life;
     if(k===16?a[j+9]*left*Math.sqrt(left)<.00049:a[j+9]*left<.00598)continue;
    }
    const t=n++*16;
    items[t]=a[j];items[t+1]=a[j+1];items[t+2]=a[j+2];items[t+3]=a[j+3];
    items[t+4]=a[j+4];items[t+5]=a[j+5];items[t+6]=a[j+6];items[t+7]=age;
    items[t+8]=life;items[t+9]=a[j+9];items[t+10]=a[j+10];items[t+11]=k;items[t+12]=a[j+12];
    if(indexed){
     const m=manifest+2+n*2;
     if(record[i]===0)record[i]=append(t);
     items[m]=record[i];items[m+1]=age;
    }
   }
  }
  // Expiry can move a later particle into an earlier address. Keep
  // the next display's reverse order exactly as a full repack would.
  held=swapped?-1:n;
  if(indexed){
   flushBirths();
   items[manifest]=n;
   show(manifest,4+n*2);
  }else if(items[manifest]!==0){
   items[manifest]=0;show(manifest,4);
  }
 }
 const first=(reuse||indexed)?n:0;
 // Local beams share the display clock, even when the solver is busy.
 if(s.tool===0&&s.rayUntil>time.now&&lit>=0&&!s.playing&&n<limit){
  const a=lens.at,q=lens.eye.look,ct=Math.cos(q.tilt),d=s.hit?.d??110;
  const x=-Math.sin(q.turn)*ct,y=Math.sin(q.tilt),z=-Math.cos(q.turn)*ct;
  const tip=muzzle(x,y,z,a);
  const lock=s.rayLock,power=lock?.power??(time.now-(s.novaAt??-5)<.14?1:0);
  // A tap stays connected to its actual impact for the brief afterglow.
  const end=s.rayPressed&&lock?lock:s.rayTip;
  const endX=end?end.x:a.x+x*d,endY=end?end.y:a.y+y*d,endZ=end?end.z:a.z+z*d;
  if(tip)pack(n++,6,tip.x,tip.y,tip.z,end?.088+.044*power:.036,endX,endY,endZ,lit,.2,power,0,244);
  if(lock&&n<limit){
   // Keep this small even when cutting a surface at arm's length.
   const dist=Math.hypot(lock.x-a.x,lock.y-a.y,lock.z-a.z);
   const size=Math.min(.078*dist,.42+.029*dist);
   const front=Math.min(.16,dist*.13);
   pack(n++,25,lock.x-x*front,lock.y-y*front,lock.z-z*front,size,0,0,0,power,1,me?.reduceFlashing?.42:1,0,0);
  }
 }
 if(torchInHand()&&n<limit){
  const a=lens.at;
  pack(n++,6,a.x,a.y,a.z,.036,a.x,a.y,a.z,0,1,me?.reduceFlashing?.52:1,0,3);
 }
 if((s.tool===1||s.tool===2)&&lit>=0&&lit<beamLife&&!s.playing&&!s.armory&&n<limit){
  const shot=workBeam(),a=lens.at;
  // Stay attached to the last real strike through its afterglow. A cut
  // may already have exposed a different surface behind the target.
  if(shot)pack(n++,6,a.x,a.y,a.z,shot.tool===1?.028:.94,shot.x,shot.y,shot.z,lit,beamLife,me?.reduceFlashing?.48:1,0,shot.tool);
  else if((s.lesson||xr.active)&&s.tool===1&&s.hit&&s.workShot?.tool===1&&s.workShot.at===s.lastShot){
   // The lesson and headset have their own camera rigs.
   const q=lens.eye.look,cy=Math.cos(q.turn),sy=Math.sin(q.turn);
   pack(n++,6,a.x+.17*cy,a.y-.14,a.z-.17*sy,.028,s.workShot.x,s.workShot.y,s.workShot.z,lit,beamLife,1,0,0);
  }
 }
 const tank=s.status?.rail?.tank;
 if(tank?.spray&&n<limit-515)n=liquid(tank,poses,pack,n,clock);
 // A brush discharge has to grow out of the stock, including after
 // rotation. Follow the same interpolated corners that reach the eye.
 if(s.status?.hands)for(const hold of s.status.hands){
  const v=hold.tips,f=hold.id*16,k=hold.id*4,out=s.bounds;
  if(!v||k+3>=out.length||out[k+3]<=0||n>limit-320||poses[f+15]!==1)continue;
  const full=Math.min(1,hold.age/49),calm=me?.reduceFlashing;
  const level=(calm?.19:.47)*(.42+.58*full);
  const d=Math.min(1.1,.33+out[k+3]*.331);
  for(let j=0;j<v.length;j+=3){
   const a=v[j],b=v[j+1],c=v[j+2];
   const x=poses[f]*a+poses[f+4]*b+poses[f+8]*c+poses[f+12];
   const y=poses[f+1]*a+poses[f+5]*b+poses[f+9]*c+poses[f+13];
   const z=poses[f+2]*a+poses[f+6]*b+poses[f+10]*c+poses[f+14];
   const phi=j*3.77+hold.id*.71,t=(clock*(calm?.71:1.69)+phi)%1;
   const q=phi+clock*3.7,h=.7+.26*Math.cos(phi+clock*5);
   const L=d*(.59+.41*full)*h;
   const u=(x-out[k])*.035*L,w=(z-out[k+2])*.035*L;
   const X=x+u+.027*L*Math.cos(q),Y=y+.083*L,Z=z+w+.018*L*Math.sin(q);
   pack(n++,14,x,y,z,.012*d,X,Y,Z,0,1,level,0,hold.armed?1:0);
   pack(n++,14,X,Y,Z,.0079*d,X+u-.05*L*Math.sin(q),Y+.113*L,Z+w+.052*L*Math.cos(q),0,1,.67*level,0,hold.armed?1:0);
   if(!calm&&t<.78)pack(n++,2,x+u*t,y+.044,z+w*t,.0093*d,.48*Math.sin(phi),1.9+full,.42*Math.cos(phi),t*.32,.26,1,0,0);
  }
 }
 // A travelling glint is attached to the actual bullion. It can be
 // occluded by the body of a wagon, or seen through a new opening.
 if(s.status?.rail?.gold)for(const a of s.status.rail.cases){
  const o=s.bounds,j=a.id*4;
  if(j+3>=o.length||o[j+3]<=0||n>limit-320)continue;
  const x=o[j],y=o[j+1],z=o[j+2],phi=clock*4.24+1.3*a.index;
  const glint=Math.pow(Math.max(0,Math.cos(phi)),4);
  pack(n++,15,x,y+.684,z,.48+.377*glint,0,0,0,0,1,.31+.64*glint,phi,0);
  for(let i=0;i<(a.magnet?11:6);i++){
   const v=(clock*(a.magnet?2.18:.66)+i*.731+a.index*.517)%1;
   const t=1.526*i+phi*.61;
   pack(n++,2,x+Math.cos(t)*.631,y+.515+v*.983,z+.485*Math.sin(t),.017+.035*v,0,0,0,0,1,1,0,0);
  }
 }
 // Alternate the two lamps on each surviving crossing signal.
 const lamps=s.status?.first?.lights;
 if(lamps&&n<limit-330){
  const calm=me?.reduceFlashing,phase=(s.status.rail.elapsed%60)*.10472;
  for(let k=0;k<4;k++)if(lamps&(1<<k)){
   const side=k&1?1:-1,glow=calm?.36:.055+.94*Math.max(0,side*Math.cos(phase));
   const x=signals[k>>1]+side*.175;
   pack(n++,22,x,signalY,signalZ,.24+.38*glow,0,0,0,0,1,glow,0,0);
  }
 }
 // The two light clusters are mounted to the cab's remaining lenses.
 // Cast amber light onto the street and put a glint on each actual lens.
 const job=s.status?.job,beacons=job?.blink;
 let beacon=-1,gain=0;
 if(beacons?.length&&job.phase!=='lost'&&job.phase!=='won'){
  const t=clock*1.17,side=(Math.floor(t*2)&1);
  const phase=(t*2)%1;
  gain=me?.reduceFlashing?.15:.064+.77*Math.exp(-80*(phase-.22)**2)+.59*Math.exp(-95*(phase-.58)**2);
  for(let i=0;i<beacons.length&&n<limit-330;i++){
   const [x,y,z]=beacons[i];
   if((x<job.pickup[0]?0:1)!==side)continue;
   beacon=i;
   const dz=lens.at.z>z?.155:-.155;
   pack(n++,15,x,y,z+dz,.215+.177*gain,0,0,0,0,1,gain,0,0);
  }
 }
 // Sparse scars never consult the slab masks. The two distant lights
 // after the masks are written in full whenever selected.
 const scars=s.scars||[],dense=scars.length>5;
 const reuseScars=dense&&pointer.touch&&!changed&&sameScars(scars);
 if(reuseScars){flashes.fill(0,0,104);flashes.fill(0,232,240);}
 else flashes.fill(0,0,dense?1792:256);
 let j=0;
 const glare=me?.reduceFlashing?.2:1;
 // Red smoke marks the finish on the asphalt itself. Particles
 // follow the same clock as the drop, including in spectator views.
 const block=s.status?.block,diving=block?.dive,fly=s.wing;
 if((fly&&(!fly.done||time.now-fly.end<4.7)||diving&&block.tick<480)&&n<limit-84){
  const t=diving?23+(block.tick+190)/60:clock+23;
  for(const side of [-1,1]){
   const x=ledge[0]+side*gateHalf,z=finish,gain=.86+.078*glare*Math.sin(t*36+side);
   for(let i=18;i>=0;i--){
    const q=t/3.74+i/19+.045*side,f=q-Math.floor(q),a=3.74*f;
    const seed=1.981*i+side+12.29*Math.floor(q);
    const curl=.25*Math.sin(4.7*f+seed)+.17*Math.sin(7.86*f+1.83);
    const u=x+a*(.51+.137*a+curl),v=z+.28*a+.195*a*Math.sin(seed+.63*a);
    pack(n++,21,u,.305+a*(1.815+.143*Math.cos(seed)),v,.315+a*(.44+.054*Math.sin(seed*6)),0,0,0,a,3.74,.68,seed,0);
   }
   for(let i=0;i<13;i++){
    const seed=2.399*i+side,life=.284+.088*Math.sin(seed*7.33);
    const u=t/life+i/13,phase=seed+Math.floor(u)*1.99;
    pack(n++,2,x,.211,z,.014+.008*glare,1.28*Math.cos(phase),3.18+1.42*Math.sin(seed),1.46*Math.sin(phase),life*(u-Math.floor(u)),life,0,seed,0);
   }
   pack(n++,22,x,.317,z,1.027,0,0,0,0,1,gain,0,0);
   const at=4+8*j++;
   flashes[at]=x;flashes[at+1]=.645;flashes[at+2]=z;flashes[at+3]=4.04;
   flashes[at+4]=gain*(1.46+glare*.865);
  }
 }
 if(blaze&&(nearClock-blaze.born>=blaze.life||s.playing))blaze=null;
 if(blaze&&n<limit-12){
  const b=blaze,tip=mouth();
  // A negative seed places it from the eye that draws this display.
  if(tip)pack(n++,17,tip[0],tip[1],tip[2],.293,0,0,.417,nearClock-b.born,b.life,b.w,b.spin,-1);
  else pack(n++,17,b.x,b.y,b.z,.293,b.dx*.417,b.dy*.417,b.dz*.417,nearClock-b.born,b.life,b.w,b.spin,b.seed);
 }
 hotJet.stock=rockets(s);
 let barrelNumber=-1;
 for(const b of hotJet.stock){
  if(b.kind!==0)continue;
  const jet=++barrelNumber*2;
  if(jet<64)hotJet.jet[jet]=hotJet.jet[jet+1]=-1;
  if(n>limit-12)continue;
  const v=1/Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz);
  if(!Number.isFinite(v)||!Number.isFinite(b.x+b.y+b.z+b.age))continue;
  const dx=b.vx*v,dy=b.vy*v,dz=b.vz*v;
  const x=b.x-dx*.34,y=b.y-dy*.34,z=b.z-dz*.34;
  // The first 22 cm of travel are still inside the 34 cm casing.
  // Showing its tail before it clears the mouth makes two flames.
  const burn=b.age<2?0:Math.min(1,b.age*.237-.142);
  if(burn<=0)continue;
  const phase=clock*43+(b.seed&255)*.046;
  const plumeLength=burn*(.94+.106*Math.sin(phase*1.77)+.057*Math.sin(phase*2.41));
  const width=.121+.153*burn;
  if(jet<64){hotJet.jet[jet]=n*16;hotJet.jet[jet+1]=j<4?4+j*8:-1;}
  pack(n++,18,x,y,z,width,-plumeLength*dx,-plumeLength*dy,-plumeLength*dz,0,1,glare*(.32+.68*burn),phase,-1);
  // Exactly one travelling light, even when the solver hands us
  // multiple flight samples in one frame. Reserve room for impacts.
  if(j<4){
   const at=4+j*8;
   flashes[at]=x;flashes[at+1]=y;flashes[at+2]=z;flashes[at+3]=5.34;
   flashes[at+4]=glare*burn*2.89;j++;
  }
 }
 if(s.status?.road?.run&&n<limit-20)outlets(s,poses,(x,y,z,u,v,w,heat,q,k,joint)=>{
  const phase=clock*43+k*2.374;
  const power=(.925+.115*Math.sin(phase)+.068*Math.sin(phase*2.57))*heat;
  const ax=x+.477*u,ay=y+.477*v,az=z+.477*w;
  if(power>.025){
   const L=power*1.89;
   pack(n++,18,ax,ay,az,.196+.277*power,L*u,L*(v-.31),L*w,0,1,glare*Math.min(1,.125+1.32*power),phase,0);
  }
  if(q.burn<0||q.burn>21)return;
  const leg=Math.min(1,(22-q.burn)/7)*(.86+.14*Math.sin(phase*1.37));
  const tx=x-2.15*u-.48*poses[joint+4],ty=y-2.15*v-.48*poses[joint+5],tz=z-2.15*w-.48*poses[joint+6];
  const L=leg*2.51;
  pack(n++,18,tx,ty,tz,.544,-L*poses[joint+4],-L*poses[joint+5],-L*poses[joint+6],0,1,glare*leg,phase,0);
  if(j<4){
   const at=4+8*j++;
   flashes[at]=tx;flashes[at+1]=ty-.21;flashes[at+2]=tz;flashes[at+3]=5.6;
   flashes[at+4]=glare*leg*3.1;
  }
 });
 // Nozzle glow terminates exactly at the metal iris. Condensation trails
 // inherit the bank and speed at the moment each wingtip crossed that
 // patch of air. They do not swing with the plane when it peels off.
 if(s.status?.sorties||s.scout?.jet){
  const fan=(p,route)=>{
   if(n>limit-54)return;
   const heat=throttle(p.age);
   for(const side of [-1,1]){
    const phase=clock*54+side*1.44;
    const [x,y,z]=onWing(p,.874*side,-.061,5.442);
    const speed=(.81+.105*Math.sin(phase*1.371)+.052*Math.sin(phase*3.6))*(1.39+heat*1.48);
    pack(n++,18,x,y,z,1.197,-speed*p.dx,-speed*p.dy,-speed*p.dz,0,1,glare*(.281+.289*heat),phase,1);
    if(!route)continue;
    const g=Math.min(1,.198+.831*Math.abs(p.bank)+.26*heat);
    let old=onWing(p,side*5.723,.194,3.422);
    for(let k=1;k<=15;k++){
     const age=k*2.37,tail=hull(route,p.age-age);
     const next=onWing(tail,side*5.723,.194,3.422);
     const sway=k*.006*Math.sin(k*.451+p.age*.217+side);
     next[0]+=sway;next[1]+=sway*.83;
     pack(n++,19,old[0],old[1],old[2],.071+.0173*k,next[0]-old[0],next[1]-old[1],next[2]-old[2],
      age*.01667,.691,.345*g,side+k*.093,2.761+side);
     old=next;
    }
   }
  };
  if(s.scout?.jet)fan(s.scout.jet,null);
  if(s.status?.sorties)for(const q of s.status.sorties){
   if(q.age>405)continue;
   const age=flightTime(s,q);
   fan(hull(q.route,age),q.route);
   for(const d of q.flight){
    if(d.end||n>limit-8)continue;
    const a=glide(d,age);
    const x=a.x-2.005*a.dx,y=a.y-2.005*a.dy,z=a.z-2.005*a.dz;
    const phase=clock*57+(d.id&255)*.073;
    const boost=Math.max(0,1-d.age*.084),fire=d.gas*(.96+.111*Math.sin(phase)+.074*Math.sin(phase*1.919));
    const jet=fire*(1.525+boost*1.94);
    pack(n++,18,x,y,z,.386+.324*boost,-a.dx*jet,-a.dy*jet,-a.dz*jet,0,1,glare*fire,phase,0);
    if(boost>0){
     pack(n++,0,x,y,z,.323+.714*boost,0,0,0,.07,.212,glare*boost,phase,0);
     if(j<4){
      const at=4+j++*8;
      flashes[at]=x;flashes[at+1]=y;flashes[at+2]=z;flashes[at+3]=6.32;
      flashes[at+4]=glare*boost*5.27;
     }
    }
   }
  }
 }
 const darts=s.status?.guided;
 if(darts)for(const d of darts){
  if(d.end||n>limit-12)continue;
  const a=s.dash?.id===d.id?s.dash:d;
  const x=a.x-2.005*a.dx,y=a.y-2.005*a.dy,z=a.z-2.005*a.dz;
  const phase=clock*53+(d.id&255)*.037;
  const burn=.61+d.gas*.54+.046*Math.sin(phase*1.13);
  const plume=burn*(1.217+.161*Math.sin(phase)+.071*Math.cos(phase*2.43));
  const width=.198+.089*burn;
  pack(n++,18,x,y,z,width,-a.dx*plume,-a.dy*plume,-a.dz*plume,0,1,glare*(.354+.333*d.gas),phase,0);
  if(j<4){
   const at=4+j++*8;
   flashes[at]=x;flashes[at+1]=y;flashes[at+2]=z;flashes[at+3]=4.93;
   flashes[at+4]=glare*burn*1.873;
  }
 }
 hotJet.from=n;hotJet.charge=s.charges;
 for(const c of s.charges){
  if(c.nx==null){pack(n++,8,c.x,c.y,c.z,.163,0,0,0,clock,1,1,0,0);continue;}
  const a=contactAxis;attachPose(c,poses,a);
  const quick=c.fuse>1,pulse=(clock*(quick?6:1.41))%1;
  const size=.022+(quick?.112:.075)*Math.max(0,1-pulse*5);
  pack(n++,8,a[0]+a[3]*.073+a[6]*.033,a[1]+a[4]*.073+a[7]*.033,
   a[2]+a[5]*.073+a[8]*.033,size,0,0,0,clock,1,1,0,0);
 }
 for(const f of s.fields){
  pack(n++,10,f.x,f.y,f.z,1.09,0,0,0,clock,1,1,0,0);
  for(let j=0;j<120;j++){
   const a=clock*4+j*3.882,r=.7+3.5*(j/120);
   pack(n++,12,f.x+r*Math.cos(a),f.y+.68*Math.sin(a+j*.31),f.z+r*Math.sin(a),.057,0,0,0,0,1,1,0,0);
  }
 }
 // A cannon round leaves no smoke. Put its hot tip on the confirmed
 // sweep, after the other effects. With portals, keep the glow inside
 // the exit clearance instead of trailing it through the back wall.
 if(!s.zombies&&roundMap(s.game)){
  for(const b of s.rounds){
   if(n>=limit)break;
   if(b.kind!==1||!(b.age>0)||!Number.isFinite(b.x+b.y+b.z+b.vx+b.vy+b.vz))continue;
   pack(n++,20,b.x,b.y,b.z,.042,b.vx,b.vy,b.vz,0,1,.72*glare,0,s.status?.folds?.length ? .06 : 1);
  }
 }
 t.bursts.count=n;
 if(n>first)show(first*16,(n-first)*16);
 // Keep short cold sparks, small flames and floodlights local. The
 // two strongest hot blasts also illuminate surfaces across the street.
 // Word 17 sits between the eight local lights and the ring records.
 let firstLight=0,otherLight=0;
 let kept=0;
 for(let i=0;i<lightCount;i++){
  const slot=(lightEnd+17-i)%18;
  const l=lights[slot],f=((l.localPulse?nearClock:clock)-l.born)/l.life;
  if(f>=1)continue;
  if(i!==kept){
   const to=(lightEnd+17-kept)%18;
   lights[slot]=lights[to];lights[to]=l;
  }
  kept++;
  if(j>=8)continue;
  const q=4+j*8;
  flashes[q]=l.x;flashes[q+1]=l.y;flashes[q+2]=l.z;flashes[q+3]=l.range;
  flashes[q+4]=l.power*(1-f)*(1-f)*(me?.reduceFlashing? .2:1);flashes[q+5]=l.cold?1:0;
  if(!l.cold&&!l.localPulse&&l.range>=7&&l.power>=2.5&&l.life>=.24&&f<.965&&!me?.reduceFlashing){
   const radius=Math.min(4.75,l.range*.216)*(.82+.27*Math.min(1,f*4.3));
   const dx=l.x-lens.at.x,dy=l.y-lens.at.y,dz=l.z-lens.at.z;
   const power=flashes[q+4]*radius*radius/(12+dx*dx+dy*dy+dz*dz);
   flashes[q+6]=radius;flashes[q+7]=1-f;
   if(power>firstLight){
    otherLight=firstLight;firstLight=power;flashes[70]=flashes[69];flashes[69]=q/4;
   }else if(power>otherLight){otherLight=power;flashes[70]=q/4;}
  }
  j++;
 }
 lightCount=kept;
 if(beacon>=0&&j<8){
  const [x,y,z]=beacons[beacon],i=4+8*j++;
  flashes[i]=x;flashes[i+1]=y+.105;flashes[i+2]=z-.13;flashes[i+3]=4.4;
  flashes[i+4]=gain*(s.night?1.84:.93);
 }
 for(let i=4;i<4+8*j;i+=8)extendFx(232,i,flashes[i+3]);
 flashes[68]=otherLight>0?2:firstLight>0?1:0;
 if(changed){warmA=warmB=-1;shadowCount=0;}
 const heat=glow(s.status?.burners,lens.at,clock,2-flashes[68]);
 flashes[0]=j;flashes[1]=clock;
 let ring=0;
 for(let i=rings.length-1;i>=0;i--){
  const a=rings[i],q=clock-a.start;
  if(q>3.8){rings.splice(i,1);continue;}
  if(ring===8)continue;
  const o=72+4*ring++;flashes[o]=a.x;flashes[o+1]=a.z;flashes[o+2]=q;flashes[o+3]=a.p;
 }
 flashes[2]=ring;
 flashes[3]=scars.length;
 if(!reuseScars)for(let i=0;i<scars.length;i++){
  const a=scars[i],o=104+4*i;flashes[o]=a.x;flashes[o+1]=a.y;flashes[o+2]=a.z;flashes[o+3]=a.r;
  const r=flashes[o+3],range=Math.abs(r)*1.465;extendFx(r<0?248:240,o,range);
  if(dense)traceScars(flashes,o,range,i);
 }
 gpu.writeBuffer(flashes,0,dense&&!reuseScars?flashes.length:256);
 if(heat&&(!dense||reuseScars))gpu.writeBuffer(flashes,1792,16);
}
export const shader=`
struct SparkData{start:vec4f,speed:vec4f,life:vec4f,extra:vec4f}
var<storage,read> flecks:array<vec4f>;
var<storage,read> flashes:array<vec4f>;
fn withinFx(p:vec3f,box:u32)->bool{
 let lo=flashes[box];
 return lo.w>0.&&all(p>=lo.xyz)&&all(p<=flashes[box+1u].xyz);
}
fn scarMask(p:vec3f,localMark:bool)->u32{
 let k=vec3u(clamp(floor(p*.5)+vec3f(64.),vec3f(0.),vec3f(127.)));
 let x=flashes[64u+k.x];
 let y=flashes[192u+k.y];
 let z=flashes[320u+k.z];
 let bits=vec2u(select(x.xy,x.zw,localMark))&vec2u(select(y.xy,y.zw,localMark))&vec2u(select(z.xy,z.zw,localMark));
 return bits.x|(bits.y<<16u);
}
fn flashColor(p:vec3f,n:vec3f,i:u32)->vec3f{
 let a=flashes[1u+i*2u];
 let d=a.xyz-p;let d2=dot(d,d);
 // A box, ray or billboard can meet several lights even when this
 // sample is outside all their spheres. Fetch radiance only on a hit.
 if(d2>=a.w*a.w){return vec3f(0.);}
 let b=flashes[2u+i*2u];
 let r=sqrt(d2);let falloff=1.-r/a.w;
 let power=falloff*falloff*b.x*(.38+.62*max(0.,dot(n,d))/max(.01,r));
 return mix(vec3f(1.9,.58,.085),vec3f(.15,1.14,2.5),b.y)*power;
}
fn firelight(p:vec3f,n:vec3f)->vec3f{
 var rgb=vec3f(0.);
 if(flashes[0].x<.5||!withinFx(p,58u)){return rgb;}
 for(var i=0u;i<u32(flashes[0].x);i++){rgb+=flashColor(p,n,i);}
 return rgb;
}
fn maskedFirelight(p:vec3f,n:vec3f,bits:u32)->vec3f{
 var rgb=vec3f(0.);var mask=bits;
 while(mask!=0u){
  let i=firstTrailingBit(mask);mask=mask&(mask-1u);
  rgb+=flashColor(p,n,i);
 }
 return rgb;
}
// Intersect each light with the billboard plane and its full extent
// once. A light missing the whole square also misses every wisp.
fn plumeLights(p:vec3f,r:f32)->u32{
 var mask=0u;
 for(var i=0u;i<u32(flashes[0].x);i++){
  let light=flashes[1u+i*2u];
  let delta=light.xyz-p;
  let side=max(vec2f(0.),abs(vec2f(dot(delta,camera.right),dot(delta,camera.up)))-r);
  let height=dot(delta,camera.forward);
  if(dot(side,side)+height*height<(light.w+.001)*(light.w+.001)){mask|=1u<<i;}
 }
 return mask;
}
// A six-vertex strip tangent to the unit disc. Round outwards.
fn plumeCorner(i:u32)->vec2f{
 return array<vec2f,6>(vec2f(-1.,-.57736),vec2f(0.,-1.15472),vec2f(-1.,.57736),
   vec2f(1.,-.57736),vec2f(0.,1.15472),vec2f(1.,.57736))[i];
}
struct VertexOutput{at:vec3f,uv:vec2f,bits:vec4f,more:vec2f,fine:f32}
fn vertex(v:VertexInput,k:Thing,i:u32)->VertexOutput{
 // The first records are direct draws. The manifest after them can
 // point each instance to immutable data without changing draw order.
 let base=45600u;
 let cached=i<u32(flecks[base].x);
 var at=4u*i;
 var age=0.;
 if(cached){
  let pair=flecks[base+1u+(i>>1u)];
  let entry=select(pair.xy,pair.zw,(i&1u)!=0u);
  at=4u*u32(entry.x);age=entry.y;
 }
 let a=SparkData(flecks[at],flecks[at+1u],flecks[at+2u],flecks[at+3u]);
 let corner=v.vertexIndex%6u;
 let j=min(corner,3u);
 var o:VertexOutput;var uv=vec2f(f32(j&1u),f32(j>>1u))*2.-1.;
 let t=select(a.speed.w,age,cached);let f=clamp(t/a.life.x,0.,1.);let kind=u32(a.life.w);
 // Circumscribe the whole unit disc with the same six vertices. Other
 // effects keep the original diagonal and repeat the last strip corner.
 let puff=kind==0u||kind==1u||kind==13u||kind==16u;
 if(puff||kind==2u||kind==12u||kind==21u){
  uv=plumeCorner(corner);
 }
 var amount=a.life.y;
 if(puff){
  // Net opacity before the radial envelope and turbulent edge.
  // On the fading rim, 1-smoothstep <= 3*((end-r)/width)^2.
  // Trim only pixels which cannot reach the fragment threshold.
  var cutoff=.006;
  if(kind==0u){
   cutoff=.00004;
   amount=(1.-f*f)*select(1.,a.life.y,a.extra.x==16.);
  }else if(kind==16u){
   cutoff=.0005;
   amount=(.23+.77*smoothstep(.01,.156,f))*pow(1.-f,1.53)*a.life.y;
  }else{
   amount=smoothstep(0.,.11,f)*(1.-f)*a.life.y;
  }
  if(amount<cutoff){o.at=camera.at-camera.forward;return o;}
  uv*=.999-.24*sqrt(cutoff/(3.*amount));
 }
 var sz=a.start.w;var phi=a.life.z+t*(a.life.y-.5)*2.;
 var ray=camera.right*uv.x+camera.up*uv.y;
 var p=a.start.xyz+a.speed.xyz*t;
 if((kind>=17u&&kind<=20u)||kind==23u||kind==24u){
  // Cover the projection of a finite cylinder with rounded caps. A
  // view straight down the bore still has a proper circular section.
  var tip=a.start.xyz;
  var axis=a.speed.xyz;
  if(kind==17u){
   uv.y*=.865;
   if(a.extra.x<0.){
    let hand=mat3x3f(mainCamera.right,mainCamera.up,mainCamera.forward);
    tip=mainCamera.at+hand*tip;axis=hand*axis;
   }
   axis*=.48+.67*smoothstep(.0,.49,f);
   sz*=.87+.23*smoothstep(.0,.46,f)-.319*f*f;
  }
  if(kind==18u&&a.extra.x<0.){uv.y*=.886;}
  if(kind==19u){
   sz*=.84+1.32*f;
   tip+=vec3f(.093,.161,.043)*t;
  }
  if(kind==20u||kind==23u){
   if(kind==20u){uv.y*=.921;}
   tip=p-vec3f(0.,5.37*t*t,0.);
   axis=(vec3f(0.,10.74*t,0.)-a.speed.xyz)*((.0072-.0038*f)*a.extra.x);
   sz*=1.-.46*f;
  }
  if(kind==23u){
   let drag=1.+t*.856;
   let drift=t/drag;
   tip=a.start.xyz+a.speed.xyz*drift-vec3f(0.,4.91*t*t,0.);
   axis=(vec3f(0.,9.82*t,0.)-a.speed.xyz/(drag*drag))*mix(.007-.0039*f,.0174-.0086*f,step(1.5,a.extra.x));
  }
  let mid=tip-camera.at+axis*.5;
  let view=mid*inverseSqrt(max(dot(mid,mid),1e-9));
  let along=axis-view*dot(axis,view);
  let span=length(along);
  let tangent=select(camera.right,along/max(.00001,span),span>.00001);
  let side=cross(view,tangent);
  let u=uv.x*.5+.5;
  let section=span/max(.0001,sz);
  o.at=tip+axis*u+(uv.x*tangent+uv.y*side)*sz;
  o.uv=vec2f(u*section+uv.x,uv.y);
  o.bits=vec4f(f,a.life.y,phi,a.life.w);
  o.more=vec2f(section,a.extra.x);
  return o;
 }
 if(kind==1u&&a.extra.x>1.5){
  // A plate squeezing air out under its rim drives a flat, fast
  // sheet. Drag arrests the front as the lip curls up and disperses.
  let spread=t/(1.+1.56*t);
  p=a.start.xyz+a.speed.xyz*(1.43*spread);
  p.y=max(.04,p.y+.067+(.49+.17*a.life.y)*f*f);
  sz*=.48+f*(1.89-.59*f);
  let rise=mix(.296+.496*f,1.,abs(camera.forward.y));
  ray=camera.right*uv.x+camera.up*(uv.y*rise);
 }else if(kind==1u||kind==13u){sz*=.4+1.04*f;p+=vec3f(.37,.19,0.)*t*t;}
 if(kind==0u){sz*=1.-.77*f;}
 if(kind==2u||kind==3u||kind==4u||kind==12u){
  p.y-=7.*t*t;
  if(kind==3u||(kind==4u&&a.extra.x>.5)){
   // An irregular chip tumbles around its long axis. Edge-on
   // slivers get narrow while the broad face catches light.
   phi=a.life.z+t*(6.4+9.1*a.life.y);
   let spin=vec2f(cos(phi),sin(phi));
   let facing=abs(cos(phi*1.43+a.life.z));
   let aspect=select(.344+.573*facing,.175+.461*facing,kind==4u);
   let turn=uv.x*spin+uv.y*aspect*vec2f(-spin.y,spin.x);
   ray=camera.right*turn.x+camera.up*turn.y;
   sz*=.84*(1.-.42*f*f);
  }
 }
 if(kind==16u){
  p+=vec3f(.336,.283,.065)*t*t;
  sz*=.396+1.38*f;
 }
 if(kind==26u){sz*=.08+.92*(1.-(1.-f)*(1.-f));}
 if(kind==5u){sz*=1.-(1.-f)*(1.-f);}
 if(kind==6u&&a.extra.x==3.){
  if(!isMainCamera||fieldAction[3].x<1.5){o.at=camera.at-camera.forward;return o;}
  let fire=fieldAction[3].w;
  // All four corners ride the igniter in gun space. Adding metres to
  // the already compressed tip magnifies the pilot by roughly five.
  let along=uv.y*.5+.5;
  let wobble=.0036*sin(camera.time*37.)+.0022*cos(camera.time*61.);
  let tip=vec3f(0.,${pilotY},fieldAction[3].y+.002);
  o.at=fieldPoint(tip+vec3f(uv.x*mix(.011,.014,fire)+wobble*along*along,
   along*mix(.032,.04,fire),along*(.009+.064*fire)));
  o.uv=uv;o.bits=vec4f(fire,a.life.y,camera.time,a.life.w);o.more=vec2f(3.,camera.time);
  return o;
 }
 if(kind==6u&&a.extra.x==2.){
  let start=fieldPoint(vec3f(0.,0.,fieldAction[3].y));
  let end=a.speed.xyz;
  let nearZ=dot(start-camera.at,camera.forward);
  let farZ=dot(end-camera.at,camera.forward);
  if(!isMainCamera||fieldAction[3].x<1.5||farZ<=.055){o.at=camera.at-camera.forward;return o;}
  // Project the centreline first. Both edges must be perpendicular to
  // it even when the eye turns after a shot. Carry the signed distance
  // and width separately so the two triangles agree across the diagonal.
  let axis=(end-camera.at)*nearZ-(start-camera.at)*farZ;
  let side=cross(axis,camera.forward);
  let normal=side*inverseSqrt(max(1e-12,dot(side,side)));
  let along=uv.x*.5+.5;
  let z=mix(nearZ,farZ,along);
  let width=mix(.029*nearZ*fieldAction[0].w,min(sz,.094*farZ),along);
  o.at=mix(start,end,along)+normal*uv.y*width;
  o.uv=vec2f(along*z,uv.y*width);
  o.bits=vec4f(f,a.life.y,z,a.life.w);o.more=vec2f(2.,width);
  return o;
 }
 if(kind==6u||kind==14u){
  let along=uv.x*.5+.5;
  var start=a.start.xyz;
  if(kind==6u&&a.extra.x==1.){
   if(!isMainCamera){o.at=camera.at-camera.forward;return o;}
   start=fieldPoint(vec3f(0.,0.,fieldAction[3].y));
   // Bound the apparent footprint when the sight is against a wall.
   let depth=max(0.,dot(a.speed.xyz-camera.at,camera.forward));
   sz=mix(.0028,min(sz,depth*.005),along);
  }
  let d=a.speed.xyz-start;
  let up=normalize(cross(d,camera.forward+vec3f(.001,.002,0.)));
  p=start+d*along+up*uv.y*sz;
  sz=0.;
 }
 if(kind==7u){p=mix(a.start.xyz,a.speed.xyz,f);}
 if(kind==8u||kind==10u){p=a.start.xyz;sz*=1.+.13*sin(t*8.);}
 o.at=p+ray*sz;
 if(kind==2u||kind==12u||(kind==4u&&a.extra.x<.5)){o.at+=a.speed.xyz*uv.y*.006*(1.-f);}
 o.uv=uv;o.bits=vec4f(f,amount,phi,a.life.w);o.more=vec2f(a.extra.x,t);
 if(puff){
  // These values are constant or linear across the puff. Transport
  // them with the corners instead of spinning every layer per pixel.
  let turn=vec2f(cos(phi),sin(phi));
  o.uv=vec2f(dot(uv,turn),uv.y*turn.x-uv.x*turn.y);
  // Fade only the finest octave to its mean as its cells fall below
  // one pixel. The depth is shared by all corners, including stereo.
  let depth=max(.001,dot(p-camera.at,camera.forward));
  let radiusPx=sz*camera.resolution.y/max(.001,depth*camera.fov);
  o.fine=smoothstep(8.,18.,radiusPx);
  if(kind!=0u){
   o.more.y=f32(plumeLights(p,sz));
   if(kind==16u){
    o.bits.x=.84+.41*uv.y-.24*uv.x;
   }else{
    let sunDir=vec2f(dot(cityFxSun.xyz,camera.right),dot(cityFxSun.xyz,camera.up));
    o.bits.x=dot(sunDir,uv)+.33*uv.y;
   }
  }
 }
 return o;
}
fn stampVapor(i:u32){
 let cell=vec2u(i&63u,i>>6u);
 let a=vec2f(cell)-vec2f(32.);
 // Join opposite edges for time-advected jets. Ordinary puffs and
 // propellant stay in the interior and retain the exact cloudN lattice.
 let b=select(a+1.,vec2f(-32.),cell==vec2u(63u));
 let corners=vec4f(cityFxHash(a),cityFxHash(vec2f(b.x,a.y)),cityFxHash(vec2f(a.x,b.y)),cityFxHash(b));
 textureStore(vaporCorners_next_,vec3u(cell,0u),corners);
}
fn draftNoise(p:vec2f)->f32{
 let i=floor(p);let f=fract(p);let a=f*f*(3.-2.*f);
 let cell=(vec2i(i)+vec2i(32))&vec2i(63);
 let q=textureLoad(vaporCorners,vec3i(cell,0),0);
 return mix(mix(q.x,q.y,a.x),mix(q.z,q.w,a.x),a.y);
}
fn fragment(c:VertexOutput)->vec4f{
 let k=u32(round(c.bits.w));let uv=c.uv;let f=c.bits.x;
 let phi=c.bits.z;
 if(k==0u||k==1u||k==13u){
  let r2=dot(uv,uv);
  if(r2>=.998*.998){discard;}
  let radius=sqrt(r2);
  let edge=1.-smoothstep(.757,.998,radius);
  // Even the densest possible noise cannot exceed this opacity.
  let opacity=c.bits.y*edge;
  if(opacity<select(.006,.00004,k==0u)){discard;}
  var w=draftNoise(uv*3.+phi)*.6+draftNoise(uv*7.-phi)*.27+.065;
  if(c.fine>0.){w+=.13*c.fine*(draftNoise(uv*17.)-.5);}
  let rim=radius+.8*(w-.5);
  if(k==0u){
   var alpha=(1.-smoothstep(.12,.96,rim))*opacity;
   // Two translucent layers, compensated for the wider footprint.
   if(c.more.x<0.){alpha+=.84*alpha*(1.-alpha);}
   if(alpha<.00004){discard;}
   let fire=mix(vec3f(8.,4.8,.93),vec3f(2.8,.184,.009),clamp(rim+f*.76,0.,1.));
   return vec4f(fire*alpha,alpha);
  }
  var alpha=(1.-smoothstep(.13,.97,rim))*opacity;
  if(alpha<.006){discard;}
  alpha*=smoothstep(.006,.014,alpha);
  if(c.more.x<0.){alpha+=.84*alpha*(1.-alpha);}
  if(alpha<.00004){discard;}
  let day=1.-nightfall();
  let ridge=c.bits.x+.59*(w-.5);
  let soot=abs(c.more.x)>.5&&c.more.x<1.5;
  let low=select(vec3f(.245,.169,.106),vec3f(.037,.032,.033),soot);
  let high=select(vec3f(.94,.788,.62),vec3f(.163,.151,.139),soot);
  var smoke=mix(low,high,smoothstep(-.41,.77,ridge))*(.221+.779*day);
  if(k==13u){smoke=mix(vec3f(.66,.95,1.07),vec3f(.053,.105,.18),nightfall());}
  smoke+=maskedFirelight(c.at,-camera.forward,u32(round(c.more.y)))*.18;
  return vec4f(smoke*alpha,alpha);
 }
 if(k==16u){
  let radius=length(uv);
  let edge=1.-smoothstep(.747,.996,radius);
  if(c.bits.y*edge<.0005){discard;}
  var swirl=draftNoise(uv*2.6+phi)*.61+draftNoise(uv*5.7-phi)*.26+.065;
  if(c.fine>0.){swirl+=.13*c.fine*(draftNoise(uv*14.+phi)-.5);}
  let r=radius+1.014*(swirl-.5);
  let alpha=(1.-smoothstep(.025,.981,r))*c.bits.y*edge;
  if(alpha<.0005){discard;}
  var smoke=mix(vec3f(.63,.61,.551),vec3f(.062,.087,.117),nightfall())*(c.bits.x+.33*swirl);
  smoke+=maskedFirelight(c.at,-camera.forward,u32(round(c.more.y)))*.24;
  return vec4f(smoke*alpha,alpha);
 }
 let l=length(uv);
 var a=1.-smoothstep(.28,1.,l);var rgb=vec3f(1.);
 if(k==17u){
  let along=clamp(uv.x,0.,c.more.x);
  let t=along/max(.34,c.more.x);
  let line=vec2f(uv.x-along,uv.y);
  // The primer is visible at the lip for an instant. Its lopsided
  // orange rim opens as the core cools, leaving the departing round
  // visible against the sky. Keep the flash on the original axis.
  if(dot(line,line)>.764){discard;}
  let flow=vec2f(uv.x*4.63-3.7*f,uv.y*5.18)+phi;
  let grain=draftNoise(flow);
  let curl=draftNoise(flow*2.341+vec2f(2.86*f,-phi));
  let fuel=.706*grain+.294*curl;
  let radius=length(line);
  let lip=max(.0,radius+.334*(fuel-.5));
  let r=lip/(.62+.264*t+.187*f);
  let core=exp(-36.3*r*r);
  let open=1.-smoothstep(.47,.98,t)*smoothstep(.26,.71,c.more.x);
  let crown=(1.-smoothstep(.036,.163,abs(r-.263-.211*f)))*smoothstep(.17,.685,curl);
  let tongue=exp(-6.3*r*r)*(.157+.843*smoothstep(.24,.81,grain));
  let hot=1.-.895*smoothstep(.114,.513,f);
  let flash=min(.972,.93*core+.593*tongue+.183*crown)*open;
  rgb=mix(vec3f(3.74,.391,.015),vec3f(10.6,5.36,1.51),min(1.,core+.092*crown)*hot);
  a=c.bits.y*flash*hot*(1.-f*f)*(1.-smoothstep(.586,.864,radius));
 }
 if(k==18u&&c.more.y<0.){
  // Hand-launched rocket. The incandescent throat is narrower than
  // the nozzle. Hot gas mixes into a turbulent outer plume, exposed
  // for a finite length even when viewed almost exactly end-on.
  let axial=clamp(uv.x,0.,c.more.x);
  let t=axial/max(.27,c.more.x);
  let local=vec2f(uv.x-axial,uv.y);
  if(dot(local,local)>.784){discard;}
  let gust=draftNoise(vec2f(t*5.72-phi*.211,uv.y*7.66+phi*.053))-.5;
  let r=length(local+vec2f(0.,gust*.231*t));
  let width=.152+.258*t+.155*gust*t;
  let nozzle=exp(-51.*dot(uv,uv));
  let axialHeat=exp(-4.66*r*r/(width*width));
  let end=1.-smoothstep(.19+.18*gust,1.,t);
  let flare=exp(-8.72*r)*(.561+.367*gust)*(1.-t);
  let hot=clamp(.177+nozzle+.67*axialHeat*end+.234*gust,0.,1.);
  rgb=mix(vec3f(3.18,.347,.017),vec3f(11.7,6.56,1.73),hot*hot);
  a=min(.975,.847*nozzle+.697*axialHeat*end+flare)*c.bits.y*(1.-smoothstep(.57,.852,r));
 }
 if(k==18u&&c.more.y>=0.){
  // A narrow, white-hot jet opens into a ragged amber shear layer.
  // It is a single continuous surface from the nozzle to the wake.
  let lengthPx=c.more.x;
  let axial=clamp(uv.x,0.,lengthPx);
  let station=axial/max(.19,lengthPx);
  let phase=station*11.8-phi;
  let rough=draftNoise(vec2f(phase,uv.y*5.41+phi*.07))-.5;
  let bend=.069*station*sin(phase)+.127*station*rough;
  let dist=length(vec2f(uv.x-axial,uv.y+bend));
  let hot=1.-smoothstep(.014,.98,station);
  let width=.279+.35*station+.061*sin(phase)+.309*rough*station;
  let radius=dist/max(.18,width);
  let core=exp(-4.7*radius*radius);
  let haze=exp(-4.91*dist);
  let collar=exp(-21.*max(0.,uv.x*uv.x+uv.y*uv.y));
  let heat=clamp(.14+.799*core+.377*hot+.087*rough,0.,1.);
  rgb=mix(vec3f(5.8,.567,.013),vec3f(18.,11.8,5.13),heat*heat);
  a=min(.992,.63*core*hot+.69*collar+.417*haze*(1.-station)+.211*core*(1.-station*station));
  a*=c.bits.y*(1.-smoothstep(.722,1.,dist))*(1.-smoothstep(.821,.998,abs(uv.y)));
  if(c.more.y>.5){
   let pulse=.795+.178*sin(station*30.1-phi*.241);
   let collar2=1.-smoothstep(.118,.392,dist);
   let column=exp(-10.31*dist*dist)*(.68+.239*rough);
   let after=mix(vec3f(6.93,1.074,.224),vec3f(1.94,2.57,4.29),smoothstep(.0,.689,station));
   rgb=mix(after,mix(vec3f(8.99,3.11,.82),vec3f(4.386,6.01,9.61),station),core*pulse);
   a=c.bits.y*(pulse*column+.371*collar2+.173*core)*(.154+hot*.831)*(1.-smoothstep(.57,.96,dist));
  }
 }
 if(k==19u){
  let along=clamp(uv.x,0.,c.more.x);
  let t=along/max(.06,c.more.x);
  let w=draftNoise(vec2f(c.more.y-.42*t,uv.y*.683+phi*.03));
  let y=uv.y+(w-.5)*(.173+.33*f);
  let d=length(vec2f(uv.x-along,y));
  a=(1.-smoothstep(.065,.958,d))*c.bits.y*(1.-f)*(1.-f)*(.742+.391*w)*(1.-smoothstep(.798,.997,abs(uv.y)));
  rgb=mix(vec3f(.794,.788,.737),vec3f(.091,.113,.137),nightfall())*(.927+.081*y+.181*w);
  rgb+=vec3f(.488,.158,.043)*(1.-smoothstep(.01,.31,f));
 }
 ${droplet}
 if(k==20u){
  // An incandescent grain leads a tapering exposure trail. Its
  // cool tail follows its actual trajectory back toward the bore.
  let along=clamp(uv.x,0.,c.more.x);
  let head=1.-along/max(.17,c.more.x);
  let d=length(vec2f(uv.x-along,uv.y));
  let core=1.-smoothstep(.0,.92,d/(.31+.69*head));
  a=core*(.146+.854*head)*c.bits.y*(1.-f*f);
  rgb=mix(vec3f(5.03,.55,.052),vec3f(14.7,7.4,1.48),head*(1.-f));
 }
 if(k==2u){rgb=vec3f(7.,2.15,.29);a*=1.-f;}
 if(k==3u||(k==4u&&c.more.x>.5)){
  let skew=c.bits.y-.5;
  let u=uv.x+uv.y*skew*.64;
  let v=uv.y+uv.x*.19;
  let outline=max(max(abs(u)*.89,abs(v)),max(u+.67*v,-.84*u-.92*v)-.174);
  a=(1.-smoothstep(.586,.773,outline))*(1.-f*f);
  let split=smoothstep(-.04,.04,v+.26*u+.52*skew);
  let turn=.5+.5*sin(phi*1.43);
  let face=mix(.24+.76*turn,1.48-.91*turn,split);
  let daylight=1.-.79*nightfall();
  rgb=cityFxPaint[u32(round(c.more.x))].rgb*(.51+.92*c.bits.y)*face*daylight;
  if(k==4u){
   let flash=smoothstep(.964,.999,turn)*(.37+.63*split);
   rgb=(vec3f(.17,.243,.276)*face+vec3f(3.5,3.66,3.73)*flash)*daylight;
   a*=.41+.54*flash;
  }
 }else if(k==4u){rgb=vec3f(.72,1.25,1.4);a*=.89*(1.-f);}
 if(k==5u){a=(1.-smoothstep(.0,.105,abs(l-.84)))*pow(1.-f,2.)*.53;rgb=mix(vec3f(3.,1.04,.17),vec3f(.21,2.2,4.),c.more.x);}
 if(k==21u){
  if(l>=1.){discard;}
  let n=.61*draftNoise(uv*3.+phi)+.28*draftNoise(uv*7.-phi)+.11*draftNoise(uv*13.+phi);
  let rim=l+.69*(n-.5);
  let edge=1.-smoothstep(.68,.997,l);
  a=(1.-smoothstep(.04,.995,rim))*edge*(1.-f*f)*.712;
  let ash=mix(vec3f(1.46,.029,.008),vec3f(.592,.098,.061),smoothstep(.064,.95,f));
  rgb=ash*(.73+.62*n+.194*uv.y)*(1.-.7*nightfall()*smoothstep(.06,.66,f));
 }
 if(k==22u){
  let glow=exp(-5.9*l)*.93;
  let crossglow=exp(-abs(uv.x*uv.y)*92.)*exp(-l*5.23);
  let tip=1.-smoothstep(.0,.174,l);
  a=min(1.,tip+.83*crossglow+glow)*c.bits.y*(1.-smoothstep(.66,1.,l));
  rgb=mix(vec3f(10.9,.456,.052),vec3f(17.6,9.17,3.06),tip);
 }
 if(k==15u){
  let crossglow=exp(-abs(uv.x*uv.y)*88.)*exp(-l*4.1);
  a=(crossglow*.89+exp(-l*4.86)*.75)*c.bits.y;
  rgb=vec3f(7.9,4.32,.41);
 }
 if(k==14u){let h=abs(uv.y);a=(1.-smoothstep(.03,1.,h))*c.bits.y;rgb=mix(vec3f(1.62,3.3,4.1),vec3f(.134,.53,1.36),smoothstep(.01,.71,h));if(c.more.x>.5){rgb=rgb.zyx*vec3f(1.13,.55,.26);}}
 if(k==25u){
  let rad=.83-.56*f;
  let rim=1.-smoothstep(.008,.066,abs(l-rad));
  let halo=1.-smoothstep(.03,.25,abs(l-rad));
  let pin=1.-smoothstep(.015,.096+.075*f,l);
  let rays=exp(-abs(uv.x*uv.y)*95.)*exp(-l*5.1);
  a=clamp(.29*halo+.72*rim+pin+rays*.64,0.,1.)*c.bits.y;
  rgb=mix(vec3f(1.38,.31,3.4),vec3f(.18,2.95,4.),f)+vec3f(3.)*pin;
 }
 if(k==26u){
  let rim=1.-smoothstep(.004,.042+.049*f,abs(l-.89));
  let shell=1.-smoothstep(.0,.19,abs(l-.89));
  let heart=(1.-smoothstep(.0,.73,l))*(1.-smoothstep(.0,.57,f));
  a=min(1.,rim+.43*shell+heart)*(1.-f)*c.bits.y;
  rgb=mix(vec3f(.33,2.9,4.4),vec3f(1.71,.12,3.5),f)+vec3f(2.)*heart;
 }
 if(k==6u&&c.more.x==244.){
  let v=abs(uv.y);
  let core=1.-smoothstep(.052,.2,v);
  let power=c.bits.y;
  let phase=uv.x*23.-camera.time*19.;
  let coil=1.-smoothstep(.016,.16,abs(v-abs(.63*sin(phase))));
  a=min(1.,(1.-smoothstep(.06,1.,v))+.35*power*coil)*(1.-smoothstep(.9,1.,f));
  let hue=mix(vec3f(.94,.055,3.8),vec3f(.085,2.27,4.6),power*power);
  rgb=mix(hue*(1.+.46*coil),vec3f(5.,3.4,6.),core);
 }else if(k==6u&&c.more.x==3.){
  // Live flickering blue-cyan propane pilot flame at the igniter nozzle.
  let h=clamp(uv.y*.5+.5,0.,1.);
  let flicker=draftNoise(vec2f(uv.x*2.3,h*4.8-camera.time*13.))-.5;
  let taper=max(.04,(1.-pow(h,1.4))*(.72+.28*smoothstep(0.,.27,h)));
  let dx=(uv.x+flicker*.31*h)/taper;
  let dy=h-.22;
  let drop=length(vec2f(dx,dy*1.15));
  let core=1.-smoothstep(.04,.58,drop);
  let halo=1.-smoothstep(.12,1.02,drop);
  let flare=c.bits.x;
  a=clamp(halo*.72+core*.68,0.,1.)*smoothstep(0.,.1,h)*(1.-smoothstep(.82,1.,h))*c.bits.y;
  let cyan=mix(vec3f(.023,.53,3.9),vec3f(.24,2.2,6.1),core);
  rgb=(cyan+vec3f(1.2,1.3,1.5)*core*core*flare)*(1.+.35*flicker);
 }else if(k==6u&&c.more.x==2.){
  // Roaring pressurized flame cone: white-blue throat -> incandescent yellow-orange -> crimson tongues.
  let along=clamp(uv.x/c.bits.z,0.,1.);
  let across=uv.y/c.more.y;
  // Advect the fine tongues with the broad eddies. The nozzle stays
  // steady while air entrained farther out breaks up the hot core.
  let flow=vec2f(along*5.7-camera.time*10.8,across*2.3);
  let roll=draftNoise(flow+vec2f(0.,along*1.8))-.5;
  let tongue=draftNoise(flow*vec2f(1.94,2.7)+vec2f(roll*1.6,roll+camera.time*2.1))-.5;
  let wisp=draftNoise(flow*vec2f(4.3,4.6)+vec2f(2.1*tongue,roll*3.1))-.5;
  let turb=roll*.64+tongue*.24+wisp*.12;
  let curl=smoothstep(.04,.86,along);
  let yWarp=abs(across+(.12+.68*curl)*turb);
  let edge=yWarp-(.13+.43*curl)*tongue-(.07+.32*curl)*wisp;
  let outer=(1.-smoothstep(.12,.79+.31*roll,edge))*(1.-smoothstep(.61,1.,along-.39*turb));
  let inner=(1.-smoothstep(.015,.39+.24*roll,edge))*(1.-smoothstep(.42,.94,along-.28*turb));
  let throat=(1.-smoothstep(.21,.38,along-.12*roll))*(1.-smoothstep(.19,.79,yWarp));
  let body=mix(vec3f(3.5,.65,.014),vec3f(8.6,2.9,.24),clamp(inner+.32*turb,0.,1.));
  let hot=mix(body,vec3f(11.5,6.4,1.8),inner*inner*(1.-along)*(.68+.53*turb));
  rgb=mix(hot,vec3f(.17,1.66,5.3),throat);
  a=min(1.,outer*.78+inner*.65+throat*.85)*(1.-smoothstep(.62,1.,f))*c.bits.y;
  a*=(1.-smoothstep(.78,1.,abs(across)))*(1.-smoothstep(.91,1.,along));
 }else if(k==6u){
  a=(1.-abs(uv.y))*select(1.-f,(1.-smoothstep(.62,1.,f))*c.bits.y,c.more.x==1.);
  rgb=vec3f(.43,4.5,5.7);
 }
 if(k==7u){rgb=mix(vec3f(9.,6.,3.),vec3f(4.,.3,.02),l);a=1.-smoothstep(.33,1.,l);}
 if(k==8u){rgb=vec3f(4.,.042,.006);a=1.-smoothstep(.34,.76,l);}
 if(k==10u){rgb=mix(vec3f(.002,.002,.014),vec3f(.09,2.,4.),smoothstep(.53,.69,l));a=1.-smoothstep(.68,.94,l);}
 if(k==12u){rgb=vec3f(.14,3.7,6.3);a*=1.-f;}
 // A small opacity still carries substantial energy at the nozzle.
 if(a<.00004){discard;}
 return vec4f(rgb*a,a);
}
`;
