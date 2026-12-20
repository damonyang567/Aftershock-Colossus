import {keepsakes,rotation,rewards} from './rewards.js';
import {placement} from './placement.js';
import {prepareDrop} from './collectPrint.js';

// Outbreak windfallView. The eight existing vec4s carry the medal, aura,
// two landing rings and the optional diamond. Convert the palette once
// here so the glow shader can use linear RGB directly.
const poses=new Float32Array(32);
export const dropBytes=new Uint8Array(poses.buffer);
const clamp=n=>Math.min(1,Math.max(0,n));
function smooth(n){
 const x=clamp(n);
 return x*x*(3-2*x);
}
function distance(x,z){
 return Math.sqrt(x*x+z*z);
}
function linear(n){
 return n<=10?n/3294.6:((n/255+.055)/1.055)**2.4;
}
function dye(hex){
 const n=parseInt(hex.slice(1),16);
 return [linear(n>>16),linear((n>>8)&255),linear(n&255)];
}
const gold=dye('#ffe268'),sky=dye('#b6e8ff'),late=dye('#ff894b');
const inks=Object.create(null);
for(const [i,kind] of Object.keys(keepsakes).entries()){
 inks[kind]={face:i*4,tint:dye(keepsakes[kind].tint),street:rotation.includes(kind)};
}
function row(i,x,y,z,w){
 poses[i]=x;poses[i+1]=y;poses[i+2]=z;poses[i+3]=w;
}
function rgba(i,rgb,a){
 row(i,rgb[0],rgb[1],rgb[2],a);
}
function pack(drop,ink,x,z,px,pz,age,left){
 const prefs=typeof me==='undefined'?null:me;
 const still=prefs?.reduceMotion,steady=still||prefs?.reduceFlashing;
 const t=still?0:age,y=drop.y;
 // Ease into the original 11 rad/s warning instead of snapping the medal
 // to a different size and brightness on the five-second boundary.
 const warn=smooth((5-left)*2);
 let pulse=steady ? .6 : .64+.18*Math.sin(t*4);
 if(warn&&!steady)pulse+=warn*(.5+.5*Math.sin(t*11)-pulse);
 const loaded=drop.charged,rock=loaded?Math.sin(8*t):0;
 // A single overshoot settles at the end of the landing grace. Keep the
 // printed shield and the clock steady while the token springs into view.
 const rise=still?1:clamp(t/.38),settle=(1-rise)*(1-rise);
 const scale=smooth(left/(drop.call ? .32 : .09))*(1-.75*settle);
 const pop=steady?0:rise*settle;

 // Keep the floor contact fixed. Ease the face under the sight during
 // the last stride, retaining the donor's distance and lift endpoints.
 const d=distance(x-px,z-pz),near=smooth((5-d)/3.8);
 const lift=drop.lift,height=lift?.height||0,steps=lift?.carrier?.gait?.steps;
 const sway=height&&!still?height*Math.sin(steps==null?t*8:steps*Math.PI):0;
 const street=ink.street&&!lift;
 const dip=street ? .43*(1-settle)*(1-near)*smooth((13-d)/5) : 0;
 const size=1-.47*near+.5*smooth((d-12)/24);
 const bob=.084*Math.sin(3.1*t);
 const h=y+1.12-dip-.45*near-.55*settle+bob+1.66*height+.085*sway+1.25*pop;
 row(0,x,h,z,scale*size*(1+3*pop+warn*(.13*pulse-.08)));
 row(4,(street ? .24 : .42)*Math.sin(t*2.2),still?0:.105*Math.cos(1.8*t)+.46*rock+.16*sway,
  ink.face+(drop.call?.index||0),y+.096);
 // The halo and its rim glints turn together. Keep the carried
 // wings aligned with the carrier, and the charged bell on its hanger.
 const spin=height ? .16*sway : drop.call ? .84*t+.13*Math.sin(t*2) : .33*Math.sin(t*2);
 const halo=loaded?3+.55*Math.abs(rock):ink.street?2.44+.52*pulse:2.22;
 row(8,halo,height>.45?35:34,spin,.78+.55*pulse);
 rgba(12,ink.tint,.51+.52*pulse+1.55*pop);

 const fork=drop.fork,bonus=drop.gold>0;
 const segments=bonus&&drop.window>0?Math.min(40,Math.ceil(40*drop.gold/drop.window)):40;
 const tint=fork||drop.gold===0?sky:drop.call?gold:ink.tint;
 row(16,tint[0]+warn*(late[0]-tint[0]),tint[1]+warn*(late[1]-tint[1]),
  tint[2]+warn*(late[2]-tint[2]),(.44+.48*pulse)*scale);
 if(fork){
  const fx=fork.p[0],fz=fork.p[1],far=smooth((distance(fx-px,fz-pz)-3)/23);
  row(20,40,segments,1.65+.3*pulse,fork.y+.096);
  // A separate, counter-moving float keeps the printed number steady
  // even when the light starts pulsing faster just before expiry.
  row(24,fx,fork.y+.93+.58*far-.72*bob,fz,(.85+1.12*far)*scale);
  rgba(28,bonus?gold:sky,(.68+.3*pulse)*scale);
 }else{
  poses[20]=segments;poses.fill(0,21);
 }
 return poses;
}
export function landing(g){
 const falls=g?.running&&g.windfalls,drop=falls?.drop||falls?.station;
 if(!drop)return null;
 const inside=g.world?.house?.entered;
 if(inside?.has(g.p)&&!inside.has(drop.p))return null;
 const [x,z]=drop.p;
 if(falls.drop){
  const ink=inks[drop.kind];
  return ink?pack(drop,ink,x,z,g.p[0],g.p[1],g.time-drop.at,drop.until-g.time):null;
 }
 // A planted radio holds its last street angle until its clock expires.
 const prefs=typeof me==='undefined'?null:me;
 const steady=prefs?.reduceMotion||prefs?.reduceFlashing;
 const beat=steady ? .5 : .5+.5*Math.cos(falls.timers.radio*6);
 row(0,x,drop.y+.53,z,.57);
 row(4,0,0,inks.radio.face,drop.y+.086);
 row(8,2.4+beat,34,prefs?.reduceMotion?0:poses[10],1.3+beat);
 rgba(12,inks.radio.tint,.34+.4*beat);
 rgba(16,inks.radio.tint,.3+.38*(1-beat));
 poses[20]=40;poses.fill(0,21);
 return poses;
}

let stamp,tick=-1,began=0;
const uploaded=new Float32Array(poses.length);
export function clearCallMedal(){
 if(placement(stamp))destroy(stamp);
 stamp=null;tick=-1;
}
export function showCallMedal(w,eye){
 if(!stamp&&!w.pickups.length)return false;
 let a;
 for(let i=0;i<w.pickups.length;i++){
  const pickup=w.pickups[i];
  if(pickup.call&&pickup.until>w.time){a=pickup;break;}
 }
 if(!a){if(stamp)clearCallMedal();return false;}
 const ink=inks[rewards[a.kind]],p=eye||w.players?.[0];
 if(!ink||!p||!Number.isFinite(a.x+a.y+a.z+a.until+p.x+p.z)||
    typeof OffscreenCanvas==='undefined'||!prepareDrop()){
  if(stamp)clearCallMedal();
  return false;
 }
 // Only the picture can coast between 20 Hz ticks. The gold clock,
 // eligibility and claim position always come from the live pickup.
 const now=typeof time==='undefined'?w.time:time.now;
 if(w.time!==tick||now<began){tick=w.time;began=now;}
 const left=a.until-w.time-Math.min(.049,now-began);
 pack(a,ink,a.x,a.z,p.x,p.z,Math.max(0,18-left),left);
 const fresh=!placement(stamp);
 if(fresh)stamp=spawn({at:[1,0,0,0],'outbreak/visual/collectFace':true,'outbreak/visual/collectGlow':true});
 if(!fresh){
  let i=0;
  while(i<poses.length&&poses[i]===uploaded[i])i++;
  if(i===poses.length)return true;
 }
 gpu.writeBuffer(dropBytes);uploaded.set(poses);
 return true;
}
