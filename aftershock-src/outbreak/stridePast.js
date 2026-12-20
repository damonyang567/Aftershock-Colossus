// Last Ride Out 2, simulation.js:3388–3411. Keep the donor's nearest
// shoulder, contact radius, lost motion, and deterministic slip intact.
export function stridePast(nav, p, dx, dz2, enemies, human = true) {
  let near6 = 0.67 + Math.hypot(dx, dz2), block;
  for (const a of enemies) {
    if (a.boss || a.entry || a.repulse || a.mothHeld || a.low || a.special && !human) continue;
    const x2 = a.p[0] - p[0], z2 = a.p[1] - p[1];
    if (Math.abs(x2) > near6 || Math.abs(z2) > near6 || dx * x2 + dz2 * z2 <= 0) continue;
    const d2 = Math.hypot(x2, z2);
    if (d2 < near6 && nav.visible(p, a.p)) {
      near6 = d2;
      block = a;
    }
  }
  if (block) {
    const x2 = (block.p[0] - p[0]) / near6, z2 = (block.p[1] - p[1]) / near6;
    const into = dx * x2 + dz2 * z2, side2 = dz2 * x2 - dx * z2;
    const lost = Math.min(into, Math.max(0, into + 0.67 - near6)) * 0.91;
    const sign4 = Math.abs(side2) < 1e-4 ? block.style < 0.5 ? -1 : 1 : Math.sign(side2);
    const slip = sign4 * Math.max(0, 0.37 * lost - Math.abs(side2));
    dx -= x2 * lost + z2 * slip;
    dz2 -= z2 * lost - x2 * slip;
  }
  nav.move(p, dx, dz2);
  return block;
}

// The next operation is the mover's real solid sweep. The donor's
// nav.move supplies its proposed displacement, never a new location.
// This local scratch belongs to the first-person mover, not a room actor.
const feet={x:0,y:0,z:0},point=[0,0],near=[],slots=[];
const step={
 visible(p,q){return this.nav.clear(q.body,feet);},
 move(p,x,z){this.x=x;this.z=z;}
};
function style(seed,id){
 // The seventh sample of cast/resident.js is style. Read it only for
 // the straight-on tie. A guest receives a new enemy object on each save.
 let n=(seed^Math.imul(id|0,0x9e3779b1))>>>0;
 for(let i=0;i<7;i++)n=(Math.imul(n,1664525)+1013904223)>>>0;
 return n/4294967296;
}
export function shoulderStep(w,nav,x,y,z,dx,dz){
 if(!w?.enemies?.length||!nav?.clear||!(dx||dz))return;
 // Shortlist before reading the roster's pose. No ray unless the source
 // identifies an approaching shoulder. Keep original order on ties.
 const reach=.67+Math.hypot(dx,dz),caught=nav.bloom?.caught;
 let n=0;
 for(const e of w.enemies){
  if(!(e.hp>0)||e.dead||Math.abs(e.x-x)>reach||Math.abs(e.z-z)>reach||
     Math.abs(e.y-y)>=1.12||e.falling===1||e.falling===2||caught?.has(e))continue;
  const a=slots[n]??={p:[0,0],get style(){return style(this.seed,this.p.body.id);}};
  a.p[0]=e.x;a.p[1]=e.z;a.p.body=e;a.seed=w.seed;
  a.boss=e.kind===6;a.entry=e.action>=10;
  a.repulse=e.repulse||e.bowled?.repulse;a.mothHeld=e.mothHeld;
  if(nav.powerLights?.w===w)for(const link of nav.powerLights.reply.links)
   if(link.p.body===e&&link.repulse){a.repulse=true;break;}
  a.low=e.crawl||e.kind===3||e.kind===5;
  near[n++]=a;
 }
 if(!n)return;
 near.length=n;
 point[0]=feet.x=x;feet.y=y;point[1]=feet.z=z;
 step.nav=nav;
 const blocked=stridePast(step,point,dx,dz,near);
 step.nav=null;
 for(let i=0;i<n;i++)near[i].p.body=null;
 if(blocked){step.dx=dx;step.dz=dz;return step;}
}
