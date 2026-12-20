import {emerging,entrySample} from '../emergence.js';
// The authority and the wardrobe use one physical scale. An explicit
// value from a recorded pose takes precedence over a class default.
export function brute(a) { return a.kind===2 || a.kind==='brute'; }
export function scaleOf(a) {
  const k=a.kind;
  if (a.scale>0 && Number.isFinite(a.scale)) return a.scale;
  if (brute(a)) return 1.31;
  if (k===4 || k==='bloater') return 1.06;
  if (k===6 || k==='heavy') return 1.39;
  return 1;
}

// Outbreak crawlPose.lower, sampled from the first leg wound. Keep
// secondary rays on the falling body while the knees give and the hands
// catch it. A subsequent hit changes hitAt without restarting the fall.
function ease(t,a,b) {
  const f=Math.max(0,Math.min(1,(t-a)/(b-a)));
  return f*f*(3-2*f);
}
function fallingLevel(a,head,now) {
  const age=now-(a.actionAt??a.hitAt),rest=head?.58:.35;
  if (!(age>=-.001 && age<.6)) return rest;
  const hip=.885-.425*ease(age,0,.29)-.339*ease(age,.25,.5);
  const land=ease(age,.12,.5),brace=Math.sin(Math.PI*ease(age,.3,.6));
  const pitch=land*(1.19+.17*brace);
  // Use the same head pivot and the centre of the shirt above the hip.
  const y=.13+hip+(head?.701:.185)*Math.cos(pitch)+(head?.046*land*Math.sin(pitch):0);
  return y+(rest-y)*ease(age,.5,.6);
}

// Splash rays and blade sweeps need a representative point on the body.
// In particular, check a runner's ribcage below a railing, not empty air
// at the old standing shoulder height.
export function levelFor(a,standing,now) {
  const head=standing>=1.4,k=a.kind;
  if(emerging(a)){
    const q=entrySample(a,now);
    if(q.blend){
      const h=q.head.y,upper=Math.max(h+.14,q.sides[0].palm.y+.054,q.sides[1].palm.y+.054);
      if((head?h+.14:upper)<=.002)return -Infinity;
      const level=head?h:Math.max(q.neck.y-.062,Math.min(upper*.5,.12));
      return a.y+scaleOf(a)*Math.max(.01,level);
    }
  }
  let y=standing;
  if (a.crawl) y=fallingLevel(a,head,now);
  else if (k===3 || k==='crawler') y=head?.82:.597;
  else if (k===5 || k==='burnt') y=head?.89:.73;
  else if (brute(a) && (a.action===2||a.action===3)) y-=.114;
  return a.y+scaleOf(a)*y;
}
