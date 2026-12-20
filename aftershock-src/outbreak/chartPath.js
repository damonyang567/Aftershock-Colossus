// Last Ride Out's nextTurn / gateStep (simulation.js) keeps a visible turn
// through a bend and withdraws an obstructed bearing. Its flat garden grid
// is replaced by the actual surveyed walking lanes and both swinging cuts.
import {courseFor} from './rain.js';
import {bearing} from './chartInk.js';
import {gateStops,gateCell} from './gardenCollision.js';
import {passage} from './wayfinding.js';
import {lapRoute,poolRoute} from './chartStops.js';
import {pressBearing} from './visual/press/motion.js';
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
const dist=(a,b)=>Math.sqrt(dist2(a,b));
const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
function copy(out,p){out.x=p.x;out.y=p.y;out.z=p.z;return out;}
const closed={blocked:true};
const atlas=new Map();
function lanes(map){
 let points=atlas.get(map);
 if(points)return points;
 points=[];
 const course=courseFor(map);
 // Reuse the lap's measured street and deck turns. Add the aprons on
 // both sides so a turn out of an open gateway clears the swinging leaf.
 for(const leg of course.legs)for(const a of leg){
  if(!points.includes(a))points.push(a);
  if(a.bit&&leg[0]===a)for(const shift of [-3.1,3.1])points.push({x:a.x+shift,y:a.y,z:a.z});
 }
 if(map===5){
  // The old -25.95 crossing grazes a swung gate. The north apron at
  // -30 also serves the Last Call receiver, beyond the pool's end.
  for(const [x,z] of [[-9.78,-30],[18.6,-30],[20,-25],[20,-9],[21.5,-1.5],
      [-9.78,31.05],[13.9,31.05],[22,15.5],[22.5,17],[23,17.5]])points.push({x,y:44,z});
 }else{
  for(const [x,z] of [[13.5,1.5],[18,-9.4],[14,-27],[-3.1,-27],[-14.3,0],[-14.8,.5]])points.push({x,y:0,z});
  // Stay in the avenue for Quarry and Sunspot. Rivet is behind the
  // south frontage. The opening in the wall is west of the rack.
  for(const [x,z,y=0] of [[13.5,-47],[13.5,20.75],[-1.5,34],[-1.5,39.25,.15]])points.push({x,y,z});
  // Past the bus and up to the hotel lobby. The raised bronze sill
  // under the narrow front doors is one and two grid units higher.
  for(const [x,z,y=.15] of [[-12,-7.5],[-13.3,-7.5],[-5.3,-5.5],[-2.3,-6],
      [-.8,-7,.1625],[-.3,-7.5,.175],[-.3,-8.5],[-1.3,-9],[-3.3,-12],[-3.3,-12.5]])points.push({x,y,z});
 }
 atlas.set(map,points);
 return points;
}
// A visible centre line is insufficient. The player must have a dry
// floor for every step and room for both shoulders around an open leaf.
export function legClear(nav,a,b){
 if(!(Math.abs(a.y-b.y)<.68)||gateStops(nav,a.x,a.y,a.z,b.x,b.y,b.z)||!nav.clear(a,b))return false;
 // Navigation checks the floor at 31 cm intervals. A 24 cm shoulder
 // can graze a post between samples. Offset the cheaper room checks
 // half a stride and give turns 4 cm of clearance on either side.
 if(nav.room){
  const x=a.x,y=a.y,z=a.z,dx=b.x-x,dy=b.y-y,dz=b.z-z;
  const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(!Number.isFinite(d))return false;
  for(let s=.15;s<d;s+=.3){
   const f=s/d;
   if(!nav.room(x+dx*f,y+dy*f,z+dz*f,.28,.34))return false;
  }
 }
 return nav.connected(a,b);
}
// Pending edges are a min-heap. Recycle popped slots at the unused
// end, retaining only numbers, never a survivor or a previous search.
function offer(front,k,from,i,cost,score){
 const edge=front[k]||{};
 edge.from=from;edge.i=i;edge.cost=cost;edge.score=score;
 while(k){
  const parent=(k-1)>>1;
  if(front[parent].score<=score)break;
  front[k]=front[parent];k=parent;
 }
 front[k]=edge;
}
function take(front,size){
 const first=front[0],last=front[size];
 let k=0;
 while(2*k+1<size){
  let child=2*k+1;
  if(child+1<size&&front[child+1].score<front[child].score)child++;
  if(last.score<=front[child].score)break;
  front[k]=front[child];k=child;
 }
 front[k]=last;front[size]=first;
 return first;
}
// Lazy shortest-path search. Only probe edges which could improve the
// current route. Keep the frontier local to this HUD, never in nav.routes
// where the shared attacker simulation would mistake it for pursuit.
function turns(w,nav,p,to,line){
 const survey=lanes(nav.map),n=survey.length;
 if(!w.search||w.search.via.length<n)
  w.search={front:[],via:new Int16Array(n),remaining:new Float64Array(n)};
 const {front,via,remaining}=w.search;
 via.fill(-1);
 for(let i=0;i<n;i++)remaining[i]=dist(survey[i],to);
 // Index n is the player's current position. A settled lane's
 // predecessor chain is independent of the reusable heap slots.
 let at=n,a=p,travel=0,size=0;
 for(;;){
  for(let i=0;i<n;i++){
   if(via[i]>=0||!remaining[i])continue;
   const d=dist(a,survey[i]);
   if(d<.04||d>48)continue;
   const cost=travel+d+.35;
   offer(front,size++,at,i,cost,cost+remaining[i]);
  }
  let edge;
  do{
   if(!size){line.length=0;return;}
   edge=take(front,--size);
  }while(via[edge.i]>=0||!legClear(nav,edge.from===n?p:survey[edge.from],survey[edge.i]));
  at=edge.i;via[at]=edge.from;travel=edge.cost;a=survey[at];
  if(legClear(nav,a,to)){
   line[0]=to;
   let k=1;
   for(let i=at;i!==n;i=via[i])line[k++]=survey[i];
   line.length=k;line.reverse();
   return;
  }
 }
}
function clearLine(nav,p,line){
 for(let i=0;i<line.length;i++){
  if(!legClear(nav,p,line[i]))return false;
  p=line[i];
 }
 return true;
}
function hinge(s){
 const a=s?.panels?.[0];
 return !s?.mounted?2:a?a.s:0;
}
// Outbreak guide.vesperTurn uses the clear pad 1.85 m in front of
// the glass. Follow the actual press facing, including a relocated shop.
// A blast may remove the pad while the station itself still has support.
function pressPad(nav,q,a,front){
 const yaw=pressBearing(a,nav,q);
 const x=a.x+Math.sin(yaw)*1.85,z=a.z+Math.cos(yaw)*1.85;
 const y=nav.floor(x,a.y,z);
 if(!Number.isFinite(y)||Math.abs(y-a.y)>.33||gateCell(nav,x,y,z))return a;
 front.x=x;front.y=y;front.z=z;
 return nav.clear(front,a)?front:a;
}
function approach(v,p,q,a,nav,now,lap){
 // A live save can leave an older cache on the HUD. Start with the
 // complete record so updates only change its values and active line.
 let w=v.walk;
 if(!w?.route)w=v.walk={
  nav:null,grid:null,seed:0,kind:null,side:0,yaw:0,rev:0,cuts:0,h1:0,h2:0,course:null,
  lx:0,ly:0,lz:0,leg:null,at:0,until:0,length:0,tail:0,goal:{},from:{},offset:{},pad:{},via:{},
  route:{line:[],at:0,length:0,checked:true},result:null,search:null
 };
 const line=w.route.line;
 const gates=nav.garden?.gardenGates,h1=hinge(gates?.[0]),h2=hinge(gates?.[1]);
 const rev=nav.grid.revision;
 const landing=q.landing||nav.landing||nav.home;
 let prior=false;
 if(w.nav===nav&&w.grid===nav.grid&&w.seed===q.seed&&w.kind===a.kind&&same(a,w.goal)&&
    w.side===a.side&&w.yaw===a.yaw&&w.rev===rev&&w.cuts===q.cuts&&w.h1===h1&&w.h2===h2&&w.course===nav.rainCourse&&
    w.lx===landing?.x&&w.ly===landing?.y&&w.lz===landing?.z&&w.leg===lap?.line[lap.at]&&w.at<=now){
  const moved2=dist2(p,w.from),fresh=now<w.until;
  if(fresh&&!line.length&&moved2<1)return closed;
  if(line.length){
   if(fresh&&moved2<.001**2){w.route.length=w.tail+w.length;return w.result;}
   const step=line[0],left=dist(p,step);
   // Donor hold distance and detour margin prevent a route oscillating
   // between two corners as the survivor moves past a bumper.
   if(fresh&&left>.45&&Math.sqrt(moved2)+left<w.length+1.3&&legClear(nav,p,step)){
    w.route.length=w.tail+left;
    return w.result;
   }
   prior=left>.45&&moved2<16&&line.length>1;
  }
 }
 // Ticket Twist operates from the public side of the counter. Only
 // compute offsets after the cached route actually needs a new probe.
 let to=a;
 if(a.kind==='rain'){
  const c=courseFor(nav.map);
  if(same(a,c.stations[0]))to=c.start;
 }else if(a.kind==='verge'&&Number.isFinite(a.yaw)){
  to=w.offset;to.x=a.x+1.45*Math.sin(a.yaw);to.y=a.y;to.z=a.z+1.45*Math.cos(a.yaw);
 }else if(a.side===1||a.side===-1){
  to=copy(w.offset,a);to.x+=.8*a.side;
 }
 // A blast, flood or moving gate may sever a held goal before the
 // station scan catches up. Avoid a full search for an unusable endpoint.
 const h=nav.floor(to.x,to.y,to.z);
 if(!Number.isFinite(h)||Math.abs(h-to.y)>.16||gateCell(nav,to.x,to.y,to.z)){
  w.nav=null;return closed;
 }
 if(lap&&clearLine(nav,p,lap.line)){
  for(let i=0;i<lap.line.length;i++)line[i]=lap.line[i];
  line.length=lap.line.length;
 }else{
  const pad=a.kind==='vesper'&&landing?pressPad(nav,q,a,w.pad):to;
  if(legClear(nav,p,pad)){line[0]=pad;if(line.length>1)line.length=1;}
  else if(pad!==to&&legClear(nav,p,to)){line[0]=to;if(line.length>1)line.length=1;}
  // Check the old bends against current support before repeating the
  // search. Moving debris can invalidate a leg even on an intact grid.
  // Movable shops are seated using a verified walk from the landing.
  // Try that short detour before probing the full street network.
  else if(!prior||!clearLine(nav,p,line)){
   const away=landing&&dist2(p,landing);
   if(away>.45**2&&away<24*24&&dist2(landing,to)<16*16&&legClear(nav,p,landing)&&legClear(nav,landing,to)){
    line[0]=copy(w.via,landing);line[1]=to;line.length=2;
   }else turns(w,nav,p,to,line);
  }
 }
 w.nav=nav;w.grid=nav.grid;w.seed=q.seed;w.kind=a.kind;w.side=a.side;w.yaw=a.yaw;
 w.rev=rev;w.cuts=q.cuts;w.h1=h1;w.h2=h2;w.course=nav.rainCourse;
 w.lx=landing?.x;w.ly=landing?.y;w.lz=landing?.z;w.leg=lap?.line[lap.at];
 w.at=now;w.until=now+(line.length?.86:.34);
 copy(w.goal,a);copy(w.from,p);
 w.length=line.length?dist(p,line[0]):0;w.tail=0;
 for(let i=1;i<line.length;i++)w.tail+=dist(line[i-1],line[i]);
 w.route.length=w.length+w.tail;
 return w.result=!line.length?closed:line.length===1&&line[0]===a?null:w.route;
}
const localGoals=new Set(['zipline','quarry','sunspot','rivet','streetAmmo','paper','northCut','southCut','light','call','power','rain','parade','verge','gale','vesper','armor','ammo','glowN','glowS','glowE']);
function central(map,a){
 return map===5?a.x>=-20&&a.x<=31&&a.z>=-57&&a.z<=34:
  a.x>=-20&&a.x<=47&&a.z>=-48&&a.z<=41;
}
export function chartRoute(v,p,q,site,nav,map,now){
 const path=routeTo(v,p,q,site,nav,map,now);
 // The next turn is often much closer than the destination on another
 // deck. Give the expanded chart the very same leg, with no extra search.
 if(v.open){
  v.legSite=site;
  v.legTurn=path?.line&&path.at+1<path.line.length?path.line[path.at]:null;
 }
 return path;
}
function routeTo(v,p,q,site,nav,map,now){
 if(!Number.isFinite(p.x+p.y+p.z+site.x+site.y+site.z))return closed;
 const lap=site.kind==='rain'?lapRoute(v,p,q,site,nav):null;
 if((map===2||map===5)&&localGoals.has(site.kind)&&nav?.map===map&&nav.grid&&nav.floor&&nav.connected&&nav.clear&&
    (site.kind==='parade'||central(map,site)&&central(map,p))){
  const base=map===5?44:0;
  if(Math.abs(p.y-base)<.77&&Math.abs(site.y-base)<.77)
   return approach(v,p,q,site,nav,now,lap);
  // A nearby map coordinate can be down a storey. Preserve a real stair
  // route if available, never draw a ground-level walk off the roof.
  if(Math.abs(p.y-site.y)>2.4)return deckRoute(v,p,q,site,nav,map,now,true);
 }
 if(lap)return lap;
 const pool=poolRoute(p,site,nav,v);
 if(pool)return pool;
 // Deck changes need a real stair. The ship also has long same-level
 // trips (e.g. helipad to pool walk) that cannot cut across the basin.
 return deckRoute(v,p,q,site,nav,map,now,map===5&&Math.abs(p.y-site.y)>=2.4);
}
function deckRoute(v,p,q,site,nav,map,now,transfer){
 const prior=v.deckPath??={from:{},to:{}};
 // Deck projections use the fixed survey. Street shortcuts also use
 // live traffic and gate collision, so expire them even at rest.
 if(prior.map===map&&prior.nav===nav&&prior.seed===q.seed&&prior.kind===site.kind&&
    prior.transfer===transfer&&same(prior.from,p)&&same(prior.to,site)&&
    (map===5||prior.rev===nav?.grid?.revision&&prior.cuts===q.cuts&&prior.side===site.side&&
     prior.approach===site.approach&&now>=prior.at&&now<prior.at+.2))return prior.path;
 const longDeck=map===5&&!transfer&&dist2(p,site)>35*35;
 prior.map=map;prior.nav=nav;prior.seed=q.seed;prior.kind=site.kind;prior.transfer=transfer;
 prior.rev=nav?.grid?.revision;prior.cuts=q.cuts;prior.side=site.side;prior.approach=site.approach;
 prior.at=now;copy(prior.from,p);copy(prior.to,site);
 return prior.path=passage(p,site,map,longDeck,prior)||(transfer?closed:null);
}

// The action prompt and radar run at different rates. Share one checked
// turn per local survivor so they cannot disagree on the way out of a cut.
const lights=new WeakMap();
function restingLight(v,nav,w,p){
 // A stationary survivor on the exact checked origin can keep the
 // original walk deadline. A held bend while moving still needs a
 // fresh first-leg sweep every two ticks, even on an unchanged grid.
 const walk=v.walk;
 if(!walk||walk.nav!==nav||walk.grid!==nav.grid||walk.course!==nav.rainCourse||
    w.time<walk.at||w.time>=walk.until||!same(p,v.from)||!same(p,walk.from)||!same(v.goal,walk.goal))return false;
 const landing=w.landing||nav.landing||nav.home;
 return walk.lx===landing?.x&&walk.ly===landing?.y&&walk.lz===landing?.z;
}
export function lightGuide(w,p,a,nav){
 let v=lights.get(nav);
 if(!v||v.id!==p.id||v.seed!==w.seed||v.goal?.kind!=='light'){
  v={id:p.id,seed:w.seed,goal:{kind:'light'},from:{},walk:null,route:null,
   frame:-1,rev:0,cuts:0,dx:0,dz:0,yaw:0,direction:''};
  lights.set(nav,v);
 }
 const sameGoal=same(a,v.goal),gates=nav.garden?.gardenGates;
 const changed=!sameGoal||v.cuts!==w.cuts||v.rev!==nav.grid?.revision||w.frame<v.frame||
  v.walk&&(v.walk.h1!==hinge(gates?.[0])||v.walk.h2!==hinge(gates?.[1]));
 if(!changed&&w.frame-v.frame>=2&&restingLight(v,nav,w,p))v.frame=w.frame;
 else if(changed||w.frame-v.frame>=2||dist2(v.from,p)>.44**2){
  copy(v.from,p);copy(v.goal,a);
  v.route=chartRoute(v,p,w,v.goal,nav,nav.map,w.time);
  v.cuts=w.cuts;v.rev=nav.grid?.revision;v.frame=w.frame;
 }
 const path=v.route;
 if(path?.blocked){v.direction='';return v;}
 const target=path?path.line[path.at]:a,yaw=w.yaw||0;
 const dx=target.x-p.x,dz=target.z-p.z;
 // The prompt and chart often ask for exactly the same bearing.
 if(!sameGoal||!v.direction||v.dx!==dx||v.dz!==dz||v.yaw!==yaw){
  v.dx=dx;v.dz=dz;v.yaw=yaw;
  v.direction=bearing(p,target,yaw,sameGoal?v.direction:null);
 }
 return v;
}
