import {gateStops,gateCell} from './gardenCollision.js';
import {Terrain,openSteel,onPlate} from './terrain.js';
import {bucket} from '../solid/space.js';
import {S} from '../solid/runs.js';
import {bedRay,skim} from '../solid/cover.js';

// Move directly in open ground. Only walkers that meet an obstruction
// allocate a search. Expand it over several steps, never a whole city.
const limit=720;
const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
const stations=[[-2.6,-3.5],[2.8,-4.5],[-3.5,3.2],[3.1,3.7]];
// The raised aft deck still has room for both weapon stations at
// z=102 when the pool walk floods. Keep the forward edge as a spare.
const shipLandings=[[16,44,-12],[-13,44,-14],[15,44,-32],[6,44,145],[-2,44,-79.65],[12,61,102],[12,61,98]];
// Pool stairs face the deck at both ends. The second inner tread
// stays above the dry-foot limit even when the basin is full.
// Space up to 24 walkers over successive steps and the approach
// instead of stacking everybody at a single point on the lip.
const poolSteps=[-1,1].map(side=>[
 [21.82,45.0875],[22.74,45.325],[23.7,44.875],[24.66,44.4375],
 [25.72,44],[26.84,44],[27.96,44],[29.08,44]
].map(([d,y])=>[2,.88,3.12].map(x=>({x,y,z:3.5+side*d}))));
// These two clear passages wrap the long sides of the raised pool.
// Let ordinary local routing handle the bar, deck chairs and blast cuts.
const poolPasses=[
 [{x:-9.78,y:44,z:-25.95},{x:18.6,y:44,z:-25.95}],
 [{x:-9.78,y:44,z:31.05},{x:13.9,y:44,z:31.05}]
];
const cityLandings=[[2,0,1],[13,0,-16],[25,0,0],[-19,.15,5.81],[13,0,31],[-32,0,43]];
// Face the Colonial front walk. Relocate along the asphalt between
// the four front yards, out to the fuel stop and around the island.
const courtLandings=[[26,0,.5],[0,0,0],[-49,0,1],[40,0,-1],[61,0,.5]];
const landings=map=>map===5?shipLandings:map===101?courtLandings:cityLandings;
// Entries along the two traffic lanes, garden paths and turnaround.
// Only hints. A parked car, a fresh crater or a player can close one.
const courtEntries=[
 [-60,1],[-49,-2],[-38,2],[-26,-2],[-15,2],[-6,-2],[6,2],[15,-2],[26,2],[37,-2],[46,1],[62,0],
 [-54,-12],[-38,-11.5],[-32.5,-11],[-26,-11.5],[-19.5,-11.5],[-6,-11.5],[6,-11.5],
 [20,-11.5],[26,-11.5],[32,-11.5],[40,-11.5],[52,-11],[61,-11.5],
 [-54,11.5],[-36,11.5],[-30,11.5],[-26,13],[-14,11.5],[-6,11.5],[6,11.5],
 [20,11.5],[28,11.5],[36,11.5],[46,11],[52,11],[61,11.5]
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Loose bodies leave the floor grid. A clear waist ray can be a
// firing slit or a gap below a hanging beam. Test the full height
// above the step limit when planning and when taking the step.
// Fixed steps and headroom are already handled by Terrain.floor.
const blockedByPart={body:true};
function obstruction(nav,a,u,v,range,planted=false){
 const hit=nav.aim(a.x,a.y+.92,a.z,u,0,v,range);
 if(hit)return hit;
 // A planted .24 m disc already covers a short stride back to its
 // origin and .21 m ahead. Longer path probes still need the sweep.
 if(!planted&&nav.deposits?.last?.length){
  const shelf=bedRay(nav.deposits,a.x,a.y+.345,a.z,u,0,v,range,1.475);
  if(shelf)return shelf;
 }
 if(nav.hasLoose&&!nav.hasLoose())return;
 if(nav.steel){
  const y=a.y+.345;
  if(!nav.steel(a.x,y,a.z,a.x+u*range,y,a.z+v*range,1.475))return blockedByPart;
  return;
 }
 // Ray-only scenes do not expose the packed poses.
 const low=nav.aim(a.x,a.y+.61,a.z,u,0,v,range);
 if(low&&(low.id!==undefined||low.body||low.bed))return low;
 const high=nav.aim(a.x,a.y+1.48,a.z,u,0,v,range);
 if(high&&(high.id!==undefined||high.body||high.bed))return high;
 // A crossbar can lie between both horizontal samples. Probe the
 // leading edge from the step limit up to the crown.
 const edge=nav.aim(a.x+u*range,a.y+.345,a.z+v*range,0,1,0,1.475);
 if(edge&&(edge.id!==undefined||edge.body||edge.bed))return edge;
}
// Heights from the live lattice are doubles. Feet in a checkpoint
// carry float32 heights, including at the .65 m marina deck.
const levelWith=(floor,y)=>floor!==null&&Math.fround(floor)===Math.fround(y);
function insert(heap,p){
 let i=heap.length;
 while(i>0){
  const j=(i-1)>>1;
  if(heap[j].score<=p.score)break;
  heap[i]=heap[j];i=j;
 }
 heap[i]=p;
}
function pop(heap){
 const first=heap[0],p=heap.pop(),n=heap.length;
 if(n){
  let i=0;
  while(2*i+1<n){
   let j=2*i+1;
   if(j+1<n&&heap[j+1].score<heap[j].score)j++;
   if(p.score<=heap[j].score)break;
   heap[i]=heap[j];i=j;
  }
  heap[i]=p;
 }
 return first;
}
// After a hit or a hinge movement the foot can already overlap a
// padded gate. Find a short, ordinary walk back to clear ground
// before asking the grid for a route. Its first cell may be too wide
// for the gap. All probes retain the live gate and support sweeps.
function leaveGate(nav,a,b){
 let best=Infinity,point;
 for(const [u,v] of directions){
  const p={x:a.x,y:a.y,z:a.z,kind:a.kind},to={x:a.x+u,z:a.z+v};
  for(let i=1;i<=12&&nav.advance(p,to,.045);i++){
   if(gateCell(nav,p.x,p.y,p.z))continue;
   const score=distance(p,b)+i*.05;
   if(score<best){best=score;point=p;}
   break;
  }
 }
 return point;
}
function begin(a,b){
 const first={x:a.x,y:a.y,z:a.z,kind:a.kind,crawl:a.crawl,u:0,v:0,cost:0,score:0};
 return {first,goal:{x:b.x,y:b.y,z:b.z},heap:[first],visited:new Map([[0,first]]),count:0,best:first};
}
function farEnough(p,others,min){
 for(const q of others)if(q&&Math.abs(p.x-q.x)<min&&Math.abs(p.z-q.z)<min&&distance(p,q)<min)return false;
 return true;
}
// Separate survivors from a crowd on their own floor. A walker below
// the deck cannot bite through it and should not close a safe landing.
function safeSeat(p,occupied,enemies){
 for(const q of occupied)if(Math.abs(p.y-q.y)<1.9&&distance(p,q)<.9)return false;
 for(const e of enemies)if(e.hp>0&&Math.abs(p.y-e.y)<1.9&&distance(p,e)<2.5)return false;
 return true;
}
// Spread on approach without displacing an idle attacker through cover.
// A level lip must occupy the metre immediately below the probe.
// Leave crowded or cut buckets to the normal floor ray.
function possibleLip(table,x,y,z){
 const list=table.get(bucket(Math.floor(x),Math.floor(y-.0001),Math.floor(z)));
 if(!list)return false;
 if(list.length>4)return true;
 for(let i=0;i<list.length;i++){
  const a=list[i].a;
  if(levelWith(a[4]*S,y)&&x>=a[0]*S-.00001&&x<a[3]*S&&
     z>=a[2]*S-.00001&&z<a[5]*S)return true;
 }
 return false;
}
// Neighbours directly ahead are passed on a stable side, even in a queue.
function steer(a,dx,dz,crowd){
 let side=0;
 for(const e of crowd){
  if(e===a||e.hp<=0||Math.abs(e.y-a.y)>.75)continue;
  const x=a.x-e.x,z=a.z-e.z,d2=x*x+z*z;
  if(d2>=1.21||x*dx+z*dz>.18)continue;
  const d=Math.sqrt(d2),across=z*dx-x*dz;
  const sign=Math.abs(across)<.025?(a.id<e.id?-1:1):Math.sign(across);
  side+=sign*(1.1-d)*(d<.6?6:1.9);
 }
 return Math.max(-4,Math.min(4,side));
}
// A search revisits blocked corners from adjacent directions. Reuse a
// height only during this synchronous call and only at the exact same
// coordinates. Ship water, loose plates and freshly cut walls can change
// between calls even if the static floor revision is unchanged.
function footing(nav,probes,slot,x,y,z,seams){
 const i=slot*5;
 if(probes[i]===probes[0]&&probes[i+1]===x&&probes[i+2]===y&&probes[i+3]===z){
  const h=probes[i+4];
  return h===Infinity?null:h;
 }
 let h=nav.floor(x,y,z);
 if(h===null&&seams&&nav.seam(x,y,z))h=y;
 if(h!==null&&gateCell(nav,x,h,z))h=null;
 probes[i]=probes[0];probes[i+1]=x;probes[i+2]=y;probes[i+3]=z;probes[i+4]=h??Infinity;
 return h;
}
export class Navigation extends Terrain{
 constructor(grid,map,ship,aim){
  super(grid,map,ship,aim);
  this.routes=new WeakMap();
  this.home=map===5?{x:21.5,y:44,z:-1.5}:map===101?{x:-26,y:0,z:.5}:{x:13.5,y:0,z:1.5};
 }
 floor(x,y,z,spawn=false){
  const fixed=super.floor(x,y,z,spawn);
  if(!this.deposits?.last?.length||spawn&&fixed===null)return fixed;
  return this.rubbleFloor(x,y,z,fixed,spawn);
 }
 // A settled pile leaves the fixed grid. Plant the whole walking disc on
 // the highest shelf it overlaps, including a corner between both boots.
 // Spawns and stations still need the wider, fixed support in Terrain.
 rubbleFloor(x,y,z,fixed,spawn){
  if(!Number.isFinite(x+y+z)||y< -24||y>145)return null;
  const r=.24,low=y-.45,high=y+.345;
  const left=Math.max(-512,Math.floor((x-r)*4)),right=Math.min(511,Math.floor((x+r)*4));
  const back=Math.max(-704,Math.floor((z-r)*4)),front=Math.min(319,Math.floor((z+r)*4));
  if(left>right||back>front)return fixed;
  // As in bedRay, read packed rows in place. A search can touch many
  // different columns and should never need a collision box per shelf.
  const piles=this.deposits.piles;
  if(piles.pending)piles.rebuild(piles.pending);
  const data=piles.data,roofs=piles.layout?.roofs;
  if(roofs){
   const l=(left+512)>>>6,h=(right+512)>>>6,b=((back+704)>>>6)<<4,f=((front+704)>>>6)<<4;
   if(Math.max(roofs[b+l],roofs[b+h],roofs[f+l],roofs[f+h])/512-8<=low)return fixed;
  }
  let level=fixed??-Infinity,base,ceiling=Infinity;
  // At most nine quarter-metre columns. Follow the live stack so an
  // upper landing does not hide the debris on the street underneath.
  for(let j=back;j<=front;j++){
   const dz=Math.max(j*.25-z,z-(j+1)*.25,0);
   for(let i=left;i<=right;i++){
    const dx=Math.max(i*.25-x,x-(i+1)*.25,0);
    if(dx*dx+dz*dz>=r*r)continue;
    let row=data?piles.address(i,j):0,c=data?null:piles.get(i+8192*j);
    while(row||c){
     let top,bottom;
     if(row){
      const h=data[row*3-2];row=piles.links[row];
      top=(h>>>16)/512-8;bottom=(h&65535)/512-8;
     }else{
      const shelf=c;c=c.below;
      if(shelf.dead)continue;
      top=shelf.y;bottom=shelf.bottom;
     }
     if(top-bottom<skim||top<=low)continue;
     if(top>high)ceiling=Math.min(ceiling,bottom);
     else if(top>level){level=top;base=bottom;}
    }
   }
  }
  if(Math.max(y,level)+1.82>ceiling)return null;
  if(base===undefined)return fixed;
  if(spawn)return null;
  // A tall pile can put the original deck below the ordinary drop
  // probe. Still require dry backing on the ship and room at the crown.
  if(this.map===5&&fixed===null&&super.floor(x,base,z)===null)return null;
  if(!this.room(x,level,z,r,fixed===null ? .003 : .34))return null;
  const foot=level+.003;
  if(this.steel)return this.steel(x,foot,z,x,foot,z,1.817) ? level : null;
  return this.aim?.(x,foot,z,0,1,0,1.817) ? null : level;
 }
 // The longer approach probes can skip a .25 m tread that a walker
 // would plant on. Split a failed probe only on an actual rubble step.
 routeFloor(x,y,z,X,Z,rise=.34){
  const h=this.floor(X,y,Z);
  if(h!==null&&Math.abs(h-y)<=rise)return h;
  if(!this.deposits?.last?.length)return null;
  const u=(x+X)*.5,v=(z+Z)*.5,fixed=super.floor(u,y,v);
  const mid=this.rubbleFloor(u,y,v,fixed,false);
  if(mid===null||mid===fixed||levelWith(mid,y)||Math.abs(mid-y)>rise)return null;
  const end=this.floor(X,mid,Z);
  return end!==null&&Math.abs(end-mid)<=rise?end:null;
 }
 // During one synchronous writer update the poses cannot change.
 // Short rays in the same four-metre cube can share a conservative
 // list of nearby bodies. Keep insertion order for tied contacts and
 // always use the ordinary reticle for the actual hit, bed and grid.
 bindBodies(state,poses,prepare,deposits){
  const cast=this.aim,cells=new Map(),pool=[],slabs=new Map(),lists=[];
  let last,recent;
  this.deposits=deposits;
  this.hasLoose=()=>state.parts.size>0;
  const nearby=(x,y,z,narrow)=>{
   const i=Math.floor(x/4),j=Math.floor(y/4),k=Math.floor(z/4);
   const key=2*(i+512*j+262144*k)+(narrow?1:0);
   if(last===key)return recent;
   let parts=cells.get(key);
   if(!parts){
    if(cells.size>=128)return state.parts;
    parts=pool[cells.size]||(pool[cells.size]=[]);
    // First collect this eight-metre length of the ship or street,
    // padded for a full ray from either four-metre cell. Both filters
    // retain the original body order, including coincident contacts.
    const v=state.bounds,slab=k>>1;
    let list=slabs.get(slab);
    if(!list){
     list=lists[slabs.size]||(lists[slabs.size]=[]);
     const centre=slab*8+4;
     for(const b of state.parts.values()){
      const n=b.id*4;
      if(Math.abs(v[n+2]-centre)<=v[n+3]+7.501)list.push(b);
     }
     slabs.set(slab,list);
    }
    // A short step reaches at most .7 m sideways or below and 2 m
    // above its origin. Its cell spans [-.7,6] vertically. Keep 1 mm
    // of tolerance on both the tighter and the full 3.5 m envelopes.
    const X=i*4+2,Y=j*4+(narrow?2.65:2),Z=k*4+2;
    const span=narrow?2.701:5.501,rise=narrow?3.351:5.501;
    for(let t=0;t<list.length;t++){
     const b=list[t],n=b.id*4,r=v[n+3];
     if(Math.abs(v[n+2]-Z)<=r+span&&Math.abs(v[n]-X)<=r+span&&Math.abs(v[n+1]-Y)<=r+rise)parts.push(b);
    }
    cells.set(key,parts);
   }
   last=key;recent=parts;
   return parts;
  };
  const local=(x,y,z,dx,dy,dz,range)=>{
   if(!(range<=3.5))return cast(x,y,z,dx,dy,dz,range);
   const narrow=range<=.7||range<=2&&dy===1&&dx===0&&dz===0;
   return cast(x,y,z,dx,dy,dz,range,-1,-1,nearby(x,y,z,narrow));
  };
  if(poses&&this.map===5)this.onPlate=(x,y,z,resting)=>{
   if(!state.parts.size)return false;
   const parts=this.aim===local?nearby(x,y,z,true):state.parts;
   return parts.length!==0&&onPlate(parts,state.bounds,poses,x,y,z,prepare,resting);
  };
  if(poses)this.steel=(x,y,z,X,Y,Z,h)=>{
   if(!state.parts.size)return true;
   let parts=state.parts;
   if(this.aim===local){
    const dx=X-x,dy=Math.abs(Y-y)+h,dz=Z-z;
    if(dx*dx+dy*dy+dz*dz<=12.25){
     const narrow=Math.abs(dx)<=.7&&Math.abs(dz)<=.7&&Y>=y-.7&&h>=0&&h<=2&&Y+h<=y+2;
     parts=nearby(x,y,z,narrow);
    }
   }
   return parts.length===0||openSteel(parts,state.bounds,poses,x,y,z,X,Y,Z,h,prepare);
  };
  // Reuse the bounded scratch lists. Never carry a departed body or
  // a stale transform into the next writer update.
  const release=()=>{
   if(!cells.size)return;
   last=recent=undefined;
   for(let i=0;i<cells.size;i++)pool[i].length=0;
   for(let i=0;i<slabs.size;i++)lists[i].length=0;
   cells.clear();slabs.clear();
  };
  this.beginStep=()=>{
   release();
   this.aim=state.parts.size>=32?local:cast;
  };
  this.endStep=()=>{this.aim=cast;release();};
 }
 // The crossroads and the starboard pool walk have a wide, level approach
 // along -z. Search out from the assigned spot after a blast or a late join.
 seat(x,y,z,accept=null,steps=72){
  for(let i=0;i<=steps;i++){
   const radius=.8*Math.sqrt(i),angle=i*2.399963;
   const u=x+Math.sin(angle)*radius,v=z+Math.cos(angle)*radius;
   const h=this.floor(u,y,v,true);
   if(h===null)continue;
   const p={x:u,y:h,z:v};
   if(!accept||accept(p))return p;
  }
  return null;
 }
 // A remaining island under a machine is not enough. Check the walk
 // from the landing too, so a deck breach cannot strand a paid draw.
 connected(a,b){
  const steps=Math.ceil(distance(a,b)/.31);
  let x=a.x,y=a.y,z=a.z;
  for(let i=1;i<=steps;i++){
   const X=a.x+(b.x-a.x)*i/steps,Z=a.z+(b.z-a.z)*i/steps;
   y=this.routeFloor(x,y,z,X,Z,.33);
   if(y===null)return false;
   x=X;z=Z;
  }
  return Math.abs(y-b.y)<.15&&this.clear(a,b);
 }
 chooseCluster(trapped=null,occupied=[],enemies=[]){
  let best=null,keepApproach=false;
  // Anchors are hints only. Sample the current grid and ocean at every
  // candidate. Prefer the replicated landing, including after takeover.
  const anchors=landings(this.map);
  for(let i=-2;i<anchors.length;i++){
   const a=i===-2?this.landing:i===-1?this.home:{x:anchors[i][0],y:anchors[i][1],z:anchors[i][2]};
   if(!a||i===-1&&this.landing&&distance(this.landing,a)<.001&&Math.abs(this.landing.y-a.y)<.001)continue;
   const at=this.seat(a.x,a.y,a.z,trapped?p=>safeSeat(p,occupied,enemies):null);
   if(!at||trapped&&distance(at,trapped)<.9&&Math.abs(at.y-trapped.y)<1.9)continue;
   // Check this exact landing. spawn() could succeed using another
   // survivor on a disconnected section of deck.
   if((trapped||keepApproach)&&!this.approach(at,0,[at,...occupied],enemies))continue;
   const sites=[];
   for(const [dx,dz] of stations){
    const site=this.seat(at.x+dx,at.y,at.z+dz,p=>distance(at,p)>=2.8&&
     farEnough(p,sites,2.8)&&this.connected(at,p),24);
    sites.push(site);
   }
   const count=sites.filter(Boolean).length;
   if(!best||count>best.count)best={at,sites,count};
   if(count===4)break;
   // A fourth shop on an isolated island cannot justify moving the
   // shops away from a playable landing that survived a rescue.
   if(i===-2&&!trapped)keepApproach=!!this.approach(at,0,[at],[]);
  }
  // When every standard layout has lost a pad, look around the best
  // surviving landing. A breach can remove an entire quadrant while
  // leaving a usable strip beside the other three stations.
  if(best&&best.count<4){
   const {at,sites}=best;
   for(let i=0;i<48&&best.count<4;i++){
    const angle=i*Math.PI/8,r=3.2+1.4*Math.floor(i/16);
    const x=at.x+Math.cos(angle)*r,z=at.z+Math.sin(angle)*r;
    const p={x,y:at.y,z};
    if(!farEnough(p,sites,2.8))continue;
    p.y=this.floor(x,at.y,z,true);
    if(p.y===null||!this.connected(at,p))continue;
    sites[sites.indexOf(null)]=p;best.count++;
   }
  }
  return best;
 }
 cluster(){
  const best=this.chooseCluster();
  this.landing=best?.at||null;
  return best?.sites||[];
 }
 escape(player,occupied=[],enemies=[]){
  const best=this.chooseCluster(player,occupied,enemies);
  if(!best)return null;
  this.landing=best.at;
  return {...best.at,yaw:0};
 }
 stations(){return this.cluster();}
 // A walker's step range can include the next layer below a broken
 // slab. Fixed sites need their original support height, at the same
 // float32 precision as a transferred world snapshot.
 onFloor(p){
  if(!p)return false;
  const h=this.floor(p.x,p.y,p.z,true);
  return levelWith(h,p.y);
 }
 validStations(sites){
  const a=this.landing;
  return sites.length===stations.length&&this.onFloor(a)&&sites.every(p=>this.onFloor(p)&&this.connected(a,p));
 }
 start(slot=0,occupied=[],enemies=[]){
  let a=this.landing;
  if(!this.onFloor(a)){this.cluster();a=this.landing;}
  if(!a)return null;
  const n=(slot>>>0)%12;
  const at=this.seat(a.x+[0,-1,1,-2][n%4],a.y,a.z+Math.floor(n/4)*1.15,p=>
   safeSeat(p,occupied,enemies)&&this.connected(a,p));
  return at&&{...at,yaw:0};
 }
 rescue(player,occupied=[],enemies=[]){
  const slot=(player?.id||0)%10;
  const at=this.start(slot,occupied,enemies);
  if(at)return at;
  // A pile-up on a small remaining platform must not stack survivors.
  for(const [x,y,z] of landings(this.map)){
   const p=this.seat(x,y,z,q=>safeSeat(q,occupied,enemies));
   if(p)return {...p,yaw:0};
  }
  return null;
 }
 // A radial walk out from the target verifies there is a route back.
 // Reject every occupied endpoint, even when two crews are far apart.
 spawn(target,seed,players=[],enemies=[],facing=null){
  const spot=this.approach(target,seed,players,enemies,facing);
  if(spot)return spot;
  for(const p of players){
   if(p===target||p.hp<=0)continue;
   const other=this.approach(p,seed,players,enemies);
   if(other)return other;
  }
  return null;
 }
 // Keep only waypoint coordinates, never a search frontier or a
 // survivor object. The simulation copies the spawn into a new actor
 // (or relocates an existing one), so move its route to that identity.
 rememberApproach(spot,target,path){
  this.routes.set(spot,{path,first:{...spot},goal:{x:target.x,y:target.y,z:target.z},revision:this.grid.revision});
  return spot;
 }
 adoptApproach(spot,actor){
  const route=this.routes.get(spot);
  if(route)this.routes.set(actor,route);
  else this.routes.delete(actor);
 }
 // Across the glass the normal bounded search cannot see around
 // a 45 m pool. Turn toward one live corner, then the far corner.
 poolTurn(target,e){
  if(target.y<43.95||target.y>44.95||e.y<43.95||e.y>44.95||
     target.z< -18.8||target.z>25.8||e.z< -27||e.z>32.5)return null;
  const right=target.x>13.2;
  if(!right&&target.x> -9.2)return null;
  const across=right?e.x< -9.2:e.x>13.2;
  const pass=poolPasses[Number(e.z+target.z>8)];
  const from=pass[Number(!right)],to=pass[Number(right)];
  // Start the crossing at the near turn. Circumventing an obstacle
  // beside the pool must not switch the target on every other step.
  const crossing=Math.abs(e.z-to.z)<.48&&(!across||(right?e.x>=from.x-.48:e.x<=from.x+.48));
  if(!across&&(!crossing||(right?e.x>to.x-.27:e.x<to.x+.27)))return null;
  const point=crossing?to:from;
  if(levelWith(this.floor(point.x,point.y,point.z),point.y))return point;
  return null;
 }
 // Keep a swimmer in the fight. The actual swimmer still owns all
 // distance and cover checks. Only the walk ends at the dry stairs.
 poolGuard(target,e,slot){
  if(!this.inPool(target))return null;
  const end=Number((Math.abs(target.z-3.5)<7?e:target).z>3.5);
  for(let i=0;i<2;i++){
   const row=poolSteps[end^i][Math.min(7,Math.floor(slot/3))];
   for(let j=0;j<3;j++){
    const step=row[(slot+j)%3];
    if(levelWith(this.floor(step.x,step.y,step.z),step.y))return step;
   }
  }
  return null;
 }
 // A survivor can stand on the edge of a tread with their centre
 // over empty air. Match mover.walk's 21.4/80 m fixed-stock radius.
 // Require a dry tread at the actual foot height, never a deck below.
 toeHold(p){
  if((this.map!==2&&this.map!==5)||!p.gear||!this.grid?.table||!Number.isFinite(p.x+p.y+p.z)||
     Math.abs(p.x)>310||Math.abs(p.z)>365||p.y< -24||p.y>145||this.inPool(p))return null;
  if(this.grid.ray(p.x,p.y+.003,p.z,0,1,0,1.787,false))return null;
  // The player is slightly shorter than the walker. Under a low
  // tread, start the return route on the clear side of the foot.
  const h=Math.floor(p.y-.004),edge=.2675;
  for(let j=0;j<4;j++){
   const x=p.x+directions[j][0]*.2674,z=p.z+directions[j][1]*.2674;
   const y=this.floor(x,p.y,z);
   if(y!==null&&Math.abs(y-p.y)<.003)return {x,y,z,yaw:p.yaw};
  }
  // A diagonal contact near the corner of a tread can miss every ray.
  // Test the nearest point inside each actual supporting rectangle.
  for(let i=Math.floor(p.x-edge);i<=p.x+edge;i++)for(let k=Math.floor(p.z-edge);k<=p.z+edge;k++){
   const list=this.grid.table.get(bucket(i,h,k));
   if(!list)continue;
   for(const {a} of list){
    const y=a[4]*S;
    if(Math.abs(y-p.y)>.003)continue;
    const x=Math.min(a[3]*S-.00001,Math.max(p.x,a[0]*S+.00001));
    const z=Math.min(a[5]*S-.00001,Math.max(p.z,a[2]*S+.00001));
    if((x-p.x)**2+(z-p.z)**2<edge*edge&&levelWith(this.floor(x,y,z),y))
     return {x,y,z,yaw:p.yaw};
   }
  }
  return null;
 }
 approach(target,seed,players,enemies,facing=null,minimum=5.5){
  let y=this.floor(target.x,target.y,target.z);
  if(y===null&&this.inPool(target)){
   // Don't spawn in the basin or behind its glass. Walk outwards
   // from a real dry stair, trying the other flight after a breach.
   const aft=Math.abs(target.z-3.5)<7?!!(seed&1):target.z>3.5;
   for(let i=0;i<2;i++){
    const end=i?!aft:aft;
    for(const point of poolSteps[Number(end)][0]){
     if(!levelWith(this.floor(point.x,point.y,point.z),point.y))continue;
     const at=this.approach(point,seed,players,enemies,end?Math.PI:0,minimum);
     if(at)return at;
     break;
    }
   }
   return null;
  }
  if(y===null){
   target=this.toeHold(target);
   if(!target)return null;
   y=target.y;
  }
  const n=seed>>>0;
  const front=facing??(Number.isFinite(target.yaw)?target.yaw:0);
  const offset=front+((Math.imul(n,2654435761)>>>0)/4294967296-.5)*.72;
  if(this.map===101&&Math.abs(y)<.4){
   // Pick a nearby entrance in the director's requested sight lane.
   const u=target.x-11.5*Math.sin(offset),v=target.z-11.5*Math.cos(offset);
   let best=null,score=4.5**2;
   for(const [x,z] of courtEntries){
    const d=(x-u)**2+(z-v)**2;
    if(d>=score||Math.hypot(x-target.x,z-target.z)<8)continue;
    const p={x,y:0,z};
    if(!farEnough(p,players,5.5)||!farEnough(p,enemies,1.28))continue;
    best=p;score=d;
   }
   // Spend at most one extra walk check. Indoors or after a breach,
   // the ordinary search below can turn corners and climb steps.
   if(best){
    best.y=this.floor(best.x,0,best.z,true);
    if(best.y!==null&&best.y>=0&&this.connected(best,target))return best;
   }
  }
  // At a busy post, check both shoulders before searching around
  // corners. Retain the full fallback search for a blocked approach.
  const extra=facing===null?0:4;
  for(let lane=0;lane<16+extra;lane++){
   const shoulder=lane>=3&&lane<3+extra;
   const i=lane<3+extra?lane:lane-extra;
   const angle=i===0?offset:i===1?front-.18:i===2?front+.18:
    shoulder?front+(i%2?-1:1)*(i<5?.76:1.24):offset+i*2.399963;
   const dx=-Math.sin(angle)*.32,dz=-Math.cos(angle)*.32;
   let x=target.x,z=target.z,h=y,previous=y;
   const count=27+((n+i*7)%17);
   for(let j=0;j<count;j++){
    const k=this.routeFloor(x,h,z,x+dx,z+dz);
    if(k===null)break;
    x+=dx;z+=dz;previous=h;h=k;
   }
   let p={x,y:h,z},corner=null;
   if(distance(target,p)<6){
    if(i<3||shoulder||distance(target,p)<1.28)continue;
    // In a corridor a corner may hide the only safe approach. Walk
    // another leg rather than introducing a spawn through the wall.
    const side=i%2?1:-1;
    x-=dx;z-=dz;h=previous;
    const elbow=corner={x,y:h,z};
    if(!this.room(x,h,z,.35,.34)||!this.clear(target,elbow))continue;
    for(let j=0;j<25;j++){
     const k=this.routeFloor(x,h,z,x+dz*side,z-dx*side);
     if(k===null)break;
     x+=dz*side;z-=dx*side;h=k;
    }
    p={x,y:h,z};
   }
   // An occupied lane is ineligible even when the line of sight is clear.
   if(distance(target,p)<minimum||!farEnough(p,players,5.5)||!farEnough(p,enemies,1.28))continue;
   if(!this.clear(corner||target,p))continue;
   if(this.floor(x,h,z,true)===null)continue;
   if(!corner)return p;
   // Follow the same leg back to the turn. Short waypoints let move()
   // discard the route if a blast throws the walker off that leg.
   const path=[],steps=Math.ceil(distance(p,corner)/.5);
   for(let k=steps;k>=1;k--)path.push({x:p.x+(corner.x-p.x)*k/steps,z:p.z+(corner.z-p.z)*k/steps});
   return this.rememberApproach(p,target,path);
  }
  // A hotel room may have a narrow door into a sideways corridor. Only
  // when all radial approaches fail, search outward along the walk graph.
  // Retrying the same camera-facing search on a switchback stair
  // can exhaust the budget on the wrong landing indefinitely. Vary
  // this last direction across retries without adding a second search.
  const aim=this.map===5||this.map===101?n*(2*Math.PI/4294967296):offset;
  const search=begin(target,{x:target.x+Math.cos(aim)*9,y,z:target.z+Math.sin(aim)*9});
  return this.expand(search,players,enemies,null,minimum);
 }
 // A diagonal or stair can be walkable outwards but clip a jamb on
 // the return. Check the chosen route first, before spending work on
 // all the alternate branches of an unusually tight approach.
 inbound(a,b){
  if((a.x===b.x||a.z===b.z)&&levelWith(a.y,b.y))return true;
  const foot={x:a.x,y:a.y,z:a.z,kind:0};
  for(let left=distance(a,b);left>.0001;left-=.105)
   if(!this.advance(foot,b,Math.min(left,.105)))return false;
  return true;
 }
 // Start at the blocked actor's actual feet. Align the remaining nodes
 // to the survivor so a narrow door found while spawning can be crossed
 // in reverse. A step on a different storey is a different vertex.
 // Test between vertices as well, especially on diagonals over a
 // missing floor or past a thin rail.
 expand(s,players=null,enemies=null,probes=null,minimum=5.5){
  const {first,goal,heap,visited}=s;
  // A coarse step can skip the only open lane beside a doorway.
  const pitch=s.tight ? .225 : .45;
  // The same two dry lips that support a walking foot can also carry
  // a rebuilt route after takeover. Keep spawn and rescue on solid floor.
  const seams=!players&&this.map===5&&Number.isInteger(first.kind);
  if(!probes){
   probes=this.probes||(this.probes=new Float64Array(5*513));
   probes[0]++;
  }
  const startX=players?first.x:goal.x+Math.round((first.x-goal.x)/pitch)*pitch;
  const startZ=players?first.z:goal.z+Math.round((first.z-goal.z)/pitch)*pitch;
  // Stale heap entries are cheap, but still cap the number popped. Give
  // every walker a chance to finish before the simulation's rescue timer.
  const budget=players?176:16;
  // A long route can hand off at warning range. Within one coarse
  // diagonal step of it, aim for actual contact so a clear sightline
  // over a rail cannot keep returning an empty or sideways route.
  const stop=first.kind===undefined ? .55 : first.kind===2 ? 1.65 : 1.36;
  const close=first.kind!==undefined&&Math.abs(first.x-goal.x)<stop+.64&&Math.abs(first.z-goal.z)<stop+.64;
  const reach=close ? 1.21 : stop;
  const height=first.crawl ? .52 : first.kind<=1 ? 1.12 : Infinity;
  // The fallback only changes when a closer node wins. Keep its
  // distance for this batch. Arrival searches never use a fallback.
  let best=players?Infinity:Math.hypot(s.best.x-goal.x,s.best.z-goal.z,s.best.y-goal.y);
  for(let i=0,work=0;i<budget*2&&work<budget&&heap.length&&s.count<limit;i++){
   const p=pop(heap);
   if(p.closed)continue;
   p.closed=true;s.count++;work++;
   if(players){
    if(distance(p,first)>=minimum&&farEnough(p,players,5.5)&&farEnough(p,enemies,1.28)&&
       this.floor(p.x,p.y,p.z,true)!==null){
     const path=[];
     for(let a=p;a.parent;a=a.parent){
      if(!s.inbound&&!this.inbound(a,a.parent)){
       const retry=begin(first,goal);
       retry.inbound=true;
       return this.expand(retry,players,enemies,probes,minimum);
      }
      path.push({x:a.parent.x,z:a.parent.z});
     }
     return this.rememberApproach({x:p.x,y:p.y,z:p.z},first,path.reverse());
    }
   }else if(Math.abs(p.x-goal.x)<reach&&Math.abs(p.z-goal.z)<reach&&Math.abs(p.y-goal.y)<height&&
            Math.hypot(p.x-goal.x,p.y-goal.y,p.z-goal.z)<reach&&this.clear(p,goal)){
    s.best=p;s.reached=true;break;
   }
   const band=Math.round((p.y-first.y)*2)*16777216;
   for(let dir=0;dir<directions.length;dir++){
    const du=directions[dir][0],dv=directions[dir][1];
    const u=p.u+du,v=p.v+dv;
    const x=startX+u*pitch,z=startZ+v*pitch;
    const cost=p.cost+(du&&dv?1.41421356:1);
    const id=u+v*4096,level=id+band;
    const near=visited.get(level);
    if(near&&(near.closed||near.cost<=cost+1e-7))continue;
    const mx=(p.x+x)*.5,mz=(p.z+z)*.5;
    const mid=footing(this,probes,1+((2*(u+37*v)-du-37*dv)&511),mx,p.y,mz,seams);
    if(mid===null||players&&p.y-mid>.34)continue;
    const y=footing(this,probes,1+((2*(u+37*v))&511),x,mid,z,seams);
    if(y===null||players&&mid-y>.34)continue;
    const key=id+Math.round((y-first.y)*2)*16777216;
    const old=key===level?near:visited.get(key);
    if(old&&(old.closed||old.cost<=cost+1e-7))continue;
    // A diagonal can graze a jamb before its midpoint, or a moving
    // piece can occlude a clear stretch of floor. Check the first edge
    // with the actual walker so a failed step cannot win every replan.
    // On stairs the midpoint alone can approve a diagonal that the
    // walker's shorter steps cannot climb. Check those edges too.
    if(players&&s.inbound){
     if(!this.inbound({x,y,z},p))continue;
    }else if(!players&&(p===first||!levelWith(y,p.y))){
     const foot={x:p.x,y:p.y,z:p.z,kind:p.kind},end={x,z};
     let left=distance(foot,end);
     while(left>.0001&&this.advance(foot,end,Math.min(left,s.stride)))left-=s.stride;
     if(left>.0001)continue;
    }else if(s.loose){
     // A loose panel is absent from the floor grid. If one stopped
     // this walker, check every proposed edge against the live poses,
     // or the next node can send it straight back into the same panel.
     const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
     if(obstruction(this,p,dx/d,dz/d,d+.21))continue;
    }
    if(old)old.closed=true;
    const h=Math.hypot(x-goal.x,z-goal.z,y-goal.y);
    const q={u,v,x,y,z,kind:first.kind,cost,parent:p,score:cost+1.24*h/pitch};
    if(!players&&h<best){s.best=q;best=h;}
    insert(heap,q);visited.set(key,q);
   }
  }
  if(players)return null;
  if(heap.length&&s.count<limit&&!s.reached)return;
  const path=[];
  for(let p=s.best;p.parent;p=p.parent)path.push(p);
  s.path=path;s.heap=s.visited=null;
 }
 // The two materials along a deck seam can have a narrow gap between
 // them. Only bridge it with dry, level support under both sides of a
 // foot. A ledge has no far lip, and spawn checks still need solid floor.
 seam(x,y,z){
  if(this.map!==5||!Number.isFinite(x+y+z))return false;
  const table=this.grid.table;
  if(table&&!(possibleLip(table,x-.135,y,z)&&possibleLip(table,x+.135,y,z)||
              possibleLip(table,x,y,z-.135)&&possibleLip(table,x,y,z+.135)))return false;
  if(!this.room(x,y,z,.24,.34)||
     this.grid.ray(x,y+.345,z,0,-1,0,.795,false))return false;
  return levelWith(this.floor(x-.135,y,z),y)&&levelWith(this.floor(x+.135,y,z),y)||
   levelWith(this.floor(x,y,z-.135),y)&&levelWith(this.floor(x,y,z+.135),y);
 }
 supported(p,standing=false){
  const y=this.floor(p.x,p.y,p.z);
  // A lower step is walkable, but it cannot hold a stationary walker
  // over a fresh crater. Let the foot sweep find the actual landing.
  if(y!==null)return !standing||y>=p.y-.001;
  return Number.isInteger(p.kind)?this.seam(p.x,p.y,p.z):!standing&&!!this.toeHold(p);
 }
 // Short substeps keep collision live even while following a previously
 // accepted path. Never snap to a lower deck when a plate goes missing.
 advance(a,b,step,crowd,heel=false){
  const d=distance(a,b);
  if(d<.0001)return false;
  const size=Math.min(d,step),dx=(b.x-a.x)/d,dz=(b.z-a.z)/d;
  let side=crowd?steer(a,dx,dz,crowd):0;
  for(;;){
   const norm=1/Math.sqrt(1+side*side);
   const u=(dx-dz*side)*norm,v=(dz+dx*side)*norm;
   const x=a.x+u*size,z=a.z+v*size,y=this.floor(x,a.y,z);
   // A shove can stop with only the heel on a dock. A slow walker
   // needs more than one stride to centre its feet again. Require dry
   // support within the current footprint, then move only this stride.
   const lead=heel&&y===null&&levelWith(this.floor(a.x+u*.23,a.y,a.z+v*.23),a.y)&&
    this.room(x,a.y,z,.24,.003);
   if((y!==null||lead||Number.isInteger(a.kind)&&this.seam(x,a.y,z))&&!gateStops(this,a.x,a.y,a.z,x,y??a.y,z)){
    const hit=this.aim&&obstruction(this,a,u,v,size+.21,y!==null&&size<=.19);
    if(!hit){
     a.x=x;a.y=y??a.y;a.z=z;
     return true;
    }
    // Null means the grid allowed the step but loose cover vetoed it.
    if(!side&&(hit.id!==undefined||hit.body||hit.bed))return null;
   }
   if(!side){
    // A shelf can now veto the floor probe before obstruction() runs.
    // Keep the loose-cover retry when excavation clears a fixed path.
    if(y===null&&this.aim&&this.deposits?.last?.length&&super.floor(x,a.y,z)!==null)return null;
    return false;
   }
   side=0;
  }
 }
 move(a,b,metres,crowd=null,supported=false){
  if(!(metres>0&&Number.isFinite(metres+b.x+b.y+b.z))||!supported&&!this.supported(a))return false;
  let s=this.routes.get(a),moved=false;
  // A sealed compartment can exhaust the frontier in a single tick.
  // Don't rebuild the same search every frame. Retry early on a new
  // opening, motion or knockback, and periodically for loose bodies.
  const retry=s?.retry;
  if(retry){
   if(s.revision===this.grid.revision&&distance(b,s.goal)<.25&&Math.abs(b.y-s.goal.y)<.25&&
      distance(a,s.first)<.05&&Math.abs(a.y-s.first.y)<.05&&--s.retry)return false;
   this.routes.delete(a);s=null;
  }
  const changed=s&&s.revision!==this.grid.revision;
  if(s&&(distance(b,s.goal)>3||Math.abs(b.y-s.goal.y)>1.3||
      (s.path?distance(a,s.path[s.path.length-1])>1:distance(a,s.first)>.32)||
      changed&&s.blocked&&this.clear(a,b)||
      // A low rail can stop a stride below the sight ray. Retry that
      // exact stride even after the detour starts. Testing from the
      // walker's new position would drop good paths on unrelated edits.
      // Loose panels can slide away without changing the grid.
      (s.loose||changed&&!s.blocked)&&(!s.path||s.direct)&&
       this.advance({...s.first},s.goal,s.direct||s.stride))){
   this.routes.delete(a);s=null;
  }
  if(s)s.revision=this.grid.revision;
  for(let left=Math.min(2,metres);left>.0001;){
   if(s&&!s.path){
    this.expand(s);
    // Try a short, fine search near a blocked survivor first. A long
    // detour needs the coarse grid. Charge both to the same node cap
    // and wait until next step before starting the second search.
    if(s.tight&&s.direct&&!s.reached&&(s.count>=80||s.path)){
     Object.assign(s,begin(a,b),{count:s.count,path:null,tight:false});
    }
    if(!s.path)return moved;
    if(!s.path.length){s.retry=8;return moved;}
   }
   if(s){
    while(s.path.length&&distance(a,s.path[s.path.length-1])<.025)s.path.pop();
    if(!s.path.length){this.routes.delete(a);s=null;}
   }
   const point=s?s.path[s.path.length-1]:b;
   const step=Math.min(.19,left,distance(a,point));
   // At the same horizontal position on different storeys, a failed
   // direct stride still needs to start a search for the stairs.
   if(step<.0001&&Math.abs(a.y-b.y)<.45)return moved;
   const advanced=this.advance(a,point,step,s?null:crowd);
   if(!advanced){
    const route=begin(a,b);
    route.loose=advanced===null;
    route.direct=s?0:step;
    // Start with the cheaper coarse grid outside a short run. On a
    // failed path or a timed retry also check the next metre of doorways.
    route.tight=!s?.tight&&(retry||distance(a,b)<(s?5:4))&&(!!s||!route.loose);
    if(gateCell(this,a.x,a.y,a.z)){
     const exit=leaveGate(this,a,b);
     if(exit)route.path=[exit];
    }
    route.stride=Math.max(.08,Math.min(.19,metres));
    route.revision=this.grid.revision;route.blocked=!this.clear(a,b);
    this.routes.set(a,route);
    return moved;
   }
   left-=step;moved=true;
  }
  return moved;
 }
}
