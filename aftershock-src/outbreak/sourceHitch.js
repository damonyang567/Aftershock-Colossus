// Outbreak hitch.js. Keep the ring and its pickup point on one legal stride.
function dist(a,b){
  const x=a[0]-b[0],z=a[1]-b[1];
  return Math.sqrt(x*x+z*z);
}

// A cut, lamp and pickup wrap the same shoulder in different poses.
// Only an attached ring gets the spill, never a later drop or a preview.
const rides=new WeakMap();
const shoulderKey=a=>a.body||a.p.body||a;
export function spillHitch(a,now){
  const lift=rides.get(shoulderKey(a));
  if(lift?.carrier)lift.spillAt=now;
}

// Hitch a ride. Only a fresh, far keepsake can catch a passing shoulder.
// A close one never wakes up just because the player ran the other way.
export function canHitch(g,drop,nav,inside){
  if(!drop||drop.until!=null&&Math.fround(g.time)>=Math.fround(drop.until))return false;
  const run=g.runStats,q=g.quest;
  return g.wave>=7&&g.state==='wave'&&g.plan&&!g.plan.pack&&!g.plan.heavy&&!g.boss&&!g.carillon&&
    run&&!run.coop&&!run.demo&&!run.rushHour&&!g.coop&&!g.bot&&!g.benchmark&&
    g.health>0&&!g.downTime&&!g.ride&&!g.car&&!g.stumble&&!g.cycle&&!g.portalDelay&&
    g.world?.vesper&&!inside?.(g.p)&&!inside?.(drop.p)&&nav?.open&&nav.move&&nav.visible&&
    !q?.recording&&!q?.firstLight&&!q?.calls?.left&&!q?.skip?.joined&&!q?.skip?.delivering&&
    !g.rainCheck?.active&&!g.parade?.race&&!g.parade?.pass&&!g.highWater?.current&&
    !g.undertow?.call&&!g.windfalls?.pinwheel?.current&&!drop.call&&!drop.fork&&drop.gold==null;
}

function upright(g,a,inside,spill=false){
  return (a.kind==='walker'||a.kind==='sprinter')&&!a.special&&!a.dead&&!a.boss&&!a.entry&&
    !a.crossing&&!a.repulse&&!a.body?.bowled?.repulse&&(spill||!(a.frozenUntil>g.time))&&
    !inside?.(a.p)&&a.chasedAt!=null;
}

function shoulder(g,nav,p,d,inside){
  let closest=6.5**2,carrier;
  for(const a of g.actors){
    if(!a.p)continue;
    const u=a.p[0]-p[0],v=a.p[1]-p[1],gap=u*u+v*v;
    if(gap>closest||!upright(g,a,inside))continue;
    const x=g.p[0]-a.p[0],z=g.p[1]-a.p[1],range=x*x+z*z;
    if(range>d*d||range<13*13||x*Math.sin(a.yaw)+z*Math.cos(a.yaw)<.7*Math.sqrt(range)||
       !nav.open(...a.p)||!nav.visible(p,a.p)||!nav.visible(g.p,a.p))continue;
    closest=gap;carrier=a;
  }
  return carrier;
}

// The real pickup point moves with its ring. Check each stride against
// the player's walk grid, including doors and the district crossing.
function roll(g,nav,p,to,d,step,inside){
  const gap=dist(p,to),t=Math.min(1,step/(gap||1)),n=Math.ceil(t*gap/.18);
  // A stationary shoulder still needs a deck under the ring. The
  // player's sightline to p was already tested at the start of the step.
  if(!n)return nav.open(...p)&&!(g.world.portal&&dist(p,g.world.portal)<2.5)?p:undefined;
  const dx=(to[0]-p[0])*t,dz=(to[1]-p[1])*t,q=p.slice();
  if(p.y!=null)q.y=p.y;
  const sx=dx/n,sz=dz/n;
  // A blocked substep absorbs the skip. Never let a later slide around
  // a jamb compensate for an illegal first step, or move the real ring.
  for(let i=1;i<=n;i++){
    nav.move(q,sx,sz);
    if(Math.abs(q[0]-p[0]-sx*i)>.001||Math.abs(q[1]-p[1]-sz*i)>.001||
       inside?.(q)||g.world.portal&&dist(q,g.world.portal)<2.5||
       !nav.open(...q)||!nav.visible(g.p,q))return;
  }
  const reach=dist(g.p,q);
  if(reach>d+.001||reach<7.5||!nav.visible(p,q))return;
  return q;
}

export function hitch(g,drop,nav,dt,H,inside){
  const {p,lift}=drop;
  if(!lift||!(dt>0))return;
  const d=dist(g.p,p);
  if(lift.wave!==g.wave||!canHitch(g,drop,nav,inside)||d<7.5||!nav.visible(g.p,p))return drop.lift=null;
  const searching=!lift.carrier&&!lift.to;
  if(searching){
    if(d<16||Math.fround(g.time+5)>=Math.fround(drop.until))return drop.lift=null;
    lift.carrier=shoulder(g,nav,p,d,inside);
    if(!lift.carrier)return;
    rides.set(shoulderKey(lift.carrier),lift);
  }
  const a=lift.carrier;
  if(a){
    // Pickups step before traps. A group catch earns the kill's single
    // skip on the next 20 Hz step. Ordinary ice and shoves still detach.
    const spill=a.frozenUntil>g.time&&lift.spillAt!=null&&g.time>=lift.spillAt&&g.time-lift.spillAt<=.05+1e-8;
    // shoulder() already checked both rays and the shorter 6.5 m leash
    // on attachment. Recheck a live carrier on every subsequent step,
    // including the one on which it would release the token.
    if(!a.dead&&!searching&&(!upright(g,a,inside,spill)||!g.actors.includes(a)||
       dist(a.p,p)>7||!nav.visible(g.p,a.p)||!nav.visible(p,a.p)))return drop.lift=null;
    if(a.dead||spill||d<=13){
      // A single skip towards the player. Its landing is fixed at release.
      const k=Math.min(8,d-7.6)/d;
      if(k<=0)return drop.lift=null;
      lift.to=[p[0]+(g.p[0]-p[0])*k,p[1]+(g.p[1]-p[1])*k];
      lift.span=d*k;lift.from=lift.height;lift.carrier=null;
    }else{
      lift.height=Math.min(1,lift.height+dt*5);
    }
  }
  const q=roll(g,nav,p,lift.to||a.p,d,dt*(lift.to?12:18),inside);
  if(!q)return drop.lift=null;
  const y=H(...q,q);
  if(!Number.isFinite(y))return drop.lift=null;
  drop.p=q;drop.y=y;
  if(lift.to){
    const u=dist(q,lift.to)/lift.span;
    if(u<.001)return drop.lift=null;
    lift.height=lift.from*u+.7*Math.sin(u*Math.PI);
  }
}
