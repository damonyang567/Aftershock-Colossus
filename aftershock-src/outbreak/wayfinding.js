import {supplyNear} from './supplies.js';
import {walks,freight} from './shipWalks.js';
import {wallSites,mounted,wallNear} from './wall.js';
import {inServiceRange} from './gale.js';
import {bearing} from './chartInk.js';
import {gateStops} from './gardenCollision.js';
// Match a floor in three dimensions. Two switchbacks can lie almost
// exactly over one another in plan view. Never jump to the next stair
// simply because the player's x,z crossed its edge.
const span2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
const span=(a,b)=>Math.sqrt(span2(a,b));
function unpack(data){
 const nodes=data.map(([parent,x,y,z])=>({parent,x,y,z}));
 const bands=nodes.bands=new Map();
 // Projection accepts squared distances up to 324, plus 5 for a
 // competing stair. Height counts triple. Pad each segment's bounds
 // outwards, retaining survey order for ties on a shared landing.
 for(let i=1;i<nodes.length;i++){
  const a=nodes[i],b=nodes[a.parent],u=b.x-a.x,v=b.y-a.y,w=b.z-a.z;
  const edge={i,u,v,w,den:u*u+v*v*9+w*w};
  a.len=Math.hypot(u,v,w);
  for(let y=Math.floor((Math.min(a.y,b.y)-7)/8);y<=(Math.max(a.y,b.y)+7)/8;y++)
   for(let z=Math.floor((Math.min(a.z,b.z)-19)/16);z<=(Math.max(a.z,b.z)+19)/16;z++){
    const key=y*64+z;
    let row=bands.get(key);
    if(!row)bands.set(key,row=[]);
    row.push(edge);
   }
 }
 nodes.focus={point:{}};
 return nodes;
}
const ship=unpack(walks);
// The south rack faces into the shop. Enter at the narrow western
// threshold before turning along the counter, clear of its front wall.
const town=unpack([...freight,[32,-1,.1875,34.75],[48,-1,.15,39.75],[49,3.79,.15,40]]);
// Only the theatre ticket needs approaches from both doors and the
// auditorium. Stay on the marked path until clear of the ticket booth.
const lyric=unpack([...freight,
 [47,-41.5,.1625,46],[48,-38,.15,46],
 [47,-43.5,.15,44],[50,-43.5,.15,42],[50,-43.5,.15,46],
 // The alley opens beside the stage. Keep to the gap in front of
 // the seats until the player can turn into the auditorium aisle.
 [51,-47.9,.15,42],[53,-47.9,.15,35.8],[52,-47.9,.15,46]
]);
// Keep the long run to the Cape Cod garage north of the island. Each
// branch joins the street at a clear walk to a case or the yard switch.
const court=unpack([
 [-1,-55,0,1],[0,-36.95,0,1],[1,-26,0,.5],[2,14.625,0,.5],[3,39.5,0,0],
 [4,44,0,-7.5],[5,60,0,-7.5],[6,61,0,0],[6,64.525,0,-4],[8,64.525,.15,-24.25],
 [1,-36.95,.15,-22.25],[10,-34.8,.15,-22.25],[1,-36.95,.15,18.25],
 [3,14.625,.15,-19.75],[4,39.5,.15,18.5],[2,-21.5,.15,-10.5],[14,38.5,.175,19.625]
]);
const rackSteps={zipline:court[11],quarry:court[12],sunspot:court[13],rivet:court[16]};
// Keep the heading on the usable side of a low switch. The map pin
// stays at the actual lever, including when the backup takes over.
const eastSide={side:1};
function switchStep(nav,a,v){
 if(!nav.floor||!nav.connected||!Number.isFinite(a.yaw))return;
 // Meridian's sidewalk is on the east side. chartPath already knows
 // how to walk to a fixture from an offset of .8 m on that side.
 if(nav.map===2&&!a.backup){
  const b=v.switchPoint??={};
  b.x=a.x+.8;b.y=a.y;b.z=a.z;
  if(nav.connected(a,b)&&arrived(nav,b,a))return eastSide;
 }
 if(nav.map!==101)return;
 // Leave a shoulder between the Colonial walk and the brick mailbox.
 const x=a.backup?a.x+1.4*Math.sin(a.yaw):-22.35,z=a.backup?a.z+1.4*Math.cos(a.yaw):-9.15;
 const y=nav.floor(x,a.y,z);
 if(!Number.isFinite(y)||Math.abs(y-a.y)>.33)return;
 const step=v.yardStep??={approach:{}},b=step.approach;
 b.x=x;b.y=y;b.z=z;
 if(nav.connected(b,a)&&arrived(nav,b,a))return step;
}
// Outbreak outdoorTurn: skip a projected lane only with a clear walk
// to the next turn. Keep these checks local to the chart, never in the
// host's pursuit routes or on a replicated player or station.
const streetViews=new WeakMap();
const curb=[{x:-23.25,y:.15,z:-7.25},{x:-19.5,y:.125,z:-7.25}];
function walkable(nav,a,b){
 if(Math.abs(a.y-b.y)>=.68||gateStops(nav,a.x,a.y,a.z,b.x,b.y,b.z)||!nav.connected(a,b))return false;
 // A short diagonal can graze the inside of a corner between the
 // ordinary .31 m floor samples. Check the first stride more closely.
 const x=b.x-a.x,z=b.z-a.z,d=Math.sqrt(x*x+z*z);
 let y=a.y;
 if(nav.floor)for(let t=.1;t<d&&t<1.2;t+=.1){
  const u=a.x+x*t/d,w=a.z+z*t/d,h=nav.floor(u,y,w);
  // Shortcuts can cross a curb, but shouldn't climb a hedge planter.
  if(h==null||Math.abs(h-y)>.2||nav.room&&!nav.room(u,h,w,.27,.2))return false;
  y=h;
 }
 return true;
}
function shortWalk(work,p,a,b,c){
 const path=work?(work.route??={line:[]}):{line:[]},line=path.line;
 if(work?.chain)work.chain.network=null;
 line[0]=a;
 if(b)line[1]=b;
 if(c)line[2]=c;
 line.length=c?3:b?2:1;
 path.at=0;path.checked=true;
 path.length=span(p,a)+(b?span(a,b):0)+(c?span(b,c):0);
 return path;
}
const blocked={blocked:true};
function yardWalk(nav,p,site,work){
 const to=site.approach;
 if(span2(p,site)<span2(p,to)&&walkable(nav,p,site))return null;
 if(walkable(nav,p,to))return shortWalk(work,p,to,site);
 // A passing truck can push a survivor up against either face of
 // the mailbox. Give the actual corner, even when it is very close.
 for(const a of curb)if(!site.backup&&span2(p,a)<64&&walkable(nav,p,a)&&walkable(nav,a,to))
  return shortWalk(work,p,a,to,site);
 return blocked;
}
// The switchbacks and the pool's long parallel walks share almost
// the same footprint. Among nearby paths prefer the one with less
// walking remaining. Recompute distances only when the stop moves.
function anchor(network,site){
 const last=network.focus;
 if(last.x===site.x&&last.y===site.y&&last.z===site.z)return last.hit;
 last.x=site.x;last.y=site.y;last.z=site.z;
 const point=last.hit=project(network,site,last.point);
 if(!point||network!==ship)return point;
 for(let i=0;i<network.length;i++)network[i].left=-1;
 // Keep hypot's rounding for the tie between adjacent projections.
 const v=network[point.edge];v.left=Math.hypot(point.x-v.x,point.y-v.y,point.z-v.z);
 let prev=point;
 for(let i=v.parent;i>=0;i=network[i].parent){
  const a=network[i];
  a.left=prev===point?Math.hypot(point.x-a.x,point.y-a.y,point.z-a.z):prev.left+prev.len;prev=a;
 }
 for(let i=1;i<network.length;i++){
  const a=network[i];
  if(a.left<0)a.left=network[a.parent].left+a.len;
 }
 return point;
}
function project(network,p,out,to=null){
 const edges=network.bands.get(Math.floor(p.y/8)*64+Math.floor(p.z/16));
 if(!edges)return null;
 let edge=0,d2=Infinity,x=0,y=0,z=0,score=Infinity;
 for(let j=0;j<edges.length;j++){
  const {i,u,v,w,den}=edges[j],a=network[i];
  const h=p.x-a.x,k=p.y-a.y,l=p.z-a.z;
  const f=Math.max(0,Math.min(1,(u*h+v*k*9+w*l)/den));
  const cost=(h-f*u)**2+9*(k-f*v)**2+(l-f*w)**2;
  if(cost>=score)continue;
  let price=cost;
  if(to){
   if(cost>out.d2+5||Math.abs(k-f*v)>2.25)continue;
   const left=i===to.edge?Math.hypot(to.x-a.x-f*u,to.y-a.y-f*v,to.z-a.z-f*w):
    Math.min(a.left+a.len*f,network[a.parent].left+a.len*(1-f));
   price+=left*1.2;
  }
  if(price>=score)continue;
  score=price;
  edge=i;d2=cost;x=a.x+f*u;y=a.y+f*v;z=a.z+f*w;
 }
 if(!(d2<=324&&Math.abs(y-p.y)<2.3))return null;
 out.edge=edge;out.x=x;out.y=y;out.z=z;out.d2=d2;
 return out;
}
// Each parent precedes every child. Meet at the first shared landing,
// even if a relocated shop is on the upper slide platform.
function join(network,line,a,b,goal){
 line[0]=a;
 let i=a.edge,j=b.edge,n=1,back=0;
 while(i!==j){
  if(i>j){i=network[i].parent;line[n++]=network[i];}
  else{j=network[j].parent;back++;}
 }
 // Fill the return branch backwards, omitting a shared landing once.
 if(back&&line[n-1]===network[j])back--;
 j=b.edge;
 for(let k=n+back;k>n;){
  j=network[j].parent;line[--k]=network[j];
 }
 n+=back;line[n++]=b;line[n++]=goal;
 if(line.length>n)line.length=n;
}
// Only a HUD supplies reusable storage. Each walker keeps its own
// projections, cursor and line, which stairAim can splice independently.
export function passage(p,site,map=5,transfer=false,work){
 // Short, same-deck bearings are better than a trip to the stairwell.
 const theatre=map===2&&site.kind==='lastStand';
 const network=map===5?ship:map===101?court:theatre?lyric:town;
 const crossBay=map===5&&p.y<10&&site.y<10&&p.z*site.z<0;
 const arena=site.kind==='lastStand';
 const d2=(p.x-site.x)**2+(p.z-site.z)**2;
 const street=(map===101||map===2)&&streetViews.get(p);
 if(street&&site.approach&&d2<400)return yardWalk(street,p,site,work);
 // Use the public face of the rack. A short distance to a case on
 // the other side of a wall is not permission to cut through it.
 const rack=street&&site.side&&(map===101?rackSteps[site.kind]:site.kind==='rivet'&&town[50]);
 if(rack&&d2<1225&&walkable(street,p,rack))return shortWalk(work,p,rack);
 if(map===5?!transfer&&Math.abs(site.y-p.y)<2.4&&!crossBay&&(!arena||d2<16):!rack&&d2<(theatre?1:arena||site.kind==='garage'?16:1225))return null;
 const goal=rack||site;
 const point=anchor(network,goal);
 if(!point)return null;
 const a=project(network,p,work?(work.start??={}):{});
 if(!a)return null;
 if(map===5)project(network,p,a,point);
 const b=work?(work.end??={}):{};
 b.x=point.x;b.y=point.y;b.z=point.z;b.edge=point.edge;b.d2=point.d2;
 const path=work?(work.route??={line:[]}):{line:[]},line=path.line;
 // While the player stays on one segment only the projected foot and
 // its two adjacent distances move. Street visibility is still live.
 const chain=work&&(work.chain??={});
 const reuse=chain&&chain.network===network&&chain.edge===a.edge&&
  chain.x===goal.x&&chain.y===goal.y&&chain.z===goal.z;
 if(reuse)line[line.length-1]=goal;
 else join(network,line,a,b,goal);
 let at=0;
 const guided=street&&(rack||site.kind==='garage'||map===101);
 const reach=guided?.08**2:.4**2;
 while(at<line.length-1&&(line[at].x-p.x)**2+(line[at].z-p.z)**2<reach&&Math.abs(line[at].y-p.y)<1.5)at++;
 if(guided){
  // Look past the spur back to the street instead of pointing back
  // to the starting spot. Bound the number and range of floor sweeps.
  for(let k=Math.min(at+3,line.length-1);k>at;k--){
   if(span2(p,line[k])<=44*44&&walkable(street,p,line[k])){at=k;break;}
  }
 }
 let length=span(p,line[at]);
 if(!at)length+=span(a,line[1]);
 if(reuse&&chain.at===at)length+=chain.tail;
 else{
  let tail=0;
  for(let k=Math.max(1,at)+1;k<line.length;k++)tail+=span(line[k-1],line[k]);
  length+=tail;
  if(chain){
   chain.network=network;chain.edge=a.edge;chain.at=at;chain.tail=tail;
   chain.x=goal.x;chain.y=goal.y;chain.z=goal.z;
  }
 }
 // The street corners, booth and auditorium aisles need their actual
 // turn. Keep the beacon from skipping ahead through solid scenery.
 path.at=at;path.length=length;path.checked=theatre||guided?true:undefined;
 return path;
}
// Sweet Hollow traffic can interrupt the landing's sightline for a
// second. Recheck against the structural grid only in that case. The
// actual interaction and proximity tests still see the live vehicle.
function crossing(nav,l,a){
 if(nav?.map!==101||!l||!nav.aim||!nav.grid?.ray)return false;
 const x=a.x-l.x,y=a.y-l.y,z=a.z-l.z;
 return nav.trace(l.x,l.y+1.06,l.z,x,y,z,Math.hypot(x,y,z))?.dynamic;
}
function traffic(nav,l,a){
 if(!crossing(nav,l,a))return false;
 const street=Object.create(nav);
 street.aim=null;
 return street.connected(l,a);
}
// Test the same floor and landing as the actual shop, without mutating
// Navigation or making the host choose another landing in a render pass.
function valid(nav,landing,a,v){
 if(!Number.isFinite(a.x+a.y+a.z))return false;
 if(!nav?.onFloor)return true;
 const row=v.tested[a.kind]??={};
 if(row.ok!==undefined&&row.x===a.x&&row.y===a.y&&row.z===a.z&&
    row.lx===landing?.x&&row.ly===landing?.y&&row.lz===landing?.z)return row.ok;
 // The same landing supports every service in this synchronous scan.
 const ok=nav.onFloor(a)&&(!landing||!nav.connected||(v.landingOK??=nav.onFloor(landing))&&
  (nav.connected(landing,a)||traffic(nav,landing,a)));
 row.x=a.x;row.y=a.y;row.z=a.z;row.lx=landing?.x;row.ly=landing?.y;row.lz=landing?.z;row.ok=ok;
 return ok;
}
export function refreshSites(v,nav,q,now,force){
 if((nav?.map===101||nav?.map===2)&&nav.connected&&q.players){
  for(let i=0;i<q.players.length;i++){
   const p=q.players[i];if(p.id!==v.id)continue;
   if(streetViews.get(p)!==nav)streetViews.set(p,nav);
   break;
  }
 }
 const changed=nav?.grid?.revision!==v.grid;
 const check=force||now>=v.wallNext||changed&&now>=v.scanNext||!v.tested||
  v.siteNav!==nav||v.siteGrid!==nav?.grid||q.seed!==v.switchSeed;
 if(check){
  v.siteNav=nav;v.siteGrid=nav?.grid;v.tested??={};
  for(let i=0;i<4;i++){
   const row=v.tested[stopOrder[i]];
   if(row)row.ok=undefined;
  }
  const walls=v.walls??=[];
  let count=0;
  const mounts=wallSites(nav);
  for(let i=0;i<mounts.length;i++)if(mounted(nav,mounts[i]))walls[count++]=mounts[i];
  if(walls.length>count)walls.length=count;
  v.wallNext=now+.48;v.scanNext=now+.2;v.grid=nav?.grid?.revision;
 }
 const sites=v.sites;
 let n=0;
 v.legSite=v.legTurn=null;
 v.landingOK=undefined;
 for(let i=0;i<q.stations.length;i++){
  const a=q.stations[i];
  if((a.kind==='gale'||a.kind==='vesper'||a.kind==='armor'||a.kind==='ammo')&&
     valid(nav,q.landing,a,v))sites[n++]=a;
 }
 for(let i=0;i<v.walls.length;i++)sites[n++]=v.walls[i];
 // Power is published by the local switch simulation only while it
 // has physical support. A room without that feature has no ninth row.
 const light=nav?.powerSite;
 // Power can briefly move across the street and back while a truck
 // crosses the landing. Don't tell a new player to make two U-turns.
 if(!light?.backup||q.seed!==v.switchSeed)v.trafficUntil=0;
 else if(v.switchSite&&!v.switchSite.backup&&traffic(nav,q.landing,v.switchSite)&&nav.onFloor(v.switchSite))
  v.trafficUntil=now+1.3;
 v.switchSeed=q.seed;
 if(light&&Number.isFinite(light.x+light.y+light.z)){
  const moved=v.switchSite!==light||!v.powerStop||v.powerStop.x!==light.x||v.powerStop.y!==light.y||
   v.powerStop.z!==light.z||v.powerStop.backup!==light.backup||v.powerStop.yaw!==light.yaw;
  if(moved){v.switchSite=light;v.powerStop={...light,kind:'power'};}
  if(check||moved){
   const row=v.powerStop,step=v.switchStep=switchStep(nav,row,v);
   row.side=step?.side;row.approach=step?.approach;
  }
  sites[n++]=v.powerStop;
 }else v.switchStep=v.switchSite=null;
 const garage=nav?.garageSite;
 if(garage&&Number.isFinite(garage.x+garage.y+garage.z)){
  if(v.garageSource!==garage||span2(v.garageStop,garage)){
   v.garageSource=garage;v.garageStop={...garage,kind:'garage'};
  }
  v.garageStop.price=garage.price;sites[n++]=v.garageStop;
 }
 const arena=nav?.solo&&nav.lastStandSite;
 if(arena&&Number.isFinite(arena.x+arena.y+arena.z)){
  if(v.arenaSource!==arena||span2(v.arenaStop,arena)){
   v.arenaSource=arena;v.arenaStop={...arena,kind:'lastStand'};
  }
  sites[n++]=v.arenaStop;
 }
 if(sites.length>n)sites.length=n;
}
// A missing stop leaves a hole in the shortcut sequence. Compact the
// visible rows, never the assignments that the player has learned.
export const stopOrder=['gale','vesper','armor','ammo','zipline','quarry','sunspot','rivet','power','garage','lastStand','rain','streetAmmo','paper','call','verge','garageAmmo','northCut','southCut','light','glowN','glowS','glowE'];
function siteIndex(sites,key){
 for(let i=0;i<sites.length;i++)if(sites[i].kind===key)return i;
 return -1;
}
// Wheel and D-pad include the unpinned position in the cycle. A direct
// selection toggles. Always resolve against the stops the user actually saw.
export function choosePin(s,request,sites){
 if(!request)return;
 if(request.step){
  const i=siteIndex(sites,s.zPin);
  const at=(i+1+request.step+sites.length+1)%(sites.length+1)-1;
  s.zPin=sites[at]?.kind||null;
 }else{
  const key=request.key||stopOrder[request.index];
  if(key&&siteIndex(sites,key)>=0)s.zPin=s.zPin===key?null:key;
  else if(request.index===9)s.zPin=null;
 }
}
// Introduce the same walker as roundOpening.firstRunner before asking
// for a detour to power. Use the existing radar caption and bearing
// hysteresis. Never expose a hidden arrival or cover a revive request.
function opening(v,q,now){
 if(v.open||q.wave!==1||q.phase!=='playing'||q.powerOn||!(q.time<4.5)||
    v.notice&&now<v.noticeUntil||q.players?.some(a=>!a.away&&a.hp<=0))return;
 const p=q.players?.find(a=>a.id===v.id);
 if(!p||p.away||p.bloomTicks||p.flightOwner||p.gear?.post||p.gear?.cycle)return;
 if(v.trafficUntil>now||v.switchStep?.approach&&!v.switchSite.backup&&Math.abs(p.z)<6.25&&
    crossing(v.survey,p,v.switchStep.approach))return 'Traffic  ·  Wait to cross';
 if(p.kills)return;
 let lead=null,d=16;
 for(const a of q.enemies||[]){
  if(!(a.hp>0)||a.dead||a.entry||a.falling===2||a.action>=10||Math.abs(a.y-p.y)>1.8)continue;
  const r=span(p,a);
  if(r<d){lead=a;d=r;}
 }
 if(!lead||v.survey?.clear&&!v.survey.clear(p,lead))return;
 v.leadArrow=bearing(p,lead,q.yaw||0,v.leadArrow);
 return 'Infected  '+v.leadArrow+' '+Math.round(d)+'m  ·  Aim high';
}
export function pinnedSite(v,s,q,now,request){
 if(v.opening){if(v.notice===v.opening)v.notice='';v.opening=null;}
 if(request){v.notice='';v.departed=0;}
 if(!s.zPin){
  const cue=opening(v,q,now);
  if(cue){v.notice=v.opening=cue;v.noticeUntil=now+.2;}
  return null;
 }
 const site=v.sites[siteIndex(v.sites,s.zPin)];
 if(site){v.notice='';v.departed=0;return site;}
 // A host can take two seconds to move its four services after a blast.
 // Withdraw the bearing immediately and follow by stable name if moved.
 if(!v.departed){
  v.departed=now+2.2;v.notice='Stop unavailable';v.noticeUntil=v.departed;
 }
 if(now>=v.departed||siteIndex(q.stations,s.zPin)<0){
  s.zPin=null;v.departed=0;
 }
 return null;
}
export function arrived(nav,p,a){
 // A marker saying HERE must agree with the shop prompt, including
 // Rivet's shorter reach, the side of the rack and its low sight ray.
 if(a.side&&a.kind!=='power'){
  if(nav?.grid?.ray&&nav.floor&&nav.trace)return wallNear(nav,p)?.kind===a.kind;
  return Math.hypot(a.x-p.x,a.z-p.z)<=(a.kind==='rivet'?1.78:2.6)&&
   Math.abs(a.y-p.y)<.7&&(p.x-a.x)*a.side>=.06&&(!nav?.clear||nav.clear(p,a));
 }
 if(a.kind==='gale'||a.kind==='vesper'||a.kind==='ammo'||a.kind==='armor'){
  const street=nav?.map===2||nav?.map===101;
  if(Math.abs(a.x-p.x)>2.9||Math.abs(a.z-p.z)>2.9||Math.abs(a.y-p.y)>(street?.7:2.9))return false;
  const d=Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z);
  return (street&&a.kind==='vesper'?d<2.9:inServiceRange(a,d))&&
   (!nav?.onFloor||nav.onFloor(a))&&(!nav?.clear||nav.clear(p,a));
 }
 if((a.kind==='call'||a.kind==='verge'||a.kind==='garageAmmo'||a.kind==='northCut'||a.kind==='southCut')&&typeof a.near==='boolean')return a.near;
 if(a.kind==='light')return Math.abs(a.y-p.y)<=.58&&span(p,a)<=a.radius&&(!nav?.clear||nav.clear(p,a));
 if(a.kind==='glowN'||a.kind==='glowS'||a.kind==='glowE')return a.near;
 if(a.kind==='paper')return span2(p,a)<2.25&&(!nav?.clear||nav.clear(p,a));
 if(a.kind==='rain'&&(a.active||typeof a.near==='boolean'))return !a.active&&a.near;
 if(a.kind==='streetAmmo')return supplyNear(nav,p)?.id===a.id;
 // The booth window gives a clear sightline before the legs can pass.
 // Use the same arrival test the solo encounter already made this step.
 if(a.kind==='lastStand'){
  if(span2(p,a)>2.25**2||Math.abs(p.y-a.y)>=.4)return false;
  if(nav?.standVisit&&!nav.standVisit.armed)return !!nav.standVisit.prompt;
  return nav?.connected?nav.connected(p,a):!nav?.clear||nav.clear(p,a);
 }
 if(a.kind==='garage'&&Number.isFinite(a.mx+a.mz+a.nx+a.nz)){
  const dx=p.x-a.mx,dz=p.z-a.mz;
  return dx*dx+dz*dz<=2.75**2&&Math.abs(p.y-a.y)<=.86&&dx*a.nx+dz*a.nz>=.06&&(!nav?.clear||nav.clear(p,a));
 }
 if(a.kind==='power'){
  const x=a.x-p.x,y=a.y-p.y-.82,z=a.z-p.z;
  if(x*x+z*z>5.76||Math.abs(p.y-a.y)>.58||nav?.onFloor&&!nav.onFloor(a)||
     nav?.trace?.(p.x,p.y+1.06,p.z,x,y,z,Math.hypot(x,y,z)))return false;
 }
 return span2(p,a)<=2.6**2&&(!nav?.clear||nav.clear(p,a));
}
