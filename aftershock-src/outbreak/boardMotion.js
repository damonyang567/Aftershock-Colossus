// Outbreak src/windows.js. Keep the strike, release, vault keyframes
// and landing blend on the authoritative clock.
import {zombiePace} from './encounters.js';
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
var ease3 = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
var ramp3 = (t, a, b) => ease3((t - a) / (b - a));
var release2 = 0.79;
var cycle = 1.08;
const heights=[.293,.524,.761],slopes=[.072,-.115,.045];
export const boardHeight=(w,i)=>w.h*heights[i];
export const boardSlope=i=>slopes[i];
export const plankGrip=.31,plankStrain=.48;
// The arc spends the rest of the first rip recoiling along the checked
// approach. Hold the peak through the stun, then lean in for row two.
export const arcPeak=.91;
var crawl = [
  [0, -0.51, 0.26, 0.28, -0.55, -0.57, -0.56, -0.71],
  [0.23, -0.42, 0.14, 0.87, -0.57, -0.62, -0.61, -0.7],
  [0.49, -0.28, 0.4, 1.15, -0.19, -0.56, -0.41, -0.62],
  [0.73, -0.06, 0.49, 1.32, 0.115, -0.31, -0.15, -0.52],
  [0.93, 0.21, 0.43, 1.12, 0.13, 0.17, 0.12, -0.48],
  [1.16, 0.49, 0.55, 0.81, 0.08, 0.52, 0.14, -0.19],
  [1.39, 0.78, 0.52, 0.61, -0.14, 0.96, 0.12, 0.19]
];
function vault(e, t) {
  const { w: w2 } = e, porch2 = w2.porch;
  const last = crawl.at(-1), span3 = porch2 ? 1.03 : 0.67;
  const u = clamp((t - last[0]) / span3), drop = w2.ground - w2.sill;
  if (t < last[0]) {
    let i = 1;
    while (t > crawl[i][0]) i++;
    const a = crawl[i - 1], b = crawl[i], f = (t - a[0]) / (b[0] - a[0]);
    for (let j = 1; j <= 7; j++) e.rig[j] = mix(a[j], b[j], f);
  } else {
    const r = e.rig, land = drop + 0.61, hop = porch2 ? Math.sin(Math.PI * u) : 0;
    r[1] = mix(last[1], w2.exit, u);
    r[2] = mix(last[2], land, u * u) + hop * 0.56;
    r[3] = mix(last[3], 0.96, u) + hop * 0.22;
    r[4] = mix(last[4], drop + 0.075, u * u) + hop * 0.91;
    r[5] = mix(last[5], w2.exit + 0.22, u);
    r[6] = mix(last[6], drop + 0.105, u * u) + hop * 0.49;
    r[7] = mix(last[7], w2.exit - 0.34, u);
  }
  e.blend = 1 - ramp3(t, last[0] + span3, last[0] + span3 + 0.32);
  e.brace = ramp3(t, 0, 0.23) * (1 - ramp3(t, 0.67, 1.15));
  e.sway = 0.076 * Math.sin(t * 5.8) * e.blend;
  return e.blend <= 0;
}
function animate(a) {
  const e = a.entry, { w: w2, time: t, rig: r } = e;
  if (e.vault) {
    if (vault(e, t)) return true;
  } else if (e.arc) {
    const kick = ramp3(t, release2-.045, arcPeak) * (1-ramp3(t, arcPeak+.05, cycle));
    r[1] = -.51-.34*kick;
    r[2] = .26-.065*kick;
    r[3] = .28-.64*kick;
    r[4] = -.55;
    r[5] = -.57-.16*kick;
    r[6] = -.56;
    r[7] = -.71-.21*kick;
    e.sway = -.085*kick;
  } else {
    const lean = ramp3(t, -0.38, 0.1), reach4 = ramp3(t, 0.03, 0.41), strike = ramp3(t, 0.68, release2);
    // Palm hits, the first nail slips, then the shoulders take the load.
    // Drive the hands, plank mesh and ray box with the same two weights.
    const knock=ramp3(t,plankGrip,.35)-ramp3(t,.35,.415);
    const pull=.56*ramp3(t,.42,.55)-.19*ramp3(t,.55,.6)+.63*ramp3(t,.6,.68);
    const rest2 = ramp3(t, release2, cycle), weight2 = 1 - rest2;
    e.grip = reach4 * weight2;
    e.heave = (pull - strike) * weight2;
    e.shove = (strike + .16*knock) * weight2;
    e.sway = (e.row === 1 ? -1 : 1) * (0.095 * e.heave - 0.069 * e.shove + 0.033 * Math.sin(6 * t));
    r[1] = -0.51 - 0.34 * (1 - lean) + 0.115 * e.grip - 0.128 * e.heave + 0.063 * e.shove;
    r[2] = 0.26 + (boardHeight(w2, e.row) - 0.78) * 0.33 * e.grip - 0.091 * e.shove;
    r[3] = 0.28 + 0.18 * e.grip - 0.31 * e.heave + 0.34 * e.shove;
    r[4] = -0.55;
    r[5] = -0.57;
    r[6] = -0.56;
    r[7] = -0.71;
  }
  a.p[0] = w2.p[0] + w2.n[0] * r[1];
  a.p[1] = w2.p[1] + w2.n[1] * r[1];
  e.base = mix(w2.ground, w2.sill + r[2] - 0.888 * a.scale, e.blend);
  return false;
}

// The authority keeps elapsed 0.1 ms units in the exact action argument.
// Packing the site and *starting* row alongside elapsed time means a new
// writer never has to infer which plank is in flight from an old count.
export const boardAction=13;
// Eight site strides leave the row and elapsed digits intact. Even a
// charged pull at the last opening is still an exact float32 integer.
export const arcPull=8*400000;
export const openingOf=e=>Math.floor(e.actionArg/400000)&7;
export const startingRows=e=>Math.floor(e.actionArg/100000)&3;
export const elapsedFor=e=>(e.actionArg%100000)/10000;
export const plankRelease=release2,plankCycle=cycle;
export function windowPose(s,e,offset=0){
 const rows=startingRows(e),t=elapsedFor(e)+offset;
 const q=s.pose??={w:s,blend:1,rig:[],brace:0};
 // An empty opening starts the donor vault 34 cm closer to the sill.
 // Walk this short distance from the same concealed mark first.
 const start=rows?.38:.34/Math.max(.4,e.speed);
 const running=Math.max(0,t-start);
 const torn=Math.min(rows,Math.floor((running+1e-7)/cycle));
 q.blend=1;q.brace=q.grip=q.shove=q.heave=0;
 q.vault=torn===rows;
 q.row=rows-torn-1;
 q.time=q.vault?Math.max(0,t-start-rows*cycle)*zombiePace:t-start-torn*cycle;
 const released=!q.vault&&q.time+1e-7>=release2;
 q.expected=Math.max(0,rows-torn-Number(released));
 q.arc=released&&q.row===2&&e.actionArg>=arcPull;
 const a=s.rigActor??={entry:q,p:[0,0],scale:1};
 q.done=animate(a);
 if(!rows&&t<start){
  q.rig[1]=-.85+.34*t/start;
  a.p[0]=s.x+s.n[0]*q.rig[1];a.p[1]=s.z+s.n[1]*q.rig[1];
 }
 if(q.done){a.p[0]=s.landing.x;a.p[1]=s.landing.z;}
 return a;
}
const poses=new WeakMap();
export function bindWindow(e,s){poses.set(e,s);}
export function windowEntry(e){return e?.action===boardAction?poses.get(e)?.pose:null;}
